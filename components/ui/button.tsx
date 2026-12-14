import { Slot } from "./slot";
import { cva, type VariantProps } from "class-variance-authority";
import * as React from "react";
import { cn } from "@/lib/utils";

/**
 * shadcn-style button restyled to the brand. Labels are 18px bold so
 * cream-on-coral-deep (3.87:1) qualifies as large text under WCAG AA.
 * Min height 48px for one-handed tapping.
 */
const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full font-sans text-lg font-bold transition duration-200 motion-safe:hover:-translate-y-0.5 motion-safe:active:translate-y-0 motion-safe:active:scale-[0.98] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-mustard disabled:pointer-events-none disabled:opacity-50 [&_svg]:size-5 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        primary: "bg-coral-deep text-white hover:bg-[#B44A33]",
        secondary: "bg-teal text-cream hover:bg-teal-700",
        outline: "border-2 border-teal text-teal hover:bg-teal hover:text-cream",
        ghost: "text-teal hover:bg-teal/10",
        onDark: "bg-cream text-teal hover:bg-white",
      },
      size: {
        md: "min-h-12 px-6",
        lg: "min-h-14 px-8",
        sm: "min-h-11 px-4 text-base font-semibold",
        icon: "size-11",
      },
    },
    defaultVariants: { variant: "primary", size: "md" },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    return <Comp ref={ref} className={cn(buttonVariants({ variant, size }), className)} {...props} />;
  },
);
Button.displayName = "Button";

export { buttonVariants };
