// What a choice made at a stop does to the squad, drawn on the field: a pact's curse, a shrine's light, a life given,
// a meal, a drill, a quiet hour, gold raining down. The game asks for one with sim.emit({ t: 'stopfx', k, ... }); the
// renderer hands it here (spawn) and draws the particles it makes with part. (Pictures and coins that fly between the
// panels are drawn by the page itself, in ui_stop.js.)
(function (root) {
  'use strict';
  const G = root.G, TAU = Math.PI * 2, rnd = Math.random;
  let P = null, D = 0;                     // the renderer's particles, and how long this effect waits before it starts

  function add(o) { o.sf = 1; o.delay = (o.delay || 0) + D; o.max = o.life; P.push(o); return o; }
  function plain(o) { o.delay = (o.delay || 0) + D; o.max = o.life; P.push(o); return o; }       // one of the renderer's own kinds
  function squad(R) { return R.game.sim.units.filter(function (u) { return u.team === 0 && !u.dead && !u.down; }); }
  function healed(R, e) { const ids = e.ids; return squad(R).filter(function (u) { return !ids || ids.indexOf(u.id) >= 0; }); }       // those it was for
  function centre(us, R) {
    if (!us.length) { const a = R.game.sim.anchor; return { x: a.x, y: a.y }; }
    let x = 0, y = 0;
    for (const u of us) { x += u.x; y += u.y; }
    return { x: x / us.length, y: y / us.length };
  }
  const TINT = {                           // a blessing's light, by what it gives
    gold: ['255,214,120', '#ffd878'], rose: ['255,150,150', '#ff9a9a'], blue: ['150,200,255', '#a8d4ff'],
    amber: ['255,180,90', '#ffbe6a'], white: ['215,255,220', '#b8f5c0'], violet: ['200,160,255', '#c8a8ff'],
    sand: ['235,210,150', '#e8d09a'], crimson: ['255,90,110', '#ff6a7c'], ember: ['255,140,60', '#ff9a4a'],
    steel: ['190,215,240', '#c4dcf2'], green: ['150,230,120', '#9ae07a'],
  };

  const FX = {
    // a pact is sworn: the light goes violet, a mark is burned into every soldier, and dark smoke curls off them
    pact: function (R) {
      const us = squad(R), c = centre(us, R);
      add({ k: 'sf_veil', x: c.x, y: c.y, r: 760, c: '34,4,52', a: 0.62, life: 2.0, delay: 0.3 });
      us.forEach(function (u, i) {
        const d = 0.35 + i * 0.05;
        add({ k: 'sf_rune', g: 1, x: u.x, y: u.y + 3, r: u.r * 2.1, c: '#b46cff', life: 1.8, delay: d, spin: i % 2 ? 1.6 : -1.6 });
        add({ k: 'sf_brand', x: u.x, y: u.y - u.r - 40, ty: u.y - (u.h || 0) - 6, c: '#e6c8ff', life: 1.05, delay: d + 0.05 });
        for (let k = 0; k < 6; k++) add({ k: 'sf_wisp', x: u.x + (rnd() - 0.5) * u.r * 1.6, y: u.y + (rnd() - 0.5) * 6, vx: (rnd() - 0.5) * 18, vy: -24 - rnd() * 26, r: 4 + rnd() * 4, grow: 1.6,
          c: k % 3 ? '30,6,46' : '120,50,190', a: k % 3 ? 0.55 : 0.35, life: 1.1 + rnd() * 0.8, delay: d + 0.6 + rnd() * 0.35 });
        for (let k = 0; k < 3; k++) plain({ k: 'tendril', x: u.x + (rnd() - 0.5) * u.r, y: u.y + 4, ang: -Math.PI / 2 + (rnd() - 0.5) * 1.4, len: u.r * (1.6 + rnd()), curl: (rnd() - 0.5) * 2.4, c: '#7c3ad8', life: 0.9, delay: d + 0.62 + k * 0.08 });
      });
    },
    // a pact has paid: the violet mark shows on every soldier a last time and breaks, its links fly, and green light rises
    pactdone: function (R) {
      const us = squad(R), c = centre(us, R);
      add({ k: 'sf_glow', x: c.x, y: c.y - 10, r: 300, c: '110,230,130', a: 0.28, life: 1.5, delay: 0.35 });
      us.forEach(function (u, i) {
        const d = i * 0.05;
        add({ k: 'sf_rune', g: 1, x: u.x, y: u.y + 3, r: u.r * 2.1, c: '#b46cff', life: 0.55, delay: d, spin: i % 2 ? 2.4 : -2.4 });
        add({ k: 'sf_wave', g: 1, x: u.x, y: u.y, r0: u.r * 0.9, r1: u.r * 3.2, c: '#7dfa8a', w: 3, life: 0.85, delay: d + 0.42 });
        add({ k: 'sf_beam', x: u.x, y: u.y + 2, w: u.r * 2.2, h: 280, c: '125,250,140', life: 1.2, delay: d + 0.42 });
        for (let k = 0; k < 5; k++) { const a = rnd() * TAU, s = 60 + rnd() * 70; add({ k: 'sf_spark', x: u.x, y: u.y - u.r * 0.5, vx: Math.cos(a) * s, vy: -40 - rnd() * 80, c: '#d8c8ff', life: 0.5 + rnd() * 0.3, delay: d + 0.42 }); }
        for (let k = 0; k < 5; k++) add({ k: 'sf_mote', x: u.x + (rnd() - 0.5) * u.r * 2, y: u.y - rnd() * u.r, vx: (rnd() - 0.5) * 8, vy: -24 - rnd() * 30, r: 1.6 + rnd() * 1.4, c: '#9dfcaa', ph: rnd() * TAU, life: 1 + rnd() * 0.6, delay: d + 0.5 + rnd() * 0.3 });
        plain({ k: 'sparkle', x: u.x, y: u.y - u.r - 8, vx: 0, vy: -18, s: 7, c: '#e4ffd8', life: 0.9, delay: d + 0.6 });
      });
    },
    // a life given at a shrine: red light falls on where they stood, and a red wave carries the gift to the rest
    sacrifice: function (R, e) {
      add({ k: 'sf_beam', x: e.x, y: e.y, w: 36, h: 470, c: '255,64,52', life: 1.5 });
      add({ k: 'sf_glow', x: e.x, y: e.y - 10, r: 95, c: '255,40,30', a: 0.55, life: 1.2 });
      for (let k = 0; k < 16; k++) { const a = rnd() * TAU, s = 30 + rnd() * 70; add({ k: 'sf_wisp', x: e.x, y: e.y - 8, vx: Math.cos(a) * s, vy: Math.sin(a) * s * 0.5 - 30, r: 5 + rnd() * 5, grow: 1.4, c: '140,8,16', a: 0.5, life: 1 + rnd() * 0.8, delay: 0.15 + rnd() * 0.2 }); }
      for (let k = 0; k < 12; k++) { const a = -Math.PI / 2 + (rnd() - 0.5) * 2.2, s = 120 + rnd() * 160; add({ k: 'sf_drop', x: e.x, y: e.y - 12, vx: Math.cos(a) * s, vy: Math.sin(a) * s, gy: e.y + 4 + rnd() * 14, r: 1.6 + rnd() * 1.6, c: '#b0121c', life: 1.7, delay: 0.12 }); }
      add({ k: 'sf_wave', g: 1, x: e.x, y: e.y, r0: 12, r1: 430, c: '#ff5040', w: 4, life: 1.3, delay: 0.55 });
      for (const u of squad(R)) {
        const d = 0.6 + Math.min(1, Math.hypot(u.x - e.x, u.y - e.y) / 430) * 0.5;
        add({ k: 'sf_glow', x: u.x, y: u.y - 6, r: u.r * 2.6, c: '255,110,70', a: 0.5, life: 0.75, delay: d });
        plain({ k: 'sparkle', x: u.x, y: u.y - u.r - 4, vx: 0, vy: -26, s: 6, c: '#ffb070', life: 0.85, delay: d + 0.05 });
      }
    },
    // the War Shrine's marks: a violet circle under each of the two who bear them, two brands sink into each, and dark
    // smoke curls off them (their names have already risen over them in red)
    afflict: function (R, e) {
      const ids = e.ids || [];
      squad(R).filter(function (u) { return ids.indexOf(u.id) >= 0; }).forEach(function (u, i) {
        const d = i * 0.18;
        add({ k: 'sf_glow', x: u.x, y: u.y - 8, r: u.r * 3.4, c: '120,30,170', a: 0.45, life: 1.4, delay: d });
        add({ k: 'sf_rune', g: 1, x: u.x, y: u.y + 3, r: u.r * 2.2, c: '#a45cf0', life: 1.6, delay: d, spin: i % 2 ? 2 : -2 });
        for (let k = 0; k < 2; k++) add({ k: 'sf_brand', x: u.x + (k ? 5 : -5), y: u.y - u.r - 40, ty: u.y - (u.h || 0) - 6, c: '#e0b8ff', life: 1.0, delay: d + 0.15 + k * 0.3 });
        for (let k = 0; k < 7; k++) add({ k: 'sf_wisp', x: u.x + (rnd() - 0.5) * u.r * 1.6, y: u.y + (rnd() - 0.5) * 6, vx: (rnd() - 0.5) * 16, vy: -22 - rnd() * 24, r: 4 + rnd() * 4, grow: 1.6,
          c: k % 3 ? '36,8,52' : '130,50,200', a: k % 3 ? 0.55 : 0.35, life: 1.1 + rnd() * 0.8, delay: d + 0.7 + rnd() * 0.3 });
        for (let k = 0; k < 3; k++) plain({ k: 'tendril', x: u.x + (rnd() - 0.5) * u.r, y: u.y + 4, ang: -Math.PI / 2 + (rnd() - 0.5) * 1.4, len: u.r * (1.6 + rnd()), curl: (rnd() - 0.5) * 2.4, c: '#8a44e0', life: 0.9, delay: d + 0.72 + k * 0.08 });
      });
    },
    // blood offered: every soldier bleeds a little into the earth, and the shrine answers in gold
    blood: function (R) {
      squad(R).forEach(function (u, i) {
        const d = i * 0.06;
        for (let k = 0; k < 5; k++) { const a = -Math.PI / 2 + (rnd() - 0.5) * 2.4, s = 70 + rnd() * 90; add({ k: 'sf_drop', x: u.x, y: u.y - u.r * 0.6, vx: Math.cos(a) * s, vy: Math.sin(a) * s, gy: u.y + 3 + rnd() * 8, r: 1.4 + rnd() * 1.2, c: '#a8101a', life: 1.5, delay: d }); }
        for (let k = 0; k < 3; k++) add({ k: 'sf_wisp', x: u.x + (rnd() - 0.5) * u.r, y: u.y - 4, vx: (rnd() - 0.5) * 14, vy: -20 - rnd() * 16, r: 4 + rnd() * 3, grow: 1.3, c: '150,14,24', a: 0.4, life: 0.9 + rnd() * 0.5, delay: d + 0.1 });
        add({ k: 'sf_wave', g: 1, x: u.x, y: u.y, r0: u.r, r1: u.r * 2.6, c: '#d02030', w: 2.5, life: 0.75, delay: d + 0.05 });
        plain({ k: 'sparkle', x: u.x, y: u.y - u.r - 6, vx: 0, vy: -24, s: 6.5, c: '#ffcf70', life: 0.9, delay: d + 0.6 });
      });
    },
    // a blessing: a shaft of light from above on every soldier, motes rising in it
    bless: function (R, e) {
      const t = TINT[e.tint] || TINT.gold, rgb = t[0], c = t[1];
      squad(R).forEach(function (u, i) {
        const d = i * 0.07;
        add({ k: 'sf_beam', x: u.x, y: u.y + 2, w: u.r * 2.6, h: 330, c: rgb, life: 1.35, delay: d });
        add({ k: 'sf_wave', g: 1, x: u.x, y: u.y, r0: u.r * 0.6, r1: u.r * 2.6, c: c, w: 2, life: 0.9, delay: d + 0.2 });
        for (let k = 0; k < 5; k++) add({ k: 'sf_mote', x: u.x + (rnd() - 0.5) * u.r * 2, y: u.y - rnd() * u.r, vx: (rnd() - 0.5) * 8, vy: -20 - rnd() * 30, r: 1.6 + rnd() * 1.4, c: c, ph: rnd() * TAU, life: 1 + rnd() * 0.7, delay: d + 0.2 + rnd() * 0.4 });
        plain({ k: 'sparkle', x: u.x, y: u.y - u.r - 8, vx: 0, vy: -18, s: 7, c: '#fff6d8', life: 0.9, delay: d + 0.35, plus: e.tint === 'white' });
      });
    },
    // the campsite. Eat: the fire flares, embers rise, and hearts float up off full bellies
    eat: function (R) {
      const us = squad(R), c = centre(us, R);
      add({ k: 'sf_glow', x: c.x, y: c.y, r: 260, c: '255,150,60', a: 0.34, life: 2.3, flick: 1 });
      for (let k = 0; k < 26; k++) add({ k: 'sf_mote', x: c.x + (rnd() - 0.5) * 170, y: c.y + (rnd() - 0.5) * 80, vx: (rnd() - 0.5) * 14, vy: -30 - rnd() * 40, r: 1.1 + rnd() * 1.3, c: rnd() < 0.5 ? '#ffb040' : '#ff7a30', ph: rnd() * TAU, life: 1 + rnd(), delay: rnd() * 0.9 });
      us.forEach(function (u, i) {
        for (let k = 0; k < 2; k++) add({ k: 'sf_heart', x: u.x + (k ? 6 : -6), y: u.y - u.r - 4, vy: -26 - rnd() * 10, s: 7 + rnd() * 2, c: '#ff6a78', ph: rnd() * TAU, life: 1.35, delay: 0.15 + i * 0.06 + k * 0.25 });
      });
    },
    // Drill: three passes of steel on steel over every head, in time with the clangs
    drill: function (R) {
      squad(R).forEach(function (u, i) {
        for (let k = 0; k < 3; k++) {
          const d = k * 0.28 + 0.02 + (i % 3) * 0.015, x = u.x + (k - 1) * 4, y = u.y - (u.h || 0) - u.r - 6;
          add({ k: 'sf_clash', x: x, y: y, s: Math.max(9, u.r * 1.2), life: 0.34, delay: d });
          for (let j = 0; j < 4; j++) { const a = -Math.PI / 2 + (rnd() - 0.5) * 2.6, s = 90 + rnd() * 110; add({ k: 'sf_spark', x: x, y: y - Math.max(9, u.r * 1.2) * 0.2, vx: Math.cos(a) * s, vy: Math.sin(a) * s, c: j % 2 ? '#ffd060' : '#ffffff', life: 0.35 + rnd() * 0.2, delay: d + 0.14 }); }
        }
      });
    },
    // Meditate: the night goes still and blue; slow rings spread under each soldier, and pale motes drift up
    meditate: function (R) {
      const us = squad(R), c = centre(us, R);
      add({ k: 'sf_veil', x: c.x, y: c.y, r: 760, c: '8,26,64', a: 0.38, life: 2.8 });
      us.forEach(function (u, i) {
        for (let k = 0; k < 3; k++) add({ k: 'sf_wave', g: 1, x: u.x, y: u.y, r0: u.r * 0.5, r1: u.r * 3.2, c: '#8fc8ff', w: 1.6, life: 1.6, delay: k * 0.7 + i * 0.04 });
        for (let k = 0; k < 4; k++) add({ k: 'sf_mote', x: u.x + (rnd() - 0.5) * u.r * 2.2, y: u.y - rnd() * u.r, vx: 0, vy: -12 - rnd() * 12, r: 1.4 + rnd(), c: '#bfe0ff', ph: rnd() * TAU, life: 1.8 + rnd(), delay: 0.3 + rnd() * 1.2 });
      });
    },
    // the Holy Shrine (its three offers, poi.js holyAction), on each soldier it mends. Mend: rose light, and a cross of
    // light rising over each as their wounds close
    holy_mend: function (R, e) {
      healed(R, e).forEach(function (u, i) {
        const d = i * 0.07, top = u.y - (u.h || 0) - u.r;
        add({ k: 'sf_glow', x: u.x, y: u.y - 8, r: u.r * 3, c: '255,160,140', a: 0.5, life: 1.3, delay: d });
        add({ k: 'sf_wave', g: 1, x: u.x, y: u.y, r0: u.r * 0.6, r1: u.r * 2.6, c: '#ffb0a0', w: 2, life: 0.9, delay: d + 0.1 });
        add({ k: 'sf_cross', x: u.x, y: top - 26, vy: -16, s: 7, c: '#ffe2d6', glow: '#ff7a6a', life: 1.4, delay: d + 0.15 });
        for (let k = 0; k < 4; k++) add({ k: 'sf_mote', x: u.x + (rnd() - 0.5) * u.r * 2, y: u.y - rnd() * u.r, vx: (rnd() - 0.5) * 8, vy: -18 - rnd() * 24, r: 1.5 + rnd() * 1.2, c: '#ffc2b2', ph: rnd() * TAU, life: 1 + rnd() * 0.6, delay: d + 0.2 + rnd() * 0.4 });
      });
    },
    // Cleanse: the dark is drawn up out of the afflicted as a violet smoke, and clear light washes down after it
    holy_cleanse: function (R, e) {
      healed(R, e).forEach(function (u, i) { dark(u, i * 0.1); clear(u, i * 0.1 + 0.35, '190,230,255', '#bfe6ff', '#e4f6ff'); });
    },
    // Restore, the full rite: the lamp's gold light fills the field, a halo comes down over every soldier it mends, the
    // dark lifts out of the afflicted (e.dark), gold light washes down, and a cross of light rises from each
    holy_restore: function (R, e) {
      const us = healed(R, e), c = centre(us, R), dk = e.dark || [];
      add({ k: 'sf_glow', x: c.x, y: c.y - 10, r: 330, c: '255,214,130', a: 0.3, life: 2.3, delay: 0.05 });
      us.forEach(function (u, i) {
        const d = 0.1 + i * 0.07, top = u.y - (u.h || 0) - u.r;       // (over the health bar, which is drawn 7 to 12 px over the head)
        add({ k: 'sf_halo', x: u.x, y: top - 46, ty: top - 21, r: Math.max(7, u.r * 0.75), c: '#ffe6a0', life: 1.7, delay: d });
        if (dk.indexOf(u.id) >= 0) dark(u, d + 0.1);
        clear(u, d + 0.4, '255,226,150', '#ffd98a', '#fff0c0');
        add({ k: 'sf_cross', x: u.x, y: top - 28, vy: -14, s: 7.5, c: '#fff4d8', glow: '#ffb03a', life: 1.4, delay: d + 0.75 });
      });
    },
    // gold comes home: a shower of coins over the squad, bouncing where they land
    payout: function (R, e) {
      const us = squad(R), c = centre(us, R), n = Math.max(10, Math.min(32, Math.round((e.amt || 60) / 12)));
      for (let k = 0; k < n; k++) add({ k: 'sf_coin', x: c.x + (rnd() - 0.5) * 230, y: c.y - 230 - rnd() * 130, vx: (rnd() - 0.5) * 30, vy: 40 + rnd() * 60, gy: c.y + (rnd() - 0.5) * 90, rot: rnd() * TAU, spin: 6 + rnd() * 8, life: 2.1 + rnd() * 0.6, delay: rnd() * 0.7 });
      add({ k: 'sf_glow', x: c.x, y: c.y, r: 210, c: '255,210,90', a: 0.28, life: 1.5, delay: 0.35 });
    },
  };

  // an affliction leaving a soldier: violet smoke drawn up and out of them
  function dark(u, d) {
    for (let k = 0; k < 7; k++) add({ k: 'sf_wisp', x: u.x + (rnd() - 0.5) * u.r * 1.4, y: u.y - rnd() * u.r, vx: (rnd() - 0.5) * 12, vy: -42 - rnd() * 30, r: 3.5 + rnd() * 3, grow: 1.8,
      c: k % 3 ? '58,18,88' : '140,70,210', a: 0.5, life: 0.9 + rnd() * 0.5, delay: d + rnd() * 0.2 });
    for (let k = 0; k < 2; k++) plain({ k: 'tendril', x: u.x + (rnd() - 0.5) * u.r, y: u.y + 2, ang: -Math.PI / 2 + (rnd() - 0.5) * 1.2, len: u.r * (1.4 + rnd()), curl: (rnd() - 0.5) * 2.4, c: '#8a44e0', life: 0.7, delay: d + k * 0.1 });
  }
  // clear light washing down on a soldier: a shaft from above, a ring over the ground, and motes rising in it
  function clear(u, d, rgb, ring, mote) {
    add({ k: 'sf_beam', x: u.x, y: u.y + 2, w: u.r * 2.5, h: 330, c: rgb, life: 1.35, delay: d });
    add({ k: 'sf_wave', g: 1, x: u.x, y: u.y, r0: u.r * 0.6, r1: u.r * 2.9, c: ring, w: 2.2, life: 1, delay: d + 0.1 });
    for (let k = 0; k < 5; k++) add({ k: 'sf_mote', x: u.x + (rnd() - 0.5) * u.r * 2, y: u.y - rnd() * u.r, vx: (rnd() - 0.5) * 8, vy: -20 - rnd() * 30, r: 1.6 + rnd() * 1.3, c: mote, ph: rnd() * TAU, life: 1 + rnd() * 0.7, delay: d + 0.15 + rnd() * 0.4 });
    plain({ k: 'sparkle', x: u.x, y: u.y - u.r - 8, vx: 0, vy: -18, s: 7, c: mote, life: 0.9, delay: d + 0.25 });
  }

  function spawn(R, e) {
    const f = FX[e.k];
    if (!f) return;
    P = R.parts; D = e.delay || 0;
    f(R, e);
    D = 0;
  }

  function part(ctx, p, f, dt) {
    if (p.delay > 0) { p.delay -= dt; p.life += dt; return; }
    const q = 1 - f;                       // 0 when it starts, 1 when it is gone
    switch (p.k) {
      case 'sf_veil': {                    // the light of the whole field changes: a coloured shadow from the edges in
        const env = Math.min(1, q / 0.2, f / 0.5), g = ctx.createRadialGradient(p.x, p.y, p.r * 0.22, p.x, p.y, p.r);
        g.addColorStop(0, 'rgba(' + p.c + ',0)'); g.addColorStop(1, 'rgba(' + p.c + ',' + (p.a * env).toFixed(3) + ')');
        ctx.fillStyle = g; ctx.fillRect(p.x - p.r * 1.6, p.y - p.r * 1.6, p.r * 3.2, p.r * 3.2); break;
      }
      case 'sf_beam': {                    // a shaft of light from the sky, brightest where it meets the ground
        const env = Math.min(1, q * 6) * Math.min(1, f * 1.6), w = p.w * (0.55 + 0.45 * f), top = p.y - p.h;
        const g = ctx.createLinearGradient(0, top, 0, p.y);
        g.addColorStop(0, 'rgba(' + p.c + ',0)'); g.addColorStop(0.7, 'rgba(' + p.c + ',' + (0.3 * env).toFixed(3) + ')'); g.addColorStop(1, 'rgba(' + p.c + ',' + (0.5 * env).toFixed(3) + ')');
        ctx.fillStyle = g; ctx.fillRect(p.x - w / 2, top, w, p.h); ctx.fillRect(p.x - w * 0.22, top, w * 0.44, p.h);
        const g2 = ctx.createLinearGradient(0, top + p.h * 0.3, 0, p.y);
        g2.addColorStop(0, 'rgba(255,255,255,0)'); g2.addColorStop(1, 'rgba(255,255,255,' + (0.45 * env).toFixed(3) + ')');
        ctx.fillStyle = g2; ctx.fillRect(p.x - w * 0.07, top + p.h * 0.3, w * 0.14, p.h * 0.7);
        ctx.fillStyle = 'rgba(' + p.c + ',' + (0.3 * env).toFixed(3) + ')'; ctx.beginPath(); ctx.ellipse(p.x, p.y, w * 0.9, w * 0.32, 0, 0, TAU); ctx.fill(); break;
      }
      case 'sf_wisp': {                    // a puff of smoke or mist that drifts, swells and thins away
        p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 0.97; p.vy *= 0.985;
        const r = p.r * (1 + (p.grow || 1) * q), a = p.a * f * Math.min(1, q * 6);
        ctx.fillStyle = 'rgba(' + p.c + ',' + a.toFixed(3) + ')'; ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, TAU); ctx.fill(); break;
      }
      case 'sf_drop': {                    // a drop of blood: it flies, falls, and lies where it lands
        if (!p.down) {
          p.vy += 520 * dt; p.x += p.vx * dt; p.y += p.vy * dt;
          if (p.vy > 0 && p.y >= p.gy) { p.down = 1; p.y = p.gy; }
          const sp = Math.hypot(p.vx, p.vy) || 1, tl = Math.min(7, sp * 0.03);
          ctx.strokeStyle = p.c; ctx.lineWidth = p.r * 1.6; ctx.lineCap = 'round';
          ctx.beginPath(); ctx.moveTo(p.x - p.vx / sp * tl, p.y - p.vy / sp * tl); ctx.lineTo(p.x, p.y); ctx.stroke(); ctx.lineCap = 'butt';
        } else { ctx.globalAlpha = Math.min(1, f * 3) * 0.8; ctx.fillStyle = p.c; ctx.beginPath(); ctx.ellipse(p.x, p.y, p.r * 2, p.r * 0.9, 0, 0, TAU); ctx.fill(); ctx.globalAlpha = 1; }
        break;
      }
      case 'sf_wave': {                    // a ring that runs out over the ground
        const r = p.r0 + (p.r1 - p.r0) * (1 - f * f * f);
        ctx.globalAlpha = Math.min(1, f * 1.4); ctx.strokeStyle = p.c; ctx.lineWidth = Math.max(0.6, p.w * (0.4 + 0.6 * f));
        ctx.beginPath(); ctx.ellipse(p.x, p.y, Math.max(1, r), Math.max(0.5, r * 0.42), 0, 0, TAU); ctx.stroke(); ctx.globalAlpha = 1; break;
      }
      case 'sf_rune': {                    // a turning circle of signs on the ground
        const env = Math.min(1, q * 4, f * 3), r = p.r * (0.85 + 0.15 * Math.min(1, q * 3)), ry = r * 0.42, rot = q * (p.spin || 1.5);
        ctx.globalAlpha = env * 0.85; ctx.strokeStyle = p.c; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.ellipse(p.x, p.y, r, ry, 0, 0, TAU); ctx.stroke();
        ctx.beginPath(); ctx.ellipse(p.x, p.y, r * 0.78, ry * 0.78, 0, 0, TAU); ctx.stroke();
        ctx.beginPath();
        for (let i = 0; i <= 5; i++) { const a = rot + i * TAU * 2 / 5, x = p.x + Math.cos(a) * r * 0.78, y = p.y + Math.sin(a) * ry * 0.78; if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); }
        for (let i = 0; i < 12; i++) { const a = -rot * 0.6 + i * TAU / 12, cs = Math.cos(a), sn = Math.sin(a); ctx.moveTo(p.x + cs * r * 0.82, p.y + sn * ry * 0.82); ctx.lineTo(p.x + cs * r * 0.96, p.y + sn * ry * 0.96); }
        ctx.stroke();
        ctx.globalAlpha = env * 0.16; ctx.fillStyle = p.c; ctx.beginPath(); ctx.ellipse(p.x, p.y, r, ry, 0, 0, TAU); ctx.fill(); ctx.globalAlpha = 1; break;
      }
      case 'sf_brand': {                   // the pact's mark: it sinks from above into the soldier and flares as it goes in
        const t = Math.min(1, q / 0.55), y = p.y + (p.ty - p.y) * t * t, hit = q > 0.55 ? (q - 0.55) / 0.45 : 0;
        const a = hit ? 1 - hit : Math.min(1, q * 6), s = 7 * (hit ? 1 - hit * 0.6 : 1);
        ctx.save(); ctx.globalAlpha = a; ctx.strokeStyle = p.c; ctx.lineWidth = 2; ctx.shadowColor = p.c; ctx.shadowBlur = 10;
        ctx.beginPath(); ctx.arc(p.x, y, s, 0, TAU);
        ctx.moveTo(p.x, y - s * 1.7); ctx.lineTo(p.x, y + s * 1.7);
        ctx.moveTo(p.x - s * 0.9, y - s * 0.5); ctx.lineTo(p.x + s * 0.9, y - s * 0.5);
        ctx.moveTo(p.x - s * 0.6, y + s * 0.6); ctx.lineTo(p.x + s * 0.6, y + s * 0.6);
        ctx.stroke(); ctx.restore();
        if (hit) { ctx.globalAlpha = (1 - hit) * 0.9; ctx.strokeStyle = p.c; ctx.lineWidth = 2 * (1 - hit) + 0.5; ctx.beginPath(); ctx.arc(p.x, p.ty, 4 + hit * 22, 0, TAU); ctx.stroke(); ctx.globalAlpha = 1; }
        break;
      }
      case 'sf_mote': {                    // a small glowing speck that drifts upward
        p.x += (p.vx + Math.sin(q * 9 + (p.ph || 0)) * 6) * dt; p.y += p.vy * dt;
        const a = Math.min(1, q * 5) * f;
        ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = p.c;
        ctx.globalAlpha = a * 0.35; ctx.beginPath(); ctx.arc(p.x, p.y, p.r * 3, 0, TAU); ctx.fill();
        ctx.globalAlpha = a; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, TAU); ctx.fill();
        ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; break;
      }
      case 'sf_heart': {                   // a heart that pops up and floats away, swaying
        p.y += p.vy * dt;
        const x = p.x + Math.sin(q * 7 + (p.ph || 0)) * 3, pop = q < 0.15 ? q / 0.15 * 1.25 : q < 0.25 ? 1.25 - (q - 0.15) / 0.1 * 0.25 : 1, s = p.s * pop, y = p.y;
        ctx.globalAlpha = Math.min(1, f * 2.5); ctx.fillStyle = p.c; ctx.strokeStyle = 'rgba(70,0,12,0.6)'; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(x, y + s * 0.9);
        ctx.bezierCurveTo(x - s * 1.3, y, x - s * 0.9, y - s, x, y - s * 0.35);
        ctx.bezierCurveTo(x + s * 0.9, y - s, x + s * 1.3, y, x, y + s * 0.9);
        ctx.fill(); ctx.stroke(); ctx.globalAlpha = 1; break;
      }
      case 'sf_glow': {                    // soft light that swells and fades (and flickers, by a fire)
        const env = Math.sin(Math.min(1, q) * Math.PI) * (p.flick ? 0.8 + 0.2 * Math.sin(q * 47 + Math.sin(q * 13) * 3) : 1);
        const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r);
        g.addColorStop(0, 'rgba(' + p.c + ',' + Math.max(0, p.a * env).toFixed(3) + ')'); g.addColorStop(1, 'rgba(' + p.c + ',0)');
        ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = g; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, TAU); ctx.fill(); ctx.globalCompositeOperation = 'source-over'; break;
      }
      case 'sf_clash': {                   // two blades swing in from either side and meet over a soldier's head
        const t = Math.min(1, q / 0.45), s = p.s, ease = 1 - (1 - t) * (1 - t);
        ctx.globalAlpha = Math.min(1, f * 3); ctx.strokeStyle = '#e8eef6'; ctx.lineWidth = 2.2; ctx.lineCap = 'round'; ctx.beginPath();
        for (let side = -1; side <= 1; side += 2) {
          const ang = -Math.PI / 2 - side * (0.7 - 0.9 * (1 - ease)), cx = p.x + side * s * 0.6, cy = p.y + s * 0.5;
          ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(ang) * s * 1.15, cy + Math.sin(ang) * s * 1.15);
        }
        ctx.stroke(); ctx.lineCap = 'butt';
        if (t >= 1) {
          const k = (q - 0.45) / 0.55, r = 3 + k * 9, x = p.x, y = p.y - s * 0.21;
          ctx.globalAlpha = 1 - k; ctx.fillStyle = '#fffbe0'; ctx.beginPath();
          for (let i = 0; i < 8; i++) { const a = i * TAU / 8, rr = i % 2 ? r * 0.35 : r; if (i) ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); else ctx.moveTo(x + rr, y); }
          ctx.closePath(); ctx.fill();
        }
        ctx.globalAlpha = 1; break;
      }
      case 'sf_cross': {                   // a cross of light: it swells in over a soldier, rises slowly and fades
        p.y += (p.vy || 0) * dt;
        const env = Math.min(1, q / 0.18, f / 0.45), s = p.s * (0.6 + 0.4 * Math.min(1, q / 0.25)), w = s * 0.38;
        ctx.save(); ctx.globalAlpha = env; ctx.globalCompositeOperation = 'lighter'; ctx.shadowColor = p.glow || p.c; ctx.shadowBlur = 12; ctx.fillStyle = p.c;
        ctx.fillRect(p.x - w / 2, p.y - s, w, s * 2); ctx.fillRect(p.x - s * 0.7, p.y - s * 0.38 - w / 2, s * 1.4, w);
        ctx.restore(); break;
      }
      case 'sf_halo': {                    // a ring of light that comes down over a soldier's head, shines and fades
        const t = Math.min(1, q / 0.35), y = p.y + (p.ty - p.y) * (1 - (1 - t) * (1 - t)), env = Math.min(1, q * 5, f / 0.4);
        ctx.save(); ctx.globalAlpha = env; ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = p.c; ctx.lineWidth = 2.4; ctx.shadowColor = p.c; ctx.shadowBlur = 10;
        ctx.beginPath(); ctx.ellipse(p.x, y, p.r, p.r * 0.32, 0, 0, TAU); ctx.stroke();
        ctx.restore(); break;
      }
      case 'sf_spark': {                   // a bright chip of metal that flies and falls
        p.vy += 300 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 0.96;
        ctx.globalAlpha = f; ctx.strokeStyle = p.c; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - p.vx * 0.03, p.y - p.vy * 0.03); ctx.stroke(); ctx.globalAlpha = 1; break;
      }
      case 'sf_coin': {                    // a gold coin, spinning as it falls; it bounces once and lies flat
        if (!p.rest) {
          p.vy += 640 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.spin * dt;
          if (p.vy > 0 && p.y >= p.gy) { p.y = p.gy; if (p.vy > 90) { p.vy *= -0.32; p.vx *= 0.5; p.spin *= 0.5; } else p.rest = 1; }
        }
        const w = p.rest ? 4.6 : Math.max(0.8, Math.abs(Math.cos(p.rot)) * 4.6), h = p.rest ? 2.2 : 4.6;
        ctx.globalAlpha = Math.min(1, f * 3);
        ctx.fillStyle = '#7a5410'; ctx.beginPath(); ctx.ellipse(p.x + 0.6, p.y + 0.6, w, h, 0, 0, TAU); ctx.fill();
        ctx.fillStyle = '#f3c74a'; ctx.beginPath(); ctx.ellipse(p.x, p.y, w, h, 0, 0, TAU); ctx.fill();
        if (w > 2) { ctx.fillStyle = '#fff2b0'; ctx.beginPath(); ctx.ellipse(p.x - w * 0.25, p.y - h * 0.3, w * 0.35, h * 0.3, 0, 0, TAU); ctx.fill(); }
        ctx.globalAlpha = 1; break;
      }
    }
  }

  G.StopFx = { spawn: spawn, part: part };
})(typeof window !== 'undefined' ? window : globalThis);
