import { ToyIcon } from "@/components/aquarium/toys";

export function Features() {
  return (
    <section className="py-8 sm:py-16">
      <div className="mx-auto max-w-[1440px] px-4 sm:px-8">
        <h2 className="display display-shadow max-w-4xl" style={{ fontSize: "clamp(44px, 6.5vw, 96px)" }}>
          Every transaction makes waves.
        </h2>

        <div className="mt-12 grid gap-5 md:grid-cols-12">
          {/* Small transfers: glass */}
          <article className="glass relative min-h-[340px] overflow-hidden rounded-[28px] p-6 md:col-span-5 md:p-8">
            <div className="relative z-10 max-w-[16rem]">
              <h3 className="font-display text-3xl uppercase tracking-wide text-ocean-deep">Small Transfers</h3>
              <p className="mt-2 text-sm leading-relaxed text-ink/80">Under 1 SOL floats in as a glossy beach ball.</p>
            </div>
            <ToyIcon kind="ball" className="absolute -bottom-2 right-6 h-36 w-36 rotate-[18deg]" />
            <ToyIcon kind="ball" className="absolute bottom-28 right-32 h-20 w-20 -rotate-12" />
            <ToyIcon kind="ball" className="absolute bottom-6 right-[9.5rem] h-14 w-14 rotate-45" />
          </article>

          {/* Token movements: solid blue */}
          <article className="relative min-h-[340px] overflow-hidden rounded-[28px] border-2 border-ocean-deep bg-ocean-blue p-6 text-white shadow-offset md:col-span-7 md:p-8">
            <div className="relative z-10 max-w-sm">
              <h3 className="font-display text-3xl uppercase tracking-wide">Token Movements</h3>
              <p className="mt-2 text-sm leading-relaxed text-white/90">
                Swaps drift in on striped floats. Mid-size SOL transfers paddle by as rubber ducks.
              </p>
            </div>
            <svg aria-hidden viewBox="0 0 600 120" preserveAspectRatio="none" className="absolute inset-x-0 bottom-0 h-24 w-full opacity-40">
              {[30, 62, 94].map((y) => (
                <path key={y} d={`M0 ${y} q37.5 -16 75 0 t75 0 t75 0 t75 0 t75 0 t75 0 t75 0 t75 0`} fill="none" stroke="#fff" strokeWidth="2" />
              ))}
            </svg>
            <ToyIcon kind="duck" className="absolute right-10 top-8 h-32 w-32 rotate-[-12deg]" />
            <ToyIcon kind="float" className="absolute bottom-6 right-52 h-24 w-24 rotate-[24deg]" />
            <ToyIcon kind="duck" className="absolute bottom-10 right-24 h-16 w-16 rotate-[30deg]" />
          </article>

          {/* Large transfers: no card, editorial rule */}
          <article className="relative min-h-[300px] border-t-2 border-ocean-deep pt-6 md:col-span-7 md:pt-8">
            <div className="grid items-center gap-6 sm:grid-cols-[auto_1fr]">
              <ToyIcon kind="large" className="mx-auto h-56 w-56 rotate-[-18deg] sm:h-64 sm:w-64" />
              <div>
                <h3 className="font-display text-3xl uppercase tracking-wide text-ocean-deep">Large Transfers</h3>
                <p className="mt-2 max-w-md text-sm leading-relaxed text-ink/80">
                  100 SOL or more arrives as an oversized inflatable. Thresholds are configurable visual defaults, not a
                  financial definition of a whale.
                </p>
              </div>
            </div>
          </article>

          {/* Network activity: glass + waveform */}
          <article className="glass relative min-h-[300px] overflow-hidden rounded-[28px] p-6 md:col-span-5 md:p-8">
            <h3 className="font-display text-3xl uppercase tracking-wide text-ocean-deep">Network Activity</h3>
            <p className="mt-2 max-w-xs text-sm leading-relaxed text-ink/80">Throughput and slots as a compact waveform.</p>
            <svg viewBox="0 0 300 100" className="mt-6 h-28 w-full" role="img" aria-label="Illustrative waveform">
              <path d="M0 50 L40 50 L52 22 L68 78 L84 12 L100 66 L114 50 L170 50 L182 34 L196 62 L210 50 L300 50" fill="none" stroke="#2E7CC0" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" />
              <path d="M0 50 L40 50 L52 22 L68 78 L84 12 L100 66 L114 50 L170 50 L182 34 L196 62 L210 50 L300 50 L300 100 L0 100 Z" fill="#2E7CC0" opacity=".12" />
            </svg>
            <p className="num mt-2 text-xs text-slate">Illustration. Demo values only.</p>
          </article>
        </div>
      </div>
    </section>
  );
}
