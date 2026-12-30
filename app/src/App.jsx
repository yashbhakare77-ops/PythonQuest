import React, { useEffect, useMemo, useState } from 'react';
import { pyApi, getToken, clearToken } from './services/api.js';
import { audioEngine } from './services/audio.js';

import { AuthScreen } from './components/AuthScreen.jsx';
import { CharacterCreator } from './components/CharacterCreator.jsx';
import { TopNav } from './components/TopNav.jsx';
import { DashboardView } from './components/DashboardView.jsx';
import { WorldMapView } from './components/WorldMapView.jsx';
import { KingdomView } from './components/KingdomView.jsx';
import { KnowledgeScrollModal } from './components/KnowledgeScrollModal.jsx';
import { MilestoneExamModal } from './components/MilestoneExamModal.jsx';
import { CodexView } from './components/CodexView.jsx';
import { CodingArenaView } from './components/CodingArenaView.jsx';
import { ProfileView } from './components/ProfileView.jsx';
import { AchievementToast, RankUpOverlay } from './components/CelebrationOverlays.jsx';

// Thin React UI Shell: ALL game logic, auth, progression, quiz grading, exams,
// achievements, coding execution, and PDF generation run strictly in Python 3!
export default function App() {
  const [booting, setBooting] = useState(true);
  const [backendError, setBackendError] = useState('');
  const [meta, setMeta] = useState({ royalRanks: [], achievements: [], challenges: [], curriculum: null });
  const [session, setSession] = useState(null); // { username, displayUsername, profile, progress }
  const [curriculum, setCurriculum] = useState(null);
  const [leaderboard, setLeaderboard] = useState([]);

  const [activeTab, setActiveTab] = useState('dashboard');
  const [selectedKingdomId, setSelectedKingdomId] = useState(null);
  const [editingCharacter, setEditingCharacter] = useState(false);

  const [activeLevelCtx, setActiveLevelCtx] = useState(null); // { kingdomId, levelNumber }
  const [activeExamCtx, setActiveExamCtx] = useState(null);   // { kingdomId, milestoneId }

  const [toastQueue, setToastQueue] = useState([]);
  const [rankUpRank, setRankUpRank] = useState(null);

  const pushToast = (toast) => {
    setToastQueue((q) => [...q, { id: Date.now() + Math.random(), ...toast }]);
  };

  useEffect(() => {
    audioEngine.attachGlobalClickSounds();
  }, []);

  useEffect(() => {
    if (!toastQueue.length) return;
    const t = setTimeout(() => setToastQueue((q) => q.slice(1)), 4200);
    return () => clearTimeout(t);
  }, [toastQueue]);

  // Boot: load metadata + restore session strictly from Python 3 backend
  useEffect(() => {
    (async () => {
      try {
        const m = await pyApi.getMeta();
        setMeta(m);
        setCurriculum(m.curriculum);
        if (getToken()) {
          try {
            const me = await pyApi.me();
            setSession({ username: me.username, displayUsername: me.displayUsername, profile: me.profile, progress: me.progress });
            setCurriculum(me.curriculum);
            setLeaderboard(me.leaderboard || []);
          } catch (err) {
            if (err?.status === 401) clearToken();
          }
        }
      } catch (err) {
        setBackendError(`Could not reach Python 3 backend API at /api (${err.message}). Make sure backend/server.py is running on port 8000.`);
      } finally {
        setBooting(false);
      }
    })();
  }, []);

  // Sync updated state returned by any Python API endpoint
  const syncFromPython = (data) => {
    if (data.profile || data.progress) {
      setSession((prev) => prev ? {
        ...prev,
        profile: data.profile || prev.profile,
        progress: data.progress || prev.progress,
      } : prev);
    }
    if (data.curriculum) {
      setCurriculum(data.curriculum);
    } else if (data.unlockState) {
      setCurriculum((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          kingdoms: prev.kingdoms.map((k) => {
            const ks = data.unlockState[k.id];
            if (!ks) return k;
            return {
              ...k,
              unlocked: ks.unlocked,
              completedCount: ks.completedCount,
              levels: k.levels.map((l) => ({
                ...l,
                ...(ks.levels[String(l.number)] || {}),
              })),
              milestones: k.milestones.map((m) => ({
                ...m,
                ...(ks.milestones[m.id] || {}),
              })),
            };
          }),
        };
      });
    }
    if (data.leaderboard) setLeaderboard(data.leaderboard);

    if (data.rankUp) {
      audioEngine.playRankUp();
      setTimeout(() => setRankUpRank(data.rankUp), 250);
    } else if (data.leveledUp && data.progress) {
      audioEngine.playRewardUnlock();
      const nextHint = data.progress.nextRank
        ? `${data.progress.questsNeededForNextRank} more quests to ${data.progress.nextRank.title}`
        : 'Supreme Emperor';
      pushToast({
        eyebrow: 'Quest Level Up!',
        title: `Reached Level ${data.progress.level}`,
        subtitle: `${data.progress.rank.title} • ${nextHint}`,
      });
    }
    if ((data.newAchievements || []).length > 0) {
      audioEngine.playRewardUnlock();
      data.newAchievements.forEach((ach) => {
        pushToast({ eyebrow: 'Achievement Unlocked!', title: ach.name, subtitle: ach.description });
      });
    }
  };

  const handleAuthSuccess = (data) => {
    setSession({ username: data.username, displayUsername: data.displayUsername, profile: data.profile, progress: data.progress });
    setCurriculum(data.curriculum);
    setLeaderboard(data.leaderboard || []);
    setActiveTab('dashboard');
  };

  const handleLogout = async () => {
    try { await pyApi.logout(); } catch {}
    audioEngine.pauseMusic();
    clearToken();
    setSession(null);
    setActiveLevelCtx(null);
    setActiveExamCtx(null);
    setSelectedKingdomId(null);
    setEditingCharacter(false);
    setActiveTab('dashboard');
  };

  const handleConfirmCharacter = async (character) => {
    const data = await pyApi.saveCharacter(character);
    syncFromPython(data);
    if (editingCharacter) {
      setEditingCharacter(false);
      setActiveTab('profile');
    } else {
      setActiveTab('map');
    }
  };

  const kingdoms = curriculum?.kingdoms || [];
  const selectedKingdom = useMemo(() => kingdoms.find((k) => k.id === selectedKingdomId) || null, [kingdoms, selectedKingdomId]);

  const activeLevelObj = useMemo(() => {
    if (!activeLevelCtx) return null;
    const k = kingdoms.find((x) => x.id === activeLevelCtx.kingdomId);
    const l = k?.levels.find((x) => x.number === activeLevelCtx.levelNumber);
    return k && l ? { kingdom: k, level: l } : null;
  }, [kingdoms, activeLevelCtx]);

  const activeExamObj = useMemo(() => {
    if (!activeExamCtx) return null;
    const k = kingdoms.find((x) => x.id === activeExamCtx.kingdomId);
    const m = k?.milestones.find((x) => x.id === activeExamCtx.milestoneId);
    return k && m ? { kingdom: k, milestone: m } : null;
  }, [kingdoms, activeExamCtx]);

  const nextLevelInKingdom = useMemo(() => {
    if (!activeLevelObj) return null;
    return activeLevelObj.kingdom.levels.find((l) => l.number === activeLevelObj.level.number + 1) || null;
  }, [activeLevelObj]);

  if (booting) {
    return (
      <div style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', color: 'var(--text-secondary)', fontFamily: 'var(--font-display)' }}>
        Connecting to Python 3 Realm Server...
      </div>
    );
  }

  if (backendError) {
    return (
      <div style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', padding: 24 }}>
        <div className="rpg-panel" style={{ maxWidth: 520, padding: 28, textAlign: 'center' }}>
          <h2 className="font-display" style={{ color: '#fda4af', marginTop: 0 }}>Python Backend Offline</h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', lineHeight: 1.6 }}>{backendError}</p>
          <code className="code-slab" style={{ display: 'block', marginTop: 12 }}>python backend/server.py</code>
        </div>
      </div>
    );
  }

  if (!session) {
    return (
      <>
        <div className="ambient-backdrop" />
        <AuthScreen stats={curriculum?.stats} onAuthSuccess={handleAuthSuccess} />
      </>
    );
  }

  const { profile, progress } = session;

  if (!profile.character || editingCharacter) {
    return (
      <>
        <div className="ambient-backdrop" />
        <CharacterCreator
          initialCharacter={profile.character}
          isEditing={editingCharacter}
          onConfirm={handleConfirmCharacter}
          onCancel={() => setEditingCharacter(false)}
        />
      </>
    );
  }

  return (
    <div style={{ minHeight: '100vh', position: 'relative' }}>
      <div className="ambient-backdrop" />

      <TopNav
        activeTab={activeTab === 'kingdom' ? 'map' : activeTab}
        onNavigate={(tab) => { setActiveTab(tab); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
        profile={profile}
        progress={progress}
        onLogout={handleLogout}
      />

      <main>
        {activeTab === 'dashboard' && (
          <DashboardView
            profile={profile}
            progress={progress}
            curriculum={curriculum}
            achievements={meta.achievements}
            leaderboard={leaderboard}
            onOpenKingdom={(k) => { setSelectedKingdomId(k.id); setActiveTab('kingdom'); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
            onNavigate={setActiveTab}
            onOpenExam={(k, m) => setActiveExamCtx({ kingdomId: k.id, milestoneId: m.id })}
          />
        )}

        {activeTab === 'map' && (
          <WorldMapView
            kingdoms={kingdoms}
            onOpenKingdom={(k) => { setSelectedKingdomId(k.id); setActiveTab('kingdom'); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
            onNavigate={setActiveTab}
          />
        )}

        {activeTab === 'kingdom' && selectedKingdom && (
          <KingdomView
            kingdom={selectedKingdom}
            profile={profile}
            onBack={() => setActiveTab('map')}
            onStartLevel={(k, l) => setActiveLevelCtx({ kingdomId: k.id, levelNumber: l.number })}
            onStartExam={(k, m) => setActiveExamCtx({ kingdomId: k.id, milestoneId: m.id })}
            onOpenCodex={() => setActiveTab('codex')}
          />
        )}

        {activeTab === 'codex' && (
          <CodexView
            profile={profile}
            curriculum={curriculum}
            onStartExam={(k, m) => setActiveExamCtx({ kingdomId: k.id, milestoneId: m.id })}
            onOpenKingdom={(k) => { setSelectedKingdomId(k.id); setActiveTab('kingdom'); }}
          />
        )}

        {activeTab === 'arena' && (
          <CodingArenaView
            profile={profile}
            kingdoms={kingdoms}
            challenges={meta.challenges}
            onStateSync={syncFromPython}
          />
        )}

        {activeTab === 'profile' && (
          <ProfileView
            profile={profile}
            progress={progress}
            royalRanks={meta.royalRanks}
            achievements={meta.achievements}
            curriculum={curriculum}
            onEditCharacter={() => setEditingCharacter(true)}
          />
        )}
      </main>

      {activeLevelObj && (
        <KnowledgeScrollModal
          key={`${activeLevelObj.kingdom.id}-${activeLevelObj.level.number}`}
          kingdom={activeLevelObj.kingdom}
          level={activeLevelObj.level}
          onScrollRead={async (kid, lvlN) => {
            const data = await pyApi.markScrollRead(kid, lvlN);
            syncFromPython(data);
          }}
          onStateSync={syncFromPython}
          onClose={() => setActiveLevelCtx(null)}
          onNextLevel={nextLevelInKingdom ? () => {
            audioEngine.playScrollOpen();
            setActiveLevelCtx({ kingdomId: activeLevelObj.kingdom.id, levelNumber: nextLevelInKingdom.number });
          } : null}
        />
      )}

      {activeExamObj && (
        <MilestoneExamModal
          kingdom={activeExamObj.kingdom}
          milestone={activeExamObj.milestone}
          playerName={profile.character?.name || profile.username}
          onStateSync={syncFromPython}
          onReviseLevel={(k, l) => setActiveLevelCtx({ kingdomId: k.id, levelNumber: l.number })}
          onClose={() => setActiveExamCtx(null)}
        />
      )}

      <AchievementToast toast={toastQueue[0] || null} onDismiss={() => setToastQueue((q) => q.slice(1))} />
      <RankUpOverlay rankUp={rankUpRank} onClose={() => setRankUpRank(null)} />
    </div>
  );
}
