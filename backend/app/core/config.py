from functools import lru_cache
from pathlib import Path

from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env", env_file_encoding="utf-8", extra="ignore"
    )

    APP_NAME: str = "Speech Translator Local"
    APP_ENV: str = "development"
    BACKEND_HOST: str = "127.0.0.1"
    BACKEND_PORT: int = 18300
    FRONTEND_ORIGIN: str = "http://localhost:5173"

    STORAGE_DIR: Path = Field(default=Path("storage"))
    DATABASE_URL: str = "sqlite:///./storage/transcripts.db"

    ASR_ENGINE: str = "faster-whisper"
    WHISPER_MODEL: str = "small"
    WHISPER_DEVICE: str = "cpu"
    WHISPER_COMPUTE_TYPE: str = "int8"
    WHISPER_INITIAL_PROMPT: str = (
        "Đây là âm thanh tiếng Việt. Hãy chép lại chính xác tiếng Việt có dấu, "
        "giữ đúng tên riêng, thuật ngữ phổ biến và dấu câu tự nhiên."
    )
    BEAM_SIZE: int = 1
    CPU_THREADS: int = 8

    VAD_ENABLED: bool = True
    VAD_AGGRESSIVENESS: int = 1
    VAD_MIN_SPEECH_MS: int = 250
    VAD_MIN_SILENCE_MS: int = 1000

    SAMPLE_RATE: int = 16000
    AUDIO_CHANNELS: int = 1
    AUDIO_FILTER_ENABLED: bool = True
    AUDIO_GAIN_DB: float = 9.0
    AUDIO_HIGHPASS_HZ: int = 80
    AUDIO_LOWPASS_HZ: int = 7600
    AUDIO_DENOISE_ENABLED: bool = True
    AUDIO_DENOISE_LEVEL: int = 18
    AUDIO_GATE_ENABLED: bool = True
    AUDIO_GATE_THRESHOLD_DB: int = -42
    AUDIO_SPEECH_NORM_ENABLED: bool = True
    AUDIO_COMPRESSOR_ENABLED: bool = True
    AUDIO_LOUDNORM_ENABLED: bool = True
    MAX_AUDIO_UPLOAD_MB: int = 200
    REALTIME_PARTIAL_CHUNKS: int = 4

    TRANSLATION_PROVIDER: str = "none"
    TRANSLATION_API_KEY: str = ""
    OLLAMA_URL: str = "http://127.0.0.1:11434"
    OLLAMA_MODEL: str = "qwen2.5:14b"
    OLLAMA_API_KEY: str = ""
    OLLAMA_AUTH_HEADER: str = "apikey"
    OLLAMA_TIMEOUT_SECONDS: int = 120

    @property
    def max_upload_bytes(self) -> int:
        return self.MAX_AUDIO_UPLOAD_MB * 1024 * 1024

    @property
    def storage_path(self) -> Path:
        return Path(self.STORAGE_DIR)


@lru_cache
def get_settings() -> Settings:
    settings = Settings()
    settings.storage_path.mkdir(parents=True, exist_ok=True)
    (settings.storage_path / "audio").mkdir(parents=True, exist_ok=True)
    (settings.storage_path / "temp").mkdir(parents=True, exist_ok=True)
    (settings.storage_path / "transcripts").mkdir(parents=True, exist_ok=True)
    return settings


settings = get_settings()
