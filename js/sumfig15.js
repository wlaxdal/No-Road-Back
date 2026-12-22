// NO ROAD BACK - the fourth calling, the guardians: their figures on the field and their calling tokens. The pillbug, the
// gargoyle, the musk ox, the white elephant, the lamassu and the walking keep. Same space as js/figures.js: body radius 10,
// facing +x, +y on the right. Their tokens follow, drawn as js/sumart3.js draws.
(function (root) {
  'use strict';
  const G = root.G;
  if (!G || !G.Fig || !G.Fig.lib) return;
  const CUSTOM = G.Fig.CUSTOM, KITS = G.Fig.KITS, lib = G.Fig.lib;
  const TAU = lib.TAU, PI = Math.PI, OUT = lib.OUT, mix = lib.mix, lerp = lib.lerp, clamp01 = lib.clamp01, easeOut = lib.easeOut, smooth = lib.smooth;
  const ell = lib.ell, limb = lib.limb, poly = lib.poly, glow = lib.glow, FS = lib.FS, SV = lib.SV, RS = lib.RS, RT = lib.RT;
  const sin = Math.sin, cos = Math.cos, sqrt = Math.sqrt, abs = Math.abs;

  // ---------------- brushes ----------------
  function pen(ctx) { ctx.strokeStyle = OUT; ctx.lineWidth = lib.pw(); }
  function ink(ctx, col, w) { ctx.strokeStyle = col; ctx.lineWidth = w; ctx.stroke(); pen(ctx); }                 // stroke the path, put the pen back
  function inked(ctx, col, w) { ctx.strokeStyle = lib.inkOf(col); ctx.lineWidth = w + 1.3 * lib.pk(); ctx.stroke(); ink(ctx, col, w); }  // the same with a dark edge
  function faint(ctx, col, w, a) { const A = lib.alpha(); ctx.globalAlpha = Math.max(0, Math.min(1, a)) * A; ink(ctx, col, w); ctx.globalAlpha = A; }
  function wash(ctx, col, a) { const A = lib.alpha(); ctx.globalAlpha = Math.max(0, Math.min(1, a)) * A; ctx.fillStyle = col; ctx.fill(); ctx.globalAlpha = A; }      // a see-through fill
  function jab(a, k) { return a < 0 ? 0 : a < k ? easeOut(a / k) : 1 - smooth((a - k) / (1 - k)); }            // a strike: out fast, home slowly
  function rnd(n) { const h = sin(n * 12.9898 + 78.233) * 43758.5453; return h - Math.floor(h); }
  function qx(a, b, c, q) { const m = 1 - q; return m * m * a + 2 * m * q * b + q * q * c; }                     // a point along a curve
  function tube(ctx, x0, y0, cx, cy, x1, y1, w, col) { ctx.beginPath(); ctx.moveTo(x0, y0); ctx.quadraticCurveTo(cx, cy, x1, y1); inked(ctx, col, w); }
  function eyes(ctx, x, y, r, col, a) { for (const s of [-1, 1]) { glow(ctx, x, s * y, r * 2.4, col, 0.38 * a); glow(ctx, x, s * y, r, col, 1); } }
  function shut(ctx, x, y, r) { ctx.beginPath(); ctx.moveTo(x - r, -y); ctx.lineTo(x + r, -y); ctx.moveTo(x - r, y); ctx.lineTo(x + r, y); ctx.stroke(); }
  function puff(ctx, x, y, rx, ry, n, d, fill) {                     // a scalloped edge: wool, long hair, curls
    ctx.beginPath(); ctx.moveTo(x + rx, y);
    for (let i = 1; i <= n; i++) { const a = i * TAU / n, m = a - PI / n; ctx.quadraticCurveTo(x + cos(m) * rx * (1 + d), y + sin(m) * ry * (1 + d), x + cos(a) * rx, y + sin(a) * ry); }
    ctx.closePath(); FS(ctx, fill);
  }
  function leaf(ctx, x0, y0, x1, y1, w, bend) {                       // the path of an ear, a prong or a feather from root to tip
    const dx = x1 - x0, dy = y1 - y0, len = sqrt(dx * dx + dy * dy) || 1, nx = -dy / len, ny = dx / len, mx = x0 + dx * 0.45 + nx * (bend || 0), my = y0 + dy * 0.45 + ny * (bend || 0);
    ctx.moveTo(x0, y0); ctx.quadraticCurveTo(mx + nx * w, my + ny * w, x1, y1); ctx.quadraticCurveTo(mx - nx * w, my - ny * w, x0, y0);
  }
  function hoop(ctx, x, y, r, col, w, a) { if (a <= 0.02) return; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); faint(ctx, col, w, a); }
  function taunt(ctx, cast, col, r0) {                                // the challenge a guardian throws out: rings pushing away from it
    if (cast <= 0) return;
    hoop(ctx, 0, 0, r0 + (1 - cast) * 8, col, 1.3, cast * 0.85);
    hoop(ctx, 0, 0, r0 - 2 + (1 - cast) * 4, col, 0.7, cast * 0.5);
  }
  function rings(ctx, x, y, r0, span, k, col, w, half) {              // three rings of a call, spreading as it fades
    for (let j = 0; j < 3; j++) {
      const q = ((1 - k) * 1.1 + j * 0.3) % 1;
      ctx.beginPath(); ctx.arc(x, y, r0 + q * span, -half, half); faint(ctx, col, w * (1 - q * 0.5), k * (1 - q) * 0.9);
    }
  }
  function dots(ctx, pts, r, col) { ctx.beginPath(); for (let i = 0; i < pts.length; i += 2) { ctx.moveTo(pts[i] + r, pts[i + 1]); ctx.arc(pts[i], pts[i + 1], r, 0, TAU); } ctx.fillStyle = col; ctx.fill(); }
  // a tapering horn, tusk or trunk along the curve (x0,y0)-(cx,cy)-(x1,y1), from q0 to q1 of the way: w0 across at its root, w1 at its end
  function taper(ctx, x0, y0, cx, cy, x1, y1, w0, w1, q0, q1) {
    const n = 10; ctx.beginPath();
    for (let j = 0; j <= 2 * n + 1; j++) {
      const bk = j > n, i = bk ? 2 * n + 1 - j : j, q = q0 + (q1 - q0) * i / n, m = 1 - q;
      const x = m * m * x0 + 2 * m * q * cx + q * q * x1, y = m * m * y0 + 2 * m * q * cy + q * q * y1;
      const dx = 2 * m * (cx - x0) + 2 * q * (x1 - cx), dy = 2 * m * (cy - y0) + 2 * q * (y1 - cy), d = sqrt(dx * dx + dy * dy) || 1;
      const w = lerp(w0, w1, q) * (bk ? -0.5 : 0.5), px = x - dy / d * w, py = y + dx / d * w;
      if (j) ctx.lineTo(px, py); else ctx.moveTo(px, py);
    }
    ctx.closePath();
  }
  // a short stroke across that same curve at q, w long: a band round a tusk, a ring on a trunk
  function across(ctx, x0, y0, cx, cy, x1, y1, q, w) {
    const m = 1 - q, x = qx(x0, cx, x1, q), y = qx(y0, cy, y1, q), dx = 2 * m * (cx - x0) + 2 * q * (x1 - cx), dy = 2 * m * (cy - y0) + 2 * q * (y1 - cy), d = sqrt(dx * dx + dy * dy) || 1;
    ctx.moveTo(x + dy / d * w / 2, y - dx / d * w / 2); ctx.lineTo(x - dy / d * w / 2, y + dx / d * w / 2);
  }
  function box(ctx, x, y, w, h, r) { ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
  function rakes(ctx, x, y, len, a, col) {                            // three claw marks torn in the air
    ctx.beginPath();
    for (let i = -1; i <= 1; i++) { const o = i * 1.4; ctx.moveTo(x + o - len * 0.3, y - len * 0.5 + o * 0.3); ctx.quadraticCurveTo(x + o + len * 0.18, y + o * 0.3, x + o + len * 0.3, y + len * 0.5 + o * 0.3); }
    faint(ctx, col, 0.8, a);
  }
  // which side strikes: it changes with each new blow
  function side(S, key) { const u = S.u; if (!u) return 1; if (S.atk >= 0) { if (!u[key]) { u[key] = 1; u[key + 's'] = !u[key + 's']; } } else u[key] = 0; return u[key + 's'] ? -1 : 1; }
  // where the sun stands, as an angle in the figure's own frame (the screen's upper left, however it is turned), and a
  // flat face of a solid lit or shaded by it
  const SUNA = Math.atan2(-0.78, -0.62);
  function sunOf(ctx, S) { const m = ctx.getTransform ? ctx.getTransform() : null; return SUNA - (m && (m.a || m.b) ? Math.atan2(m.b, m.a) : (S.u && S.u.face) || 0); }
  function facet(ctx, na, sun, a) { const l = cos(na - sun); if (l > 0) wash(ctx, '#fff4dc', l * a); else wash(ctx, '#181430', -l * a * 1.2); }

  // ================= the pillbug =================
  // Small, round, and entirely unimpressed. Its plates, the head's first: where each one's rear edge meets the side, and
  // how far back that edge bows at the middle. Each lies over the root of the one behind it; on Roll Up the whole of it
  // curls into a ball and the plates become bands round it.
  const PBX = [7.4, 4.6, 2.9, 1.2, -0.5, -2.2, -3.8, -5.3, -6.4, -7.3, -8.1, -8.8];
  const PBW = [2.2, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.75, 0.65, 0.6, 0.55, 0.5];
  const PCX = -0.3, PA = 9.4, PB = 6.3, PR = 6.9;                    // its oval, and the ball it rolls into
  let EX = 0, EY = 0;
  function pbHalf(x) { const m = (x - PCX) / PA; return PB * sqrt(Math.max(0, 1 - m * m)); }
  function pbEdge(i, q, c, lobe) {                                    // a point on plate i's rear edge, q -1 at its left end to 1 at its right
    const bx = PBX[i], ph = Math.max(-1, Math.min(1, (bx + 0.6) / 6.2)) * PI / 2, r = sqrt(Math.max(0, 1 - q * q));
    EX = lerp(bx - PBW[i] * (1 - q * q), PR * sin(ph) * r, c);
    EY = lerp((pbHalf(bx) + (abs(q) > 0.99 ? lobe : 0)) * q, PR * q, c);
  }
  function pbPlate(ctx, i, c, lobe) {                                 // plate i: its rear edge, then forward round the nose, a lobe at each rear corner
    const x0 = PBX[i], xs = Math.min(x0 + (lobe > 0 ? 1.5 : 0), PCX + PA - 0.05), th = Math.acos((xs - PCX) / PA);
    ctx.beginPath();
    for (let j = 0; j <= 10; j++) { pbEdge(i, j / 5 - 1, c, lobe); if (j) ctx.lineTo(EX, EY); else ctx.moveTo(EX, EY); }
    if (lobe > 0) for (let j = 1; j <= 3; j++) { const f = j / 3, x = lerp(x0, xs, f), a = PI / 2 - 0.1 * f; ctx.lineTo(lerp(x, PR * cos(a), c), lerp(pbHalf(x) + lobe * (1 - f), PR * sin(a), c)); }
    for (let j = 0; j <= 12; j++) { const f = j / 12, a = th * (1 - 2 * f), b = (PI / 2 - 0.1) * (1 - 2 * f); ctx.lineTo(lerp(PCX + PA * cos(a), PR * cos(b), c), lerp(PB * sin(a), PR * sin(b), c)); }
    if (lobe > 0) for (let j = 2; j >= 1; j--) { const f = j / 3, x = lerp(x0, xs, f), a = -(PI / 2 - 0.1 * f); ctx.lineTo(lerp(x, PR * cos(a), c), lerp(-pbHalf(x) - lobe * (1 - f), PR * sin(a), c)); }
    ctx.closePath();
  }
  function pbBelly(ctx, S, hide, legC) {                              // fallen: turned over on its back, its little legs curled up
    const T = S.T, k = S.k, id = S.id, under = T(k.belly), seam = T(mix(k.belly, '#000000', 0.35)), w = sin(id * 2.1) * 0.4;
    for (const s of [-1, 1]) { limb(ctx, 8.2, s * 1.2, 10, s * 3.4, 0.6, legC); limb(ctx, 10, s * 3.4, 10.8 + w * s, s * 5.2, 0.5, legC); }
    for (const s of [-1, 1]) { ctx.beginPath(); leaf(ctx, -8.7, s * 1.1, -10.9, s * 2.1, 0.55, 0); FS(ctx, hide); }
    ell(ctx, PCX, 0, PA, PB, hide);
    ell(ctx, PCX + 0.3, 0, PA - 1.2, PB - 1.3, under);
    ctx.beginPath(); for (let i = 1; i < PBX.length; i++) { const x = PBX[i] + 0.3, hw = pbHalf(x) - 1.5; if (hw < 0.6) continue; ctx.moveTo(x, -hw); ctx.quadraticCurveTo(x + 0.6, 0, x, hw); } faint(ctx, seam, 0.5, 0.8);
    ell(ctx, 6.9, 0, 1.4, 2, seam);                                   // its mouthparts
    for (let i = 1; i <= 7; i++) {
      const x = PBX[i] + 0.9;
      for (const s of [-1, 1]) { const kx = x + 0.6, ky = s * 3.5, fx = x + 1.5, fy = s * (2.1 + ((i + (s > 0 ? 1 : 0)) % 2) * 0.5); limb(ctx, x, s * 1.3, kx, ky, 0.75, legC); limb(ctx, kx, ky, fx, fy, 0.6, legC); }
    }
  }
  CUSTOM.pillbug = function (ctx, S) {
    const k = S.k, P = S.P, T = S.T, t = S.t, id = S.id, walk = S.walk, down = S.down;
    const butt = jab(S.atk, 0.3), wind = S.wind, cast = down ? 0 : S.cast, c = smooth(clamp01(cast * 1.7));
    const hide = P.cloth, dark = P.clothD, rim = T(k.rim), spot = T(k.spot), legC = T(k.leg), shine = T(k.glow), white = T('#ffffff');
    if (down) { pbBelly(ctx, S, dark, legC); return; }
    const gait = Math.min(1, sqrt(walk * walk + S.bounce * S.bounce)), lobe = 0.32 * (1 - c);
    ctx.translate((butt * 2.2 - wind * 1.1) * (1 - c), 0);
    if (cast > 0) glow(ctx, 0, 0, 10, shine, 0.24 * cast);
    // ---- seven pairs of short legs, a ripple running down them as it goes; drawn in as it rolls
    if (c < 0.8) {
      const g = 1 - c / 0.8;
      for (let i = 1; i <= 7; i++) {
        const x0 = PBX[i] + 0.8, hw = pbHalf(x0);
        for (const s of [-1, 1]) {
          const ph = S.step * 1.3 - i * 0.9 + (s > 0 ? PI : 0), sw = sin(ph) * 1.2 * gait, up = Math.max(0, cos(ph)) * gait;
          const kx = x0 + 0.2 + sw * 0.4, ky = s * (hw + 0.7 * g), fx = x0 - 0.3 + sw, fy = s * (hw + (1.9 - up * 0.5) * g);
          limb(ctx, x0, s * (hw - 1.8) * g, kx, ky, 0.8, legC); limb(ctx, kx, ky, fx, fy, 0.65, legC);
        }
      }
    }
    // ---- the two prongs of its tail, and its elbowed feelers, under the plates
    if (c < 0.4) for (const s of [-1, 1]) { const g = 1 - c / 0.4, w = sin(t * 1.7 + id + s) * 0.15; ctx.beginPath(); leaf(ctx, -8.7, s * 1.1, -8.7 - 2.3 * g, s * (1.5 + 0.5 * g + w), 0.6, 0); FS(ctx, dark); }
    if (c < 0.5) {
      const g = 1 - c / 0.5;
      for (const s of [-1, 1]) {
        const tw = sin(t * 3.1 + id * 1.7 + s) * 0.14 + sin(t * 7.3 + s * 2) * 0.05, bk = wind * 0.45 - butt * 0.25 + (1 - g) * 0.8;
        const x0 = 8.3, y0 = s * 1.3, a1 = s * (0.9 + tw + bk), x1 = x0 + cos(a1) * 2.6 * g, y1 = y0 + sin(a1) * 2.6 * g;
        const a2 = s * (0.22 + tw * 1.5 + bk * 1.2), x2 = x1 + cos(a2) * 2.8 * g, y2 = y1 + sin(a2) * 2.8 * g;
        limb(ctx, x0, y0, x1, y1, 0.7, legC); limb(ctx, x1, y1, x2, y2, 0.55, legC);
        ell(ctx, x2, y2, 0.5, 0.36, legC, a2);
      }
    }
    // ---- the shell: the whole of it, then its plates laid on from the tail forward, each over the root of the one behind
    ctx.beginPath(); ctx.ellipse(lerp(PCX, 0, c), 0, lerp(PA, PR, c), lerp(PB, PR, c), 0, 0, TAU); FS(ctx, dark);
    const tailC = T(mix(k.cloth, '#000000', 0.1));
    for (let i = PBX.length - 1; i >= 0; i--) {
      pbPlate(ctx, i, c, i ? lobe : 0); FS(ctx, i >= 8 ? tailC : hide);
      ctx.beginPath(); for (let j = 1; j <= 9; j++) { pbEdge(i, j / 5 - 1, c, 0); if (j > 1) ctx.lineTo(EX - 0.35, EY); else ctx.moveTo(EX - 0.35, EY); } faint(ctx, OUT, 0.8, 0.22);
      ctx.beginPath(); for (let j = 1; j <= 9; j++) { pbEdge(i, j / 5 - 1, c, 0); if (j > 1) ctx.lineTo(EX + 0.36, EY); else ctx.moveTo(EX + 0.36, EY); } faint(ctx, rim, 0.55, 0.85);
    }
    // the pale spots in a row down each side
    ctx.beginPath();
    for (let i = 1; i <= 7; i++) for (const q of [-0.55, 0.55]) { pbEdge(i, q, c, 0); const x1 = EX, y1 = EY; pbEdge(i - 1, q, c, 0); const x = (x1 + EX) / 2 + 0.1, y = (y1 + EY) / 2; ctx.moveTo(x + 0.42, y); ctx.ellipse(x, y, 0.42, 0.55, 0, 0, TAU); }
    wash(ctx, spot, 0.7);
    // the dome of it, lit
    { const A = lib.alpha(); ctx.globalAlpha = A * (0.32 + c * 0.2); ell(ctx, lerp(PCX, 0, c), 0, lerp(PA, PR, c), lerp(PB, PR, c), hide); ctx.globalAlpha = A; }
    // ---- the head: a ridge for a brow, small dark eyes with the lids half down
    if (c < 0.25) {
      ctx.beginPath(); ctx.moveTo(6.7, -2.4); ctx.quadraticCurveTo(7.9, 0, 6.7, 2.4); faint(ctx, rim, 0.5, 0.6);
      for (const s of [-1, 1]) {
        ell(ctx, 7.2, s * 2.5, 0.62, 0.5, T(k.eye));
        ctx.beginPath(); ctx.ellipse(7.2, s * 2.5, 0.7, 0.58, 0, s > 0 ? PI : 0, s > 0 ? TAU : PI); ctx.closePath(); ctx.fillStyle = hide; ctx.fill(); ink(ctx, dark, 0.35);
        ctx.fillStyle = white; ctx.beginPath(); ctx.arc(7.4, s * 2.74, 0.13, 0, TAU); ctx.fill();
      }
    }
    if (butt > 0.35) { ctx.beginPath(); ctx.arc(9.6, 0, 4.4, -0.8, 0.8); faint(ctx, white, 0.9, (butt - 0.35) * 1.5); }
    // ---- Roll Up: a hard ball, a shine across the top of it, the challenge rung out
    if (cast > 0) {
      const sun = sunOf(ctx, S);
      ctx.beginPath(); ctx.arc(0, 0, PR - 1.3, sun - 0.6, sun + 0.6); faint(ctx, white, 1.1, c * 0.75);
      taunt(ctx, cast, shine, 10.5);
    }
  };

  // ================= the gargoyle =================
  // Three hundred years on a cathedral roof. It goes on all fours, hunched, its bat's wings folded down its back; horns
  // swept back, a snarl, eyes like coals. Its stone is weathered, cracked and grown with moss. Stone Skin throws the wings
  // wide and closes the stone over it.
  const GYMOSS = [-1.4, -2.1, 1, -0.4, -2.7, 0.7, -2.6, -1.5, 0.6, 3.4, 2.7, 0.8, 2.6, 3.4, 0.55, -4.6, 1.9, 0.75, -5.4, 1.2, 0.5];
  const GYLICH = [-1, -2.5, 0, -2.2, 3.1, 3, -4.9, 1.5, -2.3, -1.1];
  // a bat's wing of stone: folded down the back at f 0, its wrist jutting up by the shoulder and the membrane pleated
  // between the fingers like a shut fan; thrown wide at 1, the hollows between the fingers in shade
  function gyWing(ctx, s, f, memb, bone, claw) {
    const sx = 2.4, sy = s * 2.1, wx = lerp(1.4, 2.6, f), wy = s * lerp(5.7, 12.4, f);
    const ax = lerp(-10.4, -1.4, f), ay = s * lerp(4.5, 18.6, f), bx = lerp(-10.2, -7, f), by = s * lerp(3.4, 16.4, f), cx = lerp(-9.4, -10.8, f), cy = s * lerp(2.4, 11.4, f);
    const rx = lerp(-6.6, -6.6, f), ry = s * lerp(1.6, 3.2, f), pull = lerp(0.05, 0.3, f);
    const scal = function (x0, y0, x1, y1) { ctx.quadraticCurveTo(lerp((x0 + x1) / 2, wx, pull), lerp((y0 + y1) / 2, wy, pull), x1, y1); };
    ctx.beginPath(); ctx.moveTo(sx, sy); ctx.quadraticCurveTo(lerp(2.6, 1.6, f), s * lerp(4.4, 8.6, f), wx, wy); ctx.quadraticCurveTo(lerp(-3, 1, f), s * lerp(6.4, 17, f), ax, ay);
    scal(ax, ay, bx, by); scal(bx, by, cx, cy); scal(cx, cy, rx, ry);
    ctx.quadraticCurveTo(-2, s * 1.3, sx, sy); ctx.closePath(); FS(ctx, memb);
    // the pleats, or the hollows: every other panel between the fingers in shade
    ctx.beginPath(); ctx.moveTo(wx, wy); ctx.quadraticCurveTo(lerp(-3, 1, f), s * lerp(6.4, 17, f), ax, ay); scal(ax, ay, bx, by); ctx.closePath();
    ctx.moveTo(wx, wy); ctx.lineTo(cx, cy); scal(cx, cy, rx, ry); ctx.closePath(); wash(ctx, OUT, 0.22);
    ctx.beginPath(); ctx.moveTo(wx, wy); ctx.lineTo(bx, by); ctx.moveTo(wx, wy); ctx.lineTo(cx, cy); ctx.moveTo(wx, wy); ctx.quadraticCurveTo(lerp(-3, 1, f), s * lerp(6.4, 17, f), ax, ay); inked(ctx, bone, 0.32);
    limb(ctx, sx, sy, wx, wy, 1.5, bone);
    ell(ctx, wx, wy, 1.05, 0.95, bone);
    poly(ctx, [wx + 0.6, wy - s * 0.55, wx + 2.9, wy - s * 0.05, wx + 0.8, wy + s * 0.5], claw);          // the thumb's hooked claw
  }
  CUSTOM.gargoyle = function (ctx, S) {
    const k = S.k, P = S.P, T = S.T, t = S.t, id = S.id, walk = S.walk, down = S.down;
    const sd = side(S, 'gy'), rake = jab(S.atk, 0.28), wind = S.wind, cast = down ? 0 : S.cast, sk = smooth(clamp01(cast * 1.6));
    const stone = P.cloth, dark = P.clothD, lite = P.clothL, memb = T(k.wing), claw = T(k.claw), horn = T(k.horn), moss = T(k.moss), mossL = T(k.mossL), crack = T('#2c2a32'), shine = T(k.glow), white = T('#ffffff');
    const pulse = down ? 0 : 0.55 + sin(t * 2.3 + id) * 0.2 + wind * 0.3 + rake * 0.4;
    const by = walk * 0.3, hx = 7 + rake * 1.4 - wind * 0.8;
    ctx.translate(1.2 + rake * 1.8 - wind * 1.3, 0);                 // the wings and tail trail long behind: the whole of it a little forward
    if (cast > 0) glow(ctx, 0, 0, 12, shine, 0.24 * cast);
    // ---- the tail, a spade at its end
    const tw = down ? 2.2 : sin(t * 1.9 + id) * 2 + walk * 0.8;
    tube(ctx, -6.4, 0, -10.4, -tw * 0.7, -13, tw, 1.1, stone);
    SV(ctx); ctx.translate(-13, tw); RT(ctx, Math.atan2(tw * 1.7, -2.6)); poly(ctx, [2.2, 0, 0.1, -1.4, 0.6, 0, 0.1, 1.4], dark); RS(ctx);
    // ---- the hind legs, crouched: the clawed feet set out beside the haunches
    for (const s of [-1, 1]) {
      const st = down ? -1 : -walk * s * 2.2, fx = -4.4 + st, fy = s * (5.9 + (down ? 1.4 : 0));
      limb(ctx, -4.6, s * 3.4, fx + 0.4, fy, 1.9, dark);
      ell(ctx, fx + 0.5, fy, 1.6, 1.25, stone);
      ctx.beginPath(); for (let i = -1; i <= 1; i++) { ctx.moveTo(fx + 1.6, fy + i * 0.75); ctx.quadraticCurveTo(fx + 2.6, fy + i * 0.85, fx + 3.1, fy + i * 0.7 + s * 0.3); } inked(ctx, claw, 0.5);
    }
    // ---- the forelegs: long-clawed hands; one of them rakes when it strikes
    for (const s of [-1, 1]) {
      const act = s === sd ? rake : 0, back = s === sd ? wind : wind * 0.2, st = down ? 1.2 : walk * s * 2.2;
      let px = 6.2 + st, py = s * 5.4;
      if (down) py = s * 7;
      else { px = lerp(px, 12.4, act) - back * 3.6 - sk * 0.6; py = lerp(py, s * 1.6, act) + s * (back * 2.4 + sk * 0.8); }
      const sx = 3.4, sy = s * 3.2, ex = (sx + px) / 2 - 1.3, ey = (sy + py) / 2 + s * 1.9;
      limb(ctx, sx, sy, ex, ey, 2.1, stone); limb(ctx, ex, ey, px, py, 1.7, stone);
      ell(ctx, ex, ey, 1.05, 0.95, dark);
      ell(ctx, px, py, 1.5, 1.3, stone);
      ctx.beginPath(); for (let i = -1; i <= 1; i++) { const sp = 1 + act * 0.6; ctx.moveTo(px + 1, py + i * 0.7 * sp); ctx.quadraticCurveTo(px + 2.2 + act, py + i * 0.95 * sp, px + 2.9 + act * 1.3, py + i * 0.8 * sp + s * 0.5); } inked(ctx, claw, 0.55);
    }
    // ---- the body, hunched: haunches, a heavy back, the shoulders drawn up; cracks in the weathered stone
    ell(ctx, -4.4, by, 3.6, 4.2, stone);
    ell(ctx, -0.6, by, 6, 3.9, stone);
    ell(ctx, 2.8, by, 3.6, 4.4, stone);
    ctx.beginPath(); ctx.moveTo(-6.8, by - 2.4); ctx.lineTo(-5.6, by - 1.6); ctx.lineTo(-6, by - 0.6); ctx.moveTo(4.8, by + 2.9); ctx.lineTo(3.8, by + 2); ctx.lineTo(4.2, by + 1.1); ink(ctx, crack, 0.45);
    // ---- the wings: folded down its back, a little raised when it means to strike, thrown wide for Stone Skin
    const f = down ? 0.36 : Math.max(sk, 0.04 + sin(t * 1.3 + id) * 0.02 + wind * 0.15 + rake * 0.07);
    for (const s of [-1, 1]) gyWing(ctx, s, f, memb, stone, claw);
    // the ridge of its spine between them; moss in the hollows, lichen
    ctx.beginPath(); ctx.moveTo(4.6, by); ctx.quadraticCurveTo(-0.5, by - 0.3, -6, by); ctx.lineCap = 'round'; inked(ctx, lite, 0.7);
    ctx.beginPath(); for (let i = 0; i < GYMOSS.length; i += 3) { const x = GYMOSS[i], y = by + GYMOSS[i + 1], r = GYMOSS[i + 2]; ctx.moveTo(x + r, y); ctx.arc(x, y, r, 0, TAU); } ctx.fillStyle = moss; ctx.fill();
    dots(ctx, [-1.6, by - 2.4, -0.2, by - 2.9, 3.2, by + 2.4, -4.7, by + 1.6], 0.26, mossL);
    dots(ctx, GYLICH.map(function (v, i) { return i % 2 ? by + v * 0.4 : v; }), 0.18, T('#c8c070'));
    // ---- the head: horns swept back, ears pricked, the muzzle wrinkled in a snarl, eyes like coals under a heavy brow
    SV(ctx); ctx.translate(hx, by * 0.5); RT(ctx, down ? 0.5 : S.look * 0.5); ctx.scale(1.15, 1.15);
    for (const s of [-1, 1]) {
      ctx.beginPath(); leaf(ctx, 0, s * 2, -0.9, s * 4.9, 1.1, s * 0.3); FS(ctx, stone);                    // a bat's ear, pricked out to the side
      ctx.beginPath(); leaf(ctx, -0.1, s * 2.5, -0.8, s * 4.4, 0.45, s * 0.2); ctx.fillStyle = dark; ctx.fill();
    }
    for (const s of [-1, 1]) {                                        // horns: out of the crown, thick, ringed, swept back
      taper(ctx, 0.2, s * 1.1, -2, s * 2.7, -4.6, s * 2.2, 2.3, 0.2, 0, 1); FS(ctx, horn);
      ctx.beginPath(); for (const q of [0.3, 0.5, 0.7]) across(ctx, 0.2, s * 1.1, -2, s * 2.7, -4.6, s * 2.2, q, 2.1 - q * 1.9); faint(ctx, crack, 0.4, 0.75);
    }
    ell(ctx, 0.4, 0, 2.5, 2.4, stone);
    const open = down ? 0 : clamp01(rake * 1.1 + wind * 0.5 + sk * 0.4);
    ell(ctx, 2.7, 0, 2, 1.75, stone);                                 // the muzzle, wrinkled back in a snarl
    if (open > 0.05) { ctx.beginPath(); ctx.ellipse(4.4 + open * 0.3, 0, 0.6 + open * 0.7, 0.9 + open * 0.3, 0, 0, TAU); ctx.fillStyle = T('#3a1418'); ctx.fill(); ink(ctx, dark, 0.4); }
    for (const s of [-1, 1]) poly(ctx, [3.6, s * 1.25, 5.3 + open * 0.5, s * (0.95 + open * 0.3), 3.9, s * 0.55], T('#eee8da'));
    ctx.beginPath(); for (const x of [2, 2.7]) { ctx.moveTo(x, -1.1); ctx.quadraticCurveTo(x + 0.4, 0, x, 1.1); } faint(ctx, dark, 0.45, 0.8);
    dots(ctx, [4.4, -0.5, 4.4, 0.5], 0.26, T('#24222a'));
    ctx.beginPath(); for (const s of [-1, 1]) { ctx.moveTo(0.8, s * 2.15); ctx.quadraticCurveTo(1.6, s * 1.75, 2.4, s * 0.55); } inked(ctx, stone, 0.65);   // the heavy brows, drawn down in a scowl
    if (!down) eyes(ctx, 1.65, 0.95, 0.36, T(k.eye), pulse); else shut(ctx, 1.65, 0.95, 0.42);
    ctx.beginPath(); ctx.arc(-0.9, -0.9, 0.7, 0, TAU); ctx.arc(-1.3, 0.1, 0.45, 0, TAU); ctx.fillStyle = moss; ctx.fill();
    RS(ctx);
    if (down) return;
    if (rake > 0.3) rakes(ctx, 13.4, sd * 1.4, 6, (rake - 0.3) * 1.5, white);
    // ---- Stone Skin: the stone closes over it, pale and hard; chips fly from its hide
    if (cast > 0) {
      ctx.beginPath(); ctx.ellipse(-0.6, by, 6.4, 4.3, 0, 0, TAU); wash(ctx, shine, sk * 0.3);
      const A = lib.alpha(); ctx.globalAlpha = A * cast;
      for (let i = 0; i < 7; i++) { const a = i * TAU / 7 + id, r = 7.5 + (1 - cast) * 8; poly(ctx, [cos(a) * r, sin(a) * r, cos(a + 0.05) * (r + 0.8), sin(a + 0.05) * (r + 0.8), cos(a - 0.04) * (r + 0.6), sin(a - 0.04) * (r + 0.6)], lite); }
      ctx.globalAlpha = A;
      taunt(ctx, cast, shine, 12.5);
    }
  };

  // ================= the musk ox =================
  // When the wolves come, it does not run. It turns around. A heavy dark coat that hangs to the ground all round it like a
  // skirt, a pale saddle, the hump of its shoulders; the head low, a great boss of horn across the brow, the horns sweeping
  // down past the eyes and hooking forward and up. Ring of Horns stands a ring of ghostly horns about it, turned outward.
  CUSTOM.muskox = function (ctx, S) {
    const k = S.k, P = S.P, T = S.T, t = S.t, id = S.id, walk = S.walk, down = S.down;
    const butt = jab(S.atk, 0.32), wind = S.wind, cast = down ? 0 : S.cast, low = Math.max(butt, wind * 0.7);
    const coat = P.cloth, dark = P.clothD, lite = P.clothL, fringe = T(k.fringe), saddle = T(k.saddle), boss = T(k.boss), horn = T(k.horn), tip = T(k.tip), muzzle = T(k.muzzle), sock = T(k.sock), hoof = T(k.hoof), shine = T(k.glow), white = T('#ffffff');
    const by = walk * 0.35, sw = down ? 0 : walk * 0.6, hx = 8.2 + low * 2 - wind * 0.6;
    ctx.translate(butt * 3 - wind * 1.5, 0);
    // ---- the hooves, pale-stockinged, showing at the hem of the coat as it walks
    for (const s of [-1, 1]) for (const e of [1, -1]) {
      const bx = e > 0 ? 5 : -5.6, st = down ? e * 1 : walk * s * e * 2.4 + (e > 0 ? butt * 1.6 : -butt * 0.6);
      const x = bx + st, y = s * (6.7 + (down ? 2.2 : 0));
      if (down) limb(ctx, bx, s * 5, x, y, 1.6, sock);
      ell(ctx, x, y, 1.8, 1.45, sock);
      dots(ctx, [x + 1.35, y - 0.5, x + 1.35, y + 0.5], 0.5, hoof);
    }
    // ---- the long guard hair, hanging to the ground all round, swinging as it goes
    puff(ctx, -0.7, by, 10.2, 7.4, 28, 0.07, fringe);
    ctx.beginPath(); for (let i = 0; i < 28; i++) { const a = (i + 0.5) * TAU / 28, x = -0.7 + cos(a) * 9.4, y = by + sin(a) * 6.8; ctx.moveTo(x, y); ctx.quadraticCurveTo(x + cos(a) * 0.8 - sw * 0.3, y + sin(a) * 0.7, x + cos(a) * 1.4 - sw * 0.6, y + sin(a) * 1.2); } faint(ctx, dark, 0.55, 0.9);
    // ---- the coat over the body: the hump of the shoulders, the pale saddle, long hair falling every way from the spine
    puff(ctx, -0.8, by, 9, 6.2, 22, 0.06, coat);
    puff(ctx, 3.2, by, 4.2, 5.4, 12, 0.07, coat);
    ctx.beginPath(); ctx.ellipse(3, by, 2.6, 3, 0, 0, TAU); wash(ctx, lite, 0.35);
    ctx.beginPath(); ctx.ellipse(-2.6, by, 3.6, 2.3, 0, 0, TAU); wash(ctx, saddle, 0.6);
    ctx.beginPath();
    for (const s of [-1, 1]) for (let i = 0; i < 13; i++) {
      const x0 = 6.4 - i * 1.05 + rnd(i * 3.1 + s) * 0.5, y0 = by + s * (0.4 + rnd(i * 1.7 + s) * 0.9), x1 = x0 - 1.4 - rnd(i * 5.3 + s) * 1.6 + sw * 0.4, y1 = by + s * (4.4 + rnd(i * 2.9 + s * 3) * 2);
      ctx.moveTo(x0, y0); ctx.bezierCurveTo(x0 + 0.2, lerp(y0, y1, 0.45), x1 + 0.5, lerp(y0, y1, 0.7), x1, y1);
    }
    faint(ctx, dark, 0.5, 0.85);
    ctx.beginPath();
    for (const s of [-1, 1]) for (let i = 0; i < 8; i++) {
      const x0 = 5.6 - i * 1.6 + rnd(i * 4.3 + s) * 0.6, y0 = by + s * (0.9 + rnd(i * 2.1 + s) * 0.5), x1 = x0 - 1 - rnd(i * 6.1 + s) * 1.2 + sw * 0.3, y1 = by + s * (2.8 + rnd(i * 3.7 + s) * 1.6);
      ctx.moveTo(x0, y0); ctx.quadraticCurveTo(x0 - 0.1, lerp(y0, y1, 0.6), x1, y1);
    }
    faint(ctx, lite, 0.35, 0.55);
    // ---- the head, low and broad: long hair round it, a long face, the horns and the great boss of them across the brow
    SV(ctx); ctx.translate(hx, by * 0.4); RT(ctx, down ? 0.45 : S.look * 0.35); ctx.scale(1.2, 1.2);
    puff(ctx, -1.6, 0, 3.2, 4.4, 12, 0.12, coat);
    ctx.beginPath(); ctx.moveTo(-0.6, -2.4); ctx.quadraticCurveTo(3, -2.4, 4.4, -1.2); ctx.quadraticCurveTo(5.1, 0, 4.4, 1.2); ctx.quadraticCurveTo(3, 2.4, -0.6, 2.4); ctx.closePath(); FS(ctx, muzzle);
    ctx.beginPath(); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { ctx.moveTo(0.6 + i * 0.9, s * 2.2); ctx.quadraticCurveTo(1.2 + i * 0.9, s * 1.4, 1.1 + i * 1.1, s * 0.5); } faint(ctx, dark, 0.4, 0.6);
    ell(ctx, 4.3, 0, 0.85, 1.25, T(k.nose));
    dots(ctx, [4.7, -0.5, 4.7, 0.5], 0.22, T('#1a1410'));
    if (!down) { for (const s of [-1, 1]) { ell(ctx, 1.3, s * 2.05, 0.4, 0.34, T(k.eye)); dots(ctx, [1.42, s * 2.05 - 0.12], 0.12, white); } } else shut(ctx, 1.3, 2.05, 0.42);
    for (const s of [-1, 1]) {                                        // down past the eyes, then forward and up to a hooked point
      taper(ctx, -0.6, s * 2.4, -1.2, s * 6, 2.4, s * 5.4, 2.6, 0.3, 0, 1); FS(ctx, horn);
      taper(ctx, -0.6, s * 2.4, -1.2, s * 6, 2.4, s * 5.4, 2.6, 0.3, 0.68, 1); FS(ctx, tip);
      ctx.beginPath(); ctx.moveTo(qx(-0.6, -1.2, 2.4, 0.18), qx(s * 2.4, s * 6, s * 5.4, 0.18) - s * 0.4); ctx.quadraticCurveTo(-0.9, s * 5.3, qx(-0.6, -1.2, 2.4, 0.64), qx(s * 2.4, s * 6, s * 5.4, 0.64) - s * 0.4); faint(ctx, white, 0.5, 0.6);
    }
    ctx.beginPath(); ctx.moveTo(-2.2, 0); ctx.quadraticCurveTo(-2.3, -2.6, -0.9, -3.3); ctx.quadraticCurveTo(0.4, -2.8, 0.8, -1.3); ctx.quadraticCurveTo(1.1, 0, 0.8, 1.3); ctx.quadraticCurveTo(0.4, 2.8, -0.9, 3.3); ctx.quadraticCurveTo(-2.3, 2.6, -2.2, 0); ctx.closePath(); FS(ctx, boss);
    ctx.beginPath(); ctx.moveTo(-2.1, 0); ctx.lineTo(0.9, 0); ink(ctx, T('#5a4a36'), 0.5);
    ctx.beginPath(); for (const s of [-1, 1]) for (const d of [0, 0.7, 1.4]) { ctx.moveTo(-1.7 + d, s * 0.35); ctx.quadraticCurveTo(-1.3 + d, s * 1.7, -1.6 + d * 0.8, s * 2.9); } faint(ctx, T('#8a7a60'), 0.35, 0.65);
    RS(ctx);
    if (down) return;
    if (butt > 0.4) { ctx.beginPath(); ctx.arc(hx + 4.2, 0, 7.4, -0.7, 0.7); faint(ctx, white, 1.1, (butt - 0.4) * 1.5); }
    // ---- Ring of Horns: the herd's ring, horns turned outward on every side of it
    if (cast > 0) {
      const r = 12.5 + (1 - cast) * 4;
      for (let i = 0; i < 8; i++) {
        const a = i * TAU / 8 + id * 0.7;
        SV(ctx); ctx.translate(cos(a) * r, sin(a) * r); RT(ctx, a);
        for (const s of [-1, 1]) { taper(ctx, -0.6, s * 0.5, -1.4, s * 2.8, 1.4, s * 2.8, 1.4, 0.2, 0, 1); wash(ctx, shine, cast * 0.55); faint(ctx, white, 0.45, cast * 0.85); }
        ctx.beginPath(); ctx.ellipse(-0.6, 0, 0.8, 1.2, 0, 0, TAU); wash(ctx, shine, cast * 0.5);
        RS(ctx);
      }
      taunt(ctx, cast, shine, 12);
    }
  };

  // ================= the white elephant =================
  // Kings went to war over one. Pale ivory, wrinkled, great fans of ears pink at the edges; a crimson caparison bordered
  // in gold on its back, a gold frontlet down its brow, long tusks banded in gold; it walks in a holy light. Tusk Wall and
  // Blessed Ground: the trunk goes up to trumpet and a ring of gold spreads over the ground.
  CUSTOM.whiteelephant = function (ctx, S) {
    const k = S.k, P = S.P, T = S.T, t = S.t, id = S.id, walk = S.walk, down = S.down;
    const gore = jab(S.atk, 0.34), wind = S.wind, cast = down ? 0 : S.cast, blow = smooth(clamp01(cast * 1.6)), low = Math.max(gore, wind * 0.4);
    const ivory = P.cloth, fold = T(k.fold), gold = P.trim, goldD = T(k.goldD), cap = T(k.cap), pink = T(k.pink), tusk = T(k.tusk), shine = T(k.glow), white = T('#ffffff');
    const Lb = 9.2, W = 6.6, by = walk * 0.3, hx = Lb + 0.8 + gore * 1.6 - wind * 0.7;
    const holy = down ? 0 : 0.55 + sin(t * 1.4 + id) * 0.15 + cast * 0.45;
    ctx.translate(gore * 3 - wind * 1.3, 0);
    // ---- the holy light it stands in; Blessed Ground: a ring of gold spreading over the earth, motes rising from it
    if (!down) glow(ctx, 0, 0, 15, shine, 0.1 * holy);
    if (cast > 0) {
      const r = 9 + (1 - cast) * 10;
      hoop(ctx, 0, 0, r, shine, 2.4, cast * 0.45); hoop(ctx, 0, 0, r, white, 0.6, cast * 0.8);
      for (let i = 0; i < 12; i++) { const a = i * TAU / 12 + id, rr = r * (0.5 + rnd(i * 3.3) * 0.45), up = (t * 0.9 + rnd(i * 7.7)) % 1; glow(ctx, cos(a) * rr, sin(a) * rr, 0.5 + up * 0.6, shine, cast * (1 - up)); }
    }
    // ---- four great legs, rings of gold about the ankles
    for (const s of [-1, 1]) for (const e of [1, -1]) {
      const bx = e > 0 ? 5.4 : -5.8, st = down ? e * 1.4 : walk * s * e * 2.4 + (e > 0 ? gore * 1.4 : -gore * 0.6);
      const fx = bx + st, fy = s * (W - 0.4 + (down ? 2.4 : 0));
      if (down) limb(ctx, bx, s * W * 0.4, fx, fy, 3.4, ivory);
      ell(ctx, fx, fy, 2.6, 2.3, ivory);
      // an anklet of gold showing at the outer side of the leg, bells hung on it
      const a0 = s > 0 ? 0.35 : PI + 0.35;
      ctx.beginPath(); ctx.arc(fx - 0.3, fy, 1.75, a0, a0 + PI - 0.7); inked(ctx, gold, 0.55);
      dots(ctx, [0.75, 1.57, 2.4].reduce(function (o, a) { const b = s > 0 ? a : a + PI; o.push(fx - 0.3 + cos(b) * 1.75, fy + sin(b) * 1.75); return o; }, []), 0.36, goldD);
      ctx.beginPath(); for (let i = -1; i <= 1; i++) { ctx.moveTo(fx + 2.6, fy + i * 1.05); ctx.ellipse(fx + 2.1, fy + i * 1.05, 0.5, 0.42, 0, 0, TAU); } ctx.fillStyle = T(k.nail); ctx.fill(); ink(ctx, fold, 0.35);
    }
    // ---- the tail
    const tw = down ? 1.2 : sin(t * 2.1 + id) * 1.3;
    limb(ctx, -Lb + 0.5, 0, -Lb - 2.6, tw, 0.7, fold); ell(ctx, -Lb - 3, tw * 1.1, 0.75, 0.55, T('#6a5e52'));
    // ---- the body: ivory, wrinkled at the shoulder and the haunch
    ell(ctx, -0.8, by, Lb, W, ivory);
    ctx.beginPath();
    for (const s of [-1, 1]) {
      ctx.moveTo(4.8, by + s * W * 0.95); ctx.quadraticCurveTo(4, by + s * W * 0.62, 4.6, by + s * W * 0.3);
      ctx.moveTo(-6.8, by + s * W * 0.85); ctx.quadraticCurveTo(-6, by + s * W * 0.52, -6.6, by + s * W * 0.22);
    }
    faint(ctx, fold, 0.6, 0.9);
    // ---- the caparison: crimson, bordered in gold, gold work on it and a gold sun at its middle, tassels at its hem
    const cw = W - 0.1, x0 = -5.6, x1 = 2.9, sway = down ? 0 : sin(t * 2.2 + id) * 0.3 + walk * 0.35;
    ctx.beginPath(); ctx.moveTo(x1, by - cw + 0.4); ctx.quadraticCurveTo(x1 + 1, by, x1, by + cw - 0.4); ctx.lineTo(x0 + sway, by + cw); ctx.quadraticCurveTo(x0 - 1, by, x0 - sway, by - cw); ctx.closePath(); FS(ctx, cap);
    ctx.beginPath(); ctx.moveTo(x1 - 0.9, by - cw + 1.3); ctx.quadraticCurveTo(x1 + 0.1, by, x1 - 0.9, by + cw - 1.3); ctx.lineTo(x0 + 0.9 + sway, by + cw - 0.9); ctx.quadraticCurveTo(x0, by, x0 + 0.9 - sway, by - cw + 0.9); ctx.closePath(); inked(ctx, gold, 0.75);
    ctx.beginPath(); for (let i = 0; i < 4; i++) for (const s of [-1, 1]) { const x = -4.2 + i * 2, y = by + s * (W - 2.1); ctx.moveTo(x + 0.45, y); ctx.lineTo(x, y + 0.45); ctx.lineTo(x - 0.45, y); ctx.lineTo(x, y - 0.45); ctx.closePath(); } ctx.fillStyle = gold; ctx.fill();
    ctx.beginPath(); for (let i = 0; i < 12; i++) { const a = i * TAU / 12; ctx.moveTo(-1.3 + cos(a) * 2, by + sin(a) * 2); ctx.lineTo(-1.3 + cos(a) * 2.9, by + sin(a) * 2.9); } inked(ctx, gold, 0.4);
    ell(ctx, -1.3, by, 2, 2, gold);
    ell(ctx, -1.3, by, 0.95, 0.95, T(k.jewel));
    dots(ctx, [-1.6, by - 0.35], 0.25, white);
    for (const s of [-1, 1]) for (let i = 0; i < 5; i++) {
      const x = -4.8 + i * 1.95 + sway * 0.5, y = by + s * (cw - 0.1);
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 0.2, y + s * 0.9); inked(ctx, gold, 0.35);
      ell(ctx, x - 0.25, y + s * 1.2, 0.4, 0.4, gold);
    }
    // ---- the ears: great fans, pink at their edges, swung slowly to and fro; flung out when it trumpets
    const flap = down ? 0 : 0.12 + sin(t * 1.5 + id) * 0.12 + blow * 0.45 + wind * 0.2;
    for (const s of [-1, 1]) {
      SV(ctx); ctx.translate(hx - 1.6, s * 2.4); RT(ctx, -s * flap);
      ctx.beginPath(); ctx.moveTo(0.8, 0); ctx.bezierCurveTo(-0.6, s * 4.8, -5, s * 6.8, -6.6, s * 4); ctx.bezierCurveTo(-7.6, s * 1.6, -4.6, -s * 0.2, -1.4, -s * 0.4); ctx.closePath(); FS(ctx, ivory);
      ctx.beginPath(); ctx.moveTo(-0.8, s * 3.6); ctx.bezierCurveTo(-2.6, s * 5.6, -5.4, s * 6, -6.2, s * 3.8); faint(ctx, pink, 1.1, 0.75);
      ctx.beginPath(); ctx.moveTo(-1.2, s * 1); ctx.quadraticCurveTo(-3.4, s * 2.6, -5, s * 2.6); faint(ctx, fold, 0.5, 0.8);
      RS(ctx);
    }
    // ---- the tusks, long, banded in gold near the root
    for (const s of [-1, 1]) {
      const ax = hx + 2, ay = s * 1.8, cx = hx + 5.6 + low * 1.4, cy = s * 4, ex = hx + 9.4 + low * 2.6, ey = s * (2.2 - low * 0.4);
      taper(ctx, ax, ay, cx, cy, ex, ey, 1.6, 0.25, 0, 1); FS(ctx, tusk);
      ctx.beginPath(); across(ctx, ax, ay, cx, cy, ex, ey, 0.16, 1.9); across(ctx, ax, ay, cx, cy, ex, ey, 0.27, 1.8); inked(ctx, gold, 0.55);
      ctx.beginPath(); ctx.moveTo(qx(ax, cx, ex, 0.35), qx(ay, cy, ey, 0.35) - s * 0.35); ctx.quadraticCurveTo(cx, cy - s * 0.5, qx(ax, cx, ex, 0.85), qx(ay, cy, ey, 0.85) - s * 0.2); faint(ctx, white, 0.5, 0.8);
    }
    // ---- the trunk: hanging and swaying; raised and curled back over its brow to trumpet
    const sway2 = down ? 2 : sin(t * 1.3 + id) * 1.2 + walk * 0.8, up = Math.max(blow, wind * 0.6);
    const tx0 = hx + 2.6, tcx = lerp(hx + 6.2, hx + 7.8, up), tcy = lerp(-sway2 * 0.8, 0, up), tx1 = lerp(hx + 8 + gore * 1.2, hx + 5, up), ty1 = lerp(sway2 * 1.4, 0.3, up);
    taper(ctx, tx0, 0, tcx, tcy, tx1, ty1, 2.6, 1.3, 0, 1); FS(ctx, ivory);
    ctx.beginPath(); for (const q of [0.3, 0.42, 0.54, 0.66, 0.78, 0.88]) across(ctx, tx0, 0, tcx, tcy, tx1, ty1, q, lerp(2.6, 1.3, q) * 0.8); faint(ctx, fold, 0.4, 0.8);
    if (up > 0.45) { ell(ctx, tx1, ty1, 0.95, 0.95, pink); ell(ctx, tx1, ty1, 0.45, 0.45, T('#4a2a2a')); }
    else ell(ctx, tx1, ty1, 0.75, 0.7, ivory);
    // ---- the head: a dome of ivory under the gold frontlet, a ruby at its heart, chains to the ears
    ell(ctx, hx, 0, 3.7, 4, ivory);
    ctx.beginPath(); ctx.moveTo(hx - 1.6, -2.8); ctx.quadraticCurveTo(hx - 0.4, 0, hx - 1.6, 2.8); faint(ctx, fold, 0.5, 0.7);
    ctx.beginPath(); ctx.moveTo(hx - 2.4, -2); ctx.quadraticCurveTo(hx - 0.2, -2.6, hx + 1.4, -1.6); ctx.quadraticCurveTo(hx + 3.2, -0.6, hx + 3.6, 0); ctx.quadraticCurveTo(hx + 3.2, 0.6, hx + 1.4, 1.6); ctx.quadraticCurveTo(hx - 0.2, 2.6, hx - 2.4, 2); ctx.quadraticCurveTo(hx - 3, 0, hx - 2.4, -2); ctx.closePath(); FS(ctx, gold);
    dots(ctx, [hx - 1.4, -1.2, hx - 1.4, 1.2, hx - 1.9, 0, hx + 1.8, -0.9, hx + 1.8, 0.9, hx + 2.8, 0], 0.3, goldD);
    ell(ctx, hx + 0.2, 0, 0.9, 0.9, T(k.jewel));
    dots(ctx, [hx - 0.05, -0.3], 0.22, white);
    ctx.beginPath(); for (const s of [-1, 1]) { ctx.moveTo(hx - 2.2, s * 2); ctx.quadraticCurveTo(hx - 2.6, s * 3, hx - 3.3, s * 3.3); } inked(ctx, gold, 0.35);
    if (!down) { for (const s of [-1, 1]) { ell(ctx, hx + 1.4, s * 3.1, 0.42, 0.36, T(k.eye)); dots(ctx, [hx + 1.52, s * 3.1 - 0.12], 0.13, white); } } else shut(ctx, hx + 1.4, 3.1, 0.45);
    if (down) return;
    if (gore > 0.4) for (const s of [-1, 1]) { ctx.beginPath(); ctx.arc(hx + 10.4 + gore * 2, s * 2.2, 3.6, -0.8, 0.8); faint(ctx, white, 1, (gore - 0.4) * 1.5); }
    // ---- the trumpet's blast, and the challenge
    if (cast > 0) { rings(ctx, tx1 + 0.6, ty1, 1.6, 10, cast, white, 1, 1.1); taunt(ctx, cast, shine, 14); }
  };

  // ================= the lamassu =================
  // It guarded the gate of a city that is now sand. A winged bull of sandstone and gold, a man's head crowned and bearded;
  // its long wings carved feather by feather and folded down its back. A forehoof stamps when it strikes; Gate Guard and
  // Warding Wings throw the wings wide in a shimmer of gold.
  const LMBEARD = [];
  for (let r = 0; r < 4; r++) for (let j = -2; j <= 2; j++) { const y = j * 0.78 + (r % 2 ? 0.39 : 0); if (abs(y) < 1.7) LMBEARD.push(3.1 + r * 0.92, y); }
  // a long wing of carved feathers, folded down the back at f 0 and spread wide at 1: rows of coverts like scales near the
  // leading edge, then the long flight feathers, their quills drawn toward the bend of the wing
  function lmWing(ctx, s, f, feather, covert, rib, edge) {
    const r0x = 3.2, r0y = s * 2.1;
    const wx = lerp(0.8, 4.2, f), wy = s * lerp(5.3, 12.6, f);
    const tx = lerp(-12.8, -3.4, f), ty = s * lerp(4, 19.6, f);
    const bx = lerp(-6.2, -7.4, f), by = s * lerp(1.5, 3, f);
    const bow = lerp(0.6, 3.2, f), n = 9;
    const c1x = lerp(r0x, wx, 0.5) + 0.8, c1y = lerp(r0y, wy, 0.6), c2x = lerp(wx, tx, 0.45) + lerp(0.6, 0, f), c2y = lerp(wy, ty, 0.45) + s * lerp(0.6, 1.6, f);
    ctx.beginPath(); ctx.moveTo(r0x, r0y); ctx.quadraticCurveTo(c1x, c1y, wx, wy); ctx.quadraticCurveTo(c2x, c2y, tx, ty);
    let px = tx, py = ty;
    for (let i = 1; i <= n; i++) {
      const q = i / n, ex = lerp(tx, bx, q) - sin(q * PI) * bow, ey = lerp(ty, by, q), mx = (px + ex) / 2, my = (py + ey) / 2;
      const ox = mx - wx, oy = my - wy, od = sqrt(ox * ox + oy * oy) || 1;
      ctx.lineTo(mx + ox / od * 0.9, my + oy / od * 0.9); ctx.lineTo(ex, ey); px = ex; py = ey;
    }
    ctx.quadraticCurveTo(-1.6, s * 0.9, r0x, r0y); ctx.closePath(); FS(ctx, feather);
    ctx.beginPath();
    for (let i = 0; i < n; i++) { const q = (i + 0.5) / n, ex = lerp(tx, bx, q) - sin(q * PI) * bow, ey = lerp(ty, by, q); ctx.moveTo(ex, ey); ctx.lineTo(lerp(ex, wx, 0.55), lerp(ey, wy, 0.55)); }
    ink(ctx, rib, 0.42);
    // the coverts: a band down the leading edge, its inner edge scalloped, set with rows of little round feathers
    const mx = qx(wx, c2x, tx, 0.42), my = qx(wy, c2y, ty, 0.42), ix = lerp(r0x, bx, 0.5) + lerp(-0.4, 1.4, f), iy = lerp(r0y, by, 0.5) + s * lerp(1.4, 3.6, f);
    ctx.beginPath(); ctx.moveTo(r0x, r0y); ctx.quadraticCurveTo(c1x, c1y, wx, wy); ctx.quadraticCurveTo(lerp(wx, c2x, 0.42), lerp(wy, c2y, 0.42), mx, my);
    for (let i = 1; i <= 5; i++) { const q = i / 5, x = lerp(mx, ix, q), y = lerp(my, iy, q), cq = q - 0.1, ox = lerp(mx, ix, cq) - wx, oy = lerp(my, iy, cq) - wy, od = sqrt(ox * ox + oy * oy) || 1; ctx.quadraticCurveTo(lerp(mx, ix, cq) + ox / od * 1, lerp(my, iy, cq) + oy / od * 1, x, y); }
    ctx.quadraticCurveTo(lerp(ix, r0x, 0.5), lerp(iy, r0y, 0.5), r0x, r0y); ctx.closePath(); FS(ctx, covert);
    ctx.beginPath();
    for (let row = 0; row < 3; row++) for (let i = 0; i < 5; i++) {
      const u = (i + 0.6 + (row % 2) * 0.5) / 6, v = 0.24 + row * 0.24;
      const lx = u < 0.5 ? lerp(r0x, wx, u * 2) : lerp(wx, mx, u * 2 - 1), ly = u < 0.5 ? lerp(r0y, wy, u * 2) : lerp(wy, my, u * 2 - 1);
      const jx = lerp(r0x, ix, u), jy = lerp(r0y, iy, u), x = lerp(lx, jx, v), y = lerp(ly, jy, v), a = Math.atan2(jy - ly, jx - lx);
      ctx.moveTo(x + cos(a - PI / 2) * 0.55, y + sin(a - PI / 2) * 0.55); ctx.arc(x, y, 0.55, a - PI / 2, a + PI / 2);
    }
    ink(ctx, rib, 0.38);
    ctx.beginPath(); ctx.moveTo(r0x, r0y); ctx.quadraticCurveTo(c1x, c1y, wx, wy); ctx.quadraticCurveTo(c2x, c2y, tx, ty); inked(ctx, edge, 0.55);
  }
  CUSTOM.lamassu = function (ctx, S) {
    const k = S.k, P = S.P, T = S.T, t = S.t, id = S.id, walk = S.walk, down = S.down;
    const sd = side(S, 'lm'), stamp = jab(S.atk, 0.3), wind = S.wind, cast = down ? 0 : S.cast, open = smooth(clamp01(cast * 1.6));
    const stone = P.cloth, dark = P.clothD, lite = P.clothL, gold = P.trim, lapis = T(k.lapis), hair = T(k.beard), hairL = T(k.beardL), skin = T(k.skin), hoof = T(k.hoof), dust = T(k.dust), shine = T(k.glow), white = T('#ffffff');
    const Lb = 9, W = 5.9, by = walk * 0.3, hx = Lb + 1.6 + stamp * 1.2 - wind * 0.8;
    ctx.translate(stamp * 1.4 - wind * 1.2, 0);
    if (!down) glow(ctx, 0, 0, 14, shine, 0.06 + open * 0.2);
    // ---- four legs, a bull's, the hair at the fetlocks carved in curls; a forehoof stamps when it strikes
    for (const s of [-1, 1]) for (const e of [1, -1]) {
      const fore = e > 0 && s === sd, act = fore ? stamp : 0, lift = fore ? wind : 0;
      const bx = e > 0 ? 5 : -5.8, st = down ? e * 1.2 : walk * s * e * 2.4 + act * 3.4 - lift * 1.4;
      const fx = bx + st, fy = s * (W + 1.1 + (down ? 1.6 : 0) + lift * 0.5);
      limb(ctx, bx, s * W * 0.5, fx - 0.4, fy, 2.8, dark);
      dots(ctx, [fx - 1.5, fy - s * 0.9, fx - 0.7, fy - s * 1.3, fx - 2.2, fy - s * 0.3], 0.42, lite);
      ell(ctx, fx + 0.6, fy, 1.8 + lift * 0.35, 1.55 + lift * 0.3, hoof);
      ctx.beginPath(); ctx.moveTo(fx + 0.7, fy); ctx.lineTo(fx + 2.4 + lift * 0.3, fy); ink(ctx, T('#2a1e14'), 0.4);
      if (act > 0.3) for (let i = 0; i < 6; i++) { const a = i * TAU / 6 + id, r = 2 + act * 2.4; glow(ctx, fx + 1 + cos(a) * r, fy + sin(a) * r, 1.3 + act, dust, (act - 0.3) * 0.7); }
    }
    // ---- the tail: carved, a tuft of curls at its end
    const tw = down ? 1.4 : sin(t * 1.6 + id) * 1.2;
    tube(ctx, -Lb + 0.6, 0, -Lb - 2, -tw * 0.5, -Lb - 3.6, tw, 0.9, stone);
    puff(ctx, -Lb - 4.5, tw * 1.1, 1.5, 1.2, 7, 0.22, hair);
    // ---- the body: a bull's, the chest and shoulders deep, curls carved in rows on them
    ell(ctx, -0.6, by, Lb, W, stone);
    ell(ctx, 3.6, by, 4.3, W * 1.06, stone);
    ctx.beginPath(); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const x = 4 + i * 1.3, y = by + s * (W - 0.9 - abs(i - 1.5) * 0.5); ctx.moveTo(x + cos(0.4) * 0.6, y + sin(0.4) * 0.6); ctx.arc(x, y, 0.6, 0.4, 0.4 + TAU * 0.8); } ink(ctx, dark, 0.42);
    dots(ctx, [4, by - 4.1, 5.3, by - 4.4, 6.6, by - 4.4, 7.9, by - 4.1, 4, by + 4.1, 5.3, by + 4.4, 6.6, by + 4.4, 7.9, by + 4.1], 0.18, dark);
    // ---- the wings, folded down its back; spread wide in a shimmer of gold
    const f = down ? 0.24 : Math.max(open, 0.02 + sin(t * 1.1 + id) * 0.015 + wind * 0.06 + stamp * 0.05);
    for (const s of [-1, 1]) lmWing(ctx, s, f, T(k.feather), T(k.covert), dark, gold);
    if (open > 0.05) for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { const q = (i + 0.5) / 5, x = lerp(-3.4, -7.4, q) - sin(q * PI) * 3.2 * f, y = s * lerp(19.6, 3, q) * f + s * (1 - f) * 3; glow(ctx, x, y, 1.2, shine, open * (0.5 + 0.5 * sin(t * 9 + i * 1.7))); }
    // ---- the head: a man's, crowned and bearded, his hair falling behind in curls
    SV(ctx); ctx.translate(hx, by * 0.4); RT(ctx, down ? 0.4 : S.look * 0.35); ctx.scale(1.18, 1.18);
    puff(ctx, -2.2, 0, 2.4, 3.2, 10, 0.2, hair);                     // his hair, falling to the shoulders in curls
    dots(ctx, [-3.6, -1.4, -3.8, 0, -3.6, 1.4, -2.6, -2.5, -2.6, 2.5], 0.4, hairL);
    for (const s of [-1, 1]) { ell(ctx, 0.5, s * 2.45, 0.55, 0.75, skin); ell(ctx, 0.4, s * 3.2, 0.42, 0.42, gold); }
    ell(ctx, 1.5, 0, 1.9, 2.2, skin);
    // the beard, hanging from the chin before the face: long and squared, in rows of tight curls
    ctx.beginPath(); ctx.moveTo(2.9, -2); ctx.quadraticCurveTo(4.6, -2.2, 6.2, -1.7); ctx.quadraticCurveTo(7, 0, 6.2, 1.7); ctx.quadraticCurveTo(4.6, 2.2, 2.9, 2); ctx.quadraticCurveTo(3.4, 0, 2.9, -2); ctx.closePath(); FS(ctx, hair);
    ctx.beginPath(); for (let r = 0; r < 3; r++) { const x = 3.9 + r * 0.9; ctx.moveTo(x, -1.75); for (let j = 0; j < 5; j++) ctx.quadraticCurveTo(x + 0.45, -1.75 + (j + 0.5) * 0.7, x, -1.75 + (j + 1) * 0.7); } faint(ctx, hairL, 0.4, 0.85);
    dots(ctx, [6.5, -1.1, 6.7, -0.37, 6.7, 0.37, 6.5, 1.1], 0.3, hairL);
    ctx.beginPath(); for (const s of [-1, 1]) { ctx.moveTo(3.3, 0); ctx.quadraticCurveTo(3.5, s * 1.3, 2.9, s * 1.8); } inked(ctx, hair, 0.5);     // the moustache
    if (!down) { for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(2.3, s * 0.95, 0.55, 0.32, 0, 0, TAU); ctx.fillStyle = white; ctx.fill(); ink(ctx, hair, 0.36); ell(ctx, 2.4, s * 0.95, 0.24, 0.24, T(k.eye)); } }
    else shut(ctx, 2.3, 0.95, 0.5);
    ctx.beginPath(); ctx.moveTo(2.2, 0); ctx.lineTo(3.1, 0); ink(ctx, dark, 0.45);
    // the crown: a tall cap of gold ringed with feathers at its top, a lapis rosette on it; and the horns of a god bound
    // round it, their points turned forward beside the face
    puff(ctx, -0.7, 0, 2.3, 2.25, 14, 0.12, T(k.goldD));
    ell(ctx, -0.7, 0, 2, 1.95, gold);
    ctx.beginPath(); for (let i = 0; i < 16; i++) { const a = i * TAU / 16; ctx.moveTo(-0.7 + cos(a) * 1.35, sin(a) * 1.35); ctx.lineTo(-0.7 + cos(a) * 1.85, sin(a) * 1.85); } ink(ctx, T(k.goldD), 0.3);
    for (const s of [-1, 1]) {
      taper(ctx, -2.7, s * 1.2, -1.4, s * 3.6, 1.6, s * 2.6, 1.3, 0.15, 0, 1); FS(ctx, T(k.horn));
      ctx.beginPath(); for (const q of [0.3, 0.5, 0.7]) across(ctx, -2.7, s * 1.2, -1.4, s * 3.6, 1.6, s * 2.6, q, 1.2 - q); faint(ctx, T(k.goldD), 0.3, 0.8);
    }
    ell(ctx, -0.7, 0, 0.7, 0.7, lapis);
    dots(ctx, [-0.7, -0.4, -0.7, 0.4, -1.1, 0, -0.3, 0], 0.18, gold);
    RS(ctx);
    if (down) return;
    if (stamp > 0.4) { ctx.beginPath(); ctx.arc(hx + 4.8, 0, 6.6, -0.7, 0.7); faint(ctx, white, 1, (stamp - 0.4) * 1.5); }
    if (cast > 0) taunt(ctx, cast, shine, 14);
  };

  // ================= the walking keep =================
  // Somebody built a castle. The castle decided to leave. A square keep on four legs of coursed stone: merlons round its
  // walls, a slate roof with a banner on its peak, a tower at each corner, banners hung over its sides; its gatehouse is
  // its mouth, the drawbridge its jaw, the portcullis its teeth. Raise the Gate shuts it up; the arrow slits loose flights.
  const WKMOSS = [-6.7, -4.5, 0.9, -6.3, -3.3, 0.7, -5.4, -5.9, 0.6, -7, -5.6, 0.75, 2.6, 6.35, 0.55, 3.3, 6.2, 0.4, -6.4, 4.4, 0.5];
  function arrow(ctx, x, y, a, len, wood, head, a2) {
    const c = cos(a), s = sin(a);
    ctx.beginPath(); ctx.moveTo(x - c * len, y - s * len); ctx.lineTo(x, y); faint(ctx, wood, 0.45, a2);
    const A = lib.alpha(); ctx.globalAlpha = A * Math.max(0, Math.min(1, a2));
    ctx.beginPath(); ctx.moveTo(x + c * 0.9, y + s * 0.9); ctx.lineTo(x - s * 0.4, y + c * 0.4); ctx.lineTo(x + s * 0.4, y - c * 0.4); ctx.closePath(); ctx.fillStyle = head; ctx.fill();
    ctx.globalAlpha = A;
    ctx.beginPath(); for (const d of [-1, 1]) { ctx.moveTo(x - c * len, y - s * len); ctx.lineTo(x - c * (len - 0.7) - s * d * 0.5, y - s * (len - 0.7) + c * d * 0.5); } faint(ctx, '#f0ece0', 0.35, a2);
  }
  CUSTOM.walkingkeep = function (ctx, S) {
    const k = S.k, P = S.P, T = S.T, t = S.t, id = S.id, walk = S.walk, down = S.down;
    const bite = jab(S.atk, 0.3), wind = S.wind, cast = down ? 0 : S.cast, raise = smooth(clamp01(cast * 1.8));
    const stone = P.cloth, dark = P.clothD, lite = P.clothL, gold = P.trim, roof = T(k.roof), roofD = T(mix(k.roof, '#000000', 0.3)), wood = T(k.wood), woodD = T(k.woodD), iron = T(k.iron), flag = T(k.banner);
    const moss = T(k.moss), mossL = T(k.mossL), fire = T(k.fire), shine = T(k.glow), white = T('#ffffff'), pit = T('#1c181a'), seam = T('#3a3630');
    const H = 6.2, gx = H + 2.2, sun = sunOf(ctx, S);
    const open = down ? 0.85 : clamp01(0.08 + wind * 0.38 + bite * 1.15 - raise);
    const heat = down ? 0 : clamp01(open * 1.4 - 0.1) * (0.75 + sin(t * 9 + id) * 0.25);
    ctx.translate(bite * 1.8 - wind * 1, 0);
    if (cast > 0) glow(ctx, 0, 0, 15, shine, 0.16 * cast);
    // ---- four legs of coursed stone, broad round feet; it steps two and two
    for (const s of [-1, 1]) for (const e of [1, -1]) {
      const bx = e * 3.6, st = down ? e * 1.6 : walk * s * e * 2.8 + (e > 0 ? bite * 1.4 : -bite * 0.5);
      const fx = bx + st, fy = s * (H + 3.4 + (down ? 1.8 : 0)), ky = s * (H - 1.4);
      limb(ctx, bx, ky, fx, fy - s * 0.6, 3.8, dark);
      ctx.beginPath(); for (const q of [0.45, 0.75]) { const x = lerp(bx, fx, q), y = lerp(ky, fy, q); ctx.moveTo(x - 1.5, y); ctx.lineTo(x + 1.5, y); } faint(ctx, seam, 0.4, 0.7);
      ell(ctx, fx, fy, 2.5, 2.2, stone);
      for (let i = -1; i <= 1; i++) ell(ctx, fx + 2, fy + i * 1.15, 0.72, 0.6, lite);
    }
    // ---- the keep: walls of dressed stone, the walk round their top, flagged
    ctx.beginPath(); box(ctx, -H, -H, 2 * H, 2 * H, 0.9); FS(ctx, stone);
    ctx.beginPath(); for (let i = -2; i <= 2; i++) { const a = i * 1.5 + 0.75; for (const s of [-1, 1]) { ctx.moveTo(a, s * (H - 1.6)); ctx.lineTo(a, s * (H - 0.1)); ctx.moveTo(s * (H - 1.6), a); ctx.lineTo(s * (H - 0.1), a); } } faint(ctx, seam, 0.4, 0.6);
    ctx.beginPath(); ctx.moveTo(-H + 0.5, -2.2); ctx.lineTo(-H + 1.1, -1.4); ctx.lineTo(-H + 0.7, -0.6); ctx.moveTo(1.4, H - 0.3); ctx.lineTo(2, H - 1); ctx.lineTo(1.6, H - 1.5); ink(ctx, seam, 0.4);
    // the roof: a pyramid of slates, each face lit as it stands to the sun
    const R0 = H - 1.6, RC = [R0, -R0, R0, R0, -R0, R0, -R0, -R0];
    for (let j = 0; j < 4; j++) {
      const ax = RC[j * 2], ay = RC[j * 2 + 1], bx = RC[(j * 2 + 2) % 8], by = RC[(j * 2 + 3) % 8];
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(ax, ay); ctx.lineTo(bx, by); ctx.closePath(); ctx.fillStyle = roof; ctx.fill(); facet(ctx, j * PI / 2, sun, 0.4); ink(ctx, roofD, 0.5);
      ctx.beginPath(); for (const q of [0.38, 0.62, 0.84]) { ctx.moveTo(ax * q, ay * q); ctx.lineTo(bx * q, by * q); } faint(ctx, roofD, 0.4, 0.8);
    }
    // merlons round the edge of the walls
    ctx.beginPath();
    for (const s of [-1, 1]) for (let i = -2; i <= 2; i++) { const a = i * 1.5; ctx.rect(a - 0.45, s * (H - 0.5) - 0.45, 0.9, 0.9); ctx.rect(-H + 0.05, a - 0.45, 0.9, 0.9); }
    for (const s of [-1, 1]) ctx.rect(H - 0.95, s * 3 - 0.45, 0.9, 0.9);
    FS(ctx, lite);
    // moss and ivy up the old stones
    ctx.beginPath(); for (let i = 0; i < WKMOSS.length; i += 3) { const x = WKMOSS[i], y = WKMOSS[i + 1], r = WKMOSS[i + 2]; ctx.moveTo(x + r, y); ctx.arc(x, y, r, 0, TAU); } ctx.fillStyle = moss; ctx.fill();
    dots(ctx, [-6.9, -4.2, -6.1, -3.6, -5.2, -5.6, 2.8, 6.1], 0.24, mossL);
    // ---- banners hung over its sides
    for (const s of [-1, 1]) {
      const sw = down ? 0.4 : sin(t * 2.4 + id + s) * 0.3 + walk * 0.3;
      ctx.beginPath(); ctx.moveTo(-1.1, s * (H - 0.9)); ctx.lineTo(1.1, s * (H - 0.9)); ctx.lineTo(1.1 + sw, s * (H + 2.2)); ctx.lineTo(sw, s * (H + 1.5)); ctx.lineTo(-1.1 + sw, s * (H + 2.2)); ctx.closePath(); FS(ctx, flag);
      ctx.beginPath(); ctx.moveTo(-1.3, s * (H - 0.6)); ctx.lineTo(1.3, s * (H - 0.6)); inked(ctx, gold, 0.45);
      ell(ctx, sw * 0.5, s * (H + 0.6), 0.5, 0.5, gold);
    }
    // ---- a tower at each corner: open and crenellated at the front, slate cones with pennants behind; arrow slits in all
    for (const ex of [1, -1]) for (const s of [-1, 1]) {
      const x = ex * H, y = s * H;
      ell(ctx, x, y, 2.6, 2.6, stone);
      ctx.beginPath(); for (let i = 0; i < 3; i++) { const a = Math.atan2(y, x) + (i - 1) * 0.75; ctx.moveTo(x + cos(a) * 2.05, y + sin(a) * 2.05); ctx.lineTo(x + cos(a) * 2.6, y + sin(a) * 2.6); } ink(ctx, pit, 0.42);
      if (ex > 0) {
        ell(ctx, x, y, 1.55, 1.55, T('#4a4640'));
        for (let i = 0; i < 6; i++) { const a = i * TAU / 6 + 0.3, mx = x + cos(a) * 2.05, my = y + sin(a) * 2.05; ctx.beginPath(); ctx.moveTo(mx + cos(a) * 0.5 - sin(a) * 0.45, my + sin(a) * 0.5 + cos(a) * 0.45); ctx.lineTo(mx + cos(a) * 0.5 + sin(a) * 0.45, my + sin(a) * 0.5 - cos(a) * 0.45); ctx.lineTo(mx - cos(a) * 0.5 + sin(a) * 0.45, my - sin(a) * 0.5 - cos(a) * 0.45); ctx.lineTo(mx - cos(a) * 0.5 - sin(a) * 0.45, my - sin(a) * 0.5 + cos(a) * 0.45); ctx.closePath(); FS(ctx, lite); }
      } else {
        for (let i = 0; i < 8; i++) { const a0 = i * TAU / 8, a1 = a0 + TAU / 8; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + cos(a0) * 2.3, y + sin(a0) * 2.3); ctx.lineTo(x + cos(a1) * 2.3, y + sin(a1) * 2.3); ctx.closePath(); ctx.fillStyle = roof; ctx.fill(); facet(ctx, a0 + TAU / 16, sun, 0.45); }
        ctx.beginPath(); ctx.arc(x, y, 2.3, 0, TAU); ink(ctx, roofD, 0.5);
        const pw = down ? 0.6 : sin(t * 6 + id + s * 1.3) * 0.5;
        poly(ctx, [x, y - 0.3, x - 2.8, y + pw * 0.7 + 0.15, x - 1.9, y + pw * 0.4 + 0.3, x, y + 0.6], flag);
        ell(ctx, x, y, 0.32, 0.32, gold);
      }
    }
    // ---- the gatehouse at its front: its mouth. A dark arch, the portcullis's teeth, fire in the passage when it opens
    ctx.beginPath(); box(ctx, H - 1.4, -2.6, 3.6, 5.2, 0.5); FS(ctx, stone);
    ctx.beginPath(); for (const s of [-1, 1]) ctx.rect(gx - 0.95, s * 2.05 - 0.45, 0.9, 0.9); FS(ctx, lite);
    const d = 0.5 + open * 1.4;
    ctx.beginPath(); ctx.moveTo(gx + 0.05, -1.6); ctx.quadraticCurveTo(gx - d * 1.6, 0, gx + 0.05, 1.6); ctx.closePath(); ctx.fillStyle = pit; ctx.fill();
    if (heat > 0) glow(ctx, gx - d * 0.5, 0, 1.2 + d, fire, heat * 0.8);
    ctx.beginPath(); for (let i = -2; i <= 2; i++) { const y = i * 0.62, tl = 0.3 + open * 0.45; ctx.moveTo(gx - 0.1, y - 0.24); ctx.lineTo(gx + tl, y); ctx.lineTo(gx - 0.1, y + 0.24); } ctx.fillStyle = iron; ctx.fill(); ink(ctx, OUT, 0.25);
    // the drawbridge, its jaw: raised at rest, let down to bite, and its chains
    const L = 0.6 + open * 4.4, dw = 1.7;
    SV(ctx); ctx.translate(gx + 0.1, 0); if (down) RT(ctx, 0.22);
    ctx.beginPath(); ctx.rect(0, -dw, L, dw * 2); FS(ctx, wood);
    ctx.beginPath(); for (let i = 1; i < 4; i++) { const y = -dw + i * dw * 0.5; ctx.moveTo(0.2, y); ctx.lineTo(L - 0.2, y); } faint(ctx, woodD, 0.4, 0.8);
    if (L > 1.2) { ctx.beginPath(); for (const q of [0.3, 0.78]) { ctx.moveTo(L * q, -dw); ctx.lineTo(L * q, dw); } ink(ctx, iron, 0.5); }
    ctx.beginPath(); for (const s of [-1, 1]) { ctx.moveTo(L - 0.25, s * (dw - 0.25)); ctx.lineTo(-0.5, s * 2.3); } ink(ctx, iron, 0.3);
    RS(ctx);
    // ---- the banner on the roof's peak, flying out behind it
    const fw = t * 5.2 + id;
    SV(ctx); if (down) RT(ctx, 0.7);
    ctx.beginPath(); ctx.moveTo(0, -0.2);
    for (let i = 1; i <= 6; i++) ctx.lineTo(-i * 0.95, -0.2 + (down ? 0 : sin(fw - i * 0.9) * 0.45 * i / 6));
    const ey = -0.2 + (down ? 0 : sin(fw - 6 * 0.9) * 0.45);
    ctx.lineTo(-6 * 0.95 + 0.9, ey + 0.9);
    for (let i = 6; i >= 1; i--) ctx.lineTo(-i * 0.95, 1.6 + (down ? 0 : sin(fw - i * 0.9) * 0.45 * i / 6));
    ctx.lineTo(0, 1.6); ctx.closePath(); FS(ctx, flag);
    ctx.beginPath(); ctx.moveTo(-0.4, 0.7); for (let i = 1; i <= 5; i++) ctx.lineTo(-i * 0.95, 0.7 + (down ? 0 : sin(fw - i * 0.9) * 0.45 * i / 6)); faint(ctx, gold, 0.45, 0.9);
    RS(ctx);
    ell(ctx, 0, 0, 0.5, 0.5, iron); ell(ctx, 0, 0, 0.28, 0.28, gold);
    if (down) return;
    if (bite > 0.4) { ctx.beginPath(); ctx.arc(gx + L + 1, 0, 4.4, -0.8, 0.8); faint(ctx, white, 1.1, (bite - 0.4) * 1.5); for (const s of [-1, 1]) glow(ctx, gx + L, s * 2.4, 1.8, T(k.dust), (bite - 0.4) * 0.8); }
    // ---- Raise the Gate, and the slits loose their arrows: three flights out on every side
    if (cast > 0) {
      ctx.beginPath(); box(ctx, -H - 0.3, -H - 0.3, 2 * H + 0.6, 2 * H + 0.6, 1.2); faint(ctx, shine, 1.6, cast * 0.6); faint(ctx, white, 0.5, cast * 0.8);
      for (let j = 0; j < 3; j++) {
        const ph = ((1 - cast) * 1.6 + j * 0.33) % 1;
        for (let i = 0; i < 8; i++) { const a = i * TAU / 8 + PI / 8 + j * 0.12, r = 9 + ph * 9; arrow(ctx, cos(a) * r, sin(a) * r, a, 2.4, wood, iron, cast * (1 - ph) * 1.3); }
      }
      taunt(ctx, cast, shine, 15);
    }
  };

  // ================= the kits =================
  Object.assign(KITS, {
    pillbug: { custom: 'pillbug', fit: 0.86, cloth: '#6a6a78', trim: '#d2c69a', rim: '#a6a8b8', spot: '#d2c69a', leg: '#4a4652', belly: '#a29ca6', eye: '#141218', glow: '#d8e2f8' },
    gargoyle: { custom: 'gargoyle', fit: 0.84, cloth: '#7a7a82', trim: '#b8c0cc', wing: '#5c5b66', horn: '#4e4c56', claw: '#34323a', moss: '#5e7e34', mossL: '#9ab858', eye: '#ffb040', glow: '#d8e4f4' },
    muskox: { custom: 'muskox', fit: 0.8, cloth: '#5a4a3a', trim: '#d8ccb0', fringe: '#3c3026', saddle: '#a8967a', boss: '#ddd0b2', horn: '#c8b894', tip: '#2a241e', muzzle: '#6e6258', nose: '#3a3430', sock: '#d8d0c0', hoof: '#2a2420', eye: '#140e0a', glow: '#ffe0a0' },
    whiteelephant: { custom: 'whiteelephant', fit: 0.74, cloth: '#e8e4dc', trim: '#e8c050', fold: '#bcb4a8', goldD: '#a07820', cap: '#a8243a', pink: '#e8b4b0', tusk: '#fffaf0', nail: '#f6f0e4', jewel: '#d82848', eye: '#2a1c16', glow: '#ffe9a0' },
    lamassu: { custom: 'lamassu', fit: 0.74, cloth: '#c8b080', trim: '#e8c050', goldD: '#a07820', lapis: '#3a5aa8', beard: '#4a3826', beardL: '#8a6c46', skin: '#dcc69a', hoof: '#5a4630', feather: '#d2bc8c', covert: '#b49660', horn: '#f2e6c6', dust: '#c8b490', eye: '#1a1410', glow: '#ffe9a0' },
    walkingkeep: { custom: 'walkingkeep', fit: 0.74, cloth: '#8a8478', trim: '#e0b850', roof: '#5a6070', wood: '#7a5434', woodD: '#4e3420', iron: '#34343c', banner: '#b0302a', moss: '#5e7e34', mossL: '#9ab858', fire: '#ffa040', dust: '#b8ac94', glow: '#ffe0a0' },
  });

  // ================= the calling tokens =================
  if (G.SumArt && G.SumArt.lib && G.ItemArt && G.ItemArt.lib) (function () {
    const INK = '#14121a', TW = Math.PI * 2;
    const DRAW = G.SumArt.DRAW, TOKENS = G.SumArt.TOKENS;
    let X = null, path, poly, circ, oval, rr, line, glow, star, lin, rad, at, clip;
    function use() {
      const L = G.ItemArt.lib, A = G.SumArt.lib;
      path = L.path; poly = L.poly; circ = L.circ; oval = L.oval; rr = L.rr; line = L.line; glow = L.glow; star = L.star;
      lin = A.lin; rad = A.rad; at = A.at; clip = A.clip;
      X = L.ctx();
    }
    function def(kind, fn) { DRAW[kind] = function (o) { use(); try { fn(o); } finally { X = null; } }; }
    function hash(i, k) { const h = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return h - Math.floor(h); }

    // the Pillbug's bead: a pillbug rolled up tight, carved in slate with every plate of it, threaded on a knotted cord
    def('c_pillbug', function () {
      glow(32, 34, 24, 'rgba(208,222,250,0.3)');
      const cord = function () { X.moveTo(6, 51); X.bezierCurveTo(13, 47, 20, 41, 32, 34); X.bezierCurveTo(44, 27, 50, 22, 58, 17); };
      path(cord, null, INK, 4.4); path(cord, null, '#a8743e', 2.4);
      [[7.5, 50.5, 4, 55], [57, 17.5, 61, 13]].forEach(function (q) { line([q[0], q[1], q[2], q[3]], INK, 2.8); line([q[0], q[1], q[2], q[3]], '#a8743e', 1.3); circ(q[0], q[1], 2.9, '#a8743e', INK, 1.4); });
      at(32, 34, -0.56, function () {
        const R = 16.5, ball = function () { X.arc(0, 0, R, 0, TW); };
        path(ball, rad(-4, -7, R * 1.15, ['#c2c4d2', '#7c7e92', '#4a4c60', '#262838'], -5, -9), null);
        clip(ball, function () {
          // the plates: bands from pole to pole, each one's edge lapping the next and catching the light
          const PH = [-1.2, -0.72, -0.24, 0.24, 0.72, 1.2];
          PH.forEach(function (p) {
            const ry = R * Math.abs(Math.sin(p)), lo = p > 0;
            path(function () { X.ellipse(0, 0, R, ry, 0, lo ? 0 : Math.PI, lo ? Math.PI : TW); }, null, 'rgba(255,255,255,0.4)', 2.2);
            path(function () { X.ellipse(0, 0.9, R, ry, 0, lo ? 0 : Math.PI, lo ? Math.PI : TW); }, null, 'rgba(16,14,26,0.8)', 1.3);
          });
          // its pale spots, in a row near each end of every plate
          for (let i = 0; i < 7; i++) {
            const p = (i - 3) * 0.48;
            [-0.58, 0.58].forEach(function (u) { const x = R * u, y = R * Math.sin(p) * Math.sqrt(1 - u * u) + 0.4; circ(x, y, 1.15, 'rgba(232,222,176,0.85)', null); });
          }
          path(function () { X.arc(-3, -4, R * 0.78, 3.4, 4.6); }, null, 'rgba(255,255,255,0.6)', 2.4);
        });
        path(ball, null, INK, 2.4);
      });
      star(50, 46, 2.2, '#f0f4ff'); star(13, 15, 1.8, '#f0f4ff');
    });

    // the Gargoyle's wing: a bat's wing of weathered stone broken off at the root, the iron pin still in the break, moss
    // in its hollows and the rain running off it
    def('c_gargoyle', function () {
      glow(33, 32, 25, 'rgba(216,226,242,0.3)');
      at(33, 33, 0, function () {
        const wing = function () {
          X.moveTo(-16, 13); X.lineTo(-17.5, 8); X.quadraticCurveTo(-12, -7, -2, -16); X.quadraticCurveTo(10, -21, 23, -17);
          X.quadraticCurveTo(15, -9, 23, 1); X.quadraticCurveTo(13, 3, 14, 15); X.quadraticCurveTo(3, 8, -7, 18); X.lineTo(-10, 15); X.lineTo(-12, 17); X.closePath();
        };
        path(wing, lin(-17, -18, 22, 18, ['#cfd0d8', '#8e8e98', '#5e5e68', '#3a3a44']), null);
        clip(wing, function () {
          // the finger bones, standing out of the stone
          [[22, -16], [22, 0.4], [13.6, 14]].forEach(function (p) { line([-2, -15, p[0], p[1]], 'rgba(28,28,38,0.55)', 3.4); line([-2.6, -15.8, p[0] - 0.7, p[1] - 0.9], 'rgba(255,255,255,0.5)', 1.3); });
          // weathering: pits, a crack, moss and a crust of lichen
          for (let i = 0; i < 40; i++) circ(-17 + hash(i, 1) * 40, -18 + hash(i, 2) * 36, 0.4 + hash(i, 3) * 0.6, i % 3 ? 'rgba(30,30,40,0.4)' : 'rgba(255,255,255,0.45)', null);
          line([5, -13, 7, -7, 4, -2, 7, 4, 6, 8], 'rgba(18,18,24,0.85)', 1.1);
          [[-9, 7, 3.6], [-4, 11, 2.6], [-12, 2, 2.2], [7, 8, 2.2], [11, -7, 1.7]].forEach(function (q) { circ(q[0], q[1], q[2], rad(q[0] - 0.8, q[1] - 0.8, q[2], ['#b0d468', '#5e8a30', '#3a5a1c']), null); });
          [[15, -12, 1.4], [3, -10, 1.1], [-6, -4, 1.2]].forEach(function (q) { circ(q[0], q[1], q[2], 'rgba(214,206,120,0.85)', null); });
        });
        path(wing, null, INK, 2.4);
        // the arm along its leading edge, and the thumb's claw at the wrist
        const arm = function () { X.moveTo(-16.5, 11); X.quadraticCurveTo(-12, -7, -2, -16); };
        path(arm, null, INK, 4.6); path(arm, null, '#b4b4bc', 2.6);
        poly([-3.5, -16, -7.5, -23.5, -0.5, -18.4], lin(-7, -23, -1, -16, ['#6a6a74', '#2e2e36']), INK, 1.4);
        circ(-2, -16, 2.6, rad(-2.6, -16.6, 2.6, ['#e4e4ea', '#8a8a94']), INK, 1.4);
        // the break: rough, rust-stained, the iron pin it was set on
        line([-15.5, 13.5, -22, 20], INK, 3.8); line([-15.5, 13.5, -22, 20], '#a85a2a', 2);
        poly([-17.5, 8, -15, 10.5, -16, 13, -13, 13.5, -12, 17], 'rgba(120,70,40,0.55)', 'rgba(20,18,26,0.7)', 1, true);
      });
      // rain running off its lowest point
      path(function () { X.moveTo(46.5, 49); X.quadraticCurveTo(49.5, 54, 46.5, 56); X.quadraticCurveTo(43.5, 54, 46.5, 49); X.closePath(); }, lin(44, 49, 49, 56, ['#e8f4ff', '#8ab8e8']), INK, 1.2);
      circ(44.6, 61, 1.1, '#bcd8f4', null);
    });

    // the Musk Ox's comb: cut from the curve of one of its horns, pale at the root and dark to the tip, a tuft of its soft
    // brown under-wool still caught in its teeth
    def('c_muskox', function () {
      glow(32, 33, 25, 'rgba(255,224,160,0.28)');
      at(31, 30, -0.2, function () {
        const g = lin(-21, 0, 21, 0, ['#f2e8cc', '#ccb48c', '#6e5638', '#2a221a']);
        // the teeth, hanging from the spine of the comb
        const teeth = function () {
          for (let i = 0; i < 13; i++) {
            const x = -18 + i * 3, s = (x + 20) / 40, y0 = 3 - 24 * s * (1 - s) - 0.5, len = 15 - Math.abs(x) * 0.12;
            X.moveTo(x - 0.95, y0); X.lineTo(x - 0.75, y0 + len); X.quadraticCurveTo(x, y0 + len + 1.6, x + 0.75, y0 + len); X.lineTo(x + 0.95, y0); X.closePath();
          }
        };
        path(teeth, g, INK, 1.3);
        const back = function () { X.moveTo(-21.5, -2); X.quadraticCurveTo(0, -18, 21.5, -2); X.lineTo(20.5, 3.2); X.quadraticCurveTo(0, -9.4, -20.5, 3.2); X.closePath(); };
        path(back, g, INK, 2.2);
        path(function () { X.moveTo(-19, -1.6); X.quadraticCurveTo(0, -15.4, 19, -1.6); }, null, 'rgba(255,255,255,0.55)', 1.3);
        [-12, -4, 4, 12].forEach(function (x) { const s = (x + 21.5) / 43, y = -2 - 32 * s * (1 - s) + 5.4; line([x - 1.4, y, x + 1.4, y - 0.6], 'rgba(60,40,20,0.45)', 0.8); });
        // the tuft of wool caught in it, soft and brown, wisps drifting from it
        const wool = [[6, 8, 5.2], [11, 6, 4.6], [9, 12, 4.4], [14, 11, 3.8], [3, 12, 3.6], [16, 7, 3.2]];
        wool.forEach(function (q) { circ(q[0], q[1], q[2] + 0.9, INK, null); });
        wool.forEach(function (q) { circ(q[0], q[1], q[2], rad(q[0] - 1.6, q[1] - 1.6, q[2] * 1.3, ['#c4a07a', '#8a6646', '#5a4028']), null); });
        [[4, 8, 10, 5, 15, 6], [7, 12, 11, 10, 16, 11], [9, 5, 13, 4, 18, 6]].forEach(function (p) { line(p, 'rgba(240,220,190,0.6)', 0.9); });
        line([18, 8, 22, 6, 25, 7.5], 'rgba(120,90,60,0.8)', 1); line([17, 12, 21, 13.5, 24, 12.5], 'rgba(120,90,60,0.7)', 0.9);
        [[-9, 1], [-6, 0], [0, -1]].forEach(function (p, i) { line([p[0], p[1] + 2, p[0] + 0.5, p[1] + 9 + i], 'rgba(120,90,60,0.75)', 0.9); });
      });
      star(52, 50, 2.2, '#fff4d8'); star(12, 14, 1.8, '#fff4d8');
    });

    // the White Elephant's frontlet: the plate of gold that lay down its brow, rows of bosses on it, a ruby at its heart,
    // a fringe of little bells, tassels of white silk from its top corners
    def('c_whiteelephant', function () {
      glow(32, 33, 27, 'rgba(255,230,150,0.38)');
      [[-1, 13], [1, 51]].forEach(function (q) {
        line([q[1], 14, q[1] + q[0] * 0.6, 30], INK, 3.6); line([q[1], 14, q[1] + q[0] * 0.6, 30], '#f6f0e2', 2);
        for (let i = -2; i <= 2; i++) line([q[1] + q[0] * 0.6 + i * 0.7, 28, q[1] + q[0] * 0.6 + i * 1.1, 35 + Math.abs(i) * -0.6], i ? 'rgba(240,232,214,0.95)' : '#ffffff', 1.1);
        circ(q[1], 14, 2.4, lin(q[1] - 2, 12, q[1] + 2, 16, ['#fff0b0', '#c89830']), INK, 1.2);
      });
      at(32, 30, 0, function () {
        const plate = function () { X.moveTo(-15, -14); X.quadraticCurveTo(0, -21, 15, -14); X.quadraticCurveTo(16, 2, 4, 17); X.quadraticCurveTo(0, 23, -4, 17); X.quadraticCurveTo(-16, 2, -15, -14); X.closePath(); };
        path(plate, lin(-15, -18, 15, 22, ['#fff4c0', '#ecc452', '#b4861e', '#6a4a0c']), null);
        clip(plate, function () {
          for (let r = 0; r < 7; r++) for (let i = -3; i <= 3; i++) {
            const x = i * 4.4 + (r % 2 ? 2.2 : 0), y = -14 + r * 4.4;
            if (Math.abs(x) > 15 - Math.max(0, y) * 0.75 || (Math.abs(x) < 6 && Math.abs(y + 1) < 6)) continue;
            circ(x, y, 1.45, rad(x - 0.5, y - 0.5, 1.6, ['#fffbe0', '#e8c050', '#8a6010']), 'rgba(80,50,8,0.8)', 0.7);
          }
          path(function () { X.moveTo(-12.6, -13); X.quadraticCurveTo(0, -18.6, 12.6, -13); }, null, 'rgba(255,255,255,0.7)', 1.4);
        });
        path(plate, null, INK, 2.4);
        // the ruby in its gold rays
        for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; line([Math.cos(a) * 5, -1 + Math.sin(a) * 5, Math.cos(a) * 7, -1 + Math.sin(a) * 7], '#8a6010', 1.1); }
        circ(0, -1, 5.2, lin(-4, -5, 4, 3, ['#fff0b0', '#c89830', '#7a5410']), INK, 1.4);
        circ(0, -1, 3.6, rad(-1.2, -2.2, 4, ['#ffc0cc', '#e02a4a', '#6a0a1c']), INK, 1.2);
        circ(-1.2, -2.3, 0.9, 'rgba(255,255,255,0.9)', null);
        // a crescent at its crown
        path(function () { X.arc(0, -12.6, 2.8, 0.3, Math.PI - 0.3); X.arc(0, -14, 2.6, Math.PI - 0.5, 0.5, true); X.closePath(); }, '#fff4c8', INK, 1);
        // the fringe of little bells along its lower edges
        for (let i = 0; i < 6; i++) for (const s of [-1, 1]) {
          const q = (i + 0.5) / 6, x = s * (15.6 - q * 11), y = -6 + q * 22;
          line([x, y, x + s * 1.2, y + 2], INK, 0.9);
          circ(x + s * 1.3, y + 3.1, 1.25, rad(x + s * 1.3 - 0.4, y + 2.7, 1.4, ['#fff4c0', '#c89830']), INK, 0.9);
        }
        circ(0, 21.6, 1.6, rad(-0.5, 21, 1.8, ['#fff4c0', '#c89830']), INK, 1);
      });
      star(52, 52, 2.2, '#fff8e0'); star(9, 46, 1.8, '#fff8e0');
    });

    // the Lamassu's crown: a tall cap of gold bound round with three pairs of horns, a fringe of feathers at its top, a
    // rosette on it, and the sand of a fallen city still running from its brim
    def('c_lamassu', function () {
      glow(32, 31, 27, 'rgba(255,232,150,0.36)');
      oval(32, 55, 19, 4.2, 'rgba(216,192,132,0.95)', 'rgba(110,86,40,0.7)', 1);
      for (let i = 0; i < 16; i++) circ(15 + hash(i, 5) * 34, 52.5 + hash(i, 6) * 5, 0.45, 'rgba(120,90,40,0.6)', null);
      at(32, 30, 0, function () {
        const cap = function () { X.moveTo(-13, -12); X.lineTo(-14.5, 17); X.ellipse(0, 17, 14.5, 4.4, 0, Math.PI, 0, true); X.lineTo(13, -12); X.ellipse(0, -12, 13, 3.8, 0, 0, Math.PI, true); X.closePath(); };
        path(cap, lin(-14, 0, 14, 0, ['#fff0b0', '#e8c050', '#b0821e', '#5a3c08']), null);
        clip(cap, function () {
          // a band of lapis at its brim, rosettes of gold on it
          path(function () { X.ellipse(0, 13, 15, 4.4, 0, 0, TW); X.ellipse(0, 17.5, 15, 4.4, 0, TW, 0, true); }, lin(-14, 0, 14, 0, ['#7a9ae0', '#3a5aa8', '#1a2a60']), null);
          [-9, -3, 3, 9].forEach(function (x) { const y = 15.4 + 3.8 * Math.sqrt(1 - x * x / 225); circ(x, y, 1.5, '#f4d470', 'rgba(60,40,8,0.8)', 0.8); });
          // the horns, three pairs, curving round it to points at the front
          [6, -2, -10].forEach(function (yb, j) {
            for (const s of [-1, 1]) {
              const hp = function () { X.moveTo(s * 15, yb - 1.5); X.quadraticCurveTo(s * 8, yb + 7, s * 2.6, yb + 1.6); X.quadraticCurveTo(s * 1.2, yb - 0.6, s * 1.6, yb - 3.6); X.quadraticCurveTo(s * 3.6, yb - 1.2, s * 5, yb + 0.6); X.quadraticCurveTo(s * 9, yb + 3.4, s * 15, yb - 4.6); X.closePath(); };
              path(hp, lin(s * 15, yb, 0, yb, ['#a8946a', '#f4ead0', '#fffaf0']), 'rgba(40,30,16,0.85)', 1);
            }
          });
        });
        path(cap, null, INK, 2.4);
        // its top: the feathers standing round the rim, the rosette on it
        oval(0, -12, 13, 3.8, lin(0, -16, 0, -8, ['#b0821e', '#e8c050']), INK, 1.4);
        for (let i = 0; i < 15; i++) {
          const a = i * Math.PI / 14, x = -Math.cos(a) * 12.2, y = -12 + Math.sin(a) * 3.4;
          path(function () { X.moveTo(x - 1.1, y); X.quadraticCurveTo(x - 1.2, y - 4, x, y - 5.4); X.quadraticCurveTo(x + 1.2, y - 4, x + 1.1, y); X.closePath(); }, i % 2 ? '#e8c050' : '#3a5aa8', INK, 0.9);
        }
        circ(0, -15.5, 3.6, rad(-1, -16.6, 3.8, ['#9ab8f0', '#3a5aa8', '#1a2a60']), INK, 1.4);
        for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; circ(Math.cos(a) * 2.3, -15.5 + Math.sin(a) * 2.3, 0.85, '#f4d470', 'rgba(60,40,8,0.8)', 0.6); }
        circ(0, -15.5, 1.1, '#fff4c8', INK, 0.8);
        path(function () { X.moveTo(-10.8, -8); X.lineTo(-12, 14); }, null, 'rgba(255,255,255,0.55)', 1.6);
      });
      // the sand running from its brim
      path(function () { X.moveTo(44, 47); X.quadraticCurveTo(46, 51, 45.5, 54); }, null, 'rgba(216,192,132,0.95)', 1.8);
      star(54, 12, 2.4, '#fff8e0'); star(9, 40, 1.8, '#fff8e0');
    });

    // the Walking Keep's rook: a castle of the board carved from its own grey stone, moss and a crack in it, an arrow
    // slit in its side and a red pennant flying from its top
    def('c_walkingkeep', function () {
      glow(32, 34, 26, 'rgba(255,226,160,0.3)');
      line([36, 15, 36, 3], INK, 2.8); line([36, 15, 36, 3], '#6a4a30', 1.3);
      path(function () { X.moveTo(36, 3.4); X.quadraticCurveTo(43, 1.6, 51, 5); X.lineTo(46.5, 7.2); X.lineTo(50.5, 9.6); X.quadraticCurveTo(43, 9, 36, 9.6); X.closePath(); }, lin(36, 3, 51, 10, ['#f0685a', '#b0302a', '#6a1410']), INK, 1.4);
      at(32, 36, 0, function () {
        const stoneG = lin(-14, 0, 14, 0, ['#e0dbd0', '#aaa496', '#6e685c', '#3e3a32']);
        const base = function () { X.moveTo(-13, 12); X.lineTo(13, 12); X.quadraticCurveTo(16.5, 13, 15.5, 18.5); X.lineTo(-15.5, 18.5); X.quadraticCurveTo(-16.5, 13, -13, 12); X.closePath(); };
        const body = function () { X.moveTo(-11, 12.5); X.quadraticCurveTo(-7.5, 1, -9.5, -11); X.lineTo(9.5, -11); X.quadraticCurveTo(7.5, 1, 11, 12.5); X.closePath(); };
        const top = function () { X.moveTo(-12.5, -10); X.lineTo(-12.5, -21); X.lineTo(-7.6, -21); X.lineTo(-7.6, -17.4); X.lineTo(-2.4, -17.4); X.lineTo(-2.4, -21); X.lineTo(2.4, -21); X.lineTo(2.4, -17.4); X.lineTo(7.6, -17.4); X.lineTo(7.6, -21); X.lineTo(12.5, -21); X.lineTo(12.5, -10); X.closePath(); };
        path(body, stoneG, INK, 2.2);
        clip(body, function () {
          [-6, 0, 6].forEach(function (y, i) { line([-12, y, 12, y], 'rgba(40,36,30,0.45)', 0.9); [-6, 0, 6].forEach(function (x) { line([x + (i % 2 ? 3 : 0), y, x + (i % 2 ? 3 : 0), y + 6], 'rgba(40,36,30,0.35)', 0.8); }); });
          path(function () { X.moveTo(-6, -9); X.quadraticCurveTo(-4.5, 1, -7, 11); }, null, 'rgba(255,255,255,0.45)', 1.6);
          [[7, 9, 3], [9.5, 5, 2], [4, 11.5, 2.2]].forEach(function (q) { circ(q[0], q[1], q[2], rad(q[0] - 0.7, q[1] - 0.7, q[2], ['#b0d468', '#5e8a30', '#3a5a1c']), null); });
        });
        path(body, null, INK, 2.2);
        // the arrow slit, and a crack
        rr(-1.1, -7, 2.2, 10, 1, '#1a1618', INK, 0.9); rr(-3, -3.3, 6, 2, 1, '#1a1618', INK, 0.9);
        line([5, -10, 6.2, -6, 4.6, -3], 'rgba(20,18,16,0.85)', 1);
        path(top, stoneG, INK, 2.2);
        line([-11.5, -11.6, 11.5, -11.6], 'rgba(40,36,30,0.5)', 1);
        path(function () { X.moveTo(-11.2, -19.6); X.lineTo(-11.2, -12); }, null, 'rgba(255,255,255,0.5)', 1.4);
        path(base, stoneG, INK, 2.2);
        line([-14, 15.6, 14, 15.6], 'rgba(40,36,30,0.45)', 0.9);
      });
      star(52, 52, 2.2, '#fff4d8'); star(12, 18, 1.8, '#fff4d8');
    });

    const MINE = {
      pillbug: { k: 'c_pillbug' }, gargoyle: { k: 'c_gargoyle' }, muskox: { k: 'c_muskox' },
      whiteelephant: { k: 'c_whiteelephant' }, lamassu: { k: 'c_lamassu' }, walkingkeep: { k: 'c_walkingkeep' },
    };
    for (const id in MINE) TOKENS[id] = MINE[id];
  })();
})(typeof window !== 'undefined' ? window : globalThis);
