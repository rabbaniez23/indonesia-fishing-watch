import { useId, type ReactNode } from "react";
import { cn } from "@/lib/cn";
import { Heading, headingClasses } from "./Heading";
import { Text } from "./Text";

type SectionProps = {
  title: ReactNode;
  /** Satu kalimat penjelas di bawah judul. */
  description?: ReactNode;
  /** Elemen kecil di kanan judul, mis. jumlah item. Tidak tersedia untuk `fieldset`. */
  aside?: ReactNode;
  /** `fieldset` untuk kelompok kontrol form (judul menjadi `<legend>`). */
  as?: "section" | "fieldset";
  headingLevel?: "h2" | "h3";
  spacing?: "compact" | "default";
  className?: string;
  children: ReactNode;
};

/** Kelompok berjudul di dalam panel atau kartu: judul `card-title`, keterangan opsional, lalu isi. */
export function Section({ title, description, aside, as = "section", headingLevel = "h2", spacing = "compact", className, children }: SectionProps) {
  const id = useId();
  const layout = cn("flex flex-col", spacing === "compact" ? "gap-2" : "gap-3", className);
  const note = description ? (
    <Text size="caption" tone="muted">
      {description}
    </Text>
  ) : null;

  if (as === "fieldset") {
    return (
      <fieldset className={layout}>
        {/* Legend tidak ikut flex gap, jadi diberi jarak sendiri. */}
        <legend className={cn(headingClasses("card"), "mb-1")}>{title}</legend>
        {note}
        {children}
      </fieldset>
    );
  }

  const heading = (
    <Heading as={headingLevel} id={id}>
      {title}
    </Heading>
  );
  return (
    <section aria-labelledby={id} className={layout}>
      {aside ? (
        <div className="flex items-center justify-between gap-2">
          {heading}
          {aside}
        </div>
      ) : (
        heading
      )}
      {note}
      {children}
    </section>
  );
}
