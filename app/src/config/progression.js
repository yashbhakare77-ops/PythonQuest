// Configurable Player Level, XP Curve, and Royal Title Progression System
// Independent of individual learning destination lesson numbers.

export const XP_REWARDS = {
  CORRECT_MCQ: 25,
  FIRST_TRY_BONUS: 10,
  LEVEL_COMPLETE_BONUS: 50,
  MILESTONE_EXAM_PASS: 250,
  KINGDOM_MASTER_BONUS: 500,
  CODING_CHALLENGE: 100,
};

// Every 10 player levels grants a new Royal Title
export const ROYAL_RANKS = [
  { minLevel: 1, title: 'Villager', color: '#a3e635', glow: 'rgba(163, 230, 53, 0.35)', icon: '🌱', motto: 'Every grand legend begins with a single print().' },
  { minLevel: 10, title: 'Explorer', color: '#38bdf8', glow: 'rgba(56, 189, 248, 0.4)', icon: '🧭', motto: 'Charting the wilds of syntax and variables.' },
  { minLevel: 20, title: 'Soldier', color: '#34d399', glow: 'rgba(52, 211, 153, 0.4)', icon: '🛡️', motto: 'Disciplined in logic and sharp with loops.' },
  { minLevel: 30, title: 'Commander', color: '#a78bfa', glow: 'rgba(167, 139, 250, 0.45)', icon: '⚔️', motto: 'Directing ordered lists and branching realms.' },
  { minLevel: 40, title: 'Chief', color: '#c084fc', glow: 'rgba(192, 132, 252, 0.45)', icon: '🐺', motto: 'Respected guardian of immutable wisdom.' },
  { minLevel: 50, title: 'General', color: '#f472b6', glow: 'rgba(244, 114, 182, 0.45)', icon: '🦅', motto: 'Master strategist of dictionaries and keys.' },
  { minLevel: 60, title: 'Marshal', color: '#fb923c', glow: 'rgba(251, 146, 60, 0.45)', icon: '🔥', motto: 'Commanding sets and complex algorithms.' },
  { minLevel: 70, title: 'King', color: '#f5c156', glow: 'rgba(245, 193, 86, 0.5)', icon: '👑', motto: 'Sovereign ruler of the Python Kingdoms.' },
  { minLevel: 80, title: 'Emperor', color: '#fde047', glow: 'rgba(253, 224, 71, 0.58)', icon: '✨', motto: 'Supreme architect of code across all realms.' },
];

// Configurable XP required per level step (gentle early progression so learners feel rewarded!)
export function xpForLevel(level) {
  if (level <= 1) return 0;
  // Cumulative XP formula: smooth curve so completing 100 levels + exams + challenges can reach high ranks
  // Level 1 -> 2: 60 XP, Level 10: ~765 XP, Level 20: ~2,200 XP, Level 50: ~10,000 XP, Level 80: ~23,000 XP
  let total = 0;
  for (let i = 1; i < level; i++) {
    total += 55 + (i - 1) * 8;
  }
  return total;
}

export function getPlayerProgress(totalXp = 0) {
  let level = 1;
  while (level < 120 && totalXp >= xpForLevel(level + 1)) {
    level++;
  }
  const currentLevelXp = xpForLevel(level);
  const nextLevelXp = xpForLevel(level + 1);
  const intoLevel = Math.max(0, totalXp - currentLevelXp);
  const required = Math.max(1, nextLevelXp - currentLevelXp);
  const pct = Math.min(100, Math.round((intoLevel / required) * 100));

  const rank = getRankForLevel(level);
  const nextRank = ROYAL_RANKS.find((r) => r.minLevel > level) || null;

  return {
    totalXp,
    level,
    rank,
    nextRank,
    currentLevelXp,
    nextLevelXp,
    xpIntoLevel: intoLevel,
    xpNeededForNext: required - intoLevel,
    xpRequiredThisLevel: required,
    progressPct: pct,
  };
}

export function getRankForLevel(level) {
  let current = ROYAL_RANKS[0];
  for (const r of ROYAL_RANKS) {
    if (level >= r.minLevel) current = r;
  }
  return current;
}

export function getEarnedTitles(highestLevel) {
  return ROYAL_RANKS.filter((r) => highestLevel >= r.minLevel);
}
