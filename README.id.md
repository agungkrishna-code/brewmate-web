<p align="center">
  <img src="docs/banner-id.svg" width="100%" alt="Brewmate. Tahu kapan menuang dan seberapa banyak. Profil tuangan sebuah resep naik ke 45, 120, 190, lalu 240 gram dalam 3 menit 15 detik." />
</p>

<p align="center"><a href="README.md">English</a></p>

Brewmate adalah teman seduh pour over yang berjalan di browser, untuk dripper dan
grinder apa pun. Aplikasi ini menghitung air, memandu waktu tiap tuangan, dan
menyimpan catatan rasanya. Semua data tetap di browser itu: tanpa akun, tanpa server,
dan setelah kunjungan pertama bisa dipakai offline.

**Buka di [brewmate-app.pages.dev](https://brewmate-app.pages.dev).**

Ini versi web dari [aplikasi Android Brewmate](https://github.com/agungkrishna-code/brewmate).
Cadangan bisa dipindahkan di antara keduanya.

<p align="center">
  <img src="docs/id/home.png" width="100%" alt="Beranda di layar lebar, dengan resep terakhir pada kartu berwarna, kopi terbaru, dan resep tersemat" />
</p>

<p align="center">
  <img src="docs/id/timer.png" width="49%" alt="Timer seduh pada tahap kedua: Tuang ke 150 g dengan angka sangat besar, jam dan tombol di sebelah kanan" />
  <img src="docs/id/recipes.png" width="49%" alt="Koleksi resep dalam dua kolom, tiap resep punya kartu berwarna dan profil tuangannya sendiri" />
</p>

<p align="center">
  <img src="docs/id/phone-home.png" width="24%" alt="Beranda di HP" />
  <img src="docs/id/phone-brew.png" width="24%" alt="Kalkulator di HP" />
  <img src="docs/id/phone-recipe.png" width="24%" alt="Halaman resep di HP" />
</p>

## Yang bisa dilakukan

### Rencanakan seduhan

Atur dosis, rasio, suhu, bloom, dan sampai enam tuangan. Kalau satu tuangan
diubah, selisihnya masuk ke tuangan lain, sehingga jumlahnya selalu pas dengan total
air sampai 0,1 g. Pilih dripper, ukuran giling, dan es batu untuk kopi dingin, lalu
simpan hasilnya sebagai resep sendiri.

### Mulai dari resep yang sudah terbukti

Ada 32 resep bawaan: 21 dari juara, roaster, dan penyeduh untuk V60, Origami, Orea,
Kalita Wave, Chemex, Hario Switch, dan Solo Dripper, 3 resep es, 5 resep per jenis
kopi (sangrai gelap, sangrai terang, natural dan honey, anaerobic, decaf), dan 3
resep awal yang sederhana. Di antaranya ada Tetsu Kasuya, James Hoffmann, Scott Rao,
Matt Winton, Lance Hedrick, Carlos Medina, Martin Wölfl, dan George Peng. Tiap resep
dari tokoh mencantumkan nama dan sumbernya, dan catatannya menyebut nilai yang diisi
oleh Brewmate. [Daftar lengkap beserta tautannya](docs/recipe-sources.md) (Inggris)
ada di dokumentasi.

### Ikuti tuangannya

Timer memenuhi layar dengan warna resepnya. Angka terbesar adalah berat yang
harus dicapai di timbangan, dilengkapi profil tuangan, sisa waktu, dan tahap
berikutnya. Untuk Switch, timer memberi tahu kapan membuka dan menutup katup, dan
menyebut suhu air baru kalau resep menggantinya. Nada pendek menandai tiap pergantian
tahap, HP Android juga bergetar, dan layarnya tetap menyala.

### Simpan yang berhasil

Catat tiap seduhan beserta kopi, grinder, setelan gilingan, dan catatannya, lalu
beri nilai 1 sampai 5 untuk keasaman, kemanisan, kepahitan, body, kejernihan, dan
aftertaste. Dua seduhan bisa dibandingkan berdampingan, dan seduhan mana pun bisa
diulang dari jurnal.

### Belajar sambil menunggu

Ada sebelas artikel panduan di dalam aplikasi: dasar pour over, mencari gilingan
yang pas, air, kesegaran biji, teknik menuang, memperbaiki rasa asam atau pahit,
kalibrasi grinder, metode 4:6, memilih dripper, memakai katup Switch, dan pour over
es. Tiap artikel mencantumkan sumbernya.

Aplikasinya tersedia dalam bahasa Indonesia dan Inggris, dengan tema terang dan
gelap.

## Grinder

Resep menyebut ukuran giling, misalnya sedang-halus, bukan angka. Pilih grinder Anda
sekali, lalu tiap resep menunjukkan titik mulainya dengan angka yang dipakai grinder
itu.

| Yang Anda baca | Contoh | Rentang pour over |
|---|---|---|
| klik dari nol | Comandante C40 | 18 sampai 35 klik |
| angka pada dial | TIMEMORE S5 Pro | 5 sampai 8 pada dial |
| putaran penuh | TIMEMORE C3 ESP Pro | 1,4 sampai 2,0 putaran |

Katalognya berisi 47 model dari TIMEMORE, 1Zpresso, KINGrinder, Comandante, Kinu,
Hario, Baratza, Fellow, Turin, Niche, Wilfa, Eureka, dan lainnya. Tiap rentang diberi
tanda apakah berasal dari pabrikan atau dari hasil uji. Kalau tidak ada rentang yang
bisa dipercaya, aplikasi mengatakannya dan tidak menebak. Grinder lain bisa
ditambahkan sendiri.

Satu klik di satu grinder tidak sama dengan satu klik di grinder lain, jadi Brewmate
tidak pernah mengonversi setelan antarmodel. Setelah Anda menyimpan rentang sendiri,
resep memakai rentang itu. Aplikasi juga menyimpan setelan yang cocok untuk tiap kopi,
bersama skor rasa terakhirnya.

## Data Anda

Resep, kopi, dan seduhan disimpan oleh browser di perangkat itu. Tidak ada
sinkronisasi ke browser atau perangkat lain.

> **Penting:** menghapus data situs ikut menghapus resep dan jurnal Anda, dan Safari
> bisa melakukannya sendiri kalau situsnya lama tidak dibuka. Ekspor cadangan dari
> **Pengaturan** sesekali. Cadangan itu bisa dipulihkan di browser mana pun, atau di
> aplikasi Android.

Brewmate hanya memuat berkasnya sendiri dan tidak mengakses jaringan untuk hal lain.
Tidak ada analitik.

## Keterbatasan

- Butuh browser yang cukup baru: Chrome atau Edge 111, Firefox 121, Safari 16.4, atau
  lebih baru. Jendela privat mungkin tidak mengizinkan penyimpanan.
- Hanya bisa dipakai di satu tab. Tab kedua menawarkan untuk mengambil alih.
- Halamannya harus dibuka lewat HTTPS atau `localhost`.
- Timer tidak membaca timbangan. Aplikasi menampilkan target, Anda yang menuang
  sampai angka itu.
- Biarkan timer tetap di layar. Memuat ulang halaman mengulang seduhan dari awal.
- iPhone tidak bisa bergetar lewat halaman web, jadi hanya ada nada.

## Untuk developer

Dibuat dengan Vite, React, TypeScript, dan SQLite versi WebAssembly. Yang dibutuhkan:
Node.js 22.13+ atau 24.3+.

```bash
npm ci
npm run dev
```

- [Panduan pengembangan](docs/development.id.md): menjalankan, memeriksa, dan
  memasangnya di Cloudflare
- [Arsitektur](docs/architecture.md) (Inggris): struktur proyek, penyimpanan,
  perhitungan air, dan catatan desain

## Lisensi

[MIT](LICENSE). Huruf Archivo memakai
[SIL Open Font License](public/fonts/OFL.txt).

Resep bawaan dan rentang gilingan adalah titik awal, bukan aturan. Ubah gilingan,
ganti suhunya, dan percayai rasa di cangkir Anda.

Nama tokoh, roaster, dan merek disebut sebagai kredit atas karya mereka. Tidak ada yang
berafiliasi dengan Brewmate atau mendukungnya.
