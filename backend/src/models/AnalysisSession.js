import mongoose from 'mongoose';

const MessageSchema = new mongoose.Schema({
  role:      { type: String, enum: ['user','assistant'], required: true },
  content:   { type: String, required: true },
  timestamp: { type: Date, default: Date.now },
  // Datos estructurados adjuntos al mensaje (gráfica, tabla, etc.)
  attachments: {
    symbol:     String,
    timeframe:  String,
    indicators: [String],
    strategy:   String,
    signalId:   { type: mongoose.Schema.Types.ObjectId, ref: 'Signal' },
    chartData:  { type: mongoose.Schema.Types.Mixed },
  },
}, { _id: false });

const AnalysisSessionSchema = new mongoose.Schema({
  sessionId:  { type: String, required: true, unique: true, index: true },
  title:      { type: String, default: 'Nueva sesion de análisis' },
  messages:   [MessageSchema],
  context: {
    symbol:     String,
    timeframe:  String,
    indicators: [String],
    strategy:   String,
    horizon:    { type: String, enum: ['SHORT','MEDIUM','LONG','ALL'], default: 'ALL' },
  },
  lastActivity: { type: Date, default: Date.now },
}, { timestamps: true });

export default mongoose.model('AnalysisSession', AnalysisSessionSchema);
