from pydantic import BaseModel


class HealthResponse(BaseModel):
    status: str
    asr_model: str
    device: str
    python_executable: str
    faster_whisper_available: bool
