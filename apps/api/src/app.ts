import express, { type ErrorRequestHandler } from 'express';
import helmet from 'helmet';
import cors from 'cors';
import { rateLimit } from 'express-rate-limit';
import { z } from 'zod';
import { address, signature, transactionType } from '@aquarium/shared';
import { Runtime } from './services/runtime.js';
import { ServiceError } from './services/cache/cache.js';

const empty = z.strictObject({});
const limit = z.coerce.number().int().min(1).max(100).default(25);
const page = z.strictObject({
  limit,
  cursor: signature.optional(),
  type: transactionType.optional(),
  token: address.optional(),
});
const range = z.strictObject({ range: z.enum(['1H', '24H', '7D']).default('1H') });
export function createApp(runtime: Runtime, clients = () => 0): express.Express {
  const app = express(),
    cfg = runtime.cfg;
  app.disable('x-powered-by');
  app.set('trust proxy', cfg.TRUST_PROXY_HOPS);
  app.use(
    helmet(),
    cors({
      origin: (origin, cb) =>
        cb(
          origin && !cfg.FRONTEND_URL.includes(origin) ? new ServiceError(403, 'ORIGIN_DENIED') : null,
          true,
        ),
      methods: ['GET', 'HEAD'],
    }),
  );
  app.use((req, res, next) => {
    if (req.headers['transfer-encoding'] || Number(req.headers['content-length'] ?? 0) > 0) {
      res.status(413).json({ error: 'REQUEST_BODY_UNSUPPORTED' });
      return;
    }
    next();
  });
  app.get('/health', (req, res) => {
    empty.parse(req.query);
    res.json({ status: 'up' });
  });
  app.get('/ready', (req, res) => {
    empty.parse(req.query);
    const state = runtime.status();
    const ready = state.state === 'live' && runtime.network.snapshot.rpcStatus === 'available';
    res.status(ready ? 200 : 503).json({ ready, ...state });
  });
  const api = express.Router();
  app.use(
    '/api/v1',
    rateLimit({
      windowMs: 60000,
      limit: cfg.REST_PER_MINUTE,
      standardHeaders: 'draft-8',
      legacyHeaders: false,
      message: { error: 'RATE_LIMITED' },
    }),
    api,
  );
  api.get('/network', (req, res) => {
    empty.parse(req.query);
    res.json(runtime.networkView());
  });
  api.get('/network/health', (req, res) => {
    empty.parse(req.query);
    res.json(runtime.health());
  });
  api.get('/metrics', (req, res) => {
    empty.parse(req.query);
    const hits = runtime.details.hits + runtime.walletPages.hits,
      misses = runtime.details.misses + runtime.walletPages.misses;
    res.json({
      clients: clients(),
      rpcRequests: runtime.rpc.transport.requests,
      jupiterRequests: runtime.quotes.transport.requests,
      received: runtime.received,
      processed: runtime.history.total,
      sampledOrDropped: runtime.dropped,
      reconnects: runtime.slots.reconnects,
      cacheHitRatio: hits + misses ? hits / (hits + misses) : null,
      queueSize: runtime.queueSize,
      lastSuccessfulSample: runtime.lastSampleAt,
      rssBytes: process.memoryUsage.rss(),
    });
  });
  for (const [path, key] of [
    ['volume', 'volume'],
    ['token-flow', 'tokenFlow'],
    ['wallets', 'wallets'],
  ] as const) {
    api.get('/analytics/' + path, async (req, res) => {
      const data = await runtime.summary(range.parse(req.query).range);
      res.json(data[key]);
    });
  }
  api.get('/transactions', (req, res) => {
    const q = page.parse(req.query);
    res.json(runtime.history.page(q.limit, q.cursor, q.type, q.token));
  });
  api.get('/transactions/:signature', async (req, res) => {
    empty.parse(req.query);
    const tx = await runtime.detail(signature.parse(req.params.signature));
    if (!tx) throw new ServiceError(404, 'TRANSACTION_UNAVAILABLE');
    res.json(tx);
  });
  api.get('/wallet/:address', async (req, res) => {
    const q = z.strictObject({ limit, before: signature.optional() }).parse(req.query);
    res.json(await runtime.wallet(address.parse(req.params.address), q.limit, q.before));
  });
  app.use((_req, res) => {
    res.status(404).json({ error: 'NOT_FOUND' });
  });
  const errors: ErrorRequestHandler = (err, _req, res, _next) => {
    if (res.headersSent) {
      _next(err);
      return;
    }
    if (err instanceof z.ZodError || err instanceof URIError) {
      res.status(400).json({ error: 'INVALID_INPUT' });
      return;
    }
    if (err instanceof ServiceError) {
      res.status(err.status).json({ error: err.code });
      return;
    }
    runtime.log.error('Unhandled request error');
    res.status(500).json({ error: 'INTERNAL_ERROR' });
  };
  app.use(errors);
  return app;
}
