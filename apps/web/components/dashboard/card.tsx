import { cn } from "@/lib/utils";

/** Liquid-glass dashboard card (see .glass in globals.css). */
export function Card({ id, title, right, className, children }: { id?: string; title: string; right?: React.ReactNode; className?: string; children: React.ReactNode }) {
  return (
    <section id={id} className={cn("glass flex min-w-0 scroll-mt-24 flex-col rounded-3xl p-4 sm:p-5", className)} aria-label={title}>
      <header className="relative z-10 mb-3 flex min-h-8 flex-wrap items-center justify-between gap-x-3 gap-y-2">
        <h2 className="text-[13px] font-bold uppercase tracking-[0.08em] text-ocean-deep">{title}</h2>
        {right}
      </header>
      {children}
    </section>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn("animate-pulse rounded-xl bg-ocean-deep/10", className)} aria-hidden />;
}

/** Quiet secondary label used in card headers (no pill). */
export function Tag({ children }: { children: React.ReactNode }) {
  return <span className="text-[11px] font-medium text-slate">{children}</span>;
}
