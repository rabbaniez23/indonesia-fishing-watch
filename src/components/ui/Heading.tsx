import type { ComponentPropsWithoutRef, ElementType } from "react";
import { cn } from "@/lib/cn";

/** Judul DESIGN.md §3: tebal, kapital, tracking lebar. Ukuran dari token tipografi; level heading (`as`) mengikuti hierarki halaman, bukan ukuran. */
export type HeadingSize = "section" | "card" | "body";

const sizes: Record<HeadingSize, string> = {
  section: "text-section-title font-bold tracking-wide uppercase",
  card: "text-card-title font-bold tracking-wide uppercase",
  body: "text-body font-bold tracking-wide uppercase",
};

export const headingClasses = (size: HeadingSize = "card") => sizes[size];

type HeadingProps = ComponentPropsWithoutRef<"h2"> & {
  as?: "h1" | "h2" | "h3" | "h4" | "p" | "legend";
  size?: HeadingSize;
};

export function Heading({ as = "h2", size = "card", className, ...rest }: HeadingProps) {
  const Tag: ElementType = as;
  return <Tag className={cn(sizes[size], className)} {...rest} />;
}
