'use client';

import { useEffect } from "react";
import { hooks as reefHooks } from "@reef-chain/react-lib";
import { useWalletStore } from "@ra1o/sdk";
import type { WalletAccount } from "@ra1o/types";

const { useInitReefState } = reefHooks;

const mapSignerToAccount = (signer: any): WalletAccount => ({
  id: signer.address,
  name: signer.name,
  address: signer.address,
  evmAddress: signer.evmAddress,
  type: signer.isEvmClaimed ? "hybrid" : "substrate",
  source: signer.source,
  lastUpdatedAt: new Date(),
  balances: [],
});

export default function ReefStateBridge() {
  const { signers, selectedReefSigner, loading, error, provider, network, reefState, extensions } = useInitReefState(
    "Reef All-in-One",
    {},
  );
  const setAccounts = useWalletStore((state) => state.setAccounts);
  const selectAccount = useWalletStore((state) => state.selectAccount);
  const setConnectionState = useWalletStore((state) => state.setConnectionState);
  const setReefContext = useWalletStore((state) => state.setReefContext);

  useEffect(() => {
    if (loading) {
      setConnectionState("loading");
    } else if (error) {
      setConnectionState("error", error.message ?? "Unable to connect to Reef Wallet");
    } else {
      setConnectionState("ready");
    }
  }, [loading, error, setConnectionState]);

  useEffect(() => {
    if (!signers) return;
    const mapped = signers.map(mapSignerToAccount);
    setAccounts(mapped);
    if (selectedReefSigner) {
      selectAccount(selectedReefSigner.address);
    }
  }, [signers, selectedReefSigner, setAccounts, selectAccount]);

  useEffect(() => {
    const normalizedSigners = (signers ?? []) as any[];
    setReefContext({
      signers: normalizedSigners as any,
      network,
      provider,
      extensions: extensions ?? [],
      streams: reefState
        ? {
            selectedTokenBalances$: reefState.selectedTokenBalances$,
            selectedTokenPrices$: reefState.selectedTokenPrices$,
            selectedTransactionHistory$: reefState.selectedTransactionHistory$,
          }
        : undefined,
      selectedSignerId: selectedReefSigner?.address,
      selectedExtensionId: selectedReefSigner?.source,
    });
  }, [signers, network, provider, reefState, extensions, selectedReefSigner, setReefContext]);

  return null;
}
