import React, { useEffect, useState } from 'react';
import {
  X, CheckCircle2, XCircle, FileDown, Eye,
  RotateCcw, Scroll, Sparkles, ArrowRight, Trophy, Lock
} from 'lucide-react';
import { pyApi } from '../services/api.js';
import { OrnateCrest, TreasureChestArt } from './OrnateCrest.jsx';
import { audioEngine } from '../services/audio.js';

// Thin UI shell: Exam shuffling, strict 10/10 grading, reward unlocking, and PDF generation
// ALL execute strictly on the Python 3 backend (/api/exam/* and /api/pdf/*).
export function MilestoneExamModal({ kingdom, milestone, playerName, onStateSync, onReviseLevel, onClose }) {
  const [questions, setQuestions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [idx, setIdx] = useState(0);
  const [answers, setAnswers] = useState({}); // { [q.id]: selectedText }
  const [phase, setPhase] = useState('exam'); // 'exam' | 'result'
  const [result, setResult] = useState(null);
  const [chestOpen, setChestOpen] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  const [busy, setBusy] = useState(false);

  const loadExam = async () => {
    setLoading(true);
    setBusy(false);
    setError('');
    setShowPreview(false);
    setChestOpen(false);
    try {
      const data = await pyApi.startExam(kingdom.id, milestone.id);
      setQuestions(data.questions || []);
      setAnswers({});
      setIdx(0);
      setResult(null);
      setPhase('exam');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
      setBusy(false);
    }
  };

  useEffect(() => {
    loadExam();
  }, [kingdom.id, milestone.id]);

  const currentQ = questions[idx];
  const allAnswered = questions.length > 0 && questions.every((q) => answers[q.id] !== undefined);

  const handleSubmitExam = async () => {
    audioEngine.unlockFromGesture();
    setBusy(true);
    setError('');
    try {
      const data = await pyApi.submitExam(kingdom.id, milestone.id, answers);
      setResult(data.result);
      onStateSync(data);
      if (data.result.passed) {
        audioEngine.playRewardUnlock();
        setTimeout(() => setChestOpen(true), 250);
      } else {
        audioEngine.playWrong();
      }
      setPhase('result');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const previewUrl = pyApi.getPdfUrl(kingdom.id, milestone.id, 'preview');
  const downloadUrl = pyApi.getPdfUrl(kingdom.id, milestone.id, 'download');

  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 85, background: 'rgba(5,3,12,0.9)', backdropFilter: 'blur(12px)', display: 'grid', placeItems: 'center', padding: 16, overflowY: 'auto' }}>
      <div className={`rpg-panel ${result?.passed && phase === 'result' ? 'rpg-panel-gold' : ''}`} style={{ width: '100%', maxWidth: 880, maxHeight: '90vh', overflowY: 'auto', padding: '26px 28px', position: 'relative' }}>
        <OrnateCrest position="top" color={result?.passed && phase === 'result' ? '#f5c156' : kingdom.accent} />

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, marginBottom: 18 }}>
          <div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 6 }}>
              <span className="rpg-badge rpg-badge-gold">Milestone Examination</span>
              <span className="rpg-badge rpg-badge-rose">Strict {milestone.requiredScore}/{milestone.requiredScore} Required</span>
            </div>
            <h2 className="font-display" style={{ margin: 0, fontSize: 'clamp(1.3rem, 2.8vw, 1.8rem)' }}>
              {kingdom.name} — {milestone.title}
            </h2>
          </div>
          <button type="button" className="btn-ghost" onClick={() => { audioEngine.playClick(); onClose(); }} style={{ padding: '7px 13px', fontSize: '0.78rem' }}>
            <X size={15} /> Close
          </button>
        </div>

        {loading && <div style={{ padding: 36, textAlign: 'center', color: 'var(--text-secondary)' }}>Summoning 10-question exam from Python backend...</div>}
        {error && <div style={{ padding: 14, borderRadius: 10, background: 'rgba(244,63,94,0.16)', color: '#fecdd3', marginBottom: 14 }}>{error}</div>}

        {!loading && phase === 'exam' && currentQ && (
          <div>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 18 }}>
              {questions.map((q, qi) => {
                const answered = answers[q.id] !== undefined;
                const active = qi === idx;
                return (
                  <button key={q.id} type="button" onClick={() => { audioEngine.playClick(); setIdx(qi); }} style={{ width: 36, height: 36, borderRadius: 10, border: `1.5px solid ${active ? '#f5c156' : answered ? '#38f2d8' : 'rgba(167,139,250,0.3)'}`, background: active ? 'rgba(245,193,86,0.22)' : answered ? 'rgba(20,184,166,0.18)' : 'rgba(8,6,18,0.75)', color: active ? '#fde047' : answered ? '#99f6e4' : 'var(--text-muted)', fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '0.84rem', cursor: 'pointer' }}>
                    {qi + 1}
                  </button>
                );
              })}
            </div>

            <div className="rpg-card" style={{ padding: '20px 22px', marginBottom: 18 }}>
              <div style={{ fontSize: '0.72rem', color: 'var(--gold-300)', letterSpacing: '0.1em', textTransform: 'uppercase', marginBottom: 8 }}>
                Exam Question {idx + 1} of {questions.length}
              </div>
              <pre style={{ margin: '0 0 18px', whiteSpace: 'pre-wrap', fontFamily: 'var(--font-sans)', fontSize: '1.1rem', fontWeight: 600, lineHeight: 1.55, color: '#fff' }}>
                {currentQ.question}
              </pre>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 11 }}>
                {currentQ.options.map((optText, oi) => {
                  const selected = answers[currentQ.id] === optText;
                  return (
                    <button key={oi} type="button" onClick={() => { audioEngine.playClick(); setAnswers((p) => ({ ...p, [currentQ.id]: optText })); }} style={{ display: 'flex', alignItems: 'center', gap: 11, padding: '13px 15px', borderRadius: 12, border: `1.5px solid ${selected ? '#f5c156' : 'rgba(167,139,250,0.3)'}`, background: selected ? 'rgba(245,193,86,0.16)' : 'rgba(7,5,16,0.78)', color: '#fff', textAlign: 'left', cursor: 'pointer', fontFamily: 'inherit', fontSize: '0.92rem' }}>
                      <span className="font-display" style={{ width: 28, height: 28, borderRadius: '50%', flexShrink: 0, display: 'grid', placeItems: 'center', background: selected ? '#f5c156' : 'rgba(139,92,246,0.28)', color: selected ? '#1c1003' : '#fff', fontSize: '0.78rem', fontWeight: 700 }}>
                        {['A', 'B', 'C', 'D'][oi]}
                      </span>
                      <span style={{ fontFamily: optText.includes('(') || optText.includes('{') || optText.includes('[') ? 'var(--font-mono)' : 'inherit', fontSize: '0.88rem' }}>{optText}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
              <button className="btn-ghost" disabled={idx === 0} onClick={() => setIdx((i) => i - 1)}>Previous</button>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{Object.keys(answers).length} / {questions.length} answered</div>
              {idx + 1 < questions.length ? (
                <button className="btn-arcane" onClick={() => setIdx((i) => i + 1)}>Next <ArrowRight size={15} /></button>
              ) : (
                <button className="btn-gold" disabled={!allAnswered || busy} onClick={handleSubmitExam}>
                  <Trophy size={15} /> {busy ? 'Grading in Python...' : 'Submit Examination'}
                </button>
              )}
            </div>
          </div>
        )}

        {phase === 'result' && result?.passed && (
          <div style={{ textAlign: 'center', padding: '12px 6px' }}>
            <TreasureChestArt open={chestOpen} size={175} glowing />
            <div className="rpg-badge rpg-badge-cyan" style={{ marginTop: 8 }}><Sparkles size={13} /> Reward Unlocked • Score 10 / 10!</div>
            <h3 className="font-display text-gradient-gold" style={{ fontSize: '2rem', margin: '10px 0 8px' }}>Mastery Verified!</h3>
            <p style={{ color: 'var(--text-secondary)', maxWidth: 520, margin: '0 auto 20px', lineHeight: 1.6 }}>
              Incredible work, <strong style={{ color: '#fff' }}>{playerName}</strong>! Graded strictly by Python, you unlocked <strong>{milestone.rewardTitle}</strong>
              {result.xpAwarded > 0 ? <> plus <strong>+{result.xpAwarded} bonus XP</strong>!</> : '.'}
            </p>
            <div style={{ display: 'flex', justifyContent: 'center', gap: 12, flexWrap: 'wrap', marginBottom: 18 }}>
              <a className="btn-gold" href={downloadUrl} download style={{ textDecoration: 'none' }} onClick={() => audioEngine.playCorrect()}>
                <FileDown size={16} /> Download Python PDF
              </a>
              <button className="btn-arcane" onClick={() => { audioEngine.playClick(); setShowPreview(true); }}>
                <Eye size={16} /> Preview PDF Inside App
              </button>
            </div>
            {showPreview && (
              <div style={{ marginTop: 14, borderRadius: 14, overflow: 'hidden', border: '1px solid var(--border-gold)', background: '#111' }}>
                <iframe title="Python PDF Preview" src={previewUrl} style={{ width: '100%', height: 440, border: 'none', display: 'block' }} />
              </div>
            )}
          </div>
        )}

        {phase === 'result' && result && !result.passed && (
          <div>
            <div className="rpg-card" style={{ padding: 20, display: 'flex', flexWrap: 'wrap', gap: 18, alignItems: 'center', borderColor: 'rgba(251,113,133,0.55)', marginBottom: 18 }}>
              <TreasureChestArt open={false} size={96} glowing={false} />
              <div style={{ flex: 1, minWidth: 230 }}>
                <div className="rpg-badge rpg-badge-rose" style={{ marginBottom: 6 }}><Lock size={12} /> Reward Remains Locked</div>
                <h3 className="font-display" style={{ margin: '0 0 6px', fontSize: '1.5rem' }}>
                  Score: <span style={{ color: '#fda4af' }}>{result.score} / {result.total}</span> (Need 10/10)
                </h3>
                <p style={{ margin: 0, fontSize: '0.86rem', color: 'var(--text-secondary)', lineHeight: 1.55 }}>
                  Strict 10/10 mastery is enforced by Python before unlocking this PDF Tome. None of your completed levels or XP were lost!
                </p>
              </div>
              <button className="btn-gold" onClick={loadExam}><RotateCcw size={15} /> Retry Exam</button>
            </div>

            <div className="font-display" style={{ fontSize: '0.95rem', color: 'var(--gold-300)', marginBottom: 10 }}>
              Review Incorrect Answers ({result.wrongItems.length})
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {result.wrongItems.map((w) => {
                const lvlObj = kingdom.levels.find((l) => l.number === w.suggestedLevel?.number);
                return (
                  <div key={w.num} className="rpg-card" style={{ padding: '14px 16px', borderColor: 'rgba(251,113,133,0.32)' }}>
                    <div style={{ fontSize: '0.88rem', fontWeight: 700, color: '#fff', marginBottom: 6 }}>Q{w.num}: {w.question}</div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, fontSize: '0.8rem', marginBottom: 6 }}>
                      <span style={{ color: '#fda4af', display: 'inline-flex', alignItems: 'center', gap: 4 }}><XCircle size={14} /> Your answer: {w.chosenText}</span>
                      <span style={{ color: '#38f2d8', display: 'inline-flex', alignItems: 'center', gap: 4 }}><CheckCircle2 size={14} /> Correct: {w.correctText}</span>
                    </div>
                    <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', marginBottom: 8 }}><strong>Explanation:</strong> {w.explanation}</div>
                    {lvlObj && (
                      <button type="button" className="btn-ghost" onClick={() => { onClose(); onReviseLevel(kingdom, lvlObj); }} style={{ padding: '5px 11px', fontSize: '0.74rem' }}>
                        <Scroll size={13} /> Revise Scroll: Level {lvlObj.number} — {lvlObj.title}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
