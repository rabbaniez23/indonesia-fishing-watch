"use client";

import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { ChevronRight, Menu, PanelLeftClose, PanelLeftOpen, X, type LucideIcon } from "lucide-react";
import { IfwLogo, UpiMark } from "@/components/brand/BrandMarks";
import { GlobalFilter, type GlobalFilterData } from "@/components/filters/GlobalFilter";
import { PageTabs } from "@/components/ui/PageTabs";
import { cn } from "@/lib/cn";
import { NAV_GROUPS, NAV_ITEMS, activeSidebarHref, breadcrumb, findNavItem, navHref, sectionTabs, sidebarItems } from "./nav-items";

type SidebarMode = "auto" | "expanded" | "collapsed";

type AppShellProps = {
  children: ReactNode;
  isAdmin?: boolean;
  /** Slot akun di topbar (diisi setelah autentikasi tersedia). */
  account?: ReactNode;
  /** Data filter global; tampil hanya di halaman yang ditandai `filter` di nav-items. */
  filter?: GlobalFilterData | null;
};

/** Lebar sidebar dari token `--sidebar-collapsed` / `--sidebar-expanded` (globals.css). */
const WIDTH: Record<SidebarMode, string> = {
  auto: "w-(--sidebar-collapsed) xl:w-(--sidebar-expanded)",
  expanded: "w-(--sidebar-expanded)",
  collapsed: "w-(--sidebar-collapsed)",
};
const OFFSET: Record<SidebarMode, string> = {
  auto: "lg:pl-(--sidebar-collapsed) xl:pl-(--sidebar-expanded)",
  expanded: "lg:pl-(--sidebar-expanded)",
  collapsed: "lg:pl-(--sidebar-collapsed)",
};
/** Tampilan isi sidebar per mode, lewat CSS (bukan JS) supaya tidak bergeser saat hidrasi. "drawer" = menu mobile. */
type ContentMode = SidebarMode | "drawer";
const LABEL: Record<ContentMode, string> = { auto: "hidden xl:inline", expanded: "inline", collapsed: "hidden", drawer: "inline" };
const HEADING: Record<ContentMode, string> = { auto: "hidden xl:flex", expanded: "flex", collapsed: "hidden", drawer: "flex" };
/** Logo lengkap (IFW + nama + logo UPI) saat sidebar lebar; hanya "IFW" saat ikon saja. */
const BRAND_FULL: Record<ContentMode, string> = { auto: "hidden xl:flex", expanded: "flex", collapsed: "hidden", drawer: "flex" };
const BRAND_COMPACT: Record<ContentMode, string> = { auto: "flex xl:hidden", expanded: "hidden", collapsed: "flex", drawer: "hidden" };
const DIVIDER: Record<ContentMode, string> = { auto: "block xl:hidden", expanded: "hidden", collapsed: "block", drawer: "hidden" };

/**
 * Shell aplikasi (DESIGN.md §13.1):
 * - Sidebar ±9 menu tanpa lipatan; Panduan dan Kelola masing-masing satu menu, halamannya jadi sub-tab di bawah topbar.
 * - Topbar: jejak lokasi (bukan judul ganda), filter global wilayah & periode, akun.
 * - >= 1280px: sidebar lebar (ikon saja di Peta); 1024–1279px: ikon saja; < 1024px: drawer.
 *   Pilihan lebar/ciut disimpan di peramban; Peta punya pilihan sendiri karena butuh ruang.
 */
export function AppShell({ children, isAdmin = false, account, filter }: AppShellProps) {
  const pathname = usePathname();
  const isMap = pathname === "/map" || pathname.startsWith("/map/");
  const [stored, setStored] = useStoredMode();
  const [mapMode, setMapMode] = useState<SidebarMode>("collapsed");
  const [drawerOpen, setDrawerOpen] = useState(false);
  const mode: SidebarMode = isMap ? mapMode : (stored ?? "auto");
  const current = findNavItem(pathname);
  const section = sectionTabs(pathname, NAV_ITEMS, isAdmin);

  const isWide = useMediaQuery("(min-width: 1280px)");
  const visuallyExpanded = mode === "expanded" || (mode === "auto" && isWide);

  function toggleSidebar() {
    const next: SidebarMode = visuallyExpanded ? "collapsed" : "expanded";
    if (isMap) setMapMode(next);
    else setStored(next);
  }

  return (
    <div className="min-h-dvh">
      <a
        href="#konten-utama"
        className="sr-only z-[90] rounded-button bg-primary px-4 py-3 text-inverse focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        Lewati ke konten utama
      </a>

      {/* Sidebar desktop */}
      <aside
        aria-label="Menu"
        className={cn("glass-strong fixed inset-y-0 left-0 z-30 hidden flex-col border-r transition-[width] duration-150 lg:flex", WIDTH[mode])}
        data-mode={mode}
      >
        <SidebarContents isAdmin={isAdmin} pathname={pathname} mode={mode} tooltips={!visuallyExpanded} />
        <div className="border-t border-border p-3">
          <button
            type="button"
            onClick={toggleSidebar}
            aria-label={visuallyExpanded ? "Ciutkan menu" : "Perluas menu"}
            aria-expanded={visuallyExpanded}
            className="flex h-11 w-full items-center gap-3 rounded-nav px-3 text-ink-muted hover:bg-surface-subtle hover:text-ink"
          >
            {visuallyExpanded ? <PanelLeftClose className="size-5 shrink-0" aria-hidden /> : <PanelLeftOpen className="size-5 shrink-0" aria-hidden />}
            <span className={LABEL[mode]}>Ciutkan menu</span>
          </button>
        </div>
      </aside>

      {/* Drawer navigasi tablet/mobile */}
      <MobileNav open={drawerOpen} onClose={() => setDrawerOpen(false)} isAdmin={isAdmin} pathname={pathname} />

      <div className={cn("flex min-h-dvh min-w-0 flex-col transition-[padding] duration-150", OFFSET[mode])}>
        <header className="glass-strong sticky top-0 z-30 flex h-(--topbar-height) shrink-0 items-center gap-3 border-b px-4 md:px-6 lg:px-8">
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            aria-label="Buka menu navigasi"
            aria-expanded={drawerOpen}
            className="inline-flex size-11 shrink-0 items-center justify-center rounded-button border border-border lg:hidden"
          >
            <Menu className="size-5" aria-hidden />
          </button>
          <Breadcrumb pathname={pathname} />
          {filter && current?.filter ? <GlobalFilter {...filter} maxDays={current.filter.maxDays} /> : null}
          {account}
        </header>
        {section ? (
          <div className="sticky top-(--topbar-height) z-20 border-b border-border bg-canvas px-4 md:px-6 lg:px-8">
            <PageTabs
              label={`Bagian ${section.section.label}`}
              tabs={section.tabs.map((t) => ({ href: t.href, label: t.label }))}
              activeHref={current?.href}
              bordered={false}
            />
          </div>
        ) : null}
        <main id="konten-utama" tabIndex={-1} className="min-w-0 flex-1 outline-none">
          {children}
        </main>
      </div>
    </div>
  );
}

/** Jejak lokasi "Kelompok / Menu / Detail". Judul besar ada di halaman, jadi topbar tidak mengulanginya. */
function Breadcrumb({ pathname }: { pathname: string }) {
  const searchParams = useSearchParams();
  const crumb = breadcrumb(pathname);
  if (!crumb) {
    return <p className="min-w-0 flex-1 truncate font-bold tracking-wide uppercase">Indonesia Fishing Watch</p>;
  }
  const { group, item, detail } = crumb;
  const sep = <ChevronRight className="size-3.5 shrink-0 text-ink-muted/50" aria-hidden />;
  return (
    <nav aria-label="Lokasi halaman" className="min-w-0 flex-1">
      <ol className="flex min-w-0 items-center gap-2 tracking-wide uppercase">
        <li className="hidden shrink-0 items-center gap-2 text-caption font-bold tracking-[0.14em] text-ink-muted/70 sm:flex">
          {group}
          {sep}
        </li>
        {detail ? (
          <>
            <li className="flex min-w-0 items-center gap-2">
              <Link href={navHref(item, searchParams)} className="truncate text-ink-muted underline-offset-4 transition-colors hover:text-ink hover:underline">
                {item.label}
              </Link>
              {sep}
            </li>
            <li aria-current="page" className="shrink-0 font-bold text-ink">
              Detail
            </li>
          </>
        ) : (
          <li aria-current="page" className="truncate font-bold text-ink">
            {item.label}
          </li>
        )}
      </ol>
    </nav>
  );
}

type NavEntry = { href: string; label: string; icon: LucideIcon };
type Tip = { label: string; top: number };

function SidebarContents({
  isAdmin,
  pathname,
  mode,
  tooltips,
  onNavigate,
}: {
  isAdmin: boolean;
  pathname: string;
  mode: ContentMode;
  /** Sidebar sedang ikon saja: nama menu muncul sebagai tooltip saat hover/fokus. */
  tooltips: boolean;
  onNavigate?: () => void;
}) {
  const labelClass = LABEL[mode];
  const searchParams = useSearchParams();
  const { main, sections } = sidebarItems(NAV_ITEMS, isAdmin);
  const activeHref = activeSidebarHref(pathname);
  const homeHref = navHref({ href: "/overview", readsFilter: true }, searchParams);
  // Tooltip memakai posisi fixed: di dalam <nav overflow-y-auto> tooltip absolut akan terpotong.
  const [tip, setTip] = useState<Tip | null>(null);
  const tipHandlers = tooltips
    ? {
        show: (label: string, el: HTMLElement) => {
          const r = el.getBoundingClientRect();
          setTip({ label, top: r.top + r.height / 2 });
        },
        hide: () => setTip(null),
      }
    : undefined;

  const link = (entry: NavEntry, active: boolean) => (
    <NavLink key={entry.href} entry={entry} active={active} labelClass={labelClass} tip={tipHandlers} onNavigate={onNavigate} />
  );

  return (
    <>
      {/* Logo sama dengan landing (BrandMarks). Hanya logo IFW yang jadi tautan; logo UPI identitas institusi. */}
      <div className="flex h-(--topbar-height) shrink-0 items-center border-b border-border">
        <div className={cn("w-full items-center justify-between gap-2 pr-14 pl-4 lg:pr-4", BRAND_FULL[mode])}>
          <Link
            href={homeHref}
            onClick={onNavigate}
            aria-label="Indonesia Fishing Watch, ke Ringkasan"
            className="shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          >
            <IfwLogo />
          </Link>
          <UpiMark size={32} showName={false} />
        </div>
        <div className={cn("w-full items-center justify-center", BRAND_COMPACT[mode])}>
          <Link
            href={homeHref}
            onClick={onNavigate}
            aria-label="Indonesia Fishing Watch, ke Ringkasan"
            className="focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          >
            <IfwLogo compact />
          </Link>
        </div>
      </div>
      <nav aria-label="Navigasi utama" onScroll={() => setTip(null)} className="no-scrollbar flex min-h-0 flex-1 flex-col justify-between gap-4 overflow-y-auto p-3">
        <div className="flex flex-col gap-2">
          {NAV_GROUPS.map((group) => {
            const groupItems = main.filter((item) => item.group === group.key);
            if (!groupItems.length) return null;
            return (
              <div key={group.key} className="group/nav flex flex-col gap-1">
                <span aria-hidden className={cn("mx-2 my-1 border-t border-border group-first/nav:hidden!", DIVIDER[mode])} />
                <p aria-hidden className={cn("h-8 items-center px-3 text-caption font-bold tracking-[0.14em] text-ink-muted uppercase", HEADING[mode])}>
                  {group.label}
                </p>
                <ul aria-label={group.label} className="flex flex-col gap-1">
                  {groupItems.map((item) => link({ href: navHref(item, searchParams), label: item.label, icon: item.icon }, item.href === activeHref))}
                </ul>
              </div>
            );
          })}
        </div>
        {sections.length > 0 ? (
          <ul aria-label="Bantuan dan pengelolaan" className="flex flex-col gap-1 border-t border-border pt-3">
            {sections.map((s) => link(s, s.href === activeHref))}
          </ul>
        ) : null}
      </nav>
      {tooltips && tip ? (
        <span
          aria-hidden
          style={{ top: tip.top }}
          className="pointer-events-none fixed left-[calc(var(--sidebar-collapsed)+8px)] z-50 -translate-y-1/2 bg-ink px-2 py-1 text-caption font-bold tracking-wide whitespace-nowrap text-inverse uppercase"
        >
          {tip.label}
        </span>
      ) : null}
    </>
  );
}

function NavLink({
  entry,
  active,
  labelClass,
  tip,
  onNavigate,
}: {
  entry: NavEntry;
  active: boolean;
  labelClass: string;
  tip?: { show: (label: string, el: HTMLElement) => void; hide: () => void };
  onNavigate?: () => void;
}) {
  const Icon = entry.icon;
  return (
    <li>
      <Link
        href={entry.href}
        aria-label={entry.label}
        aria-current={active ? "page" : undefined}
        onClick={onNavigate}
        onMouseEnter={tip ? (e) => tip.show(entry.label, e.currentTarget) : undefined}
        onFocus={tip ? (e) => tip.show(entry.label, e.currentTarget) : undefined}
        onMouseLeave={tip?.hide}
        onBlur={tip?.hide}
        className={cn(
          "relative flex h-11 items-center gap-3 rounded-nav px-3 transition-colors duration-150",
          active
            ? "bg-primary-soft font-bold text-ink before:absolute before:inset-y-2 before:left-0 before:w-0.5 before:bg-accent"
            : "text-ink-muted hover:bg-surface-subtle hover:text-ink",
        )}
      >
        <Icon className="size-5 shrink-0" aria-hidden />
        <span className={cn("truncate", labelClass)}>{entry.label}</span>
      </Link>
    </li>
  );
}

function MobileNav({
  open,
  onClose,
  isAdmin,
  pathname,
}: {
  open: boolean;
  onClose: () => void;
  isAdmin: boolean;
  pathname: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const lastPath = useRef(pathname);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  // Tutup drawer setelah berpindah halaman.
  useEffect(() => {
    if (lastPath.current !== pathname) {
      lastPath.current = pathname;
      onClose();
    }
  }, [pathname, onClose]);

  return (
    <dialog
      ref={ref}
      aria-label="Menu navigasi"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === ref.current) onClose();
      }}
      className="m-0 h-dvh max-h-dvh w-[min(300px,calc(100vw-48px))] max-w-none glass-strong border-r p-0 text-ink backdrop:bg-ink/30 lg:hidden"
    >
      <div className="relative flex h-full flex-col">
        <SidebarContents isAdmin={isAdmin} pathname={pathname} mode="drawer" tooltips={false} onNavigate={onClose} />
        <button
          type="button"
          onClick={onClose}
          aria-label="Tutup menu navigasi"
          className="absolute top-2.5 right-2 inline-flex size-11 items-center justify-center rounded-button hover:bg-surface-subtle"
        >
          <X className="size-5" aria-hidden />
        </button>
      </div>
    </dialog>
  );
}

const MODE_KEY = "ifw:sidebar";
const MODE_EVENT = "ifw:sidebar-change";
/** Cadangan di memori bila localStorage tidak bisa dipakai (mode privat, situs diblokir). */
let memoryMode: SidebarMode | null = null;

/** Pilihan lebar/ciut sidebar per peramban. Tanpa akses penyimpanan (mode privat), jatuh ke bawaan. */
function useStoredMode(): [SidebarMode | null, (mode: SidebarMode) => void] {
  const value = useSyncExternalStore(
    (onChange) => {
      window.addEventListener("storage", onChange);
      window.addEventListener(MODE_EVENT, onChange);
      return () => {
        window.removeEventListener("storage", onChange);
        window.removeEventListener(MODE_EVENT, onChange);
      };
    },
    () => {
      try {
        const v = window.localStorage.getItem(MODE_KEY);
        return v === "expanded" || v === "collapsed" ? v : memoryMode;
      } catch {
        return memoryMode;
      }
    },
    () => null,
  );
  function set(mode: SidebarMode) {
    memoryMode = mode;
    try {
      window.localStorage.setItem(MODE_KEY, mode);
    } catch {
      // Penyimpanan tidak tersedia: pilihan tetap berlaku dari memori sampai halaman dimuat ulang.
    }
    window.dispatchEvent(new Event(MODE_EVENT));
  }
  return [value, set];
}

function useMediaQuery(query: string): boolean {
  return useSyncExternalStore(
    (onChange) => {
      const media = window.matchMedia(query);
      media.addEventListener("change", onChange);
      return () => media.removeEventListener("change", onChange);
    },
    () => window.matchMedia(query).matches,
    () => false,
  );
}
