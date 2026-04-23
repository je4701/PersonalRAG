import { useState } from 'react';
import type { Message } from '../types';

export default function ChatMessage({ msg }: { msg: Message }) {
  const [showSources, setShowSources] = useState(false);
  const isUser = msg.role === 'user';

  return (
    <div className={`flex gap-3 ${isUser ? 'flex-row-reverse' : 'flex-row'}`}>
      <div className={`w-7 h-7 rounded-full shrink-0 flex items-center justify-center text-sm mt-1 ${isUser ? 'bg-violet-600 text-white' : 'bg-gray-200 text-gray-700'}`}>
        {isUser ? '👤' : '🧠'}
      </div>

      <div className={`max-w-[75%] space-y-1 ${isUser ? 'items-end' : 'items-start'} flex flex-col`}>
        <div className={`px-4 py-3 rounded-2xl text-sm leading-relaxed whitespace-pre-wrap ${isUser
          ? 'bg-violet-600 text-white rounded-tr-sm'
          : 'bg-white border border-gray-200 text-gray-800 rounded-tl-sm shadow-sm'}`}>
          {msg.content || <span className="opacity-50 italic">Thinking…</span>}
        </div>

        {msg.sources && msg.sources.length > 0 && (
          <div>
            <button
              onClick={() => setShowSources(v => !v)}
              className="text-[11px] text-violet-500 hover:text-violet-700 transition-colors flex items-center gap-1"
            >
              📚 {showSources ? 'Hide' : 'Show'} {msg.sources.length} source{msg.sources.length !== 1 ? 's' : ''}
            </button>

            {showSources && (
              <div className="mt-2 space-y-2">
                {msg.sources.map((src, i) => (
                  <div key={i} className="bg-violet-50 border border-violet-100 rounded-xl p-3 text-xs">
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-semibold text-violet-700 truncate max-w-[180px]" title={src.title}>
                        [{i + 1}] {src.title}
                      </span>
                      <span className="text-gray-400 ml-2 shrink-0">{Math.round(src.score * 100)}%</span>
                    </div>
                    {src.page != null && (
                      <p className="text-gray-400 mb-1">Page {src.page + 1}</p>
                    )}
                    <p className="text-gray-600 leading-relaxed line-clamp-3">{src.excerpt}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
