// src/mocks/mockApi.js

import { MOCK_USERS, MOCK_MATERI } from './users.js';
import { ApiError } from '../services/api.js';
import { validateNim } from '../utils/validators.js';

const DELAY = 800;

function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/* ============================================================
   POST /auth/login
   ============================================================ */
export async function mockLogin({ nim, password }) {
  await delay(DELAY);

  const user = MOCK_USERS.find(
    (u) => u.nim === nim && u.password === password
  );

  if (!user) {
    throw new ApiError('NIM atau password salah', 401);
  }

  return {
    token: 'mock-token-' + Date.now(),
    role: user.role,
    user: {
      id: user.id,
      nama: user.nama,
      nomor_induk: user.nim,
      peran: user.role,
      status: 'aktif',
    },
    expiresIn: 3600,
  };
}

/* ============================================================
   POST /auth/registrasi (Aktivasi Akun)
   Hanya menerima nim & password (konfirmasi opsional)
   ============================================================ */
   
export async function mockRegister({ nim, password, konfirmasiPassword }) {  // email diterima tapi tidak dipakai di mock
  await delay(DELAY);

  // 1. Cek format NIM
  if (validateNim(nim)) {
    throw new ApiError('Format NIM tidak dikenali', 422);
  }

  // 2. (OPSIONAL) Cek apakah konfirmasi password cocok
  if (konfirmasiPassword && password !== konfirmasiPassword) {
    throw new ApiError('Konfirmasi kata sandi tidak cocok', 422);
  }

  // 3. Cek apakah NIM terdaftar di sistem
  const exists = MOCK_USERS.some((u) => u.nim === nim);

  if (!exists) {
    throw new ApiError('NIM tidak terdaftar. Hubungi admin.', 404);
  }

  // 4. Kembalikan data sukses
  return {
    id: 1,
    peran: 'mahasiswa',
    nomor_induk: nim,
    nama: 'Budi Santoso',
    status: 'aktif',
    dibuat_pada: new Date().toISOString(),
  };
}

/* ============================================================
   POST /auth/lupa-kata-sandi  &  POST /auth/reset-kata-sandi
   ============================================================ */
export async function mockForgotPassword() {
  await delay(DELAY);
  return {
    detail:
      'Jika email terdaftar, tautan untuk mengatur ulang kata sandi sudah dikirim.',
  };
}

export async function mockResetPassword({ token }) {
  await delay(DELAY);

  if (!token || token === 'kedaluwarsa') {
    throw new ApiError(
      'Tautan reset tidak valid atau sudah kedaluwarsa. Silakan minta tautan baru.',
      400,
    );
  }

  return {
    detail: 'Kata sandi berhasil diperbarui. Silakan login dengan kata sandi baru.',
  };
}

/* ============================================================
   GET /auth/me
   ============================================================ */
export async function mockGetMe(token) {
  await delay(400);

  if (!token || !token.startsWith('mock-token-')) {
    throw new ApiError('Token tidak valid', 401);
  }

  return {
    id: 1,
    peran: 'mahasiswa',
    nomor_induk: '2488010071',
    nama: 'Budi Santoso',
    status: 'aktif',
  };
}

/* ============================================================
   GET /materi
   ============================================================ */
export async function mockGetMateri() {
  await delay(500);
  return MOCK_MATERI;
}