// Packs the whole game into one file: `node tools/bundle.js` writes dist/no-road-back.html,
// which needs nothing beside it - copy it to a phone, or send it to someone, and open it in a browser.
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
const out = path.join(ROOT, 'dist', 'no-road-back.html');
fs.writeFileSync(out, html);
console.log('Wrote ' + out + ' (' + Math.round(html.length / 1024) + ' KB)');
