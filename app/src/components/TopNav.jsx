import React, { useEffect, useState } from 'react';
import {
  Map, LayoutDashboard, BookOpenCheck, Terminal, User,
  Volume2, VolumeX, Music, LogOut, Sparkles
} from 'lucide-react';
import { audioEngine } from '../services/audio.js';
import { CharacterAvatar } from './CharacterAvatar.jsx';

const NAV_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'map', label: 'World Map', icon: Map },
  { id: 'codex', label: 'Codex', icon: BookOpenCheck },
  { id: 'arena', label: 'Arena', icon: Terminal },
  { id: 'profile', label: 'Profile', icon: User },
];

export function TopNav({ activeTab, onNavigate, profile, progress, onLogout }) {
  const [audioPrefs, setAudioPrefs] = useState(audioEngine.getPrefs());
  const [showAudioMenu, setShowAudioMenu] = useState(false);

  useEffect(() => {
    return audioEngine.subscribe(setAudioPrefs);
  }, []);

  return (
    <header className="rpg-topbar">
      {/* Left Brand */}
      <button
        type="button"
        onClick={() => { audioEngine.playClick(); onNavigate('dashboard'); }}
        style={{ display: 'flex', alignItems: 'center', gap: 10, background: 'none', border: 'none', cursor: 'pointer', padding: 0, color: '#fff' }}
      >
        <div
          style={{
            width: 36,
            height: 36,
            borderRadius: '50%',
            background: 'linear-gradient(135deg, #8b5cf6, #38f2d8)',
            display: 'grid',
            placeItems: 'center',
            boxShadow: '0 0 18px rgba(139,92,246,0.55)',
          }}
        >
          <Sparkles size={18} color="#090614" />
        </div>
        <div style={{ textAlign: 'left', whiteSpace: 'nowrap' }}>
          <div className="font-display" style={{ fontSize: '0.92rem', fontWeight: 800, letterSpacing: '0.08em', lineHeight: 1.05 }}>
            PYTHON QUEST
          </div>
          <div className="hide-mobile" style={{ fontSize: '0.66rem', color: 'var(--gold-300)', letterSpacing: '0.06em' }}>
            Lv {progress.level} • {progress.rank.title}
          </div>
        </div>
      </button>

      {/* Center Nav Pills */}
      <nav style={{ display: 'flex', alignItems: 'center', gap: 4, flexWrap: 'wrap', justifyContent: 'center' }}>
        {NAV_ITEMS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            className={`nav-pill-btn ${activeTab === id ? 'active' : ''}`}
            onClick={() => {
              audioEngine.unlockFromGesture();
              audioEngine.playClick();
              onNavigate(id);
            }}
          >
            <Icon size={14} />
            <span>{label}</span>
          </button>
        ))}
      </nav>

      {/* Right Controls: Audio + Avatar + Logout */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, position: 'relative' }}>
        <button
          type="button"
          className="btn-ghost"
          onClick={() => {
            audioEngine.unlockFromGesture();
            audioEngine.playClick();
            setShowAudioMenu((v) => !v);
          }}
          title="Audio Controls"
          style={{ padding: '7px 10px', borderRadius: 99 }}
        >
          {audioPrefs.musicEnabled || audioPrefs.sfxEnabled ? <Volume2 size={16} color="#c4b5fd" /> : <VolumeX size={16} color="#fb7185" />}
        </button>

        {showAudioMenu && (
          <div
            className="rpg-panel"
            style={{
              position: 'absolute',
              top: 'calc(100% + 12px)',
              right: 0,
              width: 264,
              padding: 14,
              zIndex: 60,
              display: 'flex',
              flexDirection: 'column',
              gap: 10,
            }}
          >
            <div className="font-display" style={{ fontSize: '0.76rem', color: 'var(--gold-300)' }}>Audio Sanctum</div>
            <button
              type="button"
              className="btn-ghost"
              onClick={() => { audioEngine.unlockFromGesture(); audioEngine.toggleMusic(); }}
              style={{ justifyContent: 'space-between', padding: '7px 11px', fontSize: '0.78rem' }}
            >
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}><Music size={14} /> Battle Music</span>
              <span style={{ color: audioPrefs.musicEnabled ? 'var(--cyan-300)' : 'var(--rose-400)' }}>
                {audioPrefs.musicEnabled ? (audioPrefs.musicPlaying ? 'Playing' : audioPrefs.ctxState === 'suspended' ? 'Tap to wake' : 'Ready') : 'OFF'}
              </span>
            </button>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
              <button
                type="button"
                className={audioPrefs.musicMode !== 'boss' ? 'btn-arcane' : 'btn-ghost'}
                onClick={() => { audioEngine.unlockFromGesture(); audioEngine.setMusicMode('arena'); }}
                style={{ padding: '6px 6px', fontSize: '0.66rem', justifyContent: 'center', whiteSpace: 'nowrap' }}
              >
                Arena • 140 BPM
              </button>
              <button
                type="button"
                className={audioPrefs.musicMode === 'boss' ? 'btn-gold' : 'btn-ghost'}
                onClick={() => { audioEngine.unlockFromGesture(); audioEngine.setMusicMode('boss'); }}
                style={{ padding: '6px 6px', fontSize: '0.66rem', justifyContent: 'center', whiteSpace: 'nowrap' }}
              >
                Boss • 150 BPM
              </button>
            </div>
            <button
              type="button"
              className="btn-ghost"
              onClick={() => audioEngine.toggleSfx()}
              style={{ justifyContent: 'space-between', padding: '7px 11px', fontSize: '0.78rem' }}
            >
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}><Volume2 size={14} /> Sound FX</span>
              <span style={{ color: audioPrefs.sfxEnabled ? 'var(--cyan-300)' : 'var(--rose-400)' }}>
                {audioPrefs.sfxEnabled ? 'ON' : 'OFF'}
              </span>
            </button>
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.72rem', color: 'var(--text-muted)', marginBottom: 4 }}>
                <span>Master Volume</span>
                <span>{Math.round(audioPrefs.volume * 100)}%</span>
              </div>
              <input
                type="range"
                min="0"
                max="1"
                step="0.05"
                value={audioPrefs.volume}
                onChange={(e) => audioEngine.setVolume(e.target.value)}
                style={{ width: '100%', accentColor: '#8b5cf6' }}
              />
            </div>
            <div style={{ paddingTop: 8, borderTop: '1px solid rgba(167,139,250,0.2)' }}>
              <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)', marginBottom: 6, textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                Preview Sound Effects
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
                <button type="button" data-no-click-sfx="true" className="btn-ghost" style={{ padding: '5px 8px', fontSize: '0.7rem' }} onClick={() => audioEngine.playClick()}>Click</button>
                <button type="button" data-no-click-sfx="true" className="btn-ghost" style={{ padding: '5px 8px', fontSize: '0.7rem', color: '#99f6e4' }} onClick={() => audioEngine.playCorrect()}>Correct</button>
                <button type="button" data-no-click-sfx="true" className="btn-ghost" style={{ padding: '5px 8px', fontSize: '0.7rem', color: '#fecdd3' }} onClick={() => audioEngine.playWrong()}>Wrong</button>
                <button type="button" data-no-click-sfx="true" className="btn-ghost" style={{ padding: '5px 8px', fontSize: '0.7rem', color: '#fde68a' }} onClick={() => audioEngine.playRewardUnlock()}>Reward</button>
                <button type="button" data-no-click-sfx="true" className="btn-ghost" style={{ padding: '5px 8px', fontSize: '0.7rem', color: '#c4b5fd', gridColumn: 'span 2' }} onClick={() => audioEngine.playRankUp()}>Rank-Up Fanfare</button>
              </div>
            </div>
            <div style={{ paddingTop: 8, borderTop: '1px solid rgba(167,139,250,0.16)', fontSize: '0.67rem', lineHeight: 1.45, color: 'var(--text-muted)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 6 }}>
                <span>SFX Engine:</span>
                <span style={{ color: audioPrefs.decodedCount === audioPrefs.totalCount ? '#99f6e4' : '#fde68a' }}>
                  {audioPrefs.decodedCount}/{audioPrefs.totalCount} decoded • {audioPrefs.ctxState}
                </span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 6 }}>
                <span>Tracks:</span>
                <span style={{ color: audioPrefs.musicTracksDecoded >= 2 ? '#99f6e4' : '#fde68a' }}>
                  {audioPrefs.musicTracksDecoded}/2 stereo WAV ready
                </span>
              </div>
              {audioPrefs.lastPlayed && (
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 6 }}>
                  <span>Last SFX:</span>
                  <span style={{ color: '#e9d5ff' }}>
                    {audioPrefs.lastPlayed} (#{audioPrefs.playCount} • {audioPrefs.lastMethod})
                  </span>
                </div>
              )}
              {audioPrefs.lastError && (
                <div style={{ color: '#fda4af', marginTop: 3, wordBreak: 'break-word' }}>
                  Error: {audioPrefs.lastError}
                </div>
              )}
              <div style={{ marginTop: 4, opacity: 0.85 }}>
                If this preview pane is muted, open http://127.0.0.1:8000 in Chrome or Edge.
              </div>
            </div>
          </div>
        )}

        <button
          type="button"
          onClick={() => { audioEngine.playClick(); onNavigate('profile'); }}
          style={{ background: 'none', border: 'none', padding: 0, cursor: 'pointer', display: 'flex', alignItems: 'center' }}
          title="View Hero Profile"
        >
          <CharacterAvatar character={profile.character} size={36} showFrame={false} />
        </button>

        <button
          type="button"
          className="btn-ghost"
          onClick={() => { audioEngine.playClick(); onLogout(); }}
          title="Logout / Switch Account"
          style={{ padding: '7px 12px', borderRadius: 99, fontSize: '0.74rem', gap: 5, whiteSpace: 'nowrap' }}
        >
          <LogOut size={14} />
          <span className="hide-mobile">Logout</span>
        </button>
      </div>
    </header>
  );
}
