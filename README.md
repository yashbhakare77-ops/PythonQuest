# PYTHON QUEST — Arcane RPG Learning Realm

An interactive fantasy RPG web game for learning Python, powered by a **pure Python 3.11 backend** (stdlib HTTP server, `scrypt` auth, native CPython 3.11 Coding Arena, pure-Python PDF 1.4 Tome generator, and stereo WAV audio synthesizer) backed by **Supabase Postgres**, with a **thin React 18 + Vite UI shell**.

## Features
- **5 Kingdoms • 110 Learning Levels • 11 Milestone Exams • 440 Questions**
  - Python Village (30 levels, Unit 1 Fundamentals)
  - List Kingdom (20 levels)
  - Tuple Kingdom (20 levels)
  - Dictionary Kingdom (20 levels)
  - Set Kingdom (20 levels)
- **Strict Knowledge Scroll → NEXT → Quiz Flow** with instant Python-side grading (~10 ms via write-through memory cache + ordered background Supabase writer).
- **Quest-Level Progression & Royal Titles:** Character level and title tags (`Villager` → `Explorer` → `Soldier` → `Commander` → `Chief` → `General` → `Marshal` → `King` → `Emperor`) unlock based on **solved quest levels** (every 10 solved quests), while XP powers the global **Supabase Leaderboard**.
- **Strict 10/10 Milestone Examinations** unlocking server-generated illustrated **PDF Tomes**.
- **Arcane Coding Arena** running genuine local CPython 3.11 code in an isolated subprocess.
- **Studio Stereo Dark-Trap Soundtrack & SFX:** Two seamless 44.1 kHz stereo WAV loops (`Arena • 140 BPM`, `Boss • 150 BPM`) plus 7 preloaded WAV sound effects (`click`, `scroll`, `correct`, `wrong`, `level-complete`, `reward`, `rank-up`).
- **Secure Supabase Postgres Backend:** `scrypt` password hashing, SHA-256 session tokens, RLS enabled on every table, private tables revoked from `anon`/`authenticated`, and read-only public leaderboard (`pq_leaderboard`).

## Quick Start (Windows)
1. **Copy environment template** and add your Supabase secret key:
   ```powershell
   copy backend\.env.example backend\.env
   ```
   Edit `backend\.env` and set `SUPABASE_SECRET_KEY` (never commit `backend\.env`).
2. **Apply database schema:** Run [backend/supabase_schema.sql](backend/supabase_schema.sql) in your Supabase SQL Editor.
3. **Install & build frontend (first time only):**
   ```powershell
   cd app
   npm install
   npm run build
   cd ..
   ```
4. **Launch Python Quest:**
   - Double-click **`START_PYTHON_QUEST.bat`**, *or* run:
     ```powershell
     python backend/server.py
     ```
   - Open **`http://127.0.0.1:8000/`** in Chrome, Edge, Firefox, or Brave.

## Regenerating Audio Assets (Optional)
```powershell
python backend/generate_sfx.py
python backend/generate_music.py
```

## Project Structure
- `backend/` — Pure Python 3.11 API server, Supabase REST client, dual-mode DB cache/writer, curriculum data, native CPython arena, PDF 1.4 generator, and WAV audio generators.
- `app/` — React 18 + Vite UI shell, custom fantasy artwork (`app/public/art/`), and WAV audio (`app/public/sfx/`).
- `index.html` — Root launch gateway that detects the running server and redirects straight into the app.
- `START_PYTHON_QUEST.bat` — One-click Windows launcher.

## Security Note
`backend/.env`, `backend/python_quest.db*`, `app/node_modules/`, and `app/dist/` are excluded via `.gitignore`. Never commit secret API keys or database files.
