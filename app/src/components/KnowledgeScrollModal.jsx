import React, { useRef, useState } from 'react';
import { X, ArrowRight, Scroll, AlertTriangle, CheckCircle2, Sparkles, BookOpen } from 'lucide-react';
import { audioEngine } from '../services/audio.js';
import { QuizEngine } from './QuizEngine.jsx';

// STRICT PART 5 SEQUENCE:
// Step 1: Magical Knowledge Scroll opens (quiz CANNOT appear yet).
// Step 2: Player scrolls & reads the complete scroll.
// Step 3: Player explicitly clicks NEXT button.
// Step 4: Scroll transitions away and QuizEngine appears!

export function KnowledgeScrollModal({
  kingdom,
  level,
  onScrollRead,
  onStateSync,
  onClose,
  onNextLevel,
  initialPhase = 'scroll',
}) {
  const [phase, setPhase] = useState(initialPhase); // 'scroll' | 'transition' | 'quiz'
  const [readPct, setReadPct] = useState(0);
  const bodyRef = useRef(null);

  const handleScrollTrack = () => {
    const el = bodyRef.current;
    if (!el) return;
    const maxScroll = el.scrollHeight - el.clientHeight;
    if (maxScroll <= 10) {
      setReadPct(100);
      return;
    }
    const pct = Math.min(100, Math.round((el.scrollTop / maxScroll) * 100));
    setReadPct((prev) => Math.max(prev, pct));
  };

  const handleNextToQuiz = () => {
    audioEngine.playScrollOpen();
    onScrollRead?.(kingdom.id, level.number);
    setPhase('transition');
    setTimeout(() => {
      setPhase('quiz');
    }, 320);
  };

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 80,
        background: 'rgba(5, 3, 12, 0.88)',
        backdropFilter: 'blur(10px)',
        display: 'grid',
        placeItems: 'center',
        padding: '16px',
        overflowY: 'auto',
      }}
    >
      <div style={{ width: '100%', maxWidth: 860, position: 'relative' }}>
        {/* Close button */}
        <button
          type="button"
          onClick={() => { audioEngine.playClick(); onClose(); }}
          aria-label="Close level"
          className="btn-ghost"
          style={{
            position: 'absolute',
            top: -46,
            right: 0,
            padding: '7px 14px',
            fontSize: '0.78rem',
            zIndex: 10,
          }}
        >
          <X size={15} /> Close
        </button>

        {/* PHASE 1: ANCIENT MAGICAL PARCHMENT SCROLL */}
        {(phase === 'scroll' || phase === 'transition') && (
          <div
            className="parchment-outer"
            style={{
              opacity: phase === 'transition' ? 0 : 1,
              transform: phase === 'transition' ? 'scaleY(0.2) translateY(-20px)' : 'scaleY(1)',
              transition: 'opacity 0.3s ease, transform 0.3s ease',
              maxHeight: '84vh',
              display: 'flex',
              flexDirection: 'column',
            }}
          >
            <div className="parchment-roller" />

            {/* Scroll Header */}
            <div style={{ padding: '18px 28px 12px', borderBottom: '1px solid rgba(125,83,36,0.35)', display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.72rem', fontWeight: 700, letterSpacing: '0.14em', color: '#7a2f1d', textTransform: 'uppercase' }}>
                  <Scroll size={14} /> {kingdom.name} • Level {level.number} • {level.difficulty}
                </div>
                <h2 className="font-display" style={{ margin: '4px 0 0', fontSize: 'clamp(1.3rem, 2.8vw, 1.8rem)', color: '#2a1c0e' }}>
                  {level.title}
                </h2>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span style={{ fontSize: '0.72rem', fontWeight: 700, color: '#5c3818', background: 'rgba(139,90,43,0.16)', padding: '4px 10px', borderRadius: 99, border: '1px solid rgba(125,83,36,0.35)' }}>
                  Scroll Read: {readPct || 10}%
                </span>
              </div>
            </div>

            {/* Scrollable Parchment Body */}
            <div
              ref={bodyRef}
              onScroll={handleScrollTrack}
              className="scroll-parchment-body"
              style={{
                padding: '20px 30px 26px',
                overflowY: 'auto',
                flex: 1,
                display: 'flex',
                flexDirection: 'column',
                gap: 18,
              }}
            >
              {/* Objective Seal */}
              <div style={{ padding: '12px 16px', borderRadius: 10, background: 'rgba(122,47,29,0.08)', borderLeft: '4px solid #7a2f1d' }}>
                <div style={{ fontSize: '0.72rem', fontWeight: 800, color: '#7a2f1d', letterSpacing: '0.1em', textTransform: 'uppercase' }}>Learning Objective</div>
                <div className="font-scroll" style={{ fontSize: '1.16rem', fontWeight: 600, color: '#2a1c0e', marginTop: 2 }}>
                  {level.objective}
                </div>
              </div>

              {/* Educational Sections */}
              {level.scroll.sections.map((sec, i) => (
                <div key={i}>
                  <h3 className="font-display" style={{ margin: '0 0 6px', fontSize: '1rem', color: '#5c2d12', display: 'flex', alignItems: 'center', gap: 7 }}>
                    <BookOpen size={15} /> {sec.heading}
                  </h3>
                  <p className="font-scroll" style={{ margin: 0, fontSize: '1.18rem', lineHeight: 1.72, color: '#2d1e0f' }}>
                    {sec.body}
                  </p>
                </div>
              ))}

              {/* Syntax Slab */}
              {level.scroll.syntax && (
                <div>
                  <div style={{ fontSize: '0.72rem', fontWeight: 800, color: '#5c2d12', letterSpacing: '0.1em', textTransform: 'uppercase', marginBottom: 6 }}>
                    Sacred Syntax
                  </div>
                  <pre className="parchment-code" style={{ margin: 0, borderColor: '#8b5cf6' }}>
                    <code>{level.scroll.syntax}</code>
                  </pre>
                </div>
              )}

              {/* Code Examples + Outputs */}
              {level.scroll.examples?.map((ex, i) => (
                <div key={i}>
                  <div style={{ fontSize: '0.74rem', fontWeight: 800, color: '#5c2d12', letterSpacing: '0.1em', textTransform: 'uppercase', marginBottom: 6 }}>
                    {ex.title || 'Example Spell'}
                  </div>
                  <div className="parchment-code">
                    <pre style={{ margin: 0 }}><code>{ex.code}</code></pre>
                    {ex.output && (
                      <div style={{ marginTop: 10, paddingTop: 9, borderTop: '1px dashed rgba(167,139,250,0.4)' }}>
                        <span style={{ fontSize: '0.68rem', fontWeight: 700, color: '#38f2d8', letterSpacing: '0.08em' }}>EXPECTED OUTPUT:</span>
                        <pre style={{ margin: '4px 0 0', color: '#99f6e4' }}><code>{ex.output}</code></pre>
                      </div>
                    )}
                  </div>
                </div>
              ))}

              {/* Common Mistake Warning */}
              {level.scroll.pitfall && (
                <div style={{ padding: '12px 16px', borderRadius: 10, background: 'rgba(185,28,28,0.09)', border: '1px solid rgba(153,27,27,0.35)', display: 'flex', gap: 10, alignItems: 'flex-start' }}>
                  <AlertTriangle size={18} color="#991b1b" style={{ flexShrink: 0, marginTop: 2 }} />
                  <div>
                    <div style={{ fontSize: '0.72rem', fontWeight: 800, color: '#7f1d1d', textTransform: 'uppercase', letterSpacing: '0.08em' }}>Common Mistake to Avoid</div>
                    <div className="font-scroll" style={{ fontSize: '1.08rem', color: '#450a0a', lineHeight: 1.55 }}>{level.scroll.pitfall}</div>
                  </div>
                </div>
              )}

              {/* Pro Tip & Real-World Insight */}
              {(level.scroll.proTip || level.scroll.realWorld) && (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 10 }}>
                  {level.scroll.proTip && (
                    <div style={{ padding: '11px 14px', borderRadius: 10, background: 'rgba(180,83,9,0.1)', border: '1px solid rgba(180,83,9,0.34)' }}>
                      <div style={{ fontSize: '0.7rem', fontWeight: 800, color: '#92400e', textTransform: 'uppercase', letterSpacing: '0.08em' }}>Pro Tip</div>
                      <div className="font-scroll" style={{ fontSize: '1.03rem', color: '#451a03', lineHeight: 1.48, marginTop: 2 }}>{level.scroll.proTip}</div>
                    </div>
                  )}
                  {level.scroll.realWorld && (
                    <div style={{ padding: '11px 14px', borderRadius: 10, background: 'rgba(76,29,149,0.08)', border: '1px solid rgba(76,29,149,0.3)' }}>
                      <div style={{ fontSize: '0.7rem', fontWeight: 800, color: '#4c1d95', textTransform: 'uppercase', letterSpacing: '0.08em' }}>Real-World Use</div>
                      <div className="font-scroll" style={{ fontSize: '1.03rem', color: '#2e1065', lineHeight: 1.48, marginTop: 2 }}>{level.scroll.realWorld}</div>
                    </div>
                  )}
                </div>
              )}

              {/* Revision Takeaways */}
              {level.scroll.takeaways?.length > 0 && (
                <div style={{ padding: '12px 16px', borderRadius: 10, background: 'rgba(15,118,110,0.09)', border: '1px solid rgba(15,118,110,0.32)' }}>
                  <div style={{ fontSize: '0.72rem', fontWeight: 800, color: '#115e59', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 6 }}>
                    Revision Notes &amp; Key Takeaways
                  </div>
                  <ul style={{ margin: 0, paddingLeft: 20, display: 'flex', flexDirection: 'column', gap: 4 }}>
                    {level.scroll.takeaways.map((t, i) => (
                      <li key={i} className="font-scroll" style={{ fontSize: '1.08rem', color: '#134e4a', lineHeight: 1.45 }}>{t}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            {/* Footer with CLEARLY VISIBLE NEXT button */}
            <div style={{ padding: '14px 26px', borderTop: '1px solid rgba(125,83,36,0.35)', background: 'rgba(218,187,130,0.55)', display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.82rem', fontWeight: 600, color: '#4d3217' }}>
                <CheckCircle2 size={16} color="#115e59" />
                Read the full scroll, then click <strong>NEXT</strong> to begin the {level.questionCount ?? level.questions?.length ?? 0}-question trial.
              </div>
              <button
                type="button"
                className="btn-gold"
                onClick={handleNextToQuiz}
                style={{ padding: '12px 28px', fontSize: '0.9rem' }}
              >
                <Sparkles size={16} /> NEXT <ArrowRight size={16} />
              </button>
            </div>

            <div className="parchment-roller parchment-roller-bottom" />
          </div>
        )}

        {/* PHASE 2: QUIZ ENGINE (ONLY mounts AFTER user clicks NEXT!) */}
        {phase === 'quiz' && (
          <QuizEngine
            kingdom={kingdom}
            level={level}
            onReopenScroll={() => { audioEngine.playScrollOpen(); setPhase('scroll'); }}
            onStateSync={onStateSync}
            onClose={onClose}
            onNextLevel={onNextLevel}
          />
        )}
      </div>
    </div>
  );
}
