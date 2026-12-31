// The rules of Shall's vending machine. The server uses this file; a copy of the game without a server plays by the same rules on the device.
export const COST = 50, SURE = 50, HELLO = 150, CAP = 3000; // tabs for one can, three stars or better within so many cans, tabs for making an account, most tabs from wins and spare cards in one day
export const RATE = [0, 63, 30, 5, 2], BACK = [0, 15, 20, 35, 65], WIN = [18, 24, 36, 54, 65], SPARE = { normal: 10, rare: 15, legendary: 45, ultra: 105 }; // chances by stars, tabs for the same friend again, for a win (Easy, Normal, Hard, Maniac, weekly boss), for a spare card
export const LOSE = [[2, 4], [3, 6], [4, 8], [6, 12], [8, 16]], PITY = 50; // for a run she lost or left, by level: before the boss, at the boss. At most PITY of these a day, so losing on purpose is no job
export const QUEST = [10, 15, 20, 15]; // for the three jobs of the day, and for having done all three
export const WEEK = [50, 50, 60, 60, 80]; // for the four missions of the week, and for having done all four: 300
export const FEAT = 100, FEATS = 16; // for each achievement on Hard and Maniac, once ever, and how many there are
export const STAR = { pump: 1, ghost: 1, book: 1, gold: 4, math: 3, evilos: 4, aur: 3, kaleb: 2, main: 3, dra: 4, bat: 1, wolf: 1, skel: 1, nyx: 2, prin: 2, dok: 4, aday: 4, lily: 4, spada: 3, rael: 2, aden: 3, moka: 4, storm: 2, james: 4, aria: 4, ingil: 2, genie: 4, yuna: 4, joseph: 3, petros: 2, bubba: 3, caos: 4, masaru: 2, gent: 3, dok2: 4, dra2: 4, twins: 4, party: 4, remi: 3 }, START = ['pump', 'ghost', 'book'];
export const OPEN = Date.parse('2026-12-29T18:42:00Z'), LONG = 14 * 864e5; // OPEN: the day the machine goes live. LONG: how long a poster stays
// The friend of a weekly boss has 4 stars and comes only from a poster of their own, for two weeks. Never from the other posters
export const LATER = { at: OPEN + LONG, ids: ['joseph', 'petros', 'bubba', 'caos', 'masaru', 'gent', 'dok2', 'dra2', 'twins', 'party'] }, here = (L, t) => t < LATER.at ? L.filter(i => !LATER.ids.includes(i)) : L; // Chapter 3's ten: in no machine before their own poster
export const LIMIT = [{ boss: 'lily', from: Date.parse('2027-01-04T17:06:00Z'), end: Date.parse('2027-01-04T17:06:00Z') + LONG, ids: ['lily', 'main', 'math', 'aur', 'nyx', 'kaleb', 'pump', 'ghost', 'book'] }, { boss: 'aday', from: 0, end: OPEN + LONG, ids: ['aday', 'main', 'math', 'aur', 'kaleb', 'prin', 'bat', 'wolf', 'skel'] }], WEEKLY = LIMIT.map(l => l.boss);
export const WELCOME = { id: 'remi', note: 'A parcel for everybody who plays. One minute late. Sign here.' }; // the present in a box for every player, once, guests too. She is never in the machine
export const FIVE = 5, TICKET = { id: 'ticket', note: 'For being here at the launch. Five cans at once. Don’t spill.' }; // the launch ticket, in a box for every player, once
export const LEGEND = 'legend', CHOICE = 'choice', TICKETS = [TICKET.id, LEGEND, CHOICE]; // sent from the owner's page: one random friend with 4 stars, or one the player chooses
export const EVERY = Object.keys(STAR).filter(i => !WEEKLY.includes(i) && i !== WELCOME.id), UP = .8; // the general poster holds everybody else. On the other posters 80 of 100 cans go to their own friends
export const limitsAt = t => LIMIT.filter(l => t >= l.from && t < l.end); // two weekly bosses can be here at the same time
export const POOLS = [['dra', 'main', 'math', 'aur', 'kaleb', 'nyx', 'pump', 'ghost', 'book'], ['twins', 'party', 'dok2', 'dra2', 'caos', 'joseph', 'bubba', 'gent', 'petros', 'masaru', 'bat', 'wolf', 'skel']]; // one pool stays 14 days; the last one stays until there is a new one
export const day = t => new Date(t).toISOString().slice(0, 10);
export const monday = t => day((Math.floor((Math.floor(t / 864e5) + 3) / 7) * 7 - 3) * 864e5); // the day a week began
export const poolAt = t => Math.min(POOLS.length - 1, Math.max(0, Math.floor((t - OPEN) / LONG)));
export const poolEnd = t => { const e = OPEN + LONG * (poolAt(t) + 1); return t < e ? e : 0 };
const num = (v, hi) => Number.isInteger(v) && v >= 0 && v <= hi;
const pay = (w, n, now) => { if (w.got?.d !== day(now)) w.got = { d: day(now), n: 0 }; const k = Math.max(0, Math.min(n, CAP - w.got.n)); w.got.n += k; w.tabs += k; return k };
export const fresh = rnd => ({ tabs: 0, own: [START[Math.floor(rnd() * START.length)]], n: 0, day: '', wins: [], last: 0, scrap: {}, acc: 0, cans: 0 });
export const view = (w, now) => ({ tabs: w.tabs, tix: w.tix || 0, leg: w.leg || 0, cho: w.cho || 0, own: w.own, sure: SURE - w.n, free: w.day !== day(now), pool: poolAt(now), end: poolEnd(now), lims: limitsAt(now).map(l => [l.boss, l.end]), limit: limitsAt(now)[0]?.end || 0, boss: limitsAt(now)[0]?.boss || '', pity: PITY - pit(w, now), quest: w.q?.[day(now)] || 0, wk: monday(now), week: w.qw?.[monday(now)] || 0, feats: w.ft || 0 }); // limit and boss: for pages that are still open from before
const can = (w, now, rnd, kind, lim) => { // one can falls out
  w.n++; w.cans++; let u = rnd() * 100, s = 1; for (; s < 4 && (u -= RATE[s]) >= 0; s++); if (w.n >= SURE && s < 3) s = 3; if (s > 2) w.n = 0;
  const E = here(EVERY, now), P = kind === 1 ? E : lim ? lim.ids : POOLS[poolAt(now)], near = P.filter(i => STAR[i] === s), far = E.filter(i => STAR[i] === s && !P.includes(i)), of = !near.length || far.length && rnd() >= UP ? far : near, id = of[Math.floor(rnd() * of.length)], isNew = !w.own.includes(id), back = isNew ? 0 : BACK[s]; if (isNew) w.own.push(id); w.tabs += back; return { id, isNew, back };
};
export function draw(w, now, rnd, kind = 0, five = '') { // kind: 0 the poster of these two weeks, 1 everybody, or the name of a weekly boss (2: the first one). five: '' one can, 'tabs' or 'ticket' five at once. The free can of the day is only for one
  const own = kind === 2 || typeof kind === 'string', lim = own ? limitsAt(now).find(l => kind === 2 || l.boss === kind) : null; if (own && !lim) return { error: 'left' };
  if (five) { if (five === 'ticket') { if (!(w.tix > 0)) return { error: 'ticket' }; w.tix-- } else { if (w.tabs < COST * FIVE) return { error: 'tabs' }; w.tabs -= COST * FIVE } return { list: Array.from({ length: FIVE }, () => can(w, now, rnd, kind, lim)) } }
  const free = w.day !== day(now); if (!free && w.tabs < COST) return { error: 'tabs' }; if (free) w.day = day(now); else w.tabs -= COST; return can(w, now, rnd, kind, lim);
}
export const TOP = EVERY.filter(i => STAR[i] === 4); // whoever has 4 stars and is in the general machine: no friends of weekly bosses
export function legend(w, rnd) { // the ticket for a random one: somebody new as long as there is somebody new
  if (!(w.leg > 0)) return { error: 'ticket' }; const G = here(TOP, Date.now()), N = G.filter(i => !w.own.includes(i)), P = N.length ? N : G, id = P[Math.floor(rnd() * P.length)], back = N.length ? 0 : BACK[4]; w.leg--; w.cans++; if (N.length) w.own.push(id); w.tabs += back; return { id, isNew: !!N.length, back };
}
export function choice(w, id) { // the ticket for the one of their choice. It waits if they have everybody
  if (!(w.cho > 0)) return { error: 'ticket' }; if (!here(TOP, Date.now()).includes(id) || w.own.includes(id)) return { error: 'have' }; w.cho--; w.cans++; w.own.push(id); return { id, isNew: true, back: 0 };
}
export function win(w, id, lvl, now) { // each win pays once, however often it is sent
  if (typeof id !== 'string' || !/^[0-9a-f]{16}$/.test(id) || !num(lvl, 4)) return { error: 'fields' }; if (w.wins.includes(id)) return { paid: 0 }; if (now - w.last < 20000) return { error: 'soon' };
  w.wins = [...w.wins, id].slice(-30); w.last = now; return { paid: pay(w, WIN[lvl], now) };
}
const pit = (w, now) => w.pit?.d === day(now) ? w.pit.n : 0;
export function lose(w, id, lvl, far, now) { // a few tabs for a lost run, once each. The page counts only runs of half a minute or more
  if (typeof id !== 'string' || !/^[0-9a-f]{16}$/.test(id) || !num(lvl, 4) || !num(far, 1)) return { error: 'fields' }; if (w.wins.includes(id)) return { paid: 0 }; const n = pit(w, now); if (n >= PITY) return { paid: 0 }; if (now - (w.lt || 0) < 25000) return { error: 'soon' };
  w.wins = [...w.wins, id].slice(-30); w.lt = now; const k = pay(w, Math.min(LOSE[lvl][far], PITY - n), now); w.pit = { d: day(now), n: n + k }; return { paid: k };
}
const job = (w, key, P, i, d, now, id, old) => { // a mission, once each. The one before still counts, for a page that was without internet
  const k = P.length - 1, all = (1 << k) - 1; if (!num(i, k) || typeof d !== 'string' || !/^\d{4}-\d\d-\d\d$/.test(d)) return { error: 'fields' }; if (d !== id && d !== old) return { paid: 0 };
  const q = Object.fromEntries(Object.entries(w[key] || {}).filter(([x]) => x >= old)), m = q[d] || 0; if (m & 1 << i || i === k && (m & all) !== all) return { paid: 0 }; q[d] = m | 1 << i; w[key] = q; return { paid: pay(w, P[i], now) };
};
export const quest = (w, i, d, now) => job(w, 'q', QUEST, i, d, now, day(now), day(now - 864e5)), week = (w, i, d, now) => job(w, 'qw', WEEK, i, d, now, monday(now), monday(now - 7 * 864e5));
export function feat(w, i, now) { // an achievement, once ever
  if (!num(i, FEATS - 1)) return { error: 'fields' }; const m = w.ft || 0; if (m & 1 << i) return { paid: 0 }; w.ft = m | 1 << i; return { paid: pay(w, FEAT, now) };
}
export function scrap(w, list, now) { // list: [card, kind, how many of it were ever taken apart]. Only what is new is paid
  if (!Array.isArray(list) || list.length > 200) return { error: 'fields' }; let paid = 0;
  for (const [c, r, n] of list) { if (typeof c !== 'string' || !/^[a-z0-9][a-z0-9_-]{0,23}$/.test(c) || !SPARE[r] || !num(n, 9999)) return { error: 'fields' }; const old = Object.hasOwn(w.scrap, c) ? w.scrap[c] : 0; if (n > old) { paid += (n - old) * SPARE[r]; w.scrap[c] = n } }
  return { paid: pay(w, paid, now) };
}
export function hello(w) { if (w.acc) return 0; w.acc = 1; w.tabs += HELLO; return HELLO } // once per account
export function meet(w, g) { // a guest's machine goes into the account
  if ((w.met || 0) >= 5) return; w.met = (w.met || 0) + 1; w.tabs += g.tabs; w.own = [...new Set([...w.own, ...g.own])]; w.n = Math.max(w.n, g.n); w.cans += g.cans; w.tix = (w.tix || 0) + Math.max(0, (g.tix || 0) - (g.gift > 1 && w.gift > 1 ? 1 : 0)); w.gift = Math.max(w.gift || 0, g.gift || 0); for (const k of ['leg', 'cho']) if (g[k]) w[k] = (w[k] || 0) + g[k]; if (g.ft) w.ft = (w.ft || 0) | g.ft; if (g.day > w.day) w.day = g.day; for (const d in g.q) w.q = { ...w.q, [d]: (w.q?.[d] || 0) | g.q[d] }; for (const d in g.qw) w.qw = { ...w.qw, [d]: (w.qw?.[d] || 0) | g.qw[d] }; if (g.pit && (!w.pit || g.pit.d > w.pit.d || g.pit.d === w.pit.d && g.pit.n > w.pit.n)) w.pit = g.pit; for (const c in g.scrap) w.scrap[c] = Math.max(Object.hasOwn(w.scrap, c) ? w.scrap[c] : 0, g.scrap[c]); w.wins = [...new Set([...w.wins, ...g.wins])].slice(-30);
}
