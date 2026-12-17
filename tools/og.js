// Membuat gambar pratinjau link (1200x630) untuk tiap data/<slug>.json, plus og/bali.jpg, og/jawa.jpg, og/sunda.jpg, og/betawi.jpg umum.
// Butuh Google Chrome dan puppeteer-core:  npm i puppeteer-core
// Jalankan:  CHROME=/path/ke/chrome node tools/og.js   lalu  node tools/terbitkan.js
// Pasangan yang punya foto sampul (field "sampul") tidak perlu gambar ini.
const fs = require('fs'), path = require('path'), http = require('http');
const puppeteer = require('puppeteer-core');
const root = path.join(__dirname, '..');
const types = { '.html': 'text/html', '.json': 'application/json', '.js': 'text/javascript' };
const srv = http.createServer((q, r) => {
  const f = path.join(root, decodeURIComponent(q.url.split('?')[0]).replace(/\.\./g, ''));
  fs.readFile(f, (e, b) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': types[path.extname(f)] || 'application/octet-stream' }); r.end(b); });
}).listen(0);

(async () => {
  const port = srv.address().port;
  const b = await puppeteer.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const pg = await b.newPage();
  await pg.setViewport({ width: 1200, height: 630 });
  fs.mkdirSync(path.join(root, 'og'), { recursive: true });
  const jobs = fs.readdirSync(path.join(root, 'data')).filter(f => f.endsWith('.json')).map(f => ({ slug: f.slice(0, -5), out: f.slice(0, -5), umum: false }))
    .concat([{ slug: 'contoh-bali', out: 'bali', umum: true }, { slug: 'contoh-jawa', out: 'jawa', umum: true }, { slug: 'contoh-sunda', out: 'sunda', umum: true }, { slug: 'contoh-betawi', out: 'betawi', umum: true }, { slug: 'contoh-lampung', out: 'lampung', umum: true }, { slug: 'contoh-minang', out: 'minang', umum: true }, { slug: 'contoh-batak', out: 'batak', umum: true }, { slug: 'contoh-hindu', out: 'hindu', umum: true }, { slug: 'contoh-islam', out: 'islam', umum: true }, { slug: 'contoh-katolik', out: 'katolik', umum: true }, { slug: 'contoh-kristen', out: 'kristen', umum: true }, { slug: 'contoh-khonghucu', out: 'khonghucu', umum: true }, { slug: 'contoh-buddha', out: 'buddha', umum: true }, { slug: 'contoh-modern', out: 'modern', umum: true }, { slug: 'contoh-pastel', out: 'pastel', umum: true }]);
  for (const j of jobs) {
    await pg.goto(`http://localhost:${port}/undangan.html?u=${j.slug}`, { waitUntil: 'networkidle0' });
    await pg.evaluate(async umum => {
      let art = document.querySelector('#cover .art').outerHTML.replace('class="art mono"', 'class="art mono" style="width:300px!important;font-size:110px"');
      const defs = document.querySelector('body > svg').outerHTML;
      if (umum) art = art.replace(/<span>[^<]*<\/span>/g, '<span></span>');
      const names = umum ? 'Undangan Pernikahan' : document.querySelector('#cover h1').textContent;
      const date = umum ? '' : (document.querySelector('#hero .date')?.textContent || '');
      document.body.className = '';
      document.body.innerHTML = `${defs}<div style="width:1200px;height:630px;display:grid;grid-template-columns:520px 1fr;align-items:center;gap:20px;padding:0 70px 0 40px;background:radial-gradient(120% 90% at 30% 30%,var(--d2),var(--d) 70%);color:var(--on,#fbf3ec)">
        <div style="width:520px">${art.replace('class="art"', art.startsWith('<img') ? 'style="max-height:540px;max-width:500px;width:auto;height:auto;display:block;margin:0 auto"' : 'style="width:520px;height:auto;display:block"')}</div>
        <div style="text-align:center">${umum ? '' : '<p style="margin:0;font:500 28px Jost,sans-serif;opacity:.85">Undangan pernikahan</p>'}
        <p class="script" style="margin:8px 0;font-size:${umum ? 88 : 116}px;line-height:1.05;color:var(--acc2)">${names}</p>
        <p style="margin:0;font:400 34px var(--hf)">${date}</p></div></div>`;
      await document.fonts.ready; await Promise.all([...document.images].map(i => i.complete ? 0 : new Promise(r => i.onload = i.onerror = r)));
    }, j.umum);
    await pg.screenshot({ path: path.join(root, 'og', j.out + '.jpg'), type: 'jpeg', quality: 82 });
    console.log('og/' + j.out + '.jpg');
  }
  await b.close(); srv.close();
})();
