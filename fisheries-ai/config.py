import os
from dotenv import load_dotenv

# 读取 .env 文件
load_dotenv()

DEEPSEEK_API_KEY = os.getenv("DEEPSEEK_API_KEY")
DEEPSEEK_BASE_URL = os.getenv("DEEPSEEK_BASE_URL", "https://api.deepseek.com")
DEEPSEEK_MODEL = "deepseek-chat"

QWEATHER_API_KEY = os.getenv("QWEATHER_API_KEY")
QWEATHER_API_HOST = os.getenv("QWEATHER_API_HOST")

# 品种 → 知识库目录的映射（硬规则路由，不交给大模型判断）
SPECIES_KB_MAP = {
    "tilapia": "knowledge/tilapia",   # 罗非鱼
    "shrimp": "knowledge/shrimp",     # 对虾
    "carp": "knowledge/carp",         # 鲤鱼
}

# 品种英文ID → 中文名（给大模型看）
SPECIES_NAME_MAP = {
    "tilapia": "罗非鱼",
    "shrimp": "对虾",
    "carp": "鲤鱼",
}