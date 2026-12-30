"""
Python Quest — Player Level & Royal Title Progression Logic.
Player Level and Royal Title tags are awarded strictly based on the number of
QUEST LEVELS SOLVED (NOT total XP). Total XP continues to be tracked separately
for stats, achievements, and the global Supabase Leaderboard.
"""

XP_REWARDS = {
    "CORRECT_MCQ": 25,
    "FIRST_TRY_BONUS": 10,
    "LEVEL_COMPLETE_BONUS": 50,
    "MILESTONE_EXAM_PASS": 250,
    "KINGDOM_MASTER_BONUS": 500,
    "CODING_CHALLENGE": 100,
}

# Every 10 solved quest levels grants a new Royal Title (Villager starts at 0/1 solved)
ROYAL_RANKS = [
    {"minLevel": 1, "minQuests": 0, "title": "Villager", "color": "#a3e635", "glow": "rgba(163, 230, 53, 0.35)", "icon": "🌱", "motto": "Every grand legend begins with a single print()."},
    {"minLevel": 10, "minQuests": 10, "title": "Explorer", "color": "#38bdf8", "glow": "rgba(56, 189, 248, 0.4)", "icon": "🧭", "motto": "Charting the wilds of syntax and variables."},
    {"minLevel": 20, "minQuests": 20, "title": "Soldier", "color": "#34d399", "glow": "rgba(52, 211, 153, 0.4)", "icon": "🛡️", "motto": "Disciplined in logic and sharp with loops."},
    {"minLevel": 30, "minQuests": 30, "title": "Commander", "color": "#a78bfa", "glow": "rgba(167, 139, 250, 0.45)", "icon": "⚔️", "motto": "Directing ordered lists and branching realms."},
    {"minLevel": 40, "minQuests": 40, "title": "Chief", "color": "#c084fc", "glow": "rgba(192, 132, 252, 0.45)", "icon": "🐺", "motto": "Respected guardian of immutable wisdom."},
    {"minLevel": 50, "minQuests": 50, "title": "General", "color": "#f472b6", "glow": "rgba(244, 114, 182, 0.45)", "icon": "🦅", "motto": "Master strategist of dictionaries and keys."},
    {"minLevel": 60, "minQuests": 60, "title": "Marshal", "color": "#fb923c", "glow": "rgba(251, 146, 60, 0.45)", "icon": "🔥", "motto": "Commanding sets and complex algorithms."},
    {"minLevel": 70, "minQuests": 70, "title": "King", "color": "#f5c156", "glow": "rgba(245, 193, 86, 0.5)", "icon": "👑", "motto": "Sovereign ruler of the Python Kingdoms."},
    {"minLevel": 80, "minQuests": 80, "title": "Emperor", "color": "#fde047", "glow": "rgba(253, 224, 71, 0.58)", "icon": "✨", "motto": "Supreme architect of code across all realms."},
]


def get_rank_for_level(solved_count: int) -> dict:
    """Resolve royal title tag strictly from solved quest count."""
    solved = max(0, int(solved_count or 0))
    current = ROYAL_RANKS[0]
    for rank in ROYAL_RANKS:
        if solved >= rank["minQuests"]:
            current = rank
    return current


def get_earned_titles(highest_level: int) -> list:
    lvl = max(0, int(highest_level or 0))
    return [r["title"] for r in ROYAL_RANKS if lvl >= r["minQuests"]]


def get_player_progress(total_xp: int = 0, completed_levels_count: int = 0) -> dict:
    """
    Compute player level, royal rank, and rank progress strictly from solved quest levels.
    XP is returned separately for stats & leaderboard ranking.
    """
    xp = max(0, int(total_xp or 0))
    solved = max(0, int(completed_levels_count or 0))

    # Player level directly tracks solved quest levels (starts at Lv 1 for new villagers).
    level = max(1, solved)
    rank = get_rank_for_level(solved)
    next_rank = next((r for r in ROYAL_RANKS if r["minQuests"] > solved), None)

    if next_rank:
        span = max(1, next_rank["minQuests"] - rank["minQuests"])
        into_rank = max(0, solved - rank["minQuests"])
        needed = max(0, next_rank["minQuests"] - solved)
        pct = min(100, round((into_rank / span) * 100))
    else:
        span = 1
        into_rank = 1
        needed = 0
        pct = 100

    return {
        "totalXp": xp,
        "solvedQuests": solved,
        "level": level,
        "rank": rank,
        "nextRank": next_rank,
        "questsIntoRank": into_rank,
        "questsRequiredForRank": span,
        "questsNeededForNextRank": needed,
        "progressPct": pct,
        # Legacy aliases kept safely populated so older widgets never render NaN/undefined
        "currentLevelXp": rank["minQuests"],
        "nextLevelXp": next_rank["minQuests"] if next_rank else solved,
        "xpIntoLevel": into_rank,
        "xpNeededForNext": needed,
        "xpRequiredThisLevel": span,
    }
