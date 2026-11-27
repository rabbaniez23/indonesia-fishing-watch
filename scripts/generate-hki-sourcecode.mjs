import fs from 'node:fs';
import path from 'node:path';

const filesToInclude = [
  { label: 'Konfigurasi Proyek & Dependensi', path: 'package.json' },
  { label: 'Security & Proxy Gatekeeper', path: 'src/proxy.ts' },
  { label: 'Matriks Otorisasi & Peran Pengguna (RBAC)', path: 'src/lib/auth/roles.ts' },
  { label: 'Proteksi Endpoint & Validasi Sesi', path: 'src/lib/api/guard.ts' },
  { label: 'Skema Kontrak Data Maritim', path: 'src/lib/gfw/schemas.ts' },
  { label: 'Logika Pengelolaan Antrean Job Analitik', path: 'src/lib/analysis/report-jobs.ts' },
  { label: 'Layanan Pemrosesan Latar Belakang (Worker Asinkron)', path: 'scripts/worker.ts' },
  { label: 'Pengelolaan Wilayah Geospasial WPP-RI & ZEE', path: 'src/lib/regions.ts' },
  { label: 'Modul Peta Interaktif & Spasial (Map View)', path: 'src/app/(app)/map/page.tsx' },
];

let output = `# LAMPIRAN KUTIPAN KODE PROGRAM (SOURCE CODE)
## PERMOHONAN PENCATATAN HAK CIPTA PROGRAM KOMPUTER
**DIREKTORAT JENDERAL KEKAYAAN INTELEKTUAL (DJKI) KEMENKUMHAM RI**

- **Judul Ciptaan**: Indonesia Fishing Watch (IFW): Platform Pemantauan, Analisis Spasial, dan Deteksi Aktivitas Kapal Perikanan Berbasis Data Geospasial WPP-RI
- **Pemegang Hak Cipta**: Universitas Pendidikan Indonesia (UPI)
- **Kategori**: Program Komputer

---

> Dokumen ini memuat representasi kode sumber (*source code*) utama dari sistem, mencakup modul konfigurasi, otorisasi & keamanan, pemrosesan antrean kerja latar belakang (*background worker*), skema data maritim, serta visualisasi geospasial WPP-RI.

`;

for (const item of filesToInclude) {
  const fullPath = path.resolve(process.cwd(), item.path);
  if (fs.existsSync(fullPath)) {
    const content = fs.readFileSync(fullPath, 'utf-8');
    const ext = path.extname(item.path).replace('.', '') || 'text';
    output += `\n\n## ${item.label} (\`${item.path}\`)\n\n`;
    output += `\`\`\`${ext === 'ts' || ext === 'tsx' ? 'typescript' : ext}\n`;
    output += content.trim();
    output += `\n\`\`\`\n\n---`;
  }
}

fs.writeFileSync(path.resolve(process.cwd(), 'docs/hki/SAMPEL_SOURCE_CODE.md'), output, 'utf-8');
console.log('Successfully generated docs/hki/SAMPEL_SOURCE_CODE.md');
