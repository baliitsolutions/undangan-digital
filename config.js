// Alamat Web App Google Apps Script (berakhiran /exec). Kosongkan untuk mode demo.
window.API = 'https://script.google.com/macros/s/AKfycbzg_BcFDG3vPi0iGpUsvWdHXof_un8yL9QfFDJ0kajljKDLbbgYGBtO5gh74sGvSHoR6g/exec';

// Beranda (index.html): nomor WhatsApp penjual (format 628xxxx, tanpa + atau spasi) dan harga paket.
// Kosongkan harga untuk menampilkan "Tanya harga". ...Coret = harga normal yang dicoret, ...Ket = keterangan kecil.
window.WA = '6285238651234';
window.HARGA = {
  mandiri: 'Rp 175.000', mandiriCoret: 'Rp 250.000', mandiriKet: 'Harga promo per undangan',
  admin: 'Rp 250.000', adminCoret: 'Rp 350.000', adminKet: 'Kami yang menyusun, termasuk revisi',
  wo: 'Rp 1.000.000', woCoret: 'Rp 1.750.000', woKet: '10 kode, hanya Rp 100.000 per undangan',
  scan: 'Rp 75.000', scanKet: 'per undangan, untuk semua paket'
};

// Rekening pembayaran yang tampil di beranda. Kosongkan no untuk menyembunyikan.
window.REKENING = { bank: 'BCA', no: '6110416448', nama: 'Trianto' };
