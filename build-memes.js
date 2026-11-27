// Copies every monee* picture that includes a participant into ./memes and writes memes.json
// Usage: node build-memes.js "C:\path\to\meme_lib"
const fs = require('fs'), path = require('path');
const SRC = process.argv[2] || 'C:/Users/MONSG0315/Pictures/meme_lib';
const OUT = path.join(__dirname, 'memes');
// participant -> substrings searched for in the "yyy" (people) part of the filename
const ALIASES = {
  maegan: ['maeg'], rongsi: ['rongsi'], estella: ['estella'], shannon: ['shannon'],
  zhengwei: ['zhengwei'], elisha: ['elisha'], rachel: ['rachel'], xinyi: ['xinyi'], justin: ['justin'],
};
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT);
const solo = Object.fromEntries(Object.keys(ALIASES).map(n => [n, []]));
const map = Object.fromEntries(Object.keys(ALIASES).map(n => [n, []]));
let copied = 0;
for (const f of fs.readdirSync(SRC)) {
  const m = /^monee(\d+)([a-z]*)(?:_([a-z]*))?\.(png|jpe?g|gif|webp)$/i.exec(f);
  if (!m) continue;
  const people = m[2].toLowerCase();           // contributor (after "_") is deliberately ignored
  const who = Object.keys(ALIASES).filter(n => ALIASES[n].some(a => people.includes(a)));
  if (!who.length) continue;
  fs.copyFileSync(path.join(SRC, f), path.join(OUT, f));
  copied++;
  who.forEach(n => map[n].push(f));
  // solo = the people part is exactly one participant's name (nothing else)
  const exact = Object.keys(ALIASES).filter(n => [n, ...ALIASES[n]].includes(people));
  if (exact.length === 1) solo[exact[0]].push(f);
}
for (const n in map) map[n].sort((a, b) => parseInt(a.slice(5)) - parseInt(b.slice(5)));
fs.writeFileSync(path.join(__dirname, 'memes.json'), JSON.stringify(map, null, 1));
fs.writeFileSync(path.join(__dirname, 'memes.js'), 'window.MEMES = ' + JSON.stringify(map) + '; window.SOLO = ' + JSON.stringify(solo) + ';');
console.log('copied', copied, 'files'); console.log('solo:', Object.entries(solo).map(([n,a])=>n+'='+a.length).join(' ')); for (const n in map) console.log(n, map[n].length);
