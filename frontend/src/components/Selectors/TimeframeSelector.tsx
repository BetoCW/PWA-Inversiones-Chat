import { useAppStore } from '../../store/useAppStore';
import type { Timeframe } from '../../types';

const TIMEFRAMES: Array<{ id: Timeframe; label: string; horizon: string }> = [
  { id: '1Min',   label: '1m',   horizon: 'Corto' },
  { id: '5Min',   label: '5m',   horizon: 'Corto' },
  { id: '15Min',  label: '15m',  horizon: 'Corto' },
  { id: '1Hour',  label: '1h',   horizon: 'Medio' },
  { id: '4Hour',  label: '4h',   horizon: 'Medio' },
  { id: '1Day',   label: '1D',   horizon: 'Largo' },
  { id: '1Week',  label: '1S',   horizon: 'Largo' },
  { id: '1Month', label: '1M',   horizon: 'Largo' },
];

export function TimeframeSelector() {
  const { selectedTimeframe, setTimeframe } = useAppStore();

  return (
    <div>
      <div className="text-xs font-semibold text-[#8b949e] uppercase tracking-wider mb-2">Temporalidad</div>
      <div className="grid grid-cols-4 gap-1">
        {TIMEFRAMES.map(tf => (
          <button
            key={tf.id}
            onClick={() => setTimeframe(tf.id)}
            className={`py-1.5 rounded-lg text-xs font-mono font-semibold transition-all cursor-pointer
              ${selectedTimeframe === tf.id
                ? 'bg-[#388bfd]/20 border border-[#388bfd]/50 text-[#79c0ff]'
                : 'bg-[#161b22] border border-[#30363d] text-[#8b949e] hover:text-[#e6edf3]'}`}>
            {tf.label}
          </button>
        ))}
      </div>
      <div className="text-[10px] text-[#484f58] mt-1">
        Horizonte: {TIMEFRAMES.find(t => t.id === selectedTimeframe)?.horizon}
      </div>
    </div>
  );
}
