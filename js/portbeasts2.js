// NO ROAD BACK - portraits of the soldiers that are beasts, part two: the Thunderbird, the Silverback, the Giant Scorpion
// and the Hundred-Handed. Each is a 64 x 64 bust, face-on, painted with the brushes of js/portraits.js.
(function (root) {
  'use strict';
  const G = root.G;
  if (!G || !G.Portrait || !G.Portrait.lib) return;
  const BEAST = G.Portrait.BEAST, lib = G.Portrait.lib;
  const TAU = lib.TAU, INK = lib.INK, dk = lib.dk, lt = lib.lt, mix = lib.mix;
  const path = lib.path, poly = lib.poly, circ = lib.circ, oval = lib.oval, line = lib.line, grad = lib.grad, glow = lib.glow, both = lib.both;
  const rgr = lib.rgr, sheen = lib.sheen, within = lib.within, fur = lib.fur, scallops = lib.scallops, eyeBall = lib.eyeBall;
  function rnd(n) { const h = Math.sin(n * 12.9898 + 78.233) * 43758.5453; return h - Math.floor(h); }
  // a jagged spark from one point to another, with a halo
  function spark(x0, y0, x1, y1, seed, col, w) {
    const c = lib.ctx(), dx = x1 - x0, dy = y1 - y0, pts = [x0, y0];
    for (let i = 1; i < 4; i++) { const j = (rnd(seed * 3.1 + i * 1.7) - 0.5) * 0.7; pts.push(x0 + dx * i / 4 - dy * j, y0 + dy * i / 4 + dx * j); }
    pts.push(x1, y1);
    const o = c.globalAlpha; c.globalAlpha = o * 0.45; line(pts, col, w * 3.4); c.globalAlpha = o;
    line(pts, '#ffffff', w);
  }
  // a limb: dark edge, its colour, a lit edge toward the light
  function limb(pts, w, col) {
    const c = lib.ctx(), f = function () { c.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]); };
    path(f, null, INK, w + 2.2); path(f, null, col, w);
    c.save(); c.translate(-w * 0.22, -w * 0.22); path(f, null, lt(col, 0.22), w * 0.3); c.restore();
  }

  // ---------------- the Thunderbird: a pale hooked head between raised storm-blue wings, sparks along them ----------------
  BEAST.tbird = function (k, P) {
    const c = lib.ctx(), col = P.cloth, d = dk(col, 0.42), bar = P.trim, pale = k.head || '#f3f0e6', bk = k.beak || '#eaa828', bolt = k.bolt || '#bfe8ff', eyeC = k.eye || '#ffe45a';
    glow(32, 24, 36, bolt, 0.34);
    // the wings, raised behind: a fan of long flight feathers from each shoulder, a white-gold bar across them, coverts at the root
    const TX = [], TY = [], hx = 21, hy = 43, n = 8;
    both(function (s) {
      for (let i = n - 1; i >= 0; i--) {
        const a = Math.PI * (1.0 + 0.37 * i / (n - 1)), L = 22 + i * 2.3 + (i & 1) * 1.2, ca = Math.cos(a), sa = Math.sin(a), px = -sa, py = ca;
        const P0 = function (r, w) { return [hx + ca * r + px * w, hy + sa * r + py * w]; };
        const b0 = P0(6, -2.6), b1 = P0(6, 2.6), m0 = P0(L * 0.62, -3), m1 = P0(L * 0.62, 3), tip = P0(L, 0);
        const fea = function () { c.moveTo(b0[0], b0[1]); c.quadraticCurveTo(m0[0], m0[1], tip[0], tip[1]); c.quadraticCurveTo(m1[0], m1[1], b1[0], b1[1]); c.closePath(); };
        path(fea, grad(hx, hy, tip[0], tip[1], lt(col, 0.18), dk(col, 0.36)), INK, 1.2);
        within(fea, function () { const q0 = P0(L * 0.5, -4), q1 = P0(L * 0.5, 4), q2 = P0(L * 0.5 + 4, 4), q3 = P0(L * 0.5 + 4, -4); poly([q0[0], q0[1], q1[0], q1[1], q2[0], q2[1], q3[0], q3[1]], grad(q0[0], q0[1], q1[0], q1[1], lt(bar, 0.3), dk(bar, 0.16)), null); const e0 = P0(L * 0.5, -4), e1 = P0(L * 0.5, 4); line([e0[0], e0[1], e1[0], e1[1]], INK, 0.7); });
        const r0 = P0(7, -0.6), r1 = P0(L - 3, -0.3); line([r0[0], r0[1], r1[0], r1[1]], 'rgba(255,255,255,0.22)', 0.6);
        if (s === 1) { const q = P0(L * 0.84, 0); TX[i] = q[0]; TY[i] = q[1]; }
      }
      const cov = function () { c.moveTo(hx + 4, hy + 2); c.arc(hx, hy, 12, Math.PI * 0.98, Math.PI * 1.46); c.closePath(); };
      path(function () { c.arc(hx, hy, 12, Math.PI * 0.98, Math.PI * 1.46); c.lineTo(hx + 4, hy + 2); c.closePath(); }, rgr(hx - 6, hy - 8, 14, lt(col, 0.1), 0.3, 0.3), INK, 1.4);
      within(cov, function () { scallops(hx - 13, hy - 12, 6, 5, 3.4, 2.8, d, 0.6); scallops(hx - 12.6, hy - 12.5, 6, 5, 3.4, 2.8, lt(col, 0.3), 0.4); });
    });
    // sparks leaping from feather tip to feather tip, and their points of light
    both(function (s) {
      for (const j of [[1, 2], [3, 4], [5, 6]]) spark(TX[j[0]], TY[j[0]], TX[j[1]], TY[j[1]], j[0] + (s > 0 ? 0 : 7), bolt, 0.75);
      for (const i of [1, 4, 6, 7]) { glow(TX[i], TY[i], 4.4, bolt, 0.75); circ(TX[i], TY[i], 0.8, '#ffffff', null); }
    });
    // the breast, and the pale ruff at the throat
    const chest = function () { c.moveTo(8, 66); c.quadraticCurveTo(10, 46, 24, 41); c.lineTo(40, 41); c.quadraticCurveTo(54, 46, 56, 66); c.closePath(); };
    path(chest, grad(8, 41, 56, 66, lt(col, 0.22), dk(col, 0.3)), INK, 1.8);
    within(chest, function () { scallops(10, 47, 10, 5, 5, 3.8, d, 0.8); scallops(10.5, 46.4, 10, 5, 5, 3.8, lt(col, 0.28), 0.45); });
    const hd = mix(pale, col, 0.25);
    poly([19, 44, 21.4, 52, 25, 46.6, 28, 55, 32, 48, 36, 55, 39, 46.6, 42.6, 52, 45, 44, 39, 39, 25, 39], grad(19, 39, 45, 55, lt(hd, 0.1), dk(hd, 0.22)), INK, 1.4);
    // a short crest swept back off the crown
    for (const q of [[24.6, 15, 17.6, 8.4, 1.8], [39.4, 15, 46.4, 8.4, 1.8], [27, 12.6, 22.4, 5.6, 1.5], [37, 12.6, 41.6, 5.6, 1.5]]) {
      const nx = -(q[3] - q[1]), ny = q[2] - q[0], L = Math.hypot(nx, ny), w = q[4];
      poly([q[0] - nx / L * w, q[1] - ny / L * w, q[2], q[3], q[0] + nx / L * w, q[1] + ny / L * w], grad(q[0], q[1], q[2], q[3], lt(pale, 0.1), dk(pale, 0.36)), INK, 1.1);
    }
    // the head: pale, broad and flat at the crown, drawn in at the cheeks
    const head = function () { c.moveTo(32, 10.6); c.bezierCurveTo(42, 10.6, 46, 15, 45.6, 25); c.quadraticCurveTo(45, 35, 40, 41); c.lineTo(24, 41); c.quadraticCurveTo(19, 35, 18.4, 25); c.bezierCurveTo(18, 15, 22, 10.6, 32, 10.6); };
    { const g = c.createRadialGradient(27, 17, 2, 32, 25, 21); g.addColorStop(0, '#ffffff'); g.addColorStop(0.6, pale); g.addColorStop(1, dk(pale, 0.3)); path(head, g, INK, 1.9); }
    within(head, function () { scallops(18, 13, 8, 3, 3.8, 2.6, dk(pale, 0.22), 0.6); scallops(19, 33, 8, 3, 3.6, 2.6, dk(pale, 0.24), 0.6); });
    // a storm-dark streak back from each eye, under a heavy brow
    both(function (s) {
      path(function () { c.moveTo(18.8, 30.6); c.quadraticCurveTo(21, 25, 27, 25); c.quadraticCurveTo(29.6, 26.6, 28.8, 29); c.quadraticCurveTo(24, 28.6, 19.6, 33.6); c.closePath(); }, grad(19, 25, 29, 33, mix(col, '#101626', 0.3), d), null);
      eyeBall(25.4, 27.4, 2.8, eyeC, false, s); glow(25.4, 27.4, 5.4, eyeC, 0.32);
      path(function () { c.moveTo(18.6, 24.6); c.quadraticCurveTo(24.6, 21, 31.4, 24.8); c.quadraticCurveTo(25, 23.6, 18.6, 26.4); c.closePath(); }, grad(19, 21, 31, 26, lt(col, 0.2), dk(col, 0.4)), INK, 1.2);
    });
    // the hooked beak: a yellow cere with its nostrils, a narrow gold hook to a dark point
    const beak = function () { c.moveTo(28.2, 31); c.quadraticCurveTo(32, 29.6, 35.8, 31); c.quadraticCurveTo(37, 37.6, 35.4, 42); c.quadraticCurveTo(34.4, 46.6, 32, 48.4); c.quadraticCurveTo(31.4, 45.6, 29.6, 43); c.quadraticCurveTo(27, 37.6, 28.2, 31); };
    path(beak, grad(27, 30, 37, 46, lt(bk, 0.38), dk(bk, 0.32)), INK, 1.6);
    within(beak, function () { path(function () { c.moveTo(32.6, 41.4); c.lineTo(38, 44); c.lineTo(32, 50); c.lineTo(29, 44); c.closePath(); }, grad(30, 42, 36, 48, '#6a4614', '#2a1806'), null); path(function () { c.moveTo(29.6, 33.6); c.quadraticCurveTo(29.8, 38.6, 31.6, 43); }, null, 'rgba(255,255,255,0.62)', 1); });
    path(function () { c.moveTo(27, 30.4); c.quadraticCurveTo(32, 27.8, 37, 30.4); c.quadraticCurveTo(36.6, 33.4, 32, 33.6); c.quadraticCurveTo(27.4, 33.4, 27, 30.4); }, grad(27, 28, 37, 34, lt(bk, 0.55), bk), INK, 1);
    both(function () { oval(30.1, 31.6, 0.55, 0.85, '#4a3010', null, 0, 0.4); path(function () { c.moveTo(28, 33.6); c.quadraticCurveTo(25, 35.4, 22, 34.8); }, null, INK, 1.1); });
    // a fork of lightning over the head
    spark(4, 10, 16, 2, 11, bolt, 0.6); spark(60, 10, 48, 2, 13, bolt, 0.6);
  };

  // ---------------- the Silverback: a domed, crested head on huge black shoulders, the silver saddle behind ----------------
  BEAST.silverback = function (k, P) {
    const c = lib.ctx(), col = P.cloth, sil = P.trim, hide = k.hide || '#4c4750', eyeC = k.eye || '#e8a23c', coatL = lt(col, 0.3), coat = lt(col, 0.06);
    // the silver back, rising behind the head as it leans forward on its knuckles
    const back = function () { c.moveTo(1, 44); c.quadraticCurveTo(4, 22, 32, 19); c.quadraticCurveTo(60, 22, 63, 44); c.closePath(); };
    path(back, rgr(24, 26, 32, lt(sil, 0.08), 0.4, 0.4), INK, 1.8);
    within(back, function () { fur(32, 32, 28, 12, sil, 70, P.h, undefined, 3.4); fur(32, 26, 20, 5, sil, 24, P.h + 4, -1.57, 2.6); });
    // the shoulders and the arms coming down to the ground
    both(function () {
      path(function () { c.moveTo(-1, 66); c.lineTo(-1, 40); c.quadraticCurveTo(6, 31, 17, 33); c.quadraticCurveTo(26, 36, 27, 48); c.lineTo(25, 66); c.closePath(); }, rgr(10, 40, 20, coat, 0.5, 0.3), INK, 1.8);
      within(function () { c.moveTo(-1, 66); c.lineTo(-1, 40); c.quadraticCurveTo(6, 31, 17, 33); c.quadraticCurveTo(26, 36, 27, 48); c.lineTo(25, 66); c.closePath(); }, function () { fur(12, 46, 13, 14, coatL, 46, P.h + 2, 1.9, 3.4); });
      path(function () { c.moveTo(3, 40); c.quadraticCurveTo(9, 34.4, 17, 35.4); }, null, 'rgba(255,255,255,0.18)', 1);
      path(function () { c.moveTo(14, 46); c.quadraticCurveTo(17, 55, 15, 66); }, null, dk(col, 0.5), 1);
    });
    // the chest between them
    path(function () { c.moveTo(20, 66); c.quadraticCurveTo(21, 50, 32, 49); c.quadraticCurveTo(43, 50, 44, 66); c.closePath(); }, rgr(30, 56, 14, mix(col, hide, 0.5), 0.3, 0.4), INK, 1.5);
    both(function () { path(function () { c.moveTo(23, 56); c.quadraticCurveTo(27, 54.6, 31, 57); }, null, dk(hide, 0.4), 0.9); });
    // small ears
    both(function () { oval(17.4, 30, 2.8, 3.6, rgr(17, 30, 3.6, hide, 0.2, 0.4), INK, 1.3); oval(17.8, 30.2, 1.2, 2, dk(hide, 0.45), null); });
    // the head: a tall domed crest, black hair round the face
    const head = function () { c.moveTo(18, 34); c.bezierCurveTo(15, 16, 23, 6, 32, 6); c.bezierCurveTo(41, 6, 49, 16, 46, 34); c.quadraticCurveTo(46, 50, 32, 53); c.quadraticCurveTo(18, 50, 18, 34); };
    path(head, rgr(29, 22, 26, coat, 0.5, 0.3), INK, 1.9);
    within(head, function () { fur(32, 18, 13, 13, coatL, 60, P.h + 1, undefined, 2.8); line([32, 5.4, 32, 15], dk(col, 0.4), 1.1); path(function () { c.moveTo(29.4, 7); c.quadraticCurveTo(26, 11, 24, 17); }, null, 'rgba(255,255,255,0.22)', 1.1); });
    // the bare face: a heavy brow over deep eyes, a broad nose, a wide mouth
    const face = function () { c.moveTo(21.6, 25.6); c.quadraticCurveTo(32, 20.6, 42.4, 25.6); c.quadraticCurveTo(44.6, 35, 41.4, 42); c.quadraticCurveTo(39.6, 50.4, 32, 51); c.quadraticCurveTo(24.4, 50.4, 22.6, 42); c.quadraticCurveTo(19.4, 35, 21.6, 25.6); };
    path(face, rgr(30, 34, 18, hide, 0.24, 0.38), INK, 1.5);
    within(face, function () {
      // the sockets in shadow
      both(function () { oval(26, 30.4, 4.6, 3.4, 'rgba(10,8,14,0.55)', null); });
      path(function () { c.moveTo(24, 46.4); c.quadraticCurveTo(32, 44.6, 40, 46.4); c.lineTo(40, 52); c.lineTo(24, 52); c.closePath(); }, 'rgba(10,8,14,0.22)', null);
      for (const y of [39.6, 42]) both(function () { path(function () { c.moveTo(22.6, y - 2); c.quadraticCurveTo(24.4, y, 26.2, y + 2); }, null, dk(hide, 0.4), 0.7); });
    });
    both(function (s) { eyeBall(26, 30.6, 2, eyeC, false, s); glow(26, 30.6, 3.4, eyeC, 0.3); });
    // the brow ridge, one heavy bar
    const brow = function () { c.moveTo(19.4, 27.6); c.quadraticCurveTo(25, 22, 32, 25); c.quadraticCurveTo(39, 22, 44.6, 27.6); c.quadraticCurveTo(39, 26.6, 32, 28.6); c.quadraticCurveTo(25, 26.6, 19.4, 27.6); };
    path(brow, grad(20, 22, 44, 29, lt(hide, 0.18), dk(hide, 0.4)), INK, 1.5);
    path(function () { c.moveTo(21.4, 26); c.quadraticCurveTo(25.6, 22.6, 30.6, 25); }, null, 'rgba(255,255,255,0.3)', 0.8);
    // the nose: broad, flat, two great nostrils
    path(function () { c.moveTo(29, 31); c.quadraticCurveTo(28, 35, 25.6, 38); c.quadraticCurveTo(26, 41.4, 32, 41.4); c.quadraticCurveTo(38, 41.4, 38.4, 38); c.quadraticCurveTo(36, 35, 35, 31); c.closePath(); }, rgr(31, 36, 7, lt(hide, 0.08), 0.3, 0.36), INK, 1.2);
    both(function () { oval(29, 38.6, 1.7, 1.2, '#14121a', null, 0, 0.4); }); sheen(30.6, 34.6, 1.2, 1.8, 0.24);
    // the mouth, set hard
    path(function () { c.moveTo(25, 45.4); c.quadraticCurveTo(32, 43.8, 39, 45.4); }, null, INK, 1.5);
    path(function () { c.moveTo(26, 47); c.quadraticCurveTo(32, 46, 38, 47); }, null, 'rgba(255,255,255,0.14)', 0.7);
  };

  // ---------------- the Giant Scorpion: a plated head between two heavy pincers, the sting arched over it ----------------
  BEAST.giantscorpion = function (k, P) {
    const c = lib.ctx(), plate = P.cloth, dark = P.trim, claw = k.claw || '#bd7c30', bulb = k.bulb || '#3c2218', ven = k.venom || '#8ae84a', leg = mix(plate, dark, 0.45);
    // legs splayed out behind the pincers
    both(function () {
      for (const L of [[22, 46, 10, 50, 2, 62], [24, 48, 15, 56, 10, 66], [21, 43, 7, 42, -1, 52]]) { limb(L, 2.2, leg); line([L[2], L[3], L[4], L[5]], dark, 0.8); circ(L[2], L[3], 1.4, leg, INK, 0.8); }
    });
    // the tail: rings rising behind the body, arched over the head, the bulb and the sting hanging forward
    const B = [34, 28, 45, 20, 46, 0, 32, 4.4];
    const bz = function (q, i) { const v = 1 - q; return v * v * v * B[i] + 3 * v * v * q * B[i + 2] + 3 * v * q * q * B[i + 4] + q * q * q * B[i + 6]; };
    for (let i = 0; i < 6; i++) {
      const q = 0.04 + i * 0.17, x = bz(q, 0), y = bz(q, 1), an = Math.atan2(bz(q + 0.01, 1) - y, bz(q + 0.01, 0) - x), r = 3.7 + i * 0.36;
      oval(x, y, r * 1.2, r * 0.92, rgr(x, y, r * 1.1, plate, 0.3, 0.42), INK, 1.4, an);
      path(function () { c.ellipse(x, y, r * 0.95, r * 0.7, an, 0.5, 2.6); }, null, dark, 0.8);
      path(function () { c.ellipse(x, y, r * 0.8, r * 0.55, an, 3.7, 4.9); }, null, 'rgba(255,255,255,0.34)', 0.7);
    }
    const bul = function () { c.ellipse(28.6, 7.4, 5.8, 4.8, -0.25, 0, TAU); };
    path(bul, rgr(28.6, 7.4, 6, bulb, 0.4, 0.4), INK, 1.5); sheen(26.6, 5.4, 2.2, 1, 0.34, -0.3);
    path(function () { c.moveTo(24.4, 9.6); c.quadraticCurveTo(20.4, 13, 22, 19); c.quadraticCurveTo(23.6, 14.6, 27.4, 11.6); c.closePath(); }, grad(21, 9, 27, 19, lt(bulb, 0.3), '#120a08'), INK, 1.2);
    glow(22, 20.4, 6, ven, 0.85); circ(22, 20.6, 1.9, rgr(22, 20.6, 1.9, ven, 0.5, 0.3), dk(ven, 0.5), 0.6); circ(21.5, 20.1, 0.5, '#ffffff', null);
    // the pincers: a swollen palm, two fingers curving in, rows of small teeth, on short heavy arms
    both(function (s) {
      limb([24, 42, 13, 46, 9, 38], 4.4, claw);
      const palm = function () { c.ellipse(10, 31, 7.2, 9.6, -0.2, 0, TAU); };
      // the fingers: the fixed one inside, the moving one outside, open between
      path(function () { c.moveTo(11, 24); c.quadraticCurveTo(13, 14, 19.6, 7.4); c.quadraticCurveTo(19.4, 14, 15.6, 24); c.closePath(); }, grad(12, 8, 18, 24, lt(claw, 0.24), dk(claw, 0.3)), INK, 1.4);
      path(function () { c.moveTo(4, 26); c.quadraticCurveTo(2.6, 13, 9.6, 5.4); c.quadraticCurveTo(8.4, 15, 8.4, 25); c.closePath(); }, grad(3, 6, 9, 25, lt(claw, 0.2), dk(claw, 0.34)), INK, 1.4);
      line([18, 10.4, 19.6, 7.4], dark, 1.4); line([8.8, 7.2, 9.6, 5.4], dark, 1.4);
      for (let i = 0; i < 4; i++) { const y = 21 - i * 3.2; line([15.6 - i * 0.9, y, 14.4 - i * 0.9, y - 0.6], dark, 0.7); line([8.4 - i * 0.2, y + 1, 9.4 - i * 0.2, y + 0.4], dark, 0.7); }
      path(palm, rgr(9, 29, 10, claw, 0.34, 0.4), INK, 1.7);
      within(palm, function () { for (const q of [[6, 32], [9, 36], [12.6, 33], [7.4, 27], [12, 27.6]]) circ(q[0], q[1], 0.7, dk(claw, 0.4), null); path(function () { c.ellipse(10, 31, 5.6, 8, -0.2, 0.2, 1.6); }, null, dk(claw, 0.4), 0.8); });
      sheen(7.2, 26.4, 2.4, 1.2, 0.32, -0.9);
    });
    // the first plates of the back, behind the head
    path(function () { c.moveTo(20, 34); c.quadraticCurveTo(21, 23, 32, 22.6); c.quadraticCurveTo(43, 23, 44, 34); c.closePath(); }, grad(20, 23, 44, 34, lt(plate, 0.1), dk(plate, 0.34)), INK, 1.6);
    path(function () { c.moveTo(21.4, 29); c.quadraticCurveTo(32, 25.6, 42.6, 29); }, null, dark, 0.9);
    // the head shield: broad, plated, small eyes on it
    const head = function () { c.moveTo(17.6, 34); c.quadraticCurveTo(18, 28.6, 32, 28.4); c.quadraticCurveTo(46, 28.6, 46.4, 34); c.quadraticCurveTo(47, 42, 42, 46.4); c.quadraticCurveTo(32, 50, 22, 46.4); c.quadraticCurveTo(17, 42, 17.6, 34); };
    path(head, rgr(29, 34, 18, plate, 0.32, 0.38), INK, 1.8);
    within(head, function () {
      path(function () { c.moveTo(32, 29); c.lineTo(32, 37); c.moveTo(18, 41); c.quadraticCurveTo(32, 44.6, 46, 41); }, null, dk(plate, 0.34), 0.8);
      oval(32, 33.2, 4.6, 2.8, mix(plate, dark, 0.5), null);
      for (const q of [[24, 38, 1], [40, 38, 1], [27, 43, 0.7], [37, 43, 0.7]]) circ(q[0], q[1], q[2], dk(plate, 0.3), null);
      sheen(26, 31.6, 5, 1.4, 0.3, -0.1);
    });
    both(function (s) {
      circ(30, 33.2, 1.6, rgr(30, 33.2, 1.6, '#2a1c16', 0.4, 0.5), INK, 0.7); circ(30 - 0.5 * s, 32.6, 0.5, '#ffe0a0', null);
      for (const q of [[20.4, 37, 0.85], [21.4, 39, 0.7], [22.8, 36.2, 0.7]]) { circ(q[0], q[1], q[2], '#1a1210', null); circ(q[0] - 0.25 * s, q[1] - 0.25, 0.25, '#ffe0a0', null); }
      // the small jaws under the shield
      path(function () { c.moveTo(29.6, 46.6); c.quadraticCurveTo(27, 50, 28.4, 53.4); c.quadraticCurveTo(30.6, 51.4, 31.4, 47.6); c.closePath(); }, grad(27, 46, 31, 53, lt(claw, 0.2), dk(claw, 0.4)), INK, 1);
    });
  };

  // ---------------- the Hundred-Handed: a weathered, bearded giant under a fan of arms holding rocks and broken blades ----------------
  BEAST.hundredhanded = function (k, P) {
    const c = lib.ctx(), skin = P.cloth, bronze = P.trim, beard = k.beard || '#e2ddd0', stone = k.stone || '#7c7870', wood = k.wood || '#6e4c2c', gl = k.glow || '#ffd67a';
    const far = mix(skin, '#1a1622', 0.42), mid = mix(skin, '#1a1622', 0.2), hair = mix(beard, '#6a6660', 0.45);
    glow(32, 28, 34, gl, 0.4);
    const rock = function (x, y, r, seed) {
      const pts = []; for (let i = 0; i < 7; i++) { const a = i / 7 * TAU + rnd(seed + i) * 0.5, q = r * (0.78 + rnd(seed * 3 + i) * 0.3); pts.push(x + Math.cos(a) * q, y + Math.sin(a) * q * 0.9); }
      poly(pts, rgr(x, y, r, stone, 0.3, 0.42), INK, 1.3);
      line([pts[6], pts[7], x - r * 0.1, y - r * 0.1, pts[2], pts[3]], dk(stone, 0.4), 0.7); line([pts[8], pts[9], pts[10], pts[11], pts[12], pts[13]], 'rgba(255,255,255,0.3)', 0.7);
    };
    const blade = function (x, y, a) {
      c.save(); c.translate(x, y); c.rotate(a);
      poly([0, -1.7, 9.6, -1.5, 11.4, -0.2, 9.8, 0.4, 11, 1.4, 8.6, 1.7, 0, 1.7], grad(0, -2, 0, 2, lt(bronze, 0.4), dk(bronze, 0.36)), INK, 1.1);
      line([1, -0.4, 9.2, -0.4], 'rgba(255,250,220,0.7)', 0.6); line([5, 1.6, 5.6, 0.6], '#5c8a72', 0.8);
      line([-0.6, -3.2, -0.6, 3.2], INK, 2.6); line([-0.6, -3.2, -0.6, 3.2], bronze, 1.4); line([-1, 0, -4, 0], wood, 1.6);
      c.restore();
    };
    const hand = function (x, y, r, col) { circ(x, y, r, rgr(x, y, r, col, 0.3, 0.4), INK, 1.2); path(function () { for (const q of [-0.5, 0, 0.5]) { c.moveTo(x - r * 0.4 + q * r, y - r * 0.2); c.lineTo(x - r * 0.1 + q * r, y - r * 0.75); } }, null, dk(col, 0.4), 0.6); };
    // the arms, the farthest first: [shoulder, elbow, hand], what it holds
    const ARMS = [
      [0, [24, 44, 12, 32, 2, 33], 'rock'], [0, [24, 42, 16, 26, 4, 19], ''], [0, [25, 40, 22, 22, 12, 9], 'blade'], [0, [27, 40, 28, 22, 24, 3], ''],
      [1, [20, 48, 8, 42, 4, 46], ''], [1, [20, 44, 10, 30, 8, 19], 'blade'], [1, [22, 42, 18, 26, 17, 10], 'rock'],
    ];
    both(function (s) {
      for (const A of ARMS) {
        const t = A[0], p = A[1], col = t === 0 ? far : mid, w = t === 0 ? 3.6 : 5, hold = s > 0 ? A[2] : A[2] === 'rock' ? 'blade' : A[2] === 'blade' ? 'rock' : '';
        limb(p, w, col);
        if (t === 1) { const bx = (p[2] + p[4]) / 2, by = (p[3] + p[5]) / 2, dx = p[4] - p[2], dy = p[5] - p[3], L = Math.hypot(dx, dy); line([bx - dx / L * 1.4, by - dy / L * 1.4, bx + dx / L * 1.4, by + dy / L * 1.4], INK, w + 1.6); line([bx - dx / L * 1.4, by - dy / L * 1.4, bx + dx / L * 1.4, by + dy / L * 1.4], bronze, w); }
        const ang = Math.atan2(p[5] - p[3], p[4] - p[2]);
        if (hold === 'blade') blade(p[4], p[5], ang - 0.4);
        hand(p[4], p[5], t === 0 ? 2.6 : 3.3, col);
        if (hold === 'rock') rock(p[4] + Math.cos(ang) * 3.6, p[5] + Math.sin(ang) * 3.6, t === 0 ? 4.4 : 5.4, p[4] * 3 + s);
      }
    });
    // the great shoulders, and a bronze torque at the neck
    both(function () { path(function () { c.moveTo(-1, 66); c.lineTo(-1, 52); c.quadraticCurveTo(8, 42, 22, 43); c.quadraticCurveTo(28, 46, 30, 66); c.closePath(); }, rgr(12, 50, 20, skin, 0.3, 0.4), INK, 1.8); line([6, 52, 9, 55, 8, 59], dk(skin, 0.4), 0.8); });
    path(function () { c.moveTo(16, 50); c.quadraticCurveTo(32, 60, 48, 50); }, null, INK, 4.6); path(function () { c.moveTo(16, 50); c.quadraticCurveTo(32, 60, 48, 50); }, null, bronze, 3); path(function () { c.moveTo(17, 49.4); c.quadraticCurveTo(32, 58.6, 47, 49.4); }, null, lt(bronze, 0.5), 0.8);
    // grey hair falling from under the diadem
    both(function () { path(function () { c.moveTo(21, 18); c.quadraticCurveTo(14, 26, 16, 42); c.quadraticCurveTo(19, 38, 22, 34); c.closePath(); }, grad(14, 18, 22, 42, lt(hair, 0.2), dk(hair, 0.3)), INK, 1.3); });
    // the face: broad, weathered, the brow deep over the eyes
    const head = function () { c.moveTo(20.5, 24); c.quadraticCurveTo(20, 11.5, 32, 11.5); c.quadraticCurveTo(44, 11.5, 43.5, 24); c.quadraticCurveTo(44, 35, 40, 40); c.lineTo(24, 40); c.quadraticCurveTo(20, 35, 20.5, 24); };
    path(head, rgr(29, 24, 20, skin, 0.3, 0.36), INK, 1.8);
    within(head, function () {
      for (const L of [[24, 15.6, 26, 17.4, 25.4, 19.6], [39.6, 30, 41.4, 32.4, 40.6, 34.6], [22.6, 30, 24.2, 32.6], [35, 15, 37.6, 16.6]]) { line(L, dk(skin, 0.45), 0.7); line(L.map(function (v, i) { return v + (i % 2 ? 0.5 : 0.6); }), 'rgba(255,240,210,0.24)', 0.4); }
      both(function () { oval(26, 26.6, 4.4, 2.8, 'rgba(10,8,18,0.5)', null); });
    });
    // the diadem: a band, three points, a stone alight at the brow
    path(function () { c.moveTo(20.4, 20.6); c.quadraticCurveTo(32, 15.4, 43.6, 20.6); }, null, INK, 4.4); path(function () { c.moveTo(20.4, 20.6); c.quadraticCurveTo(32, 15.4, 43.6, 20.6); }, null, bronze, 2.8);
    path(function () { c.moveTo(21, 19.4); c.quadraticCurveTo(32, 14.4, 43, 19.4); }, null, lt(bronze, 0.5), 0.7);
    poly([28.6, 18, 32, 7.4, 35.4, 18], grad(28, 7, 36, 18, lt(bronze, 0.4), dk(bronze, 0.3)), INK, 1.2);
    both(function () { poly([22.4, 20, 23.2, 12.4, 26.6, 18.2], grad(22, 12, 27, 20, lt(bronze, 0.36), dk(bronze, 0.3)), INK, 1.1); });
    glow(32, 16.4, 6, gl, 0.9); circ(32, 16.4, 1.7, rgr(32, 16.4, 1.7, gl, 0.6, 0.2), INK, 0.8); circ(31.5, 15.9, 0.5, '#ffffff', null);
    // the eyes: deep, with a light in them; the brow heavy over them
    both(function (s) {
      oval(26, 27, 2, 1.3, rgr(26, 27, 2, gl, 0.5, 0.3), INK, 0.8); circ(26, 27.1, 0.75, '#3a2408', null); circ(26 - 0.5 * s, 26.6, 0.35, '#ffffff', null); glow(26, 27, 3.6, gl, 0.4);
      path(function () { c.moveTo(21.4, 24.6); c.quadraticCurveTo(26, 21.6, 31, 24.4); }, null, INK, 2.2); path(function () { c.moveTo(21.8, 23.8); c.quadraticCurveTo(26, 21, 30.6, 23.6); }, null, beard, 1);
    });
    // the nose
    path(function () { c.moveTo(30.6, 25); c.quadraticCurveTo(29.4, 30, 28.6, 33); c.quadraticCurveTo(32, 35, 35.4, 33); c.quadraticCurveTo(34.6, 30, 33.4, 25); }, rgr(31, 30, 5, skin, 0.3, 0.36), INK, 1.1);
    // the long beard, in locks, and the moustache over it
    const bd = function () { c.moveTo(21, 31); c.quadraticCurveTo(20, 46, 25, 54); c.quadraticCurveTo(28, 62, 32, 64); c.quadraticCurveTo(36, 62, 39, 54); c.quadraticCurveTo(44, 46, 43, 31); c.quadraticCurveTo(38, 38, 32, 37); c.quadraticCurveTo(26, 38, 21, 31); };
    path(bd, grad(20, 31, 44, 64, lt(beard, 0.1), dk(beard, 0.34)), INK, 1.6);
    within(bd, function () { c.strokeStyle = dk(beard, 0.36); c.lineWidth = 0.7; c.beginPath(); for (let i = 0; i < 9; i++) { const x = 23 + i * 2.25; c.moveTo(x, 36); c.quadraticCurveTo(x + (x - 32) * 0.1, 50, 32 + (x - 32) * 0.5, 63); } c.stroke(); path(function () { c.moveTo(25, 40); c.quadraticCurveTo(25, 50, 29, 58); }, null, 'rgba(255,255,255,0.4)', 0.8); });
    both(function () { path(function () { c.moveTo(32, 34.6); c.quadraticCurveTo(27, 33.4, 23, 39.6); c.quadraticCurveTo(28, 38.6, 32, 37.4); c.closePath(); }, grad(23, 34, 32, 40, lt(beard, 0.16), dk(beard, 0.22)), INK, 1); });
    line([29.6, 38.4, 34.4, 38.4], INK, 1);
  };
})(typeof window !== 'undefined' ? window : globalThis);
