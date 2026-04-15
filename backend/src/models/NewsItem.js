import mongoose from 'mongoose';

const NewsItemSchema = new mongoose.Schema({
  headline:   { type: String, required: true },
  summary:    { type: String },
  source:     { type: String },
  url:        { type: String },
  symbols:    [{ type: String, uppercase: true }],
  sentiment:  { type: String, enum: ['POSITIVE','NEGATIVE','NEUTRAL'], default: 'NEUTRAL' },
  impact:     { type: String, enum: ['HIGH','MEDIUM','LOW'], default: 'MEDIUM' },
  publishedAt: { type: Date, required: true, index: true },
  fetchedAt:   { type: Date, default: Date.now },
}, { timestamps: true });

NewsItemSchema.index({ symbols: 1, publishedAt: -1 });

export default mongoose.model('NewsItem', NewsItemSchema);
