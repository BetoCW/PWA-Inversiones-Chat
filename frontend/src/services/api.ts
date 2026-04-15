import axios from 'axios';
import type { AnalysisResult, Candle, SP500Component, Timeframe } from '../types';

const api = axios.create({ baseURL: '/api', timeout: 30000 });

// ── Market ──────────────────────────────────────────────────────────────
export async function getBars(symbol: string, timeframe: Timeframe = '1Day', limit = 200): Promise<Candle[]> {
  const { data } = await api.get(`/market/bars/${symbol}`, { params: { timeframe, limit } });
  return data.bars;
}

export async function getSP500(): Promise<SP500Component[]> {
  const { data } = await api.get('/market/sp500');
  return data.components;
}

export async function searchSP500(query: string): Promise<SP500Component[]> {
  const { data } = await api.get('/market/sp500', { params: { search: query } });
  return data.components;
}

// ── Signals ─────────────────────────────────────────────────────────────
export async function analyzeSymbol(params: {
  symbol:     string;
  timeframe?: Timeframe;
  indicators?: string[];
  strategy?:  string;
  sessionId?: string;
}): Promise<AnalysisResult> {
  const { data } = await api.post('/signals/analyze', params);
  return data;
}

// ── Chat ─────────────────────────────────────────────────────────────────
export async function sendChatMessage(
  message:   string,
  sessionId: string,
  context?:  Record<string, unknown>
): Promise<{ text: string; analysisData: AnalysisResult | null; intent: Record<string, unknown> }> {
  const { data } = await api.post('/chat/message', { message, sessionId, context });
  return data;
}
