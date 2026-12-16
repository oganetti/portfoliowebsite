// Yılbaşı müziği: dosya yok, Web Audio ile tarayıcıda sentezlenir.
// Jingle Bells (J. Pierpont, 1857) ve We Wish You a Merry Christmas (geleneksel) — ikisi de kamu malı.

const NOTE = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const freq = (n) => {
  // "E5", "F#4" gibi
  const m = /^([A-G])(#?)(\d)$/.exec(n);
  const semis = NOTE[m[1]] + (m[2] ? 1 : 0) + (Number(m[3]) + 1) * 12;
  return 440 * Math.pow(2, (semis - 69) / 12);
};

// [nota, vuruş]
const JINGLE = {
  bpm: 168,
  bells: true,
  melody: [
    ['E5', 1], ['E5', 1], ['E5', 2],
    ['E5', 1], ['E5', 1], ['E5', 2],
    ['E5', 1], ['G5', 1], ['C5', 1.5], ['D5', 0.5],
    ['E5', 4],
    ['F5', 1], ['F5', 1], ['F5', 1.5], ['F5', 0.5],
    ['F5', 1], ['E5', 1], ['E5', 1], ['E5', 0.5], ['E5', 0.5],
    ['E5', 1], ['D5', 1], ['D5', 1], ['E5', 1],
    ['D5', 2], ['G5', 2],
    ['E5', 1], ['E5', 1], ['E5', 2],
    ['E5', 1], ['E5', 1], ['E5', 2],
    ['E5', 1], ['G5', 1], ['C5', 1.5], ['D5', 0.5],
    ['E5', 4],
    ['F5', 1], ['F5', 1], ['F5', 1.5], ['F5', 0.5],
    ['F5', 1], ['E5', 1], ['E5', 1], ['E5', 0.5], ['E5', 0.5],
    ['G5', 1], ['G5', 1], ['F5', 1], ['D5', 1],
    ['C5', 4],
  ],
  // her ölçü (4 vuruş) için akor: [bas, akor notaları]
  barBeats: 4,
  chords: [
    'C', 'C', 'C', 'C', 'F', 'C', 'G7', 'G',
    'C', 'C', 'C', 'C', 'F', 'C', 'G7', 'C',
  ],
};

const WISH = {
  bpm: 150,
  bells: false,
  pickup: 1,
  melody: [
    ['G4', 1],
    ['C5', 1], ['C5', 0.5], ['D5', 0.5], ['C5', 0.5], ['B4', 0.5],
    ['A4', 1], ['A4', 1], ['A4', 1],
    ['D5', 1], ['D5', 0.5], ['E5', 0.5], ['D5', 0.5], ['C5', 0.5],
    ['B4', 1], ['G4', 1], ['G4', 1],
    ['E5', 1], ['E5', 0.5], ['F5', 0.5], ['E5', 0.5], ['D5', 0.5],
    ['C5', 1], ['A4', 1], ['G4', 0.5], ['G4', 0.5],
    ['A4', 1], ['D5', 1], ['B4', 1],
    ['C5', 2], [null, 1],
  ],
  barBeats: 3,
  chords: ['C', 'F', 'D7', 'G', 'C', 'F', 'G7', 'C'],
};

const CHORDS = {
  C: ['C3', ['E4', 'G4', 'C4']],
  F: ['F2', ['F4', 'A4', 'C4']],
  G: ['G2', ['G4', 'B3', 'D4']],
  G7: ['G2', ['F4', 'B3', 'D4']],
  D7: ['D3', ['F#4', 'A4', 'C4']],
};

const SONGS = [JINGLE, WISH];

export function createMusic() {
  let ctx = null;
  let master, wet, noiseBuf;
  let timer = null;
  let events = [];
  let songStart = 0;
  let songLen = 0;
  let songIndex = 0;
  let cursor = 0;

  function setup() {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain();
    master.gain.value = 0.0001;
    master.connect(ctx.destination);

    // basit yankı: gecikme + geri besleme
    const delay = ctx.createDelay();
    delay.delayTime.value = 0.21;
    const fb = ctx.createGain();
    fb.gain.value = 0.28;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 2400;
    wet = ctx.createGain();
    wet.gain.value = 0.25;
    wet.connect(delay);
    delay.connect(lp);
    lp.connect(fb);
    fb.connect(delay);
    lp.connect(master);

    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 0.3, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }

  function out(node) {
    node.connect(master);
    node.connect(wet);
  }

  // çan / müzik kutusu sesi
  function bell(t, f, dur, vol = 0.22) {
    const partials = [
      [1, 1, 'sine'],
      [2.0, 0.25, 'sine'],
      [2.76, 0.12, 'sine'],
      [5.4, 0.05, 'sine'],
    ];
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(0.6, dur * 2.2));
    out(g);
    for (const [mult, amp, type] of partials) {
      const o = ctx.createOscillator();
      const og = ctx.createGain();
      o.type = type;
      o.frequency.value = f * mult;
      og.gain.value = amp;
      o.connect(og).connect(g);
      o.start(t);
      o.stop(t + Math.max(0.7, dur * 2.3));
    }
  }

  function pad(t, f, dur, vol = 0.035) {
    const o = ctx.createOscillator();
    o.type = 'triangle';
    o.frequency.value = f;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.05);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g);
    out(g);
    o.start(t);
    o.stop(t + dur + 0.05);
  }

  function jingle(t, vol) {
    const src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 6500;
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.14);
    src.connect(hp).connect(g).connect(master);
    src.start(t);
    src.stop(t + 0.2);
  }

  function buildSong(song, start) {
    const spb = 60 / song.bpm;
    const evs = [];
    let beat = 0;
    for (const [n, len] of song.melody) {
      if (n) evs.push({ t: start + beat * spb, kind: 'bell', n, dur: len * spb });
      beat += len;
    }
    const total = beat;
    const offset = song.pickup || 0;
    song.chords.forEach((c, i) => {
      const [bass, notes] = CHORDS[c];
      const barStart = offset + i * song.barBeats;
      const second = song.barBeats === 4 ? 2 : null;
      evs.push({ t: start + barStart * spb, kind: 'pad', f: freq(bass), dur: song.barBeats * spb * 0.9, vol: 0.06 });
      if (second !== null) evs.push({ t: start + (barStart + second) * spb, kind: 'pad', f: freq(bass), dur: 2 * spb * 0.9, vol: 0.045 });
      notes.forEach((nn, k) =>
        evs.push({ t: start + (barStart + (k === 0 ? 0 : 1)) * spb + k * 0.015, kind: 'pad', f: freq(nn), dur: song.barBeats * spb * 0.85, vol: 0.022 })
      );
    });
    if (song.bells) {
      for (let b = 0; b < total; b += 0.5) {
        evs.push({ t: start + b * spb, kind: 'jingle', vol: b % 1 === 0 ? 0.05 : 0.022 });
      }
    }
    evs.sort((a, b) => a.t - b.t);
    return { evs, len: total * spb };
  }

  function queueNext(start) {
    const song = SONGS[songIndex % SONGS.length];
    songIndex++;
    const { evs, len } = buildSong(song, start);
    events = evs;
    cursor = 0;
    songStart = start;
    songLen = len;
  }

  function tick() {
    const horizon = ctx.currentTime + 0.35;
    while (cursor < events.length && events[cursor].t < horizon) {
      const e = events[cursor++];
      const t = Math.max(e.t, ctx.currentTime + 0.01);
      if (e.kind === 'bell') bell(t, freq(e.n), e.dur);
      else if (e.kind === 'pad') pad(t, e.f, e.dur, e.vol);
      else if (e.kind === 'jingle') jingle(t, e.vol);
    }
    if (cursor >= events.length && ctx.currentTime > songStart + songLen - 0.3) {
      queueNext(songStart + songLen + 1.2); // şarkılar arası kısa sessizlik
    }
  }

  return {
    get playing() {
      return !!timer;
    },
    async start() {
      if (!ctx) setup();
      if (ctx.state !== 'running') await ctx.resume();
      if (timer) return;
      master.gain.cancelScheduledValues(ctx.currentTime);
      master.gain.setValueAtTime(master.gain.value, ctx.currentTime);
      master.gain.exponentialRampToValueAtTime(0.55, ctx.currentTime + 0.8);
      if (!events.length) queueNext(ctx.currentTime + 0.15);
      timer = setInterval(tick, 90);
      tick();
    },
    stop() {
      if (!ctx || !timer) return;
      clearInterval(timer);
      timer = null;
      master.gain.cancelScheduledValues(ctx.currentTime);
      master.gain.setValueAtTime(master.gain.value, ctx.currentTime);
      master.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.4);
      // kaldığı yerden değil, bir sonraki açılışta yeni şarkıdan başlasın
      events = [];
      setTimeout(() => {
        if (!timer && ctx.state === 'running') ctx.suspend();
      }, 500);
    },
  };
}
