// Penyimpanan ucapan & RSVP di Google Sheets (gratis).
// 1. Buat Google Sheet baru. Menu Ekstensi > Apps Script, tempel seluruh kode ini.
// 2. Deploy > New deployment > Web app. Execute as: Me. Who has access: Anyone.
// 3. Salin URL yang berakhiran /exec, tempel di kolom "Alamat penyimpanan ucapan" (field "rsvp").
// Satu Sheet bisa dipakai banyak undangan: tiap baris diberi kolom "undangan".

function sheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sh = ss.getSheetByName('Ucapan') || ss.insertSheet('Ucapan');
  if (sh.getLastRow() === 0) sh.appendRow(['waktu', 'undangan', 'nama', 'hadir', 'jumlah', 'ucapan']);
  return sh;
}

function doPost(e) {
  const d = JSON.parse(e.postData.contents || '{}');
  const clip = (v, n) => String(v || '').slice(0, n);
  sheet_().appendRow([new Date(), clip(d.undangan, 80), clip(d.nama, 80), clip(d.hadir, 20), clip(d.jumlah, 3), clip(d.ucapan, 1000)]);
  return ContentService.createTextOutput('ok');
}

function doGet(e) {
  const id = (e.parameter && e.parameter.undangan) || '';
  const rows = sheet_().getDataRange().getValues().slice(1)
    .filter(r => r[1] === id)
    .reverse()
    .map(r => ({ nama: r[2], hadir: r[3], jumlah: r[4], ucapan: r[5] }));
  return ContentService.createTextOutput(JSON.stringify(rows)).setMimeType(ContentService.MimeType.JSON);
}
