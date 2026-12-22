# TRUCKVENTURE · Overland Bandung: Web Company Profile, Booking & Panel Admin (Fase 1 MVP)

Website *editorial quiet-luxury outdoor* bilingual (`ID` & `EN`), sistem booking privat 4x4 anti-*double-booking* (transfer manual + upload bukti + auto-hold 2 jam + Invoice & E-Ticket PDF), serta Panel Admin RBAC (`Owner`, `Admin CS`, `Driver/Kru`).

Hosting: Cloudflare Workers lewat OpenNext (`wrangler.jsonc`). Alamat Vercel yang lama sudah tidak aktif.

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

## Go-live di Cloudflare (wajib sebelum terima booking sungguhan)

Semuanya ada di satu akun Cloudflare: situs, database, dan bukti transfer. Database-nya adalah Durable Object dengan penyimpanan SQLite (`worker/store.ts`), dibuat otomatis saat deploy pertama.

1. Di Cloudflare → Workers & Pages → `truckventure` → Settings → Variables and Secrets, isi sebagai *Secret*:
   | Nama | Isi |
   | :--- | :--- |
   | `ADMIN_SESSION_SECRET` | teks acak ≥ 32 karakter (`openssl rand -hex 32`) |
   | `TV_OWNER_PIN`, `TV_CS_PIN`, `TV_CREW_PIN` | PIN awal 6–8 digit untuk ketiga akun staf |
2. Push ke `main` otomatis membangun dan menayangkan situs. Manual: `npx opennextjs-cloudflare build`, lalu `npx wrangler deploy`. Kalau alamat situs berubah, ganti `NEXT_PUBLIC_SITE_URL` di `.env.production`.
3. Isi rekening, nomor WA, dan titik kumpul di Panel → Konten & pengaturan. Login `/admin` memakai PIN dari langkah 1; PIN demo di atas ditolak di situs live.

Cara kerjanya: setiap penulisan memakai *compare-and-swap* pada nomor versi, jadi dua booking yang masuk bersamaan tidak bisa sama-sama mengambil slot yang sama. Bukti transfer hanya bisa dibuka staf yang login. Kalau binding database tidak ada, form booking, voucher, dan corporate menolak kiriman (503) supaya tidak ada booking yang hilang setelah tamu transfer.

**Backup:** Panel → Keuangan → *Unduh backup* menyimpan semua booking, tamu, pembayaran, dan pengaturan sebagai file JSON (tanpa PIN, tanpa gambar bukti transfer). Unduh berkala.

**Pemantauan:** `/api/health` menjawab 200 dan `"storage":"cloudflare"` selama database bisa dibaca.

**Pindahan dari Supabase:** saat database Cloudflare masih kosong dan `SUPABASE_URL` + `SUPABASE_SERVICE_ROLE_KEY` terpasang, data dan bukti transfer lama disalin sekali secara otomatis (log: `Moved the database from Supabase`). Supabase hanya dibaca. Setelah itu kedua secret boleh dihapus. Jangan pernah menambah migrasi `deleted_classes` untuk `TruckventureStore` di `wrangler.jsonc`: itu menghapus semua booking.

File di `supabase/migrations` berasal dari hosting lama dan tidak dipakai di Cloudflare.

## Aset Brand & Foto Lapangan Asli

Lihat panduan di `public/ASSETS_README.md`. Logo resmi `public/brand/logo_e_outro.png` serta cutout armada Hilux & Jimny sudah terpasang.

Setelah mengganti foto mobil atau logo, jalankan `node scripts/optimize-images.mjs` untuk membuat ulang versi kecilnya di `public/media/opt`.

## Pengujian Otomatis

Semua tes jalan otomatis di GitHub Actions setiap ada PR dan push ke `main`. Rincian setiap jenis tes ada di [docs/TESTING.md](docs/TESTING.md), dan skenario uji manual untuk owner/staf ada di [docs/UAT.md](docs/UAT.md).

```bash
npm run test:all        # cek tipe + unit + build + semua tes browser
npm run test:security   # pen test & balapan booking saja
npm run test:a11y       # aksesibilitas (WCAG 2.1 AA)
```
