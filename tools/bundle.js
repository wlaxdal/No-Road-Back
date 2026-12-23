// Packs the whole game into one file: `node tools/bundle.js` writes dist/no-road-back.html,
// which needs nothing beside it - copy it to a phone, or send it to someone, and open it in a browser.
// It also writes dist/no-road-back-phone.html: the same game, but its sidebars keep the big screen's layout on a
// small screen, only smaller, instead of being drawn larger (see fit() in js/main.js).
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
const read = function (f) { return fs.readFileSync(path.join(ROOT, f), 'utf8'); };
// the version shown under the title (user, 2026-12-23): 1.<commits>, counted from git, the commit about to be made
// counted in when there are changes not yet committed (a build is made just before each commit); 'dev' unbundled
const VER = (function () {
  try {
    const sh = function (c) { return require('child_process').execSync(c, { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim(); };
    return '1.' + (+sh('git rev-list --count HEAD') + (sh('git status --porcelain --untracked-files=no') ? 1 : 0));
  } catch (e) { return 'dev'; }
})();
const stamp = function (h) { return h.replace('<head>', '<head>\n<script>window.NRB_VER = \'' + VER + '\';</script>'); };
let html = read('index.html');
html = html.replace(/<link rel="stylesheet" href="([^"]+)">/, function (m, f) { return '<style>\n' + read(f) + '</style>'; });
html = html.replace(/<script src="([^"]+)"><\/script>/g, function (m, f) { return '<script>\n' + read(f).replace(/<\/script/gi, '<\\/script') + '\n</script>'; });
const icon = 'data:image/svg+xml;base64,' + Buffer.from(read('icon.svg')).toString('base64');
html = html.replace(/<link rel="manifest"[^>]*>\n?/, '').replace(/href="icon\.svg"/g, 'href="' + icon + '"');
const left = html.match(/<(?:script|link)\b[^>]*\b(?:src|href)="(?!data:)[^"]+"/);
if (left) throw new Error('something is still linked from outside: ' + left[0]);
fs.mkdirSync(path.join(ROOT, 'dist'), { recursive: true });
const write = function (name, h) {
  const out = path.join(ROOT, 'dist', name);
  fs.writeFileSync(out, h);
  console.log('Wrote ' + out + ' (' + Math.round(h.length / 1024) + ' KB)');
};
if (html.split('<head>').length !== 2) throw new Error('index.html should have one <head>');
html = stamp(html);
write('no-road-back.html', html);
write('no-road-back-phone.html', html.replace('<head>', '<head>\n<script>window.NRB_PHONE = 1;</script>'));
// The site on Cloudflare (cloud/wrangler.toml): a small page at / and /phone/, and the game's code in one file named by
// its contents (game.<hash>.js) that browsers keep for a year, so a refresh fetches almost nothing and a new build is a new
// name (user, 2026-12-22: a 2.8 MB page could stall partway on a refresh and never start)
const pub = path.join(ROOT, 'cloud', 'public');
fs.mkdirSync(path.join(pub, 'phone'), { recursive: true });
for (const f of fs.readdirSync(pub)) if (/^game\.[0-9a-f]+\.js$/.test(f)) fs.unlinkSync(path.join(pub, f));
let web = stamp(read('index.html'));
web = web.replace(/<link rel="stylesheet" href="([^"]+)">/, function (m, f) { return '<style>\n' + read(f) + '</style>'; });
web = web.replace(/<link rel="manifest"[^>]*>\n?/, '').replace(/href="icon\.svg"/g, 'href="' + icon + '"');
const srcs = [];
web = web.replace(/<script src="([^"]+)"><\/script>\n?/g, function (m, f) { srcs.push(f); return srcs.length === 1 ? '@@GAME@@\n' : ''; });
const code = srcs.map(function (f) { return '// ---- ' + f + '\n' + read(f); }).join('\n;\n');
const hash = require('crypto').createHash('sha1').update(code).digest('hex').slice(0, 12);
fs.writeFileSync(path.join(pub, 'game.' + hash + '.js'), code);
web = web.replace('@@GAME@@', '<script src="/game.' + hash + '.js" onerror="nrbFail()"></script>');
if (/<(?:script|link)\b[^>]*\b(?:src|href)="(?!data:|\/game\.)[^"]+"/.test(web)) throw new Error('the site page still links something from outside');
fs.writeFileSync(path.join(pub, 'index.html'), web);
fs.writeFileSync(path.join(pub, 'phone', 'index.html'), web.replace('<head>', '<head>\n<script>window.NRB_PHONE = 1;</script>'));
fs.writeFileSync(path.join(pub, '_headers'), '/game.*\n  Cache-Control: public, max-age=31536000, immutable\n');
console.log('Version ' + VER);
console.log('Wrote cloud/public: index.html ' + Math.round(web.length / 1024) + ' KB, game.' + hash + '.js ' + Math.round(code.length / 1024) + ' KB');
