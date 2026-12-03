import type { QualityMode, TransactionEvent } from "@/types";
import { toySvgString, type ToyKind } from "./toy-svg";

/**
 * PoolToyEngine: pure Canvas 2D overlay. Animation state lives here, never in React state.
 *
 * Layers drawn on ONE transparent canvas (the original WebGL pool underneath is untouched):
 *   1. soft shadows + ripples   2. cached toy sprites   3. selection / wallet outlines and labels
 * Interaction is handled by the stage container; this canvas is pointer-events: none.
 */

/** Configurable visualization defaults (NOT financial definitions of a "whale"). */
export const SOL_THRESHOLDS = { duck: 1, ring: 10, large: 100 } as const;

export interface ToySpec {
  kind: ToyKind;
  /** CSS px */
  size: number;
}

const clamp01 = (n: number) => Math.min(1, Math.max(0, n));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/**
 * Map a transaction to a toy. SOL thresholds apply only to verified native SOL transfers.
 * Non-SOL activity uses normalized USD value (bounded log scale) or a standard size when unknown.
 * Raw amounts of unrelated tokens are never compared.
 */
export function toyFor(tx: TransactionEvent): ToySpec {
  if (tx.type === "failed") return { kind: "bubbles", size: 26 };
  if (tx.exactAmount === null) return { kind: "float", size: 36 };
  const nativeSol = tx.movements?.length === 1 && tx.movements[0].asset === "native";
  if (nativeSol) {
    const a = Math.max(Number(tx.exactAmount), 0.0001);
    const l = Math.log10(a);
    if (a < SOL_THRESHOLDS.duck) return { kind: "ball", size: lerp(18, 26, clamp01((l + 2) / 2)) };
    if (a < SOL_THRESHOLDS.ring) return { kind: "duck", size: lerp(26, 38, clamp01(l)) };
    if (a < SOL_THRESHOLDS.large) return { kind: "ring", size: lerp(38, 54, clamp01(l - 1)) };
    return { kind: "large", size: lerp(54, 78, clamp01((l - 2) / 2.5)) };
  }
  if (tx.type === "large_transfer") return { kind: "float", size: 50 };
  if (tx.usdValue !== undefined && tx.usdValue > 0) {
    return { kind: "float", size: lerp(28, 46, clamp01((Math.log10(tx.usdValue) - 0.5) / 5)) };
  }
  return { kind: "float", size: 36 };
}

/* ------------------------------ sprite cache ------------------------------ */

const SPRITE_PX = 192;
const sprites = new Map<ToyKind, HTMLCanvasElement>();
let spritePromise: Promise<void> | null = null;

/** Rasterize every toy once, then reuse. Idempotent and shared by all engines. */
export function loadToySprites(): Promise<void> {
  if (spritePromise) return spritePromise;
  const kinds: ToyKind[] = ["ball", "duck", "ring", "large", "float"];
  spritePromise = Promise.all(
    kinds.map(
      (k) =>
        new Promise<void>((resolve) => {
          const img = new Image();
          img.onload = () => {
            const c = document.createElement("canvas");
            c.width = SPRITE_PX;
            c.height = SPRITE_PX;
            c.getContext("2d")?.drawImage(img, 0, 0, SPRITE_PX, SPRITE_PX);
            sprites.set(k, c);
            resolve();
          };
          img.onerror = () => resolve();
          img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(toySvgString(k))}`;
        }),
    ),
  ).then(() => undefined);
  return spritePromise;
}

/* --------------------------------- engine --------------------------------- */

const ENTER = 0;
const ALIVE = 1;
const EXIT = 2;

interface Toy {
  active: boolean;
  tx: TransactionEvent | null;
  kind: ToyKind;
  size: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  spin: number;
  phase: number;
  alpha: number;
  scale: number;
  state: number;
  age: number;
  ttl: number;
}

interface Ripple { active: boolean; x: number; y: number; r: number; max: number; a: number }

export interface EngineOptions {
  quality: QualityMode;
  showLabels: boolean;
  paused: boolean;
  reducedMotion: boolean;
  filter: (tx: TransactionEvent) => boolean;
  selectedId: string | null;
  highlightMatch: (tx: TransactionEvent) => boolean;
}

const QUALITY = {
  performance: { toys: 0.6, dpr: 1, ripples: false },
  balanced: { toys: 1, dpr: 1.5, ripples: true },
  high: { toys: 1.15, dpr: 2, ripples: true },
} as const;

const rnd = (a: number, b: number) => a + Math.random() * (b - a);

export class PoolToyEngine {
  private ctx: CanvasRenderingContext2D;
  private w = 0;
  private h = 0;
  private dpr = 1;
  private raf = 0;
  private last = 0;
  private running = false;
  private visible = true;
  private tabVisible = true;
  private pool: Toy[] = [];
  private ripples: Ripple[] = Array.from({ length: 10 }, () => ({ active: false, x: 0, y: 0, r: 0, max: 0, a: 0 }));
  private queue: TransactionEvent[] = [];
  private spawnClock = 0;
  private time = 0;
  private hoverId: string | null = null;
  private readonly maxQueue = 24;
  private monoFamily = "monospace";
  opts: EngineOptions;

  constructor(private canvas: HTMLCanvasElement, opts: EngineOptions) {
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("2D canvas unavailable");
    this.ctx = ctx;
    this.opts = opts;
    for (let i = 0; i < 24; i++) this.pool.push(this.blank());
    const fam = getComputedStyle(canvas).getPropertyValue("--font-jetbrains").trim();
    if (fam) this.monoFamily = fam;
    void loadToySprites();
  }

  private blank(): Toy {
    return { active: false, tx: null, kind: "ball", size: 24, x: 0, y: 0, vx: 0, vy: 0, rot: 0, spin: 0, phase: 0, alpha: 0, scale: 1, state: ENTER, age: 0, ttl: 30 };
  }

  private get q() {
    return QUALITY[this.opts.quality];
  }
  private get maxToys() {
    const base = this.w < 640 ? 7 : 14;
    return Math.max(3, Math.round(base * this.q.toys));
  }

  /** Safe water area: away from walls, the badges at the top and the control bar at the bottom. */
  private bounds() {
    // Real pool walls sit at max(16, min(W,H) * 0.075) (see poolLayout in lazy-float-pool.tsx).
    const wall = Math.max(16, Math.min(this.w, this.h) * 0.075) + 12;
    const sideX = Math.max(24, this.w * 0.06, wall);
    return { l: sideX, r: this.w - sideX, t: Math.max(56, wall), b: this.h - Math.max(84, wall) };
  }

  resize(w: number, h: number) {
    this.w = w;
    this.h = h;
    this.applyDpr();
  }

  applyDpr() {
    this.dpr = Math.min(window.devicePixelRatio || 1, this.q.dpr);
    this.canvas.width = Math.max(1, Math.floor(this.w * this.dpr));
    this.canvas.height = Math.max(1, Math.floor(this.h * this.dpr));
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
  }

  setOptions(o: Partial<EngineOptions>) {
    const qChanged = o.quality !== undefined && o.quality !== this.opts.quality;
    this.opts = { ...this.opts, ...o };
    if (qChanged) this.applyDpr();
  }

  setVisible(v: boolean) {
    this.visible = v;
    this.sync();
  }
  setTabVisible(v: boolean) {
    this.tabVisible = v;
    this.sync();
  }
  private sync() {
    const should = this.visible && this.tabVisible;
    if (should && !this.running) {
      this.running = true;
      this.last = performance.now();
      this.raf = requestAnimationFrame(this.frame);
    } else if (!should && this.running) {
      this.running = false;
      cancelAnimationFrame(this.raf);
    }
  }
  start() {
    this.sync();
  }
  destroy() {
    this.running = false;
    cancelAnimationFrame(this.raf);
    this.queue.length = 0;
    this.pool.forEach((t) => {
      t.active = false;
      t.tx = null;
    });
  }

  /** Bursts are sampled: events queue up and are drained at a bounded rate. */
  enqueue(tx: TransactionEvent) {
    this.queue.push(tx);
    if (this.queue.length > this.maxQueue) this.queue.shift();
  }

  ripple(x?: number, y?: number, max = rnd(80, 150)) {
    if (!this.q.ripples) return;
    const r = this.ripples.find((p) => !p.active);
    if (!r) return;
    const b = this.bounds();
    r.active = true;
    r.x = x ?? rnd(b.l, b.r);
    r.y = y ?? rnd(b.t, b.b);
    r.r = 4;
    r.max = max;
    r.a = 0.5;
  }

  focusId(id: string | null) {
    this.hoverId = id;
  }

  private spawn(tx: TransactionEvent) {
    const live = this.pool.filter((t) => t.active && t.kind !== "bubbles" && t.state !== EXIT);
    if (tx.type !== "failed" && live.length >= this.maxToys) {
      const victim = live.filter((t) => t.tx?.id !== this.opts.selectedId).sort((a, b) => b.age - a.age)[0];
      if (victim) victim.state = EXIT;
    }
    const t = this.pool.find((p) => !p.active);
    if (!t) return;
    const spec = toyFor(tx);
    const b = this.bounds();
    // Pick the free spot (best of a few candidates) to avoid piling toys on each other.
    let bx = rnd(b.l, b.r);
    let by = rnd(b.t, b.b);
    let best = -1;
    for (let i = 0; i < 8; i++) {
      const cx = rnd(b.l, b.r);
      const cy = rnd(b.t, b.b);
      let d = Infinity;
      for (const o of this.pool) if (o.active) d = Math.min(d, Math.hypot(o.x - cx, o.y - cy) - o.size / 2);
      if (d > best) {
        best = d;
        bx = cx;
        by = cy;
      }
    }
    t.active = true;
    t.tx = tx;
    t.kind = spec.kind;
    t.size = spec.size;
    t.x = bx;
    t.y = by;
    t.vx = rnd(-6, 6);
    t.vy = spec.kind === "bubbles" ? -rnd(8, 14) : rnd(-6, 6);
    t.rot = rnd(0, Math.PI * 2);
    t.spin = rnd(-0.2, 0.2);
    t.phase = rnd(0, 100);
    t.alpha = 0;
    t.scale = 0.6;
    t.state = ENTER;
    t.age = 0;
    t.ttl = spec.kind === "bubbles" ? 7 : rnd(26, 40);
    this.ripple(bx, by, spec.size * 2.4 + 20);
  }

  private frame = (now: number) => {
    if (!this.running) return;
    const dt = Math.min(0.05, (now - this.last) / 1000);
    this.last = now;
    if (!this.opts.paused) this.update(dt);
    this.draw();
    this.raf = requestAnimationFrame(this.frame);
  };

  private update(dt: number) {
    const calm = this.opts.reducedMotion ? 0.35 : 1;
    this.time += dt;
    this.spawnClock += dt;
    if (this.spawnClock > 0.3 && this.queue.length) {
      this.spawnClock = 0;
      const tx = this.queue.shift();
      if (tx) this.spawn(tx);
    }
    const b = this.bounds();
    const act = this.pool.filter((t) => t.active);

    for (const t of act) {
      const selected = t.tx?.id === this.opts.selectedId;
      if (!selected) t.age += dt;
      t.phase += dt;

      if (t.state === ENTER) {
        t.alpha = Math.min(1, t.alpha + dt / 0.7);
        t.scale = 0.6 + 0.4 * t.alpha;
        if (t.alpha >= 1) t.state = ALIVE;
      }
      if (t.age > t.ttl && t.state !== EXIT) t.state = EXIT;
      if (t.state === EXIT) {
        t.alpha -= dt / 1.4;
        if (t.alpha <= 0) {
          t.active = false;
          t.tx = null;
          continue;
        }
      }

      if (t.kind === "bubbles") {
        t.y -= 10 * dt * calm;
        t.x += Math.sin(t.phase * 1.4) * 6 * dt;
        t.alpha = Math.min(t.alpha, 1 - clamp01((t.age - t.ttl * 0.55) / (t.ttl * 0.45)));
        continue;
      }

      // Gentle wandering push (slowly varying direction), heavier toys drift slower.
      const heft = 1 / (0.6 + t.size / 60);
      const ang = Math.sin(t.phase * 0.21) * 3 + Math.cos(t.phase * 0.13 + t.size) * 2;
      let ax = Math.cos(ang) * 7 * heft;
      let ay = Math.sin(ang) * 7 * heft;

      // Soft wall avoidance.
      const m = 40 + t.size / 2;
      if (t.x < b.l + m) ax += (b.l + m - t.x) * 1.2;
      if (t.x > b.r - m) ax -= (t.x - (b.r - m)) * 1.2;
      if (t.y < b.t + m) ay += (b.t + m - t.y) * 1.2;
      if (t.y > b.b - m) ay -= (t.y - (b.b - m)) * 1.2;

      // Soft separation from nearby toys (no bouncing).
      for (const o of act) {
        if (o === t || o.kind === "bubbles") continue;
        const dx = t.x - o.x;
        const dy = t.y - o.y;
        const min = (t.size + o.size) * 0.55;
        const d2 = dx * dx + dy * dy;
        if (d2 < min * min && d2 > 0.01) {
          const d = Math.sqrt(d2);
          const push = (min - d) * 3;
          ax += (dx / d) * push;
          ay += (dy / d) * push;
        }
      }

      t.vx = (t.vx + ax * dt * calm) * Math.exp(-0.7 * dt);
      t.vy = (t.vy + ay * dt * calm) * Math.exp(-0.7 * dt);
      const max = 22 * heft;
      const sp = Math.hypot(t.vx, t.vy);
      if (sp > max) {
        t.vx = (t.vx / sp) * max;
        t.vy = (t.vy / sp) * max;
      }
      t.x = Math.min(b.r, Math.max(b.l, t.x + t.vx * dt * calm));
      t.y = Math.min(b.b, Math.max(b.t, t.y + t.vy * dt * calm));
      t.spin += (Math.sin(t.phase * 0.3 + t.size) * 0.22 - t.spin) * Math.min(1, dt * 0.5);
      t.rot += t.spin * dt * calm;
    }

    for (const r of this.ripples) {
      if (!r.active) continue;
      r.r += dt * 55 * calm;
      r.a = 0.5 * (1 - r.r / r.max);
      if (r.r >= r.max) r.active = false;
    }
  }

  private dim(t: Toy) {
    return t.tx && this.opts.filter(t.tx) ? 1 : 0.14;
  }

  private draw() {
    const c = this.ctx;
    c.clearRect(0, 0, this.w, this.h);

    // Layer 1: ripples
    c.lineWidth = 1.5;
    c.strokeStyle = "#fff";
    for (const r of this.ripples) {
      if (!r.active) continue;
      c.globalAlpha = Math.max(0, r.a);
      c.beginPath();
      c.arc(r.x, r.y, r.r, 0, Math.PI * 2);
      c.stroke();
    }

    const toys = this.pool.filter((t) => t.active && t.tx);

    // Layer 1: shadows
    for (const t of toys) {
      if (t.kind === "bubbles") continue;
      const a = Math.max(0, t.alpha) * this.dim(t);
      if (a < 0.02) continue;
      const bob = Math.sin(t.phase * 1.3);
      const off = t.size * (0.1 + 0.025 * bob);
      const s = t.size * t.scale;
      c.save();
      c.translate(t.x + off * 0.7, t.y + off);
      c.rotate(t.rot);
      c.globalAlpha = a * 0.26;
      c.fillStyle = "#06243d";
      c.beginPath();
      if (t.kind === "ring") {
        c.arc(0, 0, s * 0.32, 0, Math.PI * 2);
        c.lineWidth = s * 0.24;
        c.strokeStyle = "#06243d";
        c.stroke();
      } else if (t.kind === "ball") {
        c.arc(0, 0, s * 0.44, 0, Math.PI * 2);
        c.fill();
      } else if (t.kind === "duck") {
        c.ellipse(0, s * 0.08, s * 0.25, s * 0.38, 0, 0, Math.PI * 2);
        c.fill();
      } else if (t.kind === "large") {
        const rr = c as CanvasRenderingContext2D & { roundRect?: (...a: number[]) => void };
        if (rr.roundRect) rr.roundRect(-s * 0.26, -s * 0.47, s * 0.52, s * 0.94, s * 0.08);
        else c.ellipse(0, 0, s * 0.26, s * 0.47, 0, 0, Math.PI * 2);
        c.fill();
      } else {
        const rr = c as CanvasRenderingContext2D & { roundRect?: (...a: number[]) => void };
        if (rr.roundRect) rr.roundRect(-s * 0.35, -s * 0.42, s * 0.7, s * 0.84, s * 0.1);
        else c.ellipse(0, 0, s * 0.35, s * 0.42, 0, 0, Math.PI * 2);
        c.fill();
      }
      c.restore();
    }

    // Layer 2: sprites
    for (const t of toys) {
      const a = Math.max(0, t.alpha) * this.dim(t);
      if (a < 0.02) continue;
      const bob = 1 + 0.03 * Math.sin(t.phase * 1.3);
      const s = t.size * t.scale * bob;
      c.save();
      c.translate(t.x, t.y);
      if (t.kind === "bubbles") {
        c.globalAlpha = a;
        c.fillStyle = "rgba(245,155,124,0.28)";
        c.strokeStyle = "#F59B7C";
        c.lineWidth = 1.6;
        const parts: [number, number, number][] = [[0, 0, 7], [10, -11, 4.2], [-7, -19, 2.8]];
        for (const [dx, dy, r] of parts) {
          c.beginPath();
          c.arc(dx + Math.sin(t.phase * 1.4 + dy) * 1.2, dy, r, 0, Math.PI * 2);
          c.fill();
          c.stroke();
        }
      } else {
        const sp = sprites.get(t.kind);
        c.rotate(t.rot);
        c.globalAlpha = a;
        if (sp) c.drawImage(sp, -s / 2, -s / 2, s, s);
      }
      c.restore();
    }

    // Layer 3: outlines + labels
    for (const t of toys) {
      const a = Math.max(0, t.alpha) * this.dim(t);
      if (a < 0.05 || !t.tx) continue;
      const wallet = this.opts.highlightMatch(t.tx);
      const selected = t.tx.id === this.opts.selectedId;
      const hover = t.tx.id === this.hoverId;
      const r = this.hitRadius(t) - 3;
      if (selected || hover || wallet) {
        c.save();
        c.globalAlpha = a;
        c.lineWidth = selected ? 3 : 2;
        c.strokeStyle = wallet && !selected ? "#F8D34F" : "#FFFFFF";
        if (!selected) c.setLineDash([5, 4]);
        c.beginPath();
        c.arc(t.x, t.kind === "bubbles" ? t.y - 10 : t.y, r, 0, Math.PI * 2);
        c.stroke();
        c.restore();
      }
      if (this.opts.showLabels || selected || hover) {
        c.save();
        c.globalAlpha = a * 0.95;
        c.font = `500 10px ${this.monoFamily}`;
        c.textAlign = "center";
        c.lineJoin = "round";
        c.lineWidth = 3;
        c.strokeStyle = "rgba(6,36,61,0.75)";
        c.fillStyle = "#FFFFFF";
        const label = t.tx.token === "OTHER" ? "TKN" : t.tx.token;
        const ly = (t.kind === "bubbles" ? t.y - 10 : t.y) - r - 5;
        c.strokeText(label, t.x, ly);
        c.fillText(label, t.x, ly);
        c.restore();
      }
    }
    c.globalAlpha = 1;
  }

  /** Touch-friendly: never smaller than a comfortable tap target. */
  private hitRadius(t: Toy) {
    return Math.max(t.size / 2 + 5, 17);
  }

  hitTest(x: number, y: number): TransactionEvent | null {
    let best: TransactionEvent | null = null;
    let bestD = Infinity;
    for (const t of this.pool) {
      if (!t.active || !t.tx || t.alpha < 0.3 || this.dim(t) < 1) continue;
      const cy = t.kind === "bubbles" ? t.y - 10 : t.y;
      const d = Math.hypot(t.x - x, cy - y);
      if (d < this.hitRadius(t) && d < bestD) {
        best = t.tx;
        bestD = d;
      }
    }
    return best;
  }

  positionOf(id: string): { x: number; y: number } | null {
    const t = this.pool.find((p) => p.active && p.tx?.id === id);
    return t ? { x: t.x, y: t.y } : null;
  }

  hasEntity(id: string) {
    return this.pool.some((p) => p.active && p.tx?.id === id);
  }
}
