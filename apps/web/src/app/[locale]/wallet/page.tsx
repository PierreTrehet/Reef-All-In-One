'use client';

export const dynamic = 'force-dynamic';

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { Button, Card, CardContent, CardHeader, CardTitle } from "@ra1o/ui";
import { AccountSwitcher } from "../../../components/wallet/account-switcher";
import { TokenList } from "../../../components/wallet/token-list";
import { AllowanceList } from "../../../components/wallet/allowance-list";
import { HistoryList } from "../../../components/wallet/history-list";
import { SendReceiveDialog } from "../../../components/wallet/send-receive-dialog";
import { HistoryDialog } from "../../../components/wallet/history-dialog";
import { useSelectedAccount, useWalletAccounts } from "@ra1o/sdk";

export default function WalletPage() {
  const t = useTranslations("navigation");
  const { data: accounts } = useWalletAccounts();
  const account = useSelectedAccount();
  const [isSendReceiveOpen, setSendReceiveOpen] = useState(false);
  const [isHistoryOpen, setHistoryOpen] = useState(false);

  useEffect(() => {
    document.title = `${t("wallet")}${account?.name ? ` · ${account.name}` : ""}`;
  }, [account?.name, t]);

  return (
    <>
      <div className="space-y-6">
      <Card className="border-border/60 bg-reef-radiance text-foreground">
        <CardHeader className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div>
            <CardTitle className="text-2xl font-semibold">{t("wallet")}</CardTitle>
            <p className="text-sm text-muted-foreground">
              {account ? account.name ?? account.address : "Connect your Reef extension to get started."}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="primary" size="md" onClick={() => setSendReceiveOpen(true)}>
              Send / Receive
            </Button>
            <Button variant="ghost" size="md" onClick={() => setHistoryOpen(true)}>
              History
            </Button>
          </div>
        </CardHeader>
      </Card>

      <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
        <div className="space-y-6">
          <AccountSwitcher />
          <Card className="border-border/60 bg-surface/70">
            <CardHeader>
              <CardTitle className="text-base">Summary</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm text-muted-foreground">
              <p>Total accounts: {accounts?.length ?? 0}</p>
              <p>Selected: {account?.name ?? account?.address ?? "None"}</p>
              <p>Last sync: {(() => {
                if (!account?.lastUpdatedAt) return "—";
                const value = account.lastUpdatedAt instanceof Date ? account.lastUpdatedAt : new Date(account.lastUpdatedAt);
                return Number.isNaN(value.getTime()) ? "—" : value.toLocaleString();
              })()}</p>
            </CardContent>
          </Card>
          <AllowanceList />
        </div>
        <div className="space-y-6">
          <TokenList />
          <HistoryList />
        </div>
      </div>
      </div>
      <SendReceiveDialog open={isSendReceiveOpen} onOpenChange={setSendReceiveOpen} />
      <HistoryDialog open={isHistoryOpen} onOpenChange={setHistoryOpen} />
    </>
  );
}
