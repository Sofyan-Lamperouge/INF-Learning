
"""Endpoint autentikasi: registrasi, login, lupa/reset kata sandi, dan data pengguna saat ini."""

from fastapi import APIRouter, BackgroundTasks, Depends, Request, status
from sqlalchemy.orm import Session

from app.core.dependencies import get_current_user, get_sesi_aktif
from app.core.features import Feature, require_feature
from app.db.session import get_db
from app.models.pengguna import Pengguna, SesiLogin
from app.schemas.auth import (
    LoginRequest,
    LoginResponse,
    LupaKataSandiRequest,
    PenggunaRingkas,
    PesanResponse,
    RegistrasiRequest,
    RegistrasiResponse,
    ResetKataSandiRequest,
)
from app.services import auth_service

router = APIRouter(prefix="/auth", tags=["Auth"])


def _alamat_ip(request: Request) -> str | None:
    """IP klien. Di Railway request melewati proxy, jadi pakai X-Forwarded-For bila ada."""
    xff = request.headers.get("x-forwarded-for")
    if xff:
        return xff.split(",")[0].strip()
    return request.client.host if request.client else None


@router.post(
    "/registrasi",
    response_model=RegistrasiResponse,
    status_code=status.HTTP_200_OK,
    summary="Aktivasi akun mahasiswa",
    description=(
        "Aktivasi akun dengan NIM yang sudah diinput admin. "
        "Set password dan ubah status akun jadi aktif."
    ),
)
def registrasi(
    data: RegistrasiRequest,
    db: Session = Depends(get_db),
):
    return auth_service.registrasi(db, data)


@router.post(
    "/login",
    response_model=LoginResponse,
    status_code=status.HTTP_200_OK,
    summary="Login dan ambil access token",
    description=(
        "Sesi berakhir otomatis jika tidak ada aktivitas selama `expires_in` detik "
        "(default 20 menit). Setiap request ke API memperpanjang sesi."
    ),
)
def login(
    request: Request,
    data: LoginRequest,
    db: Session = Depends(get_db),
):
    return auth_service.login(
        db,
        data,
        perangkat=request.headers.get("user-agent"),
        alamat_ip=_alamat_ip(request),
    )


@router.post(
    "/lupa-kata-sandi",
    response_model=PesanResponse,
    status_code=status.HTTP_200_OK,
    dependencies=[
        Depends(require_feature(Feature.LUPA_PASSWORD)),
        Depends(require_feature(Feature.RESET_PASSWORD)),
    ],
    summary="Minta tautan reset kata sandi",
    description=(
        "Mengirim tautan reset kata sandi ke email mahasiswa. Responsnya selalu sama, "
        "baik email terdaftar maupun tidak. Tautan berlaku `RESET_TOKEN_MENIT` menit dan sekali pakai."
    ),
)
def lupa_kata_sandi(
    data: LupaKataSandiRequest,
    background: BackgroundTasks,
    db: Session = Depends(get_db),
):
    return {
        "detail": auth_service.lupa_kata_sandi(
            db, data, background
        )
    }


@router.post(
    "/reset-kata-sandi",
    response_model=PesanResponse,
    status_code=status.HTTP_200_OK,
    dependencies=[
        Depends(require_feature(Feature.RESET_PASSWORD)),
    ],
    summary="Atur kata sandi baru dengan token dari email",
    description=(
        "Memasang kata sandi baru memakai `token` dari tautan email. "
        "Semua sesi login lama akun ini ikut diakhiri."
    ),
)
def reset_kata_sandi(
    data: ResetKataSandiRequest,
    db: Session = Depends(get_db),
):
    auth_service.reset_kata_sandi(db, data)

    return {
        "detail": "Kata sandi berhasil diperbarui. Silakan login dengan kata sandi baru."
    }


@router.post(
    "/logout",
    status_code=status.HTTP_200_OK,
    summary="Logout (akhiri sesi di server)",
    description="Menghapus sesi saat ini; token yang sama langsung tidak berlaku lagi.",
)
def logout(
    sesi: SesiLogin = Depends(get_sesi_aktif),
    db: Session = Depends(get_db),
):
    auth_service.logout(db, sesi)
    return {"detail": "Berhasil keluar"}


@router.get(
    "/me",
    response_model=PenggunaRingkas,
    status_code=status.HTTP_200_OK,
    summary="Data pengguna yang sedang login",
)
def me(
    pengguna: Pengguna = Depends(get_current_user),
):
    return pengguna
