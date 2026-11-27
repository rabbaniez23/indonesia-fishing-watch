import type { Metadata } from "next";
import { Anchor, Ship, MapPin, Activity } from "lucide-react";
import { RegionNotice } from "@/components/layout/RegionNotice";
import { Suspense } from "react";
import { ReportLoader } from "@/components/analysis/ReportLoader";
import { FilterBar } from "@/components/filters/FilterBar";
import { PageContainer } from "@/components/layout/PageContainer";
import { PortsTable } from "@/components/ports/PortsTable";
import { Badge } from "@/components/ui/Badge";
import { Banner } from "@/components/ui/Banner";
import { Card, CardHeader } from "@/components/ui/Card";
import { MetricCard } from "@/components/ui/MetricCard";
import { StateView } from "@/components/ui/StateView";
import { addDays, defaultFilter, parseFilter, todayUtc } from "@/lib/analysis/period";
import { requireUser } from "@/lib/auth/session";
import { formatCount, formatDateRangeUTC, formatDateTimeUTC } from "@/lib/format";
import { loadPortPart, PORT_MAX_DAYS, type PortResult } from "@/lib/ports/port-jobs";
import { listRegions } from "@/lib/regions";
import { PortProvenance } from "@/components/ports/PortProvenance";

export const metadata: Metadata = { title: "Kunjungan pelabuhan" };

export default function PortsPage({ searchParams }: PageProps<"/ports">) {
  return (
    <PageContainer>
      {/* Hero header with icon and accent */}
      <header className="relative overflow-hidden">
        {/* Decorative background element */}
        <div className="absolute inset-0 opacity-[0.03]" aria-hidden>
          <div className="absolute -top-10 -right-10 size-64 rounded-full border border-accent" />
          <div className="absolute -bottom-20 -right-20 size-96 rounded-full border border-accent/50" />
        </div>

        <div className="relative flex items-start gap-4 sm:gap-5">
          {/* Icon badge */}
          <span
            className="mt-1 inline-flex size-12 shrink-0 items-center justify-center border border-accent/40 bg-accent/10 sm:size-14"
            aria-hidden
          >
            <Anchor className="size-6 text-accent sm:size-7" />
          </span>

          <div className="min-w-0 flex-1">
            <h1 className="text-[24px] leading-[28px] font-bold tracking-[-0.01em] text-display uppercase sm:text-page-title sm:leading-[32px]">
              Pelabuhan
            </h1>
            <p className="mt-1.5 max-w-2xl text-ink-muted">
              Aktivitas singgah kapal di pelabuhan berdasarkan deteksi AIS Global Fishing Watch.
            </p>
            <p className="mt-1 max-w-2xl text-caption text-ink-muted/70">
              Hanya mencakup pelabuhan yang disinggahi kapal ber-AIS, bukan seluruh pelabuhan nasional.
            </p>
          </div>
        </div>

        {/* Accent line */}
        <div className="mt-4 h-px bg-gradient-to-r from-accent/60 via-accent/20 to-transparent" aria-hidden />
      </header>

      <Suspense fallback={<StateView state="loading" title="Memuat data pelabuhan…" />}>
        <PortsContent searchParams={searchParams} />
      </Suspense>
    </PageContainer>
  );
}

const COMPLETENESS = {
  complete: "Data lengkap (GFW)",
  partial: "Data sebagian",
  unknown: "Kelengkapan belum diketahui",
} as const;

async function PortsContent({ searchParams }: { searchParams: PageProps<"/ports">["searchParams"] }) {
  await requireUser();
  const sp = await searchParams;
  const regions = listRegions().filter((r) => r.analyzable);
  if (regions.length === 0) return <StateView state="gated" title="Belum ada wilayah tervalidasi" />;
  const { filter, error } = parseFilter(sp, regions.map((r) => r.id), new Date(), PORT_MAX_DAYS);
  const region = regions.find((r) => r.id === filter.regionId)!;
  const defaults = defaultFilter(regions[0].id);
  const part = loadPortPart({ type: "port_visits", regionId: filter.regionId, start: filter.start, end: filter.end });
  const result = part.result;
  const pending = part.status !== "ready" && !part.error ? [part.params] : [];
  const failed = part.error ? [part.params] : [];
  const detailQuery = new URLSearchParams({ region: filter.regionId, from: filter.from, to: filter.to }).toString();

  return (
    <>
      {/* Filter section */}
      <FilterBar
        regions={regions.map((r) => ({ id: r.id, name: r.name }))}
        applied={{ regionId: filter.regionId, from: filter.from, to: filter.to }}
        defaults={{ regionId: defaults.regionId, from: defaults.from, to: defaults.to }}
        maxDate={addDays(todayUtc(), -1)}
        maxDays={PORT_MAX_DAYS}
      />

      {error ? <Banner tone="warning" title={error} /> : null}
      <RegionNotice region={region} />

      {/* Context strip */}
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3 border border-border bg-surface/50 px-5 py-4">
        <div className="flex items-center gap-2">
          <MapPin className="size-4 shrink-0 text-accent" aria-hidden />
          <span>
            <span className="text-caption text-ink-muted">Wilayah </span>
            <span className="font-semibold">{region.name}</span>
          </span>
        </div>
        <div className="hidden h-5 w-px bg-border sm:block" aria-hidden />
        <div className="flex items-center gap-2">
          <Activity className="size-4 shrink-0 text-accent" aria-hidden />
          <span>
            <span className="text-caption text-ink-muted">Periode </span>
            <span className="font-semibold">{formatDateRangeUTC(filter.from, filter.to)}</span>
          </span>
        </div>
        {result ? (
          <>
            <div className="hidden h-5 w-px bg-border sm:block" aria-hidden />
            <Badge tone={result.provenance.completeness === "complete" ? "success" : "warning"}>
              {COMPLETENESS[result.provenance.completeness]}
            </Badge>
          </>
        ) : null}
      </div>

      <ReportLoader pending={pending} failed={failed} total={1} />
      {part.status === "stale" && result ? (
        <Banner tone="warning" title="Menampilkan data tersimpan. Pembaruan data terakhir belum berhasil.">
          Diambil {formatDateTimeUTC(result.provenance.fetchedAt)}.
        </Banner>
      ) : null}

      {/* KPI cards */}
      <PortKpis result={result} loading={!result && part.status === "pending"} failed={!result && part.status === "failed"} days={filter.days} />

      {/* Main data table */}
      <Card>
        <CardHeader
          title="Daftar pelabuhan"
          description="Diurutkan dari kunjungan terbanyak. Pilih nama pelabuhan untuk melihat rincian kapal."
          info="Nama dan negara pelabuhan merujuk katalog Global Fishing Watch. Data kapasitas atau fasilitas dermaga tidak tersedia."
        />
        {result ? (
          <PortsTable ports={result.payload.ports} detailQuery={detailQuery} />
        ) : part.status === "failed" ? (
          <StateView state="error">Data kunjungan gagal dimuat ({part.error?.code}). Silakan coba beberapa saat lagi.</StateView>
        ) : (
          <StateView state="loading" title="Memproses data kunjungan pelabuhan…">
            Sedang menghitung rekaman kunjungan. Halaman akan diperbarui otomatis setelah selesai.
          </StateView>
        )}
      </Card>

      {result ? <PortProvenance result={result} /> : null}
    </>
  );
}

function PortKpis({ result, loading, failed, days }: { result: PortResult | null; loading: boolean; failed: boolean; days: number }) {
  const complete = result?.provenance.completeness === "complete";
  const value = (n: number | undefined) => (result && complete && n !== undefined ? formatCount(n) : null);
  const unknownText = failed
    ? "Data belum dapat diambil."
    : result && !complete
      ? "Data belum lengkap untuk menghitung nilai ini."
      : "Data belum tersedia.";

  const cards = [
    {
      icon: <Anchor className="size-5 text-data-port" aria-hidden />,
      label: "Total kunjungan",
      info: "Kunjungan terdeteksi saat kapal ber-AIS berhenti di pelabuhan. Bukan bukti bongkar muat tangkapan.",
      value: value(result?.payload.totalVisits),
      unit: "kunjungan",
      accentColor: "border-t-data-port",
    },
    {
      icon: <Ship className="size-5 text-data-presence" aria-hidden />,
      label: "Kapal aktif",
      info: "Jumlah identitas AIS kapal unik. Angka riil bisa berbeda bila kapal berganti identitas transmisi.",
      value: value(result?.payload.totalVessels),
      unit: "kapal",
      accentColor: "border-t-data-presence",
    },
    {
      icon: <MapPin className="size-5 text-accent" aria-hidden />,
      label: "Pelabuhan terdata",
      info: "Pelabuhan yang tercatat aktif disinggahi kapal ber-AIS selama periode ini.",
      value: value(result?.payload.portCount),
      unit: "pelabuhan",
      accentColor: "border-t-accent",
    },
  ];

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-3 md:gap-6">
      {cards.map((card) => (
        <MetricCard
          key={card.label}
          label={card.label}
          info={card.info}
          value={card.value}
          unit={card.unit}
          period={`${days} hari`}
          loading={loading}
          unknownText={unknownText}
          icon={card.icon}
          className={`border-t-2 ${card.accentColor}`}
        />
      ))}
    </div>
  );
}
