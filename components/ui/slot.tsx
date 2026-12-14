import * as React from "react";
import { cn } from "@/lib/utils";

/** Minimal Radix-style Slot: merges props onto its single child element. */
export const Slot = React.forwardRef<HTMLElement, React.HTMLAttributes<HTMLElement> & { children?: React.ReactNode }>(
  ({ children, className, ...props }, ref) => {
    if (!React.isValidElement<{ className?: string }>(children)) return null;
    return React.cloneElement(children, {
      ...props,
      ...(children.props as object),
      className: cn(className, children.props.className),
      ref,
    } as React.Attributes & { className?: string });
  },
);
Slot.displayName = "Slot";
