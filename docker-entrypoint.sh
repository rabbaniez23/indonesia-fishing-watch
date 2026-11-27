#!/bin/bash
set -e

# Pastikan folder data dan uploads tersedia untuk persistensi volume
mkdir -p /app/data /app/data/research-uploads

# Cek mode layanan: 'web', 'worker', atau 'all'
ROLE="${SERVICE_ROLE:-$1}"

case "$ROLE" in
  worker)
    echo "[IFW] Memulai Background Worker (Global Fishing Watch & Analitik)..."
    exec npm run worker
    ;;
  all)
    echo "[IFW] Memulai Layanan Terpadu (All-in-One: Web Server + Background Worker)..."
    # Jalankan worker di background
    npm run worker &
    WORKER_PID=$!

    # Tangkap sinyal terminasi untuk mematikan kedua proses secara bersih (graceful shutdown)
    trap 'echo "[IFW] Menerima sinyal berhenti; mematikan seluruh proses..."; kill -TERM $WORKER_PID 2>/dev/null; exit 0' SIGTERM SIGINT

    # Jalankan server Next.js di foreground
    npm run start -- -H 0.0.0.0 -p "${PORT:-3000}" &
    WEB_PID=$!

    # Tunggu salah satu proses selesai atau gagal
    wait -n $WORKER_PID $WEB_PID
    EXIT_CODE=$?
    kill -TERM $WORKER_PID 2>/dev/null || true
    kill -TERM $WEB_PID 2>/dev/null || true
    exit $EXIT_CODE
    ;;
  web|"")
    echo "[IFW] Memulai Next.js Web Server pada port ${PORT:-3000}..."
    exec npm run start -- -H 0.0.0.0 -p "${PORT:-3000}"
    ;;
  *)
    # Menjalankan perintah kustom yang dioper pengguna (contoh: npm run seed:admin, bash, dll)
    exec "$@"
    ;;
esac
