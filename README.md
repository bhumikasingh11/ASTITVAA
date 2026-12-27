# Astitva

**Digital Identity & Support Platform for Blue-Collar Workers**

> "Know who you are. Tell your story. Be seen. Get support."

## 1. Overview

Astitva helps blue-collar workers build a portable digital identity, present their skills
and experience, preserve their personal/work journey, become visible to others, and get
structured AI-powered guidance when something goes wrong at work.

**Philosophy:** IDENTITY → STORY → VISIBILITY → SUPPORT

## 2. Problem Statement

Blue-collar workers in India often have no consistent digital record of who they are, what
they've done, or where to turn for help when facing wage disputes, unsafe conditions, or
harassment. Astitva gives them a dignified, portable identity and a calm, structured way to
get support — without pretending to be a lawyer or fabricating information.

## 3. Features

- **Astitva ID** — a unique, shareable digital identity card with QR code and downloadable PDF.
- **My Astitva** — profile workspace: basic identity, multilingual story, skills, work experience,
  with granular public/private visibility controls enforced on the backend.
- **Explore Astitva** — public, no-login-required directory of workers with search and skill filters.
- **Astitva Saathi** — a guided (not chat-style) AI support workspace. Users describe a workplace
  situation in their own language; Astitva analyzes it and returns a structured Action Plan
  (understanding, concerns, next steps, evidence to preserve, safety note) plus a "Find Help Near Me"
  optional Google Places search. Works for guests; authenticated users can save history.
- **Find Help & SOS** — official-source worker support directory, manual or permission-based
  nearby search, Leaflet/OpenStreetMap map, and offline SOS guidance. External map suggestions
  are clearly unverified and do not require Google billing.

## 4. Architecture

```
React + Vite (frontend)
        ↓  Axios (JWT bearer)
FastAPI REST API (backend)
        ↓  SQLAlchemy ORM
MySQL

FastAPI also talks to:
  - Groq            → Astitva Saathi structured AI analysis & voice transcription
  - MyMemory (free) → Hindi ↔ English translation (no API key required)
  - Google Places   → optional Astitva Saathi nearby-place search
  - OpenStreetMap   → Find Help map tiles and explicitly unverified Overpass suggestions
  - Local storage   → profile photos (/static/uploads) & private case evidence (private_uploads/)
```

All secret API calls happen server-side only. No secret keys are ever sent to the browser.

## 5. Tech Stack

- **Frontend:** React, Vite, Tailwind CSS, React Router, Axios
- **Backend:** Python, FastAPI, SQLAlchemy, Pydantic, JWT (python-jose), passlib/bcrypt
- **Database:** MySQL
- **AI:** Groq API (structured JSON output)
- **Translation:** MyMemory Free Translation API (`https://api.mymemory.translated.net/get`, no API key/billing required, 5,000 chars/day anonymous quota, UTF-8 500-byte chunking, entity masking)
- **Location:** Leaflet + OpenStreetMap for Find Help; optional Google Places remains available to Saathi.
- **Images:** Cloudinary (with local-disk dev fallback)
- **Digital ID:** Python `qrcode` + ReportLab

## 6. Folder Structure

```
astitva/
├── backend/
│   ├── app/
│   │   ├── main.py            # FastAPI app, CORS, error handlers, router wiring
│   │   ├── config.py          # env-based settings
│   │   ├── database.py        # SQLAlchemy engine/session
│   │   ├── models/            # User, Profile, Skill, WorkExperience, Story, SaathiRequest
│   │   ├── schemas/           # Pydantic request/response schemas
│   │   ├── routers/           # auth, profile, skills, experiences, story, explore,
│   │   │                      # id_card, translation, saathi, services
│   │   ├── services/          # security, groq_service, translate_service, maps_service,
│   │   │                      # cloudinary_service, qr_service, pdf_service
│   │   └── utils/deps.py      # auth dependencies (required / optional user)
│   ├── seed.py                 # fictional demo worker dataset
│   ├── requirements.txt
│   └── .env.example
└── frontend/
    ├── src/
    │   ├── components/         # Navbar, Footer, AstitvaIdCard, ActionPlan, etc.
    │   ├── pages/               # Landing, Login, Register, Explore, PublicProfile,
    │   │                        # Saathi, SaathiHistory(+Detail), MyAstitva/astitva tabs
    │   ├── layouts/MainLayout.jsx
    │   ├── context/AuthContext.jsx
    │   ├── services/           # api.js (Axios client), authService.js, astitvaService.js
    │   ├── App.jsx / main.jsx / index.css
    ├── tailwind.config.js       # dark + pastel sunset design tokens
    └── .env.example
```

## 7. Environment Variables

### Backend (`backend/.env`, copy from `.env.example`)

| Variable | Purpose | Required? |
|---|---|---|
| `DATABASE_URL` | MySQL connection string (`mysql+pymysql://user:pass@host:3306/astitva`) | Yes |
| `JWT_SECRET_KEY` | Secret for signing JWTs | Yes (change from default) |
| `JWT_ALGORITHM` | Defaults to `HS256` | No |
| `JWT_EXPIRE_MINUTES` | Token lifetime, default 7 days | No |
| `GROQ_API_KEY` | Enables Astitva Saathi AI analysis | No — graceful fallback response if unset |
| `GROQ_MODEL` | Defaults to `llama-3.3-70b-versatile` | No |
| `MYMEMORY_API_URL` | Free translation endpoint (defaults to `https://api.mymemory.translated.net/get`, no API key needed) | No |
| `MYMEMORY_DAILY_CHAR_LIMIT` | Local daily quota guard (default `5000` chars/day anonymous limit) | No |
| `MYMEMORY_TIMEOUT_SECONDS` | Per-request timeout (default `10`) | No |
| `GOOGLE_MAPS_API_KEY` | Enables Find Help Near Me | No — returns empty list with a clear message if unset |
| `CLOUDINARY_CLOUD_NAME` / `CLOUDINARY_API_KEY` / `CLOUDINARY_API_SECRET` | Enables cloud photo storage | No — falls back to local disk under `/static/uploads` |
| `FRONTEND_URL` | Used for CORS | Yes |
| `PUBLIC_PROFILE_BASE_URL` | Base URL encoded into QR codes / PDFs | Yes |

### Frontend (`frontend/.env`, copy from `.env.example`)

| Variable | Purpose |
|---|---|
| `VITE_API_BASE_URL` | Base URL of the FastAPI backend, e.g. `http://localhost:8000` |

## 8. MySQL Setup

```sql
CREATE DATABASE astitva CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER 'astitva_user'@'localhost' IDENTIFIED BY 'your_password';
GRANT ALL PRIVILEGES ON astitva.* TO 'astitva_user'@'localhost';
FLUSH PRIVILEGES;
```

Update `DATABASE_URL` in `backend/.env` accordingly. Tables are auto-created on backend
startup via SQLAlchemy (`Base.metadata.create_all`).

## 9. Backend Setup & Run

```bash
cd backend
python -m venv venv
source venv/bin/activate        # Windows: venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env            # then fill in DATABASE_URL and any API keys you have
uvicorn app.main:app --reload --port 8000
```

Optional demo data (5 fictional worker profiles so Explore looks populated):

```bash
python seed.py
```

API docs available at `http://localhost:8000/docs`.

## 10. Frontend Setup & Run

```bash
cd frontend
npm install
cp .env.example .env            # set VITE_API_BASE_URL if backend isn't on :8000
npm run dev
```

App runs at `http://localhost:5173`.

## 11. External API Setup

- **Groq** — create a key at console.groq.com. Used for Astitva Saathi analysis and voice transcription.
- **Translation (MyMemory)** — free, anonymous REST API (`https://api.mymemory.translated.net/get`); **no API key or billing account required**. Limited to 5,000 characters/day and 500 UTF-8 bytes per request (handled automatically with chunking, entity masking, caching, and graceful fallback).
- **Google Maps/Places** — optional; enable the "Places API" in Google Cloud Console, create/restrict an API key.

All four are optional for local development — the app degrades gracefully (see table above)
instead of crashing when a key is missing.

## 12. Demo Credentials

If you run `python seed.py`, five fictional worker accounts are created (password for all: `Demo@1234`):

- ramesh.mason@demo.astitva (Mason)
- suresh.electrician@demo.astitva (Electrician)
- manoj.carpenter@demo.astitva (Carpenter)
- iqbal.welder@demo.astitva (Welder)
- lakshmi.tailor@demo.astitva (Tailor)

## 13. Demo Flow

Landing → Register → redirected into "My Astitva" → add skills → add experience → write story
→ go to the ID tab to view/download the Astitva ID → flip the card to reveal the story →
Explore other Astitva profiles → open Saathi → describe a situation (optionally in Hindi or
another language) → review the structured Action Plan → Find Help Near Me.

## 14. Known Limitations (without external credentials configured)

- **Without `GROQ_API_KEY`:** Saathi returns a safe, honest fallback response instead of a
  real AI analysis (no fabricated legal or medical advice is ever generated).
- **MyMemory Free Translation limits:** Anonymous quota is 5,000 characters/day and 500 UTF-8 bytes per request. Long messages are chunked automatically; if the daily limit is reached or the API fails, original text is preserved with `fallback: true` / `failed: true` (never faked). Hinglish is understood natively by Groq rather than sent as an invalid MyMemory pair.
- **Find Help:** The Astitva directory is database-first and does not require Google Maps or
  billing. OpenStreetMap/Overpass suggestions are supplementary and explicitly unverified.
  State and district coverage is reported honestly; no record is invented to fill a gap.
- **Without `GOOGLE_MAPS_API_KEY`:** Saathi's optional Google Places search is unavailable.
  This does not disable Find Help.
- **Without Cloudinary credentials:** profile photos are stored on local disk under
  `backend/app/static/uploads` and served via the FastAPI static mount — fine for local
  development, not recommended for production/multi-instance deployment.

## 15. Deployment Guidance

- **Backend:** any ASGI-compatible host (Render, Railway, Fly.io, a VM with `uvicorn`/`gunicorn`
  behind nginx). Set all environment variables from section 7 in the host's secret manager.
- **Frontend:** any static host (Vercel, Netlify, Cloudflare Pages) — set `VITE_API_BASE_URL`
  to your deployed backend URL at build time.
- **Database:** managed MySQL (PlanetScale, RDS, Railway MySQL, etc). Update `DATABASE_URL`.
- Ensure `FRONTEND_URL` on the backend matches your deployed frontend origin for CORS, and
  `PUBLIC_PROFILE_BASE_URL` points at your deployed frontend's `/explore` path so QR codes
  and PDFs resolve correctly.

## 16. Security Notes

- Passwords are hashed with bcrypt (via passlib), never stored in plaintext.
- JWTs are required on all protected endpoints; expired/invalid tokens return 401 and the
  frontend redirects to `/login`.
- Public API endpoints (`/api/explore`, `/api/explore/{public_id}`, `/api/id/{public_id}`)
  strip any field a worker has marked private — enforced server-side, not just hidden in the UI.
- CORS is restricted to `FRONTEND_URL`.

## 17. Find Help resource verification

Find Help retains resource records and uses additive schema updates; seed initialization does
not reset or drop tables. Only entries with an allowed official source, source name, review
note, and last-checked date are returned as verified. Unconfirmed legacy contacts and
locations are withheld pending review. Coverage lists all 28 states and 8 Union Territories
without implying that each has a verified local office. Admins can recheck sources, update
verification metadata, and deactivate records without deleting their database rows.

The SOS page caches the current official emergency pack on-device. Nearby searches and map
tiles need internet. SMS opens a device draft; the user must send it over a working cellular
connection. Astitva does not silently contact emergency services.
