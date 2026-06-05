import wave
from pathlib import Path

from app.core.config import settings
from app.schemas.transcript import SpeechSegment


class VADService:
    def detect_speech_segments(self, audio_path: Path) -> list[SpeechSegment]:
        if not settings.VAD_ENABLED:
            return []
        try:
            import webrtcvad
        except ImportError:
            return []

        try:
            aggressiveness = min(3, max(0, settings.VAD_AGGRESSIVENESS))
            return self._detect_with_webrtcvad(audio_path, webrtcvad.Vad(aggressiveness))
        except Exception:
            return []

    def _detect_with_webrtcvad(self, audio_path: Path, vad) -> list[SpeechSegment]:
        with wave.open(str(audio_path), "rb") as wav:
            sample_rate = wav.getframerate()
            sample_width = wav.getsampwidth()
            channels = wav.getnchannels()
            if (
                sample_rate not in (8000, 16000, 32000, 48000)
                or sample_width != 2
                or channels != 1
            ):
                return []
            frame_ms = 30
            frame_bytes = int(sample_rate * frame_ms / 1000) * sample_width
            raw = wav.readframes(wav.getnframes())

        min_speech_frames = max(1, settings.VAD_MIN_SPEECH_MS // frame_ms)
        min_silence_frames = max(1, settings.VAD_MIN_SILENCE_MS // frame_ms)
        segments: list[SpeechSegment] = []
        active_start: float | None = None
        speech_count = 0
        silence_count = 0

        for index in range(0, len(raw) - frame_bytes + 1, frame_bytes):
            frame = raw[index : index + frame_bytes]
            time_sec = (index / sample_width) / sample_rate
            is_speech = vad.is_speech(frame, sample_rate)
            if is_speech:
                speech_count += 1
                silence_count = 0
                if active_start is None and speech_count >= min_speech_frames:
                    active_start = max(
                        0.0, time_sec - (speech_count - 1) * frame_ms / 1000
                    )
            else:
                silence_count += 1
                speech_count = 0
                if active_start is not None and silence_count >= min_silence_frames:
                    end = max(
                        active_start, time_sec - (silence_count - 1) * frame_ms / 1000
                    )
                    segments.append(SpeechSegment(start=active_start, end=end))
                    active_start = None

        total_seconds = (len(raw) / sample_width) / sample_rate
        if active_start is not None:
            segments.append(SpeechSegment(start=active_start, end=total_seconds))
        return [
            seg
            for seg in segments
            if seg.end - seg.start >= settings.VAD_MIN_SPEECH_MS / 1000
        ]
