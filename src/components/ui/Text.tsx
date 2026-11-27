import type { ComponentPropsWithoutRef, ElementType } from "react";
import { cn } from "@/lib/cn";

export type TextSize = "body" | "caption";
export type TextTone = "default" | "muted" | "error";

const sizes: Record<TextSize, string> = { body: "text-body", caption: "text-caption" };
const tones: Record<TextTone, string> = { default: "text-ink", muted: "text-ink-muted", error: "text-error" };

type TextProps = ComponentPropsWithoutRef<"p"> & {
  as?: "p" | "span" | "div";
  size?: TextSize;
  tone?: TextTone;
};

/** Teks dengan ukuran dan warna dari token (DS §4). `caption` + `muted` untuk keterangan, sumber, dan catatan. */
export function Text({ as = "p", size = "body", tone = "default", className, ...rest }: TextProps) {
  const Tag: ElementType = as;
  return <Tag className={cn(sizes[size], tones[tone], className)} {...rest} />;
}
