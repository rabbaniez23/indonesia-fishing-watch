"use client";

import { useState, type FormEvent } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Calendar, ChevronDown, MapPin, RotateCcw, SlidersHorizontal } from "lucide-react";
import { Banner } from "@/components/ui/Banner";
import { Button } from "@/components/ui/Button";
import { MAX_DAYS, validateFilter } from "@/lib/analysis/period";
import { cn } from "@/lib/cn";

type Applied = { regionId: string; from: string; to: string };

type FilterBarProps = {
  regions: Array<{ id: string; name: string }>;
  applied: Applied;
  defaults: Applied;
  /** Hari UTC terakhir yang boleh dipilih (kemarin). */
  maxDate: string;
  /** "stacked" untuk panel sempit (mis. panel layer peta 280px). */
  layout?: "inline" | "stacked";
  /** Batas rentang hari (default 90; pelabuhan 31). */
  maxDays?: number;
};

/**
 * Filter wilayah & periode (FR-02, DS §7.2). Draft terpisah dari filter aktif;
 * analisis baru dijalankan setelah "Terapkan". Filter nonrahasia disimpan di URL.
 */
export function FilterBar({
  regions,
  applied,
  defaults,
  maxDate,
  layout = "inline",
  maxDays = MAX_DAYS,
}: FilterBarProps) {
  const stacked = layout === "stacked";
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [draft, setDraft] = useState<Applied>(applied);
  const [error, setError] = useState<string | null>(null);

  // Sinkronkan draft saat filter aktif berubah dari luar (back/forward, tautan).
  const [lastApplied, setLastApplied] = useState(applied);
  if (lastApplied.regionId !== applied.regionId || lastApplied.from !== applied.from || lastApplied.to !== applied.to) {
    setLastApplied(applied);
    setDraft(applied);
    setError(null);
  }

  const dirty = draft.regionId !== applied.regionId || draft.from !== applied.from || draft.to !== applied.to;
  const isDefault = applied.regionId === defaults.regionId && applied.from === defaults.from && applied.to === defaults.to;

  function navigate(next: Applied | null) {
    const params = new URLSearchParams(searchParams.toString());
    for (const key of ["region", "from", "to"]) params.delete(key);
    if (next) {
      params.set("region", next.regionId);
      params.set("from", next.from);
      params.set("to", next.to);
    }
    const query = params.toString();
    router.push(query ? `${pathname}?${query}` : pathname, { scroll: false });
  }

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    const result = validateFilter(draft, new Date(), maxDays);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setError(null);
    navigate(draft);
  }

  function onReset() {
    setDraft(defaults);
    setError(null);
    navigate(null);
  }

  if (stacked) {
    return (
      <form onSubmit={onSubmit} aria-label="Filter wilayah dan periode" className="flex flex-col gap-3" noValidate>
        {/* Wilayah */}
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between text-caption">
            <label htmlFor="filter-region-stacked" className="font-bold tracking-[0.14em] text-ink-muted uppercase">
              Wilayah
            </label>
            <span className="text-[11px] text-ink-muted/70">WPP / ZEE</span>
          </div>
          <div className="relative">
            <MapPin className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-accent" aria-hidden />
            <select
              id="filter-region-stacked"
              value={draft.regionId}
              onChange={(e) => setDraft({ ...draft, regionId: e.target.value })}
              className="h-11 w-full appearance-none border border-border-control bg-surface pr-9 pl-9 text-ink focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent/40"
            >
              {renderRegionOptions(regions)}
            </select>
            <ChevronDown className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-ink-muted" aria-hidden />
          </div>
        </div>

        {/* Dari */}
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between text-caption">
            <label htmlFor="filter-from-stacked" className="font-bold tracking-[0.14em] text-ink-muted uppercase">
              Dari
            </label>
            <span className="text-[11px] text-ink-muted/70">Waktu UTC</span>
          </div>
          <div className="relative">
            <Calendar className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-muted" aria-hidden />
            <input
              id="filter-from-stacked"
              type="date"
              value={draft.from}
              max={maxDate}
              onChange={(e) => setDraft({ ...draft, from: e.target.value })}
              className="h-11 w-full border border-border-control bg-surface pr-3 pl-9 text-ink focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent/40"
            />
          </div>
        </div>

        {/* Sampai */}
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between text-caption">
            <label htmlFor="filter-to-stacked" className="font-bold tracking-[0.14em] text-ink-muted uppercase">
              Sampai
            </label>
            <span className="text-[11px] text-ink-muted/70">Maks. {maxDays} hari</span>
          </div>
          <div className="relative">
            <Calendar className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-muted" aria-hidden />
            <input
              id="filter-to-stacked"
              type="date"
              value={draft.to}
              max={maxDate}
              onChange={(e) => setDraft({ ...draft, to: e.target.value })}
              className="h-11 w-full border border-border-control bg-surface pr-3 pl-9 text-ink focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent/40"
            />
          </div>
        </div>

        {/* Tombol aksi */}
        <div className="flex gap-2 pt-1">
          <Button type="submit" className="flex-1">
            Terapkan
          </Button>
          <Button
            type="button"
            variant="ghost"
            icon={<RotateCcw className="size-4" aria-hidden />}
            disabled={isDefault && !dirty}
            onClick={onReset}
          >
            Reset
          </Button>
        </div>

        <FilterStatus error={error} dirty={dirty} />
      </form>
    );
  }

  return (
    <form
      onSubmit={onSubmit}
      aria-label="Filter wilayah dan periode"
      className="flex flex-col gap-4 border border-border bg-surface/50 p-4 sm:p-5"
      noValidate
    >
      {/* Header bar filter */}
      <div className="flex items-center justify-between border-b border-border/60 pb-3">
        <div className="flex items-center gap-2">
          <SlidersHorizontal className="size-4 text-accent" aria-hidden />
          <span className="text-caption font-bold tracking-[0.14em] text-ink uppercase">
            Filter Wilayah & Periode
          </span>
        </div>
        {dirty ? (
          <span className="inline-flex items-center gap-1.5 text-caption font-bold tracking-wider text-warning uppercase">
            <span className="size-1.5 animate-pulse bg-warning" aria-hidden />
            Perubahan belum diterapkan
          </span>
        ) : (
          <span className="text-caption text-ink-muted">
            Rentang data hingga {maxDate} (UTC)
          </span>
        )}
      </div>

      {/* Grid 4 kolom: Wilayah, Dari, Sampai, Aksi */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)_minmax(0,1fr)_auto]">
        {/* Kolom 1: Wilayah */}
        <div className="flex flex-col gap-1.5">
          <div className="flex h-5 items-center justify-between text-caption">
            <label htmlFor="filter-region" className="font-bold tracking-[0.14em] text-ink-muted uppercase">
              Wilayah
            </label>
            <span className="text-[11px] text-ink-muted/60 uppercase">WPP / ZEE</span>
          </div>
          <div className="relative">
            <MapPin className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-accent" aria-hidden />
            <select
              id="filter-region"
              value={draft.regionId}
              onChange={(e) => setDraft({ ...draft, regionId: e.target.value })}
              className="h-11 w-full appearance-none border border-border-control bg-surface pr-9 pl-9 text-ink transition-colors focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent/40"
            >
              {renderRegionOptions(regions)}
            </select>
            <ChevronDown className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-ink-muted" aria-hidden />
          </div>
        </div>

        {/* Kolom 2: Dari */}
        <div className="flex flex-col gap-1.5">
          <div className="flex h-5 items-center justify-between text-caption">
            <label htmlFor="filter-from" className="font-bold tracking-[0.14em] text-ink-muted uppercase">
              Dari
            </label>
            <span className="text-[11px] text-ink-muted/60 uppercase">Waktu UTC</span>
          </div>
          <div className="relative">
            <Calendar className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-muted" aria-hidden />
            <input
              id="filter-from"
              type="date"
              value={draft.from}
              max={maxDate}
              onChange={(e) => setDraft({ ...draft, from: e.target.value })}
              className="h-11 w-full border border-border-control bg-surface pr-3 pl-9 text-ink transition-colors focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent/40"
            />
          </div>
        </div>

        {/* Kolom 3: Sampai */}
        <div className="flex flex-col gap-1.5">
          <div className="flex h-5 items-center justify-between text-caption">
            <label htmlFor="filter-to" className="font-bold tracking-[0.14em] text-ink-muted uppercase">
              Sampai
            </label>
            <span className="text-[11px] text-accent/80 uppercase">Maks. {maxDays} hari</span>
          </div>
          <div className="relative">
            <Calendar className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-muted" aria-hidden />
            <input
              id="filter-to"
              type="date"
              value={draft.to}
              max={maxDate}
              onChange={(e) => setDraft({ ...draft, to: e.target.value })}
              className="h-11 w-full border border-border-control bg-surface pr-3 pl-9 text-ink transition-colors focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent/40"
            />
          </div>
        </div>

        {/* Kolom 4: Aksi */}
        <div className="flex flex-col gap-1.5">
          <div className="flex h-5 items-center text-caption">
            <span className="font-bold tracking-[0.14em] text-ink-muted uppercase">Aksi</span>
          </div>
          <div className="flex h-11 items-center gap-2">
            <Button
              type="submit"
              variant={dirty ? "primary" : "secondary"}
              className={cn("h-11 px-5", dirty && "ring-1 ring-accent/50")}
            >
              Terapkan
            </Button>
            <Button
              type="button"
              variant="ghost"
              className="h-11 px-3 text-ink-muted hover:text-ink"
              icon={<RotateCcw className="size-4" aria-hidden />}
              disabled={isDefault && !dirty}
              onClick={onReset}
              title="Reset ke setelan awal"
            >
              Reset
            </Button>
          </div>
        </div>
      </div>

      <FilterStatus error={error} dirty={dirty} />
    </form>
  );
}

function FilterStatus({ error, dirty }: { error: string | null; dirty: boolean }) {
  if (!error && !dirty) return null;
  return (
    <div aria-live="polite" className="pt-1">
      {error ? <Banner tone="error" title={error} /> : null}
      {!error && dirty ? (
        <p className="text-caption font-medium text-warning">
          Pilihan filter berubah. Klik <strong>Terapkan</strong> untuk memperbarui data.
        </p>
      ) : null}
    </div>
  );
}

function renderRegionOptions(regions: Array<{ id: string; name: string }>) {
  if (regions.some((r) => r.id.startsWith("wpp-"))) {
    return (
      <>
        <optgroup label="Seluruh perairan">
          {regions
            .filter((r) => !r.id.startsWith("wpp-"))
            .map((r) => (
              <option key={r.id} value={r.id}>
                {r.name}
              </option>
            ))}
        </optgroup>
        <optgroup label="Wilayah Pengelolaan Perikanan (WPP)">
          {regions
            .filter((r) => r.id.startsWith("wpp-"))
            .map((r) => (
              <option key={r.id} value={r.id}>
                {r.name}
              </option>
            ))}
        </optgroup>
      </>
    );
  }
  return regions.map((r) => (
    <option key={r.id} value={r.id}>
      {r.name}
    </option>
  ));
}
