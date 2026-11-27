import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { Anchor, ChevronRight, Ship, Clock, MapPin } from "lucide-react";
import { FilterBar } from "@/components/filters/FilterBar";
import { PageContainer } from "@/components/layout/PageContainer";
import { PortVisits } from "@/components/ports/PortVisits";
import { Card, CardHeader } from "@/components/ui/Card";
import { StateView } from "@/components/ui/StateView";
import { addDays, defaultFilter, parseFilter, todayUtc } from "@/lib/analysis/period";
import { requireUser } from "@/lib/auth/session";
import { formatCount, formatDateRangeUTC, formatDuration } from "@/lib/format";
import { isValidPortId } from "@/lib/ports/ids";
import { loadPortPart, PORT_MAX_DAYS } from "@/lib/ports/port-jobs";
import { listRegions } from "@/lib/regions";

export const metadata: Metadata = { title: "Detail pelabuhan" };

export default function PortDetailPage({ params, searchParams }: PageProps<"/ports/[portId]">) {
  return (
    <PageContainer>
      <Suspense fallback={<StateView state="loading" title="Memuat detail pelabuhan…" />}>
        <Detail params={params} searchParams={searchParams} />
      </Suspense>
    </PageContainer>
  );
}

async function Detail({ params, searchParams }: { params: PageProps<"/ports/[portId]">["params"]; searchParams: PageProps<"/ports/[portId]">["searchParams"] }) {
  await requireUser();
  const { portId: raw } = await params;
  const portId = decodeURIComponent(raw);
  if (!isValidPortId(portId)) return <StateView state="error" title="ID pelabuhan tidak valid." />;
  const sp = await searchParams;
  const regions = listRegions().filter((r) => r.analyzable);
  if (regions.length === 0) return <StateView state="gated" title="Belum ada wilayah tervalidasi" />;
  const { filter } = parseFilter(sp, regions.map((r) => r.id), new Date(), PORT_MAX_DAYS);
  const defaults = defaultFilter(regions[0].id);
  const part = loadPortPart({ type: "port_visits", regionId: filter.regionId, start: filter.start, end: filter.end });
  const summary = part.result?.payload.ports.find((p) => p.portId === portId) ?? null;
  const backQuery = new URLSearchParams({ region: filter.regionId, from: filter.from, to: filter.to }).toString();

  return (
    <>
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="text-caption text-ink-muted">
        <ol className="flex flex-wrap items-center gap-1.5">
          <li>
            <Link href={`/ports?${backQuery}`} className="text-ink-muted underline-offset-2 transition-colors hover:text-ink hover:underline">
              Kunjungan pelabuhan
            </Link>
          </li>
          <li aria-hidden>
            <ChevronRight className="size-3 text-ink-muted/50" />
          </li>
          <li aria-current="page" className="font-medium text-ink">{summary?.name ?? portId}</li>
        </ol>
      </nav>

      {/* Header with icon */}
      <header className="relative overflow-hidden">
        <div className="flex items-start gap-4">
          <span className="mt-1 inline-flex size-12 shrink-0 items-center justify-center border border-data-port/40 bg-data-port/10" aria-hidden>
            <Anchor className="size-6 text-data-port" />
          </span>
          <div className="min-w-0">
            <h1 className="text-[24px] leading-[32px] font-bold tracking-[-0.01em] break-words uppercase sm:text-page-title">{summary?.name ?? "Nama tidak tersedia"}</h1>
            <p className="mt-1 text-ink-muted">
              Kode pelabuhan GFW <span className="font-mono text-ink">{portId}</span>
              {summary?.flag ? ` · Negara ${summary.flag}` : ""} · Terdata dari rekaman AIS
            </p>
          </div>
        </div>
        <div className="mt-4 h-px bg-gradient-to-r from-data-port/60 via-data-port/20 to-transparent" aria-hidden />
      </header>

      {/* Summary stats */}
      {summary ? (
        <dl className="grid grid-cols-2 gap-4 border border-border bg-surface/50 p-5 md:grid-cols-5">
          {[
            { icon: <Anchor className="size-4 text-data-port" />, label: "Total kunjungan", value: formatCount(summary.visits) },
            { icon: <Ship className="size-4 text-data-presence" />, label: "Kapal unik", value: formatCount(summary.vessels) },
            { icon: <Clock className="size-4 text-accent" />, label: "Durasi median", value: formatDuration(summary.medianDurationHours) },
            { icon: <MapPin className="size-4 text-ink-muted" />, label: "Area labuh", value: formatCount(summary.anchorages) },
            { icon: <Anchor className="size-4 text-ink-muted" />, label: "Merapat dermaga", value: summary.atDockShare === null ? "—" : `${Math.round(summary.atDockShare * 100)}%` },
          ].map(({ icon, label, value }) => (
            <div key={label} className="flex flex-col gap-1">
              <dt className="flex items-center gap-1.5 text-caption text-ink-muted">
                <span aria-hidden>{icon}</span>
                {label}
              </dt>
              <dd className="tabular text-section-title font-bold">{value}</dd>
            </div>
          ))}
          <p className="col-span-2 border-t border-border pt-3 text-caption text-ink-muted md:col-span-5">
            Periode {formatDateRangeUTC(filter.from, filter.to)}. Bendera kapal terbanyak:{" "}
            {summary.topVesselFlags.map(([f, n]) => `${f ?? "tidak diketahui"} (${formatCount(n)})`).join(", ")}.
          </p>
        </dl>
      ) : null}

      <Card>
        <CardHeader as="h2" title="Periode analisis" description={`Kunjungan kapal yang dimulai dalam rentang waktu (maks. ${PORT_MAX_DAYS} hari).`} />
        <FilterBar
          regions={regions.map((r) => ({ id: r.id, name: r.name }))}
          applied={{ regionId: filter.regionId, from: filter.from, to: filter.to }}
          defaults={{ regionId: defaults.regionId, from: defaults.from, to: defaults.to }}
          maxDate={addDays(todayUtc(), -1)}
          maxDays={PORT_MAX_DAYS}
        />
      </Card>

      <Card>
        <CardHeader as="h2" title="Daftar kunjungan kapal" description="Rincian riwayat singgah setiap kapal di pelabuhan ini." />
        <PortVisits portId={portId} filter={{ regionId: filter.regionId, from: filter.from, to: filter.to }} />
      </Card>
    </>
  );
}
