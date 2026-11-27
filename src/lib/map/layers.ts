/**
 * Definisi layer kuantitatif peta (FR-03, DS §3.3, §8). Aman diimpor dari client component.
 *
 * Warna ramp tidak ditulis di sini: `ramp`/`rampDark` berisi rujukan CSS variable `--ramp-map-*` dari
 * `src/app/globals.css` (beserta catatan validasi paletnya). Dipakai langsung di `style` DOM; MapLibre
 * menerjemahkannya lewat `resolveRamp()` di `src/components/map/map-tokens.ts`.
 */

export type MapLayerKey = "fishingEffort" | "presence" | "sar";

type Ramp5 = [string, string, string, string, string];
/** `ramp("fishing")` → ["var(--ramp-map-fishing-1)", …, "var(--ramp-map-fishing-5)"]. */
const ramp = (name: string): Ramp5 => [1, 2, 3, 4, 5].map((i) => `var(--ramp-map-${name}-${i})`) as Ramp5;

export type MapLayerDef = {
  key: MapLayerKey;
  label: string;
  /** Label legenda/tooltip yang menyebut sifat metric. */
  metricLabel: string;
  unit: string;
  format: "hours" | "count";
  ramp: Ramp5;
  rampDark: Ramp5;
  caveat: string;
};

export const MAP_LAYERS: Record<MapLayerKey, MapLayerDef> = {
  fishingEffort: {
    key: "fishingEffort",
    label: "Penangkapan ikan",
    metricLabel: "Aktivitas penangkapan ikan",
    unit: "jam",
    format: "hours",
    ramp: ramp("fishing"),
    rampDark: ramp("fishing-dark"),
    caveat: "Perkiraan jam menangkap ikan dari pola gerak AIS — bukan jumlah ikan yang ditangkap.",
  },
  presence: {
    key: "presence",
    label: "Kehadiran kapal",
    metricLabel: "Kehadiran kapal",
    unit: "jam",
    format: "hours",
    ramp: ramp("presence"),
    rampDark: ramp("presence-dark"),
    caveat: "Total jam kapal ber-AIS berada di kotak ini — bukan jumlah kapal, bukan posisi tepat.",
  },
  sar: {
    key: "sar",
    label: "Radar satelit",
    metricLabel: "Deteksi radar satelit",
    unit: "deteksi",
    format: "count",
    ramp: ramp("sar"),
    rampDark: ramp("sar-dark"),
    caveat: "Kapal yang terlihat di citra radar, termasuk yang AIS-nya mati. Satu kapal bisa terhitung lebih dari sekali.",
  },
};

export const MAP_LAYER_KEYS = Object.keys(MAP_LAYERS) as MapLayerKey[];

export function isMapLayerKey(value: unknown): value is MapLayerKey {
  return typeof value === "string" && value in MAP_LAYERS;
}

/** Sel 0,1°: koordinat GFW adalah titik tengah (terbukti empiris, fixture 14–15). */
export const CELL_SIZE_DEG = 0.1;
export const CELL_HALF_DEG = CELL_SIZE_DEG / 2;
