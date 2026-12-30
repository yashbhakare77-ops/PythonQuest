"""
Python Quest — Quiz Shuffling, Server-Side Grading, Anti-XP-Farming &
Strict 10/10 Milestone Examination Engine (Pure Python).
"""

import random
from datetime import datetime, timezone
from backend.logic.curriculum import (
    get_level,
    get_level_key,
    get_milestone,
    is_milestone_exam_unlocked,
)
from backend.logic.progression import XP_REWARDS


def _shuffle_question(question: dict) -> dict:
    """Return question with shuffled options and NO correctIndex leaked to client."""
    opts = [{"text": t, "origIndex": i} for i, t in enumerate(question["options"])]
    random.shuffle(opts)
    return {
        "id": question["id"],
        "question": question["question"],
        "difficulty": question.get("difficulty", "Beginner"),
        "xp": question.get("xp", XP_REWARDS["CORRECT_MCQ"]),
        "options": [o["text"] for o in opts],
    }


def build_level_quiz(kingdom_id: str, level_number: int, profile: dict) -> dict:
    _, lvl = get_level(kingdom_id, level_number)
    if not lvl:
        raise ValueError("Level not found.")
    answered = set(profile.get("answeredQuestions", []))
    questions_out = []
    for q in lvl["questions"]:
        sq = _shuffle_question(q)
        sq["alreadyClaimed"] = q["id"] in answered
        questions_out.append(sq)
    return {
        "kingdomId": kingdom_id,
        "levelNumber": lvl["number"],
        "levelTitle": lvl["title"],
        "questions": questions_out,
    }


def check_level_answer(profile: dict, kingdom_id: str, level_number: int, question_id: str, selected_text: str) -> dict:
    _, lvl = get_level(kingdom_id, level_number)
    if not lvl:
        raise ValueError("Level not found.")
    q = next((x for x in lvl["questions"] if x["id"] == question_id), None)
    if not q:
        raise ValueError("Question not found.")

    correct_text = q["options"][q["correctIndex"]]
    is_correct = (selected_text == correct_text)
    xp_awarded = 0
    already_claimed = question_id in set(profile.get("answeredQuestions", []))

    if is_correct and not already_claimed:
        xp_awarded = int(q.get("xp", XP_REWARDS["CORRECT_MCQ"]))
        profile.setdefault("answeredQuestions", []).append(question_id)
        profile["xp"] = int(profile.get("xp", 0)) + xp_awarded

    return {
        "isCorrect": is_correct,
        "correctText": correct_text,
        "explanation": q["explanation"],
        "xpAwarded": xp_awarded,
        "alreadyClaimed": already_claimed,
    }


def complete_level(profile: dict, kingdom_id: str, level_number: int) -> dict:
    k, lvl = get_level(kingdom_id, level_number)
    if not k or not lvl:
        raise ValueError("Level not found.")
    key = get_level_key(kingdom_id, level_number)
    completed = set(profile.get("completedLevels", []))
    xp_awarded = 0
    if key not in completed:
        completed.add(key)
        profile["completedLevels"] = sorted(completed)
        xp_awarded = int(lvl.get("xp", XP_REWARDS["LEVEL_COMPLETE_BONUS"]))
        profile["xp"] = int(profile.get("xp", 0)) + xp_awarded
    return {"xpAwarded": xp_awarded, "completedKey": key}


def build_milestone_exam(kingdom_id: str, milestone_id: str, profile: dict) -> dict:
    k, ms = get_milestone(kingdom_id, milestone_id)
    if not k or not ms:
        raise ValueError("Milestone not found.")
    if not is_milestone_exam_unlocked(profile, ms):
        raise PermissionError(f"Complete all {len(ms['levelNumbers'])} levels in {ms['title']} first.")

    return {
        "kingdomId": k["id"],
        "kingdomName": k["name"],
        "milestoneId": ms["id"],
        "title": ms["title"],
        "rewardTitle": ms["rewardTitle"],
        "requiredScore": ms["requiredScore"],
        "questions": [_shuffle_question(q) for q in ms["examQuestions"]],
    }


def grade_milestone_exam(profile: dict, kingdom_id: str, milestone_id: str, answers: dict) -> dict:
    """
    Strictly grades the 10-question Milestone Examination in Python.
    ONLY unlocks the PDF reward if score == requiredScore (10 / 10).
    Failed attempts NEVER erase completed levels or XP.
    """
    k, ms = get_milestone(kingdom_id, milestone_id)
    if not k or not ms:
        raise ValueError("Milestone not found.")
    if not is_milestone_exam_unlocked(profile, ms):
        raise PermissionError("Milestone exam is still locked.")

    correct = 0
    wrong_items = []
    questions = ms["examQuestions"]
    for idx, q in enumerate(questions):
        chosen_text = answers.get(q["id"])
        correct_text = q["options"][q["correctIndex"]]
        if chosen_text == correct_text:
            correct += 1
        else:
            suggested_lvl = ms["levels"][idx % len(ms["levels"])]
            wrong_items.append({
                "num": idx + 1,
                "question": q["question"],
                "chosenText": chosen_text if chosen_text is not None else "Unanswered",
                "correctText": correct_text,
                "explanation": q["explanation"],
                "suggestedLevel": {
                    "number": suggested_lvl["number"],
                    "title": suggested_lvl["title"],
                },
            })

    total = len(questions)
    passed = (correct == ms["requiredScore"])  # Strict 10 / 10!

    history = profile.setdefault("examHistory", {})
    prev = history.get(ms["id"], {"attempts": 0, "bestScore": 0, "passed": False})
    already_passed = bool(prev.get("passed"))

    history[ms["id"]] = {
        "attempts": int(prev.get("attempts", 0)) + 1,
        "bestScore": max(int(prev.get("bestScore", 0)), correct),
        "lastScore": correct,
        "total": total,
        "passed": already_passed or passed,
        "lastAttemptAt": datetime.now(timezone.utc).isoformat(),
    }

    xp_awarded = 0
    if passed and not already_passed:
        rewards = set(profile.get("unlockedRewards", []))
        rewards.add(ms["id"])
        profile["unlockedRewards"] = sorted(rewards)
        xp_awarded = XP_REWARDS["MILESTONE_EXAM_PASS"]
        profile["xp"] = int(profile.get("xp", 0)) + xp_awarded

    return {
        "score": correct,
        "total": total,
        "requiredScore": ms["requiredScore"],
        "passed": passed,
        "xpAwarded": xp_awarded,
        "wrongItems": wrong_items,
        "rewardUnlocked": ms["id"] in set(profile.get("unlockedRewards", [])),
    }
