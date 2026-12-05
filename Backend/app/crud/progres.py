from sqlalchemy import case, func
from sqlalchemy.dialects.mysql import insert
from sqlalchemy.orm import Session

from app.models.materi import Materi
from app.models.progres import ProgresMateri


def get(
    db: Session,
    pengguna_id: int,
    materi_id: int,
) -> ProgresMateri | None:
    return (
        db.query(ProgresMateri)
        .filter(
            ProgresMateri.pengguna_id == pengguna_id,
            ProgresMateri.materi_id == materi_id,
        )
        .first()
    )


def upsert(
    db: Session,
    pengguna_id: int,
    materi_id: int,
    status: str,
    persen: float | None = None,
) -> ProgresMateri:
    """Buat/ubah progres tanpa menurunkan persentase dan status selesai."""

    if status == "selesai":
        persen_baru = 100.0
    elif persen is None:
        persen_baru = 0.0
    else:
        persen_baru = round(float(persen), 1)

    status_baru = (
        "selesai" if persen_baru >= 100 else status
    )

    stmt = insert(ProgresMateri).values(
        pengguna_id=pengguna_id,
        materi_id=materi_id,
        status=status_baru,
        persen=persen_baru,
    )

    persen_tertinggi = case(
        (ProgresMateri.status == "selesai", 100.0),
        else_=func.greatest(
            ProgresMateri.persen,
            stmt.inserted.persen,
        ),
    )

    stmt = stmt.on_duplicate_key_update(
        [
            ("persen", persen_tertinggi),
            (
                "status",
                case(
                    (ProgresMateri.persen >= 100, "selesai"),
                    (ProgresMateri.status == "selesai", "selesai"),
                    else_=stmt.inserted.status,
                ),
            ),
            ("diubah_pada", func.utc_timestamp()),
        ]
    )

    try:
        db.execute(stmt)
        db.commit()
    except Exception:
        db.rollback()
        raise

    progres = get(db, pengguna_id, materi_id)
    db.refresh(progres)

    return progres


def map_status_by_materi(
    db: Session,
    pengguna_id: int,
) -> dict[int, str]:
    rows = (
        db.query(
            ProgresMateri.materi_id,
            ProgresMateri.status,
        )
        .filter(ProgresMateri.pengguna_id == pengguna_id)
        .all()
    )
    return dict(rows)


def map_progres_by_materi(
    db: Session,
    pengguna_id: int,
) -> dict[int, tuple[str, float]]:
    """Return {materi_id: (status, persen)}."""

    rows = (
        db.query(
            ProgresMateri.materi_id,
            ProgresMateri.status,
            ProgresMateri.persen,
        )
        .filter(ProgresMateri.pengguna_id == pengguna_id)
        .all()
    )

    return {
        materi_id: (
            status,
            100.0 if status == "selesai"
            else round(float(persen or 0), 1),
        )
        for materi_id, status, persen in rows
    }


def hitung_progres(
    db: Session,
    pengguna_id: int,
) -> tuple[int, int]:
    """Return (jumlah materi terbit yang sudah dilihat/selesai, jumlah yang selesai)."""

    row = (
        db.query(
            func.count(ProgresMateri.id),
            func.coalesce(
                func.sum(
                    case(
                        (ProgresMateri.status == "selesai", 1),
                        else_=0,
                    )
                ),
                0,
            ),
        )
        .join(Materi, Materi.id == ProgresMateri.materi_id)
        .filter(
            ProgresMateri.pengguna_id == pengguna_id,
            Materi.status == "terbit",
        )
        .one()
    )

    return int(row[0]), int(row[1])


def progres_per_mata_kuliah(
    db: Session,
    pengguna_id: int,
) -> list[tuple[str, int, int]]:
    """Return [(mata_kuliah, total materi terbit, jumlah selesai)] urut nama."""

    total_rows = (
        db.query(
            Materi.mata_kuliah,
            func.count(Materi.id),
        )
        .filter(Materi.status == "terbit")
        .group_by(Materi.mata_kuliah)
        .order_by(Materi.mata_kuliah.asc())
        .all()
    )

    selesai_rows = (
        db.query(
            Materi.mata_kuliah,
            func.count(ProgresMateri.id),
        )
        .join(
            ProgresMateri,
            ProgresMateri.materi_id == Materi.id,
        )
        .filter(
            Materi.status == "terbit",
            ProgresMateri.pengguna_id == pengguna_id,
            ProgresMateri.status == "selesai",
        )
        .group_by(Materi.mata_kuliah)
        .all()
    )

    selesai = dict(selesai_rows)

    return [
        (mk, int(total), int(selesai.get(mk, 0)))
        for mk, total in total_rows
    ]


def materi_terakhir_dilihat(
    db: Session,
    pengguna_id: int,
) -> Materi | None:
    """Materi terbit terakhir yang berstatus 'dilihat' (belum selesai)."""

    return (
        db.query(Materi)
        .join(
            ProgresMateri,
            ProgresMateri.materi_id == Materi.id,
        )
        .filter(
            ProgresMateri.pengguna_id == pengguna_id,
            ProgresMateri.status == "dilihat",
            Materi.status == "terbit",
        )
        .order_by(ProgresMateri.diubah_pada.desc())
        .first()
    )
