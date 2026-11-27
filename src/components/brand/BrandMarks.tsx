import Image from "next/image";
import { cn } from "@/lib/cn";

/**
 * Logo IFW: kotak bergaris dengan "IFW" dan nama lengkap (DESIGN.md §9). Dipakai di landing dan sidebar aplikasi.
 * `compact` = hanya "IFW", untuk ruang sempit seperti sidebar yang diciutkan.
 */
export function IfwLogo({ compact = false, className }: { compact?: boolean; className?: string }) {
  return (
    <span className={cn("inline-flex flex-col border border-white/80 text-center leading-none text-white uppercase", className)}>
      <span className={cn("font-bold", compact ? "px-1.5 py-1.5 text-sm tracking-[0.12em]" : "px-3 pt-1.5 pb-1 text-xl tracking-[0.2em]")}>IFW</span>
      {compact ? null : (
        <span className="border-t border-white/80 px-3 py-1 text-[9px] font-normal tracking-[0.12em]">Indonesia Fishing Watch</span>
      )}
    </span>
  );
}

/** Logo UPI. Bagian bawah logo berwarna hitam, jadi diberi cincin putih agar tidak hilang di latar gelap. */
export function UpiMark({ size = 56, showName = true }: { size?: number; showName?: boolean }) {
  return (
    <span className="flex items-center gap-3">
      <span className="inline-flex shrink-0 rounded-full bg-white p-0.5">
        <Image src="/landing/logo-upi.png" alt="Logo Universitas Pendidikan Indonesia" width={size} height={size} unoptimized />
      </span>
      {showName && <span className="max-w-[14ch] text-left text-xs leading-tight font-bold tracking-[0.1em] uppercase">Universitas Pendidikan Indonesia</span>}
    </span>
  );
}
