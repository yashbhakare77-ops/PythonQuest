import React from 'react';
import {
  Sparkles, Flame, Crown, Trophy, CheckCircle2, Lock,
  ArrowRight, Scroll, BookOpen, ShieldCheck, Layers, Orbit,
  Terminal, Award, Compass, KeyRound, ChevronRight
} from 'lucide-react';
import { CharacterAvatar } from './CharacterAvatar.jsx';
import { OrnateCrest, TreasureChestArt } from './OrnateCrest.jsx';
import { audioEngine } from '../services/audio.js';

const ICON_MAP = { Scroll, Sparkles, Compass, Crown, ShieldCheck, Layers, Lock, KeyRound, Orbit, Terminal, Award, Trophy };

export function DashboardView({ profile, progress, curriculum, achievements, leaderboard, onOpenKingdom, onNavigate, onOpenExam }) {
  const kingdoms = curriculum?.kingdoms || [];
  const stats = curriculum?.stats || { totalLevels: 110, totalMilestones: 11 };
  const totalDone = profile.completedLevels?.length || 0;
  const totalRewards = profile.unlockedRewards?.length || 0;
  const examsPassed = Object.values(profile.examHistory || {}).filter((e) => e.passed).length;

  const allMilestones = kingdoms.flatMap((k) => k.milestones.map((m) => ({ kingdom: k, milestone: m })));
  const readyExam = allMilestones.find(({ milestone }) => milestone.examUnlocked && !milestone.rewardUnlocked);
  const nextMilestone = readyExam || allMilestones.find(({ milestone }) => !milestone.rewardUnlocked);

  const attrs = kingdoms.map((k) => ({
    label: k.shortName.replace(' Kingdom', '').replace(' Village', ''),
    val: 10 + (k.completedCount || 0) * 4,
    color: k.accent,
  }));

  const rawWeek = profile.weeklyXpLog || [0, 0, 0, 0, 0, 0, 0];
  const weekSum = rawWeek.reduce((a, b) => a + b, 0);
  const days = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
  const maxVal = Math.max(100, ...rawWeek);
  const chartPoints = rawWeek.map((v, i) => ({ x: 18 + (i / 6) * 264, y: 92 - (v / maxVal) * 68, day: days[i] }));
  const polyline = chartPoints.map((p) => `${p.x},${p.y}`).join(' ');
  const areaPath = `M ${chartPoints[0].x},96 L ${polyline.split(' ').join(' L ')} L ${chartPoints[6].x},96 Z`;

  return (
    <div className="page-shell animate-fade-up" style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 20 }}>
        <div className="rpg-panel" style={{ padding: 24, overflow: 'hidden', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', minHeight: 290 }}>
          <OrnateCrest position="top" />
          <div style={{ position: 'absolute', inset: 0, backgroundImage: 'url(./art/hero-citadel.jpg)', backgroundSize: 'cover', backgroundPosition: 'center', opacity: 0.22, pointerEvents: 'none' }} />
          <div style={{ position: 'relative', zIndex: 2, display: 'flex', gap: 18, alignItems: 'center', flexWrap: 'wrap' }}>
            <CharacterAvatar character={profile.character} size={118} />
            <div style={{ flex: 1, minWidth: 165 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 8 }}>
                <span className="rpg-badge">LEVEL {progress.level}</span>
                <span className="rpg-badge rpg-badge-gold">{progress.rank.icon} {progress.rank.title}</span>
              </div>
              <h1 className="font-display" style={{ margin: '0 0 4px', fontSize: 'clamp(1.5rem, 2.8vw, 2.1rem)', letterSpacing: '0.06em' }}>{profile.character?.name || profile.username}</h1>
              <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', marginBottom: 12 }}>{progress.rank.motto}</div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.76rem', color: 'var(--text-secondary)', marginBottom: 5 }}>
                <span><strong style={{ color: '#fff' }}>{totalDone}</strong> / {progress.nextRank ? progress.nextRank.minQuests ?? progress.nextRank.minLevel : totalDone} Quest Levels Solved</span>
                <span style={{ color: 'var(--violet-300)' }}>
                  {progress.nextRank ? `${Math.max(0, (progress.nextRank.minQuests ?? progress.nextRank.minLevel) - totalDone)} quests to ${progress.nextRank.title}` : 'Max Rank Achieved'}
                </span>
              </div>
              <div className="rpg-progress-track"><div className="rpg-progress-fill" style={{ width: `${progress.progressPct}%` }} /></div>
            </div>
          </div>
          <div style={{ position: 'relative', zIndex: 2, display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 8, marginTop: 22, paddingTop: 14, borderTop: '1px solid rgba(167,139,250,0.22)' }}>
            {attrs.map((a) => (
              <div key={a.label} style={{ textAlign: 'center' }}>
                <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>{a.label}</div>
                <div className="font-display" style={{ fontSize: '1.15rem', fontWeight: 700, color: a.color }}>{a.val}</div>
              </div>
            ))}
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: 14 }}>
            <div className="rpg-panel rpg-panel-gold" style={{ padding: '16px 18px' }}>
              <OrnateCrest position="top" color="#f5c156" />
              <div style={{ fontSize: '0.72rem', color: 'var(--gold-300)', letterSpacing: '0.08em', textTransform: 'uppercase' }}>Total XP</div>
              <div className="font-display text-gradient-gold" style={{ fontSize: '1.85rem', fontWeight: 800, marginTop: 4 }}>{profile.xp.toLocaleString()}</div>
              <div style={{ fontSize: '0.73rem', color: 'var(--text-muted)' }}>Leaderboard Score</div>
            </div>
            <div className="rpg-panel rpg-panel-cyan" style={{ padding: '16px 18px' }}>
              <OrnateCrest position="top" color="#38f2d8" />
              <div style={{ fontSize: '0.72rem', color: 'var(--cyan-300)', letterSpacing: '0.08em', textTransform: 'uppercase' }}>Lessons Done</div>
              <div className="font-display" style={{ fontSize: '1.85rem', fontWeight: 800, marginTop: 4, color: '#fff' }}>{totalDone}<span style={{ fontSize: '1rem', color: 'var(--text-muted)' }}>/{stats.totalLevels}</span></div>
              <div style={{ fontSize: '0.73rem', color: 'var(--text-muted)' }}>{Math.round((totalDone / Math.max(1, stats.totalLevels)) * 100)}% Mastery</div>
            </div>
            <div className="rpg-panel" style={{ padding: '16px 18px' }}>
              <OrnateCrest position="top" color="#c4b5fd" />
              <div style={{ fontSize: '0.72rem', color: 'var(--violet-300)', letterSpacing: '0.08em', textTransform: 'uppercase' }}>PDF Tomes</div>
              <div className="font-display" style={{ fontSize: '1.85rem', fontWeight: 800, marginTop: 4, color: '#fff' }}>{totalRewards}<span style={{ fontSize: '1rem', color: 'var(--text-muted)' }}>/{stats.totalMilestones}</span></div>
              <div style={{ fontSize: '0.73rem', color: 'var(--text-muted)' }}>{examsPassed} Exams Passed (10/10)</div>
            </div>
          </div>

          <div className="rpg-panel" style={{ padding: '16px 20px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap', marginBottom: 8 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <span style={{ fontSize: '1.5rem' }}>{progress.rank.icon}</span>
                <div>
                  <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', letterSpacing: '0.08em', textTransform: 'uppercase' }}>Current Royal Rank</div>
                  <div className="font-display" style={{ fontSize: '1.1rem', fontWeight: 700, color: progress.rank.color }}>{progress.rank.title.toUpperCase()}</div>
                </div>
              </div>
              {progress.nextRank ? (
                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontSize: '0.74rem', color: 'var(--text-secondary)' }}>Next: <strong style={{ color: progress.nextRank.color }}>{progress.nextRank.title}</strong> ({progress.nextRank.minQuests ?? progress.nextRank.minLevel} quests)</div>
                  <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>{Math.max(0, (progress.nextRank.minQuests ?? progress.nextRank.minLevel) - totalDone)} quest levels away</div>
                </div>
              ) : <span className="rpg-badge rpg-badge-gold">Supreme Emperor</span>}
            </div>
            <div className="rpg-progress-track">
              <div className="rpg-progress-fill-gold rpg-progress-fill" style={{ width: `${progress.progressPct}%` }} />
            </div>
          </div>

          {nextMilestone && (
            <div className="rpg-panel rpg-panel-gold" style={{ padding: '14px 18px', display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
              <TreasureChestArt open={Boolean(readyExam)} size={68} />
              <div style={{ flex: 1, minWidth: 160 }}>
                <div style={{ fontSize: '0.7rem', color: 'var(--gold-300)', letterSpacing: '0.08em', textTransform: 'uppercase', fontWeight: 700 }}>{readyExam ? 'Milestone Exam Ready!' : 'Next Milestone PDF Reward'}</div>
                <div className="font-display" style={{ fontSize: '0.98rem', fontWeight: 700, margin: '2px 0' }}>{nextMilestone.kingdom.shortName} — {nextMilestone.milestone.title}</div>
                <div style={{ fontSize: '0.76rem', color: 'var(--text-secondary)' }}>{readyExam ? 'Score 10/10 to open this chest & download Python PDF!' : 'Complete all 10 lessons in this block to unlock exam.'}</div>
              </div>
              {readyExam ? (
                <button className="btn-gold" style={{ padding: '9px 16px', fontSize: '0.78rem' }} onClick={() => { audioEngine.playClick(); onOpenExam(readyExam.kingdom, readyExam.milestone); }}>Take Exam</button>
              ) : (
                <button className="btn-arcane" style={{ padding: '9px 16px', fontSize: '0.78rem' }} onClick={() => { audioEngine.playClick(); onOpenKingdom(nextMilestone.kingdom); }}>Continue</button>
              )}
            </div>
          )}
        </div>
      </div>

      <section className="rpg-panel" style={{ padding: 22 }}>
        <OrnateCrest position="top" />
        <OrnateCrest position="bottom" />
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10, marginBottom: 18 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <BookOpen size={20} color="#f5c156" />
            <h2 className="font-display" style={{ margin: 0, fontSize: '1.22rem', letterSpacing: '0.07em' }}>KINGDOM QUESTS</h2>
          </div>
          <button className="btn-ghost" onClick={() => { audioEngine.playClick(); onNavigate('map'); }} style={{ padding: '7px 14px', fontSize: '0.78rem' }}>
            Open World Map <ArrowRight size={14} />
          </button>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(225px, 1fr))', gap: 16 }}>
          {kingdoms.map((k) => {
            const done = k.completedCount || 0;
            const total = k.levels.length;
            const pct = Math.round((done / total) * 100);
            const isComplete = done >= total;
            return (
              <div key={k.id} className={`rpg-card ${k.unlocked ? 'rpg-card-interactive' : ''}`} onClick={() => { if (!k.unlocked) { audioEngine.playWrong(); return; } audioEngine.playClick(); onOpenKingdom(k); }} style={{ overflow: 'hidden', cursor: k.unlocked ? 'pointer' : 'not-allowed', opacity: k.unlocked ? 1 : 0.72, borderColor: isComplete ? 'rgba(56,242,216,0.6)' : k.unlocked ? `${k.accent}55` : 'rgba(132,120,166,0.25)', display: 'flex', flexDirection: 'column' }}>
                <div style={{ position: 'relative', height: 126, overflow: 'hidden' }}>
                  <img src={k.image} alt={k.name} style={{ width: '100%', height: '100%', objectFit: 'cover', filter: k.unlocked ? 'none' : 'grayscale(0.75) brightness(0.55)', display: 'block' }} />
                  <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg, rgba(8,6,18,0.25) 0%, rgba(15,11,32,0.95) 100%)' }} />
                  <div style={{ position: 'absolute', top: 10, left: 10 }}>
                    <span className={`rpg-badge ${isComplete ? 'rpg-badge-cyan' : k.unlocked ? '' : 'rpg-badge-rose'}`} style={{ background: 'rgba(9,6,20,0.82)', fontSize: '0.66rem' }}>
                      {isComplete ? <><CheckCircle2 size={11} /> Mastered</> : k.unlocked ? 'Active' : <><Lock size={11} /> Locked</>}
                    </span>
                  </div>
                  <div style={{ position: 'absolute', top: 10, right: 10 }}>
                    <span className="rpg-badge rpg-badge-gold" style={{ background: 'rgba(9,6,20,0.82)', fontSize: '0.66rem' }}>{k.milestones.length} Exams</span>
                  </div>
                </div>
                <div style={{ padding: '12px 14px 14px', flex: 1, display: 'flex', flexDirection: 'column', gap: 6 }}>
                  <div className="font-display" style={{ fontSize: '0.98rem', fontWeight: 700, color: '#fff' }}>{k.name}</div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{k.unlocked ? `${done} / ${total} levels completed` : k.unlockText}</div>
                  <div className="rpg-progress-track" style={{ height: 7, marginTop: 'auto' }}><div className={`rpg-progress-fill ${isComplete ? 'rpg-progress-fill-cyan' : ''}`} style={{ width: `${pct}%` }} /></div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))', gap: 20 }}>
        <div className="rpg-panel" style={{ padding: 20 }}>
          <OrnateCrest position="top" color="#f5c156" />
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
            <div>
              <div style={{ fontSize: '0.7rem', letterSpacing: '0.1em', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Achievements</div>
              <div className="font-display" style={{ fontSize: '1.5rem', fontWeight: 800 }}>{profile.achievements?.length || 0} <span style={{ fontSize: '0.95rem', color: 'var(--text-muted)' }}>of {achievements.length}</span></div>
            </div>
            <button className="btn-ghost" onClick={() => { audioEngine.playClick(); onNavigate('profile'); }} style={{ padding: '6px 12px', fontSize: '0.75rem' }}>View all <ChevronRight size={14} /></button>
          </div>
          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
            {achievements.slice(0, 5).map((ach) => {
              const unlocked = profile.achievements?.includes(ach.id);
              const Icon = ICON_MAP[ach.icon] || Sparkles;
              return (
                <div key={ach.id} style={{ width: 64, textAlign: 'center', opacity: unlocked ? 1 : 0.38 }} title={`${ach.name}: ${ach.description}`}>
                  <div style={{ width: 54, height: 54, margin: '0 auto 6px', borderRadius: '50%', display: 'grid', placeItems: 'center', background: unlocked ? `radial-gradient(circle, ${ach.color}44, #140d2e 72%)` : '#0d091b', border: `2px solid ${unlocked ? ach.color : 'rgba(167,139,250,0.22)'}`, boxShadow: unlocked ? `0 0 18px ${ach.color}55` : 'none' }}>
                    <Icon size={22} color={unlocked ? ach.color : '#6b628c'} />
                  </div>
                  <div style={{ fontSize: '0.67rem', color: unlocked ? 'var(--text-primary)' : 'var(--text-muted)', lineHeight: 1.2 }}>{ach.name}</div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="rpg-panel" style={{ padding: 20 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8 }}>
            <div>
              <div style={{ fontSize: '0.7rem', letterSpacing: '0.1em', color: 'var(--text-muted)', textTransform: 'uppercase' }}>XP This Week</div>
              <div className="font-display" style={{ fontSize: '1.6rem', fontWeight: 800, color: '#fff' }}>{weekSum.toLocaleString()} <span style={{ fontSize: '0.85rem', color: 'var(--cyan-300)' }}>XP</span></div>
            </div>
            <span className="rpg-badge rpg-badge-cyan"><Flame size={12} /> Streak {profile.streakDays || 1}d</span>
          </div>
          <svg viewBox="0 0 300 112" style={{ width: '100%', height: 112, display: 'block' }}>
            <defs>
              <linearGradient id="xpLineGrad" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stopColor="#8b5cf6" /><stop offset="100%" stopColor="#38f2d8" /></linearGradient>
              <linearGradient id="xpAreaGrad" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="rgba(56,242,216,0.3)" /><stop offset="100%" stopColor="rgba(139,92,246,0)" /></linearGradient>
            </defs>
            <path d={areaPath} fill="url(#xpAreaGrad)" />
            <polyline fill="none" stroke="url(#xpLineGrad)" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" points={polyline} />
            {chartPoints.map((p, idx) => (
              <g key={idx}>
                <circle cx={p.x} cy={p.y} r="4" fill="#38f2d8" stroke="#090615" strokeWidth="2" />
                <text x={p.x} y="109" textAnchor="middle" fill="#8478a6" fontSize="9.5" fontFamily="Inter">{p.day}</text>
              </g>
            ))}
          </svg>
        </div>

        <div className="rpg-panel" style={{ padding: 20 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
            <div className="font-display" style={{ fontSize: '0.96rem', fontWeight: 700, letterSpacing: '0.07em' }}>RANKING</div>
            <span className="rpg-badge rpg-badge-cyan">Supabase Live</span>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {(leaderboard || []).map((entry, idx) => (
              <div key={entry.username + idx} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '8px 12px', borderRadius: 10, background: entry.isCurrent ? 'rgba(139,92,246,0.22)' : 'rgba(6,5,15,0.45)', border: `1px solid ${entry.isCurrent ? 'var(--violet-400)' : 'rgba(167,139,250,0.16)'}` }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <span className="font-display" style={{ width: 22, fontSize: '0.82rem', fontWeight: 700, color: idx === 0 ? '#f5c156' : idx === 1 ? '#99f6e4' : idx === 2 ? '#c4b5fd' : 'var(--text-muted)' }}>#{idx + 1}</span>
                    <div>
                      <div style={{ fontSize: '0.85rem', fontWeight: entry.isCurrent ? 700 : 500, color: entry.isCurrent ? '#fff' : 'var(--text-secondary)', lineHeight: 1.2 }}>{entry.characterName} {entry.isCurrent ? '(You)' : ''}</div>
                      <div style={{ fontSize: '0.66rem', color: 'var(--text-muted)' }}>Lv {entry.level || 1} • {entry.title || 'Villager'}</div>
                    </div>
                  </div>
                <span className="font-mono" style={{ fontSize: '0.8rem', color: 'var(--gold-300)' }}>{entry.xp.toLocaleString()} XP</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
