import type { ReactNode } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/cn";
import { Banner } from "./Banner";
import { toneClasses, toneIcons, type StatusTone } from "./Badge";

export type DataNote = { tone: Exclude<StatusTone, "success">; title: string; body?: ReactNode };

/**
 * Semua catatan tentang data halaman dalam satu kotak (DESIGN.md, anatomi halaman).
 * Catatan galat tetap tampil terbuka karena mengubah cara membaca angka; peringatan dan info digabung dan dilipat,
 * supaya pemula langsung melihat isi halaman, bukan tumpukan banner.
 */
export function DataNotes({ notes, className }: { notes: Array<DataNote | null | false | undefined>; className?: string }) {
  const list = notes.filter((n): n is DataNote => Boolean(n));
  const errors = list.filter((n) => n.tone === "error");
  const rest = list.filter((n) => n.tone !== "error");
  if (list.length === 0) return null;
  const tone: StatusTone = rest.some((n) => n.tone === "warning") ? "warning" : rest.some((n) => n.tone === "info") ? "info" : "neutral";
  const Icon = toneIcons[tone];

  return (
    <div className={cn("flex flex-col gap-2", className)}>
      {errors.map((n) => (
        <Banner key={n.title} tone="error" title={n.title}>
          {n.body}
        </Banner>
      ))}
      {rest.length > 0 ? (
        <details className={cn("group rounded-button border", toneClasses[tone])}>
          <summary className="flex min-h-11 cursor-pointer list-none items-center gap-3 px-4 py-2 [&::-webkit-details-marker]:hidden">
            <Icon className="size-5 shrink-0" aria-hidden />
            <span className="flex-1 font-bold tracking-wide uppercase">
              {rest.length === 1 ? rest[0].title : `${rest.length} catatan tentang data ini`}
            </span>
            <span className="text-caption text-ink-muted group-open:hidden">Baca</span>
            <ChevronDown className="size-4 shrink-0 transition-transform duration-150 group-open:rotate-180" aria-hidden />
          </summary>
          <ul className="flex flex-col gap-3 border-t border-current/20 px-4 py-3 text-ink">
            {rest.map((n) => (
              <li key={n.title}>
                {rest.length > 1 ? <p className="font-bold">{n.title}</p> : null}
                {n.body ? <div className="text-ink-muted">{n.body}</div> : null}
              </li>
            ))}
          </ul>
        </details>
      ) : null}
    </div>
  );
}
