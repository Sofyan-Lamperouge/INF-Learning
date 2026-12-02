"""Aturan validasi yang dipakai di banyak tempat (satu sumber kebenaran)."""

import re

# NIM mahasiswa: 10 digit, diawali "2", digit ke-3 dan ke-4 adalah "88". Contoh: 2488010071.
POLA_NIM = re.compile(r"^2\d88\d{6}$")


def validasi_nim(nilai: str) -> str:
    """Buang spasi di tepi lalu pastikan formatnya NIM mahasiswa. Dipakai di validator pydantic."""
    nilai = nilai.strip()
    if not POLA_NIM.match(nilai):
        raise ValueError("Format NIM tidak dikenali")
    return nilai


# Kata sandi baru: ASCII yang dapat dicetak tanpa spasi (kode 0x21-0x7E).
POLA_KATA_SANDI = re.compile(r"[\x21-\x7E]+")


def validasi_karakter_kata_sandi(nilai: str) -> str:
    """Tolak emoji, spasi, karakter kontrol, dan huruf non-ASCII pada kata sandi baru.

    Memakai fullmatch, bukan ^...$: di Python, $ meloloskan baris baru di akhir teks.
    """
    if not POLA_KATA_SANDI.fullmatch(nilai):
        raise ValueError(
            "Kata sandi hanya boleh berisi huruf, angka, dan simbol (tanpa spasi atau emoji)"
        )
    return nilai


# Pemeriksaan bentuk email yang sederhana (tanpa dependensi tambahan).
POLA_EMAIL = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")


def validasi_email(nilai: str) -> str:
    """Rapikan (spasi tepi dibuang, huruf kecil semua) lalu pastikan bentuknya email."""
    nilai = nilai.strip().lower()
    if len(nilai) > 255 or not POLA_EMAIL.match(nilai):
        raise ValueError("Format email tidak valid")
    return nilai
