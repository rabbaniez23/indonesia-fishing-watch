"use client";

import { useEffect, useId, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { CalendarRange, ChevronDown, X } from "lucide-react";
import { cn } from "@/lib/cn";
import { formatDateUTC } from "@/lib/format";
import { FilterBar } from "./FilterBar";

type Applied = { regionId: string; from: string; to: string };

export type GlobalFilterData = {
  regions: Array<{ id: string; name: string }>;
  defaults: Applied;
  /** Hari UTC terakhir yang boleh dipilih (kemarin). */
  maxDate: string;
};

type GlobalFilterProps = GlobalFilterData & { maxDays?: number };

/**
 * Filter wilayah & periode global di topbar (DESIGN.md, anatomi halaman).
 * Ringkasannya selalu terlihat; isinya (FilterBar yang sama dengan sebelumnya) dibuka lewat tombol.
 * Validasi akhir tetap di server lewat `parseFilter` tiap halaman.
 */
export function GlobalFilter({ regions, defaults, maxDate, maxDays }: GlobalFilterProps) {
  const searchParams = useSearchParams();
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const rootRef = useRef<HTMLDivElement>(null);

  const regionParam = searchParams.get("region");
  const regionId = regionParam && regions.some((r) => r.id === regionParam) ? regionParam : defaults.regionId;
  const from = searchParams.get("from");
  const to = searchParams.get("to");
  // Tanpa tanggal di URL, halaman memakai periode default; tanggal tak valid ditolak server dan dijelaskan di halaman.
  const applied: Applied = from && to ? { regionId, from, to } : { ...defaults, regionId };
  const regionName = regions.find((r) => r.id === applied.regionId)?.name ?? "Wilayah";
  const shortRegion = regionName.split(" · ")[0];

  // Tutup panel setelah filter diterapkan (URL berubah).
  const key = searchParams.toString();
  const [lastKey, setLastKey] = useState(key);
  if (key !== lastKey) {
    setLastKey(key);
    setOpen(false);
  }

  useEffect(() => {
    if (!open) return;
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    function onPointer(event: PointerEvent) {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) setOpen(false);
    }
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onPointer);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onPointer);
    };
  }, [open]);

  return (
    <div ref={rootRef} className="relative shrink-0">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        aria-label={`Filter: ${regionName}, ${formatDateUTC(applied.from)} sampai ${formatDateUTC(applied.to)}. Ubah wilayah atau periode`}
        onClick={() => setOpen((o) => !o)}
        className={cn(
          "inline-flex h-11 max-w-[min(420px,50vw)] items-center gap-2 border px-3 transition-colors duration-150",
          open ? "border-ink bg-surface-subtle" : "border-border-control hover:border-ink hover:bg-surface-subtle",
        )}
      >
        <CalendarRange className="size-5 shrink-0" aria-hidden />
        <span className="hidden min-w-0 items-baseline gap-2 md:flex">
          <span className="truncate font-bold tracking-wide uppercase">{shortRegion}</span>
          <span className="truncate text-caption text-ink-muted">
            {formatDateUTC(applied.from)} – {formatDateUTC(applied.to)}
          </span>
        </span>
        <span className="text-caption font-bold tracking-[0.14em] text-accent uppercase md:hidden">Filter</span>
        <ChevronDown className={cn("size-4 shrink-0 transition-transform duration-150", open && "rotate-180")} aria-hidden />
      </button>

      {open ? (
        <div
          id={panelId}
          role="region"
          aria-label="Ubah wilayah dan periode"
          className="no-scrollbar glass-strong fixed inset-x-4 top-[calc(var(--topbar-height)+8px)] z-40 max-h-[calc(100dvh-var(--topbar-height)-24px)] overflow-y-auto border p-4 sm:absolute sm:inset-x-auto sm:top-full sm:right-0 sm:mt-2 sm:w-[340px]"
        >
          <div className="mb-3 flex items-start justify-between gap-3">
            <div>
              <p className="font-bold tracking-wide uppercase">Wilayah & periode</p>
              <p className="text-caption text-ink-muted">Berlaku untuk halaman ini dan ikut terbawa saat pindah menu.</p>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Tutup"
              className="-mt-2 -mr-2 inline-flex size-11 shrink-0 items-center justify-center hover:bg-surface-subtle"
            >
              <X className="size-5" aria-hidden />
            </button>
          </div>
          <FilterBar regions={regions} applied={applied} defaults={defaults} maxDate={maxDate} layout="stacked" maxDays={maxDays} />
        </div>
      ) : null}
    </div>
  );
}
