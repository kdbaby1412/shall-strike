// The little guide book on the home screen. Each spread is [left page, right page].
window.GUIDE = (() => {
  const it = (k, n, t) => `<li><i><img src="art/it_${k}.webp" alt=""></i><div><b>${n}</b><p>${t}</p></div></li>`;
  const sk = i => { const s = SKINS[i], one = (x, l, key) => `<div class="gs"><img src="art/i_${s.id}_${l}.webp" alt=""><div><b>${x[0]}</b><kbd class="only-mouse" data-k="${l === 'q' ? 0 : 1}">${key}</kbd><p>${x[2]}</p></div></div>`; return `<h4>${s.n}</h4>${one(s.q, 'q', 'A')}${one(s.e, 'e', 'D')}` };
  return () => [
    [`<h3>Don’t get hit</h3><canvas id="gdemo" width="640" height="250" role="img" aria-label="Shall jumping with a pink afterimage behind her"></canvas>
      <p class="only-mouse"><kbd>↑</kbd> <kbd>↓</kbd> and I jump.</p><p class="only-touch"><b>Tap a level</b> and I jump there.</p>
      <p>As a jump starts, <b>nothing can hit me</b>. Wait for the shot. Then go.</p><p>Don’t spam it. The flash needs a moment.</p>`,
     `<h3>Hit back</h3><p>I shoot by myself. <span class="only-mouse"><kbd data-k="f">Space</kbd><span class="only-key"> or a <b>click</b></span> adds a big beam.</span><span class="only-touch"><b>Every tap</b> adds a big beam.</span></p>
      <p class="only-mouse"><kbd data-k="0">A</kbd> <kbd data-k="1">D</kbd> are my skills. Save up to <b>3</b> of each.</p><p class="only-touch">The <b>round buttons</b> are my skills. Save up to <b>3</b> of each.</p>
      <p class="dz"><svg viewBox="0 0 40 36" width="40" height="36" aria-hidden="true"><path d="M20 4 36 31H4Z" fill="#ffd21f" stroke="#e3122f" stroke-width="5" stroke-linejoin="round"/><path d="M18 13h4l-1 9h-2zM18.500 24h3v3h-3z" fill="#17102b"/></svg><span><b class="red">This sign?</b> Leave that level. Now.</span></p><p>Boss fight: only the <b>white dot</b> on my chest can be hit. Ring full, flash ready.</p>`],
    [`<h3>Catch these</h3><ul class="gi">${it('heart', 'Heart', 'One back. Five is the limit.')}${it('charge', 'Blue potion', 'Both skills, one more time.')}${it('power', 'Winged star', 'Stronger shots.')}</ul>`,
     `<h3>And these</h3><ul class="gi">${it('shield', 'Charm', 'Eats the next hit.')}${it('fury', 'Red mask', 'Double damage, 7 seconds.')}${it('clover', 'Lucky cat', 'A surprise. Usually a nice one.')}${it('bomb', 'Bomb', 'Not a snack. Shoot it.')}</ul>`],
    [`<h3>My skills</h3>${sk(0)}${sk(1)}${sk(2)}`, `${sk(3)}${sk(4)}${sk(5)}`],
    [`<h3>Bosses</h3><p><b>Half health:</b> new tricks. Save my skills for that.</p><p><b>Quarter health</b> on Hard and Maniac: an <b class="red">ultimate</b>. It hits all three levels in turn. Go where there is no danger sign.</p><p>Watch the boss, not me. I know, it’s hard.</p><p>Hurt? The helicopter brings more hearts.</p><p>Lost? Straight back to the boss. No walking.</p><div class="gboss" aria-hidden="true">${STAGES.map(s => `<img src="art/face_${s.boss}.webp" alt="">`).join('')}</div>`,
     `<h3>Prizes</h3><p>Win a stage: one <b>card</b>, one <b>song</b>. Harder level, rarer card. First win over Stage 10: an <b>Ultra</b>.</p><p>For the <b>Ladder</b>: be fast, keep your hearts. Harder levels pay more.</p><p><b>Close!</b> means a shot just missed me mid-jump. More points, faster skills.</p><img class="gsit" src="art/sit.webp" alt="Shall sitting on a giant can">`],
    [`<h3>The Weekly Boss</h3><img class="gwk" src="art/weekly/cover.webp" alt="AdayASMR at his piano"><p>One stage, <b>Maniac</b> only. His orchestra, his haunted piano, then <b>AdayASMR</b> himself.</p><p>Every quarter of his health, a <b>new skill</b>. He hits <b>on the beat</b>. So listen.</p>`,
     `<h3>His ladder</h3><ul class="gi">${it('dheart', 'Double heart', 'Two hearts. Only in his stage.')}</ul><p>Every run counts, even the sad ones. Always from the start.</p><p>Win: your Shall card, plus a bonus chance for one of his. <b>${WEEKS[0].drop.legendary}%</b> Legendary, <b>${WEEKS[0].drop.ultra}%</b> Ultra.</p><p>He stays <b>one week</b>. Then somebody else is rude to me.</p>`],
  ];
})();
