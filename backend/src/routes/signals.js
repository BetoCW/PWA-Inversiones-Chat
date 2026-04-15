import { Router } from 'express';
import { generateSignals } from '../services/signalService.js';
import Signal from '../models/Signal.js';

const router = Router();

// POST /api/signals/analyze
router.post('/analyze', async (req, res) => {
  try {
    const {
      symbol, timeframe = '1Day',
      indicators = ['RSI','MACD','BB'],
      strategy, sessionId,
    } = req.body;

    if (!symbol) return res.status(400).json({ error: 'symbol requerido' });

    const result = await generateSignals(symbol, timeframe, indicators, strategy);

    // Persistir en MongoDB si está disponible
    try {
      const doc = new Signal({
        symbol: result.symbol,
        timeframe: result.timeframe,
        timestamp: result.timestamp,
        price: result.price,
        finalSignal:     result.finalSignal,
        confluenceScore: result.confluenceScore,
        isValid:         result.isValid,
        indicatorSignals: result.indicatorSignals,
        levels:           result.levels,
        optionStrategy:   result.optionStrategy,
        context:          result.context,
        horizon:          result.horizon,
        summary:          result.summary,
        whyValid:         result.whyValid,
        whyInvalid:       result.whyInvalid,
        sessionId,
      });
      await doc.save();
      result._id = doc._id;
    } catch { /* MongoDB offline — continuar sin persistir */ }

    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/signals/history/:symbol
router.get('/history/:symbol', async (req, res) => {
  try {
    const { symbol } = req.params;
    const { limit = 50, timeframe } = req.query;
    const query = { symbol: symbol.toUpperCase() };
    if (timeframe) query.timeframe = timeframe;
    const signals = await Signal.find(query)
      .sort({ timestamp: -1 })
      .limit(parseInt(limit))
      .lean();
    res.json({ signals, total: signals.length });
  } catch (err) {
    res.status(500).json({ signals: [], error: err.message });
  }
});

export default router;
