'use client';

import { useEffect, useMemo } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button, Card, CardContent, CardHeader, CardTitle, Input, useToast } from "@ra1o/ui";
import type { WalletToken } from "@ra1o/types";
import { useSelectedAccount, useSendTransfer, useWalletStore, useWalletTokens } from "@ra1o/sdk";
import { useForm } from "react-hook-form";
import { z } from "zod";

const formSchema = z.object({
  recipient: z.string().min(1, "Recipient address is required"),
  tokenId: z.string().min(1, "Select a token"),
  amount: z.string().min(1, "Enter an amount"),
  memo: z.string().max(120).optional(),
});

export type SendFormValues = z.infer<typeof formSchema>;

interface SendFormProps {
  onSuccess?: () => void;
}

export const SendForm = ({ onSuccess }: SendFormProps = {}) => {
  const account = useSelectedAccount();
  const { tokens } = useWalletTokens(account);
  const hideZeroBalances = useWalletStore((state) => state.hideZeroBalances);
  const { publish } = useToast();
  const mutation = useSendTransfer();

  const selectableTokens = useMemo(() => {
    return hideZeroBalances ? tokens : tokens;
  }, [hideZeroBalances, tokens]);

  const form = useForm<SendFormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      recipient: "",
      tokenId: selectableTokens[0]?.id ?? "",
      amount: "",
      memo: "",
    },
  });

  useEffect(() => {
    const current = form.getValues("tokenId");
    if (!current && selectableTokens[0]?.id) {
      form.setValue("tokenId", selectableTokens[0].id, { shouldDirty: false });
    }
  }, [form, selectableTokens]);

  const onSubmit = form.handleSubmit(async (values) => {
    if (!account) {
      publish({ title: "Connect a wallet first", variant: "warning" });
      return;
    }
    const token = selectableTokens.find((item) => item.id === values.tokenId);
    if (!token) {
      publish({ title: "Unknown token", variant: "danger" });
      return;
    }

    try {
      const result = await mutation.mutateAsync({
        account,
        recipient: values.recipient,
        token,
        amount: values.amount,
        memo: values.memo,
      });
      publish({
        title: "Transfer submitted",
        description: result.hash,
        variant: "success",
      });
      form.reset({ recipient: "", tokenId: token.id, amount: "", memo: "" });
      onSuccess?.();
    } catch (error) {
      publish({
        title: "Unable to send",
        description: error instanceof Error ? error.message : String(error),
        variant: "danger",
      });
    }
  });

  return (
    <Card className="border-border/60 bg-surface/70">
      <CardHeader>
        <CardTitle className="text-base">Send tokens</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={onSubmit} className="space-y-4">
          <div className="space-y-2">
            <label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Recipient address
            </label>
            <Input placeholder="0x…" {...form.register("recipient")} />
            {form.formState.errors.recipient && (
              <p className="text-xs text-danger">{form.formState.errors.recipient.message}</p>
            )}
          </div>

          <div className="space-y-2">
            <label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Token
            </label>
            <select
              className="h-11 w-full rounded-lg border border-input bg-surface/90 px-3 text-sm text-foreground"
              {...form.register("tokenId")}
            >
              <option value="" disabled>
                Select a token
              </option>
              {selectableTokens.map((token) => (
                <option key={token.id} value={token.id}>
                  {token.symbol} · balance {token.balance}
                </option>
              ))}
            </select>
            {form.formState.errors.tokenId && (
              <p className="text-xs text-danger">{form.formState.errors.tokenId.message}</p>
            )}
          </div>

          <div className="space-y-2">
            <label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Amount
            </label>
            <Input type="number" step="any" placeholder="0.00" {...form.register("amount")} />
            {form.formState.errors.amount && (
              <p className="text-xs text-danger">{form.formState.errors.amount.message}</p>
            )}
          </div>

          <div className="space-y-2">
            <label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Memo (optional)
            </label>
            <Input placeholder="Add a short note" {...form.register("memo")} />
            {form.formState.errors.memo && (
              <p className="text-xs text-danger">{form.formState.errors.memo.message}</p>
            )}
          </div>

          <Button type="submit" variant="primary" size="lg" disabled={mutation.isPending} className="w-full">
            {mutation.isPending ? "Sending…" : "Send"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
};
