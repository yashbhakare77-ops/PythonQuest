"""
Python Quest — Achievement Definitions & Evaluator (Pure Python).
"""


def _count_kingdom_completed(profile: dict, kingdom_id: str) -> int:
    prefix = f"{kingdom_id}:"
    return sum(1 for lid in profile.get("completedLevels", []) if lid.startswith(prefix))


def _is_kingdom_done(profile: dict, kingdoms: list, kingdom_id: str) -> bool:
    for k in kingdoms:
        if k["id"] == kingdom_id:
            total = len(k.get("levels", []))
            return total > 0 and _count_kingdom_completed(profile, kingdom_id) >= total
    return False


ACHIEVEMENTS = [
    {
        "id": "first_scroll",
        "name": "First Scroll",
        "description": "Read your very first magical Knowledge Scroll and began the trial.",
        "rarity": "common",
        "color": "#38f2d8",
        "icon": "Scroll",
        "check": lambda p, ks: len(p.get("scrollsRead", [])) >= 1,
    },
    {
        "id": "first_correct",
        "name": "First Spark",
        "description": "Answer your very first quiz question correctly.",
        "rarity": "common",
        "color": "#a78bfa",
        "icon": "Sparkles",
        "check": lambda p, ks: len(p.get("answeredQuestions", [])) >= 1,
    },
    {
        "id": "python_beginner",
        "name": "Python Beginner",
        "description": "Complete 5 learning levels in Python Village.",
        "rarity": "uncommon",
        "color": "#34d399",
        "icon": "Compass",
        "check": lambda p, ks: _count_kingdom_completed(p, "python-village") >= 5,
    },
    {
        "id": "perfect_scholar",
        "name": "Perfect Scholar",
        "description": "Score 10/10 on any Milestone Examination to unlock a PDF Tome.",
        "rarity": "rare",
        "color": "#f5c156",
        "icon": "Crown",
        "check": lambda p, ks: any(e.get("passed") for e in p.get("examHistory", {}).values()),
    },
    {
        "id": "village_graduate",
        "name": "Village Graduate",
        "description": "Complete all learning levels in Python Village.",
        "rarity": "epic",
        "color": "#38f2d8",
        "icon": "ShieldCheck",
        "check": lambda p, ks: _is_kingdom_done(p, ks, "python-village"),
    },
    {
        "id": "list_master",
        "name": "List Master",
        "description": "Complete all learning levels in List Kingdom.",
        "rarity": "epic",
        "color": "#a78bfa",
        "icon": "Layers",
        "check": lambda p, ks: _is_kingdom_done(p, ks, "list-kingdom"),
    },
    {
        "id": "tuple_master",
        "name": "Tuple Master",
        "description": "Complete all learning levels in Tuple Kingdom.",
        "rarity": "epic",
        "color": "#38bdf8",
        "icon": "Lock",
        "check": lambda p, ks: _is_kingdom_done(p, ks, "tuple-kingdom"),
    },
    {
        "id": "dict_master",
        "name": "Dictionary Master",
        "description": "Complete all learning levels in Dictionary Kingdom.",
        "rarity": "epic",
        "color": "#f5c156",
        "icon": "KeyRound",
        "check": lambda p, ks: _is_kingdom_done(p, ks, "dictionary-kingdom"),
    },
    {
        "id": "set_master",
        "name": "Set Master",
        "description": "Complete all learning levels in Set Kingdom.",
        "rarity": "epic",
        "color": "#f472b6",
        "icon": "Orbit",
        "check": lambda p, ks: _is_kingdom_done(p, ks, "set-kingdom"),
    },
    {
        "id": "rune_coder",
        "name": "Arcane Coder",
        "description": "Solve your first real Python challenge in the Coding Arena.",
        "rarity": "rare",
        "color": "#2dd4bf",
        "icon": "Terminal",
        "check": lambda p, ks: len(p.get("completedChallenges", [])) >= 1,
    },
    {
        "id": "rank_explorer",
        "name": "Royal Explorer",
        "description": "Reach Player Level 10 and earn the Explorer title.",
        "rarity": "rare",
        "color": "#38bdf8",
        "icon": "Award",
        "check": lambda p, ks: p.get("highestLevel", 1) >= 10,
    },
    {
        "id": "knowledge_champion",
        "name": "Knowledge Champion",
        "description": "Unlock 5 or more Milestone PDF Tomes.",
        "rarity": "legendary",
        "color": "#fde047",
        "icon": "Trophy",
        "check": lambda p, ks: len(p.get("unlockedRewards", [])) >= 5,
    },
]


def public_achievements() -> list:
    return [
        {k: v for k, v in a.items() if k != "check"}
        for a in ACHIEVEMENTS
    ]


def evaluate_achievements(profile: dict, kingdoms: list) -> tuple[list, list]:
    """Return (all_unlocked_ids, newly_unlocked_public_dicts)."""
    current = set(profile.get("achievements", []))
    newly = []
    for ach in ACHIEVEMENTS:
        if ach["id"] not in current and ach["check"](profile, kingdoms):
            current.add(ach["id"])
            newly.append({k: v for k, v in ach.items() if k != "check"})
    return sorted(current), newly
