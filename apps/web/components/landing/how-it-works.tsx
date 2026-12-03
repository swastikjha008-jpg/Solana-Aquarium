import { ToyIcon } from "@/components/aquarium/toys";

function Ripples() {
  return (
    <svg viewBox="0 0 64 64" className="h-14 w-14" aria-hidden fill="none" stroke="#2E7CC0" strokeWidth="2.5">
      <circle cx="32" cy="32" r="5" fill="#2E7CC0" />
      <circle cx="32" cy="32" r="14" opacity=".7" />
      <circle cx="32" cy="32" r="24" opacity=".4" />
    </svg>
  );
}
function Classify() {
  return (
    <svg viewBox="0 0 64 64" className="h-14 w-14" aria-hidden>
      {[
        ["#F8D34F", 14],
        ["#2E7CC0", 32],
        ["#F59B7C", 50],
      ].map(([c, y]) => (
        <g key={String(y)}>
          <circle cx="12" cy={y as number} r="5" fill={c as string} stroke="#123A6B" strokeOpacity=".3" />
          <rect x="24" y={(y as number) - 3} width="32" height="6" rx="3" fill="#123A6B" opacity=".2" />
        </g>
      ))}
    </svg>
  );
}

const STEPS = [
  { t: "Observe blockchain activity", visual: <Ripples /> },
  { t: "Decode and classify transactions", visual: <Classify /> },
  { t: "Transform events into floating toys", visual: <ToyIcon kind="duck" className="h-14 w-14" /> },
  { t: "Explore the underlying transaction", visual: <ToyIcon kind="ring" className="h-14 w-14" /> },
];

export function HowItWorks() {
  return (
    <section id="how-it-works" className="scroll-mt-20 py-24 sm:py-32">
      <div className="mx-auto max-w-[1440px] px-4 sm:px-8">
        <h2 className="display display-shadow" style={{ fontSize: "clamp(44px, 6.5vw, 96px)" }}>
          From blockchain
          <br />
          to pool.
        </h2>
        <ol className="relative mt-14 grid gap-10 md:grid-cols-4 md:gap-6">
          <svg aria-hidden className="absolute left-0 right-0 top-[3.1rem] hidden h-1 w-full md:block" preserveAspectRatio="none" viewBox="0 0 100 1">
            <line x1="4" x2="96" y1="0.5" y2="0.5" stroke="#123A6B" strokeOpacity=".45" strokeWidth="1.5" strokeDasharray="3 4" vectorEffect="non-scaling-stroke" className="animate-dash" />
          </svg>
          {STEPS.map((s, i) => (
            <li key={s.t} className="relative">
              <div className="relative z-10 flex h-[6.2rem] items-center">
                <span className="grid h-24 w-24 place-items-center rounded-full border-2 border-ocean-deep bg-frost shadow-offset-sm">{s.visual}</span>
              </div>
              <p className="display mt-5 text-5xl text-ocean-blue">0{i + 1}</p>
              <h3 className="mt-1 max-w-[16rem] text-lg font-bold leading-snug text-ocean-deep">{s.t}</h3>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
