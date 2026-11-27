import Link from "next/link";
import { Anchor, ArrowRight, ChartLine, Map as MapIcon, Ship } from "lucide-react";
import { Heading } from "@/components/ui/Heading";
import { withFilterQuery } from "./nav-items";

const ITEMS = [
  { href: "/map", icon: MapIcon, title: "Lihat peta", text: "Di mana kapal paling ramai." },
  { href: "/vessels", icon: Ship, title: "Daftar kapal", text: "Kapal paling aktif dan riwayatnya." },
  { href: "/ports", icon: Anchor, title: "Cek pelabuhan", text: "Pelabuhan yang paling sering disinggahi." },
  { href: "/analysis?tab=perbandingan", icon: ChartLine, title: "Bandingkan periode", text: "Aktivitas naik atau turun?" },
] as const;

/** Empat titik mulai yang jelas untuk pemula (DESIGN.md: datar, sudut tajam, tanpa gradien). Wilayah & periode ikut terbawa. */
export function QuickStart({ params }: { params: URLSearchParams }) {
  return (
    <section aria-labelledby="judul-mulai" className="flex flex-col gap-3">
      <Heading id="judul-mulai" size="card">
        Mau mulai dari mana?
      </Heading>
      <ul className="grid grid-cols-1 gap-px border border-border bg-border sm:grid-cols-2 xl:grid-cols-4">
        {ITEMS.map(({ href, icon: Icon, title, text }) => (
          <li key={href} className="bg-canvas">
            <Link
              href={withFilterQuery(href, params)}
              className="group flex h-full items-center gap-3 p-4 transition-colors duration-150 hover:bg-surface-subtle"
            >
              <Icon className="size-5 shrink-0 text-accent" aria-hidden />
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="font-bold tracking-wide uppercase">{title}</span>
                <span className="text-caption text-ink-muted">{text}</span>
              </span>
              <ArrowRight className="size-4 shrink-0 text-ink-muted transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-ink" aria-hidden />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
