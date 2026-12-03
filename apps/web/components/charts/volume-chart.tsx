"use client";

import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { useRevealOnce } from "@/hooks/use-reveal";
import { formatCompact, formatUsd } from "@/lib/utils";
import type { VolumePoint } from "@/types";

export type VolumeMetric = "txCount" | "usdVolume";

interface TipProps {
  active?: boolean;
  payload?: { value?: number }[];
  label?: string | number;
  metric: VolumeMetric;
}

function Tip({ active, payload, label, metric }: TipProps) {
  const v = payload?.[0]?.value;
  if (!active || v === undefined) return null;
  return (
    <div className="glass rounded-xl px-3 py-2 text-xs">
      <p className="font-medium text-slate">{label}</p>
      <p className="num mt-0.5 font-bold text-ocean-deep">{metric === "txCount" ? `${v.toLocaleString()} transactions` : `${formatUsd(v)} transferred`}</p>
    </div>
  );
}

export default function VolumeChart({ data, metric }: { data: VolumePoint[]; metric: VolumeMetric }) {
  const animate = useRevealOnce();
  return (
    <ResponsiveContainer width="100%" height="100%">
      <AreaChart data={data} margin={{ top: 6, right: 6, left: -12, bottom: 0 }}>
        <defs>
          <linearGradient id="volFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#2E7CC0" stopOpacity={0.45} />
            <stop offset="100%" stopColor="#7FC6E6" stopOpacity={0.02} />
          </linearGradient>
        </defs>
        <CartesianGrid stroke="#123A6B" strokeOpacity={0.12} strokeDasharray="3 5" vertical={false} />
        <XAxis dataKey="label" tick={{ fill: "#45647D", fontSize: 11 }} tickLine={false} axisLine={false} minTickGap={24} />
        <YAxis
          tick={{ fill: "#45647D", fontSize: 11 }}
          tickLine={false}
          axisLine={false}
          width={52}
          tickFormatter={(v: number) => (metric === "usdVolume" ? `$${formatCompact(v)}` : formatCompact(v))}
        />
        <Tooltip content={<Tip metric={metric} />} cursor={{ stroke: "#2E7CC0", strokeOpacity: 0.35 }} />
        <Area type="monotone" dataKey={metric} stroke="#2E7CC0" strokeWidth={2.5} fill="url(#volFill)" isAnimationActive={animate} animationDuration={900} />
      </AreaChart>
    </ResponsiveContainer>
  );
}
