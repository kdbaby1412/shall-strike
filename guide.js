// The little guide book on the home screen. Each spread is [left page, right page].
window.GUIDE = (() => {
  const it = (k, n, t) => `<li><i><img src="art/it_${k}.webp" alt=""></i><div><b>${n}</b><p>${t}</p></div></li>`;
  const sk = i => { const s = SKINS[i], one = (x, l, key) => `<div class="gs"><img src="art/i_${s.id}_${l}.webp" alt=""><div><b>${x[0]}</b><kbd class="only-mouse">${key}</kbd><p>${x[2]}</p></div></div>`; return `<h4>${s.n}</h4>${one(s.q, 'q', 'A')}${one(s.e, 'e', 'D')}` };
  return () => [
    [`<h3>Jump and dodge</h3><canvas id="gdemo" width="640" height="250" role="img" aria-label="Shall jumping with a pink afterimage behind her"></canvas>
      <p class="only-mouse"><kbd>↑</kbd> <kbd>↓</kbd> jump to another level.</p><p class="only-touch"><b>Tap a level</b> to jump there.</p>
      <p>For a blink at the start of every jump, <b>nothing can hit you</b>. Wait until the shot is close, then jump.</p><p>The flash needs a moment to recharge, so don’t jump nonstop.</p>`,
     `<h3>Fight back</h3><p>Shall shoots by herself. <span class="only-mouse"><kbd>Space</kbd> or a <b>click</b> adds a strong beam.</span><span class="only-touch"><b>Every tap</b> adds a strong beam.</span></p>
      <p class="only-mouse"><kbd>A</kbd> and <kbd>D</kbd> use her two skills.</p><p class="only-touch">The <b>two round buttons</b> use her skills.</p>
      <p>Skills recharge by themselves, and you can save up to <b>3</b> of each.</p><p class="dz"><svg viewBox="0 0 40 36" width="40" height="36" aria-hidden="true"><path d="M20 4 36 31H4Z" fill="#ffd21f" stroke="#e3122f" stroke-width="5" stroke-linejoin="round"/><path d="M18 13h4l-1 9h-2zM18.500 24h3v3h-3z" fill="#17102b"/></svg><span>A blinking <b class="red">danger sign</b> means that level is about to be hit. Leave it.</span></p><p>In boss fights, only the <b>white dot</b> on her chest can be hit. When its ring is full, the flash is ready.</p>`],
    [`<h3>Catch these</h3><ul class="gi">${it('heart', 'Heart', 'One more heart, up to 5.')}${it('charge', 'Blue potion', 'One more use of both skills.')}${it('power', 'Winged star', 'Stronger shots.')}</ul>`,
     `<h3>And these</h3><ul class="gi">${it('shield', 'Charm', 'Blocks the next hit.')}${it('fury', 'Red mask', 'Double damage for 7 seconds.')}${it('clover', 'Lucky cat', 'A surprise. Usually a nice one.')}${it('bomb', 'Bomb', 'Do not catch this one. Shoot it near enemies.')}</ul>`],
    [`<h3>Skills</h3>${sk(0)}${sk(1)}${sk(2)}`, `${sk(3)}${sk(4)}${sk(5)}`],
    [`<h3>Beating a boss</h3><p>At <b>half health</b> every boss changes its attacks. Save your skills for that.</p><p>Watch the boss, not your shots. Most shots come straight at you.</p><p>Low on hearts? The helicopter drops more hearts when you are hurt.</p><p>Lost? You start again right at the boss.</p><div class="gboss" aria-hidden="true">${STAGES.map(s => `<img src="art/face_${s.boss}.webp" alt="">`).join('')}</div>`,
     `<h3>Prizes</h3><p>Every stage you win gives you a <b>card</b> and the boss’s <b>song</b>. Both are in Achievements. Harder levels give <b>rarer cards</b>, and your first win over Stage 10 always gives an <b>Ultra</b>.</p><p>For a high place on the <b>Ladder</b>, win fast and keep your hearts. <b>Shall Strike</b> (hard) and <b>Shall Perish</b> (maniac) give more points, <b>Shall Chill</b> (easy) fewer.</p><p>Let a shot just miss you while you jump: <b>Close!</b> gives extra points and recharges your skills.</p><img class="gsit" src="art/sit.webp" alt="Shall sitting on a giant can">`],
  ];
})();
