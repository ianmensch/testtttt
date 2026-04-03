import { create } from "zustand";
import type { PriceData, PriceHistory } from "../types";

const MAX_HISTORY = 200; // 심볼당 최대 히스토리 개수

interface PriceStore {
  // 현재 가격 (symbol → PriceData)
  prices: Record<string, PriceData>;
  // 가격 히스토리 (symbol → PriceHistory[]) — 차트용
  histories: Record<string, PriceHistory[]>;
  // 구독 중인 심볼
  subscriptions: Set<string>;
  // 연결 상태
  connected: boolean;

  // Actions
  setConnected: (v: boolean) => void;
  batchUpdate: (updates: PriceData[]) => void;
  addSubscription: (symbol: string) => void;
  removeSubscription: (symbol: string) => void;
}

export const usePriceStore = create<PriceStore>()((set) => ({
  prices: {},
  histories: {},
  subscriptions: new Set(),
  connected: false,

  setConnected: (v) => set({ connected: v }),

  // 버퍼에서 모아둔 데이터를 한 번에 업데이트
  batchUpdate: (updates) =>
    set((state) => {
      const nextPrices = { ...state.prices };
      const nextHistories = { ...state.histories };

      for (const data of updates) {
        nextPrices[data.symbol] = data;

        // 히스토리 추가
        const prev = nextHistories[data.symbol] ?? [];
        const next = [...prev, { price: data.price, timestamp: data.timestamp }];
        // 최대 개수 제한
        nextHistories[data.symbol] =
          next.length > MAX_HISTORY ? next.slice(-MAX_HISTORY) : next;
      }

      return { prices: nextPrices, histories: nextHistories };
    }),

  addSubscription: (symbol) =>
    set((state) => {
      const next = new Set(state.subscriptions);
      next.add(symbol);
      return { subscriptions: next };
    }),

  removeSubscription: (symbol) =>
    set((state) => {
      const next = new Set(state.subscriptions);
      next.delete(symbol);
      return { subscriptions: next };
    }),
}));
