"use client";

import { useState, type ReactNode } from "react";
import { ChevronDown, ExternalLink } from "lucide-react";
import { cn } from "@/lib/cn";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { ChoiceCard } from "@/components/ui/ChoiceCard";
import { RangeField } from "@/components/ui/Field";
import { InfoTip } from "@/components/ui/InfoTip";
import { Section } from "@/components/ui/Section";
import { Text } from "@/components/ui/Text";
import { TextLink } from "@/components/ui/TextLink";
import { formatCount, formatLatLon } from "@/lib/format";
import { MAP_LAYER_KEYS, MAP_LAYERS, type MapLayerKey } from "@/lib/map/layers";
import type { MapCellsPayload } from "@/lib/map/cells";
import type { OceanVarKey } from "@/lib/oseanografi/types";
import type { DensityKey } from "@/lib/viirs/grid";
import type { MapTheme } from "./map-tokens";
import { RampSwatch } from "./map-ui";
import { formatValue, rampFor } from "./map-expressions";
import { OceanLayerControl, type useOceanOverlay } from "./OceanOverlay";
import { ViirsLayerControl, type useViirsOverlay } from "./ViirsOverlay";
import { CustomLayersControl, type useCustomLayersOverlay } from "./CustomLayersOverlay";
import type { LayerStatus } from "./MapExplorer";

type OceanOverlayState = ReturnType<typeof useOceanOverlay>;
type ViirsOverlayState = ReturnType<typeof useViirsOverlay>;
type CustomLayersOverlayState = ReturnType<typeof useCustomLayersOverlay>;

type MapPanelProps = {
  theme: MapTheme;
  shownLayer: MapLayerKey;
  onChangeLayer: (key: MapLayerKey) => void;
  layers: Record<MapLayerKey, LayerStatus>;
  viirs: DensityKey | null;
  onChangeViirs: (v: DensityKey | null) => void;
  viirsOverlay: ViirsOverlayState;
  ocean: OceanVarKey | null;
  onChangeOcean: (v: OceanVarKey | null) => void;
  oceanOverlay: OceanOverlayState;
  oceanOpacity: number;
  onOceanOpacityChange: (v: number) => void;
  customLayersOverlay: CustomLayersOverlayState;
  opacity: number;
  onOpacityChange: (v: number) => void;
  data: MapCellsPayload | null;
  topCell: { rank: number; lat: number; lon: number; value: number } | null;
  onOpenTopLocations: () => void;
  region: { name: string; source: string };
};

export function MapPanel({
  theme,
  shownLayer,
  onChangeLayer,
  layers,
  viirs,
  onChangeViirs,
  viirsOverlay,
  ocean,
  onChangeOcean,
  oceanOverlay,
  oceanOpacity,
  onOceanOpacityChange,
  customLayersOverlay,
  opacity,
  onOpacityChange,
  data,
  topCell,
  onOpenTopLocations,
  region,
}: MapPanelProps) {
  const layerDef = MAP_LAYERS[shownLayer];

  return (
    <div className="flex flex-col gap-5 p-4">
      {/* 1. Layer Utama (AIS) */}
      <Section
        as="fieldset"
        title="Lapisan Utama (AIS)"
        description={`Pilih satu jenis data. ${theme === "dark" ? "Makin terang titiknya" : "Makin gelap warnanya"}, makin ramai aktivitasnya.`}
      >
        <div className="flex flex-col gap-2">
          {MAP_LAYER_KEYS.map((key) => {
            const def = MAP_LAYERS[key];
            const isSelected = key === shownLayer;
            const st =
              !isSelected && layers[key].status === "pending"
                ? { tone: "neutral" as const, label: "Belum dimuat" }
                : STATUS_BADGE[layers[key].status];

            return (
              <ChoiceCard
                key={key}
                type="radio"
                name="map-layer"
                value={key}
                checked={isSelected}
                onChange={() => onChangeLayer(key)}
                leading={<RampSwatch colors={rampFor(key, theme)} className="h-3 w-6" />}
                title={def.label}
                description={
                  <span className="flex items-center gap-2">
                    <span>{def.unit}</span>
                    <Badge tone={st.tone}>{st.label}</Badge>
                  </span>
                }
              />
            );
          })}
        </div>
      </Section>

      {/* 2. Accordion: Lapisan Tambahan (VIIRS Satelit) */}
      <CollapsibleSection
        title="Satelit VIIRS (Kapal Malam)"
        badge={
          viirs ? (
            <Badge tone="success">Aktif</Badge>
          ) : (
            <span className="text-caption text-ink-muted">Nonaktif</span>
          )
        }
        defaultOpen={!!viirs}
      >
        <ViirsLayerControl
          selection={viirs}
          onChange={onChangeViirs}
          status={viirsOverlay.status}
          max={viirsOverlay.max}
          theme={theme}
        />
      </CollapsibleSection>

      {/* 3. Accordion: Kondisi Laut (Oseanografi Copernicus) */}
      <CollapsibleSection
        title="Kondisi Laut (Copernicus)"
        badge={
          ocean ? (
            <Badge tone="success">Aktif</Badge>
          ) : (
            <span className="text-caption text-ink-muted">Nonaktif</span>
          )
        }
        defaultOpen={!!ocean}
      >
        <OceanLayerControl
          selection={ocean}
          onChange={onChangeOcean}
          overlay={oceanOverlay}
          opacity={oceanOpacity}
          onOpacityChange={onOceanOpacityChange}
        />
      </CollapsibleSection>

      {/* 4. Accordion: Lapisan Spasial Kustom */}
      <CollapsibleSection
        title="Lapisan Spasial Kustom"
        badge={
          customLayersOverlay.selectedLayerIds.size > 0 ? (
            <Badge tone="info">{customLayersOverlay.selectedLayerIds.size} Aktif</Badge>
          ) : (
            <span className="text-caption text-ink-muted">0 Aktif</span>
          )
        }
        defaultOpen={customLayersOverlay.selectedLayerIds.size > 0}
      >
        <CustomLayersControl
          layers={customLayersOverlay.availableLayers}
          selectedIds={customLayersOverlay.selectedLayerIds}
          onToggle={customLayersOverlay.toggleLayer}
        />
      </CollapsibleSection>

      {/* 5. Slider Kepekatan & Ringkasan */}
      <div className="flex flex-col gap-4 border-t border-border/60 pt-4">
        <RangeField
          label="Kepekatan warna lapisan"
          min={0.3}
          max={1}
          step={0.05}
          value={opacity}
          onValueChange={onOpacityChange}
        />

        {data ? (
          <div className="flex flex-col gap-2 rounded-card border border-border bg-surface-subtle p-3 text-caption">
            <span className="font-bold tracking-wider text-ink uppercase">Ringkasan Aktivitas</span>
            <Text tone="muted">
              <span className="tabular font-semibold text-ink">{formatCount(data.cellCount)}</span> kotak beraktivitas ·{" "}
              total <span className="tabular font-semibold text-ink">{formatValue(shownLayer, data.total)}</span> {layerDef.unit}.
              {topCell
                ? ` Lokasi teramai ${formatValue(shownLayer, topCell.value)} ${layerDef.unit} di ${formatLatLon(topCell.lat, topCell.lon)}.`
                : ""}
            </Text>
            <Button
              variant="secondary"
              size="compact"
              className="mt-1 w-full"
              icon={<ExternalLink className="size-3.5" aria-hidden />}
              onClick={onOpenTopLocations}
            >
              Lihat 50 Lokasi Teramai
            </Button>
          </div>
        ) : null}

        <div className="flex items-center justify-between gap-1.5 border-t border-border/60 pt-2.5 text-caption text-ink-muted">
          <div className="truncate">
            Batas wilayah: <span className="font-medium text-ink">{region.name}</span>
          </div>
          <InfoTip label={`Sumber data batas ${region.name}`}>
            <div className="flex flex-col gap-1.5">
              <span className="font-bold text-ink">Sumber Batas Wilayah</span>
              <p className="text-caption leading-relaxed text-ink-muted">
                {region.source}
              </p>
              <p className="border-t border-border/60 pt-1.5 text-caption leading-relaxed text-ink-muted">
                Aktivitas kapal bersumber dari laporan Global Fishing Watch untuk wilayah koordinat ini.
              </p>
              <TextLink href="/dokumentasi/sumber-data" className="mt-1 text-caption">
                Lihat metodologi data &rarr;
              </TextLink>
            </div>
          </InfoTip>
        </div>
      </div>
    </div>
  );
}

function CollapsibleSection({
  title,
  badge,
  defaultOpen = false,
  children,
}: {
  title: string;
  badge?: ReactNode;
  defaultOpen?: boolean;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <div className="flex flex-col border-t border-border/60 pt-3">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="flex min-h-8 w-full items-center justify-between text-left text-caption font-bold tracking-[0.14em] text-ink-muted uppercase transition-colors hover:text-ink"
      >
        <span className="flex items-center gap-2">
          <span>{title}</span>
          {badge}
        </span>
        <ChevronDown className={cn("size-4 shrink-0 transition-transform duration-200", open && "rotate-180")} aria-hidden />
      </button>
      {open ? <div className="pt-3">{children}</div> : null}
    </div>
  );
}

const STATUS_BADGE = {
  ready: { tone: "success" as const, label: "Siap" },
  stale: { tone: "warning" as const, label: "Hasil tersimpan" },
  pending: { tone: "info" as const, label: "Memuat" },
  failed: { tone: "error" as const, label: "Gagal" },
};
