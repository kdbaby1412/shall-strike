// Serves the game, keeps the world ranking (one row per player and stage, their best score) and the players' accounts.
// The score is sent by the player's own browser, so a determined cheater can send a false one.
import * as W from '../wallet.js';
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
  if (!whole(stage, 0, 30) || stage === 10) return json({ error: 'stage' }, 400);
  const { results } = await db.prepare('SELECT id, name, skin, score FROM scores WHERE stage = ? ORDER BY score DESC, at LIMIT 10').bind(stage).all();
  return json({ rows: results.map(r => ({ n: r.name, k: r.skin, s: r.score, me: r.id === id })) }); // player ids stay on the server
}

async function score(req, db) {
  const text = await req.text(); if (text.length > 1000) return json({ error: 'size' }, 400);
  let b; try { b = JSON.parse(text) } catch { return json({ error: 'json' }, 400) }
  if (!b || !/^[0-9a-f]{32}$/.test(b.id) || !whole(b.stage, 0, 30) || b.stage === 10 || !whole(b.skin, 0, 5) || !whole(b.score, 1, MAX)) return json({ error: 'fields' }, 400);
  await db.prepare('INSERT INTO scores (stage, id, name, skin, score, at) VALUES (?1, ?2, ?3, ?4, ?5, ?6) ON CONFLICT (stage, id) DO UPDATE SET name = excluded.name, skin = excluded.skin, score = excluded.score, at = excluded.at WHERE excluded.score >= scores.score').bind(b.stage, b.id, cleanName(b.name), b.skin, b.score, Date.now()).run();
  const r = await db.prepare('SELECT COUNT(*) + 1 AS rank FROM scores WHERE stage = ?1 AND score > (SELECT score FROM scores WHERE stage = ?1 AND id = ?2)').bind(b.stage, b.id).first();
  return json({ rank: r.rank });
}

// The weekly boss: one row per player with the best score, and whether they ever beat him. Runs that were lost count too.
// Until when each boss takes scores (the same date as `ends` in story.js). Keep the old ones: their rows stay as the final ladders
const WENDS = { lily: '2027-01-11T17:06:00Z', aday: '2027-01-04T17:06:00Z' }, over = b => !WENDS[b] || Date.now() > Date.parse(WENDS[b]) + 36e5; // an hour more for runs that began in time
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
const SAVE = 60000, KEEP = 180 * 864e5, DEVICES = 10; // size of a save, how long an unused login lasts, logins per account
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

// A win over a stage of Chapter 3 is kept in `songs`. An older page dropped those, so they are filled in from the world ranking, which only holds wins
async function whole3(db, a) {
  const d = JSON.parse(a.data), r = await db.prepare('SELECT MAX(stage) AS top FROM scores WHERE id = ?1 AND stage > 20').bind(a.pid).first();
  if (r?.top) { d.songs = { ...(isSave(d.songs) ? d.songs : {}) }; for (let i = 21; i <= r.top; i++) d.songs[i] = 1 }
  return d;
}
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
  await Promise.all([table(db), table2(db), table3(db), table4(db)]);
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
    return priv({ token: await login(db, a.uid), id: a.name, pid: a.pid, rev: a.rev, data: await whole3(db, a) });
  }
  // everything below needs a login
  const token = (req.headers.get('authorization') || '').replace(/^Bearer /, ''), th = HEX64.test(token) ? await sha(token) : '', now = Date.now();
  const a = th && await db.prepare('SELECT a.*, s.at AS seen FROM sessions s JOIN accounts a ON a.uid = s.uid WHERE s.hash = ?1 AND s.at > ?2').bind(th, now - KEEP).first();
  if (!a) return priv({ error: 'login' }, 401);
  if (p === '/api/account' && req.method === 'GET') {
    if (now - a.seen > 864e5) await db.prepare('UPDATE sessions SET at = ?2 WHERE hash = ?1').bind(th, now).run();
    return priv({ id: a.name, pid: a.pid, rev: a.rev, data: await whole3(db, a), ...(await isAdmin(db, a.uid) ? { admin: 1 } : {}) });
  }
  if (p === '/api/account' && req.method === 'PUT') { // a save counts only if it was made from the newest one; otherwise the browser gets that one, joins both and tries again
    if (!Number.isInteger(b.rev) || !isSave(b.data) || JSON.stringify(b.data).length > SAVE) return priv({ error: 'fields' }, 400);
    const r = await db.prepare('UPDATE accounts SET data = ?1, rev = rev + 1, at = ?2 WHERE uid = ?3 AND rev = ?4 RETURNING rev').bind(JSON.stringify(b.data), now, a.uid, b.rev).first();
    if (!r) { const n = await db.prepare('SELECT rev, data FROM accounts WHERE uid = ?1').bind(a.uid).first(); return priv({ error: 'older', rev: n.rev, data: await whole3(db, { data: n.data, pid: a.pid }) }, 409) }
    if (HEX32.test(b.from) && b.from !== a.pid && !await db.prepare('SELECT 1 AS x FROM accounts WHERE pid = ?1').bind(b.from).first()) { await db.batch(moveRows(db, b.from, a.pid)); await moveWallet(db, b.from, a.pid) }
    return priv({ rev: r.rev });
  }
  if (p === '/api/account/out' && req.method === 'POST') { await db.prepare('DELETE FROM sessions WHERE hash = ?1').bind(th).run(); return priv({ ok: 1 }) }
  if (p === '/api/account/gone' && req.method === 'POST') { // for good: progress, logins and ladder rows
    if (env.LOGIN && !(await env.LOGIN.limit({ key: 'id ' + a.id })).success) return priv({ error: 'slow down' }, 429);
    if (!await known(db, a, b.key)) return priv({ error: 'wrong' }, 401);
    await db.batch([db.prepare('DELETE FROM sessions WHERE uid = ?1').bind(a.uid), db.prepare('DELETE FROM scores WHERE id = ?1').bind(a.pid), db.prepare('DELETE FROM weekly WHERE id = ?1').bind(a.pid), db.prepare('DELETE FROM wallets WHERE pid = ?1').bind(a.pid), db.prepare('DELETE FROM online WHERE pid = ?1').bind(a.pid), db.prepare('DELETE FROM gifts WHERE pid = ?1').bind(a.pid), db.prepare('DELETE FROM admins WHERE uid = ?1').bind(a.uid), db.prepare('DELETE FROM accounts WHERE uid = ?1').bind(a.uid)]);
    return priv({ ok: 1 });
  }
  return priv({ error: 'not found' }, 404);
}

// ---------- the vending machine ----------
// Tabs and friends of every player, guests too, are kept here and not in the browser. A player is known by the secret id of the device or account (pid); anybody else only ever sees a short code made from it.
let ready4 = null;
const table4 = db => ready4 ??= db.batch([
  db.prepare('CREATE TABLE IF NOT EXISTS wallets (pid TEXT PRIMARY KEY, code TEXT NOT NULL UNIQUE, data TEXT NOT NULL, rev INTEGER NOT NULL, made INTEGER NOT NULL, at INTEGER NOT NULL)'),
  db.prepare('CREATE INDEX IF NOT EXISTS wallet_at ON wallets (at DESC)'),
  db.prepare('CREATE TABLE IF NOT EXISTS gifts (id INTEGER PRIMARY KEY, nonce TEXT NOT NULL UNIQUE, pid TEXT NOT NULL, box INTEGER NOT NULL, tabs INTEGER NOT NULL, friend TEXT NOT NULL, note TEXT NOT NULL, who INTEGER NOT NULL, at INTEGER NOT NULL, seen INTEGER)'),
  db.prepare('CREATE INDEX IF NOT EXISTS gift_of ON gifts (pid, seen)'),
  db.prepare('CREATE TABLE IF NOT EXISTS online (pid TEXT PRIMARY KEY, at INTEGER NOT NULL, since INTEGER NOT NULL, place TEXT NOT NULL, stage INTEGER NOT NULL, lvl INTEGER NOT NULL)'), // who has the game open, for the owner only
  db.prepare('CREATE TABLE IF NOT EXISTS admins (uid INTEGER PRIMARY KEY)'), // filled by hand in the database, never from the website
]).catch(e => { ready4 = null; throw e });
const isAdmin = async (db, uid) => !!await db.prepare('SELECT 1 AS x FROM admins WHERE uid = ?1').bind(uid).first();
const rnd = () => crypto.getRandomValues(new Uint32Array(1))[0] / 2 ** 32, codeOf = async pid => (await sha('code ' + pid)).slice(0, 8).toUpperCase();
async function purse(db, pid, pet) { // the player's wallet, made the first time it is needed
  const get = () => db.prepare('SELECT * FROM wallets WHERE pid = ?1').bind(pid).first(); let w = await get();
  if (!w) { const now = Date.now(); await db.prepare('INSERT INTO wallets (pid, code, data, rev, made, at) VALUES (?1, ?2, ?3, 1, ?4, ?4) ON CONFLICT DO NOTHING').bind(pid, await codeOf(pid), JSON.stringify({ ...W.fresh(rnd), ...(W.START.includes(pet) ? { own: [pet] } : {}) }), now).run(); w = await get() }
  return w;
}
// changes a wallet; if something else changed it in between, starts again from the newest one. more: statements that belong to the change and go in the same step
async function change(db, pid, f, only = '', args = [], more = null) {
  for (let i = 0; i < 6; i++) {
    const row = await purse(db, pid), w = JSON.parse(row.data), out = f(w); if (out?.error) return { error: out.error, w, code: row.code };
    const L = await db.batch([db.prepare(`UPDATE wallets SET data = ?1, rev = rev + 1, at = ?2 WHERE pid = ?3 AND rev = ?4 ${only} RETURNING rev`).bind(JSON.stringify(w), Date.now(), pid, row.rev, ...args), ...(more ? more(row.rev + 1) : [])]);
    if (L[0].results.length) return { out, w, code: row.code }; if (only && (await purse(db, pid)).rev === row.rev) return { error: 'gone', w, code: row.code };
  }
  throw new Error('busy');
}
async function moveWallet(db, from, to) { // a guest logs in: tabs, friends and unopened boxes come along
  const g = await db.prepare('DELETE FROM wallets WHERE pid = ?1 RETURNING data').bind(from).first(); if (g) await change(db, to, w => W.meet(w, JSON.parse(g.data)));
  await db.batch([db.prepare('UPDATE gifts SET pid = ?2 WHERE pid = ?1').bind(from, to), db.prepare('DELETE FROM online WHERE pid = ?1').bind(from)]);
  await db.prepare("DELETE FROM gifts WHERE pid = ?1 AND who = 0 AND seen IS NULL AND (friend = ?2 AND EXISTS (SELECT 1 FROM wallets, json_each(wallets.data, '$.own') WHERE wallets.pid = ?1 AND json_each.value = ?2) OR EXISTS (SELECT 1 FROM gifts b WHERE b.pid = ?1 AND b.who = 0 AND b.friend = gifts.friend AND (b.id < gifts.id OR b.id > gifts.id AND b.seen IS NOT NULL)))").bind(to, W.WELCOME.id).run(); // only one Remi and one launch ticket for one player
}
const body = async (req, max) => { const t = await req.text(); if (t.length > max) return null; try { const b = JSON.parse(t); return isSave(b) ? b : null } catch { return null } };

async function wallet(req, url, env) {
  const db = env.DB, from = req.headers.get('origin'); if (from && from !== url.origin) return priv({ error: 'origin' }, 403); if (req.method !== 'POST') return priv({ error: 'method' }, 405);
  const b = await body(req, 20000); if (!b || !HEX32.test(b.pid)) return priv({ error: 'fields' }, 400); await Promise.all([table3(db), table4(db)]);
  const now = Date.now(), done = async (r, status = 200) => { const boxes = (await db.prepare('SELECT id, tabs, friend, note FROM gifts WHERE pid = ?1 AND box = 1 AND seen IS NULL ORDER BY id LIMIT 9').bind(b.pid).all()).results; return priv({ ...(r.error ? { error: r.error } : r.out || {}), ...W.view(r.w, now), code: r.code, boxes }, status) };
  if (b.op === 'open') { // looks inside; an account finds its welcome tabs the first time
    const row = await purse(db, b.pid, b.pet), w = JSON.parse(row.data), acc = !w.acc && !!await db.prepare('SELECT 1 AS x FROM accounts WHERE pid = ?1').bind(b.pid).first();
    if (!(w.gift >= 2)) { const box = (n, x) => db.prepare("INSERT INTO gifts (nonce, pid, box, tabs, friend, note, who, at) VALUES (?1, ?2, 1, 0, ?3, ?4, 0, ?5) ON CONFLICT (nonce) DO NOTHING").bind(n + ' ' + b.pid, b.pid, x.id, x.note, now); await db.batch([...(w.gift ? [] : [box('welcome', W.WELCOME)]), box('ticket', W.TICKET)]) } // Remi and a launch ticket for everybody, once. First the boxes, then the mark: if it stops in between, nothing is lost or doubled
    if (!(w.gift >= 2) || acc) return done(await change(db, b.pid, w => { w.gift = 2; return { hello: acc ? W.hello(w) : 0 } })); return done({ w, code: row.code });
  }
  if (b.op === 'draw') return done(await change(db, b.pid, w => W.draw(w, now, rnd, [1, 2, ...W.WEEKLY].includes(b.all) ? b.all : 0, ['tabs', 'ticket'].includes(b.five) ? b.five : '')));
  if (b.op === 'legend') return done(await change(db, b.pid, w => W.legend(w, rnd)));
  if (b.op === 'choice') return done(await change(db, b.pid, w => W.choice(w, b.id)));
  if (b.op === 'win') return done(await change(db, b.pid, w => W.win(w, b.id, b.lvl, now)));
  if (b.op === 'lose') return done(await change(db, b.pid, w => W.lose(w, b.id, b.lvl, b.far, now)));
  if (b.op === 'quest') return done(await change(db, b.pid, w => W.quest(w, b.i, b.d, now)));
  if (b.op === 'week') return done(await change(db, b.pid, w => W.week(w, b.i, b.d, now)));
  if (b.op === 'feat') return done(await change(db, b.pid, w => W.feat(w, b.i, now)));
  if (b.op === 'scrap') return done(await change(db, b.pid, w => W.scrap(w, b.list, now)));
  if (b.op === 'box') { // opens one gift box: the box is marked and its content paid in one step, so it can never pay twice
    if (!whole(b.id, 1, 1e12)) return priv({ error: 'fields' }, 400); const g = await db.prepare('SELECT * FROM gifts WHERE id = ?1 AND pid = ?2 AND box = 1 AND seen IS NULL').bind(b.id, b.pid).first(); if (!g) return done({ ...await purse(db, b.pid).then(r => ({ w: JSON.parse(r.data), code: r.code })), error: 'gone' });
    return done(await change(db, b.pid, w => give(w, g), 'AND EXISTS (SELECT 1 FROM gifts WHERE id = ?5 AND seen IS NULL)', [g.id], rev => [db.prepare('UPDATE gifts SET seen = ?2 WHERE id = ?1 AND seen IS NULL AND EXISTS (SELECT 1 FROM wallets WHERE pid = ?3 AND rev = ?4)').bind(g.id, now, b.pid, rev)]));
  }
  return priv({ error: 'op' }, 400);
}
// what is in a gift: tabs, and any number of friends and tickets, kept as one line with commas
function give(w, g) {
  let tabs = g.tabs; const got = String(g.friend || '').split(',').filter(Boolean).map(id => {
    if (W.TICKETS.includes(id)) { const k = { [W.LEGEND]: 'leg', [W.CHOICE]: 'cho' }[id] || 'tix'; w[k] = (w[k] || 0) + 1; return { id, isNew: true } }
    const isNew = !w.own.includes(id); if (isNew) w.own.push(id); else if (g.who !== 0) tabs += W.BACK[W.STAR[id]] || 0; return { id, isNew };
  });
  w.tabs += tabs; return { tabs1: tabs, friend: got[0]?.id || '', isNew: !!got[0]?.isNew, got };
}

// ---------- who is playing now: an open page says so about once a minute, and says bye when it is put away ----------
const PLACES = ['menu', 'stage', 'boss', 'pause', 'machine', 'weekly', 'bye'], HERE = 150000;
async function here(req, url, env) {
  const db = env.DB, from = req.headers.get('origin'); if (from && from !== url.origin) return priv({ error: 'origin' }, 403); if (req.method !== 'POST') return priv({ error: 'method' }, 405);
  const b = await body(req, 300); if (!b || !HEX32.test(b.pid) || !PLACES.includes(b.p) || !whole(b.s, -1, 30) || !whole(b.l, 0, 3)) return priv({ error: 'fields' }, 400); await table4(db); const now = Date.now();
  if (b.p === 'bye') await db.prepare('DELETE FROM online WHERE pid = ?1').bind(b.pid).run();
  else await db.prepare('INSERT INTO online (pid, at, since, place, stage, lvl) VALUES (?1, ?2, ?2, ?3, ?4, ?5) ON CONFLICT (pid) DO UPDATE SET since = CASE WHEN online.at < ?6 THEN excluded.since ELSE online.since END, at = excluded.at, place = excluded.place, stage = excluded.stage, lvl = excluded.lvl').bind(b.pid, now, b.p, b.s, b.l, now - HERE).run();
  const box = b.p === 'bye' ? 0 : (await db.prepare('SELECT COUNT(*) AS n FROM gifts WHERE pid = ?1 AND box = 1 AND seen IS NULL').bind(b.pid).first()).n; return priv({ ok: 1, box }); // a box that came meanwhile is found without a reload
}
// everything the owner sees about these players, in one go, because a free database allows only 50 questions a time
async function about(db, P) {
  const IN = `(${P.map((_, i) => '?' + (i + 1)).join()})`, by = (l, k = 'pid') => Object.fromEntries(l.results.map(x => [x[k], x]));
  const [w, a, n, o] = (await db.batch([db.prepare(`SELECT * FROM wallets WHERE pid IN ${IN}`).bind(...P), db.prepare(`SELECT pid, name, data, at FROM accounts WHERE pid IN ${IN}`).bind(...P), db.prepare(`SELECT id, name, MAX(at) AS at FROM (SELECT id, name, at FROM scores WHERE id IN ${IN} UNION ALL SELECT id, name, at FROM weekly WHERE id IN ${IN}) GROUP BY id`).bind(...P), db.prepare(`SELECT pid, COUNT(*) AS n FROM gifts WHERE pid IN ${IN} AND box = 1 AND seen IS NULL GROUP BY pid`).bind(...P)])).map((l, i) => by(l, i === 2 ? 'id' : 'pid'));
  return P.filter(x => w[x]).map(x => { const d = JSON.parse(w[x].data), c = a[x], s = c ? JSON.parse(c.data) : null; return { pid: x, code: w[x].code, id: c?.name || '', name: n[x]?.name || '', tabs: d.tabs, own: d.own, tix: [d.tix || 0, d.leg || 0, d.cho || 0], cans: d.cans, stage: s ? (s.stage | 0) + 1 : 0, cards: s ? Object.keys(isSave(s.cards) ? s.cards : {}).length : 0, seen: Math.max(w[x].at, c?.at || 0, n[x]?.at || 0), boxes: o[x]?.n || 0 } });
}

// ---------- for the owner of the game ----------
async function admin(p, req, url, env) {
  const db = env.DB, from = req.headers.get('origin'); if (from && from !== url.origin) return priv({ error: 'origin' }, 403); await Promise.all([table(db), table2(db), table3(db), table4(db)]);
  const token = (req.headers.get('authorization') || '').replace(/^Bearer /, ''), now = Date.now(), me = HEX64.test(token) && await db.prepare('SELECT s.uid FROM sessions s JOIN admins d ON d.uid = s.uid WHERE s.hash = ?1 AND s.at > ?2').bind(await sha(token), now - KEEP).first();
  if (!me) return priv({ error: 'not found' }, 404); // to everybody else there is nothing here
  if (p === '/api/admin/find' && req.method === 'GET') {
    const q = (url.searchParams.get('q') || '').trim().slice(0, 40), like = '%' + q.toLowerCase().replace(/[\\%_]/g, '\\$&') + '%', code = q.replace(/[^0-9a-fA-F]/g, '').toUpperCase(), pids = new Set;
    const L = q ? await db.batch([db.prepare('SELECT pid FROM wallets WHERE code = ?1').bind(code.length === 8 ? code : '-'), db.prepare("SELECT pid FROM accounts WHERE id LIKE ?1 ESCAPE '\\' ORDER BY LENGTH(id), at DESC LIMIT 25").bind(like), db.prepare("SELECT DISTINCT id AS pid FROM scores WHERE LOWER(name) LIKE ?1 ESCAPE '\\' LIMIT 25").bind(like), db.prepare("SELECT DISTINCT id AS pid FROM weekly WHERE LOWER(name) LIKE ?1 ESCAPE '\\' LIMIT 25").bind(like)])
      : await db.batch([db.prepare('SELECT a.pid FROM accounts a WHERE a.uid = ?1').bind(me.uid), db.prepare('SELECT w.pid FROM wallets w LEFT JOIN accounts a ON a.pid = w.pid ORDER BY MAX(w.at, COALESCE(a.at, 0)) DESC LIMIT 25')]);
    for (const l of L) for (const x of l.results) if (pids.size < 25) pids.add(x.pid);
    const P = [...pids], IN = `(${P.map((_, i) => '?' + (i + 1)).join()})`; if (!P.length) return priv({ rows: [], more: false });
    const have = new Set((await db.prepare(`SELECT pid FROM wallets WHERE pid IN ${IN}`).bind(...P).all()).results.map(x => x.pid)), miss = P.filter(x => !have.has(x)); if (miss.length) { const v = []; for (const x of miss) v.push(x, await codeOf(x), JSON.stringify(W.fresh(rnd))); await db.prepare(`INSERT INTO wallets (pid, code, data, rev, made, at) VALUES ${miss.map((_, i) => `(?${i * 3 + 1}, ?${i * 3 + 2}, ?${i * 3 + 3}, 1, 0, 0)`).join()} ON CONFLICT DO NOTHING`).bind(...v).run() }
    const own = (await db.prepare('SELECT pid FROM accounts WHERE uid = ?1').bind(me.uid).first())?.pid, rows = (await about(db, P)).map(({ pid, ...x }) => ({ ...x, me: pid === own ? 1 : 0 })); // the owner's own account is always the first one
    return priv({ rows, more: pids.size >= 25 });
  }
  if (p === '/api/admin/now' && req.method === 'GET') { // the secret id stays here, the page only gets the code
    const L = (await db.prepare('SELECT o.* FROM online o JOIN wallets w ON w.pid = o.pid WHERE o.at > ?1 ORDER BY o.since LIMIT 200').bind(now - HERE).all()).results, top = L.slice(0, 60), O = Object.fromEntries(top.map(x => [x.pid, x])); await db.prepare('DELETE FROM online WHERE at < ?1').bind(now - 864e5).run();
    return priv({ n: L.length, rows: top.length ? (await about(db, top.map(x => x.pid))).map(({ pid, ...x }) => ({ ...x, place: O[pid].place, at: O[pid].stage, lvl: O[pid].lvl, since: now - O[pid].since })) : [] });
  }
  if (p === '/api/admin/log' && req.method === 'GET') return priv({ rows: (await db.prepare('SELECT g.id, g.box, g.tabs, g.friend, g.note, g.at, g.seen, w.code, a.name AS player FROM gifts g LEFT JOIN wallets w ON w.pid = g.pid LEFT JOIN accounts a ON a.pid = g.pid WHERE g.who > 0 ORDER BY g.id DESC LIMIT 40').all()).results });
  if (req.method !== 'POST') return priv({ error: 'not found' }, 404); const b = await body(req, 2000); if (!b) return priv({ error: 'fields' }, 400);
  if (p === '/api/admin/give') {
    const note = String(b.note ?? '').normalize('NFKC').replace(/[\p{C}\u200b-\u200f\u202a-\u202e\u2066-\u2069]/gu, ' ').trim(), list = Array.isArray(b.list) ? b.list : b.friend ? [b.friend] : [], friend = list.join(), F1 = list.filter(x => !W.TICKETS.includes(x)); if (!/^[0-9A-F]{8}$/.test(b.code) || !HEX32.test(b.nonce) || !whole(b.tabs, 0, 5000) || !whole(b.box, 0, 1) || [...note].length > 120 || list.length > 8 || new Set(F1).size !== F1.length || !list.every(x => typeof x === 'string' && (W.TICKETS.includes(x) || Object.hasOwn(W.STAR, x))) || !b.tabs && !list.length) return priv({ error: 'fields' }, 400);
    const w = await db.prepare('SELECT pid FROM wallets WHERE code = ?1').bind(b.code).first(); if (!w) return priv({ error: 'nobody' }, 404);
    const row = () => db.prepare("INSERT INTO gifts (nonce, pid, box, tabs, friend, note, who, at) VALUES (?1, ?2, 1, ?3, ?4, ?5, ?6, ?7) ON CONFLICT (nonce) DO NOTHING").bind(b.nonce, w.pid, b.tabs, friend, note, me.uid, now);
    if (b.box) { await row().run(); return priv({ ok: 1 }) }
    const r = await change(db, w.pid, x => give(x, { tabs: b.tabs, friend }), 'AND NOT EXISTS (SELECT 1 FROM gifts WHERE nonce = ?5)', [b.nonce], rev => [db.prepare('INSERT INTO gifts (nonce, pid, box, tabs, friend, note, who, at, seen) SELECT ?1, ?2, 0, ?3, ?4, ?5, ?6, ?7, ?7 WHERE EXISTS (SELECT 1 FROM wallets WHERE pid = ?2 AND rev = ?8) ON CONFLICT (nonce) DO NOTHING').bind(b.nonce, w.pid, b.tabs, friend, note, me.uid, now, rev)]);
    return priv({ ok: 1, tabs: r.w.tabs });
  }
  if (p === '/api/admin/undo') { const r = whole(b.id, 1, 1e12) && await db.prepare('DELETE FROM gifts WHERE id = ?1 AND box = 1 AND seen IS NULL RETURNING id').bind(b.id).first(); return r ? priv({ ok: 1 }) : priv({ error: 'opened' }, 409) } // a box that nobody has opened yet
  return priv({ error: 'not found' }, 404);
}

// a film, whole or the piece that was asked for (iPhones only play films that come in pieces)
async function film(req, url, env) {
  const r = await env.ASSETS.fetch(new Request(url, { method: 'GET' })), h = new Headers(r.headers), m = /^bytes=(\d*)-(\d*)$/.exec(req.headers.get('range') || ''); if (!r.ok) return r; h.set('accept-ranges', 'bytes'); h.set('content-type', 'video/mp4');
  if (!m || !m[1] && !m[2]) return req.method === 'HEAD' ? new Response(null, { headers: h }) : new Response(r.body, { headers: h });
  const b = await r.arrayBuffer(), n = b.byteLength, a = m[1] ? Number(m[1]) : Math.max(0, n - Number(m[2])), z = m[1] && m[2] ? Math.min(Number(m[2]), n - 1) : n - 1;
  if (a >= n || a > z) return new Response(null, { status: 416, headers: { 'content-range': `bytes */${n}`, 'accept-ranges': 'bytes' } });
  h.set('content-range', `bytes ${a}-${z}/${n}`); h.set('content-length', String(z - a + 1)); return new Response(req.method === 'HEAD' ? null : b.slice(a, z + 1), { status: 206, headers: h });
}

// The next weekly boss waits in the folder next/. From this moment on its files are served in place of the old ones, all by itself.
const TURN = Date.parse('2027-01-04T17:06:00Z'), NEW = new Set(['/', '/art/10_bg.webp', '/art/10_deck.webp', '/art/it_dheart.webp', '/art/meta.js', '/cards.js', '/game.js', '/guide.js', '/helpers.js', '/scene.js', '/story.js', '/ultra.js', '/version.txt']);
const turned = env => Date.now() >= (env.TURN_AT ? Number(env.TURN_AT) : TURN);
export default {
  async fetch(req, env) {
    const url = new URL(req.url), p = url.pathname;
    if (p.startsWith('/next/')) return new Response('Not yet.', { status: 404 });
    if (NEW.has(p) && turned(env)) { const u = new URL(url); u.pathname = '/next' + p; return env.ASSETS.fetch(new Request(u, req)) }
    if (p === '/ladder.js') return new Response(`window.LADDER = ${JSON.stringify(url.origin + '/api')};\n`, { headers: { 'content-type': 'text/javascript; charset=utf-8', 'cache-control': 'no-cache' } });
    if (p.endsWith('.mp4')) return film(req, url, env);
    if (!p.startsWith('/api/')) return env.ASSETS.fetch(req);
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: HEAD });
    if (env.LIMIT && !(await env.LIMIT.limit({ key: req.headers.get('cf-connecting-ip') || 'none' })).success) return json({ error: 'slow down' }, 429);
    try {
      if (p === '/api/account' || p.startsWith('/api/account/')) return await account(p, req, url, env);
      if (p === '/api/on') return await here(req, url, env);
      if (p === '/api/wallet') return await wallet(req, url, env);
      if (p.startsWith('/api/admin/')) return await admin(p, req, url, env);
      if (p === '/api/ladder' && req.method === 'GET') { await table(env.DB); return await ladder(url, env.DB) }
      if (p === '/api/score' && req.method === 'POST') { await table(env.DB); return await score(req, env.DB) }
      if (p === '/api/weekly' && req.method === 'GET') { await table2(env.DB); return await weeklyList(url, env.DB) }
      if (p === '/api/weekly' && req.method === 'POST') { await table2(env.DB); return await weeklyScore(req, env.DB) }
    } catch (e) { console.error(e); return json({ error: 'server' }, 500) }
    return json({ error: 'not found' }, 404);
  },
};
