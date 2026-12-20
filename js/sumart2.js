// NO ROAD BACK - calling tokens of eighteen more summons (Razor Crab to Ghost Elk), drawn on the 64 x 64 tile with the brushes of
// js/sumart.js and js/itemart.js. New kinds are named a_...; the rarity glow behind each comes from js/sumart.js
(function (root) {
  'use strict';
  const G = root.G;
  if (!G || !G.SumArt || !G.SumArt.lib || !G.ItemArt || !G.ItemArt.lib) return;
  const DRAW = G.SumArt.DRAW, TOKENS = G.SumArt.TOKENS;
  const TAU = Math.PI * 2, PI = Math.PI;
  // the live context and the brushes, fetched each time a token is baked
  let X = null, INK, path, poly, circ, oval, rr, line, glow, star, flame, rgba, lin, rad, at, clip, trace, bez, ribbon, rpoly, tongue;
  function use() {
    const I = G.ItemArt.lib, L = G.SumArt.lib;
    path = I.path; poly = I.poly; circ = I.circ; oval = I.oval; rr = I.rr; line = I.line; glow = I.glow; star = I.star; flame = I.flame;
    INK = L.INK; rgba = L.rgba; lin = L.lin; rad = L.rad; at = L.at; clip = L.clip; trace = L.trace; bez = L.bez; ribbon = L.ribbon; rpoly = L.rpoly; tongue = L.tongue;
    X = I.ctx();
  }
  // a curve drawn as a cord: an ink line with a coloured one over it
  function cord(fn, col, w) { path(fn, null, INK, w + 1.8); path(fn, null, col, w); }

  // ---- Common
  // a snapped-off pincer, steel blue, its two fingers edged like blades
  DRAW.a_pincer = function () {
    use();
    glow(32, 30, 22, 'rgba(150,190,240,0.28)');
    at(30, 36, 0.52, function () {
      const steel = lin(-14, -22, 16, 22, ['#eef5fc', '#9ab4d6', '#5670a0', '#2c3a5e']);
      // the moving finger
      const dact = function () { X.moveTo(-11.5, 6); X.bezierCurveTo(-19, -5, -16, -21, -2.5, -27.5); X.quadraticCurveTo(-7.5, -15, -3.5, -3); X.lineTo(-5, 6); X.closePath(); };
      path(dact, steel, null);
      clip(dact, function () {
        path(function () { X.moveTo(-2.5, -27.5); X.quadraticCurveTo(-7.5, -15, -3.5, -3); }, null, 'rgba(255,255,255,0.9)', 2.6);
        path(function () { X.moveTo(-11.5, 6); X.bezierCurveTo(-19, -5, -16, -21, -2.5, -27.5); }, null, 'rgba(20,30,60,0.45)', 3.4);
      });
      path(dact, null, INK, 2.3);
      // the palm and the fixed finger, broken off ragged at the wrist
      const hand = function () {
        X.moveTo(-9, 22); X.lineTo(-5.5, 18.5); X.lineTo(-2, 23.5); X.lineTo(1.5, 19); X.lineTo(5.5, 23.5); X.lineTo(9, 20);
        X.bezierCurveTo(18, 13, 18, 1, 14, -8); X.quadraticCurveTo(12, -20, 6.5, -28);
        X.quadraticCurveTo(6, -15, 1.5, -6); X.quadraticCurveTo(-1, -1.5, -4.5, 0.5); X.lineTo(-12, 3.5);
        X.bezierCurveTo(-16, 9, -14, 17, -9, 22); X.closePath();
      };
      path(hand, steel, null);
      clip(hand, function () {
        poly([-9, 22, -5.5, 18.5, -2, 23.5, 1.5, 19, 5.5, 23.5, 9, 20, 9, 26, -9, 26], '#f4dcc8', null);
        path(function () { X.moveTo(-10, 21); X.lineTo(-5.5, 16.5); X.lineTo(-2, 21.5); X.lineTo(1.5, 17); X.lineTo(5.5, 21.5); X.lineTo(10, 18); }, null, 'rgba(20,30,60,0.5)', 1.4);
        path(function () { X.moveTo(9, 20); X.bezierCurveTo(18, 13, 18, 1, 14, -8); X.quadraticCurveTo(12, -20, 6.5, -28); }, null, 'rgba(16,24,52,0.5)', 4.2);
        path(function () { X.moveTo(6.5, -28); X.quadraticCurveTo(6, -15, 1.5, -6); X.quadraticCurveTo(-1, -1.5, -4.5, 0.5); }, null, 'rgba(255,255,255,0.92)', 2.8);
        path(function () { X.moveTo(-10, 6); X.bezierCurveTo(-12, 11, -10, 15, -7, 18); }, null, 'rgba(255,255,255,0.5)', 1.8);
        [[4, 6, 1.5], [9, 11, 1.2], [1, 12, 1.1], [10, 2, 1.1], [6, 15, 0.9], [-3, 8, 1]].forEach(function (s) { circ(s[0], s[1], s[2], 'rgba(28,40,78,0.55)', null); circ(s[0] - 0.4, s[1] - 0.4, s[2] * 0.4, 'rgba(255,255,255,0.5)', null); });
      });
      path(hand, null, INK, 2.3);
      // the teeth along the fixed blade, and the hinge
      [[5.6, -19], [4.6, -14], [3.2, -9.4]].forEach(function (p) { poly([p[0], p[1] - 2, p[0] - 2.8, p[1] + 0.6, p[0] - 0.6, p[1] + 2.2], '#f4f9ff', INK, 1); });
      circ(-8, 4.6, 2.7, rad(-8, 4.6, 2.8, ['#f4f9ff', '#7a94bc', '#2c3a5e'], -8.8, 3.8), INK, 1.4);
    });
    star(51, 13, 3, '#ffffff'); star(13, 20, 1.8, '#e4f0ff');
  };

  // a blowpipe dart: a thorn point on a cane shaft, a blue and yellow fletch, a bead of poison on the point
  DRAW.a_dart = function () {
    use();
    at(30, 35, 0.74, function () {
      // the fletch: two swept vanes in a dart frog's colours
      const vanes = function () { X.moveTo(0, 5); X.bezierCurveTo(8, 6, 12.5, 12, 12, 21); X.lineTo(9.5, 29); X.lineTo(5, 24.5); X.lineTo(0, 27.5); X.lineTo(-5, 24.5); X.lineTo(-9.5, 29); X.lineTo(-12, 21); X.bezierCurveTo(-12.5, 12, -8, 6, 0, 5); X.closePath(); };
      path(vanes, lin(-12, 6, 12, 28, ['#6ac8ff', '#1f7ae6', '#123c9e']), null);
      clip(vanes, function () {
        [[12, 3.2], [20, 3.4]].forEach(function (b) { path(function () { X.moveTo(-14, b[0] + 5); X.lineTo(0, b[0] - 2); X.lineTo(14, b[0] + 5); }, null, '#ffd632', b[1]); });
        [[-6.5, 12.2], [6.5, 12.2], [-8.2, 22], [8.2, 22], [-3.4, 18], [3.4, 18]].forEach(function (s) { circ(s[0], s[1], 1.25, '#10122a', null); });
        for (let k = 0; k < 6; k++) [-1, 1].forEach(function (s) { line([0, 8 + k * 3.4, s * 12, 12.5 + k * 3.4], 'rgba(8,20,70,0.22)', 0.8); });
        path(function () { X.moveTo(0, 5); X.bezierCurveTo(-8, 6, -12.5, 12, -12, 21); }, null, 'rgba(255,255,255,0.55)', 2.2);
      });
      path(vanes, null, INK, 2.2);
      // the shaft, bound in red thread, and the thorn
      line([0, 25, 0, -15], INK, 5); line([0, 25, 0, -15], '#d9b266', 2.9); line([-0.7, 24, -0.7, -14], 'rgba(255,246,210,0.7)', 0.9);
      [-2, -8].forEach(function (y) { line([-1.6, y, 1.6, y], 'rgba(110,70,20,0.75)', 0.9); });
      rr(-2.7, 2.6, 5.4, 4.2, 1.2, '#d8342c', INK, 1.2); line([-2.2, 4.7, 2.2, 4.7], 'rgba(90,10,10,0.7)', 0.8);
      rr(-2.7, -17, 5.4, 3.8, 1.2, '#d8342c', INK, 1.2);
      poly([-2.1, -16.5, 0, -30, 2.1, -16.5], lin(-2, 0, 2, 0, ['#f0f4f8', '#8a94a4', '#3a4250']), INK, 1.4);
    });
    // the bead of poison
    glow(50.5, 14.5, 9, 'rgba(160,255,90,0.75)');
    path(function () { X.moveTo(50.2, 9.4); X.bezierCurveTo(55.4, 12.6, 55.2, 19.6, 50.6, 19.8); X.bezierCurveTo(45.8, 19.6, 46.2, 13, 50.2, 9.4); X.closePath(); }, rad(50.5, 15.5, 5.6, ['#f0ffd0', '#9cf04a', '#3a9a1e'], 49, 13.6), INK, 1.3);
    oval(49, 13.8, 1.3, 0.9, 'rgba(255,255,255,0.95)', null, 0, -0.6);
    circ(52.6, 24.6, 1.3, '#9cf04a', INK, 0.9);
  };

  // a stoppered glass phial with one shining dewdrop in it, a leaf tied at its neck
  DRAW.a_vial = function () {
    use();
    glow(32, 38, 22, 'rgba(150,225,255,0.4)');
    at(32, 35, 0.16, function () {
      const tube = function () { X.moveTo(-6, -17); X.lineTo(-6, -12.5); X.quadraticCurveTo(-11.5, -10.5, -11.5, -4); X.lineTo(-11.5, 11); X.bezierCurveTo(-11.5, 26.5, 11.5, 26.5, 11.5, 11); X.lineTo(11.5, -4); X.quadraticCurveTo(11.5, -10.5, 6, -12.5); X.lineTo(6, -17); X.closePath(); };
      rr(-4.8, -27.5, 9.6, 9, 1.8, lin(-5, 0, 5, 0, ['#e6b87e', '#b98850', '#7c5630']), INK, 1.8);
      line([-3, -24.6, 3, -24.6], 'rgba(90,56,24,0.6)', 0.9); circ(-1.6, -22, 0.5, 'rgba(80,50,24,0.6)', null); circ(1.8, -26, 0.5, 'rgba(80,50,24,0.6)', null);
      path(tube, lin(-12, 0, 12, 0, ['rgba(222,246,255,0.5)', 'rgba(170,220,240,0.24)', 'rgba(120,180,220,0.42)']), null);
      clip(tube, function () {
        glow(0, 9, 13, 'rgba(190,245,255,0.95)');
        X.fillStyle = lin(0, 12, 0, 23, ['rgba(40,90,150,0)', 'rgba(40,90,150,0.35)']); X.fillRect(-13, 10, 26, 14);
      });
      // the dewdrop
      const drop = function () { X.moveTo(0, -4.5); X.bezierCurveTo(6.5, 3, 8.6, 9, 8, 12); X.bezierCurveTo(7, 19, -7, 19, -8, 12); X.bezierCurveTo(-8.6, 9, -6.5, 3, 0, -4.5); X.closePath(); };
      path(drop, rad(0, 10, 10, ['#ffffff', '#c6f4ff', '#58bfee', '#2a7ec4'], -2.6, 7), null);
      clip(drop, function () { path(function () { X.arc(0, 10.5, 5.6, 0.1 * PI, 0.7 * PI); }, null, 'rgba(255,255,255,0.7)', 1.6); });
      path(drop, null, '#1a4c86', 1.4);
      oval(-3, 7, 2.2, 1.5, '#ffffff', null, 0, -0.7);
      path(tube, null, INK, 2.3);
      rr(-7.8, -19.4, 15.6, 3.6, 1.6, lin(0, -19.4, 0, -15.8, ['#f2fbff', '#9cc8e0']), INK, 1.6);
      line([-8.6, -3, -8.6, 13], 'rgba(255,255,255,0.85)', 1.8);
      path(function () { X.arc(0, 11, 8.4, 0.08 * PI, 0.34 * PI); }, null, 'rgba(255,255,255,0.45)', 1.3);
      // twine and a leaf
      line([-6.4, -13.6, 6.4, -13.6], INK, 3.2); line([-6.4, -13.6, 6.4, -13.6], '#c8a868', 1.6);
      path(function () { X.moveTo(6, -13.5); X.bezierCurveTo(11, -17, 17.5, -15, 19.5, -9.5); X.bezierCurveTo(14, -7.5, 8.5, -9.5, 6, -13.5); X.closePath(); }, lin(6, -16, 19, -8, ['#b8ec7a', '#5aa63a']), INK, 1.4);
      line([7.5, -13, 17, -10.6], 'rgba(30,80,20,0.7)', 0.9);
    });
    star(50, 20, 3, '#ffffff'); star(13, 44, 2, '#e4f8ff'); circ(49, 47, 1, '#d8f6ff', null);
  };

  // a thumb-sized terracotta idol: a great head with coffee-bean eyes, arms folded on its belly
  DRAW.a_idol = function () {
    use();
    at(32, 34, -0.05, function () {
      const clay = lin(-14, -24, 14, 26, ['#f6c090', '#d98450', '#a8552c', '#7a3a1c']), cut = '#5a2812';
      rr(-13.5, 21.5, 27, 5.6, 2, clay, INK, 2);
      // the body
      const body = function () { X.moveTo(-8, 0); X.bezierCurveTo(-15.5, 5, -14.5, 19, -11.5, 22.5); X.lineTo(11.5, 22.5); X.bezierCurveTo(14.5, 19, 15.5, 5, 8, 0); X.closePath(); };
      path(body, clay, INK, 2.2);
      clip(body, function () {
        for (let k = -3; k <= 3; k++) line([k * 3.6 - 1.8, 21, k * 3.6, 17.6, k * 3.6 + 1.8, 21], cut, 1);
        X.fillStyle = lin(0, 0, 15, 0, ['rgba(60,20,6,0)', 'rgba(60,20,6,0.32)']); X.fillRect(0, -2, 16, 26);
      });
      // the folded arms: two rolls of clay
      [-1, 1].forEach(function (s) {
        const arm = ribbon(bez([s * 11, 3.5], [s * 15, 9], [s * 9, 13.5], [s * 1.4, 11.6]), function () { return 5; }, 14);
        path(arm.shape, clay, INK, 1.6);
        [0.5, 1.9, 3.3].forEach(function (d) { line([s * (0.6 + d), 9.8, s * (0.6 + d), 13.2], cut, 0.8); });
      });
      // the head, ears at its sides, a notched band over the brow
      [-1, 1].forEach(function (s) { circ(s * 13.4, -10, 3.4, clay, INK, 1.8); circ(s * 13.6, -10, 1.2, cut, null); });
      const head = function () { X.moveTo(-9, -25.5); X.lineTo(9, -25.5); X.quadraticCurveTo(13.5, -25, 13.5, -19); X.bezierCurveTo(14, -8, 10, 2.5, 0, 2.5); X.bezierCurveTo(-10, 2.5, -14, -8, -13.5, -19); X.quadraticCurveTo(-13.5, -25, -9, -25.5); X.closePath(); };
      path(head, clay, INK, 2.3);
      clip(head, function () {
        X.fillStyle = 'rgba(110,46,18,0.32)'; X.fillRect(-14, -26, 28, 6.2);
        line([-14, -19.8, 14, -19.8], cut, 1.2);
        for (let k = -4; k <= 4; k++) line([k * 3, -25, k * 3, -20.6], cut, 0.9);
        X.fillStyle = lin(0, 0, 14, 0, ['rgba(60,20,6,0)', 'rgba(60,20,6,0.3)']); X.fillRect(0, -26, 15, 30);
        path(function () { X.moveTo(-11.5, -17); X.quadraticCurveTo(-12.5, -8, -8, -2); }, null, 'rgba(255,236,206,0.6)', 1.8);
      });
      // the carved face
      path(function () { X.moveTo(-10.5, -15); X.quadraticCurveTo(-5.5, -18.5, -1.2, -15.4); X.lineTo(-1.6, -7); X.lineTo(1.6, -7); X.lineTo(1.2, -15.4); X.quadraticCurveTo(5.5, -18.5, 10.5, -15); }, null, cut, 1.5);
      [-1, 1].forEach(function (s) {
        oval(s * 6, -11.4, 3.9, 2.5, '#f2b684', cut, 1.2, s * 0.1);
        line([s * 6 - 2.9, -11.4 - s * 0.2, s * 6 + 2.9, -11.4 + s * 0.2], cut, 1.3);
      });
      rr(-3.6, -4.6, 7.2, 3.6, 1.2, '#3a1608', cut, 1.1);
      line([-1.2, -4.6, -1.2, -1], '#d98450', 0.9); line([1.2, -4.6, 1.2, -1], '#d98450', 0.9);
      [[-5, 4.6], [-2.5, 5.6], [0, 6], [2.5, 5.6], [5, 4.6]].forEach(function (p) { circ(p[0], p[1], 0.85, cut, null); });
      line([9, -24.5, 7.4, -21.5, 9.2, -18], 'rgba(60,24,8,0.7)', 0.9);
    });
  };

  // a tiny woven cricket cage, an ember-bright cricket inside
  DRAW.a_cage = function () {
    use();
    glow(32, 40, 24, 'rgba(255,140,50,0.5)');
    at(32, 35, 0, function () {
      const cane = '#e2bc6c', dark = '#8a6026';
      const dome = function () { X.moveTo(-15, 17); X.lineTo(-15, -1); X.bezierCurveTo(-15, -19, 15, -19, 15, -1); X.lineTo(15, 17); X.closePath(); };
      // the loop it hangs by
      circ(0, -20.5, 4, null, INK, 3.8); circ(0, -20.5, 4, null, cane, 1.9);
      path(dome, rad(0, 9, 27, ['#fff0a0', '#ffb040', '#e0601e', '#7a2a10']), null);
      clip(dome, function () {
        glow(0, 9, 15, 'rgba(255,250,200,0.95)');
        // the cricket
        line([-2, 9.5, -8, 4.5, -10.5, 12.5], '#7a2a0c', 1.5); line([2, 9.5, 8, 4.5, 10.5, 12.5], '#7a2a0c', 1.5);
        oval(0, 10, 6.2, 3.6, rad(0, 10, 6.5, ['#ffffff', '#fff0a0', '#ffb030'], -1.5, 8.6), '#7a2a0c', 1.2);
        circ(-6.4, 9.4, 2.3, '#ffd24a', '#7a2a0c', 1);
        path(function () { X.moveTo(-7.4, 7.6); X.quadraticCurveTo(-11, 2, -6.5, -2); X.moveTo(-5.8, 7.4); X.quadraticCurveTo(-6.5, 2.5, -1.5, 0.5); }, null, '#7a2a0c', 0.9);
        line([1, 7.4, 3.6, 12.2], 'rgba(160,70,10,0.6)', 0.8); line([-2, 7, 0.4, 12.4], 'rgba(160,70,10,0.6)', 0.8);
      });
      // the bars, bent in to the crown, and the woven hoops
      [-11, -6.6, -2.2, 2.2, 6.6, 11].forEach(function (x) {
        const bar = function () { X.moveTo(x, 17); X.lineTo(x, -2); X.quadraticCurveTo(x, -12.5, x * 0.22, -14.4); };
        path(bar, null, INK, 2.7); path(bar, null, x < 0 ? cane : '#c89a4a', 1.3);
      });
      path(dome, null, INK, 2.4);
      path(function () { X.moveTo(-14, 16); X.lineTo(-14, -1); X.bezierCurveTo(-14, -10, -9, -14.4, -3, -15.4); }, null, 'rgba(255,240,190,0.75)', 1.2);
      rr(-15.6, -1.4, 31.2, 4, 1.4, cane, INK, 1.5);
      for (let k = -4; k <= 4; k++) line([k * 3.4 - 1, 2, k * 3.4 + 1, -0.8], dark, 0.9);
      oval(0, -14.6, 5.2, 2.6, cane, INK, 1.6);
      // the foot
      rr(-17.5, 15.5, 35, 6.6, 2.2, lin(0, 15.5, 0, 22, ['#f0cc80', '#b98a3c']), INK, 2);
      for (let k = -5; k <= 5; k++) line([k * 3.1 - 1.2, 20.6, k * 3.1 + 1.2, 17], dark, 0.9);
      rr(-13.5, 22, 5, 3, 1, dark, INK, 1.3); rr(8.5, 22, 5, 3, 1, dark, INK, 1.3);
    });
    circ(12, 20, 1.2, '#ffc060', null); circ(53, 26, 1, '#ffd070', null); circ(50, 12, 0.9, '#ff9a3a', null);
  };

  // a knucklebone on a leather thong, one end still bone, the other burnt black and smouldering
  DRAW.a_knuckle = function () {
    use();
    glow(41, 41, 16, 'rgba(255,110,40,0.4)');
    // the thong: a loop knotted round the bone's waist
    cord(function () { X.moveTo(30, 37); X.bezierCurveTo(12, 30, 14, 5, 31, 5); X.bezierCurveTo(48, 5, 51, 28, 34, 37); }, '#9a5a34', 2.2);
    path(function () { X.moveTo(27, 34.5); X.bezierCurveTo(15, 28, 17, 8, 31, 7); }, null, 'rgba(255,214,170,0.45)', 0.8);
    at(32, 42, -0.3, function () {
      const bone = function () {
        X.moveTo(-9, -5.5); X.bezierCurveTo(-11, -12.5, -21.5, -11, -19.5, -3); X.quadraticCurveTo(-22.5, 0, -19.5, 3);
        X.bezierCurveTo(-21.5, 11, -11, 12.5, -9, 5.5); X.quadraticCurveTo(0, 3.4, 9, 5.5);
        X.bezierCurveTo(11, 12.5, 21.5, 11, 19.5, 3); X.quadraticCurveTo(22.5, 0, 19.5, -3);
        X.bezierCurveTo(21.5, -11, 11, -12.5, 9, -5.5); X.quadraticCurveTo(0, -3.4, -9, -5.5); X.closePath();
      };
      path(bone, lin(-21, 0, 21, 0, [[0, '#f6eeda'], [0.34, '#dccfae'], [0.5, '#7a6654'], [0.64, '#2a2022'], [1, '#0e0b0c']]), null);
      clip(bone, function () {
        path(function () { X.moveTo(-19, -4); X.bezierCurveTo(-19, -10, -12, -10, -9.5, -6); X.quadraticCurveTo(-3, -4.2, 2, -4.4); }, null, 'rgba(255,255,255,0.7)', 2);
        path(function () { X.moveTo(-19, 5); X.bezierCurveTo(-18, 11, -11, 11, -9, 6.4); X.quadraticCurveTo(0, 4.4, 9, 6.4); X.bezierCurveTo(11, 11, 18, 11, 19, 5); }, null, 'rgba(30,16,10,0.4)', 2.6);
        [[-15, 1.5], [-12.5, -2.5], [-16.5, -4.5], [-8, 1]].forEach(function (p) { circ(p[0], p[1], 0.75, 'rgba(120,96,60,0.6)', null); });
        glow(13, 0, 10, 'rgba(255,96,24,0.55)');
        [[5, -4.5, 9, -1, 8, 3, 12, 6, 13, 10], [9, -1, 14, -2.5, 17, -7], [8, 3, 3, 4.5], [14, -2.5, 18.5, 1]].forEach(function (p) { line(p, 'rgba(255,96,24,0.95)', 2.8); line(p, '#ffd65a', 1.1); });
        poly([11, -9.5, 16.5, -8.5, 14, -5], 'rgba(255,255,255,0.14)', null);
      });
      path(bone, null, INK, 2.3);
      // the thong's two turns
      [-2.4, 0.6].forEach(function (x) { line([x, -5.2, x + 0.5, 5.2], INK, 3.6); line([x, -5.2, x + 0.5, 5.2], '#9a5a34', 2); });
    });
    circ(52, 28, 1.3, '#ffb050', null); circ(56, 20, 1, '#ffd070', null); circ(47, 23, 0.9, '#ff8a3a', null);
  };

  // ---- Uncommon
  // a copper bangle: a mongoose run round in a ring, biting the tip of its own banded tail
  DRAW.a_bangle = function () {
    use();
    glow(32, 33, 24, 'rgba(255,150,90,0.3)');
    const cx = 32, cy = 34, R = 17, th0 = -0.75, span = TAU - 0.42;
    const P = function (t) { const a = th0 + t * span; return [cx + Math.cos(a) * R, cy + Math.sin(a) * R]; };
    const W = function (t) { return t < 0.56 ? 6.6 + 2.8 * Math.sin(PI * Math.min(1, t / 0.56)) : 1.8 + 4.8 * Math.pow(1 - (t - 0.56) / 0.44, 0.8); };
    const rb = ribbon(P, W, 72);
    // the paws, tucked against the ring
    [0.13, 0.2, 0.44, 0.51].forEach(function (t) { const p = P(t), a = th0 + t * span; at(cx + Math.cos(a) * (R + W(t) / 2 + 0.6), cy + Math.sin(a) * (R + W(t) / 2 + 0.6), a, function () { oval(0, 0, 3.4, 2.7, '#d87a48', INK, 1.4); line([2, -1.2, 3.6, -1.2], INK, 0.8); line([2.3, 0.5, 3.9, 0.5], INK, 0.8); }); return p; });
    path(rb.shape, lin(14, 14, 50, 54, ['#ffd2a8', '#e58a52', '#b4562a', '#7a3216']), null);
    clip(rb.shape, function () {
      // the bands of its tail
      for (let i = 43; i < 72; i += 4) trace([rb.A[i], rb.Z[i]], '#4e1e0c', 2.5);
      // its coat, in short strokes, and a few flecks of verdigris
      for (let i = 4; i < 40; i += 2) { const a = rb.A[i], z = rb.Z[i], c = rb.C[i], n = rb.C[i + 2]; trace([[a[0] * 0.6 + c[0] * 0.4, a[1] * 0.6 + c[1] * 0.4], [n[0] * 0.75 + a[0] * 0.25, n[1] * 0.75 + a[1] * 0.25]], 'rgba(110,44,16,0.4)', 0.9); trace([[z[0] * 0.6 + c[0] * 0.4, z[1] * 0.6 + c[1] * 0.4], [n[0] * 0.75 + z[0] * 0.25, n[1] * 0.75 + z[1] * 0.25]], 'rgba(110,44,16,0.4)', 0.9); }
      trace(rb.Z.slice(2, 70), 'rgba(255,240,214,0.6)', 2);
      trace(rb.A.slice(2, 70), 'rgba(70,24,8,0.45)', 2.6);
      [18, 27, 37, 52].forEach(function (i) { circ(rb.C[i][0] + 1, rb.C[i][1] + 1.2, 1.1, 'rgba(70,200,170,0.75)', null); });
    });
    path(rb.shape, null, INK, 2.2);
    // the head, biting
    at(P(0.012)[0], P(0.012)[1], th0 - PI / 2 + 0.1, function () {
      [-1, 1].forEach(function (s) { circ(-3.6, s * 5, 2.5, '#d87a48', INK, 1.3); circ(-3.6, s * 5, 1, '#6a2a12', null); });
      path(function () { X.moveTo(-6.5, -5); X.quadraticCurveTo(2, -6.6, 9.5, -1.6); X.quadraticCurveTo(11, 0, 9.5, 1.6); X.quadraticCurveTo(2, 6.6, -6.5, 5); X.quadraticCurveTo(-8.5, 0, -6.5, -5); X.closePath(); }, lin(-6, -6, 9, 6, ['#ffd8b4', '#e58a52', '#a84a22']), INK, 1.9);
      [-1, 1].forEach(function (s) { circ(2.6, s * 2.9, 1.5, rad(2.6, s * 2.9, 1.6, ['#eaffc8', '#7ad84a', '#1e6a1e'], 2.1, s * 2.9 - 0.5), INK, 0.8); });
      circ(9.6, 0, 1.4, '#2a1008', null);
      line([-4, 0, 4.5, 0], 'rgba(110,44,16,0.5)', 0.9);
    }, 1.32);
  };

  // a broken piece of paper wasp comb with a long needle run through it
  DRAW.a_comb = function () {
    use();
    const r = 6.6, wx = r * Math.sqrt(3), cells = [[-0.5, -1], [0.5, -1], [-1, 0], [0, 0], [1, 0], [-0.5, 1], [0.5, 1], [1.5, 1]];
    const hex = function (x, y, k) { return function () { for (let i = 0; i < 6; i++) { const a = PI / 6 + i * PI / 3; if (!i) X.moveTo(x + Math.cos(a) * k, y + Math.sin(a) * k); else X.lineTo(x + Math.cos(a) * k, y + Math.sin(a) * k); } X.closePath(); }; };
    const steel = function (pts, tip) { line(pts, INK, 3.6); line(pts, '#dfe7f2', 1.9); line([pts[0] - 0.4, pts[1] - 0.5, pts[2] - 0.4, pts[3] - 0.5], '#ffffff', 0.7); if (tip) poly(tip, '#dfe7f2', INK, 1.2); };
    // the needle's point, coming out behind the comb
    steel([33, 33, 13, 53], [14.6, 49.4, 7.5, 58.5, 16.8, 51.8]);
    at(30, 34, -0.2, function () {
      const all = function (k) { return function () { cells.forEach(function (c) { hex(c[0] * wx, c[1] * r * 1.5, k)(); }); }; };
      path(all(r + 2.6), INK, null);
      path(all(r + 1.5), lin(-18, -14, 20, 16, ['#efe4c8', '#c9b78e', '#8e7a58']), null);
      clip(all(r + 1.5), function () {
        // the paper's bands
        for (let k = -6; k <= 7; k++) path(function () { X.moveTo(-24, k * 4.6 - 3); X.quadraticCurveTo(0, k * 4.6 + 3, 28, k * 4.6 - 2); }, null, k % 2 ? 'rgba(110,90,60,0.4)' : 'rgba(255,250,230,0.4)', 1.1);
      });
      cells.forEach(function (c, i) {
        const x = c[0] * wx, y = c[1] * r * 1.5, cell = hex(x, y, r - 1.3);
        if (i === 1 || i === 5) {          // two cells capped over with white silk
          path(cell, rad(x, y, r, ['#ffffff', '#f2eede', '#c8c0a4'], x - 1.6, y - 1.8), 'rgba(70,56,34,0.9)', 1.2);
          path(function () { X.arc(x, y, r - 3.4, 0.1 * PI, 0.8 * PI); }, null, 'rgba(120,104,70,0.45)', 0.9);
        } else {
          path(cell, rad(x, y, r, ['#120c08', '#2e2014', '#5a442a'], x + 0.8, y + 1.2), 'rgba(40,28,14,0.95)', 1.2);
          path(function () { X.arc(x, y, r - 2.2, 1.15 * PI, 1.75 * PI); }, null, 'rgba(0,0,0,0.5)', 1.6);
        }
      });
      // its torn stalk
      poly([-3, -r * 1.5 - 7.6, 2.6, -r * 1.5 - 7.4, 1.4, -r * 1.5 - 13, -1.2, -r * 1.5 - 11.2], '#a8946c', INK, 1.5);
    });
    // the needle going in at the middle cell, its eye threaded in wasp colours
    steel([32.5, 33.5, 53, 13]);
    oval(54.4, 11.6, 3.3, 1.9, null, INK, 3, -0.78); oval(54.4, 11.6, 3.3, 1.9, null, '#dfe7f2', 1.4, -0.78);
    const th = function () { X.moveTo(55, 11); X.bezierCurveTo(60, 15, 51, 20, 57, 25); X.quadraticCurveTo(60, 28, 57.5, 31.5); };
    path(th, null, INK, 2.8); path(th, null, '#ffd028', 1.5);
    X.save(); X.setLineDash([1.6, 2.6]); path(th, null, '#1a1408', 1.5); X.restore();
    circ(32.8, 33.2, 1.5, '#0a0604', null);
  };

  // a small curled horn, black, split with glowing cracks, its broken root still an ember
  DRAW.a_cinderhorn = function () {
    use();
    glow(28, 38, 25, 'rgba(255,90,30,0.42)');
    const P = bez([17, 53], [4, 24], [30, 2], [50, 17]), W = function (t) { return 17 * Math.pow(1 - t, 0.6) + 0.6; };
    const rb = ribbon(function (t) { const p = P(t), k = Math.max(0, t - 0.72) / 0.28; return [p[0] + k * k * 3, p[1] + k * k * 9]; }, W, 48);
    path(rb.shape, lin(8, 12, 44, 52, ['#5a4c52', '#2a2226', '#0c0a0b']), null);
    clip(rb.shape, function () {
      // the growth rings, then the cracks that glow through them
      for (let i = 5; i < 46; i += 3) { trace([rb.A[i], rb.Z[i]], 'rgba(0,0,0,0.5)', 1.3); trace([rb.A[i + 1], rb.Z[i + 1]], 'rgba(255,255,255,0.1)', 0.9); }
      glow(18, 44, 16, 'rgba(255,80,20,0.6)');
      const mid = function (i, k) { const a = rb.A[i], z = rb.Z[i]; return [a[0] + (z[0] - a[0]) * k, a[1] + (z[1] - a[1]) * k]; };
      const cr = [[mid(0, 0.55), mid(4, 0.4), mid(8, 0.62), mid(13, 0.42), mid(18, 0.6), mid(24, 0.45), mid(30, 0.55), mid(37, 0.5)], [mid(4, 0.4), mid(6, 0.1), mid(7, 0)], [mid(8, 0.62), mid(10, 0.85), mid(11, 1)], [mid(13, 0.42), mid(15, 0.12), mid(17, 0)], [mid(18, 0.6), mid(21, 1)], [mid(24, 0.45), mid(26, 0)]];
      cr.forEach(function (p) { trace(p, 'rgba(160,24,6,0.9)', 4.2); });
      cr.forEach(function (p) { trace(p, '#ff7a2a', 2.4); });
      cr.forEach(function (p) { trace(p, '#ffe27a', 0.9); });
      trace(rb.A.slice(3, 40), 'rgba(255,255,255,0.22)', 2.2);
    });
    path(rb.shape, null, INK, 2.4);
    // the root, broken off and burning
    const a = rb.A[0], z = rb.Z[0], m = [(a[0] + z[0]) / 2, (a[1] + z[1]) / 2];
    at(m[0], m[1], Math.atan2(z[1] - a[1], z[0] - a[0]), function () {
      oval(0, 0.6, 8.6, 3.4, rad(0, 0.6, 8.6, ['#fff6c0', '#ffb030', '#e0461a', '#7a160a']), INK, 1.8);
    });
    flame(m[0] + 0.5, m[1] + 3, 0.42, '#ff5a1e', '#ffe08a');
    circ(52, 34, 1.2, '#ffb050', null); circ(43, 40, 1, '#ffd070', null); circ(49, 46, 0.9, '#ff8a3a', null);
  };

  // a toadstone: a warty olive dome in a rough bronze setting, a reed mace bound behind it
  DRAW.a_toadstone = function () {
    use();
    // the reed
    line([9, 59, 53, 7], INK, 3.8); line([9, 59, 53, 7], '#86a845', 2);
    const blade = ribbon(bez([12, 56], [8, 40], [16, 24], [12, 9]), function (t) { return 4.6 * Math.sin(PI * Math.min(1, t * 1.6 + 0.12)) * (1 - t * 0.7) + 0.5; }, 20);
    path(blade.shape, lin(8, 10, 16, 56, ['#c0e078', '#6e9a38']), INK, 1.5);
    line([40.5, 22, 49.5, 11.2], INK, 9.6); line([40.5, 22, 49.5, 11.2], '#7c4a24', 7.2); line([39.8, 20, 47.6, 10.6], 'rgba(255,214,170,0.45)', 1.3);
    line([49.5, 11.2, 55, 4.6], INK, 2.6); line([49.5, 11.2, 55, 4.6], '#c8b06a', 1.1);
    at(31, 39, -0.06, function () {
      // the setting: hammered bronze, four claws
      const bronze = lin(-20, -15, 20, 16, ['#f6d898', '#c08a44', '#7a5022', '#4a2e12']);
      oval(0, 0, 20.5, 15.5, bronze, INK, 2.3);
      for (let i = 0; i < 26; i++) { const an = i * TAU / 26; line([Math.cos(an) * 16.6, Math.sin(an) * 12, Math.cos(an) * 19.2, Math.sin(an) * 14.4], 'rgba(60,34,10,0.6)', 1); }
      [[-13, 9.5], [14.5, 7], [4, -13.6]].forEach(function (p) { circ(p[0], p[1], 1.1, 'rgba(80,200,170,0.75)', null); });
      // the stone
      const dome = function () { X.ellipse(0, -0.6, 15.6, 11.2, 0, 0, TAU); };
      path(dome, rad(0, -0.6, 16, ['#dfe48a', '#99a744', '#566a22', '#2e3c12'], -5.5, -5.5), null);
      clip(dome, function () {
        [[-8, -4, 2.5], [-2, 2.4, 3], [6, -3.6, 2.7], [9.5, 3.4, 2.1], [-9.5, 3.6, 2], [1, -6.6, 1.8], [4, 6.4, 1.9], [-4.4, 7, 1.5], [11.6, -1.6, 1.4], [-12.6, -1, 1.3]].forEach(function (w) {
          circ(w[0] + 0.5, w[1] + 0.8, w[2] + 0.3, 'rgba(26,36,8,0.55)', null);
          circ(w[0], w[1], w[2], rad(w[0], w[1], w[2] + 0.2, ['#f0f2a4', '#aab850', '#62782a'], w[0] - w[2] * 0.4, w[1] - w[2] * 0.4), null);
        });
        path(function () { X.ellipse(0, -0.6, 13, 8.8, 0, 0.1 * PI, 0.9 * PI); }, null, 'rgba(20,30,6,0.4)', 2.4);
      });
      path(dome, null, INK, 2);
      path(function () { X.ellipse(0, -0.6, 12.4, 8.2, 0, 1.08 * PI, 1.5 * PI); }, null, 'rgba(255,255,255,0.75)', 1.7);
      [[-14.5, -9.5, -2.4], [14.5, -9.5, -0.75], [14.5, 8.5, 0.75], [-14.5, 8.5, 2.4]].forEach(function (c) { at(c[0], c[1], c[2], function () { poly([-3, -2.6, 5.4, 0, -3, 2.6], bronze, INK, 1.4); }); });
    });
  };

  // a string of white prayer beads, a tassel of grey heron plumes hanging from its great bead
  DRAW.a_beads = function () {
    use();
    glow(32, 26, 22, 'rgba(210,225,255,0.3)');
    // the plumes
    [[-1, 0.9], [1, 0.9], [0, 1]].forEach(function (f) {
      const s = f[0], e = [32 + s * 11.5, 61 - Math.abs(s) * 4];
      const rb = ribbon(bez([32, 43], [32 + s * 2, 50], [32 + s * 9, 52], e), function (t) { return 6.4 * f[1] * Math.sin(PI * Math.min(1, t * 0.9 + 0.1)) + 0.6; }, 20);
      path(rb.shape, lin(32, 43, e[0], e[1], [[0, '#f4f8ff'], [0.5, '#a9bad4'], [0.8, '#62769a'], [1, '#232c40']]), null);
      clip(rb.shape, function () { for (let i = 2; i < 19; i += 2) { trace([rb.C[i], rb.A[Math.min(20, i + 2)]], 'rgba(30,40,70,0.3)', 0.8); trace([rb.C[i], rb.Z[Math.min(20, i + 2)]], 'rgba(30,40,70,0.3)', 0.8); } });
      path(rb.shape, null, INK, 1.7);
      trace(rb.C.slice(0, 18), 'rgba(255,255,255,0.8)', 0.9);
    });
    // the gold cap and the great bead
    path(function () { X.moveTo(28.4, 46); X.lineTo(29.6, 40.4); X.lineTo(34.4, 40.4); X.lineTo(35.6, 46); X.quadraticCurveTo(32, 47.6, 28.4, 46); X.closePath(); }, lin(28, 0, 36, 0, ['#fff0b0', '#e8b040', '#9a6410']), INK, 1.5);
    line([29.4, 43.2, 34.6, 43.2], 'rgba(110,64,6,0.7)', 0.9);
    // the string, then its beads
    const cx = 32, cy = 20.5, rx = 17, ry = 14.5, n = 17;
    path(function () { X.ellipse(cx, cy, rx, ry, 0, 0, TAU); }, null, '#7a6a52', 1.3);
    for (let i = 1; i < n; i++) {
      const a = PI / 2 + i * TAU / n, x = cx + Math.cos(a) * rx, y = cy + Math.sin(a) * ry, blue = i % 4 === 0 && i !== 8;
      circ(x, y, 3.1, rad(x, y, 3.3, blue ? ['#f2fbff', '#8ab4e6', '#34568e'] : ['#ffffff', '#eceef4', '#9aa2ba'], x - 1, y - 1.1), INK, 1.3);
      circ(x - 1, y - 1.1, 0.75, 'rgba(255,255,255,0.95)', null);
    }
    circ(32, 36.2, 5, rad(32, 36.2, 5.2, ['#f4fbff', '#86aee0', '#2c4a84'], 30.4, 34.4), INK, 1.7);
    path(function () { X.arc(32, 36.2, 3.1, 0.1 * PI, 0.7 * PI); }, null, 'rgba(210,235,255,0.55)', 1);
    oval(30.4, 34.3, 1.6, 1.1, 'rgba(255,255,255,0.95)', null, 0, -0.6);
    star(52, 44, 2.2, '#f0f6ff');
  };

  // a lynx's ear-tuft charm: russet spotted fur, the black tuft at its tip, bound in leather with a claw
  DRAW.a_tuft = function () {
    use();
    at(30, 32, -0.14, function () {
      // the long black hairs of the tuft
      [[-3.4, -32, -1.6], [-0.6, -34, 0.4], [2.6, -32.5, 1.8], [5, -29, 3.4]].forEach(function (h) {
        const rb = ribbon(bez([h[2] * 0.3, -19], [h[2], -24], [h[0] - 0.8, -27], [h[0], h[1]]), function (t) { return 3.4 * (1 - t) + 0.5; }, 10);
        path(rb.shape, '#17131a', INK, 1.2);
      });
      // a fringe of fur below the band
      [-10.5, -6.4, -2.2, 2, 6.2, 10.4].forEach(function (x, i) {
        const rb = ribbon(bez([x, 18], [x - 0.6, 22], [x + (i % 2 ? 1.2 : -1.2), 25], [x + (i % 2 ? 1.6 : -1.2), 26 - (i % 3)]), function (t) { return 6.4 * Math.pow(1 - t, 0.7) + 0.6; }, 10);
        path(rb.shape, lin(0, 18, 0, 29, ['#e08a48', '#a84e20']), INK, 1.3);
      });
      const ear = function () { X.moveTo(-12.5, 15); X.bezierCurveTo(-15, 1, -8.5, -14, 0.5, -22.5); X.bezierCurveTo(8.5, -14, 14, 1, 12.5, 15); X.closePath(); };
      path(ear, lin(-13, -16, 13, 15, ['#f6b272', '#d6702e', '#9a4218']), null);
      clip(ear, function () {
        // the pale inner fur, the dark tip, the spots
        path(function () { X.moveTo(-6.5, 16); X.bezierCurveTo(-8, 4, -4, -7, 0.4, -12.5); X.bezierCurveTo(4.6, -7, 8, 4, 6.5, 16); X.closePath(); }, lin(0, -12, 0, 16, ['#f0c8a0', '#fff2dc']), null);
        for (let k = 0; k < 6; k++) [-1, 1].forEach(function (s) { line([s * (1 + k * 0.5), 14 - k * 4.2, s * (4.2 + k * 0.1), 10 - k * 4.2], 'rgba(170,110,70,0.55)', 0.9); });
        path(function () { X.moveTo(-9, -12); X.quadraticCurveTo(0.5, -17, 9.5, -12); X.lineTo(4, -26); X.lineTo(-4, -26); X.closePath(); }, '#17131a', null);
        [[-9.4, 9, 1.5], [-9.6, 2, 1.4], [-7.6, -5, 1.2], [9.6, 9.6, 1.5], [10, 2.6, 1.4], [8, -4.6, 1.2]].forEach(function (s) { oval(s[0], s[1], s[2], s[2] * 1.3, '#3a1c0e', null, 0, s[0] < 0 ? 0.3 : -0.3); });
        path(function () { X.moveTo(-12.5, 15); X.bezierCurveTo(-15, 1, -8.5, -14, 0.5, -22.5); }, null, 'rgba(255,236,206,0.55)', 2.4);
      });
      path(ear, null, INK, 2.3);
      // the leather band, stitched, and the claw on its thong
      rr(-15, 12.2, 30, 7.6, 2.6, lin(0, 12, 0, 20, ['#9a6238', '#5a341a']), INK, 2);
      for (let k = -4; k <= 4; k++) line([k * 3 - 0.9, 14.6, k * 3 + 0.9, 17.4], '#f0dcae', 1);
      cord(function () { X.moveTo(13.5, 17); X.quadraticCurveTo(19.5, 17, 19.5, 21.5); }, '#9a6238', 1.5);
      const claw = ribbon(bez([20, 20], [25, 26.5], [21.5, 33.5], [14, 33]), function (t) { return 6.2 * Math.pow(1 - t, 0.8) + 0.4; }, 18);
      path(claw.shape, lin(14, 32, 24, 20, ['#fffaf0', '#e4d6b4', '#a89468']), INK, 1.6);
      trace(claw.A.slice(2, 14), 'rgba(255,255,255,0.8)', 1);
      rr(16.4, 18, 7, 3.6, 1.4, '#e8b840', INK, 1.2);
    });
  };

  // ---- Rare
  // the end of a scorpion's tail in blown glass: clear green beads, the bulb with venom pooled in it, the sting
  DRAW.a_glasssting = function () {
    use();
    glow(30, 30, 25, 'rgba(150,255,210,0.38)');
    const glass = function (x, y) { return rad(x, y, 14, ['rgba(246,255,250,0.92)', 'rgba(176,236,206,0.72)', 'rgba(74,170,136,0.8)', 'rgba(30,96,84,0.88)'], x - 3.5, y - 4); };
    const edge = '#143a34';
    // the sting, hooked down
    const rb = ribbon(bez([23, 17], [8, 9], [1, 30], [13, 43]), function (t) { return 9.5 * Math.pow(1 - t, 0.85) + 0.3; }, 30);
    path(rb.shape, lin(22, 14, 8, 40, ['rgba(214,250,232,0.85)', 'rgba(120,214,176,0.7)', 'rgba(236,255,246,0.95)']), null);
    trace(rb.C.slice(0, 26), 'rgba(40,130,104,0.55)', 1.3);
    path(rb.shape, null, edge, 2);
    trace(rb.A.slice(3, 24), 'rgba(255,255,255,0.9)', 1.1);
    // the beads of the tail, each a blown bubble with a darker hollow
    [[52, 54, 5.6, 5], [47.5, 44.5, 6.6, 5.8], [41, 34, 7.6, 6.6]].forEach(function (b) {
      at(b[0], b[1], -0.95, function () {
        oval(0, 0, b[2], b[3], glass(0, 0), null);
        oval(0.6, 0.6, b[2] * 0.5, b[3] * 0.48, 'rgba(30,110,90,0.4)', null);
        oval(0, 0, b[2], b[3], null, edge, 2);
      });
      path(function () { X.arc(b[0], b[1], b[3] - 1.6, 1.05 * PI, 1.5 * PI); }, null, 'rgba(255,255,255,0.95)', 1.5);
    });
    // the bulb
    const bulb = function () { X.ellipse(29.5, 23, 12.5, 10, -0.3, 0, TAU); };
    path(bulb, glass(29.5, 23), null);
    clip(bulb, function () {
      path(function () { X.moveTo(15, 26.5); X.quadraticCurveTo(24, 24.5, 30, 27); X.quadraticCurveTo(37, 29.5, 44, 26); X.lineTo(44, 36); X.lineTo(15, 36); X.closePath(); }, lin(0, 25, 0, 34, ['rgba(190,255,120,0.95)', 'rgba(70,200,90,0.95)']), null);
      path(function () { X.moveTo(15, 26.5); X.quadraticCurveTo(24, 24.5, 30, 27); X.quadraticCurveTo(37, 29.5, 44, 26); }, null, 'rgba(240,255,210,0.95)', 1);
      circ(25, 29.6, 0.9, 'rgba(240,255,220,0.9)', null); circ(33, 30.6, 0.7, 'rgba(240,255,220,0.9)', null);
      path(function () { X.ellipse(29.5, 23, 10.4, 7.8, -0.3, 0.05 * PI, 0.6 * PI); }, null, 'rgba(20,90,76,0.4)', 2);
    });
    path(bulb, null, edge, 2.2);
    path(function () { X.ellipse(29.5, 23, 9.4, 6.8, -0.3, 1.02 * PI, 1.5 * PI); }, null, '#ffffff', 2);
    circ(36.5, 17.2, 1.1, 'rgba(255,255,255,0.9)', null);
    // a drop at the point
    path(function () { X.moveTo(13.2, 43.4); X.quadraticCurveTo(16.4, 48.4, 13.4, 50.4); X.quadraticCurveTo(10.2, 48.6, 13.2, 43.4); X.closePath(); }, '#aaf27a', edge, 1.1);
    star(50, 16, 3, '#ffffff'); star(22, 55, 2, '#e6fff4');
  };

  // a white owl's feather rimed with frost, icicles hanging from its lower edge (the feather itself is the house's own)
  DRAW.a_frostfeather = function (o) {
    use();
    glow(34, 34, 24, 'rgba(170,220,255,0.4)');
    const c = Math.cos(o.tilt), s = Math.sin(o.tilt);
    const S = function (lx, ly) { return [32 + lx * c - ly * s, 33 + lx * s + ly * c]; };
    // where the lower edge of the vane runs, for the ice to hang from
    const low = function (u) { const t = 0.2 + 0.79 * u, f = u > 1 - o.tip ? Math.sqrt(Math.max(0, 1 - Math.pow((u - 1 + o.tip) / o.tip, 2))) : 1; return S(o.bend * Math.sin(PI * t) + o.wr * f * 0.9, 28 - 56 * t); };
    const ice = function (p, w, len) {
      poly([p[0] - w, p[1] - 1, p[0] + w, p[1] - 1, p[0] + 0.4, p[1] + len], lin(p[0] - w, 0, p[0] + w, 0, ['#ffffff', '#b4e0fa', '#5aa4dc']), INK, 1.3);
      line([p[0] - w * 0.35, p[1] + 0.6, p[0] + 0.1, p[1] + len * 0.6], 'rgba(255,255,255,0.95)', 0.9);
    };
    [[0.14, 2.2, 7.5], [0.5, 2.4, 9.5], [0.84, 2, 7]].forEach(function (i) { ice(low(i[0]), i[1], i[2]); });
    DRAW.feather(o);
    [[0.32, 3, 13], [0.68, 2.8, 11]].forEach(function (i) { ice(low(i[0]), i[1], i[2]); });
    // frost stars on the vane
    const flake = function (p, r) { for (let i = 0; i < 3; i++) { const a = i * PI / 3 + 0.3; line([p[0] - Math.cos(a) * r, p[1] - Math.sin(a) * r, p[0] + Math.cos(a) * r, p[1] + Math.sin(a) * r], '#7ab8ea', 1); } circ(p[0], p[1], 0.7, '#ffffff', null); };
    flake(S(-5, -12), 2.6); flake(S(-4, 6), 2.2); flake(S(4, -3), 2);
    star(54, 10, 3, '#ffffff'); star(11, 26, 2.2, '#e6f6ff'); circ(22, 14, 1, '#ffffff', null);
  };

  // a branch of red coral on a stone, a pearl held in its fork
  DRAW.a_coral = function () {
    use();
    glow(32, 30, 20, 'rgba(255,200,220,0.4)');
    // each branch: start, bend, end, width
    const br = [[32, 57, 31, 50, 32, 43, 8.4], [31, 45, 20, 42, 17, 28, 6], [33, 45, 44, 42, 47, 27, 6], [19, 33, 11, 29, 10, 18, 4.2], [17.4, 30, 18, 20, 22.5, 12, 4.2], [45, 33, 53, 29, 54.5, 19, 4.2], [46.6, 29, 46, 19, 41.5, 10, 4.2], [11, 24, 7, 23, 5.5, 26, 3], [53.6, 24, 58, 22, 59, 25.5, 3], [20.4, 17, 17, 12, 15.5, 8.5, 3], [43.4, 15, 46, 9, 48.5, 6.5, 3], [30, 46, 23.6, 42, 24.4, 33.5, 4.4], [34, 46, 40.4, 42, 39.6, 33.5, 4.4]];
    const red = lin(0, 6, 0, 58, ['#ffa0a0', '#f0586e', '#c22a48', '#8a1630']);
    const run = function (b) { return function () { X.moveTo(b[0], b[1]); X.quadraticCurveTo(b[2], b[3], b[4], b[5]); }; };
    br.forEach(function (b) { path(run(b), null, INK, b[6] + 3.6); });
    br.forEach(function (b) { path(run(b), null, red, b[6]); });
    br.forEach(function (b) { path(function () { X.moveTo(b[0] - b[6] * 0.2, b[1] - 1); X.quadraticCurveTo(b[2] - b[6] * 0.22, b[3], b[4] - b[6] * 0.16, b[5] + 0.6); }, null, 'rgba(255,226,220,0.6)', Math.max(0.8, b[6] * 0.2)); });
    [[31, 51], [33.5, 47], [21.4, 39], [18, 33], [43, 39], [46.4, 33], [12, 24], [20, 19], [52.6, 25], [44.6, 17]].forEach(function (p) { circ(p[0], p[1], 0.7, 'rgba(110,10,30,0.6)', null); });
    [[10, 18], [22.5, 12], [54.5, 19], [41.5, 10], [5.5, 26], [59, 25.5], [15.5, 8.5], [48.5, 6.5]].forEach(function (p) { circ(p[0] - 0.3, p[1] - 0.3, 0.9, '#ffe4e0', null); });
    path(function () { X.moveTo(18, 58.5); X.quadraticCurveTo(19, 52.5, 26, 53.5); X.quadraticCurveTo(32, 51, 38, 53.5); X.quadraticCurveTo(45, 52.5, 46, 58.5); X.quadraticCurveTo(32, 62.5, 18, 58.5); X.closePath(); }, lin(18, 52, 46, 61, ['#c9c4be', '#827c78', '#4a4642']), INK, 2);
    // the pearl
    glow(32, 30.5, 14, 'rgba(255,244,250,0.85)');
    circ(32, 30.5, 7.2, rad(32, 30.5, 7.4, ['#ffffff', '#fff0f6', '#e6b6cc', '#b07a9c'], 29.8, 28), INK, 1.9);
    path(function () { X.arc(32, 30.5, 4.9, 0.1 * PI, 0.65 * PI); }, null, 'rgba(255,220,236,0.7)', 1.3);
    oval(29.6, 27.8, 2.3, 1.5, '#ffffff', null, 0, -0.6);
    // the two fingers of coral that hold it
    [[25.2, 36.5, 24.6, 31.5, 26.6, 28.6, 2.6], [38.8, 36.5, 39.4, 31.5, 37.4, 28.6, 2.6]].forEach(function (b) { path(run(b), null, INK, b[6] + 2.4); path(run(b), null, '#e04a62', b[6]); });
    star(52, 44, 2.2, '#fff0f4');
  };

  // a cluster of six-sided basalt columns, dark, their tops worn smooth
  DRAW.a_basalt = function () {
    use();
    const hexAt = function (x, y, r) { const p = []; for (let i = 0; i < 6; i++) { const a = i * PI / 3; p.push([x + Math.cos(a) * r, y + Math.sin(a) * r * 0.52]); } return p; };
    const column = function (x, top, r, base, tone) {
      const h = hexAt(x, top, r), d = base - top, q = function (a, b, col) { poly([a[0], a[1], b[0], b[1], b[0], b[1] + d, a[0], a[1] + d], col, INK, 1.2); };
      q(h[3], h[2], lin(0, top, 0, base, ['#5c6272', '#343844']));
      q(h[2], h[1], lin(0, top, 0, base, ['#40444f', '#20232b']));
      q(h[1], h[0], lin(0, top, 0, base, ['#2b2e38', '#121419']));
      // the cracks across its faces
      [0.3, 0.62].forEach(function (k, i) { const y = top + d * k + (i ? r * 0.2 : 0); if (d * k > 5) line([h[3][0] + 0.8, y, h[2][0], y + r * 0.5, h[1][0], y + r * 0.44 + i, h[0][0] - 0.8, y - 0.4], 'rgba(0,0,0,0.5)', 0.9); });
      line([h[2][0] + 0.9, h[2][1] + 2, h[2][0] + 0.9, base + r * 0.4], 'rgba(200,214,240,0.3)', 1);
      const cap = function () { X.moveTo(h[0][0], h[0][1]); for (let i = 1; i < 6; i++) X.lineTo(h[i][0], h[i][1]); X.closePath(); };
      path(cap, lin(x - r, top - r * 0.5, x + r, top + r * 0.5, tone), null);
      clip(cap, function () {
        line([h[4][0] + 1, h[4][1] + 1.2, x - r * 0.1, top - 0.4, x + r * 0.2, top + r * 0.3], 'rgba(20,22,30,0.5)', 0.9);
        line([h[3][0] + 1.4, h[3][1] - 0.6, h[4][0] + 0.6, h[4][1] + 1.3, h[5][0] - 0.6, h[5][1] + 1.3], 'rgba(255,255,255,0.5)', 1.2);
      });
      path(cap, null, INK, 1.7);
    };
    const A = ['#b4bccc', '#868e9e', '#5a6070'], B = ['#9ca4b4', '#727a8a', '#4c525e'];
    column(41, 12, 9.4, 52, A); column(24, 19, 8.8, 52, B); column(54, 27, 7.2, 52, B);
    column(13, 33, 7.4, 54, A); column(47, 37, 8.4, 54, A); column(30.5, 31, 9.8, 55, A); column(19, 46, 6.2, 56, B); column(41.5, 48, 5.4, 56, B);
    // the rubble at its foot, and sea-moss on a ledge
    [[9, 58.5, 3.6, 2.2], [27, 60, 4.4, 2.4], [38, 59.6, 3, 2], [51, 59, 4.6, 2.4], [58, 56, 2.6, 1.9]].forEach(function (p) { oval(p[0], p[1], p[2], p[3], lin(p[0] - 3, p[1] - 2, p[0] + 3, p[1] + 2, ['#727888', '#2c2f39']), INK, 1.3); });
    [[9.5, 33.4, 1.9], [12.4, 32.2, 2.2], [15.4, 33, 1.7], [49, 27.4, 1.8], [52, 26.4, 2]].forEach(function (m) { circ(m[0], m[1], m[2], '#86c25a', INK, 0.9); circ(m[0] - 0.5, m[1] - 0.6, 0.6, '#d0f0a0', null); });
    star(48, 8.5, 2.2, '#eef4ff');
  };

  // a round gold medallion rimmed in scales: a koi curled round the sun on blue enamel
  DRAW.a_koimedal = function () {
    use();
    glow(32, 35, 25, 'rgba(255,214,110,0.4)');
    // the red cord and its ring
    cord(function () { X.moveTo(22, 1); X.quadraticCurveTo(24, 9, 31, 11.5); X.moveTo(42, 1); X.quadraticCurveTo(40, 9, 33, 11.5); }, '#d8342c', 1.8);
    circ(32, 12.6, 3.2, null, INK, 3.4); circ(32, 12.6, 3.2, null, '#f0c040', 1.7);
    at(32, 37, 0, function () {
      const R = 21.5;
      circ(0, 0, R, lin(-R, -R, R, R, ['#fff6c0', '#f4c448', '#b87a14', '#7a4c08']), INK, 2.3);
      // the scales of the rim
      for (let i = 0; i < 20; i++) { const a = i * TAU / 20; path(function () { X.arc(Math.cos(a) * 16.4, Math.sin(a) * 16.4, 3.5, a - 1.25, a + 1.25); }, null, 'rgba(110,62,4,0.75)', 1.1); path(function () { X.arc(Math.cos(a) * 16.4, Math.sin(a) * 16.4, 2.4, a - 1.1, a + 1.1); }, null, 'rgba(255,250,210,0.55)', 0.8); }
      const pool = function () { X.arc(0, 0, 15, 0, TAU); };
      path(pool, rad(0, 0, 15, ['#7ae0e4', '#2a8fb4', '#124e82', '#0c2e5a'], -3, -4), null);
      clip(pool, function () {
        [[9, 0.9, 1.5], [12.4, 3.6, 4.5], [11, 0.2, 0.7]].forEach(function (w) { path(function () { X.arc(0, 0, w[0], w[1], w[2]); }, null, 'rgba(200,244,255,0.4)', 0.9); });
      });
      path(pool, null, 'rgba(70,36,2,0.95)', 1.6);
      // the koi, swimming round
      const th0 = -2.5, P = function (t) { const a = th0 + t * 4.25, r = 9.6 - t * 0.6; return [Math.cos(a) * r, Math.sin(a) * r]; };
      const W = function (t) { return 7.4 * Math.pow(1 - t, 0.62) * Math.min(1, 0.5 + t * 5) + 0.9; };
      const rb = ribbon(P, W, 40);
      const fin = function (i, side, len) { const c = rb.C[i], e = side > 0 ? rb.Z[i] : rb.A[i], n = rb.C[i + 3], dx = e[0] - c[0], dy = e[1] - c[1], d = Math.hypot(dx, dy) || 1; poly([e[0], e[1], e[0] + dx / d * len + (n[0] - c[0]) * 1.1, e[1] + dy / d * len + (n[1] - c[1]) * 1.1, n[0] + dx / d * (d - 0.4), n[1] + dy / d * (d - 0.4)], '#ffc27a', INK, 1); };
      fin(7, 1, 3.6); fin(7, -1, 3.6); fin(22, -1, 2.8);
      // its tail, two lobes
      const e = P(1), e0 = P(0.94), ta = Math.atan2(e[1] - e0[1], e[0] - e0[0]);
      at(e[0], e[1], ta, function () { path(function () { X.moveTo(-1.5, 0); X.quadraticCurveTo(3, -5.6, 8, -5.2); X.quadraticCurveTo(5, -1.2, 5.4, 0); X.quadraticCurveTo(5, 1.6, 7.6, 5.6); X.quadraticCurveTo(2.6, 5, -1.5, 0); X.closePath(); }, lin(0, 0, 8, 0, ['#ff8a3a', '#ffe6c0']), INK, 1.1); });
      path(rb.shape, lin(-10, -10, 10, 10, ['#ffffff', '#fff2dc', '#f0d4b0']), null);
      clip(rb.shape, function () {
        [[0, 5.2], [9, 3.6], [17, 3.2], [26, 2.4]].forEach(function (s) { circ(rb.C[s[0]][0], rb.C[s[0]][1], s[1], '#f2541c', null); });
        circ(rb.C[13][0], rb.C[13][1], 1.3, '#1c1410', null);
        trace(rb.C.slice(4, 36), 'rgba(120,40,0,0.3)', 0.8);
      });
      path(rb.shape, null, INK, 1.5);
      const hd = rb.C[2]; [rb.A[2], rb.Z[2]].forEach(function (p) { circ(hd[0] + (p[0] - hd[0]) * 0.55, hd[1] + (p[1] - hd[1]) * 0.55, 0.9, '#14121a', null); });
      // the sun
      for (let i = 0; i < 10; i++) { const a = i * TAU / 10 + 0.2; poly([Math.cos(a - 0.2) * 3.6, Math.sin(a - 0.2) * 3.6, Math.cos(a) * 6.2, Math.sin(a) * 6.2, Math.cos(a + 0.2) * 3.6, Math.sin(a + 0.2) * 3.6], '#ffd24a', 'rgba(110,60,0,0.9)', 0.8); }
      circ(0, 0, 3.7, rad(0, 0, 3.8, ['#fffbe0', '#ffd24a', '#e8901c'], -1, -1.2), 'rgba(110,60,0,0.95)', 1.1);
      path(function () { X.arc(0, 0, R - 2.4, 1.08 * PI, 1.45 * PI); }, null, 'rgba(255,255,255,0.7)', 1.6);
    });
    star(54, 16, 2.8, '#fff6d0'); star(9, 50, 2, '#fff6d0');
  };

  // a ghost elk's antler: solid and pale at its burr, fading to blue light at its points, mist curling round it
  DRAW.a_tine = function () {
    use();
    glow(36, 22, 26, 'rgba(130,190,255,0.55)');
    const antler = function () {
      X.moveTo(16.5, 55.5);
      X.bezierCurveTo(14.5, 45, 17.5, 35, 23.5, 28.5); X.bezierCurveTo(20, 23, 17.5, 16, 18.5, 8);
      X.bezierCurveTo(23.5, 12.5, 27, 17.5, 29, 23); X.bezierCurveTo(33.5, 17.5, 38, 10.5, 42.5, 2.5);
      X.bezierCurveTo(42.5, 12.5, 39.5, 22, 34.5, 30.5); X.bezierCurveTo(41, 31.5, 48, 29.5, 56, 23.5);
      X.bezierCurveTo(52, 32.5, 43, 38, 32, 38.5); X.bezierCurveTo(28.5, 44.5, 27.5, 51, 28, 57.5);
      X.closePath();
    };
    path(antler, rad(22, 57, 58, [[0, '#f6eedc'], [0.34, '#ece8de'], [0.56, 'rgba(218,230,246,0.88)'], [0.78, 'rgba(180,214,255,0.58)'], [1, 'rgba(170,214,255,0.4)']]), null);
    clip(antler, function () {
      // the grain of the beam, the light gathering in the points
      [[18.5, 54, 17, 44, 21, 34, 26, 29], [22.5, 55, 21.5, 46, 24.5, 38, 29, 33], [26, 56, 25.5, 48, 27, 42, 30.5, 38]].forEach(function (g) { path(function () { X.moveTo(g[0], g[1]); X.bezierCurveTo(g[2], g[3], g[4], g[5], g[6], g[7]); }, null, 'rgba(120,104,80,0.45)', 1); });
      path(function () { X.moveTo(16.5, 55.5); X.bezierCurveTo(14.5, 45, 17.5, 35, 23.5, 28.5); X.bezierCurveTo(20, 23, 17.5, 16, 18.5, 8); }, null, 'rgba(255,255,255,0.7)', 2.6);
      glow(42.5, 5, 12, 'rgba(210,236,255,0.9)'); glow(18.5, 10, 10, 'rgba(210,236,255,0.85)'); glow(54, 25, 10, 'rgba(210,236,255,0.85)');
      path(function () { X.moveTo(28, 57.5); X.bezierCurveTo(27.5, 51, 28.5, 44.5, 32, 38.5); X.bezierCurveTo(43, 38, 52, 32.5, 56, 23.5); }, null, 'rgba(60,70,110,0.3)', 3);
    });
    path(antler, null, rad(22, 57, 58, [[0, INK], [0.45, '#1e2640'], [0.72, 'rgba(50,90,180,0.9)'], [1, 'rgba(90,150,240,0.8)']]), 2.3);
    // the burr at its root
    const burr = [[15.4, 56, 2.6], [19, 57.2, 2.9], [22.8, 58, 3], [26.6, 58.6, 2.9], [29.8, 58.4, 2.4]];
    burr.forEach(function (b) { circ(b[0], b[1], b[2] + 1.1, INK, null); });
    burr.forEach(function (b) { circ(b[0], b[1], b[2], rad(b[0], b[1], b[2] + 0.4, ['#fffaf0', '#dccfb0', '#9a8a68'], b[0] - 0.9, b[1] - 1), null); });
    // mist
    [[function () { X.moveTo(4, 50); X.bezierCurveTo(12, 44, 14, 52, 22, 47); X.bezierCurveTo(30, 42, 34, 50, 42, 46); }, 4.4, 0.34], [function () { X.moveTo(26, 53); X.bezierCurveTo(36, 48, 40, 56, 48, 51); X.bezierCurveTo(53, 48, 56, 51, 60, 49); }, 3.6, 0.4], [function () { X.moveTo(38, 43); X.bezierCurveTo(46, 39, 50, 45, 58, 40); }, 2.6, 0.32]].forEach(function (m) { path(m[0], null, 'rgba(226,240,255,' + m[2] + ')', m[1]); path(m[0], null, 'rgba(255,255,255,' + (m[2] + 0.15) + ')', m[1] * 0.3); });
    star(43, 2.8, 3.4, '#ffffff'); star(18.5, 8, 2.6, '#ffffff'); star(56, 23.5, 2.6, '#ffffff'); star(9, 30, 1.8, '#d8ecff');
  };

  // ---- which token calls which creature
  TOKENS.razorcrab = { k: 'a_pincer' };
  TOKENS.dartfrog = { k: 'a_dart' };
  TOKENS.dewsprite = { k: 'a_vial' };
  TOKENS.clayidol = { k: 'a_idol' };
  TOKENS.hearthcricket = { k: 'a_cage' };
  TOKENS.ashjackal = { k: 'a_knuckle' };
  TOKENS.mongoose = { k: 'a_bangle' };
  TOKENS.needlewasp = { k: 'a_comb' };
  TOKENS.cinderimp = { k: 'a_cinderhorn' };
  TOKENS.bogtoad = { k: 'a_toadstone' };
  TOKENS.prayerheron = { k: 'a_beads' };
  TOKENS.redlynx = { k: 'a_tuft' };
  TOKENS.glassscorpion = { k: 'a_glasssting' };
  TOKENS.frostowl = { k: 'a_frostfeather', v: 'owl', tilt: 1.0, bend: 2.5, wl: 11.5, wr: 10, tip: 0.5, nl: 0.56, a: '#ffffff', b: '#c4d8f0', bar: '#8ea6cc', shaft: '#f4faff' };
  TOKENS.coralseer = { k: 'a_coral' };
  TOKENS.basaltcrab = { k: 'a_basalt' };
  TOKENS.sunkoi = { k: 'a_koimedal' };
  TOKENS.ghostelk = { k: 'a_tine' };
})(typeof window !== 'undefined' ? window : globalThis);
