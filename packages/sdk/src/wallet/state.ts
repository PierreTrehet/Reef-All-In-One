import type { WalletAccount, WalletToken } from "@ra1o/types";
import type { ReefSigner } from "@reef-chain/react-lib";
import type { Provider } from "@reef-chain/evm-provider";
import type { Observable } from "rxjs";
import * as ReefUtil from "@reef-chain/util-lib";
import { createPersistedStore } from "../state/persisted-store";

interface ReefNetworkLike {
  name?: string;
  [key: string]: unknown;
}

interface InjectedExtensionLike {
  name: string;
  [key: string]: unknown;
}

export interface ReefStateStreams {
  selectedTokenBalances$: Observable<unknown>;
  selectedTokenPrices$: Observable<unknown>;
  selectedTransactionHistory$: Observable<unknown>;
}

export interface ReefRuntimeState {
  signers: ReefSigner[];
  signerMap: Record<string, ReefSigner>;
  network?: ReefNetworkLike;
  provider?: Provider;
  extensions: InjectedExtensionLike[];
  streams?: ReefStateStreams;
  selectedSignerId?: string;
  selectedExtensionId?: string;
}

export interface WalletStoreState {
  accounts: WalletAccount[];
  selectedAccountId?: string;
  importedTokens: WalletToken[];
  hideZeroBalances: boolean;
  lastSyncedAt?: string;
  connectionStatus: "idle" | "loading" | "ready" | "error";
  connectionError?: string;
  runtime: ReefRuntimeState;
  setAccounts: (accounts: WalletAccount[]) => void;
  selectAccount: (accountId: string) => void;
  addImportedToken: (token: WalletToken) => void;
  removeImportedToken: (tokenId: string) => void;
  setHideZeroBalances: (hide: boolean) => void;
  markSynced: () => void;
  setConnectionState: (status: WalletStoreState["connectionStatus"], error?: string) => void;
  setReefContext: (context: Partial<Omit<ReefRuntimeState, "signerMap">> & { signers?: ReefSigner[] }) => void;
}

const emptyRuntimeState: ReefRuntimeState = {
  signers: [],
  signerMap: {},
  extensions: [],
  network: undefined,
  provider: undefined,
  streams: undefined,
  selectedSignerId: undefined,
  selectedExtensionId: undefined,
};

const { store, useStore } = createPersistedStore<WalletStoreState, Partial<WalletStoreState>>(
  (set, get) => ({
    accounts: [],
    importedTokens: [],
    hideZeroBalances: false,
    lastSyncedAt: undefined,
    connectionStatus: "idle",
    connectionError: undefined,
    runtime: emptyRuntimeState,
    setAccounts: (accounts) => {
      const prev = get();
      set({
        accounts,
        selectedAccountId: prev.selectedAccountId ?? accounts[0]?.id,
      });
    },
    selectAccount: (accountId) => {
      const prev = get();
      if (prev.selectedAccountId !== accountId) {
        const reefState = (ReefUtil as any)?.reefState;
        try {
          reefState?.setSelectedAddress?.(accountId);
        } catch (error) {
          console.warn("[wallet] Failed to notify Reef state of selection", error);
        }
      }

      set({
        selectedAccountId: accountId,
        runtime: {
          ...prev.runtime,
          selectedSignerId: accountId,
        },
      });
    },
    addImportedToken: (token) => {
      const prev = get();
      if (prev.importedTokens.some((existing) => existing.id === token.id)) {
        return;
      }
      const normalized = {
        ...token,
        balance: token.balance ?? "0",
        imported: true,
      } as WalletToken;
      set({ importedTokens: [...prev.importedTokens, normalized] });
    },
    removeImportedToken: (tokenId) => {
      const prev = get();
      set({
        importedTokens: prev.importedTokens.filter((token) => token.id !== tokenId),
      });
    },
    setHideZeroBalances: (hideZeroBalances) => set({ hideZeroBalances }),
    markSynced: () => set({ lastSyncedAt: new Date().toISOString() }),
    setConnectionState: (status, error) =>
      set({
        connectionStatus: status,
        connectionError: error,
      }),
    setReefContext: (context) => {
      const prev = get();
      const signers = context.signers ?? prev.runtime.signers;
      const signerMap = context.signers
        ? context.signers.reduce<Record<string, ReefSigner>>((acc, signer) => {
            acc[signer.address] = signer;
            return acc;
          }, {})
        : prev.runtime.signerMap;

      set({
        runtime: {
          ...prev.runtime,
          ...context,
          signers,
          signerMap,
          extensions: context.extensions ?? prev.runtime.extensions,
          streams: context.streams ?? prev.runtime.streams,
          network: context.network ?? prev.runtime.network,
          provider: context.provider ?? prev.runtime.provider,
          selectedSignerId: context.selectedSignerId ?? prev.runtime.selectedSignerId,
          selectedExtensionId: context.selectedExtensionId ?? prev.runtime.selectedExtensionId,
        },
      });
    },
  }),
  {
    name: "wallet",
    namespace: "ra1o",
    version: 1,
    partialize: (state) => ({
      accounts: state.accounts,
      selectedAccountId: state.selectedAccountId,
      importedTokens: state.importedTokens,
      hideZeroBalances: state.hideZeroBalances,
      lastSyncedAt: state.lastSyncedAt,
      connectionStatus: state.connectionStatus,
      connectionError: state.connectionError,
    }),
  },
);

export const walletStore = store;

export const useWalletStore = useStore;
