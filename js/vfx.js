// NO ROAD BACK - combat effects: what a blow, a spell, a missile, a blast or a death looks like.
// The simulation only says what happened (sim.emit); this file turns each event into short-lived particles,
// and draws the things that live in the simulation itself: missiles in flight, areas about to burst, beams about to fire.
(function (root) {
  'use strict';
  const G = root.G, TAU = Math.PI * 2;
  const rnd = Math.random;

  const PROJ_COL = {
    arrow: '#e8dcb0', bolt: '#d8d8d8', stone: '#b8b0a0', orb: '#fff2b0', fire: '#ff8a30', fireball: '#ff7a20', ice: '#9fe0ff', arcane: '#c79bff', spark: '#9fc4ff', shadow: '#8a5ad0', thorn: '#9fd060',
    bomb: '#3a3a3a', ballista: '#e0d0a0', javelin: '#d0c090', shot: '#ffe9a0', rune: '#6fe0d8', note: '#ff9fd8', holy: '#fff6c0', boulder: '#8a8272', shell: '#444', web: '#e8e8f0', acid: '#b8e040', hex: '#b060e0',
  };
  const ZONE_COL = {
    fire: [255, 120, 40], acid: [160, 220, 60], web: [225, 225, 235], holy: [255, 236, 150], time: [90, 230, 220], vortex: [150, 80, 220], meteor: [255, 90, 40],
    blizzard: [190, 225, 255], gas: [150, 185, 60], grave: [120, 120, 140], vent: [255, 110, 30], rift: [130, 50, 200],
  };
  // how each kind of blast looks: style, core colour, ring colour, smoke colour, what it leaves on the ground
  const BOOM = {
    fire: ['fire', '#ffd060', '#ff8a30', '40,32,30', '#1e1612'], blast: ['fire', '#fff0b0', '#ffc060', '70,64,60', '#221c18'], meteor: ['fire', '#ffe080', '#ff5a1e', '40,30,28', '#160e0a'], vent: ['fire', '#ffd060', '#ff6a1e', '50,36,30', '#1a100c'],
    slam: ['slam', '#e8dcc0', '#d8c8a0', '150,134,110', '#3a3024'], frost: ['frost', '#ffffff', '#a8e4ff', '220,238,250', '#cfeaf8'], blizzard: ['frost', '#ffffff', '#c8ecff', '225,240,252', '#d8eefa'],
    roots: ['roots', '#b8e080', '#7fbf50', '90,120,60', '#34481e'], holy: ['holy', '#ffffff', '#fff0a0', '255,246,200', null], grave: ['grave', '#c8c8d8', '#9a9ab0', '60,60,72', '#1e1e26'],
    vortex: ['void', '#e0c0ff', '#a060e0', '70,30,110', '#1c0c2c'], rift: ['void', '#e0c0ff', '#8a40d0', '60,20,100', '#180828'], acid: ['splash', '#e8ff90', '#b8e040', '150,200,60', '#4a5a14'],
    gas: ['splash', '#d8f080', '#a8c850', '150,185,60', null], web: ['web', '#ffffff', '#e8e8f0', '230,230,240', null], time: ['time', '#d8fffa', '#7fe6dc', '120,230,220', null],
  };

  // ---------------- making particles ----------------
  let P = null, LR = null;
  function add(o) { o.max = o.life; P.push(o); return o; }
  function burst(n, x, y, s0, s1, fn) { for (let i = 0; i < n; i++) { const a = rnd() * TAU, s = s0 + rnd() * (s1 - s0); fn(Math.cos(a) * s, Math.sin(a) * s, a, i); } }

  function boom(R, x, y, r, kind) {
    const B = BOOM[kind] || BOOM.blast, st = B[0], n = Math.max(4, Math.min(16, Math.round(r / 7))), big = r > 80;
    if (big) R.shake = Math.max(R.shake, Math.min(10, r / 14));
    if (kind === 'blizzard' || kind === 'vent') burst(kind === 'vent' ? 8 : 12, x, y, r * 0.6, r * 1.6, function (vx, vy) { add({ k: 'debris', x, y, vx, vy, h: 3, vh: 110 + rnd() * 140, life: 1, c: kind === 'vent' ? (rnd() < 0.4 ? '#ff7a20' : '#2a1c18') : '#f4f9fc', s: 2.6 + rnd() * 3 }); });
    if (B[4]) add({ k: 'scorch', g: 1, x, y, r: r * 0.8, life: 6, c: B[4], seed: rnd() * 100 });
    if (st === 'void') {
      add({ k: 'ring', x, y, r0: r * 1.15, r1: 6, life: 0.32, c: B[2], w: 4 }); add({ k: 'flash', x, y, r: r * 0.5, life: 0.4, c: '#12041c', grow: -0.6 });
      for (let i = 0; i < 3; i++) add({ k: 'swirl', x, y, r: r * (0.9 - i * 0.22), life: 0.5, c: i % 2 ? B[1] : B[2], spin: 9 + i * 3, ph: i * 2.1 });
      add({ k: 'shock', x, y, r0: 6, r1: r, life: 0.34, delay: 0.24, c: B[1], w: 5 });
      burst(n, x, y, 0, 0, function (vx, vy, a) { add({ k: 'dot', x: x + Math.cos(a) * r, y: y + Math.sin(a) * r, vx: -Math.cos(a) * r * 3.4, vy: -Math.sin(a) * r * 3.4, life: 0.3, c: B[1], r: 2.4 }); });
      return;
    }
    add({ k: 'flash', x, y, r: r * (st === 'holy' ? 0.9 : 0.7), life: st === 'fire' ? 0.22 : 0.28, c: B[1], grow: 0.5 });
    add({ k: 'shock', x, y, r0: r * 0.25, r1: r, life: 0.36, c: B[2], w: st === 'slam' ? 7 : 5, fill: st === 'fire' || st === 'frost' ? 0.22 : 0.1 });
    if (st === 'fire') {
      add({ k: 'flash', x, y, r: r * 0.4, life: 0.14, c: '#ffffff', grow: 0.2 });
      burst(n, x, y, r * 0.5, r * 2.2, function (vx, vy) { add({ k: 'flame', x: x + vx * 0.06, y: y + vy * 0.06, vx, vy: vy - 20, life: 0.3 + rnd() * 0.3, r: r * (0.16 + rnd() * 0.14) }); });
      burst(Math.ceil(n / 2), x, y, r * 0.3, r * 0.9, function (vx, vy) { add({ k: 'smoke', x: x + vx * 0.2, y: y + vy * 0.2, vx: vx * 0.4, vy: vy * 0.4 - 26, life: 0.8 + rnd() * 0.6, r: r * (0.18 + rnd() * 0.16), c: B[3], a: 0.5, delay: 0.1 }); });
      burst(n, x, y, r * 1.2, r * 3.4, function (vx, vy) { add({ k: 'dot', x, y, vx, vy, life: 0.4 + rnd() * 0.4, c: rnd() < 0.5 ? '#ffd060' : '#ff8a30', r: 1.6 + rnd() * 1.4 }); });
      if (big) burst(6, x, y, r * 0.8, r * 1.8, function (vx, vy) { add({ k: 'debris', x, y, vx, vy, h: 2, vh: 90 + rnd() * 110, life: 0.9, c: '#3a302a', s: 2.4 + rnd() * 2.4 }); });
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
      case 'smoke':
        add({ k: 'flash', x, y, r: 30, life: 0.2, c: '#ffffff', grow: 1 });
        for (let i = 0; i < 26; i++) { const a = rnd() * TAU, d = rnd() * 150; add({ k: 'smoke', x: x + Math.cos(a) * 20, y: y + 40 + Math.sin(a) * 20, vx: Math.cos(a) * d * 1.4, vy: Math.sin(a) * d * 1.2, life: 1.6 + rnd() * 1.2, r: 22 + rnd() * 22, c: '205,205,205', a: 0.4, delay: rnd() * 0.15 }); }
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
      case 'elixir': wave('#c8a0ff', 150); for (const u of S) { for (let i = 0; i < 4; i++) add({ k: 'shock', x: u.x + (rnd() - 0.5) * u.r * 2, y: u.y - rnd() * 10, r0: 1, r1: 4 + rnd() * 3, life: 0.6, delay: rnd() * 0.5, c: i % 2 ? '#e0c8ff' : '#ffffff', w: 1.2 }); sparkles(u, 2, '#e0c8ff'); } break;
      case 'whetstone': wave('#d8dce4', 150); for (const u of S) { add({ k: 'hitfx', x: u.x + u.r * 0.6, y: u.y - u.r * 0.4, ang: rnd() * TAU, n: 5, len: 10, life: 0.25, delay: dl(u) + rnd() * 0.3, c: '#fff6c0' }); sparkles(u, 1, '#ffffff'); } break;
      case 'rivets': wave('#9aa6b8', 150); for (const u of S) add({ k: 'hexfx', x: u.x, y: u.y, r0: u.r + 22, r1: u.r + 4, life: 0.45, delay: dl(u), c: '#b8c4d4' }); break;
      case 'rations': wave('#e8c070', 150); for (const u of S) { for (let i = 0; i < 2; i++) add({ k: 'smoke', x: u.x + (rnd() - 0.5) * 10, y: u.y - u.r, vx: 0, vy: -26, life: 0.9, delay: rnd() * 0.4, r: 4, c: '255,240,210', a: 0.5 }); sparkles(u, 2, '#ffd890', 1); } break;
      case 'swiftroot': wave('#f0e070', 150); for (const u of S) sparkles(u, 4, '#fff6a0', 1); break;
      case 'contract': wave('#ffd75a', 150); for (let i = 0; i < 10; i++) add({ k: 'debris', x, y, vx: (rnd() - 0.5) * 160, vy: (rnd() - 0.5) * 120, h: 6, vh: 140 + rnd() * 100, life: 0.9, c: '#ffd75a', s: 2.6 }); break;
      case 'bounty': wave('#ff5a4a', 200); add({ k: 'rays', x, y: y - 200, r: 90, n: 8, life: 0.9, c: '#ff5a4a', spin: 1 }); add({ k: 'shock', x, y: y - 200, r0: 90, r1: 10, life: 0.8, c: '#ff5a4a', w: 4 }); break;
      default: wave(e.battle ? '#ffd080' : '#a8f0a0', e.battle ? 260 : 150);
    }
  }

  // what a lasting item does to a soldier, for as long as it lasts: something on the ground beneath them, something on them
  const AURA = { warhorn: '255,176,64', ironbark: '140,230,150', quickoil: '255,240,140', bloodwine: '230,60,80', berserk: '255,80,48', smoke: '200,200,200', aegis: '191,228,255', fireflask: '255,138,48', frostbomb: '168,228,255', banner: '168,240,160' };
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
          for (let j = 0; j < 2; j++) { ctx.beginPath(); ctx.ellipse(x, y + r * 0.2, r + 4 + i * 3, (r + 4 + i * 3) * 0.86, 0, ph + j * Math.PI, ph + j * Math.PI + 2); ctx.stroke(); }
          if (id === 'quickoil') { ctx.strokeStyle = 'rgba(' + c + ',' + (a * 0.6).toFixed(3) + ')'; ctx.lineWidth = 1.4; ctx.beginPath(); for (let j = -1; j <= 1; j++) { const o = ((t * 3 + j * 0.37 + u.id * 0.31) % 1); ctx.moveTo(x + j * r * 0.6, y + r + o * 8); ctx.lineTo(x + j * r * 0.6, y + r + 8 + o * 16); } ctx.stroke(); }
        } else {
          ctx.fillStyle = 'rgba(' + c + ',' + a.toFixed(3) + ')'; ctx.strokeStyle = ctx.fillStyle;
          if (id === 'warhorn') { const o = (t * 1.6 + u.id * 0.3) % 1; ctx.globalAlpha = 1 - o; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x - 4, y - r - 3 - o * 9); ctx.lineTo(x, y - r - 7 - o * 9); ctx.lineTo(x + 4, y - r - 3 - o * 9); ctx.stroke(); ctx.globalAlpha = 1; }
          else if (id === 'ironbark') { const o = (t * 1.2 + u.id * 0.3) % 1; ctx.globalAlpha = 1 - o; ctx.fillRect(x + r * 0.6 - 1, y - r - 2 - o * 10 - 3, 2, 8); ctx.fillRect(x + r * 0.6 - 4, y - r - 2 - o * 10, 8, 2); ctx.globalAlpha = 1; }
          else if (id === 'fireflask') { for (let j = -1; j <= 1; j += 2) { const fl = 4 + Math.sin(t * 15 + u.id + j) * 2; ctx.beginPath(); ctx.moveTo(x + j * r * 0.7 - 2, y - r * 0.2); ctx.lineTo(x + j * r * 0.7, y - r * 0.2 - fl * 1.6); ctx.lineTo(x + j * r * 0.7 + 2, y - r * 0.2); ctx.fill(); } }
          else if (id === 'frostbomb') { const q = t * 1.6 + u.id; ctx.lineWidth = 1.4; ctx.beginPath(); for (let j = 0; j < 3; j++) { const w = q + j * Math.PI / 3, px = x - r * 0.7, py = y - r * 0.7; ctx.moveTo(px - Math.cos(w) * 4, py - Math.sin(w) * 4); ctx.lineTo(px + Math.cos(w) * 4, py + Math.sin(w) * 4); } ctx.stroke(); }
          else if (id === 'berserk') { for (let j = -1; j <= 1; j += 2) { const fl = 5 + Math.sin(t * 17 + u.id + j) * 2.4; ctx.beginPath(); ctx.moveTo(x + j * r * 0.5 - 2.4, y - r * 0.5); ctx.quadraticCurveTo(x + j * r * 0.5 + j, y - r * 0.5 - fl * 0.6, x + j * r * 0.5, y - r * 0.5 - fl * 1.5); ctx.quadraticCurveTo(x + j * r * 0.5 + 2, y - r * 0.5 - fl * 0.5, x + j * r * 0.5 + 2.4, y - r * 0.5); ctx.fill(); } }
          else if (id === 'bloodwine') { const q = t * 3 + u.id; ctx.beginPath(); ctx.arc(x + Math.cos(q) * (r + 3), y + Math.sin(q) * (r + 3) * 0.8, 2, 0, TAU); ctx.fill(); }
          else if (id === 'ash') { for (let j = 0; j < 2; j++) { const q = t * 2.4 + u.id + j * Math.PI; ctx.beginPath(); ctx.arc(x + Math.cos(q) * (r + 4), y - 3 + Math.sin(q) * (r + 4) * 0.5, 1.8, 0, TAU); ctx.fill(); } }
          else if (id === 'smoke') { ctx.fillStyle = 'rgba(' + c + ',' + (a * 0.3).toFixed(3) + ')'; for (let j = 0; j < 2; j++) { const q = t * 0.9 + u.id * 1.7 + j * 2.6; ctx.beginPath(); ctx.arc(x + Math.cos(q) * r * 0.9, y + Math.sin(q * 1.3) * r * 0.6, r * 0.75, 0, TAU); ctx.fill(); } }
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
    charm: ['#ff8ac0', function (c) { c.fillStyle = '#ff8ac0'; c.beginPath(); c.moveTo(0, 4); c.bezierCurveTo(-6, -0.5, -3, -5, 0, -1.6); c.bezierCurveTo(3, -5, 6, -0.5, 0, 4); c.fill(); }]
  };
  const ST = [];
  function status(ctx, u, x, y, t) {
    ST.length = 0;
    if (u.stun > 0) ST.push('stun'); if (u.root > 0) ST.push('root'); if (u.burnT > 0) ST.push('burn'); if (u.poisT > 0) ST.push('pois');
    if (u.slowT > 0) ST.push('slow'); if (u.fearT > 0) ST.push('fear'); if (u.silT > 0) ST.push('sil'); if (u.vulnT > 0) ST.push('vuln'); if (u.charmT > 0) ST.push('charm');
    const n = Math.min(ST.length, 5); if (!n) return;
    const sp = 14, x0 = x - (n - 1) * sp / 2;
    for (let i = 0; i < n; i++) {
      const I = ICON[ST[i]], cx = x0 + i * sp;
      ctx.fillStyle = 'rgba(12,12,16,0.82)'; ctx.beginPath(); ctx.arc(cx, y, 6.6, 0, TAU); ctx.fill(); ctx.strokeStyle = I[0]; ctx.lineWidth = 1.2; ctx.stroke();
      ctx.save(); ctx.translate(cx, y); ctx.scale(0.95, 0.95); I[1](ctx, t + u.id); ctx.restore();
    }
  }

  // an event from the simulation; returns true when it has been dealt with here
  function spawn(R, e) {
    P = R.parts; LR = R;
    const lots = P.length > 480;
    switch (e.t) {
      case 'hit': {
        if (lots && !e.crit && !e.big) return false;
        const y = e.y + 6, a = rnd() * TAU;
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
        const r = e.r, c = e.c || '#888';
        if (e.boss || !(e.u && G.Fig && G.Fig.has(e.u))) add({ k: 'stain', x: e.x, y: e.y, r: r * 1.1, life: 7, c: e.team === 0 ? '#5a1010' : '#2a1a1a' });      // (a body brings its own stain to where it comes to rest)
        // the body stays where it fell for a moment, then sinks into the ground (a lord is blown apart instead)
        if (e.u && !e.boss && P.length < 700 && G.Fig && G.Fig.has(e.u)) {
          const b = Object.create(e.u), kb = e.kb || { x: Math.cos(rnd() * TAU), y: Math.sin(rnd() * TAU), f: 0.15 };
          const v = Math.min(330, (60 + 300 * kb.f) / Math.sqrt(Math.max(0.5, e.u.mass || e.u.def.mass || 1)));
          const vx = kb.x * v, vy = kb.y * v, sp = (rnd() < 0.5 ? -1 : 1) * (2 + rnd() * 3) * v / 120;
          b.flash = 0; b.cface = (e.u.face || 0) + Math.PI;
          const gear = !lots && G.Fig.gearOf ? G.Fig.gearOf(e.u) : null;
          if (gear) b.noGear = true;
          add({ k: 'corpse', g: 1, x: e.x, y: e.y, u: b, life: 5.5, sc: e.team === 0 ? '#5a1010' : '#2a1a1a', vx: vx, vy: vy, spin: sp, air: Math.min(0.4, 0.12 + v / 1200), hop: 0 });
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
        burst(5, e.x, e.y, 20, 60, function (vx, vy) { add({ k: 'smoke', x: e.x, y: e.y + e.r * 0.5, vx, vy: vy * 0.5, life: 0.5 + rnd() * 0.3, r: 5 + rnd() * 4, c: '150,134,110', a: 0.4 }); });
        add({ k: 'text', x: e.x, y: e.y - e.r - 6, vy: -18, life: 1.2, s: 'DOWN', c: '#ff5a4a', size: 12 });
        return true;
      case 'revive':
        add({ k: 'pillar', x: e.x, y: e.y, w: 30, h: 190, life: 0.7, c: '255,246,192' }); add({ k: 'ring', x: e.x, y: e.y, r0: 34, r1: 6, life: 0.5, c: '#fff6c0', w: 3 });
        for (let i = 0; i < 7; i++) add({ k: 'sparkle', x: e.x + (rnd() - 0.5) * 26, y: e.y + (rnd() - 0.5) * 20, vx: 0, vy: -40 - rnd() * 50, life: 0.6 + rnd() * 0.5, c: '#fff6c0', s: 3 + rnd() * 3 });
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
      case 'slash': add({ k: 'slashfx', x: e.x, y: e.y - 4, x2: e.x2, y2: e.y2 - 4, life: 0.22 }); add({ k: 'crescent', x: e.x2, y: e.y2, ang: Math.atan2(e.y2 - e.y, e.x2 - e.x) - 1.2, r: 16, life: 0.2, c: '#ffffff' }); return true;
      case 'beamfire': {
        const c = e.k === 'ice' ? '#bfeaff' : e.k === 'void' ? '#c080ff' : '#e8a0ff';
        add({ k: 'beamfx', x: e.x, y: e.y, x2: e.x2, y2: e.y2, life: 0.4, c, w: e.w, heavy: 1 });
        add({ k: 'flash', x: e.x, y: e.y, r: e.w * 1.2, life: 0.3, c: '#ffffff', grow: 0.4 });
        const dx = e.x2 - e.x, dy = e.y2 - e.y, d = Math.hypot(dx, dy) || 1, nx = -dy / d, ny = dx / d;
        for (let i = 0; i < 16; i++) { const q = rnd(), s = (rnd() < 0.5 ? -1 : 1) * (40 + rnd() * 90); add({ k: 'dot', x: e.x + dx * q, y: e.y + dy * q, vx: nx * s, vy: ny * s, life: 0.3 + rnd() * 0.3, c, r: 1.6 + rnd() * 1.6 }); }
        R.shake = Math.max(R.shake, 7);
        return true;
      }
      case 'blink':
        add({ k: 'ring', x: e.x, y: e.y, r0: 20, r1: 2, life: 0.25, c: '#b8a0ff', w: 2.4 }); add({ k: 'pillar', x: e.x, y: e.y, w: 10, h: 70, life: 0.25, c: '200,180,255' });
        for (let i = 0; i < 4; i++) add({ k: 'sparkle', x: e.x + (rnd() - 0.5) * 20, y: e.y + (rnd() - 0.5) * 20, vx: 0, vy: -20, life: 0.3 + rnd() * 0.2, c: '#d8c8ff', s: 3 });
        return true;
      case 'poof': burst(5, e.x, e.y, 10, 40, function (vx, vy) { add({ k: 'smoke', x: e.x, y: e.y, vx, vy: vy - 10, life: 0.4 + rnd() * 0.3, r: 5 + rnd() * 4, c: '210,220,205', a: 0.5 }); }); return true;
      case 'charge':
        burst(5, e.x, e.y, 20, 70, function (vx, vy) { add({ k: 'smoke', x: e.x, y: e.y + 4, vx, vy: vy * 0.5, life: 0.4 + rnd() * 0.3, r: 5 + rnd() * 4, c: '190,170,140', a: 0.45 }); });
        add({ k: 'shock', x: e.x, y: e.y, r0: 6, r1: 26, life: 0.3, c: '#e8d8b0', w: 2 });
        return true;
      case 'cone': {
        add({ k: 'conefx', x: e.x, y: e.y, ang: e.ang, len: e.len, arc: e.arc, life: 0.45 });
        for (let i = 0; i < 14; i++) { const a = e.ang + (rnd() * 2 - 1) * e.arc, s = e.len * (1.6 + rnd() * 1.4); add({ k: 'flame', x: e.x + Math.cos(a) * 10, y: e.y + Math.sin(a) * 10, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 0.35 + rnd() * 0.25, r: 6 + rnd() * 8, delay: rnd() * 0.12 }); }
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
      case 'flash': { const r = p.r * (1 + (p.grow || 0) * q); if (r <= 0) break; ctx.globalAlpha = 0.75 * f; ctx.fillStyle = p.c; ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, TAU); ctx.fill(); ctx.globalAlpha = 0.5 * f; ctx.beginPath(); ctx.arc(p.x, p.y, r * 0.55, 0, TAU); ctx.fill(); ctx.globalAlpha = 1; break; }
      case 'shock': {
        const e = 1 - f * f, r = p.r0 + (p.r1 - p.r0) * e;
        if (p.fill) { ctx.globalAlpha = p.fill * f; ctx.fillStyle = p.c; ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, TAU); ctx.fill(); }
        ctx.globalAlpha = f; ctx.strokeStyle = p.c; ctx.lineWidth = Math.max(0.6, p.w * f); ctx.beginPath(); ctx.arc(p.x, p.y, Math.max(1, r), 0, TAU); ctx.stroke();
        ctx.globalAlpha = f * 0.6; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = Math.max(0.4, p.w * f * 0.35); ctx.beginPath(); ctx.arc(p.x, p.y, Math.max(1, r), 0, TAU); ctx.stroke(); ctx.globalAlpha = 1; break;
      }
      case 'smoke': { p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 0.94; p.vy *= 0.94; ctx.fillStyle = 'rgba(' + p.c + ',' + (p.a * f * Math.min(1, q * 8)).toFixed(3) + ')'; ctx.beginPath(); ctx.arc(p.x, p.y, p.r * (0.6 + q * 1.3), 0, TAU); ctx.fill(); break; }
      case 'flame': {
        p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 0.88; p.vy *= 0.88;
        const r = p.r * (0.5 + f * 0.7);
        ctx.globalAlpha = Math.min(1, f * 2) * 0.85; ctx.fillStyle = f > 0.6 ? '#ffe070' : f > 0.32 ? '#ff8a2a' : '#b8321a'; ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, TAU); ctx.fill();
        if (f > 0.5) { ctx.fillStyle = '#fff8d0'; ctx.beginPath(); ctx.arc(p.x, p.y, r * 0.45, 0, TAU); ctx.fill(); } ctx.globalAlpha = 1; break;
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
        for (let i = 0; i < 4; i++) { ctx.fillStyle = 'rgba(' + p.c + ',' + (a * (0.34 - i * 0.07)).toFixed(3) + ')'; ctx.fillRect(p.x - w / 2, p.y - p.h * (i + 1) / 4, w, p.h / 4 + 0.5); }
        ctx.fillStyle = 'rgba(255,255,255,' + (a * 0.5).toFixed(3) + ')'; ctx.fillRect(p.x - w * 0.16, p.y - p.h * 0.75, w * 0.32, p.h * 0.75);
        ctx.fillStyle = 'rgba(' + p.c + ',' + (a * 0.4).toFixed(3) + ')'; ctx.beginPath(); ctx.ellipse(p.x, p.y, w * 0.9, w * 0.4, 0, 0, TAU); ctx.fill(); break;
      }
      case 'swirl': {
        ctx.strokeStyle = p.c; ctx.lineWidth = 2.6; ctx.globalAlpha = f; const r = p.r * (0.3 + 0.7 * f);
        for (let i = 0; i < 3; i++) { const a = p.ph + q * p.spin + i * TAU / 3; ctx.beginPath(); ctx.arc(p.x, p.y, Math.max(1, r), a, a + 1.5); ctx.stroke(); } ctx.globalAlpha = 1; break;
      }
      case 'tendril': {
        const g = Math.min(1, q * 3), L = p.len * g; ctx.strokeStyle = p.c; ctx.globalAlpha = Math.min(1, f * 2.5); ctx.lineWidth = p.thin ? 1.2 : 3.4 * (0.4 + 0.6 * f); ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.quadraticCurveTo(p.x + Math.cos(p.ang + p.curl * 0.5) * L * 0.6, p.y + Math.sin(p.ang + p.curl * 0.5) * L * 0.6, p.x + Math.cos(p.ang) * L, p.y + Math.sin(p.ang) * L); ctx.stroke(); ctx.lineCap = 'butt'; ctx.globalAlpha = 1; break;
      }
      case 'hitfx': {
        ctx.strokeStyle = p.c; ctx.globalAlpha = f; ctx.lineWidth = 1.8; ctx.lineCap = 'round'; ctx.beginPath();
        for (let i = 0; i < p.n; i++) { const a = p.ang + i * TAU / p.n + (i % 2) * 0.4, r0 = 2 + q * p.len * 0.6, r1 = r0 + p.len * (0.4 + 0.6 * f) * (i % 2 ? 0.6 : 1); ctx.moveTo(p.x + Math.cos(a) * r0, p.y + Math.sin(a) * r0); ctx.lineTo(p.x + Math.cos(a) * r1, p.y + Math.sin(a) * r1); }
        ctx.stroke(); ctx.lineCap = 'butt'; ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(p.x, p.y, 3 * f, 0, TAU); ctx.fill(); ctx.globalAlpha = 1; break;
      }
      case 'crescent': {
        const sweep = p.wide ? 2.6 : 1.7, a0 = p.ang + q * 1.4, r = p.r * (0.85 + 0.15 * q), th = r * (p.wide ? 0.2 : 0.34) * f;
        ctx.globalAlpha = Math.min(1, f * 1.6) * 0.9; ctx.fillStyle = p.c; ctx.beginPath(); ctx.arc(p.x, p.y, r, a0, a0 + sweep);
        ctx.arc(p.x - Math.cos(a0 + sweep / 2) * th, p.y - Math.sin(a0 + sweep / 2) * th, r, a0 + sweep, a0, true); ctx.closePath(); ctx.fill(); ctx.globalAlpha = 1; break;
      }
      case 'slashfx': {
        const dx = p.x2 - p.x, dy = p.y2 - p.y, d = Math.hypot(dx, dy) || 1, nx = -dy / d, ny = dx / d, w = 5 * f, hx = p.x + dx * Math.min(1, q * 4), hy = p.y + dy * Math.min(1, q * 4);
        ctx.globalAlpha = f * 0.9; ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x + dx * 0.7 + nx * w, p.y + dy * 0.7 + ny * w); ctx.lineTo(hx, hy); ctx.lineTo(p.x + dx * 0.7 - nx * w, p.y + dy * 0.7 - ny * w); ctx.closePath(); ctx.fill();
        ctx.globalAlpha = f * 0.35; ctx.strokeStyle = '#bfe4ff'; ctx.lineWidth = 9 * f; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(hx, hy); ctx.stroke(); ctx.lineCap = 'butt'; ctx.globalAlpha = 1; break;
      }
      case 'beamfx': {
        const w = p.w * (p.heavy ? (0.55 + 0.45 * f + Math.sin(f * 60) * 0.06) : (0.4 + 0.6 * f));
        ctx.lineCap = 'round'; ctx.strokeStyle = p.c;
        ctx.globalAlpha = 0.28 * f; ctx.lineWidth = w * 2.2; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x2, p.y2); ctx.stroke();
        ctx.globalAlpha = 0.8 * f; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x2, p.y2); ctx.stroke();
        ctx.globalAlpha = f; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = Math.max(1, w * 0.36); ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x2, p.y2); ctx.stroke(); ctx.lineCap = 'butt';
        if (!p.heavy) { const t = Math.min(1, q * 2.2); ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(p.x + (p.x2 - p.x) * t, p.y + (p.y2 - p.y) * t, 2.6, 0, TAU); ctx.fill(); }
        else { ctx.globalAlpha = 0.7 * f; ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(p.x2, p.y2, w * 0.9, 0, TAU); ctx.fill(); }
        ctx.globalAlpha = 1; break;
      }
      case 'boltfx': {
        const n = p.pts.length / 2 + 1, flick = f > 0.7 || (f > 0.3 && f < 0.5) ? 1 : 0.45;
        const path = function () { ctx.beginPath(); ctx.moveTo(p.x, p.y); for (let i = 1; i < n; i++) ctx.lineTo(p.x + (p.x2 - p.x) * i / n + p.pts[i * 2 - 2], p.y + (p.y2 - p.y) * i / n + p.pts[i * 2 - 1]); ctx.lineTo(p.x2, p.y2); };
        ctx.lineJoin = 'round'; ctx.globalAlpha = 0.35 * f * flick; ctx.strokeStyle = p.c; ctx.lineWidth = 8; path(); ctx.stroke();
        ctx.globalAlpha = f * flick; ctx.lineWidth = 3; path(); ctx.stroke(); ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.3; path(); ctx.stroke();
        if (n > 2) { const i = 1, bx = p.x + (p.x2 - p.x) * i / n + p.pts[0], by = p.y + (p.y2 - p.y) * i / n + p.pts[1]; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx + p.pts[1] * 1.2, by - p.pts[0] * 1.2); ctx.stroke(); }
        ctx.lineJoin = 'miter'; ctx.globalAlpha = 1; break;
      }
      case 'conefx': {
        const L = p.len * Math.min(1, 0.35 + q * 1.6), cols = ['#b8321a', '#ff8a2a', '#ffe070'];
        for (let i = 0; i < 3; i++) { ctx.globalAlpha = (0.3 + i * 0.1) * f; ctx.fillStyle = cols[i]; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.arc(p.x, p.y, L * (1 - i * 0.22), p.ang - p.arc * (1 - i * 0.25), p.ang + p.arc * (1 - i * 0.25)); ctx.closePath(); ctx.fill(); }
        ctx.globalAlpha = 1; break;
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
        ctx.globalAlpha = 0.2 * al; ctx.beginPath(); ctx.ellipse(p.x, p.y, p.r * 0.8, p.r * 0.68, 0, 0, TAU); ctx.fill();
        ctx.globalAlpha = 0.22 * al; ctx.beginPath(); ctx.ellipse(p.x, p.y, p.r * 0.5, p.r * 0.42, 0, 0, TAU); ctx.fill();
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
        if (p.what === 'net') { const r = 5 + q * 9; ctx.strokeStyle = '#d8d0b0'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 4; ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r); ctx.lineTo(-Math.cos(a) * r, -Math.sin(a) * r); } ctx.stroke(); for (let i = 0; i < 4; i++) { ctx.fillStyle = '#6a6a6a'; ctx.beginPath(); ctx.arc(Math.cos(i * 1.57) * r, Math.sin(i * 1.57) * r, 1.6, 0, TAU); ctx.fill(); } }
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
        ctx.fillStyle = 'rgba(210,235,255,' + (a * 0.2).toFixed(3) + ')'; ctx.beginPath(); ctx.arc(x, y, 12, 0, TAU); ctx.fill();
        ctx.fillStyle = 'rgba(235,245,255,' + (a * 0.85).toFixed(3) + ')'; ctx.beginPath(); ctx.arc(x, y, 3.6, 0, TAU); ctx.moveTo(x - 3, y + 1); ctx.quadraticCurveTo(x + Math.sin(q * 12) * 4, y + 12, x, y + 20); ctx.quadraticCurveTo(x + Math.sin(q * 12) * 4, y + 10, x + 3, y + 1); ctx.fill(); break;
      }
      default: break;
    }
  }

  // ---------------- missiles in flight ----------------
  function trail(ctx, x, y, nx, ny, col, r, n, step) { ctx.fillStyle = col; for (let i = n; i >= 1; i--) { ctx.globalAlpha = 0.5 * (1 - i / (n + 1)); ctx.beginPath(); ctx.arc(x - nx * i * step, y - ny * i * step, r * (1 - i / (n + 1.5)), 0, TAU); ctx.fill(); } ctx.globalAlpha = 1; }
  function projs(ctx, sim, R) {
    const ps = sim.projs, t = R.time;
    for (let i = 0; i < ps.length; i++) {
      const p = ps[i], c = PROJ_COL[p.kind] || '#fff', k = p.kind;
      if (!R.all && (p.y < R.camY - 60 || p.y > R.camY + R.viewH + 80)) continue;
      let h = 10, vx = p.vx, vy = p.vy;
      if (p.lob) { const f = p.tt / p.T; h = p.h + 4; vx = (p.tx - p.sx) / p.T; vy = (p.ty - p.sy) / p.T - Math.PI * Math.cos(Math.PI * f) * p.arcH / p.T; }
      const s = Math.sqrt(vx * vx + vy * vy) || 1, nx = vx / s, ny = vy / s, x = p.x, y = p.y - h, ang = Math.atan2(ny, nx);
      const big = k === 'boulder' ? 9 : k === 'shell' || k === 'bomb' ? 6 : k === 'fireball' ? 7 : 4;
      ctx.fillStyle = 'rgba(0,0,0,' + Math.max(0.08, 0.26 - h * 0.0016).toFixed(3) + ')'; ctx.beginPath(); ctx.ellipse(p.x, p.y + 2, big * (1 + h * 0.004), big * 0.5 * (1 + h * 0.004), 0, 0, TAU); ctx.fill();
      ctx.save(); ctx.translate(x, y); ctx.scale(1.35, 1.35); ctx.translate(-x, -y);      // missiles are drawn to the scale of the bigger bodies
      switch (k) {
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
          ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x - r * 0.2, y - r * 0.25, r * 0.55, 0, TAU); ctx.fill(); break;
        }
        case 'shot': ctx.strokeStyle = 'rgba(255,240,180,0.5)'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(x - nx * 16, y - ny * 16); ctx.lineTo(x, y); ctx.stroke(); ctx.fillStyle = '#fff6d0'; ctx.beginPath(); ctx.arc(x, y, 2.2, 0, TAU); ctx.fill(); break;
        case 'bomb': case 'shell': {
          trail(ctx, x, y, nx, ny, 'rgb(150,144,136)', 4, 4, 7);
          ctx.fillStyle = '#26262a'; ctx.strokeStyle = 'rgba(0,0,0,0.7)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(x, y, 6, 0, TAU); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#6a6a72'; ctx.beginPath(); ctx.arc(x - 2, y - 2.4, 2, 0, TAU); ctx.fill();
          const fz = 2.4 + Math.sin(t * 40 + i) * 1.2; ctx.fillStyle = '#ffd060'; ctx.beginPath(); ctx.arc(x - nx * 7, y - ny * 7, fz, 0, TAU); ctx.fill(); ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(x - nx * 7, y - ny * 7, fz * 0.45, 0, TAU); ctx.fill(); break;
        }
        case 'fire': case 'fireball': {
          const r = k === 'fireball' ? 7.5 : 4.6, fl = 1 + Math.sin(t * 30 + i) * 0.12;
          ctx.fillStyle = 'rgba(255,130,40,0.18)'; ctx.beginPath(); ctx.arc(x, y, r * 2.6, 0, TAU); ctx.fill();
          trail(ctx, x, y, nx, ny, '#b8321a', r * 1.1, 5, r * 0.9); trail(ctx, x, y, nx, ny, '#ff8a2a', r * 0.9, 4, r * 0.8);
          ctx.fillStyle = '#ff9a30'; ctx.beginPath(); ctx.arc(x, y, r * fl, 0, TAU); ctx.fill(); ctx.fillStyle = '#ffe070'; ctx.beginPath(); ctx.arc(x + nx, y + ny, r * 0.62, 0, TAU); ctx.fill(); ctx.fillStyle = '#fffbe0'; ctx.beginPath(); ctx.arc(x + nx * 1.5, y + ny * 1.5, r * 0.3, 0, TAU); ctx.fill(); break;
        }
        case 'ice': {
          trail(ctx, x, y, nx, ny, '#d8f4ff', 3, 4, 6);
          ctx.save(); ctx.translate(x, y); ctx.rotate(ang); ctx.fillStyle = '#7ad0f8'; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(8, 0); ctx.lineTo(0, -3.4); ctx.lineTo(-7, 0); ctx.lineTo(0, 3.4); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#e8faff'; ctx.beginPath(); ctx.moveTo(8, 0); ctx.lineTo(0, -3.4); ctx.lineTo(-1, 0); ctx.closePath(); ctx.fill(); ctx.restore(); break;
        }
        case 'spark': {
          ctx.fillStyle = 'rgba(160,200,255,0.25)'; ctx.beginPath(); ctx.arc(x, y, 9, 0, TAU); ctx.fill(); ctx.strokeStyle = '#e8f2ff'; ctx.lineWidth = 1.2; ctx.beginPath();
          for (let j = 0; j < 4; j++) { const a = rnd() * TAU; ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * 5 + (rnd() - 0.5) * 4, y + Math.sin(a) * 5 + (rnd() - 0.5) * 4); ctx.lineTo(x + Math.cos(a) * 9, y + Math.sin(a) * 9); }
          ctx.stroke(); ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(x, y, 2.6, 0, TAU); ctx.fill(); break;
        }
        case 'note': {
          const by = y + Math.sin(t * 14 + i) * 2.4; ctx.fillStyle = 'rgba(255,160,216,0.22)'; ctx.beginPath(); ctx.arc(x, by, 9, 0, TAU); ctx.fill();
          ctx.fillStyle = c; ctx.strokeStyle = c; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.ellipse(x - 1.5, by + 3, 3.4, 2.6, -0.4, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.moveTo(x + 1.4, by + 2.4); ctx.lineTo(x + 1.4, by - 7); ctx.quadraticCurveTo(x + 6, by - 6, x + 5.4, by - 2); ctx.stroke(); break;
        }
        case 'holy': {
          ctx.fillStyle = 'rgba(255,246,192,0.25)'; ctx.beginPath(); ctx.arc(x, y, 10, 0, TAU); ctx.fill(); trail(ctx, x, y, nx, ny, '#fff6c0', 3, 4, 6);
          const r = 6.5 + Math.sin(t * 20 + i); ctx.fillStyle = '#fffbe6'; ctx.beginPath(); for (let j = 0; j < 8; j++) { const a = j * TAU / 8 + t * 3, rr = j % 2 ? r * 0.36 : r; if (j) ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); else ctx.moveTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } ctx.closePath(); ctx.fill(); break;
        }
        case 'web': {
          ctx.strokeStyle = 'rgba(240,240,248,0.8)'; ctx.lineWidth = 1; ctx.beginPath(); for (let j = 0; j < 6; j++) { const a = t * 5 + j * TAU / 6; ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * 8, y + Math.sin(a) * 8); } ctx.stroke(); ctx.beginPath(); ctx.arc(x, y, 5, 0, TAU); ctx.stroke(); ctx.fillStyle = '#f4f4fa'; ctx.beginPath(); ctx.arc(x, y, 2.6, 0, TAU); ctx.fill(); break;
        }
        case 'acid': {
          trail(ctx, x, y, nx, ny, '#8ab820', 3.4, 4, 6); ctx.fillStyle = '#8ab820'; ctx.beginPath(); ctx.arc(x, y, 5, 0, TAU); ctx.fill(); ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x - 1, y - 1, 3.4, 0, TAU); ctx.fill(); ctx.fillStyle = '#f0ffb0'; ctx.beginPath(); ctx.arc(x - 1.6, y - 1.8, 1.3, 0, TAU); ctx.fill(); break;
        }
        case 'rune': case 'hex': {
          ctx.fillStyle = k === 'rune' ? 'rgba(110,224,216,0.22)' : 'rgba(176,96,224,0.24)'; ctx.beginPath(); ctx.arc(x, y, 10, 0, TAU); ctx.fill(); trail(ctx, x, y, nx, ny, c, 3, 3, 6);
          ctx.save(); ctx.translate(x, y); ctx.rotate(t * (k === 'rune' ? 6 : -5) + i); ctx.strokeStyle = c; ctx.lineWidth = 1.6; ctx.beginPath();
          if (k === 'rune') { ctx.rect(-4.4, -4.4, 8.8, 8.8); ctx.moveTo(0, -6.2); ctx.lineTo(6.2, 0); ctx.lineTo(0, 6.2); ctx.lineTo(-6.2, 0); ctx.closePath(); } else { ctx.moveTo(0, -6.5); ctx.lineTo(5.6, 3.3); ctx.lineTo(-5.6, 3.3); ctx.closePath(); }
          ctx.stroke(); ctx.restore(); ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(x, y, 1.7, 0, TAU); ctx.fill(); break;
        }
        case 'shadow': {
          ctx.fillStyle = 'rgba(110,60,190,0.25)'; ctx.beginPath(); ctx.arc(x, y, 10, 0, TAU); ctx.fill(); trail(ctx, x, y, nx, ny, '#3a1c6a', 5, 5, 6);
          ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x, y, 5, 0, TAU); ctx.fill(); ctx.fillStyle = '#12061e'; ctx.beginPath(); ctx.arc(x, y, 2.8, 0, TAU); ctx.fill(); break;
        }
        default: {                                     // arcane, orb and anything unnamed: a glowing mote with two sparks circling it
          ctx.fillStyle = c; ctx.globalAlpha = 0.22; ctx.beginPath(); ctx.arc(x, y, 10, 0, TAU); ctx.fill(); ctx.globalAlpha = 1; trail(ctx, x, y, nx, ny, c, 3.6, 4, 6);
          ctx.beginPath(); ctx.arc(x, y, 4.4, 0, TAU); ctx.fill(); ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(x, y, 2, 0, TAU); ctx.fill();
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
  const HZ_R = { vent: 13, blizzard: 26, web: 11, gas: 15, grave: 11, rift: 14 };
  function hzSetup(z, R) {
    const W = 880, top = R.camY, r1 = rnd(), r2 = rnd(), r3 = rnd(), k = z.kind;
    const side = function (H0, H1) { const left = z.x < W / 2 ? r1 < 0.7 : r1 < 0.3; return { mode: 'lob', dx: (left ? -70 : W + 70) - z.x, dy: -260 + r2 * 340, H: H0 + r3 * (H1 - H0) }; };
    const above = function (H0, H1) { return { mode: 'lob', dx: -300 + r2 * 600, dy: top - 90 - z.y, H: H0 + r3 * (H1 - H0) }; };
    const fall = function (H0, H1, d0, d1) { const a = -Math.PI * (0.15 + r2 * 0.7), d = d0 + r3 * (d1 - d0); return { mode: 'fall', dx: Math.cos(a) * d, dy: Math.sin(a) * d, H: H0 + r1 * (H1 - H0) }; };
    let o;
    if (k === 'vent') o = r1 < 0.45 ? side(200, 320) : r1 < 0.8 ? above(160, 280) : fall(620, 760, 120, 260);
    else if (k === 'blizzard') o = r1 < 0.6 ? fall(620, 780, 200, 380) : side(120, 200);
    else if (k === 'web') o = r1 < 0.65 ? side(50, 110) : fall(560, 660, 40, 140);
    else if (k === 'gas') o = r1 < 0.6 ? side(90, 150) : above(90, 150);
    else if (k === 'grave') { o = r1 < 0.6 ? side(0, 0) : above(0, 0); o.mode = 'skim'; }
    else o = r1 < 0.65 ? fall(640, 780, 60, 220) : side(60, 110);
    if (R.all) { const d = Math.hypot(o.dx, o.dy) || 1, m = Math.min(1, 100 / d); o.dx *= m; o.dy *= m; o.H = o.mode === 'fall' ? 120 : Math.min(o.H, 50); }
    o.seed = rnd() * 100; o.trail = 0; HZ.set(z, o); return o;
  }
  // where it is at f (0..1): ground point and height above it
  function hzAt(z, o, f, out) {
    const g = 1 - f; out.x = z.x + o.dx * g; out.y = z.y + o.dy * g;
    if (o.mode === 'lob') out.h = 4 * o.H * f * g + 6 * g;
    else if (o.mode === 'fall') out.h = o.H * (1 - f * f);
    else { const d = Math.hypot(o.dx, o.dy) || 1, w = Math.sin(f * 11 + o.seed) * 26 * g; out.x += -o.dy / d * w; out.y += o.dx / d * w; out.h = (30 + Math.sin(f * 14 + o.seed) * 8) * Math.min(1, g / 0.16); }
    return out;
  }
  const HP = { x: 0, y: 0, h: 0 }, HP2 = { x: 0, y: 0, h: 0 };
  function hzShadow(ctx, z, R) {
    const o = HZ.get(z) || hzSetup(z, R), f = Math.max(0, Math.min(1, 1 - z.warn / (z.w0 || 1))), p = hzAt(z, o, f, HP), br = HZ_R[z.kind] || 12;
    const near = 1 - Math.min(1, p.h / 420), r = br * (1.5 - 0.5 * near) * (z.kind === 'blizzard' ? 1.15 : 1), a = 0.07 + 0.25 * near * near;
    ctx.fillStyle = 'rgba(0,0,0,' + (a * 0.5).toFixed(3) + ')'; ctx.beginPath(); ctx.ellipse(p.x, p.y + 2, r * 1.25, r * 0.7, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,' + a.toFixed(3) + ')'; ctx.beginPath(); ctx.ellipse(p.x, p.y + 2, r * 0.9, r * 0.5, 0, 0, TAU); ctx.fill();
  }
  function hazards(ctx, sim, R, dt) {
    const zs = sim.zones, t = R.time; P = R.parts; LR = R;
    for (let i = 0; i < zs.length; i++) {
      const z = zs[i]; if (!z.neutral) continue;
      const o = HZ.get(z) || hzSetup(z, R), f = Math.max(0, Math.min(1, 1 - z.warn / (z.w0 || 1))), p = hzAt(z, o, f, HP), q = hzAt(z, o, Math.min(1, f + 0.02), HP2);
      const x = p.x, y = p.y - p.h, ang = Math.atan2((q.y - q.h) - y, q.x - x), k = z.kind, sc = 1 + Math.min(0.5, p.h / 1100), br = (HZ_R[k] || 12) * sc, nx = Math.cos(ang), ny = Math.sin(ang);
      // what it leaves in the air behind it
      o.trail -= dt || 0.016;
      if (o.trail <= 0 && P.length < 600) {
        o.trail = k === 'web' || k === 'grave' ? 0.05 : 0.035;
        if (k === 'vent') { add({ k: 'smoke', x: x - nx * br, y: y - ny * br, vx: (rnd() - 0.5) * 16, vy: -10, life: 0.9, r: br * 0.7, c: '50,40,36', a: 0.5 }); add({ k: 'flame', x: x - nx * br * 0.6, y: y - ny * br * 0.6, vx: -nx * 30 + (rnd() - 0.5) * 20, vy: -ny * 30 + (rnd() - 0.5) * 20, life: 0.3, r: br * 0.6 }); }
        else if (k === 'blizzard') { add({ k: 'smoke', x: x - nx * br * 0.8, y: y - ny * br * 0.8, vx: (rnd() - 0.5) * 30, vy: (rnd() - 0.5) * 30, life: 0.7, r: br * 0.5, c: '235,244,252', a: 0.5 }); add({ k: 'dot', x: x + (rnd() - 0.5) * br * 2, y: y + (rnd() - 0.5) * br * 2, vx: -nx * 60, vy: -ny * 60 + 30, life: 0.5, c: '#ffffff', r: 2 }); }
        else if (k === 'gas') add({ k: 'smoke', x: x - nx * br * 0.6, y: y - ny * br * 0.6, vx: (rnd() - 0.5) * 14, vy: -8, life: 1.1, r: br * 0.6, c: '150,190,60', a: 0.4 });
        else if (k === 'grave') add({ k: 'smoke', x: x - nx * 6, y: y - ny * 6, vx: 0, vy: -10, life: 0.6, r: 7, c: '140,230,190', a: 0.4 });
        else if (k === 'rift') { add({ k: 'dot', x: x + (rnd() - 0.5) * br, y: y + (rnd() - 0.5) * br, vx: -nx * 40, vy: -ny * 40, life: 0.5, c: rnd() < 0.5 ? '#c080ff' : '#e0c0ff', r: 2.2 }); add({ k: 'smoke', x: x - nx * br, y: y - ny * br, vx: 0, vy: 0, life: 0.5, r: br * 0.6, c: '60,20,100', a: 0.45 }); }
        else if (k === 'web') add({ k: 'tendril', x: x - nx * br, y: y - ny * br, ang: ang + Math.PI + (rnd() - 0.5) * 0.8, len: 16 + rnd() * 14, life: 0.5, c: '#f0f0f8', curl: (rnd() - 0.5), thin: 1 });
      }
      ctx.save(); ctx.translate(x, y);
      if (k === 'vent') {                              // a bomb of half-molten rock
        ctx.fillStyle = 'rgba(255,120,30,0.2)'; ctx.beginPath(); ctx.arc(0, 0, br * 2.4, 0, TAU); ctx.fill();
        ctx.save(); ctx.rotate(ang); ctx.fillStyle = '#ff8a2a'; ctx.beginPath(); ctx.moveTo(br * 0.8, -br * 0.9); ctx.quadraticCurveTo(-br * 2.6, -br * 0.3 + Math.sin(t * 30) * 2, -br * 3.2, 0); ctx.quadraticCurveTo(-br * 2.6, br * 0.3, br * 0.8, br * 0.9); ctx.fill(); ctx.fillStyle = '#ffe070'; ctx.beginPath(); ctx.moveTo(br * 0.6, -br * 0.55); ctx.quadraticCurveTo(-br * 1.6, 0, br * 0.6, br * 0.55); ctx.fill(); ctx.restore();
        ctx.rotate(t * 5 + o.seed); ctx.fillStyle = '#2a1c18'; ctx.strokeStyle = 'rgba(10,6,4,0.8)'; ctx.lineWidth = 1.2; ctx.beginPath(); for (let j = 0; j < 7; j++) { const a = j * TAU / 7, rr = br * (j % 2 ? 0.84 : 1); if (j) ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); else ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); } ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.strokeStyle = '#ff7a20'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-br * 0.6, -br * 0.2); ctx.lineTo(-br * 0.1, br * 0.1); ctx.lineTo(br * 0.2, -br * 0.4); ctx.moveTo(-br * 0.1, br * 0.1); ctx.lineTo(br * 0.3, br * 0.6); ctx.stroke(); ctx.strokeStyle = '#ffe070'; ctx.lineWidth = 0.8; ctx.stroke();
      } else if (k === 'blizzard') {                   // a great ball of packed snow and ice
        ctx.fillStyle = '#a8c4dc'; ctx.strokeStyle = 'rgba(60,90,120,0.7)'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.arc(0, 0, br, 0, TAU); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#eef6fc'; ctx.beginPath(); ctx.arc(-br * 0.14, -br * 0.16, br * 0.82, 0, TAU); ctx.fill(); ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(-br * 0.3, -br * 0.34, br * 0.42, 0, TAU); ctx.fill();
        ctx.rotate(t * 4 + o.seed); ctx.fillStyle = '#9fd0f0'; for (let j = 0; j < 4; j++) { const a = j * 1.7; ctx.beginPath(); ctx.moveTo(Math.cos(a) * br * 0.3, Math.sin(a) * br * 0.3); ctx.lineTo(Math.cos(a + 0.3) * br * 0.7, Math.sin(a + 0.3) * br * 0.7); ctx.lineTo(Math.cos(a - 0.2) * br * 0.74, Math.sin(a - 0.2) * br * 0.74); ctx.closePath(); ctx.fill(); }
      } else if (k === 'web') {                        // a spat glob of silk, strands streaming behind
        ctx.rotate(ang); ctx.strokeStyle = 'rgba(240,240,248,0.7)'; ctx.lineWidth = 1; ctx.beginPath(); for (let j = -2; j <= 2; j++) { ctx.moveTo(-br * 0.5, j * br * 0.3); ctx.quadraticCurveTo(-br * 2, j * br * 0.5 + Math.sin(t * 14 + j) * 3, -br * 3.2, j * br * 0.8); } ctx.stroke();
        ctx.fillStyle = '#d8d8e4'; ctx.strokeStyle = 'rgba(90,90,110,0.7)'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.ellipse(0, 0, br * 1.1, br * 0.9, 0, 0, TAU); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.ellipse(-br * 0.1, -br * 0.2, br * 0.7, br * 0.5, 0, 0, TAU); ctx.fill();
        ctx.strokeStyle = 'rgba(150,150,170,0.6)'; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.arc(0, 0, br * 0.55, 0.4, 2.6); ctx.arc(0, 0, br * 0.8, 3.4, 5.4); ctx.stroke();
      } else if (k === 'gas') {                        // a bloated bladder of marsh gas
        const wob = Math.sin(t * 9 + o.seed) * 0.1; ctx.fillStyle = 'rgba(150,190,60,0.22)'; ctx.beginPath(); ctx.arc(0, 0, br * 1.9, 0, TAU); ctx.fill();
        ctx.fillStyle = '#7a9a2c'; ctx.strokeStyle = 'rgba(40,56,10,0.8)'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.ellipse(0, 0, br * (1 + wob), br * (1 - wob), 0, 0, TAU); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#b4d048'; ctx.beginPath(); ctx.ellipse(-br * 0.15, -br * 0.2, br * 0.7, br * 0.6, 0, 0, TAU); ctx.fill(); ctx.fillStyle = '#e4f490'; ctx.beginPath(); ctx.ellipse(-br * 0.34, -br * 0.4, br * 0.26, br * 0.18, -0.5, 0, TAU); ctx.fill();
        ctx.fillStyle = '#5a7420'; for (let j = 0; j < 4; j++) { ctx.beginPath(); ctx.arc(Math.cos(j * 1.9 + 1) * br * 0.5, Math.sin(j * 1.9 + 1) * br * 0.5, br * 0.13, 0, TAU); ctx.fill(); }
      } else if (k === 'grave') {                      // a restless skull, corpse-light streaming off it
        ctx.fillStyle = 'rgba(140,240,190,0.22)'; ctx.beginPath(); ctx.arc(0, 0, br * 2.2, 0, TAU); ctx.fill();
        ctx.save(); ctx.rotate(ang); ctx.fillStyle = 'rgba(140,240,190,0.55)'; ctx.beginPath(); ctx.moveTo(0, -br * 0.9); ctx.quadraticCurveTo(-br * 2.4, -br * 0.4 + Math.sin(t * 20) * 3, -br * 3.4, Math.sin(t * 13) * 4); ctx.quadraticCurveTo(-br * 2.4, br * 0.4, 0, br * 0.9); ctx.fill(); ctx.restore();
        ctx.fillStyle = '#e4e8dc'; ctx.strokeStyle = 'rgba(30,40,36,0.8)'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(0, -br * 0.1, br * 0.9, 0, TAU); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.rect(-br * 0.5, br * 0.5, br, br * 0.5); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#12201a'; ctx.beginPath(); ctx.ellipse(-br * 0.36, -br * 0.1, br * 0.24, br * 0.3, 0, 0, TAU); ctx.ellipse(br * 0.36, -br * 0.1, br * 0.24, br * 0.3, 0, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.moveTo(0, br * 0.2); ctx.lineTo(-br * 0.12, br * 0.45); ctx.lineTo(br * 0.12, br * 0.45); ctx.fill();
        ctx.fillStyle = '#7dffc0'; ctx.beginPath(); ctx.arc(-br * 0.36, -br * 0.1, br * 0.1, 0, TAU); ctx.arc(br * 0.36, -br * 0.1, br * 0.1, 0, TAU); ctx.fill();
        ctx.strokeStyle = 'rgba(30,40,36,0.8)'; ctx.lineWidth = 0.8; ctx.beginPath(); for (let j = -1; j <= 1; j++) { ctx.moveTo(j * br * 0.25, br * 0.6); ctx.lineTo(j * br * 0.25, br); } ctx.stroke();
      } else {                                         // rift: a shard of the broken sky
        ctx.fillStyle = 'rgba(150,70,230,0.22)'; ctx.beginPath(); ctx.arc(0, 0, br * 2.4, 0, TAU); ctx.fill();
        ctx.rotate(ang); ctx.fillStyle = 'rgba(160,90,240,0.5)'; ctx.beginPath(); ctx.moveTo(0, -br * 0.7); ctx.lineTo(-br * 4.2, 0); ctx.lineTo(0, br * 0.7); ctx.fill();
        ctx.fillStyle = '#1a0a2c'; ctx.strokeStyle = '#c080ff'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(br * 1.5, 0); ctx.lineTo(br * 0.2, -br * 0.8); ctx.lineTo(-br * 1.1, -br * 0.4); ctx.lineTo(-br * 0.7, br * 0.5); ctx.lineTo(br * 0.3, br * 0.8); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#6a3ab0'; ctx.beginPath(); ctx.moveTo(br * 1.5, 0); ctx.lineTo(br * 0.2, -br * 0.8); ctx.lineTo(-br * 0.2, 0); ctx.closePath(); ctx.fill(); ctx.fillStyle = '#f0e0ff'; ctx.beginPath(); ctx.arc(br * 0.3, -br * 0.1, br * 0.18 * (1 + Math.sin(t * 20) * 0.3), 0, TAU); ctx.fill();
      }
      ctx.restore();
    }
  }

  // ---------------- a beam gathering before it fires ----------------
  function beams(ctx, sim, R) {
    const bs = sim.beams, t = R.time;
    for (let i = 0; i < bs.length; i++) {
      const b = bs[i]; if (b.fired) continue;
      const f = Math.min(1, b.t / b.delay), cs = b.kind === 'ice' ? '170,225,255' : b.kind === 'void' ? '180,110,255' : '255,90,90', w = b.width;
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

  G.Vfx = { spawn: spawn, part: part, projs: projs, zones: zones, beams: beams, boom: boom, aura: aura, AURA: AURA, hazards: hazards, status: status };
})(typeof window !== 'undefined' ? window : globalThis);
