"""Pengiriman email lewat SMTP (pustaka standar, tanpa dependensi tambahan)."""

import logging
import smtplib
from email.message import EmailMessage

from app.core.config import settings

logger = logging.getLogger(__name__)


def kirim_surel(tujuan: str, subjek: str, isi: str) -> None:
    """Kirim email teks biasa. Tidak pernah melempar error: kegagalan hanya dicatat di log.

    Dipanggil lewat BackgroundTasks, jadi respons API tidak menunggu SMTP dan tidak
    membocorkan apakah email terdaftar atau tidak.
    """
    if not settings.SMTP_HOST:
        if settings.APP_ENV.strip().lower() == "production":
            logger.error("SMTP_HOST belum diisi: email ke %s tidak dikirim", samarkan_email(tujuan))
        else:
            # Hanya di development, supaya bisa dicoba tanpa server email.
            logger.warning("[SMTP nonaktif] Email ke %s\nSubjek: %s\n%s", tujuan, subjek, isi)
        return

    pengirim = settings.SMTP_FROM or settings.SMTP_USER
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
