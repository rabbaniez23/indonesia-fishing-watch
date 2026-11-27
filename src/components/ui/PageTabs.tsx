import Link from "next/link";
import { cn } from "@/lib/cn";

export type PageTab = { href: string; label: string };

type PageTabsProps = {
  /** Nama navigasi untuk pembaca layar, mis. "Bagian Panduan". */
  label: string;
  tabs: PageTab[];
  activeHref: string | undefined;
  /** false bila wadah sudah punya garis bawah sendiri (mis. bilah sub-tab di AppShell). */
  bordered?: boolean;
  className?: string;
};

/**
 * Tab halaman berbasis URL (DESIGN.md, anatomi halaman): satu baris, gaya sama di semua halaman.
 * Setiap tab adalah tautan biasa, jadi bisa dibagikan dan bekerja tanpa JavaScript.
 * Untuk tab yang hanya mengganti isi tanpa URL, pakai `Tabs`.
 */
export function PageTabs({ label, tabs, activeHref, bordered = true, className }: PageTabsProps) {
  return (
    <nav aria-label={label} className={cn("-mb-px flex gap-1 overflow-x-auto", bordered && "border-b border-border", className)}>
      {tabs.map((tab) => {
        const active = tab.href === activeHref;
        return (
          <Link
            key={tab.href}
            href={tab.href}
            aria-current={active ? "page" : undefined}
            scroll={false}
            className={cn(
              "inline-flex h-11 shrink-0 items-center border-b-2 px-3 text-caption font-bold tracking-[0.14em] whitespace-nowrap uppercase transition-colors duration-150",
              active ? "border-accent text-ink" : "border-transparent text-ink-muted hover:text-ink",
            )}
          >
            {tab.label}
          </Link>
        );
      })}
    </nav>
  );
}
