import { z } from 'zod';
import { ServiceError } from '../cache/cache.js';

// Node 24 provides the original JSON lexeme for integer balances larger than 2^53.
export function parseJson(text: string): unknown {
  return JSON.parse(text, (_key: string, value: unknown, context?: { source: string }) =>
    typeof value === 'number' && !Number.isSafeInteger(value) && /^\d+$/.test(context?.source ?? '')
      ? context!.source
      : value,
  );
}
export class Transport {
  requests = 0;
  failures = 0;
  blockedUntil = 0;
  private consecutive = 0;
  private starts: number[] = [];
  private day = -1;
  private today = 0;
  private running = 0;
  private shutdown = new AbortController();
  constructor(
    private timeout: number,
    private dailyLimit: number,
    private rps: number,
    private concurrency: number,
  ) {}
  stop() {
    this.shutdown.abort();
  }
  backoff(header: string | null) {
    const secs = header === null ? NaN : Number(header);
    const delay = Number.isFinite(secs) ? secs * 1000 : Date.parse(header ?? '') - Date.now();
    this.blockedUntil = Math.max(
      this.blockedUntil,
      Date.now() +
        Math.max(
          Number.isFinite(delay) ? delay : 0,
          Math.min(30000, 500 * 2 ** Math.min(6, this.consecutive++)) + Math.random() * 250,
        ),
    );
  }
  async json(url: string, init: RequestInit = {}): Promise<unknown> {
    const now = Date.now(),
      day = Math.floor(now / 86400000);
    if (day !== this.day) {
      this.day = day;
      this.today = 0;
    }
    this.starts = this.starts.filter((t) => t > now - 1000);
    if (
      now < this.blockedUntil ||
      this.today >= this.dailyLimit ||
      this.starts.length >= this.rps ||
      this.running >= this.concurrency ||
      this.shutdown.signal.aborted
    )
      throw new ServiceError(503, 'UPSTREAM_BUSY');
    this.today++;
    this.requests++;
    this.running++;
    this.starts.push(now);
    const timeout = AbortSignal.timeout(this.timeout);
    try {
      const response = await fetch(url, {
        ...init,
        redirect: 'error',
        signal: AbortSignal.any([timeout, this.shutdown.signal]),
      });
      if (!response.ok) {
        await response.body?.cancel();
        if (response.status === 429 || response.status >= 500)
          this.backoff(response.headers.get('retry-after'));
        throw new ServiceError(503, 'UPSTREAM_UNAVAILABLE');
      }
      const reader = response.body?.getReader();
      if (!reader) throw new Error();
      const chunks: Uint8Array[] = [];
      let size = 0;
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        size += value.length;
        if (size > 8 * 1024 * 1024) {
          await reader.cancel();
          throw new Error();
        }
        chunks.push(value);
      }
      const result = parseJson(Buffer.concat(chunks).toString('utf8'));
      this.consecutive = 0;
      return result;
    } catch (err) {
      this.failures++;
      if (err instanceof ServiceError) throw err;
      this.backoff(null);
      throw new ServiceError(
        timeout.aborted ? 504 : 503,
        timeout.aborted ? 'UPSTREAM_TIMEOUT' : 'UPSTREAM_UNAVAILABLE',
      );
    } finally {
      this.running--;
    }
  }
}
const envelope = z.object({
  jsonrpc: z.literal('2.0'),
  id: z.number(),
  result: z.unknown().optional(),
  error: z.object({ code: z.number() }).optional(),
});
export class Rpc {
  private id = 0;
  constructor(
    private url: string,
    readonly transport: Transport,
  ) {}
  async call<T>(method: string, params: unknown[], schema: z.ZodType<T>): Promise<T> {
    const id = ++this.id;
    const raw = await this.transport.json(this.url, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ id, jsonrpc: '2.0', method, params }),
    });
    const msg = envelope.safeParse(raw);
    if (!msg.success || msg.data.id !== id || msg.data.error) {
      if (msg.success && msg.data.error?.code === 429) this.transport.backoff(null);
      throw new ServiceError(503, 'RPC_ERROR');
    }
    const parsed = schema.safeParse(msg.data.result);
    if (!parsed.success) throw new ServiceError(502, 'INVALID_PROVIDER_RESPONSE');
    return parsed.data;
  }
}
