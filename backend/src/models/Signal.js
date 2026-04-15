import mongoose from 'mongoose';

// Señal individual de un indicador
const IndicatorSignalSchema = new mongoose.Schema({
  indicator:    { type: String, required: true },  // RSI, MACD, BB, EMA, etc.
  signal:       { type: String, enum: ['BUY','SELL','HOLD','NEUTRAL'], required: true },
  value:        { type: Number },
  strength:     { type: Number, min: 0, max: 100 }, // 0-100
  reason:       { type: String },
  extra:        { type: mongoose.Schema.Types.Mixed }, // datos adicionales del indicador
}, { _id: false });

// Nivel de soporte o resistencia
const SRLevelSchema = new mongoose.Schema({
  price:    { type: Number, required: true },
  type:     { type: String, enum: ['support','resistance','trend'] },
  strength: { type: Number, min: 0, max: 100 },
  touches:  { type: Number, default: 1 },
}, { _id: false });

// Señal principal con confluencia
const SignalSchema = new mongoose.Schema({
  symbol:    { type: String, required: true, uppercase: true, index: true },
  timeframe: { type: String, required: true },
  timestamp: { type: Date, required: true, index: true },
  price:     { type: Number, required: true },

  // Señal combinada (confluencia)
  finalSignal:    { type: String, enum: ['STRONG_BUY','BUY','WEAK_BUY','HOLD','WEAK_SELL','SELL','STRONG_SELL'] },
  confluenceScore: { type: Number, min: 0, max: 100 },  // % de coincidencia
  isValid:         { type: Boolean, default: false },    // señal verdadera

  // Señales individuales por indicador
  indicatorSignals: [IndicatorSignalSchema],

  // Soportes y resistencias activos
  levels: [SRLevelSchema],

  // Estrategia de opciones recomendada
  optionStrategy: {
    recommended: { type: String },    // mejor estrategia sugerida
    selected:    { type: String },    // estrategia elegida por el trader
    strike:      { type: Number },
    expiration:  { type: String },
    greeks: {
      delta: Number, gamma: Number,
      theta: Number, vega:  Number, rho: Number,
    },
    maxProfit:   Number,
    maxLoss:     Number,
    breakeven:   [Number],
    confidence:  Number,
  },

  // Contexto de mercado
  context: {
    trend:           { type: String, enum: ['UPTREND','DOWNTREND','SIDEWAYS'] },
    volatility:      { type: String, enum: ['LOW','MEDIUM','HIGH'] },
    volume:          { type: String, enum: ['BELOW_AVG','AVERAGE','ABOVE_AVG'] },
    institutionalFlow: { type: String },  // BULLISH, BEARISH, NEUTRAL
    newsImpact:      { type: String },
    newsHeadline:    { type: String },
  },

  // Plazo de la señal
  horizon: { type: String, enum: ['SHORT','MEDIUM','LONG'], default: 'SHORT' },

  // Razón resumida para el trader
  summary:      { type: String },
  whyValid:     { type: String },
  whyInvalid:   { type: String },
  sessionId:    { type: String, index: true },
}, { timestamps: true });

export default mongoose.model('Signal', SignalSchema);
