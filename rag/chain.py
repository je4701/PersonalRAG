from langchain_groq import ChatGroq
from langchain_core.prompts import ChatPromptTemplate
from langchain_core.output_parsers import StrOutputParser
from langchain_core.runnables import RunnablePassthrough
from langchain_community.vectorstores import FAISS

PROMPT = ChatPromptTemplate.from_template("""You are a helpful assistant that answers questions based on the user's personal documents.
Use the context below to answer the question. If the answer is not in the context, say so clearly.
Be concise and cite which document the information comes from when possible.

Context:
{context}

Question: {question}

Answer:""")


def _format_docs(docs):
    parts = []
    for i, doc in enumerate(docs, 1):
        source = doc.metadata.get("source", "Unknown")
        page = doc.metadata.get("page", "")
        loc = f"{source}" + (f" (p.{page + 1})" if page != "" else "")
        parts.append(f"[{i}] {loc}\n{doc.page_content}")
    return "\n\n".join(parts)


def build_chain(store: FAISS, model: str = "llama-3.3-70b-versatile", k: int = 5):
    llm = ChatGroq(model=model)
    retriever = store.as_retriever(search_kwargs={"k": k})
    chain = (
        {"context": retriever | _format_docs, "question": RunnablePassthrough()}
        | PROMPT
        | llm
        | StrOutputParser()
    )
    return chain


def retrieve_sources(store: FAISS, query: str, k: int = 5):
    return store.similarity_search_with_score(query, k=k)
