import type { Transaction } from '@aquarium/shared';
import { exactAmount } from '../transactions/decode.js';
import { ServiceError } from '../cache/cache.js';

export type Range = '1H' | '24H' | '7D';
const hours = { '1H': 1, '24H': 24, '7D': 168 };
const widths = { '1H': 60000, '24H': 3600000, '7D': 86400000 };
type Row = { tx: Transaction; at: number };
const counter = () => ({
  count: 0,
  successful: 0,
  failed: 0,
  lamports: 0n,
  usd: 0,
  pricedTransfers: 0,
  unpricedTransfers: 0,
});
const activity = () => ({ seen: new Set<string>(), incomingTransfers: 0, outgoingTransfers: 0 });
const countView = (c: ReturnType<typeof counter>) => ({
  count: c.count,
  successful: c.successful,
  failed: c.failed,
  solVolume: exactAmount(String(c.lamports), 9),
  usdVolume: c.pricedTransfers ? c.usd : null,
  pricedTransfers: c.pricedTransfers,
  unpricedTransfers: c.unpricedTransfers,
});
const walletView = (a: ReturnType<typeof activity>) => ({
  uniqueAddresses: a.seen.size,
  incomingTransfers: a.incomingTransfers,
  outgoingTransfers: a.outgoingTransfers,
});
export class History {
  private rows: Array<Row | undefined>;
  private index = new Map<string, Transaction>();
  private next = 0;
  private lastEvicted: number | null = null;
  total = 0;
  successful = 0;
  constructor(
    private capacity = 4096,
    private started = Date.now(),
  ) {
    this.rows = new Array(capacity);
  }
  get(sig: string) {
    return this.index.get(sig);
  }
  add(tx: Transaction, at = Date.now()) {
    if (this.index.has(tx.signature)) return false;
    const old = this.rows[this.next];
    if (old) {
      this.index.delete(old.tx.signature);
      this.lastEvicted = old.at;
    }
    this.rows[this.next] = { tx, at };
    this.next = (this.next + 1) % this.capacity;
    this.index.set(tx.signature, tx);
    this.total++;
    if (tx.status === 'success') this.successful++;
    return true;
  }
  private *newest() {
    for (let i = 1; i <= this.index.size; i++)
      yield this.rows[(this.next - i + this.capacity) % this.capacity]!;
  }
  page(limit: number, cursor?: string, type?: string, mint?: string) {
    if (cursor && !this.index.has(cursor)) throw new ServiceError(410, 'CURSOR_EXPIRED');
    let include = !cursor;
    const items: Transaction[] = [];
    for (const { tx } of this.newest()) {
      if (!include) {
        if (tx.signature === cursor) include = true;
        continue;
      }
      if ((type && tx.type !== type) || (mint && !tx.movements.some((m) => m.tokenMint === mint)))
        continue;
      if (items.length === limit) return { items, nextCursor: items.at(-1)!.signature };
      items.push(tx);
    }
    return { items, nextCursor: null };
  }
  summarize(range: Range, now = Date.now()) {
    const cutoff = now - hours[range] * 3600000,
      bucketMs = widths[range];
    const truncated = this.lastEvicted !== null && this.lastEvicted >= cutoff;
    const from = Math.max(cutoff, this.started, truncated ? this.lastEvicted! : 0);
    const supported = range === '1H' || (this.started <= cutoff && !truncated);
    const totals = counter(),
      allWallets = activity();
    const buckets = new Map<
      number,
      { counts: ReturnType<typeof counter>; wallets: ReturnType<typeof activity> }
    >();
    const tokens = new Map<
      string,
      {
        tokenSymbol: string | null;
        transferCount: number;
        raw: bigint;
        decimals: number;
        usd: number;
        priced: number;
      }
    >();
    let first: number | null = null,
      last: number | null = null;
    if (supported)
      for (const { at, tx } of this.newest()) {
        if (at < cutoff) break;
        first = at;
        last ??= at;
        const start = Math.floor(at / bucketMs) * bucketMs;
        let bucket = buckets.get(start);
        if (!bucket) {
          bucket = { counts: counter(), wallets: activity() };
          buckets.set(start, bucket);
        }
        const counts = [totals, bucket.counts];
        for (const c of counts) {
          c.count++;
          if (tx.status === 'success') c.successful++;
          else c.failed++;
        }
        if (!['SOL_TRANSFER', 'TOKEN_TRANSFER', 'STABLECOIN_TRANSFER'].includes(tx.type)) continue;
        for (const m of tx.movements) {
          const raw = BigInt(m.rawAmount);
          for (const c of counts) {
            if (m.asset === 'native') c.lamports += raw;
            if (m.usdValue === null) c.unpricedTransfers++;
            else {
              c.usd += m.usdValue;
              c.pricedTransfers++;
            }
          }
          for (const w of [allWallets, bucket.wallets]) {
            if (m.sender) {
              w.seen.add(m.sender);
              w.outgoingTransfers++;
            }
            if (m.receiver) {
              w.seen.add(m.receiver);
              w.incomingTransfers++;
            }
          }
          let t = tokens.get(m.tokenMint);
          if (!t) {
            t = {
              tokenSymbol: m.tokenSymbol,
              transferCount: 0,
              raw: 0n,
              decimals: m.decimals,
              usd: 0,
              priced: 0,
            };
            tokens.set(m.tokenMint, t);
          }
          t.tokenSymbol ??= m.tokenSymbol;
          t.transferCount++;
          t.raw += raw;
          if (m.usdValue !== null) {
            t.usd += m.usdValue;
            t.priced++;
          }
        }
      }
    const coverage = {
      range,
      sampled: true as const,
      supported,
      from,
      to: now,
      firstEventAt: first,
      lastEventAt: last,
      retentionTruncated: truncated,
      bucketMs,
    };
    const ordered = Array.from(buckets).reverse();
    return {
      volume: {
        coverage,
        ...countView(totals),
        buckets: ordered.map(([start, b]) => ({ start, ...countView(b.counts) })),
      },
      wallets: {
        coverage,
        ...walletView(allWallets),
        buckets: ordered.map(([start, b]) => ({ start, ...walletView(b.wallets) })),
      },
      tokenFlow: {
        coverage,
        tokens: Array.from(tokens, ([tokenMint, t]) => ({
          tokenMint,
          tokenSymbol: t.tokenSymbol,
          transferCount: t.transferCount,
          nativeVolume: exactAmount(String(t.raw), t.decimals),
          usdVolume: t.priced ? t.usd : null,
          percentage: t.priced && totals.usd > 0 ? (t.usd / totals.usd) * 100 : null,
        })).sort((a, b) => (b.usdVolume ?? 0) - (a.usdVolume ?? 0)),
      },
    };
  }
}
