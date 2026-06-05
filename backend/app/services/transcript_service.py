import json
from pathlib import Path
from uuid import uuid4

from sqlalchemy.orm import Session

from app.core.config import settings
from app.db.models import Transcript
from app.schemas.transcript import TranscriptResponse, TranscriptSegment
from app.utils.time_utils import format_timestamp


class TranscriptService:
    def build_response(
        self,
        *,
        source_language: str,
        target_language: str,
        duration: float,
        segments: list[TranscriptSegment],
        audio_path: Path,
        db: Session,
    ) -> TranscriptResponse:
        transcript_id = str(uuid4())
        full_text = " ".join(segment.text for segment in segments).strip()
        full_translation = " ".join(segment.translation or "" for segment in segments).strip()
        response = TranscriptResponse(
            id=transcript_id,
            status="completed",
            source_language=source_language,
            target_language=target_language,
            duration=duration,
            segments=segments,
            full_text=full_text,
            full_translation=full_translation,
        )
        db.add(
            Transcript(
                id=transcript_id,
                source_language=source_language,
                target_language=target_language,
                audio_path=str(audio_path),
                duration=duration,
                full_text=full_text,
                full_translation=full_translation,
                segments_json=response.model_dump_json(),
            )
        )
        db.commit()
        (settings.storage_path / "transcripts" / f"{transcript_id}.json").write_text(
            response.model_dump_json(indent=2),
            encoding="utf-8",
        )
        return response

    def export_txt(self, transcript: Transcript) -> str:
        payload = json.loads(transcript.segments_json)
        lines = [transcript.full_text, "", transcript.full_translation, "", "Segments:"]
        for segment in payload.get("segments", []):
            lines.append(f"[{segment['start']:.2f} - {segment['end']:.2f}] {segment['text']}")
            if segment.get("translation"):
                lines.append(f"  {segment['translation']}")
        return "\n".join(lines).strip() + "\n"

    def export_json(self, transcript: Transcript) -> str:
        return json.dumps(json.loads(transcript.segments_json), ensure_ascii=False, indent=2)

    def export_srt(self, segments: list[TranscriptSegment]) -> str:
        blocks = []
        for index, segment in enumerate(segments, start=1):
            text = segment.translation or segment.text
            blocks.append(f"{index}\n{format_timestamp(segment.start)} --> {format_timestamp(segment.end)}\n{text}\n")
        return "\n".join(blocks)
