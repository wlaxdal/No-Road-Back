// NO ROAD BACK - portraits of four siege machines (the Onager, the Rocket Cart, the Trebuchet, the Worldbreaker) and the
// War Drummer. Each is a 64 x 64 picture, face-on, painted with the brushes of js/portraits.js; the colours are their kits'.
(function (root) {
  'use strict';
  const G = root.G;
  if (!G || !G.Portrait || !G.Portrait.lib) return;
  const BEAST = G.Portrait.BEAST, lib = G.Portrait.lib;
  const TAU = lib.TAU, INK = lib.INK, STEEL = lib.STEEL, STEELD = lib.STEELD, dk = lib.dk, lt = lib.lt, mix = lib.mix;
  const path = lib.path, poly = lib.poly, circ = lib.circ, oval = lib.oval, rr = lib.rr, line = lib.line, grad = lib.grad, glow = lib.glow, both = lib.both, star = lib.star;
  const rgr = lib.rgr, sheen = lib.sheen, within = lib.within, grain = lib.grain, wheel = lib.wheel;
  const WOODL = '#c09a66', WOODD = '#6a4826', ROPE = '#c8b078', STONE = '#9a9a98';
  // a beam of timber between two points: dark edge, then the wood, then a lit edge on the sun's side
  function beam(x0, y0, x1, y1, w, col) { line([x0, y0, x1, y1], INK, w + 1.8); line([x0, y0, x1, y1], col, w); line([x0 - w * 0.25, y0 - w * 0.1, x1 - w * 0.25, y1 - w * 0.1], 'rgba(255,240,210,0.3)', Math.max(0.5, w * 0.22)); }
  // a band of iron or brass across something, with its rivets
  function band(x, y, w, h, col, n) {
    rr(x, y, w, h, Math.min(1, h / 2), grad(x, y, x, y + h, lt(col, 0.35), dk(col, 0.35)), INK, 0.9);
    for (let i = 0; i < n; i++) { const px = x + (i + 0.5) * w / n; circ(px, y + h / 2, Math.min(0.8, h * 0.28), lt(col, 0.5), null); }
  }
  function stone(x, y, r) { circ(x, y, r, rgr(x, y, r, STONE, 0.3, 0.45), INK, 1.2); path(function () { const c = lib.ctx(); c.moveTo(x - r * 0.4, y + r * 0.1); c.lineTo(x + r * 0.1, y + r * 0.4); }, null, 'rgba(40,40,46,0.4)', 0.6); sheen(x - r * 0.35, y - r * 0.4, r * 0.32, r * 0.2, 0.5, -0.5); }

  // ---------------- the Onager: its arm up against the padded bar, a stone in the cup ----------------
  BEAST.onager = function (k, P) {
    const c = lib.ctx(), wood = P.cloth, pad = '#d0a878';
    both(function () { wheel(10, 57.6, 6.4); });
    // the sill it stands on
    rr(5, 46, 54, 6.4, 1.5, grad(0, 46, 0, 52.4, lt(wood, 0.18), dk(wood, 0.38)), INK, 1.6);
    within(function () { c.rect(5, 46, 54, 6.4); }, function () { grain([[7, 48.2, 57, 48.6], [8, 50.6, 56, 50.2]], 'rgba(58,36,20,0.5)'); });
    // the uprights, leaning in to the bar
    both(function () { poly([9.5, 48, 15.5, 48, 20.5, 25, 16, 25], grad(9, 0, 21, 0, lt(wood, 0.28), dk(wood, 0.32)), INK, 1.5); line([13.6, 46, 17.8, 27], 'rgba(58,36,20,0.45)', 0.7); });
    // the arm: thick at its foot, an iron band or two, the cup at its head
    const arm = function () { c.moveTo(27.8, 44); c.lineTo(29.6, 14); c.lineTo(34.4, 14); c.lineTo(36.2, 44); c.closePath(); };
    path(arm, grad(28, 0, 36, 0, WOODL, WOODD), INK, 1.6);
    within(arm, function () { grain([[30.4, 16, 30, 44], [33, 15, 33.6, 44]], 'rgba(58,36,20,0.45)'); });
    band(28.2, 35, 7.6, 2.2, '#6a6c76', 2);
    // the skein: a fat bundle of twisted rope the arm is set in, iron caps and handspikes at either end
    const sk = function () { c.moveTo(15, 38.4); c.lineTo(49, 38.4); c.quadraticCurveTo(53, 42.9, 49, 47.4); c.lineTo(15, 47.4); c.quadraticCurveTo(11, 42.9, 15, 38.4); c.closePath(); };
    path(sk, grad(0, 38.4, 0, 47.4, lt(ROPE, 0.28), dk(ROPE, 0.38)), INK, 1.6);
    within(sk, function () { for (let x = 12; x < 52; x += 2.6) { line([x, 38.4, x + 3.4, 47.4], 'rgba(90,70,36,0.55)', 0.8); line([x + 0.9, 38.4, x + 4.3, 47.4], 'rgba(255,246,214,0.35)', 0.5); } });
    rr(28.8, 37.4, 6.4, 11, 1.5, grad(29, 0, 35, 0, lt(ROPE, 0.1), dk(ROPE, 0.45)), INK, 1.1);                // the arm's foot, wrapped
    both(function () {
      circ(12, 42.9, 5, rgr(12, 42.9, 5, '#5a5c66', 0.4, 0.45), INK, 1.4); circ(12, 42.9, 2.6, null, '#2c2c34', 1.2); circ(11.4, 42.3, 0.8, '#d8dce4', null);
      beam(12, 42.9, 4.6, 33.6, 1.5, WOODL); circ(4.4, 33.4, 1.1, WOODL, INK, 0.8);
    });
    // the bar it strikes, and the pad that takes the blow
    rr(8, 24, 48, 6, 1.5, grad(0, 24, 0, 30, lt(wood, 0.22), dk(wood, 0.36)), INK, 1.6);
    line([10, 25.6, 54, 25.6], 'rgba(255,240,210,0.3)', 0.6);
    both(function () { circ(10.8, 27, 1, '#3a3a42', INK, 0.5); });
    const cush = function () { c.moveTo(21, 27.5); c.quadraticCurveTo(21, 25, 24, 25); c.lineTo(40, 25); c.quadraticCurveTo(43, 25, 43, 27.5); c.lineTo(43, 31.5); c.quadraticCurveTo(43, 34.5, 40, 34.5); c.lineTo(24, 34.5); c.quadraticCurveTo(21, 34.5, 21, 31.5); c.closePath(); };
    path(cush, rgr(29, 28, 14, pad, 0.3, 0.38), INK, 1.5);
    for (const x of [26.5, 32, 37.5]) line([x, 25.8, x, 33.8], dk(pad, 0.4), 0.8);
    for (const x of [24.4, 29.2, 34.8, 40]) { circ(x, 26.6, 0.5, dk(pad, 0.45), null); circ(x, 33, 0.5, dk(pad, 0.45), null); }
    sheen(26, 27, 3.4, 1, 0.34);
    // the cup and the stone in it
    path(function () { c.moveTo(22.5, 9); c.quadraticCurveTo(23, 17.5, 32, 17.5); c.quadraticCurveTo(41, 17.5, 41.5, 9); c.closePath(); }, grad(22, 9, 42, 18, '#8a5a34', '#3a2616'), INK, 1.6);
    stone(32, 7.6, 6);
    path(function () { c.moveTo(22.5, 9); c.quadraticCurveTo(32, 12.6, 41.5, 9); }, null, INK, 1.8);
    path(function () { c.moveTo(22.5, 9); c.quadraticCurveTo(32, 12.6, 41.5, 9); }, null, '#a8763c', 1);
    path(function () { c.moveTo(25, 12.4); c.quadraticCurveTo(27, 15.6, 31, 16); }, null, 'rgba(255,240,210,0.35)', 0.8);
  };

  // ---------------- the Rocket Cart: a rack of rockets leaning back over two wheels ----------------
  BEAST.rocketcart = function (k, P) {
    const c = lib.ctx(), red = P.cloth, och = P.trim, wood = '#8a6238';
    for (const s of [[50, 10, 9, 0.5], [55, 4, 7, 0.45], [44, 3, 6, 0.4], [58, 13, 5, 0.3]]) glow(s[0], s[1], s[2], '#c8ccd6', s[3] * 1.5);
    both(function () { wheel(10, 54.5, 8.6); });
    rr(12, 47, 40, 8, 1.5, grad(0, 47, 0, 55, lt(wood, 0.2), dk(wood, 0.4)), INK, 1.6);
    within(function () { c.rect(12, 47, 40, 8); }, function () { grain([[13, 49.6, 51, 50], [14, 52.4, 50, 52]], 'rgba(58,36,20,0.5)'); });
    both(function () { circ(15, 51, 0.9, '#3a3a42', INK, 0.5); });
    // the props that hold the rack up, behind it
    beam(19, 48, 23, 30, 1.6, WOODD); beam(45, 48, 49, 30, 1.6, WOODD);
    // the rack, leaning back: a dark bed, the rockets in it, slats across
    c.save(); c.translate(32, 47); c.transform(1, 0, -0.16, 1, 0, 0); c.translate(-32, -47);
    rr(12.5, 12, 39, 35, 2, grad(12, 12, 52, 47, '#3a2c1e', '#1c140e'), INK, 1.7);
    for (let i = 0; i < 6; i++) {
      const x = 16.6 + i * 6.15, body = i % 2 ? och : red, cap = i % 2 ? dk(red, 0.25) : '#e8c060', y0 = i % 2 ? 17 : 15;
      line([x, 42, x - 0.6 + (i % 2 ? 1.4 : -1.2), 48.5], '#d8d0b8', 0.8);                         // its fuse
      rr(x - 2.4, y0, 4.8, 42 - y0, 1.6, grad(x - 2.4, 0, x + 2.4, 0, lt(body, 0.3), dk(body, 0.38)), INK, 1.2);
      for (const q of [0.3, 0.72]) line([x - 2, y0 + (42 - y0) * q, x + 2, y0 + (42 - y0) * q], cap, 1);
      line([x - 1, y0 + 2, x - 1, 40], 'rgba(255,250,230,0.35)', 0.6);
      poly([x - 2.7, y0 + 0.4, x, y0 - 7, x + 2.7, y0 + 0.4], grad(x - 3, 0, x + 3, 0, lt(cap, 0.3), dk(cap, 0.3)), INK, 1.2);
    }
    for (const y of [20.5, 35.5]) { rr(11.5, y, 41, 3, 1, grad(0, y, 0, y + 3, lt(wood, 0.3), dk(wood, 0.3)), INK, 1.2); both(function () { circ(14, y + 1.5, 0.6, '#3a3a42', null); }); }
    rr(10.5, 11, 4, 37, 1.2, grad(10, 0, 15, 0, lt(wood, 0.28), dk(wood, 0.3)), INK, 1.3); rr(49.5, 11, 4, 37, 1.2, grad(49, 0, 54, 0, lt(wood, 0.1), dk(wood, 0.4)), INK, 1.3);
    c.restore();
    // a lit fuse, and its smoke curling away
    const fx = 49.2, fy = 49;
    path(function () { c.moveTo(fx, fy - 2); c.bezierCurveTo(fx + 6, fy - 9, fx - 1, fy - 17, fx + 6, fy - 26); c.bezierCurveTo(fx + 10, fy - 33, fx + 3, fy - 38, fx + 8, fy - 46); }, null, 'rgba(220,222,230,0.4)', 2.6);
    path(function () { c.moveTo(fx, fy - 2); c.bezierCurveTo(fx + 6, fy - 9, fx - 1, fy - 17, fx + 6, fy - 26); }, null, 'rgba(255,255,255,0.35)', 1);
    glow(fx, fy - 1.4, 5, '#ffb040', 0.9); star(fx, fy - 1.4, 2.6, '#fff2b0');
  };

  // ---------------- the Trebuchet: two tall A-frames, the iron-bound weight, the arm up into the sky ----------------
  BEAST.trebuchet = function (k, P) {
    const c = lib.ctx(), wood = P.cloth, brass = P.trim;
    glow(36, 12, 26, '#fff0cc', 0.2);
    // the far legs of the frames, and the axle across their heads
    both(function () { beam(22.5, 61, 14.5, 21, 2.6, dk(wood, 0.3)); });
    rr(12, 19, 40, 5.4, 2, grad(0, 19, 0, 24.4, '#8a8c96', '#2c2c34'), INK, 1.5);
    line([14, 20.4, 50, 20.4], 'rgba(255,255,255,0.4)', 0.6);
    // the arm: slender up to the sling, thick and banded down at the weight, turning on the axle
    const arm = function () { c.moveTo(28.6, 33); c.lineTo(35.2, 2.6); c.lineTo(39.8, 2.6); c.lineTo(37.8, 33); c.closePath(); };
    path(arm, grad(28, 0, 40, 0, WOODL, WOODD), INK, 1.7);
    within(arm, function () { grain([[32.4, 31, 36.8, 4], [35.4, 31, 38.4, 5]], 'rgba(58,36,20,0.45)'); for (const y of [6.6, 10, 27.6]) { line([26, y, 44, y - 0.4], INK, 1.8); line([26, y, 44, y - 0.4], '#6a6c76', 1); } });
    rr(34.4, 0.8, 6.2, 3.2, 1, grad(34, 0.8, 34, 4, '#9a9ca6', '#3a3a42'), INK, 1);
    circ(35, 21.7, 3.2, rgr(35, 21.7, 3.2, '#7a7c86', 0.45, 0.4), INK, 1.2); circ(35, 21.7, 1.1, '#2c2c34', null);
    // the sling, hanging from its tip, a stone in its pouch
    const sling = function () { c.moveTo(39.2, 3); c.quadraticCurveTo(46, 10, 47.6, 19); c.moveTo(39.2, 3); c.quadraticCurveTo(42, 11, 41.8, 19); };
    path(sling, null, INK, 2); path(sling, null, ROPE, 1);
    stone(44.7, 19.6, 3.6);
    path(function () { c.moveTo(40.6, 19); c.quadraticCurveTo(44.7, 27.5, 48.8, 19); c.quadraticCurveTo(44.7, 22.4, 40.6, 19); }, grad(40, 19, 49, 25, '#9a7048', '#4e3420'), INK, 1.2);
    // the hangers and the weight box: planks, iron straps, brass studs, stones heaped up in its mouth
    for (const x of [23.5, 42.5]) { line([33.2, 30, x, 36], INK, 2.4); line([33.2, 30, x, 36], '#6a6c76', 1.2); }
    circ(33.2, 30, 1.8, rgr(33.2, 30, 1.8, '#7a7c86', 0.4, 0.4), INK, 1);
    for (const s of [[24.6, 35, 3.1], [30, 34, 3.5], [35.8, 34.4, 3.3], [41.2, 35.2, 3]]) stone(s[0], s[1], s[2]);
    const bx = function () { c.moveTo(19.5, 36); c.lineTo(46.5, 36); c.lineTo(45.5, 54); c.lineTo(20.5, 54); c.closePath(); };
    path(bx, grad(19, 36, 47, 54, lt('#6a5236', 0.24), dk('#6a5236', 0.4)), INK, 1.8);
    within(bx, function () {
      for (const x of [25.4, 31.2, 37, 42.4]) { line([x, 36, x + 0.1, 54], 'rgba(30,20,12,0.6)', 0.8); line([x - 2.6, 38, x - 2.6, 52], 'rgba(255,230,190,0.18)', 0.6); }
      for (const y of [36.8, 51.4]) band(18, y, 30, 2.8, '#5a5c66', 0);
      for (const x of [21, 43.2]) band(x, 36, 2.8, 18, '#5a5c66', 0);
      band(30.8, 36, 4.4, 18, '#5a5c66', 0);
    });
    path(bx, null, INK, 1.8);
    for (const p of [[22.4, 38.2], [44.6, 38.2], [22.4, 52.8], [44.6, 52.8], [33, 38.2], [33, 52.8], [22.4, 45.5], [44.6, 45.5]]) circ(p[0], p[1], 1.1, rgr(p[0], p[1], 1.1, brass, 0.5, 0.4), INK, 0.6);
    // the near legs of the frames, their braces, the sill and wheels
    both(function () {
      beam(4.5, 61, 14.5, 21, 3, wood);
      beam(9, 45, 19.6, 45, 1.6, wood);
      circ(14.5, 21.8, 3.4, rgr(14.5, 21.8, 3.4, brass, 0.5, 0.4), INK, 1.2); circ(14.5, 21.8, 1.2, dk(brass, 0.5), null);
    });
    rr(1, 55.5, 62, 5.6, 1.5, grad(0, 55.5, 0, 61, lt(wood, 0.2), dk(wood, 0.4)), INK, 1.6);
    both(function () { wheel(8, 59.6, 5); });
    circ(32, 58.3, 1, '#3a3a42', INK, 0.5);
  };

  // ---------------- the Worldbreaker: the black mouth of the great mortar, runes burning round it ----------------
  const RUNES = [[-0.6, -1, -0.6, 1, -0.6, -1, 0.6, -0.2, -0.6, 0.3], [0, -1, 0, 1, -0.7, -0.3, 0, 0.4, 0.7, -0.3], [-0.6, -1, 0.6, 0, -0.6, 1], [-0.6, 1, -0.6, -1, 0.6, 1, 0.6, -1], [0, -1, 0.7, 0, 0, 1, -0.7, 0, 0, -1], [-0.6, -1, 0.6, 1, 0.6, -1, -0.6, 1]];
  BEAST.worldbreaker = function (k, P) {
    const c = lib.ctx(), iron = k.iron || '#30303a', brass = P.trim, hot = k.glow || '#ff8a2a', bed = P.cloth;
    const cx = 32, cy = 31, RX = 27, RY = 22.5;
    glow(32, 30, 36, hot, 0.32);
    // the wagon under it
    both(function () { wheel(7.5, 56, 7.6); circ(7.5, 56, 7.6, null, '#2c2c34', 1.6); });
    rr(9, 49, 46, 13, 1.5, grad(0, 49, 0, 62, lt(bed, 0.2), dk(bed, 0.4)), INK, 1.7);
    both(function () { rr(9, 49, 7, 13, 1, grad(9, 49, 16, 62, lt(brass, 0.3), dk(brass, 0.35)), INK, 1.1); circ(12.5, 55.5, 1, lt(brass, 0.5), INK, 0.5); });
    // the barrel's flank, falling away below its mouth
    path(function () { c.moveTo(cx - RX + 2, cy + 4); c.quadraticCurveTo(cx - RX + 4, cy + 22, cx - 17, 56); c.lineTo(cx + 17, 56); c.quadraticCurveTo(cx + RX - 4, cy + 22, cx + RX - 2, cy + 4); c.closePath(); }, grad(8, 0, 56, 0, lt(iron, 0.22), dk(iron, 0.4)), INK, 1.8);
    path(function () { c.moveTo(cx - RX + 4.6, cy + 16); c.quadraticCurveTo(cx, cy + 27, cx + RX - 4.6, cy + 16); }, null, INK, 3.4);
    path(function () { c.moveTo(cx - RX + 4.6, cy + 16); c.quadraticCurveTo(cx, cy + 27, cx + RX - 4.6, cy + 16); }, null, brass, 2);
    // lugs and their rings
    both(function () { rr(1.5, 26, 6, 9, 1.5, grad(1, 26, 8, 35, lt(iron, 0.3), dk(iron, 0.4)), INK, 1.2); circ(3.6, 30.5, 2.4, null, INK, 2.2); circ(3.6, 30.5, 2.4, null, brass, 1.1); });
    // the mouth: a heavy lip, a brass band studded round, the ring of runes, the inner lip and the bore
    oval(cx, cy, RX, RY, rgr(cx - 2, cy - 2, RX + 2, iron, 0.32, 0.45), INK, 2.2);
    path(function () { c.ellipse(cx, cy, RX - 1.5, RY - 1.4, 0, 3.4, 4.7); }, null, 'rgba(255,255,255,0.32)', 1.2);
    oval(cx, cy, RX - 3.6, RY - 3.1, null, dk(brass, 0.5), 3.8); oval(cx, cy, RX - 3.6, RY - 3.1, null, brass, 2.6);
    path(function () { c.ellipse(cx, cy, RX - 3.6, RY - 3.1, 0, 3.3, 4.9); }, null, lt(brass, 0.55), 0.8);
    for (let i = 0; i < 14; i++) { const a = i / 14 * TAU + 0.2, x = cx + Math.cos(a) * (RX - 3.6), y = cy + Math.sin(a) * (RY - 3.1); circ(x, y, 1.2, rgr(x, y, 1.2, lt(brass, 0.3), 0.5, 0.4), INK, 0.6); }
    oval(cx, cy + 0.6, RX - 6.6, RY - 5.8, rgr(cx + 1, cy + 2, RX - 6, dk(iron, 0.15), 0.1, 0.5), INK, 1.4);
    // the runes, cast into the face and burning
    const rx = RX - 10.4, ry = RY - 9.1;
    glow(cx, cy, RX - 6, hot, 0.22);
    c.beginPath();
    for (let j = 0; j < 10; j++) {
      const a = j / 10 * TAU - Math.PI / 2, x = cx + Math.cos(a) * rx, y = cy + 0.6 + Math.sin(a) * ry, r = RUNES[(j * 5 + 1) % 6], s = 1.7, ca = Math.cos(a + Math.PI / 2), sa = Math.sin(a + Math.PI / 2);
      c.moveTo(x + (r[1] * ca - r[0] * sa) * s, y + (r[1] * sa + r[0] * ca) * s);
      for (let i = 2; i < r.length; i += 2) c.lineTo(x + (r[i + 1] * ca - r[i] * sa) * s, y + (r[i + 1] * sa + r[i] * ca) * s);
    }
    c.strokeStyle = dk(hot, 0.45); c.lineWidth = 2.2; c.stroke();
    c.strokeStyle = hot; c.lineWidth = 1.3; c.stroke();
    c.strokeStyle = '#ffe2b0'; c.lineWidth = 0.5; c.stroke();
    for (let j = 0; j < 10; j++) { const a = j / 10 * TAU - Math.PI / 2; glow(cx + Math.cos(a) * rx, cy + 0.6 + Math.sin(a) * ry, 3.4, hot, 0.5); }
    // the inner lip and the bore, fire deep down in it
    oval(cx, cy + 1, RX - 14.2, RY - 12.2, rgr(cx - 1, cy, RX - 14, lt(iron, 0.1), 0.35, 0.4), INK, 1.5);
    { const g = c.createRadialGradient(cx + 0.6, cy + 2.6, 0.5, cx, cy + 1.6, RX - 16.4); g.addColorStop(0, '#ffd070'); g.addColorStop(0.28, hot); g.addColorStop(0.62, '#3a1208'); g.addColorStop(1, '#0a080c'); oval(cx, cy + 1.6, RX - 16.4, RY - 14.2, g, INK, 1.2); }
    glow(cx + 0.6, cy + 2.6, 6, '#ffd070', 0.7);
    // heat standing up out of it, and a spark or two
    for (let i = 0; i < 3; i++) { const x = cx - 6 + i * 6; path(function () { c.moveTo(x, cy - 3); c.bezierCurveTo(x + 2.6, cy - 9, x - 2.6, cy - 14, x, cy - 20); c.bezierCurveTo(x + 2.4, cy - 25, x - 1.4, cy - 28, x + 0.6, cy - 32); }, null, 'rgba(255,226,176,' + (i === 1 ? 0.34 : 0.22) + ')', 1); }
    for (const s of [[24, 6, 0.9], [41, 4, 0.7], [36, 12, 0.6], [19, 13, 0.6]]) { glow(s[0], s[1], 2.4, hot, 0.8); circ(s[0], s[1], s[2], '#ffe9a0', null); }
  };

  // ---------------- the War Drummer: the man, and the rim of his drum across the bottom ----------------
  BEAST.wardrummer = function (k, P) {
    const c = lib.ctx();
    lib.human(k, P);
    const shell = P.cloth, hoop = P.trim, hide = '#eadfc4', skin = P.skin;
    // the sticks, raised high, behind the drum's rim
    both(function () {
      line([15.5, 50, 6.5, 21], INK, 3.6); line([15.5, 50, 6.5, 21], '#b08a54', 2); line([14.8, 48, 6.3, 22.4], 'rgba(255,240,210,0.45)', 0.5);
      circ(6.2, 20, 3.1, rgr(6.2, 20, 3.1, '#f0e6cc', 0.4, 0.35), INK, 1.3);
    });
    // the shell, with its lacing and the brass studs it is pegged to
    path(function () { c.rect(-1, 52, 66, 14); }, grad(0, 0, 64, 0, lt(shell, 0.24), dk(shell, 0.45)), INK, 1.6);
    oval(18, 61, 12, 2.6, 'rgba(255,230,210,0.14)', null);
    c.beginPath(); for (let i = 0; i < 9; i++) { const x = -2 + i * 8.5; c.moveTo(x, 57.4); c.lineTo(x + 4.25, 64.5); c.lineTo(x + 8.5, 57.4); } c.strokeStyle = INK; c.lineWidth = 2; c.stroke(); c.strokeStyle = '#e8dcbc'; c.lineWidth = 1; c.stroke();
    for (let i = 0; i < 9; i++) { const x = -2 + i * 8.5; circ(x, 57.6, 1.3, rgr(x, 57.6, 1.3, '#f0c860', 0.5, 0.4), INK, 0.6); }
    // the hoop and the pale skin within it
    oval(32, 51.5, 33, 6.2, grad(0, 45, 0, 58, lt(hoop, 0.35), dk(hoop, 0.35)), INK, 1.7);
    oval(32, 51, 29.5, 4.3, grad(10, 46, 50, 56, '#fbf4e2', dk(hide, 0.2)), INK, 1.2);
    oval(27, 50.2, 10, 1.5, 'rgba(255,255,255,0.42)', null);
    oval(33, 51.3, 7, 1.9, 'rgba(150,120,80,0.2)', null);
    // his fists on the sticks, at the rim
    both(function () { oval(15.6, 48.8, 3.8, 3.1, rgr(15, 48.2, 3.8, skin, 0.3, 0.35), INK, 1.3); line([13.2, 47.8, 18, 47.8], dk(skin, 0.35), 0.6); line([13.2, 49.6, 17.8, 49.8], dk(skin, 0.35), 0.6); });
  };
})(typeof window !== 'undefined' ? window : globalThis);
