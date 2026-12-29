// The Share button: paints a picture of the run and opens X, Facebook or Instagram.
// Nothing is sent anywhere by the game itself. The player posts it, or not.
window.SHARE = (() => {
  const URL_ = 'https://shallstrike.win/', S = 1080, INK = '#17102b', PAPER = '#fbf8ff', SUN = '#ffd34d', RED = '#d8123c', BIG = '"Dela Gothic One","Zen Maru Gothic",sans-serif', $ = id => document.getElementById(id), num = n => Math.round(n).toLocaleString('en');
  let png = null, jpg = null, now = null, turn = 0, shown = '';
  const pic = src => new Promise((ok, no) => { const i = new Image; i.onload = () => ok(i); i.onerror = no; i.src = src });
  // d: { end: 'boss' | 'all' | 'down', boss, place, score, level, hard, skin, week, bg }
  const head = d => d.end === 'all' ? ['I beat', 'all 10 bosses'] : d.end === 'boss' ? ['I beat', BOSSES[d.boss].n] : d.boss ? [BOSSES[d.boss].n, 'got me'] : ['I fell at', d.place];
  const words = d => { if (d.h || d.list) return sayCan(d); const b = d.boss && BOSSES[d.boss].n, s = num(d.score); return (d.end === 'all' ? `Ten bosses down, ${s} points, and I finally got my drink. Your turn.` : d.end === 'boss' ? `${b} is down. ${s} points on ${d.hard}. Your turn.` : b ? `${b} got me at ${s} points. Do better.` : `I fell at ${d.place} with ${s} points. Do better.`) + ' #ShallStrike' };

  // d.h: a friend from the vending machine instead of a run
  const STARS = ['', 'One star', 'Two stars', 'Three stars', 'Four stars'], top5 = l => l.reduce((a, h) => h.s > a.s ? h : a), sayCan = d => { if (d.list) { const t = top5(d.list); return (t.s > 2 ? `Five cans. ${t.n} was in one of them. ${STARS[t.s]}.${t.s > 3 ? ' Jealous?' : ' Not bad.'}` : 'Five cans, five friends. No regrets. Okay, one.') + ' #ShallStrike' } const n = d.h.n, s = STARS[d.h.s]; return (d.h.s === 4 ? `${n} just fell out of a vending machine. ${s}. Jealous?` : d.h.s === 3 ? `${n} just fell out of a vending machine. ${s}. Not bad.` : d.h.s === 2 ? `${n} came out of a can today. ${s}. Lucky can.` : `I opened a can and got a ${n}. ${s}. I love it anyway.`) + ' #ShallStrike' };
  async function paintCan(d) {
    const h = d.h, col = ['', '#e9e4f5', '#5cc8ff', '#ffd34d', '#ff8ae2'][h.s], c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d'), MARU = '"Zen Maru Gothic",sans-serif', no = () => null;
    const [bg, art, chibi, can] = await Promise.all([pic('art/m/alley.webp'), pic(`art/m/f_${h.id}.webp`), h.pet ? null : pic(`art/m/c_${h.id}.webp`).catch(no), pic('art/m/can.webp').catch(no), document.fonts.load(`40px ${BIG}`, 'ShallStrike★' + h.n + h.sk + h.jp).catch(no), document.fonts.load('900 40px "Zen Maru Gothic"', 'abc').catch(no)]);
    const cover = (im, x, y, w, hh, fy = .5) => { const r = Math.max(w / im.width, hh / im.height), a = im.width * r, b = im.height * r; g.drawImage(im, x + (w - a) / 2, y + (hh - b) * fy, a, b) }, shape = p => { g.beginPath(); p.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath() };
    const text = (s, x, y, z, fill, max, { edge = 0, al = 'left', f = BIG, w = '400', drop = 0 } = {}) => { g.textAlign = al; g.font = `${w} ${z}px ${f}`; const m = g.measureText(s).width; if (max && m > max) { z *= max / m; g.font = `${w} ${z}px ${f}` } if (drop) { g.fillStyle = RED; g.fillText(s, x + drop, y + drop) } if (edge) { g.lineJoin = 'round'; g.lineWidth = edge; g.strokeStyle = INK; g.strokeText(s, x, y) } g.fillStyle = fill; g.fillText(s, x, y); return z };
    cover(bg, 0, 0, S, S); g.fillStyle = 'rgba(23,16,43,.5)'; g.fillRect(0, 0, S, S); g.save(); g.translate(700, 430); g.fillStyle = `rgba(${h.c},.3)`; for (let i = 0; i < 26; i++) { const a = i / 26 * Math.PI * 2; g.beginPath(); g.moveTo(0, 0); g.lineTo(1300 * Math.cos(a), 1300 * Math.sin(a)); g.lineTo(1300 * Math.cos(a + .11), 1300 * Math.sin(a + .11)); g.fill() } g.restore();
    // the friend in a slanted panel; the edge shows the stars
    const P = [[520, 64], [1022, 64], [958, 752], [456, 752]]; let edge = col; if (h.s === 4) { edge = g.createLinearGradient(456, 64, 1022, 752); ['#ff9aa8', '#ffe28a', '#9df5b8', '#8fd0ff', '#e7a4ff'].forEach((q, i) => edge.addColorStop(i / 4, q)) }
    g.lineJoin = 'miter'; for (const [w, q] of [[66, INK], [46, edge], [16, '#fff']]) { shape(P); g.lineWidth = w; g.strokeStyle = q; g.stroke() } g.save(); shape(P); g.clip(); g.fillStyle = `rgb(${h.c})`; g.fillRect(440, 40, 620, 740); cover(art, 456, 64, 566, 688, h.pet ? .5 : .3); g.restore();
    if (can) { g.save(); g.translate(208, 505); g.rotate(-.16); const z = 330; g.shadowColor = `rgba(${h.c},.9)`; g.shadowBlur = 50; g.drawImage(can, -z * can.width / can.height / 2, -z / 2, z * can.width / can.height, z); g.restore() }
    if (chibi) { const z = Math.min(330, 300 * chibi.height / chibi.width), w = z * chibi.width / chibi.height; g.save(); g.shadowColor = 'rgba(23,16,43,.8)'; g.shadowBlur = 24; g.drawImage(chibi, 392 - w / 2, 792 - z, w, z); g.restore() }
    g.save(); g.transform(1, 0, -.12, 1, 0, 0); text('Shall', 62, 136, 104, '#fff', 0, { edge: 18, drop: 7 }); text('Strike', 62, 240, 104, '#fff', 0, { edge: 18, drop: 7 }); g.restore();
    // name, stars and what they do
    shape([[-20, 806], [1100, 776], [1100, 1000], [-20, 1000]]); g.fillStyle = INK; g.fill(); g.lineWidth = 8; g.strokeStyle = PAPER; g.stroke(); text('★'.repeat(h.s), 46, 872, 50, col, 0); text(h.n, 46, 962, 84, '#fff', 560); text(h.sk, 1034, 884, 42, col, 410, { al: 'right' }); text('My friend from a can', 1034, 946, 33, '#d9cef0', 400, { al: 'right', f: MARU, w: '900' });
    g.fillStyle = RED; g.fillRect(0, 1000, S, 80); text('Play free in your browser', 48, 1052, 33, '#fff', 0, { f: MARU, w: '900' }); text('shallstrike.win', 1034, 1055, 42, '#fff', 0, { al: 'right' }); return c;
  }
  async function paintFive(d) {
    const no = () => null, c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d'), MARU = '"Zen Maru Gothic",sans-serif', L = d.list, [bg, ...im] = await Promise.all([pic('art/m/alley.webp'), ...L.map(h => pic(`art/m/f_${h.id}.webp`)), document.fonts.load(`40px ${BIG}`, 'ShallStrike★' + L.map(h => h.n).join('')).catch(no), document.fonts.load('900 40px "Zen Maru Gothic"', 'abc').catch(no)]);
    const cover = (m, x, y, w, h, fy = .5) => { const r = Math.max(w / m.width, h / m.height), a = m.width * r, b = m.height * r; g.drawImage(m, x + (w - a) / 2, y + (h - b) * fy, a, b) }, text = (s, x, y, z, fill, max, { edge = 0, al = 'left', f = BIG, w = '400', drop = 0 } = {}) => { g.textAlign = al; g.font = `${w} ${z}px ${f}`; const m = g.measureText(s).width; if (max && m > max) { z *= max / m; g.font = `${w} ${z}px ${f}` } if (drop) { g.fillStyle = RED; g.fillText(s, x + drop, y + drop) } if (edge) { g.lineJoin = 'round'; g.lineWidth = edge; g.strokeStyle = INK; g.strokeText(s, x, y) } g.fillStyle = fill; g.fillText(s, x, y) };
    cover(bg, 0, 0, S, S); g.fillStyle = 'rgba(23,16,43,.55)'; g.fillRect(0, 0, S, S); g.save(); g.transform(1, 0, -.12, 1, 0, 0); text('Shall Strike', 62, 142, 104, '#fff', 0, { edge: 18, drop: 7 }); g.restore(); text('Five cans. All at once.', 1034, 226, 40, SUN, 0, { al: 'right', edge: 12 });
    // two on top, three below; the best one is the big one
    const t = top5(L), k = L.indexOf(t), o = [k, ...L.map((_, i) => i).filter(i => i !== k)], B = [[52, 262, 560, 400], [640, 262, 388, 400], [52, 690, 308, 280], [386, 690, 308, 280], [720, 690, 308, 280]];
    o.forEach((i, n) => { const h = L[i], [x, y, w, z] = B[n], col = ['', '#e9e4f5', '#5cc8ff', '#ffd34d', '#ff8ae2'][h.s]; let e = col; if (h.s === 4) { e = g.createLinearGradient(x, y, x + w, y + z); ['#ff9aa8', '#ffe28a', '#9df5b8', '#8fd0ff', '#e7a4ff'].forEach((q, i) => e.addColorStop(i / 4, q)) } g.lineJoin = 'miter'; for (const [lw, q] of [[30, INK], [18, e]]) { g.lineWidth = lw; g.strokeStyle = q; g.strokeRect(x, y, w, z) } g.save(); g.beginPath(); g.rect(x, y, w, z); g.clip(); g.fillStyle = `rgb(${h.c})`; g.fillRect(x, y, w, z); cover(im[i], x, y, w, z, h.pet ? .5 : n ? .3 : .36); const s = g.createLinearGradient(0, y + z * .5, 0, y + z); s.addColorStop(0, 'rgba(23,16,43,0)'); s.addColorStop(1, 'rgba(23,16,43,.95)'); g.fillStyle = s; g.fillRect(x, y, w, z); g.restore(); const q = n ? 32 : 56; text('★'.repeat(h.s), x + 18, y + z - q - 22, n ? 28 : 42, col, 0); text(h.n, x + 18, y + z - 20, q, '#fff', w - 36) });
    g.fillStyle = RED; g.fillRect(0, 1000, S, 80); text('Play free in your browser', 48, 1052, 33, '#fff', 0, { f: MARU, w: '900' }); text('shallstrike.win', 1034, 1055, 42, '#fff', 0, { al: 'right' }); return c;
  }

  async function paint(d) {
    if (d.list) return paintFive(d); if (d.h) return paintCan(d);
    const k = SKINS[d.skin], c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d'), stamp = d.end === 'all' ? '全制覇!' : d.end === 'boss' ? '撃破!' : '再戦!', t = head(d);
    const [bg, art, face] = await Promise.all([pic(`art/${d.bg}_bg.webp`), pic('art/' + k.art), d.boss ? pic(`art/face_${d.boss}.webp`) : null, document.fonts.load(`40px ${BIG}`, 'Shall ' + stamp + t.join('') + '0123456789,').catch(() => {}), document.fonts.load('900 40px "Zen Maru Gothic"', 'abc').catch(() => {})]);
    const cover = (im, x, y, w, h, fx = .5, fy = .5, z = 1) => { const r = Math.max(w / im.width, h / im.height) * z, a = im.width * r, b = im.height * r; g.drawImage(im, x + (w - a) * fx, y + (h - b) * fy, a, b) };
    const shape = p => { g.beginPath(); p.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath() };
    const text = (s, x, y, z, fill, max, { edge = 0, ec = INK, al = 'left', f = BIG, w = '400', drop = 0, dc = RED } = {}) => { g.textAlign = al; g.font = `${w} ${z}px ${f}`; const m = g.measureText(s).width; if (max && m > max) { z *= max / m; g.font = `${w} ${z}px ${f}` } if (drop) { g.fillStyle = dc; g.fillText(s, x + drop, y + drop) } if (edge) { g.lineJoin = 'round'; g.lineWidth = edge; g.strokeStyle = ec; g.strokeText(s, x, y) } g.fillStyle = fill; g.fillText(s, x, y); return z };
    // the place, in the colour of her outfit
    cover(bg, 0, 0, S, S, .3, .5); let q = g.createLinearGradient(0, 0, S * .7, S); q.addColorStop(0, `rgba(${k.c},.42)`); q.addColorStop(.55, 'rgba(23,16,43,.62)'); q.addColorStop(1, 'rgba(23,16,43,.86)'); g.fillStyle = q; g.fillRect(0, 0, S, S);
    g.fillStyle = 'rgba(255,255,255,.13)'; for (let y = 0; y < 26; y++) for (let x = 0; x < 26; x++) { const r = 5.4 * Math.max(0, 1 - (x + y) / 24); if (r > .5) { g.beginPath(); g.arc(x * 22 + (y % 2) * 11, y * 19, r, 0, 7); g.fill() } }
    // her picture in a slanted manga panel
    const P = [[560, -20], [1120, -20], [1120, 880], [420, 880]]; shape(P); g.lineJoin = 'miter'; g.lineWidth = 44; g.strokeStyle = INK; g.stroke(); g.lineWidth = 22; g.strokeStyle = PAPER; g.stroke(); g.save(); shape(P); g.clip(); const [fx, fy] = (k.pos || '50% 0').split(' ').map(v => parseFloat(v) / 100); cover(art, 420, 0, 660, 880, fx, fy); g.restore();
    // the name of the game
    g.save(); g.transform(1, 0, -.12, 1, 0, 0); text('Shall', 62, 132, 104, '#fff', 0, { edge: 18, drop: 7 }); text('Strike', 62, 236, 104, '#fff', 0, { edge: 18, drop: 7 }); g.restore();
    // the boss, with a stamp
    if (face) { const F = [[92, 300], [444, 300], [398, 650], [46, 650]]; shape(F); g.lineWidth = 34; g.strokeStyle = INK; g.stroke(); g.lineWidth = 18; g.strokeStyle = `rgb(${BOSSES[d.boss].c})`; g.stroke(); g.save(); shape(F); g.clip(); cover(face, 46, 300, 398, 350, .5, d.week ? .55 : .3); if (d.end !== 'down') { g.globalCompositeOperation = 'saturation'; g.fillStyle = 'rgba(120,120,120,.55)'; g.fillRect(0, 280, 460, 400) } g.restore();
      g.save(); g.translate(322, 662); g.rotate(-.16); g.font = `400 86px ${BIG}`; const w = g.measureText(stamp).width + 40; g.fillStyle = d.end === 'down' ? INK : RED; g.fillRect(-w / 2, -62, w, 112); g.lineWidth = 6; g.strokeStyle = '#fff'; g.strokeRect(-w / 2 + 9, -53, w - 18, 94); text(stamp, 0, 30, 82, '#fff', 0, { al: 'center' }); g.restore() }
    // what happened
    const y0 = face ? 0 : -210; text(t[0], 52, 760 + y0, t[0].length > 9 ? 58 : 44, '#fff', 372, { edge: 14 }); text(t[1], 52, 822 + y0, 62, SUN, 372, { edge: 16 });
    // the score
    shape([[-20, 868], [1100, 838], [1100, 1000], [-20, 1000]]); g.fillStyle = INK; g.fill(); g.lineWidth = 8; g.strokeStyle = PAPER; g.stroke(); text(num(d.score), 48, 980, 116, SUN, 560); text(d.level, 1034, 916, 42, '#fff', 390, { al: 'right' }); text((d.week ? '' : d.hard + ', ') + (d.week ? 'Weekly Boss' : d.end === 'all' ? 'whole story' : d.place), 1034, 968, 34, '#d9cef0', 390, { al: 'right', f: '"Zen Maru Gothic",sans-serif', w: '900' });
    g.fillStyle = RED; g.fillRect(0, 1000, S, 80); text('Play free in your browser', 48, 1052, 33, '#fff', 0, { f: '"Zen Maru Gothic",sans-serif', w: '900' }); text('shallstrike.win', 1034, 1055, 42, '#fff', 0, { al: 'right' });
    return c;
  }
  const blob = (c, t, q) => new Promise((ok, no) => { try { c.toBlob(b => b ? ok(b) : no(), t, q) } catch (e) { no(e) } });
  const say = t => { $('shmsg').textContent = t }, file = () => new File([jpg], 'shall-strike.jpg', { type: 'image/jpeg' }), canFile = () => { try { return !!(jpg && navigator.canShare?.({ files: [file()] })) } catch { return false } };
  const touch = () => matchMedia('(pointer:coarse)').matches;
  const soon = p => Promise.race([p.then(() => true, () => false), new Promise(r => setTimeout(r, 900, false))]); // a browser that asks first must not block the click
  const copyPic = () => png && window.ClipboardItem && navigator.clipboard?.write ? soon(navigator.clipboard.write([new ClipboardItem({ 'image/png': png })])) : Promise.resolve(false);
  const copyText = () => navigator.clipboard?.writeText ? soon(navigator.clipboard.writeText(words(now) + ' ' + URL_)) : Promise.resolve(false);
  function go(u, t) { const w = window.open(u, '_blank'); if (w) { try { w.opener = null } catch {} say(t) } else { const a = document.createElement('a'); a.href = u; a.target = '_blank'; a.rel = 'noopener'; a.textContent = 'Open it here'; $('shmsg').replaceChildren('Your browser blocked the new tab. ', a, '.') } }
  function save() { if (!jpg) return false; const a = document.createElement('a'), u = URL.createObjectURL(jpg); a.href = u; a.download = 'shall-strike.jpg'; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 2e4); return true }
  async function sheet(o) { try { await navigator.share(o); say('Done. Now they know.') } catch (e) { if (e.name !== 'AbortError') { save(); say('That did not work. I saved the picture instead.') } } }
  const act = {
    async x() { const c = !touch() && await copyPic(); go('https://x.com/intent/post?' + new URLSearchParams({ text: words(now), url: URL_ }), c ? 'Picture copied. Paste it into the post.' : 'Your words are in. Post it.') },
    async f() { const c = await copyText(); go('https://www.facebook.com/sharer/sharer.php?' + new URLSearchParams({ u: URL_ }), c ? 'Your words are copied. Paste them into the post.' : now.h || now.list ? 'The link is in. Add your friends.' : 'The link is in. Add your score.') },
    async i() { if (touch() && canFile()) { say('Pick Instagram in the menu.'); return sheet({ files: [file()] }) } const s = save(), c = await copyText(); go('https://www.instagram.com/', `${s ? 'Picture saved' : 'Take a screenshot'}${c ? ', words copied' : ''}. On Instagram, press + and pick it.`) },
    s() { say(save() ? 'Saved. Look in your downloads.' : 'The picture is not ready yet.') },
    m() { sheet({ files: [file()], text: words(now) + ' ' + URL_ }) },
  };
  async function open(d) {
    const n = ++turn; now = d; png = jpg = null; say('Painting your picture'); $('share').classList.add('wait'); $('shpic').removeAttribute('src'); $('shm').hidden = true; $('share').showModal(); $('share').scrollTop = 0; $('shx_').focus({ preventScroll: true });
    try { const c = await paint(d), [a, b] = await Promise.all([blob(c, 'image/jpeg', .92), blob(c, 'image/png')]); if (n !== turn) return; jpg = a; png = b; if (shown) URL.revokeObjectURL(shown); shown = URL.createObjectURL(jpg); $('shpic').src = shown; $('shpic').alt = d.list ? `Five friends from the vending machine: ${d.list.map(h => h.n).join(', ')}.` : d.h ? `${d.h.n}, ${STARS[d.h.s].toLowerCase()}, from the vending machine.` : `${head(d).join(' ')}. ${num(d.score)} points on ${d.level}.`; $('shm').hidden = !(touch() && canFile()); say('') }
    catch (e) { if (n === turn) say('No picture this time. The links still work.') } finally { if (n === turn) $('share').classList.remove('wait') }
  }
  for (const [id, k] of [['shx_', 'x'], ['shf', 'f'], ['shi', 'i'], ['shs', 's'], ['shm', 'm']]) $(id).onclick = () => { if (k !== 'x' && k !== 'f' && $('share').classList.contains('wait')) return; act[k]() };
  $('shclose').onclick = () => $('share').close(); $('share').addEventListener('mousedown', e => { if (e.target === $('share')) $('share').close() });
  return { open, paint, words };
})();
