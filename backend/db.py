"""
Python Quest — High-Speed Dual-Mode Persistence Layer
(Supabase Postgres primary with write-through memory cache + ordered background writer,
and SQLite3 local fallback).

- Player Level & Royal Title tags are derived STRICTLY from solved quest levels
  (completedLevels count), NOT from total XP.
- Login/register/reset verify synchronously against Supabase Postgres for strict security.
- Gameplay writes (quiz answers, scroll reads, level completes, exams, arena runs,
  activity logs, and leaderboard updates) execute Python logic immediately (<5 ms),
  update the write-through cache + live leaderboard instantly, and persist durably
  in strict FIFO order via a background Supabase writer thread (zero UI lag!).
"""

import atexit
import copy
import hashlib
import hmac
import json
import queue
import re
import secrets
import sqlite3
import threading
import time
from contextlib import contextmanager
from datetime import datetime, timezone
from pathlib import Path

from backend import supabase_client as sb
from backend.logic.achievements import evaluate_achievements
from backend.logic.curriculum import load_kingdoms
from backend.logic.progression import get_earned_titles, get_player_progress, get_rank_for_level

DB_PATH = Path(__file__).resolve().parent / "python_quest.db"

_LOCK = threading.RLock()
_SESSION_CACHE: dict[str, dict] = {}
_USER_CACHE: dict[str, dict] = {}
_LB_CACHE: dict = {"rows": [], "fetched_at": 0.0}
_LB_TTL_SEC = 20.0

_WRITE_QUEUE: queue.Queue = queue.Queue()
_WRITER_THREAD: threading.Thread | None = None
_STOP_EVENT = threading.Event()


def _now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def _eq(value: str) -> str:
    return f"eq.{value}"


def _progress_for_profile(profile: dict) -> dict:
    xp = int(profile.get("xp", 0) or 0)
    solved = len(profile.get("completedLevels", []) or [])
    return get_player_progress(xp, solved)


def _ensure_writer_started() -> None:
    global _WRITER_THREAD
    if _WRITER_THREAD is not None and _WRITER_THREAD.is_alive():
        return
    with _LOCK:
        if _WRITER_THREAD is not None and _WRITER_THREAD.is_alive():
            return
        t = threading.Thread(target=_supabase_writer_loop, name="pq-supabase-writer", daemon=True)
        t.start()
        _WRITER_THREAD = t


def _supabase_writer_loop() -> None:
    while not _STOP_EVENT.is_set() or not _WRITE_QUEUE.empty():
        try:
            label, fn = _WRITE_QUEUE.get(timeout=0.5)
        except queue.Empty:
            continue
        try:
            for attempt in range(3):
                try:
                    fn()
                    break
                except Exception as exc:
                    if attempt == 2:
                        print(f"[SUPABASE-BG] Failed ({label}) after 3 attempts: {exc}", flush=True)
                    else:
                        time.sleep(0.35 * (attempt + 1))
        finally:
            _WRITE_QUEUE.task_done()


def _enqueue_write(label: str, fn) -> None:
    _ensure_writer_started()
    _WRITE_QUEUE.put((label, fn))


def pending_write_count() -> int:
    return _WRITE_QUEUE.qsize()


def flush_pending_writes(timeout: float = 8.0) -> None:
    deadline = time.time() + timeout
    while not _WRITE_QUEUE.empty() and time.time() < deadline:
        time.sleep(0.05)


atexit.register(flush_pending_writes)


def _cache_user(username: str, display_username: str, profile: dict) -> None:
    with _LOCK:
        _USER_CACHE[username] = {
            "username": username,
            "displayUsername": display_username,
            "profile": copy.deepcopy(profile),
        }


def _cache_session(token_hash: str, username: str, display_username: str, expires_at: int) -> None:
    with _LOCK:
        _SESSION_CACHE[token_hash] = {
            "username": username,
            "displayUsername": display_username,
            "expires_at": int(expires_at),
        }


def _update_lb_cache_row(row: dict) -> None:
    with _LOCK:
        rows = list(_LB_CACHE.get("rows") or [])
        updated = False
        for i, existing in enumerate(rows):
            if existing.get("username") == row["username"]:
                rows[i] = dict(row)
                updated = True
                break
        if not updated:
            rows.append(dict(row))
        rows.sort(key=lambda r: int(r.get("xp", 0)), reverse=True)
        _LB_CACHE["rows"] = rows


@contextmanager
def db_session():
    conn = sqlite3.connect(DB_PATH, timeout=10.0, check_same_thread=False)
    conn.row_factory = sqlite3.Row
    try:
        yield conn
        conn.commit()
    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()


def init_db() -> None:
    """Initialize local SQLite schema (safe fallback) and warm Supabase leaderboard cache."""
    with db_session() as conn:
        conn.execute("PRAGMA journal_mode=WAL")
        conn.execute("""
            CREATE TABLE IF NOT EXISTS users (
                username TEXT PRIMARY KEY,
                display_username TEXT NOT NULL,
                salt TEXT NOT NULL,
                password_hash TEXT NOT NULL,
                recovery_hint TEXT DEFAULT '',
                profile_json TEXT NOT NULL,
                created_at TEXT NOT NULL
            )
        """)
        conn.execute("""
            CREATE TABLE IF NOT EXISTS sessions (
                token_hash TEXT PRIMARY KEY,
                username TEXT NOT NULL,
                expires_at INTEGER NOT NULL,
                FOREIGN KEY (username) REFERENCES users(username) ON DELETE CASCADE
            )
        """)
        conn.execute("""
            CREATE TABLE IF NOT EXISTS activity_logs (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                username TEXT NOT NULL,
                event_type TEXT NOT NULL,
                kingdom_id TEXT,
                level_number INTEGER,
                milestone_id TEXT,
                question_id TEXT,
                challenge_id TEXT,
                is_correct INTEGER,
                xp_delta INTEGER NOT NULL DEFAULT 0,
                score INTEGER,
                total INTEGER,
                metadata_json TEXT NOT NULL DEFAULT '{}',
                created_at TEXT NOT NULL
            )
        """)
        conn.execute("""
            CREATE TABLE IF NOT EXISTS exam_attempts (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                username TEXT NOT NULL,
                kingdom_id TEXT NOT NULL,
                milestone_id TEXT NOT NULL,
                score INTEGER NOT NULL,
                total INTEGER NOT NULL,
                passed INTEGER NOT NULL,
                xp_awarded INTEGER NOT NULL DEFAULT 0,
                attempt_number INTEGER NOT NULL,
                created_at TEXT NOT NULL
            )
        """)
    if sb.is_write_configured():
        _ensure_writer_started()
        # Warm leaderboard cache in background so startup is instant
        _enqueue_write("warm_leaderboard", lambda: _refresh_lb_cache_now())


def _hash_password(password: str, salt_hex: str) -> str:
    salt = bytes.fromhex(salt_hex)
    dk = hashlib.scrypt(password.encode("utf-8"), salt=salt, n=2**14, r=8, p=1, dklen=32)
    return dk.hex()


def _hash_token(token: str) -> str:
    return hashlib.sha256(token.encode("utf-8")).hexdigest()


def create_empty_profile(username: str) -> dict:
    return {
        "username": username,
        "createdAt": _now_iso(),
        "character": None,
        "introSeen": False,
        "xp": 0,
        "highestLevel": 0,
        "earnedTitles": ["Villager"],
        "completedLevels": [],
        "scrollsRead": [],
        "answeredQuestions": [],
        "examHistory": {},
        "unlockedRewards": [],
        "completedChallenges": [],
        "achievements": [],
        "weeklyXpLog": [0, 0, 0, 0, 0, 0, 0],
        "streakDays": 1,
        "lastActiveDate": datetime.now(timezone.utc).strftime("%Y-%m-%d"),
    }


def _leaderboard_row(username: str, display_username: str, profile: dict, progress: dict | None = None) -> dict:
    char = profile.get("character") or {}
    xp = int(profile.get("xp", 0))
    solved = len(profile.get("completedLevels", []) or [])
    prog = progress or get_player_progress(xp, solved)
    return {
        "username": username,
        "display_username": display_username,
        "character_name": char.get("name") or display_username,
        "xp": xp,
        "player_level": int(prog["level"]),
        "current_title": prog["rank"]["title"],
        "completed_levels_count": solved,
        "unlocked_rewards_count": len(profile.get("unlockedRewards", []) or []),
        "achievements_count": len(profile.get("achievements", []) or []),
        "streak_days": max(1, int(profile.get("streakDays", 1))),
    }


def _refresh_lb_cache_now() -> list:
    rows = sb.select(
        "pq_leaderboard",
        params={
            "select": "username,display_username,character_name,xp,player_level,current_title,completed_levels_count,unlocked_rewards_count",
            "order": "xp.desc,updated_at.asc",
            "limit": "25",
        },
        use_secret=False,
        timeout=5.0,
    )
    with _LOCK:
        _LB_CACHE["rows"] = rows
        _LB_CACHE["fetched_at"] = time.time()
    return rows


def record_activity(
    username: str,
    event_type: str,
    *,
    kingdom_id: str | None = None,
    level_number: int | None = None,
    milestone_id: str | None = None,
    question_id: str | None = None,
    challenge_id: str | None = None,
    is_correct: bool | None = None,
    xp_delta: int = 0,
    score: int | None = None,
    total: int | None = None,
    metadata: dict | None = None,
) -> None:
    if not username:
        return
    meta = dict(metadata or {})
    now = _now_iso()

    if sb.is_write_configured():
        payload = {
            "username": username,
            "event_type": event_type,
            "kingdom_id": kingdom_id,
            "level_number": level_number,
            "milestone_id": milestone_id,
            "question_id": question_id,
            "challenge_id": challenge_id,
            "is_correct": is_correct,
            "xp_delta": int(xp_delta or 0),
            "score": score,
            "total": total,
            "metadata": meta,
            "created_at": now,
        }
        _enqueue_write(f"activity:{event_type}:{username}", lambda p=payload: sb.insert("pq_activity_logs", p, use_secret=True))
        return

    with db_session() as conn:
        conn.execute(
            """INSERT INTO activity_logs (
                   username, event_type, kingdom_id, level_number, milestone_id,
                   question_id, challenge_id, is_correct, xp_delta, score, total,
                   metadata_json, created_at
               ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)""",
            (
                username, event_type, kingdom_id, level_number, milestone_id,
                question_id, challenge_id,
                None if is_correct is None else (1 if is_correct else 0),
                int(xp_delta or 0), score, total, json.dumps(meta), now,
            ),
        )


def record_exam_attempt(
    username: str,
    kingdom_id: str,
    milestone_id: str,
    score: int,
    total: int,
    passed: bool,
    xp_awarded: int,
    attempt_number: int,
) -> None:
    now = _now_iso()
    if sb.is_write_configured():
        payload = {
            "username": username,
            "kingdom_id": kingdom_id,
            "milestone_id": milestone_id,
            "score": int(score),
            "total": int(total),
            "passed": bool(passed),
            "xp_awarded": int(xp_awarded),
            "attempt_number": max(1, int(attempt_number)),
            "created_at": now,
        }
        _enqueue_write(f"exam:{username}:{milestone_id}", lambda p=payload: sb.insert("pq_exam_attempts", p, use_secret=True))
        return

    with db_session() as conn:
        conn.execute(
            """INSERT INTO exam_attempts (
                   username, kingdom_id, milestone_id, score, total, passed,
                   xp_awarded, attempt_number, created_at
               ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)""",
            (username, kingdom_id, milestone_id, int(score), int(total), 1 if passed else 0, int(xp_awarded), max(1, int(attempt_number)), now),
        )


def get_user_history(username: str, limit: int = 40) -> dict:
    lim = max(1, min(100, int(limit or 40)))
    if sb.is_write_configured():
        # Ensure pending background writes for this user are flushed before reading history
        flush_pending_writes(timeout=4.0)
        activities = sb.select(
            "pq_activity_logs",
            params={
                "username": _eq(username),
                "select": "id,event_type,kingdom_id,level_number,milestone_id,question_id,challenge_id,is_correct,xp_delta,score,total,metadata,created_at",
                "order": "created_at.desc",
                "limit": str(lim),
            },
            use_secret=True,
        )
        exams = sb.select(
            "pq_exam_attempts",
            params={
                "username": _eq(username),
                "select": "id,kingdom_id,milestone_id,score,total,passed,xp_awarded,attempt_number,created_at",
                "order": "created_at.desc",
                "limit": "30",
            },
            use_secret=True,
        )
        return {"storage": "supabase", "activities": activities, "examAttempts": exams}

    with db_session() as conn:
        act_rows = conn.execute(
            """SELECT id, event_type, kingdom_id, level_number, milestone_id,
                      question_id, challenge_id, is_correct, xp_delta, score, total,
                      metadata_json, created_at
               FROM activity_logs WHERE username = ? ORDER BY id DESC LIMIT ?""",
            (username, lim),
        ).fetchall()
        exam_rows = conn.execute(
            """SELECT id, kingdom_id, milestone_id, score, total, passed,
                      xp_awarded, attempt_number, created_at
               FROM exam_attempts WHERE username = ? ORDER BY id DESC LIMIT 30""",
            (username,),
        ).fetchall()
    return {
        "storage": "sqlite",
        "activities": [
            {
                "id": r["id"],
                "event_type": r["event_type"],
                "kingdom_id": r["kingdom_id"],
                "level_number": r["level_number"],
                "milestone_id": r["milestone_id"],
                "question_id": r["question_id"],
                "challenge_id": r["challenge_id"],
                "is_correct": None if r["is_correct"] is None else bool(r["is_correct"]),
                "xp_delta": r["xp_delta"],
                "score": r["score"],
                "total": r["total"],
                "metadata": json.loads(r["metadata_json"] or "{}"),
                "created_at": r["created_at"],
            }
            for r in act_rows
        ],
        "examAttempts": [
            {
                "id": r["id"],
                "kingdom_id": r["kingdom_id"],
                "milestone_id": r["milestone_id"],
                "score": r["score"],
                "total": r["total"],
                "passed": bool(r["passed"]),
                "xp_awarded": r["xp_awarded"],
                "attempt_number": r["attempt_number"],
                "created_at": r["created_at"],
            }
            for r in exam_rows
        ],
    }


def _create_session_token(username: str, display_username: str, remember_me: bool = True) -> str:
    token = secrets.token_urlsafe(32)
    ttl = 60 * 60 * 24 * 30 if remember_me else 60 * 60 * 12
    expires = int(time.time()) + ttl
    token_hash = _hash_token(token)

    _cache_session(token_hash, username, display_username, expires)

    if sb.is_write_configured():
        sess_payload = {
            "token_hash": token_hash,
            "username": username,
            "remember_me": bool(remember_me),
            "expires_at": expires,
        }
        sb.insert("pq_sessions", sess_payload, use_secret=True)
        return token

    with db_session() as conn:
        conn.execute(
            "INSERT INTO sessions (token_hash, username, expires_at) VALUES (?, ?, ?)",
            (token_hash, username, expires),
        )
    return token


def register_user(username: str, password: str, recovery_hint: str = "", remember_me: bool = True) -> dict:
    raw_name = (username or "").strip()
    clean = raw_name.lower()
    if len(clean) < 3:
        raise ValueError("Username must be at least 3 characters long.")
    if not re.match(r"^[a-z0-9_.-]+$", clean):
        raise ValueError("Username may only contain letters, numbers, _, ., or -.")
    if not password or len(password) < 6:
        raise ValueError("Password must be at least 6 characters long.")

    salt = secrets.token_hex(16)
    pw_hash = _hash_password(password, salt)
    profile = create_empty_profile(clean)
    progress = _progress_for_profile(profile)
    now = _now_iso()

    if sb.is_write_configured():
        try:
            sb.insert(
                "pq_users",
                {
                    "username": clean,
                    "display_username": raw_name,
                    "salt": salt,
                    "password_hash": pw_hash,
                    "recovery_hint": (recovery_hint or "").strip(),
                    "character_name": None,
                    "xp": 0,
                    "player_level": progress["level"],
                    "current_title": progress["rank"]["title"],
                    "completed_levels_count": 0,
                    "unlocked_rewards_count": 0,
                    "profile_json": profile,
                    "created_at": now,
                    "last_login_at": now,
                },
                use_secret=True,
            )
        except RuntimeError as exc:
            msg = str(exc)
            if "HTTP 409" in msg or "23505" in msg:
                raise ValueError("An adventurer with that username already exists.") from exc
            raise
        token = _create_session_token(clean, raw_name, remember_me)
        _cache_user(clean, raw_name, profile)
        lb_row = _leaderboard_row(clean, raw_name, profile, progress)
        _update_lb_cache_row(lb_row)
        _enqueue_write(f"lb:{clean}", lambda r=lb_row: sb.upsert("pq_leaderboard", r, on_conflict="username", use_secret=True))
        record_activity(clean, "register", metadata={"rememberMe": bool(remember_me)})
        return {
            "token": token,
            "username": clean,
            "displayUsername": raw_name,
            "profile": profile,
            "progress": progress,
        }

    with db_session() as conn:
        exists = conn.execute("SELECT 1 FROM users WHERE username = ?", (clean,)).fetchone()
        if exists:
            raise ValueError("An adventurer with that username already exists.")
        conn.execute(
            """INSERT INTO users (username, display_username, salt, password_hash, recovery_hint, profile_json, created_at)
               VALUES (?, ?, ?, ?, ?, ?, ?)""",
            (clean, raw_name, salt, pw_hash, (recovery_hint or "").strip(), json.dumps(profile), profile["createdAt"]),
        )
    token = _create_session_token(clean, raw_name, remember_me)
    _cache_user(clean, raw_name, profile)
    record_activity(clean, "register", metadata={"rememberMe": bool(remember_me)})
    return {
        "token": token,
        "username": clean,
        "displayUsername": raw_name,
        "profile": profile,
        "progress": progress,
    }


def login_user(username: str, password: str, remember_me: bool = True) -> dict:
    clean = (username or "").strip().lower()

    if sb.is_write_configured():
        rows = sb.select(
            "pq_users",
            params={
                "username": _eq(clean),
                "select": "username,display_username,salt,password_hash,profile_json",
                "limit": "1",
            },
            use_secret=True,
        )
        if not rows:
            raise ValueError("Account not found. Create a new account to begin your quest.")
        row = rows[0]
        attempt_hash = _hash_password(password or "", row["salt"])
        if not hmac.compare_digest(attempt_hash, row["password_hash"]):
            raise ValueError("Incorrect password. Please try again or use Forgot Password.")
        token = _create_session_token(clean, row["display_username"], remember_me)
        profile = row["profile_json"] if isinstance(row["profile_json"], dict) else json.loads(row["profile_json"])
        progress = _progress_for_profile(profile)
        _cache_user(clean, row["display_username"], profile)
        lb_row = _leaderboard_row(clean, row["display_username"], profile, progress)
        _update_lb_cache_row(lb_row)
        now = _now_iso()
        _enqueue_write(f"login_meta:{clean}", lambda u=clean, n=now: sb.update("pq_users", {"username": _eq(u)}, {"last_login_at": n}, use_secret=True))
        _enqueue_write(f"lb:{clean}", lambda r=lb_row: sb.upsert("pq_leaderboard", r, on_conflict="username", use_secret=True))
        record_activity(clean, "login", metadata={"rememberMe": bool(remember_me)})
        return {
            "token": token,
            "username": row["username"],
            "displayUsername": row["display_username"],
            "profile": profile,
            "progress": progress,
        }

    with db_session() as conn:
        row = conn.execute("SELECT * FROM users WHERE username = ?", (clean,)).fetchone()
        if not row:
            raise ValueError("Account not found. Create a new account to begin your quest.")
        attempt_hash = _hash_password(password or "", row["salt"])
        if not hmac.compare_digest(attempt_hash, row["password_hash"]):
            raise ValueError("Incorrect password. Please try again or use Forgot Password.")
        profile = json.loads(row["profile_json"])

    token = _create_session_token(clean, row["display_username"], remember_me)
    _cache_user(clean, row["display_username"], profile)
    record_activity(clean, "login", metadata={"rememberMe": bool(remember_me)})
    return {
        "token": token,
        "username": row["username"],
        "displayUsername": row["display_username"],
        "profile": profile,
        "progress": _progress_for_profile(profile),
    }


def get_session_user(token: str) -> dict | None:
    if not token:
        return None
    now = int(time.time())
    token_hash = _hash_token(token)

    # Fast path: serve from in-memory session & user cache (<0.2 ms!)
    with _LOCK:
        cached_sess = _SESSION_CACHE.get(token_hash)
        if cached_sess:
            if cached_sess["expires_at"] < now:
                _SESSION_CACHE.pop(token_hash, None)
            else:
                cached_user = _USER_CACHE.get(cached_sess["username"])
                if cached_user:
                    prof = copy.deepcopy(cached_user["profile"])
                    return {
                        "username": cached_user["username"],
                        "displayUsername": cached_user["displayUsername"],
                        "profile": prof,
                        "progress": _progress_for_profile(prof),
                    }

    if sb.is_write_configured():
        sess_rows = sb.select(
            "pq_sessions",
            params={"token_hash": _eq(token_hash), "select": "username,expires_at", "limit": "1"},
            use_secret=True,
        )
        if not sess_rows:
            return None
        sess = sess_rows[0]
        if int(sess["expires_at"]) < now:
            _enqueue_write("expire_sess", lambda th=token_hash: sb.delete("pq_sessions", {"token_hash": _eq(th)}, use_secret=True))
            return None
        user_rows = sb.select(
            "pq_users",
            params={
                "username": _eq(sess["username"]),
                "select": "username,display_username,profile_json",
                "limit": "1",
            },
            use_secret=True,
        )
        if not user_rows:
            return None
        u = user_rows[0]
        profile = u["profile_json"] if isinstance(u["profile_json"], dict) else json.loads(u["profile_json"])
        _cache_session(token_hash, u["username"], u["display_username"], int(sess["expires_at"]))
        _cache_user(u["username"], u["display_username"], profile)
        return {
            "username": u["username"],
            "displayUsername": u["display_username"],
            "profile": copy.deepcopy(profile),
            "progress": _progress_for_profile(profile),
        }

    with db_session() as conn:
        row = conn.execute(
            """SELECT u.username, u.display_username, u.profile_json, s.expires_at
               FROM sessions s JOIN users u ON u.username = s.username
               WHERE s.token_hash = ?""",
            (token_hash,),
        ).fetchone()
        if not row:
            return None
        if row["expires_at"] < now:
            conn.execute("DELETE FROM sessions WHERE token_hash = ?", (token_hash,))
            return None
        profile = json.loads(row["profile_json"])

    _cache_session(token_hash, row["username"], row["display_username"], int(row["expires_at"]))
    _cache_user(row["username"], row["display_username"], profile)
    return {
        "username": row["username"],
        "displayUsername": row["display_username"],
        "profile": copy.deepcopy(profile),
        "progress": _progress_for_profile(profile),
    }


def delete_session(token: str) -> str | None:
    if not token:
        return None
    token_hash = _hash_token(token)
    username = None

    with _LOCK:
        cached = _SESSION_CACHE.pop(token_hash, None)
        if cached:
            username = cached["username"]

    if sb.is_write_configured():
        if not username:
            rows = sb.select(
                "pq_sessions",
                params={"token_hash": _eq(token_hash), "select": "username", "limit": "1"},
                use_secret=True,
            )
            if rows:
                username = rows[0]["username"]
        _enqueue_write("logout_del", lambda th=token_hash: sb.delete("pq_sessions", {"token_hash": _eq(th)}, use_secret=True))
        if username:
            record_activity(username, "logout")
        return username

    with db_session() as conn:
        row = conn.execute("SELECT username FROM sessions WHERE token_hash = ?", (token_hash,)).fetchone()
        if row:
            username = row["username"]
        conn.execute("DELETE FROM sessions WHERE token_hash = ?", (token_hash,))
    if username:
        record_activity(username, "logout")
    return username


def get_recovery_hint(username: str) -> str:
    clean = (username or "").strip().lower()
    if sb.is_write_configured():
        rows = sb.select(
            "pq_users",
            params={"username": _eq(clean), "select": "recovery_hint", "limit": "1"},
            use_secret=True,
        )
        if not rows:
            raise ValueError("No account found with that username.")
        return rows[0].get("recovery_hint") or "No recovery hint was saved for this account."

    with db_session() as conn:
        row = conn.execute("SELECT recovery_hint FROM users WHERE username = ?", (clean,)).fetchone()
        if not row:
            raise ValueError("No account found with that username.")
        return row["recovery_hint"] or "No recovery hint was saved for this account."


def reset_password(username: str, new_password: str) -> None:
    clean = (username or "").strip().lower()
    if not new_password or len(new_password) < 6:
        raise ValueError("New password must be at least 6 characters long.")
    salt = secrets.token_hex(16)
    pw_hash = _hash_password(new_password, salt)

    with _LOCK:
        stale_tokens = [th for th, s in _SESSION_CACHE.items() if s.get("username") == clean]
        for th in stale_tokens:
            _SESSION_CACHE.pop(th, None)

    if sb.is_write_configured():
        rows = sb.select(
            "pq_users",
            params={"username": _eq(clean), "select": "username", "limit": "1"},
            use_secret=True,
        )
        if not rows:
            raise ValueError("Account not found.")
        sb.update("pq_users", {"username": _eq(clean)}, {"salt": salt, "password_hash": pw_hash}, use_secret=True)
        sb.delete("pq_sessions", {"username": _eq(clean)}, use_secret=True)
        record_activity(clean, "password_reset")
        return

    with db_session() as conn:
        row = conn.execute("SELECT 1 FROM users WHERE username = ?", (clean,)).fetchone()
        if not row:
            raise ValueError("Account not found.")
        conn.execute("UPDATE users SET salt = ?, password_hash = ? WHERE username = ?", (salt, pw_hash, clean))
        conn.execute("DELETE FROM sessions WHERE username = ?", (clean,))
    record_activity(clean, "password_reset")


def save_profile_and_evaluate(username: str, profile: dict, xp_delta: int = 0) -> dict:
    """Evaluate weekly XP log, quest-level rank-up detection, and achievements in <2 ms;
    persist durably to Supabase Postgres via the ordered background writer."""
    with _LOCK:
        cached = _USER_CACHE.get(username)
        display_username = cached["displayUsername"] if cached else username
        old_profile = cached["profile"] if cached else profile

    old_solved = len(old_profile.get("completedLevels", []) or [])
    old_progress = get_player_progress(old_profile.get("xp", 0), old_solved)

    if xp_delta > 0:
        week = list(profile.get("weeklyXpLog", [0, 0, 0, 0, 0, 0, 0]))
        if len(week) != 7:
            week = [0, 0, 0, 0, 0, 0, 0]
        day_idx = datetime.now().weekday()
        week[day_idx] = int(week[day_idx]) + int(xp_delta)
        profile["weeklyXpLog"] = week

    new_solved = len(profile.get("completedLevels", []) or [])
    new_progress = get_player_progress(profile.get("xp", 0), new_solved)
    profile["highestLevel"] = max(int(profile.get("highestLevel", 0)), new_solved)
    profile["earnedTitles"] = get_earned_titles(profile["highestLevel"])

    # Level-up and Royal Rank-up are triggered STRICTLY by solved quest levels!
    rank_up = None
    leveled_up = new_solved > old_solved
    if leveled_up:
        old_rank = get_rank_for_level(old_solved)
        new_rank = get_rank_for_level(new_solved)
        if new_rank["minQuests"] > old_rank["minQuests"]:
            rank_up = new_rank

    all_ach, newly_ach = evaluate_achievements(profile, load_kingdoms())
    profile["achievements"] = all_ach

    # Update write-through cache & in-memory leaderboard immediately!
    _cache_user(username, display_username, profile)
    lb_row = _leaderboard_row(username, display_username, profile, new_progress)
    _update_lb_cache_row(lb_row)

    if sb.is_write_configured():
        char = profile.get("character") or {}
        user_patch = {
            "character_name": char.get("name"),
            "xp": int(profile.get("xp", 0)),
            "player_level": int(new_progress["level"]),
            "current_title": new_progress["rank"]["title"],
            "completed_levels_count": new_solved,
            "unlocked_rewards_count": len(profile.get("unlockedRewards", []) or []),
            "profile_json": copy.deepcopy(profile),
        }
        lb_snapshot = dict(lb_row)
        _enqueue_write(
            f"save_user:{username}",
            lambda u=username, p=user_patch: sb.update("pq_users", {"username": _eq(u)}, p, use_secret=True),
        )
        _enqueue_write(
            f"save_lb:{username}",
            lambda r=lb_snapshot: sb.upsert("pq_leaderboard", r, on_conflict="username", use_secret=True),
        )
    else:
        with db_session() as conn:
            conn.execute("UPDATE users SET profile_json = ? WHERE username = ?", (json.dumps(profile), username))

    return {
        "profile": copy.deepcopy(profile),
        "progress": new_progress,
        "leveledUp": leveled_up,
        "rankUp": rank_up,
        "newAchievements": newly_ach,
    }


def _format_lb_entries(rows: list, current_username: str, source: str = "supabase") -> list:
    return [
        {
            "username": r.get("display_username") or r.get("username", ""),
            "characterName": r.get("character_name") or r.get("display_username") or r.get("username", ""),
            "xp": int(r.get("xp", 0)),
            "level": int(r.get("player_level", 1)),
            "title": r.get("current_title", "Villager"),
            "completedLevels": int(r.get("completed_levels_count", 0)),
            "unlockedRewards": int(r.get("unlocked_rewards_count", 0)),
            "source": source,
            "isCurrent": r.get("username") == current_username,
        }
        for r in rows
    ]


def get_leaderboard(current_username: str) -> list:
    entries = []
    if sb.can_read_public_leaderboard():
        now = time.time()
        with _LOCK:
            cached_rows = list(_LB_CACHE.get("rows") or [])
            age = now - float(_LB_CACHE.get("fetched_at") or 0.0)
        if cached_rows and age < _LB_TTL_SEC:
            entries = _format_lb_entries(cached_rows, current_username, "supabase")
        elif cached_rows:
            # Serve cached leaderboard instantly (<0.2 ms) and refresh in background!
            entries = _format_lb_entries(cached_rows, current_username, "supabase")
            _enqueue_write("refresh_lb", _refresh_lb_cache_now)
        else:
            try:
                rows = _refresh_lb_cache_now()
                entries = _format_lb_entries(rows, current_username, "supabase")
            except Exception as exc:
                print(f"[SUPABASE] Warning: leaderboard fetch failed: {exc}", flush=True)

    if not sb.is_write_configured():
        by_key = {e["username"].lower(): e for e in entries}
        with db_session() as conn:
            rows = conn.execute("SELECT username, display_username, profile_json FROM users").fetchall()
        for r in rows:
            p = json.loads(r["profile_json"])
            char = p.get("character") or {}
            xp = int(p.get("xp", 0))
            solved = len(p.get("completedLevels", []) or [])
            prog = get_player_progress(xp, solved)
            key = r["display_username"].lower()
            local_entry = {
                "username": r["display_username"],
                "characterName": char.get("name") or r["display_username"],
                "xp": xp,
                "level": prog["level"],
                "title": prog["rank"]["title"],
                "completedLevels": solved,
                "unlockedRewards": len(p.get("unlockedRewards", []) or []),
                "source": "local",
                "isCurrent": r["username"] == current_username,
            }
            existing = by_key.get(key)
            if not existing or local_entry["xp"] >= existing["xp"]:
                by_key[key] = local_entry
        entries = list(by_key.values())

    if len(entries) < 4:
        rivals = [
            {"username": "aria_sage", "characterName": "Archmage Lyra", "xp": 4200, "level": 35, "title": "Commander", "isNpc": True, "isCurrent": False},
            {"username": "kael_blade", "characterName": "Sir Kaelen", "xp": 2450, "level": 22, "title": "Soldier", "isNpc": True, "isCurrent": False},
            {"username": "nyx_coder", "characterName": "Nyx of Tuples", "xp": 1180, "level": 12, "title": "Explorer", "isNpc": True, "isCurrent": False},
        ]
        existing_names = {e["characterName"] for e in entries}
        for rv in rivals:
            if rv["characterName"] not in existing_names:
                entries.append(rv)

    entries.sort(key=lambda x: x["xp"], reverse=True)
    return entries[:6]
