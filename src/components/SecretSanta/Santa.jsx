// components/SecretSanta/Santa.jsx
// Kartın köşesinden çıkan Noel Baba. Boşta: sana bakıp gülümser, ara ara karta (isme) bakıp
// "Ooo!" der, sonra sana dönüp göz kırpar. Göz kırpar (blink), tıklayınca "Ho ho ho!" der.
import { useEffect, useRef, useState } from 'react';

const SKIN = '#f6cfb0';
const SKIN_DARK = '#e9b48f';
const RED = '#d62828';
const RED_DARK = '#a51c1c';
const WHITE = '#ffffff';
const FUR = '#ece6dc';
const INK = '#2a1a14';
const GREEN = '#1f7a43';

const wait = (ms, signal) =>
  new Promise((resolve, reject) => {
    const t = setTimeout(resolve, ms);
    signal.addEventListener('abort', () => {
      clearTimeout(t);
      reject(new Error('abort'));
    });
  });

const rand = (a, b) => a + Math.random() * (b - a);

function SantaBack({ mood, blink }) {
  const looking = mood === 'look';
  const winking = mood === 'wink';
  const laughing = mood === 'hoho';
  const eyeScale = blink && !winking ? 0.12 : 1;
  const eye = (cx) => (
    <g className="ss-santa-eye" style={{ transform: `scaleY(${eyeScale})` }}>
      <g style={{ transform: looking ? 'translate(-4px, 5px)' : 'none', transition: 'transform 0.25s' }}>
        <ellipse cx={cx} cy="120" rx="5.5" ry="7" fill={INK} />
        <circle cx={cx + 2} cy="117" r="1.8" fill={WHITE} />
      </g>
    </g>
  );

  return (
    <svg viewBox="0 0 200 220" className={`ss-santa-svg ${laughing ? 'laughing' : ''}`}>
      <g className="ss-santa-head" style={{ transform: looking ? 'rotate(-7deg)' : 'rotate(0deg)' }}>
        {/* şapka */}
        <path
          d="M44 90 C46 42 84 14 124 18 C156 22 176 50 180 104 C172 82 160 64 144 58 C152 70 158 80 160 90 Z"
          fill={RED}
        />
        <path d="M124 18 C156 22 176 50 180 104 C172 82 160 64 144 58 C140 44 134 30 124 18 Z" fill={RED_DARK} opacity="0.55" />
        <circle cx="180" cy="108" r="12" fill={WHITE} />

        {/* kulaklar */}
        <circle cx="52" cy="126" r="10" fill={SKIN_DARK} />
        <circle cx="148" cy="126" r="10" fill={SKIN_DARK} />

        {/* yüz */}
        <ellipse cx="100" cy="124" rx="48" ry="36" fill={SKIN} />

        {/* sakal */}
        <path
          d="M50 122 C42 160 62 204 100 212 C138 204 158 160 150 122 C140 146 122 154 100 154 C78 154 60 146 50 122 Z"
          fill={WHITE}
        />
        <g fill={WHITE}>
          <circle cx="58" cy="168" r="12" />
          <circle cx="72" cy="190" r="13" />
          <circle cx="100" cy="200" r="14" />
          <circle cx="128" cy="190" r="13" />
          <circle cx="142" cy="168" r="12" />
        </g>

        {/* yanaklar */}
        <circle cx="72" cy="134" r="9" fill="#f08a7e" opacity="0.45" />
        <circle cx="128" cy="134" r="9" fill="#f08a7e" opacity="0.45" />

        {/* kaşlar */}
        <g
          fill={WHITE}
          style={{ transform: looking || laughing ? 'translateY(-5px)' : 'none', transition: 'transform 0.25s' }}
        >
          <path d="M70 110 C74 100 88 100 93 108 C86 106 78 107 70 110 Z" stroke={FUR} strokeWidth="1" />
          <path d="M130 110 C126 100 112 100 107 108 C114 106 122 107 130 110 Z" stroke={FUR} strokeWidth="1" />
        </g>

        {/* gözler */}
        {laughing ? (
          <g stroke={INK} strokeWidth="3.5" strokeLinecap="round" fill="none">
            <path d="M75 122 Q82 114 89 122" />
            <path d="M111 122 Q118 114 125 122" />
          </g>
        ) : (
          <>
            {eye(82)}
            {winking ? (
              <path d="M111 121 Q118 114 125 121" stroke={INK} strokeWidth="3.5" strokeLinecap="round" fill="none" />
            ) : (
              eye(118)
            )}
          </>
        )}

        {/* ağız */}
        {looking ? (
          <ellipse cx="100" cy="158" rx="6" ry="8" fill="#7a1f1f" />
        ) : laughing ? (
          <path d="M86 152 Q100 174 114 152 Z" fill="#7a1f1f" />
        ) : (
          <path d="M88 153 Q100 165 112 153 Q100 159 88 153 Z" fill="#7a1f1f" />
        )}

        {/* bıyık */}
        <path
          d="M100 146 C92 136 74 136 66 150 C78 156 92 155 100 149 C108 155 122 156 134 150 C126 136 108 136 100 146 Z"
          fill={WHITE}
          stroke={FUR}
          strokeWidth="1.2"
        />

        {/* burun */}
        <circle cx="100" cy="136" r="8.5" fill="#ee9c86" />
        <circle cx="97" cy="133" r="2.5" fill={WHITE} opacity="0.5" />

        {/* şapka kürkü */}
        <rect x="36" y="84" width="128" height="24" rx="12" fill={WHITE} />
        <path d="M48 96 h104" stroke={FUR} strokeWidth="2" strokeDasharray="2 7" strokeLinecap="round" />
      </g>
    </svg>
  );
}

// Kartın kenarını tutan eldivenler (kartın önünde durur)
function SantaHands() {
  const mitten = (x, flip) => (
    <g transform={`translate(${x} 184) scale(${flip ? -1 : 1} 1)`}>
      <rect x="-14" y="2" width="28" height="12" rx="5" fill={WHITE} />
      <path d="M-15 4 C-17 -14 -6 -20 4 -18 C14 -16 17 -6 15 4 Z" fill={GREEN} />
      <path d="M8 -6 C16 -12 22 -6 18 0 C16 3 12 3 10 2 Z" fill={GREEN} />
    </g>
  );
  return (
    <svg viewBox="0 0 200 220" className="ss-santa-svg">
      {mitten(58, false)}
      {mitten(142, true)}
    </svg>
  );
}

function useSantaMood(excite) {
  const [mood, setMood] = useState('idle');
  const [blink, setBlink] = useState(false);
  const [bubble, setBubble] = useState('');
  const [override, setOverride] = useState(false);
  const pokeTimer = useRef(null);

  // Boşta animasyon zaman çizelgesi
  useEffect(() => {
    const ac = new AbortController();
    const { signal } = ac;
    const say = (m, text = '') => {
      setMood(m);
      setBubble(text);
    };

    const lookSequence = async () => {
      say('look', 'Ooo!');
      await wait(1800, signal);
      say('idle');
      await wait(350, signal);
      say('wink');
      await wait(900, signal);
      say('idle');
    };

    (async () => {
      try {
        await wait(excite ? 900 : 1600, signal);
        if (excite) await lookSequence();
        for (;;) {
          await wait(rand(3500, 6500), signal);
          const r = Math.random();
          if (r < 0.55) await lookSequence();
          else if (r < 0.8) {
            say('wink');
            await wait(900, signal);
            say('idle');
          } else {
            say('hoho', 'Ho ho ho!');
            await wait(1800, signal);
            say('idle');
          }
        }
      } catch {
        // iptal edildi
      }
    })();
    return () => ac.abort();
  }, [excite]);

  // Göz kırpma (blink)
  useEffect(() => {
    let t;
    const loop = () => {
      t = setTimeout(() => {
        setBlink(true);
        setTimeout(() => setBlink(false), 130);
        loop();
      }, rand(2200, 5000));
    };
    loop();
    return () => clearTimeout(t);
  }, []);

  // Tıklanınca bir süreliğine "Ho ho ho!" (zaman çizelgesi arkada devam eder)
  const poke = () => {
    clearTimeout(pokeTimer.current);
    setOverride(true);
    pokeTimer.current = setTimeout(() => setOverride(false), 1600);
  };
  useEffect(() => () => clearTimeout(pokeTimer.current), []);

  return override
    ? { mood: 'hoho', blink, bubble: 'Ho ho ho!', poke }
    : { mood, blink, bubble, poke };
}

export default function Santa({ excite, onPoke }) {
  const { mood, blink, bubble, poke } = useSantaMood(excite);
  const click = () => {
    poke();
    onPoke?.();
  };
  return (
    <>
      <div className="ss-santa back" onClick={click} title="Ho ho ho!">
        <SantaBack mood={mood} blink={blink} />
      </div>
      <div className="ss-santa front" aria-hidden="true">
        <SantaHands />
      </div>
      {bubble && (
        <div key={bubble + mood} className="ss-bubble">
          {bubble}
        </div>
      )}
    </>
  );
}
