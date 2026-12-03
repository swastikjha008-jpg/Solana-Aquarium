import { z } from 'zod';
import { signature, walletPage, type Transaction, type ServerEvents } from '@aquarium/shared';
import { type Config } from '../config/env.js';
import { Cache, ServiceError } from './cache/cache.js';
import { History, type Range } from './analytics/history.js';
import { Quotes } from './jupiter/quotes.js';
import { Rpc, Transport } from './solana/transport.js';
import { Slots } from './solana/slots.js';
import { Network } from './solana/network.js';
import {
  decode,
  wireTx,
  exactAmount,
  uint,
  SYSTEM,
  TOKEN,
  TOKEN22,
  JUPITER,
} from './transactions/decode.js';
import type { Logger } from 'pino';

const signatures = z.array(
  z.object({
    signature,
    slot: z.int(),
    err: z.json().nullable(),
    blockTime: z.int().nullable(),
    confirmationStatus: z.enum(['processed', 'confirmed', 'finalized']).nullish(),
  }),
);
export class Runtime {
  readonly history = new History();
  readonly rpc: Rpc;
  readonly slots: Slots;
  readonly quotes: Quotes;
  readonly network: Network;
  readonly details = new Cache<Transaction | null>(2048);
  readonly walletPages = new Cache<z.infer<typeof walletPage>>(256);
  private summaries = new Cache<ReturnType<History['summarize']>>(3);
  received = 0;
  dropped = 0;
  lastTransactionAt: number | null = null;
  lastSampleAt: number | null = null;
  private timers: NodeJS.Timeout[] = [];
  private sampling = false;
  private stopped = true;
  private startedAt = Date.now();
  private programIndex = 0;
  private delayed: string[] = [];
  private outbox: Transaction[] = [];
  private lastSlot: number | null = null;
  private statusJson = '';
  constructor(
    readonly cfg: Config,
    readonly log: Logger,
  ) {
    const transport = new Transport(cfg.RPC_TIMEOUT_MS, cfg.RPC_DAILY_REQUESTS, 9, 6);
    this.rpc = new Rpc(cfg.rpc, transport);
    this.slots = new Slots(cfg.ws);
    this.network = new Network(this.rpc);
    this.quotes = new Quotes(
      new Transport(cfg.RPC_TIMEOUT_MS, cfg.JUPITER_DAILY_REQUESTS, 1, 1),
      cfg.PRICE_TTL_MS,
      cfg.JUPITER_API_KEY,
    );
  }
  get queueSize() {
    return this.outbox.length + this.delayed.length;
  }
  status() {
    const now = Date.now();
    let state: 'live' | 'connecting' | 'reconnecting' | 'stale' | 'disconnected';
    if (this.stopped) state = 'disconnected';
    else if (!this.slots.connected) state = this.slots.reconnects ? 'reconnecting' : 'connecting';
    else if (
      this.network.snapshot.rpcStatus === 'unavailable' ||
      !this.lastTransactionAt ||
      now - this.lastTransactionAt > Math.max(60000, this.cfg.SAMPLE_INTERVAL_MS * 4) ||
      now - (this.slots.lastAt ?? 0) > 15000
    )
      state =
        this.lastTransactionAt || now - this.startedAt > Math.max(60000, this.cfg.SAMPLE_INTERVAL_MS * 4)
          ? 'stale'
          : this.network.snapshot.rpcStatus === 'unavailable'
            ? 'disconnected'
            : 'connecting';
    else state = 'live';
    return {
      state,
      sampled: true as const,
      lastSlotAt: this.slots.lastAt,
      lastTransactionAt: this.lastTransactionAt,
    };
  }
  networkView() {
    return { ...this.network.snapshot, observedTransactionCount: this.history.total };
  }
  health() {
    const rpcStatus = this.network.snapshot.rpcStatus,
      state = this.status().state;
    const status =
      rpcStatus === 'unknown'
        ? 'unknown'
        : rpcStatus === 'unavailable'
          ? 'unavailable'
          : rpcStatus === 'available' && state === 'live'
            ? 'healthy'
            : 'degraded';
    return {
      status,
      rpcStatus,
      rpcLatencyMs: this.network.latency,
      websocketConnected: this.slots.connected,
      lastSlotAgeMs: this.slots.lastAt === null ? null : Date.now() - this.slots.lastAt,
      observedSuccessRate: this.history.total ? this.history.successful / this.history.total : null,
      currentValidators: this.network.validators,
      validatorUpdatedAt: this.network.validatorAt,
      updatedAt: this.network.snapshot.updatedAt,
    } as const;
  }
  summary(range: Range) {
    return this.summaries.load(range, 5000, async () => this.history.summarize(range));
  }
  async detail(sig: string) {
    return (
      this.history.get(sig) ??
      (await this.details.load(
        sig,
        3600000,
        async () => {
          const data = await this.rpc.call(
            'getTransaction',
            [
              sig,
              { commitment: 'confirmed', encoding: 'jsonParsed', maxSupportedTransactionVersion: 0 },
            ],
            wireTx.nullable(),
          );
          if (!data) return null;
          if (data.transaction.signatures[0] !== sig)
            throw new ServiceError(502, 'INVALID_PROVIDER_RESPONSE');
          const recent = data.blockTime !== null && Math.abs(Date.now() / 1000 - data.blockTime) < 120;
          return decode(
            data,
            (mint) => {
              const q = this.quotes.lookup(mint);
              return recent ? q : { ...q, price: null };
            },
            this.cfg.WHALE_THRESHOLD_USD,
          );
        },
        2000,
      ))
    );
  }
  wallet(address: string, limit: number, before?: string) {
    return this.walletPages.load([address, limit, before].join('/'), 30000, async () => {
      const [balance, rows] = await Promise.all([
        this.rpc.call(
          'getBalance',
          [address, { commitment: 'confirmed' }],
          z.object({ context: z.object({ slot: z.int() }), value: uint }),
        ),
        this.rpc.call(
          'getSignaturesForAddress',
          [address, { limit: limit + 1, before, commitment: 'confirmed' }],
          signatures,
        ),
      ]);
      const recent = rows.slice(0, limit).map((r) => ({
        signature: r.signature,
        slot: r.slot,
        timestamp: r.blockTime,
        status: r.err === null ? ('success' as const) : ('failed' as const),
        confirmationStatus: r.confirmationStatus ?? null,
      }));
      return {
        address,
        balanceLamports: balance.value,
        balanceSol: exactAmount(balance.value, 9),
        slot: balance.context.slot,
        recent,
        nextCursor: rows.length > limit ? recent.at(-1)!.signature : null,
      };
    });
  }
  async sample() {
    if (this.sampling || !this.slots.connected || this.stopped) return;
    this.sampling = true;
    try {
      const programs = [SYSTEM, TOKEN, JUPITER, TOKEN22];
      const program = programs[this.programIndex++ % programs.length];
      const rows = await this.rpc.call(
        'getSignaturesForAddress',
        [program, { limit: 4, commitment: 'confirmed' }],
        signatures,
      );
      this.received += rows.length;
      const limit = Math.min(2, this.cfg.MAX_EVENTS_PER_SECOND);
      const retry = this.delayed.splice(0, 1);
      const fresh = rows.filter(
        (r) =>
          !retry.includes(r.signature) &&
          !this.history.get(r.signature) &&
          this.slots.slot !== null &&
          Math.abs(this.slots.slot - r.slot) <= 150,
      );
      const selected = [...retry, ...fresh.slice(0, limit - retry.length).map((r) => r.signature)];
      this.dropped += rows.length - (selected.length - retry.length);
      for (const sig of selected) {
        if (this.stopped) return;
        const tx = await this.detail(sig);
        if (!tx) {
          if (!retry.includes(sig) && this.delayed.length < 4) this.delayed.push(sig);
          else this.dropped++;
          continue;
        }
        if (this.stopped) return;
        if (this.history.add(tx)) {
          this.lastTransactionAt = Date.now();
          if (this.outbox.length < 64) this.outbox.push(tx);
          else this.dropped++;
        }
      }
      this.lastSampleAt = Date.now();
    } finally {
      this.sampling = false;
    }
  }
  start(emit: <K extends keyof ServerEvents>(event: K, value: Parameters<ServerEvents[K]>[0]) => void) {
    if (!this.stopped) return;
    this.stopped = false;
    this.startedAt = Date.now();
    this.slots.start();
    const every = (ms: number, fn: () => Promise<void> | void) => {
      const run = () => {
        Promise.resolve()
          .then(fn)
          .catch((e) =>
            this.log.debug(
              { code: e instanceof ServiceError ? e.code : 'PROVIDER_ERROR' },
              'Background update deferred',
            ),
          );
      };
      run();
      this.timers.push(setInterval(run, ms));
    };
    every(this.cfg.NETWORK_INTERVAL_MS, () => this.network.refresh());
    every(this.cfg.SAMPLE_INTERVAL_MS, () => this.sample());
    every(3000, () => this.quotes.refresh());
    every(1000, () => {
      const batch = this.outbox.splice(0, this.cfg.MAX_EVENTS_PER_SECOND);
      if (batch.length) emit('transaction:batch', batch);
      for (const tx of batch) emit('transaction:new', tx);
      if (this.slots.slot !== null && this.slots.slot !== this.lastSlot) {
        this.lastSlot = this.slots.slot;
        emit('block:new', { kind: 'slot', slot: this.lastSlot, observedAt: this.slots.lastAt! });
      }
      const status = this.status(),
        key = status.state + '|' + status.lastTransactionAt;
      if (this.statusJson !== key) {
        this.statusJson = key;
        emit('connection:status', status);
      }
    });
    every(10000, async () => {
      const s = await this.summary('1H');
      emit('volume:update', s.volume);
      emit('token-flow:update', s.tokenFlow);
      emit('wallet-activity:update', s.wallets);
      emit('network:update', this.networkView());
      emit('network-health:update', this.health());
    });
  }
  stop() {
    this.stopped = true;
    this.timers.forEach(clearInterval);
    this.timers = [];
    this.slots.stop();
    this.rpc.transport.stop();
    this.quotes.transport.stop();
  }
}
