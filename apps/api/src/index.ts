import pino from 'pino';
import { config } from './config/env.js';
import { Runtime } from './services/runtime.js';
import { createServerApp } from './realtime/server.js';

const cfg = config();
const log = pino({ level: cfg.LOG_LEVEL });
const server = createServerApp(new Runtime(cfg, log));
server.http.listen(cfg.PORT, '0.0.0.0', () => {
  log.info({ port: cfg.PORT }, 'Aquarium API listening');
  server.start();
});
let stopping = false;
async function shutdown() {
  if (stopping) return;
  stopping = true;
  const deadline = setTimeout(() => process.exit(1), 10000).unref();
  await server.close();
  clearTimeout(deadline);
}
process.once('SIGINT', shutdown);
process.once('SIGTERM', shutdown);
