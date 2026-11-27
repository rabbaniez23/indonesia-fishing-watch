import type { ReactNode } from "react";
import { ProvenanceDetails } from "@/components/analysis/ProvenanceDetails";
import type { ReportResultMeta } from "@/lib/analysis/report-jobs";
import { Text } from "./Text";
import { TextLink } from "./TextLink";

type Source = { label: string; provenance: ReportResultMeta["provenance"] | null | undefined };

type PageSourcesProps = {
  /** Kalimat sumber, mis. "Data dari Global Fishing Watch." */
  children: ReactNode;
  /** Rincian waktu pengambilan per data; yang belum dimuat dilewati. */
  sources?: Source[];
  /** Halaman penjelasan cara membaca data. */
  guideHref?: string;
};

/** Sumber data sekali per halaman, di bawah isi (DESIGN.md, anatomi halaman), bukan "Sumber data" di setiap kartu. */
export function PageSources({ children, sources = [], guideHref }: PageSourcesProps) {
  const loaded = sources.filter((s): s is Source & { provenance: ReportResultMeta["provenance"] } => Boolean(s.provenance));
  return (
    <footer className="flex flex-col gap-2 border-t border-border pt-4">
      <Text size="caption" tone="muted">
        {children}
        {guideHref ? (
          <>
            {" "}
            <TextLink href={guideHref}>Cara membaca data ini</TextLink>
          </>
        ) : null}
      </Text>
      {loaded.length > 0 ? (
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-4">
          {loaded.map((s) => (
            <ProvenanceDetails key={s.label} provenance={s.provenance} summary={`Rincian: ${s.label}`} />
          ))}
        </div>
      ) : null}
    </footer>
  );
}
