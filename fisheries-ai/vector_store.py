import os
from typing import List
from langchain_chroma import Chroma
from langchain_core.embeddings import Embeddings
from langchain_text_splitters import RecursiveCharacterTextSplitter
from langchain_core.documents import Document
from sentence_transformers import SentenceTransformer

EMBED_MODEL = "BAAI/bge-large-zh-v1.5"
BASE_DB_DIR = "./chroma_db"

_embeddings = None


class CustomBGEEmbeddings(Embeddings):
    """自定义 Embedding 封装，直接用 SentenceTransformer 加载，避免 meta tensor 报错"""

    def __init__(self, model_name: str):
        # 关键修复：low_cpu_mem_usage=False 放在 model_kwargs 里由 SentenceTransformer 处理
        self.model = SentenceTransformer(
            model_name,
            device="cpu",
            model_kwargs={"low_cpu_mem_usage": False}
        )

    def embed_documents(self, texts: List[str]) -> List[List[float]]:
        embeddings = self.model.encode(
            texts,
            normalize_embeddings=True,
            show_progress_bar=False
        )
        return embeddings.tolist()

    def embed_query(self, text: str) -> List[float]:
        embedding = self.model.encode(
            text,
            normalize_embeddings=True,
            show_progress_bar=False
        )
        return embedding.tolist()


def get_embeddings():
    global _embeddings
    if _embeddings is None:
        _embeddings = CustomBGEEmbeddings(EMBED_MODEL)
    return _embeddings


def build_species_kb(species_id: str, kb_dir: str):
    """为单个品种构建向量库，持久化到 chroma_db/{species_id}/"""
    persist_dir = os.path.join(BASE_DB_DIR, species_id)
    os.makedirs(persist_dir, exist_ok=True)

    # 读取该品种目录下所有 txt 文件
    docs = []
    for filename in os.listdir(kb_dir):
        if filename.endswith(".txt"):
            filepath = os.path.join(kb_dir, filename)
            with open(filepath, "r", encoding="utf-8") as f:
                text = f.read()
            docs.append(Document(page_content=text, metadata={"source": filename}))

    if not docs:
        print(f"⚠️ {species_id} 目录下没有 txt 文件，跳过")
        return None

    # 切分文本
    splitter = RecursiveCharacterTextSplitter(
        chunk_size=500,
        chunk_overlap=80,
        separators=["\n\n", "\n", "。", "！", "？", "，", ""],
        keep_separator=True,
    )
    chunks = splitter.split_documents(docs)

    # 向量化并持久化
    embeddings = get_embeddings()
    vectordb = Chroma.from_documents(
        documents=chunks,
        embedding=embeddings,
        persist_directory=persist_dir,
        collection_name=f"kb_{species_id}",
    )
    print(f"✅ {species_id} 向量库构建完成，共 {len(chunks)} 个片段")
    return vectordb


def load_species_kb(species_id: str):
    """加载已构建的品种向量库"""
    persist_dir = os.path.join(BASE_DB_DIR, species_id)
    embeddings = get_embeddings()
    return Chroma(
        persist_directory=persist_dir,
        embedding_function=embeddings,
        collection_name=f"kb_{species_id}",
    )


def build_all():
    """一次性构建所有品种的向量库"""
    from config import SPECIES_KB_MAP
    for species_id, kb_dir in SPECIES_KB_MAP.items():
        if os.path.exists(kb_dir):
            build_species_kb(species_id, kb_dir)
        else:
            print(f"⚠️ 跳过 {species_id}：目录 {kb_dir} 不存在")


if __name__ == "__main__":
    build_all()