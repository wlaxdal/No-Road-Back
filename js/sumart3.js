// NO ROAD BACK - the calling tokens of eighteen more summons (the Epic, Legendary and Ancient ones): a red-hot collar, a cracked
// hand-bell, a pearl in a dragon's claw, a moon pendant, a flame feather, a broken chain... drawn with the brushes of js/sumart.js
(function (root) {
  'use strict';
  const G = root.G;
  if (!G || !G.SumArt || !G.SumArt.lib || !G.ItemArt || !G.ItemArt.lib) return;
  const TAU = Math.PI * 2, PI = Math.PI, INK = '#14121a';
  const DRAW = G.SumArt.DRAW, TOKENS = G.SumArt.TOKENS;
  // the live context and the brushes: fetched as each token is baked, never at load
  let X = null, path, poly, circ, oval, rr, line, glow, star, flame, rgba, lin, rad, at, clip, flat, trace, bez, ribbon, rpoly, tongue, bolt;
  function use() {
    const L = G.ItemArt.lib, S = G.SumArt.lib;
    path = L.path; poly = L.poly; circ = L.circ; oval = L.oval; rr = L.rr; line = L.line; glow = L.glow; star = L.star; flame = L.flame;
    rgba = S.rgba; lin = S.lin; rad = S.rad; at = S.at; clip = S.clip; flat = S.flat; trace = S.trace; bez = S.bez; ribbon = S.ribbon; rpoly = S.rpoly; tongue = S.tongue; bolt = S.bolt;
    X = L.ctx();
  }
  function def(kind, fn) { DRAW[kind] = function (o) { use(); try { fn(o); } finally { X = null; } }; }

  // ---- helpers
  const lerp = function (a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; };
  // a line drawn twice: dark and wide, then its colour inside it
  function cord(f, col, w, edge) { path(f, null, edge || INK, w + 2); path(f, null, col, w); }
  // a tapering horn, spine or talon along a curve: filled, shaded along its far edge, lit along its near one, outlined
  function taper(P, w0, pow, fill, n, lw) {
    const rb = ribbon(P, function (t) { return w0 * Math.pow(1 - t, pow) + 0.4; }, n || 28);
    path(rb.shape, fill, null);
    clip(rb.shape, function () { trace(rb.Z, 'rgba(20,10,30,0.3)', w0 * 0.42); trace(rb.A.slice(2, Math.floor((n || 28) * 0.8)), 'rgba(255,255,255,0.6)', Math.max(1, w0 * 0.16)); });
    path(rb.shape, null, INK, lw || 2.2);
    return rb;
  }
  // a small ring to hang a thing by
  function loop(x, y, r, col) { circ(x, y, r, null, INK, 3.6); circ(x, y, r, null, col || '#f0c860', 1.8); }
  const GOLD = function (x0, y0, x1, y1) { return lin(x0, y0, x1, y1, ['#fff2b4', '#f0bc44', '#a8700e']); };

  // ---- Epic

  // the Molten Hound's collar: a ring of spiked iron, red-hot along its lower edge, a bead of lava dripping from it
  def('b_collar', function () {
    glow(32, 39, 27, 'rgba(255,100,30,0.5)');
    at(32, 33, -0.1, function () {
      const rx = 20.5, ry = 9.5, h = 10.5, top = -h / 2 - 1, bot = h / 2 - 1;
      const spike = function (a, y0, len, hot) {
        const bx = Math.cos(a) * rx, by = y0 + Math.sin(a) * ry, dx = Math.cos(a), dy = Math.sin(a) * 0.62, d = Math.hypot(dx, dy), ux = dx / d, uy = dy / d, w = 3.3;
        poly([bx - uy * w, by + ux * w, bx + ux * len, by + uy * len, bx + uy * w, by - ux * w], lin(bx - uy * w, by + ux * w, bx + uy * w, by - ux * w, hot ? ['#ffe9a0', '#ff8a2a', '#b02c10'] : ['#d4d0dc', '#7c7686', '#3a3440']), INK, 1.6);
      };
      // the far side: its spikes stand up behind the rim
      [1.14, 1.32, 1.5, 1.68, 1.86].forEach(function (k) { spike(k * PI, top, 7.5, false); });
      const body = function () { X.moveTo(-rx, top); X.ellipse(0, top, rx, ry, 0, PI, TAU); X.lineTo(rx, bot); X.ellipse(0, bot, rx, ry, 0, 0, PI); X.closePath(); };
      path(body, lin(0, top - ry, 0, bot + ry, [[0, '#5a5460'], [0.45, '#3a3238'], [0.62, '#7a2416'], [0.82, '#f0561c'], [1, '#ffc24a']]), null);
      clip(body, function () {
        // the heat creeping up through the iron in cracks
        [[-15, 14, -13, 7, -15, 2], [-4, 15, -5, 9, -2, 5], [7, 15, 9, 8, 7, 4], [16, 12, 15, 6, 17, 2]].forEach(function (p) { line(p, 'rgba(255,120,40,0.9)', 2.2); line(p, '#ffe08a', 0.8); });
        path(function () { X.ellipse(0, bot, rx - 1.6, ry - 1.2, 0, 0.1 * PI, 0.9 * PI); }, null, 'rgba(255,240,170,0.75)', 1.6);
      });
      // the hollow of it: the inside of the far wall, lit from below
      const hole = function () { X.ellipse(0, top, rx - 2.6, ry - 2, 0, 0, TAU); };
      path(hole, lin(0, top - ry, 0, top + ry, ['#1a1418', '#3c1a14', '#b03a14']), null);
      path(body, null, INK, 2.4);
      path(hole, null, INK, 1.6);
      path(function () { X.ellipse(0, top, rx - 1.2, ry - 0.9, 0, 1.08 * PI, 1.5 * PI); }, null, 'rgba(255,255,255,0.5)', 1.3);
      // rivets, and the spikes of the near side
      [0.21, 0.4, 0.6, 0.79].forEach(function (k) { const a = k * PI; circ(Math.cos(a) * rx * 0.985, 0.2 + Math.sin(a) * ry, 1.3, '#2a2228', INK, 0.8); });
      [0.02, 0.3, 0.5, 0.7, 0.98].forEach(function (k, i) { spike(k * PI, i === 0 || i === 4 ? -1 : 0.6, i === 2 ? 7 : 8.5, i > 0 && i < 4); });
      // the lava bead
      line([-9.5, 13.6, -9.7, 18.4], '#ff7a2a', 2.8);
      path(function () { X.moveTo(-9.7, 17.4); X.bezierCurveTo(-6.4, 21.4, -7.6, 25.4, -9.9, 25.4); X.bezierCurveTo(-12.4, 25.4, -13.2, 21.4, -9.7, 17.4); X.closePath(); }, rad(-9.8, 22, 4, ['#fff4c0', '#ffa030', '#d03a10'], -10.6, 21), INK, 1.3);
    }, 0.96);
    circ(49, 12, 1.2, '#ffc060', null); circ(15, 14, 1, '#ffd070', null); circ(42, 55, 1.1, '#ff8a3a', null);
  });

  // the Spine Wyvern's quills: three long bone spines, green at their points, bound in a wrap of hide
  def('b_spines', function () {
    glow(32, 30, 23, 'rgba(150,220,110,0.3)');
    at(31, 33, 0.42, function () {
      X.scale(0.9, 0.9);
      const bone = function (x0, x1, y1, c1) {
        const P = bez([x0, 23], [x0 + c1, 6], [x1 - c1 * 0.4, y1 + 16], [x1, y1]);
        const rb = taper(P, 7.6, 0.6, lin(x0, 23, x1, y1, [[0, '#cbb98a'], [0.2, '#f8f2dc'], [0.7, '#f4ecd0'], [0.88, '#9ccc68'], [1, '#3a8a4a']]), 30, 2);
        // barbs near the point
        [21].forEach(function (i, k) { const p = rb.A[i], q = rb.A[i - 3]; poly([p[0], p[1], q[0], q[1], q[0] + (q[0] - rb.C[i - 3][0]) * 2.6 + (q[0] - p[0]) * 0.5, q[1] + (q[1] - rb.C[i - 3][1]) * 2.6 + (q[1] - p[1]) * 0.5], k ? '#5a9a4a' : '#a8c878', INK, 1); });
      };
      bone(-7.5, -16, -21, -3); bone(7.5, 16, -21, 3); bone(0, 0, -29, 0);
      // the hide wrap, lashed with cord, a torn end hanging from it
      const tail = ribbon(bez([7, 13], [15, 14], [13, 22], [18, 27]), function (t) { return 5 - 1.5 * t; }, 12);
      path(tail.shape, lin(8, 12, 18, 27, ['#8a8448', '#4e4a26']), INK, 1.6);
      poly([15.2, 26.4, 17.2, 29.6, 18.2, 26.6, 20.4, 28.8, 20.6, 25.4], '#4e4a26', INK, 1.2);
      const wrap = function () { X.moveTo(-9.5, 6.5); X.quadraticCurveTo(0, 4, 9.5, 6.5); X.lineTo(10.5, 17.5); X.quadraticCurveTo(0, 21, -10.5, 17.5); X.closePath(); };
      path(wrap, lin(-10, 6, 10, 19, ['#a09a58', '#6c6834', '#3e3c1e']), null);
      clip(wrap, function () {
        [[-6, 8], [3, 9.5], [-2, 15], [6, 16], [-8, 13]].forEach(function (p, i) { oval(p[0], p[1], 2.4, 1.5, 'rgba(40,50,20,0.45)', null, 0, i); });
        path(function () { X.moveTo(-9, 8); X.quadraticCurveTo(0, 5.6, 9, 8); }, null, 'rgba(255,250,200,0.4)', 1.4);
      });
      path(wrap, null, INK, 2.1);
      [10, 14.4].forEach(function (y) { cord(function () { X.moveTo(-10.6, y); X.quadraticCurveTo(0, y + 3.2, 10.6, y); }, '#d8b470', 1.5); });
      circ(-1, 14.6, 1.9, rad(-1, 14.6, 2, ['#c8ffb0', '#4aa84a', '#1a4a22'], -1.6, 14), INK, 1);
    });
    star(50, 14, 2.2, '#e6ffd0');
  });

  // the Wailing Shade's bell: a tarnished funeral hand-bell, cracked, a torn strip of shroud wound round it
  def('b_handbell', function () {
    glow(34, 36, 25, 'rgba(150,240,225,0.38)');
    at(31, 31, -0.38, function () {
      // the turned handle
      rr(-2.8, -27, 5.6, 16, 2, lin(-3, 0, 3, 0, ['#8a6a4a', '#4a3020', '#22140c']), INK, 1.9);
      circ(0, -27, 3.7, rad(0, -27, 4, ['#a88a60', '#5a3c24', '#22140c'], -1.2, -28.4), INK, 1.8);
      [-21, -17].forEach(function (y) { line([-3, y, 3, y], INK, 2.6); line([-2.6, y, 2.6, y], '#b0a48a', 1.1); });
      // the clapper under the lip
      line([2, 14, 4, 23], INK, 3); circ(4.4, 24.4, 3.2, rad(4.4, 24.4, 3.4, ['#aab4b4', '#4a5456', '#1c2224'], 3.4, 23.2), INK, 1.6);
      const bell = function () { X.moveTo(-4.6, -12.5); X.bezierCurveTo(-11, -11, -9.5, 6, -19.5, 16); X.quadraticCurveTo(0, 24.5, 19.5, 16); X.bezierCurveTo(9.5, 6, 11, -11, 4.6, -12.5); X.closePath(); };
      path(bell, lin(-17, -4, 18, 10, [[0, '#dfe8e4'], [0.3, '#9aa8a4'], [0.62, '#586664'], [1, '#262e30']]), null);
      clip(bell, function () {
        // verdigris, the rings turned into it, and the mouth of the bell
        [[-8, 6, 5], [9, -2, 4], [3, 14, 4.5]].forEach(function (v) { glow(v[0], v[1], v[2] + 3, 'rgba(90,190,160,0.4)'); });
        [[-7, 15.8], [1, 18.6]].forEach(function () {});
        path(function () { X.moveTo(-17, 12.6); X.quadraticCurveTo(0, 19.6, 17, 12.6); }, null, 'rgba(16,22,24,0.6)', 1.3);
        path(function () { X.moveTo(-8.6, -6.6); X.quadraticCurveTo(0, -4.4, 8.6, -6.6); }, null, 'rgba(16,22,24,0.55)', 1.2);
        path(function () { X.moveTo(-7.5, -9); X.bezierCurveTo(-10.5, -2, -10, 6, -16, 13); }, null, 'rgba(255,255,255,0.6)', 1.8);
        glow(4, 3, 9, 'rgba(160,255,235,0.55)');
      });
      path(bell, null, INK, 2.4);
      // the crack, a cold light in it
      const cr = [3.6, 20.4, 5.2, 13, 2, 8.4, 5.6, 2.4, 3.2, -3.2];
      line(cr, '#0c1416', 3.6); line(cr, '#8af4e0', 1.6); line(cr, '#f0fffb', 0.6);
      line([2, 8.4, -1.6, 6.2], '#0c1416', 2.2); line([2, 8.4, -1.6, 6.2], '#8af4e0', 0.8);
      // the shroud: a band about the waist, its torn end trailing
      const band = function () { X.moveTo(-10.6, -3.4); X.quadraticCurveTo(0, 0.8, 10.4, -4.6); X.lineTo(11.6, 1.8); X.quadraticCurveTo(0, 7.4, -12.4, 3.2); X.closePath(); };
      const end = function () { X.moveTo(9.6, -4.6); X.bezierCurveTo(17, -6.5, 21, 0, 18.5, 7); X.bezierCurveTo(17, 11.5, 20, 15, 23.5, 17); X.lineTo(20.4, 17.6); X.lineTo(21, 21); X.lineTo(17.6, 19); X.lineTo(16.6, 22.6); X.lineTo(14.4, 18.4); X.bezierCurveTo(11.4, 13.4, 13.6, 8.6, 14, 5); X.quadraticCurveTo(14.2, 2.2, 10.8, 1.8); X.closePath(); };
      const linen = lin(-12, -4, 20, 20, ['#f2f0ea', '#c2c0c0', '#84828c']);
      path(end, linen, INK, 1.8);
      clip(end, function () { line([13.5, -3.4, 17.5, 1, 16, 8, 17.4, 15, 19.5, 20], 'rgba(60,58,72,0.45)', 1); });
      path(band, linen, INK, 1.9);
      clip(band, function () { [-7, -2, 3, 8].forEach(function (x) { line([x, -5, x - 1.4, 8], 'rgba(60,58,72,0.35)', 0.9); }); path(function () { X.moveTo(-10, -1.8); X.quadraticCurveTo(0, 2.4, 10.4, -3); }, null, 'rgba(255,255,255,0.6)', 1.1); });
    });
    // its toll, drifting off
    path(function () { X.arc(15, 46, 6.5, 0.6 * PI, 1.15 * PI); }, null, 'rgba(190,255,240,0.75)', 1.4);
    path(function () { X.arc(15, 46, 10.5, 0.62 * PI, 1.1 * PI); }, null, 'rgba(190,255,240,0.45)', 1.2);
    star(51, 13, 2.2, '#dcfff8');
  });

  // the Standing Stone's menhir: a small rough stone, a spiral cut into it and glowing teal
  def('b_menhir', function () {
    glow(32, 30, 24, 'rgba(60,230,210,0.38)');
    at(32, 34, 0.07, function () {
      const pts = [[-12, 23], [-13.5, 6], [-10.5, -12], [-5, -25], [4.5, -26.5], [10.5, -15], [12.5, 2], [13.5, 23]];
      const stone = function () { rpoly(pts, 3.4); };
      path(stone, lin(-13, -22, 14, 22, ['#c2cccc', '#7e8a8e', '#414b52']), null);
      clip(stone, function () {
        poly([-5, -27, 5, -27, 11, -15, 3, -17, -3, -14], 'rgba(255,255,255,0.2)', null);
        poly([3, -17, 11, -15, 13, 2, 14, 24, 6, 24, 7, 2], 'rgba(10,16,26,0.25)', null);
        poly([-14, 6, -10, -12, -7, -10, -9, 8, -8, 24, -13, 24], 'rgba(255,255,255,0.13)', null);
        line([3, -17, 7, 2, 6, 24], 'rgba(255,255,255,0.16)', 1);
        [[-8, 15], [8, 13], [-3, 19], [9, -6], [-9, -5], [5, 19], [-6, -19]].forEach(function (p, i) { circ(p[0], p[1], i % 2 ? 0.8 : 1.1, 'rgba(30,38,44,0.4)', null); });
        line([-13, 1, -9.5, 2.4, -11.5, 6], 'rgba(20,26,32,0.6)', 1); line([13, 12, 9.6, 13.6], 'rgba(20,26,32,0.6)', 1);
        glow(0, -5, 15, 'rgba(60,240,215,0.45)');
      });
      path(stone, null, INK, 2.4);
      // the spiral, and three notches under it
      const sp = []; for (let i = 0; i <= 46; i++) { const t = i / 46, a = 2.2 + t * TAU * 2.3, r = 0.6 + 8.2 * t; sp.push([Math.cos(a) * r * 0.94 - 0.2, -5.5 + Math.sin(a) * r]); }
      trace(sp, 'rgba(8,40,44,0.9)', 3.5); trace(sp, '#36e8d2', 1.9); trace(sp, '#eafffb', 0.7);
      [-5, 0, 5].forEach(function (x, i) { const l = [x - 0.6, 10.5, x + 0.6, 15 - (i % 2) * 1.4]; line(l, 'rgba(8,40,44,0.9)', 2.8); line(l, '#36e8d2', 1.3); });
      // the turf it stands in
      const turf = [[-15, 24, 3.6], [-9.5, 25.5, 3.4], [-3, 26, 3.6], [4, 26, 3.4], [10, 25.5, 3.6], [15.5, 24, 3.2]];
      const sod = function () { turf.forEach(function (m) { X.moveTo(m[0] + m[2], m[1]); X.arc(m[0], m[1], m[2], 0, TAU); }); };
      turf.forEach(function (m) { circ(m[0], m[1], m[2] + 1.1, INK, null); });
      path(sod, lin(0, 21, 0, 29, ['#b6e070', '#5e9a38', '#34642a']), null);
      [[-15, 21.5, -17, 17.5], [-11, 22, -10.5, 18], [11.5, 22, 11.5, 18.5], [15.5, 21.4, 18, 18]].forEach(function (l) { line(l, INK, 2.4); line(l, '#8ac850', 1.1); });
    });
    star(50, 16, 2.4, '#d8fff8'); star(13, 23, 1.8, '#d8fff8');
  });

  // the Pearl Dragonet's pearl: a great pearl hanging in a small dragon's claw of white gold
  def('b_clawpearl', function () {
    const cx = 32, cy = 40, R = 13;
    glow(cx, cy, 25, 'rgba(255,236,250,0.6)');
    const wg = function (x0, y0, x1, y1) { return lin(x0, y0, x1, y1, ['#fffef4', '#f2e4b6', '#b8985a']); };
    // a toe of white gold: knuckled, ending in a dark hooked nail
    const toe = function (P, w, n) {
      const rb = ribbon(P, function (t) { return t < 0.68 ? w * (1 - 0.25 * t) + 0.8 * Math.sin(t * PI * 3) : w * 0.83 * Math.pow((1 - t) / 0.32, 0.8) + 0.3; }, n);
      path(rb.shape, wg(rb.C[0][0] - 5, rb.C[0][1], rb.C[n][0] + 5, rb.C[n][1]), null);
      const k = Math.round(n * 0.68), nail = function () { X.moveTo(rb.A[k][0], rb.A[k][1]); for (let i = k + 1; i <= n; i++) X.lineTo(rb.A[i][0], rb.A[i][1]); for (let i = n; i >= k; i--) X.lineTo(rb.Z[i][0], rb.Z[i][1]); X.closePath(); };
      clip(rb.shape, function () {
        trace(rb.Z, 'rgba(120,90,30,0.45)', w * 0.4);
        [Math.round(n * 0.22), Math.round(n * 0.45)].forEach(function (i) { trace([rb.A[i], rb.Z[i]], 'rgba(120,90,30,0.7)', 1.1); });
        trace(rb.A.slice(1, k), 'rgba(255,255,255,0.8)', 1.3);
      });
      path(nail, lin(rb.C[k][0], rb.C[k][1], rb.C[n][0], rb.C[n][1], ['#e0b860', '#7a4c16', '#2a1806']), null);
      trace(rb.A.slice(k, n - 1), 'rgba(255,240,200,0.75)', 0.9);
      path(rb.shape, null, INK, 1.9);
      trace([rb.A[k], rb.Z[k]], INK, 1.4);
    };
    loop(32, 4.6, 3.2, '#f6e8b8');
    // the hind toe, behind the pearl
    toe(bez([32, 15], [32.5, 21], [33.5, 25], [32.5, 30]), 6.4, 16);
    const pearl = function () { X.arc(cx, cy, R, 0, TAU); };
    path(pearl, rad(cx, cy, R, ['#ffffff', '#f8f0f8', '#d6c6e2', '#9484ac'], cx - 4.5, cy - 5), null);
    clip(pearl, function () {
      glow(cx + 6, cy + 6, 11, 'rgba(255,170,210,0.55)'); glow(cx - 7, cy + 5, 9, 'rgba(140,220,255,0.5)'); glow(cx + 3, cy - 8, 7, 'rgba(210,255,220,0.4)');
      path(function () { X.arc(cx, cy, R - 2.4, 0.1 * PI, 0.75 * PI); }, null, 'rgba(255,255,255,0.6)', 2);
    });
    path(pearl, null, INK, 2.3);
    oval(cx - 4.6, cy - 5.6, 4, 2.6, 'rgba(255,255,255,0.98)', null, 0, -0.6); circ(cx + 5, cy - 7.5, 1, 'rgba(255,255,255,0.8)', null);
    // the two side toes, hooked round its flanks, nails biting in; and the front toe laid over its crown
    [-1, 1].forEach(function (s) { toe(bez([32 + s * 4, 14], [32 + s * 18, 15.5], [32 + s * 21, 36], [32 + s * 12.5, 45]), 6.4, 30); });
    toe(bez([32, 15], [31, 23], [28.5, 27], [27.5, 34.5]), 6.6, 22);
    // the wrist: a cuff of scales
    path(function () { X.moveTo(24.6, 16.6); X.quadraticCurveTo(24, 9, 32, 8); X.quadraticCurveTo(40, 9, 39.4, 16.6); X.quadraticCurveTo(32, 19.4, 24.6, 16.6); X.closePath(); }, wg(25, 8, 39, 18), INK, 1.9);
    [[28, 11.4], [32, 10.8], [36, 11.4], [30, 14.8], [34, 14.8]].forEach(function (p) { path(function () { X.moveTo(p[0] - 1.9, p[1]); X.quadraticCurveTo(p[0], p[1] + 3.4, p[0] + 1.9, p[1]); }, null, 'rgba(120,90,30,0.75)', 1); });
    path(function () { X.moveTo(26.4, 13); X.quadraticCurveTo(27, 9.8, 31, 9.4); }, null, 'rgba(255,255,255,0.8)', 1.1);
    star(51, 20, 2.6, '#ffffff'); star(12, 26, 2, '#fff0fa');
  });

  // the Dread Boar's tusk: a great curved tusk banded in black, capped in iron, a red tassel on its ring
  def('b_tusk', function () {
    glow(34, 32, 24, 'rgba(230,60,50,0.3)');
    at(34, 32, 0, function () {
      const P = bez([-18, 3], [-9, 27], [24, 19], [17, -24]);
      const rb = ribbon(P, function (t) { return 18 * Math.pow(1 - t, 0.7) + 0.4; }, 44);
      path(rb.shape, lin(-18, 22, 20, -18, ['#cdb98a', '#f4ead0', '#fffbea']), null);
      clip(rb.shape, function () {
        [13, 19, 25, 31].forEach(function (i) { trace([rb.A[i], rb.Z[i]], '#1c1820', 4.4 - i * 0.06); });
        trace(rb.Z, 'rgba(90,60,30,0.4)', 5); trace(rb.A.slice(8, 40), 'rgba(255,255,255,0.75)', 1.8);
      });
      path(rb.shape, null, INK, 2.4);
      // the iron cap over its root, riveted
      const cap = function () { X.moveTo(rb.A[0][0], rb.A[0][1]); for (let i = 1; i <= 7; i++) X.lineTo(rb.A[i][0], rb.A[i][1]); for (let i = 7; i >= 0; i--) X.lineTo(rb.Z[i][0], rb.Z[i][1]); X.closePath(); };
      path(cap, lin(rb.A[3][0], rb.A[3][1], rb.Z[3][0], rb.Z[3][1], ['#c8c6d2', '#6e6a7a', '#34303c']), INK, 2.2);
      trace([rb.A[7], rb.Z[7]], INK, 3.4); trace([lerp(rb.A[7], rb.Z[7], 0.06), lerp(rb.A[7], rb.Z[7], 0.94)], '#9a96a6', 1.4);
      [0.22, 0.5, 0.78].forEach(function (k) { const p = lerp(rb.A[4], rb.Z[4], k); circ(p[0], p[1], 1.2, '#d8d6e0', INK, 0.8); });
      // the ring and the tassel
      loop(-22.5, 2.6, 3, '#aaa6b6');
      cord(function () { X.moveTo(-23, 5.6); X.quadraticCurveTo(-25, 10, -23.4, 13.4); }, '#c02a2a', 1.6);
      path(function () { X.moveTo(-25.6, 15.4); X.lineTo(-21.2, 15.4); X.quadraticCurveTo(-18.6, 22, -19.6, 28.6); X.lineTo(-21.4, 26.8); X.lineTo(-22.8, 29.6); X.lineTo(-24.4, 27); X.lineTo(-26.6, 28.8); X.quadraticCurveTo(-27.8, 21, -25.6, 15.4); X.closePath(); }, lin(-27, 16, -19, 28, ['#ff6a5a', '#d02a2a', '#7a1218']), INK, 1.7);
      line([-23.4, 17.6, -23.2, 26.4], 'rgba(90,10,16,0.6)', 1); line([-21.6, 17.6, -21, 25.6], 'rgba(255,190,170,0.6)', 0.9);
      rr(-26.2, 13, 5.6, 3, 1.2, '#f0c860', INK, 1.2);
    }, 0.97);
  });

  // ---- Legendary

  // the Thunder Tiger's claw: a white-gold claw hung from a gold cap, striped, lightning running down it
  def('b_tigerclaw', function () {
    glow(32, 34, 25, 'rgba(255,236,120,0.42)');
    at(33, 33, -0.12, function () {
      const P = bez([-1, -17], [-19, -9], [-17, 21], [11, 25]);
      const rb = ribbon(P, function (t) { return 19 * Math.pow(1 - t, 0.66) + 0.4; }, 42);
      path(rb.shape, lin(-14, -10, 8, 24, ['#f2d484', '#fff6d8', '#ffffff']), null);
      clip(rb.shape, function () {
        trace(rb.A, 'rgba(150,100,30,0.4)', 4.4);
        // the tiger's stripes, cut in from the outer edge
        [7, 13, 19, 25].forEach(function (i, k) { const a = rb.Z[i - 1], b = rb.Z[i + 2], c = lerp(rb.Z[i + 3], rb.A[i + 3], 0.5 - k * 0.04); poly([a[0], a[1], b[0], b[1], c[0], c[1]], '#2a2028', null); });
        trace(rb.Z.slice(2, 36), 'rgba(255,255,255,0.5)', 1.4);
      });
      // the lightning down its length
      const z = [8, 12, 16, 20, 24, 28, 33].map(function (i, k) { return lerp(rb.A[i], rb.Z[i], k % 2 ? 0.26 : 0.56); });
      clip(rb.shape, function () { trace(z, 'rgba(255,200,40,0.55)', 5.4); });
      path(rb.shape, null, INK, 2.4);
      clip(rb.shape, function () { trace(z, '#ffd838', 2.4); trace(z, '#ffffff', 0.9); });
      // the gold cap and its ring
      loop(0.5, -25.5, 3.1);
      path(function () { X.moveTo(-10.5, -15.5); X.quadraticCurveTo(-9, -23.5, 0.5, -23); X.quadraticCurveTo(10, -23.5, 10.8, -14.2); X.quadraticCurveTo(5.5, -10.2, 0.4, -12.6); X.quadraticCurveTo(-5.4, -10.4, -10.5, -15.5); X.closePath(); }, GOLD(-10, -23, 10, -11), INK, 2.1);
      path(function () { X.moveTo(-8, -17.6); X.quadraticCurveTo(0, -20.6, 8.4, -17); }, null, 'rgba(120,70,8,0.65)', 1.1);
      circ(0.3, -16, 1.7, rad(0.3, -16, 1.8, ['#d8f4ff', '#3a8ae0', '#143a8a'], -0.3, -16.6), INK, 0.9);
    });
    bolt(52, 40, 0.3, 0.35, '#ffe060'); bolt(12, 20, 0.26, -0.4, '#ffe060');
    star(50, 15, 2.6, '#fffbd8'); star(15, 50, 2, '#fffbd8');
  });

  // the Glacier Wyvern's shard: a splinter of blue glacier ice, a wyvern's eye frozen in the heart of it
  def('b_iceshard', function () {
    glow(32, 33, 25, 'rgba(140,215,255,0.5)');
    at(32, 33, 0.16, function () {
      const O = [[-4, -28], [6.5, -22], [14, -5], [11, 14], [2.5, 28], [-8, 20], [-14, 2], [-10.5, -17]], U = [1.5, -15], Lw = [0.5, 14];
      const F = function (pts, col) { poly(flat(pts), col, null); };
      F([O[0], O[1], U], '#dff6ff'); F([O[1], O[2], U], '#7fbfea'); F([O[2], O[3], Lw, U], '#4f96d4');
      F([O[3], O[4], Lw], '#2f6cb0'); F([O[4], O[5], Lw], '#5aa4dc'); F([O[5], O[6], Lw], '#9ad4f4');
      F([O[6], O[7], U, Lw], '#c4eaff'); F([O[7], O[0], U], '#f4fcff');
      const sh = function () { X.moveTo(O[0][0], O[0][1]); for (let i = 1; i < O.length; i++) X.lineTo(O[i][0], O[i][1]); X.closePath(); };
      clip(sh, function () {
        // the eye, deep in the ice
        glow(0.6, -0.5, 13, 'rgba(255,220,120,0.5)');
        const eye = function () { X.moveTo(-9.4, 0.4); X.quadraticCurveTo(0.6, -9.4, 10.4, -1); X.quadraticCurveTo(0.6, 7.6, -9.4, 0.4); X.closePath(); };
        path(eye, rad(0.6, -0.8, 9.5, ['#fff2a0', '#f0a82a', '#b05a10', '#5a2c08']), 'rgba(20,30,60,0.85)', 1.3);
        clip(eye, function () { for (let i = 0; i < 12; i++) { const a = i * TAU / 12; line([0.6 + Math.cos(a) * 2.5, -0.8 + Math.sin(a) * 2.5, 0.6 + Math.cos(a) * 9, -0.8 + Math.sin(a) * 7], 'rgba(110,50,0,0.4)', 0.8); } });
        path(function () { X.moveTo(0.6, -5.4); X.quadraticCurveTo(3.2, -0.8, 0.6, 3.8); X.quadraticCurveTo(-2, -0.8, 0.6, -5.4); X.closePath(); }, '#0c0810', null);
        circ(-1.8, -3, 1.1, 'rgba(255,255,255,0.95)', null);
        // the ice over it
        F([O[7], O[0], U, [-4, 2]], 'rgba(235,250,255,0.3)'); F([O[2], O[3], Lw, [4, 4]], 'rgba(40,100,180,0.22)');
        [[O[0], U], [O[1], U], [O[2], U], [O[7], U], [U, Lw], [O[3], Lw], [O[4], Lw], [O[5], Lw], [O[6], Lw]].forEach(function (e) { trace(e, 'rgba(255,255,255,0.55)', 0.9); });
        line([-9, -14, -11.4, 1, -6.4, 17], 'rgba(255,255,255,0.8)', 1.6);
        line([8, -8, 5, -2, 7.4, 3], 'rgba(255,255,255,0.5)', 0.8);
      });
      path(sh, null, INK, 2.4);
      // chips of it
      poly([-18, 20, -14.5, 14.5, -12, 21.5, -15, 24.5], lin(-18, 15, -12, 24, ['#f0fbff', '#6aaee0']), INK, 1.4);
      poly([13.5, 22, 17, 18, 19, 23.5, 16, 26], lin(13, 18, 19, 26, ['#dff6ff', '#4f96d4']), INK, 1.4);
    });
    star(49, 14, 3, '#ffffff'); star(13, 19, 2.2, '#e8f8ff'); star(51, 49, 1.8, '#e8f8ff');
  });

  // the Void Jelly's bell: a dome of black glass, stars and a ring of light round nothing inside it, its lip violet,
  // two thin tendrils trailing under it
  def('b_voidbell', function () {
    glow(32, 27, 25, 'rgba(170,90,255,0.5)');
    const ten = function (a, b, c, d, w) {
      const rb = ribbon(bez(a, b, c, d), function (t) { return w * (1 - t) + 0.9; }, 26);
      path(rb.shape, lin(a[0], a[1], d[0], d[1], ['#7a3ad8', '#c890ff', '#f4e0ff']), INK, 1.3);
      [8, 15, 21].forEach(function (i) { circ(rb.C[i][0], rb.C[i][1], 0.8, '#ffffff', null); });
      glow(d[0], d[1], 4.5, 'rgba(230,190,255,0.9)'); circ(d[0], d[1], 1.5, '#fbf0ff', INK, 0.8);
    };
    ten([24, 37], [17, 44], [29, 50], [20, 59], 3.2); ten([40, 37], [48, 43], [35, 51], [45, 58], 3.2);
    [[28.5, 46], [32, 48.5], [35.5, 46]].forEach(function (f, i) { cord(function () { X.moveTo(f[0], 37); X.quadraticCurveTo(f[0] + (i - 1) * 2, 42, f[0], f[1]); }, '#b070f0', 1.3); });
    at(32, 28, 0, function () {
      const n = 6, w = 20, y0 = 8.5;
      const dome = function () { X.moveTo(-w, y0); X.bezierCurveTo(-w - 1, -22, w + 1, -22, w, y0); for (let i = 0; i < n; i++) { const x1 = w - (i + 1) * 2 * w / n; X.quadraticCurveTo(x1 + w / n, y0 + 5.6, x1, y0); } X.closePath(); };
      path(dome, rad(0, -3, 23, ['#35205c', '#150a2a', '#04020a'], -6, -11), null);
      clip(dome, function () {
        glow(7, 3, 11, 'rgba(200,70,255,0.4)'); glow(-9, -3, 9, 'rgba(70,130,255,0.35)');
        [[-11, -8, 2.4], [10, -9, 2], [-13, 3, 1.7], [12, 4, 2.2], [1, -14, 1.6]].forEach(function (s) { star(s[0], s[1], s[2], '#ffffff'); });
        [[-6, -13], [6, -4], [-4, 5], [14, -3], [-15, -3], [5, 8], [-9, 8], [8, -15]].forEach(function (p) { circ(p[0], p[1], 0.65, '#ffffff', null); });
        // the nothing at its heart, light bent round it
        glow(0, -2.5, 9.5, 'rgba(230,170,255,0.75)');
        oval(0, -2.5, 9.4, 2.4, 'rgba(250,220,255,0.75)', null, 0, -0.32);
        circ(0, -2.5, 4.8, '#020104', null); circ(0, -2.5, 4.8, null, '#f0d0ff', 1.3);
        // the lit lip
        path(function () { X.moveTo(w, y0); for (let i = 0; i < n; i++) { const x1 = w - (i + 1) * 2 * w / n; X.quadraticCurveTo(x1 + w / n, y0 + 5.6, x1, y0); } }, null, 'rgba(214,120,255,0.95)', 4.4);
        path(function () { X.moveTo(-w, y0); X.bezierCurveTo(-w - 1, -22, w + 1, -22, w, y0); }, null, 'rgba(190,110,255,0.6)', 2.6);
      });
      path(dome, null, INK, 2.3);
      path(function () { X.moveTo(-15.5, -1); X.bezierCurveTo(-15, -10, -9.5, -14.5, -4, -15.4); }, null, 'rgba(255,255,255,0.8)', 2);
      circ(-15.2, 3, 1, 'rgba(255,255,255,0.7)', null);
    });
    star(52, 12, 2.4, '#f0e0ff'); star(10, 42, 1.8, '#f0e0ff');
  });

  // the Temple Lion's bell: a gilt temple bell, studded, hung from a lion's head of jade
  def('b_templebell', function () {
    glow(32, 38, 24, 'rgba(255,215,110,0.42)');
    at(32, 39, 0, function () {
      // the mouth of the bell, then its barrel
      oval(0, 16.4, 15.6, 4.4, '#3a2208', INK, 2.2);
      const bell = function () { X.moveTo(-8.5, -13.5); X.quadraticCurveTo(-13.6, -13, -14, -6.5); X.lineTo(-15.8, 16.4); X.quadraticCurveTo(0, 22.4, 15.8, 16.4); X.lineTo(14, -6.5); X.quadraticCurveTo(13.6, -13, 8.5, -13.5); X.closePath(); };
      path(bell, lin(-16, 0, 16, 0, [[0, '#f6cc58'], [0.26, '#fff8c8'], [0.5, '#f0b838'], [0.8, '#a86c10'], [1, '#6a4006']]), null);
      clip(bell, function () {
        const hoop = function (y, sag, w, col) { path(function () { X.moveTo(-17, y); X.quadraticCurveTo(0, y + sag, 17, y); }, null, col, w); };
        [[-7.2, 2.4], [3.6, 3.6], [12, 4.6]].forEach(function (b) { hoop(b[0] + 0.9, b[1], 2.6, 'rgba(90,50,4,0.7)'); hoop(b[0], b[1], 1.5, '#ffe9a0'); });
        // two rows of bosses, and the lotus where it is struck
        [-3.4, 0.6].forEach(function (y, r) { [-10.4, -5.2, 0, 5.2, 10.4].forEach(function (x) { const yy = y + 1.4 - x * x * 0.012; circ(x, yy + 0.5, 1.5, 'rgba(90,50,4,0.75)', null); circ(x - 0.2, yy, 1.2, r ? '#ffe08a' : '#fff0b0', null); }); });
        circ(0, 9.6, 3.4, '#c8881c', 'rgba(90,50,4,0.9)', 1.1);
        for (let i = 0; i < 8; i++) { const a = i * TAU / 8; line([Math.cos(a) * 1.2, 9.6 + Math.sin(a) * 1.2, Math.cos(a) * 3, 9.6 + Math.sin(a) * 3], '#fff0b0', 0.9); }
        path(function () { X.moveTo(-11.4, -9); X.lineTo(-12.8, 14); }, null, 'rgba(255,255,255,0.6)', 1.8);
      });
      path(bell, null, INK, 2.4);
      // the lion's head: a curled mane round a broad face
      const mane = []; for (let i = 0; i < 9; i++) { const a = -PI * 1.22 + i * PI * 1.44 / 8; mane.push([Math.cos(a) * 8.4, -21.5 + Math.sin(a) * 8]); }
      const curls = function () { mane.forEach(function (m) { X.moveTo(m[0] + 3.4, m[1]); X.arc(m[0], m[1], 3.4, 0, TAU); }); };
      mane.forEach(function (m) { circ(m[0], m[1], 4.5, INK, null); });
      path(curls, lin(-10, -30, 10, -14, ['#8fe8b4', '#2f9a68', '#14563a']), null);
      mane.forEach(function (m) { path(function () { X.arc(m[0], m[1], 1.5, 0.3, 4.6); }, null, 'rgba(8,50,30,0.6)', 0.9); });
      path(function () { X.moveTo(-7, -23.5); X.quadraticCurveTo(-7.4, -29, 0, -29); X.quadraticCurveTo(7.4, -29, 7, -23.5); X.quadraticCurveTo(7.6, -15, 0, -13.2); X.quadraticCurveTo(-7.6, -15, -7, -23.5); X.closePath(); }, rad(0, -22, 10, ['#eafff0', '#8fe0b0', '#3aa070'], -2.6, -25.5), INK, 1.8);
      path(function () { X.moveTo(-5.8, -25.4); X.quadraticCurveTo(-3.4, -26.8, -1.4, -24.6); X.moveTo(5.8, -25.4); X.quadraticCurveTo(3.4, -26.8, 1.4, -24.6); }, null, '#0e4a30', 1.5);
      circ(-3.5, -23, 1.25, '#ffd040', INK, 0.7); circ(3.5, -23, 1.25, '#ffd040', INK, 0.7);
      path(function () { X.moveTo(-2.2, -20.4); X.lineTo(2.2, -20.4); X.lineTo(0, -18.2); X.closePath(); }, '#0e4a30', null);
      path(function () { X.moveTo(-4.2, -16.8); X.quadraticCurveTo(-2, -15.4, 0, -18); X.quadraticCurveTo(2, -15.4, 4.2, -16.8); }, null, '#0e4a30', 1.2);
    });
    star(52, 17, 2.4, '#fff6cc'); star(11, 28, 1.8, '#fff6cc');
  });

  // the Moon Hare's pendant: a silver crescent on a fine chain, a small hare leaping in the hollow of it
  def('b_moonpendant', function () {
    glow(32, 35, 25, 'rgba(215,228,255,0.5)');
    // the chain
    cord(function () { X.moveTo(8, 1); X.quadraticCurveTo(12, 9, 20.5, 13.5); }, '#c8d2ea', 1.4); cord(function () { X.moveTo(40, 0); X.quadraticCurveTo(33, 6, 24.5, 13); }, '#c8d2ea', 1.4);
    loop(22, 15.4, 2.8, '#e6ecfa');
    at(31, 36, -0.52, function () {
      const r = 21.5, k = 0.98, hx = Math.cos(k) * r, hy = Math.sin(k) * r;
      const moon = function () { X.arc(0, 0, r, -k, k, true); X.quadraticCurveTo(-r * 1.45, 0, hx, -hy); X.closePath(); };
      path(moon, lin(-20, -16, 4, 18, ['#ffffff', '#d4dcee', '#8a96b8']), null);
      clip(moon, function () {
        path(function () { X.arc(0, 0, r - 2.6, 0.62 * PI, 1.5 * PI); }, null, 'rgba(255,255,255,0.85)', 1.7);
        [[-15, -6, 2.1], [-16.4, 3.4, 1.5], [-11.4, 12, 1.9], [-9, -15, 1.4]].forEach(function (c) { circ(c[0] + 0.4, c[1] + 0.5, c[2], 'rgba(255,255,255,0.75)', null); circ(c[0], c[1], c[2], 'rgba(70,84,130,0.55)', null); });
        path(function () { X.moveTo(hx, hy); X.quadraticCurveTo(-r * 1.45, 0, hx, -hy); }, null, 'rgba(50,62,104,0.5)', 3);
      });
      path(moon, null, INK, 2.3);
    });
    // the hare, in pale gold
    at(37.5, 34.5, -0.38, function () {
      const body = function (g) {
        X.moveTo(8.6 + g, -3); X.ellipse(0, 0, 8.2 + g, 4.3 + g, -0.12, 0, TAU);
        X.moveTo(-0.6 + g, 0.6); X.ellipse(-5, 0.8, 4.6 + g, 4.4 + g, 0, 0, TAU);
        X.moveTo(11 + g, -3.4); X.ellipse(8, -3.4, 3.3 + g, 2.9 + g, 0, 0, TAU);
        X.moveTo(-8 + g, -2.6); X.arc(-9.6, -2.6, 1.7 + g, 0, TAU);
      };
      const limbs = [[5.4, 2.4, 11.6, 4], [3.6, 3, 9, 6.2], [-6, 3.6, -12.6, 5.4], [-4.6, 4.4, -10.4, 8.2]], ears = [[6.4, -5.4, 0.2, -10.6], [7.4, -5.8, 3, -12.2]];
      limbs.forEach(function (l) { line(l, INK, 4.4); }); ears.forEach(function (l) { line(l, INK, 4.6); });
      path(function () { body(1.15); }, INK, null);
      const fur = lin(-10, -8, 10, 8, ['#fffdf0', '#f6e2a8', '#d8b060']);
      limbs.forEach(function (l) { line(l, '#f0d898', 2.2); }); ears.forEach(function (l) { line(l, '#fff6d8', 2.4); });
      path(function () { body(0); }, fur, null);
      circ(8.9, -3.9, 0.75, '#3a1a1a', null);
      path(function () { X.moveTo(-6, -2); X.quadraticCurveTo(0, -4.6, 5, -2.4); }, null, 'rgba(255,255,255,0.8)', 1);
    });
    star(50, 14, 2.6, '#ffffff'); star(52, 51, 1.8, '#eef2ff'); star(12, 50, 2, '#eef2ff');
  });

  // the Frost Mammoth's ivory: a length of tusk carved with a mammoth, sheathed in ice and hung with icicles
  def('b_icetusk', function () {
    glow(32, 32, 25, 'rgba(160,220,255,0.42)');
    at(32, 31, -0.14, function () {
      const P = bez([-21, 5], [-8, -5], [8, -5], [21, 3]);
      const rb = ribbon(P, function (t) { return 17 - 3 * t; }, 30);
      // the ice about it: frozen spray above, icicles below
      const ice = function () {
        X.moveTo(-26, 4); X.lineTo(-24, -8); X.lineTo(-18, -9.5); X.lineTo(-15.5, -17.5); X.lineTo(-10, -12.5); X.lineTo(-4, -14.5); X.lineTo(-0.5, -21); X.lineTo(4.5, -13.6); X.lineTo(11, -14); X.lineTo(15, -18.5); X.lineTo(18.6, -10.6); X.lineTo(25, -8); X.lineTo(26.5, 6);
        X.lineTo(23, 13); X.lineTo(20.4, 23); X.lineTo(17, 13.6); X.lineTo(12.6, 12.6); X.lineTo(9.6, 27.5); X.lineTo(5.2, 12); X.lineTo(-0.6, 11.6); X.lineTo(-3.6, 21); X.lineTo(-7, 12.4); X.lineTo(-12.6, 14); X.lineTo(-15.6, 25.5); X.lineTo(-19.4, 14.6); X.lineTo(-24.4, 13.6); X.closePath();
      };
      path(ice, lin(-20, -18, 16, 24, ['#f6fdff', '#a6dcf8', '#4f9ad8', '#2a66ac']), INK, 2.3);
      clip(ice, function () {
        [[-15.5, -17.5, -14, -6], [-0.5, -21, 0.6, -8], [15, -18.5, 14, -7], [-15.6, 25.5, -15.4, 12], [9.6, 27.5, 9.2, 11], [-3.6, 21, -3.4, 10], [20.4, 23, 20, 11]].forEach(function (l) { line(l, 'rgba(255,255,255,0.7)', 1); });
        line([-24, -7, -18, -8.6, -15.6, -16], 'rgba(255,255,255,0.8)', 1.4);
      });
      // the ivory, seen through it
      path(rb.shape, lin(0, -9, 0, 12, ['#fffcec', '#f0e2b8', '#c0a070']), null);
      clip(rb.shape, function () {
        trace(rb.Z, 'rgba(110,76,36,0.4)', 4.6); trace(rb.A, 'rgba(255,255,255,0.8)', 2.4);
        // the mammoth cut into it: the domed head and high shoulders, the long curled tusk, the trunk, shaggy legs
        const cut = '#4a2c18';
        path(function () { X.moveTo(-9.4, 6); X.lineTo(-9.4, 0.4); X.bezierCurveTo(-9.6, -5, -3, -6.4, 0.6, -4.4); X.bezierCurveTo(2.4, -7.6, 8, -7, 8.4, -2.6); X.bezierCurveTo(8.8, 1, 8.2, 3, 10.6, 5.2); X.moveTo(-5.4, 6.2); X.lineTo(-5.4, 2.6); X.moveTo(0.4, 6.4); X.lineTo(0.4, 2.2); X.moveTo(4, 6.2); X.lineTo(4, 2.4); }, null, cut, 1.3);
        path(function () { X.moveTo(6.6, -0.4); X.bezierCurveTo(10, 3.6, 14, 2, 13.4, -2.4); }, null, cut, 1.2);
        circ(5.9, -3.4, 0.6, cut, null);
        [[-7.6, -1.6, -7.2, 0.4], [-4.4, -2.6, -4, -0.6], [-1.4, -2, -1, 0]].forEach(function (l) { line(l, cut, 0.8); });
        // frost creeping over the ivory from both ends
        X.fillStyle = lin(-22, 0, 22, 0, [[0, 'rgba(150,215,255,0.8)'], [0.22, 'rgba(150,215,255,0.12)'], [0.8, 'rgba(150,215,255,0.1)'], [1, 'rgba(150,215,255,0.75)']]); X.fillRect(-24, -14, 48, 30);
      });
      path(rb.shape, null, INK, 2.1);
      // the sawn end, ringed
      const e = P(1), e0 = P(0.96), a = Math.atan2(e[1] - e0[1], e[0] - e0[0]);
      oval(e[0], e[1], 3.4, 7, lin(e[0] - 3, e[1] - 6, e[0] + 3, e[1] + 6, ['#fff8dc', '#d4b888']), INK, 1.8, a);
      oval(e[0], e[1], 1.6, 3.8, null, 'rgba(110,76,36,0.6)', 0.9, a); circ(e[0], e[1], 0.6, 'rgba(110,76,36,0.8)', null);
    });
    star(50, 12, 2.8, '#ffffff'); star(12, 14, 2, '#eaf8ff'); star(53, 50, 1.8, '#eaf8ff');
  });

  // ---- Ancient

  // the Garuda's feather: a great flight feather, red at the shaft and gold where its barbs curl up like flames,
  // a band of gold about the quill
  def('b_flamefeather', function () {
    glow(32, 31, 27, 'rgba(255,120,30,0.55)');
    at(33, 32, -0.5, function () {
      X.scale(0.92, 0.92);
      const W = [11, 15, 16.5, 16, 13.5, 9.5], step = 7, y0 = 17;
      const tips = [];
      const half = function (s) {
        return function () {
          X.moveTo(0, y0 + 2);
          for (let i = 0; i < W.length; i++) { const y = y0 - i * step, w = W[i] * (s < 0 ? 0.86 : 1); X.quadraticCurveTo(s * w * 1.12, y + 0.5, s * w, y - 10.5); X.quadraticCurveTo(s * w * 0.66, y - 6.4, s * w * 0.5, y - 8.8); }
          X.quadraticCurveTo(s * 2.2, -27, 0.6, -32.5); X.lineTo(0, y0 + 2); X.closePath();
        };
      };
      [-1, 1].forEach(function (s) { for (let i = 0; i < W.length; i++) tips.push([s * W[i] * (s < 0 ? 0.86 : 1), y0 - i * step - 10.5]); });
      tips.push([0.6, -32.5]);
      [-1, 1].forEach(function (s) {
        const h = half(s);
        path(h, lin(0, 0, s * (s < 0 ? 14.4 : 16.6), 0, [[0, '#ffc24a'], [0.2, '#e8401c'], [0.5, '#d02418'], [0.74, '#f4701e'], [0.92, '#ffd24a'], [1, '#fff2a0']]), null);
        clip(h, function () {
          tips.forEach(function (t) { if (t[0] * s >= 0) { glow(t[0] - s * 1.5, t[1] + 3, 9, 'rgba(255,220,80,0.95)'); glow(t[0], t[1] + 0.5, 4.4, 'rgba(255,255,225,1)'); } });
          for (let y = y0; y > -26; y -= 4.6) line([0, y, s * 18, y - 10.6], 'rgba(90,10,6,0.22)', 0.8);
        });
        path(h, null, INK, 2.2);
      });
      // the shaft, the bare quill and its gold band
      const sh = function () { X.moveTo(0, 29); X.quadraticCurveTo(-1, 0, 0.5, -29); };
      line([0, 30, 0, y0], INK, 4.2); line([0, 30, 0, y0], '#fff0c8', 2.2);
      path(sh, null, 'rgba(110,20,8,0.7)', 2.8); path(sh, null, '#ffe6a0', 1.4);
      rr(-3.3, 18.6, 6.6, 6, 1.4, GOLD(-3, 18, 3, 25), INK, 1.6);
      line([-2.6, 20.4, 2.6, 20.4], 'rgba(110,64,6,0.7)', 0.9); line([-2.6, 22.8, 2.6, 22.8], 'rgba(110,64,6,0.7)', 0.9);
    });
    tongue(49, 47, 0.34, 0.5, '#ff7a2a', '#ffe08a'); tongue(13, 26, 0.3, -0.4, '#ff7a2a', '#ffe08a');
    circ(52, 30, 1.2, '#ffd070', null); circ(22, 8, 1.1, '#ffb050', null); circ(11, 40, 1, '#ff8a3a', null);
  });

  // the Quetzal's amulet: a sun of beaten gold, a fringe of long emerald tail feathers hanging from it
  def('b_sundisc', function () {
    glow(32, 21, 22, 'rgba(255,214,90,0.6)');
    // the feathers, the outer ones first
    const plume = function (a, len, w) {
      at(32, 25, a, function () {
        const rb = ribbon(function (t) { return [1.6 * Math.sin(PI * t), 4 + len * t]; }, function (t) { return w * Math.pow(Math.sin(PI * Math.min(1, t * 0.86 + 0.14)), 0.55) + 0.5; }, 26);
        path(rb.shape, lin(0, 4, 0, 4 + len, [[0, '#0e6a46'], [0.3, '#22c47a'], [0.72, '#16a08a'], [1, '#2a6ad0']]), null);
        clip(rb.shape, function () {
          for (let i = 2; i < 25; i += 2) { trace([rb.C[i], rb.A[Math.min(26, i + 3)]], 'rgba(4,50,34,0.4)', 0.8); trace([rb.C[i], rb.Z[Math.min(26, i + 3)]], 'rgba(4,50,34,0.4)', 0.8); }
          trace(rb.A, 'rgba(190,255,200,0.75)', 1.8);
        });
        path(rb.shape, null, INK, 1.9);
        trace(rb.C.slice(0, 25), '#d4ffd8', 0.9);
      });
    };
    plume(0.74, 22, 5.6); plume(-0.74, 22, 5.6); plume(0.38, 28.5, 6.2); plume(-0.38, 28.5, 6.2); plume(0, 33.5, 6.8);
    at(32, 20, 0, function () {
      // the rays, then the disc
      for (let i = 0; i < 14; i++) { const a = i * TAU / 14 - PI / 2, c = Math.cos(a), s = Math.sin(a); poly([c * 11 - s * 2.9, s * 11 + c * 2.9, c * (i % 2 ? 15.6 : 17.6), s * (i % 2 ? 15.6 : 17.6), c * 11 + s * 2.9, s * 11 - c * 2.9], i % 2 ? '#e8a82a' : '#ffd95a', INK, 1.5); }
      circ(0, 0, 12.4, rad(0, 0, 13, ['#fff8c8', '#f6c84a', '#b87a12'], -4, -5), INK, 2.2);
      circ(0, 0, 9, null, 'rgba(110,64,6,0.75)', 1.1); circ(0, 0, 9.9, null, 'rgba(255,250,210,0.6)', 0.8);
      for (let i = 0; i < 12; i++) { const a = i * TAU / 12; circ(Math.cos(a) * 10.7, Math.sin(a) * 10.7, 0.6, 'rgba(110,64,6,0.75)', null); }
      // a face on it: heavy brows, shut eyes, and a red stone in its brow
      path(function () { X.moveTo(-6, -1.4); X.quadraticCurveTo(-3.4, -3.4, -1, -1.2); X.moveTo(6, -1.4); X.quadraticCurveTo(3.4, -3.4, 1, -1.2); }, null, '#6e4006', 1.5);
      path(function () { X.moveTo(-5, 0.8); X.quadraticCurveTo(-3.3, 2, -1.6, 0.8); X.moveTo(5, 0.8); X.quadraticCurveTo(3.3, 2, 1.6, 0.8); }, null, '#6e4006', 1.1);
      path(function () { X.moveTo(-3.4, 4.6); X.quadraticCurveTo(0, 7, 3.4, 4.6); }, null, '#6e4006', 1.3);
      line([0, 0, 0, 3], '#6e4006', 1.1);
      circ(0, -5.2, 2, rad(0, -5.2, 2.2, ['#ffc0b0', '#e02a2a', '#6a0c14'], -0.7, -5.9), INK, 1);
      path(function () { X.arc(0, 0, 10.4, 1.08 * PI, 1.42 * PI); }, null, 'rgba(255,255,255,0.8)', 1.5);
    }, 0.94);
    star(53, 9, 2.4, '#fff6c8'); star(10, 12, 2, '#fff6c8');
  });

  // the Dream Eater's censer: a small lidded bowl of indigo enamel on three gold feet, breathing a violet smoke full of stars
  def('b_censer', function () {
    glow(34, 20, 21, 'rgba(170,110,255,0.5)');
    // the smoke
    const s1 = function () { X.moveTo(27, 27); X.bezierCurveTo(22, 19, 37, 18, 35, 11); X.bezierCurveTo(33.4, 5, 43, 2, 47, 8); X.bezierCurveTo(50, 13, 44, 17, 41.4, 13.4); };
    const s2 = function () { X.moveTo(31, 26); X.bezierCurveTo(44, 26, 39, 17, 49, 18.5); X.bezierCurveTo(55, 19.6, 55.4, 27, 51, 27); };
    [s2, s1].forEach(function (s) { path(s, null, 'rgba(120,70,220,0.5)', 7.4); path(s, null, 'rgba(190,150,255,0.85)', 3.6); path(s, null, '#f6ecff', 1.2); });
    star(22, 12, 2.6, '#ffffff'); star(44, 24.5, 2, '#fff2b0'); star(56, 10, 2.2, '#ffffff'); star(37, 4, 1.6, '#fff2b0');
    circ(29, 6, 0.8, '#ffffff', null); circ(52, 33, 0.8, '#ffffff', null); circ(16, 22, 0.8, '#f0e0ff', null);
    at(28, 45, 0, function () {
      const en = lin(-15, -14, 14, 12, ['#9a8cff', '#4636b4', '#1a1058']);
      // the three feet
      [[-10.5, -1], [10.5, 1], [0, 0]].forEach(function (f) { const x = f[0], s = f[1]; path(function () { X.moveTo(x - 2.6, 6); X.quadraticCurveTo(x + s * 1.5, 11, x + s * 2.6 - 1.8, 15.4); X.lineTo(x + s * 2.6 + 2, 15.4); X.quadraticCurveTo(x + s * 2 + 2.6, 10, x + 2.6, 6); X.closePath(); }, GOLD(x - 3, 6, x + 3, 16), INK, 1.7); });
      // the bowl
      const bowl = function () { X.moveTo(-15.5, -4); X.bezierCurveTo(-16.5, 13, 16.5, 13, 15.5, -4); X.closePath(); };
      path(bowl, en, null);
      clip(bowl, function () {
        glow(6, 6, 10, 'rgba(190,110,255,0.4)');
        [[-8.6, 2.6, 1.9], [0, 4.6, 2.5], [8.6, 2.6, 1.9]].forEach(function (s) { star(s[0], s[1], s[2], '#ffe08a'); });
        [[-4.4, 0], [4.4, 0], [-4.6, 7], [4.6, 7]].forEach(function (p) { circ(p[0], p[1], 0.6, '#ffe08a', null); });
        path(function () { X.moveTo(-12.6, -2); X.quadraticCurveTo(-12.6, 5, -7.4, 8); }, null, 'rgba(255,255,255,0.6)', 1.7);
      });
      path(bowl, null, INK, 2.3);
      // the pierced lid and its knob
      const lid = function () { X.moveTo(-14, -6); X.bezierCurveTo(-13, -19.5, 13, -19.5, 14, -6); X.closePath(); };
      path(lid, en, null);
      clip(lid, function () {
        [[-7, -9.6, -0.5], [0, -11.8, 0], [7, -9.6, 0.5]].forEach(function (h) { glow(h[0], h[1], 5, 'rgba(210,150,255,0.85)'); oval(h[0], h[1], 1.8, 2.7, '#0c0630', null, 0, h[2]); oval(h[0] + 0.2, h[1] + 0.7, 1.1, 1.6, '#c890ff', null, 0, h[2]); });
        path(function () { X.moveTo(-11, -9); X.quadraticCurveTo(-9, -15.4, -3, -16.6); }, null, 'rgba(255,255,255,0.6)', 1.6);
      });
      path(lid, null, INK, 2.2);
      rr(-16.6, -7.2, 33.2, 4.2, 1.8, GOLD(0, -7.4, 0, -2.6), INK, 1.7);
      line([-14, -5.2, 14, -5.2], 'rgba(110,64,6,0.6)', 0.9);
      circ(0, -18.4, 2.7, rad(0, -18.4, 3, ['#fff6c8', '#f0bc44', '#a8700e'], -0.9, -19.4), INK, 1.5);
      // ring handles
      [-1, 1].forEach(function (s) { circ(s * 17.6, -0.4, 2.6, null, INK, 3.2); circ(s * 17.6, -0.4, 2.6, null, '#f0c860', 1.5); });
    }, 0.96);
  });

  // the Atlas Golem's globe: a ball of stone cut with the lands and seas, hooped in bronze, on a bronze ring
  def('b_globe', function () {
    glow(32, 28, 25, 'rgba(255,170,90,0.35)');
    const bz = function (x0, y0, x1, y1) { return lin(x0, y0, x1, y1, ['#ffd9a0', '#c8813a', '#6a3c14']); };
    const cx = 32, cy = 27, R = 15.5;
    // the stand: the far side of its ring, three claws, then (last) the near side
    path(function () { X.ellipse(32, 53, 14.5, 4.6, 0, PI, TAU); }, null, INK, 5); path(function () { X.ellipse(32, 53, 14.5, 4.6, 0, PI, TAU); }, null, '#7a4a1c', 2.8);
    [-1, 0, 1].forEach(function (s) { const x = 32 + s * 12; path(function () { X.moveTo(x - 2, 54.5 + (s ? 0 : 3)); X.quadraticCurveTo(x - s * 1 - 2, 46, 32 + s * 7 - 1.6, 40); X.lineTo(32 + s * 7 + 1.6, 40); X.quadraticCurveTo(x - s * 1 + 2, 46, x + 2, 54.5 + (s ? 0 : 3)); X.closePath(); }, bz(x - 2, 40, x + 2, 56), INK, 1.6); });
    at(cx, cy, -0.36, function () {
      // the meridian hoop behind, with its pins
      line([0, -R - 6, 0, R + 6], INK, 3.6); line([0, -R - 5.6, 0, R + 5.6], '#c8813a', 1.6);
      circ(0, -R - 6, 2, '#ffd9a0', INK, 1.2); circ(0, R + 6, 2, '#c8813a', INK, 1.2);
      const ball = function () { X.arc(0, 0, R, 0, TAU); };
      path(ball, rad(0, 0, R, ['#eeeade', '#b4b0a2', '#76736a', '#44423c'], -5.5, -6.5), null);
      clip(ball, function () {
        // lands, cut a little proud of the seas
        const lands = [
          function () { X.moveTo(-12, -8); X.bezierCurveTo(-8, -13, -1, -12, 0.5, -8); X.bezierCurveTo(1.6, -5, -2.4, -4.6, -3, -1.4); X.bezierCurveTo(-3.6, 1.6, -7, 1, -8, -2.6); X.bezierCurveTo(-9, -5, -13, -5, -12, -8); X.closePath(); },
          function () { X.moveTo(4.4, -3.6); X.bezierCurveTo(9, -6.6, 13.6, -3, 12.6, 1.4); X.bezierCurveTo(11.6, 5, 10.6, 8.6, 7.6, 10.6); X.bezierCurveTo(5, 9.4, 6.6, 5.4, 4.6, 3); X.bezierCurveTo(3, 1, 2.6, -2, 4.4, -3.6); X.closePath(); },
          function () { X.moveTo(-9, 5.6); X.bezierCurveTo(-5.6, 3.6, -1.6, 5.6, -2, 9); X.bezierCurveTo(-2.4, 12, -6, 13.4, -8.4, 11.4); X.bezierCurveTo(-10.4, 9.6, -10.6, 7, -9, 5.6); X.closePath(); },
          function () { X.moveTo(5, -13); X.bezierCurveTo(8, -14, 11, -11.6, 10, -9.6); X.bezierCurveTo(8.6, -8, 5, -9, 5, -13); X.closePath(); }];
        lands.forEach(function (l) { X.save(); X.translate(0.6, 0.8); path(l, 'rgba(30,28,24,0.5)', null); X.restore(); path(l, 'rgba(226,214,180,0.85)', 'rgba(50,44,34,0.85)', 1); });
        // the lines of the map
        [-9, 9].forEach(function (y) { path(function () { X.ellipse(0, y * 1.5, R * 1.2, 5, 0, 0, TAU); }, null, 'rgba(40,36,30,0.3)', 0.8); });
        [5, 11].forEach(function (rx) { path(function () { X.ellipse(0, 0, rx, R, 0, 0, TAU); }, null, 'rgba(40,36,30,0.26)', 0.8); });
        path(function () { X.arc(0, 0, R - 2.4, 1.05 * PI, 1.5 * PI); }, null, 'rgba(255,255,255,0.6)', 1.8);
        path(function () { X.arc(0, 0, R - 1.4, 0.05 * PI, 0.6 * PI); }, null, 'rgba(20,18,14,0.3)', 3);
      });
      path(ball, null, INK, 2.3);
      // the bronze hoop about its middle, studded
      const eq = function () { X.ellipse(0, 0, R + 0.4, 4.4, 0, 0, PI); };
      path(eq, null, INK, 5.4); path(eq, null, bz(-R, 0, R, 6), 3.4);
      [0.14, 0.32, 0.5, 0.68, 0.86].forEach(function (k) { const a = k * PI; circ(Math.cos(a) * (R + 0.4), Math.sin(a) * 4.4, 0.9, '#ffe6b8', 'rgba(70,36,8,0.9)', 0.6); });
    });
    path(function () { X.ellipse(32, 53, 14.5, 4.6, 0, 0, PI); }, null, INK, 5.4); path(function () { X.ellipse(32, 53, 14.5, 4.6, 0, 0, PI); }, null, bz(18, 50, 46, 58), 3.2);
    path(function () { X.ellipse(32, 52.4, 14.5, 4.6, 0, 0.2 * PI, 0.8 * PI); }, null, 'rgba(255,240,210,0.6)', 0.9);
    star(54, 12, 2.4, '#ffeccc'); star(9, 40, 1.8, '#ffeccc');
  });

  // the White Hart's antler: a white tine wound with gold leaf, small blossoms opening along it
  def('b_antler', function () {
    glow(32, 32, 28, 'rgba(255,250,215,0.7)');
    at(32, 30, 0, function () {
      const bone = function (x0, y0, x1, y1) { return lin(x0, y0, x1, y1, ['#ffffff', '#f6f0e0', '#cfc2a4']); };
      const B = bez([-17, 25], [-21, 5], [-4, -3], [22, -15]);
      // the brow tine, low and forward; then three tines standing up out of the beam
      const brow = B(0.1); taper(bez(brow, [-9, 21], [-4, 18], [-2, 10]), 5.6, 0.6, bone(-16, 22, -2, 10), 18, 2);
      const tops = [[0.34, 17], [0.58, 17], [0.8, 12]].map(function (t) { const p = B(t[0]), e = [p[0] + 4.5, p[1] - t[1]]; taper(bez(p, [p[0] - 1.6, p[1] - t[1] * 0.4], [p[0] + 0.6, p[1] - t[1] * 0.75], e), 6.4, 0.6, bone(p[0] - 3, p[1], e[0] + 3, e[1]), 20, 2); return e; });
      const rb = taper(B, 9.4, 0.55, bone(-18, 0, 12, 10), 40, 2.2);
      // the burr at its foot
      const b0 = rb.C[0];
      oval(b0[0], b0[1] + 1, 7.2, 3.2, lin(-24, 23, -10, 29, ['#fff6c0', '#e0aa3a', '#9a6410']), INK, 1.8, 0.08);
      [-4, 0, 4].forEach(function (d) { circ(b0[0] + d, b0[1] + 1 + d * 0.08, 0.85, '#fff8d0', null); });
      // gold leaf, wound along the beam
      const leaf = function (x, y, a) { at(x, y, a, function () { path(function () { X.moveTo(0, 0); X.quadraticCurveTo(3.6, -3.2, 8, 0); X.quadraticCurveTo(3.6, 3.2, 0, 0); X.closePath(); }, lin(0, -2, 7, 2, ['#fff2b4', '#e0aa3a']), INK, 1.1); line([0.8, 0, 6.4, 0], 'rgba(120,70,8,0.7)', 0.7); }); };
      [8, 18, 27, 33].forEach(function (i, k) { const a = rb.A[i], z = rb.Z[i + 2]; leaf(z[0], z[1], [1.9, 1.5, 1.1, 0.9][k]); trace([a, z], INK, 3.6); trace([a, z], '#f2c44a', 2); trace([lerp(a, z, 0.15), lerp(a, z, 0.5)], '#fff6c8', 0.8); });
      // blossoms
      const bloom = function (x, y, r, a) {
        at(x, y, a, function () {
          for (let i = 0; i < 5; i++) { const q = i * TAU / 5; circ(Math.cos(q) * r * 0.62, Math.sin(q) * r * 0.62, r * 0.56, INK, null); }
          for (let i = 0; i < 5; i++) { const q = i * TAU / 5, px = Math.cos(q) * r * 0.62, py = Math.sin(q) * r * 0.62; circ(px, py, r * 0.56 - 0.75, rad(px, py, r * 0.6, ['#ffffff', '#ffd0e2']), null); }
          circ(0, 0, r * 0.3, '#ffc83a', 'rgba(120,70,8,0.8)', 0.6);
        });
      };
      const m = B(0.46), w = B(0.7);
      bloom(m[0] - 1, m[1] - 0.6, 4.3, 0.3); bloom(w[0] + 1.6, w[1] + 4.6, 3.7, 0.9); bloom(tops[0][0] - 3.6, tops[0][1] + 8.4, 3.3, 0.5);
    });
    star(53, 46, 2.8, '#ffffff'); star(10, 14, 2.4, '#fffbe0'); star(52, 11, 1.8, '#fffbe0'); circ(22, 54, 0.9, '#ffffff', null);
  });

  // the Fenrir's fetter: three links of a great iron chain, the last one burst open, a pale fang hooked through the first
  def('b_chain', function () {
    glow(32, 33, 25, 'rgba(150,200,255,0.32)');
    at(32.5, 33.5, 0.6, function () {
      X.scale(0.86, 0.86);
      const iron = function () { return lin(0, -10, 0, 10, ['#c4c8d4', '#70748a', '#2e3040']); }, T = 6, O = T + 2.6, r = 7.6;
      const bar = function (f, hi) { path(f, null, INK, O); path(f, null, iron(), T); if (hi) path(hi, null, 'rgba(255,255,255,0.6)', 1.2); };
      // the burst link: torn through at its far end, one stump bent away, the break still bright
      const cx3 = 16;
      bar(function () { X.moveTo(cx3 + 10.6, -10.4); X.quadraticCurveTo(cx3 + 7.4, -r, cx3 + 3.5, -r); X.lineTo(cx3 - 3.5, -r); X.arc(cx3 - 3.5, 0, r, PI * 1.5, PI / 2, true); X.lineTo(cx3 + 3.5, r); X.arc(cx3 + 3.5, 0, r, PI / 2, 0.3, true); },
        function () { X.moveTo(cx3 + 9, -10.4); X.quadraticCurveTo(cx3 + 6.6, -r - 1.3, cx3 + 3.5, -r - 1.3); X.lineTo(cx3 - 3.5, -r - 1.3); });
      [[cx3 + 11.2, -10.9, 0.55], [cx3 + 3.5 + Math.cos(0.3) * r + 0.2, Math.sin(0.3) * r - 1, -0.1]].forEach(function (e) { glow(e[0], e[1], 6, 'rgba(170,220,255,0.95)'); at(e[0], e[1], e[2], function () { poly([-3.2, 1.6, -3.2, -0.6, -1.6, -2.4, -0.4, -0.6, 1, -2.6, 3.2, -0.6, 3.2, 1.6], '#eef6ff', INK, 1.1); }); });
      // the first link, whole
      const cx1 = -16;
      bar(function () { X.moveTo(cx1 - 3.5, -r); X.lineTo(cx1 + 3.5, -r); X.arc(cx1 + 3.5, 0, r, -PI / 2, PI / 2); X.lineTo(cx1 - 3.5, r); X.arc(cx1 - 3.5, 0, r, PI / 2, PI * 1.5); X.closePath(); });
      // the fang hooked through it: over its lower bar, under its upper one
      const fg = ribbon(bez([-25, -21], [-15, -19], [-13, -3], [-22, 18]), function (t) { return 10.4 * Math.pow(1 - t, 0.7) + 0.4; }, 30);
      path(fg.shape, lin(-28, -16, -14, 14, ['#ffffff', '#f4eeda', '#b8ac8c']), null);
      clip(fg.shape, function () { trace(fg.A, 'rgba(90,70,40,0.4)', 3.6); trace(fg.Z.slice(2, 24), 'rgba(255,255,255,0.85)', 1.6); trace([fg.A[3], fg.Z[3]], 'rgba(150,40,40,0.55)', 1.3); });
      path(fg.shape, null, INK, 2.2);
      bar(function () { X.arc(cx1 - 3.5, 0, r, PI * 1.12, PI * 1.5); X.lineTo(cx1 + 4, -r); }, function () { X.arc(cx1 - 3.5, 0, r + 1.2, PI * 1.2, PI * 1.5); X.lineTo(cx1 + 5, -r - 1.2); });
      // the middle link, seen edge on, through both
      rr(-9.5, -3.6, 19, 7.2, 3.6, iron(), INK, 2.3);
      line([-7, -1.7, 7, -1.7], 'rgba(255,255,255,0.65)', 1.3);
      // runes cut in the iron
      [[cx1 + 1.6, r], [cx1 - 2.4, r], [cx3 + 2, r], [cx3 - 2, r]].forEach(function (q, i) { line([q[0], q[1] - 1.8, q[0] + (i % 2 ? 1.1 : -1.1), q[1], q[0], q[1] + 1.8], '#9adcff', 0.95); });
    });
    star(50, 12, 2.4, '#e8f4ff'); star(11, 52, 2, '#e8f4ff');
  });

  // ---- which token calls which creature
  const MINE = {
    moltenhound: { k: 'b_collar' }, spinewyvern: { k: 'b_spines' }, wailingshade: { k: 'b_handbell' },
    standingstone: { k: 'b_menhir' }, pearldragonet: { k: 'b_clawpearl' }, dreadboar: { k: 'b_tusk' },
    thundertiger: { k: 'b_tigerclaw' }, glacierwyvern: { k: 'b_iceshard' }, voidjelly: { k: 'b_voidbell' },
    templelion: { k: 'b_templebell' }, moonhare: { k: 'b_moonpendant' }, frostmammoth: { k: 'b_icetusk' },
    garuda: { k: 'b_flamefeather' }, quetzal: { k: 'b_sundisc' }, dreameater: { k: 'b_censer' },
    atlasgolem: { k: 'b_globe' }, whitehart: { k: 'b_antler' }, fenrir: { k: 'b_chain' },
  };
  for (const id in MINE) TOKENS[id] = MINE[id];
})(typeof window !== 'undefined' ? window : globalThis);
