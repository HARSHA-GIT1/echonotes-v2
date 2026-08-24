"""Service layer for calling the Groq API (transcription + summarization)."""

import json
import logging

import httpx

from app.config import settings

logger = logging.getLogger(__name__)

# ── Transcription ─────────────────────────────────────────────────────────────

async def transcribe_audio(file_bytes: bytes, filename: str) -> str:
    """Send audio bytes to Groq Whisper and return the transcript text.

    Raises:
        RuntimeError: On any Groq API or network error.
    """
    if not settings.groq_api_key:
        raise RuntimeError("GROQ_API_KEY is not configured on the server.")

    headers = {
        "Authorization": f"Bearer {settings.groq_api_key}",
    }

    files = {
        "file": (filename, file_bytes),
    }
    data = {
        "model": settings.transcription_model,
        "response_format": "json",
    }

    try:
        async with httpx.AsyncClient(timeout=settings.groq_timeout) as client:
            response = await client.post(
                settings.groq_transcription_url,
                headers=headers,
                files=files,
                data=data,
            )
    except httpx.TimeoutException:
        raise RuntimeError(
            f"Transcription timed out after {settings.groq_timeout}s. "
            "The audio file may be too large or Groq may be under heavy load."
        )
    except httpx.RequestError as exc:
        raise RuntimeError(f"Network error during transcription: {exc}")

    if response.status_code != 200:
        detail = _extract_error(response)
        raise RuntimeError(f"Groq transcription failed (HTTP {response.status_code}): {detail}")

    try:
        result = response.json()
        text = result.get("text", "").strip()
    except (json.JSONDecodeError, AttributeError):
        raise RuntimeError("Groq returned an unparseable transcription response.")

    if not text:
        raise RuntimeError(
            "Groq returned an empty transcript. The audio may be silent, "
            "too short, or in an unsupported format."
        )

    return text


# ── Summarization ─────────────────────────────────────────────────────────────

SUMMARIZATION_SYSTEM_PROMPT = """\
You are a meeting notes assistant. Given a meeting transcript, produce a JSON object with exactly these keys:

{
  "summary": "A concise 2-4 paragraph summary of the meeting.",
  "keyDecisions": ["Decision 1", "Decision 2", ...],
  "actionItems": [
    {"task": "Description of the task", "owner": "Person responsible (or 'Unassigned')", "priority": "High|Medium|Low"},
    ...
  ]
}

Rules:
- Output ONLY the JSON object, no markdown fences, no explanation.
- If no decisions were made, set keyDecisions to an empty array.
- If no action items are clear, set actionItems to an empty array.
- Infer owner and priority from context when possible; use "Unassigned" and "Medium" as defaults.
"""


async def summarize_transcript(transcript: str) -> dict:
    """Send transcript to Groq LLM and return structured summary data.

    Returns:
        dict with keys: summary (str), keyDecisions (list), actionItems (list)

    Raises:
        RuntimeError: On any Groq API or parsing error.
    """
    if not settings.groq_api_key:
        raise RuntimeError("GROQ_API_KEY is not configured on the server.")

    headers = {
        "Authorization": f"Bearer {settings.groq_api_key}",
        "Content-Type": "application/json",
    }

    payload = {
        "model": settings.summarization_model,
        "messages": [
            {"role": "system", "content": SUMMARIZATION_SYSTEM_PROMPT},
            {"role": "user", "content": transcript},
        ],
        "temperature": 0.3,
        "max_tokens": 4096,
    }

    try:
        async with httpx.AsyncClient(timeout=settings.groq_timeout) as client:
            response = await client.post(
                settings.groq_chat_url,
                headers=headers,
                json=payload,
            )
    except httpx.TimeoutException:
        raise RuntimeError(
            f"Summarization timed out after {settings.groq_timeout}s. "
            "The transcript may be too long or Groq may be under heavy load."
        )
    except httpx.RequestError as exc:
        raise RuntimeError(f"Network error during summarization: {exc}")

    if response.status_code != 200:
        detail = _extract_error(response)
        raise RuntimeError(f"Groq summarization failed (HTTP {response.status_code}): {detail}")

    try:
        result = response.json()
        content = result["choices"][0]["message"]["content"].strip()
    except (json.JSONDecodeError, KeyError, IndexError, AttributeError):
        raise RuntimeError("Groq returned an unparseable summarization response.")

    # Strip markdown code fences if the model wraps its output
    if content.startswith("```"):
        lines = content.split("\n")
        # Remove first and last lines (```json and ```)
        lines = [l for l in lines if not l.strip().startswith("```")]
        content = "\n".join(lines).strip()

    try:
        parsed = json.loads(content)
    except json.JSONDecodeError:
        logger.warning("Failed to parse LLM output as JSON: %s", content[:500])
        # Fallback: use the raw text as the summary
        return {
            "summary": content,
            "keyDecisions": [],
            "actionItems": [],
        }

    return {
        "summary": parsed.get("summary", content),
        "keyDecisions": parsed.get("keyDecisions", []),
        "actionItems": parsed.get("actionItems", []),
    }


# ── Helpers ───────────────────────────────────────────────────────────────────

def _extract_error(response: httpx.Response) -> str:
    """Pull a human-readable error message from a Groq error response."""
    try:
        body = response.json()
        error = body.get("error", {})
        if isinstance(error, dict):
            return error.get("message", str(body))
        return str(error)
    except Exception:
        return response.text[:500]
