// src/services/bacaMateriService.js
import { api } from './api.js';
import { sesi } from '../utils/storage.js';

// Detail satu materi (termasuk url file & status_belajar untuk mahasiswa)
export function getMateriDetail(id) {
  return api.get(`/materi/${id}`);
}

// Daftar materi dalam satu mata kuliah (untuk sidebar "Materi lainnya")
export function getMateriLainnya(semester, mataKuliah) {
  const q = new URLSearchParams({
    semester: String(semester),
    mata_kuliah: mataKuliah,
    limit: '100',
  });
  return api.get(`/materi?${q.toString()}`);
}

export function catatDilihat(id) {
  return api.post(`/materi/${id}/progres`, { status: 'dilihat' });
}

// ------------------------------------------------------------
// Ambil file materi lewat GET /materi/{id}/unduh (butuh token, jadi memakai fetch + header).
// Dipakai untuk membaca PDF di halaman dan untuk tombol Unduh.
// Return { blob, namaFile } ; namaFile dari header Content-Disposition (bisa null).
//
// Timeout (agar tidak menunggu tanpa ujung di jaringan lambat):
//  - TIMEOUT_RESPON_MS : server harus mulai membalas dalam waktu ini.
//  - TIMEOUT_MACET_MS  : setelah mulai, bila tidak ada data baru yang masuk
//                        selama waktu ini, unduhan dianggap macet.
// Unduhan yang lambat tetapi terus berjalan TIDAK dibatalkan.
// Saat timeout, error dilempar dengan err.code === 'TIMEOUT'.
// ------------------------------------------------------------
const BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api/v1';

const TIMEOUT_RESPON_MS = 10_000;
const TIMEOUT_MACET_MS = 10_000;

function namaDariHeader(cd) {
  if (!cd) return null;
  const utf8 = /filename\*\s*=\s*UTF-8''([^;]+)/i.exec(cd);
  if (utf8) {
    try {
      return decodeURIComponent(utf8[1].trim());
    } catch {
      /* lanjut ke bentuk biasa */
    }
  }
  const biasa = /filename\s*=\s*"?([^";]+)"?/i.exec(cd);
  return biasa ? biasa[1].trim() : null;
}

export async function unduhBlob(id, signal, { segar = false } = {}) {
  const token = sesi.getItem('token');

  // Offline: langsung gagal, tidak perlu menunggu timeout.
  if (segar && typeof navigator !== 'undefined' && navigator.onLine === false) {
    const err = new Error('Tidak ada koneksi internet. Periksa jaringan Anda lalu coba lagi.');
    err.code = 'OFFLINE';
    throw err;
  }

  // Controller sendiri: bisa dibatalkan oleh timeout, dan ikut batal
  // bila signal dari luar (mis. PdfViewer ditutup) dibatalkan.
  const ctrl = new AbortController();
  let kehabisanWaktu = false;
  let timer;

  const mulaiTimer = (ms) => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      kehabisanWaktu = true;
      ctrl.abort();
    }, ms);
  };

  if (signal) {
    if (signal.aborted) ctrl.abort();
    else signal.addEventListener('abort', () => ctrl.abort(), { once: true });
  }

  try {
    mulaiTimer(TIMEOUT_RESPON_MS);
    const res = await fetch(`${BASE_URL}/materi/${id}/unduh`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      signal: ctrl.signal,
      cache: segar ? 'no-store' : 'default',
    });

    if (!res.ok) {
      let pesan = `Server membalas HTTP ${res.status}`;
      try {
        const j = await res.json();
        if (typeof j?.detail === 'string') pesan = j.detail;
      } catch {
        /* body bukan JSON */
      }
      const err = new Error(pesan);
      err.status = res.status;
      throw err;
    }

    // Baca isi file per potongan; setiap ada data masuk, timer macet di-reset.
    const bagian = [];
    const reader = res.body.getReader();
    mulaiTimer(TIMEOUT_MACET_MS);
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      bagian.push(value);
      mulaiTimer(TIMEOUT_MACET_MS);
    }

    return {
      blob: new Blob(bagian, {
        type: res.headers.get('Content-Type') || 'application/octet-stream',
      }),
      namaFile: namaDariHeader(res.headers.get('Content-Disposition')),
    };
  } catch (e) {
    if (kehabisanWaktu) {
      const err = new Error('Unduhan terlalu lama. Periksa koneksi internet Anda.');
      err.code = 'TIMEOUT';
      throw err;
    }
    throw e;
  } finally {
    clearTimeout(timer);
  }
}

// Laporkan progres membaca (persen 0–100, hanya naik di backend).
export function catatProgresBaca(id, persen) {
  return api.post(`/materi/${id}/progres`, {
    status: persen >= 100 ? 'selesai' : 'dilihat',
    persen,
  });
}