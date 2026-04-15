// ── Velas ──────────────────────────────────────────────────────────────────
export interface Candle {
  t: string | Date;
  o: number;
  h: number;
  l: number;
  c: number;
  v: number;
  vw?: number;
}

// ── Indicadores ───────────────────────────────────────────────────────────
export type SignalType = 'BUY' | 'SELL' | 'HOLD' | 'NEUTRAL';
export type FinalSignal = 'STRONG_BUY' | 'BUY' | 'WEAK_BUY' | 'HOLD' | 'WEAK_SELL' | 'SELL' | 'STRONG_SELL';
export type Timeframe = '1Min' | '5Min' | '15Min' | '1Hour' | '4Hour' | '1Day' | '1Week' | '1Month';
export type Horizon = 'SHORT' | 'MEDIUM' | 'LONG';

export interface IndicatorSignal {
  indicator: string;
  signal: SignalType;
  value: number | null;
  strength: number;
  reason: string;
  extra?: Record<string, unknown>;
}

// ── Soportes / Resistencias ───────────────────────────────────────────────
export interface SRLevel {
  price: number;
  type: 'support' | 'resistance' | 'trend';
  strength: number;
  touches: number;
}

// ── Greeks ────────────────────────────────────────────────────────────────
export interface Greeks {
  delta: number;
  gamma: number;
  theta: number;
  vega:  number;
  rho:   number;
}

// ── Estrategia de Opciones ────────────────────────────────────────────────
export interface OptionStrategy {
  selected:    string;
  recommended: string;
  strike:      number;
  expiration:  string;
  greeks:      Greeks;
  maxProfit:   number;
  maxLoss:     number;
  breakeven:   number[];
  confidence:  number;
  details?: {
    description: string;
    legs: Array<{ type: string; strike: number }>;
    bestWhen: string;
  };
}

// ── Señal completa ────────────────────────────────────────────────────────
export interface AnalysisResult {
  _id?:            string;
  symbol:          string;
  timeframe:       Timeframe;
  timestamp:       string | Date;
  price:           number;
  finalSignal:     FinalSignal;
  confluenceScore: number;
  isValid:         boolean;
  indicatorSignals: IndicatorSignal[];
  levels:          SRLevel[];
  trend:           'UPTREND' | 'DOWNTREND' | 'SIDEWAYS';
  optionStrategy?: OptionStrategy;
  horizon:         Horizon;
  context: {
    trend:             string;
    volatility:        string;
    volume:            string;
    institutionalFlow: string;
    newsImpact?:       string;
    newsHeadline?:     string;
  };
  summary:    string;
  whyValid:   string;
  whyInvalid: string;
  candles:    Candle[];
  indicators: Record<string, unknown>;
}

// ── Chat ──────────────────────────────────────────────────────────────────
export interface ChatMessage {
  id:           string;
  role:         'user' | 'assistant';
  content:      string;
  timestamp:    Date;
  analysisData?: AnalysisResult;
  loading?:     boolean;
}

export interface ChatIntent {
  type:        'ANALYZE' | 'CONVERSATION';
  symbol?:     string;
  indicators?: string[];
  strategy?:   string;
  timeframe?:  Timeframe;
}

// ── S&P500 ────────────────────────────────────────────────────────────────
export interface SP500Component {
  symbol: string;
  name:   string;
  sector: string;
  weight: number;
}

// ── Store ─────────────────────────────────────────────────────────────────
export interface AppState {
  sessionId:          string;
  messages:           ChatMessage[];
  currentAnalysis:    AnalysisResult | null;
  selectedIndicators: string[];
  selectedStrategy:   string | null;
  selectedTimeframe:  Timeframe;
  selectedSymbol:     string | null;
  isLoading:          boolean;
  sidebarOpen:        boolean;
  livePrice:          Record<string, number>;

  sendMessage:      (msg: string) => Promise<void>;
  setIndicators:    (inds: string[]) => void;
  setStrategy:      (s: string | null) => void;
  setTimeframe:     (tf: Timeframe) => void;
  setSymbol:        (s: string) => void;
  toggleSidebar:    () => void;
  updateLivePrice:  (symbol: string, price: number) => void;
  clearMessages:    () => void;
}
