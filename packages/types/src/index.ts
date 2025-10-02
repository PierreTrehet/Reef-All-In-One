import { z } from "zod";

export const chainIdSchema = z.string().min(1);
export type ChainId = z.infer<typeof chainIdSchema>;

export const addressSchema = z.string().min(1);
export type Address = z.infer<typeof addressSchema>;

export const tokenSchema = z.object({
  id: z.string().min(1),
  symbol: z.string().min(1),
  name: z.string().min(1),
  decimals: z.number().int().min(0).max(30),
  chainId: chainIdSchema,
  address: addressSchema.optional(),
  iconUrl: z.string().url().optional(),
  coingeckoId: z.string().min(1).optional(),
  tags: z.array(z.string().min(1)).default([]),
  isNative: z.boolean().default(false),
  verified: z.boolean().default(false),
});
export type Token = z.infer<typeof tokenSchema>;

export const tokenAmountSchema = z.object({
  token: tokenSchema,
  total: z.string().min(1),
  available: z.string().min(1),
  reserved: z.string().min(1).default("0"),
  usdValue: z.number().nonnegative().optional(),
});
export type TokenAmount = z.infer<typeof tokenAmountSchema>;

export const walletTypeSchema = z.enum(["substrate", "evm", "hybrid"]);
export type WalletType = z.infer<typeof walletTypeSchema>;

export const walletAccountSchema = z.object({
  id: z.string().min(1),
  name: z.string().optional(),
  address: addressSchema,
  evmAddress: addressSchema.optional(),
  type: walletTypeSchema,
  source: z.string().min(1).optional(),
  lastUpdatedAt: z.coerce.date().optional(),
  balances: z.array(tokenAmountSchema).default([]),
});
export type WalletAccount = z.infer<typeof walletAccountSchema>;

export const txStatusSchema = z.enum(["pending", "inBlock", "finalized", "failed", "dropped"]);
export type TxStatus = z.infer<typeof txStatusSchema>;

export const transactionSchema = z.object({
  id: z.string().min(1),
  hash: z.string().min(1),
  extrinsicIndex: z.string().optional(),
  chainId: chainIdSchema,
  from: addressSchema,
  to: addressSchema.optional(),
  type: z.enum(["transfer", "swap", "stake", "unstake", "bridge", "contract", "other"]).default("other"),
  status: txStatusSchema,
  amount: z.string().optional(),
  fee: z.string().optional(),
  createdAt: z.coerce.date(),
  finalizedAt: z.coerce.date().optional(),
  memo: z.string().optional(),
});
export type Transaction = z.infer<typeof transactionSchema>;

export const swapLegSchema = z.object({
  poolId: z.string().min(1),
  tokenIn: tokenSchema,
  tokenOut: tokenSchema,
  amountIn: z.string().min(1),
  amountOut: z.string().min(1),
});
export type SwapLeg = z.infer<typeof swapLegSchema>;

export const swapQuoteSchema = z.object({
  route: z.array(swapLegSchema).min(1),
  amountIn: z.string().min(1),
  amountOut: z.string().min(1),
  priceImpactBps: z.number().min(0),
  estimatedFee: z.string().min(1),
  slippageBps: z.number().min(0),
  expiresAt: z.coerce.date(),
});
export type SwapQuote = z.infer<typeof swapQuoteSchema>;

export const stakingValidatorSchema = z.object({
  id: z.string().min(1),
  address: addressSchema,
  name: z.string().optional(),
  commission: z.number().min(0).max(100),
  totalStake: z.string().min(1),
  expectedApr: z.number().min(0),
  nominatorsCount: z.number().int().min(0),
  active: z.boolean().default(true),
});
export type StakingValidator = z.infer<typeof stakingValidatorSchema>;

export const stakingPositionSchema = z.object({
  validatorId: z.string().min(1),
  stakedAmount: z.string().min(1),
  pendingRewards: z.string().min(1),
  unlocking: z.array(
    z.object({
      amount: z.string().min(1),
      unlocksAt: z.coerce.date(),
    }),
  ),
});
export type StakingPosition = z.infer<typeof stakingPositionSchema>;

export const bridgeDirectionSchema = z.enum(["reef-to-evm", "evm-to-reef"]);
export type BridgeDirection = z.infer<typeof bridgeDirectionSchema>;

export const bridgeQuoteSchema = z.object({
  id: z.string().min(1),
  sourceChainId: chainIdSchema,
  targetChainId: chainIdSchema,
  direction: bridgeDirectionSchema,
  sourceToken: tokenSchema,
  targetToken: tokenSchema,
  amount: z.string().min(1),
  fee: z.string().min(1),
  estimatedArrival: z.coerce.date(),
  minDeliveryConfirmations: z.number().int().min(0),
});
export type BridgeQuote = z.infer<typeof bridgeQuoteSchema>;

export const appCategorySchema = z.enum([
  "wallet",
  "defi",
  "nft",
  "gaming",
  "social",
  "infrastructure",
  "tooling",
  "other",
]);
export type AppCategory = z.infer<typeof appCategorySchema>;

export const appListingSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  slug: z.string().min(1),
  description: z.string().min(1),
  category: appCategorySchema,
  website: z.string().url().optional(),
  tags: z.array(z.string().min(1)).default([]),
  rating: z.number().min(0).max(5).default(0),
  version: z.string().optional(),
  verified: z.boolean().default(false),
  lastUpdatedAt: z.coerce.date().optional(),
});
export type AppListing = z.infer<typeof appListingSchema>;

export const analyticsMetricSchema = z.object({
  id: z.string().min(1),
  label: z.string().min(1),
  value: z.number(),
  unit: z.enum(["usd", "percentage", "count", "volume", "latency", "ratio", "other"]).default("other"),
  change24h: z.number().optional(),
  period: z.enum(["24h", "7d", "30d", "90d", "1y", "all"]).default("24h"),
});
export type AnalyticsMetric = z.infer<typeof analyticsMetricSchema>;

export const analyticsSnapshotSchema = z.object({
  generatedAt: z.coerce.date(),
  metrics: z.array(analyticsMetricSchema),
});
export type AnalyticsSnapshot = z.infer<typeof analyticsSnapshotSchema>;

export const explorerEntitySchema = z.object({
  id: z.string().min(1),
  kind: z.enum(["address", "token", "transaction", "block"]),
  label: z.string().min(1),
  link: z.string().url(),
  tags: z.array(z.string()).default([]),
});
export type ExplorerEntity = z.infer<typeof explorerEntitySchema>;

export const socialProfileSchema = z.object({
  id: z.string().min(1),
  address: addressSchema,
  handle: z.string().min(3),
  displayName: z.string().min(1).optional(),
  avatarUrl: z.string().url().optional(),
  bio: z.string().max(280).optional(),
  followers: z.number().int().min(0).default(0),
  following: z.number().int().min(0).default(0),
  reputationScore: z.number().min(0).default(0),
  badges: z.array(z.string()).default([]),
});
export type SocialProfile = z.infer<typeof socialProfileSchema>;

export const socialPostSchema = z.object({
  id: z.string().min(1),
  authorId: z.string().min(1),
  content: z.string().min(1).max(1000),
  createdAt: z.coerce.date(),
  updatedAt: z.coerce.date().optional(),
  attachments: z.array(z.string().url()).default([]),
  reactions: z.array(
    z.object({
      type: z.enum(["like", "tip", "repost", "comment"]),
      count: z.number().int().min(0),
    }),
  ),
});
export type SocialPost = z.infer<typeof socialPostSchema>;


export const socialNotificationSchema = z.object({
  id: z.string().min(1),
  profileId: z.string().min(1),
  kind: z.enum(["follow", "mention", "reply", "tip", "badge"]),
  createdAt: z.coerce.date(),
  payload: z.record(z.any()),
  read: z.boolean().default(false),
});
export type SocialNotification = z.infer<typeof socialNotificationSchema>;

export const walletProviderSchema = z.object({
  id: z.string().min(1),
  label: z.string().min(1),
  icon: z.string().url().optional(),
  type: z.enum(["extension", "hardware", "watch"]),
  installed: z.boolean().default(false),
  canEvm: z.boolean().default(false),
  canSubstrate: z.boolean().default(true),
});
export type WalletProvider = z.infer<typeof walletProviderSchema>;

export const walletTokenSchema = tokenSchema.extend({
  balance: z.string().min(1).default("0"),
  fiatValue: z.number().optional(),
  priceChange24h: z.number().optional(),
  imported: z.boolean().default(false),
});
export type WalletToken = z.infer<typeof walletTokenSchema>;

export const allowanceSchema = z.object({
  id: z.string().min(1),
  owner: addressSchema,
  spender: addressSchema,
  token: tokenSchema,
  amount: z.string().min(1),
  updatedAt: z.coerce.date(),
  expiresAt: z.coerce.date().optional(),
});
export type Allowance = z.infer<typeof allowanceSchema>;

export const walletPortfolioSchema = z.object({
  account: walletAccountSchema,
  tokens: z.array(tokenAmountSchema),
  allowances: z.array(allowanceSchema).default([]),
  history: z.array(transactionSchema).default([]),
});
export type WalletPortfolio = z.infer<typeof walletPortfolioSchema>;

export const transactionDraftSchema = z.object({
  from: addressSchema,
  to: addressSchema,
  token: tokenSchema,
  amount: z.string().min(1),
  memo: z.string().max(120).optional(),
  chainId: chainIdSchema,
});
export type TransactionDraft = z.infer<typeof transactionDraftSchema>;

export const walletSettingsSchema = z.object({
  hideZeroBalances: z.boolean().default(false),
  preferredProviderId: z.string().optional(),
  autoImportTokens: z.boolean().default(true),
});
export type WalletSettings = z.infer<typeof walletSettingsSchema>;

export const watchOnlyAccountSchema = walletAccountSchema.extend({
  watchOnly: z.literal(true),
  addedAt: z.coerce.date(),
});
export type WatchOnlyAccount = z.infer<typeof watchOnlyAccountSchema>;

export const walletStateSchema = z.object({
  accounts: z.array(walletAccountSchema),
  selectedAccountId: z.string().optional(),
  customTokens: z.array(tokenSchema),
  watchOnly: z.array(watchOnlyAccountSchema).default([]),
  settings: walletSettingsSchema,
});
export type WalletState = z.infer<typeof walletStateSchema>;

export const walletTransferPreviewSchema = z.object({
  amount: z.string().min(1),
  fee: z.string().min(1),
  total: z.string().min(1),
  token: tokenSchema,
  chainId: chainIdSchema,
});
export type WalletTransferPreview = z.infer<typeof walletTransferPreviewSchema>;

export const walletReceiveInfoSchema = z.object({
  ss58Address: addressSchema,
  evmAddress: addressSchema.optional(),
  qrCode: z.string().min(1),
});
export type WalletReceiveInfo = z.infer<typeof walletReceiveInfoSchema>;

export const walletActionResultSchema = z.object({
  hash: z.string().min(1),
  explorerUrl: z.string().url().optional(),
  finalizedAt: z.coerce.date().optional(),
});
export type WalletActionResult = z.infer<typeof walletActionResultSchema>;

export const walletHistoryFiltersSchema = z.object({
  types: z.array(z.enum(["transfer", "swap", "stake", "bridge", "contract", "other"])).default([]),
  fromDate: z.coerce.date().optional(),
  toDate: z.coerce.date().optional(),
});
export type WalletHistoryFilters = z.infer<typeof walletHistoryFiltersSchema>;

export const walletTokenAllowlistEntrySchema = z.object({
  id: z.string().min(1),
  token: tokenSchema,
  featured: z.boolean().default(false),
});
export type WalletTokenAllowlistEntry = z.infer<typeof walletTokenAllowlistEntrySchema>;

export const walletQueryConfigSchema = z.object({
  refetchInterval: z.number().min(5_000).max(120_000).default(15_000),
  staleTime: z.number().min(1_000).max(120_000).default(10_000),
});
export type WalletQueryConfig = z.infer<typeof walletQueryConfigSchema>;

export const swapAllowanceRequirementSchema = z.object({
  spender: addressSchema,
  token: tokenSchema,
  amountNeeded: z.string().min(1),
});
export type SwapAllowanceRequirement = z.infer<typeof swapAllowanceRequirementSchema>;

export const typesRegistry = {
  chainIdSchema,
  addressSchema,
  tokenSchema,
  tokenAmountSchema,
  walletAccountSchema,
  transactionSchema,
  swapLegSchema,
  swapQuoteSchema,
  stakingValidatorSchema,
  stakingPositionSchema,
  bridgeQuoteSchema,
  appListingSchema,
  analyticsMetricSchema,
  analyticsSnapshotSchema,
  explorerEntitySchema,
  socialProfileSchema,
  socialPostSchema,
  socialNotificationSchema,
  walletProviderSchema,
  walletTokenSchema,
  allowanceSchema,
  walletPortfolioSchema,
  transactionDraftSchema,
  walletSettingsSchema,
  watchOnlyAccountSchema,
  walletStateSchema,
  walletTransferPreviewSchema,
  walletReceiveInfoSchema,
  walletActionResultSchema,
  walletHistoryFiltersSchema,
  walletTokenAllowlistEntrySchema,
  walletQueryConfigSchema,
  swapAllowanceRequirementSchema,
};

export type TypesRegistry = typeof typesRegistry;
