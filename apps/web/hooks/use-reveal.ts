"use client";

import { useEffect, useState } from "react";

/**
 * Chart reveal animation that plays once on mount and is then switched off, so live data
 * updates never restart it. Disabled entirely under prefers-reduced-motion.
 */
export function useRevealOnce(ms = 1100): boolean {
  const [animate, setAnimate] = useState(() =>
    typeof window === "undefined" ? false : !window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  useEffect(() => {
    if (!animate) return;
    const id = setTimeout(() => setAnimate(false), ms);
    return () => clearTimeout(id);
  }, [animate, ms]);
  return animate;
}
