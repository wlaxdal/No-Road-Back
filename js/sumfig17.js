// NO ROAD BACK - the fourth calling, the beasts: their figures on the field and their calling tokens. The skunk, the
// cassowary, the wolverine, the nightmare, the tyrant lizard and Sleipnir; then a skunk's tail in a clothes-peg, a claw
// dagger, a sprung trap, a burning horseshoe, a great tooth in its rock and a rune disc off a harness.
// Same space as js/figures.js: body radius 10, facing +x, +y on the right.
(function (root) {
  'use strict';
  const G = root.G;
  if (!G || !G.Fig || !G.Fig.lib) return;
  const F = G.Fig, L = F.lib, CUSTOM = F.CUSTOM, KITS = F.KITS;
  const TAU = L.TAU, OUT = L.OUT, PI = Math.PI, lerp = L.lerp, clamp01 = L.clamp01, easeOut = L.easeOut, smooth = L.smooth;
  const ell = L.ell, limb = L.limb, poly = L.poly, glow = L.glow, FS = L.FS, SV = L.SV, RS = L.RS, RT = L.RT;
  const sin = Math.sin, cos = Math.cos, abs = Math.abs;

  // ---------------- shared brushes ----------------
  function pen(ctx) { ctx.strokeStyle = OUT; ctx.lineWidth = L.pw(); }
  function ink(ctx, col, w) { ctx.strokeStyle = col; ctx.lineWidth = w; ctx.stroke(); pen(ctx); }                  // stroke the open path, put the pen back
  function inked(ctx, col, w) { ctx.strokeStyle = L.inkOf(col); ctx.lineWidth = w + 1.2 * L.pk(); ctx.stroke(); ink(ctx, col, w); }
  function faint(ctx, col, w, a) { const A = L.alpha(); ctx.globalAlpha = Math.max(0, Math.min(1, a)) * A; ink(ctx, col, w); ctx.globalAlpha = A; }
  function blob(ctx, col) { ctx.strokeStyle = L.inkOf(col); ctx.lineWidth = 1.2 * L.pk(); ctx.stroke(); ctx.fillStyle = col; ctx.fill(); pen(ctx); }   // overlapping shapes under one outline
  function tint(ctx, col, a) { const A = L.alpha(); ctx.globalAlpha = Math.max(0, Math.min(1, a)) * A; ctx.fillStyle = col; ctx.fill(); ctx.globalAlpha = A; }   // fill the open path, see-through
  function jab(a, k) { return a < 0 ? 0 : a < k ? easeOut(a / k) : 1 - smooth((a - k) / (1 - k)); }                // a strike: out fast, home slowly
  function rnd(n) { const h = sin(n * 12.9898 + 78.233) * 43758.5453; return h - Math.floor(h); }
  function qx(a, b, c, q) { const m = 1 - q; return m * m * a + 2 * m * q * b + q * q * c; }                     // a point along a curve
  // the stretch of a curve from a to b (0..1 along it), added to the open path
  function subq(ctx, x0, y0, cx, cy, x1, y1, a, b) {
    const m = (1 - a) * (1 - b), k = a * (1 - b) + b * (1 - a), n = a * b;
    ctx.moveTo(qx(x0, cx, x1, a), qx(y0, cy, y1, a)); ctx.quadraticCurveTo(m * x0 + k * cx + n * x1, m * y0 + k * cy + n * y1, qx(x0, cx, x1, b), qx(y0, cy, y1, b));
  }
  // a closed, rounded outline through a ring of points
  function loop(ctx, p) {
    const n = p.length; ctx.beginPath(); ctx.moveTo((p[n - 2] + p[0]) / 2, (p[n - 1] + p[1]) / 2);
    for (let i = 0; i < n; i += 2) { const j = (i + 2) % n; ctx.quadraticCurveTo(p[i], p[i + 1], (p[i] + p[j]) / 2, (p[i + 1] + p[j + 1]) / 2); }
    ctx.closePath();
  }
  // the same from one half (nose to tail along the left side), mirrored
  const LP = [];
  function sym(ctx, h) {
    LP.length = 0; const n = h.length;
    for (let i = 0; i < n; i += 2) LP.push(h[i], h[i + 1]);
    for (let i = n - 2; i >= 0; i -= 2) if (h[i + 1] !== 0) LP.push(h[i], -h[i + 1]);
    loop(ctx, LP);
  }
  // round dots from a list of x, y, r: one path, one fill (my: mirrored to the other side as well)
  function dots(ctx, a, col, my) {
    ctx.beginPath();
    for (let i = 0; i < a.length; i += 3) { ctx.moveTo(a[i] + a[i + 2], a[i + 1]); ctx.arc(a[i], a[i + 1], a[i + 2], 0, TAU); if (my) { ctx.moveTo(a[i] + a[i + 2], -a[i + 1]); ctx.arc(a[i], -a[i + 1], a[i + 2], 0, TAU); } }
    ctx.fillStyle = col; ctx.fill();
  }
  function leaf(ctx, x0, y0, x1, y1, w, bend) {                       // the path of a tuft, a quill or a flame from root to tip
    const dx = x1 - x0, dy = y1 - y0, len = Math.sqrt(dx * dx + dy * dy) || 1, nx = -dy / len, ny = dx / len, mx = x0 + dx * 0.45 + nx * (bend || 0), my = y0 + dy * 0.45 + ny * (bend || 0);
    ctx.moveTo(x0, y0); ctx.quadraticCurveTo(mx + nx * w, my + ny * w, x1, y1); ctx.quadraticCurveTo(mx - nx * w, my - ny * w, x0, y0);
  }
  function puff(ctx, x, y, rx, ry, n, d, fill) {                     // a scalloped edge: plumage, shag
    ctx.beginPath(); ctx.moveTo(x + rx, y);
    for (let i = 1; i <= n; i++) { const a = i * TAU / n, m = a - PI / n; ctx.quadraticCurveTo(x + cos(m) * rx * (1 + d), y + sin(m) * ry * (1 + d), x + cos(a) * rx, y + sin(a) * ry); }
    ctx.closePath(); FS(ctx, fill);
  }
  // a tapering body along a spine (point 0 at the front)
  function spine(n) { return { n: 0, x: new Float64Array(n), y: new Float64Array(n), w: new Float64Array(n) }; }
  const EX = new Float64Array(64), EY = new Float64Array(64);
  let FX = 1, FY = 0;                                                 // the way a spine points at one of its points; its right is (-FY, FX)
  function dirAt(q, i) {
    const a = i > 0 ? i - 1 : 0, b = i < q.n - 1 ? i + 1 : q.n - 1;
    const dx = q.x[a] - q.x[b], dy = q.y[a] - q.y[b], d = Math.sqrt(dx * dx + dy * dy) || 1; FX = dx / d; FY = dy / d;
  }
  function ribbon(ctx, q, fill, noStroke, wk) {
    const n = q.n, m = wk || 1, e = n - 1;
    for (let i = 0; i < n; i++) { dirAt(q, i); const w = q.w[i] * m; EX[i] = q.x[i] - FY * w; EY[i] = q.y[i] + FX * w; EX[n + i] = q.x[i] + FY * w; EY[n + i] = q.y[i] - FX * w; }
    ctx.beginPath(); ctx.moveTo(EX[0], EY[0]);
    for (let i = 1; i < e; i++) ctx.quadraticCurveTo(EX[i], EY[i], (EX[i] + EX[i + 1]) / 2, (EY[i] + EY[i + 1]) / 2);
    ctx.lineTo(EX[e], EY[e]);
    dirAt(q, e); ctx.quadraticCurveTo(q.x[e] - FX * q.w[e] * m * 2, q.y[e] - FY * q.w[e] * m * 2, EX[n + e], EY[n + e]);
    for (let i = e - 1; i > 0; i--) ctx.quadraticCurveTo(EX[n + i], EY[n + i], (EX[n + i] + EX[n + i - 1]) / 2, (EY[n + i] + EY[n + i - 1]) / 2);
    ctx.lineTo(EX[n], EY[n]);
    dirAt(q, 0); ctx.quadraticCurveTo(q.x[0] + FX * q.w[0] * m * 2, q.y[0] + FY * q.w[0] * m * 2, EX[0], EY[0]);
    ctx.closePath(); if (noStroke) { ctx.fillStyle = fill; ctx.fill(); } else FS(ctx, fill);
  }
  // the stride: GAMP is 0 standing, up to 1 on the move; GSTEP the phase the legs keep
  let GAMP = 0, GSTEP = 0;
  function gait(S) { GAMP = Math.sqrt(S.walk * S.walk + S.bounce * S.bounce); GSTEP = GAMP > 0 ? S.t * (S.u && S.u.moving ? 9.2 : 7.4) + S.id * 1.7 : 0; }
  // a pair of eyes at (x, +-y): an iris, a dark pupil, a point of light; shut when down
  function eyes(ctx, S, x, y, r, col, lit, slit) {
    if (S.down) { ctx.beginPath(); ctx.moveTo(x - r, -y); ctx.lineTo(x + r, -y); ctx.moveTo(x - r, y); ctx.lineTo(x + r, y); ink(ctx, OUT, 0.5); return; }
    const c = S.T(col);
    if (lit > 0) { glow(ctx, x, -y, r * 2 + lit, c, 0.3 + lit * 0.12); glow(ctx, x, y, r * 2 + lit, c, 0.3 + lit * 0.12); }
    ctx.fillStyle = OUT; ctx.beginPath(); ctx.arc(x, -y, r + 0.22, 0, TAU); ctx.moveTo(x + r + 0.22, y); ctx.arc(x, y, r + 0.22, 0, TAU); ctx.fill();
    ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x, -y, r, 0, TAU); ctx.moveTo(x + r, y); ctx.arc(x, y, r, 0, TAU); ctx.fill();
    ctx.fillStyle = '#16100c'; ctx.beginPath();
    if (slit) { ctx.ellipse(x + r * 0.15, -y, r * 0.3, r * 0.8, 0, 0, TAU); ctx.ellipse(x + r * 0.15, y, r * 0.3, r * 0.8, 0, 0, TAU); }
    else { ctx.arc(x + r * 0.2, -y, r * 0.52, 0, TAU); ctx.moveTo(x + r * 0.72, y); ctx.arc(x + r * 0.2, y, r * 0.52, 0, TAU); }
    ctx.fill();
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(x + r * 0.1, -y - r * 0.35, r * 0.3, 0, TAU); ctx.arc(x + r * 0.1, y - r * 0.35, r * 0.3, 0, TAU); ctx.fill();
  }
  // burning eyes: a halo and a bright point
  function fireEyes(ctx, x, y, r, col, a) { for (const s of [-1, 1]) { glow(ctx, x, s * y, r * 2.4, col, 0.38 * a); glow(ctx, x, s * y, r, col, 1); } }
  function shut(ctx, x, y, r) { ctx.beginPath(); ctx.moveTo(x - r, -y); ctx.lineTo(x + r, -y); ctx.moveTo(x - r, y); ctx.lineTo(x + r, y); ctx.stroke(); }
  // the pale flash of a bite or a cut
  function snap(ctx, x, y, r, k) {
    if (k <= 0.05) return;
    ctx.beginPath(); ctx.arc(x, y, r, -1.15, 1.15); ctx.arc(x, y, r * 0.55, 1.15, -1.15, true); ctx.closePath(); tint(ctx, '#ffffff', 0.6 * k);
  }
  // claw marks raked across the air in front
  function rakes(ctx, x, y, r, k, col, n) {
    if (k <= 0.05) return;
    for (let i = 0; i < (n || 3); i++) { const o = (i - ((n || 3) - 1) / 2) * 1.5; ctx.beginPath(); ctx.arc(x - r + o * 0.3, y + o, r, -0.75, 0.75); faint(ctx, col, 0.9 - abs(o) * 0.12, k); }
  }
  // three rings of a roar, spreading as it fades
  function rings(ctx, x, y, r0, span, k, col, w, half) {
    for (let j = 0; j < 3; j++) {
      const q = ((1 - k) * 1.1 + j * 0.3) % 1;
      ctx.beginPath(); ctx.arc(x, y, r0 + q * span, -half, half); faint(ctx, col, w * (1 - q * 0.5), k * (1 - q) * 0.9);
    }
  }
  // tongues of fire from a row of roots (set in FXS... first): each from its root toward its angle, darkest outside; merged:
  // all of them under one outline, run together into one flame
  const FXS = new Float64Array(16), FYS = new Float64Array(16), FAS = new Float64Array(16), FLS = new Float64Array(16), FWS = new Float64Array(16);
  function tongues(ctx, n, c0, c1, c2, merged) {
    for (let pass = 0; pass < 3; pass++) {
      const sc = pass === 0 ? 1 : pass === 1 ? 0.68 : 0.4, wk = pass === 0 ? 1 : pass === 1 ? 0.62 : 0.36;
      ctx.beginPath();
      for (let i = 0; i < n; i++) { const l = FLS[i] * sc; if (l > 0.2) leaf(ctx, FXS[i], FYS[i], FXS[i] + cos(FAS[i]) * l, FYS[i] + sin(FAS[i]) * l, FWS[i] * wk, 0); }
      if (pass === 0) { if (merged) blob(ctx, c0); else FS(ctx, c0); } else { ctx.fillStyle = pass === 1 ? c1 : c2; ctx.fill(); }
    }
  }

  // ================= the skunk =================
  // Low and broad in the haunch, black, a bold white stripe parting down its back; a great plume of a tail carried behind,
  // raised to warn (it stamps), and on the cast thrown up over its back while a cloud of musk rolls out ahead of it.
  const SK_T = spine(12), SK_W = spine(12);
  // the tail's line (its two guide points and its tip, x and y): lying behind, raised, thrown over the back
  const SK_REST = [-10.2, 0, -13.6, 0, -16.6, 0], SK_WARN = [-10, -2.8, -11.8, -3.8, -9.6, -3], SK_OVER = [-10, -4, -6, -5.6, 1.4, -2.6];
  CUSTOM.skunk = function (ctx, S) {
    const k = S.k, P = S.P, T = S.T, t = S.t, id = S.id, down = S.down;
    gait(S);
    const bite = jab(S.atk, 0.28), wind = down ? 0 : S.wind, cast = down ? 0 : S.cast, walk = down ? 0 : S.walk;
    const fur = P.cloth, furD = P.clothD, white = T(k.stripe), sheen = T(k.sheen), musk = T(k.musk), muskD = T(k.muskD), claw = T(k.claw);
    const spray = cast > 0 ? smooth(clamp01(cast * 1.8)) : 0;                     // up and over at once, held through most of the cast
    const up = down ? 0 : Math.max(wind * 0.6, spray, 0.06 + 0.05 * sin(t * 0.9 + id));
    const fan = 1 + wind * 0.2 + spray * 0.28, side = id & 1 ? 1 : -1, Wd = 1 + wind * 0.08;
    ctx.translate(0.8 + bite * 2.4 - wind * 0.8, 0);
    // ---- the tail's line, from the rump
    const A = up < 0.6 ? SK_REST : SK_WARN, B = up < 0.6 ? SK_WARN : SK_OVER, q = up < 0.6 ? smooth(up / 0.6) : smooth((up - 0.6) / 0.4);
    const sw = down ? 0 : sin(t * 1.5 + id) * 0.9 * (1 - up) + walk * 0.8, R0 = -5.9;
    const x1 = lerp(A[0], B[0], q), y1 = lerp(A[1], B[1], q) * side + sw * 0.5, x2 = lerp(A[2], B[2], q), y2 = lerp(A[3], B[3], q) * side + sw * 1.3;
    const x3 = lerp(A[4], B[4], q), y3 = lerp(A[5], B[5], q) * side + sw * 2.2, n = 12;
    for (let i = 0; i < n; i++) {
      const s = i / (n - 1), m = 1 - s;
      SK_T.x[i] = m * m * m * R0 + 3 * m * m * s * x1 + 3 * m * s * s * x2 + s * s * s * x3;
      SK_T.y[i] = 3 * m * m * s * y1 + 3 * m * s * s * y2 + s * s * s * y3 + (down ? sin(s * 2.4 + id) * 2.2 * s : 0);
      SK_T.w[i] = (1.15 + 3.2 * sin(PI * (0.05 + s * 0.88))) * fan * (1 + up * 0.18 * s);
      SK_W.x[i] = SK_T.x[i]; SK_W.y[i] = SK_T.y[i]; SK_W.w[i] = SK_T.w[i] * (0.44 - 0.2 * s);
    }
    SK_T.n = n; SK_W.n = n;
    const tail = function () {
      ctx.beginPath();                                                // long hair standing off its edges, combed toward the tip
      for (let i = 2; i < n - 1; i++) {
        dirAt(SK_T, i);
        for (const s of [-1, 1]) { const w = SK_T.w[i] * 0.88, bx = SK_T.x[i] - FY * s * w, by = SK_T.y[i] + FX * s * w, l = (0.8 + rnd(i * 3.1 + s + id) * 0.7) * fan; leaf(ctx, bx + FX * 0.6, by + FY * 0.6, bx - FX * l * 1.1 - FY * s * l * 0.45, by - FY * l * 1.1 + FX * s * l * 0.45, 0.6, 0); }
      }
      FS(ctx, fur);
      ribbon(ctx, SK_T, fur);
      ribbon(ctx, SK_W, white, true);
      ctx.beginPath();                                                // a few dark hairs through the white; a white tip
      for (let i = 3; i < n - 2; i += 2) { dirAt(SK_T, i); const w = SK_W.w[i] * 0.35 * (i & 2 ? 1 : -1); ctx.moveTo(SK_T.x[i] - FY * w, SK_T.y[i] + FX * w); ctx.lineTo(SK_T.x[i] - FY * w - FX * 1.4, SK_T.y[i] + FX * w - FY * 1.4); }
      faint(ctx, furD, 0.3, 0.5);
      dirAt(SK_T, n - 1);
      ctx.beginPath(); leaf(ctx, SK_T.x[n - 4], SK_T.y[n - 4], SK_T.x[n - 1] - FX * 1.4, SK_T.y[n - 1] - FY * 1.4, SK_T.w[n - 2] * 0.5, 0); ctx.fillStyle = white; ctx.fill();
    };
    const over = up > 0.42;
    if (!over) tail();
    // ---- legs: short, the forefeet long-clawed for digging; on the wind-up it stamps them
    for (let j = 0; j < 4; j++) {
      const s = j & 1 ? 1 : -1, hind = j > 1, st = (hind ? -walk : walk) * s * 2.2;
      const stamp = !hind && wind > 0.15 ? Math.max(0, sin(t * 12 + (s > 0 ? 0 : PI))) * wind : 0;
      const bx = hind ? -4.4 : 3.2, px = hind ? -5 + st - bite * 0.8 : 4.1 + st + bite * 1.6 - stamp * 0.5, py = s * (down ? (hind ? 5.8 : 5) : hind ? 4.5 : 3.6);
      limb(ctx, bx, s * (hind ? 2.8 : 2), px, py, hind ? 1.7 : 1.5, furD);
      const ps = 1 + stamp * 0.3;
      ell(ctx, px + 0.3, py, 1.15 * ps, 0.9 * ps, fur);
      ctx.beginPath(); for (const c of [-0.42, 0, 0.42]) { ctx.moveTo(px + 1.25 * ps, py + c); ctx.lineTo(px + (hind ? 1.75 : 2.2) * ps, py + c * 1.2); } ink(ctx, claw, 0.3);
    }
    // ---- the body: narrow at the shoulder, broad and low at the haunch; a gloss on the black
    sym(ctx, [5.6, 0, 5, -2.1 * Wd, 2.8, -3 * Wd, -0.4, -3.9 * Wd, -3.4, -4.5 * Wd, -5.7, -4 * Wd, -7, -2.1 * Wd, -7.3, 0]); FS(ctx, fur);
    ctx.beginPath(); for (const s of [-1, 1]) { ctx.moveTo(1.2, s * 3.1 * Wd); ctx.quadraticCurveTo(-2.6, s * 4.1 * Wd, -5.8, s * 3.3 * Wd); } faint(ctx, sheen, 0.55, 0.5);
    // the white: a cap on the nape, parting into two broad stripes down the back that meet again over the rump
    ctx.beginPath(); ctx.moveTo(5.1, 0);
    ctx.quadraticCurveTo(4.5, -2 * Wd, 2.2, -2.5 * Wd); ctx.quadraticCurveTo(-1.8, -3.25 * Wd, -5, -2.7 * Wd); ctx.quadraticCurveTo(-6.7, -2.1 * Wd, -7.1, -0.5);
    ctx.lineTo(-7.1, 0.5); ctx.quadraticCurveTo(-6.7, 2.1 * Wd, -5, 2.7 * Wd); ctx.quadraticCurveTo(-1.8, 3.25 * Wd, 2.2, 2.5 * Wd); ctx.quadraticCurveTo(4.5, 2 * Wd, 5.1, 0);
    ctx.closePath(); FS(ctx, white);
    ctx.beginPath(); ctx.moveTo(2.7, 0); ctx.quadraticCurveTo(1.6, -1.05 * Wd, -0.6, -1.3 * Wd); ctx.quadraticCurveTo(-3.4, -1.45 * Wd, -4.9, 0);
    ctx.quadraticCurveTo(-3.4, 1.45 * Wd, -0.6, 1.3 * Wd); ctx.quadraticCurveTo(1.6, 1.05 * Wd, 2.7, 0); ctx.closePath(); FS(ctx, fur);
    if (over) tail();
    // ---- the head: small and pointed, a thin white blaze up the face
    const gape = Math.max(bite * 0.9, wind * 0.4);
    SV(ctx); ctx.translate(5.6 + bite * 1.2 - wind * 0.4, down ? 0.6 : walk * 0.15); RT(ctx, down ? 0.5 : S.look * 0.6);
    for (const s of [-1, 1]) { ell(ctx, -0.4, s * 1.95, 0.85, 0.75, fur); dots(ctx, [-0.35, s * 1.95, 0.36], sheen); }
    if (gape > 0.12) {                                                 // a small red mouth, small sharp teeth
      ctx.beginPath(); ctx.ellipse(4.2, 0, 1.4, 0.45 + gape * 0.8, 0, 0, TAU); ctx.fillStyle = T('#5a1820'); ctx.fill(); ctx.stroke();
      ctx.fillStyle = T('#ffffff'); ctx.beginPath(); for (const s of [-1, 1]) for (const x of [3.7, 4.7]) { ctx.moveTo(x - 0.22, s * (0.4 + gape * 0.7)); ctx.lineTo(x, s * (0.1 + gape * 0.35)); ctx.lineTo(x + 0.22, s * (0.4 + gape * 0.7)); } ctx.fill();
    }
    sym(ctx, [4.5, 0, 3.9, -0.85 - gape * 0.25, 2.2, -1.75, 0.2, -2.25, -1.2, -1.85, -1.8, 0]); FS(ctx, fur);
    ctx.beginPath(); leaf(ctx, -1.6, 0, 3.8, 0, 0.62, 0); ctx.fillStyle = white; ctx.fill();
    dots(ctx, [4.5, 0, 0.5], T('#140e10')); dots(ctx, [4.35, -0.18, 0.16], T('#8a7a80'));
    ctx.beginPath(); for (const s of [-1, 1]) { ctx.moveTo(3.6, s * 0.7); ctx.lineTo(4.8, s * 1.9); ctx.moveTo(3.4, s * 0.9); ctx.lineTo(4.2, s * 2.3); } faint(ctx, T('#ffffff'), 0.14, 0.5);
    eyes(ctx, S, 1.3, 1.2, 0.42, k.eye, wind * 0.4 + spray * 0.3);
    snap(ctx, 4.6, 0, 2.2, bite);
    RS(ctx);
    if (down) return;
    // ---- the stink that always hangs about it
    for (let i = 0; i < 2; i++) {
      const ph = (t * 0.42 + i * 0.5 + id * 0.17) % 1, j = n - 3 - i * 3, s = i ? side : -side;
      dirAt(SK_T, j);
      const w = SK_T.w[j] + 0.9 + ph * 3.2, bx = SK_T.x[j] - FY * s * w, by = SK_T.y[j] + FX * s * w;
      ctx.beginPath(); ctx.moveTo(bx, by);
      for (let m = 1; m <= 5; m++) { const d = m * 0.6, wv = sin(m * 1.7 + t * 5 + i * 2) * 0.55; ctx.lineTo(bx - FY * s * d + FX * wv, by + FX * s * d + FY * wv); }
      faint(ctx, musk, 0.5, (1 - ph) * Math.min(1, ph * 6) * 0.6);
    }
    // ---- Musk Spray: from under the tail, over its back and out ahead, rolling into a cloud
    if (cast > 0.02) {
      const g = 1 - cast, a = Math.min(1, cast * 4);
      ctx.beginPath(); ctx.moveTo(SK_T.x[n - 1], SK_T.y[n - 1]); ctx.quadraticCurveTo(6, -side, 10 + g * 6, 0); faint(ctx, musk, 1.6 + g, a * 0.5);
      for (let i = 0; i < 8; i++) {
        const ang = (i / 7 - 0.5) * 1.6 + (rnd(i * 2.3 + id) - 0.5) * 0.3, r = 7 + g * (6 + rnd(i * 1.7 + id) * 7) + (i & 1) * 2;
        const x = 4 + cos(ang) * r, y = sin(ang) * r;
        glow(ctx, x, y, 2.4 + g * 3, musk, a * (0.5 - g * 0.25));
        ctx.beginPath(); ctx.arc(x, y, 1.4 + g * 2.4, 0, TAU); faint(ctx, muskD, 0.45, a * (0.7 - g * 0.4));
      }
    }
  };

  // ================= the cassowary =================
  // A great black heap of hair-like plumes on two scaly grey legs; a long bright blue neck, red down the nape and two red
  // wattles at the throat; a horn casque on its head; on each foot an inner claw as long as a dagger. It kicks: with one
  // foot, and on the cast with both, leaping in.
  function ckfoot(ctx, x, y, s, a, spread, leg, claw, big) {         // a foot of three toes forward, the inner one with the dagger
    SV(ctx); ctx.translate(x, y); RT(ctx, a);
    for (let i = -1; i <= 1; i++) {
      const ta = i * (0.42 + spread * 0.2), len = i === 0 ? 2.2 : 1.7, tx = cos(ta) * len, ty = sin(ta) * len;
      limb(ctx, 0, 0, tx, ty, 0.78, leg);
      const inner = i === -s, cl = inner ? (big ? 3.3 : 2.5) : 0.75, ca = ta + (inner ? s * 0.16 : 0), bw = inner ? 0.5 : 0.3;
      ctx.beginPath(); ctx.moveTo(tx - sin(ta) * bw, ty + cos(ta) * bw);
      ctx.quadraticCurveTo(tx + cos(ca) * cl * 0.6 - sin(ca) * bw * 0.5, ty + sin(ca) * cl * 0.6 + cos(ca) * bw * 0.5, tx + cos(ca) * cl, ty + sin(ca) * cl);
      ctx.quadraticCurveTo(tx + cos(ca) * cl * 0.4 + sin(ca) * bw * 0.3, ty + sin(ca) * cl * 0.4 - cos(ca) * bw * 0.3, tx + sin(ta) * bw, ty - cos(ta) * bw); ctx.closePath(); FS(ctx, claw);
    }
    ell(ctx, -0.2, 0, 0.85, 0.75, leg);
    RS(ctx);
  }
  // a scaly shank from the knee down to the foot
  function shank(ctx, x0, y0, x1, y1, w, leg, scale) {
    limb(ctx, x0, y0, x1, y1, w, leg);
    const dx = x1 - x0, dy = y1 - y0, l = Math.sqrt(dx * dx + dy * dy) || 1, nx = -dy / l * w * 0.42, ny = dx / l * w * 0.42;
    ctx.beginPath(); for (let q = 0.2; q < 0.9; q += 0.17) { const x = x0 + dx * q, y = y0 + dy * q; ctx.moveTo(x - nx, y - ny); ctx.quadraticCurveTo(x + dx / l * 0.3, y + dy / l * 0.3, x + nx, y + ny); } faint(ctx, scale, 0.22, 0.7);
  }
  CUSTOM.cassowary = function (ctx, S) {
    const k = S.k, P = S.P, T = S.T, t = S.t, id = S.id, down = S.down;
    gait(S);
    const kick = jab(S.atk, 0.26), wind = down ? 0 : S.wind, cast = down ? 0 : S.cast, dk = cast > 0 ? smooth(clamp01(cast * 1.4)) : 0;
    const walk = down ? 0 : S.walk, plume = P.cloth, sheen = T(k.sheen), blue = T(k.blue), scale = T(k.scale), red = T(k.red), casque = T(k.casque), beak = T(k.beak), leg = T(k.leg), claw = T(k.claw), quill = T(k.quill), white = T('#ffffff');
    const side = id & 1 ? 1 : -1, bob = down ? 0 : GAMP > 0 ? sin(GSTEP + 0.6) * 0.8 : sin(t * 1.2 + id) * 0.3;
    const fluff = wind * 0.5 + dk * 0.7 + kick * 0.25;
    ctx.translate(kick * 1.4 - wind * 1.2 + dk * 2.2 - 0.6, 0);
    if (dk > 0.01) { const z = 1 + dk * 0.07; ctx.scale(z, z); }
    // ---- the feet it stands on: under the plumes, only the toes showing ahead of it
    for (const s of [-1, 1]) {
      if (dk > 0.05 || (s === side && kick > 0.05)) continue;
      const st = down ? 0 : walk * s * 2.6, lift = s === side ? wind : 0;
      const fx = (down ? 0.2 : 3.2) + st - lift * 2.2, fy = s * (down ? 5.2 : 2.6 - lift * 0.4);
      shank(ctx, 0.2, s * 1.9, fx - 0.5, fy, 1.25, leg, scale);
      ckfoot(ctx, fx, fy, s, down ? s * 1.1 : s * 0.1, 0, leg, claw, false);
    }
    // ---- the plumes of the rump, hanging long behind it like hair; then the heap of them
    ctx.beginPath(); for (let i = -4; i <= 4; i++) { const y = i * 0.95, sw = down ? 0 : sin(t * 2 + i + id) * 0.35 + walk * 0.3; leaf(ctx, -5.6, y * 0.85, -10 + abs(i) * 0.55 - fluff * 0.6 + (i & 1) * 0.8, y * 1.3 + sw, 0.75, i * 0.12); } FS(ctx, plume);
    const RX = 6 + fluff * 0.3, RY = 4.6 + fluff * 0.45, CX = -1.6;
    puff(ctx, CX, 0, RX, RY, 26, 0.05 + fluff * 0.05, plume);
    // the hair of it, long and combed back from the neck: two tones of gloss
    for (let pass = 0; pass < 2; pass++) {
      ctx.beginPath();
      for (let j = 0; j < 6; j++) for (const s of [-1, 1]) {
        const o = pass * 0.3, sx = 3 - j * 0.55 - o * 2, sy = s * (0.25 + j * 0.64 + o), ex = sx - 5.2 + j * 0.3 - o, ey = s * (0.55 + j * 0.7 + o * 1.4);
        ctx.moveTo(sx, sy); ctx.quadraticCurveTo(sx - 2.2, s * (abs(sy) + 0.5), ex, ey);
      }
      faint(ctx, pass ? quill : sheen, pass ? 0.4 : 0.34, pass ? 0.8 : 0.85);
    }
    // ---- the wings: two bare black quills along each flank
    ctx.beginPath(); for (const s of [-1, 1]) { leaf(ctx, 0.4, s * 3.6, -3.4 - fluff * 0.5, s * (5.1 + fluff * 0.5), 0.26, 0); leaf(ctx, -0.6, s * 3.9, -4.4 - fluff * 0.5, s * (5.2 + fluff * 0.6), 0.24, 0); } FS(ctx, quill);
    // ---- the kick: one leg thrown out ahead, toes spread, the dagger leading; both on the cast
    for (const s of [-1, 1]) {
      const kk = dk > 0.05 ? dk : s === side ? kick : 0;
      if (kk <= 0.05) continue;
      const fx = 3.4 + kk * 6, fy = s * (2.4 + kk * (dk > 0.05 ? 0.5 : 0.9));
      shank(ctx, 2.8, s * 2.4, fx - 0.5, fy, 1.3, leg, scale);
      ckfoot(ctx, fx, fy, s, -s * 0.1, kk * 0.7, leg, claw, true);
    }
    // ---- the neck: long and bright blue, red down the nape, the wattles hanging at the throat
    const x0 = 2.6, hx = 10.4 + bob * 0.5 + kick * 0.6 - wind * 1.8 - dk * 0.6 + (down ? -1.6 : 0), hy = down ? side * 3.6 : S.look * 1.2;
    const cx = 6.4 - wind * 0.8, cy = down ? side * 1.3 : -side * wind * 1.6 + S.look * 0.3;
    const wx = qx(x0, cx, hx - 0.6, 0.8), wy = qx(0, cy, hy, 0.8), wsw = down ? 0 : sin(t * 3 + id) * 0.25 + walk * 0.3;
    for (const s of [-1, 1]) ell(ctx, wx - 0.4 - abs(wsw) * 0.4, wy + s * 1.15 + wsw * 0.3, 0.9, 0.58, red, s * 0.4);
    ctx.beginPath(); ctx.moveTo(x0, 0); ctx.quadraticCurveTo(cx, cy, hx - 0.6, hy); inked(ctx, blue, 2.2);
    ctx.beginPath(); subq(ctx, x0, 0, cx, cy, hx - 0.6, hy, 0.12, 0.9); ink(ctx, red, 0.95);
    ctx.beginPath(); subq(ctx, x0, 0, cx, cy, hx - 0.6, hy, 0.35, 0.85); faint(ctx, T('#ffffff'), 0.22, 0.35);
    ctx.beginPath(); for (let i = -2; i <= 2; i++) leaf(ctx, 1.8, i * 0.95, 4.2 - abs(i) * 0.45, i * 1.3, 0.8, 0); FS(ctx, plume);      // a ruff of plumes at its root
    // ---- the head: bare blue face, a black bill, the horn casque rising along it
    SV(ctx); ctx.translate(hx, hy); RT(ctx, Math.atan2(hy - cy, hx - 0.6 - cx) * 0.7 + (down ? 0.5 : S.look * 0.3));
    ell(ctx, 0, 0, 1.75, 1.42, blue);
    poly(ctx, [0.9, -0.66, 4.5 + kick * 0.2, 0, 0.9, 0.66], beak);
    ctx.beginPath(); ctx.moveTo(1.3, 0); ctx.lineTo(3.8, 0); faint(ctx, T('#000000'), 0.25, 0.6);
    ctx.beginPath(); ctx.moveTo(2.7, 0); ctx.quadraticCurveTo(1.5, -0.95, -1, -0.82); ctx.quadraticCurveTo(-2.3, 0, -1, 0.82); ctx.quadraticCurveTo(1.5, 0.95, 2.7, 0); ctx.closePath(); FS(ctx, casque);
    ctx.beginPath(); ctx.moveTo(2.2, 0); ctx.quadraticCurveTo(0.4, -0.14, -1.6, 0); faint(ctx, T(k.casqueL), 0.42, 0.85);
    eyes(ctx, S, 0.4, 1.18, 0.36, k.eye, wind * 0.5 + dk * 0.6);
    RS(ctx);
    if (down) return;
    // ---- the cuts of the kick, and the Dagger Kick's blow landing: a burst, stars of the stun
    if (kick > 0.3) rakes(ctx, 13.4, side * 3.2, 4.6, (kick - 0.3) * 1.4, white, 3);
    if (dk > 0.1) {
      const bx = 13.2;
      ctx.beginPath(); for (let i = 0; i <= 12; i++) { const a = i * TAU / 12 + id, r = i & 1 ? 1.5 : 3.6 + rnd(i + id) * 1.4; if (i) ctx.lineTo(bx + cos(a) * r, sin(a) * r); else ctx.moveTo(bx + cos(a) * r, sin(a) * r); }
      ctx.closePath(); tint(ctx, white, dk * 0.75); faint(ctx, red, 0.5, dk);
      ctx.beginPath(); for (let i = 0; i < 3; i++) { const a = t * 5 + i * TAU / 3, x = bx + cos(a) * 3.4, y = sin(a) * 2.2 - 3.4, r = 0.75; ctx.moveTo(x + r, y); ctx.lineTo(x + r * 0.3, y + r * 0.3); ctx.lineTo(x, y + r); ctx.lineTo(x - r * 0.3, y + r * 0.3); ctx.lineTo(x - r, y); ctx.lineTo(x - r * 0.3, y - r * 0.3); ctx.lineTo(x, y - r); ctx.lineTo(x + r * 0.3, y - r * 0.3); ctx.closePath(); }
      tint(ctx, T('#ffe890'), dk);
    }
  };

  // ================= the wolverine =================
  // Stocky and low, dark brown, a pale band running back along either flank to meet over the rump; a pale band across the
  // brow over a dark muzzle, teeth always half bared, long pale claws. It grows wilder as it is hurt; on the cast it goes
  // berserk: blood spent, every hair on end, eyes red.
  const WV_B = spine(9), WV_S = spine(7), WV_D = spine(8), WV_R = spine(6), WV_W = [3.1, 3.85, 4.25, 4.45, 4.5, 4.4, 4.1, 3.5, 2.5], WV_DK = [0.97, 0.97, 0.95, 0.8, 0.68, 0.62, 0.58, 0.5];
  const WV_HEAD = [5.2, 0, 4.9, -1.3, 3, -2.15, 0.6, -3, -1.5, -2.75, -2.4, 0];
  CUSTOM.wolverine = function (ctx, S) {
    const k = S.k, P = S.P, T = S.T, t = S.t, id = S.id, down = S.down, u = S.u;
    gait(S);
    const maul = jab(S.atk, 0.26), wind = down ? 0 : S.wind, cast = down ? 0 : S.cast, rage = cast > 0 ? smooth(clamp01(cast * 1.5)) : 0;
    const hurt = !down && u && u.maxHp > 0 && u.hp > 0 ? clamp01(1 - u.hp / u.maxHp) : 0;
    const zerk = !down && u && u.mightT > 0 && u.hasteT > 0 ? Math.min(1, u.mightT * 2) : 0;           // still berserk: faster and harder at once
    const bristle = Math.max(wind * 0.7, rage, hurt * 0.65, maul * 0.35, zerk * 0.8), heat = Math.max(rage, (hurt - 0.4) * 0.6, zerk * 0.6);
    const walk = down ? 0 : S.walk, run = down ? 0 : Math.min(1, GAMP), hump = run * (0.5 + 0.5 * sin(GSTEP));
    const fur = P.cloth, dark = P.clothD, band = T(k.band), brow = T(k.brow), mask = T(k.mask), claw = T(k.claw), blood = T(k.blood), red = T(k.rage), white = T('#ffffff');
    const side = id & 1 ? 1 : -1, n = 9;
    ctx.translate(0.4 + maul * 3 - wind * 1.6 + rage * 0.6, 0);
    if (heat > 0.02) glow(ctx, 0, 0, 12 + rage * 5, red, heat * 0.24);
    for (let i = 0; i < n; i++) {
      const s = i / (n - 1);
      WV_B.x[i] = (4.8 - s * 11.6) * (1 - hump * 0.1 - wind * 0.05);
      WV_B.y[i] = down ? sin(s * 2.4 + id) * 1.8 : S.look * 1.2 * (1 - s) * (1 - s);
      WV_B.w[i] = WV_W[i] * (1 + hump * 0.07 + wind * 0.06 + rage * 0.05);
    }
    WV_B.n = n;
    for (let i = 0; i < 8; i++) {
      if (i < 7) { WV_S.x[i] = WV_B.x[i + 2]; WV_S.y[i] = WV_B.y[i + 2]; WV_S.w[i] = WV_B.w[i + 2] * 0.86; }
      WV_D.x[i] = WV_B.x[i]; WV_D.y[i] = WV_B.y[i]; WV_D.w[i] = WV_B.w[i] * WV_DK[i];
      if (i < 6) { WV_R.x[i] = WV_B.x[i]; WV_R.y[i] = WV_B.y[i]; WV_R.w[i] = (0.4 + bristle * 0.5) * (1 - i * 0.12); }
    }
    WV_S.n = 7; WV_D.n = 8; WV_R.n = 6;
    // ---- the tail: short and bushy
    const tw = down ? 1.4 : sin(t * 2.2 + id) * 0.8 + walk * 0.6, tx = WV_B.x[n - 1] - 4.4, tb = 1 + bristle * 0.35;
    ctx.beginPath(); leaf(ctx, WV_B.x[n - 1] + 1.2, 0, tx, tw * 1.4, 1.9 * tb, tw * 0.3); FS(ctx, dark);
    // ---- legs: thick, great paws, long pale claws; one forepaw thrown out to maul
    for (let j = 0; j < 4; j++) {
      const s = j & 1 ? 1 : -1, hind = j > 1, st = (hind ? -walk : walk) * s * 2.6, rk = !hind && s === side ? maul : 0;
      const bx = hind ? -4.6 : 2.8, px = hind ? -5.6 + st - maul * 1.2 + wind * 0.6 : 4.5 + st + maul * 1.4 + rk * 3.6 - wind * 0.9;
      const py = s * (down ? (hind ? 6 : 5.6) : (hind ? 5 : 4.9) - rk * 1.1);
      limb(ctx, bx, s * 2.4, px, py, 2.4, dark);
      ell(ctx, px + 0.4, py, 1.65, 1.35, dark);
      const cl = hind ? 0.8 : 1.35 + rk * 0.6 + bristle * 0.2;
      ctx.beginPath(); for (let c = -1.5; c <= 1.5; c++) { const yy = py + c * 0.5, ex = px + 1.8 + cl, ey = yy + c * 0.16 + s * 0.3; leaf(ctx, px + 1.5, yy, ex, ey, 0.2, s * 0.12); } FS(ctx, claw);
    }
    // ---- fur standing off its edges: a ruffle at rest, every hair on end in a rage
    ctx.beginPath();
    for (let i = 1; i < n; i++) {
      dirAt(WV_B, i);
      for (const s of [-1, 1]) { const w = WV_B.w[i] * 0.9, bx = WV_B.x[i] - FY * s * w, by = WV_B.y[i] + FX * s * w, l = (0.4 + bristle * 1.6) * (0.7 + rnd(i * 2.7 + s * 1.3 + id) * 0.6); leaf(ctx, bx + FX * 0.6, by + FY * 0.6, bx - FX * l * 0.8 - FY * s * l, by - FY * l * 0.8 + FX * s * l, 0.6, 0); }
    }
    FS(ctx, dark);
    ribbon(ctx, WV_B, fur);
    // the pale band along either flank, widening back to meet over the rump; the dark saddle between
    ribbon(ctx, WV_S, band, true);
    ribbon(ctx, WV_D, dark, true);
    ctx.beginPath();                                                  // the lie of the hair
    for (let i = 2; i < n - 1; i++) { dirAt(WV_B, i); for (const s of [-1, 1]) { const w = WV_B.w[i]; ctx.moveTo(WV_B.x[i] - FY * s * w * 0.55, WV_B.y[i] + FX * s * w * 0.55); ctx.lineTo(WV_B.x[i] - FY * s * w * 0.78 - FX * 1.2, WV_B.y[i] + FX * s * w * 0.78 - FY * 1.2); } }
    faint(ctx, fur, 0.32, 0.7);
    // the hackles: a dark streak down the spine, broadening as its hair rises
    ribbon(ctx, WV_R, T(k.mask), true);
    // ---- the head: broad, short in the muzzle; a pale band across the brow from ear to ear, the muzzle dark; the snarl
    const hx = WV_B.x[0] + 2 + maul * 1.1 - wind * 0.4, hy = WV_B.y[0];
    SV(ctx); ctx.translate(hx, hy); RT(ctx, down ? 0.5 : S.look * 0.5 + (rage > 0 ? sin(t * 22) * 0.06 * rage : 0));
    ctx.scale(1.12, 1.12);
    const gape = Math.max(maul * 0.9, wind * 0.65, rage);
    for (const s of [-1, 1]) { ell(ctx, -1.5, s * 2.45, 1, 0.9, fur); ctx.beginPath(); ctx.arc(-1.5, s * 2.45, 0.62, 0, TAU); tint(ctx, band, 0.8); }
    if (gape > 0.12) {                                                // the open jaws: a dark red throat, white fangs
      ctx.beginPath(); ctx.ellipse(4.3, 0, 1.9, 0.7 + gape * 1.3, 0, 0, TAU); ctx.fillStyle = T('#5a141a'); ctx.fill(); ctx.stroke();
      ctx.fillStyle = white; ctx.beginPath(); for (const s of [-1, 1]) for (const x of [3.4, 4.7]) { ctx.moveTo(x - 0.3, s * (0.55 + gape * 1.1)); ctx.lineTo(x + 0.05, s * (0.1 + gape * 0.5)); ctx.lineTo(x + 0.35, s * (0.55 + gape * 1.1)); } ctx.fill();
    }
    WV_HEAD[3] = -1.3 - gape * 0.3;
    sym(ctx, WV_HEAD); FS(ctx, fur);
    ctx.save(); ctx.clip();
    ctx.beginPath(); ctx.ellipse(0.2, 0, 1.15, 3.6, 0, 0, TAU); tint(ctx, brow, 0.9);
    ctx.beginPath(); ctx.ellipse(4, 0, 2.5, 1.8, 0, 0, TAU); tint(ctx, mask, 0.75);
    ctx.beginPath(); ctx.ellipse(-2, 0, 1.2, 3, 0, 0, TAU); tint(ctx, dark, 0.5);
    ctx.restore();
    sym(ctx, WV_HEAD); ctx.strokeStyle = L.inkOf(fur); ctx.lineWidth = 0.6 * L.pk(); ctx.stroke(); pen(ctx);
    dots(ctx, [5.15, 0, 0.62], T('#0e0a08'));
    ctx.fillStyle = white; ctx.beginPath(); for (const s of [-1, 1]) { ctx.moveTo(3.6, s * 1.6); ctx.lineTo(4.05, s * (2.2 + bristle * 0.3)); ctx.lineTo(4.45, s * 1.45); } ctx.fill(); ink(ctx, OUT, 0.25);
    ctx.beginPath(); for (const s of [-1, 1]) { ctx.moveTo(0.9, s * 2.05); ctx.lineTo(2.2, s * 1.05); } ink(ctx, mask, 0.5);      // a scowl
    if (heat > 0.3) fireEyes(ctx, 1.9, 1.4, 0.3, red, 0.5 + rage); else eyes(ctx, S, 1.9, 1.4, 0.38, k.eye, wind * 0.4 + hurt);
    snap(ctx, 5.4, 0, 2.6, maul);
    RS(ctx);
    if (down) return;
    // ---- the maul: claws raked through the air; Berserk: blood spent, the rage flaring off it
    if (maul > 0.25) rakes(ctx, 12.8, side * 2.6, 5, (maul - 0.25) * 1.3, white, 4);
    if (rage > 0.02) {
      const g = 1 - cast;
      ctx.beginPath(); for (let i = 0; i < 6; i++) { const a = i * TAU / 6 + id * 0.7 + 0.3, r = 3 + g * 8 + rnd(i + id) * 2, rr = Math.max(0.2, 0.55 - g * 0.25); ctx.moveTo(cos(a) * r + rr, sin(a) * r * 0.85); ctx.arc(cos(a) * r, sin(a) * r * 0.85, rr, 0, TAU); } tint(ctx, blood, rage);
      ctx.beginPath(); for (let i = 0; i < 9; i++) { const a = i * TAU / 9 + t * 0.6, r0 = 7.5 + g * 2, r1 = r0 + 2 + rnd(i * 3.3) * 1.5; ctx.moveTo(cos(a) * r0, sin(a) * r0 * 0.8); ctx.lineTo(cos(a) * r1, sin(a) * r1 * 0.8); } faint(ctx, red, 0.7, rage * 0.85);
    }
  };

  // ================= the nightmare =================
  // A black horse with a mane and tail of dark fire, hooves that burn and eyes like coals. It strikes with its forehooves;
  // on the cast (and through the whole charge) it gallops: stretched out flat, the fire streaming, its own shadows running
  // behind, dread rolling out ahead. Seen from above its four legs stand well out from under it, as a horse's do.
  const NM_B = [7.4, 0, 6.8, -2.3, 4.6, -3.3, 1.4, -3.5, -2, -3.7, -5.4, -4.1, -7.6, -3.3, -8.7, -1.6, -9, 0], NM_Q = new Array(NM_B.length);
  // the head from the poll to the nose: broad at the eyes, the face long and narrowing, the nostrils flared at its end
  const NM_H = [8.2, 0, 8, -1.1, 7, -1.55, 5.5, -1.1, 3.4, -1.45, 1.6, -2, 0, -2.1, -1, -1.55, -1.3, 0];
  const NM_X = new Float64Array(4), NM_Y = new Float64Array(4), NM_Z = new Float64Array(4);     // the hooves: where, and how near the eye
  CUSTOM.nightmare = function (ctx, S) {
    const k = S.k, P = S.P, T = S.T, t = S.t, id = S.id, down = S.down, u = S.u;
    gait(S);
    const strike = jab(S.atk, 0.3), wind = down ? 0 : S.wind, cast = down ? 0 : S.cast;
    const gal = down ? 0 : Math.max(cast > 0 ? smooth(clamp01(cast * 1.5)) : 0, u && u.charge ? 1 : 0);
    const hide = P.cloth, dark = P.clothD, sheen = T(k.sheen), f0 = T(k.fire0), f1 = T(k.fire1), f2 = T(k.fire2), hot = T(k.hot), eye = T(k.eye), hoof = T(k.hoof);
    const walk = down ? 0 : S.walk, Lf = 1 + gal * 0.1, fl = down ? 0.3 : 1, rear = wind * (1 - gal), stp = S.step || 0;
    ctx.translate(strike * 2.6 - wind * 1.2 + gal * 1.4, 0);
    if (!down) glow(ctx, 0, 0, 14 + gal * 5, f1, 0.06 + gal * 0.12 + strike * 0.06);
    // ---- the shadows of itself it leaves behind at the gallop, legs and all
    if (gal > 0.05) for (let g = 1; g <= 2; g++) {
      const ox = -g * 6.5 * gal, a = gal * (0.42 - g * 0.13);
      ctx.beginPath(); ctx.ellipse(ox - 1, 0, 9.4, 3.9, 0, 0, TAU); ctx.moveTo(ox + 18.4, 0); ctx.ellipse(ox + 14.6, 0, 3.8, 1.7, 0, 0, TAU); tint(ctx, f0, a);
      ctx.beginPath(); for (const s of [-1, 1]) { ctx.moveTo(ox + 4.4, s * 2); ctx.lineTo(ox + 11.4, s * 4.6); ctx.moveTo(ox - 5.6, s * 2.3); ctx.lineTo(ox - 12.6, s * 5); } faint(ctx, f0, 1.5, a);
    }
    // ---- the tail: a long streamer of dark fire
    let m = 0;
    for (let i = -2; i <= 2; i++) {
      const fk = down ? 0 : sin(t * 9 + i * 1.9 + id) * 1.1;
      FXS[m] = -8.4 * Lf; FYS[m] = i * 0.5; FAS[m] = PI + i * 0.17 + (down ? 0.5 : sin(t * 2.1 + id) * 0.14 + walk * 0.1);
      FLS[m] = (9.6 - abs(i) * 1.5 + fk + gal * 5) * fl; FWS[m] = 1.75 - abs(i) * 0.15; m++;
    }
    tongues(ctx, m, f0, f1, f2, true);
    // ---- the legs: long and black, standing well out from under it and swung in diagonal pairs, the hooves burning.
    // The leg swinging forward is off the ground: drawn in a little and a little nearer. It rears with the forelegs pawing
    // before its chest, stamps them down ahead of it, and at the gallop they stretch out fore and aft.
    for (let j = 0; j < 4; j++) {
      const s = j & 1 ? 1 : -1, e = j < 2 ? 1 : -1, ph = s * e;
      const sw = walk * ph * 3.4, lift = down ? 0 : Math.max(0, cos(stp) * ph) * GAMP;
      let px, py, z;
      if (e > 0) {
        px = down ? 7.2 : 6.3 * Lf + sw + strike * 3.4 + gal * 4.4 + rear * 1.4;
        py = s * (down ? 5.2 : 6.4 - lift * 0.9 - rear * 2.6 - gal * 1.5); z = 1 + rear * 0.4 + lift * 0.12;
      } else {
        px = down ? -7.4 : -7.3 * Lf + sw - gal * 4.6 + strike * 0.6;
        py = s * (down ? 5.2 : 6.8 - lift * 0.9 - gal * 1.5); z = 1 + lift * 0.12;
      }
      NM_X[j] = px; NM_Y[j] = py; NM_Z[j] = z;
      const rx = e > 0 ? 4.4 * Lf : -5.6 * Lf, ry = s * (e > 0 ? 2 : 2.3);
      const kx = lerp(rx, px, 0.55) + e * 0.5, ky = lerp(ry, py, 0.55);             // the knee bent forward, the hock back
      limb(ctx, kx, ky, px, py, 1.45, hide); limb(ctx, rx, ry, kx, ky, e > 0 ? 2.1 : 2.4, hide);
    }
    m = 0;
    for (let j = 0; j < 4; j++) {
      const s = j & 1 ? 1 : -1, z = NM_Z[j];
      for (let i = 0; i < 2; i++) {
        FXS[m] = NM_X[j] - 0.2; FYS[m] = NM_Y[j] + s * (i ? 0.45 : -0.15); FAS[m] = PI + s * (i ? 0.5 : 0.06) + (down ? 0 : sin(t * 3 + j * 1.7 + id) * 0.07);
        FLS[m] = (down ? 1 : (i ? 2.7 : 3.7) + sin(t * 11 + m * 2.3 + id) * 0.6 + GAMP * 0.8 + gal * 1.8) * z; FWS[m] = (i ? 1.15 : 1.5) * z; m++;
      }
    }
    if (!down) for (let j = 0; j < 4; j++) glow(ctx, NM_X[j], NM_Y[j], 2.7 * NM_Z[j] + strike * 0.8, f2, 0.3 + gal * 0.2);
    if (down) tongues(ctx, m, f0, f1, f2, true); else tongues(ctx, m, f1, f2, hot, true);                 // embers only once it falls
    for (let j = 0; j < 4; j++) {
      const px = NM_X[j], py = NM_Y[j], z = NM_Z[j];
      ctx.beginPath(); ctx.ellipse(px, py, 1.3 * z, 1.05 * z, 0, 0, TAU); FS(ctx, down ? hoof : f2);                 // the hoof aglow, burnt out when it falls
      if (!down) { glow(ctx, px + 0.25, py, 0.75 * z, hot, 0.85); ctx.beginPath(); ctx.ellipse(px, py, 1.3 * z, 1.05 * z, 0, 1.9, 4.4); faint(ctx, f0, 0.45, 0.5); }
      if (!down && (abs(walk) > 0.1 || gal > 0.1)) { const q = (t * 1.4 + j * 0.31 + id * 0.2) % 1; glow(ctx, px - 1.6 - q * 4, py + (j & 1 ? 1 : -1) * q, 0.9 * (1 - q) + 0.3, f2, (1 - q) * 0.6); }
    }
    // ---- the body; a sheen on the black over the haunch and the shoulder
    for (let i = 0; i < NM_B.length; i += 2) { NM_Q[i] = NM_B[i] * Lf; NM_Q[i + 1] = NM_B[i + 1] * (1 - gal * 0.05); }
    sym(ctx, NM_Q); FS(ctx, hide);
    ctx.beginPath(); for (const s of [-1, 1]) { ctx.moveTo(-3.2 * Lf, s * 3.3); ctx.quadraticCurveTo(-6.4 * Lf, s * 3.9, -8.2 * Lf, s * 1.6); ctx.moveTo(4.8 * Lf, s * 2.9); ctx.quadraticCurveTo(2.8 * Lf, s * 3.4, 0.6 * Lf, s * 3.3); } faint(ctx, sheen, 0.6, 0.55);
    ctx.beginPath(); ctx.moveTo(4.6 * Lf, 0); ctx.lineTo(-7.8 * Lf, 0); faint(ctx, dark, 0.8, 0.7);
    // ---- the neck, a sheen down either side of it, and the mane of dark fire streaming back along its crest
    const nx = 10.6 * Lf + strike * 0.8 + gal * 0.8 - rear * 1.2;
    sym(ctx, [nx + 0.4, 0, nx - 0.3, -1.4, nx - 2.4, -1.75, 6 * Lf, -2.5, 3.8 * Lf, -2.6, 2.6 * Lf, 0]); FS(ctx, hide);
    ctx.beginPath(); for (const s of [-1, 1]) { ctx.moveTo(nx - 1.2, s * 1.15); ctx.quadraticCurveTo(nx - 3.4, s * 1.8, 5 * Lf, s * 2.25); } faint(ctx, sheen, 0.55, 0.55);
    if (!down) glow(ctx, lerp(nx, 3.4 * Lf, 0.5), 0, 3, f1, 0.2 + gal * 0.1);
    m = 0;
    for (let i = 0; i < 7; i++) {
      const q = i / 6, fk = down ? 0 : sin(t * 10 + i * 2.1 + id) * 0.8;
      FXS[m] = lerp(nx - 0.9, 2.8 * Lf, q); FYS[m] = -0.4; FAS[m] = PI - (0.26 + (i & 1) * 0.16 + sin(t * 3.1 + i * 1.3 + id) * 0.06) * (1 - gal * 0.5) + (down ? 0.3 : 0);
      FLS[m] = (3.8 + sin(q * PI) * 1.8 + fk + gal * 3 + rear * 0.8) * fl; FWS[m] = 1.3 + q * 0.3; m++;
    }
    if (down) { ctx.beginPath(); ctx.moveTo(nx - 0.9, 0); ctx.lineTo(2.8 * Lf, 0); inked(ctx, f0, 0.9); } else tongues(ctx, m, f0, f1, f2, true);      // burnt out when it falls
    // ---- the head: long in the face, the ears pricked, the nostrils and the eyes burning; raised when it rears
    SV(ctx); ctx.translate(nx + 0.2, 0); RT(ctx, down ? 0.6 : S.look * 0.5);
    { const hs = 1 + rear * 0.12; ctx.scale(hs, hs); }
    sym(ctx, NM_H); FS(ctx, hide);
    ctx.beginPath(); ctx.moveTo(0.6, 0); ctx.lineTo(6.2, 0); faint(ctx, sheen, 0.6, 0.5);                               // the long bone of the face
    ctx.beginPath(); ctx.ellipse(7.1, 0, 1.15, 1.3, 0, 0, TAU); tint(ctx, sheen, 0.28);                                 // the soft of the nose, a shade off the black
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(7.45, s * 0.82, 0.55, 0.28, s * 0.55, 0, TAU); ctx.fillStyle = '#0a0608'; ctx.fill(); }
    if (!down) { glow(ctx, 7.45, 0.82, 0.48, f2, 0.75); glow(ctx, 7.45, -0.82, 0.48, f2, 0.75); }
    for (const s of [-1, 1]) {                                                                                           // the ears, pricked
      ctx.beginPath(); ctx.moveTo(-1.5, s * 0.95); ctx.quadraticCurveTo(-1.1, s * 2.7, 0.9, s * 3.35); ctx.quadraticCurveTo(0.5, s * 1.9, 0.1, s * 1.15); ctx.closePath(); FS(ctx, hide);
      ctx.beginPath(); ctx.moveTo(-0.9, s * 1.3); ctx.quadraticCurveTo(-0.6, s * 2.4, 0.5, s * 2.9); ctx.quadraticCurveTo(0, s * 1.8, -0.3, s * 1.3); ctx.closePath(); tint(ctx, f1, down ? 0.15 : 0.45);
    }
    FXS[0] = -0.3; FYS[0] = 0; FAS[0] = PI - 0.08; FLS[0] = (2.4 + (down ? 0 : sin(t * 9 + id) * 0.5) + gal) * fl; FWS[0] = 0.95; if (!down) tongues(ctx, 1, f0, f1, f2);      // a forelock of fire
    if (!down) {
      if (gal > 0.1) for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(2.3, s * 1.85); ctx.quadraticCurveTo(-0.2, s * 2.5, -3 - gal * 2, s * 2.7); faint(ctx, eye, 0.7, gal * 0.7); }
      fireEyes(ctx, 2.5, 1.75, 0.5, eye, 0.6 + gal * 0.5 + strike * 0.4); fireEyes(ctx, 2.5, 1.75, 0.24, hot, 0.5);
    } else shut(ctx, 2.5, 1.75, 0.5);
    RS(ctx);
    if (down) return;
    // ---- the forehooves coming down: a splash of fire
    if (strike > 0.3) {
      const a = (strike - 0.3) * 1.4, x = 6.3 * Lf + 5;
      ctx.beginPath(); ctx.arc(x, 0, 7, -1.15, 1.15); ctx.arc(x, 0, 4.2, 1.15, -1.15, true); ctx.closePath(); tint(ctx, f1, a * 0.55);
      ctx.beginPath(); ctx.arc(x, 0, 5.8, -1, 1); faint(ctx, f2, 0.8, a);
    }
    // ---- Night Gallop: dread rolling out ahead, the air torn behind
    if (gal > 0.05) {
      rings(ctx, nx + 9, 0, 3, 10, cast > 0 ? cast : (t * 1.7) % 1, f1, 1.2, 1.15);
      ctx.beginPath(); for (const y of [-4.6, -1.6, 1.6, 4.6]) { ctx.moveTo(-10 - abs(y) * 0.5, y); ctx.lineTo(-17 - gal * 4 - abs(y) * 0.5, y * 1.15); } faint(ctx, f0, 0.8, gal * 0.6);
    }
  };

  // ================= the tyrant lizard =================
  // A huge two-legged hunter: a broad head that is mostly jaw, two small arms, great legs, a long tail held out behind for
  // balance; olive, darker down the back and striped across it. It bites, and the bite cleaves. On the cast it roars: the
  // head up, the jaws wide, the ground shaking under it.
  const TL_T = spine(11), TL_D = spine(11), TL_TW = [3.9, 3.5, 3.1, 2.75, 2.4, 2.05, 1.7, 1.35, 1, 0.7, 0.4];
  const TL_SKULL = new Array(14), TL_JAW = new Array(10), TL_IN = new Array(10);
  CUSTOM.tyrantlizard = function (ctx, S) {
    const k = S.k, P = S.P, T = S.T, t = S.t, id = S.id, down = S.down;
    gait(S);
    const lunge = jab(S.atk, 0.3), wind = down ? 0 : S.wind, cast = down ? 0 : S.cast, roar = cast > 0 ? smooth(clamp01(cast * 1.6)) : 0;
    const shutJ = S.atk >= 0 && !down ? sin(Math.min(1, S.atk * 1.5) * PI) : 0;        // the jaws: wide on the lunge, shut at its end
    const gape = Math.max(shutJ, wind * 0.35, roar, down ? 0.22 : 0);
    const walk = down ? 0 : S.walk, sway = down ? 0 : GAMP > 0 ? sin(GSTEP) * 0.06 * GAMP : 0, side = id & 1 ? 1 : -1;
    const hide = P.cloth, dark = P.clothD, lite = P.clothL, band = T(k.band), claw = T(k.claw), tooth = T(k.tooth), mouth = T(k.mouth), dust = T(k.dust), white = T('#ffffff');
    ctx.translate(lunge * 3.2 - wind * 1.8 + roar * 0.4 - 1.2, 0);
    RT(ctx, sway);
    // ---- the legs: great thighs, the shank down to a foot of three clawed toes; a long stride
    const feet = [0, 0, 0, 0];
    for (const s of [-1, 1]) {
      const st = down ? 0 : walk * s * 4.6, fx = (down ? -3 : -0.4) + st + lunge * 1.4 - wind * 0.8, fy = s * (down ? 7.4 : 6.2);
      feet[s > 0 ? 2 : 0] = fx; feet[s > 0 ? 3 : 1] = fy;
      limb(ctx, -1.8, s * 4.4, fx - 1.2, fy, 2.4, dark);
      ctx.beginPath(); for (let i = -1; i <= 1; i++) { ctx.moveTo(fx - 1, fy); ctx.lineTo(fx + 2.4 - abs(i) * 0.4, fy + i * 1.35); } inked(ctx, dark, 1.15);
      ctx.beginPath(); for (let i = -1; i <= 1; i++) { const x = fx + 2.4 - abs(i) * 0.4, y = fy + i * 1.35, a = i * 0.45; ctx.moveTo(x - sin(a) * 0.5, y + cos(a) * 0.5); ctx.quadraticCurveTo(x + cos(a) * 1.1, y + sin(a) * 1.1 + 0.2, x + cos(a) * 1.5, y + sin(a) * 1.5); ctx.lineTo(x + sin(a) * 0.5, y - cos(a) * 0.5); ctx.closePath(); }
      FS(ctx, claw);
      ell(ctx, fx - 0.8, fy, 1.5, 1.3, dark);
    }
    // ---- the tail: long and heavy, swinging for balance as it strides
    const sw = down ? 0 : sin(t * 1.3 + id) * 0.45 - walk * 0.5;
    for (let i = 0; i < 11; i++) {
      const q = i / 10;
      TL_T.x[i] = -4.4 - i * 1.7; TL_T.y[i] = sw * 3.6 * q * q + (down ? q * q * 5 * side : sin(t * 1.7 + id - q * 2.6) * 0.5 * q);
      TL_T.w[i] = TL_TW[i];
      TL_D.x[i] = TL_T.x[i]; TL_D.y[i] = TL_T.y[i]; TL_D.w[i] = TL_TW[i] * 0.42;
    }
    TL_T.n = 11; TL_D.n = 11;
    ribbon(ctx, TL_T, hide);
    ribbon(ctx, TL_D, band, true);
    // ---- the thighs, the body; dark down the back, striped across it
    for (const s of [-1, 1]) ell(ctx, -1.8, s * 4.1, 4, 2.7, hide, s * 0.16);
    sym(ctx, [5.8, 0, 5.2, -2.9, 2.4, -3.8, -1, -4.6, -3.6, -4.5, -5.4, -3.6, -6.2, 0]); FS(ctx, hide);
    ctx.beginPath(); ctx.ellipse(-0.4, 0, 5.2, 2.4, 0, 0, TAU); tint(ctx, lite, 0.18);
    ctx.beginPath(); ctx.moveTo(5.8, 0); ctx.quadraticCurveTo(2, -2.2, -4.8, -1.7); ctx.lineTo(-6.6, 0); ctx.lineTo(-4.8, 1.7); ctx.quadraticCurveTo(2, 2.2, 5.8, 0); ctx.closePath(); tint(ctx, band, 0.85);
    ctx.beginPath();
    for (const x of [3.6, 1.6, -0.5, -2.6, -4.6]) for (const s of [-1, 1]) { const w = x > 3 ? 3 : x > 0 ? 3.8 : x > -3 ? 4.3 : 3.9; ctx.moveTo(x, s * 1.4); ctx.quadraticCurveTo(x - 0.3, s * w * 0.6, x - 1.1, s * w * 0.88); }
    for (let i = 1; i < 8; i += 2) { dirAt(TL_T, i); for (const s of [-1, 1]) { const w = TL_T.w[i]; ctx.moveTo(TL_T.x[i] - FY * s * w * 0.4, TL_T.y[i] + FX * s * w * 0.4); ctx.lineTo(TL_T.x[i] - FY * s * w * 0.85 - FX * 0.7, TL_T.y[i] + FX * s * w * 0.85 - FY * 0.7); } }
    ink(ctx, band, 0.75);
    ctx.beginPath();                                                  // a row of small scutes down the spine
    for (let i = 0; i < 6; i++) { const x = 4.6 - i * 1.9; ctx.moveTo(x - 0.6, 0); ctx.lineTo(x + 0.5, -0.4); ctx.lineTo(x + 0.5, 0.4); ctx.closePath(); }
    for (let i = 1; i < 7; i++) { dirAt(TL_T, i); const r = 0.55 * (1 - i * 0.1); ctx.moveTo(TL_T.x[i] - FX * r, TL_T.y[i] - FY * r); ctx.lineTo(TL_T.x[i] + FX * r - FY * r * 0.7, TL_T.y[i] + FY * r + FX * r * 0.7); ctx.lineTo(TL_T.x[i] + FX * r + FY * r * 0.7, TL_T.y[i] + FY * r - FX * r * 0.7); ctx.closePath(); }
    ctx.fillStyle = T(k.knob); ctx.fill();
    // ---- the neck and the head
    const hx = 7.6 + lunge * 2.6 - wind * 1.4 + roar * 0.2, hy = down ? 1.4 * side : 0;
    limb(ctx, 3.2, 0, hx - 1.4, hy, 5.4, hide);
    ctx.beginPath(); ctx.moveTo(3.2, 0); ctx.lineTo(hx - 1.4, hy); ink(ctx, band, 1.8);
    // ---- the arms: small, two claws each, held up at the chest; flung out on the roar
    for (const s of [-1, 1]) {
      const ax = 5.4 + lunge * 0.8 + roar * 0.4, ay = s * (4.5 + roar * 0.8);
      limb(ctx, 3.6, s * 3.1, ax, ay, 1, hide);
      ctx.beginPath(); for (const c of [-0.28, 0.28]) { ctx.moveTo(ax, ay + c); ctx.quadraticCurveTo(ax + 0.6, ay + c * 1.2, ax + 0.95, ay + c * 1.6 + s * 0.25); } ink(ctx, claw, 0.3);
    }
    SV(ctx); ctx.translate(hx, hy); RT(ctx, down ? 0.5 * side : S.look * 0.5);
    { const hs = 1.16 + roar * 0.1 + wind * 0.04; ctx.scale(hs, hs); }
    const g = gape, sn = 8.4 - g * 2.4;                                 // the tip of the upper snout, drawn back as the head tips up
    if (g > 0.08) {                                                   // the lower jaw, seen past the upper: red within, teeth along both sides
      const e = sn + 1.4 + g * 1.4;
      TL_JAW[0] = e; TL_JAW[1] = 0; TL_JAW[2] = e - 0.5; TL_JAW[3] = -1.9; TL_JAW[4] = 5.6; TL_JAW[5] = -2.8; TL_JAW[6] = 1.6; TL_JAW[7] = -3.4; TL_JAW[8] = -0.2; TL_JAW[9] = -2.9;
      TL_IN[0] = e - 0.7; TL_IN[1] = 0; TL_IN[2] = e - 1.1; TL_IN[3] = -1.3; TL_IN[4] = 5.6; TL_IN[5] = -2.1; TL_IN[6] = 2.2; TL_IN[7] = -2.5; TL_IN[8] = 1.2; TL_IN[9] = 0;
      sym(ctx, TL_JAW); FS(ctx, hide);
      sym(ctx, TL_IN); ctx.fillStyle = mouth; ctx.fill();
      ctx.beginPath(); ctx.ellipse(5.4, 0, 2.6, 0.9, 0, 0, TAU); ctx.fillStyle = T(k.tongue); ctx.fill();
      ctx.fillStyle = tooth; ctx.beginPath(); for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { const q = i / 5, x = lerp(e - 1.3, 2.8, q), y = s * lerp(1.05, 2.35, q); ctx.moveTo(x - 0.38, y); ctx.lineTo(x, y - s * 0.8); ctx.lineTo(x + 0.38, y); } ctx.fill();
    }
    TL_SKULL[0] = sn + 0.3; TL_SKULL[1] = 0; TL_SKULL[2] = sn - 0.1; TL_SKULL[3] = -1.75; TL_SKULL[4] = sn - 3; TL_SKULL[5] = -2.3; TL_SKULL[6] = 3; TL_SKULL[7] = -3.4;
    TL_SKULL[8] = 0.9; TL_SKULL[9] = -4.1; TL_SKULL[10] = -1.2; TL_SKULL[11] = -3.7; TL_SKULL[12] = -2.6; TL_SKULL[13] = 0;
    sym(ctx, TL_SKULL); FS(ctx, hide);
    ctx.beginPath(); ctx.ellipse(0.6, 0, 2.6, 2.6, 0, 0, TAU); tint(ctx, band, 0.35);
    ctx.fillStyle = tooth; ctx.beginPath();                            // the teeth: peeking along the lips shut, a row along the snout's edge open
    if (g > 0.08) for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { const q = i / 4, x = lerp(sn - 0.3, sn - 3.4, q), y = s * lerp(0.75, 2.45, q); ctx.moveTo(x - 0.35, y - s * 0.1); ctx.lineTo(x + 0.8, y + s * 0.2); ctx.lineTo(x - 0.1, y + s * 0.5); }
    else for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { const q = i / 5, x = lerp(sn - 0.9, 2.8, q), y = s * lerp(1.6, 3.15, q); ctx.moveTo(x - 0.32, y); ctx.lineTo(x, y + s * 0.6); ctx.lineTo(x + 0.32, y); }
    ctx.fill();
    ctx.beginPath(); ctx.moveTo(sn - 2.6, -1.2); ctx.lineTo(sn - 4.6, -0.3); ctx.moveTo(sn - 3.1, -1.6); ctx.lineTo(sn - 4.4, -0.9); faint(ctx, T(k.scar), 0.35, 0.85);      // old scars on the snout
    for (const s of [-1, 1]) ell(ctx, 1.9, s * 2.6, 1.45, 0.92, dark, s * 0.3);                  // the brow ridges
    dots(ctx, [sn - 0.6, 0.75, 0.32], T('#14140a'), true);
    eyes(ctx, S, 2.4, 2.8, 0.48, k.eye, roar * 0.6 + wind * 0.3 + lunge * 0.3, true);
    RS(ctx);
    if (down) return;
    // ---- the bite: a great crescent snapping shut (it cleaves)
    if (lunge > 0.3) {
      const a = (lunge - 0.3) * 1.4, x = hx + 6.2;
      ctx.beginPath(); ctx.arc(x, 0, 11, -1.1, 1.1); ctx.arc(x, 0, 7.2, 1.1, -1.1, true); ctx.closePath(); tint(ctx, white, a * 0.45);
      ctx.beginPath(); ctx.arc(x, 0, 9.3, -1, 1); faint(ctx, white, 0.8, a);
    }
    // ---- the roar: its rings rolling out ahead, the ground shaking, dust jumping at its feet
    if (roar > 0.02) {
      rings(ctx, hx + 9, 0, 4, 20, cast, T(k.glow), 1.7, 0.9);
      for (let f = 0; f < 4; f += 2) for (let i = 0; i < 3; i++) { const ph = (cast * 2.2 + i / 3) % 1; glow(ctx, feet[f] - 1 + (rnd(i * 3 + f) - 0.5) * 4, feet[f + 1] + (feet[f + 1] > 0 ? 1 : -1) * (1 + ph * 3), 1.6 + ph * 2.4, dust, roar * (1 - ph) * 0.55); }
      ctx.beginPath(); for (let f = 0; f < 4; f += 2) { const x = feet[f] + 0.6, y = feet[f + 1], s = y > 0 ? 1 : -1; ctx.moveTo(x - 2.4, y + s * 1.6); ctx.lineTo(x - 1.2, y + s * 2.4); ctx.lineTo(x - 0.4, y + s * 2); ctx.lineTo(x + 0.8, y + s * 2.9); ctx.moveTo(x + 1.6, y + s * 1.4); ctx.lineTo(x + 2.6, y + s * 2.2); }
      faint(ctx, T('#2a2418'), 0.45, roar * 0.8);                     // the ground cracking under it
    }
  };

  // ================= Sleipnir =================
  // A great grey horse, dappled, on eight legs: two at each corner, and every one of them in a hurry. A long silver mane
  // and tail; a harness of dark blue leather and gold cut with runes that glow; a wind always going round it (those beside
  // it strike faster). On the cast it runs through: the legs a blur, the runes blazing, the wind streaming off it.
  const SL_LEG = [6.4, 1.9, 0, 4.3, 2.5, 2.2, -4.4, 2.6, 3.5, -6.5, 2.1, 5.3];   // the four legs of a side, front to back: root x, y, and phase
  const SL_DAP = [-6.3, 1.9, 0.85, -4.7, -2.3, 0.75, -6.9, -1.2, 0.6, -3.9, 3, 0.62, -7.6, 0.5, 0.5, 4.2, 2.6, 0.55, 4.4, -2.5, 0.5, 5.6, 0.6, 0.45];
  // a rune: a stem and its strokes, a few units tall, standing along a
  function rune(ctx, x, y, a, h, kind) {
    const c = cos(a), s = sin(a), P = function (u, v) { return [x + c * v - s * u, y + s * v + c * u]; };      // v along the stem, u across it
    let p = P(0, -h), q = P(0, h); ctx.moveTo(p[0], p[1]); ctx.lineTo(q[0], q[1]);
    const seg = function (u0, v0, u1, v1) { p = P(u0, v0); q = P(u1, v1); ctx.moveTo(p[0], p[1]); ctx.lineTo(q[0], q[1]); };
    if (kind === 0) { seg(0, -0.1 * h, 0.7 * h, -0.8 * h); seg(0, 0.35 * h, 0.7 * h, -0.3 * h); }               // a stem with two twigs
    else if (kind === 1) { seg(0, -0.1 * h, 0.65 * h, -0.85 * h); seg(0, -0.1 * h, -0.65 * h, -0.85 * h); }      // a fork
    else if (kind === 2) { seg(0, -h, 0.6 * h, -0.3 * h); seg(0, -h, -0.6 * h, -0.3 * h); }                    // an arrow
    else { seg(0, -0.6 * h, 0.6 * h, 0); seg(0.6 * h, 0, 0, 0.6 * h); }                                         // a hook
  }
  CUSTOM.sleipnir = function (ctx, S) {
    const k = S.k, P = S.P, T = S.T, t = S.t, id = S.id, down = S.down;
    gait(S);
    const strike = jab(S.atk, 0.3), wind = down ? 0 : S.wind, cast = down ? 0 : S.cast, run = Math.max(cast > 0 ? smooth(clamp01(cast * 1.4)) : 0, !down && S.u && S.u.leap ? 1 : 0);
    const coat = P.cloth, dark = P.clothD, lite = P.clothL, gold = P.trim, mane = T(k.mane), maneD = T(k.maneD), leather = T(k.leather), cloth = T(k.blanket), rune0 = T(k.rune), hoof = T(k.hoof), shoe = T(k.shoe), dap = T(k.dapple), muz = T(k.muzzle), white = T('#ffffff');
    const walk = down ? 0 : S.walk, pace = down ? 0 : Math.max(Math.min(1, GAMP), run), Lf = 1 + run * 0.08, W = 4.1;
    const ph = GAMP > 0 ? GSTEP * 1.5 : t * 14 * run, amp = pace * 2.3 + run * 1.4;
    const lit = down ? 0.15 : 0.55 + sin(t * 2.2 + id) * 0.2 + wind * 0.4 + run * 0.6 + strike * 0.3;
    ctx.translate(strike * 2.6 - wind * 1.4 + run * 1.6, 0);
    if (!down) glow(ctx, 0, 0, 15 + run * 5, rune0, 0.08 + run * 0.12);
    // ---- the wind it keeps about it
    if (!down) { ctx.beginPath(); for (let i = 0; i < 3; i++) { const a = t * (1.3 + run * 2) + i * TAU / 3 + id, r = 12.5 + sin(t * 1.1 + i) * 0.8; ctx.moveTo(cos(a) * r, sin(a) * r); ctx.arc(0, 0, r, a, a + 0.6 + run * 0.6); } faint(ctx, white, 0.4 + run * 0.3, 0.14 + run * 0.4); }
    // ---- the shadows it outruns
    if (run > 0.05) for (let g = 1; g <= 2; g++) { const ox = -g * 6.8 * run; ctx.beginPath(); ctx.ellipse(ox - 1, 0, 9.8, 4.2, 0, 0, TAU); ctx.moveTo(ox + 15.4, 0); ctx.ellipse(ox + 12.6, 0, 3, 1.8, 0, 0, TAU); tint(ctx, rune0, run * (0.3 - g * 0.1)); }
    // ---- the tail: long silver strands
    const tsw = down ? 1.2 : sin(t * 1.8 + id) * 1.3 * (1 - run * 0.7) + walk * 0.8;
    for (let pass = 0; pass < 2; pass++) {
      ctx.beginPath();
      for (let i = -2; i <= 2; i++) { const len = (10.5 - abs(i) * 1.4 + run * 4.5) * (pass ? 0.8 : 1) * (down ? 0.85 : 1), x0 = -9 * Lf; leaf(ctx, x0, i * 0.45, x0 - len, i * 0.9 + tsw * (1 + abs(i) * 0.15) + (down ? 2.4 : 0), pass ? 0.7 : 1.15, -tsw * 0.4 - i * 0.2); }
      if (pass) { ctx.fillStyle = mane; ctx.fill(); } else FS(ctx, maneD);
    }
    // ---- eight legs, two at each corner: in a hurry when it moves, a blur when it runs
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) {
      const rx = SL_LEG[i * 3] * Lf, ry = s * SL_LEG[i * 3 + 1], front = i < 2, ph0 = ph + SL_LEG[i * 3 + 2] + (s > 0 ? PI : 0);
      const reach = (front ? 1 : -1) * (strike * (front ? 3 : 0.6) + run * 2.4), paw = front && i === (id & 1) && s === (id & 2 ? 1 : -1) ? wind : 0;
      const base = rx + (front ? 0.9 : -0.6) + reach - paw * 1.4, fy = s * (down ? W + 1.4 : W + 1 + (i === 1 || i === 2 ? 1.1 : 0) - paw * 0.4);
      if (!down && pace > 0.25) for (const d of [-0.55, 0.55]) { const fx = base + sin(ph0 + d) * amp; ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(fx, fy); faint(ctx, lite, 1.6, pace * 0.28); }
      if (run > 0.1) { ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(base - amp, fy); ctx.lineTo(base + amp, fy); ctx.closePath(); tint(ctx, lite, run * 0.22); }
      const fx = down ? rx + (front ? -1.6 : 1.6) : base + sin(ph0) * amp, z = 1 + paw * 0.3;
      limb(ctx, rx, ry, fx, fy, front ? 1.6 : 1.8, i & 1 ? dark : coat);
      if (!down) ell(ctx, fx - 0.35, fy, 1.35 * z, 1.15 * z, mane);      // the long hair at the fetlock
      ell(ctx, fx + 0.2, fy, 1.15 * z, 0.95 * z, hoof);
      ctx.beginPath(); ctx.ellipse(fx + 0.2, fy, 1.15 * z, 0.95 * z, 0, -2, 2); faint(ctx, shoe, 0.35, 0.9);
    }
    // ---- the body, dappled; a blanket of blue and gold on its back, runes along its edges
    sym(ctx, [8.2 * Lf, 0, 7.6 * Lf, -2.6, 5.2 * Lf, -3.9, 1.6 * Lf, -4.2, -2.2 * Lf, -4.3, -5.8 * Lf, -4.7, -8.1 * Lf, -3.8, -9.3 * Lf, -1.8, -9.6 * Lf, 0]); FS(ctx, coat);
    ctx.beginPath(); for (let i = 0; i < SL_DAP.length; i += 3) { const x = SL_DAP[i] * Lf, y = SL_DAP[i + 1], r = SL_DAP[i + 2]; ctx.moveTo(x + r, y); ctx.arc(x, y, r, 0, TAU); } tint(ctx, dap, 0.3);
    ctx.beginPath(); ctx.moveTo(-6.8 * Lf, 0); ctx.lineTo(-9 * Lf, 0); faint(ctx, dark, 0.6, 0.5);
    const b0 = 1.6 * Lf, b1 = -3.6 * Lf;
    ctx.beginPath(); ctx.moveTo(b0, -4.25); ctx.quadraticCurveTo(b0 + 0.7, 0, b0, 4.25); ctx.lineTo(b1, 4.45); ctx.quadraticCurveTo(b1 + 0.7, 0, b1, -4.45); ctx.closePath(); FS(ctx, cloth);
    ctx.beginPath(); ctx.moveTo(b0 - 0.5, -3.9); ctx.quadraticCurveTo(b0 + 0.15, 0, b0 - 0.5, 3.9); ctx.moveTo(b1 + 0.5, -4.1); ctx.quadraticCurveTo(b1 + 1.15, 0, b1 + 0.5, 4.1); ink(ctx, gold, 0.4);
    ctx.beginPath(); ctx.arc((b0 + b1) / 2 + 0.3, 0, 1.6, 0, TAU); ink(ctx, gold, 0.4);
    // the runes: along both edges of the blanket, round its middle, and across the breast-strap (below)
    if (!down) glow(ctx, (b0 + b1) / 2 + 0.3, 0, 2.2, rune0, 0.25 + lit * 0.3);
    ctx.beginPath();
    for (let i = 0; i < 4; i++) { const y = -2.8 + i * 1.85; rune(ctx, b0 - 1.1, y, 0, 0.55, i % 4); rune(ctx, b1 + 1.1, y, 0, 0.55, (i + 2) % 4); }
    rune(ctx, (b0 + b1) / 2 + 0.3, 0, 0, 0.75, id % 4);
    faint(ctx, rune0, 0.9, 0.35 * lit); faint(ctx, white, 0.28, 0.4 + lit * 0.5);
    // ---- the neck, the breast-strap, the long silver mane
    const nx = 12.2 * Lf + strike * 0.8 + run * 0.6 - wind * 0.9;
    sym(ctx, [nx, 0, nx - 0.6, -1.7, nx - 3.2, -2.2, 6.2 * Lf, -3, 4.2 * Lf, -2.9, 3.2 * Lf, 0]); FS(ctx, coat);
    ctx.beginPath(); ctx.moveTo(4.2 * Lf, -3.6); ctx.quadraticCurveTo(7.9 * Lf, -2.6, 7.9 * Lf, 0); ctx.quadraticCurveTo(7.9 * Lf, 2.6, 4.2 * Lf, 3.6); inked(ctx, leather, 0.9);
    ctx.beginPath(); for (const q of [0.2, 0.42, 0.58, 0.8]) { const yy = (q - 0.5) * 6.4, xx = 7.9 * Lf - abs(yy) * abs(yy) * 0.3; ctx.moveTo(xx + 0.3, yy); ctx.arc(xx, yy, 0.3, 0, TAU); } ctx.fillStyle = gold; ctx.fill();
    ell(ctx, 8.1 * Lf, 0, 0.95, 0.95, T(k.disc));
    if (!down) glow(ctx, 8.1 * Lf, 0, 1.6, rune0, 0.3 + lit * 0.35);
    ctx.beginPath(); rune(ctx, 8.1 * Lf, 0, 0, 0.5, (id + 1) % 4); faint(ctx, white, 0.22, 0.5 + lit * 0.5);
    const msw = down ? 0.8 : sin(t * 2.1 + id) * 0.5 * (1 - run * 0.7) + walk * 0.4, mside = id & 1 ? 1 : -1;
    // the mane: a crest of long silver hair down the neck, its locks falling to one side and streaming back when it runs
    ctx.beginPath();
    for (let i = 0; i < 6; i++) { const q = i / 5, x = lerp(nx - 0.9, 3.4 * Lf, q), l = 1.7 + q * 1.3 + run * 2.8; leaf(ctx, x + 0.6, mside * 0.15, x - l, mside * (1.05 + q * 0.55 - run * 0.45) + msw * (0.4 + q * 0.6), 0.7, mside * 0.25); }
    blob(ctx, mane);
    ctx.beginPath(); for (let i = 0; i < 6; i++) { const q = i / 5, x = lerp(nx - 0.9, 3.4 * Lf, q), l = 1.7 + q * 1.3 + run * 2.8; ctx.moveTo(x, mside * 0.3); ctx.quadraticCurveTo(x - l * 0.5, mside * (0.7 + q * 0.3), x - l * 0.85, mside * (0.95 + q * 0.5 - run * 0.4) + msw * (0.4 + q * 0.6)); }
    faint(ctx, maneD, 0.3, 0.7);
    ctx.beginPath(); ctx.moveTo(nx - 0.7, 0); ctx.lineTo(3 * Lf, 0); inked(ctx, mane, 1.1);
    // ---- the head: a bridle cut with runes, eyes of pale fire
    SV(ctx); ctx.translate(nx + 0.2, 0); RT(ctx, down ? 0.6 : S.look * 0.5 - wind * 0.1);
    { const hs = 1 - wind * 0.05; ctx.scale(hs, hs); }
    for (const s of [-1, 1]) { ctx.beginPath(); leaf(ctx, -0.4, s * 1.1, -1.8, s * 2.2, 0.6, -s * 0.2); FS(ctx, coat); }
    sym(ctx, [6.4, 0, 6.2, -1.1, 4.8, -1.5, 2.2, -2.05, 0.3, -2.2, -1, -1.5, -1.3, 0]); FS(ctx, coat);
    ctx.beginPath(); ctx.ellipse(5.2, 0, 1.4, 1.25, 0, 0, TAU); tint(ctx, muz, 0.75);
    dots(ctx, [5.8, 0.55, 0.3], T('#1a1a20'), true);
    ctx.beginPath(); ctx.moveTo(3.9, -1.55); ctx.lineTo(3.9, 1.55); ctx.moveTo(3.9, -1.5); ctx.lineTo(0.3, -2.1); ctx.moveTo(3.9, 1.5); ctx.lineTo(0.3, 2.1); inked(ctx, leather, 0.4);
    ctx.beginPath(); ctx.moveTo(0.2, -2); ctx.quadraticCurveTo(0.8, 0, 0.2, 2); inked(ctx, gold, 0.4);
    ctx.beginPath(); rune(ctx, 2.2, 0, 0, 0.5, id % 4); faint(ctx, rune0, 0.6, 0.3 + lit * 0.4); faint(ctx, white, 0.2, 0.3 + lit * 0.5);
    ctx.beginPath(); for (let i = -1; i <= 1; i++) leaf(ctx, -0.6, i * 0.5, 1.6, i * 0.7 + msw * 0.3, 0.45, 0); ctx.fillStyle = mane; ctx.fill();          // the forelock
    eyes(ctx, S, 1.6, 1.75, 0.42, k.eye, lit * 0.8 + run);
    RS(ctx);
    if (down) return;
    // ---- the strike: both forehooves home, a flash; the run: wind streaming off it
    if (strike > 0.3) { const a = (strike - 0.3) * 1.4, x = 6.4 * Lf + 6.4; ctx.beginPath(); ctx.arc(x, 0, 7.2, -1.15, 1.15); ctx.arc(x, 0, 4.4, 1.15, -1.15, true); ctx.closePath(); tint(ctx, white, a * 0.5); ctx.beginPath(); ctx.arc(x - 1, 0, 9, -0.9, 0.9); faint(ctx, rune0, 0.8, a); }
    if (run > 0.05) { ctx.beginPath(); for (const y of [-5.6, -2.4, 0.8, 4, 6.4]) { ctx.moveTo(-11 - abs(y) * 0.4, y); ctx.lineTo(-19 - run * 5 - abs(y) * 0.4, y * 1.12); } faint(ctx, white, 0.7, run * 0.7); }
  };

  // ---------------- the kits ----------------
  Object.assign(KITS, {
    skunk: { custom: 'skunk', fit: 0.9, cloth: '#2e2b30', trim: '#f4f2ea', stripe: '#f4f2ec', sheen: '#7a7890', musk: '#b8d040', muskD: '#6a8a20', claw: '#d8d0c0', eye: '#4a3020' },
    cassowary: { custom: 'cassowary', fit: 0.84, cloth: '#24222a', trim: '#2f8fd8', sheen: '#5a5a70', blue: '#2f8fd8', red: '#d8302a', casque: '#8a7656', casqueL: '#d8c8a0', beak: '#3a3638', leg: '#7e7e70', scale: '#3e3e36', claw: '#1e1a18', quill: '#3a3848', eye: '#c8601a' },
    wolverine: { custom: 'wolverine', fit: 0.86, cloth: '#4a3624', trim: '#c8a070', band: '#b89668', brow: '#b8a48a', mask: '#1e1610', claw: '#ece4d2', blood: '#b01e1e', rage: '#ff3a2a', eye: '#e8b030' },
    nightmare: { custom: 'nightmare', fit: 0.76, cloth: '#221c22', trim: '#ff5a3a', sheen: '#6a5a7a', fire0: '#3a1238', fire1: '#c0283a', fire2: '#ff8a3a', hot: '#ffe0a0', eye: '#ff4a2a', hoof: '#2a2224' },
    tyrantlizard: { custom: 'tyrantlizard', fit: 0.74, cloth: '#6a7a3a', trim: '#e8c040', band: '#3e4a22', knob: '#4e5a2c', claw: '#2a2418', tooth: '#f2ecd4', mouth: '#7a1e22', tongue: '#b84a4a', scar: '#c8c098', eye: '#f0c030', dust: '#b8a888', glow: '#fff0c0' },
    sleipnir: { custom: 'sleipnir', fit: 0.78, cloth: '#c8c8d0', trim: '#e8c050', mane: '#eef2fa', maneD: '#9aa0b4', dapple: '#8a8a98', leather: '#2a3a6a', blanket: '#2e3e74', rune: '#8ad8ff', hoof: '#3a3a42', shoe: '#e8ecf4', disc: '#d8dce6', muzzle: '#6a6a74', eye: '#bfefff' },
  });

  // ================= the calling tokens =================
  // A skunk's tail in a clothes-peg, a dagger of claw, a sprung trap, a burning horseshoe, a tooth in its rock, a rune disc.
  if (G.SumArt && G.SumArt.lib && G.ItemArt && G.ItemArt.lib) {
    const INK = '#14121a';
    const DRAW = G.SumArt.DRAW, TOKENS = G.SumArt.TOKENS;
    // the live context and the brushes: fetched as each token is baked, never at load
    let X = null, path, poly, circ, oval, rr, line, glow, star, lin, rad, at, clip, bez, ribbon, trace, tongue;
    const use = function () {
      const A = G.ItemArt.lib, B = G.SumArt.lib;
      path = A.path; poly = A.poly; circ = A.circ; oval = A.oval; rr = A.rr; line = A.line; glow = A.glow; star = A.star;
      lin = B.lin; rad = B.rad; at = B.at; clip = B.clip; bez = B.bez; ribbon = B.ribbon; trace = B.trace; tongue = B.tongue;
      X = A.ctx();
    };
    const def = function (kind, fn) { DRAW[kind] = function (o) { use(); try { fn(o); } finally { X = null; } }; };
    const mixp = function (a, b, q) { return [a[0] + (b[0] - a[0]) * q, a[1] + (b[1] - a[1]) * q]; };
    // the edge of a ribbon pushed out (or in) from its middle line by d
    const edge = function (rb, E, i, d) { const c = rb.C[i], e = E[i], dx = e[0] - c[0], dy = e[1] - c[1], l = Math.hypot(dx, dy) || 1; return [e[0] + dx / l * d, e[1] + dy / l * d]; };

    // the Skunk's tail: a bushy plume of it, black with its white stripe, pinched in a wooden clothes-peg (nobody would
    // hold it bare-handed), a green whiff still coming off it
    def('c_skunk', function () {
      glow(34, 28, 25, 'rgba(184,220,80,0.34)');
      at(31, 34, 0.55, function () {
        const P = bez([0, 13], [-13, 0], [15, -9], [1, -25]);
        const W = function (q) { return 6 + 20 * Math.pow(Math.sin(Math.PI * Math.min(1, q * 0.62 + 0.02)), 0.9); };
        const rb = ribbon(P, W, 48), N = rb.C.length - 1;
        const plume = function () {                                      // tufts of long hair all down both sides, combed toward the tip
          let p = edge(rb, rb.A, 0, 0); X.moveTo(p[0], p[1]);
          for (let i = 0; i + 3 <= N; i += 3) { const c = edge(rb, rb.A, i + 2, i < 3 ? 0.8 : 3.4), e = edge(rb, rb.A, i + 3, -0.3); X.quadraticCurveTo(c[0], c[1], e[0], e[1]); }
          const e = rb.C[N], f = rb.C[N - 2], dx = e[0] - f[0], dy = e[1] - f[1], l = Math.hypot(dx, dy) || 1, w = W(1) * 0.62, z = edge(rb, rb.Z, N, -0.3);
          X.quadraticCurveTo(e[0] + dx / l * w, e[1] + dy / l * w, z[0], z[1]);
          for (let i = N; i - 3 >= 0; i -= 3) { const c = edge(rb, rb.Z, i - 1, i - 3 < 3 ? 0.8 : 3.4), q = edge(rb, rb.Z, i - 3, i - 3 === 0 ? 0 : -0.3); X.quadraticCurveTo(c[0], c[1], q[0], q[1]); }
          X.closePath();
        };
        path(plume, lin(-14, -6, 14, 4, ['#62606c', '#2a2830', '#0e0d12']), null);
        clip(plume, function () {
          [0.45, 0.78].forEach(function (k) { trace(rb.C.slice(5, N - 2).map(function (c, j) { return mixp(c, rb.A[j + 5], k); }), 'rgba(160,160,190,0.3)', 1.2); trace(rb.C.slice(5, N - 2).map(function (c, j) { return mixp(c, rb.Z[j + 5], k); }), 'rgba(160,160,190,0.22)', 1.2); });
          const sr = ribbon(P, function (q) { return W(q) * 0.34 * Math.min(1, q * 5); }, 36);
          path(sr.shape, lin(-6, 0, 6, 0, ['#ffffff', '#f2f0e8', '#bcb8b0']), null);
          trace(sr.C.slice(6, 34), 'rgba(120,120,140,0.3)', 0.9);
          trace(rb.A.slice(6, 44), 'rgba(255,255,255,0.28)', 1.8);
          trace(rb.Z.slice(2), 'rgba(0,0,0,0.5)', 3.6);
        });
        path(plume, null, INK, 2.1);
        // the peg: two prongs of pale wood sprung shut on the root of the tail, a coil of steel at the waist
        [-1, 1].forEach(function (s) {
          path(function () { X.moveTo(s * 0.3, 9.2); X.lineTo(s * 4.2, 10); X.quadraticCurveTo(s * 4.9, 17, s * 4.3, 21.6); X.lineTo(s * 5.5, 29); X.quadraticCurveTo(s * 3.3, 30.8, s * 0.8, 29.8); X.lineTo(s * 0.3, 9.2); X.closePath(); },
            lin(s * 0.3, 0, s * 5.5, 0, ['#f6e6bc', '#d4ac6a', '#9a6c34']), INK, 1.6);
          line([s * 1.7, 12, s * 2.3, 27], 'rgba(120,80,30,0.45)', 0.8);
        });
        [18.4, 20.3, 22.2].forEach(function (y) { oval(0, y, 5.6, 1.3, null, INK, 2.6); oval(0, y, 5.6, 1.3, null, '#d4d8e0', 1.2); });
      });
      // the whiff
      [[52, 22, 0.5, 1], [15, 15, -0.45, 0.9], [56, 40, 0.9, 0.78]].forEach(function (w) {
        at(w[0], w[1], w[2], function () {
          const s = w[3], f = function () { X.moveTo(0, 6 * s); X.bezierCurveTo(3 * s, 3 * s, -3 * s, -1 * s, 0, -4 * s); X.bezierCurveTo(2.4 * s, -6 * s, -1 * s, -8 * s, 1 * s, -10 * s); };
          path(f, null, 'rgba(50,70,20,0.65)', 3.8); path(f, null, '#cce468', 1.8);
        });
      });
    });

    // the Cassowary's dagger: the long inner claw of its foot, black horn, hafted in bone bound with blue cord; a red tassel
    // and a tuft of its own black plumes hung from the pommel
    def('c_cassowary', function () {
      glow(33, 30, 25, 'rgba(70,150,235,0.36)');
      // the plumes and the tassel hang from the pommel, behind it
      const px = 21.5, py = 44.4;
      for (let i = 0; i < 7; i++) {
        const a = -0.55 + i * 0.16, len = 12 + (i % 3) * 2.2, x1 = px + Math.sin(a) * len * 0.9 - 2, y1 = py + Math.cos(a) * len;
        const f = function () { X.moveTo(px, py + 1); X.bezierCurveTo(px + Math.sin(a) * 4, py + 6, x1 + 2, y1 - 5, x1, y1); };
        path(f, null, INK, 3); path(f, null, i % 2 ? '#3a3846' : '#24222c', 1.6);
      }
      const tf = function () { X.moveTo(px + 1.4, py + 2); X.quadraticCurveTo(px + 6, py + 6, px + 6.4, py + 13); X.lineTo(px + 3.6, py + 13.4); X.quadraticCurveTo(px + 3.4, py + 7, px + 0.4, py + 3.4); X.closePath(); };
      path(tf, lin(px, py, px + 6, py + 13, ['#ff6a5a', '#c8221e', '#701010']), INK, 1.4);
      at(34, 30, 0.74, function () {
        // the blade: the claw, long, a little hooked, a pale edge along it
        const P = bez([0, 3], [0.6, -9], [1.8, -19], [-2.4, -28]);
        const rb = ribbon(P, function (q) { return 11 * Math.pow(1 - q, 0.7) + 0.8; }, 32);
        path(rb.shape, lin(-5, -12, 5, -12, ['#7a7068', '#2c2826', '#141214']), null);
        clip(rb.shape, function () {
          [6, 11, 16, 21].forEach(function (i) { trace([rb.A[i], mixp(rb.A[i], rb.Z[i], 0.5), rb.Z[i + 1]], 'rgba(150,140,130,0.35)', 0.9); });
          trace(rb.A.slice(1, 29), 'rgba(255,255,255,0.62)', 1.4);
          trace(rb.Z, 'rgba(0,0,0,0.5)', 2.6);
        });
        path(rb.shape, null, INK, 2.2);
        // the grip: a length of bone bound in blue cord
        rr(-3.7, 3, 7.4, 13.5, 2.2, lin(-3.7, 0, 3.7, 0, ['#f6eed8', '#d2c29a', '#8e7e5a']), INK, 1.8);
        clip(function () { X.rect(-3.6, 3, 7.2, 13.5); }, function () { for (let y = 4.4; y < 17; y += 2.5) { line([-4, y + 1.6, 4, y - 0.4], INK, 2.6); line([-4, y + 1.6, 4, y - 0.4], '#3a8ae0', 1.3); } });
        // the guard: a collar of red cord where the claw is set in the bone
        rr(-5, 0.6, 10, 3.4, 1.5, lin(0, 0.6, 0, 4, ['#ff6a5a', '#d02a24', '#7a1010']), INK, 1.6);
        // the pommel: a knuckle of bone
        circ(0, 18.6, 3.6, rad(-1, 17.6, 4, ['#fffaee', '#d8c8a0', '#8a7a58'], -1.2, 17.4), INK, 1.8);
      });
      star(14, 15, 2.2, '#e0f0ff'); star(53, 50, 1.8, '#e0f0ff');
    });

    // the Wolverine's trap: a steel trap that once held it, sprung and broken; the near jaw bitten through and wrenched
    // off its hinge, a tuft of its fur still caught in the teeth of the other
    def('c_wolverine', function () {
      glow(32, 33, 27, 'rgba(100,160,240,0.32)');
      at(32, 31, -0.2, function () {
        const IRON = function (x0, y0, x1, y1) { return lin(x0, y0, x1, y1, ['#c4cad4', '#727884', '#2e323a']); };
        const R0 = 19, R1 = 15;
        // the springs: a bent bar either side, curled at the end
        [-1, 1].forEach(function (s) { path(function () { X.moveTo(s * (R0 - 2), -2.5); X.lineTo(s * 25.6, -2.5); X.quadraticCurveTo(s * 29.6, 0, s * 25.6, 2.5); X.lineTo(s * (R0 - 2), 2.5); X.closePath(); }, IRON(0, -3, 0, 3), INK, 1.8); });
        // the pan in the middle
        circ(0, 0, 6.6, rad(-1.8, -2, 8, ['#d0d4dc', '#7e848e', '#3a3e46']), INK, 1.8);
        circ(0, 0, 3.6, null, 'rgba(30,34,40,0.5)', 1.2);
        const teeth = function (a0, a1, n) { for (let i = 0; i < n; i++) { const a = a0 + (i + 0.5) * (a1 - a0) / n, w = 0.17; poly([Math.cos(a - w) * (R1 + 0.6), Math.sin(a - w) * (R1 + 0.6), Math.cos(a) * (R1 - 4.6), Math.sin(a) * (R1 - 4.6), Math.cos(a + w) * (R1 + 0.6), Math.sin(a + w) * (R1 + 0.6)], lin(Math.cos(a) * R1, Math.sin(a) * R1, Math.cos(a) * (R1 - 4.6), Math.sin(a) * (R1 - 4.6), ['#9aa0aa', '#f0f2f6']), INK, 1.1); } };
        // the far jaw: half a ring of toothed iron, still on its hinges, a tuft of brown fur caught in its teeth
        teeth(Math.PI * 1.07, Math.PI * 1.93, 6);
        path(function () { X.arc(0, 0, R0, Math.PI, Math.PI * 2); X.arc(0, 0, R1, Math.PI * 2, Math.PI, true); X.closePath(); }, IRON(-10, -R0, 10, -R1), INK, 2);
        path(function () { X.arc(0, 0, R0 - 1.4, Math.PI * 1.15, Math.PI * 1.6); }, null, 'rgba(255,255,255,0.5)', 1.1);
        at(-2.8, -13.6, -0.25, function () {
          const tuft = function () { X.moveTo(-4.2, 2); X.bezierCurveTo(-7, -3, -4, -9.6, -1.2, -12); X.quadraticCurveTo(-0.2, -8, 1.4, -12.6); X.bezierCurveTo(4.8, -8.4, 6, -2.6, 3.8, 2.2); X.closePath(); };
          path(tuft, lin(-5, -10, 5, 0, ['#9a7650', '#5e4228', '#2e2014']), INK, 1.4);
          clip(tuft, function () { path(function () { X.moveTo(-7, -5.6); X.quadraticCurveTo(0, -7.4, 7, -4.6); }, null, 'rgba(222,188,136,0.95)', 2.6); line([-1.4, 1, -2.2, -8], 'rgba(20,12,6,0.5)', 0.9); line([1.4, 1, 2, -8.6], 'rgba(20,12,6,0.5)', 0.9); });
        });
        // the hinge posts
        [-1, 1].forEach(function (s) { rr(s * (R0 - 0.4) - 1.9, -3, 3.8, 6, 1.2, IRON(-2, -3, 2, 3), INK, 1.5); });
        // the near jaw: torn off its left hinge and bent out, gnawed through at the break
        at(R0 - 0.4, 0.6, 0.5, function () {
          X.translate(-(R0 - 0.4), -0.6);
          teeth(Math.PI * 0.1, Math.PI * 0.76, 5);
          const near = function () { X.arc(0, 0, R0, 0.05, Math.PI * 0.8); X.lineTo(Math.cos(Math.PI * 0.82) * (R0 - 1.4), Math.sin(Math.PI * 0.82) * (R0 - 1.4)); X.lineTo(Math.cos(Math.PI * 0.79) * (R1 + 1.2), Math.sin(Math.PI * 0.79) * (R1 + 1.2)); X.arc(0, 0, R1, Math.PI * 0.78, 0.05, true); X.closePath(); };
          path(near, IRON(0, R0, 0, R1), INK, 2);
          clip(near, function () { [[0.4, 1.4], [0.54, 1.1], [0.66, 1.5]].forEach(function (g) { const a = Math.PI * g[0]; circ(Math.cos(a) * (R0 - 0.6), Math.sin(a) * (R0 - 0.6), g[1], 'rgba(24,26,32,0.8)', null); }); path(function () { X.arc(0, 0, R0 - 1.4, 0.3, 1.9); }, null, 'rgba(255,255,255,0.45)', 1.1); });
        });
        circ(R0 - 0.4, 0, 1.5, '#dce0e8', INK, 1);
      });
      star(54, 12, 2.1, '#e6f2ff'); star(10, 52, 1.7, '#e6f2ff');
    });

    // the Nightmare's shoe: a horseshoe of black iron, red-hot through, its nails glowing, still burning with its dark fire
    def('c_nightmare', function () {
      glow(32, 30, 27, 'rgba(255,80,50,0.45)');
      at(32, 37, -0.1, function () {
        const U = bez([-12, 15], [-20, -18], [20, -18], [12, 15]);
        const rb = ribbon(U, function (q) { return 7.2 + Math.sin(q * Math.PI) * 1.4; }, 40);
        // the dark fire rising off its toe: smoke-dark outside, ember within
        [[-10, -6, 0.78, -0.55], [10, -6, 0.78, 0.55], [-5, -10, 1.02, -0.25], [5, -10, 1.02, 0.3], [0, -11, 1.25, 0.05]].forEach(function (f) { tongue(f[0], f[1], f[2] * 1.18, f[3], 'rgba(58,18,56,0.9)', null); });
        [[-10, -6, 0.68, -0.55], [10, -6, 0.68, 0.55], [-5, -10, 0.9, -0.25], [5, -10, 0.9, 0.3], [0, -11, 1.12, 0.05]].forEach(function (f) { tongue(f[0], f[1], f[2], f[3], '#c8283c', '#ff8a3a'); });
        tongue(0, -10.4, 0.62, 0.05, '#ffb050', '#fff0b0');
        // the shoe
        path(rb.shape, lin(-14, -14, 14, 14, ['#6a6070', '#2e2830', '#141016']), null);
        clip(rb.shape, function () {
          trace(rb.Z, 'rgba(255,80,40,0.9)', 4.4); trace(rb.Z, '#ffc070', 1.2);           // the heat along its inner edge
          trace(rb.A.slice(3, 37), 'rgba(255,255,255,0.32)', 1.5);
          const crease = rb.C.map(function (c, i) { return mixp(c, rb.A[i], 0.3); });
          trace(crease.slice(3, 38), 'rgba(0,0,0,0.5)', 1.6);
          [[8, 5], [24, 30], [16, 18]].forEach(function (c) { trace([rb.Z[c[0]], mixp(rb.Z[c[0]], rb.A[c[0] + 1], 0.55), mixp(rb.Z[c[0] + 2], rb.A[c[0] + 2], 0.8)], '#ff7a3a', 1.1); });
        });
        path(rb.shape, null, INK, 2.3);
        // the nails, glowing
        [6, 11, 16, 24, 29, 34].forEach(function (i) { const p = mixp(rb.C[i], rb.A[i], 0.3); rr(p[0] - 1.5, p[1] - 1.1, 3, 2.2, 0.7, rad(p[0], p[1], 2, ['#fff4c0', '#ff8a2a', '#a01e10']), INK, 0.9); });
        // the heels
        [[0, 1], [40, -1]].forEach(function (h) { const a = rb.A[h[0]], z = rb.Z[h[0]]; poly([a[0], a[1], z[0], z[1], z[0] + h[1] * 0.6, z[1] + 3, a[0] - h[1] * 0.2, a[1] + 3], lin(0, 14, 0, 18, ['#4a4250', '#1a161c']), INK, 1.5); });
      });
      circ(14, 18, 1.1, '#ff9a4a', null); circ(50, 14, 0.9, '#ffc070', null); circ(47, 24, 0.8, '#ff7a3a', null);
    });

    // the Tyrant Lizard's tooth: as long as a dagger, curved back, saw-edged on both sides; still in the broken rock it was
    // found in
    def('c_tyrantlizard', function () {
      glow(32, 30, 26, 'rgba(255,200,100,0.36)');
      at(32, 33, 0.22, function () {
        const P = bez([-1, 13], [-3.4, 1], [-3.4, -13], [7, -27.5]);
        const W = function (q) { return 17.5 * Math.pow(1 - q, 0.78) + 0.8; };
        const rb = ribbon(P, W, 36), N = rb.C.length - 1;
        const saw = function () {
          let p = rb.A[0]; X.moveTo(p[0], p[1]);
          for (let i = 1; i <= N; i++) { p = edge(rb, rb.A, i, i % 2 ? 0.9 : 0); X.lineTo(p[0], p[1]); }
          for (let i = N; i >= 0; i--) { p = edge(rb, rb.Z, i, i % 2 ? 0.9 : 0); X.lineTo(p[0], p[1]); }
          X.closePath();
        };
        path(saw, lin(-6, 12, 4, -24, [[0, '#8a6a40'], [0.3, '#c8a870'], [0.6, '#f0e2bc'], [1, '#fffbea']]), null);
        clip(saw, function () {
          trace(rb.A.slice(6, 33), 'rgba(255,255,255,0.65)', 1.8);
          trace(rb.Z, 'rgba(90,60,30,0.45)', 4);
          [9, 15, 21].forEach(function (i) { trace([rb.A[i], mixp(rb.A[i], rb.Z[i], 0.5), rb.Z[i + 1]], 'rgba(120,90,50,0.35)', 0.9); });
          line([-6.4, -2, -2, -4.4, 0.4, -3, 3.4, -6.2], 'rgba(60,40,20,0.75)', 1);           // a crack across it
        });
        path(saw, null, INK, 2);
        // the rock it is set in
        const rock = function () { X.moveTo(-17, 18); X.lineTo(-15, 9.6); X.lineTo(-9.4, 5.2); X.lineTo(-2.4, 7.6); X.lineTo(4.6, 4.6); X.lineTo(12, 8.2); X.lineTo(16.4, 15); X.lineTo(13, 22); X.lineTo(0, 24.4); X.lineTo(-12, 23.2); X.closePath(); };
        path(rock, lin(-12, 4, 10, 24, ['#b0a290', '#726656', '#3a322c']), null);
        clip(rock, function () {
          poly([-15, 9.6, -9.4, 5.2, -2.4, 7.6, -6, 12, -13, 13.4], 'rgba(255,255,255,0.18)', null);
          poly([4.6, 4.6, 12, 8.2, 9, 11.6, 2.6, 9.4], 'rgba(255,255,255,0.12)', null);
          line([-6, 12, -3.4, 17, -6.4, 23], 'rgba(30,24,20,0.55)', 1.2); line([9, 11.6, 7.4, 17.4, 11, 21], 'rgba(30,24,20,0.5)', 1.1);
          [[-10, 18, 0.9], [3, 19, 0.8], [-1, 14, 0.7], [11, 15, 0.7]].forEach(function (s) { circ(s[0], s[1], s[2], 'rgba(30,24,20,0.4)', null); });
          path(function () { X.ellipse(-3, 7.6, 7, 2.6, -0.1, 0, Math.PI * 2); }, 'rgba(30,22,16,0.45)', null);      // the socket the tooth stands in
        });
        path(rock, null, INK, 2.2);
      });
      star(14, 14, 2.4, '#fff4d8'); star(52, 46, 1.8, '#fff4d8');
    });

    // Sleipnir's disc: a silver medallion off the breast of its harness, an eight-legged horse struck on its face, a ring of
    // runes round it, glowing; a gold loop to hang it by
    def('c_sleipnir', function () {
      glow(32, 34, 27, 'rgba(150,215,255,0.45)');
      const cx = 32, cy = 35.5, R = 18.2;
      // the loop
      circ(cx, cy - R - 6, 3.6, null, INK, 3.8); circ(cx, cy - R - 6, 3.6, null, '#f0c860', 1.9);
      rr(cx - 4.6, cy - R - 3.6, 9.2, 5, 1.6, lin(cx - 4.6, 0, cx + 4.6, 0, ['#fff2b4', '#f0bc44', '#a8700e']), INK, 1.5);
      [cx - 2, cx, cx + 2].forEach(function (x) { line([x, cy - R - 3.2, x, cy - R + 1], 'rgba(120,70,8,0.6)', 0.7); });
      // the disc, its twisted rim
      circ(cx, cy, R, rad(cx - 5, cy - 6, R + 4, ['#ffffff', '#dfe3ec', '#a2a8b8', '#5e6474']), INK, 2.4);
      for (let i = 0; i < 40; i++) { const a = i * Math.PI * 2 / 40, c = Math.cos(a), s = Math.sin(a); line([cx + c * (R - 2.4), cy + s * (R - 2.4), cx + Math.cos(a + 0.09) * (R - 0.6), cy + Math.sin(a + 0.09) * (R - 0.6)], 'rgba(50,56,72,0.55)', 0.8); }
      circ(cx, cy, R - 2.8, null, 'rgba(40,46,60,0.6)', 1);
      // the band of runes
      path(function () { X.arc(cx, cy, R - 3.2, 0, Math.PI * 2); X.arc(cx, cy, 11.4, 0, Math.PI * 2, true); }, 'rgba(54,62,84,0.42)', null);
      circ(cx, cy, 11.4, null, 'rgba(40,46,60,0.6)', 1);
      const glyph = function (x, y, a, h, k) {
        const c = Math.cos(a), s = Math.sin(a), Pt = function (u, v) { return [x + c * u - s * v, y + s * u + c * v]; };
        const strokes = [[[0, -h, 0, h], [0, -0.1 * h, 0.7 * h, -0.8 * h], [0, 0.35 * h, 0.7 * h, -0.3 * h]], [[0, -h, 0, h], [0, -0.1 * h, 0.65 * h, -0.85 * h], [0, -0.1 * h, -0.65 * h, -0.85 * h]],
          [[0, -h, 0, h], [0, -h, 0.6 * h, -0.3 * h], [0, -h, -0.6 * h, -0.3 * h]], [[0, -h, 0, h], [0, -0.6 * h, 0.6 * h, 0], [0.6 * h, 0, 0, 0.6 * h]], [[-0.45 * h, -h, -0.45 * h, h], [0.45 * h, -h, 0.45 * h, h], [-0.45 * h, -h, 0.45 * h, h], [0.45 * h, -h, -0.45 * h, h]]][k % 5];
        strokes.forEach(function (q) { const p0 = Pt(q[0], q[1]), p1 = Pt(q[2], q[3]); line([p0[0], p0[1], p1[0], p1[1]], 'rgba(120,210,255,0.55)', 2.6); });
        strokes.forEach(function (q) { const p0 = Pt(q[0], q[1]), p1 = Pt(q[2], q[3]); line([p0[0], p0[1], p1[0], p1[1]], '#effbff', 0.95); });
      };
      for (let i = 0; i < 10; i++) { const a = i * Math.PI * 2 / 10 - Math.PI / 2 + 0.31, r = (R - 3.2 + 11.4) / 2; glyph(cx + Math.cos(a) * r, cy + Math.sin(a) * r, a + Math.PI / 2, 2.1, i); }
      // the eight-legged horse, struck in the middle, at the gallop
      const hx = cx - 0.6, hy = cy + 0.6, ink = 'rgba(30,34,46,0.9)', face = lin(hx - 8, hy - 6, hx + 8, hy + 6, ['#ffffff', '#e8ecf4', '#aeb4c4']);
      for (let i = 0; i < 4; i++) {                                    // the legs: four reaching forward, four flung back
        const f = i / 3;
        line([hx + 3.2, hy + 1.4, hx + 5 + f * 1.6, hy + 4.6 - f * 0.4, hx + 6.6 + f * 2.8, hy + 7 - f * 1.4], ink, 1.5);
        line([hx - 3.8, hy + 1.4, hx - 5.8 - f * 1.4, hy + 4.4 - f * 0.2, hx - 7.2 - f * 2.6, hy + 7.2 - f * 1.2], ink, 1.5);
      }
      path(function () { X.moveTo(hx - 6.2, hy - 0.6); X.bezierCurveTo(hx - 9, hy - 2, hx - 10.4, hy + 1, hx - 10.6, hy + 4.4); X.quadraticCurveTo(hx - 9, hy + 1.6, hx - 6, hy + 1); X.closePath(); }, face, ink, 0.9);     // the tail
      path(function () { X.ellipse(hx, hy, 6.4, 2.9, -0.04, 0, Math.PI * 2); }, face, ink, 1.1);
      path(function () { X.moveTo(hx + 3.4, hy - 1.8); X.quadraticCurveTo(hx + 5.6, hy - 4.6, hx + 6.4, hy - 7.6); X.lineTo(hx + 9.8, hy - 4.6); X.quadraticCurveTo(hx + 8.6, hy - 4.6, hx + 7.8, hy - 4.2); X.quadraticCurveTo(hx + 7, hy - 1.4, hx + 5.6, hy + 0.6); X.closePath(); }, face, ink, 1.1);   // neck and head
      line([hx + 6.6, hy - 7.2, hx + 6.4, hy - 9.2], ink, 0.9);
      line([hx + 3.8, hy - 2.6, hx + 5.8, hy - 6.4], 'rgba(80,90,110,0.6)', 0.8);
      circ(hx + 7.6, hy - 6, 0.5, '#3a8ad0', null);
    });

    TOKENS.skunk = { k: 'c_skunk' }; TOKENS.cassowary = { k: 'c_cassowary' }; TOKENS.wolverine = { k: 'c_wolverine' };
    TOKENS.nightmare = { k: 'c_nightmare' }; TOKENS.tyrantlizard = { k: 'c_tyrantlizard' }; TOKENS.sleipnir = { k: 'c_sleipnir' };
  }
})(typeof window !== 'undefined' ? window : globalThis);
