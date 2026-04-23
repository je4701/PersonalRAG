import { useRef, useState } from 'react';
import type { Document } from '../types';

interface Props {
  documents: Document[];
  onUpload: (file: File) => Promise<void>;
  onAddUrl: (url: string) => Promise<void>;
  onDelete: (id: string) => void;
  onClearChat: () => void;
}

const TYPE_ICON: Record<string, string> = {
  pdf: '📄', md: '📝', txt: '📃', docx: '📋', url: '🔗',
};

export default function Sidebar({ documents, onUpload, onAddUrl, onDelete, onClearChat }: Props) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [url, setUrl] = useState('');
  const [loading, setLoading] = useState(false);

  const handleFiles = async (files: FileList | null) => {
    if (!files) return;
    setLoading(true);
    for (const f of Array.from(files)) await onUpload(f);
    setLoading(false);
  };

  const handleUrl = async () => {
    if (!url.trim()) return;
    setLoading(true);
    await onAddUrl(url.trim());
    setUrl('');
    setLoading(false);
  };

  return (
    <aside className="w-68 flex flex-col bg-gray-50 border-r border-gray-200 h-full" style={{ width: 272 }}>
      <div className="px-4 py-4 border-b border-gray-200">
        <div className="flex items-center gap-2">
          <span className="text-xl">🧠</span>
          <div>
            <h1 className="text-sm font-semibold text-gray-900 leading-tight">Personal RAG</h1>
            <p className="text-xs text-gray-400">{documents.length} doc{documents.length !== 1 ? 's' : ''} indexed</p>
          </div>
        </div>
      </div>

      <div className="px-4 py-3 border-b border-gray-200 space-y-2">
        <p className="text-[11px] font-semibold text-gray-400 uppercase tracking-wider">Add Documents</p>
        <button
          onClick={() => fileRef.current?.click()}
          disabled={loading}
          className="w-full flex items-center gap-2 px-3 py-2 text-sm text-gray-700 bg-white border border-gray-200 rounded-lg hover:bg-gray-50 disabled:opacity-50 transition-colors"
        >
          <span>📁</span> {loading ? 'Indexing…' : 'Upload file'}
        </button>
        <div className="flex gap-1">
          <input
            type="url"
            value={url}
            onChange={e => setUrl(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && handleUrl()}
            placeholder="https://…"
            className="flex-1 px-2 py-1.5 text-xs border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-violet-400"
          />
          <button
            onClick={handleUrl}
            disabled={loading || !url.trim()}
            className="px-3 py-1.5 text-xs bg-violet-600 text-white rounded-lg hover:bg-violet-700 disabled:opacity-40 transition-colors"
          >
            Add
          </button>
        </div>
        <input ref={fileRef} type="file" multiple accept=".pdf,.txt,.md,.docx" className="hidden"
          onChange={e => handleFiles(e.target.files)} />
      </div>

      <div className="flex-1 overflow-y-auto px-4 py-3 space-y-2">
        {documents.length === 0 ? (
          <div className="text-center py-10">
            <p className="text-3xl mb-2">📂</p>
            <p className="text-xs text-gray-400">No documents yet.<br />Upload files to get started.</p>
          </div>
        ) : documents.map(doc => (
          <div key={doc.id} className="group flex items-start gap-2 p-2.5 bg-white border border-gray-200 rounded-lg hover:border-violet-200 transition-colors">
            <span className="text-base mt-0.5 shrink-0">{TYPE_ICON[doc.type] ?? '📄'}</span>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-medium text-gray-800 truncate" title={doc.name}>{doc.name}</p>
              <p className="text-[10px] text-gray-400 mt-0.5">{doc.chunks} chunk{doc.chunks !== 1 ? 's' : ''}</p>
            </div>
            <button
              onClick={() => onDelete(doc.id)}
              className="opacity-0 group-hover:opacity-100 text-gray-300 hover:text-red-400 text-xs shrink-0 transition-all"
            >✕</button>
          </div>
        ))}
      </div>

      <div className="px-4 py-3 border-t border-gray-200 space-y-2">
        <button
          onClick={onClearChat}
          className="w-full px-3 py-2 text-xs text-gray-500 bg-white border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
        >
          🗑️ Clear chat
        </button>
        <div className="flex items-center gap-2 text-[10px] text-gray-400">
          <span className="w-2 h-2 rounded-full bg-green-400 shrink-0"></span>
          Claude claude-sonnet-4-6 · MiniLM embeddings
        </div>
      </div>
    </aside>
  );
}
