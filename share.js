// The Share button: paints a picture of the run and opens X, Facebook or Instagram.
// Nothing is sent anywhere by the game itself. The player posts it, or not.
window.SHARE = (() => {
  const URL_ = 'https://shallstrike.win/', S = 1080, INK = '#17102b', PAPER = '#fbf8ff', SUN = '#ffd34d', RED = '#d8123c', BIG = '"Dela Gothic One","Zen Maru Gothic",sans-serif', $ = id => document.getElementById(id), num = n => Math.round(n).toLocaleString('en');
  let png = null, jpg = null, now = null, turn = 0, shown = '';
  const pic = src => new Promise((ok, no) => { const i = new Image; i.onload = () => ok(i); i.onerror = no; i.src = src });
  // d: { end: 'boss' | 'all' | 'down', boss, place, score, level, hard, skin, week, bg }
  const head = d => d.end === 'all' ? ['I beat', 'all 10 bosses'] : d.end === 'boss' ? ['I beat', BOSSES[d.boss].n] : d.boss ? [BOSSES[d.boss].n, 'got me'] : ['I fell at', d.place];
  const words = d => { const b = d.boss && BOSSES[d.boss].n, s = num(d.score); return (d.end === 'all' ? `Ten bosses down, ${s} points, and I finally got my drink. Your turn.` : d.end === 'boss' ? `${b} is down. ${s} points on ${d.hard}. Your turn.` : b ? `${b} got me at ${s} points. Do better.` : `I fell at ${d.place} with ${s} points. Do better.`) + ' #ShallStrike' };

  async function paint(d) {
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
    async f() { const c = await copyText(); go('https://www.facebook.com/sharer/sharer.php?' + new URLSearchParams({ u: URL_ }), c ? 'Your words are copied. Paste them into the post.' : 'The link is in. Add your score.') },
    async i() { if (touch() && canFile()) { say('Pick Instagram in the menu.'); return sheet({ files: [file()] }) } const s = save(), c = await copyText(); go('https://www.instagram.com/', `${s ? 'Picture saved' : 'Take a screenshot'}${c ? ', words copied' : ''}. On Instagram, press + and pick it.`) },
    s() { say(save() ? 'Saved. Look in your downloads.' : 'The picture is not ready yet.') },
    m() { sheet({ files: [file()], text: words(now) + ' ' + URL_ }) },
  };
  async function open(d) {
    const n = ++turn; now = d; png = jpg = null; say('Painting your picture'); $('share').classList.add('wait'); $('shpic').removeAttribute('src'); $('shm').hidden = true; $('share').showModal(); $('share').scrollTop = 0; $('shx_').focus({ preventScroll: true });
    try { const c = await paint(d), [a, b] = await Promise.all([blob(c, 'image/jpeg', .92), blob(c, 'image/png')]); if (n !== turn) return; jpg = a; png = b; if (shown) URL.revokeObjectURL(shown); shown = URL.createObjectURL(jpg); $('shpic').src = shown; $('shpic').alt = `${head(d).join(' ')}. ${num(d.score)} points on ${d.level}.`; $('shm').hidden = !(touch() && canFile()); say('') }
    catch (e) { if (n === turn) say('No picture this time. The links still work.') } finally { if (n === turn) $('share').classList.remove('wait') }
  }
  for (const [id, k] of [['shx_', 'x'], ['shf', 'f'], ['shi', 'i'], ['shs', 's'], ['shm', 'm']]) $(id).onclick = () => { if (k !== 'x' && k !== 'f' && $('share').classList.contains('wait')) return; act[k]() };
  $('shclose').onclick = () => $('share').close(); $('share').addEventListener('mousedown', e => { if (e.target === $('share')) $('share').close() });
  return { open, paint, words };
})();
