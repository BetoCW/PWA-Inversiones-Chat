import { useAppStore } from '../../store/useAppStore';

const INDICATORS = [
  { id: 'RSI',      label: 'RSI',                  desc: 'Relative Strength Index (14)' },
  { id: 'MACD',     label: 'MACD',                 desc: 'Moving Average Convergence Divergence' },
  { id: 'BB',       label: 'Bollinger Bands',       desc: 'Bandas de Bollinger (20,2)' },
  { id: 'STOCH',    label: 'Stochastic',            desc: 'Oscilador Estocástico (14,3)' },
  { id: 'EMA20',    label: 'EMA 20',               desc: 'Media móvil exponencial 20' },
  { id: 'EMA50',    label: 'EMA 50',               desc: 'Media móvil exponencial 50' },
  { id: 'EMA200',   label: 'EMA 200',              desc: 'Media móvil exponencial 200' },
  { id: 'SMA50',    label: 'SMA 50',               desc: 'Media móvil simple 50' },
  { id: 'SMA200',   label: 'SMA 200',              desc: 'Media móvil simple 200' },
  { id: 'ATR',      label: 'ATR',                  desc: 'Average True Range (14)' },
  { id: 'WILLIAMSR',label: 'Williams %R',           desc: 'Williams Percent Range (14)' },
  { id: 'OBV',      label: 'OBV',                  desc: 'On Balance Volume' },
  { id: 'VWAP',     label: 'VWAP',                 desc: 'Volume Weighted Average Price' },
];

export function IndicatorSelector() {
  const { selectedIndicators, setIndicators } = useAppStore();

  const toggle = (id: string) => {
    if (selectedIndicators.includes(id)) {
      if (selectedIndicators.length === 1) return; // al menos 1
      setIndicators(selectedIndicators.filter(i => i !== id));
    } else {
      setIndicators([...selectedIndicators, id]);
    }
  };

  return (
    <div>
      <div className="text-xs font-semibold text-[#8b949e] uppercase tracking-wider mb-2">
        Indicadores ({selectedIndicators.length})
      </div>
      <div className="space-y-1">
        {INDICATORS.map(ind => {
          const active = selectedIndicators.includes(ind.id);
          return (
            <button
              key={ind.id}
              onClick={() => toggle(ind.id)}
              title={ind.desc}
              className={`w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs transition-all cursor-pointer
                ${active
                  ? 'bg-[#388bfd]/20 border border-[#388bfd]/50 text-[#79c0ff]'
                  : 'bg-[#161b22] border border-transparent text-[#8b949e] hover:border-[#30363d] hover:text-[#e6edf3]'}`}>
              <span className={`w-2 h-2 rounded-full flex-shrink-0 ${active ? 'bg-[#388bfd]' : 'bg-[#30363d]'}`} />
              <span className="font-mono font-medium">{ind.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
