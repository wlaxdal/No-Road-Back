// NO ROAD BACK - the summons' calling tokens: the coal, feather, gem or horn bought in the shop and spent in a fight to call its creature,
// drawn in code on a 64 x 64 tile with the item art's own brushes (G.ItemArt.lib) and baked once per size
(function (root) {
  'use strict';
  const G = root.G;
  const TAU = Math.PI * 2, PI = Math.PI, INK = '#14121a';
  let X = null, path, poly, circ, oval, rr, line, glow, star, flame;     // the live context and the brushes, set while a token is baked

  function brushes() {
    const L = G.ItemArt.lib;
    path = L.path; poly = L.poly; circ = L.circ; oval = L.oval; rr = L.rr; line = L.line; glow = L.glow; star = L.star; flame = L.flame;
    X = L.ctx();
  }

  // ---- helpers
  function rgba(h, a) { h = h.replace('#', ''); return 'rgba(' + parseInt(h.substr(0, 2), 16) + ',' + parseInt(h.substr(2, 2), 16) + ',' + parseInt(h.substr(4, 2), 16) + ',' + a + ')'; }
  function stops(g, cols) { cols.forEach(function (s, i) { if (Array.isArray(s)) g.addColorStop(s[0], s[1]); else g.addColorStop(i / (cols.length - 1), s); }); return g; }
  function lin(x0, y0, x1, y1, cols) { return stops(X.createLinearGradient(x0, y0, x1, y1), cols); }
  function rad(x, y, r, cols, fx, fy) { return stops(X.createRadialGradient(fx == null ? x : fx, fy == null ? y : fy, 0, x, y, r), cols); }
  function at(x, y, a, fn, s) { X.save(); X.translate(x, y); if (a) X.rotate(a); if (s) X.scale(s, s); fn(); X.restore(); }
  function clip(shape, fn) { X.save(); X.beginPath(); shape(); X.clip(); fn(); X.restore(); }
  function flat(pts) { const o = []; pts.forEach(function (p) { o.push(p[0], p[1]); }); return o; }
  function trace(pts, col, w) { if (pts.length > 1) line(flat(pts), col, w); }
  function bez(a, b, c, d) { return function (t) { const u = 1 - t; return [u * u * u * a[0] + 3 * u * u * t * b[0] + 3 * u * t * t * c[0] + t * t * t * d[0], u * u * u * a[1] + 3 * u * u * t * b[1] + 3 * u * t * t * c[1] + t * t * t * d[1]]; }; }
  // a stroke of changing width W(t) along the curve P(t), t 0..1: its outline, its two edges (A, Z) and its centre line (C)
  function ribbon(P, W, n) {
    const A = [], Z = [], C = [];
    for (let i = 0; i <= n; i++) {
      const t = i / n, p = P(t), q = P(Math.min(1, t + 0.004)), r = P(Math.max(0, t - 0.004));
      let dx = q[0] - r[0], dy = q[1] - r[1]; const d = Math.hypot(dx, dy) || 1; dx /= d; dy /= d;
      const w = W(t) / 2;
      A.push([p[0] + dy * w, p[1] - dx * w]); Z.push([p[0] - dy * w, p[1] + dx * w]); C.push(p);
    }
    return { A: A, Z: Z, C: C, shape: function () { X.moveTo(A[0][0], A[0][1]); for (let i = 1; i < A.length; i++) X.lineTo(A[i][0], A[i][1]); for (let i = Z.length - 1; i >= 0; i--) X.lineTo(Z[i][0], Z[i][1]); X.closePath(); } };
  }
  function rpoly(pts, r) {          // a closed polygon with rounded corners, inside a path
    const n = pts.length, mid = function (i) { const a = pts[i % n], b = pts[(i + 1) % n]; return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; };
    const s = mid(n - 1); X.moveTo(s[0], s[1]);
    for (let i = 0; i < n; i++) { const q = mid(i); X.arcTo(pts[i][0], pts[i][1], q[0], q[1], r); }
    X.closePath();
  }
  function tongue(x, y, s, lean, a, b) {          // a flame with no outline, its tip leaning by `lean`
    const tx = x + lean * 9 * s, ty = y - 16 * s;
    path(function () { X.moveTo(tx, ty); X.bezierCurveTo(x + (4 + lean * 4) * s, y - 9 * s, x + 8 * s, y - 3 * s, x + 6 * s, y + s); X.quadraticCurveTo(x, y + 6 * s, x - 6 * s, y + s); X.bezierCurveTo(x - 8 * s, y - 3 * s, x - (4 - lean * 4) * s, y - 9 * s, tx, ty); X.closePath(); }, a, null);
    if (b) { const ux = x + lean * 5 * s, uy = y - 9 * s; path(function () { X.moveTo(ux, uy); X.bezierCurveTo(x + 4 * s, y - 4 * s, x + 4 * s, y + s, x, y + 3 * s); X.bezierCurveTo(x - 4 * s, y + s, x - 4 * s, y - 4 * s, ux, uy); X.closePath(); }, b, null); }
  }
  function bolt(x, y, s, a, col) { at(x, y, a, function () { poly([4, -19, -10, 1, -2, 1, -6, 19, 11, -4, 2, -4, 8, -19].map(function (v) { return v * s; }), col || '#ffe060', INK, 1.2); }); }
  function crescent(x, y, r, a, col) {            // a crescent opening to its right
    at(x, y, a, function () { const k = 1.2; path(function () { X.arc(0, 0, r, -k, k, true); X.quadraticCurveTo(-r * 0.15, 0, Math.cos(k) * r, -Math.sin(k) * r); X.closePath(); }, col, INK, 1.4); });
  }

  // ---- the rarity glow behind every token: a grey haze for the Common, a red-gold radiance with sparkles for the Ancient
  function aura(t) {
    const col = (G.TIERS && G.TIERS[t] && G.TIERS[t].color) || '#b9bcc2', k = [0.4, 0.3, 0.42, 0.5, 0.56, 0.62, 0.68][t] || 0.4;
    X.fillStyle = rad(32, 33, 31.5, [[0, rgba(col, k)], [0.45, rgba(col, k * 0.75)], [0.8, rgba(col, k * 0.25)], [1, rgba(col, 0)]]);
    X.fillRect(0, 0, 64, 64);
    if (t >= 4) {
      const n = t >= 5 ? 12 : 8, ray = t >= 6 ? '#ffc870' : t >= 5 ? '#ffe0a0' : col;
      X.save(); X.translate(32, 33); X.rotate(0.26); X.beginPath();
      for (let i = 0; i < n; i++) { const a = i * TAU / n, w = i % 2 ? 0.05 : 0.085; X.moveTo(0, 0); X.lineTo(Math.cos(a - w) * 32, Math.sin(a - w) * 32); X.lineTo(Math.cos(a + w) * 32, Math.sin(a + w) * 32); X.closePath(); }
      X.fillStyle = rad(0, 0, 32, [[0, rgba(ray, 0)], [0.4, rgba(ray, [0, 0, 0, 0, 0.32, 0.42, 0.5][t])], [1, rgba(ray, 0)]]);
      X.fill(); X.restore();
    }
    if (t >= 6) glow(32, 33, 22, 'rgba(255,190,90,0.5)');
    if (t >= 5) [[9, 11, 3.2], [55, 53, 2.8], [55, 12, 2.2], [9, 54, 2]].slice(0, t >= 6 ? 4 : 2).forEach(function (s) { star(s[0], s[1], s[2], t >= 6 ? '#ffe2a8' : '#fff0c8'); circ(s[0], s[1], s[2] * 0.32, '#ffffff', null); });
  }

  // ---- the token drawers
  const DRAW = {};

  // ember: a coal, foxfire in a glass bead, a lump of brimstone
  DRAW.ember = function (o) {
    if (o.v === 'coal') {
      glow(32, 40, 22, 'rgba(255,130,40,0.55)');
      at(32, 40, -0.1, function () {
        const lump = function () { X.moveTo(-20, 3); X.quadraticCurveTo(-21, -8, -12, -11); X.quadraticCurveTo(-7, -17, 1, -15); X.quadraticCurveTo(10, -18, 15, -11); X.quadraticCurveTo(22, -7, 21, 2); X.quadraticCurveTo(22, 11, 12, 13); X.quadraticCurveTo(2, 17, -8, 14); X.quadraticCurveTo(-19, 13, -20, 3); X.closePath(); };
        path(lump, rad(0, 0, 24, ['#3a3234', '#1e191b', '#0c0a0b'], -8, -9), null);
        clip(lump, function () {
          glow(1, 3, 15, 'rgba(255,110,30,0.6)');
          const cr = [[-21, 0, -12, -2, -7, 3, -1, 1, 4, 6, 11, 4, 22, 7], [-1, 1, 1, -6, -3, -12, -1, -17], [11, 4, 13, -3, 18, -9], [4, 6, 2, 13, 4, 17], [-7, 3, -10, 10]];
          cr.forEach(function (p) { line(p, 'rgba(255,96,24,0.95)', 3.6); });
          cr.forEach(function (p) { line(p, '#ffd65a', 1.3); });
          poly([-15, -9, -7, -14, 0, -13, -5, -6], 'rgba(255,255,255,0.13)', null);
          poly([5, -14, 13, -12, 10, -6, 4, -8], 'rgba(255,255,255,0.08)', null);
        });
        path(lump, null, INK, 2.3);
      });
      flame(35, 24, 0.72, '#ff7a2a', '#ffe08a');
      circ(44, 14, 1.1, '#ffc060', null); circ(25, 16, 0.9, '#ffd070', null);
      return;
    }
    if (o.v === 'foxfire') {
      const cx = 32, cy = 37, R = 16.5;
      glow(cx, cy, 25, 'rgba(122,216,255,0.5)');
      const ball = function () { X.arc(cx, cy, R, 0, TAU); };
      path(ball, rad(cx, cy, R, ['rgba(30,70,110,0.55)', 'rgba(70,140,200,0.4)', 'rgba(190,235,255,0.55)']), null);
      clip(ball, function () {
        glow(cx, cy + 3, 15, 'rgba(150,230,255,0.95)');
        tongue(cx - 6.5, cy + 9, 0.55, -0.6, 'rgba(122,216,255,0.9)', 'rgba(232,251,255,0.9)');
        tongue(cx + 6.5, cy + 9, 0.6, 0.6, 'rgba(122,216,255,0.9)', 'rgba(232,251,255,0.9)');
        tongue(cx, cy + 10, 1.05, 0.2, '#7ad8ff', '#f4fdff');
      });
      path(ball, null, INK, 2.2);
      path(function () { X.arc(cx, cy, R - 3.4, PI * 1.08, PI * 1.42); }, null, 'rgba(255,255,255,0.9)', 2.2);
      circ(cx + 8, cy + 8.5, 1.5, 'rgba(255,255,255,0.65)', null);
      circ(cx, cy - R - 6, 3.2, null, INK, 3.6); circ(cx, cy - R - 6, 3.2, null, '#f0c860', 1.8);
      path(function () { X.moveTo(cx - 7.5, cy - R + 3.5); X.quadraticCurveTo(cx - 7, cy - R - 3, cx, cy - R - 3.4); X.quadraticCurveTo(cx + 7, cy - R - 3, cx + 7.5, cy - R + 3.5); X.quadraticCurveTo(cx, cy - R + 1.2, cx - 7.5, cy - R + 3.5); X.closePath(); }, lin(cx - 7, 0, cx + 7, 0, ['#ffe9a0', '#c8901c']), INK, 1.6);
      star(cx + 15, cy - 16, 2.4, '#e8fbff'); circ(cx - 17, cy - 8, 1.2, '#bdf0ff', null);
      return;
    }
    // brimstone: a faceted black rock split by one molten fissure, fire rising from the split and magma dripping from it
    glow(32, 36, 27, 'rgba(255,80,20,0.55)');
    at(32, 38, 0, function () {
      X.translate(-32, -38);
      const rock = [10, 45, 9, 34, 15, 24, 24, 19, 31, 17, 39, 15, 47, 19, 54, 29, 55, 41, 50, 51, 38, 57, 22, 56];
      const shape = function () { X.moveTo(rock[0], rock[1]); for (let i = 2; i < rock.length; i += 2) X.lineTo(rock[i], rock[i + 1]); X.closePath(); };
      const fis = [32, 16, 30, 25, 35, 32, 31, 40, 36, 47, 35, 58];
      path(shape, lin(14, 16, 50, 56, ['#4a3a40', '#1c1416', '#080506']), null);
      clip(shape, function () {
        poly([15, 24, 24, 19, 31, 17, 30, 25, 22, 31], 'rgba(255,255,255,0.14)', null);
        poly([9, 34, 15, 24, 22, 31, 18, 42], 'rgba(255,255,255,0.06)', null);
        poly([31, 17, 39, 15, 47, 19, 42, 27, 35, 32, 30, 25], 'rgba(255,255,255,0.1)', null);
        poly([10, 45, 18, 42, 31, 40, 36, 47, 35, 57, 22, 56], 'rgba(0,0,0,0.3)', null);
        poly([55, 41, 50, 51, 38, 57, 35, 57, 36, 47, 45, 38], 'rgba(0,0,0,0.22)', null);
        line([22, 31, 18, 42], 'rgba(255,255,255,0.16)', 1); line([42, 27, 45, 38], 'rgba(255,255,255,0.12)', 1);
        glow(33, 37, 15, 'rgba(255,60,16,0.5)');
        [[30, 25, 23, 29, 17, 27], [35, 32, 42, 30, 46, 24], [31, 40, 24, 45]].forEach(function (p) { line(p, 'rgba(150,24,6,0.9)', 3.2); line(p, '#ff7a2a', 1.6); line(p, '#ffe08a', 0.6); });
        line(fis, 'rgba(140,16,4,0.95)', 9); line(fis, '#f04a18', 6.4); line(fis, '#ffa62a', 3.8); line(fis, '#fff4c0', 1.6);
      });
      path(shape, null, INK, 2.4);
      line([35.3, 56, 35.5, 59.2], '#ff7a2a', 2.6);
      oval(35.6, 60.4, 1.9, 2.4, rad(35.6, 60.4, 2.4, ['#ffe08a', '#ff7a2a', '#c02a0c'], 35, 59.6), INK, 1.2);
    }, 0.92);
    flame(21, 21, 0.5, '#ff4a1a', '#ffd060'); flame(44, 18, 0.58, '#ff4a1a', '#ffd060'); flame(32, 18, 0.95, '#ff4a1a', '#ffe08a');
    circ(14, 12, 1.3, '#ffb050', null); circ(51, 8, 1.2, '#ffd070', null); circ(26, 5, 1, '#ff8a3a', null);
  };

  // feather: barred owl, golden lark, storm hawk; or a peacock eye
  DRAW.feather = function (o) {
    if (o.v === 'eye') { eyeFeather(o); return; }
    at(32, 33, o.tilt, function () {
      const S = function (t) { return [o.bend * Math.sin(PI * t), 28 - 56 * t]; };
      const N = function (t) { const a = S(Math.max(0, t - 0.01)), b = S(Math.min(1, t + 0.01)), dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy); return [-dy / d, dx / d]; };
      const f = function (u) { let w = u < 0.14 ? Math.sin(u / 0.14 * PI / 2) : 1; if (u > 1 - o.tip) w *= Math.sqrt(Math.max(0, 1 - Math.pow((u - 1 + o.tip) / o.tip, 2))); return w; };
      const dent = function (u, c) { return c ? 1 - 0.42 * Math.max(0, 1 - Math.abs(u - c) / 0.035) : 1; };
      const T = function (u) { return 0.2 + 0.79 * u; };
      const E = function (u, s) { u = Math.min(1, Math.max(0, u)); const t = T(u), p = S(t), q = N(t), w = (s < 0 ? o.wl * dent(u, o.nl) : o.wr * dent(u, o.nr)) * f(u); return [p[0] + q[0] * w * s, p[1] + q[1] * w * s]; };
      const n = 44, vane = function () { let p = E(0, -1); X.moveTo(p[0], p[1]); for (let i = 1; i <= n; i++) { p = E(i / n, -1); X.lineTo(p[0], p[1]); } for (let i = n; i >= 0; i--) { p = E(i / n, 1); X.lineTo(p[0], p[1]); } X.closePath(); };
      for (let i = 0; i < 4; i++) { const s = i % 2 ? 1 : -1, y = 15 - i * 1.6; path(function () { X.moveTo(0, y + 2); X.quadraticCurveTo(s * 6, y + 1, s * (8 + i), y - 3); }, null, rgba(o.a, 0.85), 1.4); }
      path(vane, lin(-o.wl, -20, o.wr, 20, [o.a, o.b]), null);
      clip(vane, function () {
        for (let u = 0.03; u < 0.97; u += 0.045) [-1, 1].forEach(function (s) { trace([S(T(u)), E(u + 0.08, s)], 'rgba(30,20,10,0.16)', 0.8); });
        if (o.v === 'owl') for (let k = 0; k < 6; k++) { const u = 0.1 + k * 0.145; trace([E(u + 0.07, -1), S(T(u)), E(u + 0.07, 1)], rgba(o.bar, 0.8), 3.4); }
        if (o.v === 'hawk') for (let k = 0; k < 5; k++) { const u = 0.12 + k * 0.17; trace([E(u + 0.06, -1), S(T(u)), E(u + 0.06, 1)], rgba(o.bar, 0.45), 2.4); }
        if (o.v === 'lark') { const p0 = S(T(0.6)), p1 = S(T(0.84)); X.fillStyle = lin(p0[0], p0[1], p1[0], p1[1], [rgba(o.c, 0), rgba(o.c, 1)]); X.fillRect(-20, -32, 40, 64); }
        path(vane, null, 'rgba(255,255,255,0.35)', 2.2);
        if (o.nl) trace([E(o.nl, -1), S(T(o.nl - 0.06))], rgba(o.b, 0.9), 1);
        if (o.nr) trace([E(o.nr, 1), S(T(o.nr - 0.06))], rgba(o.b, 0.9), 1);
      });
      path(vane, null, INK, 2);
      const q0 = S(0), q1 = S(0.22);
      line([q0[0], q0[1], q1[0], q1[1]], INK, 3.8); line([q0[0], q0[1], q1[0], q1[1]], o.shaft, 2);
      const rach = []; for (let t = 0.2; t <= 0.97; t += 0.05) rach.push(S(t));
      trace(rach, o.shaft, 1.3);
      if (o.v === 'hawk') {
        const z = [[-6, 13], [-1, 6], [-4, 2], [3, -6], [0, -9], [5, -18]];
        trace(z, 'rgba(255,224,96,0.45)', 5.2); trace(z, '#ffe060', 2.2); trace(z, '#ffffff', 0.8);
        star(-8, 15, 2.6, '#fff4b0'); star(7, -21, 2.2, '#fff4b0');
      }
    });
    if (o.v === 'lark') { star(48, 12, 2.6, '#fff4d0'); }
  };
  function eyeFeather(o) {
    at(32, 33, 0.52, function () {
      for (let i = 0; i < 11; i++) {
        const y = 25 - i * 3.3, w = 3 + i * 1.15;
        [-1, 1].forEach(function (s) { path(function () { X.moveTo(0, y); X.quadraticCurveTo(s * w * 0.7, y - 1.5, s * w, y - 6); }, null, i % 2 ? rgba(o.b, 0.95) : rgba(o.a, 0.9), 1.3); });
      }
      line([0, 30, 0, -6], INK, 3.4); line([0, 30, 0, -6], '#f4e4b8', 1.6);
      X.save(); X.translate(0, -13);
      for (let i = 0; i < 28; i++) { const a = i * TAU / 28; line([Math.cos(a) * 9, Math.sin(a) * 11, Math.cos(a) * 15.5, Math.sin(a) * 17], i % 2 ? rgba(o.b, 0.9) : rgba(o.a, 0.85), 1.2); }
      oval(0, 0, 13.5, 15.5, rad(0, 0, 15.5, [rgba(o.b, 0.95), rgba(o.b, 0.7), rgba(o.a, 0.2)]), null);
      oval(0, 0.5, 10.5, 12, lin(-10, -12, 10, 12, ['#fff0a8', o.a, '#a87414']), INK, 1.8);
      oval(0, 1.5, 7.6, 8.8, rad(0, 1.5, 9, ['#5ae0c8', o.b, '#136a5c'], -2, -1), null);
      path(function () { X.moveTo(0, 8); X.bezierCurveTo(-6.5, 4, -5, -4, 0, -1.5); X.bezierCurveTo(5, -4, 6.5, 4, 0, 8); X.closePath(); }, rad(0, 3, 7, ['#ff7080', o.c, '#6a1020']), INK, 1.2);
      oval(0, 3.4, 1.6, 2, '#2a0610', null);
      oval(-3.5, -4, 2, 1.2, 'rgba(255,255,255,0.7)', null, 0, -0.6);
      X.restore();
    });
  }

  // gem: a cut spark gem, a lapis scarab, a cat's-eye, a starry orb
  DRAW.gem = function (o) {
    if (o.v === 'spark') {
      glow(32, 34, 21, 'rgba(170,225,255,0.45)');
      at(32, 35, -0.13, function () {
        const T1 = [-9.5, -15], T2 = [9.5, -15], G1 = [-21, -5], G2 = [21, -5], M1 = [-10, -5], M0 = [0, -5], M2 = [10, -5], C = [0, 22], c = o.c;
        const F = function (pts, col) { poly(flat(pts), col, null); };
        F([G1, T1, M1], c[1]); F([T1, M0, M1], c[0]); F([T1, T2, M0], c[1]); F([T2, M2, M0], c[2]); F([T2, G2, M2], c[3]);
        F([G1, M1, C], c[2]); F([M1, M0, C], c[1]); F([M0, M2, C], c[3]); F([M2, G2, C], c[4]);
        [[T1, M1], [T1, M0], [T2, M0], [T2, M2], [G1, G2], [M1, C], [M0, C], [M2, C]].forEach(function (e) { trace(e, 'rgba(30,60,100,0.5)', 1); });
        clip(function () { X.moveTo(G1[0], G1[1]); X.lineTo(T1[0], T1[1]); X.lineTo(T2[0], T2[1]); X.lineTo(G2[0], G2[1]); X.lineTo(C[0], C[1]); X.closePath(); }, function () { glow(0, 1, 13, 'rgba(255,255,255,0.95)'); });
        poly(flat([G1, T1, T2, G2, C]), null, INK, 2.3);
        star(0, 1, 8, '#ffffff'); at(0, 1, PI / 4, function () { star(0, 0, 4, '#ffffff'); });
        line([-14, -8, -8.5, -13], 'rgba(255,255,255,0.9)', 1.6);
      });
      star(49, 15, 2.6, '#e8f8ff'); star(14, 46, 2, '#e8f8ff');
      return;
    }
    if (o.v === 'scarab') {
      at(32, 33, 0.12, function () {
        oval(0, 0, 18.5, 22.5, lin(-18, -22, 18, 22, ['#fff2b0', '#e8b040', '#9a6410']), INK, 2.3);
        oval(0, 0, 15.2, 19.2, rad(0, 0, 19, ['#a87418', '#6a4208']), INK, 1.2);
        for (let i = 0; i < 18; i++) { const a = i * TAU / 18; circ(Math.cos(a) * 16.9, Math.sin(a) * 20.9, 0.95, '#fff4c0', null); }
        [[-9, -6, -14.5, -11], [-10, 2, -14.5, 3], [-9, 9, -12.5, 14.5]].forEach(function (l) { [1, -1].forEach(function (s) { line([l[0] * s, l[1], l[2] * s, l[3]], INK, 3.2); line([l[0] * s, l[1], l[2] * s, l[3]], '#ffe08a', 1.6); }); });
        const lap = lin(-11, -18, 11, 17, ['#6a8af0', '#2c4ab8', '#142272']);
        path(function () { X.moveTo(-10.5, -2.5); X.bezierCurveTo(-12, 8, -7, 16.5, 0, 16.5); X.bezierCurveTo(7, 16.5, 12, 8, 10.5, -2.5); X.closePath(); }, lap, INK, 1.8);
        path(function () { X.moveTo(-10.5, -2.5); X.quadraticCurveTo(-11.5, -10.5, -5.5, -11.5); X.lineTo(5.5, -11.5); X.quadraticCurveTo(11.5, -10.5, 10.5, -2.5); X.closePath(); }, lap, INK, 1.8);
        path(function () { X.moveTo(-5.5, -11.5); X.quadraticCurveTo(-7, -18, 0, -18.5); X.quadraticCurveTo(7, -18, 5.5, -11.5); X.closePath(); }, lap, INK, 1.6);
        line([0, -2.5, 0, 16], INK, 1.3);
        for (let k = -2; k <= 2; k++) line([k * 2.2, -17.6, k * 2.6, -20], INK, 1.1);
        [[-5, 5], [6, 9], [-3, 12], [4, -7], [-6, -8], [7, 2]].forEach(function (p) { circ(p[0], p[1], 0.7, '#ffd870', null); });
        path(function () { X.moveTo(-8, 0); X.quadraticCurveTo(-8.5, 8, -4, 12); }, null, 'rgba(255,255,255,0.45)', 1.4);
        path(function () { X.moveTo(-7.5, -5); X.quadraticCurveTo(-6, -9.5, -2, -9.5); }, null, 'rgba(255,255,255,0.45)', 1.2);
      });
      return;
    }
    if (o.v === 'cateye') {
      glow(32, 33, 22, 'rgba(232,208,64,0.35)');
      at(32, 33, 0.08, function () {
        oval(0, 0, 18.5, 22, lin(-18, -22, 18, 22, ['#5a4a72', '#2a2438', '#0e0a14']), INK, 2.3);
        [[-13, -12], [13, -11], [12, 13], [-12, 14], [0, -20], [0, 20]].forEach(function (p) { circ(p[0], p[1], 1.3, 'rgba(160,110,240,0.8)', null); });
        oval(0, 0, 14.5, 18, rad(0, 0, 18, ['#fff6b0', '#f0c838', '#b07a10', '#5a3a06'], -3, -5), INK, 1.8);
        for (let i = 0; i < 16; i++) { const a = i * TAU / 16; line([Math.cos(a) * 6, Math.sin(a) * 7.5, Math.cos(a) * 13, Math.sin(a) * 16], 'rgba(120,70,0,0.35)', 0.8); }
        path(function () { X.moveTo(0, -16); X.quadraticCurveTo(5.2, 0, 0, 16); X.quadraticCurveTo(-5.2, 0, 0, -16); X.closePath(); }, '#120c04', null);
        [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (q) { const a = Math.atan2(q[1] * 18, q[0] * 14.5); at(Math.cos(a) * 15, Math.sin(a) * 18.5, a - PI / 2, function () { poly([-2.8, -3, 0, 4, 2.8, -3], lin(0, -3, 0, 4, ['#8a7aa8', '#2a2438']), INK, 1.2); }); });
        oval(-5.5, -8, 3.6, 2.2, 'rgba(255,255,255,0.85)', null, 0, -0.7); circ(5, 9, 1.1, 'rgba(255,255,255,0.6)', null);
      });
      return;
    }
    // the starry orb on a small gold stand
    at(32, 31, 0, function () {
      path(function () { X.moveTo(-10, 25); X.lineTo(10, 25); X.lineTo(6.5, 19); X.lineTo(-6.5, 19); X.closePath(); }, lin(-10, 19, 10, 25, ['#ffe9a0', '#a8700e']), INK, 1.8);
      const orb = function () { X.arc(0, -1, 19, 0, TAU); };
      path(orb, rad(0, -1, 19, ['#3c3c94', '#1c1c58', '#080820'], -6, -8), null);
      clip(orb, function () {
        glow(-5, -5, 14, 'rgba(200,184,255,0.6)'); glow(7, 6, 11, 'rgba(255,120,200,0.35)'); glow(3, -3, 8, 'rgba(150,180,255,0.5)');
        X.save(); X.rotate(-0.6); oval(0, 0, 22, 4.5, 'rgba(220,210,255,0.18)', null); X.restore();
        [[-8, -9, 3.6], [8, 2, 2.6], [-2, 10, 2], [10, -9, 1.8], [-12, 4, 1.6]].forEach(function (s) { star(s[0], s[1], s[2], '#ffffff'); });
        [[2, -12], [-6, 3], [5, 12], [12, -3], [-13, -4], [-3, -3], [9, 9]].forEach(function (p) { circ(p[0], p[1], 0.7, '#ffffff', null); });
      });
      path(orb, null, INK, 2.3);
      path(function () { X.arc(0, -1, 15.5, PI * 1.1, PI * 1.45); }, null, 'rgba(255,255,255,0.75)', 2);
      [-1, 1].forEach(function (s) { const f = function () { X.moveTo(s * 5, 19.5); X.quadraticCurveTo(s * 13, 17, s * 15, 9); }; path(f, null, INK, 4.4); path(f, null, '#e8b840', 2.4); });
    });
  };

  // shell: a tortoise scute, a conch, the World Turtle's plate
  DRAW.shell = function (o) {
    if (o.v === 'scute') {
      at(32, 33, -0.16, function () {
        const H = [[0, -22], [19, -11], [18, 12], [0, 22], [-18, 12], [-19, -11]];
        const ring = function (k, dx, dy) { return function () { rpoly(H.map(function (p) { return [p[0] * k + dx, p[1] * k + dy]; }), 4 * k + 1); }; };
        path(ring(1, 0, 0), lin(-18, -22, 18, 22, ['#b4a462', '#837236', '#4e4220']), INK, 2.4);
        [[0.76, 0.6, 1.2], [0.52, 1.1, 2.2], [0.28, 1.6, 3.2]].forEach(function (r) { path(ring(r[0], r[1], r[2] + 0.9), null, 'rgba(255,240,190,0.3)', 1.1); path(ring(r[0], r[1], r[2]), null, 'rgba(40,30,10,0.6)', 1.4); });
        path(ring(0.28, 1.6, 3.2), 'rgba(60,46,20,0.35)', null);
        // a cushion of moss over the lower edge: one clump, freckled light and dark
        const moss = [[-19.5, -1, 2.4], [-19, 3, 3], [-18, 7, 3.2], [-15.5, 10.5, 3.6], [-12, 13, 3.4], [-8.5, 15.5, 3.6], [-4.5, 18, 3.4], [-0.5, 20, 3], [2.5, 21.5, 2.2], [-14.5, 6.5, 2.6], [-10, 10, 2.4], [-5, 14, 2.4]];
        const clump = function () { moss.forEach(function (m) { X.moveTo(m[0] + m[2], m[1]); X.arc(m[0], m[1], m[2], 0, TAU); }); };
        moss.forEach(function (m) { circ(m[0], m[1], m[2] + 1.1, INK, null); });
        path(clump, lin(-20, 0, 2, 22, ['#c4f080', '#7ab840', '#4a8028']), null);
        clip(clump, function () {
          [[-18, 2], [-15, 8], [-11, 11], [-7, 14], [-3, 17], [0, 19.5], [-17, 6], [-9, 13.5]].forEach(function (p, i) { circ(p[0], p[1], 0.8, i % 2 ? 'rgba(230,255,190,0.8)' : 'rgba(40,80,20,0.6)', null); });
          path(function () { moss.forEach(function (m) { X.moveTo(m[0] + 0.6 + m[2] * Math.cos(0.2 * PI), m[1] + 1.4 + m[2] * Math.sin(0.2 * PI)); X.arc(m[0] + 0.6, m[1] + 1.4, m[2], 0.2 * PI, 0.8 * PI); }); }, null, 'rgba(30,60,16,0.45)', 1.6);
        });
        line([-12, 11, -14, 3], INK, 2.6); line([-12, 11, -14, 3], '#4a8a2a', 1.2);
        oval(-16.5, 2.5, 2.8, 1.4, '#8ad850', INK, 1, -0.5); oval(-11.8, 2, 2.6, 1.3, '#8ad850', INK, 1, 0.6);
      });
      return;
    }
    if (o.v === 'conch') {
      at(32, 33, -0.55, function () {
        const out = function () {
          X.moveTo(0, -27);
          X.lineTo(3, -22.5); X.lineTo(5.5, -21); X.lineTo(7.5, -16.5); X.lineTo(10.5, -14.5);
          X.quadraticCurveTo(17, -11, 18.5, -6);
          X.bezierCurveTo(23, 2, 22, 13, 12, 19);
          X.quadraticCurveTo(6, 23, 2.5, 30); X.lineTo(-0.5, 29.5);
          X.quadraticCurveTo(-3, 21, -9, 14);
          X.bezierCurveTo(-16, 6, -17, -3, -13.5, -8.5);
          X.lineTo(-9.5, -13.5); X.lineTo(-7, -15); X.lineTo(-5, -19); X.lineTo(-3, -20.5);
          X.closePath();
        };
        path(out, lin(-16, -10, 20, 10, ['#ffffff', '#d4ebfb', '#86bce8', '#3a74b4']), null);
        clip(out, function () {
          [[-15, 0, 12, 4], [-14, 7, 10, 11], [-11, 13, 6, 18]].forEach(function (b) { path(function () { X.moveTo(b[0], b[1]); X.quadraticCurveTo((b[0] + b[2]) / 2, b[3] + 5, b[2], b[3]); }, null, 'rgba(40,90,150,0.35)', 1.2); });
          [-20.5, -15, -9.5].forEach(function (y) { path(function () { X.moveTo(-14, y + 1); X.quadraticCurveTo(0, y + 4, 14, y - 2); }, null, 'rgba(30,70,120,0.6)', 1.2); });
          // the flared lip, pearly, and the deep pink opening along it
          const lip = function () { X.moveTo(6, -9.5); X.bezierCurveTo(27, -3, 24, 15, 12, 19.5); X.quadraticCurveTo(6, 23.5, 2.5, 31); X.bezierCurveTo(3.5, 18, 9.5, 5, 6, -9.5); X.closePath(); };
          path(lip, lin(8, -8, 18, 20, ['#ffffff', '#fbe4f0', '#e0c8f0', '#c4dcfa']), 'rgba(90,110,160,0.7)', 1.2);
          path(function () { X.moveTo(7, -3.5); X.bezierCurveTo(12.5, 3, 11.5, 14, 4.2, 24.5); X.bezierCurveTo(6.8, 13, 9, 4.5, 7, -3.5); X.closePath(); }, lin(7, -3, 6, 24, ['#f6a8c0', '#c4507a']), 'rgba(110,30,60,0.75)', 1);
          path(function () { X.moveTo(15.5, -3.5); X.bezierCurveTo(21, 3, 20, 11, 14.5, 16); }, null, 'rgba(255,255,255,0.95)', 1.6);
        });
        path(out, null, INK, 2.2);
        [[-11, -9.5], [-5, -10], [1.5, -10]].forEach(function (k) { circ(k[0], k[1], 2, lin(k[0] - 2, k[1] - 2, k[0] + 2, k[1] + 2, ['#ffffff', '#8ab8e0']), INK, 1.2); });
      });
      star(52, 50, 2.2, '#e8f6ff'); star(12, 16, 1.8, '#e8f6ff');
      return;
    }
    // the World Turtle's plate: a scalloped rim round a tiny landscape
    at(32, 33, -0.08, function () {
      const R = 22, n = 13;
      const plate = function () { for (let i = 0; i <= n; i++) { const a = -PI / 2 + i * TAU / n, x = Math.cos(a) * (R - 1.5), y = Math.sin(a) * (R - 1.5); if (!i) X.moveTo(x, y); else X.quadraticCurveTo(Math.cos(a - PI / n) * (R + 2.5), Math.sin(a - PI / n) * (R + 2.5), x, y); } X.closePath(); };
      path(plate, rad(0, 0, R + 2, ['#9ab27a', '#6a8a52', '#3a5030'], -6, -8), INK, 2.3);
      for (let i = 0; i < n; i++) { const a = -PI / 2 + i * TAU / n; line([Math.cos(a) * 17.5, Math.sin(a) * 17.5, Math.cos(a) * (R - 1.5), Math.sin(a) * (R - 1.5)], 'rgba(30,40,20,0.6)', 1.2); }
      const field = function () { X.arc(0, 0, 15.5, 0, TAU); };
      path(field, lin(0, -15, 0, 15, ['#f6eecc', '#d6e4c0']), null);
      clip(field, function () {
        glow(6, -7, 8, 'rgba(255,220,120,0.8)'); circ(6, -7, 3.2, '#ffd860', INK, 1);
        poly([-17, 3, -10, -6, -5, -1, 0, -7, 7, 1, 17, -1, 17, 17, -17, 17], '#a8bc90', null);
        path(function () { X.moveTo(-17, 7); X.quadraticCurveTo(-5, -1, 7, 5); X.quadraticCurveTo(12, 7, 17, 5); X.lineTo(17, 17); X.lineTo(-17, 17); X.closePath(); }, '#6a9a4a', 'rgba(30,50,20,0.7)', 1);
        [[-10, 2.5, 2.4], [-6.5, 0.4, 3.2], [-2.6, 1.4, 2.6]].forEach(function (tr) { line([tr[0], tr[1] + 1, tr[0], tr[1] + tr[2] + 2.5], '#5a3a1a', 1.1); circ(tr[0], tr[1], tr[2], '#3a7a2a', INK, 0.9); });
        rr(6.5, -0.5, 4.6, 4.2, 0.5, '#d8d0c0', INK, 0.9); poly([5, -0.5, 8.8, -4.5, 12.6, -0.5], '#b04a2a', INK, 0.9);
        for (let k = 0; k < 4; k++) line([-12 + k * 6, 11 + (k % 2), -8 + k * 6, 11 + (k % 2)], 'rgba(30,50,20,0.45)', 0.9);
      });
      circ(0, 0, 15.5, null, INK, 3.6); circ(0, 0, 15.5, null, '#e8c060', 1.8);
      path(function () { X.arc(0, 0, R - 3, PI * 1.1, PI * 1.45); }, null, 'rgba(255,255,255,0.4)', 1.6);
    });
  };

  // pearl: a luminous teal pearl in a scallop, a black pearl held in dark tendrils
  DRAW.pearl = function (o) {
    if (o.v === 'teal') {
      // an open scallop: the upper valve fans up behind the pearl, the lower one cups it
      const hx = 32, hy = 50, n = 9, a0 = -PI * 0.97, a1 = -PI * 0.03, R = 26.5;
      const fan = function () { X.moveTo(hx, hy); for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n, x = hx + Math.cos(a) * R, y = hy + Math.sin(a) * R; if (!i) X.lineTo(x, y); else { const m = a - (a1 - a0) / n / 2; X.quadraticCurveTo(hx + Math.cos(m) * (R + 3.6), hy + Math.sin(m) * (R + 3.6), x, y); } } X.closePath(); };
      path(fan, rad(hx, hy, R + 3, ['#c89a92', '#f0d2c8', '#fff4ee']), INK, 2.2);
      for (let i = 0; i < n; i++) { const m = a0 + (a1 - a0) * (i + 0.5) / n; line([hx + Math.cos(m) * 6, hy + Math.sin(m) * 6, hx + Math.cos(m) * (R + 2), hy + Math.sin(m) * (R + 2)], 'rgba(255,255,255,0.7)', 1.6); line([hx + Math.cos(m + 0.06) * 6, hy + Math.sin(m + 0.06) * 6, hx + Math.cos(m + 0.06) * (R + 1.6), hy + Math.sin(m + 0.06) * (R + 1.6)], 'rgba(150,84,84,0.45)', 1); }
      glow(32, 41, 20, rgba(o.b, 0.85));
      circ(32, 41, 10.5, rad(32, 41, 10.5, [o.a, o.b, o.d], 28.8, 37.4), INK, 2);
      path(function () { X.arc(32, 41, 7.6, PI * 0.15, PI * 0.6); }, null, 'rgba(220,255,250,0.55)', 1.6);
      oval(28.8, 37.6, 2.8, 1.9, 'rgba(255,255,255,0.95)', null, 0, -0.6);
      path(function () { X.moveTo(10, 46); X.quadraticCurveTo(32, 53, 54, 46); X.quadraticCurveTo(50, 57, 32, 58); X.quadraticCurveTo(14, 57, 10, 46); X.closePath(); }, lin(0, 46, 0, 58, ['#fff8f2', '#d4aaa2']), INK, 2);
      [-14, -7, 0, 7, 14].forEach(function (x) { line([32 + x, 50 - Math.abs(x) * 0.12, 32 + x * 0.55, 56.5], 'rgba(150,84,84,0.4)', 1); });
      star(53, 16, 2.4, '#eafffb'); star(11, 20, 1.8, '#eafffb');
      return;
    }
    const cx = 32, cy = 29, R = 13.5;
    glow(cx, cy, 23, 'rgba(190,100,255,0.5)');
    const tent = function (a, b, c, d, w0) { const rb = ribbon(bez(a, b, c, d), function (t) { return w0 * (1 - t) + 1.2; }, 24); path(rb.shape, lin(a[0], a[1], d[0], d[1], ['#8a56c8', '#3a1a6a']), INK, 1.5); [7, 13, 19].forEach(function (i) { circ(rb.C[i][0], rb.C[i][1], 0.9, '#f08aff', null); }); };
    tent([30, 56], [15, 54], [9, 36], [16, 22], 4.4); tent([34, 56], [49, 54], [55, 36], [48, 22], 4.4);
    const pearl = function () { X.arc(cx, cy, R, 0, TAU); };
    path(pearl, rad(cx, cy, R, ['#7a5a9a', '#2a1840', '#0a0612'], cx - 4.5, cy - 5.5), null);
    clip(pearl, function () { glow(cx + 6, cy + 7, 12, 'rgba(200,90,255,0.6)'); glow(cx - 7, cy + 6, 7, 'rgba(90,200,255,0.25)'); });
    path(pearl, null, INK, 2.2);
    path(function () { X.arc(cx, cy, R - 2.2, 0.08 * PI, 0.78 * PI); }, null, 'rgba(225,150,255,0.95)', 2.4);
    path(function () { X.arc(cx, cy, R - 4.6, 0.2 * PI, 0.6 * PI); }, null, 'rgba(255,170,240,0.45)', 1.6);
    oval(cx - 5, cy - 5.5, 4, 2.6, 'rgba(255,255,255,0.95)', null, 0, -0.6); circ(cx + 5.5, cy - 7.5, 1.1, 'rgba(255,255,255,0.75)', null);
    tent([31, 57], [25, 52], [21, 46], [23, 40], 4); tent([33, 57], [39, 52], [43, 46], [41, 40], 4);
  };

  // fang: a silver fang and a crescent on a cord, five fangs strung together
  function fang(len, w, bend, a, b) {
    path(function () { X.moveTo(-w, 0); X.quadraticCurveTo(-w * 0.8, len * 0.55, bend, len); X.quadraticCurveTo(w * 0.9, len * 0.45, w, 0); X.closePath(); }, lin(-w, 0, w, 0, [a, b]), INK, 1.8);
    line([-w * 0.45, 2, -w * 0.25 + bend * 0.4, len * 0.6], 'rgba(255,255,255,0.7)', 1.2);
  }
  DRAW.fang = function (o) {
    if (o.v === 'moon') {
      const cord = function (f) { path(f, null, INK, 3.4); path(f, null, '#4a5a8a', 1.6); };
      cord(function () { X.moveTo(12, 2); X.quadraticCurveTo(17, 15, 29.5, 18.5); });
      cord(function () { X.moveTo(52, 2); X.quadraticCurveTo(47, 15, 34.5, 18.5); });
      line([34, 21, 43, 29.5], '#9aa8c0', 1.2);
      crescent(45, 35, 6.6, -0.5, lin(39, 29, 51, 41, ['#ffffff', '#9aaccc']));
      at(32, 22, 0.08, function () { fang(33, 6.8, -4, '#ffffff', '#9eacc6'); });
      rr(26.2, 17, 11.6, 6.6, 2.4, lin(26, 17, 38, 24, ['#e8eef8', '#7a88a4']), INK, 1.6);
      line([27.5, 20.3, 36.5, 20.3], 'rgba(40,50,80,0.5)', 1);
      star(18, 40, 2.2, '#e8f0ff');
      return;
    }
    const P = function (t) { const u = 1 - t; return [u * u * 6 + 2 * u * t * 32 + t * t * 58, u * u * 15 + 2 * u * t * 44 + t * t * 15]; };
    const cordf = function () { X.moveTo(6, 15); X.quadraticCurveTo(32, 44, 58, 15); };
    path(cordf, null, INK, 3.6); path(cordf, null, '#3a5a2a', 1.8);
    [[0.17, 14], [0.335, 18], [0.5, 23], [0.665, 18], [0.83, 14]].forEach(function (f, i) {
      const p = P(f[0]), q = P(f[0] + 0.01), a = Math.atan2(q[1] - p[1], q[0] - p[0]);
      at(p[0], p[1], a, function () {
        fang(f[1], 3.4 + f[1] * 0.12, (i - 2) * -0.8, '#f8f4dc', '#a8b888');
        rr(-4.6 - f[1] * 0.12, -2.4, 9.2 + f[1] * 0.24, 4.2, 1.5, lin(0, -2, 0, 2, ['#e8d070', '#7a6a18']), INK, 1.2);
        if (i === 2) { path(function () { X.moveTo(0, f[1] + 1); X.quadraticCurveTo(2.6, f[1] + 5, 0, f[1] + 6.4); X.quadraticCurveTo(-2.6, f[1] + 5, 0, f[1] + 1); X.closePath(); }, '#8aff5a', INK, 1); }
      });
    });
    [0.085, 0.25, 0.418, 0.582, 0.75, 0.915].forEach(function (t) { const p = P(t); circ(p[0], p[1], 2.1, rad(p[0], p[1], 2.4, ['#8ad870', '#2a6a2a'], p[0] - 0.8, p[1] - 0.8), INK, 1); });
  };

  // scale: a keeled green scale, a shard of beetle carapace, a golden scale with a flame mark
  DRAW.scale = function (o) {
    if (o.v === 'keel') {
      glow(32, 33, 22, 'rgba(160,230,90,0.3)');
      at(32, 32, 0.3, function () {
        // a broad scale, rounded where it grew and pointed at its free end, ringed by its growth
        const sc = function (k) { return function () { X.save(); X.translate(0, -18 * (1 - k)); X.scale(k, k); X.moveTo(0, -22); X.bezierCurveTo(14, -22, 22, -14, 20, -5); X.bezierCurveTo(18, 7, 8, 18, 0, 24); X.bezierCurveTo(-8, 18, -18, 7, -20, -5); X.bezierCurveTo(-22, -14, -14, -22, 0, -22); X.closePath(); X.restore(); }; };
        path(sc(1), lin(-20, -22, 18, 24, ['#e6f27a', '#8fd04a', '#3aa868', '#24707e', '#1c3c58']), null);
        clip(sc(1), function () {
          X.fillStyle = lin(-20, 10, 20, -8, [[0, 'rgba(120,255,220,0)'], [0.36, 'rgba(120,255,220,0.42)'], [0.52, 'rgba(255,240,140,0.36)'], [0.68, 'rgba(190,130,255,0.32)'], [1, 'rgba(0,0,0,0)']]); X.fillRect(-22, -24, 44, 50);
          // a raised keel running down from the root, lit on one face and shaded on the other
          poly([0, -23, 7, -20, 3.2, 8, 0, 12], 'rgba(6,30,40,0.32)', null);
          poly([0, -23, -7, -20, -3.2, 8, 0, 12], 'rgba(255,255,255,0.2)', null);
          line([0, -22, 0, 11], 'rgba(255,255,255,0.7)', 1.2);
          X.fillStyle = lin(0, -23, 0, -14, ['rgba(10,40,30,0.5)', 'rgba(10,40,30,0)']); X.fillRect(-22, -24, 44, 10);
          path(function () { X.moveTo(18, -6); X.bezierCurveTo(16, 6, 8, 16, 0, 22); }, null, 'rgba(8,24,44,0.55)', 3.6);
        });
        path(sc(1), null, INK, 2.4);
        path(function () { X.moveTo(-17.5, -3); X.bezierCurveTo(-19.5, -12, -12, -19.5, -2, -19.6); }, null, 'rgba(255,255,255,0.65)', 1.8);
        oval(-9, -7, 4.2, 2.2, 'rgba(255,255,255,0.75)', null, 0, -0.9);
      });
      star(46, 15, 3.4, '#ffffff'); star(16, 50, 2, '#eaffd0');
      return;
    }
    if (o.v === 'shard') {
      glow(32, 33, 22, 'rgba(138,192,200,0.35)');
      at(33, 33, -0.35, function () {
        const sh = function () { X.moveTo(-6, 26); X.quadraticCurveTo(-21, 8, -14, -12); X.quadraticCurveTo(-9, -24, 4, -27); X.lineTo(8, -20); X.lineTo(4, -14); X.lineTo(11, -8); X.lineTo(7, -1); X.lineTo(14, 5); X.lineTo(8, 12); X.lineTo(12, 19); X.lineTo(5, 27); X.closePath(); };
        path(sh, lin(-18, -20, 14, 26, ['#5a6a74', '#34424a', '#151c22']), null);
        clip(sh, function () {
          X.fillStyle = lin(-20, -12, 14, 12, [[0, 'rgba(0,0,0,0)'], [0.28, 'rgba(138,232,220,0.6)'], [0.46, 'rgba(176,120,250,0.55)'], [0.64, 'rgba(110,230,140,0.5)'], [0.82, 'rgba(240,220,120,0.3)'], [1, 'rgba(0,0,0,0)']]); X.fillRect(-22, -28, 40, 56);
          [4.5, 9.5].forEach(function (k) { path(function () { X.moveTo(-6 + k, 26); X.quadraticCurveTo(-21 + k, 8, -14 + k, -12); X.quadraticCurveTo(-9 + k, -24, 4 + k, -27); }, null, 'rgba(8,16,22,0.6)', 1.4); path(function () { X.moveTo(-5 + k, 26); X.quadraticCurveTo(-20 + k, 8, -13 + k, -12); X.quadraticCurveTo(-8 + k, -24, 5 + k, -27); }, null, 'rgba(200,250,250,0.3)', 0.9); });
          for (let i = 0; i < 7; i++) { const t = 0.12 + i * 0.12, u = 1 - t, x = u * u * -6 + 2 * u * t * -21 + t * t * -14, y = u * u * 26 + 2 * u * t * 8 + t * t * -12; circ(x + 7, y, 1.3, '#1a2228', null); circ(x + 6.6, y - 0.4, 0.7, 'rgba(220,250,255,0.9)', null); }
        });
        path(sh, null, INK, 2.4);
        path(function () { X.moveTo(-8, 21); X.quadraticCurveTo(-18, 6, -12, -10); }, null, 'rgba(255,255,255,0.6)', 1.8);
      });
      return;
    }
    // the kirin's golden scale: a broad rounded scale, fine growth lines, a flame mark glowing in it
    glow(32, 33, 22, 'rgba(255,200,90,0.35)');
    at(32, 33, -0.5, function () {
      const sc = function () { X.moveTo(-15, -15); X.quadraticCurveTo(0, -21, 15, -15); X.bezierCurveTo(25, -4, 20, 19, 0, 22); X.bezierCurveTo(-20, 19, -25, -4, -15, -15); X.closePath(); };
      path(sc, rad(0, 0, 27, ['#fff6c8', '#f2c452', '#a86e14'], -8, -7), null);
      clip(sc, function () {
        X.fillStyle = lin(-22, 0, 22, 0, ['rgba(110,56,0,0.38)', 'rgba(110,56,0,0)', 'rgba(255,255,230,0.25)', 'rgba(110,56,0,0)', 'rgba(110,56,0,0.45)']); X.fillRect(-26, -24, 52, 48);
        X.fillStyle = lin(0, -22, 0, -10, ['rgba(110,56,0,0.5)', 'rgba(110,56,0,0)']); X.fillRect(-26, -24, 52, 16);
        path(function () { X.ellipse(0, -14, 22, 34, 0, 0.12 * PI, 0.88 * PI); }, null, 'rgba(255,244,200,0.7)', 2.2);
        glow(1, 5, 13, 'rgba(255,110,30,0.55)');
        path(function () { X.moveTo(1, -6); X.bezierCurveTo(9, 0, 10, 9, 1, 15.5); X.bezierCurveTo(-8, 9, -6.5, 2, -3, -1.5); X.bezierCurveTo(-2, 3, 0, 3.6, 1, -6); X.closePath(); }, lin(0, -6, 0, 15, ['#ffd04a', '#f0602a', '#b02a14']), 'rgba(120,30,10,0.8)', 1.1);
        path(function () { X.moveTo(1, 3); X.bezierCurveTo(4.4, 6.4, 4.2, 10.4, 0.6, 13); X.bezierCurveTo(-3.2, 10.4, -2.4, 6.4, 1, 3); X.closePath(); }, '#fff0b0', null);
      });
      path(sc, null, INK, 2.4);
      path(function () { X.moveTo(-17, -9); X.bezierCurveTo(-20, 2, -15, 12, -7, 17); }, null, 'rgba(255,255,255,0.65)', 1.8);
      oval(-9, -9, 4, 2, 'rgba(255,255,255,0.75)', null, 0, -0.9);
      circ(13, -14.5, 2.3, rad(13, -14.5, 2.4, ['#a8f0c4', '#3aa86a', '#164e2e'], 12.2, -15.3), INK, 1.1);
    });
    star(50, 48, 2.4, '#fff4c8');
  };

  // egg: a speckled egg cracked with venom, a red-gold scaled egg
  const EGG = function () { X.moveTo(0, -23); X.bezierCurveTo(12, -23, 18, -2, 17, 7); X.bezierCurveTo(16, 18, 9, 23, 0, 23); X.bezierCurveTo(-9, 23, -16, 18, -17, 7); X.bezierCurveTo(-18, -2, -12, -23, 0, -23); X.closePath(); };
  DRAW.egg = function (o) {
    if (o.v === 'speckled') {
      at(32, 34, 0.18, function () {
        path(EGG, rad(0, 0, 26, ['#fffaf0', '#f0e4c4', '#bfa878'], -6, -9), null);
        clip(EGG, function () {
          [[-8, -12, 1.6], [5, -15, 1.2], [9, -4, 1.8], [-11, 2, 1.3], [-4, 9, 1.7], [7, 12, 1.3], [12, 5, 1], [-9, 15, 1.1], [1, 18, 1.4], [-2, -6, 1]].forEach(function (s, i) { oval(s[0], s[1], s[2], s[2] * 0.75, '#5a3a20', null, 0, i); });
          path(EGG, null, 'rgba(120,90,50,0.35)', 5);
        });
        const cr = [-16.5, -5, -10, -7, -6, -2.5, -1, -6.5, 4, -2, 9, -5.5, 16.5, -3];
        glow(-4, -5, 11, 'rgba(140,255,90,0.6)'); glow(9, -4, 8, 'rgba(140,255,90,0.5)');
        path(EGG, null, INK, 2.3);
        line(cr, '#1a3a10', 3.4); line(cr, '#8aff5a', 1.8); line(cr, '#e8ffd0', 0.7);
        path(function () { X.moveTo(-6, -2.5); X.quadraticCurveTo(-4.5, 2, -6, 4); X.quadraticCurveTo(-7.5, 2, -6, -2.5); X.closePath(); }, '#8aff5a', INK, 1);
        oval(-8, -12, 2.6, 4.4, 'rgba(255,255,255,0.7)', null, 0, 0.4);
      });
      return;
    }
    glow(32, 34, 26, 'rgba(255,140,50,0.55)');
    at(32, 34, -0.16, function () {
      path(EGG, rad(0, 0, 26, ['#ffd070', '#e8782a', '#8a2414'], -5, -8), null);
      clip(EGG, function () {
        glow(0, 6, 16, 'rgba(255,190,80,0.45)');
        for (let r = 0; r < 9; r++) { const y = -24 + r * 5.6; for (let k = -4; k <= 4; k++) { const x = k * 6.6 + (r % 2) * 3.3; path(function () { X.moveTo(x - 3.3, y); X.quadraticCurveTo(x, y + 6, x + 3.3, y); }, null, 'rgba(255,226,140,0.6)', 1.6); path(function () { X.moveTo(x - 3.3, y + 1); X.quadraticCurveTo(x, y + 7, x + 3.3, y + 1); }, null, 'rgba(90,16,8,0.55)', 1.1); } }
        path(EGG, null, 'rgba(255,220,120,0.45)', 3);
      });
      path(EGG, null, INK, 2.4);
      oval(-7, -11, 2.4, 4.6, 'rgba(255,255,255,0.6)', null, 0, 0.4);
    });
    circ(13, 18, 1.4, '#ffb050', null); circ(52, 24, 1.2, '#ffd070', null); circ(47, 56, 1, '#ff8a3a', null);
  };

  // seed: an acorn on an oak leaf
  DRAW.seed = function () {
    at(36, 30, -0.75, function () {
      const leaf = function () {
        X.moveTo(-19, 0);
        [[-12, 6], [-4, 8.5], [4, 8], [12, 6]].forEach(function (l) { X.quadraticCurveTo(l[0] - 3.5, -l[1] - 1, l[0] + 0.5, -l[1]); X.quadraticCurveTo(l[0] + 4, -l[1] + 1.5, l[0] + 4, -2.6); });
        X.quadraticCurveTo(20, -3, 22, 0); X.quadraticCurveTo(20, 3, 16, 2.6);
        [[12, 6], [4, 8], [-4, 8.5], [-12, 6]].forEach(function (l) { X.quadraticCurveTo(l[0] + 4, l[1] - 1.5, l[0] + 0.5, l[1]); X.quadraticCurveTo(l[0] - 3.5, l[1] + 1, l[0] - 4, 2.6); });
        X.closePath();
      };
      path(leaf, lin(-19, -8, 20, 8, ['#a8e070', '#5a9a3a', '#2f6a24']), INK, 1.8);
      line([-23, 0, 18, 0], '#2a5a1c', 1.2);
      [-12, -4, 4, 12].forEach(function (x) { line([x - 2.5, 0, x + 0.5, -5.5], 'rgba(30,70,20,0.7)', 0.9); line([x - 2.5, 0, x + 0.5, 5.5], 'rgba(30,70,20,0.7)', 0.9); });
      line([-23, 0, -19, 0], INK, 2.6); line([-23, 0, -19, 0], '#6a5a2a', 1.2);
    });
    at(28, 38, 0.25, function () {
      path(function () { X.moveTo(-10.5, -4); X.bezierCurveTo(-11.5, 8, -5, 16, 0, 19); X.bezierCurveTo(5, 16, 11.5, 8, 10.5, -4); X.closePath(); }, lin(-10, -4, 10, 18, ['#f0b868', '#b0702e', '#6a3c16']), INK, 2.2);
      path(function () { X.moveTo(-6.5, 0); X.quadraticCurveTo(-7, 8, -3, 13); }, null, 'rgba(255,255,255,0.5)', 1.6);
      const cap = function () { X.moveTo(-13, -3); X.quadraticCurveTo(-13, -15, 0, -15); X.quadraticCurveTo(13, -15, 13, -3); X.quadraticCurveTo(0, 1, -13, -3); X.closePath(); };
      path(cap, lin(-13, -15, 13, -2, ['#c89a5a', '#8a6232', '#5a3c1a']), null);
      clip(cap, function () { for (let r = 0; r < 4; r++) for (let k = -4; k <= 4; k++) { const x = k * 3.4 + (r % 2) * 1.7, y = -13 + r * 3.2; path(function () { X.moveTo(x - 1.7, y); X.quadraticCurveTo(x, y + 2.6, x + 1.7, y); }, null, 'rgba(60,36,14,0.75)', 0.9); } });
      path(cap, null, INK, 2.2);
      line([0.5, -14.5, 2.5, -20], INK, 3.4); line([0.5, -14.5, 2.5, -20], '#7a5a30', 1.8);
    });
  };

  // claw: a jade mantis scythe, a great gold-red lion's claw
  DRAW.claw = function (o) {
    if (o.v === 'scythe') {
      // a jade scythe-claw: a polished hooked blade, toothed along its inner edge, bound in gold
      glow(32, 30, 23, 'rgba(120,230,150,0.32)');
      at(31, 35, 0, function () {
        const rb = ribbon(bez([-9, 23], [-16, -6], [2, -31], [20, -11]), function (t) { return 13 * Math.pow(1 - t, 0.85) + 0.4; }, 36);
        for (let i = 6; i < 32; i += 3) {
          const p = rb.Z[i], c = rb.C[i], dx = p[0] - c[0], dy = p[1] - c[1], d = Math.hypot(dx, dy) || 1, q = rb.Z[i - 2], L = i < 20 ? 5.2 : 3.8;
          poly([q[0], q[1], p[0], p[1], p[0] + dx / d * L + (q[0] - p[0]) * 0.9, p[1] + dy / d * L + (q[1] - p[1]) * 0.9], '#dcffe8', INK, 1.1);
        }
        path(rb.shape, lin(-14, 20, 18, -22, ['#1f6a3a', '#4cb06a', '#9ae8b4']), null);
        clip(rb.shape, function () {
          trace(rb.Z, '#c8f8d8', 5); trace(rb.A, '#174a28', 3.4);
          trace(rb.A.map(function (a, i) { const c = rb.C[i]; return [a[0] * 0.55 + c[0] * 0.45, a[1] * 0.55 + c[1] * 0.45]; }).slice(3, 30), 'rgba(255,255,255,0.55)', 1.5);
        });
        path(rb.shape, null, INK, 2.3);
        const b0 = rb.A[1], b1 = rb.Z[1];
        line([b0[0], b0[1], b1[0], b1[1]], INK, 7.2); line([b0[0], b0[1], b1[0], b1[1]], '#e8c060', 4.6);
        line([b0[0] * 0.8 + b1[0] * 0.2, b0[1] * 0.8 + b1[1] * 0.2 - 1, b0[0] * 0.2 + b1[0] * 0.8, b0[1] * 0.2 + b1[1] * 0.8 - 1], 'rgba(255,250,210,0.7)', 1);
      });
      star(50, 46, 2.2, '#e0ffe8');
      return;
    }
    // the lion's claw: a great hooked talon, gold shading to red, rising from a tuft of tawny fur
    glow(32, 32, 24, 'rgba(255,140,60,0.35)');
    at(31, 33, 0, function () {
      const rb = ribbon(bez([-11, 15], [-17, -13], [10, -27], [20, -3]), function (t) { return 20 * Math.pow(1 - t, 0.7) + 0.4; }, 40);
      path(rb.shape, lin(-12, 14, 20, -8, ['#b02e1c', '#e06a28', '#ffc24a', '#fff0c4']), null);
      clip(rb.shape, function () {
        trace(rb.A.slice(4, 34), 'rgba(255,255,255,0.5)', 2.6);
        trace(rb.Z, 'rgba(110,16,8,0.55)', 4);
        for (let i = 3; i < 16; i += 3) trace([rb.A[i], rb.Z[i]], 'rgba(120,34,10,0.35)', 1.1);
      });
      path(rb.shape, null, INK, 2.4);
      const fur = function (x, y, a, l) { const c = Math.cos(a), s = Math.sin(a); const f = ribbon(bez([x, y], [x + c * l * 0.4 - s * 2, y + s * l * 0.4 + c * 2], [x + c * l * 0.75 + s * 2, y + s * l * 0.75 - c * 2], [x + c * l, y + s * l]), function (t) { return 6 * (1 - t) + 0.4; }, 12); path(f.shape, lin(x, y, x + c * l, y + s * l, ['#f0c070', '#b07830', '#6a4416']), INK, 1.4); };
      [[-2, 12, 0.9, 10], [-16, 12, 2.3, 10], [-4.5, 14, 1.25, 11], [-13.5, 14, 1.95, 11], [-7, 15, 1.5, 12], [-10.5, 15, 1.75, 12]].forEach(function (f) { fur(f[0], f[1], f[2], f[3]); });
      oval(-9, 12.8, 9, 4.6, lin(-17, 9, 0, 17, ['#f4c878', '#b07830']), INK, 1.6, -0.12);
      [[-14, 12], [-10, 14.5], [-6, 13.5], [-3, 11]].forEach(function (p) { line([p[0], p[1] - 1.5, p[0] - 0.6, p[1] + 2], 'rgba(110,64,20,0.7)', 1); });
      path(function () { X.moveTo(-15, 11.4); X.quadraticCurveTo(-10, 9.6, -4, 10.6); }, null, 'rgba(255,236,190,0.75)', 1.2);
    });
  };

  // crystal: a cluster of violet shards on a stone
  function prism(x, y, len, w, a) {
    at(x, y, a, function () {
      const tip = -len, sh = w * 1.5;
      poly([-w, 0, -w, tip + sh, 0, tip, w, tip + sh, w, 0], lin(-w, 0, w, 0, ['#f4eeff', '#c8b4f8', '#8a6ad8']), INK, 2);
      poly([0, 0, 0, tip, w, tip + sh, w, 0], 'rgba(60,30,120,0.28)', null);
      line([0, -1, 0, tip + 1], 'rgba(255,255,255,0.7)', 1.1);
      line([-w + 1.6, -2, -w + 1.6, tip + sh + 1], 'rgba(255,255,255,0.55)', 1.2);
    });
  }
  DRAW.crystal = function () {
    glow(32, 30, 24, 'rgba(190,160,255,0.5)');
    path(function () { X.moveTo(11, 52); X.quadraticCurveTo(13, 44, 22, 45); X.quadraticCurveTo(30, 41, 40, 44); X.quadraticCurveTo(51, 43, 53, 52); X.quadraticCurveTo(52, 57, 44, 57); X.lineTo(19, 57); X.quadraticCurveTo(11, 57, 11, 52); X.closePath(); }, lin(11, 42, 53, 57, ['#9a96a2', '#5a5662', '#34303a']), INK, 2.2);
    prism(21, 49, 22, 5.4, -0.42); prism(44, 49, 24, 5.8, 0.38);
    prism(32, 51, 41, 7.4, 0.02);
    prism(24.5, 53, 12, 3.8, -0.85); prism(41, 53, 11, 3.6, 0.9);
    star(30, 17, 3.6, '#ffffff'); star(49, 25, 2.2, '#f0e8ff'); star(14, 30, 2, '#f0e8ff');
  };

  // horn: a spiral pearl horn, a curled ram's horn with a lightning glyph
  DRAW.horn = function (o) {
    if (o.v === 'spiral') {
      glow(32, 33, 24, 'rgba(220,230,255,0.45)');
      at(32, 34, 0.68, function () {
        const rb = ribbon(function (t) { return [1.6 * Math.sin(PI * t), 26 - 54 * t]; }, function (t) { return 15 * Math.pow(1 - t, 0.9) + 0.5; }, 44);
        path(rb.shape, lin(-7.5, 0, 7.5, 0, ['#ffffff', '#eef0fb', '#aab2d6']), null);
        clip(rb.shape, function () {
          X.fillStyle = lin(0, 26, 0, -28, [[0, 'rgba(255,190,225,0.35)'], [0.45, 'rgba(180,215,255,0.35)'], [0.8, 'rgba(220,255,240,0.25)'], [1, 'rgba(255,255,255,0)']]); X.fillRect(-9, -29, 18, 58);
          for (let i = 3; i < 41; i += 3.5) { const j = Math.round(i); trace([rb.A[j], rb.Z[Math.min(44, j + 3)]], 'rgba(96,104,160,0.7)', 1.5); trace([rb.A[j + 1], rb.Z[Math.min(44, j + 4)]], 'rgba(255,255,255,0.9)', 0.9); }
          trace(rb.A.slice(2, 40), 'rgba(255,255,255,0.7)', 1.6);
        });
        path(rb.shape, null, INK, 2.3);
        trace([rb.A[1], rb.Z[1]], INK, 6.6); trace([rb.A[1], rb.Z[1]], '#e8c060', 4.2);
        circ(rb.C[1][0], rb.C[1][1], 1.5, '#5aa8ff', INK, 0.8);
        star(0, -31, 4, '#ffffff');
      });
      star(14, 18, 2.2, '#eef4ff'); star(50, 50, 1.8, '#eef4ff');
      return;
    }
    // a ram's horn: a heavy ridged curl rising from a storm-cloud of fleece, a lightning glyph burnt into it
    const cx = 35, cy = 35, th0 = -2.75, r0 = 15.5, r1 = 4.6;
    const P = function (t) { const th = th0 + t * TAU * 1.12, r = r0 + (r1 - r0) * Math.pow(t, 0.9); return [cx + Math.cos(th) * r, cy + Math.sin(th) * r]; };
    const W = function (t) { return 14.5 * Math.pow(1 - t, 0.7) + 1; };
    const rb = ribbon(P, W, 64);
    path(rb.shape, lin(14, 12, 54, 56, ['#eceff5', '#a2aabd', '#545c70']), null);
    clip(rb.shape, function () {
      for (let i = 3; i < 62; i += 2.5) { const j = Math.round(i); trace([rb.A[j], rb.Z[j]], 'rgba(34,40,56,0.6)', 1.3); trace([rb.A[j + 1], rb.Z[j + 1]], 'rgba(255,255,255,0.45)', 1); }
      trace(rb.A.slice(0, 44), 'rgba(255,255,255,0.55)', 2.6);
      trace(rb.Z.slice(0, 50), 'rgba(20,24,36,0.4)', 3);
    });
    path(rb.shape, null, INK, 2.3);
    const b = rb.C[15], b2 = rb.C[17];
    glow(b[0], b[1], 10, 'rgba(255,224,96,0.65)');
    bolt(b[0], b[1], 0.44, Math.atan2(b2[1] - b[1], b2[0] - b[0]) - PI / 2, '#ffe060');
    // the fleece round the root
    const puffs = [[11, 25, 5.4], [16.5, 20.5, 5.8], [12.5, 31.5, 4.6], [22, 18, 4.4], [17.5, 28, 4.4]];
    const cloud = function () { puffs.forEach(function (p) { X.moveTo(p[0] + p[2], p[1]); X.arc(p[0], p[1], p[2], 0, TAU); }); };
    puffs.forEach(function (p) { circ(p[0], p[1], p[2] + 1.1, INK, null); });
    path(cloud, lin(8, 14, 22, 36, ['#ffffff', '#dfe4ee', '#9aa4b8']), null);
    clip(cloud, function () { puffs.forEach(function (p) { path(function () { X.arc(p[0] + 0.8, p[1] + 1.2, p[2], 0.15 * PI, 0.85 * PI); }, null, 'rgba(90,100,130,0.45)', 1.4); }); });
    circ(13.5, 22.5, 1.4, 'rgba(255,255,255,0.9)', null);
    line([7, 38, 10, 41.5, 8, 42.5, 11, 47], '#ffe060', 1.6);
    star(55, 13, 2.2, '#fff4b0'); star(52, 56, 1.8, '#fff4b0');
  };

  // cocoon: violet silk on a twig with a glowing seam; pale-green silk under the moon
  DRAW.cocoon = function (o) {
    const shell = function () { X.moveTo(0, -21); X.bezierCurveTo(10, -18, 12, 6, 6, 17); X.quadraticCurveTo(2, 23, 0, 24); X.quadraticCurveTo(-2, 23, -6, 17); X.bezierCurveTo(-12, 6, -10, -18, 0, -21); X.closePath(); };
    if (o.v === 'luna') {
      glow(20, 17, 14, 'rgba(230,255,240,0.5)');
      crescent(20, 17, 8.5, -0.9, lin(12, 9, 28, 25, ['#ffffff', '#cfe8dc']));
      line([32, 0, 32, 14], 'rgba(230,255,240,0.85)', 1.1);
    } else {
      line([9, 10, 55, 7], INK, 5); line([9, 10, 55, 7], '#6a4628', 3);
      oval(48, 4.5, 4, 1.8, '#6a8a3a', INK, 1, -0.5);
      line([29, 9, 31.5, 14], 'rgba(230,210,255,0.8)', 0.9); line([36, 8.5, 32.5, 14], 'rgba(230,210,255,0.8)', 0.9);
    }
    glow(32, 36, 21, rgba(o.seam, 0.4));
    at(32, 36, o.v === 'luna' ? 0.12 : -0.1, function () {
      path(shell, rad(0, 0, 24, [o.a, o.b, o.d], -4, -8), null);
      clip(shell, function () {
        for (let k = -6; k <= 6; k++) { line([-14, k * 4 - 6, 14, k * 4 + 2], rgba(o.a, 0.4), 1); line([-14, k * 4 + 2, 14, k * 4 - 6], rgba(o.d, 0.32), 0.9); }
        glow(1, 0, 10, rgba(o.seam, 0.85));
        path(function () { X.moveTo(1, -13); X.quadraticCurveTo(4.2, 0, 1, 13); X.quadraticCurveTo(-1.6, 0, 1, -13); X.closePath(); }, o.seam, null);
      });
      path(shell, null, INK, 2.2);
      path(function () { X.moveTo(1, -13); X.quadraticCurveTo(-1.6, 0, 1, 13); }, null, rgba(o.d, 0.8), 1);
      path(function () { X.moveTo(-5, -14); X.quadraticCurveTo(-8, -4, -6, 6); }, null, 'rgba(255,255,255,0.45)', 1.6);
      rr(-3, -23, 6, 3.4, 1.2, rgba(o.a, 1), INK, 1.1);
    });
    if (o.v === 'luna') { star(48, 22, 2.4, '#ffffff'); star(46, 50, 1.8, '#e8fff0'); }
  };

  // stinger: the tip of a scorpion's tail, two segments, the venom bulb and its curved barb
  DRAW.stinger = function () {
    glow(34, 32, 25, 'rgba(255,90,60,0.32)');
    const seg = function (x, y, a, w, h) {
      at(x, y, a, function () {
        rr(-w / 2, -h / 2, w, h, h / 2.4, lin(0, -h / 2, 0, h / 2, ['#ff7a4a', '#b8321e', '#4e100a']), INK, 2);
        rr(-w / 2 + 0.8, -h / 2 + 0.9, 2.8, h - 1.8, 1.2, '#22100e', null);
        line([-w / 2 + 4.5, -h / 2 + 2.2, w / 2 - 2.5, -h / 2 + 2.2], 'rgba(255,214,186,0.6)', 1.3);
      });
    };
    seg(14.5, 52, -1.2, 11, 10); seg(18.5, 41.5, -1.25, 11.5, 10.5); seg(24.5, 31, -0.95, 12, 11);
    // the barb hooks down from the bulb
    const rb = ribbon(bez([42, 19], [54, 13], [60, 30], [51, 41]), function (t) { return 9 * Math.pow(1 - t, 0.8) + 0.3; }, 30);
    path(rb.shape, lin(44, 14, 54, 40, ['#5e4c56', '#140e16']), INK, 2.1);
    trace(rb.A.slice(3, 22), 'rgba(255,140,120,0.6)', 1.2);
    // the venom bulb, studded with thorns
    [[33, 13, -1.9], [40, 11.5, -1.3], [31, 32, 2.1], [39, 33.5, 1.6]].forEach(function (s) { at(s[0], s[1], s[2], function () { poly([-1.8, 0, 0, -4.6, 1.8, 0], '#2a1a1e', INK, 1); }); });
    oval(36, 23, 12, 9.5, rad(36, 23, 13, ['#ffa070', '#cc4428', '#5a1410'], 32, 18.5), INK, 2.3, -0.42);
    line([27.5, 26, 30, 19, 35, 14.5], 'rgba(40,8,8,0.6)', 1.4);
    path(function () { X.ellipse(36, 23, 8.4, 5.6, -0.42, PI * 1.08, PI * 1.55); }, null, 'rgba(255,220,190,0.7)', 1.8);
    path(function () { X.moveTo(51, 41.5); X.quadraticCurveTo(54, 46, 51, 48); X.quadraticCurveTo(48, 46, 51, 41.5); X.closePath(); }, '#d8ff6a', INK, 1.1);
  };

  // ring: a gold bangle, a snake biting round in a loop, its eyes teal
  DRAW.ring = function () {
    glow(32, 34, 24, 'rgba(255,200,90,0.3)');
    at(32, 35, -0.2, function () {
      const rx = 20, ry = 12.5, w = 7.2;
      const band = function (a0, a1) { return function () { X.ellipse(0, 0, rx, ry, 0, a0, a1); }; };
      path(band(PI, TAU), null, INK, w + 2.6); path(band(PI, TAU), null, lin(0, -ry - 4, 0, -ry + 4, ['#8a5a10', '#d8a030']), w);
      for (let k = 1; k < 12; k++) { const a = PI + k * PI / 12, x = Math.cos(a) * rx, y = Math.sin(a) * ry; circ(x, y + 1, 0.9, 'rgba(90,50,6,0.55)', null); }
      path(band(0, PI), null, INK, w + 2.6); path(band(0, PI), null, lin(-rx, 0, rx, ry, ['#fff0b0', '#f0b840', '#9a6410']), w);
      for (let k = 1; k < 12; k++) { const a = k * PI / 12, x = Math.cos(a) * rx, y = Math.sin(a) * ry, tx = -Math.sin(a) * rx, ty = Math.cos(a) * ry, d = Math.hypot(tx, ty); line([x - tx / d * 1.6, y - ty / d * 1.6 - 2.2, x, y, x - tx / d * 1.6, y - ty / d * 1.6 + 2.2], 'rgba(110,64,6,0.6)', 1); }
      path(function () { X.ellipse(0, 0, rx, ry - 2.4, 0, 0.15 * PI, 0.85 * PI); }, null, 'rgba(255,255,255,0.5)', 1.2);
      const tl = ribbon(bez([-17, 6.5], [-21, 12], [-26, 6], [-24, 1]), function (t) { return 6 * (1 - t) + 0.6; }, 16);
      path(tl.shape, lin(-26, 0, -17, 10, ['#fff0b0', '#c8901c']), INK, 1.6);
      at(-12, 10.6, 0.48, function () {
        path(function () { X.moveTo(-6, -4.2); X.quadraticCurveTo(2, -7.5, 9.5, -1.2); X.quadraticCurveTo(10.6, 0, 9.5, 1.2); X.quadraticCurveTo(2, 7.5, -6, 4.2); X.closePath(); }, lin(-6, -6, 9, 6, ['#fff4c0', '#f0b840', '#a86a10']), INK, 1.8);
        line([-3, 0, 6, 0], 'rgba(110,64,6,0.6)', 1.1);
        [-1, 1].forEach(function (s) { circ(3.2, s * 2.6, 1.7, rad(3.2, s * 2.6, 1.8, ['#c8fff4', '#2ad8c0', '#0a6a60'], 2.6, s * 2.6 - 0.6), INK, 0.8); });
        line([10, 0, 12.6, 0], '#d8202e', 0.9); line([12.6, 0, 13.8, -1, 12.6, 0, 13.8, 1], '#d8202e', 0.7);
      });
    });
  };

  // mask: a stone face crowned with snake locks
  DRAW.mask = function () {
    glow(32, 30, 24, 'rgba(140,220,110,0.3)');
    at(32, 35, 0, function () {
      [[-PI * 0.97, 1], [-PI * 0.8, -1], [-PI * 0.63, 1], [-PI / 2, -1], [-PI * 0.37, 1], [-PI * 0.2, -1], [-PI * 0.03, 1]].forEach(function (L) {
        const a = L[0], s = L[1], c = Math.cos(a), n = Math.sin(a), px = -n, py = c;
        const P = bez([c * 8, n * 8 - 3], [c * 15 + px * 5 * s, n * 15 - 3 + py * 5 * s], [c * 19 - px * 5 * s, n * 19 - 3 - py * 5 * s], [c * 24, n * 24 - 3]);
        const rb = ribbon(P, function (t) { return 4.8 - 2.2 * t; }, 18);
        path(rb.shape, lin(c * 8, n * 8, c * 24, n * 24, ['#3a6a2a', '#8ac060']), INK, 1.5);
        const e = P(1), e0 = P(0.92);
        at(e[0], e[1], Math.atan2(e[1] - e0[1], e[0] - e0[0]), function () { oval(0.6, 0, 3.6, 2.7, '#8ac060', INK, 1.3); circ(1.8, -1, 0.7, '#ffe060', null); });
      });
      const face = function () { X.moveTo(0, -17); X.bezierCurveTo(10, -17, 14, -7, 13.5, 1); X.bezierCurveTo(13, 11, 7, 19, 0, 20); X.bezierCurveTo(-7, 19, -13, 11, -13.5, 1); X.bezierCurveTo(-14, -7, -10, -17, 0, -17); X.closePath(); };
      path(face, rad(0, -2, 22, ['#f0ead8', '#c8c0a8', '#8a8270'], -4, -6), INK, 2.4);
      path(function () { X.moveTo(-11, -3); X.quadraticCurveTo(-6, -8, -1, -4); X.moveTo(11, -3); X.quadraticCurveTo(6, -8, 1, -4); }, null, '#6a6250', 1.6);
      [-1, 1].forEach(function (s) { path(function () { X.moveTo(s * 10, -1); X.quadraticCurveTo(s * 6, -5, s * 2.5, -1.5); X.quadraticCurveTo(s * 6, 2, s * 10, -1); X.closePath(); }, '#1a1610', INK, 1.2); circ(s * 6, -1.5, 1.2, '#8aff6a', null); });
      path(function () { X.moveTo(0, -3); X.quadraticCurveTo(-1.5, 4, -2.6, 7); X.quadraticCurveTo(0, 8.6, 2.6, 7); }, null, '#6a6250', 1.4);
      path(function () { X.moveTo(-5, 12); X.quadraticCurveTo(0, 10, 5, 12); X.quadraticCurveTo(0, 14.5, -5, 12); X.closePath(); }, '#9a9078', '#5a5444', 1.2);
      line([6, -16, 4, -11, 6, -7], 'rgba(60,54,44,0.6)', 1); line([-12, 6, -9, 8, -9.5, 12], 'rgba(60,54,44,0.6)', 1);
    });
  };

  // lamp: a brass oil lamp, a curl of blue smoke rising from its spout
  DRAW.lamp = function () {
    glow(46, 16, 18, 'rgba(110,160,255,0.45)');
    at(30, 40, -0.05, function () {
      const brass = lin(-18, -10, 18, 12, ['#fff0b0', '#e8b040', '#8a5a10']);
      const hd = function () { X.moveTo(-15, -2); X.bezierCurveTo(-27, -7, -27, 10, -14, 6); };
      path(hd, null, INK, 6); path(hd, null, '#c8901c', 3.2);
      path(function () { X.moveTo(-7, 7); X.lineTo(7, 7); X.lineTo(10, 14); X.quadraticCurveTo(0, 16, -10, 14); X.closePath(); }, brass, INK, 2);
      path(function () { X.moveTo(-18, 0); X.quadraticCurveTo(-18, 10, -2, 10); X.quadraticCurveTo(10, 10, 16, 3); X.lineTo(27, -8); X.quadraticCurveTo(29, -10, 28, -11.5); X.lineTo(25, -9.5); X.quadraticCurveTo(16, -3, 8, -3); X.lineTo(-12, -3); X.quadraticCurveTo(-18, -3, -18, 0); X.closePath(); }, brass, INK, 2.2);
      path(function () { X.moveTo(-10, -3.5); X.quadraticCurveTo(-9, -12, -2, -12); X.quadraticCurveTo(5, -12, 6, -3.5); X.closePath(); }, brass, INK, 2);
      oval(-2, -3.2, 10, 2.2, lin(-12, 0, 8, 0, ['#ffe08a', '#a8700e']), INK, 1.5);
      circ(-2, -14, 2.4, brass, INK, 1.5);
      path(function () { X.moveTo(-15, 4); X.quadraticCurveTo(-2, 9, 12, 4); }, null, 'rgba(120,70,10,0.6)', 1.2);
      path(function () { X.moveTo(-14, 1); X.quadraticCurveTo(-10, 6, -3, 7); }, null, 'rgba(255,255,255,0.6)', 1.6);
      circ(-2, 3.5, 1.8, rad(-2, 3.5, 2, ['#bfe0ff', '#3a6ad8'], -2.6, 2.8), INK, 0.9);
    }, 0.86);
    const sm = function () { X.moveTo(53, 29); X.bezierCurveTo(57, 21, 47, 20, 47, 14); X.bezierCurveTo(47, 7, 56, 7, 54, 3); };
    path(sm, null, 'rgba(90,140,240,0.55)', 6); path(sm, null, 'rgba(160,200,255,0.8)', 3); path(sm, null, '#eaf4ff', 1.1);
    const sm2 = function () { X.moveTo(48, 15); X.quadraticCurveTo(40, 12, 42, 6); }; path(sm2, null, 'rgba(160,200,255,0.7)', 2.6);
    bolt(41, 12, 0.22, 0.3, '#ffe060');
  };

  // runestone: a sandstone tablet, a winged sun carved and glowing on it
  DRAW.runestone = function () {
    glow(32, 26, 18, 'rgba(255,210,96,0.45)');
    at(32, 34, -0.07, function () {
      const tab = function () { X.moveTo(-16, 21); X.lineTo(-16.5, -7); X.bezierCurveTo(-16.5, -18, -9, -24, 0, -24); X.bezierCurveTo(9, -24, 16.5, -18, 16.5, -7); X.lineTo(16, 21); X.closePath(); };
      rr(-20, 19, 40, 6.5, 1.5, lin(0, 19, 0, 26, ['#d8b078', '#7a5a30']), INK, 2);
      path(tab, lin(-16, -24, 16, 21, ['#fbe8b8', '#e0b878', '#a87a44']), INK, 2.4);
      clip(tab, function () {
        path(function () { X.moveTo(-12.5, 21); X.lineTo(-13, -6); X.bezierCurveTo(-13, -15, -7, -20.5, 0, -20.5); X.bezierCurveTo(7, -20.5, 13, -15, 13, -6); X.lineTo(12.5, 21); }, null, 'rgba(110,70,30,0.55)', 1.2);
        for (let k = -6; k <= 6; k++) rr(k * 2.2 - 1.1, 8, 2.2, 7, 0, k % 2 ? '#3a5ac8' : '#e8c070', null);
        line([-14, 8, 14, 8], 'rgba(80,50,20,0.7)', 1); line([-14, 15, 14, 15], 'rgba(80,50,20,0.7)', 1);
        [[-9, 18], [6, -18], [10, 3], [-10, -2], [3, 19]].forEach(function (p) { circ(p[0], p[1], 0.7, 'rgba(120,80,40,0.5)', null); });
        X.fillStyle = lin(0, 0, 17, 0, ['rgba(0,0,0,0)', 'rgba(60,30,10,0.25)']); X.fillRect(0, -25, 18, 48);
      });
      [-1, 1].forEach(function (s) {
        const wing = function () { X.moveTo(s * 5.5, -9.5); X.quadraticCurveTo(s * 9, -16.5, s * 15.2, -14.5); X.quadraticCurveTo(s * 12.6, -12, s * 14.6, -9.5); X.quadraticCurveTo(s * 11, -9, s * 12.2, -6); X.quadraticCurveTo(s * 8, -6, s * 5.5, -5.5); X.closePath(); };
        path(wing, lin(s * 4, -15, s * 15, -5, ['#ffe9a0', '#d8a030']), 'rgba(90,50,10,0.9)', 1.2);
        line([s * 7, -10.6, s * 13, -12.6], '#3a5ac8', 1.3); line([s * 7, -7.9, s * 11.6, -8.8], '#3a5ac8', 1.2);
      });
      glow(0, -8, 12, 'rgba(255,220,110,0.95)');
      for (let i = 0; i < 12; i++) { const a = i * TAU / 12 + PI / 12; if (Math.abs(Math.sin(a)) > 0.45 || Math.cos(a) * Math.cos(a) < 0.2) line([Math.cos(a) * 7.6, -8 + Math.sin(a) * 7.6, Math.cos(a) * 10.4, -8 + Math.sin(a) * 10.4], '#ffd060', 1.5); }
      circ(0, -8, 6, rad(0, -8, 6.2, ['#fffbe0', '#ffd060', '#e8901c'], -1.8, -9.8), 'rgba(90,50,10,0.95)', 1.5);
      circ(0, -8, 2.2, '#fff8d0', null);
      line([-16.5, -2, -14.5, -1, -16.3, 1.5], INK, 1.2); line([16.3, 10, 14.6, 11.5, 16.1, 13], INK, 1.2);
    });
  };

  // ---- which token calls which creature
  const TOKENS = {
    salamander:   { k: 'ember', v: 'coal' },
    quillowl:     { k: 'feather', v: 'owl', tilt: 0.55, bend: 2.5, wl: 12.5, wr: 9.5, tip: 0.45, nl: 0.5, nr: 0.66, a: '#e2bc84', b: '#9a6c3a', bar: '#5a3a20', shaft: '#f2e2c0' },
    glimwisp:     { k: 'gem', v: 'spark', c: ['#f4fcff', '#cfeeff', '#9fd8ff', '#6cb4ec', '#3f88cc'] },
    tortoise:     { k: 'shell', v: 'scute' },
    jelly:        { k: 'pearl', v: 'teal', a: '#f2fffc', b: '#5fe0d0', d: '#17706c' },
    moonfox:      { k: 'fang', v: 'moon' },
    basilisk:     { k: 'scale', v: 'keel' },
    cobra:        { k: 'egg', v: 'speckled' },
    undine:       { k: 'shell', v: 'conch' },
    scarab:       { k: 'gem', v: 'scarab' },
    lark:         { k: 'feather', v: 'lark', tilt: 0.5, bend: -2, wl: 9, wr: 7, tip: 0.3, nl: 0.62, a: '#fff0a8', b: '#e0a028', c: '#f0907a', shaft: '#fff6d8' },
    bramblestag:  { k: 'seed' },
    mantis:       { k: 'claw', v: 'scythe' },
    stormhawk:    { k: 'feather', v: 'hawk', tilt: 0.62, bend: 3.5, wl: 9.5, wr: 6.5, tip: 0.22, nr: 0.55, a: '#a8bce0', b: '#4a5c8c', bar: '#34446a', shaft: '#e8f0ff' },
    duskmoth:     { k: 'cocoon', v: 'dusk', a: '#c8aae8', b: '#7a5aa0', d: '#3a2858', seam: '#ffd98a' },
    crystalgolem: { k: 'crystal' },
    unicorn:      { k: 'horn', v: 'spiral' },
    thunderram:   { k: 'horn', v: 'ram' },
    panther:      { k: 'gem', v: 'cateye' },
    manticore:    { k: 'stinger' },
    medusa:       { k: 'pearl', v: 'black' },
    ironhorn:     { k: 'scale', v: 'shard' },
    kirin:        { k: 'scale', v: 'flame' },
    ninetail:     { k: 'ember', v: 'foxfire' },
    naga:         { k: 'ring' },
    gorgon:       { k: 'mask' },
    stormdjinn:   { k: 'lamp' },
    lunamoth:     { k: 'cocoon', v: 'luna', a: '#f4fff6', b: '#b8f0c8', d: '#5aa87a', seam: '#ffffff' },
    chimera:      { k: 'claw', v: 'lion' },
    dragonturtle: { k: 'egg', v: 'dragon' },
    ifrit:        { k: 'ember', v: 'brimstone' },
    sunsphinx:    { k: 'runestone' },
    starserpent:  { k: 'gem', v: 'orb' },
    worldturtle:  { k: 'shell', v: 'world' },
    simurgh:      { k: 'feather', v: 'eye', a: '#e8c060', b: '#2aa8a0', c: '#c83a4a' },
    hydra:        { k: 'fang', v: 'five' },
  };

  function draw(id) {
    const o = TOKENS[id], u = G.UNITS && G.UNITS[id];
    aura((u && u.tier) || 1);
    DRAW[o.k](o);
  }
  function icon(id, px) {
    if (!TOKENS[id] || !G.ItemArt || !G.ItemArt.bake) return '';
    return G.ItemArt.bake('sum:' + id, px, function () { brushes(); try { draw(id); } finally { X = null; } });
  }
  // DRAW, TOKENS and lib: for the tokens drawn in other files (js/sumart2.js...). lib's brushes paint on the token
  // being baked, so they are only to be used from inside a DRAW function.
  G.SumArt = {
    DRAW: DRAW, TOKENS: TOKENS,
    lib: { INK: INK, ctx: function () { return X; }, rgba: rgba, stops: stops, lin: lin, rad: rad, at: at, clip: clip, flat: flat, trace: trace, bez: bez, ribbon: ribbon, rpoly: rpoly, tongue: tongue, bolt: bolt, crescent: crescent },
    has: function (id) { return !!TOKENS[id]; },
    icon: icon,
    img: function (id, px, cls) { const s = icon(id, px); return s ? '<img class="' + (cls || 'iic') + '" alt="" style="width:' + px + 'px;height:' + px + 'px" src="' + s + '">' : ''; },
  };
})(typeof window !== 'undefined' ? window : globalThis);
