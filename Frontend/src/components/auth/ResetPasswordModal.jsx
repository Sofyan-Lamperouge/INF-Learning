import { useState } from 'react';

import AuthModal, { Maskot } from './AuthModal.jsx';
import PasswordField from '../common/PasswordField.jsx';
import { resetPassword } from '../../services/authService.js';
import { ApiError } from '../../services/api.js';
import {
  validatePasswordBaru,
  validateKonfirmasiPassword,
} from '../../utils/validators.js';

const HINT_PASSWORD = (
  <>
    <span className="input-hint-star">*</span>Min. 8 karakter, 1 huruf kapital,
    1 angka, &amp; 1 simbol (!@#$).
  </>
);

// Pop up "Buat Password Baru" (Figma: Reset Password).
// Dibuka dari link email: /reset-password?token=...
// Tampilan: form -> berhasil, atau tautan tidak berlaku.
//   onClose : dipanggil bila user menutup / membatalkan / kembali ke login
export default function ResetPasswordModal({ token, onClose }) {
  const [form, setForm] = useState({ password: '', konfirmasi: '' });
  const [errors, setErrors] = useState({ password: '', konfirmasi: '' });
  const [serverError, setServerError] = useState('');
  const [tahap, setTahap] = useState(token ? 'form' : 'tidakValid');
  const [pesanTidakValid, setPesanTidakValid] = useState(
    'Tautan reset tidak valid atau sudah kedaluwarsa. Silakan minta tautan baru.',
  );
  const [loading, setLoading] = useState(false);

  function handleChange(event) {
    const { name, value } = event.target;
    const next = { ...form, [name]: value };

    setForm(next);
    setServerError('');

    // Bersihkan pesan saat user mulai memperbaiki isian.
    setErrors((current) => ({
      ...current,
      [name]: '',
      ...(name === 'password' && current.konfirmasi === 'Password tidak cocok.'
        ? { konfirmasi: '' }
        : {}),
    }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (loading) return;

    const nextErrors = {
      password: validatePasswordBaru(form.password),
      konfirmasi: validateKonfirmasiPassword(form.password, form.konfirmasi),
    };

    setErrors(nextErrors);
    if (Object.values(nextErrors).some(Boolean)) return;

    try {
      setLoading(true);
      await resetPassword({ token, password: form.password });
      setTahap('berhasil');
    } catch (err) {
      if (err instanceof ApiError && err.status === 400) {
        // Token salah / kedaluwarsa / sudah dipakai.
        setPesanTidakValid(err.message);
        setTahap('tidakValid');
      } else if (err instanceof ApiError && err.status === 422) {
        setErrors((current) => ({
          ...current,
          password: 'Password belum memenuhi ketentuan.',
        }));
      } else {
        setServerError(
          err instanceof ApiError
            ? err.message
            : 'Terjadi kesalahan. Silahkan coba lagi.',
        );
      }
    } finally {
      setLoading(false);
    }
  }

  // ---------- Tampilan: berhasil ----------
  if (tahap === 'berhasil') {
    return (
      <AuthModal onClose={onClose} title="Password Berhasil Diubah!">
        <Maskot file="maskot-password-sukses.png" />
        <p className="auth-modal-text">
          Anda dapat login kembali mengunakkan password baru
        </p>

        <div className="auth-modal-actions">
          <button
            type="button"
            className="auth-modal-btn auth-modal-btn--primary"
            onClick={onClose}
          >
            Kembali ke Login
          </button>
        </div>
      </AuthModal>
    );
  }

  // ---------- Tampilan: tautan tidak berlaku ----------
  if (tahap === 'tidakValid') {
    return (
      <AuthModal onClose={onClose} title="Tautan Tidak Berlaku">
        <Maskot file="maskot-email-gagal.png" />
        <p className="auth-modal-text">{pesanTidakValid}</p>

        <div className="auth-modal-actions">
          <button
            type="button"
            className="auth-modal-btn auth-modal-btn--primary"
            onClick={onClose}
          >
            Kembali ke Login
          </button>
        </div>
      </AuthModal>
    );
  }

  // ---------- Tampilan: form ----------
  return (
    <AuthModal onClose={onClose} title="Buat Password Baru">
      <Maskot file="maskot-password-baru.png" />

      <form onSubmit={handleSubmit} noValidate className="auth-modal-form">
        <PasswordField
          label="Password Baru"
          name="password"
          value={form.password}
          onChange={handleChange}
          placeholder="Masukkan password baru"
          error={errors.password}
          hint={HINT_PASSWORD}
          autoFocus
        />
        {errors.password && (
          <p className="auth-modal-error" role="alert">
            {errors.password}
          </p>
        )}

        <PasswordField
          label="Konfirmasi Password Baru"
          name="konfirmasi"
          value={form.konfirmasi}
          onChange={handleChange}
          placeholder="Ulangi password baru"
          error={errors.konfirmasi}
        />
        {errors.konfirmasi && (
          <p className="auth-modal-error" role="alert">
            {errors.konfirmasi}
          </p>
        )}

        {serverError && (
          <p className="auth-modal-error" role="alert">
            {serverError}
          </p>
        )}

        <div className="auth-modal-actions">
          <button
            type="button"
            className="auth-modal-btn auth-modal-btn--ghost"
            onClick={onClose}
          >
            Batal
          </button>
          <button
            type="submit"
            className="auth-modal-btn auth-modal-btn--primary"
            disabled={loading}
          >
            {loading ? 'Menyimpan...' : 'Simpan'}
          </button>
        </div>
      </form>
    </AuthModal>
  );
}
