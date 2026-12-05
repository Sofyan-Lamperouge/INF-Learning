
// src/services/dashboardMahasiswaService.js
// Data beranda mahasiswa dari backend.
//
// GET /mahasiswa/dashboard ->
// {
//   profil: { id, nama, nomor_induk, angkatan },
//   statistik: {
//     total_materi,
//     materi_dilihat,
//     materi_selesai,
//     persen_selesai
//   },
//   lanjutkan_belajar: { ...materi } | null,
//   materi_terbaru: [ ...materi ],
//   progres_mata_kuliah: [
//     { mata_kuliah, total, selesai, persen }
//   ]
// }
//
// status_belajar: "belum" | "dilihat" | "selesai"

import { api } from './api.js';
import { FEATURES } from '../config/features.js';

// Dashboard mahasiswa tetap aktif.
export function getDashboardMahasiswa() {
  return api.get('/mahasiswa/dashboard');
}

// POST /materi/{id}/progres
export function catatProgres(
  materiId,
  status = 'dilihat',
  persen
) {
  // Coming Soon: jangan mengirim request progres.
  if (!FEATURES.PENCATATAN_PROGRES) {
    return Promise.resolve(null);
  }

  const body =
    persen == null
      ? { status }
      : { status, persen };

  return api.post(
    `/materi/${materiId}/progres`,
    body
  );
}
