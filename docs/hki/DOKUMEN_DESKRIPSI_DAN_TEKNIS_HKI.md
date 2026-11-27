# DOKUMEN DESKRIPSI DAN TEKNIS CIPTAAN PROGRAM KOMPUTER
## DIREKTORAT JENDERAL KEKAYAAN INTELEKTUAL (DJKI) KEMENKUMHAM RI

---

### Deskripsi
**Indonesia Fishing Watch (IFW): Platform Pemantauan, Analisis Spasial, dan Deteksi Aktivitas Kapal Perikanan Berbasis Data Geospasial WPP-RI.**  
Indonesia Fishing Watch (IFW) merupakan aplikasi sistem informasi geospasial dan analitik maritim cerdas yang ditujukan untuk membantu pemantauan dan penelitian aktivitas perikanan tangkap di Indonesia. Aplikasi ini dirancang untuk memenuhi kebutuhan peneliti kelautan, analis pengawasan perikanan, serta pemangku kebijakan dalam mengawasi 11 Wilayah Pengelolaan Perikanan Negara Republik Indonesia (WPP-NRI) dan Zona Ekonomi Eksklusif (ZEE). Melalui integrasi data sistem pelacakan otomatis (AIS), deteksi satelit Synthetic Aperture Radar (SAR), penginderaan satelit malam hari (VIIRS), serta dinamika oseanografi, IFW mampu memvisualisasikan estimasi jam penangkapan ikan (*apparent fishing effort*), memetakan sel grid perairan terpadat, menelusuri profil dan riwayat kapal, serta mendeteksi indikasi anomali aktivitas di laut. Fitur-fitur tersebut tidak hanya membantu analis mengidentifikasi pola penangkapan ikan secara objektif, tetapi juga memudahkan pencatatan temuan lapangan yang terverifikasi dan pembuatan laporan data spasial berbasis bukti (*evidence-based*). IFW dapat diakses secara terstruktur berdasarkan peran pengguna, sehingga menciptakan lingkungan analisis maritim yang kolaboratif, modern, dan mendukung tata kelola sumber daya perikanan nasional yang berkelanjutan.

---

### Dokumen teknis

#### Spesifikasi perangkat pengembangan
Laptop yang digunakan dalam pembuatan dan pengembangan sistem mempunyai spesifikasi perangkat keras sebagai berikut:
1. **Processor**: 12th Gen Intel® Core™ i5-12600H (16 CPUs), ~2.7GHz
2. **Memory**: 24 GB RAM (24576 MB RAM)
3. **GPU**: Intel® Iris® Xe Graphics / Dedicated Graphics Card
4. **Storage**: SSD NVMe 512 GB

sedangkan software atau perangkat lunak penunjang pada laptop sebagai berikut:
1. **Sistem Operasi**: Windows 11 Home / Pro 64-bit
2. **Runtime Environment**: Node.js v22.13.0 (LTS) & npm 10.x
3. **Code Editor / IDE**: Visual Studio Code
4. **Framework & Bahasa**: Next.js 15 (React 19), TypeScript 5.x, Tailwind CSS
5. **Mesin Basis Data & Mesin Peta**: SQLite (`node:sqlite` Native Mode WAL) & MapLibre GL JS

---

#### Arsitektur sistem pemantauan maritim
Arsitektur sistem **Indonesia Fishing Watch (IFW)** beserta interaksi antarkomponennya ditunjukkan pada diagram di bawah ini, yang menggambarkan alur perolehan data maritim, pemrosesan antrean kerja latar belakang (*background worker*), hingga pemanfaatannya oleh pengguna akhir (*analis, peneliti, dan administrator*). 

Proses dimulai dari satelit penginderaan jauh dan stasiun penerima maritim (AIS kapal, radar SAR Sentinel-1, sensor radiasi malam VIIRS, dan sensor oseanografi Copernicus) yang bertindak sebagai sumber data primer di laut. Data aliran aktivitas kapal tersebut dihimpun dan dinormalisasi melalui *Data Ingestion Layer* dan API publik maritim terpercaya. Data yang masuk kemudian diverifikasi kontrak skemanya oleh modul validasi sistem sebelum disimpan ke dalam basis data transaksional SQLite berkinerja tinggi. 

Ketika pengguna melakukan permintaan analisis wilayah atau komparasi periode, subsistem *Inference & Analysis Engine* bersama *Asynchronous Background Worker* mengeksekusi kalkulasi agregasi spasial kuantil (grid 0,1 derajat), deteksi anomali gerak kapal, serta korelasi oseanografi secara terisolasi tanpa membebani server utama. Antarmuka pengguna (*User Interface*) berbasis Next.js dan MapLibre GL menyajikan hasil olahan dalam bentuk peta spasial dinamis, grafik statistik tren, profil kapal, serta modul pencatatan temuan investigasi (*findings log*). Dengan demikian, arsitektur ini membentuk siklus terpadu yang menghubungkan sumber observasi laut dengan pengguna akhir melalui sistem komputasi data maritim yang akuntabel, terverifikasi, dan efisien.

```
┌────────────────────────────────────────────────────────┐
│             SUMBER DATA MARITIM & SATELIT              │
│ (AIS Kapal, Radar Sentinel-1 SAR, Satelit VIIRS, SST)  │
└───────────────────────────┬────────────────────────────┘
                            │
                            ▼ Aliran Data Mentah & Normalisasi
┌────────────────────────────────────────────────────────┐
│           LAPISAN DATA & KONTRAK VALIDASI              │
│       - Data Contract Check & Schema Validator         │
│       - Poligon 11 WPP-NRI & ZEE Indonesia (Shapefile) │
└───────────────────────────┬────────────────────────────┘
                            │
                            ▼
┌────────────────────────────────────────────────────────┐
│        SISTEM INTI INDONESIA FISHING WATCH             │
│                                                        │
│  ┌────────────────────────┐    ┌────────────────────┐  │
│  │ Basis Data Terstruktur │    │ Background Worker  │  │
│  │ (SQLite Native WAL)    │◄──►│ & Job Queue Lease  │  │
│  │ - Provenance Metadata  │    │ - Agregasi Kuantil │  │
│  │ - Hasil Olahan Spasial │    │ - Deduplikasi Job  │  │
│  │ - Log Audit Temuan     │    │ - Failover 4Wings  │  │
│  └───────────┬────────────┘    └─────────┬──────────┘  │
│              │                           │             │
│              ▼                           ▼             │
│  ┌──────────────────────────────────────────────────┐  │
│  │            MESIN ANALISIS & KEAMANAN             │  │
│  │  - Kontrol Akses Berperan (Publik / User / Admin)│  │
│  │  - Scrypt Password Vault & Session Guard (CSRF)  │  │
│  │  - Inference Spasial & Komparasi Antar-WPP       │  │
│  └───────────────────────────┬──────────────────────┘  │
└──────────────────────────────┼─────────────────────────┘
                               │
                               ▼
┌────────────────────────────────────────────────────────┐
│              ANTARMUKA PENGGUNA (WEB UI)               │
│  (Next.js App Router, MapLibre GL, Dasbor Interaktif)  │
└───────────────────────────┬────────────────────────────┘
                            │
                            ▼ Interaksi & Pemanfaatan Data
┌────────────────────────────────────────────────────────┐
│                     PENGGUNA AKHIR                     │
│  - Tamu Publik: Akses Terbatas (Beranda & Metodologi)  │
│  - Pengguna (User): Peta Pantau, Analitik & Temuan     │
│  - Administrator: Pengelolaan CMS, Dataset, & Sistem   │
└────────────────────────────────────────────────────────┘
```

---

#### Cara instalasi / pemasangan

##### A. Pemasangan Lokal (Development / Pengujian)

1. **Ekstrak berkas repositori proyek**  
   Ekstrak berkas arsip `indonesia-fishing-watch.zip` (atau lakukan clone melalui Git) ke dalam direktori kerja laptop Anda.  
   *(Tempatkan tangkapan layar folder hasil ekstraksi di sini)*  
   `[Gambar: Tampilan folder proyek indonesia-fishing-watch di File Explorer]`

2. **Membuka proyek di Visual Studio Code**  
   Buka editor Visual Studio Code, klik menu **File** $\rightarrow$ **Open Folder...**, lalu pilih folder `indonesia-fishing-watch`.  
   *(Tempatkan tangkapan layar VS Code terbuka di sini)*  
   `[Gambar: Jendela Visual Studio Code dengan struktur file proyek]`

3. **Membuka Terminal Terintegrasi**  
   Buka terminal di VS Code melalui menu **Terminal** $\rightarrow$ **New Terminal** (atau gunakan pintasan tombol `Ctrl + \``).  
   `[Gambar: Terminal PowerShell aktif di Visual Studio Code]`

4. **Instalasi Dependensi Proyek**  
   Ketikkan perintah berikut pada terminal lalu tekan Enter untuk mengunduh semua pustaka penunjang:  
   ```bash
   npm install
   ```
   Tunggu hingga proses instalasi paket dependensi selesai dengan status sukses.  
   `[Gambar: Proses npm install selesai di terminal]`

5. **Konfigurasi Berkas Lingkungan (*Environment Variables*)**  
   Salin berkas template `.env.example` menjadi `.env.local` dengan perintah:  
   ```bash
   cp .env.example .env.local
   ```
   Buka berkas `.env.local` dan tentukan kredensial awal administrator sistem:  
   ```env
   ADMIN_EMAIL=admin@upi.edu
   ADMIN_NAME="Administrator Riset UPI"
   ADMIN_PASSWORD=KataSandiAman123!
   ```

6. **Inisialisasi Database Administrator**  
   Jalankan skrip migrasi dan pembuatan akun administrator pertama dengan perintah:  
   ```bash
   npm run seed:admin
   ```
   `[Gambar: Output inisialisasi basis data dan admin di terminal]`

7. **Menjalankan Server Aplikasi Web**  
   Ketik perintah berikut untuk menjalankan server aplikasi pada mode lokal:  
   ```bash
   npm run dev
   ```
   Server aplikasi web akan aktif dan siap menerima permintaan pada port 3000 (`http://localhost:3000`).  
   `[Gambar: Server Next.js aktif menampilkan http://localhost:3000 di terminal]`

8. **Menjalankan Background Worker (Terminal Terpisah)**  
   Buka jendela terminal baru (**Split Terminal**) berdampingan dengan server web, lalu ketik perintah:  
   ```bash
   npm run worker
   ```
   Layanan worker akan mulai memantau dan memproses antrean kalkulasi data analitik maritim.  
   `[Gambar: Worker asinkron berjalan siap memproses antrean]`

9. **Mengakses Aplikasi Melalui Peramban Web**  
   Buka Google Chrome atau Microsoft Edge, ketik alamat `http://localhost:3000`, lalu masukkan email dan kata sandi admin yang telah dikonfigurasi.  
   `[Gambar: Tampilan halaman login dan dasbor utama Indonesia Fishing Watch]`

---

##### B. Deployment / Pemasangan Online (Server / Cloud)

1. **Persiapan Server Produksi (Linux Ubuntu 22.04 LTS)**  
   Siapkan server VPS / cloud dengan Node.js 20+ terpasang, lalu clone repositori proyek:  
   ```bash
   git clone [url-repositori-ifw] /opt/ifw
   cd /opt/ifw
   npm install --production
   npm run build
   ```

2. **Konfigurasi Layanan Sistem Latar Belakang (Systemd Services)**  
   Salin berkas unit layanan web dan worker dari folder `deploy/` ke direktori layanan sistem Linux:  
   ```bash
   sudo cp deploy/ifw-web.service /etc/systemd/system/
   sudo cp deploy/ifw-worker.service /etc/systemd/system/
   sudo systemctl daemon-reload
   sudo systemctl enable --now ifw-web ifw-worker
   ```
   `[Gambar: Status kedua layanan systemd berstatus active (running)]`

3. **Publikasi Aman via Tailscale Funnel / Reverse Proxy Nginx**  
   Untuk akses jaringan terenkripsi atau demo daring instan tanpa IP publik statis, aktifkan fitur Tailscale Funnel:  
   ```bash
   tailscale funnel 3000 on
   ```
   Aplikasi kini dapat diakses secara publik dan aman oleh seluruh anggota tim peneliti melalui domain HTTPS resmi.  
   `[Gambar: Tampilan platform Indonesia Fishing Watch aktif secara online melalui peramban]`
