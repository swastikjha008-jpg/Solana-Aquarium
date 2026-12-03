export function About() {
  return (
    <section id="about" className="scroll-mt-20 py-24 sm:py-32">
      <div className="mx-auto grid max-w-[1440px] gap-10 px-4 sm:px-8 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] lg:items-end lg:gap-16">
        <h2 className="display display-shadow" style={{ fontSize: "clamp(52px, 8.5vw, 132px)" }}>
          The blockchain
          <br />
          is alive.
        </h2>
        <div className="max-w-md border-t-2 border-ocean-deep pt-6">
          <p className="text-base leading-relaxed text-ink/85 sm:text-lg">
            Solana Aquarium transforms on-chain activity into a playful visual language. Instead of staring at
            transaction tables, watch tokens move, activity build and large transfers make a splash.
          </p>
          <p className="mt-4 text-sm leading-relaxed text-slate">
            The aquarium shows a sample of confirmed transactions from Solana mainnet.
          </p>
        </div>
      </div>
    </section>
  );
}
