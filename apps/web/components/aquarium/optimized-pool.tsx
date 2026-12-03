"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

const LazyFloatPool = dynamic(() => import("@/components/ui/lazy-float-pool"), {
  ssr: false,
  loading: () => <div className="h-full w-full animate-pulse bg-ocean-blue" aria-hidden />,
});

interface Props {
  height: number | string;
  resolution?: 256 | 512;
  className?: string;
  /** Mount immediately instead of waiting for the section to approach the viewport. */
  eager?: boolean;
  deferUntilPaint?: boolean;
}

const CAST_SRC = process.env.NEXT_PUBLIC_POOL_CAST_SRC || undefined;

/**
 * Wrapper around the untouched LazyFloatPool. All performance policy lives here:
 * client-only dynamic import, mounts only when near the viewport, stable props so the
 * WebGL context is not recreated.
 */
export function OptimizedPool({ height, resolution = 256, className, eager = false, deferUntilPaint = false }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const [mounted, setMounted] = useState(eager && !deferUntilPaint);

  useEffect(() => {
    if (!deferUntilPaint) return;
    let work = 0;
    const first = requestAnimationFrame(() => { work = requestAnimationFrame(() => setMounted(true)); });
    return () => { cancelAnimationFrame(first); cancelAnimationFrame(work); };
  }, [deferUntilPaint]);

  useEffect(() => {
    if (mounted || deferUntilPaint) return;
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      setMounted(true);
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setMounted(true);
          io.disconnect();
        }
      },
      { rootMargin: "200px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [mounted, deferUntilPaint]);

  return (
    <div ref={ref} className={cn("relative overflow-hidden bg-ocean-blue", className)} style={{ height }}>
      {mounted && (
        <LazyFloatPool
          height="100%"
          resolution={resolution}
          interactive
          touch="scroll"
          castSrc={CAST_SRC}
          className="absolute inset-0"
        />
      )}
    </div>
  );
}
