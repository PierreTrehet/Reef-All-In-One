'use client';

import type { ComponentType } from 'react';
import dynamic from 'next/dynamic';

const ReefConnectButton = dynamic(async () => {
  const { Components } = await import('@reef-chain/react-lib');
  const registry = Components as unknown as Record<string, ComponentType | undefined>;
  const component = registry.WalletConnectButton ?? registry.ConnectButton;
  if (!component) {
    return () => null;
  }
  return component;
}, { ssr: false, loading: () => <>Loading wallet…</> });

export default ReefConnectButton;
