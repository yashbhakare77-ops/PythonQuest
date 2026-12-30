import React, { useState } from 'react';
import { Lock, CheckCircle2, Sparkles, Terminal, BookOpenCheck, Compass, ArrowRight } from 'lucide-react';
import { OrnateCrest } from './OrnateCrest.jsx';
import { audioEngine } from '../services/audio.js';

export function WorldMapView({ kingdoms, onOpenKingdom, onNavigate }) {
  const [selectedId, setSelectedId] = useState(kingdoms[0]?.id || 'python-village');
  const selectedKingdom = kingdoms.find((k) => k.id === selectedId) || kingdoms[0];
  const selectedUnlocked = Boolean(selectedKingdom?.unlocked);
  const selectedDone = selectedKingdom?.completedCount || 0;

  // Also allow clicking the two functional special landmarks (Arena & Codex)
  const specialNodes = [
    { id: 'arena', label: 'Arcane Coding Tower', sub: 'Real Pyodide Python Execution', x: 17, y: 20, color: '#38f2d8', icon: 'Terminal' },
    { id: 'codex', label: 'Royal Archive', sub: 'Milestone PDF Tomes Vault', x: 84, y: 18, color: '#f5c156', icon: 'BookOpenCheck' },
  ];

  return (
    <div className="page-shell animate-fade-up" style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div className="rpg-panel" style={{ padding: '18px 22px', display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
        <OrnateCrest position="top" />
        <div>
          <div className="rpg-badge rpg-badge-cyan" style={{ marginBottom: 4 }}>
            <Compass size={12} /> Realm of Pythoria
          </div>
          <h1 className="font-display text-gradient-arcane" style={{ margin: 0, fontSize: 'clamp(1.4rem, 2.8vw, 2rem)' }}>
            Interactive Fantasy World Map
          </h1>
        </div>
        <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', maxWidth: 380 }}>
          Click any kingdom portal to inspect its objectives and enter. Complete 10 levels in a realm to unlock the next kingdom!
        </div>
      </div>

      {/* Map Canvas + Side Inspector */}
      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1.8fr) minmax(290px, 1fr)', gap: 20, alignItems: 'stretch' }}>
        <div
          className="rpg-panel"
          style={{
            position: 'relative',
            minHeight: 480,
            overflow: 'hidden',
            padding: 0,
            background: 'radial-gradient(ellipse at 50% 45%, #1e1545 0%, #0d0921 62%, #06040f 100%)',
          }}
        >
          {/* SVG Fantasy Terrain */}
          <svg viewBox="0 0 1000 580" preserveAspectRatio="xMidYMid slice" style={{ width: '100%', height: '100%', display: 'block', minHeight: 480 }}>
            <defs>
              <radialGradient id="mist1" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#7c3aed" stopOpacity="0.28" />
                <stop offset="100%" stopColor="#7c3aed" stopOpacity="0" />
              </radialGradient>
              <radialGradient id="mist2" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#14b8a6" stopOpacity="0.22" />
                <stop offset="100%" stopColor="#14b8a6" stopOpacity="0" />
              </radialGradient>
              <linearGradient id="riverGrad" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#0ea5e9" stopOpacity="0.6" />
                <stop offset="50%" stopColor="#38f2d8" stopOpacity="0.7" />
                <stop offset="100%" stopColor="#6366f1" stopOpacity="0.45" />
              </linearGradient>
              <filter id="glowSoft">
                <feGaussianBlur stdDeviation="4" result="blur" />
                <feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge>
              </filter>
            </defs>

            {/* Ambient Stars */}
            {[
              [80, 60], [160, 110], [320, 48], [480, 82], [610, 44], [740, 96], [900, 62],
              [940, 210], [120, 290], [90, 480], [310, 520], [720, 510], [920, 460],
            ].map(([cx, cy], i) => (
              <circle key={i} cx={cx} cy={cy} r={i % 3 === 0 ? 2.2 : 1.4} fill="#e9d5ff" opacity="0.65" className="animate-pulse-glow" style={{ animationDelay: `${i * 0.25}s` }} />
            ))}

            {/* Continental Landmass Silhouette */}
            <path
              d="M90,390 Q60,260 155,155 Q270,70 430,90 Q570,50 715,95 Q880,120 915,280 Q925,420 795,485 Q650,545 480,505 Q310,535 165,470 Z"
              fill="#15102f"
              stroke="rgba(167,139,250,0.32)"
              strokeWidth="2.5"
            />
            <path
              d="M125,375 Q105,270 185,178 Q290,100 430,118 Q560,82 695,120 Q845,142 878,282 Q885,400 768,456 Q635,512 480,475 Q325,500 190,445 Z"
              fill="#1a1338"
              opacity="0.7"
            />

            {/* Drifting Mist Halos */}
            <ellipse cx="260" cy="360" rx="180" ry="110" fill="url(#mist2)" />
            <ellipse cx="640" cy="210" rx="220" ry="125" fill="url(#mist1)" />
            <ellipse cx="560" cy="420" rx="160" ry="90" fill="url(#mist1)" />

            {/* Shimmering Winding River */}
            <path
              d="M475,90 Q445,190 510,275 T445,420 Q420,468 380,505"
              fill="none"
              stroke="url(#riverGrad)"
              strokeWidth="12"
              strokeLinecap="round"
              opacity="0.6"
            />
            <path
              d="M475,90 Q445,190 510,275 T445,420 Q420,468 380,505"
              fill="none"
              stroke="#99f6e4"
              strokeWidth="2"
              strokeDasharray="10 14"
              opacity="0.7"
            />

            {/* Mountain Ranges */}
            {[
              [490, 128, 38], [528, 134, 48], [566, 125, 34],
              [700, 165, 36], [735, 175, 42],
              [315, 290, 30], [342, 296, 26],
              [675, 390, 34], [708, 396, 28],
            ].map(([mx, my, s], i) => (
              <g key={i}>
                <polygon points={`${mx},${my - s} ${mx - s * 0.9},${my + s * 0.35} ${mx + s * 0.9},${my + s * 0.35}`} fill="#271d52" stroke="#6d569e" strokeWidth="1.2" />
                <polygon points={`${mx},${my - s} ${mx - s * 0.32},${my - s * 0.45} ${mx + s * 0.25},${my - s * 0.35}`} fill="#cbd5e1" opacity="0.5" />
              </g>
            ))}

            {/* Enchanted Forest Clusters */}
            {[
              [220, 330], [250, 315], [275, 345], [295, 325], [140, 290], [160, 270],
              [600, 335], [625, 320], [648, 348], [415, 415], [442, 432],
            ].map(([tx, ty], i) => (
              <g key={i} opacity="0.85">
                <polygon points={`${tx},${ty - 16} ${tx - 10},${ty + 5} ${tx + 10},${ty + 5}`} fill={i < 6 ? '#0f766e' : '#4c1d95'} />
                <polygon points={`${tx},${ty - 24} ${tx - 7},${ty - 7} ${tx + 7},${ty - 7}`} fill={i < 6 ? '#14b8a6' : '#7c3aed'} />
              </g>
            ))}

            {/* Glowing Quest Paths Connecting the 5 Kingdoms */}
            <path
              d="M 180,382 Q 290,260 400,197 Q 520,145 640,151 Q 750,210 800,313 Q 700,405 560,429"
              fill="none"
              stroke="rgba(245,193,86,0.5)"
              strokeWidth="3.5"
              strokeDasharray="9 8"
              filter="url(#glowSoft)"
            />
            {/* Secondary trails to Arena & Archive */}
            <path d="M 180,382 Q 155,250 170,116" fill="none" stroke="rgba(56,242,216,0.35)" strokeWidth="2" strokeDasharray="5 7" />
            <path d="M 640,151 Q 740,110 840,104" fill="none" stroke="rgba(245,193,86,0.35)" strokeWidth="2" strokeDasharray="5 7" />

            {/* Compass Rose watermark */}
            <g transform="translate(88, 495)" opacity="0.45">
              <circle r="30" fill="none" stroke="#c4b5fd" strokeWidth="1" />
              <polygon points="0,-24 5,0 0,24 -5,0" fill="#c4b5fd" />
              <polygon points="-24,0 0,-5 24,0 0,5" fill="#f5c156" />
              <text x="0" y="-30" textAnchor="middle" fill="#f5c156" fontSize="10" fontFamily="Cinzel">N</text>
            </g>
          </svg>

          {/* Interactive Special Functional Nodes (Coding Tower & Archive) */}
          {specialNodes.map((n) => {
            const Icon = n.icon === 'Terminal' ? Terminal : BookOpenCheck;
            return (
              <button
                key={n.id}
                type="button"
                onClick={() => { audioEngine.playClick(); onNavigate(n.id); }}
                style={{
                  position: 'absolute',
                  left: `${n.x}%`,
                  top: `${n.y}%`,
                  transform: 'translate(-50%, -50%)',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: 4,
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                  zIndex: 5,
                }}
              >
                <div
                  style={{
                    width: 44,
                    height: 44,
                    borderRadius: '50%',
                    display: 'grid',
                    placeItems: 'center',
                    background: 'rgba(13,9,29,0.9)',
                    border: `2px solid ${n.color}`,
                    boxShadow: `0 0 22px ${n.color}66`,
                    color: n.color,
                  }}
                >
                  <Icon size={20} />
                </div>
                <span
                  className="font-display"
                  style={{
                    fontSize: '0.68rem',
                    fontWeight: 700,
                    color: '#fff',
                    background: 'rgba(8,6,18,0.86)',
                    border: `1px solid ${n.color}55`,
                    padding: '2px 8px',
                    borderRadius: 99,
                    whiteSpace: 'nowrap',
                  }}
                >
                  {n.label}
                </span>
              </button>
            );
          })}

          {/* Interactive 5 Kingdom Portal Nodes */}
          {kingdoms.map((k) => {
            const unlocked = Boolean(k.unlocked);
            const done = k.completedCount || 0;
            const isSelected = selectedId === k.id;
            const mastered = done >= k.levels.length;

            return (
              <button
                key={k.id}
                type="button"
                onClick={() => {
                  audioEngine.playClick();
                  setSelectedId(k.id);
                }}
                style={{
                  position: 'absolute',
                  left: `${k.mapPos.x}%`,
                  top: `${k.mapPos.y}%`,
                  transform: `translate(-50%, -50%) scale(${isSelected ? 1.12 : 1})`,
                  transition: 'transform 0.22s ease',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: 6,
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                  zIndex: isSelected ? 10 : 6,
                }}
              >
                <div
                  style={{
                    position: 'relative',
                    width: 62,
                    height: 62,
                    borderRadius: '50%',
                    overflow: 'hidden',
                    border: `3px solid ${mastered ? '#38f2d8' : unlocked ? k.accent : '#6b628c'}`,
                    boxShadow: isSelected
                      ? `0 0 32px ${k.accent}, 0 0 0 5px ${k.accent}33`
                      : unlocked
                        ? `0 0 22px ${k.accent}77`
                        : '0 4px 14px rgba(0,0,0,0.7)',
                  }}
                >
                  <img
                    src={k.image}
                    alt={k.name}
                    style={{ width: '100%', height: '100%', objectFit: 'cover', filter: unlocked ? 'none' : 'grayscale(0.85) brightness(0.45)' }}
                  />
                  {!unlocked && (
                    <div style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', background: 'rgba(6,4,15,0.45)' }}>
                      <Lock size={20} color="#fecdd3" />
                    </div>
                  )}
                  {mastered && (
                    <div style={{ position: 'absolute', top: 2, right: 2, background: '#06050d', borderRadius: '50%' }}>
                      <CheckCircle2 size={18} color="#38f2d8" />
                    </div>
                  )}
                </div>
                <div
                  style={{
                    padding: '3px 10px',
                    borderRadius: 99,
                    background: 'rgba(8,5,18,0.92)',
                    border: `1px solid ${unlocked ? k.accent : 'rgba(132,120,166,0.4)'}`,
                    color: '#fff',
                    textAlign: 'center',
                    whiteSpace: 'nowrap',
                    boxShadow: '0 4px 12px rgba(0,0,0,0.6)',
                  }}
                >
                  <div className="font-display" style={{ fontSize: '0.72rem', fontWeight: 700 }}>{k.shortName}</div>
                  <div style={{ fontSize: '0.62rem', color: unlocked ? k.accent : 'var(--text-muted)' }}>
                    {unlocked ? `${done}/${k.levels.length} Lv` : 'Locked'}
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Selected Kingdom Inspector Panel */}
        <div className="rpg-panel" style={{ overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
          <OrnateCrest position="top" color={selectedKingdom.accent} />
          <div style={{ position: 'relative', height: 185, overflow: 'hidden' }}>
            <img
              src={selectedKingdom.image}
              alt={selectedKingdom.name}
              style={{ width: '100%', height: '100%', objectFit: 'cover', filter: selectedUnlocked ? 'none' : 'grayscale(0.6) brightness(0.6)' }}
            />
            <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg, transparent 25%, rgba(15,10,32,0.98) 100%)' }} />
            <div style={{ position: 'absolute', bottom: 12, left: 18, right: 18 }}>
              <span className={`rpg-badge ${selectedUnlocked ? 'rpg-badge-cyan' : 'rpg-badge-rose'}`} style={{ marginBottom: 6 }}>
                {selectedUnlocked ? <><Sparkles size={11} /> Portal Open</> : <><Lock size={11} /> Sealed Portal</>}
              </span>
              <h2 className="font-display" style={{ margin: 0, fontSize: '1.5rem' }}>{selectedKingdom.name}</h2>
              <div style={{ fontSize: '0.78rem', color: selectedKingdom.accent }}>{selectedKingdom.subtitle}</div>
            </div>
          </div>

          <div style={{ padding: '16px 20px 22px', flex: 1, display: 'flex', flexDirection: 'column', gap: 14 }}>
            <p style={{ margin: 0, fontSize: '0.88rem', color: 'var(--text-secondary)', lineHeight: 1.6 }}>
              {selectedKingdom.description}
            </p>

            <div style={{ padding: '12px 14px', borderRadius: 12, background: 'rgba(6,5,15,0.55)', border: '1px solid rgba(167,139,250,0.22)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem', marginBottom: 6 }}>
                <span style={{ color: 'var(--text-muted)' }}>Progress</span>
                <span style={{ color: '#fff', fontWeight: 600 }}>{selectedDone} / {selectedKingdom.levels.length} Levels</span>
              </div>
              <div className="rpg-progress-track">
                <div
                  className={`rpg-progress-fill ${selectedDone >= selectedKingdom.levels.length ? 'rpg-progress-fill-cyan' : ''}`}
                  style={{ width: `${Math.round((selectedDone / selectedKingdom.levels.length) * 100)}%` }}
                />
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.73rem', color: 'var(--gold-300)', marginTop: 8 }}>
                <span>{selectedKingdom.milestones.length} Milestone Exams (10/10)</span>
                <span>{selectedKingdom.milestones.length} PDF Tomes</span>
              </div>
            </div>

            {!selectedUnlocked && (
              <div style={{ padding: '10px 13px', borderRadius: 10, background: 'rgba(244,63,94,0.12)', border: '1px solid rgba(251,113,133,0.38)', fontSize: '0.8rem', color: '#fecdd3' }}>
                <strong>Unlock Condition:</strong> {selectedKingdom.unlockText}
              </div>
            )}

            <button
              type="button"
              className={selectedUnlocked ? 'btn-gold' : 'btn-ghost'}
              disabled={!selectedUnlocked}
              onClick={() => { audioEngine.playScrollOpen(); onOpenKingdom(selectedKingdom); }}
              style={{ width: '100%', marginTop: 'auto' }}
            >
              {selectedUnlocked ? <>Enter {selectedKingdom.shortName} <ArrowRight size={16} /></> : <><Lock size={15} /> Portal Sealed</>}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
