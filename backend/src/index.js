import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { createServer } from 'http';
import { Server as SocketIO } from 'socket.io';
import connectDB from './config/database.js';
import marketRoutes  from './routes/market.js';
import signalRoutes  from './routes/signals.js';
import chatRoutes    from './routes/chat.js';

const app    = express();
const server = createServer(app);
const io     = new SocketIO(server, {
  cors: { origin: 'http://localhost:5173', methods: ['GET','POST'] },
});

const PORT = process.env.PORT || 3001;

// ── Middleware ────────────────────────────────────────
app.use(cors({ origin: 'http://localhost:5173' }));
app.use(express.json({ limit: '2mb' }));

// ── Rutas ─────────────────────────────────────────────
app.use('/api/market',  marketRoutes);
app.use('/api/signals', signalRoutes);
app.use('/api/chat',    chatRoutes);

// Health check
app.get('/health', (_, res) => res.json({ status: 'ok', timestamp: new Date() }));

// ── WebSocket — precio en tiempo real (polling Alpaca) ─
import { getSnapshot } from './services/alpacaService.js';

const watchedSymbols = new Set(['AAPL','MSFT','NVDA','TSLA','SPY']);

io.on('connection', (socket) => {
  console.log('[WS] Cliente conectado:', socket.id);

  socket.on('subscribe', (symbol) => {
    watchedSymbols.add(symbol.toUpperCase());
    socket.join(symbol.toUpperCase());
  });

  socket.on('unsubscribe', (symbol) => {
    socket.leave(symbol.toUpperCase());
  });

  socket.on('disconnect', () => {
    console.log('[WS] Cliente desconectado:', socket.id);
  });
});

// Emitir precios cada 10s
setInterval(async () => {
  for (const symbol of watchedSymbols) {
    const snap = await getSnapshot(symbol);
    if (snap?.latestTrade?.p) {
      io.to(symbol).emit('price', {
        symbol,
        price: snap.latestTrade.p,
        timestamp: new Date(),
      });
    }
  }
}, 10000);

// ── Iniciar servidor ───────────────────────────────────
await connectDB();

server.listen(PORT, () => {
  console.log(`\n🚀 FinAI Backend corriendo en http://localhost:${PORT}`);
  console.log(`📊 WebSocket listo en ws://localhost:${PORT}`);
  console.log(`\n📋 Endpoints disponibles:`);
  console.log(`   GET  /health`);
  console.log(`   GET  /api/market/sp500`);
  console.log(`   GET  /api/market/bars/:symbol?timeframe=1Day`);
  console.log(`   POST /api/signals/analyze`);
  console.log(`   POST /api/chat/message`);
  console.log(`\n💡 Copia .env.example a .env y agrega tus API keys\n`);
});
