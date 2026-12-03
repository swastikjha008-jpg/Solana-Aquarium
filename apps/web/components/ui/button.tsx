import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

export const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap font-sans font-semibold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ocean-blue focus-visible:ring-offset-2 focus-visible:ring-offset-water-light disabled:pointer-events-none disabled:opacity-50",
  {
    variants: {
      variant: {
        /** Bold editorial button: solid ocean-blue fill, clear outline, offset shadow. */
        primary:
          "rounded-xl border-2 border-ocean-deep bg-ocean-blue text-white shadow-offset-sm hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-offset active:translate-x-0.5 active:translate-y-0.5 active:shadow-none",
        ghost: "rounded-xl text-slate hover:bg-white/60 hover:text-ink",
        outline: "rounded-xl border border-ocean-deep/20 bg-white/70 text-ink hover:border-ocean-blue hover:bg-white",
        wallet:
          "rounded-xl border border-white bg-frost text-ocean-deep shadow-[0_1px_0_#fff_inset,0_8px_18px_-8px_rgba(18,58,107,0.5)] hover:bg-white hover:shadow-[0_1px_0_#fff_inset,0_10px_22px_-8px_rgba(18,58,107,0.6)]",
      },
      size: { sm: "h-9 px-3 text-sm", md: "h-10 px-4 text-sm", lg: "h-12 px-6 text-[15px]", icon: "h-9 w-9" },
    },
    defaultVariants: { variant: "outline", size: "md" },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    return <Comp ref={ref} className={cn(buttonVariants({ variant, size }), className)} {...props} />;
  },
);
Button.displayName = "Button";
