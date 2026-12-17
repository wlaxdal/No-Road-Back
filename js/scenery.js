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
  function blob(c, x, y, rx, ry, col, rot) { if (col.charCodeAt(0) === 114 && col.indexOf('rgba(0,0,0,0.2') === 0) { softSh(c, x, y, rx, ry, 0.36, rot); return; } c.fillStyle = col; c.beginPath(); c.ellipse(x, y, rx, ry, rot || 0, 0, TAU); c.fill(); }
  function shadow(c, x, y, rx, ry) { blob(c, x + rx * 0.25, y + ry * 0.4, rx * 1.05, ry * 0.9, 'rgba(0,0,0,0.2)'); }
  function rock(c, x, y, r, col, seed, cap) {
    const pts = [], n = 7;
    for (let i = 0; i < n; i++) { const a = i * TAU / n + U.hash(seed + i) * 0.5, rr = r * (0.78 + U.hash(seed + i * 5 + 3) * 0.3); pts.push(Math.cos(a) * rr, Math.sin(a) * rr * 0.86); }
    const path = function (sc, ox, oy) { c.beginPath(); for (let i = 0; i < n; i++) { const px = x + ox + pts[i * 2] * sc, py = y + oy + pts[i * 2 + 1] * sc; if (i) c.lineTo(px, py); else c.moveTo(px, py); } c.closePath(); };
    path(1, 0, 0); c.fillStyle = sh(col, -0.24); c.fill(); c.strokeStyle = OUT; c.lineWidth = 1.2; c.stroke();
    path(0.72, -r * 0.12, -r * 0.16); c.fillStyle = cap || col; c.fill();
    path(0.36, -r * 0.26, -r * 0.3); c.fillStyle = sh(cap || col, 0.22); c.fill();
  }
  const PAINT = {
    tuft: function (c, x, y, k, b) { c.strokeStyle = b.deco[(k() * 3) | 0]; c.lineWidth = 1.3; c.globalAlpha = 0.85; const s = 3 + k() * 4; c.beginPath(); for (let i = -1; i <= 1; i++) { c.moveTo(x + i * 1.6, y); c.lineTo(x + i * 3.2, y - s * (i ? 0.75 : 1)); } c.stroke(); c.globalAlpha = 1; },
    flowers: function (c, x, y, k, b) { const col = FLOWERS[(k() * 4) | 0]; for (let i = 0; i < 5; i++) { const fx = x + (k() - 0.5) * 22, fy = y + (k() - 0.5) * 16; blob(c, fx, fy, 2.2, 2.2, col); blob(c, fx, fy, 0.8, 0.8, '#e8b030'); } },
    bush: function (c, x, y, k, b) { const r = 9 + k() * 6; shadow(c, x, y, r * 1.2, r); for (let i = 0; i < 5; i++) { const a = i * TAU / 5 + k(); blob(c, x + Math.cos(a) * r * 0.55, y + Math.sin(a) * r * 0.45, r * 0.62, r * 0.56, sh(b.tree, i % 2 ? 0.08 : -0.08)); } blob(c, x - r * 0.15, y - r * 0.15, r * 0.6, r * 0.52, sh(b.tree, 0.2)); if (b.id === 'greenwood') for (let i = 0; i < 4; i++) blob(c, x + (k() - 0.5) * r * 1.3, y + (k() - 0.5) * r, 1.3, 1.3, '#c8323a'); },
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
    pebble: function (c, x, y, k, b) { blob(c, x, y, 1.4 + k() * 2.6, 1 + k() * 1.8, k() < 0.5 ? sh(b.road, -0.16) : sh(b.road, 0.12), k() * 3); },
    cobble: function (c, x, y, k, b) { for (let i = 0; i < 12; i++) { const px = x + (k() - 0.5) * 50, py = y + (k() - 0.5) * 34; blob(c, px + 0.8, py + 1, 5, 3.6, sh(b.road, -0.25)); blob(c, px, py, 4.6, 3.3, sh(b.rock, k() * 0.16)); } },
    rut: function () {},
  };

  // paving: old flagstones (barrows), basalt (ashen), warped stone (blight)
  function paving(c, b, kind, y0, H, k, P) {
    const mid = CFG.W / 2, gap = kind === 'flag' ? sh(b.road, -0.35) : kind === 'basalt' ? '#140c0a' : '#1a1024', rowH = kind === 'flag' ? 25 : kind === 'basalt' ? 40 : 20, w0 = kind === 'flag' ? 30 : kind === 'basalt' ? 46 : 60, w1 = kind === 'flag' ? 34 : 50;
    for (let y = 0; y < H; y += rowH) {
      const xl = edge(y0 + y + rowH / 2, -1) + 6, xr = edge(y0 + y + rowH / 2, 1) - 6;
      let x = xl + (k() * 20 - 20);
      while (x < xr) {
        const w = w0 + k() * w1, x0 = Math.max(xl, x), x1 = Math.min(xr, x + w);
        if (x1 - x0 > 8 && k() > (kind === 'flag' ? 0.12 : 0.05)) {
          c.fillStyle = sh(b.road, (k() - 0.5) * 0.14); c.strokeStyle = gap; c.lineWidth = 1.6;
          c.beginPath(); c.rect(x0 + 1, y + 1 + (k() - 0.5) * 1.4, x1 - x0 - 2, rowH - 2); c.fill(); c.stroke();
          if (k() < 0.22) { c.strokeStyle = 'rgba(0,0,0,0.28)'; c.lineWidth = 0.9; c.beginPath(); c.moveTo(x0 + (x1 - x0) * k(), y + 2); c.lineTo(x0 + (x1 - x0) * k(), y + rowH - 3); c.stroke(); }
          if (kind !== 'flag' && k() < 0.1) { const col = kind === 'basalt' ? ['#d8401a', '#ffb040', '#ff6a20'] : ['#8a3ad0', '#d8a0ff', '#a050f0']; c.strokeStyle = col[0]; c.lineWidth = 2.2; c.beginPath(); c.moveTo(x0, y + rowH); c.lineTo(x1, y + rowH); c.stroke(); c.strokeStyle = col[1]; c.lineWidth = 0.8; c.stroke(); P.push({ k: 'glow', x: (x0 + x1) / 2, y: y + rowH, r: 18, col: col[2], a: 0.13, rate: 0.8 + k(), ph: k() * 6 }); }
        }
        x += w;
      }
    }
  }

  // ---------------- one 400px chunk of ground ----------------
  function tile(c, b, ci, runSeed) {
    const W = CFG.W, H = 400, y0 = ci * H, mid = W / 2, L = LOOK[b.id] || LOOK.greenwood, P = [];
    const seed = (runSeed ^ Math.imul(ci, 0x51ED270B)) >>> 0;
    let n = 0; const k = function () { return U.hash(seed + (n++) * 37 + 11); };
    c.fillStyle = b.ground; c.fillRect(0, 0, W, H);
    for (let dc = -1; dc <= 1; dc++) {                 // broad mottling; neighbours are drawn too so shapes cross tile edges
      const sd = (runSeed ^ Math.imul(ci + dc, 0x51ED270B)) >>> 0, oy = dc * H;
      for (let i = 0; i < 30; i++) {
        const q = sd + i * 155;
        c.fillStyle = i % 3 === 0 ? b.deco[2] : i % 2 ? b.ground2 : b.deco[0];
        c.globalAlpha = 0.3 + U.hash(q + 100) * 0.3;
        c.beginPath(); c.ellipse(U.hash(q + 7) * W, U.hash(q + 38) * H + oy, 40 + U.hash(q + 69) * 90, 22 + U.hash(q + 131) * 50, U.hash(q + 69) * 3, 0, TAU); c.fill();
      }
    }
    c.globalAlpha = 1;
    const off = function (m) { const s = k() < 0.5 ? -1 : 1, y = m + k() * (H - 2 * m), half = edge(y0 + y, s) * s - mid * s; return [mid + s * (half + m * 0.5 + 8 + k() * (mid - half - m - 12)), y]; };
    const groundPass = function (list, big) { for (const it of list) { const fn = PAINT[it[0]]; if ((it[1] <= 12) !== big) continue; for (let i = 0; i < it[1]; i++) { const p = off(big ? 26 : 5); fn(c, p[0], p[1], k, b, P); } } };
    groundPass(L.ground, false);

    // ---- the road
    const roadPath = function (grow, scale) { c.beginPath(); for (let y = 0; y <= H; y += 20) { const x = mid - (mid - edge(y0 + y, -1)) * scale - grow; if (y) c.lineTo(x, y); else c.moveTo(x, y); } for (let y = H; y >= 0; y -= 20) c.lineTo(mid + (edge(y0 + y, 1) - mid) * scale + grow, y); c.closePath(); };
    roadPath(7, 1); c.fillStyle = sh(b.road, -0.34); c.globalAlpha = 0.55; c.fill(); c.globalAlpha = 1;
    roadPath(0, 1); c.fillStyle = L.road === 'flag' || L.road === 'basalt' || L.road === 'warp' ? sh(b.road, -0.22) : b.road; c.fill();
    if (L.road === 'flag' || L.road === 'basalt' || L.road === 'warp') paving(c, b, L.road, y0, H, k, P);
    else {
      roadPath(0, 0.62); c.fillStyle = sh(b.road, L.road === 'snow' ? -0.05 : 0.07); c.globalAlpha = 0.55; c.fill(); c.globalAlpha = 1;
      c.strokeStyle = L.road === 'snow' ? 'rgba(90,110,130,0.2)' : 'rgba(0,0,0,0.13)'; c.lineWidth = 3.4;             // cart ruts
      for (const s of [-118, -62, 62, 118]) { c.beginPath(); for (let y = 0; y <= H; y += 20) { const x = mid + s + Math.sin((y0 + y) * 0.013 + s) * 7; if (y) c.lineTo(x, y); else c.moveTo(x, y); } c.stroke(); }
    }
    for (const it of L.onRoad) { const fn = PAINT[it[0]]; for (let i = 0; i < it[1]; i++) fn(c, mid + (k() * 2 - 1) * (ROAD - 34), 18 + k() * (H - 36), k, b, P); }
    // the verge: what grows along the road's edge
    for (let i = 0; i < (L.verge === 'tuft' || L.verge === 'reeds' ? 46 : 16); i++) { const s = i % 2 ? -1 : 1, y = 6 + k() * (H - 12); PAINT[L.verge](c, edge(y0 + y, s) + s * (k() * 16 - 4), y, k, b, P); }
    groundPass(L.ground, true);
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
  function tree(ctx, kind, b, x, y, r, t, seed) {
    const sway = Math.sin(t * 0.9 + seed) * r * 0.035, T = b.tree;
    if (kind === 'oak' || kind === 'dark') {
      ctx.lineWidth = 1.3; ctx.strokeStyle = 'rgba(10,18,10,0.55)';
      for (let i = 0; i < 7; i++) { const a = i * TAU / 7 + seed, lx = x + Math.cos(a) * r * 0.5 + sway * (i % 2 ? 1 : 0.6), ly = y + Math.sin(a) * r * 0.5; ctx.fillStyle = sh(T, i % 2 ? -0.26 : -0.12); ctx.beginPath(); ctx.arc(lx, ly, r * 0.54, 0, TAU); ctx.fill(); ctx.stroke(); }
      ctx.fillStyle = T; ctx.beginPath(); ctx.arc(x + sway, y, r * 0.68, 0, TAU); ctx.fill();
      for (let i = 0; i < 4; i++) { const a = i * TAU / 4 + seed * 2; ctx.fillStyle = sh(T, 0.14); ctx.beginPath(); ctx.arc(x - r * 0.16 + Math.cos(a) * r * 0.3 + sway, y - r * 0.2 + Math.sin(a) * r * 0.3, r * 0.3, 0, TAU); ctx.fill(); }
      ctx.fillStyle = sh(T, 0.3); ctx.beginPath(); ctx.arc(x - r * 0.26 + sway, y - r * 0.32, r * 0.2, 0, TAU); ctx.fill();
      if (kind === 'dark') {
        ctx.strokeStyle = 'rgba(225,230,235,0.38)'; ctx.lineWidth = 0.8; ctx.beginPath();
        for (let i = 0; i < 3; i++) { const a = seed + i * 2.2; ctx.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r); ctx.quadraticCurveTo(x, y + r * 0.2, x + Math.cos(a + 2.4) * r, y + Math.sin(a + 2.4) * r); }
        ctx.stroke();
        for (let i = 0; i < 2; i++) { const a = seed * 3 + i * 2.8; ctx.globalAlpha = 0.5 + 0.4 * Math.sin(t * 1.6 + seed + i); ctx.fillStyle = '#8af0c0'; ctx.beginPath(); ctx.arc(x + Math.cos(a) * r * 0.5, y + Math.sin(a) * r * 0.5, 1.8, 0, TAU); ctx.fill(); } ctx.globalAlpha = 1;
      }
    } else if (kind === 'willow') {
      ctx.fillStyle = sh(T, -0.2); ctx.strokeStyle = 'rgba(10,18,10,0.5)'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(x, y, r * 0.94, 0, TAU); ctx.fill(); ctx.stroke();
      ctx.lineWidth = 2.6; ctx.lineCap = 'round';
      for (let i = 0; i < 16; i++) { const a = i * TAU / 16 + seed, sw = Math.sin(t * 1.1 + i + seed) * r * 0.05; ctx.strokeStyle = sh(T, i % 2 ? 0.2 : 0.06); ctx.beginPath(); ctx.moveTo(x + Math.cos(a) * r * 0.2, y + Math.sin(a) * r * 0.2); ctx.quadraticCurveTo(x + Math.cos(a + 0.25) * r * 0.7 + sw, y + Math.sin(a + 0.25) * r * 0.7, x + Math.cos(a + 0.1) * r * 1.04 + sw, y + Math.sin(a + 0.1) * r * 1.04); ctx.stroke(); }
      ctx.lineCap = 'butt'; ctx.fillStyle = sh(T, 0.26); ctx.beginPath(); ctx.arc(x - r * 0.1, y - r * 0.12, r * 0.26, 0, TAU); ctx.fill();
    } else if (kind === 'dead' || kind === 'char') {
      const bark = kind === 'char' ? '#161210' : '#2c2824';
      ctx.lineCap = 'round'; ctx.strokeStyle = bark;
      for (let i = 0; i < 6; i++) {
        const a = i * TAU / 6 + seed + Math.sin(seed * 7 + i) * 0.3, L = r * (0.75 + U.hash((seed * 100 | 0) + i) * 0.35), ex = x + Math.cos(a) * L, ey = y + Math.sin(a) * L, mx = x + Math.cos(a) * L * 0.55, my = y + Math.sin(a) * L * 0.55;
        ctx.lineWidth = r * 0.16; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(mx, my); ctx.stroke();
        ctx.lineWidth = r * 0.09; ctx.beginPath(); ctx.moveTo(mx, my); ctx.lineTo(ex, ey); ctx.moveTo(mx, my); ctx.lineTo(mx + Math.cos(a + 0.8) * L * 0.36, my + Math.sin(a + 0.8) * L * 0.36); ctx.moveTo(mx, my); ctx.lineTo(mx + Math.cos(a - 0.7) * L * 0.3, my + Math.sin(a - 0.7) * L * 0.3); ctx.stroke();
        if (kind === 'char') { ctx.globalAlpha = 0.5 + 0.5 * Math.sin(t * 3 + i * 1.7 + seed); ctx.fillStyle = '#ff7a20'; ctx.beginPath(); ctx.arc(ex, ey, 1.6, 0, TAU); ctx.fill(); ctx.globalAlpha = 1; }
      }
      ctx.lineCap = 'butt'; ctx.fillStyle = bark; ctx.strokeStyle = OUT; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(x, y, r * 0.3, 0, TAU); ctx.fill(); ctx.stroke();
      ctx.fillStyle = kind === 'char' ? '#3a2a24' : '#5a524a'; ctx.beginPath(); ctx.arc(x - r * 0.06, y - r * 0.06, r * 0.17, 0, TAU); ctx.fill();
    } else if (kind === 'pine') {
      const star = function (rad, rot, col, stroke) { ctx.beginPath(); for (let i = 0; i < 18; i++) { const a = i * TAU / 18 + rot, rr = i % 2 ? rad * 0.66 : rad; if (i) ctx.lineTo(x + Math.cos(a) * rr + sway * (rad / r), y + Math.sin(a) * rr); else ctx.moveTo(x + Math.cos(a) * rr + sway * (rad / r), y + Math.sin(a) * rr); } ctx.closePath(); ctx.fillStyle = col; ctx.fill(); if (stroke) { ctx.strokeStyle = 'rgba(10,18,14,0.55)'; ctx.lineWidth = 1.2; ctx.stroke(); } };
      star(r, seed, sh(T, -0.25), true); star(r * 0.74, seed + 0.3, T); star(r * 0.48, seed + 0.6, sh(T, 0.14));
      ctx.globalAlpha = 0.92; star(r * 0.86, seed + 0.17, 'rgba(0,0,0,0)');
      for (let i = 0; i < 9; i++) { const a = i * TAU / 9 + seed, rr = r * (i % 2 ? 0.78 : 0.5); ctx.fillStyle = '#f4f9fc'; ctx.beginPath(); ctx.ellipse(x + Math.cos(a) * rr - r * 0.04, y + Math.sin(a) * rr - r * 0.05, r * 0.15, r * 0.1, a, 0, TAU); ctx.fill(); }
      ctx.beginPath(); ctx.arc(x - r * 0.05, y - r * 0.06, r * 0.2, 0, TAU); ctx.fill(); ctx.globalAlpha = 1;
    } else {                                           // crystal growth
      ctx.globalAlpha = 0.16 + 0.08 * Math.sin(t * 1.4 + seed); ctx.fillStyle = '#b070ff'; ctx.beginPath(); ctx.arc(x, y, r * 1.25, 0, TAU); ctx.fill(); ctx.globalAlpha = 1;
      for (let i = 0; i < 6; i++) {
        const a = i * TAU / 6 + seed, L = r * (0.7 + U.hash((seed * 100 | 0) + i) * 0.45), w = r * 0.2, tx = x + Math.cos(a) * L, ty = y + Math.sin(a) * L, nx = -Math.sin(a) * w, ny = Math.cos(a) * w;
        ctx.fillStyle = '#6a3aa8'; ctx.strokeStyle = OUT; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(x - nx, y - ny); ctx.lineTo(tx, ty); ctx.lineTo(x + nx, y + ny); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#b88af0'; ctx.beginPath(); ctx.moveTo(x - nx, y - ny); ctx.lineTo(tx, ty); ctx.lineTo(x, y); ctx.closePath(); ctx.fill();
      }
      ctx.fillStyle = '#e0c8ff'; ctx.beginPath(); ctx.arc(x, y, r * 0.2, 0, TAU); ctx.fill();
    }
  }
  function obstacle(ctx, o, b, y, t) {
    const x = o.x, r = o.r, L = LOOK[b.id] || LOOK.greenwood, seed = (o.x * 0.37 + (o.wy || 0) * 0.011) % 6.283;
    softSh(ctx, x + r * 0.34, y + r * 0.42, r * 1.08, r * 0.94, 0.4);
    if (o.tree) { tree(ctx, L.tree, b, x, y, r * 1.12, t, seed); return; }
    const id = b.kin || b.id, hs = ((o.x * 13 + (o.wy || 0)) | 0);
    rock(ctx, x, y, r, b.rock, hs, id === 'frostpeak' ? '#f0f6fa' : null);
    if (id === 'greenwood' || id === 'gloomweald' || id === 'mire') { ctx.globalAlpha = 0.75; blob(ctx, x + r * 0.3, y + r * 0.3, r * 0.42, r * 0.26, id === 'greenwood' ? '#5a8a3c' : '#3a5a3c', 0.5); ctx.globalAlpha = 1; }
    else if (id === 'ashen' || id === 'blight') {
      const c1 = id === 'ashen' ? '#ff6a20' : '#a050f0', c2 = id === 'ashen' ? '#ffc23a' : '#e0c0ff';
      ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x - r * 0.5, y + r * 0.1); ctx.lineTo(x - r * 0.1, y - r * 0.1); ctx.lineTo(x + r * 0.1, y + r * 0.3); ctx.lineTo(x + r * 0.5, y + r * 0.1);
      ctx.strokeStyle = c1; ctx.lineWidth = 2.4; ctx.globalAlpha = 0.6 + 0.4 * Math.sin(t * 1.5 + seed); ctx.stroke(); ctx.strokeStyle = c2; ctx.lineWidth = 0.9; ctx.stroke(); ctx.globalAlpha = 1; ctx.lineCap = 'butt';
    } else if (id === 'barrow') { ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(x - r * 0.12, y - r * 0.16, r * 0.26, 0.4, 5); ctx.moveTo(x - r * 0.12, y - r * 0.42); ctx.lineTo(x - r * 0.12, y + r * 0.1); ctx.stroke(); }
  }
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
    for (const c of S.clouds) { c.x += 11 * dt; c.y += 4 * dt + ds; if (c.x - c.rx > W) c.x = -c.rx; if (c.y - c.ry > H) { c.y = -c.ry; c.x = Math.random() * W; } ctx.fillStyle = kind === 'clouds' ? 'rgba(10,20,10,0.085)' : 'rgba(10,20,10,0.055)'; ctx.beginPath(); ctx.ellipse(c.x, c.y, c.rx, c.ry, 0.3, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.ellipse(c.x + c.rx * 0.5, c.y + c.ry * 0.3, c.rx * 0.6, c.ry * 0.7, 0.1, 0, TAU); ctx.fill(); }
    if (kind === 'rain' || kind === 'storm') { ctx.fillStyle = 'rgba(20,30,50,0.14)'; ctx.fillRect(0, 0, W, H); }
    // shafts of light through the canopy
    if (kind === 'shafts') for (let i = 0; i < 4; i++) { const x0 = ((i * 260 + t * 6) % (W + 300)) - 150, a = 0.035 + 0.03 * Math.sin(t * 0.5 + i * 1.7); ctx.fillStyle = 'rgba(190,255,205,' + a.toFixed(3) + ')'; ctx.beginPath(); ctx.moveTo(x0, 0); ctx.lineTo(x0 + 70 + i * 14, 0); ctx.lineTo(x0 - 110 + i * 14, H); ctx.lineTo(x0 - 200, H); ctx.closePath(); ctx.fill(); }
    // mist, smoke
    for (const m of S.mist) { m.x += m.v * dt; m.y += ds * 0.7; if (m.x - m.rx > W) m.x = -m.rx; if (m.y - m.ry > H) m.y = -m.ry; ctx.fillStyle = kind === 'embers' || kind === 'ashfall' ? 'rgba(20,12,10,0.1)' : biome.id === 'gloomweald' ? 'rgba(170,220,200,0.035)' : 'rgba(220,226,232,0.045)'; ctx.beginPath(); ctx.ellipse(m.x, m.y, m.rx, m.ry, 0, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.ellipse(m.x + m.rx * 0.4, m.y + m.ry * 0.5, m.rx * 0.7, m.ry * 0.7, 0, 0, TAU); ctx.fill(); }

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
      ctx.fillStyle = 'rgba(228,232,236,0.09)';
      for (let i = 0; i < 5; i++) { const x = ((i * 233 + t * (9 + i * 2)) % (W + 500)) - 250, y = (i * 167 + 60) % H; ctx.beginPath(); ctx.ellipse(x, y, 240, 60, 0, 0, TAU); ctx.fill(); }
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
    if (!R.warmS) { const s = R.warmS = document.createElement('canvas'); s.width = s.height = 128; const sc = s.getContext('2d'), gr = sc.createRadialGradient(64, 64, 4, 64, 64, 64); gr.addColorStop(0, 'rgba(255,190,90,0.9)'); gr.addColorStop(0.35, 'rgba(255,140,50,0.4)'); gr.addColorStop(1, 'rgba(255,110,30,0)'); sc.fillStyle = gr; sc.fillRect(0, 0, 128, 128); }
    // the dark is deep; what pushes it back is fire: the torches some of your soldiers carry, the lamps and hearths of a
    // place on the road, and for a moment anything that burns or bursts. Foes are no more than shapes until they come close.
    nc.globalCompositeOperation = 'source-over'; nc.globalAlpha = 1; nc.clearRect(0, 0, W / 2, H / 2); nc.fillStyle = 'rgba(4,7,26,0.78)'; nc.fillRect(0, 0, W / 2, H / 2);
    nc.globalCompositeOperation = 'destination-out';
    const us = g.sim.units, t = R.time, cam = R.camY, T = R.torches || (R.torches = []); T.length = 0;
    const hole = function (x, y, rad, a) { nc.globalAlpha = a; const k = R.zoom || 1; rad *= k; nc.drawImage(R.lightS, ((x - W / 2) * k + W / 2) / 2 - rad / 2, (y - cam) * k / 2 - rad / 2, rad, rad); };
    let any = false;
    for (let i = 0; i < us.length; i++) {
      const u = us[i]; if (u.dead) continue;
      if (u.y < cam - 150 || u.y > cam + H + 150) continue;
      if (u.team !== 0) { hole(u.x, u.y, u.r * 3 + 16, u.def.boss ? 0.7 : 0.4); continue; }
      const bearer = !u.summon && (u.id % 3 === 0 || !any); any = true;
      if (bearer) { const fl = 1 + Math.sin(t * 9 + u.id) * 0.035 + Math.sin(t * 23 + u.id * 2) * 0.02; hole(u.x, u.y, 150 * fl, 1); hole(u.x, u.y, 80, 0.7); T.push(u); }
      else hole(u.x, u.y, 62 + u.r, 0.85);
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
    // the torches themselves, and the warm light they throw
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < T.length; i++) { const u = T[i], fl = 1 + Math.sin(t * 9 + u.id) * 0.06, rad = 120 * fl; ctx.globalAlpha = 0.2; ctx.drawImage(R.warmS, u.x - rad, u.y - cam - rad, rad * 2, rad * 2); }
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
    for (let i = 0; i < T.length; i++) {
      const u = T[i], x = u.x + u.r * 0.78, y = u.y - cam - (u.h || 0) - u.r * 0.2, f1 = Math.sin(t * 19 + u.id) * 1.4, f2 = Math.sin(t * 31 + u.id * 3) * 1;
      ctx.strokeStyle = '#4a3420'; ctx.lineWidth = 2.2; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x - 1, y + 5); ctx.lineTo(x + 1.6, y - 8); ctx.stroke(); ctx.lineCap = 'butt';
      ctx.fillStyle = 'rgba(255,150,40,0.35)'; ctx.beginPath(); ctx.arc(x + 1.6, y - 12, 8, 0, TAU); ctx.fill();
      ctx.fillStyle = '#ff8a2a'; ctx.beginPath(); ctx.moveTo(x - 1.8, y - 8); ctx.quadraticCurveTo(x - 3 + f1, y - 14, x + 1.6 + f1, y - 20 + f2); ctx.quadraticCurveTo(x + 6 + f2, y - 13, x + 5, y - 8); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ffe890'; ctx.beginPath(); ctx.moveTo(x, y - 8); ctx.quadraticCurveTo(x - 0.6 + f2, y - 12, x + 1.8 + f1 * 0.5, y - 15); ctx.quadraticCurveTo(x + 4, y - 11, x + 3.4, y - 8); ctx.closePath(); ctx.fill();
      if (Math.random() < 0.06 && R.parts.length < 500) R.parts.push({ k: 'dot', x: x + 1.6, y: u.y - (u.h || 0) - u.r * 0.2 - 16, vx: (Math.random() - 0.5) * 16, vy: -28 - Math.random() * 20, life: 0.7, max: 0.7, c: '#ffb050', r: 1.3 });
    }
  }

  G.Scene = { ROAD: ROAD, edge: edge, tile: tile, props: props, obstacle: obstacle, border: border, weather: weather, LOOK: LOOK };
})(typeof window !== 'undefined' ? window : globalThis);
