# LAMPIRAN KUTIPAN KODE PROGRAM (SOURCE CODE)
## PERMOHONAN PENCATATAN HAK CIPTA PROGRAM KOMPUTER
**DIREKTORAT JENDERAL KEKAYAAN INTELEKTUAL (DJKI) KEMENKUMHAM RI**

- **Judul Ciptaan**: Indonesia Fishing Watch (IFW): Platform Pemantauan, Analisis Spasial, dan Deteksi Aktivitas Kapal Perikanan Berbasis Data Geospasial WPP-RI
- **Pemegang Hak Cipta**: Universitas Pendidikan Indonesia (UPI)
- **Kategori**: Program Komputer

---

> Dokumen ini memuat representasi kode sumber (*source code*) utama dari sistem, mencakup modul konfigurasi, otorisasi & keamanan, pemrosesan antrean kerja latar belakang (*background worker*), skema data maritim, serta visualisasi geospasial WPP-RI.



## Konfigurasi Proyek & Dependensi (`package.json`)

```json
{
  "name": "indonesia-fishing-watch",
  "version": "0.1.0",
  "private": true,
  "scripts": {
    "dev": "next dev",
    "build": "next build",
    "start": "next start",
    "lint": "eslint",
    "test": "vitest run",
    "seed:admin": "tsx scripts/seed-admin.ts",
    "invite": "tsx scripts/create-invite.ts",
    "contract-check": "tsx scripts/contract-check.ts",
    "regions:import": "tsx scripts/import-region.ts",
    "worker": "tsx scripts/worker.ts",
    "predev": "node scripts/copy-maplibre-worker.mjs",
    "prebuild": "node scripts/copy-maplibre-worker.mjs",
    "regions:import-wpp": "tsx scripts/import-wpp.ts"
  },
  "dependencies": {
    "lucide-react": "^1.56.0",
    "maplibre-gl": "^6.14.0",
    "next": "16.4.0",
    "react": "19.3.0",
    "react-dom": "19.3.0",
    "sanitize-html": "2.18.1",
    "server-only": "^0.0.1",
    "zod": "^4.6.7"
  },
  "devDependencies": {
    "@tailwindcss/turbopack": "^4",
    "@types/node": "^24.19.2",
    "@types/react": "^19",
    "@types/react-dom": "^19",
    "@types/sanitize-html": "2.16.2",
    "eslint": "^9",
    "eslint-config-next": "16.4.0",
    "tailwindcss": "^4",
    "tsx": "^4.23.15",
    "typescript": "^5",
    "vitest": "^5.0.4"
  }
}
```

---

## Security & Proxy Gatekeeper (`src/proxy.ts`)

```typescript
import { NextResponse, type NextRequest } from "next/server";

/**
 * Pemeriksaan optimistis: halaman aplikasi tanpa cookie sesi diarahkan ke /login.
 * Ini BUKAN otorisasi — sesi & peran tetap diverifikasi di server pada layout,
 * halaman, Server Action, dan Route Handler (dokumentasi Next.js: Proxy).
 */
const SESSION_COOKIE = "ifw_session";
const PUBLIC_PREFIXES = ["/login", "/invite"];

/** Landing page publik di "/" hanya tampil bila LANDING_PAGE=on di .env.local server; bawaan: nonaktif. */
function landingEnabled(): boolean {
  return process.env.LANDING_PAGE === "on";
}

export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  // Landing nonaktif: "/" langsung ke halaman login (atau Ringkasan bila sudah masuk).
  if (pathname === "/" && !landingEnabled()) {
    return NextResponse.redirect(new URL(request.cookies.has(SESSION_COOKIE) ? "/overview" : "/login", request.url));
  }
  if (pathname === "/" || PUBLIC_PREFIXES.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`))) {
    return NextResponse.next();
  }
  if (!request.cookies.has(SESSION_COOKIE)) {
    const url = new URL("/login", request.url);
    if (pathname !== "/") url.searchParams.set("next", `${pathname}${search}`);
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = {
  // API menangani autentikasinya sendiri (JSON 401/403), aset statis dilewati.
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico|.*\\.(?:png|jpg|jpeg|svg|ico|webp|woff2?)$).*)"],
};
```

---

## Matriks Otorisasi & Peran Pengguna (RBAC) (`src/lib/auth/roles.ts`)

```typescript
/**
 * Dua peran: Pengguna ⊂ Admin.
 * - Pengguna: membaca semua menu, membuat Temuan, mengunduh & membuat Laporan.
 * - Admin: semua hak Pengguna + CMS (dataset, lapisan peta, artikel, catatan analisis, log) + kelola akun & sistem.
 * Viewer & Analyst lama dipetakan ke 'user' oleh migrasi 12.
 */
export const ROLES = ["user", "admin"] as const;
export type Role = (typeof ROLES)[number];

export const ROLE_LABELS: Record<Role, string> = {
  user: "Pengguna",
  admin: "Admin",
};

const RANK: Record<Role, number> = { user: 0, admin: 1 };

export function isRole(value: unknown): value is Role {
  return typeof value === "string" && (ROLES as readonly string[]).includes(value);
}

/** true jika `role` setidaknya setara `minimum`. */
export function hasRole(role: Role, minimum: Role): boolean {
  return RANK[role] >= RANK[minimum];
}

/** Aksi yang memerlukan peran tertentu; satu sumber kebenaran untuk UI dan server. */
export const PERMISSIONS = {
  "data:read": "user",
  "report:download": "user",
  "finding:create": "user",
  "finding:note": "user",
  "finding:update": "user",
  "report:create": "user",
  "cms:manage": "admin",
  "user:manage": "admin",
  "dataset:manage": "admin",
} as const satisfies Record<string, Role>;

export type Permission = keyof typeof PERMISSIONS;

export function can(role: Role, permission: Permission): boolean {
  return hasRole(role, PERMISSIONS[permission]);
}
```

---

## Proteksi Endpoint & Validasi Sesi (`src/lib/api/guard.ts`)

```typescript
import "server-only";
import { NextResponse, type NextRequest } from "next/server";
import { can, type Permission } from "@/lib/auth/roles";
import { validateSession, type SafeUser } from "@/lib/auth/service";
import { SESSION_COOKIE } from "@/lib/auth/session";
import { publicHost } from "./public-url";

/** Kode error internal (PRD §12); body upstream mentah tidak pernah diteruskan. */
export type ApiErrorCode =
  | "UNAUTHENTICATED"
  | "FORBIDDEN"
  | "BAD_ORIGIN"
  | "INVALID_INPUT"
  | "CONFLICT"
  | "NOT_FOUND"
  | "SOURCE_UNAVAILABLE"
  | "UNSUPPORTED_CAPABILITY"
  | "RATE_LIMITED"
  | "INVALID_RANGE"
  | "PARTIAL_RESULT";

export function apiError(status: number, code: ApiErrorCode, message: string, retryable = false) {
  return NextResponse.json({ ok: false, error: { code, message, retryable } }, { status });
}

/**
 * Mutation hanya diterima dari origin yang sama (perlindungan CSRF, PRD §15).
 * Browser selalu mengirim header Origin pada POST/PATCH/DELETE; tanpa Origin ditolak.
 */
export function isSameOrigin(request: NextRequest): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return false;
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  try {
    const originHost = new URL(origin).host;
    return originHost === host || originHost === publicHost();
  } catch {
    return false;
  }
}

type GuardResult = { ok: true; user: SafeUser } | { ok: false; response: NextResponse };

/** Periksa sesi, izin, dan origin di setiap Route Handler terlindungi. */
export function authorize(request: NextRequest, permission: Permission): GuardResult {
  const method = request.method.toUpperCase();
  const isMutation = !["GET", "HEAD", "OPTIONS"].includes(method);
  if (isMutation && !isSameOrigin(request)) {
    return { ok: false, response: apiError(403, "BAD_ORIGIN", "Permintaan ditolak: origin tidak sesuai.") };
  }
  const user = validateSession(request.cookies.get(SESSION_COOKIE)?.value);
  if (!user) return { ok: false, response: apiError(401, "UNAUTHENTICATED", "Sesi tidak ditemukan atau kedaluwarsa.") };
  if (!can(user.role, permission)) {
    return { ok: false, response: apiError(403, "FORBIDDEN", "Peran Anda tidak memiliki izin untuk tindakan ini.") };
  }
  return { ok: true, user };
}
```

---

## Skema Kontrak Data Maritim (`src/lib/gfw/schemas.ts`)

```typescript
import { z } from "zod";

/**
 * Schema respons GFW berdasarkan fixture nyata (fixtures/gfw/*, diambil 13 Okt 2026).
 * Prinsip: field yang tidak selalu ada → optional/nullable; nilai yang kadang string → dikonversi;
 * field tak dikenal dibuang. Normalizer tidak pernah mengisi nilai tebakan.
 */

const nullableString = z
  .union([z.string(), z.null()])
  .optional()
  .transform((v) => (v === undefined || v === null || v === "" ? null : v));

/** Angka yang kadang dikirim sebagai string (mis. distanceFromShoreKm: "2"). */
const looseNumber = z
  .union([z.number(), z.string(), z.null()])
  .optional()
  .transform((v) => {
    if (v === undefined || v === null || v === "") return null;
    const n = typeof v === "number" ? v : Number(v);
    return Number.isFinite(n) ? n : null;
  });

const stringArray = z
  .array(z.union([z.string(), z.number()]))
  .optional()
  .transform((v) => (v ?? []).map(String));

// ---------------------------------------------------------------------------
// Regions (context layers)
// ---------------------------------------------------------------------------

export const eezRegionSchema = z.object({
  id: z.number(),
  label: z.string(),
  iso3: nullableString,
  territory1: nullableString,
});
export const eezRegionListSchema = z.array(eezRegionSchema);
export type EezRegion = z.infer<typeof eezRegionSchema>;

// ---------------------------------------------------------------------------
// Events
// ---------------------------------------------------------------------------

const eventVesselSchema = z.object({
  id: z.string(),
  name: nullableString,
  ssvid: nullableString,
  flag: nullableString,
  type: nullableString,
});

const anchorageSchema = z.object({
  anchorageId: nullableString,
  /** ID pelabuhan GFW, mis. "idn-tarakan" — bukan kode resmi nasional. */
  id: nullableString,
  name: nullableString,
  flag: nullableString,
  topDestination: nullableString,
  atDock: z.boolean().nullable().optional().transform((v) => v ?? null),
  distanceFromShoreKm: looseNumber,
  lat: looseNumber,
  lon: looseNumber,
});

const rawEventSchema = z.object({
  id: z.string(),
  type: z.string(),
  start: z.string(),
  end: z.string(),
  position: z.object({ lat: looseNumber, lon: looseNumber }).nullable().optional(),
  regions: z.object({ eez: stringArray }).partial().nullable().optional(),
  distances: z
    .object({
      startDistanceFromShoreKm: looseNumber,
      endDistanceFromShoreKm: looseNumber,
      startDistanceFromPortKm: looseNumber,
      endDistanceFromPortKm: looseNumber,
    })
    .partial()
    .nullable()
    .optional(),
  vessel: eventVesselSchema,
  fishing: z
    .object({ totalDistanceKm: looseNumber, averageSpeedKnots: looseNumber })
    .partial()
    .nullable()
    .optional(),
  port_visit: z
    .object({
      visitId: nullableString,
      confidence: z.union([z.string(), z.number()]).nullable().optional(),
      durationHrs: looseNumber,
      startAnchorage: anchorageSchema.nullable().optional(),
      intermediateAnchorage: anchorageSchema.nullable().optional(),
      endAnchorage: anchorageSchema.nullable().optional(),
    })
    .nullable()
    .optional(),
  encounter: z
    .object({
      vessel: eventVesselSchema.nullable().optional(),
      medianDistanceKilometers: looseNumber,
      medianSpeedKnots: looseNumber,
      type: nullableString,
    })
    .nullable()
    .optional(),
  loitering: z
    .object({
      totalTimeHours: looseNumber,
      totalDistanceKm: looseNumber,
      averageSpeedKnots: looseNumber,
      averageDistanceFromShoreKm: looseNumber,
    })
    .partial()
    .nullable()
    .optional(),
});

export const eventsPageSchema = z.object({
  entries: z.array(z.unknown()),
  total: z.number().nullable().optional(),
  limit: z.number().nullable().optional(),
  offset: z.number().nullable().optional(),
  nextOffset: z.number().nullable().optional(),
  metadata: z
    .object({
      datasets: z.array(z.string()).optional(),
      dateRange: z.object({ from: z.string(), to: z.string() }).partial().optional(),
    })
    .partial()
    .passthrough()
    .optional(),
});

export type Anchorage = z.infer<typeof anchorageSchema>;
export type EventVessel = z.infer<typeof eventVesselSchema>;

export type NormalizedEvent = {
  id: string;
  /** Jenis dari provider: fishing | port_visit | encounter | loitering | lainnya (dipertahankan apa adanya). */
  type: string;
  start: string;
  end: string;
  /** Dihitung dari interval start–end; null bila interval tidak sah. */
  durationHours: number | null;
  /** Lokasi representatif kejadian, bukan posisi presisi kapal. */
  position: { lat: number; lon: number } | null;
  eezIds: string[];
  vessel: EventVessel;
  fishing: { totalDistanceKm: number | null; averageSpeedKnots: number | null } | null;
  portVisit: {
    visitId: string | null;
    confidence: string | null;
    providerDurationHours: number | null;
    startAnchorage: Anchorage | null;
    endAnchorage: Anchorage | null;
  } | null;
  encounter: {
    otherVessel: EventVessel | null;
    medianDistanceKm: number | null;
    medianSpeedKnots: number | null;
    encounterType: string | null;
  } | null;
  loitering: {
    totalTimeHours: number | null;
    totalDistanceKm: number | null;
    averageSpeedKnots: number | null;
    averageDistanceFromShoreKm: number | null;
  } | null;
};

export function intervalHours(start: string, end: string): number | null {
  const a = Date.parse(start);
  const b = Date.parse(end);
  if (!Number.isFinite(a) || !Number.isFinite(b) || b < a) return null;
  return (b - a) / 3_600_000;
}

export type EventParseResult = { events: NormalizedEvent[]; rejected: number };

/** Normalisasi entri events; entri yang tidak sesuai kontrak dihitung, bukan diam-diam dibuang. */
export function normalizeEvents(entries: unknown[]): EventParseResult {
  const events: NormalizedEvent[] = [];
  let rejected = 0;
  for (const entry of entries) {
    const parsed = rawEventSchema.safeParse(entry);
    if (!parsed.success) {
      rejected += 1;
      continue;
    }
    const e = parsed.data;
    const lat = e.position?.lat ?? null;
    const lon = e.position?.lon ?? null;
    events.push({
      id: e.id,
      type: e.type,
      start: e.start,
      end: e.end,
      durationHours: intervalHours(e.start, e.end),
      position: lat !== null && lon !== null ? { lat, lon } : null,
      eezIds: e.regions?.eez ?? [],
      vessel: e.vessel,
      fishing: e.fishing
        ? { totalDistanceKm: e.fishing.totalDistanceKm ?? null, averageSpeedKnots: e.fishing.averageSpeedKnots ?? null }
        : null,
      portVisit: e.port_visit
        ? {
            visitId: e.port_visit.visitId,
            confidence: e.port_visit.confidence === undefined || e.port_visit.confidence === null ? null : String(e.port_visit.confidence),
            providerDurationHours: e.port_visit.durationHrs,
            startAnchorage: e.port_visit.startAnchorage ?? null,
            endAnchorage: e.port_visit.endAnchorage ?? null,
          }
        : null,
      encounter: e.encounter
        ? {
            otherVessel: e.encounter.vessel ?? null,
            medianDistanceKm: e.encounter.medianDistanceKilometers,
            medianSpeedKnots: e.encounter.medianSpeedKnots,
            encounterType: e.encounter.type,
          }
        : null,
      loitering: e.loitering
        ? {
            totalTimeHours: e.loitering.totalTimeHours ?? null,
            totalDistanceKm: e.loitering.totalDistanceKm ?? null,
            averageSpeedKnots: e.loitering.averageSpeedKnots ?? null,
            averageDistanceFromShoreKm: e.loitering.averageDistanceFromShoreKm ?? null,
          }
        : null,
    });
  }
  return { events, rejected };
}

// ---------------------------------------------------------------------------
// Vessels
// ---------------------------------------------------------------------------

const selfReportedSchema = z.object({
  id: z.string(),
  ssvid: nullableString,
  shipname: nullableString,
  flag: nullableString,
  callsign: nullableString,
  imo: nullableString,
  sourceCode: z.array(z.string()).optional().transform((v) => v ?? []),
  transmissionDateFrom: nullableString,
  transmissionDateTo: nullableString,
});

const typedPeriodSchema = z.object({
  name: z.string(),
  source: nullableString,
  yearFrom: z.number().nullable().optional().transform((v) => v ?? null),
  yearTo: z.number().nullable().optional().transform((v) => v ?? null),
});

const combinedSourcesSchema = z.object({
  vesselId: z.string(),
  geartypes: z.array(typedPeriodSchema).optional().transform((v) => v ?? []),
  shiptypes: z.array(typedPeriodSchema).optional().transform((v) => v ?? []),
});

/**
 * Registry: kedua fixture kapal sampel kosong (registryInfoTotalRecords = 0), jadi field ini
 * mengikuti daftar di dokumentasi dan BELUM teruji dengan data nyata. Semua nullable.
 */
const registryInfoSchema = z.object({
  id: nullableString,
  ssvid: nullableString,
  shipname: nullableString,
  flag: nullableString,
  callsign: nullableString,
  imo: nullableString,
  lengthM: looseNumber,
  tonnageGt: looseNumber,
  transmissionDateFrom: nullableString,
  transmissionDateTo: nullableString,
});

const ownerSchema = z.object({
  name: nullableString,
  flag: nullableString,
  ssvid: nullableString,
  dateFrom: nullableString,
  dateTo: nullableString,
});

const array = <T extends z.ZodTypeAny>(schema: T) =>
  z
    .array(z.unknown())
    .optional()
    .transform((items) =>
      (items ?? []).flatMap((item) => {
        const r = schema.safeParse(item);
        return r.success ? [r.data as z.output<T>] : [];
      }),
    );

export const vesselIdentitySchema = z.object({
  dataset: nullableString,
  registryInfoTotalRecords: z.number().nullable().optional().transform((v) => v ?? null),
  registryInfo: array(registryInfoSchema),
  registryOwners: array(ownerSchema),
  combinedSourcesInfo: array(combinedSourcesSchema),
  selfReportedInfo: array(selfReportedSchema),
});
export type VesselIdentity = z.infer<typeof vesselIdentitySchema>;
export type SelfReportedIdentity = z.infer<typeof selfReportedSchema>;

export const vesselSearchSchema = z.object({
  entries: z.array(z.unknown()),
  total: z.number().nullable().optional(),
  limit: z.number().nullable().optional(),
  /** Token halaman berikut; null pada halaman terakhir (fixture: since=null). */
  since: z.string().nullable().optional(),
});

// ---------------------------------------------------------------------------
// 4Wings report (format=JSON)
// Bentuk nyata: { entries: [ { "<dataset:versi>": [ {date, flag, lat, lon, hours|detections, vesselIDs} ] } ] }
// ---------------------------------------------------------------------------

const reportRowSchema = z.object({
  /** Hari (DAILY), bulan, atau "start,end" (ENTIRE). */
  date: z.string(),
  flag: nullableString,
  /** Ada hanya bila spatial-aggregation=false (titik sel grid 0,1° pada resolusi LOW). */
  lat: looseNumber,
  lon: looseNumber,
  hours: looseNumber,
  detections: looseNumber,
  /** Jumlah ID kapal pada baris ini — BUKAN daftar ID; tidak dapat dijumlah menjadi jumlah unik. */
  vesselIDs: looseNumber,
  // Field berikut hanya muncul pada group-by=VESSEL_ID (fixture 12).
  vesselId: nullableString,
  shipName: nullableString,
  mmsi: nullableString,
  imo: nullableString,
  callsign: nullableString,
  geartype: nullableString,
  vesselType: nullableString,
  /** Jam aktivitas pertama/terakhir yang teramati dalam periode untuk kapal ini. */
  entryTimestamp: nullableString,
  exitTimestamp: nullableString,
});

export const reportSchema = z.object({
  entries: z.array(z.record(z.string(), z.array(z.unknown()))),
  metadata: z.record(z.string(), z.unknown()).optional(),
});

export type ReportMetric = "hours" | "detections";

export type ReportVessel = {
  vesselId: string;
  shipName: string | null;
  mmsi: string | null;
  imo: string | null;
  callsign: string | null;
  geartype: string | null;
  vesselType: string | null;
  entryTimestamp: string | null;
  exitTimestamp: string | null;
};

export type ReportRow = {
  date: string;
  /** null = bendera tidak diketahui; dipertahankan sebagai kelompok terpisah. */
  flag: string | null;
  lat: number | null;
  lon: number | null;
  value: number | null;
  vesselIdCount: number | null;
  vessel: ReportVessel | null;
};

export type NormalizedReport = {
  datasetResolved: string | null;
  rows: ReportRow[];
  rejected: number;
  providerMetadata: Record<string, unknown>;
};

export function normalizeReport(json: unknown, metric: ReportMetric): NormalizedReport {
  const parsed = reportSchema.parse(json);
  const rows: ReportRow[] = [];
  let rejected = 0;
  let datasetResolved: string | null = null;
  for (const entry of parsed.entries) {
    for (const [dataset, items] of Object.entries(entry)) {
      datasetResolved ??= dataset;
      for (const item of items) {
        const r = reportRowSchema.safeParse(item);
        if (!r.success) {
          rejected += 1;
          continue;
        }
        const d = r.data;
        rows.push({
          date: d.date,
          flag: d.flag,
          lat: d.lat,
          lon: d.lon,
          value: d[metric],
          vesselIdCount: d.vesselIDs,
          vessel: d.vesselId
            ? {
                vesselId: d.vesselId,
                shipName: d.shipName,
                mmsi: d.mmsi,
                imo: d.imo,
                callsign: d.callsign,
                geartype: d.geartype,
                vesselType: d.vesselType,
                entryTimestamp: d.entryTimestamp,
                exitTimestamp: d.exitTimestamp,
              }
            : null,
        });
      }
    }
  }
  return { datasetResolved, rows, rejected, providerMetadata: parsed.metadata ?? {} };
}
```

---

## Logika Pengelolaan Antrean Job Analitik (`src/lib/analysis/report-jobs.ts`)

```typescript
import { createHash } from "node:crypto";
import { z } from "zod";
import { getDb, newId, nowIso, transaction } from "@/lib/db";
import { cacheKey, TTL } from "@/lib/gfw/cache";
import { DATASETS } from "@/lib/gfw/capabilities";
import {
  reportIdentity,
  fetchLastReport,
  normalizeReportResponse,
  REPORT_DATASETS,
  runRegionReport,
  type RegionReportParams,
  type RegionReportResult,
} from "@/lib/gfw/adapters";
import { GfwError } from "@/lib/gfw/http";
import {
  completeJob,
  enqueueJob,
  getJob,
  markUpstreamStarted,
  renewLease,
  retryOrFailJob,
  type Job,
} from "@/lib/jobs/queue";
import { acquireLock, getLock, releaseLock, renewLock, setLockMeta } from "@/lib/jobs/locks";
import { getRegion, regionArea } from "@/lib/regions";
import { aggregateCells, aggregateDaily, aggregateVessels, type ReportKind, type ReportPayload } from "./aggregate";

/**
 * Job "gfw_report": satu report 4Wings untuk (dataset, jenis agregasi, wilayah, periode).
 * Hasil disimpan immutable di report_results + provenance di source_fetches, lalu dipakai ulang selama fresh.
 */

export const REPORT_JOB_TYPE = "gfw_report";
/** Satu report GFW per akun pada satu waktu (dokumentasi report: 429 bila bersamaan). */
export const GFW_REPORT_LOCK = "gfw-report";
/** last-report hanya menyimpan hasil 30 menit; beri margin. */
const LAST_REPORT_WINDOW_MS = 25 * 60_000;
/** Batas rentang interaktif awal (PRD §6.2). */
export const MAX_RANGE_DAYS = 90;

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export const reportJobParamsSchema = z
  .object({
    dataset: z.enum(["fishingEffort", "presence", "sar"]),
    kind: z.enum(["daily", "cells", "vessels"]),
    regionId: z.string().min(1).max(64),
    start: z.string().regex(DATE_RE),
    end: z.string().regex(DATE_RE),
  })
  .refine((p) => Date.parse(`${p.end}T00:00:00Z`) > Date.parse(`${p.start}T00:00:00Z`), {
    message: "Tanggal akhir harus setelah tanggal mulai.",
  })
  .refine(
    (p) => (Date.parse(`${p.end}T00:00:00Z`) - Date.parse(`${p.start}T00:00:00Z`)) / 86_400_000 <= MAX_RANGE_DAYS,
    { message: `Rentang maksimal ${MAX_RANGE_DAYS} hari.` },
  );
export type ReportJobParams = z.infer<typeof reportJobParamsSchema>;

const KIND_SETTINGS: Record<ReportKind, Pick<RegionReportParams, "temporalResolution" | "spatialAggregation" | "groupBy">> = {
  daily: { temporalResolution: "DAILY", spatialAggregation: true, groupBy: "FLAG" },
  cells: { temporalResolution: "ENTIRE", spatialAggregation: false, groupBy: "FLAG" },
  vessels: { temporalResolution: "ENTIRE", spatialAggregation: true, groupBy: "VESSEL_ID" },
};

export class ReportJobError extends Error {
  constructor(
    public readonly code: string,
    message: string,
  ) {
    super(message);
  }
}

function resolveRegion(regionId: string) {
  const region = getRegion(regionId);
  if (!region || !region.analyzable) throw new ReportJobError("INVALID_REGION", "Wilayah tidak tervalidasi.");
  return region;
}

/**
 * Versi bentuk payload per jenis. Naikkan bila agregasi menambah isi, agar hasil lama tidak dianggap lengkap.
 * vessels v2 (14 Okt 2026): rincian armada (alat tangkap, jenis kapal, bendera, sebaran per kapal).
 */
const PAYLOAD_VERSION: Partial<Record<ReportKind, number>> = { vessels: 2 };

export function reportDedupKey(params: ReportJobParams, geometryHash: string): string {
  const alias = DATASETS[REPORT_DATASETS[params.dataset].key].alias;
  const version = PAYLOAD_VERSION[params.kind];
  return cacheKey("report", alias, { ...params, geometryHash, ...(version ? { payloadVersion: version } : {}) });
}

function reportParams(params: ReportJobParams, region: NonNullable<ReturnType<typeof getRegion>>): Omit<RegionReportParams, "signal"> {
  const area = regionArea(region);
  if (!area) throw new ReportJobError("INVALID_REGION", "Geometri wilayah tidak tersedia.");
  return { dataset: params.dataset, area, start: params.start, end: params.end, ...KIND_SETTINGS[params.kind] };
}

function requestHash(query: Array<[string, string | number]>): string {
  return createHash("sha256").update(JSON.stringify(query)).digest("hex");
}

// ---------------------------------------------------------------------------
// Hasil tersimpan
// ---------------------------------------------------------------------------

export type ReportResultMeta = {
  id: string;
  jobId: string;
  datasetKey: string;
  kind: ReportKind;
  regionId: string;
  geometryHash: string;
  start: string;
  end: string;
  createdAt: string;
  freshUntil: string;
  provenance: {
    provider: "GFW";
    datasetRequested: string;
    datasetResolved: string | null;
    fetchedAt: string;
    requestedStart: string;
    requestedEnd: string;
    latestObservationAt: string | null;
    providerAvailableThrough: string | null;
    completeness: "complete" | "partial" | "unknown";
    aggregation: string;
    spatialResolution: string | null;
    warnings: string[];
    rowCount: number;
    rejectedCount: number;
    recoveredViaLastReport: boolean;
  };
};

export type ReportResult = ReportResultMeta & { payload: ReportPayload };

type ResultRow = {
  id: string;
  job_id: string;
  dataset_key: string;
  kind: ReportKind;
  region_id: string;
  geometry_hash: string;
  start_date: string;
  end_date: string;
  created_at: string;
  fresh_until: string;
  payload_json?: string;
  dataset_requested: string;
  dataset_resolved: string | null;
  fetched_at: string;
  latest_observation_at: string | null;
  provider_available_through: string | null;
  completeness: "complete" | "partial" | "unknown";
  aggregation: string;
  spatial_resolution: string | null;
  warnings_json: string;
  row_count: number;
  rejected_count: number;
  recovered_via_last_report: number;
};

const RESULT_SELECT = `
  SELECT r.id, r.job_id, r.dataset_key, r.kind, r.region_id, r.geometry_hash, r.start_date, r.end_date, r.created_at,
         r.fresh_until, %PAYLOAD% s.dataset_requested, s.dataset_resolved, s.fetched_at, s.latest_observation_at,
         s.provider_available_through, s.completeness, s.aggregation, s.spatial_resolution, s.warnings_json,
         s.row_count, s.rejected_count, s.recovered_via_last_report
  FROM report_results r JOIN source_fetches s ON s.id = r.source_fetch_id`;

function toMeta(row: ResultRow): ReportResultMeta {
  return {
    id: row.id,
    jobId: row.job_id,
    datasetKey: row.dataset_key,
    kind: row.kind,
    regionId: row.region_id,
    geometryHash: row.geometry_hash,
    start: row.start_date,
    end: row.end_date,
    createdAt: row.created_at,
    freshUntil: row.fresh_until,
    provenance: {
      provider: "GFW",
      datasetRequested: row.dataset_requested,
      datasetResolved: row.dataset_resolved,
      fetchedAt: row.fetched_at,
      requestedStart: row.start_date,
      requestedEnd: row.end_date,
      latestObservationAt: row.latest_observation_at,
      providerAvailableThrough: row.provider_available_through,
      completeness: row.completeness,
      aggregation: row.aggregation,
      spatialResolution: row.spatial_resolution,
      warnings: JSON.parse(row.warnings_json),
      rowCount: row.row_count,
      rejectedCount: row.rejected_count,
      recoveredViaLastReport: row.recovered_via_last_report === 1,
    },
  };
}

export function getReportResult(id: string, withPayload = true): ReportResult | ReportResultMeta | null {
  const sql = RESULT_SELECT.replace("%PAYLOAD%", withPayload ? "r.payload_json," : "") + " WHERE r.id = ?";
  const row = getDb().prepare(sql).get(id) as ResultRow | undefined;
  if (!row) return null;
  const meta = toMeta(row);
  return withPayload ? { ...meta, payload: JSON.parse(row.payload_json!) } : meta;
}

export function findFreshResult(dedupKey: string, now: Date = new Date()): ReportResultMeta | null {
  const sql = RESULT_SELECT.replace("%PAYLOAD%", "") + " WHERE r.dedup_key = ? AND r.fresh_until > ? ORDER BY r.created_at DESC LIMIT 1";
  const row = getDb().prepare(sql).get(dedupKey, nowIso(now)) as ResultRow | undefined;
  return row ? toMeta(row) : null;
}

/** Hasil terbaru walau sudah tidak fresh — boleh ditampilkan sebagai "stale" dengan label (FR-12). */
export function findLatestResult(dedupKey: string): ReportResultMeta | null {
  const sql = RESULT_SELECT.replace("%PAYLOAD%", "") + " WHERE r.dedup_key = ? ORDER BY r.created_at DESC LIMIT 1";
  const row = getDb().prepare(sql).get(dedupKey) as ResultRow | undefined;
  return row ? toMeta(row) : null;
}

// ---------------------------------------------------------------------------
// Permintaan dari web (tidak pernah memanggil GFW langsung; hanya antre)
// ---------------------------------------------------------------------------

export type ReportRequestOutcome =
  | { status: "fresh"; result: ReportResultMeta }
  | { status: "queued" | "running" | "failed"; job: Job; created: boolean; stale: ReportResultMeta | null };

export function requestReport(input: unknown, ownerId: string | null): ReportRequestOutcome {
  const params = reportJobParamsSchema.parse(input);
  const region = resolveRegion(params.regionId);
  const dedupKey = reportDedupKey(params, region.geometryHash);
  const fresh = findFreshResult(dedupKey);
  if (fresh) return { status: "fresh", result: fresh };
  const { job, created } = enqueueJob({ type: REPORT_JOB_TYPE, dedupKey, params, ownerId });
  return { status: job.state as "queued" | "running", job, created, stale: findLatestResult(dedupKey) };
}

// ---------------------------------------------------------------------------
// Pemrosesan oleh worker
// ---------------------------------------------------------------------------

export type WorkerContext = {
  workerId: string;
  leaseMs: number;
  log: (message: string) => void;
  /** Interval polling last-report (ms). */
  lastReportPollMs?: number;
  lastReportMaxPolls?: number;
};

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

function clearUpstream(jobId: string) {
  getDb().prepare("UPDATE jobs SET upstream_started_at = NULL, upstream_request_hash = NULL WHERE id = ?").run(jobId);
}

/** Tunggu last-report hingga selesai. Hanya dipanggil bila report terakhir akun dipastikan milik job ini. */
async function recoverViaLastReport(job: Job, ctx: WorkerContext, params: ReportJobParams): Promise<RegionReportResult> {
  const pollMs = ctx.lastReportPollMs ?? 15_000;
  const maxPolls = ctx.lastReportMaxPolls ?? 20;
  for (let i = 0; i < maxPolls; i++) {
    const state = await fetchLastReport();
    if (state.state === "finished") {
      const result = normalizeReportResponse(state.json, params.dataset, state.xDatasets);
      try {
        assertMatchesRequest(result, params);
      } catch (error) {
        // Bukan report milik job ini (mis. token dipakai di luar aplikasi): lupakan jejak, coba report baru.
        clearUpstream(job.id);
        throw new GfwError("UPSTREAM_ERROR", (error as Error).message, null, true);
      }
      ctx.log(`job ${job.id}: hasil dipulihkan lewat last-report (cocok dengan permintaan)`);
      return result;
    }
    if (state.state === "failed") throw new ReportJobError("UPSTREAM_REPORT_FAILED", `Report GFW gagal: ${state.detail ?? "-"}`);
    if (state.state === "not_found") {
      clearUpstream(job.id);
      throw new GfwError("UPSTREAM_ERROR", "Hasil report terakhir tidak tersedia lagi (last-report 404).", 404, true);
    }
    ctx.log(`job ${job.id}: report masih berjalan di GFW (poll ${i + 1}/${maxPolls})`);
    await sleep(pollMs);
  }
  throw new GfwError("REPORT_TIMEOUT", "Report GFW belum selesai setelah batas polling.", null, true);
}

/**
 * last-report tidak memuat penanda report. Hasil pulihan wajib cocok dengan permintaan:
 * dataset dasar sama, bentuk baris sesuai jenis agregasi, dan tanggal berada dalam periode.
 */
export function assertMatchesRequest(result: RegionReportResult, params: ReportJobParams): void {
  const expectedBase = DATASETS[REPORT_DATASETS[params.dataset].key].alias.split(":")[0];
  const resolvedBase = result.datasetResolved?.split(":")[0] ?? null;
  const mismatch = (why: string) => {
    throw new ReportJobError("LAST_REPORT_MISMATCH", `Hasil last-report tidak cocok dengan permintaan (${why}).`);
  };
  if (resolvedBase !== expectedBase) mismatch(`dataset ${resolvedBase ?? "-"}`);
  for (const row of result.rows) {
    if (params.kind === "cells" && (row.lat === null || row.lon === null)) mismatch("baris tanpa koordinat sel");
    if (params.kind !== "cells" && row.lat !== null) mismatch("baris berkoordinat pada report agregat");
    if (params.kind === "vessels" && !row.vessel) mismatch("baris tanpa vessel ID");
    if (params.kind === "daily") {
      if (row.date < params.start || row.date >= params.end) mismatch(`tanggal ${row.date} di luar periode`);
    } else if (row.date !== `${params.start},${params.end}`) {
      mismatch(`periode ${row.date}`);
    }
  }
}

function classifyError(error: unknown): { code: string; message: string; retryable: boolean; delayMs?: number } {
  if (error instanceof ReportJobError) return { code: error.code, message: error.message, retryable: false };
  if (error instanceof z.ZodError) {
    // Bentuk respons berbeda dari kontrak yang teruji: jangan di-retry, perlu contract check ulang.
    return { code: "CONTRACT_MISMATCH", message: "Respons GFW tidak sesuai kontrak yang teruji.", retryable: false };
  }
  if (error instanceof GfwError) {
    switch (error.code) {
      case "RATE_LIMITED":
        return { code: error.code, message: error.message, retryable: true, delayMs: 15 * 60_000 };
      case "REPORT_IN_PROGRESS":
        return { code: error.code, message: error.message, retryable: true, delayMs: 60_000 };
      case "TIMEOUT":
      case "NETWORK":
      case "UPSTREAM_ERROR":
      case "REPORT_TIMEOUT":
        return { code: error.code, message: error.message, retryable: error.retryable || error.code === "REPORT_TIMEOUT" };
      default:
        // UNAUTHENTICATED, FORBIDDEN, INVALID_REQUEST, NOT_CONFIGURED, BUDGET_EXCEEDED: tidak di-retry otomatis.
        return { code: error.code, message: error.message, retryable: false };
    }
  }
  return { code: "UNEXPECTED", message: error instanceof Error ? error.message : String(error), retryable: true };
}

export async function processReportJob(job: Job, ctx: WorkerContext): Promise<"succeeded" | "queued" | "failed"> {
  let params: ReportJobParams;
  let region: NonNullable<ReturnType<typeof getRegion>>;
  try {
    params = reportJobParamsSchema.parse(job.params);
    region = resolveRegion(params.regionId);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return retryOrFailJob(job.id, ctx.workerId, { code: "INVALID_PARAMS", message, retryable: false }) as "failed";
  }

  if (!acquireLock(GFW_REPORT_LOCK, ctx.workerId, ctx.leaseMs)) {
    ctx.log(`job ${job.id}: lock report GFW sedang dipakai; ditunda`);
    return retryOrFailJob(job.id, ctx.workerId, { code: "LOCK_BUSY", message: "Menunggu report lain selesai.", retryable: true, delayMs: 10_000 }, false) as "queued";
  }

  const heartbeat = setInterval(() => {
    renewLease(job.id, ctx.workerId, ctx.leaseMs);
    renewLock(GFW_REPORT_LOCK, ctx.workerId, ctx.leaseMs);
  }, Math.max(1_000, Math.floor(ctx.leaseMs / 3)));

  try {
    const rp = reportParams(params, region);
    const hash = requestHash(reportIdentity(rp));
    const lockMeta = getLock(GFW_REPORT_LOCK)?.meta as { jobId?: string; requestHash?: string; startedAt?: string } | null;
    const fresh = getJob(job.id)!;
    const canRecover =
      !!fresh.upstreamStartedAt &&
      fresh.upstreamRequestHash === hash &&
      lockMeta?.jobId === job.id &&
      lockMeta?.requestHash === hash &&
      Date.now() - Date.parse(fresh.upstreamStartedAt) < LAST_REPORT_WINDOW_MS;

    let result: RegionReportResult;
    let recovered = false;
    if (canRecover) {
      ctx.log(`job ${job.id}: melanjutkan report yang sudah dimulai (tanpa membuat report baru)`);
      result = await recoverViaLastReport(job, ctx, params);
      recovered = true;
    } else {
      setLockMeta(GFW_REPORT_LOCK, ctx.workerId, { jobId: job.id, requestHash: hash, startedAt: nowIso() });
      markUpstreamStarted(job.id, hash);
      ctx.log(`job ${job.id}: memulai report GFW ${params.dataset}/${params.kind} ${params.start}..${params.end}`);
      try {
        result = await runRegionReport(rp);
      } catch (error) {
        if (error instanceof GfwError && error.code === "REPORT_TIMEOUT") {
          ctx.log(`job ${job.id}: 524 dari gateway; memantau last-report`);
          result = await recoverViaLastReport(job, ctx, params);
          recovered = true;
        } else {
          throw error;
        }
      }
    }

    saveResult(job, params, region, result, recovered);
    return "succeeded";
  } catch (error) {
    const classified = classifyError(error);
    ctx.log(`job ${job.id}: gagal ${classified.code} — ${classified.message}`);
    return retryOrFailJob(job.id, ctx.workerId, classified) as "queued" | "failed";
  } finally {
    clearInterval(heartbeat);
    releaseLock(GFW_REPORT_LOCK, ctx.workerId);
  }
}

function saveResult(
  job: Job,
  params: ReportJobParams,
  region: NonNullable<ReturnType<typeof getRegion>>,
  result: RegionReportResult,
  recovered: boolean,
) {
  const metric = REPORT_DATASETS[params.dataset].metric;
  const payload: ReportPayload =
    params.kind === "daily"
      ? aggregateDaily(result.rows, metric, params.start, params.end)
      : params.kind === "cells"
        ? aggregateCells(result.rows, metric)
        : aggregateVessels(result.rows, metric);

  const warnings: string[] = [];
  if (Object.keys(result.providerMetadata).length === 0) {
    warnings.push("Provider tidak menyertakan metadata ketersediaan; kelengkapan belum diketahui.");
  }
  if (result.rejected > 0) warnings.push(`${result.rejected} baris tidak sesuai kontrak dan tidak dihitung.`);
  if (payload.kind === "daily" && payload.daysWithoutRows.length > 0) {
    warnings.push(`${payload.daysWithoutRows.length} hari tanpa baris dari provider (bukan nol terverifikasi).`);
  }
  if (payload.kind === "vessels" && payload.rowsWithoutVesselId > 0) {
    warnings.push(`${payload.rowsWithoutVesselId} baris tanpa vessel ID dilaporkan terpisah.`);
  }

  const latestObservationAt =
    payload.kind === "daily" ? payload.latestObservationDate : payload.kind === "vessels" ? payload.latestObservationAt : null;
  const settings = KIND_SETTINGS[params.kind];
  const now = new Date();
  const db = getDb();
  const sourceFetchId = newId();
  const resultId = newId();
  const dedupKey = reportDedupKey(params, region.geometryHash);

  transaction(db, () => {
    db.prepare(
      `INSERT INTO source_fetches (id, request_hash, family, dataset_requested, dataset_resolved, region_id, geometry_hash,
         requested_start, requested_end, fetched_at, latest_observation_at, provider_available_through, completeness,
         row_count, rejected_count, warnings_json, aggregation, spatial_resolution, recovered_via_last_report)
       VALUES (?, ?, '4wings', ?, ?, ?, ?, ?, ?, ?, ?, NULL, ?, ?, ?, ?, ?, ?, ?)`,
    ).run(
      sourceFetchId,
      getJob(job.id)?.upstreamRequestHash ?? "",
      result.datasetRequested,
      result.datasetResolved,
      region.id,
      region.geometryHash,
      params.start,
      params.end,
      result.fetchedAt,
      latestObservationAt,
      result.rejected > 0 ? "partial" : "unknown",
      result.rows.length,
      result.rejected,
      JSON.stringify(warnings),
      `group-by=${settings.groupBy}; temporal=${settings.temporalResolution}; spatial-aggregation=${settings.spatialAggregation}`,
      settings.spatialAggregation ? null : "LOW (0,1°)",
      recovered ? 1 : 0,
    );
    db.prepare(
      `INSERT INTO report_results (id, dedup_key, job_id, dataset_key, kind, region_id, geometry_hash, start_date, end_date,
         source_fetch_id, payload_json, created_at, fresh_until)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ).run(
      resultId,
      dedupKey,
      job.id,
      params.dataset,
      params.kind,
      region.id,
      region.geometryHash,
      params.start,
      params.end,
      sourceFetchId,
      JSON.stringify(payload),
      nowIso(now),
      nowIso(new Date(now.getTime() + TTL.analysis)),
    );
    completeJob(job.id, job.leaseOwner ?? "", resultId);
  });
}
```

---

## Layanan Pemrosesan Latar Belakang (Worker Asinkron) (`scripts/worker.ts`)

```typescript
/**
 * Worker antrean (PRD §11.1): proses terpisah dari siklus request web.
 *   npm run worker
 * Env opsional: WORKER_POLL_MS (default 2000), JOB_LEASE_MS (default 60000).
 * Berhenti dengan Ctrl+C: menyelesaikan job yang sedang berjalan lalu keluar.
 * Bila proses mati mendadak, lease job kedaluwarsa dan job diklaim ulang; report yang sudah dimulai
 * dilanjutkan lewat last-report (bila < 25 menit), bukan dibuat ulang.
 */
import { hostname } from "node:os";
import { loadLocalEnv } from "./load-env";

loadLocalEnv();

async function main() {
  const { claimNextJob } = await import("@/lib/jobs/queue");
  const { processReportJob, REPORT_JOB_TYPE } = await import("@/lib/analysis/report-jobs");
  const { processPortJob, PORT_JOB_TYPE } = await import("@/lib/ports/port-jobs");
  const { processExportJob } = await import("@/lib/reports/export-job");
  const { EXPORT_JOB_TYPE } = await import("@/lib/reports/service");

  const workerId = `${hostname()}:${process.pid}:${Math.random().toString(36).slice(2, 8)}`;
  const pollMs = Number(process.env.WORKER_POLL_MS) || 2000;
  const leaseMs = Number(process.env.JOB_LEASE_MS) || 60_000;
  let stopping = false;
  const log = (message: string) => console.log(`[${new Date().toISOString()}] ${message}`);

  const stop = () => {
    if (stopping) process.exit(1);
    stopping = true;
    log("menerima sinyal berhenti; menunggu job berjalan selesai (Ctrl+C lagi untuk paksa)");
  };
  process.on("SIGINT", stop);
  process.on("SIGTERM", stop);

  if (!process.env.GFW_API_ACCESS_TOKEN) log("PERINGATAN: GFW_API_ACCESS_TOKEN belum diisi; job report akan gagal.");
  log(`worker ${workerId} mulai (poll ${pollMs} ms, lease ${leaseMs} ms)`);

  while (!stopping) {
    const job = claimNextJob(workerId, leaseMs, [REPORT_JOB_TYPE, PORT_JOB_TYPE, EXPORT_JOB_TYPE]);
    if (!job) {
      await new Promise((r) => setTimeout(r, pollMs));
      continue;
    }
    log(`klaim job ${job.id} (${job.type}, percobaan ${job.attempts}/${job.maxAttempts})`);
    const ctx = { workerId, leaseMs, log };
    const outcome =
      job.type === PORT_JOB_TYPE
        ? await processPortJob(job, ctx)
        : job.type === EXPORT_JOB_TYPE
          ? await processExportJob(job, ctx)
          : await processReportJob(job, ctx);
    log(`job ${job.id} → ${outcome}`);
  }
  log("worker berhenti");
}

void main();
```

---

## Pengelolaan Wilayah Geospasial WPP-RI & ZEE (`src/lib/regions.ts`)

```typescript
import { createHash } from "node:crypto";
import { z } from "zod";
import { getDb, nowIso } from "@/lib/db";
import { geometryAreaKm2 } from "@/lib/analysis/stats";
import type { AreaGeometry, AreaRef } from "@/lib/gfw/adapters";

/**
 * Katalog wilayah cakupan. Pilot memakai ZEE Indonesia dari GFW (public-eez-areas id 8492, terverifikasi
 * lewat contract check). WPPNRI belum tersedia: per PRD §6.3 tidak dibuat dari kotak lon/lat atau perkiraan.
 */

export type RegionSummary = {
  id: string;
  code: string;
  name: string;
  type: "eez" | "wpp" | "national";
  gfwRegion: { dataset: "public-eez-areas"; id: number } | null;
  /** Dapat dianalisis: region GFW tervalidasi, atau poligon WPP yang diimpor (dikirim sebagai geometri). */
  analyzable: boolean;
  geometryHash: string;
  bbox: [number, number, number, number];
  crs: string;
  source: string;
  sourceVersion: string | null;
  sourceFetchedAt: string | null;
  validatedAt: string;
  notes: string | null;
};

type RegionRow = {
  id: string;
  code: string;
  name: string;
  type: RegionSummary["type"];
  gfw_region_dataset: string | null;
  gfw_region_id: number | null;
  geometry_hash: string;
  bbox_json: string;
  crs: string;
  source: string;
  source_version: string | null;
  source_fetched_at: string | null;
  validated_at: string;
  notes: string | null;
};

function toSummary(row: RegionRow): RegionSummary {
  return {
    id: row.id,
    code: row.code,
    name: row.name,
    type: row.type,
    gfwRegion:
      row.gfw_region_dataset === "public-eez-areas" && row.gfw_region_id !== null
        ? { dataset: "public-eez-areas", id: row.gfw_region_id }
        : null,
    analyzable: (row.gfw_region_dataset === "public-eez-areas" && row.gfw_region_id !== null) || row.type === "wpp",
    geometryHash: row.geometry_hash,
    bbox: JSON.parse(row.bbox_json),
    crs: row.crs,
    source: row.source,
    sourceVersion: row.source_version,
    sourceFetchedAt: row.source_fetched_at,
    validatedAt: row.validated_at,
    notes: row.notes,
  };
}

const SUMMARY_COLUMNS =
  "id, code, name, type, gfw_region_dataset, gfw_region_id, geometry_hash, bbox_json, crs, source, source_version, source_fetched_at, validated_at, notes";

export function listRegions(): RegionSummary[] {
  return (getDb().prepare(`SELECT ${SUMMARY_COLUMNS} FROM regions ORDER BY type, code`).all() as RegionRow[]).map(toSummary);
}

export function getRegion(id: string): RegionSummary | null {
  const row = getDb().prepare(`SELECT ${SUMMARY_COLUMNS} FROM regions WHERE id = ?`).get(id) as RegionRow | undefined;
  return row ? toSummary(row) : null;
}

/** Cakupan query GFW untuk wilayah: region GFW bila ada, selain itu poligon tersimpan (WPP). */
export function regionArea(region: RegionSummary): AreaRef | null {
  if (region.gfwRegion) return { region: region.gfwRegion };
  if (!region.analyzable) return null;
  const fc = getRegionGeoJson(region.id) as { features?: Array<{ geometry?: AreaGeometry }> } | null;
  const geometry = fc?.features?.[0]?.geometry;
  return geometry ? { geometry, geometryHash: region.geometryHash } : null;
}

export function getRegionGeoJson(id: string): unknown | null {
  const row = getDb().prepare("SELECT geojson FROM regions WHERE id = ?").get(id) as { geojson: string } | undefined;
  return row ? JSON.parse(row.geojson) : null;
}

const areaMemo = new Map<string, number>();

/** Perkiraan luas laut wilayah (km², geometri pada bola). Di-memo per hash geometri. */
export function regionAreaKm2(region: RegionSummary): number | null {
  const memo = areaMemo.get(region.geometryHash);
  if (memo !== undefined) return memo;
  const fc = getRegionGeoJson(region.id) as { features?: Array<{ geometry?: { type: string; coordinates: unknown } }> } | null;
  if (!fc?.features?.length) return null;
  const km2 = fc.features.reduce((s, f) => s + (f.geometry ? geometryAreaKm2(f.geometry) : 0), 0);
  areaMemo.set(region.geometryHash, km2);
  return km2;
}

// ---------------------------------------------------------------------------
// Validasi & impor
// ---------------------------------------------------------------------------

const position = z.tuple([z.number(), z.number()]).rest(z.number());
const ring = z.array(position).min(4);
const polygon = z.array(ring).min(1);
const geometrySchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("Polygon"), coordinates: polygon }),
  z.object({ type: z.literal("MultiPolygon"), coordinates: z.array(polygon).min(1) }),
]);
const featureCollectionSchema = z.object({
  type: z.literal("FeatureCollection"),
  features: z
    .array(z.object({ type: z.literal("Feature"), properties: z.record(z.string(), z.unknown()).nullable(), geometry: geometrySchema }))
    .min(1),
});

export type GeometryCheck = { bbox: [number, number, number, number]; ringCount: number; pointCount: number };

/**
 * Validasi struktural: FeatureCollection Polygon/MultiPolygon, ring tertutup, koordinat lon/lat dalam rentang
 * EPSG:4326 (RFC 7946: GeoJSON memakai WGS84, urutan longitude, latitude).
 */
export function validateGeoJson(json: unknown): { collection: z.infer<typeof featureCollectionSchema>; check: GeometryCheck } {
  const collection = featureCollectionSchema.parse(json);
  let minLon = Infinity, minLat = Infinity, maxLon = -Infinity, maxLat = -Infinity;
  let ringCount = 0, pointCount = 0;
  for (const feature of collection.features) {
    const polygons = feature.geometry.type === "Polygon" ? [feature.geometry.coordinates] : feature.geometry.coordinates;
    for (const poly of polygons) {
      for (const r of poly) {
        ringCount += 1;
        const [firstLon, firstLat] = r[0];
        const [lastLon, lastLat] = r[r.length - 1];
        if (firstLon !== lastLon || firstLat !== lastLat) throw new Error("Ring poligon tidak tertutup.");
        for (const [lon, lat] of r) {
          if (lon < -180 || lon > 180 || lat < -90 || lat > 90) throw new Error("Koordinat di luar rentang EPSG:4326.");
          pointCount += 1;
          minLon = Math.min(minLon, lon);
          maxLon = Math.max(maxLon, lon);
          minLat = Math.min(minLat, lat);
          maxLat = Math.max(maxLat, lat);
        }
      }
    }
  }
  return { collection, check: { bbox: [minLon, minLat, maxLon, maxLat], ringCount, pointCount } };
}

export const EEZ_IDN = {
  id: "eez-idn",
  code: "EEZ-IDN",
  name: "ZEE Indonesia",
  gfwRegionId: 8492,
} as const;

/**
 * Impor geometri ZEE Indonesia yang dikirim GFW di `metadata.geometry` respons Events (region public-eez-areas 8492).
 * Properti sumber (ISO3, MRGID_EEZ) diperiksa agar file lain tidak tertukar.
 */
export function importEezIndonesia(geojsonText: string, sourceFetchedAt: string | null): RegionSummary {
  const { collection, check } = validateGeoJson(JSON.parse(geojsonText));
  const props = collection.features[0].properties ?? {};
  if (props.ISO3 !== "IDN" || props.MRGID_EEZ !== EEZ_IDN.gfwRegionId) {
    throw new Error(`Properti geometri tidak cocok (ISO3=${String(props.ISO3)}, MRGID_EEZ=${String(props.MRGID_EEZ)}).`);
  }
  const hash = createHash("sha256").update(geojsonText).digest("hex");
  getDb()
    .prepare(
      `INSERT INTO regions (id, code, name, type, gfw_region_dataset, gfw_region_id, geojson, geometry_hash, bbox_json, crs,
         source, source_version, source_fetched_at, validated_at, notes)
       VALUES (?, ?, ?, 'eez', 'public-eez-areas', ?, ?, ?, ?, 'EPSG:4326', ?, NULL, ?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET geojson = excluded.geojson, geometry_hash = excluded.geometry_hash,
         bbox_json = excluded.bbox_json, source_fetched_at = excluded.source_fetched_at,
         validated_at = excluded.validated_at, notes = excluded.notes`,
    )
    .run(
      EEZ_IDN.id,
      EEZ_IDN.code,
      EEZ_IDN.name,
      EEZ_IDN.gfwRegionId,
      geojsonText,
      hash,
      JSON.stringify(check.bbox),
      "Global Fishing Watch API — geometri region public-eez-areas id 8492 (atribut MRGID_EEZ 8492, Marine Regions)",
      sourceFetchedAt,
      nowIso(),
      `Validasi struktural: ${check.ringCount} ring, ${check.pointCount} titik. Versi layer GFW tidak disebutkan provider. ` +
        "ZEE tidak identik dengan WPPNRI; bukan dokumen batas resmi pemerintah.",
    );
  return getRegion(EEZ_IDN.id)!;
}

/** Nama perairan WPP-NRI (lampiran Permen KP No. 18/2014). Kode diambil dari nama file Shapefile. */
export const WPP_NAMES: Record<string, string> = {
  "571": "Selat Malaka dan Laut Andaman",
  "572": "Samudra Hindia barat Sumatra dan Selat Sunda",
  "573": "Samudra Hindia selatan Jawa hingga Nusa Tenggara, Laut Sawu, dan Laut Timor bagian barat",
  "711": "Selat Karimata, Laut Natuna, dan Laut Natuna Utara",
  "712": "Laut Jawa",
  "713": "Selat Makassar, Teluk Bone, Laut Flores, dan Laut Bali",
  "714": "Teluk Tolo dan Laut Banda",
  "715": "Teluk Tomini, Laut Maluku, Laut Halmahera, Laut Seram, dan Teluk Berau",
  "716": "Laut Sulawesi dan utara Pulau Halmahera",
  "717": "Teluk Cenderawasih dan Samudra Pasifik",
  "718": "Laut Aru, Laut Arafura, dan Laut Timor bagian timur",
};

/**
 * Impor satu poligon WPP (hasil `scripts/convert-wpp.ts`). Tanpa region GFW: query dikirim sebagai geometri.
 * Sumber file tidak dicatat (permintaan pengguna); CRS diasumsikan EPSG:4326 karena .prj tidak tersedia.
 */
export function importWppRegion(code: string, geojsonText: string, notes: string): RegionSummary {
  if (!WPP_NAMES[code]) throw new Error(`Kode WPP tidak dikenal: ${code}`);
  const { check } = validateGeoJson(JSON.parse(geojsonText));
  const [minLon, minLat, maxLon, maxLat] = check.bbox;
  if (minLon < 85 || maxLon > 145 || minLat < -16 || maxLat > 12) throw new Error(`bbox WPP ${code} di luar perairan Indonesia: ${check.bbox.join(", ")}`);
  const hash = createHash("sha256").update(geojsonText).digest("hex");
  const id = `wpp-${code}`;
  getDb()
    .prepare(
      `INSERT INTO regions (id, code, name, type, gfw_region_dataset, gfw_region_id, geojson, geometry_hash, bbox_json, crs,
         source, source_version, source_fetched_at, validated_at, notes)
       VALUES (?, ?, ?, 'wpp', NULL, NULL, ?, ?, ?, ?, ?, NULL, NULL, ?, ?)
       ON CONFLICT(id) DO UPDATE SET name = excluded.name, geojson = excluded.geojson, geometry_hash = excluded.geometry_hash,
         bbox_json = excluded.bbox_json, crs = excluded.crs, source = excluded.source,
         validated_at = excluded.validated_at, notes = excluded.notes`,
    )
    .run(
      id,
      `WPP-${code}`,
      `WPP ${code} · ${WPP_NAMES[code]}`,
      geojsonText,
      hash,
      JSON.stringify(check.bbox),
      "EPSG:4326 (diasumsikan; file .prj tidak ada)",
      "Shapefile WPP-RI (sumber tidak dicatat)",
      nowIso(),
      `${notes} Validasi struktural: ${check.ringCount} ring, ${check.pointCount} titik.`,
    );
  return getRegion(id)!;
}

/**
 * Catatan WPP yang batasnya melewati ZEE Indonesia versi GFW (public-eez-areas 8492). Dari uji sel 0,1°
 * apparent fishing 8 Sep–7 Okt 2026 (11 WPP mencakup 99,9% jam ZEE; tumpang tindih antar-WPP 60,8 jam).
 */
export const WPP_OUTSIDE_EEZ: Record<string, { share: number; flags: string }> = {
  "571": { share: 40, flags: "Malaysia" },
  "711": { share: 85, flags: "Vietnam" },
};
```

---

## Modul Peta Interaktif & Spasial (Map View) (`src/app/(app)/map/page.tsx`)

```typescript
import type { Metadata } from "next";
import { Suspense } from "react";
import { ReportLoader } from "@/components/analysis/ReportLoader";
import { Banner } from "@/components/ui/Banner";
import { MapExplorer, type LayerStatus } from "@/components/map/MapExplorer";
import { StateView } from "@/components/ui/StateView";
import type { CellsResult } from "@/lib/analysis/aggregate";
import { loadPart } from "@/lib/analysis/overview";
import { parseFilter } from "@/lib/analysis/period";
import { can } from "@/lib/auth/roles";
import { requireUser } from "@/lib/auth/session";
import { isMapLayerKey, MAP_LAYER_KEYS, type MapLayerKey } from "@/lib/map/layers";
import { listRegions } from "@/lib/regions";

export const metadata: Metadata = { title: "Peta" };

export default function MapPage({ searchParams }: PageProps<"/map">) {
  return (
    <>
      <h1 className="sr-only">Peta aktivitas</h1>
      <Suspense fallback={<StateView state="loading" title="Memuat peta…" className="m-4" />}>
        <MapContent searchParams={searchParams} />
      </Suspense>
    </>
  );
}

function parseCell(value: unknown): { lat: number; lon: number } | null {
  if (typeof value !== "string") return null;
  const [lat, lon] = value.split(",").map(Number);
  return Number.isFinite(lat) && Number.isFinite(lon) && Math.abs(lat) <= 90 && Math.abs(lon) <= 180 ? { lat, lon } : null;
}

async function MapContent({ searchParams }: { searchParams: PageProps<"/map">["searchParams"] }) {
  const user = await requireUser();
  const sp = await searchParams;
  const regions = listRegions().filter((r) => r.analyzable);
  if (regions.length === 0) {
    return (
      <StateView state="gated" title="Belum ada wilayah tervalidasi" className="m-4">
        Layer peta hanya ditampilkan untuk geometri cakupan yang sah. Admin perlu menjalankan <code>npm run regions:import</code>.
      </StateView>
    );
  }
  const { filter, error } = parseFilter(sp, regions.map((r) => r.id));
  const region = regions.find((r) => r.id === filter.regionId)!;
  const activeLayer: MapLayerKey = isMapLayerKey(sp.layer) ? sp.layer : "fishingEffort";

  const parts = Object.fromEntries(
    MAP_LAYER_KEYS.map((key) => [
      key,
      loadPart<CellsResult>(
        { dataset: key, kind: "cells", regionId: filter.regionId, start: filter.start, end: filter.end },
        region.geometryHash,
      ),
    ]),
  ) as Record<MapLayerKey, ReturnType<typeof loadPart<CellsResult>>>;

  const layers = Object.fromEntries(
    MAP_LAYER_KEYS.map((key) => {
      const part = parts[key];
      const status: LayerStatus = { key, status: part.status, resultId: part.result?.id ?? null, error: part.error };
      return [key, status];
    }),
  ) as Record<MapLayerKey, LayerStatus>;

  // Hanya layer aktif yang diantre otomatis (report keberadaan bisa berat); layer gagal lewat "Coba lagi".
  const active = parts[activeLayer];
  const pending = active.status !== "ready" && !active.error ? [active.params] : [];
  const failed = active.error ? [active.params] : [];

  return (
    <MapExplorer
      key={`${region.id}:${filter.from}:${filter.to}`}
      region={{ id: region.id, name: region.name, bbox: region.bbox, source: region.source }}
      filter={{ regionId: filter.regionId, from: filter.from, to: filter.to, days: filter.days }}
      layers={layers}
      activeLayer={activeLayer}
      initialCell={parseCell(sp.cell)}
      statusSlot={
        <>
          {/* Tautan dengan tanggal salah tidak boleh diam-diam jatuh ke periode bawaan. */}
          {error ? <Banner tone="error" title={error} /> : null}
          <ReportLoader pending={pending} failed={failed} total={1} />
        </>
      }
      canCreateFinding={can(user.role, "finding:create")}
    />
  );
}
```

---