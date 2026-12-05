
"""Endpoint profil pengguna: foto profil dan ubah kata sandi (mahasiswa only).

  PUT    /profil/foto         unggah / ganti foto (multipart, field `file`)
  DELETE /profil/foto         hapus foto
  PUT    /profil/kata-sandi   ubah kata sandi (kata sandi lama + baru + konfirmasi)

URL foto ikut muncul di GET /auth/me, respons login, dan GET /mahasiswa/dashboard (profil.foto_url).
"""

from fastapi import APIRouter, Depends, File, UploadFile, status
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.dependencies import get_sesi_aktif, require_role
from app.core.features import Feature, require_feature
from app.db.session import get_db
from app.models.pengguna import Pengguna, SesiLogin
from app.schemas.auth import PesanResponse
from app.schemas.profil import FotoProfilResponse, UbahKataSandiRequest
from app.services import profil_service

router = APIRouter(prefix="/profil", tags=["Profil"])


@router.put(
    "/foto",
    response_model=FotoProfilResponse,
    status_code=status.HTTP_200_OK,
    summary="Unggah atau ganti foto profil (mahasiswa only)",
    description=(
        f"Format JPG, PNG, atau WEBP, maksimal {settings.MAX_FOTO_MB} MB. Format dikenali dari isi "
        "file, bukan dari ekstensi. Foto lama otomatis dihapus."
    ),
)
def ganti_foto(
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    mhs: Pengguna = Depends(require_role("mahasiswa")),
):
    return FotoProfilResponse(
        foto_url=profil_service.ganti_foto(db, mhs, file)
    )


@router.delete(
    "/foto",
    response_model=FotoProfilResponse,
    status_code=status.HTTP_200_OK,
    summary="Hapus foto profil (mahasiswa only)",
)
def hapus_foto(
    db: Session = Depends(get_db),
    mhs: Pengguna = Depends(require_role("mahasiswa")),
):
    profil_service.hapus_foto(db, mhs)
    return FotoProfilResponse(foto_url=None)


@router.put(
    "/kata-sandi",
    response_model=PesanResponse,
    status_code=status.HTTP_200_OK,
    dependencies=[
        Depends(require_feature(Feature.UBAH_PASSWORD)),
    ],
    summary="Ubah kata sandi (mahasiswa only)",
    description=(
        "Wajib mengirim kata sandi lama, kata sandi baru, dan konfirmasi kata sandi baru. "
        "Kata sandi lama salah menghasilkan 400. Sesi di perangkat lain diakhiri; "
        "sesi yang sedang dipakai tetap berlaku."
    ),
)
def ubah_kata_sandi(
    data: UbahKataSandiRequest,
    db: Session = Depends(get_db),
    mhs: Pengguna = Depends(require_role("mahasiswa")),
    sesi: SesiLogin = Depends(get_sesi_aktif),
):
    profil_service.ubah_kata_sandi(db, mhs, sesi, data)
    return {"detail": "Kata sandi berhasil diubah"}
