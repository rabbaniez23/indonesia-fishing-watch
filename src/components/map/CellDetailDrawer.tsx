"use client";

import { DetailDrawer } from "@/components/ui/DetailDrawer";
import { StateView } from "@/components/ui/StateView";
import { DataTable } from "@/components/ui/DataTable";
import { Heading } from "@/components/ui/Heading";
import { Text } from "@/components/ui/Text";
import { SaveFindingButton } from "@/components/findings/SaveFindingButton";
import { ProvenanceDetails } from "@/components/analysis/ProvenanceDetails";
import { formatCount, formatDateRangeUTC, formatLatLon } from "@/lib/format";
import { MAP_LAYERS, type MapLayerKey } from "@/lib/map/layers";
import type { CellDetail } from "@/lib/map/cells";
import { addDay, formatValue } from "./map-expressions";

type CellDetailDrawerProps = {
  selected: { lat: number; lon: number } | null;
  onClose: () => void;
  layer: MapLayerKey;
  filter: { regionId: string; from: string; to: string };
  detail: CellDetail | null;
  state: "idle" | "loading" | "error";
  resultId: string | null;
  canCreateFinding: boolean;
};

export function CellDetailDrawer({
  selected,
  onClose,
  layer,
  filter,
  detail,
  state,
  resultId,
  canCreateFinding,
}: CellDetailDrawerProps) {
  const layerDef = MAP_LAYERS[layer];

  return (
    <DetailDrawer
      open={!!selected}
      onClose={onClose}
      title="Detail lokasi"
      subtitle={`${layerDef.metricLabel} · ${formatDateRangeUTC(filter.from, filter.to)}`}
      actions={
        detail && resultId ? (
          <SaveFindingButton
            canCreate={canCreateFinding}
            filter={{ regionId: filter.regionId, from: filter.from, to: filter.to }}
            defaultTitle={`${layerDef.metricLabel} tinggi di ${formatLatLon(detail.lat, detail.lon)}`}
            source={{
              type: "cell",
              resultId,
              layer,
              lat: detail.lat,
              lon: detail.lon,
              value: detail.value,
              unit: layerDef.unit,
              datasetResolved: detail.provenance.datasetResolved,
              fetchedAt: detail.provenance.fetchedAt,
            }}
          />
        ) : undefined
      }
    >
      <CellDetailBody layer={layer} detail={detail} state={state} />
    </DetailDrawer>
  );
}

function CellDetailBody({
  layer,
  detail,
  state,
}: {
  layer: MapLayerKey;
  detail: CellDetail | null;
  state: "idle" | "loading" | "error";
}) {
  const def = MAP_LAYERS[layer];
  if (state === "loading") return <StateView state="loading" title="Memuat detail…" />;
  if (state === "error") return <StateView state="error">Detail belum bisa dimuat.</StateView>;
  if (!detail) return <StateView state="unknown" title="Tidak ada aktivitas tercatat di kotak ini." />;

  return (
    <div className="flex flex-col gap-4">
      <div>
        <p className="tabular text-metric-mobile font-bold">
          {formatValue(layer, detail.value)}{" "}
          <Text as="span" tone="muted" className="font-normal">
            {def.unit}
          </Text>
        </p>
        <Text size="caption" tone="muted">
          Urutan ke-{formatCount(detail.rank)} dari {formatCount(detail.cellCount)} kotak ·{" "}
          {formatDateRangeUTC(detail.start, addDay(detail.end, -1))}
        </Text>
        <Text size="caption" tone="muted" className="mt-1">
          {def.caveat}
        </Text>
      </div>

      <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-caption">
        <dt className="text-ink-muted">Titik tengah</dt>
        <dd>{formatLatLon(detail.lat, detail.lon)}</dd>
        <dt className="text-ink-muted">Batas kotak</dt>
        <dd>
          {formatLatLon(detail.bounds.south, detail.bounds.west)} s.d.{" "}
          {formatLatLon(detail.bounds.north, detail.bounds.east)}
        </dd>
      </dl>

      <div>
        <Heading as="h3" size="body" className="mb-2">
          Menurut bendera kapal
        </Heading>
        <DataTable
          caption="Aktivitas di kotak ini menurut bendera kapal"
          rows={detail.byFlag.map(([flag, value, ids], i) => ({ flag, value, ids, i }))}
          rowKey={(r) => String(r.i)}
          columns={[
            {
              key: "flag",
              header: "Bendera",
              cell: (r) => r.flag ?? <Text as="span" tone="muted">Tidak diketahui</Text>,
            },
            { key: "v", header: def.unit, align: "right", cell: (r) => formatValue(layer, r.value) },
            { key: "ids", header: "Kapal", align: "right", cell: (r) => (r.ids === null ? "—" : formatCount(r.ids)) },
          ]}
        />
        <Text size="caption" tone="muted" className="mt-2">
          “Kapal” = jumlah identitas kapal per bendera. Satu kapal bisa muncul di lebih dari satu baris, jadi kolom ini
          tidak dijumlahkan.
        </Text>
      </div>

      <Text size="caption" tone="muted">
        Nama kapal per kotak belum bisa ditampilkan. Cari kapalnya di menu Kapal.
      </Text>

      <ProvenanceDetails provenance={detail.provenance} summary="Sumber data" />
    </div>
  );
}
