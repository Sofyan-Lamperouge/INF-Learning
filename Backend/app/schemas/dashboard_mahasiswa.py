
"""Schema dashboard mahasiswa dan pencatatan progres belajar."""

from datetime import datetime

from pydantic import BaseModel, Field

from app.core.tautan_file import UrlBerkas, UrlBerkasOpsional
from app.schemas.tipe import StatusBelajar, StatusProgres


class ProfilMahasiswa(BaseModel):
    id: int
    nama: str
    nomor_induk: str
    angkatan: int | None
    foto_url: UrlBerkasOpsional = None


class StatistikBelajar(BaseModel):
    total_materi: int
    materi_dilihat: int
    materi_selesai: int
    persen_selesai: float


class MateriDashboard(BaseModel):
    id: int
    judul: str
    mata_kuliah: str
    semester: int
    jenis: str
    url: UrlBerkas
    dibuat_pada: datetime
    status_belajar: StatusBelajar
    persen_belajar: float = 0.0


class ProgresMataKuliah(BaseModel):
    mata_kuliah: str
    total: int
    selesai: int
    persen: float


class DashboardMahasiswaResponse(BaseModel):
    profil: ProfilMahasiswa
    statistik: StatistikBelajar
    lanjutkan_belajar: MateriDashboard | None
    materi_terbaru: list[MateriDashboard]
    progres_mata_kuliah: list[ProgresMataKuliah]


class ProgresRequest(BaseModel):
    status: StatusProgres
    persen: float | None = Field(
        default=None,
        ge=0,
        le=100,
        allow_inf_nan=False,
    )


class ProgresResponse(BaseModel):
    materi_id: int
    status: StatusBelajar
    persen: float = 0.0
    diubah_pada: datetime

    model_config = {"from_attributes": True}
