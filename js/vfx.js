// NO ROAD BACK - combat effects: what a blow, a spell, a missile, a blast or a death looks like.
// The simulation only says what happened (sim.emit); this file turns each event into short-lived particles,
// and draws the things that live in the simulation itself: missiles in flight, areas about to burst, beams about to fire.
(function (root) {
  'use strict';
  const G = root.G, TAU = Math.PI * 2;
  const rnd = Math.random;

  const PROJ_COL = {
    arrow: '#e8dcb0', bolt: '#d8d8d8', stone: '#b8b0a0', orb: '#fff2b0', fire: '#ff8a30', fireball: '#ff7a20', ice: '#9fe0ff', arcane: '#c79bff', spark: '#9fc4ff', shadow: '#8a5ad0', thorn: '#9fd060',
    bomb: '#3a3a3a', rocket: '#c8503a', dart: '#f0d040', spine: '#e8e0c8', mire: '#8a9a3a', ballista: '#e0d0a0', javelin: '#d0c090', shot: '#ffe9a0', rune: '#6fe0d8', note: '#ff9fd8', holy: '#fff6c0', boulder: '#8a8272', shell: '#444', web: '#e8e8f0', acid: '#b8e040', hex: '#b060e0',
  };
  const ZONE_COL = {
    fire: [255, 120, 40], acid: [160, 220, 60], web: [225, 225, 235], holy: [255, 236, 150], time: [90, 230, 220], vortex: [150, 80, 220], meteor: [255, 90, 40],
    blizzard: [190, 225, 255], gas: [150, 185, 60], grave: [120, 120, 140], vent: [255, 110, 30], rift: [130, 50, 200],
    arrows: [235, 220, 180], star: [190, 180, 255],
    spores: [190, 140, 220], grassfire: [255, 140, 50], wards: [120, 235, 225], sinkhole: [214, 184, 120], lightning: [190, 215, 255], glamour: [255, 160, 230],
  };
  // how each kind of blast looks: style, core colour, ring colour, smoke colour, what it leaves on the ground
  const BOOM = {
    fire: ['fire', '#ffd060', '#ff8a30', '40,32,30', '#1e1612'], blast: ['fire', '#fff0b0', '#ffc060', '70,64,60', '#221c18'], meteor: ['fire', '#ffe080', '#ff5a1e', '40,30,28', '#160e0a'], vent: ['fire', '#ffd060', '#ff6a1e', '50,36,30', '#1a100c'],
    slam: ['slam', '#e8dcc0', '#d8c8a0', '150,134,110', '#3a3024'], frost: ['frost', '#ffffff', '#a8e4ff', '220,238,250', '#cfeaf8'], blizzard: ['frost', '#ffffff', '#c8ecff', '225,240,252', '#d8eefa'],
    roots: ['roots', '#b8e080', '#7fbf50', '90,120,60', '#34481e'], holy: ['holy', '#ffffff', '#fff0a0', '255,246,200', null], gold: ['holy', '#fff6c8', '#ffc83c', '255,214,110', null], grave: ['grave', '#c8c8d8', '#9a9ab0', '60,60,72', '#1e1e26'],
    vortex: ['void', '#e0c0ff', '#a060e0', '70,30,110', '#1c0c2c'], rift: ['void', '#e0c0ff', '#8a40d0', '60,20,100', '#180828'], acid: ['splash', '#e8ff90', '#b8e040', '150,200,60', '#4a5a14'],
    gas: ['splash', '#d8f080', '#a8c850', '150,185,60', null], mire: ['splash', '#c8d890', '#7a8a3a', '90,100,50', '#3a4220'],
    rocket: ['fire', '#fff0b0', '#ff7a30', '80,70,64', '#221c18'], dream: ['void', '#e8dcff', '#8a70e0', '60,40,110', null],
    arrows: ['slam', '#f0e4c8', '#c8b890', '150,134,110', null], star: ['holy', '#ffffff', '#b8b0ff', '200,190,255', null], web: ['web', '#ffffff', '#e8e8f0', '230,230,240', null], time: ['time', '#d8fffa', '#7fe6dc', '120,230,220', null],
    // the six lands that strike with their own things: spores, grass fire, old wards, sinkholes, lightning, glamours
    spores: ['spore', '#f0e0ff', '#c890f0', '160,110,190', null], grassfire: ['grass', '#ffe080', '#ff7a20', '74,62,50', '#2a1e0e'], wards: ['ward', '#e8fffc', '#7ff0e8', '110,120,120', null],
    sinkhole: ['sink', '#f4e2b0', '#8a6430', '170,134,82', null], lightning: ['storm', '#ffffff', '#cfe2ff', '120,130,150', '#18181e'], glamour: ['glamour', '#fff4fe', '#ff9ae0', '255,200,240', null],
  };

  // ---------------- soft pictures ----------------
  // A glow, a white-hot glow and a puff of smoke are each painted once per colour into a small picture and set down from it:
  // an edge that falls away softly, for the cost of stamping a picture. kind: 0 a glow, 1 one with a white-hot middle,
  // 2 a puff, lighter on the side the sun is and darker away from it.
  const SPR = {}; let SPRN = 0;
  function rgbOf(c) {
    const c0 = c.charCodeAt(0);
    if (c0 === 35) return c.length === 7 ? hexRgb(c) : c.length === 4 ? hexRgb('#' + c[1] + c[1] + c[2] + c[2] + c[3] + c[3]) : null;
    if (c0 === 114) { const m = c.match(/\d+/g); return m && m.length >= 3 ? m[0] + ',' + m[1] + ',' + m[2] : null; }
    // an hsl() colour (the rainbow sparks off a prism bolt): turned into its red, green and blue. Passed on as it was,
    // it made a colour no canvas can read, and the error stopped every picture after it: the game froze wherever a
    // prism bolt flew, as in the Glass Garden (user, 2026-12-19)
    if (c0 === 104) {
      const m = c.match(/-?[\d.]+/g); if (!m || m.length < 3) return null;
      const h = ((+m[0] % 360) + 360) % 360 / 60, sa = Math.min(1, +m[1] / 100), l = Math.min(1, +m[2] / 100), ch = (1 - Math.abs(2 * l - 1)) * sa, x = ch * (1 - Math.abs(h % 2 - 1)), b = l - ch / 2;
      const p = h < 1 ? [ch, x, 0] : h < 2 ? [x, ch, 0] : h < 3 ? [0, ch, x] : h < 4 ? [0, x, ch] : h < 5 ? [x, 0, ch] : [ch, 0, x];
      return Math.round((p[0] + b) * 255) + ',' + Math.round((p[1] + b) * 255) + ',' + Math.round((p[2] + b) * 255);
    }
    return /^\d+\s*,\s*\d+\s*,\s*\d+$/.test(c) ? c : null;      // only "r,g,b" itself: anything else is drawn without a soft picture
  }
  function sprite(col, kind) {
    const key = kind + col; let s = SPR[key];
    if (s !== undefined) return s;
    s = null; const c = typeof document !== 'undefined' ? rgbOf(col) : null;
    if (c) {
      if (SPRN++ > 240) { for (const k in SPR) delete SPR[k]; SPRN = 0; }
      s = document.createElement('canvas'); s.width = s.height = 64; const g = s.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
      if (kind === 1) { gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.16, 'rgba(255,255,255,0.95)'); gr.addColorStop(0.36, 'rgba(' + c + ',0.92)'); gr.addColorStop(0.66, 'rgba(' + c + ',0.36)'); gr.addColorStop(1, 'rgba(' + c + ',0)'); }
      else if (kind === 2) { gr.addColorStop(0, 'rgba(' + c + ',1)'); gr.addColorStop(0.5, 'rgba(' + c + ',0.86)'); gr.addColorStop(0.8, 'rgba(' + c + ',0.34)'); gr.addColorStop(1, 'rgba(' + c + ',0)'); }
      else { gr.addColorStop(0, 'rgba(' + c + ',1)'); gr.addColorStop(0.34, 'rgba(' + c + ',0.6)'); gr.addColorStop(0.7, 'rgba(' + c + ',0.18)'); gr.addColorStop(1, 'rgba(' + c + ',0)'); }
      g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
      if (kind === 2) { g.globalCompositeOperation = 'source-atop'; const l = g.createLinearGradient(14, 8, 50, 56); l.addColorStop(0, 'rgba(255,250,235,0.3)'); l.addColorStop(0.48, 'rgba(255,250,235,0)'); l.addColorStop(0.52, 'rgba(10,8,20,0)'); l.addColorStop(1, 'rgba(10,8,20,0.36)'); g.fillStyle = l; g.fillRect(0, 0, 64, 64); }
    }
    return (SPR[key] = s);
  }
  // r is how far the picture reaches (its glow has all but gone well inside that); sq flattens it
  function spr(ctx, x, y, r, col, a, kind, sq) {
    if (!(r > 0.3) || !(a > 0.004)) return;
    const s = sprite(col, kind || 0), ry = r * (sq || 1);
    ctx.globalAlpha = a > 1 ? 1 : a;
    if (s) ctx.drawImage(s, x - r, y - ry, r * 2, ry * 2);
    else { const c0 = col.charCodeAt(0); ctx.fillStyle = c0 === 35 || c0 === 114 || c0 === 104 ? col : 'rgb(' + col + ')'; ctx.globalAlpha *= 0.7; ctx.beginPath(); ctx.ellipse(x, y, r * 0.66, ry * 0.66, 0, 0, TAU); ctx.fill(); }
    ctx.globalAlpha = 1;
  }

  // ---------------- making particles ----------------
  let P = null, LR = null;
  function add(o) { o.max = o.life; P.push(o); return o; }
  function hexRgb(h) { const n = parseInt(h.slice(1), 16); return ((n >> 16) & 255) + ',' + ((n >> 8) & 255) + ',' + (n & 255); }
  function burst(n, x, y, s0, s1, fn) { for (let i = 0; i < n; i++) { const a = rnd() * TAU, s = s0 + rnd() * (s1 - s0); fn(Math.cos(a) * s, Math.sin(a) * s, a, i); } }

  function boom(R, x, y, r, kind) {
    const B = BOOM[kind] || BOOM.blast, st = B[0], n = Math.max(4, Math.min(16, Math.round(r / 10.5))), big = r > 120;      // blasts are half as big again as the bodies: so are these marks
    if (big) R.shake = Math.max(R.shake, Math.min(10, r / 21));
    if (kind === 'blizzard' || kind === 'vent') burst(kind === 'vent' ? 8 : 12, x, y, r * 0.6, r * 1.6, function (vx, vy) { add({ k: 'debris', x, y, vx, vy, h: 3, vh: 110 + rnd() * 140, life: 1, c: kind === 'vent' ? (rnd() < 0.4 ? '#ff7a20' : '#2a1c18') : '#f4f9fc', s: 2.6 + rnd() * 3 }); });
    if (B[4]) add({ k: 'scorch', g: 1, x, y, r: r * 0.8, life: 6, c: B[4], seed: rnd() * 100 });
    if (st === 'void') {
      add({ k: 'ring', x, y, r0: r * 1.15, r1: 6, life: 0.32, c: B[2], w: 4 }); add({ k: 'flash', x, y, r: r * 0.5, life: 0.4, c: '#12041c', grow: -0.6 });
      for (let i = 0; i < 3; i++) add({ k: 'swirl', x, y, r: r * (0.9 - i * 0.22), life: 0.5, c: i % 2 ? B[1] : B[2], spin: 9 + i * 3, ph: i * 2.1 });
      add({ k: 'shock', x, y, r0: 6, r1: r, life: 0.34, delay: 0.24, c: B[1], w: 5 });
      burst(n, x, y, 0, 0, function (vx, vy, a) { add({ k: 'dot', x: x + Math.cos(a) * r, y: y + Math.sin(a) * r, vx: -Math.cos(a) * r * 3.4, vy: -Math.sin(a) * r * 3.4, life: 0.3, c: B[1], r: 2.4 }); });
      return;
    }
    if (st === 'sink') {                // the dust devil bores down: the sand caves in and runs inward, then coughs up a cloud of dust
      add({ k: 'scorch', g: 1, x, y, r: r * 0.7, life: 3, c: '#6a4e26', seed: rnd() * 100 });        // churned sand, soon smoothed over
      add({ k: 'ring', x, y, r0: r * 1.1, r1: 6, life: 0.5, c: B[2], w: 5 }); add({ k: 'flash', x, y, r: r * 0.45, life: 0.55, c: '#3a2810', grow: -0.5 });
      for (let i = 0; i < 3; i++) add({ k: 'swirl', x, y, r: r * (0.95 - i * 0.22), life: 0.6, c: i % 2 ? B[1] : B[2], spin: -(8 + i * 3), ph: i * 2.1 });
      burst(n + 4, x, y, 0, 0, function (vx, vy, a) { const d = r * (0.8 + rnd() * 0.4); add({ k: 'dot', x: x + Math.cos(a) * d, y: y + Math.sin(a) * d * 0.8, vx: -Math.cos(a) * d * 3, vy: -Math.sin(a) * d * 2.4, life: 0.35, c: rnd() < 0.5 ? B[1] : B[2], r: 2 }); });
      burst(Math.ceil(n * 0.8), x, y, 0, 0, function (vx, vy, a) { const d = r * (0.6 + rnd() * 0.4); add({ k: 'debris', x: x + Math.cos(a) * d, y: y + Math.sin(a) * d * 0.8, vx: -Math.cos(a) * d * 1.6, vy: -Math.sin(a) * d * 1.3, h: 2, vh: 50 + rnd() * 60, life: 0.6, c: rnd() < 0.5 ? '#c8a460' : '#8a6a38', s: 2 + rnd() * 2 }); });
      add({ k: 'shock', x, y, r0: 6, r1: r * 0.8, life: 0.4, delay: 0.3, c: B[1], w: 4 });
      burst(Math.ceil(n * 0.8), x, y, r * 0.2, r * 0.7, function (vx, vy) { add({ k: 'smoke', x: x + vx * 0.2, y: y + vy * 0.2, vx: vx * 0.5, vy: vy * 0.4 - 20, life: 1 + rnd() * 0.5, r: r * (0.16 + rnd() * 0.12), c: B[3], a: 0.5, delay: 0.3 }); });
      return;
    }
    add({ k: 'flash', x, y, r: r * (st === 'holy' ? 0.9 : 0.7), life: st === 'fire' ? 0.22 : 0.28, c: B[1], grow: 0.5 });
    add({ k: 'shock', x, y, r0: r * 0.25, r1: r, life: 0.36, c: B[2], w: st === 'slam' ? 7 : st === 'spore' ? 2.5 : 5, fill: st === 'fire' || st === 'frost' || st === 'grass' ? 0.22 : 0.1 });
    if (st === 'fire') {
      add({ k: 'flash', x, y, r: r * 0.4, life: 0.14, c: '#ffffff', grow: 0.2 });
      burst(n, x, y, r * 0.5, r * 2.2, function (vx, vy) { add({ k: 'flame', x: x + vx * 0.06, y: y + vy * 0.06, vx, vy: vy - 20, life: 0.3 + rnd() * 0.3, r: r * (0.16 + rnd() * 0.14) }); });
      burst(Math.ceil(n / 2), x, y, r * 0.3, r * 0.9, function (vx, vy) { add({ k: 'smoke', x: x + vx * 0.2, y: y + vy * 0.2, vx: vx * 0.4, vy: vy * 0.4 - 26, life: 0.8 + rnd() * 0.6, r: r * (0.18 + rnd() * 0.16), c: B[3], a: 0.5, delay: 0.1 }); });
      burst(n, x, y, r * 1.2, r * 3.4, function (vx, vy) { add({ k: 'dot', x, y, vx, vy, life: 0.4 + rnd() * 0.4, c: rnd() < 0.5 ? '#ffd060' : '#ff8a30', r: 1.6 + rnd() * 1.4 }); });
      if (big) burst(6, x, y, r * 0.8, r * 1.8, function (vx, vy) { add({ k: 'debris', x, y, vx, vy, h: 2, vh: 90 + rnd() * 110, life: 0.9, c: '#3a302a', s: 2.4 + rnd() * 2.4 }); });
      if (kind === 'rocket') burst(5, x, y, r * 0.8, r * 2, function (vx, vy) { add({ k: 'dot', x, y, vx, vy, life: 0.5, c: rnd() < 0.5 ? '#e0b050' : '#b8402a', r: 1.4 }); });      // shreds of its paper
    } else if (st === 'slam' && kind === 'arrows') {      // a flight of arrows comes down: streaks from above, shafts standing in the ground
      for (let i = 0; i < 9; i++) { const a = rnd() * TAU, d = Math.sqrt(rnd()) * r * 0.9; add({ k: 'streak', x: x + Math.cos(a) * d, y: y + Math.sin(a) * d - 70, vy: 420, len: 16, life: 0.17, c: '#f0e4c8' }); add({ k: 'debris', x: x + Math.cos(a) * d, y: y + Math.sin(a) * d, vx: 0, vy: 0, h: 0, vh: 0, life: 1.2, c: '#8a6a44', s: 1.6, bone: 1, delay: 0.16 }); }
      burst(6, x, y, 20, 60, function (vx, vy) { add({ k: 'smoke', x, y, vx, vy: vy * 0.5, life: 0.4, r: 5, c: '170,150,120', a: 0.35, delay: 0.16 }); });
    } else if (st === 'slam') {
      add({ k: 'cracks', g: 1, x, y, r: r * 0.9, life: 5, seed: rnd() * 100 });
      burst(n, x, y, r * 0.8, r * 1.8, function (vx, vy) { add({ k: 'smoke', x: x + vx * 0.25, y: y + vy * 0.25, vx: vx * 0.5, vy: vy * 0.5, life: 0.5 + rnd() * 0.4, r: r * (0.14 + rnd() * 0.12), c: B[3], a: 0.5 }); });
      burst(Math.ceil(n * 0.7), x, y, r * 0.8, r * 2, function (vx, vy) { add({ k: 'debris', x, y, vx, vy, h: 2, vh: 80 + rnd() * 120, life: 0.8, c: rnd() < 0.5 ? '#8a7c66' : '#5e5446', s: 2 + rnd() * 2.6 }); });
    } else if (st === 'frost') {
      burst(n, x, y, r * 1.4, r * 3.2, function (vx, vy, a) { add({ k: 'shard', x, y, vx, vy, rot: a, spin: 0, life: 0.34 + rnd() * 0.2, c: rnd() < 0.5 ? '#ffffff' : '#a8e4ff', s: 6 + rnd() * 7 }); });
      burst(Math.ceil(n / 2), x, y, r * 0.3, r, function (vx, vy) { add({ k: 'smoke', x: x + vx * 0.2, y: y + vy * 0.2, vx: vx * 0.5, vy: vy * 0.5, life: 0.7 + rnd() * 0.4, r: r * (0.2 + rnd() * 0.14), c: B[3], a: 0.4 }); });
      burst(n, x, y, r * 0.5, r * 1.6, function (vx, vy) { add({ k: 'sparkle', x: x + vx * 0.3, y: y + vy * 0.3, vx: vx * 0.2, vy: vy * 0.2, life: 0.5 + rnd() * 0.5, c: '#ffffff', s: 3 + rnd() * 3 }); });
    } else if (st === 'roots') {
      for (let i = 0; i < n; i++) { const a = i * TAU / n + rnd() * 0.4; add({ k: 'tendril', x, y, ang: a, len: r * (0.7 + rnd() * 0.35), life: 0.6 + rnd() * 0.2, c: i % 2 ? '#5a9a3a' : '#7fbf50', curl: (rnd() - 0.5) * 1.6 }); }
      burst(n, x, y, r * 0.8, r * 2, function (vx, vy, a) { add({ k: 'shard', x, y, vx, vy, rot: a, spin: 8, life: 0.5, c: '#8ac850', s: 4 + rnd() * 3 }); });
    } else if (st === 'holy' && kind === 'star') {      // a falling star: a streak of pale violet from on high, and a burst of motes
      add({ k: 'streak', x: x + 30, y: y - 130, vy: 900, len: 60, life: 0.14, c: '#e8e4ff' });
      burst(8, x, y, r * 0.8, r * 2.4, function (vx, vy) { add({ k: 'sparkle', x, y, vx, vy, life: 0.5 + rnd() * 0.3, c: rnd() < 0.5 ? '#ffffff' : '#b8b0ff', s: 3 }); });
    } else if (st === 'holy') {
      add({ k: 'pillar', x, y, w: r * 0.9, h: 220, life: 0.5, c: '255,244,190' }); add({ k: 'rays', x, y, r: r * 1.2, n: 10, life: 0.5, c: '#fff6c0', spin: 0.6 });
      burst(n, x, y, r * 0.2, r, function (vx, vy) { add({ k: 'sparkle', x: x + vx, y: y + vy * 0.9, vx: 0, vy: -30 - rnd() * 40, life: 0.6 + rnd() * 0.5, c: '#fff6c0', s: 3 + rnd() * 4 }); });
    } else if (st === 'grave') {
      burst(n, x, y, r * 0.3, r, function (vx, vy) { add({ k: 'smoke', x: x + vx * 0.3, y: y + vy * 0.3, vx: vx * 0.3, vy: vy * 0.3 - 16, life: 0.8 + rnd() * 0.5, r: r * (0.2 + rnd() * 0.14), c: B[3], a: 0.55 }); });
      burst(Math.ceil(n * 0.7), x, y, r * 0.8, r * 2, function (vx, vy) { add({ k: 'debris', x, y, vx, vy, h: 2, vh: 90 + rnd() * 100, life: 0.8, c: rnd() < 0.6 ? '#dcd8c4' : '#3a3a44', s: 2 + rnd() * 2.2, bone: 1 }); });
    } else if (st === 'splash') {
      burst(n + 4, x, y, r * 0.8, r * 2.4, function (vx, vy) { add({ k: 'debris', x, y, vx, vy, h: 2, vh: 70 + rnd() * 120, life: 0.7, c: B[2], s: 1.8 + rnd() * 2, drop: 1 }); });
      burst(Math.ceil(n / 2), x, y, r * 0.2, r * 0.8, function (vx, vy) { add({ k: 'smoke', x: x + vx * 0.4, y: y + vy * 0.4, vx: vx * 0.3, vy: vy * 0.3 - 12, life: 1 + rnd() * 0.6, r: r * (0.2 + rnd() * 0.16), c: B[3], a: 0.4 }); });
    } else if (st === 'web') {
      for (let i = 0; i < n; i++) { const a = i * TAU / n + rnd() * 0.3; add({ k: 'tendril', x, y, ang: a, len: r * (0.8 + rnd() * 0.3), life: 0.7, c: '#f0f0f8', curl: 0, thin: 1 }); }
      add({ k: 'shock', x, y, r0: r * 0.2, r1: r * 0.55, life: 0.6, c: '#f0f0f8', w: 1.4 });
    } else if (st === 'time') {
      for (let i = 0; i < 3; i++) add({ k: 'shock', x, y, r0: 4, r1: r * (1 - i * 0.25), life: 0.5, delay: i * 0.1, c: B[2], w: 2.4 });
      add({ k: 'swirl', x, y, r: r * 0.7, life: 0.6, c: B[1], spin: -5, ph: 0 });
    } else if (st === 'spore') {         // the puffball splits: a soft cloud of spores rolls out and hangs a moment, motes glinting in it
      burst(n + 2, x, y, r * 0.5, r * 1.4, function (vx, vy) { add({ k: 'smoke', x: x + vx * 0.15, y: y + vy * 0.12, vx: vx * 0.6, vy: vy * 0.45 - 8, life: 1.1 + rnd() * 0.6, r: r * (0.2 + rnd() * 0.14), c: rnd() < 0.5 ? B[3] : '206,170,226', a: 0.42 }); });
      burst(n + 6, x, y, r * 0.3, r * 1.3, function (vx, vy, a, i) { add({ k: 'sparkle', x: x + vx * 0.4, y: y + vy * 0.3, vx: vx * 0.25, vy: vy * 0.2 - 12 - rnd() * 14, life: 0.8 + rnd() * 0.6, c: i % 2 ? '#f0d8ff' : '#d8a8ff', s: 1.8 + rnd() * 1.6, plus: 1 }); });
      burst(6, x, y, r * 0.6, r * 1.5, function (vx, vy) { add({ k: 'debris', x, y, vx, vy, h: 3, vh: 70 + rnd() * 90, life: 0.7, c: rnd() < 0.5 ? '#c4a8c8' : '#7a5a80', s: 1.8 + rnd() * 1.6 }); });
      add({ k: 'swirl', x, y, r: r * 0.75, life: 0.8, c: 'rgba(220,180,255,0.7)', spin: 2.5, ph: rnd() * 3 });
    } else if (st === 'grass') {         // the blazing tangle bursts and the dry grass round it goes up in a ring of fire
      for (let i = 0; i < n + 8; i++) { const a = i * TAU / (n + 8) + rnd() * 0.25, d = r * (0.3 + rnd() * 0.2); add({ k: 'flame', x: x + Math.cos(a) * d, y: y + Math.sin(a) * d * 0.8, vx: Math.cos(a) * r * 2.6, vy: Math.sin(a) * r * 2.1 - 14, life: 0.5 + rnd() * 0.35, r: r * (0.07 + rnd() * 0.05) }); }
      burst(Math.ceil(n * 0.8), x, y, r * 0.1, r * 0.7, function (vx, vy) { add({ k: 'flame', x: x + vx * 0.6, y: y + vy * 0.5, vx: vx * 0.15, vy: -40 - rnd() * 30, life: 0.5 + rnd() * 0.3, r: r * (0.06 + rnd() * 0.05), delay: 0.1 + rnd() * 0.2 }); });
      burst(Math.ceil(n * 0.7), x, y, r * 0.2, r * 0.8, function (vx, vy) { add({ k: 'smoke', x: x + vx * 0.3, y: y + vy * 0.3, vx: vx * 0.3, vy: vy * 0.3 - 30, life: 1 + rnd() * 0.6, r: r * (0.16 + rnd() * 0.12), c: B[3], a: 0.45, delay: 0.15 }); });
      burst(n + 6, x, y, r * 0.6, r * 2.4, function (vx, vy) { add({ k: 'dot', x, y: y - 4, vx, vy: vy - 60, life: 0.6 + rnd() * 0.6, c: rnd() < 0.5 ? '#ffd060' : '#ff8a30', r: 1.4 + rnd() * 1.2 }); });
      burst(8, x, y, r * 0.5, r * 1.6, function (vx, vy) { add({ k: 'debris', x, y, vx, vy, h: 3, vh: 80 + rnd() * 110, life: 0.8, c: rnd() < 0.5 ? '#d8a850' : '#5a4020', s: 1.6 + rnd() * 1.6, bone: 1 }); });   // burning straws
    } else if (st === 'ward') {          // the ward-stone shatters and its old charge leaps out: a flaring square sigil, short arcs, rune-light rising
      add({ k: 'hexfx', x, y, r0: r * 0.15, r1: r * 0.95, life: 0.5, c: B[2], sides: 4 }); add({ k: 'hexfx', x, y, r0: r * 0.1, r1: r * 0.7, life: 0.45, delay: 0.06, c: '#e8fffc', sides: 4 });
      add({ k: 'cracks', g: 1, x, y, r: r * 0.7, life: 2.5, seed: rnd() * 100 });
      burst(Math.ceil(n * 0.9), x, y, r * 0.8, r * 2, function (vx, vy) { add({ k: 'debris', x, y, vx, vy, h: 3, vh: 90 + rnd() * 110, life: 0.8, c: rnd() < 0.5 ? '#8a877c' : '#5e5c54', s: 2 + rnd() * 2.2 }); });
      for (let i = 0; i < 6; i++) { const a = i * TAU / 6 + rnd() * 0.5, d = r * (0.55 + rnd() * 0.35), pts = []; for (let j = 0; j < 3; j++) pts.push((rnd() - 0.5) * 10, (rnd() - 0.5) * 10); add({ k: 'boltfx', x, y: y - 2, x2: x + Math.cos(a) * d, y2: y + Math.sin(a) * d * 0.8, pts, life: 0.22, delay: rnd() * 0.08, c: B[2] }); }
      burst(n, x, y, r * 0.2, r * 0.9, function (vx, vy) { add({ k: 'sparkle', x: x + vx * 0.6, y: y + vy * 0.5, vx: 0, vy: -24 - rnd() * 30, life: 0.6 + rnd() * 0.4, c: rnd() < 0.5 ? '#9ff8ee' : '#ffffff', s: 2.6 + rnd() * 2.4, plus: 1 }); });
    } else if (st === 'storm') {         // as it touches down the sky answers: a great bolt to the spot, and the charge runs out over the ground
      const top = Math.min((R.camY || 0) - 30, y - 240), p1 = [], p2 = [];
      for (let j = 1; j < 10; j++) p1.push((rnd() - 0.5) * 34, (rnd() - 0.5) * 18);
      for (let j = 1; j < 6; j++) p2.push((rnd() - 0.5) * 26, (rnd() - 0.5) * 14);
      add({ k: 'boltfx', x: x + (rnd() - 0.5) * 120, y: top, x2: x, y2: y, pts: p1, life: 0.34, c: B[2] });
      add({ k: 'boltfx', x: x + (rnd() - 0.5) * 160, y: top + 40, x2: x + (rnd() - 0.5) * 20, y2: y, pts: p2, life: 0.26, delay: 0.07, c: '#e8f2ff' });
      add({ k: 'flash', x, y, r: r * 0.5, life: 0.16, c: '#ffffff', grow: 1.2 });
      for (let i = 0; i < 6; i++) { const a = i * TAU / 6 + rnd() * 0.6, d = r * (0.6 + rnd() * 0.4), pts = []; for (let j = 0; j < 3; j++) pts.push((rnd() - 0.5) * 12, (rnd() - 0.5) * 8); add({ k: 'boltfx', x, y, x2: x + Math.cos(a) * d, y2: y + Math.sin(a) * d * 0.8, pts, life: 0.2, delay: 0.03 + rnd() * 0.06, c: B[2] }); }
      burst(n + 4, x, y, r * 1.4, r * 3.6, function (vx, vy) { add({ k: 'dot', x, y, vx, vy, life: 0.3 + rnd() * 0.2, c: rnd() < 0.5 ? '#ffffff' : '#cfe2ff', r: 1.5 }); });
      burst(6, x, y, r * 0.6, r * 1.6, function (vx, vy) { add({ k: 'debris', x, y, vx, vy, h: 2, vh: 90 + rnd() * 100, life: 0.8, c: rnd() < 0.5 ? '#6a6c78' : '#3e4048', s: 1.8 + rnd() * 2 }); });
      burst(Math.ceil(n / 2), x, y, r * 0.2, r * 0.7, function (vx, vy) { add({ k: 'smoke', x: x + vx * 0.2, y: y + vy * 0.2, vx: vx * 0.4, vy: vy * 0.4 - 20, life: 0.8 + rnd() * 0.4, r: r * (0.16 + rnd() * 0.12), c: B[3], a: 0.4, delay: 0.12 }); });
      R.shake = Math.max(R.shake || 0, 6);
    } else if (st === 'glamour') {       // the moth bursts into a glamour: rings of shifting colour, a flare of light, glittering scales and petals
      const cols = ['#ff9ae0', '#8ff0e4', '#ffe890', '#c8a8ff'];
      for (let i = 0; i < 3; i++) add({ k: 'shock', x, y, r0: r * 0.15, r1: r * (1 - i * 0.18), life: 0.5, delay: 0.05 + i * 0.09, c: cols[i], w: 3 });
      add({ k: 'rays', x, y, r: r * 1.05, n: 12, life: 0.55, c: '#ffe0f8', spin: 1.4 });
      burst(n + 4, x, y, r * 0.8, r * 2.2, function (vx, vy, a, i) { add({ k: 'shard', x, y, vx, vy: vy * 0.8, rot: a, spin: (rnd() - 0.5) * 14, life: 0.6 + rnd() * 0.3, c: i % 3 ? '#ffc8ec' : '#ffffff', s: 4 + rnd() * 3 }); });
      burst(n, x, y, r * 0.2, r * 0.9, function (vx, vy, a, i) { add({ k: 'sparkle', x: x + vx * 0.6, y: y + vy * 0.5, vx: vx * 0.1, vy: -20 - rnd() * 30, life: 0.7 + rnd() * 0.5, c: cols[i % 4], s: 3 + rnd() * 3 }); });
      add({ k: 'swirl', x, y, r: r * 0.6, life: 0.6, c: '#ffd8f4', spin: 6, ph: rnd() * 3 });
    }
  }

  // ---------------- items from the satchel: each one looks like what it does ----------------
  function squadOf(R) { const us = R.game && R.game.sim ? R.game.sim.units : [], o = []; for (let i = 0; i < us.length; i++) if (us[i].team === 0 && !us[i].dead) o.push(us[i]); return o; }
  function foesOf(R) { const us = R.game && R.game.sim ? R.game.sim.units : [], o = []; for (let i = 0; i < us.length; i++) if (us[i].team === 1 && !us[i].dead && us[i].inF !== false) o.push(us[i]); return o; }
  function sparkles(u, n, c, plus) { for (let i = 0; i < n; i++) add({ k: 'sparkle', x: u.x + (rnd() - 0.5) * u.r * 2.2, y: u.y + (rnd() - 0.5) * u.r * 1.6, vx: 0, vy: -30 - rnd() * 40, life: 0.6 + rnd() * 0.5, delay: rnd() * 0.25, c, s: 3 + rnd() * 3, plus }); }
  function horn(x, y, c) { for (let i = 0; i < 4; i++) add({ k: 'arcwave', x, y, ang: -Math.PI / 2, arc: 1.1, r0: 20, r1: 150 + i * 50, life: 0.7, delay: i * 0.1, c, w: 4 }); }
  function item(R, e) {
    const k = e.k, x = e.x, y = e.y + 20, S = squadOf(R), F = foesOf(R);
    const wave = function (c, r) { add({ k: 'shock', x, y, r0: 16, r1: r || 230, life: 0.7, c, w: 4, fill: 0.06 }); };
    const dl = function (u) { return Math.min(0.5, Math.hypot(u.x - x, u.y - y) / 700); };
    switch (k) {
      case 'sip':
        for (const u of S) { if (e.one && u.id !== e.one) continue; add({ k: 'pillar', x: u.x, y: u.y, w: u.r * 1.8, h: 70, life: 0.6, c: '125,250,138' }); sparkles(u, 5, '#9dfaa8', 1); }
        break;
      case 'draught':
        wave('#7dfa8a'); add({ k: 'flash', x, y, r: 60, life: 0.4, c: '#7dfa8a', grow: 1.2 });
        for (const u of S) { add({ k: 'pillar', x: u.x, y: u.y, w: u.r * 1.8, h: 70, life: 0.6, delay: dl(u), c: '125,250,138' }); sparkles(u, 4, '#9dfaa8', 1); }
        break;
      case 'warhorn':
        horn(x, y, '#ffb040');
        for (const u of S) { for (let i = 0; i < 2; i++) add({ k: 'chev', x: u.x, y: u.y - u.r - i * 7, vy: -44, life: 0.6, delay: dl(u) + i * 0.08, c: '#ffb040', s: 6 }); add({ k: 'flash', x: u.x, y: u.y, r: u.r * 1.6, life: 0.3, delay: dl(u), c: '#ffb040', grow: 0.5 }); }
        break;
      case 'ironbark':
        wave('#8ce696', 200);
        for (const u of S) { add({ k: 'pillar', x: u.x, y: u.y, w: u.r * 1.4, h: 46, life: 0.8, delay: dl(u), c: '140,230,150' }); sparkles(u, 3, '#b8f5c0', 1); }
        break;
      case 'tonic':
        for (const u of S) { if (e.one && u.id !== e.one) continue; add({ k: 'pillar', x: u.x, y: u.y, w: u.r * 1.4, h: 46, life: 0.8, c: '140,230,150' }); sparkles(u, 4, '#b8f5c0', 1); }
        break;
      case 'quickoil':
        wave('#fff08c', 200);
        for (const u of S) { for (let i = 0; i < 4; i++) add({ k: 'streak', x: u.x + (rnd() - 0.5) * u.r * 2, y: u.y + u.r, len: 16 + rnd() * 18, vy: -160 - rnd() * 80, life: 0.35, delay: dl(u) + rnd() * 0.2, c: '#fff08c' }); }
        break;
      case 'aegis':
        wave('#bfe4ff', 200);
        for (const u of S) { add({ k: 'shock', x: u.x, y: u.y, r0: u.r + 30, r1: u.r + 6, life: 0.4, delay: dl(u), c: '#bfe4ff', w: 3, fill: 0.14 }); add({ k: 'flash', x: u.x, y: u.y, r: u.r + 6, life: 0.4, delay: dl(u) + 0.25, c: '#dff2ff', grow: 0.2 }); sparkles(u, 2, '#dff2ff'); }
        break;
      case 'bloodwine':
        wave('#ff6a7a', 200);
        for (const u of S) { add({ k: 'flash', x: u.x, y: u.y, r: u.r * 1.5, life: 0.35, delay: dl(u), c: '#c8203a', grow: 0.4 }); for (let i = 0; i < 4; i++) { const a = rnd() * TAU; add({ k: 'debris', x: u.x, y: u.y, vx: Math.cos(a) * 30, vy: Math.sin(a) * 30, h: 4, vh: 90 + rnd() * 60, life: 0.6, delay: dl(u), c: '#d8283e', s: 1.8, drop: 1 }); } }
        break;
      case 'berserk':
        wave('#ff5030'); R.shake = Math.max(R.shake, 5);
        for (const u of S) { add({ k: 'rays', x: u.x, y: u.y, r: u.r + 18, n: 7, life: 0.4, delay: dl(u), c: '#ff5030', spin: 2 }); for (let i = 0; i < 3; i++) add({ k: 'flame', x: u.x + (rnd() - 0.5) * u.r, y: u.y, vx: (rnd() - 0.5) * 40, vy: -70 - rnd() * 50, life: 0.4 + rnd() * 0.2, delay: dl(u), r: 5 + rnd() * 3 }); }
        break;
      case 'banner':
        add({ k: 'bannerfx', x, y: y - 10, life: 6, c: '#a8f0a0' }); wave('#a8f0a0'); add({ k: 'shock', x, y, r0: 16, r1: 230, life: 0.7, delay: 0.15, c: '#ffffff', w: 2 });
        for (const u of S) sparkles(u, 3, '#d8ffd0');
        break;
      case 'salts':
        wave('#fff6c0', 200); for (let i = 0; i < 10; i++) add({ k: 'smoke', x: x + (rnd() - 0.5) * 120, y: y + (rnd() - 0.5) * 100, vx: 0, vy: -30 - rnd() * 20, life: 0.9 + rnd() * 0.5, r: 8 + rnd() * 6, c: '255,250,225', a: 0.4, delay: rnd() * 0.2 });
        break;
      case 'hounds':
        horn(x, y, '#cfa070');
        for (let i = 0; i < 4; i++) { const hx = x + (i - 1.5) * 36, hy = y - 74 - (i % 2) * 16; burst(5, hx, hy, 20, 60, function (vx, vy) { add({ k: 'smoke', x: hx, y: hy, vx, vy: vy * 0.6, life: 0.5 + rnd() * 0.3, delay: 0.1 + i * 0.06, r: 6 + rnd() * 5, c: '190,170,140', a: 0.5 }); }); }
        break;
      case 'fireflask':
        wave('#ff8a30', 200);
        for (const u of S) { add({ k: 'flash', x: u.x, y: u.y, r: u.r * 1.6, life: 0.4, delay: dl(u), c: '#ff8a30', grow: 0.5 }); sparkles(u, 4, '#ffc070', 1); }
        break;
      case 'frostbomb':
        wave('#a8e4ff', 200);
        for (const u of S) { add({ k: 'shock', x: u.x, y: u.y, r0: u.r + 24, r1: u.r + 4, life: 0.45, delay: dl(u), c: '#a8e4ff', w: 3, fill: 0.14 }); sparkles(u, 4, '#e4f6ff', 1); }
        break;
      case 'thunder': {
        const n = Math.min(F.length, 14), top = R.camY - 30;
        for (let i = 0; i < n; i++) {
          const t = F[i], sx = t.x + (rnd() - 0.5) * 120, pts = [], m = 10; for (let j = 1; j < m; j++) pts.push((rnd() - 0.5) * 34, (rnd() - 0.5) * 20);
          add({ k: 'boltfx', x: sx, y: top, x2: t.x, y2: t.y, pts, life: 0.32, delay: i * 0.035, c: '#fff0a0' }); add({ k: 'flash', x: t.x, y: t.y, r: t.r * 2.4, life: 0.25, delay: i * 0.035, c: '#fffbe0', grow: 0.6 });
          add({ k: 'shock', x: t.x, y: t.y, r0: 4, r1: t.r + 26, life: 0.35, delay: i * 0.035, c: '#fff0a0', w: 3 }); add({ k: 'scorch', g: 1, x: t.x, y: t.y, r: t.r * 1.3, life: 4, delay: i * 0.035, c: '#1e1a12', seed: rnd() * 100 });
        }
        R.shake = Math.max(R.shake, 8);
        break;
      }
      case 'holywater': {
        wave('#bfe4ff'); burst(22, x, y, 120, 420, function (vx, vy) { add({ k: 'debris', x, y, vx, vy: vy - 60, h: 6, vh: 120 + rnd() * 120, life: 0.9, c: rnd() < 0.5 ? '#dff2ff' : '#9fd0ff', s: 2, drop: 1 }); });
        let n = 0; for (const t of F) { const tg = t.def && t.def.tags ? t.def.tags : []; if (tg.indexOf('undead') < 0 && tg.indexOf('demon') < 0) continue; if (++n > 14) break; add({ k: 'pillar', x: t.x, y: t.y, w: t.r * 2.2, h: 200, life: 0.6, delay: 0.25, c: '255,246,192' }); add({ k: 'shock', x: t.x, y: t.y, r0: 4, r1: t.r + 22, life: 0.4, delay: 0.25, c: '#fff6c0', w: 3 }); for (let i = 0; i < 3; i++) add({ k: 'smoke', x: t.x, y: t.y, vx: (rnd() - 0.5) * 30, vy: -40 - rnd() * 30, life: 0.8, delay: 0.3, r: 6 + rnd() * 4, c: '240,240,255', a: 0.5 }); }
        break;
      }
      // ---- camp supplies
      case 'bandage': case 'kit': if (!e.one) wave('#f4f0e4', 150); for (const u of S) {
        if (e.one && u.id !== e.one) continue; sparkles(u, 3, '#ffffff', 1); add({ k: 'hexfx', x: u.x, y: u.y, r0: u.r + 16, r1: u.r + 3, life: 0.4, delay: dl(u), c: '#f4f0e4', sides: 4 }); } break;
      case 'contract': wave('#ffd75a', 150); for (let i = 0; i < 10; i++) add({ k: 'debris', x, y, vx: (rnd() - 0.5) * 160, vy: (rnd() - 0.5) * 120, h: 6, vh: 140 + rnd() * 100, life: 0.9, c: '#ffd75a', s: 2.6 }); break;
      case 'bounty': wave('#ff5a4a', 200); add({ k: 'rays', x, y: y - 200, r: 90, n: 8, life: 0.9, c: '#ff5a4a', spin: 1 }); add({ k: 'shock', x, y: y - 200, r0: 90, r1: 10, life: 0.8, c: '#ff5a4a', w: 4 }); break;
      default: wave(e.battle ? '#ffd080' : '#a8f0a0', e.battle ? 260 : 150);
    }
  }

  // what a lasting item does to a soldier, for as long as it lasts: something on the ground beneath them, something on them
  const AURA = { warhorn: '255,176,64', ironbark: '140,230,150', quickoil: '255,240,140', bloodwine: '230,60,80', berserk: '255,80,48', aegis: '191,228,255', fireflask: '255,138,48', frostbomb: '168,228,255', banner: '168,240,160' };
  function aura(ctx, u, sim, R, over) {
    const b = sim.boons, t = R.time, r = u.r, x = u.x, y = u.y;
    if (u.team === 0 && b) {
      let i = 0;
      const ids = Object.keys(b);
      if (u.tonicT > 0 && !b.ironbark) ids.push('tonic');          // a Mending Tonic looks like the Mending Scroll, on the one soldier it mends
      for (const k of ids) {
        const id = k === 'tonic' ? 'ironbark' : k, c = AURA[id]; if (!c) continue;
        const a = Math.min(1, k === 'tonic' ? u.tonicT : b[k]) * 0.9, ph = t * 2 + u.id * 1.3 + i * 2.1;
        if (!over) {
          ctx.strokeStyle = 'rgba(' + c + ',' + (a * (0.7 + 0.25 * Math.sin(t * 5 + u.id))).toFixed(3) + ')'; ctx.lineWidth = 2.6;
          spr(ctx, x, y + r * 0.2, (r + 9 + i * 3) * 1.3, c, a * 0.32, 0, 0.86);
          ctx.beginPath(); for (let j = 0; j < 2; j++) { const a0 = ph + j * Math.PI, rx = r + 4 + i * 3; ctx.moveTo(x + Math.cos(a0) * rx, y + r * 0.2 + Math.sin(a0) * rx * 0.86); ctx.ellipse(x, y + r * 0.2, rx, rx * 0.86, 0, a0, a0 + 2); }
          ctx.stroke(); ctx.strokeStyle = 'rgba(255,255,255,' + (a * 0.5).toFixed(3) + ')'; ctx.lineWidth = 0.9; ctx.stroke();
          if (id === 'quickoil') { ctx.strokeStyle = 'rgba(' + c + ',' + (a * 0.6).toFixed(3) + ')'; ctx.lineWidth = 1.4; ctx.beginPath(); for (let j = -1; j <= 1; j++) { const o = ((t * 3 + j * 0.37 + u.id * 0.31) % 1); ctx.moveTo(x + j * r * 0.6, y + r + o * 8); ctx.lineTo(x + j * r * 0.6, y + r + 8 + o * 16); } ctx.stroke(); }
        } else {
          ctx.fillStyle = 'rgba(' + c + ',' + a.toFixed(3) + ')'; ctx.strokeStyle = ctx.fillStyle;
          if (id === 'warhorn') { const o = (t * 1.6 + u.id * 0.3) % 1; ctx.globalAlpha = 1 - o; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x - 4, y - r - 3 - o * 9); ctx.lineTo(x, y - r - 7 - o * 9); ctx.lineTo(x + 4, y - r - 3 - o * 9); ctx.stroke(); ctx.globalAlpha = 1; spr(ctx, x, y - r - 6 - o * 9, 9, c, a * (1 - o) * 0.6, 0); }
          else if (id === 'ironbark') { const o = (t * 1.2 + u.id * 0.3) % 1; ctx.globalAlpha = 1 - o; ctx.fillRect(x + r * 0.6 - 1, y - r - 2 - o * 10 - 3, 2, 8); ctx.fillRect(x + r * 0.6 - 4, y - r - 2 - o * 10, 8, 2); ctx.globalAlpha = 1; spr(ctx, x + r * 0.6, y - r - 1 - o * 10, 10, c, a * (1 - o) * 0.6, 0); }
          else if (id === 'fireflask') { for (let j = -1; j <= 1; j += 2) { const fl = 4 + Math.sin(t * 15 + u.id + j) * 2; ctx.beginPath(); ctx.moveTo(x + j * r * 0.7 - 2, y - r * 0.2); ctx.lineTo(x + j * r * 0.7, y - r * 0.2 - fl * 1.6); ctx.lineTo(x + j * r * 0.7 + 2, y - r * 0.2); ctx.fill(); spr(ctx, x + j * r * 0.7, y - r * 0.2 - fl * 0.5, 2.4 + fl * 0.5, '#ffe070', a * 0.8, 1); } }
          else if (id === 'frostbomb') { const q = t * 1.6 + u.id; ctx.lineWidth = 1.4; ctx.beginPath(); for (let j = 0; j < 3; j++) { const w = q + j * Math.PI / 3, px = x - r * 0.7, py = y - r * 0.7; ctx.moveTo(px - Math.cos(w) * 4, py - Math.sin(w) * 4); ctx.lineTo(px + Math.cos(w) * 4, py + Math.sin(w) * 4); } ctx.stroke(); spr(ctx, x - r * 0.7, y - r * 0.7, 8, c, a * 0.8, 1); }
          else if (id === 'berserk') { for (let j = -1; j <= 1; j += 2) { const fl = 5 + Math.sin(t * 17 + u.id + j) * 2.4; ctx.beginPath(); ctx.moveTo(x + j * r * 0.5 - 2.4, y - r * 0.5); ctx.quadraticCurveTo(x + j * r * 0.5 + j, y - r * 0.5 - fl * 0.6, x + j * r * 0.5, y - r * 0.5 - fl * 1.5); ctx.quadraticCurveTo(x + j * r * 0.5 + 2, y - r * 0.5 - fl * 0.5, x + j * r * 0.5 + 2.4, y - r * 0.5); ctx.fill(); spr(ctx, x + j * r * 0.5, y - r * 0.5 - fl * 0.5, 2.4 + fl * 0.5, '#ffb060', a * 0.8, 1); } }
          else if (id === 'bloodwine') { const q = t * 3 + u.id; spr(ctx, x + Math.cos(q) * (r + 3), y + Math.sin(q) * (r + 3) * 0.8, 5.4, c, a, 1); }
          else if (id === 'ash') { for (let j = 0; j < 2; j++) { const q = t * 2.4 + u.id + j * Math.PI; spr(ctx, x + Math.cos(q) * (r + 4), y - 3 + Math.sin(q) * (r + 4) * 0.5, 4.8, c, a, 1); } }
        }
        i++;
      }
    }
  }

  // ---------------- what ails a unit, shown as a row of small badges over its head ----------------
  const ICON = {
    stun: ['#ffe45a', function (c, t) { c.strokeStyle = '#ffe45a'; c.lineWidth = 1.4; c.beginPath(); for (let i = 0; i <= 14; i++) { const a = i * 0.62 + t * 5, r = 0.4 + i * 0.27; if (i) c.lineTo(Math.cos(a) * r, Math.sin(a) * r); else c.moveTo(Math.cos(a) * r, Math.sin(a) * r); } c.stroke(); }],
    burn: ['#ff8a30', function (c, t) { const f = Math.sin(t * 14) * 0.5; c.fillStyle = '#ff7a20'; c.beginPath(); c.moveTo(-3.2, 2.6); c.quadraticCurveTo(-4, -1.5, -0.6 + f, -4.6); c.quadraticCurveTo(0.2, -2, 1.6, -3); c.quadraticCurveTo(4.2, -0.5, 3.2, 2.6); c.quadraticCurveTo(0, 4.8, -3.2, 2.6); c.fill(); c.fillStyle = '#ffe070'; c.beginPath(); c.moveTo(-1.5, 2.8); c.quadraticCurveTo(-1.6, 0.4, 0.2, -1.2); c.quadraticCurveTo(1.9, 0.6, 1.5, 2.8); c.quadraticCurveTo(0, 3.8, -1.5, 2.8); c.fill(); }],
    pois: ['#8fe040', function (c) { c.fillStyle = '#8fe040'; c.beginPath(); c.moveTo(0, -4.4); c.quadraticCurveTo(3.8, 0.4, 3, 2); c.arc(0, 1.6, 3, 0.1, Math.PI - 0.1); c.quadraticCurveTo(-3.8, 0.4, 0, -4.4); c.fill(); c.fillStyle = '#1c3408'; c.beginPath(); c.arc(-1.1, 1.3, 0.8, 0, TAU); c.arc(1.1, 1.3, 0.8, 0, TAU); c.fill(); }],
    root: ['#7ab648', function (c) { c.strokeStyle = '#7ab648'; c.lineWidth = 1.5; c.lineCap = 'round'; c.beginPath(); c.moveTo(-3.6, 3.4); c.quadraticCurveTo(-3.4, -1.5, 0, -0.5); c.quadraticCurveTo(3.4, 0.5, 3.6, -3.6); c.moveTo(-1, 3.8); c.quadraticCurveTo(1.6, 2.4, 3.4, 3.4); c.stroke(); c.lineCap = 'butt'; c.fillStyle = '#b4e070'; c.beginPath(); c.ellipse(-2.2, -2.6, 1.7, 0.9, -0.7, 0, TAU); c.fill(); }],
    slow: ['#9fdcff', function (c) { c.strokeStyle = '#bfeaff'; c.lineWidth = 1.2; c.beginPath(); for (let i = 0; i < 3; i++) { const a = i * Math.PI / 3, x = Math.cos(a) * 4, y = Math.sin(a) * 4; c.moveTo(-x, -y); c.lineTo(x, y); } c.stroke(); c.fillStyle = '#ffffff'; c.beginPath(); c.arc(0, 0, 1, 0, TAU); c.fill(); }],
    fear: ['#c890ff', function (c) { c.fillStyle = '#d8b0ff'; c.fillRect(-0.9, -4.2, 1.8, 5.2); c.beginPath(); c.arc(0, 3.2, 1.2, 0, TAU); c.fill(); }],
    sil: ['#d0d0d0', function (c) { c.strokeStyle = '#e0e0e0'; c.lineWidth = 1.3; c.beginPath(); c.arc(0, 0, 3, 0.5, Math.PI - 0.5); c.moveTo(-3.4, -3.4); c.lineTo(3.4, 3.4); c.stroke(); }],
    vuln: ['#ff6a5a', function (c) { c.fillStyle = '#ff6a5a'; c.beginPath(); c.moveTo(-3.4, -3.6); c.lineTo(3.4, -3.6); c.lineTo(3.4, 0.4); c.quadraticCurveTo(2.6, 3.4, 0, 4.4); c.quadraticCurveTo(-2.6, 3.4, -3.4, 0.4); c.closePath(); c.fill(); c.strokeStyle = '#2a0a08'; c.lineWidth = 1.1; c.beginPath(); c.moveTo(0.8, -3.6); c.lineTo(-0.9, -0.6); c.lineTo(0.9, 0.6); c.lineTo(-0.5, 4); c.stroke(); }],
    charm: ['#ff8ac0', function (c) { c.fillStyle = '#ff8ac0'; c.beginPath(); c.moveTo(0, 4); c.bezierCurveTo(-6, -0.5, -3, -5, 0, -1.6); c.bezierCurveTo(3, -5, 6, -0.5, 0, 4); c.fill(); }],
    // a price on its head (a Bounty Board): crosshairs
    wanted: ['#ff4a3a', function (c) { c.strokeStyle = '#ff5a48'; c.lineWidth = 1.3; c.beginPath(); c.arc(0, 0, 3, 0, TAU); c.moveTo(0, -4.6); c.lineTo(0, -1.6); c.moveTo(0, 1.6); c.lineTo(0, 4.6); c.moveTo(-4.6, 0); c.lineTo(-1.6, 0); c.moveTo(1.6, 0); c.lineTo(4.6, 0); c.stroke(); }]
  };
  const BADGE = {}, LIVE = { stun: 1, burn: 1 };
  function badgeOf(name) {
    let cv = BADGE[name]; if (cv !== undefined) return cv;
    cv = null;
    if (typeof document !== 'undefined') {
      const I = ICON[name], S = 6; cv = document.createElement('canvas'); cv.width = cv.height = 12 * S;
      const g = cv.getContext('2d'); g.scale(S, S); g.translate(6, 6);
      let gr = g.createRadialGradient(0.4, 0.7, 2.6, 0.4, 0.7, 5.8); gr.addColorStop(0, 'rgba(0,0,0,0.55)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(-6, -6, 12, 12);      // its shadow
      gr = g.createRadialGradient(-1.4, -1.6, 0.3, 0, 0, 4.4); gr.addColorStop(0, '#3c3a46'); gr.addColorStop(0.6, '#191820'); gr.addColorStop(1, '#0a0a0e');
      g.fillStyle = gr; g.beginPath(); g.arc(0, 0, 4.2, 0, TAU); g.fill();
      g.strokeStyle = 'rgba(0,0,0,0.8)'; g.lineWidth = 1.5; g.stroke(); g.strokeStyle = I[0]; g.lineWidth = 0.85; g.stroke();
      g.strokeStyle = 'rgba(255,255,255,0.55)'; g.lineWidth = 0.4; g.beginPath(); g.arc(0, 0, 4.2, Math.PI * 1.08, Math.PI * 1.5); g.stroke();      // the rim takes the light
      if (!LIVE[name]) { g.save(); g.scale(0.6, 0.6); g.shadowColor = I[0]; g.shadowBlur = 5; I[1](g, 0); g.restore(); }
    }
    return (BADGE[name] = cv);
  }
  const ST = [];
  function status(ctx, u, x, y, t) {
    ST.length = 0;
    if (u.stun > 0) ST.push('stun'); if (u.root > 0) ST.push('root'); if (u.burnT > 0) ST.push('burn'); if (u.poisT > 0) ST.push('pois');
    if (u.slowT > 0) ST.push('slow'); if (u.fearT > 0) ST.push('fear'); if (u.silT > 0) ST.push('sil'); if (u.vulnT > 0) ST.push('vuln'); if (u.charmT > 0) ST.push('charm'); if (u.wanted) ST.push('wanted');
    const n = Math.min(ST.length, 5); if (!n) return;
    const sp = 9, x0 = x - (n - 1) * sp / 2;
    for (let i = 0; i < n; i++) {
      const I = ICON[ST[i]], cx = x0 + i * sp, b = badgeOf(ST[i]);
      if (b) { ctx.drawImage(b, cx - 6, y - 6, 12, 12); if (!LIVE[ST[i]]) continue; }
      else { ctx.fillStyle = 'rgba(12,12,16,0.8)'; ctx.beginPath(); ctx.arc(cx, y, 4.2, 0, TAU); ctx.fill(); ctx.strokeStyle = I[0]; ctx.lineWidth = 0.9; ctx.stroke(); }
      ctx.save(); ctx.translate(cx, y); ctx.scale(0.6, 0.6); I[1](ctx, t + u.id); ctx.restore();
    }
  }

  // a net of rope, r across, centred where the pen stands: a rim, rings and strands inside it (each over a dark line, so it
  // shows on any ground), and a lead weight at every other strand's end
  function netAt(ctx, r, a, sag) {
    const web = function () {
      ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.moveTo(r * 0.66, 0); ctx.arc(0, 0, r * 0.66, 0, TAU); ctx.moveTo(r * 0.33, 0); ctx.arc(0, 0, r * 0.33, 0, TAU);
      for (let i = 0; i < 8; i++) { const an = i * TAU / 8 + 0.2, c = Math.cos(an), s = Math.sin(an); ctx.moveTo(0, 0); ctx.quadraticCurveTo(c * r * 0.5 - s * sag, s * r * 0.5 + c * sag, c * r, s * r); }
    };
    ctx.globalAlpha = a * 0.55; ctx.strokeStyle = '#1c160c'; ctx.lineWidth = 2.2; web(); ctx.stroke();
    ctx.globalAlpha = a; ctx.strokeStyle = '#d8cfa8'; ctx.lineWidth = 1; web(); ctx.stroke();
    for (let i = 0; i < 8; i += 2) { const an = i * TAU / 8 + 0.2, wx = Math.cos(an) * r, wy = Math.sin(an) * r; ctx.fillStyle = '#2a2a2e'; ctx.beginPath(); ctx.arc(wx, wy, 2.1, 0, TAU); ctx.fill(); ctx.fillStyle = '#9a9aa2'; ctx.beginPath(); ctx.arc(wx - 0.5, wy - 0.5, 1.1, 0, TAU); ctx.fill(); }
    ctx.globalAlpha = 1;
  }
  // ---------------- what is on a unit, drawn over it: a net that holds it, a guard raised, strength or speed lent to it ----------------
  function marks(ctx, u, x, y, r, face, t) {
    if (u.netOn) {                                    // the net, draped over whoever it caught, for as long as it holds
      if (!(u.root > 0)) { u.netOn = false; u.netT0 = null; }
      else { if (u.netT0 == null) u.netT0 = t; const a = Math.max(0, Math.min(1, (t - u.netT0 - 0.26) / 0.14)); if (a > 0) { ctx.save(); ctx.translate(x, y); ctx.rotate(u.id * 1.3); netAt(ctx, r * 1.28, a, r * 0.12 * Math.sin(t * 3 + u.id)); ctx.restore(); } }
    }
    if (u.guardT > 0) {                               // a guard raised: a pane of pale light across its front, a glint running along it
      const R0 = r + 4, a0 = face - 1.15, g = Math.min(1, u.guardT * 4), gl = face + Math.sin(t * 2.3 + u.id) * 0.85;
      spr(ctx, x + Math.cos(face) * r * 0.9, y + Math.sin(face) * r * 0.9, r * 1.5, '190,225,255', 0.3 * g, 0);
      ctx.lineCap = 'round'; ctx.globalAlpha = g;
      ctx.strokeStyle = 'rgba(120,175,235,0.5)'; ctx.lineWidth = 4.6; ctx.beginPath(); ctx.arc(x, y, R0, a0, a0 + 2.3); ctx.stroke();
      ctx.strokeStyle = 'rgba(226,242,255,0.95)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(x, y, R0 + 0.8, a0 + 0.06, a0 + 2.24); ctx.stroke();
      ctx.lineCap = 'butt'; ctx.globalAlpha = 1;
      spr(ctx, x + Math.cos(gl) * (R0 + 0.8), y + Math.sin(gl) * (R0 + 0.8), 5, '#ffffff', 0.9 * g, 1);
    }
    if (u.mightT > 0 || u.hasteT > 0 || u.wind || u.enraged) {      // strength, speed, a second wind, rage: light round it and two turning arcs
      const c = u.enraged ? '255,70,48' : u.mightT > 0 ? '255,170,60' : '255,236,140', R0 = r + 8, ph = t * (u.hasteT > 0 && !u.enraged && !(u.mightT > 0) ? 4.4 : 2.6) + u.id, pu = u.enraged ? 0.8 + 0.2 * Math.sin(t * 9 + u.id) : 1;
      spr(ctx, x, y, R0 * 1.5, c, 0.2 * pu, 0);
      ctx.strokeStyle = 'rgba(' + c + ',' + (0.85 * pu).toFixed(3) + ')'; ctx.lineWidth = 2.3;
      ctx.beginPath(); for (let j = 0; j < 2; j++) { const a0 = ph + j * Math.PI; ctx.moveTo(x + Math.cos(a0) * R0, y + Math.sin(a0) * R0); ctx.arc(x, y, R0, a0, a0 + 2.1); } ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,' + (0.55 * pu).toFixed(3) + ')'; ctx.lineWidth = 0.8; ctx.stroke();
      for (let j = 0; j < 2; j++) { const a1 = ph + j * Math.PI + 2.1; spr(ctx, x + Math.cos(a1) * R0, y + Math.sin(a1) * R0, 5.5, c, 0.9 * pu, 1); }      // each arc's bright head
    }
    if (u.charge) {                                   // a charge: the air torn behind it, thinning out
      const fx = Math.cos(face), fy = Math.sin(face);
      const px = -fy, py = fx, bx = x - fx * r, by = y - fy * r;
      for (let j = 0; j < 2; j++) { const L = j ? 30 : 46, w = r * (j ? 0.28 : 0.6); ctx.fillStyle = 'rgba(255,255,255,' + (j ? 0.24 : 0.13) + ')'; ctx.beginPath(); ctx.moveTo(bx + px * w, by + py * w); ctx.lineTo(bx - fx * L, by - fy * L); ctx.lineTo(bx - px * w, by - py * w); ctx.closePath(); ctx.fill(); }
    }
  }

  // ---------------- blood, slime and ichor ----------------
  // what runs in a thing's veins, by what it is: [colour, how much of it]. Stone, iron and storm have none.
  const GORE = { construct: null, storm: null, fungus: ['#7fae34', 1.5], spider: ['#93b83e', 1.3], void: ['#6a3fc8', 1], undead: ['#3a2c36', 0.7], demon: ['#8a1c0a', 1.1], troll: ['#4e8a3a', 1.2] };
  const RED = ['#8e1212', 1];
  G.goreOf = function (tags) { if (tags) for (let i = 0; i < tags.length; i++) if (tags[i] in GORE) return GORE[tags[i]]; return RED; };
  // a spatter left on the ground: a few round blots run together, r across
  function splat(x, y, r, gc, life) {
    const b = []; for (let i = 0, n = 3 + (r > 9 ? 2 : 0); i < n; i++) { const a = rnd() * TAU, d = i ? r * (0.35 + rnd() * 0.5) : 0; b.push(Math.cos(a) * d, Math.sin(a) * d * 0.8, i ? r * (0.22 + rnd() * 0.3) : r * 0.6); }
    add({ k: 'splat', g: 1, x: x, y: y, b: b, c: gc[0], life: life || 8 });
  }
  // drops thrown off a wound, along (dx, dy) when there is a way they should go; some leave a blot where they land
  function drips(x, y, n, gc, dx, dy, sp) {
    const base = dx || dy ? Math.atan2(dy, dx) : rnd() * TAU, wide = dx || dy ? 1.5 : TAU;
    for (let i = 0; i < n; i++) { const a = base + (rnd() - 0.5) * wide, s = (sp || 1) * (60 + rnd() * 120); add({ k: 'drip', x: x, y: y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, r: 1.5 + rnd() * 1.6 * Math.min(1.4, gc[1]), c: gc[0], life: 0.22 + rnd() * 0.2, land: rnd() < 0.45 ? gc : null }); }
  }

  // ---------------- footprints ----------------
  // Kept apart from the particles (they are many, and must never crowd the others out): a ring of the last few hundred, each a
  // place, a heading, a size and when it was made. All of one age are filled together, so the lot costs four fills a frame.
  const FN = 360, FX = new Float32Array(FN), FY = new Float32Array(FN), FA = new Float32Array(FN), FS = new Float32Array(FN), FB = new Float32Array(FN);
  let FI = 0;
  const FADE = [1, 0.7, 0.44, 0.2];
  // on: whether this land's road takes a print at all; ok(x, y): whether that spot of it does
  function steps(ctx, R, sim, on, col, alpha, life, ok) {
    const t = R.time, ds = R.ds || 0;
    if (on) for (const u of sim.units) {
      if (u.dead || u.flying || u.down) { u._fx = undefined; continue; }
      if (u._fx === undefined) { u._fx = u.x; u._fy = u.y; u._fd = 0; continue; }
      const dx = u.x - u._fx, dy = u.y - u._fy - ds; u._fx = u.x; u._fy = u.y;      // how far it went over the ground, which itself moves under a marching column
      const d = Math.hypot(dx, dy); if (d < 0.02 || d > 26) continue;                // (thrown or set down somewhere else: no trail)
      u._fd += d;
      if (u._fd < u.r * 1.2 + 4) continue;
      u._fd = 0; u._ff = !u._ff;
      if (!ok(u.x, u.y)) continue;
      const side = (u._ff ? 1 : -1) * u.r * 0.3;
      FX[FI] = u.x - dy / d * side; FY[FI] = u.y + dx / d * side + u.r * 0.2; FA[FI] = Math.atan2(dy, dx); FS[FI] = u.r; FB[FI] = t + 0.0001; FI = (FI + 1) % FN;
    }
    ctx.fillStyle = col;
    // each print twice: wide and faint, then a smaller heart to it, so that it has no hard edge (eight fills a frame)
    for (let k = 0; k < 8; k++) {
      let any = false; const wide = k < 4, m = wide ? 1.4 : 0.72;
      for (let i = 0; i < FN; i++) {
        if (!FB[i]) continue;
        if (k === 0) { FY[i] += ds; if (t - FB[i] >= life || t < FB[i] - 1) { FB[i] = 0; continue; } }
        const q = (t - FB[i]) / life, b = q < 0.4 ? 0 : q < 0.6 ? 1 : q < 0.8 ? 2 : 3;
        if (b !== (k & 3)) continue;
        if (!any) { any = true; ctx.beginPath(); }
        const rx = (FS[i] * 0.22 + 0.8) * m, ry = (FS[i] * 0.12 + 0.5) * m, c = Math.cos(FA[i]), s = Math.sin(FA[i]);
        ctx.moveTo(FX[i] + c * rx, FY[i] + s * rx); ctx.ellipse(FX[i], FY[i], rx, ry, FA[i], 0, TAU);
      }
      if (any) { ctx.globalAlpha = alpha * FADE[k & 3] * (wide ? 0.42 : 0.62); ctx.fill(); }
    }
    ctx.globalAlpha = 1;
  }

  // an event from the simulation; returns true when it has been dealt with here
  function spawn(R, e) {
    P = R.parts; LR = R;
    const lots = P.length > 480;
    switch (e.t) {
      case 'net': add({ k: 'toss', what: 'net', x: e.x, y: e.y, tx: e.x2, ty: e.y2, life: 0.3 }); return true;      // a net thrown: it opens as it flies
      case 'hit': {
        if (lots && !e.crit && !e.big) return false;
        const y = e.y + 6, a = rnd() * TAU;
        // blood where steel or a missile bites: a drop or two, more from a heavy blow or a critical one (a raised guard stops it)
        if (e.gc && !e.blk && (e.phys || e.melee) && !lots) { const hard = e.crit || e.big; if (hard || rnd() < 0.55) drips(e.x, y, hard ? 5 + Math.round(2 * e.gc[1]) : 2, e.gc, e.sx, e.sy, hard ? 1.25 : 1); if (hard && rnd() < 0.7) splat(e.x + (rnd() - 0.5) * 8, y + 8 + rnd() * 6, 4 + rnd() * 3 * e.gc[1], e.gc, 6); }
        if (e.melee) { add({ k: 'hitfx', x: e.x, y, ang: a, n: e.crit ? 7 : 4, len: e.crit ? 16 : e.big ? 12 : 9, life: 0.16, c: e.crit ? '#ffe45a' : e.team === 0 ? '#ffb0a0' : '#ffffff' }); if (e.big || e.crit) add({ k: 'crescent', x: e.x, y: y + 4, ang: a, r: e.crit ? 17 : 13, life: 0.16, c: e.crit ? '#ffe45a' : '#ffffff' }); }
        else if (e.phys) add({ k: 'hitfx', x: e.x, y, ang: a, n: 3, len: 7, life: 0.13, c: '#f4e8c8' });
        else { add({ k: 'flash', x: e.x, y, r: e.big ? 13 : 8, life: 0.16, c: e.team === 0 ? '#ff9ad0' : '#c8b8ff', grow: 0.6 }); if (e.big) add({ k: 'shock', x: e.x, y, r0: 3, r1: 16, life: 0.2, c: '#e0d0ff', w: 2 }); }
        if (e.crit) add({ k: 'rays', x: e.x, y, r: 20, n: 6, life: 0.2, c: '#fff0a0', spin: 2 });
        return false;                                 // the number is still drawn by the renderer
      }
      case 'heal': if (e.n >= 4 && !lots) for (let i = 0; i < 2; i++) add({ k: 'sparkle', x: e.x + (rnd() - 0.5) * 16, y: e.y + 10 + rnd() * 10, vx: 0, vy: -30 - rnd() * 20, life: 0.6 + rnd() * 0.3, c: '#8dfa9a', s: 3.4, plus: 1 }); return false;
      case 'shoot': {
        if (lots) return true;
        const k = e.k;
        if (k === 'shot' || k === 'shell' || k === 'bomb') { add({ k: 'flash', x: e.x, y: e.y - 6, r: k === 'shot' ? 7 : 12, life: 0.1, c: '#fff0a0', grow: 0.4 }); for (let i = 0; i < (k === 'shot' ? 1 : 3); i++) add({ k: 'smoke', x: e.x, y: e.y - 6, vx: (rnd() - 0.5) * 30, vy: -18 - rnd() * 14, life: 0.6 + rnd() * 0.3, r: k === 'shot' ? 4 : 7, c: '200,196,188', a: 0.45 }); }
        else if (k !== 'arrow' && k !== 'bolt' && k !== 'javelin' && k !== 'ballista' && k !== 'stone' && k !== 'thorn' && k !== 'boulder') add({ k: 'flash', x: e.x, y: e.y - 6, r: 8, life: 0.14, c: PROJ_COL[k] || '#ffffff', grow: 0.6 });
        return true;
      }
      case 'item': item(R, e); return false;          // its name (and the flash across the field) still come from the renderer
      case 'sitefx': {                                 // a stop does something for the whole squad: light over every soldier
        const us = R.game.sim.units.filter(function (u) { return u.team === 0 && !u.dead; });
        if (e.one && us.length) us.length = 1;
        us.forEach(function (u, i) {
          const d = i * 0.05;
          add({ k: 'shock', x: u.x, y: u.y, r0: u.r * 2.4, r1: u.r * 0.6, life: 0.7, delay: d, c: e.c, w: 3, fill: 0.1 });
          add({ k: 'rays', x: u.x, y: u.y, r: u.r * (e.big ? 3.4 : 2.4), n: 8, life: e.big ? 1.1 : 0.8, delay: d, c: e.c, spin: 0.9 });
          add({ k: 'text', x: u.x, y: u.y - u.r - 6, vy: -22, life: 1.3, delay: d, s: e.s, c: e.c, size: e.big ? 18 : 15 });
          if (e.big) add({ k: 'shock', x: u.x, y: u.y, r0: u.r, r1: u.r * 3.6, life: 0.9, delay: d + 0.25, c: '#ffffff', w: 2 });
        });
        return true;
      }
      case 'coin': {                                   // gold spills out of the fallen and bounces on the road
        const n = lots ? 1 : Math.max(2, Math.min(7, Math.round(1 + (e.n || 0) / 7)));
        burst(n, e.x, e.y, 25, 95, function (vx, vy) { add({ k: 'debris', coin: 1, x: e.x, y: e.y, vx: vx, vy: vy * 0.7, h: 6, vh: 130 + rnd() * 120, life: 1.1 + rnd() * 0.5, c: '#ffd75a', s: 2.6 }); });
        return false;                                  // the renderer still writes how much
      }
      case 'zone': return true;
      case 'beamwarn': return true;
      case 'boom': boom(R, e.x, e.y, e.r, e.k); return true;
      case 'death': {
        const r = e.r, c = e.c || '#888', gc = G.goreOf(e.tags);
        // its blood on the ground where it died: a pool, drops flung wide; more of both from the large, and far more from a lord
        if (gc && P.length < 640) { const kb = e.kb, m = gc[1] * (e.boss ? 1.6 : 1); splat(e.x, e.y + r * 0.3, r * 0.95 * m, gc, 10); if (r > 13 || e.boss) for (let i = 0, n = e.boss ? 5 : 2; i < n; i++) { const a2 = rnd() * TAU, d = r * (0.9 + rnd() * (e.boss ? 1.6 : 0.8)); splat(e.x + Math.cos(a2) * d, e.y + Math.sin(a2) * d * 0.8, r * (0.3 + rnd() * 0.3) * m, gc, 10); } drips(e.x, e.y, Math.min(16, Math.round((4 + r * 0.35) * m)), gc, kb ? kb.x : 0, kb ? kb.y : 0, e.boss ? 1.6 : 1.1); }
        if (!gc && (e.boss || !(e.u && G.Fig && G.Fig.has(e.u)))) add({ k: 'stain', x: e.x, y: e.y, r: r * 1.1, life: 7, c: '#2a1a1a' });      // (a body brings its own stain to where it comes to rest)
        // the body stays where it fell for a moment, then sinks into the ground (a lord is blown apart instead)
        if (e.u && !e.boss && P.length < 700 && G.Fig && G.Fig.has(e.u)) {
          const b = Object.create(e.u), kb = e.kb || { x: Math.cos(rnd() * TAU), y: Math.sin(rnd() * TAU), f: 0.15 };
          const v = Math.min(330, (60 + 300 * kb.f) / Math.sqrt(Math.max(0.5, e.u.mass || e.u.def.mass || 1)));
          const vx = kb.x * v, vy = kb.y * v, sp = (rnd() < 0.5 ? -1 : 1) * (2 + rnd() * 3) * v / 120;
          b.flash = 0; b.cface = (e.u.face || 0) + Math.PI;
          const gear = !lots && G.Fig.gearOf ? G.Fig.gearOf(e.u) : null;
          if (gear) b.noGear = true;
          add({ k: 'corpse', g: 1, x: e.x, y: e.y, u: b, life: 5.5, sc: gc ? gc[0] : '#2a1a1a', vx: vx, vy: vy, spin: sp, air: Math.min(0.4, 0.12 + v / 1200), hop: 0 });
          if (gear) for (const w of ['w', 's']) {
            if (!gear[w]) continue;
            const a = Math.atan2(vy, vx) + (rnd() - 0.5) * 1.6, gv = v * (0.7 + rnd() * 0.7) + 50;
            add({ k: 'gear', g: 1, x: e.x, y: e.y, u: b, w: w, life: 5.5, vx: Math.cos(a) * gv, vy: Math.sin(a) * gv, rot: rnd() * TAU, spin: (rnd() < 0.5 ? -1 : 1) * (5 + rnd() * 9), air: 0.3 });
          }
        }
        if (e.boss) {
          R.shake = Math.max(R.shake, 16);
          add({ k: 'flash', x: e.x, y: e.y, r: r * 5, life: 0.5, c: '#ffffff', grow: 0.7 }); add({ k: 'scorch', g: 1, x: e.x, y: e.y, r: r * 3, life: 9, c: '#18100e', seed: rnd() * 100 });
          add({ k: 'shock', x: e.x, y: e.y, r0: r, r1: 280, life: 0.9, c: '#ffffff', w: 7, fill: 0.08 }); add({ k: 'shock', x: e.x, y: e.y, r0: r, r1: 180, life: 0.7, delay: 0.18, c: c, w: 5 });
          add({ k: 'rays', x: e.x, y: e.y, r: r * 5, n: 12, life: 0.9, c: '#fff6d0', spin: 0.8 });
          burst(24, e.x, e.y, 60, 320, function (vx, vy, a) { add({ k: 'shard', x: e.x, y: e.y, vx, vy, rot: a, spin: (rnd() - 0.5) * 20, life: 0.6 + rnd() * 0.5, c: rnd() < 0.7 ? c : '#ffffff', s: 5 + rnd() * 8 }); });
          burst(12, e.x, e.y, 40, 200, function (vx, vy) { add({ k: 'debris', x: e.x, y: e.y, vx, vy, h: 4, vh: 120 + rnd() * 160, life: 1.2, c: c, s: 3 + rnd() * 3 }); });
          burst(10, e.x, e.y, 10, 70, function (vx, vy) { add({ k: 'smoke', x: e.x + vx * 0.4, y: e.y + vy * 0.4, vx: vx * 0.5, vy: vy * 0.5 - 20, life: 1.2 + rnd() * 0.8, r: r * (0.7 + rnd() * 0.6), c: '50,44,44', a: 0.5, delay: rnd() * 0.3 }); });
          return true;
        }
        add({ k: 'flash', x: e.x, y: e.y, r: r * 1.5, life: 0.16, c: e.team === 0 ? '#ffd0c8' : '#ffffff', grow: 0.5 });
        if (!lots) {
          burst(5, e.x, e.y, 40, 130, function (vx, vy, a) { add({ k: 'shard', x: e.x, y: e.y, vx, vy, rot: a, spin: (rnd() - 0.5) * 18, life: 0.35 + rnd() * 0.25, c: c, s: 3 + rnd() * (r * 0.3) }); });
          add({ k: 'smoke', x: e.x, y: e.y, vx: 0, vy: -14, life: 0.6, r: r * 0.9, c: '120,110,100', a: 0.35 });
        }
        if (e.team === 0) { add({ k: 'soul', x: e.x, y: e.y, life: 1.6, ph: rnd() * 6 }); add({ k: 'shock', x: e.x, y: e.y, r0: r, r1: r + 34, life: 0.5, c: '#ff5a4a', w: 3 }); }
        return true;
      }
      case 'down':
        add({ k: 'shock', x: e.x, y: e.y, r0: e.r, r1: e.r + 26, life: 0.5, c: '#ff5a4a', w: 3 });
        burst(5, e.x, e.y, 30, 90, function (vx, vy) { add({ k: 'smoke', x: e.x, y: e.y + e.r * 0.5, vx, vy: vy * 0.5, life: 0.5 + rnd() * 0.3, r: 7 + rnd() * 6, c: '150,134,110', a: 0.4 }); });
        add({ k: 'text', x: e.x, y: e.y - e.r - 6, vy: -18, life: 1.2, s: 'DOWN', c: '#ff5a4a', size: 12 });
        return true;
      case 'revive':
        { const er = e.r || 20;
          add({ k: 'pillar', x: e.x, y: e.y, w: er * 1.5, h: 190 + er * 2, life: 0.7, c: '255,246,192' }); add({ k: 'ring', x: e.x, y: e.y, r0: er + 24, r1: er * 0.3, life: 0.5, c: '#fff6c0', w: 3 });
          for (let i = 0; i < 7; i++) add({ k: 'sparkle', x: e.x + (rnd() - 0.5) * er * 1.3, y: e.y + (rnd() - 0.5) * er, vx: 0, vy: -40 - rnd() * 50, life: 0.6 + rnd() * 0.5, c: '#fff6c0', s: 3 + rnd() * 3 }); }
        return true;
      case 'ring':
        add({ k: 'shock', x: e.x, y: e.y, r0: 8, r1: e.r, life: 0.45, c: e.c, w: e.q ? 2 : 4, fill: e.q ? 0 : 0.1 });
        if (!e.q) add({ k: 'shock', x: e.x, y: e.y, r0: 4, r1: e.r * 0.7, life: 0.45, delay: 0.08, c: e.c, w: 1.6 });
        return true;
      case 'swing': add({ k: 'crescent', x: e.x, y: e.y, ang: rnd() * TAU, r: e.r, life: 0.2, c: e.team === 0 ? '#ffffff' : '#ffb0a0', wide: 1 }); return true;
      case 'cast': {
        const c = e.team === 0 ? '#bfe4ff' : '#ffb4b4';
        add({ k: 'glyph', g: 1, x: e.x, y: e.y, r: e.r + 9, life: 0.5, c });
        if (!lots) for (let i = 0; i < 3; i++) add({ k: 'sparkle', x: e.x + (rnd() - 0.5) * e.r * 2, y: e.y + (rnd() - 0.5) * e.r, vx: 0, vy: -36 - rnd() * 24, life: 0.4 + rnd() * 0.3, c, s: 2.6 });
        return true;
      }
      case 'beam': {
        const c = e.c || '#ffffff';
        add({ k: 'beamfx', x: e.x, y: e.y - 6, x2: e.x2, y2: e.y2 - 4, life: 0.26, c, w: 5 });
        add({ k: 'flash', x: e.x2, y: e.y2 - 4, r: 10, life: 0.22, c, grow: 0.6 });
        return true;
      }
      case 'bolt': {
        const pts = [], n = Math.max(3, Math.round(Math.hypot(e.x2 - e.x, e.y2 - e.y) / 22));
        for (let i = 1; i < n; i++) pts.push((rnd() - 0.5) * 22, (rnd() - 0.5) * 22);
        add({ k: 'boltfx', x: e.x, y: e.y - 6, x2: e.x2, y2: e.y2 - 4, pts, life: 0.24, c: e.c || '#9fc4ff' });
        add({ k: 'flash', x: e.x2, y: e.y2 - 4, r: 13, life: 0.16, c: '#e8f2ff', grow: 0.5 });
        for (let i = 0; i < 3; i++) { const a = rnd() * TAU; add({ k: 'dot', x: e.x2, y: e.y2 - 4, vx: Math.cos(a) * 110, vy: Math.sin(a) * 110, life: 0.22, c: '#e8f2ff', r: 1.6 }); }
        return true;
      }
      case 'slash': add({ k: 'slashfx', x: e.x, y: e.y - 4, x2: e.x2, y2: e.y2 - 4, life: 0.22 }); add({ k: 'crescent', x: e.x2, y: e.y2, ang: Math.atan2(e.y2 - e.y, e.x2 - e.x) - 1.2, r: 24, life: 0.2, c: '#ffffff' }); return true;
      case 'beamfire': {
        if (e.k === 'spikes') {      // stone spikes burst up along the line, one after another, and the dust they throw
          const dx = e.x2 - e.x, dy = e.y2 - e.y, d = Math.hypot(dx, dy) || 1, n = Math.max(4, Math.round(d / 34));
          for (let i = 1; i <= n; i++) { const q = i / n, px = e.x + dx * q + (rnd() - 0.5) * e.w * 0.5, py = e.y + dy * q + (rnd() - 0.5) * e.w * 0.5;
            add({ k: 'spike', x: px, y: py, s: 12 + rnd() * 7, rot: rnd() * TAU, life: 1.1, delay: q * 0.18, c: '#b8a07a' });
            add({ k: 'smoke', x: px, y: py, vx: (rnd() - 0.5) * 40, vy: -20 - rnd() * 20, life: 0.6, r: 7, c: '160,140,110', a: 0.45, delay: q * 0.18 }); }
          add({ k: 'cracks', g: 1, x: e.x + dx * 0.5, y: e.y + dy * 0.5, r: d * 0.5, life: 4, seed: rnd() * 100 });
          R.shake = Math.max(R.shake, 5);
          return true;
        }
        const c = e.k === 'ice' ? '#bfeaff' : e.k === 'void' ? '#c080ff' : e.k === 'sun' ? '#fff0a0' : '#e8a0ff';
        add({ k: 'beamfx', x: e.x, y: e.y, x2: e.x2, y2: e.y2, life: 0.4, c, w: e.w, heavy: 1 });
        add({ k: 'flash', x: e.x, y: e.y, r: e.w * 1.2, life: 0.3, c: '#ffffff', grow: 0.4 });
        const dx = e.x2 - e.x, dy = e.y2 - e.y, d = Math.hypot(dx, dy) || 1, nx = -dy / d, ny = dx / d;
        for (let i = 0; i < 16; i++) { const q = rnd(), s = (rnd() < 0.5 ? -1 : 1) * (40 + rnd() * 90); add({ k: 'dot', x: e.x + dx * q, y: e.y + dy * q, vx: nx * s, vy: ny * s, life: 0.3 + rnd() * 0.3, c, r: 1.6 + rnd() * 1.6 }); }
        R.shake = Math.max(R.shake, 7);
        return true;
      }
      case 'dash': {
        add({ k: 'slashfx', x: e.x, y: e.y - 4, x2: e.x2, y2: e.y2 - 4, life: 0.2 });
        add({ k: 'smoke', x: e.x, y: e.y, vx: 0, vy: -10, life: 0.35, r: 8, c: '220,235,230', a: 0.4 });
        return true;
      }
      case 'blink':
        add({ k: 'ring', x: e.x, y: e.y, r0: 20, r1: 2, life: 0.25, c: '#b8a0ff', w: 2.4 }); add({ k: 'pillar', x: e.x, y: e.y, w: 10, h: 70, life: 0.25, c: '200,180,255' });
        for (let i = 0; i < 4; i++) add({ k: 'sparkle', x: e.x + (rnd() - 0.5) * 20, y: e.y + (rnd() - 0.5) * 20, vx: 0, vy: -20, life: 0.3 + rnd() * 0.2, c: '#d8c8ff', s: 3 });
        return true;
      case 'poof': { const er = e.r || 14; burst(5, e.x, e.y, er * 0.6, er * 2.4, function (vx, vy) { add({ k: 'smoke', x: e.x, y: e.y, vx, vy: vy - 10, life: 0.4 + rnd() * 0.3, r: er * 0.3 + rnd() * er * 0.25, c: '210,220,205', a: 0.5 }); }); } return true;
      case 'charge':
        burst(5, e.x, e.y, 30, 100, function (vx, vy) { add({ k: 'smoke', x: e.x, y: e.y + 4, vx, vy: vy * 0.5, life: 0.4 + rnd() * 0.3, r: 7 + rnd() * 6, c: '190,170,140', a: 0.45 }); });
        add({ k: 'shock', x: e.x, y: e.y, r0: (e.r || 20) * 0.3, r1: (e.r || 20) + 16, life: 0.3, c: '#e8d8b0', w: 2.5 });
        return true;
      case 'cone': {
        add({ k: 'conefx', x: e.x, y: e.y, ang: e.ang, len: e.len, arc: e.arc, life: 0.45 });
        for (let i = 0; i < 14; i++) { const a = e.ang + (rnd() * 2 - 1) * e.arc, s = e.len * (1.6 + rnd() * 1.4); add({ k: 'flame', x: e.x + Math.cos(a) * (e.r || 12) * 0.8, y: e.y + Math.sin(a) * (e.r || 12) * 0.8, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 0.35 + rnd() * 0.25, r: 6 + rnd() * 8, delay: rnd() * 0.12 }); }
        return true;
      }
      case 'call': {        // a summons called up: its rune on the ground, a column of its rarity's light, and it takes shape inside
        const c = G.TIERS[e.tier || 1].color, rgb = hexRgb(c), r = e.r || 24, t = e.tier || 1;
        add({ k: 'glyph', g: 1, x: e.x, y: e.y, r: r * 1.8, life: 1.4, c });
        add({ k: 'shock', g: 1, x: e.x, y: e.y, r0: r * 2.6, r1: r * 0.5, life: 0.45, c, w: 3 });
        add({ k: 'pillar', x: e.x, y: e.y, w: r * 1.7, h: 260 + r * 2, life: 0.95, c: rgb });
        add({ k: 'flash', x: e.x, y: e.y - r * 0.4, r: r * 1.15, life: 0.4, delay: 0.22, c: '#ffffff', grow: 0.9 });
        add({ k: 'shock', x: e.x, y: e.y, r0: r * 0.6, r1: r * 2.8, life: 0.6, delay: 0.26, c, w: 3, fill: 0.14 });
        if (t >= 4) add({ k: 'rays', x: e.x, y: e.y - r * 0.4, r: r * 2.2, n: 10, life: 0.7, delay: 0.24, c, spin: 1.2 });
        for (let i = 0; i < 14 + t * 2; i++) { const a = rnd() * TAU, d = r * (0.5 + rnd() * 1.5); add({ k: 'sparkle', x: e.x + Math.cos(a) * d, y: e.y + Math.sin(a) * d * 0.8, vx: -Math.cos(a) * d * 1.3, vy: -Math.sin(a) * d * 1.1 - 40, life: 0.55 + rnd() * 0.45, delay: rnd() * 0.25, c: i % 3 ? c : '#ffffff', s: 3 + rnd() * 3 }); }
        R.shake = Math.max(R.shake, 2 + t);
        return true;
      }
      case 'depart': {      // a summons goes back where it came from: it pales and rises in motes of its rarity's light (quickly, with a flash, when it fell)
        const c = G.TIERS[e.tier || 1].color, rgb = hexRgb(c), r = e.r || 24, fell = !!e.fell;
        if (e.u) add({ k: 'ghostfig', u: e.u, x: e.x, y: e.y, life: fell ? 0.45 : 1.0, rise: fell ? 8 : 52 });
        add({ k: 'pillar', x: e.x, y: e.y, w: r * (fell ? 1.1 : 1.4), h: 170 + r * 2, life: fell ? 0.5 : 1.0, delay: fell ? 0 : 0.25, c: rgb });
        if (fell) add({ k: 'flash', x: e.x, y: e.y - r * 0.3, r: r, life: 0.25, c: '#ffffff', grow: 0.6 });
        add({ k: 'glyph', g: 1, x: e.x, y: e.y, r: r * 1.5, life: fell ? 0.5 : 0.9, c });
        for (let i = 0; i < (fell ? 12 : 20); i++) add({ k: 'sparkle', x: e.x + (rnd() - 0.5) * r * 1.7, y: e.y + (rnd() - 0.5) * r * 1.3, vx: (rnd() - 0.5) * (fell ? 120 : 30), vy: -50 - rnd() * 90, life: 0.6 + rnd() * 0.6, delay: rnd() * (fell ? 0.08 : 0.6), c: i % 3 ? c : '#ffffff', s: 2.5 + rnd() * 3 });
        return true;
      }
      case 'enrage':
        add({ k: 'shock', x: e.x, y: e.y, r0: e.r, r1: e.r + 70, life: 0.7, c: '#ff3020', w: 5, fill: 0.12 }); add({ k: 'rays', x: e.x, y: e.y, r: e.r + 40, n: 9, life: 0.6, c: '#ff5030', spin: 1.5 });
        burst(6, e.x, e.y, 20, 50, function (vx, vy) { add({ k: 'smoke', x: e.x, y: e.y, vx, vy: vy - 30, life: 0.7 + rnd() * 0.4, r: 6 + rnd() * 5, c: '255,90,60', a: 0.4 }); });
        add({ k: 'text', x: e.x, y: e.y - e.r - 10, vy: -16, life: 1.4, s: 'ENRAGED', c: '#ff4030', size: 14 });
        return true;
      default: return false;
    }
  }

  // ---------------- drawing a particle (p.life already counted down; f = life left, 1..0) ----------------
  function part(ctx, p, f, dt) {
    if (p.delay > 0) { p.delay -= dt; p.life += dt; return; }
    const q = 1 - f;
    switch (p.k) {
      case 'flash': { const r = p.r * (1 + (p.grow || 0) * q); if (r <= 0) break; spr(ctx, p.x, p.y, r * 1.5, p.c, 0.95 * f, 1); break; }
      case 'drip': {                                  // a drop in the air: a bead and the short tail it draws
        p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 0.9; p.vy *= 0.9;
        ctx.globalAlpha = Math.min(1, f * 3); ctx.fillStyle = p.c; ctx.strokeStyle = p.c; ctx.lineWidth = p.r * 1.1; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - p.vx * 0.035, p.y - p.vy * 0.035); ctx.stroke(); ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, TAU); ctx.fill(); ctx.lineCap = 'butt'; ctx.globalAlpha = 1;
        if (p.land && f < 0.15) { splat(p.x, p.y, 2.2 + p.r * 1.5, p.land, 6); p.land = null; }
        break;
      }
      case 'splat': {                                 // on the ground: it spreads as it lands, lies a while, soaks away
        const b = p.b, age = p.max - p.life, gr = Math.min(1, 0.45 + age * 4);
        ctx.globalAlpha = 0.72 * Math.min(1, f * 2.5); ctx.fillStyle = p.c; ctx.beginPath();
        for (let i = 0; i < b.length; i += 3) { const rr = b[i + 2] * gr; ctx.moveTo(p.x + b[i] * gr + rr, p.y + b[i + 1] * gr); ctx.ellipse(p.x + b[i] * gr, p.y + b[i + 1] * gr, rr, rr * 0.8, 0, 0, TAU); }
        ctx.fill(); ctx.globalAlpha = 1; break;
      }
      case 'shock': {
        const e = 1 - f * f, r = p.r0 + (p.r1 - p.r0) * e;
        if (p.fill) { ctx.globalAlpha = p.fill * f; ctx.fillStyle = p.c; ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, TAU); ctx.fill(); }
        ctx.globalAlpha = f * 0.22; ctx.strokeStyle = p.c; ctx.lineWidth = Math.max(1.2, p.w * f * 2.8); ctx.beginPath(); ctx.arc(p.x, p.y, Math.max(1, r), 0, TAU); ctx.stroke();      // its bloom
        ctx.globalAlpha = f; ctx.lineWidth = Math.max(0.6, p.w * f); ctx.stroke();
        ctx.globalAlpha = f * 0.6; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = Math.max(0.4, p.w * f * 0.35); ctx.beginPath(); ctx.arc(p.x, p.y, Math.max(1, r), 0, TAU); ctx.stroke(); ctx.globalAlpha = 1; break;
      }
      case 'smoke': { p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 0.94; p.vy *= 0.94; spr(ctx, p.x, p.y, p.r * (0.6 + q * 1.3) * 1.5, p.c, p.a * f * Math.min(1, q * 8) * 2, 2); break; }
      case 'flame': {
        p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 0.88; p.vy *= 0.88;
        const r = p.r * (0.5 + f * 0.7);
        spr(ctx, p.x, p.y, r * 1.8, f > 0.6 ? '#ffd860' : f > 0.32 ? '#ff8a2a' : '#c8381c', Math.min(1, f * 2.4), f > 0.32 ? 1 : 0); break;
      }
      case 'spike': {      // a stone spike out of the ground: it shoots up, stands, crumbles
        const up = Math.min(1, (p.max - p.life) * 9), s = p.s * up * (f < 0.3 ? f / 0.3 : 1);
        ctx.globalAlpha = Math.min(1, f * 3); ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.beginPath(); ctx.ellipse(p.x, p.y + 1, s * 0.7, s * 0.3, 0, 0, TAU); ctx.fill();
        ctx.fillStyle = p.c; ctx.strokeStyle = 'rgba(30,24,18,0.8)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(p.x - s * 0.5, p.y); ctx.lineTo(p.x + Math.cos(p.rot) * s * 0.15, p.y - s * 1.6); ctx.lineTo(p.x + s * 0.5, p.y); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = 'rgba(255,245,225,0.3)'; ctx.beginPath(); ctx.moveTo(p.x - s * 0.5, p.y); ctx.lineTo(p.x + Math.cos(p.rot) * s * 0.15, p.y - s * 1.6); ctx.lineTo(p.x - s * 0.1, p.y); ctx.closePath(); ctx.fill();
        ctx.globalAlpha = 1; break;
      }
      case 'shard': {
        p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 0.9; p.vy *= 0.9; p.rot += (p.spin || 0) * dt;
        const cs = Math.cos(p.rot), sn = Math.sin(p.rot), s = p.s * (0.5 + f * 0.5);
        ctx.globalAlpha = Math.min(1, f * 2.2); ctx.fillStyle = p.c; ctx.beginPath(); ctx.moveTo(p.x + cs * s, p.y + sn * s); ctx.lineTo(p.x - cs * s * 0.5 - sn * s * 0.4, p.y - sn * s * 0.5 + cs * s * 0.4); ctx.lineTo(p.x - cs * s * 0.5 + sn * s * 0.4, p.y - sn * s * 0.5 - cs * s * 0.4); ctx.closePath(); ctx.fill(); ctx.globalAlpha = 1; break;
      }
      case 'debris': {
        p.x += p.vx * dt; p.y += p.vy * dt; p.h += p.vh * dt; p.vh -= 520 * dt;
        if (p.h < 0) { p.h = 0; p.vh = -p.vh * 0.35; p.vx *= 0.5; p.vy *= 0.5; if (p.drop) p.life = Math.min(p.life, 0.12); }
        ctx.globalAlpha = Math.min(1, f * 3) * 0.3; ctx.fillStyle = '#000'; ctx.beginPath(); ctx.ellipse(p.x, p.y, p.s, p.s * 0.5, 0, 0, TAU); ctx.fill();
        ctx.globalAlpha = Math.min(1, f * 3); ctx.fillStyle = p.c;
        if (p.bone) { ctx.fillRect(p.x - p.s * 1.4, p.y - p.h - 1, p.s * 2.8, 2); } else if (p.coin) { const w = p.h > 0.5 ? Math.abs(Math.cos(p.life * 16)) * 0.8 + 0.2 : 1; ctx.beginPath(); ctx.ellipse(p.x, p.y - p.h, p.s * w, p.s, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = '#8a5a10'; ctx.lineWidth = 0.9; ctx.stroke(); ctx.fillStyle = '#fff2b0'; ctx.beginPath(); ctx.ellipse(p.x - p.s * 0.25 * w, p.y - p.h - p.s * 0.3, p.s * 0.3 * w, p.s * 0.3, 0, 0, TAU); ctx.fill(); } else { ctx.beginPath(); ctx.arc(p.x, p.y - p.h, p.s, 0, TAU); ctx.fill(); }
        ctx.globalAlpha = 1; break;
      }
      case 'sparkle': {
        p.x += (p.vx || 0) * dt; p.y += p.vy * dt;
        const s = p.s * Math.sin(Math.min(1, q * 3) * 1.57) * (0.5 + 0.5 * f);
        spr(ctx, p.x, p.y, s * 2.1, p.c, Math.min(1, f * 2) * 0.42, 0);
        ctx.globalAlpha = Math.min(1, f * 2); ctx.fillStyle = p.c; ctx.beginPath();
        if (p.plus) { ctx.rect(p.x - s, p.y - s * 0.3, s * 2, s * 0.6); ctx.rect(p.x - s * 0.3, p.y - s, s * 0.6, s * 2); }
        else { ctx.moveTo(p.x, p.y - s); ctx.lineTo(p.x + s * 0.25, p.y - s * 0.25); ctx.lineTo(p.x + s, p.y); ctx.lineTo(p.x + s * 0.25, p.y + s * 0.25); ctx.lineTo(p.x, p.y + s); ctx.lineTo(p.x - s * 0.25, p.y + s * 0.25); ctx.lineTo(p.x - s, p.y); ctx.lineTo(p.x - s * 0.25, p.y - s * 0.25); ctx.closePath(); }
        ctx.fill(); ctx.globalAlpha = 1; break;
      }
      case 'rays': {
        ctx.globalAlpha = 0.5 * f; ctx.fillStyle = p.c; const a0 = (p.spin || 0) * q + (p.x % 1);
        ctx.beginPath(); for (let i = 0; i < p.n; i++) { const a = a0 + i * TAU / p.n, r = p.r * (0.5 + 0.5 * q) * (i % 2 ? 0.7 : 1); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x + Math.cos(a - 0.07) * r, p.y + Math.sin(a - 0.07) * r); ctx.lineTo(p.x + Math.cos(a + 0.07) * r, p.y + Math.sin(a + 0.07) * r); ctx.closePath(); }
        ctx.fill(); ctx.globalAlpha = 1; break;
      }
      case 'pillar': {
        const w = p.w * (0.5 + 0.5 * f), a = Math.min(1, f * 2.5);
        const g = ctx.createLinearGradient(0, p.y, 0, p.y - p.h); g.addColorStop(0, 'rgba(' + p.c + ',' + (a * 0.5).toFixed(3) + ')'); g.addColorStop(0.6, 'rgba(' + p.c + ',' + (a * 0.22).toFixed(3) + ')'); g.addColorStop(1, 'rgba(' + p.c + ',0)');
        ctx.fillStyle = g; ctx.fillRect(p.x - w / 2, p.y - p.h, w, p.h);
        const g2 = ctx.createLinearGradient(0, p.y, 0, p.y - p.h * 0.8); g2.addColorStop(0, 'rgba(255,255,255,' + (a * 0.6).toFixed(3) + ')'); g2.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = g2; ctx.fillRect(p.x - w * 0.16, p.y - p.h * 0.8, w * 0.32, p.h * 0.8);
        spr(ctx, p.x, p.y, w * 1.15, p.c, a * 0.7, 0, 0.45); break;      // where it stands
      }
      case 'swirl': {
        ctx.strokeStyle = p.c; ctx.lineWidth = 2.6; ctx.globalAlpha = f; const r = p.r * (0.3 + 0.7 * f);
        for (let i = 0; i < 3; i++) { const a = p.ph + q * p.spin + i * TAU / 3; ctx.beginPath(); ctx.arc(p.x, p.y, Math.max(1, r), a, a + 1.5); ctx.stroke(); } ctx.globalAlpha = 1; break;
      }
      case 'tendril': {
        const g = Math.min(1, q * 3), L = p.len * g; ctx.strokeStyle = p.c; ctx.globalAlpha = Math.min(1, f * 2.5); ctx.lineWidth = p.thin ? 1.2 : 3.4 * (0.4 + 0.6 * f); ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.quadraticCurveTo(p.x + Math.cos(p.ang + p.curl * 0.5) * L * 0.6, p.y + Math.sin(p.ang + p.curl * 0.5) * L * 0.6, p.x + Math.cos(p.ang) * L, p.y + Math.sin(p.ang) * L); ctx.stroke(); ctx.lineCap = 'butt'; ctx.globalAlpha = 1; break;
      }
      case 'hitfx': {      // sparks thrown from the blow, each tapering to its end
        ctx.globalAlpha = f; ctx.fillStyle = p.c; ctx.beginPath();
        for (let i = 0; i < p.n; i++) { const a = p.ang + i * TAU / p.n + (i % 2) * 0.4, r0 = 2 + q * p.len * 0.6, r1 = r0 + p.len * (0.4 + 0.6 * f) * (i % 2 ? 0.6 : 1), cs = Math.cos(a), sn = Math.sin(a), w = 2.3 * f + 0.6; ctx.moveTo(p.x + cs * r0 - sn * w, p.y + sn * r0 + cs * w); ctx.lineTo(p.x + cs * r1, p.y + sn * r1); ctx.lineTo(p.x + cs * r0 + sn * w, p.y + sn * r0 - cs * w); ctx.closePath(); }
        ctx.fill(); ctx.globalAlpha = 1; spr(ctx, p.x, p.y, 4 + 9 * f, p.c, f, 1); break;
      }
      case 'crescent': {
        const sweep = p.wide ? 2.6 : 1.7, a0 = p.ang + q * 1.4, r = p.r * (0.85 + 0.15 * q), th = r * (p.wide ? 0.2 : 0.34) * f;
        ctx.globalAlpha = Math.min(1, f * 1.6) * 0.9; ctx.fillStyle = p.c; ctx.beginPath(); ctx.arc(p.x, p.y, r, a0, a0 + sweep);
        ctx.arc(p.x - Math.cos(a0 + sweep / 2) * th, p.y - Math.sin(a0 + sweep / 2) * th, r, a0 + sweep, a0, true); ctx.closePath(); ctx.fill();
        ctx.globalAlpha *= 0.6; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = Math.max(0.5, th * 0.22); ctx.beginPath(); ctx.arc(p.x, p.y, r, a0, a0 + sweep); ctx.stroke(); ctx.globalAlpha = 1; break;      // its bright leading edge
      }
      case 'slashfx': {
        const dx = p.x2 - p.x, dy = p.y2 - p.y, d = Math.hypot(dx, dy) || 1, nx = -dy / d, ny = dx / d, w = 5 * f, hx = p.x + dx * Math.min(1, q * 4), hy = p.y + dy * Math.min(1, q * 4);
        ctx.globalAlpha = f * 0.9; ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x + dx * 0.7 + nx * w, p.y + dy * 0.7 + ny * w); ctx.lineTo(hx, hy); ctx.lineTo(p.x + dx * 0.7 - nx * w, p.y + dy * 0.7 - ny * w); ctx.closePath(); ctx.fill();
        ctx.globalAlpha = f * 0.35; ctx.strokeStyle = '#bfe4ff'; ctx.lineWidth = 9 * f; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(hx, hy); ctx.stroke(); ctx.lineCap = 'butt'; ctx.globalAlpha = 1; spr(ctx, hx, hy, 9 * f + 2, '#dff0ff', f * 0.8, 1); break;
      }
      case 'beamfx': {
        const w = p.w * (p.heavy ? (0.55 + 0.45 * f + Math.sin(f * 60) * 0.06) : (0.4 + 0.6 * f));
        ctx.lineCap = 'round'; ctx.strokeStyle = p.c;
        ctx.globalAlpha = 0.28 * f; ctx.lineWidth = w * 2.2; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x2, p.y2); ctx.stroke();
        ctx.globalAlpha = 0.8 * f; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x2, p.y2); ctx.stroke();
        ctx.globalAlpha = f; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = Math.max(1, w * 0.36); ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x2, p.y2); ctx.stroke(); ctx.lineCap = 'butt';
        if (!p.heavy) { const t = Math.min(1, q * 2.2); ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(p.x + (p.x2 - p.x) * t, p.y + (p.y2 - p.y) * t, 2.6, 0, TAU); ctx.fill(); }
        else { ctx.globalAlpha = 0.7 * f; ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(p.x2, p.y2, w * 0.9, 0, TAU); ctx.fill(); }
        ctx.globalAlpha = 1; spr(ctx, p.x, p.y, w * 1.6 + 3, p.c, f * 0.8, 1); spr(ctx, p.x2, p.y2, w * 2.2 + 4, p.c, f * 0.9, 1); break;      // light where it leaves and where it lands
      }
      case 'boltfx': {
        const n = p.pts.length / 2 + 1, flick = f > 0.7 || (f > 0.3 && f < 0.5) ? 1 : 0.45;
        const path = function () { ctx.beginPath(); ctx.moveTo(p.x, p.y); for (let i = 1; i < n; i++) ctx.lineTo(p.x + (p.x2 - p.x) * i / n + p.pts[i * 2 - 2], p.y + (p.y2 - p.y) * i / n + p.pts[i * 2 - 1]); ctx.lineTo(p.x2, p.y2); };
        ctx.lineJoin = 'round'; ctx.globalAlpha = 0.35 * f * flick; ctx.strokeStyle = p.c; ctx.lineWidth = 8; path(); ctx.stroke();
        ctx.globalAlpha = f * flick; ctx.lineWidth = 3; path(); ctx.stroke(); ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.3; path(); ctx.stroke();
        if (n > 2) { const i = 1, bx = p.x + (p.x2 - p.x) * i / n + p.pts[0], by = p.y + (p.y2 - p.y) * i / n + p.pts[1]; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx + p.pts[1] * 1.2, by - p.pts[0] * 1.2); ctx.stroke(); }
        ctx.lineJoin = 'miter'; ctx.globalAlpha = 1; spr(ctx, p.x, p.y, 9, p.c, f * flick * 0.8, 1); spr(ctx, p.x2, p.y2, 15, p.c, f * flick, 1); break;
      }
      case 'conefx': {      // a breath of fire: white-hot at the mouth, cooling and thinning toward its edge
        const L = p.len * Math.min(1, 0.35 + q * 1.6);
        const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, L); g.addColorStop(0, 'rgba(255,246,190,0.95)'); g.addColorStop(0.3, 'rgba(255,190,70,0.85)'); g.addColorStop(0.7, 'rgba(230,90,30,0.6)'); g.addColorStop(1, 'rgba(160,40,20,0)');
        ctx.fillStyle = g;
        for (let i = 0; i < 2; i++) { ctx.globalAlpha = (i ? 0.6 : 0.8) * f; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.arc(p.x, p.y, L, p.ang - p.arc * (1 - i * 0.45), p.ang + p.arc * (1 - i * 0.45)); ctx.closePath(); ctx.fill(); }
        ctx.globalAlpha = 1; break;
      }
      case 'ghostfig': {      // a summons as it leaves: its figure, paling and rising
        const u = p.u;
        if (!LR || !u || !G.Fig.has(u)) break;
        ctx.save(); ctx.globalAlpha = f * f * 0.95;
        const s = 1 + q * 0.12; ctx.translate(p.x, p.y); ctx.scale(s, s); ctx.translate(-p.x, -p.y);
        G.Fig.draw(ctx, u, LR, null, p.x, p.y - (u.flying ? 18 : 0) - p.rise * q, false, true);
        ctx.restore(); break;
      }
      case 'glyph': {
        ctx.globalAlpha = Math.min(1, f * 2.5) * 0.8; ctx.strokeStyle = p.c; ctx.lineWidth = 1.6; const r = p.r * (0.7 + 0.3 * Math.min(1, q * 4));
        ctx.setLineDash([5, 4]); ctx.lineDashOffset = q * 30; ctx.beginPath(); ctx.ellipse(p.x, p.y, r, r * 0.8, 0, 0, TAU); ctx.stroke(); ctx.setLineDash([]); ctx.lineDashOffset = 0;
        ctx.beginPath(); for (let i = 0; i <= 3; i++) { const a = q * 3 + i * TAU / 3, x = p.x + Math.cos(a) * r * 0.8, y = p.y + Math.sin(a) * r * 0.64; if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); } ctx.stroke();
        ctx.globalAlpha = Math.min(1, f * 2.5) * 0.14; ctx.fillStyle = p.c; ctx.beginPath(); ctx.ellipse(p.x, p.y, r, r * 0.8, 0, 0, TAU); ctx.fill(); ctx.globalAlpha = 1; break;
      }
      case 'corpse': case 'gear': {
        if (!LR) break;
        // thrown by the blow: it flies, turning, comes down with a puff of dust, bounces once and slides to rest
        const age = p.max - p.life, drag = Math.exp(-(age < p.air ? 2.5 : 5.5) * dt);
        p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= drag; p.vy *= drag; p.spin *= Math.exp(-(age < p.air ? 0.8 : 4.5) * dt);
        const sp = Math.hypot(p.vx, p.vy);
        let lift = 0;
        if (age < p.air) lift = Math.sin(age / p.air * Math.PI);
        else { if (!p.hop) { p.hop = 1; if (sp > 40) for (let i = 0; i < 3; i++) add({ k: 'smoke', x: p.x + (rnd() - 0.5) * 8, y: p.y + (rnd() - 0.5) * 6, vx: p.vx * 0.15 + (rnd() - 0.5) * 30, vy: p.vy * 0.15 + (rnd() - 0.5) * 24, life: 0.45 + rnd() * 0.3, r: 4 + rnd() * 4, c: '150,134,110', a: 0.38 }); }
          const b = age - p.air, bt = p.air * 0.45; if (b < bt && p.k === 'corpse') lift = 0.3 * Math.sin(b / bt * Math.PI); }
        const u = p.u, a = Math.min(1, f / 0.5), sc = (0.72 + 0.28 * a) * (1 + lift * 0.22);          // whole for a while, then fading and shrinking away
        ctx.save(); ctx.globalAlpha = a * a;
        if (lift > 0.02) { ctx.fillStyle = 'rgba(0,0,0,' + (0.22 * a).toFixed(3) + ')'; ctx.beginPath(); ctx.ellipse(p.x + lift * 5, p.y + lift * 9, (p.k === 'gear' ? 6 : u.r), (p.k === 'gear' ? 3 : u.r * 0.7), 0, 0, TAU); ctx.fill(); }
        if (p.k === 'corpse' && age >= p.air) { const g = Math.min(1, (age - p.air) * 2.5); ctx.globalAlpha = 0.35 * a * g; ctx.fillStyle = p.sc; ctx.beginPath(); ctx.ellipse(p.x, p.y, u.r * 1.1 * (0.6 + 0.4 * g), u.r * 0.66 * (0.6 + 0.4 * g), 0, 0, TAU); ctx.fill(); ctx.globalAlpha = a * a; }      // blood pools under it once it lies still
        if (p.k === 'gear') { p.rot += p.spin * dt; G.Fig.drawGear(ctx, u, LR, p.x, p.y - lift * 5, p.rot, p.w); }
        else {
          u.cface += p.spin * dt; u.x = p.x; u.y = p.y - lift * 6;
          ctx.translate(u.x, u.y); ctx.scale(sc, sc); ctx.translate(-u.x, -u.y);
          G.Fig.drawCorpse(ctx, u, LR);
        }
        ctx.restore(); ctx.globalAlpha = 1; break;
      }
      case 'scorch': {
        const al = Math.min(1, f * 3) * Math.min(1, q * 30); ctx.fillStyle = p.c;
        spr(ctx, p.x, p.y, p.r * 1.08, p.c, 0.56 * al, 0, 0.85); ctx.fillStyle = p.c;      // soft at its edge
        ctx.globalAlpha = 0.16 * al; ctx.beginPath(); for (let i = 0; i < 11; i++) { const a = p.seed + i * 0.571, rr = p.r * (0.62 + ((p.seed * (i + 3) * 1.7) % 1) * 0.4), s = p.r * (0.1 + ((p.seed * (i + 5)) % 1) * 0.12); ctx.moveTo(p.x + Math.cos(a) * rr + s, p.y + Math.sin(a) * rr * 0.85); ctx.ellipse(p.x + Math.cos(a) * rr, p.y + Math.sin(a) * rr * 0.85, s, s * 0.7, a, 0, TAU); }
        ctx.fill(); ctx.globalAlpha = 1; break;
      }
      case 'cracks': {
        ctx.globalAlpha = 0.5 * Math.min(1, f * 3); ctx.strokeStyle = '#1a1612'; ctx.lineWidth = 1.8; ctx.beginPath();
        for (let i = 0; i < 7; i++) { const a = p.seed + i * 0.9, r1 = p.r * (0.5 + ((p.seed * (i + 2)) % 1) * 0.5), kx = Math.cos(a + 0.35) * r1 * 0.5, ky = Math.sin(a + 0.35) * r1 * 0.43; ctx.moveTo(p.x, p.y); ctx.lineTo(p.x + kx, p.y + ky); ctx.lineTo(p.x + Math.cos(a) * r1, p.y + Math.sin(a) * r1 * 0.86); }
        ctx.stroke(); ctx.globalAlpha = 1; break;
      }
      case 'arcwave': {
        const r = p.r0 + (p.r1 - p.r0) * (1 - f * f); ctx.globalAlpha = f * 0.8; ctx.strokeStyle = p.c; ctx.lineWidth = p.w * (0.4 + 0.6 * f); ctx.lineCap = 'round';
        ctx.beginPath(); ctx.arc(p.x, p.y, r, p.ang - p.arc, p.ang + p.arc); ctx.stroke(); ctx.lineCap = 'butt'; ctx.globalAlpha = 1; break;
      }
      case 'chev': { p.y += p.vy * dt; ctx.globalAlpha = Math.min(1, f * 2.5); ctx.strokeStyle = p.c; ctx.lineWidth = 2.4; ctx.lineJoin = 'round'; ctx.beginPath(); ctx.moveTo(p.x - p.s, p.y + p.s * 0.6); ctx.lineTo(p.x, p.y - p.s * 0.4); ctx.lineTo(p.x + p.s, p.y + p.s * 0.6); ctx.stroke(); ctx.lineJoin = 'miter'; ctx.globalAlpha = 1; break; }
      case 'streak': { p.y += p.vy * dt; ctx.globalAlpha = f; ctx.strokeStyle = p.c; ctx.lineWidth = 1.8; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x, p.y + p.len); ctx.stroke(); ctx.globalAlpha = 1; break; }
      case 'hexfx': {
        const r = p.r1 + (p.r0 - p.r1) * f * f, n = p.sides || 6; ctx.globalAlpha = Math.min(1, q * 3) * Math.min(1, f * 4); ctx.strokeStyle = p.c; ctx.lineWidth = 2.4;
        ctx.beginPath(); for (let i = 0; i <= n; i++) { const a = i * TAU / n + 0.52 + f * 1.2, x = p.x + Math.cos(a) * r, y = p.y + Math.sin(a) * r; if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); } ctx.stroke();
        ctx.globalAlpha *= 0.16; ctx.fillStyle = p.c; ctx.fill(); ctx.globalAlpha = 1; break;
      }
      case 'toss': {
        const d = Math.hypot(p.tx - p.x, p.ty - p.y), h = Math.sin(Math.PI * q) * Math.min(110, 30 + d * 0.3), x = p.x + (p.tx - p.x) * q, y = p.y + (p.ty - p.y) * q;
        ctx.fillStyle = 'rgba(0,0,0,0.22)'; ctx.beginPath(); ctx.ellipse(x, y + 2, 5, 2.5, 0, 0, TAU); ctx.fill();
        ctx.save(); ctx.translate(x, y - h - 4); ctx.rotate(q * 9 + p.x);
        if (p.what === 'net') netAt(ctx, 5 + q * 11, 1, 0);
        else if (p.what === 'bomb') { ctx.fillStyle = p.col || '#444'; ctx.strokeStyle = 'rgba(20,30,40,0.8)'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(0, 0, 7, 0, TAU); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(-2, -2.4, 2.4, 0, TAU); ctx.fill(); }
        else { ctx.fillStyle = '#c8501e'; ctx.strokeStyle = 'rgba(30,16,10,0.8)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(0, 1.5, 4.4, 0, TAU); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#8a7a5a'; ctx.fillRect(-1.6, -6, 3.2, 4); ctx.fillStyle = '#ffe070'; ctx.beginPath(); ctx.arc(0, -7.5, 2 + Math.sin(q * 60) * 0.8, 0, TAU); ctx.fill(); }
        ctx.restore();
        if (!p.done && f < 0.08) { p.done = 1; if (p.boom && LR) boom(LR, p.tx, p.ty, p.br, p.boom); }
        break;
      }
      case 'icecase': {
        const a = Math.min(1, q * 8) * Math.min(1, f * 5), r = p.r + 5; ctx.globalAlpha = 0.5 * a; ctx.fillStyle = '#bfeaff'; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.2;
        ctx.beginPath(); for (let i = 0; i < 10; i++) { const an = p.seed + i * TAU / 10, rr = i % 2 ? r * 0.92 : r * (1.25 + ((p.seed * (i + 2)) % 1) * 0.3), x = p.x + Math.cos(an) * rr, y = p.y + Math.sin(an) * rr; if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); } ctx.closePath(); ctx.fill();
        ctx.globalAlpha = 0.9 * a; ctx.stroke(); ctx.beginPath(); ctx.moveTo(p.x - r * 0.5, p.y - r * 0.2); ctx.lineTo(p.x - r * 0.1, p.y - r * 0.6); ctx.moveTo(p.x + r * 0.1, p.y + r * 0.3); ctx.lineTo(p.x + r * 0.5, p.y - r * 0.1); ctx.stroke(); ctx.globalAlpha = 1; break;
      }
      case 'netfx': {
        const a = Math.min(1, q * 20) * Math.min(1, f * 3), r = p.r; ctx.globalAlpha = 0.8 * a; ctx.strokeStyle = '#d8d0b0'; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, TAU); ctx.arc(p.x, p.y, r * 0.55, 0, TAU); for (let i = 0; i < 6; i++) { const an = i * Math.PI / 6 + 0.2; ctx.moveTo(p.x + Math.cos(an) * r, p.y + Math.sin(an) * r); ctx.lineTo(p.x - Math.cos(an) * r, p.y - Math.sin(an) * r); } ctx.stroke();
        ctx.fillStyle = '#6a6a6a'; for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.arc(p.x + Math.cos(i * 1.047) * r, p.y + Math.sin(i * 1.047) * r, 1.8, 0, TAU); ctx.fill(); } ctx.globalAlpha = 1; break;
      }
      case 'bannerfx': {
        const a = Math.min(1, f * 6), drop = Math.max(0, 1 - q * 30) * 40, x = p.x, y = p.y - drop, T = q * p.max;
        ctx.globalAlpha = a; ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.beginPath(); ctx.ellipse(x + 6, p.y + 4, 9, 4, 0, 0, TAU); ctx.fill();
        ctx.strokeStyle = '#4a3a28'; ctx.lineWidth = 2.6; ctx.beginPath(); ctx.moveTo(x, y + 2); ctx.lineTo(x, y - 46); ctx.stroke();
        ctx.fillStyle = p.c; ctx.strokeStyle = 'rgba(20,40,20,0.7)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x, y - 46);
        for (let i = 1; i <= 6; i++) ctx.lineTo(x + i * 5, y - 46 + Math.sin(T * 6 - i * 0.9) * 2 * i / 6);
        for (let i = 6; i >= 1; i--) ctx.lineTo(x + i * 5, y - 26 + Math.sin(T * 6 - i * 0.9) * 2 * i / 6 - (i === 6 ? 5 : 0));
        ctx.lineTo(x, y - 26); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(x + 13, y - 36 + Math.sin(T * 6 - 2.4) * 1.2, 3.4, 0, TAU); ctx.fill();
        ctx.fillStyle = '#e8c060'; ctx.beginPath(); ctx.arc(x, y - 47, 2.6, 0, TAU); ctx.fill(); ctx.globalAlpha = 1; break;
      }
      case 'soul': {
        const y = p.y - q * 90, x = p.x + Math.sin(q * 9 + p.ph) * 7, a = Math.min(1, f * 2) * Math.min(1, q * 6);
        spr(ctx, x, y, 17, '210,235,255', a * 0.5, 0);
        ctx.fillStyle = 'rgba(235,245,255,' + (a * 0.85).toFixed(3) + ')'; ctx.beginPath(); ctx.arc(x, y, 3.6, 0, TAU); ctx.moveTo(x - 3, y + 1); ctx.quadraticCurveTo(x + Math.sin(q * 12) * 4, y + 12, x, y + 20); ctx.quadraticCurveTo(x + Math.sin(q * 12) * 4, y + 10, x + 3, y + 1); ctx.fill(); break;
      }
      default: break;
    }
  }

  // ---------------- missiles in flight ----------------
  function trail(ctx, x, y, nx, ny, col, r, n, step) { for (let i = n; i >= 1; i--) spr(ctx, x - nx * i * step, y - ny * i * step, r * (1 - i / (n + 1.5)) * 1.55, col, 0.66 * (1 - i / (n + 1)), 0); }
  function projs(ctx, sim, R) {
    const ps = sim.projs, t = R.time;
    for (let i = 0; i < ps.length; i++) {
      const p = ps[i], c = PROJ_COL[p.kind] || '#fff', k = p.kind;
      if (p.wait > 0) continue;
      if (!R.all && (p.y < R.camY - 60 || p.y > R.camY + R.viewH + 80)) continue;
      let h = 15, vx = p.vx, vy = p.vy;      // shot from the height of the bigger bodies
      if (p.lob) { const f = p.tt / p.T; h = p.h + 4; vx = (p.tx - p.sx) / p.T; vy = (p.ty - p.sy) / p.T - Math.PI * Math.cos(Math.PI * f) * p.arcH / p.T; }
      const s = Math.sqrt(vx * vx + vy * vy) || 1, nx = vx / s, ny = vy / s, x = p.x, y = p.y - h, ang = Math.atan2(ny, nx);
      const big = k === 'boulder' ? 9 : k === 'shell' || k === 'bomb' ? 6 : k === 'fireball' ? 7 : 4;
      ctx.fillStyle = 'rgba(0,0,0,' + Math.max(0.08, 0.26 - h * 0.0016).toFixed(3) + ')'; ctx.beginPath(); ctx.ellipse(p.x, p.y + 2, big * (1 + h * 0.004), big * 0.5 * (1 + h * 0.004), 0, 0, TAU); ctx.fill();
      ctx.save(); ctx.translate(x, y); ctx.scale(1.8, 1.8); ctx.translate(-x, -y);      // missiles are drawn to the scale of the bigger bodies
      switch (k) {
        case 'dart': case 'spine': {      // a blowpipe dart (bright fletch) or a long bone spine
          const len = k === 'spine' ? 17 : 9;
          ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
          ctx.strokeStyle = 'rgba(255,255,255,0.2)'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(-len - 12, 0); ctx.lineTo(-len, 0); ctx.stroke();
          ctx.fillStyle = k === 'spine' ? '#e8e0c8' : '#3a3428'; ctx.strokeStyle = 'rgba(20,18,16,0.7)'; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.moveTo(3, 0); ctx.lineTo(-len, -(k === 'spine' ? 2.2 : 0.9)); ctx.lineTo(-len, k === 'spine' ? 2.2 : 0.9); ctx.closePath(); ctx.fill(); ctx.stroke();
          if (k === 'dart') { ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(-len + 2, 0); ctx.lineTo(-len - 3, -2.6); ctx.lineTo(-len - 1.5, 0); ctx.lineTo(-len - 3, 2.6); ctx.closePath(); ctx.fill(); ctx.fillStyle = '#2a6ad8'; ctx.fillRect(-len - 1, -0.7, 2, 1.4); spr(ctx, 3, 0, 3, '#a8f040', 0.9, 1); }
          else { ctx.fillStyle = '#b8a888'; ctx.fillRect(-len + 2, -0.5, len - 4, 1); }
          ctx.restore(); break;
        }
        case 'rocket': {      // a paper-wrapped rocket: red body, pointed cap, a hissing tail of fire and smoke
          trail(ctx, x, y, nx, ny, 'rgb(170,160,150)', 4.4, 6, 6); trail(ctx, x, y, nx, ny, '#ff8a2a', 2.6, 3, 4);
          ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
          ctx.fillStyle = '#b8402a'; ctx.strokeStyle = 'rgba(20,14,12,0.8)'; ctx.lineWidth = 0.9; ctx.beginPath(); ctx.rect(-7, -2.1, 9, 4.2); ctx.fill(); ctx.stroke();
          ctx.fillStyle = '#e0b050'; ctx.fillRect(-4.5, -2.1, 1.6, 4.2);
          ctx.fillStyle = '#e8dcc0'; ctx.beginPath(); ctx.moveTo(2, -2.1); ctx.lineTo(6, 0); ctx.lineTo(2, 2.1); ctx.closePath(); ctx.fill(); ctx.stroke();
          ctx.restore();
          spr(ctx, x - nx * 8, y - ny * 8, 4 + Math.sin(t * 50 + i) * 1.2, '#ffd060', 1, 1); break;
        }
        case 'arrow': case 'bolt': case 'javelin': case 'ballista': case 'thorn': {
          const len = k === 'ballista' ? 30 : k === 'javelin' ? 20 : k === 'bolt' ? 11 : k === 'thorn' ? 10 : 15, w = k === 'ballista' ? 3 : 1.7;
          ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
          if (k === 'thorn') { ctx.fillStyle = '#5a8a2a'; ctx.beginPath(); ctx.moveTo(2, 0); ctx.lineTo(-len, -2.6); ctx.lineTo(-len, 2.6); ctx.closePath(); ctx.fill(); ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(2, 0); ctx.lineTo(-len * 0.6, -1.2); ctx.lineTo(-len * 0.6, 1.2); ctx.closePath(); ctx.fill(); ctx.restore(); break; }
          ctx.strokeStyle = 'rgba(255,255,255,0.22)'; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(-len - 14, 0); ctx.lineTo(-len, 0); ctx.stroke();
          ctx.strokeStyle = k === 'bolt' ? '#4a3a2a' : '#b89a64'; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(-len, 0); ctx.lineTo(-2, 0); ctx.stroke();
          ctx.fillStyle = '#dfe4ea'; ctx.beginPath(); ctx.moveTo(3, 0); ctx.lineTo(-3 - w, -1.6 - w * 0.7); ctx.lineTo(-3 - w, 1.6 + w * 0.7); ctx.closePath(); ctx.fill();
          if (k !== 'javelin') { ctx.strokeStyle = k === 'ballista' ? '#c8503c' : '#f4f0e4'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(-len, 0); ctx.lineTo(-len - 3, -2.6); ctx.moveTo(-len, 0); ctx.lineTo(-len - 3, 2.6); ctx.moveTo(-len + 3, 0); ctx.lineTo(-len, -2.6); ctx.moveTo(-len + 3, 0); ctx.lineTo(-len, 2.6); ctx.stroke(); }
          ctx.restore(); break;
        }
        case 'stone': case 'boulder': {
          const r = k === 'boulder' ? 8.5 : 3.2, a = t * (k === 'boulder' ? 6 : 12) + i;
          ctx.fillStyle = '#5e5648'; ctx.strokeStyle = 'rgba(20,18,16,0.7)'; ctx.lineWidth = 1; ctx.beginPath(); for (let j = 0; j < 6; j++) { const q = a + j * TAU / 6, rr = r * (j % 2 ? 0.82 : 1); if (j) ctx.lineTo(x + Math.cos(q) * rr, y + Math.sin(q) * rr); else ctx.moveTo(x + Math.cos(q) * rr, y + Math.sin(q) * rr); } ctx.closePath(); ctx.fill(); ctx.stroke();
          ctx.fillStyle = c; ctx.beginPath(); for (let j = 0; j < 6; j++) { const q = a + j * TAU / 6, rr = r * 0.6 * (j % 2 ? 0.82 : 1), px = x - r * 0.16 + Math.cos(q) * rr, py = y - r * 0.2 + Math.sin(q) * rr; if (j) ctx.lineTo(px, py); else ctx.moveTo(px, py); } ctx.closePath(); ctx.fill();      // the face of it the sun is on
          ctx.fillStyle = 'rgba(255,250,235,0.3)'; ctx.beginPath(); ctx.arc(x - r * 0.3, y - r * 0.34, r * 0.22, 0, TAU); ctx.fill(); break;
        }
        case 'shot': ctx.strokeStyle = 'rgba(255,240,180,0.5)'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(x - nx * 16, y - ny * 16); ctx.lineTo(x, y); ctx.stroke(); ctx.fillStyle = '#fff6d0'; ctx.beginPath(); ctx.arc(x, y, 2.2, 0, TAU); ctx.fill(); break;
        case 'bomb': case 'shell': {
          trail(ctx, x, y, nx, ny, 'rgb(150,144,136)', 4, 4, 7);
          { const g = ctx.createRadialGradient(x - 2, y - 2.4, 0.4, x, y, 6.2); g.addColorStop(0, '#8a8a96'); g.addColorStop(0.3, '#3a3a42'); g.addColorStop(1, '#0e0e12'); ctx.fillStyle = g; } ctx.strokeStyle = 'rgba(0,0,0,0.7)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(x, y, 6, 0, TAU); ctx.fill(); ctx.stroke();
          const fz = 2.4 + Math.sin(t * 40 + i) * 1.2; spr(ctx, x - nx * 7, y - ny * 7, fz * 1.9, '#ffc040', 1, 1); break;
        }
        case 'fire': case 'fireball': {
          const r = k === 'fireball' ? 7.5 : 4.6, fl = 1 + Math.sin(t * 30 + i) * 0.12;
          spr(ctx, x, y, r * 3.4, '255,130,40', 0.5, 0);
          trail(ctx, x, y, nx, ny, '#b8321a', r * 1.1, 5, r * 0.9); trail(ctx, x, y, nx, ny, '#ff8a2a', r * 0.9, 4, r * 0.8);
          spr(ctx, x, y, r * fl * 1.6, '#ff8a2a', 1, 1); spr(ctx, x + nx, y + ny, r, '#ffe070', 1, 1); break;
        }
        case 'ice': {
          trail(ctx, x, y, nx, ny, '#d8f4ff', 3, 4, 6);
          ctx.save(); ctx.translate(x, y); ctx.rotate(ang); ctx.fillStyle = '#7ad0f8'; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(8, 0); ctx.lineTo(0, -3.4); ctx.lineTo(-7, 0); ctx.lineTo(0, 3.4); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#e8faff'; ctx.beginPath(); ctx.moveTo(8, 0); ctx.lineTo(0, -3.4); ctx.lineTo(-1, 0); ctx.closePath(); ctx.fill(); ctx.restore(); break;
        }
        case 'spark': {
          spr(ctx, x, y, 13, '160,200,255', 0.6, 0); ctx.strokeStyle = '#e8f2ff'; ctx.lineWidth = 1.2; ctx.beginPath();
          for (let j = 0; j < 4; j++) { const a = rnd() * TAU; ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * 5 + (rnd() - 0.5) * 4, y + Math.sin(a) * 5 + (rnd() - 0.5) * 4); ctx.lineTo(x + Math.cos(a) * 9, y + Math.sin(a) * 9); }
          ctx.stroke(); ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(x, y, 2.6, 0, TAU); ctx.fill(); break;
        }
        case 'note': {
          const by = y + Math.sin(t * 14 + i) * 2.4; spr(ctx, x, by, 13, '255,160,216', 0.55, 0);
          ctx.fillStyle = c; ctx.strokeStyle = c; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.ellipse(x - 1.5, by + 3, 3.4, 2.6, -0.4, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.moveTo(x + 1.4, by + 2.4); ctx.lineTo(x + 1.4, by - 7); ctx.quadraticCurveTo(x + 6, by - 6, x + 5.4, by - 2); ctx.stroke(); break;
        }
        case 'holy': {
          spr(ctx, x, y, 14, '255,246,192', 0.6, 0); trail(ctx, x, y, nx, ny, '#fff6c0', 3, 4, 6);
          const r = 6.5 + Math.sin(t * 20 + i); ctx.fillStyle = '#fffbe6'; ctx.beginPath(); for (let j = 0; j < 8; j++) { const a = j * TAU / 8 + t * 3, rr = j % 2 ? r * 0.36 : r; if (j) ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); else ctx.moveTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } ctx.closePath(); ctx.fill(); break;
        }
        case 'web': {
          ctx.strokeStyle = 'rgba(240,240,248,0.8)'; ctx.lineWidth = 1; ctx.beginPath(); for (let j = 0; j < 6; j++) { const a = t * 5 + j * TAU / 6; ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * 8, y + Math.sin(a) * 8); } ctx.stroke(); ctx.beginPath(); ctx.arc(x, y, 5, 0, TAU); ctx.stroke(); ctx.fillStyle = '#f4f4fa'; ctx.beginPath(); ctx.arc(x, y, 2.6, 0, TAU); ctx.fill(); break;
        }
        case 'mire': {      // a gob of bog mud, dripping
          trail(ctx, x, y, nx, ny, '#5a6428', 3.2, 4, 5); ctx.fillStyle = '#4a5224'; ctx.beginPath(); ctx.arc(x, y, 5.4, 0, TAU); ctx.fill(); ctx.fillStyle = '#8a9a3a'; ctx.beginPath(); ctx.arc(x - 1.2, y - 1.4, 3, 0, TAU); ctx.fill(); ctx.fillStyle = '#c8e070'; ctx.beginPath(); ctx.arc(x - 2, y - 2.2, 1.1, 0, TAU); ctx.fill(); break;
        }
        case 'acid': {
          spr(ctx, x, y, 11, '#b8e040', 0.45, 0); trail(ctx, x, y, nx, ny, '#8ab820', 3.4, 4, 6); ctx.fillStyle = '#8ab820'; ctx.beginPath(); ctx.arc(x, y, 5, 0, TAU); ctx.fill(); ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x - 1, y - 1, 3.4, 0, TAU); ctx.fill(); ctx.fillStyle = '#f0ffb0'; ctx.beginPath(); ctx.arc(x - 1.6, y - 1.8, 1.3, 0, TAU); ctx.fill(); break;
        }
        case 'rune': case 'hex': {
          spr(ctx, x, y, 14, k === 'rune' ? '110,224,216' : '176,96,224', 0.55, 0); trail(ctx, x, y, nx, ny, c, 3, 3, 6);
          ctx.save(); ctx.translate(x, y); ctx.rotate(t * (k === 'rune' ? 6 : -5) + i); ctx.strokeStyle = c; ctx.lineWidth = 1.6; ctx.beginPath();
          if (k === 'rune') { ctx.rect(-4.4, -4.4, 8.8, 8.8); ctx.moveTo(0, -6.2); ctx.lineTo(6.2, 0); ctx.lineTo(0, 6.2); ctx.lineTo(-6.2, 0); ctx.closePath(); } else { ctx.moveTo(0, -6.5); ctx.lineTo(5.6, 3.3); ctx.lineTo(-5.6, 3.3); ctx.closePath(); }
          ctx.stroke(); ctx.restore(); ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(x, y, 1.7, 0, TAU); ctx.fill(); break;
        }
        case 'shadow': {
          spr(ctx, x, y, 14, '110,60,190', 0.6, 0); trail(ctx, x, y, nx, ny, '#3a1c6a', 5, 5, 6);
          ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x, y, 5, 0, TAU); ctx.fill(); ctx.fillStyle = '#12061e'; ctx.beginPath(); ctx.arc(x, y, 2.8, 0, TAU); ctx.fill(); break;
        }
        default: {                                     // arcane, orb and anything unnamed: a glowing mote with two sparks circling it
          spr(ctx, x, y, 14, c, 0.55, 0); trail(ctx, x, y, nx, ny, c, 3.6, 4, 6);
          spr(ctx, x, y, 7.6, c, 1, 1); ctx.fillStyle = '#ffffff';
          if (k === 'arcane') for (let j = 0; j < 2; j++) { const a = t * 12 + j * Math.PI + i; ctx.beginPath(); ctx.arc(x + Math.cos(a) * 7, y + Math.sin(a) * 4, 1.3, 0, TAU); ctx.fill(); }
        }
      }
      ctx.restore();
    }
  }

  // ---------------- an area about to burst: the circle fills as the moment comes ----------------
  function zones(ctx, sim, R) {
    const zs = sim.zones, t = R.time;
    for (let i = 0; i < zs.length; i++) {
      const z = zs[i];
      if (z.neutral) { hzShadow(ctx, z, R); continue; }            // the land's own attacks have no circle: only the shadow of what is coming
      if (!R.all && (z.y < R.camY - 200 || z.y > R.camY + R.viewH + 200)) continue;
      const col = ZONE_COL[z.kind] || [235, 205, 160], cs = col[0] + ',' + col[1] + ',' + col[2];
      const f = Math.max(0, Math.min(1, 1 - z.warn / (z.w0 || 1))), ours = z.side === 0 && !z.neutral, pulse = 0.5 + 0.5 * Math.sin(t * (9 + 16 * f)), k = ours ? 0.55 : 1;
      ctx.fillStyle = 'rgba(' + cs + ',' + (k * (0.07 + 0.07 * f)).toFixed(3) + ')'; ctx.beginPath(); ctx.arc(z.x, z.y, z.r, 0, TAU); ctx.fill();
      ctx.fillStyle = 'rgba(' + cs + ',' + (k * (0.13 + 0.1 * pulse)).toFixed(3) + ')'; ctx.beginPath(); ctx.arc(z.x, z.y, z.r * f, 0, TAU); ctx.fill();
      ctx.strokeStyle = ours ? 'rgba(255,255,255,0.4)' : 'rgba(' + cs + ',' + (0.6 + 0.35 * pulse).toFixed(3) + ')'; ctx.lineWidth = ours ? 1.4 : 2.4;
      ctx.setLineDash([9, 6]); ctx.lineDashOffset = -t * 22; ctx.beginPath(); ctx.arc(z.x, z.y, z.r, 0, TAU); ctx.stroke(); ctx.setLineDash([]); ctx.lineDashOffset = 0;
      // what is coming shows in the middle of it
      const a = k * (0.35 + 0.45 * f);
      ctx.strokeStyle = 'rgba(' + cs + ',' + a.toFixed(3) + ')'; ctx.fillStyle = 'rgba(' + cs + ',' + a.toFixed(3) + ')'; ctx.lineWidth = 1.6;
      if (z.kind === 'vortex' || z.kind === 'rift' || z.kind === 'time') { for (let j = 0; j < 3; j++) { const an = t * (z.kind === 'time' ? -1.6 : 3) * (1 + f) + j * TAU / 3; ctx.beginPath(); ctx.arc(z.x, z.y, z.r * (0.25 + 0.2 * j), an, an + 1.6); ctx.stroke(); } }
      else if (z.kind === 'web') { ctx.lineWidth = 0.9; ctx.beginPath(); for (let j = 0; j < 8; j++) { const an = j * TAU / 8; ctx.moveTo(z.x, z.y); ctx.lineTo(z.x + Math.cos(an) * z.r * f, z.y + Math.sin(an) * z.r * f); } ctx.stroke(); }
      else if (z.kind === 'grave') { ctx.lineWidth = 1.4; ctx.beginPath(); for (let j = 0; j < 6; j++) { const an = j * 1.05 + i; ctx.moveTo(z.x, z.y); ctx.lineTo(z.x + Math.cos(an + 0.3) * z.r * 0.4 * f, z.y + Math.sin(an + 0.3) * z.r * 0.4 * f); ctx.lineTo(z.x + Math.cos(an) * z.r * 0.8 * f, z.y + Math.sin(an) * z.r * 0.8 * f); } ctx.stroke(); }
      else if (z.kind === 'holy') { ctx.beginPath(); for (let j = 0; j < 8; j++) { const an = j * TAU / 8 + t * 0.6; ctx.moveTo(z.x, z.y); ctx.lineTo(z.x + Math.cos(an - 0.06) * z.r * f, z.y + Math.sin(an - 0.06) * z.r * f); ctx.lineTo(z.x + Math.cos(an + 0.06) * z.r * f, z.y + Math.sin(an + 0.06) * z.r * f); ctx.closePath(); } ctx.globalAlpha = 0.4; ctx.fill(); ctx.globalAlpha = 1; }
      else { for (let j = 0; j < 7; j++) { const an = j * 0.9 + t * (0.6 + j * 0.1), rr = z.r * (0.2 + 0.6 * ((j * 0.37) % 1)), rise = (t * 34 + j * 13) % 16; ctx.beginPath(); ctx.arc(z.x + Math.cos(an) * rr, z.y + Math.sin(an) * rr * 0.9 - rise, (2 + (j % 3)) * (1 - rise / 20), 0, TAU); ctx.fill(); } }
    }
  }

  // ---------------- the land's own attacks ----------------
  // No circle on the ground: something comes flying in from off the screen - a lava bomb, a great snowball, a glob of silk -
  // and lands where the blow falls. Its shadow runs along the ground beneath it, growing and darkening as it comes down.
  // How it comes varies: lobbed from the side, dropped from on high, or skimming in low.
  const HZ = new WeakMap();
  const HZ_R = { vent: 13, blizzard: 26, web: 11, gas: 15, grave: 11, rift: 14, spores: 14, grassfire: 13, wards: 12, sinkhole: 16, lightning: 11, glamour: 13 };
  // what lies under it: a sand devil throws a dusty patch, a glowing or fey thing only a faint shadow
  const HZ_SH = { sinkhole: ['96,74,40', 0.75], lightning: ['0,0,0', 0.45], glamour: ['0,0,0', 0.6] };
  function hzSetup(z, R) {
    const W = 880, top = R.camY, r1 = rnd(), r2 = rnd(), r3 = rnd(), r4 = rnd(), k = z.kind;
    const side = function (H0, H1) { const left = z.x < W / 2 ? r1 < 0.7 : r1 < 0.3; return { mode: 'lob', dx: (left ? -70 : W + 70) - z.x, dy: -260 + r2 * 340, H: H0 + r3 * (H1 - H0) }; };
    const above = function (H0, H1) { return { mode: 'lob', dx: -300 + r2 * 600, dy: top - 90 - z.y, H: H0 + r3 * (H1 - H0) }; };
    const fall = function (H0, H1, d0, d1) { const a = -Math.PI * (0.15 + r2 * 0.7), d = d0 + r3 * (d1 - d0); return { mode: 'fall', dx: Math.cos(a) * d, dy: Math.sin(a) * d, H: H0 + r1 * (H1 - H0) }; };
    let o;
    if (k === 'vent') o = r1 < 0.45 ? side(200, 320) : r1 < 0.8 ? above(160, 280) : fall(620, 760, 120, 260);
    else if (k === 'blizzard') o = r1 < 0.6 ? fall(620, 780, 200, 380) : side(120, 200);
    else if (k === 'web') o = r1 < 0.65 ? side(50, 110) : fall(560, 660, 40, 140);
    else if (k === 'gas') o = r1 < 0.6 ? side(90, 150) : above(90, 150);
    else if (k === 'grave') { o = r1 < 0.6 ? side(0, 0) : above(0, 0); o.mode = 'skim'; }
    // a puffball flung from the wood, tumbling: thrown from the trees at the side, or over the column from ahead
    else if (k === 'spores') o = r4 < 0.6 ? side(80, 160) : above(100, 170);
    // a blazing tumbleweed: mostly bounding in on the wind, now and then flung high by a gust
    else if (k === 'grassfire') { o = side(150, 230); if (r4 < 0.75) { o.mode = 'roll'; o.hops = r2 < 0.5 ? 2 : 3; o.H = 22 + r3 * 32; } }
    // a ward-stone off the old walls, tumbling end over end: thrown from the side or from ahead, or dropped from on high
    else if (k === 'wards') o = r4 < 0.5 ? side(110, 200) : r4 < 0.85 ? above(120, 210) : fall(560, 680, 60, 180);
    // a dust devil wandering in over the sand along the ground
    else if (k === 'sinkhole') { o = r4 < 0.6 ? side(0, 0) : above(0, 0); o.mode = 'whirl'; }
    // ball lightning loosed from the storm: down from the clouds, or drifting in from ahead, never quite straight
    else if (k === 'lightning') { o = r4 < 0.7 ? fall(640, 800, 30, 180) : above(140, 240); o.jit = 7 + r3 * 6; }
    // a fey moth fluttering in low, looping as it comes
    else if (k === 'glamour') { o = r4 < 0.6 ? side(0, 0) : above(0, 0); o.mode = 'skim'; o.lift = 44 + r3 * 26; o.wob = 46; o.wf = 7; o.bob = 14; o.bf = 9; }
    else o = r1 < 0.65 ? fall(640, 780, 60, 220) : side(60, 110);
    if (R.all) { const d = Math.hypot(o.dx, o.dy) || 1, m = Math.min(1, 100 / d); o.dx *= m; o.dy *= m; o.H = o.mode === 'fall' ? 120 : Math.min(o.H, 50); }
    o.seed = rnd() * 100; o.trail = 0; HZ.set(z, o); return o;
  }
  // where it is at f (0..1): ground point and height above it
  function hzAt(z, o, f, out) {
    const g = 1 - f; out.x = z.x + o.dx * g; out.y = z.y + o.dy * g;
    if (o.mode === 'lob') out.h = 4 * o.H * f * g + 6 * g;
    else if (o.mode === 'fall') out.h = o.H * (1 - f * f);
    else if (o.mode === 'roll') { const d = Math.hypot(o.dx, o.dy) || 1, w = Math.sin(f * 5 + o.seed) * 18 * g; out.x += -o.dy / d * w; out.y += o.dx / d * w; out.h = Math.abs(Math.sin(f * Math.PI * o.hops)) * o.H * (1.2 - 0.4 * f); }
    else if (o.mode === 'whirl') { const d = Math.hypot(o.dx, o.dy) || 1, w = (Math.sin(f * 7 + o.seed) * 34 + Math.sin(f * 23 + o.seed * 2) * 6) * g; out.x += -o.dy / d * w; out.y += o.dx / d * w; out.h = 0; }
    else { const d = Math.hypot(o.dx, o.dy) || 1, w = Math.sin(f * (o.wf || 11) + o.seed) * (o.wob || 26) * g; out.x += -o.dy / d * w; out.y += o.dx / d * w; out.h = ((o.lift || 30) + Math.sin(f * (o.bf || 14) + o.seed) * (o.bob || 8)) * Math.min(1, g / 0.16); }
    if (o.jit) { out.x += Math.sin(f * 47 + o.seed) * o.jit * g; out.y += Math.sin(f * 31 + o.seed * 1.7) * o.jit * 0.5 * g; }
    return out;
  }
  const HP = { x: 0, y: 0, h: 0 }, HP2 = { x: 0, y: 0, h: 0 };
  function hzShadow(ctx, z, R) {
    const o = HZ.get(z) || hzSetup(z, R), f = Math.max(0, Math.min(1, 1 - z.warn / (z.w0 || 1))), p = hzAt(z, o, f, HP), br = HZ_R[z.kind] || 12;
    const sh = HZ_SH[z.kind], c = sh ? sh[0] : '0,0,0';
    const near = 1 - Math.min(1, p.h / 420), r = br * (1.5 - 0.5 * near) * (z.kind === 'blizzard' ? 1.15 : 1), a = (0.07 + 0.25 * near * near) * (sh ? sh[1] : 1);
    spr(ctx, p.x, p.y + 2, r * 1.7, c, Math.min(1, a * 2.6), 0, 0.56);      // soft at its edge, darkest under the middle
    if (z.kind === 'lightning') { spr(ctx, p.x, p.y + 2, r * 2.2, '170,200,255', 0.1 + 0.36 * near * near, 0, 0.56); }   // its light on the ground
  }
  function hazards(ctx, sim, R, dt) {
    const zs = sim.zones, t = R.time; P = R.parts; LR = R;
    for (let i = 0; i < zs.length; i++) {
      const z = zs[i]; if (!z.neutral) continue;
      const o = HZ.get(z) || hzSetup(z, R), f = Math.max(0, Math.min(1, 1 - z.warn / (z.w0 || 1))), p = hzAt(z, o, f, HP), q = hzAt(z, o, Math.min(1, f + 0.02), HP2);
      const x = p.x, y = p.y - p.h, ang = Math.atan2((q.y - q.h) - y, q.x - x), k = z.kind, sc = 1 + Math.min(0.5, p.h / 1100), br = (HZ_R[k] || 12) * sc, nx = Math.cos(ang), ny = Math.sin(ang);
      // what it leaves in the air behind it
      o.trail -= dt || 0;
      if (o.trail <= 0 && dt > 0 && P.length < 600) {            // (nothing is shed while the game is paused, or it piles up where it hangs)
        o.trail = k === 'web' || k === 'grave' || k === 'wards' ? 0.05 : k === 'glamour' ? 0.04 : 0.035;
        if (k === 'vent') { add({ k: 'smoke', x: x - nx * br, y: y - ny * br, vx: (rnd() - 0.5) * 16, vy: -10, life: 0.9, r: br * 0.7, c: '50,40,36', a: 0.5 }); add({ k: 'flame', x: x - nx * br * 0.6, y: y - ny * br * 0.6, vx: -nx * 30 + (rnd() - 0.5) * 20, vy: -ny * 30 + (rnd() - 0.5) * 20, life: 0.3, r: br * 0.6 }); }
        else if (k === 'blizzard') { add({ k: 'smoke', x: x - nx * br * 0.8, y: y - ny * br * 0.8, vx: (rnd() - 0.5) * 30, vy: (rnd() - 0.5) * 30, life: 0.7, r: br * 0.5, c: '235,244,252', a: 0.5 }); add({ k: 'dot', x: x + (rnd() - 0.5) * br * 2, y: y + (rnd() - 0.5) * br * 2, vx: -nx * 60, vy: -ny * 60 + 30, life: 0.5, c: '#ffffff', r: 2 }); }
        else if (k === 'gas') add({ k: 'smoke', x: x - nx * br * 0.6, y: y - ny * br * 0.6, vx: (rnd() - 0.5) * 14, vy: -8, life: 1.1, r: br * 0.6, c: '150,190,60', a: 0.4 });
        else if (k === 'grave') add({ k: 'smoke', x: x - nx * 6, y: y - ny * 6, vx: 0, vy: -10, life: 0.6, r: 7, c: '140,230,190', a: 0.4 });
        else if (k === 'rift') { add({ k: 'dot', x: x + (rnd() - 0.5) * br, y: y + (rnd() - 0.5) * br, vx: -nx * 40, vy: -ny * 40, life: 0.5, c: rnd() < 0.5 ? '#c080ff' : '#e0c0ff', r: 2.2 }); add({ k: 'smoke', x: x - nx * br, y: y - ny * br, vx: 0, vy: 0, life: 0.5, r: br * 0.6, c: '60,20,100', a: 0.45 }); }
        else if (k === 'web') add({ k: 'tendril', x: x - nx * br, y: y - ny * br, ang: ang + Math.PI + (rnd() - 0.5) * 0.8, len: 16 + rnd() * 14, life: 0.5, c: '#f0f0f8', curl: (rnd() - 0.5), thin: 1 });
        else if (k === 'spores') {                     // spores puffing off it, a few glowing motes drifting free
          add({ k: 'smoke', x: x - nx * br * 0.7 + (rnd() - 0.5) * br * 0.6, y: y - ny * br * 0.7 + (rnd() - 0.5) * br * 0.6, vx: (rnd() - 0.5) * 18, vy: -6 - rnd() * 8, life: 1 + rnd() * 0.4, r: br * (0.45 + rnd() * 0.35), c: rnd() < 0.5 ? '200,160,232' : '232,206,246', a: 0.45 });
          if (rnd() < 0.7) add({ k: 'dot', x: x + (rnd() - 0.5) * br * 1.6, y: y + (rnd() - 0.5) * br * 1.6, vx: (rnd() - 0.5) * 30, vy: (rnd() - 0.5) * 30 - 10, life: 0.7 + rnd() * 0.5, c: rnd() < 0.5 ? '#f8ecff' : '#e0b4ff', r: 1.8 + rnd() * 1.2 });
        } else if (k === 'grassfire') {                // flames and embers streaming off it, smoke rising; where it bounces the grass catches for a moment
          const yy = y - br * 0.85;                    // it rolls on the ground, so its middle sits a body's height up
          add({ k: 'flame', x: x - nx * br * 0.6 + (rnd() - 0.5) * br * 0.8, y: yy - ny * br * 0.6 - br * 0.3, vx: -nx * 24 + (rnd() - 0.5) * 20, vy: -ny * 24 - 30, life: 0.3, r: br * 0.32 });
          add({ k: 'smoke', x: x - nx * br, y: yy - ny * br - br * 0.5, vx: (rnd() - 0.5) * 16, vy: -18, life: 1, r: br * 0.6, c: '78,66,52', a: 0.38 });
          if (rnd() < 0.7) add({ k: 'dot', x: x + (rnd() - 0.5) * br * 1.4, y: yy - br * 0.4, vx: (rnd() - 0.5) * 40, vy: -30 - rnd() * 40, life: 0.6 + rnd() * 0.4, c: rnd() < 0.5 ? '#ffd060' : '#ff8a30', r: 1.3 + rnd() });
          if (o.mode === 'roll' && p.h < 4) add({ k: 'flame', x: p.x + (rnd() - 0.5) * br, y: p.y, vx: (rnd() - 0.5) * 10, vy: -16, life: 0.5, r: br * 0.4 });
        } else if (k === 'wards') {                    // rune-light shed as it turns, a little stone grit
          add({ k: 'sparkle', x: x + (rnd() - 0.5) * br * 1.2, y: y + (rnd() - 0.5) * br * 1.2, vx: -nx * 30 + (rnd() - 0.5) * 20, vy: -ny * 30 + (rnd() - 0.5) * 20, life: 0.45 + rnd() * 0.3, c: rnd() < 0.6 ? '#9ff8ee' : '#e8fffc', s: 2.4 + rnd() * 1.6, plus: rnd() < 0.5 ? 1 : 0 });
          if (rnd() < 0.5) add({ k: 'smoke', x: x - nx * br * 0.8, y: y - ny * br * 0.8, vx: 0, vy: -6, life: 0.5, r: br * 0.45, c: '110,230,220', a: 0.22 });
          if (rnd() < 0.4) add({ k: 'dot', x: x - nx * br * 0.5, y: y - ny * br * 0.5, vx: -nx * 30 + (rnd() - 0.5) * 30, vy: -ny * 30 + 20, life: 0.4, c: '#8a877c', r: 1.2 });
        } else if (k === 'sinkhole') {                 // sand flung off the whirl, dust left behind at its foot
          add({ k: 'smoke', x: x + (rnd() - 0.5) * br, y: y + (rnd() - 0.5) * br * 0.4, vx: -nx * 20 + (rnd() - 0.5) * 20, vy: -ny * 20 - 6, life: 0.9, r: br * 0.55, c: '176,140,88', a: 0.4 });
          const a = rnd() * TAU, hh = rnd() * br * 3; add({ k: 'dot', x: x + Math.cos(a) * br * (0.5 + hh / (br * 3)), y: y - hh + Math.sin(a) * br * 0.25, vx: -Math.sin(a) * 120, vy: Math.cos(a) * 40, life: 0.5, c: rnd() < 0.5 ? '#f4e2b0' : '#7a5a2c', r: 1.5 });
        } else if (k === 'lightning') {                // a glow left behind, sparks spitting, and now and then a crackle back up to the cloud
          add({ k: 'smoke', x: x - nx * br * 0.6, y: y - ny * br * 0.6, vx: 0, vy: 0, life: 0.35, r: br * 0.7, c: '150,185,255', a: 0.3 });
          add({ k: 'dot', x: x + (rnd() - 0.5) * br * 2, y: y + (rnd() - 0.5) * br * 2, vx: (rnd() - 0.5) * 120, vy: (rnd() - 0.5) * 120, life: 0.25, c: rnd() < 0.5 ? '#ffffff' : '#bcd4ff', r: 1.4 });
          if (rnd() < 0.2) { const pts = []; for (let j = 0; j < 4; j++) pts.push((rnd() - 0.5) * 16, (rnd() - 0.5) * 10); add({ k: 'boltfx', x: x + (rnd() - 0.5) * 60, y: y - 70 - rnd() * 70, x2: x, y2: y, pts, life: 0.12, c: '#a8c8ff' }); }
        } else if (k === 'glamour') {                  // glittering scales shaken from its wings, every colour in turn
          const hh = (t * 120 + o.seed * 40 + rnd() * 120) % 360;
          add({ k: 'sparkle', x: x - nx * br * 0.6 + (rnd() - 0.5) * br * 1.6, y: y - ny * br * 0.6 + (rnd() - 0.5) * br * 1.6, vx: (rnd() - 0.5) * 16, vy: 14 + rnd() * 16, life: 0.6 + rnd() * 0.5, c: 'hsl(' + hh.toFixed(0) + ',90%,82%)', s: 2 + rnd() * 2.2 });
          if (rnd() < 0.4) add({ k: 'dot', x: x + (rnd() - 0.5) * br * 2, y: y + (rnd() - 0.5) * br, vx: (rnd() - 0.5) * 20, vy: 20, life: 0.7, c: '#fff6fc', r: 1.2 });
        }
      }
      ctx.save(); ctx.translate(x, y);
      if (k === 'vent') {                              // a bomb of half-molten rock
        spr(ctx, 0, 0, br * 2.4 * 1.35, '255,120,30', 0.55, 0);
        ctx.save(); ctx.rotate(ang); ctx.fillStyle = '#ff8a2a'; ctx.beginPath(); ctx.moveTo(br * 0.8, -br * 0.9); ctx.quadraticCurveTo(-br * 2.6, -br * 0.3 + Math.sin(t * 30) * 2, -br * 3.2, 0); ctx.quadraticCurveTo(-br * 2.6, br * 0.3, br * 0.8, br * 0.9); ctx.fill(); ctx.fillStyle = '#ffe070'; ctx.beginPath(); ctx.moveTo(br * 0.6, -br * 0.55); ctx.quadraticCurveTo(-br * 1.6, 0, br * 0.6, br * 0.55); ctx.fill(); ctx.restore();
        ctx.rotate(t * 5 + o.seed); ctx.fillStyle = '#2a1c18'; ctx.strokeStyle = 'rgba(10,6,4,0.8)'; ctx.lineWidth = 1.2; ctx.beginPath(); for (let j = 0; j < 7; j++) { const a = j * TAU / 7, rr = br * (j % 2 ? 0.84 : 1); if (j) ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); else ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); } ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.strokeStyle = '#ff7a20'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-br * 0.6, -br * 0.2); ctx.lineTo(-br * 0.1, br * 0.1); ctx.lineTo(br * 0.2, -br * 0.4); ctx.moveTo(-br * 0.1, br * 0.1); ctx.lineTo(br * 0.3, br * 0.6); ctx.stroke(); ctx.strokeStyle = '#ffe070'; ctx.lineWidth = 0.8; ctx.stroke();
        ctx.rotate(-(t * 5 + o.seed)); ctx.lineWidth = br * 0.16; ctx.strokeStyle = 'rgba(255,214,170,0.4)'; ctx.beginPath(); ctx.arc(0, 0, br * 0.72, Math.PI * 1.08, Math.PI * 1.52); ctx.stroke(); ctx.strokeStyle = 'rgba(0,0,0,0.4)'; ctx.beginPath(); ctx.arc(0, 0, br * 0.74, 0.15, 1.25); ctx.stroke();
      } else if (k === 'blizzard') {                   // a great ball of packed snow and ice
        ctx.fillStyle = '#a8c4dc'; ctx.strokeStyle = 'rgba(60,90,120,0.7)'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.arc(0, 0, br, 0, TAU); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#eef6fc'; ctx.beginPath(); ctx.arc(-br * 0.14, -br * 0.16, br * 0.82, 0, TAU); ctx.fill(); ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(-br * 0.3, -br * 0.34, br * 0.42, 0, TAU); ctx.fill();
        ctx.lineWidth = br * 0.14; ctx.strokeStyle = 'rgba(70,110,160,0.45)'; ctx.beginPath(); ctx.arc(0, 0, br * 0.86, 0.2, 1.4); ctx.stroke(); spr(ctx, -br * 0.4, -br * 0.44, br * 0.5, '#ffffff', 0.9, 0);
        ctx.rotate(t * 4 + o.seed); ctx.fillStyle = '#9fd0f0'; for (let j = 0; j < 4; j++) { const a = j * 1.7; ctx.beginPath(); ctx.moveTo(Math.cos(a) * br * 0.3, Math.sin(a) * br * 0.3); ctx.lineTo(Math.cos(a + 0.3) * br * 0.7, Math.sin(a + 0.3) * br * 0.7); ctx.lineTo(Math.cos(a - 0.2) * br * 0.74, Math.sin(a - 0.2) * br * 0.74); ctx.closePath(); ctx.fill(); }
      } else if (k === 'web') {                        // a spat glob of silk, strands streaming behind
        ctx.rotate(ang); ctx.strokeStyle = 'rgba(240,240,248,0.7)'; ctx.lineWidth = 1; ctx.beginPath(); for (let j = -2; j <= 2; j++) { ctx.moveTo(-br * 0.5, j * br * 0.3); ctx.quadraticCurveTo(-br * 2, j * br * 0.5 + Math.sin(t * 14 + j) * 3, -br * 3.2, j * br * 0.8); } ctx.stroke();
        ctx.fillStyle = '#d8d8e4'; ctx.strokeStyle = 'rgba(90,90,110,0.7)'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.ellipse(0, 0, br * 1.1, br * 0.9, 0, 0, TAU); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.ellipse(-br * 0.1, -br * 0.2, br * 0.7, br * 0.5, 0, 0, TAU); ctx.fill();
        ctx.strokeStyle = 'rgba(150,150,170,0.6)'; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.arc(0, 0, br * 0.55, 0.4, 2.6); ctx.arc(0, 0, br * 0.8, 3.4, 5.4); ctx.stroke();
      } else if (k === 'gas') {                        // a bloated bladder of marsh gas
        const wob = Math.sin(t * 9 + o.seed) * 0.1; spr(ctx, 0, 0, br * 1.9 * 1.35, '150,190,60', 0.55, 0);
        ctx.fillStyle = '#7a9a2c'; ctx.strokeStyle = 'rgba(40,56,10,0.8)'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.ellipse(0, 0, br * (1 + wob), br * (1 - wob), 0, 0, TAU); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#b4d048'; ctx.beginPath(); ctx.ellipse(-br * 0.15, -br * 0.2, br * 0.7, br * 0.6, 0, 0, TAU); ctx.fill(); ctx.fillStyle = '#e4f490'; ctx.beginPath(); ctx.ellipse(-br * 0.34, -br * 0.4, br * 0.26, br * 0.18, -0.5, 0, TAU); ctx.fill();
        ctx.lineWidth = br * 0.14; ctx.strokeStyle = 'rgba(30,44,8,0.4)'; ctx.beginPath(); ctx.arc(0, 0, br * 0.8, 0.2, 1.4); ctx.stroke();
        ctx.fillStyle = '#5a7420'; for (let j = 0; j < 4; j++) { ctx.beginPath(); ctx.arc(Math.cos(j * 1.9 + 1) * br * 0.5, Math.sin(j * 1.9 + 1) * br * 0.5, br * 0.13, 0, TAU); ctx.fill(); }
      } else if (k === 'grave') {                      // a restless skull, corpse-light streaming off it
        spr(ctx, 0, 0, br * 2.2 * 1.35, '140,240,190', 0.55, 0);
        ctx.save(); ctx.rotate(ang); ctx.fillStyle = 'rgba(140,240,190,0.55)'; ctx.beginPath(); ctx.moveTo(0, -br * 0.9); ctx.quadraticCurveTo(-br * 2.4, -br * 0.4 + Math.sin(t * 20) * 3, -br * 3.4, Math.sin(t * 13) * 4); ctx.quadraticCurveTo(-br * 2.4, br * 0.4, 0, br * 0.9); ctx.fill(); ctx.restore();
        ctx.fillStyle = '#e4e8dc'; ctx.strokeStyle = 'rgba(30,40,36,0.8)'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(0, -br * 0.1, br * 0.9, 0, TAU); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.rect(-br * 0.5, br * 0.5, br, br * 0.5); ctx.fill(); ctx.stroke();
        ctx.lineWidth = br * 0.14; ctx.strokeStyle = 'rgba(40,70,60,0.45)'; ctx.beginPath(); ctx.arc(0, -br * 0.1, br * 0.76, -0.4, 1.1); ctx.stroke(); ctx.strokeStyle = 'rgba(255,255,255,0.6)'; ctx.beginPath(); ctx.arc(0, -br * 0.1, br * 0.7, Math.PI * 1.1, Math.PI * 1.5); ctx.stroke();
        ctx.fillStyle = '#12201a'; ctx.beginPath(); ctx.ellipse(-br * 0.36, -br * 0.1, br * 0.24, br * 0.3, 0, 0, TAU); ctx.ellipse(br * 0.36, -br * 0.1, br * 0.24, br * 0.3, 0, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.moveTo(0, br * 0.2); ctx.lineTo(-br * 0.12, br * 0.45); ctx.lineTo(br * 0.12, br * 0.45); ctx.fill();
        spr(ctx, -br * 0.36, -br * 0.1, br * 0.34, '#7dffc0', 1, 1); spr(ctx, br * 0.36, -br * 0.1, br * 0.34, '#7dffc0', 1, 1);
        ctx.strokeStyle = 'rgba(30,40,36,0.8)'; ctx.lineWidth = 0.8; ctx.beginPath(); for (let j = -1; j <= 1; j++) { ctx.moveTo(j * br * 0.25, br * 0.6); ctx.lineTo(j * br * 0.25, br); } ctx.stroke();
      } else if (k === 'spores') {                     // a ripe puffball torn from the wood, tumbling, spores breathing from its mouth
        const pf = 0.5 + 0.5 * Math.sin(t * 7 + o.seed);
        spr(ctx, 0, 0, br * 2.8, '190,130,230', 0.34 + 0.26 * pf, 0);
        ctx.rotate(t * 3 + o.seed);
        ctx.fillStyle = '#b49ab8'; ctx.strokeStyle = 'rgba(46,20,52,0.85)'; ctx.lineWidth = 1.3; ctx.beginPath(); ctx.ellipse(0, 0, br, br * 0.9, 0, 0, TAU); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#d8c6da'; ctx.beginPath(); ctx.ellipse(-br * 0.12, -br * 0.16, br * 0.74, br * 0.6, 0, 0, TAU); ctx.fill();
        ctx.fillStyle = '#efe4f0'; ctx.beginPath(); ctx.ellipse(-br * 0.32, -br * 0.36, br * 0.26, br * 0.17, -0.5, 0, TAU); ctx.fill();
        ctx.fillStyle = '#8a6a90'; for (let j = 0; j < 7; j++) { const a = j * 2.3 + 0.4, rr = br * (0.35 + (j % 3) * 0.2); ctx.beginPath(); ctx.arc(Math.cos(a) * rr, Math.sin(a) * rr * 0.9, br * (0.07 + (j % 2) * 0.04), 0, TAU); ctx.fill(); }
        ctx.fillStyle = '#3a1a40'; ctx.beginPath(); ctx.ellipse(br * 0.42, -br * 0.1, br * 0.26, br * 0.2, 0.3, 0, TAU); ctx.fill();
        ctx.fillStyle = 'rgba(232,190,255,' + (0.55 + 0.45 * pf).toFixed(3) + ')'; ctx.beginPath(); ctx.ellipse(br * 0.42, -br * 0.1, br * 0.14, br * 0.1, 0.3, 0, TAU); ctx.fill();
      } else if (k === 'grassfire') {                  // a tumbleweed of dry steppe grass, blazing, bounding in on the wind
        const dist = Math.hypot(o.dx, o.dy), roll = f * dist / br * (o.dx < 0 ? 1 : -1) + o.seed;
        ctx.translate(0, -br * 0.85);
        spr(ctx, 0, -br * 0.3, br * 2.2 * 1.35, '255,130,40', 0.55, 0);
        ctx.save(); ctx.rotate(roll);
        ctx.fillStyle = 'rgba(70,46,18,0.8)'; ctx.beginPath(); ctx.arc(0, 0, br * 0.95, 0, TAU); ctx.fill();
        ctx.lineWidth = 1.7; ctx.lineCap = 'round';
        for (let j = 0; j < 12; j++) {
          const cx = Math.cos(j * 2.4 + o.seed) * br * 0.36, cy = Math.sin(j * 1.7 + o.seed * 1.3) * br * 0.36, rr = br * (0.42 + ((j * 0.37 + o.seed) % 1) * 0.42), a0 = j * 1.9;
          ctx.strokeStyle = j % 3 ? '#ecc878' : '#5a3c18'; ctx.beginPath(); ctx.arc(cx, cy, rr, a0, a0 + 2.3); ctx.stroke();
        }
        ctx.fillStyle = '#ffb040'; for (let j = 0; j < 4; j++) { const a = j * 1.6 + o.seed, fl = 0.6 + 0.4 * Math.sin(t * 30 + j * 2); spr(ctx, Math.cos(a) * br * 0.55, Math.sin(a) * br * 0.55, br * 0.36 * fl, '#ffb040', 1, 1); }
        ctx.lineCap = 'butt'; ctx.restore();
        for (let j = 0; j < 4; j++) {                  // flames licking up off it, whatever way it turns
          const x0 = (j - 1.5) * br * 0.45, hh = br * (1.3 + 0.35 * Math.sin(t * 24 + j * 1.9) + (j === 1 || j === 2 ? 0.5 : 0)), w = br * 0.36, sw = Math.sin(t * 17 + j) * br * 0.2 - nx * br * 0.4;
          ctx.fillStyle = 'rgba(255,104,24,0.9)'; ctx.beginPath(); ctx.moveTo(x0 - w, -br * 0.2); ctx.quadraticCurveTo(x0 - w * 0.4 + sw * 0.5, -hh * 0.6, x0 + sw, -hh); ctx.quadraticCurveTo(x0 + w * 0.4 + sw * 0.5, -hh * 0.6, x0 + w, -br * 0.2); ctx.closePath(); ctx.fill();
          ctx.fillStyle = 'rgba(255,224,112,0.85)'; ctx.beginPath(); ctx.moveTo(x0 - w * 0.5, -br * 0.2); ctx.quadraticCurveTo(x0 + sw * 0.4, -hh * 0.45, x0 + sw * 0.6, -hh * 0.62); ctx.quadraticCurveTo(x0 + w * 0.2, -hh * 0.4, x0 + w * 0.5, -br * 0.2); ctx.closePath(); ctx.fill();
        }
      } else if (k === 'wards') {                      // a ward-stone of the old walls, tumbling end over end, its runes waking
        const pu = 0.55 + 0.45 * Math.sin(t * 16 + o.seed), sp = t * 5 + o.seed, w = br * 1.7, h = br * 1.2, c = br * 0.35;
        spr(ctx, 0, 0, br * 3.1, '110,235,225', 0.32 + 0.3 * pu, 0);
        ctx.rotate(sp * 0.6); ctx.scale(1, 0.3 + 0.7 * Math.abs(Math.cos(sp)));
        ctx.fillStyle = '#86837a'; ctx.strokeStyle = 'rgba(24,24,22,0.9)'; ctx.lineWidth = 1.3; ctx.beginPath();
        ctx.moveTo(-w / 2, -h / 2); ctx.lineTo(w / 2 - c, -h / 2); ctx.lineTo(w / 2, -h / 2 + c); ctx.lineTo(w / 2, h / 2); ctx.lineTo(-w / 2 + c, h / 2); ctx.lineTo(-w / 2, h / 2 - c * 0.6); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#a8a598'; ctx.beginPath(); ctx.moveTo(-w / 2 + 2, -h / 2 + 2); ctx.lineTo(w / 2 - c, -h / 2 + 2); ctx.lineTo(w / 2 - c * 0.4, -h * 0.1); ctx.lineTo(-w / 2 + 2, -h * 0.1); ctx.closePath(); ctx.fill();
        const rune = function () { ctx.beginPath();
          ctx.moveTo(-w * 0.22, -h * 0.32); ctx.lineTo(-w * 0.22, h * 0.32); ctx.moveTo(-w * 0.22, -h * 0.02); ctx.lineTo(-w * 0.36, -h * 0.28); ctx.moveTo(-w * 0.22, -h * 0.02); ctx.lineTo(-w * 0.08, -h * 0.28);
          ctx.moveTo(w * 0.2, -h * 0.34); ctx.lineTo(w * 0.31, -h * 0.1); ctx.lineTo(w * 0.2, h * 0.08); ctx.lineTo(w * 0.09, -h * 0.1); ctx.closePath(); ctx.moveTo(w * 0.14, h * 0.0); ctx.lineTo(w * 0.32, h * 0.32); ctx.moveTo(w * 0.26, h * 0.0); ctx.lineTo(w * 0.08, h * 0.32); };
        ctx.lineCap = 'round'; ctx.strokeStyle = 'rgba(110,240,230,' + (0.3 * pu).toFixed(3) + ')'; ctx.lineWidth = 4; rune(); ctx.stroke();
        ctx.strokeStyle = '#7ff0e8'; ctx.lineWidth = 1.7; rune(); ctx.stroke(); ctx.strokeStyle = 'rgba(240,255,252,' + (0.5 + 0.5 * pu).toFixed(3) + ')'; ctx.lineWidth = 0.7; rune(); ctx.stroke(); ctx.lineCap = 'butt';
      } else if (k === 'sinkhole') {                   // a dust devil of the dunes, whirling in over the sand to bore down where it stops
        const H = br * 3.6, sw = Math.sin(t * 5 + o.seed) * br * 0.35, spin = t * 2.4;
        ctx.fillStyle = 'rgba(140,104,56,0.35)'; ctx.beginPath(); ctx.ellipse(0, 0, br * 1.5, br * 0.6, 0, 0, TAU); ctx.fill();          // the dust skirt round its foot
        ctx.beginPath(); ctx.moveTo(-br * 0.3, 0);
        ctx.quadraticCurveTo(-br * 0.5 + sw * 0.5, -H * 0.5, -br * 1.3 + sw, -H); ctx.lineTo(br * 1.3 + sw, -H); ctx.quadraticCurveTo(br * 0.5 + sw * 0.5, -H * 0.5, br * 0.3, 0); ctx.closePath();
        ctx.fillStyle = 'rgba(172,132,74,0.5)'; ctx.fill(); ctx.strokeStyle = 'rgba(104,74,36,0.5)'; ctx.lineWidth = 1.2; ctx.stroke();
        ctx.lineCap = 'round';
        for (let j = 0; j < 7; j++) {                  // bands of sand climbing the whirl as it spins
          const u = (j + (spin % 1)) / 7, yy = -H * u, rx = br * (0.32 + 1.0 * u), a0 = t * 9 + j * 1.3;
          ctx.strokeStyle = 'rgba(' + (j % 2 ? '96,68,32' : '250,236,200') + ',' + (0.85 * (1 - u * 0.5)).toFixed(3) + ')'; ctx.lineWidth = 1.3 + 1.3 * (1 - u);
          ctx.beginPath(); ctx.ellipse(sw * u, yy, rx, rx * 0.28, 0, a0, a0 + 3.4); ctx.stroke();
        }
        ctx.fillStyle = '#5a3e1c'; for (let j = 0; j < 8; j++) { const u = (j / 8 + t * 0.7) % 1, a = t * 9 + j * 2.1, rx = br * (0.32 + 1.0 * u); ctx.beginPath(); ctx.arc(sw * u + Math.cos(a) * rx, -H * u + Math.sin(a) * rx * 0.28, 1.4, 0, TAU); ctx.fill(); }
        ctx.fillStyle = 'rgba(190,154,98,0.4)'; ctx.beginPath(); ctx.arc(sw - br * 0.6, -H, br * 0.8, 0, TAU); ctx.arc(sw + br * 0.6, -H - br * 0.15, br * 0.75, 0, TAU); ctx.fill();
        ctx.lineCap = 'butt';
      } else if (k === 'lightning') {                  // ball lightning loosed from the storm, crackling as it falls
        const fl = 0.75 + rnd() * 0.25;
        spr(ctx, 0, 0, br * 3.8, '140,180,255', 0.44 * fl, 0); spr(ctx, 0, 0, br * 2 * fl, '190,215,255', 0.8, 0);
        ctx.lineJoin = 'round'; ctx.strokeStyle = 'rgba(200,225,255,0.9)'; ctx.lineWidth = 1.4; ctx.beginPath();
        for (let j = 0; j < 5; j++) { let a = rnd() * TAU; ctx.moveTo(Math.cos(a) * br * 0.5, Math.sin(a) * br * 0.5); for (let s = 1; s <= 3; s++) { a += (rnd() - 0.5) * 1.2; const rr = br * (0.5 + s * 0.5); ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } }
        ctx.stroke(); ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 0.6; ctx.stroke(); ctx.lineJoin = 'miter';
        spr(ctx, 0, 0, br * 1.5, '#cfe2ff', 1, 1);
      } else if (k === 'glamour') {                    // a fey moth of the garden, wings shifting through every colour, eyes on its wings
        const wsp = 0.22 + 0.78 * Math.abs(Math.sin(t * 14 + o.seed)), hue = (t * 120 + o.seed * 40) % 360;
        ctx.fillStyle = 'hsla(' + hue.toFixed(0) + ',90%,80%,0.18)'; ctx.beginPath(); ctx.arc(0, 0, br * 2.4, 0, TAU); ctx.fill();
        ctx.rotate(ang);
        for (let s = -1; s <= 1; s += 2) {
          ctx.save(); ctx.scale(1, s * wsp); ctx.strokeStyle = 'rgba(50,24,70,0.8)'; ctx.lineWidth = 1;
          ctx.fillStyle = 'hsl(' + ((hue + 140) % 360).toFixed(0) + ',80%,74%)'; ctx.beginPath(); ctx.moveTo(-br * 0.2, 0); ctx.bezierCurveTo(-br * 0.1, br * 0.9, -br * 1.2, br * 1.2, -br * 1.15, br * 0.45); ctx.quadraticCurveTo(-br * 1.0, br * 0.1, -br * 0.2, 0); ctx.fill(); ctx.stroke();
          ctx.fillStyle = 'hsl(' + hue.toFixed(0) + ',85%,72%)'; ctx.beginPath(); ctx.moveTo(br * 0.25, 0); ctx.bezierCurveTo(br * 1.0, br * 0.6, br * 0.6, br * 1.55, -br * 0.25, br * 1.45); ctx.quadraticCurveTo(-br * 0.5, br * 0.6, br * 0.25, 0); ctx.fill(); ctx.stroke();
          ctx.fillStyle = 'rgba(255,255,255,0.55)'; ctx.beginPath(); ctx.ellipse(br * 0.15, br * 0.9, br * 0.32, br * 0.2, -0.6, 0, TAU); ctx.fill();
          ctx.fillStyle = '#1a0c24'; ctx.beginPath(); ctx.arc(br * 0.12, br * 0.88, br * 0.17, 0, TAU); ctx.fill(); ctx.fillStyle = '#fff6a8'; ctx.beginPath(); ctx.arc(br * 0.15, br * 0.84, br * 0.07, 0, TAU); ctx.fill();
          ctx.restore();
        }
        ctx.fillStyle = '#3a2448'; ctx.beginPath(); ctx.ellipse(0, 0, br * 0.62, br * 0.2, 0, 0, TAU); ctx.fill();
        ctx.fillStyle = '#f0e0ff'; ctx.beginPath(); ctx.arc(br * 0.55, 0, br * 0.14, 0, TAU); ctx.fill();
        ctx.strokeStyle = 'rgba(60,30,80,0.9)'; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.moveTo(br * 0.6, -br * 0.05); ctx.quadraticCurveTo(br * 0.95, -br * 0.15, br * 1.05, -br * 0.4); ctx.moveTo(br * 0.6, br * 0.05); ctx.quadraticCurveTo(br * 0.95, br * 0.15, br * 1.05, br * 0.4); ctx.stroke();
      } else {                                         // rift: a shard of the broken sky
        spr(ctx, 0, 0, br * 2.4 * 1.35, '150,70,230', 0.6, 0);
        ctx.rotate(ang); ctx.fillStyle = 'rgba(160,90,240,0.5)'; ctx.beginPath(); ctx.moveTo(0, -br * 0.7); ctx.lineTo(-br * 4.2, 0); ctx.lineTo(0, br * 0.7); ctx.fill();
        ctx.fillStyle = '#1a0a2c'; ctx.strokeStyle = '#c080ff'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(br * 1.5, 0); ctx.lineTo(br * 0.2, -br * 0.8); ctx.lineTo(-br * 1.1, -br * 0.4); ctx.lineTo(-br * 0.7, br * 0.5); ctx.lineTo(br * 0.3, br * 0.8); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#6a3ab0'; ctx.beginPath(); ctx.moveTo(br * 1.5, 0); ctx.lineTo(br * 0.2, -br * 0.8); ctx.lineTo(-br * 0.2, 0); ctx.closePath(); ctx.fill(); spr(ctx, br * 0.3, -br * 0.1, br * 0.6 * (1 + Math.sin(t * 20) * 0.3), '#d8b8ff', 1, 1);
      }
      ctx.restore();
    }
  }

  // ---------------- a beam gathering before it fires ----------------
  function beams(ctx, sim, R) {
    const bs = sim.beams, t = R.time;
    for (let i = 0; i < bs.length; i++) {
      const b = bs[i]; if (b.fired) continue;
      const f = Math.min(1, b.t / b.delay), cs = b.kind === 'ice' ? '170,225,255' : b.kind === 'void' ? '180,110,255' : b.kind === 'sun' ? '255,230,140' : b.kind === 'spikes' ? '200,170,120' : '255,90,90', w = b.width;
      ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(b.ang);
      ctx.fillStyle = 'rgba(' + cs + ',' + (0.08 + 0.16 * f).toFixed(3) + ')'; ctx.fillRect(0, -w / 2, b.len, w);
      ctx.strokeStyle = 'rgba(' + cs + ',' + (0.4 + 0.5 * f).toFixed(3) + ')'; ctx.lineWidth = 1.6; ctx.setLineDash([10, 7]); ctx.lineDashOffset = -t * 60;
      ctx.beginPath(); ctx.moveTo(0, -w / 2); ctx.lineTo(b.len, -w / 2); ctx.moveTo(0, w / 2); ctx.lineTo(b.len, w / 2); ctx.stroke(); ctx.setLineDash([]); ctx.lineDashOffset = 0;
      ctx.fillStyle = 'rgba(255,255,255,' + (0.25 + 0.5 * f).toFixed(3) + ')'; ctx.fillRect(0, -w * 0.12 * f, b.len, w * 0.24 * f);
      for (let j = 0; j < 6; j++) { const a = j * 1.05 + t * 4, d = (1 - ((t * 1.6 + j * 0.17) % 1)) * w * 1.3; ctx.fillStyle = 'rgba(' + cs + ',0.8)'; ctx.beginPath(); ctx.arc(Math.cos(a) * d, Math.sin(a) * d, 1.8, 0, TAU); ctx.fill(); }
      ctx.fillStyle = 'rgba(255,255,255,' + (0.5 * f).toFixed(3) + ')'; ctx.beginPath(); ctx.arc(0, 0, w * 0.3 * (0.6 + f), 0, TAU); ctx.fill();
      ctx.restore();
    }
  }

  G.Vfx = { spawn: spawn, part: part, projs: projs, zones: zones, beams: beams, boom: boom, aura: aura, AURA: AURA, hazards: hazards, status: status, marks: marks, steps: steps };
})(typeof window !== 'undefined' ? window : globalThis);
