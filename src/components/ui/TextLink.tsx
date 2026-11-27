import Link from "next/link";
import type { ComponentProps } from "react";
import { cn } from "@/lib/cn";

/** Tautan di dalam kalimat atau sel tabel; berbeda dari `ButtonLink` yang berbentuk tombol. */
export const textLinkClasses = "font-medium text-primary underline underline-offset-2";

export function TextLink({ className, ...rest }: ComponentProps<typeof Link>) {
  return <Link className={cn(textLinkClasses, className)} {...rest} />;
}

/** Aksi ringan yang tampil seperti tautan, mis. "Lihat" di baris tabel. */
export function TextButton({ className, type = "button", ...rest }: ComponentProps<"button">) {
  return <button type={type} className={cn(textLinkClasses, className)} {...rest} />;
}
