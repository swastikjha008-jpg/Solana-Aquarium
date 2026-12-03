"use client";

import { memo, useCallback, useEffect, useRef, useState } from "react";
import { Info, Maximize2, Minimize2, Pause, Play, Tag } from "lucide-react";
import { OptimizedPool } from "./optimized-pool";
import { PoolToyEngine } from "./pool-toy-engine";
import { Legend } from "./legend";
import { FilterBar } from "./filter-bar";
import { matchesFilter, txBus, useAquariumStore } from "@/store/aquarium-store";
import { TYPE_LABEL, transactionAmount } from "@/lib/labels";
import { cn } from "@/lib/utils";
import type { QualityMode } from "@/types";

const QUALITIES: { id: QualityMode; label: string; short: string; name: string }[] = [
  { id: "performance", label: "Perf", short: "Perf", name: "Performance" },
  { id: "balanced", label: "Balanced", short: "Std", name: "Balanced" },
  { id: "high", label: "High", short: "High", name: "High" },
];

function ControlButton({ active, label, onClick, children }: { active?: boolean; label: string; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      aria-pressed={active}
      title={label}
      className={cn(
        "flex h-9 w-9 items-center justify-center rounded-lg text-slate transition hover:bg-white hover:text-ink focus-visible:ring-2 focus-visible:ring-ocean-blue max-sm:h-8 max-sm:w-8",
        active && "bg-ocean-deep text-white hover:bg-ocean-deep hover:text-white",
      )}
    >
      {children}
    </button>
  );
}

function StageInner() {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const tipRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<PoolToyEngine | null>(null);
  const [full, setFull] = useState(false);

  const connection = useAquariumStore((s) => s.connection);
  const paused = useAquariumStore((s) => s.paused);
  const showLabels = useAquariumStore((s) => s.showLabels);
  const showLegend = useAquariumStore((s) => s.showLegend);
  const quality = useAquariumStore((s) => s.quality);
  const setPaused = useAquariumStore((s) => s.setPaused);
  const toggleLabels = useAquariumStore((s) => s.toggleLabels);
  const toggleLegend = useAquariumStore((s) => s.toggleLegend);
  const setQuality = useAquariumStore((s) => s.setQuality);

  useEffect(() => {
    const canvas = canvasRef.current;
    const wrap = wrapRef.current;
    if (!canvas || !wrap) return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");

    const build = () => {
      const s = useAquariumStore.getState();
      const addr = s.walletAddress;
      return {
        quality: s.quality,
        showLabels: s.showLabels,
        paused: s.paused,
        reducedMotion: mq.matches,
        filter: (tx: Parameters<typeof matchesFilter>[0]) => matchesFilter(tx, s.filter),
        selectedId: s.selectedId,
        highlightMatch: (tx: Parameters<typeof matchesFilter>[0]) =>
          Boolean(s.highlightWallet && addr && (tx.sender === addr || tx.receiver === addr || tx.movements?.some(m => m.sender === addr || m.receiver === addr))),
      };
    };

    const engine = new PoolToyEngine(canvas, build());
    engineRef.current = engine;
    const rect = wrap.getBoundingClientRect();
    engine.resize(rect.width, rect.height);

    const ro = new ResizeObserver((entries) => {
      const r = entries[0]?.contentRect;
      if (r) engine.resize(r.width, r.height);
    });
    ro.observe(wrap);

    const io = new IntersectionObserver((entries) => engine.setVisible(entries.some((e) => e.isIntersecting)), { threshold: 0.05 });
    io.observe(wrap);

    const onVis = () => engine.setTabVisible(document.visibilityState === "visible");
    document.addEventListener("visibilitychange", onVis);
    const onMq = () => engine.setOptions({ reducedMotion: mq.matches });
    mq.addEventListener("change", onMq);

    // Seed the water with the current feed so it is not empty on arrival.
    useAquariumStore.getState().feed.slice(0, 8).reverse().forEach((t) => engine.enqueue(t));
    const offBus = txBus.on((tx) => engine.enqueue(tx));

    const offStore = useAquariumStore.subscribe((s, prev) => {
      if (
        s.quality !== prev.quality || s.showLabels !== prev.showLabels || s.paused !== prev.paused ||
        s.filter !== prev.filter || s.selectedId !== prev.selectedId ||
        s.highlightWallet !== prev.highlightWallet || s.walletAddress !== prev.walletAddress
      ) {
        engine.setOptions(build());
      }
      if (s.blockPulse !== prev.blockPulse) engine.ripple();
    });

    engine.start();
    return () => {
      offStore();
      offBus();
      mq.removeEventListener("change", onMq);
      document.removeEventListener("visibilitychange", onVis);
      io.disconnect();
      ro.disconnect();
      engine.destroy();
      engineRef.current = null;
    };
  }, []);

  useEffect(() => {
    const onFs = () => setFull(document.fullscreenElement === wrapRef.current);
    document.addEventListener("fullscreenchange", onFs);
    return () => document.removeEventListener("fullscreenchange", onFs);
  }, []);

  const toggleFull = useCallback(() => {
    const el = wrapRef.current;
    if (!el) return;
    if (document.fullscreenElement) void document.exitFullscreen();
    else void el.requestFullscreen?.();
  }, []);

  const local = (e: React.PointerEvent | React.MouseEvent) => {
    const r = wrapRef.current?.getBoundingClientRect();
    return r ? { x: e.clientX - r.left, y: e.clientY - r.top } : { x: 0, y: 0 };
  };
  const onUi = (e: React.SyntheticEvent) => (e.target as HTMLElement).closest("[data-ui]") !== null;

  const onMove = (e: React.PointerEvent) => {
    const engine = engineRef.current;
    const tip = tipRef.current;
    const wrap = wrapRef.current;
    if (!engine || !tip || !wrap) return;
    if (onUi(e)) {
      tip.style.opacity = "0";
      return;
    }
    const { x, y } = local(e);
    const hit = engine.hitTest(x, y);
    engine.focusId(hit?.id ?? null);
    wrap.style.cursor = hit ? "pointer" : "";
    if (hit) {
      tip.textContent = `${hit.token === "OTHER" ? "Token" : hit.token} · ${TYPE_LABEL[hit.type]} · ${transactionAmount(hit)}`;
      tip.style.opacity = "1";
      const w = tip.offsetWidth;
      tip.style.transform = `translate(${Math.min(Math.max(8, x + 14), wrap.clientWidth - w - 8)}px, ${Math.max(8, y - 42)}px)`;
    } else {
      tip.style.opacity = "0";
    }
  };

  const onLeave = () => {
    engineRef.current?.focusId(null);
    if (tipRef.current) tipRef.current.style.opacity = "0";
  };

  const onClick = (e: React.MouseEvent) => {
    if (onUi(e)) return;
    const { x, y } = local(e);
    const hit = engineRef.current?.hitTest(x, y);
    if (hit) useAquariumStore.getState().select(hit);
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div
        ref={wrapRef}
        role="region"
        aria-label="Interactive pool. Hover or tap a floating toy to inspect a transaction."
        onPointerMove={onMove}
        onPointerLeave={onLeave}
        onClick={onClick}
        className={cn(
          "relative isolate min-h-[340px] flex-none overflow-hidden rounded-2xl border-2 border-white/90 bg-ocean-blue xl:flex-1",
          full ? "h-screen rounded-none" : "h-[clamp(440px,62vw,640px)] xl:h-auto",
        )}
      >
        <OptimizedPool eager deferUntilPaint height="100%" resolution={quality === "high" ? 512 : 256} className="absolute inset-0" />
        <canvas ref={canvasRef} className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden />
        <div
          ref={tipRef}
          role="tooltip"
          className="pool-chip pointer-events-none absolute left-0 top-0 z-10 max-w-[80%] whitespace-nowrap rounded-lg px-2.5 py-1.5 text-xs font-medium opacity-0 transition-opacity"
        />

        <div className="pointer-events-none absolute left-3 top-3 z-10 flex flex-wrap gap-1.5" data-ui>
          <span className="pool-chip rounded-md px-2 py-1 text-[11px] font-bold uppercase tracking-wide text-ocean-deep">Sampled data</span>
          <span className="pool-chip flex items-center gap-1.5 rounded-md px-2 py-1 text-[11px] font-medium text-slate">
            <span className={cn("h-1.5 w-1.5 rounded-full", paused || connection !== "live" ? "bg-slate/60" : "animate-pulse bg-ok")} />
            {paused ? "Animation paused" : connection === "live" ? "Live mainnet" : connection}
          </span>
        </div>

        {showLegend && (
          <div className="absolute right-3 top-3 z-10 hidden sm:block" data-ui>
            <Legend compact />
          </div>
        )}

        <div data-ui className="pool-chip absolute inset-x-3 bottom-3 z-10 flex items-center justify-between gap-1 rounded-xl p-1.5 sm:gap-2">
          <div className="flex items-center gap-0.5">
            <ControlButton label={paused ? "Resume animations" : "Pause animations"} active={paused} onClick={() => setPaused(!paused)}>
              {paused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
            </ControlButton>
            <ControlButton label="Toggle transaction labels" active={showLabels} onClick={toggleLabels}>
              <Tag className="h-4 w-4" />
            </ControlButton>
            <ControlButton label="Show or hide legend" active={showLegend} onClick={toggleLegend}>
              <Info className="h-4 w-4" />
            </ControlButton>
          </div>
          <div className="flex items-center gap-0.5" role="group" aria-label="Quality mode">
            {QUALITIES.map((q) => (
              <button
                key={q.id}
                type="button"
                onClick={() => setQuality(q.id)}
                aria-pressed={quality === q.id}
                aria-label={`${q.name} quality`}
                className={cn(
                  "h-9 rounded-lg px-2.5 text-xs font-semibold text-slate transition hover:bg-white hover:text-ink focus-visible:ring-2 focus-visible:ring-ocean-blue max-sm:h-8 max-sm:px-2",
                  quality === q.id && "bg-ocean-deep text-white hover:bg-ocean-deep hover:text-white",
                )}
              >
                <span className="sm:hidden">{q.short}</span>
                <span className="hidden sm:inline">{q.label}</span>
              </button>
            ))}
          </div>
          <ControlButton label={full ? "Exit fullscreen" : "Fullscreen aquarium"} onClick={toggleFull}>
            {full ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
          </ControlButton>
        </div>
      </div>
      <FilterBar />
    </div>
  );
}

export const AquariumStage = memo(StageInner);
