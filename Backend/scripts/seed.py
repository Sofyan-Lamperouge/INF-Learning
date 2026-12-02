"""Seeder akun admin khusus development.

Jalankan dari folder Backend:
    python -m scripts.seed

Untuk membuat admin production:
    python -m scripts.create_admin
"""

from app.core.config import settings


def seed():
    environment = settings.APP_ENV.strip().lower()

    # Seeder hanya boleh dijalankan di development
    if environment != "development":
        print("[GAGAL] Seeder hanya diizinkan di development.")
        print("[INFO] Gunakan scripts.create_admin untuk membuat admin.")
        return

    from scripts.create_admin import create_admin

    print("=== SEEDER ADMIN DEVELOPMENT ===")
    create_admin()


if __name__ == "__main__":
    seed()