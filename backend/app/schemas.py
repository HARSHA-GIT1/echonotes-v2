from __future__ import annotations

import json
from datetime import datetime
from typing import Any, Optional

from pydantic import BaseModel, ConfigDict, Field, field_serializer, model_validator


class MeetingResponse(BaseModel):
    """API response schema for a single meeting — camelCase field names."""

    model_config = ConfigDict(from_attributes=True, populate_by_name=True)

    id: str
    file_name: str = Field(alias="fileName", serialization_alias="fileName")
    title: Optional[str] = None
    status: str
    transcript: Optional[str] = None
    summary: Optional[str] = None
    key_decisions: Optional[Any] = Field(
        default=None, alias="keyDecisions", serialization_alias="keyDecisions"
    )
    action_items: Optional[Any] = Field(
        default=None, alias="actionItems", serialization_alias="actionItems"
    )
    error_message: Optional[str] = Field(
        default=None, alias="errorMessage", serialization_alias="errorMessage"
    )
    created_at: datetime = Field(alias="createdAt", serialization_alias="createdAt")

    @model_validator(mode="before")
    @classmethod
    def deserialize_json_fields(cls, data: Any) -> Any:
        """Parse JSON strings for keyDecisions and actionItems when
        loading from ORM objects."""
        # Handle ORM objects (have __dict__) and dicts
        if hasattr(data, "__dict__"):
            # SQLAlchemy model — access attributes directly
            obj = data
            kd = getattr(obj, "key_decisions", None)
            ai = getattr(obj, "action_items", None)

            # We can't mutate the ORM object, so convert to dict first
            result = {
                "id": obj.id,
                "file_name": obj.file_name,
                "title": obj.title,
                "status": obj.status,
                "transcript": obj.transcript,
                "summary": obj.summary,
                "key_decisions": _parse_json(kd),
                "action_items": _parse_json(ai),
                "error_message": obj.error_message,
                "created_at": obj.created_at,
            }
            return result

        if isinstance(data, dict):
            for field_name in ("key_decisions", "keyDecisions"):
                if field_name in data and isinstance(data[field_name], str):
                    data[field_name] = _parse_json(data[field_name])
            for field_name in ("action_items", "actionItems"):
                if field_name in data and isinstance(data[field_name], str):
                    data[field_name] = _parse_json(data[field_name])

        return data


def _parse_json(value: Optional[str]) -> Any:
    """Safely parse a JSON string, returning None on failure."""
    if value is None:
        return None
    if not isinstance(value, str):
        return value
    try:
        return json.loads(value)
    except (json.JSONDecodeError, TypeError):
        return value
