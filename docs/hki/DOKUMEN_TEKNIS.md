# DOKUMEN TEKNIS

### Dokumen teknis

#### Spesifikasi perangkat pengembangan
Laptop yang digunakan dalam pembuatan dan pengembangan sistem mempunyai spesifikasi perangkat keras sebagai berikut:
1. Processor Intel® Core™ i5-12600H (16 CPUs), ~2.7GHz
2. Memory 24576MB RAM (24 GB RAM)
3. Intel® Iris® Xe Graphics / Dedicated Graphics
4. SSD NVMe 512 GB

sedangkan software atau perangkat lunak penunjang pada laptop sebagai berikut:
1. Sistem Operasi Windows 11 Home / Pro 64-bit
2. Node.js v22.13.0 (LTS) & npm 10.x
3. Visual Studio Code
4. Next.js 15 (React 19), TypeScript 5.x, Tailwind CSS
5. SQLite (`node:sqlite` Native Mode WAL) & MapLibre GL JS

---

#### Arsitektur sistem pemantauan maritim
Arsitektur sistem pemantauan maritim Indonesia Fishing Watch beserta interaksi antarkomponennya ditunjukkan pada gambar arsitektur di bawah ini, yang menggambarkan alur perolehan data maritim, pemrosesan antrean kerja latar belakang (*background worker*), hingga pemanfaatannya oleh pengguna akhir. 

Proses dimulai dari satelit penginderaan jauh dan stasiun penerima maritim (AIS kapal, radar SAR Sentinel-1, sensor radiasi malam VIIRS, dan data oseanografi Copernicus) yang bertindak sebagai sumber data primer di laut. Data aliran aktivitas kapal tersebut dihimpun dan dinormalisasi melalui *Data Ingestion Layer* dan API publik maritim terpercaya. Data yang masuk kemudian diverifikasi kontrak skemanya oleh modul validasi sistem sebelum disimpan ke dalam basis data transaksional SQLite berkinerja tinggi. 

Ketika pengguna melakukan permintaan analisis wilayah atau komparasi periode, subsistem *Inference & Analysis Engine* bersama *Asynchronous Background Worker* mengeksekusi kalkulasi agregasi spasial kuantil (grid 0,1 derajat), deteksi anomali pergerakan kapal, serta korelasi oseanografi secara terisolasi tanpa membebani server utama. Antarmuka pengguna (*User Interface*) berbasis Next.js dan MapLibre GL menyajikan hasil olahan dalam bentuk peta spasial dinamis, grafik statistik tren, profil kapal, serta modul pencatatan temuan investigasi (*findings log*). Dengan demikian, arsitektur ini membentuk siklus yang menghubungkan sumber observasi laut dengan pengguna akhir (peneliti, analis, dan administrator) melalui pengolahan data maritim yang sistematis, akuntabel, dan terintegrasi.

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
│  │  - Role-Based Access Control (Viewer/Analyst/Admin)││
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
│  (Peneliti Kelautan, Analis Pengawasan IUU, Pengambil Kebijakan)│
└────────────────────────────────────────────────────────┘
```
*(Gambar diagram arsitektur sistem)*

---

#### Cara instalasi / pemasangan

##### Lokal

1. **Ekstrak file zip aplikasi**  
   Ekstrak file `indonesia-fishing-watch.zip` ke dalam direktori kerja komputer Anda.  
   *(Tempatkan screenshot folder hasil ekstrak di File Explorer di sini)*

2. **Masuk ke dalam aplikasi Visual Studio Code**  
   Buka aplikasi Visual Studio Code, pada menu **File** pilih **Open Folder...**, lalu pilih folder proyek aplikasi.  
   *(Tempatkan screenshot Visual Studio Code terbuka di sini)*

3. **Buka terminal terintegrasi**  
   Pada menu **Terminal**, pilih **New Terminal** (atau gunakan pintasan tombol `Ctrl + \``).  
   *(Tempatkan screenshot terminal aktif di VS Code di sini)*

4. **Instalasi paket dependensi**  
   Ketikkan perintah instalasi paket pada terminal:  
   ```bash
   npm install
   ```
   Tunggu hingga proses instalasi selesai.  
   *(Tempatkan screenshot proses instalasi npm install selesai di sini)*

5. **Pengaturan variabel lingkungan (Environment)**  
   Salin file konfigurasi contoh `.env.example` menjadi `.env.local` dengan perintah:  
   ```bash
   cp .env.example .env.local
   ```
   Tentukan akun awal administrator pada file `.env.local` (email, nama, kata sandi).  
   *(Tempatkan screenshot file .env.local di sini)*

6. **Inisialisasi basis data dan admin**  
   Jalankan perintah pembuatan akun administrator awal:  
   ```bash
   npm run seed:admin
   ```
   *(Tempatkan screenshot output inisialisasi basis data di terminal di sini)*

7. **Menjalankan server aplikasi**  
   Ketikkan perintah berikut untuk menjalankan server aplikasi web:  
   ```bash
   npm run dev
   ```
   *(Tempatkan screenshot terminal menampilkan `Ready in ... http://localhost:3000` di sini)*

8. **Menjalankan background worker**  
   Buka terminal baru (split terminal), kemudian jalankan background worker:  
   ```bash
   npm run worker
   ```
   *(Tempatkan screenshot terminal worker berjalan di sini)*

9. **Membuka aplikasi di browser**  
   Buka peramban web (Google Chrome / Microsoft Edge), akses alamat `http://localhost:3000`, lalu masuk ke dalam sistem.  
   *(Tempatkan screenshot tampilan halaman login dan dasbor utama aplikasi di sini)*

---

##### Hosting / Deployment Online

1. **Persiapan server produksi (Linux Ubuntu)**  
   Clone repositori ke dalam server lalu lakukan instalasi dan kompilasi sistem:  
   ```bash
   git clone [url-repositori-ifw] /opt/ifw
   cd /opt/ifw
   npm install --production
   npm run build
   ```

2. **Pemasangan layanan sistem latar belakang (Systemd Service)**  
   Salin konfigurasi service dan aktifkan layanan web dan worker:  
   ```bash
   sudo cp deploy/ifw-web.service /etc/systemd/system/
   sudo cp deploy/ifw-worker.service /etc/systemd/system/
   sudo systemctl daemon-reload
   sudo systemctl enable --now ifw-web ifw-worker
   ```
   *(Tempatkan screenshot status layanan systemd aktif di terminal Linux di sini)*

3. **Publikasi online melalui Tailscale Funnel / Nginx**  
   Jalankan fitur Tailscale Funnel untuk meneruskan akses aman port 3000 ke internet secara terenkripsi HTTPS:  
   ```bash
   tailscale funnel 3000 on
   ```
   *(Tempatkan screenshot akses aplikasi via domain publik di peramban di sini)*
