import asyncio
import json
from uuid import uuid4

from fastapi import APIRouter, WebSocket, WebSocketDisconnect

from app.core.config import settings
from app.db.database import SessionLocal
from app.schemas.transcript import TranscriptSegment
from app.services.asr_service import asr_service
from app.services.audio_service import AudioService
from app.services.transcript_service import TranscriptService
from app.services.translation_service import get_translator

router = APIRouter(tags=["websocket"])


def _partial_transcribe(audio: AudioService, payload: bytes, source_language: str) -> str:
    raw_path = audio.save_bytes(payload, ".webm")
    wav_path = audio.convert_to_wav_16k_mono(raw_path)
    segments, _ = asr_service.transcribe_file(wav_path, source_language)
    return " ".join(segment.text for segment in segments).strip()


@router.websocket("/ws/transcribe")
async def websocket_transcribe(websocket: WebSocket) -> None:
    await websocket.accept()
    audio_chunks: list[bytes] = []
    meta = {"source_language": "auto", "target_language": "en"}
    audio = AudioService()
    translator = get_translator()
    session_id = str(uuid4())
    last_partial_chunk_count = 0
    last_partial_text = ""

    try:
        while True:
            message = await websocket.receive()
            if "text" in message and message["text"] is not None:
                data = json.loads(message["text"])
                event_type = data.get("type")
                if event_type == "start":
                    meta.update(data)
                    await websocket.send_json({"type": "partial", "text": "", "translation": None})
                elif event_type == "stop":
                    if not audio_chunks:
                        await websocket.send_json({"type": "done", "session_id": session_id})
                        return
                    raw_path = audio.save_bytes(b"".join(audio_chunks), ".webm")
                    wav_path = audio.convert_to_wav_16k_mono(raw_path)
                    segments, detected = asr_service.transcribe_file(wav_path, meta.get("source_language"))
                    source = detected or meta.get("source_language", "auto")
                    target = meta.get("target_language", "en")
                    for segment in segments:
                        segment.translation = translator.translate(segment.text, source, target)
                        await websocket.send_json(
                            {
                                "type": "final",
                                "start": segment.start,
                                "end": segment.end,
                                "text": segment.text,
                                "translation": segment.translation,
                            }
                        )
                    with SessionLocal() as db:
                        response = TranscriptService().build_response(
                            source_language=source,
                            target_language=target,
                            duration=audio.get_audio_duration(wav_path),
                            segments=[
                                TranscriptSegment.model_validate(segment.model_dump())
                                for segment in segments
                            ],
                            audio_path=raw_path,
                            db=db,
                        )
                    await websocket.send_json({"type": "done", "session_id": response.id})
                    return
            elif "bytes" in message and message["bytes"] is not None:
                audio_chunks.append(message["bytes"])
                should_update_partial = (
                    settings.REALTIME_PARTIAL_CHUNKS > 0
                    and len(audio_chunks) - last_partial_chunk_count >= settings.REALTIME_PARTIAL_CHUNKS
                )
                if should_update_partial:
                    last_partial_chunk_count = len(audio_chunks)
                    partial_text = await asyncio.to_thread(
                        _partial_transcribe,
                        audio,
                        b"".join(audio_chunks),
                        meta.get("source_language", "auto"),
                    )
                    if partial_text and partial_text != last_partial_text:
                        last_partial_text = partial_text
                        await websocket.send_json({"type": "partial", "text": partial_text, "translation": None})
    except WebSocketDisconnect:
        return
    except Exception as exc:
        await websocket.send_json({"type": "error", "message": str(exc)})
