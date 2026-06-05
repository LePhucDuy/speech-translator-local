import json

from fastapi import APIRouter, Depends, Response
from sqlalchemy.orm import Session

from app.core.errors import http_error
from app.db.database import get_db
from app.db.models import Transcript
from app.schemas.transcript import HistoryItem, TranscriptResponse
from app.services.transcript_service import TranscriptService

router = APIRouter(prefix="/api/history", tags=["history"])


@router.get("", response_model=list[HistoryItem])
def list_history(db: Session = Depends(get_db)) -> list[HistoryItem]:
    rows = db.query(Transcript).order_by(Transcript.created_at.desc()).limit(100).all()
    return [
        HistoryItem(
            id=row.id,
            source_language=row.source_language,
            target_language=row.target_language,
            duration=row.duration,
            full_text=row.full_text,
            full_translation=row.full_translation,
            created_at=row.created_at,
        )
        for row in rows
    ]


@router.get("/{transcript_id}", response_model=TranscriptResponse)
def get_history_item(transcript_id: str, db: Session = Depends(get_db)) -> TranscriptResponse:
    row = db.get(Transcript, transcript_id)
    if row is None:
        raise http_error("Transcript not found", 404)
    return TranscriptResponse.model_validate(json.loads(row.segments_json))


@router.get("/{transcript_id}/download.txt")
def download_txt(transcript_id: str, db: Session = Depends(get_db)) -> Response:
    row = db.get(Transcript, transcript_id)
    if row is None:
        raise http_error("Transcript not found", 404)
    content = TranscriptService().export_txt(row)
    return Response(
        content=content,
        media_type="text/plain; charset=utf-8",
        headers={"Content-Disposition": f'attachment; filename="{transcript_id}.txt"'},
    )


@router.get("/{transcript_id}/download.json")
def download_json(transcript_id: str, db: Session = Depends(get_db)) -> Response:
    row = db.get(Transcript, transcript_id)
    if row is None:
        raise http_error("Transcript not found", 404)
    content = TranscriptService().export_json(row)
    return Response(
        content=content,
        media_type="application/json",
        headers={"Content-Disposition": f'attachment; filename="{transcript_id}.json"'},
    )
