// Membuat halaman per pasangan dengan pratinjau link WhatsApp (Open Graph).
// Jalankan dari folder repo:  node tools/terbitkan.js
// Untuk tiap data/<slug>.json dibuat <slug>/index.html, link tamunya:
//   https://<situs>/<slug>/?to=Nama%20Tamu
const fs = require('fs');
const path = require('path');

const SITUS = process.env.SITUS || 'https://ruangsakral.id';
const root = path.join(__dirname, '..');
const tpl = fs.readFileSync(path.join(root, 'undangan.html'), 'utf8');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const hari = iso => { const [y, m, d] = iso.split('-').map(Number); return new Intl.DateTimeFormat('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(Date.UTC(y, m - 1, d))); };

// Halaman umum per tema untuk link buatan pembeli (?id=...): thumbnail tema tanpa nama.
for (const tema of ['bali', 'jawa', 'sunda', 'betawi', 'lampung', 'minang', 'batak', 'hindu', 'islam', 'katolik', 'kristen', 'khonghucu', 'buddha', 'modern', 'pastel']) {
  const og = `<!--OG-->
<meta name="description" content="Buka tautan untuk melihat detail acara.">
<meta property="og:type" content="website">
<meta property="og:title" content="Undangan Pernikahan">
<meta property="og:description" content="Buka tautan untuk melihat detail acara, lokasi, dan konfirmasi kehadiran.">
<meta property="og:image" content="${SITUS}/og/${tema}.jpg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<!--/OG-->`;
  fs.mkdirSync(path.join(root, tema), { recursive: true });
  fs.writeFileSync(path.join(root, tema, 'index.html'), tpl.replace(/<!--OG-->[\s\S]*?<!--\/OG-->/, og).replace('<meta charset="utf-8">', '<meta charset="utf-8">\n<base href="../">'));
  console.log(`${SITUS}/${tema}/?id=...`);
}

for (const f of fs.readdirSync(path.join(root, 'data')).filter(f => f.endsWith('.json'))) {
  const slug = f.replace(/\.json$/, '');
  if (!/^[a-z0-9-]+$/.test(slug)) { console.warn('Lewati, nama file harus huruf kecil/angka/strip:', f); continue; }
  const D = JSON.parse(fs.readFileSync(path.join(root, 'data', f), 'utf8'));
  const tema = ['jawa', 'sunda', 'betawi', 'lampung', 'minang', 'batak', 'hindu', 'islam', 'katolik', 'kristen', 'khonghucu', 'buddha', 'modern', 'pastel'].includes(D.tema) ? D.tema : 'bali';
  const dua = `${D.pria?.panggilan || ''} & ${D.wanita?.panggilan || ''}`;
  const judul = D.judulBagikan || `Pernikahan ${dua}`;
  const a = (D.acara || []).find(x => x && x.tanggal);
  const desk = D.deskripsiBagikan || [a && hari(a.tanggal), a && a.tempat].filter(Boolean).join(' · ');
  const gambar = /^https:\/\//.test(D.sampul || '') ? D.sampul
    : fs.existsSync(path.join(root, 'og', slug + '.jpg')) ? `${SITUS}/og/${slug}.jpg`
    : /^(img|og)\//.test(D.sampul || '') ? `${SITUS}/${D.sampul}`
    : `${SITUS}/og/${tema}.jpg`;
  const og = `<!--OG-->
<meta name="description" content="${esc(desk)}">
<meta property="og:type" content="website">
<meta property="og:url" content="${esc(SITUS + '/' + slug + '/')}">
<meta property="og:title" content="${esc(judul)}">
<meta property="og:description" content="${esc(desk)}">
<meta property="og:image" content="${esc(gambar)}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<!--/OG-->`;
  // Undangan pelanggan tidak diindeks Google (privasi); halaman contoh-* tetap boleh diindeks sebagai etalase tema.
  const tplSlug = slug.startsWith('contoh-') ? tpl.replace('<meta name="robots" content="noindex">\n', '') : tpl;
  const html = tplSlug
    .replace(/<!--OG-->[\s\S]*?<!--\/OG-->/, og)
    .replace('<meta charset="utf-8">', '<meta charset="utf-8">\n<base href="../">')
    .replace(/<title>.*?<\/title>/, `<title>${esc(judul)}</title>`)
    .replace('<script>\n{', `<script>window.UNDANGAN = ${JSON.stringify(slug)};</script>\n<script>\n{`);
  fs.mkdirSync(path.join(root, slug), { recursive: true });
  fs.writeFileSync(path.join(root, slug, 'index.html'), html);
  console.log(`${SITUS}/${slug}/   (gambar: ${gambar})`);
}
