import { create } from "zustand";
import type {
  ConnectionStatus,
  NetworkHealth,
  NetworkStats,
  QualityMode,
  TokenFlow,
  TokenSymbol,
  TransactionEvent,
  TxFilter,
  TxType,
  VolumePoint,
  VolumeRange,
  WalletActivity,
} from "@/types";

export const MAX_FEED = 60;

type Listener = (tx: TransactionEvent) => void;

/** Event bus for the canvas engine: animation state stays outside React. */
class TxBus {
  private ls = new Set<Listener>();
  on(l: Listener) {
    this.ls.add(l);
    return () => {
      this.ls.delete(l);
    };
  }
  emit(tx: TransactionEvent) {
    this.ls.forEach((l) => l(tx));
  }
}
export const txBus = new TxBus();

interface State {
  connection: ConnectionStatus;
  paused: boolean;
  showLabels: boolean;
  showLegend: boolean;
  quality: QualityMode;
  filter: TxFilter;
  range: VolumeRange;
  feed: TransactionEvent[];
  seen: Set<string>;
  selectedId: string | null;
  selectedTx: TransactionEvent | null;
  walletAddress: string | null;
  highlightWallet: boolean;
  stats: NetworkStats | null;
  health: NetworkHealth | null;
  volume: VolumePoint[];
  volumeSupported: boolean | null;
  tokenFlow: TokenFlow[];
  walletActivity: WalletActivity | null;
  blockPulse: number;
  metricsReady: boolean;
  metricsError: boolean;

  ingest: (tx: TransactionEvent, emit?: boolean) => void;
  seedFeed: (txs: TransactionEvent[]) => void;
  setPaused: (p: boolean) => void;
  toggleLabels: () => void;
  toggleLegend: () => void;
  setQuality: (q: QualityMode) => void;
  toggleType: (t: TxType) => void;
  toggleToken: (t: TokenSymbol) => void;
  clearFilters: () => void;
  setRange: (r: VolumeRange) => void;
  select: (tx: TransactionEvent | null) => void;
  setWalletAddress: (a: string | null) => void;
  toggleHighlightWallet: () => void;
  setMetrics: (m: Partial<Pick<State, "stats" | "health" | "volume" | "volumeSupported" | "tokenFlow" | "walletActivity" | "metricsReady" | "metricsError">>) => void;
  setConnection: (c: ConnectionStatus) => void;
}

const toggle = <T,>(arr: T[], v: T) => (arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v]);

export const useAquariumStore = create<State>((set, get) => ({
  connection: "connecting",
  metricsReady: false,
  metricsError: false,
  paused: false,
  showLabels: true,
  showLegend: false,
  quality: "balanced",
  filter: { types: [], tokens: [] },
  range: "1H",
  feed: [],
  seen: new Set(),
  selectedId: null,
  selectedTx: null,
  walletAddress: null,
  highlightWallet: false,
  stats: null,
  health: null,
  volume: [],
  volumeSupported: null,
  tokenFlow: [],
  walletActivity: null,
  blockPulse: 0,

  ingest: (tx, emit = true) => {
    const { seen, feed } = get();
    if (seen.has(tx.signature)) return; // dedupe by signature
    seen.add(tx.signature);
    const next = [tx, ...feed];
    if (next.length > MAX_FEED) {
      const dropped = next.splice(MAX_FEED);
      dropped.forEach((d) => seen.delete(d.signature)); // keep the set bounded too
    }
    set({ feed: next });
    if (emit) txBus.emit(tx);
  },
  seedFeed: (txs) => {
    const current = get().feed;
    const bySignature = new Map([...txs, ...current].map(tx => [tx.signature, tx]));
    const feed = [...bySignature.values()].sort((a, b) => b.slot - a.slot || (b.timestamp ?? 0) - (a.timestamp ?? 0)).slice(0, MAX_FEED);
    set({ feed, seen: new Set(feed.map(tx => tx.signature)) });
    if (!current.length) feed.slice(0, 8).reverse().forEach(tx => txBus.emit(tx));
  },
  setPaused: (paused) => set({ paused }),
  toggleLabels: () => set((s) => ({ showLabels: !s.showLabels })),
  toggleLegend: () => set((s) => ({ showLegend: !s.showLegend })),
  setQuality: (quality) => set({ quality }),
  toggleType: (t) => set((s) => ({ filter: { ...s.filter, types: toggle(s.filter.types, t) } })),
  toggleToken: (t) => set((s) => ({ filter: { ...s.filter, tokens: toggle(s.filter.tokens, t) } })),
  clearFilters: () => set({ filter: { types: [], tokens: [] } }),
  setRange: (range) => set({ range }),
  select: (tx) => set({ selectedId: tx?.id ?? null, selectedTx: tx }),
  setWalletAddress: (walletAddress) => set({ walletAddress }),
  toggleHighlightWallet: () => set((s) => ({ highlightWallet: !s.highlightWallet })),
  setMetrics: (m) => set(m),
  setConnection: (connection) => set({ connection }),
}));

export function matchesFilter(tx: TransactionEvent, f: TxFilter): boolean {
  return (f.types.length === 0 || f.types.includes(tx.type)) && (f.tokens.length === 0 || f.tokens.includes(tx.token));
}
