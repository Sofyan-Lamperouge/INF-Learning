// ============================================================
// POLA NIM
// ============================================================

// NIM mahasiswa: format lama 10 digit atau format 2025/2026 11 digit.
// Sinkron dengan app/core/validators.py pada backend.
export const NIM_MAHASISWA_REGEX = /^(?:2[0-9]88[0-9]{6}|2[56]30[0-9]{7})$/;
export const NIM_MAKS_LENGTH = 11;

// NIM admin: ADM + 3 digit angka, contoh ADM001 atau ADM042
const NIM_ADMIN_REGEX = /^ADM\d{3}$/;



// ============================================================
// VALIDASI NIM — REGISTER MAHASISWA
// ============================================================

export function validateNim(value) {
  const nim = String(value ?? '').trim();

  if (!nim) {
    return 'NIM wajib diisi.';
  }

  if (!NIM_MAHASISWA_REGEX.test(nim)) {
    return 'Format NIM salah! Gunakan NIM resmi 10 atau 11 digit.';
  }

  return '';
}

// ============================================================
// VALIDASI NIM — LOGIN MAHASISWA DAN ADMIN
// ============================================================

export function validateNimLogin(value) {
  const nim = String(value ?? '').trim();

  if (!nim) {
    return 'NIM wajib diisi!';
  }

  if (!NIM_MAHASISWA_REGEX.test(nim) && !NIM_ADMIN_REGEX.test(nim)) {
    return 'Format username salah!';
  }

  return '';
}

// ============================================================
// VALIDASI NIM — ADMIN SAJA
// ============================================================

export function validateNimAdmin(value) {
  const nim = String(value ?? '').trim();

  if (!nim) {
    return 'NIM wajib diisi.';
  }

  if (!NIM_ADMIN_REGEX.test(nim)) {
    return 'Format NIM Admin tidak dikenali.';
  }

  return '';
}

// ============================================================
// VALIDASI PASSWORD — REGISTER
// ============================================================

export function validatePassword(value) {
  const password = String(value ?? '');

  if (!password) {
    return 'Password wajib diisi.';
  }

  if (password.length > 72) {
    return 'Password maksimal 72 karakter.';
  }

  // Alert berubah real-time mengikuti kriteria yang belum terpenuhi.
  const kurang = [];
  if (password.length < 8) kurang.push('minimal 8 karakter');
  if (!/[A-Z]/.test(password)) kurang.push('huruf kapital');
  if (!/[0-9]/.test(password)) kurang.push('angka');
  if (!/[^A-Za-z0-9]/.test(password)) kurang.push('karakter spesial');

  return kurang.length
    ? `Password harus memiliki ${kurang.join(', ')}.`
    : '';
}

// ============================================================
// VALIDASI PASSWORD — LOGIN
// Login hanya memeriksa apakah password kosong.
// Password salah atau terlalu pendek ditangani dari respons backend.
// ============================================================

export function validatePasswordLogin(value) {
  const password = String(value ?? '');

  if (!password) {
    return 'Password wajib diisi.';
  }

  return '';
}

// ============================================================
// VALIDASI EMAIL — REGISTRASI & LUPA PASSWORD
// Pola sama dengan backend (app/core/validators.py).
// ============================================================

const EMAIL_REGEX = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

export function validateEmail(value) {
  const email = String(value ?? '').trim();

  if (!email) {
    return 'Email wajib diisi!';
  }

  if (email.length > 255 || !EMAIL_REGEX.test(email)) {
    return 'Format Email Salah! Cth: nama@email.com';
  }

  return '';
}

// ============================================================
// VALIDASI PASSWORD BARU — RESET PASSWORD
// Ketentuan (sesuai desain): minimal 8 karakter, 1 huruf kapital,
// 1 angka, 1 simbol. Hanya ASCII yang bisa dicetak, tanpa spasi/emoji
// (sama dengan aturan backend).
// ============================================================

const ASCII_TANPA_SPASI = /^[\x21-\x7E]+$/;

export function validatePasswordBaru(value) {
  const password = String(value ?? '');

  if (!password) {
    return 'Password baru wajib diisi.';
  }

  const memenuhi =
    password.length >= 8 &&
    password.length <= 72 &&
    ASCII_TANPA_SPASI.test(password) &&
    /[A-Z]/.test(password) &&
    /[0-9]/.test(password) &&
    /[^A-Za-z0-9]/.test(password);

  return memenuhi ? '' : 'Password belum memenuhi ketentuan.';
}

export function validateKonfirmasiPassword(password, konfirmasi) {
  const nilai = String(konfirmasi ?? '');

  if (!nilai) {
    return 'Konfirmasi password wajib diisi.';
  }

  if (nilai !== password) {
    return 'Password tidak cocok.';
  }

  return '';
}
