import { describe, expect, it } from "vitest";
import { NAV_ITEMS, activeSidebarHref, breadcrumb, navHref, sectionTabs, sidebarItems, withFilterQuery } from "./nav-items";

describe("sidebarItems", () => {
  it("pengguna biasa: 9 menu utama + Panduan, tanpa Kelola", () => {
    const { main, sections } = sidebarItems(NAV_ITEMS, false);
    expect(main.map((i) => i.href)).toEqual([
      "/overview",
      "/map",
      "/vessels",
      "/ports",
      "/analysis",
      "/viirs",
      "/oseanografi",
      "/findings",
      "/reports",
    ]);
    expect(sections.map((s) => s.label)).toEqual(["Panduan"]);
  });

  it("Admin: menu utama sama, ditambah Kelola", () => {
    const { main, sections } = sidebarItems(NAV_ITEMS, true);
    expect(main).toHaveLength(9);
    expect(sections.map((s) => s.label)).toEqual(["Panduan", "Kelola"]);
  });
});

describe("sectionTabs", () => {
  it("halaman dokumentasi menampilkan semua tab Panduan", () => {
    const result = sectionTabs("/dokumentasi/oseanografi", NAV_ITEMS, false);
    expect(result?.section.label).toBe("Panduan");
    expect(result?.tabs.map((t) => t.href)).toContain("/dokumentasi/sumber-data");
  });

  it("/settings berada di section Kelola meski di luar /cms", () => {
    const result = sectionTabs("/settings", NAV_ITEMS, true);
    expect(result?.section.label).toBe("Kelola");
    expect(result?.tabs.map((t) => t.href)).toEqual(expect.arrayContaining(["/cms", "/cms/layers", "/settings"]));
  });

  it("halaman biasa tidak punya sub-tab", () => {
    expect(sectionTabs("/overview", NAV_ITEMS, true)).toBeNull();
  });
});

describe("activeSidebarHref", () => {
  it("halaman section menyorot menu section-nya", () => {
    expect(activeSidebarHref("/cms/articles")).toBe("/cms");
    expect(activeSidebarHref("/dokumentasi/artikel/abc")).toBe("/dokumentasi");
    expect(activeSidebarHref("/vessels/123")).toBe("/vessels");
  });
});

describe("withFilterQuery", () => {
  it("membawa wilayah dan periode, mengabaikan parameter lain", () => {
    const params = new URLSearchParams("region=wpp-711&from=2026-10-01&to=2026-10-30&tab=tren");
    expect(withFilterQuery("/map", params)).toBe("/map?region=wpp-711&from=2026-10-01&to=2026-10-30");
  });

  it("tidak mengubah href bila filter kosong, dan memakai & bila href sudah ber-query", () => {
    expect(withFilterQuery("/map", new URLSearchParams())).toBe("/map");
    expect(withFilterQuery("/analysis?tab=perbandingan", new URLSearchParams("region=x"))).toBe("/analysis?tab=perbandingan&region=x");
  });
});

describe("navHref", () => {
  const params = new URLSearchParams("region=wpp-711&from=2026-10-01&to=2026-10-30");
  it("halaman yang membaca filter menerima wilayah & periode", () => {
    const peta = NAV_ITEMS.find((i) => i.href === "/map")!;
    expect(navHref(peta, params)).toBe("/map?region=wpp-711&from=2026-10-01&to=2026-10-30");
  });
  it("halaman lain tidak diberi query", () => {
    const laporan = NAV_ITEMS.find((i) => i.href === "/reports")!;
    expect(navHref(laporan, params)).toBe("/reports");
  });
});

describe("breadcrumb", () => {
  it("halaman menu: kelompok + menu, bukan detail", () => {
    const b = breadcrumb("/vessels");
    expect([b?.group, b?.item.label, b?.detail]).toEqual(["Pantau", "Kapal", false]);
  });
  it("halaman turunan ditandai detail dan menunjuk menu induknya", () => {
    const b = breadcrumb("/vessels/abc");
    expect([b?.item.href, b?.detail]).toEqual(["/vessels", true]);
  });
  it("tab Panduan memakai nama kelompok Panduan", () => {
    expect(breadcrumb("/dokumentasi/sumber-data")?.group).toBe("Panduan");
  });
  it("halaman di luar menu: null", () => {
    expect(breadcrumb("/print/ringkasan")).toBeNull();
  });
});
