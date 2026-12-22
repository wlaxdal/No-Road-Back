// NO ROAD BACK - scenery: the ground and road of each land, what grows and lies on it, and the weather over it.
// The ground is painted once per 400px chunk and cached; things that glow, bubble or burn are listed as "props" and animated on top.
(function (root) {
  'use strict';
  const G = root.G, CFG = G.CFG, U = G.util, TAU = Math.PI * 2;
  const ROAD = 285;                                   // half the road's width: the whole formation grid fits on it, giants on the outer posts too
  const OUT = 'rgba(14,16,14,0.6)';

  function shade(hex, f) {
    const n = parseInt(hex.slice(1), 16), t = f < 0 ? 0 : 255, p = Math.abs(f);
    const r = Math.round(((n >> 16) & 255) + (t - ((n >> 16) & 255)) * p), g = Math.round(((n >> 8) & 255) + (t - ((n >> 8) & 255)) * p), b = Math.round((n & 255) + (t - (n & 255)) * p);
    return '#' + ((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1);
  }
  const shc = {};
  function sh(hex, f) { const k = hex + f; return shc[k] || (shc[k] = shade(hex, f)); }
  function edge(wy, s) { return CFG.W / 2 + s * (ROAD + Math.sin(wy * 0.011 + s) * 12 + Math.sin(wy * 0.027) * 6); }

  // ---------------- what each land looks like ----------------
  const LOOK = {
    greenwood: { tree: 'oak', road: 'dirt', tint: 'rgba(255,236,170,0.05)', weather: ['clear', 'clear', 'clouds', 'rain'], birds: '#3a3024',
      ground: [['tuft', 170], ['flowers', 16], ['bush', 6], ['stump', 2], ['log', 1], ['stone', 7], ['shroom', 3]], onRoad: [['pebble', 90], ['cobble', 3], ['rut', 1]], verge: 'tuft' },
    gloomweald: { tree: 'dark', road: 'dirt', tint: 'rgba(8,36,28,0.2)', weather: ['shafts', 'mist', 'shafts'], birds: '#1a1424', bats: 1,
      ground: [['tuft', 90], ['moss', 12], ['root', 9], ['glowshroom', 9], ['web', 4], ['stone', 5], ['log', 2], ['bush', 3]], onRoad: [['pebble', 50], ['litter', 80], ['roadroot', 5], ['rut', 1]], verge: 'tuft' },
    mire: { tree: 'willow', road: 'mud', tint: 'rgba(56,76,40,0.1)', weather: ['mist', 'drizzle', 'drizzle'], birds: '#2a2a22',
      ground: [['pool', 5], ['tuft', 110], ['reeds', 16], ['moss', 8], ['log', 2], ['stone', 4], ['shroom', 2]], onRoad: [['puddle', 7], ['planks', 3], ['pebble', 40], ['rut', 1]], verge: 'reeds' },
    barrow: { tree: 'dead', road: 'flag', tint: 'rgba(40,40,72,0.14)', weather: ['mist', 'mist', 'storm'], birds: '#0e0e12',
      ground: [['tuft', 90], ['headstone', 7], ['slab', 3], ['bone', 9], ['skull', 4], ['candle', 5], ['stone', 6], ['fence', 3]], onRoad: [['pebble', 40], ['bone', 3]], verge: 'tuft' },
    frostpeak: { tree: 'pine', road: 'snow', tint: 'rgba(200,226,255,0.07)', weather: ['snow', 'snow', 'blizzard'], birds: '#5a6470',
      ground: [['drift', 14], ['ice', 6], ['tuft', 40], ['stone', 8], ['log', 1]], onRoad: [['footprint', 60], ['drift', 3], ['pebble', 30], ['rut', 1]], verge: 'drift' },
    ashen: { tree: 'char', road: 'basalt', tint: 'rgba(130,34,0,0.1)', weather: ['embers', 'embers', 'ashfall'], birds: null,
      ground: [['crack', 14], ['lavapool', 4], ['ashpile', 12], ['bone', 6], ['skull', 2], ['stone', 8], ['tuft', 20]], onRoad: [['pebble', 50], ['ashpile', 4]], verge: 'ashpile' },
    blight: { tree: 'crystal', road: 'warp', tint: 'rgba(64,0,96,0.12)', weather: ['spores', 'spores', 'pulse'], birds: null,
      ground: [['vein', 12], ['crystal', 9], ['voidpool', 4], ['eyestalk', 6], ['stone', 6], ['tuft', 40]], onRoad: [['pebble', 40], ['vein', 3]], verge: 'eyestalk' },
  };
  Object.assign(LOOK, {
    coast: { tree: 'oak', road: 'dirt', tint: 'rgba(255,240,200,0.06)', weather: ['clear', 'clouds', 'rain', 'clouds'], birds: '#f0f0f0',
      ground: [['tuft', 130], ['reeds', 10], ['stone', 14], ['pool', 2], ['log', 2], ['flowers', 8], ['bush', 3]], onRoad: [['pebble', 110], ['puddle', 2], ['rut', 1]], verge: 'reeds' },
    sporewood: { tree: 'dark', road: 'dirt', tint: 'rgba(70,20,80,0.16)', weather: ['spores', 'mist', 'shafts'], birds: null, bats: 1,
      ground: [['glowshroom', 24], ['shroom', 18], ['moss', 14], ['root', 6], ['tuft', 60], ['log', 3], ['stone', 4]], onRoad: [['litter', 70], ['pebble', 40], ['roadroot', 3]], verge: 'shroom' },
    steppe: { tree: 'dead', road: 'dirt', tint: 'rgba(255,200,120,0.07)', weather: ['clear', 'clear', 'clouds'], birds: '#3a3024',
      ground: [['tuft', 230], ['stone', 9], ['bone', 5], ['skull', 1], ['bush', 4], ['flowers', 5]], onRoad: [['pebble', 80], ['rut', 2]], verge: 'tuft' },
    ruins: { tree: 'dead', road: 'flag', tint: 'rgba(60,70,60,0.1)', weather: ['mist', 'clouds', 'storm'], birds: '#1a1a1a',
      ground: [['slab', 9], ['stone', 16], ['tuft', 90], ['moss', 10], ['fence', 2], ['bone', 3], ['root', 3]], onRoad: [['pebble', 40], ['cobble', 4]], verge: 'tuft' },
    dunes: { tree: 'dead', road: 'dirt', tint: 'rgba(255,210,130,0.08)', weather: ['clear', 'clear', 'clear'], birds: '#2a2218',
      ground: [['stone', 12], ['bone', 8], ['skull', 3], ['tuft', 26]], onRoad: [['pebble', 50], ['footprint', 40]], verge: 'stone' },
    peaks: { tree: 'dead', road: 'flag', tint: 'rgba(110,130,200,0.1)', weather: ['storm', 'clouds', 'storm'], birds: '#20242c',
      ground: [['stone', 26], ['tuft', 50], ['slab', 3], ['bone', 3], ['log', 1]], onRoad: [['pebble', 60], ['cobble', 2]], verge: 'stone' },
    garden: { tree: 'crystal', road: 'flag', tint: 'rgba(60,200,200,0.08)', weather: ['shafts', 'spores', 'mist'], birds: '#e0ffff',
      ground: [['flowers', 40], ['crystal', 10], ['tuft', 90], ['bush', 8], ['glowshroom', 6], ['stone', 5]], onRoad: [['pebble', 40], ['cobble', 3]], verge: 'flowers' },
  });
  const FLOWERS = ['#f4f0d8', '#f0d060', '#e07a8a', '#b8a0f0'];

  // ---------------- things painted onto the ground (c: tile context; k(): next random 0..1) ----------------
  // a soft-edged shadow: one blurred blob, stretched to fit whatever casts it
  let SH = null;
  function softSh(c, x, y, rx, ry, a, rot) {
    if (!SH) { SH = document.createElement('canvas'); SH.width = SH.height = 64; const g = SH.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(0.5, 'rgba(0,0,0,0.86)'); gr.addColorStop(0.78, 'rgba(0,0,0,0.34)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); }
    const ga = c.globalAlpha; c.globalAlpha = ga * Math.min(1, a); rx *= 1.3; ry *= 1.3;
    if (rot) { c.save(); c.translate(x, y); c.rotate(rot); c.drawImage(SH, -rx, -ry, rx * 2, ry * 2); c.restore(); } else c.drawImage(SH, x - rx, y - ry, rx * 2, ry * 2);
    c.globalAlpha = ga;
  }
  G.shade = softSh;
  // a cloud's shadow: a dozen soft lumps run together, no two clouds alike, with no edge to it anywhere. Painted once and kept.
  function cloudPic() {
    if (typeof document === 'undefined') return null;
    const w = 248, h = 160, cv = document.createElement('canvas'); cv.width = w; cv.height = h; const g = cv.getContext('2d');
    const lump = function (x, y, r, a) { const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(10,20,10,' + a + ')'); gr.addColorStop(0.45, 'rgba(10,20,10,' + (a * 0.6).toFixed(3) + ')'); gr.addColorStop(1, 'rgba(10,20,10,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); };
    lump(w * 0.46, h * 0.5, 54, 0.7); lump(w * 0.62, h * 0.56, 46, 0.6);
    for (let i = 0; i < 11; i++) { const a = Math.random() * TAU, d = 0.25 + Math.random() * 0.75, r = 20 + Math.random() * 26; lump(w * 0.52 + Math.cos(a) * d * (w * 0.5 - r - 6), h * 0.52 + Math.sin(a) * d * (h * 0.5 - r - 4), r, 0.3 + Math.random() * 0.3); }
    return cv;
  }
  // a bank of fog, mist or smoke (col: 'rgba(r,g,b,'): long soft lumps run together, fuller in the middle and thinning
  // out ragged to its ends, each lump fading to nothing (and none cut off by the picture's edge), so no bank ends in a
  // hard line and no two are alike (no more flat ovals: user, 2026-12-22). Painted once at about half the size it is
  // shown at (it is all blur) and kept.
  function mistPic(col) {
    if (typeof document === 'undefined') return null;
    const w = 320, h = 120, cv = document.createElement('canvas'); cv.width = w; cv.height = h; const g = cv.getContext('2d');
    const n = 10 + ((Math.random() * 6) | 0), lean = (Math.random() - 0.5) * 0.5;
    for (let i = 0; i < n; i++) {
      const u = (i + 0.2 + Math.random() * 0.6) / n, k = Math.sin(u * Math.PI);
      const r = 13 + (12 + Math.random() * 22) * k, sx = 1.3 + Math.random() * 0.9, rx = r * sx;
      const x = Math.max(rx + 1, Math.min(w - rx - 1, w * u + (Math.random() - 0.5) * 40));
      const y = Math.max(r + 1, Math.min(h - r - 1, h * (0.5 + lean * (u - 0.5)) + (Math.random() - 0.5) * 30));
      const a = (0.28 + Math.random() * 0.34) * (0.45 + 0.55 * k);
      const gr = g.createRadialGradient(0, 0, 0, 0, 0, r);
      gr.addColorStop(0, col + a.toFixed(3) + ')'); gr.addColorStop(0.4, col + (a * 0.7).toFixed(3) + ')'); gr.addColorStop(0.75, col + (a * 0.25).toFixed(3) + ')'); gr.addColorStop(1, col + '0)');
      g.save(); g.translate(x, y); g.scale(sx, 1); g.fillStyle = gr; g.fillRect(-r, -r, r * 2, r * 2); g.restore();
    }
    return cv;
  }
  // six such banks of each colour, made the first time that colour is wanted and kept for the whole march
  function mistPics(R, col) { const P = R.mistP || (R.mistP = {}); return P[col] || (P[col] = mk(6, function () { return mistPic(col); })); }
  function blob(c, x, y, rx, ry, col, rot) { if (col.charCodeAt(0) === 114 && col.indexOf('rgba(0,0,0,0.2') === 0) { softSh(c, x, y, rx, ry, 0.36, rot); return; } c.fillStyle = col; c.beginPath(); c.ellipse(x, y, rx, ry, rot || 0, 0, TAU); c.fill(); }
  function shadow(c, x, y, rx, ry) { blob(c, x + rx * 0.25, y + ry * 0.4, rx * 1.05, ry * 0.9, 'rgba(0,0,0,0.2)'); }
  // ---------------- a rock: a dark foot, a lit top, a crack ----------------
  function rock(c, x, y, r, col, seed, cap) {
    const pts = [], n = 8;
    for (let i = 0; i < n; i++) { const a = i * TAU / n + U.hash(seed + i) * 0.5, rr = r * (0.78 + U.hash(seed + i * 5 + 3) * 0.3); pts.push(Math.cos(a) * rr, Math.sin(a) * rr * 0.86); }
    const path = function (sc, ox, oy) { c.beginPath(); for (let i = 0; i < n; i++) { const px = x + ox + pts[i * 2] * sc, py = y + oy + pts[i * 2 + 1] * sc; if (i) c.lineTo(px, py); else c.moveTo(px, py); } c.closePath(); };
    const top = cap || col, g = c.createLinearGradient(x - r, y - r, x + r, y + r);
    g.addColorStop(0, sh(col, -0.08)); g.addColorStop(1, sh(col, -0.46));
    path(1, 0, 0); c.fillStyle = g; c.fill(); c.strokeStyle = sh(col, -0.66); c.lineWidth = 1.1; c.stroke();
    const g2 = c.createLinearGradient(x - r, y - r, x + r * 0.6, y + r * 0.6); g2.addColorStop(0, sh(top, 0.3)); g2.addColorStop(1, sh(top, -0.06));
    path(0.74, -r * 0.13, -r * 0.17); c.fillStyle = g2; c.fill();
    path(0.36, -r * 0.3, -r * 0.34); c.fillStyle = sh(top, 0.38); c.globalAlpha = 0.7; c.fill(); c.globalAlpha = 1;
    if (r > 7) { c.strokeStyle = sh(col, -0.5); c.lineWidth = 0.9; c.globalAlpha = 0.6; c.beginPath(); c.moveTo(x - r * 0.1, y - r * 0.5); c.lineTo(x + r * 0.12, y - r * 0.08); c.lineTo(x - r * 0.04, y + r * 0.34); c.stroke(); c.globalAlpha = 1; }
  }
  const PAINT = {
    stump: function (c, x, y, k) { const r = 7 + k() * 4; shadow(c, x, y, r, r); blob(c, x, y, r, r * 0.92, '#5a4028'); blob(c, x, y - 0.6, r * 0.74, r * 0.68, '#b89462'); c.strokeStyle = '#8a6a3e'; c.lineWidth = 0.8; for (const q of [0.5, 0.26]) { c.beginPath(); c.ellipse(x, y - 0.6, r * q, r * q * 0.92, 0, 0, TAU); c.stroke(); } },
    log: function (c, x, y, k, b) { const L = 22 + k() * 16, a = k() * 3; c.save(); c.translate(x, y); c.rotate(a); blob(c, 2, 4, L + 2, 6, 'rgba(0,0,0,0.2)'); c.fillStyle = (b.kin || b.id) === 'frostpeak' ? '#6a5a4a' : '#5c4630'; c.strokeStyle = OUT; c.lineWidth = 1.1; c.beginPath(); c.rect(-L, -4.5, L * 2, 9); c.fill(); c.stroke(); c.strokeStyle = 'rgba(0,0,0,0.25)'; for (let i = -1; i <= 1; i++) { c.beginPath(); c.moveTo(-L + 3, i * 2.6); c.lineTo(L - 3, i * 2.6 + (k() - 0.5)); c.stroke(); } blob(c, L, 0, 2.4, 4.5, '#b89462'); if ((b.kin || b.id) === 'frostpeak') { c.fillStyle = '#f0f6fa'; c.fillRect(-L + 2, -4.5, L * 2 - 6, 3); } c.restore(); },
    stone: function (c, x, y, k, b) { const r = 4 + k() * 6; shadow(c, x, y, r, r * 0.8); rock(c, x, y, r, b.rock, (x * 31 + y) | 0, (b.kin || b.id) === 'frostpeak' ? '#f0f6fa' : null); },
    shroom: function (c, x, y, k, b) { for (let i = 0; i < 3; i++) { const fx = x + (k() - 0.5) * 14, fy = y + (k() - 0.5) * 10, r = 2.4 + k() * 2; blob(c, fx + 0.8, fy + 1, r, r * 0.8, 'rgba(0,0,0,0.2)'); blob(c, fx, fy, r, r * 0.9, b.id === 'mire' ? '#b8a878' : '#c8402e'); blob(c, fx - r * 0.3, fy - r * 0.2, r * 0.25, r * 0.25, '#f4ecd8'); blob(c, fx + r * 0.35, fy + r * 0.1, r * 0.18, r * 0.18, '#f4ecd8'); } },
    glowshroom: function (c, x, y, k, b, P) { for (let i = 0; i < 3; i++) { const fx = x + (k() - 0.5) * 16, fy = y + (k() - 0.5) * 12, r = 2.2 + k() * 2.2; blob(c, fx, fy, r, r * 0.9, '#3ac8b0'); blob(c, fx - r * 0.2, fy - r * 0.2, r * 0.45, r * 0.4, '#b8fff0'); } P.push({ k: 'glow', x, y, r: 15, col: '#5af0d0', a: 0.2, rate: 1.2 + k(), ph: k() * 6 }); },
    moss: function (c, x, y, k, b) { c.globalAlpha = 0.55; for (let i = 0; i < 4; i++) blob(c, x + (k() - 0.5) * 30, y + (k() - 0.5) * 20, 8 + k() * 10, 5 + k() * 7, b.id === 'mire' ? '#6a7a3a' : '#3a5a3c', k() * 3); c.globalAlpha = 1; },
    root: function (c, x, y, k) { c.strokeStyle = '#1e2420'; c.lineWidth = 2.4; c.lineCap = 'round'; c.beginPath(); c.moveTo(x, y); const a = k() * TAU; let px = x, py = y; for (let i = 0; i < 4; i++) { const nx = px + Math.cos(a + (k() - 0.5) * 1.6) * 12, ny = py + Math.sin(a + (k() - 0.5) * 1.6) * 12; c.quadraticCurveTo(px + (k() - 0.5) * 10, py + (k() - 0.5) * 10, nx, ny); px = nx; py = ny; } c.stroke(); c.lineCap = 'butt'; },
    web: function (c, x, y, k) { c.strokeStyle = 'rgba(225,230,235,0.4)'; c.lineWidth = 0.8; const r = 14 + k() * 10; c.beginPath(); for (let i = 0; i < 7; i++) { const a = i * TAU / 7; c.moveTo(x, y); c.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } for (const q of [0.35, 0.65, 0.95]) for (let i = 0; i < 7; i++) { const a = i * TAU / 7, a2 = (i + 1) * TAU / 7; c.moveTo(x + Math.cos(a) * r * q, y + Math.sin(a) * r * q); c.lineTo(x + Math.cos(a2) * r * q, y + Math.sin(a2) * r * q); } c.stroke(); },
    litter: function (c, x, y, k) { blob(c, x, y, 1.6 + k() * 1.6, 1 + k(), ['#6a5a34', '#5a4a2e', '#7a5a2a', '#3a4a30'][(k() * 4) | 0], k() * 3); },
    roadroot: function (c, x, y, k) { const s = k() < 0.5 ? -1 : 1, x0 = CFG.W / 2 + s * (ROAD + 6); c.strokeStyle = '#2a2e26'; c.lineWidth = 3; c.lineCap = 'round'; c.beginPath(); c.moveTo(x0, y); c.bezierCurveTo(x0 - s * 40, y + (k() - 0.5) * 30, x0 - s * 80, y + (k() - 0.5) * 40, x0 - s * (90 + k() * 90), y + (k() - 0.5) * 50); c.stroke(); c.lineCap = 'butt'; },
    pool: function (c, x, y, k, b, P) { const rx = 22 + k() * 26, ry = 13 + k() * 14, rot = (k() - 0.5) * 0.8; blob(c, x, y, rx + 4, ry + 4, '#3a3a26', rot); blob(c, x, y, rx, ry, '#2c5048', rot); blob(c, x - rx * 0.15, y - ry * 0.15, rx * 0.7, ry * 0.62, '#346058', rot); for (let i = 0; i < 3; i++) { const lx = x + (k() - 0.5) * rx * 1.2, ly = y + (k() - 0.5) * ry * 1.1; blob(c, lx, ly, 3.6, 3, '#5a8a3a'); c.fillStyle = '#2c5048'; c.beginPath(); c.moveTo(lx, ly); c.lineTo(lx + 4, ly - 1.5); c.lineTo(lx + 4, ly + 1.5); c.fill(); } P.push({ k: 'bubble', x, y, rx: rx * 0.6, ry: ry * 0.6, ph: k() }); },
    puddle: function (c, x, y, k, b, P) { const rx = 12 + k() * 18, ry = 6 + k() * 8, rot = (k() - 0.5); blob(c, x, y, rx + 2, ry + 2, sh(b.road, -0.25), rot); blob(c, x, y, rx, ry, '#4a5a4c', rot); blob(c, x - rx * 0.2, y - ry * 0.2, rx * 0.5, ry * 0.4, '#5c6e5e', rot); if (k() < 0.5) P.push({ k: 'bubble', x, y, rx: rx * 0.5, ry: ry * 0.5, ph: k() }); },
    planks: function (c, x, y, k) { const n = 5 + ((k() * 5) | 0), w = 70 + k() * 60; c.save(); c.translate(x, y); c.rotate((k() - 0.5) * 0.16); for (let i = 0; i < n; i++) { c.fillStyle = ['#7a6444', '#6c583c', '#84704e'][(k() * 3) | 0]; c.strokeStyle = 'rgba(0,0,0,0.4)'; c.lineWidth = 1; const ox = (k() - 0.5) * 8; c.beginPath(); c.rect(-w / 2 + ox, i * 9 - n * 4.5, w, 7.6); c.fill(); c.stroke(); c.fillStyle = 'rgba(0,0,0,0.35)'; c.fillRect(-w / 2 + ox + 4, i * 9 - n * 4.5 + 3, 1.6, 1.6); c.fillRect(w / 2 + ox - 6, i * 9 - n * 4.5 + 3, 1.6, 1.6); } c.restore(); },
    reeds: function (c, x, y, k) { c.lineWidth = 1.4; for (let i = 0; i < 6; i++) { const rx = x + (k() - 0.5) * 14, hgt = 7 + k() * 8, lean = (k() - 0.5) * 5; c.strokeStyle = i % 2 ? '#7a8a44' : '#5a6a34'; c.beginPath(); c.moveTo(rx, y); c.lineTo(rx + lean, y - hgt); c.stroke(); if (i % 3 === 0) blob(c, rx + lean, y - hgt, 1.3, 2.6, '#5a4028', lean * 0.1); } },
    headstone: function (c, x, y, k, b) { const w = 9 + k() * 5, hgt = 12 + k() * 5, lean = (k() - 0.5) * 0.3; blob(c, x + 3, y + 3, w * 0.9, 4, 'rgba(0,0,0,0.25)'); c.save(); c.translate(x, y); c.rotate(lean); c.fillStyle = sh(b.rock, -0.12); c.strokeStyle = OUT; c.lineWidth = 1.2; c.beginPath(); c.moveTo(-w / 2, 2); c.lineTo(-w / 2, -hgt + w / 2); c.arc(0, -hgt + w / 2, w / 2, Math.PI, 0); c.lineTo(w / 2, 2); c.closePath(); c.fill(); c.stroke(); c.strokeStyle = 'rgba(0,0,0,0.35)'; c.lineWidth = 1; c.beginPath(); if (k() < 0.5) { c.moveTo(0, -hgt + 3); c.lineTo(0, -4); c.moveTo(-2.6, -hgt + 6); c.lineTo(2.6, -hgt + 6); } else { c.moveTo(-2.6, -hgt + 6); c.lineTo(2.6, -hgt + 6); c.moveTo(-2.6, -hgt + 9); c.lineTo(2.6, -hgt + 9); } c.stroke(); c.restore(); blob(c, x, y + 3, w * 0.8, 2.4, sh(b.ground, -0.2)); },
    slab: function (c, x, y, k, b) { c.save(); c.translate(x, y); c.rotate((k() - 0.5) * 0.5); c.fillStyle = 'rgba(0,0,0,0.22)'; c.fillRect(-9, -15, 22, 34); c.fillStyle = sh(b.rock, -0.05); c.strokeStyle = OUT; c.lineWidth = 1.2; c.beginPath(); c.rect(-11, -17, 22, 34); c.fill(); c.stroke(); c.fillStyle = sh(b.rock, 0.12); c.fillRect(-8, -14, 16, 28); c.strokeStyle = 'rgba(0,0,0,0.3)'; c.beginPath(); c.moveTo(0, -10); c.lineTo(0, 6); c.moveTo(-4, -5); c.lineTo(4, -5); c.moveTo(-6, 12); c.lineTo(2, -2); c.stroke(); c.restore(); },
    bone: function (c, x, y, k, b) { c.save(); c.translate(x, y); c.rotate(k() * 3); const L = 4 + k() * 4; c.strokeStyle = (b.kin || b.id) === 'ashen' ? '#a89a8a' : '#d8d4c0'; c.lineWidth = 1.8; c.lineCap = 'round'; c.beginPath(); c.moveTo(-L, 0); c.lineTo(L, 0); c.stroke(); c.lineCap = 'butt'; c.fillStyle = c.strokeStyle; for (const s of [-1, 1]) { c.beginPath(); c.arc(s * L, -1.1, 1.3, 0, TAU); c.arc(s * L, 1.1, 1.3, 0, TAU); c.fill(); } c.restore(); },
    skull: function (c, x, y, k, b) { const col = (b.kin || b.id) === 'ashen' ? '#a89a8a' : '#dcd8c4'; blob(c, x + 1, y + 1.4, 4.4, 3.6, 'rgba(0,0,0,0.22)'); blob(c, x, y, 4.2, 3.8, col); blob(c, x, y + 3, 2.6, 2, col); c.fillStyle = '#1e1e22'; c.beginPath(); c.arc(x - 1.6, y + 0.4, 1.1, 0, TAU); c.arc(x + 1.6, y + 0.4, 1.1, 0, TAU); c.fill(); },
    candle: function (c, x, y, k, b, P) { for (let i = 0; i < 3; i++) { const cx = x + (i - 1) * 5 + (k() - 0.5) * 2, cy = y + (k() - 0.5) * 5; blob(c, cx, cy + 1, 2.8, 1.8, '#c8c0a0'); c.fillStyle = '#e8e0c0'; c.fillRect(cx - 1.3, cy - 5 - i, 2.6, 5 + i); P.push({ k: 'flame', x: cx, y: cy - 6 - i, ph: k() * 6 }); } },
    fence: function (c, x, y, k) { c.strokeStyle = '#1e1e24'; c.lineWidth = 1.6; const n = 4 + ((k() * 3) | 0), lean = (k() - 0.5) * 0.2; c.beginPath(); for (let i = 0; i < n; i++) { const px = x + i * 8; c.moveTo(px, y); c.lineTo(px + lean * 12, y - 13 - (i % 2) * 2); } c.moveTo(x - 2, y - 8); c.lineTo(x + n * 8 - 4, y - 8 + lean * 10); c.stroke(); },
    drift: function (c, x, y, k, b) { const rx = 16 + k() * 26, ry = 6 + k() * 8, rot = (k() - 0.5) * 0.6; blob(c, x + 2, y + 3, rx, ry, '#a8bccc', rot); blob(c, x, y, rx, ry, '#f4f9fc', rot); blob(c, x - rx * 0.2, y - ry * 0.25, rx * 0.5, ry * 0.4, '#ffffff', rot); },
    ice: function (c, x, y, k) { const r = 14 + k() * 16; c.fillStyle = '#b4dcee'; c.strokeStyle = '#e8f6fc'; c.lineWidth = 1.2; c.beginPath(); for (let i = 0; i < 7; i++) { const a = i * TAU / 7 + k() * 0.4, rr = r * (0.7 + k() * 0.4); if (i) c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr * 0.7); else c.moveTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr * 0.7); } c.closePath(); c.fill(); c.stroke(); c.strokeStyle = 'rgba(255,255,255,0.7)'; c.beginPath(); c.moveTo(x - r * 0.4, y - r * 0.1); c.lineTo(x - r * 0.1, y - r * 0.3); c.moveTo(x, y + r * 0.1); c.lineTo(x + r * 0.35, y - r * 0.1); c.stroke(); },
    footprint: function (c, x, y, k, b) { c.fillStyle = sh(b.road, -0.14); for (let i = 0; i < 3; i++) { c.beginPath(); c.ellipse(x + (i % 2 ? 4 : -4), y - i * 9, 2.2, 3.4, 0, 0, TAU); c.fill(); } },
    crack: function (c, x, y, k, b, P) { c.lineCap = 'round'; const a = k() * TAU; let px = x, py = y; const pts = [[x, y]]; for (let i = 0; i < 5; i++) { px += Math.cos(a + (k() - 0.5) * 1.8) * (8 + k() * 8); py += Math.sin(a + (k() - 0.5) * 1.8) * (8 + k() * 8); pts.push([px, py]); } for (const st of [['#1a0e0c', 5], ['#d8401a', 2.6], ['#ffb040', 1]]) { c.strokeStyle = st[0]; c.lineWidth = st[1]; c.beginPath(); c.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]); c.stroke(); } c.lineCap = 'butt'; P.push({ k: 'glow', x: pts[2][0], y: pts[2][1], r: 22, col: '#ff6a20', a: 0.16, rate: 0.8 + k(), ph: k() * 6 }); },
    ashpile: function (c, x, y, k) { const rx = 8 + k() * 12, ry = 4 + k() * 6, rot = k() * 3; blob(c, x, y, rx, ry, '#2a2422', rot); blob(c, x - 1, y - 1, rx * 0.6, ry * 0.55, '#5a504c', rot); blob(c, x - 2, y - 1.6, rx * 0.25, ry * 0.25, '#8a807a', rot); },
    lavapool: function (c, x, y, k, b, P) { const rx = 16 + k() * 20, ry = 10 + k() * 12, rot = (k() - 0.5) * 0.8; blob(c, x, y, rx + 5, ry + 5, '#1a100e', rot); blob(c, x, y, rx, ry, '#c8361a', rot); blob(c, x - rx * 0.1, y - ry * 0.1, rx * 0.72, ry * 0.66, '#ff7a1e', rot); blob(c, x - rx * 0.2, y - ry * 0.15, rx * 0.36, ry * 0.3, '#ffc23a', rot); for (let i = 0; i < 3; i++) blob(c, x + (k() - 0.5) * rx, y + (k() - 0.5) * ry, 3 + k() * 3, 2 + k() * 2, '#3a1c14', k() * 3); P.push({ k: 'glow', x, y, r: rx + 20, col: '#ff6a20', a: 0.22, rate: 1 + k(), ph: k() * 6 }); P.push({ k: 'lava', x, y, rx: rx * 0.6, ry: ry * 0.6, ph: k() }); },
    vein: function (c, x, y, k, b, P) { c.lineCap = 'round'; const a = k() * TAU; let px = x, py = y; c.beginPath(); c.moveTo(x, y); for (let i = 0; i < 5; i++) { const nx = px + Math.cos(a + (k() - 0.5) * 1.4) * 14, ny = py + Math.sin(a + (k() - 0.5) * 1.4) * 14; c.quadraticCurveTo(px + (k() - 0.5) * 14, py + (k() - 0.5) * 14, nx, ny); px = nx; py = ny; } c.strokeStyle = '#1a0e26'; c.lineWidth = 4.4; c.stroke(); c.strokeStyle = '#8a3ad0'; c.lineWidth = 2; c.stroke(); c.strokeStyle = '#d8a0ff'; c.lineWidth = 0.7; c.stroke(); c.lineCap = 'butt'; P.push({ k: 'glow', x: (x + px) / 2, y: (y + py) / 2, r: 20, col: '#a050f0', a: 0.14, rate: 0.7 + k(), ph: k() * 6 }); },
    crystal: function (c, x, y, k, b, P) { const n = 3 + ((k() * 3) | 0); blob(c, x + 2, y + 3, 9, 4, 'rgba(0,0,0,0.25)'); for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + (i - (n - 1) / 2) * 0.55 + (k() - 0.5) * 0.2, L = 8 + k() * 9, w = 2.4 + k() * 1.6, tx = x + Math.cos(a) * L, ty = y + Math.sin(a) * L, nx = -Math.sin(a) * w, ny = Math.cos(a) * w; c.fillStyle = '#7a4ab8'; c.strokeStyle = OUT; c.lineWidth = 1; c.beginPath(); c.moveTo(x - nx, y - ny); c.lineTo(tx, ty); c.lineTo(x + nx, y + ny); c.closePath(); c.fill(); c.stroke(); c.fillStyle = '#c8a0ff'; c.beginPath(); c.moveTo(x - nx, y - ny); c.lineTo(tx, ty); c.lineTo(x, y); c.closePath(); c.fill(); } P.push({ k: 'glow', x, y: y - 6, r: 16, col: '#b070ff', a: 0.2, rate: 1 + k(), ph: k() * 6 }); },
    voidpool: function (c, x, y, k, b, P) { const r = 14 + k() * 14; blob(c, x, y, r + 5, (r + 5) * 0.7, '#3a2a52'); blob(c, x, y, r, r * 0.7, '#0c0614'); P.push({ k: 'swirl', x, y, r, ph: k() * 6 }); },
    eyestalk: function (c, x, y, k) { c.strokeStyle = '#3a2a52'; c.lineWidth = 2; const lean = (k() - 0.5) * 8; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + lean, y - 6, x + lean * 0.6, y - 12); c.stroke(); blob(c, x + lean * 0.6, y - 13, 3.4, 3.4, '#e8dcf4'); blob(c, x + lean * 0.6, y - 13, 1.6, 1.6, '#e8ff5a'); blob(c, x + lean * 0.6, y - 13, 0.7, 0.7, '#12041c'); },
    cobble: function (c, x, y, k, b) { for (let i = 0; i < 12; i++) { const px = x + (k() - 0.5) * 50, py = y + (k() - 0.5) * 34; blob(c, px + 0.8, py + 1, 5, 3.6, sh(b.road, -0.25)); blob(c, px, py, 4.6, 3.3, sh(b.rock, k() * 0.16)); } },
    rut: function () {},
  };

  // ---------------- the ground's own texture: grain, a weave of blades or specks, soft patches ----------------
  // (all of it goes into a ground tile, which is painted once and afterwards only copied to the screen)
  function mkc(w, h) { const cv = document.createElement('canvas'); cv.width = Math.max(1, Math.round(w)); cv.height = Math.max(1, Math.round(h)); return cv; }
  function rgbOf(hex) { const n = parseInt(hex.slice(1), 16); return ((n >> 16) & 255) + ',' + ((n >> 8) & 255) + ',' + (n & 255); }
  function mixc(a, b, k) { const x = parseInt(a.slice(1), 16), y = parseInt(b.slice(1), 16), f = function (s) { const p = (x >> s) & 255, q = (y >> s) & 255; return Math.round(p + (q - p) * k); }; return '#' + ((1 << 24) | (f(16) << 16) | (f(8) << 8) | f(0)).toString(16).slice(1); }
  // smooth noise along a line: the same value for the same place, whichever tile asks
  function vn(x) { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return U.hash(i * 7 + 3) * (1 - u) + U.hash(i * 7 + 10) * u; }

  // ---------------- grain: one square of soft grey noise, laid over a finished tile ----------------
  let GRAIN = null;
  function grain() {
    if (GRAIN) return GRAIN;
    const N = 256, cv = mkc(N, N), g = cv.getContext('2d'), im = g.createImageData(N, N), d = im.data, v = new Float32Array(N * N);
    for (const oct of [[8, 0.5], [16, 0.27], [32, 0.15], [64, 0.08]]) {
      const P = oct[0], cell = N / P, lat = new Float32Array(P * P);
      for (let i = 0; i < P * P; i++) lat[i] = U.hash(i * 13 + P * 977);
      for (let y = 0; y < N; y++) {
        const fy = y / cell, y0 = Math.floor(fy), ty = fy - y0, uy = ty * ty * (3 - 2 * ty), r0 = (y0 % P) * P, r1 = ((y0 + 1) % P) * P;
        for (let x = 0; x < N; x++) {
          const fx = x / cell, x0 = Math.floor(fx), tx = fx - x0, ux = tx * tx * (3 - 2 * tx), c0 = x0 % P, c1 = (x0 + 1) % P;
          v[y * N + x] += oct[1] * ((lat[r0 + c0] * (1 - ux) + lat[r0 + c1] * ux) * (1 - uy) + (lat[r1 + c0] * (1 - ux) + lat[r1 + c1] * ux) * uy);
        }
      }
    }
    for (let i = 0; i < N * N; i++) { const q = Math.max(0, Math.min(255, Math.round(128 + (v[i] - 0.5) * 300))); d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = q; d[i * 4 + 3] = 255; }
    g.putImageData(im, 0, 0);
    return (GRAIN = cv);
  }

  // ---------------- the weave of the ground: one square of blades or specks per land, repeated ----------------
  const WEAVE = {};
  const GROUND = { frostpeak: 'snow', ashen: 'ash', blight: 'ash', dunes: 'sand', peaks: 'scree', barrow: 'thin', ruins: 'thin', steppe: 'long' };
  function weave(b) {
    if (WEAVE[b.id]) return WEAVE[b.id];
    const N = 256, cv = mkc(N, N), g = cv.getContext('2d'), kind = GROUND[b.id] || 'grass';
    let n = 0; const k = function () { return U.hash(b.idx * 7919 + (n++) * 31 + 5); };
    const wrap = function (fn) { for (const ox of [-N, 0, N]) for (const oy of [-N, 0, N]) { g.save(); g.translate(ox, oy); fn(); g.restore(); } };
    g.lineCap = 'round';
    if (kind === 'grass' || kind === 'long' || kind === 'thin') {
      const cols = [b.deco[0], b.deco[1], b.deco[2], b.ground2, sh(b.deco[1], 0.16), sh(b.deco[0], -0.14)];
      const count = kind === 'thin' ? 520 : kind === 'long' ? 1500 : 1250, len = kind === 'long' ? 8 : 5.5;
      for (let i = 0; i < count; i++) {
        const x = k() * N, y = k() * N, L = len * (0.5 + k()), lean = (k() - 0.5) * L * 0.9, col = cols[(k() * cols.length) | 0], a = 0.35 + k() * 0.45, w = 0.9 + k() * 0.7;
        const near = x < 12 || x > N - 12 || y < 12 || y > N - 12;
        const one = function () { g.strokeStyle = col; g.globalAlpha = a; g.lineWidth = w; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + lean * 0.2, y - L * 0.6, x + lean, y - L); g.stroke(); };
        if (near) wrap(one); else one();
      }
    } else {
      const lightC = kind === 'snow' ? '#ffffff' : kind === 'sand' ? sh(b.ground, 0.2) : sh(b.ground, 0.16), darkC = kind === 'snow' ? '#8fa8c0' : sh(b.ground, -0.3);
      if (kind === 'sand' || kind === 'snow') for (let i = 0; i < 26; i++) {              // ripples the wind leaves
        const x = k() * N, y = k() * N, L = 26 + k() * 50, bow = (k() - 0.5) * 10;
        const one = function () { g.strokeStyle = darkC; g.globalAlpha = kind === 'snow' ? 0.16 : 0.2; g.lineWidth = 1.6; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + L * 0.5, y + bow, x + L, y + bow * 0.2); g.stroke(); g.strokeStyle = lightC; g.globalAlpha = 0.28; g.lineWidth = 1.1; g.beginPath(); g.moveTo(x, y - 1.6); g.quadraticCurveTo(x + L * 0.5, y + bow - 1.6, x + L, y + bow * 0.2 - 1.6); g.stroke(); };
        wrap(one);
      }
      for (let i = 0; i < (kind === 'snow' ? 260 : 900); i++) {
        const x = k() * N, y = k() * N, r = 0.5 + k() * (kind === 'scree' ? 2 : 1.1), lite = k() < 0.45;
        g.fillStyle = lite ? lightC : darkC; g.globalAlpha = lite ? 0.4 : 0.34; g.beginPath(); g.ellipse(x, y, r * 1.3, r, k() * 3, 0, TAU); g.fill();
      }
    }
    return (WEAVE[b.id] = cv);
  }

  const BLOBS = {};
  function softBlob(c, x, y, rx, ry, col, a, rot) {
    let sp = BLOBS[col];
    if (!sp) { sp = BLOBS[col] = mkc(48, 48); const g = sp.getContext('2d'), gr = g.createRadialGradient(24, 24, 0, 24, 24, 24), q = rgbOf(col); gr.addColorStop(0, 'rgba(' + q + ',1)'); gr.addColorStop(0.55, 'rgba(' + q + ',0.62)'); gr.addColorStop(1, 'rgba(' + q + ',0)'); g.fillStyle = gr; g.fillRect(0, 0, 48, 48); }
    const ga = c.globalAlpha; c.globalAlpha = ga * Math.min(1, a);
    if (rot) { c.save(); c.translate(x, y); c.rotate(rot); c.drawImage(sp, -rx, -ry, rx * 2, ry * 2); c.restore(); } else c.drawImage(sp, x - rx, y - ry, rx * 2, ry * 2);
    c.globalAlpha = ga;
  }
  // a stone lying on the ground: its shadow, itself, the light on its upper side
  function pebble2(c, x, y, rx, ry, col, rot) {
    c.fillStyle = 'rgba(20,14,10,0.3)'; c.beginPath(); c.ellipse(x + rx * 0.3, y + ry * 0.45, rx, ry, rot, 0, TAU); c.fill();
    c.fillStyle = col; c.beginPath(); c.ellipse(x, y, rx, ry, rot, 0, TAU); c.fill();
    c.fillStyle = 'rgba(255,248,226,0.3)'; c.beginPath(); c.ellipse(x - rx * 0.24, y - ry * 0.28, rx * 0.5, ry * 0.42, rot, 0, TAU); c.fill();
  }
  function tuft2(c, x, y, k, b, big) {
    const s = (big ? 6 : 3.4) + k() * 4.5, n = big ? 6 : 4;
    c.lineCap = 'round';
    for (let i = 0; i < n; i++) {
      const f = (i / (n - 1) - 0.5) * 2, col = i % 2 ? b.deco[(k() * 3) | 0] : sh(b.deco[1], 0.1 + k() * 0.14);
      c.strokeStyle = col; c.lineWidth = 1.5; c.globalAlpha = 0.92; c.beginPath(); c.moveTo(x + f * 1.8, y); c.quadraticCurveTo(x + f * 2.6, y - s * 0.6, x + f * (3.6 + k() * 2), y - s * (1 - Math.abs(f) * 0.3)); c.stroke();
    }
    c.globalAlpha = 1; c.lineCap = 'butt';
  }
  PAINT.tuft = function (c, x, y, k, b) { softBlob(c, x + 1.5, y + 1, 6, 3, '#101408', 0.16); tuft2(c, x, y, k, b, k() < 0.25); };
  PAINT.pebble = function (c, x, y, k, b) { pebble2(c, x, y, 1.5 + k() * 2.8, 1.1 + k() * 1.9, k() < 0.5 ? sh(b.road, -0.2) : mixc(b.road, b.rock, 0.6), k() * 3); };
  PAINT.flowers = function (c, x, y, k, b) {
    const col = FLOWERS[(k() * 4) | 0];
    for (let i = 0; i < 6; i++) {
      const fx = x + (k() - 0.5) * 24, fy = y + (k() - 0.5) * 17, r = 1.9 + k() * 0.9;
      c.strokeStyle = b.deco[0]; c.lineWidth = 1; c.beginPath(); c.moveTo(fx, fy); c.lineTo(fx + 1, fy + 3.4); c.stroke();
      c.fillStyle = 'rgba(10,14,8,0.25)'; c.beginPath(); c.arc(fx + 0.9, fy + 1.2, r, 0, TAU); c.fill();
      c.fillStyle = col; for (let p = 0; p < 5; p++) { const a = p * TAU / 5 + i; c.beginPath(); c.arc(fx + Math.cos(a) * r * 0.62, fy + Math.sin(a) * r * 0.62, r * 0.55, 0, TAU); c.fill(); }
      c.fillStyle = '#e8b030'; c.beginPath(); c.arc(fx, fy, r * 0.42, 0, TAU); c.fill();
    }
  };
  PAINT.bush = function (c, x, y, k, b) {
    const r = 10 + k() * 7;
    softSh(c, x + r * 0.34, y + r * 0.46, r * 1.16, r * 0.9, 0.42);
    for (let i = 0; i < 7; i++) { const a = i * TAU / 7 + k(); c.fillStyle = sh(b.tree, -0.3 + (i % 2) * 0.08); c.beginPath(); c.arc(x + Math.cos(a) * r * 0.55, y + Math.sin(a) * r * 0.46, r * 0.56, 0, TAU); c.fill(); }
    for (let i = 0; i < 6; i++) { const a = i * TAU / 6 + k(); c.fillStyle = sh(b.tree, -0.06 + (i % 2) * 0.1); c.beginPath(); c.arc(x - r * 0.1 + Math.cos(a) * r * 0.34, y - r * 0.12 + Math.sin(a) * r * 0.3, r * 0.4, 0, TAU); c.fill(); }
    for (let i = 0; i < 4; i++) { const a = i * TAU / 4 + k(); c.fillStyle = sh(b.tree, 0.2 + (i % 2) * 0.1); c.beginPath(); c.arc(x - r * 0.24 + Math.cos(a) * r * 0.2, y - r * 0.26 + Math.sin(a) * r * 0.18, r * 0.24, 0, TAU); c.fill(); }
    if (b.id === 'greenwood') for (let i = 0; i < 5; i++) { const bx = x + (k() - 0.5) * r * 1.3, by = y + (k() - 0.5) * r; c.fillStyle = '#7a1420'; c.beginPath(); c.arc(bx + 0.4, by + 0.5, 1.5, 0, TAU); c.fill(); c.fillStyle = '#d8323e'; c.beginPath(); c.arc(bx, by, 1.4, 0, TAU); c.fill(); c.fillStyle = 'rgba(255,255,255,0.6)'; c.beginPath(); c.arc(bx - 0.4, by - 0.4, 0.45, 0, TAU); c.fill(); }
  };

  // ---------------- paving, each stone with a lit edge and a dark one ----------------
  function paving(c, b, kind, y0, H, k, P) {
    const gap = kind === 'flag' ? sh(b.road, -0.52) : kind === 'basalt' ? '#120a08' : '#150c1e', rowH = kind === 'flag' ? 25 : kind === 'basalt' ? 40 : 20, w0 = kind === 'flag' ? 30 : kind === 'basalt' ? 46 : 60, w1 = kind === 'flag' ? 34 : 50;
    for (let y = 0; y < H; y += rowH) {
      const xl = edge2(y0 + y + rowH / 2, -1) + 6, xr = edge2(y0 + y + rowH / 2, 1) - 6;
      let x = xl + (k() * 20 - 20);
      while (x < xr) {
        const w = w0 + k() * w1, x0 = Math.max(xl, x), x1 = Math.min(xr, x + w), tone = (k() - 0.5) * 0.2, gone = k() <= (kind === 'flag' ? 0.1 : 0.04), jig = (k() - 0.5) * 1.4;
        if (x1 - x0 > 8 && !gone) {
          const X = x0 + 1.4, Y = y + 1.4 + jig, Wd = x1 - x0 - 2.8, Hg = rowH - 2.8, base = tone < 0 ? sh(b.road, tone) : sh(b.road, tone);
          const g = c.createLinearGradient(X, Y, X + Wd * 0.4, Y + Hg); g.addColorStop(0, sh(base, 0.07)); g.addColorStop(1, sh(base, -0.1));
          c.fillStyle = gap; c.fillRect(X - 1.2, Y - 1.2, Wd + 2.4, Hg + 2.4);
          c.fillStyle = g; c.fillRect(X, Y, Wd, Hg);
          c.fillStyle = 'rgba(255,250,235,0.2)'; c.fillRect(X, Y, Wd, 1.3); c.fillRect(X, Y, 1.3, Hg);                 // the edges that take the light
          c.fillStyle = 'rgba(10,8,14,0.3)'; c.fillRect(X, Y + Hg - 1.5, Wd, 1.5); c.fillRect(X + Wd - 1.5, Y, 1.5, Hg);
          if (k() < 0.24) { c.strokeStyle = 'rgba(10,8,14,0.4)'; c.lineWidth = 0.9; const cx = X + Wd * (0.2 + k() * 0.6); c.beginPath(); c.moveTo(cx, Y + 1); c.lineTo(cx + (k() - 0.5) * 8, Y + Hg * 0.5); c.lineTo(cx + (k() - 0.5) * 10, Y + Hg - 1); c.stroke(); c.strokeStyle = 'rgba(255,250,235,0.14)'; c.beginPath(); c.moveTo(cx + 1, Y + 1); c.lineTo(cx + 1 + (k() - 0.5) * 2, Y + Hg * 0.5); c.stroke(); }
          if (k() < 0.3) for (let i = 0; i < 5; i++) { c.fillStyle = k() < 0.5 ? 'rgba(10,8,14,0.2)' : 'rgba(255,250,235,0.16)'; c.fillRect(X + k() * Wd, Y + k() * Hg, 1.2 + k() * 1.6, 1 + k()); }
          if (kind !== 'flag' && k() < 0.1) { const col = kind === 'basalt' ? ['#d8401a', '#ffb040', '#ff6a20'] : ['#8a3ad0', '#d8a0ff', '#a050f0']; c.strokeStyle = col[0]; c.lineWidth = 2.4; c.beginPath(); c.moveTo(x0, y + rowH); c.lineTo(x1, y + rowH); c.stroke(); c.strokeStyle = col[1]; c.lineWidth = 0.9; c.stroke(); P.push({ k: 'glow', x: (x0 + x1) / 2, y: y + rowH, r: 18, col: col[2], a: 0.13, rate: 0.8 + k(), ph: k() * 6 }); }
        } else if (x1 - x0 > 8 && kind === 'flag') {                                    // a stone gone: earth, and something growing in it
          softBlob(c, (x0 + x1) / 2, y + rowH / 2, (x1 - x0) * 0.5, rowH * 0.5, sh(b.ground, -0.3), 0.7);
          tuft2(c, x0 + (x1 - x0) * (0.3 + k() * 0.4), y + rowH * 0.7, k, b, false);
        }
        x += w;
      }
    }
    if (kind === 'flag') for (let i = 0; i < 9; i++) softBlob(c, CFG.W / 2 + (k() * 2 - 1) * (ROAD - 20), k() * H, 16 + k() * 30, 10 + k() * 18, mixc(b.deco[0], b.ground, 0.5), 0.26, k() * 3);   // moss in the joints
  }

  // the road's edge, a little ragged
  function edge2(wy, s) { return edge(wy, s) + s * ((vn(wy * 0.06 + s * 50) - 0.5) * 13 + (vn(wy * 0.21 + s * 90) - 0.5) * 5); }

  // ---------------- the wild beside the road (user, 2026-12-20) ----------------
  // The land is painted EX beyond each side of the field, so a view turned out shows more of it, never a mirror. Where
  // the wild begins wanders: out into glades, in as spurs. Its deep part (trees, rocks) is kept in two strips a chunk,
  // drawn over whatever walks beneath; only its front row is drawn one by one (a tree sways). None of it blocks the way.
  // Each land has its own wild (WILD): how thick it grows (dens), how much of it is rock (rock, and how big: rockR), how
  // dark the ground under it lies (floor), what grows at its edge (deco) and is scattered through it (scatter), what fills
  // its glades (glade) and its ponds (pond); the coast has the sea on its right, the dunes their ridges of sand.
  const EX = 340;
  G.EDGES = !(typeof location !== 'undefined' && /[?&]edges=0/.test(location.search));      // (?edges=0: the old straight tree line, for comparing)
  const WILD = {
    greenwood: { dens: 1, rock: 0, floor: 1 },
    gloomweald: { dens: 1, rock: 0.03, floor: 1.35, deco: ['root', 'glowshroom', 'bush', 'web', 'moss'], glade: ['glowshroom', 'moss', 'root'], pond: 'pool' },
    sporewood: { dens: 0.85, rock: 0.03, floor: 1.2, deco: ['glowshroom', 'shroom', 'shroom', 'moss', 'root'], glade: ['glowshroom', 'shroom', 'moss'], pond: 'pool' },
    mire: { dens: 0.55, rock: 0.02, floor: 0.9, deco: ['reeds', 'reeds', 'moss', 'log', 'reeds'], glade: ['reeds', 'moss', 'reeds'], pond: 'pool', ponds: 3, scatter: 10 },
    frostpeak: { dens: 0.92, rock: 0.1, floor: 0.45, deco: ['drift', 'drift', 'stone', 'ice'], glade: ['drift', 'ice'], pond: 'ice' },
    coast: { dens: 0.5, rock: 0.06, floor: 0.7, deco: ['reeds', 'bush', 'tuft', 'stone', 'flowers'], glade: ['flowers', 'reeds'], pond: 'pool', sea: 1 },
    steppe: { dens: 0.05, rock: 0.04, floor: 0.2, deco: ['tuft', 'tuft', 'stone', 'bone', 'flowers'], glade: ['bone', 'flowers'], scatter: 34 },
    barrow: { dens: 0.18, rock: 0.1, floor: 0.8, deco: ['headstone', 'slab', 'bone', 'candle', 'fence'], glade: ['headstone', 'skull', 'candle'], scatter: 10 },
    ruins: { dens: 0.14, rock: 0.2, floor: 0.6, deco: ['slab', 'stone', 'moss', 'fence', 'cobble'], glade: ['slab', 'cobble', 'moss'], scatter: 14 },
    ashen: { dens: 0.18, rock: 0.24, floor: 0.9, deco: ['ashpile', 'ashpile', 'crack', 'bone', 'stone'], glade: ['crack', 'ashpile'], pond: 'lavapool', ponds: 1, scatter: 14 },
    blight: { dens: 0.2, rock: 0.15, floor: 1, deco: ['eyestalk', 'vein', 'crystal', 'vein'], glade: ['vein', 'eyestalk'], pond: 'voidpool', ponds: 2, scatter: 12 },
    garden: { dens: 0.22, rock: 0.05, floor: 0.45, deco: ['flowers', 'flowers', 'crystal', 'bush'], glade: ['flowers', 'glowshroom', 'flowers'], pond: 'pool', scatter: 14 },
    dunes: { dens: 0.03, rock: 0.1, floor: 0.12, deco: ['stone', 'bone', 'tuft'], glade: ['bone', 'skull'], ridges: 1, scatter: 12 },
    peaks: { dens: 0.08, rock: 0.5, rockR: 1.5, floor: 0.5, deco: ['stone', 'stone', 'slab'], glade: ['stone'], scatter: 10 },
  };
  function styleOf(b) { return WILD[b && b.id] || WILD[b && b.kin] || WILD.greenwood; }
  function wideOn(b) { return !!G.EDGES && !!b; }
  function wild(wy, s) {        // how far from the road's middle the wild begins on side s
    let d = 445 + (vn(wy * 0.0024 + s * 31.7) - 0.5) * 340 + (vn(wy * 0.0085 + s * 77.3) - 0.5) * 120 + (vn(wy * 0.036 + s * 13.1) - 0.5) * 26;
    if (d < 425) d = 425 - (425 - d) * 0.35;
    return Math.max(372, Math.min(670, d));
  }
  // glades: open ground inside the wild, a few to a chunk (none in the sea)
  function gladesOf(ci, runSeed, st) {
    const out = [], seed = (runSeed ^ Math.imul(ci, 0x3C6EF372)) >>> 0, mid = CFG.W / 2;
    for (let s = -1; s <= 1; s += 2) for (let i = 0; i < 2; i++) {
      const q = seed + s * 53 + i * 19; if (U.hash(q) > 0.42 || (st.sea && s > 0)) continue;
      const wy = ci * 400 + U.hash(q + 1) * 400, w = wild(wy, s), d = w + 70 + U.hash(q + 2) * 150;
      if (d < mid + EX - 40) out.push({ x: mid + s * d, wy, r: 56 + U.hash(q + 3) * 60, s });
    }
    return out;
  }
  function inGlade(x, wy, ci, runSeed, st) {
    for (let dc = -1; dc <= 1; dc++) for (const g of gladesOf(ci + dc, runSeed, st)) { const dx = (x - g.x) / g.r, dy = (wy - g.wy) / (g.r * 0.8); if (dx * dx + dy * dy < 1) return true; }
    return false;
  }
  function wildTrees(ci, runSeed, st) {
    const out = [], seed = (runSeed ^ Math.imul(ci, 0x6A09E667)) >>> 0, mid = CFG.W / 2;
    let n = 0; const k = function () { return U.hash(seed + (n++) * 41 + 5); };
    for (let s = -1; s <= 1; s += 2) for (let gy = 0; gy < 400; gy += 44) {
      if (st.sea && s > 0) break;
      const wy0 = ci * 400 + gy;
      for (let gd = 0; gd < 10; gd++) {
        const wy = wy0 + k() * 40, w = wild(wy, s), d = w + 6 + gd * 48 + (k() - 0.5) * 26;
        if (d > mid + EX + 30) break;
        if (gd === 0 && k() < 0.28) continue;                                        // a ragged front
        if (gd > 1 && vn(wy * 0.021 + gd * 3.1 + s * 9) > 0.86) continue;           // a small clearing
        if (gd > 0 && inGlade(mid + s * d, wy, ci, runSeed, st)) continue;          // a glade
        const isRock = st.rock > 0 && k() < st.rock;
        if (!isRock && st.dens < 1 && k() > st.dens) continue;
        const r = isRock ? (11 + k() * 14) * (st.rockR || 1) : 25 + k() * 19 + Math.min(12, gd * 2.5);
        out.push({ x: mid + s * d, wy, r, tree: !isRock, front: gd === 0, s });
      }
      if (k() < 0.16 && (st.dens >= 1 || k() < Math.max(st.dens, st.rock * 1.5))) {                  // a spur standing out from the wild
        const wy = wy0 + k() * 40, d = wild(wy, s) - 34 - k() * 30, isRock = st.rock > st.dens;
        if (d > 380) out.push({ x: mid + s * d, wy, r: isRock ? (12 + k() * 10) * (st.rockR || 1) : 22 + k() * 12, tree: !isRock, front: true, s });
      }
    }
    return out;
  }
  // the deep wild of one chunk, in two strips (one each side), at the resolution q
  function crowns(ci, runSeed, b, q, cut) {      // (cut: for beside a stop, everything that would reach its yard left out)
    const st = styleOf(b), T = wildTrees(ci, runSeed, st), PADY = 64, mid = CFG.W / 2, inner = 330, outer = mid + EX + 24, w = outer - inner, h = 400 + 2 * PADY, L = LOOK[b.id] || LOOK.greenwood;
    const res = { pad: PADY, w, h, q, strips: [], front: [] };
    for (let s = -1; s <= 1; s += 2) {
      const x0 = s < 0 ? mid - outer : mid + inner, cv = mkc(w * q, h * q), g = cv.getContext('2d');
      g.scale(q, q); g.translate(-x0, PADY - ci * 400);
      const mine = T.filter(function (o) { return o.s === s; }).sort(function (a, c2) { return a.wy - c2.wy; });
      for (const o of mine) {
        if (o.front && !cut) { res.front.push(o); continue; }
        if (cut && (s < 0 ? o.x + o.r * 0.7 > -16 : o.x - o.r * 0.7 < CFG.W + 16)) continue;
        const seed = (o.x * 0.37 + o.wy * 0.011) % 6.283;
        if (o.tree) tree(g, L.tree, b, o.x, o.wy, o.r * 1.12, 0, seed); else boulder(g, o, b, o.x, o.wy, 0, seed);
      }
      g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-atop';      // the deeper, the darker
      const gr = g.createLinearGradient(s < 0 ? w * q : 0, 0, s < 0 ? 0 : w * q, 0);
      gr.addColorStop(0, 'rgba(8,14,10,0)'); gr.addColorStop(0.35, 'rgba(8,14,10,0.08)'); gr.addColorStop(1, 'rgba(8,14,10,0.42)');
      g.fillStyle = gr; g.fillRect(0, 0, w * q, h * q); g.globalCompositeOperation = 'source-over';
      res.strips.push({ cv, x0 });
    }
    return res;
  }
  // the sea beside the coast road: a beach, the surf, the water deepening outwards
  function sea(c, y0, H) {
    const mid = CFG.W / 2, far = CFG.W + EX + 10, line = function (off, wob) { c.beginPath(); for (let y = -8; y <= H + 8; y += 8) { const x = mid + wild(y0 + y, 1) + off + (wob ? Math.sin((y0 + y) * 0.05) * wob : 0); if (y < 0) c.moveTo(x, y); else c.lineTo(x, y); } c.lineTo(far, H + 8); c.lineTo(far, -8); c.closePath(); };
    line(-40, 0); c.fillStyle = 'rgba(214,196,150,0.5)'; c.fill();
    line(-22, 3); c.fillStyle = '#d8c69a'; c.fill();
    line(18, 5); c.fillStyle = '#c2b088'; c.fill();
    line(30, 6); const gr = c.createLinearGradient(mid + 380, 0, far, 0); gr.addColorStop(0, '#5a9aa4'); gr.addColorStop(0.35, '#3a7488'); gr.addColorStop(1, '#1e4a62'); c.fillStyle = gr; c.fill();
    c.strokeStyle = 'rgba(255,255,255,0.55)'; c.lineWidth = 2.2; c.beginPath(); for (let y = -8; y <= H + 8; y += 8) { const x = mid + wild(y0 + y, 1) + 31 + Math.sin((y0 + y) * 0.05) * 6; if (y < 0) c.moveTo(x, y); else c.lineTo(x, y); } c.stroke();
    c.strokeStyle = 'rgba(255,255,255,0.22)'; c.lineWidth = 1.4;
    for (let j = 0; j < 4; j++) { c.beginPath(); for (let y = -8; y <= H + 8; y += 8) { const x = mid + wild(y0 + y, 1) + 52 + j * 30 + Math.sin((y0 + y) * 0.04 + j * 1.7) * 9; if (y < 0) c.moveTo(x, y); else c.lineTo(x, y); } c.stroke(); }
  }
  // the floor of the wild on one tile: its shade and shadows, its glades and ponds, and what grows along its edge
  function wildFloor(c, b, ci, runSeed, k, P) {
    const H = 400, y0 = ci * 400, mid = CFG.W / 2, st = styleOf(b), paint = function (nm, x, y, kk) { const f = PAINT[nm]; if (f) f(c, x, y, kk || k, b, P); };
    for (let s = -1; s <= 1; s += 2) for (const ga of [[46, 0.12], [24, 0.18], [8, 0.3]]) {
      if (st.sea && s > 0) continue;
      c.beginPath();
      for (let y = -8; y <= H + 8; y += 8) { const x = mid + s * (wild(y0 + y, s) - ga[0]); if (y < 0) c.moveTo(x, y); else c.lineTo(x, y); }
      c.lineTo(mid + s * (mid + EX + 10), H + 8); c.lineTo(mid + s * (mid + EX + 10), -8); c.closePath();
      c.fillStyle = 'rgba(' + rgbOf(sh(b.ground, -0.55)) + ',' + (ga[1] * st.floor).toFixed(3) + ')'; c.fill();
    }
    if (st.sea) sea(c, y0, H);
    if (st.ridges) for (let i = 0; i < 16; i++) {                                    // ridges of sand, the wind's way
      const s = i % 2 ? -1 : 1, y = k() * H, d = wild(y0 + y, s) + 10 + k() * 260, x = mid + s * d;
      softBlob(c, x, y, 70 + k() * 60, 10 + k() * 8, sh(b.ground, 0.16), 0.5, 0.25 * s); softBlob(c, x + 6, y + 9, 70 + k() * 50, 7, sh(b.ground, -0.2), 0.35, 0.25 * s);
    }
    for (let dc = -1; dc <= 1; dc++) for (const gl of gladesOf(ci + dc, runSeed, st)) {      // a glade's open ground and what is in it
      const y = gl.wy - y0; if (y < -gl.r - 40 || y > H + gl.r + 40) continue;
      softBlob(c, gl.x, y, gl.r * 1.05, gl.r * 0.85, b.ground, 0.75); softBlob(c, gl.x, y, gl.r * 0.8, gl.r * 0.62, b.ground2, 0.6);
      const kk = (function () { let m = 0; const sd2 = (gl.x * 13 + gl.wy * 7) | 0; return function () { return U.hash(sd2 + (m++) * 29); }; })();
      for (let j = 0; j < 14; j++) { const a = kk() * TAU, rr = Math.sqrt(kk()) * gl.r * 0.8; tuft2(c, gl.x + Math.cos(a) * rr, y + Math.sin(a) * rr * 0.8, kk, b, kk() < 0.3); }
      if (!st.glade) {
        for (let j = 0; j < 3; j++) { const a = kk() * TAU, rr = Math.sqrt(kk()) * gl.r * 0.6; PAINT.flowers(c, gl.x + Math.cos(a) * rr, y + Math.sin(a) * rr * 0.8, kk, b); }
        if (kk() < 0.35) PAINT.pool(c, gl.x, y, kk, b, P); else if (kk() < 0.5) PAINT.stump(c, gl.x + 10, y, kk, b);
      } else {
        for (let j = 0; j < 4; j++) { const a = kk() * TAU, rr = Math.sqrt(kk()) * gl.r * 0.6; paint(st.glade[(kk() * st.glade.length) | 0], gl.x + Math.cos(a) * rr, y + Math.sin(a) * rr * 0.8, kk); }
        if (st.pond && kk() < 0.4) paint(st.pond, gl.x, y, kk);
      }
    }
    for (let dc = -1; dc <= 1; dc++) for (const o of wildTrees(ci + dc, runSeed, st)) {      // (a shadow may fall on the next tile)
      const y = o.wy - y0, r = o.r * (o.tree ? 1.12 : 1); if (y < -90 || y > H + 90) continue;
      softSh(c, o.x + r * 0.34, y + r * 0.42, r * 1.08, r * 0.94, o.front ? 0.4 : 0.28);
    }
    for (let i = 0; i < 18; i++) {                                                    // what grows where the wild meets the open
      const s = i % 2 ? -1 : 1, y = 6 + k() * (H - 12), d = wild(y0 + y, s) - 4 - k() * 26, x = mid + s * d, f = k();
      if (d < 360 || (st.sea && s > 0)) continue;
      if (st.deco) { paint(st.deco[(f * st.deco.length) | 0], x, y); continue; }
      if (f < 0.55) PAINT.bush(c, x, y, k, b); else if (f < 0.85) { for (let j = 0; j < 5; j++) tuft2(c, x + (k() - 0.5) * 22, y + (k() - 0.5) * 22, k, b, true); } else PAINT.stump(c, x, y, k, b);
    }
    for (let i = 0; i < (st.scatter || 0); i++) {                                     // and here and there through it
      const s = i % 2 ? -1 : 1, y = 6 + k() * (H - 12), d = wild(y0 + y, s) + 10 + k() * 300;
      if (st.sea && s > 0) continue;
      paint(st.deco[(k() * st.deco.length) | 0], mid + s * d, y);
    }
    if (k() < 0.4) {                                                                 // an outcrop of rock at the wild's edge
      const s = k() < 0.5 || st.sea ? -1 : 1, y = 60 + k() * (H - 120), d = wild(y0 + y, s) - 10, n = 2 + ((k() * 3) | 0);
      for (let j = 0; j < n; j++) { const r = 8 + k() * 12, x = mid + s * (d + (k() - 0.3) * 40), yy = y + (k() - 0.5) * 50; shadow(c, x, yy, r, r * 0.8); rock(c, x, yy, r, b.rock, (seed0(ci) + j * 31) | 0, (b.kin || b.id) === 'frostpeak' ? '#f0f6fa' : null); }
    }
    for (let i = 0; i < (st.ponds || 1); i++) for (let s = -1; s <= 1; s += 2) {     // a pond in the deep
      if (st.sea && s > 0) continue;
      const y = 60 + k() * 280, w = wild(y0 + y, s), f = k();
      if ((w > 560 || st.ponds) && f < 0.5) paint(st.pond || 'pool', mid + s * (w - 70 + (st.ponds ? 140 + k() * 120 : -k() * 30)), y);
    }
  }
  function seed0(ci) { return Math.abs(ci * 7919) % 100000; }

  // ---------------- one 400px chunk of ground ----------------
  function tile(c, b, ci, runSeed) {
    const W = CFG.W, H = 400, y0 = ci * H, mid = W / 2, L = LOOK[b.id] || LOOK.greenwood, P = [], id = b.kin || b.id;
    const seed = (runSeed ^ Math.imul(ci, 0x51ED270B)) >>> 0, wide = wideOn(b), X0 = wide ? -EX : 0, WW = W - 2 * X0;
    let n = 0; const k = function () { return U.hash(seed + (n++) * 37 + 11); };
    const snow = L.road === 'snow', paved = L.road === 'flag' || L.road === 'basalt' || L.road === 'warp';
    // ---- the ground: its colour, broad soft patches of its other colours, then the weave
    c.fillStyle = b.ground; c.fillRect(X0, 0, WW, H);
    for (let dc = -1; dc <= 1; dc++) {                    // neighbours are painted too, so a patch can cross from one tile to the next
      const sd = (runSeed ^ Math.imul(ci + dc, 0x51ED270B)) >>> 0, oy = dc * H;
      for (let i = 0; i < (wide ? 46 : 26); i++) {
        const q = sd + i * 155;
        softBlob(c, X0 + U.hash(q + 7) * WW, U.hash(q + 38) * H + oy, 50 + U.hash(q + 69) * 110, 30 + U.hash(q + 131) * 60, i % 3 === 0 ? b.deco[2] : i % 2 ? b.ground2 : b.deco[0], 0.4 + U.hash(q + 100) * 0.36, U.hash(q + 69) * 3);
      }
    }
    const wv = weave(b), wo = ((y0 % 256) + 256) % 256;
    c.save(); c.translate(0, -wo); c.fillStyle = c.createPattern(wv, 'repeat'); c.fillRect(X0, wo, WW, H); c.restore();
    const off = function (m) { const s = k() < 0.5 ? -1 : 1, y = m + k() * (H - 2 * m), half = edge(y0 + y, s) * s - mid * s, far = wide ? wild(y0 + y, s) - 12 : mid; return [mid + s * (half + m * 0.5 + 8 + k() * (far - half - m - 12)), y]; };
    const groundPass = function (list, big) { for (const it of list) { const fn = PAINT[it[0]]; if ((it[1] <= 12) !== big) continue; for (let i = 0; i < (wide ? Math.round(it[1] * 1.8) : it[1]); i++) { const p = off(big ? 26 : 5); fn(c, p[0], p[1], k, b, P); } } };
    groundPass(L.ground, false);

    // ---- the road
    const roadPath = function (grow) { c.beginPath(); for (let y = -4; y <= H + 4; y += 8) { const x = edge2(y0 + y, -1) - grow; if (y > -4) c.lineTo(x, y); else c.moveTo(x, y); } for (let y = H + 4; y >= -4; y -= 8) c.lineTo(edge2(y0 + y, 1) + grow, y); c.closePath(); };
    const xl = mid - ROAD - 20, xr = mid + ROAD + 20;
    roadPath(11); c.fillStyle = 'rgba(' + rgbOf(sh(b.ground, -0.55)) + ',0.22)'; c.fill();          // the turf falls away to it
    roadPath(6); c.fillStyle = 'rgba(' + rgbOf(sh(b.road, -0.5)) + ',0.4)'; c.fill();
    roadPath(2.5); c.fillStyle = sh(b.road, -0.36); c.fill();
    if (paved) { roadPath(0); c.fillStyle = sh(b.road, -0.3); c.fill(); paving(c, b, L.road, y0, H, k, P); }
    else {
      const g = c.createLinearGradient(xl, 0, xr, 0), e0 = sh(b.road, snow ? -0.1 : -0.17), e1 = sh(b.road, -0.03), m0 = sh(b.road, snow ? 0.04 : 0.1);
      g.addColorStop(0, e0); g.addColorStop(0.1, e1); g.addColorStop(0.3, m0); g.addColorStop(0.7, m0); g.addColorStop(0.9, e1); g.addColorStop(1, e0);
      roadPath(0); c.fillStyle = g; c.fill();
      c.save(); roadPath(0); c.clip();
      for (let dc = -1; dc <= 1; dc++) {                  // damp and dusty patches, long the way the road runs
        const sd = (runSeed ^ Math.imul(ci + dc, 0x2F6B5A31)) >>> 0, oy = dc * H;
        for (let i = 0; i < 16; i++) { const q = sd + i * 211, dark = i % 2 === 0; softBlob(c, mid + (U.hash(q + 3) * 2 - 1) * ROAD, U.hash(q + 17) * H + oy, 30 + U.hash(q + 29) * 60, 60 + U.hash(q + 41) * 120, dark ? sh(b.road, snow ? -0.16 : -0.26) : sh(b.road, 0.2), dark ? 0.15 : 0.24); }
      }
      // cart ruts: a dark groove and the lit lip beside it
      const rutX = function (s, y) { return mid + s + Math.sin((y0 + y) * 0.013 + s) * 7 + (vn((y0 + y) * 0.05 + s) - 0.5) * 5; };
      const rut = function (s, dx, col, w) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); for (let y = -8; y <= H + 8; y += 8) { const x = rutX(s, y) + dx; if (y > -8) c.lineTo(x, y); else c.moveTo(x, y); } c.stroke(); };
      c.lineCap = 'round'; c.lineJoin = 'round';
      for (const s of [-118, -62, 62, 118]) {
        rut(s, 0, snow ? 'rgba(70,96,130,0.12)' : 'rgba(36,22,10,0.07)', 11);
        rut(s, 0, snow ? 'rgba(60,88,124,0.18)' : 'rgba(30,18,8,0.15)', 4.4);
        rut(s, 2.6, snow ? 'rgba(255,255,255,0.5)' : 'rgba(255,238,205,0.16)', 1.5);
        rut(s, -2.4, snow ? 'rgba(60,88,124,0.1)' : 'rgba(20,12,6,0.1)', 1.1);
      }
      c.lineCap = 'butt'; c.lineJoin = 'miter';
      c.restore();
      if (!snow && id !== 'dunes' && id !== 'ashen') for (let i = 0; i < 10; i++) {      // grass keeps a hold where no wheel runs
        const s = [-90, 0, 90, -176, 176][(k() * 5) | 0], px = mid + s + (k() - 0.5) * 30, py = k() * H;
        softBlob(c, px, py, 12 + k() * 16, 16 + k() * 30, b.ground, 0.4);
        for (let j = 0; j < 4; j++) tuft2(c, px + (k() - 0.5) * 20, py + (k() - 0.5) * 34, k, b, false);
      }
    }
    for (const it of L.onRoad) { const fn = PAINT[it[0]]; for (let i = 0; i < it[1]; i++) fn(c, mid + (k() * 2 - 1) * (ROAD - 34), 18 + k() * (H - 36), k, b, P); }
    // the verge: turf creeps onto the road, and what grows there stands along its edge
    for (let i = 0; i < 46; i++) { const s = i % 2 ? -1 : 1, y = k() * H, x = edge2(y0 + y, s); softBlob(c, x + s * (2 - k() * 12), y, 9 + k() * 15, 6 + k() * 10, i % 3 ? b.ground : b.deco[0], 0.6, k() * 3); }
    for (let i = 0; i < (L.verge === 'tuft' || L.verge === 'reeds' ? 70 : 20); i++) { const s = i % 2 ? -1 : 1, y = 6 + k() * (H - 12); PAINT[L.verge](c, edge2(y0 + y, s) + s * (k() * 18 - 7), y, k, b, P); }
    groundPass(L.ground, true);
    if (wide) wildFloor(c, b, ci, runSeed, k, P);
    // ---- grain over all of it: broad first, then fine
    const gr = grain();
    c.save(); c.globalCompositeOperation = 'soft-light';
    c.globalAlpha = 0.4; for (let gy = -(((y0 % 768) + 768) % 768); gy < H; gy += 768) for (let gx = X0; gx < X0 + WW; gx += 768) c.drawImage(gr, gx, gy, 768, 768);
    c.globalAlpha = 0.26; for (let gy = -(((y0 % 256) + 256) % 256); gy < H; gy += 256) for (let gx = X0; gx < X0 + WW; gx += 256) c.drawImage(gr, gx, gy, 256, 256);
    c.restore();
    return P;
  }

  // ---------------- what glows, bubbles and burns on the ground ----------------
  function props(ctx, P, oy, t) {
    for (let i = 0; i < P.length; i++) {
      const p = P[i], y = p.y + oy;
      if (p.k === 'glow') { ctx.globalAlpha = p.a * (0.55 + 0.45 * Math.sin(t * p.rate + p.ph)); ctx.fillStyle = p.col; ctx.beginPath(); ctx.arc(p.x, y, p.r, 0, TAU); ctx.fill(); ctx.globalAlpha = 1; }
      else if (p.k === 'bubble') {
        const ph = (t * 0.45 + p.ph) % 1, bx = p.x + Math.sin(p.ph * 40 + Math.floor(t * 0.45 + p.ph) * 2.3) * p.rx, by = y + Math.cos(p.ph * 30 + Math.floor(t * 0.45 + p.ph) * 1.7) * p.ry;
        ctx.strokeStyle = 'rgba(200,230,220,' + (0.5 * (1 - ph)).toFixed(2) + ')'; ctx.lineWidth = 1; ctx.beginPath(); ctx.ellipse(bx, by, 1 + ph * 8, 0.6 + ph * 5, 0, 0, TAU); ctx.stroke();
      } else if (p.k === 'lava') {
        const ph = (t * 0.6 + p.ph) % 1, bx = p.x + Math.sin(p.ph * 40 + Math.floor(t * 0.6 + p.ph) * 2.3) * p.rx, by = y + Math.cos(p.ph * 30 + Math.floor(t * 0.6 + p.ph) * 1.7) * p.ry;
        ctx.fillStyle = 'rgba(255,220,120,' + (0.8 * (1 - ph)).toFixed(2) + ')'; ctx.beginPath(); ctx.arc(bx, by, 1 + ph * 3.4, 0, TAU); ctx.fill();
      } else if (p.k === 'flame') {
        const f = Math.sin(t * 11 + p.ph) * 0.5;
        ctx.globalAlpha = 0.2; ctx.fillStyle = '#ffb040'; ctx.beginPath(); ctx.arc(p.x, y, 7 + f, 0, TAU); ctx.fill(); ctx.globalAlpha = 1;
        ctx.fillStyle = '#ffa62a'; ctx.beginPath(); ctx.ellipse(p.x + f * 0.4, y - 1, 1.5, 2.6 + f * 0.6, 0, 0, TAU); ctx.fill();
        ctx.fillStyle = '#fff0a0'; ctx.beginPath(); ctx.arc(p.x, y, 0.8, 0, TAU); ctx.fill();
      } else if (p.k === 'swirl') {
        ctx.lineWidth = 1.4;
        for (let j = 0; j < 3; j++) { const a = t * (0.8 + j * 0.3) + p.ph + j * 2.1, rr = p.r * (0.9 - j * 0.25); ctx.strokeStyle = 'rgba(' + (150 + j * 30) + ',90,255,' + (0.5 - j * 0.1) + ')'; ctx.beginPath(); ctx.ellipse(p.x, y, rr, rr * 0.7, 0, a, a + 2.2); ctx.stroke(); }
      }
    }
  }

  // ---------------- trees and boulders (these block the way; drawn among the soldiers) ----------------
  // A tree is a few rigid parts (a clump of leaves, a crown, a ring of branches) that only slide a little as it sways, and
  // some of them glow or pulse. Each part has one painter here, and it is used two ways: straight onto whatever asks for
  // the tree, or once into a picture that the field then sets down every frame (the kept pictures, further down).
  const LEAFINK = 'rgba(10,18,10,0.55)';
  let TIPX = 0, TIPY = 0;                               // where the last bough ended (a charred tree's ember glows there)
  function spot(c, x, y, rad, col) { c.fillStyle = col; c.beginPath(); c.arc(x, y, rad, 0, TAU); c.fill(); }
  function web(c, x, y, r, seed) {
    c.strokeStyle = 'rgba(225,230,235,0.38)'; c.lineWidth = 0.8; c.beginPath();
    for (let i = 0; i < 3; i++) { const a = seed + i * 2.2; c.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r); c.quadraticCurveTo(x, y + r * 0.2, x + Math.cos(a + 2.4) * r, y + Math.sin(a + 2.4) * r); }
    c.stroke();
  }
  function bough(c, x, y, r, seed, i, hi) {                 // one branch of a bare tree and its two twigs
    const a = i * TAU / 6 + seed + Math.sin(seed * 7 + i) * 0.3, L = r * (0.75 + U.hash((seed * 100 | 0) + i) * 0.35), ex = x + Math.cos(a) * L, ey = y + Math.sin(a) * L, mx = x + Math.cos(a) * L * 0.55, my = y + Math.sin(a) * L * 0.55;
    c.lineWidth = r * 0.16; c.beginPath(); c.moveTo(x, y); c.lineTo(mx, my); c.stroke();
    c.lineWidth = r * 0.09; c.beginPath(); c.moveTo(mx, my); c.lineTo(ex, ey); c.moveTo(mx, my); c.lineTo(mx + Math.cos(a + 0.8) * L * 0.36, my + Math.sin(a + 0.8) * L * 0.36); c.moveTo(mx, my); c.lineTo(mx + Math.cos(a - 0.7) * L * 0.3, my + Math.sin(a - 0.7) * L * 0.3); c.stroke();
    if (hi) {                                           // the side of it the sun is on
      const ox = -0.62 * r * 0.035, oy = -0.78 * r * 0.035, bark = c.strokeStyle;
      c.strokeStyle = hi; c.lineWidth = r * 0.06; c.beginPath(); c.moveTo(x + ox + Math.cos(a) * r * 0.3, y + oy + Math.sin(a) * r * 0.3); c.lineTo(mx + ox, my + oy); c.stroke();
      c.lineWidth = r * 0.035; c.beginPath(); c.moveTo(mx + ox * 0.7, my + oy * 0.7); c.lineTo(ex + ox * 0.7, ey + oy * 0.7); c.stroke();
      c.strokeStyle = bark;
    }
    TIPX = ex; TIPY = ey;
  }
  function trunk(c, x, y, r, bark, heart) {
    const g = c.createLinearGradient(x - r * 0.3, y - r * 0.3, x + r * 0.3, y + r * 0.3); g.addColorStop(0, sh(bark, 0.3)); g.addColorStop(0.5, bark); g.addColorStop(1, sh(bark, -0.4));
    c.lineCap = 'butt'; c.fillStyle = g; c.strokeStyle = sh(bark, -0.6); c.lineWidth = 1; c.beginPath(); c.arc(x, y, r * 0.3, 0, TAU); c.fill(); c.stroke();
    c.fillStyle = heart; c.beginPath(); c.arc(x - r * 0.06, y - r * 0.06, r * 0.17, 0, TAU); c.fill();
    c.strokeStyle = sh(heart, -0.35); c.lineWidth = 0.6; c.beginPath(); c.arc(x - r * 0.06, y - r * 0.06, r * 0.1, 0, TAU); c.stroke();      // the rings of a broken trunk
    c.beginPath(); c.moveTo(x - r * 0.06, y - r * 0.06); c.lineTo(x + r * 0.07, y + r * 0.05); c.stroke();                                      // and a split in it
  }
  function shards(c, x, y, r, seed) {
    for (let i = 0; i < 6; i++) {
      const a = i * TAU / 6 + seed, L = r * (0.7 + U.hash((seed * 100 | 0) + i) * 0.45), w = r * 0.2, tx = x + Math.cos(a) * L, ty = y + Math.sin(a) * L, nx = -Math.sin(a) * w, ny = Math.cos(a) * w;
      const lit = nx * -0.62 + ny * -0.78 > 0 ? 1 : -1;                                                         // which of its two faces the sun is on
      c.fillStyle = '#5a2e98'; c.strokeStyle = '#241040'; c.lineWidth = 1; c.beginPath(); c.moveTo(x - nx, y - ny); c.lineTo(tx, ty); c.lineTo(x + nx, y + ny); c.closePath(); c.fill(); c.stroke();
      c.fillStyle = '#b88af0'; c.beginPath(); c.moveTo(x + nx * lit, y + ny * lit); c.lineTo(tx, ty); c.lineTo(x, y); c.closePath(); c.fill();
      c.fillStyle = '#e6d4ff'; c.globalAlpha = 0.55; c.beginPath(); c.moveTo(x + nx * lit * 0.55, y + ny * lit * 0.55); c.lineTo(x + (tx - x) * 0.82, y + (ty - y) * 0.82); c.lineTo(x + nx * lit * 0.2, y + ny * lit * 0.2); c.closePath(); c.fill(); c.globalAlpha = 1;
    }
    for (let i = 0; i < 6; i++) {                       // lesser shards between them
      const a = (i + 0.5) * TAU / 6 + seed, L = r * (0.34 + U.hash((seed * 100 | 0) + i + 9) * 0.2), w = r * 0.12, tx = x + Math.cos(a) * L, ty = y + Math.sin(a) * L, nx = -Math.sin(a) * w, ny = Math.cos(a) * w;
      c.fillStyle = nx * -0.62 + ny * -0.78 > 0 ? '#9a6ae0' : '#6a3aa8'; c.beginPath(); c.moveTo(x - nx, y - ny); c.lineTo(tx, ty); c.lineTo(x + nx, y + ny); c.closePath(); c.fill(); c.stroke();
    }
    c.fillStyle = '#c8a6f8'; c.beginPath(); c.arc(x, y, r * 0.2, 0, TAU); c.fill(); c.fillStyle = '#f0e4ff'; c.beginPath(); c.arc(x - r * 0.05, y - r * 0.06, r * 0.11, 0, TAU); c.fill();
  }
  function canopy(g, kind, T, r, sd) {
    const hk = function (i) { return U.hash(sd * 131 + i * 17 + 3); };
    const lobe = function (x, y, rr, col) { g.fillStyle = col; g.beginPath(); g.arc(x, y, rr, 0, TAU); g.fill(); };
    if (kind === 'pine') {
      const star = function (rad, rot, col, pts, inner) { g.beginPath(); for (let i = 0; i < pts * 2; i++) { const a = i * TAU / (pts * 2) + rot, rr = i % 2 ? rad * inner : rad; if (i) g.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); else g.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); } g.closePath(); g.fillStyle = col; g.fill(); };
      star(r * 1.02, sd, sh(T, -0.62), 11, 0.66); star(r, sd, sh(T, -0.3), 11, 0.66);
      g.lineCap = 'round';
      for (let i = 0; i < 90; i++) { const a = hk(i) * TAU, r0 = r * (0.2 + hk(i + 200) * 0.3), r1 = r * (0.62 + hk(i + 400) * 0.34); g.strokeStyle = sh(T, -0.44 + hk(i + 600) * 0.4); g.lineWidth = r * 0.035; g.globalAlpha = 0.75; g.beginPath(); g.moveTo(Math.cos(a) * r0, Math.sin(a) * r0); g.lineTo(Math.cos(a + 0.06) * r1, Math.sin(a + 0.06) * r1); g.stroke(); }
      g.globalAlpha = 1;
      star(r * 0.72, sd + 0.3, sh(T, -0.08), 9, 0.62); star(r * 0.46, sd + 0.6, sh(T, 0.12), 7, 0.6);
      for (let i = 0; i < 40; i++) { const a = hk(i + 50) * TAU, r0 = r * 0.06, r1 = r * (0.3 + hk(i + 70) * 0.36); g.strokeStyle = sh(T, 0.04 + hk(i + 90) * 0.26); g.lineWidth = r * 0.03; g.globalAlpha = 0.7; g.beginPath(); g.moveTo(Math.cos(a) * r0, Math.sin(a) * r0); g.lineTo(Math.cos(a) * r1, Math.sin(a) * r1); g.stroke(); }
      g.globalAlpha = 1; g.lineCap = 'butt';
      return;
    }
    // a broadleaf crown: dark boughs low and at the rim, lighter ones toward the sun, then leaves
    for (let i = 0; i < 9; i++) { const a = i * TAU / 9 + sd, rr = r * (0.5 + hk(i) * 0.08); lobe(Math.cos(a) * r * 0.52, Math.sin(a) * r * 0.52, rr + 1.2, sh(T, -0.7)); }
    for (let i = 0; i < 9; i++) { const a = i * TAU / 9 + sd, rr = r * (0.5 + hk(i) * 0.08); lobe(Math.cos(a) * r * 0.52, Math.sin(a) * r * 0.52, rr, sh(T, i % 2 ? -0.4 : -0.3)); }
    lobe(0, 0, r * 0.7, sh(T, -0.26));
    for (let i = 0; i < 8; i++) { const a = i * TAU / 8 + sd * 2 + 0.4; lobe(-r * 0.08 + Math.cos(a) * r * 0.4, -r * 0.1 + Math.sin(a) * r * 0.4, r * (0.3 + hk(i + 20) * 0.08), sh(T, -0.14 + (i % 2) * 0.08)); }
    for (let i = 0; i < 6; i++) { const a = i * TAU / 6 + sd * 3; lobe(-r * 0.18 + Math.cos(a) * r * 0.24, -r * 0.22 + Math.sin(a) * r * 0.24, r * (0.22 + hk(i + 40) * 0.06), sh(T, 0.08 + (i % 2) * 0.08)); }
    for (let i = 0; i < 3; i++) { const a = i * TAU / 3 + sd * 5; lobe(-r * 0.3 + Math.cos(a) * r * 0.12, -r * 0.34 + Math.sin(a) * r * 0.12, r * 0.14, sh(T, 0.3)); }
    for (let i = 0; i < 150; i++) {                         // leaves: light ones toward the sun, dark ones away from it
      const a = hk(i + 100) * TAU, d = Math.sqrt(hk(i + 300)) * r * 0.98, x = Math.cos(a) * d, y = Math.sin(a) * d, lit = (-x * 0.62 - y * 0.78) / r + (hk(i + 500) - 0.5) * 0.9;
      g.fillStyle = lit > 0 ? sh(T, 0.16 + hk(i + 700) * 0.3) : sh(T, -0.5 + hk(i + 700) * 0.2); g.globalAlpha = 0.5;
      g.beginPath(); g.ellipse(x, y, r * 0.06, r * 0.034, hk(i + 900) * 3, 0, TAU); g.fill();
    }
    g.globalAlpha = 1;
  }
  // A leafy tree or a pine is one picture: its crown, the light on it from the upper left, and what lies still on it (a
  // web, snow). Trees of a kind, a size and one of four shapes share a picture, so a land needs only a few; it sways whole.
  const TREES = new Map(), TLAST = {}, CROWN = { oak: 1, dark: 1, pine: 1 };
  function treeSprite(kind, b, r, sd) {
    const rb = Math.max(8, Math.round(r / 4) * 4), v = Math.floor(Math.abs(sd) * 0.955) % 4, S = PK.px || 2, lk = kind + b.id + ':' + v, key = lk + ':' + rb + ':' + S;
    let sp = TREES.get(key);
    if (!sp) {
      const last = TLAST[lk];
      if (PK.open && PK.left <= 0 && last && last.cv.width) { PK.miss++; return last; }      // enough made for one frame: the same crown at another size stands in until the next
      if (PK.open) PK.left--;
      const half = rb * 1.16, cv = mkc(half * 2 * S, half * 2 * S), g = cv.getContext('2d');
      g.scale(S, S); g.translate(half, half);
      canopy(g, kind, b.tree, rb, v * 1.7 + 0.3);
      g.globalCompositeOperation = 'source-atop';                // light from the upper left, shade to the lower right, on the crown alone
      const lg = g.createLinearGradient(-rb * 0.62, -rb * 0.78, rb * 0.62, rb * 0.78);
      lg.addColorStop(0, 'rgba(255,244,200,0.2)'); lg.addColorStop(0.42, 'rgba(255,244,200,0)'); lg.addColorStop(0.58, 'rgba(8,12,30,0)'); lg.addColorStop(1, 'rgba(8,12,30,0.46)');
      g.fillStyle = lg; g.fillRect(-half, -half, half * 2, half * 2);
      g.globalCompositeOperation = 'source-over';
      if (kind === 'dark') web(g, 0, 0, rb, v * 1.7 + 0.3);
      if (kind === 'pine') {                                     // snow lies on the boughs
        for (let i = 0; i < 11; i++) { const a = i * TAU / 11 + v, rr = rb * (i % 2 ? 0.8 : 0.5), x = Math.cos(a) * rr - rb * 0.05, y = Math.sin(a) * rr - rb * 0.06; g.fillStyle = 'rgba(120,150,190,0.55)'; g.beginPath(); g.ellipse(x + rb * 0.03, y + rb * 0.04, rb * 0.16, rb * 0.1, a, 0, TAU); g.fill(); g.fillStyle = '#f6fbff'; g.beginPath(); g.ellipse(x, y, rb * 0.16, rb * 0.1, a, 0, TAU); g.fill(); }
        g.fillStyle = 'rgba(120,150,190,0.55)'; g.beginPath(); g.arc(-rb * 0.02, -rb * 0.02, rb * 0.2, 0, TAU); g.fill(); g.fillStyle = '#f6fbff'; g.beginPath(); g.arc(-rb * 0.05, -rb * 0.06, rb * 0.19, 0, TAU); g.fill();
      }
      sp = { cv: cv, half: half, rb: rb }; TREES.set(key, sp); PK.made++;
    }
    return (TLAST[lk] = sp);
  }
  // a willow strand's colour: one of six, by which of two greens it is and how far round from the sun it hangs (kept, since a willow is painted every frame)
  const WCOL = {};
  function WSH(T, odd, d) { const q = d > 0.35 ? 2 : d < -0.35 ? 0 : 1, key = T + odd + q; return WCOL[key] || (WCOL[key] = sh(T, (odd ? 0.14 : 0.02) + (q - 1) * 0.11)); }
  function tree(ctx, kind, b, x, y, r, t, seed) {
    const sway = Math.sin(t * 0.9 + seed) * r * 0.035, T = b.tree;
    if (CROWN[kind]) {
      const sp = treeSprite(kind, b, r, seed), h = sp.half * r / sp.rb;
      ctx.save(); ctx.translate(x + sway, y); ctx.rotate(Math.sin(t * 0.7 + seed * 1.3) * 0.02); ctx.drawImage(sp.cv, -h, -h, h * 2, h * 2); ctx.restore();
      if (kind === 'dark') { for (let i = 0; i < 2; i++) { const a = seed * 3 + i * 2.8; ctx.globalAlpha = 0.5 + 0.4 * Math.sin(t * 1.6 + seed + i); spot(ctx, x + Math.cos(a) * r * 0.5, y + Math.sin(a) * r * 0.5, 1.8, '#8af0c0'); } ctx.globalAlpha = 1; ctx.strokeStyle = 'rgba(225,230,235,0.38)'; ctx.lineWidth = 0.8; }
      else if (kind === 'pine') { ctx.fillStyle = '#f4f9fc'; ctx.strokeStyle = 'rgba(10,18,14,0.55)'; ctx.lineWidth = 1.2; }
      else { ctx.fillStyle = sh(T, 0.3); ctx.strokeStyle = LEAFINK; ctx.lineWidth = 1.3; }      // (the pen is left as the old painter left it)
    } else if (kind === 'willow') {                    // (its strands bend as they sway, so a willow is always painted)
      ctx.fillStyle = sh(T, -0.2); ctx.strokeStyle = 'rgba(10,18,10,0.5)'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(x, y, r * 0.94, 0, TAU); ctx.fill(); ctx.stroke();
      ctx.fillStyle = sh(T, -0.08); ctx.beginPath(); ctx.arc(x - r * 0.14, y - r * 0.17, r * 0.66, 0, TAU); ctx.fill();
      ctx.lineWidth = 2.6; ctx.lineCap = 'round';
      for (let i = 0; i < 16; i++) { const a = i * TAU / 16 + seed, sw = Math.sin(t * 1.1 + i + seed) * r * 0.05; ctx.strokeStyle = WSH(T, i % 2, Math.cos(a) * -0.62 + Math.sin(a) * -0.78); ctx.beginPath(); ctx.moveTo(x + Math.cos(a) * r * 0.2, y + Math.sin(a) * r * 0.2); ctx.quadraticCurveTo(x + Math.cos(a + 0.25) * r * 0.7 + sw, y + Math.sin(a + 0.25) * r * 0.7, x + Math.cos(a + 0.1) * r * 1.04 + sw, y + Math.sin(a + 0.1) * r * 1.04); ctx.stroke(); }
      ctx.lineCap = 'butt'; ctx.fillStyle = sh(T, 0.2); ctx.beginPath(); ctx.arc(x - r * 0.1, y - r * 0.12, r * 0.26, 0, TAU); ctx.fill();
      ctx.fillStyle = sh(T, 0.36); ctx.beginPath(); ctx.arc(x - r * 0.15, y - r * 0.18, r * 0.13, 0, TAU); ctx.fill();
    } else if (kind === 'dead' || kind === 'char') {
      const bark = kind === 'char' ? '#161210' : '#2c2824', lit = kind === 'char' ? '#3a2c26' : '#6a6056';
      ctx.lineCap = 'round'; ctx.strokeStyle = bark;
      for (let i = 0; i < 6; i++) {
        bough(ctx, x, y, r, seed, i, lit);
        if (kind === 'char') { ctx.globalAlpha = 0.5 + 0.5 * Math.sin(t * 3 + i * 1.7 + seed); spot(ctx, TIPX, TIPY, 1.6, '#ff7a20'); ctx.globalAlpha = 1; }
      }
      trunk(ctx, x, y, r, bark, kind === 'char' ? '#3a2a24' : '#5a524a');
    } else {                                           // crystal growth
      ctx.globalAlpha = 0.16 + 0.08 * Math.sin(t * 1.4 + seed); spot(ctx, x, y, r * 1.25, '#b070ff'); ctx.globalAlpha = 1;
      shards(ctx, x, y, r, seed);
    }
  }
  function stone(c, o, b, x, y) {                       // a boulder and whatever lies still on it
    const r = o.r, id = b.kin || b.id;
    rock(c, x, y, r, b.rock, ((o.x * 13 + (o.wy || 0)) | 0), id === 'frostpeak' ? '#f0f6fa' : null);
    if (id === 'greenwood' || id === 'gloomweald' || id === 'mire') { c.globalAlpha = 0.75; blob(c, x + r * 0.3, y + r * 0.3, r * 0.42, r * 0.26, id === 'greenwood' ? '#5a8a3c' : '#3a5a3c', 0.5); c.globalAlpha = 1; }
    else if (id === 'barrow') { c.strokeStyle = 'rgba(0,0,0,0.35)'; c.lineWidth = 1.2; c.beginPath(); c.arc(x - r * 0.12, y - r * 0.16, r * 0.26, 0.4, 5); c.moveTo(x - r * 0.12, y - r * 0.42); c.lineTo(x - r * 0.12, y + r * 0.1); c.stroke(); }
  }
  const SEAM = { ashen: ['#ff6a20', '#ffc23a'], blight: ['#a050f0', '#e0c0ff'] };      // the glowing seam in a boulder of the burnt and the blighted lands
  function seam(c, x, y, r) { c.beginPath(); c.moveTo(x - r * 0.5, y + r * 0.1); c.lineTo(x - r * 0.1, y - r * 0.1); c.lineTo(x + r * 0.1, y + r * 0.3); c.lineTo(x + r * 0.5, y + r * 0.1); }
  function boulder(c, o, b, x, y, t, seed) {
    stone(c, o, b, x, y);
    const gl = SEAM[b.kin || b.id]; if (!gl) return;
    c.lineCap = 'round'; seam(c, x, y, o.r);
    c.strokeStyle = gl[0]; c.lineWidth = 2.4; c.globalAlpha = 0.6 + 0.4 * Math.sin(t * 1.5 + seed); c.stroke(); c.strokeStyle = gl[1]; c.lineWidth = 0.9; c.stroke(); c.globalAlpha = 1; c.lineCap = 'butt';
  }
  function obstacle(ctx, o, b, y, t) {
    const x = o.x, r = o.r, L = LOOK[b.id] || LOOK.greenwood, seed = (o.x * 0.37 + (o.wy || 0) * 0.011) % 6.283;
    softSh(ctx, x + r * 0.34, y + r * 0.42, r * 1.08, r * 0.94, 0.4);
    if (ctx === PK.ctx) { const p = pic(o, b, L, seed); if (p && p.cv) { setDown(ctx, p, x, y, t); return; } }
    if (o.tree) { tree(ctx, L.tree, b, x, y, r * 1.12, t, seed); return; }
    boulder(ctx, o, b, x, y, t, seed);
  }

  // ---------------- kept pictures of trees and boulders ----------------
  // Twenty shapes painted for every tree in view, every frame, is slow work for a phone; setting a picture down is not.
  // So on the field each tree or boulder is painted once, part by part, into a small picture of its own, and after that
  // its parts are only set down: each slid by its own share of the sway, each faded by its own glow, in the order they
  // were always painted. Nothing is approximated, so the look is the same; a willow, whose strands bend, is still painted.
  // A picture is made when its tree first comes into view (a few a frame; the rest are painted meanwhile) and dropped a
  // second or two after it was last seen. Only the renderer's own frame does this (G.Scene.frame and frameEnd around it):
  // a stop's scene, a close-up or anything else that asks for a tree gets it painted.
  const PK = { on: true, ctx: null, open: false, broke: false, px: 0, per: 3, left: 0, n: 0, map: new Map(), seen: new WeakMap(), made: 0, miss: 0, area: 0 };
  const LIVE = { cv: null };                             // (for a tree that is to be painted after all)
  const PAD = 3;                                        // clear pixels round every part in its picture: nothing of its neighbour is ever picked up, and a soft edge has room
  function Box() { this.x0 = 1e9; this.y0 = 1e9; this.x1 = -1e9; this.y1 = -1e9; }
  Box.prototype.c = function (x, y, r) { if (x - r < this.x0) this.x0 = x - r; if (y - r < this.y0) this.y0 = y - r; if (x + r > this.x1) this.x1 = x + r; if (y + r > this.y1) this.y1 = y + r; };
  // a stand-in for a canvas that only notes where a painter reaches (to size a part's picture) and how it leaves the pen
  const GEO = {
    box: null, segs: null, path: [], k: 1,
    beginPath: function () { this.path.length = 0; }, closePath: function () {},
    moveTo: function (x, y) { this.path.push(x, y, 0, 1); }, lineTo: function (x, y) { this.path.push(x, y, 0, 0); },
    quadraticCurveTo: function (a, b, x, y) { this.path.push(a, b, 0, 0, x, y, 0, 0); },
    arc: function (x, y, r) { this.path.push(x, y, r, 1); }, ellipse: function (x, y, rx, ry) { this.path.push(x, y, Math.max(rx, ry), 1); },
    fill: function () { this.take(0); }, stroke: function () { this.take((this.lineWidth || 1) / 2 * this.k); },      // k: how far a pointed corner of the outline may reach past the line's own half-width
    take: function (e) {
      const p = this.path, b = this.box; if (!b) return;
      for (let i = 0; i < p.length; i += 4) { b.c(p[i], p[i + 1], p[i + 2] + e); if (e && this.segs && i && !p[i + 3]) this.segs.push(p[i - 4], p[i - 3], p[i], p[i + 1], e); }
    },
    drawImage: function () {}, save: function () {}, restore: function () {}, translate: function () {}, rotate: function () {},
    fillRect: function () {}, createLinearGradient: function () { return { addColorStop: function () {} }; },
  };
  function reach(paint, k) { const b = GEO.box = new Box(); GEO.k = k || 1; GEO.lineWidth = 1; paint(GEO); GEO.box = null; return b; }
  function dseg(px, py, x0, y0, x1, y1) { const dx = x1 - x0, dy = y1 - y0, l = dx * dx + dy * dy, u = l ? Math.max(0, Math.min(1, ((px - x0) * dx + (py - y0) * dy) / l)) : 0; return Math.hypot(px - x0 - dx * u, py - y0 - dy * u); }

  // paints one tree's or boulder's parts into a picture, and lists what is to be set down each frame, in order:
  // thirteen numbers apiece: where it is in the picture (x, y, w, h), where it goes relative to the tree (x, y, w, h),
  // its share of the sway, and its glow as a + b * sin(time * w + f) (a below 0: no glow of its own)
  function build(o, b, L, seed) {
    const kind = o.tree ? L.tree : 'rock', px = PK.px, R = o.r * 1.12, T = b.tree, parts = [], S = [];
    const part = function (paint, k) { const bx = reach(paint, k), ox = Math.ceil(-bx.x0 * px) + PAD, oy = Math.ceil(-bx.y0 * px) + PAD; parts.push({ paint: paint, ox: ox, oy: oy, w: ox + Math.ceil(bx.x1 * px) + PAD, h: oy + Math.ceil(bx.y1 * px) + PAD, x: 0, y: 0 }); return parts.length - 1; };
    const put = function (pi, dx, dy, mx, A, B, W, F) { S.push(pi, 0, 0, 0, dx, dy, 0, 0, mx, A === undefined ? -1 : A, B || 0, W || 0, F || 0); };
    if (kind === 'dead' || kind === 'char') {
      const char = kind === 'char', bark = char ? '#161210' : '#2c2824', lit = char ? '#3a2c26' : '#6a6056', heart = char ? '#3a2a24' : '#5a524a', segs = [], tips = [];
      for (let i = 0; i < 6; i++) { GEO.segs = segs[i] = []; reach(function (g) { bough(g, 0, 0, R, seed, i); }); tips.push(TIPX, TIPY); }
      GEO.segs = null;
      // An ember glows at the tip of each branch, and is painted before the next branch. The branches stand too far apart
      // for anything painted later to lie over it, so the embers can be set down once the whole tree is. That is made
      // sure of here: a tree where it were not so gets no picture, and is painted.
      if (char) for (let i = 0; i < 6; i++) {
        const tx = tips[i * 2], ty = tips[i * 2 + 1]; if (Math.hypot(tx, ty) < R * 0.3 + 3.4) return LIVE;
        for (let j = i + 1; j < 6; j++) { const sg = segs[j]; for (let k = 0; k < sg.length; k += 5) if (dseg(tx, ty, sg[k], sg[k + 1], sg[k + 2], sg[k + 3]) < sg[k + 4] + 2.8) return LIVE; }
      }
      put(part(function (g) { g.lineCap = 'round'; g.strokeStyle = bark; for (let i = 0; i < 6; i++) bough(g, 0, 0, R, seed, i, lit); trunk(g, 0, 0, R, bark, heart); }), 0, 0, 0);
      if (char) { const ember = part(function (g) { spot(g, 0, 0, 1.6, '#ff7a20'); }); for (let i = 0; i < 6; i++) put(ember, tips[i * 2], tips[i * 2 + 1], 0, 0.5, 0.5, 3, i * 1.7 + seed); }
    } else if (kind === 'rock') {
      put(part(function (g) { stone(g, o, b, 0, 0); }, 2.5), 0, 0, 0);
      const gl = SEAM[b.kin || b.id];              // the seam's two lines fade together, but each over what is under it: one picture apiece
      if (gl) for (let i = 0; i < 2; i++) put(part(function (g) { g.lineCap = 'round'; seam(g, 0, 0, o.r); g.strokeStyle = gl[i]; g.lineWidth = i ? 0.9 : 2.4; g.stroke(); }, 1.5), 0, 0, 0, 0.6, 0.4, 1.5, seed);
    } else {                                           // crystal growth
      put(part(function (g) { spot(g, 0, 0, R * 1.25, '#b070ff'); }), 0, 0, 0, 0.16, 0.08, 1.4, seed);
      put(part(function (g) { shards(g, 0, 0, R, seed); }, 7.5), 0, 0, 0);      // (a shard's outline runs out to a long point)
    }
    // the parts side by side in rows, tallest first
    const order = parts.slice().sort(function (a, c) { return c.h - a.h; });
    let area = 0, wide = 0; for (let i = 0; i < parts.length; i++) { area += parts[i].w * parts[i].h; if (parts[i].w > wide) wide = parts[i].w; }
    const W0 = Math.max(wide, Math.ceil(Math.sqrt(area) * 1.2));
    let cx = 0, cy = 0, rowH = 0, W = 0;
    for (let i = 0; i < order.length; i++) { const q = order[i]; if (cx && cx + q.w > W0) { cx = 0; cy += rowH; rowH = 0; } q.x = cx; q.y = cy; cx += q.w; if (cx > W) W = cx; if (q.h > rowH) rowH = q.h; }
    const cv = document.createElement('canvas'); cv.width = W; cv.height = cy + rowH;
    const g = cv.getContext('2d'); if (!g) return null;
    for (let i = 0; i < parts.length; i++) { const q = parts[i]; g.save(); g.beginPath(); g.rect(q.x, q.y, q.w, q.h); g.clip(); g.setTransform(px, 0, 0, px, q.x + q.ox, q.y + q.oy); q.paint(g); g.restore(); }
    for (let i = 0; i < S.length; i += 13) { const q = parts[S[i]]; S[i] = q.x; S[i + 1] = q.y; S[i + 2] = q.w; S[i + 3] = q.h; S[i + 4] -= q.ox / px; S[i + 5] -= q.oy / px; S[i + 6] = q.w / px; S[i + 7] = q.h / px; }
    const p = { cv: cv, S: S, r: o.tree ? R : 0, seed: seed, land: b.id, used: PK.n, dead: false, eF: undefined, eS: undefined, eW: undefined, eC: undefined };
    // how painting it would have left the pen: whatever is drawn after it finds the pen as it always did
    GEO.fillStyle = GEO.strokeStyle = GEO.lineWidth = GEO.lineCap = undefined;
    if (o.tree) tree(GEO, L.tree, b, 0, 0, R, 0, seed); else boulder(GEO, o, b, 0, 0, 0, seed);
    p.eF = GEO.fillStyle; p.eS = GEO.strokeStyle; p.eW = GEO.lineWidth; p.eC = GEO.lineCap;
    cv.addEventListener('contextlost', flush); cv.addEventListener('contextrestored', flush);      // a browser may take a picture's memory back: then all are made afresh
    PK.area += cv.width * cv.height; PK.made++;
    return p;
  }
  function pic(o, b, L, seed) {
    if (o.tree && (L.tree === 'willow' || CROWN[L.tree])) return null;      // (a willow is painted; a leafy tree or a pine has its crown's picture already)
    let p = PK.seen.get(o); if (p && !p.dead && p.land === b.id) return p;
    const key = b.id + ':' + o.x + ':' + (o.wy || 0) + ':' + o.r + ':' + (o.tree ? 1 : 0);
    p = PK.map.get(key);
    if (!p) {
      if (PK.left <= 0) { PK.miss++; return null; }                 // enough made for one frame: this one is painted, and gets its picture next frame
      PK.left--; p = build(o, b, L, seed);
      if (!p) { PK.broke = true; PK.ctx = null; return null; }     // no picture to be had: everything is painted until the next flush
      if (p === LIVE) p = { cv: null, land: b.id, used: PK.n, dead: false };
      PK.map.set(key, p);
    }
    if (!p.cv) p.used = PK.n;
    PK.seen.set(o, p); return p;
  }
  function setDown(ctx, p, x, y, t) {
    const S = p.S, cv = p.cv, sway = p.r ? Math.sin(t * 0.9 + p.seed) * p.r * 0.035 : 0;
    for (let i = 0, n = S.length; i < n; i += 13) {
      const A = S[i + 9];
      if (A < 0) ctx.drawImage(cv, S[i], S[i + 1], S[i + 2], S[i + 3], x + S[i + 4] + sway * S[i + 8], y + S[i + 5], S[i + 6], S[i + 7]);
      else { ctx.globalAlpha = A + S[i + 10] * Math.sin(t * S[i + 11] + S[i + 12]); ctx.drawImage(cv, S[i], S[i + 1], S[i + 2], S[i + 3], x + S[i + 4] + sway * S[i + 8], y + S[i + 5], S[i + 6], S[i + 7]); ctx.globalAlpha = 1; }
    }
    if (p.eF !== undefined) ctx.fillStyle = p.eF; if (p.eS !== undefined) ctx.strokeStyle = p.eS; if (p.eW !== undefined) ctx.lineWidth = p.eW; if (p.eC !== undefined) ctx.lineCap = p.eC;
    p.used = PK.n;
  }
  function drop(p) { p.dead = true; if (p.cv) { PK.area -= p.cv.width * p.cv.height; p.cv.width = p.cv.height = 0; p.cv = null; } }
  function flush() { PK.map.forEach(drop); PK.map.clear(); PK.broke = false; TREES.forEach(function (sp) { sp.cv.width = sp.cv.height = 0; }); TREES.clear(); for (const k in TLAST) delete TLAST[k]; }
  // the renderer calls frame(ctx, quality, zoom) before it draws the field and frameEnd() after it
  function frame(ctx, q, zoom) {
    const px = Math.min(q * (G.touch ? 1.3 : 1.6), Math.max(q, 2.6));      // pixels to a unit in the pictures: finer than the field, so a part set down between two pixels stays crisp
    if (px !== PK.px) { flush(); PK.px = px; }
    PK.open = true; PK.left = PK.per;
    PK.ctx = PK.on && !PK.broke && !(zoom >= 1.02) && typeof document !== 'undefined' ? ctx : null;      // (a close-up is painted)
  }
  function frameEnd() {
    if (!PK.open) return;
    PK.open = false; PK.ctx = null;
    if (++PK.n % 32 === 0) PK.map.forEach(function (p, k) { if (PK.n - p.used > 96) { drop(p); PK.map.delete(k); } });
  }
  function kept(on) {
    if (on !== undefined) { PK.on = !!on; if (!PK.on) flush(); }
    return { on: PK.on, pictures: PK.map.size, crowns: TREES.size, px: PK.px, mb: +(PK.area * 4 / 1048576).toFixed(2), made: PK.made, painted: PK.miss, map: PK.map };
  }
  if (typeof document !== 'undefined') document.addEventListener('visibilitychange', function () { if (!document.hidden) flush(); });      // back from another tab or app: the pictures may not have been kept

  // the tree line (or cliff line) that frames the field on both sides: scenery only, nothing collides with it
  function border(ci, runSeed) {
    const out = [], seed = (runSeed ^ Math.imul(ci, 0x2C1B3C6D)) >>> 0;
    for (let s = 0; s < 2; s++) for (let i = 0; i < 4; i++) {
      const q = seed + s * 97 + i * 13, r = 30 + U.hash(q + 1) * 18;
      out.push({ x: s ? CFG.W + 10 - U.hash(q + 2) * 24 : -10 + U.hash(q + 2) * 24, wy: ci * 400 + i * 100 + U.hash(q + 3) * 70, r, tree: U.hash(q + 4) > 0.22 });
    }
    return out;
  }

  // ---------------- weather and atmosphere (screen space, over everything on the field) ----------------
  function mk(n, f) { const a = []; for (let i = 0; i < n; i++) a.push(f(i)); return a; }
  function weather(R, ctx, dt, biome, leg, g) {
    const W = CFG.W, H = CFG.H, t = R.time, L = LOOK[biome.id] || LOOK.greenwood, ds = R.ds || 0;
    const legN = g.run ? g.run.legsDone : 0, key = biome.id + ':' + legN;
    let S = R.wx;
    if (!S || S.key !== key) {
      const kind = L.weather[(U.hash(((g.run ? g.run.seed : 1) ^ (legN * 7919)) >>> 0) * L.weather.length) | 0];
      const rp = function () { return { x: Math.random() * W, y: Math.random() * H, s: 0.5 + Math.random(), p: Math.random() * TAU }; };
      S = R.wx = { key, kind, parts: [], drops: [], mist: [], clouds: [], flock: [], flockT: 4 + Math.random() * 8, bolt: 0, boltT: 5 + Math.random() * 8, gust: 0, gustT: 3, bugs: [], puffs: [] };
      S.shards = (biome.kin || biome.id) === 'blight';            // only the broken world has shards hanging in its air
      const heavy = kind === 'blizzard' || kind === 'ashfall';
      if (kind === 'snow' || kind === 'blizzard') S.parts = mk(heavy ? 150 : 70, rp);
      if (kind === 'embers' || kind === 'ashfall') { S.parts = mk(46, rp); if (heavy) S.drops = mk(80, rp); S.mist = mk(4, function () { return { x: Math.random() * W, y: Math.random() * H, rx: 120 + Math.random() * 120, ry: 50 + Math.random() * 40, v: 6 + Math.random() * 8 }; }); }
      if (kind === 'spores' || kind === 'pulse') { S.parts = mk(50, rp); S.bugs = mk(6, rp); }
      if (kind === 'rain' || kind === 'drizzle' || kind === 'storm') S.drops = mk(kind === 'drizzle' ? 50 : 100, rp);
      if (kind === 'mist' || kind === 'storm' || kind === 'drizzle' || kind === 'shafts') S.mist = mk(kind === 'shafts' ? 3 : 6, function () { return { x: Math.random() * W, y: Math.random() * H, rx: 200 + Math.random() * 140, ry: 44 + Math.random() * 40, v: 8 + Math.random() * 10 }; });
      if (kind === 'clear' || kind === 'clouds') { S.clouds = mk(kind === 'clouds' ? 5 : 3, function () { return { x: Math.random() * W, y: Math.random() * H, rx: 140 + Math.random() * 120, ry: 70 + Math.random() * 60 }; }); S.bugs = mk(7, rp); }
      if ((biome.kin || biome.id) === 'gloomweald' || biome.id === 'mire') S.bugs = mk(34, rp);
      if (kind === 'spores' && !S.shards) S.puffs = mk(9, rp);   // anywhere else, spores rise as soft puffs
    }
    const kind = S.kind;
    ctx.fillStyle = L.tint; ctx.fillRect(0, 0, W, H);

    // cloud shadows sliding over the land
    for (const c of S.clouds) { c.x += 11 * dt; c.y += 4 * dt + ds; if (c.x - c.rx > W) c.x = -c.rx; if (c.y - c.ry > H) { c.y = -c.ry; c.x = Math.random() * W; } if (c.img === undefined) c.img = cloudPic(); const ca = kind === 'clouds' ? 0.115 : 0.075;
      if (c.img) { ctx.globalAlpha = ca; ctx.drawImage(c.img, c.x - c.rx * 1.45, c.y - c.ry * 1.6, c.rx * 3.1, c.ry * 3.2); ctx.globalAlpha = 1; }
      else { ctx.fillStyle = 'rgba(10,20,10,' + (ca * 0.74).toFixed(3) + ')'; ctx.beginPath(); ctx.ellipse(c.x, c.y, c.rx, c.ry, 0.3, 0, TAU); ctx.fill(); } }
    if (kind === 'rain' || kind === 'storm') { ctx.fillStyle = 'rgba(20,30,50,0.14)'; ctx.fillRect(0, 0, W, H); }
    // shafts of light through the canopy
    if (kind === 'shafts') for (let i = 0; i < 4; i++) { const x0 = ((i * 260 + t * 6) % (W + 300)) - 150, a = 0.035 + 0.03 * Math.sin(t * 0.5 + i * 1.7); ctx.fillStyle = 'rgba(190,255,205,' + a.toFixed(3) + ')'; ctx.beginPath(); ctx.moveTo(x0, 0); ctx.lineTo(x0 + 70 + i * 14, 0); ctx.lineTo(x0 - 110 + i * 14, H); ctx.lineTo(x0 - 200, H); ctx.closePath(); ctx.fill(); }
    // mist, smoke
    // (soft banks, as on a foggy road: no hard ovals, user 2026-12-22). Each is shown from 1.1 rx left of it to 1.2 rx
    // right and 1.2 ry above to 1.4 ry below (about where its two ovals reached), and goes wholly out of sight before it
    // comes back in on the other side
    if (S.mist.length) {
      const smoke = kind === 'embers' || kind === 'ashfall', gloom = biome.id === 'gloomweald';
      const P = mistPics(R, smoke ? 'rgba(20,12,10,' : gloom ? 'rgba(170,220,200,' : 'rgba(220,226,232,'), ma = smoke ? 0.32 : gloom ? 0.17 : 0.2;
      if (S.mo === undefined) S.mo = (Math.random() * P.length) | 0;
      for (let i = 0; i < S.mist.length; i++) {
        const m = S.mist[i]; m.x += m.v * dt; m.y += ds * 0.7;
        if (m.x - m.rx * 1.1 > W) m.x = -m.rx * 1.2; if (m.y - m.ry * 1.2 > H) m.y = -m.ry * 1.4;
        const img = P[(i + S.mo) % P.length]; if (!img) continue;
        ctx.globalAlpha = ma; ctx.drawImage(img, m.x - m.rx * 1.1, m.y - m.ry * 1.2, m.rx * 2.3, m.ry * 2.6);
      }
      ctx.globalAlpha = 1;
    }

    // falling and drifting things
    const P = S.parts;
    if (kind === 'snow' || kind === 'blizzard') {
      const wind = kind === 'blizzard' ? 150 + S.gust * 180 : 16 + S.gust * 110;
      S.gustT -= dt; if (S.gustT <= 0) { S.gustT = 4 + Math.random() * 7; S.gustV = 1; } if (S.gustV > 0) { S.gust += dt * 1.2; if (S.gust >= 1) S.gustV = -1; } else if (S.gustV < 0) { S.gust -= dt * 0.5; if (S.gust <= 0) { S.gust = 0; S.gustV = 0; } }
      ctx.fillStyle = 'rgba(255,255,255,0.8)'; ctx.beginPath();
      for (const a of P) { a.y += (40 + 50 * a.s) * dt + ds; a.x += Math.sin(t + a.p) * 18 * dt - wind * a.s * dt; if (a.y > H + 6) { a.y = -4; a.x = Math.random() * (W + 200); } if (a.x < -6) a.x = W + 4; ctx.moveTo(a.x + 1 + a.s * 1.2, a.y); ctx.arc(a.x, a.y, 1 + a.s * 1.2, 0, TAU); }
      ctx.fill();
      if (S.gust > 0.05) { ctx.strokeStyle = 'rgba(255,255,255,' + (0.16 * S.gust).toFixed(3) + ')'; ctx.lineWidth = 1.4; ctx.beginPath(); for (let i = 0; i < 9; i++) { const y = (i * 97 + t * 30) % H, x = W - ((t * 520 + i * 211) % (W + 300)); ctx.moveTo(x, y); ctx.bezierCurveTo(x + 60, y - 8, x + 120, y + 8, x + 200, y - 2); } ctx.stroke(); }
      if (kind === 'blizzard') { ctx.fillStyle = 'rgba(230,240,250,0.1)'; ctx.fillRect(0, 0, W, H); }
    } else if (kind === 'embers' || kind === 'ashfall') {
      for (const a of P) { a.y -= (30 + 40 * a.s) * dt - ds; a.x += Math.sin(t * 2 + a.p) * 14 * dt; if (a.y < -6) { a.y = H + 4; a.x = Math.random() * W; } else if (a.y > H + 8) a.y = -4; ctx.fillStyle = 'rgba(255,' + (120 + (a.s * 80 | 0)) + ',40,' + (0.5 + 0.4 * Math.sin(t * 5 + a.p)).toFixed(2) + ')'; ctx.beginPath(); ctx.arc(a.x, a.y, 1 + a.s * 1.1, 0, TAU); ctx.fill(); }
      ctx.fillStyle = 'rgba(150,140,134,0.6)'; ctx.beginPath();
      for (const a of S.drops) { a.y += (22 + 20 * a.s) * dt + ds; a.x += Math.sin(t * 0.8 + a.p) * 12 * dt + 6 * dt; if (a.y > H + 6) { a.y = -4; a.x = Math.random() * W; } if (a.x > W + 6) a.x = -4; ctx.moveTo(a.x + 2, a.y); ctx.ellipse(a.x, a.y, 1.2 + a.s, 0.8 + a.s * 0.5, a.p, 0, TAU); }
      ctx.fill();
      const gr = R.heatG || (R.heatG = (function () { const q = ctx.createLinearGradient(0, H * 0.45, 0, H); q.addColorStop(0, 'rgba(255,90,20,0)'); q.addColorStop(1, 'rgba(255,90,20,1)'); return q; })());
      ctx.globalAlpha = 0.07 + 0.03 * Math.sin(t * 0.9); ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1;
    } else if (kind === 'spores' || kind === 'pulse') {
      for (const a of P) { a.y -= 12 * a.s * dt - ds; a.x += Math.cos(t * 0.7 + a.p) * 10 * dt; if (a.y < -6) { a.y = H + 4; a.x = Math.random() * W; } else if (a.y > H + 8) a.y = -4; ctx.fillStyle = 'rgba(200,130,255,' + (0.3 + 0.3 * Math.sin(t * 1.5 + a.p)).toFixed(2) + ')'; ctx.beginPath(); ctx.arc(a.x, a.y, 1 + a.s * 1.2, 0, TAU); ctx.fill(); }
      // spores breathed out by the rot: faint lilac puffs that drift up, swell and thin
      if (S.puffs.length) {
        const spr = R.sporeS || (R.sporeS = (function () {
          const c = document.createElement('canvas'); c.width = c.height = 48;
          const x = c.getContext('2d'), q = x.createRadialGradient(24, 24, 0, 24, 24, 24);
          q.addColorStop(0, 'rgba(255,218,246,1)'); q.addColorStop(0.3, 'rgba(232,162,226,0.5)'); q.addColorStop(1, 'rgba(200,120,220,0)');
          x.fillStyle = q; x.fillRect(0, 0, 48, 48); return c;
        })());
        for (const a of S.puffs) {
          a.y -= (5 + 6 * a.s) * dt - ds; a.x += Math.cos(t * 0.45 + a.p) * 9 * dt;
          if (a.y < -24) { a.y = H + 18; a.x = Math.random() * W; } else if (a.y > H + 28) a.y = -18;
          const br = 0.5 + 0.5 * Math.sin(t * 0.8 + a.p * 3), r = 8 + a.s * 7 + br * 3;
          ctx.globalAlpha = 0.14 + 0.16 * br; ctx.drawImage(spr, a.x - r, a.y - r, r * 2, r * 2);
        }
        ctx.globalAlpha = 1;
      }
      if (S.shards) for (const a of S.bugs) {           // shards of the broken world hang in the air
        a.y += ds * 0.5 + Math.sin(t * 0.6 + a.p) * 4 * dt; if (a.y > H + 20) { a.y = -16; a.x = Math.random() * W; }
        const s = 5 + a.s * 6, rot = t * 0.3 * (a.s - 1) + a.p;
        ctx.fillStyle = 'rgba(0,0,0,0.18)'; ctx.beginPath(); ctx.ellipse(a.x + 14, a.y + 26, s, s * 0.5, 0, 0, TAU); ctx.fill();
        ctx.save(); ctx.translate(a.x, a.y); ctx.rotate(rot); ctx.fillStyle = '#2a1e3a'; ctx.strokeStyle = 'rgba(200,140,255,0.7)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(-s, 0); ctx.lineTo(-s * 0.2, -s * 0.7); ctx.lineTo(s, -s * 0.1); ctx.lineTo(s * 0.3, s * 0.8); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
      }
      if (kind === 'pulse') { const v = R.pulseG || (R.pulseG = (function () { const q = ctx.createRadialGradient(W / 2, H / 2, H * 0.3, W / 2, H / 2, H * 0.9); q.addColorStop(0, 'rgba(150,40,255,0)'); q.addColorStop(1, 'rgba(150,40,255,1)'); return q; })()); ctx.globalAlpha = 0.1 + 0.08 * Math.sin(t * 0.8); ctx.fillStyle = v; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1; }
    }
    if (kind === 'rain' || kind === 'drizzle' || kind === 'storm') {
      const hard = kind !== 'drizzle', vx = hard ? -150 : -60, vy = hard ? 700 : 520, len = hard ? 0.026 : 0.018;
      ctx.strokeStyle = hard ? 'rgba(200,220,255,0.38)' : 'rgba(200,220,235,0.28)'; ctx.lineWidth = 1.1; ctx.beginPath();
      for (const a of S.drops) { a.x += vx * a.s * dt; a.y += vy * (0.7 + a.s * 0.3) * dt; if (a.y > H) { a.y = -10; a.x = Math.random() * (W + 150); } ctx.moveTo(a.x, a.y); ctx.lineTo(a.x - vx * len, a.y - vy * len); }
      ctx.stroke();
      ctx.strokeStyle = 'rgba(210,228,245,0.34)'; ctx.lineWidth = 1;
      for (let i = 0; i < (hard ? 16 : 8); i++) { const ph = (t * 2.4 + i * 0.37) % 1, cyc = Math.floor(t * 2.4 + i * 0.37), x = U.hash(cyc * 31 + i * 7) * W, y = U.hash(cyc * 17 + i * 13 + 5) * H; ctx.globalAlpha = 1 - ph; ctx.beginPath(); ctx.ellipse(x, y, 1 + ph * 6, 0.6 + ph * 3, 0, 0, TAU); ctx.stroke(); }
      ctx.globalAlpha = 1;
    }
    if (kind === 'storm') {                             // far lightning: the land goes white for a blink
      S.boltT -= dt; if (S.boltT <= 0) { S.boltT = 7 + Math.random() * 12; S.bolt = 0.5; }
      if (S.bolt > 0) { const a = S.bolt > 0.4 ? 0.3 : S.bolt > 0.3 ? 0.05 : S.bolt > 0.22 ? 0.22 : S.bolt * 0.5; ctx.fillStyle = 'rgba(215,225,255,' + a.toFixed(3) + ')'; ctx.fillRect(0, 0, W, H); S.bolt -= dt; }
    }

    // small lives: fireflies, butterflies
    if ((biome.kin || biome.id) === 'gloomweald' || biome.id === 'mire') {
      for (const a of S.bugs) { a.x += Math.cos(t * 0.9 + a.p) * 16 * dt; a.y += Math.sin(t * 1.3 + a.p) * 16 * dt + ds; if (a.y > H + 6) { a.y = -4; a.x = Math.random() * W; } const al = 0.25 + 0.5 * Math.abs(Math.sin(t * 2 + a.p)); ctx.fillStyle = 'rgba(200,255,150,' + (al * 0.25).toFixed(3) + ')'; ctx.beginPath(); ctx.arc(a.x, a.y, 5, 0, TAU); ctx.fill(); ctx.fillStyle = 'rgba(220,255,170,' + al.toFixed(2) + ')'; ctx.beginPath(); ctx.arc(a.x, a.y, 1.3, 0, TAU); ctx.fill(); }
    } else if (kind === 'clear' || kind === 'clouds') {
      for (let i = 0; i < S.bugs.length; i++) { const a = S.bugs[i]; a.x += Math.cos(t * 0.7 + a.p) * 22 * dt + Math.sin(t * 3 + a.p) * 8 * dt; a.y += Math.sin(t * 0.9 + a.p * 2) * 20 * dt + ds; if (a.y > H + 8) { a.y = -6; a.x = Math.random() * W; } if (a.x < -8) a.x = W + 6; else if (a.x > W + 8) a.x = -6; const fl = Math.abs(Math.sin(t * 13 + a.p)) * 3.4 + 0.6; ctx.fillStyle = FLOWERS[i % 4]; ctx.beginPath(); ctx.ellipse(a.x - fl * 0.5, a.y, fl * 0.5, 2.4, 0, 0, TAU); ctx.ellipse(a.x + fl * 0.5, a.y, fl * 0.5, 2.4, 0, 0, TAU); ctx.fill(); ctx.fillStyle = '#2a2018'; ctx.fillRect(a.x - 0.4, a.y - 2, 0.8, 4); }
    }
    // birds (crows over the barrows, bats in the gloom) cross now and then, their shadows running over the ground below them
    if (L.birds && kind !== 'rain' && kind !== 'storm' && kind !== 'blizzard') {
      S.flockT -= dt;
      if (S.flockT <= 0 && !S.flock.length) {
        S.flockT = 12 + Math.random() * 18;
        const fromLeft = Math.random() < 0.5, dir = (fromLeft ? 0 : Math.PI) + (Math.random() - 0.5) * 0.9 + 0.25, n = 3 + ((Math.random() * 4) | 0), sp = L.bats ? 190 : 150, y0 = Math.random() * H * 0.7;
        for (let i = 0; i < n; i++) S.flock.push({ x: (fromLeft ? -30 : W + 30) - Math.cos(dir) * i * 22 + (Math.random() - 0.5) * 16, y: y0 - Math.sin(dir) * i * 22 + ((i % 2) ? 16 : -16) * (i * 0.5), vx: Math.cos(dir) * sp, vy: Math.sin(dir) * sp, p: Math.random() * 6 });
      }
      for (let i = S.flock.length - 1; i >= 0; i--) {
        const f = S.flock[i]; f.x += f.vx * dt; f.y += f.vy * dt;
        if (f.x < -80 || f.x > W + 80 || f.y > H + 80 || f.y < -200) { S.flock.splice(i, 1); continue; }
        const flap = Math.sin(t * (L.bats ? 22 : 11) + f.p), a = Math.atan2(f.vy, f.vx), wy = 7 * (0.35 + 0.65 * Math.abs(flap));
        for (let pass = 0; pass < 2; pass++) {
          ctx.save(); ctx.translate(f.x + (pass ? 0 : 26), f.y + (pass ? 0 : 38)); ctx.rotate(a);
          ctx.fillStyle = pass ? L.birds : 'rgba(0,0,0,0.16)';
          ctx.beginPath(); ctx.moveTo(4, 0); ctx.lineTo(-1, -wy); ctx.lineTo(-3, -wy * 0.5); ctx.lineTo(-5, 0); ctx.lineTo(-3, wy * 0.5); ctx.lineTo(-1, wy); ctx.closePath(); ctx.fill();
          ctx.restore();
        }
      }
    }

    // the road's own conditions
    const mod = leg && leg.road ? leg.road.mod : null;
    if (mod === 'night') night(R, ctx, g);
    else if (mod === 'fog') {
      const gr = R.fogG || (R.fogG = (function () { const q = ctx.createLinearGradient(0, 0, 0, H); q.addColorStop(0, 'rgba(225,230,235,0.6)'); q.addColorStop(0.55, 'rgba(225,230,235,0.14)'); q.addColorStop(1, 'rgba(225,230,235,0.02)'); return q; })());
      ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H);
      // banks of fog drifting across, each its own shape, size, thickness and pace, rising and sinking a little as it goes
      // and thickening and thinning (soft, and not the five like ovals they were: user, 2026-12-22)
      if (!S.fogB) {
        const P = mistPics(R, 'rgba(228,232,236,'), n = 6 + ((Math.random() * 2) | 0), o = (Math.random() * P.length) | 0;
        S.fogB = mk(n, function (i) { const w = 420 + Math.random() * 300; return { img: P[(i + o) % P.length], w, h: w * (0.3 + Math.random() * 0.14), y: H * (i + 0.1 + Math.random() * 0.8) / n, x0: Math.random() * (W + w), v: 6 + Math.random() * 11, a: 0.32 + Math.random() * 0.22, p: Math.random() * TAU }; });
      }
      for (const b of S.fogB) {
        if (!b.img) continue;
        const x = ((b.x0 + t * b.v) % (W + b.w)) - b.w, y = b.y - b.h / 2 + Math.sin(t * 0.06 + b.p) * 14;      // wholly off one side before it comes in at the other
        ctx.globalAlpha = b.a * (0.8 + 0.2 * Math.sin(t * 0.15 + b.p * 1.7)); ctx.drawImage(b.img, x, y, b.w, b.h);
      }
      ctx.globalAlpha = 1;
    }
    if (!R.vig) { const v = ctx.createRadialGradient(W / 2, H / 2, H * 0.45, W / 2, H / 2, H * 0.95); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,0.38)'); R.vig = v; }
    ctx.fillStyle = R.vig; ctx.fillRect(0, 0, W, H);
  }

  // a night march: the dark closes in, and each of your soldiers carries a little light
  function night(R, ctx, g) {
    const W = CFG.W, H = CFG.H;
    if (!R.nightC) {
      R.nightC = document.createElement('canvas'); R.nightC.width = W / 2; R.nightC.height = H / 2;
      const s = R.lightS = document.createElement('canvas'); s.width = s.height = 128;
      const sc = s.getContext('2d'), gr = sc.createRadialGradient(64, 64, 6, 64, 64, 64); gr.addColorStop(0, 'rgba(255,255,255,0.95)'); gr.addColorStop(0.5, 'rgba(255,255,255,0.5)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); sc.fillStyle = gr; sc.fillRect(0, 0, 128, 128);
    }
    const nc = R.nightC.getContext('2d');
    // the dark is deep; what pushes it back is a little light round each of your soldiers, the lamps and hearths of a
    // place on the road, and for a moment anything that burns or bursts. Foes are no more than shapes until they come close.
    nc.globalCompositeOperation = 'source-over'; nc.globalAlpha = 1; nc.clearRect(0, 0, W / 2, H / 2); nc.fillStyle = 'rgba(4,7,26,0.78)'; nc.fillRect(0, 0, W / 2, H / 2);
    nc.globalCompositeOperation = 'destination-out';
    const us = g.sim.units, t = R.time, cam = R.camY;
    const hole = function (x, y, rad, a) { nc.globalAlpha = a; const k = R.zoom || 1; rad *= k; nc.drawImage(R.lightS, ((x - W / 2) * k + W / 2) / 2 - rad / 2, (y - cam) * k / 2 - rad / 2, rad, rad); };
    for (let i = 0; i < us.length; i++) {
      const u = us[i]; if (u.dead) continue;
      if (u.y < cam - 150 || u.y > cam + H + 150) continue;
      if (u.team !== 0) { hole(u.x, u.y, u.r * 3 + 16, u.def.boss ? 0.7 : 0.4); continue; }
      hole(u.x, u.y, 96 + u.r, 0.95);      // the same for every soldier (no torches: user, 2026-12-20)
    }
    const S = R.sites || [];
    for (let i = 0; i < S.length; i++) {
      const s = S[i], sy = s.wy + R.scroll; if (sy < cam - 340 || sy > cam + H + 340) continue;
      const A = R.siteLayer(s.type, s.biome).anim || [];
      for (let j = 0; j < A.length; j++) { const p = A[j], k = p.k; if (k !== 'fire' && k !== 'lamp' && k !== 'glow' && k !== 'beam' && k !== 'fount') continue; const fl = 1 + Math.sin(t * 8 + j * 1.7) * 0.05; hole(W / 2 + (p.x || 0), sy + (p.y || 0), (k === 'fire' ? 130 : k === 'lamp' ? 96 : 110) * fl, 0.95); }
    }
    const P = R.parts; let n = 0;
    for (let i = P.length - 1; i >= 0 && n < 40; i--) { const p = P[i], k = p.k; if (p.delay > 0) continue; if (k === 'flash' || k === 'pillar' || k === 'boltfx') { hole(k === 'boltfx' ? p.x2 : p.x, k === 'boltfx' ? p.y2 : p.y, (p.r || 30) * 2.4 + 40, Math.min(1, p.life / p.max * 1.6)); n++; } else if (k === 'flame' && (i & 3) === 0) { hole(p.x, p.y, 46, 0.6); n++; } }
    const pr = g.sim.projs || [];
    for (let i = 0; i < pr.length && i < 30; i++) { const p = pr[i], k = p.kind; if (k === 'fire' || k === 'fireball' || k === 'orb' || k === 'spark' || k === 'arcane' || k === 'meteor') hole(p.x, p.y - (p.h || 0), 54, 0.7); }
    nc.globalAlpha = 1;
    ctx.drawImage(R.nightC, 0, 0, W, H);
  }

  G.Scene = { EX: EX, wideOn: wideOn, wild: wild, crowns: crowns, ROAD: ROAD, edge: edge, tile: tile, props: props, obstacle: obstacle, border: border, weather: weather, LOOK: LOOK, frame: frame, frameEnd: frameEnd, flush: flush, kept: kept };
})(typeof window !== 'undefined' ? window : globalThis);
