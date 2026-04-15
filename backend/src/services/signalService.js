/**
 * Motor de señales — genera señales de compra/venta con confluencia
 * Combina múltiples indicadores + soporte/resistencia + flujo institucional + noticias
 */

import { calculateIndicators, detectSupportResistance } from './indicatorService.js';
import { getBars } from './alpacaService.js';

const SIGNAL_WEIGHTS = {
  RSI:       1.2,
  MACD:      1.5,  // Mayor peso por ser señal de cruce
  BB:        1.0,
  STOCH:     0.9,
  EMA20:     0.8,
  EMA50:     1.0,
  EMA200:    1.2,
  SMA50:     0.9,
  SMA200:    1.1,
  WILLIAMSR: 0.8,
  OBV:       0.7,
  VWAP:      0.9,
};

/**
 * Genera señales completas para un símbolo
 * @param {string} symbol
 * @param {string} timeframe
 * @param {Array}  indicators  - ['RSI','MACD','BB',...]
 * @param {string} strategy    - estrategia de opciones seleccionada
 * @param {Object} context     - { news, institutionalFlow }
 */
export async function generateSignals(symbol, timeframe = '1Day', indicators = ['RSI','MACD','BB'], strategy = null, context = {}) {
  // 1. Obtener datos de mercado
  const candles = await getBars(symbol, timeframe, 300);
  if (!candles || candles.length < 60) throw new Error('Datos insuficientes');

  const price = candles[candles.length - 1].c;

  // 2. Calcular indicadores
  const indResults = calculateIndicators(candles, indicators);

  // 3. Detectar soportes/resistencias y tendencia
  const srData = detectSupportResistance(candles);

  // 4. Señales individuales
  const indicatorSignals = indicators.map(ind => {
    const r = indResults[ind] || {};
    return {
      indicator: r.name || ind,
      signal:    r.signal || 'HOLD',
      value:     r.current?.MACD ?? r.current?.k ?? r.current ?? null,
      strength:  r.strength || 0,
      reason:    buildReason(ind, r),
      extra:     r,
    };
  });

  // 5. Calcular confluencia
  const confluence = computeConfluence(indicatorSignals);

  // 6. Determinar señal final
  const finalSignal = resolveFinalSignal(confluence, srData, context);

  // 7. Analizar opciones si hay estrategia seleccionada
  const optionStrategy = strategy
    ? analyzeOptionStrategy(strategy, price, srData, confluence)
    : null;

  // 8. Determinar plazo (short/medium/long) según timeframe
  const horizon = resolveHorizon(timeframe);

  // 9. Construir resultado
  return {
    symbol,
    timeframe,
    timestamp: candles[candles.length - 1].t,
    price,
    finalSignal:     finalSignal.signal,
    confluenceScore: confluence.score,
    isValid:         confluence.score >= 60 && finalSignal.signal !== 'HOLD',
    indicatorSignals,
    levels:          srData.levels,
    trend:           srData.trend,
    optionStrategy,
    horizon,
    context: {
      trend:             srData.trend,
      volatility:        resolveVolatility(indResults),
      volume:            resolveVolumeContext(candles),
      institutionalFlow: context.institutionalFlow || 'NEUTRAL',
      newsImpact:        context.newsImpact || null,
      newsHeadline:      context.newsHeadline || null,
    },
    summary:    buildSummary(symbol, finalSignal, confluence, srData, price),
    whyValid:   finalSignal.whyValid,
    whyInvalid: finalSignal.whyInvalid,
    candles,       // para el gráfico (últimas 200)
    indicators: indResults,  // valores calculados para overlay
  };
}

// ── Helpers ──────────────────────────────────────────────────────────────────

function computeConfluence(signals) {
  let buyScore  = 0, sellScore = 0, totalWeight = 0;

  for (const s of signals) {
    const weight = SIGNAL_WEIGHTS[s.indicator?.split('(')[0].toUpperCase().replace(/\d/g,'')] || 1.0;
    totalWeight += weight;
    if (s.signal === 'BUY')  buyScore  += weight * (s.strength / 100);
    if (s.signal === 'SELL') sellScore += weight * (s.strength / 100);
  }

  const buyPct  = totalWeight > 0 ? (buyScore  / totalWeight) * 100 : 0;
  const sellPct = totalWeight > 0 ? (sellScore / totalWeight) * 100 : 0;
  const score   = Math.max(buyPct, sellPct);
  const side    = buyPct > sellPct ? 'BUY' : sellPct > buyPct ? 'SELL' : 'NEUTRAL';

  return { score: +score.toFixed(1), side, buyPct: +buyPct.toFixed(1), sellPct: +sellPct.toFixed(1) };
}

function resolveFinalSignal(confluence, srData, context) {
  const { score, side } = confluence;
  let signal    = 'HOLD';
  let whyValid  = '';
  let whyInvalid = '';

  if (score >= 80)      signal = side === 'BUY' ? 'STRONG_BUY'  : 'STRONG_SELL';
  else if (score >= 60) signal = side === 'BUY' ? 'BUY'         : 'SELL';
  else if (score >= 40) signal = side === 'BUY' ? 'WEAK_BUY'    : 'WEAK_SELL';

  // Ajuste por tendencia de mercado
  if (srData.trend === 'UPTREND'   && side === 'SELL' && score < 70) signal = 'HOLD';
  if (srData.trend === 'DOWNTREND' && side === 'BUY'  && score < 70) signal = 'HOLD';

  // Ajuste por flujo institucional
  if (context.institutionalFlow === 'BULLISH' && side === 'BUY')  signal = upgradeSignal(signal);
  if (context.institutionalFlow === 'BEARISH' && side === 'SELL') signal = upgradeSignal(signal);

  if (score >= 60) {
    whyValid = `${score}% de confluencia entre indicadores (${side}). Tendencia: ${srData.trend}.`;
    if (context.institutionalFlow && context.institutionalFlow !== 'NEUTRAL')
      whyValid += ` Flujo institucional ${context.institutionalFlow}.`;
    if (context.newsHeadline) whyValid += ` Noticia relevante: "${context.newsHeadline}".`;
  } else {
    whyInvalid = `Solo ${score}% de confluencia — indicadores divididos. Se requiere >= 60% para señal válida.`;
  }

  return { signal, whyValid, whyInvalid };
}

function upgradeSignal(signal) {
  const map = {
    'WEAK_BUY': 'BUY', 'BUY': 'STRONG_BUY',
    'WEAK_SELL': 'SELL', 'SELL': 'STRONG_SELL',
  };
  return map[signal] || signal;
}

function analyzeOptionStrategy(strategy, price, srData, confluence) {
  const supports    = srData.levels.filter(l => l.type === 'support'    && l.price < price).sort((a,b) => b.price - a.price);
  const resistances = srData.levels.filter(l => l.type === 'resistance' && l.price > price).sort((a,b) => a.price - b.price);
  const support     = supports[0]?.price    || price * 0.95;
  const resistance  = resistances[0]?.price || price * 1.05;

  const strategies = {
    'IRON_CONDOR': {
      description: 'Vender call spread + put spread. Beneficia de baja volatilidad (precio entre strikes).',
      legs: [
        { type: 'SELL_PUT',  strike: +(support * 0.98).toFixed(0)    },
        { type: 'BUY_PUT',   strike: +(support * 0.95).toFixed(0)    },
        { type: 'SELL_CALL', strike: +(resistance * 1.02).toFixed(0) },
        { type: 'BUY_CALL',  strike: +(resistance * 1.05).toFixed(0) },
      ],
      maxProfit: +(price * 0.02).toFixed(2),
      maxLoss:   +(price * 0.05).toFixed(2),
      breakeven: [+(support * 0.97).toFixed(2), +(resistance * 1.03).toFixed(2)],
      bestWhen:  'SIDEWAYS',
    },
    'STRADDLE': {
      description: 'Comprar call + put al mismo strike/expiración. Beneficia de alta volatilidad.',
      legs: [
        { type: 'BUY_CALL', strike: +price.toFixed(0) },
        { type: 'BUY_PUT',  strike: +price.toFixed(0) },
      ],
      maxProfit: Infinity,
      maxLoss:   +(price * 0.04).toFixed(2),
      breakeven: [+(price * 0.96).toFixed(2), +(price * 1.04).toFixed(2)],
      bestWhen:  'HIGH_VOLATILITY',
    },
    'STRANGLE': {
      description: 'Comprar OTM call + OTM put. Similar a straddle pero más barato.',
      legs: [
        { type: 'BUY_CALL', strike: +(resistance * 1.02).toFixed(0) },
        { type: 'BUY_PUT',  strike: +(support * 0.98).toFixed(0)   },
      ],
      maxProfit: Infinity,
      maxLoss:   +(price * 0.025).toFixed(2),
      breakeven: [+(support * 0.975).toFixed(2), +(resistance * 1.025).toFixed(2)],
      bestWhen:  'HIGH_VOLATILITY',
    },
    'BULL_CALL_SPREAD': {
      description: 'Comprar call ITM + vender call OTM. Costo menor, beneficio limitado al alza.',
      legs: [
        { type: 'BUY_CALL',  strike: +(price * 0.99).toFixed(0) },
        { type: 'SELL_CALL', strike: +(resistance).toFixed(0)   },
      ],
      maxProfit: +(resistance - price * 0.99).toFixed(2),
      maxLoss:   +(price * 0.02).toFixed(2),
      breakeven: [+(price * 1.02).toFixed(2)],
      bestWhen:  'UPTREND',
    },
    'BEAR_PUT_SPREAD': {
      description: 'Comprar put ITM + vender put OTM. Beneficio limitado a la baja.',
      legs: [
        { type: 'BUY_PUT',  strike: +(price * 1.01).toFixed(0) },
        { type: 'SELL_PUT', strike: +(support).toFixed(0)      },
      ],
      maxProfit: +(price * 1.01 - support).toFixed(2),
      maxLoss:   +(price * 0.02).toFixed(2),
      breakeven: [+(price * 0.98).toFixed(2)],
      bestWhen:  'DOWNTREND',
    },
    'COVERED_CALL': {
      description: 'Tener acciones + vender call OTM. Ingreso de prima, limita ganancia al alza.',
      legs: [
        { type: 'SELL_CALL', strike: +(resistance).toFixed(0) },
      ],
      maxProfit: +(resistance - price + price * 0.015).toFixed(2),
      maxLoss:   +(price * 0.95).toFixed(2),
      breakeven: [+(price * 0.985).toFixed(2)],
      bestWhen:  'SIDEWAYS_BULLISH',
    },
    'PROTECTIVE_PUT': {
      description: 'Tener acciones + comprar put. Seguro contra caída.',
      legs: [
        { type: 'BUY_PUT', strike: +(support).toFixed(0) },
      ],
      maxProfit: Infinity,
      maxLoss:   +(price - support + price * 0.01).toFixed(2),
      breakeven: [+(price * 1.01).toFixed(2)],
      bestWhen:  'UNCERTAIN',
    },
  };

  const selected = strategies[strategy?.toUpperCase().replace(/ /g,'_')] || strategies['BULL_CALL_SPREAD'];

  // Greeks estimadas (simplificadas)
  const dteDefault = 30;
  const greeks = estimateGreeks(strategy, price, selected.legs?.[0]?.strike, dteDefault);

  // Sugerir la mejor estrategia según el análisis
  const recommended = suggestStrategy(confluence, srData);

  return {
    selected:    strategy,
    recommended,
    details:     selected,
    strike:      selected.legs?.[0]?.strike,
    expiration:  getNextExpiration(dteDefault),
    greeks,
    maxProfit:   selected.maxProfit,
    maxLoss:     selected.maxLoss,
    breakeven:   selected.breakeven,
    confidence:  +Math.min(95, confluence.score * 0.9).toFixed(1),
  };
}

function estimateGreeks(strategy, price, strike, dte) {
  // Estimacion simplificada de greeks (en produccion usar Black-Scholes real)
  const moneyness = strike ? (price - strike) / price : 0;
  const t = dte / 365;
  const isCall = strategy?.includes('CALL') || strategy?.includes('BULL');
  const delta  = isCall ? Math.max(0.1, Math.min(0.9, 0.5 + moneyness * 2)) : -Math.max(0.1, Math.min(0.9, 0.5 - moneyness * 2));
  return {
    delta:  +delta.toFixed(3),
    gamma:  +(0.05 * (1 - Math.abs(moneyness) * 2)).toFixed(4),
    theta:  +(-price * 0.0005 / Math.sqrt(dte)).toFixed(4),
    vega:   +(price * 0.01 * Math.sqrt(t)).toFixed(4),
    rho:    +(delta * price * 0.05 * t).toFixed(4),
  };
}

function suggestStrategy(confluence, srData) {
  const { side, score } = confluence;
  const { trend } = srData;
  if (trend === 'SIDEWAYS')                              return 'IRON_CONDOR';
  if (side === 'BUY'  && trend === 'UPTREND'   && score >= 65) return 'BULL_CALL_SPREAD';
  if (side === 'SELL' && trend === 'DOWNTREND' && score >= 65) return 'BEAR_PUT_SPREAD';
  if (score < 50)                                        return 'STRADDLE';
  return 'COVERED_CALL';
}

function getNextExpiration(dte) {
  const d = new Date();
  d.setDate(d.getDate() + dte);
  return d.toISOString().split('T')[0];
}

function resolveHorizon(timeframe) {
  if (['1Min','5Min','15Min'].includes(timeframe)) return 'SHORT';
  if (['1Hour','4Hour'].includes(timeframe))       return 'MEDIUM';
  return 'LONG';
}

function resolveVolatility(indResults) {
  const atr = indResults['ATR'];
  if (!atr) return 'MEDIUM';
  return atr.volatility || 'MEDIUM';
}

function resolveVolumeContext(candles) {
  const recent  = candles.slice(-5).map(c => c.v);
  const history = candles.slice(-50, -5).map(c => c.v);
  const avgRecent  = recent.reduce((a, v) => a + v, 0) / recent.length;
  const avgHistory = history.reduce((a, v) => a + v, 0) / history.length;
  if (avgRecent > avgHistory * 1.3) return 'ABOVE_AVG';
  if (avgRecent < avgHistory * 0.7) return 'BELOW_AVG';
  return 'AVERAGE';
}

function buildReason(ind, r) {
  if (!r || r.error) return 'Error calculando indicador';
  const upper = ind.toUpperCase();
  if (upper === 'RSI')    return `RSI=${r.current?.toFixed(1)} — ${r.overbought ? 'Sobrecompra >70' : r.oversold ? 'Sobreventa <30' : 'Zona neutral'}`;
  if (upper === 'MACD')   return `MACD=${r.current?.MACD?.toFixed(3)} / Signal=${r.current?.signal?.toFixed(3)} — ${r.isBullish ? 'MACD sobre señal (alcista)' : 'MACD bajo señal (bajista)'}`;
  if (upper === 'BB')     return `%B=${r.percentB?.toFixed(2)} — ${r.percentB > 0.95 ? 'Precio en banda superior (venta)' : r.percentB < 0.05 ? 'Precio en banda inferior (compra)' : 'Precio dentro de bandas'}`;
  if (upper.startsWith('EMA')) return `Precio ${r.aboveEMA ? 'SOBRE' : 'BAJO'} ${r.name}`;
  if (upper.startsWith('SMA')) return `Precio ${r.aboveSMA ? 'SOBRE' : 'BAJO'} ${r.name}`;
  if (upper === 'STOCH')  return `K=${r.current?.k?.toFixed(1)} — ${r.overbought ? 'Sobrecompra >80' : r.oversold ? 'Sobreventa <20' : 'Zona neutral'}`;
  if (upper === 'OBV')    return `OBV ${r.increasing ? 'aumentando (acumulacion)' : 'disminuyendo (distribucion)'}`;
  return `${r.signal} (fuerza: ${r.strength?.toFixed(0)}%)`;
}

function buildSummary(symbol, finalSignal, confluence, srData, price) {
  const action = finalSignal.signal.replace('_', ' ');
  return `${symbol} @ $${price.toFixed(2)} — Señal: ${action} con ${confluence.score}% de confluencia. Tendencia: ${srData.trend}.`;
}
