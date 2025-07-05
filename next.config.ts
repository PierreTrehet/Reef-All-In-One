// next.config.ts  – racine du projet
import withTM from 'next-transpile-modules';

const withTranspile = withTM(
  [
    '@reef-chain/ui-kit',
    '@reef-chain/react-lib',
    '@reef-chain/evm-provider',
    '@reef-chain/util-lib',
  ],
  {
    // ⬅️ indispensable pour laisser passer les fichiers .css
    transpileCss: true,
  },
);

export default withTranspile({
  reactStrictMode: true,
});
