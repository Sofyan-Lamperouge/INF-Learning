// Status mahasiswa di UI hanya ada 2: Aktif dan Non-aktif.
// Backend masih menyimpan 3 nilai (belum_aktif / aktif / nonaktif);
// "belum_aktif" (belum registrasi) ditampilkan sebagai Non-aktif.

export const STATUS_FILTER_OPTIONS = [
  { value: 'aktif', label: 'Aktif' },
  { value: 'nonaktif', label: 'Non-aktif' },
];

export function isAktif(status) {
  return status === 'aktif';
}

export function getStatusKey(status) {
  return isAktif(status) ? 'aktif' : 'nonaktif';
}

export function getStatusLabel(status) {
  return isAktif(status) ? 'Aktif' : 'Non-aktif';
}

// Warna badge angkatan: setiap angkatan punya warna berbeda (12 warna bergilir).
// 2024 = kuning dan 2023 = hijau (sesuai Figma); tahun lain mengikuti urutan palet
// yang ada di CSS (.mahasiswa-year--tone-0 ... tone-11).
export const JUMLAH_WARNA_ANGKATAN = 12;

export function getAngkatanTone(year) {
  const n = JUMLAH_WARNA_ANGKATAN;
  return (((2024 - Number(year)) % n) + n) % n;
}

// Daftar tahun untuk dropdown angkatan (tahun ini ke belakang).
// extraYear dipakai agar angkatan lama tetap muncul saat edit.
// Angkatan yang boleh dipilih di form: 2023 sampai tahun ini (otomatis bertambah tiap tahun).
export const ANGKATAN_MIN_FORM = 2023;

export function getAngkatanFormOptions(extraYear = null) {
  const now = new Date().getFullYear();
  const years = [];
  for (let y = now; y >= ANGKATAN_MIN_FORM; y -= 1) years.push(y);
  // Mahasiswa lama yang angkatannya < 2023 tetap tampil saat diedit (tidak mengosongkan datanya).
  const extra = Number(extraYear);
  if (extra && !years.includes(extra)) years.push(extra);
  return years.sort((a, b) => b - a);
}
// Angkatan untuk filter: mulai dari tahun awal tetap (2023) sampai tahun berjalan.
// Tahun baru otomatis muncul sendiri (2027, 2028, ...) tanpa mengubah kode.
export const ANGKATAN_AWAL = 2023;

export function getAngkatanFilterOptions(awal = ANGKATAN_AWAL) {
  const sekarang = new Date().getFullYear();
  const akhir = Math.max(sekarang, awal); // jaga-jaga bila jam perangkat mundur
  return Array.from({ length: akhir - awal + 1 }, (_, i) => awal + i);
}



export { NIM_MAHASISWA_REGEX as POLA_NIM } from './validators.js';

export function toFormValues(mahasiswa) {
  return {
    nomor_induk: mahasiswa.nomor_induk || '',
    nama: mahasiswa.nama || '',
    angkatan: mahasiswa.angkatan ? String(mahasiswa.angkatan) : '',
    status: isAktif(mahasiswa.status) ? 'aktif' : 'nonaktif',
  };
}

export function normalizeNama(value) {
  return String(value ?? '').trim().replace(/\s+/g, ' ');
}

export function hasChanges(values, original) {
  return (
    normalizeNama(values.nama) !== normalizeNama(original.nama)
    || String(values.angkatan) !== String(original.angkatan)
    || values.status !== original.status
  );
}
