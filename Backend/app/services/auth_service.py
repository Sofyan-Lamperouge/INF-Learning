"""Autentikasi: registrasi (aktivasi akun), login, serta lupa/reset kata sandi."""

import hashlib
import secrets
from datetime import timedelta
from urllib.parse import quote

from fastapi import BackgroundTasks, HTTPException, status
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core import tautan_file
from app.core.config import settings
from app.core.security import (
    buat_access_token,
    buat_jti,
    hash_kata_sandi,
    verifikasi_kata_sandi,
)
from app.core.surel import kirim_surel
from app.core.waktu import sekarang_utc
from app.crud import pengguna as crud_pengguna
from app.crud import reset_sandi as crud_reset
from app.crud import sesi as crud_sesi
from app.models.pengguna import Pengguna, SesiLogin
from app.schemas.auth import (
    LoginRequest,
    LoginResponse,
    LupaKataSandiRequest,
    PenggunaRingkas,
    RegistrasiRequest,
    ResetKataSandiRequest,
)

# Jawaban yang sama dikirim baik email terdaftar maupun tidak, supaya email orang lain
# tidak bisa ditebak lewat endpoint ini.
PESAN_LUPA_KATA_SANDI = (
    "Jika email terdaftar, tautan untuk mengatur ulang kata sandi sudah dikirim. "
    "Periksa kotak masuk atau folder spam."
)


def registrasi(db: Session, data: RegistrasiRequest) -> Pengguna:
    """Registrasi = aktivasi akun: set kata sandi dan ubah status menjadi 'aktif'.

    NIM harus sudah diinput admin sebelumnya.
    """
    pengguna = crud_pengguna.get_by_nomor_induk(db, data.nomor_induk)

    if not pengguna:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="NIM tidak terdaftar. Hubungi admin.",
        )

    # Diblokir admin
    if pengguna.status == "nonaktif":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Akun Anda dinonaktifkan. Hubungi admin.",
        )

    # Sudah aktif DAN sudah punya kata sandi. Jika admin mengubah status menjadi "aktif"
    # padahal kata sandi belum pernah dibuat, registrasi tetap diizinkan (agar akun tidak terkunci).
    if pengguna.status == "aktif" and pengguna.kata_sandi:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Akun sudah aktif. Silakan login.",
        )

    email_dipakai = HTTPException(
        status_code=status.HTTP_409_CONFLICT, detail="Email sudah dipakai akun lain"
    )
    if data.email:
        pemilik = crud_pengguna.get_by_email(db, data.email)
        if pemilik is not None and pemilik.id != pengguna.id:
            raise email_dipakai
        pengguna.email = data.email

    pengguna.kata_sandi = hash_kata_sandi(data.kata_sandi)
    pengguna.status = "aktif"
    try:
        db.commit()
    except IntegrityError:  # dua permintaan bersamaan dengan email yang sama
        db.rollback()
        raise email_dipakai from None
    db.refresh(pengguna)

    return pengguna


def login(
    db: Session,
    data: LoginRequest,
    perangkat: str | None = None,
    alamat_ip: str | None = None,
) -> LoginResponse:
    pengguna = crud_pengguna.get_by_nomor_induk(db, data.nomor_induk)

    # 1. NIM tidak ada di data admin -> 404
    if not pengguna:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="NIM tidak terdaftar",
        )

    # 2. NIM ada (diinput admin) tapi belum registrasi / belum punya kata sandi -> 409
    if not pengguna.kata_sandi:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="NIM belum teregistrasi",
        )

    # 3. Kata sandi salah -> 401
    if not verifikasi_kata_sandi(data.kata_sandi, pengguna.kata_sandi):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="NIM atau kata sandi salah",
        )

    # 4. Status bukan aktif (mis. dinonaktifkan admin) -> 403
    # Dicek setelah kata sandi, jadi status akun tidak bocor ke orang yang salah sandi.
    if pengguna.status != "aktif":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Akun Anda nonaktif. Silakan hubungi admin.",
        )

    # Satu login = satu sesi di tabel sesi_login. kedaluwarsa_pada di sini berarti "batas
    # tidak-aktif": diperpanjang tiap ada request (lihat core/dependencies.get_sesi_aktif).
    sekarang = sekarang_utc()
    crud_sesi.hapus_kedaluwarsa_milik(db, pengguna.id, sekarang)  # rapikan sesi lama
    jti = buat_jti()
    sesi = crud_sesi.buat(
        db,
        pengguna_id=pengguna.id,
        token=jti,
        perangkat=perangkat[:255] if perangkat else None,
        alamat_ip=alamat_ip[:45] if alamat_ip else None,
        kedaluwarsa_pada=sekarang + timedelta(minutes=settings.SESI_IDLE_MENIT),
    )
    # Respons login memuat foto_url: ikat ke sesi yang baru dibuat ini
    tautan_file.tetapkan_sesi(sesi.id)

    return LoginResponse(
        access_token=buat_access_token({"sub": str(pengguna.id), "sid": sesi.id, "jti": jti}),
        token_type="bearer",
        # Lama tidak-aktif (detik) yang diizinkan; FE dapat memakainya untuk timer idle.
        expires_in=settings.SESI_IDLE_MENIT * 60,
        pengguna=PenggunaRingkas.model_validate(pengguna),
    )


def logout(db: Session, sesi: SesiLogin) -> None:
    """Akhiri sesi ini di server: token yang sama langsung tidak berlaku lagi."""
    crud_sesi.hapus(db, sesi)


def _hash_token(token: str) -> str:
    return hashlib.sha256(token.encode("utf-8")).hexdigest()


def lupa_kata_sandi(db: Session, data: LupaKataSandiRequest, background: BackgroundTasks) -> str:
    """Buat token reset dan kirim tautannya ke email mahasiswa.

    Selalu mengembalikan pesan yang sama. Email dikirim di latar belakang hanya bila akun
    mahasiswa aktif dengan email tersebut ada dan tidak sedang dibatasi jeda antar permintaan.
    """
    pengguna = crud_pengguna.get_by_email(db, data.email)

    if (
        pengguna is not None
        and pengguna.peran == "mahasiswa"
        and pengguna.status == "aktif"
        and pengguna.kata_sandi
    ):
        sekarang = sekarang_utc()
        terakhir = crud_reset.permintaan_terakhir(db, pengguna.id)
        terlalu_cepat = (
            terakhir is not None
            and terakhir.dibuat_pada is not None
            and (sekarang - terakhir.dibuat_pada).total_seconds() < settings.RESET_JEDA_DETIK
        )
        if not terlalu_cepat:
            token = secrets.token_urlsafe(32)
            crud_reset.hapus_milik(db, pengguna.id)  # tautan sebelumnya tidak berlaku lagi
            crud_reset.buat(
                db,
                pengguna_id=pengguna.id,
                token_hash=_hash_token(token),
                kedaluwarsa_pada=sekarang + timedelta(minutes=settings.RESET_TOKEN_MENIT),
            )
            tautan = f"{settings.FRONTEND_URL.rstrip('/')}/reset-password?token={quote(token)}"
            background.add_task(
                kirim_surel,
                pengguna.email,
                f"Atur ulang kata sandi {settings.APP_NAME}",
                (
                    f"Halo {pengguna.nama},\n\n"
                    "Kami menerima permintaan untuk mengatur ulang kata sandi akun Anda. "
                    "Buka tautan berikut untuk membuat kata sandi baru:\n\n"
                    f"{tautan}\n\n"
                    f"Tautan berlaku {settings.RESET_TOKEN_MENIT} menit dan hanya bisa dipakai sekali. "
                    "Jika Anda tidak merasa memintanya, abaikan email ini; kata sandi Anda tidak berubah."
                ),
            )

    return PESAN_LUPA_KATA_SANDI


def reset_kata_sandi(db: Session, data: ResetKataSandiRequest) -> None:
    """Pasang kata sandi baru memakai token dari email, lalu akhiri semua sesi login lama."""
    gagal = HTTPException(
        status_code=status.HTTP_400_BAD_REQUEST,
        detail="Tautan reset tidak valid atau sudah kedaluwarsa. Silakan minta tautan baru.",
    )

    token = crud_reset.get_by_hash(db, _hash_token(data.token))
    if token is None:
        raise gagal

    pengguna = crud_pengguna.get_by_id(db, token.pengguna_id)
    if (
        token.kedaluwarsa_pada <= sekarang_utc()
        or pengguna is None
        or pengguna.status != "aktif"
    ):
        crud_reset.hapus_milik(db, token.pengguna_id)
        raise gagal

    pengguna.kata_sandi = hash_kata_sandi(data.kata_sandi)
    db.commit()

    crud_reset.hapus_milik(db, pengguna.id)  # token sekali pakai
    crud_sesi.hapus_semua_milik(db, pengguna.id)  # sesi lama (mungkin dipegang orang lain) dicabut
