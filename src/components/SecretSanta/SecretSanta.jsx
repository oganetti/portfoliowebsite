// components/SecretSanta/SecretSanta.jsx
// Yılbaşı çekilişi: oda kur / katıl → lobi → geri sayım → hediye alacağın kişi.
import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import Falling from './Falling';
import Santa from './Santa';
import { createMusic } from './music';
import './SecretSanta.css';

const FONT_HREF =
  'https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,600;9..144,800&family=Space+Mono:wght@400;700&display=swap';

function useFonts() {
  useEffect(() => {
    if (document.querySelector(`link[href="${FONT_HREF}"]`)) return;
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = FONT_HREF;
    document.head.appendChild(link);
  }, []);
}

// Arka plan müziği. Tarayıcılar sesi ancak bir tıklamadan sonra başlatmaya izin verir:
// tercih kapalı değilse sayfadaki ilk tıklamada otomatik başlar.
const MUSIC_PREF = 'cekilis:music';

function useMusic() {
  const engine = useRef(null);
  const [on, setOn] = useState(false);
  const wanted = useRef(localStorage.getItem(MUSIC_PREF) !== 'off');

  const getEngine = () => (engine.current ||= createMusic());

  const play = useCallback(() => {
    getEngine()
      .start()
      .then(() => setOn(true))
      .catch(() => setOn(false));
  }, []);

  useEffect(() => {
    const first = (e) => {
      if (e.target?.closest?.('.ss-music')) return; // müzik butonu kendi işini yapsın
      if (wanted.current && !getEngine().playing) play();
    };
    window.addEventListener('pointerdown', first);
    window.addEventListener('keydown', first);
    return () => {
      window.removeEventListener('pointerdown', first);
      window.removeEventListener('keydown', first);
      engine.current?.stop();
    };
  }, [play]);

  const toggle = (e) => {
    e.stopPropagation();
    if (getEngine().playing) {
      engine.current.stop();
      setOn(false);
      wanted.current = false;
      localStorage.setItem(MUSIC_PREF, 'off');
    } else {
      wanted.current = true;
      localStorage.setItem(MUSIC_PREF, 'on');
      play();
    }
  };

  const unlock = () => {
    if (wanted.current && !getEngine().playing) play();
  };

  return { on, toggle, unlock };
}

const nextYear = () => {
  const d = new Date();
  return d.getMonth() === 11 ? d.getFullYear() + 1 : d.getFullYear();
};

const sessionKey = (code) => `cekilis:${code}`;

function loadSession(code) {
  try {
    return JSON.parse(localStorage.getItem(sessionKey(code)) || 'null');
  } catch {
    return null;
  }
}

function saveSession(code, s) {
  localStorage.setItem(sessionKey(code), JSON.stringify(s));
}

function clearSession(code) {
  localStorage.removeItem(sessionKey(code));
}

async function api(action, payload) {
  const res = await fetch('/api/cekilis', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action, ...payload }),
  });
  let data = {};
  try {
    data = await res.json();
  } catch {
    // boş / JSON olmayan cevap
  }
  if (!res.ok) {
    const err = new Error(data.error || 'Bir şeyler ters gitti.');
    err.status = res.status;
    throw err;
  }
  return data;
}

// ---------------- Giriş ekranı ----------------
function Entry({ initialCode, onJoined, notice }) {
  const [mode, setMode] = useState(initialCode ? 'join' : 'create');
  const [name, setName] = useState('');
  const [code, setCode] = useState(initialCode || '');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const data =
        mode === 'create'
          ? await api('create', { name })
          : await api('join', { name, code: code.trim().toUpperCase() });
      onJoined(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="ss-card">
      <span className="ss-eyebrow">{nextYear()}</span>
      <h1 className="ss-title">Yılbaşı Çekilişi</h1>
      <p className="ss-sub">Oda kur, arkadaşlarını çağır, kurayı çek. Herkes kime hediye alacağını sadece kendisi görür.</p>

      {notice && <div className="ss-error ss-notice">{notice}</div>}

      {!initialCode && (
        <div className="ss-tabs">
          <button type="button" className={mode === 'create' ? 'active' : ''} onClick={() => setMode('create')}>
            Oda kur
          </button>
          <button type="button" className={mode === 'join' ? 'active' : ''} onClick={() => setMode('join')}>
            Odaya katıl
          </button>
        </div>
      )}

      <form onSubmit={submit} className="ss-form">
        {mode === 'join' && (
          <label>
            Oda kodu
            <input
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              placeholder="ABCDE"
              maxLength={5}
              autoCapitalize="characters"
              autoComplete="off"
              className="ss-code-input"
              required
            />
          </label>
        )}
        <label>
          İsmin
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Örn. Ogan"
            maxLength={30}
            autoFocus
            required
          />
        </label>
        {error && <div className="ss-error">{error}</div>}
        <button className="ss-primary" disabled={busy}>
          {busy ? '...' : mode === 'create' ? 'Odayı kur' : 'Katıl'}
        </button>
      </form>
    </div>
  );
}

// ---------------- Lobi ----------------
function Lobby({ state, session, onAction, error }) {
  const [copied, setCopied] = useState(false);
  const isAdmin = state.me?.isAdmin;
  const link = `${window.location.origin}/cekilis/${state.code}`;
  const enough = state.players.length >= 3;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      window.prompt('Linki kopyala:', link);
    }
  };

  return (
    <div className="ss-card">
      <div className="ss-room-head">
        <span className="ss-label">Oda kodu</span>
        <span className="ss-room-code">{state.code}</span>
        <button type="button" className="ss-ghost" onClick={copy}>
          {copied ? 'Kopyalandı ✓' : 'Davet linkini kopyala'}
        </button>
      </div>

      <h2 className="ss-h2">
        Odadakiler <span className="ss-count">{state.players.length}</span>
      </h2>
      <ul className="ss-players">
        {state.players.map((p) => (
          <li key={p.id} className={p.id === session.playerId ? 'me' : ''}>
            <span className="ss-avatar">{p.name.charAt(0).toLocaleUpperCase('tr')}</span>
            <span className="ss-pname">{p.name}</span>
            {p.id === state.adminId && <span className="ss-badge">oda sahibi</span>}
            {p.id === session.playerId && p.id !== state.adminId && <span className="ss-badge dim">sen</span>}
            {isAdmin && p.id !== state.adminId && (
              <button type="button" className="ss-kick" title="Çıkar" onClick={() => onAction('kick', { targetId: p.id })}>
                ×
              </button>
            )}
          </li>
        ))}
      </ul>

      {error && <div className="ss-error">{error}</div>}

      {isAdmin ? (
        <>
          <button className="ss-primary big" disabled={!enough} onClick={() => onAction('draw')}>
            Kurayı çek
          </button>
          {!enough && <p className="ss-hint">Kura için en az 3 kişi lazım.</p>}
          <p className="ss-hint">Herkes katıldıktan sonra bas. Kura çekildikten sonra kimse katılamaz.</p>
        </>
      ) : (
        <>
          <p className="ss-waiting">Oda sahibinin kurayı çekmesi bekleniyor…</p>
          <button type="button" className="ss-link" onClick={() => onAction('leave')}>
            Odadan çık
          </button>
        </>
      )}
    </div>
  );
}

// ---------------- Geri sayım + sonuç ----------------
function Reveal({ state, clockOffset, onRefresh }) {
  const [now, setNow] = useState(() => Date.now() + clockOffset);
  const remaining = Math.max(0, state.drawAt - now);
  const seconds = Math.ceil(remaining / 1000);

  useEffect(() => {
    if (state.target) return;
    const t = setInterval(() => setNow(Date.now() + clockOffset), 100);
    return () => clearInterval(t);
  }, [clockOffset, state.target]);

  // Geri sayım bitince sonucu sunucudan iste.
  useEffect(() => {
    if (remaining === 0 && !state.target) onRefresh();
  }, [remaining, state.target, onRefresh]);

  if (state.target) {
    return (
      <div className="ss-card ss-reveal">
        <span className="ss-eyebrow">Hediye alacağın kişi</span>
        <div className="ss-tag-row">
          <span className="ss-tag-label">Kimden</span>
          <span className="ss-tag-value">{state.me.name}</span>
        </div>
        <div className="ss-tag-row big">
          <span className="ss-tag-label">Kime</span>
          <span className="ss-target">{state.target}</span>
        </div>
        <p className="ss-hint">Kimseye söyleme. Bu sayfaya sonra tekrar girersen sonucun yine burada.</p>
      </div>
    );
  }

  if (remaining > 0) {
    return (
      <div className="ss-card ss-countdown-card">
        <p className="ss-sub">Kura çekiliyor…</p>
        <div key={seconds} className="ss-countdown">
          {seconds}
        </div>
      </div>
    );
  }

  return (
    <div className="ss-card ss-countdown-card">
      <p className="ss-sub">Sonuç geliyor…</p>
    </div>
  );
}

// ---------------- Ana bileşen ----------------
export default function SecretSanta() {
  const { code: urlCode } = useParams();
  const navigate = useNavigate();
  const code = urlCode?.toUpperCase();

  const [session, setSession] = useState(() => (code ? loadSession(code) : null));
  const [state, setState] = useState(null);
  const [clockOffset, setClockOffset] = useState(0);
  const [error, setError] = useState('');
  const [fatal, setFatal] = useState('');
  const inflight = useRef(false);
  useFonts();
  const music = useMusic();

  // URL değişince o odanın kayıtlı oturumunu yükle.
  useEffect(() => {
    setSession(code ? loadSession(code) : null);
    setState(null);
    setError('');
    setFatal('');
  }, [code]);

  const applyState = useCallback((s) => {
    setClockOffset(s.serverNow - Date.now());
    setState(s);
  }, []);

  const refresh = useCallback(async () => {
    if (!code || !session || inflight.current) return;
    inflight.current = true;
    try {
      const data = await api('state', { code, playerId: session.playerId, token: session.token });
      applyState(data.state);
      setFatal('');
    } catch (err) {
      if (err.status === 403 || err.status === 404) {
        // Odadan çıkarıldık ya da oda yok.
        clearSession(code);
        setSession(null);
        setState(null);
        setFatal(err.status === 403 ? 'Odadan çıkarıldın ya da oturumun geçersiz. Tekrar katılabilirsin.' : err.message);
      }
    } finally {
      inflight.current = false;
    }
  }, [code, session, applyState]);

  // Canlı güncelleme: lobi ve geri sayım boyunca sık sık sorgula, sonuç gelince dur.
  useEffect(() => {
    if (!session) return;
    refresh();
    if (state?.target) return;
    const interval = state?.status === 'drawn' ? 1000 : 1500;
    const t = setInterval(() => {
      if (document.visibilityState === 'visible') refresh();
    }, interval);
    return () => clearInterval(t);
  }, [session, refresh, state?.status, state?.target]);

  const onJoined = (data) => {
    const s = { playerId: data.playerId, token: data.token };
    const c = data.state.code;
    saveSession(c, s);
    applyState(data.state);
    setSession(s);
    if (c !== code) navigate(`/cekilis/${c}`, { replace: !!code });
  };

  const onAction = async (action, extra = {}) => {
    setError('');
    try {
      const data = await api(action, { code, playerId: session.playerId, token: session.token, ...extra });
      if (action === 'leave') {
        clearSession(code);
        setSession(null);
        setState(null);
        return;
      }
      applyState(data.state);
    } catch (err) {
      setError(err.message);
    }
  };

  let content;
  if (!session) {
    content = (
<Entry initialCode={code} onJoined={onJoined} notice={fatal} />
    );
  } else if (!state) {
    content = <div className="ss-card ss-loading">Yükleniyor…</div>;
  } else if (state.status === 'lobby') {
    content = <Lobby state={state} session={session} onAction={onAction} error={error} />;
  } else {
    content = <Reveal state={state} clockOffset={clockOffset} onRefresh={refresh} />;
  }

  return (
    <div className="ss-page">
      <Falling />
      <main className="ss-main">
        <div className="ss-stage">
          <Santa excite={state?.target || null} onPoke={music.unlock} />
          {content}
        </div>
      </main>
      <button
        type="button"
        className={`ss-music ${music.on ? 'on' : ''}`}
        onClick={music.toggle}
        aria-pressed={music.on}
        title={music.on ? 'Müziği kapat' : 'Müziği aç'}
      >
        <span className="ss-music-icon" aria-hidden="true">
          {music.on ? (
            <svg viewBox="0 0 24 24"><path d="M9 18V5l11-2v13" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" /><circle cx="6" cy="18" r="3" fill="currentColor" /><circle cx="17" cy="16" r="3" fill="currentColor" /></svg>
          ) : (
            <svg viewBox="0 0 24 24"><path d="M9 18V5l11-2v13" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" /><circle cx="6" cy="18" r="3" fill="currentColor" /><circle cx="17" cy="16" r="3" fill="currentColor" /><path d="M3 3l18 18" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" /></svg>
          )}
        </span>
        {music.on ? 'Müzik açık' : 'Müzik kapalı'}
      </button>
    </div>
  );
}
