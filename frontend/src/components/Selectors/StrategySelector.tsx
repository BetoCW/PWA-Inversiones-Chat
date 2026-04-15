import { useAppStore } from '../../store/useAppStore';

const STRATEGIES = [
  {
    id: 'IRON_CONDOR',      label: 'Iron Condor',
    desc: 'Lateral. Vende call y put spread. Máximo beneficio si precio se mantiene entre strikes.',
    risk: 'LOW', direction: 'NEUTRAL',
  },
  {
    id: 'STRADDLE',         label: 'Straddle',
    desc: 'Alta volatilidad. Compra call y put mismo strike. Beneficia de movimientos grandes en cualquier dirección.',
    risk: 'MEDIUM', direction: 'NEUTRAL',
  },
  {
    id: 'STRANGLE',         label: 'Strangle',
    desc: 'Alta volatilidad. Similar a straddle pero OTM. Más barato, requiere mayor movimiento.',
    risk: 'MEDIUM', direction: 'NEUTRAL',
  },
  {
    id: 'BULL_CALL_SPREAD',  label: 'Bull Call Spread',
    desc: 'Alcista. Compra call ITM + vende call OTM. Costo reducido, beneficio limitado al alza.',
    risk: 'LOW', direction: 'BULL',
  },
  {
    id: 'BEAR_PUT_SPREAD',   label: 'Bear Put Spread',
    desc: 'Bajista. Compra put ITM + vende put OTM. Beneficio limitado a la baja.',
    risk: 'LOW', direction: 'BEAR',
  },
  {
    id: 'COVERED_CALL',      label: 'Covered Call',
    desc: 'Neutro/alcista moderado. Vende call OTM teniendo acciones. Genera ingreso de prima.',
    risk: 'LOW', direction: 'NEUTRAL_BULL',
  },
  {
    id: 'PROTECTIVE_PUT',    label: 'Protective Put',
    desc: 'Seguro. Compra put para proteger posición en acciones. Limita pérdidas.',
    risk: 'LOW', direction: 'HEDGE',
  },
];

const DIRECTION_COLORS: Record<string, string> = {
  NEUTRAL:      'text-yellow-fin',
  BULL:         'text-green-fin',
  BEAR:         'text-red-fin',
  NEUTRAL_BULL: 'text-[#3fb950]',
  HEDGE:        'text-[#79c0ff]',
};

const RISK_COLORS: Record<string, string> = {
  LOW:    'text-green-fin',
  MEDIUM: 'text-yellow-fin',
  HIGH:   'text-red-fin',
};

export function StrategySelector() {
  const { selectedStrategy, setStrategy } = useAppStore();

  return (
    <div>
      <div className="text-xs font-semibold text-[#8b949e] uppercase tracking-wider mb-2">
        Estrategia de Opciones
      </div>
      <div className="space-y-1.5">
        {/* Ninguna */}
        <button
          onClick={() => setStrategy(null)}
          className={`w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs transition-all cursor-pointer
            ${!selectedStrategy
              ? 'bg-[#30363d]/50 border border-[#8b949e]/30 text-[#8b949e]'
              : 'bg-[#161b22] border border-transparent text-[#484f58] hover:text-[#8b949e]'}`}>
          <span className={`w-2 h-2 rounded-full flex-shrink-0 ${!selectedStrategy ? 'bg-[#8b949e]' : 'bg-[#30363d]'}`} />
          <span>Sin estrategia</span>
        </button>

        {STRATEGIES.map(s => {
          const active = selectedStrategy === s.id;
          return (
            <button
              key={s.id}
              onClick={() => setStrategy(active ? null : s.id)}
              title={s.desc}
              className={`w-full flex items-start gap-2 px-2.5 py-2 rounded-lg text-xs transition-all cursor-pointer text-left
                ${active
                  ? 'bg-[#d2a8ff]/10 border border-[#d2a8ff]/40 text-[#d2a8ff]'
                  : 'bg-[#161b22] border border-transparent text-[#8b949e] hover:border-[#30363d] hover:text-[#e6edf3]'}`}>
              <span className={`w-2 h-2 rounded-full flex-shrink-0 mt-0.5 ${active ? 'bg-[#d2a8ff]' : 'bg-[#30363d]'}`} />
              <div>
                <div className="font-semibold">{s.label}</div>
                <div className="flex gap-2 mt-0.5">
                  <span className={`${DIRECTION_COLORS[s.direction]} text-[9px]`}>{s.direction.replace('_',' ')}</span>
                  <span className="text-[#484f58] text-[9px]">·</span>
                  <span className={`${RISK_COLORS[s.risk]} text-[9px]`}>Riesgo {s.risk}</span>
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
