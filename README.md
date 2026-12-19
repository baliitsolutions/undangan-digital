# Template undangan pernikahan digital

Satu template, dua tema adat: **Bali** (merah anggur dan emas, gapura terbelah, kamboja) dan **Jawa** (cokelat sogan dan emas, gunungan, melati).

## Isi folder

| File | Fungsi |
| --- | --- |
| `index.html` | Halaman utama (beranda) ruangsakral.id |
| `undangan.html` | Halaman undangan yang dibuka tamu |
| `buat.html` | Formulir untuk mengisi data undangan, pratinjau langsung, dan pembuat link per tamu |
| `data/*.json` | Data tiap undangan (pesanan yang diisi admin) |
| `config.js` | Alamat server Google Apps Script |
| `tools/apps-script.gs` | Server gratis: kode pembelian, simpan undangan, foto ke Google Drive, ucapan & RSVP |
| `tools/terbitkan.js`, `tools/og.js` | Membuat halaman per pasangan dan gambar thumbnail (per pesanan admin) |
| `tools/halaman-tema.js`, `tema.css` | Halaman tema untuk Google (`/undangan-pernikahan-adat-bali/` dan seterusnya) dan `sitemap.xml`. Jalankan ulang `node tools/halaman-tema.js` setelah mengubah harga di `config.js` |
| `artikel-src/*.html`, `tools/artikel.js` | Artikel blog di `/artikel/`. Tulis artikel baru di `artikel-src/<slug>.html` (baris pertama metadata JSON, lihat contoh), lalu jalankan `node tools/artikel.js` |
| `tools/sitemap.js` | Menulis `sitemap.xml` dari folder yang ada (dipanggil otomatis oleh dua script di atas) |

## Dua cara jual

**1. Per pesanan (admin yang mengisi)**
1. Buka `buat.html`, isi data pelanggan, lalu klik *Unduh JSON* (atau *Salin JSON*).
2. Simpan sebagai `data/nama-pasangan.json`, misalnya `data/raka-ayu.json`, lalu commit.
3. Jalankan `node tools/terbitkan.js`. Perintah ini membuat folder `raka-ayu/` berisi halaman dengan thumbnail WhatsApp.
4. Link undangan: `https://<domain>/raka-ayu/?to=Nama%20Tamu`
   Link pendek, ada thumbnail, dan data bisa diubah kapan saja tanpa mengganti link.

**2. Pembeli membuat sendiri setelah bayar (tanpa admin)**
1. Pasang server gratis sekali saja: ikuti langkah di atas file `tools/apps-script.gs`, lalu isi URL `/exec` ke `config.js`.
2. Setelah pembeli membayar, tambahkan satu kode unik di sheet **Kode** (misalnya `UND-7F3K`), lalu kirim kode itu bersama link `buat.html`.
3. Pembeli memasukkan kode, memilih tema, mengunggah foto (mempelai, latar sampul, thumbnail, galeri), mengubah warna dan semua kata-kata, lalu klik **Simpan undangan**.
4. Pembeli langsung mendapat link pendek, misalnya `/jawa/?id=ab12cd34`, beserta link per tamu dan tombol *Kirim via WhatsApp*.
5. Pembeli bisa kembali kapan saja dengan kode yang sama untuk mengubah undangannya. Isi kolom status `nonaktif` untuk memblokir kode.

Foto dikompres di browser (sekitar 100–400 KB per foto) lalu disimpan di Google Drive Anda (gratis 15 GB, sekitar ribuan undangan). Undangan dan ucapan tamu tersimpan di Google Sheet yang sama.
Tanpa `config.js` terisi, editor berjalan dalam mode demo: foto hanya tampil di pratinjau, dan link berisi data (`?d=...`).

## Thumbnail saat dibagikan (WhatsApp, Facebook, Telegram)

WhatsApp membaca tag Open Graph dari halaman per pasangan yang dibuat `tools/terbitkan.js`:
- **Judul**: field `judulBagikan`, atau otomatis "Pernikahan Raka & Ayu".
- **Keterangan**: hari, tanggal dan tempat acara pertama.
- **Gambar**: field `sampul` (foto berdua mendatar, sekitar 1200x630, di bawah 300 KB). Jika kosong, pakai `og/<slug>.jpg` yang dibuat `tools/og.js` (ilustrasi tema plus nama mempelai), atau gambar tema umum `og/bali.jpg` / `og/jawa.jpg`.

Link buatan pembeli (`/bali/?id=...` atau `/jawa/?id=...`) memakai thumbnail tema umum, karena WhatsApp tidak menjalankan JavaScript dan GitHub Pages tidak bisa membuat halaman per pembeli secara otomatis. Thumbnail berisi foto pembeli butuh hosting dengan server (misalnya Cloudflare Pages atau Vercel) saat pindah ke domain sendiri.
WhatsApp menyimpan cache thumbnail. Jika gambar diganti, tambahkan sesuatu di link (misalnya `&v=2`) agar dibaca ulang.

## Tautan "Dibuat dengan Ruang Sakral"

Setiap undangan menampilkan tautan kecil ke ruangsakral.id di bagian paling bawah (dilacak sebagai `utm_source=undangan`). Untuk menyembunyikannya, misalnya bagi paket WO, tambahkan `"sembunyikanKredit": true` di data undangan.

## Nama tamu

Tambahkan `&to=Nama%20Tamu` di akhir link (atau `?to=` bila belum ada parameter lain). Halaman `buat.html` membuatnya otomatis.

## Ucapan & RSVP bersama

Tanpa pengaturan, ucapan hanya tersimpan di perangkat tamu masing-masing (mode demo).
Agar semua tamu melihat ucapan yang sama dan Anda punya rekap kehadiran, ikuti langkah di `tools/apps-script.gs`, lalu isi URL `/exec` ke field `rsvp`.

## Foto dan musik

Isi link gambar atau MP3 yang bisa dibuka publik (`https://...`), atau simpan file di repositori (misalnya `img/raka-ayu/1.jpg`) dan tulis path-nya.
Tanpa lagu, undangan memakai denting lembut bawaan.

## Hosting di GitHub Pages

Settings > Pages > Source: *Deploy from a branch*, branch `main`, folder `/ (root)`.
GitHub Pages gratis untuk repositori publik. Untuk repositori privat perlu paket GitHub berbayar.

## Daftar tamu & scan QR

- Aktifkan per kode: isi `ya` di kolom `fitur_scan` (tab Kode). Untuk semua kode: ubah `SCAN_SEMUA = true` di `tools/apps-script.gs` lalu deploy versi baru.
- Pembeli: `tamu.html` (masuk dengan kode). Tab RSVP & ucapan terbuka untuk semua kode (rekap hadir/tidak/ragu, CSV). Tab daftar tamu & scan QR hanya bila fitur_scan aktif; di situ pembeli menambah tamu. Tiap tamu dapat link pribadi `/<tema>/?id=..&to=Nama&g=KODETAMU` yang menampilkan kartu masuk ber-QR.
- Penerima tamu: `scan.html?id=..` dengan PIN (kolom `pin_penerima`, dibuat otomatis). Bisa scan QR, cari nama, dan mencatat tamu tanpa QR.
- Data ada di tab `Tamu` (kolom hadir_pada dan jumlah_datang).
- Pustaka: `js/qrcode.min.js` (MIT) dan `js/jsqr.min.js` (Apache-2.0), lisensi di `js/LISENSI.txt`.
