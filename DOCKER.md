# Panduan Menjalankan Indonesia Fishing Watch Menggunakan Docker

Panduan ini menjelaskan cara melakukan containerisasi dan menjalankan platform **Indonesia Fishing Watch (IFW)** menggunakan Docker dan Docker Compose.

---

## 1. Arsitektur Kontainer

Sistem terdiri dari dua komponen utama yang saling berkolaborasi menggunakan basis data SQLite bersama (*WAL Mode*):

1. **`web`**: Server aplikasi Next.js (App Router) yang melayani antarmuka web, API REST, dan otorisasi sesi.
2. **`worker`**: Background worker asinkron yang memproses antrean kalkulasi spasial, pengambilan data Global Fishing Watch (GFW), dan kompilasi laporan data.

Keduanya menggunakan direktori volume terpasang (`./data:/app/data`) sehingga seluruh database, dataset riset, dan unggahan tersimpan secara persisten di mesin induk (*host*).

---

## 2. Persyaratan Sistem

- **Docker Engine** v24+ atau **Docker Desktop** (tersedia di Windows, macOS, dan Linux).
- **Docker Compose** v2+ (`docker compose` atau `docker-compose`).
- Berkas konfigurasi lingkungan `.env.local` (disalin dari `.env.example`).

---

## 3. Langkah Cepat Menjalankan (Docker Compose - Direkomendasikan)

### Langkah 1: Siapkan Berkas Lingkungan (*Environment*)
Salin template konfigurasi bila belum memiliki `.env.local`:
```bash
cp .env.example .env.local
```
Sesuaikan variabel penting di dalam `.env.local`, terutama:
- `GFW_API_ACCESS_TOKEN` : Token akses API Global Fishing Watch.
- `ADMIN_EMAIL` & `ADMIN_PASSWORD` : Kredensial awal akun administrator sistem.
- `APP_BASE_URL` : URL publik aplikasi (misal `http://localhost:3000` atau domain HTTPS Anda).

### Langkah 2: Build & Jalankan Kontainer
Jalankan perintah berikut di direktori proyek:
```bash
docker-compose up -d --build
```
*(Atau gunakan `docker compose up -d --build`)*

Perintah ini akan:
1. Membangun citra Docker berbasis `node:24-alpine`.
2. Menjalankan kontainer `ifw-web` pada port `3000`.
3. Menjalankan kontainer `ifw-worker` untuk memproses antrean analitik.

### Langkah 3: Buka di Peramban Web
Buka peramban dan akses alamat:
👉 **`http://localhost:3000`**

---

## 4. Perintah Operasional Penting

### Memeriksa Status Kontainer
```bash
docker-compose ps
```

### Memantau Log Aplikasi (Real-Time)
```bash
# Pantau log kedua layanan:
docker-compose logs -f

# Pantau log layanan web saja:
docker-compose logs -f web

# Pantau log worker saja:
docker-compose logs -f worker
```

### Menghentikan dan Merestart Layanan
```bash
# Menghentikan layanan:
docker-compose down

# Merestart layanan:
docker-compose restart
```

---

## 5. Menjalankan Skrip Administrasi di Dalam Kontainer

### Inisialisasi Akun Administrator Pertama (*Seed Admin*)
Jika basis data masih kosong atau baru diinisialisasi:
```bash
docker-compose run --rm web npm run seed:admin
```

### Mengundang Pengguna Baru Secara Manual
```bash
docker-compose run --rm web npm run invite -- nama-email@institusi.ac.id user
```

### Memeriksa Kontrak API GFW
```bash
docker-compose run --rm web npm run contract-check
```

---

## 6. Opsi Alternatif: Kontainer Tunggal (*All-in-One Container*)

Jika ingin menjalankan satu kontainer saja tanpa Docker Compose (misal pada deployment server sederhana atau portainer):

```bash
# 1. Build image:
docker build -t indonesia-fishing-watch:latest .

# 2. Jalankan container dengan mode SERVICE_ROLE=all:
docker run -d \
  --name ifw-app \
  -p 3000:3000 \
  --env-file .env.local \
  -e SERVICE_ROLE=all \
  -v "$(pwd)/data:/app/data" \
  --restart unless-stopped \
  indonesia-fishing-watch:latest
```

Pada mode `SERVICE_ROLE=all`, kontainer akan menjalankan server web Next.js dan background worker secara simultan di dalam satu proses kontainer dengan penanganan *graceful shutdown*.

---

## 7. Cadangan Data (*Backup & Restore*)

Karena seluruh data disimpan di folder lokal `./data/indonesia-fishing-watch.db`, Anda cukup mencadangkan folder tersebut secara berkala:

```bash
# Salin berkas database aman saat aplikasi berjalan (menggunakan SQLite backup):
docker-compose exec web sqlite3 /app/data/indonesia-fishing-watch.db ".backup '/app/data/backup-$(date +%F).db'"
```
Berkas cadangan akan langsung muncul di folder `./data/` komputer host Anda.
