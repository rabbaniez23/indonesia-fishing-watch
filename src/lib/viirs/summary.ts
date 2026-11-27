import { MONTH_LONG } from "./format";
import type { ViirsStats } from "./types";

/**
 * Kesimpulan bahasa sehari-hari dari hasil uji VIIRS (DESIGN.md §13.1: kesimpulan di atas, uji di "Untuk peneliti").
 * Semua kalimat diturunkan dari angka; tidak ada klaim yang ditulis tangan, jadi ikut berubah bila data diperbarui.
 */
export type ViirsSummary = { trend: string; trendByWpp: string; season: string; forecast: string[] };

const list = (codes: string[]) => {
  const names = codes.map((c) => `WPP ${c}`);
  return names.length <= 1 ? names.join("") : `${names.slice(0, -1).join(", ")} dan ${names[names.length - 1]}`;
};

const num = (v: number, digits = 0) => v.toLocaleString("id-ID", { maximumFractionDigits: digits, minimumFractionDigits: digits });

export function viirsSummary(stats: ViirsStats, order: string[]): ViirsSummary {
  const [y0, y1] = stats.params.trendYears;
  const total = stats.trend.total;
  const trend =
    total && total.significant && total.direction !== "none" && total.senSlope !== null
      ? `Secara keseluruhan, deteksi kapal malam ${total.direction === "up" ? "naik" : "turun"} secara jelas selama ${y0}–${y1}, sekitar ${num(Math.abs(total.senSlope))} deteksi per tahun.`
      : `Secara keseluruhan, jumlah deteksi ${y0}–${y1} tidak menunjukkan arah naik atau turun yang jelas.`;

  const up = order.filter((c) => stats.trend[c]?.significant && stats.trend[c].direction === "up");
  const down = order.filter((c) => stats.trend[c]?.significant && stats.trend[c].direction === "down");
  const rest = order.length - up.length - down.length;
  const parts = [up.length ? `Naik jelas di ${list(up)}.` : null, down.length ? `Turun jelas di ${list(down)}.` : null];
  if (rest > 0) parts.push(up.length || down.length ? `${rest} WPP lainnya tidak menunjukkan arah yang jelas.` : `Tidak ada WPP yang menunjukkan arah yang jelas.`);
  const trendByWpp = parts.filter(Boolean).join(" ");

  const s = stats.seasonal.total;
  const season = s
    ? `Dalam setahun, deteksi paling banyak sekitar bulan ${MONTH_LONG[s.peakMonth - 1]} dan paling sedikit sekitar bulan ${MONTH_LONG[s.lowMonth - 1]}.`
    : "Pola musiman belum tersedia.";

  const forecast = Object.entries(stats.forecast).map(([code, f]) => {
    const a = f.metrics.sarima.mape;
    const b = f.metrics.ets.mape;
    if (a === null || b === null) return `WPP ${code}: akurasi prediksi belum bisa dibandingkan.`;
    const [better, worse, bv, wv] = a <= b ? ["SARIMA", "ETS", a, b] : ["ETS", "SARIMA", b, a];
    const sig = f.dm.mape.significant ? "dan selisihnya signifikan secara statistik" : "tetapi selisihnya tidak signifikan secara statistik";
    return `WPP ${code}: prediksi ${better} lebih dekat ke data sebenarnya daripada ${worse} (meleset rata-rata ${num(bv, 1)}% vs ${num(wv, 1)}%), ${sig}.`;
  });

  return { trend, trendByWpp, season, forecast };
}
