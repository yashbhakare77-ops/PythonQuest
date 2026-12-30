"""
Python Quest — Pure Python Backend API Server (ThreadingHTTPServer).
Runs on http://127.0.0.1:8000 and serves ALL game, auth, progression, quiz,
milestone exam, coding arena, leaderboard, activity history, and PDF reward logic.
Persists directly to Supabase Postgres when SUPABASE_SECRET_KEY is configured in backend/.env.
"""

import gzip
import json
import mimetypes
import sys
import time
from datetime import datetime
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs, unquote, urlparse

# Ensure `backend.*` imports work whether launched from project root or backend/
ROOT_DIR = Path(__file__).resolve().parent.parent
if str(ROOT_DIR) not in sys.path:
    sys.path.insert(0, str(ROOT_DIR))

from backend import db
from backend import supabase_client as sb
from backend.logic.achievements import public_achievements
from backend.logic.arena import run_python_code, verify_python_challenge
from backend.logic.curriculum import (
    get_level_key,
    get_milestone,
    public_challenges,
    public_curriculum_summary,
    public_unlock_state,
)
from backend.logic.pdf_builder import generate_milestone_pdf_bytes
from backend.logic.progression import ROYAL_RANKS, XP_REWARDS
from backend.logic.quiz import (
    build_level_quiz,
    build_milestone_exam,
    check_level_answer,
    complete_level,
    grade_milestone_exam,
)

HOST = "127.0.0.1"
PORT = 8000
DIST_DIR = (ROOT_DIR / "app" / "dist").resolve()

EXTRA_MIME_TYPES = {
    ".js": "application/javascript; charset=utf-8",
    ".mjs": "application/javascript; charset=utf-8",
    ".css": "text/css; charset=utf-8",
    ".html": "text/html; charset=utf-8",
    ".json": "application/json; charset=utf-8",
    ".svg": "image/svg+xml",
    ".wav": "audio/wav",
    ".mp3": "audio/mpeg",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".png": "image/png",
    ".webp": "image/webp",
    ".woff2": "font/woff2",
}


class PythonQuestHandler(BaseHTTPRequestHandler):
    # HTTP/1.0 closes each socket cleanly after response so proxies/browsers
    # never hang on stale Python ThreadingHTTPServer keep-alive sockets.
    protocol_version = "HTTP/1.0"
    disable_nagle_algorithm = True

    def address_string(self):
        # Avoid slow Windows reverse-DNS lookup (socket.getfqdn) on 127.0.0.1!
        return self.client_address[0]

    def log_message(self, format, *args):
        print(f"[PY-API] {self.client_address[0]} - {format % args}", flush=True)

    def _safe_write(self, data: bytes):
        try:
            view = memoryview(data)
            chunk = 32768
            for i in range(0, len(view), chunk):
                self.connection.sendall(view[i:i + chunk])
        except (BrokenPipeError, ConnectionResetError, ConnectionAbortedError, OSError):
            pass

    def _send_cors_headers(self):
        origin = self.headers.get("Origin", "")
        if not origin or origin == "null":
            self.send_header("Access-Control-Allow-Origin", "*")
        else:
            self.send_header("Access-Control-Allow-Origin", origin)
            self.send_header("Access-Control-Allow-Credentials", "true")
        self.send_header("Access-Control-Allow-Headers", "Content-Type, Authorization")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")

    def _send_static_file(self, file_path: Path, head_only: bool = False):
        data = file_path.read_bytes()
        ext = file_path.suffix.lower()
        ctype = EXTRA_MIME_TYPES.get(ext) or mimetypes.guess_type(file_path.name)[0] or "application/octet-stream"
        accept_enc = self.headers.get("Accept-Encoding", "")
        use_gzip = ext in (".html", ".js", ".css", ".svg", ".json") and len(data) > 1024 and "gzip" in accept_enc
        body = gzip.compress(data, compresslevel=5) if use_gzip else data
        self.send_response(200)
        self.send_header("Content-Type", ctype)
        if use_gzip:
            self.send_header("Content-Encoding", "gzip")
        self.send_header("Content-Length", str(len(body)))
        if ext in (".jpg", ".jpeg", ".png", ".webp", ".wav", ".woff2"):
            self.send_header("Cache-Control", "public, max-age=3600")
        else:
            self.send_header("Cache-Control", "no-store")
        self._send_cors_headers()
        self.send_header("Connection", "close")
        self.end_headers()
        if not head_only:
            self._safe_write(body)
        self.close_connection = True

    def _serve_frontend(self, path: str, head_only: bool = False):
        if not DIST_DIR.exists():
            return self._send_json(
                {"error": "Frontend build missing. Run 'npm.cmd run build' inside app/ first."},
                503,
            )
        rel = unquote(path).lstrip("/")
        if not rel or rel == "/":
            target = DIST_DIR / "index.html"
        else:
            candidate = (DIST_DIR / rel).resolve()
            # Prevent path traversal outside DIST_DIR
            try:
                candidate.relative_to(DIST_DIR)
            except ValueError:
                return self._send_json({"error": "Forbidden path."}, 403)
            target = candidate if candidate.is_file() else (DIST_DIR / "index.html")
        if not target.is_file():
            return self._send_json({"error": "index.html not found in app/dist."}, 404)
        return self._send_static_file(target, head_only=head_only)

    def _send_json(self, payload: dict, status: int = 200):
        raw = json.dumps(payload).encode("utf-8")
        accept_enc = self.headers.get("Accept-Encoding", "")
        use_gzip = len(raw) > 1024 and "gzip" in accept_enc
        body = gzip.compress(raw, compresslevel=5) if use_gzip else raw
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        if use_gzip:
            self.send_header("Content-Encoding", "gzip")
        t0 = getattr(self, "_req_t0", None)
        if t0 is not None:
            dur_ms = (time.perf_counter() - t0) * 1000.0
            self.send_header("Server-Timing", f"py;dur={dur_ms:.1f}")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self._send_cors_headers()
        self.send_header("Connection", "close")
        self.end_headers()
        self._safe_write(body)
        self.close_connection = True

    def _send_pdf(self, pdf_bytes: bytes, filename: str, inline: bool = True):
        disp = "inline" if inline else "attachment"
        self.send_response(200)
        self.send_header("Content-Type", "application/pdf")
        self.send_header("Content-Disposition", f'{disp}; filename="{filename}"')
        self.send_header("Content-Length", str(len(pdf_bytes)))
        self.send_header("Cache-Control", "no-store")
        self._send_cors_headers()
        self.send_header("Connection", "close")
        self.end_headers()
        self._safe_write(pdf_bytes)
        self.close_connection = True

    def _read_json(self) -> dict:
        length = int(self.headers.get("Content-Length", "0") or 0)
        if length <= 0:
            return {}
        raw = self.rfile.read(length).decode("utf-8")
        return json.loads(raw) if raw.strip() else {}

    def _get_token(self, query_params: dict | None = None) -> str:
        auth = self.headers.get("Authorization", "")
        if auth.lower().startswith("bearer "):
            return auth[7:].strip()
        if query_params and "token" in query_params:
            return query_params["token"][0]
        return ""

    def _require_auth(self, query_params: dict | None = None) -> dict | None:
        token = self._get_token(query_params)
        user = db.get_session_user(token)
        if not user:
            self._send_json({"error": "Authentication required. Please log in."}, 401)
            return None
        return user

    def do_OPTIONS(self):
        self.send_response(204)
        self._send_cors_headers()
        self.send_header("Content-Length", "0")
        self.send_header("Connection", "close")
        self.end_headers()
        self.close_connection = True

    def do_HEAD(self):
        parsed = urlparse(self.path)
        path = parsed.path.rstrip("/") or "/"
        if path.startswith("/api/"):
            self.send_response(200)
            self._send_cors_headers()
            self.send_header("Content-Length", "0")
            self.send_header("Connection", "close")
            self.end_headers()
            self.close_connection = True
            return
        self._serve_frontend(path, head_only=True)

    def do_GET(self):
        self._req_t0 = time.perf_counter()
        parsed = urlparse(self.path)
        path = parsed.path.rstrip("/") or "/"
        qs = parse_qs(parsed.query)

        try:
            if path == "/api/health":
                st = sb.get_status()
                return self._send_json({
                    "ok": True,
                    "engine": "Python " + sys.version.split()[0],
                    "pendingWrites": db.pending_write_count(),
                    **st,
                })

            if path == "/api/meta":
                return self._send_json({
                    "royalRanks": ROYAL_RANKS,
                    "xpRewards": XP_REWARDS,
                    "achievements": public_achievements(),
                    "curriculum": public_curriculum_summary(None),
                    "challenges": public_challenges(),
                    "storage": sb.get_status(),
                })

            if path == "/api/auth/me":
                user = self._require_auth(qs)
                if not user:
                    return
                return self._send_json({
                    **user,
                    "curriculum": public_curriculum_summary(user["profile"]),
                    "leaderboard": db.get_leaderboard(user["username"]),
                })

            if path == "/api/curriculum":
                token = self._get_token(qs)
                user = db.get_session_user(token) if token else None
                return self._send_json(public_curriculum_summary(user["profile"] if user else None))

            if path == "/api/leaderboard":
                user = self._require_auth(qs)
                if not user:
                    return
                return self._send_json({"leaderboard": db.get_leaderboard(user["username"])})

            if path == "/api/history":
                user = self._require_auth(qs)
                if not user:
                    return
                limit = int(qs.get("limit", ["40"])[0] or 40)
                return self._send_json(db.get_user_history(user["username"], limit=limit))

            if path == "/api/challenges":
                return self._send_json({"challenges": public_challenges()})

            if path.startswith("/api/pdf/"):
                user = self._require_auth(qs)
                if not user:
                    return
                parts = path.split("/")  # ['', 'api', 'pdf', kingdomId, milestoneId]
                if len(parts) < 5:
                    return self._send_json({"error": "Invalid PDF path."}, 400)
                kingdom_id, milestone_id = unquote(parts[3]), unquote(parts[4])
                k, ms = get_milestone(kingdom_id, milestone_id)
                if not k or not ms:
                    return self._send_json({"error": "Milestone not found."}, 404)
                if ms["id"] not in set(user["profile"].get("unlockedRewards", [])):
                    return self._send_json({"error": "Reward PDF is strictly locked until you score 10/10."}, 403)

                inline = qs.get("mode", ["preview"])[0] != "download"
                char = user["profile"].get("character") or {}
                pname = char.get("name") or user["displayUsername"]
                rank_title = user["progress"]["rank"]["title"]
                exam_rec = user["profile"].get("examHistory", {}).get(ms["id"], {})
                date_str = (exam_rec.get("lastAttemptAt") or "")[:10] or datetime.now().strftime("%Y-%m-%d")

                pdf_bytes = generate_milestone_pdf_bytes(k, ms, pname, rank_title, date_str)
                safe_name = k["name"].replace(" ", "_")
                filename = f"Python_Quest_{safe_name}_Levels_{ms['startLevel']}-{ms['endLevel']}_Tome.pdf"
                return self._send_pdf(pdf_bytes, filename, inline=inline)

            if not path.startswith("/api/"):
                return self._serve_frontend(path, head_only=False)

            return self._send_json({"error": f"Unknown endpoint: {path}"}, 404)
        except Exception as exc:
            return self._send_json({"error": str(exc)}, 500)

    def do_POST(self):
        self._req_t0 = time.perf_counter()
        parsed = urlparse(self.path)
        path = parsed.path.rstrip("/") or "/"
        qs = parse_qs(parsed.query)

        try:
            body = self._read_json()

            # --- AUTH ---
            if path == "/api/auth/register":
                res = db.register_user(
                    username=body.get("username", ""),
                    password=body.get("password", ""),
                    recovery_hint=body.get("recoveryHint", ""),
                    remember_me=bool(body.get("rememberMe", True)),
                )
                return self._send_json({
                    **res,
                    "curriculum": public_curriculum_summary(res["profile"]),
                    "leaderboard": db.get_leaderboard(res["username"]),
                }, 201)

            if path == "/api/auth/login":
                res = db.login_user(
                    username=body.get("username", ""),
                    password=body.get("password", ""),
                    remember_me=bool(body.get("rememberMe", True)),
                )
                return self._send_json({
                    **res,
                    "curriculum": public_curriculum_summary(res["profile"]),
                    "leaderboard": db.get_leaderboard(res["username"]),
                })

            if path == "/api/auth/logout":
                db.delete_session(self._get_token(qs))
                return self._send_json({"ok": True})

            if path == "/api/auth/hint":
                hint = db.get_recovery_hint(body.get("username", ""))
                return self._send_json({"hint": hint})

            if path == "/api/auth/reset":
                db.reset_password(body.get("username", ""), body.get("newPassword", ""))
                return self._send_json({"ok": True})

            # --- PROTECTED GAME ROUTES ---
            user = self._require_auth(qs)
            if not user:
                return
            profile = user["profile"]

            if path == "/api/character":
                char = body.get("character") or {}
                name = str(char.get("name", "")).strip()
                if len(name) < 2:
                    raise ValueError("Character name must be at least 2 characters.")
                char["name"] = name[:24]
                profile["character"] = char
                profile["introSeen"] = True
                saved = db.save_profile_and_evaluate(user["username"], profile, xp_delta=0)
                db.record_activity(user["username"], "character_saved", metadata={"characterName": char["name"]})
                return self._send_json({
                    **saved,
                    "unlockState": public_unlock_state(saved["profile"]),
                    "leaderboard": db.get_leaderboard(user["username"]),
                })

            if path == "/api/scroll/read":
                kid = body.get("kingdomId", "")
                lvl_n = int(body.get("levelNumber", 0))
                key = get_level_key(kid, lvl_n)
                read_set = set(profile.get("scrollsRead", []))
                read_set.add(key)
                profile["scrollsRead"] = sorted(read_set)
                saved = db.save_profile_and_evaluate(user["username"], profile, xp_delta=0)
                db.record_activity(user["username"], "scroll_read", kingdom_id=kid, level_number=lvl_n)
                return self._send_json(saved)

            if path == "/api/quiz/start":
                quiz = build_level_quiz(body.get("kingdomId", ""), int(body.get("levelNumber", 0)), profile)
                return self._send_json(quiz)

            if path == "/api/quiz/answer":
                kid = body.get("kingdomId", "")
                lvl_n = int(body.get("levelNumber", 0))
                qid = body.get("questionId", "")
                result = check_level_answer(
                    profile,
                    kid,
                    lvl_n,
                    qid,
                    body.get("selectedText", ""),
                )
                saved = db.save_profile_and_evaluate(user["username"], profile, xp_delta=result["xpAwarded"])
                db.record_activity(
                    user["username"],
                    "quiz_answer",
                    kingdom_id=kid,
                    level_number=lvl_n,
                    question_id=qid,
                    is_correct=bool(result.get("isCorrect")),
                    xp_delta=int(result.get("xpAwarded", 0)),
                )
                return self._send_json({
                    "result": result,
                    **saved,
                    "leaderboard": db.get_leaderboard(user["username"]),
                })

            if path == "/api/level/complete":
                kid = body.get("kingdomId", "")
                lvl_n = int(body.get("levelNumber", 0))
                result = complete_level(profile, kid, lvl_n)
                saved = db.save_profile_and_evaluate(user["username"], profile, xp_delta=result["xpAwarded"])
                db.record_activity(
                    user["username"],
                    "level_complete",
                    kingdom_id=kid,
                    level_number=lvl_n,
                    xp_delta=int(result.get("xpAwarded", 0)),
                )
                return self._send_json({
                    "result": result,
                    **saved,
                    "unlockState": public_unlock_state(saved["profile"]),
                    "leaderboard": db.get_leaderboard(user["username"]),
                })

            if path == "/api/exam/start":
                exam = build_milestone_exam(body.get("kingdomId", ""), body.get("milestoneId", ""), profile)
                return self._send_json(exam)

            if path == "/api/exam/submit":
                kid = body.get("kingdomId", "")
                mid = body.get("milestoneId", "")
                result = grade_milestone_exam(profile, kid, mid, body.get("answers", {}))
                saved = db.save_profile_and_evaluate(user["username"], profile, xp_delta=result["xpAwarded"])
                exam_rec = saved["profile"].get("examHistory", {}).get(mid, {})
                db.record_exam_attempt(
                    user["username"],
                    kid,
                    mid,
                    score=int(result.get("score", 0)),
                    total=int(result.get("total", 10)),
                    passed=bool(result.get("passed")),
                    xp_awarded=int(result.get("xpAwarded", 0)),
                    attempt_number=int(exam_rec.get("attempts", 1)),
                )
                db.record_activity(
                    user["username"],
                    "exam_submit",
                    kingdom_id=kid,
                    milestone_id=mid,
                    is_correct=bool(result.get("passed")),
                    xp_delta=int(result.get("xpAwarded", 0)),
                    score=int(result.get("score", 0)),
                    total=int(result.get("total", 10)),
                )
                return self._send_json({
                    "result": result,
                    **saved,
                    "unlockState": public_unlock_state(saved["profile"]),
                    "leaderboard": db.get_leaderboard(user["username"]),
                })

            if path == "/api/arena/run":
                res = run_python_code(body.get("code", ""), body.get("stdinLines", []))
                db.record_activity(
                    user["username"],
                    "arena_run",
                    is_correct=bool(res.get("ok")),
                    metadata={"durationMs": res.get("durationMs")},
                )
                return self._send_json(res)

            if path == "/api/arena/submit":
                cid = body.get("challengeId", "")
                res = verify_python_challenge(profile, cid, body.get("code", ""))
                saved = db.save_profile_and_evaluate(user["username"], profile, xp_delta=res["xpAwarded"])
                db.record_activity(
                    user["username"],
                    "arena_submit",
                    challenge_id=cid,
                    is_correct=bool(res.get("passed")),
                    xp_delta=int(res.get("xpAwarded", 0)),
                )
                return self._send_json({
                    "result": res,
                    **saved,
                    "leaderboard": db.get_leaderboard(user["username"]),
                })

            if not path.startswith("/api/"):
                return self._serve_frontend(path, head_only=False)

            return self._send_json({"error": f"Unknown endpoint: {path}"}, 404)
        except PermissionError as exc:
            return self._send_json({"error": str(exc)}, 403)
        except ValueError as exc:
            return self._send_json({"error": str(exc)}, 400)
        except Exception as exc:
            return self._send_json({"error": str(exc)}, 500)


def main():
    db.init_db()
    st = sb.get_status()
    server = ThreadingHTTPServer((HOST, PORT), PythonQuestHandler)
    print(f"Python Quest API running on http://{HOST}:{PORT} (Python {sys.version.split()[0]})")
    print(f"Storage mode: {st['mode']} — {st['storage']}")
    if st["projectUrl"]:
        print(f"Supabase URL: {st['projectUrl']}")
    print("SQLite fallback DB:", db.DB_PATH)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nShutting down Python Quest API...")
        server.server_close()


if __name__ == "__main__":
    main()
