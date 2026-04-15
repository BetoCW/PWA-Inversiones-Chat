/**
 * Servicio de IA — integra Claude API para análisis financiero conversacional
 * Interpreta mensajes del usuario, extrae intenciones y genera análisis
 */

import Anthropic from '@anthropic-ai/sdk';
import { generateSignals } from './signalService.js';
import { SP500_COMPONENTS, getBySymbol } from '../data/sp500.js';

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY || '' });

const SYSTEM_PROMPT = `Eres FinAI, un asistente experto en análisis financiero y trading de opciones.
Trabajas con el mercado de acciones del S&P 500.

TUS CAPACIDADES:
- Análisis técnico con RSI, MACD, Bollinger Bands, EMA, SMA, Stochastic, ATR, Williams%R, OBV, VWAP
- Estrategias de opciones: Iron Condor, Straddle, Strangle, Bull Call Spread, Bear Put Spread, Covered Call, Protective Put
- Análisis de confluencia de señales para determinar la certeza de buy/sell
- Identificación de soportes, resistencias y tendencias
- Consideración de flujo institucional y noticias del mercado
- Análisis a corto, mediano y largo plazo

CUANDO EL USUARIO PIDA ANÁLISIS:
1. Extrae: símbolo, indicadores deseados, estrategia de opciones, timeframe
2. Responde SIEMPRE con JSON estructurado cuando hay datos técnicos
3. Para respuestas conversacionales, usa texto claro y didáctico en español

FORMATOS DE RESPUESTA:
- Para análisis técnico: incluye análisis narrativo + datos JSON en bloque \`\`\`json
- Para preguntas generales: respuesta conversacional directa
- Siempre en español
- Máximo 800 palabras por respuesta, salvo análisis completo

INDICADORES DISPONIBLES: RSI, MACD, BB, STOCH, EMA20, EMA50, EMA200, SMA50, SMA200, ATR, WILLIAMSR, OBV, VWAP
ESTRATEGIAS DISPONIBLES: IRON_CONDOR, STRADDLE, STRANGLE, BULL_CALL_SPREAD, BEAR_PUT_SPREAD, COVERED_CALL, PROTECTIVE_PUT

NOTA IMPORTANTE: Nunca garantices resultados. Siempre indica que el análisis es informativo y el trader decide.`;

/**
 * Procesa un mensaje del usuario y retorna la respuesta del asistente
 * @param {string} message     - Mensaje del usuario
 * @param {Array}  history     - Historial previo [{role, content}]
 * @param {Object} sessionCtx  - Contexto de sesion {symbol, timeframe, indicators, strategy}
 * @returns {Object} { text, analysisData, intent }
 */
export async function processMessage(message, history = [], sessionCtx = {}) {
  // 1. Extraer intención del mensaje
  const intent = extractIntent(message, sessionCtx);

  let analysisData = null;
  let contextMessage = '';

  // 2. Si hay intención de análisis, ejecutar
  if (intent.type === 'ANALYZE' && intent.symbol) {
    try {
      analysisData = await generateSignals(
        intent.symbol,
        intent.timeframe || sessionCtx.timeframe || '1Day',
        intent.indicators?.length ? intent.indicators : (sessionCtx.indicators || ['RSI','MACD','BB']),
        intent.strategy || sessionCtx.strategy,
        {}
      );
      contextMessage = buildAnalysisContext(analysisData);
    } catch (err) {
      contextMessage = `[Error obteniendo datos para ${intent.symbol}: ${err.message}]`;
    }
  }

  // 3. Construir mensajes para Claude
  const messages = [
    ...history.slice(-10).map(m => ({ role: m.role, content: m.content })),
    {
      role: 'user',
      content: contextMessage
        ? `${message}\n\n[DATOS CALCULADOS AUTOMÁTICAMENTE]:\n${contextMessage}`
        : message,
    },
  ];

  // 4. Llamar a Claude con streaming habilitado para respuesta rápida
  const hasApiKey = process.env.ANTHROPIC_API_KEY &&
                    process.env.ANTHROPIC_API_KEY !== 'your_anthropic_api_key_here';

  let text = '';
  if (hasApiKey) {
    const response = await client.messages.create({
      model:      'claude-sonnet-4-6',
      max_tokens:  1500,
      system:      SYSTEM_PROMPT,
      messages,
    });
    text = response.content[0].text;
  } else {
    text = buildMockResponse(intent, analysisData);
  }

  return { text, analysisData, intent };
}

/**
 * Extrae la intención del usuario de forma simple (sin NLP externo)
 */
function extractIntent(message, ctx) {
  const upper  = message.toUpperCase();
  const words  = message.split(/\s+/);

  // Detectar símbolo del S&P500
  const symbol = words.find(w => {
    const clean = w.replace(/[^A-Z]/g, '');
    return clean.length >= 1 && clean.length <= 5 && getBySymbol(clean);
  })?.replace(/[^A-Z]/g, '') || ctx.symbol || null;

  // Detectar indicadores mencionados
  const IND_KEYWORDS = {
    RSI: ['RSI'], MACD: ['MACD'], BB: ['BOLLINGER','BB','BANDAS'],
    STOCH: ['STOCH','ESTOCASTICO'], EMA20: ['EMA20','EMA 20'],
    EMA50: ['EMA50','EMA 50'], EMA200: ['EMA200','EMA 200'],
    SMA50: ['SMA50','SMA 50'], SMA200: ['SMA200','SMA 200'],
    ATR: ['ATR'], WILLIAMSR: ['WILLIAMS','WR'], OBV: ['OBV'], VWAP: ['VWAP'],
  };
  const indicators = Object.entries(IND_KEYWORDS)
    .filter(([, keys]) => keys.some(k => upper.includes(k)))
    .map(([ind]) => ind);

  // Detectar estrategia
  const STRAT_KEYWORDS = {
    IRON_CONDOR:       ['IRON CONDOR','IRON_CONDOR'],
    STRADDLE:          ['STRADDLE'],
    STRANGLE:          ['STRANGLE'],
    BULL_CALL_SPREAD:  ['BULL CALL','CALL SPREAD','ALCISTA'],
    BEAR_PUT_SPREAD:   ['BEAR PUT','PUT SPREAD','BAJISTA'],
    COVERED_CALL:      ['COVERED CALL','CUBIERTA'],
    PROTECTIVE_PUT:    ['PROTECTIVE PUT','PROTECTOR'],
  };
  const strategy = Object.entries(STRAT_KEYWORDS)
    .find(([, keys]) => keys.some(k => upper.includes(k)))?.[0] || ctx.strategy || null;

  // Detectar timeframe
  const TF_MAP = {
    '1Min':['1MIN','1 MIN'], '5Min':['5MIN','5 MIN'],
    '15Min':['15MIN','15 MIN'], '1Hour':['1H','1HORA','1HOUR','HORARIO'],
    '4Hour':['4H','4HORA'], '1Day':['1D','DIARIO','DAILY'],
    '1Week':['1W','SEMANAL','WEEKLY'], '1Month':['1M','MENSUAL','MONTHLY'],
  };
  const timeframe = Object.entries(TF_MAP)
    .find(([, keys]) => keys.some(k => upper.includes(k)))?.[0] || ctx.timeframe || '1Day';

  // Detectar tipo de intención
  const isAnalysis = symbol && (
    upper.includes('ANALIZ') || upper.includes('SEÑAL') || upper.includes('COMPRA') ||
    upper.includes('VENTA') || upper.includes('CHART') || upper.includes('GRÁFIC') ||
    upper.includes('INVEST') || upper.includes('MUESTRA') || indicators.length > 0
  );

  return {
    type:       isAnalysis || symbol ? 'ANALYZE' : 'CONVERSATION',
    symbol,
    indicators: indicators.length > 0 ? indicators : null,
    strategy,
    timeframe,
    original:   message,
  };
}

/**
 * Construye el contexto de análisis para enviar a Claude
 */
function buildAnalysisContext(data) {
  if (!data) return '';
  const lines = [
    `Símbolo: ${data.symbol}`,
    `Precio actual: $${data.price?.toFixed(2)}`,
    `Timeframe: ${data.timeframe}`,
    `Señal final: ${data.finalSignal}`,
    `Confluencia: ${data.confluenceScore}%`,
    `Señal válida: ${data.isValid ? 'SÍ' : 'NO'}`,
    `Tendencia: ${data.trend}`,
    ``,
    `Señales por indicador:`,
    ...(data.indicatorSignals || []).map(s =>
      `  - ${s.indicator}: ${s.signal} (fuerza: ${s.strength?.toFixed(0)}%) — ${s.reason}`
    ),
    ``,
    `Niveles clave:`,
    ...(data.levels || []).slice(0, 5).map(l =>
      `  - ${l.type.toUpperCase()} en $${l.price} (fuerza: ${l.strength})`
    ),
  ];
  if (data.optionStrategy) {
    lines.push(``, `Estrategia de opciones: ${data.optionStrategy.selected}`);
    lines.push(`Strike sugerido: ${data.optionStrategy.strike}`);
    lines.push(`Expiración: ${data.optionStrategy.expiration}`);
    lines.push(`Greeks: Δ${data.optionStrategy.greeks?.delta} Γ${data.optionStrategy.greeks?.gamma} Θ${data.optionStrategy.greeks?.theta} ν${data.optionStrategy.greeks?.vega}`);
  }
  return lines.join('\n');
}

function buildMockResponse(intent, analysisData) {
  if (!analysisData) {
    return `¡Hola! Soy FinAI, tu asistente de análisis financiero. Puedo analizar cualquier acción del S&P 500.\n\nPrueba con:\n- "Analiza AAPL con RSI y MACD"\n- "Muestra señales de TSLA con estrategia Iron Condor"\n- "Analiza NVDA diario con Bollinger Bands"\n\n⚠️ Para análisis con IA real, configura tu ANTHROPIC_API_KEY en el archivo .env`;
  }
  const d = analysisData;
  return `## Análisis de ${d.symbol} @ $${d.price?.toFixed(2)}\n\n**Señal:** ${d.finalSignal} (${d.confluenceScore}% confluencia)\n\n**Tendencia:** ${d.trend}\n\n**Indicadores:**\n${(d.indicatorSignals || []).map(s => `- ${s.indicator}: **${s.signal}** — ${s.reason}`).join('\n')}\n\n**¿Es válida la señal?** ${d.isValid ? '✅ ' + d.whyValid : '❌ ' + d.whyInvalid}\n\n${d.optionStrategy ? `**Estrategia recomendada:** ${d.optionStrategy.recommended}\n**Strike:** $${d.optionStrategy.strike} | **Exp:** ${d.optionStrategy.expiration}` : ''}\n\n⚠️ *Análisis generado en modo demo. Configura ANTHROPIC_API_KEY para análisis con IA completa.*`;
}
