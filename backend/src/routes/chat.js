import { Router } from 'express';
// sessionId generado con timestamp + random (no necesita uuid externo)
import { processMessage } from '../services/aiService.js';
import AnalysisSession from '../models/AnalysisSession.js';

const router = Router();

// POST /api/chat/message
router.post('/message', async (req, res) => {
  try {
    const { message, sessionId: clientSessionId, context = {} } = req.body;
    if (!message?.trim()) return res.status(400).json({ error: 'message requerido' });

    const sessionId = clientSessionId || `sess_${Date.now()}`;

    // Cargar historial si existe
    let session = null;
    let history = [];
    try {
      session = await AnalysisSession.findOne({ sessionId });
      if (session) history = session.messages.slice(-20);
    } catch { /* MongoDB offline */ }

    // Procesar con IA
    const result = await processMessage(message, history, { ...context, ...session?.context });

    // Actualizar sesion
    const userMsg = { role: 'user', content: message, timestamp: new Date() };
    const assistantMsg = {
      role: 'assistant',
      content: result.text,
      timestamp: new Date(),
      attachments: result.analysisData ? {
        symbol:     result.analysisData.symbol,
        timeframe:  result.analysisData.timeframe,
        indicators: result.analysisData.indicatorSignals?.map(s => s.indicator),
        strategy:   result.analysisData.optionStrategy?.selected,
      } : undefined,
    };

    try {
      if (session) {
        session.messages.push(userMsg, assistantMsg);
        if (result.analysisData) {
          session.context = {
            symbol:    result.analysisData.symbol,
            timeframe: result.analysisData.timeframe,
            indicators: result.intent?.indicators || session.context?.indicators,
            strategy:   result.intent?.strategy   || session.context?.strategy,
          };
        }
        session.lastActivity = new Date();
        await session.save();
      } else {
        await AnalysisSession.create({
          sessionId,
          messages: [userMsg, assistantMsg],
          context: result.analysisData ? {
            symbol: result.analysisData.symbol,
          } : {},
        });
      }
    } catch { /* MongoDB offline */ }

    res.json({
      sessionId,
      text:         result.text,
      analysisData: result.analysisData,
      intent:       result.intent,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/chat/sessions
router.get('/sessions', async (req, res) => {
  try {
    const sessions = await AnalysisSession.find()
      .sort({ lastActivity: -1 })
      .limit(20)
      .select('sessionId title lastActivity context')
      .lean();
    res.json({ sessions });
  } catch {
    res.json({ sessions: [] });
  }
});

// GET /api/chat/session/:sessionId
router.get('/session/:sessionId', async (req, res) => {
  try {
    const session = await AnalysisSession.findOne({ sessionId: req.params.sessionId }).lean();
    res.json(session || { messages: [] });
  } catch {
    res.json({ messages: [] });
  }
});

export default router;
