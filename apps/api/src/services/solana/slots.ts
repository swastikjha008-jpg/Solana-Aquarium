import WebSocket from 'ws';
import { z } from 'zod';
const ack = z.object({ id: z.literal(1), result: z.int().nonnegative() });
const notification = z.object({
  method: z.literal('slotNotification'),
  params: z.object({ subscription: z.int(), result: z.object({ slot: z.int().nonnegative() }) }),
});
export class Slots {
  connected = false;
  reconnects = 0;
  lastAt: number | null = null;
  slot: number | null = null;
  private stopped = true;
  private ws?: WebSocket;
  private retry?: NodeJS.Timeout;
  private watchdog?: NodeJS.Timeout;
  private failures = 0;
  constructor(private url: string) {}
  start() {
    if (!this.stopped) return;
    this.stopped = false;
    this.connect();
  }
  private connect() {
    if (this.stopped) return;
    const ws = new WebSocket(this.url, {
      handshakeTimeout: 8000,
      maxPayload: 8192,
      perMessageDeflate: false,
    });
    this.ws = ws;
    let id: number | null = null,
      last = Date.now();
    ws.on('open', () =>
      ws.send(JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'slotSubscribe', params: [] })),
    );
    ws.on('message', (data) => {
      if (this.stopped) return;
      let value: unknown;
      try {
        value = JSON.parse(data.toString());
      } catch {
        return;
      }
      if (id === null) {
        const result = ack.safeParse(value);
        if (!result.success) {
          ws.terminate();
          return;
        }
        id = result.data.result;
        return;
      }
      const msg = notification.safeParse(value);
      if (!msg.success || msg.data.params.subscription !== id) return;
      const slot = msg.data.params.result.slot;
      if (this.slot !== null && slot <= this.slot) return;
      this.connected = true;
      this.slot = slot;
      this.lastAt = last = Date.now();
      this.failures = 0;
    });
    this.watchdog = setInterval(() => {
      if (Date.now() - last > 20000) ws.terminate();
      else if (ws.readyState === WebSocket.OPEN) ws.ping();
    }, 5000);
    ws.on('error', () => ws.terminate());
    ws.once('close', () => {
      clearInterval(this.watchdog);
      this.connected = false;
      if (this.stopped) return;
      this.reconnects++;
      this.retry = setTimeout(
        () => this.connect(),
        Math.min(30000, 500 * 2 ** Math.min(6, this.failures++)) * (0.8 + Math.random() * 0.4),
      );
    });
  }
  stop() {
    this.stopped = true;
    this.connected = false;
    clearTimeout(this.retry);
    clearInterval(this.watchdog);
    this.ws?.terminate();
  }
}
