import type { ReactNode } from "react";
import { ChevronDown, FlaskConical } from "lucide-react";
import { cn } from "@/lib/cn";

type ForResearchersProps = {
  /** Satu kalimat: apa isi bagian ini, mis. "Uji tren Mann-Kendall dan prediksi SARIMA vs ETS." */
  summary: string;
  children: ReactNode;
  /** Judul bila lebih dari satu bagian lanjutan di halaman yang sama. */
  title?: string;
  className?: string;
};

/**
 * Isi lanjutan (uji statistik, tabel lengkap, metodologi) yang dilipat secara bawaan (DESIGN.md, anatomi halaman).
 * Kesimpulan dalam bahasa sederhana harus sudah ada di atasnya; bagian ini hanya untuk yang ingin memeriksa caranya.
 */
export function ForResearchers({ summary, children, title = "Untuk peneliti", className }: ForResearchersProps) {
  return (
    <details className={cn("group border border-border", className)}>
      <summary className="flex min-h-11 cursor-pointer list-none items-center gap-3 px-4 py-3 hover:bg-surface-subtle [&::-webkit-details-marker]:hidden">
        <FlaskConical className="size-5 shrink-0 text-ink-muted" aria-hidden />
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="font-bold tracking-wide uppercase">{title}</span>
          <span className="text-caption text-ink-muted">{summary}</span>
        </span>
        <ChevronDown className="size-4 shrink-0 transition-transform duration-150 group-open:rotate-180" aria-hidden />
      </summary>
      <div className="flex flex-col gap-4 border-t border-border p-4 md:gap-6">{children}</div>
    </details>
  );
}
