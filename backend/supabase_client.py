"""
Python Quest — Pure Python 3.11 stdlib Supabase PostgREST Client.
Zero external packages required (uses urllib.request + json + ssl).
Reads server-only credentials from backend/.env or environment variables.
NEVER exposes SUPABASE_SECRET_KEY to the frontend or logs.
"""

import http.client
import json
import os
import queue
import ssl
import threading
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

ENV_PATH = Path(__file__).resolve().parent / ".env"
_ENV_LOADED = False
_SSL_CTX = ssl.create_default_context()
_CONN_POOL: queue.LifoQueue = queue.LifoQueue(maxsize=8)


def load_dotenv(path: Path = ENV_PATH) -> None:
    global _ENV_LOADED
    if _ENV_LOADED:
        return
    _ENV_LOADED = True
    if not path.exists():
        return
    try:
        for raw_line in path.read_text(encoding="utf-8").splitlines():
            line = raw_line.strip()
            if not line or line.startswith("#") or "=" not in line:
                continue
            key, val = line.split("=", 1)
            key = key.strip()
            val = val.strip().strip('"').strip("'")
            if key and key not in os.environ:
                os.environ[key] = val
    except OSError:
        pass


def get_url() -> str:
    load_dotenv()
    return (os.environ.get("SUPABASE_URL") or "").strip().rstrip("/")


def get_secret_key() -> str:
    load_dotenv()
    return (
        os.environ.get("SUPABASE_SECRET_KEY")
        or os.environ.get("SUPABASE_SERVICE_ROLE_KEY")
        or ""
    ).strip()


def get_publishable_key() -> str:
    load_dotenv()
    return (
        os.environ.get("SUPABASE_PUBLISHABLE_KEY")
        or os.environ.get("SUPABASE_ANON_KEY")
        or ""
    ).strip()


def is_write_configured() -> bool:
    return bool(get_url() and get_secret_key())


def can_read_public_leaderboard() -> bool:
    return bool(get_url() and (get_secret_key() or get_publishable_key()))


def get_status() -> dict:
    url = get_url()
    has_secret = bool(get_secret_key())
    has_pub = bool(get_publishable_key())
    if url and has_secret:
        return {
            "mode": "supabase",
            "storage": "Supabase Postgres (primary) + scrypt",
            "supabaseConnected": True,
            "supabaseWriteEnabled": True,
            "supabaseLeaderboardLive": True,
            "projectUrl": url,
        }
    if url and has_pub:
        return {
            "mode": "hybrid",
            "storage": "SQLite3 local + Supabase Leaderboard (read-only until SUPABASE_SECRET_KEY is set)",
            "supabaseConnected": True,
            "supabaseWriteEnabled": False,
            "supabaseLeaderboardLive": True,
            "projectUrl": url,
        }
    return {
        "mode": "sqlite",
        "storage": "SQLite3 + scrypt",
        "supabaseConnected": False,
        "supabaseWriteEnabled": False,
        "supabaseLeaderboardLive": False,
        "projectUrl": "",
    }


def _build_headers(api_key: str, extra: dict | None = None) -> dict:
    headers = {
        "apikey": api_key,
        "Accept": "application/json",
    }
    # Legacy HS256 JWT keys (anon/service_role) expect Bearer Authorization.
    # Modern opaque keys (sb_publishable_/sb_secret_) are NOT JWTs, so send apikey only.
    if api_key.startswith("eyJ"):
        headers["Authorization"] = f"Bearer {api_key}"
    if extra:
        headers.update(extra)
    return headers


def _checkout_conn(host: str, port: int, timeout: float) -> http.client.HTTPSConnection:
    while True:
        try:
            conn_host, conn_port, conn = _CONN_POOL.get_nowait()
            if conn_host == host and conn_port == port:
                conn.timeout = timeout
                return conn
            try:
                conn.close()
            except Exception:
                pass
        except queue.Empty:
            return http.client.HTTPSConnection(host, port, timeout=timeout, context=_SSL_CTX)


def _return_conn(host: str, port: int, conn: http.client.HTTPSConnection, healthy: bool) -> None:
    if not healthy:
        try:
            conn.close()
        except Exception:
            pass
        return
    try:
        _CONN_POOL.put_nowait((host, port, conn))
    except queue.Full:
        try:
            conn.close()
        except Exception:
            pass


def _request(
    method: str,
    table: str,
    params: dict | None = None,
    body: object | None = None,
    prefer: str | None = None,
    use_secret: bool = True,
    timeout: float = 10.0,
):
    base = get_url()
    api_key = get_secret_key() if use_secret else (get_secret_key() or get_publishable_key())
    if not base or not api_key:
        raise RuntimeError(
            "Supabase credentials missing. Set SUPABASE_URL and SUPABASE_SECRET_KEY in backend/.env."
        )

    parsed = urllib.parse.urlparse(base)
    host = parsed.hostname or ""
    port = parsed.port or 443

    qs = ""
    if params:
        qs = "?" + urllib.parse.urlencode(params, safe="(),.*:=-_~")
    path = f"/rest/v1/{urllib.parse.quote(table, safe='')}{qs}"

    extra = {"Connection": "keep-alive"}
    data = None
    if body is not None:
        data = json.dumps(body).encode("utf-8")
        extra["Content-Type"] = "application/json"
    if prefer:
        extra["Prefer"] = prefer
    headers = _build_headers(api_key, extra)

    last_net_err = None
    for attempt in range(2):
        conn = _checkout_conn(host, port, timeout)
        healthy = False
        try:
            conn.request(method.upper(), path, body=data, headers=headers)
            resp = conn.getresponse()
            raw = resp.read().decode("utf-8", errors="replace")
            status = resp.status
            healthy = resp.getheader("Connection", "").lower() != "close"
            if status >= 400:
                raise RuntimeError(
                    f"Supabase HTTP {status} on {method} {table}: {raw[:400] or resp.reason}"
                )
            if not raw.strip():
                return None
            return json.loads(raw)
        except RuntimeError:
            raise
        except (http.client.HTTPException, OSError, ssl.SSLError) as exc:
            last_net_err = exc
            healthy = False
            if attempt == 1:
                raise RuntimeError(f"Supabase network error on {method} {table}: {exc}") from exc
        finally:
            _return_conn(host, port, conn, healthy)
    raise RuntimeError(f"Supabase network error on {method} {table}: {last_net_err}")


def select(table: str, params: dict | None = None, use_secret: bool = True, timeout: float = 8.0) -> list:
    res = _request("GET", table, params=params, use_secret=use_secret, timeout=timeout)
    return res if isinstance(res, list) else []


def insert(table: str, payload: dict | list, use_secret: bool = True, returning: bool = False) -> list:
    prefer = "return=representation" if returning else "return=minimal"
    res = _request("POST", table, body=payload, prefer=prefer, use_secret=use_secret)
    return res if isinstance(res, list) else []


def upsert(
    table: str,
    payload: dict | list,
    on_conflict: str,
    use_secret: bool = True,
    returning: bool = False,
) -> list:
    prefer = f"resolution=merge-duplicates,return={'representation' if returning else 'minimal'}"
    res = _request(
        "POST",
        table,
        params={"on_conflict": on_conflict},
        body=payload,
        prefer=prefer,
        use_secret=use_secret,
    )
    return res if isinstance(res, list) else []


def update(table: str, filters: dict, payload: dict, use_secret: bool = True, returning: bool = False) -> list:
    prefer = "return=representation" if returning else "return=minimal"
    res = _request("PATCH", table, params=filters, body=payload, prefer=prefer, use_secret=use_secret)
    return res if isinstance(res, list) else []


def delete(table: str, filters: dict, use_secret: bool = True) -> None:
    _request("DELETE", table, params=filters, prefer="return=minimal", use_secret=use_secret)


def test_connection() -> dict:
    """Verify live Supabase read/write connectivity safely without leaking keys."""
    if not can_read_public_leaderboard():
        return {"ok": False, "reason": "No Supabase URL/key configured"}
    rows = select("pq_leaderboard", params={"select": "username", "limit": "5"}, use_secret=False)
    out = {
        "ok": True,
        "leaderboardRowsVisible": len(rows),
        "writeEnabled": is_write_configured(),
    }
    if is_write_configured():
        users = select("pq_users", params={"select": "username", "limit": "5"}, use_secret=True)
        out["usersVisible"] = len(users)
    return out
