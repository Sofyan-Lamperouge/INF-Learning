
import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";

import { login } from "../../services/authService.js";
import { ApiError } from "../../services/api.js";
import { useAuth } from "../../hooks/useAuth.js";
import InputField from "../../components/common/InputField.jsx";
import PasswordField from "../../components/common/PasswordField.jsx";
import ErrorMessage from "../../components/common/ErrorMessage.jsx";
import SuccessMessage from "../../components/common/SuccessMessage.jsx";
import ComingSoon from "../../components/common/ComingSoon.jsx";
import LoginSkeleton from "../../components/skeletons/LoginSkeleton.jsx";
import ForgotPasswordModal from "../../components/auth/ForgotPasswordModal.jsx";
import ResetPasswordModal from "../../components/auth/ResetPasswordModal.jsx";
import { validateNimLogin } from "../../utils/validators.js";
import { FEATURES } from "../../config/features.js";

export default function LoginPage({ mode = "login" }) {
  const navigate = useNavigate();
  const { loginSuccess } = useAuth();
  const [searchParams] = useSearchParams();
  const resetToken = searchParams.get("token") || "";

  // Pop up: null | "forgot" | "reset" | "coming-soon"
  const [modal, setModal] = useState(
    mode === "reset" && FEATURES.RESET_PASSWORD
      ? "reset"
      : null
  );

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

  // Lindungi akses langsung melalui route reset password.
  useEffect(() => {
    if (mode === "reset" && !FEATURES.RESET_PASSWORD) {
      setModal("coming-soon");
      navigate("/login", { replace: true });
    }
  }, [mode, navigate]);

  // Tutup Coming Soon menggunakan tombol Escape.
  useEffect(() => {
    if (modal !== "coming-soon") return;

    function handleKeyDown(event) {
      if (event.key === "Escape") {
        setModal(null);
      }
    }

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [modal]);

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
        </>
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

      if (status === 404) {
        setErrors((current) => ({
          ...current,
          nim: "NIM Tidak Terdaftar!",
        }));
        setServerError("");
        return;
      }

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
          message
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
            : "Gagal terhubung ke server, periksa koneksi Anda."
        );
      }
    } finally {
      setLoading(false);
    }
  }

  function bukaLupaPassword() {
    if (!FEATURES.LUPA_PASSWORD || !FEATURES.RESET_PASSWORD) {
      setModal("coming-soon");
      return;
    }

    setModal("forgot");
  }

  function tutupModal() {
    const dariLinkReset = modal === "reset";
    setModal(null);

    if (dariLinkReset) {
      navigate("/login", { replace: true });
    }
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
                  placeholder="NIM 10 atau 11 digit"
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
                    onClick={bukaLupaPassword}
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

      {/* Modal lupa password asli */}
      {modal === "forgot" &&
        FEATURES.LUPA_PASSWORD &&
        FEATURES.RESET_PASSWORD && (
          <ForgotPasswordModal onClose={tutupModal} />
        )}

      {/* Modal reset password asli */}
      {modal === "reset" && FEATURES.RESET_PASSWORD && (
        <ResetPasswordModal
          token={resetToken}
          onClose={tutupModal}
        />
      )}

      {/* Coming Soon untuk fitur pemulihan password */}
      {modal === "coming-soon" && (
        <div
          onClick={tutupModal}
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 9999,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            background: "rgba(15, 23, 42, 0.55)",
            backdropFilter: "blur(3px)",
            padding: "20px",
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Lupa Password - Coming Soon"
            onClick={(event) => event.stopPropagation()}
            style={{
              width: "100%",
              maxWidth: "420px",
              padding: "20px",
              background: "#ffffff",
              borderRadius: "16px",
              boxShadow: "0 20px 60px rgba(0, 0, 0, 0.15)",
            }}
          >
            <ComingSoon
              judul="Lupa Password"
              pesan="Fitur pemulihan kata sandi sedang dalam tahap pengembangan dan akan segera tersedia."
            />

            <button
              type="button"
              className="btn-primary"
              onClick={tutupModal}
              autoFocus
              style={{
                width: "100%",
                marginTop: "16px",
              }}
            >
              Kembali
            </button>
          </div>
        </div>
      )}
    </main>
  );
}
