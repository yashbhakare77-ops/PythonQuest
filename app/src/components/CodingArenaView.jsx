import React, { useEffect, useState } from 'react';
import {
  Terminal, Play, RotateCcw, Send, CheckCircle2, XCircle,
  Sparkles, Cpu, Lightbulb, AlertCircle
} from 'lucide-react';
import { pyApi } from '../services/api.js';
import { OrnateCrest } from './OrnateCrest.jsx';
import { audioEngine } from '../services/audio.js';

// Thin UI shell: Code executes DIRECTLY on real CPython 3.11 via Python backend (/api/arena/*).
export function CodingArenaView({ profile, kingdoms, challenges, onStateSync }) {
  const [selectedId, setSelectedId] = useState(challenges[0]?.id || '');
  const challenge = challenges.find((c) => c.id === selectedId) || challenges[0];
  const [code, setCode] = useState(challenge?.starterCode || '');
  const [output, setOutput] = useState('');
  const [errorOut, setErrorOut] = useState('');
  const [runTime, setRunTime] = useState(null);
  const [running, setRunning] = useState(false);
  const [testResult, setTestResult] = useState(null);
  const [showHint, setShowHint] = useState(false);

  const completedSet = new Set(profile.completedChallenges || []);

  useEffect(() => {
    if (!challenge) return;
    setCode(challenge.starterCode);
    setOutput('');
    setErrorOut('');
    setTestResult(null);
    setRunTime(null);
    setShowHint(false);
  }, [selectedId]);

  const handleRun = async () => {
    audioEngine.unlockFromGesture();
    audioEngine.playClick();
    setRunning(true);
    setErrorOut('');
    setTestResult(null);
    try {
      const res = await pyApi.runArenaCode(code);
      setOutput(res.stdout || '(no printed output)');
      setErrorOut(res.stderr || '');
      setRunTime(res.durationMs);
      if (res.ok) audioEngine.playCorrect();
      else audioEngine.playWrong();
    } catch (err) {
      setErrorOut(err.message);
      audioEngine.playWrong();
    } finally {
      setRunning(false);
    }
  };

  const handleSubmit = async () => {
    audioEngine.unlockFromGesture();
    audioEngine.playClick();
    setRunning(true);
    setErrorOut('');
    try {
      const data = await pyApi.submitArenaChallenge(challenge.id, code);
      const res = data.result;
      setOutput(res.stdout || '(no printed output)');
      setErrorOut(res.stderr || '');
      setRunTime(res.durationMs);
      onStateSync(data);
      setTestResult({ ok: res.passed, message: res.message });
      if (res.passed) audioEngine.playLevelComplete();
      else audioEngine.playWrong();
    } catch (err) {
      setErrorOut(err.message);
      audioEngine.playWrong();
    } finally {
      setRunning(false);
    }
  };

  if (!challenge) return null;

  return (
    <div className="page-shell animate-fade-up" style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div className="rpg-panel" style={{ overflow: 'hidden', position: 'relative', padding: '20px 24px' }}>
        <OrnateCrest position="top" color="#38f2d8" />
        <div style={{ position: 'absolute', inset: 0, backgroundImage: 'url(./art/coding-tower.jpg)', backgroundSize: 'cover', backgroundPosition: 'center', opacity: 0.25 }} />
        <div style={{ position: 'relative', zIndex: 2, display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 14 }}>
          <div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 6 }}>
              <span className="rpg-badge rpg-badge-cyan"><Cpu size={12} /> Native Python 3.11 Server</span>
              <span className="rpg-badge rpg-badge-gold">{completedSet.size} / {challenges.length} Solved</span>
            </div>
            <h1 className="font-display text-gradient-arcane" style={{ margin: '0 0 4px', fontSize: 'clamp(1.5rem, 3vw, 2.2rem)' }}>
              Arcane Coding Arena
            </h1>
            <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
              Executes genuine CPython 3.11 directly on your local Python backend — instant, zero CDN delay!
            </div>
          </div>

          <div className="rpg-card" style={{ padding: '10px 14px', display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{ width: 10, height: 10, borderRadius: '50%', background: '#38f2d8', boxShadow: '0 0 10px #38f2d8' }} />
            <div style={{ fontSize: '0.76rem', color: 'var(--cyan-300)' }}>CPython 3.11 Backend Ready</div>
          </div>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(250px, 0.72fr) minmax(0, 1.8fr)', gap: 20, alignItems: 'start' }}>
        <div className="rpg-panel" style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 8, maxHeight: 620, overflowY: 'auto' }}>
          <div className="font-display" style={{ fontSize: '0.82rem', color: 'var(--gold-300)', padding: '2px 6px 6px' }}>
            Trials ({challenges.length})
          </div>
          {challenges.map((c) => {
            const k = kingdoms.find((x) => x.id === c.kingdomId);
            const active = c.id === selectedId;
            const solved = completedSet.has(c.id);
            return (
              <button key={c.id} type="button" onClick={() => { audioEngine.playClick(); setSelectedId(c.id); }} className="rpg-card" style={{ padding: '10px 12px', textAlign: 'left', cursor: 'pointer', fontFamily: 'inherit', borderColor: active ? '#38f2d8' : solved ? 'rgba(56,242,216,0.4)' : 'rgba(167,139,250,0.2)', background: active ? 'rgba(20,184,166,0.16)' : undefined, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                <div>
                  <div style={{ fontSize: '0.66rem', color: k?.accent || 'var(--violet-300)', textTransform: 'uppercase', fontWeight: 700 }}>{k?.shortName} • {c.difficulty}</div>
                  <div className="font-display" style={{ fontSize: '0.84rem', color: '#fff', fontWeight: 600 }}>{c.title}</div>
                </div>
                {solved ? <CheckCircle2 size={17} color="#38f2d8" /> : <span style={{ fontSize: '0.7rem', color: 'var(--gold-300)', fontWeight: 700 }}>+{c.xp}</span>}
              </button>
            );
          })}
        </div>

        <div className="rpg-panel" style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 10 }}>
            <div>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 6 }}>
                <span className="rpg-badge">{challenge.difficulty}</span>
                <span className="rpg-badge rpg-badge-gold">+{challenge.xp} XP</span>
                {completedSet.has(challenge.id) && <span className="rpg-badge rpg-badge-cyan"><CheckCircle2 size={11} /> Solved</span>}
              </div>
              <h2 className="font-display" style={{ margin: '0 0 6px', fontSize: '1.35rem' }}>{challenge.title}</h2>
              <p style={{ margin: 0, fontSize: '0.92rem', color: 'var(--text-secondary)', lineHeight: 1.55 }}>{challenge.prompt}</p>
            </div>
            <button className="btn-ghost" onClick={() => setShowHint((h) => !h)} style={{ padding: '7px 12px', fontSize: '0.76rem' }}>
              <Lightbulb size={14} /> {showHint ? 'Hide Hint' : 'Hint'}
            </button>
          </div>

          {showHint && (
            <div style={{ padding: '10px 14px', borderRadius: 10, background: 'rgba(245,193,86,0.1)', border: '1px solid rgba(245,193,86,0.4)', fontSize: '0.84rem', color: 'var(--gold-300)' }}>
              <strong>Hint:</strong> {challenge.hint}
            </div>
          )}

          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6, fontSize: '0.74rem', color: 'var(--text-muted)' }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}><Terminal size={13} color="#38f2d8" /> solution.py (Python 3.11)</span>
              <span>Expected output: <code className="font-mono" style={{ color: 'var(--cyan-300)' }}>{challenge.expectedOutput}</code></span>
            </div>
            <textarea
              value={code}
              onChange={(e) => setCode(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Tab') {
                  e.preventDefault();
                  const { selectionStart, selectionEnd } = e.target;
                  setCode(code.slice(0, selectionStart) + '    ' + code.slice(selectionEnd));
                  requestAnimationFrame(() => {
                    e.target.selectionStart = e.target.selectionEnd = selectionStart + 4;
                  });
                }
              }}
              spellCheck={false}
              rows={9}
              className="rpg-input font-mono"
              style={{ background: '#0a0717', color: '#f3e8ff', lineHeight: 1.65, fontSize: '0.88rem', resize: 'vertical', borderColor: 'rgba(56,242,216,0.35)' }}
            />
          </div>

          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <button className="btn-arcane" disabled={running} onClick={handleRun}><Play size={15} /> {running ? 'Running...' : 'Run Code'}</button>
            <button className="btn-gold" disabled={running} onClick={handleSubmit}><Send size={15} /> Submit &amp; Verify</button>
            <button className="btn-ghost" disabled={running} onClick={() => { audioEngine.playClick(); setCode(challenge.starterCode); setOutput(''); setErrorOut(''); setTestResult(null); }}>
              <RotateCcw size={15} /> Reset
            </button>
          </div>

          <div className="code-slab" style={{ minHeight: 96 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.7rem', color: 'var(--text-muted)', marginBottom: 6, textTransform: 'uppercase', letterSpacing: '0.08em' }}>
              <span>Console Output</span>
              {runTime !== null && <span style={{ color: 'var(--cyan-300)' }}>{runTime} ms</span>}
            </div>
            {output ? <pre style={{ margin: 0, color: '#99f6e4', whiteSpace: 'pre-wrap' }}>{output}</pre> : <span style={{ color: 'var(--text-muted)', fontStyle: 'italic' }}>Click &quot;Run Code&quot; to execute your Python 3.11 script on the backend.</span>}
            {errorOut && <pre style={{ margin: '10px 0 0', color: '#fda4af', whiteSpace: 'pre-wrap', borderTop: '1px dashed rgba(251,113,133,0.4)', paddingTop: 8 }}>{errorOut}</pre>}
          </div>

          {testResult && (
            <div className="animate-fade-up" style={{ padding: '13px 16px', borderRadius: 12, background: testResult.ok ? 'rgba(20,184,166,0.14)' : 'rgba(244,63,94,0.14)', border: `1px solid ${testResult.ok ? 'rgba(56,242,216,0.55)' : 'rgba(251,113,133,0.55)'}`, display: 'flex', gap: 10, alignItems: 'flex-start' }}>
              {testResult.ok ? <Sparkles size={18} color="#38f2d8" /> : <XCircle size={18} color="#fda4af" />}
              <pre style={{ margin: 0, whiteSpace: 'pre-wrap', fontFamily: 'var(--font-sans)', fontSize: '0.86rem', color: testResult.ok ? '#99f6e4' : '#fecdd3', lineHeight: 1.5 }}>{testResult.message}</pre>
            </div>
          )}

          <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.74rem', color: 'var(--text-muted)' }}>
            <AlertCircle size={14} />
            <span>Executed directly by your local Python 3.11 server in an isolated subprocess with a 3-second timeout (never simulated in JavaScript).</span>
          </div>
        </div>
      </div>
    </div>
  );
}
