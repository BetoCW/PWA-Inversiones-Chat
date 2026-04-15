import { useState } from 'react';
import { useAppStore } from '../../store/useAppStore';
import { CandlestickChart } from '../Chart/CandlestickChart';
import { SignalsTable } from '../Signals/SignalsTable';

type Tab = 'chart' | 'signals' | 'options';

export function AnalysisPanel() {
  const { currentAnalysis } = useAppStore();
  const [activeTab, setActiveTab] = useState<Tab>('chart');

  if (!currentAnalysis) {
    return (
      <div className="flex items-center justify-center h-full border-l border-[#30363d] bg-[#0d1117]">
        <div className="text-center text-[#484f58]">
          <div className="text-3xl mb-3">📊</div>
          <p className="text-sm">El análisis aparecerá aquí</p>
          <p className="text-xs mt-1">Pide un análisis en el chat</p>
        </div>
      </div>
    );
  }

  const tabs: Array<{ id: Tab; label: string }> = [
    { id: 'chart',   label: '📈 Gráfica'  },
    { id: 'signals', label: '🎯 Señales'  },
    { id: 'options', label: '⚡ Opciones' },
  ];

  return (
    <div className="flex flex-col h-full border-l border-[#30363d] bg-[#0d1117]">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-2 border-b border-[#30363d] bg-[#161b22] flex-shrink-0">
        <div className="flex items-center gap-2">
          <span className="font-mono font-bold text-[#79c0ff]">{currentAnalysis.symbol}</span>
          <span className="text-[#8b949e] text-xs">@ ${currentAnalysis.price?.toFixed(2)}</span>
          <span className={`text-xs px-1.5 py-0.5 rounded font-semibold
            ${currentAnalysis.isValid ? 'bg-green-fin/20 text-green-fin' : 'bg-yellow-fin/20 text-yellow-fin'}`}>
            {currentAnalysis.confluenceScore}%
          </span>
        </div>
        {/* Tabs */}
        <div className="flex gap-1">
          {tabs.map(t => (
            <button
              key={t.id}
              onClick={() => setActiveTab(t.id)}
              className={`px-3 py-1 rounded-lg text-xs transition-all cursor-pointer
                ${activeTab === t.id
                  ? 'bg-[#388bfd]/20 text-[#79c0ff] border border-[#388bfd]/30'
                  : 'text-[#8b949e] hover:text-[#e6edf3]'}`}>
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* Contenido */}
      <div className="flex-1 overflow-y-auto p-4">
        {activeTab === 'chart' && (
          <CandlestickChart analysis={currentAnalysis} height={400} />
        )}
        {(activeTab === 'signals' || activeTab === 'options') && (
          <SignalsTable analysis={currentAnalysis} />
        )}
      </div>
    </div>
  );
}
