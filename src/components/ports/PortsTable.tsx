"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Search, ArrowUpDown } from "lucide-react";
import { DataTable } from "@/components/ui/DataTable";
import { Button } from "@/components/ui/Button";
import type { PortSummary } from "@/lib/ports/aggregate";
import { formatCount, formatDateUTC, formatDuration } from "@/lib/format";

type SortKey = "visits" | "vessels" | "duration";

const SORTS: Record<SortKey, { label: string; value: (p: PortSummary) => number }> = {
  visits: { label: "Kunjungan terbanyak", value: (p) => p.visits },
  vessels: { label: "Kapal terbanyak", value: (p) => p.vessels },
  duration: { label: "Singgah terlama", value: (p) => p.medianDurationHours ?? -1 },
};

/** Tabel referensi pelabuhan dari kunjungan teramati: cari, urutkan, tampilkan bertahap. */
export function PortsTable({ ports, detailQuery }: { ports: PortSummary[]; detailQuery: string }) {
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<SortKey>("visits");
  const [limit, setLimit] = useState(50);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const rows = q
      ? ports.filter((p) => (p.name ?? "").toLowerCase().includes(q) || (p.portId ?? "").toLowerCase().includes(q))
      : ports;
    return [...rows].sort((a, b) => SORTS[sort].value(b) - SORTS[sort].value(a));
  }, [ports, query, sort]);

  const shown = filtered.slice(0, limit);

  return (
    <div className="flex flex-col gap-4">
      {/* Search & sort controls */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <label htmlFor="port-q" className="text-caption font-bold tracking-[0.14em] text-ink-muted uppercase">
            Cari pelabuhan
          </label>
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-muted" aria-hidden />
            <input
              id="port-q"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setLimit(50);
              }}
              placeholder="Cari nama atau kode pelabuhan…"
              className="h-11 w-full border border-border-control bg-surface pl-10 pr-3 text-ink placeholder:text-ink-muted/60 focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent/40"
            />
          </div>
        </div>
        <div className="flex flex-col gap-1">
          <label htmlFor="port-sort" className="text-caption font-bold tracking-[0.14em] text-ink-muted uppercase">
            <span className="inline-flex items-center gap-1.5">
              <ArrowUpDown className="size-3.5" aria-hidden />
              Urutkan
            </span>
          </label>
          <select
            id="port-sort"
            value={sort}
            onChange={(e) => setSort(e.target.value as SortKey)}
            className="h-11 border border-border-control bg-surface px-3 text-ink focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent/40"
          >
            {Object.entries(SORTS).map(([key, s]) => (
              <option key={key} value={key}>
                {s.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Results count */}
      <div className="flex items-center justify-between">
        <p className="text-caption text-ink-muted" aria-live="polite">
          <span className="tabular font-semibold text-ink">{formatCount(filtered.length)}</span> pelabuhan
          {query ? (
            <>
              {" "}ditemukan untuk <span className="font-medium text-accent">&ldquo;{query}&rdquo;</span>
            </>
          ) : (
            ""
          )}
        </p>
        {query && filtered.length !== ports.length ? (
          <button
            type="button"
            onClick={() => setQuery("")}
            className="text-caption text-ink-muted underline underline-offset-2 hover:text-ink"
          >
            Hapus filter pencarian
          </button>
        ) : null}
      </div>

      <DataTable
        caption="Daftar pelabuhan"
        rows={shown}
        rowKey={(p) => p.portId ?? "__tanpa_id__"}
        emptyText="Tidak ada pelabuhan yang cocok dengan pencarian."
        columns={[
          {
            key: "port",
            header: "Pelabuhan",
            cell: (p) =>
              p.portId ? (
                <div className="min-w-[170px]">
                  <Link
                    href={`/ports/${encodeURIComponent(p.portId)}?${detailQuery}`}
                    className="font-medium text-primary underline-offset-2 hover:text-accent hover:underline"
                  >
                    {p.name ?? "Nama tidak tersedia"}
                  </Link>
                  <p className="font-mono text-caption text-ink-muted">{p.portId}</p>
                </div>
              ) : (
                <span className="text-ink-muted">Tanpa kode pelabuhan</span>
              ),
          },
          { key: "flag", header: "Negara", cell: (p) => p.flag ?? <span className="text-ink-muted">—</span> },
          {
            key: "visits",
            header: "Kunjungan",
            align: "right",
            cell: (p) => <span className="tabular font-semibold">{formatCount(p.visits)}</span>,
          },
          {
            key: "vessels",
            header: "Kapal",
            align: "right",
            cell: (p) => <span className="tabular">{formatCount(p.vessels)}</span>,
          },
          { key: "dur", header: "Durasi median", align: "right", cell: (p) => formatDuration(p.medianDurationHours) },
          {
            key: "conf",
            header: "Akurasi tinggi",
            align: "right",
            cell: (p) => {
              const pct = Math.round((p.confidence["4"] / Math.max(1, p.visits)) * 100);
              return (
                <span className={pct >= 80 ? "text-success" : pct >= 50 ? "text-warning" : "text-ink-muted"}>
                  {pct}%
                </span>
              );
            },
          },
          { key: "last", header: "Kunjungan terakhir", cell: (p) => <span className="whitespace-nowrap">{formatDateUTC(p.lastStart)}</span> },
        ]}
      />

      {filtered.length > limit ? (
        <div className="flex items-center gap-4">
          <Button variant="secondary" onClick={() => setLimit((l) => l + 50)}>
            Tampilkan 50 lagi
          </Button>
          <span className="text-caption text-ink-muted">
            {formatCount(filtered.length - limit)} pelabuhan tersisa
          </span>
        </div>
      ) : null}
    </div>
  );
}
