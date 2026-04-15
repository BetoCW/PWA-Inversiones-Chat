import { useEffect } from 'react';
import { useAppStore } from './store/useAppStore';
import { Sidebar } from './components/Layout/Sidebar';
import { ChatWindow } from './components/Chat/ChatWindow';
import { AnalysisPanel } from './components/Layout/AnalysisPanel';
import { io } from 'socket.io-client';

export default function App() {
  const { sidebarOpen, toggleSidebar, updateLivePrice, currentAnalysis } = useAppStore();

  // Conectar WebSocket para precios en tiempo real
  useEffect(() => {
    const socket = io({ path: '/socket.io', transports: ['websocket', 'polling'] });
    socket.on('price', ({ symbol, price }: { symbol: string; price: number }) => {
      updateLivePrice(symbol, price);
    });
    return () => { socket.disconnect(); };
  }, [updateLivePrice]);

  // Suscribir al símbolo actual
  useEffect(() => {
    if (!currentAnalysis?.symbol) return;
    const socket = io({ path: '/socket.io', transports: ['websocket', 'polling'] });
    socket.emit('subscribe', currentAnalysis.symbol);
    return () => { socket.emit('unsubscribe', currentAnalysis.symbol); socket.disconnect(); };
  }, [currentAnalysis?.symbol]);

  return (
    <div className="flex h-screen bg-[#0d1117] text-[#e6edf3] font-sans overflow-hidden">
      {/* Sidebar */}
      <Sidebar />

      {/* Área principal */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Topbar */}
        <header className="flex items-center gap-3 px-4 py-2.5 border-b border-[#30363d] bg-[#161b22] flex-shrink-0">
          {!sidebarOpen && (
            <button
              onClick={toggleSidebar}
              className="text-[#8b949e] hover:text-[#e6edf3] transition-colors p-1">
              ☰
            </button>
          )}
          <span className="text-sm font-semibold text-[#e6edf3]">FinAI</span>
          <span className="text-xs text-[#484f58]">Análisis Financiero con Inteligencia Artificial</span>

          <div className="ml-auto flex items-center gap-3 text-xs text-[#8b949e]">
            {currentAnalysis && (
              <LivePriceBadge symbol={currentAnalysis.symbol} basePrice={currentAnalysis.price} />
            )}
            <span className="px-2 py-0.5 bg-[#238636]/20 text-[#3fb950] rounded text-[10px]">
              S&P500 ● LIVE
            </span>
          </div>
        </header>

        {/* Contenido: Chat + Panel de análisis */}
        <div className="flex-1 flex min-h-0">
          {/* Chat — ocupa el espacio disponible, mínimo razonable */}
          <div className={`flex flex-col min-h-0 ${currentAnalysis ? 'w-[45%]' : 'flex-1'} transition-all duration-300`}>
            <ChatWindow />
          </div>

          {/* Panel de análisis (sólo cuando hay análisis) */}
          {currentAnalysis && (
            <div className="flex-1 min-h-0 min-w-0">
              <AnalysisPanel />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function LivePriceBadge({ symbol, basePrice }: { symbol: string; basePrice: number }) {
  const livePrice = useAppStore(s => s.livePrice[symbol]);
  const price = livePrice || basePrice;
  const change = livePrice ? ((livePrice - basePrice) / basePrice) * 100 : 0;

  return (
    <div className="flex items-center gap-1.5">
      <span className="font-mono font-bold text-[#79c0ff]">{symbol}</span>
      <span className="font-mono text-[#e6edf3]">${price.toFixed(2)}</span>
      {livePrice && (
        <span className={`font-mono ${change >= 0 ? 'text-green-fin' : 'text-red-fin'}`}>
          {change >= 0 ? '+' : ''}{change.toFixed(2)}%
        </span>
      )}
      {livePrice && <span className="w-1.5 h-1.5 rounded-full bg-green-fin animate-pulse" />}
    </div>
  );
}
