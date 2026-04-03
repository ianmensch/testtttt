import { useRef, useEffect } from "react";
import type { PriceHistory } from "../types";

/**
 * Canvas 기반 미니 스파크라인 — DOM 리렌더 없이 직접 그림
 * 테이블 행 옆에 표시할 작은 라인 차트
 */
export function MiniSparkline({
  history,
  width = 120,
  height = 40,
}: {
  history: PriceHistory[];
  width?: number;
  height?: number;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || history.length < 2) return;

    const ctx = canvas.getContext("2d")!;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    ctx.scale(dpr, dpr);

    ctx.clearRect(0, 0, width, height);

    const prices = history.map((h) => h.price);
    const min = Math.min(...prices);
    const max = Math.max(...prices);
    const range = max - min || 1;

    const isPositive = prices[prices.length - 1] >= prices[0];
    const color = isPositive ? "#22c55e" : "#ef4444";

    // 라인 그리기
    ctx.beginPath();
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.5;
    ctx.lineJoin = "round";

    const step = width / (prices.length - 1);
    prices.forEach((p, i) => {
      const x = i * step;
      const y = height - ((p - min) / range) * (height - 4) - 2;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.stroke();

    // 그라데이션 fill
    const lastX = (prices.length - 1) * step;
    const lastY =
      height - ((prices[prices.length - 1] - min) / range) * (height - 4) - 2;
    ctx.lineTo(lastX, height);
    ctx.lineTo(0, height);
    ctx.closePath();

    const grad = ctx.createLinearGradient(0, 0, 0, height);
    grad.addColorStop(0, isPositive ? "rgba(34,197,94,0.2)" : "rgba(239,68,68,0.2)");
    grad.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = grad;
    ctx.fill();
  }, [history, width, height]);

  return (
    <canvas
      ref={canvasRef}
      style={{ width, height, display: "block" }}
    />
  );
}
