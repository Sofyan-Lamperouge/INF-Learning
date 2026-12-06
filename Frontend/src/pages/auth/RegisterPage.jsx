import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';

import { register } from '../../services/authService.js';
import { ApiError } from '../../services/api.js';
import InputField from '../../components/common/InputField.jsx';
import PasswordField from '../../components/common/PasswordField.jsx';
import ErrorMessage from '../../components/common/ErrorMessage.jsx';
import SuccessMessage from '../../components/common/SuccessMessage.jsx';
import RegisterSkeleton from '../../components/skeletons/RegisterSkeleton.jsx';
import {
  validateNim,
  validateEmail,
  validatePassword,
} from '../../utils/validators.js';

// D-13: pesan validasi NIM baru muncul setelah user mengetik minimal 4 karakter.
const NIM_MIN_VALIDASI = 4;

export default function RegisterPage() {
  const navigate = useNavigate();

  const [form, setForm] = useState({ nim: '', email: '', password: '' });
  const [errors, setErrors] = useState({ nim: '', email: '', password: '' });
  const [touched, setTouched] = useState({
    nim: false,
    email: false,
    password: false,
  });
  const [submitted, setSubmitted] = useState(false); // D-13
  const [serverError, setServerError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);
  const [booting, setBooting] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => setBooting(false), 800);
    return () => clearTimeout(timer);
  }, []);

  function validateField(name, value) {
    let errorMessage = '';

    if (name === 'nim') {
      // Sebelum user menekan Daftar, validasi NIM menunggu minimal 4 karakter.
      // Setelah pernah menekan Daftar, validasi berjalan di setiap ketikan.
      const perluCek =
        submitted || value.trim().length >= NIM_MIN_VALIDASI;
      errorMessage = perluCek ? validateNim(value) : '';
    } else if (name === 'email') {
      errorMessage = validateEmail(value);
    } else if (name === 'password') {
      errorMessage = validatePassword(value);
    }

    setErrors((current) => ({ ...current, [name]: errorMessage }));
  }

  function handleChange(event) {
    const { name, value } = event.target;

    setForm((current) => ({ ...current, [name]: value }));
    setTouched((current) => ({ ...current, [name]: true }));

    if (name === 'email') {
      // Email: jangan menegur saat user baru mulai mengetik.
      // Validasi ulang hanya jika sudah ada pesan atau sudah pernah menekan Daftar,
      // supaya pesan hilang begitu isiannya diperbaiki.
      if (submitted || errors.email) {
        validateField(name, value);
      }
    } else {
      validateField(name, value);
    }

    setServerError('');
    setSuccess('');
  }

  // Email divalidasi saat field kehilangan fokus (jika sudah diisi).
  function handleEmailBlur() {
    if (form.email.trim()) {
      validateField('email', form.email);
      setTouched((current) => ({ ...current, email: true }));
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setServerError('');
    setSuccess('');
    setSubmitted(true); // D-13

    const nim = form.nim.trim();
    const email = form.email.trim();
    const nextErrors = {
      nim: validateNim(nim),
      email: validateEmail(email),
      password: validatePassword(form.password),
    };

    setErrors(nextErrors);
    setTouched({ nim: true, email: true, password: true });

    if (Object.values(nextErrors).some(Boolean)) return;

    try {
      setLoading(true);

      // D-07: hanya field yang ada di form (NIM, email, password).
      await register({
        nim,
        email,
        password: form.password,
      });

      setSuccess(
        <>
          <strong>Daftar Berhasil!</strong> Selamat bergabung{' '}
          <strong>Mahasiswa</strong>. Kamu akan diarahkan ke halaman login.
        </>,
      );

      setTimeout(() => {
        navigate('/login', { replace: true });
      }, 2500);
    } catch (error) {
      console.error('Registrasi gagal:', error);

      const pesanEmail =
        error instanceof ApiError && /email/i.test(error.message || '');

      if (error instanceof ApiError && pesanEmail) {
        // Email sudah dipakai akun lain / format ditolak backend.
        setTouched((current) => ({ ...current, email: true }));
        setErrors((current) => ({
          ...current,
          email:
            error.status === 409
              ? 'Email sudah dipakai.'
              : 'Format Email Salah! Cth: nama@email.com',
        }));
      } else if (error instanceof ApiError && error.status === 409) {
        // D-12: NIM sudah terdaftar / akun sudah aktif
        // -> tampilkan sebagai pesan validasi pada field NIM.
        setTouched((current) => ({ ...current, nim: true }));
        setErrors((current) => ({
          ...current,
          nim: 'NIM sudah terdaftar. Silakan login.',
        }));
      } else if (error instanceof ApiError) {
        setServerError(error.message);
      } else if (typeof navigator !== 'undefined' && !navigator.onLine) {
        setServerError(
          'Periksa koneksi jaringan Anda, lalu coba registrasi kembali.',
        );
      } else {
        setServerError(
          error?.message || 'Registrasi gagal. Silakan coba lagi.',
        );
      }
    } finally {
      setLoading(false);
    }
  }

  if (booting) return <RegisterSkeleton />;

  return (
    <main className="auth-page">
      <div className="auth-layout">
        {success && (
          <div className="auth-notification">
            <SuccessMessage message={success} />
          </div>
        )}

        <section className="auth-card auth-card--register">
          <div className="auth-illustration">
            <img
              src="/assets/INForm.png"
              alt="INF-orm Learning Management System"
            />
          </div>

          <div className="auth-form-col">
            <div className="auth-form-top">
              <h1 className="auth-title">Get Started!</h1>

              {serverError && <ErrorMessage message={serverError} />}

              <form onSubmit={handleSubmit} noValidate>
                <InputField
                  label="NIM"
                  name="nim"
                  value={form.nim}
                  onChange={handleChange}
                  placeholder="NIM 10 atau 11 digit"
                  error={touched.nim ? errors.nim : ''}
                  required
                />

                {touched.nim && errors.nim && (
                  <ErrorMessage message={errors.nim} variant="field" />
                )}

                <InputField
                  label="Email"
                  name="email"
                  type="email"
                  inputMode="email"
                  autoComplete="email"
                  maxLength={255}
                  value={form.email}
                  onChange={handleChange}
                  onBlur={handleEmailBlur}
                  placeholder="Contoh: nama@email.com"
                  error={touched.email ? errors.email : ''}
                  required
                />

                {touched.email && errors.email && (
                  <ErrorMessage message={errors.email} variant="field" />
                )}

                <PasswordField
                  label="Password"
                  name="password"
                  value={form.password}
                  onChange={handleChange}
                  placeholder="Masukkan Password"
                  error={touched.password ? errors.password : ''}
                  showStrength
                />

                {touched.password && errors.password && (
                  <ErrorMessage message={errors.password} variant="field" />
                )}

                <button
                  className="btn-primary"
                  type="submit"
                  disabled={loading}
                >
                  {loading ? 'Mendaftar...' : 'Daftar'}
                </button>
              </form>
            </div>

            <p className="auth-footer">
              Sudah punya akun? {' '}
              <Link to="/login">Masuk di sini</Link>
            </p>
          </div>
        </section>
      </div>
    </main>
  );
}
