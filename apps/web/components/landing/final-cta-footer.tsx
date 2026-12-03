import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/branding/logo";
import { ToyIcon } from "@/components/aquarium/toys";

const GITHUB = process.env.NEXT_PUBLIC_GITHUB_URL;

export function FinalCta() {
  return (
    <section className="relative overflow-hidden bg-ocean-deep py-24 sm:py-32">
      <svg aria-hidden className="pointer-events-none absolute inset-0 h-full w-full opacity-[0.12]" preserveAspectRatio="none" viewBox="0 0 400 200">
        {[40, 80, 120, 160].map((y) => (
          <path key={y} d={`M0 ${y} q25 -14 50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0`} fill="none" stroke="#fff" strokeWidth="1.2" vectorEffect="non-scaling-stroke" />
        ))}
      </svg>
      <ToyIcon kind="ball" className="absolute left-[6%] top-[18%] hidden h-24 w-24 rotate-12 sm:block" />
      <ToyIcon kind="duck" className="absolute bottom-[12%] right-[7%] hidden h-28 w-28 -rotate-12 sm:block" />
      <div className="relative mx-auto max-w-4xl px-4 text-center sm:px-8">
        <h2 className="display display-shadow-light !text-white" style={{ fontSize: "clamp(44px, 7vw, 104px)" }}>
          Ready to make a splash?
        </h2>
        <p className="mx-auto mt-5 max-w-md text-sm text-white/75">A whole ecosystem of toys, floating on top of the chain.</p>
        <div className="mt-9 flex justify-center">
          <Button asChild variant="primary" size="lg" className="!border-ink !bg-toy-yellow !text-ink !shadow-[4px_4px_0_#7FC6E6] hover:!shadow-[6px_6px_0_#7FC6E6]">
            <Link href="/aquarium" prefetch={true}>
              Enter the Aquarium <ArrowUpRight className="h-5 w-5" />
            </Link>
          </Button>
        </div>
      </div>
    </section>
  );
}

export function Footer() {
  return (
    <footer className="bg-ocean-deep pb-10 text-white/80">
      <div className="mx-auto flex max-w-[1440px] flex-col gap-5 border-t border-white/15 px-4 pt-8 sm:flex-row sm:items-center sm:justify-between sm:px-8">
        <Logo onDark />
        <p className="max-w-lg text-xs leading-relaxed">
          Open-source project built for the Solana ecosystem. Independent, not affiliated with or endorsed by Solana Labs
          or the Solana Foundation.
          {GITHUB && (
            <>
              {" "}
              <a href={GITHUB} target="_blank" rel="noreferrer" className="font-semibold text-toy-yellow underline-offset-2 hover:underline">
                GitHub
              </a>
            </>
          )}
        </p>
      </div>
    </footer>
  );
}
