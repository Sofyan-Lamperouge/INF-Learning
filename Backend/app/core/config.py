"""Konfigurasi aplikasi, dibaca dari environment variable atau file .env."""

from pydantic import AliasChoices, Field
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    APP_NAME: str = "INF-Learning"
    APP_ENV: str = "development"
    APP_PORT: int = 8000

    # Alamat publik backend (diawali http:// atau https://), dipakai membentuk URL file upload.
    PUBLIC_BASE_URL: str = "https://inf-learning-production.up.railway.app"

    # Domain frontend yang boleh memanggil API, dipisah koma. "*" = semua (cocok untuk
    # pengembangan). Production sebaiknya diisi, mis. "https://app-anda.vercel.app".
    CORS_ORIGINS: str = "*"

    # Folder file upload materi. Di Railway arahkan ke folder di dalam Volume
    # (mis. /data/uploads) agar file tidak hilang saat redeploy.
    UPLOAD_DIR: str = "uploads"
    # Masa berlaku MINIMAL URL file bertanda tangan (menit). URL dibuat untuk jendela waktu tetap,
    # jadi berlaku antara 1x dan 2x nilai ini, dan URL yang sama dipakai bersama dalam satu jendela
    # (browser bisa meng-cache foto). Selain itu URL hanya berfungsi selama SESI LOGIN pemiliknya
    # masih aktif. Materinya sendiri tidak kedaluwarsa, hanya URL-nya.
    FILE_URL_TTL_MENIT: int = 30
    # Batas ukuran file upload (MB). Disamakan dengan batas di frontend.
    MAX_UPLOAD_MB: int = 10
    # Pratinjau PPT/Word/Excel lewat viewer Office Online (url_pratinjau di respons materi).
    # Set false untuk mematikannya; FE lalu hanya menampilkan tombol unduh untuk file Office.
    PRATINJAU_OFFICE_AKTIF: bool = True
    # Batas ukuran foto profil (MB).
    MAX_FOTO_MB: int = 2

    # Nomor WhatsApp admin untuk tombol "Hubungi Admin" mahasiswa. Boleh ditulis
    # 0812-3456-7890, +62 812 3456 7890, atau 6281234567890. Kosong = fitur dinonaktifkan.
    WHATSAPP_ADMIN_NOMOR: str = ""

    # Terima DATABASE_URL atau MYSQL_URL (mana saja yang ada)
    DATABASE_URL: str = Field(validation_alias=AliasChoices("DATABASE_URL", "MYSQL_URL"))

    JWT_SECRET: str
    JWT_ALGORITHM: str = "HS256"
    # Sesi login berakhir otomatis jika tidak ada aktivitas (request ke API) selama
    # SESI_IDLE_MENIT menit. Setiap request yang berhasil memperpanjang sesi.
    SESI_IDLE_MENIT: int = 20
    # Batas umur mutlak sesi (jam), tidak bisa diperpanjang oleh aktivitas. Pengguna yang
    # terus aktif tetap diminta login ulang setelah batas ini.
    SESI_MAKS_JAM: int = 12

    # --- Reset kata sandi (lupa kata sandi) ---
    # Alamat frontend; link di email berbentuk {FRONTEND_URL}/reset-password?token=...
    FRONTEND_URL: str = "http://localhost:5173"
    # Masa berlaku link reset (menit).
    RESET_TOKEN_MENIT: int = 10
    # Jeda minimal antar permintaan reset untuk satu akun (detik), mencegah spam email.
    RESET_JEDA_DETIK: int = 60
    # Pengiriman email lewat API HTTP (dipakai bila SMTP diblokir, mis. di Railway paket non-Pro).
    # Prioritas: BREVO_API_KEY, lalu RESEND_API_KEY, lalu SMTP. Alamat pengirim diambil dari
    # SMTP_FROM (atau SMTP_USER) dan harus sudah diverifikasi di layanan yang dipakai.
    BREVO_API_KEY: str = ""
    RESEND_API_KEY: str = ""
    # SMTP untuk mengirim email. SMTP_HOST kosong = email tidak dikirim (development: link dicetak ke log).
    SMTP_HOST: str = ""
    SMTP_PORT: int = 587
    SMTP_USER: str = ""
    SMTP_PASSWORD: str = ""
    SMTP_FROM: str = ""  # mis. "INF-Learning <noreply@domain.com>"; kosong = pakai SMTP_USER
    SMTP_STARTTLS: bool = True  # False + port 465 = SSL langsung

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=True,
        extra="ignore",
    )

    @property
    def cors_origins_list(self) -> list[str]:
        """CORS_ORIGINS sebagai daftar; string kosong dianggap '*'."""
        daftar = [o.strip().rstrip("/") for o in self.CORS_ORIGINS.split(",") if o.strip()]
        return daftar or ["*"]


settings = Settings()
