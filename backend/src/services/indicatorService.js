/**
 * Motor de indicadores técnicos
 * Calcula RSI, MACD, Bollinger Bands, EMA, SMA, Volume, Stochastic, ATR, VWAP
 * Usa la librería 'technicalindicators' como base
 */

import TI from 'technicalindicators';

const {
  RSI, MACD, BollingerBands, EMA, SMA,
  Stochastic, ATR, VWAP, WilliamsR, OBV,
} = TI;

/**
 * Calcula todos los indicadores seleccionados sobre un array de velas
 * @param {Array}  candles    - [{t, o, h, l, c, v}, ...]
 * @param {Array}  indicators - ['RSI','MACD','BB','EMA20','SMA50',...]
 * @returns {Object} resultado por indicador
 */
export function calculateIndicators(candles, indicators = ['RSI','MACD','BB']) {
  if (!candles || candles.length < 50) return {};

  const closes  = candles.map(c => c.c);
  const highs   = candles.map(c => c.h);
  const lows    = candles.map(c => c.l);
  const volumes = candles.map(c => c.v);

  const results = {};

  for (const ind of indicators) {
    try {
      results[ind] = computeIndicator(ind, closes, highs, lows, volumes, candles);
    } catch (e) {
      results[ind] = { error: e.message };
    }
  }
  return results;
}

function computeIndicator(name, closes, highs, lows, volumes, candles) {
  const upper = name.toUpperCase();

  // ── RSI ──────────────────────────────────────────────
  if (upper === 'RSI' || upper === 'RSI14') {
    const values = RSI.calculate({ values: closes, period: 14 });
    const last   = values[values.length - 1];
    return {
      name: 'RSI(14)', values,
      current: last,
      signal: last > 70 ? 'SELL' : last < 30 ? 'BUY' : 'HOLD',
      strength: last > 70 ? (last - 70) * 3.33 : last < 30 ? (30 - last) * 3.33 : 20,
      overbought: last > 70, oversold: last < 30,
    };
  }

  // ── MACD ─────────────────────────────────────────────
  if (upper === 'MACD') {
    const values = MACD.calculate({
      values: closes, fastPeriod: 12, slowPeriod: 26, signalPeriod: 9,
      SimpleMAOscillator: false, SimpleMASignal: false,
    });
    const last = values[values.length - 1];
    const prev = values[values.length - 2];
    const cross = prev && last
      ? (prev.MACD < prev.signal && last.MACD > last.signal ? 'BUY'
         : prev.MACD > prev.signal && last.MACD < last.signal ? 'SELL' : 'HOLD')
      : 'HOLD';
    return {
      name: 'MACD(12,26,9)', values,
      current: last,
      signal: cross,
      strength: last ? Math.min(100, Math.abs(last.histogram) * 50) : 0,
      histogram: last?.histogram,
      isBullish: last?.MACD > last?.signal,
    };
  }

  // ── Bollinger Bands ───────────────────────────────────
  if (upper === 'BB' || upper === 'BOLL') {
    const values = BollingerBands.calculate({ values: closes, period: 20, stdDev: 2 });
    const last   = values[values.length - 1];
    const price  = closes[closes.length - 1];
    const pctB   = last ? (price - last.lower) / (last.upper - last.lower) : 0.5;
    return {
      name: 'BB(20,2)', values,
      current: last, price,
      percentB: pctB,
      signal: pctB > 0.95 ? 'SELL' : pctB < 0.05 ? 'BUY' : 'HOLD',
      strength: pctB > 0.95 ? (pctB - 0.95) * 2000 : pctB < 0.05 ? (0.05 - pctB) * 2000 : 20,
      bandwidth: last ? (last.upper - last.lower) / last.middle : 0,
      squeeze: last ? (last.upper - last.lower) / last.middle < 0.05 : false,
    };
  }

  // ── EMA (periodo configurable) ────────────────────────
  if (upper.startsWith('EMA')) {
    const period = parseInt(upper.replace('EMA', '')) || 20;
    const values = EMA.calculate({ values: closes, period });
    const last   = values[values.length - 1];
    const price  = closes[closes.length - 1];
    return {
      name: `EMA(${period})`, values,
      current: last, price,
      signal: price > last * 1.001 ? 'BUY' : price < last * 0.999 ? 'SELL' : 'HOLD',
      strength: Math.min(100, Math.abs((price - last) / last) * 2000),
      aboveEMA: price > last,
    };
  }

  // ── SMA (periodo configurable) ────────────────────────
  if (upper.startsWith('SMA')) {
    const period = parseInt(upper.replace('SMA', '')) || 50;
    const values = SMA.calculate({ values: closes, period });
    const last   = values[values.length - 1];
    const price  = closes[closes.length - 1];
    return {
      name: `SMA(${period})`, values,
      current: last, price,
      signal: price > last * 1.001 ? 'BUY' : price < last * 0.999 ? 'SELL' : 'HOLD',
      strength: Math.min(100, Math.abs((price - last) / last) * 2000),
      aboveSMA: price > last,
    };
  }

  // ── Stochastic ────────────────────────────────────────
  if (upper === 'STOCH') {
    const values = Stochastic.calculate({
      high: highs, low: lows, close: closes,
      period: 14, signalPeriod: 3,
    });
    const last = values[values.length - 1];
    return {
      name: 'Stoch(14,3)', values,
      current: last,
      signal: last?.k > 80 ? 'SELL' : last?.k < 20 ? 'BUY' : 'HOLD',
      strength: last ? (last.k > 80 ? (last.k - 80) * 5 : last.k < 20 ? (20 - last.k) * 5 : 20) : 20,
      overbought: last?.k > 80, oversold: last?.k < 20,
    };
  }

  // ── ATR ───────────────────────────────────────────────
  if (upper === 'ATR') {
    const values = ATR.calculate({ high: highs, low: lows, close: closes, period: 14 });
    const last   = values[values.length - 1];
    const price  = closes[closes.length - 1];
    return {
      name: 'ATR(14)', values,
      current: last,
      signal: 'NEUTRAL',  // ATR mide volatilidad, no da señal directa
      strength: 0,
      atrPercent: last && price ? (last / price) * 100 : 0,
      volatility: last && price ? (last / price > 0.03 ? 'HIGH' : last / price > 0.015 ? 'MEDIUM' : 'LOW') : 'MEDIUM',
    };
  }

  // ── Williams %R ───────────────────────────────────────
  if (upper === 'WILLIAMSR' || upper === 'WR') {
    const values = WilliamsR.calculate({ high: highs, low: lows, close: closes, period: 14 });
    const last   = values[values.length - 1];
    return {
      name: 'Williams%R(14)', values,
      current: last,
      signal: last > -20 ? 'SELL' : last < -80 ? 'BUY' : 'HOLD',
      strength: last > -20 ? (-20 - last) * (-5) : last < -80 ? (last + 80) * (-5) : 20,
      overbought: last > -20, oversold: last < -80,
    };
  }

  // ── OBV (On Balance Volume) ───────────────────────────
  if (upper === 'OBV') {
    const values = OBV.calculate({ close: closes, volume: volumes });
    const last   = values[values.length - 1];
    const prev5  = values[values.length - 6];
    const trend  = prev5 ? (last > prev5 ? 'BUY' : 'SELL') : 'HOLD';
    return {
      name: 'OBV', values,
      current: last,
      signal: trend,
      strength: 40,
      increasing: last > (values[values.length - 2] || 0),
    };
  }

  // ── VWAP ─────────────────────────────────────────────
  if (upper === 'VWAP') {
    const price = closes[closes.length - 1];
    // VWAP simplificado (sesion diaria)
    const recent = closes.slice(-30);
    const recentVol = volumes.slice(-30);
    const vwap = recentVol.reduce((acc, v, i) => acc + recent[i] * v, 0) /
                 recentVol.reduce((a, v) => a + v, 0);
    return {
      name: 'VWAP', values: [vwap],
      current: vwap, price,
      signal: price > vwap * 1.001 ? 'BUY' : price < vwap * 0.999 ? 'SELL' : 'HOLD',
      strength: Math.min(100, Math.abs((price - vwap) / vwap) * 2000),
      aboveVWAP: price > vwap,
    };
  }

  return { name: upper, error: 'Indicador no reconocido', signal: 'NEUTRAL', strength: 0 };
}

/**
 * Detecta niveles de soporte y resistencia usando pivotes
 */
export function detectSupportResistance(candles, lookback = 50) {
  const recent  = candles.slice(-lookback);
  const levels  = [];
  const tolerance = 0.005; // 0.5% de tolerancia para agrupar niveles

  for (let i = 2; i < recent.length - 2; i++) {
    const c = recent[i];
    // Pivot High = resistencia
    if (c.h > recent[i-1].h && c.h > recent[i-2].h &&
        c.h > recent[i+1].h && c.h > recent[i+2].h) {
      mergeLevelInto(levels, c.h, 'resistance', tolerance);
    }
    // Pivot Low = soporte
    if (c.l < recent[i-1].l && c.l < recent[i-2].l &&
        c.l < recent[i+1].l && c.l < recent[i+2].l) {
      mergeLevelInto(levels, c.l, 'support', tolerance);
    }
  }

  // Calcular tendencia (regresion lineal simple sobre cierres)
  const prices = recent.map(c => c.c);
  const n      = prices.length;
  const sumX   = n * (n - 1) / 2;
  const sumX2  = n * (n - 1) * (2 * n - 1) / 6;
  const sumY   = prices.reduce((a, v) => a + v, 0);
  const sumXY  = prices.reduce((a, v, i) => a + i * v, 0);
  const slope  = (n * sumXY - sumX * sumY) / (n * sumX2 - sumX * sumX);

  return {
    levels: levels.sort((a, b) => b.strength - a.strength).slice(0, 10),
    trend:  slope > 0.1 ? 'UPTREND' : slope < -0.1 ? 'DOWNTREND' : 'SIDEWAYS',
    slope,
  };
}

function mergeLevelInto(levels, price, type, tolerance) {
  const existing = levels.find(l => Math.abs(l.price - price) / price < tolerance);
  if (existing) {
    existing.touches++;
    existing.strength = Math.min(100, existing.strength + 10);
    existing.price    = (existing.price * (existing.touches - 1) + price) / existing.touches;
  } else {
    levels.push({ price: +price.toFixed(2), type, strength: 30, touches: 1 });
  }
}
