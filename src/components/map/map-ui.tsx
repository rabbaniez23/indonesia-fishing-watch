import type { ComponentProps } from "react";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/cn";
import type { MapTheme } from "./map-tokens";

type RampSwatchProps = {
  /** Warna ramp, boleh berupa `var(--ramp-…)`. */
  colors: readonly string[];
  /**
   * `ends`: gradien ujung ke ujung (contoh warna di daftar layer);
   * `full`: gradien melewati semua kelas (legenda kontinu);
   * `steps`: kotak per kelas (legenda berkelas).
   */
  mode?: "ends" | "full" | "steps";
  /** Ukuran, mis. `h-3 w-6`. */
  className?: string;
};

/** Contoh warna ramp untuk daftar layer dan legenda. Dekoratif: label teks selalu ada di sebelahnya. */
export function RampSwatch({ colors, mode = "ends", className }: RampSwatchProps) {
  if (mode === "steps") {
    return (
      <span aria-hidden className={cn("flex shrink-0 overflow-hidden rounded-sm", className)}>
        {colors.map((c) => (
          <span key={c} className="h-full flex-1" style={{ background: c }} />
        ))}
      </span>
    );
  }
  const stops = mode === "full" ? colors : [colors[0], colors[colors.length - 1]];
  return <span aria-hidden className={cn("shrink-0 rounded-sm", className)} style={{ background: `linear-gradient(90deg, ${stops.join(", ")})` }} />;
}

/** Penanda satu kelas legenda: titik bercahaya di basemap gelap, kotak di basemap terang (mengikuti simbol di peta). */
export function LegendSwatch({ color, theme }: { color: string; theme: MapTheme }) {
  return (
    <span
      aria-hidden
      className={cn("size-3 shrink-0", theme === "dark" ? "rounded-full ring-2 ring-map-dark-sea" : "rounded-sm")}
      style={{ background: color }}
    />
  );
}

/** Tombol di toolbar yang melayang di atas peta: sekunder, ringkas, dengan bayangan agar terbaca di atas basemap. */
export function MapToolbarButton({ className, ...rest }: Omit<ComponentProps<typeof Button>, "variant" | "size">) {
  return <Button variant="secondary" size="compact" className={cn("shadow-card", className)} {...rest} />;
}
