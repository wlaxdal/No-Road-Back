// NO ROAD BACK - portraits of the beasts among the commons of 2026-12-21: the Mountain Goat, the Messenger Crow, the
// Ostrich, the Weasel and the Young Bull. Each is a 64 x 64 bust painted with the brushes of js/portraits.js.
(function (root) {
  'use strict';
  const G = root.G;
  if (!G || !G.Portrait || !G.Portrait.lib) return;
  const BEAST = G.Portrait.BEAST, lib = G.Portrait.lib;
  const INK = lib.INK, dk = lib.dk, lt = lib.lt, mix = lib.mix;
  const path = lib.path, poly = lib.poly, circ = lib.circ, oval = lib.oval, line = lib.line, grad = lib.grad, both = lib.both;
  const rgr = lib.rgr, ivory = lib.ivory, sheen = lib.sheen, within = lib.within, fur = lib.fur;
  function eye(x, y, r, col, s) { circ(x, y, r, rgr(x, y, r, col, 0.3, 0.6), INK, 0.9); circ(x, y, r * 0.5, '#14121a', null); circ(x - r * 0.3 * s, y - r * 0.3, Math.max(0.5, r * 0.24), '#ffffff', null); }

  // ---------------- the Porcupine: a small blunt face in a great fan of banded quills ----------------
  BEAST.porcupine = function (k, P) {
    const c = lib.ctx(), col = P.cloth, d = dk(col, 0.4), q0 = k.quill, pale = P.trim, R = function (n) { const h = Math.sin(n * 12.9898 + 78.233) * 43758.5453; return h - Math.floor(h); };
    oval(32, 69, 28, 19, rgr(30, 62, 29, dk(col, 0.15), 0.22, 0.4), INK, 1.8); fur(32, 60, 23, 8, col, 40, P.h, 1.57, 3.6);
    for (let row = 0; row < 3; row++) {
      const n = [12, 11, 8][row], r1 = [35, 28, 21][row], r0 = 11;
      for (let i = 0; i < n; i++) {
        const a = Math.PI * (1.0 + 1.0 * (i + 0.5) / n) + (R(i * 2.3 + row * 9) - 0.5) * 0.1, l = r1 - R(i * 3.1 + row) * 5, cx = Math.cos(a), sy = Math.sin(a), at = function (q, w) { const r = r0 + (l - r0) * q; return [32 + cx * r - sy * w, 38 + sy * r + cx * w]; };
        poly(at(0, 1.7).concat(at(0.6, 1.9), at(1, 0), at(0.6, -1.9), at(0, -1.7)), pale, INK, 1);
        for (const b of [[0.02, 0.2], [0.46, 0.66]]) poly(at(b[0], 1.4).concat(at(b[1], 1.45), at(b[1], -1.45), at(b[0], -1.4)), q0, null);
      }
    }
    both(function () { circ(20.6, 33, 4, grad(17, 29, 24, 37, lt(col, 0.12), dk(col, 0.3)), INK, 1.5); circ(20.9, 33.6, 2, dk(col, 0.5), null); });
    const head = function () { c.moveTo(19, 40); c.quadraticCurveTo(19, 27, 32, 27); c.quadraticCurveTo(45, 27, 45, 40); c.quadraticCurveTo(45, 50, 40, 55); c.quadraticCurveTo(32, 60, 24, 55); c.quadraticCurveTo(19, 50, 19, 40); };
    path(head, rgr(30, 38, 20, col, 0.26, 0.3), INK, 1.8);
    within(head, function () { fur(32, 38, 12, 9, col, 40, P.h + 1, 1.57, 2.8); });
    for (const q of [[25.6, 30.4, 21.6, 21.4], [28.8, 29, 27, 18.6], [32, 28.6, 32.2, 17.4], [35.2, 29, 37.2, 19], [38.4, 30.4, 42.4, 21.8]]) { poly([q[0] - 1.2, q[1], q[2], q[3], q[0] + 1.2, q[1]], pale, INK, 0.9); line([q[0], q[1] - 1.4, (q[0] + q[2]) / 2, (q[1] + q[3]) / 2], q0, 1.3); }      // the crest
    both(function (s) { eye(26, 39.4, 2.5, '#5a3a20', s); path(function () { c.moveTo(22.4, 36.6); c.quadraticCurveTo(25.6, 34.8, 29, 37); }, null, d, 1.2); });
    oval(32, 49, 8, 6, rgr(30.6, 47, 8.6, lt(col, 0.34), 0.28, 0.24), INK, 1.4);
    oval(32, 46, 3.6, 2.6, rgr(31, 45, 3.6, k.nose, 0.36, 0.2), INK, 1.1); sheen(30.8, 45, 1.2, 0.6, 0.5);
    path(function () { c.moveTo(32, 48.6); c.lineTo(32, 51); c.moveTo(28.6, 51.4); c.quadraticCurveTo(30.4, 52.8, 32, 51); c.quadraticCurveTo(33.6, 52.8, 35.4, 51.4); }, null, INK, 1);
    both(function () { path(function () { c.moveTo(25.6, 49); c.quadraticCurveTo(18, 47.4, 12.6, 49.6); c.moveTo(25.6, 51); c.quadraticCurveTo(19, 51.6, 14.4, 55); }, null, 'rgba(245,235,210,0.75)', 0.7); });
  };

  // ---------------- the Mountain Goat: a long pale face under great curved horns, and a beard ----------------
  BEAST.goat = function (k, P) {
    const c = lib.ctx(), col = P.cloth, d = dk(col, 0.4), horn = k.horn || '#8a7456';
    oval(32, 70, 28, 20, rgr(30, 62, 30, dk(col, 0.12), 0.22, 0.4), INK, 1.8); fur(32, 60, 24, 9, col, 44, P.h, 1.57, 4.4);
    both(function () {
      const h = function () { c.moveTo(30, 18); c.quadraticCurveTo(27, 5, 16, 4); c.quadraticCurveTo(3, 4.4, 2.4, 19); c.quadraticCurveTo(2.4, 27, 7.4, 31.6); c.quadraticCurveTo(6.6, 23, 9.6, 17); c.quadraticCurveTo(13.4, 11.6, 18, 13.4); c.quadraticCurveTo(21.4, 15.4, 22.4, 21.4); c.closePath(); };
      path(h, grad(4, 4, 28, 28, lt(horn, 0.3), dk(horn, 0.34)), INK, 1.7);
      within(h, function () { for (const q of [[27.4, 8, 21.6, 17.6], [23, 4.6, 18.6, 14.4], [17.6, 3, 15.4, 13.4], [11.6, 3.6, 12.6, 14], [6.4, 7.4, 10.4, 16.4], [2.6, 13.4, 9.4, 19.6], [1.6, 20.4, 8.4, 23.4], [2.6, 26.4, 8, 27]]) line(q, dk(horn, 0.45), 1.1); });
      path(function () { c.moveTo(25, 9); c.quadraticCurveTo(15, 2.6, 7, 11); }, null, 'rgba(255,248,226,0.45)', 0.9);
    });
    both(function () { path(function () { c.moveTo(20.4, 25); c.quadraticCurveTo(11, 25, 6.4, 33); c.quadraticCurveTo(14, 35.4, 21.4, 31); c.closePath(); }, grad(7, 25, 21, 34, lt(col, 0.05), dk(col, 0.28)), INK, 1.5); path(function () { c.moveTo(18.4, 27.4); c.quadraticCurveTo(12.6, 28, 9.6, 32); }, null, '#c89a8c', 1.8); });
    poly([27, 51, 25.6, 57, 28.4, 56, 29.4, 62.6, 32, 59.4, 34, 63.4, 35.4, 56.4, 38.4, 57.4, 37, 51], grad(27, 50, 37, 63, lt(col, 0.2), dk(col, 0.2)), INK, 1.4);
    const head = function () { c.moveTo(20.4, 25); c.quadraticCurveTo(20.6, 15, 32, 15); c.quadraticCurveTo(43.4, 15, 43.6, 25); c.quadraticCurveTo(43, 36, 39, 45); c.quadraticCurveTo(38.4, 53, 32, 53.4); c.quadraticCurveTo(25.6, 53, 25, 45); c.quadraticCurveTo(21, 36, 20.4, 25); };
    path(head, rgr(30, 28, 24, lt(col, 0.1), 0.2, 0.3), INK, 1.9);
    within(head, function () { fur(32, 24, 11, 9, col, 34, P.h + 1, 1.57, 3); path(function () { c.moveTo(29, 24); c.quadraticCurveTo(28.4, 36, 28.6, 44); c.lineTo(35.4, 44); c.quadraticCurveTo(35.6, 36, 35, 24); c.closePath(); }, 'rgba(255,255,255,0.25)', null); });
    poly([27, 15, 28.6, 24, 30.4, 19.6, 32, 26.4, 33.6, 19.6, 35.4, 24, 37, 15], lt(col, 0.2), d, 0.8);
    both(function () { oval(24.6, 29.6, 2.7, 2.2, '#e0b050', INK, 1); c.fillStyle = '#14121a'; c.fillRect(22.9, 28.9, 3.4, 1.3); circ(24, 28.8, 0.5, '#fff', null); line([21, 26.4, 28, 27.6], d, 1.5); });
    path(function () { c.moveTo(27.6, 45); c.quadraticCurveTo(32, 42.4, 36.4, 45); c.quadraticCurveTo(35, 48.8, 32, 49); c.quadraticCurveTo(29, 48.8, 27.6, 45); }, rgr(31.6, 45, 5, '#b88a80', 0.24, 0.3), INK, 1.1);
    both(function () { oval(30, 45.8, 0.9, 1.1, '#2a1818', null); }); path(function () { c.moveTo(32, 49); c.lineTo(32, 50.4); c.moveTo(28.6, 51); c.quadraticCurveTo(32, 49.4, 35.4, 51); }, null, d, 0.9);
  };

  // ---------------- the Messenger Crow: head turned to show the beak, a letter tube on its cord ----------------
  BEAST.crow = function (k, P) {
    const c = lib.ctx(), col = P.cloth, d = dk(col, 0.45), hi = k.sheen || '#5a6aa0', bk = k.beak || '#4a4c56', cord = k.cord || '#c23a30', brass = k.brass || '#e0b850';
    // folded wings and breast
    const body = function () { c.moveTo(4, 66); c.quadraticCurveTo(5, 44, 20, 36); c.lineTo(42, 36); c.quadraticCurveTo(58, 45, 59, 66); c.closePath(); };
    path(body, grad(8, 38, 52, 66, lt(col, 0.18), dk(col, 0.3)), INK, 1.9);
    within(body, function () { lib.scallops(6, 46, 11, 5, 4.9, 4, d, 0.9); lib.scallops(6.4, 45.4, 11, 5, 4.9, 4, hi, 0.5); });
    for (let i = 0; i < 4; i++) path(function () { c.moveTo(6 + i * 3, 66); c.quadraticCurveTo(5 + i * 3, 52 + i, 14 + i * 2, 44 + i * 2); }, null, i % 2 ? d : hi, 1);
    // the shaggy throat
    poly([17, 34, 16, 45, 21, 41.4, 23, 50, 27.4, 44, 31, 52, 34, 44, 38.6, 48.6, 40, 40, 45, 42, 44, 32], grad(17, 34, 44, 52, lt(col, 0.1), d), INK, 1.4);
    // the head, and a great dark beak to the right
    const beakT = function () { c.moveTo(39, 17.6); c.quadraticCurveTo(51, 15, 62.6, 28.6); c.quadraticCurveTo(52, 28, 39.4, 29.6); c.closePath(); };
    path(function () { c.moveTo(39, 28.6); c.quadraticCurveTo(50, 28, 59, 29.8); c.quadraticCurveTo(50, 35, 38.4, 34.6); c.closePath(); }, grad(38, 28, 50, 36, dk(bk, 0.15), dk(bk, 0.5)), INK, 1.5);
    path(beakT, grad(40, 15, 54, 30, lt(bk, 0.34), dk(bk, 0.3)), INK, 1.7);
    path(function () { c.moveTo(43, 18.8); c.quadraticCurveTo(52, 18.6, 58.6, 25); }, null, 'rgba(255,255,255,0.5)', 1); oval(45.6, 22.8, 1.9, 0.9, '#14141a', null, 0, 0.2);
    const head = function () { c.moveTo(14, 30); c.quadraticCurveTo(12, 9.4, 30, 8.4); c.quadraticCurveTo(42, 9, 43.4, 20); c.quadraticCurveTo(44, 33, 37, 38); c.quadraticCurveTo(20, 43, 14, 30); };
    path(head, rgr(26, 19, 22, lt(col, 0.08), 0.26, 0.35), INK, 1.9);
    within(head, function () { fur(26, 22, 14, 13, hi, 40, P.h + 2, 2.6, 3.4); path(function () { c.moveTo(18, 17); c.quadraticCurveTo(23, 10.6, 32, 11); }, null, lt(hi, 0.4), 1.3); });
    poly([37, 18, 46, 20.6, 41, 22.4, 45.4, 25, 38, 26], col, d, 0.7);
    circ(31.4, 21.6, 4.1, rgr(31.4, 21.6, 4.1, k.eye || '#e8e4d8', 0.2, 0.3), INK, 1.3); circ(32.2, 21.8, 2.2, '#0e0d14', null); circ(31.2, 20.6, 0.85, '#fff', null); line([26.4, 17.4, 36, 18.6], d, 2);
    // the tube
    path(function () { c.moveTo(15, 46); c.quadraticCurveTo(28, 56, 44, 45); }, null, INK, 3); path(function () { c.moveTo(15, 46); c.quadraticCurveTo(28, 56, 44, 45); }, null, cord, 1.7);
    c.save(); c.translate(30, 56.4); c.rotate(-0.12);
    lib.rr(-10, -3.6, 20, 7.2, 1.6, grad(0, -4, 0, 4, lt(P.trim, 0.25), dk(P.trim, 0.3)), INK, 1.5); for (const x of [-11.4, 7.4]) lib.rr(x, -4.5, 4, 9, 1, grad(0, -4.5, 0, 4.5, lt(brass, 0.35), dk(brass, 0.3)), INK, 1.2); circ(0, 0, 2.1, cord, INK, 0.8);
    c.restore();
  };

  // ---------------- the Ostrich: a long bare neck, huge lashes, a flat beak and no idea at all ----------------
  BEAST.ostrich = function (k, P) {
    const c = lib.ctx(), col = P.cloth, skin = k.skin || '#d89a8a', sd = dk(skin, 0.36), pl = k.plume || '#f2ece0', bk = k.beak || '#e0b070';
    both(function () { for (const q of [[8, 60, 9, 5, -0.6], [4, 53, 8, 4.4, -0.9], [13, 54, 7, 4, -0.7]]) oval(q[0], q[1], q[2], q[3], rgr(q[0], q[1], q[2], pl, 0.1, 0.3), INK, 1.3, q[4]); });
    oval(32, 70, 25, 17, rgr(30, 62, 27, lt(col, 0.1), 0.24, 0.35), INK, 1.8); fur(32, 61, 21, 7, lt(col, 0.2), 40, P.h, 1.57, 4);
    const neck = function () { c.moveTo(25.6, 34); c.quadraticCurveTo(26.4, 46, 23, 57); c.quadraticCurveTo(32, 61, 41, 57); c.quadraticCurveTo(37.6, 46, 38.4, 34); c.closePath(); };
    path(neck, grad(24, 40, 41, 46, lt(skin, 0.16), dk(skin, 0.24)), INK, 1.7);
    within(neck, function () { for (const y of [41, 45, 49, 53]) path(function () { c.moveTo(26, y); c.quadraticCurveTo(32, y + 1.8, 38.4, y); }, null, sd, 0.8); });
    poly([21, 56, 23, 60.6, 26, 57, 29, 62, 32, 58, 35, 62, 38, 57, 41, 60.6, 43, 56, 32, 53.4], pl, INK, 1.2);
    for (const q of [[25, 13, 21, 5], [28, 11, 26, 2.6], [32, 10.4, 32, 1.4], [36, 11, 38, 2.6], [39, 13, 43, 5]]) { line(q, INK, 2.2); line(q, lt(col, 0.25), 1); }
    const head = function () { c.moveTo(16.4, 24); c.quadraticCurveTo(17, 10.4, 32, 10.4); c.quadraticCurveTo(47, 10.4, 47.6, 24); c.quadraticCurveTo(46.4, 36.4, 32, 37); c.quadraticCurveTo(17.6, 36.4, 16.4, 24); };
    path(head, rgr(29, 21, 21, skin, 0.26, 0.3), INK, 1.9); within(head, function () { fur(32, 16, 13, 5, col, 26, P.h + 2, undefined, 2.4); });
    const beak = function () { c.moveTo(20.4, 32); c.quadraticCurveTo(22.6, 25.6, 32, 25); c.quadraticCurveTo(41.4, 25.6, 43.6, 32); c.quadraticCurveTo(42, 39.6, 32, 40.6); c.quadraticCurveTo(22, 39.6, 20.4, 32); };
    path(beak, grad(22, 25, 42, 41, lt(bk, 0.24), dk(bk, 0.26)), INK, 1.7);
    path(function () { c.moveTo(21.4, 33.6); c.quadraticCurveTo(26, 35.6, 32, 35.4); c.quadraticCurveTo(38, 35.6, 42.6, 33.6); }, null, INK, 1.2); both(function () { oval(28.8, 29.4, 0.9, 1.5, '#3a2418', null, 0, 0.25); }); sheen(29, 27.4, 3.6, 1, 0.35);
    both(function (s) {
      circ(19.6, 21.6, 6.2, '#fdf8ee', INK, 1.5); circ(20.4, 22, 4.3, rgr(20.4, 22, 4.3, '#7a4a26', 0.2, 0.5), null); circ(20.6, 22, 2.5, '#100c0e', null); circ(20.6 - 1.4 * s, 20.2, 1.2, '#fff', null);
      path(function () { c.moveTo(13.2, 20.8); c.quadraticCurveTo(17.4, 13.4, 25.8, 18.6); }, null, INK, 2.2);
      for (const q of [[13.6, 19.4, 10.4, 17], [15.2, 17.4, 12.8, 13.8], [17.6, 16, 16.4, 12]]) line(q, INK, 1.2);
    });
  };

  // ---------------- the Weasel: small round ears, a cream chin, needle teeth ----------------
  BEAST.weasel = function (k, P) {
    const c = lib.ctx(), col = P.cloth, d = dk(col, 0.4), cr = P.trim;
    const neck = function () { c.moveTo(14, 66); c.quadraticCurveTo(20, 50, 18, 36); c.lineTo(46, 36); c.quadraticCurveTo(44, 50, 50, 66); c.closePath(); };
    path(neck, grad(14, 40, 50, 66, lt(col, 0.1), dk(col, 0.28)), INK, 1.8);
    within(neck, function () { path(function () { c.moveTo(24, 40); c.quadraticCurveTo(22, 54, 24, 66); c.lineTo(40, 66); c.quadraticCurveTo(42, 54, 40, 40); c.closePath(); }, cr, null); fur(32, 56, 7, 10, dk(cr, 0.1), 20, P.h, 1.57, 3); fur(19, 56, 4, 10, col, 14, P.h + 1, 1.57, 3); fur(45, 56, 4, 10, col, 14, P.h + 2, 1.57, 3); });
    both(function () { circ(15.4, 17.4, 6.6, rgr(15, 17, 6.6, col, 0.2, 0.34), INK, 1.7); circ(16, 18.2, 3.8, rgr(16, 18, 3.8, '#d8a088', 0.1, 0.3), null); });
    const head = function () { c.moveTo(10.6, 30); c.quadraticCurveTo(11, 11.6, 32, 11.4); c.quadraticCurveTo(53, 11.6, 53.4, 30); c.quadraticCurveTo(51, 40, 41, 45); c.quadraticCurveTo(37, 51.6, 32, 51.6); c.quadraticCurveTo(27, 51.6, 23, 45); c.quadraticCurveTo(13, 40, 10.6, 30); };
    path(head, rgr(29, 25, 28, col, 0.26, 0.3), INK, 1.9);
    within(head, function () { fur(32, 22, 19, 11, col, 60, P.h + 3, undefined, 3); both(function () { path(function () { c.moveTo(9, 35); c.quadraticCurveTo(21, 34, 27.6, 38.6); c.lineTo(30, 54); c.lineTo(12, 54); c.closePath(); }, cr, null); }); path(function () { c.moveTo(26, 42); c.lineTo(38, 42); c.lineTo(40, 54); c.lineTo(24, 54); c.closePath(); }, cr, null); });
    both(function (s) { circ(21.6, 28.6, 3.9, rgr(21.6, 28.6, 3.9, '#3a1e14', 0.3, 0.5), INK, 1.1); circ(21.8, 28.8, 2.4, '#0c080a', null); circ(21.6 - 1.2 * s, 27.2, 1.15, '#fff', null); line([16.6, 23.6, 26.4, 25.6], d, 1.8); });
    path(function () { c.moveTo(25.4, 44.4); c.quadraticCurveTo(32, 42.4, 38.6, 44.4); c.quadraticCurveTo(37, 50, 32, 50.4); c.quadraticCurveTo(27, 50, 25.4, 44.4); }, rgr(32, 47, 6, '#8a2428', 0.2, 0.4), INK, 1.2);
    both(function () { poly([27, 44, 28.4, 48.6, 29.8, 43.8], '#fffbe8', INK, 0.6); });
    path(function () { c.moveTo(28, 37.6); c.quadraticCurveTo(32, 35.4, 36, 37.6); c.quadraticCurveTo(35, 41.6, 32, 42); c.quadraticCurveTo(29, 41.6, 28, 37.6); }, rgr(31, 38, 4.4, '#3a2226', 0.3, 0.4), INK, 1.2); sheen(30.8, 38, 1.4, 0.7, 0.5);
    both(function () { for (const q of [[24, 40, 6, 37.4], [24, 41.6, 5, 42.4], [24.6, 43, 8, 47.4]]) line(q, 'rgba(255,248,232,0.75)', 0.6); });
  };

  // ---------------- the Young Bull: short horns, a curly brow, a ring, and a temper ----------------
  BEAST.youngbull = function (k, P) {
    const c = lib.ctx(), col = P.cloth, d = dk(col, 0.42), mane = k.mane || '#3a2018', sn = k.snout || '#b88a7c', rope = P.trim;
    oval(32, 70, 31, 22, rgr(30, 60, 33, dk(col, 0.06), 0.24, 0.4), INK, 1.9); fur(32, 58, 27, 9, col, 46, P.h, 1.57, 3);
    both(function () { path(function () { c.moveTo(18.6, 27); c.quadraticCurveTo(9, 25, 2.6, 31); c.quadraticCurveTo(8, 38.4, 19, 34); c.closePath(); }, grad(3, 26, 19, 36, lt(col, 0.1), dk(col, 0.3)), INK, 1.6); path(function () { c.moveTo(16, 30); c.quadraticCurveTo(10.4, 29.4, 6.6, 31.8); }, null, '#c08a7a', 2); });
    both(function () { path(function () { c.moveTo(21.4, 21.4); c.quadraticCurveTo(9.4, 21.6, 6.4, 7); c.quadraticCurveTo(13.4, 14.6, 24, 12.8); c.closePath(); }, ivory(7, 7, 23, 22), INK, 1.7); path(function () { c.moveTo(6.4, 7); c.quadraticCurveTo(7.6, 12.4, 10.6, 15.6); c.lineTo(12.4, 12.8); c.quadraticCurveTo(9, 10.6, 6.4, 7); }, '#4a3a2c', null); });
    const head = function () { c.moveTo(17, 23); c.quadraticCurveTo(18, 11, 32, 11); c.quadraticCurveTo(46, 11, 47, 23); c.quadraticCurveTo(46.4, 34, 42.6, 42); c.quadraticCurveTo(45, 55, 32, 55.4); c.quadraticCurveTo(19, 55, 21.4, 42); c.quadraticCurveTo(17.6, 34, 17, 23); };
    path(head, rgr(29, 27, 27, col, 0.26, 0.32), INK, 1.9);
    within(head, function () { fur(32, 28, 13, 12, col, 40, P.h + 1, 1.57, 2.6); });
    for (const q of [[25, 14, 4], [30, 12.4, 4.4], [36, 12.8, 4.2], [40, 15.4, 3.6], [27.6, 18.4, 4], [33, 18.6, 4.4], [37.6, 19.4, 3.4], [31, 23, 3.2]]) { circ(q[0], q[1], q[2], rgr(q[0], q[1], q[2], mane, 0.3, 0.3), INK, 0.9); path(function () { c.arc(q[0], q[1], q[2] * 0.5, 0.4, 4.4); }, null, lt(mane, 0.32), 0.8); }
    both(function (s) { eye(23, 30.4, 2.8, '#c8502a', s); path(function () { c.moveTo(17.8, 25.4); c.lineTo(28, 29.4); }, null, INK, 2.6); path(function () { c.moveTo(18.2, 25.2); c.lineTo(27.6, 28.8); }, null, d, 1.4); });
    oval(32, 47, 11, 7.6, rgr(30.6, 45, 12, sn, 0.26, 0.3), INK, 1.7); sheen(29, 42.6, 3.6, 1.1, 0.35);
    both(function () { oval(26.8, 46.2, 2.2, 2.8, '#2a1416', null, 0, 0.4); path(function () { c.arc(26.8, 46.2, 3, 2.4, 5); }, null, dk(sn, 0.35), 0.8); });
    path(function () { c.arc(32, 50.4, 4.6, 0.05, 3.1); }, null, INK, 3.4); path(function () { c.arc(32, 50.4, 4.6, 0.05, 3.1); }, null, '#e6c050', 2); path(function () { c.arc(32, 50.4, 4.6, 1.8, 2.7); }, null, '#fff4c4', 0.8);
    path(function () { c.moveTo(5, 60); c.quadraticCurveTo(32, 68, 59, 60); }, null, INK, 5); path(function () { c.moveTo(5, 60); c.quadraticCurveTo(32, 68, 59, 60); }, null, rope, 3.2);
    for (let i = 0; i < 12; i++) { const x = 8 + i * 4.3, y = 60 + (1 - Math.pow((x - 32) / 27, 2)) * 4; line([x - 1, y - 1.3, x + 1.2, y + 1.4], dk(rope, 0.4), 0.8); }
  };
})(typeof window !== 'undefined' ? window : globalThis);
