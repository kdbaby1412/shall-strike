// Serves the game and keeps the world ranking: one row per player and stage, their best score.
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

export default {
  async fetch(req, env) {
    const url = new URL(req.url), p = url.pathname;
    if (p === '/ladder.js') return new Response(`window.LADDER = ${JSON.stringify(url.origin + '/api')};\n`, { headers: { 'content-type': 'text/javascript; charset=utf-8', 'cache-control': 'no-cache' } });
    if (!p.startsWith('/api/')) return env.ASSETS.fetch(req);
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: HEAD });
    if (env.LIMIT && !(await env.LIMIT.limit({ key: req.headers.get('cf-connecting-ip') || 'none' })).success) return json({ error: 'slow down' }, 429);
    try {
      if (p === '/api/ladder' && req.method === 'GET') { await table(env.DB); return await ladder(url, env.DB) }
      if (p === '/api/score' && req.method === 'POST') { await table(env.DB); return await score(req, env.DB) }
      if (p === '/api/weekly' && req.method === 'GET') { await table2(env.DB); return await weeklyList(url, env.DB) }
      if (p === '/api/weekly' && req.method === 'POST') { await table2(env.DB); return await weeklyScore(req, env.DB) }
    } catch (e) { console.error(e); return json({ error: 'server' }, 500) }
    return json({ error: 'not found' }, 404);
  },
};
