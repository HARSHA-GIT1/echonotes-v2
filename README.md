

https://github.com/user-attachments/assets/a0fbf62d-a08a-4b1d-a62c-5cf64794091e



https://github.com/user-attachments/assets/0f1bd447-79f6-4de3-8b7b-5a607b25cb07

# EchoNotes

**Turn meeting recordings into transcripts, summaries, and action items — automatically.**

EchoNotes is a full-stack web app that takes uploaded meeting audio and,
using Groq's Whisper and LLM APIs, produces a full transcript, an
AI-generated summary, extracted key decisions, and action items with
owners and priority — all shown on a clean, shareable dashboard.

---

## Features

- 🎙️ **Automatic Transcription** — audio uploaded straight to Groq's
  `whisper-large-v3` model
- 🧠 **AI-Generated Summaries** — concise summaries via Groq's
  `openai/gpt-oss-120b`
- ✅ **Key Decisions Extracted** — pulled directly from the discussion
- 📋 **Action Item Tracking** — tasks with owner and priority, not just a
  flat list
- 📊 **Dashboard** — all meetings in one place, newest first, with status
  tracking (`PROCESSING` / `COMPLETED` / `FAILED`)
- 🌐 **Public landing page** — no login required to use the app

---

## Tech Stack

**Backend**
- FastAPI (Python)
- SQLAlchemy + SQLite
- Pydantic v2
- `httpx` for calling the Groq API directly (no SDK dependency)

**Frontend**
- React + Vite
- React Router v6
- Custom vanilla CSS design system — dark navy theme with glassmorphism
  and gradient accents (no CSS framework)

---

## Project Structure

```
Uploadprojecy/
├── backend/
│   ├── .env.example
│   ├── requirements.txt
│   └── app/
│       ├── config.py        # settings, env loading
│       ├── database.py      # SQLAlchemy engine/session
│       ├── models.py        # Meeting table
│       ├── schemas.py       # Pydantic request/response models
│       ├── groq_service.py  # Groq API calls (transcribe + summarize)
│       ├── main.py          # FastAPI app entrypoint
│       └── routes.py        # /api/meetings/* endpoints
└── frontend/
    ├── .env
    └── src/
        ├── api.js           # centralized fetch helpers
        ├── App.jsx           # routes + upload-modal-from-anywhere logic
        ├── index.css         # design system
        ├── components/
        │   ├── Navbar.jsx
        │   └── UploadModal.jsx
        └── pages/
            ├── Landing.jsx
            ├── Dashboard.jsx
            └── MeetingDetail.jsx
```

---

## Getting Started

### Prerequisites
- Python 3.14+ (also works on earlier 3.x versions)
- Node.js 18+ and npm
- A [Groq API key](https://console.groq.com/keys)

### 1. Clone and enter the project

```powershell
git clone https://github.com/Vandita-1011/echonotes.git
cd echonotes
```

### 2. Backend setup

```powershell
cd backend
python -m venv venv
venv\Scripts\Activate.ps1
pip install -r requirements.txt
```

Create your `.env` file (do **not** edit `.env.example` — that file must
stay a placeholder):

```powershell
Set-Content -Path .env -Value 'GROQ_API_KEY=your_actual_key_here' -Encoding ASCII -NoNewline
```

Verify it loaded:

```powershell
python -c "from app.config import settings; print(repr(settings.groq_api_key))"
```

You should see a non-empty string starting with `gsk_`.

Start the backend:

```powershell
uvicorn app.main:app --reload
```

Runs at `http://localhost:8000`.

### 3. Frontend setup

In a **new** terminal:

```powershell
cd frontend
npm install
npm run dev
```

Runs at `http://localhost:5173`.

### 4. Use the app

Visit `http://localhost:5173` — you'll land on the marketing page. Click
**Get Started** to open the dashboard, then upload a meeting recording.
Processing (transcription + summarization) can take a couple of minutes
for longer recordings — the upload modal shows live status while it works.

---

## API Reference

No authentication — single shared dashboard.

| Method | Path | Description |
|---|---|---|
| `POST` | `/api/meetings/upload` | Multipart upload: `file` (audio, ≤100MB) + optional `title` |
| `GET` | `/api/meetings` | List all meetings, newest first |
| `GET` | `/api/meetings/{id}` | Get a single meeting; 404 if not found |
| `DELETE` | `/api/meetings/{id}` | Delete a meeting; 404 if not found |

**Meeting object** (camelCase):
```json
{
  "id": "uuid",
  "fileName": "string",
  "title": "string | null",
  "status": "PROCESSING | COMPLETED | FAILED",
  "transcript": "string | null",
  "summary": "string | null",
  "keyDecisions": ["string"],
  "actionItems": [{ "task": "string", "owner": "string", "priority": "string" }],
  "errorMessage": "string | null",
  "createdAt": "ISO 8601 datetime"
}
```

---

## Environment Variables

**`backend/.env`**
```
GROQ_API_KEY=your_groq_api_key_here
```

**`frontend/.env`**
```
VITE_API_BASE_URL=http://localhost:8000
```

Never commit real `.env` files — only `.env.example` with placeholder
values belongs in git (already handled by `.gitignore`).

---

## Notes

- Upload processing happens synchronously within the request (no task
  queue) — a single upload can take up to ~4 minutes for the slowest
  case, since it chains a transcription call and a summarization call,
  each with a 120s timeout.
- The transcript view only shows an expand/collapse control when the
  transcript is longer than 500 characters.

---

## Author

**Harsh Vardhan Gupta**

## License

This project is licensed under the MIT License — see [LICENSE](LICENSE)
for details.
