import Image from "next/image";
import { cn } from "@/lib/utils";

export function Logo({ className }: { className?: string; onDark?: boolean }) {
  return (
    <span className={cn("relative inline-block h-9 w-[94px] shrink-0 overflow-hidden rounded-md bg-[#05060b]", className)}>
      <Image
        src="/assets/solana-aquarium-logo.png"
        alt="Solana Aquarium"
        width={108}
        height={108}
        priority
        className="absolute left-1/2 top-1/2 max-w-none -translate-x-1/2 -translate-y-1/2"
      />
    </span>
  );
}
