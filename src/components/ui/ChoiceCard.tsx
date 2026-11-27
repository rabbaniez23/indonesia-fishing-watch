import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/cn";

type ChoiceCardProps = Omit<ComponentProps<"input">, "type" | "title" | "size"> & {
  type: "radio" | "checkbox";
  title: ReactNode;
  /** Baris kedua: unit, periode, atau badge status. */
  description?: ReactNode;
  /** Elemen sebelum teks, mis. contoh warna. */
  leading?: ReactNode;
  /** Elemen di ujung kanan, mis. ikon jenis. */
  trailing?: ReactNode;
  /** `compact` untuk daftar panjang; tinggi tetap ≥ 36 px. */
  density?: "default" | "compact";
};

/** Radio/checkbox dalam kotak yang seluruhnya bisa diklik; terpilih = border primary + latar primary-soft. */
export function ChoiceCard({ type, title, description, leading, trailing, density = "default", checked, className, ...input }: ChoiceCardProps) {
  const compact = density === "compact";
  return (
    <label
      className={cn(
        "flex cursor-pointer items-center rounded-button border transition-colors duration-150",
        compact ? "min-h-9 gap-2.5 px-2.5 py-1.5 text-caption" : "min-h-11 gap-3 px-3 py-2",
        checked ? "border-primary bg-primary-soft" : "border-border hover:bg-surface-subtle",
        className,
      )}
    >
      <input type={type} checked={checked} className={cn("shrink-0 accent-primary", compact ? "size-3.5" : "size-4")} {...input} />
      {leading}
      <span className="flex min-w-0 flex-1 flex-col items-start gap-1">
        <span className={cn("font-medium", compact && "max-w-full truncate")}>{title}</span>
        {description ? <span className="flex flex-wrap items-center gap-2 text-caption text-ink-muted">{description}</span> : null}
      </span>
      {trailing}
    </label>
  );
}
