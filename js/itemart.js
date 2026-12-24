// NO ROAD BACK - pictures of the items in the satchel and of the relics, drawn in code on a 64 x 64 tile
(function (root) {
  'use strict';
  const G = root.G || (root.G = {});
  const TAU = Math.PI * 2, INK = '#14121a';
  let c = null;

  // ---- light: a picture is painted alone on its own sheet, lit as one thing from the upper left (a lit edge toward the light,
  // a dark one away from it), and set down over its own shadow. Painted once per size and kept, as before.
  const SCR = [];
  function scratch(i, px) { let cv = SCR[i]; if (!cv) cv = SCR[i] = document.createElement('canvas'); if (cv.width !== px || cv.height !== px) { cv.width = px; cv.height = px; } else cv.getContext('2d').clearRect(0, 0, px, px); return cv; }
  function lit(px, fn) {
    const off = scratch(0, px), keep = c, k = px / 64;
    c = off.getContext('2d'); c.save(); c.scale(k, k); c.lineJoin = 'round'; c.lineCap = 'round';
    try { fn(); } finally { c.restore(); c = keep; }
    const g = off.getContext('2d');
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-atop';
    const lg = g.createLinearGradient(8 * k, 2 * k, 56 * k, 62 * k); lg.addColorStop(0, 'rgba(255,244,214,0.17)'); lg.addColorStop(0.42, 'rgba(255,244,214,0)'); lg.addColorStop(0.62, 'rgba(10,8,26,0)'); lg.addColorStop(1, 'rgba(10,8,26,0.26)');
    g.fillStyle = lg; g.fillRect(0, 0, px, px);
    for (const e of [[1.1, 1.3, '#fff0cc', 0.6, 'overlay'], [-1.4, -1.2, '#2a2440', 0.46, 'multiply']]) {
      const r = scratch(1, px), q = r.getContext('2d'); q.globalCompositeOperation = 'source-over'; q.drawImage(off, 0, 0); q.globalCompositeOperation = 'destination-out'; q.drawImage(off, e[0] * k, e[1] * k);
      q.globalCompositeOperation = 'source-in'; q.fillStyle = e[2]; q.fillRect(0, 0, px, px);
      g.globalCompositeOperation = e[4]; g.globalAlpha = e[3]; g.drawImage(r, 0, 0);
    }
    g.restore();
    return off;
  }
  function shadowOf(off, px) { const s = scratch(2, px), g = s.getContext('2d'); g.globalCompositeOperation = 'source-over'; g.drawImage(off, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = '#05030a'; g.fillRect(0, 0, px, px); return s; }
  // the lit picture and its shadow, set down on the tile being painted (c, in tile units)
  function setDown(px, fn) {
    const off = lit(px, fn), shd = shadowOf(off, px);
    c.globalAlpha = 0.4; c.drawImage(shd, 1.6, 2.1, 64, 64); c.globalAlpha = 1; c.drawImage(off, 0, 0, 64, 64);
  }
  // what a tile's picture stands before: dark, with a light of its colour behind it on the sun's side, and deeper toward the corners
  function backdrop(a, b, col) {
    c.fillStyle = grad(0, 0, 0, 64, a, b); c.fillRect(0, 0, 64, 64);
    c.globalAlpha = 0.34; glow(24, 22, 44, col); c.globalAlpha = 1;
    c.strokeStyle = 'rgba(255,240,210,0.035)'; c.lineWidth = 1; c.beginPath(); for (let i = -64; i < 64; i += 5) { c.moveTo(i, 64); c.lineTo(i + 64, 0); } c.stroke();
    const vg = c.createRadialGradient(30, 28, 20, 32, 32, 50); vg.addColorStop(0, 'rgba(6,4,10,0)'); vg.addColorStop(1, 'rgba(6,4,10,0.62)'); c.fillStyle = vg; c.fillRect(0, 0, 64, 64);
  }
  const tileClip = function () { c.beginPath(); c.moveTo(12, 1); c.arcTo(63, 1, 63, 63, 11); c.arcTo(63, 63, 1, 63, 11); c.arcTo(1, 63, 1, 1, 11); c.arcTo(1, 1, 63, 1, 11); c.closePath(); };
  const sizeOf = function (ctx, size) { const m = ctx.getTransform ? ctx.getTransform() : null, sc = m && typeof m.a === 'number' ? Math.hypot(m.a, m.b) : 1; return Math.max(48, Math.min(512, Math.ceil(size * sc))); };

  // ---- small drawing helpers (all in tile units, 0..64)
  // Every shape that is filled and outlined is a thing with a body: a flat colour is given a form (lighter toward the sun at the
  // upper left, darker away from it, whichever way the shape has been turned), and a line of light just inside its near edge
  // and of shade inside its far one. Small shapes and unoutlined touches (glints, sockets, marks) are left as they are drawn.
  function tone(col, k) { const h = col.slice(1), t = k > 0 ? 255 : 0, a = Math.abs(k), q = function (i) { const v = parseInt(h.substr(i, 2), 16); return Math.round(v + (t - v) * a); }; return 'rgb(' + q(0) + ',' + q(2) + ',' + q(4) + ')'; }
  function bbox(fn) {
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    const add = function (x, y) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; };
    const rec = { beginPath: function () {}, closePath: function () {}, moveTo: add, lineTo: add, quadraticCurveTo: function (a, b, x, y) { add(a, b); add(x, y); }, bezierCurveTo: function (a, b, e, g, x, y) { add(a, b); add(e, g); add(x, y); },
      arcTo: function (a, b, x, y) { add(a, b); add(x, y); }, arc: function (x, y, r) { add(x - r, y - r); add(x + r, y + r); }, ellipse: function (x, y, rx, ry) { const m = Math.max(rx, ry); add(x - m, y - m); add(x + m, y + m); }, rect: function (x, y, w, h) { add(x, y); add(x + w, y + h); } };
    const real = c; c = rec;
    try { fn(); } catch (e) { c = real; return null; }
    c = real;
    return x0 > x1 ? null : [x0, y0, x1, y1];
  }
  // which way the light falls, in the shape's own units (a shape drawn turned still takes it from the upper left of the tile)
  function sunIn() {
    const m = c.getTransform ? c.getTransform() : null; if (!m) return null;
    const det = m.a * m.d - m.b * m.c; if (!det) return null;
    const k = Math.hypot(m.a, m.b), dx = 0.62 * k, dy = 0.78 * k;
    return [(m.d * dx - m.c * dy) / det, (-m.b * dx + m.a * dy) / det];
  }
  function path(fn, fill, stroke, w) {
    let bb = null, sun = null;
    if (fill && stroke !== null && typeof document !== 'undefined') { bb = bbox(fn); if (bb && Math.min(bb[2] - bb[0], bb[3] - bb[1]) >= 5.5) sun = sunIn(); }
    c.beginPath(); fn();
    if (fill) {
      if (sun && typeof fill === 'string' && fill.length === 7 && fill.charCodeAt(0) === 35) {
        const cx = (bb[0] + bb[2]) / 2, cy = (bb[1] + bb[3]) / 2, h = Math.hypot(bb[2] - bb[0], bb[3] - bb[1]) * 0.5, l = Math.hypot(sun[0], sun[1]) || 1, ux = sun[0] / l * h, uy = sun[1] / l * h;
        const g = c.createLinearGradient(cx - ux, cy - uy, cx + ux, cy + uy); g.addColorStop(0, tone(fill, 0.26)); g.addColorStop(0.45, fill); g.addColorStop(1, tone(fill, -0.3));
        c.fillStyle = g;
      } else c.fillStyle = fill;
      c.fill();
    }
    if (sun) {
      c.save(); c.clip(); c.lineWidth = 1.5;
      c.translate(sun[0], sun[1]); c.strokeStyle = 'rgba(255,250,235,0.3)'; c.beginPath(); fn(); c.stroke();
      c.translate(-2 * sun[0], -2 * sun[1]); c.strokeStyle = 'rgba(12,8,24,0.3)'; c.beginPath(); fn(); c.stroke();
      c.restore(); c.beginPath(); fn();
    }
    if (stroke !== null) { const lw = w || 2; c.strokeStyle = stroke || INK; c.lineWidth = (stroke === undefined || stroke === INK) && lw >= 1.8 ? lw * 0.86 : lw; c.stroke(); }
  }
  function poly(pts, fill, stroke, w, open) { path(function () { c.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]); if (!open) c.closePath(); }, fill, stroke, w); }
  function circ(x, y, r, fill, stroke, w) { path(function () { c.arc(x, y, r, 0, TAU); }, fill, stroke, w); }
  function oval(x, y, rx, ry, fill, stroke, w, rot) { path(function () { c.ellipse(x, y, rx, ry, rot || 0, 0, TAU); }, fill, stroke, w); }
  function rr(x, y, w, h, r, fill, stroke, lw) { path(function () { c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }, fill, stroke, lw); }
  function line(pts, col, w) { poly(pts, null, col, w, true); }
  function grad(x0, y0, x1, y1, a, b) { const g = c.createLinearGradient(x0, y0, x1, y1); g.addColorStop(0, a); g.addColorStop(1, b); return g; }
  function glow(x, y, r, col) { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); }
  function star(x, y, r, col) { poly([x, y - r, x + r * 0.28, y - r * 0.28, x + r, y, x + r * 0.28, y + r * 0.28, x, y + r, x - r * 0.28, y + r * 0.28, x - r, y, x - r * 0.28, y - r * 0.28], col, null); }
  // one of the interface's glyphs (G.ICONS: a path on a 24-unit square), s across and centred on (x, y), edged in a line w wide
  function glyph(name, x, y, s, fill, w, edge) {
    const m = G.ICONS && /d="([^"]+)"/.exec(G.ICONS[name] || '');
    if (!m || typeof Path2D === 'undefined') return;
    const p = new Path2D(m[1]), k = s / 24;
    c.save(); c.translate(x - s / 2, y - s / 2); c.scale(k, k);
    if (w) { c.lineJoin = 'round'; c.strokeStyle = edge || INK; c.lineWidth = w / k; c.stroke(p); }
    c.fillStyle = fill; c.fill(p);
    c.restore();
  }
  // a badge from a road sign, set into the picture itself: a disc of its colour, lit from the top left, and its glyph in white
  function badge(x, y, r, a, b, name) {
    const g = c.createRadialGradient(x - r * 0.25, y - r * 0.4, 0, x, y, r);
    g.addColorStop(0, a); g.addColorStop(1, b);
    circ(x, y, r, g, INK, 1.5);
    glyph(name, x, y, r * 1.55, '#fffaf0', 0.9, 'rgba(20,18,26,0.6)');
  }
  function flame(x, y, s, a, b, sy) {            // sy: its size up and down, if not s (a taller flame)
    const t = sy || s;
    path(function () { c.moveTo(x, y - 13 * t); c.bezierCurveTo(x + 8 * s, y - 5 * t, x + 8 * s, y + 4 * t, x, y + 6 * t); c.bezierCurveTo(x - 9 * s, y + 4 * t, x - 6 * s, y - 3 * t, x - 3 * s, y - 6 * t); c.bezierCurveTo(x - 2 * s, y - 3 * t, x, y - 4 * t, x, y - 13 * t); }, a, INK, 1.6);
    path(function () { c.moveTo(x + 0.5 * s, y - 5 * t); c.bezierCurveTo(x + 4 * s, y, x + 3 * s, y + 4 * t, x, y + 4.5 * t); c.bezierCurveTo(x - 4 * s, y + 3 * t, x - 2 * s, y - 1 * t, x + 0.5 * s, y - 5 * t); }, b, null);
    if (s >= 0.5) path(function () { c.moveTo(x + 0.3 * s, y - 1.2 * t); c.bezierCurveTo(x + 2 * s, y + 1.4 * t, x + 1.5 * s, y + 3.4 * t, x, y + 3.6 * t); c.bezierCurveTo(x - 2 * s, y + 3 * t, x - 1 * s, y + 0.6 * t, x + 0.3 * s, y - 1.2 * t); }, 'rgba(255,255,255,0.8)', null);      // its white heart
    c.save(); c.globalCompositeOperation = 'destination-over'; c.globalAlpha *= 0.5; glow(x, y - 2 * t, 13 * Math.max(s, t), a); c.restore();      // and the light it throws
  }
  function cork(x, y, w, h) { rr(x - w / 2, y, w, h, 1.5, '#c0905a', INK, 1.8); line([x - w / 2 + 1.5, y + h * 0.5, x + w / 2 - 1.5, y + h * 0.5], '#8a6238', 1); for (let i = 0; i < 3; i++) circ(x - w * 0.25 + i * w * 0.25, y + h * (i % 2 ? 0.74 : 0.28), 0.4, 'rgba(80,50,24,0.6)', null); }
  // a glass bottle: neck at (x, top), round belly of radius r centred at (x, cy); liquid fills to `lv` (0..1 of the belly)
  function bottle(x, top, cy, r, nw, liquid, lv, glass) {
    const shape = function () {
      const a = Math.asin(Math.min(1, nw / r));
      c.moveTo(x - nw, top); c.lineTo(x - nw, cy - Math.cos(a) * r);
      c.arc(x, cy, r, -Math.PI / 2 - a, -Math.PI / 2 + a, true);
      c.lineTo(x + nw, top); c.closePath();
    };
    path(shape, glass || 'rgba(190,220,235,0.28)', null);
    c.save(); c.beginPath(); shape(); c.clip();
    const ly = cy + r - 2 * r * lv;
    c.fillStyle = liquid; c.fillRect(x - r - 2, ly, r * 2 + 4, r * 2 + 4);
    c.fillStyle = grad(0, ly, 0, cy + r, 'rgba(255,255,255,0.16)', 'rgba(0,0,20,0.3)'); c.fillRect(x - r - 2, ly, r * 2 + 4, r * 2 + 4);
    for (const q of [[-0.2, 0.45, 0.1], [0.3, 0.2, 0.07], [0.05, 0.7, 0.06]]) circ(x + q[0] * r, cy + q[1] * r, Math.max(0.4, q[2] * r), 'rgba(255,255,255,0.4)', null);      // a bubble or two
    c.fillStyle = 'rgba(255,255,255,0.28)'; c.fillRect(x - r - 2, ly, r * 2 + 4, 1.6);
    c.fillStyle = 'rgba(0,0,0,0.2)'; c.beginPath(); c.arc(x + r * 0.5, cy + r * 0.35, r, 0, TAU); c.rect(x - r - 4, cy - r - 4, r * 2 + 8, r * 2 + 8); c.fill('evenodd');
    c.restore();
    path(shape, null, INK, 2.2);
    path(function () { c.arc(x, cy, r * 0.72, Math.PI * 0.92, Math.PI * 1.36); }, null, 'rgba(255,255,255,0.8)', Math.max(1.2, r * 0.16));
    circ(x - r * 0.36, cy - r * 0.56, Math.max(0.6, r * 0.1), 'rgba(255,255,255,0.9)', null);
    path(function () { c.arc(x, cy, r * 0.78, Math.PI * 0.12, Math.PI * 0.4); }, null, 'rgba(255,255,255,0.3)', Math.max(0.8, r * 0.09));
    line([x - nw * 0.45, top + 2.4, x - nw * 0.45, cy - r * 0.9], 'rgba(255,255,255,0.55)', 0.8);
    rr(x - nw - 1.5, top - 1, nw * 2 + 3, 3.4, 1.2, '#cfe2ea', INK, 1.6);
  }
  function fuse(x, y, x2, y2, lit) {
    path(function () { c.moveTo(x, y); c.quadraticCurveTo(x + (x2 - x) * 0.2, y2 - 4, x2, y2); }, null, '#3a2c20', 3.4);
    path(function () { c.moveTo(x, y); c.quadraticCurveTo(x + (x2 - x) * 0.2, y2 - 4, x2, y2); }, null, '#b89868', 1.6);
    if (lit) { glow(x2, y2, 9, 'rgba(255,190,80,0.8)'); star(x2, y2, 5, '#fff2b0'); star(x2, y2, 2.6, '#ffffff'); }
  }
  function paper(pts, shade) { poly(pts, grad(8, 8, 56, 56, '#f6ead0', shade || '#cdb788'), INK, 2); }
  // a curved horn: the mouth runs from A to B, the body sweeps round to the tip T; m mirrors it left to right
  function horn(m, col, dark, band, cord) {
    const X = function (x) { return m ? 64 - x : x; };
    path(function () { c.moveTo(X(54), 22); c.quadraticCurveTo(X(48), 54, X(9), 50); c.quadraticCurveTo(X(28), 34, X(39), 9); c.closePath(); }, grad(X(50), 12, X(12), 52, col, dark), INK, 2.2);
    path(function () { c.moveTo(X(36), 20); c.quadraticCurveTo(X(30), 34, X(17), 44); }, null, 'rgba(255,255,255,0.35)', 1.8);
    line([X(28.9), 27.6, X(43.9), 41.8], INK, 6.4); line([X(28.9), 27.6, X(43.9), 41.8], band, 3.4);
    line([X(19.7), 39.6, X(29.4), 49.2], INK, 5.6); line([X(19.7), 39.6, X(29.4), 49.2], band, 2.8);
    circ(X(9.5), 50, 2.8, band, INK, 1.6);
    oval(X(46.5), 15.5, 10.4, 5, band, INK, 2, m ? -0.71 : 0.71);
    oval(X(46.5), 15.5, 7.2, 2.9, '#1c130d', null, 0, m ? -0.71 : 0.71);
    path(function () { c.moveTo(X(40), 37); c.quadraticCurveTo(X(40), 60, X(23), 46.5); }, null, cord, 2);
  }

  // ---- the pictures
  const ART = {
    draught: function () {                            // a healing scroll: parchment on two rods, a red heart written on it
      glow(32, 33, 26, 'rgba(120,240,140,0.35)');
      paper([15, 14, 49, 14, 49, 50, 15, 50]);
      rr(11, 9, 42, 7, 3.5, '#c9ad74', INK, 2); rr(11, 48, 42, 7, 3.5, '#c9ad74', INK, 2);
      circ(11.5, 12.5, 2.6, '#8a5a2a', INK, 1.4); circ(52.5, 12.5, 2.6, '#8a5a2a', INK, 1.4); circ(11.5, 51.5, 2.6, '#8a5a2a', INK, 1.4); circ(52.5, 51.5, 2.6, '#8a5a2a', INK, 1.4);
      path(function () { c.moveTo(32, 43); c.bezierCurveTo(16, 32, 21, 19, 32, 27); c.bezierCurveTo(43, 19, 48, 32, 32, 43); }, grad(20, 20, 44, 44, '#ff7a7a', '#b3202e'), '#7a1420', 1.6);
      line([32, 29.5, 32, 37.5], '#ffe9e9', 1.8); line([28, 33.5, 36, 33.5], '#ffe9e9', 1.8);
    },
    sip: function () {
      bottle(32, 12, 38, 16, 5, grad(0, 26, 0, 54, '#ff6a6a', '#b3202e'), 0.66);
      cork(32, 6, 9, 7);
      path(function () { c.moveTo(32, 46); c.bezierCurveTo(22, 39, 25, 32, 32, 37); c.bezierCurveTo(39, 32, 42, 39, 32, 46); }, '#ffd9d9', '#7a1420', 1.4);
      circ(24, 33, 1.3, 'rgba(255,255,255,0.6)', null); circ(39, 30, 0.9, 'rgba(255,255,255,0.6)', null);
    },
    warhorn: function () {
      line([50, 5, 53, 1.5], '#ffd27a', 2.4); line([56, 10, 61, 6], '#ffd27a', 2.4); line([59, 17, 63.5, 16], '#ffd27a', 2.4);
      horn(false, '#f6ecd0', '#a8895c', '#e0a83a', '#c8323c');
    },
    ironbark: function () {                         // a mending scroll: parchment on two rods, a green cross ringed by a turning arrow
      glow(32, 33, 26, 'rgba(120,240,140,0.4)');
      paper([15, 14, 49, 14, 49, 50, 15, 50]);
      rr(11, 9, 42, 7, 3.5, '#c9ad74', INK, 2); rr(11, 48, 42, 7, 3.5, '#c9ad74', INK, 2);
      circ(11.5, 12.5, 2.6, '#8a5a2a', INK, 1.4); circ(52.5, 12.5, 2.6, '#8a5a2a', INK, 1.4); circ(11.5, 51.5, 2.6, '#8a5a2a', INK, 1.4); circ(52.5, 51.5, 2.6, '#8a5a2a', INK, 1.4);
      const R = 12.5, a1 = Math.PI * 0.62, a2 = Math.PI * 2.3, ex = 32 + R * Math.cos(a2), ey = 32 + R * Math.sin(a2), tx = -Math.sin(a2), ty = Math.cos(a2), nx = Math.cos(a2), ny = Math.sin(a2);
      path(function () { c.arc(32, 32, R, a1, a2 - 0.1); }, null, INK, 4.4); path(function () { c.arc(32, 32, R, a1, a2 - 0.1); }, null, '#4cc466', 2.2);
      poly([ex + tx * 4.6, ey + ty * 4.6, ex + nx * 3.6, ey + ny * 3.6, ex - nx * 3.6, ey - ny * 3.6], '#4cc466', INK, 1.4);
      circ(32, 32, 8.5, grad(23.5, 23.5, 40.5, 40.5, '#8cf09a', '#2f9a4a'), '#1f6a2e', 1.6);
      rr(29.7, 26.2, 4.6, 11.6, 1, '#ffffff', '#1f6a2e', 1); rr(26.2, 29.7, 11.6, 4.6, 1, '#ffffff', '#1f6a2e', 1); rr(30.2, 30.2, 3.6, 3.6, 0, '#ffffff', null);
    },
    tonic: function () {
      glow(32, 38, 22, 'rgba(120,240,140,0.5)');
      path(function () { c.moveTo(27, 12); c.lineTo(27, 24); c.quadraticCurveTo(12, 30, 12, 44); c.quadraticCurveTo(12, 58, 32, 58); c.quadraticCurveTo(52, 58, 52, 44); c.quadraticCurveTo(52, 30, 37, 24); c.lineTo(37, 12); c.closePath(); }, 'rgba(200,235,225,0.35)', INK, 2.2);
      path(function () { c.moveTo(14.5, 38); c.quadraticCurveTo(32, 33, 49.5, 38); c.quadraticCurveTo(51, 56, 32, 56); c.quadraticCurveTo(13, 56, 14.5, 38); }, grad(14, 34, 50, 56, '#8cf09a', '#2f9a4a'), null);
      rr(25, 9, 14, 4.4, 1.5, '#c9d2dc', INK, 1.6); cork(32, 3, 9, 6.4);
      rr(29.4, 38, 5.2, 15, 1, '#ffffff', '#1f6a2e', 1.2); rr(24.5, 42.9, 15, 5.2, 1, '#ffffff', '#1f6a2e', 1.2); rr(30, 43.5, 4, 4, 0, '#ffffff', null);
      line([18, 36, 17, 46], 'rgba(255,255,255,0.7)', 1.8);
      circ(44, 30, 1.6, '#d8ffe0', null); circ(22, 28, 1.2, '#d8ffe0', null);
    },
    quickoil: function () {
      line([8, 24, 19, 24], '#fff0a0', 2.2); line([5, 34, 17, 34], '#fff0a0', 2.2); line([9, 44, 20, 44], '#fff0a0', 2.2);
      c.save(); c.translate(36, 33); c.rotate(0.3);
      path(function () { c.moveTo(-6, -17); c.lineTo(-6, -8); c.lineTo(-10, 14); c.quadraticCurveTo(-10, 20, -4, 20); c.lineTo(4, 20); c.quadraticCurveTo(10, 20, 10, 14); c.lineTo(6, -8); c.lineTo(6, -17); c.closePath(); }, 'rgba(200,225,235,0.3)', INK, 2.2);
      path(function () { c.moveTo(-7.2, -2); c.lineTo(-9, 13.5); c.quadraticCurveTo(-9, 19, -4, 19); c.lineTo(4, 19); c.quadraticCurveTo(9, 19, 9, 13.5); c.lineTo(7.2, -2); c.closePath(); }, grad(0, -2, 0, 20, '#ffe45a', '#e09a1c'), null);
      poly([1.5, 0, -4, 9, 0, 9, -2, 16, 5, 6, 1, 6, 3.5, 0], '#fffbe0', '#8a5a10', 1.2);
      line([-6.5, 2, -7.6, 12], 'rgba(255,255,255,0.7)', 1.6);
      rr(-7.5, -19, 15, 3.6, 1.2, '#cfe2ea', INK, 1.6);
      cork(0, -25, 9, 7);
      c.restore();
    },
    aegis: function () {
      glow(32, 33, 26, 'rgba(110,180,255,0.35)');
      paper([15, 14, 49, 14, 49, 50, 15, 50]);
      rr(11, 9, 42, 7, 3.5, '#c9ad74', INK, 2); rr(11, 48, 42, 7, 3.5, '#c9ad74', INK, 2);
      circ(11.5, 12.5, 2.6, '#8a5a2a', INK, 1.4); circ(52.5, 12.5, 2.6, '#8a5a2a', INK, 1.4); circ(11.5, 51.5, 2.6, '#8a5a2a', INK, 1.4); circ(52.5, 51.5, 2.6, '#8a5a2a', INK, 1.4);
      path(function () { c.moveTo(32, 20); c.lineTo(42, 23); c.quadraticCurveTo(42, 38, 32, 44); c.quadraticCurveTo(22, 38, 22, 23); c.closePath(); }, grad(22, 20, 42, 44, '#8cc8ff', '#2f6fc8'), '#173a70', 2);
      line([32, 23.5, 32, 40], '#e8f5ff', 1.8); line([25.5, 29, 38.5, 29], '#e8f5ff', 1.8);
    },
    berserk: function () {
      rr(15, 24, 27, 32, 4, grad(15, 0, 42, 0, '#a8703c', '#5e3a1c'), INK, 2.2);
      path(function () { c.moveTo(42, 30); c.quadraticCurveTo(55, 30, 55, 40); c.quadraticCurveTo(55, 50, 42, 50); }, null, INK, 6.5);
      path(function () { c.moveTo(42, 30); c.quadraticCurveTo(55, 30, 55, 40); c.quadraticCurveTo(55, 50, 42, 50); }, null, '#8a5a2c', 3);
      line([24, 26, 24, 54], '#4a2c14', 1.4); line([33, 26, 33, 54], '#4a2c14', 1.4);
      rr(14, 29, 29, 4.4, 1, '#8f98a4', INK, 1.6); rr(14, 47, 29, 4.4, 1, '#8f98a4', INK, 1.6);
      path(function () { c.moveTo(13, 25); c.quadraticCurveTo(9, 18, 16, 16); c.quadraticCurveTo(17, 9, 25, 12); c.quadraticCurveTo(30, 6, 36, 12); c.quadraticCurveTo(44, 11, 43, 19); c.quadraticCurveTo(47, 23, 43, 26); c.lineTo(40, 26); c.quadraticCurveTo(40, 34, 36.5, 34); c.quadraticCurveTo(34, 34, 34, 26); c.closePath(); }, '#ff8f7a', INK, 2);
      circ(22, 18, 2, 'rgba(255,255,255,0.6)', null); circ(32, 15, 1.4, 'rgba(255,255,255,0.6)', null);
      poly([22, 38, 26, 36, 30, 38, 34, 36, 36, 38, 34, 43, 22.5, 43], '#b3202e', null);        // an angry mouth branded on the wood
    },
    banner: function () {
      line([17, 8, 17, 58], INK, 5.4); line([17, 8, 17, 58], '#a87a48', 2.6);
      circ(17, 7, 3.6, '#f2c84a', INK, 1.8);
      path(function () { c.moveTo(18.5, 12); c.quadraticCurveTo(32, 8, 40, 13); c.quadraticCurveTo(48, 17, 56, 13); c.lineTo(56, 37); c.quadraticCurveTo(48, 41, 40, 37); c.quadraticCurveTo(32, 33, 18.5, 37); c.closePath(); }, grad(18, 12, 56, 38, '#e0463c', '#a01f28'), INK, 2.2);
      poly([28, 31, 37, 18, 46, 31, 41.5, 32.5, 37, 25.5, 32.5, 31.5], '#ffd75a', '#7a4a10', 1.3);
      path(function () { c.moveTo(18.5, 37); c.quadraticCurveTo(32, 33, 40, 37); c.quadraticCurveTo(48, 41, 56, 37); }, null, '#ffd75a', 1.8);
      line([12, 58, 23, 58], INK, 3.4);
    },
    salts: function () {
      path(function () { c.moveTo(22, 19); c.quadraticCurveTo(13, 9, 21, 5); }, null, '#d9f0ff', 2); path(function () { c.moveTo(32, 16); c.quadraticCurveTo(26, 8, 33, 3); }, null, '#d9f0ff', 2); path(function () { c.moveTo(42, 19); c.quadraticCurveTo(50, 11, 44, 6); }, null, '#d9f0ff', 2);
      rr(17, 30, 30, 27, 6, 'rgba(190,220,235,0.3)', INK, 2.2);
      rr(24, 22, 16, 9, 2, '#cfe2ea', INK, 2);
      path(function () { c.moveTo(18.5, 44); c.lineTo(45.5, 44); c.lineTo(45.5, 51); c.quadraticCurveTo(45.5, 55.5, 41, 55.5); c.lineTo(23, 55.5); c.quadraticCurveTo(18.5, 55.5, 18.5, 51); c.closePath(); }, '#eef6fb', null);
      poly([21, 44, 25, 37, 29, 44], '#ffffff', '#8fb0c4', 1.2); poly([28, 44, 33.5, 34, 38, 44], '#f4fbff', '#8fb0c4', 1.2); poly([37, 44, 41, 38, 44.5, 44], '#ffffff', '#8fb0c4', 1.2);
      line([21, 34, 21, 50], 'rgba(255,255,255,0.7)', 1.8);
    },
    hounds: function () {
      horn(true, '#8a6844', '#3e2a1a', '#c9ced6', '#4fa85a');
      // a paw print
      oval(48, 24, 5.6, 4.8, '#f1e6c8', INK, 1.5);
      circ(40.5, 18.5, 2.4, '#f1e6c8', INK, 1.3); circ(45.5, 14, 2.5, '#f1e6c8', INK, 1.3); circ(51.5, 14, 2.5, '#f1e6c8', INK, 1.3); circ(56, 18.5, 2.4, '#f1e6c8', INK, 1.3);
    },
    thunder: function () {
      glow(32, 33, 28, 'rgba(255,225,90,0.4)');
      poly([18, 12, 44, 9, 52, 22, 50, 50, 38, 57, 17, 54, 11, 36], grad(12, 10, 52, 56, '#8d93a0', '#4a4e5a'), INK, 2.4);
      line([18, 12, 22, 20], '#a9afbb', 1.4); line([50, 50, 44, 47], '#353944', 1.4); line([17, 54, 21, 48], '#353944', 1.4);
      poly([36, 14, 22, 34, 30, 34, 26, 52, 43, 29, 34, 29, 40, 14], '#fff2a0', '#b07a10', 1.8);
      poly([35.5, 18, 26, 32, 32.5, 32, 30, 43, 39, 31, 31.5, 31, 37.5, 18], '#ffffff', null);
      star(50, 13, 3.4, '#fff2a0'); star(11, 22, 2.6, '#fff2a0'); star(48, 58, 2.2, '#fff2a0');
    },
    holywater: function () {
      glow(32, 30, 28, 'rgba(255,240,170,0.5)');
      path(function () { c.ellipse(32, 9, 11, 3.4, 0, 0, TAU); }, null, '#ffe680', 2.2);
      path(function () { c.moveTo(27, 16); c.lineTo(27, 24); c.quadraticCurveTo(15, 30, 17, 46); c.quadraticCurveTo(19, 58, 32, 58); c.quadraticCurveTo(45, 58, 47, 46); c.quadraticCurveTo(49, 30, 37, 24); c.lineTo(37, 16); c.closePath(); }, 'rgba(200,230,245,0.32)', INK, 2.2);
      path(function () { c.moveTo(18.2, 38); c.lineTo(45.8, 38); c.quadraticCurveTo(46.5, 56.5, 32, 56.5); c.quadraticCurveTo(17.5, 56.5, 18.2, 38); }, grad(0, 38, 0, 57, '#bfeaff', '#5aa8e0'), null);
      rr(29.6, 31, 4.8, 21, 1, '#ffe680', '#8a6410', 1.4); rr(24, 36.5, 16, 4.8, 1, '#ffe680', '#8a6410', 1.4);
      line([21, 34, 20, 46], 'rgba(255,255,255,0.75)', 1.8);
      rr(25, 13, 14, 4, 1.2, '#f2d66a', INK, 1.6);
      star(50, 20, 3, '#fff6c0'); star(12, 26, 2.4, '#fff6c0');
    },
    bandage: function () {
      path(function () { c.moveTo(36, 40); c.lineTo(58, 44); c.lineTo(57, 55); c.lineTo(30, 50); }, '#efe6d2', INK, 2);
      line([40, 44, 54, 46.5], '#cfc2a6', 1.2); line([39, 48, 55, 51], '#cfc2a6', 1.2);
      path(function () { c.moveTo(18, 16); c.lineTo(34, 12); c.arc(34, 31, 19, -Math.PI / 2, Math.PI / 2); c.lineTo(18, 54); c.closePath(); }, grad(18, 12, 52, 50, '#fbf5e6', '#d6cab0'), INK, 2.2);
      oval(18, 35, 8.6, 19, '#efe6d2', INK, 2.2);
      oval(18, 35, 5.4, 13, null, '#c4b698', 1.3); oval(18, 35, 2.4, 6.5, '#b3a688', '#8f8368', 1.2);
      rr(34.5, 23, 5, 16, 1, '#d8343c', '#7a1420', 1.2); rr(29, 28.5, 16, 5, 1, '#d8343c', '#7a1420', 1.2);
    },
    contract: function () {
      paper([14, 8, 46, 8, 50, 12, 50, 54, 14, 54]);
      poly([46, 8, 46, 12, 50, 12], '#bfa878', INK, 1.5);
      line([19, 16, 40, 16], '#6a5a3c', 1.8); line([19, 22, 44, 22], '#8a7a58', 1.4); line([19, 27, 42, 27], '#8a7a58', 1.4); line([19, 32, 44, 32], '#8a7a58', 1.4); line([19, 37, 35, 37], '#8a7a58', 1.4);
      path(function () { c.moveTo(19, 46); c.quadraticCurveTo(23, 40, 26, 46); c.quadraticCurveTo(29, 51, 32, 44); c.lineTo(36, 46); }, null, '#2a2440', 1.6);
      // a sword laid across as the mark of the trade
      poly([36, 58, 56, 22, 59, 21, 59.5, 24, 40, 60], grad(36, 60, 59, 21, '#dfe6ee', '#8d97a6'), INK, 1.8);
      poly([32, 54, 43, 60.5, 42, 62.5, 31, 56], '#d9b04a', INK, 1.5);
      // the seal
      circ(42, 45, 6.6, grad(36, 39, 48, 51, '#e0463c', '#8a1a26'), INK, 1.8);
      star(42, 45, 3.6, '#ffb0a0');
    },
    bounty: function () {
      paper([12, 12, 52, 9, 54, 54, 44, 57, 34, 54, 24, 58, 13, 54], '#c8ae78');
      circ(32, 12.5, 2.6, '#8f98a4', INK, 1.5);
      rr(21, 17.5, 22, 4.6, 1, '#7a1a22', null);
      // the wanted face: a horned helm
      path(function () { c.moveTo(22, 44); c.quadraticCurveTo(20, 26, 32, 26); c.quadraticCurveTo(44, 26, 42, 44); c.closePath(); }, '#3a3344', INK, 1.8);
      path(function () { c.moveTo(22.5, 32); c.quadraticCurveTo(14, 30, 15, 22); c.quadraticCurveTo(19, 27, 24.5, 28.5); }, '#efe6d2', INK, 1.5);
      path(function () { c.moveTo(41.5, 32); c.quadraticCurveTo(50, 30, 49, 22); c.quadraticCurveTo(45, 27, 39.5, 28.5); }, '#efe6d2', INK, 1.5);
      poly([25.5, 35, 30.5, 36.5, 30, 39, 25.5, 38], '#ff5a4a', null); poly([38.5, 35, 33.5, 36.5, 34, 39, 38.5, 38], '#ff5a4a', null);
      line([32, 37, 32, 44], '#14121a', 1.4);
      // the price
      circ(44, 48, 6.4, grad(38, 42, 50, 54, '#ffe08a', '#c98a14'), INK, 1.8); circ(44, 48, 3.6, null, '#8a5a10', 1.2);
      circ(36.5, 50.5, 4.6, grad(32, 46, 41, 55, '#ffe08a', '#c98a14'), INK, 1.6);
    },
  };

  // ------------------------------------------------------------------ relics
  function both2(fn) { fn(1); fn(-1); }
  function flag(a, b, torn) {
    line([17, 8, 17, 58], INK, 5.4); line([17, 8, 17, 58], '#a87a48', 2.6); circ(17, 7, 3.4, '#f2c84a', INK, 1.8);
    path(function () {
      c.moveTo(18.5, 12); c.quadraticCurveTo(32, 8, 40, 13); c.quadraticCurveTo(48, 17, 56, 13);
      if (torn) { c.lineTo(51, 19); c.lineTo(56, 23); c.lineTo(49, 28); c.lineTo(55, 32); c.lineTo(50, 39); } else c.lineTo(56, 37);
      c.quadraticCurveTo(48, 41, 40, 37); c.quadraticCurveTo(32, 33, 18.5, 37); c.closePath();
    }, grad(18, 12, 56, 38, a, b), INK, 2.2);
  }
  function cup(liquid, a, b) {
    path(function () { c.moveTo(18, 17); c.lineTo(46, 17); c.quadraticCurveTo(46, 37, 32, 39); c.quadraticCurveTo(18, 37, 18, 17); }, grad(18, 0, 46, 0, a, b), INK, 2.2);
    oval(32, 17, 14, 4.2, liquid, INK, 2);
    rr(29.8, 38.5, 4.4, 12, 1, b, INK, 1.8); oval(32, 53.5, 11, 3.8, grad(21, 0, 43, 0, a, b), INK, 2);
    path(function () { c.moveTo(22, 23); c.quadraticCurveTo(23, 31, 27, 34); }, null, 'rgba(255,255,255,0.6)', 1.6);
    path(function () { c.ellipse(32, 17, 11.4, 2.6, 0, Math.PI * 1.08, Math.PI * 1.5); }, null, 'rgba(255,255,255,0.55)', 0.9);
    line([24, 53, 31, 52.2], 'rgba(255,255,255,0.5)', 0.8); oval(32, 41.4, 3.6, 1.5, b, INK, 1.2);
  }
  function lighten(col) { const h = col.replace('#', ''), f = function (i) { return Math.min(255, parseInt(h.substr(i, 2), 16) + 46); }; return 'rgb(' + f(0) + ',' + f(2) + ',' + f(4) + ')'; }
  function book(col, trim) {
    rr(14, 9, 38, 48, 3, grad(14, 9, 52, 57, lighten(col), col), INK, 2.2);
    rr(14, 9, 7, 48, 2, 'rgba(0,0,0,0.28)', null);
    line([49.5, 12, 49.5, 54], '#eadcb4', 2);
    poly([44, 9.5, 51.5, 9.5, 51.5, 17], trim, INK, 1.2); poly([44, 56.5, 51.5, 56.5, 51.5, 49], trim, INK, 1.2);
    for (const y of [17, 25, 41, 49]) { line([14.6, y, 20.6, y], 'rgba(0,0,0,0.4)', 1.4); line([14.6, y - 1, 20.6, y - 1], 'rgba(255,255,255,0.2)', 0.6); }      // the bands on its spine
    line([22.4, 11.6, 22.4, 54.4], 'rgba(255,255,255,0.22)', 0.8); line([48.2, 12, 48.2, 54], 'rgba(120,100,60,0.6)', 0.5); line([50.6, 12, 50.6, 54], 'rgba(120,100,60,0.6)', 0.5);
  }
  function sword(x0, y0, x1, y1, w, a, b, hilt) {
    const L = Math.hypot(x1 - x0, y1 - y0);
    c.save(); c.translate(x0, y0); c.rotate(Math.atan2(y1 - y0, x1 - x0));
    poly([0, -w, L - w * 2.2, -w, L, 0, L - w * 2.2, w, 0, w], grad(0, -w, 0, w, a || '#eef2f7', b || '#8d97a6'), INK, 1.8);
    line([2, 0, L - w * 2, 0], 'rgba(40,50,64,0.45)', 1); line([2, -w * 0.55, L - w * 2.6, -w * 0.55], 'rgba(255,255,255,0.7)', 0.6);
    rr(-2.4, -w - 3.6, 3.4, w * 2 + 7.2, 1, hilt || '#d9b04a', INK, 1.5);
    rr(-11, -1.7, 9, 3.4, 1, '#6a4222', INK, 1.4); for (const gx of [-9, -7, -5]) line([gx, -1.5, gx + 0.8, 1.5], 'rgba(20,10,4,0.55)', 0.6);
    circ(-12, 0, 2.3, hilt || '#d9b04a', INK, 1.3); circ(-12.5, -0.6, 0.6, 'rgba(255,255,255,0.8)', null);
    c.restore();
  }
  function coin(x, y, r) { circ(x, y, r, grad(x - r, y - r, x + r, y + r, '#fff0a8', '#b87a10'), INK, 1.6); circ(x, y, r * 0.62, null, '#8a5a10', Math.max(0.6, r * 0.2)); path(function () { c.arc(x, y, r * 0.62, Math.PI * 0.2, Math.PI * 0.75); }, null, 'rgba(255,246,190,0.7)', Math.max(0.5, r * 0.13)); circ(x - r * 0.34, y - r * 0.38, Math.max(0.4, r * 0.14), 'rgba(255,255,255,0.9)', null); }
  function skull(x, y, s, col) {
    c.save(); c.translate(x, y); c.scale(s, s);
    path(function () { c.moveTo(-10, 0); c.quadraticCurveTo(-10, -12, 0, -12); c.quadraticCurveTo(10, -12, 10, 0); c.quadraticCurveTo(10, 6, 7, 8); c.lineTo(7, 13); c.lineTo(-7, 13); c.lineTo(-7, 8); c.quadraticCurveTo(-10, 6, -10, 0); }, col || '#f1ead6', INK, 1.8 / s);
    oval(-6.6, 5, 2.4, 3, 'rgba(90,70,40,0.3)', null); oval(6.6, 5, 2.4, 3, 'rgba(90,70,40,0.36)', null);      // the hollows of its cheeks
    oval(-4.4, 0.6, 3, 3.4, '#17141c', null); oval(4.4, 0.6, 3, 3.4, '#17141c', null); poly([0, 4, 1.6, 7.6, -1.6, 7.6], '#17141c', null);
    path(function () { c.arc(-4.4, 0.6, 3.5, Math.PI * 1.1, Math.PI * 1.9); }, null, 'rgba(90,70,40,0.5)', 0.7); path(function () { c.arc(4.4, 0.6, 3.5, Math.PI * 1.1, Math.PI * 1.9); }, null, 'rgba(90,70,40,0.5)', 0.7);
    line([3.4, -11, 4.6, -8.2, 3.6, -6.4], 'rgba(60,44,24,0.6)', 0.5); oval(-4.6, -7.6, 3, 1.5, 'rgba(255,255,255,0.6)', null, 0, -0.5);
    for (let i = -4; i <= 4; i += 2.7) line([i, 9.6, i, 13], INK, 0.9 / s);
    c.restore();
  }
  function arrow(x0, y0, x1, y1, fl) {
    const L = Math.hypot(x1 - x0, y1 - y0);
    c.save(); c.translate(x0, y0); c.rotate(Math.atan2(y1 - y0, x1 - x0));
    line([0, 0, L - 5, 0], INK, 3.6); line([0, 0, L - 5, 0], '#b89a64', 1.8);
    poly([L, 0, L - 8, -3.6, L - 6, 0, L - 8, 3.6], grad(L - 8, 0, L, 0, '#8d97a6', '#eef2f7'), INK, 1.4);
    poly([0, 0, -3, -4, 6, -4, 9, 0, 6, 4, -3, 4], fl || '#e0463c', INK, 1.2); for (const fx of [0.5, 3, 5.5]) { line([fx, 0, fx - 2.4, -3.6], 'rgba(0,0,0,0.35)', 0.5); line([fx, 0, fx - 2.4, 3.6], 'rgba(0,0,0,0.35)', 0.5); }
    line([1, -0.6, L - 7, -0.6], 'rgba(255,240,200,0.5)', 0.5);
    c.restore();
  }
  function crown(x, y, s, a, b) {
    c.save(); c.translate(x, y); c.scale(s, s);
    poly([-12, 8, -12, -6, -6, 1, 0, -9, 6, 1, 12, -6, 12, 8], grad(-12, -9, 12, 8, a || '#ffe680', b || '#c98a14'), INK, 1.8 / s);
    rr(-12.6, 5.4, 25.2, 4.2, 1, b || '#c98a14', INK, 1.4 / s);
    circ(0, 2, 1.9, '#e0463c', INK, 0.9 / s); circ(-7, 4, 1.2, '#5aa8e8', null); circ(7, 4, 1.2, '#5aa8e8', null);
    circ(-0.6, 1.4, 0.6, 'rgba(255,255,255,0.85)', null); circ(-7.4, 3.6, 0.4, 'rgba(255,255,255,0.85)', null); circ(6.6, 3.6, 0.4, 'rgba(255,255,255,0.85)', null);
    for (const t of [[-12, -6], [0, -9], [12, -6]]) { circ(t[0], t[1], 1.5, '#fff2a8', INK, 0.8 / s); circ(t[0] - 0.4, t[1] - 0.4, 0.45, '#ffffff', null); }      // a pearl on each point
    line([-11.4, 6.2, 11.4, 6.2], 'rgba(255,250,200,0.7)', 0.6);
    c.restore();
  }
  let pdone = false;            // drawing a pact that has been fulfilled
  function pact(emblem) {       // every pact: an oath sealed in violet wax, with the mark of what was sworn (green, once it has paid)
    glow(32, 32, 30, pdone ? 'rgba(104,226,120,0.6)' : 'rgba(182,114,234,0.5)');
    paper([12, 9, 52, 9, 52, 55, 12, 55], '#bfa87a');
    line([17, 15, 47, 15], '#6a5a3c', 1.4); line([17, 49, 40, 49], '#6a5a3c', 1.4);
    circ(32, 32, 14, pdone ? grad(18, 18, 46, 46, '#a8f5a4', '#1d7a3a') : grad(18, 18, 46, 46, '#c890f4', '#5a2a8a'), INK, 2);
    circ(32, 32, 10.5, null, 'rgba(255,255,255,0.35)', 1.2);
    path(function () { c.arc(32, 32, 12.4, Math.PI * 1.08, Math.PI * 1.46); }, null, 'rgba(255,255,255,0.6)', 1.1);      // the wax takes the light
    for (const d of [[20.6, 43.6, 2.2], [44.6, 41.6, 1.8], [30, 46.6, 1.5]]) circ(d[0], d[1], d[2], pdone ? '#3aa858' : '#8a4ec0', INK, 1.1);      // where it ran before it set
    emblem();
  }
  const RART = {
    war_drum: function () {
      line([10, 6, 30, 22], INK, 4.6); line([10, 6, 30, 22], '#b08a5a', 2.4); circ(9.5, 5.5, 3.2, '#f1e6c8', INK, 1.5);
      line([54, 6, 36, 22], INK, 4.6); line([54, 6, 36, 22], '#b08a5a', 2.4); circ(54.5, 5.5, 3.2, '#f1e6c8', INK, 1.5);
      path(function () { c.moveTo(11, 26); c.lineTo(11, 48); c.quadraticCurveTo(32, 60, 53, 48); c.lineTo(53, 26); }, grad(11, 0, 53, 0, '#d2463c', '#8a1a22'), INK, 2.2);
      line([11, 30, 18, 49, 25, 31.5, 32, 52, 39, 31.5, 46, 49, 53, 30], '#f1e6c8', 1.5);
      path(function () { c.moveTo(11, 46); c.quadraticCurveTo(32, 58, 53, 46); }, null, '#d9b04a', 3);
      oval(32, 26, 21, 7.4, grad(11, 20, 53, 33, '#f6ecd0', '#cdb98a'), INK, 2.2); oval(32, 26, 17, 5.2, null, 'rgba(120,90,50,0.35)', 1.2);
    },
    whetstone_rack: function () {
      sword(18, 46, 18, 6, 2.6); sword(32, 46, 32, 3, 3); sword(46, 46, 46, 6, 2.6);
      rr(8, 40, 48, 7, 2, grad(8, 40, 56, 47, '#a8763c', '#6a4222'), INK, 2); rr(8, 52, 48, 6, 2, grad(8, 52, 56, 58, '#8a5e30', '#5a381c'), INK, 2);
      rr(10, 45, 5, 9, 1, '#6a4222', INK, 1.6); rr(49, 45, 5, 9, 1, '#6a4222', INK, 1.6);
      rr(23, 53.5, 18, 3.4, 1, '#9aa3ae', INK, 1.2);
    },
    fletchers_kit: function () {
      arrow(16, 56, 22, 6, '#e0463c'); arrow(32, 58, 32, 4, '#f2c84a'); arrow(48, 56, 42, 6, '#5aa8e8');
      rr(15, 34, 34, 14, 3, grad(15, 34, 49, 48, '#a8683a', '#6a3c1e'), INK, 2); line([17, 38, 47, 38], '#e8d8a0', 1); line([17, 44, 47, 44], '#e8d8a0', 1);
      circ(32, 41, 2.6, '#d9b04a', INK, 1.2);
    },
    tower_shields: function () {
      rr(8, 46, 30, 12, 3, grad(8, 46, 38, 58, '#8a5e30', '#4e3018'), INK, 2); line([11, 50, 35, 50], '#3a2414', 1.2); line([14, 46.5, 22, 49], '#b3202e', 2);
      line([24, 56, 46, 8], INK, 6); line([24, 56, 46, 8], '#7a4a28', 3.4);
      path(function () { c.moveTo(42, 10); c.quadraticCurveTo(62, 10, 61, 34); c.quadraticCurveTo(52, 26, 38, 25); c.closePath(); }, grad(40, 10, 62, 34, '#eef2f7', '#7b8592'), INK, 2.2);
      path(function () { c.moveTo(60.5, 31); c.quadraticCurveTo(52, 23.5, 39, 22.5); }, null, '#ffffff', 1.4);
      path(function () { c.moveTo(54, 36); c.quadraticCurveTo(57, 41, 54, 43); c.quadraticCurveTo(51, 41, 54, 36); }, '#b3202e', INK, 1);
    },
    field_surgeon: function () {
      path(function () { c.moveTo(10, 8); c.quadraticCurveTo(32, 34, 54, 8); }, null, INK, 4); path(function () { c.moveTo(10, 8); c.quadraticCurveTo(32, 34, 54, 8); }, null, '#8a5a2c', 2);
      circ(19, 18.5, 2.8, '#5aa8e8', INK, 1.3); circ(45, 18.5, 2.8, '#5aa8e8', INK, 1.3); circ(25.5, 22.4, 2.2, '#e0463c', INK, 1.2); circ(38.5, 22.4, 2.2, '#e0463c', INK, 1.2);
      path(function () { c.moveTo(24, 26); c.quadraticCurveTo(32, 21, 40, 26); c.quadraticCurveTo(42, 44, 33, 59); c.quadraticCurveTo(26, 46, 24, 26); }, grad(24, 24, 42, 58, '#fbf6e6', '#c9b98a'), INK, 2.2);
      rr(23.5, 23.5, 17, 5.5, 2, '#d9b04a', INK, 1.6);
      line([29, 32, 31, 46], 'rgba(120,100,60,0.5)', 1.2); line([28, 31, 28.6, 37], '#ffffff', 1.4);
    },
    royal_charter: function () {
      paper([14, 12, 50, 12, 50, 48, 14, 48]);
      rr(10, 7, 44, 7, 3.5, '#c9ad74', INK, 2); rr(10, 46, 44, 7, 3.5, '#c9ad74', INK, 2);
      crown(32, 22, 0.62);
      line([20, 32, 44, 32], '#8a7a58', 1.4); line([20, 37, 44, 37], '#8a7a58', 1.4); line([20, 42, 36, 42], '#8a7a58', 1.4);
      poly([40, 50, 37, 62, 42, 59, 47, 62, 46, 50], '#2f6fc8', INK, 1.4); circ(43, 50, 6, grad(37, 44, 49, 56, '#ffe680', '#c98a14'), INK, 1.8); star(43, 50, 3.2, '#fff6c0');
    },
    muster_roll: function () {
      paper([15, 8, 47, 8, 47, 50, 15, 50], '#cdb688');
      path(function () { c.moveTo(15, 50); c.quadraticCurveTo(15, 58, 23, 58); c.lineTo(49, 58); c.quadraticCurveTo(54, 58, 54, 53); c.quadraticCurveTo(54, 50, 47, 50); }, '#e2d1a4', INK, 2);
      for (let i = 0; i < 6; i++) { const y = 14 + i * 6; line([19, y, 22, y + 2.4, 26, y - 2], '#3f8a4a', 1.6); line([29, y, 43 - (i % 3) * 3, y], '#7a6a4a', 1.4); }
      line([50, 30, 60, 6], INK, 3); line([50, 30, 60, 6], '#f1ead6', 1.4); poly([49, 33, 50, 28, 53, 30], '#2a2440', INK, 0.9);
    },

    tax_ledger: function () {          // Blood Tithe: an offering bowl brimming with blood, the knife laid across it
      glow(32, 38, 27, 'rgba(220,40,50,0.35)');
      path(function () { c.moveTo(24, 50); c.lineTo(40, 50); c.lineTo(44, 58); c.lineTo(20, 58); c.closePath(); }, grad(20, 50, 44, 58, '#d29a42', '#6a4214'), INK, 2);
      path(function () { c.moveTo(6, 31); c.quadraticCurveTo(8, 53, 32, 53); c.quadraticCurveTo(56, 53, 58, 31); c.closePath(); }, grad(6, 31, 58, 53, '#e6b050', '#74460f'), INK, 2.2);
      for (let i = 0; i < 5; i++) { const x = 15 + i * 8.5; poly([x, 39.5, x + 2.6, 43, x, 46.5, x - 2.6, 43], '#f6d070', INK, 0.9); }
      oval(32, 31, 26, 6.5, grad(6, 25, 58, 37, '#d42030', '#5a0610'), INK, 2);
      path(function () { c.ellipse(27, 30, 15, 2.6, 0, Math.PI * 1.08, Math.PI * 1.72); }, null, 'rgba(255,180,180,0.6)', 1.3);
      c.save(); c.translate(31, 22); c.rotate(-0.32);
      path(function () { c.moveTo(-3, -2.4); c.quadraticCurveTo(15, -7.5, 26, 1); c.quadraticCurveTo(13, 0.6, -3, 2.4); c.closePath(); }, grad(0, -7, 0, 2.4, '#f4f7fa', '#87919f'), INK, 1.6);
      rr(-17, -2.7, 13, 5.4, 2, grad(0, -2.7, 0, 2.7, '#8a4220', '#3a1608'), INK, 1.5);
      rr(-5, -4.6, 2.8, 9.2, 1, '#e0b84e', INK, 1.2);
      path(function () { c.moveTo(18, -0.5); c.quadraticCurveTo(22, 0, 25, 0.9); }, null, '#c81a28', 1.4);
      c.restore();
      path(function () { c.moveTo(50, 9); c.quadraticCurveTo(53.8, 15, 50, 16.6); c.quadraticCurveTo(46.2, 15, 50, 9); }, '#d81e2c', INK, 1.2);
      path(function () { c.moveTo(55, 18); c.quadraticCurveTo(57.6, 22, 55, 23.2); c.quadraticCurveTo(52.4, 22, 55, 18); }, '#d81e2c', INK, 1.1);
    },
    banner_valor: function () {
      glow(34, 28, 24, 'rgba(220,40,50,0.45)');
      sword(16, 50, 52, 10, 3.6, '#ff8a8a', '#a0141e', '#d9b04a');
      path(function () { c.moveTo(47, 30); c.quadraticCurveTo(52, 38, 47, 42); c.quadraticCurveTo(42, 38, 47, 30); }, '#d8202e', INK, 1.3);
      path(function () { c.moveTo(38, 42); c.quadraticCurveTo(41.5, 48, 38, 51); c.quadraticCurveTo(34.5, 48, 38, 42); }, '#d8202e', INK, 1.2);
      circ(53, 50, 1.8, '#d8202e', INK, 0.9);
    },
    vampiric_chalice: function () {
      path(function () { c.moveTo(12, 6); c.quadraticCurveTo(32, 30, 52, 6); }, null, INK, 3.6); path(function () { c.moveTo(12, 6); c.quadraticCurveTo(32, 30, 52, 6); }, null, '#c9ced6', 1.6);
      glow(32, 38, 24, 'rgba(230,50,60,0.55)');
      both2(function (s) { poly([32 - s * 9, 22, 32 - s * 14, 10, 32 - s * 4, 19], '#f1ead6', INK, 1.3); });
      poly([32, 18, 46, 30, 32, 58, 18, 30], grad(18, 18, 46, 58, '#ff7a7a', '#8a0f1c'), INK, 2.2);
      poly([32, 18, 39, 30, 32, 58, 25, 30], 'rgba(255,255,255,0.18)', null); line([18, 30, 46, 30], 'rgba(60,0,10,0.5)', 1.2);
      star(27, 27, 2.4, '#ffffff');
    },
    thorned_banner: function () {
      flag('#3f7a3a', '#1c3a20');
      path(function () { c.moveTo(24, 30); c.quadraticCurveTo(32, 14, 40, 26); c.quadraticCurveTo(46, 34, 52, 20); }, null, '#1a2414', 3.4); path(function () { c.moveTo(24, 30); c.quadraticCurveTo(32, 14, 40, 26); c.quadraticCurveTo(46, 34, 52, 20); }, null, '#8a5a2c', 1.6);
      poly([29, 21, 27, 15, 32, 19], '#e8d8a0', INK, 0.9); poly([37, 22, 40, 16, 41, 23], '#e8d8a0', INK, 0.9); poly([44, 30, 43, 36, 47.5, 31], '#e8d8a0', INK, 0.9); poly([26, 28, 21, 26, 25, 32], '#e8d8a0', INK, 0.9); poly([49, 25, 54, 26.5, 50, 21], '#e8d8a0', INK, 0.9);
      circ(34, 28, 2.6, '#e0463c', INK, 1);
      line([12, 58, 23, 58], INK, 3.4);
    },
    sands_haste: function () {
      glow(32, 32, 26, 'rgba(255,220,110,0.4)');
      rr(15, 7, 34, 6, 2, grad(15, 7, 49, 13, '#d9b04a', '#8a6410'), INK, 2); rr(15, 51, 34, 6, 2, grad(15, 51, 49, 57, '#d9b04a', '#8a6410'), INK, 2);
      path(function () { c.moveTo(19, 13); c.lineTo(45, 13); c.quadraticCurveTo(45, 26, 34, 32); c.quadraticCurveTo(45, 38, 45, 51); c.lineTo(19, 51); c.quadraticCurveTo(19, 38, 30, 32); c.quadraticCurveTo(19, 26, 19, 13); }, 'rgba(200,225,235,0.3)', INK, 2.2);
      path(function () { c.moveTo(23.5, 20); c.lineTo(40.5, 20); c.quadraticCurveTo(38, 27, 32, 30.5); c.quadraticCurveTo(26, 27, 23.5, 20); }, '#ffd75a', null);
      path(function () { c.moveTo(21, 50); c.quadraticCurveTo(32, 34, 43, 50); c.closePath(); }, '#f0b83a', null); line([32, 31, 32, 44], '#ffd75a', 1.6);
      line([22.5, 16, 22.5, 24], 'rgba(255,255,255,0.7)', 1.6);
      line([6, 24, 12, 24], '#fff0a0', 2); line([4, 32, 11, 32], '#fff0a0', 2); line([6, 40, 12, 40], '#fff0a0', 2);
    },
    phoenix_ember: function () {
      poly([8, 44, 40, 40, 56, 46, 56, 54, 24, 59, 8, 53], grad(8, 40, 56, 59, '#3c3f4a', '#15161c'), INK, 2.2); poly([8, 44, 40, 40, 56, 46, 24, 50], '#555a68', INK, 1.5); line([24, 50, 24, 59], INK, 1.5);
      sword(20, 42, 50, 9, 2.8, '#d5dbe3', '#3a404c', '#8a1a26');
      star(40, 22, 5, '#ffffff'); star(52, 30, 2.6, '#e0463c'); star(30, 28, 2.2, '#e0463c');
    },
    giants_belt: function () {
      path(function () { c.moveTo(2, 22); c.quadraticCurveTo(32, 34, 62, 22); c.lineTo(62, 40); c.quadraticCurveTo(32, 52, 2, 40); c.closePath(); }, grad(2, 22, 62, 50, '#a8683a', '#5e3418'), INK, 2.2);
      path(function () { c.moveTo(3, 25.5); c.quadraticCurveTo(32, 37.5, 61, 25.5); }, null, '#e8c888', 1); path(function () { c.moveTo(3, 37); c.quadraticCurveTo(32, 49, 61, 37); }, null, '#e8c888', 1);
      circ(9, 32, 1.5, '#3a2010', null); circ(15, 34, 1.5, '#3a2010', null); circ(55, 32, 1.5, '#3a2010', null); circ(49, 34, 1.5, '#3a2010', null);
      rr(19, 23, 26, 28, 4, grad(19, 23, 45, 51, '#ffe680', '#b07a14'), INK, 2.2); rr(24, 28, 16, 18, 2, grad(24, 28, 40, 46, '#7a4a20', '#4a2a10'), INK, 1.6);
      poly([32, 30, 37, 37, 32, 44, 27, 37], '#e0463c', INK, 1.3); line([29.6, 35, 32, 32], '#ffffff', 1);
    },
    holy_symbol: function () {
      glow(32, 34, 30, 'rgba(255,240,160,0.7)');
      path(function () { c.moveTo(14, 4); c.quadraticCurveTo(32, 22, 50, 4); }, null, INK, 3.4); path(function () { c.moveTo(14, 4); c.quadraticCurveTo(32, 22, 50, 4); }, null, '#f2d66a', 1.5);
      c.save(); c.translate(32, 36); for (let i = 0; i < 8; i++) { c.rotate(TAU / 8); poly([-2.6, -13, 0, -21, 2.6, -13], '#ffe680', INK, 1.3); } c.restore();
      circ(32, 36, 13.5, grad(19, 23, 45, 49, '#fff6c0', '#d8a020'), INK, 2.2);
      rr(29.8, 27, 4.4, 18, 1, '#fffbe8', '#8a6410', 1.3); rr(24, 32.6, 16, 4.4, 1, '#fffbe8', '#8a6410', 1.3);
    },
    stormglass: function () {
      glow(32, 32, 28, 'rgba(120,170,255,0.5)');
      c.save(); c.translate(32, 32); c.rotate(-0.72);
      rr(-22, -6, 44, 12, 6, 'rgba(180,215,255,0.35)', INK, 2.2);
      line([-17, 1, -9, -3, -4, 2.5, 3, -2.5, 9, 2, 17, -1], '#ffffff', 2.4); line([-17, 1, -9, -3, -4, 2.5, 3, -2.5, 9, 2, 17, -1], '#9fc4ff', 1);
      rr(-27, -7.5, 8, 15, 2, grad(-27, -7, -19, 8, '#d9b04a', '#8a6410'), INK, 1.8); rr(19, -7.5, 8, 15, 2, grad(19, -7, 27, 8, '#d9b04a', '#8a6410'), INK, 1.8);
      line([-16, -3.6, 14, -3.6], 'rgba(255,255,255,0.6)', 1.2);
      c.restore();
      star(49, 13, 3.4, '#e8f2ff'); star(14, 50, 2.6, '#e8f2ff');
    },
    lucky_clover: function () {
      glow(32, 30, 26, 'rgba(130,230,110,0.45)');
      path(function () { c.moveTo(32, 32); c.quadraticCurveTo(38, 46, 30, 59); }, null, INK, 4.4); path(function () { c.moveTo(32, 32); c.quadraticCurveTo(38, 46, 30, 59); }, null, '#3f8a2e', 2.2);
      c.save(); c.translate(32, 29); c.rotate(0.3);
      for (let i = 0; i < 4; i++) { c.rotate(TAU / 4); path(function () { c.moveTo(0, 0); c.bezierCurveTo(-14, -6, -11, -21, 0, -14); c.bezierCurveTo(11, -21, 14, -6, 0, 0); }, grad(-10, -20, 10, 0, '#8ae05a', '#2f8a2a'), INK, 1.9); line([0, -2, 0, -12], '#1f6a1c', 1.1); }
      c.restore();
      circ(32, 29, 2, '#d8f08a', null);
    },
    merc_contract: function () {
      paper([10, 8, 44, 8, 44, 52, 10, 52]);
      line([15, 15, 34, 15], '#6a5a3c', 1.8); line([15, 21, 39, 21], '#8a7a58', 1.3); line([15, 26, 37, 26], '#8a7a58', 1.3); line([15, 31, 39, 31], '#8a7a58', 1.3);
      path(function () { c.moveTo(15, 44); c.quadraticCurveTo(19, 38, 22, 44); c.quadraticCurveTo(25, 49, 28, 42); c.lineTo(32, 44); }, null, '#2a2440', 1.6);
      path(function () { c.moveTo(34, 40); c.quadraticCurveTo(30, 60, 46, 60); c.quadraticCurveTo(62, 60, 58, 40); c.quadraticCurveTo(46, 36, 34, 40); }, grad(34, 38, 60, 60, '#a8683a', '#5e3418'), INK, 2.2);
      path(function () { c.moveTo(37, 38); c.quadraticCurveTo(46, 30, 55, 38); c.quadraticCurveTo(46, 43, 37, 38); }, '#8a5226', INK, 1.8); line([38, 39.5, 54, 39.5], '#e8d8a0', 1.6);
      coin(46, 50, 5);
    },
    vanguard_boots: function () {
      paper([13, 14, 51, 14, 51, 50, 13, 50]); rr(9, 9, 46, 7, 3.5, '#c9ad74', INK, 2); rr(9, 48, 46, 7, 3.5, '#c9ad74', INK, 2);
      for (let g = 0; g < 2; g++) for (let r = 0; r < 2; r++) { const x = 18 + g * 16, y = 21 + r * 13; for (let i = 0; i < 4; i++) line([x + i * 3, y, x + i * 3, y + 8], '#3a3044', 1.6); line([x - 1.5, y + 7, x + 10.5, y + 1], '#b3202e', 1.6); }
      poly([42, 48, 40, 62, 46, 58, 52, 62, 50, 48], '#b3202e', INK, 1.4); circ(46, 49, 6.4, grad(40, 43, 52, 55, '#ffe680', '#c98a14'), INK, 1.8); star(46, 49, 3.6, '#fff6c0');
    },
    oil_flasks: function () {
      glow(47, 16, 20, 'rgba(255,150,40,0.7)');
      arrow(8, 56, 46, 18, '#3a3a44');
      circ(44, 20, 6, '#1e1a1e', INK, 1.6);
      flame(46, 15, 1.25, '#ff7a2a', '#ffe08a');
      star(56, 30, 2.4, '#ffd27a'); star(34, 8, 2, '#ffd27a');
    },
    frost_rune: function () {
      glow(32, 33, 28, 'rgba(120,200,255,0.5)');
      poly([18, 12, 44, 9, 52, 22, 50, 50, 38, 57, 17, 54, 11, 36], grad(12, 10, 52, 56, '#a8c8e0', '#4a6a8a'), INK, 2.4);
      line([18, 12, 22, 20], '#d0e6f4', 1.4); line([50, 50, 44, 47], '#34506a', 1.4);
      c.save(); c.translate(31.5, 33); for (let i = 0; i < 6; i++) { c.rotate(TAU / 6); line([0, 0, 0, -15], '#ffffff', 2.4); line([-4, -11.5, 0, -8, 4, -11.5], '#ffffff', 1.8); } c.restore();
      poly([49, 8, 55, 4, 53, 12], '#e8f8ff', '#5a9ac8', 1.2); poly([6, 46, 11, 43, 11, 50], '#e8f8ff', '#5a9ac8', 1.2);
    },
    grave_bell: function () {
      rr(34, 8, 22, 46, 3, grad(34, 8, 56, 54, '#9aa3ae', '#4e5662'), INK, 2.2); circ(38, 13, 1.4, '#2a2e36', null); circ(52, 13, 1.4, '#2a2e36', null); circ(38, 49, 1.4, '#2a2e36', null); circ(52, 49, 1.4, '#2a2e36', null);
      line([40, 24, 45, 31, 41, 36], '#2a2e36', 1.3); line([48, 33, 52, 38], '#2a2e36', 1.3);
      line([4, 31, 30, 31], INK, 4.4); line([4, 31, 30, 31], '#b89a64', 2.2);
      poly([28, 27.4, 52, 31, 28, 34.6], grad(28, 27, 52, 35, '#eef2f7', '#7b8592'), INK, 1.6);
      poly([4, 31, 1, 26.5, 9, 26.5, 12, 31, 9, 35.5, 1, 35.5], '#e0463c', INK, 1.2);
      star(54, 31, 4, '#fff2a0');
    },
    brazen_horn: function () {
      both2(function (s) { path(function () { c.moveTo(32 - s * 13, 22); c.quadraticCurveTo(32 - s * 30, 20, 32 - s * 25, 3); c.quadraticCurveTo(32 - s * 20, 14, 32 - s * 9, 15); c.closePath(); }, grad(8, 3, 56, 22, '#f6ecd0', '#a8895c'), INK, 2); poly([32 - s * 15, 24, 32 - s * 26, 27, 32 - s * 17, 32], '#b07a1c', INK, 1.6); });
      path(function () { c.moveTo(17, 22); c.quadraticCurveTo(18, 11, 32, 11); c.quadraticCurveTo(46, 11, 47, 22); c.quadraticCurveTo(47, 38, 42, 48); c.quadraticCurveTo(32, 58, 22, 48); c.quadraticCurveTo(17, 38, 17, 22); }, grad(17, 11, 47, 56, '#ffd75a', '#a86a10'), INK, 2.2);
      both2(function (s) { poly([32 - s * 10.5, 25, 32 - s * 4, 28.5, 32 - s * 9, 30.5], '#e0463c', INK, 1.1); line([32 - s * 12, 22, 32 - s * 3.5, 25.5], '#7a4a08', 1.8); oval(32 - s * 3.6, 46, 1.5, 2.2, '#4a2a08', null); });
      oval(32, 45.5, 9, 6.4, null, '#7a4a08', 1.4);
      path(function () { c.arc(32, 52, 5, 0.15 * Math.PI, 0.85 * Math.PI); }, null, INK, 3.6); path(function () { c.arc(32, 52, 5, 0.15 * Math.PI, 0.85 * Math.PI); }, null, '#c9ced6', 1.6);
      line([24, 16, 28, 20], 'rgba(255,255,255,0.6)', 1.6);
    },
    caltrops: function () {
      glow(32, 30, 28, 'rgba(230,50,60,0.4)');
      cup('#b3202e', '#ffe680', '#b07a14');
      circ(32, 28, 3, '#e0463c', INK, 1.2); circ(23.5, 26, 1.8, '#5aa8e8', INK, 0.9); circ(40.5, 26, 1.8, '#5aa8e8', INK, 0.9);
      path(function () { c.moveTo(44, 19); c.quadraticCurveTo(48, 28, 45.5, 33); }, null, '#b3202e', 2.4);
    },
    martyr: function () {
      glow(32, 34, 30, 'rgba(255,230,150,0.55)');
      poly([12, 28, 32, 10, 52, 28], grad(12, 10, 52, 28, '#ffe680', '#b07a14'), INK, 2.2);
      rr(12, 27, 40, 28, 3, grad(12, 27, 52, 55, '#f2c84a', '#9a6a10'), INK, 2.2);
      rr(29.6, 2, 4.8, 12, 1, '#ffe680', INK, 1.4); rr(26, 5, 12, 4.4, 1, '#ffe680', INK, 1.4);
      path(function () { c.moveTo(22, 52); c.lineTo(22, 40); c.quadraticCurveTo(22, 31, 32, 31); c.quadraticCurveTo(42, 31, 42, 40); c.lineTo(42, 52); c.closePath(); }, '#2a1a22', INK, 1.6);
      glow(32, 43, 10, 'rgba(255,120,120,0.9)');
      path(function () { c.moveTo(32, 50); c.bezierCurveTo(22, 43, 25, 36, 32, 40.5); c.bezierCurveTo(39, 36, 42, 43, 32, 50); }, '#ff6a6a', '#7a1420', 1.3);
      circ(16, 31, 1.3, '#7a4a08', null); circ(48, 31, 1.3, '#7a4a08', null); circ(16, 51, 1.3, '#7a4a08', null); circ(48, 51, 1.3, '#7a4a08', null);
    },
    satchel: function () {
      both2(function (s) { poly([32 - s * 12, 22, 32 - s * 19, 2, 32 - s * 4, 14], '#c9a25a', INK, 2); poly([32 - s * 12, 18, 32 - s * 16, 8, 32 - s * 8, 15], '#5e4420', null); });
      path(function () { c.moveTo(15, 24); c.quadraticCurveTo(16, 12, 32, 12); c.quadraticCurveTo(48, 12, 49, 24); c.quadraticCurveTo(48, 36, 42, 40); c.lineTo(40, 52); c.quadraticCurveTo(32, 58, 24, 52); c.lineTo(22, 40); c.quadraticCurveTo(16, 36, 15, 24); }, grad(15, 12, 49, 56, '#e2bc74', '#8a6428'), INK, 2.2);
      both2(function (s) { poly([32 - s * 12, 24, 32 - s * 4, 28.5, 32 - s * 10, 31], '#fff2a0', INK, 1.2); circ(32 - s * 7.8, 27.8, 1.1, '#14121a', null); line([32 - s * 13.5, 21, 32 - s * 3, 25.5], '#5e4420', 1.8); });
      oval(32, 39, 3, 2, '#17141c', null);
      path(function () { c.moveTo(22.5, 42); c.quadraticCurveTo(32, 56, 41.5, 42); c.quadraticCurveTo(32, 47, 22.5, 42); }, '#2a0a12', INK, 1.4);
      for (let i = 0; i < 6; i++) { const x = 24.6 + i * 2.5, mid = i > 0 && i < 5 ? 1.6 : 0; poly([x, 43.4 + mid, x + 1.25, 47.6 + mid, x + 2.5, 43.4 + mid], '#ffffff', INK, 0.7); }
    },
    monocle: function () {
      path(function () { c.moveTo(12, 34); c.lineTo(14, 52); c.quadraticCurveTo(15, 58, 26, 58); c.quadraticCurveTo(37, 58, 38, 52); c.lineTo(40, 34); c.closePath(); }, grad(12, 34, 40, 58, '#b9a078', '#6a5434'), INK, 2.2);
      oval(26, 34, 14, 5, '#e83aa8', INK, 2); oval(24, 33.4, 7, 2, '#ff8ad0', null);
      path(function () { c.moveTo(38.5, 38); c.quadraticCurveTo(41, 46, 38.5, 49); }, null, '#e83aa8', 2.6);
      line([30, 32, 46, 8], INK, 4.6); line([30, 32, 46, 8], '#a8763c', 2.4); poly([28, 36, 26.5, 30.5, 33, 32], '#e83aa8', INK, 1.2);
      circ(51, 44, 8.6, null, '#e83aa8', 2.4); circ(51, 44, 3.2, '#e83aa8', INK, 1); line([51, 32, 51, 37], '#e83aa8', 2); line([51, 51, 51, 56], '#e83aa8', 2); line([39, 44, 44, 44], '#e83aa8', 2); line([58, 44, 63, 44], '#e83aa8', 2);
    },
    ironclad_wagon: function () {
      glow(34, 26, 26, 'rgba(255,200,90,0.35)');
      flag('#d8b04a', '#8a5a14', true);
      skull(36, 24, 0.62, '#2a1a12');
      line([40, 60, 50, 44], INK, 3.4); line([40, 60, 50, 44], '#b89a64', 1.6); line([8, 60, 4, 46], INK, 3.4); line([8, 60, 4, 46], '#b89a64', 1.6);
      path(function () { c.moveTo(6, 60); c.quadraticCurveTo(17, 52, 30, 60); }, '#5a4a36', INK, 1.8);
    },
    trophy_rack: function () {
      path(function () { c.moveTo(18, 30); c.lineTo(46, 30); c.quadraticCurveTo(46, 54, 32, 60); c.quadraticCurveTo(18, 54, 18, 30); }, grad(18, 30, 46, 60, '#a8763c', '#5e3d1e'), INK, 2.2);
      both2(function (s) { const X = function (x) { return 32 - s * x; }; line([X(4), 26, X(12), 14, X(22), 6], INK, 5); line([X(12), 14, X(22), 16], INK, 4); line([X(8), 20, X(8), 8], INK, 4); line([X(4), 26, X(12), 14, X(22), 6], '#e8dcb8', 2.6); line([X(12), 14, X(22), 16], '#e8dcb8', 2); line([X(8), 20, X(8), 8], '#e8dcb8', 2); });
      skull(32, 38, 0.86);
      rr(24, 53.5, 16, 4, 1, '#d9b04a', INK, 1.2);
    },
    mercy_bell: function () {
      book('#7a4a28', '#d9b04a');
      path(function () { c.moveTo(27, 50); c.quadraticCurveTo(25, 38, 34, 32); c.quadraticCurveTo(42, 26, 38, 15); }, null, '#f1e6c8', 3.4); path(function () { c.moveTo(27, 50); c.quadraticCurveTo(25, 38, 34, 32); c.quadraticCurveTo(42, 26, 38, 15); }, null, '#7a4a28', 0.9);
      circ(38, 14, 2.6, '#e0463c', INK, 1.1); circ(27, 51, 2.2, '#f2c84a', INK, 1);
      poly([44, 57, 44, 64, 47, 61, 50, 64, 50, 57], '#e0463c', INK, 1.2);
    },
    blackpowder: function () {
      glow(51, 18, 16, 'rgba(140,240,90,0.7)');
      flame(52, 20, 0.95, '#5ad03a', '#d8ff9a');
      path(function () { c.moveTo(8, 50); c.lineTo(20, 22); c.quadraticCurveTo(30, 14, 40, 22); c.lineTo(44, 30); c.lineTo(34, 40); c.quadraticCurveTo(26, 52, 14, 56); c.closePath(); }, grad(8, 18, 44, 56, '#b07a44', '#5e3418'), INK, 2.2);
      line([17, 30, 34, 26], '#3a2010', 1.4); line([14, 38, 32, 34], '#3a2010', 1.4); line([11, 46, 26, 44], '#3a2010', 1.4);
      poly([40, 26, 50, 22, 51, 26, 43, 31], grad(40, 22, 51, 31, '#c9ced6', '#6c7684'), INK, 1.6);
      line([8, 50, 3, 60], INK, 4.4); line([8, 50, 3, 60], '#7a4a28', 2.2); line([14, 56, 22, 62], INK, 4.4); line([14, 56, 22, 62], '#7a4a28', 2.2);
      circ(26, 24, 1.5, '#d9b04a', INK, 0.8); circ(36, 27, 1.5, '#d9b04a', INK, 0.8);
    },
    kings_coin: function () {      // the Witchfire Brand: a branding iron, its rune white-hot and wreathed in green fire
      glow(21, 22, 27, 'rgba(120,230,90,0.55)');
      line([56, 60, 30, 34], INK, 7); line([56, 60, 30, 34], '#7a5230', 4.4);
      line([49, 53, 53.5, 57.5], '#4a2e18', 4.4);
      line([30, 34, 25, 29], INK, 4.4); line([30, 34, 25, 29], '#8a929e', 2.2);
      flame(20, 18, 1.1, '#4cc032', '#dcffa0');
      c.save(); c.translate(21, 25); c.rotate(-0.785);
      rr(-7, -7, 14, 14, 2.5, grad(-7, -7, 7, 7, '#fff4b0', '#e2702a'), INK, 2.2);
      line([-4, -4, 4, 4], '#6a1e0e', 2.2); line([-4, 4, 4, -4], '#6a1e0e', 2.2); circ(0, 0, 1.8, '#6a1e0e', null);
      c.restore();
      circ(37, 12, 1.6, '#c8ff90', null); circ(8, 35, 1.3, '#c8ff90', null); circ(33, 5, 1.1, '#e8ffb8', null);
    },
    second_standard: function () {
      c.save(); c.translate(32, 34); c.rotate(-0.32); c.translate(-36, -34); flag('#3f6fd0', '#1c3a8a'); c.restore();
      c.save(); c.translate(64, 0); c.scale(-1, 1); c.translate(32, 34); c.rotate(-0.32); c.translate(-36, -34); flag('#e0463c', '#a01f28'); c.restore();
      circ(32, 44, 5, grad(27, 39, 37, 49, '#ffe680', '#c98a14'), INK, 1.8);
    },
    beast_totem: function () {
      both2(function (s) { poly([32 - s * 11, 18, 32 - s * 26, 10, 32 - s * 22, 20, 32 - s * 28, 22, 32 - s * 11, 26], '#c88a3c', INK, 1.8); poly([32 - s * 8, 10, 32 - s * 11, 1, 32 - s * 3, 8], '#8a5e30', INK, 1.6); });
      rr(21, 6, 22, 54, 4, grad(21, 6, 43, 60, '#a8763c', '#5a381c'), INK, 2.2);
      line([21, 24, 43, 24], INK, 1.8); line([21, 42, 43, 42], INK, 1.8);
      both2(function (s) { poly([32 - s * 8, 12, 32 - s * 2.5, 15, 32 - s * 7, 17.5], '#fff2a0', INK, 1); poly([32 - s * 8, 29, 32 - s * 2.5, 32, 32 - s * 7, 34.5], '#5ae0e0', INK, 1); circ(32 - s * 5.5, 48, 2.2, '#e0463c', INK, 1); });
      poly([29, 18, 35, 18, 32, 22.5], '#3a2010', null); poly([29, 36, 35, 36, 32, 40.5], '#3a2010', null);
      line([27, 54, 29.5, 56.5, 32, 54, 34.5, 56.5, 37, 54], '#f1ead6', 1.6);
    },
    pilgrim_staff: function () {
      glow(32, 30, 26, 'rgba(160,240,140,0.35)');
      line([24, 60, 34, 14], INK, 6); line([24, 60, 34, 14], '#a8763c', 3.4);
      path(function () { c.moveTo(34, 14); c.quadraticCurveTo(34, 2, 44, 5); c.quadraticCurveTo(50, 8, 46, 14); }, null, INK, 6); path(function () { c.moveTo(34, 14); c.quadraticCurveTo(34, 2, 44, 5); c.quadraticCurveTo(50, 8, 46, 14); }, null, '#a8763c', 3.4);
      line([35, 20, 45, 30], '#e8d8a0', 1.4);
      path(function () { c.moveTo(42, 30); c.quadraticCurveTo(38, 34, 41, 38); c.quadraticCurveTo(34, 44, 40, 51); c.quadraticCurveTo(46, 55, 52, 51); c.quadraticCurveTo(57, 44, 50, 38); c.quadraticCurveTo(53, 34, 49, 30); c.closePath(); }, grad(36, 30, 56, 54, '#e8c06a', '#a8762a'), INK, 2);
      rr(43, 26, 5, 5, 1, '#6a4222', INK, 1.3);
      path(function () { c.moveTo(13, 30); c.quadraticCurveTo(6, 38, 13, 46); c.quadraticCurveTo(22, 46, 26, 38); c.quadraticCurveTo(22, 30, 13, 30); }, grad(8, 30, 26, 46, '#fbf5e6', '#d6cab0'), INK, 1.8);
      line([24, 38, 12, 33], '#b8a888', 1); line([24, 38, 10, 38], '#b8a888', 1); line([24, 38, 12, 43], '#b8a888', 1);
    },
    bounty_board: function () {
      rr(8, 50, 5, 12, 1, '#6a4222', INK, 1.8); rr(51, 50, 5, 12, 1, '#6a4222', INK, 1.8);
      rr(5, 8, 54, 44, 3, grad(5, 8, 59, 52, '#a8763c', '#6a4222'), INK, 2.2); line([6, 22, 58, 22], '#5a381c', 1); line([6, 37, 58, 37], '#5a381c', 1);
      c.save(); c.translate(20, 27); c.rotate(-0.08); rr(-9, -13, 18, 24, 1, '#f0e2bc', INK, 1.5); skull(0, -3, 0.42); line([-6, 7, 6, 7], '#7a1a22', 1.6); circ(0, -12, 1.5, '#c9ced6', INK, 0.9); c.restore();
      c.save(); c.translate(44, 30); c.rotate(0.1); rr(-9, -13, 18, 24, 1, '#e6d4a6', INK, 1.5); line([-6, -7, 6, -7], '#6a5a3c', 1.4); line([-6, -3, 4, -3], '#6a5a3c', 1.2); coin(0, 4.5, 4.4); circ(0, -12, 1.5, '#c9ced6', INK, 0.9); c.restore();
    },
    iron_rations: function () {
      rr(8, 52, 26, 6, 1.5, '#6a4222', INK, 1.8); line([13, 52, 21, 36], INK, 4.4); line([13, 52, 21, 36], '#8a5e30', 2.4); line([29, 52, 21, 36], INK, 4.4); line([29, 52, 21, 36], '#8a5e30', 2.4);
      circ(21, 36, 15, grad(6, 21, 36, 51, '#b3bac5', '#5a606c'), INK, 2.2); circ(21, 36, 10.5, null, '#8a919d', 1.4); circ(21, 36, 3, '#3a3f4a', INK, 1.2);
      sword(22, 20, 56, 8, 2.8);
      star(34, 17, 4.6, '#fff2a0'); star(40, 25, 2.6, '#ffd27a'); star(30, 9, 2.2, '#ffd27a');
      line([46, 52, 46, 40, 42, 44], '#62c46e', 2.2); line([46, 40, 50, 44], '#62c46e', 2.2); line([54, 52, 54, 34, 50, 38], '#62c46e', 2.2); line([54, 34, 58, 38], '#62c46e', 2.2);
    },
    steel_nerves: function () {
      book('#3a4a7a', '#d9b04a');
      sword(24, 44, 46, 20, 2);
      path(function () { c.moveTo(24, 20); c.quadraticCurveTo(46, 22, 46, 44); }, null, INK, 3.6); path(function () { c.moveTo(24, 20); c.quadraticCurveTo(46, 22, 46, 44); }, null, '#c88a44', 1.8); line([24, 20, 46, 44], '#e8e2d0', 0.9);
      circ(35, 32, 2.6, '#d9b04a', INK, 1);
    },
    horn_thunder: function () {
      c.save(); c.translate(32, 32); c.rotate(-0.5);
      rr(-26, -8, 52, 16, 3, grad(-26, -8, 26, 8, '#c89a5a', '#7a5226'), INK, 2.2);
      for (let i = 0; i < 9; i++) { const x = -20 + i * 4.6; line([x, -8, x, -1.5 - (i % 3 === 0 ? 2.5 : 0)], '#2a180c', 1.8); }
      line([-21, 3.5, -3, 0.5], '#b3202e', 1.8); line([-1, 4, 16, 1], '#b3202e', 1.8);
      circ(21.5, 0, 2.4, '#2a180c', null);
      c.restore();
      path(function () { c.moveTo(51, 20); c.quadraticCurveTo(60, 30, 54, 44); }, null, '#b3202e', 2.2); circ(54, 45.5, 2.6, '#b3202e', INK, 1.1); line([53, 48, 51, 55], '#b3202e', 1.6); line([55.5, 48, 57.5, 55], '#b3202e', 1.6);
    },
    aegis_standard: function () {
      path(function () { c.moveTo(6, 30); c.lineTo(14, 26); c.lineTo(18, 40); c.lineTo(46, 40); c.lineTo(50, 26); c.lineTo(58, 30); c.lineTo(55, 48); c.lineTo(60, 60); c.lineTo(48, 56); c.lineTo(42, 64); c.lineTo(22, 64); c.lineTo(16, 56); c.lineTo(4, 60); c.lineTo(9, 48); c.closePath(); }, grad(4, 26, 60, 64, '#8a8a92', '#44444c'), INK, 2.2);
      both2(function (s) { poly([32 - s * 12, 18, 32 - s * 15, 2, 32 - s * 4, 11], '#6e6e76', INK, 1.9); });
      path(function () { c.moveTo(18, 20); c.quadraticCurveTo(19, 9, 32, 9); c.quadraticCurveTo(45, 9, 46, 20); c.quadraticCurveTo(45, 30, 40, 34); c.lineTo(38, 44); c.quadraticCurveTo(32, 48, 26, 44); c.lineTo(24, 34); c.quadraticCurveTo(19, 30, 18, 20); }, grad(18, 9, 46, 46, '#a2a2aa', '#5a5a62'), INK, 2.2);
      both2(function (s) { poly([32 - s * 10, 20, 32 - s * 3.6, 24, 32 - s * 8.5, 26], '#ff5a3a', INK, 1.1); line([32 - s * 11.5, 17.6, 32 - s * 2.6, 21.4], '#2a2a30', 2); poly([32 - s * 3.6, 43, 32 - s * 2.4, 48, 32 - s * 0.8, 43.6], '#ffffff', INK, 0.8); });
      oval(32, 40.5, 2.8, 1.9, '#17141c', null);
    },

    drill_whistle: function () {       // Drill Whistle: a brass whistle on its cord
      glow(36, 36, 26, 'rgba(255,214,120,0.32)');
      const cord = function () { c.moveTo(13, 36); c.bezierCurveTo(-1, 24, 5, 4, 22, 6); c.bezierCurveTo(37, 8, 33, 24, 19, 32); };
      path(cord, null, INK, 4.6); path(cord, null, '#b8323a', 2.6);
      c.save(); c.translate(35, 38); c.rotate(-0.42);
      // the round chamber, and the flat mouthpiece running off its top
      const a1 = Math.atan2(-5, -Math.sqrt(144 - 25)) + Math.PI * 2;
      const body = function () { c.moveTo(-24, -9); c.lineTo(6, -9); c.arc(6, 3, 12, -Math.PI / 2, a1); c.lineTo(-24, -2); c.closePath(); };
      path(body, grad(0, -9, 0, 15, '#ffeaa8', '#94640e'), INK, 2.2);
      c.save(); c.beginPath(); body(); c.clip();
      c.fillStyle = 'rgba(255,255,255,0.4)'; c.fillRect(-24, -8, 36, 2.4);
      c.fillStyle = 'rgba(90,50,0,0.28)'; c.beginPath(); c.arc(6, 3, 12, 0.2, 2.6); c.lineTo(6, 3); c.fill();
      c.restore();
      rr(-3, -9.6, 6.5, 4.2, 1, '#2a1a08', INK, 1.2);
      circ(6, 3, 4.4, null, 'rgba(120,70,0,0.45)', 1.3);
      circ(-21, -12.5, 3.6, null, INK, 3.4); circ(-21, -12.5, 3.6, null, '#e8c060', 1.6);
      c.restore();
    },
    world_seed: function () {
      glow(32, 40, 28, 'rgba(130,240,120,0.6)');
      path(function () { c.moveTo(32, 42); c.quadraticCurveTo(30, 26, 33, 14); }, null, INK, 4.4); path(function () { c.moveTo(32, 42); c.quadraticCurveTo(30, 26, 33, 14); }, null, '#4f9a3a', 2.2);
      path(function () { c.moveTo(33, 16); c.quadraticCurveTo(46, 4, 54, 12); c.quadraticCurveTo(46, 24, 33, 16); }, grad(33, 6, 54, 22, '#a8f070', '#3f9a2e'), INK, 1.8); line([35, 15.5, 50, 12], '#1f6a1c', 1);
      path(function () { c.moveTo(31.5, 24); c.quadraticCurveTo(20, 14, 12, 21); c.quadraticCurveTo(20, 32, 31.5, 24); }, grad(12, 14, 32, 30, '#a8f070', '#3f9a2e'), INK, 1.8); line([29.5, 24, 15, 21.5], '#1f6a1c', 1);
      path(function () { c.moveTo(32, 36); c.bezierCurveTo(46, 38, 48, 56, 32, 60); c.bezierCurveTo(16, 56, 18, 38, 32, 36); }, grad(18, 36, 46, 60, '#c89a5a', '#6a4222'), INK, 2.2);
      glow(32, 48, 8, 'rgba(255,240,150,0.8)'); line([32, 40, 30, 48, 33, 56], '#fff2a0', 1.8);
      star(50, 40, 2.6, '#e8ffd0'); star(12, 42, 2.2, '#e8ffd0');
    },

    dwarven_vault: function () {       // the Twin-Headed Flail: one haft, two spiked heads on their chains, both swung at once
      glow(32, 20, 28, 'rgba(255,214,150,0.35)');
      const iron = function (x, y, r) { return grad(x - r, y - r, x + r, y + r, '#eef1f5', '#454b57'); };
      const chain = function (x0, y0, x1, y1, n) {
        const a = Math.atan2(y1 - y0, x1 - x0);
        for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t; oval(x, y, 2.9, i % 2 ? 0.9 : 1.9, i % 2 ? '#8e939c' : null, INK, i % 2 ? 1.2 : 2.4, a); if (!(i % 2)) oval(x, y, 2.9, 1.9, null, '#c4c8d0', 1, a); }
      };
      const ball = function (x, y, r) {
        for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + 0.3, ca = Math.cos(a), sa = Math.sin(a); poly([x + ca * (r - 1) - sa * 2.6, y + sa * (r - 1) + ca * 2.6, x + ca * (r + 5.2), y + sa * (r + 5.2), x + ca * (r - 1) + sa * 2.6, y + sa * (r - 1) - ca * 2.6], '#cfd3da', INK, 1.3); }
        circ(x, y, r, iron(x, y, r), INK, 2.1);
        circ(x - r * 0.36, y - r * 0.36, r * 0.26, 'rgba(255,255,255,0.7)', null);
      };
      line([8.5, 58, 27, 35.5], INK, 7.4); line([8.5, 58, 27, 35.5], grad(8, 58, 27, 35, '#6a3e1c', '#c48c52'), 4.6);      // the haft, its grip bound in cord
      for (let i = 0; i < 4; i++) { const t = 0.1 + i * 0.11, x = 8.5 + 18.5 * t, y = 58 - 22.5 * t; line([x - 2.8, y - 2.3, x + 2.8, y + 2.3], '#2e1808', 1.7); }
      circ(8, 58.6, 2.9, grad(5, 56, 11, 62, '#e8c890', '#8a5a26'), INK, 1.5);
      chain(27.5, 34, 19.6, 22.4, 4); chain(28.5, 34, 41.6, 24.6, 4);
      circ(27.8, 34.6, 3.7, iron(27.8, 34.6, 3.7), INK, 1.7);
      ball(16.5, 16.5, 7.4); ball(46, 20, 7.4);
      path(function () { c.moveTo(5, 24); c.quadraticCurveTo(4, 9, 15, 4); }, null, 'rgba(255,255,255,0.75)', 1.8);      // both heads swinging
      path(function () { c.moveTo(57, 31); c.quadraticCurveTo(61, 17, 52, 8); }, null, 'rgba(255,255,255,0.75)', 1.8);
      star(58, 42, 4.6, '#fff6c0'); star(45, 50, 3.2, '#ffffff');
    },
    // for casters (2026-12-22)
    seer_lens: function () {      // a monocle of violet glass on a brass rim, a star caught in it
      glow(30, 30, 28, 'rgba(190,140,255,0.5)');
      path(function () { c.moveTo(44, 42); c.quadraticCurveTo(52, 52, 58, 60); }, null, INK, 3.6); path(function () { c.moveTo(44, 42); c.quadraticCurveTo(52, 52, 58, 60); }, null, '#d9b04a', 1.6);
      circ(28, 28, 19, grad(9, 9, 47, 47, '#ffe680', '#8a6410'), INK, 2.2);
      circ(28, 28, 14.5, grad(14, 14, 42, 42, 'rgba(230,210,255,0.9)', 'rgba(110,60,190,0.9)'), INK, 1.6);
      star(28, 28, 8, '#ffffff'); star(28, 28, 4, '#e0c8ff');
      path(function () { c.arc(28, 28, 11, 3.6, 4.6); }, null, 'rgba(255,255,255,0.7)', 1.6);
      star(52, 12, 2.8, '#e8d0ff');
    },
    witch_brand: function () {      // a branding iron, its sigil glowing violet-hot
      glow(38, 26, 24, 'rgba(210,90,255,0.55)');
      line([8, 58, 30, 36], INK, 6); line([8, 58, 30, 36], '#5a3a28', 3.6);
      rr(4, 52, 10, 10, 2, '#3a2418', INK, 1.6);
      circ(40, 24, 15, grad(26, 10, 54, 38, '#4a4458', '#1c1a24'), INK, 2.2);
      c.save(); c.translate(40, 24); for (let i = 0; i < 5; i++) { const a0 = -Math.PI / 2 + i * TAU * 2 / 5, a1 = a0 + TAU * 2 / 5; line([Math.cos(a0) * 10, Math.sin(a0) * 10, Math.cos(a1) * 10, Math.sin(a1) * 10], '#f0a0ff', 2.2); } c.restore();
      circ(40, 24, 10.5, null, '#c060ff', 1.2);
    },
    ember_script: function () {      // a scroll whose writing burns
      paper([12, 12, 50, 12, 50, 50, 12, 50]); rr(8, 8, 46, 7, 3.5, '#c9ad74', INK, 2); rr(8, 47, 46, 7, 3.5, '#c9ad74', INK, 2);
      for (const y of [21, 27, 33, 39]) line([17, y, 30 + (y % 4) * 3, y], '#b8401e', 1.8);
      flame(40, 32, 0.95, '#ff7a2a', '#ffe08a');
    },
    whirring_cogwheel: function () {      // a brass cog turning, with a blur of motion round it
      glow(32, 32, 28, 'rgba(255,210,120,0.35)');
      path(function () { c.arc(32, 32, 26, -0.4, 1.2); }, null, 'rgba(255,230,170,0.55)', 2); path(function () { c.arc(32, 32, 26, 2.7, 4.3); }, null, 'rgba(255,230,170,0.55)', 2);
      c.save(); c.translate(32, 32); c.rotate(0.2);
      for (let i = 0; i < 10; i++) { c.save(); c.rotate(i * TAU / 10); rr(-3.6, -22, 7.2, 8, 1.5, '#c9962a', INK, 1.6); c.restore(); }
      c.restore();
      circ(32, 32, 16, grad(16, 16, 48, 48, '#ffe27a', '#9a6a14'), INK, 2.2);
      circ(32, 32, 6, '#2a2018', INK, 1.6);
      for (let i = 0; i < 4; i++) { const a = i * TAU / 4 + 0.6; circ(32 + Math.cos(a) * 11, 32 + Math.sin(a) * 11, 1.6, '#6a4a10', null); }
    },
    codex_omens: function () {      // a tome with an open eye on its cover
      glow(32, 32, 30, 'rgba(180,140,255,0.45)');
      book('#2a2a6a', '#d9b04a');
      oval(33, 32, 11, 6.4, '#f0e8ff', INK, 1.6); circ(33, 32, 4.4, grad(29, 28, 37, 36, '#c8a0ff', '#5a2a9a'), INK, 1.2); circ(33, 32, 1.6, '#14121a', null);
      star(33, 19, 2.6, '#e8d0ff'); star(33, 45, 2.2, '#e8d0ff');
      star(8, 12, 2.4, '#e8d0ff');
    },
    ashen_codex: function () {      // a charred tome, embers rising from it
      glow(32, 36, 30, 'rgba(255,120,40,0.4)');
      book('#4a3a32', '#b8401e');
      flame(33, 34, 0.75, '#ff7a2a', '#ffe08a');
      circ(18, 8, 1.6, '#ffb060', null); circ(46, 5, 1.3, '#ffd080', null); circ(56, 14, 1.1, '#ff9040', null);
    },
    grimoire: function () {
      glow(32, 32, 30, 'rgba(200,150,255,0.5)');
      book('#5a2a9a', '#d9b04a');
      star(33, 32, 12, '#e8d0ff'); circ(33, 32, 5, grad(28, 27, 38, 37, '#ffffff', '#b080ff'), INK, 1.3); oval(33, 32, 1.2, 3.6, '#14121a', null);
      rr(48, 28, 8, 8, 1.5, '#d9b04a', INK, 1.5);
      star(8, 12, 2.6, '#e8d0ff'); star(57, 54, 2.2, '#e8d0ff');
    },
    // investments that grow with every stage carried
    whetstone_ages: function () {
      glow(20, 28, 24, 'rgba(255,160,70,0.45)');
      path(function () { c.moveTo(4, 42); c.quadraticCurveTo(28, 50, 50, 42); c.lineTo(50, 54); c.quadraticCurveTo(50, 57, 47, 57); c.lineTo(7, 57); c.quadraticCurveTo(4, 57, 4, 54); c.closePath(); }, grad(0, 42, 0, 57, '#8e96a2', '#4a505a'), INK, 2.2);
      poly([50, 42, 59, 34, 59, 46, 50, 55], grad(50, 34, 59, 55, '#6c7480', '#3a3f48'), INK, 2);
      path(function () { c.moveTo(4, 42); c.quadraticCurveTo(28, 50, 50, 42); c.lineTo(59, 34); c.quadraticCurveTo(37, 42, 13, 34); c.closePath(); }, grad(13, 34, 50, 48, '#d2d8e0', '#8e96a2'), INK, 2.2);
      path(function () { c.moveTo(16, 40); c.quadraticCurveTo(31, 46, 46, 40); }, null, 'rgba(255,255,255,0.6)', 1.4);
      circ(12, 51, 1.1, '#3a3f48', null); circ(40, 52, 1.3, '#3a3f48', null); circ(30, 54, 0.9, '#3a3f48', null);
      sword(16, 50, 52, 14, 2.9);
      line([24, 37, 13, 28], '#ffb347', 1.6); line([27, 35, 24, 22], '#ffb347', 1.6); line([22, 40, 8, 39], '#ffb347', 1.4);
      star(19, 31, 4.6, '#fff2a0'); star(11, 24, 2.6, '#ff9a3a'); star(26, 18, 2.4, '#ffb347'); star(6, 34, 2, '#ff9a3a');
    },
    drill_metronome: function () {
      glow(32, 34, 28, 'rgba(255,200,100,0.35)');
      rr(10, 52, 44, 8, 2, grad(10, 52, 54, 60, '#5a3420', '#2a160c'), INK, 2);
      poly([15, 53, 26, 9, 38, 9, 49, 53], grad(15, 9, 49, 53, '#7a4628', '#341c0e'), INK, 2.2);
      rr(24, 5, 16, 6, 2.5, grad(24, 5, 40, 11, '#8a5430', '#3e2210'), INK, 1.8);
      poly([23, 49, 29.5, 15, 34.5, 15, 41, 49], grad(23, 15, 41, 49, '#ffe08a', '#b07a14'), INK, 1.6);
      for (let i = 0; i < 5; i++) { const y = 20 + i * 5.6; line([30, y, 34, y], '#7a4a08', 1.2); }
      line([32, 47, 50, 12], INK, 3.6); line([32, 47, 50, 12], '#e8edf3', 1.6);
      c.save(); c.translate(44.6, 22.5); c.rotate(0.474); rr(-4.6, -3.4, 9.2, 6.8, 1.6, grad(-4, -3, 4, 3, '#ffe08a', '#a8700e'), INK, 1.6); c.restore();
      circ(32, 47, 2.6, '#d9b04a', INK, 1.4);
      path(function () { c.arc(32, 47, 38, -1.02, -0.78); }, null, '#fff0a0', 2);
      path(function () { c.arc(32, 47, 31, -0.98, -0.74); }, null, '#fff0a0', 2);
    },
    loaded_dice: function () {
      glow(32, 34, 28, 'rgba(230,90,200,0.4)');
      const die = function (x, y, rot, s, pips) {
        c.save(); c.translate(x, y); c.rotate(rot); c.scale(s, s);
        poly([-10, -10, -3, -17, 17, -17, 10, -10], '#fffaf0', INK, 1.8 / s);
        poly([10, -10, 17, -17, 17, 3, 10, 10], '#c9b88e', INK, 1.8 / s);
        rr(-10, -10, 20, 20, 2.5, grad(-10, -10, 10, 10, '#fbf4e0', '#d8c79c'), INK, 2 / s);
        pips(); c.restore();
      };
      die(40.5, 24.5, 0.35, 0.85, function () {
        [[-5, -5], [5, -5], [0, 0], [-5, 5], [5, 5]].forEach(function (p) { circ(p[0], p[1], 2.4, '#d8202e', null); });
        oval(1, -13.5, 2.4, 1.4, '#d8202e', null); oval(6, -13.5, 2.4, 1.4, '#d8202e', null);
        oval(13.5, -3.5, 1.3, 2.3, '#d8202e', null);
      });
      die(24, 40, -0.18, 1.05, function () {
        [[-5, -6], [5, -6], [-5, 0], [5, 0], [-5, 6], [5, 6]].forEach(function (p) { circ(p[0], p[1], 2.2, '#1c1a22', null); });
        oval(3.5, -13.5, 3, 1.7, '#d8202e', null);
        oval(12.2, 1, 1.2, 2.1, '#1c1a22', null); oval(14.8, -8, 1.2, 2.1, '#1c1a22', null);
      });
      star(52, 46, 3.6, '#fff6c0'); star(10, 14, 2.4, '#fff6c0');
    },
    cutthroat_razor: function () {
      glow(38, 26, 24, 'rgba(230,50,60,0.4)');
      c.save(); c.translate(20, 34); c.rotate(1.75);
      rr(-4, -4.6, 29, 9.2, 4.6, grad(0, -4.6, 0, 4.6, '#fbf6e8', '#bfae86'), INK, 2);
      line([3, 0, 22, 0], 'rgba(120,100,60,0.45)', 1.2); circ(22.5, 0, 1.6, '#d9b04a', INK, 1);
      c.restore();
      c.save(); c.translate(20, 34); c.rotate(-0.35);
      path(function () { c.moveTo(-3, -3); c.lineTo(7, -4); c.quadraticCurveTo(20, -7.5, 32, -7); c.quadraticCurveTo(37, -6.8, 37, -1); c.quadraticCurveTo(37, 5.6, 32, 5.6); c.lineTo(9, 5.6); c.quadraticCurveTo(7, 3, 5, 2.6); c.lineTo(-3, 2.4); c.closePath(); }, grad(0, -8, 0, 6, '#ffffff', '#8d97a6'), INK, 2);
      path(function () { c.moveTo(8, -2.6); c.quadraticCurveTo(20, -5.8, 33, -5.4); }, null, 'rgba(60,70,90,0.45)', 1.4);
      line([9, 1.6, 34, 1.2], 'rgba(255,255,255,0.8)', 1.2);
      line([9, 5.4, 33, 5.4], '#e0202e', 2.2);
      c.restore();
      circ(20, 34, 2.3, '#d9b04a', INK, 1.2);
      path(function () { c.moveTo(46.2, 30.2); c.lineTo(48.4, 29.8); c.bezierCurveTo(48.6, 33, 50.6, 35, 50.6, 37); c.bezierCurveTo(50.6, 39, 49.2, 40.4, 47.4, 40.4); c.bezierCurveTo(45.6, 40.4, 44.2, 39, 44.2, 37); c.bezierCurveTo(44.2, 35, 46.2, 33, 46.2, 30.2); c.closePath(); }, grad(44, 30, 51, 40, '#ff5a5a', '#a0101c'), INK, 1.2);
      star(26, 24, 3, '#ffffff');
    },
    sapper_auger: function () {
      glow(32, 44, 24, 'rgba(255,220,150,0.35)');
      poly([4, 50, 12, 43, 60, 43, 52, 50], grad(4, 43, 60, 50, '#c9d0da', '#7b8592'), INK, 2);
      poly([52, 50, 60, 43, 60, 50, 52, 57], '#4e5662', INK, 1.8);
      rr(4, 50, 48, 7, 1, grad(0, 50, 0, 57, '#8d97a6', '#4a505c'), INK, 2);
      oval(32, 46.6, 10, 3.2, 'rgba(30,34,42,0.5)', null); oval(32, 46.6, 4.4, 1.7, '#14121a', null);
      circ(10, 53.5, 1.3, '#2e333c', null); circ(46, 53.5, 1.3, '#2e333c', null);
      poly([28, 19, 36, 19, 36, 39, 32, 47, 28, 39], grad(28, 0, 36, 0, '#e8edf3', '#6c7684'), INK, 1.8);
      for (let i = 0; i < 5; i++) { const y = 20 + i * 4.2; line([28.6, y + 3, 35.4, y], '#3a404c', 1.6); }
      rr(29.4, 13, 5.2, 7, 1, grad(29, 0, 35, 0, '#c9ced6', '#5a606c'), INK, 1.6);
      rr(6, 6, 52, 9, 4.5, grad(0, 6, 0, 15, '#d49a5a', '#7a4a24'), INK, 2.2);
      line([10, 8.6, 54, 8.6], 'rgba(255,235,200,0.5)', 1.2);
      rr(26.5, 4, 11, 13, 2, grad(26, 4, 38, 17, '#c9ced6', '#5a606c'), INK, 1.8);
      const curl = function (f) { path(f, null, INK, 3.4); path(f, null, '#eef2f7', 1.6); };
      curl(function () { c.moveTo(37, 46.5); c.quadraticCurveTo(46, 47, 48, 41); c.quadraticCurveTo(49, 35, 44, 35.5); c.quadraticCurveTo(41, 37, 43.5, 39.5); });
      curl(function () { c.moveTo(26, 47); c.quadraticCurveTo(20, 48, 19, 44.5); c.quadraticCurveTo(19, 42, 21.5, 42.5); });
      curl(function () { c.moveTo(50, 46.5); c.quadraticCurveTo(54, 44, 56, 46); });
    },
    leech_jar: function () {
      glow(32, 38, 28, 'rgba(220,40,50,0.5)');
      const jar = function () { c.moveTo(15, 22); c.lineTo(49, 22); c.quadraticCurveTo(54, 24, 54, 32); c.lineTo(54, 50); c.quadraticCurveTo(54, 58, 46, 58); c.lineTo(18, 58); c.quadraticCurveTo(10, 58, 10, 50); c.lineTo(10, 32); c.quadraticCurveTo(10, 24, 15, 22); c.closePath(); };
      path(jar, 'rgba(200,225,235,0.28)', null);
      c.save(); c.beginPath(); jar(); c.clip();
      c.fillStyle = grad(0, 30, 0, 58, '#b01822', '#3e060c'); c.fillRect(8, 31, 48, 30);
      c.fillStyle = 'rgba(255,150,150,0.35)'; c.fillRect(8, 31, 48, 1.6);
      const leech = function (x0, y0, cx, cy, x1, y1) {
        const q = function () { c.moveTo(x0, y0); c.quadraticCurveTo(cx, cy, x1, y1); };
        path(q, null, INK, 7.4); path(q, null, '#22301e', 5.2);
        path(function () { c.moveTo(x0 + 0.4, y0 - 1.4); c.quadraticCurveTo(cx + 0.4, cy - 1.4, x1 + 0.4, y1 - 1.4); }, null, 'rgba(120,180,100,0.6)', 1.2);
      };
      leech(18, 46, 26, 54, 36, 48); leech(32, 38, 44, 34, 46, 46);
      circ(40, 54, 1.2, 'rgba(255,190,190,0.5)', null); circ(22, 37, 1, 'rgba(255,190,190,0.5)', null);
      c.restore();
      path(jar, null, INK, 2.2);
      line([14.5, 30, 14.5, 50], 'rgba(255,255,255,0.7)', 1.8);
      path(function () { c.moveTo(12, 22); c.quadraticCurveTo(32, 6, 52, 22); c.lineTo(54, 27); c.quadraticCurveTo(50, 25, 47, 28); c.quadraticCurveTo(43, 25, 39, 28); c.quadraticCurveTo(35, 25, 31, 28); c.quadraticCurveTo(27, 25, 23, 28); c.quadraticCurveTo(19, 25, 15, 28); c.quadraticCurveTo(12, 25, 10, 27); c.closePath(); }, grad(0, 10, 0, 28, '#efe2c0', '#a8905e'), INK, 2);
      line([11.5, 22.5, 52.5, 22.5], INK, 3.4); line([11.5, 22.5, 52.5, 22.5], '#a0522d', 1.8);
      path(function () { c.moveTo(42, 22.5); c.quadraticCurveTo(37, 16, 35, 20.5); c.quadraticCurveTo(37, 24, 42, 22.5); c.quadraticCurveTo(47, 16, 49, 20.5); c.quadraticCurveTo(47, 24, 42, 22.5); }, null, '#a0522d', 1.6);
    },
    crownbreaker: function () {     // the Ember Maul: a war hammer that strikes so hard the ground smoulders
      glow(30, 44, 24, 'rgba(255,120,40,0.5)');
      flame(30, 50, 0.7, '#ff6a2a', '#ffe08a');
      line([26, 21, 55.8, 6.9], INK, 6.4); line([26, 21, 55.8, 6.9], '#a8763c', 3.8);
      line([48, 10.6, 55.8, 6.9], INK, 7); line([48, 10.6, 55.8, 6.9], '#5a2e14', 4.4);
      c.save(); c.translate(26, 21); c.rotate(1.13);
      rr(-13, -8, 26, 16, 2.5, grad(-13, -8, 13, 8, '#ffd890', '#b8401a'), INK, 2.2);
      rr(-13.5, -8.8, 4, 17.6, 1, '#5a2414', INK, 1.4); rr(9.5, -8.8, 4, 17.6, 1, '#5a2414', INK, 1.4);
      c.restore();
      star(31, 36, 5.5, '#fff6c0');
      line([20, 37, 14, 35], '#ffd080', 2); line([41, 33, 47, 30], '#ffd080', 2);
      circ(18, 46, 1.8, '#ff8a3a', INK, 0.8); circ(44, 44, 1.6, '#ffb050', INK, 0.8); circ(22, 56, 1.3, '#ff6a2a', null); circ(40, 55, 1.2, '#ffd070', null);
    },
    giant_harpoon: function () {
      glow(44, 20, 22, 'rgba(150,200,240,0.4)');
      [[44, 53, 14, 5.4], [44, 49.5, 12.5, 4.8], [44, 46.5, 11, 4.2]].forEach(function (o) { oval(o[0], o[1], o[2], o[3], null, INK, 4.6); oval(o[0], o[1], o[2], o[3], null, '#d8b46a', 2.4); });
      path(function () { c.moveTo(33, 46); c.quadraticCurveTo(25, 42, 28, 36); }, null, INK, 4.6); path(function () { c.moveTo(33, 46); c.quadraticCurveTo(25, 42, 28, 36); }, null, '#d8b46a', 2.4);
      line([8, 56, 36, 28], INK, 6.6); line([8, 56, 36, 28], '#8a5a30', 4);
      line([25.6, 35.6, 29.6, 39.6], INK, 2.4); line([27.6, 33.6, 31.6, 37.6], INK, 2.4);
      c.save(); c.translate(36, 28); c.rotate(-0.785);
      poly([30, 0, 15, -5.5, 3, -13, 8, -3.6, -8, -3.2, -8, 3.2, 8, 3.6, 3, 13, 15, 5.5], grad(0, -13, 0, 13, '#e8edf3', '#5a606c'), INK, 2);
      line([4, 0, 26, 0], 'rgba(40,46,56,0.5)', 1.3);
      rr(-8.5, -3.8, 5, 7.6, 1.2, '#4a505c', INK, 1.3);
      c.restore();
      star(50, 13, 3, '#ffffff');
    },
    reaper_glass: function () {
      glow(32, 34, 28, 'rgba(210,40,60,0.45)');
      line([11, 58, 53, 8], INK, 5); line([11, 58, 53, 8], '#4a3020', 2.8);
      path(function () { c.moveTo(55, 6); c.quadraticCurveTo(30, -3, 6, 19); c.quadraticCurveTo(30, 5, 51, 13); c.closePath(); }, grad(6, 2, 55, 16, '#f4f7fa', '#6c7684'), INK, 2);
      rr(17, 21, 4.4, 33, 1.5, grad(17, 0, 21.4, 0, '#6a4428', '#2e1a0e'), INK, 1.6); rr(42.6, 21, 4.4, 33, 1.5, grad(42.6, 0, 47, 0, '#6a4428', '#2e1a0e'), INK, 1.6);
      const glass = function () { c.moveTo(22, 22); c.lineTo(42, 22); c.quadraticCurveTo(42, 33, 34, 38); c.quadraticCurveTo(42, 43, 42, 54); c.lineTo(22, 54); c.quadraticCurveTo(22, 43, 30, 38); c.quadraticCurveTo(22, 33, 22, 22); c.closePath(); };
      path(glass, 'rgba(200,225,235,0.28)', null);
      c.save(); c.beginPath(); glass(); c.clip();
      c.fillStyle = '#e0463c'; c.fillRect(20, 33, 24, 6);
      path(function () { c.moveTo(18, 55); c.lineTo(18, 50); c.quadraticCurveTo(24, 43, 32, 42); c.quadraticCurveTo(40, 43, 46, 50); c.lineTo(46, 55); c.closePath(); }, grad(0, 42, 0, 54, '#ff5a4a', '#9a1420'), null);
      line([32, 37, 32, 46], '#ff6a5a', 1.4);
      c.restore();
      path(glass, null, INK, 2.2);
      line([25, 25, 25, 31], 'rgba(255,255,255,0.7)', 1.6);
      rr(13, 17, 38, 6, 2, grad(0, 17, 0, 23, '#6a4428', '#2e1a0e'), INK, 2); rr(13, 53, 38, 6, 2, grad(0, 53, 0, 59, '#6a4428', '#2e1a0e'), INK, 2);
    },
    trapper_jaws: function () {
      glow(32, 30, 28, 'rgba(230,120,60,0.35)');
      line([56, 33, 56, 53], INK, 2.4);
      oval(56, 37.5, 2.4, 3.8, null, INK, 3.2); oval(56, 37.5, 2.4, 3.8, null, '#8a929e', 1.6);
      rr(54.4, 41.4, 3.2, 6.4, 1.4, '#8a929e', INK, 1.4);
      oval(56, 51, 2.4, 3.8, null, INK, 3.2); oval(56, 51, 2.4, 3.8, null, '#8a929e', 1.6);
      circ(56, 57, 2.8, null, INK, 3); circ(56, 57, 2.8, null, '#8a929e', 1.4);
      both2(function (s) { const f = function () { c.moveTo(32 - s * 18, 27.5); c.lineTo(32 - s * 24, 26); c.quadraticCurveTo(32 - s * 27.5, 30, 32 - s * 24, 34); c.lineTo(32 - s * 18, 32.5); }; path(f, null, INK, 5.4); path(f, null, '#7b8592', 3); });
      rr(13, 27.5, 38, 5, 2, '#4a505c', INK, 1.6);
      oval(32, 30, 19, 10, null, INK, 7.6); oval(32, 30, 19, 10, null, grad(13, 20, 51, 40, '#a8b0bc', '#5a606c'), 4.8);
      oval(32, 30, 8, 4.2, grad(24, 26, 40, 34, '#ffe08a', '#a8700e'), INK, 1.6); circ(32, 30, 1.3, '#5a3a08', null);
      const tooth = function (a) { const x = 32 + Math.cos(a) * 19, y = 30 + Math.sin(a) * 10; poly([x - 3, y + 0.6, x, y - 8, x + 3, y + 0.6], grad(x, y - 8, x, y, '#f4f7fa', '#9aa3ae'), INK, 1.3); };
      [-2.6, -2.05, -1.57, -1.09, -0.54].forEach(tooth); [0.54, 1.09, 1.57, 2.05, 2.6].forEach(tooth);
      rr(10, 26, 6, 8, 1.6, '#5a606c', INK, 1.4); rr(48, 26, 6, 8, 1.6, '#5a606c', INK, 1.4);
      circ(22, 38, 1.2, '#b0582c', null); circ(44, 21.5, 1, '#b0582c', null); circ(40, 39, 0.9, '#b0582c', null);
    },
    fletcher_quiver: function () {
      glow(42, 18, 22, 'rgba(110,230,120,0.45)');
      c.save(); c.translate(14, 58); c.rotate(-0.98);
      [[-6, -0.16], [-2, -0.05], [2, 0.06], [6, 0.17]].forEach(function (s, i) {
        c.save(); c.translate(32, s[0]); c.rotate(s[1]);
        line([0, 0, 23, 0], INK, 3.2); line([0, 0, 23, 0], '#d8b878', 1.6);
        poly([11, 0, 14, -4.6, 22, -4.6, 20, 0], i % 2 ? '#ffffff' : '#5ae04a', INK, 1.2);
        poly([11, 0, 14, 4.6, 22, 4.6, 20, 0], i % 2 ? '#5ae04a' : '#ffffff', INK, 1.2);
        rr(22, -1.5, 2.6, 3, 0.8, '#3a2a1a', INK, 0.8);
        c.restore();
      });
      rr(0, -8.5, 36, 17, 6, grad(0, -8.5, 0, 8.5, '#c07a44', '#5e3418'), INK, 2.2);
      rr(31, -9.6, 5, 19.2, 2, grad(0, -9.6, 0, 9.6, '#8a5226', '#3e2210'), INK, 1.8);
      rr(7, -9, 3.6, 18, 1, '#4a2810', INK, 1.2); rr(22, -9, 3.6, 18, 1, '#4a2810', INK, 1.2);
      line([11, -4.5, 21, -4.5], 'rgba(255,220,170,0.45)', 1.4);
      path(function () { c.moveTo(8.8, 8); c.quadraticCurveTo(16, 17, 23.8, 8); }, null, INK, 3.6); path(function () { c.moveTo(8.8, 8); c.quadraticCurveTo(16, 17, 23.8, 8); }, null, '#7a4420', 2);
      c.restore();
    },
    duelist_gauntlet: function () {
      glow(32, 30, 27, 'rgba(150,190,255,0.4)');
      // the flared cuff with its gilt rim
      path(function () { c.moveTo(21.5, 43.5); c.lineTo(42.5, 43.5); c.lineTo(47, 56.5); c.quadraticCurveTo(32, 59.5, 17, 56.5); c.closePath(); }, grad(17, 43, 47, 59, '#e8edf3', '#55606e'), INK, 2.2);
      path(function () { c.moveTo(20.4, 47.5); c.quadraticCurveTo(32, 49.5, 43.6, 47.5); }, null, INK, 1.3);
      path(function () { c.moveTo(17, 56.5); c.quadraticCurveTo(32, 59.5, 47, 56.5); }, null, INK, 4.4);
      path(function () { c.moveTo(17, 56.5); c.quadraticCurveTo(32, 59.5, 47, 56.5); }, null, '#e8c060', 2.4);
      // the thumb and four plated fingers, then the plate over the back of the hand with its knuckle caps
      const finger = function (bx, by, tx, ty, w) {
        line([bx, by, tx, ty], INK, w + 2.4); line([bx, by, tx, ty], grad(tx - w / 2, 0, tx + w / 2, 0, '#f6f8fb', '#7b8592'), w);
        const L = Math.hypot(tx - bx, ty - by), px = -(ty - by) / L * (w / 2), py = (tx - bx) / L * (w / 2);
        for (const t of [0.45, 0.74]) { const mx = bx + (tx - bx) * t, my = by + (ty - by) * t; line([mx - px, my - py, mx + px, my + py], 'rgba(20,18,26,0.75)', 1.1); }
      };
      finger(22.5, 40, 12.5, 30.5, 5.4);
      finger(24, 31, 21.5, 14.5, 5.2); finger(30, 30, 29.5, 11, 5.4); finger(36, 30, 37.5, 13, 5.2); finger(41.5, 32, 45, 19, 4.8);
      path(function () { c.moveTo(19.5, 31.5); c.quadraticCurveTo(32, 26, 45, 32); c.quadraticCurveTo(45.5, 39, 43, 44.5); c.lineTo(21, 44.5); c.quadraticCurveTo(18.5, 39, 19.5, 31.5); c.closePath(); }, grad(19, 27, 45, 45, '#eef2f7', '#646d7b'), INK, 2.2);
      for (const k of [[24.2, 31.4], [30, 29.6], [36, 29.8], [41.4, 31.8]]) circ(k[0], k[1], 2.5, grad(k[0] - 2, k[1] - 2, k[0] + 2, k[1] + 2, '#ffffff', '#8d97a6'), INK, 1.2);
      path(function () { c.moveTo(22.5, 35.5); c.quadraticCurveTo(24.5, 39, 23, 42.5); }, null, 'rgba(255,255,255,0.6)', 1.5);
      line([32, 35, 32, 42.5], 'rgba(40,50,70,0.35)', 1);
    },
    chronicler_quill: function () {      // a chronicle's page, the tally of the slain begun on it, and the quill that keeps it
      glow(42, 20, 24, 'rgba(255,214,120,0.45)');
      paper([7, 38, 50, 33, 57, 55, 12, 59], '#c9b180');
      line([15, 45, 30, 43.3], '#5a4630', 1.6); line([16, 50, 40, 47.4], '#5a4630', 1.6); line([17, 55, 27, 54], '#5a4630', 1.6);
      [0, 1, 2, 3].forEach(function (i) { line([40 + i * 3, 50.6 - i * 0.35, 41 + i * 3, 55.6 - i * 0.35], '#8a2a1e', 1.5); });      // tally strokes, in red
      line([38.6, 54.6, 51.6, 50.2], '#8a2a1e', 1.5);
      path(function () { c.moveTo(29, 40); c.bezierCurveTo(22, 27, 34, 10, 56, 5); c.bezierCurveTo(59, 20, 49, 35, 33, 41); c.closePath(); }, grad(26, 40, 58, 6, '#c9d2de', '#ffffff'), INK, 2);
      path(function () { c.moveTo(29, 40); c.bezierCurveTo(22, 27, 34, 10, 56, 5); c.quadraticCurveTo(44, 19, 31, 39.5); c.closePath(); }, 'rgba(120,140,170,0.42)', null);
      [[36, 31.5, 29.5, 27], [41, 25, 34.5, 19.5], [46, 18.5, 41, 13.5], [38.5, 29, 45.5, 30], [43.5, 22.5, 51, 22.5], [48.5, 16, 55, 14.5]].forEach(function (b) { line(b, 'rgba(70,84,110,0.55)', 1); });
      line([20, 50, 56, 5], INK, 3.2); line([20, 50, 56, 5], '#f1e3bd', 1.5);
      poly([17.6, 53, 20.6, 46.2, 24.4, 49.2], '#3a3f4a', INK, 1.4);
      circ(15.4, 55.4, 1.7, '#1a1c24', null);
      star(52, 30, 4.4, '#fff2a0'); star(12, 22, 3, '#ffd27a'); star(21, 13, 2, '#ffd27a');
    },
    summoner_censer: function () {      // the Phalanx Censer: a spear and a halberd crossed behind it, its smoke rising between them
      glow(32, 20, 26, 'rgba(255,190,110,0.5)');
      line([10, 58, 54, 6], INK, 4.4); line([10, 58, 54, 6], '#9a6a3a', 2.4);                                     // the spear
      poly([57.5, 2, 56, 8.6, 50, 10.8, 51.2, 4.6], grad(50, 11, 57, 2, '#8a919d', '#e8edf4'), INK, 1.6);
      line([54, 58, 12, 8], INK, 4.4); line([54, 58, 12, 8], '#9a6a3a', 2.4);                                     // the halberd
      poly([8.6, 4, 13.4, 5.6, 14, 10.4, 9.6, 9], grad(14, 10, 9, 4, '#8a919d', '#e8edf4'), INK, 1.5);
      poly([16.8, 13.6, 25.4, 9, 19.6, 16.9], '#aab1bd', INK, 1.5);
      path(function () { c.moveTo(15, 11.6); c.lineTo(5.6, 15.4); c.quadraticCurveTo(7.6, 25, 15.2, 27.6); c.lineTo(21, 18.7); c.closePath(); }, grad(6, 16, 20, 24, '#eef2f8', '#7c8490'), INK, 1.8);
      path(function () { c.moveTo(7.6, 16.6); c.quadraticCurveTo(9.2, 23, 14.4, 25.2); }, null, 'rgba(255,255,255,0.75)', 1);
      path(function () { c.moveTo(32, 20); c.quadraticCurveTo(26, 15.5, 32, 11); c.quadraticCurveTo(37, 7.5, 32.5, 3); }, null, 'rgba(60,40,20,0.5)', 3.6);      // the smoke
      path(function () { c.moveTo(32, 20); c.quadraticCurveTo(26, 15.5, 32, 11); c.quadraticCurveTo(37, 7.5, 32.5, 3); }, null, 'rgba(255,236,200,0.95)', 2);
      path(function () { c.moveTo(38, 22); c.quadraticCurveTo(42, 18, 39.5, 14.5); }, null, 'rgba(255,236,200,0.75)', 1.6);
      path(function () { c.moveTo(26, 22); c.quadraticCurveTo(22.5, 18.5, 25, 15.5); }, null, 'rgba(255,236,200,0.75)', 1.6);
      path(function () { c.moveTo(16, 38); c.quadraticCurveTo(16, 56, 32, 56); c.quadraticCurveTo(48, 56, 48, 38); c.closePath(); }, grad(16, 38, 48, 56, '#ffe08a', '#a8700e'), INK, 2.2);
      rr(26.5, 55, 11, 4, 1.5, '#a8700e', INK, 1.6);
      path(function () { c.moveTo(19, 38.5); c.quadraticCurveTo(19, 24, 32, 24); c.quadraticCurveTo(45, 24, 45, 38.5); c.closePath(); }, grad(19, 24, 45, 38, '#fff0b0', '#c08a1c'), INK, 2);
      circ(26, 33, 1.4, '#3a2208', null); circ(32, 30, 1.4, '#3a2208', null); circ(38, 33, 1.4, '#3a2208', null); circ(32, 35.6, 1.2, '#3a2208', null);
      rr(15, 37, 34, 4.4, 2, grad(0, 37, 0, 41.4, '#e8b040', '#8a5a10'), INK, 1.8);
      circ(32, 23, 2.6, '#ffe08a', INK, 1.4);
    },
    herbal_mortar: function () {
      glow(32, 30, 28, 'rgba(130,230,110,0.4)');
      path(function () { c.moveTo(11, 30); c.bezierCurveTo(11, 46, 19, 52, 24, 52); c.lineTo(22, 57); c.lineTo(42, 57); c.lineTo(40, 52); c.bezierCurveTo(45, 52, 53, 46, 53, 30); c.closePath(); }, grad(11, 30, 53, 57, '#c8c2b4', '#5e584e'), INK, 2.2);
      oval(32, 30, 21, 6.5, grad(11, 24, 53, 36, '#dcd6c8', '#8e887a'), INK, 2);
      oval(32, 30.6, 16.5, 4.4, '#3e3a32', null); oval(32, 31.6, 13, 2.8, '#4f9a3a', null);
      line([37, 31, 55, 7], INK, 7.6); line([37, 31, 55, 7], '#e2c48a', 5);
      line([45, 21, 53, 10], 'rgba(255,255,255,0.45)', 1.4);
      path(function () { c.ellipse(32, 30, 21, 6.5, 0, 0, Math.PI); c.ellipse(32, 30.6, 16.5, 4.4, 0, Math.PI, 0, true); c.closePath(); }, grad(11, 30, 53, 37, '#dcd6c8', '#8e887a'), INK, 1.6);
      line([24, 30, 15, 9], '#3f7a2e', 1.8);
      [[21.5, 24, -0.6], [18, 21, 2.4], [19.5, 16, -0.5], [16, 13, 2.6], [16, 9, -1.2]].forEach(function (l) { oval(l[0], l[1], 3.6, 1.8, grad(l[0] - 3, l[1] - 2, l[0] + 3, l[1] + 2, '#a8f070', '#3f9a2e'), INK, 1.1, l[2]); });
      path(function () { c.moveTo(16, 33); c.quadraticCurveTo(14, 42, 7, 45); c.quadraticCurveTo(9, 36, 16, 33); }, grad(7, 33, 16, 45, '#8ae05a', '#2f8a2a'), INK, 1.6);
      path(function () { c.moveTo(44, 34); c.quadraticCurveTo(52, 36, 54, 44); c.quadraticCurveTo(46, 42, 44, 34); }, grad(44, 34, 54, 44, '#8ae05a', '#2f8a2a'), INK, 1.6);
      oval(28, 30.5, 3, 1.4, '#8ae05a', INK, 1, 0.3); oval(36, 31, 2.6, 1.3, '#6fbf4a', INK, 1, -0.4);
    },
    clockwork_heart: function () {
      glow(32, 36, 28, 'rgba(120,180,255,0.4)');
      rr(30.5, 10, 3, 13, 1, '#9aa3ae', INK, 1.4);
      oval(26.5, 8, 5, 3.6, grad(21, 4.5, 32, 11.5, '#eef2f7', '#6c7684'), INK, 1.6); oval(37.5, 8, 5, 3.6, grad(32, 4.5, 43, 11.5, '#eef2f7', '#6c7684'), INK, 1.6); circ(32, 8.5, 2.4, '#c9ced6', INK, 1.3);
      const heart = function () { c.moveTo(32, 57); c.bezierCurveTo(4, 40, 6, 14, 20, 13); c.bezierCurveTo(27, 12.5, 31, 17, 32, 21); c.bezierCurveTo(33, 17, 37, 12.5, 44, 13); c.bezierCurveTo(58, 14, 60, 40, 32, 57); c.closePath(); };
      path(heart, grad(10, 13, 54, 57, '#ffe08a', '#a8700e'), INK, 2.4);
      const gear = function (x, y, r, n, ph, a, b) {
        path(function () {
          for (let i = 0; i < n; i++) {
            const t = ph + i * TAU / n, s = TAU / n;
            [[t - s * 0.3, r - 2.4], [t - s * 0.15, r], [t + s * 0.15, r], [t + s * 0.3, r - 2.4]].forEach(function (p, j) { const px = x + Math.cos(p[0]) * p[1], py = y + Math.sin(p[0]) * p[1]; if (i === 0 && j === 0) c.moveTo(px, py); else c.lineTo(px, py); });
          }
          c.closePath();
        }, grad(x - r, y - r, x + r, y + r, a, b), INK, 1.4);
        circ(x, y, r * 0.34, b, INK, 1.2);
      };
      gear(26, 33, 10, 10, 0, '#eef2f7', '#6c7684');
      gear(39, 41.5, 7, 8, 0.2, '#f0a070', '#9a4a1c');
      gear(39, 25.5, 5, 7, 0.1, '#eef2f7', '#6c7684');
      path(function () { c.moveTo(13, 27); c.quadraticCurveTo(13, 18, 19, 16.5); }, null, 'rgba(255,255,255,0.6)', 1.8);
      glow(52, 13, 10, 'rgba(140,200,255,0.8)'); star(52, 13, 5.5, '#eaf6ff'); star(52, 13, 2.4, '#ffffff');
      star(10, 48, 2.6, '#cfe6ff');
    },
    plague_brazier: function () {
      glow(24, 22, 22, 'rgba(120,240,90,0.55)'); glow(41, 20, 22, 'rgba(255,150,50,0.5)');
      oval(32, 51, 16, 3.2, null, INK, 3.2); oval(32, 51, 16, 3.2, null, '#5a606c', 1.6);
      line([19, 40, 9, 59], INK, 4.6); line([19, 40, 9, 59], '#5a606c', 2.4);
      line([45, 40, 55, 59], INK, 4.6); line([45, 40, 55, 59], '#5a606c', 2.4);
      line([32, 43, 32, 61], INK, 4.6); line([32, 43, 32, 61], '#6c7684', 2.4);
      oval(32, 31, 23, 4.6, '#2a1410', INK, 2);
      flame(14, 30, 0.7, '#ff7a2a', '#ffe08a'); flame(50, 29, 0.75, '#5ad03a', '#d8ff9a');
      flame(41, 22, 1.45, '#ff7a2a', '#ffe08a'); flame(23, 24, 1.35, '#5ad03a', '#d8ff9a');
      path(function () { c.moveTo(9, 31); c.bezierCurveTo(11, 46, 53, 46, 55, 31); c.ellipse(32, 31, 23, 4.6, 0, 0, Math.PI); c.closePath(); }, grad(0, 31, 0, 44, '#7b8592', '#2e333c'), INK, 2.2);
      path(function () { c.ellipse(32, 31, 23, 4.6, 0, 0, Math.PI); }, null, '#9aa3ae', 1.4);
      circ(18, 38, 1.3, '#2e333c', null); circ(32, 40.5, 1.3, '#2e333c', null); circ(46, 38, 1.3, '#2e333c', null);
      circ(19, 9, 1.4, '#b8ff8a', null); circ(28, 4, 1, '#b8ff8a', null); star(48, 7, 2, '#ffd27a'); star(54, 14, 1.6, '#ffd27a');
    },

    quartermaster_keys: function () {  // Avenger's Dagger: a long knife with a red ribbon bound at its hilt
      glow(34, 34, 27, 'rgba(230,60,60,0.3)');
      const tail = function (pts, w) { path(function () { c.moveTo(pts[0], pts[1]); c.bezierCurveTo(pts[2], pts[3], pts[4], pts[5], pts[6], pts[7]); }, null, INK, w + 2.2); path(function () { c.moveTo(pts[0], pts[1]); c.bezierCurveTo(pts[2], pts[3], pts[4], pts[5], pts[6], pts[7]); }, null, '#c8202c', w); };
      tail([27, 30, 18, 34, 22, 44, 10, 52], 3.6); tail([27, 30, 26, 40, 32, 46, 24, 58], 3.2);
      c.save(); c.translate(32, 32); c.rotate(0.785);
      path(function () { c.moveTo(-3, -4.4); c.lineTo(20, -3); c.lineTo(28, 0); c.lineTo(20, 3); c.lineTo(-3, 4.4); c.closePath(); }, grad(0, -4.4, 0, 4.4, '#f6f9fc', '#7e8896'), INK, 1.7);
      line([-1, 0, 19, 0], 'rgba(60,70,84,0.55)', 1.2);
      rr(-22, -3.1, 16, 6.2, 2, grad(0, -3.1, 0, 3.1, '#5a3218', '#2a1208'), INK, 1.5);
      for (let i = 0; i < 4; i++) line([-19 + i * 3.6, -3, -17.4 + i * 3.6, 3], 'rgba(0,0,0,0.5)', 1);
      rr(-6.5, -9.5, 4.2, 19, 1.6, grad(-6.5, 0, -2.3, 0, '#f0d070', '#8a6010'), INK, 1.4);
      circ(-24, 0, 3.8, grad(-28, -4, -20, 4, '#f0d070', '#8a6010'), INK, 1.4);
      c.restore();
      oval(26.5, 29.5, 4, 2.6, '#c8202c', INK, 1.3, -0.6);
      path(function () { c.moveTo(51.5, 52); c.quadraticCurveTo(54.4, 56.4, 51.5, 57.6); c.quadraticCurveTo(48.6, 56.4, 51.5, 52); }, '#d81e2c', INK, 1.1);
    },

    recruiter_tankard: function () {   // Berserker's Horn: a drinking horn bound in iron, brimming red
      glow(34, 30, 27, 'rgba(220,60,50,0.32)');
      c.save(); c.translate(31, 36); c.rotate(-0.55);
      const horn = function () { c.moveTo(-27, 2); c.quadraticCurveTo(-6, -14, 21, -12); c.lineTo(21, 11); c.quadraticCurveTo(-2, 8, -27, 2); c.closePath(); };
      path(horn, grad(0, -14, 0, 11, '#f4e8c8', '#9a7a48'), INK, 2.2);
      c.save(); c.beginPath(); horn(); c.clip();
      c.fillStyle = 'rgba(255,255,255,0.3)'; c.fillRect(-27, -12, 48, 3);
      for (const x of [-12, 4]) { c.fillStyle = grad(x, 0, x + 4.4, 0, '#c8ced8', '#4a515d'); c.fillRect(x, -20, 4.4, 40); c.strokeStyle = INK; c.lineWidth = 1.2; c.strokeRect(x, -20, 4.4, 40); }
      c.restore();
      path(horn, null, INK, 2.2);
      oval(21, -0.5, 4.2, 11.5, grad(17, -12, 25, 11, '#d42030', '#5a0610'), INK, 2);
      path(function () { c.ellipse(21, -0.5, 4.2, 11.5, 0, Math.PI * 0.55, Math.PI * 1.45); }, null, '#c8ced8', 2.4);
      circ(-27, 2, 2.4, '#c8ced8', INK, 1.3);
      c.restore();
      path(function () { c.moveTo(46, 12); c.quadraticCurveTo(49.6, 17.6, 46, 19); c.quadraticCurveTo(42.4, 17.6, 46, 12); }, '#d81e2c', INK, 1.1);
    },
    long_road_banner: function () {
      glow(36, 20, 26, 'rgba(255,180,100,0.35)');
      oval(28, 59.5, 22, 3.6, '#4a3a2a', null);
      line([14, 8, 14, 60], INK, 5.4); line([14, 8, 14, 60], '#a87a48', 2.6);
      poly([14, 2.5, 17, 8, 14, 10.5, 11, 8], '#ffe680', INK, 1.5);
      path(function () { c.moveTo(15.5, 11); c.bezierCurveTo(30, 5, 40, 17, 60, 12); c.lineTo(48.5, 21.5); c.lineTo(58, 31); c.bezierCurveTo(40, 32, 30, 23, 15.5, 29); c.closePath(); }, grad(15, 8, 60, 32, '#f6b860', '#a04e16'), INK, 2.2);
      path(function () { c.moveTo(15.5, 20); c.bezierCurveTo(30, 14, 38, 24, 48, 21.5); }, null, '#fff0c8', 2.4);
      path(function () { c.moveTo(24, 60); c.lineTo(24, 46); c.quadraticCurveTo(24, 38, 33, 38); c.quadraticCurveTo(42, 38, 42, 46); c.lineTo(42, 60); c.closePath(); }, grad(24, 38, 42, 60, '#c8c4ba', '#6a665e'), INK, 2.2);
      line([29, 45, 35, 49, 29, 53], '#4a4640', 2);
      line([20, 60, 21, 55], '#5aa83a', 1.4); line([45, 60, 46, 55.5], '#5aa83a', 1.4); line([47, 60, 49, 56.5], '#5aa83a', 1.4);
    },
    heralds_tabard: function () {
      const sh = function () { c.moveTo(20, 9); c.lineTo(27, 9); c.quadraticCurveTo(32, 15, 37, 9); c.lineTo(44, 9); c.lineTo(51, 16); c.lineTo(47, 20); c.lineTo(47, 55); c.lineTo(17, 55); c.lineTo(17, 20); c.lineTo(13, 16); c.closePath(); };
      path(sh, grad(13, 9, 51, 55, '#4a7ad8', '#1c3a8a'), null);
      c.save(); c.beginPath(); sh(); c.clip();
      c.fillStyle = grad(32, 9, 51, 32, '#ffe680', '#c98a14'); c.fillRect(32, 0, 32, 32);
      c.fillStyle = grad(0, 32, 32, 56, '#ffe680', '#c98a14'); c.fillRect(0, 32, 32, 32);
      c.restore();
      path(sh, null, INK, 2.2);
      for (let i = 0; i < 7; i++) line([19.5 + i * 4.2, 55, 19.5 + i * 4.2, 60], '#d9b04a', 1.6);
      circ(32, 32, 7.4, grad(25, 25, 39, 39, '#e8404a', '#8a1420'), INK, 1.8); star(32, 32, 4.6, '#fff6c0');
    },
    conq_levy: function () {
      for (let i = -1; i <= 1; i++) { const x = 32 + i * 13, t = i ? 8 : 4; line([x, 58, x, t + 12], INK, 4.6); line([x, 58, x, t + 12], '#a8763c', 2.4); poly([x, t, x + 4.4, t + 10, x, t + 13, x - 4.4, t + 10], grad(x - 4, t, x + 4, t + 13, '#eef2f7', '#7b8592'), INK, 1.5); }
      poly([33.5, 19, 46, 22.5, 33.5, 26], '#d8202e', INK, 1.3);
      c.save(); c.translate(32, 45); c.rotate(-0.2); crown(0, 0, 0.9); c.restore();
    },
    highway_map: function () {
      paper([9, 12, 55, 8, 57, 52, 7, 56], '#cdb688');
      line([24, 11, 22, 55], 'rgba(120,96,60,0.35)', 1.2); line([40, 9.6, 41, 54], 'rgba(120,96,60,0.35)', 1.2);
      c.save(); c.setLineDash([3, 2.6]); path(function () { c.moveTo(13, 47); c.bezierCurveTo(22, 39, 18, 28, 30, 30); c.bezierCurveTo(42, 32, 37, 19, 46, 17); }, null, '#7a1a22', 2); c.restore();
      line([44, 11, 52, 19], '#d8202e', 2.8); line([52, 11, 44, 19], '#d8202e', 2.8);
      sword(21, 49, 40, 33, 2.3);
      coin(50, 47, 5);
    },
    dark_lantern: function () {
      // the shutter stands open a hand's breadth, and the light goes out one way only
      poly([37, 27, 63, 13, 63, 55, 37, 43], grad(37, 0, 63, 0, 'rgba(255,226,130,0.85)', 'rgba(255,200,80,0)'), null);
      path(function () { c.arc(26, 14, 9, Math.PI * 0.95, Math.PI * 2.05); }, null, INK, 5); path(function () { c.arc(26, 14, 9, Math.PI * 0.95, Math.PI * 2.05); }, null, '#8a929e', 2.6);
      poly([15, 22, 20, 13, 32, 13, 37, 22], grad(15, 13, 37, 22, '#5a6270', '#2a2e38'), INK, 2);
      rr(22, 10, 8, 4, 1.4, '#3a404c', INK, 1.6);
      rr(14, 22, 24, 30, 2.5, grad(14, 0, 38, 0, '#4a5260', '#20242c'), INK, 2.2);
      rr(28, 25.5, 8, 23, 1.5, grad(28, 25, 36, 49, '#fff6c0', '#ffb030'), INK, 1.6);
      flame(32, 40, 0.62, '#ff9a2a', '#fff3b8', 0.95);
      rr(17, 25.5, 11.5, 23, 1.5, grad(17, 0, 29, 0, '#6a7382', '#363c48'), INK, 1.6);
      line([20, 30, 25.4, 30], 'rgba(10,12,16,0.7)', 1.5); line([20, 34, 25.4, 34], 'rgba(10,12,16,0.7)', 1.5); line([20, 40, 25.4, 40], 'rgba(10,12,16,0.7)', 1.5); line([20, 44, 25.4, 44], 'rgba(10,12,16,0.7)', 1.5);
      rr(11, 51, 30, 6, 2, grad(0, 51, 0, 57, '#5a6270', '#262a34'), INK, 2);
      line([16.5, 24.5, 16.5, 49], 'rgba(255,255,255,0.28)', 1.2);
    },
    poacher_snare: function () {
      glow(32, 38, 26, 'rgba(150,200,110,0.35)');
      // a bent sapling, a peg in the turf and a noose of cord between them
      oval(32, 56, 25, 5.5, grad(8, 50, 56, 62, '#6a8a44', '#34481f'), INK, 2);
      const bow = function () { c.moveTo(11, 56); c.bezierCurveTo(6, 30, 12, 7, 38, 9); };
      path(bow, null, INK, 7); path(bow, null, '#7a5230', 4.4); path(bow, null, 'rgba(255,220,170,0.3)', 1.2);
      poly([9, 27, 3, 21, 11, 21.5], '#7fae4a', INK, 1.4); poly([19, 13.5, 18, 5, 25, 10], '#96c45a', INK, 1.4);
      line([38, 9, 41, 22], INK, 4.4); line([38, 9, 41, 22], '#e0c890', 2.4);
      oval(41, 36, 11.5, 14, null, INK, 5.2, 0.12); oval(41, 36, 11.5, 14, null, '#e0c890', 2.9, 0.12);
      circ(41, 22, 3.4, '#c8a868', INK, 1.7); line([39, 21, 43, 23.4], 'rgba(70,46,20,0.8)', 1.1);
      line([48, 47, 53, 54], INK, 4.2); line([48, 47, 53, 54], '#e0c890', 2.2);
      poly([51, 45, 57, 46.4, 55, 59, 52.6, 59], grad(51, 45, 57, 59, '#a8743e', '#54341a'), INK, 1.8);
      for (const x of [20, 28, 37, 44]) line([x, 57, x - 1.6, 50.5], '#8fb858', 1.6);
    },
    miser_chest: function () {
      path(function () { c.moveTo(9, 30); c.lineTo(9, 22); c.quadraticCurveTo(9, 12, 20, 12); c.lineTo(44, 12); c.quadraticCurveTo(55, 12, 55, 22); c.lineTo(55, 30); c.closePath(); }, grad(9, 12, 55, 30, '#8a5a30', '#4e3018'), INK, 2.2);
      rr(9, 29, 46, 25, 2, grad(9, 29, 55, 54, '#7a4e28', '#3e2410'), INK, 2.2);
      rr(15, 12.5, 5, 41.5, 1, grad(15, 0, 20, 0, '#b3bac5', '#5a606c'), INK, 1.4); rr(44, 12.5, 5, 41.5, 1, grad(44, 0, 49, 0, '#b3bac5', '#5a606c'), INK, 1.4);
      rr(8, 27.5, 48, 4.5, 1, grad(0, 27, 0, 32, '#b3bac5', '#5a606c'), INK, 1.4);
      path(function () { c.arc(32, 33.5, 4.4, Math.PI, 0); }, null, INK, 3.8); path(function () { c.arc(32, 33.5, 4.4, Math.PI, 0); }, null, '#d8dde4', 1.8);
      rr(26, 33.5, 12, 10, 2, grad(26, 33, 38, 44, '#ffe680', '#a8760e'), INK, 1.6); circ(32, 37.4, 1.5, INK, null); line([32, 37.4, 32, 41], INK, 1.4);
      coin(14, 56, 5); coin(22, 59, 4.2); coin(51, 57, 4.6);
    },
    fence_token: function () {      // the Cairn of the Fallen: stones piled over the dead, a sword driven in beside them, a red scarf on its hilt
      oval(32, 57, 24, 4.2, 'rgba(0,0,0,0.3)', null);
      line([44, 50, 44, 18], INK, 6.2); line([44, 50, 44, 18], '#c9ced6', 3.2); line([43.1, 47, 43.1, 19.5], '#eef1f5', 1);
      line([37.5, 18, 50.5, 18], INK, 5.6); line([37.5, 18, 50.5, 18], '#d9b04a', 2.8);
      line([44, 17, 44, 9.5], INK, 5); line([44, 17, 44, 9.5], '#7a4a28', 2.6);
      circ(44, 7.8, 2.9, '#d9b04a', INK, 1.4);
      poly([47.6, 19.6, 51.6, 19.8, 54.2, 32.5, 51.8, 29.6, 49.8, 33.4, 48.6, 26], '#c0392b', INK, 1.3);
      const stone = function (x, y, rx, ry, rot) {
        oval(x, y, rx, ry, grad(x - rx, y - ry, x + rx * 0.6, y + ry, '#bcc1c8', '#4b5059'), INK, 2.1, rot);
        path(function () { c.ellipse(x - rx * 0.2, y - ry * 0.2, rx * 0.62, ry * 0.5, rot, Math.PI * 1.1, Math.PI * 1.7); }, null, 'rgba(255,255,255,0.4)', 1.2);
      };
      stone(20, 49.5, 12.5, 7.5, -0.08); stone(43, 50, 12, 7.2, 0.1);
      stone(30.5, 40.5, 12, 7, 0.04);
      stone(27, 31, 9, 6.2, -0.12);
      stone(29.5, 22.5, 6.2, 4.6, 0.12);
    },

    usurer_abacus: function () {       // Stalker's Cloak: a hooded cloak, and the eyes in the dark of the hood
      const cloak = function () { c.moveTo(32, 5); c.bezierCurveTo(45, 5, 49, 16, 46, 26); c.bezierCurveTo(52, 36, 56, 48, 59, 59); c.lineTo(5, 59); c.bezierCurveTo(8, 48, 12, 36, 18, 26); c.bezierCurveTo(15, 16, 19, 5, 32, 5); c.closePath(); };
      path(cloak, grad(5, 5, 59, 59, '#56664e', '#182016'), INK, 2.2);
      c.save(); c.beginPath(); cloak(); c.clip();
      for (const f of [[23, 35, 15, 59], [32, 37, 31, 59], [41, 35, 49, 59]]) { line(f, 'rgba(0,0,0,0.42)', 2.4); line([f[0] + 1.6, f[1] + 1, f[2] + 1.6, f[3]], 'rgba(160,180,150,0.18)', 1.2); }
      c.restore();
      path(function () { c.moveTo(32, 10.5); c.bezierCurveTo(42, 10.5, 44, 20, 42, 28); c.quadraticCurveTo(32, 33.5, 22, 28); c.bezierCurveTo(20, 20, 22, 10.5, 32, 10.5); c.closePath(); }, '#0a0c08', INK, 1.4);
      glow(27.2, 21.5, 5.5, 'rgba(255,214,110,0.75)'); glow(36.8, 21.5, 5.5, 'rgba(255,214,110,0.75)');
      oval(27.2, 21.5, 2.2, 1.05, '#fff0b0', null); oval(36.8, 21.5, 2.2, 1.05, '#fff0b0', null);
      circ(32, 34.5, 3.4, grad(29, 31, 35, 38, '#eef0f4', '#5a606c'), INK, 1.4);
    },
    pact_iron: function () { pact(function () { poly([22, 27, 42, 27, 39, 32, 36, 32, 36, 36, 41, 39, 23, 39, 28, 36, 28, 32, 25, 32], grad(22, 27, 42, 39, '#e8edf3', '#6c7684'), INK, 1.6); }); },
    pact_flesh: function () { pact(function () { path(function () { c.moveTo(32, 42); c.bezierCurveTo(17, 32, 22, 21, 32, 28); c.bezierCurveTo(42, 21, 47, 32, 32, 42); }, grad(20, 22, 44, 42, '#ff8a8a', '#a0141e'), INK, 1.6); line([28, 28.5, 26, 32], '#ffffff', 1.2); }); },
    pact_stone: function () { pact(function () { poly([25, 23, 39, 23, 33.4, 32, 39, 41, 25, 41, 30.6, 32], grad(25, 23, 39, 41, '#f1ead6', '#a89a78'), INK, 1.6); poly([28.4, 39.4, 35.6, 39.4, 32, 35], '#6a5a3c'); line([24, 23, 40, 23], INK, 2.6); line([24, 41, 40, 41], INK, 2.6); }); },
    pact_bone: function () { pact(function () { c.save(); c.translate(32, 32); c.rotate(-0.7); line([-9, 0, 9, 0], INK, 6.4); [[-10, -2.6], [-10, 2.6], [10, -2.6], [10, 2.6]].forEach(function (p) { circ(p[0], p[1], 3.3, '#f1ead6', INK, 1.5); }); line([-9.5, 0, 9.5, 0], '#f1ead6', 3.6); line([-7, -0.9, 6, -0.9], '#ffffff', 1); c.restore(); }); },
    pact_meek: function () { pact(function () { path(function () { c.moveTo(22, 40); c.lineTo(22, 34); c.quadraticCurveTo(22, 23, 32, 23); c.quadraticCurveTo(42, 23, 42, 34); c.lineTo(42, 40); }, 'rgba(241,234,214,0.25)', '#f1ead6', 2.4); line([26, 33, 38, 33], '#f1ead6', 1.8); line([32, 27, 32, 40], '#f1ead6', 1.8); }); },
    pact_hunted: function () { pact(function () { c.save(); c.translate(32, 32); c.rotate(-0.6); rr(-13, -4.6, 13, 9.2, 4.6, null, INK, 4.4); rr(0, -4.6, 13, 9.2, 4.6, null, INK, 4.4); rr(-13, -4.6, 13, 9.2, 4.6, null, '#e8edf3', 2.2); rr(0, -4.6, 13, 9.2, 4.6, null, '#aeb6c2', 2.2); c.restore(); }); },
    pact_hunger: function () { pact(function () { path(function () { c.moveTo(21, 31); c.lineTo(43, 31); c.quadraticCurveTo(42, 42, 32, 42); c.quadraticCurveTo(22, 42, 21, 31); }, grad(21, 31, 43, 42, '#f1ead6', '#a89a78'), INK, 1.6); oval(32, 31, 11, 2.8, '#2a1a22', INK, 1.3); line([28, 22, 28, 26], '#e8d0ff', 1.4); line([36, 22, 36, 26], '#e8d0ff', 1.4); line([32, 21, 32, 25], '#e8d0ff', 1.4); }); },
    pact_silence: function () { pact(function () { path(function () { c.moveTo(23, 23); c.lineTo(41, 23); c.quadraticCurveTo(42, 36, 32, 43); c.quadraticCurveTo(22, 36, 23, 23); }, grad(23, 23, 41, 43, '#c98a5a', '#7a3e1e'), INK, 1.6); line([33, 23, 30, 29, 34, 33, 31, 42], '#2a140a', 1.5); circ(27, 28, 1.6, '#5a2a12', null); circ(37, 35, 1.3, '#5a2a12', null); circ(36, 27, 1, '#e8a868', null); }); },
  };
  const RCOL = { boon: '#e3a94a', order: '#e3a94a', invest: '#62c46e', pact: '#b672ea' };
  function drawRelic(ctx, id, x, y, size, done) {
    const R = G.RELICS && G.RELICS[id], col = (R && RCOL[R.kind]) || '#e3a94a', px = sizeOf(ctx, size);
    pdone = !!done && !!R && R.kind === 'pact';
    c = ctx; c.save(); c.translate(x, y); c.scale(size / 64, size / 64);
    c.lineJoin = 'round'; c.lineCap = 'round';
    c.save(); tileClip(); c.clip();
    backdrop('#3c2a31', '#170f11', pdone ? RCOL.invest : col);
    if (RART[id]) setDown(px, RART[id]);
    c.restore();
    tileClip(); c.strokeStyle = 'rgba(0,0,0,0.55)'; c.lineWidth = 3; c.stroke(); c.strokeStyle = col; c.lineWidth = 1.8; c.stroke();
    c.restore(); c = null; pdone = false;
  }
  const rcache = {};
  function relicIcon(id, px, done) {
    done = !!done && !!G.RELICS && !!G.RELICS[id] && G.RELICS[id].kind === 'pact';
    const key = id + ':' + px + (done ? ':done' : '');
    if (rcache[key]) return rcache[key];
    if (!RART[id] || typeof document === 'undefined') return '';
    const cv = document.createElement('canvas'), q = 2; cv.width = cv.height = px * q;
    drawRelic(cv.getContext('2d'), id, 0, 0, px * q, done);
    return (rcache[key] = cv.toDataURL());
  }

  // ---- a tile: dark, tinted by the item's category, with the picture on it
  function draw(ctx, id, x, y, size, bare) {
    const C = G.CONSUMABLES && G.CONSUMABLES[id], col = C && G.CONS_CATS[C.cat] ? G.CONS_CATS[C.cat].col : '#8a94b8', px = sizeOf(ctx, size);
    c = ctx; c.save(); c.translate(x, y); c.scale(size / 64, size / 64);
    c.lineJoin = 'round'; c.lineCap = 'round';
    if (!bare) { c.save(); tileClip(); c.clip(); backdrop('#3c2f24', '#16100c', col); }
    if (ART[id]) setDown(px, ART[id]);
    if (!bare) { c.restore(); tileClip(); c.strokeStyle = 'rgba(0,0,0,0.55)'; c.lineWidth = 3; c.stroke(); c.strokeStyle = col; c.lineWidth = 1.6; c.stroke(); }
    c.restore(); c = null;
  }
  const cache = {};
  function icon(id, px) {
    const key = id + ':' + px;
    if (cache[key]) return cache[key];
    if (!ART[id] || typeof document === 'undefined') return '';
    const cv = document.createElement('canvas'), q = 2; cv.width = cv.height = px * q;
    draw(cv.getContext('2d'), id, 0, 0, px * q, false);
    return (cache[key] = cv.toDataURL());
  }
  // ---- an item as it sits in a backpack cell (user, 2026-12-23: the backpack three cells by four, its pictures fitted to
  // them): the drawing alone, the cell being its tile, as large as the cell's room allows by what the drawing really covers
  // (its shadow too), centred over a foot left free for the count. Any shape of cell: tall on the usual board, wider on a wide one.
  const reach = {};      // what each drawing covers of its 64 x 64 tile, measured once from its pixels
  function extent(id) {
    if (reach[id]) return reach[id];
    const n = 128, cv = document.createElement('canvas'); cv.width = cv.height = n;
    const x = cv.getContext('2d'); draw(x, id, 0, 0, n, true);
    const d = x.getImageData(0, 0, n, n).data; let x0 = n, y0 = n, x1 = -1, y1 = -1;
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) if (d[(j * n + i) * 4 + 3] > 10) { if (i < x0) x0 = i; if (i > x1) x1 = i; if (j < y0) y0 = j; if (j > y1) y1 = j; }
    const k = 64 / n;
    return (reach[id] = x1 < 0 ? [0, 0, 64, 64] : [x0 * k, y0 * k, (x1 + 1) * k, (y1 + 1) * k]);
  }
  let bagCache = {}, bagKept = 0;      // (emptied past 72 pictures: a window dragged wider passes through many sizes)
  // w x h: the cell's room in its own pixels; q: screen pixels to one of them; foot: what is kept free at the bottom
  function slotIcon(id, w, h, q, foot) {
    if (!ART[id] || typeof document === 'undefined' || !(w > 4 && h > 4)) return '';
    const W = Math.max(1, Math.round(w * q)), H = Math.max(1, Math.round(h * q)), key = id + ':' + W + 'x' + H + ':' + Math.round((foot || 0) * q);
    if (bagCache[key]) return bagCache[key];
    if (++bagKept > 72) { bagCache = {}; bagKept = 1; }
    const e = extent(id), m = Math.max(3, Math.round(Math.min(w, h) * 0.07)) * q;
    const bx = m, by = m, bw = W - 2 * m, bh = H - m - Math.max(m, (foot || 0) * q);      // the room for the drawing
    const ew = e[2] - e[0], eh = e[3] - e[1], k = Math.max(0.1, Math.min(bw / ew, bh / eh));      // screen pixels to a tile unit
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    draw(cv.getContext('2d'), id, bx + (bw - ew * k) / 2 - e[0] * k, by + (bh - eh * k) / 2 - e[1] * k, 64 * k, true);
    return (bagCache[key] = cv.toDataURL());
  }
  // ------------------------------------------------------------------ where a road leads: one picture per kind of stop
  // a striped awning: stripes fan out from the rail (x0..x1 at y0) to the hem (X0..X1 at y1), one scallop per stripe
  function awning(x0, x1, X0, X1, y0, y1, n, a, b, dip) {
    const top = function (i) { return x0 + (x1 - x0) * i / n; }, bot = function (i) { return X0 + (X1 - X0) * i / n; }, rx = (X1 - X0) / n / 2;
    const hem = function (i) { c.ellipse((bot(i) + bot(i + 1)) / 2, y1, rx, dip, 0, 0, Math.PI); };
    const all = function () { c.moveTo(x0, y0); c.lineTo(x1, y0); c.lineTo(X1, y1); for (let i = n - 1; i >= 0; i--) hem(i); c.closePath(); };
    path(all, b, null);
    for (let i = 0; i < n; i += 2) path(function () { c.moveTo(top(i), y0); c.lineTo(top(i + 1), y0); c.lineTo(bot(i + 1), y1); hem(i); c.closePath(); }, a, null);
    path(all, null, INK, 2.2);
  }
  const SART = {
    apothecary: function () { ART.sip(); },
    healer: function () {                             // the Holy Shrine: pale stone under a blue dome bearing its cross, the Sisters' Lamp burning in its niche
      glow(32, 32, 30, 'rgba(255,244,200,0.4)');
      rr(7, 53, 50, 6, 1.5, grad(7, 53, 7, 59, '#e4dccb', '#9a8e76'), INK, 2); rr(12, 47, 40, 7, 1.5, grad(12, 47, 12, 54, '#f2ecdf', '#b0a48a'), INK, 2);
      rr(16, 29, 32, 19, 1, grad(16, 29, 48, 48, '#f8f4ea', '#bdb39c'), INK, 2);
      const niche = function () { c.moveTo(25.5, 47); c.lineTo(25.5, 39); c.arc(32, 39, 6.5, Math.PI, 0); c.lineTo(38.5, 47); c.closePath(); };
      path(niche, '#16263c', null); c.save(); c.beginPath(); niche(); c.clip(); glow(32, 43, 11, 'rgba(255,210,110,0.9)'); c.restore();
      flame(32, 43.5, 0.58, '#ffc040', '#fff8dc'); path(niche, null, INK, 1.6);
      // no finial: the dome itself rises to where it stood, and its cross sits in the middle of the blue. The dome is the
      // round of one circle standing on its drum, a little wider than the drum at its shoulders (a tall half-ellipse read as an egg)
      { const a = Math.atan2(6, 17); path(function () { c.moveTo(15, 28); c.arc(32, 22, Math.hypot(17, 6), Math.PI - a, 2 * Math.PI + a); c.closePath(); }, grad(14, 4, 50, 28, '#8cc4f4', '#2f6aa8'), INK, 2.4); }
      badge(32, 14.8, 7.2, '#f47a6c', '#a3262a', 'cross');      // what it does, where its sign's badge said it
      rr(12, 26, 40, 5, 1.2, grad(12, 26, 12, 31, '#f0c040', '#a87a18'), INK, 1.8); line([13.6, 27.2, 50.4, 27.2], 'rgba(255,255,255,0.6)', 0.7);
      path(function () { c.arc(32, 22, 15.4, Math.PI * 1.12, Math.PI * 1.42); }, null, 'rgba(255,255,255,0.5)', 1.3);      // the dome takes the light
      [[17, 35.4, 25, 35.4], [39, 35.4, 47, 35.4], [17, 41.6, 25, 41.6], [39, 41.6, 47, 41.6], [21, 29.6, 21, 35.4], [43, 35.4, 43, 41.6], [20, 41.6, 20, 47], [44, 29.6, 44, 35.4]].forEach(function (L) { line(L, 'rgba(110,100,80,0.55)', 0.7); });
      line([13.4, 48.2, 50.6, 48.2], 'rgba(255,250,235,0.5)', 0.7); line([8.4, 54.2, 55.6, 54.2], 'rgba(255,250,235,0.5)', 0.7); [22, 32, 42].forEach(function (x) { line([x, 49, x, 53], 'rgba(110,100,80,0.5)', 0.7); }); [16, 27, 37, 48].forEach(function (x) { line([x, 55, x, 58.4], 'rgba(110,100,80,0.5)', 0.7); });
    },
    camp: function () {
      [[9, 57.4, 4.2], [18.4, 59.6, 3.8], [45.6, 59.6, 3.8], [55, 57.4, 4.2], [32, 60.4, 3.6]].forEach(function (s) { oval(s[0], s[1], s[2], s[2] * 0.7, grad(s[0] - s[2], s[1] - s[2], s[0] + s[2], s[1] + s[2], '#a8a49c', '#4a4640'), INK, 1.3); oval(s[0] - s[2] * 0.3, s[1] - s[2] * 0.26, s[2] * 0.36, s[2] * 0.16, 'rgba(255,255,255,0.4)', null); });
      line([12, 54, 50, 44], INK, 8); line([12, 54, 50, 44], '#7a4a28', 5); line([13, 52.6, 49, 43.2], 'rgba(255,214,150,0.4)', 0.9); line([52, 54, 14, 44], INK, 8); line([52, 54, 14, 44], '#8a5a30', 5); line([51, 52.6, 15, 43.2], 'rgba(255,214,150,0.4)', 0.9);
      [[12, 54], [52, 54]].forEach(function (e) { circ(e[0], e[1], 2.9, '#d0a068', INK, 1.1); circ(e[0], e[1], 1.5, null, '#8a5a30', 0.7); circ(e[0], e[1], 0.5, '#6a4020', null); });
      flame(32, 43.25, 2.6, '#ff7a2a', '#ffe08a', 3.06);
      c.save(); c.globalAlpha = 0.9; flame(32.5, 47.6, 1.05, 'rgba(255,246,200,0.95)', '#ffffff', 1.5); c.restore();      // its white heart
      [[17, 22, 1.1], [47, 17, 1], [44, 30, 0.8], [20, 33, 0.8], [50, 26, 0.6], [14, 13, 0.7]].forEach(function (e) { c.save(); c.globalAlpha = 0.6; glow(e[0], e[1], e[2] * 3.6, 'rgba(255,180,60,0.9)'); c.restore(); circ(e[0], e[1], e[2], '#fff0a0', null); });      // taller than it is wide, its foot where it was: its tip level with the tops of the other stops' pictures
    },
    shrine: function () {                             // a red roadside shrine: stone steps, two pillars, a peaked roof, and its star alight within
      rr(6, 52, 52, 7, 1.5, grad(6, 52, 6, 59, '#9aa0aa', '#565c66'), INK, 2); rr(12, 46, 40, 7, 1.5, grad(12, 46, 12, 53, '#b3bac5', '#6a707c'), INK, 2);
      rr(18, 24, 28, 23, 1, '#2a1614', INK, 1.6);
      glow(32, 35.6, 14, 'rgba(110,235,220,0.5)'); badge(32, 35.6, 8, '#5cd0c4', '#1c6a64', 'star');
      rr(14, 22, 7, 25, 1.2, grad(14, 22, 21, 22, '#e0463c', '#8a1c1a'), INK, 2); rr(43, 22, 7, 25, 1.2, grad(43, 22, 50, 22, '#e0463c', '#8a1c1a'), INK, 2);
      poly([32, 3, 60, 21, 56, 26, 8, 26, 4, 21], grad(4, 3, 4, 26, '#f0564a', '#8a1c1a'), INK, 2.4); line([10, 22.5, 54, 22.5], '#f0c040', 2);
      c.save(); c.beginPath(); c.moveTo(32, 3); c.lineTo(60, 21); c.lineTo(56, 26); c.lineTo(8, 26); c.lineTo(4, 21); c.closePath(); c.clip();
      for (let i = 1; i < 7; i++) { line([32 - i * 4.6, 3 + i * 3.1, 32 - i * 6.6, 26], 'rgba(60,10,10,0.45)', 0.8); line([32 + i * 4.6, 3 + i * 3.1, 32 + i * 6.6, 26], 'rgba(60,10,10,0.45)', 0.8); }
      line([32, 4.6, 6.4, 21], 'rgba(255,220,200,0.5)', 1); c.restore();
      oval(32, 14.5, 3.6, 3.6, '#f0c040', INK, 1.4); oval(31, 13.5, 1.2, 0.8, 'rgba(255,255,255,0.7)', null);
      line([15.6, 23.6, 15.6, 45.6], 'rgba(255,200,190,0.55)', 0.9); line([44.6, 23.6, 44.6, 45.6], 'rgba(255,200,190,0.55)', 0.9);
      line([13.4, 47.2, 50.6, 47.2], 'rgba(255,250,235,0.5)', 0.7); line([7.4, 53.2, 56.6, 53.2], 'rgba(255,250,235,0.5)', 0.7); [22, 32, 42].forEach(function (x) { line([x, 48, x, 52], 'rgba(30,20,14,0.4)', 0.7); }); [15, 26, 38, 49].forEach(function (x) { line([x, 54, x, 58.4], 'rgba(30,20,14,0.4)', 0.7); });
    },
    altar: function () { pact(function () { star(32, 32, 9, '#f1e6ff'); }); },
    moneylender: function () {
      line([32, 10, 32, 50], INK, 5); line([32, 10, 32, 50], '#d9b04a', 2.6); line([10, 18, 54, 18], INK, 5); line([10, 18, 54, 18], '#d9b04a', 2.6); circ(32, 10, 3.6, '#ffe680', INK, 1.6);
      both2(function (s) { const x = 32 - s * 22; line([x, 18, x - 8, 36], '#8a6410', 1.4); line([x, 18, x + 8, 36], '#8a6410', 1.4); path(function () { c.moveTo(x - 10, 36); c.quadraticCurveTo(x, 46, x + 10, 36); c.closePath(); }, grad(x - 10, 36, x + 10, 44, '#ffe680', '#b07a14'), INK, 1.8); });
      line([31.2, 12, 31.2, 49], 'rgba(255,246,200,0.7)', 0.7); line([11, 17.2, 53, 17.2], 'rgba(255,246,200,0.7)', 0.7); circ(31, 9, 1.1, 'rgba(255,255,255,0.8)', null);
      both2(function (s) { const x = 32 - s * 22; circ(x, 18, 1.5, '#ffe680', INK, 0.9); path(function () { c.moveTo(x - 8.6, 37.2); c.quadraticCurveTo(x, 39.6, x + 8.6, 37.2); }, null, 'rgba(255,255,255,0.55)', 0.8); for (let i = 1; i < 5; i++) { circ(x - 8 * i / 5, 18 + 18 * i / 5, 0.55, '#5a4008', null); circ(x + 8 * i / 5, 18 + 18 * i / 5, 0.55, '#5a4008', null); } });
      rr(20, 50, 24, 7, 2, grad(20, 50, 20, 57, '#c89a2a', '#6a4a0c'), INK, 1.8); line([22, 51.6, 42, 51.6], 'rgba(255,240,180,0.6)', 0.7); rr(26, 46.6, 12, 4, 1.4, grad(26, 46.6, 26, 50.6, '#e8c050', '#8a6410'), INK, 1.4);
      coin(10, 33, 4.2); coin(50, 32, 3.4); coin(56, 33, 3.4);
    },
    sanctuary: function () {
      glow(32, 30, 30, 'rgba(255,240,170,0.6)');
      rr(8, 22, 10, 36, 2, grad(8, 22, 18, 58, '#f4eede', '#b8b09a'), INK, 2); rr(46, 22, 10, 36, 2, grad(46, 22, 56, 58, '#f4eede', '#b8b09a'), INK, 2);
      path(function () { c.moveTo(6, 24); c.quadraticCurveTo(32, -2, 58, 24); c.lineTo(58, 16); c.quadraticCurveTo(32, -12, 6, 16); c.closePath(); }, grad(6, 0, 58, 24, '#fbf6ea', '#c8a040'), INK, 2);
      [8, 46].forEach(function (x) { for (const d of [3.2, 6.6]) line([x + d, 25, x + d, 56], 'rgba(120,110,90,0.5)', 0.7); line([x + 1.5, 24.6, x + 1.5, 56], 'rgba(255,255,255,0.6)', 0.8); rr(x - 1.6, 21, 13.2, 4, 1, grad(x, 21, x, 25, '#fbf6ea', '#b8a878'), INK, 1.4); rr(x - 1.6, 55, 13.2, 4.4, 1, grad(x, 55, x, 59.4, '#e8e0cc', '#9a9078'), INK, 1.4); });
      path(function () { c.moveTo(9, 15.4); c.quadraticCurveTo(22, 2.6, 34, 2.4); }, null, 'rgba(255,255,255,0.7)', 1.1);
      c.save(); c.globalAlpha = 0.5; c.fillStyle = '#fff2b0'; c.beginPath(); for (let i = 0; i < 12; i++) { const a = i * TAU / 12 + 0.26; c.moveTo(32, 36); c.lineTo(32 + Math.cos(a - 0.07) * 17, 36 + Math.sin(a - 0.07) * 17); c.lineTo(32 + Math.cos(a + 0.07) * 17, 36 + Math.sin(a + 0.07) * 17); c.closePath(); } c.fill(); c.restore();
      c.save(); c.globalAlpha = 0.8; glow(32, 36, 13, 'rgba(255,240,170,0.9)'); c.restore();
      star(32, 36, 12, '#ffe680'); star(32, 36, 5, '#ffffff');
    },
    boss: function () { glow(32, 34, 30, 'rgba(230,50,60,0.55)'); skull(32, 40, 1.35); crown(32, 14, 0.95); },
    unknown: function () {
      circ(32, 32, 24, grad(8, 8, 56, 56, '#6e5c46', '#2e241b'), INK, 2.4); circ(32, 32, 21.4, null, 'rgba(217,180,106,0.55)', 1.2); path(function () { c.arc(32, 32, 22.8, Math.PI * 1.05, Math.PI * 1.5); }, null, 'rgba(255,240,200,0.4)', 1);
      c.fillStyle = '#f0e6c8'; c.strokeStyle = INK; c.lineWidth = 3; c.font = '700 36px "Palatino Linotype", "Book Antiqua", Palatino, Georgia, serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.strokeText('?', 32, 34); c.fillText('?', 32, 34);
    },
  };
  SART.event = SART.unknown;
  const scache = {};
  function poiIcon(type, px) {
    const key = type + ':' + px;
    if (scache[key]) return scache[key];
    if (typeof document === 'undefined') return '';
    const cv = document.createElement('canvas'), q = 2; cv.width = cv.height = px * q;
    c = cv.getContext('2d'); c.scale(px * q / 64, px * q / 64); c.lineJoin = 'round'; c.lineCap = 'round';
    // the fire's light is laid under the picture, not painted into it: lit and shadowed with the rest it stood as a dark box
    if (type === 'camp') { const gr = c.createRadialGradient(32, 40, 2, 32, 40, 23); gr.addColorStop(0, 'rgba(255,160,60,0.42)'); gr.addColorStop(0.5, 'rgba(255,150,50,0.16)'); gr.addColorStop(1, 'rgba(255,150,50,0)'); c.fillStyle = gr; c.fillRect(8, 16, 48, 48); }
    try { setDown(px * q, SART[type] || SART.unknown); } finally { c = null; }
    return (scache[key] = cv.toDataURL());
  }
  // a picture drawn by someone else's hand (the summons' calling tokens, js/sumart.js) with these same brushes, baked once
  const bcache = {};
  function bake(key, px, fn) {
    const k = key + ':' + px;
    if (bcache[k]) return bcache[k];
    if (typeof document === 'undefined') return '';
    const cv = document.createElement('canvas'), q = 2; cv.width = cv.height = px * q;
    c = cv.getContext('2d'); c.scale(px * q / 64, px * q / 64); c.lineJoin = 'round'; c.lineCap = 'round';
    try { setDown(px * q, function () { fn(c); }); } finally { c = null; }
    return (bcache[k] = cv.toDataURL());
  }
  G.ItemArt = { bake: bake, lib: { TAU: TAU, INK: INK, path: path, poly: poly, circ: circ, oval: oval, rr: rr, line: line, grad: grad, glow: glow, star: star, flame: flame, ctx: function () { return c; } },
    poiIcon: poiIcon, poiImg: function (type, px) { return '<img class="iic" alt="" style="width:' + px + 'px;height:' + px + 'px" src="' + poiIcon(type, px) + '">'; }, has: function (id) { return !!ART[id]; }, draw: draw, icon: icon, slot: slotIcon, hasRelic: function (id) { return !!RART[id]; }, drawRelic: drawRelic, relicIcon: relicIcon,
    relicImg: function (id, px, cls, done) { const s = relicIcon(id, px, done); return s ? '<img class="' + (cls || 'iic') + '" alt="" style="width:' + px + 'px;height:' + px + 'px" src="' + s + '">' : ''; },
    img: function (id, px, cls) { const s = icon(id, px); return s ? '<img class="' + (cls || 'iic') + '" alt="" style="width:' + px + 'px;height:' + px + 'px" src="' + s + '">' : ''; } };
})(typeof window !== 'undefined' ? window : globalThis);
