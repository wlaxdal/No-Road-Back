// NO ROAD BACK - portraits: a face-on bust of every soldier and enemy, drawn in code on a 64 x 64 tile.
// They are built from the same kit (colours, armour, headgear, weapon) that dresses the figure on the field.
(function (root) {
  'use strict';
  const G = root.G || (root.G = {});
  const TAU = Math.PI * 2, INK = '#14121a';
  const SKIN = ['#ecc8a0', '#dcae84', '#c08a5e', '#8e5e40', '#f2d6ba'];
  const HAIR = ['#3a2a1c', '#6a4a2a', '#b08a4a', '#1e1a18', '#8a3a20', '#a8a8a4'];
  const STEEL = '#c2c9d4', STEELD = '#7b8592', IVORY = '#f1ead6';
  let c = null;

  function hex(h) { if (h.charAt(0) !== '#') { const m = h.match(/[\d.]+/g) || [0, 0, 0]; return [+m[0], +m[1], +m[2]]; } h = h.replace('#', ''); if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2]; return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)]; }
  function mix(a, b, k) { const A = hex(a), B = hex(b); return 'rgb(' + Math.round(A[0] + (B[0] - A[0]) * k) + ',' + Math.round(A[1] + (B[1] - A[1]) * k) + ',' + Math.round(A[2] + (B[2] - A[2]) * k) + ')'; }
  const dk = function (col, k) { return mix(col, '#000000', k === undefined ? 0.3 : k); };
  const lt = function (col, k) { return mix(col, '#ffffff', k === undefined ? 0.3 : k); };
  function hash(s) { let h = 7; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return h; }

  function path(fn, fill, stroke, w, rule) {
    c.beginPath(); fn();
    if (fill) { c.fillStyle = fill; if (rule) c.fill(rule); else c.fill(); }
    if (stroke !== null) { c.strokeStyle = stroke || INK; c.lineWidth = w || 1.8; c.stroke(); }
  }
  function poly(pts, fill, stroke, w, open) { path(function () { c.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]); if (!open) c.closePath(); }, fill, stroke, w); }
  function circ(x, y, r, fill, stroke, w) { path(function () { c.arc(x, y, r, 0, TAU); }, fill, stroke, w); }
  function oval(x, y, rx, ry, fill, stroke, w, rot) { path(function () { c.ellipse(x, y, rx, ry, rot || 0, 0, TAU); }, fill, stroke, w); }
  function rr(x, y, w, h, r, fill, stroke, lw) { path(function () { c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }, fill, stroke, lw); }
  function line(pts, col, w) { poly(pts, null, col, w, true); }
  function grad(x0, y0, x1, y1, a, b) { const g = c.createLinearGradient(x0, y0, x1, y1); g.addColorStop(0, a); g.addColorStop(1, b); return g; }
  function glow(x, y, r, col, a) { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)'); const o = c.globalAlpha; c.globalAlpha = o * (a === undefined ? 1 : a); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); c.globalAlpha = o; }
  function star(x, y, r, col) { poly([x, y - r, x + r * 0.28, y - r * 0.28, x + r, y, x + r * 0.28, y + r * 0.28, x, y + r, x - r * 0.28, y + r * 0.28, x - r, y, x - r * 0.28, y - r * 0.28], col, null); }
  function flame(x, y, s, a, b) {
    path(function () { c.moveTo(x, y - 13 * s); c.bezierCurveTo(x + 8 * s, y - 5 * s, x + 8 * s, y + 4 * s, x, y + 6 * s); c.bezierCurveTo(x - 9 * s, y + 4 * s, x - 6 * s, y - 3 * s, x - 3 * s, y - 6 * s); c.bezierCurveTo(x - 2 * s, y - 3 * s, x, y - 4 * s, x, y - 13 * s); }, a, INK, 1.3);
    path(function () { c.moveTo(x + 0.5 * s, y - 5 * s); c.bezierCurveTo(x + 4 * s, y, x + 3 * s, y + 4 * s, x, y + 4.5 * s); c.bezierCurveTo(x - 4 * s, y + 3 * s, x - 2 * s, y - 1 * s, x + 0.5 * s, y - 5 * s); }, b, null);
  }
  // draw something on both sides of the face
  function both(fn) { fn(1); c.save(); c.translate(64, 0); c.scale(-1, 1); fn(-1); c.restore(); }

  // ------------------------------------------------------------------ what is carried, seen over the shoulder
  function staffTop(k, x, y) {
    const g = k.glow || '#ffffff';
    glow(x, y, 11, g, 0.75);
    switch (k.top) {
      case 'flame': flame(x, y + 3, 0.62, '#ff7a2a', '#ffe08a'); break;
      case 'skull': oval(x, y, 4.2, 4.6, IVORY, INK, 1.3); circ(x - 1.6, y - 0.4, 1.1, INK, null); circ(x + 1.6, y - 0.4, 1.1, INK, null); rr(x - 2, y + 3, 4, 2.6, 0.6, IVORY, INK, 1); break;
      case 'leaf': path(function () { c.moveTo(x, y + 6); c.quadraticCurveTo(x - 7, y - 1, x, y - 7); c.quadraticCurveTo(x + 7, y - 1, x, y + 6); }, '#7fd04a', INK, 1.3); line([x, y + 5, x, y - 5], '#2f6a22', 1); break;
      case 'ice': poly([x, y - 7, x + 3.4, y, x, y + 7, x - 3.4, y], '#e8faff', INK, 1.3); line([x, y - 5, x, y + 5], '#8fd0f0', 1); break;
      case 'rune': rr(x - 4, y - 5, 8, 10, 1.5, '#6a7480', INK, 1.3); line([x - 1.5, y - 3, x + 1.5, y, x - 1.5, y + 3], g, 1.4); break;
      case 'hourglass': poly([x - 3.6, y - 5.5, x + 3.6, y - 5.5, x, y, x + 3.6, y + 5.5, x - 3.6, y + 5.5, x, y], '#fff3c0', INK, 1.3); break;
      case 'sun': case 'star': star(x, y, 6.5, '#fff6c0'); circ(x, y, 2.6, g, INK, 1); break;
      case 'spark': poly([x + 1.5, y - 7, x - 3.5, y + 1, x, y + 1, x - 1.5, y + 7, x + 3.5, y - 1, x, y - 1], '#fffbe0', INK, 1.1); break;
      default: circ(x, y, 4.6, lt(g, 0.35), INK, 1.3); circ(x - 1.4, y - 1.4, 1.3, '#ffffff', null);
    }
  }
  function shaft(x0, y0, x1, y1, col) { line([x0, y0, x1, y1], INK, 4.2); line([x0, y0, x1, y1], col || '#8a6238', 2.2); }
  function weapon(k, P) {
    const w = k.weapon;
    switch (w) {
      case 'sword': case 'short': case 'great': case 'katana': {
        const top = w === 'great' ? 3 : w === 'short' ? 20 : 8, wd = w === 'great' ? 3.6 : 2.6;
        if (w === 'katana') path(function () { c.moveTo(52.4, 46); c.quadraticCurveTo(51, 24, 55.5, 5); c.quadraticCurveTo(57, 24, 56.4, 46); c.closePath(); }, grad(52, 0, 57, 0, '#f1f5fa', STEELD), INK, 1.5);
        else poly([54 - wd, 46, 54 - wd, top + 5, 54, top, 54 + wd, top + 5, 54 + wd, 46], grad(54 - wd, 0, 54 + wd, 0, '#eef2f7', STEELD), INK, 1.5);
        if (w !== 'katana') line([54, top + 5, 54, 44], 'rgba(60,70,84,0.55)', 1);
        rr(47.5, 45, 13, 3.2, 1, P.trim, INK, 1.4); rr(52.4, 48, 3.2, 9, 1, '#5a3d22', INK, 1.3);
        break;
      }
      case 'daggers': poly([51.6, 47, 51.6, 31, 54, 26, 56.4, 31, 56.4, 47], grad(51, 0, 57, 0, '#eef2f7', STEELD), INK, 1.4); rr(49.5, 46.5, 9, 2.8, 1, P.trim, INK, 1.2); break;
      case 'spear': case 'javelin': case 'lance':
        shaft(54, 62, 54, 12); poly([54, 1, 57.6, 10, 55.2, 14, 52.8, 14, 50.4, 10], grad(50, 0, 58, 0, '#eef2f7', STEELD), INK, 1.4);
        if (w === 'lance') poly([55.5, 15, 63, 18, 55.5, 22], P.cloth, INK, 1.2);
        break;
      case 'halberd':
        shaft(54, 62, 54, 9); poly([54, 0, 56.4, 7, 51.6, 7], '#e6ebf1', INK, 1.3);
        path(function () { c.moveTo(55.6, 9); c.quadraticCurveTo(64.5, 12, 62, 22); c.quadraticCurveTo(59, 17, 55.6, 19); c.closePath(); }, grad(55, 9, 63, 22, '#eef2f7', STEELD), INK, 1.4);
        poly([52.4, 11, 46, 13.5, 52.4, 16], STEELD, INK, 1.2);
        break;
      case 'axe': case 'axe2':
        shaft(54, 62, 54, 8);
        path(function () { c.moveTo(55.4, 9); c.quadraticCurveTo(65, 10, 63, 24); c.quadraticCurveTo(59, 19, 55.4, 21); c.closePath(); }, grad(55, 9, 64, 24, '#eef2f7', STEELD), INK, 1.4);
        if (w === 'axe2') path(function () { c.moveTo(52.6, 9); c.quadraticCurveTo(43, 10, 45, 24); c.quadraticCurveTo(49, 19, 52.6, 21); c.closePath(); }, grad(53, 9, 44, 24, '#eef2f7', STEELD), INK, 1.4);
        break;
      case 'hammer': shaft(54, 62, 54, 14); rr(45.5, 6, 17, 10.5, 2, grad(45, 6, 62, 17, '#dfe5ec', STEELD), INK, 1.5); line([49, 7, 49, 16], 'rgba(60,70,84,0.5)', 1); line([59, 7, 59, 16], 'rgba(60,70,84,0.5)', 1); break;
      case 'mace': shaft(54, 62, 54, 16); circ(54, 11, 5.6, grad(49, 6, 59, 16, '#dfe5ec', STEELD), INK, 1.5); poly([54, 2.5, 55.6, 6, 52.4, 6], STEEL, INK, 1); poly([62.5, 11, 59, 12.6, 59, 9.4], STEEL, INK, 1); poly([45.5, 11, 49, 12.6, 49, 9.4], STEEL, INK, 1); break;
      case 'club':
        path(function () { c.moveTo(52.4, 62); c.lineTo(50, 14); c.quadraticCurveTo(54, 4, 59, 12); c.lineTo(55.8, 62); c.closePath(); }, k.boneClub ? IVORY : grad(50, 0, 59, 0, '#9a7044', '#5e3d1e'), INK, 1.5);
        if (!k.boneClub) { circ(52.6, 16, 1.2, STEEL, INK, 0.8); circ(56.6, 21, 1.2, STEEL, INK, 0.8); circ(53.4, 26, 1.2, STEEL, INK, 0.8); }
        break;
      case 'bow':
        path(function () { c.moveTo(51, 6); c.quadraticCurveTo(64.5, 30, 51, 58); }, null, INK, 4.4); path(function () { c.moveTo(51, 6); c.quadraticCurveTo(64.5, 30, 51, 58); }, null, '#a06a34', 2.3);
        line([51, 6, 51, 58], '#e8e2d0', 0.9);
        break;
      case 'xbow':
        shaft(54, 62, 54, 12, '#7a5230');
        path(function () { c.moveTo(43, 22); c.quadraticCurveTo(54, 8, 65, 22); }, null, INK, 4.2); path(function () { c.moveTo(43, 22); c.quadraticCurveTo(54, 8, 65, 22); }, null, STEELD, 2.2);
        line([43.5, 22, 64.5, 22], '#e8e2d0', 0.9); poly([54, 5, 55.8, 10, 52.2, 10], '#eef2f7', INK, 1);
        break;
      case 'staff': shaft(54, 62, 54, 16, '#7a5230'); staffTop(k, 54, 11); break;
      case 'gun': shaft(54, 62, 54, 26, '#5e3d1e'); rr(52.2, 6, 3.6, 24, 1, grad(52, 0, 56, 0, '#aab2bd', '#4a505a'), INK, 1.4); rr(51.4, 5, 5.2, 3, 1, '#d9b04a', INK, 1); break;
      case 'lute': shaft(54.5, 44, 54.5, 12, '#8a5a2c'); rr(51.5, 4, 6, 9, 1.5, '#6a4222', INK, 1.3); circ(50.6, 6.5, 1, '#e8d8a0', INK, 0.7); circ(58.4, 6.5, 1, '#e8d8a0', INK, 0.7); oval(54.5, 50, 7, 9, '#c88a44', INK, 1.5); circ(54.5, 48.5, 2.4, '#3a2414', null); break;
      case 'bomb': circ(54, 44, 6.4, grad(48, 38, 60, 50, '#5a6170', '#22262e'), INK, 1.5); line([54, 38, 57, 33], '#b89868', 1.6); star(57.5, 32, 3.2, '#ffe08a'); break;
      case 'boulder': poly([44, 20, 50, 9, 60, 10, 63.5, 20, 58, 29, 48, 28], grad(44, 9, 63, 29, lt(k.rock || '#9aa0a8', 0.2), dk(k.rock || '#6a7078', 0.25)), INK, 1.5); line([50, 9, 53, 17, 60, 19], 'rgba(0,0,0,0.3)', 1); break;
      case 'sling': path(function () { c.moveTo(50, 48); c.quadraticCurveTo(62, 30, 56, 16); }, null, '#7a5a3a', 1.6); circ(56, 14, 3, '#9aa0a8', INK, 1.2); break;
    }
    // what is in the other hand
    if (k.off === 'banner') {
      shaft(10, 62, 10, 6, '#8a6238'); circ(10, 5, 2.2, '#f2c84a', INK, 1.2);
      path(function () { c.moveTo(11.2, 8); c.quadraticCurveTo(18, 6, 24, 9.5); c.lineTo(24, 23); c.quadraticCurveTo(18, 20, 11.2, 22); c.closePath(); }, P.cloth, INK, 1.4);
      line([13, 15, 22, 16], P.trim, 1.6);
    }
  }
  function shield(k, P) {
    if (k.off === 'round') { circ(9, 57, 12, grad(0, 46, 20, 66, lt(P.cloth, 0.15), dk(P.cloth, 0.25)), INK, 1.8); circ(9, 57, 9, null, P.trim, 1.3); circ(9, 57, 2.8, STEEL, INK, 1.2); }
    else if (k.off === 'kite') { path(function () { c.moveTo(-2, 44); c.lineTo(20, 44); c.quadraticCurveTo(21, 58, 9, 68); c.quadraticCurveTo(-3, 58, -2, 44); }, grad(0, 44, 20, 66, lt(P.cloth, 0.15), dk(P.cloth, 0.25)), INK, 1.8); line([9, 45, 9, 64], P.trim, 2); line([0, 52, 19, 52], P.trim, 2); }
    else if (k.off === 'tower') { rr(-3, 40, 23, 30, 3, grad(0, 40, 20, 66, lt(P.cloth, 0.2), dk(P.cloth, 0.25)), INK, 1.8); rr(0.5, 43.5, 16, 24, 2, null, P.trim, 1.3); circ(8.5, 54, 3, STEEL, INK, 1.2); }
    else if (k.off === 'book') { rr(2, 48, 15, 14, 1.5, '#7a3a2a', INK, 1.5); rr(4.5, 50.5, 10, 9, 0.5, null, '#f2c84a', 1); line([9.5, 52, 9.5, 58], '#f2c84a', 1.2); line([7, 54, 12, 54], '#f2c84a', 1.2); }
  }

  // ------------------------------------------------------------------ the bust: shoulders and what covers them
  function torso0(k, P) {
    const b = k.build || 1, sw = 23 * b, a = k.armor;
    const shape = function () { c.moveTo(32 - sw, 66); c.bezierCurveTo(32 - sw, 51, 32 - sw + 7, 46.5, 26, 44.5); c.lineTo(38, 44.5); c.bezierCurveTo(32 + sw - 7, 46.5, 32 + sw, 51, 32 + sw, 66); c.closePath(); };
    if (k.back === 'cloak' || k.back === 'cloakquiver') path(function () { c.moveTo(32 - sw - 3, 66); c.bezierCurveTo(32 - sw - 3, 46, 22, 40, 32, 40); c.bezierCurveTo(42, 40, 32 + sw + 3, 46, 32 + sw + 3, 66); c.closePath(); }, dk(P.cloth, 0.45), INK, 1.6);
    if (k.back === 'quiver' || k.back === 'cloakquiver') { rr(11, 30, 7, 20, 2, '#7a5230', INK, 1.4); line([12.5, 30, 11, 23], '#e8e2d0', 1.4); line([14.5, 30, 14.5, 22], '#e8e2d0', 1.4); line([16.5, 30, 18.5, 23.5], '#e8e2d0', 1.4); poly([9.5, 23, 11, 19.5, 12.5, 23], P.trim, null); poly([13, 22, 14.5, 18.5, 16, 22], P.trim, null); poly([17, 23.5, 19, 20, 20, 24], P.trim, null); }
    if (k.back === 'pack') rr(8, 40, 14, 18, 3, '#7a5a3a', INK, 1.5);
    const skin = P.skin;
    let base = P.cloth;
    if (a === 'bare' || a === 'sash') base = skin; else if (a === 'mail') base = '#9aa3ae'; else if (a === 'plate') base = STEEL; else if (a === 'bone') base = '#2a2630'; else if (a === 'leather') base = mix(P.cloth, '#6a4a2e', 0.35);
    path(shape, grad(0, 44, 0, 66, lt(base, 0.12), dk(base, 0.28)), INK, 1.9);
    c.save(); c.beginPath(); shape(); c.clip();
    switch (a) {
      case 'tunic': poly([25, 44, 32, 55, 39, 44, 42, 46, 32, 60, 22, 46], P.trim, INK, 1.1); line([32, 60, 32, 66], dk(P.cloth, 0.3), 1.2); break;
      case 'leather': line([14, 48, 44, 66], dk(base, 0.45), 4.4); line([14, 48, 44, 66], P.trim, 1); poly([25, 44, 32, 51, 39, 44, 41, 46.5, 32, 55, 23, 46.5], dk(base, 0.3), INK, 1.1); circ(33, 60, 1.5, '#d9b04a', INK, 0.8); break;
      case 'mail':
        c.fillStyle = 'rgba(40,46,56,0.45)'; for (let y = 47; y < 66; y += 2.6) for (let x = 8 + ((y * 10 | 0) % 2 ? 1.3 : 0); x < 58; x += 2.6) c.fillRect(x, y, 1.1, 1.1);
        path(function () { c.moveTo(24, 44); c.lineTo(40, 44); c.lineTo(42, 66); c.lineTo(22, 66); c.closePath(); }, grad(0, 44, 0, 66, P.cloth, dk(P.cloth, 0.25)), INK, 1.4);
        line([24.5, 46.5, 32, 52, 39.5, 46.5], P.trim, 1.6);
        break;
      case 'plate':
        both(function () { path(function () { c.arc(13, 54, 11.5, Math.PI, TAU); c.lineTo(24.5, 66); c.lineTo(1.5, 66); c.closePath(); }, grad(2, 43, 24, 64, '#eef2f7', STEELD), INK, 1.6); path(function () { c.arc(13, 54, 8, Math.PI * 1.1, Math.PI * 1.9); }, null, P.trim, 1.3); });
        path(function () { c.moveTo(24, 44); c.lineTo(40, 44); c.lineTo(43, 66); c.lineTo(21, 66); c.closePath(); }, grad(0, 44, 0, 66, lt(P.cloth, 0.1), dk(P.cloth, 0.3)), INK, 1.4);
        rr(24, 42.5, 16, 5.5, 2, grad(24, 0, 40, 0, '#eef2f7', STEELD), INK, 1.4);
        break;
      case 'robe':
        poly([23, 44, 32, 62, 41, 44, 46, 47, 32, 70, 18, 47], dk(P.cloth, 0.3), INK, 1.2);
        line([20.5, 47, 32, 66, 43.5, 47], P.trim, 1.5);
        circ(32, 51, 2.3, P.trim, INK, 1);
        break;
      case 'bare':
        line([27, 49, 31, 50.5], dk(skin, 0.3), 1.2); line([37, 49, 33, 50.5], dk(skin, 0.3), 1.2);
        if (k.paint) { line([10, 54, 22, 50], k.paint, 2.2); line([54, 54, 42, 50], k.paint, 2.2); line([12, 60, 23, 56], k.paint, 2.2); line([52, 60, 41, 56], k.paint, 2.2); }
        line([12, 46, 46, 66], dk(P.cloth, 0.2), 4); line([12, 46, 46, 66], P.trim, 0.9);
        break;
      case 'sash': path(function () { c.moveTo(8, 46); c.lineTo(24, 44); c.lineTo(58, 66); c.lineTo(30, 66); c.closePath(); }, grad(8, 44, 58, 66, lt(P.cloth, 0.1), dk(P.cloth, 0.25)), INK, 1.4); line([14, 47.5, 46, 66], P.trim, 1.2); line([28, 50, 31, 51.5], dk(skin, 0.3), 1.2); break;
      case 'fur':
        path(function () { c.moveTo(6, 56); const pts = [10, 48, 14, 53, 18, 45.5, 22, 51, 26, 44.5, 29, 50.5, 32, 46, 35, 50.5, 38, 44.5, 42, 51, 46, 45.5, 50, 53, 54, 48, 58, 56]; for (let i = 0; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]); c.lineTo(58, 60); c.quadraticCurveTo(32, 54, 6, 60); c.closePath(); }, lt(P.trim, 0.1), INK, 1.4);
        break;
      case 'bone':
        line([32, 46, 32, 66], IVORY, 3.4); for (let i = 0; i < 4; i++) { const y = 50 + i * 4.4; path(function () { c.moveTo(32, y); c.quadraticCurveTo(22, y - 2.5, 16 - i, y + 2.5); }, null, IVORY, 2.2); path(function () { c.moveTo(32, y); c.quadraticCurveTo(42, y - 2.5, 48 + i, y + 2.5); }, null, IVORY, 2.2); }
        both(function () { circ(13, 49.5, 4.6, IVORY, INK, 1.3); });
        break;
    }
    c.restore();
    path(shape, null, INK, 1.9);
    if (k.spikes) both(function () { poly([6, 50, 9, 39, 13, 48], k.spikes, INK, 1.2); poly([14, 47, 18.5, 38, 21, 46], k.spikes, INK, 1.2); });
  }

  // ------------------------------------------------------------------ the head
  function face0(k, P, hooded) {
    const hy = 29, rx = hooded ? 9.2 : 10.6, ry = hooded ? 11.6 : 12.6, skin = P.skin, sd = dk(skin, 0.28);
    if (k.head === 'skull') {
      rr(27.5, 38, 9, 8, 2, '#cfcdb8', INK, 1.5);
      path(function () { c.moveTo(21, 28); c.quadraticCurveTo(21, 15, 32, 15); c.quadraticCurveTo(43, 15, 43, 28); c.quadraticCurveTo(43, 35, 39.5, 37); c.lineTo(39.5, 43.5); c.lineTo(24.5, 43.5); c.lineTo(24.5, 37); c.quadraticCurveTo(21, 35, 21, 28); }, grad(21, 15, 43, 44, '#f6f4e4', '#c8c6b0'), INK, 1.8);
      both(function () { oval(27.2, 29, 3.5, 3.9, '#17141c', INK, 1.1); });
      if (k.eyes) both(function () { glow(27.2, 29, 6, k.eyes, 0.9); circ(27.2, 29, 1.5, lt(k.eyes, 0.5), null); });
      poly([32, 32.5, 33.8, 36.5, 30.2, 36.5], '#17141c', null);
      line([25, 39.6, 39, 39.6], INK, 1.1); for (let x = 27; x <= 37; x += 2.5) line([x, 37.6, x, 43], INK, 0.9);
      return;
    }
    rr(27.3, 37, 9.4, 10, 2.5, sd, INK, 1.6);                                   // neck
    if (k.ears) both(function () { poly([22.5, 25, 9.5, 19.5, 22, 33], skin, INK, 1.5); poly([21, 26.5, 14, 23, 21, 30.5], sd, null); });
    else if (!hooded) both(function () { oval(21.2, 30, 2.3, 3.4, skin, INK, 1.4); });
    oval(32, hy, rx, ry, grad(22, 16, 42, 42, lt(skin, 0.12), dk(skin, 0.12)), INK, 1.8);
    if (hooded || k.dark) oval(32, hy - 3.5, rx - 0.9, ry - 4.4, 'rgba(10,8,16,' + (k.dark ? 0.5 : 0.3) + ')', null);
    if (k.paint && k.armor === 'bare') { line([23.5, 31, 28, 35.5], k.paint, 1.8); line([40.5, 31, 36, 35.5], k.paint, 1.8); line([32, 17.5, 32, 22.5], k.paint, 1.8); }
    // eyes
    if (k.eyes) both(function () { glow(27.6, hy - 1, 5.5, k.eyes, 0.9); oval(27.6, hy - 1, 2.3, 1.4, lt(k.eyes, 0.55), INK, 0.8); });
    else both(function () { oval(27.6, hy - 0.6, 2.3, 1.6, '#fbf8f0', INK, 0.9); circ(27.9, hy - 0.5, 1.05, '#1e1a22', null); });
    const foe = P.foe, browCol = dk(P.hair, 0.25);
    both(function () { line(foe ? [24.6, hy - 5, 30.2, hy - 3] : [24.8, hy - 3.9, 30.2, hy - 4], browCol, 1.5); });
    line([32, hy + 0.5, 30.9, hy + 4.4, 32.8, hy + 4.9], sd, 1.2);
    if (k.beard || k.head === 'dwarf') {
      const long = k.head === 'dwarf' ? 12 : 0;
      path(function () { c.moveTo(21.4, hy + 1); c.quadraticCurveTo(21.5, hy + 15 + long * 0.6, 32, hy + 19 + long); c.quadraticCurveTo(42.5, hy + 15 + long * 0.6, 42.6, hy + 1); c.quadraticCurveTo(39, hy + 6.2, 32, hy + 5.6); c.quadraticCurveTo(25, hy + 6.2, 21.4, hy + 1); }, P.hair, INK, 1.5);
      line([28.6, hy + 8.6, 35.4, hy + 8.6], dk(P.hair, 0.5), 1.3);
      line([27, hy + 11, 27.5, hy + 16 + long * 0.7], dk(P.hair, 0.3), 1); line([32, hy + 11, 32, hy + 17 + long * 0.9], dk(P.hair, 0.3), 1); line([37, hy + 11, 36.5, hy + 16 + long * 0.7], dk(P.hair, 0.3), 1);
      if (long) { rr(30, hy + 24, 4, 2.6, 0.8, P.trim, INK, 0.8); }
    } else path(function () { c.moveTo(28.4, hy + 8.3 + (foe ? 0.7 : 0)); c.quadraticCurveTo(32, hy + (foe ? 7.2 : 9.3), 35.6, hy + 8.3 + (foe ? 0.7 : 0)); }, null, dk(skin, 0.5), 1.3);
    if (k.tusks) both(function () { poly([26.2, hy + 9.6, 26.9, hy + 4.2, 29.2, hy + 9], IVORY, INK, 1); });
  }
  function horns(k, P, y0) {
    const h = k.horns === true ? 1 : (k.horns || 1), col = k.hornCol || IVORY;
    both(function () { path(function () { c.moveTo(24.5, y0 + 3); c.quadraticCurveTo(13 - 2.5 * h, y0 + 1, 14.5 - 1.5 * h, y0 - 8 - 5 * h); c.quadraticCurveTo(19.5, y0 - 3, 28, y0); c.closePath(); }, grad(12, y0 - 14, 26, y0 + 2, lt(col, 0.2), dk(col, 0.3)), INK, 1.5); });
  }
  function hoodBack(P, col) { path(function () { c.moveTo(15.5, 50); c.bezierCurveTo(10, 20, 21, 6.5, 32, 6.5); c.bezierCurveTo(43, 6.5, 54, 20, 48.5, 50); c.closePath(); }, dk(col, 0.5), INK, 1.8); }
  function hoodFront0(P, col) {
    path(function () { c.moveTo(15.5, 50); c.bezierCurveTo(10, 20, 21, 6.5, 32, 6.5); c.bezierCurveTo(43, 6.5, 54, 20, 48.5, 50); c.quadraticCurveTo(32, 44, 15.5, 50); c.closePath(); c.moveTo(41.6, 30.5); c.ellipse(32, 30.5, 9.6, 12, 0, 0, TAU, true); }, grad(14, 8, 50, 50, lt(col, 0.1), dk(col, 0.22)), null, 0, 'evenodd');
    path(function () { c.moveTo(15.5, 50); c.bezierCurveTo(10, 20, 21, 6.5, 32, 6.5); c.bezierCurveTo(43, 6.5, 54, 20, 48.5, 50); }, null, INK, 1.8);
    oval(32, 30.5, 9.6, 12, null, INK, 1.4);
    path(function () { c.moveTo(23.5, 15); c.quadraticCurveTo(32, 9.5, 40.5, 15); }, null, lt(col, 0.3), 1.2);
  }
  function dome(top, col) { path(function () { c.moveTo(20.4, 25); c.quadraticCurveTo(19.5, top, 32, top); c.quadraticCurveTo(44.5, top, 43.6, 25); c.quadraticCurveTo(32, 19.5, 20.4, 25); }, col, INK, 1.7); }
  function headgear0(k, P) {
    const hair = P.hair, hd = dk(hair, 0.25), st = grad(20, 8, 44, 30, '#eef2f7', STEELD);
    const hairTop = function () { path(function () { c.moveTo(20.6, 30); c.quadraticCurveTo(18.5, 13.5, 32, 14); c.quadraticCurveTo(45.5, 13.5, 43.4, 30); c.quadraticCurveTo(42, 22.5, 36.5, 20.5); c.quadraticCurveTo(30, 23.5, 24.2, 20.8); c.quadraticCurveTo(22, 24, 20.6, 30); }, hair, INK, 1.6); line([27, 16.5, 29.5, 20.6], hd, 1); line([35, 15.5, 34, 20], hd, 1); };
    switch (k.head) {
      case 'hair': hairTop(); break;
      case 'wild': poly([19.5, 35, 14.5, 25, 20, 23, 15.5, 13, 23, 15.5, 24, 6.5, 30, 12.5, 34, 4.5, 37.5, 12.5, 43.5, 7.5, 42.5, 16, 49.5, 14, 45.5, 23.5, 50, 27.5, 44.5, 35, 43, 24, 36.5, 20.2, 30, 22.6, 24, 20.4, 21.4, 25], hair, INK, 1.5); break;
      case 'topknot': hairTop(); circ(32, 10, 4.4, hair, INK, 1.5); rr(29.4, 12.6, 5.2, 2.4, 0.8, P.trim, INK, 0.9); break;
      case 'tonsure': both(function () { path(function () { c.moveTo(20.8, 31); c.quadraticCurveTo(18.2, 21, 24.5, 17.2); c.quadraticCurveTo(23.5, 23, 22.6, 31); c.closePath(); }, hair, INK, 1.4); }); path(function () { c.arc(32, 26, 10.2, Math.PI * 1.25, Math.PI * 1.75); }, null, hair, 2.2); break;
      case 'bald': break;
      case 'cap': dome(11.5, grad(20, 10, 44, 26, lt(P.cloth, 0.05), dk(P.cloth, 0.35))); path(function () { c.moveTo(20.4, 25); c.quadraticCurveTo(32, 19.5, 43.6, 25); }, null, P.trim, 1.4); break;
      case 'feather':
        path(function () { c.moveTo(41, 15); c.quadraticCurveTo(46, 0, 58, 2); c.quadraticCurveTo(53, 12, 43.5, 19); c.closePath(); }, P.trim, INK, 1.4); line([42.5, 17, 55, 4], dk(P.trim, 0.35), 0.9);
        path(function () { c.moveTo(18.5, 23.5); c.quadraticCurveTo(17, 8.5, 33, 9.5); c.quadraticCurveTo(48, 10.5, 45.6, 22); c.quadraticCurveTo(32, 18.5, 18.5, 23.5); }, grad(18, 9, 46, 24, lt(P.cloth, 0.1), dk(P.cloth, 0.3)), INK, 1.7);
        circ(42, 16.5, 1.8, '#f2c84a', INK, 0.9);
        break;
      case 'kettle': path(function () { c.moveTo(22, 21.5); c.quadraticCurveTo(22, 7.5, 32, 7.5); c.quadraticCurveTo(42, 7.5, 42, 21.5); c.closePath(); }, st, INK, 1.7); oval(32, 21.8, 16.5, 4.2, grad(15, 18, 49, 26, '#dfe5ec', '#6c7684'), INK, 1.7); line([32, 8, 32, 18], 'rgba(60,70,84,0.5)', 1); break;
      case 'coif':
        path(function () { c.ellipse(32, 29.5, 14, 16.5, 0, 0, TAU); c.moveTo(40.8, 31); c.ellipse(32, 31, 8.8, 10.6, 0, 0, TAU, true); }, grad(18, 13, 46, 46, '#b9c1cc', '#6c7684'), null, 0, 'evenodd');
        c.fillStyle = 'rgba(40,46,56,0.5)'; for (let a = 0; a < 28; a++) { const an = a / 28 * TAU; c.fillRect(32 + Math.cos(an) * 11.5 - 0.6, 30 + Math.sin(an) * 13.6 - 0.6, 1.2, 1.2); }
        oval(32, 29.5, 14, 16.5, null, INK, 1.7); oval(32, 31, 8.8, 10.6, null, INK, 1.3);
        break;
      case 'helm': case 'horned': case 'dwarf':
        if (k.head === 'horned') horns({ horns: 1.2, hornCol: k.hornCol || IVORY }, P, 15);
        path(function () { c.moveTo(19.6, 33); c.lineTo(19.6, 22); c.quadraticCurveTo(19.6, 8.5, 32, 8.5); c.quadraticCurveTo(44.4, 8.5, 44.4, 22); c.lineTo(44.4, 33); c.lineTo(41.4, 33); c.lineTo(41.4, 24); c.quadraticCurveTo(32, 20.5, 22.6, 24); c.lineTo(22.6, 33); c.closePath(); }, st, INK, 1.7);
        rr(30.5, 21, 3, 11.5, 1, grad(30, 0, 34, 0, '#eef2f7', STEELD), INK, 1.3);
        path(function () { c.moveTo(20, 21.5); c.quadraticCurveTo(32, 16.5, 44, 21.5); }, null, P.trim, 1.8);
        line([32, 9, 32, 18.5], 'rgba(60,70,84,0.55)', 1.2);
        break;
      case 'great':
        path(function () { c.moveTo(19.4, 41); c.lineTo(19.4, 21); c.quadraticCurveTo(19.4, 8.5, 32, 8.5); c.quadraticCurveTo(44.6, 8.5, 44.6, 21); c.lineTo(44.6, 41); c.quadraticCurveTo(32, 46.5, 19.4, 41); }, st, INK, 1.8);
        rr(22.4, 25, 19.2, 3, 1, '#14121a', null);
        if (k.eyes) both(function () { glow(27, 26.5, 5, k.eyes, 1); rr(25, 25.7, 4, 1.6, 0.8, lt(k.eyes, 0.5), null); });
        rr(30.9, 10, 2.2, 34, 0.8, P.trim, INK, 1); rr(21, 20.6, 22, 2.2, 0.8, P.trim, INK, 1);
        both(function () { circ(25, 33, 0.8, '#3a4048', null); circ(27.6, 36, 0.8, '#3a4048', null); circ(25, 38.6, 0.8, '#3a4048', null); });
        break;
      case 'hat':
        both(function () { path(function () { c.moveTo(21, 30.5); c.quadraticCurveTo(19.5, 24, 22.5, 20.5); c.lineTo(24, 24); c.closePath(); }, hair, INK, 1.2); });
        path(function () { c.moveTo(20.5, 19.5); c.lineTo(28.5, 3.5); c.quadraticCurveTo(36, -4.5, 46, 2.5); c.quadraticCurveTo(39, 2.5, 43.5, 19.5); c.closePath(); }, grad(20, 0, 46, 20, lt(P.cloth, 0.12), dk(P.cloth, 0.3)), INK, 1.7);
        path(function () { c.moveTo(22, 16.4); c.quadraticCurveTo(32, 13.4, 42.6, 16.4); c.lineTo(43.5, 19.8); c.quadraticCurveTo(32, 17, 20.5, 19.8); c.closePath(); }, P.trim, INK, 1.1);
        oval(32, 20.6, 18, 4.2, grad(14, 17, 50, 25, lt(P.cloth, 0.05), dk(P.cloth, 0.35)), INK, 1.7);
        break;
      case 'goggles':
        dome(11.5, grad(20, 10, 44, 26, '#8a5e36', '#4e3018'));
        line([21, 28.5, 43, 28.5], '#3a2414', 2.2);
        both(function () { circ(27.4, 28.4, 4.3, '#d9b04a', INK, 1.3); circ(27.4, 28.4, 2.8, '#9adcf0', INK, 0.9); line([26, 27, 27.4, 26.4], '#ffffff', 0.9); });
        break;
      case 'tricorn':
        path(function () { c.moveTo(22.5, 18); c.quadraticCurveTo(32, 5.5, 41.5, 18); c.closePath(); }, '#2a2a34', INK, 1.6);
        path(function () { c.moveTo(11.5, 17.5); c.quadraticCurveTo(32, 27.5, 52.5, 17.5); c.quadraticCurveTo(44, 13.5, 40, 16.5); c.quadraticCurveTo(32, 12.5, 24, 16.5); c.quadraticCurveTo(20, 13.5, 11.5, 17.5); }, grad(12, 12, 52, 26, '#3c3c4a', '#1e1e28'), INK, 1.7);
        path(function () { c.moveTo(13.5, 18.4); c.quadraticCurveTo(32, 26.5, 50.5, 18.4); }, null, P.trim, 1.1);
        break;
      case 'circlet':
        both(function () { path(function () { c.moveTo(22.5, 18); c.quadraticCurveTo(15, 28, 17.5, 47); c.lineTo(23.5, 46); c.quadraticCurveTo(20.5, 32, 24, 21); c.closePath(); }, hair, INK, 1.5); });
        hairTop();
        path(function () { c.moveTo(21.4, 22.5); c.quadraticCurveTo(32, 18, 42.6, 22.5); }, null, INK, 3.2); path(function () { c.moveTo(21.4, 22.5); c.quadraticCurveTo(32, 18, 42.6, 22.5); }, null, '#f2c84a', 1.7);
        poly([32, 17.6, 34, 20.2, 32, 22.8, 30, 20.2], lt(P.cloth, 0.4), INK, 0.9);
        break;
      case 'antler':
        both(function () { line([25.5, 15, 20, 8, 15, 2], INK, 3.6); line([20, 8, 13.5, 9.5], INK, 3.2); line([22.6, 11.6, 24.5, 4.5], INK, 3.2); line([25.5, 15, 20, 8, 15, 2], '#c8a86a', 1.8); line([20, 8, 13.5, 9.5], '#c8a86a', 1.6); line([22.6, 11.6, 24.5, 4.5], '#c8a86a', 1.6); });
        hairTop();
        break;
    }
  }

  function human(k, P, o) {
    o = o || {};
    const hooded = k.head === 'hood' || k.head === 'mask';
    P.skin = k.skin || SKIN[P.h % SKIN.length]; P.hair = k.hair || HAIR[(P.h >>> 3) % HAIR.length];
    if (k.glow && !o.noGlow) glow(32, 30, 30, k.glow, 0.3);
    if (k.halo) { oval(32, 9, 13, 4, null, 'rgba(255,240,160,0.55)', 4.4); oval(32, 9, 13, 4, null, '#fff3b0', 1.6); }
    weapon(k, P);
    if (hooded) hoodBack(P, P.cloth);
    torso(k, P);
    if (k.horns && k.head !== 'skull' && !hooded) horns(k, P, 17);
    face(k, P, hooded);
    if (k.head === 'mask') path(function () { c.moveTo(22.6, 31.5); c.quadraticCurveTo(32, 28.5, 41.4, 31.5); c.quadraticCurveTo(41, 42, 32, 43); c.quadraticCurveTo(23, 42, 22.6, 31.5); }, dk(P.cloth, 0.35), INK, 1.3);
    if (hooded) { hoodFront(P, P.cloth); if (k.horns) horns(k, P, 11); }
    else headgear(k, P);
    if (k.head === 'skull' && k.horns) horns(k, P, 17);
    if (k.crown) { poly([22, 17.5, 22, 8.5, 26, 13, 29, 6.5, 32, 12.5, 35, 6.5, 38, 13, 42, 8.5, 42, 17.5], grad(22, 6, 42, 18, '#ffe680', '#c98a14'), INK, 1.4); circ(32, 14.6, 1.5, '#e0463c', INK, 0.8); }
    shield(k, P);
  }

  // ------------------------------------------------------------------ wings, for whatever has them
  function wings(k, P) {
    const cols = (k.wings && k.wings.cols) || [dk(P.cloth, 0.2), P.trim], bat = k.wings && k.wings.bat;
    both(function () {
      if (bat) {
        path(function () { c.moveTo(24, 40); c.lineTo(6, 6); c.quadraticCurveTo(5, 20, 0.5, 26); c.quadraticCurveTo(6, 30, 4, 40); c.quadraticCurveTo(10, 42, 10, 52); c.quadraticCurveTo(18, 48, 24, 54); c.closePath(); }, grad(0, 6, 24, 54, cols[0], cols[1]), INK, 1.6);
        line([24, 40, 6, 6], INK, 2.6); line([23, 41, 2, 26], dk(cols[1], 0.3), 1); line([23, 42, 5, 40], dk(cols[1], 0.3), 1); line([23, 44, 10.5, 51], dk(cols[1], 0.3), 1);
      } else {
        path(function () { c.moveTo(25, 40); c.quadraticCurveTo(14, 16, 3, 5); c.quadraticCurveTo(4, 16, 1, 21); c.quadraticCurveTo(5, 25, 2, 32); c.quadraticCurveTo(7, 35, 5, 43); c.quadraticCurveTo(12, 44, 12, 53); c.quadraticCurveTo(19, 48, 25, 54); c.closePath(); }, grad(0, 5, 26, 54, lt(cols[1], 0.2), cols[0]), INK, 1.6);
        line([22, 40, 7, 15], 'rgba(0,0,0,0.25)', 1); line([21, 43, 4.5, 26], 'rgba(0,0,0,0.25)', 1); line([21, 46, 6.5, 37], 'rgba(0,0,0,0.25)', 1); line([21.5, 49, 12, 47], 'rgba(0,0,0,0.25)', 1);
      }
    });
  }

  // ------------------------------------------------------------------ beasts and stranger things
  const eyeSlit = function (x, y, col, r) { oval(x, y, r || 3, (r || 3) * 0.7, col, INK, 1); oval(x, y, 0.8, (r || 3) * 0.62, '#14121a', null); };
  const BEAST = {
    canine: function (k, P) {
      const col = P.cloth, d = dk(col, 0.4), big = k.big ? 1.06 : 1, eye = k.eye || '#f0b83a';
      oval(32, 68, 26, 16, d, INK, 1.8);
      if (k.custom === 'hound') { rr(18, 53, 28, 6, 2, P.trim, INK, 1.4); circ(32, 59.5, 2.4, '#d9b04a', INK, 1); }
      c.save(); c.translate(32, 32); c.scale(big, big); c.translate(-32, -32);
      both(function () { poly([17.5, 25, 14, 4.5, 28, 15.5], col, INK, 1.7); poly([18.5, 20, 17, 10, 24.5, 16.5], dk(col, 0.5), null); poly([16.5, 30, 10.5, 36, 18.5, 39], col, INK, 1.5); });
      path(function () { c.moveTo(17, 25); c.quadraticCurveTo(16, 12, 32, 12); c.quadraticCurveTo(48, 12, 47, 25); c.quadraticCurveTo(48, 38, 40, 44); c.lineTo(38, 54); c.quadraticCurveTo(32, 58.5, 26, 54); c.lineTo(24, 44); c.quadraticCurveTo(16, 38, 17, 25); }, grad(16, 12, 48, 56, lt(col, 0.12), dk(col, 0.18)), INK, 1.8);
      path(function () { c.moveTo(25.6, 41); c.quadraticCurveTo(32, 32.5, 38.4, 41); c.lineTo(37.2, 53); c.quadraticCurveTo(32, 56.5, 26.8, 53); c.closePath(); }, lt(col, 0.3), null);
      line([32, 16, 32, 30], d, 1.2);
      both(function () { path(function () { c.moveTo(21.5, 26.5); c.quadraticCurveTo(26, 24, 30, 29.5); c.quadraticCurveTo(25.5, 31.5, 21.5, 26.5); }, eye, INK, 1.2); circ(26, 28, 1.3, '#14121a', null); line([20.5, 23.6, 30, 26.5], d, 1.6); });
      if (k.flame || k.eye) both(function () { glow(26, 28, 6, eye, 0.6); });
      oval(32, 50.2, 3.4, 2.3, '#17141c', INK, 1); line([32, 52.5, 32, 55.5], INK, 1.1);
      both(function () { poly([27.6, 54, 28.6, 58.6, 30.2, 54.8], '#ffffff', INK, 0.9); });
      c.restore();
      if (k.flame) { flame(22, 13, 0.8, '#ff7a2a', '#ffe08a'); flame(32, 9, 1, '#ff7a2a', '#ffe08a'); flame(42, 13, 0.8, '#ff7a2a', '#ffe08a'); }
    },
    boar: function (k, P) {
      const col = P.cloth, d = dk(col, 0.4);
      oval(32, 68, 27, 17, d, INK, 1.8);
      poly([18, 16, 21, 5, 25, 13, 28.5, 3, 32, 12, 35.5, 3, 39, 13, 43, 5, 46, 16], dk(col, 0.55), INK, 1.4);
      both(function () { poly([18, 24, 9.5, 15, 22.5, 16.5], col, INK, 1.6); });
      path(function () { c.moveTo(16.5, 27); c.quadraticCurveTo(16, 12.5, 32, 12.5); c.quadraticCurveTo(48, 12.5, 47.5, 27); c.quadraticCurveTo(47, 43, 41, 50); c.quadraticCurveTo(32, 58, 23, 50); c.quadraticCurveTo(17, 43, 16.5, 27); }, grad(16, 12, 48, 56, lt(col, 0.14), dk(col, 0.15)), INK, 1.8);
      both(function () { circ(25, 27, 2, '#f0d27a', INK, 1); circ(25.2, 27.1, 0.9, '#14121a', null); line([21.5, 23, 28.5, 24.8], d, 1.6); });
      both(function () { path(function () { c.moveTo(24.5, 48); c.quadraticCurveTo(15, 47, 16.5, 34.5); c.quadraticCurveTo(20.5, 41, 27, 44); c.closePath(); }, IVORY, INK, 1.4); });
      oval(32, 44.5, 8.6, 6.4, lt(col, 0.28), INK, 1.6); both(function () { oval(28.6, 44.5, 1.6, 2.3, '#17141c', null); });
    },
    ox: function (k, P) {
      BEAST.bear(k, P);
      both(function () { path(function () { c.moveTo(17, 20); c.quadraticCurveTo(4, 18, 6, 4); c.quadraticCurveTo(11, 12, 21, 14); c.closePath(); }, IVORY, INK, 1.5); });
      circ(32, 40, 2.6, null, '#d8b84a', 1.6);
    },
    mammoth: function (k, P) {
      const col = P.cloth, d = dk(col, 0.4);
      oval(32, 68, 29, 19, d, INK, 1.8);
      both(function () { oval(13.5, 28, 9, 13, dk(col, 0.2), INK, 1.7); });
      oval(32, 28, 16, 18, grad(14, 10, 50, 46, lt(col, 0.14), dk(col, 0.15)), INK, 1.8);
      poly([22, 12, 26, 5, 30, 11, 34, 5, 38, 11, 42, 12], dk(col, 0.5), INK, 1.3);
      both(function () { circ(25, 26.5, 1.9, '#17141c', null); circ(24.6, 26, 0.6, '#ffffff', null); });
      both(function () { path(function () { c.moveTo(25, 40); c.quadraticCurveTo(12, 50, 15, 61); c.quadraticCurveTo(21, 52, 29, 45); c.closePath(); }, IVORY, INK, 1.5); });
      path(function () { c.moveTo(27, 34); c.quadraticCurveTo(26, 52, 31, 62); c.lineTo(36, 62); c.quadraticCurveTo(38, 50, 37, 34); c.closePath(); }, lt(col, 0.12), INK, 1.6);
      line([29, 44, 35.5, 44], d, 1); line([29.5, 50, 36, 50], d, 1); line([30.5, 56, 36, 56], d, 1);
    },
    bear: function (k, P) {
      const col = P.cloth, d = dk(col, 0.4);
      oval(32, 68, 29, 19, d, INK, 1.8);
      both(function () { circ(17.5, 16.5, 6.4, col, INK, 1.7); circ(17.5, 16.5, 3.2, d, null); });
      oval(32, 32, 19, 18, grad(14, 14, 50, 50, lt(col, 0.14), dk(col, 0.15)), INK, 1.8);
      oval(32, 41, 9.4, 8, lt(col, 0.32), INK, 1.5);
      both(function () { circ(24.8, 28.5, 1.9, '#17141c', null); circ(24.4, 28, 0.6, '#ffffff', null); line([21.5, 25, 27.5, 24.8], d, 1.5); });
      oval(32, 37.2, 3.6, 2.5, '#17141c', INK, 1); line([32, 39.5, 32, 43], INK, 1.2);
      path(function () { c.moveTo(27.5, 44.5); c.quadraticCurveTo(32, 47.5, 36.5, 44.5); }, null, INK, 1.2);
      both(function () { poly([29.2, 45.4, 29.8, 48.4, 31, 45.9], '#ffffff', INK, 0.8); });
    },
    tiger: function (k, P) {                          // the bear's broad face in a striped coat
      BEAST.bear(k, P);
      const st = P.trim || '#1c1410';
      line([32, 15, 32, 22], st, 2); line([27, 16.5, 28.5, 22], st, 1.8); line([37, 16.5, 35.5, 22], st, 1.8);
      both(function () { line([14, 30, 20, 31.5], st, 1.8); line([14.5, 36, 20, 36], st, 1.8); line([17, 42, 21.5, 40.5], st, 1.6); });
    },
    spider: function (k, P) {
      const col = P.cloth, sp = k.sp || {}, ab = sp.abd || 1;
      both(function () { for (let i = 0; i < 4; i++) { const y = 26 + i * 6; line([24, y + 4, 12 - i, y - 10 + i * 3, 2.5 + i, y + 6 + i * 4], INK, 3.4); line([24, y + 4, 12 - i, y - 10 + i * 3, 2.5 + i, y + 6 + i * 4], dk(col, 0.15), 1.7); } });
      oval(32, 20, 15 * ab, 13 * ab, grad(18, 6, 46, 34, lt(col, 0.1), dk(col, 0.35)), INK, 1.8);
      if (sp.mark === 'stripe') { line([24, 13, 40, 13], P.trim, 2.2); line([22.5, 19, 41.5, 19], P.trim, 2.2); }
      else if (sp.mark === 'web') { line([32, 8, 32, 30], P.trim, 1); line([20, 19, 44, 19], P.trim, 1); oval(32, 19, 6, 5, null, P.trim, 1); }
      else if (sp.mark === 'eggs') { circ(25, 14, 2.4, P.trim, INK, 0.9); circ(38, 13, 2.8, P.trim, INK, 0.9); circ(32, 9.5, 2.2, P.trim, INK, 0.9); circ(31, 18, 2.4, P.trim, INK, 0.9); }
      else if (sp.mark === 'crown') poly([23.5, 9, 23.5, 0.5, 27.5, 5, 32, -1, 36.5, 5, 40.5, 0.5, 40.5, 9], grad(23, 0, 41, 9, '#ffe680', '#c98a14'), INK, 1.3);
      oval(32, 40, 15, 13, grad(17, 27, 47, 53, lt(col, 0.18), dk(col, 0.25)), INK, 1.8);
      const e = P.trim;
      both(function () { glow(26.4, 37.5, 6, e, 0.5); circ(26.4, 37.5, 3.3, e, INK, 1); circ(26.9, 37, 1.1, '#ffffff', null); circ(20.6, 34.5, 1.7, e, INK, 0.8); circ(23.4, 31, 1.5, e, INK, 0.8); circ(28.6, 30.6, 1.3, e, INK, 0.8); });
      const f = sp.fang || 1;
      both(function () { path(function () { c.moveTo(26, 46.5); c.quadraticCurveTo(23.5, 53 + 3 * f, 30, 56 + 4 * f); c.quadraticCurveTo(29, 51, 31, 47.5); c.closePath(); }, IVORY, INK, 1.3); });
    },
    toad: function (k, P) {
      const col = P.cloth;
      oval(32, 62, 30, 14, dk(col, 0.35), INK, 1.8);
      both(function () { circ(19.5, 21.5, 8.4, col, INK, 1.8); eyeSlit(19.5, 21, '#f0d840', 5); });
      path(function () { c.moveTo(6, 42); c.quadraticCurveTo(7, 24, 32, 24); c.quadraticCurveTo(57, 24, 58, 42); c.quadraticCurveTo(54, 58, 32, 58); c.quadraticCurveTo(10, 58, 6, 42); }, grad(6, 24, 58, 58, lt(col, 0.15), dk(col, 0.18)), INK, 1.8);
      path(function () { c.moveTo(13, 46); c.quadraticCurveTo(32, 56, 51, 46); c.quadraticCurveTo(48, 57, 32, 57); c.quadraticCurveTo(16, 57, 13, 46); }, lt(P.trim, 0.25), null);
      path(function () { c.moveTo(9.5, 43); c.quadraticCurveTo(32, 54, 54.5, 43); }, null, INK, 1.8);
      both(function () { circ(28.6, 33.5, 1, '#17141c', null); circ(14.5, 36, 2, P.trim, null); circ(21.5, 30, 1.4, P.trim, null); });
      circ(40, 29.5, 1.5, P.trim, null);
    },
    wisp: function (k, P) {
      glow(32, 32, 30, P.cloth, 0.9); glow(32, 32, 18, '#ffffff', 0.9);
      path(function () { c.moveTo(32, 6); c.bezierCurveTo(44, 20, 47, 30, 44, 40); c.bezierCurveTo(40, 52, 24, 52, 20, 40); c.bezierCurveTo(17, 30, 22, 22, 26, 20); c.bezierCurveTo(27, 24, 31, 20, 32, 6); }, grad(20, 6, 44, 50, '#ffffff', P.cloth), dk(P.cloth, 0.4), 1.4);
      both(function () { oval(27.4, 34, 2.2, 3.2, dk(P.cloth, 0.7), null); });
      oval(32, 42, 2.4, 1.6, dk(P.cloth, 0.7), null);
      star(13, 18, 2.6, '#ffffff'); star(51, 24, 2.2, '#ffffff'); star(48, 50, 1.8, '#ffffff'); star(14, 46, 2, '#ffffff');
    },
    elemental: function (k, P) {
      glow(32, 36, 32, P.cloth, 0.8);
      path(function () { c.moveTo(4, 66); c.bezierCurveTo(4, 50, 12, 46, 14, 36); c.bezierCurveTo(18, 42, 20, 40, 19, 30); c.bezierCurveTo(18, 18, 26, 14, 30, 2); c.bezierCurveTo(33, 12, 40, 12, 41, 22); c.bezierCurveTo(44, 18, 44, 14, 46, 10); c.bezierCurveTo(50, 22, 46, 30, 49, 36); c.bezierCurveTo(52, 33, 52, 30, 54, 28); c.bezierCurveTo(56, 44, 60, 50, 60, 66); c.closePath(); }, grad(0, 4, 0, 66, '#ffd24a', '#e0401c'), INK, 1.8);
      path(function () { c.moveTo(18, 66); c.bezierCurveTo(16, 50, 24, 44, 26, 32); c.bezierCurveTo(28, 22, 30, 20, 31, 14); c.bezierCurveTo(34, 24, 40, 26, 40, 36); c.bezierCurveTo(42, 46, 48, 52, 46, 66); c.closePath(); }, grad(0, 14, 0, 66, '#fff6c0', '#ffa62a'), null);
      both(function () { poly([22.5, 33, 30, 36.5, 24.5, 39.5], '#fffbe8', '#b8320f', 1.1); });
      path(function () { c.moveTo(25, 46.5); c.lineTo(28, 49.5); c.lineTo(30.5, 46.8); c.lineTo(32, 49.8); c.lineTo(33.5, 46.8); c.lineTo(36, 49.5); c.lineTo(39, 46.5); c.quadraticCurveTo(32, 56, 25, 46.5); }, '#7a1a08', '#b8320f', 1.1);
    },
    golem: function (k, P) {
      const st = P.cloth, lit = k.rune || P.trim;
      both(function () { rr(0, 40, 21, 28, 4, grad(0, 40, 21, 66, lt(st, 0.18), dk(st, 0.3)), INK, 1.8); });
      rr(17, 44, 30, 24, 3, grad(17, 44, 47, 66, lt(st, 0.1), dk(st, 0.35)), INK, 1.8);
      if (k.core) { glow(32, 57, 12, k.core, 1); poly([32, 50, 37, 57, 32, 64, 27, 57], lt(k.core, 0.4), INK, 1.2); }
      rr(17.5, 9, 29, 27, 4, grad(17, 9, 47, 36, lt(st, 0.22), dk(st, 0.22)), INK, 1.9);
      rr(21.5, 34.5, 21, 9.5, 2.5, grad(21, 34, 43, 44, lt(st, 0.1), dk(st, 0.32)), INK, 1.8);
      rr(16, 18, 32, 5.5, 1.5, dk(st, 0.25), INK, 1.5);
      both(function () { glow(26, 27, 7, lit, 1); rr(22.6, 25.2, 6.8, 3.6, 1, lt(lit, 0.45), INK, 1); });
      glow(32, 14, 6, lit, 0.7); line([30, 11.5, 34, 11.5, 30, 16, 34, 16], lit, 1.4);
      const cr = k.cracks || dk(st, 0.5);
      line([19, 30, 23, 33, 21.5, 36], cr, 1.2); line([45, 12, 41.5, 15.5, 43.5, 18], cr, 1.2); line([5, 46, 9, 51, 7, 56], cr, 1.2); line([58, 48, 54, 53, 56.5, 58], cr, 1.2);
      line([25, 39.5, 39, 39.5], INK, 1.4);
    },
    treant: function (k, P) {
      const bark = k.bark || '#6a4a2e', leaf = P.cloth, lit = P.trim;
      both(function () { line([20, 30, 9, 22, 4, 12], INK, 5); line([9, 22, 3.5, 25], INK, 3.6); line([20, 30, 9, 22, 4, 12], bark, 3); line([9, 22, 3.5, 25], bark, 2); });
      path(function () { c.moveTo(13, 66); c.quadraticCurveTo(18, 44, 18.5, 24); c.quadraticCurveTo(32, 14, 45.5, 24); c.quadraticCurveTo(46, 44, 51, 66); c.closePath(); }, grad(13, 20, 51, 66, lt(bark, 0.15), dk(bark, 0.3)), INK, 1.9);
      line([23, 30, 22, 44, 24, 60], dk(bark, 0.4), 1.2); line([41, 30, 42.5, 46, 40.5, 62], dk(bark, 0.4), 1.2); line([32, 50, 31, 62], dk(bark, 0.4), 1.2);
      const blob = [[32, 10, 10], [20, 14, 8.6], [44, 14, 8.6], [12, 21, 6.4], [52, 21, 6.4], [26, 5, 6.6], [39, 5, 6.6]];
      for (const b of blob) circ(b[0], b[1], b[2] + 1, INK, null);
      for (const b of blob) circ(b[0], b[1], b[2], grad(b[0] - b[2], b[1] - b[2], b[0] + b[2], b[1] + b[2], lt(leaf, 0.2), dk(leaf, 0.3)), null);
      circ(22, 11, 1.6, lt(leaf, 0.45), null); circ(36, 6, 1.4, lt(leaf, 0.45), null); circ(46, 13, 1.5, lt(leaf, 0.45), null);
      both(function () { glow(26, 33, 7, lit, 0.9); poly([21.5, 31, 30, 33.5, 28, 37, 23, 36.5], '#17100c', INK, 1.1); circ(26.2, 34.2, 1.6, lit, null); line([20.5, 27.5, 30.5, 30.5], dk(bark, 0.5), 2); });
      poly([24.5, 44.5, 28, 47.5, 30.5, 44.8, 32, 47.8, 33.5, 44.8, 36, 47.5, 39.5, 44.5, 37.5, 52.5, 26.5, 52.5], '#17100c', INK, 1.2);
      glow(32, 49, 6, lit, 0.4);
    },
    eye: function (k, P) {
      const col = P.cloth, n = k.tent || 5;
      for (let i = 0; i < n; i++) {
        const a = Math.PI * (0.12 + 0.76 * (n === 1 ? 0.5 : i / (n - 1))), x1 = 32 + Math.cos(a) * 30, y1 = 36 + Math.sin(a) * 28, mx = 32 + Math.cos(a + 0.35) * 22, my = 36 + Math.sin(a + 0.35) * 18;
        path(function () { c.moveTo(32 + Math.cos(a) * 10, 36 + Math.sin(a) * 10); c.quadraticCurveTo(mx, my, x1, y1); }, null, INK, 5.4);
        path(function () { c.moveTo(32 + Math.cos(a) * 10, 36 + Math.sin(a) * 10); c.quadraticCurveTo(mx, my, x1, y1); }, null, dk(col, 0.15), 3.2);
      }
      glow(32, 28, 28, P.trim, 0.3);
      circ(32, 28, 18.5, grad(14, 10, 50, 46, lt(col, 0.2), dk(col, 0.35)), INK, 1.9);
      oval(32, 28, 14, 11, grad(18, 17, 46, 39, '#ffffff', '#d8d0e0'), INK, 1.5);
      line([19.5, 26, 23.5, 27.5], '#d84a6a', 0.9); line([44.5, 30, 40.5, 29], '#d84a6a', 0.9); line([22, 33.5, 25, 31.5], '#d84a6a', 0.9);
      circ(32, 28, 7.6, P.trim, INK, 1.3); circ(32, 28, 5.4, dk(P.trim, 0.35), null); oval(32, 28, 1.9, 6.2, '#14121a', null); circ(29.2, 25, 1.7, '#ffffff', null);
      if (k.teeth) { path(function () { c.moveTo(18.5, 42); c.quadraticCurveTo(32, 52, 45.5, 42); c.quadraticCurveTo(32, 58, 18.5, 42); }, '#2a0a1a', INK, 1.4); for (let x = 21.5; x < 44; x += 3.6) poly([x, 44.4 + (1 - Math.abs(x - 32) / 12) * 3.2, x + 1.5, 49 + (1 - Math.abs(x - 32) / 12) * 3, x + 3, 44.6 + (1 - Math.abs(x + 3 - 32) / 12) * 3.2], '#ffffff', INK, 0.8); }
    },
    dragon: function (k, P) {
      const col = P.cloth, d = dk(col, 0.35), belly = P.trim;
      glow(32, 34, 30, '#ff8a2a', 0.35);
      both(function () { path(function () { c.moveTo(22, 20); c.quadraticCurveTo(12, 12, 9, 0.5); c.quadraticCurveTo(18, 6, 27.5, 15); c.closePath(); }, grad(9, 0, 27, 20, IVORY, '#a89468'), INK, 1.6); poly([16, 30, 4.5, 24, 8, 34, 2.5, 37, 16.5, 41], d, INK, 1.5); });
      path(function () { c.moveTo(32, 9); c.quadraticCurveTo(46.5, 13, 48.5, 28); c.quadraticCurveTo(46, 38, 41.5, 44); c.lineTo(40.5, 57); c.quadraticCurveTo(32, 63, 23.5, 57); c.lineTo(22.5, 44); c.quadraticCurveTo(18, 38, 15.5, 28); c.quadraticCurveTo(17.5, 13, 32, 9); }, grad(15, 9, 49, 60, lt(col, 0.15), dk(col, 0.2)), INK, 1.9);
      path(function () { c.moveTo(26, 45); c.quadraticCurveTo(32, 40, 38, 45); c.lineTo(38.5, 56); c.quadraticCurveTo(32, 60.5, 25.5, 56); c.closePath(); }, lt(belly, 0.1), null);
      poly([32, 10.5, 34.5, 18, 32, 25, 29.5, 18], d, null); poly([32, 26, 34, 31, 32, 36, 30, 31], d, null);
      both(function () { glow(25.5, 30, 6, '#ffe45a', 0.7); path(function () { c.moveTo(19.5, 27.5); c.quadraticCurveTo(26, 25.5, 30.4, 32.5); c.quadraticCurveTo(24, 34, 19.5, 27.5); }, '#ffe45a', INK, 1.2); oval(25.6, 30, 0.9, 2.5, '#14121a', null, 0, -0.3); line([18, 24.2, 30.6, 28.4], d, 2.2); oval(28.6, 52, 1.2, 1.9, '#17141c', null, 0, 0.3); });
      both(function () { poly([24, 57, 25.4, 62, 27.2, 58.2], '#ffffff', INK, 0.8); poly([28, 59, 29.2, 63.4, 30.8, 59.6], '#ffffff', INK, 0.8); });
    },
    phoenix: function (k, P) {
      const col = P.cloth;
      glow(32, 34, 32, '#ffb040', 0.7);
      flame(15, 30, 1.15, '#ff5a1e', '#ffb040'); flame(49, 30, 1.15, '#ff5a1e', '#ffb040'); flame(23, 17, 1.25, '#ff6a22', '#ffd24a'); flame(41, 17, 1.25, '#ff6a22', '#ffd24a'); flame(32, 13, 1.5, '#ff7a2a', '#ffe08a');
      path(function () { c.moveTo(8, 66); c.quadraticCurveTo(12, 46, 26, 43); c.lineTo(38, 43); c.quadraticCurveTo(52, 46, 56, 66); c.closePath(); }, grad(8, 43, 56, 66, '#ffb13a', '#d8401c'), INK, 1.8);
      line([20, 52, 24, 58], '#fff0a0', 1.4); line([44, 52, 40, 58], '#fff0a0', 1.4); line([32, 54, 32, 61], '#fff0a0', 1.4);
      oval(32, 33, 13, 13.5, grad(19, 20, 45, 47, lt(col, 0.3), '#e85a1c'), INK, 1.8);
      both(function () { glow(26.4, 30, 5, '#ffffff', 0.9); path(function () { c.moveTo(22.4, 28.6); c.quadraticCurveTo(27, 27, 30, 32); c.quadraticCurveTo(25.5, 33, 22.4, 28.6); }, '#fffbe8', INK, 1.1); circ(26.6, 30.2, 1.1, '#14121a', null); line([21.4, 26, 30.4, 28.6], '#b8320f', 1.5); });
      poly([28.2, 35, 35.8, 35, 32, 47], grad(28, 35, 36, 47, '#ffe680', '#d08a14'), INK, 1.5); line([32, 36, 32, 45], '#8a5a10', 0.9);
    },
    griffin: function (k, P) {
      const col = P.cloth, white = P.trim;
      path(function () { c.moveTo(4, 66); const pts = [7, 50, 12, 54, 13, 42, 19, 47, 22, 39, 42, 39, 45, 47, 51, 42, 52, 54, 57, 50, 60, 66]; for (let i = 0; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]); c.closePath(); }, grad(4, 39, 60, 66, lt(col, 0.12), dk(col, 0.3)), INK, 1.8);
      both(function () { poly([19.5, 20, 12.5, 4.5, 26.5, 13], white, INK, 1.6); });
      path(function () { c.moveTo(32, 9.5); c.quadraticCurveTo(46.5, 10.5, 47, 26); c.quadraticCurveTo(46.5, 38, 40, 43.5); c.lineTo(24, 43.5); c.quadraticCurveTo(17.5, 38, 17, 26); c.quadraticCurveTo(17.5, 10.5, 32, 9.5); }, grad(17, 9, 47, 44, '#ffffff', dk(white, 0.18)), INK, 1.9);
      line([24, 14.5, 26, 19], dk(white, 0.25), 1); line([32, 12.5, 32, 18], dk(white, 0.25), 1); line([40, 14.5, 38, 19], dk(white, 0.25), 1);
      both(function () { path(function () { c.moveTo(20.4, 25.5); c.quadraticCurveTo(26, 23, 30, 29); c.quadraticCurveTo(25, 31, 20.4, 25.5); }, '#f0a82a', INK, 1.2); circ(25.6, 27.2, 1.5, '#14121a', null); line([19, 22.4, 30.6, 25.6], '#5a4a3a', 2.2); });
      path(function () { c.moveTo(26.6, 30.5); c.quadraticCurveTo(32, 27.5, 37.4, 30.5); c.quadraticCurveTo(37.5, 42, 32, 52); c.quadraticCurveTo(26.5, 42, 26.6, 30.5); }, grad(26, 30, 38, 52, '#ffd75a', '#c98a14'), INK, 1.6);
      line([32, 31, 32, 44], '#8a5a10', 0.9); both(function () { oval(30, 34.4, 0.8, 1.2, '#5a3a10', null); });
    },
    ballista: function (k, P) {
      const wood = grad(8, 20, 56, 60, '#b08a5a', '#6a4826');
      both(function () { circ(11, 56, 8.4, grad(3, 48, 19, 64, '#8a6238', '#4e3018'), INK, 1.8); circ(11, 56, 2.4, STEELD, INK, 1); line([11, 48.5, 11, 63.5], '#3a2414', 1.2); line([3.5, 56, 18.5, 56], '#3a2414', 1.2); });
      path(function () { c.moveTo(27, 62); c.lineTo(28.5, 16); c.lineTo(35.5, 16); c.lineTo(37, 62); c.closePath(); }, wood, INK, 1.8);
      path(function () { c.moveTo(3, 34); c.quadraticCurveTo(32, 12, 61, 34); }, null, INK, 6.6); path(function () { c.moveTo(3, 34); c.quadraticCurveTo(32, 12, 61, 34); }, null, '#a8763c', 4);
      line([3, 34, 32, 46, 61, 34], '#e8e2d0', 1.2);
      rr(22, 20, 20, 7, 1.5, grad(22, 0, 42, 0, '#d5dbe3', STEELD), INK, 1.5);
      line([32, 48, 32, 12], INK, 4); line([32, 48, 32, 12], '#d8c8a0', 2);
      poly([32, 1, 36.5, 12, 32, 9.5, 27.5, 12], grad(27, 0, 37, 12, '#eef2f7', STEELD), INK, 1.5);
      rr(26, 50, 12, 6, 1.5, P.trim, INK, 1.3);
    },
    bombard: function (k, P) {
      both(function () { circ(9, 54, 9, grad(0, 45, 18, 63, '#8a6238', '#4e3018'), INK, 1.8); circ(9, 54, 2.6, STEELD, INK, 1); line([9, 46, 9, 62], '#3a2414', 1.2); line([1, 54, 17, 54], '#3a2414', 1.2); });
      rr(15, 50, 34, 12, 2, grad(15, 50, 49, 62, '#9a7044', '#5e3d1e'), INK, 1.7);
      circ(32, 34, 21, grad(11, 13, 53, 55, lt(P.cloth, 0.3), dk(P.cloth, 0.35)), INK, 2);
      circ(32, 34, 17.5, null, P.trim, 2.4); circ(32, 34, 12.5, grad(20, 22, 44, 46, dk(P.cloth, 0.2), dk(P.cloth, 0.55)), INK, 1.5);
      circ(32, 34, 9, '#0e0c12', INK, 1.3);
      glow(32, 34, 9, '#ff8a2a', 0.55);
      for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + 0.39; circ(32 + Math.cos(a) * 17.5, 34 + Math.sin(a) * 17.5, 1.3, lt(P.trim, 0.4), INK, 0.7); }
      circ(48, 10, 4.6, 'rgba(170,176,188,0.75)', null); circ(54, 6, 3.4, 'rgba(150,156,168,0.6)', null); circ(43, 5, 3, 'rgba(190,196,208,0.6)', null);
    },
  };

  // ------------------------------------------------------------------ which picture for which unit
  function paint(d, k, P) {
    const F = G.Fig, SUB = (F && F.SUB) || {};
    const cu = k.custom;
    if (!cu) return human(k, P);
    switch (cu) {
      case 'hound': case 'wolf': return BEAST.canine(k, P);
      case 'ox': case 'mammoth': case 'boar': case 'bear': case 'tiger': case 'toad': case 'wisp': case 'elemental': case 'golem': case 'treant': case 'eye': case 'dragon': case 'phoenix': case 'griffin': case 'ballista': case 'bombard': case 'spider': return BEAST[cu](k, P);
      case 'knight': return human(SUB.knightRider, P);
      case 'mount': { const rk = SUB[k.mount.rider] || k; P.cloth = rk.cloth; P.trim = rk.trim; return human(rk, P); }
      case 'winged': wings(k, P); return human(k, P, { noGlow: true });
      case 'seraph': glow(32, 30, 32, '#fff6c0', 0.5); wings({ wings: { cols: ['#e8dca8', '#ffffff'] } }, P); return human(k, P);
      case 'ghost': {
        glow(32, 34, 30, P.cloth, 0.5); c.globalAlpha = 0.84; human(k, P, { noGlow: true }); c.globalAlpha = 1;
        const g = c.createLinearGradient(0, 46, 0, 64); g.addColorStop(0, 'rgba(23,26,35,0)'); g.addColorStop(1, 'rgba(23,26,35,0.95)'); c.fillStyle = g; c.fillRect(0, 46, 64, 18);
        return;
      }
    }
    human(k, P);
  }

  function frameCol(d) {
    if (d.side === 0) return d.tier > 0 && G.TIERS[d.tier] ? G.TIERS[d.tier].color : '#9aa3b8';
    return d.boss ? '#f2a531' : '#c8564a';
  }
  function draw0(ctx, id, x, y, size) {
    const F = G.Fig, d = (G.UNITS && G.UNITS[id]) || (G.ENEMIES && G.ENEMIES[id]), k = F && F.KITS && F.KITS[id];
    if (!d || !k) return false;
    c = ctx; c.save(); c.translate(x, y); c.scale(size / 64, size / 64);
    c.lineJoin = 'round'; c.lineCap = 'round';
    const fc = frameCol(d), P = { cloth: k.cloth || d.color || '#888888', trim: k.trim || '#dddddd', h: hash(id), foe: d.side !== 0 };
    const clip = function () { c.beginPath(); c.moveTo(12, 1); c.arcTo(63, 1, 63, 63, 11); c.arcTo(63, 63, 1, 63, 11); c.arcTo(1, 63, 1, 1, 11); c.arcTo(1, 1, 63, 1, 11); c.closePath(); };
    c.save(); clip(); c.clip();
    c.fillStyle = grad(0, 0, 0, 64, P.foe ? '#3c2522' : '#3a3027', P.foe ? '#180e0c' : '#17120e'); c.fillRect(0, 0, 64, 64);
    glow(32, 30, 40, P.cloth, 0.3);
    paint(d, k, P);
    c.restore();
    clip(); c.strokeStyle = fc; c.lineWidth = 1.8; c.stroke();
    c.restore(); c = null;
    return true;
  }
  // ---------------- a face of its own, and light ----------------
  // A face of one's own for every kind of soldier (its shape and features fixed by the unit's name), light from the upper left on
  // skin, steel, hair and cloth, and the whole bust lit as one thing against a backdrop. Painted once per unit, then kept as a picture.
  const IRIS = ['#5a3a1e', '#3e2a16', '#4a6a8a', '#6a7a4a', '#7a8a94', '#2e2418'];
  const FEM = /priestess|witch|queen|valkyrie|siren|hag|banshee|succubus|harpy|oracle|sprite|seraph|maiden|dryad|huntress|sister|matron|widow/i;
  const BRIM = { kettle: 0.62, helm: 0.66, horned: 0.66, dwarf: 0.66, hat: 0.7, cap: 0.42, tricorn: 0.55, feather: 0.5, goggles: 0.3, coif: 0.4, hood: 0.5, mask: 0.5 };
  function face(k, P, hooded) {
    if (k.head === 'skull') { face0(k, P, hooded); return; }
    let s = (P.h ^ 0x9e3779b9) >>> 0; const v = function () { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
    const hy = 29, b = k.build || 1, big = b >= 1.1, small = b < 0.95, foe = P.foe, skin = P.skin, hair = P.hair, sd = dk(skin, 0.3), sd2 = dk(skin, 0.58), edge = mix(dk(skin, 0.74), INK, 0.4);
    const bearded = !!(k.beard || k.head === 'dwarf'), fem = !!P.fem && !bearded;
    const rx = (hooded ? 9.2 : 10.6) * (big ? 1.05 : 0.95 + v() * 0.08), ry = (hooded ? 11.6 : 12.6) * (0.97 + v() * 0.06);
    const j0 = v(), c0 = v(), jaw = big ? 0.98 : small ? 0.72 : fem ? 0.68 + j0 * 0.1 : 0.74 + j0 * 0.22, chin = fem ? 0.26 + c0 * 0.14 : 0.3 + c0 * 0.3 + (big ? 0.12 : 0);
    const top = hy - ry, bot = hy + ry, jy = hy + ry * 0.52;
    const shape = function () {
      c.moveTo(32 - rx, hy - ry * 0.1);
      c.bezierCurveTo(32 - rx, top + ry * 0.16, 32 - rx * 0.6, top, 32, top); c.bezierCurveTo(32 + rx * 0.6, top, 32 + rx, top + ry * 0.16, 32 + rx, hy - ry * 0.1);
      c.bezierCurveTo(32 + rx, hy + ry * 0.2, 32 + rx * jaw, jy, 32 + rx * jaw * 0.86, jy + ry * 0.16); c.bezierCurveTo(32 + rx * jaw * 0.7, bot - ry * 0.1, 32 + rx * chin, bot, 32, bot);
      c.bezierCurveTo(32 - rx * chin, bot, 32 - rx * jaw * 0.7, bot - ry * 0.1, 32 - rx * jaw * 0.86, jy + ry * 0.16); c.bezierCurveTo(32 - rx * jaw, jy, 32 - rx, hy + ry * 0.2, 32 - rx, hy - ry * 0.1);
      c.closePath();
    };
    // the neck (broad on the brawny), with the chin's shadow across it
    const nw = big ? 12.6 : small ? 8.4 : 9.6;
    rr(32 - nw / 2, 37, nw, 10.5, 2.5, grad(32 - nw / 2, 0, 32 + nw / 2, 0, sd, dk(skin, 0.48)), edge, 1.5);
    c.fillStyle = 'rgba(30,10,16,0.36)'; c.fillRect(32 - nw / 2 + 0.8, 38.5, nw - 1.6, 4.6);
    if (k.ears) both(function () { poly([22.5, 25, 9.5, 19.5, 22, 33], skin, edge, 1.4); poly([21, 26.5, 14, 23, 21, 30.5], sd, null); });
    else if (!hooded) both(function () { oval(32 - rx - 0.2, 30, 2.3, 3.5, skin, edge, 1.3); path(function () { c.moveTo(32 - rx - 0.9, 28.4); c.quadraticCurveTo(32 - rx - 1.7, 30, 32 - rx - 0.6, 31.6); }, null, sd2, 0.7); });
    path(shape, grad(22, 15, 42, 43, lt(skin, 0.16), dk(skin, 0.1)), edge, 1.7);
    c.save(); c.beginPath(); shape(); c.clip();
    oval(32 + rx * 0.98, hy + 2, rx * 0.62, ry * 1.1, 'rgba(70,22,30,0.24)', null);                                        // the side away from the light
    c.globalAlpha = 0.34; oval(32 - rx * 0.4, hy - ry * 0.5, rx * 0.5, ry * 0.25, lt(skin, 0.3), null);                                 // light on the brow
    c.globalAlpha = 0.3; oval(32 - rx * 0.5, hy + ry * 0.22, rx * 0.3, ry * 0.19, lt(skin, 0.22), null);                                // and on the near cheek
    c.globalAlpha = 0.16; oval(32 + rx * 0.46, hy + ry * 0.24, rx * 0.26, ry * 0.16, mix(skin, '#b8483e', 0.4), null); c.globalAlpha = 1;
    both(function () { oval(27.4, hy - 1.2, 3.7, 2.7, 'rgba(60,22,26,0.2)', null); });                                       // the hollows the eyes sit in
    const br = BRIM[k.head];
    if (br) { const g = c.createLinearGradient(0, top, 0, hy + 1); g.addColorStop(0, 'rgba(14,10,22,' + br + ')'); g.addColorStop(0.55, 'rgba(14,10,22,' + (br * 0.5).toFixed(2) + ')'); g.addColorStop(1, 'rgba(14,10,22,0)'); c.fillStyle = g; c.fillRect(18, top, 28, ry + 1); }   // under a brim or a hood
    if (hooded || k.dark) oval(32, hy - 3.5, rx - 0.9, ry - 4.4, 'rgba(10,8,16,' + (k.dark ? 0.5 : 0.26) + ')', null);
    if (k.paint && k.armor === 'bare') { line([23.5, 31, 28, 35.5], k.paint, 1.8); line([40.5, 31, 36, 35.5], k.paint, 1.8); line([32, 17.5, 32, 22.5], k.paint, 1.8); }
    c.restore();
    // eyes: their own width, height and slant
    const ex = 27.5 - v() * 0.5, ey = hy - 0.7, erx = 2.25 + v() * 0.5, ery = (foe ? 1.2 : 1.42) + v() * 0.36, tilt = (v() - 0.5) * 0.22 + (foe ? 0.1 : 0), iris = IRIS[(P.h >>> 6) % IRIS.length];
    if (k.eyes) both(function () { glow(27.6, hy - 1, 5.5, k.eyes, 0.9); oval(27.6, hy - 1, 2.3, 1.4, lt(k.eyes, 0.55), INK, 0.8); path(function () { c.moveTo(25, hy - 1.6); c.quadraticCurveTo(27.6, hy - 3.6, 30.4, hy - 1.4); }, null, 'rgba(20,12,18,0.8)', 1.1); });
    else {
      both(function () {
        c.save(); c.translate(ex, ey); c.rotate(tilt);
        oval(0, 0, erx, ery, '#f4efe4', null);
        c.save(); c.beginPath(); c.ellipse(0, 0, erx, ery, 0, 0, TAU); c.clip();
        circ(0, 0.12, 1.32, iris, null); circ(0, 0.12, 0.62, '#120e14', null); c.fillStyle = 'rgba(30,14,20,0.32)'; c.fillRect(-erx, -ery, erx * 2, ery * 0.72);
        c.restore();
        path(function () { c.moveTo(-erx - 0.35, 0.25); c.quadraticCurveTo(0, -ery * 1.55, erx + 0.35, 0.1); }, null, '#2a1a1c', fem ? 1.4 : 1.15);
        if (fem) line([-erx - 0.3, 0.2, -erx - 1.3, -0.65], '#2a1a1c', 0.8);
        path(function () { c.moveTo(-erx + 0.3, ery * 0.6); c.quadraticCurveTo(0, ery * 1.25, erx - 0.2, ery * 0.5); }, null, dk(skin, 0.42), 0.6);
        c.restore();
      });
      circ(ex - 0.42, ey - 0.42, 0.44, '#ffffff', null); circ(64 - ex - 0.42, ey - 0.42, 0.44, '#ffffff', null);                // the same light in both eyes
    }
    // brows: thick or thin, level, arched or drawn down
    const b0 = v(), b1 = v(), bt = fem ? 0.9 + b0 * 0.4 : 1.3 + b0 * 0.9 + (big ? 0.35 : 0), bang = foe ? (fem ? 0.2 : 0.3) + b1 * 0.12 : fem ? (b1 - 0.5) * 0.16 : (b1 - 0.42) * 0.3, by = ey - ery - 2.1 - v() * 0.6, browCol = mix(dk(hair, 0.3), INK, 0.2);
    both(function () { path(function () { c.moveTo(ex - erx - 1, by - bang * 2.2); c.quadraticCurveTo(ex, by - 0.9, ex + erx + 0.5, by + bang * 2.2); }, null, browCol, bt); });
    // the nose: its shadowed side, what is under it, light on its tip
    const nl = Math.min(bearded ? 4.3 : 9, 4.2 + v() * 1.6), nwid = (1.5 + v() * 1.1 + (big ? 0.4 : 0)) * (fem ? 0.8 : 1), ny = hy + 0.2 + nl;
    path(function () { c.moveTo(32.6, hy - 1.6); c.quadraticCurveTo(33.5, hy + nl * 0.5, 32 + nwid + 0.4, ny - 0.6); c.quadraticCurveTo(32 + nwid * 0.4, ny + 0.9, 32.2, ny + 0.3); c.closePath(); }, 'rgba(80,26,32,0.26)', null);
    path(function () { c.moveTo(32 - nwid, ny - 0.5); c.quadraticCurveTo(32 - nwid * 0.5, ny + 0.9, 32, ny + 0.4); c.quadraticCurveTo(32 + nwid * 0.5, ny + 0.9, 32 + nwid, ny - 0.5); }, null, sd2, 0.95);
    c.globalAlpha = 0.55; circ(31.4, ny - 1.3, 0.75, lt(skin, 0.4), null); c.globalAlpha = 1;
    const my = ny + 2.7 + v() * 0.8, mw = 3.1 + v() * 1.3, mood = foe ? -0.9 - v() * 0.5 : (v() - 0.42) * 1.5, r1 = v(), r2 = v(), r3 = v(), r4 = v();
    if (bearded) {
      const long = k.head === 'dwarf' ? 12 : 0;
      path(function () { c.moveTo(21.4, hy + 1); c.quadraticCurveTo(21.5, hy + 15 + long * 0.6, 32, hy + 19 + long); c.quadraticCurveTo(42.5, hy + 15 + long * 0.6, 42.6, hy + 1); c.quadraticCurveTo(39, hy + 6.2, 32, hy + 5.6); c.quadraticCurveTo(25, hy + 6.2, 21.4, hy + 1); }, grad(22, hy, 42, hy + 18 + long, lt(hair, 0.16), dk(hair, 0.32)), mix(dk(hair, 0.7), INK, 0.4), 1.5);
      for (let i = 0; i < 7; i++) { const x = 24.5 + i * 2.5, yb = hy + 15.5 + long * 0.8 - Math.abs(i - 3) * 1.6; line([x, hy + 9 + Math.abs(i - 3) * 0.3, x + (i - 3) * 0.25, yb], i % 2 ? dk(hair, 0.36) : lt(hair, 0.24), 0.8); }
      line([29.2, hy + 8.8, 34.8, hy + 8.8], dk(hair, 0.62), 1.2);
      both(function () { path(function () { c.moveTo(32, hy + 6.2); c.quadraticCurveTo(28.6, hy + 5.6, 26.2, hy + 8.8); c.quadraticCurveTo(29.4, hy + 8.2, 32, hy + 7.6); c.closePath(); }, lt(hair, 0.08), null); });
      if (long) rr(30, hy + 24, 4, 2.6, 0.8, P.trim, INK, 0.8);
    } else {
      if (fem) oval(32, my + 0.25, mw * 0.8, 1, 'rgba(170,64,74,0.5)', null);                                             // lips with some colour in them
      path(function () { c.moveTo(32 - mw, my - mood * 0.35); c.quadraticCurveTo(32, my + mood * 0.9 + 0.3, 32 + mw, my - mood * 0.35); }, null, dk(skin, 0.64), 1.15);
      if (!fem) path(function () { c.moveTo(32 - mw * 0.55, my + 1.6); c.quadraticCurveTo(32, my + 2.4, 32 + mw * 0.55, my + 1.6); }, null, 'rgba(80,26,32,0.3)', 0.8);
      c.globalAlpha = 0.3; oval(32, my + 0.95, mw * 0.5, 0.55, lt(skin, 0.25), null); c.globalAlpha = 1;
      if (!fem && r2 < 0.24 && !hooded && !k.skin) {                                                                       // a jaw not shaved today: a shadow, and the hairs in it
        c.save(); c.beginPath(); shape(); c.clip();
        const sg = c.createRadialGradient(32, hy + ry * 0.7, 1, 32, hy + ry * 0.62, rx * 1.05); sg.addColorStop(0, 'rgba(' + hex(mix(hair, skin, 0.3)).join(',') + ',0.3)'); sg.addColorStop(0.7, 'rgba(' + hex(mix(hair, skin, 0.3)).join(',') + ',0.2)'); sg.addColorStop(1, 'rgba(' + hex(mix(hair, skin, 0.3)).join(',') + ',0)');
        c.fillStyle = sg; c.fillRect(20, hy + ry * 0.24, 24, ry);
        c.fillStyle = mix(hair, skin, 0.25); c.globalAlpha = 0.34; for (let i = 0; i < 70; i++) { const a = Math.PI * (0.06 + v() * 0.88), d = 0.5 + v() * 0.5; c.fillRect(32 + Math.cos(a) * rx * d * 0.94 - 0.2, hy + ry * 0.3 + Math.sin(a) * ry * 0.68 * d - 0.2, 0.4, 0.4); } c.globalAlpha = 1;
        c.restore();
      } else if (!fem && r2 > 0.86 && !hooded) both(function () { path(function () { c.moveTo(32, ny + 1.2); c.quadraticCurveTo(28.8, ny + 0.9, 27, my + 0.4); c.quadraticCurveTo(29.6, my - 0.4, 32, my - 0.9); c.closePath(); }, hair, null); });     // a moustache
    }
    if (k.tusks) both(function () { poly([26.2, hy + 9.6, 26.9, hy + 4.2, 29.2, hy + 9], IVORY, INK, 1); });
    if (r1 < (fem ? 0.07 : 0.2) && !hooded) { const sx = r3 < 0.5 ? ex : 64 - ex; line([sx - 1.3, ey - 4.6, sx + 0.5, ey + 4.8], lt(skin, 0.42), 1); line([sx - 1.3, ey - 4.6, sx + 0.5, ey + 4.8], 'rgba(120,40,40,0.35)', 0.4); for (const q of [-3, 3.4]) line([sx - 1.2 + (q + 4.6) * 0.19, ey + q, sx + 0.6 + (q + 4.6) * 0.19, ey + q - 0.5], dk(skin, 0.4), 0.5); }   // an old scar
    if (r4 < 0.1 && !k.skin) { c.fillStyle = dk(skin, 0.3); c.globalAlpha = 0.42; for (let i = 0; i < 10; i++) c.fillRect(32 + (i % 2 ? 1 : -1) * (3.4 + v() * 4.4) - 0.25, hy + 1.6 + v() * 3, 0.5, 0.5); c.globalAlpha = 1; }                                     // freckles
    if (hair === HAIR[5] && !hooded) { both(function () { line([ex - erx - 1.2, ey + 0.2, ex - erx - 2.4, ey + 1.1], sd2, 0.5); line([ex - erx - 1.2, ey - 0.5, ex - erx - 2.5, ey - 0.6], sd2, 0.5); }); if (!BRIM[k.head]) path(function () { c.moveTo(27, by - 3); c.quadraticCurveTo(32, by - 3.8, 37, by - 3); }, null, sd2, 0.5); }   // the lines of age
  }
  // light on the shoulders, and the head's shadow across the chest
  function torso(k, P) {
    torso0(k, P);
    const sw = 23 * (k.build || 1);
    oval(32, 46.6, 10.5, 3.3, 'rgba(10,8,20,0.3)', null);
    path(function () { c.moveTo(32 - sw + 2.6, 63); c.bezierCurveTo(32 - sw + 2.6, 52.5, 32 - sw + 8.4, 48.2, 25, 46.4); }, null, 'rgba(255,248,226,0.34)', 1.3);
    path(function () { c.moveTo(32 + sw - 3, 64); c.bezierCurveTo(32 + sw - 3, 53, 32 + sw - 9, 49, 40, 47.2); }, null, 'rgba(10,8,26,0.3)', 2.4);
  }
  // steel takes a bright streak and a dark band, hair its strands
  function headgear(k, P) {
    headgear0(k, P);
    const hd = k.head, hair = P.hair;
    if (hd === 'kettle') { oval(27.4, 12.8, 1.8, 3.7, 'rgba(255,255,255,0.62)', null, 0, 0.5); path(function () { c.moveTo(39.4, 11.4); c.quadraticCurveTo(41.2, 15.6, 41.2, 19.6); }, null, 'rgba(40,50,70,0.36)', 1.6); oval(22, 20.6, 4.4, 0.8, 'rgba(255,255,255,0.55)', null, 0, -0.12); for (const x of [24.5, 28.2, 35.8, 39.5]) circ(x, 19.2 - Math.abs(x - 32) * 0.06, 0.55, '#59616d', null); }
    else if (hd === 'helm' || hd === 'horned' || hd === 'dwarf') { oval(25.6, 13.8, 1.9, 4.3, 'rgba(255,255,255,0.58)', null, 0, 0.55); path(function () { c.moveTo(42.2, 13); c.quadraticCurveTo(43.4, 18, 43.2, 30); }, null, 'rgba(40,50,70,0.36)', 1.7); both(function () { circ(21.1, 27, 0.6, '#59616d', null); circ(21.1, 30.6, 0.6, '#59616d', null); }); }
    else if (hd === 'great') { oval(25.6, 14, 1.9, 4.6, 'rgba(255,255,255,0.52)', null, 0, 0.55); path(function () { c.moveTo(42.8, 13); c.lineTo(43.4, 40); }, null, 'rgba(40,50,70,0.36)', 1.8); }
    else if (hd === 'coif') path(function () { c.arc(32, 29.5, 12.2, Math.PI * 1.12, Math.PI * 1.42); }, null, 'rgba(255,255,255,0.42)', 1.6);
    else if (hd === 'hair' || hd === 'topknot' || hd === 'circlet' || hd === 'antler') { path(function () { c.moveTo(22.6, 22); c.quadraticCurveTo(23.5, 16.4, 29.5, 15.6); }, null, lt(hair, 0.38), 1); path(function () { c.moveTo(25.4, 20.2); c.quadraticCurveTo(27.5, 17.6, 31, 17.4); }, null, lt(hair, 0.26), 0.8); path(function () { c.moveTo(41.6, 25); c.quadraticCurveTo(42.2, 19, 38.4, 16.4); }, null, dk(hair, 0.42), 1.1); }
    else if (hd === 'hat') { path(function () { c.moveTo(24.8, 15); c.lineTo(30.4, 4.6); }, null, 'rgba(255,248,226,0.32)', 1.4); oval(22, 19.9, 5, 1, 'rgba(255,248,226,0.34)', null); }
    else if (hd === 'cap' || hd === 'goggles') oval(27, 15, 2.3, 3.3, 'rgba(255,248,226,0.3)', null, 0, 0.6);
  }
  function hoodFront(P, col) {
    hoodFront0(P, col);
    path(function () { c.moveTo(18.6, 45); c.quadraticCurveTo(14.6, 27, 22.6, 14.4); }, null, 'rgba(255,248,226,0.26)', 1.3);
    path(function () { c.moveTo(45.6, 45); c.quadraticCurveTo(49.4, 27, 41.6, 14.6); }, null, 'rgba(10,8,26,0.34)', 2);
    path(function () { c.moveTo(21.5, 47.5); c.quadraticCurveTo(32, 43.2, 42.5, 47.5); }, null, 'rgba(10,8,26,0.26)', 1.4);
  }

  // ---------------- the bust lit as one thing ----------------
  const SCR = [];
  function scratch(i, px) { let cv = SCR[i]; if (!cv) cv = SCR[i] = document.createElement('canvas'); if (cv.width !== px || cv.height !== px) { cv.width = px; cv.height = px; } else cv.getContext('2d').clearRect(0, 0, px, px); return cv; }
  function light(off, px) {
    const g = off.getContext('2d'), k = px / 64;
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-atop';
    const lg = g.createLinearGradient(8 * k, 2 * k, 56 * k, 62 * k); lg.addColorStop(0, 'rgba(255,244,214,0.2)'); lg.addColorStop(0.42, 'rgba(255,244,214,0)'); lg.addColorStop(0.62, 'rgba(10,8,26,0)'); lg.addColorStop(1, 'rgba(10,8,26,0.3)');
    g.fillStyle = lg; g.fillRect(0, 0, px, px);
    for (const e of [[1.1, 1.3, '#fff0cc', 0.62, 'overlay'], [-1.4, -1.2, '#2a2440', 0.5, 'multiply']]) {                    // a lit edge toward the light, a dark one away from it
      const r = scratch(1, px), q = r.getContext('2d'); q.globalCompositeOperation = 'source-over'; q.drawImage(off, 0, 0); q.globalCompositeOperation = 'destination-out'; q.drawImage(off, e[0] * k, e[1] * k);
      q.globalCompositeOperation = 'source-in'; q.fillStyle = e[2]; q.fillRect(0, 0, px, px);
      g.globalCompositeOperation = e[4]; g.globalAlpha = e[3]; g.drawImage(r, 0, 0);
    }
    g.restore();
  }
  // tight: for the small sizes used in rows and lists, come in closer on the face (people only: a beast's head fills its tile already)
  function draw(ctx, id, x, y, size, tight) {
    const F = G.Fig, d = (G.UNITS && G.UNITS[id]) || (G.ENEMIES && G.ENEMIES[id]), k = F && F.KITS && F.KITS[id];
    if (!d || !k) return false;
    if (typeof document === 'undefined') return draw0(ctx, id, x, y, size);
    const person = !k.custom || /^(knight|mount|winged|seraph|ghost)$/.test(k.custom);
    const m = ctx.getTransform ? ctx.getTransform() : null, sc = m && typeof m.a === 'number' ? Math.hypot(m.a, m.b) : 1, px = Math.max(48, Math.min(512, Math.ceil(size * sc)));
    const fc = frameCol(d), P = { cloth: k.cloth || d.color || '#888888', trim: k.trim || '#dddddd', h: hash(id), foe: d.side !== 0, fem: FEM.test(id + ' ' + (d.name || '')) };
    const off = scratch(0, px);                                                                                           // the bust alone, on its own sheet
    c = off.getContext('2d'); c.save(); c.scale(px / 64, px / 64); if (tight && person) { c.translate(32, 32); c.scale(1.32, 1.32); c.translate(-32, -28); } c.lineJoin = 'round'; c.lineCap = 'round'; paint(d, k, P); c.restore();
    light(off, px);
    const shd = scratch(2, px), g = shd.getContext('2d'); g.globalCompositeOperation = 'source-over'; g.drawImage(off, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = '#05030a'; g.fillRect(0, 0, px, px);
    c = ctx; c.save(); c.translate(x, y); c.scale(size / 64, size / 64); c.lineJoin = 'round'; c.lineCap = 'round';
    const clip = function () { c.beginPath(); c.moveTo(12, 1); c.arcTo(63, 1, 63, 63, 11); c.arcTo(63, 63, 1, 63, 11); c.arcTo(1, 63, 1, 1, 11); c.arcTo(1, 1, 63, 1, 11); c.closePath(); };
    c.save(); clip(); c.clip();
    c.fillStyle = grad(0, 0, 0, 64, P.foe ? '#40262a' : '#3c3229', P.foe ? '#160c0c' : '#15100c'); c.fillRect(0, 0, 64, 64);
    glow(22, 18, 46, mix(P.cloth, '#ffe9c4', 0.4), 0.46);                                                                  // a light behind the head, on the side the sun is
    c.strokeStyle = 'rgba(255,240,210,0.04)'; c.lineWidth = 1; c.beginPath(); for (let i = -64; i < 64; i += 5) { c.moveTo(i, 64); c.lineTo(i + 64, 0); } c.stroke();
    const vg = c.createRadialGradient(30, 28, 20, 32, 32, 50); vg.addColorStop(0, 'rgba(6,4,10,0)'); vg.addColorStop(1, 'rgba(6,4,10,0.66)'); c.fillStyle = vg; c.fillRect(0, 0, 64, 64);
    c.globalAlpha = 0.42; c.drawImage(shd, 1.8, 2.2, 64, 64); c.globalAlpha = 1;                                           // the bust's shadow on what is behind it
    c.drawImage(off, 0, 0, 64, 64);
    c.restore();
    clip(); c.strokeStyle = 'rgba(0,0,0,0.55)'; c.lineWidth = 3; c.stroke(); c.strokeStyle = fc; c.lineWidth = 1.8; c.stroke();
    c.restore(); c = null;
    return true;
  }

  const cache = {};
  function icon(id, px) {
    const key = id + ':' + px;
    if (cache[key] !== undefined) return cache[key];
    if (typeof document === 'undefined') return '';
    const cv = document.createElement('canvas'), q = 2; cv.width = cv.height = px * q;
    return (cache[key] = draw(cv.getContext('2d'), id, 0, 0, px * q, px <= 34) ? cv.toDataURL() : '');
  }
  G.Portrait = { draw: draw, icon: icon };
})(typeof window !== 'undefined' ? window : globalThis);
