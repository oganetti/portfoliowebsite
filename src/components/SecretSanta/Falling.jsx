// components/SecretSanta/Falling.jsx
// Arka planda yağan, sallanarak süzülen yılbaşı süsleri ve kar.
import { useState } from 'react';

const RED = '#e5383b';
const DARK_RED = '#b5161e';
const GREEN = '#2f9e5b';
const DARK_GREEN = '#1f7a43';
const GOLD = '#f2b544';
const WHITE = '#ffffff';

const Tree = () => (
  <svg viewBox="0 0 64 64">
    <rect x="28" y="46" width="8" height="11" fill="#8b5a2b" />
    <polygon points="32,8 12,32 21,32 8,48 56,48 43,32 52,32" fill={GREEN} />
    <polygon points="32,8 21,21 43,21" fill={DARK_GREEN} opacity="0.45" />
    <circle cx="27" cy="28" r="2.6" fill={RED} />
    <circle cx="38" cy="37" r="2.6" fill={GOLD} />
    <circle cx="23" cy="42" r="2.6" fill={WHITE} />
    <circle cx="44" cy="44" r="2.6" fill={RED} />
    <polygon points="32,1 34.5,7 41,7 36,11 38,17 32,13.5 26,17 28,11 23,7 29.5,7" fill={GOLD} />
  </svg>
);

const Gift = () => (
  <svg viewBox="0 0 64 64">
    <rect x="10" y="28" width="44" height="28" fill={RED} />
    <rect x="7" y="19" width="50" height="11" fill={DARK_RED} />
    <rect x="29" y="19" width="6" height="37" fill={GOLD} />
    <path d="M32 19 C22 6 12 12 20 18 C24 20 29 19 32 19 C35 19 40 20 44 18 C52 12 42 6 32 19 Z" fill="none" stroke={GOLD} strokeWidth="3.5" strokeLinejoin="round" />
  </svg>
);

const CandyCane = () => (
  <svg viewBox="0 0 64 64">
    <path d="M38 58 V22 a10 10 0 0 0 -20 0 v3" fill="none" stroke={WHITE} strokeWidth="8" strokeLinecap="round" />
    <path d="M38 58 V22 a10 10 0 0 0 -20 0 v3" fill="none" stroke={RED} strokeWidth="8" strokeDasharray="5 6" />
  </svg>
);

const Star = () => (
  <svg viewBox="0 0 64 64">
    <polygon points="32,4 39.5,24 60,24 43.5,37 49.5,58 32,45.5 14.5,58 20.5,37 4,24 24.5,24" fill={GOLD} />
  </svg>
);

const Ornament = ({ color = RED }) => (
  <svg viewBox="0 0 64 64">
    <circle cx="32" cy="10" r="3.5" fill="none" stroke={GOLD} strokeWidth="2.5" />
    <rect x="26" y="13" width="12" height="8" rx="1.5" fill={GOLD} />
    <circle cx="32" cy="40" r="20" fill={color} />
    <path d="M12.5 40 q5 -6 10 0 t10 0 t10 0 t10 0" fill="none" stroke={GOLD} strokeWidth="3" />
    <ellipse cx="24" cy="31" rx="4" ry="6" fill={WHITE} opacity="0.35" transform="rotate(30 24 31)" />
  </svg>
);

const Bell = () => (
  <svg viewBox="0 0 64 64">
    <circle cx="32" cy="52" r="5" fill="#c98b1c" />
    <path d="M32 12 C20 12 16 22 16 32 V40 L10 48 H54 L48 40 V32 C48 22 44 12 32 12 Z" fill={GOLD} />
    <path d="M32 12 C26 4 20 8 24 12 Z M32 12 C38 4 44 8 40 12 Z" fill={RED} />
    <circle cx="32" cy="12" r="3" fill={DARK_RED} />
  </svg>
);

const Holly = () => (
  <svg viewBox="0 0 64 64">
    <path d="M30 34 C20 20 8 26 4 20 C10 34 18 40 30 34 Z" fill={GREEN} />
    <path d="M34 34 C44 20 56 26 60 20 C54 34 46 40 34 34 Z" fill={DARK_GREEN} />
    <circle cx="27" cy="38" r="5" fill={RED} />
    <circle cx="37" cy="38" r="5" fill={RED} />
    <circle cx="32" cy="30" r="5" fill={DARK_RED} />
  </svg>
);

const Snowflake = () => (
  <svg viewBox="0 0 64 64">
    <g stroke={WHITE} strokeWidth="3" strokeLinecap="round" fill="none">
      {[0, 60, 120, 180, 240, 300].map((a) => (
        <path key={a} d="M32 32 V6 M32 15 l-6 -6 M32 15 l6 -6" transform={`rotate(${a} 32 32)`} />
      ))}
    </g>
  </svg>
);

const DECORATIONS = [
  Tree,
  Gift,
  CandyCane,
  Star,
  Ornament,
  () => <Ornament color={GREEN} />,
  Bell,
  Holly,
  Snowflake,
  Snowflake,
];

const rand = (min, max) => min + Math.random() * (max - min);

function makeItems() {
  const items = [];
  // Süsler: büyük, yavaş, dönerek ve iki yana sallanarak düşer.
  for (let i = 0; i < 22; i++) {
    items.push({
      kind: 'deco',
      Comp: DECORATIONS[i % DECORATIONS.length],
      left: rand(0, 100),
      size: rand(30, 64),
      fall: rand(14, 26),
      delay: -rand(0, 26),
      sway: rand(20, 60),
      swayDur: rand(2.5, 5),
      spin: rand(15, 40) * (Math.random() < 0.5 ? -1 : 1),
      opacity: rand(0.75, 1),
    });
  }
  // Kar taneleri: küçük, çok sayıda.
  for (let i = 0; i < 80; i++) {
    items.push({
      kind: 'snow',
      left: rand(0, 100),
      size: rand(2, 6),
      fall: rand(7, 16),
      delay: -rand(0, 16),
      sway: rand(8, 30),
      swayDur: rand(2, 4.5),
      opacity: rand(0.35, 0.9),
    });
  }
  return items;
}

export default function Falling() {
  const [items] = useState(makeItems);

  return (
    <div className="ss-falling" aria-hidden="true">
      {items.map((it, i) => (
        <div
          key={i}
          className="ss-fall"
          style={{
            left: `${it.left}%`,
            animationDuration: `${it.fall}s`,
            animationDelay: `${it.delay}s`,
          }}
        >
          <div
            className={it.kind === 'snow' ? 'ss-sway ss-flake' : 'ss-sway'}
            style={{
              '--sway': `${it.sway}px`,
              '--spin': `${it.spin ?? 0}deg`,
              width: it.size,
              height: it.size,
              opacity: it.opacity,
              animationDuration: `${it.swayDur}s`,
              animationDelay: `${it.delay}s`,
            }}
          >
            {it.Comp && <it.Comp />}
          </div>
        </div>
      ))}
    </div>
  );
}
