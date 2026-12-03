import bs58 from 'bs58';
import { z } from 'zod';

export const decodeBase58 = bs58.decode;
function base58Bytes(bytes: number) {
  return z
    .string()
    .min(bytes)
    .max(Math.ceil(bytes * 1.37))
    .refine((value) => {
      try {
        return bs58.decode(value).length === bytes;
      } catch {
        return false;
      }
    }, 'Invalid base58 encoding or length');
}
export const address = base58Bytes(32);
export const signature = base58Bytes(64);
export const transactionType = z.enum([
  'SOL_TRANSFER',
  'TOKEN_TRANSFER',
  'TOKEN_SWAP',
  'STABLECOIN_TRANSFER',
  'NFT_ACTIVITY',
  'FAILED_TRANSACTION',
  'OTHER',
]);
const decimalAmount = z.string().regex(/^\d+(?:\.\d+)?$/);
export const movement = z.object({
  asset: z.enum(['native', 'spl']),
  tokenMint: address,
  tokenSymbol: z.string().nullable(),
  icon: z.string().nullable(),
  rawAmount: z.string().regex(/^\d+$/),
  decimals: z.int().min(0).max(255),
  amount: decimalAmount,
  usdValue: z.number().nonnegative().nullable(),
  sender: address.nullable(),
  receiver: address.nullable(),
  sourceAccount: address,
  destinationAccount: address,
});
export const transaction = z.object({
  signature,
  slot: z.int().nonnegative(),
  timestamp: z.int().nullable(),
  type: transactionType,
  status: z.enum(['success', 'failed']),
  confirmationStatus: z.enum(['confirmed', 'finalized', 'processed', 'unknown']),
  tokenMint: address.nullable(),
  tokenSymbol: z.string().nullable(),
  rawAmount: z.string().nullable(),
  decimals: z.int().nullable(),
  amount: decimalAmount.nullable(),
  usdValue: z.number().nonnegative().nullable(),
  sender: address.nullable(),
  receiver: address.nullable(),
  feeLamports: z.int().nonnegative(),
  isWhale: z.boolean(),
  explorerUrl: z.url(),
  movements: z.array(movement),
});
export type Movement = z.infer<typeof movement>;
export type Transaction = z.infer<typeof transaction>;
export const connection = z.object({
  state: z.enum(['connecting', 'live', 'reconnecting', 'disconnected', 'stale']),
  sampled: z.literal(true),
  lastSlotAt: z.number().nullable(),
  lastTransactionAt: z.number().nullable(),
});
export const network = z.object({
  tps: z.number().nullable(),
  nonVoteTps: z.number().nullable(),
  estimatedSlotTimeMs: z.number().nullable(),
  latestSlot: z.number().nullable(),
  clusterTransactionCount: z.string().nullable(),
  observedTransactionCount: z.number(),
  rpcStatus: z.enum(['unknown', 'available', 'unavailable', 'degraded']),
  updatedAt: z.number().nullable(),
});
export const networkHealth = z.object({
  status: z.enum(['unknown', 'healthy', 'degraded', 'unavailable']),
  rpcStatus: network.shape.rpcStatus,
  rpcLatencyMs: z.number().nullable(),
  websocketConnected: z.boolean(),
  lastSlotAgeMs: z.number().nullable(),
  observedSuccessRate: z.number().nullable(),
  currentValidators: z.number().nullable(),
  validatorUpdatedAt: z.number().nullable(),
  updatedAt: z.number().nullable(),
});
export const coverage = z.object({
  range: z.enum(['1H', '24H', '7D']),
  sampled: z.literal(true),
  supported: z.boolean(),
  from: z.number(),
  to: z.number(),
  firstEventAt: z.number().nullable(),
  lastEventAt: z.number().nullable(),
  retentionTruncated: z.boolean(),
  bucketMs: z.number(),
});
const counts = z.object({
  count: z.number(),
  successful: z.number(),
  failed: z.number(),
  solVolume: z.string(),
  usdVolume: z.number().nullable(),
  pricedTransfers: z.number(),
  unpricedTransfers: z.number(),
});
export const volume = counts.extend({
  coverage,
  buckets: z.array(counts.extend({ start: z.number() })),
});
export const tokenFlow = z.object({
  coverage,
  tokens: z.array(
    z.object({
      tokenMint: address,
      tokenSymbol: z.string().nullable(),
      transferCount: z.number(),
      nativeVolume: z.string(),
      usdVolume: z.number().nullable(),
      percentage: z.number().nullable(),
    }),
  ),
});
const activity = z.object({
  uniqueAddresses: z.number(),
  incomingTransfers: z.number(),
  outgoingTransfers: z.number(),
});
export const wallets = activity.extend({
  coverage,
  buckets: z.array(activity.extend({ start: z.number() })),
});
export const feed = z.object({ items: z.array(transaction), nextCursor: signature.nullable() });
export const walletPage = z.object({
  address,
  balanceLamports: z.string(),
  balanceSol: z.string(),
  slot: z.number(),
  recent: z.array(
    z.object({
      signature,
      slot: z.number(),
      timestamp: z.number().nullable(),
      status: z.enum(['success', 'failed']),
      confirmationStatus: z.string().nullable(),
    }),
  ),
  nextCursor: signature.nullable(),
});
export const slotEvent = z.object({ kind: z.literal('slot'), slot: z.number(), observedAt: z.number() });
export const events = {
  'transaction:new': transaction,
  'transaction:batch': z.array(transaction),
  'network:update': network,
  'volume:update': volume,
  'token-flow:update': tokenFlow,
  'wallet-activity:update': wallets,
  'network-health:update': networkHealth,
  'block:new': slotEvent,
  'connection:status': connection,
} as const;
export type ServerEvents = { [K in keyof typeof events]: (value: z.infer<(typeof events)[K]>) => void };
