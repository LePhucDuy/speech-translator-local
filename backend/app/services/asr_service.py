from pathlib import Path
import sys
from threading import Lock

from app.core.config import settings
from app.core.errors import AppError
from app.schemas.transcript import TranscriptSegment


class ASRService:
    def __init__(self) -> None:
        self._model = None
        self._lock = Lock()

    def load_model(self):
        if self._model is not None:
            return self._model
        with self._lock:
            if self._model is not None:
                return self._model
            try:
                from faster_whisper import WhisperModel
            except ImportError as exc:
                raise AppError(
                    "Could not import faster-whisper or one of its dependencies in the Python environment running the backend. "
                    f"Current Python: {sys.executable}. "
                    f"Import error: {exc}. "
                    "Run from backend with: source .venv/bin/activate && python -m pip install -r requirements.txt "
                    "&& python -m uvicorn app.main:app --host 127.0.0.1 --port 18300 --reload"
                ) from exc
            self._model = WhisperModel(
                model_size_or_path=settings.WHISPER_MODEL,
                device=settings.WHISPER_DEVICE,
                compute_type=settings.WHISPER_COMPUTE_TYPE,
                cpu_threads=settings.CPU_THREADS,
            )
            return self._model

    def transcribe_file(self, audio_path: Path, language: str | None = None) -> tuple[list[TranscriptSegment], str]:
        model = self.load_model()
        lang = None if language in (None, "", "auto") else language
        segments_iter, info = model.transcribe(
            str(audio_path),
            language=lang,
            beam_size=settings.BEAM_SIZE,
            vad_filter=False,
            word_timestamps=False,
            condition_on_previous_text=True,
            initial_prompt=settings.WHISPER_INITIAL_PROMPT if lang == "vi" else None,
        )
        detected = getattr(info, "language", None) or lang or "auto"
        segments = [
            TranscriptSegment(
                start=float(segment.start),
                end=float(segment.end),
                text=segment.text.strip(),
                language=detected,
                confidence=None,
            )
            for segment in segments_iter
        ]
        return segments, detected

    def transcribe_segment(self, audio_path: Path, start: float, end: float, language: str | None = None) -> list[TranscriptSegment]:
        segments, detected = self.transcribe_file(audio_path, language)
        return [
            segment.model_copy(
                update={
                    "start": segment.start + start,
                    "end": min(segment.end + start, end),
                    "language": detected,
                }
            )
            for segment in segments
        ]


asr_service = ASRService()
