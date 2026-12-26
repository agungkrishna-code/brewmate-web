# Panduan pengembangan

[English](development.md) · [Arsitektur (Inggris)](architecture.md) · [README](../README.id.md)

- [Kebutuhan](#kebutuhan)
- [Menjalankan pertama kali](#menjalankan-pertama-kali)
- [Pemeriksaan](#pemeriksaan)
- [Build produksi](#build-produksi)
- [Memasang di Cloudflare](#memasang-di-cloudflare)
- [Masalah yang sering muncul](#masalah-yang-sering-muncul)

## Kebutuhan

| Kebutuhan | Versi | Cek dengan |
|---|---|---|
| Node.js | 22.13+, 24.3+, atau 26+ | `node -v` |
| Python 3 | hanya untuk `verify-schema.py` | `python --version` |

## Menjalankan pertama kali

```bash
npm ci
npm run dev
```

Buka <http://localhost:5173>. Halaman ikut berubah setiap kali berkas disimpan.

Browser hanya menyediakan penyimpanan berkas privatnya lewat HTTPS atau di
`localhost`. Kalau server ini dibuka dari HP lewat `http://192.168.x.x`, yang muncul
pesan "Browser ini tidak bisa menyimpan seduhan Anda". Untuk mencoba di HP, pakai versi yang sudah di-deploy.

## Pemeriksaan

```bash
npm run typecheck                   # tsc --noEmit
npm run lint                        # eslint
npm test                            # kalkulator, timer, resep, grinder, migrasi, cadangan
python scripts/verify-schema.py     # skema dan query service di SQLite sungguhan
npm run build                       # memastikan bundel produksi bisa dibuat
```

## Build produksi

```bash
npm run build
npm run preview
```

Hasilnya ada di `.cloudflare/output/v1/workers/default/assets`. Service worker hanya
ada di sana, tidak di server pengembangan. Untuk mencoba mode offline, buka preview
sekali, matikan, lalu muat ulang halamannya.

Hosting statis lain juga bisa. Unggah folder itu, arahkan alamat yang tidak dikenal ke
`index.html` dengan status 200, dan pakai HTTPS. `_headers` adalah format Cloudflare;
di tempat lain, atur header itu dengan cara hosting tersebut.

## Memasang di Cloudflare

`cloudflare.config.ts` menjelaskan situsnya: hanya berkas statis, dan alamat yang tidak
dikenal dijawab dengan `index.html`. Nama di dalamnya, `brewmate-web`, menjadi bagian
dari alamat `workers.dev`.

```bash
npx cf auth login
npx cf deploy --dry-run   # membangun dan memeriksa, tanpa mengunggah
npm run deploy
```

Pengunjung yang sedang membuka situsnya ditawari versi baru setelah selesai diunduh.

Data melekat pada alamat situs. Kalau situsnya pindah domain, pengguna perlu mengekspor
cadangan di alamat lama dan memulihkannya di alamat baru.

## Masalah yang sering muncul

| Gejala | Penyebab | Solusi |
|---|---|---|
| "Brewmate terbuka di tab lain" | tab atau jendela lain memegang database | tekan "Pakai di sini" |
| "Browser ini tidak bisa menyimpan seduhan Anda" | HTTP biasa di alamat selain `localhost`, jendela privat, atau browser lama | pakai HTTPS atau `localhost` |
| Versi lama terus muncul di `localhost:4173` | service worker masih menyajikannya | terima pembaruannya, atau hapus pendaftarannya lewat Application di alat pengembang browser |
| Ingin database kosong | | hapus data situs lewat alat pengembang; semua data ikut terhapus |
