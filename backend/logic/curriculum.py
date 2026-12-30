"""
Python Quest — Adaptive Curriculum Loader & Unlock Logic (Pure Python).
Supports dynamic number of levels per kingdom and auto-computes milestones in blocks of 10.
Strips correctIndex from quiz/exam payloads sent to the browser so grading stays 100% server-side.
"""

import json
from pathlib import Path

DATA_DIR = Path(__file__).resolve().parent.parent / "data"
MILESTONE_SIZE = 10

_KINGDOMS_CACHE = None
_CHALLENGES_CACHE = None


def load_kingdoms() -> list:
    global _KINGDOMS_CACHE
    if _KINGDOMS_CACHE is None:
        raw = json.loads((DATA_DIR / "kingdoms.json").read_text(encoding="utf-8"))
        # Recompute milestones dynamically in Python so adding levels to JSON adapts automatically!
        for k in raw:
            existing_banks = {
                m["index"]: m["examQuestions"] for m in k.get("milestones", [])
            }
            k["milestones"] = build_milestones(k, existing_banks, MILESTONE_SIZE)
        _KINGDOMS_CACHE = raw
    return _KINGDOMS_CACHE


def build_milestones(kingdom: dict, exam_banks: dict, chunk_size: int = 10) -> list:
    levels = kingdom.get("levels", [])
    milestones = []
    for start_idx in range(0, len(levels), chunk_size):
        chunk = levels[start_idx : start_idx + chunk_size]
        idx = (start_idx // chunk_size) + 1
        start_lvl = chunk[0]["number"]
        end_lvl = chunk[-1]["number"]
        eqs = list(exam_banks.get(idx, []))
        if len(eqs) < 10:
            pool = [q for lvl in chunk for q in lvl.get("questions", [])]
            eqs.extend(pool[: 10 - len(eqs)])
        eqs = eqs[:10]
        milestones.append({
            "id": f"{kingdom['id']}:m{idx}",
            "kingdomId": kingdom["id"],
            "index": idx,
            "title": f"Milestone {idx}: Levels {start_lvl}–{end_lvl}",
            "rewardTitle": f"{kingdom['name']} — Tome {idx} (Lv {start_lvl}–{end_lvl})",
            "startLevel": start_lvl,
            "endLevel": end_lvl,
            "levelNumbers": [l["number"] for l in chunk],
            "levels": chunk,
            "requiredScore": len(eqs),  # Strict 10/10!
            "examQuestions": eqs,
        })
    return milestones


def load_challenges() -> list:
    global _CHALLENGES_CACHE
    if _CHALLENGES_CACHE is None:
        _CHALLENGES_CACHE = json.loads((DATA_DIR / "challenges.json").read_text(encoding="utf-8"))
    return _CHALLENGES_CACHE


def get_kingdom(kingdom_id: str) -> dict | None:
    return next((k for k in load_kingdoms() if k["id"] == kingdom_id), None)


def get_level(kingdom_id: str, level_number: int) -> tuple[dict | None, dict | None]:
    k = get_kingdom(kingdom_id)
    if not k:
        return None, None
    lvl = next((l for l in k["levels"] if l["number"] == int(level_number)), None)
    return k, lvl


def get_milestone(kingdom_id: str, milestone_id: str) -> tuple[dict | None, dict | None]:
    k = get_kingdom(kingdom_id)
    if not k:
        return None, None
    ms = next((m for m in k["milestones"] if m["id"] == milestone_id), None)
    return k, ms


def get_level_key(kingdom_id: str, level_number: int) -> str:
    return f"{kingdom_id}:{int(level_number)}"


def get_kingdom_completed_count(profile: dict, kingdom_id: str) -> int:
    prefix = f"{kingdom_id}:"
    return sum(1 for key in profile.get("completedLevels", []) if key.startswith(prefix))


def is_kingdom_unlocked(profile: dict, kingdom: dict) -> bool:
    req = kingdom.get("unlockRequirement")
    if not req:
        return True
    return get_kingdom_completed_count(profile, req["kingdomId"]) >= req["minCompleted"]


def is_level_unlocked(profile: dict, kingdom: dict, level_number: int) -> bool:
    if not is_kingdom_unlocked(profile, kingdom):
        return False
    if level_number <= 1:
        return True
    return get_level_key(kingdom["id"], level_number - 1) in set(profile.get("completedLevels", []))


def is_milestone_exam_unlocked(profile: dict, milestone: dict) -> bool:
    completed = set(profile.get("completedLevels", []))
    return all(get_level_key(milestone["kingdomId"], n) in completed for n in milestone["levelNumbers"])


def public_curriculum_summary(profile: dict | None = None) -> dict:
    """Return full curriculum metadata WITHOUT answer keys (correctIndex/explanation)."""
    kingdoms = load_kingdoms()
    out_kingdoms = []
    total_levels = 0
    total_milestones = 0
    total_questions = 0

    for k in kingdoms:
        total_levels += len(k["levels"])
        total_milestones += len(k["milestones"])
        levels_out = []
        for l in k["levels"]:
            total_questions += len(l["questions"])
            levels_out.append({
                "number": l["number"],
                "title": l["title"],
                "difficulty": l["difficulty"],
                "xp": l["xp"],
                "objective": l["objective"],
                "scroll": l["scroll"],
                "questionCount": len(l["questions"]),
                "unlocked": is_level_unlocked(profile, k, l["number"]) if profile else (k["unlockRequirement"] is None and l["number"] == 1),
                "completed": (get_level_key(k["id"], l["number"]) in profile.get("completedLevels", [])) if profile else False,
            })

        milestones_out = []
        for m in k["milestones"]:
            total_questions += len(m["examQuestions"])
            milestones_out.append({
                "id": m["id"],
                "kingdomId": m["kingdomId"],
                "index": m["index"],
                "title": m["title"],
                "rewardTitle": m["rewardTitle"],
                "startLevel": m["startLevel"],
                "endLevel": m["endLevel"],
                "levelNumbers": m["levelNumbers"],
                "requiredScore": m["requiredScore"],
                "examUnlocked": is_milestone_exam_unlocked(profile, m) if profile else False,
                "rewardUnlocked": (m["id"] in profile.get("unlockedRewards", [])) if profile else False,
            })

        out_kingdoms.append({
            "id": k["id"],
            "name": k["name"],
            "shortName": k["shortName"],
            "subtitle": k["subtitle"],
            "description": k["description"],
            "accent": k["accent"],
            "accentSecondary": k.get("accentSecondary"),
            "image": k["image"],
            "mapPos": k["mapPos"],
            "unlockRequirement": k["unlockRequirement"],
            "unlockText": k["unlockText"],
            "sourceNote": k.get("sourceNote", ""),
            "unlocked": is_kingdom_unlocked(profile, k) if profile else (k["unlockRequirement"] is None),
            "completedCount": get_kingdom_completed_count(profile, k["id"]) if profile else 0,
            "levels": levels_out,
            "milestones": milestones_out,
        })

    return {
        "kingdoms": out_kingdoms,
        "stats": {
            "totalKingdoms": len(kingdoms),
            "totalLevels": total_levels,
            "totalMilestones": total_milestones,
            "totalQuestions": total_questions,
        },
    }


def public_unlock_state(profile: dict) -> dict:
    """Lightweight (~2 KB) unlock/completion state patch for fast UI updates without resending 147 KB scroll text."""
    kingdoms_state = {}
    for k in load_kingdoms():
        kingdoms_state[k["id"]] = {
            "unlocked": is_kingdom_unlocked(profile, k),
            "completedCount": get_kingdom_completed_count(profile, k["id"]),
            "levels": {
                str(l["number"]): {
                    "unlocked": is_level_unlocked(profile, k, l["number"]),
                    "completed": get_level_key(k["id"], l["number"]) in set(profile.get("completedLevels", [])),
                }
                for l in k["levels"]
            },
            "milestones": {
                m["id"]: {
                    "examUnlocked": is_milestone_exam_unlocked(profile, m),
                    "rewardUnlocked": m["id"] in set(profile.get("unlockedRewards", [])),
                }
                for m in k["milestones"]
            },
        }
    return kingdoms_state


def public_challenges() -> list:
    """Return coding challenges WITHOUT internal Python assertion test scripts."""
    return [
        {k: v for k, v in c.items() if k not in ("testScript",)}
        for c in load_challenges()
    ]


def get_challenge(challenge_id: str) -> dict | None:
    return next((c for c in load_challenges() if c["id"] == challenge_id), None)
