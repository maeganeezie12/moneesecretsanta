// Zero-dependency Secret Santa server. Run: node server.js  (PORT, ADMIN_KEY, DATA_DIR env vars optional)
const crypto = require('crypto');
const http = require('http'), fs = require('fs'), path = require('path');
const PORT = process.env.PORT || 3000;
const PASSWORD = process.env.SITE_PASSWORD || 'merryxmasmonee';
const ADMIN = 'maegan';
const ADMIN_KEY = process.env.ADMIN_KEY || '';
const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, 'data');
const STATE_FILE = path.join(DATA_DIR, 'state.json');
const PEOPLE = ['maegan','rongsi','estella','shannon','zhengwei','elisha','rachel','xinyi','justin'];
const MISSIONS = require('./missions.js');
const MIME = { '.html':'text/html; charset=utf-8', '.json':'application/json', '.js':'text/javascript', '.png':'image/png',
  '.jpg':'image/jpeg', '.jpeg':'image/jpeg', '.gif':'image/gif', '.webp':'image/webp' };

fs.mkdirSync(DATA_DIR, { recursive: true });
let state = { draws: {}, wishlists: {}, users: {} };
try { state = JSON.parse(fs.readFileSync(STATE_FILE, 'utf8')); } catch {}
state.users = state.users || {};
const save = () => fs.writeFileSync(STATE_FILE, JSON.stringify(state, null, 1));

function normName(n) { n = String(n || '').trim().toLowerCase(); return PEOPLE.includes(n) ? n : null; }

const hashPw = (pw, salt) => crypto.scryptSync(String(pw), salt, 32).toString('hex');
const fails = {};   // name -> {n, until}
function checkUser(me, upw) {
  const f = fails[me] || (fails[me] = { n: 0, until: 0 });
  if (Date.now() < f.until) throw new Error('Too many wrong tries. Wait a minute and try again.');
  const u = state.users[me];
  if (!u) throw new Error('This person has not created a password yet.');
  const a = Buffer.from(hashPw(upw, u.salt)), b = Buffer.from(u.hash);
  if (a.length === b.length && crypto.timingSafeEqual(a, b)) { f.n = 0; return; }
  if (++f.n >= 5) { f.n = 0; f.until = Date.now() + 60000; }
  throw new Error('Wrong password.');
}

// The full Secret Santa list is generated ONCE, saved to disk, and never regenerated
// (survives restarts / redeploys as long as DATA_DIR is kept). "Drawing" only reveals it.
function ensureAssignments() {
  const a = state.assignments;
  const valid = a && PEOPLE.every(p => a[p] && a[p] !== p && PEOPLE.includes(a[p])) && new Set(Object.values(a)).size === PEOPLE.length;
  if (valid) return;
  let shuffled;
  do {
    shuffled = [...PEOPLE];
    for (let i = shuffled.length - 1; i > 0; i--) { const j = crypto.randomInt(i + 1); [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]]; }
  } while (shuffled.some((r, i) => r === PEOPLE[i]));
  state.assignments = Object.fromEntries(PEOPLE.map((p, i) => [p, shuffled[i]]));
  save();
}
ensureAssignments();

// Each person gets a different reveal-day mission, generated ONCE and saved. It never changes:
// not on restart, not on draw reset, not on full reset (state.missions is carried over below).
function ensureMissions() {
  const m = state.missions;
  if (m && PEOPLE.every(p => MISSIONS.some(x => x.id === m[p])) && new Set(Object.values(m)).size === PEOPLE.length) return;
  const ids = MISSIONS.map(x => x.id);
  for (let i = ids.length - 1; i > 0; i--) { const j = crypto.randomInt(i + 1); [ids[i], ids[j]] = [ids[j], ids[i]]; }
  state.missions = Object.fromEntries(PEOPLE.map((p, i) => [p, ids[i]]));
  save();
}
ensureMissions();

function draw(me) {
  if (!state.draws[me]) { state.draws[me] = state.assignments[me]; save(); }
  return state.draws[me];
}

function view(me) {
  const t = state.draws[me] || null;
  return { isAdmin: me === ADMIN, people: PEOPLE, drawnCount: Object.keys(state.draws).length,
    myWishlist: state.wishlists[me] || '', target: t, targetWishlist: t ? (state.wishlists[t] || '') : '',
    mission: t ? (MISSIONS.find(x => x.id === state.missions[me]) || null) : null };
}

function body(req) {
  return new Promise(res => { let d = ''; req.on('data', c => { d += c; if (d.length > 1e5) req.destroy(); });
    req.on('end', () => { try { res(JSON.parse(d || '{}')); } catch { res({}); } }); });
}
const send = (res, code, obj) => { res.writeHead(code, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(obj)); };

http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x');
  if (url.pathname.startsWith('/api/')) {
    try {
      const b = req.method === 'POST' ? await body(req) : Object.fromEntries(url.searchParams);
      if (url.pathname === '/api/reset') {
        if (!ADMIN_KEY || b.key !== ADMIN_KEY) return send(res, 403, { error: 'Forbidden' });
        state = { draws: {}, wishlists: b.keepWishlists ? state.wishlists : {}, users: b.keepUsers ? state.users : {}, missions: state.missions }; ensureAssignments(); ensureMissions(); return send(res, 200, { ok: true });
      }
      if (url.pathname === '/api/login') return send(res, b.password === PASSWORD ? 200 : 401, b.password === PASSWORD ? { ok: true, people: PEOPLE, registered: Object.keys(state.users) } : { error: 'Wrong password' });
      if (b.password !== PASSWORD) return send(res, 401, { error: 'Wrong password' });
      if (url.pathname === '/api/people') return send(res, 200, { people: PEOPLE, registered: Object.keys(state.users) });
      if (url.pathname === '/api/reset-user') {
        if (!ADMIN_KEY || b.key !== ADMIN_KEY) return send(res, 403, { error: 'Forbidden' });
        delete state.users[normName(b.name)]; save(); return send(res, 200, { ok: true });
      }
      const me = normName(b.name);
      if (!me) return send(res, 400, { error: "Sorry, that name isn't on the list." });
      if (url.pathname === '/api/register' && req.method === 'POST') {
        if (state.users[me]) return send(res, 409, { error: 'A password has already been created for this person and cannot be changed.' });
        if (String(b.upw || '').length < 4) return send(res, 400, { error: 'Password must be at least 4 characters.' });
        const salt = crypto.randomBytes(16).toString('hex');
        state.users[me] = { salt, hash: hashPw(b.upw, salt) }; save(); return send(res, 200, view(me));
      }
      try { checkUser(me, b.upw); } catch (e) { return send(res, 401, { error: e.message }); }
      if (url.pathname === '/api/admin-reset' && req.method === 'POST') {
        if (me !== ADMIN) return send(res, 403, { error: 'Admin only.' });
        state.draws = {}; state.assignments = null; ensureAssignments(); ensureMissions(); return send(res, 200, view(me));
      }
      if (url.pathname === '/api/state') return send(res, 200, view(me));
      if (url.pathname === '/api/draw' && req.method === 'POST') { draw(me); return send(res, 200, view(me)); }
      if (url.pathname === '/api/wishlist' && req.method === 'POST') {
        state.wishlists[me] = String(b.text || '').slice(0, 2000); save(); return send(res, 200, view(me));
      }
      return send(res, 404, { error: 'Not found' });
    } catch (e) { return send(res, 500, { error: e.message }); }
  }
  // static files (only index.html, memes.json, memes/*)
  let p = decodeURIComponent(url.pathname); if (p === '/') p = '/index.html';
  const ok = p === '/index.html' || p === '/memes.json' || p === '/memes.js' || p === '/missions.js' || /^\/memes\/[^/]+$/.test(p);
  const file = path.join(__dirname, p);
  if (!ok || !file.startsWith(__dirname) || !fs.existsSync(file)) { res.writeHead(404); return res.end('Not found'); }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
}).listen(PORT, () => console.log('Secret Santa on http://localhost:' + PORT));
