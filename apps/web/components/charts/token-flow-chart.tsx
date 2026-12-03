"use client";

import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import { useRevealOnce } from "@/hooks/use-reveal";
import { TOKEN_COLOR } from "@/lib/labels";
import { formatUsd } from "@/lib/utils";
import type { TokenFlow } from "@/types";

interface TipProps {
  active?: boolean;
  payload?: { payload?: TokenFlow }[];
}

function Tip({ active, payload }: TipProps) {
  const p = payload?.[0]?.payload;
  if (!active || !p) return null;
  return (
    <div className="glass rounded-xl px-3 py-2 text-xs">
      <p className="font-bold text-ocean-deep">{p.symbol}</p>
      <p className="num text-slate">{formatUsd(p.usdVolume)} · {p.percent.toFixed(1)}%</p>
    </div>
  );
}

export default function TokenFlowChart({ data }: { data: TokenFlow[] }) {
  const animate = useRevealOnce();
  return (
    <ResponsiveContainer width="100%" height="100%">
      <PieChart>
        <Pie data={data} dataKey="usdVolume" nameKey="symbol" innerRadius="62%" outerRadius="94%" paddingAngle={3} stroke="#F5FBFF" strokeWidth={2} isAnimationActive={animate} animationDuration={900}>
          {data.map((d) => (
            <Cell key={d.symbol} fill={TOKEN_COLOR[d.symbol] ?? "#123A6B"} />
          ))}
        </Pie>
        <Tooltip content={<Tip />} />
      </PieChart>
    </ResponsiveContainer>
  );
}
