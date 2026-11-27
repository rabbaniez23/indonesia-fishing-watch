import { describe, expect, it } from "vitest";
import { viirsSummary } from "./summary";
import type { TrendStat, ViirsStats } from "./types";

const trend = (direction: TrendStat["direction"], significant: boolean, senSlope: number | null = 10): TrendStat => ({
  values: [],
  loess: [],
  mean: null,
  sd: null,
  cv: null,
  cvClass: "stable",
  S: 0,
  z: null,
  tau: null,
  p: null,
  senSlope,
  direction,
  significant,
});

const metrics = (mape: number | null) => ({ rmse: null, mape, mae: null });

function stats(overrides: Partial<ViirsStats> = {}): ViirsStats {
  return {
    params: {
      trendYears: [2012, 2024],
      alpha: 0.05,
      loessFrac: 0.5,
      cvClasses: { stable: "", moderate: "", high: "" },
      seasonalRange: ["2012-01", "2024-12"],
      stl: { period: 12, robust: true },
      forecast: { train: ["", ""], test: ["", ""], horizonEnd: "", sarimaGrid: "", etsGrid: "", dm: "" },
    },
    trend: { total: trend("up", true, 123.4), "711": trend("up", true), "712": trend("down", true), "713": trend("none", false) },
    seasonal: { total: { seasonalIndex: [], monthlyMean: [], peakMonth: 3, lowMonth: 12, amplitude: null } },
    forecast: {
      "712": {
        months: [],
        actual: [],
        trainEnd: "",
        test: { months: [], sarima: [], ets: [] },
        future: { months: [], sarima: [], ets: [] },
        models: { sarima: { order: [], seasonalOrder: [], aic: null }, ets: { error: "", trend: null, damped: false, seasonal: "", aic: null } },
        metrics: { sarima: metrics(15.2), ets: metrics(12.04) },
        dm: { mape: { dm: null, p: 0.3, significant: false }, rmse: { dm: null, p: null, significant: false } },
      },
    },
    ...overrides,
  };
}

describe("viirsSummary", () => {
  it("menurunkan kalimat tren, musim, dan prediksi dari angka", () => {
    const s = viirsSummary(stats(), ["711", "712", "713"]);
    expect(s.trend).toBe("Secara keseluruhan, deteksi kapal malam naik secara jelas selama 2012–2024, sekitar 123 deteksi per tahun.");
    expect(s.trendByWpp).toBe("Naik jelas di WPP 711. Turun jelas di WPP 712. 1 WPP lainnya tidak menunjukkan arah yang jelas.");
    expect(s.season).toBe("Dalam setahun, deteksi paling banyak sekitar bulan Maret dan paling sedikit sekitar bulan Desember.");
    expect(s.forecast[0]).toBe(
      "WPP 712: prediksi ETS lebih dekat ke data sebenarnya daripada SARIMA (meleset rata-rata 12,0% vs 15,2%), tetapi selisihnya tidak signifikan secara statistik.",
    );
  });

  it("tren tidak signifikan tidak diklaim naik/turun", () => {
    const s = viirsSummary(stats({ trend: { total: trend("up", false), "711": trend("none", false) } }), ["711"]);
    expect(s.trend).toContain("tidak menunjukkan arah naik atau turun yang jelas");
    expect(s.trendByWpp).toBe("Tidak ada WPP yang menunjukkan arah yang jelas.");
  });
});
