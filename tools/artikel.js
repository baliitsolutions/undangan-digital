// Membuat halaman artikel dari artikel-src/<slug>.html, halaman daftar /artikel/, lalu sitemap.xml.
// Format sumber: baris pertama komentar JSON berisi metadata, sisanya isi artikel (HTML).
//   <!--{"judul": "...", "title": "...", "deskripsi": "...", "tanggal": "2026-12-19", "ringkas": "...", "terkait": ["undangan-pernikahan-adat-jawa"]}-->
//   <p>Isi artikel…</p>
// Jalankan dari folder repo:  node tools/artikel.js
const fs = require('fs');
const path = require('path');

const SITUS = 'https://ruangsakral.id';
const root = path.join(__dirname, '..');
const srcDir = path.join(root, 'artikel-src');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ld = o => JSON.stringify(o).replace(/</g, '\\u003c');
const tgl = iso => new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(iso + 'T00:00:00Z'));

// Nama tampilan halaman tema, dibaca dari judul H1 halaman tema yang sudah dibuat.
const namaTema = slug => {
  const f = path.join(root, slug, 'index.html');
  if (!fs.existsSync(f)) throw new Error(`Halaman tema tidak ditemukan: ${slug} (jalankan node tools/halaman-tema.js dulu)`);
  const h1 = (fs.readFileSync(f, 'utf8').match(/<h1>(.*?)<\/h1>/) || [])[1] || slug;
  return h1.replace(/^Undangan pernikahan digital /, 'Undangan ');
};

const artikel = fs.readdirSync(srcDir).filter(f => f.endsWith('.html')).map(f => {
  const raw = fs.readFileSync(path.join(srcDir, f), 'utf8');
  const m = raw.match(/^<!--(\{[\s\S]*?\})-->\s*/);
  if (!m) throw new Error(`Metadata JSON tidak ada di ${f}`);
  const meta = JSON.parse(m[1]);
  return { slug: f.replace(/\.html$/, ''), ...meta, isi: raw.slice(m[0].length) };
}).sort((a, b) => b.tanggal.localeCompare(a.tanggal) || a.slug.localeCompare(b.slug));

const kepala = ({ title, desc, url, img, jsonld }) => `<!DOCTYPE html>
<html lang="id">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${url}">
<meta property="og:type" content="article">
<meta property="og:site_name" content="Ruang Sakral">
<meta property="og:locale" content="id_ID">
<meta property="og:url" content="${url}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:image" content="${img}">
<meta name="twitter:card" content="summary_large_image">
${jsonld.map(o => `<script type="application/ld+json">${ld(o)}</script>`).join('\n')}
<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,500;0,600;1,500&family=Jost:wght@400;500;600&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/tema.css">
<!--GA-->
<script async src="https://www.googletagmanager.com/gtag/js?id=G-3VKJK5EKMC"></script>
<script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());
(function(){var u=new URL(location.href);Array.from(u.searchParams.keys()).forEach(function(k){if(!/^utm_/.test(k))u.searchParams.delete(k)});
gtag('config','G-3VKJK5EKMC',{page_location:u.href});})();</script>
<!--/GA-->
</head>
<body>
<header class="top"><div class="wrap"><a class="logo" href="/">Ruang Sakral</a><nav aria-label="Menu"><a href="/#tema">Semua tema</a><a href="/artikel/">Artikel</a><a href="/#harga">Harga</a><a class="btn gold sm" href="/#harga">Pesan</a></nav></div></header>
`;

const kaki = `<section class="closing">
  <div class="wrap">
    <h2>Hari sakral Anda layak diumumkan dengan indah.</h2>
    <div class="cta"><a class="btn gold" href="/#tema">Lihat semua tema undangan</a><a class="btn line" href="/buat.html">Sudah punya kode? Mulai isi</a></div>
  </div>
</section>
<footer><div class="wrap"><a class="logo" href="/">Ruang Sakral</a><div>Undangan pernikahan digital adat, agama, dan modern · ruangsakral.id</div></div></footer>
</body>
</html>
`;

const ORG = { '@type': 'Organization', name: 'Ruang Sakral', url: `${SITUS}/` };

for (const a of artikel) {
  const url = `${SITUS}/artikel/${a.slug}/`;
  const img = `${SITUS}/og/${a.gambar || 'jawa'}.jpg`;
  const lain = artikel.filter(x => x.slug !== a.slug);
  const jsonld = [
    { '@context': 'https://schema.org', '@type': 'Article', headline: a.judul, description: a.deskripsi, image: img,
      datePublished: a.tanggal, dateModified: a.diperbarui || a.tanggal, inLanguage: 'id-ID',
      author: ORG, publisher: ORG, mainEntityOfPage: url },
    { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Ruang Sakral', item: `${SITUS}/` },
      { '@type': 'ListItem', position: 2, name: 'Artikel', item: `${SITUS}/artikel/` },
      { '@type': 'ListItem', position: 3, name: a.judul, item: url },
    ] },
  ];
  const html = kepala({ title: a.title, desc: a.deskripsi, url, img, jsonld }) + `
<main>
<article class="artikel">
  <div class="wrap narrow">
    <nav class="crumb" aria-label="Breadcrumb"><a href="/">Beranda</a> / <a href="/artikel/">Artikel</a></nav>
    <h1>${esc(a.judul)}</h1>
    <p class="meta">Ruang Sakral · <time datetime="${a.tanggal}">${tgl(a.tanggal)}</time></p>
    <div class="isi">
${a.isi.trim()}
    </div>
    ${(a.terkait || []).length ? `<aside class="terkait">
      <h2>Tema undangan yang cocok</h2>
      <ul class="others">${a.terkait.map(s => `<li><a href="/${s}/">${esc(namaTema(s))}</a></li>`).join('')}</ul>
    </aside>` : ''}
    ${lain.length ? `<aside class="terkait">
      <h2>Artikel lainnya</h2>
      <ul class="daftar">${lain.map(x => `<li><a href="/artikel/${x.slug}/">${esc(x.judul)}</a></li>`).join('')}</ul>
    </aside>` : ''}
  </div>
</article>
</main>
` + kaki;
  fs.mkdirSync(path.join(root, 'artikel', a.slug), { recursive: true });
  fs.writeFileSync(path.join(root, 'artikel', a.slug, 'index.html'), html);
  console.log(url);
}

// Halaman daftar artikel
{
  const url = `${SITUS}/artikel/`;
  const title = 'Artikel Pernikahan: Inspirasi Undangan & Adat | Ruang Sakral';
  const desc = 'Panduan dan inspirasi pernikahan: contoh kata-kata undangan, susunan acara adat, dan tips menyebar undangan digital lewat WhatsApp.';
  const jsonld = [{ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Ruang Sakral', item: `${SITUS}/` },
    { '@type': 'ListItem', position: 2, name: 'Artikel', item: url },
  ] }];
  const html = kepala({ title, desc, url, img: `${SITUS}/og/jawa.jpg`, jsonld }) + `
<main>
<section class="sec">
  <div class="wrap narrow">
    <nav class="crumb" aria-label="Breadcrumb"><a href="/">Beranda</a> / <span>Artikel</span></nav>
    <h1 class="h1-gelap">Artikel pernikahan</h1>
    <p>Panduan singkat untuk calon pengantin: dari menyusun kata-kata undangan sampai mengenal rangkaian acara adat.</p>
    <div class="list-artikel">
${artikel.map(a => `      <a class="card" href="/artikel/${a.slug}/"><h2>${esc(a.judul)}</h2><p>${esc(a.ringkas || a.deskripsi)}</p><small>${tgl(a.tanggal)}</small></a>`).join('\n')}
    </div>
  </div>
</section>
</main>
` + kaki;
  fs.writeFileSync(path.join(root, 'artikel', 'index.html'), html);
  console.log(url);
}

require('./sitemap')();
