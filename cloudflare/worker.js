// Serves the game, keeps the world ranking (one row per player and stage, their best score) and the players' accounts.
// The score is sent by the player's own browser, so a determined cheater can send a false one.
const HEAD = { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'access-control-allow-origin': '*', 'access-control-allow-methods': 'GET, POST, OPTIONS', 'access-control-allow-headers': 'content-type', 'access-control-max-age': '86400' };
const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: HEAD });
const whole = (v, lo, hi) => Number.isInteger(v) && v >= lo && v <= hi;
const BAD = /fuck|shit|cunt|bitch|nigg|fagg|nazi|hitler|porn/;
const MAX = 300000; // far above any real stage score

function cleanName(t) {
  const n = String(t ?? '').normalize('NFKC').replace(/[\p{C}\u200b-\u200f\u202a-\u202e\u2066-\u2069]/gu, '').replace(/\s+/g, ' ').trim(), s = [...n].slice(0, 12).join('').trim();
  const flat = s.toLowerCase().replace(/[013457@$!]/g, c => ({ 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't', '@': 'a', $: 's', '!': 'i' })[c]).replace(/[^a-z]/g, '');
  return !s || BAD.test(flat) ? 'Shall fan' : s;
}

let ready = null; // the table is made the first time it is needed
const table = db => ready ??= db.batch([
  db.prepare('CREATE TABLE IF NOT EXISTS scores (stage INTEGER NOT NULL, id TEXT NOT NULL, name TEXT NOT NULL, skin INTEGER NOT NULL, score INTEGER NOT NULL, at INTEGER NOT NULL, PRIMARY KEY (stage, id))'),
  db.prepare('CREATE INDEX IF NOT EXISTS best ON scores (stage, score DESC, at)'),
]).catch(e => { ready = null; throw e });

async function ladder(url, db) {
  const stage = Number(url.searchParams.get('stage') || NaN), id = url.searchParams.get('id') || '';
  if (!whole(stage, 0, 9)) return json({ error: 'stage' }, 400);
  const { results } = await db.prepare('SELECT id, name, skin, score FROM scores WHERE stage = ? ORDER BY score DESC, at LIMIT 10').bind(stage).all();
  return json({ rows: results.map(r => ({ n: r.name, k: r.skin, s: r.score, me: r.id === id })) }); // player ids stay on the server
}

async function score(req, db) {
  const text = await req.text(); if (text.length > 1000) return json({ error: 'size' }, 400);
  let b; try { b = JSON.parse(text) } catch { return json({ error: 'json' }, 400) }
  if (!b || !/^[0-9a-f]{32}$/.test(b.id) || !whole(b.stage, 0, 9) || !whole(b.skin, 0, 5) || !whole(b.score, 1, MAX)) return json({ error: 'fields' }, 400);
  await db.prepare('INSERT INTO scores (stage, id, name, skin, score, at) VALUES (?1, ?2, ?3, ?4, ?5, ?6) ON CONFLICT (stage, id) DO UPDATE SET name = excluded.name, skin = excluded.skin, score = excluded.score, at = excluded.at WHERE excluded.score >= scores.score').bind(b.stage, b.id, cleanName(b.name), b.skin, b.score, Date.now()).run();
  const r = await db.prepare('SELECT COUNT(*) + 1 AS rank FROM scores WHERE stage = ?1 AND score > (SELECT score FROM scores WHERE stage = ?1 AND id = ?2)').bind(b.stage, b.id).first();
  return json({ rank: r.rank });
}

// The weekly boss: one row per player with the best score, and whether they ever beat him. Runs that were lost count too.
// Until when each boss takes scores (the same date as `ends` in story.js). Keep the old ones: their rows stay as the final ladders
const WENDS = { aday: '2027-01-04T17:06:00Z' }, over = b => !WENDS[b] || Date.now() > Date.parse(WENDS[b]) + 36e5; // an hour more for runs that began in time
const WMAX = 900000; // a full weekly run is worth far more than a stage
let ready2 = null;
const table2 = db => ready2 ??= db.batch([
  db.prepare('CREATE TABLE IF NOT EXISTS weekly (boss TEXT NOT NULL, id TEXT NOT NULL, name TEXT NOT NULL, skin INTEGER NOT NULL, score INTEGER NOT NULL, won INTEGER NOT NULL, at INTEGER NOT NULL, PRIMARY KEY (boss, id))'),
  db.prepare('CREATE INDEX IF NOT EXISTS weekly_best ON weekly (boss, score DESC, at)'),
]).catch(e => { ready2 = null; throw e });
const isBoss = v => typeof v === 'string' && /^[a-z0-9]{2,16}$/.test(v);
const place = 'SELECT COUNT(*) + 1 AS rank FROM weekly WHERE boss = ?1 AND score > (SELECT score FROM weekly WHERE boss = ?1 AND id = ?2)';

async function weeklyList(url, db) {
  const boss = url.searchParams.get('boss'), id = url.searchParams.get('id') || '';
  if (!isBoss(boss)) return json({ error: 'boss' }, 400);
  const [top, all, own, at] = await db.batch([
    db.prepare('SELECT id, name, skin, score, won FROM weekly WHERE boss = ?1 ORDER BY score DESC, at LIMIT 50').bind(boss),
    db.prepare('SELECT COUNT(*) AS total, COALESCE(SUM(won), 0) AS won FROM weekly WHERE boss = ?1').bind(boss),
    db.prepare('SELECT skin, score, won FROM weekly WHERE boss = ?1 AND id = ?2').bind(boss, id),
    db.prepare(place).bind(boss, id),
  ]);
  const m = own.results[0];
  return json({ rows: top.results.map(r => ({ n: r.name, k: r.skin, s: r.score, w: r.won, me: r.id === id })), total: all.results[0].total, won: all.results[0].won, rank: m ? at.results[0].rank : 0, mine: m ? { k: m.skin, s: m.score, w: m.won } : null });
}

async function weeklyScore(req, db) {
  const text = await req.text(); if (text.length > 1000) return json({ error: 'size' }, 400);
  let b; try { b = JSON.parse(text) } catch { return json({ error: 'json' }, 400) }
  if (!b || !/^[0-9a-f]{32}$/.test(b.id) || !isBoss(b.boss) || !whole(b.skin, 0, 5) || !whole(b.score, 1, WMAX) || !whole(b.won, 0, 1)) return json({ error: 'fields' }, 400);
  if (over(b.boss)) return json({ error: 'over' }, 400);
  await db.prepare('INSERT INTO weekly (boss, id, name, skin, score, won, at) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7) ON CONFLICT (boss, id) DO UPDATE SET name = excluded.name, won = MAX(weekly.won, excluded.won), skin = CASE WHEN excluded.score > weekly.score THEN excluded.skin ELSE weekly.skin END, at = CASE WHEN excluded.score > weekly.score THEN excluded.at ELSE weekly.at END, score = MAX(weekly.score, excluded.score)').bind(b.boss, b.id, cleanName(b.name), b.skin, b.score, b.won, Date.now()).run();
  return json(await db.prepare(place).bind(b.boss, b.id).first());
}

// Accounts: an ID and a password, so that progress follows a player to other devices. No email and no real names.
// The browser turns the password into a key first (PBKDF2), so the password itself never comes here. Only a salted hash of that key is stored, and only a hash of each login token.
const PRIV = { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' }; // no other website may read these answers
const priv = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: PRIV });
const SAVE = 24000, KEEP = 180 * 864e5, DEVICES = 10; // size of a save, how long an unused login lasts, logins per account
let ready3 = null;
const table3 = db => ready3 ??= db.batch([
  db.prepare('CREATE TABLE IF NOT EXISTS accounts (uid INTEGER PRIMARY KEY, id TEXT NOT NULL UNIQUE, name TEXT NOT NULL, salt TEXT NOT NULL, hash TEXT NOT NULL, pid TEXT NOT NULL UNIQUE, data TEXT NOT NULL, rev INTEGER NOT NULL, made INTEGER NOT NULL, at INTEGER NOT NULL)'),
  db.prepare('CREATE TABLE IF NOT EXISTS sessions (hash TEXT PRIMARY KEY, uid INTEGER NOT NULL, at INTEGER NOT NULL)'),
  db.prepare('CREATE INDEX IF NOT EXISTS session_of ON sessions (uid, at)'),
]).catch(e => { ready3 = null; throw e });
const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join(''), fresh = n => hex(crypto.getRandomValues(new Uint8Array(n)));
const sha = async t => hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)));
const same = (a, b) => { let d = a.length ^ b.length; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i % b.length); return !d }; // takes equally long wherever they differ
const HEX32 = { test: v => typeof v === 'string' && /^[0-9a-f]{32}$/.test(v) }, HEX64 = { test: v => typeof v === 'string' && /^[0-9a-f]{64}$/.test(v) }, isId = v => typeof v === 'string' && /^[A-Za-z0-9_-]{3,16}$/.test(v);
const isSave = d => d && typeof d === 'object' && !Array.isArray(d);

async function login(db, uid) {
  const token = fresh(32), now = Date.now();
  await db.batch([
    db.prepare('INSERT INTO sessions (hash, uid, at) VALUES (?1, ?2, ?3)').bind(await sha(token), uid, now),
    db.prepare('DELETE FROM sessions WHERE at < ?1').bind(now - KEEP),
    db.prepare('DELETE FROM sessions WHERE uid = ?1 AND hash NOT IN (SELECT hash FROM sessions WHERE uid = ?1 ORDER BY at DESC, rowid DESC LIMIT ?2)').bind(uid, DEVICES),
  ]);
  return token;
}
const known = async (db, a, key) => HEX64.test(key) && same(await sha((a?.salt || 'none') + key), a?.hash || 'none');
// the ladder rows of a guest go to the account: the better score of each stage stays
const moveRows = (db, from, to) => [
  db.prepare('INSERT INTO scores (stage, id, name, skin, score, at) SELECT stage, ?2, name, skin, score, at FROM scores WHERE id = ?1 ON CONFLICT (stage, id) DO UPDATE SET name = excluded.name, skin = excluded.skin, score = excluded.score, at = excluded.at WHERE excluded.score > scores.score').bind(from, to),
  db.prepare('INSERT INTO weekly (boss, id, name, skin, score, won, at) SELECT boss, ?2, name, skin, score, won, at FROM weekly WHERE id = ?1 ON CONFLICT (boss, id) DO UPDATE SET won = MAX(weekly.won, excluded.won), skin = CASE WHEN excluded.score > weekly.score THEN excluded.skin ELSE weekly.skin END, at = CASE WHEN excluded.score > weekly.score THEN excluded.at ELSE weekly.at END, score = MAX(weekly.score, excluded.score)').bind(from, to),
  db.prepare('DELETE FROM scores WHERE id = ?1').bind(from), db.prepare('DELETE FROM weekly WHERE id = ?1').bind(from),
];

async function account(p, req, url, env) {
  const db = env.DB, from = req.headers.get('origin'); if (from && from !== url.origin) return priv({ error: 'origin' }, 403);
  let b = {}; if (req.method !== 'GET') { const text = await req.text(); if (text.length > SAVE + 1000) return priv({ error: 'size' }, 413); try { b = JSON.parse(text || '{}') } catch { return priv({ error: 'json' }, 400) } if (!isSave(b)) return priv({ error: 'json' }, 400) }
  await Promise.all([table(db), table2(db), table3(db)]);
  if (req.method === 'POST' && (p === '/api/account/new' || p === '/api/account/in')) {
    if (!isId(b.id) || !HEX64.test(b.key)) return priv({ error: 'fields' }, 400);
    const id = b.id.toLowerCase(), ip = req.headers.get('cf-connecting-ip') || 'none';
    if (env.LOGIN && !((await env.LOGIN.limit({ key: 'ip ' + ip })).success && (await env.LOGIN.limit({ key: 'id ' + id })).success)) return priv({ error: 'slow down' }, 429); // slows down guessing
    if (p === '/api/account/new') {
      if (!HEX32.test(b.pid) || !isSave(b.data) || JSON.stringify(b.data).length > SAVE) return priv({ error: 'fields' }, 400);
      const salt = fresh(16), hash = await sha(salt + b.key), now = Date.now(), pid = await db.prepare('SELECT 1 AS x FROM accounts WHERE pid = ?1').bind(b.pid).first() ? fresh(16) : b.pid;
      const a = await db.prepare('INSERT INTO accounts (id, name, salt, hash, pid, data, rev, made, at) VALUES (?1, ?2, ?3, ?4, ?5, ?6, 1, ?7, ?7) ON CONFLICT (id) DO NOTHING RETURNING uid').bind(id, b.id, salt, hash, pid, JSON.stringify(b.data), now).first();
      return a ? priv({ token: await login(db, a.uid), id: b.id, pid, rev: 1 }) : priv({ error: 'taken' }, 409);
    }
    const a = await db.prepare('SELECT * FROM accounts WHERE id = ?1').bind(id).first();
    if (!await known(db, a, b.key)) return priv({ error: 'wrong' }, 401); // the same answer for a wrong ID and a wrong password
    return priv({ token: await login(db, a.uid), id: a.name, pid: a.pid, rev: a.rev, data: JSON.parse(a.data) });
  }
  // everything below needs a login
  const token = (req.headers.get('authorization') || '').replace(/^Bearer /, ''), th = HEX64.test(token) ? await sha(token) : '', now = Date.now();
  const a = th && await db.prepare('SELECT a.*, s.at AS seen FROM sessions s JOIN accounts a ON a.uid = s.uid WHERE s.hash = ?1 AND s.at > ?2').bind(th, now - KEEP).first();
  if (!a) return priv({ error: 'login' }, 401);
  if (p === '/api/account' && req.method === 'GET') {
    if (now - a.seen > 864e5) await db.prepare('UPDATE sessions SET at = ?2 WHERE hash = ?1').bind(th, now).run();
    return priv({ id: a.name, pid: a.pid, rev: a.rev, data: JSON.parse(a.data) });
  }
  if (p === '/api/account' && req.method === 'PUT') { // a save counts only if it was made from the newest one; otherwise the browser gets that one, joins both and tries again
    if (!Number.isInteger(b.rev) || !isSave(b.data) || JSON.stringify(b.data).length > SAVE) return priv({ error: 'fields' }, 400);
    const r = await db.prepare('UPDATE accounts SET data = ?1, rev = rev + 1, at = ?2 WHERE uid = ?3 AND rev = ?4 RETURNING rev').bind(JSON.stringify(b.data), now, a.uid, b.rev).first();
    if (!r) { const n = await db.prepare('SELECT rev, data FROM accounts WHERE uid = ?1').bind(a.uid).first(); return priv({ error: 'older', rev: n.rev, data: JSON.parse(n.data) }, 409) }
    if (HEX32.test(b.from) && b.from !== a.pid && !await db.prepare('SELECT 1 AS x FROM accounts WHERE pid = ?1').bind(b.from).first()) await db.batch(moveRows(db, b.from, a.pid));
    return priv({ rev: r.rev });
  }
  if (p === '/api/account/out' && req.method === 'POST') { await db.prepare('DELETE FROM sessions WHERE hash = ?1').bind(th).run(); return priv({ ok: 1 }) }
  if (p === '/api/account/gone' && req.method === 'POST') { // for good: progress, logins and ladder rows
    if (env.LOGIN && !(await env.LOGIN.limit({ key: 'id ' + a.id })).success) return priv({ error: 'slow down' }, 429);
    if (!await known(db, a, b.key)) return priv({ error: 'wrong' }, 401);
    await db.batch([db.prepare('DELETE FROM sessions WHERE uid = ?1').bind(a.uid), db.prepare('DELETE FROM scores WHERE id = ?1').bind(a.pid), db.prepare('DELETE FROM weekly WHERE id = ?1').bind(a.pid), db.prepare('DELETE FROM accounts WHERE uid = ?1').bind(a.uid)]);
    return priv({ ok: 1 });
  }
  return priv({ error: 'not found' }, 404);
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url), p = url.pathname;
    if (p === '/ladder.js') return new Response(`window.LADDER = ${JSON.stringify(url.origin + '/api')};\n`, { headers: { 'content-type': 'text/javascript; charset=utf-8', 'cache-control': 'no-cache' } });
    if (!p.startsWith('/api/')) return env.ASSETS.fetch(req);
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: HEAD });
    if (env.LIMIT && !(await env.LIMIT.limit({ key: req.headers.get('cf-connecting-ip') || 'none' })).success) return json({ error: 'slow down' }, 429);
    try {
      if (p === '/api/account' || p.startsWith('/api/account/')) return await account(p, req, url, env);
      if (p === '/api/ladder' && req.method === 'GET') { await table(env.DB); return await ladder(url, env.DB) }
      if (p === '/api/score' && req.method === 'POST') { await table(env.DB); return await score(req, env.DB) }
      if (p === '/api/weekly' && req.method === 'GET') { await table2(env.DB); return await weeklyList(url, env.DB) }
      if (p === '/api/weekly' && req.method === 'POST') { await table2(env.DB); return await weeklyScore(req, env.DB) }
    } catch (e) { console.error(e); return json({ error: 'server' }, 500) }
    return json({ error: 'not found' }, 404);
  },
};
