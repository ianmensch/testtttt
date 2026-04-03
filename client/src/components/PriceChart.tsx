import { useEffect, useRef } from "react";
import { createChart, type IChartApi, type ISeriesApi, type LineData, type Time } from "lightweight-charts";
import { usePriceStore } from "../store/priceStore";

/**
 * TradingView lightweight-charts 기반 실시간 차트
 *
 * 핵심:
 * - chart 인스턴스는 ref로 관리 (React state 아님)
 * - store.subscribe()로 직접 구독해서 데이터 push
 * - React 리렌더 사이클을 완전히 우회
 */
export function PriceChart({ symbol }: { symbol: string }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<IChartApi | null>(null);
  const seriesRef = useRef<ISeriesApi<"Area"> | null>(null);

  // 차트 생성 & 파괴
  useEffect(() => {
    if (!containerRef.current) return;

    const chart = createChart(containerRef.current, {
      layout: {
        background: { color: "#0a0f1a" },
        textColor: "#6b7280",
        fontSize: 12,
      },
      grid: {
        vertLines: { color: "#1e293b" },
        horzLines: { color: "#1e293b" },
      },
      width: containerRef.current.clientWidth,
      height: 400,
      timeScale: {
        timeVisible: true,
        secondsVisible: true,
        borderColor: "#1e293b",
      },
      rightPriceScale: {
        borderColor: "#1e293b",
      },
      crosshair: {
        horzLine: { color: "#374151", labelBackgroundColor: "#374151" },
        vertLine: { color: "#374151", labelBackgroundColor: "#374151" },
      },
    });

    const series = chart.addAreaSeries({
      lineColor: "#3b82f6",
      topColor: "rgba(59, 130, 246, 0.3)",
      bottomColor: "rgba(59, 130, 246, 0.02)",
      lineWidth: 2,
      crosshairMarkerRadius: 4,
      crosshairMarkerBackgroundColor: "#3b82f6",
    });

    chartRef.current = chart;
    seriesRef.current = series;

    // 리사이즈 대응
    const ro = new ResizeObserver(() => {
      if (containerRef.current) {
        chart.applyOptions({ width: containerRef.current.clientWidth });
      }
    });
    ro.observe(containerRef.current);

    return () => {
      ro.disconnect();
      chart.remove();
      chartRef.current = null;
      seriesRef.current = null;
    };
  }, []); // 차트는 한 번만 생성

  // 심볼이 바뀌거나 데이터가 들어올 때 차트 업데이트
  useEffect(() => {
    const series = seriesRef.current;
    if (!series) return;

    // 기존 히스토리 로드
    const history = usePriceStore.getState().histories[symbol] ?? [];
    const lineData: LineData[] = history.map((h) => ({
      time: (h.timestamp / 1000) as Time,
      value: h.price,
    }));
    series.setData(lineData);

    // ★ store를 직접 구독 — React 리렌더 없이 차트에 데이터 push
    const unsub = usePriceStore.subscribe((state) => {
      const latest = state.prices[symbol];
      if (!latest) return;
      series.update({
        time: (latest.timestamp / 1000) as Time,
        value: latest.price,
      });
    });

    // 색상 업데이트 (양/음봉)
    const unsubColor = usePriceStore.subscribe((state) => {
      const data = state.prices[symbol];
      if (!data) return;
      const isPositive = data.change >= 0;
      series.applyOptions({
        lineColor: isPositive ? "#22c55e" : "#ef4444",
        topColor: isPositive
          ? "rgba(34, 197, 94, 0.3)"
          : "rgba(239, 68, 68, 0.3)",
        bottomColor: isPositive
          ? "rgba(34, 197, 94, 0.02)"
          : "rgba(239, 68, 68, 0.02)",
      });
    });

    return () => {
      unsub();
      unsubColor();
    };
  }, [symbol]);

  // 현재 가격 표시용
  const priceData = usePriceStore((s) => s.prices[symbol]);

  return (
    <div
      style={{
        background: "#0a0f1a",
        border: "1px solid #1e293b",
        borderRadius: 12,
        overflow: "hidden",
      }}
    >
      {/* 헤더 */}
      <div
        style={{
          padding: "16px 20px",
          borderBottom: "1px solid #1e293b",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
        }}
      >
        <div>
          <span style={{ fontSize: 20, fontWeight: 700 }}>{symbol}</span>
          {priceData && (
            <span style={{ marginLeft: 8, color: "#6b7280", fontSize: 14 }}>
              {priceData.name}
            </span>
          )}
        </div>
        {priceData && (
          <div style={{ textAlign: "right" }}>
            <div style={{ fontSize: 24, fontWeight: 700, fontFamily: "monospace" }}>
              {priceData.price >= 1000
                ? priceData.price.toFixed(2)
                : priceData.price.toFixed(4)}
            </div>
            <div
              style={{
                color: priceData.change >= 0 ? "#22c55e" : "#ef4444",
                fontSize: 14,
                fontFamily: "monospace",
              }}
            >
              {priceData.change >= 0 ? "+" : ""}
              {priceData.change.toFixed(4)} ({priceData.change >= 0 ? "+" : ""}
              {priceData.changePercent.toFixed(2)}%)
            </div>
          </div>
        )}
      </div>

      {/* 차트 */}
      <div ref={containerRef} />
    </div>
  );
}
