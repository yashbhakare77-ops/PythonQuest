// Achievement Definitions & Evaluators

export const ACHIEVEMENTS = [
  {
    id: 'first_scroll',
    name: 'First Scroll',
    description: 'Read your very first magical Knowledge Scroll and began the trial.',
    rarity: 'common',
    color: '#38f2d8',
    icon: 'Scroll',
    check: (p) => (p.scrollsRead?.length || 0) >= 1,
  },
  {
    id: 'first_correct',
    name: 'First Spark',
    description: 'Answer your very first quiz question correctly.',
    rarity: 'common',
    color: '#a78bfa',
    icon: 'Sparkles',
    check: (p) => (p.answeredQuestions?.length || 0) >= 1,
  },
  {
    id: 'python_beginner',
    name: 'Python Beginner',
    description: 'Complete 5 learning levels in Python Village.',
    rarity: 'uncommon',
    color: '#34d399',
    icon: 'Compass',
    check: (p) => countKingdomCompleted(p, 'python-village') >= 5,
  },
  {
    id: 'perfect_scholar',
    name: 'Perfect Scholar',
    description: 'Score 10/10 on any Milestone Examination to unlock a PDF Tome.',
    rarity: 'rare',
    color: '#f5c156',
    icon: 'Crown',
    check: (p) => Object.values(p.examHistory || {}).some((e) => e.passed),
  },
  {
    id: 'village_graduate',
    name: 'Village Graduate',
    description: 'Complete all learning levels in Python Village.',
    rarity: 'epic',
    color: '#38f2d8',
    icon: 'ShieldCheck',
    check: (p, kingdoms) => isKingdomDone(p, kingdoms, 'python-village'),
  },
  {
    id: 'list_master',
    name: 'List Master',
    description: 'Complete all learning levels in List Kingdom.',
    rarity: 'epic',
    color: '#a78bfa',
    icon: 'Layers',
    check: (p, kingdoms) => isKingdomDone(p, kingdoms, 'list-kingdom'),
  },
  {
    id: 'tuple_master',
    name: 'Tuple Master',
    description: 'Complete all learning levels in Tuple Kingdom.',
    rarity: 'epic',
    color: '#38bdf8',
    icon: 'Lock',
    check: (p, kingdoms) => isKingdomDone(p, kingdoms, 'tuple-kingdom'),
  },
  {
    id: 'dict_master',
    name: 'Dictionary Master',
    description: 'Complete all learning levels in Dictionary Kingdom.',
    rarity: 'epic',
    color: '#f5c156',
    icon: 'KeyRound',
    check: (p, kingdoms) => isKingdomDone(p, kingdoms, 'dictionary-kingdom'),
  },
  {
    id: 'set_master',
    name: 'Set Master',
    description: 'Complete all learning levels in Set Kingdom.',
    rarity: 'epic',
    color: '#f472b6',
    icon: 'Orbit',
    check: (p, kingdoms) => isKingdomDone(p, kingdoms, 'set-kingdom'),
  },
  {
    id: 'rune_coder',
    name: 'Arcane Coder',
    description: 'Solve your first real Python challenge in the Coding Arena.',
    rarity: 'rare',
    color: '#2dd4bf',
    icon: 'Terminal',
    check: (p) => (p.completedChallenges?.length || 0) >= 1,
  },
  {
    id: 'rank_explorer',
    name: 'Royal Explorer',
    description: 'Reach Player Level 10 and earn the Explorer title.',
    rarity: 'rare',
    color: '#38bdf8',
    icon: 'Award',
    check: (p) => (p.highestLevel || 1) >= 10,
  },
  {
    id: 'knowledge_champion',
    name: 'Knowledge Champion',
    description: 'Unlock 5 or more Milestone PDF Tomes.',
    rarity: 'legendary',
    color: '#fde047',
    icon: 'Trophy',
    check: (p) => (p.unlockedRewards?.length || 0) >= 5,
  },
];

function countKingdomCompleted(profile, kingdomId) {
  const prefix = `${kingdomId}:`;
  return (profile.completedLevels || []).filter((id) => id.startsWith(prefix)).length;
}

function isKingdomDone(profile, kingdoms, kingdomId) {
  const k = kingdoms?.find((x) => x.id === kingdomId);
  if (!k || k.levels.length === 0) return false;
  return countKingdomCompleted(profile, kingdomId) >= k.levels.length;
}

export function evaluateAchievements(profile, kingdoms) {
  const current = new Set(profile.achievements || []);
  const newlyUnlocked = [];
  for (const ach of ACHIEVEMENTS) {
    if (!current.has(ach.id) && ach.check(profile, kingdoms)) {
      current.add(ach.id);
      newlyUnlocked.push(ach);
    }
  }
  return {
    allIds: Array.from(current),
    newlyUnlocked,
  };
}
