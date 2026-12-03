import { expect, it, vi } from 'vitest';
import { Quotes } from '../services/jupiter/quotes.js';
import { Transport } from '../services/solana/transport.js';
import { SOL, USDC } from '../services/transactions/decode.js';
import { Runtime } from '../services/runtime.js';
import { config } from '../config/env.js';
import pino from 'pino';

it('batches mint prices and metadata, negatively caches missing quotes and keeps credentials in headers', async () => {
  const transport = new Transport(500, 100, 1, 1);
  const fetch = vi
    .spyOn(transport, 'json')
    .mockResolvedValueOnce({ [SOL]: { usdPrice: 90 } })
    .mockResolvedValueOnce([{ id: SOL, symbol: 'SOL', icon: 'https://example.org/sol.png' }]);
  const quotes = new Quotes(transport, 60000, 'test-fixture');
  expect(quotes.lookup(USDC).price).toBeNull();
  await quotes.refresh();
  await quotes.refresh();
  expect(fetch.mock.calls[0]).toEqual([
    'https://api.jup.ag/price/v3?ids=' + [SOL, USDC].join(','),
    { headers: { 'x-api-key': 'test-fixture' } },
  ]);
  expect(quotes.lookup(SOL)).toEqual({ price: 90, symbol: 'SOL', icon: 'https://example.org/sol.png' });
  expect(quotes.lookup(USDC)).toEqual({ price: null, symbol: null, icon: null });
  await quotes.refresh();
  expect(fetch).toHaveBeenCalledTimes(2);
});

it('retains unknown USD values on an upstream pricing failure', async () => {
  const transport = new Transport(500, 100, 1, 1);
  vi.spyOn(transport, 'json').mockRejectedValue(new Error('offline'));
  const quotes = new Quotes(transport, 60000);
  await expect(quotes.refresh()).rejects.toThrow('offline');
  expect(quotes.lookup(SOL).price).toBeNull();
});

it('marks old observations stale even while the upstream socket remains open', async () => {
  const runtime = new Runtime(config({}), pino({ level: 'silent' }));
  vi.spyOn(runtime.slots, 'start').mockImplementation(() => {});
  vi.spyOn(runtime.network, 'refresh').mockResolvedValue(undefined);
  vi.spyOn(runtime.quotes, 'refresh').mockResolvedValue(undefined);
  vi.spyOn(runtime, 'sample').mockResolvedValue(undefined);
  runtime.start(() => {});
  try {
    runtime.slots.connected = true;
    runtime.slots.lastAt = Date.now();
    runtime.network.snapshot.rpcStatus = 'available';
    runtime.lastTransactionAt = Date.now() - 90000;
    expect(runtime.status().state).toBe('stale');
    expect(runtime.health().status).toBe('degraded');
    await Promise.resolve();
  } finally {
    runtime.stop();
  }
});
