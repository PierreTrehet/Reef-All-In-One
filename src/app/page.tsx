'use client';

import { useEffect, useState } from 'react';
import Uik from '@reef-chain/ui-kit';
import { extension } from '@reef-chain/util-lib';

type Account = {
  name?: string;
  address: string;
  evmAddress?: string;
  source?: string;
  isEvmClaimed?: boolean;
};

export default function Home() {
  const [isOpen, setOpen] = useState(false);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [selected, setSelected] = useState<Account | undefined>(undefined);

  useEffect(() => {
    async function loadAccounts() {
      try {
        await extension.web3Enable('PredictMarket');
        const accs = await extension.web3Accounts();
        const mapped = accs.map((a) => ({
          name: a.meta.name,
          address: a.address,
          source: a.meta.source,
        }));
        setAccounts(mapped);
        setSelected(mapped[0]);
      } catch (e) {
        console.error(e);
      }
    }
    loadAccounts();
  }, []);

  const selectAccount = (account: Account) => {
    setSelected(account);
    setOpen(false);
  };

  return (
    <main className="relative flex min-h-screen items-center justify-center bg-background">
      <div className="absolute right-4 top-4">
        <Uik.Button size="large" text={selected?.name || 'Select Account'} fill onClick={() => setOpen(true)} />
        <Uik.AccountSelector
          isOpen={isOpen}
          accounts={accounts}
          selectedAccount={selected}
          onClose={() => setOpen(false)}
          onSelect={selectAccount}
        />
      </div>
    </main>
  );
}
