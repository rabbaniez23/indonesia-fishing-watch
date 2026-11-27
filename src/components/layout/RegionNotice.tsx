import { Banner } from "@/components/ui/Banner";
import type { DataNote } from "@/components/ui/DataNotes";
import { WPP_OUTSIDE_EEZ, type RegionSummary } from "@/lib/regions";

/** Catatan bila batas WPP yang dipilih mencakup perairan di luar ZEE Indonesia versi GFW; null bila tidak relevan. */
export function regionNote(region: RegionSummary): DataNote | null {
  const code = region.type === "wpp" ? region.code.replace("WPP-", "") : null;
  const note = code ? WPP_OUTSIDE_EEZ[code] : undefined;
  if (!note) return null;
  return {
    tone: "warning",
    title: `Batas ${region.name.split(" · ")[0]} lebih luas dari ZEE Indonesia versi Global Fishing Watch.`,
    body: (
      <>
        Pada uji 8 Sep–7 Okt 2026, sekitar {note.share}% jam penangkapan ikan di WPP ini berada di luar ZEE tersebut, sebagian besar oleh
        kapal berbendera {note.flags}. Kemungkinan perairan ini termasuk wilayah klaim yang tumpang tindih dengan negara tetangga. Angka di
        halaman ini mengikuti batas WPP dari file Shapefile.
      </>
    ),
  };
}

/** Versi banner untuk halaman yang belum memakai `DataNotes`. */
export function RegionNotice({ region }: { region: RegionSummary }) {
  const note = regionNote(region);
  if (!note) return null;
  return (
    <Banner tone="warning" title={note.title}>
      {note.body}
    </Banner>
  );
}
