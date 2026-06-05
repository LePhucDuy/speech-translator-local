import json
import shutil
import subprocess
from pathlib import Path
from uuid import uuid4

from fastapi import UploadFile

from app.core.config import settings
from app.core.errors import AppError
from app.schemas.transcript import SpeechSegment
from app.utils.file_utils import unique_filename


SUPPORTED_EXTENSIONS = {
    ".wav",
    ".mp3",
    ".m4a",
    ".aac",
    ".ogg",
    ".opus",
    ".flac",
    ".webm",
    ".mp4",
}


class AudioService:
    def validate_audio_file(self, file: UploadFile) -> None:
        suffix = Path(file.filename or "").suffix.lower()
        if suffix and suffix not in SUPPORTED_EXTENSIONS:
            raise AppError(f"Unsupported audio type '{suffix}'. Supported: {', '.join(sorted(SUPPORTED_EXTENSIONS))}")

    async def save_upload_file(self, file: UploadFile) -> Path:
        self.validate_audio_file(file)
        target = settings.storage_path / "audio" / unique_filename(file.filename or "upload.audio")
        total = 0
        with target.open("wb") as out:
            while chunk := await file.read(1024 * 1024):
                total += len(chunk)
                if total > settings.max_upload_bytes:
                    target.unlink(missing_ok=True)
                    raise AppError(f"Audio file exceeds {settings.MAX_AUDIO_UPLOAD_MB} MB limit")
                out.write(chunk)
        return target

    def save_bytes(self, payload: bytes, suffix: str = ".webm") -> Path:
        target = settings.storage_path / "audio" / f"{uuid4()}{suffix}"
        target.write_bytes(payload)
        return target

    def convert_to_wav_16k_mono(self, input_path: Path) -> Path:
        if shutil.which("ffmpeg") is None:
            raise AppError("ffmpeg is required. Install it with: sudo apt update && sudo apt install -y ffmpeg")

        output_path = settings.storage_path / "temp" / f"{input_path.stem}_16k.wav"
        audio_filter = self._build_audio_filter()
        cmd = [
            "ffmpeg",
            "-y",
            "-i",
            str(input_path),
            "-ac",
            str(settings.AUDIO_CHANNELS),
            "-ar",
            str(settings.SAMPLE_RATE),
            "-acodec",
            "pcm_s16le",
        ]
        if audio_filter:
            cmd.extend(["-af", audio_filter])
        cmd.extend([
            str(output_path),
        ])
        result = subprocess.run(cmd, capture_output=True, text=True, check=False)
        if result.returncode != 0:
            raise AppError(f"ffmpeg conversion failed: {result.stderr.strip()[-1000:]}")
        return output_path

    def _build_audio_filter(self) -> str:
        if not settings.AUDIO_FILTER_ENABLED:
            return ""
        filters: list[str] = []
        if settings.AUDIO_HIGHPASS_HZ > 0:
            filters.append(f"highpass=f={settings.AUDIO_HIGHPASS_HZ}")
        if settings.AUDIO_LOWPASS_HZ > 0:
            filters.append(f"lowpass=f={settings.AUDIO_LOWPASS_HZ}")
        if settings.AUDIO_DENOISE_ENABLED:
            filters.append(f"afftdn=nr={settings.AUDIO_DENOISE_LEVEL}:nf=-55")
        if settings.AUDIO_GATE_ENABLED:
            filters.append(
                "agate="
                f"threshold={settings.AUDIO_GATE_THRESHOLD_DB}dB:"
                "ratio=2:"
                "attack=20:"
                "release=250:"
                "makeup=1"
            )
        if settings.AUDIO_GAIN_DB:
            filters.append(f"volume={settings.AUDIO_GAIN_DB}dB")
        if settings.AUDIO_SPEECH_NORM_ENABLED:
            filters.append("speechnorm=e=12.5:r=0.0001:l=1")
        if settings.AUDIO_COMPRESSOR_ENABLED:
            filters.append("acompressor=threshold=-20dB:ratio=3:attack=8:release=180:makeup=2")
        if settings.AUDIO_LOUDNORM_ENABLED:
            filters.append("loudnorm=I=-18:LRA=11:TP=-1.5")
        return ",".join(filters)

    def get_audio_duration(self, audio_path: Path) -> float:
        if shutil.which("ffprobe") is None:
            return 0.0
        cmd = [
            "ffprobe",
            "-v",
            "error",
            "-show_entries",
            "format=duration",
            "-of",
            "json",
            str(audio_path),
        ]
        result = subprocess.run(cmd, capture_output=True, text=True, check=False)
        if result.returncode != 0:
            return 0.0
        try:
            return float(json.loads(result.stdout)["format"]["duration"])
        except (KeyError, ValueError, json.JSONDecodeError):
            return 0.0

    def split_audio_by_segments(self, audio_path: Path, segments: list[SpeechSegment]) -> list[Path]:
        outputs: list[Path] = []
        for index, segment in enumerate(segments):
            out = settings.storage_path / "temp" / f"{audio_path.stem}_{index:03}.wav"
            cmd = [
                "ffmpeg",
                "-y",
                "-i",
                str(audio_path),
                "-ss",
                str(segment.start),
                "-to",
                str(segment.end),
                "-c",
                "copy",
                str(out),
            ]
            result = subprocess.run(cmd, capture_output=True, text=True, check=False)
            if result.returncode == 0:
                outputs.append(out)
        return outputs
