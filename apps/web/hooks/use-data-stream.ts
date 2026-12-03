"use client";

import { useEffect } from "react";
import { useAquariumStore } from "@/store/aquarium-store";
import type { DataProvider, TransactionEvent } from "@/types";

export function useDataStream() {
  useEffect(() => {
    let disposed = false;
    let stop: (() => void) | undefined;
    void import("@/lib/data/live-provider").then(({ LiveDataProvider }) => {
      if (!disposed) stop = startProvider(new LiveDataProvider());
    }).catch(() => {
      if (!disposed) useAquariumStore.getState().setConnection("disconnected");
    });
    return () => { disposed = true; stop?.(); };
  }, []);
}

function startProvider(provider: DataProvider) {
  const store = useAquariumStore.getState();
  store.setConnection("connecting");
  let cancelled = false;
  let refreshId = 0;

  const ingest = (tx: TransactionEvent) => useAquariumStore.getState().ingest(tx);
  let seedInFlight = false;
  const seed = () => {
    if (seedInFlight) return;
    seedInFlight = true;
    void provider.getRecentTransactions(24).then(txs => {
      if (!cancelled) useAquariumStore.getState().seedFeed(txs);
    }).catch(() => {}).finally(() => { seedInFlight = false; });
  };
  provider.subscribeToTransactions(ingest, store.setConnection, seed,
    () => useAquariumStore.setState(s => ({ blockPulse: s.blockPulse + 1 })));
  seed();
  const refresh = async () => {
    const id = ++refreshId;
    const range = useAquariumStore.getState().range;
    const [stats, health, volume, tokenFlow, walletActivity] = await Promise.allSettled([
      provider.getNetworkStats(), provider.getNetworkHealth(), provider.getTransactionVolume(range),
      provider.getTokenFlow(), provider.getWalletActivity(),
    ] as const);
    if (cancelled || id !== refreshId) return;
    useAquariumStore.getState().setMetrics({
      ...(stats.status === "fulfilled" && { stats: stats.value }),
      ...(health.status === "fulfilled" && { health: health.value }),
      ...(volume.status === "fulfilled" && { volume: volume.value.points, volumeSupported: volume.value.supported }),
      ...(tokenFlow.status === "fulfilled" && { tokenFlow: tokenFlow.value }),
      ...(walletActivity.status === "fulfilled" && { walletActivity: walletActivity.value }),
      metricsError: [stats, health, volume, tokenFlow, walletActivity].some(r => r.status === "rejected"),
      metricsReady: true,
    });
  };
  const refreshVisible = () => { if (document.visibilityState === "visible") void refresh(); };
  void refresh();
  const interval = setInterval(refreshVisible, 10000);
  document.addEventListener("visibilitychange", refreshVisible);
  const unsubscribe = useAquariumStore.subscribe((s, prev) => { if (s.range !== prev.range) {
    s.setMetrics({ volume: [], volumeSupported: null });
    void refresh();
  } });

  return () => {
    cancelled = true;
    clearInterval(interval);
    document.removeEventListener("visibilitychange", refreshVisible);
    unsubscribe();
    provider.unsubscribeFromTransactions(ingest);
  };
}
