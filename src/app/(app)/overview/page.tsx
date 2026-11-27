import type { Metadata } from "next";
import { Suspense } from "react";
import { ReportLoader } from "@/components/analysis/ReportLoader";
import { TrendChart, type TrendSeries } from "@/components/charts/TrendChart";
import { PageContainer } from "@/components/layout/PageContainer";
import { Badge } from "@/components/ui/Badge";
import { QuickStart } from "@/components/layout/QuickStart";
import { DownloadDataLinks } from "@/components/reports/DownloadDataLinks";
import { regionNote } from "@/components/layout/RegionNotice";
import { GLOSSARY, METRIC_COPY, VESSEL_COUNT_COPY } from "@/lib/copy";
import { Card, CardHeader } from "@/components/ui/Card";
import { DataNotes } from "@/components/ui/DataNotes";
import { DataTable } from "@/components/ui/DataTable";
import { MetricCard, type MetricComparison } from "@/components/ui/MetricCard";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageSources } from "@/components/ui/PageSources";
import { StateView } from "@/components/ui/StateView";
import { Text } from "@/components/ui/Text";
import { TextLink } from "@/components/ui/TextLink";
import type { Cell, DailyResult } from "@/lib/analysis/aggregate";
import { buildOverview, kpiChange, KPI_DATASETS, type KpiDataset, type Part } from "@/lib/analysis/overview";
import { overlapsRecentDelay, parseFilter, type PeriodFilter } from "@/lib/analysis/period";
import { requireUser } from "@/lib/auth/session";
import { FindingPriorityBadge, FindingStatusBadge } from "@/components/findings/FindingBadges";
import { listFindings } from "@/lib/findings/service";
import { formatCount, formatDateRangeUTC, formatDateTimeUTC, formatHours } from "@/lib/format";
import { resolveMarineArea } from "@/lib/geo/marine-areas";
import { listRegions } from "@/lib/regions";

export const metadata: Metadata = { title: "Ringkasan" };

/**
 * Ringkasan mengikuti anatomi halaman (DESIGN.md): judul → titik mulai → catatan data → angka utama → grafik → tabel → sumber.
 * Wilayah & periode diatur lewat filter global di topbar, bukan di halaman.
 */
export default function OverviewPage({ searchParams }: PageProps<"/overview">) {
  return (
    <PageContainer>
      <PageHeader title="Ringkasan" description="Gambaran aktivitas kapal di wilayah dan periode yang dipilih." />
      <Suspense fallback={<StateView state="loading" title="Memuat ringkasan…" />}>
        <OverviewContent searchParams={searchParams} />
      </Suspense>
    </PageContainer>
  );
}

const KPI_META: Record<KpiDataset, { label: string; unit: string; format: "hours" | "count"; color: string; helper: string }> = {
  fishingEffort: { label: METRIC_COPY.fishingEffort.name, unit: "jam", format: "hours", color: "var(--color-data-fishing)", helper: METRIC_COPY.fishingEffort.explain },
  presence: { label: METRIC_COPY.presence.name, unit: "jam", format: "hours", color: "var(--color-data-presence)", helper: METRIC_COPY.presence.explain },
  sar: { label: METRIC_COPY.sar.name, unit: "deteksi", format: "count", color: "var(--color-data-sar)", helper: METRIC_COPY.sar.explain },
};

function filterParams(f: PeriodFilter) {
  return new URLSearchParams({ region: f.regionId, from: f.from, to: f.to });
}

function mapHref(f: PeriodFilter, extra: Record<string, string> = {}) {
  const params = filterParams(f);
  for (const [key, value] of Object.entries(extra)) params.set(key, value);
  return `/map?${params.toString()}`;
}

async function OverviewContent({ searchParams }: { searchParams: PageProps<"/overview">["searchParams"] }) {
  await requireUser();
  const sp = await searchParams;
  const regions = listRegions().filter((r) => r.analyzable);
  if (regions.length === 0) {
    return (
      <StateView state="gated" title="Belum ada wilayah tervalidasi">
        Admin perlu mengimpor geometri cakupan (<code>npm run regions:import</code>) sebelum ringkasan dapat dihitung.
      </StateView>
    );
  }

  const { filter, error } = parseFilter(sp, regions.map((r) => r.id));
  const overview = buildOverview(filter);
  if (!overview) return <StateView state="error">Wilayah terpilih tidak memiliki region GFW yang tervalidasi.</StateView>;
  const region = regions.find((r) => r.id === filter.regionId)!;
  const trendParam = typeof sp.trend === "string" ? sp.trend : "fishingEffort";
  const totalParts = KPI_DATASETS.length * 2 + 2;

  return (
    <>
      {/* Di layar kecil filter topbar hanya ikon, jadi konteks ditulis di sini. */}
      <Text size="caption" tone="muted" className="-mt-2 md:hidden">
        Menampilkan <span className="font-bold text-ink">{region.name}</span> · {formatDateRangeUTC(filter.from, filter.to)}
      </Text>

      <QuickStart params={filterParams(filter)} />

      <DataNotes
        notes={[
          error ? { tone: "error", title: error } : null,
          regionNote(region),
          overlapsRecentDelay(filter)
            ? {
                tone: "warning",
                title: "Data beberapa hari terakhir mungkin belum lengkap.",
                body: "Data AIS biasanya baru tersedia sekitar 4 hari setelah kejadian, dan data radar sekitar 5 hari.",
              }
            : null,
          { tone: "info", title: "Kelengkapan data belum diketahui.", body: `${GLOSSARY.completeness} ${GLOSSARY.utc}` },
        ]}
      />

      <ReportLoader pending={overview.pendingParams} failed={overview.failedParams} total={totalParts} />

      <section aria-labelledby="judul-kpi" className="flex flex-col gap-3">
        <h2 id="judul-kpi" className="sr-only">
          Angka utama
        </h2>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 md:gap-6 xl:grid-cols-4">
          {KPI_DATASETS.map((dataset) => (
            <KpiCard key={dataset} dataset={dataset} current={overview.current[dataset]} prior={overview.prior[dataset]} previous={overview.previous} filter={filter} />
          ))}
          <VesselKpi part={overview.vessels} filter={filter} />
        </div>
      </section>

      <Card className="min-w-0">
        <CardHeader
          title="Naik-turun aktivitas per hari"
          description="Garis tegas = periode yang dipilih, garis putus-putus = periode sebelumnya."
          info={`Kedua periode sama panjang (${filter.days} hari). Hari tanpa data tampil sebagai celah, bukan nol. ${GLOSSARY.utc}`}
        />
        <TrendChart
          series={KPI_DATASETS.map((d) => trendSeries(d, overview.current[d], overview.prior[d], filter, overview.previous))}
          initialKey={trendParam}
          regionName={region.name}
        />
      </Card>

      <div className="grid grid-cols-1 items-start gap-4 md:gap-6 xl:grid-cols-12">
        <Card className="min-w-0 xl:col-span-7">
          <CardHeader
            title="Lokasi paling ramai"
            description="10 kotak peta dengan jam penangkapan ikan tertinggi."
            info={`${GLOSSARY.cell} Ini peringkat aktivitas yang terlihat, bukan peringkat risiko atau pelanggaran.`}
          />
          <HotspotTable part={overview.fishingCells} filter={filter} />
        </Card>
        <Card className="min-w-0 xl:col-span-5">
          <CardHeader
            title="Temuan terbaru"
            description="Catatan tim tentang aktivitas yang perlu ditindaklanjuti."
            actions={<TextLink href="/findings">Semua temuan</TextLink>}
          />
          <RecentFindings />
        </Card>
      </div>

      <DownloadDataLinks filter={filter} types={["ringkasan_harian", "sel_grid"]} />

      <PageSources
        guideHref="/dokumentasi/sumber-data"
        sources={[
          ...KPI_DATASETS.map((d) => ({ label: KPI_META[d].label, provenance: overview.current[d].result?.provenance })),
          { label: VESSEL_COUNT_COPY.name, provenance: overview.vessels.result?.provenance },
          { label: "Lokasi paling ramai", provenance: overview.fishingCells.result?.provenance },
        ]}
      >
        Data dari{" "}
        <a href="https://globalfishingwatch.org" target="_blank" rel="noreferrer" className="font-medium text-ink underline underline-offset-2">
          Global Fishing Watch
        </a>
        . {GLOSSARY.notViolation}
      </PageSources>
    </>
  );
}

function statusBadge(part: Part) {
  if (part.status === "stale" && part.result) {
    return <Badge tone="warning">Hasil tersimpan · {formatDateTimeUTC(part.result.provenance.fetchedAt)}</Badge>;
  }
  if (part.status === "failed") return <Badge tone="error">Sumber gagal diakses</Badge>;
  return null;
}

function KpiCard({
  dataset,
  current,
  prior,
  previous,
  filter,
}: {
  dataset: KpiDataset;
  current: Part<DailyResult>;
  prior: Part<DailyResult>;
  previous: PeriodFilter;
  filter: PeriodFilter;
}) {
  const meta = KPI_META[dataset];
  const total = current.result?.payload.total ?? null;
  const format = meta.format === "hours" ? formatHours : formatCount;
  const prevLabel = `dari periode sebelumnya (${formatDateRangeUTC(previous.from, previous.to)})`;
  let comparison: MetricComparison | undefined;
  const change = kpiChange(current, prior);
  if (change?.kind === "percent") comparison = { kind: "percent", value: change.value, label: prevLabel };
  else if (change?.kind === "not-computable") comparison = { kind: "not-computable", label: "periode sebelumnya bernilai nol" };
  else if (current.result) {
    comparison = {
      kind: "unavailable",
      label: prior.status === "failed" ? "Periode sebelumnya gagal dimuat." : prior.result ? "Tidak bisa dibandingkan (periode sebelumnya tanpa data)." : "Memuat periode sebelumnya…",
    };
  }

  return (
    <MetricCard
      label={meta.label}
      info={meta.helper}
      value={current.result ? (total === null ? null : format(total)) : null}
      unit={meta.unit}
      period={`${filter.days} hari UTC`}
      loading={current.status === "pending"}
      comparison={comparison}
      unknownText={
        current.status === "failed"
          ? `Data belum bisa diambil (${current.error?.code ?? "galat"}). Kami tidak menampilkannya sebagai nol.`
          : "Tidak ada data untuk periode ini."
      }
      footer={statusBadge(current)}
    />
  );
}

function VesselKpi({ part, filter }: { part: Overview["vessels"]; filter: PeriodFilter }) {
  const payload = part.result?.payload;
  return (
    <MetricCard
      label={VESSEL_COUNT_COPY.name}
      info={VESSEL_COUNT_COPY.explain}
      value={payload ? formatCount(payload.uniqueVesselIds) : null}
      unit={VESSEL_COUNT_COPY.unit}
      period={`${filter.days} hari UTC`}
      loading={part.status === "pending"}
      unknownText={
        part.status === "failed"
          ? `Data belum bisa diambil (${part.error?.code ?? "galat"}).`
          : "Tidak ada data untuk periode ini."
      }
      footer={statusBadge(part)}
    />
  );
}

type Overview = NonNullable<ReturnType<typeof buildOverview>>;

function trendSeries(
  dataset: KpiDataset,
  current: Part<DailyResult>,
  prior: Part<DailyResult>,
  filter: PeriodFilter,
  previous: PeriodFilter,
): TrendSeries {
  const meta = KPI_META[dataset];
  const notes: string[] = [];
  const missing = current.result?.payload.daysWithoutRows.length ?? 0;
  if (missing > 0) notes.push(`${missing} hari tidak ada data (tampil sebagai celah, bukan nol).`);
  if (dataset === "sar") notes.push("Naik-turun deteksi radar ikut dipengaruhi jadwal lintasan satelit.");
  if (prior.status === "pending") notes.push("Garis periode sebelumnya sedang dimuat.");
  if (prior.status === "failed") notes.push("Garis periode sebelumnya gagal dimuat.");
  return {
    key: dataset,
    label: meta.label,
    unit: meta.unit,
    valueFormat: meta.format,
    color: meta.color,
    current: current.result?.payload.series ?? null,
    previous: prior.result?.payload.series ?? null,
    currentLabel: formatDateRangeUTC(filter.from, filter.to),
    previousLabel: formatDateRangeUTC(previous.from, previous.to),
    notes,
    state: current.result ? "ready" : current.status === "failed" ? "error" : "loading",
    errorMessage: current.error ? `Data belum bisa diambil (${current.error.code}).` : null,
  };
}

function HotspotTable({ part, filter }: { part: Overview["fishingCells"]; filter: PeriodFilter }) {
  if (part.status === "pending" && !part.result) return <StateView state="loading" title="Memuat lokasi…" className="min-h-[300px]" />;
  if (!part.result) {
    return <StateView state="error">Lokasi belum bisa dimuat ({part.error?.code ?? "galat"}).</StateView>;
  }
  const top: Array<Cell & { rank: number }> = part.result.payload.cells.slice(0, 10).map((c, i) => ({ ...c, rank: i + 1 }));
  return (
    <div className="flex flex-col gap-3">
      <DataTable
        caption="10 lokasi dengan jam penangkapan ikan tertinggi"
        rows={top}
        rowKey={(c) => `${c.lat},${c.lon}`}
        emptyText="Tidak ada aktivitas tercatat pada periode ini."
        columns={[
          { key: "rank", header: "#", align: "right", cell: (c) => c.rank },
          {
            key: "cell",
            header: "Daerah Perairan",
            cell: (c) => {
              const area = resolveMarineArea(c.lat, c.lon);
              return (
                <div className="flex flex-col py-0.5">
                  <span className="font-medium text-ink">{area.name}</span>
                  <span className="text-caption text-ink-muted">{area.wpp}</span>
                </div>
              );
            },
          },
          { key: "value", header: "Jam", align: "right", cell: (c) => formatHours(c.value) },
          {
            key: "flag",
            header: "Bendera terbanyak",
            cell: (c) => {
              const [flag, value] = c.byFlag[0] ?? [null, 0];
              const share = c.value > 0 ? Math.round((value / c.value) * 100) : 0;
              return (
                <span className="whitespace-nowrap">
                  {flag ?? "Tidak diketahui"} <span className="text-ink-muted">({share}%)</span>
                </span>
              );
            },
          },
          {
            key: "map",
            header: "Peta",
            cell: (c) => {
              const area = resolveMarineArea(c.lat, c.lon);
              return (
                <TextLink href={mapHref(filter, { layer: "fishingEffort", cell: `${c.lat},${c.lon}` })} className="whitespace-nowrap">
                  Lihat di peta
                  <span className="sr-only"> lokasi {area.name}</span>
                </TextLink>
              );
            },
          },
        ]}
      />
      <Text size="caption" tone="muted">
        Total {formatCount(part.result.payload.cellCount)} kotak peta memiliki aktivitas. Bendera = negara bendera kapal menurut AIS.
      </Text>
      {statusBadge(part)}
    </div>
  );
}

function RecentFindings() {
  const findings = listFindings({ limit: 5 });
  if (findings.length === 0) {
    return (
      <StateView state="empty" title="Belum ada temuan." className="py-6">
        Saat melihat peta atau profil kapal, tekan “Simpan temuan” untuk mencatat hal yang perlu ditindaklanjuti.
      </StateView>
    );
  }
  return (
    <ul className="flex flex-col divide-y divide-border">
      {findings.map((f) => (
        <li key={f.id} className="flex flex-col gap-1 py-3 first:pt-0">
          <TextLink href={`/findings/${f.id}`} className="break-words">
            {f.title}
          </TextLink>
          <div className="flex flex-wrap items-center gap-2">
            <FindingStatusBadge status={f.status} />
            <FindingPriorityBadge priority={f.priority} />
            <span className="text-caption text-ink-muted">
              {f.createdBy.name} · diperbarui {formatDateTimeUTC(f.updatedAt)}
            </span>
          </div>
        </li>
      ))}
    </ul>
  );
}
