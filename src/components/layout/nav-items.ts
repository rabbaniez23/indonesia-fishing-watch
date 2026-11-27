import {
  Anchor,
  BookOpen,
  ChartLine,
  ClipboardList,
  Database,
  Droplets,
  FileDown,
  FileText,
  FolderUp,
  History,
  Layers,
  LayoutDashboard,
  Map as MapIcon,
  NotebookPen,
  Satellite,
  Settings,
  Ship,
  SlidersHorizontal,
  ThermometerSun,
  Workflow,
  type LucideIcon,
} from "lucide-react";

export type NavItem = {
  href: string;
  label: string;
  /** Satu kalimat "untuk apa menu ini" — dipakai di halaman Panduan. */
  description: string;
  icon: LucideIcon;
  group: NavGroupKey;
  adminOnly?: boolean;
  /**
   * Halaman memakai filter global wilayah & periode di topbar (DESIGN.md, anatomi halaman).
   * Hanya diberi pada halaman yang sudah tidak punya FilterBar sendiri, supaya tidak ada dua filter.
   */
  filter?: { maxDays?: number };
  /** Halaman membaca `region`/`from`/`to` dari URL, jadi tautan sidebar ke sini membawa filter aktif. */
  readsFilter?: boolean;
};

/** Sidebar dikelompokkan menurut kebutuhan pengguna, bukan menurut sumber data. */
export type NavGroupKey = "pantau" | "analisis" | "kerja" | "dokumentasi" | "kelola" | "footer";

export const NAV_GROUPS: Array<{ key: Exclude<NavGroupKey, "footer">; label: string; description: string }> = [
  { key: "pantau", label: "Pantau", description: "Lihat aktivitas kapal terbaru di laut Indonesia." },
  { key: "analisis", label: "Analisis", description: "Gali pola, tren, dan kondisi laut untuk riset." },
  { key: "kerja", label: "Hasil kerja", description: "Simpan temuan dan unduh data." },
  { key: "dokumentasi", label: "Panduan", description: "Cara memakai web ini, sumber data, dan cara datanya diolah." },
  { key: "kelola", label: "Kelola", description: "CMS dan pengaturan sistem. Khusus Admin." },
];

export const NAV_ITEMS: NavItem[] = [
  {
    href: "/overview",
    label: "Ringkasan",
    description: "Angka utama dan grafik singkat aktivitas kapal untuk wilayah dan tanggal pilihan.",
    icon: LayoutDashboard,
    group: "pantau",
    readsFilter: true,
    filter: {},
  },
  {
    href: "/map",
    label: "Peta",
    description: "Peta aktivitas kapal GFW, ditambah lapisan VIIRS dan kondisi laut bila perlu.",
    icon: MapIcon,
    group: "pantau",
    readsFilter: true,
    filter: {},
  },
  {
    href: "/vessels",
    label: "Kapal",
    description: "Cari kapal, lihat profil, bendera, dan riwayat kegiatannya.",
    icon: Ship,
    group: "pantau",
    readsFilter: true,
    filter: {},
  },
  {
    href: "/ports",
    label: "Pelabuhan",
    description: "Pelabuhan yang paling sering disinggahi dan kapal yang berkunjung.",
    icon: Anchor,
    group: "pantau",
    readsFilter: true,
  },
  {
    href: "/analysis",
    label: "Statistik aktivitas",
    description: "Naik-turun harian, lokasi teramai, kapal, dan perbandingan antar-periode atau antar-WPP.",
    icon: ChartLine,
    group: "analisis",
    readsFilter: true,
    filter: {},
  },
  {
    href: "/viirs",
    label: "VIIRS kapal malam",
    description: "Pola kapal berlampu dari satelit VIIRS: profil WPP, tren, musiman, dan prediksi.",
    icon: Satellite,
    group: "analisis",
  },
  {
    href: "/oseanografi",
    label: "Oseanografi",
    description: "Kondisi laut (suhu, klorofil, arus, dll.) per bulan dan per WPP, serta materi belajar.",
    icon: Droplets,
    group: "analisis",
  },
  {
    href: "/findings",
    label: "Temuan",
    description: "Catatan tim tentang aktivitas yang perlu ditinjau.",
    icon: ClipboardList,
    group: "kerja",
    // Membaca filter hanya untuk konteks "Buat temuan"; daftar temuan tidak disaring per wilayah.
    readsFilter: true,
  },
  {
    href: "/reports",
    label: "Laporan",
    description: "Unduh data sebagai CSV untuk Excel atau Google Sheets.",
    icon: FileDown,
    group: "kerja",
  },
  {
    href: "/dokumentasi",
    label: "Mulai di sini",
    description: "Isi tiap menu, sumber data, dan kapan data diperbarui.",
    icon: BookOpen,
    group: "dokumentasi",
  },
  {
    href: "/dokumentasi/sumber-data",
    label: "Data GFW",
    description: "Dataset GFW yang dipakai, status koneksi, cakupan wilayah, dan batasannya.",
    icon: Database,
    group: "dokumentasi",
  },
  {
    href: "/dokumentasi/preprocessing-viirs",
    label: "Data VIIRS",
    description: "Alur cleaning dan filter data VIIRS sampai siap dianalisis.",
    icon: Workflow,
    group: "dokumentasi",
  },
  {
    href: "/dokumentasi/oseanografi",
    label: "Data oseanografi",
    description: "Dataset Copernicus Marine yang dipakai dan cara diringkas per WPP dan per bulan.",
    icon: ThermometerSun,
    group: "dokumentasi",
  },
  // Kelola (CMS) — hanya tampil untuk Admin; halaman tetap memeriksa peran di server.
  {
    href: "/cms",
    label: "Ikhtisar",
    description: "Ringkasan isi yang dikelola dan aktivitas tim terakhir.",
    icon: SlidersHorizontal,
    group: "kelola",
    adminOnly: true,
  },
  {
    href: "/cms/data",
    label: "Dataset riset",
    description: "Unggah dan kelola data pengamatan (CSV) dan lapisan spasial (GeoJSON).",
    icon: FolderUp,
    group: "kelola",
    adminOnly: true,
  },
  {
    href: "/cms/layers",
    label: "Lapisan peta",
    description: "Jadikan dataset spasial lapisan yang bisa dicentang di menu Peta.",
    icon: Layers,
    group: "kelola",
    adminOnly: true,
  },
  {
    href: "/cms/articles",
    label: "Artikel",
    description: "Tulis dan terbitkan panduan atau catatan riset untuk Dokumentasi.",
    icon: FileText,
    group: "kelola",
    adminOnly: true,
  },
  {
    href: "/cms/analysis",
    label: "Catatan analisis",
    description: "Interpretasi dan peringatan yang tampil di menu Statistik aktivitas.",
    icon: NotebookPen,
    group: "kelola",
    adminOnly: true,
  },
  {
    href: "/cms/activity",
    label: "Log aktivitas",
    description: "Riwayat tindakan tim beserta tren, bisa diekspor ke CSV.",
    icon: History,
    group: "kelola",
    adminOnly: true,
  },
  {
    href: "/settings",
    label: "Akun & sistem",
    description: "Undang dan atur akun (Pengguna/Admin), batas pemakaian data, dan status sumber.",
    icon: Settings,
    group: "kelola",
    adminOnly: true,
  },
];

/**
 * Kelompok yang di sidebar diringkas menjadi satu menu; halaman-halamannya tampil sebagai sub-tab di bawah topbar.
 * Kelompok lain tampil apa adanya.
 */
export type NavSection = { group: NavGroupKey; href: string; label: string; icon: LucideIcon; adminOnly?: boolean };

export const NAV_SECTIONS: NavSection[] = [
  { group: "dokumentasi", href: "/dokumentasi", label: "Panduan", icon: BookOpen },
  { group: "kelola", href: "/cms", label: "Kelola", icon: SlidersHorizontal, adminOnly: true },
];

const sectionOf = (item: NavItem) => NAV_SECTIONS.find((s) => s.group === item.group);

/** Isi sidebar: menu utama per kelompok + menu ringkas di bagian bawah (Panduan, Kelola). */
export function sidebarItems(items: NavItem[], isAdmin: boolean): { main: NavItem[]; sections: NavSection[] } {
  const visible = items.filter((item) => !item.adminOnly || isAdmin);
  return {
    main: visible.filter((item) => !sectionOf(item)),
    sections: NAV_SECTIONS.filter((s) => (!s.adminOnly || isAdmin) && visible.some((item) => item.group === s.group)),
  };
}

/** Sub-tab untuk halaman aktif bila halaman itu bagian dari section (mis. /settings → tab Kelola); selain itu null. */
export function sectionTabs(pathname: string, items: NavItem[], isAdmin: boolean): { section: NavSection; tabs: NavItem[] } | null {
  const current = findNavItem(pathname, items);
  const section = current ? sectionOf(current) : undefined;
  if (!section) return null;
  return { section, tabs: items.filter((item) => item.group === section.group && (!item.adminOnly || isAdmin)) };
}

/** Href sidebar yang aktif: halaman itu sendiri, atau menu section-nya. */
export function activeSidebarHref(pathname: string, items: NavItem[] = NAV_ITEMS): string | undefined {
  const current = findNavItem(pathname, items);
  if (!current) return undefined;
  return sectionOf(current)?.href ?? current.href;
}

export const FILTER_PARAMS = ["region", "from", "to"] as const;

/** Bawa filter aktif (wilayah & periode) ke tautan halaman lain yang juga memakai filter global. */
/** Href tautan sidebar: membawa filter aktif bila halaman tujuan membacanya. */
export function navHref(item: Pick<NavItem, "href" | "readsFilter">, params: URLSearchParams): string {
  return item.readsFilter ? withFilterQuery(item.href, params) : item.href;
}

export function withFilterQuery(href: string, params: URLSearchParams): string {
  const carried = new URLSearchParams();
  for (const key of FILTER_PARAMS) {
    const value = params.get(key);
    if (value) carried.set(key, value);
  }
  const query = carried.toString();
  if (!query) return href;
  return `${href}${href.includes("?") ? "&" : "?"}${query}`;
}

/**
 * Jejak lokasi untuk topbar: kelompok → menu → "Detail" (bila di halaman turunan, mis. /vessels/123).
 * Menggantikan judul topbar yang dulu mengulang judul halaman.
 */
export function breadcrumb(pathname: string, items: NavItem[] = NAV_ITEMS): { group: string; item: NavItem; detail: boolean } | null {
  const item = findNavItem(pathname, items);
  if (!item) return null;
  const group = NAV_GROUPS.find((g) => g.key === item.group)?.label ?? "";
  return { group, item, detail: pathname !== item.href };
}

/** Item paling spesifik yang cocok (mis. /dokumentasi/oseanografi tidak dianggap /dokumentasi). */
export function findNavItem(pathname: string, items: NavItem[] = NAV_ITEMS): NavItem | undefined {
  let best: NavItem | undefined;
  for (const item of items) {
    if ((pathname === item.href || pathname.startsWith(`${item.href}/`)) && (!best || item.href.length > best.href.length)) best = item;
  }
  return best;
}
