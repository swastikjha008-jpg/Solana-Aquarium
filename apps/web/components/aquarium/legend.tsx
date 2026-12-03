import { ToyIcon } from "./toys";
import { TOY_LABEL, type ToyKind } from "./toy-svg";

const ORDER: ToyKind[] = ["ball", "duck", "ring", "large", "float", "bubbles"];

export function Legend({ compact = false }: { compact?: boolean }) {
  if (compact) {
    return (
      <ul className="pool-chip space-y-1 rounded-xl p-2.5 text-[11px] font-medium" aria-label="Pool toy legend">
        {ORDER.map((k) => (
          <li key={k} className="flex items-center gap-2">
            <ToyIcon kind={k} shadow={false} className="h-6 w-6" />
            {TOY_LABEL[k].name}
          </li>
        ))}
      </ul>
    );
  }
  return (
    <ul className="grid gap-3 sm:grid-cols-2" aria-label="Pool toy legend">
      {ORDER.map((k) => (
        <li key={k} className="glass-tile flex items-center gap-3 rounded-2xl p-3">
          <span className="grid h-14 w-14 shrink-0 place-items-center rounded-xl bg-ocean-blue/15">
            <ToyIcon kind={k} className="h-11 w-11" />
          </span>
          <span className="min-w-0">
            <span className="block text-sm font-bold text-ocean-deep">{TOY_LABEL[k].name}</span>
            <span className="block text-xs leading-snug text-slate">{TOY_LABEL[k].note}</span>
          </span>
        </li>
      ))}
    </ul>
  );
}
