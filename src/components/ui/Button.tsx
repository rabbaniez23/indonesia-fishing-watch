import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/cn";

export type ButtonVariant = "primary" | "secondary" | "ghost" | "destructive";
export type ButtonSize = "default" | "compact";

// DESIGN.md: label kapital kecil berjarak longgar, sudut tajam, hover = inversi.
const base =
  "inline-flex items-center justify-center gap-2 rounded-button px-4 text-caption font-bold tracking-[0.14em] uppercase whitespace-nowrap " +
  "transition-colors duration-150 aria-busy:cursor-progress aria-busy:opacity-85 " +
  // Disabled (bukan loading) memakai gaya netral agar teks tetap terbaca, bukan hijau pudar.
  "disabled:not-aria-busy:cursor-not-allowed disabled:not-aria-busy:border disabled:not-aria-busy:border-border " +
  "disabled:not-aria-busy:bg-neutral-bg disabled:not-aria-busy:text-ink-muted";

const variants: Record<ButtonVariant, string> = {
  primary: "border border-primary bg-primary text-inverse hover:bg-primary-hover",
  secondary: "border border-border-control bg-canvas/60 text-ink hover:bg-primary hover:text-inverse",
  ghost: "text-primary hover:bg-primary-soft",
  destructive: "bg-error text-inverse hover:brightness-95",
};

const sizes: Record<ButtonSize, string> = {
  default: "h-11",
  // Compact hanya untuk desktop (DS §7.1); hit area tetap dijaga oleh padding.
  compact: "h-9",
};

export function buttonClasses(variant: ButtonVariant = "primary", size: ButtonSize = "default") {
  return cn(base, variants[variant], sizes[size]);
}

type ButtonProps = ComponentProps<"button"> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
  icon?: ReactNode;
  /** Label proses saat loading, mis. "Menerapkan…" */
  loadingLabel?: string;
  loading?: boolean;
};

export function Button({
  variant = "primary",
  size = "default",
  icon,
  loading = false,
  loadingLabel,
  className,
  children,
  disabled,
  type = "button",
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      className={cn(buttonClasses(variant, size), className)}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...rest}
    >
      {loading ? <Loader2 className="size-4 animate-spin" aria-hidden /> : icon}
      {loading && loadingLabel ? loadingLabel : children}
    </button>
  );
}

type ButtonLinkProps = ComponentProps<typeof Link> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
  icon?: ReactNode;
};

export function ButtonLink({
  variant = "secondary",
  size = "default",
  icon,
  className,
  children,
  ...rest
}: ButtonLinkProps) {
  return (
    <Link className={cn(buttonClasses(variant, size), className)} {...rest}>
      {icon}
      {children}
    </Link>
  );
}

type IconButtonProps = ComponentProps<"button"> & {
  /** Nama accessible wajib untuk tombol ikon (DS §12). */
  label: string;
  icon: ReactNode;
};

export function IconButton({ label, icon, className, type = "button", ...rest }: IconButtonProps) {
  return (
    <button
      type={type}
      aria-label={label}
      title={label}
      className={cn(
        "inline-flex size-11 shrink-0 items-center justify-center rounded-button border border-border-control bg-canvas/60 text-ink",
        "transition-colors duration-150 hover:bg-primary hover:text-inverse disabled:cursor-not-allowed disabled:opacity-55",
        className,
      )}
      {...rest}
    >
      {icon}
    </button>
  );
}
