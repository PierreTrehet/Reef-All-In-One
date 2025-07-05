// src/components/ReefConnectButton.tsx
'use client';
import dynamic from 'next/dynamic';

const ReefConnectButton = dynamic(async () => {
  const { Components } = await import('@reef-chain/react-lib');
  return Components.WalletConnectButton;
}, { ssr: false, loading: () => <>Loading wallet…</> });

export default ReefConnectButton;
