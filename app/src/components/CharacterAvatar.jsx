import React from 'react';

export const AVATAR_OPTIONS = {
  genders: [
    { id: 'female', label: 'Heroine' },
    { id: 'male', label: 'Hero' },
  ],
  hairStyles: [
    { id: 'flowing', label: 'Mystic Flowing' },
    { id: 'spiky', label: 'Storm Spiked' },
    { id: 'bob', label: 'Arcane Bob' },
    { id: 'braid', label: 'Royal Braid' },
    { id: 'hooded', label: 'Shadow Hood' },
    { id: 'noble', label: 'Noble Swept' },
  ],
  outfits: [
    { id: 'apprentice', label: 'Village Tunic' },
    { id: 'mage', label: 'Arcane Robes' },
    { id: 'ranger', label: 'Forest Ranger' },
    { id: 'knight', label: 'Crystal Plate' },
    { id: 'paladin', label: 'Royal Vanguard' },
    { id: 'sage', label: 'Astral Sage' },
  ],
  accessories: [
    { id: 'none', label: 'None' },
    { id: 'crown', label: 'Golden Crown' },
    { id: 'staff', label: 'Arcane Staff' },
    { id: 'sword', label: 'Rune Blade' },
    { id: 'wings', label: 'Astral Wings' },
    { id: 'tome', label: 'Spellbook' },
    { id: 'circlet', label: 'Star Circlet' },
  ],
  skinColors: ['#f8d8c0', '#efc09b', '#d99e73', '#b87a52', '#8c5838', '#5e3a24'],
  hairColors: ['#1e1b4b', '#6d28d9', '#e2e8f0', '#b45309', '#be123c', '#0f766e', '#f5c156', '#3b1d5a'],
  outfitColors: ['#7c3aed', '#0ea5e9', '#10b981', '#e11d48', '#d97706', '#4338ca'],
  auraColors: ['#a78bfa', '#38f2d8', '#f5c156', '#f472b6', '#60a5fa'],
};

export const DEFAULT_CHARACTER = {
  name: '',
  gender: 'female',
  hairStyle: 'flowing',
  outfit: 'mage',
  accessory: 'staff',
  skinColor: '#efc09b',
  hairColor: '#6d28d9',
  outfitColor: '#7c3aed',
  auraColor: '#a78bfa',
};

export function CharacterAvatar({ character, size = 160, showFrame = true, className = '' }) {
  const c = { ...DEFAULT_CHARACTER, ...(character || {}) };
  const isFemale = c.gender === 'female';
  const uid = React.useId().replace(/:/g, '');

  return (
    <div
      className={className}
      style={{
        width: size,
        height: size,
        borderRadius: showFrame ? 22 : '50%',
        position: 'relative',
        overflow: 'hidden',
        flexShrink: 0,
        background: `radial-gradient(circle at 50% 35%, ${c.auraColor}55, #120c29 68%, #070511 100%)`,
        border: showFrame ? `1.5px solid ${c.auraColor}99` : 'none',
        boxShadow: showFrame ? `0 12px 32px rgba(0,0,0,0.6), 0 0 28px ${c.auraColor}33` : 'none',
      }}
    >
      <svg viewBox="0 0 180 180" style={{ width: '100%', height: '100%', display: 'block' }}>
        <defs>
          <radialGradient id={`aura-${uid}`} cx="50%" cy="42%" r="55%">
            <stop offset="0%" stopColor={c.auraColor} stopOpacity="0.55" />
            <stop offset="65%" stopColor={c.auraColor} stopOpacity="0.1" />
            <stop offset="100%" stopColor="#070511" stopOpacity="0" />
          </radialGradient>
          <linearGradient id={`outfit-${uid}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor={c.outfitColor} />
            <stop offset="100%" stopColor="#1e1238" />
          </linearGradient>
        </defs>

        {/* Ambient backdrop halo */}
        <circle cx="90" cy="76" r="72" fill={`url(#aura-${uid})`} />
        {/* Arcane rune ring */}
        <circle cx="90" cy="76" r="60" fill="none" stroke={c.auraColor} strokeOpacity="0.28" strokeDasharray="4 6" strokeWidth="1.2" />

        {/* Back Accessories: Wings */}
        {c.accessory === 'wings' && (
          <g opacity="0.92">
            <path d="M74 106 Q26 68 18 112 Q44 104 60 124 Q36 122 30 144 Q58 134 76 132 Z" fill={c.auraColor} fillOpacity="0.45" stroke="#f5f3ff" strokeWidth="1.2" />
            <path d="M106 106 Q154 68 162 112 Q136 104 120 124 Q144 122 150 144 Q122 134 104 132 Z" fill={c.auraColor} fillOpacity="0.45" stroke="#f5f3ff" strokeWidth="1.2" />
          </g>
        )}

        {/* Back Hair */}
        {c.hairStyle === 'flowing' && (
          <path d="M52 72 Q46 116 58 144 L122 144 Q134 116 128 72 Z" fill={c.hairColor} />
        )}
        {c.hairStyle === 'braid' && (
          <g>
            <path d="M58 68 Q56 96 64 114 L116 114 Q124 96 122 68 Z" fill={c.hairColor} />
            <path d="M114 96 Q128 112 122 148 Q112 140 112 118 Z" fill={c.hairColor} stroke="#00000033" strokeWidth="1.5" />
          </g>
        )}

        {/* Cape / Cloak behind shoulders */}
        {(c.outfit === 'mage' || c.outfit === 'ranger' || c.outfit === 'sage' || c.hairStyle === 'hooded') && (
          <path d="M40 180 L54 116 Q90 104 126 116 L140 180 Z" fill="#18102e" stroke={c.auraColor} strokeOpacity="0.4" strokeWidth="1.2" />
        )}

        {/* Torso / Outfit */}
        <path
          d={isFemale
            ? 'M52 180 L58 122 Q90 108 122 122 L128 180 Z'
            : 'M42 180 L50 118 Q90 106 130 118 L138 180 Z'}
          fill={`url(#outfit-${uid})`}
          stroke="rgba(255,255,255,0.22)"
          strokeWidth="1.5"
        />

        {/* Outfit Details */}
        {(c.outfit === 'knight' || c.outfit === 'paladin') && (
          <g>
            <path d="M50 124 Q64 110 74 126 L68 144 L44 140 Z" fill="#cbd5e1" stroke="#f5c156" strokeWidth="1.6" />
            <path d="M130 124 Q116 110 106 126 L112 144 L136 140 Z" fill="#cbd5e1" stroke="#f5c156" strokeWidth="1.6" />
            <path d="M72 122 L90 156 L108 122" fill="none" stroke="#f5c156" strokeWidth="2.4" />
            <polygon points="90,128 96,136 90,144 84,136" fill={c.auraColor} stroke="#fef08a" strokeWidth="1.2" />
          </g>
        )}
        {c.outfit === 'mage' && (
          <g>
            <path d="M74 116 L90 162 L106 116" fill="none" stroke="#f5c156" strokeWidth="2.2" />
            <circle cx="90" cy="134" r="6" fill={c.auraColor} stroke="#fef08a" strokeWidth="1.5" />
          </g>
        )}
        {c.outfit === 'sage' && (
          <g>
            <circle cx="90" cy="136" r="14" fill="none" stroke="#fde047" strokeWidth="1.5" strokeDasharray="3 3" />
            <polygon points="90,126 98,136 90,146 82,136" fill="#38f2d8" />
          </g>
        )}
        {c.outfit === 'ranger' && (
          <g>
            <path d="M62 118 L112 178" stroke="#92400e" strokeWidth="7" />
            <path d="M62 118 L112 178" stroke="#f5c156" strokeWidth="1.2" strokeDasharray="5 7" />
          </g>
        )}
        {c.outfit === 'apprentice' && (
          <path d="M78 118 L90 140 L102 118" fill="none" stroke="#f6e9cc" strokeWidth="2" opacity="0.7" />
        )}

        {/* Neck */}
        <rect x="81" y="99" width="18" height="22" rx="6" fill={c.skinColor} />
        <ellipse cx="90" cy="107" rx="10" ry="4" fill="rgba(0,0,0,0.16)" />

        {/* Head */}
        <ellipse cx="90" cy="76" rx={isFemale ? 27 : 29} ry="32" fill={c.skinColor} />
        {/* Ears */}
        <ellipse cx={isFemale ? 63 : 61} cy="78" rx="4.5" ry="7" fill={c.skinColor} />
        <ellipse cx={isFemale ? 117 : 119} cy="78" rx="4.5" ry="7" fill={c.skinColor} />

        {/* Eyes */}
        <ellipse cx="78" cy="78" rx="4.2" ry="4.8" fill="#1e1233" />
        <ellipse cx="102" cy="78" rx="4.2" ry="4.8" fill="#1e1233" />
        <circle cx="79.5" cy="76.5" r="1.6" fill="#ffffff" />
        <circle cx="103.5" cy="76.5" r="1.6" fill="#ffffff" />
        {/* Subtle iris shimmer */}
        <circle cx="78" cy="79.8" r="1.2" fill={c.auraColor} />
        <circle cx="102" cy="79.8" r="1.2" fill={c.auraColor} />

        {/* Eyebrows */}
        <path d="M71 70 Q78 67 84 70" stroke={c.hairColor} strokeWidth="2.4" strokeLinecap="round" fill="none" />
        <path d="M96 70 Q102 67 109 70" stroke={c.hairColor} strokeWidth="2.4" strokeLinecap="round" fill="none" />

        {/* Blush (subtle) */}
        {isFemale && (
          <>
            <ellipse cx="71" cy="87" rx="5" ry="2.5" fill="#fb7185" opacity="0.28" />
            <ellipse cx="109" cy="87" rx="5" ry="2.5" fill="#fb7185" opacity="0.28" />
          </>
        )}

        {/* Nose & gentle confident smile */}
        <path d="M90 80 L88.5 87 L92 87" fill="none" stroke="rgba(120,65,40,0.45)" strokeWidth="1.3" strokeLinecap="round" />
        <path d="M83 94 Q90 99 97 94" fill="none" stroke="#853b3b" strokeWidth="2" strokeLinecap="round" />

        {/* Front Hair Styles */}
        {c.hairStyle === 'flowing' && (
          <path d="M59 75 Q60 40 90 38 Q120 40 121 75 Q110 56 90 58 Q74 56 59 75 Z" fill={c.hairColor} />
        )}
        {c.hairStyle === 'spiky' && (
          <path d="M58 74 L54 50 L68 56 L72 34 L86 48 L96 30 L106 48 L122 38 L120 58 L128 54 L121 76 Q106 54 90 58 Q72 54 58 74 Z" fill={c.hairColor} />
        )}
        {c.hairStyle === 'bob' && (
          <path d="M57 86 Q56 38 90 38 Q124 38 123 86 L116 86 Q116 62 90 59 Q64 62 64 86 Z" fill={c.hairColor} />
        )}
        {c.hairStyle === 'braid' && (
          <path d="M59 74 Q61 39 90 38 Q119 39 121 74 Q108 55 90 56 Q72 55 59 74 Z" fill={c.hairColor} />
        )}
        {c.hairStyle === 'noble' && (
          <path d="M60 72 Q60 40 94 37 Q122 40 120 72 Q112 52 94 52 Q72 52 60 72 Z" fill={c.hairColor} />
        )}
        {c.hairStyle === 'hooded' && (
          <path d="M52 114 Q42 42 90 30 Q138 42 128 114 L118 82 Q112 54 90 52 Q68 54 62 82 Z" fill="#1e1538" stroke={c.auraColor} strokeWidth="2" />
        )}

        {/* Head Accessories */}
        {c.accessory === 'crown' && (
          <path d="M66 47 L71 30 L82 40 L90 25 L98 40 L109 30 L114 47 Z" fill="#f5c156" stroke="#fef08a" strokeWidth="1.6" strokeLinejoin="round" />
        )}
        {c.accessory === 'circlet' && (
          <g>
            <path d="M64 56 Q90 48 116 56" fill="none" stroke="#f5c156" strokeWidth="2.6" />
            <polygon points="90,46 95,53 90,60 85,53" fill="#38f2d8" stroke="#fff" strokeWidth="1" />
          </g>
        )}

        {/* Held Accessories */}
        {c.accessory === 'staff' && (
          <g>
            <line x1="142" y1="42" x2="148" y2="178" stroke="#b45309" strokeWidth="5" strokeLinecap="round" />
            <circle cx="141" cy="40" r="10" fill={c.auraColor} stroke="#fef08a" strokeWidth="2.2" />
            <circle cx="141" cy="40" r="4" fill="#fff" />
          </g>
        )}
        {c.accessory === 'sword' && (
          <g>
            <polygon points="146,24 152,126 140,126" fill="#e2e8f0" stroke="#38f2d8" strokeWidth="1.5" />
            <rect x="132" y="124" width="28" height="7" rx="3" fill="#f5c156" />
            <rect x="142" y="131" width="8" height="26" rx="2" fill="#5b21b6" />
          </g>
        )}
        {c.accessory === 'tome' && (
          <g transform="translate(22, 126) rotate(-12)">
            <rect x="0" y="0" width="32" height="40" rx="4" fill="#4c1d95" stroke="#f5c156" strokeWidth="2" />
            <polygon points="16,10 22,20 16,30 10,20" fill="#38f2d8" />
          </g>
        )}
      </svg>
    </div>
  );
}
