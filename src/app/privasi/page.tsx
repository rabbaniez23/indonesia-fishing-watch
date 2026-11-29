import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { landingFont } from "@/components/landing/fonts";

export const metadata: Metadata = {
  title: "Kebijakan Privasi · Indonesia Fishing Watch",
  description: "Data apa yang disimpan Indonesia Fishing Watch tentang pengguna, untuk apa, dan cara menghapusnya.",
};

/** Halaman publik; alamatnya didaftarkan di Google Auth Platform (Branding → Privacy policy). */
export default function PrivacyPage() {
  return (
    <main className={`${landingFont.variable} min-h-dvh bg-black font-[family-name:var(--font-landing)] text-white`}>
      <div className="mx-auto flex max-w-[760px] flex-col gap-10 px-5 py-16 sm:px-8 md:py-24">
        <header className="flex flex-col gap-4">
          <Link href="/" className="text-xs font-bold tracking-[0.14em] text-white/70 uppercase hover:text-white">
            ← Indonesia Fishing Watch
          </Link>
          <h1 className="text-4xl leading-none font-bold tracking-tight uppercase sm:text-5xl">Kebijakan Privasi</h1>
          <p className="text-sm font-light text-white/60">Berlaku sejak 29 November 2026</p>
          <p className="leading-relaxed font-light text-white/85">
            Indonesia Fishing Watch (IFW) adalah platform riset pemantauan aktivitas kapal di laut Indonesia yang dikembangkan
            bersama Universitas Pendidikan Indonesia. Halaman ini menjelaskan data pengguna yang kami simpan dan cara kami
            memakainya.
          </p>
        </header>

        <Section title="Data yang kami simpan">
          <ul className="list-disc space-y-2 pl-5">
            <li>
              <strong>Akun:</strong> nama, alamat email, peran (Pengguna atau Admin), dan tanggal akun dibuat.
            </li>
            <li>
              <strong>Kata sandi:</strong> hanya dalam bentuk hash satu arah (scrypt). Kata sandi asli tidak pernah disimpan.
            </li>
            <li>
              <strong>Masuk dengan Google:</strong> nama, alamat email, dan ID akun Google Anda. Kami tidak menerima kata sandi
              Google, kontak, file, atau data Google lain.
            </li>
            <li>
              <strong>Keamanan:</strong> waktu percobaan masuk (berhasil atau gagal) untuk mencegah tebak-sandi, serta catatan
              aktivitas penting seperti masuk, keluar, dan perubahan data riset.
            </li>
            <li>
              <strong>Isi yang Anda buat:</strong> catatan, laporan, dan berkas riset yang Anda simpan di platform.
            </li>
          </ul>
        </Section>

        <Section title="Untuk apa data dipakai">
          <p>
            Data di atas hanya dipakai untuk mengenali Anda saat masuk, menjaga keamanan akun, dan menjalankan fitur platform.
            Kami tidak menjual data, tidak memakainya untuk iklan, dan tidak membagikannya kepada pihak lain kecuali diwajibkan
            hukum.
          </p>
        </Section>

        <Section title="Cookie">
          <p>
            Kami hanya memakai cookie yang diperlukan: cookie sesi agar Anda tetap masuk (berlaku 7 hari), dan cookie sementara
            selama proses masuk dengan Google (berlaku 10 menit). Tidak ada cookie pelacak atau analitik.
          </p>
        </Section>

        <Section title="Penyimpanan dan keamanan">
          <p>
            Data disimpan di server milik tim riset di Indonesia. Lalu lintas ke situs ini melewati jaringan Cloudflare dan
            selalu terenkripsi (HTTPS).
          </p>
        </Section>

        <Section title="Hak Anda">
          <p>
            Anda dapat mengubah nama dan kata sandi kapan saja di halaman Profil. Untuk meminta salinan data atau penghapusan
            akun, hubungi Admin platform atau tim riset melalui bagian{" "}
            <Link href="/#kontak" className="underline underline-offset-4 hover:text-white">
              Kontak
            </Link>
            . Akun yang dihapus tidak dapat dipulihkan.
          </p>
        </Section>

        <Section title="Perubahan kebijakan">
          <p>Bila kebijakan ini berubah, tanggal di bagian atas halaman akan diperbarui.</p>
        </Section>
      </div>
    </main>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-xl font-bold tracking-wide uppercase">{title}</h2>
      <div className="leading-relaxed font-light text-white/85">{children}</div>
    </section>
  );
}
