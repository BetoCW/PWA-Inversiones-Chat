import ReactMarkdown from 'react-markdown';
import type { ChatMessage as ChatMessageType } from '../../types';
import { SignalBadge } from '../Signals/SignalBadge';

interface Props {
  message: ChatMessageType;
}

export function ChatMessage({ message }: Props) {
  const isUser = message.role === 'user';
  const data   = message.analysisData;

  return (
    <div className={`flex gap-3 ${isUser ? 'flex-row-reverse' : 'flex-row'} mb-4`}>
      {/* Avatar */}
      <div className={`flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold
        ${isUser ? 'bg-blue-fin text-white' : 'bg-[#238636] text-white'}`}>
        {isUser ? 'TÚ' : 'AI'}
      </div>

      {/* Burbuja */}
      <div className={`max-w-[85%] ${isUser ? 'items-end' : 'items-start'} flex flex-col gap-2`}>
        {/* Texto */}
        <div className={`rounded-2xl px-4 py-3 text-sm leading-relaxed
          ${isUser
            ? 'bg-blue-fin/20 border border-blue-fin/30 text-[#e6edf3] rounded-tr-sm'
            : 'bg-[#161b22] border border-[#30363d] text-[#e6edf3] rounded-tl-sm'
          }`}>
          {message.loading ? (
            <div className="flex gap-1 items-center py-1">
              <span className="w-2 h-2 bg-[#8b949e] rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
              <span className="w-2 h-2 bg-[#8b949e] rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
              <span className="w-2 h-2 bg-[#8b949e] rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
            </div>
          ) : (
            <div className="prose prose-invert prose-sm max-w-none
              prose-headings:text-[#e6edf3] prose-headings:font-semibold
              prose-strong:text-[#e6edf3] prose-code:text-[#79c0ff]
              prose-code:bg-[#0d1117] prose-code:px-1 prose-code:rounded
              prose-a:text-blue-fin">
              <ReactMarkdown>{message.content}</ReactMarkdown>
            </div>
          )}
        </div>

        {/* Card de análisis adjunto */}
        {data && !message.loading && (
          <div className="w-full bg-[#0d1117] border border-[#30363d] rounded-xl p-3 text-xs">
            <div className="flex items-center justify-between mb-2">
              <span className="font-mono font-bold text-[#79c0ff] text-base">{data.symbol}</span>
              <div className="flex items-center gap-2">
                <SignalBadge signal={data.finalSignal} />
                <span className={`px-2 py-0.5 rounded-full text-xs font-semibold
                  ${data.confluenceScore >= 60 ? 'bg-green-fin/20 text-green-fin' : 'bg-yellow-fin/20 text-yellow-fin'}`}>
                  {data.confluenceScore}% confluencia
                </span>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2 mb-2">
              <div className="bg-[#161b22] rounded p-2">
                <div className="text-[#8b949e]">Precio</div>
                <div className="font-mono font-bold text-[#e6edf3]">${data.price?.toFixed(2)}</div>
              </div>
              <div className="bg-[#161b22] rounded p-2">
                <div className="text-[#8b949e]">Tendencia</div>
                <div className={`font-semibold ${
                  data.trend === 'UPTREND' ? 'text-green-fin' :
                  data.trend === 'DOWNTREND' ? 'text-red-fin' : 'text-yellow-fin'}`}>
                  {data.trend === 'UPTREND' ? '↑ Alcista' : data.trend === 'DOWNTREND' ? '↓ Bajista' : '→ Lateral'}
                </div>
              </div>
              <div className="bg-[#161b22] rounded p-2">
                <div className="text-[#8b949e]">Validez</div>
                <div className={`font-semibold ${data.isValid ? 'text-green-fin' : 'text-red-fin'}`}>
                  {data.isValid ? '✓ Válida' : '✗ Inválida'}
                </div>
              </div>
            </div>

            {/* Indicadores mini */}
            <div className="flex flex-wrap gap-1">
              {data.indicatorSignals?.map(s => (
                <span key={s.indicator} className={`px-2 py-0.5 rounded text-xs font-mono
                  ${s.signal === 'BUY'  ? 'bg-green-fin/20 text-green-fin' :
                    s.signal === 'SELL' ? 'bg-red-fin/20 text-red-fin'   :
                    'bg-[#30363d] text-[#8b949e]'}`}>
                  {s.indicator.split('(')[0]}: {s.signal}
                </span>
              ))}
            </div>

            {data.optionStrategy && (
              <div className="mt-2 pt-2 border-t border-[#30363d] flex items-center gap-2 flex-wrap">
                <span className="text-[#8b949e]">Opciones:</span>
                <span className="font-semibold text-[#d2a8ff]">{data.optionStrategy.selected?.replace(/_/g,' ')}</span>
                <span className="text-[#8b949e]">Strike:</span>
                <span className="font-mono text-[#e6edf3]">${data.optionStrategy.strike}</span>
                <span className="text-[#8b949e]">Exp:</span>
                <span className="font-mono text-[#e6edf3]">{data.optionStrategy.expiration}</span>
              </div>
            )}
          </div>
        )}

        {/* Timestamp */}
        <span className="text-[10px] text-[#484f58]">
          {new Date(message.timestamp).toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' })}
        </span>
      </div>
    </div>
  );
}
