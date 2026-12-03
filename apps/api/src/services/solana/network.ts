import { z } from 'zod';
import { network } from '@aquarium/shared';
import { Rpc } from './transport.js';
import { uint } from '../transactions/decode.js';
const performance = z.array(
  z.object({
    numTransactions: z.number().nonnegative(),
    numNonVoteTransactions: z.number().nonnegative().optional(),
    numSlots: z.number().nonnegative(),
    samplePeriodSecs: z.number().positive(),
  }),
);
export class Network {
  snapshot: z.infer<typeof network> = {
    tps: null,
    nonVoteTps: null,
    estimatedSlotTimeMs: null,
    latestSlot: null,
    clusterTransactionCount: null,
    observedTransactionCount: 0,
    rpcStatus: 'unknown',
    updatedAt: null,
  };
  latency: number | null = null;
  validators: number | null = null;
  validatorAt: number | null = null;
  private nextValidator = 0;
  private busy = false;
  constructor(private rpc: Rpc) {}
  async refresh() {
    if (this.busy) return;
    this.busy = true;
    try {
      const start = Date.now();
      const [health, stats, slot, count] = await Promise.allSettled([
        this.rpc.call('getHealth', [], z.literal('ok')).then(() => Date.now() - start),
        this.rpc.call('getRecentPerformanceSamples', [1], performance),
        this.rpc.call('getSlot', [{ commitment: 'confirmed' }], z.int().nonnegative()),
        this.rpc.call('getTransactionCount', [{ commitment: 'confirmed' }], uint),
      ]);
      this.latency = health.status === 'fulfilled' ? health.value : null;
      const ok =
        health.status === 'fulfilled' &&
        slot.status === 'fulfilled' &&
        count.status === 'fulfilled' &&
        stats.status === 'fulfilled' &&
        !!stats.value.length;
      const any = [health, stats, slot, count].some((r) => r.status === 'fulfilled');
      const s = stats.status === 'fulfilled' ? stats.value[0] : null;
      this.snapshot = {
        ...this.snapshot,
        tps: s ? s.numTransactions / s.samplePeriodSecs : null,
        nonVoteTps:
          s?.numNonVoteTransactions !== undefined ? s.numNonVoteTransactions / s.samplePeriodSecs : null,
        estimatedSlotTimeMs: s?.numSlots ? (s.samplePeriodSecs * 1000) / s.numSlots : null,
        latestSlot: slot.status === 'fulfilled' ? slot.value : null,
        clusterTransactionCount: count.status === 'fulfilled' ? count.value : null,
        rpcStatus: ok ? 'available' : any ? 'degraded' : 'unavailable',
        updatedAt: any ? Date.now() : this.snapshot.updatedAt,
      };
      if (any && Date.now() >= this.nextValidator) {
        this.nextValidator = Date.now() + 3600000;
        const counts = await this.rpc
          .call(
            'getVoteAccounts',
            [{ commitment: 'confirmed' }],
            z.object({ current: z.array(z.unknown()) }),
          )
          .catch(() => null);
        this.validators = counts?.current.length ?? null;
        this.validatorAt = counts ? Date.now() : null;
      }
    } finally {
      this.busy = false;
    }
  }
}
