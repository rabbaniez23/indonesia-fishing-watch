import type { Metadata } from "next";
import { Suspense, type ReactNode } from "react";
import { Download } from "lucide-react";
import { PageContainer } from "@/components/layout/PageContainer";
import { regionNote } from "@/components/layout/RegionNotice";
import { reportHref } from "@/components/reports/DownloadDataLinks";
import { Badge } from "@/components/ui/Badge";
import { Card, CardHeader } from "@/components/ui/Card";
import { DataNotes } from "@/components/ui/DataNotes";
import { DataTable } from "@/components/ui/DataTable";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageSources } from "@/components/ui/PageSources";
import { StateView } from "@/components/ui/StateView";
import { Tabs } from "@/components/ui/Tabs";
import { Text } from "@/components/ui/Text";
import { TextLink } from "@/components/ui/TextLink";
import { VesselEvents } from "@/components/vessels/VesselEvents";
import { parseFilter } from "@/lib/analysis/period";
import { can } from "@/lib/auth/roles";
import { requireUser } from "@/lib/auth/session";
import { SaveFindingButton } from "@/components/findings/SaveFindingButton";
import { getVessel, isValidVesselId } from "@/lib/gfw/adapters";
import { GfwError } from "@/lib/gfw/http";
import type { SelfReportedIdentity } from "@/lib/gfw/schemas";
import { formatCount, formatDateRangeUTC, formatDateTimeUTC, formatDateUTC } from "@/lib/format";
import { listRegions } from "@/lib/regions";
import { summarizeIdentity, type TypedValue } from "@/lib/vessels/identity";
import { vesselTypeLabel } from "@/lib/vessels/labels";

export const metadata: Metadata = { title: "Profil kapal" };

export default function VesselProfilePage({ params, searchParams }: PageProps<"/vessels/[id]">) {
  return (
    <PageContainer>
      <Suspense fallback={<StateView state="loading" title="Memuat profil kapal…" />}>
        <Profile params={params} searchParams={searchParams} />
      </Suspense>
    </PageContainer>
  );
}

const na = <span className="text-ink-muted">Tidak tersedia</span>;

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <>
      <dt className="text-ink-muted">{label}</dt>
      <dd className="min-w-0 break-words">{children}</dd>
    </>
  );
}

function identityPeriod(s: SelfReportedIdentity) {
  return `${formatDateUTC(s.transmissionDateFrom)} – ${formatDateUTC(s.transmissionDateTo)}`;
}

async function Profile({ params, searchParams }: { params: PageProps<"/vessels/[id]">["params"]; searchParams: PageProps<"/vessels/[id]">["searchParams"] }) {
  const user = await requireUser();
  const canCreate = can(user.role, "finding:create");
  const { id } = await params;
  const sp = await searchParams;
  if (!isValidVesselId(id)) return <StateView state="error" title="ID kapal tidak valid." />;

  let result: Awaited<ReturnType<typeof getVessel>>;
  try {
    result = await getVessel(id);
  } catch (error) {
    if (error instanceof GfwError && error.code === "NOT_FOUND") {
      return <StateView state="empty" title="Kapal tidak ditemukan di data Global Fishing Watch." />;
    }
    return <StateView state="error">Profil belum dapat dimuat dari sumber ({error instanceof GfwError ? error.code : "galat"}).</StateView>;
  }

  const identity = result.identity;
  const s = summarizeIdentity(identity, id);
  const p = s.primary;
  const regions = listRegions().filter((r) => r.analyzable);
  const { filter, error } = parseFilter(sp, regions.map((r) => r.id));
  const region = regions.find((r) => r.id === filter.regionId);
  const name = p?.shipname ?? "Nama tidak tersedia";

  const identityTab = (
    <div className="grid grid-cols-1 gap-4 xl:grid-cols-2 xl:gap-6">
      <Card>
        <CardHeader as="h3" title="Identitas kapal" description="Data yang dipancarkan kapal sendiri lewat AIS." info="Karena diisi sendiri oleh awak kapal, data ini bisa berubah atau keliru dari waktu ke waktu." />
        {p ? (
          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2">
            <Field label="Nama">{p.shipname ?? na}</Field>
            <Field label="MMSI">{p.ssvid ? <span className="font-mono text-[13px]">{p.ssvid}</span> : na}</Field>
            <Field label="IMO">{p.imo ? <span className="font-mono text-[13px]">{p.imo}</span> : na}</Field>
            <Field label="Tanda panggil">{p.callsign ?? na}</Field>
            <Field label="Bendera kapal">{p.flag ?? na}</Field>
            <Field label="Sinyal AIS aktif">{identityPeriod(p)}</Field>
            <Field label="Sumber">{p.sourceCode.length ? p.sourceCode.join(", ") : na}</Field>
            <Field label="ID di GFW">
              <span className="font-mono text-caption break-all">{p.id}</span>
            </Field>
          </dl>
        ) : (
          <StateView state="unknown" title="Tidak ada identitas AIS untuk ID ini." />
        )}
        <p className="mt-3 text-caption text-ink-muted">Tanggal sinyal terakhir bukan posisi kapal saat ini.</p>
      </Card>

      <Card>
        <CardHeader as="h3" title="Jenis kapal & alat tangkap" description="Menurut catatan registri dan perkiraan model Global Fishing Watch." />
        <TypedTable label="Jenis kapal" values={s.shiptypes} />
        <div className="mt-4" />
        <TypedTable label="Alat tangkap" values={s.geartypes} />
      </Card>

      <Card>
        <CardHeader as="h3" title="Registri" />
        {s.registryShown > 0 ? (
          <DataTable
            caption="Catatan registri"
            rows={identity.registryInfo.map((r, i) => ({ ...r, i }))}
            rowKey={(r) => String(r.i)}
            columns={[
              { key: "n", header: "Nama", cell: (r) => r.shipname ?? "Tidak tersedia" },
              { key: "f", header: "Bendera", cell: (r) => r.flag ?? "Tidak tersedia" },
              { key: "imo", header: "IMO", cell: (r) => r.imo ?? "Tidak tersedia" },
              { key: "p", header: "Periode", cell: (r) => `${formatDateUTC(r.transmissionDateFrom)} – ${formatDateUTC(r.transmissionDateTo)}` },
            ]}
          />
        ) : (s.registryCount ?? 0) > 0 ? (
          <StateView state="unsupported" title={`Tercatat ${formatCount(s.registryCount)} record registry di GFW`} className="py-6">
            Detail record tidak dikembalikan untuk akses token workspace ini, sehingga tidak ditampilkan.
          </StateView>
        ) : (
          <StateView state="empty" title="Tidak ada record registry dalam data GFW untuk kapal ini." className="py-6" />
        )}
        <p className="mt-3 text-caption text-ink-muted">
          Pemilik, izin, dan foto hanya ditampilkan bila tersedia dari sumber; tidak dibuat dari data lain.
          {identity.registryOwners.length === 0 ? " Data pemilik: tidak tersedia." : ""}
        </p>
      </Card>

      <Card>
        <CardHeader
          as="h3"
          title="Identitas lain yang pernah dipakai"
          description="Global Fishing Watch menduga identitas ini milik kapal yang sama. Masing-masing ditampilkan terpisah dengan periodenya."
        />
        <DataTable
          caption="Identitas AIS lain"
          rows={s.others}
          rowKey={(o) => o.id}
          emptyText="Tidak ada identitas AIS lain."
          columns={[
            {
              key: "n",
              header: "Nama",
              cell: (o) => (
                <TextLink href={`/vessels/${o.id}?${new URLSearchParams({ region: filter.regionId, from: filter.from, to: filter.to })}`}>
                  {o.shipname ?? "Tidak tersedia"}
                </TextLink>
              ),
            },
            { key: "m", header: "MMSI", cell: (o) => <span className="font-mono text-[13px]">{o.ssvid ?? "—"}</span> },
            { key: "f", header: "Bendera", cell: (o) => o.flag ?? "—" },
            { key: "p", header: "Periode transmisi", cell: (o) => <span className="whitespace-nowrap">{identityPeriod(o)}</span> },
          ]}
        />
      </Card>
    </div>
  );

  return (
    <>
      <PageHeader
        title={name}
        description={
          <span className="flex flex-wrap gap-x-4 gap-y-1">
            <span>
              MMSI <span className="font-mono text-ink">{p?.ssvid ?? "—"}</span>
            </span>
            <span>
              IMO <span className="font-mono text-ink">{p?.imo ?? "—"}</span>
            </span>
            <span>Bendera {p?.flag ?? "tidak diketahui"}</span>
          </span>
        }
        actions={
          <SaveFindingButton
            canCreate={canCreate}
            filter={{ regionId: filter.regionId, from: filter.from, to: filter.to }}
            defaultTitle={`Tinjau kapal ${name}`}
            source={{
              type: "vessel",
              vesselId: id,
              name: p?.shipname ?? null,
              mmsi: p?.ssvid ?? null,
              imo: p?.imo ?? null,
              flag: p?.flag ?? null,
              datasetResolved: result.datasetResolved,
              fetchedAt: result.fetchedAt,
            }}
          />
        }
      />
      {s.sources.length > 0 ? (
        <div className="-mt-2 flex flex-wrap gap-2">
          {s.sources.map((src) => (
            <Badge key={src} tone="info">
              Identitas dari {src}
            </Badge>
          ))}
        </div>
      ) : null}

      {/* Wilayah & periode diatur dari filter global di topbar; di sini cukup dijelaskan apa yang mengikutinya. */}
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-y border-border py-3">
        <Text size="caption" tone="muted">
          Riwayat di tab Aktivitas dan Kunjungan pelabuhan:{" "}
          <span className="font-bold text-ink">{region?.name ?? "wilayah tidak diketahui"}</span> · {formatDateRangeUTC(filter.from, filter.to)}
        </Text>
        {canCreate ? (
          <TextLink href={reportHref("kejadian_kapal", filter, { vesselId: id })} className="inline-flex items-center gap-2">
            <Download className="size-4" aria-hidden />
            Unduh riwayat (CSV)
          </TextLink>
        ) : null}
      </div>

      <DataNotes
        notes={[
          error ? { tone: "error", title: error } : null,
          region ? regionNote(region) : null,
          { tone: "info", title: "Data identitas diisi sendiri oleh kapal.", body: "Nama, bendera, dan jenis kapal dari AIS bisa berubah atau keliru. Bendera = bendera kapal, bukan kewarganegaraan pemilik. Profil ini tidak menyatakan legalitas kapal." },
        ]}
      />

      <Tabs
        label="Profil kapal"
        tabs={[
          { id: "identitas", label: "Identitas", content: identityTab },
          {
            id: "aktivitas",
            label: "Aktivitas",
            content: <VesselEvents vesselId={id} kinds={["fishing", "encounter", "loitering"]} filter={filter} canCreate={canCreate} />,
          },
          {
            id: "kunjungan",
            label: "Kunjungan pelabuhan",
            content: <VesselEvents vesselId={id} kinds={["port_visit"]} filter={filter} canCreate={canCreate} />,
          },
        ]}
      />

      <PageSources guideHref="/dokumentasi/sumber-data">
        Identitas dari Global Fishing Watch · {result.datasetResolved ?? "versi belum diketahui"} · diambil {formatDateTimeUTC(result.fetchedAt)}.
      </PageSources>
    </>
  );
}

function TypedTable({ label, values }: { label: string; values: TypedValue[] }) {
  return (
    <DataTable
      caption={label}
      rows={values.map((v, i) => ({ ...v, i }))}
      rowKey={(v) => String(v.i)}
      emptyText={`${label}: tidak tersedia.`}
      columns={[
        { key: "n", header: label, cell: (v) => <span title={v.name}>{vesselTypeLabel(v.name)}</span> },
        { key: "y", header: "Tahun", cell: (v) => `${v.yearFrom ?? "?"}–${v.yearTo ?? "?"}` },
        { key: "s", header: "Sumber", cell: (v) => <span className="text-caption break-words">{v.source ?? "—"}</span> },
      ]}
    />
  );
}
