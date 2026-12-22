# Pengujian Truckventure

Semua tes browser jalan terhadap build produksi (`next start`) dengan database sementara
(`.data/e2e-db-<port>.json`) dan PIN staf khusus tes, jadi data asli tidak pernah tersentuh.

```bash
npm run build
npm run test:e2e
```

## 1. Fungsi

| Jenis | File | Isinya |
|---|---|---|
| Unit | `src/**/*.test.ts` | Harga, tanggal, hold 2 jam, aturan booking (`npm test`) |
| Smoke | `e2e/smoke.spec.ts` | 12 halaman: status 200, satu h1, tanpa gambar rusak, tanpa error console, link internal hidup, ganti bahasa, link WA |
| Integrasi / API | `e2e/security.spec.ts` | Booking → database → cek booking, bukti transfer, link grup peserta |
| End-to-end | `e2e/booking.spec.ts`, `e2e/admin.spec.ts` | Tamu booking di HP sampai upload bukti; CS verifikasi DP; manifest |
| Regresi | tersebar | Garis krem di atas hero, kode booking bentrok, DP % yang dulu tertulis mati |
| UAT | `docs/UAT.md` | Skenario untuk dicoba owner dan staf sungguhan |

## 2. Tampilan

| Jenis | File | Isinya |
|---|---|---|
| Responsif | `e2e/visual.spec.ts` | 360, 390, 768, 1024, 1360 px: tidak ada scroll ke samping, teks ≥ 12px, tombol cukup besar |
| Visual regression | `e2e/visual.spec.ts` + `e2e/__screenshots__/` | Screenshot dibandingkan dengan baseline. Setelah sengaja ubah desain: `npm run test:visual:update` |
| Cross-browser | `playwright.config.ts` | Firefox, Safari iPhone, Safari desktop (di CI, atau lokal: `npx playwright install firefox webkit` lalu `npm run test:cross-browser`) |
| Kontras | `e2e/a11y.spec.ts` | Bagian dari cek axe di bawah |

## 3. Aksesibilitas

`e2e/a11y.spec.ts` dan tes terakhir di `e2e/admin.spec.ts`: axe (WCAG 2.1 A/AA) di setiap halaman
publik dan setiap tab panel staf, termasuk kontras warna, label, alt gambar, landmark, ARIA, dan
navigasi keyboard.

## 4. Performa

| Jenis | Cara | Hasil terakhir |
|---|---|---|
| Lighthouse (mobile, jaringan lambat simulasi) | `npx lighthouse http://localhost:3300/` | Performa 92–98, Aksesibilitas 100, Best practices 100, SEO 100 |
| Lonjakan | `e2e/load.spec.ts` | 200 request sekaligus, 0 error server |
| Load + stress | `npm run test:load` (build lokal di port 3300) | Satu server kecil ± 130 halaman/detik; di atas ± 100 pengunjung bersamaan respon melambat tapi tidak error 5xx. Cloudflare menjalankan salinan tambahan otomatis |

Load test menolak jalan ke situs live, supaya tidak membebani database dan hosting sungguhan.

## 5. Keamanan

| Jenis | Cara |
|---|---|
| Pen test | `e2e/security.spec.ts`: login, kunci setelah gagal berkali-kali, cookie palsu, hak akses per peran, manipulasi harga, input aneh, upload file palsu, kepemilikan booking/PDF/bukti, batas request |
| Balapan booking | `e2e/load.spec.ts`: 30 tamu menahan mobil & tanggal yang sama bersamaan, tepat satu yang berhasil |
| Scan celah dependensi | `npm audit --omit=dev` (juga di CI, gagal kalau ada high/critical) |
| Review kode | Tidak ada `eval`, rahasia server tidak pernah sampai ke browser, satu-satunya HTML mentah adalah JSON-LD yang sudah di-escape |
| Database | Tabel `app_state` hanya bisa dibaca server (RLS + `REVOKE`, migrasi 0005); bucket bukti transfer privat |

## 6. Konten & SEO

`e2e/seo.spec.ts`: judul dan deskripsi unik per halaman, canonical, gambar pratinjau WhatsApp
(`public/og.jpg`), `robots.txt`, sitemap, data terstruktur `TravelAgency`, halaman privat `noindex`,
dan pemeriksa link mati (internal dan eksternal).
