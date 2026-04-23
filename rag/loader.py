from pathlib import Path
from typing import List
import requests
from bs4 import BeautifulSoup

from langchain_core.documents import Document
from langchain_community.document_loaders import PyPDFLoader, TextLoader, Docx2txtLoader
from langchain_text_splitters import RecursiveCharacterTextSplitter


SPLITTER = RecursiveCharacterTextSplitter(chunk_size=800, chunk_overlap=100)


def load_pdf(path: str) -> List[Document]:
    return PyPDFLoader(path).load_and_split(SPLITTER)


def load_text(path: str) -> List[Document]:
    return SPLITTER.split_documents(TextLoader(path, encoding="utf-8").load())


def load_docx(path: str) -> List[Document]:
    return SPLITTER.split_documents(Docx2txtLoader(path).load())


def load_url(url: str) -> List[Document]:
    resp = requests.get(url, timeout=15)
    resp.raise_for_status()
    soup = BeautifulSoup(resp.text, "html.parser")
    for tag in soup(["script", "style", "nav", "footer", "header"]):
        tag.decompose()
    text = soup.get_text(separator="\n", strip=True)
    doc = Document(page_content=text, metadata={"source": url})
    return SPLITTER.split_documents([doc])


def load_file(path: str) -> List[Document]:
    ext = Path(path).suffix.lower()
    if ext == ".pdf":
        return load_pdf(path)
    if ext in (".md", ".txt"):
        return load_text(path)
    if ext == ".docx":
        return load_docx(path)
    raise ValueError(f"Unsupported file type: {ext}")
