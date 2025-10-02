'use client';

import type { ComponentType } from "react";
import { useMemo, useState } from "react";
import { Components } from "@reef-chain/react-lib";
import { Button, Card, CardContent, CardHeader, CardTitle, useToast } from "@ra1o/ui";
import type { WalletAccount } from "@ra1o/types";
import { useWalletAccounts, useWalletStore, useSelectedAccount, shortenAddress } from "@ra1o/sdk";

const { AccountSelector: ReefAccountSelector } = Components;
const UnsafeReefAccountSelector = ReefAccountSelector as unknown as ComponentType<any>;

interface AccountButtonProps {
  account: WalletAccount;
  isActive: boolean;
  onSelect: (account: WalletAccount) => void;
}

const AccountButton = ({ account, isActive, onSelect }: AccountButtonProps) => (
  <Button
    variant={isActive ? "primary" : "outline"}
    size="md"
    className="w-full justify-between"
    onClick={() => onSelect(account)}
  >
    <span className="flex flex-col items-start">
      <span className="text-sm font-semibold">{account.name ?? shortenAddress(account.address)}</span>
      <span className="text-xs text-muted-foreground">{shortenAddress(account.address)}</span>
    </span>
    <span className="text-xs text-muted-foreground">{account.type.toUpperCase()}</span>
  </Button>
);

export const AccountSwitcher = () => {
  const { publish } = useToast();
  const { data: accounts = [], isLoading } = useWalletAccounts();
  const selected = useSelectedAccount();
  const selectAccount = useWalletStore((state) => state.selectAccount);
  const runtime = useWalletStore((state) => state.runtime);
  const [isSelectorOpen, setSelectorOpen] = useState(false);

  const handleSelect = (account: WalletAccount) => {
    selectAccount(account.id);
    publish({
      title: account.name ? `${account.name} selected` : "Account selected",
      description: shortenAddress(account.address),
      variant: "success",
    });
  };

  const handleModalSelect = (_index: number, signer: typeof runtime.signers[number]) => {
    const account = accounts.find((entry) => entry.id === signer.address);
    if (account) {
      handleSelect(account);
    } else {
      selectAccount(signer.address);
    }
    setSelectorOpen(false);
  };

  const extensionOptions = useMemo(() =>
      runtime.extensions.map((extension: any) => ({
        name: extension.name,
        displayName: extension.name,
        link: "",
        selected: extension.name === runtime.selectedExtensionId,
        installed: true,
        isSnap: extension.name?.toLowerCase?.().includes("snap") ?? false,
      })),
    [runtime.extensions, runtime.selectedExtensionId],
  );

  const selectedSigner = runtime.signerMap[selected?.id ?? ""];
  const selectedNetwork = runtime.network?.name === "testnet" ? "testnet" : "mainnet";

  return (
    <Card className="border-border/60 bg-surface/70">
      <CardHeader className="flex items-center justify-between">
        <CardTitle className="text-base">Accounts</CardTitle>
        <Button variant="outline" size="sm" onClick={() => setSelectorOpen(true)}>
          Accounts
        </Button>
      </CardHeader>
      <CardContent className="space-y-3">
        {isLoading && accounts.length === 0 ? (
          <p className="text-sm text-muted-foreground">Looking for Reef accounts…</p>
        ) : accounts.length === 0 ? (
          <div className="space-y-3 text-sm text-muted-foreground">
            <p>No accounts detected. Install the Reef browser extension and authorise RA1O.</p>
          </div>
        ) : (
          accounts.map((account) => (
            <AccountButton
              key={account.id}
              account={account}
              isActive={account.id === selected?.id}
              onSelect={handleSelect}
            />
          ))
        )}
      </CardContent>

      {runtime.signers.length > 0 && (
        <UnsafeReefAccountSelector
          accounts={runtime.signers}
          selectedSigner={selectedSigner}
          selectAccount={handleModalSelect}
          availableExtensions={extensionOptions}
          selExtName={runtime.selectedExtensionId}
          availableNetworks={["mainnet", "testnet"]}
          selectedNetwork={selectedNetwork}
          showSnapOptions={false}
          open={isSelectorOpen}
          setOpen={setSelectorOpen}
        />
      )}
    </Card>
  );
};
