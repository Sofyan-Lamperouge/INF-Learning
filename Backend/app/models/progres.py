
from datetime import datetime

from sqlalchemy import BigInteger, DateTime, Float, ForeignKey, String, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column

from app.core.waktu import sekarang_utc
from app.db.base import Base


class ProgresMateri(Base):
    """Catatan progres belajar: satu baris per (mahasiswa, materi)."""

    __tablename__ = "progres_materi"
    __table_args__ = (
        UniqueConstraint("pengguna_id", "materi_id", name="uq_progres_pengguna_materi"),
    )

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True, autoincrement=True)
    pengguna_id: Mapped[int] = mapped_column(
        BigInteger, ForeignKey("pengguna.id", ondelete="CASCADE"), nullable=False, index=True
    )
    materi_id: Mapped[int] = mapped_column(
        BigInteger, ForeignKey("materi.id", ondelete="CASCADE"), nullable=False, index=True
    )
    status: Mapped[str] = mapped_column(
        String(20), nullable=False, default="dilihat"
    )  # dilihat / selesai

    # Persentase progres membaca materi (0-100).
    persen: Mapped[float] = mapped_column(
        Float, nullable=False, default=0.0, server_default="0"
    )

    dibuat_pada: Mapped[datetime] = mapped_column(DateTime, default=sekarang_utc)
    diubah_pada: Mapped[datetime] = mapped_column(
        DateTime, default=sekarang_utc, onupdate=sekarang_utc
    )
