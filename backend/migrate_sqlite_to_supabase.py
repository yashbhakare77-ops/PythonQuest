"""
Python Quest — One-Shot Migration Script: SQLite -> Supabase Postgres.
Transfers all local user accounts (preserving scrypt hashes — never plaintext),
active sessions, and public leaderboard entries directly into Supabase.

Usage:
  1. Paste SUPABASE_SECRET_KEY into backend/.env
  2. Run: python backend/migrate_sqlite_to_supabase.py
"""

import json
import sqlite3
import sys
from pathlib import Path

ROOT_DIR = Path(__file__).resolve().parent.parent
if str(ROOT_DIR) not in sys.path:
    sys.path.insert(0, str(ROOT_DIR))

from backend import supabase_client as sb
from backend.logic.progression import get_player_progress

DB_PATH = Path(__file__).resolve().parent / "python_quest.db"


def migrate() -> None:
    if not sb.is_write_configured():
        print("ERROR: SUPABASE_SECRET_KEY is not set in backend/.env.")
        print("Get your secret key from:")
        print("  https://supabase.com/dashboard/project/bluklevaznpejskwbzkj/settings/api-keys")
        sys.exit(1)

    if not DB_PATH.exists():
        print(f"No SQLite database found at {DB_PATH}. Nothing to migrate.")
        return

    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    try:
        user_rows = conn.execute("SELECT * FROM users").fetchall()
        session_rows = conn.execute("SELECT * FROM sessions").fetchall()
    finally:
        conn.close()

    users_payload = []
    lb_payload = []
    for r in user_rows:
        profile = json.loads(r["profile_json"])
        char = profile.get("character") or {}
        xp = int(profile.get("xp", 0))
        prog = get_player_progress(xp)
        users_payload.append({
            "username": r["username"],
            "display_username": r["display_username"],
            "salt": r["salt"],
            "password_hash": r["password_hash"],
            "recovery_hint": r["recovery_hint"] or "",
            "character_name": char.get("name"),
            "xp": xp,
            "player_level": prog["level"],
            "current_title": prog["rank"]["title"],
            "completed_levels_count": len(profile.get("completedLevels", [])),
            "unlocked_rewards_count": len(profile.get("unlockedRewards", [])),
            "profile_json": profile,
            "created_at": r["created_at"],
        })
        lb_payload.append({
            "username": r["username"],
            "display_username": r["display_username"],
            "character_name": char.get("name") or r["display_username"],
            "xp": xp,
            "player_level": prog["level"],
            "current_title": prog["rank"]["title"],
            "completed_levels_count": len(profile.get("completedLevels", [])),
            "unlocked_rewards_count": len(profile.get("unlockedRewards", [])),
            "achievements_count": len(profile.get("achievements", [])),
            "streak_days": max(1, int(profile.get("streakDays", 1))),
        })

    if users_payload:
        sb.upsert("pq_users", users_payload, on_conflict="username", use_secret=True)
        print(f"Migrated {len(users_payload)} user accounts -> public.pq_users (scrypt hashes preserved).")

    if lb_payload:
        sb.upsert("pq_leaderboard", lb_payload, on_conflict="username", use_secret=True)
        print(f"Synced {len(lb_payload)} ranking rows -> public.pq_leaderboard.")

    valid_users = {u["username"] for u in users_payload}
    sessions_payload = [
        {
            "token_hash": s["token_hash"],
            "username": s["username"],
            "remember_me": True,
            "expires_at": int(s["expires_at"]),
        }
        for s in session_rows
        if s["username"] in valid_users
    ]
    if sessions_payload:
        sb.upsert("pq_sessions", sessions_payload, on_conflict="token_hash", use_secret=True)
        print(f"Migrated {len(sessions_payload)} login sessions -> public.pq_sessions.")

    print("Migration complete! Verify rows in Supabase Table Editor.")


if __name__ == "__main__":
    migrate()
