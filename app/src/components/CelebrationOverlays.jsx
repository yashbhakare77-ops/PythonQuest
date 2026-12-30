import React from 'react';
import { Crown, Sparkles, Trophy, X } from 'lucide-react';
import { OrnateCrest } from './OrnateCrest.jsx';

export function AchievementToast({ toast, onDismiss }) {
  if (!toast) return null;
  return (
    <div
      className="rpg-panel rpg-panel-gold animate-fade-up"
      style={{
        position: 'fixed',
        bottom: 24,
        right: 24,
        zIndex: 120,
        padding: '14px 18px',
        minWidth: 270,
        maxWidth: 360,
        display: 'flex',
        alignItems: 'center',
        gap: 12,
      }}
    >
      <div
        style={{
          width: 44,
          height: 44,
          borderRadius: '50%',
          display: 'grid',
          placeItems: 'center',
          background: 'rgba(245,193,86,0.22)',
          border: '2px solid #f5c156',
          flexShrink: 0,
        }}
      >
        <Trophy size={20} color="#fde047" />
      </div>
      <div style={{ flex: 1 }}>
        <div style={{ fontSize: '0.68rem', color: 'var(--gold-300)', letterSpacing: '0.1em', textTransform: 'uppercase', fontWeight: 700 }}>
          {toast.eyebrow || 'Achievement Unlocked!'}
        </div>
        <div className="font-display" style={{ fontSize: '0.96rem', fontWeight: 700, color: '#fff' }}>{toast.title}</div>
        {toast.subtitle && <div style={{ fontSize: '0.76rem', color: 'var(--text-secondary)' }}>{toast.subtitle}</div>}
      </div>
      <button onClick={onDismiss} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', padding: 4 }}>
        <X size={15} />
      </button>
    </div>
  );
}

export function RankUpOverlay({ rankUp, onClose }) {
  if (!rankUp) return null;
  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 140,
        background: 'radial-gradient(circle at center, rgba(45,19,88,0.92), rgba(5,3,12,0.97))',
        backdropFilter: 'blur(12px)',
        display: 'grid',
        placeItems: 'center',
        padding: 20,
      }}
    >
      <div className="rpg-panel rpg-panel-gold animate-fade-up" style={{ maxWidth: 500, width: '100%', padding: '38px 32px', textAlign: 'center' }}>
        <OrnateCrest position="top" color="#f5c156" />
        <OrnateCrest position="bottom" color="#f5c156" />
        <div
          className="animate-pulse-glow"
          style={{
            width: 100,
            height: 100,
            borderRadius: '50%',
            margin: '0 auto 18px',
            display: 'grid',
            placeItems: 'center',
            fontSize: '3rem',
            background: `radial-gradient(circle, ${rankUp.glow}, #1a0f33 70%)`,
            border: `3px solid ${rankUp.color}`,
            boxShadow: `0 0 42px ${rankUp.glow}`,
          }}
        >
          {rankUp.icon}
        </div>
        <div className="rpg-badge rpg-badge-gold" style={{ marginBottom: 10 }}>
          <Crown size={13} /> Royal Promotion!
        </div>
        <h2 className="font-display text-gradient-gold" style={{ fontSize: '2.2rem', margin: '4px 0 8px' }}>
          {rankUp.title.toUpperCase()}
        </h2>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.96rem', lineHeight: 1.6, margin: '0 auto 24px', maxWidth: 380 }}>
          {rankUp.motto} Your new royal title has been permanently inscribed upon your profile!
        </p>
        <button className="btn-gold" onClick={onClose}>
          <Sparkles size={16} /> Claim Royal Title
        </button>
      </div>
    </div>
  );
}
