// Central Dynamic Curriculum Registry
// Automatically generates Milestone Examinations (10 levels per milestone) for ANY
// number of levels — supports adding new PDFs, kingdoms, or extra levels without rewriting UI code!

import { PYTHON_VILLAGE } from './kingdoms/pythonVillage.js';
import { LIST_KINGDOM } from './kingdoms/listKingdom.js';
import { TUPLE_KINGDOM } from './kingdoms/tupleKingdom.js';
import { DICTIONARY_KINGDOM } from './kingdoms/dictionaryKingdom.js';
import { SET_KINGDOM } from './kingdoms/setKingdom.js';
import { buildMilestones } from './kingdoms/helpers.js';

export const MILESTONE_SIZE = 10;

const RAW_KINGDOMS = [
  PYTHON_VILLAGE,
  LIST_KINGDOM,
  TUPLE_KINGDOM,
  DICTIONARY_KINGDOM,
  SET_KINGDOM,
];

// Attach dynamically computed milestones to every kingdom
export const KINGDOMS = RAW_KINGDOMS.map((k) => ({
  ...k,
  milestones: buildMilestones(k, MILESTONE_SIZE),
}));

export const TOTAL_LEVELS = KINGDOMS.reduce((acc, k) => acc + k.levels.length, 0);
export const TOTAL_MILESTONES = KINGDOMS.reduce((acc, k) => acc + k.milestones.length, 0);
export const TOTAL_QUESTIONS = KINGDOMS.reduce(
  (acc, k) =>
    acc +
    k.levels.reduce((s, l) => s + l.questions.length, 0) +
    k.milestones.reduce((s, m) => s + m.examQuestions.length, 0),
  0
);

export function getKingdomById(id) {
  return KINGDOMS.find((k) => k.id === id) || null;
}

export function getLevelKey(kingdomId, levelNumber) {
  return `${kingdomId}:${levelNumber}`;
}

export function getKingdomCompletedCount(profile, kingdomId) {
  const prefix = `${kingdomId}:`;
  return (profile?.completedLevels || []).filter((key) => key.startsWith(prefix)).length;
}

export function isKingdomUnlocked(profile, kingdom) {
  if (!kingdom?.unlockRequirement) return true;
  const { kingdomId, minCompleted } = kingdom.unlockRequirement;
  return getKingdomCompletedCount(profile, kingdomId) >= minCompleted;
}

export function isLevelUnlocked(profile, kingdom, levelNumber) {
  if (!isKingdomUnlocked(profile, kingdom)) return false;
  if (levelNumber <= 1) return true;
  return (profile?.completedLevels || []).includes(getLevelKey(kingdom.id, levelNumber - 1));
}

export function isMilestoneExamUnlocked(profile, milestone) {
  const completed = new Set(profile?.completedLevels || []);
  return milestone.levels.every((lvl) => completed.has(getLevelKey(milestone.kingdomId, lvl.number)));
}

export function getAllMilestones() {
  return KINGDOMS.flatMap((k) => k.milestones.map((m) => ({ kingdom: k, milestone: m })));
}
