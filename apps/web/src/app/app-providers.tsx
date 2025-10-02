'use client';

import * as React from "react";
import dynamic from "next/dynamic";
import { QueryProvider } from "@ra1o/sdk";
import { ThemeProvider } from "../components/theme-provider";
import { ToastProvider, Toaster } from "@ra1o/ui";

const ReefStateBridge = dynamic(() => import("../components/wallet/reef-state-bridge"), {
  ssr: false,
});

export const AppProviders = ({ children }: { children: React.ReactNode }) => (
  <QueryProvider>
    <ThemeProvider>
      <ToastProvider>
        <ReefStateBridge />
        {children}
        <Toaster />
      </ToastProvider>
    </ThemeProvider>
  </QueryProvider>
);
