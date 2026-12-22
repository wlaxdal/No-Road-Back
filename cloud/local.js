// NO ROAD BACK - the leaderboard Worker run here, for testing: `node cloud/local.js [port] [db file]`
// Serves the game's files like server.js and answers /api with worker.js, over Node's own SQLite standing in for D1.
// Nothing leaves this machine; the database is a file (default: lab/scores-local.db).
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';
import worker from './worker.js';

const HERE = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.join(HERE, '..');
const PORT = +process.argv[2] || 8787;
const FILE = process.argv[3] || path.join(ROOT, 'lab', 'scores-local.db');
if (FILE !== ':memory:') fs.mkdirSync(path.dirname(FILE), { recursive: true });
const db = new DatabaseSync(FILE);
db.exec(fs.readFileSync(path.join(HERE, 'schema.sql'), 'utf8'));

// the little of D1's API worker.js uses
function stmt(sql, args) {
  return {
    bind: (...a) => stmt(sql, a),
    first: async () => db.prepare(sql).get(...(args || [])) || null,
    all: async () => ({ results: db.prepare(sql).all(...(args || [])) }),
    run: async () => db.prepare(sql).run(...(args || [])),
    _run: () => db.prepare(sql).run(...(args || [])),
  };
}
const env = {
  DB: { prepare: sql => stmt(sql), batch: async list => { db.exec('BEGIN'); try { const r = list.map(s => s._run()); db.exec('COMMIT'); return r; } catch (e) { db.exec('ROLLBACK'); throw e; } } },
  TURNSTILE_SITE: process.env.TURNSTILE_SITE || '', TURNSTILE_SECRET: process.env.TURNSTILE_SECRET || '', SALT: 'local',
};
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png' };

http.createServer(async (req, res) => {
  const p = decodeURIComponent((req.url || '/').split('?')[0]);
  if (p.startsWith('/api/')) {
    let body = '';
    for await (const c of req) { body += c; if (body.length > 64000) break; }
    const r = await worker.fetch(new Request('http://local' + req.url, { method: req.method, headers: { ...req.headers, 'CF-Connecting-IP': req.socket.remoteAddress || '' }, body: req.method === 'POST' ? body : undefined }), env);
    res.writeHead(r.status, Object.fromEntries(r.headers));
    res.end(await r.text());
    return;
  }
  // the site as Cloudflare serves it (cloud/public: /, /phone/, /game.<hash>.js) first; then the project's own files
  const PUB = path.join(HERE, 'public'), rel = p.endsWith('/') ? p + 'index.html' : p;
  let file = path.normalize(path.join(PUB, rel));
  if (!file.startsWith(PUB + path.sep) || !fs.existsSync(file)) file = path.normalize(path.join(ROOT, p === '/' ? 'index.html' : p));
  if (!file.startsWith(ROOT + path.sep)) { res.writeHead(403); res.end(); return; }
  fs.readFile(file, (err, data) => {
    if (err) { res.writeHead(404); res.end('Not found'); return; }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(file).toLowerCase()] || 'application/octet-stream', 'Cache-Control': 'no-store' });
    res.end(data);
  });
}).listen(PORT, '127.0.0.1', () => console.log('No Road Back with its leaderboard at http://127.0.0.1:' + PORT + ' (database ' + FILE + ')'));
