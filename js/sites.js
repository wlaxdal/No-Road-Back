// NO ROAD BACK - sites: the places where a stage ends. Each kind of stop is its own settlement or structure,
// built on both sides of the road (the road itself stays clear for the column and for fighting).
// A site is painted once into a 880x600 layer (origin at its centre); flags, fires, smoke and glows are animated on top.
(function (root) {
  'use strict';
  const G = root.G, CFG = G.CFG, TAU = Math.PI * 2;
  const OUT = 'rgba(20,18,16,0.75)', SKIN = ['#e8c4a0', '#d0a078', '#a87850', '#f0d2b4'], HAIR = ['#3a2a1c', '#6a4a2a', '#1e1a18', '#b89050', '#8a8a8a'];
  const HALF = 300, OFF = 120;                         // half the site's length along the road; how far ahead of the halted column its centre lies
  let c = null, A = null, SNOW = false, B = null, rs = 1;

  function rnd() { rs = (rs * 1664525 + 1013904223) >>> 0; return rs / 4294967296; }
  function shade(hex, f) {
    const n = parseInt(hex.slice(1), 16), t = f < 0 ? 0 : 255, p = Math.abs(f);
    const r = Math.round(((n >> 16) & 255) + (t - ((n >> 16) & 255)) * p), g = Math.round(((n >> 8) & 255) + (t - ((n >> 8) & 255)) * p), b = Math.round((n & 255) + (t - (n & 255)) * p);
    return '#' + ((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1);
  }
  const sh = shade;

  // ---------------- small parts ----------------
  function at(x, y, rot, fn) { c.save(); c.translate(x, y); if (rot) c.rotate(rot); fn(); c.restore(); }
  function gp(x, y, rot, ox, oy) { const cs = Math.cos(rot || 0), sn = Math.sin(rot || 0); return [x + cs * ox - sn * oy, y + sn * ox + cs * oy]; }
  function box(x, y, w, h, fill, stroke) { c.fillStyle = fill; c.beginPath(); c.rect(x, y, w, h); c.fill(); if (stroke !== 0) { c.strokeStyle = stroke || OUT; c.lineWidth = 1.3; c.stroke(); } }
  function disc(x, y, r, fill, stroke) { c.fillStyle = fill; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); if (stroke !== 0) { c.strokeStyle = stroke || OUT; c.lineWidth = 1.3; c.stroke(); } }
  function ell(x, y, rx, ry, fill, rot) { if (G.shade && fill.charCodeAt(0) === 114 && fill.indexOf('rgba(0,0,0,0.2') === 0) { G.shade(c, x, y, rx, ry, 0.38, rot); return; } c.fillStyle = fill; c.beginPath(); c.ellipse(x, y, rx, ry, rot || 0, 0, TAU); c.fill(); }
  function line(pts, col, w, close) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); for (let i = 0; i < pts.length; i++) { if (i) c.lineTo(pts[i][0], pts[i][1]); else c.moveTo(pts[i][0], pts[i][1]); } if (close) c.closePath(); c.stroke(); }
  function poly(pts, fill, stroke) { c.fillStyle = fill; c.beginPath(); for (let i = 0; i < pts.length; i++) { if (i) c.lineTo(pts[i][0], pts[i][1]); else c.moveTo(pts[i][0], pts[i][1]); } c.closePath(); c.fill(); if (stroke !== 0) { c.strokeStyle = stroke || OUT; c.lineWidth = 1.3; c.stroke(); } }
  function shd(x, y, rx, ry) { ell(x + 4, y + 6, rx, ry, 'rgba(0,0,0,0.24)'); }
  function snowOn(x, y, w, h) { if (!SNOW) return; c.globalAlpha = 0.85; ell(x, y, w * 0.42, h * 0.3, '#f4f9fc'); ell(x - w * 0.2, y + h * 0.08, w * 0.22, h * 0.2, '#ffffff'); c.globalAlpha = 1; }

  // the cleared, trodden ground the site stands on (both sides of the road, or one)
  // Where those for hire stand. Every site keeps a muster ground in its left yard: the yard's own furniture is drawn a
  // little smaller above and below it, parted at MG[type] (a place where nothing stands).
  const MG = {};      // none now: those for hire are shown beside the wares, so no yard is parted
  const MK = 0.75, MX = -458;
  let PROPS = false, YCOL = null;
  function musterAt(type) { const s = MG[type]; if (s == null) return null; const y0 = -262 + (s + 262) * MK, h = 524 * (1 - MK); return { x: -354, y: y0 + h / 2, y0: y0, h: h }; }
  // ground that the smaller furniture must not paint again (the numbers drawn from rnd() stay the same)
  function ground(fn) { if (!PROPS) { fn(); return; } c.save(); c.beginPath(); c.rect(0, 0, 0, 0); c.clip(); fn(); c.restore(); }
  function yards(col, side, y0, y1) {
    if (y0 == null && (!side || side < 0)) YCOL = col;
    if (PROPS) { PROPS = false; c.save(); c.beginPath(); c.rect(0, 0, 0, 0); c.clip(); yards(col, side, y0, y1); c.restore(); PROPS = true; return; }
    y0 = y0 == null ? -262 : y0; y1 = y1 == null ? 262 : y1;
    for (const s of [-1, 1]) {
      if (side && side !== s) continue;
      const x0 = s * 258;
      c.fillStyle = col; c.fillRect(s > 0 ? x0 : x0 - 200, y0, 200, y1 - y0);
      for (let x = 0; x <= 200; x += 22) { ell(x0 + s * x, y0, 20 + rnd() * 10, 10 + rnd() * 14, col); ell(x0 + s * x, y1, 20 + rnd() * 10, 10 + rnd() * 14, col); }
      for (let y = y0; y <= y1; y += 24) ell(x0, y, 7 + rnd() * 9, 16, col);
      c.globalAlpha = 0.5;
      for (let i = 0; i < 26; i++) ell(x0 + s * (10 + rnd() * 180), y0 + rnd() * (y1 - y0), 8 + rnd() * 22, 5 + rnd() * 12, sh(col, i % 2 ? 0.07 : -0.08), rnd() * 3);
      c.globalAlpha = 1;
    }
  }
  // the ground of the road itself where it passes through the site: paved, or trodden earth (flat, so the column walks and fights on it)
  function court(col, kind, y0, y1) {
    y0 = y0 == null ? -232 : y0; y1 = y1 == null ? 232 : y1;
    if (kind === 'pave') pave(-264, y0, 528, y1 - y0, col, 24);
    else {
      c.fillStyle = col; c.fillRect(-264, y0, 528, y1 - y0);
      for (let x = -264; x <= 264; x += 26) { ell(x, y0, 20 + rnd() * 10, 8 + rnd() * 12, col); ell(x, y1, 20 + rnd() * 10, 8 + rnd() * 12, col); }
      c.globalAlpha = 0.5; for (let i = 0; i < 50; i++) ell((rnd() - 0.5) * 520, y0 + rnd() * (y1 - y0), 8 + rnd() * 26, 5 + rnd() * 12, sh(col, i % 2 ? 0.06 : -0.08), rnd() * 3); c.globalAlpha = 1;
      c.strokeStyle = 'rgba(0,0,0,0.1)'; c.lineWidth = 3.4; for (const xx of [-118, -62, 62, 118]) { c.beginPath(); c.moveTo(xx, y0 - 10); c.lineTo(xx + 4, y1 + 10); c.stroke(); }
    }
  }
  function ring(x, y, r, col, w) { c.strokeStyle = col; c.lineWidth = w || 2; c.beginPath(); c.arc(x, y, r, 0, TAU); c.stroke(); }
  function pave(x, y, w, h, col, sz) {
    sz = sz || 20; box(x, y, w, h, sh(col, -0.25), 0);
    for (let yy = y, r = 0; yy < y + h - 1; yy += sz, r++) for (let xx = x - (r % 2 ? sz * 0.6 : 0); xx < x + w - 1; xx += sz * 1.2) {
      const x0 = Math.max(x, xx), x1 = Math.min(x + w, xx + sz * 1.2), y1 = Math.min(y + h, yy + sz);
      if (x1 - x0 > 3) { c.fillStyle = sh(col, (rnd() - 0.5) * 0.12); c.fillRect(x0 + 0.8, yy + 0.8, x1 - x0 - 1.6, y1 - yy - 1.6); }
    }
  }
  // a pitched roof seen from above (ridge along its length w)
  function house(x, y, w, h, rot, col, o) {
    o = o || {};
    at(x, y, rot, function () {
      c.filter = 'blur(4px)'; c.fillStyle = 'rgba(0,0,0,0.36)'; c.fillRect(-w / 2 + 6, -h / 2 + 8, w, h); c.filter = 'none';
      if (o.wall) box(-w / 2 - 3, -h / 2 - 3, w + 6, h + 6, o.wall);
      box(-w / 2, -h / 2, w, h, sh(col, -0.2));
      c.fillStyle = sh(col, 0.1); c.fillRect(-w / 2 + 1, -h / 2 + 1, w - 2, h / 2 - 1);
      c.strokeStyle = 'rgba(0,0,0,0.17)'; c.lineWidth = 1; c.beginPath();
      for (let yy = -h / 2 + 6; yy < h / 2 - 2; yy += 6) { c.moveTo(-w / 2 + 2, yy); c.lineTo(w / 2 - 2, yy); }
      if (o.plank) for (let xx = -w / 2 + 10; xx < w / 2; xx += 12) { c.moveTo(xx, -h / 2 + 2); c.lineTo(xx, h / 2 - 2); }
      c.stroke();
      c.strokeStyle = sh(col, -0.45); c.lineWidth = 2.4; c.beginPath(); c.moveTo(-w / 2, 0); c.lineTo(w / 2, 0); c.stroke();
      snowOn(0, 0, w, h);
      if (o.door) { box(o.door * w * 0.3 - 7, h / 2 - 1, 14, 5, '#3a2a1c'); }
      if (o.chim) { box(w * 0.26, -h * 0.34, 10, 10, '#6e665e'); box(w * 0.26 + 2.5, -h * 0.34 + 2.5, 5, 5, '#1a1614', 0); }
      if (o.sign) { disc(-w * 0.28, 0, 6, o.sign); }
    });
    if (o.chim) { const p = gp(x, y, rot, w * 0.26 + 5, -h * 0.34 + 5); A.push({ k: 'smoke', x: p[0], y: p[1], o: 1 }); }
  }
  // a round tent: a cone of cloth panels
  function tent(x, y, r, col, col2, n) {
    n = n || 10; shd(x, y, r * 1.05, r);
    for (let i = 0; i < n; i++) { const a0 = i * TAU / n, a1 = (i + 1) * TAU / n; c.fillStyle = i % 2 ? (col2 || sh(col, -0.1)) : col; c.beginPath(); c.moveTo(x, y); c.arc(x, y, r, a0, a1); c.closePath(); c.fill(); }
    c.fillStyle = 'rgba(0,0,0,0.14)'; c.beginPath(); c.moveTo(x, y); c.arc(x, y, r, 0.3, 2.4); c.closePath(); c.fill();
    c.strokeStyle = OUT; c.lineWidth = 1.3; c.beginPath(); c.arc(x, y, r, 0, TAU); c.stroke();
    c.strokeStyle = 'rgba(0,0,0,0.25)'; c.lineWidth = 0.8; c.beginPath(); for (let i = 0; i < n; i++) { const a = i * TAU / n; c.moveTo(x, y); c.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } c.stroke();
    snowOn(x, y - r * 0.2, r * 1.6, r * 1.4);
    disc(x, y, 2.6, '#4a3a28');
  }
  // a ridge tent
  function atent(x, y, w, h, rot, col) {
    at(x, y, rot, function () {
      c.strokeStyle = 'rgba(60,50,40,0.6)'; c.lineWidth = 0.8; c.beginPath();
      for (const sx of [-1, 1]) for (const sy of [-1, 1]) { c.moveTo(sx * w / 2, sy * h / 2); c.lineTo(sx * (w / 2 + 6), sy * (h / 2 + 6)); }
      c.stroke();
      c.filter = 'blur(4px)'; c.fillStyle = 'rgba(0,0,0,0.36)'; c.fillRect(-w / 2 + 4, -h / 2 + 6, w, h); c.filter = 'none';
      box(-w / 2, -h / 2, w, h, sh(col, -0.18));
      c.fillStyle = col; c.fillRect(-w / 2 + 1, -h / 2 + 1, w - 2, h / 2 - 1);
      c.strokeStyle = sh(col, -0.45); c.lineWidth = 1.8; c.beginPath(); c.moveTo(-w / 2, 0); c.lineTo(w / 2, 0); c.stroke();
      poly([[w / 2, -h * 0.3], [w / 2 - h * 0.42, 0], [w / 2, h * 0.3]], '#2a2420', 0);
      snowOn(-w * 0.1, 0, w * 0.8, h);
    });
  }
  function wagon(x, y, rot, col, cover, s) {
    s = s || 1; const w = 60 * s, h = 28 * s;
    at(x, y, rot, function () {
      c.filter = 'blur(4px)'; c.fillStyle = 'rgba(0,0,0,0.36)'; c.fillRect(-w / 2 + 4, -h / 2 + 6, w, h); c.filter = 'none';
      for (const sx of [-0.3, 0.3]) for (const sy of [-1, 1]) box(sx * w - 7 * s, sy * (h / 2 + 2) - 2.5, 14 * s, 5, '#2e241c');
      line([[w / 2, -5], [w / 2 + 24 * s, -5]], '#5a4630', 2); line([[w / 2, 5], [w / 2 + 24 * s, 5]], '#5a4630', 2);
      box(-w / 2, -h / 2, w, h, col);
      c.strokeStyle = 'rgba(0,0,0,0.25)'; c.lineWidth = 1; c.beginPath(); for (let xx = -w / 2 + 8; xx < w / 2; xx += 8) { c.moveTo(xx, -h / 2); c.lineTo(xx, h / 2); } c.stroke();
      if (cover) {
        box(-w / 2 + 3, -h / 2 - 2, w * 0.78, h + 4, cover); c.fillStyle = sh(cover, 0.14); c.fillRect(-w / 2 + 4, -h / 2 - 1, w * 0.78 - 2, h * 0.4);
        c.strokeStyle = 'rgba(0,0,0,0.22)'; c.lineWidth = 1.2; c.beginPath(); for (let i = 1; i < 5; i++) { const xx = -w / 2 + 3 + i * w * 0.78 / 5; c.moveTo(xx, -h / 2 - 2); c.lineTo(xx, h / 2 + 2); } c.stroke();
        snowOn(-w * 0.1, 0, w * 0.7, h);
      }
      box(w / 2 - 9 * s, -h / 2 + 3, 7 * s, h - 6, sh(col, -0.25));
    });
  }
  function crate(x, y, s, rot) { s = s || 10; at(x, y, rot || 0, function () { c.fillStyle = 'rgba(0,0,0,0.22)'; c.fillRect(-s / 2 + 2, -s / 2 + 3, s, s); box(-s / 2, -s / 2, s, s, '#8a6a42'); c.strokeStyle = 'rgba(0,0,0,0.3)'; c.lineWidth = 1; c.beginPath(); c.moveTo(-s / 2, -s / 2); c.lineTo(s / 2, s / 2); c.moveTo(s / 2, -s / 2); c.lineTo(-s / 2, s / 2); c.stroke(); }); }
  function barrel(x, y, r, top) { r = r || 6; ell(x + 2, y + 3, r, r, 'rgba(0,0,0,0.22)'); disc(x, y, r, '#6a4a2c'); disc(x, y, r * 0.68, top || '#8a6840', 'rgba(0,0,0,0.35)'); }
  function sack(x, y, col) { ell(x + 1.5, y + 2, 6, 4.6, 'rgba(0,0,0,0.2)'); ell(x, y, 6, 4.6, col || '#b8a47a', rnd()); ell(x - 1, y - 1, 2.6, 1.8, sh(col || '#b8a47a', 0.2)); }
  function chest(x, y, rot, open) { at(x, y, rot || 0, function () { c.fillStyle = 'rgba(0,0,0,0.22)'; c.fillRect(-7, -3, 16, 12); box(-8, -5.5, 16, 11, '#6a4628'); if (open) { box(-6.5, -4, 13, 8, '#e8b838', 0); for (let i = 0; i < 5; i++) ell(-4 + rnd() * 8, -2 + rnd() * 4, 1.4, 1.1, '#fff0a0'); } else { c.fillStyle = '#d8a838'; c.fillRect(-8, -1, 16, 2); c.fillRect(-1.5, -5.5, 3, 11); } }); }
  function hay(x, y, rot) { at(x, y, rot || 0, function () { c.fillStyle = 'rgba(0,0,0,0.2)'; c.fillRect(-9, -4, 22, 14); box(-10, -6, 20, 12, '#d0b050'); c.strokeStyle = 'rgba(120,90,20,0.6)'; c.lineWidth = 1; c.beginPath(); c.moveTo(-4, -6); c.lineTo(-4, 6); c.moveTo(4, -6); c.lineTo(4, 6); c.stroke(); }); }
  function person(x, y, ang, cloth, o) {
    o = o || {};
    at(x, y, ang, function () {
      ell(1.5, 2.5, 5, 6.6, 'rgba(0,0,0,0.22)');
      if (o.spear) line([[-2, 6], [15, 6]], '#5a4630', 1.5), poly([[15, 4.5], [20, 6], [15, 7.5]], '#c8ccd0', 0);
      c.fillStyle = cloth; c.strokeStyle = OUT; c.lineWidth = 1.1; c.beginPath(); c.ellipse(0, 0, 4.2, 6.8, 0, 0, TAU); c.fill(); c.stroke();
      if (o.hood) { disc(0.4, 0, 3.6, sh(cloth, -0.25), 0); }
      else { disc(0.2, 0, 3.4, o.helm || HAIR[(rnd() * 5) | 0], 0); if (!o.helm) { c.fillStyle = SKIN[(rnd() * 4) | 0]; c.beginPath(); c.arc(0.9, 0, 2.6, -1.3, 1.3); c.fill(); } }
    });
  }
  function horse(x, y, ang, col) { at(x, y, ang, function () { ell(2, 4, 14, 6.5, 'rgba(0,0,0,0.22)'); c.fillStyle = col; c.strokeStyle = OUT; c.lineWidth = 1.1; c.beginPath(); c.ellipse(0, 0, 13, 6, 0, 0, TAU); c.fill(); c.stroke(); c.beginPath(); c.ellipse(15, 0, 6, 3.2, 0, 0, TAU); c.fill(); c.stroke(); line([[4, 0], [12, 0]], sh(col, -0.4), 2); line([[-13, 0], [-19, 2]], sh(col, -0.4), 2); }); }
  function fence(pts, col) { line(pts, 'rgba(0,0,0,0.22)', 4); line(pts, col || '#6a5236', 2); for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1], d = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(d / 16)); for (let j = 0; j <= n; j++) disc(a[0] + (b[0] - a[0]) * j / n, a[1] + (b[1] - a[1]) * j / n, 2.2, sh(col || '#6a5236', 0.12), 'rgba(0,0,0,0.5)'); } }
  function palisade(pts) { for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1], d = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(d / 8)); for (let j = 0; j <= n; j++) { const x = a[0] + (b[0] - a[0]) * j / n, y = a[1] + (b[1] - a[1]) * j / n; ell(x + 2, y + 3, 4.6, 4.6, 'rgba(0,0,0,0.22)'); disc(x, y, 4.6, '#6a4c2e', 'rgba(0,0,0,0.55)'); disc(x - 0.6, y - 0.6, 2.4, '#a8845a', 0); } } }
  function wall(pts, col, w) { w = w || 12; c.lineJoin = 'miter'; line(pts.map(p => [p[0] + 4, p[1] + 6]), 'rgba(0,0,0,0.22)', w); line(pts, 'rgba(20,18,16,0.85)', w + 2.6); line(pts, col, w); c.setLineDash([6, 5]); line(pts, sh(col, 0.2), w * 0.5); c.setLineDash([]); }
  function tower(x, y, r, col, roof) {
    col = col || '#8a8478'; shd(x, y, r * 1.1, r * 1.05); disc(x, y, r, col);
    if (roof) { for (let i = 0; i < 8; i++) { c.fillStyle = sh(roof, i % 2 ? -0.12 : 0.06); c.beginPath(); c.moveTo(x, y); c.arc(x, y, r * 0.92, i * TAU / 8, (i + 1) * TAU / 8); c.closePath(); c.fill(); } disc(x, y, 2, sh(roof, -0.4), 0); snowOn(x, y, r * 1.4, r * 1.4); }
    else { c.setLineDash([5, 4]); c.strokeStyle = sh(col, 0.22); c.lineWidth = 4; c.beginPath(); c.arc(x, y, r - 2.4, 0, TAU); c.stroke(); c.setLineDash([]); disc(x, y, r * 0.58, sh(col, -0.3), 'rgba(0,0,0,0.4)'); }
  }
  function stone(x, y, r, col, seed) {
    const n = 7, pts = []; for (let i = 0; i < n; i++) { const a = i * TAU / n + rnd() * 0.5, rr = r * (0.78 + rnd() * 0.3); pts.push([Math.cos(a) * rr, Math.sin(a) * rr * 0.9]); }
    shd(x, y, r, r * 0.85);
    poly(pts.map(p => [x + p[0], y + p[1]]), sh(col, -0.24)); poly(pts.map(p => [x + p[0] * 0.72 - r * 0.1, y + p[1] * 0.72 - r * 0.14]), col, 0); poly(pts.map(p => [x + p[0] * 0.36 - r * 0.24, y + p[1] * 0.36 - r * 0.28]), sh(col, 0.2), 0);
    if (SNOW) ell(x - r * 0.15, y - r * 0.2, r * 0.5, r * 0.36, '#f4f9fc');
  }
  function pillar(x, y, r, col) { ell(x + r * 0.9, y + r * 1.3, r * 1.3, r * 0.8, 'rgba(0,0,0,0.22)', 0.9); disc(x, y, r, sh(col, -0.2)); disc(x, y, r * 0.66, col, 'rgba(0,0,0,0.3)'); disc(x - r * 0.15, y - r * 0.15, r * 0.3, sh(col, 0.25), 0); }
  function well(x, y, r) { shd(x, y, r * 1.1, r); disc(x, y, r, '#8a8478'); c.setLineDash([4, 3]); c.strokeStyle = '#a8a296'; c.lineWidth = 3; c.beginPath(); c.arc(x, y, r - 2, 0, TAU); c.stroke(); c.setLineDash([]); disc(x, y, r * 0.55, '#1e3040', 'rgba(0,0,0,0.5)'); line([[x - r - 3, y], [x + r + 3, y]], '#5a4630', 2.4); box(x + r * 0.2, y - 2.5, 5, 5, '#6a4a2c'); }
  function firepit(x, y, s, col) { s = s || 1; ell(x, y, 13 * s, 12 * s, 'rgba(30,24,20,0.5)'); for (let i = 0; i < 9; i++) { const a = i * TAU / 9; disc(x + Math.cos(a) * 10 * s, y + Math.sin(a) * 10 * s, 2.8 * s, '#7a756c', 'rgba(0,0,0,0.5)'); } line([[x - 6 * s, y - 4 * s], [x + 6 * s, y + 4 * s]], '#3a2a1c', 2.6 * s); line([[x - 6 * s, y + 4 * s], [x + 6 * s, y - 4 * s]], '#3a2a1c', 2.6 * s); A.push({ k: 'fire', x, y, s: s, col }); }
  function logSeat(x, y, rot, L) { at(x, y, rot, function () { c.fillStyle = 'rgba(0,0,0,0.2)'; c.fillRect(-L + 2, -1, L * 2, 7); box(-L, -3.5, L * 2, 7, '#5c4630'); ell(L, 0, 2, 3.5, '#b89462'); }); }
  function flag(x, y, col, len, o) { disc(x, y, 2.4, '#4a3a28'); A.push({ k: 'flag', x, y, col, len: len || 22, o: 1, gold: o }); }
  function lamp(x, y, col) { disc(x, y, 2.6, '#3a3028'); A.push({ k: 'lamp', x, y, col: col || '#ffc860' }); }
  function table(x, y, w, h, rot, goods) { at(x, y, rot || 0, function () { c.fillStyle = 'rgba(0,0,0,0.22)'; c.fillRect(-w / 2 + 3, -h / 2 + 5, w, h); box(-w / 2, -h / 2, w, h, '#8a6a42'); if (goods) for (let i = 0; i < w / 6; i++) disc(-w / 2 + 4 + i * 6 + rnd() * 2, (rnd() - 0.5) * (h - 6), 1.6 + rnd() * 1.2, goods[(rnd() * goods.length) | 0], 'rgba(0,0,0,0.4)'); }); }
  function rug(x, y, w, h, rot, col, col2) { at(x, y, rot || 0, function () { box(-w / 2, -h / 2, w, h, col, 'rgba(0,0,0,0.4)'); c.strokeStyle = col2; c.lineWidth = 1.6; c.strokeRect(-w / 2 + 3, -h / 2 + 3, w - 6, h - 6); poly([[0, -h / 2 + 6], [w / 2 - 7, 0], [0, h / 2 - 6], [-w / 2 + 7, 0]], col2, 0); }); }
  function rack(x, y, rot, n) { at(x, y, rot || 0, function () { line([[-n * 4, 0], [n * 4, 0]], '#5a4630', 3); for (let i = 0; i < n; i++) { const xx = -n * 4 + 4 + i * 8; line([[xx, -9], [xx, 9]], i % 2 ? '#c8ccd0' : '#8a6a42', 1.6); if (i % 3 === 0) disc(xx, 6, 3.4, '#8a3a2e', 'rgba(0,0,0,0.5)'); } }); }
  function dummy(x, y) { ell(x + 3, y + 4, 8, 6, 'rgba(0,0,0,0.22)'); line([[x - 9, y], [x + 9, y]], '#5a4630', 2.6); disc(x, y, 5.6, '#d0b050'); disc(x, y, 2.6, '#b89038', 0); }
  function target(x, y) { ell(x + 3, y + 4, 9, 6, 'rgba(0,0,0,0.22)'); ell(x, y, 9, 7, '#e8e0c8'); c.strokeStyle = OUT; c.lineWidth = 1; c.stroke(); ell(x, y, 6, 4.6, '#c8402e'); ell(x, y, 3, 2.4, '#e8e0c8'); ell(x, y, 1.2, 1, '#c8402e'); }
  function bed(x, y, rot, col, taken) { at(x, y, rot || 0, function () { box(-11, -5.5, 22, 11, '#e8e2d0'); box(-4, -5.5, 15, 11, col, 0); if (taken) { disc(-7.4, 0, 3, SKIN[(rnd() * 4) | 0], 'rgba(0,0,0,0.4)'); } else ell(-7.4, 0, 2.6, 3.6, '#ffffff'); }); }
  function garden(x, y, w, h, col) { box(x, y, w, h, '#4a3a2a'); for (let yy = y + 5; yy < y + h - 2; yy += 7) for (let xx = x + 5; xx < x + w - 2; xx += 7) disc(xx + rnd() * 1.5, yy + rnd() * 1.5, 2.2 + rnd(), Array.isArray(col) ? col[(rnd() * col.length) | 0] : col, 'rgba(0,0,0,0.3)'); }
  function bush(x, y, r, col) { shd(x, y, r * 1.1, r); for (let i = 0; i < 5; i++) { const a = i * TAU / 5 + rnd(); ell(x + Math.cos(a) * r * 0.5, y + Math.sin(a) * r * 0.45, r * 0.62, r * 0.58, sh(col, i % 2 ? 0.06 : -0.1)); } ell(x - r * 0.15, y - r * 0.18, r * 0.58, r * 0.5, sh(col, 0.2)); if (SNOW) ell(x - r * 0.1, y - r * 0.2, r * 0.5, r * 0.36, '#f4f9fc'); }
  function bone(x, y) { at(x, y, rnd() * 3, function () { line([[-5, 0], [5, 0]], '#d8d4c0', 1.8); for (const s of [-1, 1]) { disc(s * 5, -1.2, 1.4, '#d8d4c0', 0); disc(s * 5, 1.2, 1.4, '#d8d4c0', 0); } }); }
  function skull(x, y, s) { s = s || 1; ell(x + 1, y + 1.5, 4.6 * s, 3.8 * s, 'rgba(0,0,0,0.22)'); ell(x, y, 4.2 * s, 3.8 * s, '#dcd8c4'); ell(x, y + 3 * s, 2.6 * s, 2 * s, '#dcd8c4'); disc(x - 1.6 * s, y + 0.4 * s, 1.1 * s, '#1e1e22', 0); disc(x + 1.6 * s, y + 0.4 * s, 1.1 * s, '#1e1e22', 0); }
  function brazier(x, y, col) { ell(x + 2, y + 3, 6, 5, 'rgba(0,0,0,0.25)'); disc(x, y, 5.6, '#2a2624'); disc(x, y, 3.6, '#5a2a1a', 0); A.push({ k: 'fire', x, y, s: 0.62, col }); }
  function cauldron(x, y, r, col) { ell(x + 2, y + 3, r, r, 'rgba(0,0,0,0.25)'); disc(x, y, r, '#26221f'); disc(x, y, r * 0.74, col, 'rgba(0,0,0,0.5)'); A.push({ k: 'bubble', x, y, r: r * 0.6, col: sh(col, 0.4) }); }
  function anvil(x, y, rot) { at(x, y, rot || 0, function () { c.fillStyle = 'rgba(0,0,0,0.25)'; c.fillRect(-5, -2, 14, 9); box(-4, -4, 8, 8, '#5a4630'); poly([[-8, -3], [5, -3], [10, 0], [5, 3], [-8, 3]], '#4a4e56'); c.fillStyle = '#8a909a'; c.fillRect(-6, -2, 9, 1.6); }); }

  // ---------------- the twelve sites ----------------
  const BUILD = {
    // a palisaded muster fort facing a training yard and a row of tents
    recruit: function (Y) {
      court(sh(Y, -0.08));
      c.strokeStyle = 'rgba(240,236,220,0.4)'; c.lineWidth = 2.4; c.strokeRect(-190, -150, 380, 300); c.beginPath(); c.moveTo(-190, 0); c.lineTo(190, 0); c.stroke();
      for (let r = 0; r < 4; r++) for (let i = 0; i < 9; i++) { c.fillStyle = 'rgba(240,236,220,0.34)'; c.fillRect(-164 + i * 40, -120 + r * 34, 8, 3); }
      ring(0, 76, 52, 'rgba(240,236,220,0.4)', 2.4); ring(0, 76, 6, 'rgba(240,236,220,0.4)', 2.4);
      yards(Y);
      A.push({ k: 'arch', y: -236, o: 1, wood: 1 });
      box(286, -206, 170, 330, sh(Y, -0.1), 0);
      house(376, -150, 104, 56, 0, '#8a5a3a', { chim: 1, door: -1 });
      house(398, -52, 74, 62, Math.PI / 2, '#7a6a4a', { plank: 1 });
      house(376, 66, 104, 58, 0, '#8a5a3a', { door: 1 });
      rack(312, -100, Math.PI / 2, 5); rack(318, 20, Math.PI / 2, 4); crate(306, -182, 11); crate(319, -186, 9, 0.4); barrel(304, 104); barrel(316, 108); hay(312, -30, 0.2);
      palisade([[284, -42], [284, -206], [444, -206]]); palisade([[284, 42], [284, 124], [444, 124]]);
      tower(284, -206, 15, '#7a5a3a'); tower(284, 124, 15, '#7a5a3a'); tower(284, -42, 9, '#7a5a3a'); tower(284, 42, 9, '#7a5a3a');
      flag(284, -42, '#c8503c', 24); flag(284, 42, '#c8503c', 24); flag(284, -206, '#c8503c', 18);
      person(296, -20, Math.PI, '#5a6a7a', { spear: 1, helm: '#9aa0a8' }); person(296, 22, Math.PI, '#5a6a7a', { spear: 1, helm: '#9aa0a8' }); person(340, -100, 0.5, '#7a5a3a'); person(334, 8, -1, '#6a6a4a');
      atent(330, 190, 56, 34, Math.PI, '#d8cfb4'); atent(400, 196, 56, 34, Math.PI, '#cfc4a4'); atent(364, 246, 56, 34, Math.PI + 0.2, '#d8cfb4'); firepit(300, 232, 0.8);
      // the yard
      fence([[-440, -214], [-292, -214], [-292, -150]]); fence([[-292, -100], [-292, -52], [-440, -52]]);
      dummy(-402, -178); dummy(-352, -186); dummy(-312, -168); target(-410, -84); target(-366, -80); rack(-316, -72, 0, 4); hay(-430, -120, 1.5); hay(-428, -100, 1.6);
      person(-388, -176, Math.PI, '#8a5a3a'); person(-340, -180, Math.PI, '#5a6a4a'); person(-372, -116, 1.3, '#6a5a7a'); person(-404, -120, 1.5, '#7a6a4a');
      atent(-394, 0, 58, 36, 0, '#d8cfb4'); atent(-394, 50, 58, 36, 0, '#cfc4a4'); atent(-394, 100, 58, 36, 0, '#d8cfb4'); atent(-394, 150, 58, 36, 0, '#c8bc9c');
      firepit(-316, 76); logSeat(-316, 102, 0, 14); logSeat(-340, 70, 1.4, 12); person(-318, 96, -1.57, '#6a4a3a'); person(-336, 62, 0.3, '#4a5a6a');
      table(-292, 206, 16, 40, 0); flag(-292, 180, '#c8503c', 26, 1); person(-306, 206, 0, '#7a2e26', { helm: '#b8a050' });
      for (let i = 0; i < 4; i++) person(-276 + (i % 2) * 4, 222 + i * 13, -1.6 + rnd() * 0.3, ['#6a5a3a', '#4a5a4a', '#7a6a5a', '#5a4a5a'][i]);
      crate(-330, 214, 12); crate(-342, 222, 10, 0.5); barrel(-352, 204);
    },
    // a caravan: covered wagons drawn up, a striped pavilion, wares laid out on rugs
    merchant: function (Y) {
      court('#8e8576', 'pave');
      disc(0, 0, 96, '#7a7266', 'rgba(0,0,0,0.3)'); for (let i = 0; i < 16; i++) { c.fillStyle = i % 2 ? '#a89c84' : '#8a5a46'; c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, 88, i * TAU / 16, (i + 1) * TAU / 16); c.closePath(); c.fill(); }
      disc(0, 0, 44, '#a89c84', 'rgba(0,0,0,0.3)'); for (let i = 0; i < 4; i++) at(0, 0, i * TAU / 4, function () { poly([[0, -9], [40, 0], [0, 9]], i % 2 ? '#c8402e' : '#e8c060', 'rgba(0,0,0,0.3)'); }); disc(0, 0, 8, '#e8c060');
      yards(Y);
      A.push({ k: 'pennants', x1: -286, y1: 238, x2: 286, y2: 238, o: 1 });
      tent(360, -150, 62, '#c8402e', '#f0e4c4', 12); flag(360, -150, '#f0c040', 20);
      table(300, -150, 16, 62, 0, ['#e8b838', '#5aa0d8', '#c84a8a', '#6ac86a']); table(354, -72, 70, 16, 0, ['#e8b838', '#d8d8e0', '#c8402e']);
      rug(322, -20, 62, 40, 0.1, '#8a2e3a', '#e8c060'); rug(400, -14, 54, 36, -0.15, '#2e4a8a', '#e8c060');
      for (let i = 0; i < 7; i++) disc(302 + rnd() * 40, -32 + rnd() * 24, 2.4 + rnd() * 1.6, ['#e8b838', '#c8ccd0', '#5aa0d8', '#c84a8a'][(rnd() * 4) | 0], 'rgba(0,0,0,0.4)');
      chest(396, -20, 0.2, 1); chest(412, -4, -0.3); person(332, -126, Math.PI, '#6a2e7a'); person(372, -52, -1.57, '#2e6a5a'); person(362, -16, 2.6, '#8a6a2e');
      wagon(376, 70, 0.1, '#7a5230', '#e8dcc0', 1.25); wagon(380, 132, -0.08, '#6a4a2c', '#d8c8a0', 1.25); wagon(352, 208, -0.5, '#7a5230', '#c85a3a', 1.15);
      horse(300, 96, 1.4, '#6a4a30'); horse(300, 140, 1.7, '#3a3028'); fence([[284, 70], [284, 170]]); hay(318, 176, 0.4); barrel(300, 190); barrel(310, 200); crate(432, 250, 12);
      lamp(290, -76); lamp(290, 28);
      // the other side: stalls under awnings
      tent(-372, 126, 52, '#3a6a9a', '#f0e4c4', 12); flag(-372, 126, '#f0c040', 20);
      for (const st of [[-380, -190, '#c8402e'], [-380, -120, '#3a8a5a'], [-380, -50, '#d8a030']]) {
        table(st[0] + 44, st[1], 18, 52, 0, ['#e8b838', '#c84a8a', '#5aa0d8', '#e8e0d0']);
        at(st[0], st[1], 0, function () { c.filter = 'blur(4px)'; c.fillStyle = 'rgba(0,0,0,0.36)'; c.fillRect(-30, -24, 68, 60); c.filter = 'none'; for (let i = 0; i < 6; i++) box(-34 + i * 11, -30, 11, 60, i % 2 ? '#f0e4c4' : st[2], 0); c.strokeStyle = OUT; c.lineWidth = 1.3; c.strokeRect(-34, -30, 66, 60); snowOn(0, 0, 60, 54); });
        person(st[0] + 62, st[1] + 6, Math.PI, ['#5a4a3a', '#6a5a7a', '#4a6a5a'][(rnd() * 3) | 0]);
      }
      rug(-312, 30, 44, 60, 0, '#6a2e6a', '#e8c060'); for (let i = 0; i < 6; i++) barrel(-322 + (i % 2) * 18, 12 + ((i / 2) | 0) * 16, 5, ['#c8402e', '#e8b838', '#6ac86a'][i % 3]);
      crate(-300, 200, 13); crate(-314, 210, 11, 0.3); crate(-304, 222, 10, 0.8); sack(-326, 232); sack(-338, 226); sack(-330, 218); chest(-420, 212, 0.4, 1);
      lamp(-290, -86); lamp(-290, 90); person(-300, 60, 0.4, '#8a2e3a', { hood: 1 });
      A.push({ k: 'pennants', x1: -286, y1: -238, x2: 286, y2: -238, o: 1 });
    },
    // the Sisters of the Lamp: a long white infirmary, cots in rows, a herb garden and a well
    healer: function (Y) {
      court('#c4bca8', 'pave');
      disc(0, 0, 84, '#d8d0bc', 'rgba(0,0,0,0.25)'); ring(0, 0, 70, '#c8a040', 3); disc(0, 0, 30, '#e8b838', 'rgba(0,0,0,0.3)'); poly([[0, -22], [12, 4], [0, 16], [-12, 4]], '#fff4c0', 0);
      for (let i = 0; i < 12; i++) { const a = i * TAU / 12; line([[Math.cos(a) * 38, Math.sin(a) * 38], [Math.cos(a) * 62, Math.sin(a) * 62]], '#c8a040', 2.4); }
      A.push({ k: 'glow', x: 0, y: 0, r: 80, col: '#ffe08a', a: 0.1, rate: 0.8 });
      yards(Y);
      house(372, -120, 150, 78, Math.PI / 2, '#ece6d6', { wall: '#c8c0ac' });
      at(372, -120, 0, function () { disc(0, 0, 13, '#e8b838', 'rgba(0,0,0,0.4)'); poly([[0, -9], [5, 2], [0, 7], [-5, 2]], '#fff4c0', 0); });
      A.push({ k: 'glow', x: 372, y: -120, r: 46, col: '#ffe08a', a: 0.2, rate: 1.2 });
      for (let i = 0; i < 4; i++) bed(310, -30 + i * 20, 0, ['#7a9ac8', '#8ab890', '#c89a8a', '#7a9ac8'][i], i !== 2);
      for (let i = 0; i < 4; i++) bed(346, -30 + i * 20, 0, ['#8ab890', '#7a9ac8', '#7a9ac8', '#c89a8a'][i], i % 2 === 0);
      person(328, 44, -1.57, '#f0ece0', { hood: 1 }); person(296, -40, 0.6, '#f0ece0', { hood: 1 });
      atent(396, 20, 60, 40, Math.PI, '#ece6d6'); atent(396, 72, 60, 40, Math.PI, '#e4dcc8');
      well(322, 130, 15); line([[284, 176], [436, 196]], '#5a4630', 1.2); for (let i = 0; i < 6; i++) box(294 + i * 24, 178 + i * 3.2, 18, 12, i % 3 === 1 ? '#c8d8e8' : '#f4f0e4', 'rgba(0,0,0,0.3)');
      disc(284, 176, 2.6, '#4a3a28'); cauldron(380, 234, 9, '#8ac8a0'); firepit(380, 234, 0.01); barrel(410, 232, 6, '#5a8ac8'); barrel(424, 240, 6, '#5a8ac8');
      lamp(290, -200, '#ffe08a'); lamp(290, 90, '#ffe08a'); lamp(290, -60, '#ffe08a'); flag(290, -220, '#f4f0e4', 22, 1);
      garden(-436, -214, 62, 80, ['#5a9a4a', '#7ab85a', '#c8a0d8']); garden(-362, -214, 62, 80, ['#5a9a4a', '#d8c85a', '#4a8a5a']); garden(-436, -120, 62, 60, ['#8ab85a', '#e88a8a']); garden(-362, -120, 62, 60, ['#5a9a4a', '#a0c8e8']);
      fence([[-440, -224], [-292, -224], [-292, -52], [-440, -52]]); person(-330, -86, 2, '#f0ece0', { hood: 1 });
      tent(-376, 30, 54, '#ece6d6', '#d8d0bc', 10); disc(-376, 30, 9, '#e8b838', 'rgba(0,0,0,0.4)'); A.push({ k: 'glow', x: -376, y: 30, r: 34, col: '#ffe08a', a: 0.18, rate: 0.9 });
      for (let i = 0; i < 3; i++) bed(-316, 112 + i * 22, Math.PI, '#8ab890', i === 0); for (let i = 0; i < 3; i++) bed(-352, 112 + i * 22, Math.PI, '#7a9ac8', i === 1);
      rack(-410, 130, 1.57, 5); rack(-392, 130, 1.57, 5); for (let i = 0; i < 8; i++) ell(-414 + (i % 2) * 18, 104 + i * 7, 3, 5, i % 3 ? '#6a8a4a' : '#a88a4a');
      atent(-394, 222, 60, 40, 0, '#ece6d6'); lamp(-290, 0, '#ffe08a'); lamp(-290, 190, '#ffe08a'); person(-304, 96, 0.2, '#f0ece0', { hood: 1 }); barrel(-300, 236); sack(-314, 244, '#e8e0c8');
    },
    // a defensible hollow: a great fire ringed with logs, bedrolls, lean-tos under a rock wall, sharpened stakes
    camp: function (Y) {
      court(sh(Y, -0.1));
      for (let i = 0; i < 5; i++) ell((rnd() - 0.5) * 380, (rnd() - 0.5) * 360, 22 + rnd() * 16, 16 + rnd() * 10, 'rgba(30,26,24,0.3)', rnd() * 3);
      for (let i = 0; i < 36; i++) { c.fillStyle = 'rgba(0,0,0,0.12)'; c.beginPath(); c.ellipse((rnd() - 0.5) * 460, (rnd() - 0.5) * 420, 2.2, 3.6, rnd() * 0.6 - 0.3, 0, TAU); c.fill(); }
      for (const sd of [-1, 1]) for (let i = 0; i < 5; i++) at(sd * (250 - i * 22), -226, sd > 0 ? 2.2 : 0.9, function () { line([[-11, 0], [11, 0]], '#5a4630', 3); poly([[11, -2.5], [18, 0], [11, 2.5]], '#d8c8a0', 0); line([[-2, -8], [2, 8]], '#4a3a28', 2.4); });
      yards(Y);
      for (let i = 0; i < 9; i++) stone(430 - rnd() * 22, -250 + i * 60 + rnd() * 14, 26 + rnd() * 16, B.rock);
      for (let i = 0; i < 5; i++) stone(384 - rnd() * 16, -236 + i * 44 + rnd() * 10, 14 + rnd() * 10, B.rock);
      for (const yy of [-10, 60, 130]) at(352, yy, 0, function () { c.filter = 'blur(4px)'; c.fillStyle = 'rgba(0,0,0,0.36)'; c.fillRect(-28, -22, 64, 52); c.filter = 'none'; box(-34, -26, 64, 48, '#6a5236'); c.fillStyle = '#7a6244'; c.fillRect(-33, -25, 62, 22); c.strokeStyle = 'rgba(0,0,0,0.25)'; c.lineWidth = 1; c.beginPath(); for (let i = 1; i < 8; i++) { c.moveTo(-34 + i * 8, -26); c.lineTo(-34 + i * 8, 22); } c.stroke(); snowOn(0, 0, 56, 40); for (let i = 0; i < 2; i++) box(-50, -18 + i * 22, 22, 11, i ? '#7a4a3a' : '#4a5a7a', 'rgba(0,0,0,0.4)'); });
      firepit(306, -110, 0.8); logSeat(306, -86, 0, 13); person(304, -90, -1.57, '#5a4a3a'); crate(296, 200, 12); barrel(310, 206); barrel(300, 218); sack(322, 216);
      for (let i = 0; i < 7; i++) at(274, -250 + i * 22, 0.5, function () { line([[-9, 0], [9, 0]], '#5a4630', 2.6); poly([[9, -2], [15, 0], [9, 2]], '#d8c8a0', 0); });
      for (let i = 0; i < 7; i++) at(-274, -250 + i * 22, Math.PI - 0.5, function () { line([[-9, 0], [9, 0]], '#5a4630', 2.6); poly([[9, -2], [15, 0], [9, 2]], '#d8c8a0', 0); });
      // the fire and the sleepers
      firepit(-350, 20, 1.7); A.push({ k: 'glow', x: -350, y: 20, r: 96, col: '#ff9a40', a: 0.16, rate: 3 });
      for (let i = 0; i < 6; i++) { const a = i * TAU / 6 + 0.3; logSeat(-350 + Math.cos(a) * 48, 20 + Math.sin(a) * 46, a + 1.57, 15); }
      for (const a of [0.4, 1.5, 2.6, 4.0, 5.2]) person(-350 + Math.cos(a) * 40, 20 + Math.sin(a) * 38, a + Math.PI, ['#6a4a3a', '#4a5a6a', '#5a6a4a', '#7a5a5a', '#5a5a5a'][(rnd() * 5) | 0]);
      at(-350, -52, 0, function () { line([[-16, 0], [16, 0]], '#3a2a1c', 2); disc(-16, 0, 2.4, '#5a4630'); disc(16, 0, 2.4, '#5a4630'); ell(0, 0, 8, 4, '#8a4a2a'); });
      atent(-392, -150, 60, 38, 0.2, '#b8a888'); atent(-330, -196, 60, 38, -0.3, '#a89878'); atent(-396, 170, 60, 38, -0.2, '#b8a888'); atent(-322, 214, 60, 38, 0.3, '#a89878');
      for (let i = 0; i < 5; i++) box(-430 + i * 20, 96 + (i % 2) * 6, 11, 24, ['#7a4a3a', '#4a5a7a', '#5a6a4a'][i % 3], 'rgba(0,0,0,0.4)');
      for (let i = 0; i < 6; i++) logSeat(-420 + (i % 3) * 4, -70 - i * 7, 0, 16); stone(-432, 40, 20, B.rock); stone(-300, -120, 12, B.rock);
      person(-290, -230, -0.6, '#5a6a7a', { spear: 1, helm: '#9aa0a8' }); person(290, 250, 0.4, '#5a6a7a', { spear: 1, helm: '#9aa0a8' });
      horse(-306, 130, 1.2, '#6a4a30'); disc(-296, 150, 2.4, '#4a3a28');
    },
    // an open forge under a timber roof, a glowing hearth, anvils, a coal heap, racks of arms
    smith: function (Y) {
      court('#5e5a56', 'pave');
      for (let i = 0; i < 40; i++) ell((rnd() - 0.5) * 500, (rnd() - 0.5) * 440, 3 + rnd() * 9, 2 + rnd() * 5, 'rgba(20,18,18,0.35)', rnd() * 3);
      for (let i = 0; i < 9; i++) at((rnd() - 0.5) * 420, (rnd() - 0.5) * 400, rnd() * TAU, function () { c.strokeStyle = 'rgba(190,196,204,0.5)'; c.lineWidth = 2; c.beginPath(); c.arc(0, 0, 6, 0.6, TAU - 0.6); c.stroke(); });
      yards(Y);
      pave(290, -190, 150, 190, '#7a7268', 22);
      at(372, -148, 0, function () { box(-40, -34, 80, 60, '#5e5850'); disc(0, -4, 22, '#2a1c16', 'rgba(0,0,0,0.6)'); disc(0, -4, 16, '#e8601e', 0); disc(-2, -6, 9, '#ffc040', 0); box(22, -30, 14, 14, '#4a443e'); box(25, -27, 8, 8, '#1a1614', 0); });
      A.push({ k: 'glow', x: 372, y: -152, r: 70, col: '#ff7a20', a: 0.26, rate: 4 }); A.push({ k: 'smoke', x: 401, y: -171, o: 1, dark: 1 }); A.push({ k: 'spark', x: 336, y: -84 });
      anvil(336, -84, 0.3); anvil(400, -76, -0.5); box(300, -130, 16, 44, '#5a4630'); box(303, -127, 10, 38, '#3a6a8a', 0);
      at(418, -30, 0, function () { disc(0, 0, 11, '#8a8880'); disc(0, 0, 3, '#4a3a28'); line([[-14, 8], [14, 8]], '#5a4630', 3); });
      person(350, -96, 2.4, '#5a3a2a'); person(386, -62, -1, '#6a4a3a');
      for (const p of [[292, -192], [438, -192], [292, -4], [438, -4]]) disc(p[0], p[1], 5, '#5a4630');
      at(365, -206, 0, function () { c.fillStyle = 'rgba(0,0,0,0.2)'; c.fillRect(-76, 2, 156, 26); box(-80, -8, 156, 26, '#6a4c30'); c.strokeStyle = 'rgba(0,0,0,0.3)'; c.lineWidth = 1; c.beginPath(); for (let i = 1; i < 13; i++) { c.moveTo(-80 + i * 12, -8); c.lineTo(-80 + i * 12, 18); } c.stroke(); snowOn(0, 4, 150, 30); });
      for (let i = 0; i < 26; i++) ell(330 + rnd() * 70, 40 + rnd() * 36, 5 + rnd() * 5, 4 + rnd() * 3, i % 5 ? '#1e1c1c' : '#3a3636', rnd() * 3);
      house(380, 150, 96, 62, 0, '#6a5a4a', { chim: 1, door: -1, sign: '#c8ccd0' }); rack(300, 110, 1.57, 5); rack(300, 190, 1.57, 5);
      for (let i = 0; i < 4; i++) at(310 + i * 26, 232, 0, function () { ell(2, 3, 8, 8, 'rgba(0,0,0,0.22)'); disc(0, 0, 8, ['#8a3a2e', '#3a5a8a', '#c8a040', '#4a6a4a'][i]); disc(0, 0, 2.6, '#c8ccd0'); });
      barrel(430, 226); barrel(418, 236, 6, '#3a6a8a'); flag(288, 20, '#4a4e56', 22, 1);
      // the other side: the smith's wagons, ingots, the farrier
      wagon(-380, -180, 0.15, '#5a4630', null, 1.3); for (let i = 0; i < 5; i++) box(-410 + i * 13, -190 + (i % 2) * 8, 10, 6, '#8a909a'); wagon(-384, -110, -0.1, '#6a4a2c', '#8a8274', 1.25);
      fence([[-440, -50], [-300, -50], [-300, 40], [-440, 40]]); horse(-360, -6, 0.2, '#7a5a3a'); horse(-410, 10, -0.3, '#2e2a26'); person(-336, 12, Math.PI, '#5a3a2a'); anvil(-318, 24, 1); hay(-424, -34, 0.1);
      for (let i = 0; i < 3; i++) at(-410 + i * 40, 96, 0, function () { line([[0, -14], [0, 14]], '#5a4630', 2.4); ell(2, 3, 9, 7, 'rgba(0,0,0,0.22)'); ell(0, 0, 9, 7, '#9aa0a8'); c.strokeStyle = OUT; c.lineWidth = 1; c.stroke(); disc(0, -1, 3.4, '#b8bec6'); });
      at(-330, 170, 0, function () { box(-36, -26, 72, 52, '#7a7268'); for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) box(-30 + i * 16, -20 + j * 15, 12, 9, (i + j) % 2 ? '#b87a3a' : '#9aa0a8', 'rgba(0,0,0,0.4)'); });
      atent(-404, 190, 58, 38, 0, '#8a8274'); firepit(-306, 100, 0.8); crate(-430, 236, 12); crate(-416, 244, 10, 0.4); barrel(-296, 232); flag(-288, -214, '#4a4e56', 22, 1);
    },
    // the apothecary: a painted wagon with shelves of bottles, cauldrons at the boil, drying racks and herb beds
    apothecary: function (Y) {
      court(sh(Y, -0.04));
      for (let i = 0; i < 9; i++) ell((rnd() - 0.5) * 440, (rnd() - 0.5) * 400, 14 + rnd() * 18, 9 + rnd() * 10, ['rgba(90,200,106,0.22)', 'rgba(160,90,216,0.22)', 'rgba(232,106,58,0.2)'][i % 3], rnd() * 3);
      for (let i = 0; i < 70; i++) ell((rnd() - 0.5) * 500, (rnd() - 0.5) * 440, 2.6, 1.3, ['#6a9a4a', '#8ab85a', '#c8a0d8', '#e8d070'][(rnd() * 4) | 0], rnd() * 3);
      yards(Y);
      wagon(372, -130, Math.PI / 2, '#2e6a4a', '#3a8a5e', 2.1);
      at(372, -130, 0, function () { c.strokeStyle = '#e8c060'; c.lineWidth = 2; c.strokeRect(-26, -52, 52, 86); disc(0, -10, 10, '#e8c060', 'rgba(0,0,0,0.4)'); poly([[-3, -16], [3, -16], [2, -10], [6, -4], [-6, -4], [-2, -10]], '#3a8a5e', 0); });
      at(318, -130, 0, function () { c.fillStyle = 'rgba(0,0,0,0.22)'; c.fillRect(-9, -40, 24, 90); box(-12, -46, 24, 92, '#8a6a42'); for (let i = 0; i < 11; i++) for (let j = 0; j < 2; j++) disc(-6 + j * 11, -40 + i * 8, 2.8, ['#c84a8a', '#5aa0d8', '#6ac86a', '#e8b838', '#a05ad8', '#e86a3a'][(rnd() * 6) | 0], 'rgba(0,0,0,0.45)'); });
      person(296, -130, 0, '#3a6a4a', { hood: 1 }); lamp(292, -190, '#a0ffb0'); lamp(292, -70, '#a0ffb0');
      cauldron(330, -20, 13, '#5ac86a'); firepit(330, -20, 0.01); cauldron(376, 4, 11, '#a05ad8'); firepit(376, 4, 0.01); cauldron(414, -30, 10, '#e86a3a'); firepit(414, -30, 0.01);
      A.push({ k: 'smoke', x: 330, y: -20, o: 1, col: '140,230,150' }); A.push({ k: 'smoke', x: 376, y: 4, o: 1, col: '190,140,240' });
      table(350, 70, 84, 20, 0, ['#c84a8a', '#5aa0d8', '#6ac86a', '#e8b838', '#a05ad8']); table(410, 104, 20, 54, 0, ['#e8e0d0', '#6ac86a']); person(350, 90, -1.57, '#6a4a7a');
      for (let r = 0; r < 3; r++) { line([[294, 150 + r * 26], [436, 150 + r * 26]], '#5a4630', 2); disc(294, 150 + r * 26, 2.6, '#4a3a28'); for (let i = 0; i < 13; i++) ell(302 + i * 10.5, 156 + r * 26, 2.6, 6, ['#6a8a4a', '#a88a4a', '#8a6aa0', '#5a7a3a'][(rnd() * 4) | 0]); }
      barrel(304, 240, 7, '#5aa0d8'); barrel(320, 246, 7, '#6ac86a'); crate(344, 244, 12); sack(364, 248, '#c8b88a'); flag(288, 230, '#3a8a5e', 22, 1);
      garden(-438, -220, 70, 56, ['#5a9a4a', '#c84a8a']); garden(-360, -220, 66, 56, ['#5a9a4a', '#e8b838']); garden(-438, -156, 70, 56, ['#7ab85a', '#a05ad8']); garden(-360, -156, 66, 56, ['#4a8a5a', '#5aa0d8']);
      garden(-438, -92, 70, 56, ['#5a9a4a', '#e86a3a']); garden(-360, -92, 66, 56, ['#8ab85a', '#f0e4c4']); person(-326, -30, 2.2, '#3a6a4a', { hood: 1 });
      tent(-374, 46, 56, '#3a8a5e', '#e8dcc0', 12); flag(-374, 46, '#e8c060', 18);
      for (let i = 0; i < 4; i++) { logSeat(-404 + i * 34, 140, 1.57, 16); for (let j = 0; j < 4; j++) disc(-404 + i * 34 + (rnd() - 0.5) * 5, 128 + j * 8, 2.6, i % 2 ? '#c8402e' : '#d8c8a0', 'rgba(0,0,0,0.4)'); }
      table(-340, 206, 70, 22, 0.1, ['#5aa0d8', '#e8e0d0', '#a05ad8']); cauldron(-414, 214, 12, '#5aa0d8'); firepit(-414, 214, 0.01); person(-340, 228, -1.5, '#6a4a7a'); well(-304, 100, 12); lamp(-290, -30, '#a0ffb0'); lamp(-290, 170, '#a0ffb0');
    },
    // a hallowed place: a stepped dais with a statue ringed by pillars, a chapel, a still pool, prayer flags
    shrine: function (Y) {
      court('#7a726a', 'pave');
      // the proving ground: dark stone, a red sunburst, an iron boss at its heart
      disc(0, 0, 104, '#5e5650', 'rgba(0,0,0,0.3)'); for (let i = 0; i < 12; i++) at(0, 0, i * TAU / 12, function () { poly([[30, -7], [96, 0], [30, 7]], i % 2 ? '#a8261e' : '#48403c', 'rgba(0,0,0,0.25)'); }); disc(0, 0, 30, '#3a3432', 'rgba(0,0,0,0.4)'); disc(0, 0, 17, '#8a1e1a', 0); ring(0, 0, 23, '#c8a040', 2);
      yards(sh(B.ground, -0.08));
      // the right yard: a ring of swords driven point-down round a war-fire, an armoury, racks of arms
      pave(284, -30, 160, 60, '#6e665e', 18);
      disc(366, -120, 92, '#4e4844'); disc(366, -120, 76, '#5c5650'); disc(366, -120, 58, '#48423e'); ring(366, -120, 84, '#a8261e', 3);
      for (let i = 0; i < 12; i++) { const a = i * TAU / 12, x = 366 + Math.cos(a) * 68, y = -120 + Math.sin(a) * 68; at(x, y, a, function () { ell(3, 4, 9, 4, 'rgba(0,0,0,0.25)'); box(-9, -1.5, 15, 3, '#c8ced6'); box(4, -5, 2.6, 10, '#c8a040'); box(6.6, -1.3, 6, 2.6, '#5a3a22'); disc(13.4, 0, 1.9, '#c8a040'); }); }
      firepit(366, -120, 1.7); A.push({ k: 'fire', x: 366, y: -120, s: 1.5 }); A.push({ k: 'glow', x: 366, y: -120, r: 90, col: '#ff5a20', a: 0.22, rate: 3 }); A.push({ k: 'smoke', x: 366, y: -120, o: 1, dark: 1 });
      for (let i = 0; i < 4; i++) { const a = i * TAU / 4 + 0.78; brazier(366 + Math.cos(a) * 96, -120 + Math.sin(a) * 96); }
      house(376, 110, 110, 70, Math.PI / 2, '#6a2a24', { wall: '#8a8078' }); tower(376, 40, 16, '#8a8078', '#6a2a24'); disc(376, 40, 4, '#c8a040');
      rack(300, 30, Math.PI / 2, 4); rack(300, 150, Math.PI / 2, 4); rack(430, 230, 0, 5);
      person(318, 60, 0.3, '#8a2a24', { hood: 1 }); person(306, -24, -1.2, '#5a5a62'); person(322, -18, -1.6, '#6a4a3a');
      crate(300, 216, 12, 0.2); crate(316, 226, 10, 1); barrel(336, 214, 7);
      flag(290, 172, '#a8261e', 26); flag(290, 262, '#a8261e', 26);
      // the left yard: the drill square - dummies, targets, a trophy cairn of skulls, red banners
      pave(-446, -230, 160, 150, '#6e665e', 18);
      for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) dummy(-420 + i * 50, -200 + j * 60);
      target(-300, -90); target(-300, -130); rack(-430, -62, 0, 5);
      at(-370, 60, 0, function () { ell(6, 9, 44, 36, 'rgba(0,0,0,0.26)'); for (let i = 0; i < 10; i++) { const a = i * TAU / 10; stone(Math.cos(a) * 26, Math.sin(a) * 22, 12, '#5a544e'); } stone(0, 0, 22, '#6a645c'); });
      for (let i = 0; i < 7; i++) skull(-370 + (rnd() - 0.5) * 50, 60 + (rnd() - 0.5) * 40, 1.1); skull(-370, 56, 1.5);
      for (let i = 0; i < 6; i++) bone(-370 + (rnd() - 0.5) * 110, 60 + (rnd() - 0.5) * 96);
      brazier(-424, 20); brazier(-316, 20); brazier(-424, 104); brazier(-316, 104);
      for (let i = 0; i < 4; i++) stone(-420 + i * 36 + rnd() * 8, 170 + (i % 2) * 22, 11 + rnd() * 5, '#5e5852');
      rack(-340, 226, 0, 4); person(-312, -62, 2.6, '#5a5a62'); person(-306, 150, 1.2, '#8a2a24', { hood: 1 });
      flag(-290, -200, '#a8261e', 26); flag(-290, -74, '#a8261e', 26); flag(-446, 250, '#a8261e', 22);
    },
    // the altar of pacts: a black slab on a rune circle, braziers of cold flame, jagged obelisks, a smouldering pit
    altar: function (Y) {
      court('#2a2228');
      ring(0, 0, 170, '#8a1e2a', 4); ring(0, 0, 150, '#8a1e2a', 1.6); c.beginPath(); for (let i = 0; i <= 7; i++) { const a = (i * 3 % 7) * TAU / 7 - 1.57, x = Math.cos(a) * 150, y = Math.sin(a) * 150; if (i) c.lineTo(x, y); else c.moveTo(x, y); } c.stroke();
      for (let i = 0; i < 7; i++) { const a = i * TAU / 7 - 1.57; at(Math.cos(a) * 160, Math.sin(a) * 160, a, function () { line([[-6, -6], [6, 0], [-6, 6]], '#c02a40', 2); }); }
      for (let i = 0; i < 10; i++) { let x = (rnd() - 0.5) * 460, y = (rnd() - 0.5) * 420; const pts = [[x, y]]; for (let j = 0; j < 4; j++) { x += (rnd() - 0.5) * 40; y += (rnd() - 0.5) * 40; pts.push([x, y]); } line(pts, '#0e0a0e', 4); line(pts, '#b02a30', 1.4); }
      A.push({ k: 'rune', x: 0, y: 0, r: 170, col: '220,40,60' }); A.push({ k: 'glow', x: 0, y: 0, r: 160, col: '#e02a40', a: 0.07, rate: 1 });
      yards('#2a2228');
      disc(366, -70, 98, '#1c161c', 'rgba(0,0,0,0.6)'); c.strokeStyle = '#8a1e2a'; c.lineWidth = 3; c.beginPath(); c.arc(366, -70, 84, 0, TAU); c.stroke(); c.lineWidth = 1.4; c.beginPath(); c.arc(366, -70, 74, 0, TAU); c.stroke();
      c.beginPath(); for (let i = 0; i <= 7; i++) { const a = (i * 3 % 7) * TAU / 7 - 1.57, x = 366 + Math.cos(a) * 74, y = -70 + Math.sin(a) * 74; if (i) c.lineTo(x, y); else c.moveTo(x, y); } c.stroke();
      A.push({ k: 'rune', x: 366, y: -70, r: 84, col: '220,40,60' });
      for (let i = 0; i < 7; i++) { const a = i * TAU / 7 - 1.57; brazier(366 + Math.cos(a) * 92, -70 + Math.sin(a) * 92, i % 2 ? '#a050f0' : '#50e090'); }
      at(366, -70, 0.2, function () { c.fillStyle = 'rgba(0,0,0,0.4)'; c.fillRect(-30, -14, 68, 40); box(-36, -22, 72, 44, '#0e0c10'); box(-30, -16, 60, 32, '#221c26', 'rgba(140,40,60,0.8)'); ell(4, 0, 12, 7, '#7a1420'); ell(16, 6, 4, 2.4, '#7a1420'); line([[-22, -8], [-10, -8]], '#c8ccd0', 1.8); skull(-18, 6, 0.9); });
      A.push({ k: 'glow', x: 366, y: -70, r: 60, col: '#e02a40', a: 0.2, rate: 1.4 });
      const ob = function (x, y, r, a) { at(x, y, a, function () { poly([[r * 0.5 + 5, r * 0.3 + 8], [r * 2.2, r * 1.6], [-r * 0.4 + 5, r * 0.5 + 8]], 'rgba(0,0,0,0.3)', 0); poly([[-r, 0], [-r * 0.4, -r * 0.8], [r * 0.6, -r * 0.5], [r, r * 0.3], [0, r * 0.9]], '#1a161e'); poly([[-r * 0.6, -r * 0.1], [-r * 0.2, -r * 0.6], [r * 0.4, -r * 0.3], [0, r * 0.4]], '#3a3040', 0); line([[-r * 0.3, -r * 0.2], [r * 0.2, 0], [-r * 0.1, r * 0.4]], '#c02a40', 1.2); }); };
      ob(300, 70, 15, 0.3); ob(428, 80, 19, 1.2); ob(350, 130, 13, 2); ob(404, 180, 22, 0.7); ob(306, 204, 17, 2.6); ob(430, -210, 16, 1); ob(296, -214, 13, 0.2);
      for (let i = 0; i < 5; i++) { const x = 296 + i * 30, y = 248 - (i % 2) * 14; line([[x, y - 10], [x, y + 8]], '#3a2a1c', 2.4); skull(x, y - 12, 1); }
      for (let i = 0; i < 8; i++) bone(300 + rnd() * 130, 100 + rnd() * 120);
      person(318, -8, -1, '#3a1a2a', { hood: 1 }); person(340, 10, -1.3, '#3a1a2a', { hood: 1 }); person(392, 12, -1.9, '#3a1a2a', { hood: 1 });
      // the pit
      ell(-362, -110, 84, 70, '#141014'); ell(-362, -110, 68, 55, '#3a0e14'); ell(-362, -110, 48, 38, '#8a1820'); ell(-366, -114, 26, 20, '#e0402a');
      A.push({ k: 'glow', x: -362, y: -110, r: 100, col: '#e02a20', a: 0.22, rate: 0.9 }); A.push({ k: 'smoke', x: -362, y: -110, o: 1, dark: 1 }); A.push({ k: 'smoke', x: -340, y: -96, o: 1, dark: 1 });
      for (let i = 0; i < 10; i++) { const a = i * TAU / 10; stone(-362 + Math.cos(a) * 82, -110 + Math.sin(a) * 68, 9 + rnd() * 5, '#3a3040'); }
      ob(-420, 20, 20, 0.4); ob(-330, 40, 15, 1.8); ob(-296, -214, 14, 2.4); ob(-432, -226, 17, 0.9); ob(-384, 100, 24, 1.1); ob(-300, 150, 16, 0.1); ob(-420, 196, 19, 2.2); ob(-340, 232, 14, 1.5);
      line([[-384, 100], [-330, 40]], '#4a4a52', 1.6); line([[-384, 100], [-420, 196]], '#4a4a52', 1.6); line([[-300, 150], [-340, 232]], '#4a4a52', 1.6);
      for (let i = 0; i < 14; i++) ell(-376 + rnd() * 50, 150 + rnd() * 34, 5, 3, '#d8d4c0', rnd() * 3); skull(-352, 160, 1.3); skull(-366, 172, 1.1); skull(-340, 176, 1);
      brazier(-290, -30, '#a050f0'); brazier(-290, 90, '#50e090'); brazier(290, -200, '#a050f0'); for (let i = 0; i < 6; i++) bone(-430 + rnd() * 130, -30 + rnd() * 40);
    },
    // a monster's lair: a great rock mound with a black cave mouth, the bones of its meals, the glint of a hoard
    lair: function (Y) {
      court(sh(B.road, -0.22));
      c.lineCap = 'round'; line([[-300, 130], [-180, 96], [-40, 40], [120, -30], [270, -66]], 'rgba(90,16,16,0.4)', 26); line([[-300, 130], [-180, 96], [-40, 40], [120, -30], [270, -66]], 'rgba(60,8,8,0.35)', 9); c.lineCap = 'butt';
      for (const g of [[-120, -150, 0.5], [90, 140, -0.4], [-30, 190, 1.1], [170, -160, 2]]) at(g[0], g[1], g[2], function () { for (let i = -1; i <= 1; i++) { line([[-34, i * 11], [34, i * 11 + 5]], 'rgba(10,6,6,0.55)', 4.4); line([[-30, i * 11 - 1.4], [30, i * 11 + 3.6]], 'rgba(255,255,255,0.08)', 1.2); } });
      for (let i = 0; i < 22; i++) bone((rnd() - 0.5) * 480, (rnd() - 0.5) * 430); for (let i = 0; i < 5; i++) skull((rnd() - 0.5) * 440, (rnd() - 0.5) * 400, 1.2 + rnd() * 0.5);
      for (let i = 0; i < 8; i++) ell((rnd() - 0.5) * 460, (rnd() - 0.5) * 420, 12 + rnd() * 16, 7 + rnd() * 8, 'rgba(90,16,16,0.35)', rnd() * 3);
      yards(sh(B.ground, -0.14));
      for (let i = 0; i < 12; i++) { const a = i * TAU / 12; stone(378 + Math.cos(a) * 76, -70 + Math.sin(a) * 120, 34 + rnd() * 16, B.rock); }
      for (let i = 0; i < 9; i++) { const a = i * TAU / 9 + 0.3; stone(384 + Math.cos(a) * 36, -70 + Math.sin(a) * 70, 40 + rnd() * 14, sh(B.rock, 0.06)); }
      stone(392, -70, 56, sh(B.rock, 0.1));
      poly([[272, -124], [330, -116], [352, -70], [330, -22], [272, -14]], '#0a080a', 0); ell(312, -70, 40, 50, '#0a080a'); ell(300, -70, 22, 34, '#000000');
      for (let i = 0; i < 6; i++) poly([[284 + i * 9, -118 + Math.abs(i - 2.5) * 3], [288 + i * 9, -104], [292 + i * 9, -118 + Math.abs(i - 2.5) * 3]], '#d8d4c0', 'rgba(0,0,0,0.5)');
      for (let i = 0; i < 6; i++) poly([[284 + i * 9, -22 - Math.abs(i - 2.5) * 3], [288 + i * 9, -36], [292 + i * 9, -22 - Math.abs(i - 2.5) * 3]], '#d8d4c0', 'rgba(0,0,0,0.5)');
      A.push({ k: 'eyes', x: 318, y: -70 }); A.push({ k: 'glint', x: 300, y: -70, r: 22 }); A.push({ k: 'glow', x: 300, y: -70, r: 30, col: '#e8b838', a: 0.16, rate: 1.1 });
      for (let i = 0; i < 9; i++) ell(276 + rnd() * 16, -92 + rnd() * 44, 2, 1.6, '#f0c840');
      for (let i = 0; i < 3; i++) line([[278 + i * 8, 6], [298 + i * 8, 40]], 'rgba(20,10,10,0.6)', 2.4);
      for (let i = 0; i < 16; i++) bone(280 + rnd() * 150, 70 + rnd() * 170); skull(300, 90, 1.5); skull(340, 130, 1.2); skull(410, 150, 1.4); skull(316, 216, 1.1); skull(372, 236, 1.3);
      at(380, 190, 0.4, function () { line([[-34, 0], [34, 0]], '#d8d4c0', 3.4); for (let i = -3; i <= 3; i++) { c.strokeStyle = '#d8d4c0'; c.lineWidth = 2.2; c.beginPath(); c.moveTo(i * 9, 0); c.quadraticCurveTo(i * 9 + 4, -16, i * 9 - 3, -22); c.moveTo(i * 9, 0); c.quadraticCurveTo(i * 9 + 4, 16, i * 9 - 3, 22); c.stroke(); } skull(44, 0, 2.2); });
      for (let i = 0; i < 7; i++) ell(290 + rnd() * 120, 60 + rnd() * 170, 10 + rnd() * 12, 6 + rnd() * 6, 'rgba(90,16,16,0.4)', rnd() * 3);
      // what it left of a caravan
      at(-372, -150, 0.5, function () { wagon(0, 0, 0, '#5a4630', null, 1.3); });
      at(-372, -150, 0, function () { line([[-30, -24], [26, 22]], '#3a2a1c', 3); for (let i = 0; i < 4; i++) crate(-50 + i * 30 + rnd() * 8, 40 + rnd() * 20, 11, rnd() * 3); disc(52, -34, 13, '#2e241c'); disc(52, -34, 9, '#6a5236'); disc(52, -34, 2.6, '#2e241c'); });
      for (let i = 0; i < 5; i++) at(-420 + i * 28 + rnd() * 8, -40 + rnd() * 30, -1.57 + (rnd() - 0.5), function () { line([[-10, 0], [10, 0]], i % 2 ? '#c8ccd0' : '#5a4630', 2); if (i % 2) line([[-5, -3], [-5, 3]], '#8a6a42', 2); else poly([[10, -2.5], [16, 0], [10, 2.5]], '#c8ccd0', 0); });
      for (let i = 0; i < 3; i++) at(-408 + i * 44, 20, rnd() * 3, function () { ell(2, 3, 9, 9, 'rgba(0,0,0,0.22)'); disc(0, 0, 9, ['#8a3a2e', '#3a5a8a', '#4a6a4a'][i]); line([[-6, -5], [5, 7]], 'rgba(0,0,0,0.5)', 1.6); disc(0, 0, 2.6, '#9aa0a8'); });
      ell(-366, 130, 60, 50, sh(B.ground, -0.4)); ell(-366, 130, 44, 36, '#0a080a'); ell(-370, 126, 24, 18, '#000000'); A.push({ k: 'eyes', x: -366, y: 130, small: 1 });
      for (let i = 0; i < 10; i++) { const a = i * TAU / 10; stone(-366 + Math.cos(a) * 58, 130 + Math.sin(a) * 48, 10 + rnd() * 6, B.rock); }
      for (let i = 0; i < 12; i++) bone(-436 + rnd() * 150, 40 + rnd() * 210); skull(-300, 70, 1.3); skull(-426, 216, 1.2); skull(-296, 220, 1.4);
      for (let i = 0; i < 5; i++) ell(-430 + rnd() * 130, -100 + rnd() * 300, 10 + rnd() * 12, 6 + rnd() * 6, 'rgba(90,16,16,0.4)', rnd() * 3);
      for (const w of [[-300, -220, 26], [430, 230, 22], [-436, 250, 20]]) { c.strokeStyle = 'rgba(225,230,235,0.5)'; c.lineWidth = 0.8; c.beginPath(); for (let i = 0; i < 8; i++) { const a = i * TAU / 8; c.moveTo(w[0], w[1]); c.lineTo(w[0] + Math.cos(a) * w[2], w[1] + Math.sin(a) * w[2]); for (const q of [0.4, 0.7, 1]) { c.moveTo(w[0] + Math.cos(a) * w[2] * q, w[1] + Math.sin(a) * w[2] * q); c.lineTo(w[0] + Math.cos(a + TAU / 8) * w[2] * q, w[1] + Math.sin(a + TAU / 8) * w[2] * q); } } c.stroke(); }
    },
    // the moneylender: a stone counting house behind a wall, a strongbox wagon, guards, scales under an awning
    moneylender: function (Y) {
      court('#807a70', 'pave');
      disc(0, 0, 90, '#6e685e', 'rgba(0,0,0,0.3)'); disc(0, 0, 78, '#c8a040', 'rgba(0,0,0,0.3)'); disc(0, 0, 64, '#e8c05a', 0); ring(0, 0, 52, '#b08a30', 3);
      box(-9, -34, 18, 68, '#b08a30', 0); box(-26, -26, 52, 12, '#b08a30', 0); box(-26, 14, 52, 12, '#b08a30', 0);
      for (let i = 0; i < 24; i++) { const a = i * TAU / 24; disc(Math.cos(a) * 71, Math.sin(a) * 71, 2.4, '#b08a30', 0); }
      yards(Y);
      pave(286, -214, 160, 300, '#8a8478', 22);
      house(378, -130, 120, 96, Math.PI / 2, '#4a5260', { wall: '#a8a294', chim: 1 }); tower(326, -196, 17, '#a8a294', '#4a5260'); tower(326, -64, 17, '#a8a294', '#4a5260');
      at(318, -130, 0, function () { box(-6, -13, 10, 26, '#3a2a1c'); c.fillStyle = '#c8a040'; c.fillRect(-6, -9, 10, 2); c.fillRect(-6, 7, 10, 2); disc(-12, 0, 9, '#e8b838', 'rgba(0,0,0,0.5)'); disc(-12, 0, 5.6, '#f8dc70', 0); });
      wall([[288, 86], [288, -216], [444, -216]], '#9a9488', 10); wall([[288, 86], [444, 86]], '#9a9488', 10);
      person(300, -150, Math.PI, '#3a3a4a', { spear: 1, helm: '#b8bec6' }); person(300, -110, Math.PI, '#3a3a4a', { spear: 1, helm: '#b8bec6' }); flag(288, -216, '#e8b838', 22, 1); flag(288, 86, '#e8b838', 22, 1);
      at(366, 20, 0, function () { c.filter = 'blur(4px)'; c.fillStyle = 'rgba(0,0,0,0.36)'; c.fillRect(-56, -22, 120, 56); c.filter = 'none'; for (let i = 0; i < 10; i++) box(-60 + i * 12, -28, 12, 56, i % 2 ? '#e8dcc0' : '#2e4a6a', 0); c.strokeStyle = OUT; c.lineWidth = 1.3; c.strokeRect(-60, -28, 120, 56); snowOn(0, 0, 110, 50); });
      table(336, 62, 60, 16, 0, ['#e8b838', '#f8dc70', '#e8b838']); person(336, 74, -1.57, '#2e2a3a'); chest(390, 60, 0, 1); chest(410, 64, 0.3, 1); chest(426, 56, -0.2);
      wagon(370, 160, 0.05, '#3a3a40', '#5a5a62', 1.4); at(370, 160, 0.05, function () { c.strokeStyle = '#c8a040'; c.lineWidth = 2; c.strokeRect(-38, -20, 62, 40); disc(-8, 0, 5, '#c8a040', 'rgba(0,0,0,0.5)'); });
      horse(440, 152, 0.05, '#2e2a26'); horse(440, 172, 0.05, '#2e2a26'); person(318, 170, 0, '#3a3a4a', { spear: 1, helm: '#b8bec6' }); person(400, 206, -1.5, '#3a3a4a', { spear: 1, helm: '#b8bec6' });
      for (let i = 0; i < 6; i++) chest(300 + (i % 3) * 20, 226 + ((i / 3) | 0) * 16, 0, i === 4); lamp(290, 120, '#ffd070'); lamp(290, 250, '#ffd070');
      // the other side: the guards' quarters, the debtors' queue, the stable
      house(-380, -160, 110, 64, 0, '#5a4a40', { door: 1, chim: 1, wall: '#8a8478' }); fence([[-440, -90], [-300, -90], [-300, -20], [-440, -20]]); horse(-400, -60, 0, '#6a4a30'); horse(-350, -50, 0.2, '#8a8478'); hay(-426, -34, 0); hay(-322, -76, 1.2);
      tent(-382, 60, 48, '#2e4a6a', '#e8dcc0', 10); flag(-382, 60, '#e8b838', 18);
      table(-300, 80, 16, 50, 0, ['#e8b838', '#f8dc70']); person(-314, 80, 0, '#2e2a3a');
      for (let i = 0; i < 4; i++) person(-282, 110 + i * 14, -1.57 + rnd() * 0.3, ['#6a5a3a', '#5a4a4a', '#7a6a5a', '#4a5a4a'][i]);
      at(-380, 180, 0, function () { box(-44, -30, 88, 60, '#8a8478'); box(-38, -24, 76, 48, '#5a5a62'); for (let i = 0; i < 6; i++) line([[-38 + i * 15, -24], [-38 + i * 15, 24]], '#2a2a2e', 2); disc(0, 0, 9, '#c8a040', 'rgba(0,0,0,0.5)'); });
      person(-322, 180, Math.PI, '#3a3a4a', { spear: 1, helm: '#b8bec6' }); person(-300, -200, 0.6, '#3a3a4a', { spear: 1, helm: '#b8bec6' }); barrel(-430, 236); barrel(-418, 244); crate(-300, 240, 12); lamp(-290, -110, '#ffd070'); lamp(-290, 30, '#ffd070'); lamp(-290, 210, '#ffd070');
    },
    // something on the road: a crossroads with a signpost, an overturned cart, a ruined tower, an old well
    event: function (Y) {
      c.fillStyle = B.road; c.fillRect(-440, -34, 880, 68); for (let x = -440; x <= 440; x += 26) { ell(x, -34, 18, 6 + rnd() * 8, B.road); ell(x, 34, 18, 6 + rnd() * 8, B.road); }
      c.strokeStyle = 'rgba(0,0,0,0.12)'; c.lineWidth = 3; for (const yy of [-14, 14]) { c.beginPath(); c.moveTo(-440, yy); c.lineTo(440, yy + 3); c.stroke(); }
      for (let i = 0; i < 40; i++) ell((rnd() - 0.5) * 880, (rnd() - 0.5) * 56, 2 + rnd() * 3, 1.4 + rnd() * 2, sh(B.road, rnd() < 0.5 ? -0.16 : 0.12));
      yards(sh(B.ground, -0.06), 1, -240, -60); yards(sh(B.ground, -0.06), -1, 60, 250);
      // the ruined tower
      disc(372, -150, 62, '#7a756c'); disc(372, -150, 46, sh(B.ground, -0.3), 'rgba(0,0,0,0.5)'); c.fillStyle = sh(B.ground, -0.06); c.beginPath(); c.moveTo(372, -150); c.arc(372, -150, 66, 0.4, 1.9); c.closePath(); c.fill();
      c.setLineDash([9, 6]); c.strokeStyle = '#9a958c'; c.lineWidth = 6; c.beginPath(); c.arc(372, -150, 54, 2.1, 6.5); c.stroke(); c.setLineDash([]);
      for (let i = 0; i < 12; i++) stone(350 + rnd() * 80, -100 + rnd() * 36, 5 + rnd() * 7, '#7a756c'); bush(430, -216, 16, B.tree); bush(300, -226, 12, B.tree); firepit(372, -150, 0.9); bed(350, -170, 0.4, '#5a4a3a'); sack(394, -162);
      // signpost and a stranger
      at(292, -52, 0, function () { ell(4, 6, 6, 4, 'rgba(0,0,0,0.25)'); for (const a of [-0.3, 1.2, 2.9, 4.4]) at(0, 0, a, function () { poly([[2, -3], [22, -3], [27, 0], [22, 3], [2, 3]], '#8a6a42'); }); disc(0, 0, 3.4, '#4a3a28'); });
      person(308, -40, 2.4, '#3a3a4a', { hood: 1 }); lamp(300, -58, '#b0e0ff');
      // the overturned cart
      at(-360, 130, 0.9, function () { c.filter = 'blur(4px)'; c.fillStyle = 'rgba(0,0,0,0.36)'; c.fillRect(-34, -14, 76, 40); c.filter = 'none'; box(-38, -20, 76, 40, '#6a4a2c'); c.strokeStyle = 'rgba(0,0,0,0.3)'; c.lineWidth = 1; c.beginPath(); for (let i = 1; i < 8; i++) { c.moveTo(-38 + i * 9.5, -20); c.lineTo(-38 + i * 9.5, 20); } c.stroke(); line([[-38, 0], [38, 0]], '#3a2a1c', 3); disc(-22, -30, 13, '#2e241c'); disc(-22, -30, 9, '#6a5236'); for (let i = 0; i < 6; i++) line([[-22, -30], [-22 + Math.cos(i * 1.05) * 12, -30 + Math.sin(i * 1.05) * 12]], '#2e241c', 1.4); });
      for (let i = 0; i < 6; i++) crate(-330 + rnd() * 50, 150 + rnd() * 70, 9 + rnd() * 4, rnd() * 3); for (let i = 0; i < 4; i++) sack(-420 + rnd() * 60, 180 + rnd() * 50); barrel(-300, 226); barrel(-312, 96, 6, '#8a3a2e');
      for (let i = 0; i < 9; i++) disc(-340 + rnd() * 60, 170 + rnd() * 50, 2, ['#c8402e', '#e8b838', '#6ac86a'][i % 3], 0);
      well(-390, -110, 17); stone(-420, -180, 20, B.rock); at(-320, -170, 0, function () { stone(0, 0, 18, '#8a8478'); line([[-5, -6], [3, -8], [5, 0], [-3, 4]], 'rgba(120,220,255,0.8)', 1.4); });
      A.push({ k: 'glow', x: -320, y: -170, r: 30, col: '#70d0ff', a: 0.22, rate: 1.3 }); A.push({ k: 'wisp', x: -330, y: -120 }); A.push({ k: 'wisp', x: 330, y: 150 }); A.push({ k: 'wisp', x: 0, y: -200, o: 1 });
      for (let i = 0; i < 4; i++) stone(300 + i * 36 + rnd() * 10, 110 + (i % 2) * 30 + rnd() * 10, 12 + rnd() * 8, B.rock); bush(420, 200, 18, B.tree); bush(310, 220, 13, B.tree);
    },
    // sanctuary: a domed temple and a cloister garden, white walls, a fountain, a marble court across the road
    sanctuary: function (Y) {
      pave(-262, -214, 524, 428, '#d8d2c0', 26);
      c.strokeStyle = 'rgba(200,160,60,0.5)'; c.lineWidth = 3; c.beginPath(); c.arc(0, 0, 150, 0, TAU); c.stroke(); c.lineWidth = 1.6; c.beginPath(); c.arc(0, 0, 136, 0, TAU); c.stroke();
      c.beginPath(); for (let i = 0; i < 12; i++) { const a = i * TAU / 12; c.moveTo(Math.cos(a) * 60, Math.sin(a) * 60); c.lineTo(Math.cos(a) * 136, Math.sin(a) * 136); } c.arc(0, 0, 60, 0, TAU); c.stroke();
      pave(258, -262, 200, 524, '#e4dece', 22); ground(function () { pave(-458, -262, 200, 524, '#e4dece', 22); });
      // the temple
      at(372, -96, 0, function () { c.fillStyle = 'rgba(0,0,0,0.25)'; c.fillRect(-76, -106, 170, 230); box(-84, -116, 170, 230, '#ece6d6'); box(-70, -102, 142, 202, '#dcd6c6', 'rgba(0,0,0,0.3)'); });
      for (let i = 0; i < 8; i++) { pillar(296, -200 + i * 30, 7, '#f4eede'); }
      disc(376, -96, 66, '#c8a040'); for (let i = 0; i < 16; i++) { c.fillStyle = i % 2 ? '#e8c05a' : '#d8ae48'; c.beginPath(); c.moveTo(376, -96); c.arc(376, -96, 62, i * TAU / 16, (i + 1) * TAU / 16); c.closePath(); c.fill(); }
      c.fillStyle = 'rgba(0,0,0,0.12)'; c.beginPath(); c.moveTo(376, -96); c.arc(376, -96, 62, 0.3, 2.5); c.closePath(); c.fill(); disc(366, -106, 26, 'rgba(255,244,190,0.5)', 0); disc(376, -96, 8, '#fff0b0'); snowOn(376, -100, 90, 90);
      A.push({ k: 'beam', x: 376, y: -96, r: 110, col: '255,236,160', o: 1 });
      tower(304, -224, 17, '#ece6d6', '#c8a040'); tower(304, 30, 17, '#ece6d6', '#c8a040'); flag(304, -224, '#f8dc70', 22, 1); flag(304, 30, '#f8dc70', 22, 1);
      house(388, 150, 100, 66, 0, '#b89a5a', { wall: '#ece6d6', door: -1 }); bush(304, 110, 13, '#4a9a5a'); bush(304, 190, 13, '#4a9a5a'); bush(320, 244, 15, '#4a9a5a'); bush(430, 236, 15, '#4a9a5a');
      person(318, -60, Math.PI, '#f4eede', { hood: 1 }); person(318, -130, Math.PI, '#f4eede', { hood: 1 }); person(330, 150, 2.6, '#e8c05a', { hood: 1 });
      // the cloister garden and its fountain
      wall([[-292, -226], [-448, -226]], '#ece6d6', 10); wall([[-292, 226], [-448, 226]], '#ece6d6', 10);
      for (let i = 0; i < 9; i++) pillar(-292, -200 + i * 50, 7, '#f4eede');
      box(-440, -200, 130, 400, '#5a9a52', 0); for (let i = 0; i < 30; i++) ell(-436 + rnd() * 122, -196 + rnd() * 392, 8 + rnd() * 14, 5 + rnd() * 8, i % 2 ? '#68aa5c' : '#4f8c48', rnd() * 3);
      pave(-384, -200, 22, 400, '#e4dece', 16); pave(-440, -12, 130, 24, '#e4dece', 16);
      disc(-372, 0, 46, '#e4dece'); disc(-372, 0, 38, '#5aa0d0', 'rgba(0,0,0,0.3)'); disc(-376, -4, 24, '#7ab8e0', 0); disc(-372, 0, 9, '#f4eede'); disc(-372, 0, 4, '#c8a040');
      A.push({ k: 'ripple', x: -372, y: 0, r: 34 }); A.push({ k: 'fount', x: -372, y: 0 });
      for (const p of [[-420, -150], [-330, -150], [-420, -70], [-330, -70], [-420, 80], [-330, 80], [-420, 160], [-330, 160]]) bush(p[0], p[1], 15, '#3f8a4a');
      for (let i = 0; i < 30; i++) disc(-436 + rnd() * 122, -196 + rnd() * 392, 1.8, ['#f4f0d8', '#f0d060', '#f0a0c0', '#b8a0f0'][(rnd() * 4) | 0], 0);
      for (const p of [[-420, -110], [-330, 120]]) at(p[0], p[1], 0, function () { c.fillStyle = 'rgba(0,0,0,0.2)'; c.fillRect(-12, -2, 28, 10); box(-14, -5, 28, 10, '#ece6d6'); });
      person(-398, 30, 0.4, '#f4eede', { hood: 1 }); person(-344, -30, 2.4, '#e8c05a', { hood: 1 });
      for (const yy of [-214, 214]) { tower(-262, yy, 14, '#ece6d6', '#c8a040'); tower(262, yy, 14, '#ece6d6', '#c8a040'); }
      A.push({ k: 'arch', y: -214, o: 1 }); A.push({ k: 'glow', x: 0, y: 0, r: 150, col: '#fff0b0', a: 0.1, rate: 0.7 });
      lamp(-262, -100, '#fff0b0'); lamp(262, -100, '#fff0b0'); lamp(-262, 100, '#fff0b0'); lamp(262, 100, '#fff0b0');
    },
  };

  // paint the unmoving part of a site into c (origin at the site's centre); returns the list of things that move
  function paint(ctx, type, biome) {
    c = ctx; B = biome; SNOW = (biome.kin || biome.id) === 'frostpeak';
    let seed = 977; for (let i = 0; i < type.length; i++) seed = (seed * 31 + type.charCodeAt(i)) >>> 0;
    const Y = (biome.kin || biome.id) === 'frostpeak' ? '#c4ced6' : sh(biome.road, -0.05), build = BUILD[type] || BUILD.event, m = musterAt(type);
    const run = function () { rs = seed; A = []; build(Y); return A; };
    if (!m) { const all = run(); c = null; A = null; return all; }
    const split = MG[type], out = [];
    // the road and the right yard, as they are
    YCOL = null; PROPS = false;
    c.save(); c.beginPath(); c.rect(-266, -HALF - 20, 770, HALF * 2 + 40); c.clip();
    for (const a of run()) if (!(a.x < -266)) out.push(a);
    c.restore();
    // the left yard: its ground, then what stands on it, smaller, above and below the muster ground
    c.save(); c.beginPath(); c.rect(-480, -HALF - 20, 214, HALF * 2 + 40); c.clip();
    rs = seed + 7; A = [];
    if (type === 'sanctuary') pave(-458, -262, 200, 524, '#e4dece', 22); else if (YCOL) yards(YCOL, -1);
    for (const low of [0, 1]) {
      const py = low ? 262 : -262;
      c.save(); c.translate(MX, py); c.scale(MK, MK); c.translate(-MX, -py);
      c.beginPath(); if (low) c.rect(-500, split, 234, 320 - split); else c.rect(-500, -320, 234, split + 320); c.clip();
      PROPS = true; const L = run(); PROPS = false;
      c.restore();
      for (const a of L) if (a.x < -266 && (low ? a.y >= split : a.y < split)) { a.x = MX + (a.x - MX) * MK; a.y = py + (a.y - py) * MK; out.push(a); }
    }
    A = out; rs = seed + 13;
    musterGround(m, type);
    c.restore();
    c = null; A = null; return out;
  }
  // the muster ground itself: trodden earth roped off from the yard, three marks to stand on, and the recruiter's banner
  function musterGround(m, type) {
    const x0 = -446, x1 = -268, y0 = m.y0 + 5, y1 = m.y0 + m.h - 5, dark = type === 'altar', pale = type === 'sanctuary';
    c.fillStyle = pale ? 'rgba(120,100,60,0.2)' : dark ? 'rgba(0,0,0,0.3)' : 'rgba(40,26,12,0.24)';
    c.beginPath(); c.moveTo(x0 + 10, y0); c.lineTo(x1 - 10, y0); c.quadraticCurveTo(x1, y0, x1, y0 + 10); c.lineTo(x1, y1 - 10); c.quadraticCurveTo(x1, y1, x1 - 10, y1); c.lineTo(x0 + 10, y1); c.quadraticCurveTo(x0, y1, x0, y1 - 10); c.lineTo(x0, y0 + 10); c.quadraticCurveTo(x0, y0, x0 + 10, y0); c.fill();
    c.globalAlpha = 0.5; for (let i = 0; i < 12; i++) ell(x0 + 14 + rnd() * (x1 - x0 - 28), y0 + 10 + rnd() * (y1 - y0 - 20), 6 + rnd() * 14, 4 + rnd() * 7, 'rgba(0,0,0,0.1)', rnd() * 3); c.globalAlpha = 1;
    fence([[x1 - 2, y0 + 1], [x0 + 2, y0 + 1]], pale ? '#b8a880' : '#6a5236'); fence([[x1 - 2, y1 - 1], [x0 + 2, y1 - 1]], pale ? '#b8a880' : '#6a5236');
    for (const dx of [-54, 0, 54]) { ell(m.x + dx, m.y + 4, 19, 12, pale ? 'rgba(90,70,40,0.22)' : 'rgba(0,0,0,0.2)'); ring(m.x + dx, m.y + 4, 15, pale ? 'rgba(140,110,50,0.45)' : 'rgba(240,226,190,0.3)', 1.6); }
    flag(x0 + 6, y0 + 1, '#c8a040', 20, 1); flag(x1 - 6, y0 + 1, '#c8a040', 20, 1);
  }

  // ---------------- what moves: flags, flames, smoke, light ----------------
  function anim(ctx, L, ox, oy, t, over) {
    for (let i = 0; i < L.length; i++) {
      const p = L[i]; if (!!p.o !== !!over) continue;
      const x = ox + (p.x || 0), y = oy + (p.y || 0), k = p.k;
      if (k === 'flag') {
        const n = 6, len = p.len;
        ctx.fillStyle = 'rgba(0,0,0,0.2)'; ctx.beginPath(); ctx.ellipse(x + len * 0.5 + 8, y + 14, len * 0.5, 3, 0.2, 0, TAU); ctx.fill();
        ctx.fillStyle = p.col; ctx.strokeStyle = 'rgba(0,0,0,0.5)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x, y - 6);
        for (let j = 1; j <= n; j++) ctx.lineTo(x + len * j / n, y - 6 + Math.sin(t * 5 - j * 0.9 + p.x) * 2.2 * j / n + (p.gold ? 0 : j * 0.6));
        for (let j = n; j >= 1; j--) ctx.lineTo(x + len * j / n, y + 6 + Math.sin(t * 5 - j * 0.9 + p.x) * 2.2 * j / n - (p.gold ? 0 : j * 0.6));
        ctx.lineTo(x, y + 6); ctx.closePath(); ctx.fill(); ctx.stroke();
        if (p.gold) { ctx.fillStyle = 'rgba(255,230,140,0.85)'; ctx.beginPath(); ctx.arc(x + len * 0.45, y + Math.sin(t * 5 - 2.5 + p.x) * 1.2, 2.6, 0, TAU); ctx.fill(); }
        ctx.fillStyle = '#4a3a28'; ctx.beginPath(); ctx.arc(x, y, 2.4, 0, TAU); ctx.fill();
      } else if (k === 'fire') {
        const s = Math.max(0.45, p.s), col = p.col, f = Math.sin(t * 13 + p.x) * 0.5 + Math.sin(t * 7.3 + p.y) * 0.5;
        if (p.s < 0.1) { ctx.globalAlpha = 0.2 + 0.06 * f; ctx.fillStyle = '#ff8a30'; ctx.beginPath(); ctx.arc(x, y + 1, 19, 0, TAU); ctx.fill(); ctx.globalAlpha = 1; continue; }
        ctx.globalAlpha = 0.16 + 0.04 * f; ctx.fillStyle = col || '#ff9a40'; ctx.beginPath(); ctx.arc(x, y, 30 * s, 0, TAU); ctx.fill(); ctx.globalAlpha = 1;
        for (let j = 0; j < 3; j++) { const a = t * (3 + j) + j * 2.1, r = (8 - j * 2.4) * s * (1 + f * 0.12); ctx.fillStyle = col ? (j === 2 ? '#ffffff' : j ? col : 'rgba(0,0,0,0.35)') : ['#e8501e', '#ff9a2a', '#ffe070'][j]; ctx.beginPath(); ctx.ellipse(x + Math.cos(a) * 1.6 * s, y + Math.sin(a) * 1.6 * s, r, r * (0.86 + 0.14 * Math.sin(a * 1.7)), a, 0, TAU); ctx.fill(); }
      } else if (k === 'smoke') {
        for (let j = 0; j < 5; j++) { const ph = (t * 0.22 + j / 5 + Math.abs(p.x) * 0.01) % 1, r = 5 + ph * 20; ctx.fillStyle = 'rgba(' + (p.col || (p.dark ? '50,44,44' : '210,206,200')) + ',' + (0.3 * (1 - ph) * Math.min(1, ph * 6)).toFixed(3) + ')'; ctx.beginPath(); ctx.arc(x + ph * 46 + Math.sin(t * 0.8 + j * 2) * 5 * ph, y - ph * 62, r, 0, TAU); ctx.fill(); }
      } else if (k === 'glow') {
        ctx.globalAlpha = p.a * (0.6 + 0.4 * Math.sin(t * p.rate + p.x)); ctx.fillStyle = p.col; ctx.beginPath(); ctx.arc(x, y, p.r, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.arc(x, y, p.r * 0.55, 0, TAU); ctx.fill(); ctx.globalAlpha = 1;
      } else if (k === 'lamp') {
        const f = 0.8 + 0.2 * Math.sin(t * 9 + p.x * 3 + p.y), r = p.small ? 9 : 18;
        ctx.globalAlpha = 0.2 * f; ctx.fillStyle = p.col; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); ctx.globalAlpha = 0.9; ctx.beginPath(); ctx.arc(x, y, p.small ? 1.4 : 2.2, 0, TAU); ctx.fill(); ctx.globalAlpha = 1;
      } else if (k === 'spark') {
        const ph = (t * 1.3) % 1; if (ph < 0.5) for (let j = 0; j < 6; j++) { const a = j * 1.05 + Math.floor(t * 1.3) * 0.7, d = ph * 44; ctx.fillStyle = 'rgba(255,' + (200 - (ph * 200 | 0)) + ',80,' + (1 - ph * 2).toFixed(2) + ')'; ctx.beginPath(); ctx.arc(x + Math.cos(a) * d, y + Math.sin(a) * d * 0.8 - ph * 10, 1.5, 0, TAU); ctx.fill(); }
      } else if (k === 'bubble') {
        for (let j = 0; j < 3; j++) { const ph = (t * 0.9 + j * 0.37) % 1, cyc = Math.floor(t * 0.9 + j * 0.37), a = cyc * 2.4 + j; ctx.strokeStyle = p.col; ctx.globalAlpha = 1 - ph; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(x + Math.cos(a) * p.r * 0.6, y + Math.sin(a) * p.r * 0.6, 0.6 + ph * 2.6, 0, TAU); ctx.stroke(); } ctx.globalAlpha = 1;
      } else if (k === 'ripple') {
        ctx.lineWidth = 1.1; for (let j = 0; j < 3; j++) { const ph = (t * 0.35 + j / 3) % 1; ctx.strokeStyle = 'rgba(230,245,255,' + (0.5 * (1 - ph)).toFixed(3) + ')'; ctx.beginPath(); ctx.ellipse(x, y, 6 + ph * p.r, (6 + ph * p.r) * 0.8, 0, 0, TAU); ctx.stroke(); }
      } else if (k === 'fount') {
        ctx.fillStyle = 'rgba(235,248,255,0.8)'; for (let j = 0; j < 8; j++) { const ph = (t * 0.9 + j / 8) % 1, a = j * TAU / 8 + 0.2; ctx.beginPath(); ctx.arc(x + Math.cos(a) * ph * 20, y + Math.sin(a) * ph * 17, 1.8 - ph, 0, TAU); ctx.fill(); }
      } else if (k === 'beam') {
        ctx.globalAlpha = 0.1 + 0.05 * Math.sin(t * 1.1); ctx.fillStyle = 'rgb(' + p.col + ')'; ctx.beginPath(); ctx.arc(x, y, p.r, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.arc(x, y, p.r * 0.5, 0, TAU); ctx.fill();
        ctx.globalAlpha = 0.07; for (let j = 0; j < 6; j++) { const a = t * 0.15 + j * TAU / 6; ctx.beginPath(); ctx.moveTo(x, y); ctx.arc(x, y, p.r * 1.25, a, a + 0.2); ctx.closePath(); ctx.fill(); } ctx.globalAlpha = 1;
      } else if (k === 'rune') {
        ctx.strokeStyle = 'rgba(' + p.col + ',' + (0.35 + 0.3 * Math.sin(t * 1.6)).toFixed(3) + ')'; ctx.lineWidth = 2.4; ctx.setLineDash([10, 9]); ctx.lineDashOffset = -t * 10; ctx.beginPath(); ctx.arc(x, y, p.r - 5, 0, TAU); ctx.stroke(); ctx.lineDashOffset = t * 7; ctx.beginPath(); ctx.arc(x, y, p.r * 0.55, 0, TAU); ctx.stroke(); ctx.setLineDash([]); ctx.lineDashOffset = 0;
      } else if (k === 'eyes') {
        const bl = (t * 0.31 + Math.abs(p.x)) % 1 < 0.06 ? 0.15 : 1, s = p.small ? 0.7 : 1;
        ctx.fillStyle = 'rgba(255,200,40,' + (0.85 * bl).toFixed(2) + ')'; ctx.beginPath(); ctx.ellipse(x, y - 6 * s, 3 * s, 2 * s * bl, 0.3, 0, TAU); ctx.ellipse(x, y + 6 * s, 3 * s, 2 * s * bl, -0.3, 0, TAU); ctx.fill();
        ctx.fillStyle = '#1a0a04'; ctx.beginPath(); ctx.ellipse(x - s, y - 6 * s, 0.8 * s, 1.6 * s * bl, 0, 0, TAU); ctx.ellipse(x - s, y + 6 * s, 0.8 * s, 1.6 * s * bl, 0, 0, TAU); ctx.fill();
      } else if (k === 'glint') {
        for (let j = 0; j < 3; j++) { const ph = (t * 0.7 + j * 0.41) % 1, cyc = Math.floor(t * 0.7 + j * 0.41), gx = x - 22 + ((cyc * 37 + j * 11) % 20), gy = y - 20 + ((cyc * 23 + j * 17) % 40), s = Math.sin(ph * Math.PI) * 4; ctx.strokeStyle = 'rgba(255,244,170,0.9)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(gx - s, gy); ctx.lineTo(gx + s, gy); ctx.moveTo(gx, gy - s); ctx.lineTo(gx, gy + s); ctx.stroke(); }
      } else if (k === 'wisp') {
        const wx = x + Math.sin(t * 0.5 + p.x) * 40, wy = y + Math.cos(t * 0.37 + p.y) * 26, f = 0.6 + 0.4 * Math.sin(t * 2.3 + p.x);
        ctx.globalAlpha = 0.14 * f; ctx.fillStyle = '#a0e0ff'; ctx.beginPath(); ctx.arc(wx, wy, 20, 0, TAU); ctx.fill(); ctx.globalAlpha = 0.8 * f; ctx.beginPath(); ctx.arc(wx, wy, 2.4, 0, TAU); ctx.fill(); ctx.globalAlpha = 1;
      } else if (k === 'pennants') {
        const x1 = ox + p.x1, y1 = oy + p.y1, x2 = ox + p.x2, y2 = oy + p.y2, d = Math.hypot(x2 - x1, y2 - y1), n = Math.round(d / 20), nx = -(y2 - y1) / d, ny = (x2 - x1) / d, cols = p.pray ? ['#5aa0d8', '#f4f0e4', '#c8402e', '#6ac86a', '#f0d060'] : ['#c8402e', '#f0c040', '#3a6a9a', '#f0e4c4'];
        const pt = function (q) { const sag = Math.sin(q * Math.PI) * (p.pray ? 6 : 14) + Math.sin(t * 1.6 + q * 5) * 1.6; return [x1 + (x2 - x1) * q + nx * sag, y1 + (y2 - y1) * q + ny * sag]; };
        ctx.strokeStyle = 'rgba(40,30,24,0.8)'; ctx.lineWidth = 1; ctx.beginPath(); for (let j = 0; j <= n; j++) { const q = pt(j / n); if (j) ctx.lineTo(q[0], q[1]); else ctx.moveTo(q[0], q[1]); } ctx.stroke();
        for (let j = 0; j < n; j++) { const a = pt((j + 0.15) / n), b = pt((j + 0.85) / n), m = pt((j + 0.5) / n), w = Math.sin(t * 4 + j) * 1.6; ctx.fillStyle = cols[j % cols.length]; ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.lineTo(m[0] + nx * 10 + w, m[1] + ny * 10 + w * 0.4); ctx.closePath(); ctx.fill(); }
        if (!p.pray) for (const q of [[x1, y1], [x2, y2]]) { ctx.fillStyle = '#4a3a28'; ctx.beginPath(); ctx.arc(q[0], q[1], 3.4, 0, TAU); ctx.fill(); }
      } else if (k === 'arch') {                      // the sanctuary gate: a banner hung between two towers, over the road
        const y0 = oy + p.y;
        if (p.wood) { ctx.fillStyle = 'rgba(0,0,0,0.14)'; ctx.fillRect(ox - 262, y0 + 12, 524, 8); ctx.fillStyle = '#6a4c2e'; ctx.strokeStyle = 'rgba(20,18,16,0.7)'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.rect(ox - 266, y0 - 4, 532, 8); ctx.fill(); ctx.stroke(); for (const sx of [-266, 266]) { ctx.beginPath(); ctx.arc(ox + sx, y0, 9, 0, TAU); ctx.fill(); ctx.stroke(); } for (let j = -2; j <= 2; j++) { const bx = ox + j * 96, w = Math.sin(t * 2 + j) * 1.5; ctx.fillStyle = j % 2 ? '#d8cfb4' : '#c8503c'; ctx.beginPath(); ctx.moveTo(bx - 11, y0 + 4); ctx.lineTo(bx + 11, y0 + 4); ctx.lineTo(bx + 11 + w, y0 + 26); ctx.lineTo(bx + w, y0 + 19); ctx.lineTo(bx - 11 + w, y0 + 26); ctx.closePath(); ctx.fill(); ctx.stroke(); } continue; }
        ctx.fillStyle = 'rgba(0,0,0,0.14)'; ctx.fillRect(ox - 250, y0 + 12, 500, 8);
        ctx.fillStyle = '#ece6d6'; ctx.strokeStyle = 'rgba(20,18,16,0.7)'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.rect(ox - 250, y0 - 5, 500, 10); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#c8a040'; ctx.fillRect(ox - 250, y0 - 1.5, 500, 3);
        for (let j = -2; j <= 2; j++) { const bx = ox + j * 90, w = Math.sin(t * 2 + j) * 1.5; ctx.fillStyle = j % 2 ? '#f4eede' : '#e8c05a'; ctx.beginPath(); ctx.moveTo(bx - 12, y0 + 5); ctx.lineTo(bx + 12, y0 + 5); ctx.lineTo(bx + 12 + w, y0 + 24); ctx.lineTo(bx + w, y0 + 18); ctx.lineTo(bx - 12 + w, y0 + 24); ctx.closePath(); ctx.fill(); ctx.stroke(); }
      }
    }
  }

  G.Sites = { musterAt: musterAt, paint: paint, anim: anim, HALF: HALF, OFF: OFF, TYPES: Object.keys(BUILD) };
})(typeof window !== 'undefined' ? window : globalThis);
