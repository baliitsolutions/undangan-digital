// Menulis sitemap.xml dari folder yang ada: beranda, halaman tema, artikel, dan contoh undangan.
// Dipanggil otomatis oleh halaman-tema.js dan artikel.js, atau langsung:  node tools/sitemap.js
const fs = require('fs');
const path = require('path');

const SITUS = 'https://ruangsakral.id';
const root = path.join(__dirname, '..');

function tulisSitemap() {
  const hari = new Date().toISOString().slice(0, 10);
  const dirs = fs.readdirSync(root, { withFileTypes: true }).filter(d => d.isDirectory()).map(d => d.name);
  const ada = d => fs.existsSync(path.join(root, d, 'index.html'));
  const tema = dirs.filter(d => d.startsWith('undangan-pernikahan-') && ada(d)).sort();
  const contoh = dirs.filter(d => d.startsWith('contoh-') && ada(d)).sort();
  const artikelDir = path.join(root, 'artikel');
  const artikel = fs.existsSync(artikelDir)
    ? fs.readdirSync(artikelDir, { withFileTypes: true }).filter(d => d.isDirectory() && ada('artikel/' + d.name)).map(d => 'artikel/' + d.name).sort()
    : [];
  const urls = [
    '',
    ...tema,
    ...(ada('artikel') ? ['artikel'] : []),
    ...artikel,
    ...contoh,
  ].map(p => `${SITUS}/${p ? p + '/' : ''}`);
  fs.writeFileSync(path.join(root, 'sitemap.xml'),
    '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    urls.map(u => `  <url><loc>${u}</loc><lastmod>${hari}</lastmod></url>`).join('\n') + '\n</urlset>\n');
  console.log(`sitemap.xml: ${urls.length} URL`);
}

module.exports = tulisSitemap;
if (require.main === module) tulisSitemap();
