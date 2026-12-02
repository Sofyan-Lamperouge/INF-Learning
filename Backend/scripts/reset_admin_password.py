"""Script untuk mengganti password admin dan mencabut sesi lama.

Jalankan dari folder Backend:
    python -m scripts.reset_admin_password
"""

from getpass import getpass

from app.core.security import (
    hash_kata_sandi,
    verifikasi_kata_sandi,
)
from app.db.session import SessionLocal
from app.models.pengguna import Pengguna, SesiLogin


def reset_admin_password():
    db = SessionLocal()

    try:
        print("=== RESET PASSWORD ADMIN ===")

        nomor_induk = input("Nomor induk admin: ").strip()

        if not nomor_induk:
            print("[GAGAL] Nomor induk wajib diisi.")
            return

        # Cari akun admin
        admin = db.query(Pengguna).filter(
            Pengguna.nomor_induk == nomor_induk,
            Pengguna.peran == "admin",
        ).first()

        if not admin:
            print("[GAGAL] Akun admin tidak ditemukan.")
            return

        print(f"Admin ditemukan: {admin.nama}")

        # Input password tanpa ditampilkan di terminal
        password_baru = getpass("Password baru: ")
        konfirmasi = getpass("Konfirmasi password baru: ")

        # Validasi panjang minimal password
        if len(password_baru) < 16:
            print("[GAGAL] Password minimal 16 karakter.")
            return

        # Validasi batas maksimal bcrypt
        if len(password_baru.encode("utf-8")) > 72:
            print("[GAGAL] Password maksimal 72 byte.")
            return

        # Validasi konfirmasi password
        if password_baru != konfirmasi:
            print("[GAGAL] Konfirmasi password tidak cocok.")
            return

        # Mencegah penggunaan password lama
        if admin.kata_sandi and verifikasi_kata_sandi(
            password_baru, admin.kata_sandi
        ):
            print("[GAGAL] Password baru harus berbeda.")
            return

        # Konfirmasi perubahan
        persetujuan = input(
            "Ganti password dan cabut seluruh sesi? (y/n): "
        ).strip().lower()

        if persetujuan != "y":
            print("[BATAL] Tidak ada perubahan.")
            return

        # Mengganti password admin menggunakan hashing
        admin.kata_sandi = hash_kata_sandi(password_baru)

        # Mencabut seluruh sesi login admin
        jumlah_sesi = db.query(SesiLogin).filter(
            SesiLogin.pengguna_id == admin.id
        ).delete(synchronize_session=False)

        # Menyimpan seluruh perubahan
        db.commit()

        print("\n[OK] Password admin berhasil diganti.")
        print(f"[OK] {jumlah_sesi} sesi login dicabut.")
        print("[OK] Password disimpan dalam bentuk hash.")
        print("[OK] Silakan login menggunakan password baru.")

    except Exception:
        db.rollback()
        print("[ERROR] Reset password gagal.")
        raise SystemExit(1) from None

    finally:
        db.close()


if __name__ == "__main__":
    reset_admin_password()