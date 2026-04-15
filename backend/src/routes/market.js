import { Router } from 'express';
import { getBars, getSnapshot, getMultipleSnapshots } from '../services/alpacaService.js';
import { SP500_COMPONENTS, SECTORS } from '../data/sp500.js';

const router = Router();

// GET /api/market/bars/:symbol
router.get('/bars/:symbol', async (req, res) => {
  try {
    const { symbol } = req.params;
    const { timeframe = '1Day', limit = 200 } = req.query;
    const bars = await getBars(symbol, timeframe, parseInt(limit));
    res.json({ symbol, timeframe, bars, count: bars.length });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/market/snapshot/:symbol
router.get('/snapshot/:symbol', async (req, res) => {
  try {
    const data = await getSnapshot(req.params.symbol);
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/market/sp500
router.get('/sp500', (req, res) => {
  const { sector, search } = req.query;
  let list = SP500_COMPONENTS;
  if (sector) list = list.filter(c => c.sector === sector);
  if (search) {
    const q = search.toUpperCase();
    list = list.filter(c => c.symbol.includes(q) || c.name.toUpperCase().includes(q));
  }
  res.json({ components: list, total: list.length, sectors: SECTORS });
});

export default router;
