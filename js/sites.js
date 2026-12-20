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
  function ell(x, y, rx, ry, fill, rot) { if (G.shade && fill.charCodeAt(0) === 114 && fill.indexOf('rgba(0,0,0,0.2') === 0) { G.shade(c, x, y, rx, ry, 0.38, rot); return; } c.fillStyle = fill; c.beginPath(); c.ellipse(x, y, rx, ry, rot || 0, 0, TAU); c.fill(); }
  function line(pts, col, w, close) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); for (let i = 0; i < pts.length; i++) { if (i) c.lineTo(pts[i][0], pts[i][1]); else c.moveTo(pts[i][0], pts[i][1]); } if (close) c.closePath(); c.stroke(); }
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
  function ground(fn) { if (!PROPS) { fn(); GROUND = false; return; } c.save(); c.beginPath(); c.rect(0, 0, 0, 0); c.clip(); fn(); c.restore(); }
  // the ground of the road itself where it passes through the site: paved, or trodden earth (flat, so the column walks and fights on it)
  function ring(x, y, r, col, w) { c.strokeStyle = col; c.lineWidth = w || 2; c.beginPath(); c.arc(x, y, r, 0, TAU); c.stroke(); }
  // a pitched roof seen from above (ridge along its length w)
  // a round tent: a cone of cloth panels
  // a ridge tent
  function flag(x, y, col, len, o) { disc(x, y, 2.4, '#4a3a28'); A.push({ k: 'flag', x, y, col, len: len || 22, o: 1, gold: o }); }
  function lamp(x, y, col) { disc(x, y, 2.6, '#3a3028'); A.push({ k: 'lamp', x, y, col: col || '#ffc860' }); }
  function rack(x, y, rot, n) { at(x, y, rot || 0, function () { line([[-n * 4, 0], [n * 4, 0]], '#5a4630', 3); for (let i = 0; i < n; i++) { const xx = -n * 4 + 4 + i * 8; line([[xx, -9], [xx, 9]], i % 2 ? '#c8ccd0' : '#8a6a42', 1.6); if (i % 3 === 0) disc(xx, 6, 3.4, '#8a3a2e', 'rgba(0,0,0,0.5)'); } }); }
  function dummy(x, y) { ell(x + 3, y + 4, 8, 6, 'rgba(0,0,0,0.22)'); line([[x - 9, y], [x + 9, y]], '#5a4630', 2.6); disc(x, y, 5.6, '#d0b050'); disc(x, y, 2.6, '#b89038', 0); }
  function target(x, y) { ell(x + 3, y + 4, 9, 6, 'rgba(0,0,0,0.22)'); ell(x, y, 9, 7, '#e8e0c8'); c.strokeStyle = OUT; c.lineWidth = 1; c.stroke(); ell(x, y, 6, 4.6, '#c8402e'); ell(x, y, 3, 2.4, '#e8e0c8'); ell(x, y, 1.2, 1, '#c8402e'); }
  function bone(x, y) { at(x, y, rnd() * 3, function () { line([[-5, 0], [5, 0]], '#d8d4c0', 1.8); for (const s of [-1, 1]) { disc(s * 5, -1.2, 1.4, '#d8d4c0', 0); disc(s * 5, 1.2, 1.4, '#d8d4c0', 0); } }); }
  function skull(x, y, s) { s = s || 1; ell(x + 1, y + 1.5, 4.6 * s, 3.8 * s, 'rgba(0,0,0,0.22)'); ell(x, y, 4.2 * s, 3.8 * s, '#dcd8c4'); ell(x, y + 3 * s, 2.6 * s, 2 * s, '#dcd8c4'); disc(x - 1.6 * s, y + 0.4 * s, 1.1 * s, '#1e1e22', 0); disc(x + 1.6 * s, y + 0.4 * s, 1.1 * s, '#1e1e22', 0); }
  function anvil(x, y, rot) { at(x, y, rot || 0, function () { c.fillStyle = 'rgba(0,0,0,0.25)'; c.fillRect(-5, -2, 14, 9); box(-4, -4, 8, 8, '#5a4630'); poly([[-8, -3], [5, -3], [10, 0], [5, 3], [-8, 3]], '#4a4e56'); c.fillStyle = '#8a909a'; c.fillRect(-6, -2, 9, 1.6); }); }

  let LWK = 1;                                             // outlines are drawn thinner when a part is drawn enlarged
  // ---------------- parts painted with one sun, height and texture ----------------
  // Everything here is painted once into the stop's layer; nothing in it is drawn again while the game runs.
  const SUNX = -0.62, SUNY = -0.78;                       // where the sun stands: up and to the left of the screen, as for soldiers and trees
  let GROUND = true, COURT = null;                        // GROUND: what is painted lies flat (the patterns of a court) until the yards are laid
  function hexOk(s) { return typeof s === 'string' && s.length === 7 && s.charCodeAt(0) === 35; }
  function rgb(hex) { const n = parseInt(hex.slice(1), 16); return ((n >> 16) & 255) + ',' + ((n >> 8) & 255) + ',' + (n & 255); }
  function ink(col, a) { return hexOk(col) ? (a ? 'rgba(' + rgb(sh(col, -0.62)) + ',' + a + ')' : sh(col, -0.62)) : OUT; }
  function mtx() { const m = c.getTransform ? c.getTransform() : null; return m && typeof m.a === 'number' ? m : null; }
  // the way to the sun in the coordinates being drawn in, so a turned house is still lit from the same side of the screen
  function sunL() { const m = mtx(); if (!m) return [SUNX, SUNY]; const det = m.a * m.d - m.b * m.c, s = Math.sqrt(Math.abs(det)) || 1; return [(m.d * SUNX - m.c * SUNY) / det * s, (-m.b * SUNX + m.a * SUNY) / det * s]; }
  function scl() { const m = mtx(); return m ? Math.sqrt(Math.abs(m.a * m.d - m.b * m.c)) || 1 : 1; }
  function rr(x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.lineTo(x + w - r, y); c.quadraticCurveTo(x + w, y, x + w, y + r); c.lineTo(x + w, y + h - r); c.quadraticCurveTo(x + w, y + h, x + w - r, y + h); c.lineTo(x + r, y + h); c.quadraticCurveTo(x, y + h, x, y + h - r); c.lineTo(x, y + r); c.quadraticCurveTo(x, y, x + r, y); c.closePath(); }

  // ---------------- shadows ----------------
  // what something tall throws: its footprint laid again and again away from the sun, filled as one soft shape (the taller, the longer)
  function cast(h, a, fn, blur) {
    const L = sunL(), n = Math.max(2, Math.ceil(h / 3));
    c.save(); c.filter = 'blur(' + ((blur || 2.4) * scl()).toFixed(1) + 'px)'; c.fillStyle = 'rgba(12,8,22,' + a + ')'; c.beginPath();
    for (let i = 0; i <= n; i++) { c.save(); c.translate(-L[0] * h * i / n, -L[1] * h * i / n); fn(); c.restore(); }
    c.fill(); c.restore();
  }
  // what something small throws: a soft blot on the side away from the sun
  function drop(x, y, rx, ry, h, a) { const L = sunL(), X = x - L[0] * h, Y = y - L[1] * h; if (G.shade) G.shade(c, X, Y, rx, ry, a || 0.42); else { c.fillStyle = 'rgba(0,0,0,0.22)'; c.beginPath(); c.ellipse(X, Y, rx, ry, 0, 0, TAU); c.fill(); } }
  const SB = {};
  function sblob(x, y, rx, ry, col, a, rot) {
    let sp = SB[col];
    if (!sp) { if (typeof document === 'undefined') return; sp = SB[col] = document.createElement('canvas'); sp.width = sp.height = 48; const g = sp.getContext('2d'), gr = g.createRadialGradient(24, 24, 0, 24, 24, 24), q = rgb(col); gr.addColorStop(0, 'rgba(' + q + ',1)'); gr.addColorStop(0.55, 'rgba(' + q + ',0.62)'); gr.addColorStop(1, 'rgba(' + q + ',0)'); g.fillStyle = gr; g.fillRect(0, 0, 48, 48); }
    const ga = c.globalAlpha; c.globalAlpha = ga * Math.min(1, a);
    if (rot) { c.save(); c.translate(x, y); c.rotate(rot); c.drawImage(sp, -rx, -ry, rx * 2, ry * 2); c.restore(); } else c.drawImage(sp, x - rx, y - ry, rx * 2, ry * 2);
    c.globalAlpha = ga;
  }

  // ---------------- brushes that know where the light is ----------------
  function box(x, y, w, h, fill, stroke) {
    if (GROUND || !hexOk(fill)) { c.fillStyle = fill; c.beginPath(); c.rect(x, y, w, h); c.fill(); if (stroke !== 0) { c.strokeStyle = stroke || (hexOk(fill) ? ink(fill, 0.5) : OUT); c.lineWidth = 1.1 * LWK; c.stroke(); } return; }
    const L = sunL(), cx = x + w / 2, cy = y + h / 2, g = c.createLinearGradient(cx + L[0] * w / 2, cy + L[1] * h / 2, cx - L[0] * w / 2, cy - L[1] * h / 2);
    g.addColorStop(0, sh(fill, 0.1)); g.addColorStop(1, sh(fill, -0.15));
    c.fillStyle = g; c.beginPath(); c.rect(x, y, w, h); c.fill();
    if (stroke === 0) return;
    c.strokeStyle = stroke || ink(fill); c.lineWidth = 1.1 * LWK; c.stroke();
    if (w > 7 && h > 7) {                                 // the two edges toward the sun take the light
      c.fillStyle = 'rgba(255,246,220,0.24)';
      if (L[1] < 0) c.fillRect(x + 0.8, y + 0.8, w - 1.6, 1.1); else c.fillRect(x + 0.8, y + h - 1.9, w - 1.6, 1.1);
      if (L[0] < 0) c.fillRect(x + 0.8, y + 0.8, 1.1, h - 1.6); else c.fillRect(x + w - 1.9, y + 0.8, 1.1, h - 1.6);
    }
  }
  function disc(x, y, r, fill, stroke) {
    if (GROUND || !hexOk(fill) || r < 1.6) { c.fillStyle = fill; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); if (stroke !== 0) { c.strokeStyle = stroke || (hexOk(fill) ? ink(fill, 0.5) : OUT); c.lineWidth = 1.1 * LWK; c.stroke(); } return; }
    const L = sunL(); let g;
    if (r <= 24) { g = c.createRadialGradient(x + L[0] * r * 0.42, y + L[1] * r * 0.42, r * 0.06, x, y, r * 1.04); g.addColorStop(0, sh(fill, 0.22)); g.addColorStop(0.55, fill); g.addColorStop(1, sh(fill, -0.28)); }
    else { g = c.createLinearGradient(x + L[0] * r, y + L[1] * r, x - L[0] * r, y - L[1] * r); g.addColorStop(0, sh(fill, 0.08)); g.addColorStop(1, sh(fill, -0.14)); }
    c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
    if (stroke !== 0) { c.strokeStyle = stroke || ink(fill); c.lineWidth = 1.1 * LWK; c.stroke(); }
  }
  function poly(pts, fill, stroke) {
    c.beginPath(); for (let i = 0; i < pts.length; i++) { if (i) c.lineTo(pts[i][0], pts[i][1]); else c.moveTo(pts[i][0], pts[i][1]); } c.closePath();
    if (!GROUND && hexOk(fill) && pts.length > 2) {
      let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const p of pts) { x0 = Math.min(x0, p[0]); y0 = Math.min(y0, p[1]); x1 = Math.max(x1, p[0]); y1 = Math.max(y1, p[1]); }
      const L = sunL(), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, hw = (x1 - x0) / 2, hh = (y1 - y0) / 2, g = c.createLinearGradient(cx + L[0] * hw, cy + L[1] * hh, cx - L[0] * hw, cy - L[1] * hh);
      g.addColorStop(0, sh(fill, 0.1)); g.addColorStop(1, sh(fill, -0.15)); c.fillStyle = g;
    } else c.fillStyle = fill;
    c.fill(); if (stroke !== 0) { c.strokeStyle = stroke || (hexOk(fill) ? ink(fill, GROUND ? 0.5 : 1) : OUT); c.lineWidth = 1.1 * LWK; c.stroke(); }
  }
  // a rounded thing: lightest where it turns to the sun
  function lell(x, y, rx, ry, col, rot, stroke) {
    const L = sunL(); c.save(); c.translate(x, y); if (rot) c.rotate(rot);
    const cs = Math.cos(rot || 0), sn = Math.sin(rot || 0), lx = L[0] * cs + L[1] * sn, ly = -L[0] * sn + L[1] * cs;
    c.save(); c.scale(rx, ry); const g = c.createRadialGradient(lx * 0.42, ly * 0.42, 0.06, 0, 0, 1.04); g.addColorStop(0, sh(col, 0.22)); g.addColorStop(0.55, col); g.addColorStop(1, sh(col, -0.3));
    c.fillStyle = g; c.beginPath(); c.arc(0, 0, 1, 0, TAU); c.fill(); c.restore();
    if (stroke !== 0) { c.strokeStyle = stroke || ink(col); c.lineWidth = 1 * LWK; c.beginPath(); c.ellipse(0, 0, rx, ry, 0, 0, TAU); c.stroke(); }
    c.restore();
  }
  function pebble(x, y, r, col) { drop(x, y, r * 1.1, r * 0.9, r * 0.5, 0.4); lell(x, y, r * 1.2, r * 0.9, col, rnd() * 3, 0); }
  function tuft(x, y, D) {
    c.lineCap = 'round'; const s = 3.4 + rnd() * 4;
    for (let i = 0; i < 4; i++) { const f = (i / 3 - 0.5) * 2; c.strokeStyle = i % 2 ? D[(rnd() * 3) | 0] : sh(D[1], 0.14); c.lineWidth = 1.4 * LWK; c.beginPath(); c.moveTo(x + f * 1.6, y); c.quadraticCurveTo(x + f * 2.4, y - s * 0.6, x + f * (3.4 + rnd() * 2), y - s * (1 - Math.abs(f) * 0.3)); c.stroke(); }
    c.lineCap = 'butt';
  }
  function speck(x, y, w, h, n) { for (let i = 0; i < n; i++) { c.fillStyle = rnd() < 0.4 ? 'rgba(255,246,224,0.2)' : 'rgba(24,16,8,0.2)'; c.beginPath(); c.ellipse(x + rnd() * w, y + rnd() * h, 0.6 + rnd() * 1.3, 0.5 + rnd() * 0.8, rnd() * 3, 0, TAU); c.fill(); } }
  // years of feet and weather on a court and whatever is laid into it
  function wear(R) {
    for (let i = 0; i < 30; i++) sblob(R[0] + rnd() * R[2], R[1] + rnd() * R[3], 14 + rnd() * 40, 10 + rnd() * 22, i % 3 ? '#1a120a' : '#fff4dc', i % 3 ? 0.07 : 0.07, rnd() * 3);
    speck(R[0], R[1], R[2], R[3], 260);
  }

  // ---------------- the ground of a stop ----------------
  // A yard's edge is ragged and worn, never a box, and a trodden path or two leads off it into the wild (user,
  // 2026-12-20). All of this draws its own numbers (hz), not rnd(): what stands in a stop is placed as it always was.
  function hz(i) { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }
  function ragged(cx, cy, hx, hy, grow, sd) {      // a rounded box with a wandering edge, grown outwards by grow
    const p = [hz(sd) * 6, hz(sd + 1) * 6, hz(sd + 2) * 6];
    c.beginPath();
    for (let i = 0; i <= 96; i++) {
      const a = i / 96 * TAU, ca = Math.cos(a), sa = Math.sin(a);
      const n = Math.sin(a * 2 + p[0]) * 9 + Math.sin(a * 5 + p[1]) * 7 + Math.sin(a * 11 + p[2]) * 4 + Math.sin(a * 23 + p[0] * 2) * 2, g = grow + n;
      const x = cx + (hx + g) * Math.sign(ca) * Math.pow(Math.abs(ca), 0.48), y = cy + (hy + g) * Math.sign(sa) * Math.pow(Math.abs(sa), 0.48);
      if (i) c.lineTo(x, y); else c.moveTo(x, y);
    }
    c.closePath();
  }
  function paths(col, s, ya, yb, sd) {             // trodden paths from a yard's outer edge off into the wild
    const n = 1 + (hz(sd) < 0.5 ? 1 : 0), x0 = s * 452;
    c.lineCap = 'round'; c.lineJoin = 'round';
    for (let j = 0; j < n; j++) {
      const py = ya + 60 + hz(sd + j * 7 + 1) * (yb - ya - 120), bend = (hz(sd + j * 7 + 2) - 0.5) * 120, len = 120 + hz(sd + j * 7 + 3) * 50;
      const tr = function () { c.beginPath(); c.moveTo(x0, py); c.quadraticCurveTo(x0 + s * len * 0.5, py + bend * 0.3, x0 + s * len, py + bend); };
      c.globalAlpha = 0.35; c.strokeStyle = col; c.lineWidth = 30; tr(); c.stroke();
      c.globalAlpha = 0.7; c.lineWidth = 18; tr(); c.stroke();
      c.globalAlpha = 0.25; c.strokeStyle = sh(col, 0.12); c.lineWidth = 7; tr(); c.stroke();
      c.globalAlpha = 1;
    }
    c.lineCap = 'butt'; c.lineJoin = 'miter';
  }
  // a paved court's two ends, where the road runs on: stones gone, earth and grass between them
  function courtEnds(y0, y1) {
    const col = sh(B.road, -0.03), D = B.deco || [B.ground, B.ground, B.ground];
    for (const e of [y0, y1]) for (let i = 0; i < 22; i++) {
      const q = hz(e * 3 + i * 13), x = -262 + q * 524, y = e + (hz(e + i * 17) - 0.5) * 18;
      ell(x, y, 10 + hz(i * 29 + e) * 22, 5 + hz(i * 31 + e) * 7, col);
      if (i % 3 === 0) { c.globalAlpha = 0.6; ell(x + 6, y + (e < 0 ? -4 : 4), 5 + hz(i * 37) * 6, 3, SNOW ? '#f4f9fc' : D[i % D.length]); c.globalAlpha = 1; }
    }
  }
  function yards(col, side, y0, y1) {
    if (y0 == null && (!side || side < 0)) YCOL = col;
    if (GROUND && COURT) wear(COURT);
    const ya = y0 == null ? -262 : y0, yb = y1 == null ? 262 : y1, H = yb - ya, D = B.deco || [col, col, col];
    for (const s of [-1, 1]) {
      if (side && side !== s) continue;
      const xa = s > 0 ? 258 : -458, xb = xa + 200;
      for (let i = 0; i < 50; i++) {                      // trodden earth, wearing away into the land round it
        const q = rnd(), e = (rnd() * 4) | 0, px = e < 2 ? xa + q * 200 : (e === 2 ? xa : xb), py = e < 2 ? (e ? yb : ya) : ya + q * H;
        sblob(px + (rnd() - 0.5) * 14, py + (rnd() - 0.5) * 14, 16 + rnd() * 16, 12 + rnd() * 14, col, 0.85, rnd() * 3);
      }
      const sd = (s > 0 ? 71 : 13) + ya * 0.37;
      paths(col, s, ya, yb, sd);
      c.fillStyle = col; c.globalAlpha = 0.3; ragged(xa + 100, ya + H / 2, 100, H / 2, 10, sd); c.fill(); c.globalAlpha = 0.6; ragged(xa + 100, ya + H / 2, 100, H / 2, 2, sd); c.fill(); c.globalAlpha = 1;
      ragged(xa + 100, ya + H / 2, 96, H / 2 - 4, -6, sd); c.fill();
      for (let i = 0; i < 36; i++) sblob(xa + rnd() * 200, ya + rnd() * H, 12 + rnd() * 30, 8 + rnd() * 18, sh(col, i % 2 ? 0.09 : -0.1), 0.26, rnd() * 3);
      for (let i = 0; i < 9; i++) sblob(s > 0 ? xa + 16 + rnd() * 20 : xb - 16 - rnd() * 20, ya + (i + rnd()) * H / 9, 20 + rnd() * 10, 34 + rnd() * 14, sh(col, 0.12), 0.3);      // where feet go most
      speck(xa, ya, 200, H, 170);
      for (let i = 0; i < 9; i++) pebble(xa + 8 + rnd() * 184, ya + 8 + rnd() * (H - 16), 1.4 + rnd() * 2, sh(B.rock || '#7a7a6e', (rnd() - 0.5) * 0.2));
      for (let i = 0; i < 30; i++) {                      // grass, or snow, creeping back in at the edges
        const e = (rnd() * 3) | 0, q = rnd(), px = e === 0 ? (s > 0 ? xa + rnd() * 12 : xb - rnd() * 12) : xa + q * 200, py = e === 0 ? ya + q * H : (e === 1 ? ya + rnd() * 12 : yb - rnd() * 12);
        if (SNOW) sblob(px, py, 10 + rnd() * 10, 5 + rnd() * 5, '#f4f9fc', 0.8, rnd() * 3); else if (e !== 0) tuft(px, py, D);
      }
    }
    GROUND = false;
  }
  function court(col, kind, y0, y1) {
    y0 = y0 == null ? -232 : y0; y1 = y1 == null ? 232 : y1; COURT = [-264, y0, 528, y1 - y0];
    if (kind === 'pave') { pave(-264, y0, 528, y1 - y0, col, 24); courtEnds(y0, y1); return; }
    const H = y1 - y0;
    for (let x = -264; x <= 264; x += 22) { sblob(x, y0, 22 + rnd() * 10, 12 + rnd() * 12, col, 0.85); sblob(x, y1, 22 + rnd() * 10, 12 + rnd() * 12, col, 0.85); }
    c.fillStyle = col; c.fillRect(-264, y0, 528, H);
    for (let i = 0; i < 44; i++) sblob((rnd() - 0.5) * 520, y0 + rnd() * H, 16 + rnd() * 40, 10 + rnd() * 20, sh(col, i % 2 ? 0.08 : -0.09), 0.22, rnd() * 3);
    c.lineCap = 'round';
    for (const xx of [-118, -62, 62, 118]) {              // the ruts carts leave: a groove, and the lit lip beside it
      const rut = function (dx, colr, w) { c.strokeStyle = colr; c.lineWidth = w; c.beginPath(); for (let y = y0 - 10; y <= y1 + 10; y += 12) { const x = xx + dx + Math.sin(y * 0.021 + xx) * 4; if (y > y0 - 10) c.lineTo(x, y); else c.moveTo(x, y); } c.stroke(); };
      rut(0, SNOW ? 'rgba(60,88,124,0.2)' : 'rgba(30,18,8,0.16)', 4.4); rut(2.4, SNOW ? 'rgba(255,255,255,0.5)' : 'rgba(255,238,205,0.15)', 1.4);
    }
    c.lineCap = 'butt';
    for (let i = 0; i < 70; i++) { c.fillStyle = 'rgba(24,14,6,0.13)'; c.beginPath(); c.ellipse((rnd() - 0.5) * 500, y0 + rnd() * H, 2.2, 3.6, rnd() * 0.6 - 0.3, 0, TAU); c.fill(); }      // footprints
    speck(-264, y0, 528, H, 240);
  }
  // paving: every stone its own tone, a lit edge and a dark one, some cracked, dirt in the joints
  function pave(x, y, w, h, col, sz) {
    sz = sz || 20; c.fillStyle = sh(col, -0.36); c.fillRect(x, y, w, h);
    for (let yy = y, r = 0; yy < y + h - 1; yy += sz, r++) for (let xx = x - (r % 2 ? sz * 0.6 : 0); xx < x + w - 1; xx += sz * 1.2) {
      const x0 = Math.max(x, xx), x1 = Math.min(x + w, xx + sz * 1.2), y1 = Math.min(y + h, yy + sz);
      if (x1 - x0 <= 3) continue;
      const X = x0 + 0.9, Y = yy + 0.9, Wd = x1 - x0 - 1.8, Hg = y1 - yy - 1.8;
      c.fillStyle = sh(col, (rnd() - 0.5) * 0.17); c.fillRect(X, Y, Wd, Hg);
      c.fillStyle = 'rgba(255,250,235,0.2)'; c.fillRect(X, Y, Wd, 1); c.fillRect(X, Y, 1, Hg);
      c.fillStyle = 'rgba(10,8,14,0.24)'; c.fillRect(X, Y + Hg - 1.1, Wd, 1.1); c.fillRect(X + Wd - 1.1, Y, 1.1, Hg);
      if (rnd() < 0.13 && Wd > 10) { const cx = X + Wd * (0.25 + rnd() * 0.5); c.strokeStyle = 'rgba(10,8,14,0.4)'; c.lineWidth = 0.8 * LWK; c.beginPath(); c.moveTo(cx, Y + 1); c.lineTo(cx + (rnd() - 0.5) * 7, Y + Hg * 0.5); c.lineTo(cx + (rnd() - 0.5) * 9, Y + Hg - 1); c.stroke(); }
      if (rnd() < 0.25) for (let i = 0; i < 4; i++) { c.fillStyle = rnd() < 0.5 ? 'rgba(10,8,14,0.18)' : 'rgba(255,250,235,0.16)'; c.fillRect(X + rnd() * Wd, Y + rnd() * Hg, 1 + rnd() * 1.6, 0.9 + rnd()); }
    }
    for (let i = 0; i < w * h / 5200; i++) sblob(x + rnd() * w, y + rnd() * h, 10 + rnd() * 26, 8 + rnd() * 16, i % 3 ? '#1a120a' : (SNOW ? '#f4f9fc' : sh(B.deco ? B.deco[0] : '#3f5c2e', -0.2)), i % 3 ? 0.08 : 0.15, rnd() * 3);
  }

  // ---------------- buildings ----------------
  // a pitched roof seen from above (its ridge along its length w): one slope in the light, one out of it, courses of shingles
  function house(x, y, w, h, rot, col, o) {
    o = o || {};
    at(x, y, rot, function () {
      const L = sunL(), gr = o.wall ? 3 : 0, lit = L[1] < 0 ? -1 : 1;
      cast(o.wall ? 20 : 15, 0.44, function () { c.rect(-w / 2 - gr, -h / 2 - gr, w + gr * 2, h + gr * 2); });
      if (o.wall) box(-w / 2 - 3, -h / 2 - 3, w + 6, h + 6, o.wall);
      for (const sy of [-1, 1]) {
        const d = sy * L[1], base = sh(col, d > 0 ? d * 0.16 : d * 0.3), ya = sy < 0 ? -h / 2 : 0, g = c.createLinearGradient(0, 0, 0, sy * h / 2);
        g.addColorStop(0, sh(base, 0.06)); g.addColorStop(1, sh(base, -0.1)); c.fillStyle = g; c.fillRect(-w / 2, ya, w, h / 2);
        if (o.plank) for (let xx = -w / 2 + 6; xx < w / 2 - 1; xx += 6) { c.fillStyle = 'rgba(20,12,6,0.26)'; c.fillRect(xx, ya, 0.9, h / 2); if (d > 0) { c.fillStyle = 'rgba(255,244,214,0.12)'; c.fillRect(xx + 0.9, ya, 0.8, h / 2); } }
        else for (let r = 1, yy = 5.2; yy < h / 2 - 1; yy += 5.2, r++) {
          const Y = sy * yy; c.fillStyle = 'rgba(20,12,6,0.26)'; c.fillRect(-w / 2, Y - 0.45, w, 0.9);
          if (d > 0) { c.fillStyle = 'rgba(255,244,214,0.13)'; c.fillRect(-w / 2, Y + sy * 0.9 - 0.4, w, 0.8); }
          c.fillStyle = 'rgba(20,12,6,0.16)'; for (let xx = -w / 2 + (r % 2 ? 3.5 : 7) + rnd() * 2; xx < w / 2 - 1; xx += 7 + rnd() * 1.5) c.fillRect(xx, sy < 0 ? Y : Y - 5.2, 0.8, 5.2);
        }
        const rows = Math.max(1, Math.floor(h / 2 / 5.2));
        for (let i = 0; i < w * h / 520; i++) { const cr = Math.floor(rnd() * rows), yy0 = sy < 0 ? -(cr + 1) * 5.2 : cr * 5.2; c.fillStyle = rnd() < 0.5 ? 'rgba(20,12,6,0.11)' : 'rgba(255,244,214,0.1)'; c.fillRect(-w / 2 + rnd() * (w - 7), yy0 + 0.5, 6.4, 4.3); }
      }
      c.fillStyle = sh(col, -0.5); c.fillRect(-w / 2, -1.4, w, 2.8); c.fillStyle = sh(col, 0.22); c.fillRect(-w / 2, lit < 0 ? -1.4 : 0.5, w, 0.9);          // the ridge
      c.fillStyle = 'rgba(255,244,214,0.3)'; c.fillRect(-w / 2, lit < 0 ? -h / 2 : h / 2 - 1.2, w, 1.2); c.fillStyle = 'rgba(12,8,20,0.3)'; c.fillRect(-w / 2, lit < 0 ? h / 2 - 1.6 : -h / 2, w, 1.6);   // the eaves
      c.strokeStyle = ink(col); c.lineWidth = 1.1 * LWK; c.strokeRect(-w / 2, -h / 2, w, h);
      snowOn(0, 0, w, h);
      if (o.door) { const dx = o.door * w * 0.3; box(dx - 9, h / 2 + 0.5, 18, 5.5, '#8a8478'); box(dx - 5.5, h / 2 - 1.5, 11, 3, '#3a2a1c'); }
      if (o.chim) { const cx = w * 0.26, cy = -h * 0.34; c.fillStyle = 'rgba(12,8,20,0.2)'; for (const q of [0.5, 1]) c.fillRect(cx - L[0] * 8 * q, cy - L[1] * 8 * q, 10, 10); box(cx, cy, 10, 10, '#6e665e'); c.fillStyle = '#14100e'; c.fillRect(cx + 2.6, cy + 2.6, 4.8, 4.8); }
      if (o.sign) disc(-w * 0.28, 0, 6, o.sign);
    });
    if (o.chim) { const p = gp(x, y, rot, w * 0.26 + 5, -h * 0.34 + 5); A.push({ k: 'smoke', x: p[0], y: p[1], o: 1 }); }
  }
  // cloth panels round a pole: each lit or shaded by the way it faces
  function cone(x, y, r, n, colOf, L) {
    for (let i = 0; i < n; i++) { const a0 = i * TAU / n, a1 = (i + 1) * TAU / n, am = (a0 + a1) / 2, d = Math.cos(am) * L[0] + Math.sin(am) * L[1]; c.fillStyle = sh(colOf(i), d > 0 ? d * 0.14 : d * 0.32); c.beginPath(); c.moveTo(x, y); c.arc(x, y, r, a0, a1); c.closePath(); c.fill(); }
    const g = c.createRadialGradient(x, y, r * 0.1, x, y, r); g.addColorStop(0, 'rgba(255,248,226,0.2)'); g.addColorStop(0.5, 'rgba(255,248,226,0)'); g.addColorStop(1, 'rgba(12,8,20,0.2)'); c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
    c.lineWidth = 0.8 * LWK; c.strokeStyle = 'rgba(20,12,6,0.3)'; c.beginPath(); for (let i = 0; i < n; i++) { const a = i * TAU / n; c.moveTo(x, y); c.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } c.stroke();
  }
  function tent(x, y, r, col, col2, n) {
    n = n || 10; const L = sunL();
    cast(r * 0.4, 0.42, function () { c.moveTo(x + r, y); c.arc(x, y, r, 0, TAU); });
    c.strokeStyle = 'rgba(50,40,30,0.6)'; c.lineWidth = 0.7 * LWK; c.beginPath();
    for (let i = 0; i < n; i += 2) { const a = (i + 0.5) * TAU / n; c.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r); c.lineTo(x + Math.cos(a) * (r + 9), y + Math.sin(a) * (r + 9)); }
    c.stroke(); c.fillStyle = '#3a2a1c'; for (let i = 0; i < n; i += 2) { const a = (i + 0.5) * TAU / n; c.fillRect(x + Math.cos(a) * (r + 9) - 1, y + Math.sin(a) * (r + 9) - 1, 2, 2); }
    cone(x, y, r, n, function (i) { return i % 2 ? (col2 || sh(col, -0.1)) : col; }, L);
    c.strokeStyle = 'rgba(20,12,6,0.22)'; c.lineWidth = 0.9 * LWK; c.beginPath(); c.arc(x, y, r * 0.86, 0, TAU); c.stroke();                                  // the valance
    c.strokeStyle = ink(col); c.lineWidth = 1.2 * LWK; c.beginPath(); c.arc(x, y, r, 0, TAU); c.stroke();
    snowOn(x, y - r * 0.2, r * 1.6, r * 1.4);
    disc(x, y, Math.max(2.6, r * 0.06), '#4a3a28');
  }
  // a ridge tent: two slopes of cloth, guy ropes, its flaps drawn back
  function atent(x, y, w, h, rot, col) {
    at(x, y, rot, function () {
      const L = sunL(), lit = L[1] < 0 ? -1 : 1;
      c.strokeStyle = 'rgba(60,50,40,0.6)'; c.lineWidth = 0.8 * LWK; c.beginPath();
      for (const sx of [-1, 1]) for (const sy of [-1, 1]) { c.moveTo(sx * w / 2, sy * h / 2); c.lineTo(sx * (w / 2 + 6), sy * (h / 2 + 6)); }
      c.stroke(); c.fillStyle = '#3a2a1c'; for (const sx of [-1, 1]) for (const sy of [-1, 1]) c.fillRect(sx * (w / 2 + 6) - 1, sy * (h / 2 + 6) - 1, 2, 2);
      cast(9, 0.42, function () { c.rect(-w / 2, -h / 2, w, h); });
      for (const sy of [-1, 1]) {
        const d = sy * L[1], base = sh(col, d > 0 ? d * 0.12 : d * 0.3), g = c.createLinearGradient(0, 0, 0, sy * h / 2);
        g.addColorStop(0, sh(base, 0.07)); g.addColorStop(1, sh(base, -0.08)); c.fillStyle = g; c.fillRect(-w / 2, sy < 0 ? -h / 2 : 0, w, h / 2);
        c.strokeStyle = 'rgba(20,12,6,0.12)'; c.lineWidth = 0.9 * LWK; c.beginPath();                                                                        // the cloth hangs in soft folds
        for (let i = 1; i < 5; i++) { const xx = -w / 2 + i * w / 5 + (rnd() - 0.5) * 4; c.moveTo(xx, sy * 1.5); c.quadraticCurveTo(xx + 2, sy * h * 0.26, xx - 1, sy * h / 2); }
        c.stroke();
      }
      c.fillStyle = sh(col, -0.5); c.fillRect(-w / 2 - 2, -1, w + 4, 2); c.fillStyle = sh(col, 0.2); c.fillRect(-w / 2, lit < 0 ? -1 : 0.2, w, 0.8);
      poly([[w / 2, -h * 0.3], [w / 2 - h * 0.42, 0], [w / 2, h * 0.3]], '#1e1a18', 0);
      c.fillStyle = sh(col, 0.1); for (const sy of [-1, 1]) { c.beginPath(); c.moveTo(w / 2, sy * h * 0.3); c.lineTo(w / 2 - h * 0.2, sy * h * 0.16); c.lineTo(w / 2, sy * h * 0.46); c.closePath(); c.fill(); }
      c.strokeStyle = ink(col); c.lineWidth = 1.1 * LWK; c.strokeRect(-w / 2, -h / 2, w, h);
      snowOn(-w * 0.1, 0, w * 0.8, h);
    });
  }
  function wagon(x, y, rot, col, cover, s) {
    s = s || 1; const w = 60 * s, h = 28 * s;
    at(x, y, rot, function () {
      const L = sunL(), up = L[1] < 0;
      cast(cover ? 12 * s : 6 * s, 0.42, function () { c.rect(-w / 2, -h / 2 - 2, w, h + 4); });
      for (const sx of [-0.3, 0.3]) for (const sy of [-1, 1]) {                                        // wheels from above: the tyre, its iron, the hub
        const wx = sx * w, wy = sy * (h / 2 + 2); box(wx - 7 * s, wy - 2.6, 14 * s, 5.2, '#2e241c'); c.fillStyle = 'rgba(190,186,176,0.6)'; c.fillRect(wx - 7 * s + 1, wy + (sy < 0 ? -2.2 : 1.4), 14 * s - 2, 0.8);
        box(wx - 1.6, wy + sy * 1.4 - 1.6, 3.2, 3.2, '#6a5236');
      }
      line([[w / 2, -5], [w / 2 + 24 * s, -5]], '#3a2a1c', 2.8); line([[w / 2, 5], [w / 2 + 24 * s, 5]], '#3a2a1c', 2.8); line([[w / 2, -5.4], [w / 2 + 24 * s, -5.4]], '#7a6040', 1.2); line([[w / 2, 4.6], [w / 2 + 24 * s, 4.6]], '#7a6040', 1.2);
      box(-w / 2, -h / 2, w, h, col);
      for (let yy = -h / 2 + 5; yy < h / 2 - 1; yy += 5) { c.fillStyle = 'rgba(20,12,6,0.26)'; c.fillRect(-w / 2 + 1, yy, w - 2, 0.9); c.fillStyle = 'rgba(255,244,214,0.1)'; c.fillRect(-w / 2 + 1, yy + (up ? 0.9 : -0.8), w - 2, 0.8); }
      if (cover) {                                                                                      // canvas over hoops: half a barrel, lightest where it turns to the sun
        const cw = w * 0.78, x0 = -w / 2 + 3, y0 = -h / 2 - 2, ch = h + 4, g = c.createLinearGradient(0, y0, 0, y0 + ch);
        g.addColorStop(0, sh(cover, up ? -0.08 : -0.36)); g.addColorStop(up ? 0.3 : 0.7, sh(cover, 0.16)); g.addColorStop(1, sh(cover, up ? -0.36 : -0.08));
        c.fillStyle = g; c.beginPath(); c.rect(x0, y0, cw, ch); c.fill(); c.strokeStyle = ink(cover); c.lineWidth = 1.1 * LWK; c.stroke();
        for (let i = 1; i < 5; i++) { const xx = x0 + i * cw / 5; c.fillStyle = 'rgba(20,12,6,0.24)'; c.fillRect(xx, y0, 1, ch); c.fillStyle = 'rgba(255,248,226,0.2)'; c.fillRect(xx + 1, y0, 0.9, ch); }
        c.fillStyle = 'rgba(20,14,10,0.5)'; c.beginPath(); c.ellipse(x0 + cw, 0, 2.2, ch * 0.34, 0, 0, TAU); c.fill();
        snowOn(-w * 0.1, 0, w * 0.7, h);
      }
      box(w / 2 - 9 * s, -h / 2 + 3, 7 * s, h - 6, sh(col, -0.25));
    });
  }
  function tower(x, y, r, col, roof) {
    col = col || '#8a8478'; const L = sunL();
    cast(roof ? 30 : 24, 0.44, function () { c.moveTo(x + r, y); c.arc(x, y, r, 0, TAU); });
    c.fillStyle = sh(col, -0.2); c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); c.strokeStyle = ink(col); c.lineWidth = 1.2 * LWK; c.stroke();
    if (roof) { cone(x, y, r * 0.92, 8, function (i) { return sh(roof, i % 2 ? -0.08 : 0.04); }, L); c.strokeStyle = ink(roof); c.lineWidth = 1 * LWK; c.beginPath(); c.arc(x, y, r * 0.92, 0, TAU); c.stroke(); disc(x, y, 2, sh(roof, -0.4), 0); snowOn(x, y, r * 1.4, r * 1.4); return; }
    for (let i = 0; i < 10; i++) {                                                                      // merlons round the wall walk
      const a = i * TAU / 10, d = Math.cos(a) * L[0] + Math.sin(a) * L[1]; c.fillStyle = sh(col, 0.06 + d * 0.16); c.beginPath(); c.arc(x, y, r - 0.6, a - 0.2, a + 0.2); c.arc(x, y, r * 0.66, a + 0.2, a - 0.2, true); c.closePath(); c.fill(); c.strokeStyle = ink(col, 0.5); c.lineWidth = 0.6 * LWK; c.stroke();
    }
    c.save(); c.beginPath(); c.arc(x, y, r * 0.6, 0, TAU); c.clip(); c.fillStyle = sh(col, -0.56); c.fillRect(x - r, y - r, r * 2, r * 2);             // the floor inside, the wall's shadow across it
    c.fillStyle = sh(col, -0.3); c.beginPath(); c.arc(x - L[0] * r * 0.24, y - L[1] * r * 0.24, r * 0.6, 0, TAU); c.fill(); c.restore();
    c.strokeStyle = 'rgba(0,0,0,0.4)'; c.lineWidth = 0.9 * LWK; c.beginPath(); c.arc(x, y, r * 0.6, 0, TAU); c.stroke();
  }
  function stone(x, y, r, col, seed) {
    const n = 8, pts = []; for (let i = 0; i < n; i++) { const a = i * TAU / n + rnd() * 0.5, q = r * (0.78 + rnd() * 0.3); pts.push([Math.cos(a) * q, Math.sin(a) * q * 0.9]); }
    const L = sunL(); drop(x, y, r * 1.05, r * 0.9, r * 0.5, 0.46);
    const P = function (sc, ox, oy) { c.beginPath(); for (let i = 0; i < n; i++) { const px = x + ox + pts[i][0] * sc, py = y + oy + pts[i][1] * sc; if (i) c.lineTo(px, py); else c.moveTo(px, py); } c.closePath(); };
    let g = c.createLinearGradient(x + L[0] * r, y + L[1] * r, x - L[0] * r, y - L[1] * r); g.addColorStop(0, sh(col, -0.1)); g.addColorStop(1, sh(col, -0.48));
    P(1, 0, 0); c.fillStyle = g; c.fill(); c.strokeStyle = sh(col, -0.66); c.lineWidth = 1.1 * LWK; c.stroke();
    g = c.createLinearGradient(x + L[0] * r, y + L[1] * r, x - L[0] * r * 0.6, y - L[1] * r * 0.6); g.addColorStop(0, sh(col, 0.3)); g.addColorStop(1, sh(col, -0.06));
    P(0.74, L[0] * r * 0.16, L[1] * r * 0.16); c.fillStyle = g; c.fill();
    P(0.36, L[0] * r * 0.36, L[1] * r * 0.36); c.fillStyle = sh(col, 0.38); c.globalAlpha = 0.7; c.fill(); c.globalAlpha = 1;
    if (SNOW) ell(x + L[0] * r * 0.2, y + L[1] * r * 0.24, r * 0.5, r * 0.36, '#f4f9fc');
  }
  function softLine(pts, h, w, a) { const L = sunL(); c.save(); c.filter = 'blur(' + (2.2 * scl()).toFixed(1) + 'px)'; c.lineCap = 'round'; c.lineJoin = 'round'; line(pts.map(function (p) { return [p[0] - L[0] * h, p[1] - L[1] * h]; }), 'rgba(12,8,22,' + a + ')', w); c.restore(); }
  function palisade(pts) {
    const L = sunL(); softLine(pts, 7, 11, 0.42);
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i], b = pts[i + 1], d = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(d / 8));
      for (let j = 0; j <= n; j++) { const x = a[0] + (b[0] - a[0]) * j / n, y = a[1] + (b[1] - a[1]) * j / n; disc(x, y, 4.6, sh('#6a4c2e', (rnd() - 0.5) * 0.16)); disc(x + L[0] * 0.7, y + L[1] * 0.7, 2.3, '#b08c60', 0); c.fillStyle = 'rgba(60,36,14,0.5)'; c.beginPath(); c.arc(x + L[0] * 0.7, y + L[1] * 0.7, 0.8, 0, TAU); c.fill(); }
    }
  }
  function fence(pts, col) {
    col = col || '#6a5236'; const L = sunL();
    line(pts.map(function (p) { return [p[0] - L[0] * 3, p[1] - L[1] * 3]; }), 'rgba(12,8,22,0.24)', 3.6);
    line(pts, sh(col, -0.5), 3); line(pts, col, 2); line(pts.map(function (p) { return [p[0] + L[0] * 0.6, p[1] + L[1] * 0.6]; }), sh(col, 0.24), 0.7);
    for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1], d = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(d / 16)); for (let j = 0; j <= n; j++) disc(a[0] + (b[0] - a[0]) * j / n, a[1] + (b[1] - a[1]) * j / n, 2.4, sh(col, 0.12)); }
  }
  function wall(pts, col, w) {
    w = w || 12; const L = sunL(); softLine(pts, 9, w, 0.42);
    c.lineJoin = 'miter'; line(pts, ink(col), w + 2.4); line(pts, col, w);
    line(pts.map(function (p) { return [p[0] + L[0] * w * 0.3, p[1] + L[1] * w * 0.3]; }), sh(col, 0.18), w * 0.34);
    line(pts.map(function (p) { return [p[0] - L[0] * w * 0.3, p[1] - L[1] * w * 0.3]; }), sh(col, -0.18), w * 0.3);
    c.setLineDash([1, 7]); line(pts, 'rgba(20,16,14,0.45)', w); c.setLineDash([]);
  }
  function pillar(x, y, r, col) { const L = sunL(); cast(r * 2.6, 0.4, function () { c.moveTo(x + r, y); c.arc(x, y, r, 0, TAU); }, 1.8); disc(x, y, r, sh(col, -0.2)); disc(x, y, r * 0.68, col, ink(col, 0.5)); c.fillStyle = 'rgba(255,255,255,0.4)'; c.beginPath(); c.arc(x + L[0] * r * 0.24, y + L[1] * r * 0.24, r * 0.22, 0, TAU); c.fill(); }

  // ---------------- the things that stand about a stop ----------------
  function crate(x, y, s, rot) {
    s = s || 10; at(x, y, rot || 0, function () {
      drop(0, 0, s * 0.74, s * 0.74, 3, 0.44); box(-s / 2, -s / 2, s, s, '#8a6a42');
      c.strokeStyle = 'rgba(40,26,12,0.36)'; c.lineWidth = 0.8 * LWK; c.beginPath(); for (let i = 1; i < 3; i++) { c.moveTo(-s / 2 + i * s / 3, -s / 2 + 1); c.lineTo(-s / 2 + i * s / 3, s / 2 - 1); } c.stroke();
      c.strokeStyle = '#5a4226'; c.lineWidth = 1.5 * LWK; c.strokeRect(-s / 2 + 1.3, -s / 2 + 1.3, s - 2.6, s - 2.6); c.beginPath(); c.moveTo(-s / 2 + 1.5, -s / 2 + 1.5); c.lineTo(s / 2 - 1.5, s / 2 - 1.5); c.stroke();
      c.strokeStyle = 'rgba(255,240,205,0.26)'; c.lineWidth = 0.6 * LWK; c.beginPath(); c.moveTo(-s / 2 + 1.1, -s / 2 + 0.9); c.lineTo(s / 2 - 2, s / 2 - 2.2); c.stroke();
    });
  }
  function barrel(x, y, r, top) {
    r = r || 6; const L = sunL(); drop(x, y, r * 1.05, r * 1.05, 3.4, 0.46); disc(x, y, r, '#5a3e24');
    c.strokeStyle = 'rgba(176,172,160,0.85)'; c.lineWidth = 1 * LWK; c.beginPath(); c.arc(x, y, r - 1, 0, TAU); c.stroke();                               // the iron hoop
    disc(x, y, r * 0.7, top || '#8a6840', 'rgba(30,20,10,0.5)');
    if (!top) { c.strokeStyle = 'rgba(40,26,12,0.3)'; c.lineWidth = 0.7 * LWK; c.beginPath(); for (let i = -1; i <= 1; i++) { const dx = i * r * 0.3, hh = Math.sqrt(Math.max(0, r * r * 0.46 - dx * dx)); c.moveTo(x + dx, y - hh); c.lineTo(x + dx, y + hh); } c.stroke(); }
    else { c.strokeStyle = 'rgba(255,255,255,0.5)'; c.lineWidth = 0.9 * LWK; c.beginPath(); c.arc(x, y, r * 0.44, Math.atan2(L[1], L[0]) - 0.7, Math.atan2(L[1], L[0]) + 0.7); c.stroke(); }
  }
  function sack(x, y, col) {
    col = col || '#b8a47a'; const rot = rnd(); drop(x, y, 6.2, 4.8, 2.4, 0.4); lell(x, y, 6, 4.6, col, rot);
    at(x, y, rot, function () { c.strokeStyle = ink(col, 0.5); c.lineWidth = 0.7 * LWK; c.beginPath(); c.moveTo(-3.4, -1.6); c.quadraticCurveTo(0, 0.6, 3.6, -1.2); c.stroke(); box(4.2, -1.4, 2.4, 2.8, sh(col, -0.2)); line([[4.4, -1.8], [4.4, 1.8]], '#5a4226', 0.9); });
  }
  function chest(x, y, rot, open) {
    at(x, y, rot || 0, function () {
      drop(0, 0, 10, 7.4, 3, 0.44); box(-8, -5.5, 16, 11, '#6a4628');
      if (open) { box(-6.5, -4, 13, 8, '#c89428', 0); for (let i = 0; i < 9; i++) { const cx = -5 + rnd() * 10, cy = -2.6 + rnd() * 5.2; c.fillStyle = '#8a6410'; c.beginPath(); c.ellipse(cx + 0.4, cy + 0.5, 1.5, 1.2, 0, 0, TAU); c.fill(); c.fillStyle = i % 3 ? '#f0c848' : '#fff0a0'; c.beginPath(); c.ellipse(cx, cy, 1.4, 1.1, 0, 0, TAU); c.fill(); } box(-8, -8.4, 16, 3, '#553820'); }
      else { c.strokeStyle = 'rgba(40,24,10,0.35)'; c.lineWidth = 0.7 * LWK; c.beginPath(); for (const yy of [-2, 2]) { c.moveTo(-7.4, yy); c.lineTo(7.4, yy); } c.stroke(); box(-5.2, -5.5, 2.4, 11, '#c8a040', 0); box(2.8, -5.5, 2.4, 11, '#c8a040', 0); box(-1.6, 2.6, 3.2, 3.4, '#e8c060'); }
    });
  }
  function hay(x, y, rot) {
    at(x, y, rot || 0, function () {
      drop(0, 0, 12, 8, 3.4, 0.42); box(-10, -6, 20, 12, '#d0b050');
      c.lineWidth = 0.7 * LWK; for (let i = 0; i < 22; i++) { const px = -9 + rnd() * 18, py = -5 + rnd() * 10; c.strokeStyle = rnd() < 0.5 ? 'rgba(120,90,20,0.5)' : 'rgba(255,240,170,0.5)'; c.beginPath(); c.moveTo(px, py); c.lineTo(px + 2 + rnd() * 3, py + (rnd() - 0.5) * 1.6); c.stroke(); }
      c.strokeStyle = 'rgba(90,60,20,0.8)'; c.lineWidth = 1 * LWK; c.beginPath(); c.moveTo(-4, -6); c.lineTo(-4, 6); c.moveTo(4, -6); c.lineTo(4, 6); c.stroke();
    });
  }
  // those who live and work at a stop: drawn by the same hand as the soldiers, only small
  function person(x, y, ang, cloth, o) {
    o = o || {};
    if (!G.Fig || !G.Fig.kit) return;
    const n = (rnd() * 97) | 0;
    const kit = { cloth: cloth, trim: sh(cloth, 0.34), armor: o.hood ? 'robe' : o.helm ? 'mail' : (n % 3 ? 'tunic' : 'leather'), head: o.hood ? 'hood' : o.helm ? 'kettle' : ['bald', 'tonsure', 'coif', 'bald', 'hood'][n % 5], weapon: o.spear ? 'spear' : 'fist' };
    drop(x, y, 6, 6, 2.4, 0.42);
    G.Fig.kit(c, kit, x, y, 6.4, ang, 3 + n);
  }
  function horse(x, y, ang, col) {
    at(x, y, ang, function () {
      drop(2, 0, 16, 8.4, 4.4, 0.46);
      line([[-12, 0], [-18.5, 1.6], [-22, 0.4]], sh(col, -0.5), 2.8);
      lell(-5.4, 0, 7.4, 6.6, col); lell(1, 0, 12.6, 6, col); lell(11.4, 0, 6.6, 3.5, col, 0, 0); lell(17.6, 0, 4.8, 2.7, col);
      lell(21.2, 0, 2.2, 1.9, sh(col, -0.22), 0, 0);
      for (const s of [-1, 1]) poly([[15.2, s * 1.6], [16.8, s * 3.6], [17.6, s * 1.9]], sh(col, -0.2));
      line([[6.4, 0], [15.4, 0]], sh(col, -0.56), 2.4); line([[6.6, -0.5], [15, -0.5]], sh(col, -0.3), 0.8);
      box(-3, -5.6, 7.4, 11.2, '#7a2e26'); c.fillStyle = 'rgba(232,192,96,0.8)'; c.fillRect(-3, -5.6, 7.4, 1); c.fillRect(-3, 4.6, 7.4, 1);
    });
  }
  function well(x, y, r) {
    const L = sunL(); cast(7, 0.42, function () { c.moveTo(x + r, y); c.arc(x, y, r, 0, TAU); });
    c.fillStyle = '#5e594f'; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); c.strokeStyle = ink('#8a8478'); c.lineWidth = 1.1 * LWK; c.stroke();
    const n = Math.max(8, Math.round(r * 0.9));
    for (let i = 0; i < n; i++) { const a = i * TAU / n, d = Math.cos(a) * L[0] + Math.sin(a) * L[1]; c.fillStyle = sh('#9a9488', d * 0.2 + (rnd() - 0.5) * 0.08); c.beginPath(); c.arc(x, y, r - 0.5, a - TAU / n * 0.42, a + TAU / n * 0.42); c.arc(x, y, r * 0.6, a + TAU / n * 0.42, a - TAU / n * 0.42, true); c.closePath(); c.fill(); }
    c.save(); c.beginPath(); c.arc(x, y, r * 0.56, 0, TAU); c.clip(); c.fillStyle = '#0e1a24'; c.fillRect(x - r, y - r, r * 2, r * 2); c.fillStyle = '#24465c'; c.beginPath(); c.arc(x - L[0] * r * 0.22, y - L[1] * r * 0.22, r * 0.56, 0, TAU); c.fill();
    c.strokeStyle = 'rgba(200,232,255,0.5)'; c.lineWidth = 0.8 * LWK; c.beginPath(); c.arc(x - L[0] * r * 0.2, y - L[1] * r * 0.2, r * 0.26, 0.4, 2.2); c.stroke(); c.restore();
    line([[x - r - 3, y + 1.4], [x + r + 3, y + 1.4]], 'rgba(12,8,22,0.3)', 2.6); line([[x - r - 3, y], [x + r + 3, y]], '#4a3826', 3); line([[x - r - 3, y - 0.6], [x + r + 3, y - 0.6]], '#8a6c48', 1);
    box(x + r * 0.2, y - 2.6, 5.2, 5.2, '#6a4a2c'); disc(x - r - 3, y, 2.2, '#5a4630'); disc(x + r + 3, y, 2.2, '#5a4630');
  }
  function firepit(x, y, s, col) {
    s = s || 1;
    sblob(x, y, 20 * s, 18 * s, '#18120e', 0.6);
    if (s >= 0.1) sblob(x, y, 15 * s, 14 * s, col || '#ff8a30', 0.34);                                                                                  // the ground glows a little under it
    for (let i = 0; i < 9; i++) { const a = i * TAU / 9 + rnd() * 0.2; lell(x + Math.cos(a) * 10 * s, y + Math.sin(a) * 10 * s, 3 * s, 2.6 * s, sh('#7a756c', (rnd() - 0.5) * 0.2), a); }
    for (const sg of [1, -1]) { line([[x - 6 * s, y - sg * 4 * s], [x + 6 * s, y + sg * 4 * s]], '#241810', 3 * s); line([[x - 6 * s, y - sg * 4 * s - 0.5 * s], [x + 5 * s, y + sg * 3.4 * s - 0.5 * s]], '#6a4a30', 0.9 * s); }
    A.push({ k: 'fire', x: x, y: y, s: s, col: col });
  }
  function logSeat(x, y, rot, L2) {
    at(x, y, rot, function () {
      const L = sunL(), up = L[1] < 0 ? -1 : 1; drop(0, 0, L2 * 1.04, 4.6, 2.6, 0.42);
      const g = c.createLinearGradient(0, up * 3.5, 0, -up * 3.5); g.addColorStop(0, '#7a5e40'); g.addColorStop(0.5, '#5c4630'); g.addColorStop(1, '#3a2a1c');
      c.fillStyle = g; rr(-L2, -3.5, L2 * 2, 7, 2.2); c.fill(); c.strokeStyle = '#2a1c10'; c.lineWidth = 1 * LWK; c.stroke();
      c.strokeStyle = 'rgba(20,12,6,0.3)'; c.lineWidth = 0.6 * LWK; c.beginPath(); for (let i = 0; i < 5; i++) { const xx = -L2 + 3 + rnd() * (L2 * 2 - 8); c.moveTo(xx, -2.4 + rnd() * 4); c.lineTo(xx + 3 + rnd() * 4, -2.4 + rnd() * 4.6); } c.stroke();
      lell(L2 - 0.4, 0, 2, 3.4, '#c8a472', 0); c.strokeStyle = 'rgba(90,60,30,0.6)'; c.lineWidth = 0.5 * LWK; c.beginPath(); c.ellipse(L2 - 0.4, 0, 1, 1.8, 0, 0, TAU); c.stroke();
    });
  }
  function table(x, y, w, h, rot, goods) {
    at(x, y, rot || 0, function () {
      cast(5, 0.4, function () { c.rect(-w / 2, -h / 2, w, h); }, 1.8); box(-w / 2, -h / 2, w, h, '#8a6a42');
      const along = w >= h; c.fillStyle = 'rgba(30,18,8,0.26)'; if (along) for (let yy = -h / 2 + 5; yy < h / 2 - 2; yy += 5) c.fillRect(-w / 2 + 1, yy, w - 2, 0.8); else for (let xx = -w / 2 + 5; xx < w / 2 - 2; xx += 5) c.fillRect(xx, -h / 2 + 1, 0.8, h - 2);
      if (goods) for (let i = 0; i < Math.max(w, h) / 6; i++) { const gx = along ? -w / 2 + 4 + i * 6 + rnd() * 2 : (rnd() - 0.5) * (w - 6), gy = along ? (rnd() - 0.5) * (h - 6) : -h / 2 + 4 + i * 6 + rnd() * 2, r = 1.7 + rnd() * 1.2; c.fillStyle = 'rgba(12,8,20,0.3)'; c.beginPath(); c.arc(gx + 0.8, gy + 1, r, 0, TAU); c.fill(); disc(gx, gy, r, goods[(rnd() * goods.length) | 0], 'rgba(0,0,0,0.4)'); }
    });
  }
  function rug(x, y, w, h, rot, col, col2) {
    at(x, y, rot || 0, function () {
      c.strokeStyle = sh(col2, -0.1); c.lineWidth = 0.8 * LWK; c.beginPath(); for (const sx of [-1, 1]) for (let yy = -h / 2 + 1.5; yy < h / 2; yy += 2.4) { c.moveTo(sx * w / 2, yy); c.lineTo(sx * (w / 2 + 2.6), yy); } c.stroke();            // the fringe
      c.fillStyle = 'rgba(12,8,20,0.24)'; c.fillRect(-w / 2 + 1.2, -h / 2 + 1.6, w, h);
      c.fillStyle = col; c.fillRect(-w / 2, -h / 2, w, h);
      c.fillStyle = 'rgba(0,0,0,0.07)'; for (let yy = -h / 2; yy < h / 2; yy += 2) c.fillRect(-w / 2, yy, w, 0.8);                                         // the weave
      c.strokeStyle = col2; c.lineWidth = 1.6 * LWK; c.strokeRect(-w / 2 + 3, -h / 2 + 3, w - 6, h - 6); c.lineWidth = 0.7 * LWK; c.strokeRect(-w / 2 + 5.6, -h / 2 + 5.6, w - 11.2, h - 11.2);
      c.fillStyle = col2; c.beginPath(); c.moveTo(0, -h / 2 + 8); c.lineTo(w / 2 - 9, 0); c.lineTo(0, h / 2 - 8); c.lineTo(-w / 2 + 9, 0); c.closePath(); c.fill();
      c.fillStyle = col; c.beginPath(); c.moveTo(0, -h / 2 + 12); c.lineTo(w / 2 - 15, 0); c.lineTo(0, h / 2 - 12); c.lineTo(-w / 2 + 15, 0); c.closePath(); c.fill();
      c.fillStyle = col2; c.beginPath(); c.arc(0, 0, 2, 0, TAU); c.fill(); c.strokeStyle = ink(col, 0.6); c.lineWidth = 1 * LWK; c.strokeRect(-w / 2, -h / 2, w, h);
    });
  }
  function bed(x, y, rot, col, taken) {
    at(x, y, rot || 0, function () {
      drop(0, 0, 12, 6.6, 2.4, 0.38); box(-11, -5.5, 22, 11, '#e8e2d0'); box(-4, -5.5, 15, 11, col, 0);
      c.strokeStyle = 'rgba(12,8,20,0.2)'; c.lineWidth = 0.8 * LWK; c.beginPath(); c.moveTo(-1, -4.6); c.quadraticCurveTo(2, 0, -0.4, 4.6); c.moveTo(4.6, -4.6); c.quadraticCurveTo(6.6, -1, 5, 4.6); c.stroke();
      c.fillStyle = 'rgba(255,255,255,0.22)'; c.fillRect(-4, -5.5, 1.4, 11); c.strokeStyle = ink(col, 0.7); c.lineWidth = 1 * LWK; c.strokeRect(-11, -5.5, 22, 11);
      lell(-7.4, 0, 2.7, 3.7, '#ffffff', 0, 'rgba(0,0,0,0.25)'); if (taken) lell(-7.2, 0, 2.4, 2.5, SKIN[(rnd() * 4) | 0], 0, 'rgba(0,0,0,0.4)');
    });
  }
  function garden(x, y, w, h, col) {
    box(x - 1.5, y - 1.5, w + 3, h + 3, '#6a5236'); c.fillStyle = '#3a2c1e'; c.fillRect(x, y, w, h);
    c.fillStyle = 'rgba(0,0,0,0.24)'; for (let yy = y + 1.5; yy < y + h - 2; yy += 7) c.fillRect(x + 1, yy, w - 2, 2.2);                                    // furrows
    c.fillStyle = 'rgba(255,236,200,0.08)'; for (let yy = y + 4.5; yy < y + h - 2; yy += 7) c.fillRect(x + 1, yy, w - 2, 1.6);
    for (let yy = y + 5; yy < y + h - 2; yy += 7) for (let xx = x + 5; xx < x + w - 2; xx += 7) {
      const px = xx + rnd() * 1.5, py = yy + rnd() * 1.5, r = 2.2 + rnd(), cc = Array.isArray(col) ? col[(rnd() * col.length) | 0] : col;
      c.fillStyle = 'rgba(8,6,14,0.32)'; c.beginPath(); c.arc(px + 1, py + 1.3, r, 0, TAU); c.fill(); disc(px, py, r, cc, 0);
      c.fillStyle = sh(cc, 0.3); c.beginPath(); c.arc(px - r * 0.3, py - r * 0.34, r * 0.34, 0, TAU); c.fill();
    }
  }
  function bush(x, y, r, col) {
    const L = sunL(); drop(x, y, r * 1.16, r * 0.96, r * 0.36, 0.46);
    for (let i = 0; i < 7; i++) { const a = i * TAU / 7 + rnd(); c.fillStyle = sh(col, -0.34 + (i % 2) * 0.08); c.beginPath(); c.arc(x + Math.cos(a) * r * 0.55, y + Math.sin(a) * r * 0.48, r * 0.56, 0, TAU); c.fill(); }
    for (let i = 0; i < 6; i++) { const a = i * TAU / 6 + rnd(); c.fillStyle = sh(col, -0.08 + (i % 2) * 0.1); c.beginPath(); c.arc(x + L[0] * r * 0.14 + Math.cos(a) * r * 0.34, y + L[1] * r * 0.14 + Math.sin(a) * r * 0.3, r * 0.4, 0, TAU); c.fill(); }
    for (let i = 0; i < 4; i++) { const a = i * TAU / 4 + rnd(); c.fillStyle = sh(col, 0.2 + (i % 2) * 0.1); c.beginPath(); c.arc(x + L[0] * r * 0.34 + Math.cos(a) * r * 0.2, y + L[1] * r * 0.34 + Math.sin(a) * r * 0.18, r * 0.24, 0, TAU); c.fill(); }
    if (SNOW) ell(x + L[0] * r * 0.2, y + L[1] * r * 0.24, r * 0.5, r * 0.36, '#f4f9fc');
  }
  function brazier(x, y, col) { drop(x, y, 6.4, 6, 3.4, 0.46); disc(x, y, 5.8, '#3a3632'); c.strokeStyle = 'rgba(190,186,176,0.5)'; c.lineWidth = 0.8 * LWK; c.beginPath(); c.arc(x, y, 4.9, 0, TAU); c.stroke(); disc(x, y, 3.8, '#4a1e12', 0); sblob(x, y, 5, 5, col || '#ff8a30', 0.7); A.push({ k: 'fire', x: x, y: y, s: 0.62, col: col }); }
  function cauldron(x, y, r, col) { const L = sunL(); drop(x, y, r * 1.06, r * 1.06, 3.6, 0.46); disc(x, y, r, '#2e2a27'); c.strokeStyle = 'rgba(150,146,138,0.6)'; c.lineWidth = 0.9 * LWK; c.beginPath(); c.arc(x, y, r - 1, 0, TAU); c.stroke(); disc(x, y, r * 0.74, col, 'rgba(0,0,0,0.5)'); c.strokeStyle = 'rgba(255,255,255,0.5)'; c.lineWidth = 0.9 * LWK; c.beginPath(); c.arc(x, y, r * 0.5, Math.atan2(L[1], L[0]) - 0.6, Math.atan2(L[1], L[0]) + 0.6); c.stroke(); A.push({ k: 'bubble', x: x, y: y, r: r * 0.6, col: sh(col, 0.4) }); }

  // ---------------- grain over the whole of a finished stop ----------------
  let GRN = null;
  function grain2() {
    if (GRN) return GRN;
    const N = 128, cv = document.createElement('canvas'); cv.width = cv.height = N;
    const g = cv.getContext('2d'), im = g.createImageData(N, N), d = im.data, v = new Float32Array(N * N);
    let s = 9173; const r = function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
    for (const oct of [[8, 0.5], [16, 0.3], [32, 0.2]]) {
      const P = oct[0], cell = N / P, lat = new Float32Array(P * P); for (let i = 0; i < P * P; i++) lat[i] = r();
      for (let y = 0; y < N; y++) { const fy = y / cell, y0 = Math.floor(fy), ty = fy - y0, uy = ty * ty * (3 - 2 * ty), r0 = (y0 % P) * P, r1 = ((y0 + 1) % P) * P;
        for (let x = 0; x < N; x++) { const fx = x / cell, x0 = Math.floor(fx), tx = fx - x0, ux = tx * tx * (3 - 2 * tx), c0 = x0 % P, c1 = (x0 + 1) % P; v[y * N + x] += oct[1] * ((lat[r0 + c0] * (1 - ux) + lat[r0 + c1] * ux) * (1 - uy) + (lat[r1 + c0] * (1 - ux) + lat[r1 + c1] * ux) * uy); } }
    }
    for (let i = 0; i < N * N; i++) { const q = Math.max(0, Math.min(255, Math.round(128 + (v[i] - 0.5) * 300))); d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = q; d[i * 4 + 3] = 255; }
    g.putImageData(im, 0, 0); return (GRN = cv);
  }
  function begin() { GROUND = true; COURT = null; }
  function finish() {
    if (typeof document !== 'undefined' && c.canvas && c.canvas.width) {
      const cv = c.canvas, t = document.createElement('canvas'); t.width = cv.width; t.height = cv.height;
      const g = t.getContext('2d'), k = scl() * 2; g.save(); g.scale(k, k); g.fillStyle = g.createPattern(grain2(), 'repeat'); g.fillRect(0, 0, cv.width / k + 1, cv.height / k + 1); g.restore();
      g.globalCompositeOperation = 'destination-in'; g.drawImage(cv, 0, 0);                                                                              // grain only where the stop is painted
      c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'soft-light'; c.globalAlpha = 0.24; c.drawImage(t, 0, 0); c.restore();
    }
  }

  // ---------------- a stop composed of fewer things, drawn at the soldiers' own scale ----------------
  // draw small parts larger: k times the size, their outlines kept near the weight of a soldier's
  function big(x, y, k, fn) {
    const n0 = A.length, o = LWK; c.save(); c.translate(x, y); c.scale(k, k); LWK = o * 1.5 / k; fn(); LWK = o; c.restore();
    for (let i = n0; i < A.length; i++) { const p = A[i]; p.x = x + (p.x || 0) * k; p.y = y + (p.y || 0) * k; if (p.r) p.r *= k; if (p.s) p.s *= k; }
  }
  function folk(x, y, ang, kit, r, id) { drop(x, y, r * 0.96, r * 0.9, r * 0.32, 0.44); if (G.Fig && G.Fig.kit) G.Fig.kit(c, kit, x, y, r, ang, id || 5); }
  function bigTent(x, y, w, h, rot, col) {
    at(x, y, rot, function () {
      const L = sunL(), lit = L[1] < 0 ? -1 : 1;
      for (const sx of [-1, -0.34, 0.34, 1]) for (const sy of [-1, 1]) {                                 // guy ropes to their pegs, each with its thin shadow
        const x0 = sx * w / 2, y0 = sy * h / 2, x1 = x0 + sx * 7, y1 = sy * (h / 2 + 17);
        line([[x0 - L[0] * 2, y0 - L[1] * 2], [x1, y1]], 'rgba(12,8,22,0.2)', 1.6); line([[x0, y0], [x1, y1]], '#8a7450', 1.3); line([[x0, y0], [x1, y1]], 'rgba(255,240,205,0.3)', 0.5);
        disc(x1, y1, 2.3, '#4a3826');
      }
      cast(22, 0.46, function () { c.rect(-w / 2, -h / 2, w, h); }, 3.4);
      for (const sy of [-1, 1]) {
        const d = sy * L[1], base = sh(col, d > 0 ? d * 0.12 : d * 0.3), g = c.createLinearGradient(0, 0, 0, sy * h / 2);
        g.addColorStop(0, sh(base, 0.08)); g.addColorStop(0.7, sh(base, -0.04)); g.addColorStop(1, sh(base, -0.15)); c.fillStyle = g; c.fillRect(-w / 2, sy < 0 ? -h / 2 : 0, w, h / 2);
        c.lineCap = 'round';
        for (let i = 0; i < 9; i++) {                                                                    // the cloth sags in folds between its pegs
          const xx = -w / 2 + (i + 0.5) * w / 9 + (rnd() - 0.5) * 6, bow = (rnd() - 0.5) * 8, end = (rnd() - 0.5) * 6;
          c.strokeStyle = 'rgba(20,12,6,' + (0.07 + rnd() * 0.08).toFixed(3) + ')'; c.lineWidth = 1.6 + rnd() * 2.2; c.beginPath(); c.moveTo(xx, sy * 3); c.quadraticCurveTo(xx + bow, sy * h * 0.28, xx + end, sy * (h / 2 - 2)); c.stroke();
          if (d > 0) { c.strokeStyle = 'rgba(255,248,226,0.11)'; c.lineWidth = 1.2 * LWK; c.beginPath(); c.moveTo(xx + 3, sy * 3); c.quadraticCurveTo(xx + bow + 3, sy * h * 0.28, xx + end + 3, sy * (h / 2 - 2)); c.stroke(); }
        }
        c.lineCap = 'butt';
        c.strokeStyle = 'rgba(20,12,6,0.24)'; c.lineWidth = 0.9 * LWK; c.setLineDash([3, 2.4]); for (const q of [-0.25, 0.22]) { c.beginPath(); c.moveTo(q * w, sy * 2); c.lineTo(q * w, sy * h / 2); c.stroke(); } c.setLineDash([]);   // sewn from widths
        c.fillStyle = 'rgba(20,12,6,0.15)'; c.fillRect(-w / 2, sy < 0 ? -h / 2 : h / 2 - 3.4, w, 3.4);                                                  // the hem
      }
      for (let i = 0; i < 2; i++) {                                                                      // patches, stitched on
        const px = -w * 0.36 + rnd() * w * 0.5, py = (i ? 1 : -1) * (h * 0.14 + rnd() * h * 0.16), pw = 11 + rnd() * 6, ph = 9 + rnd() * 4;
        c.save(); c.translate(px, py); c.rotate((rnd() - 0.5) * 0.5); c.fillStyle = sh(col, i ? -0.3 : -0.06); c.globalAlpha = 0.85; c.fillRect(-pw / 2, -ph / 2, pw, ph); c.globalAlpha = 1;
        c.strokeStyle = 'rgba(30,20,10,0.5)'; c.lineWidth = 0.8 * LWK; c.setLineDash([1.6, 1.6]); c.strokeRect(-pw / 2 + 1, -ph / 2 + 1, pw - 2, ph - 2); c.setLineDash([]); c.restore();
      }
      c.fillStyle = sh(col, -0.48); c.fillRect(-w / 2, -1.9, w, 3.8); c.fillStyle = sh(col, 0.22); c.fillRect(-w / 2, lit < 0 ? -1.9 : 0.7, w, 1.2);    // the ridge
      disc(-w / 2 - 3, 0, 3.6, '#6a4c2e');
      const dw = h * 0.36, dd = h * 0.52;                                                                // the way in: dark within, the foot of a bedroll showing, the flaps tied back
      c.save(); c.beginPath(); c.moveTo(w / 2 + 0.5, -dw); c.lineTo(w / 2 - dd, 0); c.lineTo(w / 2 + 0.5, dw); c.closePath(); c.fillStyle = '#15100d'; c.fill(); c.clip();
      c.fillStyle = '#6a3e30'; c.fillRect(w / 2 - dd * 0.62, -9, dd, 18); c.fillStyle = 'rgba(255,236,200,0.2)'; c.fillRect(w / 2 - dd * 0.62, -9, dd, 3); c.fillStyle = 'rgba(0,0,0,0.5)'; c.fillRect(w / 2 - dd, -dw, dd * 0.6, dw * 2); c.restore();
      for (const sy of [-1, 1]) { c.fillStyle = sh(col, sy * L[1] > 0 ? 0.14 : -0.08); c.beginPath(); c.moveTo(w / 2, sy * dw); c.lineTo(w / 2 - dd * 0.56, sy * dw * 0.44); c.lineTo(w / 2 - 2, sy * (dw + 14)); c.closePath(); c.fill(); c.strokeStyle = ink(col, 0.6); c.lineWidth = 1 * LWK; c.stroke(); }
      disc(w / 2 + 3, 0, 3.6, '#6a4c2e');
      c.strokeStyle = ink(col); c.lineWidth = 1.5 * LWK; c.strokeRect(-w / 2, -h / 2, w, h);
      snowOn(-w * 0.1, 0, w * 0.8, h);
    });
  }
  function bigFire(x, y, R) {
    sblob(x, y, R * 2.3, R * 2.1, '#120d0a', 0.62); sblob(x, y, R * 1.6, R * 1.5, '#ff8a30', 0.3);
    c.fillStyle = '#1c1612'; c.beginPath(); c.arc(x, y, R * 0.9, 0, TAU); c.fill();
    for (let i = 0; i < 30; i++) { const a = rnd() * TAU, d = Math.sqrt(rnd()) * R * 0.82; c.fillStyle = rnd() < 0.45 ? 'rgba(214,204,194,0.34)' : 'rgba(255,120,40,0.45)'; c.beginPath(); c.arc(x + Math.cos(a) * d, y + Math.sin(a) * d, 0.8 + rnd() * 1.7, 0, TAU); c.fill(); }   // ash and embers
    for (let i = 0; i < 13; i++) { const a = i * TAU / 13 + rnd() * 0.16, q = R * (0.2 + rnd() * 0.05), px = x + Math.cos(a) * R, py = y + Math.sin(a) * R; drop(px, py, q * 1.1, q * 0.9, 2.4, 0.42); lell(px, py, q * 1.15, q * 0.9, sh('#7c766c', (rnd() - 0.5) * 0.24), a + 1.57); }
    for (const a of [0.5, 2.6, 4.5]) at(x, y, a, function () {                                           // logs laid to the middle, burnt black where they meet
      const L = sunL(), up = L[1] < 0 ? -1 : 1, t = R * 0.22, x0 = R * 0.06, x1 = R * 0.78, g = c.createLinearGradient(0, up * t / 2, 0, -up * t / 2);
      g.addColorStop(0, '#7a5a3c'); g.addColorStop(0.5, '#52392a'); g.addColorStop(1, '#2e2018'); c.fillStyle = g; rr(x0, -t / 2, x1 - x0, t, t * 0.3); c.fill(); c.strokeStyle = '#1a120c'; c.lineWidth = 1 * LWK; c.stroke();
      const bg = c.createLinearGradient(x0, 0, x0 + (x1 - x0) * 0.62, 0); bg.addColorStop(0, 'rgba(10,8,8,0.95)'); bg.addColorStop(1, 'rgba(10,8,8,0)'); c.fillStyle = bg; rr(x0, -t / 2, x1 - x0, t, t * 0.3); c.fill();
      lell(x1 - 1, 0, t * 0.26, t * 0.46, '#b89468', 0);
    });
    A.push({ k: 'fire', x: x, y: y, s: R / 13 }); A.push({ k: 'glow', x: x, y: y, r: R * 3.3, col: '#ff9a40', a: 0.16, rate: 3 }); A.push({ k: 'smoke', x: x, y: y, o: 1 });
  }
  function bigLog(x, y, rot, L2, r) {
    at(x, y, rot, function () {
      const L = sunL(), up = L[1] < 0 ? -1 : 1; cast(8, 0.44, function () { c.rect(-L2, -r, L2 * 2, r * 2); }, 2.6);
      const g = c.createLinearGradient(0, up * r, 0, -up * r); g.addColorStop(0, '#8a6a48'); g.addColorStop(0.45, '#644a32'); g.addColorStop(1, '#38281a');
      c.fillStyle = g; rr(-L2, -r, L2 * 2, r * 2, r * 0.5); c.fill(); c.strokeStyle = '#24180e'; c.lineWidth = 1.4 * LWK; c.stroke();
      c.lineCap = 'round'; for (let i = 0; i < 18; i++) { const xx = -L2 + 4 + rnd() * (L2 * 2 - 16), yy = -r + 2 + rnd() * (r * 2 - 4); c.strokeStyle = rnd() < 0.6 ? 'rgba(20,12,6,0.32)' : 'rgba(255,236,200,0.15)'; c.lineWidth = 0.9 * LWK; c.beginPath(); c.moveTo(xx, yy); c.lineTo(xx + 5 + rnd() * 9, yy + (rnd() - 0.5) * 1.6); c.stroke(); } c.lineCap = 'butt';
      lell(-L2 * 0.4, up * r * 0.2, 2.6, 2, '#3a2a1c', 0, 0);
      lell(L2 - 1, 0, r * 0.42, r * 0.9, '#c8a472', 0, '#6a4c2e'); c.strokeStyle = 'rgba(110,76,40,0.7)'; c.lineWidth = 0.7 * LWK; for (const q of [0.34, 0.66]) { c.beginPath(); c.ellipse(L2 - 1, 0, r * 0.42 * q, r * 0.9 * q, 0, 0, TAU); c.stroke(); }
      if (SNOW) { c.globalAlpha = 0.8; ell(-L2 * 0.2, -up * r * 0.1, L2 * 0.5, r * 0.4, '#f4f9fc'); c.globalAlpha = 1; }
    });
  }
  function bedroll(x, y, rot, col) {
    at(x, y, rot, function () {
      const L = sunL(); drop(0, 0, 36, 16, 3, 0.4);
      c.fillStyle = '#b8a888'; rr(-34, -14, 68, 28, 5); c.fill(); c.strokeStyle = ink('#b8a888', 0.7); c.lineWidth = 1.2 * LWK; c.stroke();
      const g = c.createLinearGradient(L[0] * 20, L[1] * 12, -L[0] * 20, -L[1] * 12); g.addColorStop(0, sh(col, 0.12)); g.addColorStop(1, sh(col, -0.2));
      c.fillStyle = g; rr(-14, -12, 46, 24, 4); c.fill(); c.strokeStyle = ink(col); c.lineWidth = 1.2 * LWK; c.stroke();
      c.strokeStyle = 'rgba(12,8,20,0.24)'; c.lineWidth = 1.2 * LWK; c.beginPath(); c.moveTo(-2, -10); c.quadraticCurveTo(4, 0, -1, 10); c.moveTo(14, -10); c.quadraticCurveTo(18, -2, 13, 10); c.stroke();
      c.fillStyle = sh(col, 0.24); c.fillRect(-14, -11, 5, 22); c.fillStyle = 'rgba(255,240,205,0.26)'; c.fillRect(22, -11, 3, 22);
      lell(-24, 0, 7, 10, '#e8e0cc', 0);
    });
  }
  function tripod(x, y, col) {
    const L = sunL(), F = [0, 1, 2].map(function (i) { const a = i * TAU / 3 + 0.5; return [x + Math.cos(a) * 27, y + Math.sin(a) * 27]; });
    for (const f of F) line([[x - L[0] * 7, y - L[1] * 7], [f[0], f[1]]], 'rgba(12,8,22,0.2)', 3.6);
    cauldron(x, y, 11.5, col || '#9a6a3a');
    for (const f of F) { line([[x, y], [f[0], f[1]]], '#2e2016', 4); line([[x + L[0] * 0.9, y + L[1] * 0.9], [f[0] + L[0] * 0.9, f[1] + L[1] * 0.9]], '#7a5c3c', 1.6); disc(f[0], f[1], 2.6, '#4a3826'); }
    disc(x, y, 3, '#3a2a1c');
  }
  function stakes(x0, x1, y, n) {
    for (let i = 0; i < n; i++) {
      const x = x0 + (x1 - x0) * i / Math.max(1, n - 1);
      for (const a of [0.62, -0.62]) at(x, y, a, function () {
        const L = sunL(); line([[-20 - L[0] * 3, -L[1] * 3], [20 - L[0] * 3, -L[1] * 3]], 'rgba(12,8,22,0.24)', 5.6); line([[-20, 0], [18, 0]], '#3a2a1c', 6.4); line([[-20, L[1] < 0 ? -1.2 : 1.2], [18, L[1] < 0 ? -1.2 : 1.2]], '#7a5e40', 2.2);
        poly([[17, -3.2], [28, 0], [17, 3.2]], '#d8c8a0');
      });
    }
  }
  const BIGB = {
    // the Campsite: a great fire with logs to sit on, a few tents, bedrolls, the cart and its horse, stakes across the way in
    camp: function (Y) {
      court(sh(Y, -0.1));
      for (let i = 0; i < 2; i++) sblob((rnd() - 0.5) * 300, -200 + rnd() * 160, 22 + rnd() * 12, 16 + rnd() * 8, '#1a1410', 0.16, rnd() * 3);
      yards(Y);
      stakes(-250, -150, -246, 3); stakes(150, 250, -246, 3);
      // the right: rock at its back, two tents, the fire below them
      for (const q of [[462, -268, 44], [446, -168, 30], [466, -70, 42], [452, 24, 28], [468, 96, 36]]) stone(q[0], q[1], q[2], B.rock);
      bigTent(350, -196, 146, 90, Math.PI - 0.1, '#b8a888'); bigTent(352, -76, 138, 86, Math.PI + 0.12, '#a89878');
      big(292, -136, 2.3, function () { barrel(0, 0, 6); }); big(418, -136, 2.2, function () { crate(0, 0, 11, 0.3); });
      bigFire(350, 204, 30);
      bigLog(346, 136, 0.05, 40, 9); bigLog(286, 216, 1.5, 34, 9); bigLog(416, 222, 1.72, 32, 9);
      tripod(410, 152);
      folk(300, 160, 0.9, { cloth: '#6a4a3a', trim: '#c8a878', armor: 'leather', head: 'hood', weapon: 'fist' }, 22, 12);
      folk(372, 268, -1.75, { cloth: '#4a5a6a', trim: '#b8c0c8', armor: 'tunic', head: 'bald', weapon: 'fist' }, 22, 7);
      // the left: the cart and its horse, a tent, where the rest sleep
      big(-356, -200, 2.25, function () { wagon(0, 0, -0.1, '#7a5230', '#d8c8a0', 1); });
      big(-300, -124, 2.2, function () { barrel(0, 0, 6); }); big(-330, -110, 2.2, function () { barrel(0, 0, 6, '#5a8ac8'); }); big(-420, -120, 2.3, function () { crate(0, 0, 11, 0.2); crate(12, 4, 9, 0.9); }); big(-396, -96, 2.4, function () { sack(0, 0); sack(-7, 5, '#c8b88a'); });
      big(-330, -28, 2.1, function () { horse(0, 0, 1.25, '#6a4a30'); });
      bigTent(-352, 88, 142, 90, 0.08, '#b8a888');
      bedroll(-392, 196, 0.1, '#7a4a3a'); bedroll(-318, 222, -0.28, '#4a5a7a'); bedroll(-396, 258, 0.22, '#5a6a4a');
      folk(-286, -246, -0.5, { cloth: '#5a6a7a', trim: '#c8ccd0', armor: 'mail', head: 'kettle', weapon: 'spear' }, 23, 4);
      big(-282, 150, 2.2, function () { lamp(0, 0, '#ffc860'); });
    },
  };

  // ---------------- the other stops, composed the same way: few things, at the soldiers' own scale ----------------
  const FOLK = {
    guard: { cloth: '#3a3a4a', trim: '#b8bec6', armor: 'mail', head: 'kettle', weapon: 'spear' },
    trader: { cloth: '#6a2e7a', trim: '#e8c060', armor: 'robe', head: 'hat', weapon: 'fist' },
    hand: { cloth: '#8a6a2e', trim: '#d8c8a0', armor: 'tunic', head: 'bald', weapon: 'fist' },
    buyer: { cloth: '#2e6a5a', trim: '#c8d8c0', armor: 'leather', head: 'coif', weapon: 'fist' },
    sister: { cloth: '#f0ece0', trim: '#e8b838', armor: 'robe', head: 'hood', weapon: 'fist' },
    priest: { cloth: '#8a2a24', trim: '#c8a040', armor: 'robe', head: 'hood', weapon: 'fist' },
    cultist: { cloth: '#3a1a2a', trim: '#8a1e2a', armor: 'robe', head: 'hood', weapon: 'fist' },
    lender: { cloth: '#2e2a3a', trim: '#e8b838', armor: 'robe', head: 'bald', weapon: 'fist' },
    debtor: { cloth: '#6a5a3a', trim: '#a89878', armor: 'tunic', head: 'bald', weapon: 'fist' },
    monk: { cloth: '#f4eede', trim: '#c8a040', armor: 'robe', head: 'tonsure', weapon: 'fist' },
  };
  // a market stall: a striped awning on four poles, its front edge scalloped, the board of wares showing under it
  function bigStall(x, y, w, h, rot, col, col2, goods) {
    at(x, y, rot || 0, function () {
      const L = sunL(), n = Math.max(4, Math.round(w / 22)), sw = w / n, up = L[1] < 0;
      cast(7, 0.4, function () { c.rect(-w / 2 + 6, h / 2 - 6, w - 12, 30); }, 2);
      box(-w / 2 + 6, h / 2 - 6, w - 12, 30, '#8a6a42');
      c.fillStyle = 'rgba(30,18,8,0.26)'; for (let xx = -w / 2 + 14; xx < w / 2 - 8; xx += 9) c.fillRect(xx, h / 2, 0.9, 23);
      if (goods) for (let i = 0; i < (w - 24) / 13; i++) { const gx = -w / 2 + 16 + i * 13 + rnd() * 3, gy = h / 2 + 9 + rnd() * 9, r = 3.4 + rnd() * 2.2; c.fillStyle = 'rgba(12,8,20,0.3)'; c.beginPath(); c.arc(gx + 1.4, gy + 1.8, r, 0, TAU); c.fill(); disc(gx, gy, r, goods[(rnd() * goods.length) | 0]); }
      cast(26, 0.44, function () { c.rect(-w / 2, -h / 2, w, h); }, 3.4);
      for (let i = 0; i < n; i++) {
        const cc = i % 2 ? col2 : col, g = c.createLinearGradient(0, -h / 2, 0, h / 2);
        g.addColorStop(0, sh(cc, up ? 0.1 : -0.22)); g.addColorStop(1, sh(cc, up ? -0.22 : 0.1));
        c.fillStyle = g; c.fillRect(-w / 2 + i * sw, -h / 2, sw + 0.4, h);
        c.beginPath(); c.arc(-w / 2 + (i + 0.5) * sw, h / 2 - 0.5, sw / 2, 0, Math.PI); c.fill();                     // the scalloped edge
      }
      c.fillStyle = 'rgba(20,12,6,0.16)'; for (let i = 1; i < n; i++) c.fillRect(-w / 2 + i * sw - 0.6, -h / 2, 1.2, h);
      c.lineCap = 'round'; for (let i = 0; i < n; i++) { const xx = -w / 2 + (i + 0.3 + rnd() * 0.4) * sw; c.strokeStyle = 'rgba(20,12,6,0.1)'; c.lineWidth = 2 * LWK; c.beginPath(); c.moveTo(xx, -h / 2 + 4); c.quadraticCurveTo(xx + (rnd() - 0.5) * 8, 0, xx + (rnd() - 0.5) * 5, h / 2 - 3); c.stroke(); } c.lineCap = 'butt';
      c.fillStyle = 'rgba(255,248,226,0.2)'; c.fillRect(-w / 2, up ? -h / 2 : h / 2 - 3, w, 3); c.fillStyle = 'rgba(12,8,20,0.22)'; c.fillRect(-w / 2, up ? h / 2 - 4 : -h / 2, w, 4);
      c.strokeStyle = ink(col); c.lineWidth = 1.5 * LWK; c.strokeRect(-w / 2, -h / 2, w, h);
      for (const sx of [-1, 1]) for (const sy of [-1, 1]) disc(sx * (w / 2 - 4), sy * (h / 2 - 4), 3.6, '#6a4c2e');
      snowOn(0, 0, w * 0.9, h * 0.9);
    });
  }
  // the Holy Shrine: a round house of pale stone under a dome, its door to the road, a gold cross on the crown
  function bigDome(x, y, r, col, gold, side) {
    const L = sunL(), s = side || -1;
    box(s < 0 ? x - r - 30 : x + r - 6, y - 24, 36, 48, sh(col, -0.2)); box(s < 0 ? x - r - 20 : x + r - 4, y - 17, 24, 34, sh(col, -0.1));       // the steps to its door
    cast(r * 0.5, 0.46, function () { c.moveTo(x + r, y); c.arc(x, y, r, 0, TAU); }, 4);
    disc(x, y, r, sh(col, -0.2));
    for (let i = 0; i < 18; i++) { const a = i * TAU / 18; disc(x + Math.cos(a) * (r - 5.5), y + Math.sin(a) * (r - 5.5), 3, sh(col, -0.34), 0); }   // the wall's coping stones
    cone(x, y, r * 0.86, 16, function (i) { return i % 2 ? col : sh(col, -0.06); }, L);
    c.strokeStyle = ink(col); c.lineWidth = 1.4 * LWK; c.beginPath(); c.arc(x, y, r * 0.86, 0, TAU); c.stroke();
    sblob(x + L[0] * r * 0.3, y + L[1] * r * 0.3, r * 0.46, r * 0.4, '#fffbe8', 0.55);
    box(s < 0 ? x - r - 5 : x + r - 5, y - 10, 10, 20, '#3a2a1c');
    disc(x, y, r * 0.24, gold);
    c.fillStyle = 'rgba(12,8,20,0.3)'; c.fillRect(x - r * 0.05 + 2, y - r * 0.32 + 3, r * 0.1, r * 0.6); c.fillRect(x - r * 0.2 + 2, y - r * 0.16 + 3, r * 0.4, r * 0.1);
    box(x - r * 0.05, y - r * 0.32, r * 0.1, r * 0.6, '#fff4c0'); box(x - r * 0.2, y - r * 0.16, r * 0.4, r * 0.1, '#fff4c0');
    snowOn(x, y - r * 0.2, r * 1.3, r * 1.1);
  }
  // a sword driven into the ground, seen from above
  function bigSword(x, y, rot) {
    at(x, y, rot, function () {
      const L = sunL(); line([[-22 - L[0] * 4, -L[1] * 4], [24 - L[0] * 4, -L[1] * 4]], 'rgba(12,8,22,0.26)', 5);
      box(-22, -2.8, 31, 5.6, '#c8ced6'); c.fillStyle = 'rgba(255,255,255,0.5)'; c.fillRect(-21, L[1] < 0 ? -2.2 : 1, 29, 1.2);
      box(8, -9.5, 4.6, 19, '#c8a040'); box(12.6, -2.3, 12, 4.6, '#5a3a22'); disc(27, 0, 3.4, '#c8a040');
    });
  }
  // a jagged standing stone of the pact-makers, a red rune cut in it
  function obelisk(x, y, r, a) {
    at(x, y, a, function () {
      cast(r * 0.9, 0.44, function () { c.moveTo(-r, 0); c.lineTo(-r * 0.4, -r * 0.8); c.lineTo(r * 0.6, -r * 0.5); c.lineTo(r, r * 0.3); c.lineTo(0, r * 0.9); c.closePath(); }, 3);
      poly([[-r, 0], [-r * 0.4, -r * 0.8], [r * 0.6, -r * 0.5], [r, r * 0.3], [0, r * 0.9]], '#241e2a');
      poly([[-r * 0.6, -r * 0.1], [-r * 0.2, -r * 0.6], [r * 0.4, -r * 0.3], [0, r * 0.4]], '#42364a', 0);
      line([[-r * 0.3, -r * 0.2], [r * 0.2, 0], [-r * 0.1, r * 0.4]], '#c02a40', Math.max(1.2, r * 0.06));
    });
  }
  function folkAt(x, y, ang, who, r, id) { folk(x, y, ang, typeof who === 'string' ? FOLK[who] : who, r || 21, id); }
  Object.assign(BIGB, {
    // the Trading Post: a striped stall of wares, a carpet of goods, the trader's wagon; across the road a pavilion and a second stall
    merchant: function (Y) {
      court('#8e8576', 'pave');
      disc(0, 0, 96, '#7a7266', 'rgba(0,0,0,0.3)'); for (let i = 0; i < 16; i++) { c.fillStyle = i % 2 ? '#a89c84' : '#8a5a46'; c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, 88, i * TAU / 16, (i + 1) * TAU / 16); c.closePath(); c.fill(); }
      disc(0, 0, 44, '#a89c84', 'rgba(0,0,0,0.3)'); for (let i = 0; i < 4; i++) at(0, 0, i * TAU / 4, function () { poly([[0, -9], [40, 0], [0, 9]], i % 2 ? '#c8402e' : '#e8c060', 'rgba(0,0,0,0.3)'); }); disc(0, 0, 8, '#e8c060');
      yards(Y);
      A.push({ k: 'pennants', x1: -286, y1: 238, x2: 286, y2: 238, o: 1 }); A.push({ k: 'pennants', x1: -286, y1: -238, x2: 286, y2: -238, o: 1 });
      // the right: the stall, a carpet of goods, the wagon
      bigStall(366, -196, 168, 80, 0, '#c8402e', '#f0e4c4', ['#e8b838', '#5aa0d8', '#c84a8a', '#6ac86a', '#d8d8e0']);
      folkAt(414, -96, 2.7, 'trader', 22, 9); folkAt(316, -92, -1.2, 'buyer', 21, 4);
      big(350, -8, 2.1, function () { rug(0, 0, 62, 40, 0.08, '#8a2e3a', '#e8c060'); });
      for (let i = 0; i < 6; i++) { const gx = 306 + rnd() * 86, gy = -34 + rnd() * 50, r = 4.6 + rnd() * 3; c.fillStyle = 'rgba(12,8,20,0.3)'; c.beginPath(); c.arc(gx + 1.6, gy + 2, r, 0, TAU); c.fill(); disc(gx, gy, r, ['#e8b838', '#c8ccd0', '#5aa0d8', '#c84a8a'][(rnd() * 4) | 0]); }
      big(422, 2, 2.5, function () { chest(0, 0, 0.2, 1); });
      big(368, 124, 2.1, function () { wagon(0, 0, Math.PI + 0.06, '#7a5230', '#e8dcc0', 1); });
      big(322, 216, 2.0, function () { horse(0, 0, 0.35, '#6a4a30'); });
      big(410, 208, 2.3, function () { hay(0, 0, 0.4); }); big(436, 244, 2.2, function () { barrel(0, 0, 6); });
      big(284, -116, 2.2, function () { lamp(0, 0); }); big(284, 56, 2.2, function () { lamp(0, 0); });
      // the left: a pavilion, a second stall, the stores
      big(-350, -152, 1.42, function () { tent(0, 0, 62, '#3a6a9a', '#f0e4c4', 12); }); flag(-350, -152, '#f0c040', 30);
      bigStall(-368, 6, 150, 66, 0, '#3a8a5a', '#f0e4c4', ['#e8b838', '#c84a8a', '#5aa0d8', '#e8e0d0']);
      folkAt(-292, 84, -2.7, 'hand', 21, 6);
      big(-424, 138, 2.3, function () { barrel(0, 0, 5.4, '#c8402e'); barrel(11, 6, 5.4, '#e8b838'); barrel(2, 14, 5.4, '#6ac86a'); });
      big(-338, 196, 2.4, function () { crate(0, 0, 13); crate(-13, 9, 11, 0.3); crate(-2, 18, 10, 0.8); });
      big(-420, 232, 2.4, function () { sack(0, 0); sack(-9, -5); sack(6, -8, '#c8b88a'); });
      big(-292, 246, 2.4, function () { chest(0, 0, 0.4, 1); });
      big(-284, -40, 2.2, function () { lamp(0, 0); }); big(-284, 150, 2.2, function () { lamp(0, 0); });
    },
    // the Holy Shrine, kept by the Sisters of the Lamp: the domed shrine, cots under the sky, a well; across the road the herb beds and the sick tent
    healer: function (Y) {
      court('#c4bca8', 'pave');
      disc(0, 0, 84, '#d8d0bc', 'rgba(0,0,0,0.25)'); ring(0, 0, 70, '#c8a040', 3); disc(0, 0, 30, '#e8b838', 'rgba(0,0,0,0.3)'); poly([[0, -22], [12, 4], [0, 16], [-12, 4]], '#fff4c0', 0);
      for (let i = 0; i < 12; i++) { const a = i * TAU / 12; line([[Math.cos(a) * 38, Math.sin(a) * 38], [Math.cos(a) * 62, Math.sin(a) * 62]], '#c8a040', 2.4); }
      A.push({ k: 'glow', x: 0, y: 0, r: 80, col: '#ffe08a', a: 0.1, rate: 0.8 });
      yards(Y);
      bigDome(352, -148, 82, '#ece6d6', '#e8b838');
      A.push({ k: 'glow', x: 372, y: -148, r: 70, col: '#ffe08a', a: 0.2, rate: 1.2 });
      flag(284, -240, '#f4f0e4', 32, 1);
      for (let i = 0; i < 3; i++) big(316, -28 + i * 36, 2.5, function () { bed(0, 0, 0, ['#7a9ac8', '#8ab890', '#c89a8a'][i], i !== 1); });
      for (let i = 0; i < 2; i++) big(408, -28 + i * 36, 2.5, function () { bed(0, 0, 0, ['#8ab890', '#7a9ac8'][i], i === 0); });
      folkAt(366, 78, -1.4, 'sister', 21, 3);
      big(322, 172, 2.0, function () { well(0, 0, 15); });
      big(410, 164, 2.3, function () { firepit(0, 0, 0.7); cauldron(0, 0, 8, '#8ac8a0'); });
      big(424, 232, 2.2, function () { barrel(0, 0, 6, '#5a8ac8'); barrel(-13, 6, 6, '#5a8ac8'); });
      big(284, -40, 2.2, function () { lamp(0, 0, '#ffe08a'); }); big(284, 110, 2.2, function () { lamp(0, 0, '#ffe08a'); });
      // the left
      big(-448, -238, 1.42, function () { garden(0, 0, 62, 80, ['#5a9a4a', '#7ab85a', '#c8a0d8']); garden(68, 0, 62, 80, ['#5a9a4a', '#d8c85a', '#e88a8a']); });
      folkAt(-322, -96, -2.4, 'sister', 21, 8);
      bigTent(-360, 6, 150, 92, 0.06, '#ece6d6');
      for (let i = 0; i < 2; i++) big(-404, 112 + i * 36, 2.5, function () { bed(0, 0, Math.PI, '#8ab890', i === 0); });
      big(-314, 130, 2.5, function () { bed(0, 0, Math.PI, '#7a9ac8', true); });
      big(-412, 222, 2.2, function () { rack(0, 0, 0, 5); }); big(-316, 232, 2.3, function () { barrel(0, 0, 6); sack(-12, 6, '#e8e0c8'); });
      folkAt(-300, 196, 1.9, 'sister', 21, 5);
      big(-284, -150, 2.2, function () { lamp(0, 0, '#ffe08a'); }); big(-284, 70, 2.2, function () { lamp(0, 0, '#ffe08a'); });
    },
    // the War Shrine: a ring of swords round a war-fire, the armoury; across the road the drill square and a cairn of skulls
    shrine: function (Y) {
      court('#7a726a', 'pave');
      disc(0, 0, 104, '#5e5650', 'rgba(0,0,0,0.3)'); for (let i = 0; i < 12; i++) at(0, 0, i * TAU / 12, function () { poly([[30, -7], [96, 0], [30, 7]], i % 2 ? '#a8261e' : '#48403c', 'rgba(0,0,0,0.25)'); }); disc(0, 0, 30, '#3a3432', 'rgba(0,0,0,0.4)'); disc(0, 0, 17, '#8a1e1a', 0); ring(0, 0, 23, '#c8a040', 2);
      yards(sh(B.ground, -0.08));
      c.fillStyle = '#4e4844'; c.beginPath(); c.arc(348, -138, 98, 0, TAU); c.fill(); c.fillStyle = '#5c5650'; c.beginPath(); c.arc(348, -138, 82, 0, TAU); c.fill(); ring(348, -138, 90, '#a8261e', 3);
      speck(276, -230, 180, 184, 90);
      for (let i = 0; i < 8; i++) { const a = i * TAU / 8 + 0.39; bigSword(348 + Math.cos(a) * 66, -138 + Math.sin(a) * 66, a); }
      bigFire(348, -138, 25); A.push({ k: 'glow', x: 366, y: -138, r: 100, col: '#ff5a20', a: 0.2, rate: 3 }); A.push({ k: 'smoke', x: 366, y: -138, o: 1, dark: 1 });
      big(360, 112, 1.22, function () { house(0, 0, 110, 70, Math.PI / 2, '#6a2a24', { wall: '#8a8078' }); });
      big(302, 44, 2.3, function () { rack(0, 0, Math.PI / 2, 4); });
      big(310, 226, 2.3, function () { crate(0, 0, 12, 0.2); crate(13, 8, 10, 1); }); big(440, 232, 2.2, function () { barrel(0, 0, 7); });
      folkAt(300, 132, Math.PI, 'priest', 22, 7); folkAt(296, -28, -1.0, 'guard', 23, 4);
      flag(284, 196, '#a8261e', 34); flag(284, -240, '#a8261e', 34);
      // the left
      pave(-448, -240, 182, 150, '#6e665e', 24);
      big(-412, -194, 2.4, function () { dummy(0, 0); }); big(-330, -194, 2.4, function () { dummy(0, 0); }); big(-372, -124, 2.5, function () { target(0, 0); });
      at(-370, 34, 0, function () { drop(0, 0, 70, 56, 9, 0.44); for (let i = 0; i < 8; i++) { const a = i * TAU / 8; stone(Math.cos(a) * 44, Math.sin(a) * 36, 20, '#5a544e'); } stone(0, 0, 34, '#6a645c'); });
      for (let i = 0; i < 4; i++) { const sx = -370 + (rnd() - 0.5) * 80, sy = 34 + (rnd() - 0.5) * 60; big(sx, sy, 2.3, function () { skull(0, 0, 1.1); }); } big(-370, 26, 2.6, function () { skull(0, 0, 1.3); });
      big(-436, 128, 2.2, function () { brazier(0, 0); }); big(-300, 128, 2.2, function () { brazier(0, 0); });
      big(-372, 214, 2.3, function () { rack(0, 0, 0, 5); });
      folkAt(-296, -62, 2.6, 'guard', 23, 5); folkAt(-300, 224, 1.2, 'priest', 22, 11);
      flag(-284, -240, '#a8261e', 34); flag(-284, 180, '#a8261e', 34);
    },
    // the Altar of Pacts: a black slab on a rune circle among cold fires and standing stones; across the road the pit
    altar: function (Y) {
      court('#2a2228');
      ring(0, 0, 170, '#8a1e2a', 4); ring(0, 0, 150, '#8a1e2a', 1.6); c.beginPath(); for (let i = 0; i <= 7; i++) { const a = (i * 3 % 7) * TAU / 7 - 1.57, x = Math.cos(a) * 150, y = Math.sin(a) * 150; if (i) c.lineTo(x, y); else c.moveTo(x, y); } c.stroke();
      for (let i = 0; i < 7; i++) { const a = i * TAU / 7 - 1.57; at(Math.cos(a) * 160, Math.sin(a) * 160, a, function () { line([[-6, -6], [6, 0], [-6, 6]], '#c02a40', 2); }); }
      for (let i = 0; i < 10; i++) { let x = (rnd() - 0.5) * 460, y = (rnd() - 0.5) * 420; const pts = [[x, y]]; for (let j = 0; j < 4; j++) { x += (rnd() - 0.5) * 40; y += (rnd() - 0.5) * 40; pts.push([x, y]); } line(pts, '#0e0a0e', 4); line(pts, '#b02a30', 1.4); }
      A.push({ k: 'rune', x: 0, y: 0, r: 170, col: '220,40,60' }); A.push({ k: 'glow', x: 0, y: 0, r: 160, col: '#e02a40', a: 0.07, rate: 1 });
      yards('#2a2228');
      c.fillStyle = '#1c161c'; c.beginPath(); c.arc(346, -96, 98, 0, TAU); c.fill(); c.strokeStyle = '#8a1e2a'; c.lineWidth = 3 * LWK; c.beginPath(); c.arc(346, -96, 84, 0, TAU); c.stroke(); c.lineWidth = 1.4 * LWK; c.beginPath(); c.arc(346, -96, 74, 0, TAU); c.stroke();
      c.beginPath(); for (let i = 0; i <= 7; i++) { const a = (i * 3 % 7) * TAU / 7 - 1.57, x = 346 + Math.cos(a) * 74, y = -96 + Math.sin(a) * 74; if (i) c.lineTo(x, y); else c.moveTo(x, y); } c.stroke();
      A.push({ k: 'rune', x: 346, y: -96, r: 84, col: '220,40,60' });
      for (let i = 0; i < 5; i++) { const a = i * TAU / 5 - 1.57; big(346 + Math.cos(a) * 92, -96 + Math.sin(a) * 92, 2.1, function () { brazier(0, 0, i % 2 ? '#a050f0' : '#50e090'); }); }
      big(346, -96, 1.9, function () { at(0, 0, 0.2, function () { cast(7, 0.5, function () { c.rect(-36, -22, 72, 44); }, 2); box(-36, -22, 72, 44, '#16121a'); box(-30, -16, 60, 32, '#2a2230', 'rgba(140,40,60,0.8)'); ell(4, 0, 12, 7, '#7a1420'); ell(16, 6, 4, 2.4, '#7a1420'); line([[-22, -8], [-10, -8]], '#c8ccd0', 1.8); skull(-18, 6, 0.9); }); });
      A.push({ k: 'glow', x: 346, y: -96, r: 70, col: '#e02a40', a: 0.2, rate: 1.4 });
      folkAt(304, 26, -0.9, 'cultist', 21, 3); folkAt(420, 34, -2.0, 'cultist', 21, 8);
      obelisk(310, 124, 30, 0.3); obelisk(418, 150, 38, 1.2); obelisk(336, 222, 28, 2);
      for (let i = 0; i < 2; i++) big(404 + i * 34, 240 - i * 10, 2.2, function () { line([[0, -4], [0, 6]], '#3a2a1c', 2.4); skull(0, -6, 1); });
      for (let i = 0; i < 4; i++) big(300 + rnd() * 130, 60 + rnd() * 30, 2.2, function () { bone(0, 0); });
      // the pit
      ell(-348, -116, 88, 74, '#141014'); ell(-348, -116, 70, 57, '#3a0e14'); ell(-348, -116, 50, 40, '#8a1820'); ell(-352, -120, 27, 21, '#e0402a');
      A.push({ k: 'glow', x: -348, y: -116, r: 104, col: '#e02a20', a: 0.22, rate: 0.9 }); A.push({ k: 'smoke', x: -348, y: -116, o: 1, dark: 1 }); A.push({ k: 'smoke', x: -326, y: -100, o: 1, dark: 1 });
      for (let i = 0; i < 9; i++) { const a = i * TAU / 9; stone(-348 + Math.cos(a) * 88, -116 + Math.sin(a) * 74, 14 + rnd() * 7, '#3a3040'); }
      obelisk(-420, 40, 36, 0.4); obelisk(-318, 66, 28, 1.8); obelisk(-384, 150, 42, 1.1); obelisk(-300, 216, 28, 0.1);
      line([[-384, 150], [-318, 66]], '#2a2a30', 4); line([[-384, 150], [-318, 66]], '#6a6a74', 1.6); line([[-384, 150], [-300, 216]], '#2a2a30', 4); line([[-384, 150], [-300, 216]], '#6a6a74', 1.6);
      for (let i = 0; i < 3; i++) big(-432 + i * 26, 236 - (i % 2) * 12, 2.3, function () { skull(0, 0, 1.1); });
      big(-284, -10, 2.1, function () { brazier(0, 0, '#a050f0'); }); big(-284, 130, 2.1, function () { brazier(0, 0, '#50e090'); }); big(284, -232, 2.1, function () { brazier(0, 0, '#a050f0'); });
    },
    // the Moneylender: a stone counting house, the scales under an awning, chests, a strongbox wagon and its guards; across the road the strongroom and the debtors
    moneylender: function (Y) {
      court('#807a70', 'pave');
      disc(0, 0, 90, '#6e685e', 'rgba(0,0,0,0.3)'); disc(0, 0, 78, '#c8a040', 'rgba(0,0,0,0.3)'); disc(0, 0, 64, '#e8c05a', 0); ring(0, 0, 52, '#b08a30', 3);
      box(-9, -34, 18, 68, '#b08a30', 0); box(-26, -26, 52, 12, '#b08a30', 0); box(-26, 14, 52, 12, '#b08a30', 0);
      for (let i = 0; i < 24; i++) { const a = i * TAU / 24; disc(Math.cos(a) * 71, Math.sin(a) * 71, 2.4, '#b08a30', 0); }
      yards(Y);
      big(372, -156, 1.28, function () { house(0, 0, 120, 96, Math.PI / 2, '#4a5260', { wall: '#a8a294', chim: 1 }); });
      at(298, -156, 0, function () { box(-5, -20, 12, 40, '#3a2a1c'); c.fillStyle = '#c8a040'; c.fillRect(-5, -14, 12, 3); c.fillRect(-5, 11, 12, 3); drop(-16, 0, 15, 15, 4, 0.44); disc(-16, 0, 14, '#e8b838', 'rgba(0,0,0,0.5)'); disc(-16, 0, 9, '#f8dc70', 0); });
      folkAt(292, -216, Math.PI, 'guard', 23, 4); folkAt(292, -96, Math.PI, 'guard', 23, 9);
      flag(284, -244, '#e8b838', 32, 1);
      bigStall(358, -10, 150, 62, 0, '#2e4a6a', '#e8dcc0', ['#e8b838', '#f8dc70', '#e8b838']);
      folkAt(300, 66, -0.5, 'lender', 21, 6);
      big(336, 104, 2.6, function () { chest(0, 0, 0.1, 1); }); big(388, 110, 2.6, function () { chest(0, 0, -0.15, 1); }); big(422, 100, 2.6, function () { chest(0, 0, 0.3); });
      big(362, 196, 2.0, function () { wagon(0, 0, Math.PI, '#3a3a40', '#5a5a62', 1); c.strokeStyle = '#c8a040'; c.lineWidth = 2 * LWK; c.strokeRect(-24, -14, 46, 28); disc(-1, 0, 4.6, '#c8a040', 'rgba(0,0,0,0.5)'); });
      folkAt(296, 250, -0.2, 'guard', 23, 2);
      big(284, 150, 2.2, function () { lamp(0, 0, '#ffd070'); });
      // the left
      big(-352, -156, 1.36, function () { tent(0, 0, 62, '#2e4a6a', '#e8dcc0', 10); }); flag(-352, -156, '#e8b838', 30);
      big(-366, 20, 1.5, function () { cast(12, 0.44, function () { c.rect(-44, -30, 88, 60); }, 2.4); box(-44, -30, 88, 60, '#8a8478'); box(-38, -24, 76, 48, '#5a5a62'); for (let i = 0; i < 6; i++) line([[-38 + i * 15, -24], [-38 + i * 15, 24]], '#2a2a2e', 2); disc(0, 0, 9, '#c8a040', 'rgba(0,0,0,0.5)'); });
      folkAt(-292, 20, Math.PI, 'guard', 23, 7);
      big(-404, 132, 2.3, function () { table(0, 0, 16, 44, 0, ['#e8b838', '#f8dc70']); }); folkAt(-432, 132, 0, 'lender', 20, 12);
      for (let i = 0; i < 3; i++) { const d = Object.assign({}, FOLK.debtor, { cloth: ['#6a5a3a', '#5a4a4a', '#4a5a4a'][i] }); folk(-352 + i * 34, 136 + i * 8, Math.PI + (rnd() - 0.5) * 0.3, d, 20, 13 + i * 3); }
      big(-396, 226, 2.0, function () { horse(0, 0, 0.1, '#2e2a26'); }); big(-312, 236, 2.3, function () { hay(0, 0, 0.3); });
      big(-284, -40, 2.2, function () { lamp(0, 0, '#ffd070'); }); big(-284, 196, 2.2, function () { lamp(0, 0, '#ffd070'); });
    },
    // the Sanctuary: a temple under a golden dome, its colonnade; across the road the cloister garden and its fountain
    sanctuary: function (Y) {
      pave(-262, -214, 524, 428, '#d8d2c0', 26);
      c.strokeStyle = 'rgba(200,160,60,0.5)'; c.lineWidth = 3 * LWK; c.beginPath(); c.arc(0, 0, 150, 0, TAU); c.stroke(); c.lineWidth = 1.6 * LWK; c.beginPath(); c.arc(0, 0, 136, 0, TAU); c.stroke();
      c.beginPath(); for (let i = 0; i < 12; i++) { const a = i * TAU / 12; c.moveTo(Math.cos(a) * 60, Math.sin(a) * 60); c.lineTo(Math.cos(a) * 136, Math.sin(a) * 136); } c.arc(0, 0, 60, 0, TAU); c.stroke();
      pave(258, -262, 200, 524, '#e4dece', 22); ground(function () { pave(-458, -262, 200, 524, '#e4dece', 22); });
      // the temple
      at(362, -96, 0, function () { cast(26, 0.42, function () { c.rect(-80, -116, 164, 230); }, 4); box(-80, -116, 164, 230, '#ece6d6'); box(-66, -102, 136, 202, '#dcd6c6', 'rgba(0,0,0,0.3)'); });
      for (let i = 0; i < 5; i++) pillar(286, -204 + i * 54, 11, '#f4eede');
      { const L = sunL(); cast(20, 0.4, function () { c.moveTo(362 + 70, -96); c.arc(362, -96, 70, 0, TAU); }, 4); disc(362, -96, 70, '#c8a040'); cone(362, -96, 64, 16, function (i) { return i % 2 ? '#e8c05a' : '#d8ae48'; }, L); sblob(362 + L[0] * 22, -96 + L[1] * 22, 34, 30, '#fff4be', 0.6); disc(362, -96, 9, '#fff0b0'); snowOn(362, -100, 90, 90); }
      A.push({ k: 'beam', x: 362, y: -96, r: 110, col: '255,236,160', o: 1 });
      big(378, 172, 1.16, function () { house(0, 0, 100, 66, 0, '#b89a5a', { wall: '#ece6d6', door: -1 }); });
      bush(296, 112, 22, '#4a9a5a'); bush(300, 236, 24, '#4a9a5a'); flag(286, -244, '#f8dc70', 32, 1); flag(286, 62, '#f8dc70', 32, 1);
      folkAt(300, -50, Math.PI, 'monk', 21, 5); folkAt(300, -150, Math.PI, 'monk', 21, 9); folkAt(306, 176, 2.6, 'sister', 21, 4);
      // the cloister garden and its fountain
      wall([[-286, -232], [-452, -232]], '#ece6d6', 12); wall([[-286, 232], [-452, 232]], '#ece6d6', 12);
      for (let i = 0; i < 5; i++) pillar(-284, -200 + i * 100, 11, '#f4eede');
      c.fillStyle = '#5a9a52'; c.fillRect(-446, -206, 142, 412); for (let i = 0; i < 30; i++) sblob(-440 + rnd() * 130, -200 + rnd() * 400, 12 + rnd() * 20, 8 + rnd() * 12, i % 2 ? '#68aa5c' : '#4f8c48', 0.7, rnd() * 3);
      pave(-390, -206, 30, 412, '#e4dece', 15); pave(-446, -15, 142, 30, '#e4dece', 15);
      big(-375, 0, 1.4, function () { cast(6, 0.4, function () { c.moveTo(46, 0); c.arc(0, 0, 46, 0, TAU); }, 2.4); disc(0, 0, 46, '#e4dece'); disc(0, 0, 38, '#5aa0d0', 'rgba(0,0,0,0.3)'); c.fillStyle = '#7ab8e0'; c.beginPath(); c.arc(-4, -4, 24, 0, TAU); c.fill(); disc(0, 0, 9, '#f4eede'); disc(0, 0, 4, '#c8a040'); A.push({ k: 'ripple', x: 0, y: 0, r: 34 }); A.push({ k: 'fount', x: 0, y: 0 }); });
      for (const p of [[-424, -150], [-330, -150], [-424, 150], [-330, 150]]) bush(p[0], p[1], 24, '#3f8a4a');
      for (let i = 0; i < 26; i++) { const fx = -440 + rnd() * 130, fy = -200 + rnd() * 400; c.fillStyle = 'rgba(10,14,8,0.25)'; c.beginPath(); c.arc(fx + 1, fy + 1.3, 3, 0, TAU); c.fill(); disc(fx, fy, 2.8, ['#f4f0d8', '#f0d060', '#f0a0c0', '#b8a0f0'][(rnd() * 4) | 0], 0); }
      for (const p of [[-424, -76], [-328, 84]]) big(p[0], p[1], 2.2, function () { drop(0, 0, 15, 6, 3, 0.4); box(-14, -5, 28, 10, '#ece6d6'); });
      folkAt(-330, -70, 2.0, 'monk', 21, 6); folkAt(-424, 80, 0.3, 'sister', 21, 10);
      for (const yy of [-214, 214]) { tower(-262, yy, 14, '#ece6d6', '#c8a040'); tower(262, yy, 14, '#ece6d6', '#c8a040'); }
      A.push({ k: 'glow', x: 0, y: 0, r: 150, col: '#fff0b0', a: 0.1, rate: 0.7 });
      lamp(-262, -100, '#fff0b0'); lamp(262, -100, '#fff0b0'); lamp(-262, 100, '#fff0b0'); lamp(262, 100, '#fff0b0');
    },
  });

  // ---------------- the sites laid out the old way, small (those not composed above) ----------------
  const BUILD = {
    // a palisaded muster fort facing a training yard and a row of tents
    recruit: function (Y) {
      court(sh(Y, -0.08));
      c.strokeStyle = 'rgba(240,236,220,0.4)'; c.lineWidth = 2.4; c.strokeRect(-190, -150, 380, 300); c.beginPath(); c.moveTo(-190, 0); c.lineTo(190, 0); c.stroke();
      for (let r = 0; r < 4; r++) for (let i = 0; i < 9; i++) { c.fillStyle = 'rgba(240,236,220,0.34)'; c.fillRect(-164 + i * 40, -120 + r * 34, 8, 3); }
      ring(0, 76, 52, 'rgba(240,236,220,0.4)', 2.4); ring(0, 76, 6, 'rgba(240,236,220,0.4)', 2.4);
      yards(Y);
      // (no beam hung over the road: it was drawn across the lord. User, 2026-12-18)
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
    // an open forge under a timber roof, a glowing hearth, anvils, a coal heap, racks of arms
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
  };

  // ---------------- the lords' own stops (user, 2026-12-20): where the column rests after a lord falls, in place of the
  // Sanctuary, each the fallen lord's own ground. A land with none here still has the Sanctuary.
  function hull(x, y, L, W, rot, col, broken) {          // a boat from above: its hull, deck planks, gunwale; a wreck stove in at the stern
    at(x, y, rot, function () {
      const shape = function () { c.beginPath(); c.moveTo(-L / 2, 0); c.quadraticCurveTo(-L / 2 + L * 0.08, -W / 2, -L * 0.22, -W / 2); c.lineTo(L * 0.22, -W / 2); c.quadraticCurveTo(L * 0.47, -W * 0.42, L / 2, 0); c.quadraticCurveTo(L * 0.47, W * 0.42, L * 0.22, W / 2); c.lineTo(-L * 0.22, W / 2); c.quadraticCurveTo(-L / 2 + L * 0.08, W / 2, -L / 2, 0); c.closePath(); };
      cast(broken ? 12 : 8, 0.44, shape, 3);
      shape(); const L2 = sunL(), g = c.createLinearGradient(L2[0] * W, L2[1] * W, -L2[0] * W, -L2[1] * W); g.addColorStop(0, sh(col, 0.14)); g.addColorStop(1, sh(col, -0.26)); c.fillStyle = g; c.fill();
      c.save(); shape(); c.clip();
      c.fillStyle = sh(col, -0.12); c.fillRect(-L / 2, -W / 2 + 5, L, W - 10);
      c.strokeStyle = 'rgba(20,12,6,0.32)'; c.lineWidth = 0.9 * LWK; for (let yy = -W / 2 + 7; yy < W / 2 - 5; yy += 5.5) { c.beginPath(); c.moveTo(-L / 2, yy); c.lineTo(L / 2, yy); c.stroke(); }
      c.fillStyle = 'rgba(255,240,205,0.1)'; for (let yy = -W / 2 + 8; yy < W / 2 - 5; yy += 5.5) c.fillRect(-L / 2, yy, L, 0.8);
      if (broken) {
        c.fillStyle = '#140e0a'; c.beginPath(); c.ellipse(-L * 0.3, W * 0.06, L * 0.14, W * 0.36, 0.25, 0, TAU); c.fill();
        c.strokeStyle = '#5a3e24'; c.lineWidth = 3.4 * LWK; for (let i = 0; i < 5; i++) { const xx = -L * 0.42 + i * L * 0.055; c.beginPath(); c.moveTo(xx, -W * 0.4); c.quadraticCurveTo(xx - 3, 0, xx, W * 0.4); c.stroke(); }
      }
      c.restore();
      shape(); c.strokeStyle = sh(col, -0.42); c.lineWidth = 3.4 * LWK; c.stroke(); c.strokeStyle = ink(col); c.lineWidth = 1.1 * LWK; c.stroke();
      if (broken) { line([[L * 0.06, 2], [L * 0.62, W * 0.95]], 'rgba(12,8,22,0.3)', 6); line([[L * 0.06, 0], [L * 0.6, W * 0.9]], '#5a4028', 5); line([[L * 0.06, -1], [L * 0.6, W * 0.9 - 1]], '#8a6a48', 1.4); }
      disc(L * 0.06, 0, 4.6, '#3e2c1c');
    });
  }
  function net(x, y, rx, ry, rot) {                       // a fishing net spread to dry, its corks along the edge
    at(x, y, rot, function () {
      c.save(); c.beginPath(); c.ellipse(0, 0, rx, ry, 0, 0, TAU); c.clip();
      c.strokeStyle = 'rgba(60,46,30,0.75)'; c.lineWidth = 0.8 * LWK; c.beginPath();
      for (let d = -rx - ry; d < rx + ry; d += 5) { c.moveTo(d, -ry); c.lineTo(d + ry * 2, ry); c.moveTo(d, ry); c.lineTo(d + ry * 2, -ry); }
      c.stroke(); c.restore();
      for (let i = 0; i < 14; i++) { const a = i * TAU / 14; disc(Math.cos(a) * rx, Math.sin(a) * ry, 2, '#c8a060'); }
    });
  }
  function fishRack(x, y, len, rot) {                     // a line between two posts, fish hung along it to dry
    at(x, y, rot, function () {
      const L = sunL(); line([[-len / 2 - L[0] * 4, -L[1] * 4], [len / 2 - L[0] * 4, -L[1] * 4]], 'rgba(12,8,22,0.24)', 3);
      line([[-len / 2, 0], [len / 2, 0]], '#4a3826', 2.2);
      for (let i = 0; i < len / 9; i++) { const fx = -len / 2 + 6 + i * 9; lell(fx, 4.6, 2.2, 5, i % 3 ? '#b8c0c4' : '#c8b48a', 0, 'rgba(40,40,50,0.5)'); }
      disc(-len / 2, 0, 3.4, '#5a4028'); disc(len / 2, 0, 3.4, '#5a4028');
    });
  }
  function cage(x, y, rot, open) {                        // a cage for captives, its door hanging open
    at(x, y, rot, function () {
      cast(10, 0.42, function () { c.rect(-24, -18, 48, 36); }, 2.4);
      c.fillStyle = 'rgba(30,20,12,0.5)'; c.fillRect(-24, -18, 48, 36); c.fillStyle = '#8a7a5a'; for (let i = 0; i < 10; i++) c.fillRect(-20 + rnd() * 36, -14 + rnd() * 26, 4, 2);
      c.strokeStyle = '#3e4248'; c.lineWidth = 1.6 * LWK; c.beginPath(); for (let xx = -18; xx <= 18; xx += 6) { c.moveTo(xx, -18); c.lineTo(xx, 18); } c.stroke();
      c.strokeStyle = '#4a3424'; c.lineWidth = 3.4 * LWK; c.strokeRect(-24, -18, 48, 36);
      if (open) at(24, -18, 0.9, function () { c.strokeStyle = '#3e4248'; c.lineWidth = 1.6 * LWK; c.beginPath(); for (let yy = 4; yy <= 32; yy += 6) { c.moveTo(0, yy); c.lineTo(14, yy); } c.stroke(); c.strokeStyle = '#4a3424'; c.lineWidth = 3 * LWK; c.strokeRect(0, 0, 14, 36); });
    });
  }
  function shield(x, y, r, col, col2) { drop(x, y, r, r, 2.4, 0.4); disc(x, y, r, col, ink(col)); c.save(); c.beginPath(); c.arc(x, y, r - 1, 0, TAU); c.clip(); c.fillStyle = col2; c.fillRect(x - r * 0.25, y - r, r * 0.5, r * 2); c.restore(); disc(x, y, r * 0.32, '#9a9aa0', 'rgba(0,0,0,0.5)'); ring(x, y, r - 1.2, 'rgba(60,50,40,0.8)', 1.4); }
  function dragonHead(x, y, rot) { at(x, y, rot, function () { drop(6, 0, 12, 5, 3, 0.4); poly([[0, -5], [10, -6], [20, -2], [24, 0], [20, 2], [10, 6], [0, 5]], '#3a2a1c'); poly([[4, -3], [14, -3.4], [18, 0], [14, 3.4], [4, 3]], '#5a4028', 0); poly([[8, -6], [4, -11], [12, -6.4]], '#3a2a1c'); poly([[8, 6], [4, 11], [12, 6.4]], '#3a2a1c'); disc(17, -1.6, 1.2, '#c8402e', 0); disc(17, 1.6, 1.2, '#c8402e', 0); }); }
  function runestone(x, y, r) { stone(x, y, r, '#7a7c82'); c.lineCap = 'round'; line([[x - r * 0.3, y - r * 0.4], [x - r * 0.3, y + r * 0.35], [x + r * 0.15, y - r * 0.05], [x - r * 0.3, y - r * 0.05]], '#a8261e', 1.8); line([[x + r * 0.25, y - r * 0.4], [x + r * 0.25, y + r * 0.4]], '#a8261e', 1.8); c.lineCap = 'butt'; }
  function coins(x, y, rx, ry, n) { for (let i = 0; i < n; i++) { const a = rnd() * TAU, d = Math.sqrt(rnd()), cx = x + Math.cos(a) * d * rx, cy = y + Math.sin(a) * d * ry; c.fillStyle = '#7a5a10'; c.beginPath(); c.ellipse(cx + 0.6, cy + 0.8, 3, 2.4, 0, 0, TAU); c.fill(); c.fillStyle = i % 4 ? '#e8c048' : '#fff0a0'; c.beginPath(); c.ellipse(cx, cy, 2.8, 2.2, 0, 0, TAU); c.fill(); } }
  function web(x, y, r, a0) {                             // a spider web, strung flat: spokes and a sagging spiral
    const n = 9, P = []; for (let i = 0; i < n; i++) { const a = (a0 || 0) + i * TAU / n + (rnd() - 0.5) * 0.3, q = r * (0.78 + rnd() * 0.3); P.push([x + Math.cos(a) * q, y + Math.sin(a) * q]); }
    for (const pass of [0, 1]) {
      const ox = pass ? 0 : 5, oy = pass ? 0 : 7; c.strokeStyle = pass ? 'rgba(232,234,240,0.62)' : 'rgba(10,8,16,0.2)'; c.lineWidth = (pass ? 0.9 : 1.4) * LWK; c.beginPath();
      for (const p of P) { c.moveTo(x + ox, y + oy); c.lineTo(p[0] + ox, p[1] + oy); }
      for (let k = 1; k <= 7; k++) { const t = k / 8; for (let i = 0; i <= n; i++) { const p = P[i % n], q = P[(i + 1) % n], ax = x + (p[0] - x) * t, ay = y + (p[1] - y) * t, bx = x + (q[0] - x) * t, by = y + (q[1] - y) * t; if (i === 0) c.moveTo(ax + ox, ay + oy); if (i < n) c.quadraticCurveTo((ax + bx) / 2 * 0.92 + x * 0.08 + ox, (ay + by) / 2 * 0.92 + y * 0.08 + oy, bx + ox, by + oy); } }
      c.stroke();
    }
  }
  function cocoon(x, y, rot, cut) {                       // a bundle wrapped in silk; cut open, it lies empty
    at(x, y, rot, function () {
      drop(0, 0, 15, 7, 3, 0.4); lell(0, 0, 15, 7, '#e4e0d4');
      c.strokeStyle = 'rgba(120,116,104,0.5)'; c.lineWidth = 0.8 * LWK; c.beginPath(); for (let i = -12; i <= 12; i += 3.4) { c.moveTo(i, -6); c.quadraticCurveTo(i + 3, 0, i - 1, 6); } c.stroke();
      if (cut) { lell(2, 0, 9, 4, '#2a2420', 0, 0); line([[-7, -4], [11, -6]], '#f4f0e8', 1.2); line([[-7, 4], [11, 6]], '#f4f0e8', 1.2); }
    });
  }
  function pool(x, y, rx, ry, col, rot) {                 // still water in a hollow: a dark rim, the water, the sky in it
    sblob(x, y, rx * 1.2, ry * 1.25, '#14120e', 0.5, rot); lell(x, y, rx, ry, sh(col, -0.25), rot, 'rgba(10,8,6,0.5)');
    c.save(); c.globalAlpha = 0.5; ell(x - rx * 0.12, y - ry * 0.14, rx * 0.7, ry * 0.6, sh(col, 0.1), rot); c.globalAlpha = 0.35; ell(x - rx * 0.3, y - ry * 0.34, rx * 0.3, ry * 0.16, '#e0ecf0', rot); c.restore();
    A.push({ k: 'ripple', x: x + (rnd() - 0.5) * rx * 0.6, y: y + (rnd() - 0.5) * ry * 0.4, r: Math.min(rx, ry) * 0.8 });
  }
  function reeds(x, y, n) { const D = ['#5a6a34', '#7a8a44', '#46562a']; for (let i = 0; i < n; i++) big(x + (rnd() - 0.5) * 26, y + (rnd() - 0.5) * 18, 1.8, function () { tuft(0, 0, D); }); }
  function planks(pts, w) {                               // a boardwalk on posts: planks laid across its way
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i], b = pts[i + 1], d = Math.hypot(b[0] - a[0], b[1] - a[1]), ang = Math.atan2(b[1] - a[1], b[0] - a[0]), n = Math.round(d / 9);
      at(a[0], a[1], ang, function () {
        cast(5, 0.36, function () { c.rect(0, -w / 2, d, w); }, 2);
        for (let j = 0; j < n; j++) { if (rnd() < 0.06) continue; box(j * d / n + 0.4, -w / 2 + (rnd() - 0.5) * 2, d / n - 1.2, w, sh('#6a5236', (rnd() - 0.5) * 0.24)); }
        for (const sy of [-1, 1]) for (let j = 0; j <= 2; j++) disc(j * d / 2, sy * (w / 2 + 1), 3.2, '#3a2a1c');
      });
    }
  }
  function menhir(x, y, r, a, col) {                      // a standing stone, grey and lichened
    col = col || '#8a8a8e';
    at(x, y, a, function () {
      const P = [[-r, 0], [-r * 0.5, -r * 0.62], [r * 0.5, -r * 0.5], [r, r * 0.1], [r * 0.3, r * 0.6], [-r * 0.6, r * 0.5]];
      cast(r * 1.2, 0.44, function () { c.moveTo(P[0][0], P[0][1]); for (const p of P) c.lineTo(p[0], p[1]); c.closePath(); }, 3);
      poly(P, col); poly(P.map(function (p) { return [p[0] * 0.6 - r * 0.12, p[1] * 0.6 - r * 0.12]; }), sh(col, 0.14), 0);
      for (let i = 0; i < 3; i++) sblob((rnd() - 0.5) * r, (rnd() - 0.5) * r * 0.6, r * 0.24, r * 0.16, '#8aa060', 0.5);
    });
  }
  function slab(x, y, w, h, rot, col, crack) {            // a great dressed stone laid flat
    at(x, y, rot, function () {
      cast(6, 0.42, function () { c.rect(-w / 2, -h / 2, w, h); }, 2.4); box(-w / 2, -h / 2, w, h, col);
      c.strokeStyle = 'rgba(12,8,14,0.35)'; c.lineWidth = 1 * LWK; c.strokeRect(-w / 2 + 4, -h / 2 + 4, w - 8, h - 8);
      if (crack) { const P = [[-w * 0.3, -h / 2], [-w * 0.1, -h * 0.1], [w * 0.05, h * 0.05], [w * 0.2, h / 2]]; line(P, '#1a1010', 3.4); if (crack !== 1) { line(P, crack, 1.6); } }
    });
  }
  function chainLine(a, b) { const d = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.round(d / 7), ang = Math.atan2(b[1] - a[1], b[0] - a[0]); line([[a[0] + 3, a[1] + 4], [b[0] + 3, b[1] + 4]], 'rgba(12,8,22,0.25)', 3.6); for (let i = 0; i <= n; i++) at(a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n, ang + (i % 2 ? 0 : 1.57), function () { c.strokeStyle = '#3a3a40'; c.lineWidth = 2.2 * LWK; c.beginPath(); c.ellipse(0, 0, 4, 2.2, 0, 0, TAU); c.stroke(); c.strokeStyle = 'rgba(200,200,210,0.45)'; c.lineWidth = 0.7 * LWK; c.beginPath(); c.ellipse(-0.4, -0.5, 3.6, 1.8, 0, 3.4, 5.6); c.stroke(); }); }
  function lavaLine(pts, w) { line(pts, '#120a08', w + 3); line(pts, '#c8380e', w); line(pts, '#ffb040', w * 0.36); }
  function urn(x, y, r, col) { drop(x, y, r, r, 3, 0.44); disc(x, y, r, col || '#a8683a'); disc(x, y, r * 0.55, sh(col || '#a8683a', -0.5), 0); ring(x, y, r * 0.78, sh(col || '#a8683a', 0.2), 1.2); }
  function gear(x, y, r, col) {
    const n = Math.max(8, Math.round(r * 0.6)); drop(x, y, r, r, 3, 0.42); c.fillStyle = col; c.beginPath();
    for (let i = 0; i < n * 2; i++) { const a = i * Math.PI / n, q = i % 2 ? r * 0.82 : r; c.lineTo(x + Math.cos(a - 0.12) * q, y + Math.sin(a - 0.12) * q); c.lineTo(x + Math.cos(a + 0.12) * q, y + Math.sin(a + 0.12) * q); }
    c.closePath(); c.fill(); c.strokeStyle = ink(col); c.lineWidth = 1.1 * LWK; c.stroke();
    disc(x, y, r * 0.66, sh(col, 0.08), 0); disc(x, y, r * 0.22, '#1a1816');
    for (let i = 0; i < 4; i++) { const a = i * TAU / 4 + 0.4; disc(x + Math.cos(a) * r * 0.44, y + Math.sin(a) * r * 0.44, r * 0.11, sh(col, -0.4), 0); }
  }
  function shroom(x, y, r, cap, dead) {                   // a great toadstool from above: its cap, its spots or its rot
    cast(r * 0.7, 0.44, function () { c.moveTo(x + r, y); c.arc(x, y, r, 0, TAU); }, 3);
    if (dead) { c.fillStyle = sh(cap, -0.2); c.beginPath(); for (let i = 0; i <= 20; i++) { const a = i * TAU / 20, q = r * (0.82 + rnd() * 0.2); c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } c.closePath(); c.fill(); c.strokeStyle = ink(cap); c.lineWidth = 1.1 * LWK; c.stroke(); }
    else disc(x, y, r, cap);
    const L = sunL(); sblob(x + L[0] * r * 0.3, y + L[1] * r * 0.3, r * 0.5, r * 0.4, '#ffffff', dead ? 0.12 : 0.3);
    for (let i = 0; i < Math.round(r / 4); i++) { const a = rnd() * TAU, d = Math.sqrt(rnd()) * r * 0.72; disc(x + Math.cos(a) * d, y + Math.sin(a) * d, r * (0.06 + rnd() * 0.07), dead ? sh(cap, -0.42) : sh(cap, 0.6), 0); }
    if (dead) for (let i = 0; i < 3; i++) { const a = rnd() * TAU; line([[x, y], [x + Math.cos(a) * r * 0.9, y + Math.sin(a) * r * 0.9]], 'rgba(12,8,14,0.45)', 1.4); }
  }
  function crystal(x, y, r, col, n) {                     // shards of crystal, standing out of the ground
    n = n || 5; const L = sunL();
    for (let i = 0; i < n; i++) {
      const a = -1.57 + (i - (n - 1) / 2) * 0.5 + (rnd() - 0.5) * 0.3, len = r * (0.6 + rnd() * 0.6), w = r * 0.18, ex = x + Math.cos(a) * len, ey = y + Math.sin(a) * len, nx = -Math.sin(a) * w, ny = Math.cos(a) * w;
      drop(x + Math.cos(a) * len * 0.5, y + Math.sin(a) * len * 0.5, len * 0.5, w * 1.3, len * 0.3, 0.34);
      poly([[x + nx, y + ny], [ex + nx * 0.4, ey + ny * 0.4], [ex + Math.cos(a) * w * 1.5, ey + Math.sin(a) * w * 1.5], [ex - nx * 0.4, ey - ny * 0.4], [x - nx, y - ny]], col);
      poly([[x, y], [ex, ey], [ex + Math.cos(a) * w * 1.5, ey + Math.sin(a) * w * 1.5], [ex - nx * 0.4, ey - ny * 0.4], [x - nx, y - ny]], sh(col, (Math.cos(a) * L[0] + Math.sin(a) * L[1]) > 0 ? 0.28 : -0.2), 0);
    }
  }
  function shards(x, y, rx, ry, n, col) { for (let i = 0; i < n; i++) { const a = rnd() * TAU, d = Math.sqrt(rnd()), px = x + Math.cos(a) * d * rx, py = y + Math.sin(a) * d * ry, s = 2 + rnd() * 4; at(px, py, rnd() * 6, function () { poly([[-s, -s * 0.4], [s, 0], [-s * 0.3, s * 0.6]], sh(col, (rnd() - 0.3) * 0.4), 0); }); } }
  function scorch(x, y, r) { sblob(x, y, r, r * 0.86, '#0e0c10', 0.7); for (let i = 0; i < 12; i++) { const a = rnd() * TAU, q = r * (0.9 + rnd() * 0.7); c.strokeStyle = 'rgba(14,12,16,0.4)'; c.lineWidth = 2 + rnd() * 3; c.lineCap = 'round'; c.beginPath(); c.moveTo(x + Math.cos(a) * r * 0.3, y + Math.sin(a) * r * 0.3); c.lineTo(x + Math.cos(a + (rnd() - 0.5) * 0.3) * q, y + Math.sin(a + (rnd() - 0.5) * 0.3) * q); c.stroke(); c.lineCap = 'butt'; } }
  const LORD = {
    // Garrick's Stockade: the Robber Baron's hold, its palisade round both yards and its gate thrown down across the road;
    // his hall and his hoard on the right, the bandits' empty tents, their fire and the captives' cage (open) on the left
    greenwood: function (Y) {
      court(sh(Y, -0.1));
      for (let i = 0; i < 3; i++) sblob((rnd() - 0.5) * 300, -180 + rnd() * 360, 22 + rnd() * 14, 14 + rnd() * 8, '#1a1410', 0.14, rnd() * 3);
      yards(Y);
      // the gate, thrown down: its two leaves lie flat across the way in
      for (const q of [[-122, -232, 0.18], [118, -224, -0.26]]) at(q[0], q[1], q[2], function () { cast(4, 0.4, function () { c.rect(-74, -14, 148, 28); }, 2); for (let i = 0; i < 9; i++) { box(-74 + i * 16.4, -14, 15, 28, sh('#6a4c2e', (rnd() - 0.5) * 0.18)); disc(-66 + i * 16.4, -14, 4, sh('#6a4c2e', -0.1)); } box(-74, -4, 148, 8, '#4a3424'); });
      // the stockade round both yards: stakes set by hand, never straight, and breached where the column broke in
      for (const sx of [-1, 1]) {
        const run = function (a, b) { const P = []; for (let i = 0; i <= 6; i++) { const t = i / 6; P.push([a[0] + (b[0] - a[0]) * t + (i && i < 6 ? (rnd() - 0.5) * 12 : 0), a[1] + (b[1] - a[1]) * t + (i && i < 6 ? (rnd() - 0.5) * 12 : 0)]); } return P; };
        const top = run([sx * 268, -258], [sx * 462, -248]), side = run([sx * 462, -248], [sx * 470, 256]), bot = run([sx * 470, 256], [sx * 268, 262]);
        palisade(top); palisade(side.slice(0, sx > 0 ? 3 : 4)); palisade(side.slice(sx > 0 ? 4 : 5)); palisade(bot.slice(0, 3)); palisade(bot.slice(4));
        for (let i = 0; i < 4; i++) { const p = side[sx > 0 ? 3 : 4], q = bot[3], o = i < 2 ? p : q; at(o[0] + (rnd() - 0.5) * 40, o[1] + (rnd() - 0.5) * 30, rnd() * 3, function () { line([[-15, 1.6], [15, 1.6]], 'rgba(12,8,22,0.28)', 7); line([[-15, 0], [15, 0]], '#6a4c2e', 8); line([[-15, -1.4], [15, -1.4]], '#8a6a48', 2); poly([[15, -4], [21, 0], [15, 4]], '#b08c60'); }); }
      }
      for (const sx of [-1, 1]) { tower(sx * 282, -262, 24, '#6a4c2e', '#4a3826'); tower(sx * 282, 262, 18, '#6a4c2e', '#4a3826'); }
      // the right: the baron's hall, his hoard spilled out before it, horses in the lines
      big(372, -118, 1.25, function () { house(0, 0, 128, 76, Math.PI / 2, '#5a3a24', { wall: '#6a5236', plank: 1, chim: 1 }); });
      flag(300, -214, '#1e1a18', 34); flag(300, -24, '#1e1a18', 34);
      big(318, 52, 2.5, function () { chest(0, 0, 0.3, 1); }); big(404, 70, 2.4, function () { chest(0, 0, -0.4, 1); }); big(360, 104, 2.2, function () { chest(0, 0, 1.2, 0); });
      coins(360, 70, 70, 40, 60); A.push({ k: 'glint', x: 360, y: 66 }); A.push({ k: 'glow', x: 360, y: 70, r: 70, col: '#ffd060', a: 0.1, rate: 1.4 });
      big(434, 18, 2.3, function () { sack(0, 0, '#c8b88a'); sack(-9, 6); }); big(296, 112, 2.2, function () { barrel(0, 0, 6); });
      folkAt(318, -40, 0.4, 'debtor', 21, 6);
      big(330, 200, 2.0, function () { horse(0, 0, 0.2, '#5a3a28'); }); big(414, 214, 2.0, function () { horse(0, 0, -0.2, '#2e2a26'); }); big(436, 150, 2.2, function () { hay(0, 0, 0.5); });
      // the left: the bandits' tents, their fire, the cage they kept their captives in
      bigTent(-362, -176, 140, 86, 0.04, '#7a6a52');
      big(-300, -84, 2.3, function () { rack(0, 0, Math.PI / 2, 5); }); big(-420, -84, 2.3, function () { crate(0, 0, 11, 0.4); crate(10, 8, 9, 1.1); });
      bigFire(-360, 20, 22); bigLog(-360, -32, 0.04, 30, 8); bigLog(-412, 34, 1.6, 26, 8); bigLog(-306, 40, 1.5, 26, 8);
      big(-370, 170, 2.0, function () { cage(0, 0, 0.06, 1); });
      folkAt(-300, 140, -2.2, 'hand', 21, 3); folkAt(-430, 210, -0.6, 'debtor', 20, 8);
      big(-290, 230, 2.3, function () { barrel(0, 0, 6); barrel(10, 6, 5.4, '#7a2e26'); });
      bush(-490, -120, 20, B.tree); bush(490, 140, 22, B.tree);
    },
    // the Jarl's Longhall: his hall of carved timber on the right, its door posts burning, shields along its wall; on the
    // left the great fire relit, benches round it, a runestone, the sled and its furs
    frostpeak: function (Y) {
      court(sh(Y, -0.06));
      yards(Y);
      big(366, -46, 1.3, function () { house(0, 0, 176, 76, Math.PI / 2, '#4a3a2c', { wall: '#5a4630', plank: 1, chim: 1 }); });
      dragonHead(366, -166, -Math.PI / 2); dragonHead(366, 74, Math.PI / 2);
      for (let i = 0; i < 6; i++) shield(296, -146 + i * 38, 11, ['#a8261e', '#3a5a8a', '#e8e0cc'][i % 3], ['#e8e0cc', '#e8e0cc', '#a8261e'][i % 3]);
      big(330, 104, 2.1, function () { brazier(0, 0); }); big(402, 104, 2.1, function () { brazier(0, 0); });
      big(440, -190, 2.2, function () { barrel(0, 0, 6); barrel(4, 12, 6); }); big(430, 140, 2.3, function () { rack(0, 0, 0.2, 4); });
      big(332, 176, 2.0, function () { bigLog(0, 0, 0.05, 24, 6); bigLog(0, 10, -0.03, 22, 6); bigLog(4, 5, 0.02, 20, 6); });
      runestone(420, 204, 24);
      folkAt(296, 142, Math.PI, { cloth: '#5a6a7a', trim: '#c8b890', armor: 'leather', head: 'hair', hair: '#c8a060', weapon: 'fist' }, 22, 4);
      flag(290, -196, '#3a5a8a', 34); flag(290, 140, '#3a5a8a', 34);
      // the left
      bigFire(-360, -70, 30);
      bigLog(-360, -138, 0.05, 40, 9); bigLog(-360, -2, -0.04, 40, 9); bigLog(-428, -70, 1.57, 34, 9); bigLog(-292, -70, 1.6, 34, 9);
      folkAt(-300, -120, 2.6, { cloth: '#6a4a3a', trim: '#d8c8a0', armor: 'leather', head: 'hair', hair: '#e0c080', weapon: 'fist' }, 22, 7);
      folkAt(-418, -12, -0.7, { cloth: '#3a4a5a', trim: '#b8c0c8', armor: 'mail', head: 'kettle', weapon: 'fist' }, 22, 9);
      big(-430, -200, 2.2, function () { barrel(0, 0, 6); barrel(12, 4, 6); }); big(-300, -210, 2.3, function () { rack(0, 0, 0.1, 4); });
      big(-372, 118, 2.0, function () { wagon(0, 0, 0.04, '#5a4028', null, 1); });
      big(-372, 118, 2.0, function () { rug(-4, 0, 44, 20, 0, '#7a6a5a', '#c8b8a0'); });
      runestone(-302, 214, 22); big(-430, 214, 2.1, function () { horse(0, 0, -1.2, '#7a6a5a'); });
      for (let i = 0; i < 6; i++) { const L = 18 + rnd() * 10; sblob(-450 + rnd() * 180, -250 + rnd() * 500, L, L * 0.45, '#f4f9fc', 0.7, rnd() * 3); }
    },
    // the Wreckers' Cove: on the sea side the false light the wreckers kept, a ship they drew onto the rocks and stripped,
    // their salvage and nets; on the land side their shacks, fish drying, a rowboat turned over, a driftwood fire
    coast: function (Y) {
      const sand = '#d4c090';
      court(sh(Y, -0.04));
      yards(sand);
      tower(404, -198, 36, '#8a8478'); disc(404, -198, 10, '#2e2a27'); sblob(404, -198, 10, 10, '#ff9a40', 0.6); A.push({ k: 'fire', x: 404, y: -198, s: 0.8 }); A.push({ k: 'glow', x: 404, y: -198, r: 110, col: '#ffb060', a: 0.14, rate: 1.1 }); A.push({ k: 'smoke', x: 404, y: -198, o: 1 });
      hull(362, 40, 206, 62, Math.PI / 2 + 0.16, '#6a4a30', 1);
      for (const q of [[300, -102], [316, -78], [426, -64]]) big(q[0], q[1], 2.2, function () { crate(0, 0, 11, rnd() * 2); });
      big(298, 186, 2.3, function () { barrel(0, 0, 6); barrel(11, 6, 6); }); big(430, 196, 2.4, function () { chest(0, 0, -0.3, 1); });
      big(350, 232, 1.9, function () { net(0, 0, 30, 14, 0.1); });
      for (const q of [[470, -60, 26], [486, 70, 34], [462, 160, 22]]) stone(q[0], q[1], q[2], B.rock);
      flag(296, -230, '#2a1a1a', 32);
      folkAt(300, -20, 0.5, 'hand', 21, 5);
      // the land side
      big(-366, -176, 1.2, function () { house(0, 0, 104, 68, 0.04, '#6a5a48', { wall: '#7a6a50', plank: 1, door: 1 }); });
      big(-352, -56, 1.15, function () { house(0, 0, 84, 58, -0.05, '#5a4a3a', { wall: '#6a5a44', plank: 1, chim: 1 }); });
      big(-372, 30, 2.1, function () { fishRack(0, 0, 58, 0.02); }); big(-366, 78, 2.1, function () { fishRack(0, 0, 54, -0.03); });
      hull(-372, 158, 92, 36, 0.1, '#7a5a3a', 0);
      big(-322, 226, 2.0, function () { firepit(0, 0, 0.8); }); big(-420, 236, 2.2, function () { barrel(0, 0, 6, '#8a6a40'); sack(-12, 4, '#c8b88a'); });
      folkAt(-300, 120, -2.6, { cloth: '#3a5a6a', trim: '#d8c8a0', armor: 'tunic', head: 'coif', weapon: 'fist' }, 21, 8);
      flag(-290, -232, '#2a1a1a', 30);
    },
    // the Hollow of Webs: the Weaver Queen's nest, a black hollow under her web, the wrapped dead round it; on the left her
    // captives cut free and warming at a fire, the silk they were bound in heaped by it
    gloomweald: function (Y) {
      court(sh(Y, -0.08));
      yards(Y);
      sblob(362, -112, 120, 104, '#0a080c', 0.7); ell(362, -112, 78, 66, '#120e14'); ell(356, -118, 54, 44, '#060408');
      for (let i = 0; i < 9; i++) { const a = i * TAU / 9 + rnd() * 0.3; line([[362 + Math.cos(a) * 60, -112 + Math.sin(a) * 52], [362 + Math.cos(a) * (96 + rnd() * 30), -112 + Math.sin(a) * (84 + rnd() * 24)]], '#2a2018', 5); }
      A.push({ k: 'eyes', x: 350, y: -118, small: 1 }); A.push({ k: 'glow', x: 358, y: -114, r: 70, col: '#6a8a5a', a: 0.08, rate: 0.6 });
      web(362, -112, 132, 0.3);
      for (const q of [[296, 0, 0.4, 0], [424, -6, -0.5, 1], [318, 82, 1.2, 0], [414, 96, 2.4, 0], [300, -234, 0.1, 1]]) big(q[0], q[1], 2.0, function () { cocoon(0, 0, q[2], q[3]); });
      for (let i = 0; i < 3; i++) big(430 + i * 10, -228 + i * 14, 1.9, function () { for (let j = 0; j < 5; j++) lell((rnd() - 0.5) * 12, (rnd() - 0.5) * 10, 4, 3.4, '#ece6d2'); });
      for (let i = 0; i < 6; i++) big(300 + rnd() * 140, 140 + rnd() * 110, 2.1, function () { i % 2 ? skull(0, 0, 1) : bone(0, 0); });
      web(452, 200, 70, 1.1);
      // the left
      web(-372, -168, 96, 0.7);
      big(-420, -96, 2.0, function () { cocoon(0, 0, 0.3, 1); }); big(-312, -92, 2.0, function () { cocoon(0, 0, -0.6, 1); });
      bigFire(-360, 60, 20); bigLog(-360, 8, 0.05, 30, 8); bigLog(-412, 66, 1.6, 26, 8); bigLog(-306, 72, 1.5, 26, 8);
      folkAt(-412, 28, 0.6, 'debtor', 21, 4); folkAt(-310, 30, 2.5, { cloth: '#5a5a4a', trim: '#a8a890', armor: 'tunic', head: 'hair', hair: '#3a2a1c', weapon: 'fist' }, 21, 9);
      big(-392, 176, 2.1, function () { for (let j = 0; j < 7; j++) lell((rnd() - 0.5) * 30, (rnd() - 0.5) * 16, 8, 4, '#e0dccf', rnd() * 3); });
      big(-300, 214, 2.2, function () { lamp(0, 0, '#c8e8a0'); }); big(-440, 236, 2.2, function () { sack(0, 0, '#8a8a70'); });
      web(-272, 236, 50, 0.2); web(272, -250, 46, 0.9);
    },
    // the Troll King's Causeway: his mound of bones and his seat of stone on the right, his pot over the fire; on the left a
    // causeway of planks across the bog to his door, a stilt hut, the black pools
    mire: function (Y) {
      court(sh(Y, -0.06));
      yards(Y);
      pool(-372, -150, 74, 50, '#3a4a3a', 0.2); pool(-380, 132, 70, 56, '#3a4a3a', -0.3); pool(410, 196, 52, 40, '#3a4a3a', 0.4);
      reeds(-310, -196, 5); reeds(-440, -96, 4); reeds(-318, 182, 5); reeds(-450, 190, 4); reeds(450, 140, 4); reeds(360, 238, 4);
      planks([[-264, -14], [-330, -6], [-400, 10], [-470, 4]], 22); planks([[-400, 10], [-404, -70], [-420, -230]], 18);
      big(-332, 70, 1.6, function () { for (const p of [[-20, -16], [20, -16], [-20, 16], [20, 16]]) disc(p[0], p[1], 3.6, '#3a2a1c'); house(0, 0, 56, 40, 0.1, '#5a5038', { plank: 1 }); });
      // the right: the mound, the seat, the pot
      sblob(372, -110, 104, 96, '#2a2a1c', 0.6); lell(372, -110, 82, 72, '#4a4a32');
      for (let i = 0; i < 18; i++) { const a = rnd() * TAU, d = 20 + rnd() * 56; big(372 + Math.cos(a) * d, -110 + Math.sin(a) * d * 0.86, 2.0, function () { rnd() < 0.3 ? skull(0, 0, 1.1) : bone(0, 0); }); }
      big(372, -118, 1.6, function () { at(0, 0, 0, function () { cast(10, 0.5, function () { c.rect(-22, -24, 44, 48); }, 2.4); box(-22, -24, 18, 48, '#6a6a5a'); box(-6, -22, 26, 44, '#7a7a68'); box(-22, -30, 44, 10, '#5a5a4a'); skull(-14, -26, 1.2); skull(12, -26, 1.2); }); });
      big(318, 38, 2.0, function () { firepit(0, 0, 0.7); cauldron(0, 0, 11, '#6a7a3a'); }); A.push({ k: 'smoke', x: 318, y: 38, o: 1, col: '150,170,110' });
      for (const p of [[290, -230], [448, -40], [296, 120]]) big(p[0], p[1], 2.2, function () { line([[0, -4], [0, 7]], '#3a2a1c', 2.6); skull(0, -6, 1.1); });
      big(420, 70, 2.2, function () { barrel(0, 0, 6, '#4a4a30'); sack(-11, 6, '#7a7a5a'); });
      bigLog(330, 176, 0.5, 46, 10); big(440, -200, 2.0, function () { wagon(0, 0, 1.2, '#5a4630', null, 1); });
      at(300, -60, 0.3, function () { cast(6, 0.4, function () { c.rect(-30, -6, 60, 12); }, 2); box(-30, -4, 40, 8, '#5a4028'); disc(18, 0, 10, '#4a3420'); for (let j = 0; j < 4; j++) disc(12 + j * 4, -6 + (j % 2) * 12, 2.4, '#9a9a9a', 0); });
      folkAt(-300, -60, -0.4, { cloth: '#4a5a3a', trim: '#8a9a6a', armor: 'leather', head: 'hood', weapon: 'spear' }, 21, 6);
    },
    // the Opened Barrow: the Barrow King's mound, its kerb of stones, the way in broken open and his grave goods dragged out
    // onto the grass; on the left a ring of standing stones round a cairn, candles, the old graves
    barrow: function (Y) {
      court(sh(Y, -0.06));
      yards(Y);
      sblob(378, -40, 120, 210, '#1a1a1e', 0.55); lell(378, -40, 92, 180, '#56624a'); lell(386, -50, 70, 150, '#62704f', 0, 0);
      for (let i = 0; i < 26; i++) { const a = i * TAU / 26; stone(378 + Math.cos(a) * 96, -40 + Math.sin(a) * 186, 9 + rnd() * 4, '#8a8a90'); }
      at(330, -40, 0, function () { box(-60, -14, 76, 28, '#0c0a0c', 0); box(-60, -20, 12, 40, '#6a6a70'); });
      slab(282, -84, 40, 18, 0.5, '#7a7a80', 1); slab(296, 14, 44, 20, -0.4, '#7a7a80');
      A.push({ k: 'glow', x: 300, y: -40, r: 50, col: '#9ac8e0', a: 0.1, rate: 0.7 });
      big(304, 70, 2.2, function () { shield(0, 0, 8, '#4a3a2a', '#8a7a4a'); }); big(296, -150, 2.4, function () { chest(0, 0, 0.6, 1); });
      for (const p of [[318, 120, '#8a6a3a'], [290, 160, '#5a6a4a'], [330, 176, '#8a6a3a']]) big(p[0], p[1], 2.0, function () { urn(0, 0, 5, p[2]); });
      bigSword(326, -196, 2.6); coins(300, 110, 24, 40, 18);
      for (let i = 0; i < 4; i++) big(300 + rnd() * 40, 220 + rnd() * 30, 2.1, function () { skull(0, 0, 1); });
      A.push({ k: 'wisp', x: 360, y: -60 });
      // the left
      for (let i = 0; i < 9; i++) { const a = i * TAU / 9; menhir(-360 + Math.cos(a) * 86, -80 + Math.sin(a) * 110, 18, a + 1.57); }
      big(-360, -80, 1.8, function () { for (let j = 0; j < 9; j++) stone((rnd() - 0.5) * 22, (rnd() - 0.5) * 20, 6 + rnd() * 4, '#7a7a80'); });
      for (const p of [[-392, -112], [-330, -50], [-330, -116], [-392, -48]]) big(p[0], p[1], 2.0, function () { drop(0, 0, 3, 3, 2, 0.4); disc(0, 0, 2.6, '#e8e0c8'); }), A.push({ k: 'lamp', x: p[0], y: p[1], col: '#ffd890', small: 1 });
      for (let i = 0; i < 5; i++) big(-430 + (i % 3) * 56, 120 + Math.floor(i / 3) * 70 + rnd() * 10, 2.0, function () { at(0, 0, (rnd() - 0.5) * 0.3, function () { cast(5, 0.4, function () { c.rect(-8, -3, 16, 6); }, 2); box(-8, -3, 16, 6, '#7a7a80'); }); });
      A.push({ k: 'wisp', x: -380, y: 160 });
      folkAt(-300, 60, 2.8, { cloth: '#4a4a52', trim: '#a8a8b0', armor: 'robe', head: 'hood', weapon: 'fist' }, 21, 5);
    },
    // the Sealed Pit: the Pit Lord's hole in the world, capped again with slabs and chained down, fire still in its cracks;
    // on the left the anchors the chains run to, the ash and the black glass
    ashen: function (Y) {
      court(sh(Y, -0.06));
      yards(Y);
      sblob(368, -86, 120, 114, '#ff5a10', 0.22); disc(368, -86, 88, '#2a201e');
      for (let i = 0; i < 14; i++) { const a = i * TAU / 14; stone(368 + Math.cos(a) * 92, -86 + Math.sin(a) * 92, 12 + rnd() * 5, '#3a302e'); }
      slab(340, -118, 60, 50, 0.12, '#4a403c', '#ff7a20'); slab(400, -116, 54, 52, -0.08, '#4a403c', 1); slab(342, -56, 56, 50, -0.1, '#463c38', 1); slab(398, -52, 56, 54, 0.14, '#4a403c', '#ff7a20');
      lavaLine([[368, -160], [370, -86], [366, -10]], 3); lavaLine([[300, -86], [368, -88], [440, -80]], 3);
      A.push({ k: 'glow', x: 368, y: -86, r: 120, col: '#ff6a20', a: 0.18, rate: 1.3 }); A.push({ k: 'smoke', x: 370, y: -90, o: 1, dark: 1 }); A.push({ k: 'spark', x: 368, y: -86 });
      for (const a of [[290, -200], [450, -190], [290, 30], [452, 26]]) { chainLine([a[0], a[1]], [368 + (a[0] - 368) * 0.3, -86 + (a[1] + 86) * 0.3]); disc(a[0], a[1], 7, '#2a2626'); }
      for (let i = 0; i < 3; i++) big(310 + i * 60, 132 + (i % 2) * 30, 2.1, function () { brazier(0, 0, '#ff6a20'); });
      for (let i = 0; i < 5; i++) big(300 + rnd() * 150, 190 + rnd() * 60, 2.1, function () { i % 2 ? skull(0, 0, 1) : bone(0, 0); });
      // the left
      for (const p of [[-300, -180], [-420, -120], [-330, 60]]) { big(p[0], p[1], 2.2, function () { disc(0, 0, 9, '#3a3432'); ring(0, 0, 6, '#6a6266', 2); }); chainLine([p[0], p[1]], [p[0] + 50, p[1] + 40]); }
      for (const p of [[-420, -40, 44], [-300, 120, 36], [-430, 210, 40], [-360, -230, 30]]) crystal(p[0], p[1], p[2], '#241e2a', 5);
      big(-290, -60, 2.1, function () { brazier(0, 0, '#ff6a20'); }); big(-440, 100, 2.1, function () { brazier(0, 0, '#ff6a20'); });
      lavaLine([[-458, 40], [-400, 70], [-360, 120], [-300, 140], [-262, 190]], 2.4);
      for (let i = 0; i < 5; i++) { const ax = -440 + rnd() * 170, ay = -240 + rnd() * 480; sblob(ax, ay, 30, 20, '#8a8480', 0.6, rnd() * 3); lell(ax, ay, 12, 8, '#7a7470', rnd() * 3, 0); }
      folkAt(-380, -20, 0.4, { cloth: '#3a2a2a', trim: '#c8602e', armor: 'mail', head: 'kettle', weapon: 'spear' }, 22, 4);
    },
    // the Titan's Shell: what the Hollow Titan left, its great husk split open on the right, the void still glowing in it;
    // on the left plates shed from it, and pools of the dark it was full of
    blight: function (Y) {
      court(sh(Y, -0.06));
      yards(Y);
      const cx = 368, cy = -74;
      sblob(cx, cy, 120, 200, '#0a0810', 0.6);
      at(cx, cy, 0.08, function () {
        cast(30, 0.5, function () { c.ellipse(0, 0, 86, 176, 0, 0, TAU); }, 5);
        for (let i = 0; i < 9; i++) { const yy = -160 + i * 40, w = 86 * Math.sqrt(1 - Math.pow(yy / 180, 2)); lell(0, yy, w, 30, sh('#4a3a62', (i % 2) * 0.06), 0); line([[-w * 0.9, yy + 18], [w * 0.9, yy + 18]], 'rgba(12,8,20,0.5)', 2.4); }
        c.fillStyle = '#120a1e'; c.beginPath(); c.moveTo(-30, -150); c.lineTo(12, -80); c.lineTo(-14, -10); c.lineTo(20, 60); c.lineTo(-6, 150); c.lineTo(-40, 70); c.lineTo(-18, -10); c.lineTo(-48, -86); c.closePath(); c.fill();
        c.fillStyle = '#8a4ae0'; c.globalAlpha = 0.5; c.beginPath(); c.moveTo(-26, -120); c.lineTo(4, -80); c.lineTo(-16, -10); c.lineTo(10, 60); c.lineTo(-8, 120); c.lineTo(-30, 66); c.lineTo(-24, -10); c.lineTo(-40, -84); c.closePath(); c.fill(); c.globalAlpha = 1;
        for (let i = 0; i < 8; i++) { const yy = -150 + i * 42; for (const s of [-1, 1]) disc(s * (50 + rnd() * 20), yy, 5, '#6a5a8a'); }
      });
      A.push({ k: 'glow', x: cx - 16, y: cy, r: 120, col: '#9a5af0', a: 0.16, rate: 0.8 }); A.push({ k: 'smoke', x: cx - 14, y: cy - 40, o: 1, col: '150,100,220' });
      for (let i = 0; i < 4; i++) big(300 + rnd() * 140, 160 + rnd() * 80, 2.0, function () { crystal(0, 0, 12, '#9a6ae0', 4); });
      // the left
      for (const p of [[-380, -170, 0.6], [-310, 20, -0.4], [-420, 150, 1.8]]) at(p[0], p[1], p[2], function () { cast(10, 0.44, function () { c.ellipse(0, 0, 40, 22, 0, 0, TAU); }, 3); lell(0, 0, 40, 22, '#4a3a62'); line([[-30, 8], [30, 8]], 'rgba(12,8,20,0.5)', 2); for (const s of [-1, 1]) disc(s * 22, -4, 4, '#6a5a8a'); });
      for (const p of [[-410, -50, 46, 30], [-320, 190, 40, 28]]) { sblob(p[0], p[1], p[2] * 1.5, p[3] * 1.5, '#6a2ad0', 0.3); lell(p[0], p[1], p[2], p[3], '#140a24', 0, '#2a1a40'); A.push({ k: 'glow', x: p[0], y: p[1], r: p[2] * 1.4, col: '#8a4ae0', a: 0.14, rate: 1.1 }); A.push({ k: 'bubble', x: p[0], y: p[1], r: p[2] * 0.6, col: '#c8a0ff' }); }
      crystal(-300, -120, 34, '#7a5ac8', 5); crystal(-440, 60, 28, '#7a5ac8', 4); crystal(-360, 250, 24, '#7a5ac8', 4);
      folkAt(-300, -230, 0.8, { cloth: '#3a2a4a', trim: '#a88ae0', armor: 'robe', head: 'hood', weapon: 'fist' }, 21, 7);
    },
    // the Withered Ring: the Spore Tyrant's ring of toadstools, every one of them dead now and grey, the ground inside burnt
    // bare; on the left the wood's own toadstools, glowing again, a rotten log and a forager's basket
    sporewood: function (Y) {
      court(sh(Y, -0.06));
      yards(Y);
      sblob(364, -60, 110, 150, '#1a1418', 0.5); lell(364, -60, 80, 120, '#3a3236', 0, 0);
      for (let i = 0; i < 11; i++) { const a = i * TAU / 11 + rnd() * 0.2; shroom(364 + Math.cos(a) * 84, -60 + Math.sin(a) * 136, 16 + rnd() * 10, '#8a8278', true); }
      shroom(368, -60, 40, '#7a7068', true);
      for (let i = 0; i < 60; i++) { const a = rnd() * TAU, d = Math.sqrt(rnd()); c.fillStyle = 'rgba(210,200,180,0.35)'; c.beginPath(); c.arc(364 + Math.cos(a) * d * 110, -60 + Math.sin(a) * d * 160, 1 + rnd() * 1.6, 0, TAU); c.fill(); }
      for (let i = 0; i < 4; i++) big(300 + rnd() * 140, 140 + rnd() * 100, 2.1, function () { rnd() < 0.5 ? skull(0, 0, 1) : bone(0, 0); });
      // the left
      bigLog(-370, -150, 0.3, 64, 13);
      for (const p of [[-420, -200, 14], [-320, -110, 12], [-430, -110, 10]]) shroom(p[0], p[1], p[2], '#c84aa0');
      for (const p of [[-330, 30, 22, '#5ac8b8'], [-420, 60, 26, '#a05ad8'], [-360, 110, 16, '#5ac8b8'], [-300, 200, 20, '#e86aa0'], [-430, 200, 18, '#a05ad8']]) { shroom(p[0], p[1], p[2], p[3]); A.push({ k: 'glow', x: p[0], y: p[1], r: p[2] * 2, col: p[3], a: 0.14, rate: 0.9 }); }
      big(-300, -40, 2.2, function () { sack(0, 0, '#a89878'); }); folkAt(-290, 120, 2.8, { cloth: '#5a4a3a', trim: '#c8b890', armor: 'tunic', head: 'hood', weapon: 'fist' }, 21, 3);
      A.push({ k: 'wisp', x: -380, y: 40 });
    },
    // the Khan's Camp: the Steppe Khan's great tent of white felt, his horse-tail standards and his carpets on the right;
    // on the left his riders' tents, their horse lines and a cookfire
    steppe: function (Y) {
      court(sh(Y, -0.06));
      yards(Y);
      big(366, -120, 1.5, function () { tent(0, 0, 60, '#ece4cc', '#d8ccb0', 14); }); disc(366, -120, 12, '#c8a040');
      for (const p of [[290, -230], [290, -20]]) { disc(p[0], p[1], 3, '#4a3a28'); big(p[0], p[1], 3, function () { for (let j = 0; j < 7; j++) line([[0, 0], [Math.cos(j * 0.9) * 9, 5 + Math.sin(j * 0.9) * 4]], j % 2 ? '#2a2420' : '#4a3a2a', 1.4); disc(0, 0, 2, '#c8a040'); }); flag(p[0], p[1], '#a8261e', 30); }
      big(330, 40, 2.0, function () { rug(0, 0, 48, 30, 0.1, '#8a2e2a', '#e8c060'); }); big(410, 52, 2.0, function () { rug(0, 0, 44, 28, -0.1, '#2e4a6a', '#e8c060'); });
      big(372, 120, 2.4, function () { chest(0, 0, 0.1, 1); });
      folkAt(300, 100, Math.PI, { cloth: '#7a3a2a', trim: '#e8c060', armor: 'leather', head: 'hood', weapon: 'spear' }, 22, 5);
      big(340, 210, 2.0, function () { horse(0, 0, -0.1, '#8a6a40'); }); big(420, 236, 2.0, function () { horse(0, 0, 0.2, '#e8e0d0'); });
      // the left
      big(-404, -176, 1.25, function () { tent(0, 0, 50, '#c8bc9c', '#b8ac8c', 12); }); big(-320, -96, 1.1, function () { tent(0, 0, 46, '#d0c4a4', '#c0b494', 12); });
      bigFire(-372, 30, 18); big(-372, 30, 1.6, function () { cauldron(0, 0, 8, '#8a6a3a'); });
      bigLog(-372, -12, 0.05, 26, 7);
      line([[-450, 130], [-300, 130]], '#4a3a28', 2.4); disc(-450, 130, 3.4, '#3a2a1c'); disc(-300, 130, 3.4, '#3a2a1c');
      for (let i = 0; i < 3; i++) big(-430 + i * 56, 160, 1.9, function () { horse(0, 0, -1.57 + (rnd() - 0.5) * 0.4, ['#6a4a30', '#2e2a26', '#a88a5a'][i]); });
      big(-310, 240, 2.2, function () { hay(0, 0, 0.3); }); big(-430, 240, 2.2, function () { sack(0, 0); sack(10, 5, '#c8b88a'); });
      folkAt(-310, 40, 2.8, { cloth: '#5a4a3a', trim: '#c8a060', armor: 'leather', head: 'hood', weapon: 'fist' }, 21, 8);
    },
    // the Magister's Foundry: the Iron Magister's furnace, still hot, his crucible and his moulds on the right; on the left the
    // pieces of the iron men he was making, wheels and plates, the coal heap and the quenching trough
    ruins: function (Y) {
      court(sh(Y, -0.1));
      for (let i = 0; i < 8; i++) sblob((rnd() - 0.5) * 460, (rnd() - 0.5) * 420, 30 + rnd() * 30, 20 + rnd() * 16, '#141210', 0.18, rnd() * 3);
      yards(Y);
      tower(380, -150, 52, '#6a5e54'); disc(380, -150, 26, '#1a0e08'); sblob(380, -150, 24, 24, '#ff7a20', 0.8);
      A.push({ k: 'glow', x: 380, y: -150, r: 90, col: '#ff7a20', a: 0.2, rate: 1.6 }); A.push({ k: 'smoke', x: 380, y: -150, o: 1, dark: 1 }); A.push({ k: 'spark', x: 380, y: -150 });
      big(312, -70, 2.0, function () { disc(0, 0, 10, '#3a3432'); disc(0, 0, 7, '#ffb040', 0); }); A.push({ k: 'glow', x: 312, y: -70, r: 30, col: '#ffb040', a: 0.25, rate: 2 });
      for (let i = 0; i < 4; i++) at(340 + i * 30, 10, 0, function () { box(-10, -18, 20, 36, '#3a3634'); box(-6, -14, 12, 28, i < 2 ? '#ff9a30' : '#5a524e', 0); });
      A.push({ k: 'glow', x: 355, y: 10, r: 36, col: '#ff8a20', a: 0.16, rate: 1.4 });
      big(330, 110, 2.2, function () { anvil(0, 0, 0.2); }); big(410, 110, 2.2, function () { anvil(0, 0, -0.4); });
      big(380, 200, 2.0, function () { for (let r = 0; r < 3; r++) for (let j = 0; j < 4 - r; j++) box(-16 + j * 9 + r * 4.5, -4 - r * 3, 8, 5, '#8a8e96'); });
      folkAt(300, 170, Math.PI, { cloth: '#3a3632', trim: '#c8a060', armor: 'leather', head: 'bald', weapon: 'fist' }, 22, 6);
      // the left
      gear(-380, -170, 42, '#6a6e76'); gear(-310, -110, 24, '#7a6a5a');
      for (const p of [[-420, -40, 0.5], [-330, 20, -0.3]]) at(p[0], p[1], p[2], function () { cast(6, 0.44, function () { c.rect(-28, -18, 56, 36); }, 2.4); box(-28, -18, 56, 36, '#5a5e66'); for (const s of [-1, 1]) for (const t of [-1, 1]) disc(s * 22, t * 12, 2.4, '#3a3c40', 0); });
      big(-400, 60, 1.8, function () { lell(0, 0, 12, 10, '#5a5e66'); disc(-4, -2, 2.2, '#ff7a20', 0); disc(4, -2, 2.2, '#ff7a20', 0); });
      sblob(-360, 150, 56, 40, '#141210', 0.9); for (let i = 0; i < 40; i++) disc(-360 + (rnd() - 0.5) * 80, 150 + (rnd() - 0.5) * 52, 2 + rnd() * 2.6, '#1e1c1a', 0);
      big(-310, 236, 1.8, function () { box(-30, -10, 60, 20, '#5a4630'); box(-26, -6, 52, 12, '#3a5a6a', 0); }); A.push({ k: 'ripple', x: -310, y: 236, r: 20 });
      chainLine([-450, -260], [-430, -100]);
    },
    // the Tomb Gate: the Buried King's gate, two pylons and the stair between them going down into the dark, his coffin
    // dragged up into the sun and broken open, the jars of his court about it; on the left the diggers' tents and obelisks
    dunes: function (Y) {
      court(sh(Y, -0.04));
      yards(Y);
      at(392, -120, 0, function () { cast(4, 0.4, function () { c.rect(-60, -60, 120, 120); }, 3); c.fillStyle = '#0a0806'; c.fillRect(-60, -46, 112, 92); for (let i = 0; i < 6; i++) { c.fillStyle = sh('#c8a870', -0.12 * i - 0.1); c.fillRect(-60 + i * 12, -46, 12, 92); } });
      for (const sy of [-1, 1]) at(352, -120 + sy * 74, 0, function () { cast(30, 0.5, function () { c.rect(-34, -22, 68, 44); }, 4); box(-34, -22, 68, 44, '#c8a870'); box(-28, -16, 56, 32, '#d8b880', 0); for (let r = 0; r < 4; r++) for (let j = 0; j < 5; j++) { c.fillStyle = 'rgba(80,50,20,0.5)'; c.fillRect(-22 + j * 10, -11 + r * 7, 5, 3); } });
      big(296, -120, 1.8, function () { for (const s of [-1, 1]) { lell(0, s * 20, 9, 7, '#c8a870'); lell(4, s * 20, 5, 5, '#b89860'); } });
      at(330, 40, 0.3, function () { cast(8, 0.44, function () { c.rect(-42, -16, 84, 32); }, 2.4); box(-42, -16, 84, 32, '#a89060'); box(-34, -10, 68, 20, '#140e08', 0); });
      at(346, 84, -0.5, function () { cast(6, 0.44, function () { c.rect(-42, -16, 84, 32); }, 2.4); box(-42, -16, 84, 32, '#c8a040'); lell(-26, 0, 9, 11, '#e8c060'); box(-16, -8, 50, 16, '#3a6a8a', 0); });
      for (let i = 0; i < 6; i++) big(400 + (rnd() - 0.5) * 80, 40 + rnd() * 160, 2.1, function () { urn(0, 0, 5, rnd() < 0.5 ? '#a8683a' : '#c8a870'); });
      coins(380, 150, 40, 30, 20); A.push({ k: 'glint', x: 380, y: 150 });
      for (let i = 0; i < 6; i++) sblob(300 + rnd() * 150, -250 + rnd() * 500, 40, 18, '#e8d098', 0.7, rnd() * 3);
      // the left
      for (const p of [[-420, -190], [-300, -190]]) at(p[0], p[1], 0, function () { cast(60, 0.46, function () { c.rect(-17, -17, 34, 34); }, 3); box(-17, -17, 34, 34, '#c8a870'); poly([[-17, -17], [0, 0], [17, -17]], '#dcc088', 0); poly([[-17, -17], [0, 0], [-17, 17]], '#d8b880', 0); disc(0, 0, 3, '#c8a040', 0); });
      big(-372, -60, 1.0, function () { atent(0, 0, 112, 66, 0.04, '#e8dcc0'); }); big(-372, 90, 1.0, function () { atent(0, 0, 100, 60, -0.06, '#d8c8a8'); });
      big(-300, 200, 2.1, function () { for (let j = 0; j < 3; j++) { disc(j * 9, (j % 2) * 7, 5, '#8a6a3a'); disc(j * 9, (j % 2) * 7, 3, '#c8a060', 0); } });
      big(-430, 220, 2.1, function () { line([[-8, -8], [10, 8]], '#5a4630', 2.2); poly([[8, 6], [14, 6], [14, 12], [8, 12]], '#8a8e96'); });
      folkAt(-300, 20, 2.8, { cloth: '#e8dcc0', trim: '#a87a4a', armor: 'robe', head: 'hood', weapon: 'fist' }, 21, 5);
      folkAt(-430, 10, 0.4, { cloth: '#c8b08a', trim: '#7a5a3a', armor: 'tunic', head: 'bald', weapon: 'fist' }, 20, 9);
      for (let i = 0; i < 5; i++) sblob(-440 + rnd() * 180, -250 + rnd() * 500, 40, 18, '#e8d098', 0.6, rnd() * 3);
    },
    // the Stormspire: the Storm Tyrant's tower, its iron rod still sparking, the ground about it burnt into a star and the
    // circle he called the storm down in; on the left cairns, split boulders and prayer flags torn by the wind
    peaks: function (Y) {
      court(sh(Y, -0.06));
      yards(Y);
      scorch(370, -110, 96);
      ring(370, -110, 88, 'rgba(120,200,255,0.4)', 2.4); ring(370, -110, 76, 'rgba(120,200,255,0.25)', 1.2);
      for (let i = 0; i < 8; i++) { const a = i * TAU / 8; big(370 + Math.cos(a) * 82, -110 + Math.sin(a) * 82, 1.8, function () { disc(0, 0, 3, '#9ad8ff', 0); }); }
      tower(370, -110, 44, '#5a5e6c', '#4a6a7a'); disc(370, -110, 6, '#c87a3a', '#3a2a1a');
      A.push({ k: 'beam', x: 370, y: -110, r: 90, col: '140,200,255', o: 1 }); A.push({ k: 'spark', x: 370, y: -110 }); A.push({ k: 'rune', x: 370, y: -110, r: 92, col: '140,200,255' });
      for (const p of [[300, 40, 30], [430, 70, 38], [350, 140, 26]]) { stone(p[0] - 6, p[1], p[2] * 0.7, B.rock); stone(p[0] + p[2] * 0.6, p[1] + 4, p[2] * 0.6, B.rock); line([[p[0] + p[2] * 0.1, p[1] - p[2] * 0.6], [p[0] + p[2] * 0.2, p[1] + p[2] * 0.6]], '#1a1a20', 3); }
      for (let i = 0; i < 3; i++) big(310 + i * 60, 230 - (i % 2) * 20, 2.1, function () { line([[-10, 0], [12, -3]], '#3a3c44', 2.4); disc(12, -3, 2, '#c87a3a', 0); });
      // the left
      for (const p of [[-420, -180], [-310, -60], [-410, 160]]) big(p[0], p[1], 1.8, function () { for (let j = 0; j < 7; j++) stone((rnd() - 0.5) * 18, (rnd() - 0.5) * 16, 5 + rnd() * 4, '#8a8e9a'); stone(0, 0, 7, '#9a9eaa'); });
      A.push({ k: 'pennants', x1: -420, y1: -180, x2: -310, y2: -60, pray: 1, o: 1 }); A.push({ k: 'pennants', x1: -310, y1: -60, x2: -410, y2: 160, pray: 1, o: 1 });
      for (const p of [[-330, 120, 40], [-440, 40, 30], [-300, 240, 28]]) { stone(p[0], p[1], p[2], B.rock); line([[p[0] - p[2] * 0.6, p[1] - p[2] * 0.3], [p[0], p[1]], [p[0] + p[2] * 0.4, p[1] + p[2] * 0.6]], '#18181e', 2.6); }
      folkAt(-360, -130, 0.9, { cloth: '#4a5a6a', trim: '#a8c8e0', armor: 'robe', head: 'hood', weapon: 'fist' }, 21, 6);
    },
    // the Shattered Court: the Glass Queen's hall of crystal, its pillars broken, her throne split on its dais, glass all over
    // the floor; on the left her mirror pool, cracked, and the glass trees of her garden
    garden: function (Y) {
      court('#6e8e90', 'pave');
      shards(0, 0, 250, 220, 50, '#c8f0f4');
      yards(Y);
      at(380, -120, 0, function () { cast(10, 0.44, function () { c.rect(-50, -50, 100, 100); }, 3); box(-50, -50, 100, 100, '#c8e0e4'); box(-36, -36, 72, 72, '#b0d0d6', 0); });
      big(380, -120, 2.0, function () { box(-12, -14, 24, 28, '#8ad8e8'); box(-16, -18, 8, 36, '#6ac0d8'); line([[-4, -14], [4, 0], [-2, 14]], '#e8ffff', 1.4); });
      A.push({ k: 'glow', x: 380, y: -120, r: 80, col: '#a0f0ff', a: 0.12, rate: 0.7 });
      for (let i = 0; i < 4; i++) { const yy = -210 + i * 90; pillar(302, yy, 12, '#d8f0f4'); if (i % 2) shards(320, yy + 10, 30, 20, 10, '#d8f8ff'); }
      crystal(440, 40, 30, '#7ad0e0', 5); crystal(318, 30, 22, '#7ad0e0', 4);
      shards(370, 160, 70, 60, 40, '#c8f0f4'); A.push({ k: 'glint', x: 370, y: 160 }); A.push({ k: 'glint', x: 330, y: -120 });
      // the left
      big(-372, -100, 1.3, function () { cast(4, 0.4, function () { c.moveTo(70, 0); c.arc(0, 0, 70, 0, TAU); }, 2.4); disc(0, 0, 70, '#c8e0e4'); disc(0, 0, 58, '#3a7a8a', 0); disc(-10, -10, 34, '#5aa0b0', 0); line([[-50, -20], [0, 4], [44, 30]], '#e8ffff', 1.6); line([[0, 4], [12, -50]], '#e8ffff', 1.2); A.push({ k: 'ripple', x: 0, y: 0, r: 46 }); });
      for (const p of [[-420, 110, 40], [-310, 70, 30], [-380, 220, 34]]) { crystal(p[0], p[1], p[2], '#5ab8c8', 6); A.push({ k: 'glow', x: p[0], y: p[1] - p[2] * 0.4, r: p[2] * 1.4, col: '#a0f0ff', a: 0.1, rate: 1 }); }
      shards(-370, 160, 80, 100, 30, '#c8f0f4');
      folkAt(-300, -230, 1.4, { cloth: '#d8e8ec', trim: '#6ac0d8', armor: 'robe', head: 'hood', weapon: 'fist' }, 21, 4);
    },
  };

  // paint the unmoving part of a site into c (origin at the site's centre); returns the list of things that move
  function paint(ctx, type, biome) {
    c = ctx; B = biome; SNOW = (biome.kin || biome.id) === 'frostpeak';
    let seed = 977; for (let i = 0; i < type.length; i++) seed = (seed * 31 + type.charCodeAt(i)) >>> 0;
    const Y = (biome.kin || biome.id) === 'frostpeak' ? '#c4ced6' : sh(biome.road, -0.05), build = (type === 'sanctuary' && LORD[biome.id]) || BIGB[type] || BUILD[type] || BUILD.event, m = musterAt(type);
    const run = function () { rs = seed; A = []; begin(); build(Y); finish(); return A; };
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

  G.Sites = { LORD: Object.keys(LORD), PADX: 170, musterAt: musterAt, paint: paint, anim: anim, HALF: HALF, OFF: OFF, TYPES: Object.keys(BIGB).concat(Object.keys(BUILD)) };
})(typeof window !== 'undefined' ? window : globalThis);
