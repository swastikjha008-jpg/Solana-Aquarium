"use client";

import { memo } from "react";
import { useAquariumStore } from "@/store/aquarium-store";
import { TOKEN_LABEL, TOKEN_ORDER, TYPE_DOT, TYPE_LABEL, TYPE_ORDER } from "@/lib/labels";
import { cn } from "@/lib/utils";

function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        "flex h-8 shrink-0 items-center gap-1.5 rounded-lg border px-3 text-xs font-semibold transition focus-visible:ring-2 focus-visible:ring-ocean-blue",
        active ? "border-ocean-deep bg-ocean-deep text-white" : "border-ocean-deep/15 bg-white/60 text-ink/80 hover:border-ocean-blue hover:bg-white",
      )}
    >
      {children}
    </button>
  );
}

function FilterBarInner() {
  const filter = useAquariumStore((s) => s.filter);
  const toggleType = useAquariumStore((s) => s.toggleType);
  const toggleToken = useAquariumStore((s) => s.toggleToken);
  const clear = useAquariumStore((s) => s.clearFilters);
  const active = filter.types.length + filter.tokens.length > 0;

  return (
    <div className="thin-scroll mt-3 flex items-center gap-2 overflow-x-auto pb-1" role="group" aria-label="Filters">
      {TYPE_ORDER.map((t) => (
        <Chip key={t} active={filter.types.includes(t)} onClick={() => toggleType(t)}>
          <span className="h-2.5 w-2.5 rounded-full border border-ocean-deep/30" style={{ background: TYPE_DOT[t] }} />
          {TYPE_LABEL[t]}
        </Chip>
      ))}
      <span className="mx-1 h-5 w-px shrink-0 bg-ocean-deep/20" aria-hidden />
      {TOKEN_ORDER.map((t) => (
        <Chip key={t} active={filter.tokens.includes(t)} onClick={() => toggleToken(t)}>
          <span className="num">{TOKEN_LABEL[t]}</span>
        </Chip>
      ))}
      {active && (
        <button type="button" onClick={clear} className="shrink-0 px-2 text-xs font-semibold text-ocean-blue hover:underline">
          Clear
        </button>
      )}
    </div>
  );
}

export const FilterBar = memo(FilterBarInner);
