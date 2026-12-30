// Local Demo Authentication & Persistent Per-User Storage Service
// NOTE: Passwords are NEVER stored in plaintext — they are salted & SHA-256 hashed
// via Web Crypto API. However, because this app is frontend-only (no backend server),
// this is clearly labeled as a LOCAL DEMO ACCOUNT SYSTEM stored in localStorage.

const USERS_KEY = 'python_quest_users_v1';
const SESSION_KEY = 'python_quest_session_v1';

function readUsers() {
  try {
    const raw = localStorage.getItem(USERS_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function writeUsers(users) {
  localStorage.setItem(USERS_KEY, JSON.stringify(users));
}

function generateSalt() {
  const bytes = new Uint8Array(16);
  if (window.crypto?.getRandomValues) {
    window.crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < 16; i++) bytes[i] = Math.floor(Math.random() * 256);
  }
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

export async function hashPassword(password, salt) {
  const text = `${salt}::${password}::python-quest-demo`;
  if (window.crypto?.subtle?.digest) {
    const buf = new TextEncoder().encode(text);
    const hash = await window.crypto.subtle.digest('SHA-256', buf);
    return Array.from(new Uint8Array(hash), (b) => b.toString(16).padStart(2, '0')).join('');
  }
  // Fallback deterministic non-plaintext hash if subtle crypto unavailable
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return `fb-${(h >>> 0).toString(16)}-${salt.slice(0, 8)}`;
}

export function createEmptyProfile(username) {
  return {
    username,
    createdAt: new Date().toISOString(),
    character: null, // Set during Character Creation
    introSeen: false,
    xp: 0,
    highestLevel: 1,
    earnedTitles: ['Villager'],
    completedLevels: [], // e.g. ['python-village:1', ...]
    scrollsRead: [], // e.g. ['python-village:1', ...]
    answeredQuestions: [], // e.g. ['python-village:1:q1', ...] — prevents XP farming
    examHistory: {}, // { [examId]: { attempts, bestScore, lastScore, passed, lastAttemptAt } }
    unlockedRewards: [], // e.g. ['python-village:m1']
    completedChallenges: [], // coding arena challenge IDs
    achievements: [],
    weeklyXpLog: [0, 0, 0, 0, 0, 0, 0], // Mon..Sun visual stats
    streakDays: 1,
    lastActiveDate: new Date().toISOString().slice(0, 10),
  };
}

export async function registerAccount({ username, password, recoveryHint = '' }) {
  const clean = username.trim().toLowerCase();
  if (!clean || clean.length < 3) {
    throw new Error('Username must be at least 3 characters long.');
  }
  if (!/^[a-z0-9_.-]+$/.test(clean)) {
    throw new Error('Username may only contain letters, numbers, _, ., or -.');
  }
  if (!password || password.length < 6) {
    throw new Error('Password must be at least 6 characters long.');
  }
  const users = readUsers();
  if (users[clean]) {
    throw new Error('An adventurer with that username already exists.');
  }
  const salt = generateSalt();
  const passwordHash = await hashPassword(password, salt);
  const profile = createEmptyProfile(clean);
  users[clean] = {
    username: clean,
    displayUsername: username.trim(),
    salt,
    passwordHash,
    recoveryHint: recoveryHint.trim(),
    profile,
  };
  writeUsers(users);
  return { username: clean, displayUsername: username.trim(), profile };
}

export async function loginAccount({ username, password, rememberMe = true }) {
  const clean = username.trim().toLowerCase();
  const users = readUsers();
  const record = users[clean];
  if (!record) {
    throw new Error('Account not found. Create a new account to begin your quest.');
  }
  const attemptHash = await hashPassword(password, record.salt);
  if (attemptHash !== record.passwordHash) {
    throw new Error('Incorrect password. Please try again or use Forgot Password.');
  }
  saveSession(clean, rememberMe);
  return {
    username: record.username,
    displayUsername: record.displayUsername || record.username,
    profile: record.profile,
  };
}

export function getRecoveryHint(username) {
  const clean = username.trim().toLowerCase();
  const users = readUsers();
  const record = users[clean];
  if (!record) {
    throw new Error('No local demo account found with that username.');
  }
  return record.recoveryHint || 'No recovery hint was saved for this demo account.';
}

export async function resetDemoPassword({ username, newPassword }) {
  const clean = username.trim().toLowerCase();
  if (!newPassword || newPassword.length < 6) {
    throw new Error('New password must be at least 6 characters long.');
  }
  const users = readUsers();
  const record = users[clean];
  if (!record) {
    throw new Error('Account not found in this browser.');
  }
  const salt = generateSalt();
  record.salt = salt;
  record.passwordHash = await hashPassword(newPassword, salt);
  users[clean] = record;
  writeUsers(users);
  return true;
}

export function saveSession(username, rememberMe) {
  const payload = JSON.stringify({ username, rememberMe, loggedInAt: Date.now() });
  if (rememberMe) {
    localStorage.setItem(SESSION_KEY, payload);
    sessionStorage.removeItem(SESSION_KEY);
  } else {
    sessionStorage.setItem(SESSION_KEY, payload);
    localStorage.removeItem(SESSION_KEY);
  }
}

export function restoreSession() {
  try {
    const raw = sessionStorage.getItem(SESSION_KEY) || localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const session = JSON.parse(raw);
    const users = readUsers();
    const record = users[session.username];
    if (!record) return null;
    return {
      username: record.username,
      displayUsername: record.displayUsername || record.username,
      profile: record.profile,
    };
  } catch {
    return null;
  }
}

export function clearSession() {
  localStorage.removeItem(SESSION_KEY);
  sessionStorage.removeItem(SESSION_KEY);
}

export function saveProfile(username, profile) {
  const clean = username.trim().toLowerCase();
  const users = readUsers();
  if (!users[clean]) return;
  users[clean].profile = profile;
  writeUsers(users);
}

export function getLeaderboard(currentUsername, currentProfile) {
  const users = readUsers();
  const entries = Object.values(users).map((u) => ({
    username: u.displayUsername || u.username,
    characterName: u.profile?.character?.name || u.displayUsername || u.username,
    xp: u.profile?.xp || 0,
    isCurrent: u.username === currentUsername,
  }));
  // Add a few legendary realm rivals for RPG atmosphere if player is solo
  const npcRivals = [
    { username: 'aria_sage', characterName: 'Archmage Lyra', xp: 4200, isNpc: true },
    { username: 'kael_blade', characterName: 'Sir Kaelen', xp: 2450, isNpc: true },
    { username: 'nyx_coder', characterName: 'Nyx of Tuples', xp: 1180, isNpc: true },
  ];
  const combined = [...entries];
  if (combined.length < 4) {
    npcRivals.forEach((npc) => {
      if (!combined.some((e) => e.characterName === npc.characterName)) combined.push(npc);
    });
  }
  return combined
    .map((e) => (e.isCurrent ? { ...e, xp: currentProfile?.xp ?? e.xp } : e))
    .sort((a, b) => b.xp - a.xp)
    .slice(0, 6);
}
