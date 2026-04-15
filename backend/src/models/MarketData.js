import mongoose from 'mongoose';

// Vela OHLCV individual
const CandleSchema = new mongoose.Schema({
  t: { type: Date, required: true, index: true }, // timestamp
  o: { type: Number, required: true },              // open
  h: { type: Number, required: true },              // high
  l: { type: Number, required: true },              // low
  c: { type: Number, required: true },              // close
  v: { type: Number, required: true },              // volume
  vw: { type: Number },                             // volume weighted avg
}, { _id: false });

const MarketDataSchema = new mongoose.Schema({
  symbol:    { type: String, required: true, uppercase: true, index: true },
  timeframe: { type: String, required: true, enum: ['1Min','5Min','15Min','1Hour','4Hour','1Day','1Week','1Month'] },
  candles:   [CandleSchema],
  fetchedAt: { type: Date, default: Date.now },
  source:    { type: String, default: 'alpaca' },
}, { timestamps: true });

MarketDataSchema.index({ symbol: 1, timeframe: 1 }, { unique: true });

export default mongoose.model('MarketData', MarketDataSchema);
