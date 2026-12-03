import { aquariumClient } from "@aquarium/client";
import { events, type Transaction } from "@aquarium/shared";
import type { ConnectionStatus, DataProvider, NetworkStats, TokenFlow, TokenSymbol, TransactionEvent, TxType, VolumeRange } from "@/types";

const supported = new Set<TokenSymbol>(["SOL", "USDC", "USDT", "JUP", "BONK"]);
const symbol = (value: string | null): TokenSymbol => supported.has(value as TokenSymbol) ? value as TokenSymbol : "OTHER";
const kinds: Record<Transaction["type"], TxType> = {
  SOL_TRANSFER: "sol_transfer",
  STABLECOIN_TRANSFER: "stablecoin",
  TOKEN_TRANSFER: "token_transfer",
  TOKEN_SWAP: "swap",
  NFT_ACTIVITY: "other",
  FAILED_TRANSACTION: "failed",
  OTHER: "other",
};

export function toEvent(tx: Transaction): TransactionEvent {
  const failed = tx.status === "failed";
  // Older API versions leave the summary blank for verified single-leg CPI activity.
  const single = !failed && tx.type === "OTHER" && tx.movements.length === 1 ? tx.movements[0] : undefined;
  const tokenSymbol = failed ? null : tx.tokenSymbol ?? single?.tokenSymbol ?? null;
  return {
    id: tx.signature,
    signature: tx.signature,
    type: failed ? "failed" : tx.isWhale ? "large_transfer" : kinds[tx.type],
    token: symbol(tokenSymbol),
    tokenSymbol,
    exactAmount: failed ? null : tx.amount ?? single?.amount ?? null,
    usdValue: failed ? undefined : tx.usdValue ?? single?.usdValue ?? undefined,
    sender: failed ? "" : tx.sender ?? single?.sender ?? "",
    receiver: failed ? "" : tx.receiver ?? single?.receiver ?? "",
    timestamp: tx.timestamp === null ? null : tx.timestamp * 1000,
    status: tx.status === "failed" ? "failed" : tx.confirmationStatus === "finalized" ? "finalized" : "confirmed",
    slot: tx.slot,
    simulated: false,
    movements: failed ? [] : tx.movements,
  };
}

const label = (time: number, range: VolumeRange) => new Intl.DateTimeFormat(undefined,
  range === "7D" ? { month: "short", day: "numeric" } : { hour: "numeric", minute: "2-digit" }).format(time);

export class LiveDataProvider implements DataProvider {
  readonly mode = "live";
  private api = aquariumClient(process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000",
    process.env.NEXT_PUBLIC_WS_URL || process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000");
  private tpsHistory: number[] = [];
  private slotHistory: number[] = [];
  private lastUpdate: number | null = null;
  private activeSocket?: ReturnType<ReturnType<typeof aquariumClient>["socket"]>;

  async getNetworkStats(): Promise<NetworkStats> {
    const r = await this.api.network();
    if (r.updatedAt !== this.lastUpdate) {
      this.lastUpdate = r.updatedAt;
      if (r.tps !== null) this.tpsHistory = [...this.tpsHistory.slice(-23), r.tps];
      if (r.estimatedSlotTimeMs !== null) this.slotHistory = [...this.slotHistory.slice(-23), r.estimatedSlotTimeMs];
    }
    return {
      tps: r.tps === null ? null : Math.round(r.tps), slot: r.latestSlot,
      avgBlockTimeMs: r.estimatedSlotTimeMs === null ? null : Math.round(r.estimatedSlotTimeMs),
      observedTxCount: r.observedTransactionCount, tpsHistory: this.tpsHistory, slotHistory: this.slotHistory,
      status: "connecting", sampled: true, updatedAt: r.updatedAt,
    };
  }

  async getNetworkHealth() {
    const r = await this.api.health();
    return { rpcAvailable: r.rpcStatus === "available", status: r.status,
      rpcLatencyMs: r.rpcLatencyMs, successRate: r.observedSuccessRate === null ? null : r.observedSuccessRate * 100,
      lastSlotUpdateMs: r.lastSlotAgeMs, validatorCount: r.currentValidators ?? undefined };
  }

  async getTransactionVolume(range: VolumeRange) {
    const r = await this.api.volume(range);
    return { supported: r.coverage.supported, points: r.buckets.map(b => ({
      t: b.start, label: label(b.start, range), txCount: b.count, usdVolume: b.usdVolume,
    })) };
  }

  async getTokenFlow() {
    const r = await this.api.tokenFlow();
    const grouped = new Map<TokenFlow["symbol"], TokenFlow>();
    for (const row of r.tokens) {
      if (row.usdVolume === null || row.percentage === null) continue;
      const token = symbol(row.tokenSymbol);
      const key = token === "OTHER" ? "Others" : token;
      const total = grouped.get(key) ?? { symbol: key, usdVolume: 0, percent: 0 };
      total.usdVolume += row.usdVolume;
      total.percent += row.percentage;
      grouped.set(key, total);
    }
    return [...grouped.values()].sort((a, b) => b.percent - a.percent);
  }

  async getWalletActivity() {
    const r = await this.api.wallets();
    return { activeWallets: r.uniqueAddresses, uniqueAddresses: r.uniqueAddresses,
      incoming: r.incomingTransfers, outgoing: r.outgoingTransfers,
      buckets: r.buckets.map(b => ({ label: label(b.start, "1H"), incoming: b.incomingTransfers, outgoing: b.outgoingTransfers })) };
  }

  async getRecentTransactions(limit = 24) {
    return (await this.api.transactions({ limit })).items.map(toEvent);
  }

  subscribeToTransactions(onTx: (tx: TransactionEvent) => void, onStatus?: (status: ConnectionStatus) => void,
    onConnect?: () => void, onSlot?: () => void) {
    const socket = this.api.socket();
    this.activeSocket = socket;
    socket.on("connect", () => { onStatus?.("connecting"); onConnect?.(); });
    socket.on("disconnect", () => onStatus?.("disconnected"));
    socket.on("connect_error", () => onStatus?.("reconnecting"));
    socket.io.on("reconnect_attempt", () => onStatus?.("reconnecting"));
    socket.on("connection:status", payload => {
      const state = events["connection:status"].safeParse(payload);
      if (state.success) onStatus?.(state.data.state);
    });
    socket.on("transaction:batch", payload => {
      const batch = events["transaction:batch"].safeParse(payload);
      if (batch.success) batch.data.forEach(tx => onTx(toEvent(tx)));
    });
    socket.on("block:new", () => onSlot?.());
    socket.connect();
  }

  unsubscribeFromTransactions() {
    this.activeSocket?.io.removeAllListeners("reconnect_attempt");
    this.activeSocket?.removeAllListeners();
    this.activeSocket?.disconnect();
    this.activeSocket = undefined;
  }
}
