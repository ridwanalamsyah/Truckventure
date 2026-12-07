# TRUCKVENTURE · Overland Bandung — Web Company Profile, Booking & Panel Admin (Fase 1 MVP)

Website *editorial quiet-luxury outdoor* bilingual (`ID` & `EN`), sistem booking privat 4x4 anti-*double-booking* (transfer manual + upload bukti + auto-hold 2 jam + Invoice & E-Ticket PDF), serta Panel Admin RBAC (`Owner`, `Admin CS`, `Driver/Kru`).

## Menjalankan Lokal (Mode Demo Persisten)

```bash
npm install
npm run dev
```

Buka `http://localhost:3000`. Data tersimpan persisten di `.data/truckventure-db.json`.

### Akun Demo Panel Admin (`/admin`)
| Role | Email | PIN | Hak Akses |
| :--- | :--- | :--- | :--- |
| **Owner** | `owner@truckventure.id` | `1425` | Penuh + omzet, biaya trip, profit bersih, export CSV, audit log |
| **Admin CS** | `cs@truckventure.id` | `2026` | Kelola booking, verifikasi transfer, WA 1-klik, block date, CMS & promo |
| **Driver / Kru** | `crew@truckventure.id` | `4400` | Hanya jadwal trip, data tamu, kontak darurat & checklist pre-trip (tanpa angka keuangan) |

### Uji Cek Booking & E-Ticket PDF (`/cek-booking`)
- Kode Booking: `TV-2026-041`
- 4 Digit Akhir No. WA: `4455`

## Migrasi ke Supabase PostgreSQL

1. Jalankan kedua file migrasi di SQL Editor Supabase:
   - `supabase/migrations/0001_initial_schema.sql` (15 tabel Fase 1 + *partial unique index* anti-*double-booking* + fungsi `expire_overdue_booking_holds()`)
   - `supabase/migrations/0002_rls_policies.sql` (Row Level Security untuk `owner`, `admin_cs`, `crew`)
2. Salin `.env.example` menjadi `.env.local` dan isi `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`.

## Aset Brand & Foto Lapangan Asli

Lihat panduan di `public/ASSETS_README.md`. Logo resmi `public/brand/logo_e_outro.png` serta cutout armada Hilux & Jimny sudah terpasang.

## Pengujian Otomatis

```bash
npm test
npm run build
```
