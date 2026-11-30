"""Query tabel reset_kata_sandi (token reset kata sandi sekali pakai)."""

from datetime import datetime

from sqlalchemy.orm import Session

from app.models.pengguna import ResetKataSandi


def buat(
    db: Session, *, pengguna_id: int, token_hash: str, kedaluwarsa_pada: datetime
) -> ResetKataSandi:
    token = ResetKataSandi(
        pengguna_id=pengguna_id, token_hash=token_hash, kedaluwarsa_pada=kedaluwarsa_pada
    )
    db.add(token)
    db.commit()
    db.refresh(token)
    return token


def get_by_hash(db: Session, token_hash: str) -> ResetKataSandi | None:
    return db.query(ResetKataSandi).filter(ResetKataSandi.token_hash == token_hash).first()


def permintaan_terakhir(db: Session, pengguna_id: int) -> ResetKataSandi | None:
    return (
        db.query(ResetKataSandi)
        .filter(ResetKataSandi.pengguna_id == pengguna_id)
        .order_by(ResetKataSandi.dibuat_pada.desc())
        .first()
    )


def hapus_milik(db: Session, pengguna_id: int) -> None:
    """Hapus semua token reset milik satu pengguna (token lama tidak berlaku lagi)."""
    db.query(ResetKataSandi).filter(ResetKataSandi.pengguna_id == pengguna_id).delete(
        synchronize_session=False
    )
    db.commit()
