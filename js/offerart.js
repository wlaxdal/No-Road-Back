// NO ROAD BACK - the pictures on the offers made at a stop: the Holy Shrine's three kindnesses and the War Shrine's three
// prices, drawn in code on a 64 x 64 tile with the item art's own brushes (G.ItemArt.lib) and baked once per size. The
// card's medallion clips each to a disc in a brass ring, so every picture keeps to the middle of its tile.
(function (root) {
  'use strict';
  const G = root.G;
  const TAU = Math.PI * 2, INK = '#14121a';
  let X = null, path, poly, circ, oval, rr, line, glow, star, flame;     // the live context and the brushes, set while a picture is baked

  function brushes() {
    const L = G.ItemArt.lib;
    path = L.path; poly = L.poly; circ = L.circ; oval = L.oval; rr = L.rr; line = L.line; glow = L.glow; star = L.star; flame = L.flame;
    X = L.ctx();
  }

  // ---- helpers
  function rgba(h, a) { h = h.replace('#', ''); return 'rgba(' + parseInt(h.substr(0, 2), 16) + ',' + parseInt(h.substr(2, 2), 16) + ',' + parseInt(h.substr(4, 2), 16) + ',' + a + ')'; }
  function stops(g, cols) { cols.forEach(function (s, i) { if (Array.isArray(s)) g.addColorStop(s[0], s[1]); else g.addColorStop(i / (cols.length - 1), s); }); return g; }
  function lin(x0, y0, x1, y1, cols) { return stops(X.createLinearGradient(x0, y0, x1, y1), cols); }
  function rad(x, y, r, cols) { return stops(X.createRadialGradient(x, y, 0, x, y, r), cols); }
  function at(x, y, a, fn) { X.save(); X.translate(x, y); if (a) X.rotate(a); fn(); X.restore(); }
  // the medallion's dark ground, and the light of the offer behind its picture
  function ground(tint, k) {
    X.fillStyle = rad(32, 30, 46, [[0, '#3b2f27'], [0.6, '#1d1612'], [1, '#0e0b09']]); X.fillRect(0, 0, 64, 64);
    glow(32, 32, 31, rgba(tint, k || 0.42));
  }
  // a crown of light: n rays out from (x, y), brightest a little way out
  function rays(x, y, n, col, a, rot) {
    at(x, y, rot || 0, function () {
      X.beginPath();
      for (let i = 0; i < n; i++) { const t = i * TAU / n, w = i % 2 ? 0.06 : 0.1; X.moveTo(0, 0); X.lineTo(Math.cos(t - w) * 33, Math.sin(t - w) * 33); X.lineTo(Math.cos(t + w) * 33, Math.sin(t + w) * 33); X.closePath(); }
      X.fillStyle = rad(0, 0, 33, [[0, rgba(col, 0)], [0.3, rgba(col, a)], [1, rgba(col, 0)]]); X.fill();
    });
  }
  // a drop of blood, round end down, (x, y) its middle
  function drop(x, y, r, col) {
    path(function () { X.moveTo(x, y - r * 2.1); X.quadraticCurveTo(x + r * 1.25, y - r * 0.3, x + r, y + r * 0.35); X.arc(x, y + r * 0.35, r, 0, Math.PI); X.quadraticCurveTo(x - r * 1.25, y - r * 0.3, x, y - r * 2.1); }, col || '#d01e2c', INK, 1.1);
    circ(x - r * 0.35, y, r * 0.3, 'rgba(255,220,220,0.75)', null);
  }
  // a blade from its hilt (x0, y0) to its point (x1, y1), w half as wide; its grip runs back past the hilt
  function blade(x0, y0, x1, y1, w, a, b, guard, grip) {
    const L = Math.hypot(x1 - x0, y1 - y0);
    at(x0, y0, Math.atan2(y1 - y0, x1 - x0), function () {
      rr(-12, -1.9, 11, 3.8, 1.2, grip || '#5a3a20', INK, 1.4); circ(-13, 0, 2.5, guard || '#b08a3a', INK, 1.3);
      poly([0, -w, L - w * 2.4, -w, L, 0, L - w * 2.4, w, 0, w], lin(0, -w, 0, w, [a || '#eef2f7', b || '#8d97a6']), INK, 1.7);
      line([2, 0, L - w * 2.2, 0], 'rgba(30,24,20,0.4)', 1);
      rr(-2.6, -w - 3.8, 3.6, w * 2 + 7.6, 1, guard || '#b08a3a', INK, 1.5);
    });
  }
  // the heart of the interface's glyph (24 units across), k times as big, its middle at (x, y)
  const HEART = 'M12 20.6c-.3 0-.6-.1-.8-.3C8 17.8 3.2 14 3.2 9.3c0-2.7 2.1-4.8 4.7-4.8 1.7 0 3.2.9 4.1 2.3.9-1.4 2.4-2.3 4.1-2.3 2.6 0 4.7 2.1 4.7 4.8 0 4.7-4.8 8.5-8 11-.2.2-.5.3-.8.3z';

  const ART = {
    // ---- the Holy Shrine
    // Mend: a heart cut through and stitched whole again, the needle still trailing its thread
    holy_mend: function () {
      ground('#ffb4a0', 0.46);
      const k = 2.05, ox = 32 - 12 * k, oy = 34 - 12.6 * k, P = function (x, y) { return [ox + x * k, oy + y * k]; };
      if (typeof Path2D !== 'undefined') {
        X.save(); X.translate(ox, oy); X.scale(k, k);
        const h = new Path2D(HEART);
        X.fillStyle = lin(4, 4, 20, 20, ['#ff9a90', '#d83444', '#8a1426']); X.fill(h);
        X.lineJoin = 'round'; X.strokeStyle = INK; X.lineWidth = 2.2 / k; X.stroke(h);
        X.restore();
      }
      oval(23, 23, 4.6, 3, 'rgba(255,230,225,0.55)', null, null, -0.6);      // a gleam
      // the cut, closed: a seam down the middle, and five stitches across it
      const seam = [P(12, 6.9), P(11, 9.6), P(13, 12.3), P(11, 15), P(12.6, 17.8), P(12, 20)];
      line([].concat.apply([], seam), '#5a0a16', 2.2);
      for (let i = 0; i < 5; i++) {
        const a = seam[i], b = seam[i + 1], mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
        line([mx - 4.2, my - 1.6, mx + 4.2, my + 1.6], INK, 3); line([mx - 4.2, my - 1.6, mx + 4.2, my + 1.6], '#fff6e8', 1.6);
      }
      // the thread from the last stitch to the needle, and the needle
      const t0 = P(12.6, 17.8);
      path(function () { X.moveTo(t0[0] + 4, t0[1]); X.bezierCurveTo(50, 47, 57, 27, 53.4, 9.6); }, null, '#fff0dc', 1.3);
      at(50, 15, 0.55, function () {
        poly([-1.6, -9, 1.6, -9, 0.9, 9, 0, 11.5, -0.9, 9], lin(-2, 0, 2, 0, ['#ffffff', '#9aa6b4']), INK, 1.2);
        oval(0, -6.5, 0.7, 1.8, '#2a2a34', null);
      });
      star(16, 17, 2.4, '#fff4d8'); star(48, 48, 2, '#fff4d8');
    },
    // Cleanse: a silver chalice of holy water, light rising off it, and the last of a dark mark breaking up in the light
    holy_cleanse: function () {
      ground('#9fd4ff', 0.44);
      X.fillStyle = lin(0, 4, 0, 31, [[0, 'rgba(225,242,255,0)'], [1, 'rgba(225,242,255,0.6)']]);
      X.beginPath(); X.moveTo(20, 31); X.lineTo(25, 3); X.lineTo(39, 3); X.lineTo(44, 31); X.closePath(); X.fill();
      glow(32, 26, 15, 'rgba(235,248,255,0.7)');
      // the dark leaving: violet smoke above, thinning into sparks of light
      circ(23, 13, 3.6, 'rgba(96,40,150,0.55)', null); circ(27.5, 9.5, 2.6, 'rgba(96,40,150,0.4)', null);
      circ(41.5, 11, 3.1, 'rgba(96,40,150,0.5)', null); circ(37.5, 6.5, 2, 'rgba(96,40,150,0.32)', null);
      star(32, 15, 4.4, '#ffffff'); star(24.5, 21, 2.4, '#e6f4ff'); star(40.5, 20, 2.2, '#e6f4ff'); star(35, 7, 1.6, '#ffffff');
      // the chalice: bowl, knop, stem and foot
      path(function () { X.moveTo(16.5, 30); X.lineTo(47.5, 30); X.bezierCurveTo(47.5, 40.5, 41, 45.5, 32, 45.5); X.bezierCurveTo(23, 45.5, 16.5, 40.5, 16.5, 30); X.closePath(); },
        lin(16, 30, 48, 46, ['#f6f9fc', '#b4c0cc', '#6a7888']), INK, 2);
      line([21, 34, 23.5, 40], 'rgba(255,255,255,0.85)', 1.8);
      oval(32, 30, 15.5, 3.8, lin(17, 27, 47, 34, ['#e2f4ff', '#6ab8ec', '#3a88c8']), INK, 1.7);
      oval(28, 29.4, 5, 1.1, 'rgba(255,255,255,0.75)', null);
      rr(29.4, 45, 5.2, 8.5, 1, lin(29, 45, 35, 54, ['#e6ecf2', '#7a8898']), INK, 1.5);
      oval(32, 48.6, 4.8, 2.2, '#c6d0da', INK, 1.3);
      path(function () { X.moveTo(21.5, 58); X.quadraticCurveTo(22, 52.6, 32, 52.6); X.quadraticCurveTo(42, 52.6, 42.5, 58); X.closePath(); }, lin(22, 52, 42, 58, ['#eef2f6', '#8494a4']), INK, 1.7);
    },
    // Restore: the Sisters' own lamp, burning bright in a crown of light, their red cross on its belly
    holy_restore: function () {
      ground('#ffd88a', 0.5);
      rays(37, 25, 14, '#ffe6a6', 0.55, 0.12);
      glow(41, 22, 19, 'rgba(255,244,200,0.85)');
      // the ring handle, behind
      circ(15.5, 38.5, 5.2, null, INK, 4.6); circ(15.5, 38.5, 5.2, null, '#c8922e', 2.4);
      // the body and the spout
      path(function () {
        X.moveTo(17, 41); X.bezierCurveTo(17, 33.5, 25, 31, 32, 31.5); X.lineTo(41, 32.6);
        X.bezierCurveTo(45, 33, 49, 31.6, 51, 30.6); X.quadraticCurveTo(53.6, 30.2, 52.4, 33); X.bezierCurveTo(50, 36.5, 45, 39.5, 41, 42);
        X.bezierCurveTo(36, 47, 23, 48.5, 17, 41); X.closePath();
      }, lin(17, 30, 50, 48, ['#ffe9a8', '#e0a83a', '#8a5a14']), INK, 2);
      line([21, 36.5, 30, 34], 'rgba(255,250,225,0.8)', 1.6);
      oval(28, 33, 4.3, 1.5, '#4a2e0c', INK, 1.2);                        // where the oil goes in
      rr(24.6, 37.2, 2.8, 8, 0.6, '#d8343c', '#6a1018', 1); rr(22, 39.8, 8, 2.8, 0.6, '#d8343c', '#6a1018', 1);
      oval(30, 47.5, 8.5, 2.6, lin(22, 46, 38, 50, ['#f0c060', '#8a5a14']), INK, 1.6);      // its foot
      flame(51.6, 26.4, 0.78, '#ffc23a', '#fff6d0');
      star(14, 17, 2.2, '#fff4d0'); star(52, 50, 1.8, '#fff4d0');
    },

    // ---- the War Shrine
    // Offer blood: a knife held point down over the stone bowl, bleeding into what has been given already
    war_blood: function () {
      ground('#ff4a3a', 0.4);
      path(function () { X.moveTo(13.5, 41); X.lineTo(50.5, 41); X.bezierCurveTo(50.5, 51.5, 42, 57.5, 32, 57.5); X.bezierCurveTo(22, 57.5, 13.5, 51.5, 13.5, 41); X.closePath(); },
        lin(14, 40, 50, 58, ['#7c7684', '#45404c', '#221e26']), INK, 2);
      line([18, 46, 22, 52], 'rgba(255,255,255,0.18)', 1.6);
      oval(32, 41, 18.5, 4.6, lin(14, 37, 50, 45, ['#8e8896', '#55505c']), INK, 1.8);
      oval(32, 41.5, 15, 3.1, lin(17, 39, 47, 44, ['#e0303c', '#7a0a14']), null);
      oval(27, 40.8, 4, 0.8, 'rgba(255,170,170,0.6)', null);
      blade(44, 8, 31.5, 31, 2.7, '#f0f3f7', '#8d97a6', '#a08040', '#4a2a18');
      // its last few inches bloodied
      at(44, 8, Math.atan2(23, -12.5), function () { poly([17, -2.4, 21.4, -2.6, 26.2, 0, 21.4, 2.6, 15.5, 2.5], '#b8121e', null); });
      drop(31.3, 34.6, 1.5, '#cc1a28');
      circ(25, 42, 1.3, '#ff6a70', null); circ(39, 41.4, 1.1, '#ff6a70', null);
    },
    // Bear the marks: a branding iron, its sign glowing violet hot, the smoke still curling off it
    war_marks: function () {
      ground('#a868ff', 0.42);
      circ(20, 18, 4.5, 'rgba(70,30,110,0.5)', null); circ(15.5, 13, 3.2, 'rgba(70,30,110,0.38)', null); circ(25, 11, 2.4, 'rgba(70,30,110,0.3)', null);
      // the grip and the shaft, from the bottom left up to the brand
      line([15, 56, 33.5, 32.5], INK, 6); line([15, 56, 33.5, 32.5], '#7c8490', 3.4); line([16, 54, 31, 35], 'rgba(255,255,255,0.35)', 1);
      line([10.5, 61.5, 19.5, 50.5], INK, 9); line([10.5, 61.5, 19.5, 50.5], '#7a4a28', 6.2); line([12, 58, 17, 52], 'rgba(255,220,180,0.35)', 1.4);
      // the brand: an iron disc, and the mark's sign on it, glowing
      glow(40, 23, 20, 'rgba(196,110,255,0.7)');
      circ(40, 23, 12, lin(28, 11, 52, 35, ['#4a3e56', '#18121e']), INK, 2.2);
      X.save(); X.shadowColor = '#d49cff'; X.shadowBlur = 7; X.lineCap = 'round';
      X.strokeStyle = '#f2dcff'; X.lineWidth = 2.4;
      const s = 5.2, y = 23, x = 40;
      X.beginPath(); X.arc(x, y, s, 0, TAU);
      X.moveTo(x, y - s * 1.75); X.lineTo(x, y + s * 1.75);
      X.moveTo(x - s * 0.95, y - s * 0.5); X.lineTo(x + s * 0.95, y - s * 0.5);
      X.moveTo(x - s * 0.62, y + s * 0.62); X.lineTo(x + s * 0.62, y + s * 0.62);
      X.stroke(); X.restore();
      star(53, 12, 1.8, '#f0d8ff'); star(52, 36, 1.5, '#e0c0ff');
    },
    // Offer a life: a skull before two old swords crossed, in a red light
    war_life: function () {
      ground('#ff5a48', 0.38);
      glow(32, 31, 24, 'rgba(255,70,50,0.45)');
      blade(17, 51, 54, 9, 2.6, '#dfe4ea', '#6c7480', '#9a7a3a', '#4a2c18');
      blade(47, 51, 10, 9, 2.6, '#dfe4ea', '#6c7480', '#9a7a3a', '#4a2c18');
      circ(46, 17.5, 1.1, 'rgba(150,80,30,0.85)', null); circ(16.5, 16, 1.2, 'rgba(150,80,30,0.85)', null); circ(50.5, 13, 0.8, 'rgba(150,80,30,0.85)', null);      // rust
      at(32, 31, 0, function () {
        X.scale(1.1, 1.1);
        path(function () { X.moveTo(-10, 0); X.quadraticCurveTo(-10, -12, 0, -12); X.quadraticCurveTo(10, -12, 10, 0); X.quadraticCurveTo(10, 6, 7, 8); X.lineTo(7, 13); X.lineTo(-7, 13); X.lineTo(-7, 8); X.quadraticCurveTo(-10, 6, -10, 0); },
          lin(-10, -12, 10, 13, ['#fbf4e2', '#d8ccb0', '#a8987a']), INK, 1.6);
        oval(-4.4, 0.6, 3, 3.4, '#17141c', null); oval(4.4, 0.6, 3, 3.4, '#17141c', null); poly([0, 4, 1.6, 7.6, -1.6, 7.6], '#17141c', null);
        circ(-4.4, 0.8, 0.9, 'rgba(255,80,60,0.9)', null); circ(4.4, 0.8, 0.9, 'rgba(255,80,60,0.9)', null);      // a red light in its eyes
        for (let i = -4; i <= 4; i += 2.7) line([i, 9.6, i, 13], INK, 0.8);
        line([-6.5, -7, -3, -9.6], 'rgba(255,255,255,0.7)', 1.2);
      });
    },
  };

  // ---- the chest set down before a lord's road: a summoner's coffer of dark oak bound in blackened iron and silver, a rune
  // lock glowing violet; thrown open, the calling tokens rise out of it on their own light (summons only, no gold: user, 2026-12-20)
  // (Its light is the colour of the rarity it holds: near white for Common, green, blue, violet, gold, red. User, 2026-12-22.
  // AC: the accent the chest is being painted in: m its colour, l lighter, p pale, d the dark of its lining)
  const mixH = function (a, b, k) { const p = function (h, i) { return parseInt(h.substr(1 + i * 2, 2), 16); }; let s = '#'; for (let i = 0; i < 3; i++) s += ('0' + Math.round(p(a, i) + (p(b, i) - p(a, i)) * k).toString(16)).slice(-2); return s; };
  const accent = function (t) { const m = t === 1 ? '#e6e9ef' : (G.TIERS[t] || G.TIERS[4]).color; return { m: m, l: mixH(m, '#ffffff', 0.4), p: mixH(m, '#ffffff', 0.8), d: [mixH(m, '#000000', 0.62), mixH(m, '#000000', 0.74), mixH(m, '#000000', 0.86)] }; };
  let AC = null;
  function chestBody() {
    oval(32, 56.5, 25, 3.6, 'rgba(0,0,0,0.4)', null);
    rr(11, 52, 6, 5, 1, '#1e1410', INK, 1.4); rr(47, 52, 6, 5, 1, '#1e1410', INK, 1.4);
    rr(9, 32, 46, 22, 2, lin(9, 32, 55, 54, ['#5e4232', '#3e2a1e', '#261810']), INK, 2);
    line([10.5, 39.4, 53.5, 39.4], 'rgba(10,6,4,0.6)', 0.9); line([10.5, 46.6, 53.5, 46.6], 'rgba(10,6,4,0.6)', 0.9); line([10.5, 40.3, 53.5, 40.3], rgba(AC.l, 0.1), 0.6); line([10.5, 47.5, 53.5, 47.5], rgba(AC.l, 0.1), 0.6);
    for (const x of [15, 44]) { rr(x, 32, 5, 22, 0.6, lin(x, 32, x + 5, 32, ['#5a5e6a', '#2a2c34']), INK, 1.4); for (const y of [36, 43, 50]) { circ(x + 2.5, y, 1, '#b8bcc8', INK, 0.5); circ(x + 2.2, y - 0.3, 0.35, '#ffffff', null); } }
    for (const sd of [1, -1]) { const x = 32 - sd * 23; poly([x, 54, x, 47, x + sd * 2.4, 47, x + sd * 7, 51.6, x + sd * 7, 54], lin(x, 47, x, 54, ['#e4e8f0', '#8a90a0']), INK, 1.2); }      // silver corners
    // a carved summoning circle on the front, faintly lit
    X.save(); X.strokeStyle = rgba(AC.l, 0.8); X.lineWidth = 1; X.beginPath(); X.arc(32, 45.5, 6.4, 0, TAU); X.stroke();
    X.beginPath(); for (let i = 0; i < 3; i++) { const t = i * TAU / 3 - Math.PI / 2; X.lineTo(32 + Math.cos(t) * 6.4, 45.5 + Math.sin(t) * 6.4); } X.closePath(); X.stroke(); X.beginPath(); X.arc(32, 45.5, 2, 0, TAU); X.stroke(); X.restore();      // a ring, a triangle in it, a small ring at its heart
  }
  function chestLock(y) {      // a silver hasp with a rune where the keyhole would be
    rr(27, y, 10, 11, 1.6, lin(27, y, 37, y + 11, ['#f0f2f8', '#a8aebc', '#5e6472']), INK, 1.5);
    glow(32, y + 5.5, 9, rgba(AC.m, 0.85));
    X.save(); X.strokeStyle = AC.l; X.lineWidth = 1.2; X.lineCap = 'round'; X.beginPath(); X.moveTo(32, y + 2.2); X.lineTo(32, y + 8.8); X.moveTo(29.8, y + 4); X.lineTo(32, y + 5.6); X.lineTo(34.2, y + 4); X.moveTo(30.2, y + 8); X.lineTo(33.8, y + 8); X.stroke(); X.restore();
    line([28.6, y + 1.6, 32, y + 1.2], 'rgba(255,255,255,0.7)', 0.8);
  }
  function chestShut() {
    glow(32, 32, 30, rgba(AC.m, 0.4));
    chestBody();
    const lid = function () { X.moveTo(8, 33.5); X.lineTo(8, 25); X.quadraticCurveTo(8, 12.5, 32, 12.5); X.quadraticCurveTo(56, 12.5, 56, 25); X.lineTo(56, 33.5); X.closePath(); };
    path(lid, lin(8, 12, 56, 34, ['#6a4a36', '#46301f', '#2c1c12']), INK, 2);
    X.save(); X.beginPath(); lid(); X.clip();
    for (const y of [19, 26]) { line([8, y, 56, y], 'rgba(10,6,4,0.55)', 0.9); line([8, y + 0.9, 56, y + 0.9], rgba(AC.l, 0.12), 0.6); }
    for (const x of [15, 44]) { rr(x, 10, 5, 26, 0.6, lin(x, 10, x + 5, 10, ['#62666f', '#2a2c34']), INK, 1.4); for (const y of [16.5, 23.5]) { circ(x + 2.5, y, 1, '#b8bcc8', INK, 0.5); circ(x + 2.2, y - 0.3, 0.35, '#ffffff', null); } }
    path(function () { X.moveTo(11, 23); X.quadraticCurveTo(13, 15.6, 26, 14.6); }, null, rgba(AC.p, 0.26), 1.3);
    X.restore();
    rr(7, 29.6, 50, 4.6, 1.2, lin(7, 29.6, 7, 34.2, ['#e8ecf4', '#9aa0ae', '#5a6070']), INK, 1.5); line([9, 30.8, 55, 30.8], 'rgba(255,255,255,0.55)', 0.7);
    // light leaking from under the lid
    X.fillStyle = lin(0, 33.6, 0, 37, [rgba(AC.l, 0.95), rgba(AC.l, 0)]); X.fillRect(10, 34.2, 44, 2.8);
    chestLock(28);
    star(14, 11, 1.8, AC.p); star(51, 13, 1.5, AC.p);
  }
  // a calling token rising out of the chest: a silver-rimmed disc, a sigil lit in its own colour, a trail of light under it
  function token(x, y, r, col, sig) {
    glow(x, y, r * 2.4, rgba(col, 0.55));
    X.fillStyle = lin(0, y + r, 0, 34, [rgba(col, 0.45), rgba(col, 0)]); X.beginPath(); X.moveTo(x - r * 0.7, y + r * 0.5); X.lineTo(x + r * 0.7, y + r * 0.5); X.lineTo(x + r * 1.4, 34); X.lineTo(x - r * 1.4, 34); X.closePath(); X.fill();
    circ(x, y, r, lin(x - r, y - r, x + r, y + r, ['#f4f6fb', '#a8aebc', '#5e6472']), INK, 1.2);
    circ(x, y, r * 0.74, rad(x, y, r * 0.74, [[0, '#ffffff'], [0.35, col], [1, AC.d[2]]]), null);
    X.save(); X.strokeStyle = '#ffffff'; X.lineWidth = Math.max(0.8, r * 0.16); X.lineCap = 'round'; X.lineJoin = 'round'; X.beginPath();
    if (sig === 0) { X.moveTo(x, y - r * 0.45); X.lineTo(x + r * 0.4, y + r * 0.3); X.lineTo(x - r * 0.4, y + r * 0.3); X.closePath(); }      // a triangle
    else if (sig === 1) { X.arc(x, y, r * 0.38, 0, TAU); X.moveTo(x, y - r * 0.5); X.lineTo(x, y + r * 0.5); }      // a ring through a line
    else { X.moveTo(x - r * 0.4, y - r * 0.2); X.lineTo(x, y + r * 0.4); X.lineTo(x + r * 0.4, y - r * 0.2); X.moveTo(x, y - r * 0.45); X.lineTo(x, y + r * 0.1); }      // a fork
    X.stroke(); X.restore();
    oval(x - r * 0.3, y - r * 0.5, r * 0.35, r * 0.16, 'rgba(255,255,255,0.75)', null);
  }
  function chestOpen() {
    glow(32, 22, 30, rgba(AC.m, 0.5));
    // the lid thrown back: its lining seen from the front
    const lid = function () { X.moveTo(10, 33); X.lineTo(6.5, 13); X.quadraticCurveTo(32, 1.5, 57.5, 13); X.lineTo(54, 33); X.closePath(); };
    path(lid, lin(8, 4, 56, 33, AC.d), INK, 2);
    X.save(); X.beginPath(); lid(); X.clip();
    X.strokeStyle = '#4a4e5a'; X.lineWidth = 3.4; X.beginPath(); lid(); X.stroke(); X.strokeStyle = '#c8ccd8'; X.lineWidth = 1.5; X.beginPath(); lid(); X.stroke();
    for (const x of [17.5, 46.5]) line([x, 34, x + (x < 32 ? -2.6 : 2.6), 8], 'rgba(8,4,16,0.5)', 1);
    // a summoning circle stitched in the lining
    X.save(); X.strokeStyle = rgba(AC.l, 0.45); X.lineWidth = 0.9; X.beginPath(); X.arc(32, 18, 9, 0, TAU); X.stroke(); X.beginPath(); X.arc(32, 18, 6, 0, TAU); X.stroke(); X.restore();
    X.fillStyle = lin(0, 12, 0, 34, [rgba(AC.l, 0), rgba(AC.l, 0.5)]); X.fillRect(6, 12, 52, 22);
    X.restore();
    glow(32, 30, 18, rgba(AC.p, 0.8));
    // the three tokens it holds, rising
    token(18.5, 22, 5.2, AC.l, 1); token(45.5, 22, 5.2, AC.l, 2); token(32, 16, 6.2, AC.m, 0);      // three of the one rarity
    chestBody();
    rr(7, 30.6, 50, 3.6, 1.2, lin(7, 30.6, 7, 34.2, ['#e8ecf4', '#9aa0ae', '#5a6070']), INK, 1.5); line([9, 31.6, 55, 31.6], 'rgba(255,255,255,0.55)', 0.7);
    rr(28.6, 33, 6.8, 5.4, 1.2, lin(28, 33, 35, 39, ['#f0f2f8', '#8a90a0']), INK, 1.3);
    star(11, 12, 2.6, AC.p); star(53, 9, 2.4, AC.p); star(40, 5, 1.7, '#ffffff'); star(24, 6, 1.6, '#ffffff'); star(56.4, 24, 1.5, AC.p); star(8, 25, 1.4, AC.p);
  }
  // chest_shut_1 ... chest_open_6: the chest in each rarity's light (chest_shut / chest_open: Epic's violet, as it was)
  for (let t = 1; t <= 6; t++) { ART['chest_shut_' + t] = function () { AC = accent(t); chestShut(); }; ART['chest_open_' + t] = function () { AC = accent(t); chestOpen(); }; }
  ART.chest_shut = ART.chest_shut_4; ART.chest_open = ART.chest_open_4;

  function icon(id, px) {
    if (!ART[id] || !G.ItemArt || !G.ItemArt.bake) return '';
    return G.ItemArt.bake('offer:' + id, px, function () { brushes(); try { ART[id](); } finally { X = null; } });
  }
  G.OfferArt = {
    has: function (id) { return !!ART[id]; },
    icon: icon,
    img: function (id, px, cls) { const s = icon(id, px); return s ? '<img class="' + (cls || 'iic') + '" alt="" style="width:' + px + 'px;height:' + px + 'px" src="' + s + '">' : ''; },
  };
})(typeof window !== 'undefined' ? window : globalThis);
