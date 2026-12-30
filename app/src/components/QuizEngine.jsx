import React, { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2, XCircle, Sparkles, ArrowRight, Scroll, Trophy, RotateCcw, AlertCircle
} from 'lucide-react';
import { pyApi } from '../services/api.js';
import { audioEngine } from '../services/audio.js';
import { OrnateCrest } from './OrnateCrest.jsx';

// Thin UI shell: quiz shuffling, answer checking, anti-XP-farming, and completion
// ALL execute strictly on the Python 3 backend (/api/quiz/* and /api/level/complete).
export function QuizEngine({ kingdom, level, onReopenScroll, onStateSync, onClose, onNextLevel }) {
  const [questions, setQuestions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [index, setIndex] = useState(0);
  const [selectedText, setSelectedText] = useState(null);
  const [hoveredIdx, setHoveredIdx] = useState(null);
  const [checkResult, setCheckResult] = useState(null); // returned by Python!
  const [earnedXpThisRun, setEarnedXpThisRun] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [xpPop, setXpPop] = useState(null);
  const [finished, setFinished] = useState(false);
  const [busy, setBusy] = useState(false);

  // Guard against React StrictMode double-effects & stale async responses
  const mountedRef = useRef(true);
  const loadSeqRef = useRef(0);
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const loadQuiz = async () => {
    const seq = ++loadSeqRef.current;
    setLoading(true);
    setBusy(false);
    setError('');
    try {
      const data = await pyApi.startQuiz(kingdom.id, level.number);
      if (!mountedRef.current || seq !== loadSeqRef.current) return;
      setQuestions(data.questions || []);
      setIndex(0);
      setSelectedText(null);
      setHoveredIdx(null);
      setCheckResult(null);
      setCorrectCount(0);
      setEarnedXpThisRun(0);
      setFinished(false);
    } catch (err) {
      if (!mountedRef.current || seq !== loadSeqRef.current) return;
      setError(err.message || 'Could not load quiz questions from Python backend.');
    } finally {
      if (mountedRef.current && seq === loadSeqRef.current) {
        setLoading(false);
        setBusy(false);
      }
    }
  };

  useEffect(() => {
    loadQuiz();
  }, [kingdom.id, level.number]);

  const currentQ = questions[index];

  const handleSelectAndCheck = async (optText) => {
    if (checkResult || busy || !currentQ) return;
    audioEngine.unlockFromGesture();
    setError('');
    setSelectedText(optText);
    setBusy(true);
    try {
      const data = await pyApi.answerQuiz(kingdom.id, level.number, currentQ.id, optText);
      if (!mountedRef.current) return;
      if (!data || !data.result) {
        throw new Error('Unexpected empty answer response from Python backend.');
      }
      const res = data.result;
      setCheckResult(res);
      onStateSync(data);
      if (res.isCorrect) {
        audioEngine.playCorrect();
        setCorrectCount((c) => c + 1);
        if (res.xpAwarded > 0) {
          setEarnedXpThisRun((x) => x + res.xpAwarded);
          setXpPop(`+${res.xpAwarded} XP`);
          setTimeout(() => {
            if (mountedRef.current) setXpPop(null);
          }, 1500);
        }
      } else {
        audioEngine.playWrong();
      }
    } catch (err) {
      if (!mountedRef.current) return;
      setSelectedText(null);
      setError(err.message || 'Could not verify your answer. Please try clicking an option again.');
      audioEngine.playWrong();
    } finally {
      if (mountedRef.current) setBusy(false);
    }
  };

  const handleContinue = async () => {
    if (busy) return;
    audioEngine.playClick();
    setError('');
    if (index + 1 < questions.length) {
      setIndex((i) => i + 1);
      setSelectedText(null);
      setHoveredIdx(null);
      setCheckResult(null);
      setBusy(false);
    } else {
      setBusy(true);
      try {
        const data = await pyApi.completeLevel(kingdom.id, level.number);
        if (!mountedRef.current) return;
        onStateSync(data);
        if (data.result?.xpAwarded > 0) setEarnedXpThisRun((x) => x + data.result.xpAwarded);
        audioEngine.playLevelComplete();
        setFinished(true);
      } catch (err) {
        if (!mountedRef.current) return;
        setError(err.message || 'Could not mark level complete. Please try again.');
      } finally {
        if (mountedRef.current) setBusy(false);
      }
    }
  };

  if (loading) {
    return (
      <div className="rpg-panel" style={{ padding: 40, textAlign: 'center', color: 'var(--text-secondary)' }}>
        Loading quiz from Python server...
      </div>
    );
  }

  if (error && !currentQ) {
    return (
      <div className="rpg-panel" style={{ padding: 32, textAlign: 'center', color: '#fecdd3', display: 'flex', flexDirection: 'column', gap: 14, alignItems: 'center' }}>
        <div>{error}</div>
        <button type="button" className="btn-arcane" onClick={loadQuiz}>Retry Loading Quiz</button>
      </div>
    );
  }

  if (finished) {
    return (
      <div className="rpg-panel rpg-panel-gold animate-fade-up" style={{ padding: '36px 28px', textAlign: 'center' }}>
        <OrnateCrest position="top" color="#f5c156" />
        <OrnateCrest position="bottom" color="#f5c156" />
        <div style={{ width: 82, height: 82, margin: '0 auto 14px', borderRadius: '50%', display: 'grid', placeItems: 'center', background: 'radial-gradient(circle, rgba(245,193,86,0.45), #1a1233 70%)', border: '2px solid #f5c156', boxShadow: '0 0 32px rgba(245,193,86,0.5)' }}>
          <Trophy size={40} color="#fde047" />
        </div>
        <div className="rpg-badge rpg-badge-cyan" style={{ marginBottom: 8 }}>Level {level.number} Complete!</div>
        <h2 className="font-display text-gradient-gold" style={{ margin: '4px 0 8px', fontSize: '2rem' }}>{level.title}</h2>
        <p style={{ color: 'var(--text-secondary)', margin: '0 auto 20px', maxWidth: 460 }}>
          You answered <strong style={{ color: '#fff' }}>{correctCount} / {questions.length}</strong> questions correctly on this run
          {earnedXpThisRun > 0 ? <> and earned <strong style={{ color: 'var(--gold-300)' }}>+{earnedXpThisRun} XP</strong>!</> : <> (bonus XP already claimed earlier).</>}
        </p>
        <div style={{ display: 'flex', justifyContent: 'center', gap: 12, flexWrap: 'wrap' }}>
          <button className="btn-ghost" onClick={loadQuiz}><RotateCcw size={15} /> Practice Again</button>
          <button className="btn-ghost" onClick={onReopenScroll}><Scroll size={15} /> Review Scroll</button>
          {onNextLevel ? (
            <button className="btn-gold" onClick={onNextLevel}>Next Level <ArrowRight size={16} /></button>
          ) : (
            <button className="btn-arcane" onClick={onClose}>Back to Kingdom</button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="rpg-panel animate-fade-up" style={{ padding: '26px 26px', position: 'relative' }}>
      <OrnateCrest position="top" color={kingdom.accent} />
      <OrnateCrest position="bottom" color={kingdom.accent} />

      {xpPop && (
        <div className="animate-xp-float font-display" style={{ position: 'absolute', top: '28%', left: '50%', fontSize: '1.8rem', fontWeight: 800, color: '#fde047', textShadow: '0 0 18px rgba(245,193,86,0.9)', pointerEvents: 'none', zIndex: 20 }}>
          {xpPop}
        </div>
      )}

      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 10, marginBottom: 16 }}>
        <div>
          <div style={{ fontSize: '0.72rem', color: kingdom.accent, letterSpacing: '0.1em', fontWeight: 700, textTransform: 'uppercase' }}>
            {kingdom.name} • Level {level.number}: {level.title}
          </div>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginTop: 4, flexWrap: 'wrap' }}>
            <span className="rpg-badge">Question {index + 1} / {questions.length}</span>
            <span className="rpg-badge rpg-badge-gold">+{currentQ.xp || 25} XP</span>
            <span className="rpg-badge rpg-badge-cyan">{currentQ.difficulty}</span>
            {currentQ.alreadyClaimed && !checkResult && (
              <span className="rpg-badge" style={{ fontSize: '0.66rem', color: 'var(--text-muted)' }}>XP Already Claimed</span>
            )}
          </div>
        </div>
        <button className="btn-ghost" onClick={onReopenScroll} style={{ padding: '7px 13px', fontSize: '0.76rem' }}>
          <Scroll size={14} /> Read Scroll
        </button>
      </div>

      <div className="rpg-progress-track" style={{ height: 7, marginBottom: 22 }}>
        <div className="rpg-progress-fill" style={{ width: `${Math.round(((index + (checkResult ? 1 : 0)) / questions.length) * 100)}%` }} />
      </div>

      {error && (
        <div style={{ marginBottom: 14, padding: '11px 14px', borderRadius: 12, background: 'rgba(244,63,94,0.16)', border: '1px solid rgba(251,113,133,0.5)', color: '#fecdd3', fontSize: '0.84rem', display: 'flex', alignItems: 'center', gap: 8 }}>
          <AlertCircle size={16} style={{ flexShrink: 0 }} />
          <span>{error}</span>
        </div>
      )}

      <pre style={{ margin: '0 0 20px', whiteSpace: 'pre-wrap', fontFamily: 'var(--font-sans)', fontSize: 'clamp(1.02rem, 2vw, 1.2rem)', fontWeight: 600, lineHeight: 1.55, color: '#fff' }}>
        {currentQ.question}
      </pre>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 12 }}>
        {currentQ.options.map((optText, oi) => {
          const isSelected = selectedText === optText;
          const isCorrectOpt = checkResult && checkResult.correctText === optText;
          const isHovered = !checkResult && !busy && hoveredIdx === oi;
          let border = isHovered ? 'rgba(196,181,253,0.85)' : isSelected ? '#f5c156' : 'rgba(167,139,250,0.32)';
          let bg = isHovered ? 'rgba(139,92,246,0.22)' : isSelected ? 'rgba(245,193,86,0.14)' : 'rgba(10,7,24,0.75)';
          if (checkResult) {
            if (isCorrectOpt) {
              border = '#38f2d8';
              bg = 'rgba(20,184,166,0.18)';
            } else if (isSelected && !checkResult.isCorrect) {
              border = '#fb7185';
              bg = 'rgba(244,63,94,0.2)';
            }
          }
          return (
            <button
              key={`${currentQ.id}-${oi}`}
              type="button"
              data-no-click-sfx="true"
              disabled={Boolean(checkResult) || busy}
              onMouseEnter={() => setHoveredIdx(oi)}
              onMouseLeave={() => setHoveredIdx(null)}
              onClick={() => handleSelectAndCheck(optText)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 12,
                padding: '14px 16px',
                borderRadius: 14,
                border: `1.5px solid ${border}`,
                background: bg,
                color: '#f5f2ff',
                textAlign: 'left',
                cursor: checkResult || busy ? 'default' : 'pointer',
                opacity: busy && !isSelected ? 0.65 : 1,
                fontSize: '0.94rem',
                fontFamily: 'inherit',
                transition: 'border-color 0.16s ease, background 0.16s ease, transform 0.14s ease',
                transform: isHovered ? 'translateY(-1px)' : 'none',
                boxShadow: isHovered ? '0 6px 18px rgba(139,92,246,0.25)' : 'none',
              }}
            >
              <span className="font-display" style={{ width: 30, height: 30, borderRadius: '50%', flexShrink: 0, display: 'grid', placeItems: 'center', background: isCorrectOpt ? '#14b8a6' : checkResult && isSelected ? '#e11d48' : isSelected ? '#f5c156' : 'rgba(139,92,246,0.25)', color: isSelected && !checkResult ? '#1c1003' : '#fff', fontSize: '0.8rem', fontWeight: 700 }}>
                {['A', 'B', 'C', 'D'][oi]}
              </span>
              <span style={{ flex: 1, fontFamily: optText.includes('(') || optText.includes('[') || optText.includes('{') ? 'var(--font-mono)' : 'inherit', fontSize: '0.9rem' }}>
                {optText}
              </span>
              {busy && isSelected && <span style={{ fontSize: '0.72rem', color: 'var(--gold-300)' }}>Checking...</span>}
              {isCorrectOpt && <CheckCircle2 size={18} color="#38f2d8" />}
              {checkResult && isSelected && !checkResult.isCorrect && <XCircle size={18} color="#fb7185" />}
            </button>
          );
        })}
      </div>

      {checkResult && (
        <div className="animate-fade-up" style={{ marginTop: 18, padding: '15px 18px', borderRadius: 14, background: checkResult.isCorrect ? 'rgba(20,184,166,0.14)' : 'rgba(244,63,94,0.14)', border: `1px solid ${checkResult.isCorrect ? 'rgba(56,242,216,0.55)' : 'rgba(251,113,133,0.55)'}`, display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 14 }}>
          <div style={{ flex: 1, minWidth: 220 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 7, fontWeight: 700, color: checkResult.isCorrect ? '#38f2d8' : '#fda4af', marginBottom: 4 }}>
              {checkResult.isCorrect ? (
                <><Sparkles size={16} /> Correct! {checkResult.xpAwarded > 0 ? `+${checkResult.xpAwarded} XP earned!` : 'Mastery verified (no repeat XP).'}</>
              ) : (
                <><XCircle size={16} /> Not quite right — 0 XP awarded</>
              )}
            </div>
            <div style={{ fontSize: '0.88rem', color: 'var(--text-primary)', lineHeight: 1.55 }}>
              <strong>Explanation:</strong> {checkResult.explanation}
            </div>
          </div>
          <button type="button" disabled={busy} className={checkResult.isCorrect ? 'btn-gold' : 'btn-arcane'} onClick={handleContinue}>
            {index + 1 < questions.length ? <>Next Question <ArrowRight size={15} /></> : <>Complete Level <Trophy size={15} /></>}
          </button>
        </div>
      )}
    </div>
  );
}
