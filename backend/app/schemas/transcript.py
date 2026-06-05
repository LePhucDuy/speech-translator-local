from datetime import datetime
from typing import Literal

from pydantic import BaseModel, Field


class TranscriptSegment(BaseModel):
    start: float = Field(ge=0)
    end: float = Field(ge=0)
    text: str
    translation: str | None = None
    language: str | None = None
    confidence: float | None = None


class TranscriptResponse(BaseModel):
    id: str
    status: Literal["completed", "processing", "error"]
    source_language: str
    target_language: str
    duration: float
    segments: list[TranscriptSegment]
    full_text: str
    full_translation: str


class HistoryItem(BaseModel):
    id: str
    source_language: str
    target_language: str
    duration: float
    full_text: str
    full_translation: str
    created_at: datetime


class SpeechSegment(BaseModel):
    start: float
    end: float
