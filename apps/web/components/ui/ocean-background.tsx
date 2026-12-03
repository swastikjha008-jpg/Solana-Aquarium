import { GradientBackground } from "@/components/ui/oceanic-shimmer";

/**
 * Shared page background for both routes: an absolute, pointer-events-none wrapper with explicit
 * dimensions behind the content. Put it as the first child of a `relative isolate` parent.
 * `scrim` adds a light veil so dashboard text keeps strong contrast.
 */
export function OceanBackground({ scrim = false }: { scrim?: boolean }) {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 h-full w-full overflow-hidden">
      <GradientBackground className="h-full w-full" />
      {scrim && <div className="absolute inset-0 bg-water-light/35" />}
    </div>
  );
}
