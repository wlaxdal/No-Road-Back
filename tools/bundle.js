// Packs the whole game into one file: `node tools/bundle.js` writes dist/no-road-back.html,
// which needs nothing beside it - copy it to a phone, or send it to someone, and open it in a browser.
// It also writes dist/no-road-back-phone.html: the same game, but its sidebars keep the big screen's layout on a
// small screen, only smaller, instead of being drawn larger (see fit() in js/main.js).
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
const read = function (f) { return fs.readFileSync(path.join(ROOT, f), 'utf8'); };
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
write('no-road-back.html', html);
if (html.split('<head>').length !== 2) throw new Error('index.html should have one <head>');
write('no-road-back-phone.html', html.replace('<head>', '<head>\n<script>window.NRB_PHONE = 1;</script>'));
// the same two, as the site on Cloudflare serves them (cloud/wrangler.toml): / and /phone/
const pub = path.join(ROOT, 'cloud', 'public');
fs.mkdirSync(path.join(pub, 'phone'), { recursive: true });
fs.copyFileSync(path.join(ROOT, 'dist', 'no-road-back.html'), path.join(pub, 'index.html'));
fs.copyFileSync(path.join(ROOT, 'dist', 'no-road-back-phone.html'), path.join(pub, 'phone', 'index.html'));
