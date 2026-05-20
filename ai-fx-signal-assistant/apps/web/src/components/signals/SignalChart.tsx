'use client';
import React, { useEffect, useRef } from 'react';
import { createChart, IChartApi, ISeriesApi, CandlestickData, LineData, ColorType } from 'lightweight-charts';
import { OHLCCandle, Signal } from '@/types/signal';
import { formatPrice } from '@/lib/utils';

interface SignalChartProps {
  candles: OHLCCandle[];
  signal: Signal;
}

export default function SignalChart({ candles, signal }: SignalChartProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const chartRef     = useRef<IChartApi | null>(null);

  useEffect(() => {
    if (!containerRef.current || candles.length === 0) return;

    // Create chart
    const chart = createChart(containerRef.current, {
      layout: {
        background: { type: ColorType.Solid, color: 'hsl(222, 47%, 11%)' },
        textColor: 'hsl(215, 20%, 65%)',
      },
      grid: {
        vertLines: { color: 'hsl(222, 47%, 18%)' },
        horzLines: { color: 'hsl(222, 47%, 18%)' },
      },
      crosshair: { mode: 1 },
      rightPriceScale: { borderColor: 'hsl(222, 47%, 20%)' },
      timeScale: {
        borderColor: 'hsl(222, 47%, 20%)',
        timeVisible: true,
        secondsVisible: false,
      },
      width: containerRef.current.clientWidth,
      height: 300,
    });

    chartRef.current = chart;

    // Candlestick series
    const candleSeries = chart.addCandlestickSeries({
      upColor:   '#22c55e',
      downColor: '#ef4444',
      borderUpColor:   '#22c55e',
      borderDownColor: '#ef4444',
      wickUpColor:   '#22c55e',
      wickDownColor: '#ef4444',
    });

    const chartData: CandlestickData[] = candles.map((c) => ({
      time: (new Date(c.time).getTime() / 1000) as any,
      open:  c.open,
      high:  c.high,
      low:   c.low,
      close: c.close,
    }));

    candleSeries.setData(chartData);

    // ── Entry line ─────────────────────────────────────────
    const entryLine = chart.addLineSeries({
      color: '#60a5fa',
      lineWidth: 2,
      lineStyle: 0,
      title: `Entry ${formatPrice(signal.entry, signal.pair)}`,
    });
    entryLine.setData(chartData.map((d) => ({ time: d.time, value: signal.entry })));

    // ── Stop Loss line ─────────────────────────────────────
    const slLine = chart.addLineSeries({
      color: '#ef4444',
      lineWidth: 2,
      lineStyle: 2, // dashed
      title: `SL ${formatPrice(signal.stopLoss, signal.pair)}`,
    });
    slLine.setData(chartData.map((d) => ({ time: d.time, value: signal.stopLoss })));

    // ── Take Profit line ───────────────────────────────────
    const tpLine = chart.addLineSeries({
      color: '#22c55e',
      lineWidth: 2,
      lineStyle: 2, // dashed
      title: `TP ${formatPrice(signal.takeProfit, signal.pair)}`,
    });
    tpLine.setData(chartData.map((d) => ({ time: d.time, value: signal.takeProfit })));

    // Fit content
    chart.timeScale().fitContent();

    // Resize observer
    const resizeObserver = new ResizeObserver(() => {
      if (containerRef.current) {
        chart.applyOptions({ width: containerRef.current.clientWidth });
      }
    });
    if (containerRef.current) {
      resizeObserver.observe(containerRef.current);
    }

    return () => {
      resizeObserver.disconnect();
      chart.remove();
      chartRef.current = null;
    };
  }, [candles, signal]);

  return (
    <div className="w-full rounded-lg overflow-hidden border border-border">
      <div ref={containerRef} className="chart-container" />
      {/* Legend */}
      <div className="flex flex-wrap gap-4 px-4 py-2 bg-card border-t border-border text-xs">
        <span className="flex items-center gap-1.5">
          <span className="w-4 h-0.5 bg-blue-400 inline-block" />
          Entry {formatPrice(signal.entry, signal.pair)}
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-4 h-0.5 bg-red-400 inline-block border-dashed" />
          SL {formatPrice(signal.stopLoss, signal.pair)}
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-4 h-0.5 bg-green-400 inline-block" />
          TP {formatPrice(signal.takeProfit, signal.pair)}
        </span>
      </div>
    </div>
  );
}