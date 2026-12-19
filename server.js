// Tiny static file server for local play: `node server.js` then open http://localhost:5173
// (The game also runs by simply opening index.html - this is only a convenience.)
// `node server.js 8080 --lan` also serves it to other devices on this network, to play on a phone.
const http = require('http');
const fs = require('fs');
const path = require('path');

const ROOT = __dirname;
const ARGS = process.argv.slice(2);
const LAN = ARGS.indexOf('--lan') >= 0;                     // also answer other devices on this network (a phone on the same Wi-Fi)
const PORT = +ARGS.filter(function (a) { return /^\d+$/.test(a); })[0] || +process.env.PORT || 5173;
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.svg': 'image/svg+xml', '.ico': 'image/x-icon' };

http.createServer(function (req, res) {
  let p = decodeURIComponent((req.url || '/').split('?')[0]);
  // the game's speed report (index.html?report=1, js/main.js): each line it sends is kept, with when and from where
  if (req.method === 'POST' && p === '/perf') {
    let body = '';
    req.on('data', function (c) { body += c; if (body.length > 20000) req.destroy(); });
    req.on('end', function () {
      let o = null; try { o = JSON.parse(body); } catch (e) { }
      if (!o || typeof o !== 'object') { res.writeHead(400); res.end(); return; }
      o.at = new Date().toISOString(); o.from = req.socket.remoteAddress;
      fs.mkdir(path.join(ROOT, 'lab'), { recursive: true }, function () { fs.appendFile(path.join(ROOT, 'lab', 'phone-perf.jsonl'), JSON.stringify(o) + '\n', function () { res.writeHead(204); res.end(); }); });
    });
    return;
  }
  if (p === '/') p = '/index.html';
  const file = path.normalize(path.join(ROOT, p));
  if (file !== ROOT && !file.startsWith(ROOT + path.sep)) { res.writeHead(403); res.end('Forbidden'); return; }
  fs.readFile(file, function (err, data) {
    if (err) { res.writeHead(404, { 'Content-Type': 'text/plain' }); res.end('Not found'); return; }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(file).toLowerCase()] || 'application/octet-stream', 'Cache-Control': 'no-store' });
    res.end(data);
  });
}).listen(PORT, LAN ? '0.0.0.0' : '127.0.0.1', function () {
  console.log('No Road Back is running at http://localhost:' + PORT);
  if (!LAN) return;
  const nets = require('os').networkInterfaces();
  console.log('On a phone on the same Wi-Fi, open:');
  for (const name in nets) for (const n of nets[name]) if (n.family === 'IPv4' && !n.internal) console.log('  http://' + n.address + ':' + PORT + '   (' + name + ')');
});
