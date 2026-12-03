import { cn } from "@/lib/utils";
import { TOY_INNER, type ToyKind } from "./toy-svg";

/** Renders a static, first-party SVG toy (never transaction data) for landing and legend illustrations. */
export function ToyIcon({ kind, className, shadow = true }: { kind: ToyKind; className?: string; shadow?: boolean }) {
  return (
    <svg
      viewBox="0 0 100 100"
      aria-hidden
      className={cn("h-10 w-10", shadow && "drop-shadow-[3px_6px_5px_rgba(18,58,107,0.28)]", className)}
      dangerouslySetInnerHTML={{ __html: TOY_INNER[kind] }}
    />
  );
}
