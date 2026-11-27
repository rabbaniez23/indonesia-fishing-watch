import type { Metadata } from "next";
import { Suspense } from "react";
import { PageContainer } from "@/components/layout/PageContainer";
import { Card, CardHeader } from "@/components/ui/Card";
import { DataNotes } from "@/components/ui/DataNotes";
import { DataTable } from "@/components/ui/DataTable";
import { ForResearchers } from "@/components/ui/ForResearchers";
import { MetricCard } from "@/components/ui/MetricCard";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageSources } from "@/components/ui/PageSources";
import { PageTabs } from "@/components/ui/PageTabs";
import { StateView } from "@/components/ui/StateView";
import { Text } from "@/components/ui/Text";
import { ClassComposition, CvChart, MonthlyHeatmap, RadianceHistogram, type CompositionRow } from "@/components/viirs/Charts";
import { AnnualByClass, ForecastSection, SeasonalGrid, TrendBadge, TrendGrid } from "@/components/viirs/ViirsSections";
import { DensityMap, MonthlyGridMap } from "@/components/viirs/ViirsMaps";
import { requireUser } from "@/lib/auth/session";
import { cn } from "@/lib/cn";
import { formatCount } from "@/lib/format";
import { WPP_NAMES } from "@/lib/regions";
import { viirsAnnual, viirsMeta, viirsProfile, viirsRadianceHist, viirsStats } from "@/lib/viirs/data";
import { CLASS_LABEL, CLASS_RULE, MONTH_LONG, RADIANCE_UNIT, fmt2, fmt3, fmtP, fmtShare, fmtSigned, longDate, monthLabel } from "@/lib/viirs/format";
import { viirsSummary } from "@/lib/viirs/summary";
import { RADIANCE_CLASSES } from "@/lib/viirs/types";

export const metadata: Metadata = { title: "VIIRS" };

/**
 * Tiga tab (DESIGN.md §13.1). Tren, Musiman, dan Prediksi digabung jadi "Pola waktu": kesimpulan bahasa sehari-hari di atas,
 * uji statistik (Mann-Kendall, STL, SARIMA/ETS, Diebold-Mariano) di "Untuk peneliti". Tautan lama `?tab=tren|musiman|prediksi` tetap bekerja.
 */
type Tab = "profil" | "peta" | "waktu";
const TABS: Array<[Tab, string]> = [
  ["profil", "Profil WPP"],
  ["peta", "Peta kepadatan"],
  ["waktu", "Pola waktu"],
];
const LEGACY_WAKTU = ["tren", "musiman", "prediksi"];
const toTab = (v: unknown): Tab =>
  typeof v === "string" && LEGACY_WAKTU.includes(v) ? "waktu" : TABS.some(([k]) => k === v) ? (v as Tab) : "profil";

export default function ViirsPage({ searchParams }: PageProps<"/viirs">) {
  return (
    <PageContainer>
      <PageHeader
        title="VIIRS · Deteksi kapal malam"
        description="Di mana dan kapan kapal berlampu terlihat dari satelit pada malam hari, di 11 WPP."
        info={
          <>
            VIIRS Boat Detection (EOG) mendeteksi sumber cahaya di laut pada malam hari. Deteksi mewakili cahaya yang tertangkap sensor, bukan
            identitas kapal, ukuran kapal, atau upaya penangkapan secara langsung.
          </>
        }
      />
      <Suspense fallback={<StateView state="loading" title="Memuat data VIIRS…" />}>
        <Viirs searchParams={searchParams} />
      </Suspense>
    </PageContainer>
  );
}

const wppLabel = (code: string) => `WPP ${code}`;

async function Viirs({ searchParams }: { searchParams: PageProps<"/viirs">["searchParams"] }) {
  await requireUser();
  const sp = await searchParams;
  const tab = toTab(sp.tab);
  const meta = viirsMeta;
  const codes = meta.wpp;
  const total = viirsProfile.total;
  const biggest = codes.reduce((a, b) => (viirsProfile.wpp[b].n > viirsProfile.wpp[a].n ? b : a));
  const period = `${monthLabel(meta.dateRange.start.slice(0, 7))} – ${monthLabel(meta.dateRange.end.slice(0, 7))}`;
  const lastYear = meta.years[meta.years.length - 1];
  const lastYearMonths = meta.monthsByYear[String(lastYear)];
  const partialYearNote = `${lastYear} baru berisi ${MONTH_LONG[lastYearMonths[0] - 1]}–${MONTH_LONG[lastYearMonths[lastYearMonths.length - 1] - 1]}, sehingga tidak dipakai dalam uji tren.`;
  const summary = viirsSummary(viirsStats, codes);
  const tabs = TABS.map(([key, label]) => ({ key, label, href: `/viirs?tab=${key}` }));

  return (
    <>
      <PageTabs label="Bagian VIIRS" tabs={tabs} activeHref={tabs.find((t) => t.key === tab)?.href} />

      <DataNotes
        notes={[
          {
            tone: "info",
            title: `${formatCount(total.n)} deteksi kapal di 11 WPP · ${period}`,
            body: (
              <>
                Dihitung ulang dari data VIIRS hasil cleaning dengan filter yang sama seperti paper (QF_Detect = 1, bukan daratan, ZEE Indonesia, di
                dalam WPP-RI), sehingga jumlah per WPP bisa berbeda dari Tabel 5 paper. Data ini bulanan/tahunan dan tidak mengikuti filter wilayah
                &amp; periode di halaman lain.
              </>
            ),
          },
          tab === "waktu" ? { tone: "info", title: `Tahun ${lastYear} belum lengkap.`, body: partialYearNote } : null,
        ]}
      />

      {tab === "profil" ? (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <MetricCard label="Total deteksi" value={formatCount(total.n)} unit="deteksi kapal" period={period} />
            <MetricCard label="WPP terbanyak" value={wppLabel(biggest)} unit={`${fmtShare(viirsProfile.wpp[biggest].share)} dari total`} period={WPP_NAMES[biggest]} />
            <MetricCard
              label="Kelas cahaya terbanyak"
              info="Kelas menggambarkan seberapa terang cahaya yang diterima sensor, bukan ukuran kapal atau jenis alat tangkap."
              value={CLASS_LABEL[RADIANCE_CLASSES.reduce((a, b) => ((total.classPct[b] ?? 0) > (total.classPct[a] ?? 0) ? b : a))]}
              unit={RADIANCE_CLASSES.map((c) => `${CLASS_LABEL[c]} ${fmtShare(total.classPct[c])}`).join(" · ")}
              period=""
            />
            <MetricCard label="Median radiansi" info="Nilai tengah kecerahan cahaya semua deteksi." value={fmt2(total.median)} unit={RADIANCE_UNIT} period="seluruh deteksi" />
          </div>
          <Card>
            <CardHeader
              title="Komposisi kelas cahaya per WPP"
              description="Porsi deteksi dengan cahaya rendah, sedang, dan tinggi untuk seluruh wilayah dan tiap WPP."
              info="Kelas menggambarkan tingkat radiansi yang diterima sensor, bukan ukuran kapal, gross tonnage, atau jenis alat tangkap."
            />
            <ClassComposition
              caption="Komposisi kelas radiansi per WPP"
              rows={[
                { key: "total", label: "Semua WPP", n: total.n, classes: total.classes, pct: total.classPct, emphasis: true },
                ...codes.map<CompositionRow>((c) => ({
                  key: c,
                  label: wppLabel(c),
                  hint: WPP_NAMES[c],
                  n: viirsProfile.wpp[c].n,
                  classes: viirsProfile.wpp[c].classes,
                  pct: viirsProfile.wpp[c].classPct,
                })),
              ]}
            />
          </Card>
          <Card>
            <CardHeader title="Profil WPP" description="Jumlah deteksi, median radiansi, dan komposisi kelas per WPP." />
            <DataTable
              caption="Profil deteksi VIIRS per WPP"
              rows={[...codes.map((c) => ({ key: c, label: wppLabel(c), name: WPP_NAMES[c], ...viirsProfile.wpp[c] })), { key: "total", label: "Total", name: "11 WPP-RI", ...total }]}
              rowKey={(r) => r.key}
              columns={[
                { key: "w", header: "WPP", cell: (r) => <span className={cn("whitespace-nowrap", r.key === "total" && "font-bold")}>{r.label}</span> },
                { key: "nm", header: "Perairan", cell: (r) => <span className="block max-w-[18rem] text-caption text-ink-muted">{r.name}</span> },
                { key: "n", header: "Deteksi", align: "right", cell: (r) => formatCount(r.n) },
                { key: "s", header: "Porsi", align: "right", cell: (r) => fmtShare(r.share) },
                { key: "m", header: `Median (${RADIANCE_UNIT})`, align: "right", cell: (r) => fmt2(r.median) },
                ...RADIANCE_CLASSES.map((c) => ({
                  key: c,
                  header: `${CLASS_LABEL[c]} ${CLASS_RULE[c]}`,
                  align: "right" as const,
                  cell: (r: { classPct: Record<string, number | null> }) => fmtShare(r.classPct[c]),
                })),
              ]}
            />
          </Card>
          <ForResearchers summary={`Histogram radiansi skala log dengan ambang kelas 10 dan 400 ${RADIANCE_UNIT} (Gambar 4a paper).`}>
            <Card>
              <CardHeader
                title="Distribusi radiansi"
                description={`Gambar 4a paper · histogram skala log dengan ambang kelas 10 dan 400 ${RADIANCE_UNIT}.`}
                info="Radiansi miring ke kanan, jadi sumbu x memakai skala logaritmik. Median dipakai sebagai ukuran pusat karena tahan terhadap nilai ekstrem."
              />
              <RadianceHistogram hist={viirsRadianceHist} />
            </Card>
          </ForResearchers>
        </>
      ) : null}

      {tab === "peta" ? (
        <Card>
          <CardHeader
            title="Kepadatan deteksi kapal"
            description="Makin pekat warnanya, makin banyak deteksi di lokasi itu. Bisa dilihat untuk semua kelas atau per kelas cahaya."
            info="Area dengan kepadatan tinggi adalah konsentrasi deteksi (deskriptif), bukan hasil uji hotspot inferensial. Gambar 3, 6 & 7 paper."
          />
          <DensityMap />
        </Card>
      ) : null}

      {tab === "waktu" ? (
        <>
          <Card>
            <CardHeader title="Kesimpulan singkat" description="Dirangkum otomatis dari hasil uji di bagian “Untuk peneliti” di bawah." />
            <div className="flex flex-col gap-3">
              <Text>
                <span className="font-bold">Tren tahunan.</span> {summary.trend} {summary.trendByWpp}
              </Text>
              <Text>
                <span className="font-bold">Musim.</span> {summary.season}
              </Text>
              <div>
                <Text>
                  <span className="font-bold">Prediksi bulanan.</span> Dua model diuji pada data yang belum dipakai untuk melatihnya:
                </Text>
                <ul className="mt-1 list-disc pl-5 text-ink-muted">
                  {summary.forecast.map((f) => (
                    <li key={f}>{f}</li>
                  ))}
                </ul>
              </div>
            </div>
          </Card>
          <Card>
            <CardHeader title="Deteksi per tahun" description="Jumlah deteksi tiap tahun, dipisah menurut kelas cahaya." />
            <AnnualByClass annual={viirsAnnual} partialYearNote={partialYearNote} />
          </Card>
          <Card>
            <CardHeader title="Rata-rata deteksi per bulan" description="Bulan mana yang paling ramai di tiap WPP. Warna berskala akar (^0,4) supaya WPP kecil tetap terlihat." />
            <MonthlyHeatmap
              caption="Rata-rata deteksi per bulan kalender per WPP"
              rows={codes.map((c) => ({ key: c, label: wppLabel(c), values: viirsStats.seasonal[c].monthlyMean }))}
            />
          </Card>

          <ForResearchers title="Untuk peneliti · Uji tren" summary={`Mann-Kendall, Sen's slope, LOESS, dan koefisien variasi per WPP, ${viirsStats.params.trendYears.join("–")} (Gambar 9–10, Tabel 6 paper).`}>
            <Card>
              <CardHeader
                title={`Tren jangka panjang ${viirsStats.params.trendYears.join("–")}`}
                description="Gambar 9 paper · deteksi tahunan dengan kurva LOESS dan uji Mann-Kendall per WPP."
                info={`Mann-Kendall dua sisi, α = ${fmt2(viirsStats.params.alpha)}. Sen's slope = median kemiringan antar-pasangan tahun (deteksi/tahun). LOESS dengan fraksi ${fmt2(viirsStats.params.loessFrac)}.`}
              />
              <TrendGrid trend={viirsStats.trend} years={Array.from({ length: viirsStats.trend.total.values.length }, (_, i) => viirsStats.params.trendYears[0] + i)} order={codes} />
            </Card>
            <Card>
              <CardHeader title="Uji Mann-Kendall & Sen's slope" description={`Tabel 6 paper · ${viirsStats.params.trendYears.join("–")}.`} />
              <DataTable
                caption="Hasil uji Mann-Kendall dan Sen's slope per WPP"
                rows={[...codes.map((c) => ({ key: c, label: wppLabel(c), s: viirsStats.trend[c] })), { key: "total", label: "Semua WPP", s: viirsStats.trend.total }]}
                rowKey={(r) => r.key}
                columns={[
                  { key: "w", header: "WPP", cell: (r) => <span className={cn("whitespace-nowrap", r.key === "total" && "font-bold")}>{r.label}</span> },
                  { key: "t", header: "Kendall τ", align: "right", cell: (r) => fmt3(r.s.tau) },
                  { key: "p", header: "p-value", align: "right", cell: (r) => fmtP(r.s.p) },
                  { key: "sen", header: "Sen's slope (deteksi/tahun)", align: "right", cell: (r) => fmtSigned(r.s.senSlope) },
                  { key: "d", header: "Arah & signifikansi", cell: (r) => <TrendBadge stat={r.s} /> },
                ]}
              />
            </Card>
            <Card>
              <CardHeader
                title="Stabilitas tren (koefisien variasi)"
                description="Gambar 10 paper · CV deteksi tahunan: stabil (< 30%), cukup bervariasi (30–50%), sangat bervariasi (> 50%)."
              />
              <CvChart
                caption="Koefisien variasi deteksi tahunan per WPP"
                rows={codes.map((c) => ({ key: c, label: wppLabel(c), cv: viirsStats.trend[c].cv, cvClass: viirsStats.trend[c].cvClass, mean: viirsStats.trend[c].mean, sd: viirsStats.trend[c].sd }))}
              />
            </Card>
          </ForResearchers>

          <ForResearchers title="Untuk peneliti · Musiman" summary="Komponen musiman STL per WPP dan sebaran bulanan WPP 712 & 717 (Gambar 11, 13–14 paper).">
            <Card>
              <CardHeader
                title="Komponen musiman (STL)"
                description={`Gambar 11 paper · indeks musiman hasil dekomposisi STL, ${monthLabel(viirsStats.params.seasonalRange[0])} – ${monthLabel(viirsStats.params.seasonalRange[1])}.`}
                info="STL (periode 12 bulan, robust) memisahkan seri bulanan menjadi tren, musiman, dan sisa. Indeks di sini adalah rata-rata komponen musiman tiap bulan kalender."
              />
              <SeasonalGrid seasonal={viirsStats.seasonal} order={codes} />
            </Card>
            <Card>
              <CardHeader title="Sebaran bulanan WPP 712 & 717 (2025)" description="Gambar 13 & 14 paper · pergeseran lokasi deteksi selama 12 bulan." />
              <MonthlyGridMap />
            </Card>
          </ForResearchers>

          <ForResearchers title="Untuk peneliti · Prediksi" summary="SARIMA vs ETS untuk WPP 712 dan 717, dengan uji Diebold-Mariano (Gambar 15, Tabel 7 paper).">
            <Card>
              <CardHeader
                title="Prediksi deteksi bulanan: SARIMA vs ETS"
                description="Gambar 15 paper · WPP 712 (paling padat) dan WPP 717 (paling jarang)."
                info={`SARIMA: ${viirsStats.params.forecast.sarimaGrid}. ETS: ${viirsStats.params.forecast.etsGrid}.`}
              />
              <ForecastSection forecast={viirsStats.forecast} />
            </Card>
            <Card>
              <CardHeader title="Uji Diebold-Mariano" description="Tabel 7 paper · apakah selisih akurasi SARIMA dan ETS signifikan secara statistik." info={viirsStats.params.forecast.dm} />
              <DataTable
                caption="Hasil uji Diebold-Mariano SARIMA vs ETS"
                rows={Object.entries(viirsStats.forecast).flatMap(([code, f]) =>
                  (["mape", "rmse"] as const).map((loss) => ({ key: `${code}-${loss}`, code, loss, r: f.dm[loss] })),
                )}
                rowKey={(r) => r.key}
                columns={[
                  { key: "w", header: "WPP", cell: (r) => wppLabel(r.code) },
                  { key: "l", header: "Fungsi loss", cell: (r) => (r.loss === "mape" ? "MAPE (galat persentase absolut)" : "RMSE (galat kuadrat)") },
                  { key: "d", header: "Statistik DM", align: "right", cell: (r) => fmtSigned(r.r.dm, 3) },
                  { key: "p", header: "p-value", align: "right", cell: (r) => fmtP(r.r.p) },
                  { key: "s", header: "Signifikansi (α = 0,05)", cell: (r) => (r.r.significant ? "Signifikan" : "Tidak signifikan") },
                ]}
              />
              <Text size="caption" tone="muted" className="mt-3">
                Statistik negatif berarti galat ETS lebih kecil daripada SARIMA pada periode uji.
              </Text>
            </Card>
          </ForResearchers>
        </>
      ) : null}

      <PageSources guideHref="/dokumentasi/preprocessing-viirs">
        Sumber: Earth Observation Group (EOG) VIIRS Boat Detection, diolah. Data {longDate(meta.dateRange.start)} – {longDate(meta.dateRange.end)};
        ringkasan dibuat {longDate(meta.generatedAt.slice(0, 10))}. Deteksi cahaya bukan bukti pelanggaran.
      </PageSources>
    </>
  );
}
