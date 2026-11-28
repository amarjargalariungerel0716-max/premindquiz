import { motion } from 'motion/react';

export function PreMindBuddy({
  mood = 'happy',
  className = 'w-24 h-24',
}: {
  mood?: 'happy' | 'cheer' | 'teach' | 'mini';
  className?: string;
}) {
  return (
    <motion.svg
      aria-hidden="true"
      viewBox="0 0 120 120"
      className={className}
      animate={mood === 'mini' ? undefined : { y: [0, -5, 0] }}
      transition={{ duration: 3.2, repeat: Infinity, ease: 'easeInOut' }}
    >
      {/* Cute graduation cap / antenna star */}
      <ellipse cx="60" cy="108" rx="34" ry="6" fill="#075E54" fillOpacity="0.18" />

      {/* Outer cozy body */}
      <rect x="22" y="28" width="76" height="72" rx="34" fill="#FFD166" stroke="#10202A" strokeWidth="3.5" />

      {/* Mint belly patch */}
      <rect x="35" y="64" width="50" height="30" rx="15" fill="#FFFDF5" />

      {/* Cute little ears / tufts */}
      <path d="M28 36 L18 18 L40 28 Z" fill="#FFD166" stroke="#10202A" strokeWidth="3" strokeLinejoin="round" />
      <path d="M92 36 L102 18 L80 28 Z" fill="#FFD166" stroke="#10202A" strokeWidth="3" strokeLinejoin="round" />

      {/* Mini graduation / explorer cap */}
      <path d="M38 24 L60 14 L82 24 L60 33 Z" fill="#6B4EE6" stroke="#10202A" strokeWidth="3" strokeLinejoin="round" />
      <path d="M80 25 L84 39" stroke="#E8562A" strokeWidth="3" strokeLinecap="round" />
      <circle cx="84" cy="40" r="3" fill="#E8562A" />

      {/* Big friendly owl-buddy eyes */}
      <circle cx="44" cy="52" r="11" fill="#FFFFFF" stroke="#10202A" strokeWidth="3" />
      <circle cx="76" cy="52" r="11" fill="#FFFFFF" stroke="#10202A" strokeWidth="3" />
      <circle cx="45.5" cy="52" r="5" fill="#10202A" />
      <circle cx="77.5" cy="52" r="5" fill="#10202A" />
      <circle cx="47.5" cy="49.5" r="2" fill="#FFFFFF" />
      <circle cx="79.5" cy="49.5" r="2" fill="#FFFFFF" />

      {/* Rosy cheeks */}
      <ellipse cx="32" cy="61" rx="5" ry="3" fill="#E8562A" fillOpacity="0.45" />
      <ellipse cx="88" cy="61" rx="5" ry="3" fill="#E8562A" fillOpacity="0.45" />

      {/* Cute beak / smile */}
      {mood === 'cheer' ? (
        <path d="M53 60 Q60 69 67 60 Z" fill="#E8562A" stroke="#10202A" strokeWidth="2.5" strokeLinejoin="round" />
      ) : (
        <path d="M55 59 L60 65 L65 59 Z" fill="#E8562A" stroke="#10202A" strokeWidth="2.5" strokeLinejoin="round" />
      )}

      {/* Little waving wings */}
      <path
        d={mood === 'cheer' ? 'M22 62 Q6 44 16 36 Q24 44 24 62' : 'M22 62 Q10 66 15 76 Q22 78 24 70'}
        fill="#FFC033"
        stroke="#10202A"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d={mood === 'teach' || mood === 'cheer' ? 'M98 62 Q114 44 104 36 Q96 44 96 62' : 'M98 62 Q110 66 105 76 Q98 78 96 70'}
        fill="#FFC033"
        stroke="#10202A"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Little feet */}
      <ellipse cx="46" cy="100" rx="7" ry="4" fill="#E8562A" stroke="#10202A" strokeWidth="2.5" />
      <ellipse cx="74" cy="100" rx="7" ry="4" fill="#E8562A" stroke="#10202A" strokeWidth="2.5" />
    </motion.svg>
  );
}

export function SlideCornerIllustration({ accent }: { accent: 'teal' | 'indigo' | 'coral' | 'amber' }) {
  const palette = {
    teal: { main: '#0B8F7F', sub: '#FFD166' },
    indigo: { main: '#6B4EE6', sub: '#D5F0EB' },
    coral: { main: '#E8562A', sub: '#FFD166' },
    amber: { main: '#C98A00', sub: '#D5F0EB' },
  }[accent];

  return (
    <svg aria-hidden="true" viewBox="0 0 120 90" className="w-24 h-18 opacity-85 shrink-0 pointer-events-none">
      <circle cx="74" cy="42" r="28" fill={palette.sub} />
      <rect x="20" y="24" width="52" height="40" rx="10" fill="#FFFFFF" stroke={palette.main} strokeWidth="3" />
      <line x1="30" y1="36" x2="60" y2="36" stroke={palette.main} strokeWidth="3" strokeLinecap="round" />
      <line x1="30" y1="46" x2="52" y2="46" stroke="#10202A" strokeOpacity="0.3" strokeWidth="3" strokeLinecap="round" />
      <circle cx="88" cy="24" r="9" fill={palette.main} />
      <path d="M88 18 L88 30 M82 24 L94 24" stroke="#FFFFFF" strokeWidth="2.5" strokeLinecap="round" />
    </svg>
  );
}
