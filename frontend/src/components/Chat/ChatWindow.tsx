import { useRef, useEffect, useState, useCallback } from 'react';
import { useAppStore } from '../../store/useAppStore';
import { ChatMessage } from './ChatMessage';

const SUGGESTIONS = [
  'Analiza AAPL con RSI y MACD',
  'Señales de NVDA con Iron Condor',
  'TSLA diario con Bollinger Bands y EMA50',
  'Analiza SPY con todos los indicadores',
  'MSFT con estrategia Bull Call Spread',
];

export function ChatWindow() {
  const { messages, isLoading, sendMessage, selectedIndicators, selectedStrategy, selectedTimeframe } = useAppStore();
  const [input, setInput]   = useState('');
  const bottomRef           = useRef<HTMLDivElement>(null);
  const textareaRef         = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = useCallback(async () => {
    const text = input.trim();
    if (!text || isLoading) return;
    setInput('');
    await sendMessage(text);
  }, [input, isLoading, sendMessage]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleSuggestion = (s: string) => {
    setInput(s);
    textareaRef.current?.focus();
  };

  const isEmpty = messages.length === 0;

  return (
    <div className="flex flex-col h-full">
      {/* Área de mensajes */}
      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-1 scrollbar-thin scrollbar-track-transparent scrollbar-thumb-[#30363d]">
        {isEmpty ? (
          <div className="flex flex-col items-center justify-center h-full gap-6 py-12">
            {/* Logo / Título */}
            <div className="text-center">
              <div className="text-4xl mb-3">📈</div>
              <h1 className="text-2xl font-bold text-[#e6edf3] mb-1">FinAI</h1>
              <p className="text-[#8b949e] text-sm max-w-md">
                Análisis financiero con IA. Pregunta por cualquier acción del S&P 500 combinando
                indicadores técnicos y estrategias de opciones.
              </p>
            </div>

            {/* Config activa */}
            <div className="flex gap-2 flex-wrap justify-center text-xs">
              <span className="px-2 py-1 bg-[#161b22] border border-[#30363d] rounded text-[#8b949e]">
                📊 {selectedIndicators.join(', ')}
              </span>
              {selectedStrategy && (
                <span className="px-2 py-1 bg-[#161b22] border border-[#30363d] rounded text-[#d2a8ff]">
                  ⚡ {selectedStrategy.replace(/_/g,' ')}
                </span>
              )}
              <span className="px-2 py-1 bg-[#161b22] border border-[#30363d] rounded text-[#79c0ff]">
                ⏱ {selectedTimeframe}
              </span>
            </div>

            {/* Sugerencias */}
            <div className="grid grid-cols-1 gap-2 w-full max-w-lg">
              {SUGGESTIONS.map(s => (
                <button
                  key={s}
                  onClick={() => handleSuggestion(s)}
                  className="text-left px-4 py-2.5 bg-[#161b22] border border-[#30363d] rounded-lg
                    hover:border-[#388bfd] hover:bg-[#1c2128] transition-all text-sm text-[#8b949e]
                    hover:text-[#e6edf3] cursor-pointer">
                  <span className="text-[#388bfd] mr-2">›</span>{s}
                </button>
              ))}
            </div>
          </div>
        ) : (
          messages.map(msg => <ChatMessage key={msg.id} message={msg} />)
        )}
        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <div className="border-t border-[#30363d] px-4 py-3 bg-[#0d1117]">
        <div className="flex gap-2 items-end bg-[#161b22] border border-[#30363d] rounded-xl p-2
          focus-within:border-[#388bfd] transition-colors">
          <textarea
            ref={textareaRef}
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Pregunta algo... ej: Analiza AAPL con RSI y MACD usando Iron Condor"
            rows={1}
            disabled={isLoading}
            className="flex-1 bg-transparent resize-none outline-none text-sm text-[#e6edf3]
              placeholder-[#484f58] min-h-[24px] max-h-[120px] py-1 px-2 disabled:opacity-50"
            style={{ height: 'auto' }}
            onInput={e => {
              const t = e.target as HTMLTextAreaElement;
              t.style.height = 'auto';
              t.style.height = Math.min(t.scrollHeight, 120) + 'px';
            }}
          />
          <button
            onClick={handleSend}
            disabled={!input.trim() || isLoading}
            className="flex-shrink-0 w-8 h-8 bg-[#238636] rounded-lg flex items-center justify-center
              hover:bg-[#2ea043] transition-colors disabled:opacity-40 disabled:cursor-not-allowed">
            {isLoading ? (
              <svg className="animate-spin w-4 h-4 text-white" viewBox="0 0 24 24" fill="none">
                <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" strokeDasharray="31" strokeDashoffset="10"/>
              </svg>
            ) : (
              <svg className="w-4 h-4 text-white" viewBox="0 0 24 24" fill="currentColor">
                <path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z"/>
              </svg>
            )}
          </button>
        </div>
        <div className="flex justify-between items-center mt-1.5 px-1">
          <span className="text-[10px] text-[#484f58]">Enter para enviar · Shift+Enter nueva línea</span>
          <span className="text-[10px] text-[#484f58]">{messages.length} mensajes</span>
        </div>
      </div>
    </div>
  );
}
