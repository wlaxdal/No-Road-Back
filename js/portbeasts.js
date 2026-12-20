// NO ROAD BACK - portraits of the soldiers that are beasts, part one: the Bristleback Boar, the Great Elk, the Sabrecat,
// the Great Armadillo and the War Rhino. Each is a 64 x 64 bust, face-on, painted with the brushes of js/portraits.js.
(function (root) {
  'use strict';
  const G = root.G;
  if (!G || !G.Portrait || !G.Portrait.lib) return;
  const BEAST = G.Portrait.BEAST, lib = G.Portrait.lib;
  const TAU = lib.TAU, INK = lib.INK, dk = lib.dk, lt = lib.lt, mix = lib.mix;
  const path = lib.path, poly = lib.poly, circ = lib.circ, oval = lib.oval, line = lib.line, grad = lib.grad, glow = lib.glow, both = lib.both;
  const rgr = lib.rgr, ivory = lib.ivory, sheen = lib.sheen, within = lib.within, fur = lib.fur, eyeBall = lib.eyeBall;
  function rnd(n) { const h = Math.sin(n * 12.9898 + 78.233) * 43758.5453; return h - Math.floor(h); }
  // a small dark eye with its point of light and a heavy brow over it
  function eye(x, y, r, col, s) { circ(x, y, r, rgr(x, y, r, col, 0.3, 0.6), INK, 0.9); circ(x, y, r * 0.5, '#14121a', null); circ(x - r * 0.3 * s, y - r * 0.3, Math.max(0.5, r * 0.24), '#ffffff', null); }

  // ---------------- the Bristleback Boar: a fan of quills behind a long-snouted head ----------------
  BEAST.bristleboar = function (k, P) {
    const c = lib.ctx(), col = P.cloth, d = dk(col, 0.4), q0 = k.quill || '#33241a', tip = P.trim;
    oval(32, 68, 27, 17, rgr(30, 64, 28, d, 0.22, 0.4), INK, 1.8); fur(32, 59, 23, 6, d, 30, P.h, 1.57, 3.2);
    // the quills: a long row behind, a shorter one before it, each pale at its point
    for (let row = 0; row < 2; row++) {
      const n = row ? 12 : 15, r0 = row ? 13 : 10, r1 = row ? 25 : 34, w = row ? 1.9 : 2.1;
      for (let i = 0; i < n; i++) {
        const a = Math.PI * (1.08 + 0.84 * (i + (row ? 0.5 : 0)) / (n - (row ? 0 : 1))) - (row ? 0.07 : 0.12), l = r1 - rnd(i * 3.1 + row) * 4, cx = Math.cos(a), sy = Math.sin(a);
        const bx = 32 + cx * r0, by = 31 + sy * r0, tx = 32 + cx * l, ty = 31 + sy * l, mx = 32 + cx * (r0 + (l - r0) * 0.62), my = 31 + sy * (r0 + (l - r0) * 0.62);
        poly([bx - sy * w, by + cx * w, tx, ty, bx + sy * w, by - cx * w], grad(bx, by, tx, ty, dk(q0, 0.1), lt(q0, 0.16)), INK, 1.1);
        poly([mx - sy * w * 0.34, my + cx * w * 0.34, tx - cx * 0.6, ty - sy * 0.6, mx + sy * w * 0.34, my - cx * w * 0.34], tip, null);
        line([bx - sy * w * 0.3 + cx * 2, by + cx * w * 0.3 + sy * 2, mx - sy * w * 0.12, my + cx * w * 0.12], 'rgba(255,240,210,0.22)', 0.6);
      }
    }
    both(function () { poly([19.5, 25, 10.5, 18.5, 22.5, 17.5], grad(10, 18, 22, 25, lt(col, 0.1), dk(col, 0.26)), INK, 1.6); poly([18.6, 22.8, 13.6, 19.6, 20.6, 19], dk(col, 0.5), null); });
    const head = function () { c.moveTo(18.5, 27); c.quadraticCurveTo(18, 14.5, 32, 14.5); c.quadraticCurveTo(46, 14.5, 45.5, 27); c.quadraticCurveTo(45, 40, 40.5, 48); c.quadraticCurveTo(32, 57, 23.5, 48); c.quadraticCurveTo(19, 40, 18.5, 27); };
    path(head, rgr(30, 30, 25, col, 0.24, 0.3), INK, 1.8);
    within(head, function () { fur(32, 25, 13, 10, col, 46, P.h + 1, 1.57, 3); fur(32, 48, 8, 5, col, 10, P.h + 3, 1.57, 2.4); });
    // short quills stand up between the ears
    for (const q of [[27, 17.5, 25, 8.5], [31, 16.5, 30.4, 6], [35, 16.5, 35.6, 6.5], [38.6, 17.5, 40.6, 9.5]]) { poly([q[0] - 1.5, q[1], q[2], q[3], q[0] + 1.5, q[1]], dk(q0, 0.05), INK, 1); line([(q[0] + q[2]) / 2, (q[1] + q[3]) / 2 - 0.6, q[2], q[3] + 0.9], tip, 1.1); }
    both(function (s) { eye(25.6, 28.5, 2.1, '#d8a040', s); line([22, 24.6, 29, 26], d, 1.6); });
    path(function () { c.moveTo(27.5, 35); c.quadraticCurveTo(32, 33.2, 36.5, 35); }, null, d, 0.9);
    both(function () { path(function () { c.moveTo(25.5, 49.5); c.quadraticCurveTo(18.5, 48.5, 19.5, 39.5); c.quadraticCurveTo(22.6, 44, 27.5, 46); c.closePath(); }, ivory(19, 40, 26, 50), INK, 1.3); });
    oval(32, 45.5, 8, 6, rgr(31, 44.5, 8.6, k.snout || lt(col, 0.3), 0.3, 0.32), INK, 1.6); sheen(29.6, 42.2, 2.8, 1, 0.32);
    both(function () { oval(28.8, 45.6, 1.5, 2.2, '#17141c', null); path(function () { c.arc(28.8, 45.6, 2.2, 0.3, 2.4); }, null, 'rgba(255,255,255,0.22)', 0.6); });
  };

  // ---------------- the Great Elk: broad antlers hung with moss, a pale ruff, a green light about them ----------------
  BEAST.greatelk = function (k, P) {
    const c = lib.ctx(), col = P.cloth, d = dk(col, 0.4), ruff = P.trim, bone = k.antler || '#bea272', moss = k.moss || '#5a8a3a', leaf = k.leaf || '#8ac850', shine = k.glow || '#8cf07a';
    glow(13, 13, 17, shine, 0.5); glow(51, 13, 17, shine, 0.5);
    // the antlers: a beam out from the brow, a blade of bone, tines along its upper edge
    both(function () {
      path(function () {
        c.moveTo(27.5, 16.5); c.lineTo(21, 15.5); c.lineTo(20.4, 8.4); c.quadraticCurveTo(17.6, 14, 15.6, 3.4); c.quadraticCurveTo(13.4, 12, 10, 1.6); c.quadraticCurveTo(9, 11, 4.6, 3); c.quadraticCurveTo(5, 12.6, 0.6, 10.4);
        c.quadraticCurveTo(1.6, 21.5, 12, 22.4); c.quadraticCurveTo(20, 23, 27.5, 20.5); c.closePath();
      }, grad(2, 2, 22, 24, lt(bone, 0.3), dk(bone, 0.3)), INK, 1.6);
      path(function () { c.moveTo(25, 18.5); c.quadraticCurveTo(14, 19.6, 5, 15); c.moveTo(15.4, 17.6); c.lineTo(15.4, 9); c.moveTo(10.4, 16.4); c.lineTo(9.8, 7.6); c.moveTo(19.6, 18.2); c.lineTo(20, 12); }, null, dk(bone, 0.36), 0.7);
      path(function () { c.moveTo(4, 12); c.quadraticCurveTo(5, 17.6, 12, 19.6); }, null, 'rgba(255,250,230,0.4)', 0.8);
      // moss lies on the blade and hangs from it; leaves caught on the tines
      path(function () { c.moveTo(6, 18.6); c.quadraticCurveTo(8, 14, 13, 16); c.quadraticCurveTo(16, 18, 14.6, 21.6); c.quadraticCurveTo(12.4, 26.5, 11.4, 22); c.quadraticCurveTo(9.4, 25, 8.6, 21); c.quadraticCurveTo(6.4, 21.6, 6, 18.6); }, grad(6, 14, 14, 26, lt(moss, 0.22), dk(moss, 0.3)), dk(moss, 0.6), 0.9);
      oval(18.6, 13.4, 2.2, 1.3, moss, dk(moss, 0.6), 0.7, 0.3);
      oval(8.6, 5, 2.6, 1.2, leaf, dk(leaf, 0.55), 0.8, -0.9); oval(16.6, 6, 2.4, 1.1, lt(leaf, 0.14), dk(leaf, 0.55), 0.8, 0.7);
    });
    // the neck and its pale ruff
    oval(32, 68, 24, 20, rgr(30, 62, 26, d, 0.22, 0.4), INK, 1.8);
    path(function () { c.moveTo(12, 66); c.lineTo(13, 50); c.lineTo(17, 54.5); c.lineTo(18.6, 46); c.lineTo(22.6, 51.6); c.lineTo(25.6, 44.5); c.lineTo(29, 51); c.lineTo(32, 45); c.lineTo(35, 51); c.lineTo(38.4, 44.5); c.lineTo(41.4, 51.6); c.lineTo(45.4, 46); c.lineTo(47, 54.5); c.lineTo(51, 50); c.lineTo(52, 66); c.closePath(); }, grad(12, 44, 52, 66, lt(ruff, 0.3), dk(ruff, 0.22)), INK, 1.6);
    fur(32, 58, 18, 7, ruff, 34, P.h, 1.57, 3.6);
    // ears held out to the side
    both(function () { path(function () { c.moveTo(23.5, 24.5); c.quadraticCurveTo(15, 18.5, 9.5, 24.5); c.quadraticCurveTo(15.5, 30, 23.5, 28); c.closePath(); }, grad(10, 20, 23, 29, lt(col, 0.1), dk(col, 0.26)), INK, 1.5); path(function () { c.moveTo(21.5, 25.6); c.quadraticCurveTo(16, 22.6, 12.6, 24.8); c.quadraticCurveTo(16.6, 27.4, 21.5, 26.8); c.closePath(); }, dk(col, 0.5), null); });
    // the long face
    const head = function () { c.moveTo(22.5, 24); c.quadraticCurveTo(22, 12.5, 32, 12.5); c.quadraticCurveTo(42, 12.5, 41.5, 24); c.quadraticCurveTo(41.5, 36, 38.6, 46); c.quadraticCurveTo(37.6, 54, 32, 54); c.quadraticCurveTo(26.4, 54, 25.4, 46); c.quadraticCurveTo(22.5, 36, 22.5, 24); };
    path(head, rgr(30, 28, 24, col, 0.26, 0.3), INK, 1.8);
    within(head, function () { fur(32, 26, 10, 12, col, 50, P.h + 1, 1.57, 3); path(function () { c.moveTo(29.6, 15); c.quadraticCurveTo(32, 30, 30.4, 42); c.lineTo(33.6, 42); c.quadraticCurveTo(32, 30, 34.4, 15); c.closePath(); }, 'rgba(255,240,214,0.14)', null); });
    oval(32, 47.6, 6.6, 6, rgr(31, 46.6, 7, lt(col, 0.34), 0.3, 0.26), null);
    both(function (s) { oval(26.4, 28, 2.5, 2.9, rgr(26.4, 28, 2.8, '#4a2e16', 0.3, 0.6), INK, 1); oval(26.5, 28.2, 1.3, 1.7, '#14121a', null); circ(26.4 - 0.8 * s, 26.9, 0.7, '#ffffff', null); path(function () { c.moveTo(23.4, 25.4); c.quadraticCurveTo(26.4, 23.2, 29.4, 25.6); }, null, d, 1.3); glow(26.4, 28, 4.4, shine, 0.22); });
    path(function () { c.moveTo(27.4, 47); c.quadraticCurveTo(32, 43.6, 36.6, 47); c.quadraticCurveTo(36.4, 51.4, 32, 51.6); c.quadraticCurveTo(27.6, 51.4, 27.4, 47); }, rgr(31, 47, 5, '#3a2c2c', 0.3, 0.5), INK, 1.1); sheen(30.4, 46.4, 1.6, 0.7, 0.4);
    both(function () { oval(29.8, 48.6, 1, 1.4, '#120e12', null); });
    line([32, 51.6, 32, 53.4], INK, 1);
    for (const s of [[5, 30, 1], [58, 27, 0.8], [55, 38, 0.6]]) { glow(s[0], s[1], s[2] * 4, shine, 0.6); circ(s[0], s[1], s[2] * 0.7, lt(shine, 0.5), null); }
  };

  // ---------------- the Sabrecat: a broad tawny face over two long fangs ----------------
  BEAST.sabrecat = function (k, P) {
    const c = lib.ctx(), col = P.cloth, d = dk(col, 0.4), st = P.trim, eyeC = k.eye || '#f0d040';
    oval(32, 68, 29, 19, rgr(30, 64, 30, d, 0.22, 0.4), INK, 1.8); fur(32, 58, 25, 7, d, 34, P.h, 1.57, 3.4);
    both(function () { path(function () { c.moveTo(14.5, 22); c.quadraticCurveTo(11, 8, 17.5, 7.5); c.quadraticCurveTo(24, 9, 27, 15); c.closePath(); }, grad(12, 8, 26, 22, lt(col, 0.12), dk(col, 0.28)), INK, 1.7); path(function () { c.moveTo(16.4, 18.6); c.quadraticCurveTo(14.6, 11.4, 18, 11); c.quadraticCurveTo(21.4, 12.4, 23.4, 16); c.closePath(); }, dk(col, 0.55), null); });
    // cheek ruffs
    both(function () { poly([15.5, 31, 7.5, 34.5, 13.5, 37.4, 8, 42.4, 15.5, 43.4, 12.6, 49, 21, 46], grad(8, 31, 20, 49, lt(col, 0.2), dk(col, 0.16)), INK, 1.5); });
    const head = function () { c.moveTo(14.5, 28); c.quadraticCurveTo(14, 12, 32, 12); c.quadraticCurveTo(50, 12, 49.5, 28); c.quadraticCurveTo(49.5, 39, 43, 45); c.quadraticCurveTo(32, 51.5, 21, 45); c.quadraticCurveTo(14.5, 39, 14.5, 28); };
    path(head, rgr(30, 28, 25, col, 0.26, 0.3), INK, 1.8);
    within(head, function () {
      fur(32, 28, 17, 15, col, 76, P.h + 1, undefined, 3);
      // faint stripes on the brow and cheeks
      c.globalAlpha = 0.75;
      poly([32, 13.4, 33.2, 18, 32, 22, 30.8, 18], st, null); poly([27.4, 14.6, 29, 18, 28.6, 21.4, 26.8, 18.4], st, null); poly([36.6, 14.6, 37.2, 18.4, 35.4, 21.4, 35, 18], st, null);
      both(function () { poly([14.6, 27.6, 20.4, 29.6, 20.4, 31, 14.6, 30], st, null); poly([14.8, 33.6, 20, 34.4, 19.8, 35.8, 15.4, 36], st, null); });
      c.globalAlpha = 1;
    });
    // the muzzle, paler, and the heavy upper lip the fangs hang from
    oval(32, 41, 10.4, 7.6, rgr(31, 39.6, 11, lt(col, 0.44), 0.3, 0.22), null);
    both(function () {
      path(function () { c.moveTo(27.4, 43); c.quadraticCurveTo(22.6, 44, 23.6, 53); c.quadraticCurveTo(24.4, 60, 26.6, 63.4); c.quadraticCurveTo(29.4, 57, 30, 44.6); c.closePath(); }, grad(23, 43, 30, 62, '#fffaf0', '#b8a478'), INK, 1.4);
      path(function () { c.moveTo(26, 46); c.quadraticCurveTo(25, 53, 26.6, 59.6); }, null, 'rgba(255,255,255,0.7)', 0.8);
      path(function () { c.moveTo(32, 42.4); c.quadraticCurveTo(27.4, 47.4, 21.6, 43.4); c.quadraticCurveTo(21.4, 38.6, 26.4, 37); c.quadraticCurveTo(30.6, 36.6, 32, 39.6); c.closePath(); }, rgr(26, 39.6, 7, lt(col, 0.5), 0.3, 0.24), INK, 1.3);
      for (const q of [[24.4, 40.2], [26.6, 41.6], [24.6, 42.6]]) circ(q[0], q[1], 0.36, d, null);
      line([24, 41, 11, 38.4], 'rgba(255,255,255,0.75)', 0.5); line([24, 42.4, 11.4, 43.6], 'rgba(255,255,255,0.75)', 0.5);
    });
    path(function () { c.moveTo(28.4, 34.6); c.quadraticCurveTo(32, 33.4, 35.6, 34.6); c.quadraticCurveTo(34.4, 39, 32, 39.6); c.quadraticCurveTo(29.6, 39, 28.4, 34.6); }, rgr(31.4, 36, 4, '#b8626a', 0.3, 0.4), INK, 1.1); sheen(31, 35.4, 1.3, 0.55, 0.45);
    line([32, 39.6, 32, 42.4], INK, 1.1);
    // the eyes, under a hunter's brow
    both(function (s) { eyeBall(24.6, 27.6, 3, eyeC, true, s); line([20, 23.4, 28.6, 25], d, 1.9); path(function () { c.moveTo(27.6, 29.4); c.quadraticCurveTo(29, 31.4, 29.4, 34); }, null, dk(col, 0.5), 1); });
  };

  // ---------------- the Great Armadillo: the rim of the shell behind a long plated snout ----------------
  BEAST.armadillo = function (k, P) {
    const c = lib.ctx(), col = P.cloth, seam = k.seam || dk(col, 0.5), skin = k.skin || '#8a7464', rimC = P.trim;
    // the shell, seen from the front: the shoulder shield as an arch, its scutes in rows, a rim of larger plates
    const shell = function () { c.moveTo(1, 66); c.quadraticCurveTo(-1, 6, 32, 5); c.quadraticCurveTo(65, 6, 63, 66); c.closePath(); };
    path(shell, rgr(27, 26, 42, col, 0.3, 0.42), INK, 1.9);
    within(shell, function () {
      // bands running back over the dome
      for (let i = 1; i <= 4; i++) { const r = 31 - i * 5.6; path(function () { c.ellipse(32, 44, r * 1.02, r * 1.16, 0, Math.PI, TAU); }, null, seam, 1.1); path(function () { c.ellipse(32, 45, r * 1.02, r * 1.16, 0, Math.PI * 1.1, Math.PI * 1.6); }, null, 'rgba(255,246,220,0.26)', 0.7); }
      // scutes between them
      c.strokeStyle = dk(col, 0.34); c.lineWidth = 0.7; c.beginPath();
      for (let i = 0; i < 5; i++) { const r0 = 31 - i * 5.6, r1 = r0 - 5.6, n = 13 - i * 2; for (let j = 0; j <= n; j++) { const a = Math.PI + (j + (i & 1) * 0.5) * Math.PI / n; c.moveTo(32 + Math.cos(a) * r0 * 1.02, 44 + Math.sin(a) * r0 * 1.16); c.lineTo(32 + Math.cos(a) * r1 * 1.02, 44 + Math.sin(a) * r1 * 1.16); } }
      c.stroke();
    });
    path(function () { c.moveTo(3.4, 66); c.quadraticCurveTo(1.6, 8.6, 32, 7.6); c.quadraticCurveTo(62.4, 8.6, 60.6, 66); }, null, lt(rimC, 0.1), 1.3);
    sheen(18, 16, 8, 2.6, 0.16, -0.6);
    // the shoulders under it
    oval(32, 70, 22, 16, rgr(30, 62, 24, dk(skin, 0.2), 0.2, 0.4), INK, 1.7);
    // tall ears
    both(function () { path(function () { c.moveTo(22.4, 27); c.quadraticCurveTo(13.6, 20, 16.6, 8.6); c.quadraticCurveTo(24.4, 11, 27.4, 23); c.closePath(); }, grad(15, 9, 27, 27, lt(skin, 0.22), dk(skin, 0.22)), INK, 1.6); path(function () { c.moveTo(21.8, 23.6); c.quadraticCurveTo(16.8, 18.6, 18, 12.4); c.quadraticCurveTo(22.6, 15, 24.6, 22); c.closePath(); }, mix(skin, '#c88a80', 0.5), null); });
    // the head: broad at the brow, drawn out to a narrow snout
    const head = function () { c.moveTo(19.5, 27.5); c.quadraticCurveTo(19.5, 18.5, 32, 18.5); c.quadraticCurveTo(44.5, 18.5, 44.5, 27.5); c.quadraticCurveTo(44, 37, 38.4, 46); c.quadraticCurveTo(37.6, 59.6, 32, 59.6); c.quadraticCurveTo(26.4, 59.6, 25.6, 46); c.quadraticCurveTo(20, 37, 19.5, 27.5); };
    path(head, rgr(30, 30, 24, skin, 0.26, 0.32), INK, 1.8);
    // the plate on the brow, in small scutes
    const plate = function () { c.moveTo(22.6, 26.5); c.quadraticCurveTo(23.4, 20.4, 32, 20.4); c.quadraticCurveTo(40.6, 20.4, 41.4, 26.5); c.quadraticCurveTo(39.6, 36, 36.4, 43.4); c.quadraticCurveTo(32, 46, 27.6, 43.4); c.quadraticCurveTo(24.4, 36, 22.6, 26.5); };
    path(plate, rgr(29, 27, 16, lt(col, 0.08), 0.3, 0.3), INK, 1.4);
    within(plate, function () {
      c.strokeStyle = seam; c.lineWidth = 0.75; c.beginPath();
      for (let r = 0; r < 5; r++) { const y = 24.6 + r * 4.4; c.moveTo(20, y); c.quadraticCurveTo(32, y + 2.2, 44, y); for (let q = 0; q < 5; q++) { const x = 23.6 + q * 4.2 + (r & 1) * 2.1; c.moveTo(x, y + 0.8); c.lineTo(x + 0.3, y + 5); } }
      c.stroke();
      sheen(28, 24.6, 4.6, 1.5, 0.22, -0.2);
    });
    both(function (s) { eye(23.4, 33.4, 1.7, '#3a2618', s); path(function () { c.moveTo(21, 31.6); c.quadraticCurveTo(23.2, 30.2, 25.6, 31.4); }, null, dk(skin, 0.5), 1); });
    path(function () { c.moveTo(28.6, 49.6); c.quadraticCurveTo(32, 48.4, 35.4, 49.6); }, null, dk(skin, 0.45), 0.8);
    oval(32, 56.4, 3.5, 2.7, rgr(31.4, 55.6, 3.8, '#4a3836', 0.3, 0.5), INK, 1.1); sheen(31, 55.4, 1.2, 0.5, 0.45);
    both(function () { oval(30.6, 56.8, 0.7, 0.9, '#120e12', null); });
    both(function () { line([27, 53.6, 21, 52], 'rgba(255,255,255,0.4)', 0.45); line([27, 55.6, 21.6, 56.6], 'rgba(255,255,255,0.4)', 0.45); });
  };

  // ---------------- the War Badger: a white-striped wedge of a face, black bands through the eyes, teeth bared over a studded collar ----------------
  BEAST.warbadger = function (k, P) {
    const c = lib.ctx(), col = P.cloth, d = dk(col, 0.4), wh = k.stripe || '#ece8de', blk = k.mask || '#18161a', belt = P.trim, stud = '#cdd6e0', buck = k.buckle || '#c8a050';
    // broad grizzled shoulders
    oval(32, 70, 31, 21, rgr(30, 62, 32, col, 0.24, 0.4), INK, 1.8); fur(32, 58, 27, 9, col, 46, P.h, 1.57, 3.2); fur(32, 60, 26, 8, '#c8c4bc', 18, P.h + 5, 1.57, 2.6);
    // small round ears, black with white rims
    both(function () { circ(16.6, 18.6, 5.2, rgr(16.6, 18.6, 5.2, wh, 0.2, 0.3), INK, 1.5); circ(17.2, 19.4, 3.2, rgr(17.2, 19.4, 3.2, '#2a2628', 0.2, 0.3), null); });
    // the face: wide at the cheeks, drawn down to the snout
    const head = function () { c.moveTo(13, 30); c.quadraticCurveTo(13, 12.5, 32, 12.5); c.quadraticCurveTo(51, 12.5, 51, 30); c.quadraticCurveTo(50, 42, 39.5, 50.5); c.quadraticCurveTo(32, 56, 24.5, 50.5); c.quadraticCurveTo(14, 42, 13, 30); };
    path(head, rgr(29, 28, 28, wh, 0.1, 0.34), INK, 1.9);
    within(head, function () {
      fur(32, 24, 17, 12, '#d8d2c6', 40, P.h + 1, undefined, 2.6);
      // the black bands, from the ears down over the eyes, narrowing to the nose
      both(function () {
        const band = function () { c.moveTo(16.5, 13); c.quadraticCurveTo(26.6, 11.6, 28.2, 18); c.quadraticCurveTo(29.6, 34, 31, 46); c.lineTo(28.2, 46.5); c.quadraticCurveTo(19, 38, 17.2, 31); c.quadraticCurveTo(15.4, 22, 16.5, 13); };
        path(band, grad(16, 14, 30, 46, '#3a3638', blk), null);
        within(band, function () { fur(23, 26, 6, 13, '#4a4446', 22, P.h + 2, 1.3, 2.4); });
        path(function () { c.moveTo(18.2, 17); c.quadraticCurveTo(17.4, 24, 19.2, 30); }, null, 'rgba(255,255,255,0.14)', 0.8);
      });
      // a little grey on the cheeks where the face meets the neck
      both(function () { oval(15, 44, 5, 8, 'rgba(90,84,78,0.35)', null); });
    });
    // the eyes in the bands: small, dark, a red glint and a point of light, under a hard brow
    both(function (s) { circ(24.2, 30.4, 2.5, rgr(24.2, 30.4, 2.5, '#5a2014', 0.3, 0.5), '#6a6266', 0.8); circ(24.3, 30.6, 1.25, '#0c0a0c', null); circ(24.2 - 0.85 * s, 29.6, 0.7, '#ffffff', null); line([20.6, 26.8, 28, 28.4], '#6a6266', 1.1); });
    // the bared mouth: gums, a row of teeth, two lower fangs
    path(function () { c.moveTo(25.6, 47.4); c.quadraticCurveTo(32, 45.6, 38.4, 47.4); c.quadraticCurveTo(37, 54.4, 32, 54.8); c.quadraticCurveTo(27, 54.4, 25.6, 47.4); }, rgr(32, 50, 6, '#8a2a2c', 0.2, 0.5), INK, 1.3);
    path(function () { c.moveTo(26.4, 48); c.lineTo(27.6, 50.6); c.lineTo(28.8, 48.2); c.lineTo(30.4, 50.2); c.lineTo(32, 48.4); c.lineTo(33.6, 50.2); c.lineTo(35.2, 48.2); c.lineTo(36.4, 50.6); c.lineTo(37.6, 48); c.closePath(); }, ivory(26, 47, 37, 51), null);
    both(function () { poly([27.8, 54, 28.6, 50.2, 30, 54.4], ivory(28, 50, 30, 54), INK, 0.7); });
    // the nose, black and wet
    oval(32, 44.6, 5.4, 3.6, rgr(31, 43.6, 5.6, '#2a2628', 0.3, 0.4), INK, 1.3); sheen(30.2, 43.2, 1.8, 0.8, 0.45);
    both(function () { oval(29.6, 45.4, 1, 1.2, '#0a080a', null); });
    // the harness collar: leather, iron studs, a brass buckle
    path(function () { c.moveTo(4, 58); c.quadraticCurveTo(32, 50.6, 60, 58); c.lineTo(61, 65); c.quadraticCurveTo(32, 57.6, 3, 65); c.closePath(); }, grad(0, 52, 0, 65, lt(belt, 0.22), dk(belt, 0.3)), INK, 1.6);
    path(function () { c.moveTo(5, 59.6); c.quadraticCurveTo(32, 52.4, 59, 59.6); }, null, 'rgba(255,230,200,0.22)', 0.7);
    for (const x of [9, 16, 23, 41, 48, 55]) { const y = 58.8 + Math.pow((x - 32) / 28, 2) * 4.4 - 1.6 + 1.6; circ(x, y - 1.4, 1.25, rgr(x, y - 1.4, 1.25, stud, 0.5, 0.4), INK, 0.6); }
    path(function () { c.rect(28.4, 53.2, 7.2, 6.6); }, null, INK, 2.4); path(function () { c.rect(28.4, 53.2, 7.2, 6.6); }, null, buck, 1.4); line([32, 53.6, 32, 59.4], lt(buck, 0.2), 1);
  };

  // ---------------- the War Rhino:a plated brow, a small horn, and the great horn shod in iron ----------------
  BEAST.warrhino = function (k, P) {
    const c = lib.ctx(), hide = k.hide || '#878a8e', d = dk(hide, 0.4), plate = P.cloth, brass = P.trim, horn = k.horn || '#d8ceb4';
    const rivet = function (x, y) { circ(x, y, 0.95, rgr(x, y, 0.95, brass, 0.5, 0.4), INK, 0.6); };
    // shoulders, and the barding over them
    oval(32, 70, 31, 20, rgr(30, 64, 32, d, 0.22, 0.4), INK, 1.8);
    both(function () {
      path(function () { c.moveTo(0, 66); c.lineTo(0, 46); c.quadraticCurveTo(8, 41, 17, 46.5); c.lineTo(19, 66); c.closePath(); }, grad(0, 42, 18, 66, lt(plate, 0.2), dk(plate, 0.34)), INK, 1.7);
      path(function () { c.moveTo(0.6, 48); c.quadraticCurveTo(8, 43.4, 16, 48.2); }, null, brass, 1.3); line([1.6, 56.5, 17.4, 56.5], dk(plate, 0.5), 1);
      rivet(4.4, 51.6); rivet(10.4, 50.4); rivet(15, 52.6); rivet(5, 60.6); rivet(13.6, 60.6);
    });
    // ears like trumpets
    both(function () { path(function () { c.moveTo(18.5, 19); c.quadraticCurveTo(9, 15.4, 9, 6); c.quadraticCurveTo(17.4, 4.6, 23.6, 13.4); c.closePath(); }, grad(9, 5, 23, 19, lt(hide, 0.16), dk(hide, 0.26)), INK, 1.7); path(function () { c.moveTo(17.6, 15.4); c.quadraticCurveTo(12, 12.6, 11.6, 8); c.quadraticCurveTo(16.6, 8.4, 20, 13); c.closePath(); }, dk(hide, 0.52), null); });
    // the great head, widening to a square lip
    const head = function () { c.moveTo(15, 24); c.quadraticCurveTo(15, 10.5, 32, 10.5); c.quadraticCurveTo(49, 10.5, 49, 24); c.quadraticCurveTo(49.4, 33, 46.4, 40); c.quadraticCurveTo(48.6, 50, 47, 56); c.quadraticCurveTo(45, 62.6, 32, 62.6); c.quadraticCurveTo(19, 62.6, 17, 56); c.quadraticCurveTo(15.4, 50, 17.6, 40); c.quadraticCurveTo(14.6, 33, 15, 24); };
    path(head, rgr(29, 30, 30, hide, 0.26, 0.32), INK, 1.9);
    within(head, function () {
      // folds of hide over the cheeks and nose
      for (const y of [41, 46.4]) path(function () { c.moveTo(16, y); c.quadraticCurveTo(22, y + 2.6, 25.6, y + 0.6); c.moveTo(48, y); c.quadraticCurveTo(42, y + 2.6, 38.4, y + 0.6); }, null, dk(hide, 0.36), 1);
      path(function () { c.moveTo(18, 42.2); c.quadraticCurveTo(22, 44.6, 25, 43); }, null, 'rgba(255,255,255,0.14)', 0.7);
      oval(32, 58, 13, 5.6, 'rgba(255,255,255,0.07)', null);
    });
    both(function (s) { eye(19.4, 33.6, 1.9, '#3a2a1c', s); path(function () { c.moveTo(16.4, 31.4); c.quadraticCurveTo(19.4, 29.4, 22.6, 31.6); }, null, d, 1.4); path(function () { c.moveTo(17.4, 36.4); c.quadraticCurveTo(19.6, 37.6, 21.8, 36.4); }, null, d, 0.7); });
    both(function () { oval(24.4, 55.4, 2.3, 1.5, '#17141c', null, 0, 0.5); path(function () { c.arc(24.4, 55.4, 2.5, 0.4, 2.3); }, null, 'rgba(255,255,255,0.2)', 0.6); });
    path(function () { c.moveTo(22.4, 60.4); c.quadraticCurveTo(32, 62, 41.6, 60.4); }, null, d, 0.9);
    // the brow plate: riveted, trimmed in brass, drawn down to a point between the eyes
    const brow = function () { c.moveTo(16.6, 22.4); c.quadraticCurveTo(17, 12.6, 32, 12.4); c.quadraticCurveTo(47, 12.6, 47.4, 22.4); c.lineTo(41, 27); c.lineTo(36.4, 34.5); c.lineTo(32, 37.4); c.lineTo(27.6, 34.5); c.lineTo(23, 27); c.closePath(); };
    path(brow, grad(17, 12, 44, 36, lt(plate, 0.24), dk(plate, 0.32)), INK, 1.7);
    path(function () { c.moveTo(18.6, 21.6); c.lineTo(24.4, 25.8); c.lineTo(28.6, 32.8); c.lineTo(32, 35); c.lineTo(35.4, 32.8); c.lineTo(39.6, 25.8); c.lineTo(45.4, 21.6); }, null, brass, 1.3);
    path(function () { c.moveTo(19, 19.4); c.quadraticCurveTo(20.4, 14.6, 32, 14.4); c.quadraticCurveTo(43.6, 14.6, 45, 19.4); }, null, 'rgba(255,236,220,0.3)', 0.8);
    rivet(21.4, 19.4); rivet(42.6, 19.4); rivet(26, 15.8); rivet(38, 15.8);
    // the small horn, through the plate
    path(function () { c.moveTo(28, 27.6); c.quadraticCurveTo(29, 17, 32.4, 11.4); c.quadraticCurveTo(35.4, 17, 36, 27.6); c.quadraticCurveTo(32, 29.6, 28, 27.6); }, grad(28, 12, 36, 28, lt(horn, 0.3), dk(horn, 0.34)), INK, 1.4);
    path(function () { c.moveTo(30.4, 25); c.quadraticCurveTo(30.8, 19, 32.2, 15); }, null, 'rgba(255,255,255,0.5)', 0.8);
    // the great horn on the nose: bone at the root, an iron shoe to the point
    path(function () { c.moveTo(23.4, 50.6); c.quadraticCurveTo(26.4, 36, 33.4, 20.4); c.quadraticCurveTo(38, 36, 40.6, 50.6); c.quadraticCurveTo(32, 54.6, 23.4, 50.6); }, grad(24, 22, 40, 52, lt(horn, 0.36), dk(horn, 0.36)), INK, 1.7);
    path(function () { c.moveTo(27, 48.6); c.quadraticCurveTo(28, 46, 29, 43.6); c.moveTo(36, 49.6); c.quadraticCurveTo(35.6, 46.6, 35, 44); }, null, dk(horn, 0.4), 0.7);
    path(function () { c.moveTo(26.4, 41.4); c.quadraticCurveTo(29, 30, 33.4, 20.4); c.quadraticCurveTo(36.6, 30, 38.6, 41.4); c.quadraticCurveTo(32.4, 44, 26.4, 41.4); }, grad(26, 22, 39, 42, '#eef2f7', '#59616e'), INK, 1.4);
    path(function () { c.moveTo(29.6, 39); c.quadraticCurveTo(30.8, 31, 33, 25); }, null, 'rgba(255,255,255,0.8)', 1);
    path(function () { c.moveTo(26.4, 41.4); c.quadraticCurveTo(32.4, 44, 38.6, 41.4); }, null, brass, 1.5);
    rivet(29.4, 38.6); rivet(35.6, 38.8);
  };
})(typeof window !== 'undefined' ? window : globalThis);
