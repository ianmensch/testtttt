import { memo } from "react";
import { usePriceStore } from "../store/priceStore";
import type { PriceData } from "../types";

// 개별 행을 memo로 감싸서 해당 심볼 데이터가 바뀔 때만 리렌더
const PriceRow = memo(function PriceRow({
  data,
  isSelected,
  onSelect,
}: {
  data: PriceData;
  isSelected: boolean;
  onSelect: (symbol: string) => void;
}) {
  const isPositive = data.change >= 0;
  const color = isPositive ? "#22c55e" : "#ef4444";

  const formatPrice = (price: number) => {
    if (price >= 1000) return price.toFixed(2);
    if (price >= 1) return price.toFixed(4);
    return price.toFixed(6);
  };

  return (
    <tr
      onClick={() => onSelect(data.symbol)}
      style={{
        cursor: "pointer",
        background: isSelected ? "#1e293b" : "transparent",
        transition: "background 0.15s",
      }}
      onMouseEnter={(e) => {
        if (!isSelected) e.currentTarget.style.background = "#111827";
      }}
      onMouseLeave={(e) => {
        if (!isSelected) e.currentTarget.style.background = "transparent";
      }}
    >
      <td style={{ padding: "10px 12px", fontWeight: 600 }}>
        <div>{data.symbol}</div>
        <div style={{ fontSize: 11, color: "#6b7280", fontWeight: 400 }}>
          {data.name}
        </div>
      </td>
      <td
        style={{
          padding: "10px 12px",
          textAlign: "right",
          fontFamily: "monospace",
          fontWeight: 600,
          fontSize: 15,
        }}
      >
        {formatPrice(data.price)}
      </td>
      <td
        style={{
          padding: "10px 12px",
          textAlign: "right",
          color,
          fontFamily: "monospace",
        }}
      >
        {isPositive ? "+" : ""}
        {data.change.toFixed(4)}
      </td>
      <td
        style={{
          padding: "10px 12px",
          textAlign: "right",
        }}
      >
        <span
          style={{
            color: isPositive ? "#bbf7d0" : "#fecaca",
            background: isPositive ? "#14532d" : "#450a0a",
            padding: "2px 8px",
            borderRadius: 4,
            fontSize: 13,
            fontFamily: "monospace",
          }}
        >
          {isPositive ? "+" : ""}
          {data.changePercent.toFixed(2)}%
        </span>
      </td>
      <td
        style={{
          padding: "10px 12px",
          textAlign: "right",
          color: "#9ca3af",
          fontFamily: "monospace",
          fontSize: 12,
        }}
      >
        {data.volume.toLocaleString()}
      </td>
    </tr>
  );
});

export function PriceTable({
  selectedSymbol,
  onSelectSymbol,
}: {
  selectedSymbol: string;
  onSelectSymbol: (symbol: string) => void;
}) {
  const prices = usePriceStore((s) => s.prices);
  const symbols = Object.keys(prices).sort();

  return (
    <div
      style={{
        background: "#0a0f1a",
        border: "1px solid #1e293b",
        borderRadius: 12,
        overflow: "hidden",
      }}
    >
      <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 14 }}>
        <thead>
          <tr style={{ borderBottom: "1px solid #1e293b" }}>
            {["Symbol", "Price", "Change", "%", "Volume"].map((h, i) => (
              <th
                key={h}
                style={{
                  padding: "12px",
                  textAlign: i === 0 ? "left" : "right",
                  color: "#6b7280",
                  fontWeight: 500,
                  fontSize: 12,
                  textTransform: "uppercase",
                  letterSpacing: 1,
                }}
              >
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {symbols.map((symbol) => (
            <PriceRow
              key={symbol}
              data={prices[symbol]}
              isSelected={symbol === selectedSymbol}
              onSelect={onSelectSymbol}
            />
          ))}
        </tbody>
      </table>
    </div>
  );
}
