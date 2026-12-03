"use client";

import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { useRevealOnce } from "@/hooks/use-reveal";
import type { WalletActivity } from "@/types";

interface TipProps {
  active?: boolean;
  label?: string | number;
  payload?: { value?: number; name?: string; color?: string }[];
}

function Tip({ active, payload, label }: TipProps) {
  if (!active || !payload?.length) return null;
  return (
    <div className="glass rounded-xl px-3 py-2 text-xs">
      <p className="font-medium text-slate">{label} ago</p>
      {payload.map((p) => (
        <p key={p.name} className="num font-bold" style={{ color: p.name === "Incoming" ? "#2E7CC0" : "#123A6B" }}>
          {p.name}: {p.value}
        </p>
      ))}
    </div>
  );
}

interface ShapeProps {
  x?: number;
  y?: number;
  width?: number;
  height?: number;
}

/** Extruded bar: darker offset "side" behind a rounded face with a top highlight. */
function Extruded({ x = 0, y = 0, width = 0, height = 0, face, side }: ShapeProps & { face: string; side: string }) {
  if (height <= 0 || width <= 0) return null;
  const w = Math.max(width - 3, 1);
  return (
    <g>
      <rect x={x + 3} y={y + 3} width={w} height={Math.max(height - 3, 1)} rx={4} fill={side} opacity={0.5} />
      <rect x={x} y={y} width={w} height={height} rx={4} fill={face} />
      <rect x={x + 1.5} y={y + 1.5} width={Math.max(w - 3, 1)} height={Math.min(5, height)} rx={2} fill="#fff" opacity={0.35} />
    </g>
  );
}

export default function WalletChart({ data }: { data: WalletActivity["buckets"] }) {
  const animate = useRevealOnce();
  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={data} margin={{ top: 4, right: 6, left: 0, bottom: 0 }} barGap={2}>
        <CartesianGrid stroke="#123A6B" strokeOpacity={0.12} strokeDasharray="3 5" vertical={false} />
        <XAxis dataKey="label" tick={{ fill: "#45647D", fontSize: 11 }} tickLine={false} axisLine={false} interval="preserveStartEnd" />
        <YAxis tick={{ fill: "#45647D", fontSize: 11 }} tickLine={false} axisLine={false} width={34} />
        <Tooltip content={<Tip />} cursor={{ fill: "rgba(46,124,192,0.08)" }} />
        <Bar dataKey="incoming" name="Incoming" isAnimationActive={animate} animationDuration={800} shape={(p: unknown) => <Extruded {...(p as ShapeProps)} face="#2E7CC0" side="#123A6B" />} />
        <Bar dataKey="outgoing" name="Outgoing" isAnimationActive={animate} animationDuration={800} shape={(p: unknown) => <Extruded {...(p as ShapeProps)} face="#7FC6E6" side="#2E7CC0" />} />
      </BarChart>
    </ResponsiveContainer>
  );
}
