import { createPersistedStore } from "../state/persisted-store";

export interface SwapStoreState {
  tokenInId?: string;
  tokenOutId?: string;
  slippageBps: number;
  ttlSeconds: number;
  expertMode: boolean;
  lastMode: "exactIn" | "exactOut";
  setTokenIn: (tokenId: string | undefined) => void;
  setTokenOut: (tokenId: string | undefined) => void;
  swapTokens: () => void;
  setSlippage: (bps: number) => void;
  setTtl: (seconds: number) => void;
  setExpertMode: (value: boolean) => void;
  setLastMode: (mode: "exactIn" | "exactOut") => void;
}

const { store, useStore } = createPersistedStore<SwapStoreState, Partial<SwapStoreState>>(
  (set, get) => ({
    tokenInId: undefined,
    tokenOutId: undefined,
    slippageBps: 50,
    ttlSeconds: 300,
    expertMode: false,
    lastMode: "exactIn",
    setTokenIn: (tokenId) => {
      const { tokenOutId } = get();
      set({
        tokenInId: tokenId,
        tokenOutId: tokenId && tokenId === tokenOutId ? undefined : tokenOutId,
      });
    },
    setTokenOut: (tokenId) => {
      const { tokenInId } = get();
      set({
        tokenOutId: tokenId,
        tokenInId: tokenId && tokenId === tokenInId ? undefined : tokenInId,
      });
    },
    swapTokens: () => {
      const { tokenInId, tokenOutId } = get();
      set({ tokenInId: tokenOutId, tokenOutId: tokenInId });
    },
    setSlippage: (bps) => {
      const next = Number.isFinite(bps) && bps >= 0 ? Math.min(1_000, Math.floor(bps)) : 50;
      set({ slippageBps: next });
    },
    setTtl: (seconds) => {
      const next = Number.isFinite(seconds) && seconds > 0 ? Math.min(3_600, Math.floor(seconds)) : 300;
      set({ ttlSeconds: next });
    },
    setExpertMode: (value) => set({ expertMode: value }),
    setLastMode: (mode) => set({ lastMode: mode }),
  }),
  {
    name: "swap",
    namespace: "ra1o",
    version: 1,
    partialize: (state) => ({
      tokenInId: state.tokenInId,
      tokenOutId: state.tokenOutId,
      slippageBps: state.slippageBps,
      ttlSeconds: state.ttlSeconds,
      expertMode: state.expertMode,
      lastMode: state.lastMode,
    }),
  },
);

export const swapStore = store;

export const useSwapStore = useStore;
