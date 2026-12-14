import { Slot } from "@radix-ui/react-slot";
import type { ButtonHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

export type ButtonVariant = "primary" | "secondary" | "ghost" | "danger" | "accent";
export type ButtonSize = "sm" | "md" | "lg";

export function buttonClasses({ variant = "primary", size = "md", className }: { variant?: ButtonVariant; size?: ButtonSize; className?: string } = {}) {
  return cn(
    "inline-flex items-center justify-center gap-2 rounded-xl font-semibold whitespace-nowrap transition-colors duration-150 disabled:pointer-events-none disabled:opacity-55",
    variant === "primary" && "bg-ink text-white hover:bg-ink-hover",
    variant === "accent" && "bg-accent text-white hover:bg-accent-ink",
    variant === "secondary" && "border border-line-strong bg-surface text-ink hover:border-ink hover:bg-sand",
    variant === "ghost" && "text-ink hover:bg-sand",
    variant === "danger" && "bg-danger text-white hover:bg-[#8f1e18]",
    size === "sm" && "min-h-9 px-3.5 text-sm",
    size === "md" && "min-h-11 px-5 text-[0.98rem]",
    size === "lg" && "min-h-13 px-7 text-base",
    className,
  );
}

type Props = ButtonHTMLAttributes<HTMLButtonElement> & { asChild?: boolean; variant?: ButtonVariant; size?: ButtonSize };

export function Button({ asChild, variant, size, className, type, ...props }: Props) {
  const Component = asChild ? Slot : "button";
  return <Component className={buttonClasses({ variant, size, className })} type={asChild ? undefined : (type ?? "submit")} {...props} />;
}
