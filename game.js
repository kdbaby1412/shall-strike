// Shall Strike. Shall stays at one spot across the screen; the world scrolls past her until a boss shows up.
// Distances are in game units: a landscape screen is always 270 of them tall. Words and stories live in story.js.
{
const $ = id => document.getElementById(id), cv = $('c'), g = cv.getContext('2d', { alpha: false });
const { min, max, sin, cos, PI, floor, abs, hypot, atan2, sqrt } = Math;
const rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
const pick = a => a[floor(Math.random() * a.length)], clamp = (v, a, b) => min(b, max(a, v)), three = [0, 1, 2];
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem('shall-' + k)) ?? d } catch { return d } }, set(k, v) { try { localStorage.setItem('shall-' + k, JSON.stringify(v)) } catch {} this.on?.(k) } };
const { STORY, SKINS, STAGES, BOSSES, META } = window;
const WK = 10, WEEK = window.WEEKS[0], SG = s => s === WK ? WEEK : s > WK ? STAGES2[s - 11] : STAGES[s], tier = () => stage > WK ? 5 + (stage - 11) * .5 : stage; // the weekly boss has a stage of its own, number 10; the newest one stands first in WEEKS (story.js)

// ---------- screen ----------
let W = 480, H = 270, S = 2, PX = 82, lanes = [84, 162, 240], pace = 1;
// how finely the picture is drawn: phones get a little less, and any device that can't keep up gets less still
let Q = 1, lag = 16, lagWait = 0, lagWas = 0;
function sharp() { S = clamp(innerHeight * (devicePixelRatio || 1) / H, 1, touch ? 3 : 4) * Q; const w = Math.round(W * S), h = Math.round(H * S); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h } }
function keepUp(ms, t) {
  if (cut) { lagWait = max(lagWait, t + 300); return } // a cut-in says nothing about how the fight runs
  if (mode !== 'play' || ms > 250) { lagWait = max(lagWait, t + 1500); lag = 16; return } lag += (ms - lag) * .04; if (t < lagWait || Q < 0) return;
  if (lagWas) { if (lag > lagWas * .9) { Q = 1; sharp(); lagWait = 1e15; return } lagWas = 0 } // no faster: the device is saving power, so keep the sharp picture
  if (lag > 23 && Q > .55) { lagWas = lag; Q -= .2; sharp(); lag = 16; lagWait = t + 2500 }
}
function resize() {
  const w = innerWidth || 960, h = innerHeight || 540, tall = h > w * .95;
  if (tall) { W = 300; H = Math.round(300 * h / w) } else { H = 270; W = clamp(Math.round(270 * w / h), 380, 640) }
  sharp();
  PX = tall ? 58 : W * .17; pace = clamp(W / 480, .72, 1.15) * .86;
  const gap = tall ? clamp(78 + (H - 270) * .1, 78, 112) : 74, base = tall ? H - max(120, H * .24) : H - 30;
  lanes = [base - gap * 2, base - gap, base];
  for (const e of foes) if (e.lane != null) { e.y = lanes[e.lane] - (e.fly ? 30 : 0) }
  P.y = P.fy = P.ty = lanes[P.lane]; P.hop = 0;
}

// ---------- pictures ----------
const IMG = {}, wait = {};
const BIG = /^(sk_|dr_|b_|m_|ci_|face_|x_|y_|u_|heli|wk_|\d+_)/;
// the big pictures are unpacked while loading and kept that way, so none of them has to be unpacked in the middle of a fight
const load = n => wait[n] ||= new Promise((ok, no) => { const i = new Image; i.onload = async () => { let b = i; if (BIG.test(n) && window.createImageBitmap) try { await i.decode(); b = await createImageBitmap(i) } catch { b = i } IMG[n] = b; ok(b) }; let again = 0; i.onerror = () => { if (again < 2) { again++; setTimeout(() => { i.src = 'art/' + n + '?again=' + again }, 500 * again) } else { delete wait[n]; no(Error(n)) } }; i.src = 'art/' + n });
// before a stage starts: put the light of the stage on every character, let go of pictures from other stages, and show each picture once off to the side
async function ready(all, s) {
  for (const f in IMG) if (!all.includes(f) && (/^(sk_|dr_|ci_|x_|y_|u_|b_)/.test(f) || /^\d+_/.test(f) && parseInt(f) !== s)) { delete IMG[f]; delete wait[f] }
  if (litS !== s) lits.clear(); else for (const n of [...lits.keys()]) if (!all.includes(n + '.webp')) lits.delete(n); litS = s; let t = performance.now(); const rest = async () => { if (performance.now() - t > 24) { await new Promise(r => setTimeout(r)); t = performance.now() } };
  for (const f of all) { const im = IMG[f]; if (!im) continue; const n = f.slice(0, -5), c = LITS.test(n) && META[n] ? lit(n, im, 1) : im; if (BIG.test(f)) { g.globalAlpha = .01; g.drawImage(c, 0, 0, 2, 2); g.globalAlpha = 1 } await rest() }
}
const EXTRA = { prin: ['u_rose'], evilos: ['e_wolf'], kaleb: ['u_mask', 'e_pillar'], aur: ['clock'], dok: ['e_raven', 'e_smoke'] }; // more pictures for the ultimates
const BASE = { prin: ['f_vine', 'f_sword', 'f_fly'], gold: ['f_cross'], evilos: ['f_slug', 'e_wolf'], main: ['f_serp'], kaleb: ['u_mask', 'e_pillar'], aur: ['clock'], math: ['f_note'], nyx: ['f_slug'], dok: ['e_raven', 'e_smoke', 'f_smoke', 'f_crow'], dra: ['f_ice', 'f_serp'] }; // pictures for the normal boss skills
const WPICS = () => [`${WK}_bg.webp`, `${WK}_deck.webp`, 'prop_w.webp', 'b_aday.webp', 'b_piano.webp', 'face_aday.webp', 'face_piano.webp', 'faces_aday.webp', 'it_dheart.webp', ...[1, 2, 3, 4].map(n => `wk_cut${n}.webp`), ...['note', 'mic', 'metro', 'vinyl', 'trump', 'tape', 'viol', 'acco', 'drum', 'amp'].map(n => `m_${n}.webp`), 'x_u_aday.webp', 'x_w_disc.webp'];
// Moving effects drawn as films: y_name.webp holds the frames. [number of frames, columns]
const FILM = { abolt: [8, 4], fire: [12, 3], ward: [12, 4], gsaw: [8, 2], sawfire: [8, 3], boom: [12, 4], pop: [12, 4], frost: [12, 4], jade: [12, 4], slash2: [8, 4], puff: [8, 4], vortex: [1, 1], core: [8, 4], hit: [8, 4], claw: [8, 4], blade: [1, 1], au_or: [8, 4], au_cy: [8, 4], au_re: [8, 4], au_gr: [8, 4], au_vi: [8, 4], au_pk: [8, 4], be_or: [8, 2], be_cy: [8, 2], be_re: [8, 2], be_gr: [8, 2], be_vi: [8, 2], bt_or: [8, 2], bt_cy: [8, 2], bt_re: [8, 2], bt_gr: [8, 2], bt_vi: [8, 2] };
const HUES = { or: '255,150,50', cy: '90,205,255', re: '255,50,90', gr: '60,240,160', vi: '165,95,255', pk: '255,120,190' };
const hue = (c, beam) => { const p = (Array.isArray(c) ? c : String(c).match(/\d+/g) || [255, 60, 90]).map(Number), z = Math.max(p[0], p[1], p[2], 1); let best = 're', d0 = 1e9; for (const k in HUES) { if (beam && k === 'pk') continue; const q = HUES[k].split(','), d = (p[0] / z * 255 - q[0]) ** 2 + (p[1] / z * 255 - q[1]) ** 2 + (p[2] / z * 255 - q[2]) ** 2; if (d < d0) { d0 = d; best = k } } return best };
const SWAP = { 12: { m_skel: 'm_crab', m_pump: 'm_crab', m_armor: 'm_crab', m_ghost: 'm_lant', m_bat: 'm_lant', m_book: 'm_lant' }, 13: { m_skel: 'm_slime', m_pump: 'm_slime', m_armor: 'm_slime', m_ghost: 'm_sheep', m_bat: 'm_sheep', m_book: 'm_sheep' }, 14: { m_skel: 'm_corn', m_pump: 'm_corn', m_armor: 'm_bear' }, 15: { m_skel: 'm_squi', m_pump: 'm_mush', m_armor: 'm_mush' }, 16: { m_skel: 'm_hagg', m_pump: 'm_hagg', m_armor: 'm_ram' }, 17: { m_skel: 'm_rabb', m_pump: 'm_rabb', m_armor: 'm_rabb', m_ghost: 'm_moth', m_bat: 'm_moth', m_book: 'm_moth' }, 18: { m_skel: 'm_vip', m_pump: 'm_vip', m_armor: 'm_vip', m_ghost: 'm_pige', m_bat: 'm_pige', m_book: 'm_pige' }, 19: { m_skel: 'm_worm', m_pump: 'm_worm', m_armor: 'm_worm', m_ghost: 'm_owl', m_bat: 'm_owl' }, 20: { m_skel: 'm_spk', m_pump: 'm_spk', m_armor: 'm_spk', m_ghost: 'm_cat', m_bat: 'm_cat', m_book: 'm_cat' } }; // the monsters of Chapter 2 wear the same rules and new faces
const stagePics = s => s === WK ? WPICS() : [...(s === 11 ? ['x_fer.webp', 'x_hog.webp'] : []), ...[...new Set(Object.values(SWAP[s] || {}))].map(n => n + '.webp'), `${s}_bg.webp`, `${s}_deck.webp`, `prop_${PRS[s]}.webp`, `b_${SG(s).boss}.webp`, `face_${SG(s).boss}.webp`, ...new Set([...(s > 11 ? [] : [`u_${SG(s).boss}`]), ...BASE[SG(s).boss], ...(M.ult && EXTRA[SG(s).boss] || [])].map(n => `x_${n}.webp`)), `y_au_${hue(BOSSES[SG(s).boss].c)}.webp`, `y_be_${hue(BOSSES[SG(s).boss].c, 1)}.webp`, `y_bt_${hue(BOSSES[SG(s).boss].c, 1)}.webp`];
const COMMON = ['m_skel', 'm_bat', 'm_ghost', 'm_book', 'm_broom', 'm_armor', 'm_pump', 'm_wolf', 'm_tank', 'heli', 'faces', 'it_heart', 'it_power', 'it_charge', 'it_shield', 'it_fury', 'it_clover', 'it_bomb', 'y_boom', 'y_pop', 'y_puff', 'y_au_or', 'y_hit'].map(n => n + '.webp');
const FXP = { academy: ['flare', 'clock', 'n_shadow'], dragon: ['n_ward'], neon: ['n_twister', 'n_ice'], pirate: ['slash', 'ship', 'n_blade'], sorc: ['vortex', 'hand'], saw: ['sawfire', 'slash'] };
const FYP = { academy: ['be_re', 'bt_re', 'au_vi', 'core'], dragon: ['fire', 'ward'], neon: ['au_cy', 'frost', 'be_re'], pirate: ['slash2', 'be_re'], sorc: ['vortex', 'jade', 'au_gr', 'be_gr', 'claw'], saw: ['sawfire', 'blade', 'gsaw', 'au_re', 'be_or'] };
const skinPics = k => [`i_${SKINS[k].id}_q.webp`, `i_${SKINS[k].id}_e.webp`, `sk_${SKINS[k].id}.webp`, `ci_${SKINS[k].id}.webp`, ...(SKINS[k].mv === 'barrel' ? ['barrel.webp'] : []), ...(FXP[SKINS[k].id] || []).map(n => `x_${n}.webp`), ...FYP[SKINS[k].id].map(n => `y_${n}.webp`), ...(typeof AS === 'object' ? asPics() : [])];
const tmp = document.createElement('canvas'), tg = tmp.getContext('2d');
const tints = new Map();
// every character takes the light of the stage: a bright edge from the sky side and a breath of its colour. Done once per sheet and stage
const lits = new Map(), LITS = /^(sk_|dr_|b_|m_|heli)/; let litS = -1;
function lit(n, im, now) {
  if (!now && (mode === 'load' || !LITS.test(n))) return im; if (!now && litS !== stage) { litS = stage; lits.clear() } let c = lits.get(n); if (c) return c; if (!now && lits.size && T === litT) return im; litT = T;
  c = document.createElement('canvas'); const w = c.width = im.width, h = c.height = im.height, t = c.getContext('2d'), [L, , D] = LIT[litS], e = Math.max(2, META[n][1] / 130), fh = META[n][1];
  t.drawImage(im, 0, 0); t.globalCompositeOperation = 'destination-out'; t.drawImage(im, -e, e * 1.1); t.globalCompositeOperation = 'source-in'; t.fillStyle = `rgba(${L},.95)`; t.fillRect(0, 0, w, h);
  t.globalCompositeOperation = 'destination-over'; t.drawImage(im, 0, 0); t.globalCompositeOperation = 'source-atop'; t.fillStyle = `rgba(${L},.06)`; t.fillRect(0, 0, w, h);
  if (META[n][7]) for (const [X, Y, w, h, , top] of META[n][7].f) { const b = Y - top, v = t.createLinearGradient(0, b - fh * .58, 0, b); v.addColorStop(0, D + '00'); v.addColorStop(1, D + '66'); t.fillStyle = v; t.fillRect(X, Y, w, h) }
  else for (let y = 0; y < h; y += fh) { const v = t.createLinearGradient(0, y + fh * .42, 0, y + fh); v.addColorStop(0, D + '00'); v.addColorStop(1, D + '66'); t.fillStyle = v; t.fillRect(0, y, w, fh) } // feet a little deeper in the shade of the place
  lits.set(n, c); return c;
}
let litT = -1;
// one frame of a film. i counts up and starts again (or stops at the end with o.once). false: not there yet, so the caller draws something simpler
function reel(n, i, x, y, w, o = {}) {
  const im = IMG['y_' + n + '.webp']; if (!im) { load('y_' + n + '.webp').catch(() => {}); return false } const [c, cols] = FILM[n]; i = floor(i); if (o.once) { if (i >= c) return true; i = max(0, i) } else i = (i % c + c) % c;
  const fw = im.width / cols, fh = im.height / Math.ceil(c / cols), h = o.h || w * fh / fw; g.save(); g.translate(x, y); if (o.rot) g.rotate(o.rot); g.scale((o.fx ? -1 : 1) * (o.sx || 1), (o.fy ? -1 : 1) * (o.sy || 1)); g.globalAlpha *= clamp(o.a ?? 1, 0, 1); if (o.add) g.globalCompositeOperation = 'lighter';
  g.drawImage(im, i % cols * fw + .5, floor(i / cols) * fh + .5, fw - 1, fh - 1, -w * (o.ax ?? .5), -h * (o.ay ?? .5), w, h); g.restore(); return true;
}
// f = frame; x,y = feet (or middle with o.mid); o: k size, flip, rot, a see-through, w white flash, sx/sy squash
const OLDB = { 6: 'w1', 7: 's2', 8: 'h0', 9: 'u1', 10: 'j2', 11: 'l0' }; // pictures asked for by their old number
let foeNow = null; // the monster being drawn: it picks its own step
function pic7(n, f) { // which picture of a sheet: 'h3' is the fourth of the pose h
  const { q } = META[n][7]; if (typeof f === 'string') { const s = q[f[0]] || q.i, k = +f.slice(1) | 0; return s[0] + (k % s[1] + s[1]) % s[1] }
  if (n[0] === 'm') { const e = foeNow; if (!e) return q.i[0] + floor(T * 9) % 8; if (e.hit > 0) return q.u[0]; if (e.sh > 0) return q.s[0] + (e.sh > .12 ? 0 : 1); return q.i[0] + floor((e.fly ? e.t * 1.5 : e.run === false ? e.t * .8 : (e.f || e.t * 9) * .1) * 8 + e.x * 0) % 8 }
  if (n[0] === 's') return f > 17 ? q.s[0] : f === 11 ? q.u[0] + 1 : f > 7 && f < 11 ? q.j[0] + 2 : q.r[0] + (f | 0) % q.r[1];
  return OLDB[f] ? pic7(n, OLDB[f]) : q.i[0] + (f | 0) % q.i[1];
}
function spr7(n, im, m, f, x, y, o) {
  const F = m[7], i = pic7(n, f), k = (o.k || 1) / 4 / m[6], ox = o.mid ? m[3] - m[0] / 2 : 0, oy = o.mid ? m[4] - m[1] / 2 : 0, put = (src, r, X, Y) => g.drawImage(src, X, Y, r[2], r[3], r[4] + ox, r[5] + oy, r[2], r[3]); const R = F.f[i];
  g.save(); g.translate(x, y); if (o.rot) g.rotate(o.rot); g.scale((o.flip ? -1 : 1) * k * (o.sx || 1), k * (o.sy || 1)); if (o.a != null) g.globalAlpha = o.a;
  if (o.w) { const key = n + i + o.w; let t = tints.get(key); if (!t) { t = document.createElement('canvas'); t.width = R[2]; t.height = R[3]; const c = t.getContext('2d'); c.drawImage(im, R[0], R[1], R[2], R[3], 0, 0, R[2], R[3]); c.globalCompositeOperation = 'source-in'; c.fillStyle = o.w; c.fillRect(0, 0, R[2], R[3]); if (tints.size > 70) tints.delete(tints.keys().next().value); tints.set(key, t) } put(t, R, 0, 0) }
  else { const src = lit(n, im); put(src, R, R[0], R[1]); if (o.lid && typeof f === 'string') { const L = F.q[f[0].toUpperCase()]; if (L) { const r = F.f[L[0] + i - F.q[f[0]][0]]; put(im, r, r[0], r[1]) } } }
  g.restore();
}
function spr(n, f, x, y, o = {}) { if (stage > 11) n = SWAP[stage]?.[n] || n;
  const im = IMG[n + '.webp'], m = META[n]; if (!im || !m) return; if (m[7] && o.w !== 1) return spr7(n, im, m, f, x, y, o);
  if (o.w === 1) { spr(n, f, x, y, { ...o, w: 0 }); const was = g.globalCompositeOperation; g.globalCompositeOperation = 'lighter'; spr(n, f, x, y, { ...o, w: 0, a: (o.a ?? 1) * .9 }); g.globalCompositeOperation = was; return }
  const [w, h, c, fx = w / 2, fy = h, cols = c] = m, k = (o.k || 1) / 4 / (m[6] || 1); f = ((f | 0) % c + c) % c; let src = o.w ? im : lit(n, im), sx = f % cols * w, sy = floor(f / cols) * h;
  if (o.w) { const c = o.w === 1 ? '#fff' : o.w, key = n + f + c; src = tints.get(key); if (!src) { src = document.createElement('canvas'); src.width = w; src.height = h; const t = src.getContext('2d'); t.drawImage(im, sx, sy, w, h, 0, 0, w, h); t.globalCompositeOperation = 'source-in'; t.fillStyle = c; t.fillRect(0, 0, w, h); if (tints.size > 70) tints.delete(tints.keys().next().value); tints.set(key, src) } sx = sy = 0 }
  g.save(); g.translate(x, y); if (o.rot) g.rotate(o.rot); g.scale((o.flip ? -1 : 1) * k * (o.sx || 1), k * (o.sy || 1)); if (o.a != null) g.globalAlpha = o.a;
  g.drawImage(src, sx, sy, w, h, -fx, o.mid ? -h / 2 : -fy, w, h);
  if (o.lid) { const l = META[o.lid], q = IMG[o.lid + '.webp']; if (l && q && l[2][f * 2] >= 0) g.drawImage(q, (l[3] && f > 11 ? f - 6 : f) % 5 * l[0], floor((l[3] && f > 11 ? f - 6 : f) / 5) * l[1], l[0], l[1], l[2][f * 2] - fx, l[2][f * 2 + 1] - fy, l[0], l[1]) } // closed eyes
  g.restore();
}
const glows = {};
function glow(c, x, y, r, a = 1) {
  let q = glows[c];
  if (!q) { q = glows[c] = document.createElement('canvas'); q.width = q.height = 64; const t = q.getContext('2d'), d = t.createRadialGradient(32, 32, 0, 32, 32, 32); d.addColorStop(0, `rgba(${c},.9)`); d.addColorStop(.35, `rgba(${c},.32)`); d.addColorStop(1, `rgba(${c},0)`); t.fillStyle = d; t.fillRect(0, 0, 64, 64) }
  g.globalCompositeOperation = 'lighter'; g.globalAlpha = clamp(a, 0, 1); g.drawImage(q, x - r, y - r, r * 2, r * 2); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
}
const CY = '120,225,255', RED = '255,60,80', OR = '255,160,60', PK = '255,110,170', YE = '255,220,90', GR = '80,255,170', INK = '#17102b';

// ---------- sound ----------
const TONES = ['shoot', 'boom', 'hurt', 'eshoot', 'bigboom', 'power', 'heart', 'beam', 'slow', 'jump', 'warn', 'click', 'music1', 'music2', 'music3'], LONG = /^(boss|title)/; // long songs, dropped from memory when they are not needed
const APPLE = navigator.maxTouchPoints > 1 && /Mac|iP(ad|hone|od)/.test(navigator.platform || navigator.userAgent); // an iPad says it is a Mac
const Snd = { ac: null, tryAt: -9e3, good: 0, off: 0, quiet: null, buf: {}, muted: store.get('mute', false), song: null, want: null, next: null, last: {}, busy: {},
  no: {}, ticks: 0, still: 0, ct: -1, made: 0, tries: 0, dead: 0, // no: how often a sound failed to load. still: seconds in which the engine says it runs but does not move
  init() {
    try { if (navigator.audioSession && navigator.audioSession.type !== 'playback') navigator.audioSession.type = 'playback' } catch {} // like a video: heard on an iPhone even when its silent switch is on
    this.hush(); { const n = performance.now(); if (this.ac && this.ac.state !== 'running' && n - this.tryAt > 700) { this.tryAt = n; if (++this.tries > 4) this.dead = 1 } } // one tap is several events, and with AirPods the engine takes a second to start: that is not dead yet
    if (this.ac && this.made < 6 && (this.dead || this.ac.state === 'closed')) { try { this.ac.close?.()?.catch?.(() => {}) } catch {} this.ac = this.song = null; this.last = {} } // some phones never wake their engine up again: a new one, with the sounds that are already here
    if (this.ac) { this.ac.resume?.()?.catch?.(() => {}); return }
    const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
    this.ac = new A; this.made++; this.dead = this.still = this.tries = 0; this.ct = -1; this.out = this.ac.createGain(); this.out.gain.value = this.muted ? 0 : 1; this.out.connect(this.ac.destination);
    this.mus = this.ac.createGain(); this.mus.gain.value = .5; this.mus.connect(this.out);
    this.ac.resume?.()?.catch?.(() => {}); for (const n of ['title', ...TONES]) this.get(n); if (this.want) this.music(this.want, 1);
  },
  hush() { // iPads with an older system mute a game in silent mode, but not a page with an ordinary player: so one plays silence
    if (!APPLE || document.hidden) return; try { if (navigator.audioSession?.type === 'playback') return } catch {}
    if (!this.quiet) { const n = 4000, d = new DataView(new ArrayBuffer(44 + n)), w = (p, s) => { for (let i = 0; i < s.length; i++) d.setUint8(p + i, s.charCodeAt(i)) }; w(0, 'RIFF'); d.setUint32(4, 36 + n, true); w(8, 'WAVEfmt '); d.setUint32(16, 16, true); d.setUint16(20, 1, true); d.setUint16(22, 1, true); d.setUint32(24, 8000, true); d.setUint32(28, 8000, true); d.setUint16(32, 1, true); d.setUint16(34, 8, true); w(36, 'data'); d.setUint32(40, n, true); for (let i = 0; i < n; i++) d.setUint8(44 + i, 128); const q = this.quiet = document.createElement('audio'); q.src = URL.createObjectURL(new Blob([d.buffer], { type: 'audio/wav' })); q.loop = true; q.setAttribute('playsinline', ''); q.setAttribute('x-webkit-airplay', 'deny'); q.disableRemotePlayback = true; q.preload = 'auto' }
    if (this.quiet.paused) this.quiet.play()?.catch?.(() => {});
  },
  anew() { this.made = 0; this.dead = 1; this.off = 0; this.init() }, // a new engine, with the sounds that are already here
  get(n) {
    if (!this.ac || this.buf[n] || this.busy[n]) return; this.busy[n] = 1;
    fetch(`audio/${n}.mp3`).then(r => { if (!r.ok) throw 0; return r.arrayBuffer() }).then(b => new Promise((o, x) => this.ac.decodeAudioData(b, o, x))).then(b => { if (LONG.test(n) && n !== this.next && n !== this.want) return; this.buf[n] = b; if (this.want === n) this.music(n, 1) }).catch(() => { this.no[n] = (this.no[n] || 0) + 1; if (this.want === n && mode === 'album' && tab === 'songs') { this.want = null; tracks('That song did not load. Try again.') } }).finally(() => { delete this.busy[n] });
  },
  ready(n) { this.next = n; for (const k in this.buf) if (LONG.test(k) && k !== n && k !== this.want) delete this.buf[k]; this.get(n) }, // boss songs are long, so only one or two stay in memory
  play(n, v = .5, r = 1) {
    const b = this.buf[n], a = this.ac; if (!b || this.muted) return; const t = a.currentTime;
    if (t - (this.last[n] || -1) < .045) return; this.last[n] = t;
    const s = a.createBufferSource(), k = a.createGain(); s.buffer = b; s.playbackRate.value = r * rnd(.96, 1.04); k.gain.value = v; s.connect(k).connect(this.out); s.start();
  },
  music(n, force) {
    if (this.want === n && !force) return; this.want = n; const a = this.ac; if (!a) return;
    if (this.song) { const o = this.song; o.k.gain.setTargetAtTime(0, a.currentTime, .25); o.s.stop(a.currentTime + 1.2); this.song = null }
    if (!n || !this.buf[n]) return;
    const s = a.createBufferSource(), k = a.createGain(); s.buffer = this.buf[n]; s.loop = true; [s.loopStart, s.loopEnd] = this.edges(s.buffer); s.onended = () => { if (this.song?.s === s) this.song = null }; s.connect(k).connect(this.mus); s.start(); this.song = { s, k };
  },
  edges(b) { // songs fade out at the end: jump back to the start before the fade, so a fight never goes quiet
    if (b.lp) return b.lp; const d = b.getChannelData(0), w = b.sampleRate / 10 | 0, r = []; for (let i = 0; i + w <= d.length; i += w) { let q = 0; for (let j = i; j < i + w; j += 8) q += d[j] * d[j]; r.push(q) } const m = [...r].sort((x, y) => x - y)[r.length >> 1] * .2; let e = r.length - 1, a = 0; while (e > r.length * .9 && r[e] < m) e--; while (a < 10 && r[a] < m * .2) a++; return b.lp = [a / 10, (e + 1) / 10];
  },
  keep() { // looks every second: if the song should be playing and is not, start it again
    { const on = this.ac && !document.hidden && navigator.userActivation?.hasBeenActive !== false && !this.muted && this.ticks > 3 && (this.ac.state !== 'running' || this.dead), was = this.off > 3; this.off = on ? this.off + 1 : 0; if (this.off > 3 !== was) { const t = $('tmute'); t.classList.toggle('off', this.off > 3 || this.muted); t.querySelector('span').textContent = this.off > 3 ? 'Tap for sound' : 'Sound is off' } }
    const a = this.ac, n = this.want; this.ticks++; if (!a || document.hidden) { this.still = 0; return }
    for (const k of TONES) if (!this.buf[k] && !this.busy[k] && this.ticks % (2 << min(5, this.no[k] || 0)) === 0) this.get(k); // a sound that did not load is asked for again, less and less often
    if (navigator.userActivation?.hasBeenActive === false) return; if (a.state === 'running') { this.tries = 0; this.still = a.currentTime === this.ct ? this.still + 1 : 0; this.ct = a.currentTime; this.good = this.still ? 0 : this.good + 1; if (this.good > 5) this.made = 1; if (this.still > 2) this.dead = 1 } else { this.still = this.good = 0; a.resume?.()?.catch?.(() => {}) }
    if (!n) return; if (!this.song) this.buf[n] ? this.music(n, 1) : this.get(n);
  },
  duck(on) { if (this.mus) this.mus.gain.value = on ? .16 : .5 },
  mute(m) { if (this.off > 3) { this.anew(); m = false } else if (!m && this.muted && APPLE && this.ac) { this.muted = m; this.anew() } this.muted = m; $('tmute').querySelector('span').textContent = 'Sound is off'; store.set('mute', m); if (this.ac) this.out.gain.value = m ? 0 : 1; for (const i of ['bmute', 'tmute']) $(i).classList.toggle('off', m); $('tmute').setAttribute('aria-label', m ? 'Sound is off. Turn it on' : 'Sound is on. Turn it off') },
};

setInterval(() => Snd.keep(), 1000); document.addEventListener('visibilitychange', () => { if (document.hidden) Snd.quiet?.pause() });

// ---------- state ----------
let mode = 'title', T = 0, cam = 0, roll = 1, stage = 0, skin = clamp(store.get('skin', 0), 0, SKINS.length - 1), st = 0, next = 0, phase = 'run', boss = null, score = 0, combo = 0, comboT = 0, kills = 0, shake = 0, stop = 0, cut = null, flash = 0, held = false, clicks = 0, touch = false, dropIn = 6, tuto = 0, endT = 0, shots = 0, heliT = 9, beams = 0, seenTalk = {};
let segs = [], decor = [], foes = [], bul = [], eb = [], fx = [], parts = [], items = [], tel = [], ghosts = [], words = [], helis = [], bolts = [], saws = [];
const CD = [12, 14], cds = [0, 0], ch = [1, 1]; // seconds to refill, time left, charges ready (up to 3)
const B = { saw: 0, slow: 0, beam: 0, breath: 0, scales: 0, storm: 0, can: 0, side: 0, vortex: 0, freeze: 0, curse: 0, fury: 0 }; // running powers, seconds left
const P = { lane: 2, want: 2, y: 240, fy: 240, ty: 240, hop: 0, hd: .26, hp: 5, inv: 0, gun: 1, cool: 0, bc: 0, up: false, dead: 0, shield: 0, cast: 0, ev: 0, er: 0, tap: 0, leap: 0 };
const GY = 25; // height above the ground at which every shot travels, whatever the outfit
// how each outfit gets around: a broom, wings, a board, a rolling barrel, plain levitation or her own feet
const lift = () => { const v = SKINS[skin].mv; return v === 'broom' ? 4 + sin(T * 3) * 2 : v === 'fly' ? 6 + sin(T * 9.4) * 2 : v === 'board' ? 4 + sin(T * 4) * .9 : v === 'float' ? 6 + sin(T * 2.2) * 2.4 : v === 'barrel' ? 18 : 0 };
const tipX = () => PX + SKINS[skin].mz[0] * SK, tipY = () => P.y - lift() - SKINS[skin].mz[1] * SK, SK = .92;
// the four difficulty levels, set so that a robot player wins about 80, 70, 50 and under 40 of 100 boss fights. drop: the chance in % of each kind of card for a win, adding up to 100. ease: time between boss attacks, shot/fly: speed of shots in boss fights and before them, hp: boss health, foes: how busy a stage is, inv: safe seconds after a hit, heli: time between helicopters, pts: points. Only on the two hard levels: rage: boss health at which the second form starts (else half), pair: chance that a plain attack is followed by a second one, ult: the boss has an ultimate skill (2: it comes back, and big skills follow each other), many: how often a wave is a whole pack, wave: time between waves, purse: points per monster, so that scores stay fair next to older ones, refill: how much longer the skills take to refill, hearts: fewer hearts in the crates
const MODES = [
  { n: 'Chill', e: 'Easy', d: 'Slower bosses, more drops. No shame. Points ×0.7', ease: 0.82, shot: 1.27, fly: .82, hp: 1.12, foes: 0.8, inv: 1.6, heli: 0.86, hearts: 0.7, pts: .7, drop: { ultra: .5, legendary: 3, rare: 26.5, normal: 70 } },
  { n: 'Fight', e: 'Normal', d: 'The way I play it. Points ×1', ease: 0.79, shot: 1.31, fly: .9, hp: 1.2, foes: 1, inv: 1.4, heli: 1.08, hearts: 0.6, pts: 1, drop: { ultra: 1, legendary: 6, rare: 30, normal: 63 } },
  { n: 'Strike', e: 'Hard', d: 'Twice the monsters. Meaner bosses. Points ×1.5', ease: .66, shot: 1.39, fly: 1.2, hp: 1.6, help: .3, foes: 1.7, inv: 1.25, heli: 1.1, pts: 1.5, rage: .65, pair: .58, ult: 1, hearts: .6, many: .5, wave: .8, purse: .38, drop: { ultra: 2, legendary: 10, rare: 35, normal: 53 } },
  { n: 'Perish', e: 'Maniac', d: 'Monster packs. Slow skills. Best cards. Points ×2', ease: .62, shot: 1.41, fly: 1.3, hp: 1.56, help: .3, foes: 2, inv: 1.22, heli: 1.1, pts: 2, rage: .75, pair: .75, ult: 2, many: .65, wave: .75, purse: .34, hearts: .4, refill: 1.25, drop: { ultra: 5, legendary: 15, rare: 38, normal: 42 } },
];
// the weekly boss has one level only: like Maniac, with its own numbers
const WKM = { ...MODES[3], hearts: .5, refill: 1, ...window.WEEKS[0].tune }; let wk = { mid: 0 };
let lvl = MODES[store.get('mode', 1)] ? +store.get('mode', 1) : 1, M = MODES[lvl];
const GRIT = [.94, .9, .7, .74, .98, 1.08, 1.08, .98, .82, .92, .92], climb = (a, b) => a + (b - a) * min(9, tier()) / 9, C2T = {"0":[[1.198,0.875],[1.263,0.891],[1.247,0.872],[1,1]],"1":[[1.994,0.87],[1.517,0.856],[1.237,0.896],[1,1]],"2":[[1.907,0.84],[1.646,0.84],[1.733,0.84],[1,1]],"3":[[1.289,0.847],[1.234,0.927],[1.119,0.976],[1,1]],"4":[[1.411,0.84],[1.292,0.881],[1.068,0.954],[1,1]],"5":[[0.977,1.023],[0.802,1.055],[0.753,1.121],[0.84,1.2]],"6":[[1.153,0.964],[1.04,1.005],[0.815,1.075],[1,1]],"7":[[1.129,0.98],[1.055,1.001],[0.876,1.081],[1,1]],"8":[[0.971,1.022],[0.87,1.052],[0.828,1.116],[0.9,1.02]],"9":[[1.011,1.057],[0.718,1.113],[1.062,1.019],[1,1]],"11":[[1.729,0.917],[1.505,0.851],[1.302,0.886],[1.164,0.901]],"12":[[1.56,0.84],[1.488,0.87],[1.439,0.84],[1.173,0.896]],"13":[[1.275,0.846],[1.263,0.887],[0.996,0.978],[0.975,1.015]],"14":[[1.513,0.863],[1.524,0.843],[1.282,0.867],[1.084,0.949]],"15":[[1.156,0.907],[1.247,0.971],[1.0,1.028],[0.782,1.131]],"16":[[1.734,0.841],[1.572,0.866],[1.372,0.848],[1.5,0.88]],"17":[[1.565,0.863],[1.321,0.891],[1.167,0.921],[1.172,0.897]],"18":[[1.273,0.901],[1.351,0.913],[1.166,0.94],[1.025,0.985]],"19":[[1.063,0.926],[1.189,0.93],[0.945,1.014],[0.819,1.109]],"20":[[1.037,1.013],[0.93,1.03],[0.788,1.111],[0.683,1.19]]}, soft = i => stage === WK ? 1 : C2T[stage]?.[lvl]?.[i] ?? 1, grit = () => (GRIT[stage] || 1) * soft(1) * M.ease * climb(1.24, .82); // climb: from the first stage to the last, every stage is a step harder // time between a boss's attacks: lower is harder
const hard = () => phase === 'run' ? min(1.25, (.27 + tier() * .067) * M.foes) : .85 + tier() * .04; // bosses are hard from the very first one

// ---------- level ----------
const solidAt = (l, wx) => l === 2 || segs.some(s => s.l === l && wx >= s.a && wx <= s.b);
let made = [0, 0, 0], rushed = 0; // rushed: this stage's monster rush has begun
function build() {
  const bossy = phase !== 'run';
  for (let l = 0; l < 3; l++) while (made[l] < cam + W + 500) {
    const a = made[l] + (l === 2 || bossy ? 0 : rnd(120, 200 + 40 * hard())), n = l === 2 ? 8 : floor(rnd(6, 13 - 3 * hard())), b = a + n * 64;
    if (l < 2) { const p = segs.findLast(s => s.l === l); if (bossy && p) p.b = b; else segs.push({ l, a, b }) }
    for (let x = a + rnd(60, 180); x < b - 60; x += rnd(170, 360)) decor.push({ n: rnd(4) | 0, x, l });
    made[l] = b;
  }
  segs = segs.filter(s => s.b > cam - 160); decor = decor.filter(d => d.x > cam - 120);
}
function fillFloors() { for (const l of [0, 1]) { const on = segs.filter(s => s.l === l && s.a < cam + W + 60); if (on.length) { on[0].b = max(made[l], cam + W + 700); segs = segs.filter(s => s.l !== l || s === on[0]) } else segs.push({ l, a: cam + W, b: cam + W + 1500 }); made[l] = max(made[l], segs.find(s => s.l === l).b) } }

// ---------- effects ----------
const dust = (x, y, n) => { for (let i = 0; i < n; i++) parts.push({ x: x + rnd(-9, 9), y: y - 2, vx: rnd(-50, 50) - 30 * roll, vy: -rnd(4, 26), t: 0, d: rnd(.28, .46), c: '255,255,255', z: rnd(3, 5.5), g: -20, puff: 1 }) };
const SFX = ['ドカン!', 'ドーン!', 'バーン!', 'ドゴッ!'], KANA = SFX.join('') + 'ガッ!撃破';
let sfxT = 0;
const boom = (x, y, k = 1, n = 'boom') => { if (k > .9 && T - sfxT > .7) { sfxT = T; words.push({ x: x + rnd(-16, 16), y: y - 34, t: 0, s: pick(SFX), c: n === 'pop' ? '#ff9fd0' : '#ffd34d', z: 20 + 5 * k, r: rnd(-.22, .22) }) } fx.push({ n, x, y, t: 0, r: 17, k, rot: rnd(6) }); burst(x, y, 8 * k, n === 'pop' ? PK : OR, 130) };
function burst(x, y, n, c, v = 90) { for (let i = 0; i < n && parts.length < 240; i++) { const a = rnd(PI * 2), s = rnd(.25, 1) * v; parts.push({ x, y, vx: cos(a) * s, vy: sin(a) * s - 30, t: 0, d: rnd(.25, .7), c, z: rnd(1, 3) }) } }
const kick = v => { if (!calm) shake = max(shake, v) };
const say = (x, y, t, c = '#fff', z = 15) => words.push({ x, y, t: 0, s: t, c, z });

// ---------- small enemies ----------
const DEF = { // hp, hit box w,h, score, picture, size
  skel: [3, 30, 46, 100, 'm_skel', .62], pump: [4, 34, 40, 150, 'm_pump', .56], bat: [2, 36, 30, 80, 'm_bat', .5], book: [8, 38, 44, 250, 'm_book', .62], broom: [4, 60, 40, 200, 'm_broom', .62],
  ghost: [7, 44, 46, 300, 'm_ghost', .66], armor: [20, 48, 58, 600, 'm_armor', .82], tank: [36, 84, 60, 1200, 'm_tank', 1], wolf: [5, 62, 34, 200, 'm_wolf', .6], ferret: [7, 60, 36, 350, 'm_ferret', .6], bomb: [1, 30, 32, 120, null, 1],
};
const FLY = { bat: 1, broom: 1, ghost: 1, book: 1 };
const THIN = .95; // the many monsters of Hard and Maniac fall a little faster one by one
function spawn(k, lane, dx = 0, o = {}) {
  const d = DEF[k], hp = Math.ceil(d[0] * (1 + hard() * 1.1) * (horde() && !WMON[k] ? THIN : 1)), e = { k, lane, x: W + 50 + dx, y: lanes[lane] - (FLY[k] ? 30 : 0), fly: FLY[k], hp, mh: hp, w: d[1], h: d[2], pts: d[3], t: 0, c: rnd(.5, 1.2), f: rnd(9), hit: 0, ...o };
  foes.push(e); return e;
}
const open = dx => three.filter(l => { const x = cam + W + 50 + dx; return solidAt(l, x - 30) && solidAt(l, x + 40) }), lane = (dx = 0) => pick(open(dx));
const warn = (k, l, d = 0, o) => { tel.push({ y: l, t: -d, d: .85 - .15 * hard(), kind: 'warn', go: () => spawn(k, l, 0, o) }) };
const WAVES = {
  skels() { spawn('skel', lane()); if (tier() || st > 9) spawn('skel', lane(60), 60); if (tier() > 1 && Math.random() < .3 + hard() * .5) spawn('skel', lane(130), 130) },
  pumps() { spawn('pump', lane()); spawn('pump', lane(70), 70); if (tier() > 4) spawn('pump', lane(150), 150) },
  bats() { const n = st < 14 && !tier() ? 2 : 3 + (tier() > 6), s = rnd(3) | 0; for (let i = 0; i < n; i++) spawn('bat', (s + i) % 3, i * 42) },
  book() { spawn('book', lane()); if (tier() > 3) spawn('book', lane(190), 190) },
  broom() { const l = rnd(3) | 0; warn('broom', l); if (tier() || st > 30) warn('broom', (l + 1 + (rnd(2) | 0)) % 3, .55) },
  wolves() { const l = rnd(3) | 0; warn('wolf', l); warn('wolf', (l + 1) % 3, .5); if (tier() > 5) warn('wolf', (l + 2) % 3, 1.05) },
  ghost() { spawn('ghost', rnd(3) | 0); if (tier() > 5) spawn('ghost', rnd(3) | 0, 120) },
  armor() { spawn('armor', lane()) }, tank() { spawn('tank', 2) },
  mix() { spawn('skel', lane()); spawn('bat', rnd(3) | 0, 50); if (tier()) spawn('pump', lane(110), 110); if (tier() > 6) spawn('book', lane(180), 180) },
};
const BAG = [['skels', 5, 0, 0], ['bats', 4, 0, 5], ['book', 3, 0, 12], ['broom', 3, 0, 18], ['mix', 3, 0, 24], ['pumps', 4, 1, 0], ['ghost', 3, 1, 8], ['wolves', 3, 2, 6], ['armor', 3, 2, 12], ['tank', 2, 3, 16]];
// Hard and Maniac: packs of monsters in formation, like in the weekly boss's stage. Every pack leaves a way through: a free level, or a gap in time
const horde = () => M.many && stage !== WK, stand = (k, l, dx, o) => FLY[k] || open(dx).includes(l) ? spawn(k, l, dx, o) : spawn('bat', l, dx, o);
const PACKS = {
  wall() { const f = rnd(3) | 0, k = tier() > 0 && rnd() < .5 ? 'pump' : 'skel'; for (const l of but(f)) for (let i = 0; i < 3; i++) stand(k, l, i * 44) },
  stairs() { const up = rnd() < .5; for (let i = 0; i < 6; i++) stand(i % 2 ? 'skel' : 'bat', [0, 1, 2, 2, 1, 0][up ? i : (i + 3) % 6], i * 46) },
  flock() { const s = rnd(3) | 0; for (let i = 0; i < 7; i++) spawn('bat', (s + (i / 2 | 0)) % 3, i * 34) },
  hunt() { const l = rnd(3) | 0, d = pick([1, 2]), n = 3 + (lvl > 2) + (tier() > 5); for (let i = 0; i < n; i++) warn(tier() > 1 && i % 2 ? 'wolf' : 'broom', (l + i * d) % 3, i * .5) },
  readers() { const f = rnd(3) | 0; for (const l of but(f)) spawn('book', l, l * 24); stand('skel', f, 90); stand('skel', f, 134) },
  haunt() { const s = rnd(3) | 0; spawn('ghost', s); spawn('bat', (s + 1) % 3, 60); spawn('ghost', (s + 2) % 3, 130); if (tier() > 4) spawn('bat', s, 180) },
  guard() { const l = lane(); spawn('armor', l); for (const [i, k] of ['skel', 'pump', 'skel'].entries()) stand(k, l, 62 + i * 42); for (const o of but(l)) spawn('bat', o, 40 + o * 30) },
  convoy() { spawn('tank', 2); for (let i = 0; i < 4; i++) stand(i % 2 ? 'skel' : 'bat', i % 2, 30 + i * 40) },
};
const PBAG = [['wall', 5, 0, 0], ['stairs', 4, 0, 0], ['flock', 3, 0, 6], ['hunt', 3, 0, 10], ['readers', 3, 0, 14], ['haunt', 3, 1, 8], ['guard', 3, 2, 12], ['convoy', 2, 3, 16]];
const len = () => stage === WK ? wk.mid ? 66 : 30 : 38 + tier() * 2.4, rate = () => 2 - tier() * .045, bv = () => pace * (.98 + .34 * hard()) * (boss ? M.shot * climb(.94, 1.07) : M.fly * climb(.94, 1.06));
function shootAt(x, y, v, o = {}) { eb.push({ x, y, vx: -v * bv(), vy: 0, r: 4, t: 0, c: RED, y0: y, ...o }); Snd.play('eshoot', .16) }
function aimed(x, y, v, off = 0, o) { const a = atan2(P.y - 24 - y, PX - x) + off; shootAt(x, y, 0, { vx: cos(a) * v * bv(), vy: sin(a) * v * bv(), ...o }) }
const SPEED = 118;
function foeStep(e, dt) {
  e.t += dt; e.hit -= dt; e.f += dt * 10; const gnd = SPEED * dt * roll, still = SPEED * dt * (1 - roll) * .5;
  if (e.k === 'skel' || e.k === 'pump') {
    if (e.jump != null) { e.jump += dt / .45; const q = min(1, e.jump); e.y = e.jy + (lanes[e.lane] - e.jy) * q - sin(q * PI) * 26; e.x -= gnd * .5; if (q === 1) { e.jump = null; e.y = lanes[e.lane] } return }
    const run = e.t < .9 + e.f % .7 && solidAt(e.lane, cam + e.x - 34); e.run = run; e.x -= gnd * (run ? 1.3 : .82) + still;
    if (!run) { e.c -= dt; if (e.c < 0 && e.x > PX + 70 && e.x < W) { e.c = 1.75 - .5 * hard(); e.sh = .25; shootAt(e.x - 22, e.y - 28, 150) } }
    e.sh -= dt;
    if (e.k === 'pump' && !e.jd && e.t > 1.7 && e.x > PX + 110) { e.jd = 1; const o = [e.lane - 1, e.lane + 1].filter(l => l >= 0 && l < 3 && solidAt(l, cam + e.x - 10) && solidAt(l, cam + e.x - 40)); if (o.length) { e.jy = e.y; e.lane = pick(o); e.jump = 0 } }
  } else if (e.k === 'bat') {
    e.x -= (e.t < 1.1 ? 150 : e.t < 4 ? 26 : 210) * dt * pace; const ty = lanes[e.lane] - 28 + sin(e.t * 3 + e.f % 1) * 9; e.y += (ty - e.y) * dt * 4;
    e.c -= dt; if (e.c < 0 && e.t > .8 && e.t < 4) { e.c = 1.9 - .5 * hard(); e.sh = .2; aimed(e.x - 12, e.y, 125) } e.sh -= dt;
  } else if (e.k === 'book') {
    e.x -= gnd + still; e.y = lanes[e.lane] - 32 + sin(e.t * 3) * 4; e.c -= dt; if (e.c < 0 && e.x < W - 10 && e.x > PX + 50) { e.c = 1.6 - .4 * hard(); e.sh = .4; for (const o of tier() > 5 ? [-.45, -.15, .15, .45] : [-.32, 0, .32]) aimed(e.x - 14, e.y, 120, o, { c: '190,110,255' }) } e.sh -= dt;
  } else if (e.k === 'broom') { e.x -= 390 * dt * pace; if (Math.random() < .5) parts.push({ x: e.x + 40, y: e.y + 6, vx: 90, vy: rnd(-15, 15), t: 0, d: .4, c: YE, z: 3 }) }
  else if (e.k === 'wolf' || e.k === 'ferret') { e.x -= (330 + 60 * hard()) * dt * pace; e.y = lanes[e.lane] - abs(sin(e.t * 9)) * 9 }
  else if (e.k === 'ghost') {
    e.x -= (e.x > W * .72 || e.t > 3.8 ? 200 : 12) * dt * pace; const n = floor(e.t / 1.2); if (n !== e.n && e.t < 3.6) { e.n = n; if (n) e.lane = clamp(e.lane + pick([-1, 1]), 0, 2); e.c = .5 }
    e.y += (lanes[e.lane] - 32 + sin(e.t * 4) * 5 - e.y) * dt * 6; e.c -= dt; if (e.c < 0 && e.t < 4) { e.c = 9; e.sh = .3; for (const v of [130, 165, 200]) shootAt(e.x - 26, e.y + 4, v, { c: CY }) } e.sh -= dt;
  } else if (e.k === 'armor') { const go = e.t < 1.6 || e.t % 3 < 1.3; e.run = go; e.x -= (go ? 62 : 14) * dt; if (!go) { e.c -= dt; if (e.c < 0 && e.x > PX + 60) { e.c = .36; e.sh = .15; shootAt(e.x - 30, e.y - 32, 165) } } e.sh -= dt }
  else if (e.k === 'tank') { e.x -= (e.x > W * .74 ? 70 : 16) * dt; e.c -= dt; if (e.c < 0 && e.x < W) { e.c = 2.3; const l = pick([1, 2, P.lane]); line(l, e, .75, () => { kick(3); shootAt(e.x - 50, lanes[l] - 28, 300, { r: 8, c: OR, g: 'ball' }) }) } }
  else if (e.k === 'bomb') { e.x -= 74 * dt; if (e.vy != null) { e.y += 70 * dt; if (e.y >= lanes[e.lane] - 4) { e.y = lanes[e.lane] - 4; e.vy = null } } }
  else if (WMON[e.k]) { WMON[e.k](e, dt, gnd, still); e.sh -= dt }
  else bossStep(e, dt);
}

// ---------- attacks the bosses are made of ----------
const line = (l, from, d, go, c) => tel.push({ y: l, t: 0, d, kind: 'line', from, c, go: () => from.hp > 0 && go() });
function laser(l, from, d = .75, dur = .5, c = RED) { line(l, from, d, () => { tel.push({ y: l, t: 0, d: dur, kind: 'laser', from, c, go: () => from.hp > 0 && show1('aft', { b: from.k, x: from.x - 30, y: lanes[l] - 28, c }, .55) }); Snd.play('beam', .3, 1.3); kick(4) }, c) }
const later = (e, d, go) => tel.push({ y: 0, t: 0, d, kind: 'none', go: () => e.hp > 0 && go() });
const but = l => three.filter(i => i !== l), rl = () => rnd(3) | 0, my = e => e.y - 44, bc = e => BOSSES[e.k].c;
const cloud = (l, e, dur, c) => tel.push({ y: l, t: 0, d: .95, kind: 'line', from: { x: W + 40, hp: 1 }, c, go: () => e.hp > 0 && tel.push({ y: l, t: 0, d: dur, kind: 'cloud', c }) });
const sweep = (l, e, art, d = .8) => tel.push({ y: l, t: 0, d, kind: 'warn', c: bc(e), go: () => { if (e.hp > 0) { eb.push({ x: W + 60, y: lanes[l] - 28, vx: -330 * bv(), vy: 0, r: 20, t: 0, g: art, c: bc(e), solid: 1, y0: 0 }); Snd.play('beam', .35, .8) } } });
const fan = (e, n, w, v, o) => { for (let i = 0; i < n; i++) aimed(e.x - 34, my(e), v, (i - (n - 1) / 2) * w / max(1, n - 1), { c: bc(e), ...o }) };
const lob = (e, l, v, o) => shootAt(e.x - 40, lanes[l] - 28, v, { c: bc(e), ...o });
// Plain moves are functions. Named skills are [English, Japanese, function] and get a manga cut-in.
const MOVES = {
  prin: [
    e => fan(e, 3, .5, 125, { g: 'fly', wave: 7 }),
    ['Butterfly Waltz', '蝶の円舞曲', (e, r) => { for (let i = 0; i < (r ? 12 : 9); i++) later(e, .16 * i, () => lob(e, i % 3, 118, { g: 'fly', wave: 13 })) }],
    e => { const l = P.lane; line(l, e, .7, () => [200, 240, 280].forEach(v => lob(e, l, v))) },
    ['Royal Decree', '王女の命令', (e, r) => { const s = rl(); for (const l of but(s)) laser(l, e, 1, .5, YE); if (r) later(e, 1.5, () => laser(s, e, .9, .4, YE)) }],
  ],
  gold: [
    e => fan(e, 5, .9, 120, { g: 'cross' }),
    ['Divine Bonk', '神罰の一撃', (e, r) => { const s = rl(); for (const l of but(s)) bonk(e, l, 1); if (r) later(e, 1.4, () => bonk(e, s, .9)) }],
    e => { for (let i = 0; i < 3; i++) later(e, i * .4, () => lob(e, P.lane, 210, { g: 'cross', r: 6 })) },
    ['Second Bonk', '二度目の鉄槌', (e, r) => { for (let i = 0; i < (r ? 5 : 4); i++) later(e, i * .62, () => bonk(e, P.lane, .72)) }],
  ],
  evilos: [
    e => { const l = P.lane; line(l, e, .6, () => [280, 320, 360].forEach(v => lob(e, l, v, { g: 'slug' }))) },
    ['Hera’s Hunt', '黒狼の狩り', (e, r) => { const a = [0, 1, 2].sort(() => rnd() - .5); a.forEach((l, i) => warn('wolf', l, i * .5)); if (r) warn('wolf', P.lane, 1.7) }],
    e => { for (let i = 0; i < 6; i++) later(e, i * .15, () => aimed(e.x - 38, my(e), 190, rnd(-.12, .12), { g: 'slug', c: OR })) },
    ['Dead Eye', '死線の照準', (e, r) => { for (let i = 0; i < (r ? 5 : 3); i++) later(e, i * .55, () => { const l = P.lane; tel.push({ y: l, t: 0, d: .5, kind: 'aim', from: e, go: () => e.hp > 0 && (lob(e, l, 620, { g: 'slug', r: 6 }), kick(4), Snd.play('boom', .3, 1.6)) }) }) }],
  ],
  main: [
    e => { for (const l of but(rl())) lob(e, l, 135, { g: 'snake', wave: 9, r: 6 }) },
    ['Silver Serpents', '銀蛇乱舞', (e, r) => { for (let i = 0; i < (r ? 5 : 3); i++) later(e, i * .4, () => shootAt(e.x - 30, my(e) - 20 + i * 12, 120, { g: 'snake', home: 1.5, r: 6, hp: 2 })) }],
    e => fan(e, 5, .8, 130, { g: 'rune' }),
    ['Violet Hex', '紫紺の呪縛', (e, r) => { const l = rl(); cloud(l, e, 3.6, '176,90,255'); for (let i = 0; i < (r ? 5 : 3); i++) later(e, 1 + i * .6, () => aimed(e.x - 34, my(e), 170, 0, { g: 'rune', c: '176,130,255' })) }],
  ],
  kaleb: [
    e => { for (let i = 0; i < 5; i++) later(e, i * .17, () => aimed(e.x - 38, my(e), 210, 0, { c: GR })) },
    ['Patronus: Dragon', '守護竜', (e, r) => { const l = P.lane; sweep(l, e, 'dragon'); later(e, .75, () => sweep(P.lane, e, 'dragon')); if (r) later(e, 1.5, () => sweep(P.lane, e, 'dragon')) }],
    e => { const s = rl(); for (const l of but(s)) line(l, e, .65, () => [220, 260, 300].forEach(v => lob(e, l, v, { c: GR }))) },
    ['Nine Faces', '九つの顔', (e, r) => { fan(e, 9, 1.5, 128); later(e, .8, () => fan(e, 8, 1.4, 140)); if (r) later(e, 1.6, () => fan(e, 9, 1.5, 150)) }],
  ],
  aur: [
    e => { for (let i = 0; i < 3; i++) later(e, i * .3, () => aimed(e.x - 34, my(e), i % 2 ? 120 : 200, 0, { c: i % 2 ? RED : '90,150,255', r: 5 })) },
    ['Emerald Storm', '翠雷の嵐', (e, r) => { let l = P.lane; for (let i = 0; i < (r ? 7 : 5); i++) { const k = l; later(e, i * .48, () => laser(k, e, .6, .26, GR)); l = (l + 1 + (rnd(2) | 0)) % 3 } }],
    e => { for (const l of but(rl())) line(l, e, .6, () => lob(e, l, 320, { c: GR, r: 7 })) },
    ['Eyes of Fate', '運命の双眸', (e, r) => { for (let i = 0; i < (r ? 5 : 4); i++) { later(e, i * .5, () => shootAt(e.x - 30, my(e) - 26, 130, { c: RED, home: 1.3, r: 6, hp: 2 })); later(e, i * .5 + .25, () => aimed(e.x - 30, my(e), 260, 0, { c: '90,150,255', r: 5 })) } }],
  ],
  math: [
    e => { for (const l of three) later(e, l * .42, () => { tel.push({ y: l, t: 0, d: .8, kind: 'rune', from: e, c: GR, go: () => e.hp > 0 && [0, 1].forEach(i => lob(e, l, 210 + i * 50, { g: 'rune' })) }) }) },
    ['Emerald Encore', '翠玉のアンコール', (e, r) => { let s = P.lane; for (let i = 0; i < (r ? 6 : 4); i++) { const k = s; later(e, i * .72, () => { for (const l of but(k)) for (let j = 0; j < 3; j++) lob(e, l, 190, { g: 'note', dx: j * 14 }) ; kick(2) }); s = clamp(s + pick([-1, 1]), 0, 2) } }],
    e => fan(e, 7, 1.2, 130, { g: 'note' }),
    ['Patronus: Heron', '守護鷺', (e, r) => { sweep(0, e, 'heron'); later(e, .55, () => sweep(1, e, 'heron')); later(e, 1.1, () => sweep(2, e, 'heron')); if (r) later(e, 1.9, () => { const s = P.lane; for (const l of but(clamp(s + 1, 0, 2))) sweep(l, e, 'heron') }) }],
  ],
  nyx: [
    e => axe(e, P.lane),
    ['Midnight Rodeo', '真夜中のロデオ', (e, r) => { axe(e, rl()); later(e, .5, () => axe(e, P.lane)); later(e, 1, () => axe(e, P.lane)); if (r) later(e, 1.5, () => axe(e, P.lane)) }],
    e => { const l = P.lane; line(l, e, .55, () => [300, 345, 390].forEach(v => lob(e, l, v, { g: 'slug' }))) },
    ['Silver Volley', '白銀の斉射', (e, r) => { let l = 0; for (let i = 0; i < (r ? 12 : 9); i++) { const k = [0, 1, 2, 1][i % 4]; later(e, i * .24, () => line(k, e, .5, () => lob(e, k, 420, { g: 'slug', r: 5 }))) } }],
  ],
  dok: [
    e => { for (let i = 0; i < 4; i++) later(e, i * .22, () => shootAt(e.x - 30, my(e) - 40 + i * 24, 150, { g: 'crow', home: 1.1, r: 6, hp: 1 })) },
    ['Black Flock', '黒鴉の群れ', (e, r) => { for (let i = 0; i < (r ? 14 : 10); i++) later(e, i * .2, () => shootAt(W + 10, lanes[rl()] - rnd(16, 40), rnd(170, 230), { g: 'crow', wave: 8, r: 6, hp: 1 })) }],
    ['Plague Mist', '疫病の霧', (e, r) => { const a = rl(); cloud(a, e, 4.2, '150,220,60'); if (r) later(e, 4, () => cloud((a + 1) % 3, e, 3, '150,220,60')); for (let i = 0; i < 4; i++) later(e, 1.1 + i * .7, () => aimed(e.x - 34, my(e), 200, 0, { c: RED, r: 5 })) }],
    e => { for (const l of but(rl())) laser(l, e, .6, .25, '210,225,255') },
    ['Raven Dive', '鴉翼急襲', (e, r) => { dive(e, P.lane); if (r) later(e, 2.3, () => dive(e, P.lane)) }],
    ['The Last Cure', '最後の処方箋', (e, r) => { cloud(1, e, 4.4, '150,220,60'); for (let i = 0; i < (r ? 6 : 4); i++) later(e, 1.2 + i * .75, () => laser(i % 2 ? 0 : 2, e, .6, .3, RED)); heal(e, .05) }],
  ],
  dra: [
    e => { for (let i = 0; i < 6; i++) later(e, i * .14, () => aimed(e.x - 34, my(e), 200, sin(i) * .25, { g: 'star' })) },
    ['Aurora Judgment', '極光の審判', (e, r) => { let s = P.lane; for (let i = 0; i < (r ? 6 : 4); i++) { s = clamp(s + pick(s === 1 ? [-1, 1] : s ? [-1] : [1]), 0, 2); const k = s; later(e, i * .95, () => { for (const l of but(k)) laser(l, e, .8, .32, GR) }) } }],
    e => { for (const l of but(rl())) lob(e, l, 150, { g: 'snake', wave: 9, r: 7 }) },
    ['Frozen Midnight', '凍てつく真夜中', (e, r) => { for (let i = 0; i < (r ? 15 : 11); i++) { const x = rnd(PX + 110, W - 60), y = lanes[i % 3] - rnd(14, 44); eb.push({ x, y, vx: 0, vy: 0, r: 5, t: 0, g: 'star', c: CY, y0: y, hang: 1.1 + i * .16 }) } Snd.play('slow', .6) }],
    ['Serpent of Silver', '白銀の大蛇', (e, r) => { for (let i = 0; i < (r ? 6 : 4); i++) later(e, i * .45, () => shootAt(e.x - 30, my(e) - 30 + (i % 3) * 22, 140, { g: 'snake', home: 1.7, r: 7, hp: 2 })) }],
    ['Eternal Night', '永遠の夜', (e, r) => { e.dark = 7; for (let i = 0; i < (r ? 8 : 6); i++) later(e, .7 + i * .8, () => { const l = P.lane; laser(l, e, .7, .25, i % 2 ? '190,120,255' : GR); if (r && i % 2) aimed(e.x - 34, my(e), 170, .1, { g: 'star' }) }) }],
  ],
};
// ---------- second form: at half health every boss changes to a new set of attacks ----------
const walk = (n, f, beat, e) => { let s = P.lane; for (let i = 0; i < n; i++) { s = clamp(s + pick(s === 1 ? [-1, 1] : s ? [-1] : [1]), 0, 2); const k = s; later(e, i * beat, () => f(k, i)) } }; // the safe level moves one step each beat
const ring = (e, n, o = {}, gap = .13) => { for (let i = 0; i < n; i++) { const a = PI * (.62 + .76 * i / (n - 1)), x = e.x + cos(a) * 74, y = lanes[1] - 30 + sin(a) * 96; eb.push({ x, y, vx: 0, vy: 0, r: 5, t: 0, c: bc(e), y0: y, hang: .8 + i * gap, ...o }) } Snd.play('slow', .5) };
const walls = (e, n, beat, o, v = 200) => walk(n, k => { for (const l of but(k)) for (let j = 0; j < 3; j++) lob(e, l, v, { dx: j * 15, ...o }); kick(2) }, beat, e);
const behind = (e, l, o, n = 3) => tel.push({ y: l, t: 0, d: .85, kind: 'back', c: bc(e), go: () => { if (e.hp > 0) for (let i = 0; i < n; i++) eb.push({ x: -12 - i * 26, y: lanes[l] - 28, vx: 250 * bv(), vy: 0, r: 5, t: 0, c: bc(e), y0: 0, ...o }) } });
const rain = (e, n, o, gap = .17) => { for (let i = 0; i < n; i++) later(e, i * gap, () => { const x = PX + rnd(20, 210); eb.push({ x, y: -12, vx: -(x - PX) / 1.6 - rnd(-12, 12), vy: 128 * bv(), r: 5, t: 0, c: bc(e), y0: 0, ...o }) }) };
const blink = (e, n, f, beat = .62) => { for (let i = 0; i < n; i++) later(e, i * beat, () => { burst(e.x, e.y - 40, 16, bc(e), 140); show1('blink', { x: e.x, y: e.y, b: e.k, c: bc(e) }, .4); e.lane = i % 2 ? rl() : P.lane; e.y = lanes[e.lane]; e.jt = 0; e.mv = beat * 2; burst(e.x, e.y - 40, 16, bc(e), 140); Snd.play('jump', .3, 1.5); later(e, beat * .42, () => { e.sh = .3; f(i) }) }) };
const spin = (e, n, beat, dur, c) => { const a = rl(), d = pick([1, 2]); for (let i = 0; i < n; i++) later(e, i * beat, () => cloud((a + i * d) % 3, e, dur, c)) };
const two = (e, art, n, gap) => walk(n, k => { for (const l of but(k)) sweep(l, e, art, .85) }, gap, e);
const FORM2 = {
  prin: [['Thorned Waltz', '茨の円舞曲', e => { walk(5, k => { for (const l of but(k)) laser(l, e, .72, .28, PK) }, .92, e); later(e, 1.2, () => aimed(e.x - 34, my(e), 150, 0, { g: 'fly' })); later(e, 3, () => aimed(e.x - 34, my(e), 150, 0, { g: 'fly' })) }], e => blink(e, 3, () => fan(e, 3, .4, 190, { g: 'fly' })), ['Crown of Swords', '王冠の剣', e => ring(e, 11, { g: 'star' })], e => { for (let i = 0; i < 5; i++) later(e, i * .3, () => shootAt(e.x - 30, my(e) - 30 + i * 14, 140, { g: 'fly', home: 1.4, hp: 1 })) }],
  gold: [['Bonk Crusade', '鉄槌聖戦', e => { [0, 1, 2, 1, 0, 2].forEach((l, i) => later(e, i * .46, () => bonk(e, l, .74))) }], e => walls(e, 4, .72, { g: 'cross' }), ['Judgment Day', '最後の審判', e => { walk(4, k => { for (const l of but(k)) bonk(e, l, .82) }, .98, e) }], e => { behind(e, P.lane, { g: 'cross' }); later(e, .5, () => fan(e, 7, 1.1, 145, { g: 'cross' })) }],
  evilos: [['High Noon', '真昼の決闘', e => { for (let i = 0; i < 7; i++) later(e, i * .36, () => { const l = i % 3 === 2 ? rl() : P.lane; tel.push({ y: l, t: 0, d: .5, kind: 'aim', from: e, go: () => e.hp > 0 && (lob(e, l, 640, { g: 'slug', r: 6 }), kick(4), Snd.play('boom', .3, 1.6)) }) }) }], e => { behind(e, P.lane, { g: 'slug' }); later(e, .55, () => behind(e, P.lane, { g: 'slug' })) }, ['Black Stampede', '黒狼の大群', e => walk(3, k => { for (const l of but(k)) warn('wolf', l) }, 1.05, e)], e => blink(e, 4, () => [0, 1, 2].forEach(i => later(e, i * .08, () => aimed(e.x - 38, my(e), 260, 0, { g: 'slug', c: OR }))), .56)],
  main: [['Mirror Serpents', '鏡の双蛇', e => { for (let i = 0; i < 4; i++) later(e, i * .5, () => { behind(e, P.lane, { g: 'snake', r: 6 }, 1); shootAt(e.x - 30, my(e) - 20, 150, { g: 'snake', home: 1.5, r: 6, hp: 2 }) }) }], e => walls(e, 4, .74, { g: 'rune' }), ['Hex Carousel', '呪いの輪舞', e => { spin(e, 5, .95, 1.1, '176,90,255'); for (let i = 0; i < 4; i++) later(e, 1.3 + i * .9, () => aimed(e.x - 34, my(e), 190, 0, { g: 'rune' })) }], e => ring(e, 10, { g: 'rune' })],
  kaleb: [['Twin Dragons', '双竜咆哮', e => two(e, 'dragon', 3, 1.2)], e => { for (let i = 0; i < 12; i++) later(e, i * .1, () => aimed(e.x - 34, my(e), 185, sin(i * .9) * .55, { c: GR })) }, ['The Tenth Face', '十番目の顔', e => blink(e, 5, () => fan(e, 3, .5, 215), .58)], e => { const l = P.lane; behind(e, l, { c: GR }); later(e, .5, () => { for (const k of but(l)) line(k, e, .6, () => [220, 260, 300].forEach(v => lob(e, k, v, { c: GR }))) }) }],
  aur: [['Time Fracture', '時の亀裂', e => walk(7, k => { for (const l of but(k)) laser(l, e, .62, .22, GR) }, .78, e)], e => ring(e, 12, { c: RED }, .11), ['Two Fates', '二つの運命', e => { walls(e, 4, .76, { c: '90,150,255' }); for (let i = 0; i < 3; i++) later(e, .5 + i * .8, () => shootAt(e.x - 30, my(e) - 30, 140, { c: RED, home: 1.4, r: 6, hp: 2 })) }], e => blink(e, 4, () => { const l = e.lane; laser(l, e, .42, .2, GR) }, .72)],
  math: [['Final Chorus', '最終楽章', e => walls(e, 7, .58, { g: 'note' }, 225)], e => { behind(e, P.lane, { g: 'note' }); later(e, .6, () => behind(e, P.lane, { g: 'note' })); later(e, 1.2, () => fan(e, 5, .8, 170, { g: 'note' })) }, ['Heron Storm', '蒼鷺の嵐', e => two(e, 'heron', 4, 1)], e => rain(e, 14, { g: 'note' })],
  nyx: [['Last Stampede', '最後の暴走', e => { for (let i = 0; i < 4; i++) later(e, i * .55, () => axe(e, P.lane)); walk(2, k => { for (const l of but(k)) later(e, 1.4, () => warn('wolf', l)) }, 1.1, e) }], e => blink(e, 4, () => [300, 345, 390].forEach(v => lob(e, e.lane, v, { g: 'slug' })), .56), ['Silver Hail', '白銀の雹', e => { rain(e, 16, { g: 'slug' }, .16); later(e, 1, () => axe(e, P.lane)) }], e => walls(e, 5, .66, { g: 'slug' }, 230)],
  dok: [['Pandemic', '大流行', e => { spin(e, 5, 1.25, .95, '150,220,60'); for (let i = 0; i < 4; i++) later(e, 1.5 + i * 1.25, () => aimed(e.x - 34, my(e), 210, 0, { g: 'crow', hp: 1 })) }], e => blink(e, 4, () => fan(e, 5, .8, 200, { g: 'crow' }), .6), ['Midnight Autopsy', '真夜中の解剖', e => { dive(e, P.lane); later(e, 2.1, () => dive(e, P.lane)); later(e, 4.2, () => dive(e, P.lane)); for (let i = 0; i < 2; i++) later(e, 1.5 + i * 2.1, () => behind(e, rl(), { g: 'crow' }, 2)) }], ['Feathers of Ruin', '滅びの羽', e => { ring(e, 14, { g: 'crow' }, .1); rain(e, 12, { g: 'crow' }, .22) }], e => walls(e, 5, .64, { g: 'crow' }, 235), ['The Last Cure', '最後の処方箋', e => { walk(6, k => { for (const l of but(k)) laser(l, e, .66, .24, '150,220,60') }, .82, e); heal(e, .03) }]],
  dra: [['Twin Aurora', '双極のオーロラ', e => walk(8, k => { for (const l of but(k)) laser(l, e, .6, .22, GR) }, .74, e)], e => blink(e, 5, () => fan(e, 5, .8, 210, { g: 'star' }), .54), ['Winter’s Crown', '冬の王冠', e => { ring(e, 16, { g: 'star', c: CY }, .09); later(e, 1.5, () => { const s = rl(); for (const l of but(s)) laser(l, e, .8, .3, GR) }) }], e => { for (let i = 0; i < 5; i++) later(e, i * .42, () => { shootAt(e.x - 30, my(e) - 30 + (i % 3) * 22, 160, { g: 'snake', home: 1.6, r: 7, hp: 2 }); if (i % 2) behind(e, rl(), { g: 'star' }, 2) }) }, ['Falling Stars', '星落とし', e => { rain(e, 18, { g: 'star' }, .16); walls(e, 4, .8, { g: 'star' }, 215) }], ['Eternal Night', '永遠の夜', e => { e.dark = 8; for (let i = 0; i < 9; i++) later(e, .6 + i * .74, () => { const l = P.lane; laser(l, e, .62, .24, i % 2 ? '190,120,255' : GR); if (i % 3 === 1) behind(e, (l + 1) % 3, { g: 'star' }, 2) }) }]],
};
const FORM = { prin: ['Rose Queen', '薔薇の女王'], gold: ['Holy Overdrive', '聖なる暴走'], evilos: ['Last Bullet', '最後の一発'], main: ['Unbound Hex', '解放の呪い'], kaleb: ['True Face', '真の顔'], aur: ['Both Eyes Open', '双眸開眼'], math: ['Encore', 'アンコール'], nyx: ['Off the Leash', '解き放たれた狼'], dok: ['No More Mercy', '慈悲の終わり'], dra: ['Heart of Midnight', '真夜中の心'] };
// ends whatever skill the boss was in the middle of: back to its place, on its level, and the darkness fades in a second
const settle = e => { if (e.dv) { e.lane = e.dv.l; e.x = homeX() } e.dv = null; e.jt = 0; e.y = lanes[e.lane]; e.dark = min(e.dark || 0, 1) };
function change(e) { // half health: armour, clear screen, new form
  settle(e); e.hp = e.mh * (M.rage || .5); e.raged = 1; e.armor = 2.6; e.m = -1; e.c = 1.5; e.ow = 0; e.sh = 1; e.hurtAcc = 0; eb = []; tel = []; for (const f of foes) if (!f.boss) { f.gone = 1; boom(f.x, f.y - 20, .6) }
  kick(10); Snd.play('bigboom', .7, .8); burst(e.x, e.y - 45, 40, bc(e), 220); { const l = rl(); drop(W * .7, lanes[l] - 26, l, P.hp < 4 || tier() > 7 ? 'heart' : 'charge') }
  cut = { who: e.k, t: 0, en: FORM[e.k][0], jp: '第二形態　' + FORM[e.k][1], go: () => { imp = { t: .09, x: e.x, y: e.y - 44, c: RED }; kick(7); say(e.x - 30, e.y - 104, 'SECOND FORM', '#ff4d6d', 22) } };
}
// ---------- ultimate skills: only on the two hard levels, at a quarter of the boss's health ----------
// Every one hits all three levels, but never all at the same moment: there is always one level to stand on.
// w: two levels, the safe one moves a step. r / R: all three in a row, down or up. c: three hits where Shall stands. x: two levels, then at once the third
const ULT = {
  prin: ['Garden of Thorns', '千本薔薇', 'wwwx'], gold: ['Bonk of Heaven', '天罰の大鉄槌', 'rRx'], evilos: ['Moonlit Pack', '満月の狼群', 'cxc'], main: ['Nest of Fangs', '銀牙の巣', 'xwx'], kaleb: ['Masquerade of Nine', '九面の仮面舞踏', 'wxwx'],
  aur: ['Fate Sealed', '運命封印', 'xxx'], math: ['Grand Finale', '終焉の大合奏', 'wwwwwx'], nyx: ['Thousand Axes', '千斧の嵐', 'rcRx'], dok: ['Doomsday Dose', '終末の処方', 'cxrx'], dra: ['World of Ice', '氷界終焉', 'xrwwRx'],
};
const blow = (e, l) => { acts.push({ l, t: 0, d: .82, k: e.k, s: rnd(9) }); tel.push({ y: l, t: 0, d: .7, kind: 'omen', from: e, go: () => { if (e.hp <= 0) return; tel.push({ y: l, t: 0, d: .34, kind: 'blow', from: e, art: 'u_' + e.k, c: bc(e) }); kick(6); Snd.play('boom', .4, .8 + l * .15) } }) };
function ultimate(e) {
  const u = ULT[e.k], q = M.ult > 1 ? .9 : 1; settle(e); eb = []; tel = []; acts = []; for (const f of foes) if (!f.boss) { f.gone = 1; boom(f.x, f.y - 20, .6) }
  e.armor = 1; e.ow = 0; e.sh = 1.4; e.c = e.pk = e.mv = 9; kick(9); Snd.play('bigboom', .6, .7); $('hint').textContent = '';
  cut = { who: e.k, t: 0, d: 1.5, en: u[0], jp: '奥義　' + u[1], go: () => {
    imp = { t: .05, x: e.x, y: e.y - 44, c: bc(e) }; kick(8); say(e.x - 26, e.y - 108, 'ULTIMATE', '#ffd34d', 22); let t = .25, s = P.lane; const at = (l, w) => later(e, t + w, () => blow(e, l));
    let t0 = 0; for (const k of u[2]) { t0++;
      if (k === 'w') { s = clamp(s + pick(s === 1 ? [-1, 1] : s ? [-1] : [1]), 0, 2); but(s).forEach(l => at(l, 0)); t += .86 * q }
      if (k === 'x') { s = clamp(s + pick(s === 1 ? [-1, 1] : s ? [-1] : [1]), 0, 2); but(s).forEach(l => at(l, 0)); at(s, .66 * q); const l = s; if (t0 === u[2].length) later(e, t + .66 * q + .8, () => { imp = { t: 0, x: PX + 120, y: lanes[l] - 28, c: bc(e) } }); s = s === 1 ? pick([0, 2]) : 1; t += 1.5 * q }
      if (k === 'r' || k === 'R') { const o = k === 'r' ? [0, 1, 2] : [2, 1, 0]; o.forEach((l, i) => at(l, i * .46 * q)); s = o[1]; t += 1.75 * q }
      if (k === 'c') { for (let i = 0; i < 3; i++) later(e, t + i * .52 * q, () => blow(e, P.lane)); t += 1.95 * q }
    }
    e.sh = t; e.ult = e.ul0 = t + 1.1; e.c = t + 1.5; e.pk = t + 1; e.mv = t + 1.2;
  } };
}
const heal = (e, q) => { e.hp = min(e.mh, e.hp + e.mh * q); say(e.x, e.y - 110, '+HP', '#9dff6a', 14) };
const bonk = (e, l, d) => tel.push({ y: l, t: 0, d, kind: 'hammer', c: YE, go: () => { if (e.hp <= 0) return; kick(9); Snd.play('bigboom', .5); say(PX + 44, lanes[l] - 52, 'BONK', '#ffd34d', 26); show1('bonk', { x: PX + 12, y: lanes[l] }, .75); if (P.lane === l && P.hop < P.hd * .5) hurtMe('hammer'); shootAt(PX + 60, lanes[l] - 12, -230, { r: 5, c: YE }) } });
const axe = (e, l) => line(l, e, .5, () => eb.push({ x: e.x - 40, y: lanes[l] - 28, vx: -330 * bv(), vy: 0, r: 11, t: 0, g: 'axe', c: bc(e), solid: 1, back: 1, l, y0: 0 }));
function dive(e, l) { e.dv = { l, t: 0 }; tel.push({ y: l, t: 0, d: 1.35, kind: 'warn', c: RED }); Snd.play('warn', .4) }

const HP = [940, 990, 1040, 1090, 1140, 1200, 1260, 1310, 1370, 1450, WEEK.hp, 1480, 1490, 1500, 1520, 1540, 1560, 1580, 1600, 1630, 1700];
const homeX = () => W - (W < 340 ? 48 : 92);
const fury3 = e => e.hp < e.mh * .25; // the last quarter: no more waiting between attacks
function bossStep(e, dt) {
  const rage = !!e.raged || e.mvt > 1, home = homeX(); e.nm = (e.nm || 0) - dt; e.sh -= dt; e.ow -= dt; e.armor -= dt; e.dark = (e.dark || 0) - dt; e.ult = (e.ult || 0) - dt;
  if (e.dying) { e.t2 = (e.t2 || 0) + dt; e.dn = (e.dn || 0) - dt; if (e.dn < 0 && e.t2 < 1.5) { e.dn = .13; boom(e.x + rnd(-e.w, e.w) * .6, e.y - rnd(e.h), rnd(.5, 1), pick(['boom', 'pop'])); Snd.play('boom', .4); kick(5) } if (e.t2 > 1.9 && !e.done) { e.done = 1; e.mini ? midWon(e) : won() } return }
  if (e.jt > 0) { e.jt -= dt; const q = clamp(1 - e.jt / .45, 0, 1); e.y = e.jy + (lanes[e.lane] - e.jy) * q - sin(q * PI) * 34; if (e.jt <= 0) { e.y = lanes[e.lane]; burst(e.x, e.y, 6, '220,210,255', 60) } }
  if (e.dv) { const d = e.dv, q = (d.t += dt); if (q < .45) { e.y += (lanes[d.l] - e.y) * dt * 9; e.x = home } else if (q < .95) { e.y = lanes[d.l]; e.x = home + sin(q * 70) * 2 } else if (q < 1.35) e.x = home - (home - PX + 60) * ((q - .95) / .4) ** 1.5; else if (q < 1.4) { e.x = W + 90; e.lane = d.l } else if (q < 2) e.x = W + 90 - (W + 90 - home) * ((q - 1.4) / .6); else { e.dv = null; e.x = home; e.y = lanes[e.lane] } return }
  e.x += (home + sin(e.t * 1.1) * 5 - e.x) * dt * 5; if (e.t < 1) return;
  e.c -= dt; if ((e.pk = (e.pk ?? 1.2) - dt) < 0 && !(e.dark > 0) && !tel.some(t => t.kind === 'zone' || t.kind === 'zwarn')) { e.pk = ((rage ? .86 : 1.06) - .2 * hard()) * grit(); if (!(e.sh > .4)) e.sh = .25; aimed(e.x - 36, my(e), 150, 0, { c: bc(e), r: 5, ...PKG[e.k] }) } // never a free second
  if (e.c < 0 && ZC[e.k] && tel.some(t => t.kind === 'none' || t.from === e || t.kind === 'warn' || t.kind === 'back')) e.c = .12; // one skill at a time, or all three levels could close at once
  if (e.c < 0) {
    if (M.ult > 1 && e.last && !e.wk && (e.un = (e.un || 0) + 1) % 3 === 0) return ultimate(e);
    let list = moves(e); if (M.ult > 1 && e.last && !e.wk) list = list.filter(Array.isArray); const i = e.m = ((e.m ?? -1) + 1) % list.length, m = list[i]; e.c = ((rage ? 1.55 : 2.05) - .6 * hard()) * grit() - (fury3(e) ? .2 : 0) + (tier() > 7 && !e.wk ? .2 : 0);
    if (Array.isArray(m)) { e.c += rage ? 3 + .3 * hard() : 1.5 + .3 * hard(); cut = { who: e.k, t: 0, en: m[0], jp: m[1], wk: m[3], d: m[3] ? (e.seen ||= {})[m[3]] ? .85 : 2 : 0, go: () => { if (m[3]) e.seen[m[3]] = 1; e.sh = 1.2; e.nm = 1.5; imp = { t: .09, x: e.x, y: e.y - 44, c: bc(e) }; kick(5); m[2](e, rage) } }; Snd.play('warn', .45, .8); $('hint').textContent = '' } else { e.sh = .6; if (rage) e.c += 1.5; m(e, rage); if (Math.random() < M.pair) later(e, .85, () => { const l = P.lane; line(l, e, .7, () => [230, 270, 310].forEach(v => lob(e, l, v, { r: 5, ...PKG[e.k] }))) }) }
    e.mv = (rage ? .4 : .5) * e.c;
  }
  if ((e.mv = (e.mv ?? 1) - dt) < 0 && !(e.jt > 0) && !tel.some(t => t.from === e)) { e.mv = 99; const o = but(e.lane); e.lane = Math.random() < .55 && P.lane !== e.lane ? P.lane : pick(o); e.jy = e.y; e.jt = .45; Snd.play('jump', .2, .7) }
}
function hurtFoe(e, d) {
  if (e.hp <= 0 || e.gone || e.x > W + 30 && !e.boss || e.armor > 0) return; d *= (B.curse > 0 ? CURSE : 1) * (B.slow > 0 ? ACAD.slow : 1) * (B.bonk > 0 ? 2 : 1) * (B.pump > 0 ? 1.3 : 1); if (stage === WK) d *= M.fit[skin]; e.hp -= d * (B.fury > 0 ? 2 : 1); e.hit = .07;
  if (e.boss && (e.hurtAcc = (e.hurtAcc || 0) + d) > e.mh * .1) { e.hurtAcc = 0; if (!(e.sh > 0)) e.ow = .32 }
  if (e.mvt != null && e.hp > 0) { if (e.mvt < 3 && e.hp <= e.mh * (.75 - e.mvt * .25)) movement(e, e.mvt + 1); return }
  if (e.boss && e.mvt == null && !e.raged && e.hp <= e.mh * (M.rage || .5)) return change(e);
  if (e.boss && !e.last && fury3(e) && M.ult && !e.wk) { e.last = 1; e.hp = max(e.hp, e.mh * .2); { const l = rl(); drop(W * .7, lanes[l] - 26, l, P.hp < 4 ? 'heart' : 'charge') } return ultimate(e) }
  if (e.boss && !e.last && fury3(e) && e.hp > 0 && e.mvt == null) { e.last = 1; e.c = .3; { const l = rl(); drop(W * .7, lanes[l] - 26, l, P.hp < 4 ? 'heart' : 'charge') } say(e.x, e.y - 112, e.k === 'dra' ? 'FINAL HOUR' : e.k === 'dok' ? 'NO CURE' : 'LAST STAND', '#c9b0ff', 22); kick(9); for (const l of but(P.lane)) laser(l, e, .8, .4, BOSSES[e.k].c) }
  if (e.hp > 0) return;
  if (e.boss) { settle(e); e.dying = 1; e.ult = 0; eb = []; tel = []; acts = []; imp = { t: 0, x: e.x, y: e.y - 44, c: bc(e), e }; words.push({ x: W * .5, y: H * .4, t: 0, v: .55, s: '撃破!', c: '#ffd34d', z: 58, r: -.08 }); kick(14); if (cut && !cut.me) cut = null; for (const f of foes) if (f !== e) { f.gone = 1; boom(f.x, f.y - 20) } add(e.pts); Snd.play('bigboom', .8); stop = .34; for (const k in B) B[k] = min(B[k], .1); return }
  e.gone = 1; const m = e.fly ? e.y : e.y - e.h / 2, big = e.mh > 30;
  if (e.k === 'bomb') { boom(e.x, m, 2.2); Snd.play('bigboom', .6); kick(8); for (const f of foes) if (f !== e && hypot(f.x - e.x, f.y - e.y) < 120) hurtFoe(f, 12); add(e.pts * purse()); return }
  boom(e.x, m, big ? 1.1 : .62, pick(['boom', 'pop'])); Snd.play(big ? 'bigboom' : 'boom', big ? .6 : .4, rnd(.9, 1.2)); kick(big ? 7 : 2); stop = big ? .06 : .015;
  if (!asNo) { combo++; comboT = 2.8 } kills++; did('kill'); add(e.pts * purse()); if (e.k === 'ferret' && (e.loot || Math.random() < .5)) drop(e.x, lanes[e.lane] - 26, e.lane, P.hp < 4 ? 'heart' : 'charge'); if (!asNo && (combo === 25 || combo === 60)) { B.fury = max(B.fury, 6); say(PX + 40, P.y - 80, 'FEVER', '#ffd34d', 24); Snd.play('power', .6, 1.3) }
  if (--dropIn <= 0 || big) { dropIn = 6 + (tier() >> 2); drop(e.x, m, e.lane) }
}
let base = 0, fightT = 0, top3 = 0, bonus = null; // score when this stage began, seconds of boss fight, score at the three minute mark, extra points for a win
const purse = () => horde() && !boss ? M.purse : 1, pts = p => Math.round(p * M.pts), add = p => { if (!asNo) score += pts(p * min(8, 1 + floor(combo / 5))) };

// ---------- things to pick up ----------
const ITEM = { // colour, word
  heart: [PK, 'HP +1'], power: [YE, 'Stronger shots'], charge: [CY, 'Skill +1'], shield: ['150,200,255', 'Shield'], fury: ['255,120,40', 'Double damage'], clover: [GR, ''], dheart: ['255,120,170', 'HP +2'],
};
function which() { const o = [['charge', 4], ['power', P.gun < 5 ? 3 : 0], ['heart', (P.hp < 3 ? 5 : P.hp < 5 ? 2 : 0) * (M.hearts || 1)], ['shield', P.shield ? 0 : 2], ['fury', 2], ['clover', 2], ['dheart', stage === WK ? P.hp < 3 ? 1.8 : P.hp < 4 ? .9 : 0 : 0]]; let r = rnd(o.reduce((s, x) => s + x[1], 0)); return (o.find(x => (r -= x[1]) < 0) || o[0])[0] }
const drop = (x, y, l, k = which(), chute = 0) => items.push({ x, y, l, k, t: 0, chute });
function take(i) {
  did('item');
  let k = i.k; if (k === 'clover') { k = pick(['heart', 'power', 'charge', 'shield', 'fury', 'trick']); if (k === 'trick') { say(PX + 30, P.y - 78, 'Prank!', '#ff7a9c', 20); Snd.play('hurt', .4, 1.4); for (const l of but(P.lane)) warn(stage === WK ? 'vinyl' : 'broom', l, l * .2); return } say(PX + 30, P.y - 94, 'Lucky', '#8dffb0', 15) }
  const full = P.gun > 4; if (k === 'heart') P.hp = min(5, P.hp + 1); if (k === 'dheart') { P.hp = min(5, P.hp + 2); burst(PX, P.y - 40, 26, GO, 170) } if (k === 'power') P.gun = min(5, P.gun + 1); if (k === 'shield') P.shield = 1; if (k === 'fury') B.fury = 7;
  if (k === 'charge') { for (const s of [0, 1]) if (ch[s] < 3) { ch[s]++; if (ch[s] > 0) cds[s] = 0 } }
  say(PX + 30, P.y - 76, k === 'power' ? full ? 'Full power' : STEP[P.gun] : ITEM[k][1], '#fff', 15); Snd.play(k === 'heart' || k === 'dheart' ? 'heart' : 'power', .6); add(200); burst(PX, P.y - 26, 16, ITEM[k][0], 120);
}
// the helicopter flies over and drops crates by parachute; one of them may be a bomb
function heliCall() { helis.push({ x: W + 70, y: max(24, lanes[0] - 66), t: 0, n: 3, bad: Math.random() < .2 + .25 * hard() ? rl() : -1 }); say(W * .6, max(40, lanes[0] - 40), 'Supply drop', '#fff', 16); Snd.play('jump', .3, .6) }
function heliStep(h, dt) {
  h.t += dt; h.x -= 128 * dt; h.y += sin(h.t * 3) * 6 * dt; h.d ??= 0;
  if (h.d < h.n && h.x < W * (.9 - h.d * .14)) { const l = h.order ? h.order[h.d] : (h.order = [0, 1, 2].sort(() => rnd() - .5))[0]; if (h.d === h.bad) spawn('bomb', l, 0, { x: h.x, y: h.y + 20, vy: 1, hp: 1, mh: 1 }); else drop(h.x, h.y + 20, l, undefined, 1); h.d++ }
}

// ---------- Shall ----------
const why = {};
let immT = -9; const immune = () => { if (T - immT < .55 && T >= immT) return; immT = T; wardHit = { t: T, a: 0 }; say(PX + 22, P.y - 82, 'Immune', '#ffb3d0', 19); burst(PX + 14, P.y - 30, 9, PK, 130); Snd.play('click', .5, 1.6) }; // the scales say no
function hurtMe(w) {
  if (P.ev > 0) return false;
  if (B.scales > 0 && !P.dead && phase !== 'clear' && mode === 'play') { immune(); return false }
  if (P.inv > 0 || B.slow > 0 || P.dead || phase === 'clear' || mode !== 'play') return false;
  if (P.shield) { P.shield = 0; P.inv = 1; burst(PX, P.y - 26, 20, CY, 150); say(PX + 20, P.y - 76, 'Blocked', '#bfe6ff', 16); Snd.play('hurt', .4, 1.5); return true }
  if (AS.fate > 0) return fated();
  if (B.nine > 0 && P.hp < 2) { P.inv = 1; burst(PX, P.y - 26, 18, '255,120,240', 170); say(PX + 24, P.y - 78, 'Undo.', '#8ff4ff', 16); Snd.play('hurt', .4, 1.7); return true }
  why[w] = (why[w] || 0) + 1; P.hp--; P.inv = M.inv; P.ow = .35; if (P.gun > 3) P.gun--; combo = 0; kick(8); flash = calm ? 0 : .3; stop = .1; Snd.play('hurt', .7); burst(PX, P.y - 25, 14, PK, 130);
  if (P.hp <= 0) { P.dead = .01; boom(PX, P.y - 25, 1.2, 'pop'); Snd.play('bigboom', .8); Snd.music(null) }
  return true;
}
let nextSkill = null;
function skill(i) {
  if (cut && mode === 'play' && !P.dead && !(cut.me && cut.i === i)) { nextSkill = i; return }
  if (mode !== 'play' || ch[i] < 1 || P.dead || cut || phase === 'clear') return;
  did('skill'); if (!(B.ink > 0)) ch[i]--; if (ch[i] < 1) cds[i] = CD[i] * (M.refill || 1); const k = SKINS[skin][i ? 'e' : 'q']; Snd.play(i ? 'slow' : 'power', .6); if (tuto < 9) $('hint').textContent = '';
  ghosts = []; cut = { me: 1, i, t: 0, en: k[0], jp: k[1], go: () => cast(skin, i) };
}
const foesNow = () => foes.filter(e => !e.gone && !e.dying && e.x < W + 30), mid = e => e.fly ? e.y : e.y - e.h / 2;
// Academy Shall's two skills. beam: damage of Crimson Beam to a boss and to monsters, slow: how much harder she hits while Shadow Step slows time
const ACAD = { beam: [5, 5.5], slow: 2.1 };
function cast(s, i) {
  P.cast = .6; P.skT = T; P.skI = i; kick(6); imp = { t: 0, x: tipX(), y: P.y - 30, c: CIC[SKINS[s].id][i ? 1 : 0], me: 1, r: rnd(6) };
  if (s === 5) { if (i) { B.saw = 6; Snd.play('beam', .6, 1.8) } else { for (const l of three) saws.push({ x: PX - 30 - abs(l - P.lane) * 26, l, t: 0 }); Snd.play('beam', .7, 1.6) } }
  if (s === 0) { if (i) B.slow = 3.8; else { B.beam = 1.5; Snd.play('beam', .8) } }
  if (s === 1) { if (i) B.scales = 5; else { B.breath = 1.7; Snd.play('beam', .7, .7) } }
  if (s === 2) { if (i) { P.hp = min(5, P.hp + 1); B.can = 7; Snd.play('heart', .6); say(PX + 30, P.y - 78, 'HP +1', '#ff9ec4', 16) } else B.storm = 2.6 }
  if (s === 3) { if (i) { B.slash = .45; Snd.play('beam', .7, 1.5); for (const b of eb) burst(b.x, b.y, 3, YE); score += pts(eb.length * 10); eb = []; for (const e of foesNow()) hurtFoe(e, e.boss ? 22 : 16); drop(W * .6, lanes[P.lane] - 30, P.lane) } else { B.side = 1.9; B.sideN = 0 } }
  if (s === 4) { if (i) { B.freeze = 2.8; Snd.play('slow', .6, .7) } else { B.vortex = 1.8; P.eat = 0; Snd.play('beam', .6, .5) } }
}
// Iron Sorceress: the black hole eats shots and pays them back; the iron hand leaves a curse
const VX = () => W * .64, VY = () => lanes[1] - 34, CURSE = 1.4;
const eaten = n => { if (!n) return; const a = P.eat || 0; P.eat = a + n; if (a < 12 && P.eat >= 12 && P.hp < 5 && !P.dead) { P.hp++; Snd.play('heart', .6); say(PX + 30, P.y - 78, 'HP +1', '#9dffcf', 16) } };
function collapse() { const n = eb.length; eb = []; eaten(n); const k = min(24, P.eat || 0), d = 4 + k; show1('nova', { x: VX(), y: VY(), n: k }, .7); kick(11); Snd.play('bigboom', .7, .8); for (const e of foesNow()) hurtFoe(e, d); if (P.eat) say(VX(), VY() - 58, P.eat + ' shots back!', '#9dffcf', 20) }
function crush() { const f = foesNow(); for (const e of f) { show1('grip', { x: e.x, y: mid(e) }, .6); hurtFoe(e, e.boss ? 14 : 30) } if (f.length) { kick(10); Snd.play('bigboom', .6, 1.2) } B.curse = 6; if (boss && !boss.dying) say(boss.x - 20, boss.y - 118, 'CURSED', '#7dffc8', 20) }
function powers(dt) {
  const vor = B.vortex > 0, fre = B.freeze > 0; for (const k in B) if (k !== 'sideN') B[k] = max(0, B[k] - dt);
  if (!(boss && boss.dying) && !P.dead) { if (vor && !B.vortex) collapse(); if (fre && !B.freeze) crush() }
  const y = P.y - 25, tick = (e, d) => { e.bt = (e.bt || 0) - dt; if (e.bt < 0) { e.bt = .08; hurtFoe(e, d); return 1 } }, wipe = (f, c) => { eb = eb.filter(b => { const k = f(b); if (k) { burst(b.x, b.y, 3, c); score += pts(5) } return !k }) };
  if (B.beam > 0) { kick(2); for (const e of foesNow()) if (e.x + e.w / 2 > PX && abs(mid(e) - y) < e.h / 2 + 26 && tick(e, ACAD.beam[e.boss ? 0 : 1])) burst(e.x - e.w * .3, y + rnd(-14, 14), 3, PK, 150); wipe(b => b.x > PX && abs(b.y - y) < 32, PK) }
  if (B.breath > 0) { kick(1.5); const R = W * .68; for (const e of foesNow()) if (e.x > PX && e.x < PX + R + 20 && tick(e, e.boss ? 2 : 3.4)) burst(e.x, mid(e), 3, OR, 120); wipe(b => b.x > PX && b.x < PX + R * .75, OR); for (let i = 0; i < 2; i++) { const a = rnd(-.5, .5), v = rnd(200, 380), u = rnd(70, 190); parts.push({ x: tipX() + u, y: tipY() + sin(a) * u, vx: cos(a) * v, vy: sin(a) * v, t: 0, d: rnd(.3, .55), c: pick([OR, YE, RED]), z: rnd(3, 7), g: -60, fire: 1 }) } }
  for (const w of saws) { w.t += dt; w.x += 330 * dt; const wy = lanes[w.l] - 28; kick(1); for (const e of foesNow()) if (abs(e.x - w.x) < e.w / 2 + 30 && abs(mid(e) - wy) < e.h / 2 + 26 && tick(e, e.boss ? 7 : 9)) burst(e.x, wy, 7, OR, 190); wipe(b => abs(b.x - w.x) < 36 && abs(b.y - wy) < 36, OR); if (Math.random() < .7) parts.push({ x: w.x - 10, y: lanes[w.l] - 4, vx: -rnd(60, 190), vy: -rnd(20, 110), t: 0, d: .4, c: pick([OR, YE]), z: 2.4 }) } saws = saws.filter(w => w.x < W + 50);
  if (B.saw > 0) { if (Math.random() < .5) kick(1); for (const e of foesNow()) if (e.x > PX - 30 && e.x < PX + 112 && abs(mid(e) - (P.y - 26)) < e.h / 2 + 30 && tick(e, e.boss ? 6 : 12)) burst(e.x - 10, mid(e), 6, OR, 180); wipe(b => b.x > PX - 14 && b.x < PX + 66 && abs(b.y - P.y + 27) < 32, OR); parts.push({ x: PX + 54, y: P.y - 20, vx: rnd(20, 150), vy: rnd(-130, 60), t: 0, d: .35, c: pick([OR, YE, RED]), z: 2.6 }) }
  if (B.storm > 0 && (P.sn = (P.sn || 0) - dt) < 0) { P.sn = .055; const a = rnd(-1.1, 1.1); bul.push({ x: PX + 20, y, vx: cos(a) * 330, vy: sin(a) * 330, t: 0, seek: 1, d: 1.7 }); Snd.play('shoot', .16, 1.3) }
  if (B.side > 0 && (P.sn = (P.sn || 0) - dt) < 0) { P.sn = .15; const f = foesNow(), e = f.length && Math.random() < .75 ? pick(f) : null, x = e ? e.x + rnd(-14, 14) : rnd(PX + 60, W), yy = e ? mid(e) : lanes[rl()] - 20; bolts.push({ x0: x - 90, x, y: yy, t: 0 }) }
  if (B.vortex > 0) { const vx = W * .64, vy = lanes[1] - 34; for (const e of foesNow()) { if (!e.boss) { e.x += (vx - e.x) * dt * 2.6; e.y += (vy + (e.fly ? 0 : e.h / 2) - e.y) * dt * 2.6 } tick(e, e.boss ? 1.4 : 2.6) } for (const b of eb) { b.pull = 1; b.vx += (vx - b.x) * dt * 9; b.vy += (vy - b.y) * dt * 9 } const n = eb.length; wipe(b => b.x > 0 && !(b.dx > 0) && hypot(b.x - vx, b.y - vy) < 26, GR); eaten(n - eb.length) }
}
for (const n of ['slash']) B[n] = 0;
// every jump she chooses starts with a flash step: nothing can hit her for a moment, then it has to recharge
const GL = .18; // how long an afterimage lives, in seconds
const EV = .2, ER = .62, EARLY = { omen: 1, line: 1, warn: 1, hammer: 1, aim: 1 }; // seconds; warnings show this much sooner than the attack needs
function dodge() { if (P.er > 0) return; P.ev = EV; P.er = ER; P.gt = 0; Snd.play('jump', .3, 1.7); for (let i = 0; i < 5; i++) parts.push({ x: PX + rnd(-10, 10), y: P.y - rnd(8, 46), vx: -rnd(120, 260), vy: rnd(-12, 12), t: 0, d: .22, c: pick([SKINS[skin].c, '255,255,255']), z: rnd(1.4, 2.6), g: 0 }) }
function hopTo(l) { if (l === P.lane) return; P.up = l < P.lane; P.fy = P.y; P.hd = .17 + .05 * abs(l - P.lane); P.lane = l; P.ty = lanes[l]; P.hop = P.hd; P.leap = 0; Snd.play('jump', .22); dust(PX, P.fy, 5) }
function leap() { P.up = true; P.fy = P.y; P.ty = lanes[P.lane]; P.hop = P.hd = .4; P.leap = P.lane ? 30 : 20; Snd.play('jump', .22); dust(PX, P.fy, 5) } // no platform up there: up and back down
function aim(l, tap) { if (tap && (l !== P.lane || l !== P.want || tap > 1)) P.tap = tap; P.want = l }
// her click: a thin bright beam that crosses the whole screen at once
function shot() {
  const y = P.y - GY, d = 3.2 + P.gun * .5; P.bc = .32; P.cast = max(P.cast, .19); shots++; beams++; fx.push({ n: 'ray', x: tipX(), y, y0: tipY(), t: 0, r: 1, k: P.gun }); Snd.play('shoot', .34, .62); kick(1.4);
  for (const e of foesNow()) if (e.x > PX && abs(mid(e) - y) < e.h / 2 + 9) { hurtFoe(e, d); burst(e.x - e.w * .3, y, 5, PK, 130); fx.push({ n: 'hit', x: e.x - e.w * .3, y, t: 0, r: 1, k: 1 }) }
  for (const b of eb) if (b.hp && b.x > PX && abs(b.y - y) < b.r + 9) { b.x2 = 1; burst(b.x, b.y, 6, b.c); score += pts(20) }
}
function meStep(dt) {
  P.inv -= dt; P.ev -= dt; P.er -= dt; P.cool -= dt; P.bc -= dt; P.cast -= dt; P.ow -= dt;
  if (P.dead) { P.dead += dt; if (P.dead > 1.4) over(false); return }
  if (P.hop > 0) { P.hop -= dt; const q = clamp(1 - P.hop / P.hd, 0, 1); P.y = P.leap ? P.ty - sin(q ** .8 * PI) * P.leap : P.fy + (P.ty - P.fy) * (1 - (1 - q) ** 2.4); if (P.hop <= 0) { P.y = P.ty; P.leap = 0; dust(PX, P.y, 4) } }
  else {
    const x = cam + PX - 4, tap = P.tap; P.tap = 0; if (tap && P.want === P.lane - 1 && P.want > 0 && !solidAt(P.want, x) && solidAt(P.want - 1, x)) P.want--;
    let l = P.want; while (!solidAt(l, x)) l++;
    if (l !== P.lane) { hopTo(l); if (tap || l === P.want) dodge(); P.want = l } else if (tap > 1 || tap && P.want < P.lane) { leap(); dodge(); P.want = P.lane }
  }
  P.gt = (P.gt || 0) - dt; if ((P.ev > 0 || B.slow > 0 && P.hop > 0) && P.gt < 0) { P.gt = .04; ghosts.push({ y: P.y, f: pose(), t: 0 }) } // only while she really moves
  if (phase === 'clear') { clicks = 0; return }
  if ((clicks > 0 || held) && P.bc <= 0) { clicks = max(0, clicks - 1); shot() }
  if (P.cool <= 0 && !B.beam && !B.breath) {
    P.cool = (P.gun > 3 ? .13 : .16) * (B.can > 0 ? .5 : 1); const x = tipX() + 8, y = P.y - GY, oy = tipY() - y;
    for (const [o, v, d, big] of VOLLEY[P.gun]) bul.push({ x, y: y + o, oy, vx: 540, vy: v, t: 0, d, big });
    Snd.play('shoot', .07, 1.35);
  }
}
const roar = () => B.breath > 0 && SKINS[skin].id === 'dragon', roarR = () => -.05 - .02 * sin(T * 31), jaw = () => { const a = roarR(), x = 27 * SK, y = -23 * SK - 9, X = PX - 6 + x * cos(a) - y * sin(a), Y = P.y + 1 - lift() + x * sin(a) + y * cos(a); return [X, Y] }; // where the throat is while she roars
// her own shots, step by step: each shot is [height, drift up or down, damage, big]. A winged star is one step up; a hit at step 4 or 5 is one down
const BIGD = 1.3, SIDED = .25, VOLLEY = [[], [[0, 0, 1]], [[-4, 0, 1], [4, 0, 1]], [[0, 0, 1], [-2, -95, 1], [2, 95, 1]], [[-2, -95, 1], [2, 95, 1], [0, 0, BIGD, 1]], [[-2, -95, 1], [2, 95, 1], [-15, -8, SIDED], [15, 8, SIDED], [0, 0, BIGD, 1]]], STEP = ['', '', 'Two shots', 'Three shots', 'Big shot', 'Five shots'];
const SKP = { academy: ['d', 'c'], dragon: ['s', 'd'], neon: ['d', 'c'], pirate: ['c', 'd'], sorc: ['c', 'd'], saw: ['d', 'c'] }, MVR = { broom: 13, fly: 17, board: 12, barrel: 24, float: 11, run: 25 }; // her poses for the two skills, pictures a second for each way of moving
const longer = () => B.beam > 0 || B.breath > 0 || B.storm > 0 || B.side > .9 || B.vortex > .9 || B.freeze > 1.9 || B.slash > 0;
const pose = () => { const K = SKINS[skin], ow = P.dead ? .05 : .45 - P.ow; if (P.dead || P.ow > 0) return 'u' + (P.dead ? 1 : clamp(floor(ow * 9), 0, 2)); if (roar()) return 's1'; const c = P.skT != null ? T - P.skT : 9; if (P.hop > 0 && !(c < .5)) return 'j' + min(3, floor((1 - P.hop / P.hd) * 4)); if (c < .5 || c < 3.2 && longer()) return SKP[K.id][P.skI] + (c < .15 ? floor(c * 20) : 3 + floor(c * 10) % 5); if (P.cast > .06 && P.cast <= .2) return 's' + min(2, floor((.2 - P.cast) * 18)); return (roll > .2 || K.mv !== 'run' ? 'r' : 'i') + floor(T * (roll > .2 || K.mv !== 'run' ? MVR[K.mv] : 9)) };

// ---------- flow ----------
function reset() { starA = []; starN = 0; boss = null; segs = []; decor = []; foes = []; bul = []; eb = []; fx = []; parts = []; items = []; tel = []; acts = []; ghosts = []; words = []; helis = []; bolts = []; saws = []; dec = []; for (const k in B) B[k] = 0; cut = null; nextSkill = null; imp = null; combo = 0; stop = 0; roll = 1; cam = 0; made = [140, 60, -100]; clicks = 0; held = false; P.dead = 0; P.hop = 0; P.shield = 0; P.ow = 0; P.ev = P.er = P.tap = P.leap = 0; P.lane = P.want = 2 }
// ---------- a newer version is out: refresh once, on the way out of a stage or between two, never during one ----------
const VER = '6fa43aec2006'; let newer = '', verAt = 0;
const verAsk = () => { if (!CLOUD || newer || Date.now() - verAt < 60000) return; verAt = Date.now(); fetch('version.txt', { cache: 'no-store' }).then(r => r.ok ? r.text() : '').then(t => { t = t.trim(); let was = ''; try { was = sessionStorage.getItem('shall-upd') } catch { was = t } if (/^[0-9a-f]{12}$/.test(t) && t !== VER && was !== t) newer = t }).catch(() => {}) };
function renew(s) { if (!newer) return false; try { sessionStorage.setItem('shall-upd', newer); if (s != null) sessionStorage.setItem('shall-go', s) } catch { return false } newer = ''; location.reload(); return true }
// tells the server where the player is, about once a minute while the page is looked at. Only the owner of the game sees it
let onAt = 0, onWas = ''; const onSay = bye => { if (!CLOUD) return; const st = ['play', 'talk', 'pause', 'load', 'prize'].includes(mode), p = bye ? 'bye' : mode === 'pause' ? 'pause' : st ? phase === 'boss' ? 'boss' : 'stage' : mode === 'machine' ? 'machine' : mode === 'weekly' ? 'weekly' : 'menu', o = { p, s: st ? stage : -1, l: lvl }, k = JSON.stringify(o), t = Date.now(); if (!bye && (document.hidden || t - onAt < (k === onWas ? 60000 : 15000))) return; onAt = bye ? 0 : t; onWas = k; fetch(WORLD + '/on', { method: 'POST', keepalive: true, headers: { 'content-type': 'application/json' }, body: JSON.stringify({ pid: me(), ...o }) }).then(r => bye ? 0 : r.json()).then(r => { if (r?.box > (wv?.boxes?.length || 0)) walSoon(0) }).catch(() => {}) };
setInterval(onSay, 1000, false); document.addEventListener('visibilitychange', () => document.hidden && onSay(true)); addEventListener('pagehide', () => onSay(true));
setInterval(() => { verAsk.n = (verAsk.n || 0) + 1; if (verAsk.n % 120 === 3) verAsk(); if (newer && ['title', 'choose'].includes(mode) && !document.querySelector('dialog[open]') && !/^(INPUT|TEXTAREA)$/.test(document.activeElement?.tagName)) renew(mode === 'choose' ? selStage : null) }, 1000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) verAsk() });
async function begin(s, fresh, atBoss) {
  if (fresh && renew(s)) return;
  if (s === WK && !wkOpen(WEEK)) return weekly(); // his week is over
  M = s === WK ? WKM : MODES[lvl]; // the weekly boss has a level of difficulty of its own
  mode = 'load'; $('load').hidden = false; show(); const bar = $('load').querySelector('i'); bar.style.width = '0';
  const all = [...COMMON, ...skinPics(skin), ...stagePics(s)]; let n = 0;
  try { await Promise.all(all.map(f => load(f).then(() => { bar.style.width = ++n / all.length * 100 + '%' }))) } catch { $('load').querySelector('p').textContent = 'Some pictures did not load. Check your connection.'; $('retry').hidden = false; $('retry').onclick = () => { $('retry').hidden = true; $('load').querySelector('p').textContent = 'Loading'; begin(s, fresh, atBoss) }; return }
  intact(); await ready(all, s); await letters(); rehearse(); $('load').hidden = true;
  { const K = SKINS[skin], tx = K.q[1] + K.e[1] + (s === WK ? [...SKILL, ...MOVES.piano, ...FORM2.piano, FORM.piano].filter(Array.isArray).map(m => m[1]).join('') + '第二幕今週の強敵' : [...MOVES[SG(s).boss], ...FORM2[SG(s).boss]].filter(Array.isArray).map(m => m[1]).join('') + FORM[SG(s).boss][1] + ULT[SG(s).boss][1]) + '第二形態奥義撃破'; document.fonts?.load?.('40px "Dela Gothic One"', tx).catch(() => {}) } // the lettering of this stage, so no sign shows up in a plain font
  stage = s; wk = { mid: atBoss && atBoss !== 'mid' ? 1 : 0 }; phase = 'run'; st = 0; rushed = 0; runT = 0; next = 1.6; heliT = 9; reset(); cds[0] = cds[1] = 0; ch[0] = ch[1] = 1; AS.cd = AS.n = AS.fate = 0; AS.run = null; dropIn = 4;
  base = score; fightT = top3 = 0; if (fresh) { score = base = 0; P.gun = 1 + min(2, s >> 1); kills = 0 } P.hp = 5; P.inv = 1.5; resize(); build(); if (s < 9) stagePics(s + 1).forEach(f => /^b_|^face/.test(f) && load(f).catch(() => {}));
  if (atBoss) { made = [-100, -100, -100]; segs = []; decor = []; build(); st = len() + 1; P.gun = min(5, 2 + (s > WK ? 2 : s >> 2)) } if (s < WK) { store.set('stage', max(store.get('stage', 0), s)); store.set('last', s) } Snd.music(SG(s).song); Snd.ready(SG(s).bsong || 'boss' + (s + 1)); tuto = 9; $('hint').textContent = '';
  const go = () => { mode = 'play'; show(); if (!atBoss) card(SG(s).jp, SG(s).en); if (s === 0 && fresh && !atBoss) { tuto = 1; hint() } else if (touch && slideOn && !store.get('slid', 0)) $('hint').textContent = 'New: slide a finger up or down. I jump' };
  if (s === 0 && fresh && !atBoss) talk(STORY.open, null, go); else if (s === 11 && fresh && !atBoss && !seenTalk[99]) { seenTalk[99] = 1; talk(STORY.two, null, go) } else go();
}
function hint() { $('hint').textContent = tuto === 1 ? (touch ? slideOn ? 'Slide a finger up. Nothing hits me as I jump' : 'Tap a higher level. Nothing hits me as I jump' : padLive ? 'Push up. Nothing hits me as I jump' : 'Press the up arrow. Nothing hits me as I jump') : tuto === 2 ? (touch ? 'Every tap is a big beam' : padLive ? `Press ${keySet().f} to fire a big beam. The small shots are on me` : 'Space or click for a big beam. The small shots are on me') : tuto === 3 ? (touch ? 'Tap a round button. My favourite part' : padLive ? `Press ${keySet()[0]} or ${keySet()[1]} for a skill. My favourite part` : 'A or D for a skill. My favourite part') : '' }
let cardT = 0, tapT2 = 0;
function card(p, b, c1, ink) { const c = $('card'); c.querySelector('p').textContent = p; c.querySelector('.big').textContent = b; c.style.setProperty('--cb', c1 || ''); c.style.setProperty('--ci', ink || ''); c.hidden = true; void c.offsetWidth; c.hidden = false; cardT = 1.7 }
function won() { fWon(); did('win'); did('play'); if (lvl > 0 || stage === WK) did('fight'); if (P.hp > 2) did('heart'); if (skin === dSkin()) did('outfit'); phase = 'clear'; bonus = { hearts: pts(P.hp * 500), time: pts(max(0, floor(120 - fightT)) * 25) }; score += bonus.hearts + bonus.time; endT = 1.1; $('boss').hidden = true; eb = []; tel = []; Snd.music(null); Snd.play('power', .7) }
function over(win) {
  mode = 'over'; { const t = win ? '' : tabLose(); $('otabs').textContent = t; $('otabs').hidden = !t } if (stage === WK) return wkOver(); const b = store.get('best', 0), nb = score > b; if (nb) store.set('best', score); const o = $('over'), ab = !win && phase === 'boss';
  o.querySelector('h2').textContent = win ? 'Good morning' : 'Down'; $('msg').textContent = win ? 'The clock says 8:00. Everybody turned up.' : `${ab ? BOSSES[SG(stage).boss].n + ' won this round.' : `You fell at ${SG(stage).en}.`}` + (win ? '' : ' Only wins go on the ladder.');
  o.classList.toggle('win', !!win); $('final').textContent = score.toLocaleString('en') + (nb ? '  New best' : ''); $('again').textContent = win ? 'Play again' : ab ? 'Rematch' : 'Try again';
  sayRun = { end: win ? 'all' : 'down', boss: win || ab ? SG(stage).boss : 0, place: SG(stage).en, score, level: 'Shall ' + M.n, hard: M.e, skin, bg: stage }; $('oshare').hidden = !(score > 0); $('wback').hidden = true; $('again').onclick = () => { Snd.play('click', .5); win ? choose() : begin(stage, true, ab) }; show(); $('again').focus({ preventScroll: true });
}
function wkOver() { // down against the weekly boss: the score counts all the same
  const was = wkMine().best, m = wkKeep(false), s = score - base, o = $('over'); o.querySelector('h2').textContent = 'Down'; o.classList.remove('win'); $('msg').textContent = phase === 'boss' && boss ? boss.mini ? `${BOSSES.piano.n} slammed the lid.` : `${WEEK.name} had ${Math.ceil(max(0, boss.hp) / boss.mh * 100)}% health left, in movement ${boss.mvt + 1} of 4.` : wk.mid ? 'You fell in act two.' : 'You fell in act one.'; $('final').textContent = s.toLocaleString('en') + (s > was ? '  New best' : ''); $('again').textContent = 'Try again'; $('again').onclick = () => { Snd.play('click', .5); begin(WK, true) }; sayRun = wkSay(wkRun); $('oshare').hidden = !(s > 0); $('wback').hidden = false; show(); $('again').focus({ preventScroll: true });
}
function title() { M = MODES[lvl]; mode = 'title'; Snd.get('title'); Snd.music('title'); show(); const s = store.get('stage', 0), b = store.get('best', 0); $('best').textContent = b ? `Best score ${b.toLocaleString('en')}` : ''; const n = CARDS.filter(c => mine()[c.id]).length; $('cards').textContent = n ? `Achievements ${n}/${CARDS.length}` : 'Achievements' }
let selStage = 0, sayRun = null; // what the Share button tells
function choose() { M = MODES[lvl]; mode = 'choose'; selStage = min(store.get('last', 0), store.get('stage', 0)); show(); paintChoose(); artAll() }
// the big pictures wait ready in memory, so that changing the outfit is instant: the new one slides over the old one
const ARTS = {}; let artNow = -1, artWant = -1;
const artOf = i => ARTS[i] ||= (() => { const m = new Image; m.decoding = 'async'; m.src = 'art/' + SKINS[i].art; m.style.objectPosition = SKINS[i].pos || ''; m.ok = m.decode().catch(() => { delete ARTS[i] }); return m })();
const artAll = async () => { for (let d = 0; d < 6; d++) await artOf((skin + [0, 1, 5, 2, 4, 3][d]) % SKINS.length).ok }; // the neighbours first
async function artShow(i) {
  if (artWant === i) return; artWant = i; const m = artOf(i); await m.ok; await m.decode().catch(() => {}); if (artWant !== i) return;
  const box = $('artbox'), old = $('art'), first = artNow < 0; artNow = i; for (const x of [...box.children]) if (x !== old) x.remove(); if (old === m) return; if (old) { old.id = ''; old.alt = ''; old.className = 'bye' } m.id = 'art'; m.className = first ? 'first' : ''; m.alt = `${SKINS[i].n}, full picture`; box.style.setProperty('--sk', `rgb(${SKINS[i].c})`); box.append(m); if (old) setTimeout(() => { if (old.className === 'bye') { old.remove(); old.className = '' } }, 260);
}
function paintChoose() {
  const k = SKINS[skin], un = store.get('stage', 0); $('cname').textContent = k.n; $('cline').textContent = k.line; document.body.style.setProperty('--sk', `rgb(${k.c})`);
  for (const [id, key] of [['q', k.q], ['e', k.e]]) { const b = $('sk' + id); b.querySelector('b').textContent = key[0]; b.querySelector('span').textContent = key[2]; b.querySelector('i').style.backgroundImage = `url(${ico(id === 'e' ? 1 : 0)})` }
  artShow(skin); paintSup();
  [...$('skins').children].forEach((b, i) => { b.classList.toggle('on', i === skin); b.setAttribute('aria-pressed', i === skin) });
  $('modes').innerHTML = ''; MODES.forEach((m, i) => { const b = document.createElement('button'); b.innerHTML = `<b><i>Shall </i>${m.n}</b><small>${m.e}</small>`; b.className = i === lvl ? 'on' : ''; b.setAttribute('aria-pressed', i === lvl); b.onclick = () => { lvl = i; M = m; store.set('mode', i); Snd.play('click', .4); paintChoose(); $('modes').children[i].focus({ preventScroll: true }) }; $('modes').append(b) }); $('mline').textContent = M.d;
  const two = selStage > WK; $('chap').children[0].setAttribute('aria-pressed', !two); $('chap').children[1].setAttribute('aria-pressed', two); $('stages').classList.toggle('two', two); $('stages').innerHTML = ''; (two ? STAGES2 : STAGES).forEach((s, j) => { const i = two ? j + 11 : j, b = document.createElement('button'); if (two) b.style.backgroundImage = `url(art/face_${s.boss}.webp)`; b.innerHTML = `<span>${two ? i : i + 1}</span>`; b.disabled = two ? !open2(i) : i > un; b.className = i === selStage ? 'on' : ''; b.setAttribute('aria-label', two ? `Stage ${i}, ${s.en}${open2(i) ? '' : ', locked'}` : i > un ? `Stage ${i + 1}, locked` : `Stage ${i + 1}, ${s.en}`); b.onclick = () => { selStage = i; Snd.play('click', .4); paintChoose() }; $('stages').append(b) }); tipPaint(); { const b = myLadder(selStage)[0]; $('sname').textContent = `Stage ${two ? selStage : selStage + 1}: ${SG(selStage).en}` + (b ? `, best ${b.s.toLocaleString('en')}` : '') }
}
function show() {
  for (const [id, m] of [['title', 'title'], ['choose', 'choose'], ['paused', 'pause'], ['over', 'over'], ['talk', 'talk'], ['prize', 'prize'], ['album', 'album'], ['ladder', 'ladder'], ['guide', 'guide'], ['weekly', 'weekly'], ['intro', 'intro'], ['machine', 'machine']]) $(id).hidden = mode !== m;
  $('hud').hidden = mode !== 'play' && mode !== 'pause'; $('boss').hidden = !boss || boss.dying; if (mode !== 'play') held = false; if (mode !== 'play' && mode !== 'pause') $('card').hidden = true; hudKey = ''; dShow(); fShow();
}

// ---------- cards: win a stage, get one ----------
const GRADES = ['ultra', 'legendary', 'rare', 'normal'], RN = { legendary: 'Legendary', ultra: 'Ultra', rare: 'Rare', normal: 'Normal' }, STAR = { ultra: 4, legendary: 3, rare: 2, normal: 1 };
for (const c of CARDS) if (!RN[c.r]) { let h = 7; for (const x of c.id) h = (h * 33 + x.charCodeAt(0)) % 9973; c.r = h % 10 < 1 ? 'legendary' : h % 10 < 5 ? 'rare' : 'normal' }
const mine = () => store.get('cards', {});
function rollCard(rnd1 = Math.random, sure) {                                   // one roll against the chances of the level she won on; if every card of that kind is found, a new one of a lesser kind comes instead
  const own = mine(); let u = rnd1() * 100, r = sure || GRADES.find(g => (u -= M.drop[g]) < 0) || 'normal', of = t => CARDS.filter(c => c.r === t && !c.wk), fresh = of(r).filter(c => !own[c.id]);
  if (!fresh.length && r !== 'normal') for (const t of GRADES.slice(GRADES.indexOf(r) + 1)) { const f = of(t).filter(c => !own[c.id]); if (f.length) { fresh = f; break } }
  const set = fresh.length ? fresh : of(r).length ? of(r) : CARDS, c = set[floor(rnd1() * set.length)], isNew = !own[c.id]; own[c.id] = (own[c.id] || 0) + 1; store.set('cards', own); return { c, isNew };
}
function cardEl(c, n) {
  const b = document.createElement('button'); b.className = 'cd ' + c.r + (n ? '' : ' no'); b.setAttribute('aria-label', n ? `${c.n}, ${RN[c.r]}` : `${RN[c.r]} card, not found yet`); if (!n) b.disabled = true;
  b.innerHTML = '<span class="pic"></span><span class="rr"></span><span class="nm"></span>'; const [a, t, m] = b.children; if (n) { a.style.backgroundImage = `url(art/cards/${c.id}_s.webp)`; if (n > 1) { const u = document.createElement('em'); u.textContent = '×' + n; b.append(u) } } else a.textContent = '?'; if (n && !calm && c.r === 'ultra' && ULTRA.has(c.id)) ULTRA.thumb(a, c.id);
  t.innerHTML = `<i>${'★'.repeat(STAR[c.r])}</i>${RN[c.r]}`; m.textContent = n ? c.n : c.wk ? wkOpen(WEEKS.find(w => w.id === c.wk)) ? 'Not won yet' : 'His week is over' : 'Not found yet'; return b;
}
const ownCard = c => { const own = mine(), isNew = !own[c.id]; own[c.id] = (own[c.id] || 0) + 1; store.set('cards', own); return { c, isNew } }; // a card that is not left to the usual draw
let prizeGo = null, prizeT = 0;
// the weekly boss stays one week, then his stage closes and only his final ladder is left. A run that began in time still counts for an hour (the server keeps the same rule)
const wkOpen = (w, late = 0) => Date.now() < Date.parse(w.ends) + late, HOUR = 36e5;
// he may give one of his own cards on top of the usual one
function special(rnd = Math.random) {
  const u = rnd() * 100, r = !wkOpen(WEEK, HOUR) ? 0 : u < WEEK.drop.ultra ? 'ultra' : u < WEEK.drop.ultra + WEEK.drop.legendary ? 'legendary' : 0, all = CARDS.filter(c => c.wk === WEEK.id && c.r === r), own = mine(), fresh = all.filter(c => !own[c.id]), set = fresh.length ? fresh : all; return r ? ownCard(set[floor(rnd() * set.length)]) : null;
}
function prize(done, given) { // given: a card that is already drawn
  const songs = store.get('songs', {}), nu = !!songOf(stage) && !songs[stage]; if (nu) { songs[stage] = 1; store.set('songs', songs) } $('psong').hidden = !nu; $('psong').querySelector('b').textContent = songOf(stage) || '';
  const gift = stage === 9 && !store.get('gift10', 0); if (gift) store.set('gift10', 1); // the first win over the last boss, once ever: an Ultra card for sure
  const { c, isNew } = given || rollCard(Math.random, gift && 'ultra'), box = $('pcard'); prizeGo = done; prizeT = performance.now(); mode = 'prize'; $('ptabs').hidden = !!given; if (!given) $('ptabs').textContent = `+${tabWin()} tabs`; box.innerHTML = ''; const el = cardEl(c, 1); el.onclick = () => zoom(c); box.append(el); box.className = 'flip';
  $('prize').dataset.r = c.r; $('ptitle').textContent = gift ? 'You beat Draconia! Ultra gift' : isNew ? given ? 'Special card!' : 'New card!' : 'You got it again'; $('pline').textContent = c.line; $('pcount').textContent = c.wk ? 'Kept in your Special Collection' : `${CARDS.filter(x => !x.wk && mine()[x.id]).length} of ${CARDS.filter(x => !x.wk).length} cards found`;
  show(); Snd.play('power', .7, STAR[c.r] > 2 ? .8 : 1); if (STAR[c.r] > 2) setTimeout(() => mode === 'prize' && Snd.play('power', .8, 1.5), 350);
  if (!calm && c.r === 'ultra' && ULTRA.has(c.id)) ULTRA.load(c.id).then(() => ULTRA.ready(c.id)).then(() => { if (mode !== 'prize' || prizeGo !== done || !$('zoom').hidden) return; zoom(c, true); setTimeout(() => { if (ULTRA.big) { Snd.play('bigboom', .5, 1.2); Snd.play('power', .8, 1.5) } }, 980) }).catch(() => {});
}
function prizeDone() { if (mode !== 'prize' || performance.now() - prizeT < 600) return; const d = prizeGo; prizeGo = null; $('pcard').innerHTML = ''; d?.() }
function album() {
  mode = 'album'; spSure = 0; const own = mine(), sc = store.get('scrap', {}), g0 = $('grid'); g0.innerHTML = ''; 
  for (const c of CARDS.filter(c => !c.wk).sort((a, b) => STAR[b.r] - STAR[a.r])) { const el = cardEl(c, (own[c.id] || 0) - (sc[c.id] || 0)); el.onclick = () => zoom(c); g0.append(el) } rateTable(); show(); setTab(tab); $('album').scrollTop = 0;
}
function rateTable() { // the chance of each kind of card on each level; the level chosen now is marked
  const G = [...GRADES].reverse(); $('rtab').innerHTML = `<tr><th></th>${G.map(g => `<th scope="col"><b class="${g}">${RN[g]}</b></th>`).join('')}</tr>` + MODES.map((m, i) => `<tr class="${i === lvl ? 'on' : ''}"><th scope="row"><i>Shall </i>${m.n}<small>${m.e}</small></th>${G.map(g => `<td>${m.drop[g]}%</td>`).join('')}</tr>`).join('');
}
const TRK = [...SONGS.map((t, i) => ({ t, i, f: 'boss' + (i + 1), k: STAGES[i].boss, n: i + 1 })), ...STAGES2.flatMap((s, j) => s.open && s.title ? [{ t: s.title, i: j + 11, f: s.bsong, k: s.boss, n: j + 11 }] : [])], songOf = s => TRK.find(x => x.i === s)?.t;
const open2 = i => !!STAGES2[i - 11]?.open && (i === 11 || hasSong(i - 1)), no2 = i => i > WK ? i : i + 1;
const hasSong = i => !!store.get('songs', {})[i] || i < store.get('stage', 0); // beating a boss unlocks its song
// the guide book on the home screen
let gp = 0; const gmax = () => GUIDE().length - 1;
function guide(n = 0, d = 0) {
  mode = 'guide'; gp = clamp(n, 0, gmax()); show(); const bk = $('gbook'), pg = GUIDE()[gp]; [...bk.children].forEach((e, i) => { e.innerHTML = pg[i] }); bk.scrollTop = 0; paintKeys();
  $('gno').textContent = `${gp + 1} / ${gmax() + 1}`; $('gprev').disabled = gp === 0; $('gnext').disabled = gp === gmax();
  bk.classList.remove('turn'); if (d) { bk.style.setProperty('--d', d * 24 + 'px'); void bk.offsetWidth; bk.classList.add('turn') } if (gp === 0) demo(); if ($('gshots')) steps(); if ($('gsup')) paintGSup();
}
async function steps() { // five rows, one for each step, painted on the hidden game screen and copied into the book
  const id = SKINS[skin].id; await Promise.all(FYP[id].map(n => load(`y_${n}.webp`).catch(() => {}))); const l = $('gshots'); if (mode !== 'guide' || !l) return; g.setTransform(S, 0, 0, S, 0, 0);
  [...l.querySelectorAll('canvas')].forEach((c, i) => { const w = 170, h = 40, cool = i > 2 ? .13 : .16; c.width = Math.round(w * S); c.height = Math.round(h * S); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.fillStyle = '#2a1f4e'; g.fillRect(0, 0, w + 1, h + 1);
    for (let n = 4; n >= 0; n--) for (const [o, v, d, big] of VOLLEY[i + 1]) { const t = .02 + n * cool, x = 8 + 540 * t; if (x > w + 30) continue; g.save(); g.beginPath(); g.rect(0, 0, w, h); g.clip(); g.translate(x, h / 2 + o + v * t); myShot(id, atan2(v, 540), t, big ? 1.75 : 1); g.restore() }
    c.getContext('2d').drawImage(cv, 0, 0, c.width, c.height, 0, 0, c.width, c.height) });
}
function demo() { // she jumps up out of the way of a shot, with her afterimage behind
  const c = $('gdemo'), n = 'sk_' + SKINS[skin].id, im = IMG[n + '.webp'], m = META[n]; if (!c) return; if (!im || !m) { load(n + '.webp').then(() => mode === 'guide' && gp === 0 && demo()).catch(() => {}); return }
  const t = c.getContext('2d'), k = 112 / m[1]; t.fillStyle = '#2a1f4e'; t.fillRect(0, 0, 640, 250); t.fillStyle = '#d8123c'; t.fillRect(0, 238, 640, 12); t.fillStyle = '#5a4890'; t.fillRect(0, 150, 640, 8);
  const at = (f, x, y, a, tint) => { const [X, Y, w, h, l, u] = m[7].f[pic7(n, f)], o = document.createElement('canvas'); o.width = w; o.height = h; const q = o.getContext('2d'); q.drawImage(im, X, Y, w, h, 0, 0, w, h); if (tint) { q.globalCompositeOperation = 'source-in'; q.fillStyle = tint; q.fillRect(0, 0, w, h) } t.globalAlpha = a; t.drawImage(o, x + l * k, y + u * k, w * k, h * k); t.globalAlpha = 1 };
  at('j0', 196, 236, .25, '#ff6ea8'); at('j1', 212, 204, .45, '#ff6ea8'); at('j1', 228, 176, .65, '#ff6ea8'); at('j2', 250, 150, 1);
  t.fillStyle = '#ff2f5e'; for (const x of [330, 420, 510]) { t.save(); t.translate(x, 200); t.beginPath(); for (let i = 0; i < 8; i++) { const a = i * PI / 4, r = i % 2 ? 7 : 20; t.lineTo(cos(a) * r, sin(a) * r) } t.closePath(); t.fill(); t.restore() } t.fillStyle = '#fff'; for (const x of [330, 420, 510]) { t.beginPath(); t.arc(x, 200, 5, 0, 7); t.fill() }
}
let tab = 'cards';
function setTab(t) { tab = t; $('grid').hidden = $('rtab').hidden = $('rates').hidden = $('thanks').hidden = t !== 'cards'; $('songs').hidden = t !== 'songs'; $('wins').hidden = t !== 'wins'; $('feats').hidden = t !== 'feats'; $('pals').hidden = t !== 'pals'; for (const k of ['cards', 'songs', 'wins', 'feats', 'pals']) { $('t' + k).classList.toggle('on', k === t); $('t' + k).setAttribute('aria-selected', k === t) } t === 'songs' ? tracks() : t === 'wins' ? trophies() : t === 'feats' ? feats() : t === 'pals' ? pals() : count(); paintSpare() }
// everybody who came along so far, with a note from me. The others stay a question mark
let palB = 0;
function pals() {
  const own = friends(), L = [...HELPERS].sort((a, b) => b.s - a.s), have = L.filter(h => own.includes(h.id)), no = L.filter(h => !own.includes(h.id)), st = n => '★'.repeat(n);
  $('acount').textContent = have.length === L.length ? 'Everybody. I need a bigger table.' : `${have.length} of ${L.length} friends`;
  $('pals').innerHTML = `<p class="key">My notes. They’re all true.</p><ul>${have.map(h => `<li class="${h.pet ? 'pet' : ''}" style="--pc:rgb(${h.c})"><span style="background-image:url(art/m/f_${h.id}.webp)">${h.id === AS.id ? '<em>With me</em>' : ''}</span><div><b>${h.n}</b><i aria-label="${h.s} stars">${st(h.s)}</i><p>${NOTES[h.id] || h.got}</p></div></li>`).join('')}</ul>` + (no.length ? `<h3>Not here yet</h3><ul class="no">${no.map(h => `<li><b>?</b><i aria-label="${h.s} stars">${st(h.s)}</i><small>${h.id === 'remi' ? 'Comes in a gift box' : LIMITED[h.id] ? 'Weekly boss' : 'In the machine'}</small></li>`).join('')}</ul>` : '');
}

// Achievements for the two hard levels. m: per stage 1 for Hard, 2 for Maniac (a win on Maniac counts for both), h: the same for a win with all five hearts
const CH1 = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9], CH2 = [11, 12, 13, 14, 15, 16, 17, 18, 19, 20], ALL20 = [...CH1, ...CH2], FEATS = [ // never change the order: the server knows them by number. [level bit, stages, how many (0: with five hearts), title, text]
  [1, ALL20, 1, 'I Meant To Do That', 'Beat a boss on Hard.'], [1, ALL20, 5, 'Bring a Helmet', 'Beat 5 bosses on Hard.'], [1, ALL20, 0, 'Not a Scratch', 'Beat a boss on Hard with 5 hearts left.'], [1, CH1, 10, 'Good Night, Everybody', 'All of Chapter 1 on Hard.'], [1, CH2, 10, 'Nothing Returned', 'All of Chapter 2 on Hard.'],
  [2, ALL20, 1, 'Are You Okay?', 'Beat a boss on Maniac.'], [2, ALL20, 5, 'Still Not Tired', 'Beat 5 bosses on Maniac.'], [2, ALL20, 0, 'That Was Luck', 'Beat a boss on Maniac with 5 hearts left.'], [2, CH1, 10, 'Queen of the Night', 'All of Chapter 1 on Maniac.'], [2, CH2, 10, 'Mine Now', 'All of Chapter 2 on Maniac.'], [2, ALL20, 20, 'Shall Perish? Shall Not.', 'All 20 bosses on Maniac.']
];
const fGet = () => { const f = store.get('feats', null) || {}; return { m: f.m || {}, h: f.h || 0 } }, fHas = (f, [bit, st, n]) => n ? st.filter(i => f.m[i] & bit).length : f.h & bit ? 1 : 0, fDone = f => FEATS.filter(x => fHas(f, x) >= (x[2] || 1)); let fNew = [];
function fWon() { // a boss is down on Hard or Maniac
  if (lvl < 2 || stage === WK) return; const f = fGet(), was = fDone(f).length && fDone(f), bits = lvl === 3 ? 3 : 1; f.m[stage] = (f.m[stage] || 0) | bits; if (P.hp > 4) f.h |= bits; store.set('feats', f); fClaim(1); fNew.push(...fDone(f).filter(x => !(was || []).includes(x)).map(x => x[3]));
}
// 100 tabs for each, once: whatever is done and not paid yet is sent. sure: also before the server has said what it paid
function fClaim(sure) { if (!sure && !wv) return; const f = fGet(), m = wv?.feats || 0, q = store.get('wq', []); FEATS.forEach((x, i) => { if (fHas(f, x) >= (x[2] || 1) && !(m & 1 << i) && !q.some(o => o.op === 'feat' && o.i === i)) walPut({ op: 'feat', i }) }) }
function fShow() { if (fNew.length && ['title', 'over', 'ladder', 'prize', 'choose'].includes(mode)) { note(`New achievement: ${fNew.length > 1 ? fNew.slice(0, -1).join(', ') + ' and ' : ''}${fNew.at(-1)}. +${fNew.length * TABS.feat} tabs`); fNew = [] } }
const fJoin = (x, y) => { x = obj(x); y = obj(y); const m = {}; for (const i of ALL20) { const v = (num(obj(x.m)[i], 3) | num(obj(y.m)[i], 3)); if (v) m[i] = v } const h = num(x.h, 3) | num(y.h, 3); return Object.keys(m).length || h ? { m, h } : null };
function feats() {
  const f = fGet(), box = $('feats'), D = fDone(f), h = ALL20.filter(i => f.m[i] & 1).length, k = ALL20.filter(i => f.m[i] & 2).length; $('acount').textContent = `${D.length} of ${FEATS.length} achievements. Hard ${h}/20, Maniac ${k}/20`;
  const tile = i => { const s = SG(i), m = f.m[i] || 0; return `<li class="${m ? '' : 'no'}" style="background-image:url(art/face_${s.boss}.webp)" aria-label="${BOSSES[s.boss].n}: Hard ${m & 1 ? 'beaten' : 'not yet'}, Maniac ${m & 2 ? 'beaten' : 'not yet'}"><b>${no2(i)}</b><i class="h ${m & 1 ? 'on' : ''}">★</i><i class="m ${m & 2 ? 'on' : ''}">★</i></li>` };
  box.innerHTML = `<p class="key"><i class="h on">★</i> beaten on Hard <i class="m on">★</i> beaten on Maniac</p><p class="key">Each achievement: <b>${TABS.feat} tabs</b>, once.</p><h3>Chapter 1</h3><ul>${CH1.map(tile).join('')}</ul><h3>Chapter 2</h3><ul>${CH2.map(tile).join('')}</ul>` + ['Hard', 'Maniac'].map((t, q) => `<h3>${t}</h3><ol>` + FEATS.filter(x => x[0] === q + 1).map(x => { const n = x[2] || 1, c = min(n, fHas(f, x)), ok = c >= n; return `<li class="${ok ? 'ok' : ''}"><i class="${q ? 'm' : 'h'} ${ok ? 'on' : ''}">★</i><span><b>${x[3]}</b><small>${x[4]}</small></span><em>${ok ? 'Done' : n > 1 ? `${c}/${n}` : ''}<small>+${TABS.feat}</small></em></li>` }).join('') + '</ol>').join('');
}
function count() { const own = mine(), k = CARDS.filter(c => !c.wk && own[c.id]).length; $('acount').textContent = k ? `${k} of ${CARDS.filter(x => !x.wk).length} cards found` : 'No cards yet. Win a stage and one is yours.' }
function tracks(msg) {
  const n = TRK.filter(x => hasSong(x.i)).length, box = $('songs'), at = [...box.children].indexOf(document.activeElement); $('acount').textContent = msg || (n ? `${n} of ${TRK.length} songs found` : 'No songs yet. Beat a boss and its song is yours.'); box.innerHTML = '';
  TRK.forEach(({ t, i, f, k, n: no }) => { const own = hasSong(i), on = own && Snd.want === f, b = document.createElement('button'); b.className = 'trk' + (own ? '' : ' no') + (on ? ' on' : ''); b.disabled = !own; b.innerHTML = '<i></i><span><b></b><small></small></span><em></em>';
    if (own) b.children[0].style.backgroundImage = `url(art/face_${k}.webp)`; else b.children[0].textContent = '?'; b.querySelector('b').textContent = own ? t : 'Not found yet'; b.querySelector('small').textContent = own ? `${BOSSES[k].n}, stage ${no}` : `Beat the stage ${no} boss`; b.setAttribute('aria-label', own ? `${on ? 'Stop' : 'Play'} ${t}` : `Song ${no}, not found yet`); b.children[2].className = own ? on ? 'stop' : 'play' : '';
    b.onclick = () => { Snd.init(); if (on) { Snd.get('title'); Snd.music('title') } else { if (Snd.muted) Snd.mute(false); Snd.music(f); Snd.ready(f) } tracks() }; box.append(b) }); if (at >= 0) box.children[at]?.focus({ preventScroll: true });
}

// ---------- ladder: a ranking for every stage ----------
// Always kept on this device. When ladder.js names a server, the world ranking is shown as well.
const WORLD = String(window.LADDER || '').replace(/\/+$/, ''), myLadder = s => { const l = store.get('ladder', {})[s]; return Array.isArray(l) ? l : [] };
let lad = { s: 0, mine: null, go: null, world: null, n: 0 };
const me = () => { let i = store.get('pid', ''); if (!i) { i = [...crypto.getRandomValues(new Uint8Array(16))].map(x => x.toString(16).padStart(2, '0')).join(''); store.set('pid', i) } return i };
const tidy = t => t.replace(/[\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, '').replace(/\s+/g, ' ').trim().slice(0, 12);
function keep(e) { const all = store.get('ladder', {}), l = myLadder(lad.s).filter(x => x.id !== e.id); l.push(e); l.sort((a, b) => b.s - a.s); all[lad.s] = l.slice(0, 10); store.set('ladder', all) }
function ladderWin(go) { const e = { id: Date.now(), n: store.get('name', '') || 'Shall', s: score - base, k: skin }; lad = { s: stage, mine: e, go, world: null, n: lad.n }; keep(e); queue(lad.s, e); send().catch(() => {}); openLadder() }
function ladder(s = min(store.get('last', 0), store.get('stage', 0))) { lad = { s, mine: null, go: null, world: null, n: lad.n }; openLadder() }
function openLadder() {
  mode = 'ladder'; const e = lad.mine; $('lform').hidden = !e; $('lnext').textContent = e ? 'Next' : 'Back'; $('lstages').hidden = !!e; show(); $('ladder').scrollTop = 0;
  if (e) { sayRun = { end: 'boss', boss: SG(lad.s).boss, place: SG(lad.s).en, score: e.s, level: 'Shall ' + M.n, hard: M.e, skin: e.k, bg: lad.s }; $('lscore').textContent = e.s.toLocaleString('en'); $('lbonus').textContent = bonus ? `Includes ${bonus.hearts.toLocaleString('en')} for hearts left and ${bonus.time.toLocaleString('en')} for speed` : ''; $('lname').value = store.get('name', '') }
  $('lstages').innerHTML = ''; if (!e) [...STAGES, ...STAGES2.filter(s => s.open)].forEach((s, j) => { const i = j > 9 ? j + 1 : j, b = document.createElement('button'); b.textContent = no2(i); b.className = i === lad.s ? 'on' : ''; b.setAttribute('aria-label', `Stage ${no2(i)}, ${s.en}`); b.setAttribute('aria-pressed', i === lad.s); b.onclick = () => { Snd.play('click', .4); ladder(i); $('lstages').children[j].focus({ preventScroll: true }) }; $('lstages').append(b) });
  $('lstage').textContent = `Stage ${no2(lad.s)}: ${SG(lad.s).en}`; rows(); world();
}
function rows() {
  const e = lad.mine, w = lad.world; let l = w ? w.filter(x => !x.me || !e || x.s >= e.s).map(x => x.me && e && x.s === e.s ? { ...e, me: 1 } : x) : myLadder(lad.s).slice(); // the world list holds one row per player, their best
  if (w && e && !l.some(x => x.me)) { l.push({ ...e, me: 1 }); l.sort((a, b) => b.s - a.s) }
  const at = e ? l.findIndex(x => w ? x.me : x.id === e.id) : -1, box = $('llist'); box.innerHTML = '';
  l.slice(0, 10).forEach((x, i) => row(x, i + 1, w ? x.me : e && x.id === e.id)); if (e && (at < 0 || at > 9)) row(e, '…', true);
  if (!l.length) { const p = document.createElement('li'); p.className = 'none'; p.textContent = 'Nobody has beaten this stage yet. Be the first.'; box.append(p) }
  $('lnote').textContent = w ? 'World ranking' : lad.off ? 'The world ranking is napping. These are the scores on this device.' : 'Best scores on this device';
}
function row(x, n, mine, box = $('llist')) { const li = document.createElement('li'), k = SKINS[x.k] || SKINS[0]; li.innerHTML = '<b></b><i></i><span></span><em></em>'; if (mine) li.className = 'me'; li.children[0].textContent = n; li.children[1].style.backgroundImage = `url(art/face_sh_${k.id}.webp)`; li.children[2].textContent = x.n; li.children[3].textContent = x.s.toLocaleString('en'); box.append(li) }
function rename() { const n = tidy($('lname').value); store.set('name', n); if (!lad.mine) return; lad.mine.n = n || 'Shall'; keep(lad.mine); queue(lad.s, lad.mine); rows() }
const call = (p, o) => fetch(WORLD + p, { ...o, signal: AbortSignal.timeout(6000) }).then(r => { if (!r.ok) throw r.status; return r.json() });
// a win is on its way to the world ranking at once, not only after Next: a page closed early must not lose it
const queue = (s, e) => { if (!WORLD) return; const q = store.get('unsent', {}); if (!(q[s]?.s > e.s)) { q[s] = { n: e.n, s: e.s, k: e.k }; store.set('unsent', q) } };
const sentOf = () => { const o = store.get('sent', null); return o && o.id === me() ? o.s : {} };
function resend() { // wins that are on this device but never reached the world ranking are sent now
  if (!WORLD) return; const done = sentOf(); for (let s = 0; s < 21; s++) { const t = s === WK ? null : myLadder(s)[0]; if (t && t.s > 0 && !(done[s] >= t.s)) queue(s, { n: t.n, s: floor(t.s), k: t.k }) } send().catch(() => {});
}
async function send() { // scores that could not be sent wait here for the next time
  const q = store.get('unsent', {}); for (const s in q) try { await call('/score', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ id: me(), stage: +s, name: q[s].n, skin: q[s].k, score: q[s].s }) }); { const d = sentOf(); d[s] = max(d[s] || 0, q[s].s); store.set('sent', { id: me(), s: d }) } const z = store.get('unsent', {}); if (z[s]?.s === q[s].s && z[s].n === q[s].n) { delete z[s]; store.set('unsent', z) } } catch (e) { if (e === 400) { const z = store.get('unsent', {}); delete z[s]; store.set('unsent', z) } }
}
async function world() {
  if (!WORLD) return; const n = ++lad.n, s = lad.s; lad.off = 0; try { if (!lad.mine) await send(); const r = await call(`/ladder?stage=${s}&id=${me()}`); if (lad.n !== n || mode !== 'ladder') return; lad.world = r.rows } catch { if (lad.n !== n) return; lad.off = 1 } rows();
}
function lnext() {
  const e = lad.mine, go = lad.go; lad.n++; if (!e) return title(); lad.mine = lad.go = null;
  queue(lad.s, e); send().catch(() => {}); go?.();
}
let zoomFrom = null, zoomT = 0, zoomC = null;
function zoom(c, won) { // an Ultra card is alive here; won: it spins in and opens with a flash
  zoomFrom = document.activeElement; zoomC = c; zoomT = won ? performance.now() + 1300 : 0; const z = $('zoom'); z.dataset.r = c.r; $('zimg').src = `art/cards/${c.id}.webp`; $('zimg').alt = c.n; $('zname').textContent = c.n; $('zline').textContent = c.line; $('zby').innerHTML = c.by ? `Image by <b>${c.by}</b>` : 'Images sponsored by <b>Spadaken</b>'; $('zrar').innerHTML = `<i>${'★'.repeat(STAR[c.r])}</i>${RN[c.r]}`; z.hidden = false; Snd.play('click', .5); $('zclose').focus({ preventScroll: true });
  ULTRA.close(); $('zimg').hidden = false; const live = () => { if ($('zoom').hidden || zoomC !== c) return; $('zimg').hidden = true; $('upic').setAttribute('aria-label', c.n + ', animated card'); ULTRA.open(c.id, won) };
  if (!calm && c.r === 'ultra' && ULTRA.has(c.id)) ULTRA.load(c.id).then(() => ULTRA.ready(c.id)).then(live).catch(() => {});
}
function unzoom() { if (performance.now() < zoomT) return; ULTRA.close(); zoomC = null; $('zoom').hidden = true; $('zimg').removeAttribute('src'); zoomFrom?.isConnected && zoomFrom.focus({ preventScroll: true }) }

// Missions: three a day and four a week, the same for everybody, and a little more for doing them all. The server pays each one once
const JOBS = [[ // of the day: easy, middle, hard. [what is counted, how many, the text]
  ['kill', 60, 'Send 60 monsters home.'], ['item', 10, 'Pick up 10 things. Finders keepers.'], ['skill', 12, 'Use my skills 12 times.'], ['near', 6, 'Let 6 shots miss me. Barely.'], ['play', 2, 'Go out 2 times. Winning is optional.']
], [
  ['help', 2, 'Call a friend 2 times. They have time.'], ['boss', 3, 'Annoy 3 bosses.'], ['kill', 120, 'Send 120 monsters home.'], ['skill', 30, 'Use my skills 30 times.'], ['near', 15, 'Let 15 shots miss me. Barely.']
], [
  ['win', 2, 'Beat 2 bosses.'], ['fight', 1, 'Beat a boss on Normal or harder.'], ['heart', 1, 'Beat a boss with 3 hearts left.'], ['outfit', 1, 0]
]], WORK = [ // of the week
  [['kill', 500, 'Send 500 monsters home.'], ['item', 80, 'Pick up 80 things. All mine.']],
  [['win', 8, 'Beat 8 bosses.'], ['fight', 6, 'Beat 6 bosses on Normal or harder.']],
  [['skill', 150, 'Use my skills 150 times.'], ['near', 80, 'Let 80 shots miss me. Barely.'], ['help', 10, 'Call a friend 10 times.']],
  [['days', 4, 'Do all three daily ones on 4 days.']]
];
const dNo = () => Math.floor(Date.now() / 864e5), wNo = () => Math.floor((dNo() + 3) / 7), dStr = n => new Date(n * 864e5).toISOString().slice(0, 10), dSkin = () => dNo() * 5 % SKINS.length; // a week starts on Monday
// the middle job never counts the same thing as the easy one
const dJobs = () => { const n = dNo(), a = JOBS[0][n % 5]; let b = n * 2 % 5; if (JOBS[1][b][0] === a[0]) b = (b + 1) % 5; const c = JOBS[2][n % 4]; return [a, JOBS[1][b], c[2] ? c : [c[0], 1, `Beat a boss as ${SKINS[dSkin()].n}.`]] };
const MIS = { d: { key: 'dq', op: 'quest', jobs: dJobs, id: () => dStr(dNo()), pay: () => TABS.quest, srv: () => wv?.day === dStr(dNo()) ? wv.quest || 0 : 0, q: null }, w: { key: 'dw', op: 'week', jobs: () => WORK.map(l => l[wNo() % l.length]), id: () => dStr(wNo() * 7 - 3), pay: () => TABS.week, srv: () => wv?.wk === dStr(wNo() * 7 - 3) ? wv.week || 0 : 0, q: null } };
let dqNew = [0, 0], dTab = 'd'; const mLoad = both => { for (const k in MIS) { const s = MIS[k], v = store.get(s.key, null); s.q = both && s.q ? mJoin(s.q, v) : v } }, mKeep = s => { if (s.q && JSON.stringify(s.q) !== JSON.stringify(store.get(s.key, null))) store.set(s.key, s.q) }; mLoad();
const mNow = s => { if (s.q?.d !== s.id()) s.q = { d: s.id(), c: {}, m: 0 }; return s.q }, mMask = s => mNow(s).m | s.srv();
function did(k) { for (const n in MIS) did1(MIS[n], k) } // something happened that a mission may count
function did1(s, k) {
  const q = mNow(s), L = s.jobs(), all = (1 << L.length) - 1; if (!L.some(j => j[0] === k)) return; q.c[k] = (q.c[k] || 0) + 1;
  L.forEach((j, i) => { if (j[0] === k && q.c[k] >= j[1] && !(mMask(s) & 1 << i)) mPay(s, i) }); if ((mMask(s) & all) === all && !(mMask(s) & all + 1)) { mPay(s, L.length); if (s === MIS.d) did('days') }
}
function mPay(s, i) { s.q.m |= 1 << i; dqNew[s === MIS.d ? 0 : 1] += s.pay()[i]; mKeep(s); walPut({ op: s.op, i, d: s.q.d }) }
const dLeft = () => { if (dTab === 'w') { const d = wNo() * 7 + 4 - dNo(); return d > 1 ? `New ones in ${d} days.` : 'New ones tomorrow.' } const h = Math.ceil((864e5 - Date.now() % 864e5) / 36e5); return h > 1 ? `New ones in ${h} hours.` : 'New ones within the hour.' };
function dShow() { // called with every change of screen: saves, and tells what was earned, but never during a stage
  for (const n in MIS) mKeep(MIS[n]); if (mode === 'play') $('tpity').hidden = true; const n = [0, 1, 2].filter(i => mMask(MIS.d) & 1 << i).length; $('dcount').textContent = n + '/3'; $('dopen').classList.toggle('full', n > 2); $('dopen').setAttribute('aria-label', `Missions, ${n} of 3 done today`);
  if ((dqNew[0] || dqNew[1]) && ['title', 'over', 'ladder', 'prize', 'choose'].includes(mode)) { if (dqNew[0]) note(`Daily mission: +${dqNew[0]} tabs`); if (dqNew[1]) note(`Weekly mission: +${dqNew[1]} tabs`); dqNew = [0, 0] }
  const s = MIS[dTab], L = s.jobs(), m = mMask(s), k = L.length, P = s.pay(), done = L.filter((j, i) => m >> i & 1).length; for (const b of $('dtabs').children) b.setAttribute('aria-pressed', b.dataset.t === dTab);
  $('dlist').innerHTML = L.map((j, i) => { const ok = m >> i & 1, c = ok ? j[1] : min(j[1], mNow(s).c[j[0]] || 0); return `<li class="${ok ? 'ok' : ''}"><b>${j[2]}</b><i><u style="width:${100 * c / j[1]}%"></u></i><span>${ok ? 'Done' : `${c}/${j[1]}`}</span><em>+${P[i]}</em></li>` }).join('') + `<li class="all ${m >> k & 1 ? 'ok' : ''}"><b>${k === 3 ? 'All three. Show-off.' : 'All four. Go outside.'}</b><span>${m >> k & 1 ? 'Done' : `${done}/${k}`}</span><em>+${P[k]}</em></li>`; $('dleft').textContent = dLeft();
}
const mJoin = (x, y) => { x = obj(x); y = obj(y); const ok = q => typeof q.d === 'string' && /^\d{4}-\d\d-\d\d$/.test(q.d); if (!ok(x) && !ok(y)) return null; if (!ok(x) || ok(y) && y.d > x.d) [x, y] = [y, x]; const c = {}, same = y.d === x.d; for (const k of ['kill', 'item', 'skill', 'near', 'play', 'help', 'boss', 'win', 'fight', 'heart', 'outfit', 'days']) { const n = max(num(obj(x.c)[k], 99999), same ? num(obj(y.c)[k], 99999) : 0); if (n) c[k] = n } return { d: x.d, c, m: num(x.m, 31) | (same ? num(y.m, 31) : 0) } }; // two devices: the better of both
const note = t => { const e = $('tpity'); e.textContent = e.hidden ? t : `${e.textContent}. ${t}`; e.hidden = false; clearTimeout(tapT2); tapT2 = setTimeout(() => { e.hidden = true }, 4500) };
function pause(on) { if (on && mode === 'play') { mode = 'pause'; Snd.duck(1); show(); $('resume').focus({ preventScroll: true }) } else if (!on && mode === 'pause') { mode = 'play'; Snd.duck(0); show() } }

// ---------- dialogue ----------
let tk = null;
function talk(lines, who, done) { tk = { lines, who, done, i: -1, n: 0 }; mode = 'talk'; clicks = 0; Snd.duck(1); show(); nextLine() }
function nextLine() {
  if (!tk) return; const full = tk.line?.[1] || ''; if (tk.i >= 0 && tk.n < full.length) { tk.n = full.length; $('say').textContent = full; return }
  if (++tk.i >= tk.lines.length) return endTalk(); const [w, s, f] = tk.line = tk.lines[tk.i]; tk.n = 0; const b = tk.who && BOSSES[tk.who], box = $('talk'); box.dataset.w = w; $('say').textContent = '';
  $('who').textContent = w === 's' ? SKINS[skin].n : w === 'b' ? b.n : ''; $('who').hidden = !w;
  const L = $('fl'), R = $('fr'); L.style.visibility = tk.i || w === 's' || tk.who ? '' : 'hidden'; if (tk.i === 0 && f == null && !skin) L.style.backgroundPosition = '12.5% 0'; if (skin === 0) { L.style.backgroundImage = 'url(art/faces.webp)'; L.style.backgroundSize = '900% 100%'; if (f != null) L.style.backgroundPosition = f / 8 * 100 + '% 0' } else { L.style.backgroundImage = `url(art/face_sh_${SKINS[skin].id}.webp)`; L.style.backgroundSize = 'cover'; L.style.backgroundPosition = '50% 20%' }
  R.style.visibility = b ? '' : 'hidden'; if (b) { const h = tk.who === 'aday' && w === 'b' && f != null; if (h || tk.who !== 'aday' || !tk.i || w === 'b') { R.style.backgroundImage = `url(art/face${h ? 's' : ''}_${tk.who}.webp)`; R.style.backgroundSize = h ? '700% 100%' : ''; R.style.backgroundPosition = h ? f / 6 * 100 + '% 0' : '' } } if (w) Snd.play('click', .2, w === 'b' ? .7 : 1.2);
}
function endTalk() { const d = tk?.done; tk = null; Snd.duck(0); d?.() }
function talkStep(dt) { if (tk && tk.line && tk.n < tk.line[1].length) { tk.n = min(tk.line[1].length, tk.n + dt * 52); $('say').textContent = tk.line[1].slice(0, floor(tk.n)) } }

function director(dt) {
  st += dt;
  if (tuto < 4) { if (tuto === 1 && (P.lane < 2 || st > 9)) { tuto = 2; beams = 0; hint() } else if (tuto === 2 && beams > 2) { tuto = 3; hint() } else if (tuto === 3 && (cds[0] > 0 || cds[1] > 0 || st > 24)) { tuto = 4; hint() } }
  if (phase === 'run' || phase === 'boss') if ((heliT -= dt) < 0) { heliT = (phase === 'boss' ? 12 + tier() * .3 : rnd(11, 15)) * M.heli; heliCall() }
  if (phase === 'run') {
    if (roll < 1) roll = min(1, roll + dt * .8);
    if (st > len()) { phase = 'warn'; endT = 1.7; fillFloors(); Snd.music(null) }
    else if ((next -= dt) < 0) { if (horde() && foes.length > 15) { next = .3; return } const pack = horde() && rnd() < M.many * (tier() > 8 ? .5 : 1), bag = (stage === WK ? WBAG : pack ? PBAG : BAG).filter(b => tier() >= b[2] && st >= b[3]), rush = horde() && st > len() * .55 && st < len() * .55 + 9; if (rush && !rushed) { rushed = 1; say(W * .62, max(46, lanes[0] - 34), 'Monster rush', '#ff8a5c', 20); Snd.play('warn', .4) } let r = rnd(bag.reduce((s, b) => s + b[1], 0)); const w = bag.find(b => (r -= b[1]) < 0) || bag[0]; (stage === WK ? WWAVE : pack ? PACKS : WAVES)[w[0]](); next = rate() * (horde() ? rush ? .62 : M.wave * climb(.82, 1.6) * (tier() > 8 ? 1.2 : 1) : 1) * (1.15 - .35 * st / len()) * rnd(.85, 1.2) + (['tank', 'armor', 'amps', 'drums', 'band'].includes(w[0]) ? .9 : 0) }
  } else if (phase === 'warn') {
    const far = segs.some(q => q.a - cam > 92); roll = far ? min(1.8, roll + dt * 2) : max(0, roll - dt / 1.2); if (!far) endT -= dt;
    if (endT < 0 && !foes.some(e => e.x > PX - 40)) { roll = 0; eb = []; const mini = stage === WK && !wk.mid, k = mini ? WEEK.mid : SG(stage).boss, fight = () => { mode = 'play'; phase = 'boss'; Snd.music(mini ? WEEK.midsong : SG(stage).bsong || 'boss' + (stage + 1)); heliT = 7; show(); card(BOSSES[k].t, BOSSES[k].n, `rgb(${BOSSES[k].c})`); Snd.play('warn', .5) };
      const hp = Math.round((mini ? WEEK.midhp : HP[stage]) * M.hp * soft(0)); boss = { k, boss: 1, lane: 1, x: W + 70, y: lanes[1], hp, mh: hp, w: 52, h: 92, pts: 5000 + tier() * 1500, t: 0, c: 1.4, f: 0, hit: 0, sh: 0 }; if (stage === WK) { boss.wk = 1; if (mini) { boss.mini = 1; boss.pts = 8000; boss.w = 66 } else boss.mvt = 0 } phase = 'enter'; endT = 1.2; boss.fight = fight; if (!items.length) drop(W + 30, lanes[1] - 24, 1, P.hp < 4 ? 'heart' : 'charge') }
    else if (endT < -5) for (const e of foes) e.gone = 1;
  } else if (phase === 'enter') { if (!foes.includes(boss)) foes.push(boss); boss.x += (homeX() - boss.x) * dt * 4; if ((endT -= dt) < 0) { const f = boss.fight; phase = 'boss'; if (!boss.mini) did('boss'); if (seenTalk[stage] || boss.mini) f(); else { seenTalk[stage] = 1; talk(BOSSES[boss.k].pre, boss.k, f) } } }
  else if (phase === 'clear' && (endT -= dt) < 0) { const k = SG(stage).boss, s = score, gun = P.gun; if (stage === WK) { wkKeep(true); return talk(BOSSES[k].post, k, () => prize(() => { const s = special(); s ? prize(weekly, s) : weekly() })) } if (stage > WK) return talk(BOSSES[k].post, k, () => prize(() => ladderWin(() => { if (STAGES2[stage - 10]?.open) begin(stage + 1).then(() => { score = base = s; P.gun = gun }); else if (stage === 20) talk(STORY.end2, null, () => { load('sit.webp').catch(() => {}); over(true) }); else { choose(); selStage = stage; paintChoose() } }))); talk(BOSSES[k].post, k, () => { store.set('stage', max(store.get('stage', 0), min(9, stage + 1))); prize(() => ladderWin(() => { if (stage < 9) { begin(stage + 1).then(() => { score = base = s; P.gun = gun }) } else talk(STORY.end, null, () => { load('sit.webp').catch(() => {}); over(true) }) })) }) }
}

let cutEnd = -9; // when the last skill picture ended: one that follows right after it is half as long
// ---------- the assist: a friend, called at most twice a stage ----------
// Rests 2 minutes after a call. Brings no points, and the last hit on a boss is always Shall's own.
const HELP = Object.fromEntries(window.HELPERS.map(h => [h.id, h])), REST = 120, CALLS = 2, AS = { id: store.get('assist', null), cd: 0, n: 0, run: null, fate: 0, luck: 2, ice: 600, halt: 9 }; let asNo = 0;
const APIC = { gold: ['x_a_cross'], evilos: ['x_a_wolf'], kaleb: ['y_abolt', 'x_a_bolt'], dra: ['x_a_dragon', 'x_u_dra', 'y_frost'], math: ['x_a_song', 'x_a_note'], aur: ['x_a_dial', 'x_a_eye'], main: ['x_a_serp'], prin: ['x_f_fly', 'x_u_prin'], nyx: [], dok: ['x_e_raven', 'x_u_dok'], aday: ['x_u_aday', 'x_a_note'], remi: ['x_a_scoot', 'x_a_box'] };
const serpX = t => -40 + (t - .4) / 1.1 * (W + 260);
// who the player has. Everybody starts with one small monster, picked at random
for (const k of ['spada', 'rael', 'aden', 'moka', 'storm', 'james', 'aria', 'ingil', 'genie', 'yuna']) APIC[k] = ['x_fr_' + k]; APIC.yuna.push('x_fr_curs'); const bisX = t => -60 + ease(clamp((t - .2) / 1.35, 0, 1)) * (W + min(W * .8, H * 1.12) + 160);
let starA = [], starN = 0; const inkX = t => -80 + ease(clamp((t - .4) / 1.25, 0, 1)) * (W + min(W * .98, H * 1.5) * .5 + 160), later0 = (d, f) => setTimeout(f, d * 1000); // Aden's arrows on their way, Genie's dragon
const PETS = window.HELPERS.filter(h => h.pet).map(h => h.id), START = PETS.slice(0, 3); for (const p of PETS) APIC[p] = [];
const friends = () => { let f = store.get('friends', []); if (!f.length) store.set('friends', f = [pick(START)]); return f.filter(i => HELP[i]) }; if (!friends().includes(AS.id)) store.set('assist', AS.id = friends()[0]);
const asY = () => P.y < H * .4 ? P.y + 26 : P.y - 80; // on the top level the words go below her, clear of the boss bar
const asFace = h => `art/${h.pet ? 'mp_' + h.pet : 'face_' + h.who}.webp`;
const asPics = () => AS.id && !HELP[AS.id].pet ? [`face_${HELP[AS.id].who}.webp`, `face_sh_${SKINS[skin].id}.webp`, ...(APIC[AS.id] || []).map(n => n + '.webp')] : [];
const HITS = { omen: 1, line: 1, aim: 1, rune: 1, hammer: 1 }, burns = o => o.t >= 0 && (o.kind === 'laser' || o.kind === 'blow' || o.kind === 'cloud' || o.kind === 'zone' || o.kind === 'zwarn' && o.d - o.t < .4) && o.d - o.t > .04, shut = t => HITS[t.kind] && phase === 'boss' && [0, 1, 2].every(l => l === t.y || tel.some(o => o !== t && !o.x && o.y === l && burns(o)));
function assist() {
  if (tuto > 8) $('hint').textContent = '';
  if (mode !== 'play' || P.dead || cut || phase === 'clear' || !APIC[AS.id] || AS.cd > 0 || AS.n >= CALLS || AS.run) return false;
  const h = HELP[AS.id]; did('help'); AS.n++; AS.cd = REST; Snd.play('power', .7); if (h.pet) { B[h.pet] = 5; burst(PX, P.y - 25, 20, h.c, 170); say(PX + 84, asY(), { pump: 'ATTACK +30%', ghost: 'SLOW SHOTS', book: 'FAST SKILLS', bat: 'STICKY WINGS', wolf: 'ZOOMIES', skel: 'RIGHT THROUGH' }[h.pet], `rgb(${h.c})`, 18); return true } ghosts = [];
  cut = { as: h, who: h.who, t: 0, d: 1.5, en: h.sk, jp: h.jp, go: () => { AS.run = { id: h.id, t: 0, hit: new Set, n: 0, s: rnd(99) }; kick(8) } }; return true;
}
// damage from a friend: no points, and a boss always keeps his last bit of health for Shall
function asHurt(e, d) { if (e.boss) d *= M.help || 1; const k = (B.curse > 0 ? CURSE : 1) * (B.slow > 0 ? ACAD.slow : 1) * (B.fury > 0 ? 2 : 1) * (B.bonk > 0 ? 2 : 1) * (B.pump > 0 ? 1.3 : 1); if (e.boss) d = min(d, (e.hp - 1) / k); if (d <= 0) return; asNo = 1; hurtFoe(e, d); asNo = 0 }
const asWipe = f => { eb = eb.filter(b => { if (!f(b)) return true; burst(b.x, b.y, 4, b.c || '255,255,255'); return false }) };
function asStep(dt) {
  if (AS.cd > 0 && (AS.cd -= dt) <= 0) { AS.cd = 0; if (AS.n < CALLS) { Snd.play('power', .4, 1.4); say(W * .5, H * .3, 'HELP IS READY', '#ffe28a', 20) } }
  if (B.book > 0) for (const i of [0, 1]) if (ch[i] < 1) cds[i] -= dt * 2;
  if (B.star > 0 && (starN -= dt) <= 0) { starN = .27; const f = foesNow(), e = f.length ? f[starA.length % f.length] : null; if (e) { starA.push({ e, x: PX + 14, y: P.y - 30, X: e.x, Y: mid(e), t: 0, d: .42, h: rnd(-60, 90) }); Snd.play('shoot', .12, 1.7) } }
  if (starA.length) { for (const a of starA) { a.t += dt; if (!a.e.gone) { a.X = a.e.x; a.Y = mid(a.e) } if (a.t >= a.d && !a.x_) { a.x_ = 1; burst(a.X, a.Y, 7, '190,150,255', 150); if (!a.e.gone && !a.e.dying) asHurt(a.e, a.e.boss ? 8 : 12) } } starA = starA.filter(a => !a.x_) }
  if (B.wall > 0) asWipe(b => !(b.dx > 0) && b.x > PX + 30 && b.x < PX + 108);
  if (B.show > 0) for (const e of foes) if (!e.dying) { e.c = max(e.c || 0, .35); if (e.boss) { e.pk = max(e.pk || 0, .35) } }
  const r = AS.run; if (!r) return; if (boss && !boss.dying && !M.help) boss.c = max(boss.c || 0, .35); // on the two hard levels nobody waits for my friends
  const a = r.t; r.t += dt; const t = r.t, at = x => a < x && t >= x;
  if (r.id === 'gold') { if (at(.42)) { B.bonk = M.help ? 7 : 10; kick(9); flash = calm ? 0 : .35; Snd.play('bigboom', .5, 1.3); burst(PX, P.y - 25, 26, GOA, 210); say(PX + 84, asY(), 'DOUBLE ATTACK', '#ffd34d', 18) } if (t > 1.2) AS.run = null }
  if (r.id === 'evilos') { for (const l of three) { const x = wolfX(t, l); if (x > -60 && x < W + 90) { if (Math.random() < .8) parts.push({ x: x - 40, y: lanes[l] - rnd(4, 40), vx: -rnd(60, 220), vy: -rnd(10, 90), t: 0, d: rnd(.3, .6), c: pick([OR, YE, RED]), z: rnd(3, 7), g: -60, fire: 1 }); for (const e of foesNow()) if (!r.hit.has(l + '-' + (e.uid ??= Math.random())) && abs(e.x - x) < e.w / 2 + 40 && (e.boss || abs(mid(e) - lanes[l] + 28) < e.h / 2 + 26)) { r.hit.add(l + '-' + e.uid); asHurt(e, e.boss ? 45 : 60); burst(e.x, lanes[l] - 28, 12, OR, 200); kick(6); Snd.play('boom', .4, .8) } asWipe(b => abs(b.x - x) < 44 && abs(b.y - lanes[l] + 27) < 34) } } if (at(.02)) Snd.play('beam', .6, .7); if (t > 1.55) { if (r.two) AS.run = null; else { r.two = 1; r.t = 0; r.hit.clear() } } }
  if (r.id === 'kaleb') { for (let i = 0; i < 9; i++) if (at(.25 + i * .16)) { const f = foesNow(), e = boss && !boss.dying && i % 2 === 0 ? boss : f.length ? pick(f) : null, x = i % 3 === 1 ? PX + 90 + (W - PX - 130) * hs(i, r.s) : e ? e.x + rnd(-26, 26) : rnd(PX + 90, W - 30), l = e && !e.fly ? e.lane : i % 3; show1('abolt', { x, y: lanes[e?.boss ? 2 : l] + 2, j: i }, .42); kick(8); flash = calm ? 0 : .16; Snd.play('boom', .5, rnd(1.2, 1.7)); for (const q of f) if (q.boss ? i % 3 !== 1 || q === e : abs(q.x - x) < 70) asHurt(q, q.boss ? 18 : 22); asWipe(b => abs(b.x - x) < 64) }
    if (at(1.75)) { show1('abolt', { x: W * .62, y: lanes[2] + 6, j: 9, big: 1 }, .6); kick(14); flash = calm ? 0 : .5; Snd.play('bigboom', .8, .9); for (const q of foesNow()) asHurt(q, q.boss ? 22 : 42); asWipe(() => true) } if (t > 2.4) AS.run = null }
  if (r.id === 'math') { for (let i = 0; i < 4; i++) if (at(.12 + i * .2)) Snd.play('click', .5, [1, 1.26, 1.5, 2][i]); if (at(.95)) { ch[0] = ch[1] = 3; cds[0] = cds[1] = 0; B.book = M.help ? 3 : 5; kick(9); flash = calm ? 0 : .3; Snd.play('power', .8, 1.2); burst(PX, P.y - 25, 30, '110,255,190', 230); say(PX + 84, asY(), 'ALL SKILLS FULL', '#8dffc9', 18) } if (t > 1.6) AS.run = null }
  if (r.id === 'aur') { if (at(.1)) Snd.play('slow', .7, 1.3); if (at(1.05)) { AS.fate = M.help ? 1 : AS.luck; kick(6); Snd.play('power', .7, .8); burst(PX, P.y - 25, 24, GOA, 200); say(PX + 84, asY(), M.help ? 'NEXT HIT MISSES' : 'NEXT 2 HITS MISS', '#a8ffcf', 18) } if (t > 1.7) AS.run = null }
  // Maineiac: the silver serpent goes through all three levels and bites everything twice
  if (r.id === 'main') { const x = serpX(t); if (at(.05)) Snd.play('slow', .6, 1.2); if (at(.42)) { Snd.play('beam', .8, .6); kick(8) } if (t > .4 && t < 1.7) { kick(2); for (const e of foesNow()) if (!r.hit.has(e.uid ??= Math.random()) && x + 60 > e.x) { r.hit.add(e.uid); asHurt(e, e.boss ? 90 : 60); burst(e.x, mid(e), 18, '200,150,255', 230); kick(8); Snd.play('boom', .5, .8) } asWipe(b => b.x < x + 70) } if (at(1.95)) { kick(13); flash = calm ? 0 : .4; Snd.play('bigboom', .8, .9); for (const e of foesNow()) { asHurt(e, e.boss ? 100 : 80); burst(e.x, mid(e), 22, '225,190,255', 260) } asWipe(() => true); show1('bite', { x: boss && !boss.dying ? boss.x : W * .7, y: boss && !boss.dying ? boss.y - 44 : lanes[1] - 28 }, .5) } if (t > 2.6) AS.run = null }
  // Nyxia: for three seconds every shot on the screen becomes a butterfly
  if (r.id === 'prin') { r.fl ||= []; if (at(.05)) { Snd.play('power', .7, 1.5); Snd.play('slow', .4, 1.7) } if (t > .25 && t < (M.help ? 2 : 3.2)) eb = eb.filter(b => { if (r.fl.length < 90) r.fl.push({ x: b.x, y: b.y, t, s: rnd(9) }); return false }); if (t > 4.2) AS.run = null }
  // Nyxia Mel Beaumont: one lasso, every monster hangs still
  if (r.id === 'nyx') { if (at(.1)) Snd.play('eshoot', .7, .6); if (at(.45)) { B.rope = M.help ? 3 : 5; kick(7); Snd.play('boom', .5, 1.5); for (const e of foesNow()) burst(e.x, mid(e), 10, '255,214,120', 150); say(W * .55, H * .3, 'STAY.', '#ffd98a', 26) } if (t > 1.1) AS.run = null }
  // Doktor Plaque: a storm of ravens, then the bandage
  if (r.id === 'dok') { if (at(.05)) Snd.play('eshoot', .8, .5); for (const x of [.55, .85, 1.15, 1.45]) if (at(x)) { kick(5); Snd.play('boom', .4, 1.4); for (const e of foesNow()) { asHurt(e, e.boss ? 60 : 50); burst(e.x, mid(e), 9, '255,70,90', 190) } } if (t > .3 && t < 1.8) asWipe(b => b.x < -60 + (t - .1) * 700); if (at(1.75)) { const n = min(5 - P.hp, M.help ? 2 : 3); P.hp += n; Snd.play('heart', .7); burst(PX, P.y - 25, 24, '255,90,120', 170); say(PX + 70, P.y - 78, n ? '+' + n + (n > 1 ? ' HEARTS' : ' HEART') : 'HEALTHY', '#ff8fa8', 18) } if (t > 2.4) AS.run = null }
  // AdayASMR: four beats of the whole orchestra, then double damage
  if (r.id === 'aday') { for (let i = 0; i < 4; i++) if (at(.35 + i * .42)) { kick(6 + i * 2); flash = calm ? 0 : .1 + .05 * i; Snd.play('boom', .5, .8 + i * .12); Snd.play('power', .4, [1, 1.26, 1.5, 2][i]); for (const e of foesNow()) { asHurt(e, e.boss ? 60 : 45); burst(e.x, mid(e), 10, GOA, 210) } asWipe(() => true) } if (at(2.05)) { B.fury = max(B.fury, M.help ? 5 : 10); kick(12); flash = calm ? 0 : .45; Snd.play('bigboom', .8, 1); say(PX + 84, asY(), 'DOUBLE DAMAGE', '#ffd34d', 18) } if (t > 2.7) AS.run = null }
  // Spada: every shot stops in the air, then flies back to where it came from
  if (r.id === 'spada') { r.sh ||= []; if (at(.05)) Snd.play('slow', .8, .7); if (t < .75) { for (const b of eb) if (r.sh.length < 26) r.sh.push({ x: b.x, y: b.y, s: rnd(9) }); eb = [] } if (at(.8)) Snd.play('beam', .7, 1.4); if (t > .8) asWipe(() => true); for (let i = 0; i < 3; i++) if (at(1 + i * .16)) { const f = foesNow(); kick(5); Snd.play('boom', .5, 1.2 + i * .2); for (const e of f) { asHurt(e, e.boss ? 30 + min(18, r.sh.length) * 2.5 : 40); burst(e.x, mid(e), 12, '90,235,225', 200) } } if (t > 1.9) AS.run = null }
  // Dominus Rael: one cut, all three levels
  if (r.id === 'rael') { if (at(.05)) Snd.play('slow', .6, .6); if (at(.8)) { kick(13); flash = calm ? 0 : .5; Snd.play('beam', .8, 1.5); Snd.play('bigboom', .7, 1.1); for (const e of foesNow()) { asHurt(e, e.boss ? 110 : 99); burst(e.x, mid(e), 20, '255,96,70', 260) } asWipe(() => true) } if (t > 1.6) AS.run = null }
  // Aden Lonestar: his arrows stay for a while and find everybody by themselves
  if (r.id === 'aden') { if (at(.05)) Snd.play('eshoot', .7, 1.5); if (at(.6)) { B.star = 8; Snd.play('power', .7, 1.4); kick(6); say(PX + 84, asY(), 'NEVER MISSES', '#d9c4ff', 18) } if (t > 1.3) AS.run = null }
  // Moka Busujima: cannons, confetti, and nobody remembers to shoot
  if (r.id === 'moka') { if (at(.05)) for (let i = 0; i < 6; i++) later0(i * .07, () => Snd.play('click', .5, 1 + i * .06)); if (at(.3)) { B.show = M.help ? 2.4 : 5; say(W * .55, H * .24, 'SHOWTIME!', '#ffd34d', 26) } for (let i = 0; i < 3; i++) if (at(.55 + i * .5)) { kick(9 + i * 2); flash = calm ? 0 : .2; Snd.play('bigboom', .7, 1.25 - i * .12); for (const l of three) boom(W * (.5 + .16 * i) + rnd(-20, 40), lanes[l] - 26, 1.1, i % 2 ? 'pop' : 'boom'); for (const e of foesNow()) { asHurt(e, e.boss ? 105 : 70); burst(e.x, mid(e), 14, pick(['255,110,170', '255,214,90', '140,230,255']), 230) } asWipe(() => true) } if (t > 2.3) AS.run = null }
  // StormJ: Sheila waves. With all of her
  if (r.id === 'storm') { if (at(.05)) Snd.play('slow', .7, .5); for (let i = 0; i < 3; i++) if (at(.6 + i * .5)) { const l = 2 - i; kick(10); Snd.play('bigboom', .7, .8 + i * .12); for (const e of foesNow()) if (e.boss || !e.fly && e.lane === l || e.fly && abs(mid(e) - lanes[l] + 28) < 46) { asHurt(e, e.boss ? 50 : 99); burst(e.x, mid(e), 16, '150,240,110', 230) } asWipe(b => abs(b.y - lanes[l] + 27) < 44) } if (t > 2.3) AS.run = null }
  // James: the floor shakes. Three times
  if (r.id === 'james') { if (at(.05)) Snd.play('slow', .5, .5); for (let i = 0; i < 3; i++) if (at(.55 + i * .52)) { kick(14 + i * 2); flash = calm ? 0 : .22; Snd.play('bigboom', .9, .7 + i * .08); B.show = max(B.show || 0, M.help ? 1.2 : 2.6); for (const e of foesNow()) { asHurt(e, e.boss ? 145 : e.fly ? 60 : 99); burst(e.x, e.fly ? mid(e) : e.y, 16, '255,190,90', 230) } asWipe(() => true); for (const l of three) dust(PX + 60 + i * 130, lanes[l], 5) } if (t > 2.4) AS.run = null }
  // Aria: Biscuit is as big as the house tonight. He bites everybody and brings what lies around
  if (r.id === 'aria') { const x = bisX(t); if (at(.05)) Snd.play('eshoot', .5, 1.2); if (at(.3)) { B.bat = max(B.bat || 0, 4); drop(W * .7, lanes[0] - 28, 0); drop(W * .8, lanes[2] - 28, 2) } if (t > .25 && t < 1.5) { kick(3); for (const e of foesNow()) if (!r.hit.has(e.uid ??= Math.random()) && x > e.x) { r.hit.add(e.uid); asHurt(e, e.boss ? 290 : 99); burst(e.x, mid(e), 24, '200,215,255', 250); kick(11); Snd.play('bigboom', .7, 1.1) } asWipe(b => b.x < x + 60) } if (at(1.55)) { const n = min(M.help ? 1 : 2, max(0, 5 - P.hp)); P.hp += n; Snd.play(n ? 'heart' : 'power', .7, 1.1); burst(PX, P.y - 28, 22, '190,200,255', 180); say(PX + 84, asY(), n ? n > 1 ? '+2 HEARTS' : '+1 HEART' : 'GOOD DOG', '#cfd8ff', 18) } if (t > 2) AS.run = null }
  // Ingil: a hedge. Nothing gets through
  if (r.id === 'ingil') { if (at(.05)) Snd.play('slow', .5, .8); if (at(.4)) { B.wall = M.help ? 3.6 : 5.5; kick(8); Snd.play('boom', .6, .8); say(PX + 84, asY(), '...', '#ff9db4', 24) } if (t > .9) AS.run = null }
  // Genie: she reads the first page out loud
  if (r.id === 'genie') { const x = inkX(t); if (at(.05)) Snd.play('slow', .6, 1.1); if (at(.45)) { Snd.play('beam', .8, .7); kick(8) } if (t > .4 && t < 1.7) { kick(2); for (const e of foesNow()) if (!r.hit.has(e.uid ??= Math.random()) && x > e.x) { r.hit.add(e.uid); asHurt(e, e.boss ? 290 : 99); burst(e.x, mid(e), 22, GOA, 240); kick(9); Snd.play('bigboom', .6, 1) } asWipe(b => b.x < x + 40) } if (at(1.8)) { B.ink = M.help ? 4.5 : 8; for (const i of [0, 1]) if (ch[i] < 1) { ch[i] = 1; cds[i] = 0 } flash = calm ? 0 : .3; Snd.play('power', .8, 1.3); burst(PX, P.y - 25, 28, GOA, 220); say(PX + 84, asY(), 'SKILLS ARE FREE', '#ffd98a', 18) } if (t > 2.3) AS.run = null }
  // Han Yuna: she opens the game in her editor, marks everybody and presses delete. Then she switches me to god mode
  if (r.id === 'yuna') { for (let i = 0; i < 7; i++) if (at(.06 + i * .07)) Snd.play('click', .5, 1 + hs(i) * .6); if (at(.8)) { kick(14); flash = calm ? 0 : .4; Snd.play('click', .9, .7); Snd.play('bigboom', .8, 1.1); say(W * .62, H * .3, 'DELETE', '#8ff4ff', 28); for (const e of foesNow()) { asHurt(e, e.boss ? 330 : 99); burst(e.x, mid(e), 24, pick(['255,120,240', '120,240,255']), 260) } asWipe(() => true) } if (at(1.25)) { B.nine = M.help ? 6 : 10; Snd.play('power', .8, 1.5); burst(PX, P.y - 25, 26, '120,240,255', 210); say(PX + 84, asY(), 'GOD MODE', '#8ff4ff', 18) } if (t > 2) AS.run = null }
  // Remi Hayate: a parcel with one heart and one bubble. On the two hard levels only the bubble
  if (r.id === 'remi') { if (at(.05)) Snd.play('eshoot', .6, 1.5); if (at(.75)) Snd.play('click', .7, .8); if (at(1.2)) { const heart = P.hp < 5 && !M.help, bub = !P.shield; if (heart) P.hp++; if (bub) P.shield = 1; kick(5); Snd.play(heart ? 'heart' : 'power', .7, 1.1); burst(PX, P.y - 30, 26, '255,190,90', 190); if (heart) burst(PX, P.y - 30, 14, '255,90,120', 150); say(PX + 84, asY(), heart && bub ? '+1 HEART, +1 BUBBLE' : heart ? '+1 HEART' : bub ? '+1 BUBBLE' : 'SIGN HERE', '#ffd28a', 18) } if (t > 2.1) AS.run = null }
  if (r.id === 'dra') { if (at(.02)) { B.halt = M.help ? AS.halt * .33 : AS.halt; Snd.play('slow', .8, .6) } if (at(.95)) { Snd.play('beam', .8, .8) } if (t > .95 && t < 2.5) { kick(3); if (Math.random() < .7) parts.push({ x: rnd(W * .4, W), y: rnd(lanes[0] - 60, lanes[2]), vx: rnd(60, 260), vy: rnd(-40, 40), t: 0, d: .5, c: pick(['190,250,255', '255,255,255', '150,255,215']), z: rnd(1.5, 3.4) }) }
    if (at(3.05)) { kick(16); flash = calm ? 0 : .7; Snd.play('bigboom', .9, .8); for (const q of foesNow()) { burst(q.x, mid(q), 24, '170,245,255', 260); asHurt(q, q.boss ? AS.ice : 99) } asWipe(() => true); tel = tel.filter(z => z.kind === 'none') } if (t > 3.7) AS.run = null }
}
const GOA = '255,206,96', wolfX = (t, l) => -90 + (t - [.18, 0, .36][l]) / .95 * (W + 200);
// Aurelia: a hit that should have landed does not
function fated() { AS.fate--; P.inv = .9; show1('fate', { x: PX, y: P.y - 26, n: AS.fate }, .7); say(PX + 40, P.y - 80, AS.fate ? 'Told you.' : 'Told you. Last one.', '#a8ffcf', 16); Snd.play('slow', .5, 1.8); return true }
function asBack() { // behind the fighters
  const dim = (c, a) => { g.fillStyle = `rgba(${c},${a})`; g.fillRect(-9, -9, W + 18, H + 18) };
  if (B.halt > 0 && (!AS.run || AS.run.t > 3.2)) { const a = min(1, B.halt * 3) * (AS.run ? clamp((AS.run.t - 3.2) / .5, 0, 1) : 1); dim('8,30,52', .5 * a); pic('clock', W * .5, H * .46, H * .95, { a: .2 * a }) }
  const r = AS.run; if (!r) return; const t = r.t;
  if (r.id === 'math') { const o = min(1, t * 5) * (1 - clamp((t - 1.15) / .45, 0, 1)), k = ease(t / .95); dim('3,24,18', .62 * o); sunray(PX + 4, P.y - 26, 18, W, 12, `rgba(110,255,190,${.16 * o * k})`, -T * .4); pic('a_song', W * (.72 - .22 * k), H * .5, max(W, H * 1.5) * 1.15, { a: .9 * o, rot: -.05 + .04 * sin(T * 1.4), sx: 1 + .05 * sin(T * 3) }) }
  if (r.id === 'aur') { const o = min(1, t * 4) * (1 - clamp((t - 1.3) / .4, 0, 1)), k = ease(t / .9), z = min(W, H) * .92; dim('8,16,14', .7 * o); glow('90,255,170', W * .5, H * .46, z * .7, .45 * o); pic('a_dial', W * .5, H * .46, z * (1.35 - .35 * k), { a: .5 * o, rot: -2.4 * (1 - k) }); const w = min(W * .86, H * .98), u = pop(clamp((t - .22) / .3, 0, 1)); if (u > 0) pic('a_eye', W * .5, H * .46, w, { a: o * min(1, u), sy: max(.02, u) * (t > .98 && t < 1.08 ? .15 : 1) }) }
  if (r.id === 'gold') { const k = clamp(t / .4, 0, 1), o = 1 - clamp((t - .8) / .4, 0, 1); dim('30,14,4', .55 * o); sunray(PX + 6, P.y - 30, 20, W, 14, `rgba(255,206,96,${.22 * o * k})`, T * .3) }
  if (r.id === 'evilos') { const o = min(1, t * 5) * (1 - clamp((t - 1.35) / .35, 0, 1)); dim('28,6,4', .5 * o); for (const l of three) { const x = min(W + 10, wolfX(t, l)); if (x > 0) { const G = g.createLinearGradient(0, 0, max(1, x), 0); G.addColorStop(0, 'rgba(255,90,20,0)'); G.addColorStop(1, `rgba(255,140,40,${.24 * o})`); g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = G; g.fillRect(-9, lanes[l] - 40, x, 42); g.restore() } } }
  if (r.id === 'kaleb') { const o = min(1, t * 4) * (1 - clamp((t - 1.95) / .45, 0, 1)); dim('4,8,34', .66 * o); if (!calm) for (let i = 0; i < 3; i++) { const v = floor(T * 9) + i * 7; if (hs(v, 2) > .45) bolt(W * hs(v, 3), -10, W * hs(v, 4), H * (.35 + .4 * hs(v, 5)), 46, `rgba(120,170,255,${.45 * o})`, 1.6) } }
  if (r.id === 'main') { const o = min(1, t * 4) * (1 - clamp((t - 2.1) / .5, 0, 1)); dim('22,8,44', .66 * o); for (let i = 0; i < (calm ? 8 : 26); i++) { const u = (T * (.5 + .4 * hs(i)) + hs(i, 1)) % 1, X = -30 + u * (W + 60), Y = lanes[0] - 70 + hs(i, 2) * (lanes[2] - lanes[0] + 70) + 12 * sin(T * 4 + i); g.save(); g.translate(X, Y); g.rotate(T * (2 + hs(i, 3) * 3) + i); g.scale(1, .35 + .65 * abs(cos(T * 5 + i))); g.globalAlpha = .9 * o; g.fillStyle = INK; g.fillRect(-7, -9, 14, 18); g.fillStyle = '#f3ecff'; g.fillRect(-5.5, -7.5, 11, 15); g.fillStyle = '#a58ac8'; for (let j = 0; j < 4; j++) g.fillRect(-3.5, -5 + j * 3, j === 3 ? 4 : 7, 1); g.restore() } }
  if (r.id === 'prin') { const o = min(1, t * 5) * (1 - clamp((t - 3.4) / .7, 0, 1)); dim('38,8,44', .5 * o); sigil(W * .5, H * .46, H * .42 * ease(t * 2.4), '120,255,214', .55 * o, 1, .5); pic('u_prin', W * .5, H * .46, H * .5 * pop(clamp(t * 3, 0, 1)), { a: .34 * o }); for (let i = 0; i < 26; i++) { const u = (T * .2 * (1 + hs(i)) + hs(i, 1)) % 1; g.globalAlpha = o; petal((hs(i, 2) * W * 1.3 - u * 140 + W) % W, u * H, 3 + 4 * hs(i, 3), T * 3 + i, i % 3 ? '#e8588f' : '#ffc9de'); g.globalAlpha = 1 } }
  if (r.id === 'nyx') { const o = min(1, t * 6) * (1 - clamp((t - .7) / .4, 0, 1)); dim('44,22,6', .5 * o); }
  if (r.id === 'dok') { const o = min(1, t * 5) * (1 - clamp((t - 1.8) / .5, 0, 1)); dim('34,4,10', .66 * o); glow('255,40,60', W * .3, H * .44, H * .55, .5 * o); pic('u_dok', W * .28 - 40 * (1 - ease(t * 2)), H * .5, H * .92, { a: .8 * o, fx: 1 }) }
  if (r.id === 'aday') { const o = min(1, t * 5) * (1 - clamp((t - 2.2) / .5, 0, 1)), k = floor(clamp((t - .35) / .42, 0, 3.9)), bt = clamp((t - .35 - k * .42) / .42, 0, 1); dim('26,16,4', .66 * o); sunray(W * .5, H * .46, 30, W, 18, `rgba(255,206,96,${.15 * o})`, T * .3); glow(GOA, W * .5, H * .46, H * .6, .4 * o); pic('u_aday', W * .5, H * .46, H * .36 * (1 + .14 * (1 - bt)), { a: .85 * o, rot: .06 * sin(T * 3) }); for (const l of three) staff(-10, W + 10, lanes[l] - 28, 5.6, '255,226,140', .85 * o, 7, 6) }
  if (r.id === 'remi') { const o = min(1, t * 5) * (1 - clamp((t - 1.7) / .35, 0, 1)); dim('40,22,6', .34 * o); glow('255,190,90', W * .4, H * .4, H * .6, .28 * o) }
  if (r.id === 'spada') { const o = min(1, t * 5) * (1 - clamp((t - 1.5) / .4, 0, 1)); dim('4,28,34', .66 * o); glow('90,235,225', W * .5, H * .46, H * .6, .4 * o); pic('fr_spada', W * .5, H * .47, H * .86 * pop(clamp(t * 3.4, 0, 1)), { a: .8 * o, rot: (t > .8 ? -(t - .8) * 5 : .05 * sin(T * 3)) }) }
  if (r.id === 'rael') { const o = min(1, t * 5) * (1 - clamp((t - 1.15) / .45, 0, 1)), z = H * .3; dim('30,2,6', .74 * o); glow('255,70,40', W * .5, H * .4, z * 2.1, .7 * o); g.globalAlpha = o; disc(W * .5, H * .4, z, '#ffb27a'); disc(W * .5 + z * .07 * (1 - ease(t / .7)) * 6, H * .4, z * .97, '#120308'); g.globalAlpha = 1 }
  if (r.id === 'aden') { const o = min(1, t * 6) * (1 - clamp((t - .9) / .35, 0, 1)); dim('16,8,44', .55 * o); sunray(PX + 10, P.y - 28, 20, W, 14, `rgba(200,170,255,${.2 * o})`, T * .3) }
  if (r.id === 'moka') { const o = min(1, t * 5) * (1 - clamp((t - 1.95) / .35, 0, 1)); dim('44,6,22', .55 * o); sunray(W * .5, H * 1.1, 30, W * 1.2, 16, `rgba(255,214,90,${.2 * o})`, T * .15) }
  if (r.id === 'storm') { const o = min(1, t * 5) * (1 - clamp((t - 1.9) / .4, 0, 1)); dim('6,28,8', .55 * o) }
  if (r.id === 'james') { const o = min(1, t * 5) * (1 - clamp((t - 2) / .4, 0, 1)); dim('40,18,2', .6 * o); if (!calm) for (let i = 0; i < 3; i++) { const v = floor(T * 9) + i * 7; if (hs(v, 2) > .5) bolt(W * hs(v, 3), -10, W * hs(v, 4), H * (.35 + .4 * hs(v, 5)), 46, `rgba(255,200,90,${.5 * o})`, 1.8) } }
  if (r.id === 'aria') { const o = min(1, t * 5) * (1 - clamp((t - 1.4) / .4, 0, 1)); dim('8,10,40', .55 * o); glow('200,215,255', W * .74, H * .24, H * .34, .7 * o); g.globalAlpha = o; disc(W * .74, H * .24, H * .13, '#f4f6ff'); g.globalAlpha = 1 }
  if (r.id === 'ingil') { const o = min(1, t * 6) * (1 - clamp((t - .6) / .3, 0, 1)); dim('30,2,12', .5 * o) }
  if (r.id === 'genie') { const o = min(1, t * 5) * (1 - clamp((t - 1.9) / .4, 0, 1)); dim('34,20,4', .66 * o); glow(GOA, W * .5, H * .46, H * .7, .32 * o); for (let i = 0; i < (calm ? 6 : 18); i++) { const u = (T * (.35 + .3 * hs(i)) + hs(i, 1)) % 1; g.save(); g.globalAlpha = .8 * o * min(1, u * 5) * min(1, (1 - u) * 5); g.translate(-20 + u * (W + 40), H * (.12 + .74 * hs(i, 2)) + 10 * sin(T * 3 + i)); g.rotate(T * (1 + hs(i, 3) * 2) + i); g.scale(1, .3 + .7 * abs(cos(T * 4 + i))); g.fillStyle = INK; g.fillRect(-8, -10, 16, 20); g.fillStyle = '#fff3d6'; g.fillRect(-6.5, -8.5, 13, 17); g.fillStyle = '#c9a368'; for (let j = 0; j < 4; j++) g.fillRect(-4.5, -6 + j * 3.6, j === 3 ? 5 : 9, 1.2); g.restore() } }
  if (r.id === 'yuna') { const o = min(1, t * 6) * (1 - clamp((t - 1.5) / .45, 0, 1)), k = pop(clamp(t / .35, 0, 1)), z = min(W * .84, H * 1.32); dim('10,4,40', .72 * o); g.save(); g.globalAlpha = .3 * o; g.strokeStyle = 'rgb(120,240,255)'; g.lineWidth = 1; g.beginPath(); for (let x = W % 40 / 2; x < W; x += 40) { g.moveTo(x, 0); g.lineTo(x, H) } for (let y = H % 40 / 2; y < H; y += 40) { g.moveTo(0, y); g.lineTo(W, y) } g.stroke(); g.restore(); glow('150,90,255', W * .55, H * .46, H * .66, .5 * o); pic('fr_yuna', W * .55, H * .49 + 4 * sin(T * 3), z * k, { a: .94 * o, sy: .3 + .7 * k }) }
  if (r.id === 'dra') { const o = min(1, t * 3) * (1 - clamp((t - 3.2) / .5, 0, 1)), k = ease((t - .25) / .7), gone = clamp((t - 3.05) / .4, 0, 1); dim('4,18,34', .7 * o); if (has('clock')) pic('clock', W * .5, H * .46, H * .95, { a: .16 * o, rot: 0 });
    if (k > 0) { const w = min(W * .92, H * 1.25), x = -w * .5 + (w * .5 + W * .24) * k + 5 * sin(T * 2.2) - 14 * (t > .95 && t < 2.5 ? jit(3) * .25 : 0), y = lanes[1] - 40 + 5 * sin(T * 1.7); glow('130,255,225', x + w * .2, y, w * .5, .6 * o * (1 - gone)); pic('a_dragon', x, y, w, { a: o * (1 - gone), rot: -.03 + .03 * sin(T * 1.3) }) } }
}
function asFront() {
  if (B.rope > 0) { const o = min(1, B.rope * 2), X = W * .5, Y = -26; for (const e of foesNow()) { const w = (e.boss ? 40 : e.w * .5 + 8), y = mid(e) + 4, tight = e.boss && !(B.rope > (M.help ? 2.4 : 3)); if (tight) continue; g.save(); g.globalAlpha = o; g.lineCap = 'round'; for (const [q, c] of [[6.5, INK], [3.6, '#d9a24a'], [1.2, '#fff0c0']]) { g.strokeStyle = c; g.lineWidth = q; g.beginPath(); g.moveTo(X, Y); g.quadraticCurveTo((X + e.x) / 2, y - 70, e.x, y - 7); g.stroke(); for (const d of [-5, 3]) { g.beginPath(); g.ellipse(e.x, y + d, w, w * .27, .05 * sin(T * 9 + d), 0, 7); g.stroke() } } g.restore() } }
  for (const p of PETS) if (B[p] > 0) { const c = HELP[p].c, o = min(1, B[p] * 2); aura(PX, P.y, 72, [`rgba(${c},${.34 * o})`, `rgba(${c},${.42 * o})`, `rgba(255,255,255,${.34 * o})`]) }
  if (B.bonk > 0) { const o = min(1, B.bonk * 2); aura(PX, P.y, 86, [`rgba(255,170,40,${.42 * o})`, `rgba(255,214,110,${.5 * o})`, `rgba(255,250,220,${.45 * o})`]) }
  if (AS.fate > 0 && !P.dead) for (let i = 0; i < AS.fate; i++) { const a = T * 2.1 + i * 2.094, x = PX + 30 * cos(a), y = P.y - 28 + 9 * sin(a); g.save(); g.globalAlpha = sin(a) < 0 ? .5 : .95; pic('a_dial', x, y, 15, { rot: T }); g.restore() }
  if (B.star > 0 || starA.length) for (const a of starA) { const u = a.t / a.d, x = a.x + (a.X - a.x) * u, y = a.y + (a.Y - a.y) * u - sin(u * PI) * a.h, v = .02, x2 = a.x + (a.X - a.x) * (u + v), y2 = a.y + (a.Y - a.y) * (u + v) - sin((u + v) * PI) * a.h, q = atan2(y2 - y, x2 - x); g.save(); g.translate(x, y); g.rotate(q); g.save(); g.scale(-1, 1); comet(46, 7, '190,150,255', .9); g.restore(); g.fillStyle = INK; g.beginPath(); g.moveTo(17, 0); g.lineTo(3, -6.5); g.lineTo(-9, 0); g.lineTo(3, 6.5); g.fill(); g.fillStyle = '#c9a6ff'; g.beginPath(); g.moveTo(14, 0); g.lineTo(3, -4.4); g.lineTo(-6, 0); g.fill(); g.fillStyle = '#f3eaff'; g.beginPath(); g.moveTo(14, 0); g.lineTo(3, 4.4); g.lineTo(-6, 0); g.fill(); g.restore() }
  if (B.wall > 0) { const o = min(1, B.wall * 2.5), k = pop(clamp(((M.help ? 3.6 : 5.5) - B.wall) * 3.4, 0, 1)), h = lanes[2] - lanes[0] + 116; g.save(); g.globalAlpha = o; g.translate(PX + 86, lanes[2] + 12 - h * .5); g.rotate(PI / 2); pic('fr_ingil', 0, 0, h * 1.06, { sy: k * (1 + .02 * sin(T * 4)), a: o }); g.restore(); for (let i = 0; i < 5; i++) { const u = (T * .5 + hs(i)) % 1; g.globalAlpha = o * (1 - u); petal(PX + 86 + 26 * sin(u * 6 + i), lanes[0] - 40 + u * h, 5, T * 3 + i, '#e0315a'); g.globalAlpha = 1 } }
  if (B.show > 0 && AS.id === 'moka') for (let i = 0; i < (calm ? 14 : 44); i++) { const u = (T * (.32 + .3 * hs(i)) + hs(i, 1)) % 1, o = min(1, B.show * 2); g.save(); g.globalAlpha = o * min(1, (1 - u) * 5); g.translate(W * hs(i, 2) + 18 * sin(u * 9 + i), -10 + u * (H + 20)); g.rotate(T * (2 + 4 * hs(i, 3)) + i); g.scale(1, cos(T * 6 + i)); g.fillStyle = ['#ff5fa2', '#ffd34d', '#7de8ff', '#fff', '#a6ff8f'][i % 5]; g.fillRect(-3.4, -2.2, 6.8, 4.4); g.restore() }
  if (B.ink > 0) { const o = min(1, B.ink * 2); aura(PX, P.y, 80, [`rgba(255,190,60,${.36 * o})`, `rgba(255,220,130,${.44 * o})`, `rgba(255,250,225,${.4 * o})`]) }
  if (B.nine > 0 && !P.dead) { const o = min(1, B.nine * 2); g.save(); g.setLineDash([9, 6]); g.lineDashOffset = -T * 40; for (const [w, c] of [[4.5, INK], [2.2, '#8ff4ff']]) { g.globalAlpha = o; g.lineWidth = w; g.strokeStyle = c; g.strokeRect(PX - 32, P.y - 66, 64, 72) } g.setLineDash([]); for (const [a, b] of [[-32, -66], [32, -66], [-32, 6], [32, 6]]) { g.fillStyle = INK; g.fillRect(PX + a - 5, P.y + b - 5, 10, 10); g.fillStyle = '#ff8df0'; g.fillRect(PX + a - 3, P.y + b - 3, 6, 6) } for (let i = 0; i < 6; i++) { const u = (T * .7 + hs(i)) % 1; g.globalAlpha = o * (1 - u); g.fillStyle = i % 2 ? '#78f0ff' : '#ff78f0'; g.fillRect(PX - 30 + 60 * hs(i, 2), P.y - 60 * u, 5, 5) } g.restore() }
  const r = AS.run; if (!r) return; const t = r.t;
  if (r.id === 'spada') for (const s of r.sh || []) { const u = clamp((t - .8) / .4, 0, 1), x = s.x + (W + 60 - s.x) * u * u; glow('90,235,225', x, s.y, 20, .6); if (u) streaks(x - 10, s.y, 6, '90,235,225', 2); g.save(); g.translate(x, s.y); g.rotate(T * (u ? 12 : 0) + s.s); g.fillStyle = INK; starP(11, 8, .7); g.fill(); g.fillStyle = '#ffd98a'; starP(8.6, 8, .7); g.fill(); g.fillStyle = '#5fe6da'; g.beginPath(); g.arc(0, 0, 3.6, 0, 7); g.fill(); g.restore() }
  if (r.id === 'rael' && t > .72) { const u = clamp((t - .72) / .22, 0, 1), o = 1 - clamp((t - 1.05) / .45, 0, 1); pic('fr_rael', W * (.62 - .12 * u), lanes[1] - 34, W * (.7 + .5 * u), { a: o, sy: 1.1 }); g.globalAlpha = o; for (const l of three) for (const [w, c] of [[9, INK], [5.5, '#ff5a3c'], [2.4, '#fff']]) { const X = W + 20 - (W + 40) * u, Y = lanes[l] - 44 + 36 * u, z = w * o * .5; g.fillStyle = c; g.beginPath(); g.moveTo(W + 20, lanes[l] - 44); g.quadraticCurveTo((W + 20 + X) / 2, (lanes[l] - 44 + Y) / 2 - z * 2, X, Y); g.quadraticCurveTo((W + 20 + X) / 2, (lanes[l] - 44 + Y) / 2 + z * 2, W + 20, lanes[l] - 44); g.fill() } g.globalAlpha = 1 }
  if (r.id === 'aden' && t < 1.1) { const k = ease(t / .6), o = min(1, t * 6) * (1 - clamp((t - .75) / .3, 0, 1)); pic('fr_aden', PX + 40 + W * .5 * k, lanes[1] - 40, min(W * .66, H * 1.05), { a: o, rot: -.06 }) }
  if (r.id === 'moka') { const o = min(1, t * 6) * (1 - clamp((t - 1.95) / .3, 0, 1)), z = min(W * .5, H * .8), j = [.55, 1.05, 1.55].reduce((s, x) => s + (t > x ? Math.exp(-(t - x) * 9) : 0), 0); pic('fr_moka', PX + z * .22 - 16 * j - 240 * (1 - ease(t * 3)), lanes[2] - z * .28, z, { a: o, rot: -.09 * j }) }
  if (r.id === 'storm') { const n = clamp(floor((t - .3) / .5), 0, 2), l = 2 - n, u = clamp((t - .3 - n * .5) / .3, 0, 1), o = min(1, t * 6) * (1 - clamp((t - 1.85) / .35, 0, 1)), z = min(W * .56, H * .82); pic('fr_storm', W * (.36 + .08 * n), lanes[l] + z * .1 - 60 * (1 - u * u), z, { a: o, rot: -.55 + .72 * u * u, sy: u >= 1 ? .93 + .05 * sin(T * 40) : 1.05 }); if (u >= 1) { const q = (t - .6 - n * .5) / .3; if (q > 0 && q < 1) for (let i = 0; i < 2; i++) ring1(W * (.5 + .1 * n), lanes[l] - 4, 30 + (420 + 160 * i) * q, 13 * (1 - q), i ? '#fff' : 'rgba(150,240,110,.95)', .2) } }
  if (r.id === 'james') { const n = clamp(floor((t - .28) / .52), 0, 2), u = clamp((t - .28 - n * .52) / .27, 0, 1), o = min(1, t * 6) * (1 - clamp((t - 2) / .35, 0, 1)), z = H * .78, x = W * (.4 + .16 * n); pic('fr_james', x, lanes[2] - z * .38 - 210 * (1 - u ** 3), z, { a: o, rot: -.35 * (1 - u) }); const q = (t - .55 - n * .52) / .34; if (q > 0 && q < 1) for (const l of three) ring1(x, lanes[l] - 2, 24 + 560 * q, 13 * (1 - q), l === 1 ? '#fff' : 'rgba(255,190,90,.95)', .16) }
  if (r.id === 'aria') { const z = min(W * .8, H * 1.12), x = bisX(t) - z * .4, y = lanes[1] - 26 - abs(sin(t * 6)) * 20; if (x < W + z) { glow('200,215,255', x, y, z * .5, .5); for (let i = 3; i >= 0; i--) pic('fr_aria', x - i * 34, y + i * 3, z, { a: i ? .13 : 1, rot: .06 * cos(t * 6) }); for (let i = 0; i < 12; i++) { const v = (t * 2 + i / 12) % 1; glow('200,215,255', x - z * .45 - 170 * v, y + (hs(i) - .5) * z * .4, 13 * (1 - v), .7) } } }
  if (r.id === 'genie' && t > .3) { const x = inkX(t), o = min(1, (t - .3) * 6) * (1 - clamp((t - 1.65) / .3, 0, 1)), w = min(W * .98, H * 1.5); if (o > 0) { glow(GOA, x - w * .2, lanes[1] - 34, w * .45, .55 * o); for (let i = 2; i >= 0; i--) pic('fr_genie', x - w * .36 - i * 28, lanes[1] - 36 + 14 * sin(T * 5 - i * .5), w, { a: i ? .15 * o : o, rot: .05 * sin(T * 5 - i * .4) }) } }
  if (r.id === 'yuna' && t > .2) { const u = ease(clamp((t - .28) / .46, 0, 1)), o = 1 - clamp((t - 1.3) / .3, 0, 1), x0 = PX + 74, y0 = lanes[0] - 74, x = x0 + (W - 18 - x0) * u, y = y0 + (lanes[2] + 14 - y0) * u, cl = max(0, 1 - abs(t - .82) * 9); if (t < .86) { g.save(); g.fillStyle = 'rgba(120,240,255,.16)'; g.fillRect(x0, y0, x - x0, y - y0); g.setLineDash([12, 8]); g.lineDashOffset = -T * 60; for (const [w, c] of [[6, INK], [3, '#8ff4ff']]) { g.lineWidth = w; g.strokeStyle = c; g.strokeRect(x0, y0, x - x0, y - y0) } g.setLineDash([]); g.fillStyle = '#fff'; for (const [a, b] of [[x0, y0], [x, y0], [x0, y]]) g.fillRect(a - 5, b - 5, 10, 10); g.restore() } else { const v = (t - .82) / .8; for (let i = 0; i < (calm ? 24 : 80); i++) { const X = x0 + (W - x0) * hs(i), Y = y0 + (lanes[2] + 14 - y0) * hs(i, 2), s = (6 + 13 * hs(i, 3)) * max(0, 1 - v); if (s < 1) continue; g.fillStyle = ['#ff78f0', '#78f0ff', '#fff', '#9a5cff'][i % 4]; g.globalAlpha = o; g.fillRect(X - s / 2 + 60 * v * (hs(i, 4) - .5), Y - s / 2 - 130 * v * (.3 + hs(i, 5)), s, s) } g.globalAlpha = 1 } const z = min(150, H * .26) * (1 - .16 * cl); pic('fr_curs', x + z * .3, y + z * .3, z, { a: o }) }
  if (r.id === 'math') for (let i = 0; i < 14; i++) { const u = clamp((t - i * .045) / .62, 0, 1); if (u <= 0 || u >= 1) continue; const l = i % 3, a = u * u, x = (W + 30) * (1 - a) + (PX + 4) * a, y = (lanes[l] - 40 + 34 * sin(u * 7 + i)) * (1 - a) + (P.y - 26) * a; glow(GOA, x, y, 26, .55); pic('a_note', x, y, 34 * (1 - .45 * a), { rot: .3 * sin(T * 7 + i), a: min(1, u * 6) }) }
  if (r.id === 'math' && t > .95) for (let i = 0; i < 3; i++) ring1(PX, P.y - 4, 14 + (280 + 110 * i) * (t - .95), 11 * (1 - (t - .95) / .65), i % 2 ? '#fff' : 'rgba(110,255,190,.95)', .24)
  if (r.id === 'gold') { const k = clamp(t / .42, 0, 1) ** 3, o = 1 - clamp((t - .75) / .45, 0, 1), y = -90 + (P.y - 34 + 90) * k; glow(GOA, PX + 4, y, 110, .8 * o); pic('a_cross', PX + 4, y, 150 * (1 + .25 * max(0, t - .42)), { a: o }); if (t > .42) for (let i = 0; i < 3; i++) ring1(PX, P.y - 2, 16 + (300 + 120 * i) * (t - .42), 12 * o, i % 2 ? '#fff' : 'rgba(255,206,96,.95)', .24) }
  if (r.id === 'evilos') for (const l of three) { const x = wolfX(t, l); if (x < -80 || x > W + 100) continue; const y = lanes[l] - 34 - abs(sin(t * 15 + l)) * 7; for (let i = 3; i >= 0; i--) pic('a_wolf', x - 30 - i * 20, y + i, 176, { a: i ? .16 : 1, rot: sin(t * 15 + l) * .07, sy: 1 + .07 * sin(t * 30 + l) }) }
  if (r.id === 'main' && t > .3) { const x = serpX(t), o = min(1, (t - .3) * 6) * (1 - clamp((t - 1.75) / .3, 0, 1)), w = min(W * .95, H * 1.55); if (o > 0) { glow('190,120,255', x - w * .1, lanes[1] - 30, w * .45, .5 * o); for (let i = 2; i >= 0; i--) pic('a_serp', x - w * .33 - i * 26, lanes[1] - 34 + 12 * sin(T * 5 - i * .5), w, { a: i ? .16 * o : o, rot: .05 * sin(T * 5 - i * .4), sy: 1 + .04 * sin(T * 9) }) } }
  if (r.id === 'prin') for (const f of r.fl || []) { const u = (t - f.t) / 1.5; if (u >= 1) continue; const x = f.x + 26 * sin(u * 7 + f.s) + 40 * u, y = f.y - 120 * u * u - 24 * u; glow('120,255,214', x, y, 18, .5 * (1 - u)); pic('f_fly', x, y, 30 * pop(clamp(u * 7, 0, 1)), { a: 1 - u ** 3, rot: .5 * sin(u * 6 + f.s), sx: .3 + .7 * abs(sin(t * 15 + f.s)) }) }
  if (r.id === 'dok') for (let i = 0; i < (calm ? 9 : 22); i++) { const u = t - .12 - hs(i, 2) * .75, x = -70 + u * (620 + 160 * hs(i, 4)), y = lanes[i % 3] - 30 - 34 * hs(i, 5) + 10 * sin(u * 9 + i); if (u < 0 || x > W + 80) continue; g.save(); g.translate(x, y); g.save(); g.scale(-1, 1); comet(40, 6, '255,60,90', .8); g.restore(); pic('e_raven', 0, 0, 52 + 26 * hs(i, 6), { fx: 1, sy: .8 + .4 * sin(t * 26 + i), rot: .1 * sin(u * 9 + i) }); g.restore() }
  if (r.id === 'aday') { for (let i = 0; i < 21; i++) { const l = i % 3, u = ((t * .8 + i / 21) % 1), x = PX + 20 + u * (W - PX), y = lanes[l] - 28 + 9 * sin(u * 9 + i), o = min(1, t * 5) * (1 - clamp((t - 2.1) / .3, 0, 1)) * min(1, u * 8) * min(1, (1 - u) * 6); if (o > 0) pic('a_note', x, y, 26 + 8 * hs(i), { a: o, rot: .3 * sin(T * 8 + i) }) } for (let k = 0; k < 4; k++) { const u = (t - .35 - k * .42) / .4; if (u > 0 && u < 1) for (const l of three) ring1(W * .5, lanes[l] - 28, 20 + W * .6 * u, 11 * (1 - u), k % 2 ? '#fff' : 'rgba(255,206,96,.95)', .26) } }
  if (r.id === 'remi') { const u = clamp(t / 1.75, 0, 1), x = -90 + (W + 220) * (u + .1 * sin(u * PI * 2)), y = max(64, P.y - 128) + 12 * sin(t * 7) - 46 * max(0, u - .55); g.save(); g.lineCap = 'round'; g.globalCompositeOperation = 'lighter'; for (let i = 0; i < 7; i++) { const l = 60 + 90 * hs(i, 3), v = (t * 3 + hs(i)) % 1; g.strokeStyle = `rgba(255,${190 + 50 * hs(i, 2)},120,${.55 * (1 - v)})`; g.lineWidth = 1.5 + 2.5 * hs(i, 4); g.beginPath(); g.moveTo(x - 44 - l * v, y - 26 + 54 * hs(i, 5)); g.lineTo(x - 44 - l * v - l * .6, y - 26 + 54 * hs(i, 5)); g.stroke() } g.restore(); pic('a_scoot', x, y, 104, { rot: -.07 + .05 * sin(t * 6) });
    const d = (t - .72) / .48; if (d > 0 && d < 1) { const by = y + 20 + (P.y - 34 - y - 20) * d * d; pic('a_box', PX + 10 * (1 - d), by, 34 + 6 * sin(d * PI), { rot: 1.6 * d * (1 - d) * 4 }) } const q = (t - 1.2) / .45; if (q > 0 && q < 1) { ring1(PX, P.y - 30, 14 + 76 * q, 10 * (1 - q), 'rgba(255,210,130,.95)', .5); ring1(PX, P.y - 30, 6 + 50 * q, 6 * (1 - q), '#fff', .5) } }
  if (r.id === 'dra' && t > .3) { const br = clamp((t - .95) / .25, 0, 1) * (1 - clamp((t - 2.4) / .25, 0, 1)), sh = clamp((t - 3.05) / .4, 0, 1), up = clamp((t - 1.15) / .8, 0, 1);
    if (br > 0) { const w = min(W * .92, H * 1.25), mx = W * .24 + w * .37, my = lanes[1] - 40 - w * .13; g.save(); g.globalCompositeOperation = 'lighter'; for (const [q, a] of [[1, .22], [.62, .34], [.3, .6]]) { const G = g.createLinearGradient(mx, 0, W + 20, 0); G.addColorStop(0, `rgba(235,255,255,${a * br})`); G.addColorStop(.5, `rgba(120,240,255,${a * br})`); G.addColorStop(1, `rgba(90,200,255,${a * .5 * br})`); g.fillStyle = G; g.beginPath(); g.moveTo(mx, my - 3); g.quadraticCurveTo(mx + 70, my - H * .2 * q, W + 20, lanes[0] - 30 - 60 * (q - .5) + 50 * (1 - q)); g.lineTo(W + 20, lanes[2] + 10 - 60 * (1 - q)); g.quadraticCurveTo(mx + 70, my + H * .3 * q, mx, my + 5); g.fill() } g.restore(); for (let i = 0; i < 4; i++) reel('frost', T * 20 + i * 3, mx + (W - mx) * (i + .5) / 4, my + (lanes[1] - 20 - my) * (i + .5) / 4 + 14 * sin(T * 9 + i), 90 + 40 * i, { a: .5 * br, add: 1 }) }
    if (up > 0 && sh < 1) for (const l of three) for (let i = 0; i < 6; i++) { const x = W * .36 + (W * .66) * (i + .5) / 6 + 12 * (hs(i, l) - .5), u = pop(clamp(up * 2.6 - i * .22 - l * .1, 0, 1)); if (u <= 0) continue; const h = (44 + 22 * hs(i, l + 3)) * u; g.save(); g.globalAlpha = 1 - sh; g.translate(x + (sh ? (hs(i, 7) - .5) * 160 * sh : 0), lanes[l] + 3 - 60 * sh); pic('u_dra', 0, -h * .5, h * 1.25, { rot: (hs(i, 9) - .5) * .3 + sh * (hs(i, 8) - .5) * 4, a: 1 - sh }); g.restore() }
    if (sh > 0) for (let i = 0; i < 3; i++) ring1(W * .66, lanes[1] - 20, 30 + (700 + 200 * i) * (t - 3.05), 15 * (1 - sh), i % 2 ? '#fff' : 'rgba(150,240,255,.95)', .8) }
}
// over the picture of the friend: who is calling, and how many stars answered
function asTag() {
  const h = cut.as, t = cut.t, o = 1 - clamp((t - cut.d + .14) / .14, 0, 1), tall = W < 340, mid = tall ? H * .42 : H * .47, y = mid - (tall ? 170 : 158) / 2 + 9, q = ease((t - .06) / .16), rk = ['', '#dfe4f2', '#4fc3ff', '#ffcf3f', '#ff86e1'][h.s]; g.save(); g.globalAlpha = o; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.save(); g.translate(-W * .3 * (1 - q) + (tall ? W * .30 : W * .19), y + 2); g.transform(1, 0, -.16, 1, 0, 0); g.fillStyle = INK; g.fillRect(-78, -15, 156, 30); g.fillStyle = rk; g.fillRect(-74, -11.5, 148, 23); g.font = font(15); g.fillStyle = INK; g.fillText('ASSIST', -31, 1); for (let i = 0; i < 4; i++) { const k = i < h.s ? pop(clamp((t - .22 - i * .09) / .16, 0, 1)) : .8; g.save(); g.translate(20 + i * 15, 0); g.scale(k, k); g.fillStyle = i < h.s ? '#fff' : 'rgba(23,16,43,.35)'; g.strokeStyle = INK; g.lineWidth = i < h.s ? 3 : 0; starP(8, 5, .48); if (i < h.s) g.stroke(); g.fill(); g.restore() } g.restore();
  // Shall on the phone, in a small panel of her own
  const im = IMG[`face_sh_${SKINS[skin].id}.webp`], z = tall ? 76 : 70, X = tall ? W * .2 : W * .11, Y = mid + (tall ? 128 : 104), u = ease((t - .16) / .16); if (im) { g.save(); g.translate(X + -W * .4 * (1 - u), Y); g.rotate(.06); const box = m => { g.beginPath(); g.moveTo(-z * .5 - m, -z * .44 - m); g.lineTo(z * .56 + m, -z * .5 - m); g.lineTo(z * .5 + m, z * .46 + m); g.lineTo(-z * .56 - m, z * .5 + m); g.closePath() }; g.fillStyle = INK; box(5); g.fill(); g.fillStyle = '#fff'; box(2.5); g.fill(); box(0); g.save(); g.clip(); g.fillStyle = '#d8123c'; g.fillRect(-z, -z, z * 2, z * 2); const k = z * 1.12 / Math.min(im.width, im.height); g.drawImage(im, -im.width * k / 2, -z * .54, im.width * k, im.height * k); g.restore(); g.restore();
    g.font = '700 14px "Zen Maru Gothic",sans-serif'; const mw = (tall ? W - 12 : W * .69) - (X + z * .5 + 9) - 26, L = []; let q1 = ''; for (const wd of h.call.split(' ')) { if (q1 && g.measureText(q1 + ' ' + wd).width > mw) { L.push(q1); q1 = wd } else q1 = q1 ? q1 + ' ' + wd : wd } L.push(q1); const w = Math.max(...L.map(l => g.measureText(l).width)) + 26, bh = L.length * 18 + 11, bx = X + z * .5 + 9, by = Y + 8, v = pop(clamp((t - .3) / .16, 0, 1)); if (v > 0) { g.save(); g.translate(bx + w / 2, by); g.scale(v, v); g.fillStyle = INK; g.beginPath(); g.roundRect(-w / 2 - 3, -bh / 2 - 3, w + 6, bh + 6, 14); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.roundRect(-w / 2, -bh / 2, w, bh, 11); g.fill(); g.fillStyle = INK; L.forEach((l, i) => g.fillText(l, 0, (i - (L.length - 1) / 2) * 18 + 1)); g.restore() } }
  g.restore();
}
// the supporter on the character screen: one button that shows who comes along, and a sheet to change them
function paintGSup() { $('gsup').innerHTML = [HELP[AS.id]].map(h => `<img class="${h.pet ? 'pet' : ''}" src="${asFace(h)}" alt=""><div><b>${h.n}</b><p>${h.d}</p></div>`).join('') }
function paintSup() {
  const h = HELP[AS.id], b = $('sup'); if (!h) return; b.dataset.s = h.s; b.querySelector('i').style.backgroundImage = `url(${asFace(h)})`; b.classList.toggle('pet', !!h.pet); b.querySelector('b').textContent = h.n; b.querySelector('u').textContent = '★'.repeat(h.s); b.querySelector('span').textContent = h.d;
}
function pickSup() {
  const all = friends().map(i => HELP[i]).sort((a, b) => b.s - a.s); // only the ones she has
  $('suplist').innerHTML = all.map(h => `<button data-h="${h.id}" data-s="${h.s}" class="${h.pet ? 'pet' : ''}" aria-pressed="${h.id === AS.id}"><i style="background-image:url(${asFace(h)})"></i><u>${'★'.repeat(h.s)}</u><b>${h.n.replace('2000', '<wbr>2000')}</b><em>${h.sk}</em><span>${h.d}</span></button>`).join('');
  for (const b of $('suplist').children) b.onclick = () => { store.set('assist', AS.id = b.dataset.h); Snd.play('power', .5, 1.2); paintSup(); $('supp').close(); if (mode === 'weekly') paintWeekly(); $(mode === 'weekly' ? 'wsup' : 'sup').focus({ preventScroll: true }) };
  $('supp').showModal(); $('supp').scrollTop = 0; $('suplist').querySelector('[aria-pressed="true"]')?.focus({ preventScroll: true });
}
function step(dt0) {
  runT += dt0;
  T += dt0; for (const h of ghosts) h.t += dt0; ghosts = ghosts.filter(h => h.t < GL);
  if ((cardT -= dt0) < 0 && !$('card').hidden) $('card').hidden = true;
  if (cut) { cut.d = cut.d || (cut.me ? 1.05 : 1.25) * (T - cutEnd < 1.2 ? .5 : 1); cut.t += dt0; if (cut.t > cut.d) { const c = cut; cut = null; cutEnd = T; c.go(); if (nextSkill !== null) { const i = nextSkill; nextSkill = null; skill(i) } } return }
  shake = max(0, shake - dt0 * 26); flash = max(0, flash - dt0 * 1.6); if (stop > 0) { stop -= dt0; return }
  const dt = dt0 * (B.slow > 0 ? .32 : 1) * (P.dead ? .4 : 1), fz = B.freeze > 0 || B.halt > 0 ? 0 : dt;
  if (phase === 'boss' && !boss?.mini) { fightT += dt0; if (fightT > 180) { top3 = top3 || score; score = min(score, top3) } } // no more points after three minutes, so nobody climbs the ladder by stalling
  if (mode === 'play') { for (const i of [0, 1]) if (ch[i] < 1 && (cds[i] -= dt0) <= 0) { ch[i] = 1; cds[i] = 0; Snd.play('click', .3, 1.5) } if ((comboT -= dt) < 0) combo = 0 }
  cam += SPEED * dt * roll; build(); director(dt); if (mode !== 'play') return; meStep(dt0); powers(dt0); asStep(dt0); ch2Step(dt);
  for (const e of [...foes]) { if (e.boss && phase !== 'boss' && phase !== 'clear') { e.f += dt * 10; continue } if ((fz || e.dying || e.dv && e.dv.t >= 1.35) && !(B.rope > 0 && !e.boss && !e.dying)) foeStep(e, fz || dt); else e.hit -= dt; if (!e.gone && !e.dying && P.ev <= 0) { if (abs(e.x - PX) < e.w / 2 && abs(mid(e) - (P.y - 26)) < e.h / 2 + 2 && (!e.boss || e.dv)) { if (e.k === 'bomb') { e.gone = 1; boom(e.x, e.y - 14, 1.6); Snd.play('bigboom', .6); hurtMe('bomb') } else { hurtMe('touch ' + e.k); if (!e.boss && e.mh < 14) hurtFoe(e, 99) } } } }
  foes = foes.filter(e => !e.gone && (e.boss || e.x > -90));
  for (const t of [...tel]) { if (t.from && t.from.dying) { t.x = 1; continue } t.t += fz; if (t.t >= 0 && !t.s) { t.s = 1; if (EARLY[t.kind]) t.d += .12; if (t.kind === 'warn') Snd.play('warn', .3) } if ((t.kind === 'laser' || t.kind === 'blow' || t.kind === 'cloud' && t.t > .25 || t.kind === 'zone' && t.t > .07) && t.t < t.d - (t.kind === 'blow' ? .12 : t.kind === 'zone' ? .1 : .05) && abs(P.y - lanes[t.y]) < 20) hurtMe(t.kind); if (t.t > t.d && !shut(t)) { t.x = 1; t.go?.() } } tel = tel.filter(t => !t.x); for (const a of acts) a.t += fz; acts = acts.filter(a => a.t < a.d + .64);
  const bd = max(dt, dt0 * .8);
  for (const b of bul) { b.t += bd; if (b.seek) { let q = null, m = 1e9; for (const e of foesNow()) { const d = hypot(e.x - b.x, mid(e) - b.y); if (d < m && e.x > PX) { m = d; q = e } } if (q) { const a = atan2(mid(q) - b.y, q.x - b.x), k = min(1, bd * 9); b.vx += (cos(a) * 430 - b.vx) * k; b.vy += (sin(a) * 430 - b.vy) * k } } b.x += b.vx * bd; b.y += b.vy * bd;
    for (const e of foes) { if (e.gone || e.dying) continue; if (abs(b.x - e.x) < e.w / 2 + 6 && abs(b.y - mid(e)) < e.h / 2 + 4) { if (B.skel > 0 && !e.boss) { if ((b.hs ||= new Set).has(e)) continue; b.hs.add(e) } else b.x2 = 1; hurtFoe(e, b.d); burst(b.x, b.y, 2, PK, 70); break } }
    if (!b.x2) for (const q of eb) if (q.hp && hypot(q.x - b.x, q.y - b.y) < q.r + 7) { b.x2 = 1; if (--q.hp <= 0) { q.x2 = 1; burst(q.x, q.y, 6, q.c); score += pts(20) } break } }
  bul = bul.filter(b => !b.x2 && b.x < W + 20 && b.x > -30 && b.y > -20 && b.y < H + 20 && b.t < 3);
  const fe = hush > 0 ? 0 : B.ghost > 0 ? fz * .5 : fz; // the ghost makes their shots sleepy
  for (const b of eb) { b.t += fe; if (b.dx > 0) { b.dx -= abs(b.vx) * fe; continue }
    if (b.hang) { if (b.t > b.hang) { b.hang = 0; const a = atan2(P.y - 26 - b.y, PX - b.x); b.vx = cos(a) * 270 * pace; b.vy = sin(a) * 270 * pace; Snd.play('eshoot', .16) } }
    if (b.home && b.t < b.home && b.x > PX + 40) { const a = atan2(P.y - 26 - b.y, PX - b.x), v = hypot(b.vx, b.vy), k = min(1, fe * 3.2); b.vx += (cos(a) * v - b.vx) * k; b.vy += (sin(a) * v - b.vy) * k }
    if (b.back && b.x < PX - 30) { b.back = 0; b.vx *= -1; b.l = pick(but(b.l)); const y = lanes[b.l] - 28; tel.push({ y: b.l, t: 0, d: .3, kind: 'warn', left: 1, c: b.c }); b.y = y; b.x = -70 }
    if (b.pull && !b.hang && !(B.vortex > 0) && fe && hypot(b.vx, b.vy) < 70 || b.t > 12) { b.x2 = 1; burst(b.x, b.y, 5, b.c); continue } // a vortex can leave a shot with no speed: it bursts instead of hanging in the air
    b.x += b.vx * fe; b.y += b.vy * fe; if (b.wave) b.y = b.y0 + sin(b.t * 5) * b.wave;
    if (B.scales > 0 && !b.solid && hypot(b.x - PX, b.y - P.y + 28) < 40) { b.x2 = 1; immune(); wardHit = { t: T, a: atan2(b.y - P.y + 32, b.x - PX) }; bul.push({ x: b.x, y: b.y, vx: 460, vy: rnd(-60, 60), t: 0, d: 3, seek: 1 }); burst(b.x, b.y, 4, PK) }
    const dx = abs(b.x - PX), dy = abs(b.y - (P.y - 27)); const near = dx < 5 + b.r * .6 && dy < 9 + b.r * .5; if (near && P.ev <= 0) { if (hurtMe('shot') && !b.solid) b.x2 = 1 }
    else if (near && !b.gz || !b.gz && dx < 12 && dy < 74 && P.hop > 0 && P.fy && abs(b.y - (P.fy - 27)) < 24) { b.gz = 1; did('near'); score += pts(50); for (const i of [0, 1]) if (ch[i] < 1) cds[i] -= .8; say(PX + 34, P.y - 74, 'Close!', '#bdf5ff', 14) } }
  eb = eb.filter(b => !b.x2 && b.x > -80 && b.x < W + 160 && b.y > -30 && b.y < H + 30);
  for (const h of helis) heliStep(h, dt); helis = helis.filter(h => h.x > -90);
  for (const b of bolts) { b.t += dt0 / .34; if (b.t >= 1 && !b.d) { b.d = 1; boom(b.x, b.y, 1.05); Snd.play('boom', .45, .8); kick(4); for (const e of foesNow()) if (hypot(e.x - b.x, mid(e) - b.y) < 46 + e.w / 3) hurtFoe(e, e.boss ? 6.5 : 9); eb = eb.filter(q => hypot(q.x - b.x, q.y - b.y) > 40) } } bolts = bolts.filter(b => !b.d);
  for (const i of items) { i.t += dt; const ty = lanes[i.l] - 26; if (i.chute) { i.y += 72 * dt; i.x -= 22 * dt; if (i.y > ty) i.chute = 0 } else { i.x -= (W < 340 ? 58 : 82) * dt; i.y += (ty + sin(i.t * 4) * 4 - i.y) * dt * 5 } if (abs(i.x - PX) < 24 && abs(i.y - (P.y - 25)) < 34 && !P.dead) { i.got = 1; take(i) } } items = items.filter(i => !i.got && i.x > -20);
  for (const f of dec) f.t += dt0; dec = dec.filter(f => f.t < f.d); if (imp && (imp.t += dt0) > .5) imp = null; for (const f of fx) f.t += dt0; fx = fx.filter(f => f.n === 'ray' ? f.t < .2 : f.n === 'hit' ? f.t < .16 : f.t * f.r < 8);
  for (const p of parts) { p.t += dt; p.x += (p.vx - 30 * roll) * dt; p.y += p.vy * dt; p.vy += (p.g || 120) * dt } parts = parts.filter(p => p.t < p.d);
  for (const w of words) w.t += dt0 * (w.v || 1); words = words.filter(w => w.t < 1);
}

// ---------- drawing ----------
const tile = (n, off, y, k = 1) => { const im = IMG[n]; if (!im) return; const w = im.width / 4 * k; for (let x = -(((off % w) + w) % w); x < W; x += w) g.drawImage(im, x, y, w + .3, im.height / 4 * k) };
function aurora() { g.globalCompositeOperation = 'lighter'; for (let k = 0; k < 3; k++) { const y0 = lanes[0] - 120 + k * 26; for (let x = 0; x < W; x += 5) { const y = y0 + sin(x * .013 + T * .25 + k * 2) * 24 + sin(x * .031 - T * .18) * 9, h = 62 + 26 * sin(x * .05 + T * .6 + k), q = .1 + .07 * sin(x * .023 + T * .4 + k * 3); const d = g.createLinearGradient(0, y - h, 0, y); d.addColorStop(0, 'rgba(120,80,255,0)'); d.addColorStop(.7, `rgba(60,255,170,${q})`); d.addColorStop(1, 'rgba(160,255,220,0)'); g.fillStyle = d; g.fillRect(x, y - h, 5.4, h) } } g.globalCompositeOperation = 'source-over' }
function back() {
  const s = stage, b = lanes[2], im = IMG[s + '_bg.webp']; g.fillStyle = '#0c0a20'; g.fillRect(-9, -9, W + 18, H + 18); if (!im) return;
  const k = max((H + 18) / im.height, W * .62 / im.width), w = im.width * k; for (let x = -((cam * .13) % w) - (cam * .13 % w < 9 ? w : 0); x < W + 9; x += w) g.drawImage(im, x, -9, w + .4, im.height * k);
  if (s === 9) aurora();
  rays();
  const v = g.createLinearGradient(0, lanes[0] - 60, 0, b); v.addColorStop(0, 'rgba(12,8,30,.05)'); v.addColorStop(1, 'rgba(12,8,30,.42)'); g.fillStyle = v; g.fillRect(-9, -9, W + 18, H + 18);
}
const PRS = [0, 1, 2, 3, 5, 4, 3, 6, 2, 4, 'w', 3, 12, 13, 14, 15, 16, 17, 18, 19, 20]; // which sheet of scenery each stage uses
function decks() {
  const t = IMG[stage + '_deck.webp'], pn = 'prop_' + PRS[stage], pi = IMG[pn + '.webp'], bx = META[pn]; if (!t) return; const TW = t.width / 4, tl = deckLit(t);
  if (pi) for (const d of decor) { const x = d.x - cam, [sx, sy, w, h] = bx[d.n]; if (x > -60 && x < W + 60) { const y = lanes[d.l]; g.fillStyle = 'rgba(14,6,34,.3)'; g.beginPath(); g.ellipse(x, y - 1, w / 18, 2.6, 0, 0, 7); g.fill(); g.save(); g.translate(x, y); g.transform(1, 0, sin(T * 1.1 + d.x) * .012, 1, 0, 0); g.drawImage(pi, sx, sy, w, h, -w / 16, -h / 8 + 1, w / 8, h / 8); g.restore() } }
  const strip = (a, b, y, row, off, raw) => { for (let x = a - ((off % TW) + TW) % TW; x < b; x += TW) if (x + TW > -11 && x < W + 11) g.drawImage(raw ? t : tl, 0, row * 216, t.width, 216, x, y, TW + .4, 54) };
  for (const q of segs) { const a = q.a - cam, b = q.b - cam, y = lanes[q.l] - 10; if (b < -20 || a > W + 20) continue; g.save(); g.beginPath(); g.roundRect(a, y + 1, b - a, 53, [7, 7, 16, 16]); g.clip(); strip(a, b, y, q.l & 1, q.a % 97); g.restore() }
  const y = lanes[2] - 10; g.fillStyle = LIT[stage][2]; g.fillRect(-9, y + 14, W + 18, H); for (let k = floor((H + 9 - y) / 25); k > 0; k--) strip(-9, W + 9, y + k * 25, k + 1 & 1, cam + k * 83, 1); const v = g.createLinearGradient(0, y + 20, 0, y + 60); v.addColorStop(0, 'rgba(12,6,30,0)'); v.addColorStop(1, 'rgba(12,6,30,.55)'); g.fillStyle = v; g.fillRect(-9, y + 20, W + 18, H); strip(-9, W + 9, y, 0, cam - 9);
}
let deckC = null, deckS = null;
function deckLit(t) {
  if (deckS === t) return deckC; deckS = t; const c = deckC = document.createElement('canvas'), w = c.width = t.width, h = c.height = t.height, x = c.getContext('2d'), L = LIT[stage][0]; x.drawImage(t, 0, 0); x.globalCompositeOperation = 'source-atop';
  for (const o of [0, 216]) { const v = x.createLinearGradient(0, o, 0, o + 150); v.addColorStop(0, `rgba(${L},.42)`); v.addColorStop(.07, `rgba(${L},.16)`); v.addColorStop(.3, 'rgba(14,6,40,0)'); v.addColorStop(1, 'rgba(14,6,40,.5)'); x.fillStyle = v; x.fillRect(0, o, w, min(216, h - o)) } return c;
}
const shadow = (x, y, w) => { g.fillStyle = 'rgba(14,6,34,.38)'; g.beginPath(); g.ellipse(x, y, w / 2, 3, 0, 0, 7); g.fill() };
const font = z => `${z}px "Dela Gothic One",sans-serif`;
function ink(s, x, y, z, c, o = INK, w = z * .22) { g.font = font(z); g.lineJoin = 'round'; g.lineWidth = w; g.strokeStyle = o; g.strokeText(s, x, y); g.fillStyle = c; g.fillText(s, x, y) }
function flap(n, x, y, kk, a, w, z) { // wings hinge at the shoulder, the body stays solid
  const im = IMG[n + '.webp'], m = META[n]; if (!im) return; const k = kk / 4 * z, b = m[0] * .26, h = m[1]; let src = w ? im : lit(n, im);
  if (w) { tmp.width = m[0]; tmp.height = h; tg.drawImage(im, 0, 0, m[0], h, 0, 0, m[0], h); tg.globalCompositeOperation = 'source-in'; tg.fillStyle = '#fff'; tg.fillRect(0, 0, m[0], h); src = tmp }
  g.save(); g.translate(x, y); g.scale(k, k); for (const s of [-1, 1]) { g.save(); g.translate(s * (m[0] / 2 - b), -h * .06); g.rotate(-s * a * .5 * -1); g.scale(1, 1 - .18 * abs(a)); g.drawImage(src, s < 0 ? 0 : m[0] - b - 14, 0, b + 14, h, s < 0 ? -b : -14, -h * .44, b + 14, h); g.restore() } g.drawImage(src, b, 0, m[0] - b * 2, h, -m[0] / 2 + b, -h / 2, m[0] - b * 2, h); g.restore();
}
function drawFoe(e) { foeNow = e; try { drawFoe1(e) } finally { foeNow = null } }
function drawFoe1(e) {
  if (e.boss) return drawBoss(e); if (WMON[e.k]) return drawMon(e); const d = DEF[e.k], fr = e.hit > 0, k = d[5]; if (e.k === 'bomb') return crate(e.x, e.y - 14, e.vy != null, 1);
  const b = sin(e.f * (e.run === false ? .5 : 1.25)), hop = e.fly ? 0 : e.run !== false ? abs(b) * 4 : 0, sh = e.sh > 0 ? .1 : 0; if (!e.fly || e.k !== 'broom' && solidAt(e.lane, cam + e.x)) shadow(e.x, lanes[e.lane] + 1, e.w * .7);
  if (e.fly) glow(e.k === 'ghost' ? CY : e.k === 'book' ? '190,110,255' : OR, e.x, e.y, 34, .25); const w = fr ? 1 : 0, st = sin(e.f * .625), up = abs(st), land = e.fly || e.run === false ? 0 : max(0, .25 - up) * .34;
  if (e.k === 'bat' && !SWAP[stage]?.m_bat && !META.m_bat[7]) flap(d[4], e.x, e.y - sin(e.f * 2.4) * 2.5, k, sin(e.f * 2.4), w, 1 + sh);
  else if (e.k === 'wolf' || e.k === 'ferret') stage === 11 ? roller(e) : spr(d[4], 0, e.x, e.y + 1 - up * 9, { k, w, rot: cos(e.f * .625) * (st < 0 ? -1 : 1) * .2, sx: 1 + up * .05, sy: 1 - up * .03 });
  else if (e.fly) spr(d[4], 0, e.x, e.y + sin(e.t * 2.6) * 2.4, { mid: 1, k, w, rot: e.k === 'broom' ? -.07 + sin(e.t * 3) * .05 : sin(e.t * 1.9) * .08 - sh, sx: 1 + sh, sy: 1 + sh });
  else spr(d[4], 0, e.x, e.y + 1 - (e.run === false ? 0 : up * 3.4), { k, w, rot: (e.run === false ? sin(e.t * 2) * .015 : (st > 0 ? 1 : -1) * up * .075) - sh * .8, sx: 1 + land + sh * .5, sy: 1 - land + (e.run === false ? sin(e.t * 3) * .012 : 0) + sh * .5 });
  if (e.mh > 7 && e.hp < e.mh) { const y = mid(e) - e.h / 2 - 12; g.fillStyle = INK; g.fillRect(e.x - 17, y, 34, 5); g.fillStyle = '#ff4d7d'; g.fillRect(e.x - 16, y + 1, 32 * e.hp / e.mh, 3) }
}
const embers = (x, y, c) => { g.save(); g.globalCompositeOperation = 'lighter'; for (let i = 0; i < 22; i++) { const v = T * (.55 + .5 * hs(i)) + hs(i, 3), q = v % 1, s = floor(v), X = x + (hs(i, s + 5) - .5) * 104 * (1 - q * .35) + sin(v * 6 + i) * 4, Y = y + 2 - q * (96 + 40 * hs(i, 7)), l = (7 + 9 * hs(i, 9)) * (1 - q * .5), w = (1.1 + 1.5 * hs(i, 11)) * min(1, q * 6) * (1 - q); for (const [k, f] of [[2.4, `rgba(${i % 3 ? c : RED},.35)`], [1, i % 3 ? tone(c, 1.8) : tone(RED, 1.8)]]) { g.fillStyle = f; g.beginPath(); g.moveTo(X, Y - l); g.quadraticCurveTo(X + w * k, Y, X, Y + l * .5); g.quadraticCurveTo(X - w * k, Y, X, Y - l); g.fill() } } g.restore() };
const BK = .85, IDL = k => (k = (k % 12 + 12) % 12, k % 2 ? 12 + (k >> 1) : k >> 1), HLD = [8, 18, 19, 20, 21, 22], LIDB = { prin: 0, evilos: .7, main: 1.3, kaleb: 1.9, aur: 2.4, nyx: 3.1, dra: 3.6 };
// a boss with 24 pictures: breathing, attack and pain run as loops whose pictures fade into each other, and a new pose starts with a small stretch
const WARN7 = { omen: 1, line: 1, aim: 1, rune: 1, hammer: 1, zwarn: 1, warn: 1 }, LAND7 = { blow: 1, laser: 1, zone: 1, cloud: 1 };
function bossPose7(e, n, low, o) {
  if (e.sh > (e.s7 ?? 0) + .02) { e.a7 = T; e.b7 = e.sh > .5 } e.s7 = max(0, e.sh); let near = 9; for (const t of tel) { if (t.from && t.from !== e) continue; if (LAND7[t.kind] && t.t >= 0 && t.t < .14 && T - (e.a7 ?? -9) > .34) { e.a7 = T; e.b7 = 1 } if (WARN7[t.kind] && t.t >= 0 && (t.from === e || t.kind !== 'warn')) near = min(near, t.d - t.t) }
  const s = T - (e.a7 ?? -9), big = e.b7, p = low || e.ow > 0 || e.hit > 0 && e.hurtAcc > 1e9 ? 'u' : e.dv && e.dv.t > .95 ? 'S' : e.jt > .1 ? 'j' : e.jt > 0 ? 'l' : big && s < .26 ? 's' : near < 1.1 && !(big && s < .34) ? 'w' : e.sh > (big ? .16 : .06) ? 'h' : e.sh > 0 || s < .5 && e.pz && 'hsb'.includes(e.pz) && !(e.pz === 'b' && T - e.pt > .17) ? 'b' : 'i';
  if (e.pz !== p) { e.po = e.pf7; e.pz = p; e.pt = T } const k = T - e.pt; let a, b = null, q = 0;
  if (p === 'i') { const u = e.f * .072 * (e.raged ? 1.25 : 1) * 11; a = 'i' + floor(u); b = 'i' + (floor(u) + 1); q = u % 1 }
  else if (p === 'h') { const u = k * 9; a = 'h' + floor(u); b = 'h' + (floor(u) + 1); q = u % 1 }
  else if (p === 'u') a = 'u' + (low ? 1 : min(2, floor(k * 14))); else if (p === 'S') a = 's1'; else if (p === 'j') a = 'j' + min(4, floor(k * 13)); else if (p === 'l') a = 'l' + min(2, floor(k * 26)); else if (p === 's') a = 's' + min(3, floor(s * 17)); else if (p === 'w') a = 'w' + min(2, floor(k * 18)); else a = 'b' + min(2, floor(k * 17));
  const y = e.y + 2 + (o.hov || 0), sh = p === 'w' && near < .3 ? sin(T * 90) * .8 : 0, br = p === 'w' ? .01 * sin(T * 7) : 0, sq = { sx: 1 - br, sy: 1 + br }, lid = p === 'i' && (T + e.k.length * .7) % 3.9 < .12; e.pf7 = a;
  if (o.w && o.w !== 1) return spr(n, a, e.x, y, { ...o, ...sq }); spr(n, a, e.x + sh, y, { ...o, ...sq, lid }); if (q > .04) spr(n, b, e.x + sh, y, { ...o, ...sq, a: q, lid });
}
function bossPose(e, n, low, o) {
  const s = 1.2 - min(1.2, e.sh), p = low || e.ow > 0 ? 'h' : e.dv && e.dv.t > .95 ? 'd' : e.jt > .1 ? 'j' : e.jt > 0 ? 'l' : e.sh > 0 ? s < .11 ? 'w' : s < .19 ? 'c' : 'a' : 'i'; let a, b, q = 0;
  if (p === 'i') { const u = e.f * .072 * (e.raged ? 1.25 : 1) * 12; a = IDL(floor(u)); b = IDL(floor(u) + 1); q = u % 1 } else if (p === 'a') { const u = e.f * .6; a = HLD[floor(u) % 6]; b = HLD[(floor(u) + 1) % 6]; q = u % 1 }
  else if (p === 'h') { a = 9; b = 23; q = low ? 0 : .5 + .5 * sin(T * 9) } else a = p === 'd' || p === 'c' ? 7 : p === 'j' ? 10 : p === 'l' ? 11 : 6;
  if (e.pz !== p) { e.pf = e.pz === undefined ? -1 : e.pl; e.pz = p; e.pt = T } e.pl = q > .5 ? b : a; const k = max(0, T - e.pt), z = low ? 0 : (p === 'c' || p === 'a' && k < .3 ? .05 : p === 'i' ? .022 : .035) * Math.exp(-k * 11) * cos(k * 30), y = e.y + 2 + (o.hov || 0), sq = { sx: 1 - z, sy: 1 + z }, lid = p === 'i' && e.k in LIDB && (T + LIDB[e.k]) % 4.3 < .13 ? 'bl_b_' + e.k : 0;
  if (o.w) return spr(n, a, e.x, y, { ...o, ...sq }); spr(n, a, e.x, y, { ...o, ...sq, lid }); if (q > .04) spr(n, b, e.x, y, { ...o, ...sq, lid, a: q }); if (k < .075 && e.pf >= 0 && !low) spr(n, e.pf, e.x, y, { ...o, a: 1 - k / .075 });
}
function drawBoss(e) {
  if (e.nm > 0 && !e.dying && !(e.ult > 0)) emblem(e); if (e.dv && !e.dying) diveArt(e);
  const c = BOSSES[e.k].c, n = 'b_' + e.k, t = e.f / 10, low = e.dying && e.t2 > .5; glow(c, e.x, e.y - 46, 78 + 6 * sin(t * 3), e.raged ? .5 : .32); shadow(e.x, lanes[e.lane] + 1, 46);
  const hov = e.k === 'dra' || e.k === 'dok' || e.wk ? -5 + sin(t * 2.4) * 3 : 0, m = META[n], f = low || e.ow > 0 ? 9 : e.dv && e.dv.t > .95 ? 7 : e.jt > .1 ? 10 : e.jt > 0 ? 11 : e.sh > 0 ? 6 + min(2, floor((1.2 - min(1.2, e.sh)) * 9)) : floor(t * 7) % 6, w = e.hit > .035 && T % .32 < .07 || e.dying && !low && floor(T * 20) % 3 === 0;
  if (e.raged && !e.dying) { aura(e.x, e.y + 2, 112 + 8 * sin(t * 5), [`rgba(${c},.3)`, `rgba(${c},.34)`, 'rgba(255,255,255,.2)']); if (n === 'b_aday') { for (let i = 0; i < 2; i++) if (Math.random() < .4) parts.push({ x: e.x + rnd(-30, 30), y: e.y - rnd(4, 60), vx: 0, vy: -rnd(40, 90), t: 0, d: .6, c: pick([c, RED]), z: rnd(2, 4), g: -20 }) } else embers(e.x, e.y, c); glow(RED, e.x, e.y - 46, 90, .35) }
  if (e.armor > 0) { g.strokeStyle = `rgba(255,255,255,${.5 + .4 * sin(T * 16)})`; g.lineWidth = 3; g.beginPath(); g.ellipse(e.x, e.y - 44, 46, 54, 0, 0, 7); g.stroke() }
  if (e.dv && e.dv.t > .95) for (let i = 1; i < 5; i++) spr(n, 7, e.x + i * 22, e.y, { k: BK, a: .18, w: `rgb(${c})` });
  const O = { hov, w: w ? 1 : 0, rot: low ? .12 : e.k === 'aday' && !e.dying && !(e.sh > 0) ? sin(T * PI / BT / 2) * .035 : e.dv && e.dv.t > .95 ? -.35 : e.jt > 0 ? sin(e.jt * 7) * .08 : 0, k: BK }; if (m[7]) bossPose7(e, n, low, O); else if (m[2] > 12) bossPose(e, n, low, O); else spr(n, f, e.x, e.y + 2 + hov, O);
}
function crate(x, y, chute, bad, k) { // small on purpose: a thin ring and a twinkle make it easy to find without hiding the fight
  if (chute) { g.save(); g.translate(x, y - 9); g.scale(.6, .6); g.strokeStyle = INK; g.lineWidth = 1.4; g.beginPath(); for (const a of [-15, -5, 5, 15]) { g.moveTo(a * .4, 0); g.lineTo(a, -22) } g.stroke(); g.fillStyle = bad ? '#3b2b4e' : '#fff'; g.lineWidth = 2.4; g.beginPath(); g.arc(0, -22, 17, PI, 0); g.quadraticCurveTo(11, -27, 5.6, -22); g.quadraticCurveTo(0, -27, -5.6, -22); g.quadraticCurveTo(-11, -27, -17, -22); g.fill(); g.stroke(); g.fillStyle = '#d8123c'; g.beginPath(); g.moveTo(-6, -23); g.quadraticCurveTo(-6, -36, 0, -38.5); g.quadraticCurveTo(6, -36, 6, -23); g.quadraticCurveTo(0, -27, -6, -23); g.fill(); g.restore() }
  const c = bad ? RED : ITEM[k][0], p = (T * .9 + x * .004) % 1; glow(c, x, y, 17, bad ? .35 + .25 * sin(T * 14) : .4);
  g.strokeStyle = `rgba(${c},${.55 * (1 - p)})`; g.lineWidth = 1.3; g.beginPath(); g.arc(x, y, 11 + p * 6, 0, 7); g.stroke();
  spr('it_' + (bad ? 'bomb' : k), 0, x, y, { mid: 1, k: (k === 'dheart' ? .84 : ITK) * (1 + .04 * sin(T * 5 + x * .02)), rot: chute ? sin(T * 3 + x) * .1 : 0 });
  if (!bad) { const a = abs(sin(T * 2.6 + x * .01)); g.save(); g.translate(x + 8, y - 8); g.fillStyle = `rgba(255,255,255,${a})`; starP(3.6 * a + .4, 4, .28); g.fill(); g.restore() }
}
const ITK = .64; // item pictures are 36 units tall, shown at about 23
const disc = (x, y, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, max(0, r), 0, 7); g.fill() };
const starP = (r, n = 4, q = .36) => { g.beginPath(); for (let i = 0; i < n * 2; i++) { const a = i * PI / n, k = i % 2 ? r * q : r; g.lineTo(sin(a) * k, -cos(a) * k) } g.closePath() };
// the danger sign: a small red and yellow triangle next to Shall, on each level that is about to be hit. It pulses softly, no blinking
const DANGER = { omen: 1, line: 1, warn: 1, aim: 1, rune: 1, hammer: 1, back: 1 }; let signPic = null;
function sign(a = '#e3122f', b = '#ffd21f') {
  const c = document.createElement('canvas'); c.width = c.height = 192; const x = c.getContext('2d'), tri = r => { x.beginPath(); x.moveTo(0, -r); x.lineTo(r * .98, r * .74); x.lineTo(-r * .98, r * .74); x.closePath() }; x.translate(96, 104); x.lineJoin = 'round';
  tri(62); x.strokeStyle = INK; x.lineWidth = 44; x.stroke(); x.strokeStyle = a; x.lineWidth = 28; x.stroke(); x.fillStyle = a; x.fill(); tri(40); x.strokeStyle = x.fillStyle = b; x.lineWidth = 12; x.stroke(); x.fill();
  x.fillStyle = INK; x.beginPath(); x.moveTo(-9, -33); x.quadraticCurveTo(0, -40, 9, -33); x.lineTo(5, 8); x.lineTo(-5, 8); x.closePath(); x.fill(); x.beginPath(); x.arc(0, 21, 7.5, 0, 7); x.fill(); return c;
}
function danger() {
  signPic ||= sign(); const s = calm ? 1 : sin(T * 8);
  for (const l of three) for (const side of [0, 1]) {
    let m = null; for (const t of tel) if (DANGER[t.kind] && t.y === l && t.t >= 0 && !(t.from && t.from.dying) && (t.kind === 'back' || t.left ? 1 : 0) === side && (!m || t.t > m.t)) m = t; if (!m) continue;
    const z = 23 * (.7 + .3 * ease(m.t * 7)), x = side ? max(16, PX - 44) : PX + 52, y = lanes[l] - 28; g.globalAlpha = min(1, m.t * 9) * (.86 + .14 * s); g.drawImage(signPic, x - z / 2, y - z / 2, z, z); g.globalAlpha = 1;
  }
}
// ---------- the normal boss skills, drawn: every boss strikes in a way of their own ----------
// Pictures only: when and where a skill hurts is decided in the attack list and in step().
let dec = []; // short scenes that cannot hurt anyone: flashes, cracks, falling bits
const show1 = (k, o, d = .45) => { if (dec.length < 36) dec.push({ k, t: 0, d, s: rnd(9), ...o }) }, has = n => IMG['x_' + n + '.webp'];
const feather = (x, y, r, c = '#1c1630', z = 9) => { g.save(); g.translate(x, y); g.rotate(r); g.fillStyle = c; g.beginPath(); g.moveTo(-z, 0); g.quadraticCurveTo(-z * .2, -z * .5, z, 0); g.quadraticCurveTo(-z * .2, z * .34, -z, 0); g.fill(); g.strokeStyle = 'rgba(160,145,215,.9)'; g.lineWidth = .9; g.beginPath(); g.moveTo(-z * 1.25, 0); g.lineTo(z * .8, 0); g.stroke(); g.restore() };
// a stream of one picture racing along a level, tips to the left
function flow(n, x, y, w, r, o = {}) { const st = w * (o.gap || .6), off = T * (o.v || 520) % st, f = x - (x + 50) * r; g.save(); g.beginPath(); g.rect(-20, y - 70, x + 20, 140); g.clip(); for (let X = f - off + st * Math.ceil((x - f + st) / st), i = 0; X > f - st; X -= st, i++) if (X < x + 8) pic(n, X, y + sin(X * .05 + T * 9) * (o.wob || 0), w, { ax: 0, a: o.a ?? 1, sy: (o.sy || 1) * (1 + (jit(i) - .5) * .14), fy: o.flip && i % 2, rot: o.rot || 0 }); g.restore() }
const streaks = (x, y, h, c, n, r = 1) => { g.lineCap = 'round'; for (let i = 0; i < n; i++) { const q = (hs(i, 3) + T * (2.2 + hs(i))) % 1, X = x * (1 - q); if (X < x * (1 - r)) continue; g.strokeStyle = i % 3 ? `rgba(${c},.9)` : '#fff'; g.lineWidth = 1 + 1.6 * hs(i, 5); g.beginPath(); g.moveTo(X, y + (hs(i, 7) - .5) * h * 2); g.lineTo(X + 26 + 34 * hs(i, 9), y + (hs(i, 7) - .5) * h * 2); g.stroke() } };
const brush = (x, y, r, h, c, a = .5) => { const f = x * (1 - r) - 12, bn = 'be_' + hue(c, 1); if (IMG['y_' + bn + '.webp']) { g.save(); g.beginPath(); g.rect(f, y - 60, x - f + 8, 120); g.clip(); g.globalAlpha *= .3 + a * .62; reel(bn, T * 22, x, y, max(260, x * .75), { ax: 0, h: h * 3.1, fx: 1 }); reel(bn, T * 22 + 3, x - max(260, x * .75) * .96, y, max(260, x * .75), { ax: 0, h: h * 3.1, fx: 1 }); g.restore(); return } reel(bn, 0, 0, 0, 1); for (const [k, col] of [[1, `rgba(12,6,32,${a})`], [.72, `rgba(${c},${a * .75})`]]) { g.fillStyle = col; g.beginPath(); g.moveTo(x, y); for (const s of [-1, 1]) for (let j = 0; j <= 12; j++) { const i = s < 0 ? j : 12 - j; g.lineTo(x + (f - x) * i / 12, y + s * h * k * (.55 + .45 * sin(i / 12 * PI)) * (.8 + .4 * jit(i + s * 20 + 50))) } g.closePath(); g.fill() } }; // a dry brush stroke, so the bright shapes on it stand out
const thunder = (x, y, f, h, c, w, s) => { const P = [], n = 11; for (let i = 0; i <= n; i++) P.push([x + (f - x) * i / n, y + (i % n ? (jit0(i * 5 + s * 23) - .5) * h : 0)]); g.lineJoin = 'miter'; g.lineCap = 'butt'; for (const [k, col] of [[w + 4, tone(c, .3)], [w, `rgb(${c})`], [w * .42, '#fff']]) { g.strokeStyle = col; g.lineWidth = k; g.beginPath(); for (const [u, v] of P) g.lineTo(u, v); if (k < w * 3) for (let i = 2; i < n; i += 3) { const [u, v] = P[i], e = jit0(i + s * 9) < .5 ? -1 : 1; g.moveTo(u, v); g.lineTo(u - 13, v + e * h * .36); g.lineTo(u - 9, v + e * h * .4); g.lineTo(u - 25, v + e * h * .74) } g.stroke() } };
// one strike down a level. x: where it starts, y: middle of the level, r: how far it has come (0 to 1), c: colour
const STRIKE = {
  prin(x, y, r, c) { brush(x, y, r, 30, c === YE ? '255,196,60' : '190,40,110'); if (c === YE) { flow('f_sword', x, y - 13, 104, r, { gap: .95, v: 620 }); flow('f_sword', x, y + 13, 104, r, { gap: .95, v: 480 }); streaks(x, y, 26, '255,232,150', 9, r) } else { flow('f_vine', x, y, 172, r, { gap: .58, v: 430, wob: 4 }); for (let i = 0; i < 13; i++) { const q = (T * 1.5 + hs(i)) % 1; if (q < r) petal(x * (1 - q), y + (hs(i, 2) - .5) * 58, 3.4 + 3 * hs(i, 4), T * 8 + i, i % 3 ? '#ff6aa8' : '#ffd9e8') } } },
  gold(x, y, r, c) { const F = y + 28; brush(x, y + 6, r, 22, c, .45); for (let i = 0; i < x / 15; i++) { const X = x - i * 15; if (X < x * (1 - r)) break; const h = (22 + 30 * hs(i, 4)) * (.8 + .3 * jit(i)); inkPoly([[X - 8, F + 3], [X - 11, F - h], [X + 9, F + 3]], i % 2 ? '#c98a2a' : '#ffd34d'); g.fillStyle = '#fff6c8'; g.beginPath(); g.moveTo(X - 3, F + 1); g.lineTo(X - 11, F - h); g.lineTo(X + 2, F + 1); g.fill() } streaks(x, y, 24, '255,226,130', 10, r) },
  evilos(x, y, r) { brush(x, y, r, 28, '255,120,40'); flow('f_slug', x, y - 12, 78, r, { gap: 1.05, v: 900 }); flow('f_slug', x, y + 12, 78, r, { gap: 1.05, v: 760 }); streaks(x, y, 30, '255,190,110', 14, r) },
  main(x, y, r) { brush(x, y, r, 30, '150,70,240'); flow('f_serp', x, y - 9, 138, r, { gap: .74, v: 420, wob: 5 }); flow('f_serp', x, y + 12, 118, r, { gap: .8, v: 330, wob: 5 }); streaks(x, y, 26, '205,130,255', 8, r) },
  kaleb(x, y, r, c) { brush(x, y, r, 30, c); for (let i = 0; i < 6; i++) { const q = (T * 1.7 + i / 6) % 1, X = x * (1 - q); if (q > r) continue; g.save(); g.translate(X + 10, y); g.rotate(PI / 2); pic('e_pillar', 0, 0, 46, { ay: .98, rot: 0, sy: 1.1 + .3 * jit(i), fx: tw % 2 }); g.restore(); pic('u_mask', X + 6, y + sin(T * 12 + i) * 3, 34, { rot: -.14 + sin(T * 9 + i) * .14 }) } streaks(x, y, 28, c, 9, r) },
  aur(x, y, r, c) { const f = x - (x + 20) * r; brush(x, y, r, 30, c, .55); thunder(x, y - 6, f, 34, c, 3, 1); thunder(x, y + 6, f, 34, '190,235,255', 2.4, 2); thunder(x, y, f, 30, c, 8, 3); pic('clock', x + 2, y, 62, { rot: -T * 7 }); streaks(x, y, 28, c, 8, r) },
  math(x, y, r, c) { const n = floor(x / 8), f = x * (1 - r); for (const [k, col] of [[1.16, INK], [1, `rgb(${c})`], [.66, '#b6ffd9'], [.34, '#fff']]) { g.fillStyle = col; g.beginPath(); for (const u of [-1, 1]) for (let j = 0; j <= n; j++) { const i = u < 0 ? j : n - j, X = max(f, x * i / n), h = (i % 2 ? 34 : 9) * (.35 + .65 * abs(sin(i * .25 + T * 15))) * (.65 + .5 * jit(i + (u < 0 ? 0 : 60))); g.lineTo(X, y + u * h * k) } g.closePath(); g.fill() } for (let i = 0; i < 5; i++) { const q = (T * 1.3 + i / 5) % 1; if (q < r) pic('f_note', x * (1 - q), y - 6 + sin(q * 14 + i) * 16, 26, { rot: sin(T * 6 + i) * .4 }) } },
  nyx(x, y, r, c) { brush(x, y, r, 30, '90,220,185'); for (let i = 0; i < 4; i++) { const q = (T * 1.9 + i / 4) % 1, X = x * (1 - q), a = -T * 26 - i; if (q > r) continue; crescent(X, y, 27, a, a + 2.2, 9, '120,255,214', .9); crescent(X, y, 27, a + PI, a + PI + 2.2, 9, '232,255,250', .8); pic('u_nyx', X, y, 52, { rot: a }) } streaks(x, y, 28, '150,255,220', 11, r) },
  dok(x, y, r, c) { const red = c === RED, gr = c === '150,220,60'; brush(x, y, r, 32, red ? '200,20,60' : gr ? '110,190,40' : '120,120,200', .62); if (gr) { flow('f_smoke', x, y, 84, r, { gap: .6, v: 260, sy: .8, a: .9 }); flow('e_smoke', x, y + 8, 60, r, { gap: .75, v: 420, sy: .7, a: .9 }) } for (let i = 0; i < 7; i++) { const q0 = i / 7, X = x * (.93 - q0 * .95), k = (T * 5 + hs(i) * 3) % 1; if (q0 > r) break; g.save(); g.translate(X, y); g.rotate((i % 2 ? .5 : -.5) + hs(i, floor(T * 5 + hs(i) * 3)) * .5 - .25); for (const [w, col] of [[7, INK], [4.4, `rgb(${c})`], [2, '#fff']]) { const l = 48 * min(1, k * 4); g.fillStyle = col; g.globalAlpha = min(1, (1 - k) * 2.4); g.beginPath(); g.moveTo(-l, 0); g.lineTo(0, -w * .7); g.lineTo(l, 0); g.lineTo(0, w * .7); g.fill() } g.restore() } for (let i = 0; i < 10; i++) { const q = (T * 1.8 + hs(i)) % 1; if (q < r) feather(x * (1 - q), y + (hs(i, 2) - .5) * 56, T * 9 + i, i % 4 ? '#1c1630' : '#8a1228') } },
  dra(x, y, r, c) { const vi = c !== GR; g.save(); g.globalCompositeOperation = 'lighter'; for (let k = 0; k < 3; k++) { g.fillStyle = `rgba(${vi ? ['150,80,255', '90,120,255', '255,120,230'][k] : ['70,255,190', '80,200,255', '170,120,255'][k]},.3)`; g.beginPath(); for (let i = 0; i <= 14; i++) { const X = x - (x + 12) * r * i / 14; g.lineTo(X, y - 24 - k * 5 + sin(i * .8 + T * 6 + k * 2) * 8) } for (let i = 14; i >= 0; i--) { const X = x - (x + 12) * r * i / 14; g.lineTo(X, y + 20 + k * 3 + sin(i * .7 + T * 5 + k) * 7) } g.fill() } g.restore(); if (vi) for (let i = 0; i < 7; i++) { const q = (T * 2 + i / 7) % 1, X = x * (1 - q), Y = y + (hs(i, 3) - .5) * 40; if (q > r) continue; g.save(); g.translate(X, Y); comet(46, 7, '190,130,255'); g.rotate(T * 9 + i); g.strokeStyle = INK; g.lineWidth = 3; starP(13, 4, .34); g.stroke(); g.fillStyle = '#e4c8ff'; g.fill(); g.fillStyle = '#fff'; starP(7, 4, .34); g.fill(); g.restore() } else { flow('f_ice', x, y, 156, r, { gap: .62, v: 560 }); for (let i = 0; i < 5; i++) { const q = (T * .9 + i / 5) % 1; if (q < r) flake(x * (1 - q), y + (i % 2 ? 24 : -24), 7, T * 4 + i, 1.5, '#eaffff') } } streaks(x, y, 28, c, 7, r) },
};
function laserArt(t, c) { const k = t.from.k, x = t.from.x - 30, y = lanes[t.y] - 28, r = min(1, t.t / .08), S2 = STRIKE[k] || STRIKE.aur, z = clamp((t.d - t.t) / .07, .04, 1); g.save(); g.translate(0, y * (1 - z)); g.scale(1, z); S2(x, y, r, c, t); g.restore(); glow(c, x, y, 52, z); g.save(); g.translate(x + 4, y); g.rotate(T * 7); g.scale(z, z); g.strokeStyle = tone(c, .35); g.lineWidth = 3; starP(25 + 6 * jit(2), 6, .42); g.stroke(); g.fillStyle = `rgb(${c})`; g.fill(); g.fillStyle = '#fff'; starP(15, 6, .42); g.fill(); g.restore() }
const comet = (l, w, c, a = 1) => { // tail of a shot, pointing right from the origin: three tongues of light that flicker
  g.save(); g.globalAlpha *= a; const tongue = (k, z, col, o) => { const e = l * k, b = (jit(z * 9 + o) - .5) * w * .9; g.fillStyle = col; g.beginPath(); g.moveTo(0, -w * z * .5); g.bezierCurveTo(e * .35, -w * z * .62, e * .6, b - w * z * .1, e, b + o); g.bezierCurveTo(e * .55, b + w * z * .22, e * .35, w * z * .6, 0, w * z * .5); g.arc(0, 0, w * z * .5, PI / 2, PI * 1.5); g.fill() };
  tongue(1.02, 1.22, tone(c, .45), 0); tongue(.72, 1.12, tone(c, .7), w * .5); tongue(.94, .98, `rgb(${c})`, 0); tongue(.62, .62, tone(c, 2.2), -w * .12); tongue(.4, .36, '#fff', 0); g.restore();
};
// mist that stays on a level: a nest of cursed serpents, or boiling poison
function cloudArt(t, c) {
  const F = lanes[t.y], k = min(1, t.t * 3, (t.d - t.t) * 3), G = g.createLinearGradient(0, F - 56, 0, F); G.addColorStop(0, `rgba(${c},0)`); G.addColorStop(1, `rgba(${c},${.5 * k})`); g.fillStyle = G; g.fillRect(-9, F - 56, W + 18, 58);
  if (boss?.k === 'main') { const n = Math.ceil(W / 78); for (let i = 0; i < n; i++) { const x = (i + .5) * W / n; sigil(x, F - 2, 34 * k, c, .85, .28, i % 2 ? 2.4 : -2.4); const u = (T * .8 + i * .37) % 1; g.save(); g.beginPath(); g.rect(x - 40, F - 90, 80, 91); g.clip(); pic('u_main', x + 3, F + 10 + 56 * (1 - k) - 5 * sin(T * 4 + i), 56, { ay: 1, rot: sin(T * 5 + i * 2) * .13, a: .95 }); g.restore(); for (let j = 0; j < 3; j++) { const v = (u + j / 3) % 1; petal(x + sin(v * 7 + i + j) * 22, F - 62 * v, 5 * (1 - v) * k, -PI / 2 + sin(v * 9), `rgba(${j ? c : '235,205,255'},${1 - v})`) } } }
  else { // violet at the back, green in front, rolling against each other, with little skulls coming up
    for (const [st, v, n0, dy, a, z0] of [[74, 20, 'f_smoke', 2, .82, 150], [70, -28, 'e_smoke', 5, .88, 128]]) { const n = Math.ceil((W + 60) / st), L = n * st; for (let i = 0; i < n; i++) { const x = ((i * st + T * v) % L + L) % L - 30, b = sin(T * 3 + i * 2.3); pic(n0, x, F + dy, z0 * (1 + .1 * b) * k, { ay: 1, fx: i % 2, sy: (.74 + .1 * b) * k + .06, rot: b * .05, a: a * k }) } }
    for (let i = 0; i < 7; i++) { const u = (T * .55 + hs(i)) % 1, x = hs(i, 2 + floor(T * .55 + hs(i))) * W; skull(x + sin(u * 9) * 5, F - 12 - 46 * u, (5 + 3 * hs(i, 4)) * k * min(1, (1 - u) * 3), '#f2ffd0') } for (let i = 0; i < 8; i++) { const u = (T * .9 + hs(i, 5)) % 1; ring1(hs(i, 6) * W, F - 6 - 50 * u, (2 + 4 * hs(i, 4)) * k, 1.6 * (1 - u), '#eaff9a') } }
}
const skull = (x, y, r, c) => { if (r < .8) return; g.save(); g.translate(x, y); g.fillStyle = c; g.strokeStyle = INK; g.lineWidth = 1.6; g.beginPath(); g.arc(0, 0, r, PI * .8, PI * 2.2); g.lineTo(r * .5, r * 1.25); g.lineTo(-r * .5, r * 1.25); g.closePath(); g.stroke(); g.fill(); disc(-r * .4, r * .1, r * .3, INK); disc(r * .4, r * .1, r * .3, INK); g.fillRect(-r * .1, r * .75, r * .2, r * .5); g.restore() };
// what a warning looks like at its source: small, next to the boss or at the edge, never over the fight
function omenArt(t, q, c) {
  const y = lanes[t.y] - 28, F = lanes[t.y];
  if (t.kind === 'line' && t.from.k) { const x = t.from.x - 44, z = ease(q * 1.6); glow(c, x, y, 30 * z, .7); g.lineCap = 'round'; for (let i = 0; i < 9; i++) { const u = (T * 2.4 + hs(i)) % 1, a = hs(i, 2) * 6.3, R = 34 * (1 - u); g.strokeStyle = i % 2 ? `rgba(${c},${u * z})` : `rgba(255,255,255,${u * z})`; g.lineWidth = 1.7; g.beginPath(); g.moveTo(x + cos(a) * R, y + sin(a) * R); g.lineTo(x + cos(a) * (R + 9), y + sin(a) * (R + 9)); g.stroke() } g.save(); g.translate(x, y); g.rotate(T * 5); g.fillStyle = `rgb(${c})`; starP(11 * z + 2 * jit(3), 4, .3); g.fill(); g.fillStyle = '#fff'; starP(6.5 * z, 4, .3); g.fill(); g.restore() }
  else if (t.kind === 'line') { const k = ease(q * 1.3); for (let i = 0; i < 7; i++) { const x = W - (i + .5) * W / 7; if (x < W * (1 - k * 1.2)) break; if (boss?.k === 'main') sigil(x, F - 2, 19 * k, c, .5, .26, 2); else pic('e_smoke', x, F + 4, 24 * k, { ay: 1, sy: .5 + .08 * sin(T * 8 + i), sx: 1.4, a: .75 }) } }
  else if (t.kind === 'back') { const k = ease(q * 2); sigil(5, y, 25 * k, c, .95, 1, 3); glow(c, 5, y, 34 * k, .7) }
  else if (t.kind === 'warn' && !t.left && boss && phase === 'boss' && !(boss.dv && boss.dv.l === t.y && boss.dv.t < 1.4)) { const k = ease(q * 1.8); g.save(); g.translate(W - 5, y); g.scale(.42, 1); sigil(0, 0, 35 * k, c, .95, 1, 3); g.restore(); glow(c, W - 5, y, 38 * k, .7) }
}
function aimArt(t, q) { // the hunter's eye closes in
  const y = lanes[t.y] - 28, r = 42 - 24 * ease(q); g.save(); g.translate(PX, y); g.lineCap = 'round'; for (const [w, col] of [[4.6, INK], [2.2, `rgb(${OR})`]]) { g.strokeStyle = col; g.lineWidth = w; g.save(); g.rotate(T * 2.6); for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(0, 0, r, i * PI / 2 + .25, i * PI / 2 + 1.3); g.stroke() } g.restore(); g.save(); g.rotate(-T * 1.7); for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(r * .62, 0); g.lineTo(r * 1.32, 0); g.stroke(); g.rotate(PI * 2 / 3) } g.restore() } const f = tw % 2 && q > .7; g.fillStyle = f ? '#fff' : '#ff3048'; starP(5.5, 4, .3); g.fill(); g.restore();
}
function hammerArt(t, q) { // judgement from above: a shaft of light, then the golden hammer
  const x = PX + 12, F = lanes[t.y] + 3, f = q < .7 ? 0 : ((q - .7) / .3) ** 2, k = ease(q * 2.4), w = 10 + 26 * q, G = g.createLinearGradient(x - w, 0, x + w, 0); G.addColorStop(0, 'rgba(255,205,70,0)'); G.addColorStop(.5, `rgba(255,240,180,${.42 * k})`); G.addColorStop(1, 'rgba(255,205,70,0)'); g.fillStyle = G; g.fillRect(x - w, F - 118, w * 2, 118); g.globalAlpha = .5 * k; g.fillStyle = INK; g.beginPath(); g.ellipse(x, F - 2, 12 + 20 * q, 2.5 + 2 * q, 0, 0, 7); g.fill(); g.globalAlpha = 1;
  if (f > 0) { g.fillStyle = 'rgba(255,248,205,.85)'; for (let i = 0; i < 5; i++) g.fillRect(x - 26 + i * 13, F - 128 - 20 * hs(i) + 60 * f, 1.8, 46) } pic('u_gold', x, F - 78 * (1 - f) - 8 * (1 - k), 76, { ay: 1, a: k, rot: (1 - f) * .62 * k });
}
const DEC = {
  // the hammer has landed: the floor breaks
  bonk(f, q, b) { const o = 1 - max(0, q - .5) * 2, F = f.y; g.globalAlpha = o; for (let i = -5; i <= 5; i++) { if (!i) continue; const X = f.x + i * 13 + hs(i, f.s) * 5, u = pop((b - abs(i) * .014) / .07) * (b > abs(i) * .014 ? 1 : 0), h = (32 - abs(i) * 4) * u; if (h > 1) { inkPoly([[X - 7, F + 3], [X + i * 1.6, F - h], [X + 8, F + 3]], i % 2 ? '#8a5a34' : '#c98a42', 2); g.fillStyle = '#ffe28a'; g.beginPath(); g.moveTo(X - 2, F + 2); g.lineTo(X + i * 1.6, F - h); g.lineTo(X + 2, F + 2); g.fill() } } if (b < .3) pic('u_gold', f.x, F + 2, 76, { ay: 1, a: b < .16 ? 1 : 1 - (b - .16) / .14, rot: (jit(1) - .5) * .06 }); ring1(f.x, F - 4, 16 + 260 * b, 9 * (1 - b * 3), 'rgba(255,240,180,.95)', .2); ring1(f.x, F - 16, 12 + 180 * b, 7 * (1 - b * 4), '#fff', .8); spark(f.x, F - 6, 14, '255,214,90', b, 230, f.s) },
  // what is left of a strike
  aft(f, q, b) { const k = f.b; g.globalAlpha = 1 - q; for (let i = 0; i < 15; i++) { const X = f.x * (i + hs(i, f.s)) / 15, u = hs(i, f.s + 2), Y = f.y + (hs(i, 4) - .5) * 34 + (k === 'dok' || k === 'prin' ? 30 : 90) * b * b * 3 - 40 * u * b, r = i + b * 9 * (u - .5) * 2; if (k === 'prin') petal(X - 40 * b, Y, 4 + 3 * u, r + b * 6, i % 3 ? '#ff6aa8' : '#ffd9e8'); else if (k === 'dok') feather(X, Y, r, i % 4 ? '#1c1630' : '#8a1228'); else if (k === 'dra') { g.save(); g.translate(X, Y); g.rotate(r); const z = 3 + 6 * u; inkPoly([[-z * .4, z * .6], [0, -z], [z * .5, z * .4]], i % 3 ? '#8feaff' : '#fff', 1.3); g.restore() } else if (k === 'aur') { if (i % 5 === 0 && b < .16) bolt(X, f.y - 20, X + 10, f.y + 22, 16, `rgb(${f.c})`, 1.6); else disc(X, Y, 1.4 + 1.6 * u, i % 2 ? `rgb(${f.c})` : '#fff') } else { g.save(); g.translate(X, Y); g.rotate(r); g.fillStyle = i % 3 ? `rgb(${f.c})` : '#fff'; starP(3 + 4 * u, 4, .3); g.fill(); g.restore() } } },
  // a shot leaves
  muz(f, q) { g.save(); g.translate(f.x, f.y); g.rotate(f.s); g.fillStyle = `rgba(${f.c},${1 - q})`; starP(17 * (.6 + q), 5, .34); g.fill(); g.fillStyle = `rgba(255,255,255,${1 - q})`; starP(9 * (.6 + q), 5, .34); g.fill(); g.restore() },
  // gone, and somewhere else at once
  blink(f, q) { const n = 'b_' + f.b; spr(n, 6, f.x, f.y + 2, { k: BK, a: .55 * (1 - q), w: `rgb(${f.c})` }); g.globalAlpha = 1 - q; for (let i = 0; i < 6; i++) { g.fillStyle = i % 2 ? '#fff' : `rgb(${f.c})`; g.fillRect(f.x - 30 + i * 11, f.y - 92 + 20 * hs(i, f.s) - 30 * q, 1.8, 50 + 30 * q) } g.globalAlpha = 1; crescent(f.x, f.y - 44, 46, f.s, f.s + 2.6 * ease(q * 2), 13 * (1 - q), f.c) },
  // the black hole falls in on itself
  nova(f, q, b) { const k = f.n / 20, R = (60 + 70 * k); if (b < .1) { disc(f.x, f.y, 30 * (1 - b * 8), '#fff'); for (let i = 0; i < 12; i++) { const a = i * PI / 6 + f.s, r = 150 * (1 - b * 9); g.strokeStyle = '#c8ffe6'; g.lineWidth = 2; g.beginPath(); g.moveTo(f.x + cos(a) * r, f.y + sin(a) * r); g.lineTo(f.x + cos(a) * (r + 30), f.y + sin(a) * (r + 30)); g.stroke() } return } const u = (b - .1) / (f.d - .1), o = 1 - u; glow(GR, f.x, f.y, R * 2, o); g.globalAlpha = min(1, o * 1.6); if (!reel('jade', u * 12, f.x, f.y, R * 3.7, { once: 1, rot: f.s })) for (const [z, col] of [[1.1, INK], [1, '#12a86c'], [.74, '#4dffb4'], [.46, '#fff']]) { g.save(); g.translate(f.x, f.y); g.rotate(f.s + z); g.fillStyle = col; g.beginPath(); for (let i = 0; i < 26; i++) { const a = i * PI / 13, r = R * z * ease(u * 3) * (i % 2 ? .55 : .85 + .35 * hs(i, f.s)) * (1 - u * .35); g.lineTo(cos(a) * r, sin(a) * r) } g.fill(); g.restore() } g.globalAlpha = 1; ring1(f.x, f.y, 40 + 330 * u, 13 * o, 'rgba(170,255,215,.95)', .7); ring1(f.x, f.y, 20 + 230 * u, 7 * o, '#fff', .8); for (let i = 0; i < 6; i++) { const a = i * 1.05 + f.s; crescent(f.x + cos(a) * R * u, f.y + sin(a) * R * u, 38, a, a + 1.7, 9 * o, '110,255,190') } },
  // the iron hand closes
  grip(f, q, b) { const u = min(1, b / .12), o = 1 - max(0, q - .55) / .45; glow(GR, f.x, f.y, 90, o); for (let i = 0; i < 5; i++) { const a = -PI * (.12 + i * .19), R = 86 - 52 * u; g.globalAlpha = o; crescent(f.x + cos(a) * R * .6, f.y + sin(a) * R * .6, 40, a - 1.1, a + 1.1, 15, i % 2 ? '70,220,150' : '200,215,235') } g.globalAlpha = 1; if (b > .1) reel('jade', (b - .1) * 24, f.x, f.y, 190, { once: 1, rot: f.s }); if (b > .1) { ring1(f.x, f.y, 20 + 260 * (b - .1), 11 * (1 - q), '#caffea', .85); spark(f.x, f.y, 18, '125,255,200', b - .1, 280, f.s); for (let i = 0; i < 3; i++) bolt(f.x, f.y, f.x + cos(i * 2.1 + f.s) * 80, f.y + sin(i * 2.1 + f.s) * 62, 30, '#b8ffe0', 1.8 * o) } },
};
function drawDec() { for (const f of dec) { g.save(); if (boss && ZC[boss.k] && (f.k === 'slam' || f.k === 'crys' || f.k === 'toll')) tear(boss.k, f.x, f.y, f.t, clamp((1 - f.t / f.d) * 2.4, 0, 1)); DEC[f.k](f, f.t / f.d, f.t); g.restore() } }
// a named skill begins: the boss's own emblem rises behind them for a moment
function emblem(e) { const q = 1.5 - e.nm, k = pop(q * 3.4), o = min(1, e.nm * 2.2), c = bc(e), y = e.y - 50; glow(c, e.x, y, 105 * k, .6 * o); g.save(); g.translate(e.x, y); g.rotate(-.12); for (let i = 0; i < 15; i++) { const a = i * PI * 2 / 15 + .2 * jit(i), R = (64 + 34 * hs(i, 2)) * k; g.fillStyle = i % 3 ? `rgba(${c},${.5 * o})` : `rgba(255,255,255,${.6 * o})`; g.beginPath(); g.moveTo(cos(a - .05) * 34, sin(a - .05) * 34); g.lineTo(cos(a) * R, sin(a) * R); g.lineTo(cos(a + .05) * 34, sin(a + .05) * 34); g.fill() } g.restore(); if (ZC[e.k]) return crest(e, e.x, y, k, o); sigil(e.x, y, 62 * k, c, .6 * o, 1, 2.4); pic('u_' + e.k, e.x - 2, y - 6, 122 * k, { a: .72 * o }) }
function diveArt(e) { const d = e.dv, y = e.y - 40; if (d.t < .95) { const q = min(1, d.t * 1.6); glow(RED, e.x, y, 70 * q, .6); pic('e_raven', e.x + 6, y - 10, 150 * ease(q), { a: .55 * q, sy: 1 + .12 * sin(T * 16) }) } else if (d.t < 1.4) { for (let i = 3; i >= 0; i--) pic('e_raven', e.x + i * 24, y, 168, { a: i ? .18 : 1, sy: 1 + .14 * sin(T * 40) }); streaks(W, y, 30, '255,60,90', 16); for (let i = 0; i < 8; i++) feather(e.x + 40 + i * 22, y + (hs(i, tw) - .5) * 60, T * 8 + i, i % 3 ? '#1c1630' : '#8a1228') } }
function curseArt(e) { const o = min(1, B.curse * 2), y = e.y - 1; sigil(e.x, y, 48, '125,255,200', .8 * o, .28, 2.2); g.save(); g.globalCompositeOperation = 'lighter'; for (let i = 0; i < 14; i++) { const u = (T * (.7 + .3 * hs(i, 4)) + hs(i)) % 1, c = i % 2 ? '60,235,150' : '170,90,255', a = o * sin(u * PI) ** .7, z = (11 + 7 * hs(i, 6)) * (1 - .55 * u), x = e.x + (hs(i, 2) - .5) * 84 * (1 - .35 * u) + sin(u * 7 + i) * 4, Y = y - 6 - 78 * u; for (const [k, col] of [[1, `rgba(${c},${.55 * a})`], [.5, `rgba(235,255,245,${.6 * a})`]]) { g.fillStyle = col; g.beginPath(); g.moveTo(x + sin(u * 9 + i) * 3, Y - z * k); g.quadraticCurveTo(x + z * .5 * k, Y, x, Y + z * .45 * k); g.quadraticCurveTo(x - z * .5 * k, Y, x + sin(u * 9 + i) * 3, Y - z * k); g.fill() } } g.restore() } // the curse of Void Grasp: a circle with small flames, gone when it ends
function drawShot(b) {
  if (b.dx > 0) return; const r = b.r, c = `rgb(${b.c})`, k = phase === 'boss' && boss ? boss.k : '', a = atan2(b.vy, b.vx), v = hypot(b.vx, b.vy), z = pop(b.t * 7 + .25), fly = v > 20, back1 = cos(a) > .1; glow(b.c, b.x, b.y, r * 3.4, .7); g.save(); g.translate(b.x, b.y); g.lineJoin = 'round'; g.lineWidth = 2.2; g.strokeStyle = INK; g.fillStyle = c; const im = (n, w, o = {}) => pic(n, 0, 0, w * z, { ...o, sy: (o.sy || 1) * (back1 ? -1 : 1) }), turn = () => g.rotate(a + PI);
  if (b.hang) { const q = min(1, b.t * 3); g.save(); g.globalAlpha = .75; sigil(0, 0, 13 * q, b.c, 1, 1, 4); g.restore() }
  if (b.g === 'fly' && has('f_fly')) { g.save(); turn(); g.globalAlpha = .5; for (let i = 1; i < 5; i++) disc(i * 8, sin(b.t * 9 - i) * 4, 2.6 - i * .45, i % 2 ? '#fff' : c); g.restore(); pic('f_fly', 0, 0, 33 * z, { rot: -.35 + sin(b.t * 6) * .2, sx: .35 + .65 * abs(sin(b.t * 13)) }) }
  else if (b.g === 'cross' && has('f_cross')) { if (fly) { g.save(); turn(); comet(30, 6, '255,205,80', .7); g.restore() } g.rotate(b.t * 6); pic('f_cross', 0, 0, 20 * z * (r / 5)) }
  else if (b.g === 'slug' && has('f_slug')) { turn(); im('f_slug', 42 * (r / 5), { ax: .24, sy: 1.05 + .16 * jit(floor(b.x)) }) }
  else if (b.g === 'star' && k === 'prin' && has('f_sword')) { const q = fly ? a : atan2(P.y - 26 - b.y, PX - b.x); g.rotate(q + PI); if (fly) comet(44, 5, '255,170,210', .6); pic('f_sword', 0, 0, 46 * z, { ax: .2, sy: 1.15 }) }
  else if (b.g === 'star') { if (fly) { g.save(); turn(); comet(34, r * 1.5, b.c === CY ? '110,215,255' : b.c, .85); g.restore() } g.rotate(b.t * 5); put(spark4(b.c, 6, .34), r * 5.2) }
  else if (b.g === 'note' && has('f_note')) { g.save(); turn(); for (const u of [-5, 0, 5]) { g.strokeStyle = `rgba(190,255,220,${.75 - abs(u) * .05})`; g.lineWidth = 1.2; g.beginPath(); for (let i = 0; i < 7; i++) g.lineTo(6 + i * 5, u * (1 - i / 9) + sin(i * .9 - b.t * 18) * 2.4); g.stroke() } g.restore(); pic('f_note', 0, 0, 28 * z, { rot: sin(b.t * 9) * .28 }) }
  else if (b.g === 'rune') { if (fly) { g.save(); turn(); comet(28, r * 1.3, b.c, .75); g.restore() } g.save(); g.rotate(-b.t * 4); g.lineWidth = 1.5; g.strokeStyle = '#fff'; g.beginPath(); g.arc(0, 0, r * 2.1 * z, 0, 7); g.stroke(); g.restore(); g.rotate(b.t * 5); for (const o of [0, PI]) { g.save(); g.rotate(o); g.lineWidth = 2.6; g.strokeStyle = INK; starP(r * 2 * z, 3, .5); g.stroke(); g.restore() } for (const o of [0, PI]) { g.save(); g.rotate(o); starP(r * 2 * z, 3, .5); g.fill(); g.restore() } disc(0, 0, r * .8, '#fff') }
  else if (b.g === 'snake' && has('f_serp')) { turn(); im('f_serp', 56 * (r / 6), { ax: .15, sy: 1.15 + .28 * sin(b.t * 15), rot: sin(b.t * 11) * .1 }) }
  else if (b.g === 'crow' && has('f_crow')) { turn(); comet(30, 5, '255,70,110', .85); im('f_crow', 44, { ax: .3, sy: .95 + .35 * sin(b.t * 20) }) }
  else if (b.g === 'ball') { disc(0, 0, r + 2, INK); disc(0, 0, r, '#5a4c70'); disc(-r * .3, -r * .3, r * .3, '#cfc2e6') }
  else if (b.g === 'axe') { const q = -b.t * 18; crescent(0, 0, 22, q, q + 2, 7, b.c, .85); crescent(0, 0, 22, q + PI, q + PI + 2, 7, '235,255,250', .8); if (has('u_nyx')) pic('u_nyx', 0, 0, 46, { rot: q }); else { g.rotate(q); g.fillStyle = '#e6eaf6'; g.fillRect(-12, -5, 24, 10) } }
  else if (b.g === 'dragon' || b.g === 'heron') spirit(b);
  else if (WSHOT[b.g]) WSHOT[b.g](b, a, z, back1);
  else if (k === 'kaleb' && has('u_mask')) { if (fly) { g.save(); turn(); comet(32, 11, b.c, .85); g.restore() } pic('u_mask', 0, 0, 19 * z, { rot: sin(b.t * 7) * .3 }) }
  else if (k === 'aur') { if (fly) { g.save(); turn(); comet(28, r * 1.5, b.c, .8); g.restore() } disc(0, 0, r * 1.75 * z + 1.6, INK); disc(0, 0, r * 1.75 * z, '#fff'); const d = r * .5; disc(cos(a) * d, sin(a) * d, r * 1.1 * z, c); g.fillStyle = INK; g.beginPath(); g.ellipse(cos(a) * d, sin(a) * d, r * .3, r * .85, 0, 0, 7); g.fill(); disc(cos(a) * d - 1.4, sin(a) * d - 1.8, 1.3, '#fff') }
  else { if (fly) { g.save(); turn(); comet(r * 5.5, r * 1.9, b.c, .85); g.restore() } g.rotate(b.t * 2.4); put(orb(b.c), r * 3.5 * (1 + .06 * sin(b.t * 22))) }
  g.restore();
}
function spirit(b) { // patronus: a shining beast that crosses a whole level, with ribbons of light behind it
  const d = b.g === 'dragon', im = IMG['spirit_' + b.g + '.webp']; glow(b.c, 0, 0, 80, .5); for (let k = 0; k < 4; k++) { g.strokeStyle = `rgba(${k % 2 ? '255,255,255' : b.c},${.6 - k * .08})`; g.lineWidth = 5 - k; g.lineCap = 'round'; g.beginPath(); for (let i = 0; i < 14; i++) g.lineTo(18 + i * 12, (k - 1.5) * 9 + sin(i * .55 - b.t * 14 + k * 1.6) * (4 + i * 1.1)); g.stroke() }
  if (im) { const w = d ? 152 : 128, h = w * im.height / im.width; for (let i = 3; i >= 0; i--) { g.globalAlpha = i ? .16 : 1; g.save(); g.translate(i * 20, sin(b.t * 10 - i * .5) * 3); g.scale(-1, 1 + sin(b.t * 12 - i) * .08); g.drawImage(im, -w * .62, -h * .56, w, h); if (!i) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = .75; g.drawImage(im, -w * .62, -h * .56, w, h); g.globalCompositeOperation = 'source-over' } g.restore() } } g.globalAlpha = 1;
  for (let i = 0; i < 9; i++) { const u = (b.t * 1.8 + hs(i)) % 1, X = 10 + u * 150, Y = (hs(i, 2) - .5) * 60 + 14 * u; if (d) petal(X, Y, 6 * (1 - u), b.t * 6 + i, i % 2 ? '#fff' : `rgb(${b.c})`); else feather(X, Y, b.t * 5 + i, i % 2 ? '#fff' : '#bfffe6', 8 * (1 - u) + 1) } crescent(-34, 0, 34, PI * .72, PI * 1.28, 10, b.c, .8);
}
// ---------- the ultimate skills, drawn: every boss has a scene of their own ----------
// An act is one hit on one level. p runs from 0 to 1 while it builds up, b is the time in seconds since it struck (it hurts for the first .22), then it falls apart.
const hs = (i, s = 0) => { const v = sin(i * 91.7 + s * 47.3 + 3.1) * 9973.1; return v - floor(v) }, pop = q => { q = clamp(q, 0, 1) - 1; return 1 + 2.9 * q ** 3 + 1.9 * q * q };
const ring1 = (x, y, r, w, col, sq = 1) => { // a shock ring like a brush stroke: thick on one side, thin on the other, torn open in places
  if (r <= 0 || w <= 0) return; const n = min(30, 10 + (r / 9 | 0)); g.save(); g.translate(x, y); g.scale(1, sq); g.rotate(x * .7 + T * 2.6); const a0_ = g.globalAlpha; for (const [k, c2, o] of w > 3 ? [[1.9, col, .28], [1, col, 1], [.34, '#fff', .8]] : [[1, col, 1]]) { g.fillStyle = c2; g.globalAlpha = a0_ * o; for (const [a0, a1, m] of [[0, 2.7, 1], [2.85, 4.45, .6], [4.55, 6.2, .8]]) { g.beginPath(); for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n, q = r + sin(i / n * PI) * w * m * k * .6; g.lineTo(cos(a) * q, sin(a) * q) } for (let i = n; i >= 0; i--) { const a = a0 + (a1 - a0) * i / n, q = r - sin(i / n * PI) * w * m * k * .6; g.lineTo(cos(a) * q, sin(a) * q) } g.fill() } } g.restore() };
const inkPoly = (P, col, lw = 2.4) => { g.beginPath(); for (const [x, y] of P) g.lineTo(x, y); g.closePath(); g.strokeStyle = INK; g.lineWidth = lw; g.lineJoin = 'round'; g.stroke(); g.fillStyle = col; g.fill() };
function crescent(x, y, r, a0, a1, w, c, al = 1) { // a brush-like sword arc: ink edge, colour, white heart, thin at both ends
  g.save(); g.globalAlpha *= al; for (const [k, col] of [[1.3, tone(c, .3)], [1, `rgb(${c})`], [.62, tone(c, 2.2)], [.34, '#fff']]) { g.fillStyle = col; g.beginPath(); for (let i = 0; i <= 22; i++) { const t = i / 22, a = a0 + (a1 - a0) * t, q = r + sin(t * PI) * w * k * .5; g.lineTo(x + cos(a) * q, y + sin(a) * q) } for (let i = 22; i >= 0; i--) { const t = i / 22, a = a0 + (a1 - a0) * t, q = r - sin(t * PI) * w * k * .5; g.lineTo(x + cos(a) * q, y + sin(a) * q) } g.fill() } g.restore();
}
const petal = (x, y, s, r, col) => { g.save(); g.translate(x, y); g.rotate(r); g.scale(1, .35 + .65 * abs(sin(r * 1.7))); g.fillStyle = col; g.beginPath(); g.moveTo(-s, 0); g.quadraticCurveTo(-s * .2, -s * .9, s, -s * .15); g.lineTo(s * .7, 0); g.lineTo(s, s * .15); g.quadraticCurveTo(-s * .2, s * .9, -s, 0); g.fill(); g.restore() };
const flake = (x, y, r, a, lw, col) => { g.save(); g.translate(x, y); g.rotate(a); g.strokeStyle = col; g.lineWidth = lw; g.lineCap = 'round'; g.beginPath(); for (let i = 0; i < 6; i++) { g.rotate(PI / 3); g.moveTo(0, 0); g.lineTo(r, 0); for (const k of [.45, .72]) { g.moveTo(r * k, 0); g.lineTo(r * (k + .2), r * .2); g.moveTo(r * k, 0); g.lineTo(r * (k + .2), -r * .2) } } g.stroke(); g.restore() };
const spark2 = (x, y, n, c, b, v, s) => { const o = clamp(1.15 - b * 1.9, 0, 1); if (o <= 0) return; g.save(); g.globalCompositeOperation = 'lighter'; for (let i = 0; i < n; i++) { const a = -PI * hs(i, s), V = v * (.4 + hs(i, s + 1)), d = V * b * (1.7 - b), X = x + cos(a) * d, Y = y + sin(a) * d + 160 * b * b, vx = cos(a) * V * (1.7 - 2 * b), vy = sin(a) * V * (1.7 - 2 * b) + 320 * b, r = atan2(vy, vx), l = min(20, 5 + hypot(vx, vy) * .045) * o, z = (1.3 + 1.5 * hs(i, s + 2)) * (.4 + .6 * o); g.save(); g.translate(X, Y); g.rotate(r); g.globalAlpha *= o; for (const [k, col] of [[2.3, `rgba(${c},.28)`], [1, i % 3 ? `rgb(${c})` : '#fff'], [.45, '#fff']]) { g.fillStyle = col; g.beginPath(); g.moveTo(-l * (k > 1 ? 1.15 : 1), 0); g.quadraticCurveTo(-l * .2, -z * k, z * k, -z * k * .5); g.arc(z * k * .55, 0, z * k * .6, -1.2, 1.2); g.quadraticCurveTo(-l * .2, z * k, -l * (k > 1 ? 1.15 : 1), 0); g.fill() } g.restore() } g.restore() };
const spark = (x, y, n, c, b, v, s) => { if (stage > WK) return spark2(x, y, n, c, b, v, s); g.lineCap = 'round'; for (let i = 0; i < n; i++) { const a = -PI * hs(i, s), d = v * (.4 + hs(i, s + 1)) * b * (1.7 - b), X = x + cos(a) * d, Y = y + sin(a) * d + 160 * b * b; g.strokeStyle = i % 3 ? `rgb(${c})` : '#fff'; g.lineWidth = 1 + 1.6 * hs(i, s + 2); g.beginPath(); g.moveTo(X, Y); g.lineTo(X - cos(a) * 9 * (1 - b), Y - sin(a) * 9 * (1 - b)); g.stroke() } };
const zap = (x, y0, y1, c, s) => { const P = []; for (let i = 0; i <= 8; i++) P.push([x + (i === 8 ? 0 : (jit0(i * 5 + s * 17) - .5) * 38), y0 + (y1 - y0) * i / 8]); g.lineJoin = 'miter'; for (const [w, col] of [[9, INK], [5.4, `rgb(${c})`], [2, '#fff']]) { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); for (const [u, v] of P) g.lineTo(u, v); g.stroke() } };
const ACT = {
  // vines creep in along the floor, buds swell, giant roses burst open and the petals storm away
  prin(F, L, p, b, o, s) {
    const n = 5, reach = b < 0 ? L * (1 - ease(p * 1.1)) : 0, vy = (x, k) => F - 8 - sin(x * .06 + k * 2.4 + s) * 7 - k * 3; g.globalAlpha = o; g.lineCap = g.lineJoin = 'round';
    for (const k of [0, 1]) for (const [w, col] of [[7.5, INK], [4.4, k ? '#1f7a4a' : '#35b56a'], [1.2, '#b8ffd0']]) { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); for (let x = L; x >= reach; x -= 7) g.lineTo(x, vy(x, k) - (w < 2 ? 1.4 : 0)); g.stroke() }
    for (let i = 0; i < L / 17; i++) { const x = L - i * 17; if (x < reach) break; const y = vy(x, i % 2), u = i % 3 ? -1 : 1; inkPoly([[x - 4, y], [x - 7, y + 10 * u], [x + 3, y]], '#d8ffc0', 1.8) }
    for (let i = 0; i < n; i++) { const x = L - (i + .5) * L / n, big = i % 2 ? 56 : 80, h = i % 2 ? 22 : 36; if (b < 0) { const q = clamp((p - .35 - i * .09) * 3, 0, 1); if (q) pic('u_rose', x, F - 12 - h * .4 * q, 15 * q + 2 * sin(T * 30 + i) * q, { rot: i }); continue }
      const q = pop(b / .13 - i * .1), z = big * q * (.55 + .45 * o); g.strokeStyle = INK; g.lineWidth = 6; g.beginPath(); g.moveTo(x, F - 4); g.quadraticCurveTo(x + 9, F - h * .5, x, F - h); g.stroke(); g.strokeStyle = '#35b56a'; g.lineWidth = 3.2; g.stroke(); ring1(x, F - h, 20 + 210 * b, 7 * (1 - b * 4), 'rgba(255,190,225,.9)'); pic('u_rose', x, F - h, z, { rot: (1 - min(1, b * 6)) * 2.2 + sin(i) * .3 }) }
    if (b >= 0) for (let i = 0; i < 11; i++) { const x = L * (i + .5) / 11, q = pop(b / .09 - (10 - i) * .03) * o, h = (34 + 30 * hs(i, s)) * q, u = (hs(i, 7) - .5) * 26; if (q > 0) { inkPoly([[x - 5, F + 2], [x + u, F - h], [x + 5, F + 2]], '#1f8a50'); g.fillStyle = '#b8ffd0'; g.beginPath(); g.moveTo(x - 2, F); g.lineTo(x + u, F - h); g.lineTo(x, F); g.fill() } }
    if (b >= 0) for (let i = 0; i < 34; i++) { const x = hs(i, s) * L - 120 * b, a = hs(i, s + 3); petal(x + sin(b * 9 + i) * 8, F - 30 - (130 * a + 20) * b * (1.6 - b) + 60 * b * b, 3.4 + 4 * hs(i, 5), b * 9 + i, i % 3 ? '#ff6aa8' : '#ffd3e6') } },
  // a pillar of light opens in the sky, one colossal hammer comes down and the floor breaks open in both directions
  gold(F, L, p, b, o, s) {
    const x = L * .46, fall = clamp((p - .84) / .16, 0, 1) ** 2, w = b < 0 ? 10 + 60 * p : 70 + 90 * min(1, b * 9), G = g.createLinearGradient(x - w, 0, x + w, 0); G.addColorStop(0, 'rgba(255,200,60,0)'); G.addColorStop(.5, `rgba(255,240,170,${(b < 0 ? .5 * p : .85) * o})`); G.addColorStop(1, 'rgba(255,200,60,0)'); g.globalCompositeOperation = 'lighter'; g.fillStyle = G; g.fillRect(x - w, -9, w * 2, F + 9); g.globalCompositeOperation = 'source-over';
    for (let i = 0; i < 10; i++) { const q = (T * 1.4 + hs(i)) % 1; g.fillStyle = `rgba(255,236,160,${(1 - q) * o * .9})`; g.fillRect(x + (hs(i, 2) - .5) * 80, F - 170 * q, 2, 10) }
    if (b >= 0) { for (let i = -9; i <= 9; i++) { if (!i) continue; const X = x + i * L / 17 + hs(i, 4) * 8, d = abs(i) * .011, q = pop((b - d) / .08) * (b > d ? 1 : 0) * o, h = (44 - abs(i) * 2.1) * (.7 + .5 * hs(i, s)); if (X < -10 || X > L + 20 || !q) continue; const k = i > 0 ? 1 : -1; inkPoly([[X - 9, F + 3], [X + 10 * k - 3, F - h * q], [X + 11, F + 3]], i % 2 ? '#8a5a34' : '#b57c42'); g.fillStyle = '#ffe28a'; g.beginPath(); g.moveTo(X - 3, F + 2); g.lineTo(X + 10 * k - 3, F - h * q); g.lineTo(X + 3, F + 2); g.fill() }
      ring1(x, F - 4, 30 + 620 * b, 12 * (1 - b * 3), 'rgba(255,244,190,.95)', .16); ring1(x, F - 20, 20 + 330 * b, 9 * (1 - b * 4), '#fff', .8); spark(x, F - 8, 22, '255,214,90', b, 330, s) }
    if (p > .3 || b >= 0) { const up = b < 0 ? ease((p - .3) * 2.2) : 1, y = b < 0 ? (F - 190 + 40 * (1 - up)) * (1 - fall) + (F + 4) * fall : F + 4, sh = b > 0 && b < .14 ? (jit(3) - .5) * 5 : 0; pic('u_gold', x + sh, y, 128, { ay: 1, a: (b < 0 ? up : 1) * o, rot: b < 0 ? (1 - fall) * .5 * sin(min(1, p * 1.4) * PI * .5) : -.05 }); if (fall > 0 && b < 0) for (let i = 0; i < 7; i++) { g.fillStyle = 'rgba(255,250,215,.8)'; g.fillRect(x - 52 + i * 17, y - 210 - 40 * hs(i), 2.4, 90) } } },
  // eyes light up in the dark, two wolves leap the whole level and their claws tear it open
  evilos(F, L, p, b, o, s) {
    const G = g.createLinearGradient(0, F - 60, 0, F); G.addColorStop(0, 'rgba(10,6,26,0)'); G.addColorStop(1, `rgba(10,6,26,${.85 * (b < 0 ? p : o)})`); g.fillStyle = G; g.fillRect(-9, F - 60, L + 20, 62);
    if (b < 0) for (let i = 0; i < 4; i++) { const x = L * (.9 - i * .24), y = F - 22 - 9 * hs(i, s), q = clamp((p - i * .13) * 5, 0, 1) * (floor(T * 7 + i * 3) % 9 ? 1 : .1); glow('120,255,120', x, y, 20 * q, .8); for (const k of [-5, 5]) inkPoly([[x + k - 5, y - 1 - (k < 0 ? 2 : -2) * -1], [x + k + 4, y - 3 * q], [x + k + 3, y + 2.6 * q]], '#c8ff8a', 1.4) }
    else { for (const [i, d] of [[0, .05], [1, .1], [2, .15]]) { const q = clamp((b - d) / .07, 0, 1), x = L * (.8 - i * .3); if (!q) continue; for (const k of [0, 1, 2]) { const a0 = PI * (i % 2 ? .74 : .7); crescent(x + 78 - k * 20, F - 30 + (i % 2 ? 5 : -5) * (k - 1), 72, a0, a0 + PI * .56 * q, (17 - k * 2) * min(1, .25 + o), '255,130,40', min(1, o * 1.3)) } spark(x, F - 26, 8, '255,170,60', b - d, 240, i + s) }
      for (const [d, y, z] of [[0, 34, 128], [.09, 26, 104]]) { const q = (b - d) / .3; if (q <= 0 || q > 1.15) continue; const x = L + 40 - (L + 190) * q, Y = F - y - sin(q * PI) * 20; for (let k = 3; k >= 0; k--) pic('e_wolf', x + k * 24, Y + k * 2, z, { a: k ? .2 : 1, rot: (q - .5) * -.35 }); g.fillStyle = '#ffb040'; for (let k = 0; k < 5; k++) g.fillRect(x + 50 + 40 * hs(k), Y - 20 + k * 9, 60, 1.6) } } },
  // magic circles open in the floor, silver serpents shoot up out of them, snap and sink back
  main(F, L, p, b, o, s) {
    const n = 4; for (let i = 0; i < n; i++) { const x = L - (i + .5) * L / n, q = b < 0 ? ease((p - i * .08) * 1.8) : o; sigil(x, F - 2, 36 * q, '190,110,255', .95, .3, 3); g.globalCompositeOperation = 'lighter'; const G = g.createLinearGradient(0, F - 70, 0, F); G.addColorStop(0, 'rgba(170,80,255,0)'); G.addColorStop(1, `rgba(190,110,255,${.5 * q})`); g.fillStyle = G; g.fillRect(x - 26 * q, F - 70, 52 * q, 70); g.globalCompositeOperation = 'source-over';
      if (b < 0) { for (let k = 0; k < 4; k++) { const u = (T * 1.7 + hs(k, i)) % 1; g.fillStyle = `rgba(230,190,255,${q * (1 - u)})`; g.fillRect(x - 22 + 44 * hs(k, i + 4), F - 60 * u, 2, 7) } continue }
      const up = pop((b - i * .025) / .12) * (b > i * .025 ? 1 : 0), down = clamp((b - .3) / .3, 0, 1) ** 2, bite = clamp((b - .07 - i * .025) / .09, 0, 1), z = i % 2 ? 72 : 88; g.save(); g.beginPath(); g.rect(x - 90, F - 150, 180, 151); g.clip(); pic('u_main', x - 14 * sin(bite * PI) + 4, F + 12 + 108 * (1 - up + down), z, { ay: 1, rot: -.34 * sin(bite * PI) + sin(T * 13 + i) * .03, fx: 0 }); g.restore(); ring1(x, F - 2, 20 + 180 * b, 5 * (1 - b * 3), 'rgba(235,200,255,.9)', .3); if (bite > 0 && bite < 1) crescent(x - 34, F - 58, 24, 2.2, 4.3, 9, '220,150,255', 1); spark(x - 24, F - 40, 5, '200,120,255', max(0, b - .07), 190, i + s) } },
  // the masks leave him one by one, take their places, laugh, and go up in pillars of blue fire
  kaleb(F, L, p, b, o, s) {
    const n = 5; for (let i = 0; i < n; i++) { const X = L - (i + .5) * L / n, q = ease((p - i * .07) * 1.7), x = b < 0 ? (L + 40) * (1 - q) + X * q : X, y0 = F - 36 - sin(T * 4 + i * 1.7) * 4, y = b < 0 ? (lanes[1] - 60) * (1 - q) + y0 * q - sin(q * PI) * 34 : y0 - 30 * min(1, b * 6);
      if (b >= 0) { const f = pop((b - i * .02) / .11) * (b > i * .02 ? 1 : 0), z = i % 2 ? 62 : 78, thin = b < .24 ? 1 : max(0, o); g.globalCompositeOperation = 'lighter'; glow('60,130,255', x, F - 30, 62 * thin, .7); g.globalCompositeOperation = 'source-over'; pic('e_pillar', x, F + 5, z * (.35 + .65 * thin), { ay: 1, sy: f * (1 + .1 * jit(i + 4)) * (.72 + .28 * thin), fx: floor(T * 12 + i) % 2, a: min(1, o * 1.6) }); ring1(x, F - 1, 14 + 170 * b, 6 * (1 - b * 3), 'rgba(170,215,255,.95)', .26) }
      if (b < .3) { if (b < 0) glow('90,160,255', x, y, 26, .5 * q); pic('u_mask', x + (b >= 0 ? (jit(i) - .5) * 5 : 0), y, 34 + (b >= 0 ? 22 * min(1, b * 7) : 0), { a: b < 0 ? min(1, p * 5) : 1 - b / .3, rot: b < 0 ? (1 - q) * 5 + sin(T * 5 + i) * .12 : 0 }) } }
    if (b >= 0) for (let i = 0; i < 20; i++) { const u = b * (1.2 + hs(i)); g.fillStyle = `rgba(${i % 2 ? '150,210,255' : '255,255,255'},${o})`; g.fillRect(hs(i, s) * L + sin(b * 14 + i) * 6, F - 20 - 110 * u, 2.4, 2.4 + 4 * hs(i, 2)) } },
  // one enormous eye opens inside the level, looks at her, and the air itself breaks like glass
  aur(F, L, p, b, o, s) {
    const y = F - 32, x = L * .55, open = b < 0 ? ease((p - .15) * 1.5) * (abs(p - .55) < .035 ? .12 : 1) : 1, w = 96, h = 33 * open, eye = () => { g.beginPath(); g.moveTo(x - w, y + 4); g.quadraticCurveTo(x - w * .25, y - h * 1.9, x + w, y - 3); g.quadraticCurveTo(x + w * .15, y + h * 1.7, x - w, y + 4) };
    if (b < .1) { g.globalAlpha = min(1, p * 4); g.save(); eye(); { const G = g.createLinearGradient(0, y - 34, 0, y + 30); G.addColorStop(0, '#8f86c4'); G.addColorStop(.45, '#f1ecff'); G.addColorStop(1, '#c9b8ee'); g.fillStyle = G } g.fill(); g.clip(); const lx = x - 26 * ease(p * 1.4) + (b >= 0 ? jit(1) * 4 : 0), r = b < 0 ? 33 - 4 * p : 40; for (const k of [0, 1]) { g.fillStyle = k ? '#2a7aff' : '#ff2a4e'; g.beginPath(); g.arc(lx, y, r, k ? -PI / 2 : PI / 2, k ? PI / 2 : PI * 1.5); g.fill() } g.strokeStyle = INK; g.lineWidth = 3; g.beginPath(); g.arc(lx, y, r, 0, 7); g.stroke(); g.lineWidth = 1.2; g.strokeStyle = 'rgba(255,255,255,.75)'; g.beginPath(); for (let i = 0; i < 24; i++) { const a = i * PI / 12 + T; g.moveTo(lx + cos(a) * r * .5, y + sin(a) * r * .5); g.lineTo(lx + cos(a) * r * .88, y + sin(a) * r * .88) } g.stroke(); g.fillStyle = INK; g.beginPath(); g.ellipse(lx, y, b < 0 ? 8 - 4 * p : 11, 17, 0, 0, 7); g.fill(); disc(lx - 9, y - 9, 5, '#fff'); g.fillStyle = 'rgba(40,10,60,.35)'; g.fillRect(x - w, y - h * 1.2, w * 2, h * .5); g.restore();
      g.lineCap = 'round'; g.strokeStyle = INK; g.lineWidth = 6; g.beginPath(); g.moveTo(x - w - 5, y + 7); g.quadraticCurveTo(x - w * .25, y - h * 1.9 - 3, x + w + 9, y - 7); g.stroke(); g.lineWidth = 2.6; g.beginPath(); g.moveTo(x - w, y + 4); g.quadraticCurveTo(x + w * .15, y + h * 1.7, x + w, y - 3); g.stroke(); g.lineWidth = 3.4; for (let i = 0; i < 6; i++) { const t = .5 + i * .1, X = x - w + w * 2 * t, Y = y - h * 1.9 * 2 * t * (1 - t) * 1.05; g.beginPath(); g.moveTo(X, Y); g.quadraticCurveTo(X + 7, Y - 5, X + 13, Y - 13 * open); g.stroke() } g.globalAlpha = 1 }
    if (b >= 0) { const n = 13, d = max(0, b - .1); for (let i = 0; i < n; i++) for (let k = 0; k < 4; k++) { const m = i * 4 + k, w = L / n, X0 = i * w, up = k < 2 ? -1 : 1, mx = X0 + w * (.25 + .5 * hs(i, s)), my1 = F - 30 + 14 * (hs(i, 2) - .5), P = k % 2 ? [[mx, my1], [X0 + w, F - 30 + up * 34], [X0 + w, F - 30 + 14 * (hs(i + 1, 9) - .5)]] : [[mx, my1], [X0, F - 30 + up * 34], [X0 + w, F - 30 + up * 34]], cx = (P[0][0] + P[1][0] + P[2][0]) / 3, cy = (P[0][1] + P[1][1] + P[2][1]) / 3, dx = cx - x; g.save(); g.globalAlpha = o; g.translate(cx + dx * d * (1.5 + hs(m, 3)), cy + up * 110 * d * hs(m, 4) + 330 * d * d); g.rotate(d * (hs(m, 5) - .5) * 22); g.scale(1 - .5 * min(1, d), 1 - .5 * min(1, d)); g.beginPath(); for (const [u, v] of P) g.lineTo(u - cx, v - cy); g.closePath(); g.fillStyle = ['rgba(255,50,95,.62)', 'rgba(50,130,255,.62)', 'rgba(210,235,255,.5)', 'rgba(150,90,255,.55)'][floor(hs(m, 6) * 4)]; g.fill(); g.strokeStyle = '#fff'; g.lineWidth = m % 3 ? 1 : 2.2; g.lineJoin = 'miter'; g.stroke(); g.fillStyle = 'rgba(255,255,255,.6)'; g.beginPath(); g.moveTo(P[1][0] - cx, P[1][1] - cy); g.lineTo((P[2][0] + P[1][0]) / 2 - cx, (P[2][1] + P[1][1]) / 2 - cy); g.lineTo(P[0][0] - cx, P[0][1] - cy); g.fill(); g.restore() }
      if (b < .2) for (let i = 0; i < 4; i++) { const X = L * (.12 + i * .25) + hs(i, s) * 30; zap(X, F - 74, F, i % 2 ? '125,255,180' : '255,255,255', i) } ring1(x, y, 30 + 520 * b, 9 * (1 - b * 3.4), '#fff', .5) } },
  // the five lines of a score whip past with the notes riding on them, then the whole level blows up like a speaker
  math(F, L, p, b, o, s) {
    const amp = b < 0 ? 7 : 7 + 17 * max(0, 1 - b * 4), x0 = b < 0 ? L * (1 - ease(p * 1.25)) : -9, wy = x => sin(x * .035 - T * 9 + s) * amp; g.globalAlpha = o; g.lineCap = 'round'; for (let j = 0; j < 5; j++) for (const [w, col] of [[4.4, INK], [1.9, j % 2 ? '#7dffc0' : '#fff']]) { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); for (let x = L; x >= x0; x -= 8) g.lineTo(x, F - 50 + j * 9.5 + wy(x)); g.stroke() }
    if (b >= 0) { const n = floor(L / 9), grow = pop(b / .07) * (.12 + .88 * o); for (const [k, col] of [[1.16, INK], [1, '#12b46c'], [.72, '#4dffa8'], [.36, '#fbfff0']]) { g.fillStyle = col; g.beginPath(); for (const u of [-1, 1]) for (let j = 0; j <= n; j++) { const i = u < 0 ? j : n - j, x = L * i / n, e = .35 + .65 * abs(sin(i * .23 - b * 16 + s)), h = (i % 2 ? 40 : 11) * e * (.6 + .5 * jit(i + (u < 0 ? 0 : 70))) * grow; g.lineTo(x, F - 31 + u * (h * k + (k > 1 ? 1.5 : 0))) } g.closePath(); g.fill() } for (let k = 0; k < 3; k++) { const u = b - k * .06; if (u > 0) for (const X of [L * .24, L * .72]) { ring1(X, F - 30, 12 + 210 * u, 8 * (1 - u * 2.6), INK, .62); ring1(X, F - 30, 12 + 210 * u, 4.6 * (1 - u * 2.6), k % 2 ? '#fff' : '#7dffc0', .62) } } }
    for (let i = 0; i < 8; i++) { const x = b < 0 ? L + 20 - (L * (.15 + i * .125)) * ease(p * 1.2) : L * (1 - .125 * i - .1) + (hs(i, s) - .5) * 130 * b, y = F - 46 + (i * 3 % 5) * 9 + wy(x) - (b < 0 ? 0 : 150 * b * hs(i, 2)), k = b < 0 ? 1 : 1.5; if (b < 0 && x < x0) continue; g.save(); g.translate(x, y); g.rotate(b < 0 ? 0 : (hs(i) - .5) * 9 * b); g.scale(k, k); for (const [lw, col] of [[5, INK], [1.4, '#d8ffe8']]) { g.strokeStyle = g.fillStyle = col; g.lineWidth = lw; g.beginPath(); g.ellipse(0, 0, 5, 3.8, -.4, 0, 7); g.moveTo(4.4, -1); g.lineTo(4.4, -20); if (i % 2) g.quadraticCurveTo(12, -15, 10, -7); else { g.lineTo(15, -23); g.lineTo(15, -5) } g.stroke(); g.beginPath(); g.ellipse(0, 0, 5, 3.8, -.4, 0, 7); g.fill(); if (!(i % 2)) { g.beginPath(); g.ellipse(11, -4, 5, 3.8, -.4, 0, 7); g.fill() } } g.restore() } },
  // spinning axes drop out of the night, bite into the floor one after another and split it
  nyx(F, L, p, b, o, s) {
    const n = 5; for (let i = 0; i < n; i++) { const x = L - (i + .5) * L / n, k = [0, 3, 1, 4, 2][i], t0 = .45 + k * .035, z = i % 2 ? 62 : 76;
      if (b < 0) { const q = clamp((p - t0) / (1 - t0), 0, 1) ** 1.7; g.globalAlpha = .55 * min(1, p * 2); g.fillStyle = INK; g.beginPath(); g.ellipse(x, F - 1, 6 + 20 * p, 2 + 2 * p, 0, 0, 7); g.fill(); g.globalAlpha = 1; if (!q) continue; const y = -50 + (F + 16) * q, a = -T * 24 - i; crescent(x, y, z * .52, a, a + 2.1, 11, '120,255,214', .85); crescent(x, y, z * .52, a + PI, a + PI + 2.1, 11, '230,255,250', .7); pic('u_nyx', x, y, z, { rot: a }) }
      else { const sh = max(0, 1 - b * 5) * sin(b * 90) * .13, q = min(1, b / .05); g.globalAlpha = o; g.strokeStyle = INK; g.lineWidth = 5; g.lineJoin = 'miter'; for (const lw of [5, 1.8]) { g.lineWidth = lw; g.strokeStyle = lw > 3 ? INK : '#9dffe0'; g.beginPath(); for (const d of [-1, 1]) { g.moveTo(x, F); for (let j = 1; j < 5; j++) g.lineTo(x + d * j * 10 * q, F + (j % 2 ? -4 : 3)) } g.stroke() } g.globalAlpha = 1; pic('u_nyx', x + 3, F + 8 - z * .5, z, { rot: PI * .84 + (i % 2 ? .5 : 0) + sh, a: min(1, o * 1.5) }); if (b < .24) { crescent(x + 26, F - 38, 58, PI * .72, PI * 1.32, 20 * (1 - b * 3.6), '120,255,214'); ring1(x, F - 2, 10 + 260 * b, 7 * (1 - b * 4), '#fff', .22) } spark(x, F - 4, 9, '160,255,226', b, 260, i + s) } } },
  // poison seeps along the floor, a giant raven tears through the level and the smoke boils up behind it
  dok(F, L, p, b, o, s) {
    const n = 6; for (let i = 0; i < n; i++) { const x = L - (i + .5) * L / n, d = b < 0 ? 0 : clamp((b - i * .03) / .14, 0, 1), z = b < 0 ? 30 * ease((p - i * .07) * 1.6) : 34 + (i % 2 ? 58 : 74) * pop(d) + 40 * max(0, b - .2); if (z > 1) pic('e_smoke', x + sin(T * 2 + i) * 4, F + 7 - 26 * max(0, b - .15), z, { ay: 1, a: b < 0 ? .85 : .96 * o, fx: i % 2, sy: b < 0 ? .5 + .08 * sin(T * 7 + i) : 1 + .06 * sin(T * 11 + i * 2), sx: b < 0 ? 1.5 : 1 }) }
    if (b < 0) for (let i = 0; i < 9; i++) { const u = (T * .9 + hs(i, s)) % 1, x = L * hs(i, 3); ring1(x, F - 6 - 34 * u, 2 + 4 * hs(i, 4), 1.6 * (1 - u) * p, '#d8ff7a') }
    else { const q = b / .3; if (q < 1.2) { const x = L + 60 - (L + 230) * q, y = F - 34 + sin(q * 5) * 5; for (let k = 3; k >= 0; k--) pic('e_raven', x + k * 26, y, 150, { a: k ? .17 : 1, sy: 1 + .12 * sin(b * 40), rot: -.05 }); g.fillStyle = '#ff3048'; g.fillRect(x - 18, y - 9, 120, 2) } for (let i = 0; i < 18; i++) { const t0 = hs(i, s) * .26, u = b - t0; if (u < 0) continue; const x = L - (L + 60) * t0 / .3 + 40 * u, y = F - 30 - 50 * hs(i, 2) + 60 * u; g.save(); g.globalAlpha = o; g.translate(x + sin(u * 9 + i) * 7, y); g.rotate(sin(u * 7 + i) * 1.2 + i); g.fillStyle = i % 4 ? '#1c1630' : '#7a1024'; g.beginPath(); g.ellipse(0, 0, 9, 2.7, 0, 0, 7); g.fill(); g.strokeStyle = '#8a7cc0'; g.lineWidth = .9; g.beginPath(); g.moveTo(-11, 0); g.lineTo(8, 0); g.stroke(); g.restore() } } },
  // frost flowers spread, the ice grows up in a wave, stands for a breath and bursts into splinters
  dra(F, L, p, b, o, s) {
    const n = 6, G = g.createLinearGradient(0, F - 16, 0, F + 5); G.addColorStop(0, 'rgba(190,250,255,0)'); G.addColorStop(1, `rgba(230,254,255,${.9 * (b < 0 ? p : o)})`); const x0 = b < 0 ? L * (1 - ease(p * 1.1)) : -9; { const a = g.globalAlpha; for (let i = 0; i < 7; i++) { g.globalAlpha = a * .17; g.fillStyle = G; const u = i * 9; g.fillRect(x0 + u * (x0 > 0 ? 1 : 0), F - 16, L - x0 - u * (x0 > 0 ? 2 : 1), 21) } g.globalAlpha = a } g.globalAlpha = b < 0 ? 1 : o; for (let i = 0; i < 6; i++) { const x = L - (i + .5) * L / 6; if (x < x0 - 10) break; flake(x, F - 30, (b < 0 ? 17 * clamp((p - i * .1) * 3, 0, 1) : 17 * o), T * (i % 2 ? 1 : -1) + i, 2, i % 2 ? '#fff' : '#9df4ff') } g.globalAlpha = 1;
    if (b < 0) return; const br = max(0, b - .27); if (!br) for (let i = 0; i < n; i++) { const x = L - (i + .5) * L / n, q = pop((b - i * .022) / .09) * (b > i * .022 ? 1 : 0), z = [96, 70, 88, 64, 92, 72][i]; if (q) { pic('u_dra', x, F + 7, z, { ay: 1, sy: q * 1.08, sx: .7 + .3 * q, fx: i % 2 }); g.fillStyle = `rgba(255,255,255,${max(0, .8 - (b - i * .022) * 9)})`; g.beginPath(); g.moveTo(x - z * .3, F); g.lineTo(x, F - z); g.lineTo(x + z * .3, F); g.fill() } }
    else for (let i = 0; i < 46; i++) { const x = hs(i, s) * L, a = -PI * hs(i, 1), v = 90 + 210 * hs(i, 2), X = x + cos(a) * v * br, Y = F - 12 - 48 * hs(i, 3) + sin(a) * v * br + 260 * br * br, z = 4 + 9 * hs(i, 4), t = i + br * 13 * (hs(i, 5) - .5); g.save(); g.globalAlpha = o; g.translate(X, Y); g.rotate(t); inkPoly([[-z * .4, z * .6], [0, -z], [z * .5, z * .4]], i % 3 ? '#8feaff' : '#fff', 1.4); g.restore() } } ,
};
let acts = [];
function drawActs() { for (const a of acts) { const L = ZC[a.k] ? W + 10 : boss ? boss.x - 34 : W, b = a.t - a.d, p = clamp(a.t / a.d, 0, 1), o = b < .24 ? 1 : clamp(1 - (b - .24) / .4, 0, 1); g.save(); if (ZC[a.k] && b > 0) { const u = pop(clamp(b * 7, 0, 1)) * (.35 + .65 * o); litZ(lanes[a.l], ZC[a.k][0], .5 * o, 84, -9, L); strip(a.k, lanes[a.l], 84, u, .8 * o, a.s * 80 + T * 60, -9, L) } ACT[a.k](lanes[a.l], L, p, b < 0 ? -1 : b, o, a.s); g.restore() } }
// behind the fight while an ultimate runs: night falls and every boss brings a sky of their own
function ultBack() {
  const e = boss, q = min(1, e.ult * 2) * min(1, (e.ul0 - e.ult) * 4), c = bc(e), x = e.x, y = lanes[1] - 40, k = e.k; g.save(); g.fillStyle = `rgba(12,6,32,${.66 * q})`; g.fillRect(-9, -9, W + 18, H + 18); g.globalAlpha = q;
  if (k === 'spada') { pic('u_spada', W * .5, H * .46, H * 1.35, { rot: -T * 1.5, a: .5 * q }); glow('90,235,225', W * .5, H * .46, H * .6, .35) }
  else if (k === 'evilos' || k === 'nyx') { const X = W * .56, Y = lanes[0] - 26, r = 74; glow(k === 'nyx' ? '150,255,225' : '255,180,90', X, Y, 170, .8); disc(X, Y, r, k === 'nyx' ? '#e4fff6' : '#ffe2a8'); g.fillStyle = k === 'nyx' ? 'rgba(90,190,170,.35)' : 'rgba(230,140,60,.35)'; for (const [u, v, w] of [[-26, -18, 17], [18, 14, 24], [30, -30, 10], [-34, 26, 9]]) { g.beginPath(); g.arc(X + u, Y + v, w, 0, 7); g.fill() } g.fillStyle = 'rgba(20,12,44,.75)'; for (let i = 0; i < 4; i++) { const u = X - 130 + (i * 71 + T * 14) % 260; g.beginPath(); g.ellipse(u, Y - 34 + i * 25, 62, 5, 0, 0, 7); g.fill() } }
  else if (k === 'gold') { g.globalCompositeOperation = 'lighter'; for (let i = 0; i < 6; i++) { const X = W * (.06 + i * .17) + sin(T * .7 + i) * 14; const G = g.createLinearGradient(0, 0, 0, H); G.addColorStop(0, 'rgba(255,214,110,.34)'); G.addColorStop(1, 'rgba(255,200,80,0)'); g.fillStyle = G; g.beginPath(); g.moveTo(X, -9); g.lineTo(X + 20, -9); g.lineTo(X + 74, H); g.lineTo(X - 20, H); g.fill() } }
  else if (k === 'dra') { aurora(); for (let i = 0; i < 26; i++) { const u = (T * .13 * (1 + hs(i)) + hs(i, 2)) % 1; g.fillStyle = 'rgba(235,255,255,.9)'; g.fillRect((hs(i, 3) * W - u * 90 + W) % W, u * H, 2, 2) } flake(x, y + 4, 104, T * .3, 3, 'rgba(170,245,255,.55)') }
  else if (k === 'math') { g.globalCompositeOperation = 'lighter'; for (let i = 0; i < 5; i++) { const X = W * (.1 + i * .2), a = sin(T * 2.4 + i * 1.9) * .4; g.fillStyle = `rgba(${i % 2 ? '80,255,180' : '190,120,255'},.17)`; g.beginPath(); g.moveTo(X, -9); g.lineTo(X + sin(a) * H - 46, H); g.lineTo(X + sin(a) * H + 46, H); g.fill() } }
  else if (k === 'prin') for (let i = 0; i < 30; i++) { const u = (T * .22 * (1 + hs(i)) + hs(i, 1)) % 1; petal((hs(i, 2) * W * 1.3 - u * 150 + W) % W, u * H, 3 + 4 * hs(i, 3), T * 3 + i, i % 3 ? '#e8588f' : '#ffc9de') }
  else if (k === 'dok') for (let i = 0; i < 16; i++) { const u = (T * .16 * (1 + hs(i)) + hs(i, 1)) % 1, X = hs(i, 2) * W + sin(T * 2 + i) * 14; g.save(); g.translate(X, u * H); g.rotate(sin(T * 1.6 + i) + i); g.fillStyle = i % 4 ? '#0d0a1a' : '#8a1228'; g.beginPath(); g.ellipse(0, 0, 11, 3.2, 0, 0, 7); g.fill(); g.restore() }
  else if (k === 'aur') pic('clock', x, y + 4, 230, { a: .5, rot: -T * 1.4 });
  if (k === 'main' || k === 'kaleb') { sigil(x, y + 6, 100, c, .5, 1, 2); if (k === 'kaleb') for (let i = 0; i < 9; i++) { const a = T * 1.5 + i * PI * 2 / 9; pic('u_mask', x + cos(a) * 88, y + sin(a) * 74, 26, { a: .8 }) } }
  g.globalCompositeOperation = 'source-over'; pic(UPIC[k] || 'u_' + k, x - 4, y - 14, (UPIC[k] ? fit(UPIC[k], 170, 170) : 190) + 6 * sin(T * 5), { a: .55 }); g.restore();
}
const OMEN = { aim: aimArt, laser: (t, q, c) => laserArt(t, c), cloud: (t, q, c) => cloudArt(t, c), hammer: hammerArt, line: omenArt, warn: omenArt, back: omenArt };
function drawTel(t) {
  if (t.t >= 0 && OMEN[t.kind]) return OMEN[t.kind](t, t.t / t.d, t.c || RED);
  if (t.t < 0) return; const y = lanes[t.y] - 28, q = t.t / t.d, c = t.c || RED;
  if (t.kind === 'rune') { sigil(t.from.x - 52, y, 28 * ease(q * 2), c, 1, 1, 2.6); glow(c, t.from.x - 52, y, 34, q) }
}
let airT = 0, landT = -9; // only for the look: she stretches in the air and gives a little on landing
function hero() {
  const K = SKINS[skin], n = 'sk_' + K.id, v = K.mv, k = v === 'barrel' ? .76 : SK, up = lift(), f = pose(), c = K.c, y = P.y, run = min(1, roll);
  for (const h of ghosts) spr(n, h.f, PX - h.t * 90, h.y + 1 - up, { k, a: .45 * (1 - h.t / GL), w: '#ff6ea8' }); if (P.dead > .5) return;
  { const w = v === 'run' || v === 'barrel' ? 26 : 21, q = P.hop > 0 ? 1 - P.hop / P.hd : 1; if (P.leap || P.hop <= 0) shadow(PX, P.ty, w); else if (q > .4) shadow(PX, P.ty, w * (q - .4) / .6) }
  if (B.slow > 0 || B.fury > 0) glow(B.fury > 0 ? OR : PK, PX, y - 28, 52 + 4 * sin(T * 12), .75);
  if ((v === 'run' || v === 'barrel') && P.hop <= 0 && roll > .3 && mode === 'play' && Math.random() < .13) dust(PX - 12, y, 1);
  const bl = P.inv > 0 && P.ow <= 0 && floor(T * 18) % 2 && B.slow <= 0, q = P.hop > 0 ? sin(clamp(1 - P.hop / P.hd, 0, 1) * PI) : 0, jab = P.cast > 0 ? sin(min(1, P.cast / .19) * PI) : 0;
  let rot = q * (P.up ? -.16 : .13), x = PX + (B.saw > 0 ? rnd(-1, 1) : 0) + jab * 3; if (v === 'broom') rot += sin(T * 3 + 1) * .035; if (v === 'fly') rot += .05 * run - jab * .05; if (v === 'board') rot += sin(T * 2.6) * .03 - .03 * run; if (v === 'float') rot += .07 * run + sin(T * 1.7) * .02; if (v === 'barrel') rot += sin(T * 5) * .05; if (P.ow > 0) rot -= .16;
  if (v === 'board') { g.save(); g.globalCompositeOperation = 'lighter'; for (let i = 0; i < 3; i++) { g.fillStyle = `rgba(${['255,60,150', '90,230,255', '255,120,190'][i]},${.5 - i * .1})`; const w = 26 + run * 40 + rnd(0, 12); g.beginPath(); g.ellipse(PX - 4 - w * .45, y - 1.5 - i * 1.3, w, 2.6 - i * .5, 0, 0, 7); g.fill() } g.restore(); glow('255,60,150', PX, y, 34, .8) }
  if (v === 'float') { glow(c, PX, y - 2, 34, .6); if (Math.random() < .3) parts.push({ x: PX + rnd(-14, 14), y: y - 2, vx: -rnd(10, 50) * run, vy: -rnd(8, 26), t: 0, d: .6, c, z: rnd(1.4, 2.6), g: 0 }) }
  if (v === 'broom' && Math.random() < .25 + run * .3) parts.push({ x: PX - 34, y: y - up - 19 + rnd(-4, 4), vx: -rnd(30, 110), vy: rnd(-14, 20), t: 0, d: .55, c: pick([YE, PK, '255,255,255']), z: rnd(1.2, 2.6), g: 0 });
  if (v === 'barrel') { const im = IMG['barrel.webp'], a = P.hop > 0 ? .7 : 0; if (im) { g.save(); g.translate(PX, y - 10 - q * 3); g.rotate(cam / 10 + sin(T * 5) * .12 * (1 - run) + a * q); g.drawImage(im, -11, -11, 22, 22); g.restore() } }
  if (P.hop > 0) airT = T; else if (airT && airT <= T) { landT = T; airT = 0 } if (landT > T) landT = -9; const u = T - landT, sq = q > 0 ? .055 * q : u < .3 ? -.09 * Math.exp(-u * 13) * cos(u * 24) : 0, SQ = { sx: 1 - sq * .8, sy: 1 + sq };
  if (roar()) spr(n, 's1', PX - 6, y + 1 - up - 9, { k, rot: roarR(), a: P.ev > 0 ? .6 : 1 }); else spr(n, f, x, y + 1 - up - q * (v === 'barrel' ? 9 : 0), { k, rot, w: P.ow > .28 ? 1 : 0, a: P.ev > 0 ? .6 : bl ? .4 : 1, ...SQ, lid: P.ow <= 0 && (T % 3.6 < .11 || T % 9.1 < .1) });
  { const e = max(min(1, P.cast * 2.2) * .5, B.beam > 0 || B.breath > 0 || B.storm > 0 || B.vortex > 0 || B.freeze > 0 ? .2 + .07 * sin(T * 30) : 0); if (e > .02 && !bl && P.ow <= 0 && !roar()) { g.globalCompositeOperation = 'lighter'; spr(n, f, x, y + 1 - up - q * (v === 'barrel' ? 9 : 0), { k, rot, a: e, ...SQ }); g.globalCompositeOperation = 'source-over' } }
  if (phase === 'boss' && !P.dead) { const y1 = y - 27, k = clamp(1 - P.er / ER, 0, 1); disc(PX, y1, 4.4, `rgba(23,16,43,.55)`); disc(PX, y1, 2.5, '#fff'); g.strokeStyle = k < 1 ? 'rgba(255,255,255,.55)' : `rgb(${CY})`; g.lineWidth = 1.5; g.beginPath(); g.arc(PX, y1, 5.4, -PI / 2, -PI / 2 + PI * 2 * k); g.stroke() } // the only spot that can be hit; the ring fills when the flash step is ready
  if (P.cool > .1 || P.cast > 0) glow(c, tipX() + jab * 3, tipY(), P.cast > 0 ? 26 : 12, .85);
  if (P.shield) { g.save(); g.translate(PX, y - 30); g.rotate(sin(T * 1.3) * .12); g.globalAlpha = .82 + .15 * sin(T * 6); put(bubble('150,215,255'), 84 + 1.6 * sin(T * 6)); g.restore() }
  if (B.scales > 0) { const t = 5 - B.scales, out = clamp(B.scales * 2.6, 0, 1), Y = y - 32 - up, z = 88 * pop(t * 3) * (1 + (1 - out) * .5); g.save(); g.globalAlpha = out * (B.scales < 1.1 && floor(T * 12) % 2 ? .4 : .95); reel('ward', T * 9, PX, Y, z); g.restore();
    const h = wardHit, q = (T - h.t) / .32; if (q >= 0 && q < 1) { const X = PX + cos(h.a) * 40, V = Y + sin(h.a) * 40; g.save(); g.translate(X, V); g.rotate(h.a); g.globalCompositeOperation = 'lighter'; g.globalAlpha = 1 - q; for (const [w, c, e] of [[5, 'rgb(255,70,130)', 0], [2, '#fff', 0], [1.4, '#ffd0c0', 9]]) { g.strokeStyle = c; g.lineWidth = w * (1 - q * .7); g.beginPath(); g.ellipse(-30, 0, 30 + e * q, 30 + e * q, 0, -.25 - .75 * q, .25 + .75 * q); g.stroke() } g.restore(); glow('255,150,170', X, V, 26 * (1 - q), 1) } }
}
let still = null, stillFor = null, slice = null, sliceFor = null;
const copyOf = c => { c ||= document.createElement('canvas'); if (c.width !== cv.width || c.height !== cv.height) { c.width = cv.width; c.height = cv.height } const x = c.getContext('2d'); x.globalCompositeOperation = 'copy'; x.drawImage(cv, 0, 0); return c };
const paste = c => { g.drawImage(c, 0, 0, cv.width / S, cv.height / S) };
// The browser can restart its graphics in the middle of a fight. Every picture prepared on a canvas is empty after that (Shall, the bosses, the platforms, the glow), so they are all thrown away here and made again when they are next drawn.
let gone = 0; const guard = document.createElement('canvas'), probe = document.createElement('canvas'), pg = probe.getContext('2d', { willReadFrequently: true }); guard.width = guard.height = 256; probe.width = probe.height = 1;
const fillGuard = () => { const x = guard.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, 256, 256) }; fillGuard();
function remake() { gone = 0; lits.clear(); litT = -1; tints.clear(); for (const o of [glows, inkC]) for (const k in o) delete o[k]; deckS = signPic = rayC = washC = vg = null; rayK = washK = vk = ''; ciSil = {}; still = slice = stillFor = sliceFor = null; fillGuard(); if (['pause', 'over'].includes(mode)) draw() }
const intact = () => { pg.clearRect(0, 0, 1, 1); pg.drawImage(guard, 0, 0, 1, 1); if (pg.getImageData(0, 0, 1, 1).data[3] < 128) remake() }; // a white square that has gone empty means the others are empty too
cv.addEventListener('contextlost', () => { gone = performance.now() }); cv.addEventListener('contextrestored', remake); document.addEventListener('visibilitychange', () => { if (!document.hidden) intact() }); if (!('oncontextlost' in HTMLElement.prototype)) setInterval(() => { if (!document.hidden && ['play', 'talk', 'pause'].includes(mode)) intact() }, 3000); // older browsers do not say when it happens
function draw() {
  tw = floor(T * 12);
  if (cut && stillFor === cut && still.width === cv.width && still.height === cv.height) { g.setTransform(S, 0, 0, S, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; paste(still); g.textAlign = 'center'; g.textBaseline = 'middle'; cutIn(); if (cut.as) asTag(); return }
  g.setTransform(S, 0, 0, S, 0, 0); g.imageSmoothingEnabled = true; g.globalAlpha = 1; if (shake > .2) g.translate(rnd(-shake, shake) * .4, rnd(-shake, shake) * .4);
  back(); decks(); for (const h of helis) { spr('heli', 0, h.x, h.y, { mid: 1, k: .8, rot: -.07 + sin(h.t * 5) * .03 }); g.fillStyle = 'rgba(255,255,255,.35)'; g.beginPath(); g.ellipse(h.x + 2, h.y - 21, 44 * abs(cos(T * 40)) + 6, 2.4, -.05, 0, 7); g.fill() }
  if (phase === 'boss' && boss?.ult > 0) boss.k === 'aday' ? wkBack(boss) : ultBack(); drawActs();
  skillBack(); for (const t of tel) if (t.kind !== 'hammer') drawTel(t);
  for (const i of items) crate(i.x, i.y, i.chute, 0, i.k); for (const e of foes) if (e.boss) { drawFoe(e); if (e.k === 'aday' && phase === 'boss') wkFront(e) } for (const e of foes) if (!e.boss) drawFoe(e);
  if (B.freeze > 0) for (const e of foes) { if (e.dying) continue; glow(GR, e.x, mid(e), e.h * .8, .4); sigil(e.x, e.fly ? mid(e) + e.h * .5 : e.y, max(26, e.w * .7), GR, .95, .32); for (const k of [-1, 1]) chain(e.x + k * (e.w * .5 + 16), H + 6, e.x - k * e.w * .3, mid(e) - e.h * .25) }
  hero(); for (const t of tel) if (t.kind === 'hammer' || t.kind === 'toll') drawTel(t); danger();
  const mc = SKINS[skin].c, sid = SKINS[skin].id; for (const b of bul) { if (roar() && !b.seek && b.x < PX + W * .42) continue; const y = b.y + (b.oy || 0) * max(0, 1 - b.t * 6); if (b.seek) { (b.tr ||= []).push(b.x, y); if (b.tr.length > 16) b.tr.splice(0, 2); starTail(b.tr, b.id2 ??= Math.random() < .5 ? '90,230,255' : mc); } g.save(); g.translate(b.x, y); myShot(sid, atan2(b.vy, b.vx), b.t, b.big ? 1.75 : 1); g.restore() }
  for (const w of saws) { const y = lanes[w.l] - 28; glow(OR, w.x, y, 62, .8); const near = w.l === P.lane ? clamp((w.x - PX - 34) / 150, .12, 1) : 1; if (reel('sawfire', T * 16 + w.l * 3, w.x + 12, y, 150 * near, { ax: 0, h: 92 * (.45 + .55 * near), fx: 1 }) && reel('blade', 0, w.x, y, 84 * min(1, .3 + near * 2.2), { rot: w.t * 26 })) { if (near > .3) for (let i = 1; i < 4; i++) reel('blade', 0, w.x, y, 84, { rot: w.t * 26 - i * .1, a: .22 }); if (near < .3) continue; crescent(w.x, y, 38, w.t * 20, w.t * 20 + 1.7, 7, '255,190,110', .85); crescent(w.x, y, 38, w.t * 20 + PI, w.t * 20 + PI + 1.7, 7, '255,240,210', .8); continue } pic('sawfire', w.x, y, 140 + jit(w.l) * 10, { ax: .65, sy: 1 + (jit(w.l + 4) - .5) * .12, fy: tw % 2 }); g.save(); g.translate(w.x, y); g.scale(1.18, 1.18); g.rotate(w.t * 26); g.lineJoin = 'round'; g.strokeStyle = INK; g.lineWidth = 3; g.fillStyle = '#d9def0'; g.beginPath(); for (let i = 0; i < 14; i++) { const a = i * PI / 7; g.lineTo(cos(a) * 33, sin(a) * 33); g.lineTo(cos(a + .16) * 25, sin(a + .16) * 25) } g.closePath(); g.stroke(); g.fill(); disc(0, 0, 18, '#aab2cc'); g.fillStyle = '#d8123c'; g.beginPath(); g.moveTo(-9, -7); g.lineTo(9, -7); g.lineTo(0, 9); g.fill(); disc(0, 0, 3, INK); g.restore() }
  if (B.beam > 0) bigBeam(); if (B.curse > 0 && boss && !boss.dying) curseArt(boss); skillFront(); drawDec();
  for (const b of eb) drawShot(b); for (const b of bolts) { const q = b.t, x = b.x0 + (b.x - b.x0) * q, y = -30 + (b.y + 30) * q * q; disc(x, y, 9, INK); disc(x, y, 7, '#5a4c70'); disc(x - 2, y - 2, 2, '#fff'); g.strokeStyle = `rgba(${RED},.7)`; g.lineWidth = 1.5; g.beginPath(); g.ellipse(b.x, b.y, 20 * (1.6 - q), 9 * (1.6 - q), 0, 0, 7); g.stroke() }
  for (const p of parts) { const q = 1 - p.t / p.d; if (p.puff) { const z = p.z * (q > .75 ? (1 - q) * 4 : 1) * (.35 + .65 * q); g.globalAlpha = min(1, q * 2.4); if (reel('puff', (1 - q) * 5, p.x, p.y - 4, p.z * 7.4, { once: 1, a: min(.85, q * 1.7) })) continue; disc(p.x, p.y, z + 1.1, 'rgba(30,20,50,.75)'); disc(p.x, p.y, z, '#d9d3ee'); disc(p.x - z * .22, p.y - z * .28, z * .62, '#fff') } else if (p.fire && has2('fire')) { const z = p.z * (.25 + .4 * q), a = atan2(p.vy, p.vx); g.save(); g.translate(p.x, p.y); g.rotate(a); g.globalCompositeOperation = 'lighter'; g.globalAlpha = q * .9; g.fillStyle = q > .6 ? '#ffe9a0' : q > .3 ? '#ff9a30' : '#e0401c'; g.beginPath(); g.moveTo(z * 1.6, 0); g.quadraticCurveTo(0, -z * .55, -z * 2.6, 0); g.quadraticCurveTo(0, z * .55, z * 1.6, 0); g.fill(); g.restore() } else if (p.fire) { const z = p.z * (1.25 - q * .5), a = atan2(p.vy, p.vx); g.globalAlpha = min(1, q * 1.6); for (const [k, c] of [[1, '#d3202c'], [.72, '#ff8a1e'], [.42, '#ffeb8a']]) { g.fillStyle = c; g.beginPath(); g.ellipse(p.x, p.y, z * k, z * k * .8, a, 0, 7); g.fill(); g.beginPath(); g.moveTo(p.x + cos(a + 1.6) * z * k * .7, p.y + sin(a + 1.6) * z * k * .7); g.lineTo(p.x - cos(a) * z * k * 2.1, p.y - sin(a) * z * k * 2.1 - 2); g.lineTo(p.x + cos(a - 1.6) * z * k * .7, p.y + sin(a - 1.6) * z * k * .7); g.fill() } } else { const v = min(.075, 9 / (hypot(p.vx, p.vy) + 1)), z = p.z * (.35 + .65 * q); g.globalAlpha = q; g.lineCap = 'round'; g.strokeStyle = `rgb(${p.c})`; g.lineWidth = z * 1.25; g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.x - p.vx * v, p.y - p.vy * v); g.stroke(); g.strokeStyle = '#fff'; g.lineWidth = z * .5; g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.x - p.vx * v * .4, p.y - p.vy * v * .4); g.stroke() } } g.globalAlpha = 1;
  for (const f of fx) {
    if (f.n === 'ray') bigShot(f, sid, mc);
    else if (f.n === 'hit') { const q = f.t / .16; g.save(); g.translate(f.x, f.y); g.rotate(f.x * 3); if (!reel('hit', q * 8, 0, 0, 62, { once: 1 })) { g.fillStyle = '#fff'; starP(20 * (1 - q * .6), 4, .16); g.fill() } glow(mc, 0, 0, 26 * (1 - q), .8 * (1 - q)); g.restore() }
    else blast(f) }
  weather(); front(); if (B.slow > 0) { g.globalCompositeOperation = 'multiply'; g.fillStyle = `rgba(210,150,255,${.5 * min(1, B.slow * 3)})`; g.fillRect(-9, -9, W + 18, H + 18); g.globalCompositeOperation = 'source-over' } if (B.freeze > 0) { g.globalCompositeOperation = 'multiply'; g.fillStyle = `rgba(120,235,190,${.45 * min(1, B.freeze * 3)})`; g.fillRect(-9, -9, W + 18, H + 18); g.globalCompositeOperation = 'source-over' }
  if (boss?.dark > 0) { const q = min(1, boss.dark, 7 - boss.dark), d = g.createRadialGradient(PX, P.y - 28, 30, PX, P.y - 28, W * .62); d.addColorStop(0, 'rgba(4,2,16,0)'); d.addColorStop(1, `rgba(4,2,16,${.82 * q})`); g.fillStyle = d; g.fillRect(-9, -9, W + 18, H + 18) }
  g.drawImage(vig(), -9, -9, W + 18, H + 18); g.textAlign = 'center'; g.textBaseline = 'middle'; for (const w of words) { const q = min(1, w.t * 9), z = w.z * (1.5 - .5 * q); g.globalAlpha = min(1, (1 - w.t) * 4); g.save(); g.translate(clamp(w.x, 40, W - 40), w.y - w.t * 16); if (w.r) { g.rotate(w.r); g.transform(1, 0, -.16, 1, 0, 0); ink(w.s, 0, 0, z, '#fff', '#fff', z * .5) } ink(w.s, 0, 0, z, w.c); g.restore() } g.globalAlpha = 1;
  if (P.hp === 1 && mode === 'play') { g.strokeStyle = `rgba(255,40,90,${.3 + .25 * sin(T * 7)})`; g.lineWidth = 8; g.strokeRect(0, 0, W, H) }
  if (mode === 'play' && !touch && P.want !== P.lane) { g.fillStyle = '#fff'; g.strokeStyle = INK; g.lineWidth = 2; const y = lanes[P.want] - 28; g.beginPath(); g.moveTo(7, y - 7); g.lineTo(18, y); g.lineTo(7, y + 7); g.closePath(); g.stroke(); g.fill() }
  if (flash > 0) { g.fillStyle = `rgba(255,255,255,${flash})`; g.fillRect(-9, -9, W + 18, H + 18) } if (cut) { still = copyOf(still); stillFor = cut; if (cut.t > .05) { cutIn(); if (cut.as) asTag() } } else stillFor = sliceFor = null;
}
Object.assign(DEC, { abolt(f, q, b) { const z = f.big ? 1.9 : 1 + .25 * hs(f.j, 3), h = (f.y + 20) * 1.06; g.save(); const o = 1 - q * q; glow('130,190,255', f.x, f.y - 14, 60 * z, .5 * o); if (!reel('abolt', q * 8, f.x, f.y + 8, max(120, h * .62) * z, { ay: 1, h: h * 1.05, once: 1, a: .92, fx: f.j % 2 })) bolt(f.x, -10, f.x, f.y, 30, '#fff', 4 * o); g.restore(); if (f.big) { g.save(); pic('a_bolt', f.x, lanes[1] - 6, W * 1.25 * (1 + .25 * b), { a: min(.8, 1.3 * (1 - q)) }); g.restore() } ring1(f.x, f.y - 3, 10 + 190 * b * z, 9 * (1 - q), 'rgba(170,215,255,.95)', .2); spark(f.x, f.y - 4, calm ? 5 : 14, '150,205,255', b, 330, f.j) }, fate(f, q, b) { const o = 1 - q * q; for (const m of [-1, 1]) { g.save(); g.globalAlpha = .4 * o; g.translate(m * 26 * b, 0); g.fillStyle = 'rgba(120,255,190,.5)'; g.beginPath(); g.ellipse(f.x, f.y, 11, 26, 0, 0, 7); g.fill(); g.restore() } pic('a_dial', f.x, f.y, 78 + 46 * b, { a: .8 * o, rot: -3 * b }); ring1(f.x, f.y, 12 + 90 * b, 7 * (1 - q), 'rgba(168,255,207,.95)', 1) } });
// Shall's own shots, one kind per outfit, drawn at the origin pointing along a
function myShot(id, a, t, k) {
  { const c0 = id === 'dragon' ? '255,120,40' : SKINS[skin].c, l = 30 * k; g.save(); g.rotate(a); g.globalCompositeOperation = 'lighter'; for (const [w, q, al] of [[5.5, l, .3], [2.6, l * .75, .55]]) { g.fillStyle = `rgba(${c0},${al})`; g.beginPath(); g.moveTo(2, -w * k); g.quadraticCurveTo(-q * .4, -w * k * .7, -q, 0); g.quadraticCurveTo(-q * .4, w * k * .7, 2, w * k); g.fill() } g.fillStyle = 'rgba(255,255,255,.7)'; g.beginPath(); g.moveTo(0, -1.1 * k); g.lineTo(-l * .55, 0); g.lineTo(0, 1.1 * k); g.fill(); g.restore() } // a soft tail of light
  g.lineJoin = 'round'; g.strokeStyle = INK; g.lineWidth = 1.6; const c = SKINS[skin].c; glow(id === 'dragon' ? OR : c, 0, 0, 13 * k, .75);
  if (id === 'academy') { g.rotate(t * 9); put(spark4('255,47,94', 4, .3), 21 * k) }
  else if (id === 'dragon') { g.rotate(a); if (!reel('fire', t * 26 + k, 9 * k, 0, 40 * k, { ax: 1, h: 24 * k })) disc(0, 0, 5 * k, '#ff7a2a'); else reel('fire', t * 26 + 4, 7 * k, 0, 27 * k, { ax: 1, h: 13 * k, add: 1, a: .7 }) }
  else if (id === 'neon') { g.rotate(t * 11); put(spark4('255,95,174', 5, .48), 21 * k) }
  else if (id === 'pirate') { g.rotate(a); if (!reel('slash2', 1 + floor(t * 20) % 3, 1 * k, 0, 23 * k, { ax: .72, h: 27 * k })) disc(0, 0, 4 * k, '#ff3b4e') }
  else if (id === 'sorc') { put(orb('31,217,140'), 17 * k); g.rotate(a + .5); g.scale(1, .36); g.rotate(t * 10); g.lineCap = 'round'; for (const o of [0, PI]) { g.strokeStyle = 'rgba(190,255,226,.95)'; g.lineWidth = 1.5 * k; g.beginPath(); g.arc(0, 0, 9.5 * k, o, o + 2.2); g.stroke() } }
  else { if (!reel('blade', 0, 0, 0, 17 * k, { rot: t * 30 })) disc(0, 0, 6 * k, '#e2e7f6'); g.rotate(t * 24); crescent(0, 0, 8.6 * k, 0, 1.9, 2.2 * k, '255,170,80', .95); crescent(0, 0, 8.6 * k, PI, PI + 1.9, 2.2 * k, '255,230,190', .85) }
}
// the clicked shot: a big version that rips across the lane and leaves a trail
function bigShot(f, id, c) {
  if (roar()) return; const p = min(1, f.t / .13), q = 1 - f.t / .2, z = 2 + f.k * .16, hx = f.x + (W + 30 - f.x) * p, bx = has2('be_' + hue(id === 'dragon' ? OR : c, 1)) ? hx : min(hx, f.x + 60), hy = f.y0 + (f.y - f.y0) * min(1, (hx - f.x) / 60), col = id === 'dragon' ? OR : id === 'pirate' ? '255,80,90' : c;
  const line = (w, s, j = 0) => { g.strokeStyle = s; g.lineWidth = w; g.beginPath(); g.moveTo(f.x, f.y0); g.lineTo(bx, hy); if (hx > bx) for (let i = 1; i < 10; i++) g.lineTo(bx + (hx - bx) * i / 9, f.y + (j && i < 9 ? rnd(-j, j) : 0)); g.stroke() };
  g.save(); g.lineCap = g.lineJoin = 'round'; g.globalCompositeOperation = 'lighter'; line((18 + f.k * 3) * q, `rgba(${col},${.5 * q})`); g.globalCompositeOperation = 'source-over'; line((7 + f.k * 1.4) * q, `rgba(${col},${.9 * q})`, id === 'academy' ? 7 : id === 'dragon' ? 5 : 0); line((3 + f.k * .6) * q, `rgba(255,255,255,${q})`, id === 'academy' ? 5 : 0); g.restore();
  reel('be_' + hue(col, 1), f.t * 40, f.x, f.y0, max(20, hypot(hx - f.x, hy - f.y0)), { ax: 0, rot: atan2(hy - f.y0, hx - f.x), h: (30 + f.k * 5) * q, a: min(1, q * 1.5) });
  if (id === 'dragon') for (let i = 0; i < 6; i++) { const x = f.x + (hx - f.x) * (i / 6 + .1); disc(x, f.y + sin(i * 2 + f.t * 60) * 7, (10 - i * .6) * q, `rgba(255,${120 + i * 18},40,${.7 * q})`) }
  if (p < 1) { g.save(); g.translate(hx, hy); myShot(id, 0, f.t, z); g.restore() } glow(col, f.x, f.y0, 34 * q, 1);
}
// an explosion the way anime draws it: a white-hot star, then rolling smoke in flat tones with an ink edge
function blast(f) {
  const q = clamp(f.t * f.r / 8, 0, 1), k = f.k, pop = f.n === 'pop', o = ease(q * 1.3), sd = f.rot || 0, h = i => { const v = sin(i * 91.7 + sd * 47.3) * 43758.5; return v - floor(v) }, C = pop ? ['#8a2a7a', '#ff6fb8', '#ffd3ec'] : q < .4 ? ['#a8241c', '#ff8a24', '#fff0a0'] : ['#3a2348', '#a0506a', '#ffb070'];
  glow(pop ? PK : OR, f.x, f.y, 74 * k, .9 * (1 - q)); const drawn = reel(pop ? 'pop' : 'boom', q * 11.9, f.x, f.y - 6 * k * q, 142 * k, { once: 1, rot: sd }); g.save(); g.translate(f.x, f.y);
  if (!drawn && q > .1) { const n = 9, R = 30 * k * o, z = i => k * (15 + 7 * h(i)) * (q < .35 ? q / .35 : 1 - ((q - .35) / .65) ** 2), at = i => [cos(i * 6.283 / n + sd) * R * (.72 + .5 * h(i + 20)), sin(i * 6.283 / n + sd) * R * (.62 + .4 * h(i + 40)) - 16 * k * q * q]; for (const [e, c, dx, m] of [[2.4, INK, 0, 1], [0, C[0], 0, 1], [0, C[1], -.16, .8], [0, C[2], -.34, .42]]) for (let i = 0; i < n; i++) { const [x, y] = at(i), zz = z(i); if (zz > .6) disc(x + zz * dx, y + zz * dx * 1.2, zz * m + (e && zz > 2 ? e : 0), c) } }
  if (!drawn && q < .34) { const p = 1 - q / .34, R = k * (24 + 34 * ease(q * 4)); g.rotate(sd); g.lineJoin = 'miter'; for (const [m, c] of [[1.12, INK], [1, pop ? '#ff8fd0' : '#ffc02e'], [.68, '#fff']]) { g.fillStyle = c; g.beginPath(); for (let i = 0; i < 22; i++) { const a = i * PI / 11, l = R * m * (i % 2 ? .46 : .75 + .5 * h(i)) * (.4 + .6 * p); g.lineTo(cos(a) * l, sin(a) * l) } g.closePath(); g.fill() } g.rotate(-sd) }
  if (stage > WK) { const u = clamp(1 - q * 2.3, 0, 1); if (u > 0) { const R = 58 * k * o; g.save(); g.globalCompositeOperation = 'lighter'; g.scale(1, .8); const z = g.createRadialGradient(0, 0, R * .62, 0, 0, R * 1.12); z.addColorStop(0, 'rgba(255,255,255,0)'); z.addColorStop(.72, `rgba(255,244,214,${.85 * u})`); z.addColorStop(1, 'rgba(255,220,160,0)'); g.fillStyle = z; g.beginPath(); g.arc(0, 0, R * 1.12, 0, 7); g.fill(); g.restore() } g.restore(); return }
  g.strokeStyle = `rgba(255,255,255,${.95 * (1 - q)})`; g.lineWidth = 3.4 * (1 - q) * k; g.beginPath(); g.ellipse(0, 0, 58 * k * o, 46 * k * o, 0, 0, 7); g.stroke(); g.lineCap = 'round'; g.lineWidth = 2 * k * (1 - q); for (let i = 0; i < 10; i++) { const a = i * .628 + sd * 2, a0 = k * (26 + 40 * o), l = k * 22 * (1 - q) * (.4 + h(i + 60)); g.beginPath(); g.moveTo(cos(a) * a0, sin(a) * a0); g.lineTo(cos(a) * (a0 + l), sin(a) * (a0 + l)); g.stroke() }
  g.restore();
}
// light: shafts from the sky, floating motes, a colour wash, petals near the lens and wind lines
const LIT = [['255,205,250', '#ff9ad8', '#3a2a9a'], ['255,190,120', '#ff8a4a', '#5a1a5a'], ['255,200,110', '#ffa040', '#2a3a7a'], ['150,255,210', '#4ad0a0', '#3a2050'], ['255,110,110', '#ff4a5a', '#2a0a3a'], ['200,230,255', '#90c8ff', '#2a3a8a'], ['255,220,150', '#ffc870', '#1a4a6a'], ['255,190,110', '#ffa850', '#5a1a3a'], ['255,130,60', '#ff6a2a', '#3a0a2a'], ['160,255,240', '#80ffe8', '#3a2a9a'], ['255,214,150', '#ffb45a', '#3a1a7a'], ['140,255,240', '#ffce6a', '#123a5a'], ['255,150,110', '#ff7a4a', '#3a0f2a'], ['240,225,255', '#d9c0ff', '#6a5ab8'], ['255,214,150', '#ffb45a', '#5a1030'], ['200,255,160', '#8ae05a', '#1a3a3a'], ['255,170,100', '#ff8a3a', '#3a1420'], ['190,210,255', '#8aa8ff', '#1c1c5a'], ['255,170,190', '#e0607a', '#2a1030'], ['255,220,150', '#ffc05a', '#4a2410'], ['255,150,230', '#ff5ac8', '#101a5a']];
let rayC = null, rayK = '', washC = null, washK = '';
function rays() {
  const c = LIT[stage][0], key = stage + ':' + W + ':' + H; if (key !== rayK) { rayK = key; rayC = document.createElement('canvas'); rayC.width = 128; rayC.height = 256; const t = rayC.getContext('2d'), v = t.createLinearGradient(0, 0, 0, 256), h = t.createLinearGradient(0, 0, 128, 0); v.addColorStop(0, `rgba(${c},1)`); v.addColorStop(1, `rgba(${c},0)`); t.fillStyle = v; t.fillRect(0, 0, 128, 256); h.addColorStop(0, 'rgba(0,0,0,0)'); h.addColorStop(.35, '#000'); h.addColorStop(.65, '#000'); h.addColorStop(1, 'rgba(0,0,0,0)'); t.globalCompositeOperation = 'destination-in'; t.fillStyle = h; t.fillRect(0, 0, 128, 256) }
  g.save(); g.globalCompositeOperation = 'lighter'; for (let i = 0; i < 6; i++) { const x = ((i * 97 - cam * .1) % (W + 160) + W + 160) % (W + 160) - 60, w = 26 + i * 17 % 44; g.save(); g.translate(x, -20); g.rotate(.42); g.globalAlpha = .13 + .1 * sin(T * .7 + i * 1.9); g.drawImage(rayC, -w / 2, 0, w, H * 1.15); g.restore() }
  if (!calm) for (let i = 0; i < 16; i++) { const x = ((i * 71 + sin(T * .5 + i) * 14 - cam * .22) % (W + 30) + W + 30) % (W + 30) - 15, y = (H + 20 - (i * 53 + T * (5 + i % 4 * 3)) % (H + 30)), z = 1.6 + i % 5 * 1.5; g.globalAlpha = .16 + .14 * sin(T * 1.6 + i * 2.3); disc(x, y, z, `rgb(${c})`); g.globalAlpha *= .8; disc(x, y, z * .5, '#fff') } g.restore();
}
function front() {
  const key = stage + ':' + W + ':' + H, [c, a, b] = LIT[stage]; if (key !== washK) { washK = key; washC = document.createElement('canvas'); washC.width = 32; washC.height = 64; const t = washC.getContext('2d'), v = t.createLinearGradient(32, 0, 0, 64); v.addColorStop(0, a); v.addColorStop(.5, '#808080'); v.addColorStop(1, b); t.fillStyle = v; t.fillRect(0, 0, 32, 64) }
  g.save(); g.globalCompositeOperation = 'soft-light'; g.globalAlpha = .5; g.drawImage(washC, -9, -9, W + 18, H + 18); g.restore(); if (calm) return;
  const k = FALL[stage], fc = FC[k], up = k === 'e' || k === 'w'; for (let i = 0; i < 5; i++) { const sp = 46 + i * 13, x = ((i * 173 - T * sp - cam * 1.5) % (W + 120) + W + 120) % (W + 120) - 50, y0 = (i * 97 + T * (22 + i * 6)) % (H + 60) - 30, y = up ? H - y0 : y0; g.save(); g.translate(x, y); g.rotate(T * .8 + i * 2); g.scale(1, .55 + .3 * sin(T * 1.7 + i)); const z = 8 + i % 3 * 4, d = g.createRadialGradient(0, 0, z * .35, 0, 0, z); d.addColorStop(0, `rgba(${fc},.5)`); d.addColorStop(1, `rgba(${fc},0)`); g.fillStyle = d; g.beginPath(); g.arc(0, 0, z, 0, 7); g.fill(); g.restore() }
}
let vg, vk = ''; function vig() { const k = W + 'x' + H; if (k !== vk) { vk = k; vg = document.createElement('canvas'); vg.width = W / 2; vg.height = H / 2; const t = vg.getContext('2d'), q = t.createRadialGradient(W / 4, H / 4, H * .2, W / 4, H / 4, max(W, H) * .36); q.addColorStop(0, 'rgba(10,4,30,0)'); q.addColorStop(1, 'rgba(10,4,30,.42)'); t.fillStyle = q; t.fillRect(0, 0, W, H) } return vg }
const FALL = ['p', 'p', 'w', 'd', 'e', 's', 'p', 'd', 'e', 's', 'd', 'd', 'e', 's', 'd', 'w', 'e', 's', 'p', 'd', 's'], FC = { p: '255,200,224', w: '200,255,170', d: '255,236,180', e: '255,140,70', s: '255,255,255' };
function weather() {
  if (stage === WK) return noteFall(); if (AIR[stage]) return air2(AIR[stage]);
  if (calm) return; const k = FALL[stage], n = H > 300 ? 34 : 26, c = FC[k];
  for (let i = 0; i < n; i++) { const up = k === 'e' || k === 'w', v = 16 + i % 7 * 6, y0 = (i * 83 + T * v) % (H + 20), y = up ? H - y0 : y0 - 10, x = ((i * 191 + sin(T * .9 + i) * 16 - cam * .6 - T * 14) % (W + 40) + W + 40) % (W + 40) - 20; g.fillStyle = `rgba(${c},${.55 + .3 * sin(T * 2 + i)})`; if (k === 'p') { g.save(); g.translate(x, y); g.rotate(T * 1.4 + i); g.beginPath(); g.ellipse(0, 0, 3.2, 1.7 * abs(sin(T * 2 + i)) + .5, 0, 0, 7); g.fill(); g.restore() } else disc(x, y, k === 's' ? 1 + i % 3 * .5 : .7 + i % 2 * .6, g.fillStyle) }
}
const jit0 = (i, o = 0) => { const v = sin(i * 127.1 + (tw + o) * 311.7) * 43758.5; return v - floor(v) }; // a new hand-drawn wobble twelve times a second
const jit = i => { let q = T * 12 - tw; q = q > 0 && q < 1 ? q * q * (3 - 2 * q) : 0; const a = jit0(i); return q ? a + (jit0(i, 1) - a) * q : a }; // the same, flowing from one step to the next
function pic(n, x, y, w, o = {}) { const im = IMG['x_' + n + '.webp']; if (!im) return; const h = w * im.height / im.width; g.save(); g.translate(x, y); if (o.rot) g.rotate(o.rot); g.scale((o.fx ? -1 : 1) * (o.sx || 1), (o.fy ? -1 : 1) * (o.sy || 1)); g.globalAlpha = o.a ?? 1; if (o.add) g.globalCompositeOperation = 'lighter'; g.drawImage(im, -w * (o.ax ?? .5), -h * (o.ay ?? .5), w, h); g.restore() }
function animeBeam(x, y, x2, h, c, k, dir = 1) { // ink edge, coloured body, white heart, rings and lightning
  const L = abs(x2 - x), edge = (hh, col, wob, st) => { g.fillStyle = col; g.beginPath(); g.moveTo(x, y); const n = 12; for (const s of [-1, 1]) for (let j = 0; j <= n; j++) { const i = s < 0 ? j : n - j, t = i / n, z = hh * min(1, .35 + t * 5) * k; g.lineTo(x + dir * L * t, y + s * (z + (jit(i * 7 + s * 31 + st) - .4) * wob * k)) } g.closePath(); g.fill() };
  g.save(); g.globalCompositeOperation = 'lighter'; edge(h * .95, `rgba(${c},.28)`, h * .3, 1); g.globalCompositeOperation = 'source-over'; const bn = 'be_' + hue(c, 1);
  if (IMG['y_' + bn + '.webp']) { const u = T * 20, w0 = W * .62; for (let X = 0, i = 0; X < L; X += w0 * .996, i++) reel(i ? bn.replace('be', 'bt') : bn, u, x + dir * X, y, w0, { ax: 0, h: h * 2.75 * k * (1 + .07 * jit(3)), fx: dir < 0, a: 1 }); reel(bn, u + 5, x, y, L, { ax: 0, h: h * 1.5 * k, fx: dir < 0, fy: 1, a: .55, add: 1 }) }
  else { reel(bn, 0, 0, 0, 1); edge(h * .62 + 2.5, INK, 6, 2); edge(h * .62, `rgb(${c})`, 6, 2); edge(h * .43, `rgba(255,255,255,.45)`, 6, 3); edge(h * .27, '#fff', 4, 4) }
  g.lineCap = 'round'; for (let i = 0; i < 4; i++) { const q = (T * 2.6 + i / 4) % 1, rx = x + dir * L * q, rr = h * (.75 + .35 * q) * k; g.strokeStyle = `rgba(255,255,255,${.9 * (1 - q)})`; g.lineWidth = 2.6; g.beginPath(); g.ellipse(rx, y, rr * .26, rr, 0, 0, 7); g.stroke(); g.strokeStyle = `rgba(${c},${.9 * (1 - q)})`; g.lineWidth = 1.2; g.beginPath(); g.ellipse(rx + 3, y, rr * .32, rr * 1.12, 0, 0, 7); g.stroke() }
  for (const s of [0, PI]) ribbon(x, y, L * dir, h * .78 * k, s, c);
  for (let i = 0; i < 2; i++) bolt(x, y, x2, y + (jit(i + 90) - .5) * h, h * .8, i ? '#fff' : `rgb(${c})`, 1.2);
  g.fillStyle = '#fff'; for (let i = 0; i < 10; i++) { const q = (i * .137 + T * 3.1) % 1; g.fillRect(x + dir * L * q, y + (i * 37 % 40 - 20) / 40 * h * k, dir * 30, 1.4) } g.restore();
}
// a ribbon of light that winds along a line: thin when it turns away, broad when it faces the player
function ribbon(x, y, len, r, ph, c, turns = 3.2, v = 11) {
  const n = 44, P = []; for (let i = 0; i <= n; i++) { const t = i / n, a = t * turns * PI * 2 - T * v + ph; P.push([x + len * t, y + sin(a) * r * (.55 + .5 * t), (1.2 + 3.4 * max(0, cos(a))) * min(1, t * 6) * min(1, (1 - t) * 5 + .25), cos(a)]) }
  g.save(); g.lineCap = 'round'; for (const [k, col, al] of [[2.6, `rgb(${c})`, .5], [1, '#fff', .95]]) { g.strokeStyle = col; for (let i = 0; i < n; i++) { const p = P[i], q = P[i + 1]; if (p[3] < -.1) continue; g.globalAlpha = al * (.35 + .65 * max(0, p[3])); g.lineWidth = max(.5, p[2] * k * .55); g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(q[0], q[1]); g.stroke() } } g.restore();
}
const tone = (c, k) => 'rgb(' + c.split(',').map(v => k < 1 ? v * k | 0 : 255 - (255 - v) / k | 0) + ')'; // darker below 1, lighter above 1
// lightning: thick where it starts, thin where it ends, with small side branches and a glow of its own colour
function bolt(x, y, x2, y2, amp, col, w) {
  const n = 10, P = [], a = atan2(y2 - y, x2 - x), nx = -sin(a), ny = cos(a); for (let i = 0; i <= n; i++) { const o = i % n ? (jit0(i * 13 + x2 + amp) - .5) * amp : 0; P.push([x + (x2 - x) * i / n + nx * o, y + (y2 - y) * i / n + ny * o]) }
  const band = z => { g.beginPath(); for (const s of [-1, 1]) for (let j = 0; j <= n; j++) { const i = s < 0 ? j : n - j, h = s * z * (1 - i / n * .85); g.lineTo(P[i][0] + nx * h, P[i][1] + ny * h) } g.closePath(); g.fill() };
  g.save(); g.globalCompositeOperation = 'lighter'; const a0 = g.globalAlpha; g.fillStyle = col; g.globalAlpha = a0 * .22; band(w * 3.4); g.globalAlpha = a0 * .75; band(w * 1.15); g.lineCap = 'round'; g.strokeStyle = col; g.lineWidth = w * .6;
  for (const i of [3, 6]) { const s = jit0(i + x2) < .5 ? -1 : 1, l = amp * (.5 + .5 * jit0(i + 7)), [u, v] = P[i]; g.beginPath(); g.moveTo(u, v); g.lineTo(u + cos(a + s * .7) * l * .5, v + sin(a + s * .7) * l * .5); g.lineTo(u + cos(a + s * .45) * l, v + sin(a + s * .45) * l); g.stroke() }
  g.fillStyle = '#fff'; g.globalAlpha = a0 * .95; band(w * .5); g.restore();
}
// small painted things (shots, stars) are drawn once and kept
const inkC = {}; const baked = (k, z, f) => inkC[k] ||= (() => { const c = document.createElement('canvas'); c.width = c.height = z; const x = c.getContext('2d'); x.translate(z / 2, z / 2); f(x, z / 2); return c })();
const put = (c, w) => g.drawImage(c, -w / 2, -w / 2, w, w);
// a ball of energy: deep edge, glowing body, a hot heart off centre and one crisp crescent of light
const orb = c => baked('orb' + c, 128, (x, R) => {
  const r0 = R * .62; let q = x.createRadialGradient(0, 0, r0 * .8, 0, 0, R); q.addColorStop(0, `rgba(${c},.85)`); q.addColorStop(.35, `rgba(${c},.3)`); q.addColorStop(1, `rgba(${c},0)`); x.fillStyle = q; x.fillRect(-R, -R, R * 2, R * 2);
  const d = (r, f, a = 0, b = 0) => { x.fillStyle = f; x.beginPath(); x.arc(a, b, r, 0, 7); x.fill() }; d(r0, tone(c, .42)); q = x.createRadialGradient(-r0 * .2, -r0 * .25, 0, 0, 0, r0); q.addColorStop(0, tone(c, 2.6)); q.addColorStop(.55, `rgb(${c})`); q.addColorStop(1, tone(c, .72)); d(r0 * .9, q);
  d(r0 * .52, tone(c, 3.4), -r0 * .1, -r0 * .1); d(r0 * .38, '#fff', -r0 * .1, -r0 * .1); x.strokeStyle = 'rgba(255,255,255,.9)'; x.lineWidth = r0 * .11; x.lineCap = 'round'; x.beginPath(); x.arc(0, 0, r0 * .74, -2.7, -1.5); x.stroke(); x.strokeStyle = tone(c, 1.8); x.beginPath(); x.arc(0, 0, r0 * .74, .5, 1.5); x.stroke()
});
// a bubble of light: clear in the middle, bright at the rim, two reflections
const bubble = c => baked('bub' + c, 256, (x, R) => {
  let q = x.createRadialGradient(0, 0, R * .5, 0, 0, R * .94); q.addColorStop(0, `rgba(${c},0)`); q.addColorStop(.72, `rgba(${c},.14)`); q.addColorStop(.93, `rgba(${c},.62)`); q.addColorStop(1, `rgba(${c},0)`); x.fillStyle = q; x.beginPath(); x.arc(0, 0, R * .94, 0, 7); x.fill();
  x.lineCap = 'round'; for (const [r, a, b, w, f] of [[.80, -2.75, -1.75, .075, 'rgba(255,255,255,.9)'], [.80, -1.55, -1.4, .07, 'rgba(255,255,255,.8)'], [.83, .35, 1.3, .035, 'rgba(255,255,255,.55)'], [.905, 0, 6.3, .014, 'rgba(255,255,255,.75)']]) { x.strokeStyle = f; x.lineWidth = R * w; x.beginPath(); x.arc(0, 0, R * r, a, b); x.stroke() }
});
// one dragon scale: dark edge, crimson to rose, a ridge and a glint
const scale1 = () => baked('scale', 96, (x, R) => {
  const p = k => { x.beginPath(); x.moveTo(0, -R * .92 * k); x.bezierCurveTo(R * .62 * k, -R * .62 * k, R * .74 * k, R * .12 * k, 0, R * .92 * k); x.bezierCurveTo(-R * .74 * k, R * .12 * k, -R * .62 * k, -R * .62 * k, 0, -R * .92 * k); x.fill() };
  x.fillStyle = '#4a0626'; p(1); let q = x.createLinearGradient(-R * .5, -R, R * .5, R); q.addColorStop(0, '#ffd3e2'); q.addColorStop(.35, '#ff5f96'); q.addColorStop(1, '#a80f48'); x.fillStyle = q; p(.86); x.fillStyle = 'rgba(90,4,44,.45)'; x.beginPath(); x.moveTo(0, -R * .7); x.quadraticCurveTo(R * .62, R * .02, 0, R * .74); x.fill(); x.fillStyle = 'rgba(255,255,255,.9)'; x.beginPath(); x.ellipse(-R * .2, -R * .3, R * .07, R * .26, .3, 0, 7); x.fill()
});
// two rings of scales circle her, tilted like orbits; front = the half that passes before her
let wardHit = { t: -9, a: 0 }; // the last shot that bounced off the scales
function scaleRings(x, y, front) {
  const im = scale1(), out = B.scales < 1 ? 1 + (1 - B.scales) * .5 : 1; for (const [tilt, sp, o] of [[.42, 2.3, 0], [-.42, -2.3, .35]]) for (let i = 0; i < 9; i++) { const a = i * PI * 2 / 9 + T * sp + o, z = sin(a); if (z > 0 !== front) continue; const u = cos(a) * 50 * out, v = z * 15 * out, X = x + u * cos(tilt) - v * sin(tilt), Y = y + u * sin(tilt) + v * cos(tilt), s = 1 + z * .22; g.save(); g.translate(X, Y); g.rotate(cos(a) * .55); g.scale(.55 + .45 * abs(z), 1); g.globalAlpha = front ? 1 : .62; g.drawImage(im, -11 * s, -11 * s, 22 * s, 22 * s); g.restore() }
}
const wing = c => baked('wing' + c, 96, (x, R) => { const k = (c.match(/[\d.]+/g) || [255, 90, 170]).slice(0, 3).join(','); const lobe = (a, b, s, f) => { x.fillStyle = f; x.beginPath(); x.moveTo(0, 0); x.bezierCurveTo(R * .15 * s, -R * .95 * s, R * .98 * s, -R * .98 * s, R * .84 * s, -R * .22 * s); x.quadraticCurveTo(R * .7 * s, R * .04, 0, 0); x.fill(); x.beginPath(); x.moveTo(0, 0); x.bezierCurveTo(R * .7 * s, R * .02, R * .78 * s, R * .5 * s, R * .5 * s, R * .66 * s); x.quadraticCurveTo(R * .3 * s, R * .9 * s, 0, 0); x.fill() }; lobe(0, 0, 1, '#2a0a3c'); const q = x.createRadialGradient(0, 0, 0, 0, 0, R); q.addColorStop(0, '#fff'); q.addColorStop(.35, tone(k, 2)); q.addColorStop(1, `rgb(${k})`); lobe(0, 0, .88, q); x.fillStyle = 'rgba(255,255,255,.85)'; for (const [a, b, r] of [[.6, -.62, .07], [.68, -.42, .05], [.46, .42, .06]]) { x.beginPath(); x.arc(R * a, R * b, R * r, 0, 7); x.fill() } });
// a star of light with n points: glow, deep edge, colour, white heart
const spark4 = (c, n, q0) => baked('st' + c + n, 128, (x, R) => {
  let q = x.createRadialGradient(0, 0, 0, 0, 0, R); q.addColorStop(0, `rgba(${c},.75)`); q.addColorStop(.5, `rgba(${c},.2)`); q.addColorStop(1, `rgba(${c},0)`); x.fillStyle = q; x.fillRect(-R, -R, R * 2, R * 2);
  const st = (r, f) => { x.fillStyle = f; x.beginPath(); for (let i = 0; i <= n * 2; i++) { const a = i * PI / n - PI / 2, k = i % 2 ? r * q0 : r; if (!i) x.moveTo(cos(a) * k, sin(a) * k); else { const m = a - PI / n / 2, z = r * (q0 + (1 - q0) * .28); x.quadraticCurveTo(cos(m) * z, sin(m) * z, cos(a) * k, sin(a) * k) } } x.fill() };
  st(R * .92, tone(c, .5)); q = x.createLinearGradient(0, -R, 0, R); q.addColorStop(0, tone(c, 2.4)); q.addColorStop(.5, `rgb(${c})`); q.addColorStop(1, tone(c, .8)); st(R * .8, q); st(R * .5, tone(c, 3.2)); st(R * .32, '#fff')
});
const sigArt = (c, k, px) => baked('sig' + k + px + c, px, (x, B) => {
  const R = B / (k === 1 ? .86 : 1.12), circ = (r, w, col) => { x.lineWidth = R * w; x.strokeStyle = col; x.beginPath(); x.arc(0, 0, R * r, 0, 7); x.stroke() }, C = `rgb(${c})`, L = tone(c, 2.4); x.lineCap = x.lineJoin = 'round';
  if (k !== 1) { let q = x.createRadialGradient(0, 0, R * .15, 0, 0, B); q.addColorStop(0, `rgba(${c},.05)`); q.addColorStop(.7, `rgba(${c},.16)`); q.addColorStop(.893, `rgba(${c},.5)`); q.addColorStop(1, `rgba(${c},0)`); x.fillStyle = q; x.fillRect(-B, -B, B * 2, B * 2); circ(1, .032, C); circ(1, .011, '#fff'); circ(.93, .009, C); circ(.80, .02, C); circ(.80, .007, '#fff');
    for (let i = 0; i < 24; i++) { x.save(); x.rotate(i * PI / 12); x.translate(0, -R * .865); x.strokeStyle = i % 6 ? C : L; x.lineWidth = R * .013; x.beginPath(); const u = R * .03; if (i % 6 === 0) { x.moveTo(0, -u * 1.3); x.lineTo(u, 0); x.lineTo(0, u * 1.3); x.lineTo(-u, 0); x.closePath() } else if (i % 3 === 0) x.arc(0, 0, u * .8, 0, 7); else if (i % 2) { x.moveTo(-u, u); x.quadraticCurveTo(0, -u * 2, u, u) } else { x.moveTo(-u * .7, -u); x.lineTo(-u * .7, u); x.moveTo(u * .2, -u); x.lineTo(u * .9, 0); x.lineTo(u * .2, u) } x.stroke(); x.restore() } }
  if (k) { for (const [w, col] of [[.03, `rgba(${c},.55)`], [.011, '#fff']]) { x.lineWidth = R * w; x.strokeStyle = col; for (const o of [0, PI / 3]) { x.beginPath(); for (let i = 0; i < 3; i++) x.lineTo(sin(o + i * PI / 1.5) * R * .78, -cos(o + i * PI / 1.5) * R * .78); x.closePath(); x.stroke() } } circ(.39, .018, C); circ(.39, .006, '#fff'); circ(.33, .008, C); x.fillStyle = '#fff'; for (let i = 0; i < 6; i++) { x.save(); x.rotate(i * PI / 3); x.translate(0, -R * .78); x.beginPath(); for (let j = 0; j < 8; j++) { const r = j % 2 ? R * .016 : R * .055; x.lineTo(sin(j * PI / 4) * r, -cos(j * PI / 4) * r) } x.fill(); x.restore() } }
});
function sigil(x, y, r, c, a = 1, sq = 1, sp = 1) { // a magic circle, flat on the floor or facing the player
  if (r < .5) return; const d = r * S, px = d < 40 ? 96 : d < 80 ? 192 : d < 170 ? 384 : 512, one = d < 230, im = sigArt(c, one ? 2 : 0, px), i2 = one ? 0 : sigArt(c, 1, px), z = r * 1.12, z2 = r * .86; g.save(); g.translate(x, y); g.scale(1, sq); g.globalAlpha *= a; g.globalCompositeOperation = 'lighter'; g.save(); g.rotate(T * sp); g.drawImage(im, -z, -z, z * 2, z * 2); g.restore(); if (i2) { g.rotate(-T * sp * 1.2); g.drawImage(i2, -z2, -z2, z2 * 2, z2 * 2) } g.restore();
}
function chain(x, y, x2, y2) { const n = max(3, floor(hypot(x2 - x, y2 - y) / 9)), a = atan2(y2 - y, x2 - x); for (let i = 0; i <= n; i++) { g.save(); g.translate(x + (x2 - x) * i / n, y + (y2 - y) * i / n); g.rotate(a); for (const [w, c] of [[4, INK], [2, '#7dffc8']]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.ellipse(0, 0, 5.5, i % 2 ? 2.6 : 1, 0, 0, 7); g.stroke() } g.restore() } }
function aura(x, y, h, cols) { // power-up flames
  const n = 'au_' + hue(cols[0]), a = Math.min(1, (+(String(cols[0]).match(/([.\d]+)\)$/) || [0, .5])[1]) * 1.55); if (reel(n, T * 14, x, y + 5, h * 1.02, { h: h * 1.28, ay: 1, a: a * .85 })) { reel(n, T * 14 + 4, x, y + 5, h * .8, { h: h * 1.05, ay: 1, a: a * .4, add: 1, fx: 1 }); return }
  for (let l = 0; l < cols.length; l++) { const k = 1 - l * .2, n = 11; g.fillStyle = cols[l]; g.beginPath(); g.moveTo(x - 30 * k, y + 3); for (let i = 0; i <= n; i++) { const t = i / n * 2 - 1, e = sqrt(max(0, 1 - t * t * .82)), top = h * k * e * (i % 2 ? 1 + jit(i + l * 9) * .32 : .74), sx = x + t * 32 * k; g.quadraticCurveTo(sx - 3, y - top * .5, sx + (jit(i + 40) - .5) * 7, y - top) } g.lineTo(x + 30 * k, y + 3); g.closePath(); g.fill() }
}
function focus(x, y, c, a, r0 = .62) { // manga focus lines around the edge
  if (calm) return; const R = hypot(W, H) * .75; g.fillStyle = `rgba(${c},${a})`; for (let i = 0; i < 44; i++) { const b = (i + jit(i) * .8) * PI / 22, w = .006 + .017 * jit(i + 60), q = R * (r0 + .28 * jit(i + 120)); g.beginPath(); g.moveTo(x + cos(b) * q, y + sin(b) * q * .8); g.lineTo(x + cos(b - w) * R * 1.6, y + sin(b - w) * R * 1.6); g.lineTo(x + cos(b + w) * R * 1.6, y + sin(b + w) * R * 1.6); g.fill() }
}
function starTail(P, c) { // points x,y from the oldest to the newest; thin at the tail
  const n = P.length / 2; if (n < 3) return; const E = [[], []]; for (let i = 0; i < n; i++) { const a = max(0, i - 1) * 2, b = min(n - 1, i + 1) * 2, dx = P[b] - P[a], dy = P[b + 1] - P[a + 1], l = hypot(dx, dy) || 1, w = i / (n - 1); E[0].push([P[i * 2] - dy / l * w, P[i * 2 + 1] + dx / l * w]); E[1].push([P[i * 2] + dy / l * w, P[i * 2 + 1] - dx / l * w]) }
  g.save(); g.globalCompositeOperation = 'lighter'; for (const [k, f] of [[4.2, `rgba(${c},.28)`], [2, `rgba(${c},.85)`], [.8, '#fff']]) { g.fillStyle = f; g.beginPath(); for (const s of [0, 1]) { const Q = s ? [...E[1]].reverse() : E[0]; Q.forEach((p, m) => { const i = s ? n - 1 - m : m, X = P[i * 2] + (p[0] - P[i * 2]) * k, Y = P[i * 2 + 1] + (p[1] - P[i * 2 + 1]) * k; if (!m) return g.lineTo(X, Y); const h = Q[m - 1], o = s ? i + 1 : i - 1, U = P[o * 2] + (h[0] - P[o * 2]) * k, V = P[o * 2 + 1] + (h[1] - P[o * 2 + 1]) * k; g.quadraticCurveTo(U, V, (U + X) / 2, (V + Y) / 2); if (m === Q.length - 1) g.lineTo(X, Y) }) } g.fill() } g.restore();
}
function moth(x, y, z, c, t) { const f = .18 + .82 * abs(sin(t * 11)), im = wing(c); z *= 1.7; g.save(); g.translate(x, y); g.rotate(sin(t * 2) * .5 + .25); for (const s of [-1, 1]) { g.save(); g.scale(s * f, 1); g.drawImage(im, -z, -z, z * 2, z * 2); g.restore() } g.restore() }
let imp = null, tw = 0;
const ease = q => 1 - (1 - clamp(q, 0, 1)) ** 3;
const has2 = n => IMG['y_' + n + '.webp'];
const r0 = n => 17 + min(20, n || 0) * .7;
// a ring in one throw of a dry brush: thick where it starts, split hairs where it ends
const enso = (c, R) => { const h = i => { const v = sin(i * 78.233) * 43758.5; return v - floor(v) }, arc = (rr, w, a0, a1, t0, t1) => { const n = 40; for (const sg of [1, -1]) for (let j = 0; j <= n; j++) { const i = sg > 0 ? j : n - j, t = i / n, a = a0 + (a1 - a0) * t, k = min(1, t / t0) * min(1, (1 - t) / t1), z = w * .5 * k * (2 - k) * sg; if (!j && sg > 0) g.moveTo(cos(a) * (rr + z), sin(a) * (rr + z)); else g.lineTo(cos(a) * (rr + z), sin(a) * (rr + z)) } g.closePath() };
  for (const [col, w, off, a0, a1] of [[tone(c, .28), .27, 0, .05, 5.35], [`rgb(${c})`, .215, 0, .12, 5.15], [tone(c, 2.2), .10, -.03, .3, 4.3], ['#fff', .042, -.04, .5, 3.7]]) { g.fillStyle = col; g.beginPath(); arc(R * (.84 + off), R * w, a0, a1, .10, .82); g.fill() }
  g.fillStyle = `rgb(${c})`; g.beginPath(); for (let i = 0; i < 4; i++) arc(R * (.755 + [0, .05, .125, .175][i]), R * (.012 + .016 * h(i + 4)), 2.9 + h(i) * .9, 5.0 + h(i + 9) * .85, .6, .4); g.fill() };
const lines = (x, y, c, a, n = 30) => { for (const [k, col, w] of [[0, `rgba(${c},${a})`, 1], [1, `rgba(255,255,255,${a * .8})`, .32]]) { g.fillStyle = col; g.beginPath(); for (let i = 0; i < n; i += w < 1 ? 2 : 1) { const b = (i + jit(i) * .9) * PI * 2 / n, z = (.014 + .056 * jit(i + 50)) * w, q = 62 + 90 * jit(i + 90); g.moveTo(x + cos(b) * q, y + sin(b) * q); g.lineTo(x + cos(b - z) * W, y + sin(b - z) * W); g.lineTo(x + cos(b + z) * W, y + sin(b + z) * W); g.closePath() } g.fill() } };
function skillBack() { // behind the fighters
  ch2Back(); ch2bBack(); asBack();
  if (imp?.me && !calm) { const q = clamp(imp.t / .36, 0, 1); if (q < 1) { g.fillStyle = `rgba(8,3,26,${.62 * (1 - q)})`; g.fillRect(-9, -9, W + 18, H + 18); lines(imp.x, imp.y, imp.c, .7 * (1 - q) ** 1.5) } }
  const a = max(min(1, B.beam * 4), min(1, B.breath * 4), min(1, B.vortex * 3), min(1, B.freeze * 3) * .8, min(1, B.side * 3) * .7, min(1, B.storm * 3) * .7, min(1, B.slash * 5), saws.length ? .6 : 0); if (a > 0) { g.fillStyle = `rgba(12,5,34,${.5 * a})`; g.fillRect(-9, -9, W + 18, H + 18) }
  if (B.slow > 0) { const k = ease((3.8 - B.slow) * 3) * min(1, B.slow * 3), z = H * 1.05 * k, X = W * .56, Y = H * .47; g.fillStyle = `rgba(30,6,58,${.6 * k})`; g.fillRect(-9, -9, W + 18, H + 18);
    if (has('n_shadow')) { pic('n_shadow', X, Y, z * 1.12, { rot: -T * .12, a: (.5 + .45 * clamp((B.slow - 2.6) * 1.6, 0, 1)) * k }); if (B.slow > 2.6) pic('n_shadow', X, Y, z * .56, { rot: T * .3, a: .4 * clamp((B.slow - 2.6) * 1.6, 0, 1) * k });
      const tk = T * 2.6, st = floor(tk) + ease((tk % 1) * 3.4); for (const [a, l, w] of [[-st * PI / 6, .47, 8], [-st * PI / 72 + 2, .32, 10]]) { g.save(); g.translate(X, Y); g.rotate(a); g.globalAlpha = k; for (const [e, c] of [[3, INK], [0, '#ff2f5e'], [-3.4, '#ffd9e4']]) { g.fillStyle = c; g.beginPath(); g.moveTo(-z * .07, 0); g.lineTo(z * .06, -w - e); g.lineTo(z * l + e * 2, 0); g.lineTo(z * .06, w + e); g.closePath(); g.fill() } g.restore() } disc(X, Y, 9 * k, INK); disc(X, Y, 5.5 * k, '#ffd9e4');
      const K = SKINS[skin]; for (let i = 2; i > 0; i--) { const u = i * 19 + 5 * sin(T * 7 - i); g.globalCompositeOperation = 'lighter'; spr('sk_' + K.id, pose(), PX - u, P.y + 1 - lift() - 2 * sin(T * 9 + i), { k: SK, a: (.5 - i * .11) * k, w: i % 2 ? '#8a2cff' : '#ff2f7a' }); g.globalCompositeOperation = 'source-over' } }
    else pic('clock', W * .55, H * .48, z, { rot: -T * .25, a: .62 * k }); for (let i = 0; i < 9; i++) { const q = (T * .22 + i * .111) % 1; moth(PX + q * W * .95 + sin(i * 4) * 20, H * (.86 - q * .7) + sin(T * 2 + i * 2) * 22, 6 + i % 3 * 2, i % 2 ? 'rgba(255,90,170,.9)' : 'rgba(170,80,255,.9)', T + i) } }
  if (B.vortex > 0) { const x = VX(), y = VY(), k = ease((1.8 - B.vortex) * 3) * (B.vortex < .25 ? 1 - .6 * (1 - B.vortex / .25) : 1), n = min(20, P.eat || 0), z = H * (.86 + n * .014) * k; glow(GR, x, y, (150 + n * 5) * k, .85);
    g.save(); g.translate(x, y); g.scale(1, .82); for (let i = 0; i < 9; i++) { const q = 1 - (T * .8 + i / 9) % 1, a = i * 2.4 - T * 3 + q * 2, R = 30 + q * 170; crescent(0, 0, R * k, a, a + 1.3 - q * .5, 3 + 9 * q, i % 3 ? '30,200,130' : '190,120,255', .75 * min(1, (1 - q) * 5)) } g.restore();
    if (reel('vortex', 0, x, y, z * 1.12, { rot: -T * 4.4 })) { reel('vortex', 0, x, y, z * .7, { rot: -T * 8, a: .5, add: 1 }); g.save(); g.globalCompositeOperation = 'lighter'; for (let i = 0; i < 34; i++) { const q = (T * (.7 + .5 * hs(i)) + hs(i, 3)) % 1, R = (1 - q) * z * .62 + r0(P.eat), a = hs(i, 6) * 6.3 - q * 5.5 - T; g.strokeStyle = i % 4 ? '#9dffd2' : '#e3c4ff'; g.globalAlpha = q * .9; g.lineWidth = 1.6; g.beginPath(); g.arc(x, y, R, a, a + .22 + .2 * q); g.stroke() } g.restore() } else { pic('vortex', x, y, z, { rot: -T * 5, a: .92 }); pic('vortex', x, y, z * .62, { rot: -T * 9, a: .8, add: 1 }) } const r = (17 + n * .7) * k; disc(x, y, r + 5, `rgba(190,255,226,.9)`); disc(x, y, r + 2.5, '#12a86c'); disc(x, y, r, '#03100b'); g.save(); g.translate(x, y); g.rotate(-.35); g.globalCompositeOperation = 'lighter'; for (const [w, c] of [[9, 'rgba(60,255,170,.35)'], [4, 'rgba(170,255,220,.8)'], [1.6, '#fff']]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.ellipse(0, 0, r * 2.3, r * .42, 0, -.12, PI + .12); g.stroke() } g.restore(); for (let i = 0; i < 3; i++) { const b = jit(i + 5) * 6.3; bolt(x, y, x + cos(b) * 110 * k, y + sin(b) * 90 * k, 34, i ? '#b8ffe0' : '#d9b8ff', 1.6) } if (P.eat) { g.textAlign = 'center'; g.textBaseline = 'middle'; ink(P.eat, x, y + 1, 15 + min(9, n * .5), '#fff') } }
  if (B.freeze > 0) { const k = ease((2.8 - B.freeze) * 2.4), x = boss && phase === 'boss' ? boss.x + 6 : W * .7, q = clamp(1 - B.freeze / .35, 0, 1); sigil(x, H - 16, 130 * k, GR, .9, .26); sigil(x, H * .5, 96 * k, '150,255,215', .5, 1, -.8); reel('au_gr', T * 13, x, H + 8, 210 * k, { h: H * .95 * k, ay: 1, a: .62 }); reel('au_gr', T * 13 + 3, x, H + 8, 150 * k, { h: H * .7 * k, ay: 1, a: .3, add: 1, fx: 1 }); for (let i = 0; i < 8; i++) { const u = (T * .4 + hs(i)) % 1; petal(x + (hs(i, 2) - .5) * 190, H * (1 - u * .9), 7 * (1 - u), -PI / 2 + sin(u * 9 + i) * .4, i % 2 ? 'rgba(80,240,170,.8)' : 'rgba(190,130,255,.7)') } if (!reel('claw', q > 0 ? 4 + min(3, q * 4) : 4 * (T * 1.5 % 1), x, H + 26 + (1 - k) * 230 - 14 * q, H * 1.02, { h: H * 1.14, ay: 1, a: .96, rot: sin(T * 1.6) * .03 * (1 - q) + (jit(1) - .5) * .05 * q })) pic('hand', x, H + 30 + (1 - k) * 230 - 14 * q, H * 1.05, { ay: 1, ax: .5, a: .88, rot: sin(T * 1.6) * .03 * (1 - q) + (jit(1) - .5) * .05 * q, sx: 1 - .06 * sin(T * 3) * (1 - q) - .34 * q, sy: 1 + .05 * q }) }
  if (B.side > 0) { const q = 1.9 - B.side, k = ease(q * 2.6) * min(1, B.side * 3), w = min(W * .74, 330), x = -w * .5 + (w * .62 + 26) * k, y = H * .5 + sin(T * 2) * 4; glow(RED, x, y, w * .55, .35 * k); pic('ship', x, y, w, { a: .92 * k, rot: sin(T * 1.8) * .03 }); for (let i = 0; i < 5; i++) { const px = x + w * (-.23 + i * .135), py = y + w * .165, sh = (T * 2.6 + i * .37) % 1; if (reel('boom', sh * 13, px + 14 * sh, py, 62, { once: 1 })) { if (sh < .2) glow(OR, px, py, 40, 1); continue } if (jit(i + 3) > .4) continue; glow(OR, px, py, 34, 1); g.save(); g.translate(px, py); g.rotate(jit(i) * 3); g.fillStyle = '#ffd34d'; starP(17, 6, .45); g.fill(); g.fillStyle = '#fff'; starP(9, 6, .45); g.fill(); g.restore() } }
  if (B.slow > 0) reel('au_vi', T * 12, PX, P.y + 5, 74, { h: 100, ay: 1, a: .75 * min(1, B.slow * 3) });
  if (B.storm > 0) { const k = ease((2.6 - B.storm) * 4) * min(1, B.storm * 4); if (has('n_twister')) { const w = 184 * k; g.save(); g.beginPath(); g.ellipse(PX + 2, P.y + 2, 62 * k, 11 * k, 0, 0, 7); g.fillStyle = 'rgba(255,60,160,.45)'; g.fill(); g.restore(); pic('n_twister', PX + 2, P.y - 34, w, { rot: T * 7, a: .8 * k }) } else sigil(PX + 4, P.y - 32, 66 * k, '90,230,255', .5, 1, -1.5); twister(PX + 2, P.y + 4, 96 * k, k, 0) }
  if (B.can > 5.9 && has('n_ice')) { const q = 7 - B.can, k = ease(q * 4.5), a = 1 - clamp((q - .55) / .5, 0, 1); glow('110,225,255', PX, P.y - 34, 150 * k, .9 * a); pic('n_ice', PX, P.y + 6, 235, { ay: .72, a, sy: (.25 + .85 * k) * (1 + .03 * jit(4)), sx: .7 + .3 * k }); pic('n_ice', PX, P.y + 6, 160, { ay: .72, a: a * .55, fx: 1, sy: .2 + .9 * k }) }
  if (B.scales > 0) { const t = 5 - B.scales, k = pop(t * 3.4), out = clamp(B.scales * 2.6, 0, 1), y = P.y - 32 - lift(), z = 142 * k * (1 + .02 * sin(T * 5)) * (1 + (1 - out) * .45); glow('255,60,120', PX, y, 84, .3 * out); pic('n_ward', PX, y - 3, z, { a: out * (B.scales < 1.1 && floor(T * 12) % 2 ? .45 : 1), ay: 338 / 640, rot: (1 - min(1, t * 3)) * -.5 }) }
  if (B.saw > 0) { const a = min(1, B.saw * 2, (6 - B.saw) * 5); for (let i = 0; i < 7; i++) { const q = (T * (2.2 + hs(i)) + hs(i, 3)) % 1, y = P.y - 6 - 50 * hs(i, 7); g.fillStyle = i % 2 ? `rgba(255,120,50,${.6 * a * (1 - q)})` : `rgba(255,230,180,${.7 * a * (1 - q)})`; g.fillRect(PX - 14 - 92 * q, y, 34 * (1 - q * .5), 1.3 + hs(i, 5)) } }
  if (B.fury > 0) aura(PX, P.y, 82, ['rgba(255,90,30,.5)', 'rgba(255,190,60,.55)', 'rgba(255,250,210,.5)']); else if (B.can > 0) aura(PX, P.y, 76, ['rgba(40,150,255,.42)', 'rgba(110,235,255,.5)', 'rgba(255,255,255,.45)']); else if (B.saw > 0) glow('255,80,40', PX, P.y - 30, 62 + 5 * sin(T * 20), .75); else if (0) aura(PX, P.y, 84, ['rgba(220,30,30,.5)', 'rgba(255,130,30,.55)', 'rgba(255,240,170,.5)']); else if (0) aura(PX, P.y, 74, ['rgba(255,60,140,.35)', 'rgba(255,170,210,.4)']);
}
// neon ribbons whirl round her: the far half is drawn behind her, the near half in front
function twister(x, y, h, k, near) {
  g.save(); g.lineCap = 'round'; g.globalCompositeOperation = 'lighter'; for (let r = 0, m = has('n_twister') ? 3 : 6; r < m; r++) { const c = r % 2 ? '80,225,255' : '255,70,160', ph = r * 1.05 + T * (7 + r % 3), n = 30; let last = null; for (let i = 0; i <= n; i++) { const t = i / n, a = ph + t * 7.4, R = (16 + 34 * t + 5 * sin(T * 6 + r)) * k, p = [x + cos(a) * R, y - h * t * .98 + sin(a) * R * .26 + r * 2, sin(a)]; if (last && (p[2] > 0) === !!near) for (const [w, col, al] of [[7, `rgb(${c})`, .32], [2.6, `rgb(${c})`, .9], [1, '#fff', .9]]) { g.globalAlpha = al * sin(t * PI) * (near ? 1 : .55); g.strokeStyle = col; g.lineWidth = w * (.5 + .6 * abs(p[2])); g.beginPath(); g.moveTo(last[0], last[1]); g.lineTo(p[0], p[1]); g.stroke() } last = p } } g.restore();
}
function skillFront() {
  asFront();
  if (B.storm > 0) { const k = ease((2.6 - B.storm) * 4) * min(1, B.storm * 4); twister(PX + 2, P.y + 4, 96 * k, k, 1) }
  if (B.breath > 0 && roar()) { const u = 1.7 - B.breath, k = ease(u * 5), end = min(1, B.breath * 5), [x, y] = jaw(), w = W * .76 * k, h = W * .52 * k * (.35 + .65 * end);
    glow(OR, x + w * .45, y, w * .42, .45 * end); g.save(); g.globalAlpha = end; reel('fire', T * 18, x - 2, y, w, { ax: 0, h, rot: .02 * sin(T * 9) }); g.restore();
    g.save(); g.globalCompositeOperation = 'lighter'; for (let i = 0; i < 16; i++) { const q = (T * (1.1 + hs(i)) + hs(i, 5)) % 1, X = x + 30 + q * W * .74, z = (1 - q) * (1 + 1.8 * hs(i, 2)); g.fillStyle = i % 3 ? '#ffb347' : '#fff3c0'; g.globalAlpha = (1 - q) * k * end; g.beginPath(); g.ellipse(X, y + (hs(i, 7) - .5) * W * .50 * q - 26 * q * q, z * 2.4, z * .8, (hs(i, 7) - .5) * .9, 0, 7); g.fill() } g.restore();
    glow('255,220,120', x + 3, y, 11 + 3 * jit(2), .9 * end); } // the upper jaw and the fangs, over the root of the fire
  else if (B.breath > 0) { const k = ease((1.7 - B.breath) * 6) * min(1, B.breath * 5), x = tipX(), y = tipY(), w = W * .72 * k; glow(OR, x + w * .4, y, w * .5, .8); if (reel('fire', T * 17, x - 7, y + 2, W * .76 * k, { ax: 0, h: W * .50 * k, a: 1 })) { reel('fire', T * 17 + 5, x - 4, y + 2, W * .52 * k, { ax: 0, h: W * .25 * k, fy: 1, a: .6, add: 1 }); g.save(); g.globalCompositeOperation = 'lighter'; for (let i = 0; i < 26; i++) { const q = (T * (1.1 + hs(i)) + hs(i, 5)) % 1, X = x + q * W * .8, z = (1 - q) * (1 + 2.2 * hs(i, 2)); g.fillStyle = i % 3 ? '#ffb347' : '#fff3c0'; g.globalAlpha = (1 - q) * k; g.beginPath(); g.ellipse(X, y + (hs(i, 7) - .5) * W * .46 * q - 26 * q * q, z * 2.4, z * .8, (hs(i, 7) - .5) * .9, 0, 7); g.fill() } g.restore() } else pic('fire', x - 6, y + 3, w * (1 + jit(1) * .08), { ax: .05, fy: tw % 2, sy: 1.22 + jit(2) * .18, a: 1 }); if (!has2('fire')) pic('fire', x - 4, y + 3, w * (.72 + jit(3) * .1), { ax: .05, fy: !(tw % 2), sy: .95, a: .85, add: 1 }); glow('255,240,190', x, y, 34, 1) }
  if (B.saw > 0) { const t = 6 - B.saw, k = pop(t * 3.2), a = min(1, B.saw * 3), s = sin(T * 6.4), x = PX + 2, y = P.y - 19 - lift(), R = -.10 + .15 * s, w = 132 * k; glow('255,110,40', x + 58 * k, y - 4, 66 * k, .5 * a);
    for (const [d, o] of [[.055, .16], [.028, .3], [0, 1]]) { const p = -.10 + .15 * sin((T - d) * 6.4); g.save(); g.globalAlpha = a; reel('gsaw', T * 26, x + rnd(-.6, .6), y + rnd(-.6, .6), w, { ax: .06, ay: 158 / 300, rot: p, a: o }); g.restore() }
    const X = x + cos(R) * w * .88, Y = y + sin(R) * w * .88; g.save(); g.globalCompositeOperation = 'lighter'; for (let i = 0; i < 9; i++) { const q = (T * 4 + hs(i)) % 1, v = -2.6 + 1.5 * hs(i, 4), L = 46 * q * (.6 + hs(i, 6)); g.strokeStyle = i % 3 ? '#ffb03a' : '#fff'; g.globalAlpha = a * (1 - q); g.lineWidth = 1.8 * (1 - q); g.beginPath(); g.moveTo(X + cos(v) * L, Y + sin(v) * L + 26 * q * q); g.lineTo(X + cos(v) * (L + 9), Y + sin(v) * (L + 9) + 26 * q * q); g.stroke() } g.restore() }
  if (B.slash > 0) { const q = 1 - B.slash / .45, x = PX + 30 + W * .8 * ease(q), y = lanes[1] - 34; if (reel('slash2', q * 8, x - 40, y, H * .92, { once: 1, h: H * 1.18 })) { reel('slash2', q * 8 - 1, x - 78, y, H * .8, { once: 1, h: H * 1.05, a: .45, add: 1 }); for (let i = 0; i < 14; i++) { const u = hs(i, 2), X = x - 30 - 150 * u * q - 40 * hs(i, 8), Y = y + (hs(i, 5) - .5) * H * .9 + 60 * q * q; g.save(); g.translate(X, Y); g.rotate(q * 9 + i); g.scale(1, .3 + .7 * abs(sin(q * 14 + i))); disc(0, 0, 4.4, INK); disc(0, 0, 3.4, '#ffcf3d'); disc(-.6, -.6, 1.7, '#fff6c4'); g.restore() } } else for (let i = 3; i >= 0; i--) pic('slash', x - i * 26, y, H * .62, { sy: 1.05, a: (1 - q) * (i ? .22 : 1.4) > 1 ? 1 : (1 - q) * (i ? .22 : 1.4), add: i > 0 }); const a = q < .5 ? 1 : (1 - q) * 2; if (has('n_blade')) { const w = W * 1.02; g.save(); g.beginPath(); g.rect(0, 0, x + 30, H); g.clip(); pic('n_blade', W * .54, H * .5, w * (1 + .1 * q), { a }); g.restore() } g.save(); g.translate(W * .55, y); g.rotate(-.16); for (const [w, c] of [[9, INK], [4.5, '#fff']]) { g.fillStyle = c; g.globalAlpha = a; g.beginPath(); g.moveTo(-W * .7 * ease(q * 3), 0); g.lineTo(0, -w * (1 - q)); g.lineTo(W * .7 * ease(q * 3), 0); g.lineTo(0, w * (1 - q)); g.fill() } g.restore() }
  if (B.can > 6.35 && !has('n_ice')) reel('frost', (7 - B.can) * 19, PX, P.y - 34, 176, { once: 1, a: .95 });
  if (B.can > 6) { const q = 7 - B.can, x = PX + 5, y = P.y - 86 - sin(min(1, q * 1.6) * PI) * 12; glow('110,235,255', x, y, 40, 1 - q); g.save(); g.translate(x, y); g.rotate(-.3 + q * 2.2); g.globalAlpha = min(1, (1 - q) * 5); g.strokeStyle = INK; g.lineWidth = 2; g.fillStyle = '#16141f'; g.beginPath(); g.roundRect(-6, -11, 12, 22, 3); g.stroke(); g.fill(); g.fillStyle = '#ff2f6a'; g.fillRect(-6, -3, 12, 7); g.fillStyle = '#dfe6f5'; g.fillRect(-5, -11, 10, 2.4); g.restore(); if (Math.random() < .7) parts.push({ x, y, vx: rnd(-90, 90), vy: -rnd(40, 150), t: 0, d: .6, c: pick(['150,240,255', '255,255,255']), z: rnd(2, 4) }) }
  for (const [k, c] of [['beam', PK], ['breath', '255,220,160'], ['vortex', '170,255,215'], ['freeze', '170,255,215'], ['side', '255,220,190'], ['storm', '255,170,220'], ['slash', '255,240,200']]) if (B[k] > 0) { focus(W * .5, H * .5, c, .5 * min(1, B[k] * 4)); break }
  if (imp) { const t = imp.t; if (!calm && t < .09) { g.fillStyle = t < .045 ? INK : '#fff'; g.fillRect(-9, -9, W + 18, H + 18); g.fillStyle = t < .045 ? '#fff' : INK; for (let i = 0; i < 40; i++) { const b = (i + jit(i)) * PI / 20, w = .02 + .04 * jit(i + 9), q = 34 + 40 * jit(i + 33); g.beginPath(); g.moveTo(imp.x + cos(b) * q, imp.y + sin(b) * q); g.lineTo(imp.x + cos(b - w) * 900, imp.y + sin(b - w) * 900); g.lineTo(imp.x + cos(b + w) * 900, imp.y + sin(b + w) * 900); g.fill() } g.globalCompositeOperation = 'difference'; g.globalCompositeOperation = 'source-over'; spr('sk_' + SKINS[skin].id, 18, PX, P.y + 1 - lift(), { k: SKINS[skin].mv === 'barrel' ? .76 : SK, w: t < .045 ? `rgb(${imp.c})` : INK }); if (imp.e) spr('b_' + imp.e.k, 9, imp.e.x, imp.e.y + 2, { k: BK, w: t < .045 ? `rgb(${imp.c})` : INK }) }
    else if (imp.me || !calm) { const q = ease((t - .09) / .3), a = 1 - clamp((t - .2) / .3, 0, 1); g.save(); g.translate(imp.x, imp.y); g.rotate((imp.r || 2) + q * 1.4); g.globalAlpha = a; enso(imp.c, 125 * q * (1 + .25 * t)); g.restore() }
    else { const q = ease((t - .09) / .4); g.lineWidth = 14 * (1 - q); g.strokeStyle = `rgba(${imp.c},${1 - q})`; g.beginPath(); g.ellipse(imp.x, imp.y, 150 * q, 120 * q, 0, 0, 7); g.stroke(); g.lineWidth = 5 * (1 - q); g.strokeStyle = `rgba(255,255,255,${1 - q})`; g.beginPath(); g.ellipse(imp.x, imp.y, 162 * q, 130 * q, 0, 0, 7); g.stroke() } }
}
function bigBeam() {
  const x = tipX() + 6, y = P.y - 29, k = min(1, (1.5 - B.beam) * 9, B.beam * 6); sigil(x + 10, y, 40 * k, PK, 1, 1, 3); animeBeam(x, y, W + 20, 40, '232,24,74', k); glow(PK, x, y, 90, 1); if (reel('core', T * 18, x + 15, y, 92 * k, { rot: T * .8 })) reel('core', T * 18 + 3, x + 15, y, 64 * k, { rot: -T * 1.7, a: .55, add: 1 }); else pic('flare', x + 6, y, (104 + jit(4) * 22) * k, { rot: T * 3, a: 1 }); for (let i = 0; i < 16; i++) { const q = (T * (1.5 + hs(i)) + hs(i, 4)) % 1; petal(x + q * W, y + sin(q * 14 + i * 2) * (26 + 16 * hs(i, 2)) * k, 3.4 + 3 * hs(i, 3), T * 9 + i, i % 3 ? '#ff5f96' : '#ffe1ec') }
}
// manga panel: slanted frame, screen tone, speed lines, the face from the character sheet and the skill name
// ---------- Shall's own cut-in: her eyes, then the panel bursts open and she jumps out of it ----------
// her pictures come from the character screen. e: middle of her eyes, d: distance between them, r: how far her head is tilted; q and s: what the first and second skill show (middle x, y and how many picture pixels fit the frame)
const CI = {
  academy: { e: [728, 308], d: 108, r: .55, q: [690, 360, 640], s: [640, 420, 860] }, dragon: { e: [653, 126], d: 74, r: .12, q: [640, 210, 560], s: [594, 330, 980] },
  neon: { e: [520, 156], d: 80, r: -.12, q: [470, 260, 620], s: [560, 240, 500] }, pirate: { e: [628, 304], d: 92, r: -.41, q: [600, 330, 600], s: [470, 350, 860] },
  sorc: { e: [640, 238], d: 103, r: .4, q: [640, 330, 640], s: [690, 420, 800] }, saw: { e: [527, 248], d: 116, r: -.5, q: [560, 330, 680], s: [560, 800, 1400] },
};
const CIC = { academy: ['255,40,84', '176,80,255'], dragon: ['255,120,40', '255,90,170'], neon: ['255,60,150', '60,215,255'], pirate: ['240,60,50', '255,196,60'], sorc: ['40,230,150', '120,235,205'], saw: ['255,120,40', '255,50,50'] };
const sunray = (x, y, r0, r1, n, c, sp = 0) => { g.fillStyle = c; for (let i = 0; i < n; i++) { const a = i * PI * 2 / n + sp, w = PI / n * (.35 + .4 * hs(i)); g.beginPath(); g.moveTo(x + cos(a) * r0, y + sin(a) * r0); g.lineTo(x + cos(a - w) * r1, y + sin(a - w) * r1); g.lineTo(x + cos(a + w) * r1, y + sin(a + w) * r1); g.fill() } };
const blaze = (w, h, u, cols) => cols.forEach((col, l) => { const n = 9 - l, st = w / n; g.fillStyle = col; for (let i = -1; i <= n; i++) { const X = -w / 2 + (i + .5 + l * .37) * st, H1 = h * (1.12 - l * .3) * (.7 + .5 * hs(i + 3, l)) * u * (.9 + .16 * sin(T * 9 + i * 2 + l)), b = h * .56, sw = sin(T * 6 + i * 1.9 + l) * st * .3, a = st * .85; g.beginPath(); g.moveTo(X - a, b + 9); g.bezierCurveTo(X - a * 1.1, b - H1 * .4, X - a * .1 + sw, b - H1 * .45, X + sw * 1.4, b - H1); g.bezierCurveTo(X + a * .35 + sw, b - H1 * .6, X + a * .25, b - H1 * .5, X + a * .6, b - H1 * .62); g.bezierCurveTo(X + a * .7, b - H1 * .3, X + a * 1.1, b - H1 * .25, X + a, b + 9); g.fill() } }); // big flat flames
const wind = (w, h, c, n, v) => { for (let i = 0; i < n; i++) { const q = (hs(i, 3) + v * T * (.7 + hs(i))) % 1, l = 40 + 90 * hs(i, 5); g.fillStyle = i % 3 ? c : 'rgba(255,255,255,.75)'; g.fillRect(w * .62 - q * w * 1.35, (hs(i, 7) - .5) * h, l, .8 + 1.8 * hs(i, 9)) } };
const blade = (x, y, r, a) => { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = '#d9def0'; g.strokeStyle = INK; g.lineWidth = 3; g.beginPath(); for (let i = 0; i < 16; i++) { const b = i * PI / 8; g.lineTo(cos(b) * r, sin(b) * r); g.lineTo(cos(b + .15) * r * .78, sin(b + .15) * r * .78) } g.closePath(); g.stroke(); g.fill(); disc(0, 0, r * .56, '#98a2c2'); g.fillStyle = '#d8123c'; g.beginPath(); g.moveTo(-r * .3, -r * .22); g.lineTo(r * .3, -r * .22); g.lineTo(0, r * .3); g.fill(); g.restore() };
const waves = (w, y, c, k, v) => { g.fillStyle = c; g.beginPath(); g.moveTo(-w, 400); for (let i = 0; i <= 24; i++) { const X = -w + i * w / 12; g.quadraticCurveTo(X - w / 24, y - k * (1 + .5 * sin(i * 1.7 + T * v)), X, y + sin(i + T * v) * k * .4) } g.lineTo(w, 400); g.fill() };
// what moves behind her (f = 0) and in front of her (f = 1). x: her place, h: height of the panel
const CIS = {
  academy(i, f, x, w, h, u) { if (!i) { if (!f) { sunray(x, 0, 20, w, 26, 'rgba(255,60,96,.55)', T * .25); sigil(x, -4, h * .62 * u, '255,70,110', 1, 1, 1.6); sigil(x, -4, h * .86 * u, '255,150,170', .6, 1, -1); for (let k = 0; k < 4; k++) bolt(x, 0, x + cos(k * 1.7 + 1) * w * .6, sin(k * 1.7 + 1) * h, 34, k % 2 ? '#ffb3c4' : '#fff', 2) } else { const q = (T * 2) % 1; pic('flare', -w * .2 + q * w * .7, h * .34, w * .5, { a: .9 * (1 - q), sy: .5 }); for (let k = 0; k < 10; k++) { const b = (T * 1.4 + hs(k)) % 1; petal((hs(k, 2) - .5) * w, h * (.55 - b * 1.1), 5 * (1 - b), -PI / 2 + sin(b * 8 + k), k % 2 ? '#ff5c84' : '#fff') } } }
    else if (!f) { sunray(x, 0, 20, w, 18, 'rgba(120,50,220,.5)', -T * .2); pic('clock', x + 20, 0, h * 1.5, { rot: -T * .7, a: .85 }) } else for (let k = 0; k < 9; k++) { const q = (T * .5 + hs(k)) % 1; moth(-w * .5 + q * w, h * .4 - h * .7 * hs(k, 2) + sin(T * 3 + k) * 10, 6 + 5 * hs(k, 4), k % 2 ? 'rgba(255,90,170,.95)' : 'rgba(180,95,255,.95)', T + k) } },
  dragon(i, f, x, w, h, u) { if (!i) { if (!f) { blaze(w, h, u, ['#c4261a', '#ff7a1e', '#ffd860']) } else { pic('fire', x + 54, h * .3, w * .5 * u, { ax: .05, sy: 1.1 + .2 * jit(2), fy: tw % 2, a: .85 }); for (let k = 0; k < 14; k++) { const q = (T * 1.2 + hs(k)) % 1; disc((hs(k, 2) - .5) * w, h * (.55 - q * 1.2), 2.6 * (1 - q), k % 2 ? '#ffd76a' : '#ff8a3a') } } }
    else if (!f) { sunray(x, 0, 30, w, 20, 'rgba(255,120,190,.4)', T * .2); pic('scales', x, 0, h * 1.5 * u, { rot: T * .5, a: .95 }) } else for (let k = 0; k < 16; k++) { const q = (T * .55 + hs(k)) % 1; petal(w * .6 - q * w * 1.2, (hs(k, 2) - .6) * h + q * 40, 4 + 5 * hs(k, 3), T * 5 + k, k % 3 ? '#ff9ccb' : '#fff') } },
  neon(i, f, x, w, h, u) { if (!i) { if (!f) { for (let k = 0; k < 22; k++) { const X = -w * .6 + k * w / 18, H1 = h * (.35 + .6 * hs(k)); g.fillStyle = '#1a0f3c'; g.fillRect(X, h * .55 - H1, w / 20, H1 + 60); for (let j = 0; j < 7; j++) if (hs(k * 9 + j, 2) > .45) { g.fillStyle = ['#ff4fa0', '#5ae6ff', '#ffd76a'][(k + j) % 3]; g.fillRect(X + 3 + j % 2 * 8, h * .55 - H1 + 6 + j * 12, 5, 4) } } sigil(x, 0, h * .58 * u, '90,230,255', .9, 1, 2.2) } else for (let k = 0; k < 12; k++) { const q = (T * 2.2 + hs(k)) % 1, X = -w * .55 + q * w * 1.25, Y = (hs(k, 2) - .5) * h * .95; g.save(); g.translate(X, Y); g.scale(-1, 1); comet(70, 6, k % 2 ? '90,230,255' : '255,60,150', .95); g.restore() } }
    else if (!f) { sunray(x, 0, 20, w, 24, 'rgba(120,235,255,.45)', T * .15); for (let k = 0; k < 6; k++) flake(-w * .5 + k * w * .2, (hs(k, 2) - .5) * h, 16 + 12 * hs(k), T * .6 + k, 2, 'rgba(235,252,255,.75)') } else for (let k = 0; k < 20; k++) { const q = (T * .9 + hs(k)) % 1, r = 2.5 + 5 * hs(k, 4), X = (hs(k, 2) - .5) * w, Y = h * (.6 - q * 1.25); g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = 1.5; g.beginPath(); g.arc(X, Y, r, 0, 7); g.stroke(); disc(X - r * .3, Y - r * .3, r * .28, '#fff') } },
  pirate(i, f, x, w, h, u) { if (!i) { if (!f) { sunray(x, h * .2, 20, w, 22, 'rgba(255,190,90,.4)', T * .12); pic('ship', w * .17, -h * .06 + sin(T * 2) * 4, w * .5, { a: .95, rot: sin(T * 1.6) * .03 }); for (let k = 0; k < 4; k++) if (jit(k + 3) < .5) { g.save(); g.translate(w * (.05 + k * .08), h * .13); g.rotate(jit(k) * 3); g.fillStyle = '#ffd34d'; starP(20, 6, .45); g.fill(); g.fillStyle = '#fff'; starP(10, 6, .45); g.fill(); g.restore() } waves(w * .7, h * .32, '#1d3f8c', 13, 3) } else { waves(w * .7, h * .42, '#3f7fd8', 11, -4); waves(w * .7, h * .5, '#dff1ff', 7, 5) } }
    else if (!f) { sunray(x, 0, 20, w, 26, 'rgba(255,214,90,.6)', T * .2); for (let k = 0; k < 3; k++) crescent(x + 20, 0, h * (.45 + .2 * k), -1.5 + k * .3 + T, .9 + k * .3 + T, 13, '255,235,170', .9) } else for (let k = 0; k < 15; k++) { const q = (T * .9 + hs(k)) % 1, X = (hs(k, 2) - .5) * w, Y = -h * .6 + q * h * 1.3, z = 5 + 3 * hs(k, 3), s = abs(cos(T * 7 + k)); g.fillStyle = '#ffd34d'; g.strokeStyle = INK; g.lineWidth = 1.8; g.beginPath(); g.ellipse(X, Y, z * s + 1, z, 0, 0, 7); g.stroke(); g.fill(); g.fillStyle = '#fff6c8'; g.beginPath(); g.ellipse(X - z * s * .2, Y - 1, z * s * .4, z * .5, 0, 0, 7); g.fill() } },
  sorc(i, f, x, w, h, u) { if (!i) { if (!f) { pic('vortex', x, 0, h * 2.1 * u, { rot: -T * 3 }); pic('vortex', x, 0, h * 1.3 * u, { rot: -T * 5, add: 1, a: .7 }) } else for (let k = 0; k < 12; k++) { const q = 1 - (T * .9 + hs(k)) % 1, a = k * 2.4 - T * 2, R = 40 + q * w * .5; crescent(x + cos(a) * R * .3, sin(a) * R * .2, R, a, a + .5, 5 * q, k % 2 ? '150,255,205' : '40,220,140', .85) } }
    else if (!f) { sigil(x, 0, h * .8 * u, GR, 1, 1, -1); if (!reel('claw', T * 6 % 4, w * .2, h * .72 + 90 * (1 - u), h * 1.3, { h: h * 1.45, ay: 1, rot: .1 + sin(T * 2) * .03 })) pic('hand', w * .2, h * .72 + 90 * (1 - u), h * 1.25, { ay: 1, rot: .1 + sin(T * 2) * .03, a: .95 }) } else for (const k of [-1, 1]) chain(-w * .5, h * .36 * k, w * .5, h * (.36 * k - .12)) },
  saw(i, f, x, w, h, u) { if (!i) { if (!f) { sunray(x, 0, 20, w, 22, 'rgba(255,140,40,.5)', T * .3); for (let k = 0; k < 3; k++) { const X = w * (-.1 + .22 * k) + sin(T * 9 + k) * 3, Y = h * (-.24 + .26 * k); pic('sawfire', X, Y, h * .9, { ax: .65, fy: tw % 2, a: .95 }); blade(X, Y, h * .25 * u, T * 22 + k) } } else for (let k = 0; k < 18; k++) { const q = (T * 2 + hs(k)) % 1, a = -.9 + 1.2 * hs(k, 2); g.strokeStyle = k % 3 ? '#ffb03a' : '#fff'; g.lineWidth = 2 * (1 - q); g.beginPath(); const X = -w * .3 + cos(a) * q * w * .8, Y = h * .4 + sin(a) * q * h; g.moveTo(X, Y); g.lineTo(X - cos(a) * 16, Y - sin(a) * 16); g.stroke() } }
    else if (!f) { { blaze(w, h, u, ['#7c0a20', '#e02a22', '#ffae3a']); sunray(x, 0, 30, w, 18, 'rgba(255,90,60,.25)', T * .3) } } else { for (let k = 0; k < 20; k++) { const q = (T * 2.4 + hs(k)) % 1, a = -1.2 + 1.5 * hs(k, 2), X = x + 60 + cos(a) * q * w * .6, Y = h * .22 + sin(a) * q * h * .9; g.strokeStyle = k % 3 ? '#ffd34d' : '#fff'; g.lineWidth = 2.6 * (1 - q); g.beginPath(); g.moveTo(X, Y); g.lineTo(X - cos(a) * 20, Y - sin(a) * 20); g.stroke() } } },
};
let ciSil = {}; // her shape in one flat colour, for the echoes behind her
const silo = (id, c) => { const k = id + c; if (!ciSil[k]) { const im = IMG['ci_' + id + '.webp'], s = document.createElement('canvas'), z = .4; s.width = im.width * z; s.height = im.height * z; const x = s.getContext('2d'); x.drawImage(im, 0, 0, s.width, s.height); x.globalCompositeOperation = 'source-in'; x.fillStyle = `rgb(${c})`; x.fillRect(0, 0, s.width, s.height); ciSil = { [k]: s } } return ciSil[k] };
function cutMe() {
  const K = SKINS[skin], id = K.id, i = cut.i || 0, D = cut.d || 1.05, v0 = D < .7 ? .2 : 0, v = v0 + cut.t / D * (1.05 - v0), c = CIC[id][i], A = CI[id], im = IMG['ci_' + id + '.webp'], out = clamp((v - .91) / .14, 0, 1), tall = W < 340;
  if (out && sliceFor === cut && slice.width === cv.width) return cutApart(out, W / 2, tall ? H * .4 : H * .53, c);
  g.fillStyle = `rgba(8,4,22,${.74 * min(1, v * 12)})`; g.fillRect(-20, -20, W + 40, H + 40); if (!im) return;
  const full = tall ? min(H * .46, 280) : H * .64, op = v < .2 ? 0 : pop((v - .2) / .13), h = v < .2 ? 78 * ease(v / .06) : 78 + (full - 78) * op, tilt = -.075, cx = W / 2, cy = tall ? H * .4 : H * .53, wide = W * 1.3, hx = tall ? 0 : -W * .2;
  const scene = () => {
    g.save(); g.translate(cx, cy); g.rotate(tilt);
    const bar = (y, z, col, d) => { g.fillStyle = col; const X = -wide / 2 + wide * (1 - ease((v - .02) / .2)) * d; g.fillRect(X, y, wide, z) };
    bar(-h / 2 - 15, 5, `rgb(${c})`, -1); bar(h / 2 + 10, 5, `rgb(${c})`, 1); g.fillStyle = INK; g.fillRect(-wide / 2, -h / 2 - 8, wide, h + 16); g.fillStyle = '#fff'; g.fillRect(-wide / 2, -h / 2 - 4, wide, h + 8);
    g.save(); g.beginPath(); g.rect(-wide / 2, -h / 2, wide, h); g.clip(); const G = g.createLinearGradient(0, -h / 2, 0, h / 2); G.addColorStop(0, '#120a2c'); G.addColorStop(.55, `rgb(${c.split(',').map(n => n * .55 | 0)})`); G.addColorStop(1, `rgb(${c})`); g.fillStyle = G; g.fillRect(-wide / 2, -h / 2, wide, h);
    if (v < .2) { // the eyes
      wind(wide, h, `rgba(${c},.9)`, 26, 2.4); const k = W * (tall ? .4 : .27) / A.d * (1 + v * .5); g.save(); g.translate(sin(v * 9) * 8 - 6, 0); g.rotate(-tilt - A.r * .8); g.drawImage(im, -A.e[0] * k, -A.e[1] * k, im.width * k, im.height * k); g.restore();
      g.fillStyle = `rgba(${c},.18)`; g.fillRect(-wide / 2, -h / 2, wide, h); wind(wide, h, 'rgba(255,255,255,.55)', 7, 3.4); const q = clamp((v - .07) / .11, 0, 1); if (q > 0 && q < 1) { g.save(); g.translate(W * .13, -8); g.rotate(q * 1.6); g.fillStyle = '#fff'; starP(30 * sin(q * PI), 4, .12); g.fill(); g.restore() } g.restore();
    } else {
      wind(wide, h, `rgba(${c},.8)`, 16, 1.4); CIS[id](i, 0, hx, wide, h, op); g.restore();
      // she stands in the panel, but her head and hair come out over its top edge
      const F = A[i ? 's' : 'q'], k = (tall ? W * .95 : W * .56) / F[2] * (1 + .32 * (1 - ease((v - .2) / .16)) + (v - .3) * .05), X = hx - (F[0] + 8) * k - (v - .3) * 14, Y = -(F[1] + 8) * k + h * .04, S1 = silo(id, c);
      g.save(); g.beginPath(); g.rect(-wide / 2, -H, wide, H + h / 2); g.clip(); for (const n of [2, 1]) { const o = n * 15 * ease((v - .22) / .2); g.globalAlpha = .6 / n; g.drawImage(S1, X - o, Y - o * .25, im.width * k, im.height * k) } g.globalAlpha = 1; g.drawImage(im, X, Y, im.width * k, im.height * k); g.restore();
      g.save(); g.beginPath(); g.rect(-wide / 2, -h / 2, wide, h); g.clip(); CIS[id](i, 1, hx, wide, h, op); g.restore(); g.fillStyle = '#fff'; g.fillRect(-wide / 2, h / 2, wide, 4); g.fillStyle = INK; g.fillRect(-wide / 2, h / 2 + 4, wide, 4);
    }
    g.restore(); if (v >= .2) cutWords(v, tall, cy, h, c, K);
    if (v >= .2 && v < .3 && !calm) { g.fillStyle = `rgba(255,255,255,${.8 * (1 - (v - .2) / .1) ** 1.6})`; g.fillRect(-20, -20, W + 40, H + 40) }
  };
  scene(); if (out) { slice = copyOf(slice); sliceFor = cut }
}
// at the end one stroke cuts the finished picture in two, and the halves slide apart
function cutApart(out, cx, cy, c) {
  const e = out * out, y0 = cy + W * .14, y1 = cy - W * .14; for (const s of [-1, 1]) { g.save(); g.translate(s * e * W * .5, s * e * H * .75); g.beginPath(); g.moveTo(-W, y0 + (y0 - y1)); g.lineTo(W * 2, y1 - (y0 - y1)); g.lineTo(W * 2, cy + s * H * 2); g.lineTo(-W, cy + s * H * 2); g.closePath(); g.clip(); g.globalAlpha = 1 - e; paste(slice); g.restore() }
  g.save(); g.translate(cx, cy); g.rotate(atan2(y1 - y0, W)); for (const [w, col] of [[12, `rgb(${c})`], [6, '#fff']]) { g.fillStyle = col; g.globalAlpha = 1 - out; g.beginPath(); g.moveTo(-W, 0); g.lineTo(0, -w * (1 - out)); g.lineTo(W, 0); g.lineTo(0, w * (1 - out)); g.fill() } g.restore(); g.globalAlpha = 1;
}
function cutWords(v, tall, cy, h, c, K) {
  const J = [...cut.jp], x = tall ? W / 2 : W * .745, z = min(tall ? 50 : 54, (tall ? W * .86 : W * .47) / J.length), y = tall ? cy + h / 2 + 34 : cy - 26, al = g.globalAlpha; g.textAlign = 'center'; g.textBaseline = 'middle';
  J.forEach((s, n) => { const q = (v - .27 - n * .05) / .09; if (q <= 0) return; const p = min(1, q), k = 1 + 1.5 * (1 - p) ** 2; g.save(); g.translate(x + (n - (J.length - 1) / 2) * z * 1.02, y + (n % 2 ? 4 : -4) - (n - (J.length - 1) / 2) * 4); g.scale(k, k); g.rotate(-.075 + (n % 2 ? .03 : -.03)); g.globalAlpha = al * p; ink(s, 3, 3, z, INK, INK, z * .3); ink(s, 0, 0, z, `rgb(${c})`, INK, z * .26); ink(s, 0, 0, z, '#fff', `rgb(${c})`, z * .1); g.restore() });
  const q = ease((v - .42) / .14); if (q <= 0) return; let f = tall ? 25 : 25; const lim = tall ? W * .84 : W * .44; g.font = font(f); const m = g.measureText(cut.en).width; if (m > lim) f *= lim / m; const w = min(m, lim) + 30, Y = y + z * .5 + 22; g.save(); g.globalAlpha = al * q; g.translate(x + (1 - q) * 60, Y); g.rotate(-.075); g.transform(1, 0, -.18, 1, 0, 0); g.fillStyle = INK; g.fillRect(-w / 2, -f * .74, w * q, f * 1.5); g.fillStyle = `rgb(${c})`; g.fillRect(-w / 2, f * .76, w * q, 3); g.font = font(f); g.fillStyle = '#fff'; g.fillText(cut.en, 0, 1);
  g.font = '900 13px "Zen Maru Gothic",sans-serif'; g.lineWidth = 4; g.strokeStyle = INK; g.strokeText(K.n, 0, f * 1.25 + 8); g.fillStyle = '#fff'; g.fillText(K.n, 0, f * 1.25 + 8); g.restore();
}
// the letters come in small packets, each only when it is needed: ask for my friend's and my own now. Never waits longer than a second
const letters = () => { const h = HELP[AS.id], K = SKINS[skin]; return Promise.race([Promise.all([document.fonts?.load(font(20), (h ? h.jp + h.sk : '') + K.q[1] + K.e[1] + 'ASSIST'), document.fonts?.load('700 14px "Zen Maru Gothic"', (h?.call || '') + (h?.n || '') + K.n)]).catch(() => {}), new Promise(r => setTimeout(r, 1000))]) };
function rehearse() {
  const was = cut, h = HELP[AS.id], K = SKINS[skin]; try { g.setTransform(S, 0, 0, S, 0, 0); for (const c of [h && !h.pet && APIC[AS.id] && { as: h, who: h.who, d: 1.5, en: h.sk, jp: h.jp }, { me: 1, i: 0, en: K.q[0], jp: K.q[1] }, { me: 1, i: 1, en: K.e[0], jp: K.e[1] }]) if (c) { cut = { ...c, t: .3 }; g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.textAlign = 'center'; g.textBaseline = 'middle'; cutIn(); if (c.as) asTag(); pg.drawImage(cv, 0, 0, 1, 1) } still = copyOf(still) } catch {} finally { cut = was; g.setTransform(S, 0, 0, S, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.fillStyle = INK; g.fillRect(-20, -20, W + 40, H + 40) }
}
function cutIn() {
  if (cut.me) return cutMe(); if (cut.wk) return cutWk();
  const t = cut.t, D = cut.d || (cut.me ? .75 : 1.25), me = cut.me, id = me ? 'sh_' + SKINS[skin].id : cut.who, c = me ? SKINS[skin].c : (BOSSES[cut.who] || cut.as).c, im = IMG['face_' + id + '.webp'], q = 1 - (1 - min(1, t / .16)) ** 3, o = max(0, (t - D + .14) / .14), tall = W < 340, h = tall ? 170 : 158, sgn = me || cut.as ? -1 : 1, mid = tall ? H * .42 : H * .47, sl = 26;
  g.fillStyle = `rgba(10,6,24,${.62 * (q - o)})`; g.fillRect(-20, -20, W + 40, H + 40); g.save(); g.translate(W / 2 + sgn * (1 - q) * W * 1.1 - sgn * o * W * 1.2, mid); g.rotate(-.045 * sgn);
  const box = (m) => { g.beginPath(); g.moveTo(-W * .62, -h / 2 - m + sl * .4); g.lineTo(W * .62, -h / 2 - m - sl * .4); g.lineTo(W * .62, h / 2 + m - sl * .4); g.lineTo(-W * .62, h / 2 + m + sl * .4); g.closePath() };
  g.fillStyle = INK; box(9); g.fill(); g.fillStyle = '#fff'; box(5.5); g.fill(); box(0); g.fillStyle = '#fff'; g.fill(); g.save(); g.clip();
  const fx0 = sgn * W * (tall ? .2 : .23), fw = W * (tall ? .62 : .5);
  g.fillStyle = `rgba(${c},.9)`; g.fillRect(-W, -h, W * 2, h * 2); g.fillStyle = 'rgba(255,255,255,.4)'; for (let i = 0; i < 26; i++) for (let j = 0; j < 14; j++) { const r = 3.4 * (1 - j / 14); g.beginPath(); g.arc(-sgn * (i * 11 + (j % 2) * 5.5 - W * .62) - 0, h / 2 - j * 11, r, 0, 7); g.fill() }
  g.fillStyle = 'rgba(23,16,43,.85)'; for (let i = 0; i < 46; i++) { const a = i * PI * 2 / 46 + (i * 7 % 5) * .02 + floor(t * 14) * .7, r0 = 78 + i * 31 % 40; g.beginPath(); g.moveTo(fx0 + cos(a) * r0, sin(a) * r0 * .8); g.lineTo(fx0 + cos(a - .022) * 520, sin(a - .022) * 520); g.lineTo(fx0 + cos(a + .022) * 520, sin(a + .022) * 520); g.fill() }
  if (im) { const k = max(fw / im.width, (h + 24) / im.height) * (1.05 + t * .05), w = im.width * k, hh = im.height * k; g.save(); g.beginPath(); const a = fx0 - fw / 2, b = fx0 + fw / 2; g.moveTo(a + 20, -h); g.lineTo(b + 20, -h); g.lineTo(b - 20, h); g.lineTo(a - 20, h); g.closePath(); g.strokeStyle = INK; g.lineWidth = 12; g.stroke(); g.strokeStyle = '#fff'; g.lineWidth = 6; g.stroke(); g.clip(); g.drawImage(im, fx0 - w / 2 - sgn * t * 8, -hh * .5 + (hh - h) * .12, w, hh); g.fillStyle = `rgba(${c},.14)`; g.fillRect(-W, -h, W * 2, h * 2); if (t < .22) { g.fillStyle = `rgba(255,255,255,${1 - t / .22})`; g.fillRect(-W, -h, W * 2, h * 2) } g.restore() }
  g.restore(); const p = clamp((t - .1) / .14, 0, 1), tx = -sgn * W * (tall ? .22 : .225), z = tall ? 25 : 32; g.globalAlpha = p; g.textAlign = 'center'; g.textBaseline = 'middle'; g.save(); g.translate(tx, 0); g.scale(2 - p, 2 - p);
  const ws = cut.en.split(' '), ln = []; for (const w of ws) { g.font = font(z); if (ln.length && g.measureText(ln[ln.length - 1] + ' ' + w).width < W * (tall ? .5 : .44)) ln[ln.length - 1] += ' ' + w; else ln.push(w) } let fz = z; for (const l of ln) { g.font = font(z); const m = g.measureText(l).width, lim = W * (tall ? .52 : .47); if (m > lim) fz = min(fz, z * lim / m) }
  const y0 = -(ln.length - 1) * fz * .55 + 8; ink(cut.jp, 0, y0 - fz * 1.05, tall ? 15 : 19, '#ffd34d', INK, 5); ln.forEach((l, i) => ink(l, 0, y0 + i * fz * 1.1, fz, '#fff', INK, 9)); g.restore();
  g.font = '700 13px "Zen Maru Gothic",sans-serif'; const nm = me ? SKINS[skin].n : (BOSSES[cut.who] || cut.as).n; g.lineWidth = 4; g.strokeStyle = INK; g.strokeText(nm, tx, y0 + ln.length * fz * 1.1 + 4); g.fillStyle = '#fff'; g.fillText(nm, tx, y0 + ln.length * fz * 1.1 + 4); g.restore(); g.globalAlpha = 1;
}
const ico = (i, k = skin) => `art/i_${SKINS[k].id}_${i ? 'e' : 'q'}.webp`;
let hudKey = '', trail = 1;
function hud() { $('skills').classList.toggle('thin', touch && W > H && !!boss && !boss.dying && boss.lane === 2 && phase === 'boss');
  for (const i of [0, 1]) { const b = $('s' + i), p = ch[i] ? 1 : clamp(1 - cds[i] / CD[i] / (M.refill || 1), 0, 1); { const v = p.toFixed(2); if (b._p !== v) b.style.setProperty('--p', b._p = v) } b.classList.toggle('ready', ch[i] > 0); b.dataset.n = ch[i] }
  { const b = $('s2'), on = !!APIC[AS.id], left = CALLS - AS.n, h = HELP[AS.id]; if (b.hidden === on) b.hidden = !on; if (on) { { const v = left ? (1 - AS.cd / REST).toFixed(2) : '0'; if (b._p !== v) b.style.setProperty('--p', b._p = v) } b.classList.toggle('ready', left > 0 && AS.cd <= 0); b.dataset.n = left; const e = b.querySelector('em'), s = left && AS.cd > 0 ? floor(Math.ceil(AS.cd) / 60) + ':' + String(Math.ceil(AS.cd) % 60).padStart(2, '0') : left ? '' : 'Done'; if (e.textContent !== s) e.textContent = s; if (b.dataset.h !== h.id) { b.dataset.h = h.id; b.dataset.s = h.s; b.querySelector('small').textContent = { yuna: 'Yuna', rael: 'Rael' }[h.id] || h.n.split(' ')[0]; b.classList.toggle('pet', !!h.pet); b.querySelector('i').style.backgroundImage = `url(${asFace(h)})`; b.setAttribute('aria-label', `Assist: ${h.n}, ${h.sk}`) } } }
  if (boss) { const q = max(0, boss.hp / boss.mh), bx = $('boss'); trail = trail > q ? max(q, trail - .006) : q; bx.style.setProperty('--hp', q); bx.style.setProperty('--tr', trail); const mv = boss.mvt != null; bx.style.setProperty('--m2', mv ? '50%' : (M.rage || .5) * 100 + '%'); bx.style.setProperty('--m1', M.ult && !boss.mini ? '25%' : '-9%'); bx.style.setProperty('--m3', mv ? '75%' : '-9%'); bx.classList.toggle('rage', !!boss.raged); $('bhp').textContent = `${Math.ceil(max(0, boss.hp))} / ${boss.mh}` }
  $('prog').firstElementChild.style.width = (phase === 'run' ? min(100, st / len() * 100) : 100) + '%';
  const k = [P.hp, score, P.gun, combo, P.shield, B.fury > 0, skin, boss?.k].join(); if (k === hudKey) return; hudKey = k;
  if (boss) { $('bname').textContent = BOSSES[boss.k].n; $('btitle').textContent = BOSSES[boss.k].t; $('boss').style.setProperty('--bc', `rgb(${BOSSES[boss.k].c})`); $('bface').style.backgroundImage = `url(art/face_${boss.k}.webp)` }
  $('hearts').innerHTML = [1, 2, 3, 4, 5].map(i => `<i class="${i > P.hp ? 'off' : ''}"></i>`).join(''); $('hearts').setAttribute('aria-label', `${P.hp} of 5 hearts`); $('gun').innerHTML = [1, 2, 3, 4, 5].map(i => `<i class="${i <= P.gun ? 'on' : ''}"></i>`).join('');
  $('score').textContent = score.toLocaleString('en'); $('combo').textContent = combo > 2 ? `${combo} hits${combo > 4 ? '  ×' + min(8, 1 + floor(combo / 5)) : ''}` : ''; $('combo').classList.toggle('fev', B.fury > 0);
  for (const i of [0, 1]) { const q = SKINS[skin][i ? 'e' : 'q']; $('s' + i).querySelector('small').textContent = q[0]; $('s' + i).querySelector('i').style.backgroundImage = `url(${ico(i)})`; $('s' + i).setAttribute('aria-label', 'Skill: ' + q[0]) } $('face').style.cssText = skin ? `background-image:url(art/face_sh_${SKINS[skin].id}.webp);background-size:cover;background-position:50% 20%` : `background-image:url(art/faces.webp);background-size:900% 100%;background-position:${(P.ow > 0 ? 4 : P.hp < 2 ? 2 : P.hp < 4 ? 3 : combo > 9 ? 7 : 0) / 8 * 100}% 0`;
}

// ==================== the weekly boss ====================
// A stage of its own (number WK) with one level of difficulty. It is played in one go: act one, the haunted piano, act two, then the conductor in four movements.
const BT = 60 / 147.8; // one beat of his song, in seconds: his skills keep time with it
const VI = '176,92,255', GO = '255,206,96', LILAC = '214,170,255';

// ---------- his orchestra ----------
Object.assign(DEF, { // hp, hit box w,h, score, picture, size
  note: [2, 30, 30, 90, 'm_note', .6], mic: [3, 32, 42, 120, 'm_mic', .6], metro: [7, 34, 48, 240, 'm_metro', .64], vinyl: [6, 44, 44, 220, 'm_vinyl', .56], trump: [8, 46, 44, 320, 'm_trump', .62],
  tape: [9, 44, 40, 280, 'm_tape', .56], viol: [12, 40, 52, 420, 'm_viol', .66], acco: [11, 66, 38, 320, 'm_acco', .62], drum: [22, 54, 56, 640, 'm_drum', .76], amp: [34, 66, 62, 1200, 'm_amp', .86],
});
Object.assign(FLY, { note: 1, mic: 1, trump: 1, tape: 1 });
const gn = (e, v, off = 0, c = GO) => aimed(e.x - 14, e.fly ? e.y : e.y - 28, v, off, { c, g: 'gnote' }), wave = (e, v, r = 6, c = LILAC, y = lanes[e.lane] - 28) => shootAt(e.x - 26, y, v, { c, g: 'wave', r }), on = e => e.x < W - 6 && e.x > PX + 60;
const WMON = {
  note(e, dt) { e.x -= (e.t < 1 ? 165 : 105 + 60 * hard()) * dt * pace; if (e.go && e.t > e.go) { e.go = 0; e.lane = clamp(e.lane + (e.dir || 1), 0, 2) } e.y += (lanes[e.lane] - 29 + sin(e.t * 6 + e.f % 3) * 9 - e.y) * dt * 6; if (e.sing && e.t > e.sing && on(e)) { e.sing = 0; e.sh = .2; gn(e, 130) } },
  mic(e, dt) { e.x -= (e.t < 1.1 ? 150 : e.t < 4.2 ? 24 : 220) * dt * pace; e.y += (lanes[e.lane] - 28 + sin(e.t * 3 + e.f % 1) * 8 - e.y) * dt * 4; e.c -= dt; if (e.c < 0 && e.t > .8 && e.t < 4.2) { e.c = 1.7 - .45 * hard(); e.sh = .3; wave(e, 150, 5); later2(e, .14, () => wave(e, 150, 7)) } },
  metro(e, dt, gnd, still) { const n = floor(e.t / (BT * 1.5)); e.x -= gnd * .9 + still; e.run = false; if (n !== e.n) { e.n = n; e.tick = .16; if (n % 2 && on(e)) { e.sh = .2; shootAt(e.x - 18, e.y - 28, 175, { c: GO, g: 'gnote' }) } } e.tick -= dt; if (e.tick > 0) e.x -= 70 * dt },
  vinyl(e, dt) { e.x -= (330 + 55 * hard()) * dt * pace; e.y = lanes[e.lane] - abs(sin(e.t * 7)) * 4; if (Math.random() < .5) parts.push({ x: e.x + 18, y: e.y - 3, vx: rnd(40, 130), vy: -rnd(10, 70), t: 0, d: .35, c: pick([VI, GO]), z: 2.2 }) },
  trump(e, dt) { e.x -= (e.x > W * .74 || e.t > 4.2 ? 200 : 10) * dt * pace; const n = floor(e.t / 1.25); if (n !== e.n && e.t < 4) { e.n = n; if (n) e.lane = clamp(e.lane + pick([-1, 1]), 0, 2); e.c = .55 } e.y += (lanes[e.lane] - 32 + sin(e.t * 4) * 5 - e.y) * dt * 6; e.c -= dt; if (e.c < 0 && e.t < 4.3) { e.c = 9; e.sh = .4; for (const i of [0, 1, 2]) wave(e, 175 - i * 26, 5 + i * 2, GO) } },
  tape(e, dt, gnd, still) { e.x -= gnd * .9 + still; e.y += (lanes[e.lane] - 32 + sin(e.t * 3) * 5 - e.y) * dt * 6; e.c -= dt; if (e.c < 0 && on(e)) { e.c = 1.7 - .4 * hard(); e.sh = .4; for (const o of [-.42, -.14, .14, .42]) gn(e, 122, o, LILAC) } },
  viol(e, dt, gnd, still) { const go = e.x > W * .8 || e.t > 5.5; e.run = go; e.x -= go ? gnd * 1.15 + still : (gnd + still) * .55; if (!go) { e.c -= dt; if (e.c < 0 && on(e)) { e.c = 1.5 - .3 * hard(); e.sh = .35; show1('bow', { x: e.x - 22, y: e.y - 28 }, .26); shootAt(e.x - 30, e.y - 28, 285, { c: GO, g: 'cres', r: 7 }); Snd.play('jump', .3, 1.8) } } },
  acco(e, dt, gnd, still) { const q = sin(e.t * 5); e.run = false; e.x -= gnd * (.75 + .6 * max(0, q)) + still; e.sq = q; e.c -= dt; if (e.c < 0 && on(e)) { e.c = 1.9 - .4 * hard(); e.sh = .35; for (const o of [-.5, -.25, 0, .25, .5]) gn(e, 112 + 40 * (.5 - abs(o)), o) } },
  drum(e, dt) { const c = e.t % 1.9; e.run = c < .9; e.x -= (c < .9 ? 66 : 14) * dt; e.y = lanes[e.lane] - (c > 1.1 && c < 1.6 ? sin((c - 1.1) / .5 * PI) * 34 : 0); if (c > 1.6 && !e.st) { e.st = 1; if (e.x < W + 10) { kick(5); Snd.play('boom', .4, .6); show1('stomp', { x: e.x, y: lanes[e.lane] }, .4); if (on(e)) for (const i of [0, 1]) wave(e, 215 - i * 40, 8, RED) } } if (c < 1) e.st = 0 },
  amp(e, dt) { e.run = false; e.x -= (e.x > W * .77 ? 72 : 16) * dt; e.c -= dt; if (e.c < 0 && e.x < W) { e.c = 2.4; const l = pick([0, 1, 2, P.lane, P.lane]); line(l, e, .75, () => { kick(4); e.sh = .4; Snd.play('beam', .35, .7); for (const i of [0, 1, 2]) wave({ x: e.x - 12, lane: l }, 310 - i * 42, 7 + i * 2, VI) }, VI) } },
};
const later2 = (e, d, go) => tel.push({ y: 0, t: 0, d, kind: 'none', go: () => !e.gone && e.hp > 0 && go() });
const any = () => rnd(3) | 0, WWAVE = {
  scale() { const up = rnd() < .5, n = 4 + (wk.mid ? 1 : 0); for (let i = 0; i < n; i++) spawn('note', up ? 2 : 0, i * 34, { go: .75 + i * .16, dir: up ? -1 : 1, sing: i % 2 ? 1.2 : 0 }) },
  chord() { for (const l of three) spawn('note', l, l * 12, { sing: l === 1 ? 1 : 0 }) },
  mics() { const s = any(); for (let i = 0; i < 3; i++) spawn('mic', (s + i) % 3, i * 44) },
  metros() { spawn('metro', lane()); spawn('metro', lane(70), 70); if (wk.mid) spawn('metro', lane(140), 140) },
  vinyls() { const l = any(), d = pick([1, 2]); warn('vinyl', l); warn('vinyl', (l + d) % 3, .5); if (wk.mid) warn('vinyl', (l + d * 2) % 3, 1.05) },
  trumps() { spawn('trump', any()); if (wk.mid || st > 18) spawn('trump', any(), 120) },
  tapes() { spawn('tape', lane()); if (wk.mid) spawn('tape', lane(180), 180) },
  viols() { spawn('viol', lane()); if (wk.mid) spawn('viol', lane(100), 100) },
  accos() { spawn('acco', lane()); spawn('note', any(), 80, { sing: 1 }) },
  drums() { spawn('drum', lane()); spawn('mic', any(), 60) },
  amps() { spawn('amp', 2); spawn('note', 0, 60); spawn('note', 1, 90) },
  band() { spawn('viol', lane()); spawn('trump', any(), 60); spawn('drum', lane(120), 120) },
};
const WBAG = [['scale', 4, 0, 0], ['mics', 3, 0, 4], ['metros', 4, 0, 0], ['vinyls', 3, 0, 8], ['chord', 2, 0, 6], ['trumps', 3, 0, 11], ['tapes', 3, 0, 14], ['accos', 3, 0, 19], ['viols', 3, 0, 24], ['drums', 4, 0, 32], ['amps', 2, 0, 38], ['band', 4, 0, 44]];
function drawMon(e) { // what makes each of them move like the thing it is
  const d = DEF[e.k], k = d[5], w = e.hit > 0 ? 1 : 0, sh = e.sh > 0 ? .1 : 0, n = d[4], o = (x = {}) => ({ k, w, ...x }), ph = e.t * PI / BT;
  if (!e.fly) shadow(e.x, lanes[e.lane] + 1, e.w * .8); else glow(e.k === 'tape' || e.k === 'mic' ? VI : GO, e.x, e.y, 32, .3);
  if (e.k === 'note') spr(n, 0, e.x, e.y, o({ mid: 1, rot: sin(e.t * 7 + e.f) * .22, sx: 1 + sh, sy: 1 + sh + .06 * sin(ph) }));
  else if (e.k === 'mic') spr(n, 0, e.x, e.y, o({ mid: 1, rot: sin(e.t * 3) * .12 - sh * 2, sx: 1 + .09 * abs(sin(e.t * 13)) + sh, sy: 1 - .05 * abs(sin(e.t * 13)) }));
  else if (e.k === 'metro') { const a = sin(e.t * PI / (BT * 1.5)) * .17; spr(n, 0, e.x, e.y + 1, o({ rot: a, sy: 1 + (e.tick > 0 ? .06 : 0) })); g.save(); g.translate(e.x, e.y - 8); g.rotate(-a * 4.2); g.strokeStyle = INK; g.lineWidth = 3.4; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -40); g.stroke(); g.strokeStyle = '#ffe9ad'; g.lineWidth = 1.6; g.stroke(); disc(0, -29, 4.6, INK); disc(0, -29, 3.2, '#ffcf55'); g.restore() }
  else if (e.k === 'vinyl') { const y = e.y - 21; crescent(e.x + 4, y, 25, -1, 1, 9, VI, .8); spr(n, 0, e.x, y, o({ mid: 1, rot: -e.t * 11 })) }
  else if (e.k === 'drum') spr(n, 0, e.x, e.y + 1, o({ rot: e.run ? sin(e.f * .6) * .07 : 0, sx: 1 + (e.t % 1.9 > 1.6 ? .1 : 0), sy: 1 - (e.t % 1.9 > 1.6 ? .13 : 0) + (e.t % 1.9 > 1.1 && e.t % 1.9 < 1.6 ? .07 : 0) }));
  else if (e.k === 'acco') spr(n, 0, e.x, e.y + 1, o({ sx: 1 + .17 * (e.sq || 0) + sh, sy: 1 - .06 * (e.sq || 0), rot: sin(e.t * 5) * .02 }));
  else if (e.k === 'amp') { const b = .05 * abs(sin(ph)); spr(n, 0, e.x, e.y + 1, o({ sx: 1 + b + sh, sy: 1 - b * .6 + sh })) }
  else if (e.fly) spr(n, 0, e.x, e.y + sin(e.t * 2.6) * 2, o({ mid: 1, rot: sin(e.t * 1.9) * .08 - sh * 1.4, sx: 1 + sh, sy: 1 + sh }));
  else { const s = sin(e.f * .62), u = abs(s); spr(n, 0, e.x, e.y + 1 - (e.run ? u * 3.4 : 0), o({ rot: (e.run ? (s > 0 ? 1 : -1) * u * .07 : sin(e.t * 2) * .02) - sh * 2, sx: 1 + sh * .5 })) }
  if (e.mh > 7 && e.hp < e.mh) { const y = mid(e) - e.h / 2 - 12; g.fillStyle = INK; g.fillRect(e.x - 17, y, 34, 5); g.fillStyle = '#ffd34d'; g.fillRect(e.x - 16, y + 1, 32 * e.hp / e.mh, 3) }
}

// ---------- how the two bosses play ----------
const PKG = { aday: { g: 'gnote' }, piano: { g: 'key' } };
MOVES.piano = [
  e => fan(e, 5, .85, 135, { g: 'key' }),
  ['Broken Chord', '砕けた和音', e => walk(3, k => { for (const l of but(k)) laser(l, e, .8, .3, LILAC) }, BT * 2.6, e)],
  e => { const l = P.lane; line(l, e, .6, () => [220, 255, 290, 325].forEach(v => lob(e, l, v, { g: 'key' }))) },
];
FORM2.piano = [
  ['Haunted Nocturne', '亡霊の夜想曲', e => walls(e, 6, BT * 1.75, { g: 'key' }, 215)],
  e => { behind(e, P.lane, { g: 'key' }); later(e, .6, () => fan(e, 5, .8, 160, { g: 'key' })) },
  ['Falling Lid', '落ちる大蓋', e => { play(e, 'wp', 'wwx', 1) }],
  e => rain(e, 12, { g: 'key' }),
];
FORM.piano = ['Fortissimo!', 'フォルティッシモ'];
// one hit on one level, drawn by the act named k
const hit = (e, l, k, lead = .7) => { acts.push({ l, t: 0, d: lead + .12, k, s: rnd(9) }); tel.push({ y: l, t: 0, d: lead, kind: 'omen', from: e, go: () => { if (e.hp <= 0) return; tel.push({ y: l, t: 0, d: .34, kind: 'blow', from: e, c: bc(e) }); kick(5); Snd.play(k === 'w1' ? 'slow' : 'boom', k === 'w1' ? .3 : .38, k === 'w1' ? 1.9 : .9 + l * .12) } }) };
// plays a phrase of hits: w two levels while the safe one moves a step, x two levels and then the third, r / R down or up the scale, c three times where Shall stands. Gives back its length
function play(e, k, phrase, q = 1, t = .25) {
  let s = P.lane; const at = (l, w) => later(e, t + w, () => hit(e, l, k)), step = () => s = clamp(s + pick(s === 1 ? [-1, 1] : s ? [-1] : [1]), 0, 2);
  for (const c of phrase) {
    if (c === 'w') { step(); but(s).forEach(l => at(l, 0)); t += BT * 2 * q }
    if (c === 'x') { step(); but(s).forEach(l => at(l, 0)); at(s, BT * 1.6 * q); s = s === 1 ? pick([0, 2]) : 1; t += BT * 3.6 * q }
    if (c === 'r' || c === 'R') { const o = c === 'r' ? [0, 1, 2] : [2, 1, 0]; o.forEach((l, i) => at(l, i * BT * 1.1 * q)); s = o[1]; t += BT * 4.2 * q }
    if (c === 'c') { for (let i = 0; i < 3; i++) later(e, t + i * BT * 1.25 * q, () => hit(e, P.lane, k)); t += BT * 4.7 * q }
  }
  return t;
}
const scene = (e, n, t) => { e.wa = n; e.ult = e.ul0 = t + .9; e.sh = t; e.c = t + .75; e.pk = t + .5; e.mv = t + .9 }; // while a great skill runs nothing else comes from him, and the hall changes behind him
const spears = (e, n, gap) => { for (let i = 0; i < n; i++) { const a = PI * (.6 + .8 * i / (n - 1)); eb.push({ x: e.x + cos(a) * 82, y: lanes[1] - 34 + sin(a) * 100, vx: 0, vy: 0, r: 5, t: 0, g: 'spear', c: GO, y0: 0, hang: .75 + i * gap }) } Snd.play('slow', .5, 1.2) };
const SKILL = [
  ['Frozen Rain', '凍てつく雨', e => { const t = play(e, 'w1', 'wwwx', 1); later(e, t, () => ring(e, 9, { g: 'drop', c: CY }, BT / 2)); scene(e, 0, t + 1.6) }],
  ['Violet Sphere', '紫音の宝珠', e => { let s = P.lane; for (let i = 0; i < 4; i++) { s = clamp(s + pick(s === 1 ? [-1, 1] : s ? [-1] : [1]), 0, 2); const k = s; later(e, .1 + i * BT * 2.8, () => { for (const l of but(k)) sweep(l, e, 'orb', .8) }) } const t = play(e, 'w2', 'cx', 1, .1 + BT * 11.2 + .5); scene(e, 1, t) }],
  ['Thousand Golden Needles', '黄金千針', e => { spears(e, 12, BT / 2); const t = play(e, 'w3', 'rwRx', .96, BT * 7); scene(e, 2, t) }],
  ['Lumos Maxima', 'ルーモス・マキシマ', e => { const t = play(e, 'w4', 'xwwrwRx', .92); later(e, t - .2, () => { imp = { t: 0, x: PX + 130, y: lanes[1] - 30, c: GO } }); scene(e, 3, t + .2) }],
].map((m, i) => { m[3] = i + 1; return m });
const disks = (e, n, gap) => walk(n, k => { for (const l of but(k)) sweep(l, e, 'disc', .8) }, gap, e);
const ADAY = [ // one list for each movement; the great skill always opens it
  [SKILL[0], e => fan(e, 5, .8, 140, { g: 'gnote' }), e => { const s = rl(); for (const l of but(s)) laser(l, e, .8, .35, GO) }, e => { for (let i = 0; i < 8; i++) later(e, i * BT / 2, () => lob(e, [0, 1, 2, 1][i % 4], 165, { g: 'gnote', wave: 8 })) }, e => ring(e, 8, { g: 'drop', c: CY })],
  [SKILL[1], e => walls(e, 4, BT * 2.2, { g: 'gnote' }, 200), e => { sweep(P.lane, e, 'disc'); later(e, BT * 2, () => sweep(P.lane, e, 'disc')) }, e => { behind(e, P.lane, { g: 'gnote' }); later(e, .5, () => fan(e, 5, .8, 165, { g: 'gnote', c: LILAC })) }, e => { for (let i = 0; i < 5; i++) later(e, i * BT, () => shootAt(e.x - 30, my(e) - 26 + (i % 3) * 22, 145, { g: 'orbs', c: VI, home: 1.4, r: 6, hp: 2 })) }],
  [SKILL[2], e => blink(e, 4, () => fan(e, 3, .4, 215, { g: 'spear' }), BT * 1.6), e => disks(e, 3, BT * 2.6), e => spears(e, 10, BT / 3), e => { const l = P.lane; behind(e, l, { g: 'spear' }); later(e, .55, () => { for (const k of but(l)) line(k, e, .6, () => [230, 270, 310].forEach(v => lob(e, k, v, { g: 'gnote' }))) }) }],
  [SKILL[3], e => walk(6, k => { for (const l of but(k)) laser(l, e, .62, .24, pick([GO, LILAC])) }, BT * 1.95, e), e => { rain(e, 14, { g: 'gnote' }, BT / 2.4); later(e, 1, () => fan(e, 5, .8, 190, { g: 'spear' })) }, e => blink(e, 5, () => [230, 275, 320].forEach(v => lob(e, e.lane, v, { g: 'spear' })), BT * 1.4), e => { disks(e, 2, BT * 2.5); later(e, BT * 5.6, () => spears(e, 9, BT / 3)) }],
];
const moves = e => e.k === 'aday' ? ADAY[e.mvt || 0] : (e.raged ? FORM2 : MOVES)[e.k];
// every quarter of his health ends a movement: the music breaks off, and the next one opens with a new skill
function movement(e, n) {
  settle(e); e.mvt = n; e.hp = e.mh * (1 - n / 4); e.armor = 1.5; e.m = -1; e.un = 0; e.c = .55; e.ult = 0; e.nm = 0; e.ow = 0; e.pk = 3; e.hurtAcc = 0; e.sh = .8; eb = []; tel = []; acts = []; for (const f of foes) if (!f.boss) { f.gone = 1; boom(f.x, f.y - 20, .6) }
  kick(11); Snd.play('bigboom', .7, .8); imp = { t: .09, x: e.x, y: e.y - 44, c: GO }; burst(e.x, e.y - 45, 36, GO, 230); show1('measure', { x: e.x, y: lanes[1] - 40 }, .8); const l = rl(); drop(W * .7, lanes[l] - 26, l, n === 2 || P.hp < 3 ? 'dheart' : P.hp < 5 ? 'heart' : 'charge');
}
function midWon(e) { // the piano is quiet: act two
  e.gone = 1; boss = null; wk.mid = 1; phase = 'run'; st = 30; /* act two always has its full length, however long the piano took */ next = 1.7; heliT = 7; $('boss').hidden = true; hudKey = ''; Snd.music(WEEK.song); card('第二幕', 'Act Two'); drop(W * .72, lanes[P.lane] - 24, P.lane, 'dheart'); drop(W * .9, lanes[1] - 24, 1, 'charge');
}

// ---------- his notes, needles, records and spheres, drawn ----------
const quaver = (x, y, z, c, r = 0, two = 0) => { g.save(); g.translate(x, y); g.rotate(r); g.lineCap = 'round'; g.lineJoin = 'round'; for (const [w, col] of [[z * .34 + 2.6, INK], [z * .2, c]]) { g.strokeStyle = g.fillStyle = col; g.lineWidth = w; const e = col === INK ? 1.4 : 0; for (const u of two ? [-.5, .5] : [0]) { g.beginPath(); g.ellipse(u * z * 1.1 - z * .16, z * .62, z * .4 + e, z * .3 + e, -.4, 0, 7); g.fill(); g.beginPath(); g.moveTo(u * z * 1.1 + z * .16, z * .5); g.lineTo(u * z * 1.1 + z * .16, -z * .8); g.stroke() } g.beginPath(); if (two) { g.lineWidth = w * 1.7; g.moveTo(-z * .39, -z * .75); g.lineTo(z * .71, -z * .88) } else { g.moveTo(z * .16, -z * .8); g.quadraticCurveTo(z * .25, -z * .35, z * .72, -z * .1) } g.stroke() } g.restore() };
const staff = (x0, x1, y, h, c, a, sp = 7, amp = 5) => { g.lineCap = 'round'; for (let k = -2; k <= 2; k++) { g.strokeStyle = `rgba(${c},${a * (k ? .75 : 1)})`; g.lineWidth = 1.5; g.beginPath(); for (let i = 0; i <= 18; i++) { const x = x0 + (x1 - x0) * i / 18; g.lineTo(x, y + k * h * (.75 + .25 * sin(i * .5 + T * 3)) + sin(i * .55 + T * sp) * amp) } g.stroke() } };
const record = (x, y, r, c, sq = 1, sp = 6, a = 1) => { g.save(); g.translate(x, y); g.scale(sq, 1); g.globalAlpha *= a; disc(0, 0, r + 2.4, INK); disc(0, 0, r, `rgb(${c})`); g.strokeStyle = 'rgba(70,34,6,.5)'; g.lineWidth = max(.6, r * .022); for (let i = 1; i < 7; i++) { g.beginPath(); g.arc(0, 0, r * (.4 + i * .088), 0, 7); g.stroke() } g.rotate(T * sp * .2); for (const b of [0, PI]) { g.fillStyle = 'rgba(255,252,225,.6)'; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, r * .97, b - .2, b + .24); g.fill() } disc(0, 0, r * .36, INK); disc(0, 0, r * .31, '#6a2bd0'); disc(0, 0, r * .07, '#fff'); g.restore() };
const needle = (l, w) => { for (const [k, col] of [[1.9, INK], [1, `rgb(${GO})`], [.42, '#fffbe0']]) { const L = l * (k > 1.5 ? 1.08 : k < .5 ? .8 : 1), z = w * k; g.fillStyle = col; g.beginPath(); g.moveTo(-L * .42, 0); g.lineTo(-L * .16, -z * .5); g.lineTo(L * .58, 0); g.lineTo(-L * .16, z * .5); g.fill(); g.beginPath(); g.moveTo(-L * .2, -z); g.lineTo(-L * .12, 0); g.lineTo(-L * .2, z); g.lineTo(-L * .27, 0); g.fill() } }; // tip to the left
const sphere = (x, y, r, a = 1) => { glow(VI, x, y, r * 2.5, .9 * a); g.save(); g.translate(x, y); g.globalAlpha *= a; disc(0, 0, r + 2, INK); const G = g.createRadialGradient(-r * .3, -r * .35, r * .1, 0, 0, r); G.addColorStop(0, '#fff'); G.addColorStop(.3, '#e6c4ff'); G.addColorStop(.72, '#9a3cff'); G.addColorStop(1, '#4a12a8'); disc(0, 0, r, G); for (let i = 0; i < 4; i++) { g.save(); g.rotate(i * .8 + T * (i % 2 ? 2.2 : -3)); g.strokeStyle = i % 2 ? '#fff' : '#e3b8ff'; g.lineWidth = max(1, r * .08); g.beginPath(); g.ellipse(0, 0, r * (1.02 + .3 * (i % 2)), r * .34, 0, 0, 7); g.stroke(); g.restore() } g.restore() };
const clef = (x, y, h, a = 1, r = 0) => pic('u_aday', x, y, h * .52, { a, rot: r });
const key1 = (x, y, w, h, bk, lit, sk = 0) => { const P = [[x - w / 2, y], [x - w / 2 + sk, y - h], [x + w / 2 + sk, y - h], [x + w / 2, y]]; inkPoly(P, lit ? (bk ? '#8a3cff' : '#ffe9a8') : bk ? '#1c1236' : '#f3ecff', 1.8); if (lit) { g.globalCompositeOperation = 'lighter'; g.fillStyle = bk ? 'rgba(190,120,255,.6)' : 'rgba(255,214,110,.55)'; g.beginPath(); for (const [u, v] of P) g.lineTo(u, v); g.fill(); g.globalCompositeOperation = 'source-over' } };
const WSHOT = {
  gnote(b, a, z, back) { const c = `rgb(${b.c})`; g.save(); g.rotate(a + PI); for (const u of [-4, 0, 4]) { g.strokeStyle = `rgba(${b.c},.75)`; g.lineWidth = 1.2; g.beginPath(); for (let i = 0; i < 7; i++) g.lineTo(6 + i * 5, u * (1 - i / 9) + sin(i * .9 - b.t * 18) * 2.2); g.stroke() } g.restore(); quaver(0, 0, 10.5 * z, c, sin(b.t * 9) * .3, b.y0 % 2 > 1) },
  key(b, a, z) { g.rotate(a + PI + sin(b.t * 8) * .12); comet(34, 9, VI, .6); const d = floor(b.y0 + b.x * 0) % 2; g.lineWidth = 3; g.strokeStyle = INK; g.fillStyle = d ? '#2a1a52' : '#fff'; g.beginPath(); g.roundRect(-13 * z, -4.6 * z, 25 * z, 9.2 * z, 2.4); g.stroke(); g.fill(); g.fillStyle = d ? '#a45cff' : '#d9c6ff'; g.fillRect(-13 * z, 1.6 * z, 25 * z, 2.6 * z) },
  drop(b, a, z) { const q = b.hang ? 0 : 1; g.rotate(b.hang ? -PI / 2 : a + PI); if (q) comet(42, 6, CY, .85); else { g.strokeStyle = 'rgba(200,245,255,.8)'; g.lineWidth = 1.2; g.beginPath(); g.arc(0, 0, 8 + 5 * ((b.t * 1.4) % 1), 0, 7); g.stroke() } for (const [k, col] of [[1.35, INK], [1, '#5ad2ff'], [.5, '#fff']]) { g.fillStyle = col; g.beginPath(); g.moveTo((q ? -15 : 11) * k * z, 0); g.quadraticCurveTo(0, -6.5 * k * z, (q ? 5 : -5) * k * z, 0); g.quadraticCurveTo(0, 6.5 * k * z, (q ? -15 : 11) * k * z, 0); g.fill() } },
  spear(b, a, z) { const q = b.hang ? atan2(P.y - 26 - b.y, PX - b.x) : a; g.rotate(q + PI); if (!b.hang) comet(46, 5, GO, .7); needle(46 * z, 4.4) },
  wave(b, a, z) { g.rotate(a + PI); g.lineCap = 'round'; for (const [i, k] of [[0, 1], [1, .75], [2, .5]]) for (const [w, col] of [[5.4 - i, INK], [3 - i * .5, i ? `rgba(${b.c},${k})` : '#fff']]) { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.arc(9 + i * 7 + b.r, 0, (b.r * 2 + 5) * k * z, PI * .72, PI * 1.28); g.stroke() } },
  cres(b, a) { crescent(17, 0, 21, PI * .66, PI * 1.34, 10, GO); crescent(25, 0, 21, PI * .72, PI * 1.28, 5, VI, .6) },
  orbs(b, a, z) { g.rotate(a + PI); comet(34, 9, VI, .8); sphere(0, 0, 7.5 * z) },
  orb(b) { g.lineCap = 'round'; for (let i = 0; i < 4; i++) { const u = (b.t * 2.4 + i / 4) % 1; g.strokeStyle = `rgba(${i % 2 ? '255,255,255' : LILAC},${1 - u})`; g.lineWidth = 3.4 * (1 - u) + .6; g.beginPath(); g.ellipse(18 + u * 96, 0, 7 + 5 * u, 21 + 8 * u, 0, 0, 7); g.stroke() } staff(26, 150, 0, 5, LILAC, .7, 16, 4); sphere(0, 0, 20 + 1.6 * sin(b.t * 30)); for (let i = 0; i < 2; i++) bolt(0, 0, cos(jit(i) * 6.3) * 36, sin(jit(i) * 6.3) * 32, 12, '#f0d8ff', 1.3) },
  disc(b) { for (let i = 3; i > 0; i--) record(i * 17, 0, 21, GO, .42, 0, .2); streaks(130, 0, 22, GO, 8); record(0, 0, 22, GO, .62 + .1 * sin(b.t * 9), 50); crescent(-3, 0, 25, PI * .7, PI * 1.3, 6, '255,240,190', .9) },
};
STRIKE.aday = (x, y, r, c) => { // a line of music written across the whole level
  brush(x, y, r, 31, c === GO ? '150,84,10' : '110,44,190', .62); g.save(); g.beginPath(); g.rect(x * (1 - r), y - 60, x * r + 10, 120); g.clip(); staff(-10, x, y, 6.6, c === GO ? '255,226,140' : '232,200,255', 1, 13, 5); for (let i = 0; i < 9; i++) { const u = (T * 1.5 + i / 9) % 1, X = x * (1 - u); quaver(X, y + (hs(i, 2) - .5) * 26 + sin(u * 12) * 5, 12 + 3 * hs(i), i % 3 ? `rgb(${c})` : '#fff', sin(T * 9 + i) * .25, i % 2) } g.restore(); streaks(x, y, 27, c, 9, r); crescent(x - 4, y, 33, PI * .62, PI * 1.38, 10, c, .9);
};
STRIKE.piano = (x, y, r, c) => { // a run of keys, hammered from right to left
  brush(x, y, r, 30, c, .6); const n = Math.ceil(x / 17); for (let i = 0; i < n; i++) { const X = x - (i + .5) * x / n; if (X < x * (1 - r) - 6) break; const u = (T * 14 - i * .55) % (PI * 2), up = max(0, sin(u)), bk = i % 5 === 1 || i % 5 === 3; key1(X, y + 27, x / n - 1.5, (bk ? 30 : 42) + 13 * up, bk, up > .55, 5) } streaks(x, y, 26, c, 8, r);
};
Object.assign(DEC, {
  bow(f, q) { crescent(f.x, f.y, 27, PI * .55 + q, PI * 1.45 + q * .4, 12 * (1 - q), GO) },
  stomp(f, q, b) { const o = 1 - q; ring1(f.x, f.y - 3, 14 + 190 * b, 9 * o, 'rgba(255,190,150,.95)', .2); spark(f.x, f.y - 4, 10, '255,150,90', b, 200, f.s) },
  measure(f, q, b) { const o = 1 - q; for (let i = 0; i < 3; i++) ring1(f.x, f.y, 26 + (260 + 90 * i) * b, (13 - i * 3) * o, i % 2 ? '#fff' : `rgba(${GO},.95)`, .85); g.globalAlpha = o; for (let i = 0; i < 16; i++) { const a = i * PI / 8 + f.s, d = 40 + 330 * b * (.6 + hs(i)); quaver(f.x + cos(a) * d, f.y + sin(a) * d * .7, 12 + 5 * hs(i, 2), i % 2 ? '#ffe08a' : '#d9a8ff', a + b * 3, i % 3 === 0) } },
});
// F: floor of the level, L: where he stands, p: 0 to 1 while it builds up, b: seconds since it struck, o: how much of it is left, s: a number of its own
Object.assign(ACT, {
  // rain stops in the air, hangs there, and every drop falls as a needle at the same moment
  w1(F, L, p, b, o, s) {
    const n = 15, G = g.createLinearGradient(0, F - 60, 0, F + 4); G.addColorStop(0, 'rgba(60,150,255,0)'); G.addColorStop(1, `rgba(150,232,255,${(b < 0 ? .4 * p : .75 * o)})`); g.fillStyle = G; g.fillRect(-9, F - 60, L - 31, 64); { const a0 = g.globalAlpha; for (let j = 0; j < 10; j++) { g.globalAlpha = a0 * (1 - (j + .5) / 10); g.fillRect(L - 40 + j * 5, F - 60, 5, 64) } g.globalAlpha = a0 }
    for (let i = 0; i < n; i++) { const x = L - (i + .5) * L / n + (hs(i, s) - .5) * 9, y0 = F - 26 - 34 * hs(i, s + 2);
      if (b < 0) { const q = clamp((p - hs(i, 5) * .35) * 4, 0, 1); if (!q) continue; const y = y0 - 26 * (1 - ease(q)) + sin(T * 5 + i) * 1.4, st = clamp((p - .8) / .2, 0, 1), h = 7 + 20 * st; g.strokeStyle = `rgba(220,248,255,${.75 * (1 - (p * 3 + hs(i)) % 1)})`; g.lineWidth = 1.1; g.beginPath(); g.ellipse(x, y, 5 + 12 * ((p * 3 + hs(i)) % 1), (5 + 12 * ((p * 3 + hs(i)) % 1)) * .45, 0, 0, 7); g.stroke(); inkPoly([[x, y - h], [x + 3.8 * q - st, y + 1], [x, y + 5], [x - 3.8 * q + st, y + 1]], '#6fdcff', 2); disc(x - 1, y, 1.3, '#fff') }
      else { const d = hs(i, 6) * .05, u = clamp((b - d) / .07, 0, 1), e = max(0, b - d - .05); if (e < .16) { g.globalAlpha = o * (1 - e / .16); for (const [w, col] of [[6.5, INK], [4, '#5ad2ff'], [1.6, '#fff']]) { g.fillStyle = col; g.beginPath(); g.moveTo(x - w * .5, F - 92); g.lineTo(x + w * .5, F - 92); g.lineTo(x, F - 92 + 94 * u); g.fill() } g.globalAlpha = 1 } if (e > 0) { ring1(x, F - 3, 5 + 95 * e, 4.6 * (1 - e * 2.6), '#d6f7ff', .3); for (let j = 0; j < 4; j++) { const a = -PI * (.2 + .2 * j), v = 120 + 80 * hs(i, j), X = x + cos(a) * v * e, Y = F - 4 + sin(a) * v * e + 330 * e * e; if (Y < F + 2) disc(X, Y, 2.6 * (1 - e * 1.6), j % 2 ? '#fff' : '#7fe2ff') } } } }
    if (b < 0 && p > .75) streaks(L, F - 30, 24, CY, 5) },
  // the sphere swells beside him, then rolls the whole level on a wave of sound
  w2(F, L, p, b, o, s) {
    const y = F - 29; if (b < 0) { staff(L * (1 - ease(p * 1.4)), L, y, 5.4, LILAC, .85 * p, 9, 3 + 6 * p); for (let i = 0; i < 5; i++) { const u = (T * 1.8 + i / 5) % 1; g.strokeStyle = `rgba(${LILAC},${u * p})`; g.lineWidth = 2; g.beginPath(); g.arc(L - 8, y, 46 * (1 - u) + 8, 0, 7); g.stroke() } sphere(L - 8, y, 5 + 17 * ease(p) + jit(3) * 2 * p); return }
    const q = clamp(b / .2, 0, 1), x = L - (L + 40) * q; g.globalAlpha = o; brush(L, y, max(q, .01), 34, '110,30,220', .7); for (let i = 0; i < 9; i++) { const X = L - (i + .5) * L / 9; if (X < x) break; const e = b - (L - X) / (L + 40) * .2, z = 1 - e * 2.2; if (z <= 0) continue; for (const [w, col] of [[7 * z, INK], [4 * z, i % 2 ? '#c58bff' : '#fff']]) { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.ellipse(X, y, 7 + 26 * e, 25 + 34 * e, 0, 0, 7); g.stroke() } } staff(max(0, x), L, y, 6 + 14 * b, LILAC, o, 20, 7); if (q < 1) sphere(x, y, 23); for (let i = 0; i < 3; i++) bolt(max(0, x), y, L, y, 44, i ? '#e9ccff' : '#fff', 1.8 * o) },
  // needles of gold gather over the level, points down, and nail it shut
  w3(F, L, p, b, o, s) {
    const n = 10; if (b < 0) { const x = L * .5; g.save(); g.translate(x, F - 2); g.scale(1, .16); record(0, 0, L * .44 * ease(p * 1.3), GO, 1, 14, .55 * p); g.restore() }
    for (let i = 0; i < n; i++) { const x = L - (i + .5) * L / n + (hs(i, s) - .5) * 12, d = hs(i, 4) * .06, a = -PI / 2 - .32 + (hs(i, s + 1) - .5) * .18, u = b < 0 ? 0 : clamp((b - d) / .06, 0, 1), q = b < 0 ? clamp((p - i * .045) * 4, 0, 1) : 1; if (!q) continue; const y = b < 0 ? F - 74 + 8 * sin(T * 4 + i) * (1 - p) - 12 * clamp((p - .82) / .18, 0, 1) : F - 84 + 64 * u, sh = b > d + .06 && b < .2 ? (jit(i) - .5) * 3 : 0; g.save(); g.globalAlpha = q * o; g.translate(x + sh + (1 - u) * 14, y); g.rotate(a); needle(b < 0 ? 40 * q : 54, 5.4); g.restore(); if (b < 0 && jit(i + 8) > .8) { g.save(); g.translate(x, y + 10); g.fillStyle = '#fff'; starP(8 * q, 4, .2); g.fill(); g.restore() }
      if (u >= 1) { const e = b - d - .06; ring1(x - 6, F - 3, 6 + 120 * e, 5 * (1 - e * 2.6), '#fff0b8', .24); for (let j = 0; j < 3; j++) { const v = 90 + 90 * hs(i, j), A = -PI * (.25 + .25 * j), X = x + cos(A) * v * e, Y = F - 6 + sin(A) * v * e + 260 * e * e, z = 5 * (1 - e * 2); if (z > 0) inkPoly([[X - z * .5, Y + z], [X, Y - z], [X + z * .6, Y + z * .6]], j % 2 ? '#fff3c0' : '#ffc83d', 1.3) } } }
    if (b >= 0) { const G = g.createLinearGradient(0, F - 74, 0, F); G.addColorStop(0, 'rgba(255,200,60,0)'); G.addColorStop(1, `rgba(255,230,130,${.8 * max(0, 1 - b * 4)})`); g.fillStyle = G; g.fillRect(-9, F - 74, L + 18, 78) } },
  // the floor turns into a keyboard, a run lights up the keys, and the chord goes off as pillars of light
  w4(F, L, p, b, o, s) {
    const n = 17, w = L / n; g.globalAlpha = o; for (const bk of [0, 1]) for (let i = 0; i < n; i++) { const x = L - (i + .5) * w, dk = i % 7 === 1 || i % 7 === 2 || i % 7 === 4 || i % 7 === 5 || i % 7 === 6; if (bk && !dk) continue; const q = ease(clamp((p - i * .02) * 4, 0, 1)), run = b < 0 ? clamp(1 - abs((p * 1.25 - .2) * n - i) / 2.4, 0, 1) : 1, y = F + 5 - run * (b < 0 ? 7 : 0) + 12 * (1 - q); key1(x + (bk ? w * .5 : 0), y, bk ? w * .62 : w - 1.2, (bk ? 13 : 19) * q, bk, run > .4, 7); if (b < 0 && !bk && run > .5) { glow(i % 2 ? GO : VI, x + 4, y - 14, 18, run); quaver(x + 8, F - 26 - 20 * run, 8, i % 2 ? '#ffe08a' : '#e0b8ff', 0, i % 3 === 0) } }
    if (b < 0) return; const u = min(1, b / .07); g.globalCompositeOperation = 'lighter'; for (let i = 0; i < n; i++) { const x = L - (i + .5) * w + 4, h = (62 + 26 * hs(i, s)) * u, c = i % 3 === 1 ? VI : i % 3 ? '255,250,225' : GO, G = g.createLinearGradient(0, F - h, 0, F); G.addColorStop(0, `rgba(${c},0)`); G.addColorStop(.35, `rgba(${c},${.75 * o})`); G.addColorStop(1, `rgba(255,255,255,${.95 * o})`); g.fillStyle = G; g.fillRect(x - w * .42 * (1 - b), F - h, w * .84 * (1 - b), h) } g.globalCompositeOperation = 'source-over';
    ring1(L * .5, F - 28, 30 + 560 * b, 12 * (1 - b * 2.4), '#fff4c8', .26); for (let i = 0; i < 14; i++) { const x = hs(i, s) * L, Y = F - 20 - (90 + 90 * hs(i, 2)) * b * (1.5 - b); quaver(x, Y, 10 + 5 * hs(i, 3), i % 3 ? '#ffe08a' : '#d9a8ff', sin(b * 9 + i) * .4, i % 2) } if (b < .3) clef(L * .5, F - 38, 78 * pop(b * 9), 1 - b * 3) },
  // the piano's own: the great lid comes down on a level
  wp(F, L, p, b, o, s) {
    const f = clamp((p - .8) / .2, 0, 1) ** 2, y = b < 0 ? F - 104 + 6 * sin(T * 5) - 10 * p + 92 * f : F - 2, a = b < 0 ? ease(p * 2.2) : o; if (b < 0) { g.fillStyle = `rgba(20,8,44,${.6 * p})`; g.beginPath(); g.ellipse(L * .5, F - 1, L * .5 * p, 5, 0, 0, 7); g.fill() } g.save(); g.globalAlpha = a; const P2 = [[2, y], [L - 4, y], [L - 26, y - 20], [L * .55, y - 29], [22, y - 14]]; inkPoly(P2, '#241246', 3.4); inkPoly([[8, y - 2], [L - 10, y - 2], [L - 14, y - 7], [14, y - 7]], '#d9a94a', 1.6); g.fillStyle = 'rgba(200,150,255,.4)'; g.beginPath(); g.moveTo(L * .3, y - 18); g.lineTo(L * .56, y - 26); g.lineTo(L * .72, y - 24); g.lineTo(L * .4, y - 13); g.fill(); g.restore();
    if (b >= 0) { ring1(L * .5, F - 4, 40 + 640 * b, 12 * (1 - b * 2.6), 'rgba(222,180,255,.95)', .15); spark(L * .5, F - 6, 20, LILAC, b, 330, s); for (let i = 0; i < 12; i++) { const x = hs(i, s) * L, Y = F - 14 - 190 * b * hs(i, 3) + 260 * b * b; g.save(); g.globalAlpha = o; g.translate(x, Y); g.rotate(b * 9 * (hs(i) - .5) + i); g.fillStyle = INK; g.fillRect(-9, -4, 18, 8); g.fillStyle = i % 3 ? '#fff' : '#a45cff'; g.fillRect(-7.6, -2.6, 15.2, 5.2); g.restore() } } },
});
// the hall behind him while a great skill runs
function wkBack(e) {
  const q = min(1, e.ult * 2) * min(1, (e.ul0 - e.ult) * 3), n = e.wa, x = e.x, y = lanes[1] - 42; g.save(); g.fillStyle = `rgba(${['4,10,40', '14,2,44', '30,12,4', '10,2,34'][n]},${.72 * q})`; g.fillRect(-9, -9, W + 18, H + 18); g.globalAlpha = q;
  if (n === 0) { glow('150,200,255', W * .42, lanes[0] - 40, 150, .6); for (let i = 0; i < 46; i++) { const u = hs(i, 1), X = hs(i, 2) * W, Y = u * lanes[2], z = 1.5 + 3 * hs(i, 3); g.fillStyle = `rgba(170,230,255,${.35 + .4 * hs(i, 4)})`; g.beginPath(); g.moveTo(X, Y - z * 3.4); g.quadraticCurveTo(X + z * 1.4, Y, X, Y + z); g.quadraticCurveTo(X - z * 1.4, Y, X, Y - z * 3.4); g.fill(); if (i % 5 === 0) { const v = (T * .5 + u) % 1; g.strokeStyle = `rgba(200,240,255,${.5 * (1 - v)})`; g.lineWidth = 1; g.beginPath(); g.arc(X, Y, 6 + 26 * v, 0, 7); g.stroke() } } for (let i = 0; i < 3; i++) ring1(x, y, 50 + i * 26 + 4 * sin(T * 3 + i), 3, 'rgba(180,235,255,.7)', .9) }
  else if (n === 1) { for (let i = 0; i < 6; i++) { const v = (T * .55 + i / 6) % 1; g.strokeStyle = `rgba(${i % 2 ? LILAC : VI},${.6 * (1 - v)})`; g.lineWidth = 5 * (1 - v) + 1; g.beginPath(); g.ellipse(x, y, 60 + v * W * .8, 40 + v * H * .55, 0, 0, 7); g.stroke() } g.globalAlpha = .7 * q; sphere(x, y - 4, 58 + 4 * sin(T * 6)); g.globalAlpha = q; for (let i = 0; i < 4; i++) { g.save(); g.translate(x, y - 4); g.rotate(i * .7 + T * .5); g.strokeStyle = i % 2 ? 'rgba(255,214,120,.7)' : 'rgba(225,180,255,.8)'; g.lineWidth = 1.8; g.beginPath(); g.ellipse(0, 0, 112, 30, 0, 0, 7); g.stroke(); g.restore() } for (let i = 0; i < 3; i++) bolt(x, y, x - 90 - 60 * jit(i), y + (jit(i + 5) - .5) * 150, 34, '#e9ccff', 1.6) }
  else if (n === 2) { sunray(x, y, 80, W, 24, 'rgba(255,196,70,.2)', T * .12); has('w_disc') ? pic('w_disc', x, y, 236, { rot: T * .9 }) : record(x, y, 116, GO, 1, 5); for (let i = 0; i < 20; i++) { const a = i * PI / 10 + T * .35, r = 132 + 6 * sin(T * 5 + i); g.save(); g.translate(x + cos(a) * r, y + sin(a) * r); g.rotate(a + PI); needle(26, 3.4); g.restore() } }
  else { sunray(x, y, 40, W * 1.2, 18, 'rgba(255,226,150,.16)', T * .2); sunray(x, y, 40, W * 1.2, 14, 'rgba(180,90,255,.2)', -T * .15); clef(x - W * .4, lanes[1] - 44, H * .62, .5, sin(T * 1.5) * .05); has('w_disc') && pic('w_disc', x, y, 176, { rot: T * 1.4, a: .8 });
    const N = 44, pt = i => { const u = i / N; return [W + 20 - u * (W + 60), lanes[0] - 34 + sin(u * 6.5 + T * 1.7) * 20 + 14 * u] }; for (let i = 0; i < N; i++) { const [a, c] = pt(i), [d, f] = pt(i + 1), lit = sin(T * 7 - i * .5) > .86; inkPoly([[a, c], [d, f], [d + 3, f + 25], [a + 3, c + 25]], lit ? '#fff0b0' : '#c9a2ff', 1.4) } for (let i = 0; i < N; i++) if ([1, 2, 4, 5, 6].includes(i % 7)) { const [a, c] = pt(i), [d, f] = pt(i + 1), m = (a + d) / 2; inkPoly([[m - 3.4, (c + f) / 2], [m + 3.4, (c + f) / 2], [m + 5, (c + f) / 2 + 15], [m - 2, (c + f) / 2 + 15]], '#2c0f63', 1) }
    g.globalAlpha = .3 * q; for (let i = 0; i < 12; i++) { const u = (T * .3 + hs(i)) % 1; quaver(hs(i, 2) * W, H * (1 - u), 8 + 6 * hs(i, 3), i % 2 ? '#ffe08a' : '#d9a8ff', sin(T * 2 + i) * .4, i % 3 === 0) } }
  g.restore();
}
// his baton keeps time all through the fight: a bar line of light and four little lamps, one for every beat
function wkFront(e) {
  if (e.dying) return; const t = T / BT, n = floor(t) % 4, f = t % 1, m = e.mvt || 0; for (let i = 0; i < 4; i++) { const x = e.x - 21 + i * 14, y = e.y - 116 + (i === n ? -3 * (1 - f) : 0); disc(x, y, 3.8, INK); disc(x, y, 2.4 + (i === n ? 1.2 * (1 - f) : 0), i <= m ? i === n ? '#fff' : '#ffd34d' : 'rgba(190,160,240,.55)') }
}
// ---------- the page that turns when he uses a great skill ----------
const NUM = ['I', 'II', 'III', 'IV'], WCOL = ['120,220,255', VI, '255,196,60', '236,150,255'];
function cutWk() {
  const n = cut.wk - 1, D = cut.d, v = cut.t / D, c = WCOL[n], im = IMG[`wk_cut${n + 1}.webp`], tall = W < 340, q = ease(v / .16), out = clamp((v - .88) / .12, 0, 1), o = 1 - out; g.save(); g.globalAlpha = o;
  g.fillStyle = `rgba(6,3,20,${.86 * min(1, v * 10)})`; g.fillRect(-20, -20, W + 40, H + 40);
  const top = tall ? H * .13 : H * .07, bot = tall ? H * .6 : H * .93, x0 = tall ? -20 : W * .36, x1 = W + 20, off = (1 - q) * W * .9 + out * W * .3, sl = tall ? 0 : 46, path = m => { g.beginPath(); g.moveTo(x0 + sl - m, top - m - (tall ? 12 : 0)); g.lineTo(x1 + 40, top - m + (tall ? 12 : 0)); g.lineTo(x1 + 40, bot + m - (tall ? 12 : 0)); g.lineTo(x0 - sl - m, bot + m + (tall ? 12 : 0)); g.closePath() };
  g.save(); g.translate(off, 0); g.fillStyle = INK; path(9); g.fill(); g.fillStyle = `rgb(${c})`; path(5.5); g.fill(); g.fillStyle = '#fff'; path(2); g.fill(); path(0); g.save(); g.clip(); g.fillStyle = INK; g.fillRect(-20, -20, W + 60, H + 40);
  if (im) { const w = x1 - x0 + sl, h = bot - top, k = max(w / im.width, h / im.height) * (n === 3 ? 1.05 : 1.16 - .1 * ease(v * 1.4)), cx = (x0 - sl * .4 + x1) / 2, py = clamp(im.height * k * (n === 3 ? .43 : .36), h / 2, im.height * k - h / 2); g.drawImage(im, cx - im.width * k / 2, (top + bot) / 2 - py, im.width * k, im.height * k) }
  if (!calm) { g.fillStyle = `rgba(${c},.35)`; for (let i = 0; i < 9; i++) { const u = (hs(i, 3) + T * (1.4 + hs(i))) % 1; g.fillRect(W - u * W * 1.3, top + hs(i, 7) * (bot - top), 60 + 80 * hs(i, 5), 1.2 + hs(i, 9)) } } if (v < .24) { g.fillStyle = `rgba(255,255,255,${1 - v / .24})`; g.fillRect(-20, -20, W + 60, H + 40) } g.restore(); g.restore();
  // a line of music runs through the picture, his notes on it
  const sy = tall ? bot + 4 : H * .8; g.save(); g.beginPath(); g.rect(-20, 0, (W + 40) * ease(v * 2.6), H); g.clip(); staff(-10, W + 10, sy, 5.4, '255,226,140', .95, 5, 8); for (let i = 0; i < 9; i++) { const u = (T * .32 + i / 9) % 1, X = W * u; quaver(X, sy + sin(X / W * 9.9 + T * 5) * 8 + (hs(i) - .5) * 18, 15, i % 2 ? '#ffe9ad' : `rgb(${c})`, sin(T * 6 + i) * .2, i % 3 === 0) } g.restore();
  const tx = tall ? W / 2 : W * .212, J = [...cut.jp], z = min(tall ? 40 : 46, (tall ? W * .86 : W * .365) / J.length), y = tall ? bot + (H - bot) * .4 : H * .47, p = clamp((v - .1) / .12, 0, 1); g.textAlign = 'center'; g.textBaseline = 'middle';
  if (p) { g.globalAlpha = o * p; const ny = tall ? bot + 44 - (bot + 44 - y) * .2 - 14 : H * .235; ink(`MOVEMENT ${NUM[n]}`, tx, tall ? y - z * .5 - 22 : ny, tall ? 15 : 17, `rgb(${GO})`, INK, 5) }
  J.forEach((s, i) => { const u = clamp((v - .14 - i * .03) / .08, 0, 1); if (!u) return; const k = 1 + 1.6 * (1 - u) ** 2; g.save(); g.translate(tx + (i - (J.length - 1) / 2) * z * 1.02, y + (i % 2 ? 3 : -3)); g.scale(k, k); g.globalAlpha = o * u; ink(s, 3, 3, z, INK, INK, z * .32); ink(s, 0, 0, z, `rgb(${c})`, INK, z * .28); ink(s, 0, 0, z, '#fff', `rgb(${c})`, z * .1); g.restore() });
  const e = ease((v - .3) / .12); if (e > 0) { let f = tall ? 21 : 22; const lim = tall ? W * .84 : W * .38; g.font = font(f); const m = g.measureText(cut.en).width; if (m > lim) f *= lim / m; const w = min(m, lim) + 26, Y = y + z * .5 + 22; g.save(); g.globalAlpha = o * e; g.translate(tx - (1 - e) * 60, Y); g.transform(1, 0, -.18, 1, 0, 0); g.fillStyle = INK; g.fillRect(-w / 2, -f * .74, w * e, f * 1.5); g.fillStyle = `rgb(${c})`; g.fillRect(-w / 2, f * .76, w * e, 3); g.font = font(f); g.fillStyle = '#fff'; g.fillText(cut.en, 0, 1); g.restore() }
  g.restore(); g.globalAlpha = 1;
}
// golden dust drifts up through the hall. No notes here: a note in this stage is always something to dodge
const noteFall = () => { if (calm) return; for (let i = 0; i < 18; i++) { const u = (T * (.05 + .05 * hs(i)) + hs(i, 1)) % 1, x = ((hs(i, 2) * (W + 40) + sin(T * .8 + i) * 14 - cam * .5) % (W + 40) + W + 40) % (W + 40) - 20, c = i % 3 ? '255,220,140' : '196,140,255', r = 1 + 1.6 * hs(i, 3), a = sin(u * PI); disc(x, H * (1.02 - u), r * 2.6, `rgba(${c},${.16 * a})`); disc(x, H * (1.02 - u), r, `rgba(${c},${.75 * a})`) } };

// ---------- the weekly boss page: intro film, outfits and a ladder of its own ----------
const wkKey = 'wk-' + WEEK.id, wkMine = () => ({ best: 0, won: 0, tries: 0, list: [], ...store.get(wkKey, {}) });
let wkWorld = null, wkOff = 0, wkN = 0, wkLast = null, wkRun = null;
function weekly() {
  M = MODES[lvl]; if (wkOpen(WEEK) && store.get('wkseen', '') !== WEEK.id) return film(); mode = 'weekly'; Snd.get('title'); Snd.music('title'); show(); $('weekly').scrollTop = 0; paintWeekly(); wkFetch();
}
function paintWeekly() {
  nextPaint();
  const open = wkOpen(WEEK), own = mine(); $('weekly').classList.toggle('shut', !open); if (!open) $('wabout').innerHTML = `${WEEK.name}'s week is over. This is the final ladder. <b>The next boss is on the way.</b>`; $('wcards').innerHTML = CARDS.filter(c => c.wk === WEEK.id).map(c => `<i class="${c.r}${own[c.id] ? '' : ' no'}" style="background-image:url(art/cards/${c.id}_s.webp)"></i>`).join('') + (open ? `<p>Each win: a Shall card, plus a bonus chance for one of his. Legendary ${WEEK.drop.legendary}%, Ultra ${WEEK.drop.ultra}%. <b>He leaves in ${wkLeft(WEEK)}</b></p>` : '<p>His cards are gone. Yours stay yours.</p>');
  const m = wkMine(), k = SKINS[skin]; $('wskin').textContent = k.n; { const h = HELP[AS.id], b = $('wsup'); b.hidden = !h || !open; if (h) { b.dataset.s = h.s; b.querySelector('i').style.backgroundImage = `url(${asFace(h)})`; b.classList.toggle('pet', !!h.pet); b.querySelector('b').textContent = h.n; b.querySelector('u').textContent = '★'.repeat(h.s); b.querySelector('span').textContent = h.d } } document.body.style.setProperty('--sk', `rgb(${k.c})`); $('wname').value = store.get('name', ''); [...$('wskins').children].forEach((b, i) => { b.classList.toggle('on', i === skin); b.setAttribute('aria-pressed', i === skin) });
  wtipPaint(); $('wbest').innerHTML = m.tries ? `Your best <b>${m.best.toLocaleString('en')}</b>${m.won ? ', boss beaten' : ''}` : ''; $('wrun').innerHTML = wkRun ? `${wkRun.w ? 'You beat him!' : 'Last run'} <b>${wkRun.s.toLocaleString('en')}</b>${wkRun.w && bonus ? `<small>Includes ${bonus.hearts.toLocaleString('en')} for hearts left and ${bonus.time.toLocaleString('en')} for speed</small>` : ''}` : ''; $('wrun').hidden = !wkRun; $('wshare').hidden = !(wkRun?.s || m.best); wkRows();
}
const wkSay = r => ({ end: r.w ? 'boss' : 'down', boss: r.b ?? WEEK.boss, place: WEEK.en, score: r.s, level: 'Maniac', hard: 'Maniac', skin: r.k ?? skin, week: 1, bg: WK });
function wkRows() {
  const box = $('wlist'), w = wkWorld, l = w ? w.rows : wkMine().list; box.innerHTML = ''; const add1 = (x, n, me) => { row(x, n, me, box); const li = box.lastChild; if (x.w) { li.children[2].insertAdjacentHTML('beforeend', '<u>Win</u>') } };
  l.slice(0, 50).forEach((x, i) => add1(x, i + 1, w ? x.me : wkLast && x.id === wkLast)); if (w && w.rank && !l.some(x => x.me)) add1({ n: store.get('name', '') || 'Shall', k: w.mine.k, s: w.mine.s, w: w.mine.w }, w.rank, 1);
  if (!l.length) { const p = document.createElement('li'); p.className = 'none'; p.textContent = wkOpen(WEEK) ? 'Nobody has played yet. Be the first on the list.' : 'Nobody is on this list.'; box.append(p) }
  $('wnote').innerHTML = w ? `<b>${w.total.toLocaleString('en')}</b> ${w.total === 1 ? 'player' : 'players'} this week, <b>${w.won.toLocaleString('en')}</b> beat him` : wkOff ? 'The world ladder is napping. These are your runs on this device.' : WORLD ? 'Loading the world ladder' : 'Your runs on this device';
}
async function wkFetch() {
  if (!WORLD) return; const n = ++wkN; try { await wkSend(); const r = await call(`/weekly?boss=${WEEK.id}&id=${me()}`); if (n !== wkN) return; wkWorld = r; wkOff = 0 } catch { if (n !== wkN) return; wkOff = 1; wkWorld = null } if (mode === 'weekly') wkRows();
}
async function wkSend() { // a run that could not be sent waits here; a win and a best score are both kept
  const q = store.get('wkunsent', null); if (!q || !WORLD) return; try { await call('/weekly', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ id: me(), ...q }) }) } catch (x) { if (x !== 400) throw x } const z = store.get('wkunsent', null); if (z && JSON.stringify(z) === JSON.stringify(q)) store.set('wkunsent', null);
}
function wkQueue(s, k, w) { const q = store.get('wkunsent', null), b = q && q.boss === WEEK.id && q.score > s ? q : { score: s, skin: k }; store.set('wkunsent', { boss: WEEK.id, name: store.get('name', '') || 'Shall', skin: b.skin, score: b.score, won: +!!(w || q && q.boss === WEEK.id && q.won) }); wkSend().catch(() => {}) }
function wkKeep(win) { // every finished run counts, won or lost
  const m = wkMine(), s = score - base, id = Date.now(); m.tries++; m.best = max(m.best, s); if (win) { m.won = max(m.won, s); m.at = m.at || id } m.list.push({ id, n: store.get('name', '') || 'Shall', s, k: skin, w: +win }); m.list.sort((a, b) => b.s - a.s); m.list = m.list.slice(0, 20); store.set(wkKey, m); wkLast = id; wkRun = { s, w: +win, k: skin, b: win ? WEEK.boss : phase === 'boss' && boss ? boss.mini ? 'piano' : WEEK.boss : 0 }; if (s > 0) wkQueue(s, skin, win); return m;
}
function wkName() { const n = tidy($('wname').value), was = store.get('name', ''); store.set('name', n); const m = wkMine(); if (n === was || !m.tries) return; for (const x of m.list) x.n = n || 'Shall'; store.set(wkKey, m); wkRows(); const t = m.list[0]; if (t && WORLD) { wkQueue(m.best, t.k, m.won > 0); wkFetch() } }
// how long his cards can still be won
const wkLeft = w => { const m = max(1, Math.ceil((Date.parse(w.ends) - Date.now()) / 6e4)), d = floor(m / 1440), h = floor(m % 1440 / 60), n = (k, s) => `${k} ${s}${k === 1 ? '' : 's'}`; return d ? n(d, 'day') + (h ? ' ' + n(h, 'hour') : '') : h ? n(h, 'hour') : n(m, 'minute') };
// the third tab of the achievements: each weekly boss with the score that beat him, and below it his own cards
function trophies() {
  const box = $('wins'), own = mine(), all = CARDS.filter(c => c.wk), k = all.filter(c => own[c.id]).length; box.innerHTML = '';
  for (const w of window.WEEKS) {
    const m = store.get('wk-' + w.id, {}), s = document.createElement('section'); s.innerHTML = '<div class="trk"><i></i><span><b></b><small></small></span><strong></strong></div><p></p><div class="own"></div>'; const [b, p, o] = s.children; b.classList.toggle('no', !m.won);
    if (m.won) b.children[0].style.backgroundImage = `url(art/face_${w.boss}.webp)`; else b.children[0].textContent = '?'; b.querySelector('b').textContent = w.name; b.querySelector('small').textContent = m.won ? `Beaten on ${new Date(m.at).toLocaleDateString('en', { month: 'long', day: 'numeric', year: 'numeric' })}` : 'Weekly boss, not beaten yet'; b.children[2].textContent = m.won ? m.won.toLocaleString('en') : '';
    p.innerHTML = wkOpen(w) ? `Bonus chance with each win: <b class="legendary">His Legendary ${w.drop.legendary}%</b> <b class="ultra">His Ultra ${w.drop.ultra}%</b><br>On top of your Shall card. ${wkLeft(w)} left.` : 'His week is over. So are these cards.';
    for (const c of all.filter(c => c.wk === w.id)) { const el = cardEl(c, own[c.id] || 0); el.onclick = () => zoom(c); o.append(el) } box.append(s)
  }
  $('acount').textContent = k ? `${k} of ${all.length} special cards found` : window.WEEKS.some(wkOpen) ? 'Beat the weekly boss to win his own cards.' : `0 of ${all.length} special cards found`;
}
// the intro film: by itself only the first time, afterwards from its button
function film() {
  const v = $('ivid'); mode = 'intro'; Snd.music(null); show(); if (!v.getAttribute('src')) v.src = WEEK.film; v.currentTime = 0; v.muted = Snd.muted; const p = v.play(); p?.catch?.(() => { if (mode !== 'intro') return; v.muted = true; v.play().catch(() => { if (mode === 'intro') $('iplay').hidden = false }) }); $('iplay').hidden = true;
}
// the trailer of the next boss: same player, another film
const NEXT = { name: 'Lily', film: 'art/weekly/lily_trailer.mp4' };
function trailer() { $('ivid').src = NEXT.film; film(); $('ivid').dataset.x = 1 }
function nextPaint() { const b = $('wnext'), w = WEEK, m = Math.max(0, Date.parse(w.ends) - Date.now()); b.hidden = w.id !== 'aday'; b.querySelector('small').textContent = m ? `She takes over in ${wkLeft(w)}.` : 'Any second now.' }
function filmEnd() { if (mode !== 'intro') return; $('ivid').pause(); if ($('ivid').dataset.x) { delete $('ivid').dataset.x; $('ivid').removeAttribute('src') } store.set('wkseen', WEEK.id); weekly() }

// ---------- controls ----------
const setTouch = t => { if (t !== touch) { touch = t; document.body.classList.toggle('touch', t); if (mode === 'play') hint() } };
const laneAt = y => { const v = y / innerHeight * H + 28; let b = 0; lanes.forEach((l, i) => { if (abs(l - v) < abs(lanes[b] - v)) b = i }); return b };
const G = $('game'), press = () => { clicks = min(2, clicks + 1) }; // presses are counted, so even the quickest click fires
// a finger anywhere on the screen: slide up or down and she jumps one level. A longer slide goes on to the next one, and turning back works at once. The old way (touch the level) can be switched on in the pause menu
let slideOn = store.get('slide', 1), sl = null; const NEAR = () => clamp(innerHeight * .055, 18, 34), FAR = () => clamp(innerHeight * .2, 64, 150);
function slide(y) {
  const z = NEAR(), go = d => { d < 0 ? goUp() : goDown(); sl.d = d; sl.at = sl.ext = y; if (!store.get('slid', 0)) { store.set('slid', 1); if (tuto > 8) $('hint').textContent = '' } };
  if (!sl.d) { if (abs(y - sl.at) >= z) go(y < sl.at ? -1 : 1); return }
  if ((y - sl.ext) * sl.d > 0) sl.ext = y; if ((sl.ext - y) * sl.d >= z) go(-sl.d); else if ((y - sl.at) * sl.d >= FAR()) go(sl.d);
}
G.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { setTouch(false); return } if (!e.buttons || mode !== 'play') return; if (slideOn) { if (sl && e.pointerId === sl.id) slide(e.clientY) } else { const l = laneAt(e.clientY); if (l !== P.want) aim(l, 1) } }); // on a computer the arrow keys do it
G.addEventListener('pointerdown', e => { const m = e.pointerType === 'mouse'; setTouch(!m); if (mode !== 'play' || m && e.button !== 0) return; if (!m) { sl = { id: e.pointerId, at: e.clientY, ext: e.clientY, d: 0 }; if (!slideOn) aim(laneAt(e.clientY), 1) } press(); held = true; if (m) try { G.setPointerCapture(e.pointerId) } catch {} e.preventDefault() });
for (const n of ['pointerup', 'pointercancel']) addEventListener(n, e => { if (sl && e.pointerId !== sl.id) return; held = false; sl = null }); // a finger leaving a round button does not stop the one that slides
const slShow = () => { $('pslide').setAttribute('aria-checked', !!slideOn); $('pslide').querySelector('b').textContent = slideOn ? 'On' : 'Off' }; $('pslide').onclick = () => { slideOn = slideOn ? 0 : 1; store.set('slide', slideOn); Snd.play('click', .5); slShow() }; slShow();
G.addEventListener('contextmenu', e => e.preventDefault());
addEventListener('keydown', e => {
  setPad(false); if (document.querySelector('dialog[open]')) return; const c = e.code; if (mode === 'talk') { if (['Space', 'Enter', 'KeyA', 'KeyD', 'ArrowRight'].includes(c) && document.activeElement !== $('skip')) { e.preventDefault(); if (!e.repeat) nextLine() } else if (c === 'Escape') endTalk(); return }
  if (!$('zoom').hidden) { if (c === 'Escape') unzoom(); return }
  if (mode === 'machine') { if (c === 'Escape') { if (mVid) mVid(true); else if (!mBusy) title() } return }
  if (mode === 'album') { if (c === 'Escape') title(); return }
  if (mode === 'guide') { const d = c === 'ArrowRight' || c === 'KeyD' ? 1 : c === 'ArrowLeft' || c === 'KeyA' ? -1 : 0; if (c === 'Escape') title(); else if (d) flip(d); return }
  if (mode === 'ladder') { if (c === 'Escape') lnext(); return }
  if (mode === 'weekly') { if (c === 'Escape') title(); return } if (mode === 'intro') { if (['Escape', 'Space', 'Enter'].includes(c) && !e.repeat) { e.preventDefault(); $('iplay').hidden ? filmEnd() : $('iplay').click() } return }
  if (mode === 'choose' && (c === 'ArrowLeft' || c === 'ArrowRight')) { setSkin((skin + (c === 'ArrowLeft' ? SKINS.length - 1 : 1)) % SKINS.length); return }
  if (c === 'Escape' || c === 'KeyP') { if (!e.repeat) mode === 'choose' ? title() : pause(mode === 'play'); return } if (mode !== 'play' || e.ctrlKey || e.metaKey) return;
  if (c === 'KeyS') { if (!e.repeat) assist() } else if (c === 'KeyA') { if (!e.repeat) skill(0) } else if (c === 'KeyD') { if (!e.repeat) skill(1) } else if (c === 'ArrowUp') { if (!e.repeat) goUp() } else if (c === 'ArrowDown') { if (!e.repeat) goDown() } else if (c === 'Space') { if (!e.repeat) press(); held = true } else return; e.preventDefault(); setTouch(false);
});
addEventListener('keyup', e => { if (e.code === 'Space') held = false });
$('s2').addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); assist() }); $('s2').addEventListener('click', e => { if (e.detail === 0) assist() });
for (const i of [0, 1]) { $('s' + i).addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); skill(i) }); $('s' + i).addEventListener('click', e => { if (e.detail === 0) skill(i) }) }
const tap = (id, f) => $(id).addEventListener('click', () => { Snd.init(); Snd.play('click', .5); f(); $(id).blur() });
const setSkin = i => { skin = i; store.set('skin', i); Snd.play('click', .5); paintChoose() };
SKINS.forEach((k, i) => { const b = document.createElement('button'); b.setAttribute('aria-label', k.n); b.innerHTML = '<i></i>'; b.firstChild.style.cssText = `background-image:url(art/${k.th || `face_sh_${k.id}.webp`})`; b.onclick = () => { Snd.init(); setSkin(i) }; $('skins').append(b) });
const newsWk = () => { const w = WEEKS[0], o = wkOpen(w); $('nwkc').innerHTML = o ? `He has 3 special cards. He leaves in <b>${wkLeft(w)}</b>.` : `${w.name}'s week is over. <b>The next boss is on the way.</b>`; $('nwkh').textContent = o ? 'New: the Weekly Boss' : 'The Weekly Boss'; $('nwkt').hidden = !o; $('nwko').textContent = o ? 'Weekly Boss' : 'Final ladder' }; tap('tfeats', () => setTab('feats')); tap('m-tix', tOpen); tap('tixx', () => $('tix').close()); tap('dopen', () => { dShow(); $('daily').showModal(); $('daily').scrollTop = 0 }); for (const b of $('dtabs').children) b.onclick = () => { dTab = b.dataset.t; Snd.play('click', .5); dShow() }; tap('dclose', () => $('daily').close()); tap('nopen', () => { newsWk(); $('news').showModal(); $('news').scrollTop = 0 }); tap('nwko', () => { $('news').close(); weekly() }); tap('nclose', () => $('news').close()); $('nvid').addEventListener('play', () => { Snd.music(null); $('nvid').muted = false }); $('news').addEventListener('close', () => { const v = $('nvid'); if (v.currentTime > 0) { v.pause(); if (mode === 'title') { Snd.get('title'); Snd.music('title') } } }); const two10 = () => !!store.get('gift10', 0) || hasSong(9); tap('sup', pickSup); tap('wsup', pickSup); [0, 1].forEach(c => $('chap').children[c].addEventListener('click', () => { if (c && !two10()) { $('chap').dataset.no = 1; Snd.play('click', .5, .7); return } delete $('chap').dataset.no; selStage = c ? 11 : min(store.get('last', 0), store.get('stage', 0)); Snd.play('click', .5); paintChoose() })); tap('m-soon', () => mSoon()); tap('soclose', () => $('soon').close()); tap('suclose', () => $('supp').close()); for (const id of ['oshare', 'lshare']) tap(id, () => sayRun && SHARE.open(sayRun)); tap('wshare', () => { const m = wkMine(), t = m.list[0]; SHARE.open(wkSay(wkRun?.s ? wkRun : { s: m.best, w: t?.w, k: t?.k })) }); tap('sopen', () => openSets()); tap('popts', () => openSets()); tap('sclose', () => $('sets').close()); tap('pon', () => { padOn = padOn ? 0 : 1; store.set('pad', padOn); if (!padOn) { padId = null; setPad(false) } paintSets() }); $('sets').addEventListener('click', e => { if (e.target === $('sets')) $('sets').close() }); $('news').addEventListener('click', e => { if (e.target === $('news')) $('news').close() }); tap('start', choose); tap('wopen', weekly); tap('wgo', () => begin(WK, true)); tap('wintro', film); tap('wbackt', title); tap('wback', weekly); tap('iskip', filmEnd); $('ivid').addEventListener('ended', filmEnd); $('ivid').addEventListener('error', filmEnd); $('iplay').addEventListener('click', () => { $('iplay').hidden = true; $('ivid').muted = Snd.muted; $('ivid').play().catch(filmEnd) }); $('wform').addEventListener('submit', e => { e.preventDefault(); $('wname').blur() }); $('wname').addEventListener('change', wkName); SKINS.forEach((k, i) => { const b = document.createElement('button'); b.type = 'button'; b.setAttribute('aria-label', k.n); b.innerHTML = '<i></i>'; b.firstChild.style.backgroundImage = `url(art/${k.th || `face_sh_${k.id}.webp`})`; b.onclick = () => { skin = i; store.set('skin', i); Snd.play('click', .5); paintWeekly() }; $('wskins').append(b) }); tap('gopen', () => guide()); tap('gback', title); tap('gprev', () => guide(gp - 1, -1)); tap('gnext', () => guide(gp + 1, 1)); { let x0 = null; $('gbook').addEventListener('touchstart', e => { x0 = [e.touches[0].clientX, e.touches[0].clientY] }, { passive: true }); $('gbook').addEventListener('touchend', e => { if (!x0) return; const t = e.changedTouches[0], dx = t.clientX - x0[0], dy = t.clientY - x0[1]; x0 = null; if (abs(dx) > 60 && abs(dx) > abs(dy) * 2) { const n = clamp(gp - Math.sign(dx), 0, gmax()); if (n !== gp) { Snd.play('click', .4); guide(n, n > gp ? 1 : -1) } } }) } tap('fight', () => begin(selStage, true)); tap('back', title); tap('cards', album); tap('ranks', () => ladder()); tap('lnext', lnext); $('lform').addEventListener('submit', e => { e.preventDefault(); $('lname').blur() }); $('lname').addEventListener('input', rename); tap('aback', () => { if (palB) { palB = 0; machine() } else title() }); tap('tpals', () => setTab('pals')); tap('wnext', trailer); tap('m-fr', () => { tab = 'pals'; palB = 1; album() }); tap('tcards', () => setTab('cards')); tap('tsongs', () => setTab('songs')); tap('twins', () => setTab('wins')); tap('pnext', prizeDone); tap('zclose', unzoom); ULTRA.sound = () => Snd.play('power', .45, 1.2); $('zoom').addEventListener('click', e => { if (e.target.id === 'zoom') unzoom() }); tap('resume', () => pause(false)); tap('quit', () => { const pt = mode === 'pause' && phase !== 'clear' ? tabLose() : ''; if (pt) note(pt); if (stage === WK && mode === 'pause' && score > base) wkKeep(phase === 'clear' && !boss?.mini); Snd.duck(0); title() }); tap('home', title); tap('bpause', () => pause(true)); tap('bmute', () => { Snd.mute(!Snd.muted); if (mode === 'play') say(W * .5, 70, Snd.muted ? 'SOUND OFF' : 'SOUND ON', '#ffe28a', 20) }); tap('tmute', () => { Snd.mute(!Snd.muted); Snd.play('click', .5) }); $('skip').addEventListener('click', e => { e.stopPropagation(); endTalk() }); $('talk').addEventListener('click', nextLine);
tap('bfull', () => { const d = document, r = d.documentElement; try { if (d.fullscreenElement || d.webkitFullscreenElement) (d.exitFullscreen || d.webkitExitFullscreen).call(d); else (r.requestFullscreen || r.webkitRequestFullscreen).call(r)?.catch?.(() => {}) } catch {} });
if (!(document.fullscreenEnabled || document.webkitFullscreenEnabled)) $('bfull').hidden = true;
addEventListener('pointerdown', () => setPad(false), true); for (const e of ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown']) addEventListener(e, () => { if (mode !== 'play' || Snd.dead || Snd.ac?.state !== 'running') Snd.init() }, true); // browsers keep a page silent until the first click or key
addEventListener('blur', () => pause(true)); document.addEventListener('visibilitychange', () => { if (document.hidden) { pause(true); if (mode === 'intro') { $('ivid').pause(); $('iplay').hidden = false } } }); addEventListener('resize', () => { resize(); if (['pause', 'over'].includes(mode)) draw() });

// ---------- account: an ID and a password, so progress follows a player to other devices ----------
// Everything is still kept on the device first. With an account it is also saved online, and joined with what other devices saved: nothing won is ever lost.
const CLOUD = WORLD.startsWith(location.origin + '/') && !!window.crypto?.subtle; document.body.classList.toggle('cloud', CLOUD);
const PREF = ['name', 'skin', 'mode', 'last', 'wkseen', 'assist'], isProg = k => /^(stage|best|cards|songs|gift10|ladder|scrap|dq|dw|feats)$|^wk-[a-z0-9]+$/.test(k) || PREF.includes(k), DEV = ['pid', 'unsent', 'wkunsent', 'friends', 'wallet', 'wview', 'wq'];
const acc = () => store.get('acc', null), accSet = o => store.set('acc', { ...acc(), ...o });
const keysOn = () => Object.keys(localStorage).filter(k => k.startsWith('shall-')).map(k => k.slice(6));
const grab = () => { const o = {}; for (const k of keysOn()) if (isProg(k)) o[k] = store.get(k, null); return o };
let accQuiet = 0, accBusy = 0, accAgain = 0, accT = 0, accHold = null, accNew = true, accState = '', accSure = 0;
const quiet = f => { accQuiet++; try { return f() } finally { accQuiet-- } };
const wipe = () => { for (const k of keysOn()) if (isProg(k) || DEV.includes(k)) localStorage.removeItem('shall-' + k); mLoad() };
const putAll = o => quiet(() => { for (const k in o) if (isProg(k) || DEV.includes(k)) store.set(k, o[k]); mLoad(1) });
const flat = v => JSON.stringify(v, (k, x) => x && typeof x === 'object' && !Array.isArray(x) ? Object.fromEntries(Object.entries(x).sort(([a], [b]) => a < b ? -1 : 1)) : x);
const num = (v, hi = 1e9) => Number.isFinite(+v) ? clamp(floor(+v), 0, hi) : 0, obj = v => v && typeof v === 'object' && !Array.isArray(v) ? v : {};
const tops = (a, b, n) => { const m = new Map; for (const x of [...Array.isArray(a) ? a : [], ...Array.isArray(b) ? b : []]) { if (!x || typeof x !== 'object') continue; const e = { id: num(x.id, 9e15), n: tidy(String(x.n ?? '')) || 'Shall', s: num(x.s), k: num(x.k, SKINS.length - 1) }; if ('w' in x) e.w = num(x.w, 1); if (!m.has(e.id)) m.set(e.id, e) } return [...m.values()].sort((p, q) => q.s - p.s || p.id - q.id).slice(0, n) };
function join(a, b) { // the better of both in everything; a's choices of name, outfit and level
  a = obj(a); b = obj(b); const o = { stage: num(max(num(a.stage), num(b.stage)), 9), best: max(num(a.best), num(b.best)), gift10: max(num(a.gift10, 1), num(b.gift10, 1)), cards: {}, songs: {}, ladder: {}, scrap: {} };
  for (const c of CARDS) { const n = max(num(obj(a.cards)[c.id], 9999), num(obj(b.cards)[c.id], 9999)); if (n) o.cards[c.id] = n; const x = min(max(0, n - 1), max(num(obj(a.scrap)[c.id], 9999), num(obj(b.scrap)[c.id], 9999))); if (x) o.scrap[c.id] = x }
  for (let i = 0; i < 21; i++) { if (obj(a.songs)[i] || obj(b.songs)[i]) o.songs[i] = 1; const l = tops(obj(a.ladder)[i], obj(b.ladder)[i], 10); if (l.length) o.ladder[i] = l }
  for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) if (/^wk-[a-z0-9]{2,16}$/.test(k)) { const x = obj(a[k]), y = obj(b[k]), at = [num(x.at, 9e15), num(y.at, 9e15)].filter(Boolean); o[k] = { best: max(num(x.best), num(y.best)), won: max(num(x.won), num(y.won)), tries: max(num(x.tries), num(y.tries)), list: tops(x.list, y.list, 20) }; if (at.length) o[k].at = min(...at) }
  for (const k of ['dq', 'dw']) { const q = mJoin(a[k], b[k]); if (q) o[k] = q } { const q = fJoin(a.feats, b.feats); if (q) o.feats = q }
  const p = k => a[k] ?? b[k]; if (p('name') != null) o.name = tidy(String(p('name'))); if (p('wkseen') != null) o.wkseen = String(p('wkseen')).slice(0, 16); if (HELP[p('assist')]) o.assist = p('assist'); o.skin = num(p('skin'), SKINS.length - 1); o.mode = p('mode') == null ? 1 : num(p('mode'), MODES.length - 1); o.last = num(p('last'), 9); return o;
}
const played = o => num(o.stage) > 0 || num(o.best) > 0 || Object.keys(obj(o.cards)).length > 0 || Object.keys(o).some(k => k.startsWith('wk-') && num(obj(o[k]).tries) > 0);
const sumUp = o => { const c = CARDS.filter(c => obj(o.cards)[c.id]).length; return `Stage ${num(o.stage, 9) + 1}, ${c} ${c === 1 ? 'card' : 'cards'}` };
function accShow() { // the page takes over what was just loaded; never in the middle of a fight
  if (mode === 'play' || mode === 'pause' || mode === 'talk' || mode === 'load' || mode === 'prize') return; skin = clamp(num(store.get('skin', 0)), 0, SKINS.length - 1); lvl = num(store.get('mode', 1), MODES.length - 1); if (mode !== 'over') M = MODES[lvl];
  if (mode === 'title') title(); else if (mode === 'choose') choose(); else if (mode === 'album') album(); else if (mode === 'weekly') { paintWeekly(); wkFetch() } else if (mode === 'machine') mPaint();
  AS.id = store.get('assist', AS.id); if (!friends().includes(AS.id)) AS.id = friends()[0]; if (typeof wal === 'function') { wv = store.get('wview', null); walSoon() }
}
const ask = async (m, p, b, o = {}) => { const t = o.token ?? acc()?.token, r = await fetch(WORLD + '/account' + p, { method: m, headers: { 'content-type': 'application/json', ...(t ? { authorization: 'Bearer ' + t } : {}) }, body: b ? JSON.stringify(b) : undefined, signal: AbortSignal.timeout(12000), keepalive: !!o.last }), j = await r.json().catch(() => ({})); return { ...j, status: r.status } };
async function keyOf(id, pw) { // slow on purpose, so that guessing is slow too; the password stays here
  const e = new TextEncoder(), k = await crypto.subtle.importKey('raw', e.encode(pw.normalize('NFKC')), 'PBKDF2', false, ['deriveBits']); return [...new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: e.encode('shallstrike|1|' + id.toLowerCase()), iterations: 310000 }, k, 256))].map(x => x.toString(16).padStart(2, '0')).join('');
}
store.on = k => { if (accQuiet || !CLOUD || !isProg(k) || !acc()) return; quiet(() => accSet({ dirty: 1 })); clearTimeout(accT); accT = setTimeout(sync, 3500) };
async function sync(pull) { // sends what is new; if another device saved in between, both are joined first
  const a0 = acc(); if (!CLOUD || !a0?.token) return; if (accBusy) { accAgain = 1; return } accBusy = 1; clearTimeout(accT); const mineStill = () => acc()?.token === a0.token;
  const meld = r => { const a = acc(), l = grab(), m = join(a.dirty ? l : r.data, a.dirty ? r.data : l); const news = flat(m) !== flat(join(l, l)); putAll(m); quiet(() => accSet({ rev: r.rev, dirty: +(flat(m) !== flat(r.data)) })); if (news) accShow() };
  try {
    accState = 'busy'; accPaint(); let r = null; if (pull) { r = await ask('GET', ''); if (!mineStill()) return; if (r.status === 200) { quiet(() => accSet({ admin: r.admin ? 1 : 0 })); meld(r) } }
    for (let i = 0; i < 5 && acc().dirty && (!r || r.status === 200 || r.status === 409); i++) { const d = join(grab(), {}), from = acc().from; r = await ask('PUT', '', { rev: acc().rev, data: d, from }); if (!mineStill()) return; if (r.status === 409) meld(r); else if (r.status === 200) quiet(() => accSet({ rev: r.rev, dirty: +(flat(join(grab(), {})) !== flat(d)), from: undefined })), from && walSoon(300) }
    if (r?.status === 401) { quiet(() => accSet({ token: '' })); accState = '' } else if (r && r.status !== 200) throw r.status; else { accState = 'ok'; quiet(() => accSet({ at: Date.now() })) }
  } catch { if (mineStill()) accState = 'off' } finally { accBusy = 0; accPaint(); if (accAgain) { accAgain = 0; sync() } }
}
function accEnter(r, add) { // the device now plays for this account
  const g = {}; for (const k of keysOn()) if (isProg(k) || DEV.includes(k)) g[k] = store.get(k, null); const back = !!acc(), had = played(g); let d = join(r.data, {});
  if (back || add) d = join(back ? g : d, back ? d : g); else { wipe(); if (had) store.set('guest', g) }
  putAll({ ...d, pid: r.pid }); quiet(() => store.set('acc', { id: r.id, token: r.token, rev: r.rev, dirty: +(flat(d) !== flat(r.data)), at: Date.now(), ...(add && g.pid && g.pid !== r.pid ? { from: g.pid, dirty: 1 } : {}) })); accHold = null; wkWorld = null; wkLast = wkRun = null; accShow(); accState = 'ok'; accPaint(); sync().finally(resend);
}
function accLeave() { wipe(); const g = store.get('guest', null); localStorage.removeItem('shall-guest'); localStorage.removeItem('shall-acc'); if (g) putAll(g); wkWorld = null; wkLast = wkRun = null; accState = ''; accShow(); accPaint() }
const accSay = (t, good) => { $('amsg').textContent = t; $('amsg').classList.toggle('good', !!good) };
const ERR = { taken: 'That ID is taken. Pick another.', wrong: 'Wrong ID or password. One more time.', 'slow down': 'Too many tries. Breathe. Come back in a minute.' }, errOf = r => ERR[r.error] || 'The server is napping. Try again in a moment.';
function accPaint() {
  const a = acc(), v = accHold ? 'aask' : a?.token ? 'ain' : 'aout'; if ($(v).hidden) $('acc').scrollTop = 0; for (const k of ['aout', 'aask', 'ain']) $(k).hidden = k !== v; $('uopen').classList.toggle('in', !!a?.token); $('uopen').setAttribute('aria-label', a?.token ? `Account, logged in as ${a.id}` : 'Account');
  $('uhead').textContent = v === 'ain' ? 'Your account' : v === 'aask' ? 'Two saves, one Shall' : 'Take me with you'; if (v === 'aout') { const w = !!a; if (w) { accNew = false; $('aid').value = a.id } $('aid').readOnly = w; $('aseg').hidden = w; $('aquit').hidden = !w; $('aint').textContent = w ? 'You got logged out. Log in and we go on. Nothing here is lost.' : 'One ID, one password, and your stages, cards and songs follow you to any device.'; $('anew').classList.toggle('on', accNew); $('aold').classList.toggle('on', !accNew); $('anew').setAttribute('aria-pressed', accNew); $('aold').setAttribute('aria-pressed', !accNew); $('apw').autocomplete = accNew ? 'new-password' : 'current-password'; $('ago').textContent = accNew ? 'Create account' : 'Log in'; $('afine').hidden = $('akeep').hidden = !accNew }
  if (v === 'aask') { $('ahere').textContent = sumUp(grab()); $('athere').textContent = sumUp(accHold.data) }
  if (v === 'ain') { $('awho').textContent = a.id; const s = (Date.now() - (a.at || 0)) / 6e4; $('aadmin').hidden = !a.admin; $('astat').textContent = accState === 'off' ? 'Not online yet. I will try again.' : accState === 'busy' ? 'Saving' : a.dirty ? 'Saving in a moment' : s < 1.5 ? 'Saved just now' : `Saved ${s < 90 ? Math.round(s) + ' minutes' : Math.round(s / 60) + ' hours'} ago`; $('ahas').textContent = sumUp(grab()) }
}
function openAcc() { accSay(''); accSure = 0; $('adel').hidden = true; $('aoutb').textContent = 'Log out'; $('apw').value = $('adpw').value = ''; accPaint(); $('acc').showModal(); $('acc').scrollTop = 0; if (acc()?.token) sync(1) }
let accWait = 0; const accRun = async f => { if (accWait) return; accWait = 1; $('acc').classList.add('wait'); try { await f() } catch { accSay(ERR.none || errOf({})) } finally { accWait = 0; $('acc').classList.remove('wait') } };
if (CLOUD) {
  tap('uopen', openAcc); tap('uclose', () => $('acc').close()); $('acc').addEventListener('mousedown', e => { if (e.target === $('acc')) $('acc').close() }); $('acc').addEventListener('close', () => { if (accHold) { ask('POST', '/out', {}, { token: accHold.token }).catch(() => {}); accHold = null } $('apw').value = $('adpw').value = '' });
  tap('anew', () => { accNew = true; accSay(''); accPaint() }); tap('aold', () => { accNew = false; accSay(''); accPaint() }); $('ashow').addEventListener('change', () => { $('apw').type = $('ashow').checked ? 'text' : 'password' });
  $('aform').addEventListener('submit', e => { e.preventDefault(); const id = $('aid').value.trim(), pw = $('apw').value; if (!/^[A-Za-z0-9_-]{3,16}$/.test(id)) return accSay('3 to 16 letters or numbers. No spaces.'); if (accNew && pw.length < 8) return accSay('At least 8 characters, please.'); if (accNew && (pw.toLowerCase().includes(id.toLowerCase()) || /^(.)\1+$|^(password|passwort|12345678|qwertyui)/i.test(pw))) return accSay('Too easy to guess. Try harder.'); if (!pw) return accSay('And the password?');
    accRun(async () => { accSay('One moment', 1); const key = await keyOf(id, pw), r = await ask('POST', accNew ? '/new' : '/in', accNew ? { id, key, pid: me(), data: join(grab(), {}) } : { id, key }, { token: '' }); if (r.status !== 200) return accSay(errOf(r)); if (!$('acc').open) { if (!accNew) ask('POST', '/out', {}, { token: r.token }).catch(() => {}); if (!accNew) return } $('apw').value = ''; accSay(''); Snd.play('power', .5);
      if (accNew) { quiet(() => { store.set('pid', r.pid); store.set('acc', { id: r.id, token: r.token, rev: r.rev, dirty: 1, at: Date.now() }) }); accState = 'ok'; accPaint(); accShow(); sync() } else if (!acc() && played(grab())) { accHold = r; accPaint() } else accEnter(r) }) });
  tap('aadd', () => accEnter(accHold, true)); tap('aonly', () => accEnter(accHold, false));
  const out = () => accRun(async () => { const a = acc(); while (accBusy) await new Promise(r => setTimeout(r, 100)); if (a.token) { await send().catch(() => {}); await wkSend().catch(() => {}); if (acc().dirty) await sync() } if (acc()?.dirty && !accSure) { accSure = 1; $(a.token ? 'aoutb' : 'aquit').textContent = 'Log out anyway'; return a.token ? ($('astat').textContent = 'Your newest progress is not online yet. Log out now and it is gone.') : accSay('Your newest progress is not online yet. Log out now and it is gone.') } if (a.token) ask('POST', '/out', {}, { token: a.token }).catch(() => {}); accLeave(); accNew = false; $('aid').value = ''; accSay('Logged out. See you.', 1); accPaint() }); tap('aoutb', out); tap('aquit', out);
  tap('adelb', () => { $('adel').hidden = !$('adel').hidden; $('adpw').value = ''; $('admsg').textContent = ''; if (!$('adel').hidden) $('adpw').focus() }); $('adel').addEventListener('submit', e => { e.preventDefault(); const pw = $('adpw').value; if (!pw) return; accRun(async () => { $('admsg').textContent = 'One moment'; const r = await ask('POST', '/gone', { key: await keyOf(acc().id, pw) }).catch(() => ({})); if (r.status !== 200) { $('admsg').textContent = r.error === 'wrong' ? 'Wrong password.' : errOf(r); return } $('adel').hidden = true; accLeave(); accNew = true; $('aid').value = ''; accSay('Account deleted. Bye.', 1); accPaint() }) });
  setInterval(() => { if (acc()?.dirty && !accBusy) sync() }, 30000); let away = 0; document.addEventListener('visibilitychange', () => { if (document.hidden) { away = Date.now(); const a = acc(); if (a?.token && a.dirty && !accBusy) ask('PUT', '', { rev: a.rev, data: join(grab(), {}), from: a.from }, { last: 1 }).catch(() => {}) } else if (Date.now() - away > 60000) sync(1) });
  addEventListener('storage', e => { if (e.key === 'shall-acc' && (JSON.parse(e.newValue || '{}')?.id || '') !== (JSON.parse(e.oldValue || '{}')?.id || '')) location.reload() }); // another tab logged in or out
}

// ---------- controller ----------
// Any controller the browser knows. In a fight: up and down, one button to fire, two for skills. In the menus it moves a yellow frame around.
const PC = !/Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent) && !(/Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1); document.body.classList.toggle('pc', PC); // computers only: phones and tablets have no Settings and ignore controllers
const KEYS = { key: { f: 'Space', 0: 'A', 1: 'D', 2: 'S', p: 'Esc' }, ps: { f: '✕', 0: '□', 1: '○', 2: '△', p: 'Options' }, xbox: { f: 'A', 0: 'X', 1: 'B', 2: 'Y', p: 'Menu' }, nin: { f: 'B', 0: 'Y', 1: 'A', 2: 'X', p: '+' } };
const PADN = { ps: 'PlayStation controller', xbox: 'Controller', nin: 'Nintendo controller' };
const padKind = id => /054c|playstation|dualsense|dualshock|^wireless controller/i.test(id) ? 'ps' : /057e|nintendo|joy-con/i.test(id) ? 'nin' : 'xbox';
let padOn = store.get('pad', 1), padLive = false, padSet = 'xbox', padId = null, padOdd = false, padNo = -1, padWas = null, padDir = '', padNext = 0, padHeld = false, padRest = false, padRoot = null, padT = 0, padSpot = {}, padScroll = null;
const keySet = () => KEYS[padLive ? padSet : 'key'];
const paintKeys = () => { const k = keySet(); document.querySelectorAll('[data-k]').forEach(e => { e.textContent = k[e.dataset.k] }) };
const setPad = (on, kind = padSet) => { if (on === padLive && kind === padSet) return; padLive = on; padSet = kind; document.body.classList.toggle('pad', on); if (on) setTouch(false); paintKeys(); if (mode === 'play') hint() };
const goUp = () => { const l = min(P.want, P.lane) - 1; aim(max(0, l), l < 0 ? 2 : 1) }, goDown = () => aim(min(2, max(P.want, P.lane) + 1), 1);
const flip = d => { if (gp + d >= 0 && gp + d <= gmax()) { Snd.play('click', .4); guide(gp + d, d) } };
function paintSets() {
  $('pon').setAttribute('aria-checked', !!padOn); $('pon').lastChild.textContent = padOn ? 'On' : 'Off'; $('sets').classList.toggle('nopad', !padOn);
  $('pst').textContent = !padOn ? 'Off. Your controller is just a paperweight now.' : padId === null ? 'Plug one in and press any button.' : padOdd ? 'Connected. Buttons mixed up? Try Chrome or Edge.' : `${PADN[padKind(padId)]} connected.`;
  const k = padId === null ? null : KEYS[padKind(padId)]; document.querySelectorAll('#sets [data-p]').forEach(e => { const n = e.dataset.p; e.innerHTML = k ? `<kbd>${k[n]}</kbd>` : `<kbd>${KEYS.ps[n]}</kbd> or <kbd>${KEYS.xbox[n]}</kbd>` });
}
const openSets = () => { paintSets(); $('sets').showModal(); $('sets').scrollTop = 0 };
const seen = e => { const r = e.getBoundingClientRect(); return r.width > 1 && r.height > 1 && getComputedStyle(e).visibility !== 'hidden' };
const spots = root => [...root.querySelectorAll('button:not(:disabled),a[href]')].filter(seen);
const mid2 = e => { const r = e.getBoundingClientRect(); return [(r.left + r.right) / 2, (r.top + r.bottom) / 2] };
function padFocus(e) {
  if (!e) return; e.focus({ preventScroll: true }); const r = e.getBoundingClientRect(), box = e.closest('dialog') || padRoot; if (r.top < 24 || r.bottom > innerHeight - 24) { const s = scroller(box); if (s) { const b = s.getBoundingClientRect(), t = max(b.top, 0) + 24, m = min(b.bottom, innerHeight) - 24; s.scrollTop += r.top < t ? r.top - t : r.bottom > m ? min(r.bottom - m, r.top - t) : 0 } }
  padSpot[padRoot.id] = [e, ...mid2(e)];
}
function padHome() { // the button she left here last time, else the one nearest to it, else the main button
  const L = spots(padRoot), s = padSpot[padRoot.id]; if (!L.length) return; if (s && L.includes(s[0])) return padFocus(s[0]);
  if (s && padT) { const d = e => { const m = mid2(e); return hypot(m[0] - s[1], m[1] - s[2]) }; return padFocus(L.reduce((a, b) => d(b) < d(a) ? b : a)) }
  padFocus(L.find(e => e.matches('.go:not(.alt)')) || L[0]);
}
const scroller = root => [root, ...root.querySelectorAll('*')].find(e => e.scrollHeight > e.clientHeight + 4 && /auto|scroll/.test(getComputedStyle(e).overflowY));
function padMove(d) {
  const a = document.activeElement, r = a.getBoundingClientRect(), v = d === 'u' || d === 'd', s = d === 'u' || d === 'l' ? -1 : 1, A = v ? [r.top, r.bottom, r.left, r.right] : [r.left, r.right, r.top, r.bottom]; let best = null, bd = 1e9;
  for (const e of spots(padRoot)) {
    if (e === a) continue; const q = e.getBoundingClientRect(), B = v ? [q.top, q.bottom, q.left, q.right] : [q.left, q.right, q.top, q.bottom], go = s > 0 ? B[0] - A[1] : A[0] - B[1]; if (go < -min(A[1] - A[0], B[1] - B[0]) * .5) continue;
    const gap = max(0, B[2] - A[3], A[2] - B[3]), off = abs(B[2] + B[3] - A[2] - A[3]) / 2; if (!v && gap > 0) continue; const w = max(0, go) + gap * 2 + off * .3; if (w < bd) { bd = w; best = e }
  }
  if (best) { padFocus(best); Snd.play('click', .2, 1.4) } else if (v) { const b = scroller(padRoot); if (b) b.scrollTop += s * 150 }
}
const goBack = () => { if (!$('zoom').hidden) unzoom(); else if (mode === 'ladder') lnext(); else if (mode === 'pause') pause(false); else if (['album', 'guide', 'weekly', 'choose', 'machine'].includes(mode)) title(); else return; Snd.play('click', .4) };
const SCREEN = { title: 'title', choose: 'choose', pause: 'paused', over: 'over', prize: 'prize', album: 'album', ladder: 'ladder', guide: 'guide', weekly: 'weekly', load: 'load', machine: 'machine' };
function pads(t, dt) {
  const off = () => { if (padHeld) held = padHeld = false; padWas = null; padDir = ''; padRest = false };
  if (!PC || !padOn || document.hidden || !document.hasFocus()) return off();
  let L = []; try { L = [...navigator.getGamepads?.() || []].filter(p => p && p.connected && p.buttons.length > 9) } catch {}
  const busy = p => p.buttons.some(b => b.pressed); let p = L.find(q => q.index === padNo); if (!p || !busy(p)) p = L.find(busy) || p || L[0];
  if ((p ? p.id : null) !== padId) { padId = p ? p.id : null; padOdd = !!p && p.mapping !== 'standard'; if ($('sets').open) paintSets() }
  if (!p) { off(); padNo = -1; if (padLive) { setPad(false); pause(true) } return } // unplugged or out of battery in a fight: wait for the player
  if (p.index !== padNo) { off(); padNo = p.index }
  const now = p.buttons.map(b => b.pressed || b.value > .5), was = padWas || now, hit = i => now[i] && !was[i], [x = 0, y = 0] = p.axes; padWas = now;
  if (abs(x) < .3 && abs(y) < .3) padRest = true; // a stick counts only after it was seen at rest, so a broken one cannot steer
  const on = d => padDir === d ? .35 : .6, play = mode === 'play', sx = padRest ? x : 0, sy = padRest ? y : 0, flat = play || abs(sy) >= abs(sx);
  const dir = now[12] ? 'u' : now[13] ? 'd' : now[14] && !play ? 'l' : now[15] && !play ? 'r' : flat && sy < -on('u') ? 'u' : flat && sy > on('d') ? 'd' : !flat && sx < -on('l') ? 'l' : !flat && sx > on('r') ? 'r' : '';
  let step1 = dir && dir !== padDir; if (step1) padNext = t + 380; else if (dir && !play && t > padNext) { step1 = true; padNext = t + 120 } padDir = dir;
  const any = now.some((v, i) => v && !was[i]), ry = p.axes[3] || 0; const first = !padLive && (any || step1); if (any || step1) { setPad(true, padKind(p.id)); if (any && !play) Snd.init(); if (first) padRoot = null }
  if (!padLive) return;
  if (play) {
    padRoot = null; if (dir && step1) dir === 'u' ? goUp() : goDown(); if (hit(0)) press(); if (now[0]) held = padHeld = true; else if (padHeld) held = padHeld = false;
    if (hit(2)) skill(0); if (hit(1)) skill(1); if (hit(3)) assist(); if (hit(9)) pause(true); return;
  }
  padHeld = false;
  if (mode === 'talk') { padRoot = null; if (hit(9)) endTalk(); else if (hit(0) || hit(1) || hit(2)) nextLine(); return }
  if (mode === 'intro') { padRoot = null; if (hit(0) || hit(1) || hit(9)) $('iplay').hidden ? filmEnd() : $('iplay').click(); return }
  const dlg = document.querySelector('dialog[open]'), root = dlg || (!$('zoom').hidden ? $('zoom') : $(SCREEN[mode])); if (!root || root.hidden) return;
  const had = root.contains(document.activeElement); let fresh = false; if (root !== padRoot) { padRoot = root; padT = 0; fresh = true; padScroll = null; if (!dlg && !had) padHome(); padNext = t + 380 }
  padT += dt; const a = document.activeElement; if (a === root || !root.contains(a) || a.disabled) padHome();
  if (first) { padT = 1; if (!had && !hit(1)) return } // the press that wakes it only shows the frame
  else if (fresh || padT < .3) return; // a button still pressed from the fight must not choose here
  if (step1) mode === 'guide' && !dlg && (dir === 'l' || dir === 'r') ? flip(dir === 'l' ? -1 : 1) : padMove(dir);
  if (abs(ry) > .25 && !padOdd) { padScroll ||= scroller(root); if (padScroll) padScroll.scrollTop += ry * dt * 1000 } else padScroll = null;
  if (hit(1)) dlg ? (dlg.close(), Snd.play('click', .4)) : goBack(); else if (hit(9) && mode === 'pause' && !dlg) pause(false); else if (hit(0) || hit(9)) { const e = document.activeElement; if (root.contains(e) && e !== root) { padSpot[root.id] = [e, ...mid2(e)]; e.click() } }
}
setInterval(() => document.body.classList.toggle('nosnd', padLive && !Snd.muted && Snd.ac?.state !== 'running' && !['play', 'talk', 'intro'].includes(mode)), 500); // some browsers keep sound off until a click

// ---------- Chapter 2 ----------
// Stages 11 to 20 (number 10 inside the game is the weekly boss). For everything that grows with the stages they count as the later ones of Chapter 1
let hush = 0; // Spada's stopwatch: while it runs, his shots hang in the air
const stopw = s => { hush = s; Snd.play('slow', .7, .8); Snd.play('click', .8, .6); kick(3); say(W * .5, H * .3, 'カチッ', '#ffe28a', 30) };
const toll = (e, l, d, n) => tel.push({ y: l, t: 0, d, kind: 'toll', from: e, go: () => { if (e.hp <= 0) return; kick(8); Snd.play('boom', .5, .6); Snd.play('power', .35, .45); show1('toll', { x: PX + 14, y: lanes[l], n }, .8); if (P.lane === l && P.hop < P.hd * .5) hurtMe('bell') } }); // a bell falls where she stands
DANGER.toll = 1;
MOVES.spada = [
  e => fan(e, 5, .85, 165, { g: 'gear' }),
  ['Stopwatch', '時よ止まれ', (e, r) => { fan(e, 7, 1.15, 175, { g: 'gear' }); later(e, .35, () => fan(e, 6, 1, 190, { g: 'gear' })); later(e, .95, () => stopw(1.15)); if (r) { later(e, 2.7, () => fan(e, 7, 1.2, 190, { g: 'gear' })); later(e, 3.3, () => stopw(1)) } }],
  e => { for (const l of but(rl())) line(l, e, .62, () => [230, 275].forEach(v => lob(e, l, v, { g: 'gear', r: 6 }))) },
  ['Ferret Heist', '白鼬の大泥棒', (e, r) => { warn('ferret', P.lane); later(e, .75, () => warn('ferret', P.lane)); later(e, 1.5, () => warn('ferret', P.lane)); later(e, .5, () => fan(e, 4, .8, 160, { g: 'gear' })); if (r) later(e, 2.2, () => { for (const l of but(rl())) warn('ferret', l) }) }],
  ['Twelve Strikes', '十二の鐘', (e, r) => { for (let i = 0; i < 12; i++) later(e, i * (r ? .44 : .52), () => toll(e, i % 4 === 3 ? rl() : P.lane, .74, i + 1)); later(e, .1, () => { e.c = max(e.c, r ? 5.6 : 6.5) }) }],
];
FORM2.spada = [
  ['Overtime', '残業の鐘', e => walk(6, k => { for (const l of but(k)) toll(e, l, .82) }, .96, e)],
  e => { ring(e, 12, { g: 'gear' }, .1); later(e, 1.5, () => stopw(.9)) },
  ['Grand Larceny', '世紀の大盗難', e => { for (let i = 0; i < 4; i++) later(e, i * .55, () => warn('ferret', i % 2 ? rl() : P.lane)); later(e, 1, () => fan(e, 5, .9, 195, { g: 'gear' })); later(e, 1.7, () => stopw(.8)) }],
  e => blink(e, 4, () => fan(e, 3, .5, 215, { g: 'gear' }), .58),
];
FORM.spada = ['Borrowed Time', '延滞の刻']; ULT.spada = ['The Thirteenth Hour', '十三時の鐘', 'xwwRx']; BASE.spada = ['bell', 'gear']; EXTRA.spada = [];
// the ferret runs through a level and takes what lies there. Catch it and it drops something
const roller = e => { const F = lanes[e.lane], y = F - 23 - (F - e.y); shadow(e.x, F + 1, 42); glow('90,235,225', e.x, y, 32, .35); if (e.k === 'ferret') pic('fer', e.x + 2, y - 27 + 1.5 * sin(e.t * 16), 62, { rot: .05 * sin(e.t * 16) }); pic('hog', e.x, y, 48 + 3 * (e.hit > 0), { rot: -e.t * 9 }); if (e.hit > 0) glow('255,255,255', e.x, y - 8, 34, .9) }; // a gear that rolls, with or without a rider
function ch2Step(dt) { ch2bStep(dt); if (stage === 13) adenStep(); if (B.bat > 0) for (const i of items) { i.chute = 0; i.l = P.lane; i.x += (PX - i.x) * min(1, dt * 5); i.y += (P.y - 26 - i.y) * min(1, dt * 5) } if (B.wolf > 0) P.er = 0; if (B.rope > (M.help ? 2.4 : 3) && boss && !boss.dying) boss.c = max(boss.c || 0, .3); if (hush > 0) hush = phase === 'boss' ? hush - dt : 0; for (const f of foes) if (f.k === 'ferret' && !f.gone) for (const i of items) if (i.l === f.lane && abs(i.x - f.x) < 26 && !i.x2) { i.x = -999; f.loot = 1; say(f.x, lanes[f.lane] - 60, 'Mine.', '#ffe28a', 15); Snd.play('click', .5, 1.6) } }
OMEN.toll = (t, q) => { const F = lanes[t.y], u = clamp((q - .5) / .5, 0, 1), y = -76 + (F + 2 + 76) * u ** 2.2, x = PX + 14; g.save(); g.globalAlpha = .28 + .5 * q; g.fillStyle = 'rgba(12,6,32,.8)'; g.beginPath(); g.ellipse(x, F, 32 * q, 5 * q, 0, 0, 7); g.fill(); ring1(x, F - 1, 34 * (1.5 - .5 * q), 2.4, 'rgba(255,226,138,.95)', .2); g.restore(); if (u > 0) { g.save(); g.globalAlpha = min(1, u * 5); for (let i = 3; i > 0; i--) pic('bell', x, y - i * 13 * u, 62, { ay: 1, a: .10 }); pic('bell', x, y, 62, { ay: 1, rot: .05 * sin(T * 26) }); g.restore() } };
DEC.bite = (f, q, b) => { const u = ease(b / .12), o = 1 - q * q, z = 92; g.globalAlpha = o; for (const s of [-1, 1]) { g.save(); g.translate(f.x, f.y); g.scale(1, s); g.translate(0, 56 * (1 - u)); for (const [w, c] of [[9, INK], [0, '#fff']]) for (let i = -3; i <= 3; i++) { const X = i * z / 6, h = (i % 2 ? 30 : 46) * (1 - abs(i) * .09); inkPoly([[X - 9, 4], [X, 4 - h * .02 - h], [X + 9, 4]], c === INK ? INK : i % 2 ? '#e9dcff' : '#fff', w ? 5 : 1.5) } g.restore() } ring1(f.x, f.y, 14 + 260 * b, 9 * (1 - q), 'rgba(200,150,255,.95)', 1); spark(f.x, f.y, calm ? 6 : 18, '215,170,255', b, 330, 4) };
DEC.toll = (f, q, b) => { const o = 1 - q * q, F = f.y; pic('bell', f.x, F + 3, 64 * (1 + .1 * max(0, 1 - b * 8)), { ay: 1, a: min(1, 2.2 - q * 2.4), rot: .16 * sin(b * 46) * (1 - q) }); for (let i = 0; i < 3; i++) { const r = 14 + (170 + 70 * i) * b; ring1(f.x, F - 26, r, 7 * (1 - q), i % 2 ? '#fff' : 'rgba(255,214,110,.95)', .55) } spark(f.x, F - 3, calm ? 5 : 12, '255,226,138', b, 240, f.n || 1); if (f.n) { g.globalAlpha = o; ink(f.n, f.x + 38, F - 56 - 16 * b, 24, '#ffe28a', INK, 7) } };
WSHOT.gear = (b, a, z) => { const fly = !(hush > 0) && !b.hang; if (fly) { g.save(); g.rotate(a + PI); comet(30, b.r * 1.3, '255,206,110', .7); g.restore() } pic('gear', 0, 0, b.r * 5.4 * z, { rot: hush > 0 ? b.y : b.t * 9 }); if (hush > 0) { g.strokeStyle = 'rgba(160,255,245,.9)'; g.lineWidth = 1.4; g.beginPath(); g.arc(0, 0, b.r * 3.3, T * 4, T * 4 + 4.6); g.stroke() } };
// his ultimate: clock faces light up along the level, then the great hand cuts through
ACT.spada = (F, L, p, b, o, s) => {
  const n = 5; g.globalAlpha = o; if (b < 0) { const q = ease(p * 1.3); g.fillStyle = `rgba(90,235,225,${.12 * q})`; g.fillRect(0, F - 56, L, 56); for (let i = 0; i < n; i++) { const u = pop(clamp(p * 2.2 - i * .24, 0, 1)); if (u > 0) pic('u_spada', L - (i + .5) * L / n, F - 28, 50 * u, { rot: -T * (3 + 5 * p) - i, a: .55 + .4 * p }) } return }
  // three giant gears roll through, one after the other
  for (let i = 0; i < n; i++) { const X = L - (i + .5) * L / n; pic('u_spada', X, F - 28, 50 + 130 * b, { rot: 5 * b + i, a: max(0, .8 - b * 3.4) }) }
  for (let i = 0; i < 3; i++) { const u = (b - i * .075) / .24; if (u <= 0 || u >= 1.05) continue; const x = L + 60 - (L + 170) * u, z = 92 - i * 12; glow('90,235,225', x, F - 36, 70, .7); for (let k = 3; k > 0; k--) pic('hog', x + k * 17, F - z * .44, z, { rot: -x * .05 - k * .4, a: .17 }); pic('hog', x, F - z * .44, z, { rot: -x * .05 }); g.save(); g.globalCompositeOperation = 'lighter'; for (let k = 0; k < 9; k++) { const v = (T * 7 + hs(k, i)) % 1; g.fillStyle = k % 3 ? `rgba(255,206,96,${1 - v})` : `rgba(150,255,245,${1 - v})`; g.beginPath(); g.ellipse(x + 26 + v * 70, F - 3 - v * 34 * hs(k, 5), 9 * (1 - v) + 2, 2, -.4 * hs(k, 5), 0, 7); g.fill() } g.restore() }
  for (let i = 0; i < 3; i++) ring1(L * (.2 + .3 * i), F - 4, 12 + 260 * b, 8 * (1 - min(1, b * 2.6)), i % 2 ? '#fff' : 'rgba(255,214,110,.95)', .22); spark(L * .5, F - 6, calm ? 6 : 22, '255,220,120', b, 420, s);
};
// drawn behind the fighters while the watch stands still
function ch2Back() { if (!(hush > 0) || phase !== 'boss') return; const a = min(1, hush * 5); g.save(); g.fillStyle = `rgba(8,40,58,${.42 * a})`; g.fillRect(-9, -9, W + 18, H + 18); pic('u_spada', W * .5, H * .47, H * 1.02, { a: .34 * a, rot: -.02 * sin(T * 40) }); g.restore() }

// ---------- Stage 13: Aden Lonestar, the star who never misses ----------
const AMY = '190,160,255', PRISM = ['255,150,190', '255,214,130', '150,245,200', '140,200,255', '205,165,255'];
const grow = (e, l, d, w = 1) => tel.push({ y: l, t: 0, d, kind: 'crys', from: e, go: () => { if (e.hp <= 0) return; kick(6); Snd.play('beam', .3, 1.9); Snd.play('boom', .35, 1.5); show1('crys', { x: PX + 12, y: lanes[l], w }, .9); if (P.lane === l && P.hop < P.hd * .5) hurtMe('crystal') } }); // crystals shoot up where she stands
DANGER.crys = 1;
MOVES.aden = [
  e => fan(e, 5, .8, 185, { g: 'arrow' }),
  ['Prism Volley', '虹晶の矢雨', (e, r) => { fan(e, 3, .72, 165, { g: 'arrow', sp: .5, r: 6 }); later(e, 1, () => fan(e, 3, .5, 175, { g: 'arrow', sp: .45, r: 6 })); if (r) later(e, 2, () => fan(e, 4, .9, 175, { g: 'arrow', sp: .45, r: 6 })) }],
  e => { for (const l of but(rl())) line(l, e, .62, () => [240, 282, 324].forEach(v => lob(e, l, v, { g: 'arrow' }))) },
  ['Ricochet Star', '跳弾の星', (e, r) => { for (let i = 0; i < (r ? 5 : 4); i++) later(e, i * .5, () => shootAt(e.x - 36, my(e), 0, { vx: -(150 + 16 * i), vy: (i % 2 ? 1 : -1) * 165, g: 'rstar', bn: 6, r: 7, c: AMY })) }],
  ['Crystal Garden', '水晶の庭', (e, r) => { for (let i = 0; i < 6; i++) later(e, i * (r ? .62 : .74), () => { grow(e, P.lane, .72); if (r && i % 2) grow(e, but(P.lane)[i % 4 >> 1], .72) }); later(e, .8, () => fan(e, 3, .6, 170, { g: 'arrow' })) }],
];
FORM2.aden = [
  ['Rainbow Rain', '七色の流星', e => { rain(e, 14, { g: 'arrow' }, .2); later(e, 1.2, () => fan(e, 4, .7, 190, { g: 'arrow' })) }],
  e => ring(e, 12, { g: 'arrow' }, .1),
  ['Never Misses', '必中の一矢', e => { for (let i = 0; i < 4; i++) later(e, i * .8, () => shootAt(e.x - 34, my(e) - 8, 150, { g: 'arrow', home: 1.15, hp: 2, r: 7, big: 1 })) }],
  ['Garden of Mirrors', '鏡晶の回廊', e => walk(6, k => { for (const l of but(k)) grow(e, l, .8) }, .92, e)],
  e => blink(e, 4, () => fan(e, 3, .5, 215, { g: 'arrow' }), .6),
];
FORM.aden = ['Brightest Star', '一等星の輝き']; ULT.aden = ['Lonestar', '孤高の星', 'xwwRx']; BASE.aden = ['arrow', 'crys', 'star13']; EXTRA.aden = [];
// his arrows split like light in a prism, his stars bounce off the top and the ground
function adenStep() { if (!eb.length) return; const add = []; for (const b of eb) { if (b.sp && b.t > b.sp) { b.sp = 0; const v = hypot(b.vx, b.vy) * 1.08, a = atan2(b.vy, b.vx); for (const o of [-.34, .34]) add.push({ ...b, vx: cos(a + o) * v, vy: sin(a + o) * v, t: 0, r: 5, hu: o < 0 ? 0 : 3 }); burst(b.x, b.y, 9, pick(PRISM), 130); show1('prism', { x: b.x, y: b.y, a }, .35); Snd.play('click', .35, 2) } if (b.bn && (b.y < lanes[0] - 62 && b.vy < 0 || b.y > lanes[2] - 8 && b.vy > 0)) { b.vy *= -1; b.bn--; burst(b.x, b.y, 8, AMY, 120); Snd.play('click', .4, 1.7) } } if (add.length) eb.push(...add) }
const rays5 = (x, y, l, a, o) => { g.save(); g.globalCompositeOperation = 'lighter'; g.translate(x, y); g.rotate(a); PRISM.forEach((c, i) => { const w = (i - 2) * 2.3, q = g.createLinearGradient(0, 0, l, 0); q.addColorStop(0, `rgba(${c},${.75 * o})`); q.addColorStop(1, `rgba(${c},0)`); g.fillStyle = q; g.beginPath(); g.moveTo(0, w * .3 - 1); g.lineTo(l, w * 2.4 - 1.5); g.lineTo(l, w * 2.4 + 1.5); g.lineTo(0, w * .3 + 1); g.fill() }); g.restore() };
WSHOT.arrow = (b, a, z) => { rays5(0, 0, 40 + b.r * 3, a + PI, .5); pic('arrow', 0, 0, b.r * (b.big ? 11 : 10) * z, { rot: a }) };
WSHOT.rstar = (b, a, z) => { rays5(0, 0, 54, a + PI, .7); glow(AMY, 0, 0, b.r * 4, .7); pic('star13', 0, 0, b.r * 6 * z, { rot: b.t * 7 }) };
DEC.prism = (f, q, b) => { for (let i = 0; i < 3; i++) rays5(f.x, f.y, 26 + 90 * b * 3, f.a + (i - 1) * .34, 1 - q); ring1(f.x, f.y, 6 + 60 * b * 2, 5 * (1 - q), '#fff', 1) };
// crystals: first a glow and small tips in the ground, then the whole bush
OMEN.crys = (t, q) => { const F = lanes[t.y], x = PX + 12; glow(AMY, x, F - 4, 46 * q, .8); g.save(); g.globalAlpha = .5 + .5 * q; ring1(x, F - 1, 36 * (1.4 - .4 * q), 2.4, `rgba(${AMY},.95)`, .2); g.restore(); if (q > .3) { const u = (q - .3) / .7; g.save(); g.beginPath(); g.rect(x - 60, F - 80, 120, 81); g.clip(); pic('crys', x + sin(T * 60) * u, F + 46 - 14 * u, 60, { ay: 1, a: .9 }); g.restore() } };
DEC.crys = (f, q, b) => { const F = f.y, up = pop(clamp(b * 7, 0, 1)), o = clamp((1 - q) * 3, 0, 1); glow(AMY, f.x, F - 26, 70, .8 * o); g.save(); g.beginPath(); g.rect(f.x - 90, F - 130, 180, 132); g.clip(); pic('crys', f.x, F + 6 + 84 * (1 - up), 86, { ay: 1, a: o }); g.restore(); ring1(f.x, F - 4, 12 + 210 * b, 8 * (1 - q), '#fff', .24); spark(f.x, F - 8, calm ? 6 : 16, '225,205,255', b, 260, 3); for (let i = 0; i < 5; i++) rays5(f.x, F - 30, 40 + 70 * b * 2, -PI / 2 + (i - 2) * .42, (1 - q) * .55) };
// his ultimate: he fires at the sky. A great star opens over the level and arrows of light fall out of it
ACT.aden = (F, L, p, b, o, s) => {
  const X = L * .5; g.globalAlpha = o; if (b < 0) { const q = ease(p * 1.3); g.fillStyle = `rgba(150,110,255,${.16 * q})`; g.fillRect(0, F - 56, L, 56); for (let i = 0; i < 7; i++) { const u = clamp(p * 2 - i * .13, 0, 1), x = L * (i + .5) / 7; if (u <= 0) continue; g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = `rgba(${PRISM[i % 5]},${.2 * u})`; g.fillRect(x - 9 * u, F - 190, 18 * u, 190); g.restore(); pic('star13', x, F - 6, 26 * pop(u), { rot: T * 3 + i, a: .9 }) } return }
  for (let i = 0; i < 11; i++) { const x = L * (i + .5) / 11 + (hs(i, s) - .5) * 18, d = hs(i, s + 2) * .2, u = (b - d) / .13; if (u < 0) continue; if (u < 1) { const y = F - 260 * (1 - u); rays5(x + 40 * (1 - u) * .5, y - 8, 130, -PI / 2 + .16, 1); pic('arrow', x + 34 * (1 - u), y - 16, 62, { rot: PI / 2 + .16 }) } else { const v = (b - d - .13), k = max(0, 1 - v * 2.6); if (k <= 0) continue; glow(PRISM[i % 5], x, F - 14, 44, k); pic('crys', x, F + 4 + 26 * (1 - pop(clamp(v * 9, 0, 1))), 40 + 22 * hs(i, 4), { ay: 1, a: min(1, k * 2) }); ring1(x, F - 3, 8 + 150 * v, 6 * k, i % 2 ? '#fff' : `rgba(${PRISM[i % 5]},.95)`, .22) } }
  spark(X, F - 6, calm ? 6 : 26, '235,220,255', b, 460, s);
};
// the emblem behind a boss who gathers strength
const UPIC = { rael: 'slash', aden: 'star13', moka: 'hoop', storm: 'fern', james: 'fire', aria: 'axe', ingil: 'u_rose', genie: 'castle', yuna: 'win' };
// ---------- Stages 12 and 14 to 20 ----------
// every blow on a level is one entry here: its picture, where it comes from (t: above, f: the floor, r: from the right along the level), size and colour
const SL = { rock: { p: 'rock', m: 't', w: 96, c: '255,130,70' }, cut: { p: 'slash', m: 'r', w: 120, c: '255,90,60' }, ribbon: { p: 'slash', m: 'r', w: 92, c: '255,70,90', n: 3 }, hoopf: { p: 'hoop', m: 'r', w: 84, c: '255,180,70', spin: 1 }, snap: { p: 'hoop', m: 'f', w: 78, c: '255,214,110' }, fern: { p: 'fern', m: 't', w: 104, c: '150,240,110' }, tree: { p: 'fern', m: 'f', w: 92, c: '200,240,90' }, hamm: { p: 'hamm', m: 't', w: 54, c: '255,150,60', rot: PI }, melt: { p: 'fire', m: 't', w: 92, c: '255,140,40', rot: -PI / 2 }, moon: { p: 'cres', m: 't', w: 60, c: '170,190,255', spin: 1 }, reap: { p: 'axe', m: 'r', w: 88, c: '190,205,255', spin: 1 }, whip: { p: 'f_whip', m: 'r', w: 190, c: '255,80,110' }, thorn: { p: 'f_vine', m: 'f', w: 120, c: '255,80,110', rot: PI / 2 }, rosed: { p: 'u_rose', m: 't', w: 88, c: '255,70,110', spin: .3 }, castle: { p: 'castle', m: 'f', w: 96, c: '255,214,120' }, ladder: { p: 'ladder', m: 'r', w: 96, c: '255,214,120' }, bass: { p: 'win', m: 't', w: 92, c: '255,90,210' }, mous: { p: 'mous', m: 't', w: 104, c: '255,120,220' }, laserp: { p: 'a_song', m: 'r', w: 170, c: '90,240,255' } };
const slam = (e, l, d, k) => tel.push({ y: l, t: 0, d, kind: 'slam', k, from: e, go: () => { if (e.hp <= 0) return; const s = SL[k]; kick(s.m === 't' ? 9 : 6); Snd.play(s.m === 'r' ? 'beam' : 'boom', s.m === 'r' ? .45 : .55, s.m === 'r' ? 1.2 : .85); show1('slam', { x: PX + 12, y: lanes[l], p: k, n: rnd(9) }, .85); if (P.lane === l && P.hop < P.hd * .5) hurtMe('blow') } });
DANGER.slam = 1;
// never taller than its own level, so the safe one stays clear to see
const fit = (p, w, h) => { const i = has(p); return i ? min(w, h * i.width / i.height) : w };
const slamPic = (s, x, y, w, o = {}) => pic(s.p, x, y, s.m === 'r' ? fit(s.p, w, 84) : s.rot === PI / 2 ? min(w, 96) : fit(s.p, w, 100), { rot: (s.rot || 0) + (s.spin ? T * 9 * s.spin : 0), ...o });
OMEN.slam = (t, q) => { const s = SL[t.k], F = lanes[t.y], x = PX + 12, u = clamp((q - .55) / .45, 0, 1); g.save(); g.globalAlpha = .3 + .5 * q; g.fillStyle = 'rgba(12,6,32,.8)'; g.beginPath(); g.ellipse(x, F, 38 * q, 5 * q, 0, 0, 7); g.fill(); ring1(x, F - 1, 40 * (1.5 - .5 * q), 2.4, `rgba(${s.c},.95)`, .2); g.restore(); if (s.m === 't' && u > 0) { const y = -90 + (F - s.w * .36 + 90) * u ** 2.1; for (let i = 3; i > 0; i--) slamPic(s, x, y - i * 14 * u, s.w, { a: .12 }); slamPic(s, x, y, s.w, { a: min(1, u * 5) }) } else if (s.m === 'f') { glow(s.c, x, F - 4, 50 * q, .8); if (u > 0) { g.save(); g.beginPath(); g.rect(x - 90, F - 90, 180, 91); g.clip(); slamPic(s, x + sin(T * 60) * u, F + s.w * .42 - 12 * u, s.w * .8, { a: .9 }); g.restore() } } else if (s.m === 'r') { glow(s.c, W - 18, F - 28, 30 + 40 * q, .7); if (u > 0) slamPic(s, W + 40 - 70 * u, F - 30, s.w, { a: u }) } };
DEC.slam = (f, q, b) => { const s = SL[f.p], F = f.y, o = clamp((1 - q) * 2.6, 0, 1);
  if (s.m === 'r') { const n = s.n || 1; for (let j = 0; j < n; j++) { const u = clamp((b - j * .07) / .26, 0, 1), x = W + 50 - (W + 190) * u; if (u <= 0 || u >= 1) continue; glow(s.c, x, F - 30, 80, .8); for (let i = 4; i > 0; i--) slamPic(s, x + i * 26, F - 30 + sin(i + j) * 4, s.w, { a: .13 }); slamPic(s, x, F - 30, s.w) } g.save(); g.globalCompositeOperation = 'lighter'; const z = g.createLinearGradient(0, F - 44, 0, F - 8); z.addColorStop(0, `rgba(${s.c},0)`); z.addColorStop(.5, `rgba(${s.c},${.55 * o})`); z.addColorStop(1, `rgba(${s.c},0)`); g.fillStyle = z; g.fillRect(0, F - 44, W, 36); g.restore(); spark(f.x, F - 20, calm ? 6 : 14, s.c, b, 300, f.n); return }
  const up = pop(clamp(b * 7, 0, 1)); glow(s.c, f.x, F - 26, 80, .8 * o); if (s.m === 'f') { g.save(); g.beginPath(); g.rect(f.x - 110, F - 150, 220, 152); g.clip(); slamPic(s, f.x, F + s.w * .5 - s.w * .92 * up, s.w, { a: o }); g.restore() } else slamPic(s, f.x, F - s.w * .36, s.w, { a: o, sx: 1 + .25 * max(0, 1 - b * 9), sy: 1 - .25 * max(0, 1 - b * 9), rot: (s.rot || 0) + (s.spin ? f.n : 0) });
  for (let i = 0; i < 2; i++) ring1(f.x, F - 4, 12 + (220 + 70 * i) * b, 8 * (1 - q), i ? '#fff' : `rgba(${s.c},.95)`, .24); spark(f.x, F - 6, calm ? 6 : 18, s.c, b, 280, f.n) };
// flying things: picture, size, turn (0: points where it flies, 1: spins)
const DART = { ember: ['slash', 5.4, 0], corn: ['corn', 5, 1], hoop: ['hoop', 5, 1], acorn: ['acorn', 5, 1], hammr: ['hamm', 3.1, 1], magma: ['fire', 6.2, 0, PI], cresc: ['cres', 3.9, 1], maxe: ['axe', 5, 1], petal: ['u_rose', 4.6, 1], dart: ['dart', 6, 0], notey: ['a_note', 4.8, 0, 0, 1], vinyl: ['w_disc', 4.6, 1], popup: ['win', 4.7, 0, 0, 1], ghostw: ['e_wolf', 4.6, 0, PI], drag: ['a_dragon', 5.4, 0, PI] };
for (const k in DART) { const [p, z0, sp, r0 = 0, up] = DART[k]; WSHOT[k] = (b, a, z) => { glow(b.c, 0, 0, b.r * 3.4, .6); g.save(); g.rotate(a + PI); comet(26 + b.r, b.r * 1.2, b.c, .6); g.restore(); if (has(p)) pic(p, 0, 0, b.r * z0 * z, { rot: up ? .2 * sin(b.t * 8) : sp ? b.t * 8 : a + r0, fy: !sp && !up && r0 === PI && abs(a) > PI / 2 }); else disc(0, 0, b.r, `rgb(${b.c})`) } }
const volley = (e, n, gap, v, w, o) => { for (let i = 0; i < n; i++) later(e, i * gap, () => aimed(e.x - 36, my(e), v, rnd(-w, w), { c: bc(e), ...o })) };
const three3 = (e, l, a, b, c, o) => line(l, e, .62, () => [a, b, c].forEach(v => lob(e, l, v, o)));
const chase = (e, n, beat, k, d = .74) => { for (let i = 0; i < n; i++) later(e, i * beat, () => slam(e, P.lane, d, k)) };
const maze = (e, n, beat, k, d = .82) => walk(n, s => { for (const l of but(s)) slam(e, l, d, k) }, beat, e);
const bang = (e, n, v, o) => { for (let i = 0; i < n; i++) later(e, i * .55, () => shootAt(e.x - 40, lanes[P.lane] - 28, v, { bk: 1, r: 8, c: bc(e), ...o })) }; // flies past and comes back from behind
let shh = 0; // Genie's silence swallows small shots
MOVES.rael = [
  e => fan(e, 5, .85, 180, { g: 'ember' }),
  ['Eclipse Draw', '日蝕居合', (e, r) => { for (let i = 0; i < (r ? 5 : 4); i++) later(e, i * .62, () => slam(e, P.lane, .58, 'cut')); later(e, 1.4, () => fan(e, 3, .5, 180, { g: 'ember' })) }],
  e => { for (const l of but(rl())) three3(e, l, 235, 275, 315, { g: 'ember' }) },
  ['Falling Mountain', '山崩し', (e, r) => { chase(e, r ? 6 : 5, .68, 'rock'); later(e, .5, () => fan(e, 4, .8, 160, { g: 'ember' })) }],
  ['Red Ribbon Storm', '紅帯乱舞', (e, r) => maze(e, r ? 5 : 4, .95, 'ribbon', .8)],
];
FORM2.rael = [['Black Sun', '黒陽', e => { ring(e, 12, { g: 'ember' }, .1); later(e, 1, () => slam(e, P.lane, .7, 'cut')) }], e => blink(e, 4, () => slam(e, P.lane, .5, 'cut'), .66), ['Where Is My Sword', '我が剣は何処', e => { maze(e, 6, .84, 'rock', .76) }], e => { behind(e, P.lane, { g: 'ember' }); later(e, .5, () => fan(e, 6, 1, 190, { g: 'ember' })) }];
MOVES.moka = [
  e => fan(e, 6, 1, 170, { g: 'corn' }),
  ['Ring of Fire', '火の輪くぐり', (e, r) => { for (let i = 0; i < (r ? 5 : 4); i++) later(e, i * .72, () => slam(e, P.lane, .72, 'hoopf')); later(e, 1, () => fan(e, 4, .8, 150, { g: 'corn' })) }],
  e => volley(e, 7, .16, 195, .16, { g: 'corn' }),
  ['Golden Orchestra', '黄金楽団', (e, r) => { for (let i = 0; i < (r ? 16 : 12); i++) later(e, i * .22, () => lob(e, [0, 1, 2, 1][i % 4], 165, { g: i % 2 ? 'notey' : 'vinyl', wave: 8 })) }],
  ['Tightrope', '綱渡り', (e, r) => maze(e, r ? 5 : 4, .95, 'snap')],
];
FORM2.moka = [['Encore!', 'アンコール', e => { rain(e, 14, { g: 'corn' }, .18); later(e, 1, () => fan(e, 5, .8, 185, { g: 'corn' })) }], e => ring(e, 12, { g: 'hoop' }, .1), ['Four Hundred Buckets', '四百杯のツケ', e => { for (let i = 0; i < 4; i++) later(e, i * .6, () => fan(e, 5, .7 + i * .12, 175, { g: 'corn' })); later(e, 1.2, () => slam(e, P.lane, .72, 'hoopf')) }], e => blink(e, 4, () => fan(e, 3, .5, 205, { g: 'corn' }), .6)];
MOVES.storm = [
  e => fan(e, 5, .9, 170, { g: 'acorn' }),
  ['Say Hi, Sheila', 'シーラにご挨拶', (e, r) => { chase(e, r ? 6 : 5, .66, 'fern') }],
  e => volley(e, 6, .18, 200, .2, { g: 'acorn' }),
  ['Acorn Bomb', '黄金どんぐり', (e, r) => { for (let i = 0; i < (r ? 5 : 4); i++) later(e, i * .8, () => { const l = P.lane; lob(e, l, 260, { g: 'acorn', r: 7 }); later(e, .5, () => slam(e, l, .8, 'tree')) }) }],
  ['Jungle Gym', '密林遊戯', (e, r) => blink(e, r ? 5 : 4, () => fan(e, 3, .45, 205, { g: 'acorn' }), .66)],
];
FORM2.storm = [['Overgrowth', '大繁茂', e => maze(e, 6, .88, 'tree')], e => ring(e, 12, { g: 'acorn' }, .1), ['Water Me', '水をください', e => { rain(e, 12, { g: 'acorn' }, .2); chase(e, 4, .8, 'fern') }], e => { behind(e, P.lane, { g: 'acorn' }); later(e, .5, () => fan(e, 5, .9, 190, { g: 'acorn' })) }];
MOVES.james = [
  e => fan(e, 5, .85, 178, { g: 'magma' }),
  ['Hammer Time', '鉄槌の時間', (e, r) => { for (let i = 0; i < (r ? 5 : 4); i++) later(e, i * .8, () => { const l = P.lane; slam(e, l, .74, 'hamm'); later(e, .9, () => lob(e, l, 300, { g: 'hammr', r: 7 })) }) }],
  e => { for (const l of but(rl())) three3(e, l, 230, 270, 310, { g: 'magma' }) },
  ['Kilt Cyclone', '格子旋風', (e, r) => blink(e, r ? 5 : 4, i => { fan(e, 4, 1.1, 170, { g: 'magma' }) }, .74)],
  ['Hot Metal', '灼熱の滴', (e, r) => maze(e, r ? 5 : 4, .95, 'melt')],
];
FORM2.james = [['Indoor Voice', '室内用の声', e => { ring(e, 12, { g: 'magma' }, .1); later(e, 1.1, () => slam(e, P.lane, .7, 'hamm')) }], e => chase(e, 5, .6, 'melt', .7), ['Gran’s Tartan', '祖母の格子縞', e => { walls(e, 4, .8, { g: 'magma' }); later(e, 3.4, () => slam(e, P.lane, .72, 'hamm')) }], e => { for (let i = 0; i < 4; i++) later(e, i * .5, () => shootAt(e.x - 34, my(e), 0, { vx: -(160 + 14 * i), vy: (i % 2 ? 1 : -1) * 150, g: 'hammr', bn: 5, r: 7, c: bc(e) })) }];
MOVES.aria = [
  e => fan(e, 5, .85, 180, { g: 'cresc' }),
  ['Crescent Reap', '三日月狩り', (e, r) => { bang(e, r ? 4 : 3, 250, { g: 'maxe' }); later(e, 1.1, () => fan(e, 3, .5, 170, { g: 'cresc' })) }],
  e => volley(e, 6, .17, 205, .15, { g: 'cresc' }),
  ['Biscuit, Fetch', 'ビスケット、取ってこい', (e, r) => { for (let i = 0; i < (r ? 5 : 4); i++) later(e, i * .72, () => sweep(P.lane, e, 'biscuit')) }],
  ['Moonfall', '月落とし', (e, r) => { chase(e, r ? 6 : 5, .68, 'moon'); later(e, .7, () => fan(e, 3, .5, 165, { g: 'cresc' })) }],
];
WSHOT.biscuit = (b, a, z) => { glow('170,200,255', 0, 0, 60, .8); for (let i = 3; i > 0; i--) pic('biscuit', i * 14, 0, 92, { a: .14 }); pic('biscuit', 0, -3 * abs(sin(b.t * 11)), 92, { rot: .07 * sin(b.t * 11) }) };
FORM2.aria = [['Full Moon', '満月の夜', e => { ring(e, 12, { g: 'cresc' }, .1); later(e, 1, () => sweep(P.lane, e, 'biscuit')) }], e => maze(e, 5, .88, 'reap', .78), ['Nobody Says Who', '月を割ったのは誰', e => { rain(e, 14, { g: 'cresc' }, .2); chase(e, 3, 1, 'moon') }], e => blink(e, 4, () => bang(e, 1, 270, { g: 'maxe' }), .66)];
MOVES.ingil = [
  e => fan(e, 5, .85, 175, { g: 'petal' }),
  ['Thorn Whip', '荊の鞭', (e, r) => maze(e, r ? 5 : 4, .92, 'whip', .8)],
  e => { for (const l of but(rl())) three3(e, l, 230, 272, 314, { g: 'petal' }) },
  ['Rose Rain', '薔薇の雨', (e, r) => { rain(e, r ? 18 : 14, { g: 'petal' }, .17); later(e, 1.4, () => fan(e, 5, .9, 180, { g: 'petal' })) }],
  ['Bell Tower Drop', '鐘楼落とし', (e, r) => { for (let i = 0; i < (r ? 5 : 4); i++) later(e, i * .8, () => toll(e, P.lane, .8, 0)); later(e, 1, () => fan(e, 3, .5, 170, { g: 'petal' })) }],
];
FORM2.ingil = [['Garden Gate', '閉ざされた庭園', e => maze(e, 6, .86, 'thorn', .8)], e => ring(e, 12, { g: 'petal' }, .1), ['Permanent Marker', '消えない落書き', e => { for (let i = 0; i < 4; i++) later(e, i * .8, () => shootAt(e.x - 34, my(e) - 8, 150, { g: 'petal', home: 1.1, hp: 2, r: 7 })) }], e => { chase(e, 4, .66, 'rosed', .72); later(e, .4, () => fan(e, 4, .7, 180, { g: 'petal' })) }];
MOVES.genie = [
  e => fan(e, 5, .85, 185, { g: 'dart' }),
  ['Quiet, Please', '館内はお静かに', (e, r) => { shh = r ? 2.2 : 1.7; Snd.play('slow', .7, 1.2); say(W * .56, H * .3, 'しーっ！', '#ffe9a8', 30); later(e, .5, () => fan(e, 6, 1, 165, { g: 'dart' })); later(e, 1.4, () => fan(e, 5, .8, 175, { g: 'dart' })) }],
  e => volley(e, 7, .15, 215, .14, { g: 'dart' }),
  ['Pop-Up Castle', '飛び出す城', (e, r) => maze(e, r ? 5 : 4, .95, 'castle')],
  ['Rolling Ladder', '暴走はしご', (e, r) => { for (let i = 0; i < (r ? 6 : 5); i++) later(e, i * .6, () => slam(e, P.lane, .66, 'ladder')) }],
];
FORM2.genie = [['Ten Years Late', '十年の延滞料', e => { ring(e, 13, { g: 'dart' }, .09); later(e, 1.2, () => slam(e, P.lane, .72, 'castle')) }], e => blink(e, 4, () => fan(e, 4, .6, 200, { g: 'dart' }), .62), ['Bad Chapters', '没になった章', e => { shh = 1.5; walls(e, 5, .78, { g: 'dart' }) }], e => { rain(e, 12, { g: 'dart' }, .18); chase(e, 3, .9, 'ladder', .7) }];
MOVES.yuna = [
  e => fan(e, 6, 1, 185, { g: 'notey' }),
  ['Forced Update', '強制更新', (e, r) => maze(e, r ? 7 : 6, .8, 'bass', .74)],
  e => volley(e, 8, .14, 215, .16, { g: 'popup' }),
  ['Laser Show', '光線演舞', (e, r) => { let l = P.lane; for (let i = 0; i < (r ? 8 : 6); i++) { const k = l; later(e, i * .46, () => laser(k, e, .62, .26, i % 2 ? '255,90,210' : '90,240,255')); l = (l + 1 + (rnd(2) | 0)) % 3 } }],
  ['Undo', '巻き戻し', (e, r) => { fan(e, 6, 1, 180, { g: 'popup' }); later(e, 1, () => behind(e, P.lane, { g: 'popup' })); later(e, 1.9, () => behind(e, P.lane, { g: 'popup' })); if (r) later(e, 2.7, () => bang(e, 2, 260, { g: 'popup' })) }],
];
FORM2.yuna = [['Last Bus', '最終バス', e => { for (let i = 0; i < 5; i++) later(e, i * .56, () => slam(e, P.lane, .58, 'laserp')); later(e, 1.2, () => fan(e, 5, .8, 195, { g: 'notey' })) }], e => ring(e, 14, { g: 'popup' }, .08), ['Give Back My Headphones', 'ヘッドホン返せ', e => { maze(e, 6, .78, 'mous', .74) }], e => blink(e, 5, () => fan(e, 4, .6, 215, { g: 'notey' }), .56), ['Remix', 'リミックス', e => { bang(e, 3, 270, { g: 'popup' }); later(e, 1.4, () => rain(e, 12, { g: 'notey' }, .16)) }]];
Object.assign(FORM, { rael: ['Eclipse Armour', '蝕の鎧'], moka: ['Second Act', '第二幕開演'], storm: ['Sheila Wakes', 'シーラ覚醒'], james: ['Forge Heart', '炉心点火'], aria: ['Silver Hour', '銀の刻'], ingil: ['Behind the Mask', '仮面の裏'], genie: ['Forbidden Shelf', '禁書の棚'], yuna: ['Debug Mode', '最終形態'] });
Object.assign(ULT, { rael: ['Heaven, Sliced', '天断', 'wwRx'], moka: ['The Grand Finale', '大団円', 'xwx'], storm: ['Sheila Is Hungry', 'シーラは空腹', 'cxwx'], james: ['Wake the Titan', '巨神覚醒', 'rRx'], aria: ['Lights Out, Moon', '月蝕三閃', 'wRwx'], ingil: ['The Last Rose', '最後の薔薇', 'wxwx'], genie: ['Chapter One, The Dragon', '第一章・竜', 'cxRx'], yuna: ['Final Build', '最終版公開', 'wwRxwx'] });
for (const k of ['rael', 'moka', 'storm', 'james', 'aria', 'ingil', 'genie', 'yuna']) EXTRA[k] = [];
Object.assign(BASE, { rael: ['rock', 'slash'], moka: ['hoop', 'corn', 'w_disc', 'a_note', 'fwork'], storm: ['fern', 'acorn'], james: ['hamm', 'fire'], aria: ['cres', 'axe', 'biscuit'], ingil: ['f_vine', 'f_whip', 'u_rose', 'bell'], genie: ['castle', 'ladder', 'dart', 'a_dragon', 'ink'], yuna: ['win', 'a_note', 'a_song', 'mous'] });
// the last skills, by kind: f = things fall all along the level, r = something huge races through, u = it grows out of the floor, s = one giant blow
const UL = { rael: ['r', 'slash', 210, '255,80,50', 5], moka: ['f', 'fwork', 96, '255,190,90', 9], storm: ['u', 'fern', 82, '150,240,110', 7], james: ['f', 'hamm', 62, '255,140,50', 5, 0, PI], aria: ['r', 'axe', 130, '180,200,255', 3, 1], ingil: ['u', 'f_vine', 84, '255,70,110', 9, 0, PI / 2], genie: ['r', 'ink', 270, '255,214,110', 1], yuna: ['f', 'mous', 112, '255,110,220', 5, 0, 1e-3] };
for (const k in UL) { const [m, p0, z, c, n = 1, sp = 0, r0 = 0] = UL[k]; ACT[k] = (F, L, p, b, o, s) => { const P0 = has(p0) ? p0 : k === 'moka' ? 'flare' : k === 'genie' ? 'a_dragon' : p0; g.globalAlpha = o;
  if (b < 0) { const q = ease(p * 1.3); g.fillStyle = `rgba(${c},${.15 * q})`; g.fillRect(0, F - 56, L, 56); for (let i = 0; i < 6; i++) { const u = pop(clamp(p * 2.2 - i * .2, 0, 1)), x = L * (i + .5) / 6; if (u > 0) { glow(c, x, F - 26, 34 * u, .5); ring1(x, F - 3, 24 * u * (1.3 - .3 * p), 2.2, `rgba(${c},.9)`, .22) } } if (m === 's') { const y = F - 250 + 40 * sin(p * 3); pic(P0, L * .5, y - 40 * p, z, { a: q, rot: r0 - .25 * p }) } return }
  if (m === 's') { const u = clamp(b / .1, 0, 1), hh = z * .34 * (has(P0) ? max(1, has(P0).height / has(P0).width) : 1), y = F - 250 + (250 - hh) * u * u, k2 = max(0, 1 - max(0, b - .5) * 3); for (let i = 3; i > 0 && u < 1; i--) pic(P0, L * .5, y - i * 26, z, { a: .14 }); pic(P0, L * .5, y, z, { a: k2, sx: 1 + .16 * max(0, 1 - abs(b - .13) * 14), sy: 1 - .16 * max(0, 1 - abs(b - .13) * 14) }); if (u >= 1) for (let i = 0; i < 4; i++) ring1(L * .5, F - 4, 20 + (420 - i * 70) * (b - .1), 9 * max(0, 1 - (b - .1) * 2.2), i % 2 ? '#fff' : `rgba(${c},.95)`, .2) }
  const zz = fit(P0, z, 104);
  if (m === 'r') for (let i = 0; i < n; i++) { const u = (b - i * (n > 3 ? .062 : .1)) / .3; if (u <= 0 || u >= 1) continue; const x = L + 120 - (L + 300) * u; glow(c, x, F - 34, 80, .8); for (let j = 4; j > 0; j--) pic(P0, x + j * 30, F - 34 + 5 * sin(j + T * 9), zz, { a: .13, rot: r0 + (sp ? -x * .03 - j : 0) }); pic(P0, x, F - 34, zz, { rot: r0 + (sp ? -x * .03 : .04 * sin(T * 20)) }) }
  if (m === 'f' || m === 'u') for (let i = 0; i < n; i++) { const x = L * (i + .5) / n + (hs(i, s) - .5) * 16, d = hs(i, s + 2) * .16, v = b - d; if (v <= 0) continue; const w = z * (.85 + .25 * hs(i, 4)), k2 = clamp((1 - v * 2.1) * 2.4, 0, 1); if (k2 <= 0) continue; glow(c, x, F - 26, 60, .7 * k2); if (m === 'f') { const u = min(1, v / .1), y = F - 230 * (1 - u) - w * .34; pic(P0, x, y, w * (u < 1 ? .4 : .5 + .38 * pop(clamp((v - .1) * 7, 0, 1))), { a: k2, rot: r0 || hs(i, 6) * 3 }) } else { const u = pop(clamp(v * 7, 0, 1)); g.save(); g.beginPath(); g.rect(x - 90, F - 170, 180, 172); g.clip(); pic(P0, x, F + w * .5 - w * .95 * u, w, { a: k2, rot: r0 }); g.restore() } ring1(x, F - 3, 8 + 170 * v, 6 * k2, i % 2 ? '#fff' : `rgba(${c},.95)`, .22) }
  if (m === 'r') { const z2 = g.createLinearGradient(0, F - 56, 0, F); z2.addColorStop(0, `rgba(${c},0)`); z2.addColorStop(.5, `rgba(${c},${.5 * max(0, 1 - b * 1.8)})`); z2.addColorStop(1, `rgba(${c},0)`); g.fillStyle = z2; g.fillRect(0, F - 56, L, 56) } spark(L * .5, F - 6, calm ? 6 : 24, c, b, 460, s) } }
// what those shots need each moment
function ch2bStep(dt) { for (const b of eb) { if (b.bk && b.x < 22) { b.bk = 0; b.vx = 235 * bv(); b.vy = 0; b.y = lanes[P.lane] - 28; b.y0 = b.y; burst(b.x, b.y, 8, b.c, 130); Snd.play('jump', .3, 1.4) } else if (b.bn && stage !== 13 && (b.y < lanes[0] - 62 && b.vy < 0 || b.y > lanes[2] - 8 && b.vy > 0)) { b.vy *= -1; b.bn--; burst(b.x, b.y, 8, b.c, 120) } } if (shh > 0) { shh = phase === 'boss' ? shh - dt : 0; for (const s of bul) if (!s.big && s.x > W * .55) { burst(s.x, s.y, 2, '255,233,168', 40); s.x = W + 999 } } }
function ch2bBack() { if (!(shh > 0) || phase !== 'boss') return; const a = min(1, shh * 4); g.save(); for (let i = 0; i < 5; i++) { const r = ((T * 1.2 + i / 5) % 1); g.strokeStyle = `rgba(255,233,168,${.55 * a * (1 - r)})`; g.lineWidth = 3; g.beginPath(); g.arc(W * .86, H * .5, 40 + r * W * .42, PI * .6, PI * 1.4); g.stroke() } const z = g.createLinearGradient(W * .5, 0, W * .62, 0); z.addColorStop(0, 'rgba(255,226,150,0)'); z.addColorStop(1, `rgba(255,226,150,${.16 * a})`); g.fillStyle = z; g.fillRect(W * .5, 0, W * .5, H); g.restore() }
// ---------- Chapter 2: attacks that fill a whole level ----------
// a level is announced, then the boss's own painted storm stands on it for a while. There is always a level without one
const flood = (e, l, d, hold) => tel.push({ y: l, t: 0, d, kind: 'zwarn', from: e, k: e.k, n: rnd(9), go: () => { if (e.hp <= 0) return; kick(5); Snd.play('boom', .42, 1.1); Snd.play('beam', .22, .7); tel.push({ y: l, t: 0, d: hold, kind: 'zone', from: e, k: e.k, n: rnd(9) }) } });
DANGER.zwarn = 1; EARLY.zwarn = 1;
const ZC = { spada: ['90,235,225', '255,206,110'], rael: ['255,80,50', '255,190,90'], aden: ['180,130,255', '235,220,255'], moka: ['255,170,60', '255,90,140'], storm: ['120,230,90', '230,255,150'], james: ['255,130,40', '255,230,140'], aria: ['130,165,255', '235,242,255'], ingil: ['255,60,100', '120,220,110'], genie: ['255,205,90', '255,248,215'], yuna: ['255,80,205', '90,240,255'] };
// the four patterns. tide: two levels at once, the safe one moves a step each time. surge: level by level, down and up again. flipZ: outside, middle, outside, middle. stay: the top or bottom level is closed for long while blows chase her on the other two
// a boss waits until his own storm is over before the next skill, so two of them never leave her without a safe level
const busy = (e, s) => { e.c = max(e.c, s) };
const tide = (e, n, beat = 1.3, hold = .8) => { busy(e, n * beat + 1.1); walk(n, s => { for (const l of but(s)) flood(e, l, .8, hold) }, beat, e) };
const surge = (e, n, beat = .62, hold = .5) => { busy(e, n * beat + 1.1); const o = pick([[0, 1, 2, 1], [2, 1, 0, 1]]); for (let i = 0; i < n; i++) later(e, i * beat, () => flood(e, o[i % 4], .78, hold)) };
const flipZ = (e, n, beat = 1.2, hold = .62) => { busy(e, n * beat + 1.1); const f = P.lane === 1 ? 0 : 1; for (let i = 0; i < n; i++) later(e, i * beat, () => { for (const l of (i + f) % 2 ? [1] : [0, 2]) flood(e, l, .8, hold) }) };
const stay = (e, hold, k, n, beat = .8) => { busy(e, hold + 1.4); const l = P.lane === 1 ? pick([0, 2]) : P.lane; flood(e, l, .95, hold); for (let i = 0; i < n; i++) later(e, 1.5 + i * beat, () => slam(e, P.lane === l ? 1 : P.lane, .74, k)) };
MOVES.spada[2] = ['Rush Hour', '退勤ラッシュ', (e, r) => { surge(e, r ? 9 : 7); later(e, 1.6, () => fan(e, 3, .5, 165, { g: 'gear' })) }];
FORM2.spada[1] = ['The Great Pendulum', '大振り子', e => flipZ(e, 5, 1.12)];
MOVES.rael[2] = ['Sea of Embers', '火の海', (e, r) => stay(e, r ? 4.6 : 3.8, 'cut', r ? 5 : 4, .74)];
FORM2.rael[1] = ['Black Dawn', '黒き暁', e => tide(e, 5, 1.22)];
MOVES.aden[2] = ['Prism Field', '虹晶原', (e, r) => tide(e, r ? 5 : 4)];
FORM2.aden[1] = ['Falling Aurora', '極光落とし', e => { surge(e, 9, .56, .46); later(e, 2, () => fan(e, 4, .7, 175, { g: 'arrow' })) }];
MOVES.moka[2] = ['Stage on Fire', '炎上舞台', (e, r) => flipZ(e, r ? 5 : 4)];
FORM2.moka[1] = ['Curtain Call', '終幕', e => { tide(e, 5, 1.2); later(e, 7.2, () => fan(e, 5, .9, 175, { g: 'corn' })) }];
MOVES.storm[2] = ['Sheila Stretches', 'シーラの背伸び', (e, r) => stay(e, r ? 4.6 : 3.8, 'fern', r ? 5 : 4)];
FORM2.storm[1] = ['Jungle Flood', '緑の洪水', e => surge(e, 10, .56, .48)];
MOVES.james[2] = ['Oops, Lava', '溶鉄流し', (e, r) => { surge(e, r ? 9 : 7); later(e, 1.8, () => fan(e, 3, .5, 160, { g: 'magma' })) }];
FORM2.james[1] = ['Forge Floor', '灼熱の床', e => stay(e, 5, 'hamm', 5)];
MOVES.aria[2] = ['High Tide', '月の大潮', (e, r) => tide(e, r ? 5 : 4)];
FORM2.aria[1] = ['Phases of the Moon', '月の満ち欠け', e => flipZ(e, 6, 1.1)];
MOVES.ingil[2] = ['Overgrown', '荊の園', (e, r) => stay(e, r ? 4.8 : 4, 'thorn', r ? 5 : 4)];
FORM2.ingil[1] = ['Bed of Roses', '薔薇の絨毯', e => { tide(e, 5, 1.2); later(e, 7.2, () => rain(e, 7, { g: 'petal' }, .18)) }];
MOVES.genie[2] = ['Turn the Page', '頁をめくる', (e, r) => flipZ(e, r ? 6 : 5, 1.15)];
FORM2.genie[1] = ['Paper Storm', '紙の嵐', e => { surge(e, 10, .54, .48); later(e, 2, () => fan(e, 4, .7, 185, { g: 'dart' })) }];
MOVES.yuna[2] = ['Four on the Floor', '四つ打ち', (e, r) => flipZ(e, r ? 7 : 6, 1.0, .5)];
FORM2.yuna[1] = ['Bass Flood', '重低音の洪水', e => { tide(e, 6, 1.12, .72); later(e, 7.9, () => fan(e, 5, .8, 190, { g: 'notey' })) }];
for (const k in ZC) BASE[k] = [...new Set([...BASE[k], 'z_' + k])];
// the picture along a level. h: height, up: how far it has risen (0 to 1), off: where it starts, x0 to x1: which part of the level
const strip = (k, F, h, up, a, off = 0, x0 = -9, x1 = W + 9, fx = 0) => { const im = has('z_' + k); if (!im || up <= 0 || a <= 0) return; const w = h * im.width / im.height, y = F + 3 - h * up; g.save(); g.beginPath(); g.rect(x0, F - h - 4, x1 - x0, h + 7); g.clip(); g.globalAlpha = a; for (let x = x0 - ((off % w) + w) % w; x < x1; x += w - .5) { if (fx) { g.save(); g.translate(x + w, y); g.scale(-1, 1); g.drawImage(im, 0, 0, w, h); g.restore() } else g.drawImage(im, x, y, w, h) } g.restore() };
// light rising from the floor, brightest where the feet are
const litZ = (F, c, a, h = 74, x0 = -9, x1 = W + 9) => { const z = g.createLinearGradient(0, F - h, 0, F + 4); z.addColorStop(0, `rgba(${c},0)`); z.addColorStop(1, `rgba(${c},${a})`); g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = z; g.fillRect(x0, F - h, x1 - x0, h + 4); g.restore() };
const motes = (F, c, c2, n, a, s, x1 = W) => { g.save(); g.globalCompositeOperation = 'lighter'; for (let i = 0; i < n; i++) { const u = (T * (.7 + .7 * hs(i, s)) + hs(i, 3)) % 1, x = hs(i, 5) * x1 + sin(u * 7 + i) * 7, y = F - 4 - u * (58 + 22 * hs(i, 7)), z = (1.2 + 1.8 * hs(i, 9)) * (1 - u); g.fillStyle = `rgba(${i % 3 ? c : c2},${a * (1 - u)})`; g.beginPath(); g.arc(x, y, z, 0, 7); g.fill() } g.restore() };
OMEN.zwarn = (t, q) => { const F = lanes[t.y], [c, c2] = ZC[t.k], u = ease(min(1, q * 1.4)); litZ(F, c, .34 * u, 60); strip(t.k, F, 82, .10 + .13 * q + .012 * sin(T * 34), .55 + .45 * q, t.n * 60 + T * 16); motes(F, c, c2, calm ? 5 : 12, .8 * u, t.n); g.save(); g.globalCompositeOperation = 'lighter'; const X = W * u, z = g.createLinearGradient(W - X, 0, W, 0); z.addColorStop(0, `rgba(${c2},0)`); z.addColorStop(.12, `rgba(${c2},.9)`); z.addColorStop(1, `rgba(${c},.5)`); g.fillStyle = z; g.fillRect(W - X, F - 1.5, X, 3); g.restore() };
OMEN.zone = (t, q) => { const F = lanes[t.y], [c, c2] = ZC[t.k], up = pop(clamp(t.t * 8, 0, 1)) * (t.t < .4 ? 1 : 1 + .02 * sin(T * 9)), end = clamp((t.d - t.t) * 6, 0, 1), o = end; litZ(F, c, .55 * o, 84); strip(t.k, F, 90, min(1, up * .94) * (.25 + .75 * end), .5 * o, t.n * 90 - T * 34, -9, W + 9, 1); strip(t.k, F, 80, min(1.02, up) * (.2 + .8 * end), o, t.n * 60 + T * 46); if (t.t < .22) litZ(F, c2, .8 * (1 - t.t / .22), 88); motes(F, c, c2, calm ? 8 : 24, o, t.n + 2); litZ(F, c2, .22 * o, 14) };
// a blow on one spot tears the same storm out of the floor around it
const tear = (k, x, F, b, o) => { const im = has('z_' + k); if (!im || o <= 0) return; const z = 136, h = 64, n = 54, d = 2 * z / n, w = h * im.width / im.height, q = im.width / w, up = pop(clamp(b * 8, 0, 1)) * (1 - .7 * clamp((b - .35) * 2.4, 0, 1)); g.save(); g.globalAlpha = o * .95; for (let i = 0; i < n; i++) { const X = x - z + i * d, u = abs(X + d / 2 - x) / z, t = h * up * (.5 + .5 * cos(PI * min(1, u))) ** .85, a = min((((x * .7 + i * d) % w) + w) % w * q, im.width - d * q); if (t > .5) g.drawImage(im, a, 0, d * q, im.height, X, F + 3 - t, d + .4, t) } g.restore() }; // highest in the middle, down to nothing at both ends
// what hangs in the air of each stage: a few small things, never in front of the fight
const AIR = { 11: ['gear', 9, 1], 13: ['star13', 9, 1], 15: ['leaf', 0, 0, ['#8fd65a', '#5fae3e', '#c9ee7a']], 14: ['conf', 0, 0, ['#ffd34d', '#ff5a8a', '#7ae0ff', '#fff1c4']], 17: ['tw', 0, 0, ['190,210,255', '255,244,200']], 18: ['leaf', 0, 0, ['#c2183e', '#e84a68', '#8a1030']], 19: ['page', 0, 0, ['#fff6da', '#f2dca0']], 20: ['rain', 0, 0, ['255,110,220', '110,235,255']] };
function air2(d) { const [k, z, , C] = d, n = calm ? 6 : H > 300 ? 20 : 14; for (let i = 0; i < n; i++) { const v = 14 + i % 7 * 6, y = (i * 83 + T * v) % (H + 40) - 20, x = ((i * 191 + sin(T * .9 + i) * 16 - cam * .5 - T * 12) % (W + 40) + W + 40) % (W + 40) - 20, c = C?.[i % C.length], a = .5 + .3 * sin(T * 1.3 + i);
  if (k === 'leaf') petal(x, y, 3 + i % 3, T * 1.5 + i, c); else if (k === 'conf') { g.save(); g.translate(x, y); g.rotate(T * 1.6 + i); g.scale(1, .25 + .75 * abs(sin(T * 2.6 + i))); g.globalAlpha = .75; g.fillStyle = c; g.fillRect(-2.4, -1.5, 4.8, 3); g.restore() } else if (k === 'tw') { g.save(); g.translate(x, y); g.globalAlpha = a; g.fillStyle = `rgba(${c},.95)`; starP(1.6 + i % 4 + .8 * sin(T * 3 + i), 4, .2); g.fill(); g.restore() } else if (k === 'page') { g.save(); g.translate(x, y); g.rotate(.5 * sin(T + i) + i); g.transform(1, .3 * sin(T * 1.7 + i), 0, .35 + .6 * abs(sin(T * 1.2 + i)), 0, 0); g.globalAlpha = .7; g.fillStyle = c; g.fillRect(-4, -5.4, 8, 10.8); g.fillStyle = 'rgba(120,80,40,.5)'; for (let j = -3; j < 4; j += 2) g.fillRect(-2.7, j, 5.4, .7); g.restore() } else if (k === 'rain') { const Y = (i * 83 + T * (150 + i % 5 * 34)) % (H + 60) - 30; g.fillStyle = `rgba(${c},.34)`; g.fillRect(x, Y, 1, 13 + i % 4 * 4) } else pic(k, x, y, z - 2 + i % 4, { rot: T * (.5 + i % 3 * .3) + i, a: .34 + .2 * a }) } }
// every boss of this chapter throws their own things, also in the small attacks
const OWN2 = { spada: 'gear', rael: 'ember', aden: 'arrow', moka: 'corn', storm: 'acorn', james: 'magma', aria: 'cresc', ingil: 'petal', genie: 'dart', yuna: 'notey' };
// a named skill begins: their own things circle around them, their emblem in the middle
const RING2 = { spada: 'gear', rael: 'slash', aden: 'arrow', moka: 'corn', storm: 'acorn', james: 'fire', aria: 'cres', ingil: 'u_rose', genie: 'dart', yuna: 'a_note' };
function crest(e, x, y, k, o) { const [c, c2] = ZC[e.k], u = UPIC[e.k] || 'u_' + e.k; g.save(); for (let i = 0; i < 2; i++) { g.strokeStyle = `rgba(${i ? c2 : c},${.75 * o})`; g.lineWidth = i ? 1.4 : 3; g.setLineDash(i ? [3, 7] : [26, 8, 5, 8]); g.lineDashOffset = T * (i ? 40 : -26); g.beginPath(); g.arc(x, y, (60 + i * 9) * k, 0, 7); g.stroke() } g.restore(); for (let i = 0; i < 8; i++) { const a = T * 1.1 + i * PI / 4, R = 66 * k; pic(RING2[e.k], x + cos(a) * R, y + sin(a) * R, fit(RING2[e.k], 24, 24) * k, { rot: a + PI / 2, a: .9 * o }) } pic(u, x - 2, y - 6, fit(u, 118, 104) * k, { a: .7 * o }) }
for (const k in OWN2) PKG[k] = { g: OWN2[k] };
// what stands in the storm besides the flames: the boss's own things, all of them moving. u: how far they are out (0 to 1), s: which storm
const half = (F, f) => { g.save(); g.beginPath(); g.rect(-20, F - 100, W + 40, 102); g.clip(); f(); g.restore() };
const rowOf = (n, s, f) => { for (let i = 0; i < n; i++) f((i + .5 + (hs(i, s) - .5) * .5) * (W + 20) / n - 10, i, hs(i, s + 3)) };
const late = (u, i, n) => pop(clamp(u * (1 + n * .09) - i * .09, 0, 1));
const STORM = {
  spada(F, u, s) { half(F, () => { rowOf(4, s, (x, i, h) => { const z = (70 + 26 * h) * late(u, i, 4); pic('u_spada', x + 20, F - 22, z, { rot: (i % 2 ? 1 : -1) * T * 1.7, a: .85 }) }); rowOf(9, s + 1, (x, i, h) => { const z = (34 + 30 * h) * late(u, i, 9); pic('gear', x, F - 6 - z * .16, z, { rot: (i % 2 ? 1 : -1) * T * (3.4 - h * 1.6) + i }) }) }) },
  rael(F, u, s) { half(F, () => rowOf(6, s, (x, i, h) => { const q = (T * .9 + h + i * .37) % 1; pic('slash', x + 30 - q * 60, F - 34 + 6 * sin(i), fit('slash', 70, 74) * u, { a: .95 * sin(q * PI), rot: -.5 + q * 1.1, fx: i % 2 }) })) },
  aden(F, u, s) { half(F, () => rowOf(9, s, (x, i, h) => { const k = late(u, i, 9), z = 54 + 34 * h; pic('crys', x, F + 5 + z * (1 - k), z, { ay: 1, rot: (h - .5) * .3 }) })); for (let i = 0; i < 5; i++) { const x = hs(i, s + 5) * W; rays5(x, F - 20, 62, -PI / 2 + .3 * sin(T + i), .5 * u) } },
  moka(F, u, s) { rowOf(5, s, (x, i, h) => { const j = abs(sin(T * 4.4 + i * 1.3)); pic('hoop', x, F - 24 - j * 13, 52 * late(u, i, 5), { rot: -T * 3 + i }) }); rowOf(6, s + 2, (x, i, h) => { const q = (T * 1.1 + h) % 1; pic('fwork', x, F - 58 + 8 * h, (22 + 50 * q) * u, { a: (1 - q) * .95 }) }) },
  storm(F, u, s) { half(F, () => { rowOf(7, s, (x, i, h) => { const z = (52 + 26 * h) * late(u, i, 7); pic('fern', x, F - z * .34, z, { rot: (i % 2 ? 1 : -1) * (.25 * sin(T * 2.2 + i) + T * .5), fx: i % 2 }) }) }); for (let i = 0; i < 16; i++) { const q = (T * .7 + hs(i, s)) % 1; petal(hs(i, s + 4) * W + sin(q * 6 + i) * 12, F - 6 - 76 * q, 4 * (1 - q * .4), T * 4 + i, i % 2 ? '#9be35f' : '#4f9e38') } },
  james(F, u, s) { rowOf(10, s, (x, i, h) => { const q = (T * (.8 + .4 * h) + h) % 1, y = F - 4 - sin(q * PI) * (44 + 26 * h); pic('fire', x + (q - .5) * 26, y, 24 + 16 * h, { rot: q < .5 ? PI / 2 + .2 : -PI / 2 - .2, a: u * sin(q * PI) ** .5 }) }); g.save(); g.globalAlpha = u; for (let j = 0; j < 2; j++) { g.fillStyle = j ? '#ffd35a' : '#ff7a1e'; g.beginPath(); g.moveTo(-9, F + 4); for (let x = -9; x < W + 18; x += 9) g.lineTo(x, F - (j ? 5 : 10) - 3.4 * sin(x * .05 + T * (j ? 5 : -3.6)) - 2 * sin(x * .13 + T * 4)); g.lineTo(W + 9, F + 4); g.fill() } g.restore() },
  aria(F, u, s) { half(F, () => rowOf(6, s, (x, i, h) => { const z = 44 + 26 * h, k = late(u, i, 6); pic('cres', x, F - 26 + 8 * sin(T * 2 + i) + 60 * (1 - k), fit('cres', z, 74), { rot: T * (i % 2 ? .9 : -.9) + i, a: .95 }) })); g.save(); g.globalAlpha = .85 * u; for (let j = 0; j < 3; j++) { g.strokeStyle = ['#ffffff', 'rgba(150,185,255,.9)', 'rgba(215,228,255,.8)'][j]; g.lineWidth = 2.4 - j * .5; g.beginPath(); for (let x = -9; x < W + 18; x += 9) g.lineTo(x, F - 8 - j * 9 - 4 * sin(x * .035 + T * (3 - j)) - 2 * sin(x * .09 - T * 2)); g.stroke() } g.restore() },
  ingil(F, u, s) { half(F, () => rowOf(11, s, (x, i, h) => { const k = late(u, i, 11), z = 78 + 24 * h; pic('f_vine', x, F + z * .5 - z * .95 * k, z, { rot: PI / 2 + (h - .5) * .5 + .05 * sin(T * 3 + i) }) })); rowOf(6, s + 2, (x, i, h) => pic('u_rose', x, F - 14 - 30 * h, (36 + 18 * h) * late(u, i + 3, 9), { rot: .16 * sin(T * 2 + i) })); for (let i = 0; i < 14; i++) { const q = (T * .6 + hs(i, s)) % 1; petal(hs(i, s + 4) * W - q * 40, F - 10 - 70 * q, 4.2, T * 3 + i, i % 3 ? '#e0355f' : '#ff9ab0') } },
  genie(F, u, s) { half(F, () => rowOf(3, s, (x, i, h) => { const k = late(u, i, 3); pic('castle', x, F + 4 + 80 * (1 - k), 88, { ay: 1, a: .95 }) })); for (let i = 0; i < 20; i++) { const q = (T * (.5 + .4 * hs(i, 2)) + hs(i, s)) % 1, x = W + 20 - (W + 40) * q, y = F - 14 - 42 * hs(i, s + 6) - 6 * sin(q * 14 + i); g.save(); g.translate(x, y); g.rotate(sin(T * 5 + i) * .7 + i); g.transform(1, .3 * sin(T * 6 + i), 0, .3 + .7 * abs(sin(T * 4 + i)), 0, 0); g.globalAlpha = u; g.fillStyle = INK; g.fillRect(-7.2, -9.2, 14.4, 18.4); g.fillStyle = i % 3 ? '#fffaf0' : '#ffe9b8'; g.fillRect(-6, -8, 12, 16); g.fillStyle = '#c99a4a'; for (let j = -5; j < 6; j += 3) g.fillRect(-4, j, 8, 1); g.restore() } },
  yuna(F, u, s) { const n = Math.ceil(W / 15); g.save(); g.globalCompositeOperation = 'lighter'; for (let i = 0; i < n; i++) { const v = (.35 + .65 * abs(sin(T * 7.3 + i * .7) * sin(T * 3.1 + i * 1.9))) * u, m = Math.round(v * 9); for (let j = 0; j < m; j++) { const t = j / 9; g.fillStyle = `rgba(${Math.round(215 - 190 * t)},${Math.round(20 + 150 * t)},${Math.round(150 + 60 * t)},.8)`; g.fillRect(i * 15 + 2, F - 7 - j * 8, 11, 5.4) } } g.restore(); rowOf(5, s, (x, i, h) => { const j = abs(sin(T * 7.3 + i)); pic(i % 2 ? 'a_note' : 'win', x, F - 40 - 14 * j, (30 + 8 * j) * u, { rot: i % 2 ? .25 * sin(T * 6 + i) : T * 5 }) }) } };
OMEN.zone = (t, q) => { const F = lanes[t.y], [c, c2] = ZC[t.k], up = pop(clamp(t.t * 7, 0, 1)), end = clamp((t.d - t.t) * 5, 0, 1), h = up * (.15 + .85 * end), o = min(1, end * 1.6); litZ(F, c, .55 * o, 84); strip(t.k, F, 92, min(1, h * .92) * (1 + .02 * sin(T * 13)), .7 * o, t.n * 90 - T * 38, -9, W + 9, 1); STORM[t.k](F, h, floor(t.n * 7)); strip(t.k, F, 46, h * (1 + .04 * sin(T * 17)), .95 * o, t.n * 60 + T * 52); if (t.t < .2) litZ(F, c2, .85 * (1 - t.t / .2), 88); motes(F, c, c2, calm ? 8 : 22, o, t.n + 2) };
// ---------- who helps where: the small question mark next to a stage. Only advice, nobody gets stronger. Only 2 and 3 star friends ----------
const TIPS = { 0: [['kaleb', 'Three levels full. Nine bolts. Easy maths.'], ['main', 'So many butterflies. The snake likes butterflies.']],
  1: [['aur', 'He bonks where I stand. She says where not to stand.'], ['remi', 'One bonk, one heart. She brings both back.']],
  2: [['aur', 'He aims. She already told me.'], ['kaleb', 'Wolves run fast. Lightning runs faster.']],
  3: [['math', 'Two full skills beat a nest of snakes.'], ['main', 'Snakes? He brought a bigger one.']],
  4: [['aur', 'Nine faces, one future. She’s seen it.'], ['math', 'Nine faces. Two full skills. Fair.']],
  5: [['math', 'A long fight. I want my skills twice.'], ['main', 'Lightning is loud. The snake isn’t.']],
  6: [['main', 'His snake doesn’t like music either.'], ['kaleb', 'His notes fall like rain. Rain and lightning go well together.']],
  7: [['kaleb', 'They come in rows. Bolts like rows.'], ['aur', 'Ropes everywhere. She knows which level is free.']],
  8: [['math', 'He heals. I refill. Twice as rude.'], ['aur', 'Ravens and mist. She looks through both.']],
  9: [['aur', 'Dragon. Two misses are worth everything.'], ['math', 'Longest fight of the night. Full skills, please.']],
  11: [['aur', 'Twelve bells. She counts for me.'], ['kaleb', 'Gears hanging in the air. Metal and lightning. Boom.']],
  12: [['aur', 'He cuts faster than I look. She looks earlier.'], ['kaleb', 'Steel armour. Nine bolts. Do the maths.']],
  13: [['aur', 'He never misses. Unless she says so.'], ['main', 'Slimes everywhere. He feeds them to the snake.']],
  14: [['main', 'The snake eats popcorn. And bears.'], ['aur', 'Burning hoops. She knows the gap.']],
  15: [['aur', 'Sheila slams where I stand. So I won’t.'], ['kaleb', 'Plants don’t like lightning.']],
  16: [['math', 'He’s built like an anvil. I need everything twice.'], ['remi', 'It’s hot. She brings a bubble.']],
  17: [['aur', 'Her axe comes back. I knew. She told me.'], ['math', 'Her axe takes a while. My skills don’t.']],
  18: [['aur', 'A tower falls on me. I step left.'], ['kaleb', 'Thorns everywhere. They burn nicely.']],
  19: [['math', 'My small shots go quiet. My skills don’t.'], ['aur', 'Genie says quiet. She already knew.']],
  20: [['math', 'Last boss. Everything, again, please.'], ['aur', 'She knows the drop before the bass does.']] };
function tipPaint() { const L = TIPS[selStage], b = $('tipb'), box = $('tips'); b.hidden = !L; box.hidden = true; b.setAttribute('aria-expanded', 'false'); if (!L) return; const have = friends();
  box.innerHTML = `<h3>Who helps here?</h3>` + L.map(([id, why]) => { const h = HELP[id]; return `<button data-h="${id}" ${have.includes(id) ? '' : 'disabled'}><img src="art/face_${h.who}.webp" alt=""><span><b>${h.n}</b> <i class="s${h.s}">${'★'.repeat(h.s)}</i><small>${why}</small></span><em>${AS.id === id ? 'With me' : have.includes(id) ? 'Take' : id === 'remi' ? 'In my gift box' : 'In the machine'}</em></button>` }).join('');
  for (const q of box.querySelectorAll('button')) q.onclick = () => { store.set('assist', AS.id = q.dataset.h); Snd.play('power', .5, 1.2); paintSup(); tipPaint(); tipShow(true) } }
const WTIPS = { aday: [['math', 'It’s a long concert. Two full skills make it shorter.']] };
function wtipPaint() { const L = wkOpen(WEEK) && WTIPS[WEEK.id], box = $('wtips'), have = friends(); $('wtipb').hidden = !L; if (!L) { box.hidden = true; return }
  box.innerHTML = `<h3>How do I beat him?</h3><p><b>The piano first.</b> Save my skills for him.</p><p><b>He’s four movements long.</b> A new trick at every quarter of his health.</p><h3>Who helps?</h3>` + L.map(([id, why]) => { const h = HELP[id]; return `<button data-h="${id}" ${have.includes(id) ? '' : 'disabled'}><img src="art/face_${h.who}.webp" alt=""><span><b>${h.n}</b> <i class="s${h.s}">${'★'.repeat(h.s)}</i><small>${why}</small></span><em>${AS.id === id ? 'With me' : have.includes(id) ? 'Take' : 'In the machine'}</em></button>` }).join('');
  for (const q of box.querySelectorAll('button')) q.onclick = () => { store.set('assist', AS.id = q.dataset.h); Snd.play('power', .5, 1.2); paintWeekly() } }
const wtipShow = on => { $('wtips').hidden = !on; $('wtipb').setAttribute('aria-expanded', !!on) }; tap('wtipb', () => { Snd.play('click', .4); wtipShow($('wtips').hidden) }); addEventListener('pointerdown', e => { if (!$('wtips').hidden && !e.target.closest('#wtips,#wtipb')) wtipShow(false) });
function tipShow(on) { $('tips').hidden = !on; $('tipb').setAttribute('aria-expanded', !!on) }
tap('tipb', () => { Snd.play('click', .4); tipShow($('tips').hidden) });
addEventListener('pointerdown', e => { if (!$('tips').hidden && !e.target.closest('#tips,#tipb')) tipShow(false) });

// ---------- Shall's vending machine ----------
// With the server, tabs and friends live there. A copy without a server keeps them on the device, by the same rules (wallet.js).
const TABS = window.TABS, RULES = CLOUD ? null : import('./wallet.js').catch(() => null); let wv = store.get('wview', null), walT = 0, walOff = false;
async function wal(op, o = {}) {
  let j; const now = Date.now();
  if (CLOUD) { const pid = me(), r = await fetch(WORLD + '/wallet', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ pid, op, pet: friends().find(i => START.includes(i)), ...o }), signal: AbortSignal.timeout(12000) }); j = await r.json(); if (!j.own) throw j.error || r.status; if (pid !== me()) throw 'moved' }
  else { const R = await RULES; if (!R) throw 'rules'; const w = store.get('wallet', null) || { ...R.fresh(Math.random), own: friends() }, r = op === 'draw' ? R.draw(w, now, Math.random, o.all || 0, o.five || '') : op === 'win' ? R.win(w, o.id, o.lvl, now) : op === 'legend' ? R.legend(w, Math.random) : op === 'choice' ? R.choice(w, o.id) : op === 'lose' ? R.lose(w, o.id, o.lvl, o.far, now) : op === 'quest' ? R.quest(w, o.i, o.d, now) : op === 'week' ? R.week(w, o.i, o.d, now) : op === 'feat' ? R.feat(w, o.i, now) : op === 'scrap' ? R.scrap(w, o.list, now) : op === 'box' ? o.id === 2 ? w.tk ? { error: 'gone' } : (w.tk = 1, w.tix = (w.tix || 0) + 1, { friend: R.TICKET.id, isNew: true, tabs1: 0 }) : (w.gift ? { error: 'gone' } : (w.gift = 1, w.own.includes(R.WELCOME.id) ? { error: 'gone' } : (w.own.push(R.WELCOME.id), { friend: R.WELCOME.id, isNew: true, tabs1: 0 }))) : {}; store.set('wallet', w); j = { ...r, ...R.view(w, now), code: '', boxes: [...(w.gift ? [] : [{ id: 1, tabs: 0, friend: R.WELCOME.id, note: R.WELCOME.note }]), ...(w.tk ? [] : [{ id: 2, tabs: 0, friend: R.TICKET.id, note: R.TICKET.note }])] } }
  wv = { tabs: j.tabs, tix: j.tix || 0, leg: j.leg || 0, cho: j.cho || 0, own: j.own, sure: j.sure, free: j.free, day: new Date(now).toISOString().slice(0, 10), pool: j.pool, end: j.end, lims: j.lims || [], code: j.code, boxes: j.boxes || [], pity: j.pity ?? TABS.pity, quest: j.quest || 0, wk: j.wk || '', week: j.week || 0, feats: j.feats || 0 }; walOff = false; store.set('wview', wv); store.set('friends', j.own); { const w = store.get('assist', ''); AS.id = j.own.includes(w) ? w : j.own.includes(AS.id) ? AS.id : j.own[0]; if (AS.id !== w) store.set('assist', AS.id) } if (mode === 'choose') paintSup(); mPaint(); dShow(); return j;
}
const freeNow = () => !!wv && (wv.free || wv.day !== new Date().toISOString().slice(0, 10));
// wins and spare cards wait here until the server has them, so nothing is lost without internet
let flushing = 0; async function flush() {
  if (flushing) return; flushing = 1; try { const wait = new Set; for (;;) { const q = store.get('wq', []), k = q.findIndex(o => !wait.has(o.op)); if (k < 0) { if (q.length) setTimeout(flush, 21000); break } const r = await wal(q[k].op, q[k]); if (r.error === 'soon') { wait.add(q[k].op); continue } const now = store.get('wq', []), s = JSON.stringify(q[k]), j = now.findIndex(o => JSON.stringify(o) === s); if (j >= 0) now.splice(j, 1); store.set('wq', now) } } catch { walOff = true } finally { flushing = 0 }
}
const walPut = o => { store.set('wq', [...store.get('wq', []), o].slice(-40)); flush() };
const tabWin = () => { const l = stage === WK ? 4 : lvl; walPut({ op: 'win', id: [...crypto.getRandomValues(new Uint8Array(8))].map(x => x.toString(16).padStart(2, '0')).join(''), lvl: l }); return TABS.win[l] };
// lost or left: a few tabs, more if she got to the boss. Only for runs of half a minute or more, and only so many a day
let runT = 0; const tabLose = () => { if (runT >= 30) did('play'); const l = stage === WK ? 4 : lvl, far = phase === 'boss' || stage === WK && wk.mid ? 1 : 0, today = new Date().toISOString().slice(0, 10), left = wv && wv.day === today ? wv.pity ?? TABS.pity : TABS.pity; if (runT < 30) return ''; runT = 0; const n = min(left, TABS.lose[l][far]); if (n <= 0) return 'No more pity tabs today. Win one.'; if (wv) wv.pity = left - n; walPut({ op: 'lose', id: [...crypto.getRandomValues(new Uint8Array(8))].map(x => x.toString(16).padStart(2, '0')).join(''), lvl: l, far }); return `+${n} pity tabs` };
function walSoon(ms = 1200) { clearTimeout(walT); walT = setTimeout(async () => { if (['play', 'load'].includes(mode)) return walSoon(5000); try { const j = await wal('open'); if (j.hello) mSay(`${j.hello} tabs for making an account. You’re welcome.`); await flush(); fClaim(); mGift() } catch { walOff = true; mPaint() } }, ms) }
// spare cards: every card found more than once, less the ones already taken apart
const spares = () => { const own = mine(), s = store.get('scrap', {}), L = CARDS.filter(c => !c.wk && (own[c.id] || 0) - (s[c.id] || 0) > 1).map(c => [c, own[c.id] - (s[c.id] || 0) - 1]); return { L, n: L.reduce((a, x) => a + x[1], 0), t: L.reduce((a, [c, n]) => a + n * TABS.spare[c.r], 0) } };
let spSure = 0; function paintSpare() { const b = $('spare'), s = spares(); b.hidden = !s.n || tab !== 'cards'; b.textContent = spSure ? `Sure? One of each stays. +${s.t} tabs` : `Take ${s.n} ${s.n === 1 ? 'spare' : 'spares'} apart: +${s.t} tabs` }
function takeApart() { if (!spSure) { spSure = 1; return paintSpare() } spSure = 0; const s = spares(), old = store.get('scrap', {}); for (const [c, n] of s.L) old[c.id] = (old[c.id] || 0) + n; store.set('scrap', old); Snd.play('beam', .5, 1.4); Snd.play('power', .7, 1.2); walPut({ op: 'scrap', list: s.L.map(([c]) => [c.id, c.r, old[c.id]]) }); album() }

let MG = null, mBusy = 0, mShown = null, mAll = 0; // mAll: 0 the poster of these two weeks, 1 the one with everybody, or the name of a weekly boss, for two weeks
const mClip = ['gold', 'math', 'evilos', 'aur', 'kaleb', 'main', 'dra', 'dok', 'aday', 'prin', 'nyx', 'spada', 'rael', 'aden', 'moka', 'storm', 'james', 'aria', 'ingil', 'genie', 'yuna'], mList = () => [{ k: 0, p: POOLS[min(wv?.pool || 0, POOLS.length - 1)], end: wv?.end }, ...(wv?.lims || []).filter(([b, e]) => e > Date.now() && LIMITED[b]).map(([b, end]) => ({ k: b, p: LIMITED[b], end })), { k: 1, p: ANYONE }], mCur = () => mList().find(x => x.k === mAll) || mList()[0], mPool = () => mCur().p, mStar = () => mPool().ids.map(i => HELP[i]).sort((a, b) => b.s - a.s);
// the chance of one friend per can. A poster's own friends take most of every star; the others share what is left
const mOdds = h => { const P = mPool().ids, up = P.filter(i => HELP[i].s === h.s), rest = ANYONE.ids.filter(i => HELP[i].s === h.s && !P.includes(i)).length, R = TABS.rate[h.s]; return up.includes(h.id) ? R * (rest ? TABS.up : 1) / up.length : R * (1 - TABS.up) / rest };
const mSay = t => { $('m-msg').textContent = t; $('m-msg').hidden = !t }, stars = s => '★'.repeat(s);
function machine(now) { // the poster of the pool first, then the machine
  mode = 'machine'; show(); Snd.get('title'); Snd.music('title'); mSay(''); if (!MG) { MG = GACHA($('m-cv'), { path: 'art/m/', sound: (n, v, r) => Snd.play(n, v, r), reveal: mReveal }); MG.ready(); MG.start() } { const v = $('m-vid'); if (v.readyState < 2) { v.preload = 'auto'; v.load() } } MG.fit(); MG.idle(); $('m-res').hidden = true; mBanner(!now); mPaint(); walSoon(0); mGift();
}
function mLeft(e) { if (!e) return ''; const h = (e - Date.now()) / 36e5; return h <= 0 ? '' : h > 48 ? `${Math.ceil(h / 24)} days left` : `${Math.ceil(h)} hours left` }
const mTabs = () => { const c = mCur().k, L = mList(), box = $('m-two'); if (box.children.length !== L.length) { box.innerHTML = L.map(() => '<button></button>').join(''); box.classList.toggle('four', L.length > 3) } L.forEach((q, i) => { const b = box.children[i]; b.dataset.k = q.k; b.textContent = q.p.n; b.setAttribute('aria-pressed', q.k === c) }) }; // again with every answer of the server: the first one may bring the weekly boss's poster
function mBanner(on) {
  const P = mPool(), L = mStar(); $('m-ban').hidden = !on; $('m-side').hidden = $('m-head').hidden = on; if (!on) { $('m-bi').querySelector('video')?.pause(); $('m-go').focus({ preventScroll: true }); return }
  $('m-ban').classList.toggle('all', mAll === 1); $('m-ban').classList.toggle('lim', typeof mCur().k === 'string'); $('m-ban').dataset.b = mCur().k; mTabs();
  $('m-bt').querySelector('h2').textContent = P.n; $('m-bt').querySelector('.q').textContent = `“${P.say}”`;
  const one = h => `<button data-s="${h.s}" data-h="${h.id}" class="${h.pet ? 'pet' : ''}" aria-label="${h.n}, ${h.s} stars"><span><img src="art/m/f_${h.id}.webp" alt=""></span><em><i>${stars(h.s)}</i><span class="nm">${{ yuna: 'Yuna', rael: 'Rael' }[h.id] || h.n.replace(/^([A-Za-z]+)(.*)$/, '$1<small>$2</small>')}</span></em></button>`, gr = (s, w) => { const l = L.filter(h => h.s === s); return `<div class="gr g${s}" style="flex:${l.length * w}">${l.map(one).join('')}</div>` };
  $('m-pp').innerHTML = `<div class="rw">${gr(4, mAll === 1 ? 1.7 : 3)}${gr(3, 1)}</div><div class="rw">${gr(2, 1)}${gr(1, 1)}</div>`; for (const b of $('m-pp').querySelectorAll('button')) b.onclick = () => { Snd.play('click', .4); mWho(b.dataset.h) }; mWho(L[0].id); mPaint();
}
function mSoon() { // the pools that come after this one
  $('soonl').innerHTML = SOON.map((p, i) => `<section><h3>${p.n}<small>in ${(i + 1) * 2} weeks</small></h3><div>${p.ids.map(k => HELP[k]).map(h => `<article data-s="${h.s}" class="${h.pet ? 'pet' : ''}"><i style="background-image:url(${asFace(h)})"></i><u>${stars(h.s)}</u><b>${h.n}</b><em>${h.sk}</em><span>${h.d}</span></article>`).join('')}${p.free ? `<article class="new"><i>?</i><b>${p.free} more</b><span>Not telling yet.</span></article>` : ''}</div></section>`).join(''); $('soon').showModal(); $('soon').scrollTop = 0;
}
// plays the clip; where the phone says no (Low Power Mode, less motion), it waits for a tap
function mPlay(s) { const v = s?.querySelector('video'); if (!v) return; const wait = on => s.classList.toggle('tap', on), go = () => { const r = v.play(); return r ? r.then(() => wait(false)) : wait(false) }; v.muted = v.defaultMuted = true; v.playsInline = true; s.onclick = () => { if (v.paused) go()?.catch?.(() => { v.load(); go()?.catch?.(() => wait(true)) }); else if (calm) { v.pause(); wait(true) } }; if (calm) wait(true); else go()?.catch?.(() => { if (v.isConnected) wait(true) }) }
function mWho(id) { const h = HELP[id], b = $('m-bi'), p = mOdds(h), up = mAll !== 1 && ANYONE.ids.some(i => HELP[i].s === h.s && !mPool().ids.includes(i)), got = wv?.own.includes(id); b.dataset.s = h.s; const y0 = b.getBoundingClientRect(); if (y0.height && y0.top < 0) requestAnimationFrame(() => b.scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'start' })); b.innerHTML = `${mClip.includes(id) ? `<span class="mv"><video src="art/m/${id}.mp4" poster="art/m/${id}.jpg" muted loop playsinline preload="auto"></video><em>▶ Tap to watch</em></span>` : ''}<b>${h.sk}</b><i>${h.n}, ${stars(h.s)}${up ? ' <mark>rate up</mark>' : ''}${got ? '. Mine already' : ''}</i><i class="rt">${h.s}★ in ${TABS.rate[h.s]}% of cans. ${(s => s > 99.5 ? `Always ${h.n}` : `${s >= 10 ? Math.round(s) : +s.toFixed(1)}% of those: ${h.n}`)(100 * p / TABS.rate[h.s])}.</i><p>${h.d}</p>`; mPlay(b.querySelector('.mv')); for (const q of $('m-pp').querySelectorAll('button')) q.setAttribute('aria-pressed', q.dataset.h === id) }
function mPaint() {
  const free = freeNow(), box = wv?.boxes?.length || 0; $('mbadge').hidden = !(free || box || wv?.tix > 0 || tCount()); $('m-tix').hidden = !tCount(); $('m-tix').textContent = `My tickets${tCount() > 1 ? ' ×' + tCount() : ''}`; if (mode !== 'machine') return; mTabs(); const L = mStar(), t = wv?.tabs || 0, can = !!wv && (free || t >= TABS.cost), left = mAll === 1 ? 'Always here' : mLeft(mCur().end);
  $('m-tn').textContent = wv ? t : '...'; $('m-days').textContent = left; $('m-days').hidden = !left; $('m-go').disabled = !can; { const p = fivePay(), b = $('m-five'); b.disabled = !p; b.classList.toggle('tk', p === 'ticket'); b.lastElementChild.textContent = p === 'ticket' ? `launch ticket${wv.tix > 1 ? ' ×' + wv.tix : ''}` : `${TABS.cost * 5} tabs` } $('m-go').lastElementChild.textContent = !wv ? walOff ? 'no internet' : 'one moment' : free ? 'free today' : can ? `${TABS.cost} tabs` : `free in ${Math.ceil((864e5 - Date.now() % 864e5) / 36e5)} h`;
  $('m-pity').textContent = wv ? `3★ or better within ${wv.sure} ${wv.sure === 1 ? 'can' : 'cans'}. I have ${L.filter(h => wv.own.includes(h.id)).length} of ${L.length} ${mAll === 1 ? 'friends' : 'from this poster'}.` : walOff ? 'The machine needs internet.' : ''; $('m-code').textContent = wv?.code ? `My code: ${wv.code.slice(0, 4)}-${wv.code.slice(4)}` : ''; $('m-pool').textContent = `Poster: ${mPool().n}`;
}
// the film before the can. Resolves when it is over or skipped: true if it was skipped
let mVid = null; const film1 = () => new Promise(done => {
  const v = $('m-vid'), pb = $('m-play'); let t; const wait = ms => { clearTimeout(t); t = setTimeout(() => end(false), ms) }, end = s => { if (!mVid) return; mVid = null; clearTimeout(t); pb.hidden = true; v.pause(); done(s) };
  // a phone may refuse sound, or refuse to start at all: first with sound, then without, then a button to press
  const go = quietly => { v.muted = quietly || !!Snd.muted; const p = v.play(); p?.catch?.(e => { if (!mVid) return; if (!quietly) return go(true); clearTimeout(t); pb.hidden = false }) };
  mVid = end; v.volume = .9; try { v.currentTime = 0 } catch {} v.onended = () => end(false); v.onplaying = () => { pb.hidden = true; wait((v.duration || 8.1) * 1000 - v.currentTime * 1000 + 2500) }; v.onerror = () => end(true); pb.onclick = () => { pb.hidden = true; wait(12000); go(false) }; v.hidden = false; wait(12000); go(false);
});
// tickets from the maker of the game: one for a random friend with 4 stars, one for the friend of my choice. The server knows the same rules
const TOPS = ANYONE.ids.filter(i => HELP[i].s === 4); let tPick = null; const tCount = () => (wv?.leg || 0) + (wv?.cho || 0);
function tPaint() {
  const have = wv?.own || [], left = TOPS.filter(i => !have.includes(i)), L = wv?.leg || 0, C = wv?.cho || 0, x = n => n > 1 ? `<u>×${n}</u>` : ''; if (tPick && !left.includes(tPick)) tPick = null;
  $('tixl').innerHTML = (L ? `<section><img src="art/m/tk_legend.webp" alt="Legendary ticket">${x(L)}<div><p>${left.length ? 'One random 4★ friend. Somebody I don’t have yet.' : `I have all of them. This one pays ${TABS.back4} tabs.`}</p><button class="go" id="t-leg">Use it</button></div></section>` : '') + (C ? `<section><img src="art/m/tk_choice.webp" alt="Choice ticket">${x(C)}<div><p>${left.length ? 'Any 4★ friend. I point, they come.' : 'I have all of them. It waits for the next one.'}</p><ul>${TOPS.map(i => { const h = HELP[i], o = have.includes(i); return `<li><button data-i="${i}" aria-pressed="${tPick === i}" ${o ? 'disabled' : ''}><img src="${asFace(h)}" alt=""><b class="${h.n.length > 12 ? 'long' : ''}">${h.n}</b><small>${o ? 'With me already' : h.sk}</small></button></li>` }).join('')}</ul><p class="d">${tPick ? `<b>${HELP[tPick].sk}.</b> ${HELP[tPick].d}` : left.length ? 'Tap one to see what they do.' : ''}</p><button class="go" id="t-cho" ${tPick ? '' : 'disabled'}>${tPick ? `Take ${HELP[tPick].n}` : 'Pick one first'}</button></div></section>` : '');
  for (const b of $('tixl').querySelectorAll('[data-i]')) b.onclick = () => { tPick = b.dataset.i; Snd.play('click', .5, 1.2); tPaint(); $('tixl').querySelector(`[data-i="${tPick}"]`)?.focus({ preventScroll: true }) };
  if ($('t-leg')) $('t-leg').onclick = () => tUse({ op: 'legend' }); if ($('t-cho')) $('t-cho').onclick = () => tPick && tUse({ op: 'choice', id: tPick });
}
function tUse(o) { if (mBusy) return; Snd.play('power', .6, 1.2); $('tix').close(); mDraw(o) }
function tOpen() { if (mBusy || !tCount()) return; Snd.play('click', .5); tPick = null; tPaint(); $('tix').showModal(); $('tix').scrollTop = 0 }
async function mDraw(n) { // n: 1 for five cans at once, or a ticket: { op, id }
  const tk = n?.op ? n : null; const five = n === 1 ? fivePay() : ''; if (mBusy || mode !== 'machine') return; if (tk ? !tCount() : n === 1 ? !five : !freeNow() && (wv?.tabs || 0) < TABS.cost) return; mBusy = 1; mSay(''); $('m-f5').hidden = $('m-res').hidden = $('m-side').hidden = $('m-head').hidden = true; $('m-skip').hidden = false; $('m-skip').focus({ preventScroll: true }); Snd.duck(true);
  try {
    const ask = (tk ? wal(tk.op, tk) : wal('draw', { all: mCur().k, ...(five ? { five } : {}) })).catch(e => ({ error: e || 1 })), run = film1(), r = await Promise.race([ask, run.then(() => ask)]); if (r.error) { mVid?.(true); mSay(r.error === 'tabs' ? 'Not enough tabs.' : r.error === 'ticket' ? 'That ticket is already used.' : r.error === 'have' ? 'That one is with me already. The ticket is still here.' : r.error === 'left' ? 'Too late. That poster is gone. Nothing was taken.' : 'The machine needs internet. Nothing was taken.'); if (r.error !== 'tabs') walSoon(1500); return mHome() }
    if (r.list) { r.list.forEach(x => new Image().src = `art/m/f_${x.id}.webp`); await run; if (mode === 'machine') { MG.idle(); mFive(r.list) } return } const h = HELP[r.id]; mShown = r; const cut = await run; if (mode !== 'machine') return; await MG.load('f_' + h.id); const p = MG.play(h, r.isNew, { from: 3.28, white: 1 }); await new Promise(q => requestAnimationFrame(q)); $('m-vid').hidden = true; if (cut) MG.skip(); await p; $('m-again')?.focus({ preventScroll: true });
  } finally { mBusy = 0; $('m-vid').hidden = true; Snd.duck(false) }
}
// five cans at once: they drop in a row and open one after the other. A tap opens the rest
let mF = null;
function mFive(list) {
  const b = $('m-f5'), L = list.map(x => ({ ...x, h: HELP[x.id] })), T = []; let open = 0; $('m-skip').hidden = true;
  b.innerHTML = `<div class="c5">${L.map((x, i) => `<div class="cn" data-s="${x.h.s}" style="--i:${i}"><div class="ci"><div class="cf"><img src="art/m/can.webp" alt=""></div><div class="cb ${x.h.pet ? 'pet' : ''}"><img src="art/m/f_${x.id}.webp" alt=""><p><u>${stars(x.h.s)}</u><b>${x.h.n}</b><em class="${x.isNew ? '' : 'd'}">${x.isNew ? 'New!' : `+${x.back} tabs`}</em></p></div></div></div>`).join('')}</div><p class="sum" role="status"></p><div class="r" hidden><button id="f-again">Draw 5 again<small></small></button><button id="f-share">Share</button><button id="f-back">Back</button></div>`;
  b.hidden = false; const C = [...b.querySelectorAll('.cn')], wait = (ms, f) => T.push(setTimeout(f, ms));
  const flip = i => { if (C[i].classList.contains('o')) return; C[i].classList.add('o'); open++; const s = L[i].h.s; Snd.play(s > 2 ? 'bigboom' : 'boom', s > 2 ? .7 : .35, s > 2 ? 1.1 : 1.5); if (s > 2) Snd.play('power', .7, s > 3 ? 1.5 : 1.2); if (open === 5) end() };
  const end = () => { mF = null; T.forEach(clearTimeout); const n = L.filter(x => x.isNew).length, t = L.reduce((a, x) => a + x.back, 0); b.querySelector('.sum').textContent = `${n ? `${n} new ${n === 1 ? 'friend' : 'friends'}.` : 'I know all of them.'}${t ? ` +${t} tabs back.` : ''}`; const a = $('f-again'), p = fivePay(); a.disabled = !p; a.lastElementChild.textContent = p === 'ticket' ? 'with a ticket' : `${TABS.cost * 5} tabs`; b.querySelector('.r').hidden = false; a.onclick = () => mDraw(1); $('f-share').onclick = () => { Snd.play('click', .5); SHARE.open({ list: L.map(x => x.h) }) }; $('f-back').onclick = mHome; (p ? a : $('f-back')).focus({ preventScroll: true }) };
  mF = () => C.forEach((_, i) => flip(i)); let t = calm ? 300 : 1150; C.forEach((c, i) => { if (!calm) wait(180 + i * 130, () => Snd.play('click', .5, .7 + i * .08)); const s = L[i].h.s; if (s > 2 && !calm) { wait(t, () => c.classList.add('w')); t += 750 } wait(t, () => flip(i)); t += calm ? 120 : 430 });
}
const fivePay = () => wv?.tix > 0 ? 'ticket' : (wv?.tabs || 0) >= TABS.cost * 5 ? 'tabs' : '';
function mHome() { mF = null; $('m-f5').hidden = $('m-res').hidden = $('m-skip').hidden = true; MG.idle(); $('m-side').hidden = $('m-head').hidden = false; mPaint(); $('m-go').focus({ preventScroll: true }); mGift() }
function mReveal(h, isNew) { // the friend comes out of the can
  const r = $('m-res'), back = mShown?.back || 0, on = AS.id === h.id; r.dataset.s = h.s; r.innerHTML = `<div class="st">${[1, 2, 3, 4].filter(i => i <= h.s).map(() => '★').join('')}<i class="${isNew ? '' : 'd'}">${isNew ? 'New!' : back ? `Again. +${back} tabs` : 'Again'}</i></div><h2>${h.n}</h2><div class="sk"><b>${h.sk}</b><span lang="ja">${h.jp}</span><p>${h.d}</p></div><p class="q">${h.got}</p><div class="r"><button id="m-again">Draw again</button>${on ? '' : '<button id="m-take">Take along</button>'}<button id="m-share">Share</button><button id="m-close">Back</button></div>`;
  r.hidden = false; $('m-skip').hidden = true; const a = $('m-again'); a.disabled = !freeNow() && wv.tabs < TABS.cost; a.onclick = mDraw; $('m-close').onclick = mHome; $('m-share').onclick = () => { Snd.play('click', .5); SHARE.open({ h }) }; const t = $('m-take'); if (t) t.onclick = () => { store.set('assist', AS.id = h.id); Snd.play('power', .5, 1.2); t.textContent = 'Comes along'; t.disabled = true };
}
// a gift box from the maker of the game
// what a box shows when several things are in it
const TKN = { ticket: ['Launch ticket', 'Five cans at once'], legend: ['Legendary ticket', 'One random 4★ friend'], choice: ['Choice ticket', 'One 4★ friend. I pick'] };
const gMany = r => { const T = {}; for (const x of r.got) if (TKN[x.id]) T[x.id] = (T[x.id] || 0) + 1; return `<ul class="many">${r.got.filter(x => HELP[x.id]).map(x => { const h = HELP[x.id]; return `<li><img src="${asFace(h)}" alt=""><span><b>${h.n}</b><small>${stars(h.s)} ${x.isNew ? 'New friend!' : 'Again. Paid in tabs.'}</small></span></li>` }).join('')}${Object.entries(T).map(([k, n]) => `<li><img class="tk" src="art/m/${k === 'ticket' ? k : 'tk_' + k}.webp" alt=""><span><b>${TKN[k][0]}${n > 1 ? ' ×' + n : ''}</b><small>${TKN[k][1]}</small></span></li>`).join('')}</ul>` };
function mGift() { const b = wv?.boxes?.[0]; if (!b || mBusy || !['title', 'machine'].includes(mode) || document.querySelector('dialog[open]')) return; const d = $('gift'); d.dataset.id = b.id; d.classList.remove('open', 'ride', 'tick', 'many'); d.style.setProperty('--tk', ['legend', 'choice'].includes(b.friend) ? `url(art/m/tk_${b.friend}.webp)` : 'url(art/m/ticket.webp)'); if (['legend', 'choice'].includes(b.friend)) new Image().src = `art/m/tk_${b.friend}.webp`; $('gnote').textContent = b.note || 'No note. Suspicious. I like it.'; $('gin').hidden = true; $('gopenb').hidden = false; $('gopenb').textContent = 'Open it'; $('ghead').textContent = 'A box. For me?'; if (b.friend === 'remi') new Image().src = 'art/x_a_scoot.webp'; if (b.friend === 'ticket') new Image().src = 'art/m/ticket.webp'; d.showModal(); Snd.play('power', .5) }
async function boxOpen() {
  const d = $('gift'), b = $('gopenb'); if (d.classList.contains('open')) { d.close(); return mGift() } if (b.disabled) return; b.disabled = true;
  try { const r = await wal('box', { id: +d.dataset.id }); if (r.error) { d.close(); return } const many = r.got?.length > 1; if (many) r.friend = ''; const h = HELP[r.friend]; d.classList.toggle('many', many); d.classList.add('open'); $('ghead').textContent = many ? 'All of it? Mine now.' : 'Mine now.'; if (r.friend === 'ticket') { d.classList.add('tick'); $('ghead').textContent = 'Five for me.'; $('gnote').textContent = '“One ticket, five cans. All at once. It waits at the machine.”' } if (r.friend === 'legend' || r.friend === 'choice') { d.classList.add('tick'); $('ghead').textContent = r.friend === 'legend' ? 'A legend. Who?' : 'I get to choose.'; $('gnote').textContent = r.friend === 'legend' ? '“One 4★ friend, at random. It waits at the machine.”' : '“One 4★ friend. I pick. It waits at the machine.”' } if (r.friend === 'remi') { d.classList.add('ride'); $('gnote').textContent = `“${h.got}”` } $('gin').innerHTML = `${r.tabs1 ? `<p class="big">+${r.tabs1} tabs</p>` : ''}${h ? `<div data-s="${h.s}"><img class="${h.pet ? 'pet' : ''}" src="${asFace(h)}" alt=""><p><b>${h.n}</b>${stars(h.s)} ${r.isNew ? 'New friend!' : 'Again. Paid in tabs.'}</p></div>` : ''}${many ? gMany(r) : ''}`; $('gin').hidden = false; b.textContent = 'Nice'; Snd.play('bigboom', .5, 1.3); Snd.play('power', .8, 1.4) } catch { $('gnote').textContent = 'It won’t open without internet.' } finally { b.disabled = false }
}
tap('mopen', () => machine()); $('m-two').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const k = b.dataset.k; mAll = k === '0' || k === '1' ? +k : k; Snd.play('click', .5, 1.1); mBanner(true) }); tap('m-bgo', () => mBanner(false)); tap('m-pool', () => mBanner(true)); tap('m-go', mDraw); tap('m-five', () => mDraw(1)); $('m-f5').addEventListener('click', e => { if (mF && !e.target.closest('button')) mF() }); tap('m-back', title); tap('m-bback', title); tap('gopenb', boxOpen); tap('spare', takeApart); tap('sumach', () => { $('supp').close(); machine() }); $('m-skip').addEventListener('click', () => mVid ? mVid(true) : MG?.skip()); $('m-cv').addEventListener('click', () => MG?.busy && MG.skip()); $('m-vid').addEventListener('click', () => mVid?.(true));
addEventListener('online', () => walSoon(500)); document.addEventListener('visibilitychange', () => { if (!document.hidden && Date.now() - (wal.at || 0) > 60000) { wal.at = Date.now(); walSoon() } }); walSoon(1500);

// ---------- start ----------
let prev = 0;
function frame(t) { const ms = t - prev || 0, all = min(.068, ms / 1000), n = all > .034 ? 2 : 1, dt = all / n; prev = t; if (gone && t - gone < 3000) return requestAnimationFrame(frame); /* no picture right now, so the fight waits */ keepUp(ms, t); pads(t, all); if (mode === 'play') { for (let i = 0; i < n && mode === 'play'; i++) step(dt); draw(); hud() } else if (mode === 'talk' || mode === 'prize') { T += dt; if (boss) boss.f += dt * 10; talkStep(dt); ULTRA.solid || draw() } ULTRA.tick(t); requestAnimationFrame(frame) }
(async () => {
  setTouch(matchMedia('(pointer:coarse)').matches); Snd.mute(Snd.muted); resize(); const bar = $('load').querySelector('i'); bar.style.width = '30%';
  await Promise.race([Promise.allSettled([load('full.webp'), document.fonts.load('40px "Dela Gothic One"', 'Shall蝶' + KANA), document.fonts.load('700 16px "Zen Maru Gothic"', 'Shall')]), new Promise(r => setTimeout(r, 4000))]);
  $('load').hidden = true; title(); resend(); try { const s = sessionStorage.getItem('shall-go'); sessionStorage.removeItem('shall-go'); if (s != null && s !== '') { if (+s === WK) weekly(); else { choose(); selStage = +s; paintChoose() } } } catch {} artOf(skin); setTimeout(() => { if (!navigator.connection?.saveData) artAll() }, 1200); if (CLOUD) { accPaint(); sync(1) } Snd.init(); requestAnimationFrame(frame); [...COMMON, ...skinPics(skin)].forEach(f => load(f).catch(() => {}));
})();
for (const n of ['dragon', 'heron']) load(`spirit_${n}.webp`).catch(() => {});
// a small window into the game for testing
window.SHALL = { AS, MODES, C2T, assist, hud, setLvl: v => { lvl = v }, why, Snd, rollCard, prize, get s() { return { mode, stage, skin, phase, st, score, hp: P.hp, lane: P.lane, want: P.want, gun: P.gun, kills, foes: foes.length, eb, tel, lanes, W, H, S, PX, bossHp: boss?.hp, bossMax: boss?.mh, boss, cds, ch, foesList: foes, items, helis, touch, y: P.y, roll, cam, beams, shots, B, cut, clicks, P } }, begin, skip: t => st = t, god: () => { P.hp = 5; P.inv = 9 }, tick(n) { for (let i = 0; i < n && mode === 'play'; i++) step(1 / 60) }, input(l, f) { if (l != null) P.want = l; held = f }, hitBoss: d => boss && hurtFoe(boss, d), skill, endTalk, nextLine, weekly, filmEnd, WKM, setSkin, draw, heliCall, give: k => take({ k }), move(i) { boss.m = i - 1; boss.c = 0 }, MOVES };
}
