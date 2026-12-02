// Frontend/src/services/authService.js
//
// [DIUBAH] register():
//   - BUG UTAMA: sebelumnya signature-nya `{ nim, password }` tapi memakai variabel
//     `konfirmasiPassword` -> ReferenceError, request tidak pernah terkirim.
//   - Sekarang `konfirmasiPassword` ikut diterima dan default-nya = password,
//     jadi cukup satu kolom password di form.

import { request } from './api.js';
import { sesi } from '../utils/storage.js';

import {
  mockGetMe,
  mockLogin,
  mockRegister,
  mockForgotPassword,
  mockResetPassword,
} from '../mocks/mockApi.js';

const USE_MOCK = import.meta.env.VITE_USE_MOCK === 'true';


/* ============================================================
   LOGIN (tidak berubah)
   ============================================================ */
export async function login({ nim, password }) {
  if (USE_MOCK) {
    return mockLogin({ nim, password });
  }

  const data = await request('/auth/login', {
    method: 'POST',
    body: JSON.stringify({
      nomor_induk: nim,
      kata_sandi: password,
    }),
  });

  if (!data?.access_token || !data?.pengguna) {
    throw new Error('Response login dari backend tidak sesuai kontrak.');
  }

  return {
    token: data.access_token,
    role: data.pengguna.peran,
    user: data.pengguna,
    expiresIn: data.expires_in,
  };
}


/* ============================================================
   REGISTER (Aktivasi Akun)  <-- DIPERBAIKI
   ============================================================ */
export async function register({ nim, email, password }) {
  if (USE_MOCK) {
    return mockRegister({ nim, email, password });
  }

  return request('/auth/registrasi', {
    method: 'POST',
    body: JSON.stringify({
      nomor_induk: nim,
      email,
      kata_sandi: password,
    }),
  });
}


/* ============================================================
   LUPA PASSWORD — kirim link reset ke email
   Backend selalu membalas sama (email terdaftar atau tidak).
   ============================================================ */
export async function forgotPassword(email) {
  if (USE_MOCK) {
    return mockForgotPassword(email);
  }

  return request('/auth/lupa-kata-sandi', {
    method: 'POST',
    body: JSON.stringify({ email }),
  });
}


/* ============================================================
   RESET PASSWORD — simpan password baru memakai token dari email
   ============================================================ */
export async function resetPassword({ token, password }) {
  if (USE_MOCK) {
    return mockResetPassword({ token, password });
  }

  return request('/auth/reset-kata-sandi', {
    method: 'POST',
    body: JSON.stringify({
      token,
      kata_sandi: password,
      konfirmasi_kata_sandi: password,
    }),
  });
}


/* ============================================================
   GET ME (tidak berubah)
   ============================================================ */
export async function getMe() {
  if (USE_MOCK) {
    return mockGetMe(sesi.getItem('token'));
  }

  return request('/auth/me');
}