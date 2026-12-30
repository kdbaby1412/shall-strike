// Words, stages, heroes and bosses. Everything a person might want to edit is in this file.
window.STORY = {
  open: [
    ['', 'The Academy Reunion. One night every ten years, everybody comes back.'],
    ['', 'Tonight the clock struck twelve. Then it struck twelve again. It has been midnight for eleven hours.'],
    ['s', 'My drink was meant to arrive at 12:05.', 2],
    ['s', 'It is still 12:00.', 8],
    ['s', 'I am going to find whoever broke the clock.', 3],
  ],
  end: [
    ['', 'Somewhere above the castle, a clock coughs, and says 12:01.'],
    ['', 'At 12:05 the delivery arrives. One can. Ten people.'],
    ['s', 'One sip each. I am counting.', 2],
    ['', 'It was warm. It was flat. It was the best one she ever had.'],
    ['', 'You can’t keep people by stopping the clock. You keep them by turning up for breakfast.'],
  ],
};
window.SKINS = [
  { id: 'academy', mv: 'broom', mz: [27, 32], n: 'Academy Shall', line: 'Came for the reunion. Stayed for the drink.', c: '216,18,60', art: 'art_academy2.webp', th: 'th_academy.webp', pos: '58% 12%', q: ['Crimson Beam', '紅閃砲', 'One giant beam. Their shots burn up.'], e: ['Shadow Step', '影歩', 'Time slows down. Nothing touches me. I hit harder.'] },
  { id: 'dragon', mv: 'fly', mz: [19, 37], n: 'Dragon Shall', line: 'Yes, the tail is real. Stop asking.', c: '255,70,130', art: 'art_dragon.webp', pos: '48% 0', q: ['Dragon Breath', '竜の息吹', 'Fire on all three levels. Close range.'], e: ['Dragon Scales', '竜鱗の盾', 'I’m immune. To everything. Shots go back.'] },
  { id: 'neon', mv: 'board', mz: [15, 31], n: 'Neon Shall', line: 'Parked the bike on the roof. Don’t ask how.', c: '255,60,110', art: 'art_neon3.webp', th: 'th_neon3.webp', pos: '58% 4%', q: ['Bullet Hurricane', '弾丸嵐', 'Shots that chase. Good luck hiding.'], e: ['Cold Drink', '一気飲み', 'One heart back. Double fire. Refreshing.'] },
  { id: 'pirate', mv: 'barrel', mz: [26, 27], n: 'Captain Shall', line: 'The ship is in the lake. The lake is fine.', c: '230,40,50', art: 'art_pirate3.webp', th: 'th_pirate3.webp', pos: '64% 20%', q: ['Broadside', '一斉砲撃', 'It rains cannonballs. On everyone.'], e: ['Plunder', '略奪', 'One big slash. Shots gone, item mine.'] },
  { id: 'sorc', mv: 'float', mz: [20, 35], n: 'Iron Sorceress', line: 'The hand is mechanical. The attitude is original.', c: '40,230,150', art: 'art_sorc3.webp', th: 'th_sorc3.webp', pos: '60% 7%', q: ['Emerald Vortex', '翠玉の渦', 'Eats every shot, then explodes. Feed it.'], e: ['Void Grasp', '虚空の掌', 'Freeze. Crush. +40% damage for 6 s.'] },
  { id: 'saw', n: 'Chainsaw Shall', line: 'The saw is for wood. Mostly.', c: '255,120,40', art: 'art_saw2.webp', th: 'th_saw2.webp', pos: '50% 7%', mv: 'run', mz: [29, 23], q: ['Triple Buzzsaw', '三連丸鋸', 'Three blades. One per level.'], e: ['Full Throttle', '全開駆動', '6 seconds. Do not stand close.'] },
];
window.STAGES = [
  { jp: '第一夜', en: 'Moonlit Gate', boss: 'prin', song: 'music1' }, { jp: '第二夜', en: 'Lantern Street', boss: 'gold', song: 'music2' },
  { jp: '第三夜', en: 'Pumpkin Graves', boss: 'evilos', song: 'music3' }, { jp: '第四夜', en: 'Silent Library', boss: 'main', song: 'music1' },
  { jp: '第五夜', en: 'Crimson Castle', boss: 'kaleb', song: 'music2' }, { jp: '第六夜', en: 'Snow Village', boss: 'aur', song: 'music3' },
  { jp: '第七夜', en: 'Clock Tower', boss: 'math', song: 'music1' }, { jp: '第八夜', en: 'Amber Saloon', boss: 'nyx', song: 'music2' },
  { jp: '第九夜', en: 'Burning Hours', boss: 'dok', song: 'music3' }, { jp: '最終夜', en: 'The Last Night', boss: 'dra', song: 'music1' },
];
window.BOSSES = {
  prin: { n: 'Nyxia', t: 'The Beaumont Princess', c: '120,255,214',
    pre: [['b', 'Halt. By royal order, the ball will never end.'], ['s', 'Your feet hurt. I can see it.', 0], ['b', 'These are six-inch heels. Royalty does not limp.'], ['s', 'You are leaning on a statue.', 6]],
    post: [['b', 'When the ball ends, everyone stops calling me princess.'], ['s', 'I never called you princess.', 1], ['b', 'No. You called me Nyx.'], ['s', 'Take the shoes off, Nyx.', 1], ['b', 'Fine. But this is not over. We will see each other again.']] },
  gold: { n: 'Goldteiger2000', t: 'The Archbishop of Bonk', c: '255,200,80',
    pre: [['b', 'REPENT. Or be bonked.'], ['s', 'Is there a third option?', 5], ['b', 'There is a SECOND bonk.']],
    post: [['b', 'Without the helmet, nobody ever recognises me.'], ['s', 'You carry a hammer the size of a cow. We know it’s you.', 2], ['b', 'And you stayed my friend?'], ['s', 'It’s a very good hammer.', 7]] },
  evilos: { n: 'Evilos', t: 'The Emerald Gunslinger', c: '255,170,80',
    pre: [['b', 'This town ain’t big enough for the two of us.'], ['s', 'It’s a graveyard. There is plenty of room.', 1], ['b', '...Hera liked that one.']],
    post: [['b', 'She’s an old dog. Only has so many mornings left. If the night don’t end, neither does she.'], ['s', 'She doesn’t want more night. She wants a walk.', 1], ['b', '...Come on, girl. Sun’s nearly up.']] },
  main: { n: 'Maineiac', t: 'The Silver Serpent', c: '176,130,255',
    pre: [['b', 'Eleven hours. I have read every book here. No homework. This is paradise!'], ['s', 'How does the last one end?', 5], ['b', '...I have nobody to tell.']],
    post: [['s', 'Tell me on the way out.', 1], ['b', 'It’s nine hundred pages.'], ['s', 'Short version.', 0], ['b', 'The dragon is lonely.'], ['s', 'Remember that one. I think we’ll need it.', 5]] },
  kaleb: { n: 'Kaleb Draconius', t: 'Nine Faces', c: '120,180,255',
    pre: [['b', 'I have nine expressions. You are looking at all of them.'], ['s', 'They’re the same face.', 2], ['b', 'That one was hurt.']],
    post: [['b', 'I practise them so nobody asks how I am.'], ['s', 'How are you?', 1], ['b', '...Not great.'], ['s', 'There it is. Number ten.', 0]] },
  aur: { n: 'Aurelia', t: 'The Eyes of Fate', c: '60,255,140',
    pre: [['b', 'One of my eyes sees the past. The other sees the future.'], ['s', 'What do I do next?', 5], ['b', 'You... duck?'], ['s', 'Rude. Correct, but rude.', 3]],
    post: [['b', 'Past tonight, my future eye goes dark. I see nothing.'], ['s', 'That’s not doom. That’s just not knowing.', 1], ['b', 'How do you live like that?'], ['s', 'Badly. With snacks.', 7]] },
  math: { n: 'Mathias Emrys', t: 'Frontman of Emerald Rebellion', c: '50,255,170',
    pre: [['b', 'Class is in session. So is the concert. I double-booked.'], ['s', 'Which one is tonight?', 5], ['b', 'Both. Forever. I finally have time!']],
    post: [['b', 'I just wanted one more encore.'], ['s', 'An encore only works because the show ends.', 1], ['b', '...Write that down. It’s on the exam.']] },
  nyx: { n: 'Nyxia Mel Beaumont', t: 'The Midnight Rodeo', c: '120,255,190',
    pre: [['b', 'Howdy, Shall. We meet again.'], ['s', 'Nyx? I already beat you.', 4], ['b', 'You beat the princess. Then I took the shoes off, like you said.'], ['s', 'And put on a hat?', 5], ['b', 'And picked up an axe.']],
    post: [['b', 'Princess, cowgirl. I keep changing outfits, so nobody asks who’s underneath.'], ['s', 'I know who. You’re Nyx.', 1], ['b', 'Ha! Even with the hat?'], ['s', 'Keep the hat.', 7]] },
  dok: { n: 'Doktor Plaque', t: 'The Raven of the Last Hour', c: '255,60,60',
    pre: [['b', 'Time is a disease. I have cured it.'], ['s', 'You cured Tuesday?', 4], ['b', 'ESPECIALLY Tuesday.']],
    post: [['b', 'I have buried so many. Tonight nobody dies. Nobody. I checked twice.'], ['s', 'Nobody lives either, Doc. They’re just standing there.', 1], ['b', '...Then what do I prescribe?'], ['s', 'Breakfast.', 0]] },
  dra: { n: 'Draconia', t: 'She Who Stopped the Night', c: '150,255,200',
    pre: [['b', 'You came all this way for a drink.'], ['s', 'It’s a good drink.', 1], ['b', 'At sunrise everyone leaves. New jobs. New cities. Ten more years. So I stopped the clock while you were all still here.'], ['s', 'Everyone is here. Nobody is talking to you.', 1], ['b', '...'], ['s', 'Fight me. After that, we talk.', 3]],
    post: [['b', 'I can’t stop the morning, can I?'], ['s', 'No. But we don’t have to wait ten years. Breakfast. Eight o’clock. I’ll save you a seat.', 1], ['b', 'What if you forget?'], ['s', 'Then come and yell at me. That’s what friends are for.', 7]] },
};
// The weekly bosses, the newest first. film: the intro, battle: the song of the fight, who: She, she, her (I beat her), Her and her (her cards), card: chance in % that a win brings the boss's own card, hp / midhp: health of the boss and of the middle boss, tune: how hard it is (fit: damage of each outfit in this stage only, so that all six have a fair chance on the ladder)
window.WEEKS = [
  { id: 'lily', name: 'Lily', jp: '今週の強敵', en: 'The Strung Stage', boss: 'lily', mid: 'prima', song: 'music2', midsong: 'music3', bsong: 'boss_lily', film: 'art/weekly/lily.mp4', cover: 'art/weekly/lily.webp', who: ['She', 'she', 'her', 'Her', 'her'], title: 'The Emerald Marionette', alt: 'Lily, a young woman with long platinum hair and a green beret, on a broken opera stage with ballerina puppets flying around her', drop: { legendary: 25, ultra: 5 }, ends: '2027-01-11T17:06:00Z', hp: 1745, midhp: 560,
    tune: { tall: .86, ease: .57, shot: 1.44, fly: 1.05, hp: 1.37, foes: 1.1, rage: .5, heli: 1, inv: 1.25, fit: [1.03, .83, .97, 1.2, .87, 1.16] } },
  { id: 'aday', name: 'AdayASMR', jp: '今週の強敵', en: 'Midnight Studio', boss: 'aday', mid: 'piano', song: 'music2', midsong: 'music3', film: 'art/weekly/aday.mp4', who: ['He', 'he', 'him', 'His', 'his'], drop: { legendary: 25, ultra: 5 }, ends: '2027-01-04T17:06:00Z', hp: 1745, midhp: 560,
    tune: { ease: .6, shot: 1.44, fly: 1.05, hp: 1, foes: 1.1, rage: .5, heli: 1, inv: 1.25, fit: [1, .87, .96, 1.06, .87, 1.25] } },
];
Object.assign(window.BOSSES, {
  piano: { n: 'Fortissimo', t: 'The Haunted Grand Piano', c: '190,110,255', pre: [], post: [] },
  aday: { n: 'AdayASMR', t: 'The Midnight Conductor', c: '255,206,96', // last number: which of his faces, 0 smile, 1 shocked, 2 asleep, 3 worried, 4 nosebleed, 5 thinking, 6 laughing
    pre: [['b', 'Shh. It is three in the morning. This is a recording.'], ['s', 'You sent a piano to kill me.', 3], ['b', 'And you broke it out of tune. I liked that. Can you do it again?', 5], ['s', 'I can do it louder.', 7], ['b', 'Four movements. Try to keep up.', 0]],
    post: [['b', 'Eleven wrong notes. The whole studio is on the floor.', 1], ['s', 'Was the recording on?', 5], ['b', '...It is the best thing I ever made.', 6], ['s', 'You should sleep.', 1], ['b', 'Zzz.', 2]] },
});
// ---------- Chapter 2: Things I Borrowed ----------
// Stages 11 to 20. open: 1 = can be played already. title: the boss has a song of its own, for the Soundtrack. own: what Shall borrowed ten years ago
window.STAGES2 = [
  { jp: '第十一夜', en: 'The Bell Loft', boss: 'spada', song: 'music1', bsong: 'boss11b', title: 'Breakthrough Point', own: 'his pocket watch. She used it as a coaster.', open: 1 },
  { jp: '第十二夜', en: 'Eclipse Peak', boss: 'rael', song: 'music2', bsong: 'boss12', title: 'Rising Steel Horizon', own: 'his best sword. It cuts pizza.', open: 1 },
  { jp: '第十三夜', en: 'Crystal Heights', boss: 'aden', song: 'music3', bsong: 'boss13', title: 'Sparkling Horizon', own: 'his lucky crystal arrow. Best back scratcher she ever had.', open: 1 },
  { jp: '第十四夜', en: 'The Crimson Big Top', boss: 'moka', song: 'music1', bsong: 'boss14', title: 'Final Stand', own: 'four hundred popcorns. On her tab.', open: 1 },
  { jp: '第十五夜', en: 'Sheila', boss: 'storm', song: 'music2', bsong: 'boss15', title: 'Final Hour Resolve', own: 'one small fern. She was only meant to water it.', open: 1 },
  { jp: '第十六夜', en: 'The Titan Foundry', boss: 'james', song: 'music3', bsong: 'boss16', title: 'Rising to the Surface', own: 'his good kilt. It is a picnic blanket now.', open: 1 },
  { jp: '第十七夜', en: 'The Shattered Moon', boss: 'aria', song: 'music1', bsong: 'boss17', title: 'Cardfight', own: 'her wolf, for one weekend.', open: 1 },
  { jp: '第十八夜', en: 'The Rose Ruins', boss: 'ingil', song: 'music2', bsong: 'boss18', title: 'The Organ’s Last Note', own: 'nothing. She drew on the mask. In permanent marker.', open: 1 },
  { jp: '第十九夜', en: 'The Overdue Floor', boss: 'genie', song: 'music3', bsong: 'boss19', title: 'The Celesta’s Fairytale', own: 'a library book. It was due ten years ago.', open: 1 },
  { jp: '第二十夜', en: 'Neon Terminal', boss: 'yuna', song: 'music1', bsong: 'boss20', title: 'Final Boss Protocol', own: 'the headphones. Yes. Those headphones.', open: 1 },
];
window.STORY.two = [
  ['', '12:06. The clock works again. Breakfast is at eight.'],
  ['s', 'I’m early. I am never early. Somebody write that down.', 1],
  ['', 'There are ten people outside. None of them came for breakfast.'],
  ['s', '...Oh no. Those ten.', 2],
  ['', 'Ten years ago, she borrowed ten things. “Just for a minute.”'],
  ['s', 'It’s been a very busy minute.', 5],
];
window.STORY.end2 = [
  ['', '08:00. One table for two. Everybody came.'],
  ['s', 'Fine. I’ll give everything back. Tomorrow.', 1],
  ['', 'She did not give anything back. So the next day they all came again, to complain.'],
  ['', 'And the day after that.'],
  ['s', 'Works every time.', 7],
];
Object.assign(window.BOSSES, {
  spada: { n: 'Spada', t: 'The Twelve O’Clock Thief', c: '90,235,225',
    pre: [['b', 'My watch, Shall. You borrowed it for one minute.'], ['s', 'And?', 5], ['b', 'That was TEN YEARS ago.'], ['s', 'Then it’s slow. You should be thanking me.', 0]],
    post: [['b', 'There is jam in the gears.'], ['s', 'It runs on jam now. It’s artisan.', 0], ['b', 'It’s eleven minutes fast!'], ['s', 'So for once in your life, you’ll be on time.', 3]] },
  rael: { n: 'Dominus Rael', t: 'The Eclipse Shogun', c: '255,96,70',
    pre: [['b', 'Ten years I trained on this mountain. For one question.'], ['s', 'Is it about the sword?', 6], ['b', 'WHERE. IS. MY. SWORD.'], ['s', '...Define “is”.', 7]],
    post: [['b', 'There is cheese on the blade.'], ['s', 'It cuts eight perfect slices. That’s mastery.', 7], ['b', '...Eight?'], ['s', 'Perfectly even.', 1], ['b', '...Show me.']] },
  aden: { n: 'Aden Lonestar', t: 'The Star Who Never Misses', c: '190,160,255',
    pre: [['b', 'I never miss!'], ['s', 'You missed my birthday.', 0], ['b', '...'], ['s', 'Nine times.', 3], ['b', 'I never miss ANYTHING ELSE!']],
    post: [['b', 'You scratched your back with my lucky arrow?'], ['s', 'Five stars. Would scratch again.', 3], ['b', 'Really? ...Five?'], ['s', 'Don’t cry on the crystal.', 5]] },
  moka: { n: 'Moka Busujima', t: 'Ringmaster of the Crimson Circus', c: '255,110,170',
    pre: [['b', 'Ladies! Gentlemen! And the girl who owes me for FOUR HUNDRED popcorns!'], ['s', 'They were small.', 7], ['b', 'They were BUCKETS!'], ['s', 'Small buckets.', 1]],
    post: [['b', 'You never clapped. Not once.'], ['s', 'My hands were full. Popcorn.', 1], ['b', '...So you liked the show?'], ['s', 'I came four hundred times. Do the maths, cat.', 6]] },
  storm: { n: 'StormJ', t: 'Prince of the Overgrown City', c: '150,240,110',
    pre: [['b', 'Did you water Sheila?'], ['s', 'Who?', 3], ['b', 'My FERN! I gave you ONE little fern!'], ['s', '...How bad is it if she’s that skyscraper?', 5]],
    post: [['b', 'You kept her alive for ten years!'], ['s', 'I forgot her in a bathtub.', 5], ['b', 'She’s beautiful.'], ['s', 'She ate the bathtub.', 0]] },
  james: { n: 'James', t: 'Thunder of the Highland Forge', c: '255,170,80',
    pre: [['b', 'SHALL! YE STILL HAVE MA KILT!'], ['s', 'It’s a picnic blanket.', 1], ['b', 'IT’S A KILT!'], ['s', 'It has ants and a thermos on it. It made its choice. Why are you shouting?', 6], ['b', 'THIS IS MA INDOOR VOICE!']],
    post: [['b', 'Is it warm, at least?'], ['s', 'Warmest one I own.', 6], ['b', 'Aye. Ma gran made it.'], ['s', '...I’ll wash it.', 7], ['b', 'Ye’d do that?'], ['s', 'No. But I’ll feel really bad about it.', 1]] },
  aria: { n: 'Aria', t: 'The Moon’s Own Blade', c: '170,150,255',
    pre: [['b', 'I asked you to watch my wolf for one weekend.'], ['s', 'I watched him. He’s very watchable.', 5], ['b', 'He was Dreadfang the Endless. Now he only answers to “Biscuit”.'], ['s', 'Look at him. That’s a Biscuit.', 0]],
    post: [['b', 'He howled for a week after you left.'], ['s', '...Nobody told me that.', 0], ['b', 'He is sitting on your foot.'], ['s', 'I know. Nobody move.', 3]] },
  ingil: { n: 'Ingil', t: 'The Thorn Behind the Mask', c: '255,90,120',
    pre: [['b', '...'], ['s', 'You’re doing the silent thing again.', 6], ['b', '...'], ['s', 'Is it about the mask? The mask looks great.', 7], ['b', 'It was WHITE, Shall.']],
    post: [['b', 'I fell asleep at my own party. You had a marker.'], ['s', 'It was a boring party.', 7], ['b', '...People say the pattern is beautiful.'], ['s', 'And you tell them who did it?', 1], ['b', 'I tell them it is ancient.'], ['s', 'Ha. Keep it.', 6]] },
  genie: { n: 'Genie', t: 'Keeper of the Overdue Floor', c: '255,214,110',
    pre: [['b', 'Shall. Your book is overdue.'], ['s', 'Genie, right? So I get three wishes.', 0], ['b', 'You get three warnings. That was two.'], ['s', 'How late is it?', 3], ['b', 'Ten years, four months and six hours.'], ['s', 'It’s a really long book.', 5]],
    post: [['b', 'You wrote in it. In PEN.'], ['s', 'The ending was sad. I fixed it.', 3], ['b', '...You gave the dragon friends.'], ['s', 'It was lonely. Nobody was doing anything about it.', 5], ['b', 'The fine is two thousand coins.'], ['s', 'And?', 0], ['b', '...Waived. Tell no one.']] },
  yuna: { n: 'Han Yuna', t: 'DJ of the Very Last Bus', c: '255,120,240',
    pre: [['b', 'Nice headphones, Shall!'], ['s', 'Thanks.', 7], ['b', 'They’re MINE.'], ['s', 'They were on your head. Now they’re on mine. That’s called sharing.', 1], ['b', 'You never give ANYTHING back! To anyone! Why?!'], ['s', '...Fight me. Loudly.', 6]],
    post: [['b', 'You could have just given them back. Ten years, Shall.'], ['s', 'If I give it back, you have no reason to come over.', 1], ['b', '...That’s why? The watch? The wolf? The KILT? The LIBRARY BOOK?'], ['s', 'It’s a good system.', 6], ['b', 'You absolute muppet. We’d come over anyway.'], ['s', '...All of you?', 7], ['b', 'Put the headphones on. This one’s for you.']] },
});
Object.assign(window.BOSSES, {
  prima: { n: 'The Prima', t: 'She Dances When Told', c: '70,240,160', pre: [], post: [] },
  lily: { n: 'Lily', t: 'The Emerald Marionette', c: '70,240,160', // last number: which of her faces, 0 smirk, 1 surprised, 2 hush, 3 laughing, 4 close, 5 soft, 6 quiet
    pre: [['b', 'You came in without a string. How rude.', 4], ['s', 'Your big doll tried to fix that.', 3], ['b', 'She dances when told. Everyone here does.', 3], ['s', 'And who tells you?', 5], ['b', '...Shh. The curtain is up.', 2]],
    post: [['b', 'My strings. You cut every one.', 1], ['s', 'And you’re still standing.', 1], ['b', '...I am. Nobody told me I could do that.', 5], ['s', 'Nobody ever does. Breakfast is at eight.', 7]] },
});
