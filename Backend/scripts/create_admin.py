"""Script untuk membuat akun admin secara aman.

Jalankan dari folder Backend:
    python -m scripts.create_admin
"""

from getpass import getpass

from app.core.security import hash_kata_sandi
from app.db.session import SessionLocal
from app.models.pengguna import Pengguna


def create_admin():
    db = SessionLocal()

    try:
        print("=== PEMBUATAN AKUN ADMIN ===")

        nomor_induk = input("Nomor induk admin: ").strip()
        nama = input("Nama admin: ").strip()

        if not nomor_induk or not nama:
            print("[GAGAL] Nomor induk dan nama wajib diisi.")
            return

        # Periksa duplikasi akun
        existing = db.query(Pengguna).filter(
            Pengguna.nomor_induk == nomor_induk
        ).first()

        if existing:
            print("[GAGAL] Nomor induk sudah digunakan.")
            return

        # Input password tanpa ditampilkan di terminal
        password = getpass("Password admin: ")
        konfirmasi = getpass("Konfirmasi password: ")

        if len(password) < 16:
            print("[GAGAL] Password minimal 16 karakter.")
            return

        if len(password.encode("utf-8")) > 72:
            print("[GAGAL] Password maksimal 72 byte.")
            return

        if password != konfirmasi:
            print("[GAGAL] Konfirmasi password tidak cocok.")
            return

        print("\n=== KONFIRMASI AKUN ===")
        print(f"Nomor induk : {nomor_induk}")
        print(f"Nama        : {nama}")
        print("Peran       : admin")
        print("Status      : aktif")

        persetujuan = input(
            "\nBuat akun admin? (y/n): "
        ).strip().lower()

        if persetujuan != "y":
            print("[BATAL] Tidak ada perubahan.")
            return

        admin = Pengguna(
            peran="admin",
            nomor_induk=nomor_induk,
            nama=nama,
            kata_sandi=hash_kata_sandi(password),
            status="aktif",
        )

        db.add(admin)
        db.commit()

        print("\n[OK] Akun admin berhasil dibuat.")
        print("[OK] Password disimpan dalam bentuk hash.")

    except Exception:
        db.rollback()
        print("[ERROR] Pembuatan akun admin gagal.")
        raise

    finally:
        db.close()


if __name__ == "__main__":
    create_admin()