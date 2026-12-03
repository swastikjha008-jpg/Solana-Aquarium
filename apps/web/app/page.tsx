import { LandingNavbar } from "@/components/landing/navbar";
import { Hero } from "@/components/landing/hero";
import { About } from "@/components/landing/about";
import { Features } from "@/components/landing/features";
import { HowItWorks } from "@/components/landing/how-it-works";
import { FinalCta, Footer } from "@/components/landing/final-cta-footer";
import { OceanBackground } from "@/components/ui/ocean-background";

export default function LandingPage() {
  return (
    <>
      <LandingNavbar />
      <main>
        <div className="relative isolate">
          <OceanBackground />
          <Hero />
          <About />
          <Features />
          <HowItWorks />
        </div>
        <FinalCta />
      </main>
      <Footer />
    </>
  );
}
