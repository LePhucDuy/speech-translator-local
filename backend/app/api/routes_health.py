import importlib.util
import sys

from fastapi import APIRouter

from app.core.config import settings
from app.schemas.common import HealthResponse

router = APIRouter(prefix="/api", tags=["health"])


@router.get("/health", response_model=HealthResponse)
def health() -> HealthResponse:
    return HealthResponse(
        status="ok",
        asr_model=settings.WHISPER_MODEL,
        device=settings.WHISPER_DEVICE,
        python_executable=sys.executable,
        faster_whisper_available=importlib.util.find_spec("faster_whisper") is not None,
    )
