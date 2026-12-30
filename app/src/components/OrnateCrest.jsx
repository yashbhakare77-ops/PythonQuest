import React from 'react';

export function OrnateCrest({ position = 'top', color = '#d8b4fe' }) {
  return (
    <svg
      className={`crest-divider ${position === 'top' ? 'crest-divider-top' : 'crest-divider-bottom'}`}
      viewBox="0 0 80 18"
      fill="none"
      aria-hidden="true"
    >
      <path d="M4 9H30M50 9H76" stroke={color} strokeOpacity="0.65" strokeWidth="1.2" strokeLinecap="round" />
      <path d="M40 2L47 9L40 16L33 9L40 2Z" fill="#160f2e" stroke={color} strokeWidth="1.4" />
      <path d="M40 5.5L43.5 9L40 12.5L36.5 9L40 5.5Z" fill={color} />
    </svg>
  );
}

export function TreasureChestArt({ open = false, size = 180, glowing = true }) {
  return (
    <div style={{ width: size, height: size, position: 'relative', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>
      {glowing && (
        <div
          className="animate-pulse-glow"
          style={{
            position: 'absolute',
            inset: '8%',
            borderRadius: '50%',
            background: open
              ? 'radial-gradient(circle, rgba(253,224,71,0.55) 0%, rgba(139,92,246,0.35) 45%, transparent 72%)'
              : 'radial-gradient(circle, rgba(139,92,246,0.45) 0%, rgba(245,193,86,0.22) 50%, transparent 72%)',
            filter: 'blur(12px)',
          }}
        />
      )}
      <svg viewBox="0 0 160 150" style={{ width: '100%', height: '100%', position: 'relative', zIndex: 2, overflow: 'visible' }}>
        <defs>
          <linearGradient id="goldTrim" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#fef08a" />
            <stop offset="45%" stopColor="#f5c156" />
            <stop offset="100%" stopColor="#b45309" />
          </linearGradient>
          <linearGradient id="chestWood" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#4c1d95" />
            <stop offset="55%" stopColor="#2e1065" />
            <stop offset="100%" stopColor="#140928" />
          </linearGradient>
          <linearGradient id="beam" x1="0" y1="1" x2="0" y2="0">
            <stop offset="0%" stopColor="rgba(253,224,71,0.9)" />
            <stop offset="55%" stopColor="rgba(167,139,250,0.4)" />
            <stop offset="100%" stopColor="rgba(253,224,71,0)" />
          </linearGradient>
        </defs>

        {/* Light beams when chest opens */}
        {open && (
          <g>
            <polygon points="35,74 125,74 148,4 12,4" fill="url(#beam)" opacity="0.78" />
            <circle cx="55" cy="36" r="3.5" fill="#fef08a" className="animate-float" />
            <circle cx="108" cy="28" r="2.8" fill="#38f2d8" className="animate-float" style={{ animationDelay: '0.7s' }} />
            <circle cx="82" cy="18" r="4" fill="#e9d5ff" className="animate-float" style={{ animationDelay: '1.2s' }} />
          </g>
        )}

        {/* Base shadow */}
        <ellipse cx="80" cy="128" rx="58" ry="11" fill="rgba(0,0,0,0.65)" />

        {/* Chest body */}
        <rect x="24" y="72" width="112" height="52" rx="8" fill="url(#chestWood)" stroke="url(#goldTrim)" strokeWidth="4" />
        {/* Vertical gold straps */}
        <rect x="44" y="72" width="10" height="52" fill="url(#goldTrim)" />
        <rect x="106" y="72" width="10" height="52" fill="url(#goldTrim)" />
        {/* Center bevel */}
        <rect x="24" y="96" width="112" height="6" fill="url(#goldTrim)" opacity="0.75" />

        {/* Glowing interior slit when open */}
        {open && <rect x="28" y="70" width="104" height="10" rx="3" fill="#fef08a" opacity="0.95" />}

        {/* Chest Lid */}
        <g
          style={{
            transformOrigin: '80px 72px',
            transform: open ? 'translateY(-16px) rotate(-14deg) scaleY(0.86)' : 'translateY(0) rotate(0deg)',
            transition: 'transform 0.65s cubic-bezier(0.22, 1, 0.36, 1)',
          }}
        >
          <path d="M22 74 Q22 34 80 34 Q138 34 138 74 Z" fill="url(#chestWood)" stroke="url(#goldTrim)" strokeWidth="4" />
          <path d="M44 74 L44 39 L54 37 L54 74 Z" fill="url(#goldTrim)" />
          <path d="M106 74 L106 37 L116 39 L116 74 Z" fill="url(#goldTrim)" />
          {/* Amethyst crown gem */}
          <polygon points="80,44 90,55 80,66 70,55" fill="#c084fc" stroke="#fef08a" strokeWidth="2.2" />
          <polygon points="80,48 85,55 80,62 75,55" fill="#f3e8ff" opacity="0.75" />
        </g>

        {/* Front Lock Clasp */}
        <rect x="69" y="69" width="22" height="24" rx="5" fill="url(#goldTrim)" stroke="#78350f" strokeWidth="2" />
        <circle cx="80" cy="79" r="3.5" fill="#1e1b4b" />
        <rect x="78.5" y="81" width="3" height="6" rx="1" fill="#1e1b4b" />
      </svg>
    </div>
  );
}
