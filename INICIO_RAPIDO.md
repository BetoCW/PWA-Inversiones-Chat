# FinAI — Guía de Inicio Rápido

## Estructura del Proyecto

```
PWA/
├── backend/       ← API Node.js + Express + MongoDB
│   ├── src/
│   │   ├── services/      ← indicadores, señales, IA, Alpaca
│   │   ├── models/        ← modelos MongoDB
│   │   ├── routes/        ← endpoints REST
│   │   └── index.js       ← servidor principal
│   └── .env               ← tus API keys (NO subir a git)
│
└── frontend/      ← React + Vite + TypeScript + Tailwind
    └── src/
        ├── components/    ← Chat, Chart, Signals, Selectors
        ├── store/         ← estado global (Zustand)
        └── services/      ← llamadas al backend
```

---

## Instalación (primera vez)

```bash
# Instalar dependencias de ambos proyectos
cd PWA
npm run install:all
```

---

## Configurar API Keys

```bash
# Ya tienes el .env creado, edítalo:
# PWA/backend/.env
```

| Variable | Dónde conseguirla | Gratis? |
|----------|------------------|---------|
| `ALPACA_API_KEY` | https://alpaca.markets (Paper Trading) | ✅ Sí |
| `ALPACA_SECRET_KEY` | misma cuenta Alpaca | ✅ Sí |
| `ANTHROPIC_API_KEY` | https://console.anthropic.com | Créditos gratis |
| `MONGODB_URI` | MongoDB local o Atlas (gratis 512MB) | ✅ Sí |

> **Sin API keys** la app funciona en **modo demo** con datos simulados.

---

## Iniciar en Desarrollo (2 terminales)

**Terminal 1 — Backend:**
```bash
cd PWA/backend
npm run dev
# → http://localhost:3001
```

**Terminal 2 — Frontend:**
```bash
cd PWA/frontend
npm run dev
# → http://localhost:5173
```

---

## Instalar MongoDB (Opcional pero recomendado)

Descarga MongoDB Community Server:
https://www.mongodb.com/try/download/community

O usa MongoDB Atlas (cloud gratis):
https://www.mongodb.com/atlas/database

---

## Cómo usar la app

La interfaz es un **chat**. Escribe lo que necesitas:

```
Analiza AAPL con RSI y MACD
Señales de TSLA con Iron Condor diario
NVDA con todos los indicadores, estrategia Straddle
SPY semanal con EMA200 y Bollinger Bands
```

El panel derecho muestra automáticamente:
- **Gráfica de velas** con soportes, resistencias y señales
- **Tabla de señales** por indicador con % de confluencia
- **Estrategia de opciones** con Greeks (Δ Γ Θ ν ρ)

---

## Indicadores disponibles

RSI · MACD · Bollinger Bands · Stochastic · EMA20/50/200 · SMA50/200 · ATR · Williams%R · OBV · VWAP

## Estrategias de opciones

Iron Condor · Straddle · Strangle · Bull Call Spread · Bear Put Spread · Covered Call · Protective Put

---

## Endpoints del Backend (para debug)

```bash
GET  http://localhost:3001/health
GET  http://localhost:3001/api/market/sp500
GET  http://localhost:3001/api/market/bars/AAPL?timeframe=1Day
POST http://localhost:3001/api/signals/analyze
POST http://localhost:3001/api/chat/message
```
