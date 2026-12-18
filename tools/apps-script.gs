// Server gratis untuk undangan digital, berjalan di Google Apps Script milik Anda.
// Fungsinya: simpan undangan buatan pembeli, simpan foto ke Google Drive, cek kode pembelian, simpan ucapan & RSVP.
//
// PEMASANGAN (sekali saja)
// 1. Buat Google Sheet baru, misalnya "Undangan Digital". Menu Ekstensi > Apps Script, hapus isinya, tempel seluruh kode ini, Simpan.
// 2. Jalankan fungsi "siapkan" sekali (pilih di daftar fungsi, klik Run), lalu izinkan akses Drive & Sheets.
// 3. Deploy > New deployment > Select type: Web app. Execute as: Me. Who has access: Anyone. Klik Deploy.
// 4. Salin URL Web app (berakhiran /exec) dan tempel ke file config.js di repositori:  window.API = 'https://script.google.com/macros/s/.../exec';
// Setiap kali kode ini diubah: Deploy > Manage deployments > Edit > Version: New version > Deploy (URL tetap sama).
//
// MENJUAL
// Setelah pembeli membayar, tambahkan satu baris di sheet "Kode": kolom kode diisi kode unik (misalnya UND-7F3K),
// kolom catatan boleh diisi nama pembeli. Kirim kode itu ke pembeli bersama link buat.html.
// Pembeli memakai kode untuk menyimpan undangannya. Kode yang sama dipakai untuk mengubah undangan nanti.
// Kolom status: isi "nonaktif" untuk memblokir kode.
//
// KUNCI (agar satu kode hanya untuk satu pasangan)
// - nama_terkunci: diisi otomatis dengan nama panggilan mempelai saat pertama disimpan. Setelah itu nama panggilan
//   tidak bisa diganti pembeli. Untuk membuka kunci (misalnya ada salah ketik), kosongkan sel ini.
// - edit_sampai: diisi otomatis = tanggal acara terakhir + HARI_SETELAH_ACARA, paling lama BATAS_HARI sejak pertama disimpan.
//   Setelah lewat, kode tidak bisa dipakai mengedit, tetapi link undangan tetap bisa dibuka tamu.
// - perpanjang_sampai: isi tanggal di sini untuk memperpanjang masa edit seorang pembeli (mengalahkan edit_sampai).
//
// MANAJEMEN TAMU & SCAN QR
// - Kolom fitur_scan di sheet "Kode": isi "ya" untuk mengaktifkan daftar tamu + scan QR bagi kode itu
//   (atau ubah SCAN_SEMUA menjadi true agar aktif untuk semua kode).
// - Pembeli mengelola daftar tamu di ruangsakral.id/tamu.html dengan kodenya. Tiap tamu mendapat link pribadi berisi QR.
// - Penerima tamu membuka halaman scan dengan PIN (kolom pin_penerima, dibuat otomatis). PIN hanya bisa check-in,
//   tidak bisa mengubah undangan. Data tamu dan jam kedatangan ada di sheet "Tamu".
//
// GAMBAR PRATINJAU WHATSAPP (foto mempelai)
// - Setiap kali undangan disimpan, server menulis halaman kecil ruangsakral.id/u/<id>/ ke GitHub berisi judul dan foto
//   mempelai, sehingga link yang dibagikan menampilkan foto mereka di WhatsApp.
// - Perlu token GitHub: Project Settings > Script Properties > tambah GITHUB_TOKEN (fine-grained token, hanya repo
//   undangan-digital, izin Contents: Read and write). Tanpa token, link tetap jalan dengan gambar tema umum.

const BATAS_FOTO = 40;            // jumlah foto maksimal per kode
const BATAS_UKURAN = 1.5e6;       // ukuran maksimal per foto (byte), setelah dikompres oleh editor
const HARI_SETELAH_ACARA = 30;    // masa edit berakhir sekian hari setelah tanggal acara terakhir
const BATAS_HARI = 365;           // masa edit paling lama sekian hari sejak pertama disimpan
const KOLOM = ['kode', 'id', 'status', 'catatan', 'jumlah_foto', 'dibuat', 'diubah', 'nama_terkunci', 'edit_sampai', 'perpanjang_sampai', 'fitur_scan', 'pin_penerima'];
const SCAN_SEMUA = false;         // true = fitur daftar tamu & scan QR aktif untuk semua kode
const BATAS_TAMU = 1500;          // jumlah tamu maksimal per undangan
const REPO = 'baliitsolutions/undangan-digital';
const SITUS = 'https://ruangsakral.id';
const KOLOM_TAMU = ['undangan', 'kode_tamu', 'nama', 'jumlah', 'grup', 'dibuat', 'hadir_pada', 'jumlah_datang', 'catatan'];

function siapkan() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const buat = (nama, kolom) => { const sh = ss.getSheetByName(nama) || ss.insertSheet(nama); if (sh.getLastRow() === 0) sh.appendRow(kolom); return sh; };
  const k = buat('Kode', KOLOM);
  k.getRange(1, 1, 1, KOLOM.length).setValues([KOLOM]);   // menambah kolom baru pada sheet lama
  buat('Undangan', ['id', 'kode', 'data', 'diubah']);
  buat('Ucapan', ['waktu', 'undangan', 'nama', 'hadir', 'jumlah', 'ucapan']);
  buat('Tamu', KOLOM_TAMU);
  folder_();
}

function sheet_(nama) { return SpreadsheetApp.getActiveSpreadsheet().getSheetByName(nama); }
function json_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function folder_() {
  const p = PropertiesService.getScriptProperties();
  let id = p.getProperty('FOLDER');
  if (id) { try { return DriveApp.getFolderById(id); } catch (e) {} }
  const f = DriveApp.createFolder('Foto Undangan Digital');
  p.setProperty('FOLDER', f.getId());
  return f;
}
function tgl_(d) { return Utilities.formatDate(d, Session.getScriptTimeZone(), 'dd/MM/yyyy'); }
function cariKode_(kode) {
  kode = String(kode || '').trim().toUpperCase();
  if (!kode) return null;
  const sh = sheet_('Kode'), v = sh.getDataRange().getValues();
  for (let i = 1; i < v.length; i++) {
    if (String(v[i][0]).trim().toUpperCase() === kode) {
      if (String(v[i][2]).toLowerCase() === 'nonaktif') return null;
      const sampai = v[i][9] instanceof Date ? v[i][9] : v[i][8] instanceof Date ? v[i][8] : null;
      return { row: i + 1, id: v[i][1], foto: Number(v[i][4]) || 0, dibuat: v[i][5] instanceof Date ? v[i][5] : null,
        nama: String(v[i][7] || ''), sampai, manual: v[i][9] instanceof Date,
        scan: SCAN_SEMUA || /^(ya|y|aktif|1|true)$/i.test(String(v[i][10] || '').trim()), pin: String(v[i][11] || '').replace(/^'/, '') };
    }
  }
  return null;
}
// Kode yang masa editnya sudah lewat: kembalikan pesan galat, atau '' bila masih boleh mengedit.
function habis_(k) {
  if (!k.sampai) return '';
  const akhir = new Date(k.sampai); akhir.setHours(23, 59, 59);
  return new Date() > akhir ? 'Masa edit kode ini berakhir pada ' + tgl_(k.sampai) + '. Undangan tetap bisa dibuka tamu. Hubungi penjual bila perlu perubahan.' : '';
}
const kunciNama_ = u => [u.pria && u.pria.panggilan, u.wanita && u.wanita.panggilan].map(n => String(n || '').toLowerCase().replace(/[^a-z0-9]/g, '')).join('&');
const tampilNama_ = u => String((u.pria && u.pria.panggilan) || '').trim() + ' & ' + String((u.wanita && u.wanita.panggilan) || '').trim();
function idBaru_() {
  const huruf = 'abcdefghjkmnpqrstuvwxyz23456789';
  let s = '';
  for (let i = 0; i < 8; i++) s += huruf[Math.floor(Math.random() * huruf.length)];
  return s;
}

// ===== Tamu =====
function sheetTamu_() { const ss = SpreadsheetApp.getActiveSpreadsheet(); let sh = ss.getSheetByName('Tamu'); if (!sh) { sh = ss.insertSheet('Tamu'); sh.appendRow(KOLOM_TAMU); } return sh; }
function kodeTamu_(ada) {
  const huruf = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  for (;;) { let s = ''; for (let i = 0; i < 8; i++) s += huruf[Math.floor(Math.random() * huruf.length)]; if (!ada.has(s)) { ada.add(s); return s; } }
}
const jam_ = d => d instanceof Date ? Utilities.formatDate(d, Session.getScriptTimeZone(), 'dd/MM HH:mm') : '';
const barisTamu_ = r => ({ kt: r[1], nama: r[2], jumlah: Number(r[3]) || 1, grup: r[4], hadir: jam_(r[6]), datang: Number(r[7]) || 0 });
function daftarTamu_(id) { return sheetTamu_().getDataRange().getValues().slice(1).filter(r => r[0] === id).map(barisTamu_); }
function pinUntuk_(k) {
  if (k.pin) return k.pin;
  const pin = String(Math.floor(100000 + Math.random() * 900000));
  sheet_('Kode').getRange(k.row, 12).setValue("'" + pin);
  return pin;
}
// Cari undangan dari id + PIN penerima tamu
function cariPin_(id, pin) {
  id = String(id || ''); pin = String(pin || '').trim();
  if (!id || !pin) return null;
  const v = sheet_('Kode').getDataRange().getValues();
  for (let i = 1; i < v.length; i++) if (v[i][1] === id && String(v[i][11]).replace(/^'/, '') === pin && String(v[i][2]).toLowerCase() !== 'nonaktif') return { row: i + 1, id };
  return null;
}
function rekap_(list) {
  const undang = list.reduce((a, t) => a + t.jumlah, 0), datang = list.filter(t => t.hadir);
  return { tamu: list.length, orang: undang, hadir: datang.length, orangHadir: datang.reduce((a, t) => a + (t.datang || t.jumlah), 0) };
}

// ===== Halaman pratinjau WhatsApp per undangan =====
const ogAktif_ = () => !!PropertiesService.getScriptProperties().getProperty('GITHUB_TOKEN');
const urlFoto_ = v => /^https:\/\/[^\s"'<>]+$/.test(String(v || '')) ? String(v) : '';
function htmlOG_(id, u) {
  const e = t => String(t || '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const tema = /^[a-z]+$/.test(u.tema || '') ? u.tema : 'bali';
  const foto = urlFoto_(u.fotoBerdua) || urlFoto_(u.sampul) || urlFoto_(u.pria && u.pria.foto) || urlFoto_(u.wanita && u.wanita.foto) || urlFoto_((u.galeri || [])[0]);
  const judul = 'Undangan Pernikahan ' + tampilNama_(u);
  const a = (u.acara || []).find(x => /^\d{4}-\d{2}-\d{2}$/.test(x && x.tanggal || ''));
  let ket = 'Dengan hormat, kami mengundang Anda. Buka untuk melihat detail acara.';
  if (a) { const t = new Date(a.tanggal + 'T12:00:00'); const bln = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
    ket = t.getDate() + ' ' + bln[t.getMonth()] + ' ' + t.getFullYear() + (a.tempat ? ' · ' + a.tempat : '') + '. Buka untuk melihat detail acara.'; }
  const img = foto || SITUS + '/og/' + tema + '.jpg';
  return '<!DOCTYPE html>\n<html lang="id"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">\n' +
    '<title>' + e(judul) + '</title><meta name="robots" content="noindex">\n' +
    '<meta property="og:type" content="website"><meta property="og:site_name" content="Ruang Sakral">\n' +
    '<meta property="og:title" content="' + e(judul) + '"><meta property="og:description" content="' + e(ket) + '">\n' +
    '<meta property="og:image" content="' + e(img) + '"><meta name="twitter:card" content="summary_large_image">\n' +
    '<script>location.replace("/' + tema + '/" + (location.search ? location.search + "&" : "?") + "id=' + id + '" + location.hash)</script>\n' +
    '</head><body style="font-family:sans-serif;text-align:center;padding:40px"><a href="/' + tema + '/?id=' + id + '">Buka undangan</a></body></html>\n';
}
// Menulis u/<id>/index.html ke GitHub bila isinya berubah. Gagal tidak menghentikan penyimpanan.
function terbitOG_(id, u) {
  const props = PropertiesService.getScriptProperties(), token = props.getProperty('GITHUB_TOKEN');
  if (!token) return false;
  try {
    const html = htmlOG_(id, u);
    const hash = Utilities.base64Encode(Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, html, Utilities.Charset.UTF_8));
    if (props.getProperty('og_' + id) === hash) return true;
    const url = 'https://api.github.com/repos/' + REPO + '/contents/u/' + id + '/index.html';
    const h = { Authorization: 'Bearer ' + token, Accept: 'application/vnd.github+json' };
    const ada = UrlFetchApp.fetch(url, { headers: h, muteHttpExceptions: true });
    const body = { message: 'Pratinjau undangan ' + id, content: Utilities.base64Encode(html, Utilities.Charset.UTF_8) };
    if (ada.getResponseCode() === 200) body.sha = JSON.parse(ada.getContentText()).sha;
    const r = UrlFetchApp.fetch(url, { method: 'put', headers: h, contentType: 'application/json', payload: JSON.stringify(body), muteHttpExceptions: true });
    if (r.getResponseCode() < 300) { props.setProperty('og_' + id, hash); return true; }
    console.warn('Gagal menulis pratinjau: ' + r.getResponseCode() + ' ' + r.getContentText().slice(0, 300));
  } catch (err) { console.warn('Gagal menulis pratinjau: ' + err); }
  return false;
}
// Jalankan sekali dari editor (pilih ujiToken, klik Run) untuk memeriksa token GitHub.
function ujiToken() {
  const token = PropertiesService.getScriptProperties().getProperty('GITHUB_TOKEN');
  if (!token) { console.log('GITHUB_TOKEN belum diisi di Script Properties.'); return; }
  const r = UrlFetchApp.fetch('https://api.github.com/repos/' + REPO, { headers: { Authorization: 'Bearer ' + token }, muteHttpExceptions: true });
  const j = JSON.parse(r.getContentText());
  console.log(r.getResponseCode() === 200 ? 'Token OK. Izin tulis: ' + !!(j.permissions && j.permissions.push) : 'Token ditolak: ' + r.getResponseCode() + ' ' + (j.message || ''));
}

// Ucapan & RSVP milik satu undangan (terbaru dulu), untuk halaman tamu.html
function rsvp_(id) {
  const key = 'ucapan-' + id;
  return sheet_('Ucapan').getDataRange().getValues().slice(1).filter(r => r[1] === key).reverse().slice(0, 1000)
    .map(r => ({ waktu: r[0] instanceof Date ? Utilities.formatDate(r[0], Session.getScriptTimeZone(), 'dd/MM/yyyy HH:mm') : String(r[0]), nama: r[2], hadir: r[3], jumlah: Number(r[4]) || 1, ucapan: r[5] }));
}

function doGet(e) {
  const q = e.parameter || {};
  if (q.id) {
    const v = sheet_('Undangan').getDataRange().getValues();
    for (let i = 1; i < v.length; i++) if (v[i][0] === q.id) return ContentService.createTextOutput(v[i][2]).setMimeType(ContentService.MimeType.JSON);
    return json_({ error: 'Undangan tidak ditemukan' });
  }
  if (q.kode) {
    // Muat ulang undangan milik kode ini ke editor.
    const k = cariKode_(q.kode);
    if (!k) return json_({ error: 'Kode tidak dikenal' });
    const h = habis_(k); if (h) return json_({ error: h });
    const info = { ok: true, og: ogAktif_(), namaTerkunci: k.nama, editSampai: k.sampai ? tgl_(k.sampai) : '' };
    if (!k.id) return json_(Object.assign(info, { baru: true }));
    const v = sheet_('Undangan').getDataRange().getValues();
    for (let i = 1; i < v.length; i++) if (v[i][0] === k.id) return json_(Object.assign(info, { id: k.id, data: JSON.parse(v[i][2]) }));
    return json_(Object.assign(info, { baru: true }));
  }
  if (q.tamu && q.u) {
    // Kartu masuk tamu: hanya nama & jumlah untuk kode tamu ini
    const r = sheetTamu_().getDataRange().getValues().find(r => r[0] === q.u && r[1] === String(q.tamu).toUpperCase());
    return json_(r ? { ok: true, nama: r[2], jumlah: Number(r[3]) || 1 } : { error: 'Tamu tidak ditemukan' });
  }
  if (q.undangan) {
    const rows = sheet_('Ucapan').getDataRange().getValues().slice(1)
      .filter(r => r[1] === q.undangan).reverse()
      .map(r => ({ nama: r[2], hadir: r[3], jumlah: r[4], ucapan: r[5] }));
    return json_(rows);
  }
  return json_({ ok: true });
}

function doPost(e) {
  const d = JSON.parse((e.postData && e.postData.contents) || '{}');
  const clip = (v, n) => String(v || '').slice(0, n);

  if (d.aksi === 'cek') {
    const k = cariKode_(d.kode);
    if (!k) return json_({ error: 'Kode tidak dikenal' });
    const h = habis_(k); return json_(h ? { error: h } : { ok: true });
  }

  if (d.aksi === 'unggah') {
    const lock = LockService.getScriptLock(); lock.waitLock(20000);
    try {
      const k = cariKode_(d.kode);
      if (!k) return json_({ error: 'Kode tidak dikenal' });
      const h = habis_(k); if (h) return json_({ error: h });
      if (k.foto >= BATAS_FOTO) return json_({ error: 'Batas ' + BATAS_FOTO + ' foto tercapai' });
      const bytes = Utilities.base64Decode(String(d.data || ''));
      if (bytes.length > BATAS_UKURAN) return json_({ error: 'Foto terlalu besar' });
      const blob = Utilities.newBlob(bytes, 'image/jpeg', clip(d.kode, 20) + '-' + Date.now() + '.jpg');
      const file = folder_().createFile(blob);
      file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
      sheet_('Kode').getRange(k.row, 5).setValue(k.foto + 1);
      return json_({ ok: true, url: 'https://lh3.googleusercontent.com/d/' + file.getId() });
    } finally { lock.releaseLock(); }
  }

  if (d.aksi === 'simpan') {
    const lock = LockService.getScriptLock(); lock.waitLock(20000);
    try {
      const k = cariKode_(d.kode);
      if (!k) return json_({ error: 'Kode tidak dikenal' });
      const h = habis_(k); if (h) return json_({ error: h });
      const u = d.undangan || {};
      const data = JSON.stringify(u);
      if (data.length > 45000) return json_({ error: 'Data terlalu panjang' });
      // Kunci nama panggilan mempelai
      const kunci = kunciNama_(u);
      if (kunci === '&' || !u.pria || !u.wanita || !String(u.pria.panggilan || '').trim() || !String(u.wanita.panggilan || '').trim()) return json_({ error: 'Isi nama panggilan kedua mempelai dulu.' });
      if (k.nama && kunciNama_({ pria: { panggilan: k.nama.split('&')[0] }, wanita: { panggilan: k.nama.split('&').slice(1).join('&') } }) !== kunci)
        return json_({ error: 'Nama mempelai untuk kode ini terkunci (' + k.nama + '). Hubungi penjual bila ada salah ketik.' });
      const kode = sheet_('Kode'), und = sheet_('Undangan');
      let id = k.id, dibuat = k.dibuat;
      if (!id) { id = idBaru_(); dibuat = new Date(); kode.getRange(k.row, 2).setValue(id); kode.getRange(k.row, 6).setValue(dibuat); }
      if (!dibuat) dibuat = new Date();
      kode.getRange(k.row, 7).setValue(new Date());
      if (!k.nama) kode.getRange(k.row, 8).setValue(tampilNama_(u));
      // Masa edit: tanggal acara terakhir + HARI_SETELAH_ACARA, paling lama BATAS_HARI sejak pertama disimpan
      const tgl = (u.acara || []).map(a => /^\d{4}-\d{2}-\d{2}$/.test(a && a.tanggal || '') ? new Date(a.tanggal + 'T00:00:00') : null).filter(Boolean);
      const batas = new Date(dibuat.getTime() + BATAS_HARI * 864e5);
      let sampai = tgl.length ? new Date(Math.max.apply(null, tgl) + HARI_SETELAH_ACARA * 864e5) : batas;
      if (sampai > batas) sampai = batas;
      kode.getRange(k.row, 9).setValue(sampai);
      const v = und.getDataRange().getValues();
      let baris = 0;
      for (let i = 1; i < v.length; i++) if (v[i][0] === id) { baris = i + 1; break; }
      if (baris) und.getRange(baris, 3, 1, 2).setValues([[data, new Date()]]);
      else und.appendRow([id, clip(d.kode, 20), data, new Date()]);
      const og = terbitOG_(id, u);
      return json_({ ok: true, id, og, namaTerkunci: k.nama || tampilNama_(u), editSampai: tgl_(k.manual ? k.sampai : sampai) });
    } finally { lock.releaseLock(); }
  }

  if (d.aksi === 'tamu') {
    // Pembeli mengelola daftar tamu dengan kode pembeliannya
    const lock = LockService.getScriptLock(); lock.waitLock(20000);
    try {
      const k = cariKode_(d.kode);
      if (!k) return json_({ error: 'Kode tidak dikenal' });
      if (!k.id) return json_({ error: 'Simpan undangan Anda dulu di halaman editor, baru buka halaman ini.' });
      if (!k.scan && d.op && d.op !== 'daftar') return json_({ error: 'Fitur daftar tamu & scan QR belum aktif untuk kode ini. Hubungi penjual untuk mengaktifkan.', nonaktif: true });
      const sh = sheetTamu_();
      if (d.op === 'tambah') {
        const v = sh.getDataRange().getValues();
        const punya = v.filter(r => r[0] === k.id).length;
        const baru = (d.tamu || []).map(t => ({ nama: clip(t.nama, 80).trim(), jumlah: Math.max(1, Math.min(20, parseInt(t.jumlah, 10) || 1)), grup: clip(t.grup, 40) })).filter(t => t.nama);
        if (punya + baru.length > BATAS_TAMU) return json_({ error: 'Batas ' + BATAS_TAMU + ' tamu per undangan.' });
        const ada = new Set(v.map(r => String(r[1])));
        const rows = baru.map(t => [k.id, kodeTamu_(ada), t.nama, t.jumlah, t.grup, new Date(), '', '', '']);
        if (rows.length) sh.getRange(sh.getLastRow() + 1, 1, rows.length, KOLOM_TAMU.length).setValues(rows);
      } else if (d.op === 'hapus' || d.op === 'ubah') {
        const v = sh.getDataRange().getValues();
        for (let i = v.length - 1; i >= 1; i--) if (v[i][0] === k.id && v[i][1] === d.kt) {
          if (d.op === 'hapus') sh.deleteRow(i + 1);
          else sh.getRange(i + 1, 3, 1, 3).setValues([[clip(d.nama, 80) || v[i][2], Math.max(1, Math.min(20, parseInt(d.jumlah, 10) || 1)), clip(d.grup, 40)]]);
          break;
        }
      }
      const list = k.scan ? daftarTamu_(k.id) : [];
      let tema = 'bali', judul = k.nama;
      const uv = sheet_('Undangan').getDataRange().getValues();
      for (let i = 1; i < uv.length; i++) if (uv[i][0] === k.id) { try { const u = JSON.parse(uv[i][2]); tema = u.tema || tema; judul = tampilNama_(u); } catch (e) {} break; }
      return json_({ ok: true, id: k.id, tema, judul, og: ogAktif_(), scan: !!k.scan, pin: k.scan ? pinUntuk_(k) : '', tamu: list, rekap: rekap_(list), rsvp: rsvp_(k.id) });
    } finally { lock.releaseLock(); }
  }

  if (d.aksi === 'penerima') {
    // Halaman scan: masuk dengan PIN, lihat daftar & rekap
    const u = cariPin_(d.id, d.pin);
    if (!u) return json_({ error: 'PIN salah' });
    const list = daftarTamu_(u.id);
    const kv = sheet_('Kode').getRange(u.row, 8).getValue();
    return json_({ ok: true, judul: String(kv || ''), tamu: list, rekap: rekap_(list) });
  }

  if (d.aksi === 'checkin') {
    const lock = LockService.getScriptLock(); lock.waitLock(20000);
    try {
      const u = cariPin_(d.id, d.pin);
      if (!u) return json_({ error: 'PIN salah' });
      const sh = sheetTamu_();
      if (d.baru) {
        // Tamu datang tanpa undangan pribadi: dicatat langsung sebagai hadir
        const ada = new Set(sh.getDataRange().getValues().map(r => String(r[1])));
        const n = Math.max(1, Math.min(20, parseInt(d.jumlah, 10) || 1));
        const row = [u.id, kodeTamu_(ada), clip(d.nama, 80) || 'Tamu', n, 'Datang langsung', new Date(), new Date(), n, 'tanpa undangan pribadi'];
        sh.appendRow(row);
        const list = daftarTamu_(u.id);
        return json_({ ok: true, status: 'baru', tamu: barisTamu_(row), rekap: rekap_(list) });
      }
      const kt = String(d.kt || '').toUpperCase().replace(/^RSK-/, '').trim();
      const v = sh.getDataRange().getValues();
      for (let i = 1; i < v.length; i++) if (v[i][0] === u.id && v[i][1] === kt) {
        let status = 'sudah';
        if (!(v[i][6] instanceof Date)) {
          status = 'baru';
          v[i][6] = new Date(); v[i][7] = Math.max(1, Math.min(20, parseInt(d.jumlah, 10) || Number(v[i][3]) || 1));
          sh.getRange(i + 1, 7, 1, 2).setValues([[v[i][6], v[i][7]]]);
        }
        const list = daftarTamu_(u.id);
        return json_({ ok: true, status, tamu: barisTamu_(v[i]), rekap: rekap_(list) });
      }
      const lain = v.some(r => r[1] === kt);
      return json_({ ok: false, status: lain ? 'lain' : 'tidak', error: lain ? 'QR ini untuk undangan lain.' : 'QR tidak dikenal.' });
    } finally { lock.releaseLock(); }
  }

  // Ucapan & RSVP dari tamu
  sheet_('Ucapan').appendRow([new Date(), clip(d.undangan, 80), clip(d.nama, 80), clip(d.hadir, 20), clip(d.jumlah, 3), clip(d.ucapan, 1000)]);
  return json_({ ok: true });
}

// ===== Menu "Undangan" di Google Sheet (untuk penjual) =====
// Setelah menempel kode ini, Simpan, lalu muat ulang (refresh) Google Sheet. Menu "Undangan" muncul di samping menu Bantuan.
// Menu ini tidak perlu Deploy ulang.

const LINK_EDITOR = 'https://ruangsakral.id/buat.html';
const LINK_TAMU = 'https://ruangsakral.id/tamu.html';

function onOpen() {
  SpreadsheetApp.getUi().createMenu('Undangan')
    .addItem('Buat 20 kode baru', 'buatKode20')
    .addItem('Buat kode baru (jumlah bebas)…', 'buatKodeJumlah')
    .addSeparator()
    .addItem('Ambil kode untuk pembeli baru', 'ambilKode')
    .addItem('Pesan untuk pembeli (baris terpilih)', 'pesanBarisIni')
    .addItem('Aktifkan scan QR (baris terpilih)', 'aktifkanScan')
    .addToUi();
}

function buatKode20() { buatKode_(20); }
function buatKodeJumlah() {
  const ui = SpreadsheetApp.getUi();
  const r = ui.prompt('Buat kode baru', 'Berapa kode yang ingin dibuat? (1-200)', ui.ButtonSet.OK_CANCEL);
  if (r.getSelectedButton() !== ui.Button.OK) return;
  const n = Math.max(1, Math.min(200, parseInt(r.getResponseText(), 10) || 0));
  buatKode_(n);
}
function buatKode_(n) {
  const sh = sheet_('Kode');
  const ada = new Set(sh.getDataRange().getValues().slice(1).map(r => String(r[0]).toUpperCase()));
  const huruf = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  const baris = [];
  while (baris.length < n) {
    let k = 'UND-';
    for (let i = 0; i < 5; i++) k += huruf[Math.floor(Math.random() * huruf.length)];
    if (ada.has(k)) continue;
    ada.add(k);
    baris.push([k, '', 'tersedia', '', 0, '', '', '', '', '', SCAN_SEMUA ? 'ya' : '', '']);
  }
  if (sh.getRange(1, 11).getValue() !== 'fitur_scan') sh.getRange(1, 1, 1, KOLOM.length).setValues([KOLOM]);
  sh.getRange(sh.getLastRow() + 1, 1, baris.length, KOLOM.length).setValues(baris);
  SpreadsheetApp.getUi().alert(n + ' kode baru ditambahkan dengan status "tersedia".');
}

// Mengambil kode "tersedia" paling atas, menandainya "terjual", menulis nama pembeli, dan menampilkan pesan siap kirim.
function ambilKode() {
  const ui = SpreadsheetApp.getUi();
  const sh = sheet_('Kode'), v = sh.getDataRange().getValues();
  let row = -1;
  for (let i = 1; i < v.length; i++) if (String(v[i][2]).toLowerCase() === 'tersedia') { row = i + 1; break; }
  if (row < 0) { ui.alert('Stok kode habis. Pakai menu "Buat 20 kode baru" dulu.'); return; }
  const r = ui.prompt('Pembeli baru', 'Nama pembeli (untuk catatan):', ui.ButtonSet.OK_CANCEL);
  if (r.getSelectedButton() !== ui.Button.OK) return;
  const scan = SCAN_SEMUA || ui.alert('Fitur scan QR', 'Apakah pembeli ini juga membeli fitur daftar tamu & scan QR?', ui.ButtonSet.YES_NO) === ui.Button.YES;
  sh.getRange(row, 3, 1, 2).setValues([['terjual', r.getResponseText() + ' · ' + Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'dd/MM/yyyy')]]);
  sh.getRange(row, 11).setValue(scan ? 'ya' : '');
  sh.setActiveRange(sh.getRange(row, 1));
  tampilkanPesan_(String(v[row - 1][0]), scan);
}

// Menampilkan pesan untuk kode di baris yang sedang dipilih (misalnya untuk mengirim ulang).
function pesanBarisIni() {
  const sh = SpreadsheetApp.getActiveSheet();
  if (sh.getName() !== 'Kode') { SpreadsheetApp.getUi().alert('Buka tab "Kode" lalu klik baris kode yang dimaksud.'); return; }
  const kode = String(sh.getRange(sh.getActiveRange().getRow(), 1).getValue());
  if (!/^UND-/i.test(kode)) { SpreadsheetApp.getUi().alert('Baris yang dipilih tidak berisi kode.'); return; }
  tampilkanPesan_(kode, SCAN_SEMUA || /^(ya|y|aktif|1|true)$/i.test(String(sh.getRange(sh.getActiveRange().getRow(), 11).getValue()).trim()));
}

// Mengaktifkan fitur scan untuk kode di baris terpilih (misalnya pembeli menambah fitur belakangan).
function aktifkanScan() {
  const sh = SpreadsheetApp.getActiveSheet(), ui = SpreadsheetApp.getUi();
  if (sh.getName() !== 'Kode') { ui.alert('Buka tab "Kode" lalu klik baris kode yang dimaksud.'); return; }
  const row = sh.getActiveRange().getRow(), kode = String(sh.getRange(row, 1).getValue());
  if (!/^UND-/i.test(kode)) { ui.alert('Baris yang dipilih tidak berisi kode.'); return; }
  sh.getRange(row, 11).setValue('ya');
  tampilkanPesan_(kode, true);
}

function tampilkanPesan_(kode, scan) {
  const pesan = 'Terima kasih sudah memesan undangan digital Ruang Sakral 🙏\n\n' +
    'Kode undangan Anda: *' + kode + '*\n\n' +
    'Cara membuat undangan:\n' +
    '1. Buka ' + LINK_EDITOR + '\n' +
    '2. Masukkan kode di atas, klik Masuk\n' +
    '3. Pilih tema, unggah foto, isi data dan kata-kata\n' +
    '4. Klik Simpan undangan, lalu bagikan link ke tamu lewat tombol WhatsApp\n\n' +
    (scan ? 'Fitur daftar tamu & scan QR sudah aktif:\n' +
      '5. Setelah undangan disimpan, buka ' + LINK_TAMU + ' dengan kode yang sama\n' +
      '6. Masukkan nama tamu, lalu kirim link pribadi tiap tamu (berisi QR kartu masuk) lewat tombol WhatsApp\n' +
      '7. Di hari acara, kirim link scan + PIN ke penerima tamu untuk memindai QR tamu\n\n' : '') +
    'Kode ini juga dipakai jika ingin mengubah undangan nanti. Simpan baik-baik ya.\n\n' +
    'Catatan: nama panggilan mempelai terkunci setelah pertama kali disimpan, dan undangan bisa diedit sampai ' + HARI_SETELAH_ACARA + ' hari setelah acara. Link undangan tetap aktif untuk tamu.';
  const html = HtmlService.createHtmlOutput(
    '<div style="font:14px sans-serif">' +
    '<p>Kode: <b>' + kode + '</b></p>' +
    '<textarea id="t" style="width:100%;height:230px;font:13px sans-serif">' + pesan.replace(/&/g, '&amp;').replace(/</g, '&lt;') + '</textarea>' +
    '<p><button onclick="var t=document.getElementById(\'t\');t.select();document.execCommand(\'copy\');this.textContent=\'Tersalin ✓\'" style="padding:8px 16px">Salin pesan</button></p></div>'
  ).setWidth(460).setHeight(360);
  SpreadsheetApp.getUi().showModalDialog(html, 'Pesan untuk pembeli');
}
