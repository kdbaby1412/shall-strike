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
    } catch (e) { console.error(e); return json({ error: 'server' }, 500) }
    return json({ error: 'not found' }, 404);
  },
};
