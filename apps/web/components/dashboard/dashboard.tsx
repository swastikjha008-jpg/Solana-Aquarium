"use client";

import { useAquariumStore } from "@/store/aquarium-store";
import { useDataStream } from "@/hooks/use-data-stream";
import { DashboardNavbar } from "./dashboard-navbar";
import { NetworkCard } from "./network-card";
import { RecentTransactions } from "./recent-transactions";
import { NetworkHealthCard, TokenFlowCard, VolumeCard, WalletActivityCard } from "./analytics-cards";
import { LegendCard } from "./legend-card";
import { Card, Tag } from "./card";
import { AquariumStage } from "@/components/aquarium/aquarium-stage";
import { TxDrawer } from "@/components/aquarium/tx-drawer";
import { OceanBackground } from "@/components/ui/ocean-background";

export function Dashboard() {
  useDataStream();
  const metricsError = useAquariumStore(s => s.metricsError);
  return (
    <div className="relative isolate min-h-svh">
      <OceanBackground scrim />
      <DashboardNavbar />
      <main className="mx-auto w-full max-w-[1680px] px-4 pb-10 pt-8 sm:px-6">
        <header className="mb-6 flex flex-col gap-2 sm:mb-8 sm:flex-row sm:items-end sm:justify-between">
          <h1 className="display display-shadow" style={{ fontSize: "clamp(44px, 6vw, 88px)" }}>
            The Aquarium
          </h1>
          <p className="max-w-md text-sm leading-relaxed text-ink/80 sm:pb-2 sm:text-right">
            Explore the movement of Solana, one transaction at a time.
          </p>
        </header>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-6 xl:grid-cols-12 xl:gap-5">
          {/* Row 1 */}
          <div className="min-w-0 md:order-2 md:col-span-3 xl:order-none xl:col-span-2 [&>section]:h-full">
            <NetworkCard />
          </div>
          <div id="overview" className="order-first min-w-0 scroll-mt-24 md:order-1 md:col-span-6 xl:order-none xl:col-span-7">
            <Card title="Aquarium" className="xl:h-[680px]" right={<Tag>Hover or tap a toy</Tag>}>
              <AquariumStage />
            </Card>
          </div>
          <div className="min-w-0 md:order-3 md:col-span-3 xl:order-none xl:col-span-3">
            <RecentTransactions />
          </div>

          {/* Row 2 */}
          <div className="order-4 min-w-0 md:col-span-6 xl:col-span-5 [&>section]:h-full"><VolumeCard /></div>
          <div className="order-5 min-w-0 md:col-span-3 xl:col-span-4 [&>section]:h-full"><TokenFlowCard /></div>
          <div className="order-6 min-w-0 md:col-span-3 xl:col-span-3 [&>section]:h-full"><NetworkHealthCard /></div>

          {/* Row 3 */}
          <div className="order-7 min-w-0 md:col-span-6 xl:col-span-7 [&>section]:h-full"><WalletActivityCard /></div>
          <div className="order-8 min-w-0 md:col-span-6 xl:col-span-5 [&>section]:h-full"><LegendCard /></div>
        </div>
        <p className="mt-8 text-center text-xs text-slate">
          {metricsError ? "Some live metrics are temporarily unavailable. " : ""}Sampled Solana mainnet data. Independent project, not affiliated with Solana.
        </p>
      </main>
      <TxDrawer />
    </div>
  );
}
