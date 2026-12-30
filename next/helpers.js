// The friends in Shall's vending machine. s: stars, who: which boss they were, sk: their one move, jp: its Japanese name, d: what it does, call: what Shall says as she phones them, got: what she says when the can opens
window.HELPERS = [
  { id: 'gold', who: 'gold', s: 2, n: 'Goldteiger2000', sk: 'Blessed Bonk', jp: '祝福の一撃', c: '255,200,80', d: 'My shots hit 50% harder for 10 seconds.', call: 'Bless something. Fast.', got: 'The helmet didn’t fit in the can. He made it fit.' },
  { id: 'prin', who: 'prin', s: 2, n: 'Nyxia', sk: 'By Royal Order', jp: '王女の勅命', c: '120,255,214', d: 'Every enemy shot on the screen turns into a butterfly.', call: 'Tell them to stop. In your princess voice.', got: 'She says she’s not a prize. She came out of a vending machine.' },
  { id: 'math', who: 'math', s: 2, n: 'Mathias Emrys', sk: 'One More Encore', jp: '終わらぬアンコール', c: '50,255,170', d: 'Both my skills, full again. All three charges.', call: 'Encore. Yes, really. Don’t cry.', got: 'He’s already playing. I haven’t even put him down.' },
  { id: 'evilos', who: 'evilos', s: 2, n: 'Evilos', sk: 'Good Girl, Hera', jp: '忠犬ヘラ疾走', c: '255,170,80', d: 'Hera runs through all three levels. She is on fire. She likes it.', call: 'I don’t need you. I need the dog.', got: 'Finally. The dog. And some guy.' },
  { id: 'aur', who: 'aur', s: 3, n: 'Aurelia', sk: 'Told You So', jp: '運命の眼', c: '60,255,140', d: 'She sees it coming. The next 2 hits miss me.', call: 'Where do I stand? Quick.', got: 'She says she knew I’d pull her. Of course she did.' },
  { id: 'nyx', who: 'nyx', s: 2, n: 'Nyxia Mel Beaumont', sk: 'Last Rodeo', jp: '真夜中の投げ縄', c: '120,255,190', d: 'One lasso, every monster. They hang still for 5 seconds.', call: 'Yes, with the hat.', got: 'Same friend. Better hat. I’ll allow it.' },
  { id: 'kaleb', who: 'kaleb', s: 3, n: 'Kaleb Draconius', sk: 'Nine Bolts', jp: '九頭雷光', c: '120,180,255', d: 'Nine lightning bolts across all three levels. None of them are for me.', call: 'Make the angry face. That one. Hold it.', got: 'Nine faces, one can. He looks thrilled. All nine of them.' },
  { id: 'main', who: 'main', s: 3, n: 'Maineiac', sk: 'Nine Hundred Pages', jp: '銀蛇召喚', c: '176,130,255', d: 'His silver serpent bites everything on the screen.', call: 'Skip to the part with the snake.', got: 'He’s telling me how it ends. Nobody asked.' },
  { id: 'dok', who: 'dok', s: 3, n: 'Doktor Plaque', sk: 'House Call', jp: '鴉の往診', c: '255,60,60', d: 'A storm of ravens hits everything. And I get 2 hearts back.', call: 'It hurts. No, I won’t say where.', got: 'He says one can a day. He is the can.' },
  { id: 'dra', who: 'dra', s: 4, n: 'Draconia', sk: 'The Night Stands Still', jp: '永夜凍結', c: '150,255,200', d: 'Time stops for everybody but me. Then the ice dragon.', call: 'You can stop the clock now. Just this once.', got: '...Okay. I’m not crying. The can is sweating.' },
  { id: 'aday', who: 'aday', s: 4, n: 'AdayASMR', sk: 'Finale in Gold', jp: '黄金の終楽章', c: '255,206,96', d: 'His whole orchestra, on every level. Then double damage for 10 seconds.', call: 'Loud. The opposite of what you usually do.', got: 'Shh. He’s asleep in there. No, wait. He’s recording.' },
  // the monsters are the 1-star cards: no cut-in, just a boost for 5 seconds. Every new player gets one of the first three
  { id: 'pump', pet: 'pump', s: 1, n: 'Pumpkin', sk: 'Small Fry', jp: 'かぼちゃの意地', c: '255,150,60', d: 'My shots hit 30% harder for 5 seconds.', got: 'It followed me home. I didn’t say yes.' },
  { id: 'ghost', pet: 'ghost', s: 1, n: 'Ghost', sk: 'Five More Minutes', jp: 'あと五分', c: '190,170,255', d: 'Their shots fly half as fast for 5 seconds.', got: 'It’s tired. Same.' },
  { id: 'book', pet: 'book', s: 1, n: 'Book', sk: 'Cheat Sheet', jp: 'カンニング', c: '110,190,255', d: 'My skills refill three times as fast for 5 seconds.', got: 'It knows the answers. It judges me anyway.' },
  { id: 'bat', pet: 'bat', s: 1, n: 'Bat', sk: 'Sticky Wings', jp: 'つまみ食い', c: '200,150,255', d: 'Every item flies to me for 5 seconds.', got: 'It’s drooling on my things.' },
  { id: 'wolf', pet: 'wolf', s: 1, n: 'Wolf', sk: 'Zoomies', jp: '大はしゃぎ', c: '130,190,255', d: 'My flash is always ready for 5 seconds.', got: 'Sit. SIT. ...Fine. Run.' },
  { id: 'skel', pet: 'skel', s: 1, n: 'Skeleton', sk: 'Bone to Pick', jp: '骨のある奴', c: '255,120,120', d: 'My shots go straight through monsters for 5 seconds.', got: 'He’s mostly bones. It’s all attitude.' },
];
// What the machine sells. One pool runs 14 days, then the next one takes its place. Friends a player has drawn stay theirs for good.
window.POOLS = [
  { n: 'Shall We Begin?', say: 'Old friends first. Slightly dented. Still cold.', ids: ['dra', 'main', 'math', 'aur', 'kaleb', 'nyx', 'pump', 'ghost', 'book'] },
];
// Tabs: for a win (Easy, Normal, Hard, Maniac, weekly boss), for a spare card, for one can; chances by stars. The rules themselves are in wallet.js
window.TABS = { win: [15, 20, 30, 45, 65], lose: [[2, 4], [3, 6], [4, 8], [6, 12], [8, 16]], pity: 50, quest: [10, 15, 20, 15], week: [50, 50, 60, 60, 80], feat: 100, back4: 65, spare: { normal: 10, rare: 15, legendary: 45, ultra: 105 }, cost: 50, up: .8, rate: [0, 63, 30, 5, 2] };
// Chapter 2's ten: in the machine for everybody since the end of December
window.HELPERS.push(
  { id: 'spada', who: 'spada', s: 3, n: 'Spada', sk: 'Borrowed Time', jp: '借りた時間', c: '90,235,225', d: 'All their shots stop in the air. Then they fly back.', call: 'Your watch works. Mostly. Use it.', got: 'He checked his pockets first. Rude. Correct, but rude.' },
  { id: 'rael', who: 'rael', s: 2, n: 'Dominus Rael', sk: 'Eclipse Draw', jp: '日蝕抜刀', c: '255,96,70', d: 'One cut. All three levels. Every shot gone.', call: 'Eight slices, please.', got: 'He bowed to the can. The can deserved it.' },
  { id: 'aden', who: 'aden', s: 3, n: 'Aden Lonestar', sk: 'Never Misses', jp: '必中の星', c: '190,160,255', d: 'His arrows find everybody by themselves for 8 seconds.', call: 'Hit something. Anything but me.', got: 'He says he never misses. He missed the exit of the can.' },
  { id: 'moka', who: 'moka', s: 4, n: 'Moka Busujima', sk: 'Drum Roll', jp: '開演の合図', c: '255,110,170', d: 'Cannons! Confetti! Everybody forgets to shoot for 5 seconds. The boss too.', call: 'Showtime. Bill me later.', got: 'She came with her own spotlight. Where was it?' },
  { id: 'storm', who: 'storm', s: 2, n: 'StormJ', sk: 'Say Hi, Sheila', jp: 'シーラの挨拶', c: '150,240,110', d: 'A giant fern slams down. On all three levels.', call: 'Is Sheila hungry? She is now.', got: 'There’s a leaf in the can too. It’s growing.' },
  { id: 'james', who: 'james', s: 4, n: 'James', sk: 'Hammer Time', jp: '鉄槌の刻', c: '255,170,80', d: 'The floor shakes. Three times. Everything that stands falls over.', call: 'Indoor voice off.', got: 'I heard him before the can fell.' },
  { id: 'aria', who: 'aria', s: 4, n: 'Aria', sk: 'Biscuit, Fetch', jp: '取ってこい', c: '170,150,255', d: 'A giant wolf bites everything and brings me every item. And two hearts.', call: 'Not you. The dog. ...The wolf. Sorry.', got: 'She sighed. The wolf didn’t. Hi, Biscuit.' },
  { id: 'ingil', who: 'ingil', s: 2, n: 'Ingil', sk: 'Thorn Wall', jp: '茨の城壁', c: '255,90,120', d: 'A hedge of thorns stops every shot for 5 seconds.', call: 'You don’t have to talk. Just grow.', got: '“...” That’s a yes.' },
  { id: 'genie', who: 'genie', s: 4, n: 'Genie', sk: 'Golden Chapter', jp: '第一章・黄金竜', c: '255,214,110', d: 'A dragon of golden ink flies through everything. Then my skills are free for 8 seconds.', call: 'I’ll bring the book back. Read it out loud first.', got: 'She stamped the can. It’s due in two weeks.' },
  { id: 'yuna', who: 'yuna', s: 4, n: 'Han Yuna', sk: 'Dev Mode', jp: '開発者モード', c: '255,120,240', d: 'She opens this game in her editor and deletes everything. Then I’m in god mode: nobody takes my last heart for 10 seconds.', call: 'Fix the game. In my favour.', got: 'She wants her headphones. I can’t hear her. Headphones.' },
);
// the pools after this one, two weeks each. free: places still open for somebody new
window.HELPERS.push({ id: 'lily', who: 'lily', s: 4, n: 'Lily', sk: 'The Grand Marionette', jp: '大いなる人形', c: '70,240,160', d: 'Her giant puppet slams all three levels. Then every monster hangs on its strings.', call: 'Pull a string. Any string. Not mine.', got: 'She looked for strings first. There were none. She smiled.' });
// the present for everybody, once (WELCOME in wallet.js). Never in the machine
window.HELPERS.push({ id: 'remi', who: 'remi', s: 3, n: 'Remi Hayate', sk: 'Express Delivery', jp: '一分遅れの速達', c: '255,190,90', d: 'One heart, and a bubble that stops one hit.', call: 'You’re late. One minute. Again.', got: 'She delivered herself. I can’t return her. I asked.' });
// a weekly boss as a friend: 4 stars, only on this poster, only for two weeks (LIMIT in wallet.js), never on the others
window.LIMITED = { lily: { n: 'Shall We Pull Strings?', say: 'Two weeks. No strings attached. One, maybe.', ids: ['lily', 'main', 'math', 'aur', 'nyx', 'kaleb', 'pump', 'ghost', 'book'] }, aday: { n: 'Shall We Dance?', say: 'Two weeks. Then he’s gone, and so is the music.', ids: ['aday', 'main', 'math', 'aur', 'kaleb', 'prin', 'bat', 'wolf', 'skel'] } };
// the poster that never changes: everybody who can help already, but no weekly boss
window.ANYONE = { n: 'Shall Take Anyone', say: 'Almost everybody in one machine. No favourites. Officially.', ids: ['dra', 'dok', 'gold', 'evilos', 'main', 'math', 'aur', 'kaleb', 'nyx', 'prin', 'spada', 'rael', 'aden', 'moka', 'storm', 'james', 'aria', 'ingil', 'genie', 'yuna', 'pump', 'ghost', 'book', 'bat', 'wolf', 'skel'] };
window.SOON = [
  { n: 'Shall We Continue?', ids: ['dok', 'ingil', 'prin', 'spada', 'bat', 'wolf', 'skel'], free: 2 },
  { n: 'Shall Return It Tomorrow', ids: ['moka', 'gold', 'evilos', 'aden', 'rael', 'storm'], free: 2 },
  { n: 'Shall Miss the Bus', ids: ['yuna', 'aria', 'genie', 'james'], free: 4 },
];
// the stars: drawn at random, except Draconia, Doktor Plaque, Moka, Genie and Han Yuna (4). A weekly boss is always 4, a monster always 1
{ const S = {dra: 4, yuna: 4, dok: 4, moka: 4, gold: 4, evilos: 4, aria: 4, math: 3, ingil: 2, aden: 3, main: 3, genie: 4, aur: 3, rael: 2, prin: 2, aday: 4, james: 4, nyx: 2, kaleb: 2, storm: 2, spada: 3}, T = { prin: 'For 3 seconds every enemy shot turns into a butterfly.', bat: 'Every item flies to me for 5 seconds.',
  gold: 'My shots hit twice as hard for 10 seconds.', evilos: 'Hera runs through all three levels. On fire. Then she does it again.', dok: 'A storm of ravens hits everything. And I get 3 hearts back.', math: 'Both my skills, full again. Then they refill three times as fast for 5 seconds.' };
  for (const h of HELPERS) { if (S[h.id]) h.s = S[h.id]; if (T[h.id]) h.d = T[h.id] } }

// what Shall writes about her friends, shown in Achievements under "My Friends"
window.NOTES = {
 "gold": "He takes the helmet off to eat. We all look away. We all saw the crumbs.",
 "prin": "Her feet hurt. She says royalty doesn’t limp. I carry spare slippers now. Don’t tell her.",
 "nyx": "Same Nyx, new hat. She thinks it’s a disguise. I say howdy and nobody gets hurt.",
 "math": "Plays sad songs at parties. Cries at his own sad songs. I clapped once. He still talks about it.",
 "evilos": "Comes with a dog. No, the dog comes with him. I bring treats for one of them.",
 "aur": "She sees the future. She still walks into doors. She says that was meant to happen.",
 "kaleb": "Nine faces, all grumpy. There’s a tenth one and it smiles. I’ve seen it. He says I haven’t.",
 "main": "He tells me how every book ends. I tell him to stop. Then I ask what happened to the dragon.",
 "dok": "He says I should drink more water. I drink cold things from cans. We’ve agreed to disagree.",
 "dra": "She stopped the clock so nobody would leave. You could just ask, you know. I’d have stayed. Probably. Yes.",
 "aday": "He whispers for a living. Then he hits a piano like it owes him money. Respect.",
 "remi": "Always one minute late. Always shows up. I’ve decided the second part counts.",
 "spada": "I kept his watch for ten years. Now he counts my minutes. Out loud. Worth it.",
 "rael": "Very serious face. Very serious sword. Cuts a perfect pizza. He’s proud of it. He won’t say so. I will.",
 "aden": "Never misses. Cried because I gave his arrow five stars. I’ve told everybody.",
 "moka": "I went to her show four hundred times. For the popcorn. That’s my story and I’m sticking to it.",
 "storm": "He talks to plants. Now one of them answers. That’s a bit my fault. Sheila says hi.",
 "james": "He’s whispering. That’s what whispering sounds like up there. Great kilt. Even better blanket.",
 "aria": "She says I stole her wolf’s heart. I didn’t steal it. I paid. In sausages.",
 "ingil": "Never talks. Best listener I have. And the mask? My finest work. Signed on the inside.",
 "genie": "No wishes. I checked. Three times. But she let me off the fine, and I’m not allowed to tell anyone. Oops.",
 "yuna": "Builds whole games before lunch. Says I’m a bug in all of them. I say feature. The headphones stay here.",
 "pump": "It rolls after me. It doesn’t pay rent. I’ve stopped asking.",
 "ghost": "Dead tired. That was its joke. I didn’t laugh. You could hear.",
 "book": "It knows everything. It also corrects my spelling. We’re on a break.",
 "bat": "Brings me presents. Half of them were mine already.",
 "wolf": "Good boy. Fast boy. No idea where he’s going. Same.",
 "skel": "No guts. Comes along anyway. That’s more than most people do.",
 "lily": "She says nobody pulls her strings. I pulled one. Something fell off. We don’t talk about it."
};
