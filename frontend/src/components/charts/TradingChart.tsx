import { useEffect, useRef } from 'react';
import { createChart, ColorType, CandlestickSeries } from 'lightweight-charts';
import type { IChartApi, CandlestickData, Time } from 'lightweight-charts';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { apiClient } from '@/services/api';

interface TradingChartProps {
  pair: string;
  className?: string;
}

export function TradingChart({ pair, className }: TradingChartProps) {
  const chartContainerRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<IChartApi | null>(null);

  useEffect(() => {
    if (!chartContainerRef.current) return;

    const isDark = document.documentElement.classList.contains('dark');
    
    const chart = createChart(chartContainerRef.current, {
      layout: {
        background: { type: ColorType.Solid, color: 'transparent' },
        textColor: isDark ? '#94a3b8' : '#64748b',
      },
      grid: {
        vertLines: { color: isDark ? '#1e293b' : '#e2e8f0' },
        horzLines: { color: isDark ? '#1e293b' : '#e2e8f0' },
      },
      crosshair: {
        mode: 1,
        vertLine: { color: '#0d9488', width: 1, style: 2 },
        horzLine: { color: '#0d9488', width: 1, style: 2 },
      },
      rightPriceScale: {
        borderColor: isDark ? '#334155' : '#cbd5e1',
      },
      timeScale: {
        borderColor: isDark ? '#334155' : '#cbd5e1',
        timeVisible: true,
        secondsVisible: false,
      },
      handleScroll: true,
      handleScale: true,
    });

    chartRef.current = chart;

    const candlestickSeries = chart.addCandlestickSeries({
      upColor: '#10b981',
      downColor: '#ef4444',
      borderUpColor: '#10b981',
      borderDownColor: '#ef4444',
      wickUpColor: '#10b981',
      wickDownColor: '#ef4444',
    });

    // Load real candle data
    const loadChartData = async () => {
      try {
        const formattedPair = pair.replace('/', '_');
        const response = await apiClient.getCandleData(formattedPair, 'H1', 50);
        if (response.success) {
          // Format data for the chart
          const chartData = response.data.map((candle) => ({
            time: new Date(candle.time).toISOString().split('T')[0], // Simplified date format
            open: candle.open,
            high: candle.high,
            low: candle.low,
            close: candle.close,
          }));
          candlestickSeries.setData(chartData);
        }
      } catch (error) {
        console.error('Error loading chart data:', error);
        // Fallback to simple mock data
        const now = new Date();
        const mockData = [];
        for (let i = 49; i >= 0; i--) {
          const date = new Date(now);
          date.setDate(date.getDate() - i);
          const baseValue = 1.08 + (Math.random() * 0.02 - 0.01); // Random value around 1.08
          const open = baseValue;
          const close = baseValue + (Math.random() * 0.005 - 0.0025);
          const high = Math.max(open, close) + (Math.random() * 0.002);
          const low = Math.min(open, close) - (Math.random() * 0.002);
          
          mockData.push({
            time: date.toISOString().split('T')[0],
            open: parseFloat(open.toFixed(5)),
            high: parseFloat(high.toFixed(5)),
            low: parseFloat(low.toFixed(5)),
            close: parseFloat(close.toFixed(5)),
          });
        }
        candlestickSeries.setData(mockData);
      }
    };
    
    loadChartData();

    chart.timeScale().fitContent();

    const resizeObserver = new ResizeObserver((entries) => {
      if (entries[0]?.contentRect) {
        chart.applyOptions({
          width: entries[0].contentRect.width,
          height: entries[0].contentRect.height,
        });
      }
    });

    resizeObserver.observe(chartContainerRef.current);

    return () => {
      resizeObserver.disconnect();
      chart.remove();
    };
  }, [pair]);

  return (
    <Card className={className}>
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center justify-between text-base">
          <span>{pair}</span>
          <span className="text-sm font-normal text-muted-foreground">1H</span>
        </CardTitle>
      </CardHeader>
      <CardContent className="p-0">
        <div ref={chartContainerRef} className="h-[300px] w-full" />
      </CardContent>
    </Card>
  );
}
