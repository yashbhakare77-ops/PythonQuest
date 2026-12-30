import React, { useState } from 'react';
import { ShieldCheck, KeyRound, UserPlus, LogIn, Sparkles, ArrowLeft, Eye, EyeOff } from 'lucide-react';
import { pyApi, saveToken } from '../services/api.js';
import { audioEngine } from '../services/audio.js';
import { OrnateCrest } from './OrnateCrest.jsx';

export function AuthScreen({ stats, onAuthSuccess }) {
  const [mode, setMode] = useState('login');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [recoveryHint, setRecoveryHint] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [hintResult, setHintResult] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [busy, setBusy] = useState(false);

  const resetMessages = () => {
    setError('');
    setInfo('');
    setHintResult('');
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    audioEngine.unlockFromGesture();
    audioEngine.playClick();
    resetMessages();
    setBusy(true);
    try {
      const data = await pyApi.login({ username, password, rememberMe });
      saveToken(data.token, rememberMe);
      audioEngine.playCorrect();
      onAuthSuccess(data);
    } catch (err) {
      audioEngine.playWrong();
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    audioEngine.unlockFromGesture();
    audioEngine.playClick();
    resetMessages();
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      audioEngine.playWrong();
      return;
    }
    setBusy(true);
    try {
      const data = await pyApi.register({ username, password, recoveryHint, rememberMe });
      saveToken(data.token, rememberMe);
      audioEngine.playLevelComplete();
      onAuthSuccess(data);
    } catch (err) {
      audioEngine.playWrong();
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleLookupHint = async (e) => {
    e.preventDefault();
    audioEngine.unlockFromGesture();
    audioEngine.playClick();
    resetMessages();
    try {
      const data = await pyApi.recoveryHint(username);
      setHintResult(data.hint);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleReset = async (e) => {
    e.preventDefault();
    audioEngine.unlockFromGesture();
    audioEngine.playClick();
    resetMessages();
    setBusy(true);
    try {
      await pyApi.resetPassword(username, newPassword);
      setInfo('Password updated securely in Supabase! You can now log in.');
      setNewPassword('');
      audioEngine.playCorrect();
    } catch (err) {
      setError(err.message);
      audioEngine.playWrong();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', padding: '24px 16px', position: 'relative', zIndex: 2 }}>
      <div style={{ position: 'fixed', inset: 0, backgroundImage: 'url(./art/hero-citadel.jpg)', backgroundSize: 'cover', backgroundPosition: 'center', opacity: 0.34, filter: 'saturate(1.15)', zIndex: -1 }} />
      <div style={{ position: 'fixed', inset: 0, background: 'radial-gradient(circle at 50% 35%, rgba(19,12,42,0.5) 0%, rgba(6,5,13,0.94) 80%)', zIndex: -1 }} />

      <div style={{ width: '100%', maxWidth: 980, display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(310px, 1fr))', gap: 28, alignItems: 'center' }}>
        <div className="animate-fade-up" style={{ padding: '12px 8px' }}>
          <div className="rpg-badge rpg-badge-gold" style={{ marginBottom: 16 }}>
            <Sparkles size={13} /> Powered by Pure Python 3 Logic
          </div>
          <h1 className="font-display text-gradient-arcane" style={{ fontSize: 'clamp(2.2rem, 5vw, 3.6rem)', margin: '0 0 14px', lineHeight: 1.08, fontWeight: 800 }}>
            PYTHON QUEST
          </h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '1.02rem', lineHeight: 1.65, maxWidth: 440, margin: '0 0 24px' }}>
            Forge your hero, read ancient Knowledge Scrolls, conquer five enchanted kingdoms, pass strict 10/10 Milestone Examinations, execute real Python 3.11 code, and earn Python-generated PDF Tomes.
          </p>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 12, maxWidth: 420 }}>
            {[
              { label: `${stats?.totalKingdoms || 5} Kingdoms`, sub: `${stats?.totalLevels || 110} Learning Levels` },
              { label: `${stats?.totalMilestones || 11} Milestone Exams`, sub: 'Strict 10/10 Mastery' },
              { label: 'Pure Python PDFs', sub: 'Server-Generated Tomes' },
              { label: 'CPython 3.11 Arena', sub: 'Live Python Execution' },
            ].map((item) => (
              <div key={item.label} className="rpg-card" style={{ padding: '12px 14px' }}>
                <div className="font-display" style={{ fontSize: '0.86rem', color: 'var(--gold-300)', fontWeight: 700 }}>{item.label}</div>
                <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)', marginTop: 2 }}>{item.sub}</div>
              </div>
            ))}
          </div>
        </div>

        <div className="rpg-panel animate-fade-up" style={{ padding: '28px 26px', animationDelay: '0.08s' }}>
          <OrnateCrest position="top" />
          <OrnateCrest position="bottom" />

          <div style={{ display: 'flex', alignItems: 'flex-start', gap: 9, padding: '10px 12px', borderRadius: 12, background: 'rgba(56, 242, 216, 0.08)', border: '1px solid rgba(56, 242, 216, 0.35)', marginBottom: 18, fontSize: '0.75rem', lineHeight: 1.45, color: 'var(--cyan-300)' }}>
            <ShieldCheck size={16} style={{ flexShrink: 0, marginTop: 1 }} />
            <span>
              <strong>Python 3 + Supabase Backend Active:</strong> Authentication, profiles, activity history, exams, XP, arena execution, leaderboard, and PDF generation run strictly in Python backed by Supabase Postgres (scrypt password hashing).
            </span>
          </div>

          {mode !== 'forgot' && (
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, padding: 4, borderRadius: 99, background: 'rgba(6,5,14,0.7)', border: '1px solid rgba(167,139,250,0.25)', marginBottom: 20 }}>
              <button type="button" className={`nav-pill-btn ${mode === 'login' ? 'active' : ''}`} style={{ justifyContent: 'center', width: '100%' }} onClick={() => { audioEngine.playClick(); setMode('login'); resetMessages(); }}>
                <LogIn size={14} /> Login
              </button>
              <button type="button" className={`nav-pill-btn ${mode === 'register' ? 'active' : ''}`} style={{ justifyContent: 'center', width: '100%' }} onClick={() => { audioEngine.playClick(); setMode('register'); resetMessages(); }}>
                <UserPlus size={14} /> Create Account
              </button>
            </div>
          )}

          {error && <div style={{ padding: '10px 13px', borderRadius: 10, background: 'rgba(244,63,94,0.14)', border: '1px solid rgba(251,113,133,0.45)', color: '#fecdd3', fontSize: '0.84rem', marginBottom: 14 }}>{error}</div>}
          {info && <div style={{ padding: '10px 13px', borderRadius: 10, background: 'rgba(56,242,216,0.12)', border: '1px solid rgba(56,242,216,0.45)', color: 'var(--cyan-300)', fontSize: '0.84rem', marginBottom: 14 }}>{info}</div>}

          {mode === 'login' && (
            <form onSubmit={handleLogin} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 6 }}>Username</label>
                <input className="rpg-input" value={username} onChange={(e) => setUsername(e.target.value)} placeholder="Enter your adventurer username" autoComplete="username" required />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 6 }}>Password</label>
                <div style={{ position: 'relative' }}>
                  <input className="rpg-input" type={showPass ? 'text' : 'password'} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Enter your secret passphrase" autoComplete="current-password" required style={{ paddingRight: 42 }} />
                  <button type="button" onClick={() => setShowPass((v) => !v)} aria-label="Toggle password visibility" style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', display: 'flex' }}>
                    {showPass ? <EyeOff size={17} /> : <Eye size={17} />}
                  </button>
                </div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '0.82rem' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: 7, color: 'var(--text-secondary)', cursor: 'pointer' }}>
                  <input type="checkbox" checked={rememberMe} onChange={(e) => setRememberMe(e.target.checked)} style={{ accentColor: '#8b5cf6' }} />
                  Remember me
                </label>
                <button type="button" onClick={() => { audioEngine.playClick(); setMode('forgot'); resetMessages(); }} style={{ background: 'none', border: 'none', color: 'var(--violet-300)', cursor: 'pointer', fontSize: '0.82rem', padding: 0 }}>
                  Forgot password?
                </button>
              </div>
              <button className="btn-arcane" type="submit" disabled={busy} style={{ width: '100%', marginTop: 4 }}>
                {busy ? 'Authenticating...' : 'Enter the Realm'}
              </button>
            </form>
          )}

          {mode === 'register' && (
            <form onSubmit={handleRegister} style={{ display: 'flex', flexDirection: 'column', gap: 13 }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 6 }}>Choose Username</label>
                <input className="rpg-input" value={username} onChange={(e) => setUsername(e.target.value)} placeholder="e.g. aria_mage" minLength={3} required />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 6 }}>Create Password (min 6 chars)</label>
                <input className="rpg-input" type={showPass ? 'text' : 'password'} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Choose a strong password" minLength={6} required />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 6 }}>Confirm Password</label>
                <input className="rpg-input" type={showPass ? 'text' : 'password'} value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} placeholder="Re-enter password" minLength={6} required />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 6 }}>Recovery Hint (optional)</label>
                <input className="rpg-input" value={recoveryHint} onChange={(e) => setRecoveryHint(e.target.value)} placeholder="Helps recover your account" />
              </div>
              <button className="btn-gold" type="submit" disabled={busy} style={{ width: '100%', marginTop: 4 }}>
                {busy ? 'Creating Account...' : 'Forge Account & Begin'}
              </button>
            </form>
          )}

          {mode === 'forgot' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <button type="button" onClick={() => { audioEngine.playClick(); setMode('login'); resetMessages(); }} style={{ alignSelf: 'flex-start', display: 'inline-flex', alignItems: 'center', gap: 6, background: 'none', border: 'none', color: 'var(--violet-300)', cursor: 'pointer', padding: 0, fontSize: '0.84rem' }}>
                <ArrowLeft size={15} /> Back to Login
              </button>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <KeyRound size={18} color="#f5c156" />
                <h2 className="font-display" style={{ margin: 0, fontSize: '1.15rem' }}>Recover Account</h2>
              </div>
              <form onSubmit={handleLookupHint} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <input className="rpg-input" value={username} onChange={(e) => setUsername(e.target.value)} placeholder="Enter your username" required />
                <button className="btn-ghost" type="submit">Show Recovery Hint</button>
              </form>
              {hintResult && (
                <div style={{ padding: '10px 12px', borderRadius: 10, background: 'rgba(139,92,246,0.16)', border: '1px solid var(--border-arcane)', fontSize: '0.84rem' }}>
                  <strong>Hint:</strong> {hintResult}
                </div>
              )}
              <form onSubmit={handleReset} style={{ display: 'flex', flexDirection: 'column', gap: 10, paddingTop: 10, borderTop: '1px solid rgba(167,139,250,0.2)' }}>
                <input className="rpg-input" type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} placeholder="New password (min 6 chars)" minLength={6} required />
                <button className="btn-arcane" type="submit" disabled={busy}>Reset Password</button>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
