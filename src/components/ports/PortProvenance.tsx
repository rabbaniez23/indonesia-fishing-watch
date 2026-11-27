import { Card, CardHeader } from "@/components/ui/Card";
import { formatCount, formatDateTimeUTC } from "@/lib/format";
import type { PortResult } from "@/lib/ports/port-jobs";

const COMPLETENESS = {
  complete: "Lengkap terhadap statistik GFW",
  partial: "Hasil sebagian",
  unknown: "Kelengkapan belum diketahui",
} as const;

export function PortProvenance({ result }: { result: PortResult }) {
  const p = result.provenance;
  return (
    <Card>
      <CardHeader as="h2" title="Sumber data" />
      <dl className="grid grid-cols-1 gap-x-6 gap-y-2 text-caption sm:grid-cols-[auto_1fr]">
        <dt className="font-medium text-ink-muted">Sumber</dt>
        <dd>Global Fishing Watch · {p.datasetResolved ?? p.datasetRequested}</dd>
        <dt className="font-medium text-ink-muted">Waktu unduh</dt>
        <dd>{formatDateTimeUTC(p.fetchedAt)}</dd>
        <dt className="font-medium text-ink-muted">Statistik resmi GFW</dt>
        <dd>
          {result.stats?.numEvents !== null && result.stats?.numEvents !== undefined
            ? `${formatCount(result.stats.numEvents)} kunjungan · ${formatCount(result.stats.numVessels)} kapal`
            : "Tidak tersedia"}
        </dd>
        <dt className="font-medium text-ink-muted">Hasil agregasi</dt>
        <dd>
          {formatCount(result.payload.totalVisits)} kunjungan · {formatCount(result.payload.totalVessels)} kapal unik · {formatCount(p.rowCount)} baris data
        </dd>
        <dt className="font-medium text-ink-muted">Kelengkapan</dt>
        <dd>{COMPLETENESS[p.completeness]}</dd>
        <dt className="font-medium text-ink-muted">Catatan teknis</dt>
        <dd>
          <ul className="list-disc pl-4">
            {p.warnings.map((w) => (
              <li key={w}>{w}</li>
            ))}
            <li>Kunjungan pelabuhan mencatat waktu singgah kapal, bukan bukti bongkar muat hasil tangkapan.</li>
          </ul>
        </dd>
      </dl>
    </Card>
  );
}
