import { useState } from 'react';
import { useAppStore } from '../../store/useAppStore';
import { IndicatorSelector } from '../Selectors/IndicatorSelector';
import { StrategySelector } from '../Selectors/StrategySelector';
import { TimeframeSelector } from '../Selectors/TimeframeSelector';
import { searchSP500 } from '../../services/api';
import type { SP500Component } from '../../types';

export function Sidebar() {
  const { sidebarOpen, toggleSidebar, selectedSymbol, setSymbol, sendMessage, clearMessages } = useAppStore();
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<SP500Component[]>([]);
  const [searching, setSearching] = useState(false);

  const handleSearch = async (q: string) => {
    setSearchQuery(q);
    if (q.length < 1) { setSearchResults([]); return; }
    setSearching(true);
    try {
      const results = await searchSP500(q);
      setSearchResults(results.slice(0, 8));
    } catch { setSearchResults([]); }
    setSearching(false);
  };

  const selectSymbol = (sym: string) => {
    setSymbol(sym);
    setSearchQuery('');
    setSearchResults([]);
    sendMessage(`Analiza ${sym} en el timeframe actual con los indicadores seleccionados`);
  };

  return (
    <>
      {/* Overlay móvil */}
      {sidebarOpen && (
        <div className="fixed inset-0 bg-black/50 z-10 md:hidden" onClick={toggleSidebar} />
      )}

      {/* Sidebar */}
      <aside className={`fixed md:relative z-20 h-full flex flex-col bg-[#0d1117] border-r border-[#30363d]
        transition-all duration-200 ${sidebarOpen ? 'w-64' : 'w-0 overflow-hidden'}`}>

        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-[#30363d] bg-[#161b22]">
          <div className="flex items-center gap-2">
            <span className="text-[#238636] text-lg">📈</span>
            <span className="font-bold text-[#e6edf3] text-sm">FinAI</span>
          </div>
          <button
            onClick={toggleSidebar}
            className="text-[#8b949e] hover:text-[#e6edf3] transition-colors p-1 rounded">
            ✕
          </button>
        </div>

        {/* Contenido scrollable */}
        <div className="flex-1 overflow-y-auto px-3 py-3 space-y-4">
          {/* Búsqueda de símbolo */}
          <div>
            <div className="text-xs font-semibold text-[#8b949e] uppercase tracking-wider mb-2">
              Símbolo S&P500
            </div>
            {selectedSymbol && (
              <div className="mb-2 px-2 py-1.5 bg-[#388bfd]/10 border border-[#388bfd]/30 rounded-lg flex items-center justify-between">
                <span className="font-mono font-bold text-[#79c0ff]">{selectedSymbol}</span>
                <button onClick={() => setSymbol('')} className="text-[#8b949e] text-xs hover:text-[#e6edf3]">✕</button>
              </div>
            )}
            <div className="relative">
              <input
                value={searchQuery}
                onChange={e => handleSearch(e.target.value)}
                placeholder="Buscar: AAPL, TSLA..."
                className="w-full bg-[#161b22] border border-[#30363d] rounded-lg px-3 py-1.5 text-xs
                  text-[#e6edf3] placeholder-[#484f58] outline-none focus:border-[#388bfd] transition-colors"
              />
              {searching && <span className="absolute right-2 top-1.5 text-[#8b949e] text-xs">...</span>}
            </div>
            {searchResults.length > 0 && (
              <div className="mt-1 bg-[#161b22] border border-[#30363d] rounded-lg overflow-hidden">
                {searchResults.map(c => (
                  <button
                    key={c.symbol}
                    onClick={() => selectSymbol(c.symbol)}
                    className="w-full flex items-center gap-2 px-3 py-2 hover:bg-[#1c2128] transition-colors text-left">
                    <span className="font-mono font-bold text-[#79c0ff] text-xs w-12">{c.symbol}</span>
                    <span className="text-[#8b949e] text-xs truncate">{c.name}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="border-t border-[#30363d]" />
          <TimeframeSelector />
          <div className="border-t border-[#30363d]" />
          <IndicatorSelector />
          <div className="border-t border-[#30363d]" />
          <StrategySelector />
        </div>

        {/* Footer */}
        <div className="px-3 py-3 border-t border-[#30363d]">
          <button
            onClick={clearMessages}
            className="w-full px-3 py-2 text-xs text-[#8b949e] hover:text-red-fin border border-[#30363d]
              hover:border-red-fin/50 rounded-lg transition-all">
            🗑 Nueva Sesión
          </button>
        </div>
      </aside>
    </>
  );
}
