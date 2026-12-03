"use client";

import { useEffect, useMemo, useState } from "react";
import { WalletProvider, useWallet } from "@solana/wallet-adapter-react";
import { WalletReadyState } from "@solana/wallet-adapter-base";
import { Check, Copy, ExternalLink, Loader2, LogOut, Wallet } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { useAquariumStore } from "@/store/aquarium-store";
import { solscanAccount } from "@/lib/labels";
import { truncate } from "@/lib/utils";

const SUPPORTED = [
  { name: "Phantom", install: "https://phantom.com/download", tone: "#AB9FF2" },
  { name: "Solflare", install: "https://solflare.com/download", tone: "#FC8A2E" },
  { name: "Backpack", install: "https://backpack.app/downloads", tone: "#E33E3F" },
];

function WalletButtonInner() {
  const { wallets, wallet, publicKey, connected, connecting, select, connect, disconnect } = useWallet();
  const setWalletAddress = useAquariumStore((s) => s.setWalletAddress);
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const address = publicKey?.toBase58() ?? null;

  useEffect(() => {
    setWalletAddress(address);
  }, [address, setWalletAddress]);

  // After select() resolves the adapter, trigger the connection (no signing, no transactions).
  useEffect(() => {
    if (!pending || wallet?.adapter.name !== pending) return;
    let cancelled = false;
    connect()
      .then(() => {
        if (!cancelled) {
          setPending(null);
          setOpen(false);
        }
      })
      .catch((e: unknown) => {
        if (cancelled) return;
        setPending(null);
        const msg = e instanceof Error && e.message ? e.message : "Connection was rejected or failed.";
        setError(msg);
      });
    return () => {
      cancelled = true;
    };
  }, [pending, wallet, connect]);

  const entries = useMemo(
    () =>
      SUPPORTED.map((s) => {
        const found = wallets.find((w) => w.adapter.name.toLowerCase().includes(s.name.toLowerCase()));
        const installed = found && (found.readyState === WalletReadyState.Installed || found.readyState === WalletReadyState.Loadable);
        return { ...s, found, installed: Boolean(installed) };
      }),
    [wallets],
  );

  const choose = (name: string) => {
    setError(null);
    setPending(name);
    select(name as Parameters<typeof select>[0]);
  };

  if (connected && address) {
    return (
      <>
        <Button variant="wallet" onClick={() => setOpen(true)} aria-label="Wallet connected, open details">
          <span className="h-2 w-2 rounded-full bg-ok" />
          <span className="num">{truncate(address, 4, 4)}</span>
        </Button>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogContent>
            <DialogTitle className="text-lg font-semibold">Wallet connected</DialogTitle>
            <DialogDescription className="mt-1 text-sm text-slate">
              Read-only connection. Solana Aquarium never requests signatures or moves funds.
            </DialogDescription>
            <div className="num mt-4 break-all glass-tile rounded-xl p-3 text-xs">{address}</div>
            <div className="mt-4 grid gap-2 sm:grid-cols-3">
              <Button
                variant="outline"
                onClick={() => {
                  void navigator.clipboard?.writeText(address).then(() => {
                    setCopied(true);
                    setTimeout(() => setCopied(false), 1400);
                  });
                }}
              >
                {copied ? <Check className="h-4 w-4 text-ok" /> : <Copy className="h-4 w-4" />} {copied ? "Copied" : "Copy"}
              </Button>
              <Button asChild variant="outline">
                <a href={solscanAccount(address)} target="_blank" rel="noreferrer">
                  <ExternalLink className="h-4 w-4" /> Solscan
                </a>
              </Button>
              <Button
                variant="outline"
                onClick={() => {
                  void disconnect().then(() => setOpen(false));
                }}
              >
                <LogOut className="h-4 w-4" /> Disconnect
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </>
    );
  }

  return (
    <>
      <Button variant="wallet" onClick={() => { setError(null); setOpen(true); }}>
        <Wallet className="h-4 w-4" />
        <span className="hidden sm:inline">Connect Wallet</span>
        <span className="sm:hidden">Connect</span>
      </Button>
      <Dialog open={open} onOpenChange={(o) => { setOpen(o); if (!o) setPending(null); }}>
        <DialogContent>
          <DialogTitle className="text-lg font-semibold">Connect a wallet</DialogTitle>
          <DialogDescription className="mt-1 text-sm text-slate">
            Optional. The aquarium works fully without a wallet. We only read your public address.
          </DialogDescription>
          <ul className="mt-5 space-y-2">
            {entries.map((e) => {
              const busy = (pending === e.found?.adapter.name && (connecting || pending !== null)) && e.installed;
              return (
                <li key={e.name}>
                  {e.installed && e.found ? (
                    <button
                      type="button"
                      disabled={pending !== null}
                      onClick={() => choose(e.found!.adapter.name)}
                      className="glass-tile flex w-full items-center gap-3 rounded-xl p-3 text-left transition hover:border-ocean-blue disabled:opacity-60 focus-visible:ring-2 focus-visible:ring-ocean-blue"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={e.found.adapter.icon} alt="" className="h-8 w-8 rounded-lg" />
                      <span className="flex-1 text-sm">{e.name}</span>
                      {busy ? <Loader2 className="h-4 w-4 animate-spin text-ocean-blue" /> : <span className="text-xs text-ok">Detected</span>}
                    </button>
                  ) : (
                    <a
                      href={e.install}
                      target="_blank"
                      rel="noreferrer"
                      className="glass-tile flex w-full items-center gap-3 rounded-xl p-3 transition hover:border-ocean-blue"
                    >
                      <span className="flex h-8 w-8 items-center justify-center rounded-lg text-sm font-semibold text-ink" style={{ background: e.tone }}>
                        {e.name[0]}
                      </span>
                      <span className="flex-1 text-sm text-slate">{e.name}</span>
                      <span className="flex items-center gap-1 text-xs text-ocean-blue">
                        Install <ExternalLink className="h-3 w-3" />
                      </span>
                    </a>
                  )}
                </li>
              );
            })}
          </ul>
          {error && (
            <p role="alert" className="mt-4 rounded-xl border border-bad/40 bg-bad/10 p-3 text-xs text-bad">
              {error}
            </p>
          )}
          <p className="mt-4 text-[11px] leading-relaxed text-slate">
            Never share a seed phrase. This app will never ask for one.
          </p>
        </DialogContent>
      </Dialog>
    </>
  );
}

/** Wallet Standard auto-discovers Phantom, Solflare and Backpack; no extra adapter packages needed. */
export default function WalletNav() {
  return (
    <WalletProvider wallets={[]} autoConnect={false}>
      <WalletButtonInner />
    </WalletProvider>
  );
}
