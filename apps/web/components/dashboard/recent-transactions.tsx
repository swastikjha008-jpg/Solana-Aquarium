"use client";

import { memo, useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { matchesFilter, useAquariumStore } from "@/store/aquarium-store";
import { Card, Skeleton, Tag } from "./card";
import { TOKEN_COLOR, TOKEN_INK, TYPE_DOT, TYPE_LABEL, transactionAmount } from "@/lib/labels";
import { relativeTime, truncate } from "@/lib/utils";
import type { TransactionEvent } from "@/types";

const VISIBLE = 30;

const Row = memo(function Row({ tx, now, selected, mine }: { tx: TransactionEvent; now: number; selected: boolean; mine: boolean }) {
  const select = useAquariumStore((s) => s.select);
  const key = tx.token === "OTHER" ? "Others" : tx.token;
  const bg = TOKEN_COLOR[key] ?? "#7FC6E6";
  const amount = transactionAmount(tx);
  return (
    <motion.li layout="position" initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.22 }}>
      <button
        type="button"
        onClick={() => select(tx)}
        aria-label={`${TYPE_LABEL[tx.type]} ${amount}, inspect details`}
        className={`flex w-full min-w-0 items-center gap-3 rounded-2xl border px-3 py-2 text-left transition hover:border-ocean-blue/60 hover:bg-white/80 focus-visible:ring-2 focus-visible:ring-ocean-blue ${
          selected ? "border-ocean-blue bg-white" : mine ? "border-ok/70 bg-ok/10" : "border-transparent bg-white/35"
        }`}
      >
        <span
          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full font-mono font-bold tracking-tighter ${tx.token.length > 3 ? "text-[8px]" : "text-[10px]"}`}
          style={{ background: bg, color: TOKEN_INK[tx.token] ?? "#102A43" }}
        >
          {tx.token === "OTHER" ? "TKN" : tx.token}
        </span>
        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-1.5 text-xs font-semibold text-ink">
            <span className="h-2 w-2 shrink-0 rounded-full border border-ocean-deep/30" style={{ background: TYPE_DOT[tx.type] }} />
            <span className="truncate">{TYPE_LABEL[tx.type]}</span>
          </span>
          <span className="num block truncate text-[11px] text-slate">{truncate(tx.signature, 5, 4)}</span>
        </span>
        <span className="shrink-0 text-right">
          <span title={amount} className="num block max-w-[110px] truncate text-xs font-bold text-ocean-deep">{amount}</span>
          <span className={`block text-[11px] ${tx.status === "failed" ? "font-semibold text-bad" : "text-slate"}`}>
            {tx.status === "failed" ? "failed" : tx.timestamp === null ? "Time unavailable" : relativeTime(tx.timestamp, now)}
          </span>
        </span>
      </button>
    </motion.li>
  );
});

function RecentTransactionsInner() {
  const feed = useAquariumStore((s) => s.feed);
  const filter = useAquariumStore((s) => s.filter);
  const selectedId = useAquariumStore((s) => s.selectedId);
  const wallet = useAquariumStore((s) => s.walletAddress);
  const highlight = useAquariumStore((s) => s.highlightWallet);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 5000);
    return () => clearInterval(id);
  }, []);

  const rows = useMemo(() => feed.filter((t) => matchesFilter(t, filter)).slice(0, VISIBLE), [feed, filter]);
  const filtered = filter.types.length + filter.tokens.length > 0;

  return (
    <Card id="transactions-feed" title="Recent Transactions" className="max-h-[520px] xl:h-[680px] xl:max-h-none" right={<Tag>{filtered ? "filtered · " : ""}sampled</Tag>}>
      {feed.length === 0 ? (
        <div className="space-y-2">{Array.from({ length: 6 }, (_, i) => <Skeleton key={i} className="h-12" />)}</div>
      ) : rows.length === 0 ? (
        <p className="py-8 text-center text-sm text-slate">No recent transactions match the current filters.</p>
      ) : (
        <ul className="thin-scroll -mr-2 min-h-0 flex-1 space-y-1.5 overflow-y-auto pr-2" aria-live="off">
          <AnimatePresence initial={false}>
            {rows.map((tx) => (
              <Row key={tx.id} tx={tx} now={now} selected={tx.id === selectedId} mine={Boolean(highlight && wallet && (tx.sender === wallet || tx.receiver === wallet || tx.movements?.some(m => m.sender === wallet || m.receiver === wallet)))} />
            ))}
          </AnimatePresence>
        </ul>
      )}
    </Card>
  );
}

export const RecentTransactions = memo(RecentTransactionsInner);
