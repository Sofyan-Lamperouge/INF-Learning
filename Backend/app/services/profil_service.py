"""Aturan bisnis profil: ganti dan hapus foto profil, ubah kata sandi."""

from fastapi import HTTPException, UploadFile, status
from sqlalchemy.orm import Session

from app.core.security import hash_kata_sandi, verifikasi_kata_sandi
from app.crud import reset_sandi as crud_reset
from app.crud import sesi as crud_sesi
from app.models.pengguna import Pengguna, SesiLogin
from app.schemas.profil import UbahKataSandiRequest
from app.services import file_service


def ganti_foto(db: Session, pengguna: Pengguna, file: UploadFile) -> str:
    """Simpan foto baru, perbarui kolom foto_url, lalu hapus foto lama. Return URL baru."""
    url_baru = file_service.simpan_foto(file)  # validasi gagal -> HTTPException, tidak ada yang berubah
    foto_lama = pengguna.foto_url

    pengguna.foto_url = url_baru
    try:
        db.commit()
    except Exception:
        db.rollback()
        file_service.hapus_file_dari_url(url_baru)  # jangan tinggalkan file yatim
        raise

    file_service.hapus_file_dari_url(foto_lama)  # baru dihapus setelah database berhasil
    return url_baru


def hapus_foto(db: Session, pengguna: Pengguna) -> None:
    """Hapus foto profil. Aman dipanggil berulang (tidak ada foto = tidak melakukan apa-apa)."""
    foto_lama = pengguna.foto_url
    if foto_lama is None:
        return
    pengguna.foto_url = None
    db.commit()
    file_service.hapus_file_dari_url(foto_lama)


def ubah_kata_sandi(
    db: Session, pengguna: Pengguna, sesi: SesiLogin, data: UbahKataSandiRequest
) -> None:
    """Ganti kata sandi setelah memastikan kata sandi lama benar.

    Sesi lain milik pengguna diakhiri (perangkat lain harus login ulang), sesi yang sedang
    dipakai tetap berlaku. Tautan reset yang masih menggantung ikut dibatalkan.
    """
    if not pengguna.kata_sandi or not verifikasi_kata_sandi(
        data.kata_sandi_lama, pengguna.kata_sandi
    ):
        # 400 (bukan 401), supaya frontend tidak mengira sesi habis lalu melempar ke halaman login
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST, detail="Kata sandi lama salah"
        )

    pengguna.kata_sandi = hash_kata_sandi(data.kata_sandi_baru)
    db.commit()

    crud_sesi.hapus_selain(db, pengguna.id, sesi.id)
    crud_reset.hapus_milik(db, pengguna.id)
