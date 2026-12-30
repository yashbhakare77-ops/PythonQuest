// Thin HTTP client communicating strictly with the Python 3 Backend API (/api/*).
// ALL authentication, XP, rank, quiz grading, exam gating, coding execution,
// achievement evaluation, leaderboard, and PDF generation logic lives in Python.

// Same-origin when served directly by Python backend (http://127.0.0.1:8000/),
// and explicit localhost API target when opened from Vite (5173), VS Code Live Server (5500),
// Chrome/Edge, or direct file:// inspection.
const API_BASE =
  typeof window !== 'undefined' && window.location.port === '8000'
    ? ''
    : 'http://127.0.0.1:8000';

const TOKEN_KEY = 'python_quest_token_v2';

export function getToken() {
  return sessionStorage.getItem(TOKEN_KEY) || localStorage.getItem(TOKEN_KEY) || '';
}

export function saveToken(token, rememberMe = true) {
  if (rememberMe) {
    localStorage.setItem(TOKEN_KEY, token);
    sessionStorage.removeItem(TOKEN_KEY);
  } else {
    sessionStorage.setItem(TOKEN_KEY, token);
    localStorage.removeItem(TOKEN_KEY);
  }
}

export function clearToken() {
  localStorage.removeItem(TOKEN_KEY);
  sessionStorage.removeItem(TOKEN_KEY);
}

async function request(path, { method = 'GET', body = null, auth = true, timeoutMs = 12000 } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (auth) {
    const token = getToken();
    if (token) headers.Authorization = `Bearer ${token}`;
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(`${API_BASE}${path}`, {
      method,
      headers,
      body: body !== null ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    });
    const text = await res.text();
    let data = {};
    if (text) {
      try {
        data = JSON.parse(text);
      } catch {
        throw new Error(`Invalid response from Python server (${res.status}).`);
      }
    }
    if (!res.ok) {
      const err = new Error(data.error || `Request failed (${res.status})`);
      err.status = res.status;
      throw err;
    }
    return data;
  } catch (err) {
    if (err.name === 'AbortError') {
      throw new Error('Request timed out waiting for the Python backend. Please click again.');
    }
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

export const pyApi = {
  health: () => request('/api/health', { auth: false }),
  getMeta: () => request('/api/meta', { auth: false }),

  register: (payload) => request('/api/auth/register', { method: 'POST', body: payload, auth: false }),
  login: (payload) => request('/api/auth/login', { method: 'POST', body: payload, auth: false }),
  logout: () => request('/api/auth/logout', { method: 'POST' }),
  me: () => request('/api/auth/me'),
  recoveryHint: (username) => request('/api/auth/hint', { method: 'POST', body: { username }, auth: false }),
  resetPassword: (username, newPassword) => request('/api/auth/reset', { method: 'POST', body: { username, newPassword }, auth: false }),

  saveCharacter: (character) => request('/api/character', { method: 'POST', body: { character } }),
  markScrollRead: (kingdomId, levelNumber) => request('/api/scroll/read', { method: 'POST', body: { kingdomId, levelNumber } }),

  startQuiz: (kingdomId, levelNumber) => request('/api/quiz/start', { method: 'POST', body: { kingdomId, levelNumber } }),
  answerQuiz: (kingdomId, levelNumber, questionId, selectedText) =>
    request('/api/quiz/answer', { method: 'POST', body: { kingdomId, levelNumber, questionId, selectedText } }),
  completeLevel: (kingdomId, levelNumber) => request('/api/level/complete', { method: 'POST', body: { kingdomId, levelNumber } }),

  startExam: (kingdomId, milestoneId) => request('/api/exam/start', { method: 'POST', body: { kingdomId, milestoneId } }),
  submitExam: (kingdomId, milestoneId, answers) =>
    request('/api/exam/submit', { method: 'POST', body: { kingdomId, milestoneId, answers } }),

  runArenaCode: (code, stdinLines = []) => request('/api/arena/run', { method: 'POST', body: { code, stdinLines } }),
  submitArenaChallenge: (challengeId, code) => request('/api/arena/submit', { method: 'POST', body: { challengeId, code } }),

  getPdfUrl: (kingdomId, milestoneId, mode = 'preview') =>
    `${API_BASE}/api/pdf/${encodeURIComponent(kingdomId)}/${encodeURIComponent(milestoneId)}?mode=${mode}&token=${encodeURIComponent(getToken())}`,
};
