import React, { useState } from 'react';
import { BookOpenCheck, FileDown, Eye, Lock, X, Layers, Sparkles, CheckCircle2 } from 'lucide-react';
import { pyApi } from '../services/api.js';
import { OrnateCrest, TreasureChestArt } from './OrnateCrest.jsx';
import { audioEngine } from '../services/audio.js';

export function CodexView({ profile, curriculum, onStartExam, onOpenKingdom }) {
  const [previewData, setPreviewData] = useState(null);
  const kingdoms = curriculum?.kingdoms || [];
  const stats = curriculum?.stats || { totalLevels: 110, totalMilestones: 11, totalQuestions: 440 };

  return (
    <div className="page-shell animate-fade-up" style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
      <div className="rpg-panel rpg-panel-gold" style={{ padding: '22px 24px', display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 14 }}>
        <OrnateCrest position="top" color="#f5c156" />
        <div>
          <div className="rpg-badge rpg-badge-gold" style={{ marginBottom: 6 }}><BookOpenCheck size={13} /> Pure Python PDF Archive</div>
          <h1 className="font-display text-gradient-gold" style={{ margin: '0 0 6px', fontSize: 'clamp(1.5rem, 3vw, 2.2rem)' }}>Codex of Milestone PDF Tomes</h1>
          <p style={{ margin: 0, fontSize: '0.88rem', color: 'var(--text-secondary)', maxWidth: 620 }}>
            Every PDF Tome is generated dynamically on the server in <strong>pure Python 3</strong> (`backend/logic/pdf_builder.py`) only after passing its strict <strong>10/10</strong> Milestone Examination!
          </p>
        </div>
        <div className="rpg-card" style={{ padding: '12px 18px', textAlign: 'center' }}>
          <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Tomes Unlocked</div>
          <div className="font-display text-gradient-gold" style={{ fontSize: '1.7rem', fontWeight: 800 }}>
            {profile.unlockedRewards?.length || 0} / {stats.totalMilestones}
          </div>
        </div>
      </div>

      {kingdoms.map((kingdom) => (
        <section key={kingdom.id} className="rpg-panel" style={{ padding: 20 }}>
          <OrnateCrest position="top" color={kingdom.accent} />
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10, marginBottom: 14 }}>
            <div>
              <h2 className="font-display" style={{ margin: 0, fontSize: '1.18rem', color: '#fff' }}>{kingdom.name}</h2>
              <div style={{ fontSize: '0.75rem', color: kingdom.accent }}>{kingdom.levels.length} levels • {kingdom.milestones.length} Milestone PDF Tomes</div>
            </div>
            <button className="btn-ghost" onClick={() => { audioEngine.playClick(); onOpenKingdom(kingdom); }} style={{ padding: '6px 13px', fontSize: '0.76rem' }}>Go to Kingdom</button>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))', gap: 14 }}>
            {kingdom.milestones.map((m) => {
              const unlocked = Boolean(m.rewardUnlocked);
              const examReady = Boolean(m.examUnlocked);
              const record = profile.examHistory?.[m.id];
              const previewUrl = pyApi.getPdfUrl(kingdom.id, m.id, 'preview');
              const downloadUrl = pyApi.getPdfUrl(kingdom.id, m.id, 'download');

              return (
                <div key={m.id} className={`rpg-card ${unlocked ? 'rpg-panel-cyan' : ''}`} style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                    <TreasureChestArt open={unlocked} size={68} glowing={unlocked || examReady} />
                    <div style={{ flex: 1 }}>
                      <span className={`rpg-badge ${unlocked ? 'rpg-badge-cyan' : examReady ? 'rpg-badge-gold' : ''}`} style={{ fontSize: '0.66rem', marginBottom: 4 }}>
                        {unlocked ? <><CheckCircle2 size={11} /> Unlocked</> : examReady ? 'Exam Ready (10/10)' : <><Lock size={11} /> Locked</>}
                      </span>
                      <div className="font-display" style={{ fontSize: '0.96rem', fontWeight: 700, color: '#fff' }}>{m.title}</div>
                      <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                        {record ? `Best: ${record.bestScore}/10 • ${record.attempts} attempt(s)` : 'Not attempted yet'}
                      </div>
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 'auto' }}>
                    {unlocked ? (
                      <>
                        <a className="btn-gold" href={downloadUrl} download style={{ flex: 1, padding: '8px 12px', fontSize: '0.76rem', textDecoration: 'none' }} onClick={() => audioEngine.playCorrect()}>
                          <FileDown size={14} /> Download PDF
                        </a>
                        <button className="btn-ghost" style={{ padding: '8px 12px', fontSize: '0.76rem' }} onClick={() => { audioEngine.playClick(); setPreviewData({ url: previewUrl, downloadUrl, title: m.rewardTitle }); }}>
                          <Eye size={14} /> Preview
                        </button>
                      </>
                    ) : examReady ? (
                      <button className="btn-arcane" style={{ width: '100%', padding: '8px 12px', fontSize: '0.78rem' }} onClick={() => onStartExam(kingdom, m)}>
                        <Sparkles size={14} /> Take 10/10 Exam to Unlock
                      </button>
                    ) : (
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', padding: '6px 0' }}>Complete Levels {m.startLevel}–{m.endLevel} in {kingdom.shortName} first.</div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      ))}

      <div className="rpg-panel" style={{ padding: '18px 22px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
          <Layers size={18} color="#38f2d8" />
          <h3 className="font-display" style={{ margin: 0, fontSize: '1.05rem' }}>Adaptive Python Curriculum Architecture</h3>
        </div>
        <p style={{ margin: '0 0 8px', fontSize: '0.84rem', color: 'var(--text-secondary)', lineHeight: 1.6 }}>
          Milestones and downloadable PDF Tomes are dynamically generated in blocks of 10 levels inside <code className="font-mono" style={{ color: 'var(--cyan-300)' }}>backend/logic/curriculum.py</code> and <code className="font-mono" style={{ color: 'var(--violet-300)' }}>backend/logic/pdf_builder.py</code>.
        </p>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <span className="rpg-badge">{stats.totalKingdoms} Kingdoms</span>
          <span className="rpg-badge rpg-badge-cyan">{stats.totalLevels} Learning Levels</span>
          <span className="rpg-badge rpg-badge-gold">{stats.totalMilestones} Milestone Exams</span>
          <span className="rpg-badge">{stats.totalQuestions} Unique Questions</span>
        </div>
      </div>

      {previewData && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 90, background: 'rgba(5,3,12,0.9)', backdropFilter: 'blur(10px)', display: 'grid', placeItems: 'center', padding: 16 }}>
          <div className="rpg-panel" style={{ width: '100%', maxWidth: 920, height: '88vh', display: 'flex', flexDirection: 'column', overflow: 'hidden', padding: 16, gap: 12 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <div className="font-display" style={{ fontSize: '1.05rem', color: 'var(--gold-300)' }}>{previewData.title}</div>
              <div style={{ display: 'flex', gap: 8 }}>
                <a className="btn-gold" href={previewData.downloadUrl} download style={{ padding: '7px 14px', fontSize: '0.78rem', textDecoration: 'none' }}><FileDown size={14} /> Download PDF</a>
                <button className="btn-ghost" style={{ padding: '7px 12px', fontSize: '0.78rem' }} onClick={() => setPreviewData(null)}><X size={15} /> Close</button>
              </div>
            </div>
            <iframe title="Python PDF Preview" src={previewData.url} style={{ flex: 1, width: '100%', borderRadius: 12, border: '1px solid var(--border-gold)', background: '#111' }} />
          </div>
        </div>
      )}
    </div>
  );
}
