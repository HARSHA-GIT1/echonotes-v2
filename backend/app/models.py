import uuid
from datetime import datetime, timezone

from sqlalchemy import Column, String, Text, DateTime

from app.database import Base


def generate_uuid() -> str:
    return str(uuid.uuid4())


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


class Meeting(Base):
    """A single meeting record with transcription and summary data."""

    __tablename__ = "meetings"

    id = Column(String, primary_key=True, default=generate_uuid)
    file_name = Column(String, nullable=False)
    title = Column(String, nullable=True)
    status = Column(String, nullable=False, default="PROCESSING")
    transcript = Column(Text, nullable=True)
    summary = Column(Text, nullable=True)
    key_decisions = Column(Text, nullable=True)   # JSON-serialized list
    action_items = Column(Text, nullable=True)     # JSON-serialized list
    error_message = Column(Text, nullable=True)
    created_at = Column(DateTime, nullable=False, default=utcnow)
