import os
import json
import tempfile
import asyncio
from functools import partial

from fastapi import FastAPI, UploadFile, File, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from dotenv import load_dotenv

from rag.loader import load_file, load_url
from rag.vectorstore import get_embeddings, load_or_create, add_documents, save
from rag.chain import build_chain, retrieve_sources

load_dotenv()

app = FastAPI(title="Personal RAG API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_methods=["*"],
    allow_headers=["*"],
)

DOCS_FILE = "documents.json"

_embeddings = get_embeddings()
_store = load_or_create(_embeddings)
_documents: list[dict] = json.loads(open(DOCS_FILE).read()) if os.path.exists(DOCS_FILE) else []


def _save_documents():
    with open(DOCS_FILE, "w") as f:
        json.dump(_documents, f)


def _index_file(tmp_path: str, filename: str):
    docs = load_file(tmp_path)
    for doc in docs:
        doc.metadata["source"] = filename
    add_documents(_store, docs)
    save(_store)
    return docs


def _index_url(url: str):
    docs = load_url(url)
    add_documents(_store, docs)
    save(_store)
    return docs


def _answer_question(question: str, model: str, k: int):
    sources = retrieve_sources(_store, question, k=k)
    sources_payload = [
        {
            "title": doc.metadata.get("source", "Unknown"),
            "page": doc.metadata.get("page", None),
            "excerpt": doc.page_content[:300],
            "score": round(float(score), 4),
        }
        for doc, score in sources
        if doc.metadata.get("source") != "__init__"
    ]
    chain = build_chain(_store, model=model, k=k)
    answer = chain.invoke(question)
    return answer, sources_payload


class UrlRequest(BaseModel):
    url: str

class ChatRequest(BaseModel):
    question: str
    k: int = 5
    model: str = "llama-3.3-70b-versatile"


@app.get("/api/documents")
def list_documents():
    return _documents


@app.post("/api/upload")
async def upload_file(file: UploadFile = File(...)):
    filename = file.filename or "upload"
    suffix = "." + filename.rsplit(".", 1)[-1]
    with tempfile.NamedTemporaryFile(delete=False, suffix=suffix) as tmp:
        tmp.write(await file.read())
        tmp_path = tmp.name
    try:
        loop = asyncio.get_event_loop()
        docs = await loop.run_in_executor(None, partial(_index_file, tmp_path, filename))
        entry = {"id": str(len(_documents)), "name": filename, "type": suffix.lstrip("."), "chunks": len(docs)}
        _documents.append(entry)
        _save_documents()
        return entry
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))
    finally:
        os.unlink(tmp_path)


@app.post("/api/url")
async def add_url(req: UrlRequest):
    try:
        loop = asyncio.get_event_loop()
        docs = await loop.run_in_executor(None, partial(_index_url, req.url))
        entry = {"id": str(len(_documents)), "name": req.url, "type": "url", "chunks": len(docs)}
        _documents.append(entry)
        _save_documents()
        return entry
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))


@app.delete("/api/documents/{doc_id}")
def delete_document(doc_id: str):
    global _documents
    _documents = [d for d in _documents if d["id"] != doc_id]
    _save_documents()
    return {"ok": True}


@app.post("/api/chat")
async def chat(req: ChatRequest):
    if not _documents:
        raise HTTPException(status_code=400, detail="No documents indexed yet.")
    try:
        loop = asyncio.get_event_loop()
        answer, sources_payload = await loop.run_in_executor(
            None, partial(_answer_question, req.question, req.model, req.k)
        )
        return {"answer": answer, "sources": sources_payload}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
