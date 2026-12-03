import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { WebSocketServer } from 'ws';
import { afterEach, expect, it, vi } from 'vitest';
import request from 'supertest';
import pino from 'pino';
import { aquariumClient } from '@aquarium/client';
import { transaction, events } from '@aquarium/shared';
import { config } from '../config/env.js';
import { Runtime } from '../services/runtime.js';
import { createServerApp } from '../realtime/server.js';
import { createApp } from '../app.js';
import { Transport } from '../services/solana/transport.js';
import { SYSTEM, TOKEN } from '../services/transactions/decode.js';

const sig = '1'.repeat(64),
  log = pino({ level: 'silent' });
const listen = async (server: Server) => {
  await new Promise<void>((r) => server.listen(0, '127.0.0.1', r));
  return 'http://127.0.0.1:' + (server.address() as AddressInfo).port;
};
afterEach(() => vi.restoreAllMocks());
it('serves all dashboard routes, validates input and reports cold readiness', async () => {
  const r = new Runtime(config({}), log),
    app = createApp(r);
  for (const path of [
    '/health',
    '/api/v1/network',
    '/api/v1/network/health',
    '/api/v1/analytics/volume',
    '/api/v1/analytics/token-flow',
    '/api/v1/analytics/wallets',
    '/api/v1/transactions',
    '/api/v1/metrics',
  ])
    await request(app).get(path).expect(200);
  await request(app).get('/ready').expect(503);
  for (const suffix of [
    'transactions?limit=0',
    'network?wat=1',
    'analytics/volume?range=year',
    'wallet/x',
    'transactions/x',
    'transactions?token=abc',
  ])
    await request(app)
      .get('/api/v1/' + suffix)
      .expect(400);
  await request(app).get('/api/v1/network').set('Origin', 'https://foreign.example').expect(403);
  await request(app)
    .get('/api/v1/analytics/volume?range=7D')
    .expect((res) => expect(res.body.coverage.supported).toBe(false));
  const limited = createApp(new Runtime(config({ REST_PER_MINUTE: '1' }), log));
  await request(limited).get('/api/v1/network').expect(200);
  await request(limited).get('/api/v1/network').expect(429);
});
it('honors Retry-After without another request and aborts stalled providers', async () => {
  let calls = 0;
  const server = createServer((req, res) => {
    calls++;
    if (req.url === '/limit') {
      res.writeHead(429, { 'Retry-After': '10' });
      res.end();
    }
  });
  const url = await listen(server);
  try {
    const transport = new Transport(500, 20, 9, 4);
    await expect(transport.json(url + '/limit')).rejects.toThrow('UPSTREAM_UNAVAILABLE');
    expect(transport.blockedUntil - Date.now()).toBeGreaterThan(9000);
    await expect(transport.json(url + '/limit')).rejects.toThrow('UPSTREAM_BUSY');
    expect(calls).toBe(1);
    await expect(new Transport(80, 20, 9, 1).json(url + '/slow')).rejects.toThrow('UPSTREAM_TIMEOUT');
  } finally {
    server.closeAllConnections();
    await new Promise<void>((r) => server.close(() => r()));
  }
});
it('recovers the slot subscription, retries a null transaction and delivers one decoded fish through the public client', async () => {
  const requestedVersions: number[] = [];
  let lookups = 0,
    subscriptions = 0,
    slot = 123;
  const server = createServer(async (req, res) => {
    let body = '';
    for await (const chunk of req) body += chunk;
    const { id, method, params } = JSON.parse(body);
    const result: Record<string, unknown> = {
      getHealth: 'ok',
      getSlot: slot,
      getTransactionCount: 1000,
      getRecentPerformanceSamples: [
        { numTransactions: 600, numNonVoteTransactions: 120, numSlots: 100, samplePeriodSecs: 60 },
      ],
      getVoteAccounts: { current: [{}] },
      getBalance: { context: { slot }, value: 1000000000 },
      getSignaturesForAddress: [
        {
          signature: sig,
          slot,
          blockTime: Math.floor(Date.now() / 1000),
          err: null,
          confirmationStatus: 'confirmed',
        },
      ],
    };
    if (method === 'getTransaction') {
      requestedVersions.push(params[1].maxSupportedTransactionVersion);
      lookups++;
      result[method] =
        lookups === 1
          ? null
          : {
              slot,
              blockTime: Math.floor(Date.now() / 1000),
              meta: { err: null, fee: 5000 },
              transaction: {
                signatures: [sig],
                message: {
                  accountKeys: [],
                  instructions: [
                    {
                      programId: SYSTEM,
                      parsed: {
                        type: 'transfer',
                        info: { source: SYSTEM, destination: TOKEN, lamports: 1000000000 },
                      },
                    },
                  ],
                },
              },
            };
    }
    res.setHeader('content-type', 'application/json');
    res.end(JSON.stringify({ jsonrpc: '2.0', id, result: result[method] }));
  });
  const upstream = await listen(server),
    wss = new WebSocketServer({ server });
  wss.on('connection', (ws) =>
    ws.once('message', () => {
      subscriptions++;
      slot++;
      ws.send(JSON.stringify({ id: 1, result: 7 }));
      ws.send(
        JSON.stringify({ method: 'slotNotification', params: { subscription: 7, result: { slot } } }),
      );
      if (subscriptions === 1) ws.close();
    }),
  );
  const runtime = new Runtime(config({ SOLANA_RPC_URL: upstream, SAMPLE_INTERVAL_MS: '1000' }), log);
  vi.spyOn(runtime.quotes, 'refresh').mockResolvedValue(undefined);
  const app = createServerApp(runtime),
    url = await listen(app.http),
    client = aquariumClient(url);
  const socket = client.socket();
  try {
    const fish = new Promise<unknown>((resolve) => socket.once('transaction:batch', resolve));
    socket.connect();
    app.start();
    const batch = events['transaction:batch'].parse(await fish);
    expect(batch).toHaveLength(1);
    expect(transaction.parse(batch[0]).amount).toBe('1');
    expect(subscriptions).toBe(2);
    expect(lookups).toBe(2);
    expect(requestedVersions).toEqual([1, 1]);
    expect((await client.transactions({ type: 'SOL_TRANSFER' })).items[0]?.signature).toBe(sig);
    expect((await client.detail(sig)).signature).toBe(sig);
    expect((await client.wallet(SYSTEM)).balanceSol).toBe('1');
    expect((await client.network()).nonVoteTps).toBe(2);
    expect((await client.health()).websocketConnected).toBe(true);
    await request(app.http).get('/ready').expect(200);
    await vi.waitFor(async () => expect((await client.volume()).count).toBe(1), {
      timeout: 6500,
      interval: 250,
    });
    expect((await client.tokenFlow()).tokens[0]?.tokenSymbol).toBe('SOL');
    expect((await client.wallets()).uniqueAddresses).toBe(2);
    expect(runtime.history.total).toBe(1);
  } finally {
    socket.disconnect();
    await app.close();
    wss.close();
    server.closeAllConnections();
    await new Promise<void>((r) => server.close(() => r()));
  }
}, 20000);
