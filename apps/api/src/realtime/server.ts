import { createServer, type IncomingMessage } from 'node:http';
import { isIP } from 'node:net';
import { Server } from 'socket.io';
import { ipKeyGenerator } from 'express-rate-limit';
import { z } from 'zod';
import { createApp } from '../app.js';
import { Runtime } from '../services/runtime.js';
import { Cache } from '../services/cache/cache.js';

export function createServerApp(runtime: Runtime) {
  const cfg = runtime.cfg,
    counts = new Map<string, number>(),
    attempts = new Cache<number>(2048);
  const http = createServer(
    { maxHeaderSize: 8192, requestTimeout: 15000, headersTimeout: 10000 },
    createApp(runtime, () => io.engine.clientsCount),
  );
  const peer = (req: IncomingMessage) => {
    const direct = req.socket.remoteAddress ?? 'unknown';
    const chain = String(req.headers['x-forwarded-for'] ?? '')
      .split(',')
      .map((x) => x.trim())
      .filter(Boolean);
    chain.push(direct);
    const ip = chain[Math.max(0, chain.length - 1 - cfg.TRUST_PROXY_HOPS)] ?? direct;
    return isIP(ip) ? ipKeyGenerator(ip) : 'unknown';
  };
  const io: Server = new Server(http, {
    serveClient: false,
    transports: ['websocket'],
    maxHttpBufferSize: 2048,
    cors: { origin: cfg.FRONTEND_URL },
    allowRequest: (req, done) => {
      const origin = req.headers.origin,
        key = peer(req),
        window = key + '/' + Math.floor(Date.now() / 60000);
      const n = (attempts.get(window) ?? 0) + 1;
      attempts.set(window, n, 60000);
      done(
        null,
        (!origin || cfg.FRONTEND_URL.includes(origin)) && n <= 40 && io.engine.clientsCount < 512,
      );
    },
  });
  io.use((socket, next) => {
    const key = peer(socket.request),
      n = counts.get(key) ?? 0;
    const auth = z
      .strictObject({ delivery: z.enum(['batch', 'single']).default('batch') })
      .safeParse(socket.handshake.auth);
    if (n >= 12 || !auth.success) {
      next(new Error('Connection refused'));
      return;
    }
    counts.set(key, n + 1);
    socket.data.delivery = auth.data.delivery;
    socket.conn.once('close', () => {
      const left = (counts.get(key) ?? 1) - 1;
      if (left) counts.set(key, left);
      else counts.delete(key);
    });
    next();
  });
  io.on('connection', (socket) => {
    void socket.join(socket.data.delivery);
    socket.emit('connection:status', runtime.status());
    socket.onAny(() => socket.disconnect(true));
  });
  return {
    http,
    io,
    start: () =>
      runtime.start((event, value) => {
        if (event === 'transaction:batch') io.to('batch').volatile.emit(event, value);
        else if (event === 'transaction:new') io.to('single').volatile.emit(event, value);
        else if (event === 'connection:status') io.emit(event, value);
        else io.volatile.emit(event, value);
      }),
    close: async () => {
      runtime.stop();
      await io.close();
    },
  };
}
