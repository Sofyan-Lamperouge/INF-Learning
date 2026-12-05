
"""Konfigurasi fitur INF-Learning v1.0.0."""

from enum import Enum

from fastapi import HTTPException, status


class Feature(str, Enum):
    LUPA_PASSWORD = "lupa_password"
    RESET_PASSWORD = "reset_password"
    UBAH_PASSWORD = "ubah_password"
    KONTAK_ADMIN = "kontak_admin"
    PENCATATAN_PROGRES = "pencatatan_progres"


FEATURES: dict[Feature, bool] = {
    Feature.LUPA_PASSWORD: False,
    Feature.RESET_PASSWORD: False,
    Feature.UBAH_PASSWORD: False,
    Feature.KONTAK_ADMIN: False,
    Feature.PENCATATAN_PROGRES: False,
}


def fitur_aktif(feature: Feature) -> bool:
    """Periksa apakah fitur tersedia."""
    return FEATURES.get(feature, False)


def require_feature(feature: Feature):
    """Dependency untuk membatasi akses fitur yang belum dirilis."""

    def check_feature() -> None:
        if not fitur_aktif(feature):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Fitur ini belum tersedia (Coming Soon).",
            )

    return check_feature
