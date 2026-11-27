"use client";

import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/cn";
import { formatDateRangeUTC } from "@/lib/format";
import { MAP_LAYERS, type MapLayerKey } from "@/lib/map/layers";
import type { MapCellsPayload } from "@/lib/map/cells";
import { Text } from "@/components/ui/Text";
import type { MapTheme } from "./map-tokens";
import { LegendSwatch, RampSwatch } from "./map-ui";
import { addDay, binLabels, rampFor } from "./map-expressions";

type MapLegendProps = {
  layer: MapLayerKey;
  data: MapCellsPayload;
  theme: MapTheme;
  defaultOpen?: boolean;
};

export function MapLegend({ layer, data, theme, defaultOpen = false }: MapLegendProps) {
  const def = MAP_LAYERS[layer];
  const ramp = rampFor(layer, theme);
  const dark = theme === "dark";
  const labels = data.bins ? binLabels(layer, data.bins) : [];
  const [pref, setPref] = useState<boolean | null>(null);
  const open = pref ?? defaultOpen;

  return (
    <div className="glass-strong absolute bottom-8 left-3 z-20 w-[min(var(--map-legend-width),calc(100%-var(--spacing)*6))] rounded-button border text-caption">
      <button
        type="button"
        onClick={() => setPref(!open)}
        aria-expanded={open}
        aria-label={open ? "Sembunyikan legenda" : "Tampilkan legenda"}
        className="flex min-h-11 w-full items-center justify-between gap-2 px-3 py-2 text-left transition-colors hover:bg-surface-subtle"
      >
        <span className="flex items-center gap-2">
          <RampSwatch colors={ramp} className="h-3 w-8" />
          <span className="font-bold tracking-wide uppercase text-ink">
            {def.metricLabel} ({def.unit})
          </span>
        </span>
        <span className="inline-flex size-7 shrink-0 items-center justify-center text-ink-muted transition-colors hover:text-ink">
          <ChevronDown className={cn("size-4 transition-transform duration-200", open && "rotate-180")} aria-hidden />
        </span>
      </button>

      {open ? (
        <div className="px-3 pb-3">
          <Text size="caption" tone="muted">
            {formatDateRangeUTC(data.start, addDay(data.end, -1))} · Skala kuantil, {data.bins?.classes ?? 0} kelas
          </Text>
          <ul className="mt-2 flex flex-col gap-1">
            {labels.map((label, i) => (
              <li key={label} className="flex items-center gap-2">
                <LegendSwatch color={ramp[Math.min(ramp.length - 1, i)]} theme={theme} />
                <span className="tabular text-ink">{label}</span>
              </li>
            ))}
          </ul>
          <Text size="caption" tone="muted" className="mt-2">
            {dark
              ? "Setiap titik mewakili satu kotak sekitar 11 × 11 km — bukan satu kapal dan bukan posisi tepat kapal. Area tanpa titik berarti tidak ada aktivitas tercatat."
              : "Setiap kotak berukuran sekitar 11 × 11 km dan bukan posisi tepat kapal. Area tanpa warna berarti tidak ada aktivitas tercatat."}
          </Text>
        </div>
      ) : null}
    </div>
  );
}
