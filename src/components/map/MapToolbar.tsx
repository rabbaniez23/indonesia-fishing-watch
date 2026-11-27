"use client";

import type { ReactNode } from "react";
import { Crosshair, Layers, Moon, Sun } from "lucide-react";
import { Chip } from "@/components/ui/Chip";
import { Banner } from "@/components/ui/Banner";
import { formatDateRangeUTC } from "@/lib/format";
import { MAP_LAYERS, type MapLayerKey } from "@/lib/map/layers";
import type { useOceanOverlay } from "./OceanOverlay";
import type { MapTheme } from "./map-tokens";
import { MapToolbarButton } from "./map-ui";
import { VIIRS_PERIOD } from "./ViirsOverlay";
import type { DensityKey } from "@/lib/viirs/grid";
import type { OceanVarKey } from "@/lib/oseanografi/types";
import type { LayerStatus } from "./MapExplorer";

type MapToolbarProps = {
  panelVisible: boolean;
  onTogglePanel: () => void;
  onResetBounds: () => void;
  theme: MapTheme;
  onToggleTheme: () => void;
  activeLayer: MapLayerKey;
  filter: { from: string; to: string };
  viirs: DensityKey | null;
  ocean: OceanVarKey | null;
  oceanOverlay: ReturnType<typeof useOceanOverlay>;
  customLayersCount: number;
  statusSlot: ReactNode;
  mapError: string | null;
  regionError: boolean;
  layerStatus: LayerStatus;
  data: unknown;
  dataError: string | null;
};

export function MapToolbar({
  panelVisible,
  onTogglePanel,
  onResetBounds,
  theme,
  onToggleTheme,
  activeLayer,
  filter,
  viirs,
  ocean,
  oceanOverlay,
  customLayersCount,
  statusSlot,
  mapError,
  regionError,
  layerStatus,
  data,
  dataError,
}: MapToolbarProps) {
  const layerDef = MAP_LAYERS[activeLayer];

  return (
    <div className="pointer-events-none absolute inset-x-3 top-3 z-30 flex flex-col gap-2 pr-14">
      {/* Tombol aksi utama & badge status terorganisasi */}
      <div className="pointer-events-auto flex flex-wrap items-center gap-2">
        <MapToolbarButton
          icon={<Layers className="size-4" aria-hidden />}
          onClick={onTogglePanel}
          aria-expanded={panelVisible}
        >
          {panelVisible ? "Sembunyikan panel" : "Pengaturan peta"}
        </MapToolbarButton>

        <MapToolbarButton
          icon={<Crosshair className="size-4" aria-hidden />}
          onClick={onResetBounds}
        >
          Reset wilayah
        </MapToolbarButton>

        <MapToolbarButton
          icon={theme === "dark" ? <Sun className="size-4" aria-hidden /> : <Moon className="size-4" aria-hidden />}
          onClick={onToggleTheme}
        >
          {theme === "dark" ? "Peta terang" : "Peta gelap"}
        </MapToolbarButton>

        <div className="hidden h-5 w-px bg-border/80 sm:block" aria-hidden />

        {/* Indikator layer aktif */}
        <div className="flex flex-wrap items-center gap-1.5">
          <Chip>
            {layerDef.label} · {formatDateRangeUTC(filter.from, filter.to)}
          </Chip>
          {viirs ? <Chip>+ VIIRS · {VIIRS_PERIOD}</Chip> : null}
          {ocean && oceanOverlay.meta ? (
            <Chip>
              + Laut · {oceanOverlay.meta.label} · {oceanOverlay.month}
            </Chip>
          ) : null}
          {customLayersCount > 0 ? (
            <Chip>+ {customLayersCount} Layer Kustom</Chip>
          ) : null}
        </div>
      </div>

      {/* Status loading antrean */}
      {statusSlot ? <div className="pointer-events-auto max-w-xl">{statusSlot}</div> : null}

      {/* Banner peringatan atau galat */}
      <div className="pointer-events-auto max-w-xl" aria-live="polite">
        {mapError ? <Banner tone="error" title={mapError} /> : null}
        {regionError ? <Banner tone="error" title="Garis batas wilayah gagal dimuat." /> : null}
        {layerStatus.status === "failed" && !data ? (
          <Banner
            tone="error"
            title={`Data ${layerDef.label.toLowerCase()} gagal dimuat (${layerStatus.error?.code ?? "galat"}).`}
          >
            Area peta tanpa sel bukan berarti tidak ada aktivitas.
          </Banner>
        ) : null}
        {dataError ? <Banner tone="error" title="Data peta belum bisa dimuat.">{dataError}</Banner> : null}
        {layerStatus.status === "stale" ? (
          <Banner tone="warning" title="Menampilkan data tersimpan terakhir; pembaruan belum berhasil." />
        ) : null}
      </div>
    </div>
  );
}
