"""Pengiriman email lewat SMTP (pustaka standar, tanpa dependensi tambahan)."""

import json
import logging
import smtplib
import urllib.error
import urllib.request
from email.message import EmailMessage
from email.utils import parseaddr

from app.core.config import settings

logger = logging.getLogger(__name__)


def _kirim_lewat_http(url: str, header: dict, badan: dict) -> None:
    """POST JSON ke API penyedia email. Melempar error bila gagal (ditangkap pemanggil)."""
    permintaan = urllib.request.Request(
        url,
        data=json.dumps(badan).encode("utf-8"),
        headers={
            "Content-Type": "application/json",
            "Accept": "application/json",
            "User-Agent": "inf-learning-backend/1.0",  # UA bawaan urllib sering ditolak penyedia
            **header,
        },
        method="POST",
    )
    try:
        with urllib.request.urlopen(permintaan, timeout=15) as respons:
            respons.read()
    except urllib.error.HTTPError as e:
        # Sertakan isi jawaban penyedia (alasan penolakan), tanpa kunci API
        raise RuntimeError(f"API email menolak: HTTP {e.code} {e.read()[:300]!r}") from None


def kirim_surel(tujuan: str, subjek: str, isi: str) -> None:
    """Kirim email teks biasa. Tidak pernah melempar error: kegagalan hanya dicatat di log.

    Dipanggil lewat BackgroundTasks, jadi respons API tidak menunggu SMTP dan tidak
    membocorkan apakah email terdaftar atau tidak.
    """
    pengirim = settings.SMTP_FROM or settings.SMTP_USER

    if settings.BREVO_API_KEY or settings.RESEND_API_KEY:
        try:
            if settings.BREVO_API_KEY:
                nama, alamat = parseaddr(pengirim)
                _kirim_lewat_http(
                    "https://api.brevo.com/v3/smtp/email",
                    {"api-key": settings.BREVO_API_KEY},
                    {
                        "sender": {"name": nama or settings.APP_NAME, "email": alamat},
                        "to": [{"email": tujuan}],
                        "subject": subjek,
                        "textContent": isi,
                    },
                )
            else:
                _kirim_lewat_http(
                    "https://api.resend.com/emails",
                    {"Authorization": f"Bearer {settings.RESEND_API_KEY}"},
                    {"from": pengirim, "to": [tujuan], "subject": subjek, "text": isi},
                )
        except Exception:
            logger.exception("Gagal mengirim email ke %s", samarkan_email(tujuan))
        return

    if not settings.SMTP_HOST:
        if settings.APP_ENV.strip().lower() == "production":
            logger.error("SMTP_HOST belum diisi: email ke %s tidak dikirim", samarkan_email(tujuan))
        else:
            # Hanya di development, supaya bisa dicoba tanpa server email.
            logger.warning("[SMTP nonaktif] Email ke %s\nSubjek: %s\n%s", tujuan, subjek, isi)
        return

    pesan = EmailMessage()
    pesan["From"] = pengirim
    pesan["To"] = tujuan
    pesan["Subject"] = subjek
    pesan.set_content(isi)

    try:
        if settings.SMTP_STARTTLS:
            with smtplib.SMTP(settings.SMTP_HOST, settings.SMTP_PORT, timeout=15) as server:
                server.starttls()
                if settings.SMTP_USER:
                    server.login(settings.SMTP_USER, settings.SMTP_PASSWORD)
                server.send_message(pesan)
        else:
            with smtplib.SMTP_SSL(settings.SMTP_HOST, settings.SMTP_PORT, timeout=15) as server:
                if settings.SMTP_USER:
                    server.login(settings.SMTP_USER, settings.SMTP_PASSWORD)
                server.send_message(pesan)
    except Exception:
        logger.exception("Gagal mengirim email ke %s", samarkan_email(tujuan))


def samarkan_email(alamat: str) -> str:
    """Samarkan email untuk log produksi: abc@x.com -> a***@x.com."""
    nama, _, domain = alamat.partition("@")
    return f"{nama[:1]}***@{domain}"
