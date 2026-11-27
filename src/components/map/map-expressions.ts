import { CELL_HALF_DEG, MAP_LAYERS, type MapLayerKey } from "@/lib/map/layers";
import type { Bins } from "@/lib/map/bins";
import { formatCount, formatHours } from "@/lib/format";
import { resolveRamp, type MapTheme } from "./map-tokens";

export function formatValue(layer: MapLayerKey, value: number): string {
  return MAP_LAYERS[layer].format === "hours" ? formatHours(value) : formatCount(value);
}

export function binLabels(layer: MapLayerKey, bins: Bins): string[] {
  const f = (v: number) => formatValue(layer, v);
  const edges = [bins.min, ...bins.thresholds];
  return edges.map((lo, i) =>
    i < edges.length - 1 ? `${f(lo)} – < ${f(edges[i + 1])}` : `≥ ${f(lo)} (maks. ${f(bins.max)})`,
  );
}

export function rampFor(layer: MapLayerKey, theme: MapTheme): string[] {
  return theme === "dark" ? MAP_LAYERS[layer].rampDark : MAP_LAYERS[layer].ramp;
}

export function cellsToGeoJSON(flat: number[]) {
  const features = [];
  for (let i = 0; i < flat.length; i += 3) {
    const lat = flat[i];
    const lon = flat[i + 1];
    const w = lon - CELL_HALF_DEG;
    const e = lon + CELL_HALF_DEG;
    const s = lat - CELL_HALF_DEG;
    const n = lat + CELL_HALF_DEG;
    features.push({
      type: "Feature" as const,
      id: i / 3,
      properties: { lat, lon, v: flat[i + 2] },
      geometry: { type: "Polygon" as const, coordinates: [[[w, s], [e, s], [e, n], [w, n], [w, s]]] },
    });
  }
  return { type: "FeatureCollection" as const, features };
}

export function cellsToPoints(flat: number[]) {
  const features = [];
  for (let i = 0; i < flat.length; i += 3) {
    features.push({
      type: "Feature" as const,
      id: i / 3,
      properties: { v: flat[i + 2] },
      geometry: { type: "Point" as const, coordinates: [flat[i + 1], flat[i]] },
    });
  }
  return { type: "FeatureCollection" as const, features };
}

/** Jari-jari titik ≈ ¾ setengah kotak 0,1° di zoom ≥ 6; kelas teramai sedikit lebih besar. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function dotRadiusExpression(bins: Bins | null, scale = 1): any {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const factor: any[] = ["step", ["get", "v"], 0.8];
  bins?.thresholds.forEach((t, i) => factor.push(t, 0.8 + 0.1 * (i + 1)));
  const f = bins ? factor : 1;
  return [
    "interpolate",
    ["exponential", 2],
    ["zoom"],
    3,
    ["*", 1.6 * scale, f],
    5,
    ["*", 2.4 * scale, f],
    6,
    ["*", 3.4 * scale, f],
    11,
    ["*", 108 * scale, f],
  ];
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function fillColorExpression(layer: MapLayerKey, bins: Bins | null, theme: MapTheme = "light"): any {
  const ramp = resolveRamp(rampFor(layer, theme));
  if (!bins) return ramp[0];
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const expr: any[] = ["step", ["get", "v"], ramp[0]];
  bins.thresholds.forEach((t, i) => expr.push(t, ramp[Math.min(ramp.length - 1, i + 1)]));
  return expr;
}

export function addDay(day: string, n: number): string {
  return new Date(Date.parse(`${day}T00:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);
}
