"use client";

import { Dialog } from "@/components/ui/Dialog";
import { DataTable } from "@/components/ui/DataTable";
import { Text } from "@/components/ui/Text";
import { Button } from "@/components/ui/Button";
import { formatLatLon } from "@/lib/format";
import type { MapLayerKey } from "@/lib/map/layers";
import { MAP_LAYERS } from "@/lib/map/layers";
import { formatValue } from "./map-expressions";

export type TopCellRow = {
  rank: number;
  lat: number;
  lon: number;
  value: number;
};

type TopLocationsDialogProps = {
  open: boolean;
  onClose: () => void;
  layer: MapLayerKey;
  rows: TopCellRow[];
  onSelectCell: (cell: { lat: number; lon: number }) => void;
};

export function TopLocationsDialog({
  open,
  onClose,
  layer,
  rows,
  onSelectCell,
}: TopLocationsDialogProps) {
  const layerDef = MAP_LAYERS[layer];

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="50 Lokasi Teramai"
      description={`Daftar 50 sel grid 0,1° teratas berdasarkan ${layerDef.metricLabel.toLowerCase()} (${layerDef.unit}).`}
      size="form"
    >
      <div className="flex max-h-[60vh] flex-col overflow-y-auto">
        <DataTable
          caption={`50 lokasi teramai · ${layerDef.metricLabel}`}
          rows={rows}
          rowKey={(r) => `${r.lat},${r.lon}`}
          columns={[
            {
              key: "rank",
              header: "#",
              align: "right",
              cell: (r) => <span className="tabular font-bold text-ink-muted">{r.rank}</span>,
            },
            {
              key: "loc",
              header: "Koordinat Titik Tengah",
              cell: (r) => (
                <Text as="span" size="caption" className="font-mono">
                  {formatLatLon(r.lat, r.lon)}
                </Text>
              ),
            },
            {
              key: "v",
              header: `${layerDef.metricLabel} (${layerDef.unit})`,
              align: "right",
              cell: (r) => <span className="tabular font-semibold text-accent">{formatValue(layer, r.value)}</span>,
            },
            {
              key: "go",
              header: "Aksi",
              align: "right",
              cell: (r) => (
                <Button
                  variant="secondary"
                  size="compact"
                  onClick={() => {
                    onSelectCell(r);
                    onClose();
                  }}
                >
                  Sorot Peta
                </Button>
              ),
            },
          ]}
        />
      </div>
    </Dialog>
  );
}
