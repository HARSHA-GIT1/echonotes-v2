"""API routes for meeting upload, listing, detail, and deletion."""

import json
import logging
from typing import List

from fastapi import APIRouter, Depends, HTTPException, Request, UploadFile, File, Form
from fastapi.responses import JSONResponse
from sqlalchemy.orm import Session

from app.config import settings
from app.database import get_db
from app.models import Meeting
from app.schemas import MeetingResponse
from app.groq_service import transcribe_audio, summarize_transcript

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/meetings")


# ── POST /api/meetings/upload ────────────────────────────────────────────────

@router.post("/upload", response_model=MeetingResponse)
async def upload_meeting(
    request: Request,
    file: UploadFile = File(...),
    title: str = Form(default=None),
    db: Session = Depends(get_db),
):
    """Upload an audio file for transcription and summarization."""

    # ── 1. Check Content-Length header ────────────────────────────────────
    content_length = request.headers.get("content-length")
    if content_length and int(content_length) > settings.max_upload_bytes:
        raise HTTPException(
            status_code=413,
            detail=f"File too large. Maximum upload size is {settings.max_upload_bytes // (1024 * 1024)}MB.",
        )

    # ── 2. Stream-read file bytes with size enforcement ──────────────────
    file_bytes = b""
    chunk_size = 1024 * 1024  # 1 MB chunks
    while True:
        chunk = await file.read(chunk_size)
        if not chunk:
            break
        file_bytes += chunk
        if len(file_bytes) > settings.max_upload_bytes:
            raise HTTPException(
                status_code=413,
                detail=f"File too large. Maximum upload size is {settings.max_upload_bytes // (1024 * 1024)}MB.",
            )

    if not file_bytes:
        raise HTTPException(status_code=400, detail="Uploaded file is empty.")

    # ── 3. Create the meeting record as PROCESSING ───────────────────────
    meeting = Meeting(
        file_name=file.filename or "untitled_audio",
        title=title,
        status="PROCESSING",
    )
    db.add(meeting)
    db.commit()
    db.refresh(meeting)

    meeting_id = meeting.id
    logger.info("Meeting %s created — starting transcription for '%s'", meeting_id, file.filename)

    # ── 4. Transcription + Summarization ─────────────────────────────────
    try:
        transcript = await transcribe_audio(file_bytes, file.filename or "audio.wav")
        logger.info("Meeting %s transcribed (%d chars)", meeting_id, len(transcript))

        summary_data = await summarize_transcript(transcript)
        logger.info("Meeting %s summarized", meeting_id)

        meeting.transcript = transcript
        meeting.summary = summary_data.get("summary", "")
        meeting.key_decisions = json.dumps(summary_data.get("keyDecisions", []))
        meeting.action_items = json.dumps(summary_data.get("actionItems", []))
        meeting.status = "COMPLETED"

    except RuntimeError as exc:
        logger.error("Meeting %s failed: %s", meeting_id, exc)
        meeting.status = "FAILED"
        meeting.error_message = str(exc)

    except Exception as exc:
        logger.exception("Meeting %s unexpected error: %s", meeting_id, exc)
        meeting.status = "FAILED"
        meeting.error_message = f"An unexpected error occurred: {exc}"

    db.commit()
    db.refresh(meeting)

    response = MeetingResponse.model_validate(meeting)
    status_code = 200 if meeting.status == "COMPLETED" else 202
    return JSONResponse(
        content=response.model_dump(by_alias=True, mode="json"),
        status_code=status_code,
    )


# ── GET /api/meetings ────────────────────────────────────────────────────────

@router.get("", response_model=List[MeetingResponse])
def list_meetings(db: Session = Depends(get_db)):
    """Return all meetings, newest first."""
    meetings = db.query(Meeting).order_by(Meeting.created_at.desc()).all()
    return [
        MeetingResponse.model_validate(m).model_dump(by_alias=True, mode="json")
        for m in meetings
    ]


# ── GET /api/meetings/{id} ───────────────────────────────────────────────────

@router.get("/{meeting_id}", response_model=MeetingResponse)
def get_meeting(meeting_id: str, db: Session = Depends(get_db)):
    """Return a single meeting by ID."""
    meeting = db.query(Meeting).filter(Meeting.id == meeting_id).first()
    if not meeting:
        raise HTTPException(status_code=404, detail="Meeting not found.")
    return MeetingResponse.model_validate(meeting).model_dump(by_alias=True, mode="json")


# ── DELETE /api/meetings/{id} ────────────────────────────────────────────────

@router.delete("/{meeting_id}")
def delete_meeting(meeting_id: str, db: Session = Depends(get_db)):
    """Delete a single meeting by ID."""
    meeting = db.query(Meeting).filter(Meeting.id == meeting_id).first()
    if not meeting:
        raise HTTPException(status_code=404, detail="Meeting not found.")
    db.delete(meeting)
    db.commit()
    return {"detail": "Meeting deleted."}
