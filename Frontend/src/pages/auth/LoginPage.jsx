import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";

import { login } from "../../services/authService.js";
import { ApiError } from "../../services/api.js";
import { useAuth } from "../../hooks/useAuth.js";
import InputField from "../../components/common/InputField.jsx";
import PasswordField from "../../components/common/PasswordField.jsx";
import ErrorMessage from "../../components/common/ErrorMessage.jsx";
import SuccessMessage from "../../components/common/SuccessMessage.jsx";
import LoginSkeleton from "../../components/skeletons/LoginSkeleton.jsx";
import ForgotPasswordModal from "../../components/auth/ForgotPasswordModal.jsx";
import ResetPasswordModal from "../../components/auth/ResetPasswordModal.jsx";
import { validateNimLogin } from "../../utils/validators.js";

// mode="reset" dipakai route /reset-password: halaman login tetap tampil
// sebagai latar, lalu pop up "Buat Password Baru" langsung terbuka.
export default function LoginPage({ mode = "login" }) {
  const navigate = useNavigate();
  const { loginSuccess } = useAuth();
  const [searchParams] = useSearchParams();
  const resetToken = searchParams.get("token") || "";

  // Pop up yang sedang terbuka: null | "forgot" | "reset"
  const [modal, setModal] = useState(mode === "reset" ? "reset" : null);

  const [form, setForm] = useState({ nim: "", password: "" });
  const [errors, setErrors] = useState({ nim: "", password: "" });
  const [serverError, setServerError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);
  const [booting, setBooting] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => setBooting(false), 800);
    return () => clearTimeout(timer);
  }, []);

  function handleChange(event) {
    const { name, value } = event.target;

    setForm((current) => ({ ...current, [name]: value }));
    setErrors((current) => ({ ...current, [name]: "" }));
    setServerError("");
    setSuccess("");
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setServerError("");
    setSuccess("");

    const nim = form.nim.trim();

    const nextErrors = {
      nim: validateNimLogin(nim),
      password: form.password ? "" : "Password wajib diisi.",
    };

    setErrors(nextErrors);

    if (Object.values(nextErrors).some(Boolean)) return;

    try {
      setLoading(true);

      const result = await login({
        nim,
        password: form.password,
      });

      setSuccess(
        <>
          <strong>Login Berhasil!</strong> Selamat datang kembali. Kamu akan{" "}
          diarahkan ke halaman utama.
        </>,
      );

      loginSuccess(result.token, result.role, result.user);

      setTimeout(() => {
        navigate(result.role === "admin" ? "/dashboard" : "/beranda", {
          replace: true,
        });
      }, 1200);
    } catch (error) {
      const message =
        error instanceof ApiError
          ? error.message
          : String(error?.message || "");

      const status =
        error?.status ?? error?.statusCode ?? error?.response?.status;

      // NIM tidak ada di data admin
      if (status === 404) {
        setErrors((current) => ({ ...current, nim: "NIM Tidak Terdaftar!" }));
        setServerError("");
        return;
      }

      // NIM sudah diinput admin, tapi pemiliknya belum registrasi
      if (status === 409) {
        setErrors((current) => ({
          ...current,
          nim: "NIM Belum Teregistrasi!",
        }));
        setServerError("");
        return;
      }

      const passwordDitolak =
        status === 401 ||
        status === 403 ||
        /password salah|password tidak cocok|password incorrect|invalid credentials|string should have at least 8 characters/i.test(
          message,
        );

      if (passwordDitolak) {
        setErrors((current) => ({
          ...current,
          password: "Password Salah!",
        }));
        setServerError("");
      } else {
        setServerError(
          error instanceof ApiError
            ? message || "Terjadi kesalahan saat login."
            : "Gagal terhubung ke server, periksa koneksi Anda.",
        );
      }
    } finally {
      setLoading(false);
    }
  }

  function tutupModal() {
    const dariLinkReset = modal === "reset";
    setModal(null);

    // Keluar dari /reset-password supaya token tidak tertinggal di URL.
    if (dariLinkReset) navigate("/login", { replace: true });
  }

  if (booting) return <LoginSkeleton />;

  return (
    <main className="auth-page">
      <div className="auth-layout">
        {success && (
          <div className="auth-notification">
            <SuccessMessage message={success} />
          </div>
        )}

        <section className="auth-card">
          <div className="auth-illustration">
            <img
              src="/assets/INForm.png"
              alt="INF-orm Learning Management System"
            />
          </div>

          <div className="auth-form-col">
            <div className="auth-form-top">
              <p className="auth-title">Welcome Back!</p>
              <p className="auth-subtitle">Masuk untuk mulai belajar.</p>

              {serverError && <ErrorMessage message={serverError} />}

              <form onSubmit={handleSubmit} noValidate>
                <InputField
                  label="NIM"
                  name="nim"
                  value={form.nim}
                  onChange={handleChange}
                  placeholder="Contoh: 24880100XX"
                  error={errors.nim}
                  required
                />

                {errors.nim && (
                  <ErrorMessage message={errors.nim} variant="field" />
                )}

                <PasswordField
                  label="Password"
                  name="password"
                  value={form.password}
                  onChange={handleChange}
                  placeholder="Masukkan Password"
                  error={errors.password}
                />

                {errors.password && (
                  <ErrorMessage message={errors.password} variant="field" />
                )}

                <div className="forgot-row">
                  <button
                    type="button"
                    className="forgot-link"
                    onClick={() => setModal("forgot")}
                  >
                    Lupa Password?
                  </button>
                </div>

                <button
                  className="btn-primary"
                  type="submit"
                  disabled={loading}
                >
                  {loading ? "Memproses..." : "Masuk"}
                </button>
              </form>
            </div>

            <p className="auth-footer">
              Belum punya akun? <Link to="/register">Buat di sini</Link>
            </p>
          </div>
        </section>
      </div>

      {modal === "forgot" && <ForgotPasswordModal onClose={tutupModal} />}
      {modal === "reset" && (
        <ResetPasswordModal token={resetToken} onClose={tutupModal} />
      )}
    </main>
  );
}
