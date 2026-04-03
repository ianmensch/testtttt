import { WebSocketServer } from "ws";

const PORT = 4000;

// ── 20개 심볼 정의 ──
const SYMBOLS = [
  // 주식
  { symbol: "AAPL", name: "Apple", basePrice: 185.5, volatility: 0.3 },
  { symbol: "GOOG", name: "Alphabet", basePrice: 141.8, volatility: 0.25 },
  { symbol: "MSFT", name: "Microsoft", basePrice: 378.9, volatility: 0.28 },
  { symbol: "AMZN", name: "Amazon", basePrice: 178.2, volatility: 0.35 },
  { symbol: "TSLA", name: "Tesla", basePrice: 248.5, volatility: 0.8 },
  { symbol: "NVDA", name: "NVIDIA", basePrice: 495.2, volatility: 0.6 },
  { symbol: "META", name: "Meta", basePrice: 355.6, volatility: 0.4 },
  { symbol: "NFLX", name: "Netflix", basePrice: 485.3, volatility: 0.35 },
  { symbol: "AMD", name: "AMD", basePrice: 145.7, volatility: 0.5 },
  { symbol: "INTC", name: "Intel", basePrice: 43.2, volatility: 0.25 },
  // 환율
  { symbol: "USD/KRW", name: "달러/원", basePrice: 1325.5, volatility: 1.5 },
  { symbol: "EUR/USD", name: "유로/달러", basePrice: 1.0875, volatility: 0.002 },
  { symbol: "GBP/USD", name: "파운드/달러", basePrice: 1.265, volatility: 0.002 },
  { symbol: "USD/JPY", name: "달러/엔", basePrice: 149.5, volatility: 0.3 },
  { symbol: "EUR/KRW", name: "유로/원", basePrice: 1441.2, volatility: 2.0 },
  // 암호화폐
  { symbol: "BTC/USD", name: "Bitcoin", basePrice: 43250, volatility: 80 },
  { symbol: "ETH/USD", name: "Ethereum", basePrice: 2285, volatility: 15 },
  { symbol: "SOL/USD", name: "Solana", basePrice: 98.5, volatility: 1.2 },
  { symbol: "XRP/USD", name: "Ripple", basePrice: 0.625, volatility: 0.008 },
  { symbol: "DOGE/USD", name: "Dogecoin", basePrice: 0.0895, volatility: 0.002 },
];

// 현재 가격 상태
const currentPrices = {};
SYMBOLS.forEach((s) => {
  currentPrices[s.symbol] = {
    price: s.basePrice,
    prevClose: s.basePrice, // 전일 종가 (변동률 계산용)
  };
});

// 가격 랜덤 변동
function tickPrice(symbolDef) {
  const current = currentPrices[symbolDef.symbol];
  // 랜덤 워크: -1 ~ +1 범위에서 변동
  const change = (Math.random() - 0.5) * 2 * symbolDef.volatility;
  const newPrice = Math.max(current.price + change, symbolDef.basePrice * 0.8);
  current.price = newPrice;

  const changeFromPrev = newPrice - current.prevClose;
  const changePercent = (changeFromPrev / current.prevClose) * 100;

  return {
    symbol: symbolDef.symbol,
    name: symbolDef.name,
    price: newPrice,
    change: changeFromPrev,
    changePercent,
    high: newPrice + Math.random() * symbolDef.volatility,
    low: newPrice - Math.random() * symbolDef.volatility,
    volume: Math.floor(Math.random() * 1000000),
    timestamp: Date.now(),
  };
}

// ── WebSocket 서버 ──
const wss = new WebSocketServer({ port: PORT });

console.log(`🚀 Mock WebSocket Server running on ws://localhost:${PORT}`);

wss.on("connection", (ws) => {
  console.log("✅ Client connected");

  // 클라이언트별 구독 목록
  const subscriptions = new Set();
  const timers = new Map(); // symbol → timer

  ws.on("message", (raw) => {
    try {
      const msg = JSON.parse(raw);

      if (msg.action === "subscribe") {
        const symbol = msg.symbol;
        if (subscriptions.has(symbol)) return;

        subscriptions.add(symbol);
        const symbolDef = SYMBOLS.find((s) => s.symbol === symbol);
        if (!symbolDef) return;

        console.log(`  📡 Subscribed: ${symbol}`);

        // 즉시 현재 가격 전송
        ws.send(JSON.stringify(tickPrice(symbolDef)));

        // 0.5~1초 랜덤 간격으로 데이터 전송
        function sendTick() {
          if (!subscriptions.has(symbol)) return;
          const data = tickPrice(symbolDef);
          if (ws.readyState === ws.OPEN) {
            ws.send(JSON.stringify(data));
          }
          // 500ms ~ 1000ms 랜덤 간격
          const delay = 500 + Math.random() * 500;
          timers.set(symbol, setTimeout(sendTick, delay));
        }
        const delay = 500 + Math.random() * 500;
        timers.set(symbol, setTimeout(sendTick, delay));
      }

      if (msg.action === "unsubscribe") {
        const symbol = msg.symbol;
        subscriptions.delete(symbol);
        const timer = timers.get(symbol);
        if (timer) {
          clearTimeout(timer);
          timers.delete(symbol);
        }
        console.log(`  🔕 Unsubscribed: ${symbol}`);
      }

      // 전체 구독
      if (msg.action === "subscribe_all") {
        SYMBOLS.forEach((symbolDef) => {
          if (subscriptions.has(symbolDef.symbol)) return;
          subscriptions.add(symbolDef.symbol);

          ws.send(JSON.stringify(tickPrice(symbolDef)));

          function sendTick() {
            if (!subscriptions.has(symbolDef.symbol)) return;
            const data = tickPrice(symbolDef);
            if (ws.readyState === ws.OPEN) {
              ws.send(JSON.stringify(data));
            }
            const delay = 500 + Math.random() * 500;
            timers.set(symbolDef.symbol, setTimeout(sendTick, delay));
          }
          const delay = 500 + Math.random() * 500;
          timers.set(symbolDef.symbol, setTimeout(sendTick, delay));
        });
        console.log(`  📡 Subscribed to ALL (${SYMBOLS.length} symbols)`);
      }
    } catch (e) {
      console.error("Invalid message:", e);
    }
  });

  ws.on("close", () => {
    console.log("❌ Client disconnected");
    subscriptions.clear();
    timers.forEach((t) => clearTimeout(t));
    timers.clear();
  });
});
