import { useEffect, useRef, useState } from 'react';
import Sidebar from './components/Sidebar';
import ChatMessage from './components/ChatMessage';
import type { Document, Message } from './types';
import './index.css';

export default function App() {
  const [documents, setDocuments] = useState<Document[]>([]);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [streaming, setStreaming] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetch('/api/documents')
      .then(r => r.json())
      .then(setDocuments)
      .catch(() => {});
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleUpload = async (file: File) => {
    const form = new FormData();
    form.append('file', file);
    const res = await fetch('/api/upload', { method: 'POST', body: form });
    if (!res.ok) { alert((await res.json()).detail); return; }
    const doc: Document = await res.json();
    setDocuments(prev => [...prev, doc]);
  };

  const handleAddUrl = async (url: string) => {
    const res = await fetch('/api/url', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url }),
    });
    if (!res.ok) { alert((await res.json()).detail); return; }
    const doc: Document = await res.json();
    setDocuments(prev => [...prev, doc]);
  };

  const handleDelete = async (id: string) => {
    await fetch(`/api/documents/${id}`, { method: 'DELETE' });
    setDocuments(prev => prev.filter(d => d.id !== id));
  };

  const sendMessage = async () => {
    const question = input.trim();
    if (!question || streaming) return;
    setInput('');

    const userMsg: Message = { id: crypto.randomUUID(), role: 'user', content: question };
    const assistantId = crypto.randomUUID();
    const assistantMsg: Message = { id: assistantId, role: 'assistant', content: '' };

    setMessages(prev => [...prev, userMsg, assistantMsg]);
    setStreaming(true);

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question, k: 5 }),
      });

      if (!res.ok) {
        const err = await res.json();
        setMessages(prev => prev.map(m =>
          m.id === assistantId ? { ...m, content: `Error: ${err.detail}` } : m));
        return;
      }

      const data = await res.json();
      setMessages(prev => prev.map(m =>
        m.id === assistantId ? { ...m, content: data.answer, sources: data.sources } : m));
    } finally {
      setStreaming(false);
    }
  };

  return (
    <div className="flex h-full w-full">
      <Sidebar
        documents={documents}
        onUpload={handleUpload}
        onAddUrl={handleAddUrl}
        onDelete={handleDelete}
        onClearChat={() => setMessages([])}
      />

      <main className="flex-1 flex flex-col bg-gray-50 overflow-hidden">
        <div className="px-6 py-4 bg-white border-b border-gray-200 shrink-0">
          <h2 className="text-sm font-semibold text-gray-900">Chat with your documents</h2>
          <p className="text-xs text-gray-400">Answers are grounded in your uploaded files.</p>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-6 space-y-5">
          {messages.length === 0 && (
            <div className="flex flex-col items-center justify-center h-full text-center gap-3">
              <span className="text-5xl">💬</span>
              <p className="text-gray-500 text-sm">Ask a question about your documents.</p>
              {documents.length === 0 && (
                <p className="text-xs text-amber-500">Add documents in the sidebar first.</p>
              )}
            </div>
          )}
          {messages.map(msg => <ChatMessage key={msg.id} msg={msg} />)}
          <div ref={bottomRef} />
        </div>

        <div className="px-6 py-4 bg-white border-t border-gray-200 shrink-0">
          <div className="flex gap-3 items-end">
            <textarea
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage(); } }}
              placeholder="Ask a question… (Enter to send, Shift+Enter for newline)"
              rows={2}
              disabled={streaming}
              className="flex-1 resize-none px-4 py-3 text-sm border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-violet-400 disabled:opacity-50 leading-relaxed"
            />
            <button
              onClick={sendMessage}
              disabled={streaming || !input.trim()}
              className="px-5 py-3 bg-violet-600 text-white text-sm font-medium rounded-xl hover:bg-violet-700 disabled:opacity-40 transition-colors shrink-0"
            >
              {streaming ? '…' : 'Send'}
            </button>
          </div>
        </div>
      </main>
    </div>
  );
}
