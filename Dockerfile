# syntax=docker/dockerfile:1

# -----------------------------------------------------------------------------
# Tahap 1: Base Image (Node.js 24 Alpine dengan dukungan native SQLite)
# -----------------------------------------------------------------------------
FROM node:24-alpine AS base

WORKDIR /app

# Pasang libc6-compat (kompatibilitas binary), bash (untuk entrypoint), dan curl (untuk healthcheck)
RUN apk add --no-cache libc6-compat bash curl

# -----------------------------------------------------------------------------
# Tahap 2: Dependensi
# -----------------------------------------------------------------------------
FROM base AS deps

COPY package.json package-lock.json ./
RUN npm ci

# -----------------------------------------------------------------------------
# Tahap 3: Builder (Kompilasi Next.js Production Build)
# -----------------------------------------------------------------------------
FROM base AS builder

COPY --from=deps /app/node_modules ./node_modules
COPY . .

ENV NEXT_TELEMETRY_DISABLED=1
ENV NODE_ENV=production

# Jalankan prebuild (salin MapLibre worker) lalu kompilasi aplikasi Next.js
RUN node scripts/copy-maplibre-worker.mjs && npm run build

# -----------------------------------------------------------------------------
# Tahap 4: Production Runner
# -----------------------------------------------------------------------------
FROM base AS runner

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV PORT=3000
ENV HOSTNAME=0.0.0.0

WORKDIR /app

# Salin dependensi, berkas hasil build, skrip, dan aset publik
COPY --from=builder /app/package.json ./package.json
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/.next ./.next
COPY --from=builder /app/public ./public
COPY --from=builder /app/scripts ./scripts
COPY --from=builder /app/src ./src
COPY --from=builder /app/tsconfig.json ./tsconfig.json
COPY --from=builder /app/next.config.ts ./next.config.ts
COPY --from=builder ["/app/shp&shx", "./shp&shx"]
COPY --from=builder /app/fixtures ./fixtures

# Buat direktori volume data lokal
RUN mkdir -p /app/data /app/data/research-uploads

# Salin dan berikan izin eksekusi skrip entrypoint
COPY docker-entrypoint.sh /app/docker-entrypoint.sh
RUN chmod +x /app/docker-entrypoint.sh

EXPOSE 3000

VOLUME ["/app/data"]

ENTRYPOINT ["/app/docker-entrypoint.sh"]
CMD ["web"]
