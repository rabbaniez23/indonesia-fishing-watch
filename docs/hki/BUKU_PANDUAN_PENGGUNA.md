# PANDUAN PENGGUNA (USER GUIDE)
## INDONESIA FISHING WATCH (IFW)
### Platform Pemantauan, Analisis Spasial, dan Deteksi Aktivitas Kapal Perikanan Berbasis Data Geospasial WPP-RI

---

**Institusi Pemilik Hak Cipta:**  
Universitas Pendidikan Indonesia (UPI)  
Jl. Dr. Setiabudi No. 229, Kota Bandung, Jawa Barat 40154  

**Kategori Ciptaan:** Program Komputer  
**Versi Sistem:** 1.0  
**Tahun Rilis:** 2026  

---

## DAFTAR ISI

1. [BAB I: PENDAHULUAN](#bab-i-pendahuluan)
   - 1.1 Tentang Indonesia Fishing Watch (IFW)
   - 1.2 Tujuan dan Manfaat Sistem
   - 1.3 Tingkatan Peran Pengguna (User Roles)
2. [BAB II: PERSYARATAN SISTEM & AKSES AWAL](#bab-ii-persyaratan-sistem--akses-awal)
   - 2.1 Kebutuhan Perangkat dan Peramban
   - 2.2 Prosedur Masuk Sistem (Login)
   - 2.3 Kebijakan Keamanan dan Penguncian Akun
3. [BAB III: ANATOMI NAVIGASI & KONTROL UTAMA](#bab-iii-anatomi-navigasi--kontrol-utama)
   - 3.1 Bilah Samping (Sidebar) Adaptif
   - 3.2 Bilah Atas (Topbar) dan Jejak Lokasi (Breadcrumb)
   - 3.3 Filter Global (Pilihan WPP & Rentang Waktu)
4. [BAB IV: PANDUAN PENGOPERASIAN MODUL PANTAU](#bab-iv-panduan-pengoperasian-modul-pantau)
   - 4.1 Modul Ringkasan (Overview Dashboard)
   - 4.2 Modul Peta Geospasial Interaktif
   - 4.3 Modul Direktori dan Profil Kapal
   - 4.4 Modul Intelijen Kunjungan Pelabuhan
5. [BAB V: PANDUAN PENGOPERASIAN MODUL ANALISIS](#bab-v-panduan-pengoperasian-modul-analisis)
   - 5.1 Statistik Aktivitas & Komparasi Tren
   - 5.2 Analisis Deteksi Satelit VIIRS (Kapal Malam)
   - 5.3 Pemantauan Parameter Oseanografi Laut
6. [BAB VI: PANDUAN MODUL HASIL KERJA (KOLABORASI & AUDIT)](#bab-vi-panduan-modul-hasil-kerja-kolaborasi--audit)
   - 6.1 Pencatatan dan Manajemen Temuan Investigasi
   - 6.2 Pembuatan dan Pengunduhan Laporan Data (CSV/ZIP)
7. [BAB VII: PANDUAN MODUL KELOLA (CMS & ADMINISTRATOR)](#bab-vii-panduan-modul-kelola-cms--administrator)
   - 7.1 Manajemen Dataset Riset (Unggah CSV / GeoJSON)
   - 7.2 Pembuat Lapisan Peta Kustom (Custom Map Layers)
   - 7.3 Publikasi Artikel Riset & Dokumentasi Ilmiah
   - 7.4 Penambahan Catatan Analisis & Peringatan Pengawasan
   - 7.5 Manajemen Pengguna dan Log Audit Aktivitas
8. [BAB VIII: TANYA JAWAB & PEMECAHAN MASALAH (FAQ)](#bab-viii-tanya-jawab--pemecahan-masalah-faq)

---

## BAB I: PENDAHULUAN

### 1.1 Tentang Indonesia Fishing Watch (IFW)
**Indonesia Fishing Watch (IFW)** adalah platform sistem informasi geospasial dan analitik maritim berbasis web yang dikembangkan oleh tim peneliti Universitas Pendidikan Indonesia (UPI). Sistem ini dirancang untuk memantau, memetakan, serta menganalisis aktivitas armada kapal perikanan di 11 Wilayah Pengelolaan Perikanan Negara Republik Indonesia (WPP-NRI 571 hingga 718) serta Zona Ekonomi Eksklusif (ZEE) Indonesia.

Sistem mengintegrasikan data Sistem Identifikasi Otomatis (AIS), radar satelit Synthetic Aperture Radar (SAR), penginderaan malam hari satelit VIIRS, serta data oseanografi Copernicus Marine secara terpadu.

### 1.2 Tujuan dan Manfaat Sistem
1. **Dukungan Kebijakan Berbasis Bukti:** Menyediakan data spasial terverifikasi untuk membantu pengambil keputusan dalam pengelolaan perikanan berkelanjutan.
2. **Efisiensi Pengawasan Maritim:** Mendeteksi anomali pergerakan kapal, potensi transshipment ilegal, dan konsentrasi usaha penangkapan ikan (*apparent fishing effort*).
3. **Riset Multidisiplin Mandiri:** Memudahkan tim peneliti non-IT dalam mengunggah data survei mandiri dan membuat peta tematik tanpa memerlukan keahlian koding.

### 1.3 Tingkatan Peran Pengguna (User Roles)
Sistem menerapkan kontrol akses berbasis peran (Role-Based Access Control / RBAC) yang sederhana dan terstruktur untuk memisahkan wewenang operasional:

| Peran (*Role*) | Deskripsi & Wewenang |
| :--- | :--- |
| **Tamu Publik** *(Guest)* | Akses publik terbatas tanpa perlu login: membaca Beranda pengenalan, panduan metodologi, dan artikel ilmiah di modul Dokumentasi. Modul peta pantau dan analitik terlindungi dan meminta pengguna masuk. |
| **Pengguna** *(User)* | Akun standar yang diperoleh melalui **Registrasi Mandiri (*Self-Registration*)**. Memiliki akses penuh ke seluruh modul pemantauan: peta geospasial interaktif, analitik WPP & hotspot, penelusuran kapal dan pelabuhan, pencatatan temuan investigasi (*findings*), serta pengunduhan laporan data (CSV/ZIP). |
| **Admin** *(Administrator)* | Akun pengelola tingkat tinggi yang ditunjuk dari sistem/basis data: memiliki seluruh wewenang Pengguna ditambah akses eksklusif ke Content Management System (CMS) di `/cms` untuk mengunggah dataset riset mandiri, mengatur lapisan peta, menerbitkan catatan interpretasi analisis, dan memantau log audit kepatuhan. |

---

## BAB II: PERSYARATAN SISTEM & AKSES AWAL

### 2.1 Kebutuhan Perangkat dan Peramban
Platform IFW dirancang menggunakan teknologi antarmuka web modern responsif:
- **Perangkat Komputer / Laptop:** Resolusi layar disarankan minimal 1366 x 768 piksel (Optimal: Full HD 1920 x 1080).
- **Perangkat Mobile / Tablet:** Mendukung tampilan layar sentuh adaptif pada ponsel pintar dan tablet.
- **Peramban Web (*Browser*):** Google Chrome (v110+), Mozilla Firefox (v110+), Microsoft Edge (v110+), atau Apple Safari (v16+). Akselerasi perangkat keras (*Hardware Acceleration*) dianjurkan aktif untuk kelancaran rendering peta WebGL.
- **Koneksi Internet:** Minimal kecepatan 5 Mbps untuk pemuatan ubin peta dan respons kueri antrean worker.

### 2.2 Prosedur Registrasi & Masuk Sistem (Login)
Untuk memudahkan kolaborasi riset, IFW menyediakan mekanisme **Registrasi Mandiri (*Self-Registration*)** bagi akademisi, peneliti, dan pengawas perikanan untuk membuat akun Pengguna (*User*), sementara akses Administrator (*Admin*) dikelola secara terpusat oleh tim pengelola UPI:

```
┌─────────────────────────┐       ┌────────────────────────┐       ┌─────────────────────────┐
│ Registrasi Mandiri      │ ───►  │ Masuk ke Sistem (Login)│ ───►  │ Dasbor Pantau & Analitik│
│ (/register - Akun User) │       │ (Email & Kata Sandi)   │       │ (/map, /analysis, dll)  │
└─────────────────────────┘       └────────────────────────┘       └─────────────────────────┘
```

1. **Akses Publik Tamu:** Pengunjung tanpa login dapat membaca Beranda dan modul Dokumentasi metodologi.
2. **Pendaftaran Akun Baru:** Klik tombol **Daftar** pada bilah atas, masukkan nama, alamat email valid, serta kata sandi aman (minimal 8 karakter), atau klik **Lanjutkan dengan Google**.
3. **Masuk ke Sistem:** Masukkan email terdaftar dan kata sandi pada halaman `/login`. Sesi aman (*secure httpOnly session*) akan diterbitkan dan berlaku selama 7 hari.
4. **Akses Tingkat Administrator:** Peran Admin diberikan melalui konfigurasi pengelola sistem untuk akun yang berwenang mengelola modul CMS dan data riset.

### 2.3 Kebijakan Keamanan dan Penguncian Akun
- **Kekuatan Sandi:** Kata sandi wajib memiliki panjang minimal 8 karakter untuk meminimalisir risiko peretasan.
- **Proteksi Brute-Force:** Akun akan **terkunci otomatis selama 5 menit** apabila terjadi 10 kali kegagalan pengisian kata sandi dalam 5 menit.

---

## BAB III: ANATOMI NAVIGASI & KONTROL UTAMA

```
┌────────────────────────────────────────────────────────────────────────────────────────┐
│ [IFW UPI Logo]    Jejak: Pantau > Peta          [ Wilayah: WPP-RI 711 ▼ ] [ Rentang ▼ ]│  ◄ TOPBAR
├──────────────┬─────────────────────────────────────────────────────────────────────────┤
│ • Ringkasan  │                                                                         │
│ • Peta       │                                                                         │
│ • Kapal      │                          AREA KONTEN UTAMA                              │
│ • Pelabuhan  │                     (Peta / Dasbor / Grafik / Tabel)                    │
│ • Statistik  │                                                                         │
│ • Hasil Kerja│                                                                         │
│ • Panduan    │                                                                         │
│ • Kelola     │                                                                         │
├──────────────┴─────────────────────────────────────────────────────────────────────────┤
│ [◄► Ciutkan Menu]                                                      Versi 1.0 (UPI) │
└────────────────────────────────────────────────────────────────────────────────────────┘
```

### 3.1 Bilah Samping (Sidebar) Adaptif
Sidebar di sebelah kiri layar mengelompokkan fitur ke dalam 5 bagian fungsional:
1. **Pantau:** Akses ke dasbor Ringkasan, Peta, Direktori Kapal, dan Pelabuhan.
2. **Analisis:** Akses ke Statistik Aktivitas, VIIRS Kapal Malam, dan Oseanografi.
3. **Hasil Kerja:** Akses ke Temuan investigasi dan unduhan Laporan data.
4. **Panduan:** Dokumentasi teknis, sumber data, dan metodologi.
5. **Kelola (CMS):** Panel khusus Admin/Peneliti untuk mengelola dataset, lapisan peta, dan akun tim.

> **Tips Navigasi:** Klik tombol **Ciutkan Menu** di bagian bawah sidebar untuk memperluas area visualisasi peta.

### 3.2 Bilah Atas (Topbar) dan Jejak Lokasi (Breadcrumb)
Topbar menampilkan posisi modul yang sedang aktif (contoh: `Pantau / Peta / Detail Sel`) dan tombol profil pengguna untuk mengganti kata sandi atau keluar sistem (*logout*).

### 3.3 Filter Global (Pilihan WPP & Rentang Waktu)
Di bagian atas terdapat dua kontrol filter utama yang berlaku seragam di seluruh halaman analitik:
- **Pemilih Wilayah (Region Selector):** Memilih fokus analisis, meliputi Seluruh ZEE Indonesia atau salah satu dari 11 WPP-NRI (contoh: *WPP 711 - Laut Natuna*, *WPP 718 - Laut Arafura*).
- **Pemilih Rentang Tanggal (Date Range Picker):** Menentukan periode observasi data historis yang akan ditampilkan.

---

## BAB IV: PANDUAN PENGOPERASIAN MODUL PANTAU

### 4.1 Modul Ringkasan (Overview Dashboard)
Halaman Ringkasan (`/overview`) adalah pintu gerbang pemantauan cepat yang menyajikan:
1. **4 Kartu Indikator Kunci (KPI):**
   - **Estimasi Jam Operasi Penangkapan (*Apparent Fishing Hours*):** Total durasi kapal melakukan penangkapan ikan.
   - **Jumlah Kapal Aktif:** Total kapal unik yang terdeteksi mentransmisikan AIS.
   - **Deteksi Radar Satelit SAR:** Jumlah deteksi badan kapal oleh satelit Sentinel-1 SAR.
   - **Kunjungan Pelabuhan (*Port Visits*):** Frekuensi singgah kapal di pelabuhan Indonesia.
2. **Grafik Tren Waktu:** Fluktuasi harian jam penangkapan ikan dibandingkan dengan periode acuan sebelumnya.
3. **Tabel Sel Terpadat:** Daftar koordinat lokasi dengan intensitas tangkap tertinggi pada periode yang dipilih.

### 4.2 Modul Peta Geospasial Interaktif
Halaman Peta (`/map`) merupakan inti dari pemantauan spasial maritim:
1. **Kontrol Layer (Lapisan):**
   - Centang opsi **Batas WPP-RI** untuk menampilkan poligon resmi batas perikanan nasional.
   - Aktifkan layer **Aktivitas Kapal (4Wings Grid)** untuk melihat intensitas tangkap berskala kuantil warna (*low to high density*).
   - Aktifkan layer **Deteksi Radar SAR** untuk melihat titik kapal tanpa AIS yang tertangkap sensor radar.
2. **Inspeksi Sel Geospasial (Ukuran 0,1 Derajat):**
   - Klik pada salah satu kotak grid di laut.
   - Panel samping (*sidebar inspection*) akan terbuka secara otomatis menampilkan: koordinat bujur/lintang, estimasi jam tangkap, komposisi bendera kapal (Indonesia, Vietnam, China, dll.), dan daftar kapal yang melintasi kotak tersebut.
3. **Tindakan Cepat:** Pada panel detail sel, klik tombol **Simpan ke Temuan** untuk menandai sel tersebut sebagai lokasi investigasi khusus.

### 4.3 Modul Direktori dan Profil Kapal
Halaman Kapal (`/vessels`) digunakan untuk melacak riwayat dan identitas unit armada perikanan:
1. **Pencarian Kapal:** Masukkan Nama Kapal, nomor Maritime Mobile Service Identity (**MMSI**), atau nomor **IMO** pada bilah pencarian.
2. **Halaman Profil Kapal:** Menampilkan kartu identitas kapal (Nama, Bendera Negara, Jenis Alat Tangkap/Gear Type, Dimensi Panjang/Tonase).
3. **Log Riwayat Aktivitas:** Kronologi tanggal keberangkatan, rute penangkapan, dan rekaman peristiwa pertemuan kapal di tengah laut (*loitering/encounter*).

### 4.4 Modul Intelijen Kunjungan Pelabuhan
Halaman Pelabuhan (`/ports`) merangkum simpul logistik perikanan:
1. Menampilkan daftar pelabuhan perikanan teramai di Indonesia berdasarkan frekuensi tambat kapal.
2. Klik nama pelabuhan untuk membuka profil detail: melihat daftar kapal yang singgah, distribusi bendera kapal, dan estimasi waktu sandar (*berthing duration*).

---

## BAB V: PANDUAN PENGOPERASIAN MODUL ANALISIS

### 5.1 Statistik Aktivitas & Komparasi Tren
Halaman Statistik (`/analysis`) menyediakan alat analisis komparatif mendalam:
- **Analisis Antar-Periode:** Membandingkan pola aktivitas bulan ini terhadap bulan yang sama di tahun sebelumnya guna melihat dampak musim atau kebijakan regulasi.
- **Analisis Antar-WPP:** Membandingkan produktivitas dan tekanan armada penangkap ikan antara wilayah barat (misal: WPP 571 Selat Malaka) dengan wilayah timur (misal: WPP 718 Laut Arafura).
- **Catatan Analis Lapangan:** Di bagian bawah grafik terdapat kotak anotasi ilmiah dari tim peneliti terkait interpretasi fenomena data tersebut.

### 5.2 Analisis Deteksi Satelit VIIRS (Kapal Malam)
Halaman VIIRS (`/viirs`) memetakan kapal-kapal penangkap ikan yang menggunakan lampu berkekuatan tinggi (*light fishing/purse seine*):
- Membedakan kapal ber-AIS dengan kapal non-AIS yang terdeteksi radiasi cahayanya oleh instrumen satelit malam hari.
- Visualisasi profil bulanan untuk mengamati puncak musim tangkap cumi dan pelagis kecil.

### 5.3 Pemantauan Parameter Oseanografi Laut
Halaman Oseanografi (`/oseanografi`) mengaitkan aktivitas kapal dengan kondisi dinamika laut dari satelit Copernicus:
- **Suhu Permukaan Laut (SST - Sea Surface Temperature):** Menemukan area front termal (*thermal front*) yang berpotensi menjadi daerah penangkapan ikan potensial (fishing ground).
- **Konsentrasi Klorofil-a:** Mengidentifikasi tingkat kesuburan perairan laut.

---

## BAB VI: PANDUAN MODUL HASIL KERJA (KOLABORASI & AUDIT)

### 6.1 Pencatatan dan Manajemen Temuan Investigasi
Halaman Temuan (`/findings`) berfungsi sebagai repositori investigasi resmi bagi tim analis maritim:
1. **Membuat Temuan Baru:**
   - Dapat dibuat dari klik sel peta, profil kapal, atau tombol **+ Buat Temuan** di menu Temuan.
   - Masukkan **Judul Kasus**, tentukan **Tingkat Prioritas** (*Rendah, Sedang, Tinggi, Kritis*), dan isi **Uraian Narasi Temuan**.
2. **Pembaruan Status Peninjauan:**
   - Analis dan Admin dapat mengubah status: `Menunggu Peninjauan` $\rightarrow$ `Sedang Ditinjau` $\rightarrow$ `Terverifikasi` $\rightarrow$ `Ditutup`.
3. **Pencatatan Log Permanen (*Append-Only*):**
   - Setiap tanggapan atau catatan tambahan tersimpan kronologis dengan stempel waktu dan identitas penulis akun, memastikan integritas barang bukti audit digital.

### 6.2 Pembuatan dan Pengunduhan Laporan Data (CSV/ZIP)
Halaman Laporan (`/reports`) memfasilitasi kebutuhan ekspor data untuk pengolahan lebih lanjut di software statistik (SPSS, R, Python, Microsoft Excel):
1. Pilih jenis dataset yang ingin diunduh: *Ringkasan Harian WPP, Agregasi Grid 0.1 Derajat, atau Rekam Jejak Kapal*.
2. Tentukan rentang tanggal data.
3. Klik tombol **Buat Laporan**. Sistem antrean (*worker*) akan mengompilasi data dalam berkas terkompresi ZIP.
4. Paket unduhan mencakup: berkas CSV data mentah, serta berkas `METADATA.txt` yang memuat asal sumber data (*data provenance*), lisensi, dan stempel waktu pengambilan data.

---

## BAB VII: PANDUAN MODUL KELOLA (CMS & ADMINISTRATOR)

> **Catatan:** Modul ini hanya dapat diakses oleh akun dengan tingkat wewenang **Admin**.

### 7.1 Manajemen Dataset Riset (Unggah CSV / GeoJSON)
Terletak pada menu `/cms/data`:
1. **Mengunggah File Spasial / Tabular:**
   - Klik tombol **+ Unggah Dataset**.
   - Masukkan judul dataset, kategori, deskripsi metodologi, dan pilih berkas (`.csv` atau `.geojson`).
   - Sistem akan melakukan validasi format secara otomatis sebelum menyimpan berkas ke repositori riset aman kampus.

### 7.2 Pembuat Lapisan Peta Kustom (Custom Map Layers)
Terletak pada menu `/cms/layers`:
1. Klik **Buat Lapisan Peta**.
2. Pilih dataset GeoJSON yang telah diunggah sebelumnya.
3. Atur gaya visualisasi: warna garis poligon, ketebalan batas, opasitas transparansi, dan label legenda.
4. Simpan lapisan. Lapisan baru ini secara otomatis akan muncul pada kotak centang menu Peta (`/map`) bagi seluruh pengguna.

### 7.3 Publikasi Artikel Riset & Dokumentasi Ilmiah
Terletak pada menu `/cms/articles`:
1. Editor WYSIWYG untuk menyusun artikel ilmiah, rilis buletin maritim, atau panduan metodologi riset.
2. Peneliti dapat menyisipkan format judul, tabel, gambar diagram, dan referensi pustaka ilmiah.
3. Status artikel dapat diatur sebagai `Draf` atau `Diterbitkan` (tayang di menu `/dokumentasi/artikel`).

### 7.4 Penambahan Catatan Analisis & Peringatan Pengawasan
Terletak pada menu `/cms/analysis`:
1. Peneliti dapat menyematkan kotak catatan konteks ilmiah pada grafik statistik tertentu di `/analysis`.
2. Contoh: Menambahkan catatan peringatan bahwa penurunan penangkapan di WPP 571 pada bulan Januari diakibatkan oleh kondisi cuaca gelombang ekstrem, bukan penurunan armada.

### 7.5 Manajemen Pengguna dan Log Audit Aktivitas
- **Manajemen Pengguna (`/cms/settings` & `/cms/users`):** Admin dapat memantau pengguna terdaftar, mengelola status akun anggota riset, atau menunjuk peran Administrator sistem.
- **Log Aktivitas (`/cms/activity`):** Memantau kronologi setiap tindakan penting yang terjadi di sistem (siapa yang mengunggah dataset, siapa yang membuat temuan, dan perubahan status verifikasi), serta dapat diekspor ke format CSV untuk laporan akuntabilitas riset.

---

## BAB VIII: TANYA JAWAB & PEMECAHAN MASALAH (FAQ)

### Q1: Mengapa di beberapa halaman muncul status "Belum tersambung ke sumber data"?
**Jawaban:** Hal ini terjadi jika token akses data hulu (*Global Fishing Watch API*) belum dikonfigurasikan pada server, atau masa kuota harian permintaan API telah mencapai batas maksimal. Hubungi administrator sistem UPI untuk memverifikasi token di server.

### Q2: Mengapa pergerakan peta terasa lambat di komputer saya?
**Jawaban:** Pastikan opsi **Akselerasi Perangkat Keras (Hardware Acceleration)** telah diaktifkan pada pengaturan peramban web Anda (Chrome: *Settings > System > Use graphics acceleration when available*). Tutup tab peramban lain yang memakan memori grafis tinggi.

### Q3: Apakah data yang diunduh dari sistem ini legal untuk dipublikasikan pada jurnal ilmiah atau skripsi/tesis?
**Jawaban:** **Sangat legal.** Data yang diekspor melalui sistem IFW telah dilengkapi dokumen *provenance* dan lisensi sumber resmi. Peneliti diwajibkan menyertakan sitasi hak cipta:  
> *"Data diolah menggunakan platform Indonesia Fishing Watch (IFW), Universitas Pendidikan Indonesia (UPI), 2026."*

### Q4: Ke mana tim peneliti dapat menghubungi jika mengalami kendala teknis?
**Jawaban:** Silakan menghubungi tim pengembang riset laboratorium atau bagian Sentra Kekayaan Intelektual LPPM Universitas Pendidikan Indonesia:
- **Sekretariat:** Gedung LPPM UPI, Jl. Dr. Setiabudi No. 229 Bandung
- **Surel:** `lppm@upi.edu` / `sentraki@upi.edu`
