// NO ROAD BACK - the leaderboard (Cloudflare Worker + D1). The game is served from public/; this answers /api:
//   GET  /api/config                       -> { turnstile: site key or '' , today }
//   GET  /api/top?board=all|daily&date=D   -> { rows: [{ id, name, leagues, roads, lords, secs }], today }
//   GET  /api/days                         -> { days: [{ date, n, leagues, name }] }: each Daily Road that had posts, newest first, with its winner
//   GET  /api/run/:id                      -> { id, name, leagues, roads, lords, secs, daily, fx }
//   POST /api/score                        -> { ok, id, rank } or { error }
// No accounts: a name and a random device id the game keeps. Addresses are kept only as salted hashes, for the rate
// limit, and dropped after a day. Secrets (TURNSTILE_SECRET, SALT) live only in the Worker's settings.

const VER_MIN = 12, VER_MAX = 12;          // save versions (G.SAVE_V) whose scores are taken
const LEAGUE = 500, ROAD_PX = 1900;        // sim.js CFG.LEAGUE and a road's length: at most 3.8 leagues a road
const POSTS_PER_10MIN = 8;
const TOP = 50;

// a short list of words a name may not hold, checked after folding look-alike characters
const BAD = ['fuck', 'shit', 'cunt', 'nigg', 'fag', 'rape', 'nazi', 'hitler', 'whore', 'slut', 'bitch', 'dick', 'cock', 'pussy', 'retard', 'kike', 'spic', 'chink', 'tranny', 'porn', 'penis', 'vagina', 'anal', 'cum', 'jizz', 'kkk'];
function cleanName(s) {
  if (typeof s !== 'string') return null;
  s = s.normalize('NFKC').replace(/\s+/g, ' ').trim();
  if (s.length < 2 || s.length > 16 || !/^[A-Za-z0-9 _.'\-]+$/.test(s)) return null;
  const fold = s.toLowerCase().replace(/[0@]/g, 'o').replace(/[1!|]/g, 'i').replace(/3/g, 'e').replace(/4/g, 'a').replace(/5/g, 's').replace(/7/g, 't').replace(/[^a-z]/g, '');
  for (const w of BAD) if (fold.indexOf(w) >= 0) return null;
  return s;
}
// the Daily Road's day: the date in New York (it turns at midnight Eastern time), as the game counts it (js/poi.js)
function today() { return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date()); }
function dayShift(d, n) { const t = new Date(d + 'T00:00:00Z'); t.setUTCDate(t.getUTCDate() + n); return t.toISOString().slice(0, 10); }
function json(o, status) { return new Response(JSON.stringify(o), { status: status || 200, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } }); }
async function sha(s) { const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)); return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('').slice(0, 32); }

// a score that could not have been marched is turned away (a first, cheap check; a replay check may come later)
function plausible(b) {
  const roads = b.roads, lg = b.leagues;
  if (!Number.isInteger(roads) || roads < 0 || roads > 2000) return 'roads';
  if (typeof lg !== 'number' || !isFinite(lg) || lg < 0 || lg > (roads + 1) * ROAD_PX / LEAGUE + 0.2) return 'leagues';
  if (!Number.isInteger(b.lords) || b.lords < 0 || b.lords > Math.floor(roads / 5) + 1) return 'lords';
  if (typeof b.secs !== 'number' || !isFinite(b.secs) || b.secs < roads * 15 || b.secs > 1e7) return 'time';
  if (!Number.isInteger(b.seed) || b.seed < 0 || b.seed > 0xffffffff) return 'seed';
  if (!Number.isInteger(b.ver) || b.ver < VER_MIN || b.ver > VER_MAX) return 'version';
  return null;
}

async function turnstile(env, token, ip) {
  if (!env.TURNSTILE_SECRET) return true;      // not set up: no check
  if (typeof token !== 'string' || !token) return false;
  const f = new FormData(); f.append('secret', env.TURNSTILE_SECRET); f.append('response', token); if (ip) f.append('remoteip', ip);
  try { const r = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', { method: 'POST', body: f }); const o = await r.json(); return !!o.success; } catch (e) { return false; }
}

async function postScore(req, env) {
  let b; try { const t = await req.text(); if (t.length > 32000) return json({ error: 'too large' }, 413); b = JSON.parse(t); } catch (e) { return json({ error: 'bad request' }, 400); }
  if (!b || typeof b !== 'object') return json({ error: 'bad request' }, 400);
  const name = cleanName(b.name); if (!name) return json({ error: 'name' }, 400);
  if (typeof b.device !== 'string' || !/^[a-f0-9]{32}$/.test(b.device)) return json({ error: 'device' }, 400);
  const bad = plausible(b); if (bad) return json({ error: bad }, 400);
  let daily = null;
  if (b.daily != null) {
    const t = today();
    if (typeof b.daily !== 'string' || [t, dayShift(t, -1), dayShift(t, -2)].indexOf(b.daily) < 0) return json({ error: 'daily' }, 400);   // a march begun up to two days ago may still finish
    daily = b.daily;
  }
  const fo = b.fx && typeof b.fx === 'object' && !Array.isArray(b.fx) ? b.fx : {};
  if (typeof b.gv === 'string' && /^\d{1,3}\.\d{1,6}$/.test(b.gv)) fo.gv = b.gv; else delete fo.gv;      // the game's version, kept with the march (shown in its recap)
  const fx = JSON.stringify(fo);
  if (fx.length > 24000) return json({ error: 'too large' }, 413);
  const ipRaw = req.headers.get('CF-Connecting-IP') || '';
  const ip = await sha((env.SALT || 'nrb') + '|' + ipRaw), now = Date.now();
  const hits = await env.DB.prepare('SELECT COUNT(*) AS n FROM hits WHERE ip = ? AND at > ?').bind(ip, now - 600000).first();
  if (hits && hits.n >= POSTS_PER_10MIN) return json({ error: 'slow down' }, 429);
  if (!(await turnstile(env, b.token, ipRaw))) return json({ error: 'check' }, 403);
  await env.DB.batch([
    env.DB.prepare('INSERT INTO hits (ip, at) VALUES (?, ?)').bind(ip, now),
    env.DB.prepare('DELETE FROM hits WHERE at < ?').bind(now - 86400000),
  ]);
  let r;
  try {
    r = await env.DB.prepare('INSERT INTO scores (device, name, leagues, roads, lords, secs, daily, seed, ver, fx, at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?) RETURNING id')
      .bind(b.device, name, Math.round(b.leagues * 10) / 10, b.roads, b.lords, Math.round(b.secs), daily, b.seed, b.ver, fx, now).first();
  } catch (e) {
    if (/UNIQUE/i.test(String(e && e.message))) return json({ error: 'daily taken' }, 409);      // only the first Daily Road of the day counts
    throw e;
  }
  const lg = Math.round(b.leagues * 10) / 10;
  const rank = daily
    ? await env.DB.prepare('SELECT COUNT(*) + 1 AS n FROM scores WHERE daily = ? AND leagues > ?').bind(daily, lg).first()
    : await env.DB.prepare('SELECT COUNT(*) + 1 AS n FROM (SELECT device, MAX(leagues) AS lg FROM scores GROUP BY device) WHERE lg > ?').bind(lg).first();
  return json({ ok: true, id: r.id, rank: rank ? rank.n : null });
}

// what a board row needs for its portrait: the march's standout soldier, or its squad (for marches posted before it was kept)
const FACE = "json_extract(fx, '$.best') AS best, json_extract(fx, '$.squad') AS squad";
async function top(url, env) {
  const board = url.searchParams.get('board') === 'daily' ? 'daily' : 'all';
  let rows;
  if (board === 'daily') {
    const d = url.searchParams.get('date') || today();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) return json({ error: 'date' }, 400);
    rows = await env.DB.prepare('SELECT id, name, leagues, roads, lords, secs, ' + FACE + ' FROM scores WHERE daily = ? ORDER BY leagues DESC, at ASC LIMIT ?').bind(d, TOP).all();
  } else {
    // each device's best march once (SQLite takes the other columns from the row that holds the MAX)
    rows = await env.DB.prepare('SELECT id, name, MAX(leagues) AS leagues, roads, lords, secs, ' + FACE + ' FROM scores GROUP BY device ORDER BY leagues DESC, at ASC LIMIT ?').bind(TOP).all();
  }
  return json({ board, rows: rows.results || [], today: today() });
}

// the Daily Roads that were marched: how many posted, and who went farthest (SQLite takes the name from the MAX row)
async function days(env) {
  const r = await env.DB.prepare('SELECT daily AS date, COUNT(*) AS n, MAX(leagues) AS leagues, name FROM scores WHERE daily IS NOT NULL GROUP BY daily ORDER BY daily DESC LIMIT 90').all();
  return json({ days: r.results || [], today: today() });
}

async function run(id, env) {
  const r = await env.DB.prepare('SELECT id, name, leagues, roads, lords, secs, daily, fx FROM scores WHERE id = ?').bind(id).first();
  if (!r) return json({ error: 'not found' }, 404);
  let fx = {}; try { fx = JSON.parse(r.fx); } catch (e) { /* kept as sent */ }
  r.fx = fx;
  return json(r);
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url), p = url.pathname;
    if (!p.startsWith('/api/')) return env.ASSETS ? env.ASSETS.fetch(req) : new Response('Not found', { status: 404 });
    try {
      if (req.method === 'GET' && p === '/api/config') return json({ turnstile: env.TURNSTILE_SITE || '', today: today() });
      if (req.method === 'GET' && p === '/api/top') return await top(url, env);
      if (req.method === 'GET' && p === '/api/days') return await days(env);
      const m = p.match(/^\/api\/run\/(\d{1,12})$/);
      if (req.method === 'GET' && m) return await run(+m[1], env);
      if (req.method === 'POST' && p === '/api/score') return await postScore(req, env);
      return json({ error: 'not found' }, 404);
    } catch (e) {
      console.error(e);
      return json({ error: 'server' }, 500);
    }
  },
};
export { cleanName, plausible };
