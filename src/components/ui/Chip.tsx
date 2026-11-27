import type { ComponentProps } from "react";
import { cn } from "@/lib/cn";

/** DESIGN.md §5: sudut tajam, juga untuk chip; terpilih = inversi putih. */
export type ChipVariant = "overlay" | "accent";

const chipVariants: Record<ChipVariant, string> = {
  /** Konteks aktif yang melayang di atas peta/konten. */
  overlay: "glass-strong border px-3 py-1 text-ink",
  /** Jumlah kecil di samping judul. */
  accent: "bg-accent px-2 py-0.5 font-bold text-inverse",
};

type ChipProps = ComponentProps<"span"> & { variant?: ChipVariant };

/** Chip informasi (tidak interaktif). Untuk pilihan yang bisa ditekan pakai `ToggleChip`. */
export function Chip({ variant = "overlay", className, ...rest }: ChipProps) {
  return <span className={cn("inline-flex items-center gap-1 text-caption", chipVariants[variant], className)} {...rest} />;
}

export type ToggleChipSize = "sm" | "md";

const toggleSizes: Record<ToggleChipSize, string> = {
  sm: "h-8 px-2.5 text-caption",
  md: "h-9 px-3",
};

/** Kelas chip pilihan; dipakai juga untuk `<Link>` yang berperan sebagai pilihan (mis. navigasi metrik). */
export function toggleChipClasses(selected: boolean, size: ToggleChipSize = "md") {
  return cn(
    "inline-flex items-center gap-2 border transition-colors duration-150",
    toggleSizes[size],
    selected ? "border-primary bg-primary font-bold text-inverse" : "border-border-control bg-surface text-ink hover:bg-surface-subtle",
  );
}

type ToggleChipProps = Omit<ComponentProps<"button">, "aria-pressed"> & { pressed: boolean; size?: ToggleChipSize };

/** Satu pilihan dalam kelompok chip; status terpilih diumumkan lewat `aria-pressed`. */
export function ToggleChip({ pressed, size = "md", className, type = "button", ...rest }: ToggleChipProps) {
  return <button type={type} aria-pressed={pressed} className={cn(toggleChipClasses(pressed, size), className)} {...rest} />;
}
