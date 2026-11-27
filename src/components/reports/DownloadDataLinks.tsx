import { Download } from "lucide-react";
import { TextLink } from "@/components/ui/TextLink";
import type { PeriodFilter } from "@/lib/analysis/period";
import { REPORT_TYPE_LABEL, type ReportType } from "@/lib/reports/model";

/** Tautan siap pakai ke form Laporan dengan jenis, wilayah, dan periode yang sedang dilihat (IA §6.3). */
export function reportHref(type: ReportType, filter: Pick<PeriodFilter, "regionId" | "from" | "to">, extra: Record<string, string> = {}) {
  return `/reports?${new URLSearchParams({ new: type, region: filter.regionId, from: filter.from, to: filter.to, ...extra })}`;
}

/** "Unduh data ini" di bawah isi halaman: pengguna tidak perlu pindah ke Laporan dan mengisi ulang. */
export function DownloadDataLinks({ filter, types }: { filter: Pick<PeriodFilter, "regionId" | "from" | "to">; types: ReportType[] }) {
  return (
    <p className="flex flex-wrap items-center gap-x-4 gap-y-2">
      <span className="inline-flex items-center gap-2 text-caption font-bold tracking-[0.14em] text-ink-muted uppercase">
        <Download className="size-4" aria-hidden />
        Unduh data ini (CSV)
      </span>
      {types.map((t) => (
        <TextLink key={t} href={reportHref(t, filter)}>
          {REPORT_TYPE_LABEL[t]}
        </TextLink>
      ))}
    </p>
  );
}
