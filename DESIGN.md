# DESIGN.md — Design System Indonesia Fishing Watch

Dokumen ini merekam design system **landing page publik** (`/`) seperti yang sudah ada di kode, bukan rencana. Semua nilai diambil dari:

- `src/components/landing/LandingHero.tsx` (titik masuk analisis)
- `LandingPage.tsx`, `LandingNavbar.tsx`, `LandingLogo.tsx`, `LandingData.tsx`, `LandingFeatures.tsx`, `LandingZones.tsx`, `LandingTeam.tsx`, `LandingFaq.tsx`, `LandingContact.tsx`, `LandingFooter.tsx`
- primitif bersama: `landing-ui.tsx`, `landing-motion.tsx`, `landing.css`, `fonts.ts`
- aset: `public/landing/*`, `public/team/*`, `src/data/landing/wpp-dots.json`, `scripts/landing/*`

> **Cakupan.** Dokumen ini adalah **acuan desain untuk seluruh halaman**: landing (`/`) dan aplikasi (`/overview`, `/map`, dst.). `Design_System_Pemantauan_Maritim_Indonesia.md` (tema terang hijau–putih, Inter) **tidak berlaku lagi** untuk tampilan; aturan non-visualnya (states, microcopy, aksesibilitas, batas data) tetap dipakai sampai dipindahkan ke sini.
>
> Implementasi aplikasi: token di `src/app/globals.css` (nama token lama dipertahankan, nilainya mengikuti dokumen ini) dan komponen di `src/components/ui/`. Landing masih memakai konstanta sendiri di `src/components/landing/landing-ui.tsx`.

---

## 1. Karakter visual dalam satu kalimat

Laut senja yang gelap dan sunyi, tipografi kondensasi kapital yang besar dan dingin, garis tegas tanpa sudut membulat, satu aksen amber yang diambil dari cahaya kapal malam VIIRS, dan gerak yang pelan.

Ciri utama:

1. **Hitam sebagai kanvas.** Semua bagian berlatar `#000`; foto dan ilustrasi selalu luruh ke hitam di tepinya.
2. **Monokrom + satu aksen.** Putih dengan tingkat opasitas, abu dingin untuk judul, dan amber `#D08A3E` hanya untuk penanda data.
3. **Kotak tajam.** Radius 0 dan tanpa shadow. Kedalaman dibuat dengan gradien, opasitas, dan border tipis.
4. **Kapital di mana-mana.** Hampir semua teks tampil uppercase lewat CSS, ditulis sentence case di sumber.
5. **Rata kiri dan mepet tepi.** Tidak ada container dengan lebar maksimum; satu garis tepi kiri di semua bagian.

---

## 2. Color palette

### 2.1 Warna dasar

| Peran | Nilai | Dipakai di |
| --- | --- | --- |
| **Background / canvas** | `#000000` (`bg-black`) | Wrapper `LandingPage`, semua `<section>`, footer |
| **Surface alternatif** | `#0A1218` | Hanya bagian Tim (`LandingTeam`): hitam kebiruan untuk memisahkan ritme |
| **Display (judul)** | `#C8CCD0` | `TITLE` di `landing-ui.tsx`: h1 hero dan semua h2 bagian |
| **Foreground utama** | `#FFFFFF` (`text-white`) | Teks default, h3, angka statistik, ikon aktif |
| **Accent (data)** | `#D08A3E` | Border atas kartu sumber, label peran sumber, kode WPP aktif, titik dan jalur WPP aktif di peta, hover pertanyaan FAQ |
| **Inverse (hover/aktif)** | latar `#FFF` + teks `#000` | Hover semua tombol dan kartu, tombol WPP aktif, `::selection` |

Amber `#D08A3E` dipilih karena senada dengan pendaran oranye pada `viirs-night-v1.webp`. Artinya amber = "ini data/deteksi", bukan warna brand umum.

### 2.2 Skala opasitas putih (teks)

| Opasitas | Peran | Contoh |
| --- | --- | --- |
| `white` (100%) | Primer: judul kecil, angka, tombol | h3, `<dd>`, `AccessLink` |
| `white/90` | Lead hero | Paragraf pengantar hero |
| `white/85` | Lead bagian, body utama | `SectionIntro`, deskripsi sumber, jawaban FAQ, link navbar |
| `white/80` | Body sekunder | Deskripsi fitur, keterangan WPP, link sumber footer, hint "Gulir" |
| `white/75` | Muted: label statistik, peran anggota tim | `<dt>`, peran di `LandingTeam` |
| `white/70` | Caption: disclaimer, copyright, keterangan latar | Paragraf "inisiatif riset independen", © footer |
| `white/60` | Inisial anggota tanpa foto (sebelum hover) | `LandingTeam` |

Saat ini ada enam tingkat (90/85/80/75/70/60) yang selisihnya tipis. Untuk komponen baru, pakai **tiga**: `white` (primer), `white/85` (body), `white/70` (muted/caption).

### 2.3 Garis dan permukaan transparan

| Peran | Nilai | Contoh |
| --- | --- | --- |
| Divider dekoratif | `border-white/25` | Border kartu fitur, `border-y` statistik, garis FAQ, `border-t` panel WPP |
| Border kontrol (idle) | `border-white/45` – `/60` | Tombol WPP idle (`/45`), `AccessLink` (`/60`) |
| Border kontrol (kuat) | `border-white/70` – `/80` | Kartu hero (`2px /70`), logo IFW (`/80`) |
| Border foto/avatar | `border-white/40` → `border-white` saat hover | Kotak foto tim |
| Rule (aksen garis) | `bg-white/75` | `Rule`, `RevealRule` |
| Surface kartu tipis | `bg-white/[0.04]` → hover `bg-white/[0.09]` | Kartu sumber data |
| Surface kartu foto | `bg-white/5` | Kotak avatar tim |
| Scrim di atas foto | `bg-black/35` (kartu hero), `bg-black/75` (kartu fitur) | Supaya teks terbaca di atas foto |
| Navbar setelah hero | `bg-black/90` | `LandingNavbar` |

### 2.4 Gradien overlay

- **Hero:** `linear-gradient(to bottom, rgb(0 0 0/.55) 0%, rgb(0 0 0/.08) 30%, rgb(0 0 0/.1) 50%, rgb(0 0 0/.85) 100%)`. Atas digelapkan untuk navbar, bawah digelapkan untuk judul.
- **SectionPhoto:** `linear-gradient(to bottom, #000 0%, rgb(0 0 0/.2) 26%, rgb(0 0 0/.2) 70%, #000 100%)`. Foto luruh penuh ke hitam di atas dan bawah, jadi sambungan antarbagian tidak terlihat.
- **Peta VIIRS:** `mask-image: linear-gradient(to bottom, black 70%, transparent)`.

### 2.5 Kontras (dihitung terhadap `#000`)

| Pasangan | Rasio kira-kira | Status |
| --- | --- | --- |
| `#FFFFFF` / hitam | 21 : 1 | AAA |
| `#C8CCD0` / hitam | ≈ 13 : 1 | AAA |
| `white/70` (≈ `#B3B3B3`) / hitam | ≈ 10 : 1 | AAA |
| `#D08A3E` / hitam | ≈ 7,4 : 1 | AAA untuk teks normal |
| `white/45` (border kontrol) / hitam | ≈ 4,4 : 1 | Lolos 3 : 1 non-teks |
| `white/25` (divider) / hitam | ≈ 2 : 1 | Hanya dekoratif, jangan jadi satu-satunya batas kontrol |
| `#D08A3E` / putih | ≈ 2,8 : 1 | **Gagal**: amber tidak boleh di atas putih |

---

## 3. Typography

### 3.1 Font

- **Roboto Condensed** (Google, self-host via `next/font`), bobot **300 / 400 / 700**, variabel `--font-landing`, `display: swap`. Dipasang di wrapper `LandingPage` lewat `font-[family-name:var(--font-landing)]`.
- Hanya satu keluarga font. Tidak ada serif, monospace, atau font display kedua.
- Bobot dipakai berpasangan: **700 untuk judul/label**, **300 untuk body/lead**. Bobot 400 hanya untuk label "ringan" (`!font-normal`) dan subjudul logo.

### 3.2 Skala

| Token (usulan) | Ukuran | Line-height | Bobot | Tracking | Case | Warna | Dipakai di |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `display` | `clamp(3.25rem, min(10vw, 13svh), 7.25rem)` (52–116 px) | `0.94` | 700 | `-0.01em` | UPPER | `#C8CCD0` | h1 hero, h2 semua bagian (`TITLE`) |
| `stat-xl` | `clamp(1.75rem, 3.2vw, 2.75rem)` (28–44 px) | `1` | 700 | normal | — | white | Jumlah deteksi WPP |
| `stat-lg` | `clamp(1.5rem, 3vw, 2.25rem)` (24–36 px) | `1` | 700 | normal | — | white | Angka statistik `LandingData` |
| `h3-lg` | `text-2xl` (24 px) | tight | 700 | `wide` | UPPER | white | Nama sumber data, nama WPP |
| `h3` | `text-xl` (20 px) | normal | 700 | `wide` | UPPER | white | Judul kartu fitur, logo "IFW" (dengan tracking `0.2em`) |
| `h4` | `text-lg` (18 px) | tight | 700 | `wide` | UPPER | white | Nama anggota tim, pertanyaan FAQ |
| `lead` | `text-base` (16 px) | `relaxed` (hero: `snug`) | 300 | `wide` | UPPER | `white/85`–`/90` | Pengantar hero & `SectionIntro`, maks `60ch` |
| `body` | `text-base` (16 px) | `relaxed` | 300 | normal | Sentence | `white/80`–`/85` | Deskripsi kartu, jawaban FAQ (maks `68ch`) |
| `small` | `text-sm` (14 px) | `relaxed` | 300 | normal | Sentence | `white/70`–`/80` | Disclaimer (maks `70ch`), copyright, keterangan WPP |
| `label` | `text-xs` (12 px) | — | 700 | `0.14em` | UPPER | white / amber | `LABEL`: navbar, tombol, label peran, "Gulir" |
| `label-light` | `text-xs` (12 px) | snug | 300 | `wider` | UPPER | `white/70`–`/75` | Label statistik, keterangan latar VIIRS |
| `eyebrow` | `text-xs` → `sm:text-sm` | — | 700 | `0.08em` → `sm:0.14em` | UPPER | white | Satu baris di atas judul hero |
| `micro` | `10–13px` | tight | 300/700 | `wide(r)` | UPPER | white | Kartu hero di mobile, subjudul logo (9 px) |

Aturan tambahan:

- **Angka** selalu `tabular-nums` dan diformat `Intl.NumberFormat("id-ID")` (pemisah ribuan titik).
- **Judul display** bisa dipecah manual dengan `<br />` ("Indonesia / Fishing / Watch", "Asal data / & metode").
- Paragraf memakai `text-pretty` di hero; lebar baris dibatasi dengan `max-w-[60ch]`/`[68ch]`/`[70ch]`.
- Di layar pendek (`max-height: 560px`) eyebrow dan lead hero disembunyikan supaya judul dan tombol tetap muat.

---

## 4. Spacing

### 4.1 Gutter horizontal (`WRAP`)

`w-full px-5 sm:px-8 lg:px-12` → **20 / 32 / 48 px**. Dipakai di setiap bagian, navbar, dan footer. Konten melebar penuh; satu-satunya batas lebar adalah grid kartu hero (`max-w-[860px]`, di tengah) dan batas `ch` pada paragraf.

### 4.2 Ritme vertikal

| Konteks | Nilai |
| --- | --- |
| Padding bagian standar | `py-24 md:py-32` (96 / 128 px) |
| Bagian Kontak | `py-28` + `min-h-[85svh]`, isi di tengah vertikal |
| Hero | `h-[340svh]` (panjang scroll) dengan panggung `sticky h-svh`; isi `pb-[clamp(2.5rem,7svh,4.5rem)]` |
| Offset anchor | `scroll-mt-20` (80 px, tinggi navbar); kartu sumber `scroll-mt-24` |
| Antar blok dalam bagian | `gap-14` (56 px) atau `gap-16` (64 px); kolom kiri Zones `gap-10` |
| `SectionIntro` | judul → `gap-7` (28 px) → rule → `gap-6` (24 px) → lead |
| Hero intro | `gap-6` antara eyebrow, judul, rule, lead, tombol |

### 4.3 Grid dan komponen

| Elemen | Gap / padding |
| --- | --- |
| Kartu fitur | `gap-3` (12 px), padding `p-6` |
| Kartu sumber | `gap-5` (20 px), padding `p-6 md:p-7` |
| Kartu hero | `gap-2 sm:gap-6`, padding `px-2 py-4 sm:py-6` |
| Statistik `<dl>` | `gap-x-6 gap-y-8`, `py-8` di antara `border-y` |
| Tim | `gap-x-6 gap-y-10` |
| Tombol utama (`AccessLink`) | `px-5 py-3.5`; versi compact `px-3 py-2` |
| Tombol WPP | `px-3 py-2`, antar tombol `gap-2` |
| Baris FAQ | `py-5` summary, `pb-6` jawaban |
| Isi kartu (vertikal) | `gap-3` |

Skala yang dipakai adalah kelipatan 4 px dari Tailwind: 4·8·12·16·20·24·28·32·40·48·56·64·96·128.

---

## 5. Border radius

**Radius = 0 untuk semua elemen.** Tombol, kartu, chip WPP, kotak foto tim, logo IFW, dan menu semuanya bersudut tajam.

Pengecualian yang disengaja:

- `rounded-full` pada cincin putih logo UPI, karena logonya bundar.
- Titik peta WPP (`strokeLinecap="round"`) dan penanda pusat WPP (`<circle>`), karena itu bentuk data, bukan bentuk UI.

---

## 6. Shadow dan elevasi

**Tidak ada `box-shadow` atau `text-shadow` di landing.** Elevasi dan keterbacaan dibuat dengan:

1. Gradien gelap di atas foto (§2.4).
2. Scrim `bg-black/35`–`/75` di balik kartu yang menimpa foto.
3. Border putih transparan.
4. Inversi warna (putih penuh) untuk status hover/aktif.
5. Lapisan: foto `absolute inset-0`, isi `relative`, navbar `fixed z-50`, logo footer `z-10`.

---

## 7. Animasi dan transisi

### 7.1 Prinsip

- **Pelan dan sekali jalan.** Reveal hanya terjadi saat elemen pertama kali masuk layar (`IntersectionObserver`, lalu `disconnect`).
- **Gerak mengikuti scroll, bukan waktu**, untuk hal besar (hero, foto latar).
- **Selalu ada jalur `prefers-reduced-motion`.** Setiap animasi punya fallback statis (`motion-reduce:*`, cek `matchMedia`, atau `@media (prefers-reduced-motion: no-preference)`).
- **Progressive enhancement.** `landing-drift` hanya aktif bila `animation-timeline: view()` didukung; selain itu foto diam.

### 7.2 Katalog

| Nama | Mekanisme | Nilai |
| --- | --- | --- |
| **Hero scroll-scrub** | Canvas menggambar 231 frame WebP (12 fps) sesuai progres scroll section 340svh | Pelembutan `current += (target − current) × 0.2`; set gambar `d` (2400 px) atau `m` (810 px, potret); DPR maks 1.5; 6 worker memuat frame dari renggang ke rapat (48→16→8→4→2→1); koneksi save-data/2G berhenti di langkah 4 |
| Hero: intro keluar | `smoothstep(0.42, 0.60)` | opasitas 1 → 0, lalu `visibility: hidden` |
| Hero: kartu masuk | `smoothstep(0.66, 0.84)` | opasitas 0 → 1, `translateY(24px → 0)` |
| Hero: hint "Gulir" | `smoothstep(0, 0.06)` | hilang di awal scroll |
| **Reveal** | `transition-[opacity,translate]` | `translate-y-7` (28 px) → 0, `opacity 0 → 1`, **700 ms ease-out**; threshold 0.15, `rootMargin` bawah −6% |
| Stagger | `transitionDelay` | 70 ms (FAQ), 90 ms (statistik, tim), 100 ms × kolom (fitur), 120 ms (sumber), 150–250 ms untuk lead/aksi setelah judul |
| **RevealTitle** | teks naik dari balik `overflow-hidden` | `translate-y-full → 0`, **900 ms `cubic-bezier(0.2, 0.7, 0.2, 1)`** |
| **RevealRule** | garis memanjang dari kiri | `scale-x-0 → 100`, `origin-left`, 700 ms ease-out, delay 200 ms |
| **CountUp** | rAF | 1100 ms, ease-out cubic `1 − (1 − t)³`; bergulir dari nilai lama saat WPP berganti |
| **landing-drift** | CSS scroll-driven animation | `translateY(−7% → 7%)`, `scale(1.16)`, `animation-timeline: view()` |
| **landing-pulse** | CSS keyframes | opasitas 0.55 ↔ 0.9, 2.6 s ease-in-out infinite, stagger 180 ms per titik |
| Peta WPP muncul | transisi opasitas | 500 ms, stagger 90 ms per WPP; penanda menyusul +500 ms |
| Penanda WPP aktif | transisi atribut `r` | 9 → 16, 300 ms |
| Hover inversi | `transition-colors` | default Tailwind 150 ms (tombol), 300 ms (kartu fitur) |
| Hover ikon | `scale-110` + warna | 300 ms |
| Hover foto tim | `grayscale → 0`, `scale-105` | 500 ms |
| Hover panah eksternal | `translate-x-0.5 -translate-y-0.5` | default |
| Navbar | `bg-transparent → bg-black/90` setelah hero lewat (`bottom < 90px`) | 300 ms |
| FAQ chevron | `rotate-180` saat `open` | 300 ms |

---

## 8. Pola layout section

### 8.1 Urutan halaman dan ritme latar

| # | Bagian | `id` | Latar | Pola |
| --- | --- | --- | --- | --- |
| — | Navbar | — | transparan → `black/90` | fixed, logo IFW + UPI kiri, link kanan |
| 1 | Hero | `beranda` | frame video + gradien | sticky scroll-scrub, isi di bawah kiri |
| 2 | Asal data & metode | `data` | hitam + peta VIIRS kanan atas | intro, caption latar, strip 4 statistik, 3 kartu sumber, disclaimer |
| 3 | Di dalam platform | `fitur` | hitam + foto `riak` (70%) | intro, grid kartu 1/2/3 kolom |
| 4 | 11 WPP | `wilayah` | hitam polos | 2 kolom 5fr/8fr: intro + chip + panel angka / peta titik SVG |
| 5 | Tim riset | `tim` | `#0A1218` | intro + logo UPI (justify-between), grid 2/3/6 kolom |
| 6 | FAQ | `faq` | hitam polos | 2 kolom 4fr/8fr, intro kiri `sticky top-28`, accordion kanan |
| 7 | Kontak | `kontak` | hitam + foto `cakrawala` (95%) | intro + tombol, tinggi 85svh |
| — | Footer | — | hitam + ilustrasi ombak | logo + link sumber + ©; di `lg` mengambang kanan atas di atas ombak |

Ritme: bagian berfoto dan bagian polos bergantian. Bagian Tim memakai `#0A1218` sebagai jeda warna.

### 8.2 Kerangka standar sebuah bagian

```tsx
<section id="…" className="relative scroll-mt-20 overflow-hidden bg-black py-24 md:py-32">
  <SectionPhoto src="/landing/….webp" opacity="opacity-70" />   {/* opsional */}
  <div className={`${WRAP} relative flex flex-col gap-14`}>
    <SectionIntro title="Judul">Satu kalimat pengantar.</SectionIntro>
    {/* isi: grid kartu / strip angka / dua kolom */}
  </div>
</section>
```

`SectionIntro` selalu sama: **judul display → rule 56×6 px → lead uppercase**, satu garis tepi kiri.

### 8.3 Grid yang dipakai

- Kartu: `grid gap-3 sm:grid-cols-2 lg:grid-cols-3` atau `gap-5 md:grid-cols-3`.
- Statistik: `grid-cols-2 md:grid-cols-4` diapit `border-y border-white/25`, label di bawah angka (`flex-col-reverse` pada `dt`/`dd`).
- Dua kolom asimetris di `lg`: `minmax(0,5fr)_minmax(0,8fr)` atau `minmax(0,4fr)_minmax(0,8fr)`. Kolom kiri = teks/kontrol, kanan = visual/isi panjang.
- Kartu hero selalu 3 kolom, juga di mobile (ukuran teks yang mengecil).

### 8.4 Komponen inti

| Komponen | Anatomi |
| --- | --- |
| `AccessLink` (CTA tunggal) | Border 1 px `white/60`, `LABEL`, teks + `ArrowRight` 16 px; hover inversi. Label "Masuk" / "Buka platform" sesuai sesi |
| Kartu fitur | Border `white/25`, `bg-black/75`, ikon 28 px → h3 → body; hover seluruh kartu jadi putih |
| Kartu sumber | Border atas 2 px amber, `bg-white/[0.04]`, label amber → h3 → body (`flex-1`) → link "Situs sumber ↗" |
| Kartu hero | Border 2 px `white/70`, `bg-black/35`, ikon tengah, judul + sumber, teks rata tengah |
| Chip WPP | Border `white/45`; aktif = putih penuh; `aria-pressed` |
| Avatar tim | Kotak `aspect-square`, border `white/40`; foto grayscale atau inisial |
| Accordion FAQ | `<details name="faq-landing">` (hanya satu terbuka), garis `white/25`, chevron |
| `LandingLogo` | Kotak berborder: "IFW" besar + garis + "Indonesia Fishing Watch" 9 px |
| `UpiMark` | Logo bundar dengan cincin putih + nama universitas (opsional) |

---

## 9. Ikon dan gambar

### 9.1 Ikon

- **Pustaka:** `lucide-react` saja, gaya outline.
- **Dua ketebalan:**
  - `strokeWidth={1.1}` untuk ikon ilustratif besar (`size-7`–`size-9`): `Ship`, `Satellite`, `Waves`, ikon fitur dari `NAV_ITEMS`.
  - `strokeWidth={1.5}` untuk ikon UI (`size-4`–`size-6`): `ArrowRight`, `ArrowUpRight`, `ChevronDown`, `Menu`, `X`.
- Arti tetap: `ArrowRight` = masuk ke platform; `ArrowUpRight` = tautan keluar (`target="_blank"`); `ChevronDown` = buka/tutup.
- Ikon dekoratif selalu `aria-hidden`; label teks selalu ada di sebelahnya.
- Ikon fitur diambil langsung dari menu aplikasi (`NAV_ITEMS`) supaya landing tidak menyimpang dari isi platform.

### 9.2 Fotografi

- **Subjek:** laut dari udara (drone) saat senja: kapal kargo di alur pelabuhan, riak air, cakrawala. Tidak ada orang yang menjadi fokus, tidak ada stok foto kantor/laptop.
- **Grading:** desaturasi (`saturation=0.62`, `contrast=1.04`, `brightness=-0.015` di `build_hero_frames.py`), palet slate kebiruan dengan langit hangat pucat, bayangan pekat.
- **Komposisi:** objek di sepertiga kanan/tengah, sepertiga bawah gelap untuk tempat judul. Di layar potret frame digeser naik 21% supaya kapal tidak tertimpa judul.
- **Integrasi:** foto selalu luruh ke hitam (gradien/mask), opasitas 50–95%, bergerak pelan (`landing-drift`).
- **Etika:** nama dan logo di lambung kapal stok disamarkan (median blur), karena kapal itu bukan objek pemantauan.
- Foto latar dekoratif: `alt=""` + `aria-hidden`.

### 9.3 Gambar data

- `viirs-night-v1.webp` adalah **data asli** (sebaran deteksi kapal malam VIIRS), bukan ilustrasi. Selalu beri caption periode di dekatnya ("Latar: sebaran deteksi kapal malam VIIRS, 2012–2026", periode diambil dari `viirsMeta`).
- Peta WPP adalah **titik 0,5° yang dibangkitkan dari GeoJSON WPP** (`build-assets.mjs`), digambar sebagai SVG path; aktif = amber, lainnya putih 42%.
- Visual data memakai amber; visual dekoratif memakai monokrom.

### 9.4 Ilustrasi

- Satu ilustrasi: ombak gaya ukiran monokrom abu di footer (`ombak-v1.webp`, latar sudah dibuang jadi transparan). Gaya ini hanya untuk penutup halaman.

### 9.5 Potret tim

- Kotak persegi, `object-top`, **grayscale** dan berwarna saat hover. Anggota tanpa foto memakai inisial dua huruf.

### 9.6 Teknis aset

- Format WebP; `next/image` dengan `unoptimized` (aset sudah dioptimasi saat build).
- **Nama berversi** (`-v1`, `-v2`, `hero-v2/`) karena di-cache permanen: ganti isi = naikkan versi.
- Frame pertama hero dimuat sebagai `<img fetchPriority="high">` (LCP) dan sebagai fallback tanpa JavaScript/animasi.

---

## 10. Tone copywriting

### 10.1 Suara

- **Bahasa Indonesia baku yang lugas**, setara laporan riset untuk publik. Tidak ada jargon pemasaran ("revolusioner", "terdepan", "solusi").
- **Faktual dan jujur soal batas.** Contoh: "Tidak. Banyak kapal, terutama kapal kecil, tidak mengirim sinyal AIS." dan "…tidak menggantikan sistem pemantauan resmi."
- **Kalimat pendek, satu gagasan.** Lead bagian cukup satu kalimat. Body kartu satu sampai dua kalimat.
- **Kata kerja sederhana:** memantau, melihat, menganalisis, menyimpan, mengunduh.
- **Sebut sumber dan cara kerja:** "diambil lewat API", "diperbarui manual", "sekitar 4–5 hari setelah kejadian".

### 10.2 Konvensi

| Hal | Aturan | Contoh |
| --- | --- | --- |
| Case di sumber | Sentence case; kapital dibuat CSS | `"Di dalam platform"` → tampil DI DALAM PLATFORM |
| Judul bagian | 1–3 kata, kata benda | "Tim riset", "FAQ", "Kontak", "11 WPP" |
| CTA | 1–2 kata, kata kerja | "Masuk", "Buka platform", "Situs sumber", "Gulir" |
| Nama sumber | Nama resmi berbahasa Inggris | Global Fishing Watch, Copernicus Marine, VIIRS Boat Detection |
| Istilah teknis | Dipakai apa adanya lalu dijelaskan | AIS, VIIRS, WPP, "jam penangkapan" vs "jam keberadaan" |
| Angka | Format `id-ID`, rentang dengan en dash | "12.345", "2017–2025", "4–5 hari" |
| Pertanyaan FAQ | Pertanyaan nyata pengguna, dijawab dengan "Ya."/"Tidak."/"Bukan." di awal bila bisa | "Apakah datanya bisa diunduh?" → "Ya. …" |
| Afiliasi | Selalu tegaskan independen dari GFW | "…tidak berafiliasi dengan atau mewakili Global Fishing Watch" |
| Komentar kode | Bahasa Indonesia, menjelaskan *alasan* | "Bagian bawah logo berwarna hitam, jadi diberi cincin putih…" |

---

## 11. Aksesibilitas yang sudah menjadi bagian sistem

- Fokus: `FOCUS` = `focus-visible:outline-2 outline-offset-2 outline-white`, dipasang di setiap elemen interaktif.
- Semua animasi punya fallback reduced-motion; hero berubah jadi gambar statis setinggi layar.
- Kontrol pemilih WPP memakai `role="group"`, `aria-pressed`, dan panel hasil `aria-live="polite"`.
- Peta SVG memakai `role="img"` + `aria-label`.
- Menu mobile memakai `aria-expanded` dan label "Buka menu"/"Tutup menu".
- Hierarki heading: satu `h1` (hero), `h2` per bagian (`RevealTitle`), `h3` untuk kartu.

---

## 12. Do & Don't

### Warna

| ✅ Do | ❌ Don't |
| --- | --- |
| Pakai `bg-black` untuk bagian baru; `#0A1218` hanya bila perlu jeda ritme. | Jangan pakai latar putih, abu terang, atau hijau tema lama (`#166534`, `#B7E34B`) di halaman mana pun. |
| Pakai `#D08A3E` hanya untuk hal yang berkaitan dengan data: deteksi, wilayah aktif, label sumber. | Jangan pakai amber untuk tombol CTA, background besar, atau teks di atas putih (kontras 2,8 : 1). |
| Pakai inversi putih/hitam untuk hover dan status aktif. | Jangan tambah warna hover baru (biru, hijau, gradien). |
| Batasi teks ke `white`, `white/85`, `white/70`. | Jangan pakai `white/25` atau lebih tipis untuk teks atau satu-satunya batas tombol. |

### Tipografi

| ✅ Do | ❌ Don't |
| --- | --- |
| Pakai `TITLE`/`SectionIntro` untuk setiap judul bagian baru. | Jangan buat ukuran judul display baru atau judul bagian yang lebih kecil dari `display`. |
| Pasangkan bobot 700 (judul, label) dengan 300 (body, lead). | Jangan pakai bobot 500/600 atau font kedua (Inter tidak dipakai lagi). |
| Tulis sentence case di JSX; biarkan `uppercase` yang mengapitalkan. | Jangan mengetik teks dalam KAPITAL di sumber; pembaca layar dan terjemahan jadi aneh. |
| Body dan jawaban panjang tetap sentence case (bukan uppercase). | Jangan meng-uppercase paragraf lebih dari dua baris. |
| Batasi paragraf ke `60–70ch` dan pakai `tabular-nums` untuk angka. | Jangan biarkan paragraf melebar penuh di layar lebar. |

### Bentuk, spacing, elevasi

| ✅ Do | ❌ Don't |
| --- | --- |
| Biarkan semua sudut tajam (radius 0). | Jangan pakai `rounded-*` di tombol, kartu, atau chip. |
| Buat kedalaman dengan border tipis, scrim, dan gradien. | Jangan pakai `shadow-*`, `drop-shadow`, glassmorphism, atau `backdrop-blur`. |
| Pakai `WRAP` dan `py-24 md:py-32` untuk setiap bagian. | Jangan bungkus konten dengan `max-w-7xl mx-auto` atau padding sendiri; garis tepi kiri akan pecah. |
| Rata kiri; kolom asimetris `4–5fr / 8fr` untuk teks + visual. | Jangan memusatkan judul bagian (kecuali grid kartu hero yang memang di tengah). |
| Beri `scroll-mt-20` pada setiap bagian yang punya `id`. | Jangan menambah anchor navbar tanpa `id` yang cocok. |

### Gerak

| ✅ Do | ❌ Don't |
| --- | --- |
| Bungkus isi baru dengan `Reveal` (stagger 70–120 ms) dan judul dengan `RevealTitle`. | Jangan pakai bounce, spring, rotasi, atau parallax berbasis JavaScript baru. |
| Sediakan fallback `motion-reduce:` untuk setiap animasi. | Jangan membuat isi yang tidak terlihat bila animasi dimatikan atau JavaScript gagal. |
| Pertahankan durasi 700–900 ms untuk masuk, 150–500 ms untuk hover. | Jangan animasikan ulang setiap kali elemen keluar-masuk layar. |
| Naikkan versi folder (`hero-v3`) bila frame hero diganti. | Jangan menimpa file aset dengan nama yang sama; cache permanen akan menyajikan versi lama. |

### Ikon dan gambar

| ✅ Do | ❌ Don't |
| --- | --- |
| Pakai `lucide-react` outline, stroke 1.1 (ilustratif) atau 1.5 (UI). | Jangan campur pustaka ikon lain, ikon filled, atau emoji. |
| Pakai foto laut senja yang didesaturasi dan luruhkan ke hitam. | Jangan pakai foto cerah, berwarna jenuh, atau stok "tim di kantor". |
| Samarkan nama/nomor kapal di foto stok. | Jangan menampilkan kapal yang bisa dikenali seolah-olah kapal itu sedang dipantau. |
| Beri caption sumber dan periode pada setiap gambar data. | Jangan memakai visual data (peta VIIRS, titik WPP) sebagai hiasan tanpa keterangan, atau membuat "data" palsu sebagai dekorasi. |
| `alt=""` + `aria-hidden` untuk foto dekoratif; `alt` deskriptif untuk logo dan potret. | Jangan memberi alt teks panjang pada latar dekoratif. |

### Copywriting

| ✅ Do | ❌ Don't |
| --- | --- |
| Tulis kalimat pendek dan faktual: apa datanya, dari mana, seberapa sering diperbarui. | Jangan klaim "real-time", "semua kapal terpantau", atau "resmi". |
| Sebut keterbatasan secara terang (AIS tidak lengkap, VIIRS tanpa identitas). | Jangan menyiratkan afiliasi dengan Global Fishing Watch atau pemerintah. |
| CTA berupa kata kerja 1–2 kata. | Jangan memakai CTA bertele-tele ("Klik di sini untuk mulai menjelajah…"). |
| Ambil label fitur dari `NAV_ITEMS` agar sama dengan aplikasi. | Jangan menulis ulang nama menu secara berbeda di landing. |

---

## 13. Aplikasi: pemetaan token dan palet data

Token aplikasi (`globals.css`) memakai nama lama dengan nilai DESIGN.md:

| Token | Nilai | Peran |
| --- | --- | --- |
| `canvas` | `#000000` | Latar halaman |
| `surface` | `#0A1218` | Panel, sidebar, kartu solid |
| `surface-subtle` | `#121A20` | Hover, header tabel |
| `ink` / `ink-muted` | `#FFFFFF` / `#B3B3B3` | Teks utama / sekunder |
| `display` | `#C8CCD0` | Judul halaman |
| `border` / `border-control` | `#404040` / `#8C8C8C` | Divider / batas kontrol (≥ 3:1) |
| `primary` / `inverse` | `#FFFFFF` / `#000000` | Aksi = inversi putih–hitam |
| `primary-soft` | `#1C2329` | Latar item terpilih |
| `accent` | `#D08A3E` | Data dan wilayah aktif; bukan tombol |
| radius, shadow | `0`, `none` | Semua sudut tajam, tanpa bayangan dan blur |
| font | Roboto Condensed 300/400/700 | `--font-app` di `src/app/layout.tsx` |

Status (sukses/info/peringatan/galat) memakai versi terang di atas latar gelap. Tombol, tab, badge, dan judul memakai gaya `label` / judul kapital (§3.2).

**Palet data dikecualikan dari aturan monokrom.** Layer peta dan grafik perlu dibedakan satu sama lain, jadi ramp data tetap berwarna: GFW penangkapan (hijau-lime), kehadiran (toska), radar SAR (oranye), VIIRS (magenta), oseanografi (per variabel). Ramp `-dark` dipakai di basemap gelap (bawaan). Warna data hanya untuk data, tidak untuk UI.

### 13.1 Anatomi halaman aplikasi

Semua halaman aplikasi memakai urutan yang sama, supaya pemula selalu tahu di mana mencari sesuatu:

```
Topbar:   [Judul halaman]          [Filter global: WPP 711 · 1–30 Okt ▾]  [Akun]
Sub-tab:  (hanya Panduan & Kelola) Panduan | Data GFW | Data VIIRS | …
──────────────────────────────────────────────────────────────────────
Judul + satu kalimat "halaman ini untuk apa"         PageHeader
Tab halaman (opsional, satu baris)                  PageTabs
Catatan data (satu kotak terlipat)                  DataNotes
Isi utama: jawaban sederhana dulu (angka, grafik)   MetricCard, Card
▸ Untuk peneliti (terlipat)                         ForResearchers
Sumber data (sekali, di bawah)                      PageSources
```

Aturan:

- **Sidebar maksimal ±9 menu, tanpa kelompok yang bisa dilipat.** Bagian yang punya banyak halaman (Panduan, Kelola) jadi satu menu; halamannya tampil sebagai sub-tab di bawah topbar.
- **Satu filter wilayah & periode, di topbar.** Halaman tidak memasang `FilterBar` sendiri. Halaman yang memakai filter global diberi `filter` di `nav-items.ts`; tautan sidebar ke halaman yang membaca `region`/`from`/`to` membawa filter aktif (`readsFilter`).
- **Maksimal satu baris tab per halaman**, selalu `PageTabs` (berbasis URL). Jangan menumpuk tab dan baris chip pemilih.
- **Catatan tentang data selalu digabung** dalam `DataNotes`. Peringatan dan info dilipat jadi satu kotak; hanya galat yang tampil terbuka.
- **Isi lanjutan selalu di "Untuk peneliti"** (uji statistik, tabel lengkap, metodologi). Di atasnya harus sudah ada kesimpulan dalam bahasa sehari-hari.
- **Sumber data sekali per halaman** lewat `PageSources`, bukan "Sumber data" di setiap kartu. Badge status per kartu (gagal, hasil tersimpan) tetap boleh karena mengubah cara membaca angka itu.

## 14. Catatan temuan (belum diubah)

Hal-hal yang ditemukan saat analisis. **Belum ada kode yang diubah**; ini daftar kandidat perapian.

1. **Amber tidak punya token.** `#D08A3E` ditulis langsung di `LandingData.tsx` (2×), `LandingZones.tsx` (konstanta `ACCENT` + 1 kelas), dan `LandingFaq.tsx`. Begitu pula `#C8CCD0` (`TITLE`) dan `#0A1218`. Usul: CSS variable `--landing-accent`, `--landing-display`, `--landing-surface-alt` di `landing.css`.
2. **`Rule` dan `RevealRule` menduplikasi gaya** (`h-1.5 w-14 bg-white/75`). Bila ukuran rule berubah, dua tempat harus diubah.
3. **Enam tingkat opasitas teks** (§2.2) dengan selisih 5%. Usul diringkas ke tiga.
4. **Tracking eyebrow hero** `0.08em` di mobile, berbeda dari `LABEL` (`0.14em`).
5. **`!font-normal` (important) di atas `LABEL`** dipakai di Tim dan Footer. Lebih rapi bila ada konstanta `LABEL_LIGHT`.
6. **Teks 10 px** pada nama sumber di kartu hero mobile. Masih terbaca di atas `bg-black/35`, tetapi ini ukuran terkecil di halaman selain subjudul logo 9 px.
7. **Penamaan VIIRS tidak seragam:** "Satelit VIIRS" (kartu hero) vs "VIIRS Boat Detection" (kartu sumber, footer).
8. **`ombak-v1.webp` masih memuat watermark "rawpixel"** di kiri bawah ilustrasi. Perlu dicek lisensinya dan dipakai versi tanpa watermark.
9. **`CONTACT_EMAIL` masih kosong**, jadi bagian Kontak hanya menampilkan tombol Masuk.
10. Satu-satunya pemakaian amber sebagai warna **hover** ada di pertanyaan FAQ; di tempat lain hover selalu inversi putih. Perlu diputuskan apakah ini pengecualian yang disengaja.
