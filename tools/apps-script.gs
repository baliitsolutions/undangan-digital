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

const BATAS_FOTO = 40;            // jumlah foto maksimal per kode
const BATAS_UKURAN = 1.5e6;       // ukuran maksimal per foto (byte), setelah dikompres oleh editor

function siapkan() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const buat = (nama, kolom) => { const sh = ss.getSheetByName(nama) || ss.insertSheet(nama); if (sh.getLastRow() === 0) sh.appendRow(kolom); return sh; };
  buat('Kode', ['kode', 'id', 'status', 'catatan', 'jumlah_foto', 'dibuat', 'diubah']);
  buat('Undangan', ['id', 'kode', 'data', 'diubah']);
  buat('Ucapan', ['waktu', 'undangan', 'nama', 'hadir', 'jumlah', 'ucapan']);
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
function cariKode_(kode) {
  kode = String(kode || '').trim().toUpperCase();
  if (!kode) return null;
  const sh = sheet_('Kode'), v = sh.getDataRange().getValues();
  for (let i = 1; i < v.length; i++) {
    if (String(v[i][0]).trim().toUpperCase() === kode) {
      if (String(v[i][2]).toLowerCase() === 'nonaktif') return null;
      return { row: i + 1, id: v[i][1], foto: Number(v[i][4]) || 0 };
    }
  }
  return null;
}
function idBaru_() {
  const huruf = 'abcdefghjkmnpqrstuvwxyz23456789';
  let s = '';
  for (let i = 0; i < 8; i++) s += huruf[Math.floor(Math.random() * huruf.length)];
  return s;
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
    if (!k.id) return json_({ ok: true, baru: true });
    const v = sheet_('Undangan').getDataRange().getValues();
    for (let i = 1; i < v.length; i++) if (v[i][0] === k.id) return json_({ ok: true, id: k.id, data: JSON.parse(v[i][2]) });
    return json_({ ok: true, baru: true });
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
    return json_(cariKode_(d.kode) ? { ok: true } : { error: 'Kode tidak dikenal' });
  }

  if (d.aksi === 'unggah') {
    const lock = LockService.getScriptLock(); lock.waitLock(20000);
    try {
      const k = cariKode_(d.kode);
      if (!k) return json_({ error: 'Kode tidak dikenal' });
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
      const data = JSON.stringify(d.undangan || {});
      if (data.length > 45000) return json_({ error: 'Data terlalu panjang' });
      const kode = sheet_('Kode'), und = sheet_('Undangan');
      let id = k.id;
      if (!id) { id = idBaru_(); kode.getRange(k.row, 2).setValue(id); kode.getRange(k.row, 6).setValue(new Date()); }
      kode.getRange(k.row, 7).setValue(new Date());
      const v = und.getDataRange().getValues();
      for (let i = 1; i < v.length; i++) if (v[i][0] === id) { und.getRange(i + 1, 3, 1, 2).setValues([[data, new Date()]]); return json_({ ok: true, id }); }
      und.appendRow([id, clip(d.kode, 20), data, new Date()]);
      return json_({ ok: true, id });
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

function onOpen() {
  SpreadsheetApp.getUi().createMenu('Undangan')
    .addItem('Buat 20 kode baru', 'buatKode20')
    .addItem('Buat kode baru (jumlah bebas)…', 'buatKodeJumlah')
    .addSeparator()
    .addItem('Ambil kode untuk pembeli baru', 'ambilKode')
    .addItem('Pesan untuk pembeli (baris terpilih)', 'pesanBarisIni')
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
    baris.push([k, '', 'tersedia', '', 0, '', '']);
  }
  sh.getRange(sh.getLastRow() + 1, 1, baris.length, 7).setValues(baris);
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
  sh.getRange(row, 3, 1, 2).setValues([['terjual', r.getResponseText() + ' · ' + Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'dd/MM/yyyy')]]);
  sh.setActiveRange(sh.getRange(row, 1));
  tampilkanPesan_(String(v[row - 1][0]));
}

// Menampilkan pesan untuk kode di baris yang sedang dipilih (misalnya untuk mengirim ulang).
function pesanBarisIni() {
  const sh = SpreadsheetApp.getActiveSheet();
  if (sh.getName() !== 'Kode') { SpreadsheetApp.getUi().alert('Buka tab "Kode" lalu klik baris kode yang dimaksud.'); return; }
  const kode = String(sh.getRange(sh.getActiveRange().getRow(), 1).getValue());
  if (!/^UND-/i.test(kode)) { SpreadsheetApp.getUi().alert('Baris yang dipilih tidak berisi kode.'); return; }
  tampilkanPesan_(kode);
}

function tampilkanPesan_(kode) {
  const pesan = 'Terima kasih sudah memesan undangan digital Ruang Sakral 🙏\n\n' +
    'Kode undangan Anda: *' + kode + '*\n\n' +
    'Cara membuat undangan:\n' +
    '1. Buka ' + LINK_EDITOR + '\n' +
    '2. Masukkan kode di atas, klik Masuk\n' +
    '3. Pilih tema, unggah foto, isi data dan kata-kata\n' +
    '4. Klik Simpan undangan, lalu bagikan link ke tamu lewat tombol WhatsApp\n\n' +
    'Kode ini juga dipakai jika ingin mengubah undangan nanti. Simpan baik-baik ya.';
  const html = HtmlService.createHtmlOutput(
    '<div style="font:14px sans-serif">' +
    '<p>Kode: <b>' + kode + '</b></p>' +
    '<textarea id="t" style="width:100%;height:230px;font:13px sans-serif">' + pesan.replace(/&/g, '&amp;').replace(/</g, '&lt;') + '</textarea>' +
    '<p><button onclick="var t=document.getElementById(\'t\');t.select();document.execCommand(\'copy\');this.textContent=\'Tersalin ✓\'" style="padding:8px 16px">Salin pesan</button></p></div>'
  ).setWidth(460).setHeight(360);
  SpreadsheetApp.getUi().showModalDialog(html, 'Pesan untuk pembeli');
}
