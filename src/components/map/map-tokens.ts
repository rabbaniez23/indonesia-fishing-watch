/**
 * Jembatan token CSS → MapLibre. Warna peta didefinisikan sekali di `src/app/globals.css` (`--map-*`, `--ramp-*`).
 * Komponen DOM memakai var() langsung; paint property MapLibre butuh warna literal, jadi dibaca di sini saat runtime.
 * Hanya dipanggil di browser (setelah peta dibuat).
 */

export type MapTheme = "dark" | "light";

/** Rujukan CSS variable yang bisa dipakai langsung di `style` DOM, mis. `background: cssVar("--ramp-viirs-1")`. */
export const cssVar = (name: `--${string}`) => `var(${name})` as const;

/** Ramp sebagai daftar rujukan var(); `prefix` tanpa nomor kelas, mis. `--ramp-viirs-dark`. */
export function rampVars(prefix: `--${string}`, classes: number): string[] {
  return Array.from({ length: classes }, (_, i) => cssVar(`${prefix}-${i + 1}`));
}

function readVar(name: string): string {
  const value = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  if (!value && process.env.NODE_ENV !== "production") console.warn(`[map-tokens] CSS variable ${name} kosong; periksa globals.css.`);
  return value;
}

/** `var(--x)` → nilai warna terhitung; nilai lain dikembalikan apa adanya. */
export function resolveColor(value: string): string {
  const match = /^var\((--[\w-]+)\)$/.exec(value.trim());
  return match ? readVar(match[1]) : value;
}

export const resolveRamp = (ramp: readonly string[]) => ramp.map(resolveColor);

/** Panjang dalam px dari token, mis. `--map-panel-width: 280px` → 280. */
export function readLength(name: `--${string}`): number {
  return Number.parseFloat(readVar(name));
}

export type BasemapColors = {
  sea: string;
  land: string;
  region: string;
  outline: string;
  arrow: string;
  /** Hanya basemap gelap: warna label tempat dan perairan. */
  label?: string;
  labelWater?: string;
};

export function basemapColors(theme: MapTheme): BasemapColors {
  const v = (key: string) => readVar(`--map-${theme}-${key}`);
  return {
    sea: v("sea"),
    land: v("land"),
    region: v("region"),
    outline: v("outline"),
    arrow: v("arrow"),
    ...(theme === "dark" ? { label: v("label"), labelWater: v("label-water") } : {}),
  };
}

export const mapColor = {
  cellPlaceholder: () => readVar("--map-cell-placeholder"),
  markerStroke: () => readVar("--map-marker-stroke"),
};
