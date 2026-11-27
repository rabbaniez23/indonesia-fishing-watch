# BUKU MANUAL DAN DESKRIPSI TEKNIS SISTEM
## LAMPIRAN PERMOHONAN HAK CIPTA PROGRAM KOMPUTER

---

### IDENTITAS CIPTAAN

- **Judul Program Komputer** : **Indonesia Fishing Watch (IFW): Platform Pemantauan, Analisis Spasial, dan Deteksi Aktivitas Kapal Perikanan Berbasis Data Geospasial WPP-RI**
- **Institusi Pemegang Hak Cipta** : **Universitas Pendidikan Indonesia (UPI)**
- **Tim Peneliti / Pencipta** : [Nama-Nama Anggota Tim Peneliti / Pengembang]
- **Tahun Riset & Pengembangan** : 2026
- **Kategori Ciptaan** : Program Komputer (Perangkat Lunak Sistem Informasi Geospasial & Analisis Data Maritim)

---

## 1. DESKRIPSI UMUM DAN LATAR BELAKANG RISET

### 1.1 Latar Belakang
Indonesia sebagai negara kepulauan terbesar di dunia memiliki 11 Wilayah Pengelolaan Perikanan Negara Republik Indonesia (WPP-NRI) dan Zona Ekonomi Eksklusif (ZEE) yang sangat luas. Pengawasan terhadap aktivitas kapal penangkapan ikan (*fishing effort*), kapal berbendera asing maupun domestik, serta kepatuhan wilayah tangkap menghadapi kendala geografis yang masif.

**Indonesia Fishing Watch (IFW)** dikembangkan sebagai platform riset komputasi maritim berbasis data spasial dan kecerdasan analitik. Platform ini menyediakan sistem pemantauan kapal, analisis usaha penangkapan ikan (*apparent fishing effort*), deteksi anomali rute/perjalanan kapal, visualisasi grid geospasial resolusi 0,1 derajat, serta pencatatan audit temuan maritim (*findings management*) yang dapat diverifikasi oleh analis kelautan dan pemangku kepentingan.

### 1.2 Tujuan dan Manfaat Ciptaan
1. **Analisis Berbasis Bukti:** Menyajikan data aktivitas kapal maritim yang tervalidasi dengan *provenance* (jejak sumber data) yang jelas.
2. **Visualisasi Spasial Resolusi Tinggi:** Memetakan intensitas penangkapan ikan di seluruh WPP-RI (WPP 571 hingga 718) menggunakan poligon batas resmi (Shapefile).
3. **Mekanisme Antrean Asinkron (Worker Queue):** Memproses permintaan analitik bervolume besar secara terisolasi tanpa membebani performa antarmuka pengguna web.
4. **Kolaborasi & Audit Investigasi:** Memfasilitasi analis kelautan dalam menandai, mencatat, dan membagikan temuan anomali kapal atau sel wilayah laut tertentu secara persisten.

---

## 2. SPESIFIKASI TEKNIS SISTEM

| Komponen | Spesifikasi / Teknologi | Keterangan |
| :--- | :--- | :--- |
| **Arsitektur Utama** | Monolit Modern (Web Server + Asynchronous Background Worker) | Next.js App Router (Full-Stack TypeScript) |
| **Bahasa Pemrograman** | TypeScript / JavaScript (Node.js Environment) | Standar ECMAScript & Type Safety tinggi |
| **Kerangka Kerja UI** | Next.js (React 19) + Tailwind CSS | Desain responsif, adaptif mobile, & performa tinggi |
| **Mesin Pemetaan (GIS)** | MapLibre GL JS | Rendering vektor & raster peta spasial interaktif |
| **Basis Data Utama** | SQLite (`node:sqlite` Native) dengan mode WAL | Transaksional, cepat, terisolasi, dan mudah dideploy |
| **Sistem Antrean** | In-Process Lease-based Job Queue | Mekanisme lock, deduplikasi, dan pemulihan failover |
| **Keamanan & Autentikasi** | RBAC (Role-Based Access Control) & Session Cookies | Enkripsi Scrypt, Hash SHA-256, CSRF Origin Guard |
| **Standar Geometri** | GeoJSON, Shapefile (SHP/SHX), Proyeksi WGS84 | Integrasi 11 WPP-NRI & Poligon ZEE IDN (MRGID 8492) |

---

## 3. ARSITEKTUR PERANGKAT LUNAK DAN ALIRAN DATA

```
┌────────────────────────────────────────────────────────────────────────┐
│                        ANTARMUKA PENGGUNA (WEB)                        │
│  (Next.js App Router, Tailwind CSS, MapLibre GL, Komponen Visualisasi) │
└────────────────────────────────────┬───────────────────────────────────┘
                                     │ HTTP / Server Actions (Origin Guard)
                                     ▼
┌────────────────────────────────────────────────────────────────────────┐
│                        LAYER APLIKASI & KEAMANAN                       │
│      - Middleware & Proxy Guard (`src/proxy.ts`, `src/lib/api/guard.ts`)│
│      - Kontrol Akses Berperan: Tamu Publik, User, dan Admin CMS       │
│      - Scrypt Password Hashing & SHA-256 Session Vault                 │
└──────────────────┬─────────────────────────────────┬───────────────────┘
                   │                                 │
                   ▼ Transaksi Cepat                 ▼ Antrean Asinkron
┌──────────────────────────────────┐   ┌─────────────────────────────────┐
│     BASIS DATA UTAMA (SQLITE)    │   │      BACKGROUND WORKER TASK     │
│ - Tabel Users, Sessions, Findings│   │ - Konsumsi Job Antrean          │
│ - Tabel Datasets, Source Fetches │   │ - Integrasi API Global Data     │
│ - Tabel Reports & Provenance Data│◄──┤ - Agregasi Grid Spasial 0,1°    │
│ - Layer Geometri WPP-RI & ZEE    │   │ - Penyimpanan Immutable Hasil   │
└──────────────────────────────────┘   └─────────────────────────────────┘
```

### 3.1 Alur Pemrosesan Job & Konsistensi Data
1. Pengguna meminta kalkulasi analitik maritim pada rentang tanggal dan area tertentu.
2. Server web mengecek apakah hasil laporan serupa yang berumur kurang dari 6 jam sudah tersedia di cache database.
3. Apabila belum ada, sebuah job analitik dibuat dengan status `pending` di antrean database.
4. Background worker mengklaim (*lease*) job tersebut secara aman dengan proteksi konkurensi (*locking*).
5. Data diproses, diagregasi ke grid kuantil spasial, dan disimpan sebagai catatan *immutable* (tidak dapat diubah) lengkap dengan informasi versi dataset dan waktu pengambilan.
6. Halaman web memuat hasil akhir secara instan tanpa mengalami *timeout* jaringan.

---

## 4. MODUL DAN FITUR UTAMA PROGRAM

### 4.1 Modul Dasbor & Ringkasan Indikator Kunci (KPI)
- Menampilkan 4 KPI utama pemantauan maritim: Estimasi Jam Operasi Penangkapan Ikan (*Apparent Fishing Hours*), Jumlah Deteksi Radar SAR, Jumlah Kapal Teridentifikasi, dan Kunjungan Pelabuhan.
- Visualisasi perbandingan periode (analisis tren harian dan perbandingan dua rentang waktu).

### 4.2 Modul Peta Interaktif & Grid Geospasial
- Layer interaktif berbasis MapLibre GL yang memuat batas 11 WPP-NRI resmi Republik Indonesia.
- Visualisasi grid *apparent fishing effort* dengan pewarnaan legenda kuantil (*quantile classification*).
- Panel inspeksi detail sel: Mengklik sel koordinat 0,1° menampilkan rincian intensitas aktivitas, komposisi bendera kapal, dan riwayat pengamatan.

### 4.3 Modul Direktori & Profil Kapal (*Vessel Tracking*)
- Pencarian kapal berdasarkan Nama Kapal, nomor identitas maritim (MMSI), atau nomor IMO.
- Profil mendalam kapal: Detail bendera negara, jenis alat tangkap, riwayat pergerakan, dan log kunjungan pelabuhan yang teramati.

### 4.4 Modul Analisis Pelabuhan (*Port Intelligence*)
- Agregasi kunjungan kapal per pelabuhan maritim di Indonesia.
- Metrik frekuensi singgah dan profil armada yang berlabuh.

### 4.5 Modul Manajemen Temuan Investigasi (*Findings Log*)
- Memungkinkan tim analis mencatat kejanggalan atau anomali maritim langsung dari sel peta atau profil kapal.
- Log catatan bersifat *append-only* dengan penjaga versi (*version guard*) dan hierarki hak akses untuk memastikan integritas data audit.

### 4.6 Modul Pelaporan & Ekspor Spasial
- Pembuatan paket laporan ekspor dalam format CSV dan arsip ZIP berstruktur metadata lengkap.
- Tampilan ramah cetak (*print-friendly view*) untuk keperluan dokumentasi akademik dan laporan dinas resmi.

---

## 5. PANDUAN PENGGUNAAN SISTEM (USER MANUAL)

### 5.1 Kebutuhan Lingkungan Perangkat Keras dan Lunak
- **Server / Perangkat Pengembang:**
  - Processor: 2 Core CPU atau lebih
  - RAM: Minimal 4 GB (Disarankan 8 GB)
  - Penyimpanan: Minimal 2 GB ruang kosong
  - Sistem Operasi: Linux (Ubuntu 22.04+), macOS, atau Windows 10/11
  - Lingkungan Runtime: Node.js versi 20 LTS atau lebih baru

### 5.2 Langkah Instalasi dan Menjalankan Sistem
1. Ekstrak kode sumber aplikasi.
2. Buka terminal pada direktori proyek dan jalankan perintah instalasi dependensi:
   ```bash
   npm install
   ```
3. Konfigurasikan variabel lingkungan dengan menyalin berkas contoh:
   ```bash
   cp .env.example .env.local
   ```
4. Lakukan inisialisasi akun Administrator:
   ```bash
   npm run seed:admin
   ```
5. Jalankan server aplikasi web:
   ```bash
   npm run dev
   ```
6. Buka terminal kedua untuk menjalankan pemrosesan latar belakang (*worker*):
   ```bash
   npm run worker
   ```
7. Buka peramban (*browser*) dan akses alamat: `http://localhost:3000`.

### 5.3 Prosedur Operasional Pengguna
1. **Registrasi & Masuk ke Sistem (Login):** Pengguna dapat melakukan registrasi mandiri (*self-registration*) untuk membuat akun Pengguna (*User*), lalu masuk menggunakan email dan kata sandi. Pengguna tamu dapat melihat Beranda dan Dokumentasi secara terbuka.
2. **Navigasi Halaman Utama:** Pengguna disajikan ringkasan indikator maritim nasional pada periode berjalan.
3. **Eksplorasi Peta:** Pilih menu **Peta**, aktifkan layer WPP yang dikehendaki, gunakan tombol kontrol zoom untuk menelusuri sel grid perairan.
4. **Membuat Catatan Temuan:** Klik pada kapal atau sel tertentu, pilih tombol **Simpan ke Temuan**, isi catatan analisis dan tentukan status peninjauan.
5. **Ekspor Data:** Buka menu **Laporan**, tentukan rentang tanggal observasi, klik **Unduh Laporan** untuk memperoleh berkas ZIP data terverifikasi.

---

## 6. PENUTUP DAN PERNYATAAN ORISINALITAS

Perangkat lunak **Indonesia Fishing Watch (IFW)** ini dirancang dan dibangun secara mandiri oleh tim peneliti **Universitas Pendidikan Indonesia** untuk mendukung kemajuan riset sains data maritim, tata kelola sumber daya kelautan Indonesia, serta pelestarian lingkungan bahari berkelanjutan. Seluruh struktur arsitektur kode sumber, komponen antarmuka, dan sistem pengolahan basis data yang dilampirkan merupakan karya cipta asli.
