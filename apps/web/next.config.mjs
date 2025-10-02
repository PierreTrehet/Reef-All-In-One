import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

const nextConfig = {
  reactStrictMode: true,
  transpilePackages: [
    "@ra1o/ui",
    "@ra1o/sdk",
    "@ra1o/types"
  ],
};

export default withNextIntl(nextConfig);
