"use client";

import dynamic from "next/dynamic";
import { memo, useState } from "react";
import { Card, Skeleton, Tag } from "./card";
import { useAquariumStore } from "@/store/aquarium-store";
import { TOKEN_COLOR } from "@/lib/labels";
import { cn, formatUsd } from "@/lib/utils";
import type { VolumeRange } from "@/types";
import type { VolumeMetric } from "@/components/charts/volume-chart";

const chartFallback = <Skeleton className="h-full w-full" />;
const VolumeChart = dynamic(() => import("@/components/charts/volume-chart"), { ssr: false, loading: () => chartFallback });
const TokenFlowChart = dynamic(() => import("@/components/charts/token-flow-chart"), { ssr: false, loading: () => chartFallback });
const WalletChart = dynamic(() => import("@/components/charts/wallet-chart"), { ssr: false, loading: () => chartFallback });

function Segmented<T extends string>({ value, options, onChange, label }: { value: T; options: { id: T; label: string }[]; onChange: (v: T) => void; label: string }) {
  return (
    <div className="flex rounded-xl border border-white bg-white/55 p-0.5 shadow-[inset_0_1px_0_#fff]" role="group" aria-label={label}>
      {options.map((o) => (
        <button
          key={o.id}
          type="button"
          aria-pressed={value === o.id}
          onClick={() => onChange(o.id)}
          className={cn(
            "h-7 rounded-[10px] px-2.5 text-xs font-semibold text-slate transition hover:text-ink focus-visible:ring-2 focus-visible:ring-ocean-blue",
            value === o.id && "bg-ocean-deep text-white hover:text-white",
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

function VolumeCardInner() {
  const volume = useAquariumStore((s) => s.volume);
  const supported = useAquariumStore(s => s.volumeSupported);
  const range = useAquariumStore((s) => s.range);
  const setRange = useAquariumStore((s) => s.setRange);
  const [metric, setMetric] = useState<VolumeMetric>("txCount");
  const ready = useAquariumStore(s => s.metricsReady);
  const ranges: VolumeRange[] = ["1H", "24H", "7D"];

  return (
    <Card
      id="transactions"
      title={metric === "txCount" ? "Transaction Count" : "Transfer Volume (USD)"}
      right={
        <div className="flex flex-wrap items-center justify-end gap-2">
          <Segmented<VolumeMetric> label="Metric" value={metric} onChange={setMetric} options={[{ id: "txCount", label: "Count" }, { id: "usdVolume", label: "USD" }]} />
          <Segmented<VolumeRange> label="Time range" value={range} onChange={setRange} options={ranges.map((r) => ({ id: r, label: r }))} />
        </div>
      }
    >
      <div className="min-h-56 min-w-0 flex-1 sm:min-h-64">{volume.some(point => point[metric] !== null) ? <VolumeChart data={volume} metric={metric} /> : ready && supported !== null ? <p className="py-8 text-center text-sm text-slate">{supported ? "No observed data for this metric yet." : "This range exceeds the retained live history."}</p> : chartFallback}</div>
      <p className="mt-2 text-[11px] text-slate">Sampled · coverage depends on retained live history</p>
    </Card>
  );
}
export const VolumeCard = memo(VolumeCardInner);

function TokenFlowCardInner() {
  const flow = useAquariumStore((s) => s.tokenFlow);
  const ready = useAquariumStore(s => s.metricsReady);
  return (
    <Card id="token-flow" title="Token Flow" right={<Tag>USD-normalized</Tag>}>
      {flow.length === 0 ? (
        ready ? <p className="py-8 text-center text-sm text-slate">No priced transfers observed yet.</p> : <Skeleton className="h-56" />
      ) : (
        <div className="grid min-w-0 flex-1 content-center items-center gap-5 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)]">
          <div className="mx-auto h-52 w-full max-w-[240px]">
            <TokenFlowChart data={flow} />
          </div>
          <ul className="min-w-0 space-y-2.5">
            {flow.map((f) => (
              <li key={f.symbol} className="flex min-w-0 items-center gap-2 text-xs">
                <span className="h-3 w-3 shrink-0 rounded-sm border border-ocean-deep/25" style={{ background: TOKEN_COLOR[f.symbol] ?? "#123A6B" }} />
                <span className="w-12 shrink-0 font-bold text-ocean-deep">{f.symbol}</span>
                <span className="num min-w-0 flex-1 text-slate">{formatUsd(f.usdVolume)}</span>
                <span className="num shrink-0 font-bold text-ink">{f.percent.toFixed(1)}%</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </Card>
  );
}
export const TokenFlowCard = memo(TokenFlowCardInner);

function Meter({ value, tone = "bg-ocean-blue" }: { value: number; tone?: string }) {
  return (
    <div className="h-2 overflow-hidden rounded-full bg-ocean-deep/10 shadow-[inset_0_1px_2px_rgba(18,58,107,0.15)]" role="presentation">
      <div className={cn("h-full rounded-full transition-all duration-500", tone)} style={{ width: `${Math.max(2, Math.min(100, value))}%` }} />
    </div>
  );
}

function NetworkHealthCardInner() {
  const health = useAquariumStore((s) => s.health);
  return (
    <Card id="network" title="Network Health" right={<Tag>RPC sample</Tag>}>
      {!health ? (
        <Skeleton className="h-56" />
      ) : (
        <div className="flex flex-1 flex-col justify-between gap-4 text-xs">
          <div className="flex items-center justify-between">
            <span className="font-medium text-slate">RPC availability</span>
            <span className={cn("flex items-center gap-1.5 font-bold", health.rpcAvailable ? "text-ok" : "text-bad")}>
              <span className={cn("h-2 w-2 rounded-full", health.rpcAvailable ? "bg-ok" : "bg-bad")} />
              {health.status === "degraded" ? "Degraded" : health.status === "unknown" ? "Unknown" : health.rpcAvailable ? "Available" : "Unavailable"}
            </span>
          </div>
          <div>
            <div className="mb-1.5 flex justify-between"><span className="font-medium text-slate">RPC latency</span><span className="num font-bold text-ocean-deep">{health.rpcLatencyMs === null ? "—" : `${health.rpcLatencyMs} ms`}</span></div>
            {health.rpcLatencyMs !== null && <Meter value={100 - Math.min(100, health.rpcLatencyMs / 3)} />}
          </div>
          <div>
            <div className="mb-1.5 flex justify-between"><span className="font-medium text-slate">Tx success rate (sample)</span><span className="num font-bold text-ocean-deep">{health.successRate === null ? "—" : `${health.successRate.toFixed(1)}%`}</span></div>
            {health.successRate !== null && <Meter value={health.successRate} tone="bg-ok" />}
          </div>
          <div className="flex justify-between"><span className="font-medium text-slate">Latest slot update</span><span className="num font-bold text-ocean-deep">{health.lastSlotUpdateMs === null ? "—" : `${(health.lastSlotUpdateMs / 1000).toFixed(1)} s ago`}</span></div>
          <div className="flex justify-between"><span className="font-medium text-slate">Validators</span><span className="text-slate">{health.validatorCount ?? "Not available"}</span></div>
          <p className="glass-tile rounded-xl p-2.5 text-[11px] leading-relaxed text-slate">RPC reachability alone does not describe overall Solana network health.</p>
        </div>
      )}
    </Card>
  );
}
export const NetworkHealthCard = memo(NetworkHealthCardInner);

function WalletActivityCardInner() {
  const wa = useAquariumStore((s) => s.walletActivity);
  const wallet = useAquariumStore((s) => s.walletAddress);
  const feed = useAquariumStore((s) => s.feed);
  const highlight = useAquariumStore((s) => s.highlightWallet);
  const toggleHighlight = useAquariumStore((s) => s.toggleHighlightWallet);
  const mine = wallet ? feed.filter((t) => t.sender === wallet || t.receiver === wallet || t.movements?.some(m => m.sender === wallet || m.receiver === wallet)).length : 0;

  return (
    <Card id="wallets" title="Wallet Activity" right={<Tag>Public data · sampled</Tag>}>
      {!wa ? (
        <Skeleton className="h-56" />
      ) : (
        <div className="grid min-w-0 flex-1 gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)]">
          <dl className="grid grid-cols-2 content-start gap-3 text-xs">
            {[
              ["Observed active wallets", wa.activeWallets],
              ["Unique observed addresses", wa.uniqueAddresses],
              ["Incoming transfers", wa.incoming],
              ["Outgoing transfers", wa.outgoing],
            ].map(([k, v]) => (
              <div key={k as string} className="glass-tile rounded-2xl p-3">
                <dt className="font-medium leading-tight text-slate">{k}</dt>
                <dd className="num mt-1 text-lg font-bold text-ocean-deep">{(v as number).toLocaleString()}</dd>
              </div>
            ))}
            <div className="glass-tile col-span-2 rounded-2xl p-3">
              {wallet ? (
                <div className="flex items-center justify-between gap-2">
                  <span className="font-medium text-slate">Your wallet in this sample: <span className="num font-bold text-ocean-deep">{mine}</span></span>
                  <button
                    type="button"
                    onClick={toggleHighlight}
                    aria-pressed={highlight}
                    className={cn("rounded-lg border px-3 py-1 text-[11px] font-semibold", highlight ? "border-ok bg-ok text-white" : "border-ocean-deep/20 text-slate hover:text-ink")}
                  >
                    Highlight matches
                  </button>
                </div>
              ) : (
                <span className="text-slate">Connect a wallet to highlight its transactions (optional).</span>
              )}
            </div>
          </dl>
          <div className="h-52 min-w-0 lg:h-auto lg:min-h-52">
            <WalletChart data={wa.buckets} />
          </div>
        </div>
      )}
    </Card>
  );
}
export const WalletActivityCard = memo(WalletActivityCardInner);
