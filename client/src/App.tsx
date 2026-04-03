import { useEffect, useState } from "react";
import { socketManager } from "./socket/socketManager";
import { usePriceStore } from "./store/priceStore";
import { ConnectionStatus } from "./components/ConnectionStatus";
import { PriceTable } from "./components/PriceTable";
import { PriceChart } from "./components/PriceChart";
import { MiniSparkline } from "./components/MiniSparkline";

const WS_URL = "ws://localhost:4000";

function TopBar() {
  const priceCount = usePriceStore((s) => Object.keys(s.prices).length);

  return (
    <header
      style={{
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        padding: "16px 0",
        borderBottom: "1px solid #1e293b",
        marginBottom: 24,
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
        <h1 style={{ fontSize: 22, fontWeight: 700, margin: 0 }}>
          Real-time Market Data
        </h1>
        <span
          style={{
            fontSize: 12,
            color: "#6b7280",
            background: "#1e293b",
            padding: "2px 8px",
            borderRadius: 4,
          }}
        >
          {priceCount} symbols
        </span>
      </div>
      <ConnectionStatus />
    </header>
  );
}

function SparklinePanel({ selectedSymbol }: { selectedSymbol: string }) {
  const prices = usePriceStore((s) => s.prices);
  const histories = usePriceStore((s) => s.histories);

  // 변동률 상위 6개
  const topMovers = Object.values(prices)
    .sort((a, b) => Math.abs(b.changePercent) - Math.abs(a.changePercent))
    .slice(0, 6);

  return (
    <div
      style={{
        display: "grid",
        gridTemplateColumns: "repeat(auto-fill, minmax(200px, 1fr))",
        gap: 12,
        marginBottom: 24,
      }}
    >
      {topMovers.map((data) => {
        const isPositive = data.change >= 0;
        return (
          <div
            key={data.symbol}
            style={{
              background: "#0a0f1a",
              border: `1px solid ${data.symbol === selectedSymbol ? "#3b82f6" : "#1e293b"}`,
              borderRadius: 10,
              padding: 14,
              display: "flex",
              flexDirection: "column",
              gap: 8,
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <span style={{ fontWeight: 600, fontSize: 14 }}>{data.symbol}</span>
              <span
                style={{
                  color: isPositive ? "#22c55e" : "#ef4444",
                  fontSize: 12,
                  fontFamily: "monospace",
                }}
              >
                {isPositive ? "+" : ""}
                {data.changePercent.toFixed(2)}%
              </span>
            </div>
            <div
              style={{ fontFamily: "monospace", fontSize: 18, fontWeight: 700 }}
            >
              {data.price >= 1000 ? data.price.toFixed(2) : data.price.toFixed(4)}
            </div>
            <MiniSparkline
              history={histories[data.symbol] ?? []}
              width={180}
              height={40}
            />
          </div>
        );
      })}
    </div>
  );
}

export default function App() {
  const [selectedSymbol, setSelectedSymbol] = useState("AAPL");

  useEffect(() => {
    socketManager.connect(WS_URL);

    // 연결 후 전체 구독
    const checkAndSubscribe = () => {
      const { connected } = usePriceStore.getState();
      if (connected) {
        socketManager.subscribeAll();
      } else {
        setTimeout(checkAndSubscribe, 200);
      }
    };
    checkAndSubscribe();

    return () => socketManager.disconnect();
  }, []);

  return (
    <div
      style={{
        background: "#060a13",
        color: "#e5e7eb",
        minHeight: "100vh",
        fontFamily:
          '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
      }}
    >
      <div style={{ maxWidth: 1400, margin: "0 auto", padding: "0 24px" }}>
        <TopBar />

        {/* Sparkline 카드 (변동률 상위 6개) */}
        <SparklinePanel selectedSymbol={selectedSymbol} />

        {/* 메인 레이아웃: 차트 + 테이블 */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "1fr 1fr",
            gap: 24,
            marginBottom: 24,
          }}
        >
          {/* 차트 */}
          <PriceChart symbol={selectedSymbol} />

          {/* 테이블 */}
          <div style={{ maxHeight: 500, overflowY: "auto" }}>
            <PriceTable
              selectedSymbol={selectedSymbol}
              onSelectSymbol={setSelectedSymbol}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
