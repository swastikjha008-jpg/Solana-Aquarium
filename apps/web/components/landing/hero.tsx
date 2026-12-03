import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { OptimizedPool } from "@/components/aquarium/optimized-pool";
import { ToyIcon } from "@/components/aquarium/toys";

export function Hero() {
  return (
    <section className="relative pt-16">
      <div className="relative mx-auto w-full max-w-[1440px] px-4 pb-10 pt-12 sm:px-8 sm:pt-16 lg:pt-20">
        <p className="flex items-center gap-3 text-xs font-bold uppercase tracking-[0.18em] text-ocean-deep">
          <span className="h-0.5 w-10 bg-ocean-deep" aria-hidden />
          An interactive Solana explorer
        </p>

        <div className="mt-6 flex flex-col gap-8 lg:flex-row lg:items-end lg:gap-14">
          <h1 className="display display-shadow shrink-0 whitespace-nowrap" style={{ fontSize: "clamp(48px, 9.4vw, 152px)" }}>
            <span className="block">Watch Solana</span>
            <span className="block pl-[6%] text-ocean-blue">Make waves.</span>
          </h1>

          <div className="max-w-md pb-1 lg:pb-5">
            {/* Decorative toy cluster, in flow above the paragraph so it can never overlap text */}
            <div aria-hidden className="pointer-events-none relative mb-4 hidden h-28 w-full lg:block xl:h-32">
              <ToyIcon kind="float" className="absolute left-0 top-6 h-20 w-20 rotate-[28deg]" />
              <ToyIcon kind="duck" className="absolute left-24 top-0 h-28 w-28 rotate-[-14deg] xl:left-28" />
              <ToyIcon kind="ball" className="absolute left-56 top-10 h-16 w-16 rotate-12 xl:left-64" />
            </div>
            <p className="text-base leading-relaxed text-ink/80 sm:text-lg">
              Every transaction leaves a ripple. Explore the movement of Solana through an interactive swimming pool
              powered by blockchain activity.
            </p>
            <div className="mt-7">
              <Button asChild variant="primary" size="lg">
                <Link href="/aquarium" prefetch={true}>
                  DIVE INTO THE POOL <ArrowUpRight className="h-5 w-5" />
                </Link>
              </Button>
            </div>
          </div>
        </div>
      </div>

      <div className="mx-auto w-full max-w-[1440px] px-4 pb-6 sm:px-8">
        <div className="rounded-[28px] border-4 border-white/85 bg-white/40 shadow-[0_30px_70px_-30px_rgba(18,58,107,0.55)]">
          <div className="overflow-hidden rounded-[24px]">
            <OptimizedPool eager height="clamp(340px, 50vw, 720px)" />
          </div>
        </div>
        <div className="mt-4 flex items-center gap-4">
          <span className="h-0.5 w-10 bg-ocean-deep" aria-hidden />
          <p className="font-display text-xl uppercase tracking-wide text-ocean-deep sm:text-2xl">Go ahead. Make a splash.</p>
        </div>
      </div>
    </section>
  );
}
