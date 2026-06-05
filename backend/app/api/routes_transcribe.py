from fastapi import APIRouter, Depends, File, Form, UploadFile
from sqlalchemy.orm import Session

from app.core.errors import AppError, http_error
from app.db.database import get_db
from app.schemas.transcript import TranscriptResponse, TranscriptSegment
from app.services.asr_service import asr_service
from app.services.audio_service import AudioService
from app.services.transcript_service import TranscriptService
from app.services.translation_service import get_translator
from app.services.vad_service import VADService

router = APIRouter(prefix="/api", tags=["transcription"])


@router.post("/transcribe-file", response_model=TranscriptResponse)
async def transcribe_file(
    file: UploadFile = File(...),
    source_language: str = Form("auto"),
    target_language: str = Form("en"),
    translate: bool = Form(True),
    db: Session = Depends(get_db),
) -> TranscriptResponse:
    audio = AudioService()
    vad = VADService()
    transcript_service = TranscriptService()
    translator = get_translator()
    try:
        upload_path = await audio.save_upload_file(file)
        wav_path = audio.convert_to_wav_16k_mono(upload_path)
        duration = audio.get_audio_duration(wav_path)
        speech_segments = vad.detect_speech_segments(wav_path)

        segments: list[TranscriptSegment] = []
        if speech_segments:
            split_paths = audio.split_audio_by_segments(wav_path, speech_segments)
            for speech, split_path in zip(speech_segments, split_paths, strict=False):
                segments.extend(asr_service.transcribe_segment(split_path, speech.start, speech.end, source_language))
            detected_language = segments[0].language if segments else source_language
        else:
            segments, detected_language = asr_service.transcribe_file(wav_path, source_language)

        source = detected_language or source_language or "auto"
        if translate:
            for segment in segments:
                segment.translation = translator.translate(segment.text, source, target_language)

        return transcript_service.build_response(
            source_language=source,
            target_language=target_language,
            duration=duration,
            segments=segments,
            audio_path=upload_path,
            db=db,
        )
    except AppError as exc:
        raise http_error(exc.message, exc.status_code) from exc
