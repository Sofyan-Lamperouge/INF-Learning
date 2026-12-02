import { useState } from 'react';

import AuthModal, { Maskot } from './AuthModal.jsx';
import { forgotPassword } from '../../services/authService.js';
import { ApiError } from '../../services/api.js';
import { validateEmail } from '../../utils/validators.js';

// Pop up "Lupa Password?" (Figma: Forgot Password).
// Tampilan: form -> (gagal) -> terkirim.
export default function ForgotPasswordModal({ onClose }) {
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [tahap, setTahap] = useState('form'); // form | gagal | terkirim
  const [loading, setLoading] = useState(false);

  function handleChange(event) {
    setEmail(event.target.value);
    setError('');
    if (tahap === 'gagal') setTahap('form');
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (loading) return;

    const pesan = validateEmail(email);
    setError(pesan);
    if (pesan) return;

    try {
      setLoading(true);
      await forgotPassword(email.trim());
      setTahap('terkirim');
    } catch (err) {
      // 422 = backend menolak bentuk email -> pesan validasi di bawah field.
      if (err instanceof ApiError && err.status === 422) {
        setError('Format Email Salah! Cth: nama@email.com');
        setTahap('form');
      } else {
        // Jaringan putus / server bermasalah.
        setTahap('gagal');
      }
    } finally {
      setLoading(false);
    }
  }

  // ---------- Tampilan: link terkirim ----------
  if (tahap === 'terkirim') {
    return (
      <AuthModal onClose={onClose} title="Periksa Email Anda">
        <Maskot file="maskot-email-sukses.png" />
        <p className="auth-modal-text">
          Jika alamat email terdaftar, kami akan mengirimkan tautan untuk
          mengatur ulang password Anda.
        </p>

        <div className="auth-modal-actions">
          <button
            type="button"
            className="auth-modal-btn auth-modal-btn--primary"
            onClick={onClose}
          >
            Tutup
          </button>
        </div>
      </AuthModal>
    );
  }

  const gagal = tahap === 'gagal';

  return (
    <AuthModal
      onClose={onClose}
      title={gagal ? 'Permintaan Gagal' : 'Lupa Password?'}
    >
      <Maskot file={gagal ? 'maskot-email-gagal.png' : 'maskot-email.png'} />

      {!gagal && (
        <p className="auth-modal-text">
          Masukkan email yang terdaftar untuk menerima link reset password
        </p>
      )}

      <form onSubmit={handleSubmit} noValidate>
        <div className="auth-modal-field">
          <label htmlFor="forgot-email">Email</label>
          <input
            id="forgot-email"
            name="email"
            type="email"
            inputMode="email"
            autoComplete="email"
            autoFocus
            maxLength={255}
            placeholder="Masukkan email Anda"
            value={email}
            onChange={handleChange}
            className={
              gagal ? 'is-error is-failed' : error ? 'is-error' : ''
            }
          />

          {error && (
            <p className="auth-modal-error" role="alert">
              {error}
            </p>
          )}
          {gagal && (
            <p className="auth-modal-error" role="alert">
              Terjadi kesalahan. Silahkan coba lagi.
            </p>
          )}
        </div>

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
            {loading ? 'Mengirim...' : gagal ? 'Coba lagi' : 'Kirim'}
          </button>
        </div>
      </form>
    </AuthModal>
  );
}
