import axios from 'axios';

const BASE_URL  = process.env.ALPACA_DATA_URL  || 'https://data.alpaca.markets';
const API_KEY   = process.env.ALPACA_API_KEY   || '';
const SECRET    = process.env.ALPACA_SECRET_KEY || '';

const headers = {
  'APCA-API-KEY-ID':     API_KEY,
  'APCA-API-SECRET-KEY': SECRET,
};

// Mapeo de timeframes internos -> Alpaca
const TF_MAP = {
  '1Min':  '1Min',
  '5Min':  '5Min',
  '15Min': '15Min',
  '1Hour': '1Hour',
  '4Hour': '4Hour',
  '1Day':  '1Day',
  '1Week': '1Week',
  '1Month':'1Month',
};

/**
 * Obtiene velas OHLCV historicas de Alpaca
 * @param {string} symbol  - Ticker (e.g. 'AAPL')
 * @param {string} timeframe - '1Min','5Min','15Min','1Hour','4Hour','1Day','1Week','1Month'
 * @param {number} limit   - Numero de velas (max 10000)
 * @param {string} start   - ISO date string (opcional)
 * @param {string} end     - ISO date string (opcional)
 */
export async function getBars(symbol, timeframe = '1Day', limit = 200, start = null, end = null) {
  const tf = TF_MAP[timeframe] || '1Day';
  const params = {
    timeframe: tf,
    limit,
    adjustment: 'split',
    feed: 'iex',  // IEX feed es gratuito con Alpaca
  };
  if (start) params.start = start;
  if (end)   params.end   = end;

  try {
    const res = await axios.get(
      `${BASE_URL}/v2/stocks/${symbol.toUpperCase()}/bars`,
      { headers, params, timeout: 10000 }
    );
    const bars = res.data.bars || [];
    return bars.map(b => ({
      t: new Date(b.t),
      o: b.o, h: b.h, l: b.l, c: b.c,
      v: b.v, vw: b.vw,
    }));
  } catch (err) {
    // Si no hay credenciales, retornar datos simulados
    if (!API_KEY || API_KEY === 'your_alpaca_api_key_here') {
      return generateSimulatedBars(symbol, timeframe, limit);
    }
    throw new Error(`Alpaca bars error [${symbol}]: ${err.message}`);
  }
}

/**
 * Obtiene la cotizacion actual (snapshot) de un simbolo
 */
export async function getSnapshot(symbol) {
  try {
    const res = await axios.get(
      `${BASE_URL}/v2/stocks/${symbol.toUpperCase()}/snapshot`,
      { headers, params: { feed: 'iex' }, timeout: 5000 }
    );
    return res.data;
  } catch {
    return null;
  }
}

/**
 * Obtiene snapshots de multiples simbolos
 */
export async function getMultipleSnapshots(symbols) {
  try {
    const res = await axios.get(
      `${BASE_URL}/v2/stocks/snapshots`,
      { headers, params: { symbols: symbols.join(','), feed: 'iex' }, timeout: 10000 }
    );
    return res.data;
  } catch {
    return {};
  }
}

/**
 * Genera velas simuladas para modo sin credenciales (demo)
 */
function generateSimulatedBars(symbol, timeframe, limit) {
  const seed = symbol.split('').reduce((a, c) => a + c.charCodeAt(0), 0);
  const rng = (n) => {
    const x = Math.sin(n + seed) * 10000;
    return x - Math.floor(x);
  };

  // Precio base por simbolo conocido
  const basePrices = {
    AAPL: 175, MSFT: 380, NVDA: 850, AMZN: 185,
    META: 490, GOOGL: 170, TSLA: 250, SPY: 530,
    QQQ: 450, AMD: 165, NFLX: 640,
  };
  let price = basePrices[symbol] || 100 + rng(0) * 200;

  const now = new Date();
  const bars = [];
  const tfMinutes = { '1Min':1,'5Min':5,'15Min':15,'1Hour':60,'4Hour':240,'1Day':1440,'1Week':10080,'1Month':43200 };
  const stepMs = (tfMinutes[timeframe] || 1440) * 60 * 1000;

  for (let i = limit - 1; i >= 0; i--) {
    const change = (rng(i * 3.1) - 0.48) * price * 0.02;
    price = Math.max(price + change, 1);
    const spread = price * 0.005;
    const o = price;
    const h = price + rng(i * 1.7) * spread * 3;
    const l = price - rng(i * 2.3) * spread * 3;
    const c = l + rng(i * 4.1) * (h - l);
    bars.push({
      t: new Date(now.getTime() - i * stepMs),
      o: +o.toFixed(2), h: +h.toFixed(2),
      l: +l.toFixed(2), c: +c.toFixed(2),
      v: Math.floor(rng(i * 5.7) * 5000000 + 500000),
      vw: +(o + c) / 2,
    });
    price = c;
  }
  return bars;
}
