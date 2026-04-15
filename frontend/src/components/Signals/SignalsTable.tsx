import type { AnalysisResult } from '../../types';
import { SignalBadge } from './SignalBadge';

interface Props {
  analysis: AnalysisResult;
}

export function SignalsTable({ analysis }: Props) {
  const { indicatorSignals, optionStrategy, context, isValid, whyValid, whyInvalid } = analysis;

  return (
    <div className="space-y-4">
      {/* Señal combinada principal */}
      <div className={`rounded-xl p-4 border ${
        isValid ? 'border-green-fin/40 bg-green-fin/5' : 'border-yellow-fin/40 bg-yellow-fin/5'}`}>
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-3">
            <SignalBadge signal={analysis.finalSignal} />
            <span className={`text-sm font-semibold ${isValid ? 'text-green-fin' : 'text-yellow-fin'}`}>
              {isValid ? '✓ Señal Válida' : '⚠ Señal No Válida'}
            </span>
            <span className="text-sm text-[#8b949e]">
              Confluencia: <span className="font-mono font-bold text-[#e6edf3]">{analysis.confluenceScore}%</span>
            </span>
          </div>
        </div>
        <p className="text-xs text-[#8b949e]">{isValid ? whyValid : whyInvalid}</p>
      </div>

      {/* Tabla de indicadores */}
      <div className="bg-[#0d1117] border border-[#30363d] rounded-xl overflow-hidden">
        <div className="px-4 py-2 border-b border-[#30363d] bg-[#161b22] flex items-center gap-2">
          <span className="text-xs font-semibold text-[#8b949e] uppercase tracking-wider">Señales por Indicador</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-[#30363d]">
                {['Indicador','Señal','Fuerza','Valor','Razón'].map(h => (
                  <th key={h} className="px-3 py-2 text-left text-[#8b949e] font-medium whitespace-nowrap">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {indicatorSignals?.map((s, i) => (
                <tr key={i} className="border-b border-[#30363d]/50 hover:bg-[#161b22] transition-colors">
                  <td className="px-3 py-2.5 font-mono font-semibold text-[#79c0ff] whitespace-nowrap">
                    {s.indicator}
                  </td>
                  <td className="px-3 py-2.5">
                    <span className={`px-2 py-0.5 rounded text-xs font-semibold
                      ${s.signal === 'BUY'  ? 'bg-green-fin/20 text-green-fin' :
                        s.signal === 'SELL' ? 'bg-red-fin/20 text-red-fin'   :
                        'bg-[#30363d] text-[#8b949e]'}`}>
                      {s.signal}
                    </span>
                  </td>
                  <td className="px-3 py-2.5">
                    <div className="flex items-center gap-2">
                      <div className="w-16 bg-[#30363d] rounded-full h-1.5">
                        <div
                          className={`h-1.5 rounded-full transition-all ${
                            s.signal === 'BUY' ? 'bg-green-fin' :
                            s.signal === 'SELL' ? 'bg-red-fin' : 'bg-yellow-fin'}`}
                          style={{ width: `${Math.min(100, s.strength || 0)}%` }}
                        />
                      </div>
                      <span className="font-mono text-[#e6edf3]">{(s.strength || 0).toFixed(0)}%</span>
                    </div>
                  </td>
                  <td className="px-3 py-2.5 font-mono text-[#e6edf3]">
                    {typeof s.value === 'number' ? s.value.toFixed(3) : '—'}
                  </td>
                  <td className="px-3 py-2.5 text-[#8b949e] max-w-[280px]">
                    <span className="line-clamp-2">{s.reason}</span>
                  </td>
                </tr>
              ))}
              {/* Fila de confluencia */}
              <tr className="bg-[#161b22] border-t-2 border-[#30363d]">
                <td className="px-3 py-2.5 font-mono font-bold text-[#e6edf3]">CONFLUENCIA</td>
                <td className="px-3 py-2.5">
                  <SignalBadge signal={analysis.finalSignal} />
                </td>
                <td className="px-3 py-2.5">
                  <span className="font-mono font-bold text-[#e6edf3]">{analysis.confluenceScore}%</span>
                </td>
                <td className="px-3 py-2.5 text-[#8b949e]" colSpan={2}>
                  {indicatorSignals?.filter(s => s.signal === 'BUY').length}/{indicatorSignals?.length} indicadores en BUY ·{' '}
                  {indicatorSignals?.filter(s => s.signal === 'SELL').length}/{indicatorSignals?.length} en SELL
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* Contexto de mercado */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
        {[
          { label: 'Tendencia',       value: context?.trend,             color: context?.trend === 'UPTREND' ? 'text-green-fin' : context?.trend === 'DOWNTREND' ? 'text-red-fin' : 'text-yellow-fin' },
          { label: 'Volatilidad',     value: context?.volatility,        color: context?.volatility === 'HIGH' ? 'text-red-fin' : 'text-yellow-fin' },
          { label: 'Volumen',         value: context?.volume,            color: context?.volume === 'ABOVE_AVG' ? 'text-green-fin' : 'text-[#8b949e]' },
          { label: 'Flujo Inst.',     value: context?.institutionalFlow, color: context?.institutionalFlow === 'BULLISH' ? 'text-green-fin' : context?.institutionalFlow === 'BEARISH' ? 'text-red-fin' : 'text-[#8b949e]' },
        ].map(item => (
          <div key={item.label} className="bg-[#161b22] border border-[#30363d] rounded-lg p-3">
            <div className="text-[10px] text-[#8b949e] mb-1">{item.label}</div>
            <div className={`text-sm font-semibold ${item.color}`}>{item.value || '—'}</div>
          </div>
        ))}
      </div>

      {/* Estrategia de opciones */}
      {optionStrategy && (
        <div className="bg-[#0d1117] border border-[#d2a8ff]/30 rounded-xl p-4">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold text-[#8b949e] uppercase tracking-wider">Estrategia de Opciones</span>
            <span className="px-2 py-0.5 bg-[#d2a8ff]/20 text-[#d2a8ff] rounded text-xs font-semibold">
              {optionStrategy.selected?.replace(/_/g,' ')}
            </span>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-3">
            <div>
              <div className="text-[10px] text-[#8b949e]">Strike</div>
              <div className="font-mono font-bold text-[#e6edf3]">${optionStrategy.strike}</div>
            </div>
            <div>
              <div className="text-[10px] text-[#8b949e]">Expiración</div>
              <div className="font-mono text-[#e6edf3]">{optionStrategy.expiration}</div>
            </div>
            <div>
              <div className="text-[10px] text-[#8b949e]">Max Ganancia</div>
              <div className="font-mono text-green-fin">${optionStrategy.maxProfit === Infinity ? '∞' : optionStrategy.maxProfit?.toFixed(2)}</div>
            </div>
            <div>
              <div className="text-[10px] text-[#8b949e]">Max Pérdida</div>
              <div className="font-mono text-red-fin">${optionStrategy.maxLoss?.toFixed(2)}</div>
            </div>
          </div>

          {/* Greeks */}
          <div className="bg-[#161b22] rounded-lg p-3">
            <div className="text-[10px] text-[#8b949e] mb-2">GREEKS</div>
            <div className="grid grid-cols-5 gap-2 text-center">
              {[
                { name: 'Delta (Δ)', value: optionStrategy.greeks?.delta, color: 'text-[#79c0ff]' },
                { name: 'Gamma (Γ)', value: optionStrategy.greeks?.gamma, color: 'text-[#d2a8ff]' },
                { name: 'Theta (Θ)', value: optionStrategy.greeks?.theta, color: 'text-red-fin' },
                { name: 'Vega (ν)',  value: optionStrategy.greeks?.vega,  color: 'text-[#ffa657]' },
                { name: 'Rho (ρ)',   value: optionStrategy.greeks?.rho,   color: 'text-[#8b949e]' },
              ].map(g => (
                <div key={g.name}>
                  <div className={`font-mono font-bold ${g.color}`}>{g.value?.toFixed(4)}</div>
                  <div className="text-[9px] text-[#484f58]">{g.name}</div>
                </div>
              ))}
            </div>
          </div>

          {optionStrategy.recommended && optionStrategy.recommended !== optionStrategy.selected && (
            <div className="mt-2 text-xs text-[#8b949e]">
              💡 Estrategia sugerida por IA:{' '}
              <span className="text-[#d2a8ff] font-semibold">{optionStrategy.recommended?.replace(/_/g,' ')}</span>
            </div>
          )}
        </div>
      )}

      {/* Soportes y resistencias */}
      {analysis.levels?.length > 0 && (
        <div className="bg-[#0d1117] border border-[#30363d] rounded-xl overflow-hidden">
          <div className="px-4 py-2 border-b border-[#30363d] bg-[#161b22]">
            <span className="text-xs font-semibold text-[#8b949e] uppercase tracking-wider">Soportes & Resistencias</span>
          </div>
          <div className="p-3 grid grid-cols-2 gap-2">
            {analysis.levels.slice(0, 8).map((level, i) => (
              <div key={i} className={`flex items-center justify-between px-3 py-2 rounded-lg border
                ${level.type === 'support'
                  ? 'border-green-fin/30 bg-green-fin/5'
                  : 'border-red-fin/30 bg-red-fin/5'}`}>
                <span className={`text-xs font-semibold ${level.type === 'support' ? 'text-green-fin' : 'text-red-fin'}`}>
                  {level.type === 'support' ? '▲ Soporte' : '▼ Resistencia'}
                </span>
                <div className="text-right">
                  <div className="font-mono font-bold text-[#e6edf3] text-sm">${level.price}</div>
                  <div className="text-[9px] text-[#8b949e]">{level.touches} toques · {level.strength}%</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
