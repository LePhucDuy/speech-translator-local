from pathlib import Path

from app.core.config import settings


def storage_file(*parts: str) -> Path:
    path = settings.storage_path.joinpath(*parts)
    path.parent.mkdir(parents=True, exist_ok=True)
    return path
