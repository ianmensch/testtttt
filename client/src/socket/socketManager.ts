import { usePriceStore } from "../store/priceStore";
import type { PriceData } from "../types";

/**
 * SocketManager — React 바깥에서 동작하는 WebSocket 관리자
 *
 * 핵심 전략:
 * 1. 소켓에서 데이터가 올 때마다 buffer에 저장 (리렌더 없음)
 * 2. FLUSH_INTERVAL마다 buffer를 store에 일괄 반영 (리렌더는 이때만)
 * 3. 구독/해제는 서버에 메시지를 보내서 제어
 */
class SocketManager {
  private ws: WebSocket | null = null;
  private buffer: Map<string, PriceData> = new Map();
  private flushTimer: number | null = null;
  private reconnectTimer: number | null = null;
  private url: string = "";

  // 100ms마다 flush → 초당 최대 10번 리렌더
  private FLUSH_INTERVAL = 100;

  connect(url: string) {
    this.url = url;
    this.ws = new WebSocket(url);

    this.ws.onopen = () => {
      console.log("[SocketManager] Connected");
      usePriceStore.getState().setConnected(true);
      this.startFlushing();
    };

    this.ws.onmessage = (event) => {
      const data: PriceData = JSON.parse(event.data);
      // ★ 여기서는 store를 건드리지 않음 — buffer에만 저장
      this.buffer.set(data.symbol, data);
    };

    this.ws.onclose = () => {
      console.log("[SocketManager] Disconnected");
      usePriceStore.getState().setConnected(false);
      this.stopFlushing();
      // 3초 후 재연결
      this.reconnectTimer = window.setTimeout(() => this.connect(this.url), 3000);
    };

    this.ws.onerror = (err) => {
      console.error("[SocketManager] Error:", err);
    };
  }

  // buffer → store flush
  private startFlushing() {
    this.flushTimer = window.setInterval(() => {
      if (this.buffer.size === 0) return;
      const updates = Array.from(this.buffer.values());
      this.buffer.clear();
      usePriceStore.getState().batchUpdate(updates);
    }, this.FLUSH_INTERVAL);
  }

  private stopFlushing() {
    if (this.flushTimer) {
      clearInterval(this.flushTimer);
      this.flushTimer = null;
    }
  }

  subscribe(symbol: string) {
    usePriceStore.getState().addSubscription(symbol);
    this.ws?.send(JSON.stringify({ action: "subscribe", symbol }));
  }

  unsubscribe(symbol: string) {
    usePriceStore.getState().removeSubscription(symbol);
    this.ws?.send(JSON.stringify({ action: "unsubscribe", symbol }));
  }

  subscribeAll() {
    this.ws?.send(JSON.stringify({ action: "subscribe_all" }));
  }

  disconnect() {
    if (this.reconnectTimer) clearTimeout(this.reconnectTimer);
    this.stopFlushing();
    this.ws?.close();
    this.ws = null;
  }
}

// 싱글톤 — 앱 전체에서 하나만 사용
export const socketManager = new SocketManager();
