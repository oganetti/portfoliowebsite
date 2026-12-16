// Yılbaşı çekilişi (Secret Santa) backend'i.
// Vercel'de /api/cekilis fonksiyonu, lokalde ise vite dev middleware'i bu handler'ı kullanır.
import { Redis } from '@upstash/redis';
import { randomBytes, randomInt } from 'node:crypto';

const ROOM_TTL_SECONDS = 60 * 60 * 24 * 30; // odalar 30 gün saklanır
const COUNTDOWN_MS = 5000;
const MAX_PLAYERS = 40;
const MAX_NAME_LENGTH = 30;
const MIN_PLAYERS = 3;

// ---------- Depolama ----------
// Vercel Marketplace'ten Upstash Redis eklenince KV_REST_API_* veya UPSTASH_REDIS_REST_* env'leri gelir.
// Hiçbiri yoksa (lokal geliştirme) bellek içi depoya düşer.
function createStore() {
  const url = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;

  if (url && token) {
    const redis = new Redis({ url, token });
    return {
      async getRoom(code) {
        return (await redis.get(`cekilis:room:${code}`)) || null;
      },
      async createRoom(code, room) {
        const ok = await redis.set(`cekilis:room:${code}`, room, { nx: true, ex: ROOM_TTL_SECONDS });
        return ok === 'OK';
      },
      async saveRoom(code, room) {
        await redis.set(`cekilis:room:${code}`, room, { ex: ROOM_TTL_SECONDS });
      },
      // Aynı anda birden fazla kişi katılırken veri kaybolmasın diye basit bir kilit.
      async withLock(code, fn) {
        const key = `cekilis:lock:${code}`;
        for (let i = 0; i < 40; i++) {
          const got = await redis.set(key, '1', { nx: true, px: 4000 });
          if (got === 'OK') {
            try {
              return await fn();
            } finally {
              await redis.del(key);
            }
          }
          await new Promise((r) => setTimeout(r, 75));
        }
        throw new HttpError(503, 'Sunucu meşgul, tekrar dene.');
      },
    };
  }

  if (process.env.VERCEL) {
    throw new HttpError(
      500,
      'Veritabanı bağlı değil. Vercel projesine Upstash Redis ekleyip yeniden deploy et.'
    );
  }

  const g = globalThis;
  g.__cekilisMemory ||= new Map();
  const mem = g.__cekilisMemory;
  return {
    async getRoom(code) {
      const v = mem.get(code);
      return v ? structuredClone(v) : null;
    },
    async createRoom(code, room) {
      if (mem.has(code)) return false;
      mem.set(code, structuredClone(room));
      return true;
    },
    async saveRoom(code, room) {
      mem.set(code, structuredClone(room));
    },
    async withLock(_code, fn) {
      return fn();
    },
  };
}

// ---------- Yardımcılar ----------
class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // karışan karakterler (0/O, 1/I) yok

function makeCode() {
  let s = '';
  for (let i = 0; i < 5; i++) s += CODE_ALPHABET[randomInt(CODE_ALPHABET.length)];
  return s;
}

const makeId = () => randomBytes(6).toString('hex');
const makeToken = () => randomBytes(18).toString('base64url');

function cleanName(name) {
  const n = String(name ?? '').replace(/\s+/g, ' ').trim();
  if (!n) throw new HttpError(400, 'İsim boş olamaz.');
  if (n.length > MAX_NAME_LENGTH) throw new HttpError(400, `İsim en fazla ${MAX_NAME_LENGTH} karakter olabilir.`);
  return n;
}

function cleanCode(code) {
  const c = String(code ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (c.length !== 5) throw new HttpError(400, 'Oda kodu 5 karakter olmalı.');
  return c;
}

// Fisher–Yates ile karıştırıp tek bir halka oluşturur: herkes sıradakine hediye alır.
// Böylece kimse kendine çıkmaz ve A↔B gibi kapalı küçük gruplar oluşmaz.
function drawAssignments(ids) {
  const arr = [...ids];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  const result = {};
  arr.forEach((id, i) => {
    result[id] = arr[(i + 1) % arr.length];
  });
  return result;
}

function auth(room, playerId, token) {
  const p = room.players.find((x) => x.id === playerId);
  if (!p || p.token !== token) throw new HttpError(403, 'Bu odada değilsin.');
  return p;
}

function publicState(room, me) {
  const now = Date.now();
  const revealed = room.status === 'drawn' && now >= room.drawAt;
  const state = {
    code: room.code,
    status: room.status,
    drawAt: room.drawAt ?? null,
    serverNow: now,
    adminId: room.adminId,
    players: room.players.map((p) => ({ id: p.id, name: p.name })),
    me: me ? { id: me.id, name: me.name, isAdmin: me.id === room.adminId } : null,
    target: null,
  };
  // Hediye alınacak kişi yalnızca o kişinin kendisine ve geri sayım bittikten sonra gönderilir.
  if (me && revealed) {
    const targetId = room.assignments?.[me.id];
    const target = room.players.find((p) => p.id === targetId);
    state.target = target ? target.name : null;
  }
  return state;
}

// ---------- Aksiyonlar ----------
async function handle(action, body) {
  const store = createStore();

  switch (action) {
    case 'create': {
      const name = cleanName(body.name);
      const admin = { id: makeId(), token: makeToken(), name };
      for (let attempt = 0; attempt < 10; attempt++) {
        const code = makeCode();
        const room = {
          code,
          createdAt: Date.now(),
          status: 'lobby',
          adminId: admin.id,
          players: [admin],
          assignments: null,
          drawAt: null,
        };
        if (await store.createRoom(code, room)) {
          return { playerId: admin.id, token: admin.token, state: publicState(room, admin) };
        }
      }
      throw new HttpError(500, 'Oda oluşturulamadı, tekrar dene.');
    }

    case 'join': {
      const code = cleanCode(body.code);
      const name = cleanName(body.name);
      return store.withLock(code, async () => {
        const room = await store.getRoom(code);
        if (!room) throw new HttpError(404, 'Böyle bir oda yok.');
        if (room.status !== 'lobby') throw new HttpError(409, 'Bu odada kura zaten çekildi.');
        if (room.players.length >= MAX_PLAYERS) throw new HttpError(409, 'Oda dolu.');
        if (room.players.some((p) => p.name.toLocaleLowerCase('tr') === name.toLocaleLowerCase('tr'))) {
          throw new HttpError(409, 'Bu isim zaten alınmış, farklı bir isim yaz.');
        }
        const player = { id: makeId(), token: makeToken(), name };
        room.players.push(player);
        await store.saveRoom(code, room);
        return { playerId: player.id, token: player.token, state: publicState(room, player) };
      });
    }

    case 'state': {
      const code = cleanCode(body.code);
      const room = await store.getRoom(code);
      if (!room) throw new HttpError(404, 'Oda bulunamadı (süresi dolmuş olabilir).');
      const me = auth(room, body.playerId, body.token);
      return { state: publicState(room, me) };
    }

    case 'kick':
    case 'leave': {
      const code = cleanCode(body.code);
      return store.withLock(code, async () => {
        const room = await store.getRoom(code);
        if (!room) throw new HttpError(404, 'Oda bulunamadı.');
        const me = auth(room, body.playerId, body.token);
        if (room.status !== 'lobby') throw new HttpError(409, 'Kura çekildikten sonra kimse çıkarılamaz.');
        let removeId = me.id;
        if (action === 'kick') {
          if (me.id !== room.adminId) throw new HttpError(403, 'Sadece oda sahibi birini çıkarabilir.');
          removeId = body.targetId;
          if (removeId === room.adminId) throw new HttpError(400, 'Oda sahibi kendini çıkaramaz.');
        } else if (me.id === room.adminId) {
          throw new HttpError(400, 'Oda sahibi odadan çıkamaz.');
        }
        room.players = room.players.filter((p) => p.id !== removeId);
        await store.saveRoom(code, room);
        return { state: publicState(room, action === 'kick' ? me : null) };
      });
    }

    case 'draw': {
      const code = cleanCode(body.code);
      return store.withLock(code, async () => {
        const room = await store.getRoom(code);
        if (!room) throw new HttpError(404, 'Oda bulunamadı.');
        const me = auth(room, body.playerId, body.token);
        if (me.id !== room.adminId) throw new HttpError(403, 'Kurayı sadece oda sahibi çekebilir.');
        if (room.status !== 'lobby') throw new HttpError(409, 'Kura zaten çekildi.');
        if (room.players.length < MIN_PLAYERS) {
          throw new HttpError(400, `Kura için en az ${MIN_PLAYERS} kişi lazım.`);
        }
        room.assignments = drawAssignments(room.players.map((p) => p.id));
        room.status = 'drawn';
        room.drawAt = Date.now() + COUNTDOWN_MS;
        await store.saveRoom(code, room);
        return { state: publicState(room, me) };
      });
    }

    default:
      throw new HttpError(400, 'Bilinmeyen işlem.');
  }
}

async function readBody(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  if (typeof req.body === 'string') return JSON.parse(req.body || '{}');
  const chunks = [];
  let size = 0;
  for await (const c of req) {
    size += c.length;
    if (size > 10_000) throw new HttpError(413, 'İstek çok büyük.');
    chunks.push(c);
  }
  const raw = Buffer.concat(chunks).toString('utf8');
  return raw ? JSON.parse(raw) : {};
}

function send(res, status, data) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(data));
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return send(res, 405, { error: 'Sadece POST.' });
  try {
    const body = await readBody(req);
    const data = await handle(body.action, body);
    send(res, 200, data);
  } catch (err) {
    if (err instanceof HttpError) return send(res, err.status, { error: err.message });
    if (err instanceof SyntaxError) return send(res, 400, { error: 'Geçersiz istek.' });
    console.error(err);
    send(res, 500, { error: 'Sunucu hatası.' });
  }
}

export { drawAssignments };
