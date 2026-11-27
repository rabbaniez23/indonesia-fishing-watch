import type { Metadata } from "next";
import { Suspense } from "react";
import { PageContainer } from "@/components/layout/PageContainer";
import { LearnSection } from "@/components/oseanografi/LearnSection";
import { OceanMap } from "@/components/oseanografi/OceanMap";
import { LinkSection, SeasonalSection, TrendSection } from "@/components/oseanografi/OceanSections";
import { Card, CardHeader } from "@/components/ui/Card";
import { DataNotes } from "@/components/ui/DataNotes";
import { ForResearchers } from "@/components/ui/ForResearchers";
import { MetricCard } from "@/components/ui/MetricCard";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageSources } from "@/components/ui/PageSources";
import { PageTabs } from "@/components/ui/PageTabs";
import { StateView } from "@/components/ui/StateView";
import { requireUser } from "@/lib/auth/session";
import { oceanLink, oceanMeta, oceanSeasonal, oceanSeries, oceanTrends } from "@/lib/oseanografi/data";
import { MONTH_LONG, fmtP, fmtSignedNum, fmtVar, monthLabel } from "@/lib/oseanografi/format";
import { WPP_NAMES } from "@/lib/regions";

export const metadata: Metadata = { title: "Oseanografi" };

/**
 * Empat tab (DESIGN.md §13.1), selaras dengan VIIRS: "Musiman" dan "Tren" digabung jadi "Pola waktu"; uji tren di "Untuk peneliti".
 * Tautan lama `?tab=musiman|tren` tetap bekerja.
 */
type Tab = "peta" | "waktu" | "kapal" | "belajar";
const TABS: Array<[Tab, string]> = [
  ["peta", "Peta bulanan"],
  ["waktu", "Pola waktu"],
  ["kapal", "Laut & kapal"],
  ["belajar", "Belajar"],
];
const toTab = (v: unknown): Tab => (v === "musiman" || v === "tren" ? "waktu" : TABS.some(([k]) => k === v) ? (v as Tab) : "peta");

export default function OseanografiPage({ searchParams }: PageProps<"/oseanografi">) {
  return (
    <PageContainer>
      <PageHeader
        title="Oseanografi"
        description="Kondisi laut Indonesia (suhu, arus, klorofil, dan lainnya) per bulan dan per WPP, serta kaitannya dengan kapal malam."
        info="Data berasal dari produk reanalisis model dan observasi satelit Copernicus Marine Service, diringkas menjadi rata-rata bulanan per WPP dan peta grid 0,25°."
      />
      <Suspense fallback={<StateView state="loading" title="Memuat data oseanografi…" />}>
        <Ocean searchParams={searchParams} />
      </Suspense>
    </PageContainer>
  );
}

async function Ocean({ searchParams }: { searchParams: PageProps<"/oseanografi">["searchParams"] }) {
  await requireUser();
  const sp = await searchParams;
  const tab = toTab(sp.tab);
  const vars = oceanMeta.variables;
  const initialVar = vars.find((v) => v.key === sp.var)?.key ?? vars.find((v) => v.key === "sst")?.key ?? vars[0]?.key;
  if (!initialVar) return <StateView state="unknown" title="Data oseanografi belum dibangun" />;
  const areas = oceanMeta.wpp;
  const sst = oceanSeasonal.sst?.total;
  const sstTrend = oceanTrends.sst;
  const chl = oceanSeasonal.chl?.total;
  const latest = vars
    .map((v) => v.period.end)
    .filter((x): x is string => !!x)
    .sort()
    .pop();
  const tabs = TABS.map(([key, label]) => ({ key, label, href: `/oseanografi?${new URLSearchParams({ tab: key, ...(typeof sp.var === "string" ? { var: sp.var } : {}) })}` }));

  return (
    <>
      <PageTabs label="Bagian oseanografi" tabs={tabs} activeHref={tabs.find((t) => t.key === tab)?.href} />

      <DataNotes
        notes={[
          {
            tone: "info",
            title: "Data bulanan, tidak mengikuti filter wilayah & periode.",
            body: `Diringkas dari model reanalisis dan satelit Copernicus Marine menjadi rata-rata bulanan per WPP dan peta grid 0,25°. Bulan Jan–Des = rata-rata ${oceanMeta.climatology.join("–")}.`,
          },
        ]}
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard
          label="Suhu permukaan rata-rata"
          value={sst ? fmtVar("sst", avg(sst.mean), 1) : null}
          unit="°C"
          period={`11 WPP · ${oceanMeta.climatology.join("–")}`}
        />
        <MetricCard
          label="Tren suhu permukaan"
          info={sstTrend ? `Sen's slope dari rata-rata tahunan; uji Mann-Kendall p = ${fmtP(sstTrend.total.p)}. Rincian di Pola waktu › Untuk peneliti.` : undefined}
          value={sstTrend?.total?.senPerDecade != null ? fmtSignedNum(sstTrend.total.senPerDecade, 2) : null}
          unit="°C per dekade"
          period={sstTrend ? `${sstTrend.years[0]}–${sstTrend.years[sstTrend.years.length - 1]}` : ""}
        />
        <MetricCard
          label="Klorofil puncak"
          value={chl?.peak ? MONTH_LONG[chl.peak - 1] : null}
          unit={chl?.peak ? `${fmtVar("chl", chl.mean[chl.peak - 1])} mg/m³` : ""}
          period="rata-rata 11 WPP"
        />
        <MetricCard label="Data terbaru" value={latest ? monthLabel(latest) : null} unit={`${vars.length} variabel`} period="Copernicus Marine" />
      </div>

      {tab === "peta" ? (
        <Card>
          <CardHeader
            title="Peta bulanan"
            description={`Pilih variabel dan bulan. Bulan Jan–Des = rata-rata ${oceanMeta.climatology.join("–")} (pola musim); “Terbaru” = bulan data terakhir.`}
            info="Arahkan kursor ke laut untuk melihat nilai sel 0,25° (±28 km). Arus dan angin dilengkapi panah arah pada grid 1°."
          />
          <OceanMap key={initialVar} variables={vars} initial={initialVar} />
        </Card>
      ) : null}

      {tab === "waktu" ? (
        <>
          <Card>
            <CardHeader title="Pola musiman per WPP" description="Rata-rata tiap bulan kalender untuk setiap WPP; titik menandai bulan puncak." />
            <SeasonalSection variables={vars} seasonal={oceanSeasonal} areas={areas} />
          </Card>
          <ForResearchers summary="Deret bulanan sejak 2012 per wilayah dan uji tren jangka panjang (Mann-Kendall, Sen's slope) pada rata-rata tahunan.">
            <Card>
              <CardHeader
                title="Deret waktu & tren"
                description="Nilai bulanan sejak 2012 per wilayah, dan uji tren jangka panjang pada rata-rata tahunan."
                info="Suhu permukaan diuji sejak 1993 dan klorofil sejak 1998 (seluruh rentang data); variabel lain sejak 2012. Gelombang dan angin tidak memiliki deret tahunan di sini."
              />
              <TrendSection variables={vars} series={oceanSeries} trends={oceanTrends} areas={areas} />
            </Card>
          </ForResearchers>
        </>
      ) : null}

      {tab === "kapal" ? (
        <Card>
          <CardHeader
            title="Laut & aktivitas kapal malam"
            description="Bandingkan pola musiman variabel laut dengan jumlah deteksi kapal VIIRS per WPP (2012–2025)."
            info="Deteksi kapal dari menu VIIRS (QF_Detect = 1, di dalam WPP). Pola musiman = rata-rata per bulan kalender."
          />
          <LinkSection variables={vars} seasonal={oceanSeasonal} link={oceanLink} areas={areas} />
        </Card>
      ) : null}

      {tab === "belajar" ? (
        <Card>
          <CardHeader title="Belajar oseanografi" description="Konsep dasar laut Indonesia, langsung dihubungkan dengan data di halaman ini." />
          <LearnSection variables={vars} seasonal={oceanSeasonal} trends={oceanTrends} link={oceanLink} wppNames={WPP_NAMES} />
        </Card>
      ) : null}

      <PageSources guideHref="/dokumentasi/oseanografi">
        {vars.length} variabel dari Copernicus Marine Service (model reanalisis dan observasi satelit), diringkas offline. Generated using E.U.
        Copernicus Marine Service Information. Ringkasan dibuat {oceanMeta.generatedAt.slice(0, 10)}.
      </PageSources>
    </>
  );
}

function avg(vals: Array<number | null>): number | null {
  const f = vals.filter((v): v is number => v !== null);
  return f.length ? f.reduce((a, b) => a + b, 0) / f.length : null;
}
