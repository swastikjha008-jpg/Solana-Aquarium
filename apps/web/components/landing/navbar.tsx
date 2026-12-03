"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowUpRight, Github, Menu, X } from "lucide-react";
import { Logo } from "@/components/branding/logo";
import { Button } from "@/components/ui/button";

const LINKS = [
  { href: "#about", label: "About" },
  { href: "#how-it-works", label: "How It Works" },
];
const GITHUB = process.env.NEXT_PUBLIC_GITHUB_URL;

export function LandingNavbar() {
  const [open, setOpen] = useState(false);
  return (
    <header className="fixed inset-x-0 top-0 z-40 border-b border-white/70 bg-frost/70 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between px-4 sm:px-8">
        <Link href="/" aria-label="Solana Aquarium home">
          <Logo />
        </Link>
        <nav className="hidden items-center gap-9 md:flex" aria-label="Primary">
          {LINKS.map((l) => (
            <Link key={l.href} href={l.href} className="text-sm font-medium text-ink/75 transition hover:text-ocean-blue">
              {l.label}
            </Link>
          ))}
        </nav>
        <div className="hidden items-center gap-2 md:flex">
          {GITHUB && (
            <Button asChild variant="ghost" size="icon" aria-label="GitHub repository">
              <a href={GITHUB} target="_blank" rel="noreferrer">
                <Github className="h-4 w-4" />
              </a>
            </Button>
          )}
          <Button asChild variant="primary" size="sm">
            <Link href="/aquarium" prefetch={true}>
              Enter Aquarium <ArrowUpRight className="h-4 w-4" />
            </Link>
          </Button>
        </div>
        <Button
          variant="ghost"
          size="icon"
          className="md:hidden"
          aria-label={open ? "Close menu" : "Open menu"}
          aria-expanded={open}
          onClick={() => setOpen((o) => !o)}
        >
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </Button>
      </div>
      {open && (
        <div className="border-t border-white/70 bg-frost/95 px-4 pb-5 pt-3 md:hidden">
          <nav className="flex flex-col gap-1" aria-label="Mobile">
            {LINKS.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                onClick={() => setOpen(false)}
                className="rounded-lg px-3 py-3 text-sm font-medium text-ink/80 hover:bg-white"
              >
                {l.label}
              </Link>
            ))}
            <Link href="/aquarium" prefetch={true} onClick={() => setOpen(false)} className="rounded-lg px-3 py-3 text-sm font-medium text-ink/80 hover:bg-white">
              Aquarium
            </Link>
            {GITHUB && (
              <a href={GITHUB} target="_blank" rel="noreferrer" className="rounded-lg px-3 py-3 text-sm font-medium text-ink/80 hover:bg-white">
                GitHub
              </a>
            )}
          </nav>
          <Button asChild variant="primary" className="mt-3 w-full" size="lg">
            <Link href="/aquarium" prefetch={true}>
              Enter Aquarium <ArrowUpRight className="h-4 w-4" />
            </Link>
          </Button>
        </div>
      )}
    </header>
  );
}
