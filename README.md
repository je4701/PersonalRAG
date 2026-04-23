# 🧠 Personal RAG

A full-stack AI application that lets you upload your own documents and ask questions about them using a Large Language Model. Built with a FastAPI backend, React frontend, and a LangChain RAG pipeline.

## Features

- Upload PDF, TXT, MD, and DOCX files
- Add web pages via URL
- Ask questions and get AI-generated answers based on your documents
- View source citations for every answer
- Documents are persisted between sessions

## Tech Stack

**Backend**
- Python + FastAPI
- LangChain (RAG pipeline)
- FAISS (vector database)
- HuggingFace sentence-transformers (local embeddings)
- Groq LLM API (llama-3.3-70b-versatile)

**Frontend**
- React + TypeScript
- Vite
- Tailwind CSS

## Getting Started

### Prerequisites
- Python 3.10+
- Node.js 18+
- Groq API key (free at https://console.groq.com)

### Backend Setup
```bash
pip install -r requirements.txt
cp .env.example .env
# Add your GROQ_API_KEY to .env
python -m uvicorn main:app --reload
```

### Frontend Setup
```bash
cd frontend
npm install
npm run dev
```

Open http://localhost:5173 in your browser.

## How It Works

1. Upload a document → it gets split into chunks and stored as vectors in FAISS
2. Ask a question → the question is converted to a vector and compared against stored vectors
3. The most similar chunks are retrieved and sent to the LLM along with your question
4. The LLM generates an answer grounded in your documents
