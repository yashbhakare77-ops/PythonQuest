import React from 'react';
import {
  ArrowLeft, Lock, CheckCircle2, Scroll, Trophy,
  FileDown, Play, ShieldAlert
} from 'lucide-react';
import { OrnateCrest, TreasureChestArt } from './OrnateCrest.jsx';
import { audioEngine } from '../services/audio.js';

export function KingdomView({ kingdom, profile, onBack, onStartLevel, onStartExam, onOpenCodex }) {
  const doneCount = kingdom.completedCount || 0;
  const pct = Math.round((doneCount / kingdom.levels.length) * 100);

  return (
    <div className="page-shell animate-fade-up" style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
      <div className="rpg-panel" style={{ overflow: 'hidden', position: 'relative' }}>
        <OrnateCrest position="top" color={kingdom.accent} />
        <div style={{ position: 'absolute', inset: 0, backgroundImage: `url(${kingdom.image})`, backgroundSize: 'cover', backgroundPosition: 'center', opacity: 0.34 }} />
        <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(90deg, rgba(10,7,22,0.96) 0%, rgba(14,9,32,0.78) 60%, rgba(10,7,22,0.92) 100%)' }} />
        <div style={{ position: 'relative', zIndex: 2, padding: '24px 26px', display: 'flex', flexWrap: 'wrap', gap: 20, alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ maxWidth: 660 }}>
            <button type="button" className="btn-ghost" onClick={() => { audioEngine.playClick(); onBack(); }} style={{ padding: '6px 13px', fontSize: '0.76rem', marginBottom: 12 }}>
              <ArrowLeft size={14} /> World Map
            </button>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 8 }}>
              <span className="rpg-badge" style={{ borderColor: kingdom.accent, color: kingdom.accent }}>{kingdom.subtitle}</span>
              <span className="rpg-badge rpg-badge-gold">{kingdom.levels.length} Adaptive Levels</span>
              <span className="rpg-badge rpg-badge-cyan">{kingdom.milestones.length} Milestone Exams</span>
            </div>
            <h1 className="font-display" style={{ margin: '0 0 8px', fontSize: 'clamp(1.7rem, 3.6vw, 2.5rem)' }}>{kingdom.name}</h1>
            <p style={{ margin: 0, fontSize: '0.92rem', color: 'var(--text-secondary)', lineHeight: 1.6 }}>{kingdom.description}</p>
            <div style={{ marginTop: 10, fontSize: '0.72rem', color: 'var(--text-muted)' }}>{kingdom.sourceNote}</div>
          </div>

          <div className="rpg-card" style={{ padding: '16px 20px', minWidth: 230 }}>
            <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.08em' }}>Realm Progress</div>
            <div className="font-display" style={{ fontSize: '1.9rem', fontWeight: 800, color: kingdom.accent, margin: '2px 0 8px' }}>
              {doneCount} / {kingdom.levels.length} <span style={{ fontSize: '0.95rem', color: 'var(--text-secondary)' }}>({pct}%)</span>
            </div>
            <div className="rpg-progress-track"><div className={`rpg-progress-fill ${doneCount >= kingdom.levels.length ? 'rpg-progress-fill-cyan' : ''}`} style={{ width: `${pct}%` }} /></div>
          </div>
        </div>
      </div>

      {kingdom.milestones.map((milestone) => {
        const examUnlocked = Boolean(milestone.examUnlocked);
        const rewardUnlocked = Boolean(milestone.rewardUnlocked);
        const examRecord = profile.examHistory?.[milestone.id];
        const blockLevels = kingdom.levels.filter((l) => milestone.levelNumbers.includes(l.number));
        const blockDone = blockLevels.filter((l) => l.completed).length;

        return (
          <section key={milestone.id} className="rpg-panel" style={{ padding: 22 }}>
            <OrnateCrest position="top" color={rewardUnlocked ? '#38f2d8' : kingdom.accent} />
            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 14, marginBottom: 18 }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 4 }}>
                  <span className={`rpg-badge ${rewardUnlocked ? 'rpg-badge-cyan' : 'rpg-badge-gold'}`}>
                    {rewardUnlocked ? <><Trophy size={12} /> Reward Unlocked</> : `Milestone ${milestone.index}`}
                  </span>
                  <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{blockDone} / {blockLevels.length} levels cleared</span>
                </div>
                <h2 className="font-display" style={{ margin: 0, fontSize: '1.25rem' }}>{milestone.title}</h2>
              </div>
              <div className="rpg-progress-track" style={{ width: '100%', maxWidth: 220, height: 8 }}>
                <div className={`rpg-progress-fill ${blockDone >= blockLevels.length ? 'rpg-progress-fill-cyan' : ''}`} style={{ width: `${Math.round((blockDone / Math.max(1, blockLevels.length)) * 100)}%` }} />
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(235px, 1fr))', gap: 13, marginBottom: 20 }}>
              {blockLevels.map((lvl) => (
                <button
                  key={lvl.number}
                  type="button"
                  onClick={() => {
                    if (!lvl.unlocked) { audioEngine.playWrong(); return; }
                    audioEngine.playScrollOpen();
                    onStartLevel(kingdom, lvl);
                  }}
                  className={`rpg-card ${lvl.unlocked ? 'rpg-card-interactive' : ''}`}
                  style={{ textAlign: 'left', padding: '14px 15px', cursor: lvl.unlocked ? 'pointer' : 'not-allowed', opacity: lvl.unlocked ? 1 : 0.56, borderColor: lvl.completed ? 'rgba(56,242,216,0.5)' : lvl.unlocked ? `${kingdom.accent}44` : 'rgba(132,120,166,0.2)', display: 'flex', flexDirection: 'column', gap: 7, color: 'inherit', fontFamily: 'inherit' }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%' }}>
                    <span className="font-display" style={{ fontSize: '0.75rem', fontWeight: 700, color: lvl.completed ? 'var(--cyan-300)' : kingdom.accent }}>LEVEL {lvl.number}</span>
                    {lvl.completed ? <CheckCircle2 size={17} color="#38f2d8" /> : lvl.unlocked ? <Scroll size={15} color="#f5c156" /> : <Lock size={15} color="#8478a6" />}
                  </div>
                  <div className="font-display" style={{ fontSize: '0.93rem', fontWeight: 700, color: '#fff', lineHeight: 1.25 }}>{lvl.title}</div>
                  <div style={{ fontSize: '0.73rem', color: 'var(--text-muted)', lineHeight: 1.4, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{lvl.objective}</div>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 'auto', paddingTop: 4 }}>
                    <span style={{ fontSize: '0.68rem', color: 'var(--text-muted)' }}>{lvl.difficulty} • {lvl.questionCount} MCQs</span>
                    <span style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--gold-300)' }}>+{lvl.xp + lvl.questionCount * 25} XP</span>
                  </div>
                </button>
              ))}
            </div>

            <div className={`rpg-panel ${rewardUnlocked ? 'rpg-panel-cyan' : examUnlocked ? 'rpg-panel-gold' : ''}`} style={{ padding: '16px 20px', display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 16, justifyContent: 'space-between', opacity: examUnlocked || rewardUnlocked ? 1 : 0.78 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 16, flex: 1, minWidth: 240 }}>
                <TreasureChestArt open={rewardUnlocked} size={82} glowing={examUnlocked || rewardUnlocked} />
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 4 }}>
                    <span className={`rpg-badge ${rewardUnlocked ? 'rpg-badge-cyan' : 'rpg-badge-gold'}`}>{rewardUnlocked ? 'PDF Tome Unlocked' : `Strict ${milestone.requiredScore}/${milestone.requiredScore} Exam`}</span>
                    {examRecord && <span className="rpg-badge" style={{ fontSize: '0.66rem' }}>Best: {examRecord.bestScore}/10 • Attempts: {examRecord.attempts}</span>}
                  </div>
                  <div className="font-display" style={{ fontSize: '1.05rem', fontWeight: 700, color: '#fff' }}>{milestone.rewardTitle}</div>
                  <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', marginTop: 2 }}>
                    {rewardUnlocked ? 'Mastery verified by Python! Preview or download your pure-Python illustrated PDF Tome.' : examUnlocked ? `10 unique questions covering Levels ${milestone.startLevel}–${milestone.endLevel}. Score 10/10 to unlock!` : `Complete all ${blockLevels.length} lessons above to unseal Examination ${milestone.index}.`}
                  </div>
                </div>
              </div>
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                {rewardUnlocked ? (
                  <>
                    <button className="btn-gold" onClick={() => { audioEngine.playClick(); onOpenCodex(); }}><FileDown size={15} /> Preview &amp; Download PDF</button>
                    <button className="btn-ghost" onClick={() => { audioEngine.playScrollOpen(); onStartExam(kingdom, milestone); }}>Retake Exam</button>
                  </>
                ) : (
                  <button className={examUnlocked ? 'btn-gold' : 'btn-ghost'} disabled={!examUnlocked} onClick={() => { audioEngine.playScrollOpen(); onStartExam(kingdom, milestone); }}>
                    {examUnlocked ? <><Play size={15} /> {examRecord ? 'Retry Examination' : 'Start Examination'}</> : <><ShieldAlert size={15} /> Locked ({blockDone}/{blockLevels.length})</>}
                  </button>
                )}
              </div>
            </div>
          </section>
        );
      })}
    </div>
  );
}
