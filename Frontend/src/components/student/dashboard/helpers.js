// src/components/student/dashboard/helpers.js

// Backend belum mengirim persen per materi, hanya status_belajar.
// Angka di bawah dipakai sementara untuk batang progres. Ubah sesuai kebutuhan.

export const PERSEN_STATUS = { belum: 0, dilihat: 50, selesai: 100 }; // cadangan jika backend lama

// Terima objek materi: { status_belajar, persen_belajar }
export function persenBelajar(materi) {
  const status = materi?.status_belajar;
  if (!status || status === 'belum') return 0;
  if (status === 'selesai') return 100;
  const p = Number(materi?.persen_belajar);
  if (Number.isFinite(p)) return Math.min(100, Math.max(0, p));
  return PERSEN_STATUS[status] ?? 0;
}

// 37.5 -> "37,5" | 50 -> "50" | 0 -> "0" | 100 -> "100"
export function formatPersen(nilai) {
  const n = Math.round((Number(nilai) || 0) * 10) / 10;
  return Number.isInteger(n)
    ? String(n)
    : n.toLocaleString('id-ID', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
}

// "HAIKAL AZKAL AZKIYA" -> "Haikal"
export function namaDepan(nama) {
  const kata = String(nama || '').trim().split(/\s+/)[0];
  if (!kata) return 'Mahasiswa';
  return kata.charAt(0).toUpperCase() + kata.slice(1).toLowerCase();
}

// Warna badge semester (1-5 sesuai desain, 6-8 tambahan)
const WARNA_SEMESTER = {
  1: '#FF383C',
  2: '#FF8D28',
  3: '#FFCC00',
  4: '#34C759',
  5: '#00C8B3',
  6: '#55B5EF',
  7: '#8B5CF6',
  8: '#EC4899',
};

export function warnaSemester(semester) {
  return WARNA_SEMESTER[semester] || '#94A3B8';
}