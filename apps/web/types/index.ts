import type { Movement } from "@aquarium/shared";

export type TxType = "token_transfer" | "other" | "sol_transfer" | "swap" | "stablecoin" | "large_transfer" | "failed";
export type TokenSymbol = "SOL" | "USDC" | "USDT" | "JUP" | "BONK" | "OTHER";
export type TxStatus = "confirmed" | "finalized" | "failed";
export type ConnectionStatus = "demo" | "connecting" | "live" | "reconnecting" | "disconnected" | "stale";
export type QualityMode = "performance" | "balanced" | "high";
export type VolumeRange = "1H" | "24H" | "7D";

export interface TransactionEvent {
  id: string;
  signature: string;
  type: TxType;
  token: TokenSymbol;
  tokenSymbol: string | null;
  exactAmount: string | null;
  /** Normalized USD value; undefined when unknown. Never compare raw amounts across tokens. */
  usdValue?: number;
  sender: string;
  receiver: string;
  timestamp: number | null;
  movements?: Movement[];
  status: TxStatus;
  slot: number;
  /** True for simulated events. Simulated signatures must never link to Solscan. */
  simulated: boolean;
}

export interface NetworkStats {
  tps: number | null;
  updatedAt?: number | null;
  slot: number | null;
  avgBlockTimeMs: number | null;
  observedTxCount: number;
  tpsHistory: number[];
  slotHistory: number[];
  status: ConnectionStatus;
  sampled: boolean;
}

export interface VolumePoint {
  t: number;
  label: string;
  txCount: number;
  usdVolume: number | null;
}

export interface TokenFlow {
  symbol: TokenSymbol | "Others";
  usdVolume: number;
  percent: number;
}

export interface NetworkHealth {
  rpcAvailable: boolean;
  status?: "unknown" | "healthy" | "degraded" | "unavailable";
  rpcLatencyMs: number | null;
  successRate: number | null;
  lastSlotUpdateMs: number | null;
  validatorCount?: number;
}

export interface WalletActivity {
  activeWallets: number;
  uniqueAddresses: number;
  incoming: number;
  outgoing: number;
  buckets: { label: string; incoming: number; outgoing: number }[];
}

export interface AquariumEntity {
  txId: string;
  kind: "ball" | "duck" | "ring" | "large" | "float" | "bubbles";
  type: TxType;
}

export interface TxFilter {
  types: TxType[];
  tokens: TokenSymbol[];
}

export interface DataProvider {
  readonly mode: "demo" | "live";
  getNetworkStats(): Promise<NetworkStats>;
  getTransactionVolume(range: VolumeRange): Promise<{ points: VolumePoint[]; supported: boolean }>;
  getTokenFlow(): Promise<TokenFlow[]>;
  getWalletActivity(): Promise<WalletActivity>;
  getNetworkHealth(): Promise<NetworkHealth>;
  getRecentTransactions(limit?: number): Promise<TransactionEvent[]>;
  subscribeToTransactions(cb: (tx: TransactionEvent) => void, status?: (value: ConnectionStatus) => void, onConnect?: () => void, onSlot?: () => void): void;
  unsubscribeFromTransactions(cb: (tx: TransactionEvent) => void): void;
  setPaused?(paused: boolean): void;
}
