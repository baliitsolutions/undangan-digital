# Template undangan pernikahan digital

Satu template, dua tema adat: **Bali** (merah anggur dan emas, gapura terbelah, kamboja) dan **Jawa** (cokelat sogan dan emas, gunungan, melati).

## Isi folder

| File | Fungsi |
| --- | --- |
| `index.html` | Halaman undangan yang dibuka tamu |
| `buat.html` | Formulir untuk mengisi data undangan, pratinjau langsung, dan pembuat link per tamu |
| `data/*.json` | Data tiap undangan (pesanan yang diisi admin) |
| `tools/apps-script.gs` | Kode Google Sheets untuk menyimpan ucapan dan RSVP |

## Dua cara jual

**1. Per pesanan (admin yang mengisi)**
1. Buka `buat.html`, isi data pelanggan, lalu klik *Unduh JSON* (atau *Salin JSON*).
2. Simpan sebagai `data/nama-pasangan.json`, misalnya `data/raka-ayu.json`, lalu commit.
3. Jalankan `node tools/terbitkan.js`. Perintah ini membuat folder `raka-ayu/` berisi halaman dengan thumbnail WhatsApp.
4. Link undangan: `https://<domain>/raka-ayu/?to=Nama%20Tamu`
   Link pendek, ada thumbnail, dan data bisa diubah kapan saja tanpa mengganti link.

**2. Pembeli mengisi sendiri**
1. Pembeli membuka `buat.html`, memilih tema dan mengisi datanya.
2. Seluruh data tersimpan di dalam link (`?d=...`), jadi tidak butuh server.
3. Pembeli menulis daftar nama tamu, lalu menyalin atau mengirim link tiap tamu lewat WhatsApp.
   Kekurangannya: linknya panjang, dan jika data diubah link harus dibagikan ulang.

## Thumbnail saat dibagikan (WhatsApp, Facebook, Telegram)

WhatsApp membaca tag Open Graph dari halaman per pasangan yang dibuat `tools/terbitkan.js`:
- **Judul**: field `judulBagikan`, atau otomatis "Pernikahan Raka & Ayu".
- **Keterangan**: hari, tanggal dan tempat acara pertama.
- **Gambar**: field `sampul` (foto berdua mendatar, sekitar 1200x630, di bawah 300 KB). Jika kosong, pakai `og/<slug>.jpg` yang dibuat `tools/og.js` (ilustrasi tema plus nama mempelai), atau gambar tema umum `og/bali.jpg` / `og/jawa.jpg`.

Link isi sendiri (`?d=...`) selalu memakai thumbnail umum, karena WhatsApp tidak menjalankan JavaScript.
WhatsApp menyimpan cache thumbnail. Jika gambar diganti, tambahkan sesuatu di link (misalnya `&v=2`) agar dibaca ulang.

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
