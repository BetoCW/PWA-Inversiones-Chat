import { useEffect, useRef, useMemo } from 'react';
import {
  createChart, ColorType, CrosshairMode,
  type IChartApi, type ISeriesApi, type Time,
  type CandlestickSeriesOptions,
} from 'lightweight-charts';
import type { AnalysisResult, Candle } from '../../types';

interface Props {
  analysis: AnalysisResult;
  height?: number;
}

export function CandlestickChart({ analysis, height = 420 }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const chartRef     = useRef<IChartApi | null>(null);

  // Convertir velas al formato de lightweight-charts
  const candleData = useMemo(() =>
    (analysis.candles || []).map(c => ({
      time:  (typeof c.t === 'string' ? new Date(c.t) : c.t).getTime() / 1000 as Time,
      open:  c.o, high: c.h, low: c.l, close: c.c,
    })).sort((a, b) => (a.time as number) - (b.time as number)),
    [analysis.candles]
  );

  useEffect(() => {
    if (!containerRef.current || candleData.length === 0) return;

    // Crear chart
    const chart = createChart(containerRef.current, {
      layout: {
        background:   { type: ColorType.Solid, color: '#0d1117' },
        textColor:    '#8b949e',
        fontSize:     11,
        fontFamily:   'JetBrains Mono, monospace',
      },
      grid: {
        vertLines:   { color: '#161b22' },
        horzLines:   { color: '#161b22' },
      },
      crosshair: {
        mode: CrosshairMode.Normal,
        vertLine: { color: '#388bfd', labelBackgroundColor: '#388bfd' },
        horzLine: { color: '#388bfd', labelBackgroundColor: '#388bfd' },
      },
      rightPriceScale: { borderColor: '#30363d', scaleMargins: { top: 0.05, bottom: 0.15 } },
      timeScale:       { borderColor: '#30363d', timeVisible: true },
      width:  containerRef.current.clientWidth,
      height,
    });
    chartRef.current = chart;

    // Serie de velas
    const candleSeries = chart.addCandlestickSeries({
      upColor:         '#3fb950',
      downColor:       '#f85149',
      borderUpColor:   '#3fb950',
      borderDownColor: '#f85149',
      wickUpColor:     '#3fb950',
      wickDownColor:   '#f85149',
    } as Partial<CandlestickSeriesOptions>);
    candleSeries.setData(candleData);

    // Serie de volumen
    const volSeries = chart.addHistogramSeries({
      color:            '#388bfd',
      priceFormat:      { type: 'volume' },
      priceScaleId:     'vol',
    });
    volSeries.priceScale().applyOptions({ scaleMargins: { top: 0.85, bottom: 0 } });

    const volumeData = (analysis.candles || []).map((c, i) => ({
      time:  candleData[i]?.time,
      value: c.v,
      color: c.c >= c.o ? '#3fb95030' : '#f8514930',
    })).filter(d => d.time);
    volSeries.setData(volumeData as never);

    // ── Overlay de indicadores ──────────────────────────────────────────
    const indData = analysis.indicators as Record<string, { values?: number[] }>;

    // EMA overlay
    ['EMA20','EMA50','EMA200'].forEach((ind, i) => {
      const colors = ['#d2a8ff','#79c0ff','#ffa657'];
      if (!indData[ind]?.values?.length) return;
      const emaSeries = chart.addLineSeries({
        color:     colors[i],
        lineWidth: 1,
        priceLineVisible: false,
        lastValueVisible: false,
        crosshairMarkerVisible: false,
      });
      const offset = candleData.length - (indData[ind].values?.length || 0);
      emaSeries.setData(
        (indData[ind].values || []).map((v, j) => ({
          time:  candleData[offset + j]?.time,
          value: v,
        })).filter(d => d.time !== undefined) as never
      );
    });

    // BB overlay
    if (indData['BB']?.values?.length) {
      const bbVals = indData['BB'].values as unknown as Array<{ upper: number; middle: number; lower: number }>;
      const offset = candleData.length - bbVals.length;

      ['upper','middle','lower'].forEach((band, i) => {
        const colors = ['#388bfd60','#388bfd','#388bfd60'];
        const widths = [1, 1, 1];
        const series = chart.addLineSeries({
          color: colors[i], lineWidth: widths[i] as 1,
          priceLineVisible: false, lastValueVisible: false,
          crosshairMarkerVisible: false,
        });
        series.setData(
          bbVals.map((v, j) => ({
            time:  candleData[offset + j]?.time,
            value: v[band as keyof typeof v] as number,
          })).filter(d => d.time !== undefined && d.value) as never
        );
      });
    }

    // ── Markers de señales ──────────────────────────────────────────────
    const markers: Array<{ time: Time; position: 'belowBar'|'aboveBar'; color: string; shape: 'arrowUp'|'arrowDown'; text: string }> = [];

    // Señal principal
    const lastCandle = candleData[candleData.length - 1];
    if (lastCandle && analysis.finalSignal && analysis.finalSignal !== 'HOLD') {
      const isBuy = analysis.finalSignal.includes('BUY');
      markers.push({
        time:     lastCandle.time,
        position: isBuy ? 'belowBar' : 'aboveBar',
        color:    isBuy ? '#3fb950' : '#f85149',
        shape:    isBuy ? 'arrowUp' : 'arrowDown',
        text:     analysis.finalSignal.replace('_',' ') + ` (${analysis.confluenceScore}%)`,
      });
    }

    if (markers.length > 0) {
      candleSeries.setMarkers(markers);
    }

    // ── Líneas de soporte/resistencia ───────────────────────────────────
    (analysis.levels || []).slice(0, 8).forEach(level => {
      candleSeries.createPriceLine({
        price:      level.price,
        color:      level.type === 'support' ? '#3fb95080' : '#f8514980',
        lineWidth:  1,
        lineStyle:  2,  // dashed
        axisLabelVisible: true,
        title:      `${level.type === 'support' ? 'S' : 'R'} ${level.price}`,
      });
    });

    // Resize observer
    const ro = new ResizeObserver(() => {
      if (containerRef.current) {
        chart.applyOptions({ width: containerRef.current.clientWidth });
      }
    });
    ro.observe(containerRef.current);
    chart.timeScale().fitContent();

    return () => {
      ro.disconnect();
      chart.remove();
      chartRef.current = null;
    };
  }, [analysis, candleData, height]);

  if (!analysis.candles?.length) {
    return (
      <div className="flex items-center justify-center bg-[#0d1117] rounded-xl border border-[#30363d]" style={{ height }}>
        <span className="text-[#484f58]">No hay datos de velas disponibles</span>
      </div>
    );
  }

  return (
    <div className="relative">
      {/* Header del chart */}
      <div className="flex items-center justify-between px-3 py-2 bg-[#161b22] border border-[#30363d] rounded-t-xl border-b-0">
        <div className="flex items-center gap-3">
          <span className="font-mono font-bold text-[#79c0ff]">{analysis.symbol}</span>
          <span className="text-[#8b949e] text-xs">{analysis.timeframe}</span>
          <span className={`text-xs font-semibold ${
            analysis.trend === 'UPTREND' ? 'text-green-fin' :
            analysis.trend === 'DOWNTREND' ? 'text-red-fin' : 'text-yellow-fin'}`}>
            {analysis.trend}
          </span>
        </div>
        <div className="flex items-center gap-2 text-xs">
          {/* Leyenda EMA */}
          <span className="flex items-center gap-1"><span className="w-3 h-0.5 bg-[#d2a8ff] inline-block"/>EMA20</span>
          <span className="flex items-center gap-1"><span className="w-3 h-0.5 bg-[#79c0ff] inline-block"/>EMA50</span>
          <span className="flex items-center gap-1"><span className="w-3 h-0.5 bg-[#ffa657] inline-block"/>EMA200</span>
          <span className="flex items-center gap-1"><span className="w-3 h-0.5 bg-[#388bfd] inline-block"/>BB</span>
        </div>
      </div>
      <div
        ref={containerRef}
        className="border border-[#30363d] rounded-b-xl overflow-hidden"
        style={{ height }}
      />
    </div>
  );
}
