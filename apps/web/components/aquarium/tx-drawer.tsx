"use client";

import { useState } from "react";
import { Check, Copy, ExternalLink } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useAquariumStore } from "@/store/aquarium-store";
import { TYPE_DOT, TYPE_LABEL, formatAmount, transactionAmount, solscanAccount, solscanTx } from "@/lib/labels";
import { toyFor } from "./pool-toy-engine";
import { TOY_LABEL } from "./toy-svg";
import { ToyIcon } from "./toys";
import { formatUsd, truncate } from "@/lib/utils";

function CopyField({ label, value, href }: { label: string; value: string; href?: string }) {
  const [done, setDone] = useState(false);
  return (
    <div className="glass-tile rounded-2xl p-3">
      <p className="text-[11px] font-bold uppercase tracking-wide text-slate">{label}</p>
      <div className="mt-1 flex items-center justify-between gap-2">
        <p className="num min-w-0 break-all text-xs text-ink">{value || "Unavailable"}</p>
        <div className="flex shrink-0 gap-1">
          {value && <button
            type="button"
            aria-label={`Copy ${label}`}
            className="rounded-md p-1.5 text-slate hover:bg-white hover:text-ink"
            onClick={() => {
              void navigator.clipboard?.writeText(value).then(() => {
                setDone(true);
                setTimeout(() => setDone(false), 1400);
              });
            }}
          >
            {done ? <Check className="h-3.5 w-3.5 text-ok" /> : <Copy className="h-3.5 w-3.5" />}
          </button>}
          {href && (
            <a href={href} target="_blank" rel="noreferrer" aria-label={`View ${label} on Solscan`} className="rounded-md p-1.5 text-slate hover:bg-white hover:text-ink">
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          )}
        </div>
      </div>
    </div>
  );
}

export function TxDrawer() {
  const tx = useAquariumStore((s) => s.selectedTx);
  const select = useAquariumStore((s) => s.select);
  const toy = tx ? toyFor(tx).kind : null;

  return (
    <Dialog open={tx !== null} onOpenChange={(o) => !o && select(null)}>
      <DialogContent side="right">
        {tx && toy && (
          <div className="space-y-4">
            <div className="flex items-start gap-4 pr-8">
              <span className="grid h-16 w-16 shrink-0 place-items-center rounded-2xl bg-ocean-blue/15">
                <ToyIcon kind={toy} className="h-12 w-12" />
              </span>
              <div className="min-w-0">
                <p className="flex items-center gap-2 text-xs font-semibold text-slate">
                  <span className="h-2.5 w-2.5 rounded-full border border-ocean-deep/30" style={{ background: TYPE_DOT[tx.type] }} />
                  {TYPE_LABEL[tx.type]} · {TOY_LABEL[toy].name}
                </p>
                <DialogTitle className="num mt-1 break-words text-2xl font-bold text-ocean-deep">{transactionAmount(tx)}</DialogTitle>
                <DialogDescription className="mt-0.5 text-sm text-slate">
                  {tx.status === "failed" ? "The transaction failed and no transfers completed." : tx.usdValue !== undefined ? `≈ ${formatUsd(tx.usdValue)}` : "USD value unavailable"}
                </DialogDescription>
              </div>
            </div>

            {tx.simulated && (
              <p className="rounded-2xl border border-toy-yellow/70 bg-toy-yellow/25 p-3 text-xs leading-relaxed text-ink">
                Simulated event from the demo stream. This signature does not exist on-chain, so no Solscan link is provided.
              </p>
            )}

            <CopyField label="Signature" value={tx.signature} href={tx.simulated ? undefined : solscanTx(tx.signature)} />
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="glass-tile rounded-2xl p-3">
                <p className="text-[11px] font-bold uppercase tracking-wide text-slate">Token</p>
                <p className="num mt-1 text-sm">{tx.tokenSymbol ?? (tx.movements?.length ? "See decoded transfers" : "Unavailable")}</p>
              </div>
              <div className="glass-tile rounded-2xl p-3">
                <p className="text-[11px] font-bold uppercase tracking-wide text-slate">Status</p>
                <p className={`mt-1 text-sm font-semibold capitalize ${tx.status === "failed" ? "text-bad" : "text-ok"}`}>{tx.status}</p>
              </div>
            </div>
            <CopyField label="Sender" value={tx.sender} href={tx.simulated || !tx.sender ? undefined : solscanAccount(tx.sender)} />
            <CopyField label="Receiver" value={tx.receiver} href={tx.simulated || !tx.receiver ? undefined : solscanAccount(tx.receiver)} />
            <div className="glass-tile rounded-2xl p-3">
              <p className="text-[11px] font-bold uppercase tracking-wide text-slate">Timestamp</p>
              <p className="num mt-1 text-sm">
                {tx.timestamp === null ? "Time unavailable" : new Date(tx.timestamp).toLocaleString()} · slot {tx.slot.toLocaleString()}
              </p>
            </div>

            {tx.movements && tx.movements.length > 0 && (
              <div className="glass-tile rounded-2xl p-3 text-xs">
                <p className="font-bold text-slate">Decoded transfers</p>
                <ul className="mt-2 max-h-36 space-y-2 overflow-auto">
                  {tx.movements.map((movement, index) => (
                    <li key={index} className="break-all"><strong>{formatAmount(movement.amount, movement.tokenSymbol ?? movement.tokenMint)}</strong><br />{movement.sender ?? movement.sourceAccount} → {movement.receiver ?? movement.destinationAccount}</li>
                  ))}
                </ul>
              </div>
            )}
            {tx.simulated ? (
              <Button variant="outline" className="w-full" disabled>
                View on Solscan (unavailable for simulated data)
              </Button>
            ) : (
              <Button asChild variant="primary" className="w-full">
                <a href={solscanTx(tx.signature)} target="_blank" rel="noreferrer">
                  View on Solscan <ExternalLink className="h-4 w-4" />
                </a>
              </Button>
            )}
            <p className="num text-center text-[11px] text-slate">{truncate(tx.signature, 8, 8)}</p>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
