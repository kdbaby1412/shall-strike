// The card collection. To add a card: put NAME.webp (full picture) and NAME_s.webp (300 x 420) in art/cards/ and add a line here.
// r is the rarity: normal, rare or legendary. The more artistic the picture, the higher the grade.
const CARDS = [
  { id: 'rider', r: 'rare', n: "Night Rider", line: "Parked where the sign said not to." },
  { id: 'break', r: 'normal', n: "Five Minute Break", line: "It has been two hours." },
  { id: 'watch', r: 'rare', n: "Rooftop Watch", line: "The helicopter is also hers." },
  { id: 'raccoon', r: 'legendary', n: "Iron Raccoon", line: "He only looks at trash cans." },
  { id: 'xmas', r: 'rare', n: "Christmas Live", line: "49,700 viewers. One present." },
  { id: 'redmoon', r: 'legendary', n: "Red Moon", line: "She sat on something important." },
  { id: 'three', r: 'legendary', n: "Three Souls", line: "Nobody brought a plan." },
  { id: 'ghost', r: 'rare', n: "Ghost in the Shall", line: "The police are here to ask for a ride." },
  { id: 'hood', r: 'normal', n: "Black Hood", line: "It is not even raining." },
  { id: 'cliff', r: 'normal', n: "Leap of Faith", line: "The river looked closer." },
  { id: 'desert', r: 'normal', n: "Desert Tune-up", line: "One screw left over." },
  { id: 'fire', r: 'legendary', n: "Fire Wings", line: "The fire called her for help." },
  { id: 'table', r: 'normal', n: "Table for Three", line: "The map is upside down." },
  { id: 'lasttrain', r: 'normal', n: "Last Train Home", line: "Wings, and she still takes the train." },
  { id: 'coldone', r: 'rare', n: "Cold One", line: "Finally. The drink arrived." },
  { id: 'butterfly', r: 'normal', n: "Butterfly Break", line: "It landed on the claw. Nobody move." },
  { id: 'skyrun', r: 'legendary', n: "Sky Runner", line: "She has wings. She jumped anyway." },
  { id: 'clock', r: 'rare', n: "Clock Tower", line: "Waiting for 8:00." },
  { id: 'aurora', r: 'rare', n: "Northern Lights", line: "She asked them to be brighter." },
  { id: 'rain', r: 'rare', n: "Rain Hunter", line: "Dropped a contact lens." },
  { id: 'cat', r: 'normal', n: "Night Shift", line: "The cat does most of the work." },
  { id: 'snowduo', r: 'rare', n: "Snow Day", line: "Neither of them brought a shovel." },
  { id: 'alley', r: 'rare', n: "Wrong Turn", line: "The shortcut was not shorter." },
  { id: 'stroll', r: 'normal', n: "Day Off", line: "No monsters. No boss. Just lunch." },
  { id: 'tokyo', r: 'legendary', n: "Queens of Midnight", line: "The city sleeps when they say so." },
  { id: 'selfie', r: 'normal', n: "Before and After", line: "It was like that when they arrived." },
];

// The soundtrack, one song per boss in stage order: audio/boss1.mp3 to boss10.mp3. Beating the boss unlocks it.
const SONGS = ['Duel of the Sovereigns', 'Clash of Titans', 'Card Draw, Strike!', 'Tactical Clash', 'Cardmaster’s Gambit', 'Heaven’s Edge', 'Cardmaster’s Gambit II', 'Final Showdown', 'Final Warning', 'Heavenly Breaker'];
