/**
 * Oceanic Shimmer — GradientBackground.
 *
 * NOTE: the original supplied `oceanic-shimmer.tsx` was not included with the request, so this is an
 * original stand-in built from its description: layered radial gradients plus a static grain texture,
 * with an inline `position: relative` style. To use your original, overwrite this file keeping the
 * `GradientBackground` export and its `className` prop; <OceanBackground/> needs nothing else.
 *
 * Static (no animated gradient loops). Unique SVG filter ids so several instances can coexist.
 */
import { useId } from "react";

interface Props {
  className?: string;
  children?: React.ReactNode;
}

export function GradientBackground({ className, children }: Props) {
  const uid = useId().replace(/:/g, "");
  const grain = `shimmer-grain-${uid}`;
  return (
    <div
      className={className}
      style={{
        position: "relative",
        overflow: "hidden",
        background: [
          "radial-gradient(900px 520px at 12% -4%, rgba(255,255,255,0.95), transparent 62%)",
          "radial-gradient(760px 520px at 88% 6%, rgba(94,217,230,0.55), transparent 64%)",
          "radial-gradient(1100px 700px at 50% 38%, rgba(127,198,230,0.65), transparent 70%)",
          "radial-gradient(900px 600px at 0% 70%, rgba(46,124,192,0.38), transparent 66%)",
          "radial-gradient(900px 620px at 100% 92%, rgba(46,124,192,0.45), transparent 66%)",
          "linear-gradient(180deg, #EAF7FB 0%, #BFE3F3 45%, #7FC6E6 100%)",
        ].join(","),
      }}
    >
      <svg aria-hidden className="pointer-events-none absolute inset-0 h-full w-full opacity-[0.22] mix-blend-soft-light">
        <filter id={grain} x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency="0.8" numOctaves="2" stitchTiles="stitch" />
          <feColorMatrix type="saturate" values="0" />
        </filter>
        <rect width="100%" height="100%" filter={`url(#${grain})`} />
      </svg>
      {children}
    </div>
  );
}

export default GradientBackground;
