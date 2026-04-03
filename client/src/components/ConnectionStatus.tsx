import { usePriceStore } from "../store/priceStore";

export function ConnectionStatus() {
  const connected = usePriceStore((s) => s.connected);

  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: 8,
        padding: "8px 16px",
        borderRadius: 8,
        background: connected ? "#0d2818" : "#2d1215",
        border: `1px solid ${connected ? "#1a5c2e" : "#5c1a1f"}`,
      }}
    >
      <div
        style={{
          width: 8,
          height: 8,
          borderRadius: "50%",
          background: connected ? "#22c55e" : "#ef4444",
          boxShadow: `0 0 8px ${connected ? "#22c55e" : "#ef4444"}`,
        }}
      />
      <span style={{ fontSize: 13, color: connected ? "#86efac" : "#fca5a5" }}>
        {connected ? "Connected" : "Disconnected"}
      </span>
    </div>
  );
}
