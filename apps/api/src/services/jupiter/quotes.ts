import { z } from 'zod';
import { address } from '@aquarium/shared';
import { Cache } from '../cache/cache.js';
import { Transport } from '../solana/transport.js';
import { SOL, type Quote } from '../transactions/decode.js';
const prices = z.record(z.string(), z.object({ usdPrice: z.number().positive() }));
const metadata = z.array(
  z.object({ id: address, symbol: z.string().max(128), icon: z.string().max(2048).nullish() }),
);
export class Quotes {
  private prices = new Cache<number | null>(1024);
  private metadata = new Cache<{ symbol: string | null; icon: string | null }>(1024);
  private wanted = new Set<string>([SOL]);
  private busy = false;
  private metaNext = false;
  constructor(
    readonly transport: Transport,
    private ttl: number,
    private key?: string,
  ) {}
  lookup = (mint: string): Quote => {
    const price = this.prices.get(mint),
      meta = this.metadata.get(mint);
    if ((price === undefined || !meta) && this.wanted.size < 256) this.wanted.add(mint);
    return { price: price ?? null, symbol: meta?.symbol ?? null, icon: meta?.icon ?? null };
  };
  async refresh() {
    if (this.busy) return;
    this.lookup(SOL);
    const batch = [...this.wanted].slice(0, 50);
    if (!batch.length) return;
    this.busy = true;
    try {
      const isMeta = this.metaNext;
      this.metaNext = !this.metaNext;
      const ids = batch.filter((id) => (isMeta ? this.metadata : this.prices).get(id) === undefined);
      if (ids.length) {
        const headers: Record<string, string> = this.key ? { 'x-api-key': this.key } : {};
        const url =
          'https://api.jup.ag/' + (isMeta ? 'tokens/v2/search?query=' : 'price/v3?ids=') + ids.join(',');
        const data = await this.transport.json(url, { headers });
        if (isMeta) {
          const entries = new Map(metadata.parse(data).map((m) => [m.id, m]));
          for (const id of ids) {
            const m = entries.get(id);
            this.metadata.set(
              id,
              { symbol: m?.symbol ?? null, icon: m?.icon?.startsWith('https://') ? m.icon : null },
              3600000,
            );
          }
        } else {
          const entries = prices.parse(data);
          for (const id of ids) this.prices.set(id, entries[id]?.usdPrice ?? null, this.ttl);
        }
      }
      for (const id of batch)
        if (this.prices.get(id) !== undefined && this.metadata.get(id) !== undefined)
          this.wanted.delete(id);
    } finally {
      this.busy = false;
    }
  }
}
