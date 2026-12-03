import { Card } from "./card";
import { Legend } from "@/components/aquarium/legend";

export function LegendCard() {
  return (
    <Card title="What floats by" id="legend">
      <p className="mb-4 max-w-xl text-sm leading-relaxed text-slate">
        Each toy is one sampled transaction. SOL thresholds are configurable visual defaults that apply to native SOL
        transfers only; other tokens are sized by normalized USD value when known.
      </p>
      <Legend />
    </Card>
  );
}
