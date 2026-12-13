# TRUCKVENTURE · Overland Bandung — Web Company Profile, Booking & Panel Admin (Fase 1 MVP)

Website *editorial quiet-luxury outdoor* bilingual (`ID` & `EN`), sistem booking privat 4x4 anti-*double-booking* (transfer manual + upload bukti + auto-hold 2 jam + Invoice & E-Ticket PDF), serta Panel Admin RBAC (`Owner`, `Admin CS`, `Driver/Kru`).

Situs live: https://truckventure-overland.vercel.app (deploy otomatis dari branch `main`).

## Menjalankan Lokal (Mode Demo Persisten)

```bash
npm install
npm run dev
```

Buka `http://localhost:3000`. Data tersimpan persisten di `.data/truckventure-db.json`.

### Akun Demo Panel Admin (`/admin`, hanya untuk lokal)
| Role | Email | PIN | Hak Akses |
| :--- | :--- | :--- | :--- |
| **Owner** | `owner@truckventure.id` | `1425` | Penuh + omzet, biaya trip, profit bersih, export CSV, audit log |
| **Admin CS** | `cs@truckventure.id` | `2026` | Kelola booking, verifikasi transfer, WA 1-klik, block date, CMS & promo |
| **Driver / Kru** | `crew@truckventure.id` | `4400` | Hanya jadwal trip, data tamu, kontak darurat & checklist pre-trip (tanpa angka keuangan) |

### Uji Cek Booking & E-Ticket PDF (`/cek-booking`)
Pakai kode booking dan 4 digit akhir nomor WA dari salah satu booking contoh di panel admin.

## Go-live di Vercel (wajib sebelum terima booking sungguhan)

Tanpa database, data di Vercel disimpan di `/tmp` dan **hilang** setiap redeploy / cold start.

1. Buat project di [supabase.com](https://supabase.com) (region Singapore).
2. Buka **SQL Editor**, jalankan isi `supabase/migrations/0004_app_state.sql` (tabel `app_state` + bucket privat `payment-proofs`).
3. Di Vercel → Project → Settings → Environment Variables, isi:
   | Nama | Isi |
   | :--- | :--- |
   | `SUPABASE_URL` | Project URL (Supabase → Settings → API) |
   | `SUPABASE_SERVICE_ROLE_KEY` | `service_role` key (rahasia, jangan dipakai di browser) |
   | `ADMIN_SESSION_SECRET` | teks acak ≥ 32 karakter (`openssl rand -hex 32`) |
   | `TV_OWNER_PIN`, `TV_CS_PIN`, `TV_CREW_PIN` | PIN awal 6–8 digit untuk ketiga akun staf |
4. Redeploy. Login `/admin` memakai PIN dari langkah 3; PIN demo di atas ditolak di situs live.

Cara kerjanya: seluruh data disimpan sebagai satu dokumen JSONB, dan setiap penulisan memakai *compare-and-swap* pada kolom `version`, jadi dua server yang menerima booking bersamaan tidak bisa sama-sama mengambil slot yang sama. Bukti transfer disimpan di bucket privat dan hanya bisa dibuka staf lewat link bertanda tangan 5 menit. Percobaan login yang gagal juga tercatat di database, jadi kuncinya berlaku di semua server.

File `0001`–`0003` adalah skema relasional untuk tahap berikutnya dan belum dipakai aplikasi.

## Aset Brand & Foto Lapangan Asli

Lihat panduan di `public/ASSETS_README.md`. Logo resmi `public/brand/logo_e_outro.png` serta cutout armada Hilux & Jimny sudah terpasang.

## Pengujian Otomatis

Semua tes jalan otomatis di GitHub Actions setiap ada PR dan push ke `main`. Rincian setiap jenis tes ada di [docs/TESTING.md](docs/TESTING.md), dan skenario uji manual untuk owner/staf ada di [docs/UAT.md](docs/UAT.md).

```bash
npm run test:all        # cek tipe + unit + build + semua tes browser
npm run test:security   # pen test & balapan booking saja
npm run test:a11y       # aksesibilitas (WCAG 2.1 AA)
```
