import React, { useState } from 'react';
import { Sparkles, Check, Wand2 } from 'lucide-react';
import { AVATAR_OPTIONS, DEFAULT_CHARACTER, CharacterAvatar } from './CharacterAvatar.jsx';
import { audioEngine } from '../services/audio.js';
import { OrnateCrest } from './OrnateCrest.jsx';

export function CharacterCreator({ initialCharacter, onConfirm, isEditing = false, onCancel }) {
  const [char, setChar] = useState({
    ...DEFAULT_CHARACTER,
    ...(initialCharacter || {}),
  });
  const [error, setError] = useState('');
  const [showStory, setShowStory] = useState(false);

  const update = (key, value) => {
    audioEngine.playClick();
    setChar((prev) => ({ ...prev, [key]: value }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    audioEngine.unlockFromGesture();
    if (!char.name.trim() || char.name.trim().length < 2) {
      setError('Please enter a character name (at least 2 characters).');
      audioEngine.playWrong();
      return;
    }
    setError('');
    audioEngine.playLevelComplete();
    if (isEditing) {
      onConfirm({ ...char, name: char.name.trim() });
    } else {
      setShowStory(true);
    }
  };

  const finalizeJourney = () => {
    audioEngine.playRewardUnlock();
    onConfirm({ ...char, name: char.name.trim() });
  };

  if (showStory) {
    return (
      <div style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', padding: 20, position: 'relative', zIndex: 2 }}>
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundImage: 'url(./art/hero-citadel.jpg)',
            backgroundSize: 'cover',
            backgroundPosition: 'center',
            opacity: 0.35,
            zIndex: -1,
          }}
        />
        <div className="parchment-outer animate-fade-up" style={{ maxWidth: 660, width: '100%' }}>
          <div className="parchment-roller" />
          <div style={{ padding: '34px 36px', textAlign: 'center' }}>
            <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 16 }}>
              <CharacterAvatar character={char} size={112} />
            </div>
            <div style={{ fontFamily: 'var(--font-display)', fontSize: '0.78rem', letterSpacing: '0.18em', color: '#7a2f1d', fontWeight: 700 }}>
              PROLOGUE • THE CALL OF CODE
            </div>
            <h2 className="font-display" style={{ fontSize: '2rem', margin: '8px 0 16px', color: '#2a1c0e' }}>
              Welcome, {char.name.trim()}
            </h2>
            <p className="font-scroll" style={{ fontSize: '1.28rem', lineHeight: 1.75, color: '#3b2612', margin: '0 0 16px' }}>
              You step through an ancient shimmering portal into <strong>Pythoria</strong> — a realm where spells are written in Python, kingdoms guard sacred data structures, and wisdom grants royal power.
            </p>
            <p className="font-scroll" style={{ fontSize: '1.16rem', lineHeight: 1.7, color: '#4d3217', margin: '0 0 24px' }}>
              You begin your legend as a humble <strong style={{ color: '#7a2f1d' }}>VILLAGER</strong>. Study every magical Knowledge Scroll, conquer trials, pass strict 10/10 Milestone Examinations, and rise through Explorer, Soldier, Commander, Chief, General, Marshal, King — all the way to <strong>EMPEROR</strong>!
            </p>
            <button className="btn-gold" onClick={finalizeJourney} style={{ fontSize: '0.92rem', padding: '13px 30px' }}>
              <Sparkles size={16} /> Enter the World Map
            </button>
          </div>
          <div className="parchment-roller parchment-roller-bottom" />
        </div>
      </div>
    );
  }

  return (
    <div style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', padding: '26px 16px', position: 'relative', zIndex: 2 }}>
      <div
        style={{
          position: 'fixed',
          inset: 0,
          backgroundImage: 'url(./art/hero-citadel.jpg)',
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          opacity: 0.2,
          zIndex: -1,
        }}
      />
      <form onSubmit={handleSubmit} className="rpg-panel animate-fade-up" style={{ maxWidth: 1080, width: '100%', padding: '28px 28px' }}>
        <OrnateCrest position="top" />
        <OrnateCrest position="bottom" />

        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 12, marginBottom: 22 }}>
          <div>
            <div className="rpg-badge rpg-badge-gold" style={{ marginBottom: 6 }}>
              <Wand2 size={12} /> {isEditing ? 'Customize Appearance' : 'Character Creation'}
            </div>
            <h1 className="font-display text-gradient-arcane" style={{ margin: 0, fontSize: 'clamp(1.5rem, 3vw, 2.2rem)' }}>
              {isEditing ? 'Reforge Your Adventurer' : 'Create Your Adventurer'}
            </h1>
          </div>
          {!isEditing && (
            <div className="rpg-badge rpg-badge-cyan">Starting Title: VILLAGER</div>
          )}
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))', gap: 26, alignItems: 'start' }}>
          {/* Live Character Preview */}
          <div className="rpg-card" style={{ padding: 24, display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', gap: 14 }}>
            <CharacterAvatar character={char} size={220} className="animate-float" />
            <div>
              <div className="font-display" style={{ fontSize: '1.45rem', fontWeight: 700, color: '#fff' }}>
                {char.name.trim() || 'Unnamed Hero'}
              </div>
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, marginTop: 6 }}>
                <span className="rpg-badge rpg-badge-gold">🌱 {isEditing ? 'Adventurer' : 'VILLAGER'}</span>
                <span className="rpg-badge">{char.gender === 'female' ? 'Heroine' : 'Hero'}</span>
              </div>
            </div>
            <div style={{ width: '100%', padding: '12px 14px', borderRadius: 12, background: 'rgba(6,5,14,0.55)', border: '1px solid rgba(167,139,250,0.2)', fontSize: '0.8rem', color: 'var(--text-secondary)', lineHeight: 1.55 }}>
              <div><strong style={{ color: 'var(--violet-300)' }}>Outfit:</strong> {AVATAR_OPTIONS.outfits.find((o) => o.id === char.outfit)?.label}</div>
              <div><strong style={{ color: 'var(--violet-300)' }}>Hairstyle:</strong> {AVATAR_OPTIONS.hairStyles.find((h) => h.id === char.hairStyle)?.label}</div>
              <div><strong style={{ color: 'var(--violet-300)' }}>Accessory:</strong> {AVATAR_OPTIONS.accessories.find((a) => a.id === char.accessory)?.label}</div>
            </div>
          </div>

          {/* Customization Controls */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div>
              <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: 'var(--gold-300)', marginBottom: 6 }}>Character Name</label>
              <input
                className="rpg-input"
                value={char.name}
                onChange={(e) => setChar((prev) => ({ ...prev, name: e.target.value }))}
                placeholder="e.g. Safira, Kaelen, Aria..."
                maxLength={24}
                required
              />
              {error && <div style={{ color: '#fda4af', fontSize: '0.8rem', marginTop: 6 }}>{error}</div>}
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 6 }}>Appearance</label>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                {AVATAR_OPTIONS.genders.map((g) => (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => update('gender', g.id)}
                    className={char.gender === g.id ? 'btn-arcane' : 'btn-ghost'}
                    style={{ padding: '9px 14px', fontSize: '0.82rem' }}
                  >
                    {g.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 6 }}>Fantasy Hairstyle</label>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 7 }}>
                {AVATAR_OPTIONS.hairStyles.map((h) => (
                  <button
                    key={h.id}
                    type="button"
                    onClick={() => update('hairStyle', h.id)}
                    className={char.hairStyle === h.id ? 'rpg-badge rpg-badge-cyan' : 'btn-ghost'}
                    style={{ padding: '7px 12px', fontSize: '0.78rem', cursor: 'pointer' }}
                  >
                    {h.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 6 }}>Clothing &amp; Armor</label>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 7 }}>
                {AVATAR_OPTIONS.outfits.map((o) => (
                  <button
                    key={o.id}
                    type="button"
                    onClick={() => update('outfit', o.id)}
                    className={char.outfit === o.id ? 'rpg-badge rpg-badge-gold' : 'btn-ghost'}
                    style={{ padding: '7px 12px', fontSize: '0.78rem', cursor: 'pointer' }}
                  >
                    {o.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 6 }}>Accessory</label>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 7 }}>
                {AVATAR_OPTIONS.accessories.map((a) => (
                  <button
                    key={a.id}
                    type="button"
                    onClick={() => update('accessory', a.id)}
                    className={char.accessory === a.id ? 'rpg-badge' : 'btn-ghost'}
                    style={{ padding: '7px 12px', fontSize: '0.78rem', cursor: 'pointer', borderColor: char.accessory === a.id ? '#c4b5fd' : undefined }}
                  >
                    {a.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Color Swatches */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 14 }}>
              <ColorRow label="Skin Tone" colors={AVATAR_OPTIONS.skinColors} value={char.skinColor} onPick={(v) => update('skinColor', v)} />
              <ColorRow label="Hair Color" colors={AVATAR_OPTIONS.hairColors} value={char.hairColor} onPick={(v) => update('hairColor', v)} />
              <ColorRow label="Outfit Color" colors={AVATAR_OPTIONS.outfitColors} value={char.outfitColor} onPick={(v) => update('outfitColor', v)} />
              <ColorRow label="Arcane Aura" colors={AVATAR_OPTIONS.auraColors} value={char.auraColor} onPick={(v) => update('auraColor', v)} />
            </div>

            <div style={{ display: 'flex', gap: 12, marginTop: 8, flexWrap: 'wrap' }}>
              <button className="btn-gold" type="submit" style={{ flex: 1, minWidth: 200 }}>
                <Check size={16} /> {isEditing ? 'Save Appearance' : 'Confirm Hero & Begin'}
              </button>
              {isEditing && onCancel && (
                <button className="btn-ghost" type="button" onClick={onCancel}>Cancel</button>
              )}
            </div>
          </div>
        </div>
      </form>
    </div>
  );
}

function ColorRow({ label, colors, value, onPick }) {
  return (
    <div>
      <div style={{ fontSize: '0.74rem', fontWeight: 600, color: 'var(--text-muted)', marginBottom: 6 }}>{label}</div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 7 }}>
        {colors.map((hex) => (
          <button
            key={hex}
            type="button"
            onClick={() => onPick(hex)}
            aria-label={`${label} ${hex}`}
            style={{
              width: 24,
              height: 24,
              borderRadius: '50%',
              background: hex,
              border: value === hex ? '2.5px solid #fff' : '1.5px solid rgba(255,255,255,0.22)',
              boxShadow: value === hex ? `0 0 10px ${hex}` : 'none',
              cursor: 'pointer',
              padding: 0,
            }}
          />
        ))}
      </div>
    </div>
  );
}
