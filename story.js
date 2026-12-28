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
  { id: 'academy', mv: 'broom', mz: [21, 32], n: 'Academy Shall', line: 'Came for the reunion. Stayed for the drink.', c: '216,18,60', art: 'art_academy2.webp', th: 'th_academy.webp', pos: '58% 12%', q: ['Crimson Beam', '紅閃砲', 'A giant beam. It burns away enemy shots.'], e: ['Shadow Step', '影歩', 'Time slows down and nothing can hurt you.'] },
  { id: 'dragon', mv: 'fly', mz: [18, 40], n: 'Dragon Shall', line: 'Yes, the tail is real. Stop asking.', c: '255,70,130', art: 'art_dragon.webp', pos: '48% 0', q: ['Dragon Breath', '竜の息吹', 'Fire across all three levels, close to you.'], e: ['Dragon Scales', '竜鱗の盾', 'A shield that throws shots back.'] },
  { id: 'neon', mv: 'board', mz: [15, 31], n: 'Neon Shall', line: 'Parked the bike on the roof. Don’t ask how.', c: '255,60,110', art: 'art_neon3.webp', th: 'th_neon3.webp', pos: '58% 4%', q: ['Bullet Hurricane', '弾丸嵐', 'Shots that chase enemies by themselves.'], e: ['Cold Drink', '一気飲み', 'Heals one heart and doubles your firing speed.'] },
  { id: 'pirate', mv: 'barrel', mz: [22, 25], n: 'Captain Shall', line: 'The ship is in the lake. The lake is fine.', c: '230,40,50', art: 'art_pirate3.webp', th: 'th_pirate3.webp', pos: '64% 20%', q: ['Broadside', '一斉砲撃', 'Cannonballs rain down on everyone.'], e: ['Plunder', '略奪', 'One huge slash. Clears shots and steals an item.'] },
  { id: 'sorc', mv: 'float', mz: [22, 35], n: 'Iron Sorceress', line: 'The hand is mechanical. The attitude is original.', c: '40,230,150', art: 'art_sorc3.webp', th: 'th_sorc3.webp', pos: '60% 7%', q: ['Emerald Vortex', '翠玉の渦', 'Swallows every shot, then explodes. More shots, more damage.'], e: ['Void Grasp', '虚空の掌', 'Freezes all, then crushes. +40% damage for 6 s.'] },
  { id: 'saw', n: 'Chainsaw Shall', line: 'The saw is for wood. Mostly.', c: '255,120,40', art: 'art_saw2.webp', th: 'th_saw2.webp', pos: '50% 7%', mv: 'run', mz: [27, 11], q: ['Triple Buzzsaw', '三連丸鋸', 'Three giant blades, one down every level.'], e: ['Full Throttle', '全開駆動', 'For 6 seconds she saws through anything that comes close.'] },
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
// The weekly bosses, the newest first. film: the intro, card: chance in % that a win brings the boss's own card, hp / midhp: health of the boss and of the middle boss, tune: how hard it is (fit: damage of each outfit in this stage only, so that all six have a fair chance on the ladder)
window.WEEKS = [
  { id: 'aday', name: 'AdayASMR', jp: '今週の強敵', en: 'Midnight Studio', boss: 'aday', mid: 'piano', song: 'music2', midsong: 'music3', film: 'art/weekly/aday.mp4', drop: { legendary: 25, ultra: 5 }, ends: '2027-01-04T17:06:00Z', hp: 1745, midhp: 560,
    tune: { ease: .6, shot: 1.44, fly: 1.05, hp: 1, foes: 1.1, rage: .5, heli: 1, inv: 1.25, fit: [1.42, .87, .96, 1.06, .87, 1.25] } },
];
Object.assign(window.BOSSES, {
  piano: { n: 'Fortissimo', t: 'The Haunted Grand Piano', c: '190,110,255', pre: [], post: [] },
  aday: { n: 'AdayASMR', t: 'The Midnight Conductor', c: '255,206,96', // last number: which of his faces, 0 smile, 1 shocked, 2 asleep, 3 worried, 4 nosebleed, 5 thinking, 6 laughing
    pre: [['b', 'Shh. It is three in the morning. This is a recording.'], ['s', 'You sent a piano to kill me.', 3], ['b', 'And you broke it out of tune. I liked that. Can you do it again?', 5], ['s', 'I can do it louder.', 7], ['b', 'Four movements. Try to keep up.', 0]],
    post: [['b', 'Eleven wrong notes. The whole studio is on the floor.', 1], ['s', 'Was the recording on?', 5], ['b', '...It is the best thing I ever made.', 6], ['s', 'You should sleep.', 1], ['b', 'Zzz.', 2]] },
});
