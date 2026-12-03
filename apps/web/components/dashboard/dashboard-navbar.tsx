"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { Wallet } from "lucide-react";
import { Logo } from "@/components/branding/logo";
import { Button } from "@/components/ui/button";
import { useAquariumStore } from "@/store/aquarium-store";
import { cn } from "@/lib/utils";

const WalletNav = dynamic(() => import("@/components/wallet/wallet-nav"), {
  ssr: false,
  loading: () => (
    <Button variant="wallet" disabled>
      <Wallet className="h-4 w-4" /> <span className="hidden sm:inline">Connect Wallet</span>
    </Button>
  ),
});

const LINKS = [
  { href: "#overview", label: "Overview" },
  { href: "#transactions", label: "Transactions" },
  { href: "#token-flow", label: "Token Flow" },
  { href: "#network", label: "Network" },
];

const DOT: Record<string, string> = {
  demo: "bg-toy-coral",
  connecting: "bg-ocean-blue animate-pulse",
  live: "bg-ok",
  reconnecting: "bg-ocean-blue animate-pulse",
  disconnected: "bg-bad",
  stale: "bg-toy-coral",
};

export function DashboardNavbar() {
  const connection = useAquariumStore((s) => s.connection);
  return (
    <header className="sticky top-0 z-40 border-b border-white/70 bg-frost/70 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-[1680px] items-center justify-between gap-3 px-4 sm:px-6">
        <Link href="/" aria-label="Solana Aquarium home" className="shrink-0">
          <Logo />
        </Link>
        <nav className="hidden items-center gap-8 lg:flex" aria-label="Dashboard sections">
          {LINKS.map((l) => (
            <a key={l.href} href={l.href} className="text-sm font-medium text-ink/75 transition hover:text-ocean-blue">
              {l.label}
            </a>
          ))}
        </nav>
        <div className="flex items-center gap-3">
          <span className="hidden items-center gap-1.5 text-xs font-semibold capitalize text-slate sm:flex" title="Connection status">
            <span className={cn("h-2 w-2 rounded-full", DOT[connection])} />
            {connection === "demo" ? "Demo" : connection}
          </span>
          <span
            className="hidden items-center gap-1.5 text-xs font-semibold text-slate md:flex"
            title={connection === "live" ? "Solana mainnet" : "Solana mainnet feed is awaiting fresh data."}
          >
            <span className={cn("h-2 w-2 rounded-full", connection === "live" ? "bg-ok" : "bg-slate/40")} />
            Mainnet
          </span>
          <WalletNav />
        </div>
      </div>
      <nav className="flex gap-5 overflow-x-auto border-t border-white/60 px-4 py-2 lg:hidden" aria-label="Dashboard sections (mobile)">
        {LINKS.map((l) => (
          <a key={l.href} href={l.href} className="shrink-0 text-xs font-medium text-ink/75 hover:text-ocean-blue">
            {l.label}
          </a>
        ))}
      </nav>
    </header>
  );
}
