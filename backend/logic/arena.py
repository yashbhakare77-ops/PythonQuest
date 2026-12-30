"""
Python Quest — Real Local CPython Execution Engine for the Arcane Coding Arena.
Executes genuine Python 3 directly on the local Python server in an isolated
subprocess with timeout and output limits. (For local educational use — not a
hardened multi-tenant cloud sandbox.)
"""

import json
import subprocess
import sys
import time
from backend.logic.curriculum import get_challenge
from backend.logic.progression import XP_REWARDS

TIMEOUT_SECONDS = 3.0
MAX_OUTPUT_CHARS = 8000

_EXEC_HARNESS = r"""
import builtins, io, json, sys, traceback

payload = json.loads(sys.stdin.read())
user_code = payload["code"]
test_script = payload.get("testScript")
stdin_lines = payload.get("stdinLines", [])

out_buf = io.StringIO()
err_buf = io.StringIO()
old_out, old_err, old_in = sys.stdout, sys.stderr, builtins.input
idx = 0

def mock_input(prompt=""):
    global idx
    if prompt:
        out_buf.write(str(prompt))
    if idx < len(stdin_lines):
        val = str(stdin_lines[idx])
        idx += 1
        return val
    return ""

sys.stdout = out_buf
sys.stderr = err_buf
builtins.input = mock_input

ok = True
passed = True
error_msg = ""

try:
    ns = {"__name__": "__main__"}
    exec(compile(user_code, "<solution>", "exec"), ns)
    if test_script is not None:
        test_env = {"_pq_ns": ns, "__builtins__": builtins.__dict__}
        exec(compile(test_script, "<tests>", "exec"), test_env)
except AssertionError as e:
    passed = False
    error_msg = str(e) or "Assertion failed — check your variable names and values."
except Exception:
    ok = False
    passed = False
    error_msg = traceback.format_exc()
finally:
    sys.stdout = old_out
    sys.stderr = old_err
    builtins.input = old_in

print(json.dumps({
    "ok": ok,
    "passed": passed,
    "stdout": out_buf.getvalue(),
    "stderr": err_buf.getvalue(),
    "error": error_msg,
}))
"""


def _execute_subprocess(code: str, test_script: str | None = None, stdin_lines: list | None = None) -> dict:
    start = time.perf_counter()
    payload = json.dumps({
        "code": code,
        "testScript": test_script,
        "stdinLines": stdin_lines or [],
    })
    try:
        proc = subprocess.run(
            [sys.executable, "-I", "-c", _EXEC_HARNESS],
            input=payload,
            text=True,
            capture_output=True,
            timeout=TIMEOUT_SECONDS,
            encoding="utf-8",
            errors="replace",
        )
    except subprocess.TimeoutExpired:
        return {
            "ok": False,
            "passed": False,
            "stdout": "",
            "stderr": f"Execution timed out after {TIMEOUT_SECONDS:.0f}s (check for infinite loops).",
            "error": f"Execution timed out after {TIMEOUT_SECONDS:.0f}s (check for infinite loops).",
            "durationMs": round((time.perf_counter() - start) * 1000),
        }

    elapsed_ms = round((time.perf_counter() - start) * 1000)
    if proc.returncode != 0 or not proc.stdout.strip():
        msg = (proc.stderr or proc.stdout or "Python subprocess failed.").strip()[:MAX_OUTPUT_CHARS]
        return {
            "ok": False,
            "passed": False,
            "stdout": "",
            "stderr": msg,
            "error": msg,
            "durationMs": elapsed_ms,
        }

    data = json.loads(proc.stdout)
    stdout = (data.get("stdout") or "").rstrip("\n")[:MAX_OUTPUT_CHARS]
    stderr = (data.get("stderr") or "").strip()[:MAX_OUTPUT_CHARS]
    err = (data.get("error") or "").strip()[:MAX_OUTPUT_CHARS]
    return {
        "ok": bool(data.get("ok")),
        "passed": bool(data.get("passed")),
        "stdout": stdout,
        "stderr": stderr or err,
        "error": err,
        "durationMs": elapsed_ms,
    }


def run_python_code(code: str, stdin_lines: list | None = None) -> dict:
    return _execute_subprocess(code, test_script=None, stdin_lines=stdin_lines)


def verify_python_challenge(profile: dict, challenge_id: str, code: str) -> dict:
    ch = get_challenge(challenge_id)
    if not ch:
        raise ValueError("Challenge not found.")

    res = _execute_subprocess(code, test_script=ch["testScript"])
    expected_out = (ch.get("expectedOutput") or "").strip()
    out_ok = (not ch.get("verifyOutput")) or (res["stdout"].strip() == expected_out)

    passed = res["passed"] and out_ok
    xp_awarded = 0
    message = ""

    if passed:
        solved = set(profile.get("completedChallenges", []))
        if challenge_id not in solved:
            solved.add(challenge_id)
            profile["completedChallenges"] = sorted(solved)
            xp_awarded = int(ch.get("xp", XP_REWARDS["CODING_CHALLENGE"]))
            profile["xp"] = int(profile.get("xp", 0)) + xp_awarded
            message = f"All Python assertions passed! +{xp_awarded} XP awarded!"
        else:
            message = "All Python assertions passed! (XP already claimed earlier.)"
    else:
        if not res["passed"]:
            message = res["error"] or res["stderr"] or "Tests failed."
        else:
            message = (
                f"Expected printed output:\n{expected_out}\n\n"
                f"Actual printed output:\n{res['stdout'].strip() or '(empty)'}"
            )

    return {
        "passed": passed,
        "stdout": res["stdout"],
        "stderr": res["stderr"] if not res["ok"] else "",
        "durationMs": res["durationMs"],
        "xpAwarded": xp_awarded,
        "message": message,
    }
