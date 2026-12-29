// Membuat halaman landing per tema untuk Google (SEO), misalnya /undangan-pernikahan-adat-bali/,
// lalu menulis ulang sitemap.xml.
// Jalankan dari folder repo:  node tools/halaman-tema.js
// Jalankan ulang setiap kali harga di config.js atau teks tema di bawah diubah.
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const SITUS = 'https://ruangsakral.id';
const root = path.join(__dirname, '..');

// Harga & nomor WA dibaca dari config.js (sumber yang sama dengan beranda).
const cfg = { window: {} };
vm.runInNewContext(fs.readFileSync(path.join(root, 'config.js'), 'utf8'), cfg);
const WA = String(cfg.window.WA || '').replace(/\D/g, '');
const H = cfg.window.HARGA || {};

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const waLink = pesan => WA ? `https://wa.me/${WA}?text=${encodeURIComponent(pesan)}` : '/#harga';

const KAT = {
  adat: { label: 'Tema adat Nusantara', judul: n => `adat ${n}` },
  agama: { label: 'Tema agama', judul: n => n },
  modern: { label: 'Tema modern', judul: n => `tema ${n}` },
};

const TEMA = [
  { id: 'bali', nama: 'Bali', kat: 'adat', warna: ['#5c1726', '#2b0d14'],
    visual: 'Merah anggur dan emas, bingkai berhias barong, kori agung dengan penjor dan kamboja, serta salam Om Swastyastu.',
    ciri: ['Kori agung', 'Penjor', 'Kamboja', 'Barong'],
    konteks: 'Dalam adat Bali, pernikahan disebut pawiwahan. Tema ini membawa suasananya ke layar ponsel tamu: kori agung berhias penjor menyambut di sampul, bunga kamboja di sudut, dan salam Om Swastyastu sebagai pembuka. Setiap rangkaian upacara keluarga Anda bisa dituliskan di jadwal acara, lengkap dengan jam dan lokasinya.' },
  { id: 'jawa', nama: 'Jawa', kat: 'adat', warna: ['#3b2416', '#1d120c'],
    visual: 'Cokelat sogan dan emas, gunungan diapit foto kedua mempelai, bingkai ukir dan latar batik yang halus.',
    ciri: ['Gunungan', 'Batik', 'Sogan', 'Foto di sampul'],
    konteks: 'Pernikahan adat Jawa biasanya berlangsung dalam beberapa rangkaian, seperti siraman, midodareni, akad atau pemberkatan, lalu panggih dan resepsi. Semua acara itu bisa dicantumkan satu per satu, lengkap dengan jam dan lokasinya. Gunungan, yang dikenal dari pertunjukan wayang, menjadi pusat sampul dan diapit foto kedua mempelai.' },
  { id: 'sunda', nama: 'Sunda', kat: 'adat', warna: ['#1a4a3a', '#0e2a21'],
    visual: 'Hijau dan emas, siger dengan kujang bersilang, gapura kayu berhias untaian melati, dan salam Sampurasun.',
    ciri: ['Siger', 'Kujang', 'Melati', 'Sampurasun'],
    konteks: 'Salam Sampurasun membuka undangan, dan siger, mahkota pengantin perempuan Sunda, menjadi hiasan utamanya bersama kujang bersilang. Gapura kayu dengan untaian melati mengingatkan pada suasana hajat di rumah. Rangkaian acara keluarga Anda, dari akad hingga resepsi, bisa dituliskan lengkap di jadwal acara.' },
  { id: 'betawi', nama: 'Betawi', kat: 'adat', warna: ['#7a1420', '#3a0a10'],
    visual: 'Merah dan emas, bingkai gigi balang, ornamen kembang kelapa, serta pantun Betawi sebagai pembuka.',
    ciri: ['Gigi balang', 'Kembang kelapa', 'Pantun'],
    konteks: 'Pernikahan Betawi identik dengan palang pintu, saat rombongan pengantin pria disambut dengan adu pantun dan silat. Tema ini membawa semangat yang sama: pantun Betawi sebagai pembuka undangan, bingkai gigi balang seperti lisplang rumah Betawi, dan ornamen kembang kelapa yang meriah.' },
  { id: 'lampung', nama: 'Lampung', kat: 'adat', warna: ['#6e1219', '#2e0709'],
    visual: 'Merah tapis dan emas, siger dengan payung dan tombak, bingkai motif tapis, serta salam Tabik pun.',
    ciri: ['Siger', 'Tapis', 'Payung agung'],
    konteks: 'Siger Lampung, mahkota pengantin perempuan yang juga menjadi lambang daerah, tampil bersama payung agung dan tombak di sampul. Bingkainya bermotif kain tapis, dan undangan dibuka dengan salam Tabik pun.' },
  { id: 'minang', nama: 'Minang', kat: 'adat', warna: ['#7a161a', '#300709'],
    visual: 'Merah dan emas, suntiang berlatar rumah gadang, bingkai pucuak rabuang, serta sebutan anak daro dan marapulai.',
    ciri: ['Suntiang', 'Rumah gadang', 'Carano', 'Pucuak rabuang'],
    konteks: 'Dalam adat Minangkabau, pengantin perempuan disebut anak daro dan pengantin laki-laki marapulai. Tema ini memakai sebutan itu di undangan, menampilkan suntiang berlatar rumah gadang, carano, dan bingkai motif pucuak rabuang. Cocok untuk mengabarkan baralek keluarga kepada sanak saudara di kampung maupun di rantau.' },
  { id: 'batak', nama: 'Batak', kat: 'adat', warna: ['#741418', '#1c0a0a'],
    visual: 'Merah ulos dan emas, rumah bolon bergaris gorga, kepala kerbau, bingkai motif tenun, serta salam Horas.',
    ciri: ['Rumah bolon', 'Gorga', 'Ulos', 'Horas'],
    konteks: 'Horas! Tema Batak menampilkan rumah bolon bergaris gorga dengan kepala kerbau, dibingkai motif tenun ulos. Pemberkatan di gereja dan pesta adat bisa dicantumkan sebagai acara terpisah, masing-masing lengkap dengan jam dan lokasinya, sehingga tamu dari jauh tidak salah alamat.' },
  { id: 'hindu', nama: 'Hindu', kat: 'agama', warna: ['#a87a35', '#5a3d16'],
    visual: 'Krem dan emas, lambang Om di tengah teratai, daun emas di sudut, serta salam Om Swastyastu dan Om Shanti.',
    ciri: ['Om', 'Teratai', 'Daun emas'],
    konteks: 'Untuk upacara pernikahan Hindu, undangan dibuka dengan salam Om Swastyastu dan ditutup dengan Om Shanti. Lambang Om di tengah bunga teratai menjadi pusat sampulnya, dengan daun emas di setiap sudut. Tampilannya tenang dan khidmat, cocok untuk keluarga di Bali maupun di luar Bali.' },
  { id: 'islam', nama: 'Islam', kat: 'agama', warna: ['#5d775f', '#2c3d2f'],
    visual: 'Krem dan emas, lengkung mihrab bermotif geometris, kaligrafi basmalah, dan daun kayu putih.',
    ciri: ['Basmalah', 'Lengkung mihrab', 'QS Ar-Rum 21'],
    konteks: 'Akad nikah dan walimah bisa dituliskan sebagai dua acara, masing-masing dengan jam dan lokasinya. Sampulnya memakai lengkung mihrab bermotif geometris dan kaligrafi basmalah, disertai kutipan QS Ar-Rum ayat 21 tentang ketenteraman dan kasih sayang dalam pernikahan.' },
  { id: 'katolik', nama: 'Katolik', kat: 'agama', warna: ['#8a7552', '#3d3021'],
    visual: 'Krem dan emas, salib dalam mahkota daun dengan merpati, bingkai lengkung, dan ayat Kitab Suci.',
    ciri: ['Salib', 'Merpati', 'Sakramen Perkawinan'],
    konteks: 'Tema ini disiapkan untuk Sakramen Perkawinan: salib dalam mahkota daun dengan merpati, bingkai lengkung, dan ayat Kitab Suci. Misa atau ibadat pemberkatan di gereja dan resepsi bisa dicantumkan sebagai acara terpisah, lengkap dengan jam dan lokasinya.' },
  { id: 'kristen', nama: 'Kristen', kat: 'agama', warna: ['#647880', '#2c383d'],
    visual: 'Krem dan emas, salib bergaris dengan ranting zaitun, daun kayu putih di sudut, dan ayat Alkitab.',
    ciri: ['Salib', 'Ranting zaitun', 'Pemberkatan'],
    konteks: 'Salib bergaris dengan ranting zaitun dan ayat Alkitab menghiasi tema ini. Ibadah pemberkatan nikah di gereja dan resepsi bisa dicantumkan sebagai acara terpisah, lengkap dengan jam dan lokasinya, agar jemaat dan keluarga mudah hadir di keduanya.' },
  { id: 'khonghucu', nama: 'Khonghucu', kat: 'agama', warna: ['#9a3a2c', '#4a1812'],
    visual: 'Krem dan emas, aksara shuangxi dalam lingkar bunga peoni dan plum, bingkai garis emas bermotif pintal, serta salam Wei De Dong Tian.',
    ciri: ['Shuangxi', 'Peoni', 'Li Yuan'],
    konteks: 'Aksara shuangxi, lambang kebahagiaan ganda, berada di tengah lingkar bunga peoni dan plum. Undangan dibuka dengan salam Wei De Dong Tian, dan upacara peneguhan pernikahan (Li Yuan) bisa dituliskan bersama resepsinya, lengkap dengan jam dan lokasi.' },
  { id: 'buddha', nama: 'Buddha', kat: 'agama', warna: ['#8c7a3e', '#3f3719'],
    visual: 'Krem dan emas, Roda Dharma di atas teratai, bunga teratai di sudut, serta salam Namo Buddhaya.',
    ciri: ['Roda Dharma', 'Teratai', 'Vivaha Mangala'],
    konteks: 'Roda Dharma di atas bunga teratai menjadi pusat tema ini, dengan salam Namo Buddhaya sebagai pembuka. Upacara pemberkahan pernikahan (Vivaha Mangala) dan resepsi bisa dicantumkan sebagai acara terpisah, lengkap dengan jam dan lokasinya.' },
  { id: 'modern', nama: 'Modern', kat: 'modern', warna: ['#1b2c48', '#0e1828'],
    visual: 'Biru navy dan emas, lengkung bergaris halus berhias anggrek dan daun tropis, monogram inisial mempelai.',
    ciri: ['Monogram', 'Anggrek', 'Garis emas'],
    konteks: 'Untuk pasangan yang menginginkan tampilan bersih dan elegan tanpa ornamen adat: biru navy dan emas, lengkung bergaris halus, anggrek dan daun tropis, serta monogram inisial kedua mempelai di sampul.' },
  { id: 'pastel', nama: 'Pastel', kat: 'modern', warna: ['#8a6a44', '#4f3a22'],
    visual: 'Krem lembut dengan sapuan cat air merah muda, kuas emas, dan daun bergaris tipis.',
    ciri: ['Cat air', 'Kuas emas', 'Cerah'],
    konteks: 'Tema paling ringan dan cerah: krem lembut dengan sapuan cat air merah muda, goresan kuas emas, dan daun bergaris tipis. Cocok untuk pernikahan intim, garden party, atau resepsi siang hari.' },
];

const NON_MUSLIM = ['kristen', 'katolik', 'hindu', 'buddha', 'khonghucu'];
const HUB_SLUG = 'undangan-pernikahan-non-muslim';
const slugOf = t => `undangan-pernikahan-${t.kat === 'adat' ? 'adat-' : ''}${t.id}`;
const frasa = t => KAT[t.kat].judul(t.nama); // "adat Bali" / "Islam" / "tema Modern"

const FITUR = [
  ['Nama tamu di sampul', 'Setiap tamu menerima tautan pribadi. Namanya tertulis di sampul sebelum undangan dibuka.'],
  ['Foto prewedding', 'Unggah foto mempelai, galeri, dan latar sendiri. Foto otomatis dipotong dan dikecilkan agar cepat dibuka.'],
  ['Jadwal dan hitung mundur', 'Upacara dan resepsi lengkap dengan jam, serta hitung mundur menuju hari bahagia.'],
  ['Peta lokasi', 'Peta tertanam dan tombol petunjuk arah yang langsung membuka Google Maps.'],
  ['Konfirmasi hadir dan ucapan', 'Tamu mengisi kehadiran dan doa restu. Semua tercatat rapi dan bisa dibaca kapan saja.'],
  ['Amplop digital dan musik', 'Nomor rekening dengan tombol salin, plus alunan musik yang menemani tamu membaca.'],
];

const LANGKAH = [
  ['Pilih paket', 'Tentukan paket, lalu hubungi kami lewat WhatsApp.'],
  ['Bayar dan terima kode', 'Transfer, kirim bukti lewat WhatsApp, lalu Anda menerima kode pembelian pribadi.'],
  ['Isi undangan', 'Masukkan kode di halaman pembuat, isi data, unggah foto, pilih warna.'],
  ['Bagikan', 'Tempel daftar nama tamu, lalu kirim lewat WhatsApp satu per satu.'],
];

function halaman(t) {
  const slug = slugOf(t);
  const url = `${SITUS}/${slug}/`;
  const f = frasa(t);
  const title = `Undangan Pernikahan Digital ${f.replace(/^tema /, 'Tema ').replace(/^adat /, 'Adat ')} | Ruang Sakral`;
  const harga = H.mandiri ? `Mulai ${H.mandiri}` : '';
  const desc = `Undangan pernikahan digital ${f}: ${t.ciri.slice(0, 3).join(', ')}. Nama tamu di sampul, RSVP, peta, amplop digital.${harga ? ' ' + harga + '.' : ''}`;
  const contoh = `/contoh-${t.id}/?to=Bapak%2FIbu%20Tamu`;
  const img = `${SITUS}/og/contoh-${t.id}.jpg`;
  const pesanWA = `Halo Ruang Sakral, saya tertarik undangan digital tema ${t.nama}.`;
  const lain = TEMA.filter(x => x.id !== t.id);
  const breadcrumb = {
    '@context': 'https://schema.org', '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Ruang Sakral', item: `${SITUS}/` },
      { '@type': 'ListItem', position: 2, name: `Undangan ${f}`, item: url },
    ],
  };
  const faq = [
    ['Apakah warna tema bisa diganti?', `Bisa. Tema ${t.nama} tersedia dengan enam pilihan warna, dan Anda bisa melihat hasilnya langsung di pratinjau saat mengisi undangan.`],
    ['Apakah undangan bisa diubah setelah disebar?', 'Bisa. Masuk lagi dengan kode yang sama, ubah isinya, lalu simpan. Tautan yang sudah dibagikan tetap sama dan langsung menampilkan isi terbaru. Undangan bisa diedit sampai 30 hari setelah tanggal acara.'],
    ['Bagaimana cara mengirim ke tamu?', 'Tempel daftar nama tamu di halaman pembuat. Setiap nama mendapat tautan sendiri dan tombol kirim ke WhatsApp dengan pesan yang sudah tersusun.'],
    ['Berapa lama undangan bisa jadi?', 'Paket Isi Sendiri bisa langsung dibagikan setelah Anda menyimpan, biasanya sekitar 15 menit. Paket Dibuatkan selesai setelah data dan foto lengkap kami terima.'],
  ];

  return `<!DOCTYPE html>
<html lang="id">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${url}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Ruang Sakral">
<meta property="og:locale" content="id_ID">
<meta property="og:url" content="${url}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:image" content="${img}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<script type="application/ld+json">${JSON.stringify(breadcrumb).replace(/</g, '\\u003c')}</script>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,500;0,600;1,500&family=Jost:wght@400;500;600&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/tema.css">
<style>:root{--a1:${t.warna[0]};--a2:${t.warna[1]}}</style>
<!--GA-->
<script async src="https://www.googletagmanager.com/gtag/js?id=G-3VKJK5EKMC"></script>
<script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());
(function(){var u=new URL(location.href);Array.from(u.searchParams.keys()).forEach(function(k){if(!/^utm_/.test(k))u.searchParams.delete(k)});
gtag('config','G-3VKJK5EKMC',{page_location:u.href});})();</script>
<!--/GA-->
</head>
<body>
<header class="top"><div class="wrap"><a class="logo" href="/">Ruang Sakral</a><nav aria-label="Menu"><a href="/#tema">Semua tema</a><a href="/artikel/">Artikel</a><a href="/#harga">Harga</a><a class="btn gold sm" href="${esc(waLink(pesanWA))}" target="_blank" rel="noopener">Pesan</a></nav></div></header>

<main>
<section class="hero">
  <div class="wrap hero-grid">
    <div>
      <nav class="crumb" aria-label="Breadcrumb"><a href="/">Beranda</a> / <a href="/#tema">Tema</a> / <span>${esc(t.nama)}</span></nav>
      <div class="eyebrow">${KAT[t.kat].label}</div>
      <h1>Undangan pernikahan digital ${esc(f)}</h1>
      <p class="lead">${esc(t.visual)}</p>
      <div class="chips">${t.ciri.map(c => `<span>${esc(c)}</span>`).join('')}</div>
      <div class="cta">
        <a class="btn gold" href="${contoh}" target="_blank" rel="noopener">Lihat contoh undangan ${esc(t.nama)}</a>
        <a class="btn line" href="${esc(waLink(pesanWA))}" target="_blank" rel="noopener">Pesan lewat WhatsApp</a>
      </div>
      ${harga ? `<p class="from">${esc(harga)} per undangan, bisa langsung dibagikan setelah disimpan.</p>` : ''}
    </div>
    <a class="shot" href="${contoh}" target="_blank" rel="noopener"><img src="/og/contoh-${t.id}.jpg" alt="Contoh sampul undangan pernikahan digital ${esc(f)} dari Ruang Sakral" width="1200" height="630"></a>
  </div>
</section>

<section class="sec">
  <div class="wrap narrow">
    <h2>Nuansa ${esc(f)} di setiap halaman</h2>
    <p>${esc(t.konteks)}</p>
    <p>Tamu membuka sampul yang sudah bertuliskan namanya, lalu melihat profil kedua mempelai, jadwal acara dengan hitung mundur, peta lokasi, galeri foto, konfirmasi kehadiran, ucapan, dan amplop digital, semuanya dalam satu tautan yang dikirim lewat WhatsApp.</p>
  </div>
</section>

<section class="sec alt">
  <div class="wrap">
    <h2>Isi undangan</h2>
    <div class="grid">${FITUR.map(([h, p]) => `<div class="card"><h3>${esc(h)}</h3><p>${esc(p)}</p></div>`).join('')}</div>
  </div>
</section>

<section class="sec">
  <div class="wrap">
    <h2>Harga</h2>
    <div class="grid price">
      <div class="card"><h3>Isi Sendiri</h3><p class="rp">${esc(H.mandiri || 'Tanya harga')}</p><p>${esc(H.mandiriKet || 'Isi sendiri lewat halaman pembuat.')}</p></div>
      <div class="card"><h3>Dibuatkan</h3><p class="rp">${esc(H.admin || 'Tanya harga')}</p><p>${esc(H.adminKet || 'Kami yang menyusun undangan Anda.')}</p></div>
      <div class="card"><h3>WO &amp; Vendor</h3><p class="rp">${esc(H.wo || 'Tanya harga')}</p><p>${esc(H.woKet || 'Paket untuk banyak pasangan.')}</p></div>
    </div>
    <p class="note">Detail paket dan cara pembayaran ada di <a href="/#harga">halaman harga</a>.</p>
  </div>
</section>

<section class="sec alt">
  <div class="wrap">
    <h2>Cara pesan</h2>
    <ol class="steps">${LANGKAH.map(([h, p]) => `<li><h3>${esc(h)}</h3><p>${esc(p)}</p></li>`).join('')}</ol>
  </div>
</section>

<section class="sec">
  <div class="wrap narrow">
    <h2>Pertanyaan umum</h2>
    <div class="faq">${faq.map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('')}</div>
  </div>
</section>

<section class="sec alt">
  <div class="wrap">
    <h2>Tema lainnya</h2>
    <ul class="others">${NON_MUSLIM.includes(t.id) ? `<li><a href="/${HUB_SLUG}/">Semua tema pernikahan non muslim</a></li>` : ''}${lain.map(x => `<li><a href="/${slugOf(x)}/">Undangan ${esc(frasa(x))}</a></li>`).join('')}</ul>
  </div>
</section>

<section class="closing">
  <div class="wrap">
    <h2>Hari sakral Anda layak diumumkan dengan indah.</h2>
    <div class="cta"><a class="btn gold" href="${esc(waLink(pesanWA))}" target="_blank" rel="noopener">Pesan undangan ${esc(t.nama)}</a><a class="btn line" href="/buat.html">Sudah punya kode? Mulai isi</a></div>
  </div>
</section>
</main>

<footer><div class="wrap"><a class="logo" href="/">Ruang Sakral</a><div>Undangan pernikahan digital adat, agama, dan modern · ruangsakral.id</div></div></footer>
</body>
</html>
`;
}

// ---------------------------------------------------------------------------
// Halaman ringkasan: undangan pernikahan non muslim (kata kunci dari data Search Console)
// ---------------------------------------------------------------------------
function halamanNonMuslim() {
  const url = `${SITUS}/${HUB_SLUG}/`;
  const title = 'Undangan Pernikahan Digital Non Muslim | Ruang Sakral';
  const harga = H.mandiri ? `Mulai ${H.mandiri}.` : '';
  const desc = `Undangan pernikahan digital untuk pasangan Kristen, Katolik, Hindu, Buddha, dan Khonghucu. Nama tamu di sampul, RSVP, peta, amplop digital. ${harga}`.trim();
  const pesanWA = 'Halo Ruang Sakral, saya tertarik undangan digital untuk pernikahan non muslim.';
  const ACARA = {
    kristen: ['Ibadah pemberkatan nikah di gereja', 'Ayat Alkitab pilihan Anda'],
    katolik: ['Misa atau ibadat Sakramen Perkawinan', 'Ayat Kitab Suci pilihan Anda'],
    hindu: ['Upacara pawiwahan', 'Salam Om Swastyastu dan Om Shanti'],
    buddha: ['Pemberkahan pernikahan (Vivaha Mangala)', 'Salam Namo Buddhaya'],
    khonghucu: ['Peneguhan pernikahan (Li Yuan)', 'Salam Wei De Dong Tian'],
  };
  const tema = NON_MUSLIM.map(id => TEMA.find(t => t.id === id));
  const itemList = {
    '@context': 'https://schema.org', '@type': 'ItemList', name: 'Tema undangan pernikahan non muslim',
    itemListElement: tema.map((t, i) => ({ '@type': 'ListItem', position: i + 1, name: `Undangan pernikahan ${t.nama}`, url: `${SITUS}/${slugOf(t)}/` })),
  };
  const breadcrumb = {
    '@context': 'https://schema.org', '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Ruang Sakral', item: `${SITUS}/` },
      { '@type': 'ListItem', position: 2, name: 'Undangan pernikahan non muslim', item: url },
    ],
  };
  const faq = [
    ['Tema apa saja yang tersedia untuk pernikahan non muslim?', 'Ada lima tema agama: Kristen, Katolik, Hindu, Buddha, dan Khonghucu, masing-masing dengan enam pilihan warna. Anda juga bisa memakai tema adat atau tema modern.'],
    ['Bisakah memadukan tema agama dengan adat?', 'Bisa. Misalnya pasangan Kristen Batak bisa memilih tema adat Batak lalu mencantumkan pemberkatan di gereja dan pesta adat sebagai dua acara. Pasangan Hindu Bali bisa memakai tema adat Bali untuk upacara pawiwahan.'],
    ['Apakah ayat atau kutipan bisa diganti sendiri?', 'Bisa. Kalimat pembuka, salam, kutipan atau ayat, serta sumbernya bisa Anda isi sendiri di halaman pembuat, dan hasilnya langsung terlihat di pratinjau.'],
    ['Bagaimana jika pemberkatan dan resepsi di tempat berbeda?', 'Cantumkan sebagai dua acara terpisah. Setiap acara punya jam dan lokasinya sendiri, sehingga tamu tidak salah alamat.'],
    ['Apakah undangan bisa diubah setelah disebar?', 'Bisa. Masuk lagi dengan kode yang sama, ubah isinya, lalu simpan. Tautan yang sudah dibagikan tetap sama. Undangan bisa diedit sampai 30 hari setelah tanggal acara.'],
  ];
  return `<!DOCTYPE html>
<html lang="id">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${url}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Ruang Sakral">
<meta property="og:locale" content="id_ID">
<meta property="og:url" content="${url}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:image" content="${SITUS}/og/contoh-kristen.jpg">
<meta name="twitter:card" content="summary_large_image">
<script type="application/ld+json">${JSON.stringify(breadcrumb).replace(/</g, '\\u003c')}</script>
<script type="application/ld+json">${JSON.stringify(itemList).replace(/</g, '\\u003c')}</script>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,500;0,600;1,500&family=Jost:wght@400;500;600&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/tema.css">
<style>:root{--a1:#6e6247;--a2:#2c2618}
.tema-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:20px}
.tema-card{background:#fff;border-radius:var(--r);overflow:hidden;box-shadow:0 10px 26px #3b24161a;display:flex;flex-direction:column}
.tema-card img{aspect-ratio:1200/630;object-fit:cover;width:100%}
.tema-card .in{padding:18px 22px 22px;display:flex;flex-direction:column;gap:8px;flex:1}
.tema-card ul{margin:0;padding-left:1.1em;color:var(--ink2);font-size:.96rem}
.tema-card .links{display:flex;flex-wrap:wrap;gap:10px;margin-top:auto;padding-top:8px}
.tema-card .links a{font-weight:600;color:#8a5a1a}
</style>
<!--GA-->
<script async src="https://www.googletagmanager.com/gtag/js?id=G-3VKJK5EKMC"></script>
<script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());
(function(){var u=new URL(location.href);Array.from(u.searchParams.keys()).forEach(function(k){if(!/^utm_/.test(k))u.searchParams.delete(k)});
gtag('config','G-3VKJK5EKMC',{page_location:u.href});})();</script>
<!--/GA-->
</head>
<body>
<header class="top"><div class="wrap"><a class="logo" href="/">Ruang Sakral</a><nav aria-label="Menu"><a href="/#tema">Semua tema</a><a href="/artikel/">Artikel</a><a href="/#harga">Harga</a><a class="btn gold sm" href="${esc(waLink(pesanWA))}" target="_blank" rel="noopener">Pesan</a></nav></div></header>

<main>
<section class="hero">
  <div class="wrap">
    <nav class="crumb" aria-label="Breadcrumb"><a href="/">Beranda</a> / <a href="/#tema">Tema</a> / <span>Non muslim</span></nav>
    <div class="eyebrow">Tema agama</div>
    <h1>Undangan pernikahan digital non muslim</h1>
    <p class="lead" style="max-width:720px">Tema khusus untuk pasangan Kristen, Katolik, Hindu, Buddha, dan Khonghucu. Setiap tema membawa simbol, salam, dan ayat atau kutipan yang sesuai, dengan susunan acara yang bisa Anda atur sendiri, mulai dari pemberkatan sampai resepsi.</p>
    <div class="cta">
      <a class="btn gold" href="#tema">Lihat kelima tema</a>
      <a class="btn line" href="${esc(waLink(pesanWA))}" target="_blank" rel="noopener">Pesan lewat WhatsApp</a>
    </div>
    ${harga ? `<p class="from">${esc(harga.replace(/\.$/, ''))} per undangan, bisa langsung dibagikan setelah disimpan.</p>` : ''}
  </div>
</section>

<section class="sec" id="tema">
  <div class="wrap">
    <h2>Pilih tema sesuai agama</h2>
    <div class="tema-grid">${tema.map(t => `
      <article class="tema-card">
        <a href="/${slugOf(t)}/"><img src="/og/contoh-${t.id}.jpg" alt="Contoh undangan pernikahan digital ${esc(t.nama)} dari Ruang Sakral" width="1200" height="630" loading="lazy"></a>
        <div class="in">
          <h3>Undangan pernikahan ${esc(t.nama)}</h3>
          <p style="margin:0">${esc(t.visual)}</p>
          <ul>${ACARA[t.id].map(a => `<li>${esc(a)}</li>`).join('')}<li>Resepsi, lengkap dengan jam dan peta</li></ul>
          <div class="links"><a href="/${slugOf(t)}/">Detail tema ${esc(t.nama)}</a><a href="/contoh-${t.id}/?to=Bapak%2FIbu%20Tamu" target="_blank" rel="noopener">Lihat contoh</a></div>
        </div>
      </article>`).join('')}
    </div>
  </div>
</section>

<section class="sec alt">
  <div class="wrap narrow">
    <h2>Menyesuaikan dengan adat keluarga</h2>
    <p>Banyak pasangan merayakan pernikahan dengan dua rangkaian: upacara keagamaan dan acara adat. Anda bisa mencantumkan keduanya sebagai acara terpisah di satu undangan. Pasangan Kristen Batak, misalnya, bisa memakai <a href="/undangan-pernikahan-adat-batak/">tema adat Batak</a> untuk pemberkatan di gereja sekaligus pesta adat. Pasangan Hindu Bali bisa memilih <a href="/undangan-pernikahan-adat-bali/">tema adat Bali</a> untuk upacara pawiwahan.</p>
    <p>Butuh inspirasi kalimat? Lihat <a href="/artikel/contoh-kata-kata-undangan-pernikahan/">contoh kata-kata undangan pernikahan</a> untuk Kristen, Katolik, Hindu, Buddha, dan berbagai adat.</p>
  </div>
</section>

<section class="sec">
  <div class="wrap">
    <h2>Isi undangan</h2>
    <div class="grid">${FITUR.map(([h, p]) => `<div class="card"><h3>${esc(h)}</h3><p>${esc(p)}</p></div>`).join('')}</div>
  </div>
</section>

<section class="sec alt">
  <div class="wrap">
    <h2>Harga</h2>
    <div class="grid price">
      <div class="card"><h3>Isi Sendiri</h3><p class="rp">${esc(H.mandiri || 'Tanya harga')}</p><p>${esc(H.mandiriKet || 'Isi sendiri lewat halaman pembuat.')}</p></div>
      <div class="card"><h3>Dibuatkan</h3><p class="rp">${esc(H.admin || 'Tanya harga')}</p><p>${esc(H.adminKet || 'Kami yang menyusun undangan Anda.')}</p></div>
      <div class="card"><h3>WO &amp; Vendor</h3><p class="rp">${esc(H.wo || 'Tanya harga')}</p><p>${esc(H.woKet || 'Paket untuk banyak pasangan.')}</p></div>
    </div>
    <p class="note">Detail paket dan cara pembayaran ada di <a href="/#harga">halaman harga</a>.</p>
  </div>
</section>

<section class="sec">
  <div class="wrap narrow">
    <h2>Pertanyaan umum</h2>
    <div class="faq">${faq.map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('')}</div>
  </div>
</section>

<section class="closing">
  <div class="wrap">
    <h2>Hari sakral Anda layak diumumkan dengan indah.</h2>
    <div class="cta"><a class="btn gold" href="${esc(waLink(pesanWA))}" target="_blank" rel="noopener">Pesan undangan</a><a class="btn line" href="/buat.html">Sudah punya kode? Mulai isi</a></div>
  </div>
</section>
</main>

<footer><div class="wrap"><a class="logo" href="/">Ruang Sakral</a><div>Undangan pernikahan digital adat, agama, dan modern · ruangsakral.id</div></div></footer>
</body>
</html>
`;
}

for (const t of TEMA) {
  const dir = path.join(root, slugOf(t));
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'index.html'), halaman(t));
  console.log(`${SITUS}/${slugOf(t)}/`);
}
fs.mkdirSync(path.join(root, HUB_SLUG), { recursive: true });
fs.writeFileSync(path.join(root, HUB_SLUG, 'index.html'), halamanNonMuslim());
console.log(`${SITUS}/${HUB_SLUG}/`);

require('./sitemap')();
