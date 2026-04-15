import mongoose from 'mongoose';

const FlowItemSchema = new mongoose.Schema({
  symbol:     { type: String, required: true, uppercase: true, index: true },
  timestamp:  { type: Date, required: true },
  type:       { type: String, enum: ['CALL','PUT'], required: true },
  strike:     { type: Number, required: true },
  expiration: { type: Date, required: true },
  premium:    { type: Number },      // valor total de la prima
  contracts:  { type: Number },      // numero de contratos
  side:       { type: String, enum: ['BUY','SELL'] },
  sentiment:  { type: String, enum: ['BULLISH','BEARISH','NEUTRAL'] },
  isUnusual:  { type: Boolean, default: false }, // flujo inusual
  spotPrice:  { type: Number },
  impliedVol: { type: Number },
  source:     { type: String, default: 'simulated' },
}, { timestamps: true });

FlowItemSchema.index({ symbol: 1, timestamp: -1 });

export default mongoose.model('InstitutionalFlow', FlowItemSchema);
