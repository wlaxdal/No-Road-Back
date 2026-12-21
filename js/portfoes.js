// NO ROAD BACK - portraits of the foes redrawn on 2026-12-21: the Giant Crab, the Dune Wurm, the Carrion Vulture and the
// Cliff Lynx (their figures are in js/figfoes.js). Each is a 64 x 64 bust painted with the brushes of js/portraits.js.
(function (root) {
  'use strict';
  const G = root.G;
  if (!G || !G.Portrait || !G.Portrait.lib) return;
  const BEAST = G.Portrait.BEAST, lib = G.Portrait.lib;
  const INK = lib.INK, dk = lib.dk, lt = lib.lt;
  const path = lib.path, poly = lib.poly, circ = lib.circ, oval = lib.oval, line = lib.line, grad = lib.grad, both = lib.both;
  const rgr = lib.rgr, sheen = lib.sheen, within = lib.within, fur = lib.fur;
  function eye(x, y, r, col, s) { circ(x, y, r, rgr(x, y, r, col, 0.3, 0.6), INK, 0.9); circ(x, y, r * 0.5, '#14121a', null); circ(x - r * 0.3 * s, y - r * 0.3, Math.max(0.5, r * 0.24), '#ffffff', null); }

  BEAST.raptor = function (k, P) {
    if (k.bird !== 'vulture') { BEAST.griffin(k, P); return; }
    const c = lib.ctx(), col = P.cloth, d = dk(col, 0.45), skin = k.head, beak = k.beak, ruff = P.trim;
    // hunched wings, and the pale ruff the neck comes out of
    path(function () { c.moveTo(2, 66); c.quadraticCurveTo(0, 38, 17, 33); c.quadraticCurveTo(32, 42, 47, 33); c.quadraticCurveTo(64, 38, 62, 66); c.closePath(); }, grad(6, 34, 54, 66, lt(col, 0.2), dk(col, 0.35)), INK, 1.9);
    both(function () { lib.scallops(5, 46, 4, 5, 5, 4.4, d, 0.9); });
    poly([11, 45, 13, 54, 18, 50, 20, 59, 25, 53, 28, 62, 32, 55, 36, 62, 39, 53, 44, 59, 46, 50, 51, 54, 53, 45, 44, 38, 20, 38], grad(12, 38, 50, 62, lt(ruff, 0.2), dk(ruff, 0.3)), INK, 1.7);
    fur(32, 47, 17, 6, ruff, 30, P.h, 1.57, 4);
    // the bare neck and head, turned to show the hook of the beak
    path(function () { c.moveTo(21, 46); c.quadraticCurveTo(19, 34, 22, 26); c.lineTo(38, 28); c.quadraticCurveTo(36, 38, 40, 46); c.quadraticCurveTo(30, 51, 21, 46); }, grad(20, 28, 40, 46, lt(skin, 0.05), dk(skin, 0.34)), INK, 1.6);
    path(function () { c.moveTo(23, 34); c.quadraticCurveTo(29, 37, 36, 34); c.moveTo(23, 39); c.quadraticCurveTo(30, 42, 37, 39); }, null, dk(skin, 0.4), 0.9);
    path(function () { c.moveTo(36, 13); c.quadraticCurveTo(51, 11, 56, 23); c.quadraticCurveTo(58, 31, 53, 36); c.quadraticCurveTo(51, 28, 45, 27.6); c.lineTo(36, 28); c.closePath(); }, grad(38, 12, 54, 34, lt(beak, 0.3), dk(beak, 0.35)), INK, 1.7);
    path(function () { c.moveTo(50, 17); c.quadraticCurveTo(57, 23, 53, 36); c.quadraticCurveTo(51.6, 28, 48, 27.6); c.closePath(); }, dk(beak, 0.62), null); oval(43, 19.4, 1.8, 0.9, '#2a2018', null, 0, 0.3); line([38, 28, 46, 29.6], INK, 1.2);
    const head = function () { c.moveTo(16, 23); c.quadraticCurveTo(15, 8, 28, 7); c.quadraticCurveTo(40, 7, 41.4, 18); c.quadraticCurveTo(41, 30, 31, 32); c.quadraticCurveTo(18, 32, 16, 23); };
    path(head, rgr(26, 18, 18, skin, 0.28, 0.34), INK, 1.9);
    within(head, function () { for (const q of [[19, 13, 27, 10], [18, 17, 25, 14], [18, 27, 25, 29], [21, 30, 29, 30.6]]) line(q, dk(skin, 0.36), 0.8); });
    for (let i = 0; i < 6; i++) line([19 + i * 3, 9.6 - Math.sin(i / 5 * 3.1) * 2.4, 17.4 + i * 3, 5.6 - Math.sin(i / 5 * 3.1) * 3], d, 0.9);      // a few last hairs
    eye(31, 18, 3.5, '#f0b030', 1); path(function () { c.moveTo(25.6, 14.6); c.quadraticCurveTo(31, 11.6, 37.4, 16.6); }, null, dk(skin, 0.55), 2.2);
  };

  BEAST.crab = function (k, P) {
    const c = lib.ctx(), col = P.cloth, d = dk(col, 0.4), pale = P.trim, leg = k.leg;
    both(function () { for (const q of [[14, 48, 4, 45, 1, 57], [15, 53, 6, 53, 4, 64], [18, 57, 12, 59, 12, 66]]) { line(q, INK, 5.4); line(q, leg, 3.2); } });
    const shell = function () { c.moveTo(8, 44); c.quadraticCurveTo(9, 28, 32, 27); c.quadraticCurveTo(55, 28, 56, 44); c.quadraticCurveTo(50, 62, 32, 62); c.quadraticCurveTo(14, 62, 8, 44); };
    path(shell, rgr(29, 40, 30, col, 0.28, 0.36), INK, 1.9);
    within(shell, function () { oval(32, 58, 18, 9, lt(pale, 0.05), d, 1); for (const q of [[17, 38], [24, 33.6], [32, 32.6], [40, 33.6], [47, 38], [20, 44], [44, 44]]) circ(q[0], q[1], 1.3, pale, null); });
    path(function () { c.moveTo(13, 39); c.quadraticCurveTo(20, 30.6, 33, 30); }, null, 'rgba(255,250,235,0.4)', 1.1);
    // eyes on stalks, and the busy mouth
    both(function (s) { line([25, 33, 23, 23], INK, 5); line([25, 33, 23, 23], col, 2.8); eye(23, 21, 4, k.eye, s); });
    both(function () { path(function () { c.moveTo(32, 50); c.lineTo(25.4, 49); c.quadraticCurveTo(23.6, 57, 32, 59); }, grad(24, 49, 32, 59, lt(col, 0.15), d), INK, 1.2); line([28.6, 50, 28.6, 57], d, 0.8); });
    // the claws, raised at either side
    both(function () {
      line([12, 46, 8, 36], INK, 7.4); line([12, 46, 8, 36], col, 5);
      path(function () { c.moveTo(4, 35); c.quadraticCurveTo(-1, 20, 6, 6); c.quadraticCurveTo(8, 14, 9, 21); c.quadraticCurveTo(10, 14, 17, 9.4); c.quadraticCurveTo(20, 23, 15, 33); c.quadraticCurveTo(10, 38, 4, 35); }, rgr(8, 24, 17, lt(col, 0.08), 0.3, 0.32), INK, 1.7);
      for (const q of [[7.4, 13], [8.4, 17.4], [12, 14.6], [10.2, 18]]) circ(q[0], q[1], 1, pale, null); path(function () { c.moveTo(3.6, 29); c.quadraticCurveTo(2, 19, 5, 12); }, null, 'rgba(255,250,235,0.5)', 0.9);
    });
  };

  BEAST.wurm = function (k, P) {
    const c = lib.ctx(), col = P.cloth, d = dk(col, 0.42), horn = P.trim, sand = k.sand;
    // it rears out of the sand, ring over ring, the maw full to the front
    for (let i = 0; i < 4; i++) oval(32, 62 - i * 6.5, 23 - i * 0.6, 11, rgr(27, 58 - i * 6.5, 26, col, 0.2 + i * 0.03, 0.42), INK, 1.7);
    for (let i = 0; i < 3; i++) both(function () { oval(13.6 + i * 0.4, 60 - i * 6.5, 1.1, 1.5, d, null); });
    path(function () { c.moveTo(-2, 66); c.quadraticCurveTo(8, 53, 20, 60); c.quadraticCurveTo(32, 65, 44, 60); c.quadraticCurveTo(56, 53, 66, 66); c.closePath(); }, grad(0, 55, 0, 66, lt(sand, 0.18), dk(sand, 0.25)), INK, 1.6);
    circ(32, 28, 22.6, rgr(28, 23, 25, col, 0.3, 0.34), INK, 1.9);
    circ(32, 28.6, 15.4, rgr(32, 30, 16, '#7a2420', 0.1, 0.6), INK, 1.6); circ(32, 29, 6.4, '#160506', null);
    for (const r of [[15, 6, 13, 0], [9.6, 4, 11, 0.28]]) for (let i = 0; i < r[2]; i++) { const a = i * Math.PI * 2 / r[2] + r[3], u = Math.cos(a), v = Math.sin(a), w = r[0] === 15 ? 2.2 : 1.5; poly([32 + u * r[0] - v * w, 28.6 + v * r[0] + u * w, 32 + u * (r[0] - r[1]), 28.6 + v * (r[0] - r[1]), 32 + u * r[0] + v * w, 28.6 + v * r[0] - u * w], grad(20, 14, 44, 44, '#fffaf0', '#b8a478'), INK, 0.8); }
    // the four horn plates, sprung open round it
    for (const a of [-2.36, -0.78, 0.78, 2.36]) { c.save(); c.translate(32, 28.6); c.rotate(a); path(function () { c.moveTo(13, -8.6); c.quadraticCurveTo(23, -9, 31, 0); c.quadraticCurveTo(23, 9, 13, 8.6); c.quadraticCurveTo(17.6, 0, 13, -8.6); }, a < 0 ? grad(13, -8, 30, 8, lt(horn, 0.25), dk(horn, 0.22)) : grad(13, -8, 30, 8, horn, dk(horn, 0.4)), INK, 1.6); line([18.4, 0, 27, 0], dk(horn, 0.4), 0.9); c.restore(); }
  };

  BEAST.lynx = function (k, P) {
    const c = lib.ctx(), col = P.cloth, d = dk(col, 0.42), pale = k.belly, spot = k.spot;
    oval(32, 70, 25, 19, rgr(30, 64, 27, dk(col, 0.14), 0.22, 0.4), INK, 1.8); fur(32, 60, 21, 8, col, 40, P.h, 1.57, 3.6);
    // tall ears with black tufts
    both(function () {
      path(function () { c.moveTo(13.6, 25); c.quadraticCurveTo(9.6, 14, 11, 5.6); c.quadraticCurveTo(20, 9.4, 27, 16.6); c.closePath(); }, grad(10, 6, 24, 22, lt(col, 0.12), dk(col, 0.3)), INK, 1.7);
      path(function () { c.moveTo(15.4, 20.6); c.quadraticCurveTo(13, 14, 13.4, 9.8); c.quadraticCurveTo(18.6, 12.6, 22, 16.6); c.closePath(); }, pale, dk(pale, 0.3), 0.8);
      poly([9.6, 9, 9.4, -0.4, 14.6, 7.6], '#1a1820', INK, 1);
    });
    // the ruff at the cheeks
    both(function () { poly([14, 28, 4.6, 36, 10, 38, 5.6, 46, 12, 46, 10.6, 54, 18, 51.4, 22, 57, 28, 48, 28, 30], grad(6, 30, 26, 56, lt(pale, 0.1), dk(pale, 0.28)), INK, 1.6); path(function () { c.moveTo(12, 37); c.lineTo(20, 38); c.moveTo(13.6, 45.6); c.lineTo(21, 43.6); }, null, spot, 1.4); });
    const head = function () { c.moveTo(32, 12.6); c.quadraticCurveTo(47.6, 13, 48.6, 28); c.quadraticCurveTo(48, 43, 37, 48.6); c.quadraticCurveTo(32, 50.6, 27, 48.6); c.quadraticCurveTo(16, 43, 15.4, 28); c.quadraticCurveTo(16.4, 13, 32, 12.6); };
    path(head, rgr(28, 25, 23, col, 0.28, 0.3), INK, 1.9);
    within(head, function () { fur(32, 26, 15, 12, col, 50, P.h + 1, 1.57, 2.8); for (const q of [[27.6, 13, 29, 21], [32, 12, 32, 20], [36.4, 13, 35, 21]]) line(q, spot, 1.6); for (const q of [[21.6, 19], [42.4, 19], [18.6, 34], [45.4, 34]]) circ(q[0], q[1], 1.1, spot, null); });
    both(function () { oval(27.6, 42, 5.4, 4.6, pale, dk(pale, 0.25), 0.9); }); oval(32, 47, 4, 2.8, pale, dk(pale, 0.3), 0.9);
    both(function (s) {
      path(function () { c.moveTo(18.6, 27.6); c.quadraticCurveTo(24, 23, 29.6, 31); c.quadraticCurveTo(23, 33.6, 18.6, 27.6); }, rgr(24.4, 28.6, 5, k.eye, 0.4, 0.4), INK, 1.4); oval(24.8, 28.8, 0.9, 2.2, '#14121a', null); circ(24.8 - 1.2 * s, 27.6, 0.6, '#ffffff', null);
      path(function () { c.moveTo(17.4, 25.4); c.quadraticCurveTo(24, 20.6, 30, 28); }, null, spot, 1.5);
      for (const q of [[23, 41, 9, 39], [23, 43, 8.6, 45], [24, 45, 12, 51]]) line(q, 'rgba(255,255,255,0.75)', 0.6);
      for (const q of [[26, 41], [28, 43.4], [25, 43.8]]) circ(q[0], q[1], 0.45, spot, null);
    });
    poly([28.6, 36.4, 35.4, 36.4, 32, 40.4], rgr(31.4, 37, 4, k.nose, 0.3, 0.35), INK, 1.1); path(function () { c.moveTo(32, 40.4); c.lineTo(32, 43); c.moveTo(27.4, 44.6); c.quadraticCurveTo(30.4, 46, 32, 43); c.quadraticCurveTo(33.6, 46, 36.6, 44.6); }, null, INK, 1.1);
  };
})(typeof window !== 'undefined' ? window : globalThis);
