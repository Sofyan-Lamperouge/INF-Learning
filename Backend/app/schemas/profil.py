"""Schema profil pengguna (foto profil)."""

from pydantic import BaseModel, Field, field_validator, model_validator

from app.core.tautan_file import UrlBerkasOpsional
from app.schemas.auth import _cek_kata_sandi_baru


class FotoProfilResponse(BaseModel):
    # URL foto saat ini; null jika foto sudah dihapus / belum ada.
    foto_url: UrlBerkasOpsional


class UbahKataSandiRequest(BaseModel):
    kata_sandi_lama: str = Field(..., min_length=1, max_length=72)
    kata_sandi_baru: str = Field(..., min_length=8, max_length=72)
    konfirmasi_kata_sandi_baru: str = Field(..., min_length=8, max_length=72)

    @field_validator("kata_sandi_baru", "konfirmasi_kata_sandi_baru")
    @classmethod
    def validasi_byte(cls, v: str) -> str:
        return _cek_kata_sandi_baru(v)

    @model_validator(mode="after")
    def cek_kata_sandi(self):
        if self.kata_sandi_baru != self.konfirmasi_kata_sandi_baru:
            raise ValueError("Konfirmasi kata sandi baru tidak cocok")
        if self.kata_sandi_baru == self.kata_sandi_lama:
            raise ValueError("Kata sandi baru tidak boleh sama dengan kata sandi lama")
        return self
