"use client";

import { memo } from "react";
import { Activity, Boxes, Clock, Eye, Radio } from "lucide-react";
import { Card, Skeleton, Tag } from "./card";
import { Sparkline } from "./sparkline";
import { useAquariumStore } from "@/store/aquarium-store";
import { cn } from "@/lib/utils";

const STATUS_STYLE: Record<string, string> = {
  demo: "bg-toy-coral",
  connecting: "bg-ocean-blue animate-pulse",
  live: "bg-ok",
  reconnecting: "bg-ocean-blue animate-pulse",
  disconnected: "bg-bad",
  stale: "bg-toy-coral",
};

function Metric({ icon, label, value, spark, note }: { icon: React.ReactNode; label: string; value: string; spark?: number[]; note?: string }) {
  return (
    <div className="glass-tile flex min-w-0 flex-col justify-between rounded-2xl p-3">
      <div className="flex items-start gap-2 text-xs font-medium leading-tight text-slate">
        <span className="mt-px shrink-0 text-ocean-blue">{icon}</span>
        <span>{label}</span>
      </div>
      <p className="num mt-1.5 whitespace-nowrap text-lg font-bold leading-tight text-ocean-deep">{value}</p>
      {spark ? <Sparkline data={spark} className="mt-1.5 h-5 w-full" /> : note ? <p className="mt-1.5 text-[11px] leading-tight text-slate">{note}</p> : null}
    </div>
  );
}

function NetworkCardInner() {
  const stats = useAquariumStore((s) => s.stats);
  const connection = useAquariumStore((s) => s.connection);

  return (
    <Card title="Solana Network" className="xl:h-[680px]" right={<Tag>{connection === "demo" ? "Demo" : connection}</Tag>}>
      {!stats ? (
        <div className="space-y-3">{Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="h-20" />)}</div>
      ) : (
        <div className="grid min-h-0 flex-1 grid-cols-2 gap-3 xl:grid-cols-1 xl:grid-rows-[repeat(4,1fr)_auto]">
          <Metric icon={<Activity className="h-3.5 w-3.5" />} label="Transactions / sec" value={stats.tps?.toLocaleString() ?? "—"} spark={stats.tpsHistory} />
          <Metric icon={<Boxes className="h-3.5 w-3.5" />} label="Latest slot" value={stats.slot?.toLocaleString() ?? "—"} note="Confirmed slot" />
          <Metric icon={<Clock className="h-3.5 w-3.5" />} label="Est. slot time" value={stats.avgBlockTimeMs === null ? "—" : `${stats.avgBlockTimeMs} ms`} spark={stats.slotHistory} />
          <Metric icon={<Eye className="h-3.5 w-3.5" />} label="Observed tx (sample)" value={stats.observedTxCount.toLocaleString()} note="Sampled, not network-wide" />
          <div className="glass-tile col-span-2 flex items-center gap-2 rounded-2xl p-3 text-xs font-medium text-slate xl:col-span-1">
            <Radio className="h-3.5 w-3.5 shrink-0" />
            <span className={cn("h-2 w-2 shrink-0 rounded-full", STATUS_STYLE[connection])} />
            <span className="capitalize">{stats.updatedAt ? `Updated ${new Date(stats.updatedAt).toLocaleTimeString()}` : connection}</span>
          </div>
        </div>
      )}
    </Card>
  );
}

export const NetworkCard = memo(NetworkCardInner);
