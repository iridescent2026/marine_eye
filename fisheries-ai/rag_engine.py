from langchain_deepseek import ChatDeepSeek
from langchain_core.prompts import ChatPromptTemplate
from vector_store import load_species_kb
from weather import get_weather_by_city
from config import DEEPSEEK_API_KEY, DEEPSEEK_BASE_URL, SPECIES_NAME_MAP

_kb_cache = {}


def get_kb(species_id: str):
    if species_id not in _kb_cache:
        _kb_cache[species_id] = load_species_kb(species_id)
    return _kb_cache[species_id]


def generate_daily_advice(species_id: str, city_name: str) -> str:
    """品种路由 + 天气注入 + 检索 + DeepSeek 生成每日建议"""
    species_name = SPECIES_NAME_MAP.get(species_id, species_id)

    # 1. 查天气
    weather = get_weather_by_city(city_name)
    weather_summary = weather["summary"]
    current_temp = weather["current_temp"]

    # 2. 加载该品种专属向量库并检索
    kb = get_kb(species_id)
    query = f"{species_name} 当前气温 {current_temp}°C 养殖管理调节"
    docs = kb.similarity_search(query, k=4)
    context = "\n\n".join([d.page_content for d in docs])

    # 3. 构造 prompt
    prompt = ChatPromptTemplate.from_messages([
        ("system", f"""你是{species_name}养殖技术顾问。
只根据下面提供的参考资料回答，不要编造资料里没有的内容。
如果参考资料不够，就说“当前资料未覆盖此情况，建议咨询当地水产技术员”。

参考资料：
{context}
"""),
        ("human", f"""当前环境信息：
{weather_summary}

请根据以上天气条件和{species_name}养殖资料，给出今天的养殖调节建议。
要求：
1. 先一句话概括今天的主要风险。
2. 给 3-5 条具体可执行操作，每条包含“做什么 + 做到什么程度”。
3. 语言简洁，面向养殖户。
"""),
    ])

    # 4. 调 DeepSeek
    llm = ChatDeepSeek(
        model="deepseek-chat",
        api_key=DEEPSEEK_API_KEY,
        api_base=DEEPSEEK_BASE_URL,
        temperature=0.3,
    )

    chain = prompt | llm
    return chain.invoke({}).content


def chat_with_kb(species_id: str, question: str) -> str:
    """用户自由提问：只查该品种知识库"""
    species_name = SPECIES_NAME_MAP.get(species_id, species_id)
    kb = get_kb(species_id)

    docs = kb.similarity_search(question, k=4)
    context = "\n\n".join([d.page_content for d in docs])

    prompt = ChatPromptTemplate.from_messages([
        ("system", f"""你是{species_name}养殖顾问。只根据以下资料回答，不要编造：
{context}
"""),
        ("human", question),
    ])

    llm = ChatDeepSeek(
        model="deepseek-chat",
        api_key=DEEPSEEK_API_KEY,
        api_base=DEEPSEEK_BASE_URL,
        temperature=0.3,
    )

    chain = prompt | llm
    return chain.invoke({}).content