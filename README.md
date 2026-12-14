# SIJAK (Sistem Informasi Jalan dan Angkutan)

Aplikasi web pencatatan keberangkatan armada Jaklingko, serah terima shift regu, pemeriksaan staf terminal, pemantauan trafik, dan pelaporan UPTAJ untuk Terminal Pulogadung, Dinas Perhubungan DKI Jakarta.

Proyek ini dikembangkan untuk **PHKM 2027** (Mata Kuliah Pemrograman Web Enterprise).

## Teknologi yang Digunakan

- **Framework:** Next.js 16 (App Router, Turbopack), React 19, TypeScript
- **Styling & UI:** Tailwind CSS v4, shadcn/ui (Base UI), Lucide Icons
- **Basis Data & Auth (Tahap Integrasi):** PostgreSQL (Supabase), Prisma ORM, Jose JWT, Bcryptjs

## Rute Aktif Saat Ini

- `/` : Pengecekan sesi otomatis (mengarahkan ke `/beranda` atau `/login`)
- `/login` : Halaman masuk untuk 5 peran internal (Petugas Lapangan, Danru, Staf Terminal, Pengawas/Pimpinan, Administrator)
- `/beranda` : Ringkasan indikator harian, grafik ritase, kepatuhan jadwal 5 menit, dan tabel catatan terbaru

## Cara Menjalankan di Lokal

1. Salin file contoh environment:
   ```bash
   cp .env.example .env
   ```
2. Pasang dependensi:
   ```bash
   npm install
   ```
3. Jalankan server pengembangan:
   ```bash
   npm run dev
   ```
4. Buka `http://localhost:3000` di browser.

## Tim Pengembang

- Muhammad Daffa Aulia Syahrul (41824010013)
- Syifa Nur Afifah (41824010053)
- Ayunda Zalfa Abdulah (41824010047)
