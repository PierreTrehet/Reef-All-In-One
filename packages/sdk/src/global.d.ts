declare module "@reef-chain/util-lib" {
  export const extension: {
    web3Enable: (appName: string) => Promise<unknown[]>;
    web3Accounts: () => Promise<
      Array<{
        address: string;
        meta?: { name?: string; source?: string };
        type?: string;
      }>
    >;
  };
}
