import React from 'react';
import {
  Crown, Award, Trophy, Sparkles, Scroll, Compass, ShieldCheck,
  Layers, Lock, KeyRound, Orbit, Terminal, Edit3, CheckCircle2, FileDown
} from 'lucide-react';
import { CharacterAvatar } from './CharacterAvatar.jsx';
import { OrnateCrest } from './OrnateCrest.jsx';
import { pyApi } from '../services/api.js';
import { audioEngine } from '../services/audio.js';

const ICON_MAP = { Scroll, Sparkles, Compass, Crown, ShieldCheck, Layers, Lock, KeyRound, Orbit, Terminal, Award, Trophy };

export function ProfileView({ profile, progress, royalRanks, achievements, curriculum, onEditCharacter }) {
  const kingdoms = curriculum?.kingdoms || [];
  const totalLevels = curriculum?.stats?.totalLevels || 110;
  const unlockedTomes = kingdoms.flatMap((k) =>
    k.milestones.filter((m) => m.rewardUnlocked).map((m) => ({ kingdom: k, milestone: m }))
  );

  return (
    <div className="page-shell animate-fade-up" style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
      <div className="rpg-panel" style={{ padding: '26px 26px', display: 'flex', flexWrap: 'wrap', gap: 24, alignItems: 'center' }}>
        <OrnateCrest position="top" color="#f5c156" />
        <CharacterAvatar character={profile.character} size={144} />
        <div style={{ flex: 1, minWidth: 240 }}>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 8 }}>
            <span className="rpg-badge">Player Level {progress.level}</span>
            <span className="rpg-badge rpg-badge-gold">{progress.rank.icon} {progress.rank.title}</span>
            <span className="rpg-badge rpg-badge-cyan">@{profile.username}</span>
          </div>
          <h1 className="font-display" style={{ margin: '0 0 6px', fontSize: '2rem' }}>{profile.character?.name || profile.username}</h1>
          <p style={{ margin: '0 0 14px', fontSize: '0.88rem', color: 'var(--text-secondary)' }}>{progress.rank.motto}</p>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', marginBottom: 6 }}>
            <span>Quest Levels Solved: <strong style={{ color: 'var(--cyan-300)' }}>{profile.completedLevels?.length || 0}</strong></span>
            <span style={{ color: 'var(--violet-300)' }}>
              {progress.nextRank
                ? `${Math.max(0, (progress.nextRank.minQuests ?? progress.nextRank.minLevel) - (profile.completedLevels?.length || 0))} more quest levels for ${progress.nextRank.title}`
                : 'Maximum Royal Rank Reached'}
            </span>
          </div>
          <div className="rpg-progress-track" style={{ height: 11 }}><div className="rpg-progress-fill" style={{ width: `${progress.progressPct}%` }} /></div>
          <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)', marginTop: 6 }}>
            Total XP (Leaderboard Score): <strong style={{ color: 'var(--gold-300)' }}>{profile.xp.toLocaleString()} XP</strong>
          </div>
        </div>
        <button className="btn-ghost" onClick={() => { audioEngine.playClick(); onEditCharacter(); }}><Edit3 size={15} /> Customize Hero</button>
      </div>

      <section className="rpg-panel" style={{ padding: 22 }}>
        <OrnateCrest position="top" />
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16 }}>
          <Crown size={20} color="#f5c156" />
          <h2 className="font-display" style={{ margin: 0, fontSize: '1.18rem' }}>Royal Title Progression (Based on Quest Levels Solved)</h2>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(126px, 1fr))', gap: 10 }}>
          {royalRanks.map((r) => {
            const req = r.minQuests ?? r.minLevel;
            const solved = profile.completedLevels?.length || 0;
            const earned = solved >= req;
            const current = progress.rank.title === r.title;
            return (
              <div key={r.title} className="rpg-card" style={{ padding: '12px 10px', textAlign: 'center', opacity: earned ? 1 : 0.45, borderColor: current ? r.color : earned ? `${r.color}66` : 'rgba(132,120,166,0.2)', boxShadow: current ? `0 0 20px ${r.glow}` : undefined }}>
                <div style={{ fontSize: '1.5rem' }}>{r.icon}</div>
                <div className="font-display" style={{ fontSize: '0.84rem', fontWeight: 700, color: earned ? r.color : 'var(--text-muted)', marginTop: 4 }}>{r.title}</div>
                <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>{req === 0 ? 'Start' : `${req} quests`}</div>
              </div>
            );
          })}
        </div>
      </section>

      <section className="rpg-panel" style={{ padding: 22 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8, marginBottom: 16 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Trophy size={20} color="#f5c156" />
            <h2 className="font-display" style={{ margin: 0, fontSize: '1.18rem' }}>Achievement Medallions</h2>
          </div>
          <span className="rpg-badge rpg-badge-gold">{profile.achievements?.length || 0} / {achievements.length} Unlocked</span>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(225px, 1fr))', gap: 12 }}>
          {achievements.map((ach) => {
            const unlocked = profile.achievements?.includes(ach.id);
            const Icon = ICON_MAP[ach.icon] || Sparkles;
            return (
              <div key={ach.id} className="rpg-card" style={{ padding: '14px 15px', display: 'flex', alignItems: 'center', gap: 13, opacity: unlocked ? 1 : 0.5, borderColor: unlocked ? `${ach.color}88` : 'rgba(132,120,166,0.2)' }}>
                <div style={{ width: 48, height: 48, borderRadius: '50%', flexShrink: 0, display: 'grid', placeItems: 'center', background: unlocked ? `radial-gradient(circle, ${ach.color}44, #140d2e 72%)` : '#0b0817', border: `2px solid ${unlocked ? ach.color : 'rgba(167,139,250,0.22)'}`, boxShadow: unlocked ? `0 0 16px ${ach.color}55` : 'none' }}>
                  <Icon size={21} color={unlocked ? ach.color : '#6b628c'} />
                </div>
                <div>
                  <div className="font-display" style={{ fontSize: '0.88rem', fontWeight: 700, color: unlocked ? '#fff' : 'var(--text-muted)' }}>{ach.name}</div>
                  <div style={{ fontSize: '0.73rem', color: 'var(--text-muted)', lineHeight: 1.35, marginTop: 2 }}>{ach.description}</div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 20 }}>
        <div className="rpg-panel" style={{ padding: 20 }}>
          <h3 className="font-display" style={{ margin: '0 0 14px', fontSize: '1.05rem' }}>Kingdom Mastery ({profile.completedLevels?.length || 0} / {totalLevels})</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {kingdoms.map((k) => {
              const done = k.completedCount || 0;
              const pct = Math.round((done / k.levels.length) * 100);
              return (
                <div key={k.id}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', marginBottom: 4 }}>
                    <span style={{ color: '#fff', fontWeight: 600 }}>{k.name}</span>
                    <span style={{ color: k.accent }}>{done}/{k.levels.length} ({pct}%)</span>
                  </div>
                  <div className="rpg-progress-track" style={{ height: 8 }}><div className={`rpg-progress-fill ${done >= k.levels.length ? 'rpg-progress-fill-cyan' : ''}`} style={{ width: `${pct}%` }} /></div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="rpg-panel" style={{ padding: 20 }}>
          <h3 className="font-display" style={{ margin: '0 0 14px', fontSize: '1.05rem' }}>Earned PDF Rewards ({unlockedTomes.length})</h3>
          {unlockedTomes.length === 0 ? (
            <div style={{ color: 'var(--text-muted)', fontSize: '0.85rem', lineHeight: 1.6 }}>
              Pass any 10-question Milestone Examination with a perfect <strong>10/10</strong> score to unlock its pure-Python generated PDF Tome!
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {unlockedTomes.map(({ kingdom, milestone }) => (
                <div key={milestone.id} className="rpg-card" style={{ padding: '10px 14px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <CheckCircle2 size={16} color="#38f2d8" />
                    <span style={{ fontSize: '0.84rem', fontWeight: 600 }}>{milestone.rewardTitle}</span>
                  </div>
                  <a className="btn-gold" href={pyApi.getPdfUrl(kingdom.id, milestone.id, 'download')} download style={{ padding: '5px 10px', fontSize: '0.7rem', textDecoration: 'none' }} onClick={() => audioEngine.playCorrect()}>
                    <FileDown size={13} /> PDF
                  </a>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
