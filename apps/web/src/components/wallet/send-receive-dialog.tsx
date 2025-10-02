'use client';

import { useEffect, useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger, Button } from "@ra1o/ui";
import { SendForm } from "./send-form";
import { ReceiveCard } from "./receive-card";

interface SendReceiveDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export const SendReceiveDialog = ({ open, onOpenChange }: SendReceiveDialogProps) => {
  const [tab, setTab] = useState<string>("send");

  useEffect(() => {
    if (open) {
      setTab("send");
      const originalOverflow = document.body.style.overflow;
      document.body.style.overflow = "hidden";
      return () => {
        document.body.style.overflow = originalOverflow;
      };
    }
  }, [open]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div
        className="absolute inset-0 bg-background/60 backdrop-blur-sm"
        onClick={() => onOpenChange(false)}
      />
      <div className="relative z-10 w-full max-w-3xl rounded-3xl border border-border/70 bg-surface/95 p-6 shadow-glow">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Wallet actions</p>
            <h2 className="text-2xl font-semibold text-foreground">Send or receive assets</h2>
          </div>
          <Button variant="ghost" size="sm" onClick={() => onOpenChange(false)}>
            Close
          </Button>
        </div>
        <div className="mt-6">
          <Tabs value={tab} onValueChange={setTab}>
            <TabsList>
              <TabsTrigger value="send">Send</TabsTrigger>
              <TabsTrigger value="receive">Receive</TabsTrigger>
            </TabsList>
            <TabsContent value="send" className="mt-6 max-h-[70vh] overflow-y-auto pr-1">
              <SendForm onSuccess={() => onOpenChange(false)} />
            </TabsContent>
            <TabsContent value="receive" className="mt-6 max-h-[70vh] overflow-y-auto pr-1">
              <ReceiveCard />
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </div>
  );
};
