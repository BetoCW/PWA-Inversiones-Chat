import type { FinalSignal } from '../../types';

const CONFIG: Record<string, { label: string; classes: string }> = {
  STRONG_BUY:  { label: '⬆⬆ COMPRA FUERTE', classes: 'bg-green-fin text-[#0d1117] font-bold' },
  BUY:         { label: '↑ COMPRA',          classes: 'bg-green-fin/80 text-[#0d1117] font-semibold' },
  WEAK_BUY:    { label: '↑ COMPRA DÉBIL',    classes: 'bg-green-fin/40 text-green-fin font-semibold' },
  HOLD:        { label: '→ ESPERAR',          classes: 'bg-yellow-fin/40 text-yellow-fin' },
  WEAK_SELL:   { label: '↓ VENTA DÉBIL',     classes: 'bg-red-fin/40 text-red-fin font-semibold' },
  SELL:        { label: '↓ VENTA',            classes: 'bg-red-fin/80 text-white font-semibold' },
  STRONG_SELL: { label: '⬇⬇ VENTA FUERTE',  classes: 'bg-red-fin text-white font-bold' },
};

export function SignalBadge({ signal }: { signal: FinalSignal | string }) {
  const cfg = CONFIG[signal] || { label: signal, classes: 'bg-[#30363d] text-[#8b949e]' };
  return (
    <span className={`px-2 py-0.5 rounded text-xs ${cfg.classes}`}>
      {cfg.label}
    </span>
  );
}
