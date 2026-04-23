import os
from typing import List

from langchain_core.documents import Document
from langchain_community.vectorstores import FAISS
from langchain_huggingface import HuggingFaceEmbeddings

INDEX_DIR = "faiss_index"
EMBED_MODEL = "sentence-transformers/all-MiniLM-L6-v2"


def get_embeddings() -> HuggingFaceEmbeddings:
    return HuggingFaceEmbeddings(model_name=EMBED_MODEL)


def load_or_create(embeddings: HuggingFaceEmbeddings) -> FAISS:
    if os.path.exists(INDEX_DIR):
        return FAISS.load_local(INDEX_DIR, embeddings, allow_dangerous_deserialization=True)
    # Return an empty store with a placeholder doc so FAISS initializes correctly;
    # the placeholder is never retrieved (low score) but lets us call save_local.
    placeholder = Document(page_content="__init__", metadata={"source": "__init__"})
    store = FAISS.from_documents([placeholder], embeddings)
    return store


def add_documents(store: FAISS, docs: List[Document]) -> None:
    store.add_documents(docs)


def save(store: FAISS) -> None:
    store.save_local(INDEX_DIR)


def search(store: FAISS, query: str, k: int = 5) -> List[Document]:
    return store.similarity_search(query, k=k)
