// NO ROAD BACK - the commons of 2026-12-21: the Mountain Goat, the Messenger Crow, the Ostrich, the Weasel and the Young
// Bull, and the kits of the seven who are people. Same space as js/figures.js: body radius 10, facing +x, +y on the right.
(function (root) {
  'use strict';
  const G = root.G;
  if (!G || !G.Fig || !G.Fig.lib) return;
  const CUSTOM = G.Fig.CUSTOM, KITS = G.Fig.KITS, lib = G.Fig.lib;
  const TAU = lib.TAU, OUT = lib.OUT, mix = lib.mix, lerp = lib.lerp, easeOut = lib.easeOut, smooth = lib.smooth;
  const ell = lib.ell, limb = lib.limb, poly = lib.poly, FS = lib.FS, SV = lib.SV, RS = lib.RS, RT = lib.RT;

  // ---------------- brushes ----------------
  function pen(ctx) { ctx.strokeStyle = OUT; ctx.lineWidth = lib.pw(); }
  function ink(ctx, col, w) { ctx.strokeStyle = col; ctx.lineWidth = w; ctx.stroke(); pen(ctx); }
  function inked(ctx, col, w) { ctx.strokeStyle = lib.inkOf(col); ctx.lineWidth = w + 1.3 * lib.pk(); ctx.stroke(); ink(ctx, col, w); }
  function faint(ctx, col, w, a) { const A = lib.alpha(); ctx.globalAlpha = a * A; ink(ctx, col, w); ctx.globalAlpha = A; }
  function shade(ctx, col, a) { const A = lib.alpha(); ctx.globalAlpha = a * A; ctx.fillStyle = col; ctx.fill(); ctx.globalAlpha = A; }
  function jab(a, k) { return a < 0 ? 0 : a < k ? easeOut(a / k) : 1 - smooth((a - k) / (1 - k)); }            // a strike: out fast, home slowly
  function rnd(n) { const h = Math.sin(n * 12.9898 + 78.233) * 43758.5453; return h - Math.floor(h); }
  function dots(ctx, pts, r, col) { ctx.beginPath(); for (let i = 0; i < pts.length; i += 2) { ctx.moveTo(pts[i] + r, pts[i + 1]); ctx.arc(pts[i], pts[i + 1], r, 0, TAU); } ctx.fillStyle = col; ctx.fill(); }
  function eyes(ctx, x, y, r, col) { dots(ctx, [x, -y, x, y], r, col); dots(ctx, [x + r * 0.3, -y - r * 0.3, x + r * 0.3, y - r * 0.3], r * 0.36, 'rgba(255,255,255,0.8)'); }
  function trunk(ctx, L, wf, wm, wr, y, fill) {
    ctx.beginPath(); ctx.moveTo(L, y);
    ctx.bezierCurveTo(L, y - wf * 1.14, L * 0.3, y - wf * 1.1, -L * 0.1, y - wm);
    ctx.bezierCurveTo(-L * 0.45, y - wr * 1.12, -L * 1.03, y - wr * 0.95, -L, y);
    ctx.bezierCurveTo(-L * 1.03, y + wr * 0.95, -L * 0.45, y + wr * 1.12, -L * 0.1, y + wm);
    ctx.bezierCurveTo(L * 0.3, y + wf * 1.1, L, y + wf * 1.14, L, y);
    ctx.closePath(); FS(ctx, fill);
  }
  // locks of long hair along both flanks
  function shag(ctx, x0, x1, y, w, n, len, col, t, id) {
    for (const s of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(x1, y + s * w * 0.6);
      for (let i = 0; i < n; i++) { const x = lerp(x1, x0, (i + 0.5) / n), xe = lerp(x1, x0, (i + 1) / n), sw = Math.sin(t * 2.4 + i + id) * 0.25; ctx.lineTo(x - 0.8 + sw, y + s * (w + len * (0.7 + rnd(i * 3 + s) * 0.5))); ctx.lineTo(xe, y + s * w * 0.86); }
      ctx.lineTo(x0, y + s * w * 0.4); ctx.closePath(); FS(ctx, col);
    }
  }

  // ================= the Mountain Goat =================
  CUSTOM.goat = function (ctx, S) {
    const k = S.k, P = S.P, T = S.T, t = S.t, id = S.id, walk = S.walk, down = S.down;
    const big = !down && S.u.nthN >= 3 ? 1.7 : 1;                         // the headbutt coming: it draws farther back
    const hit = jab(S.atk, 0.28), wind = S.wind * big;
    const coat = P.cloth, dark = P.clothD, lite = P.clothL, hoof = T(k.hoof), horn = T(k.horn), hornD = T(mix(k.horn, '#2a1c10', 0.45));
    const by = walk * 0.35;
    ctx.translate(hit * 4.4 - wind * 2, 0);
    for (const s of [-1, 1]) for (const e of [1, -1]) {
      const bx = e > 0 ? 4.6 : -5, sw = down ? -e * 1.6 : walk * s * e * 3, fx = bx + e * 0.8 + sw, fy = s * (down ? 6.6 : 5.3);
      limb(ctx, bx, s * 2.8, fx, fy, 1.7, dark); ell(ctx, fx + 0.5, fy, 1.15, 0.95, hoof);
    }
    { const w = down ? 0.6 : Math.sin(t * 9 + id) * 0.9; poly(ctx, [-7.6, by - 1.2, -10.6, by + w, -7.6, by + 1.2], lite); }                 // a short tail, always flicking
    shag(ctx, -7, 4.6, by, 4.1, 7, 1.7, dark, down ? 0 : t, id);
    trunk(ctx, 8, 4.5, 4.4, 4.3, by, coat);
    ctx.beginPath(); for (let i = 0; i < 11; i++) { const x = -6.2 + i * 1.15, y = by + (rnd(i * 7) - 0.5) * 5; ctx.moveTo(x + 0.9, y); ctx.lineTo(x - 0.9, y + (rnd(i) - 0.5) * 0.8); } faint(ctx, dark, 0.55, 0.6);
    ctx.beginPath(); ctx.moveTo(-6.6, by); ctx.lineTo(6, by); faint(ctx, dark, 1, 0.5);
    ell(ctx, 6.4, by * 0.6, 3.2, 3.6, lite);                                // the ruff at the neck
    SV(ctx); ctx.translate(9.4 + hit * 1.4, by * 0.4); RT(ctx, down ? 0.5 : S.look * 0.4);
    poly(ctx, [1.6, -1, 5.8 - hit * 1.5, Math.sin(t * 3 + id) * 0.5, 1.6, 1], lite);                                                             // the beard, past the chin
    for (const s of [-1, 1]) poly(ctx, [-0.3, s * 2, -1.4, s * 5, 0.9, s * 2.6], dark);                                                         // ears
    ctx.beginPath(); ctx.moveTo(-1.4, -2.4); ctx.quadraticCurveTo(2.6, -2.4, 4.6, -1.1); ctx.quadraticCurveTo(5.3, 0, 4.6, 1.1); ctx.quadraticCurveTo(2.6, 2.4, -1.4, 2.4); ctx.closePath(); FS(ctx, coat);
    ell(ctx, 4.5, 0, 0.8, 1, T('#b89a90'));
    eyes(ctx, 2, 1.65, 0.5, T('#2a2010'));
    for (const s of [-1, 1]) {                                            // great ridged horns, swept back over the shoulders
      ctx.beginPath(); ctx.moveTo(1.3, s * 0.5); ctx.quadraticCurveTo(-1, s * 1.2, -4.2, s * 3.4); ctx.quadraticCurveTo(-7, s * 5.4, -7.6, s * 7.4);
      ctx.quadraticCurveTo(-5.2, s * 6.6, -2.6, s * 4.4); ctx.quadraticCurveTo(0.4, s * 2.6, 1.5, s * 1.9); ctx.closePath(); FS(ctx, horn);
      ctx.beginPath(); for (let i = 0; i < 5; i++) { const q = i / 5, x = lerp(0.4, -5.6, q), y = lerp(1.1, 5, q * q * 0.5 + q * 0.5), w = 1 - q * 0.45; ctx.moveTo(x + 0.5 * w, s * (y - 0.6 * w)); ctx.lineTo(x - 0.1 * w, s * (y + 0.95 * w)); } ink(ctx, hornD, 0.45);
    }
    RS(ctx);
    if (hit > 0.35) { ctx.beginPath(); ctx.arc(8, 0, 9, -0.5, 0.5); faint(ctx, T('#ffffff'), 1, (hit - 0.35) * 1.1); }
  };

  // ================= the Messenger Crow =================
  function cwing(ctx, s, th, f, c, sheen) {
    SV(ctx); ctx.translate(1.6, s * 1.8); RT(ctx, s * th);
    const L = 13.5 * f;
    ctx.beginPath(); ctx.moveTo(2.2, 0); ctx.quadraticCurveTo(3.2, s * L * 0.45, 1, s * L * 0.72);
    for (let i = 0; i < 5; i++) { const q = i / 4, x = lerp(1.6, -7.4, q), y = lerp(L * 1.08, L * 0.62, q); ctx.lineTo(x, s * y); ctx.lineTo(x - 0.9 - q * 0.5, s * (y - 2.6)); }      // the fingers at its end
    ctx.quadraticCurveTo(-7, s * L * 0.3, -3.6, 0); ctx.closePath(); FS(ctx, c.fl);
    ctx.beginPath(); ctx.moveTo(1.7, s * 0.5); ctx.quadraticCurveTo(2.2, s * L * 0.42, 0.4, s * L * 0.66); ctx.quadraticCurveTo(-3.4, s * L * 0.4, -2.6, 0); ctx.closePath(); ctx.fillStyle = c.cv; ctx.fill();
    ctx.beginPath(); for (let i = 0; i < 4; i++) { ctx.moveTo(-0.6 - i * 0.7, s * L * (0.62 - i * 0.1)); ctx.lineTo(-1.6 - i * 1.5, s * L * (0.86 - i * 0.12)); } ink(ctx, sheen, 0.4);
    RS(ctx);
  }
  CUSTOM.crow = function (ctx, S) {
    const k = S.k, P = S.P, T = S.T, t = S.t, id = S.id, down = S.down;
    const hit = jab(S.atk, 0.45), fl = down ? 0 : Math.sin(t * (S.atk >= 0 ? 15 : 8.5) + id * 1.7), beak = T(k.beak);
    const c = { fl: P.clothD, cv: P.cloth }, sheen = T(k.sheen);
    const th = down ? 0.7 : -0.1 + fl * 0.16 + hit * 0.75, f = down ? 0.74 : 0.92 + fl * 0.12 - hit * 0.16;
    ctx.beginPath(); ctx.moveTo(-4.4, -1.6);                                                                                                       // the tail, a wedge
    for (let i = 0; i < 5; i++) { const q = i / 4 - 0.5; ctx.lineTo(-11.4 + Math.abs(q) * 2.6, q * 7); if (i < 4) ctx.lineTo(-10, (q + 0.125) * 6.4); }
    ctx.lineTo(-4.4, 1.6); ctx.closePath(); FS(ctx, c.fl);
    for (const s of [-1, 1]) cwing(ctx, s, th, f, c, sheen);
    ell(ctx, -0.2, 0, 5.6, 3.1, P.cloth);
    ctx.beginPath(); for (const x of [-3, -1.2, 0.6]) { ctx.moveTo(x - 0.8, -1.8); ctx.quadraticCurveTo(x + 0.8, 0, x - 0.8, 1.8); } faint(ctx, sheen, 0.5, 0.7);
    // the letter tube, strapped to its back with a red cord
    ctx.beginPath(); ctx.moveTo(-1.6, -3); ctx.quadraticCurveTo(-1, 0, -1.6, 3); ink(ctx, T(k.cord), 0.8);
    SV(ctx); ctx.translate(-1.5, 0); RT(ctx, 0.12); ctx.beginPath(); ctx.rect(-2.3, -0.95, 4.6, 1.9); FS(ctx, P.trim); for (const x of [-2.3, 1.5]) { ctx.beginPath(); ctx.rect(x, -1.15, 0.8, 2.3); FS(ctx, T(k.brass)); } RS(ctx);
    SV(ctx); ctx.translate(5.6 + hit * 1.2, 0); RT(ctx, S.look * 0.7 + (down ? 0.6 : 0));
    ell(ctx, 0, 0, 2.7, 2.4, P.cloth);
    const g = S.atk >= 0 ? Math.sin(Math.min(1, S.atk * 2) * Math.PI) * 0.8 : 0;
    if (g > 0.05) poly(ctx, [1.7, 0, 5.6, 0.3 + g, 1.8, 1.2], T(mix(k.beak, '#000000', 0.3)));
    ctx.beginPath(); ctx.moveTo(1.6, -1.25); ctx.quadraticCurveTo(4.4, -1.1, 6.6, 0.1 - g * 0.6); ctx.quadraticCurveTo(4.2, 1, 1.6, 1.1); ctx.closePath(); FS(ctx, beak);
    ctx.beginPath(); ctx.moveTo(1.8, 0); ctx.lineTo(5.4, -0.05); faint(ctx, T('#8a90a0'), 0.35, 0.9);
    if (!down) { dots(ctx, [0.9, -1.45, 0.9, 1.45], 0.62, T(k.eye)); dots(ctx, [1.05, -1.45, 1.05, 1.45], 0.3, T('#0a0a10')); }
    RS(ctx);
  };

  // ================= the Ostrich =================
  const PL = []; for (let i = 0; i < 26; i++) PL.push(rnd(i * 3.7) * TAU, Math.sqrt(rnd(i * 5.1 + 1)), 0.7 + rnd(i * 9.3) * 0.6);
  CUSTOM.ostrich = function (ctx, S) {
    const k = S.k, P = S.P, T = S.T, t = S.t, id = S.id, walk = S.walk, down = S.down, u = S.u;
    const run = !down && !!u.charge, hit = jab(S.atk, 0.26), wind = S.wind;
    const legC = T(k.skin), legD = T(mix(k.skin, '#5a2a24', 0.4)), white = T(k.plume), blk = P.cloth, blkD = P.clothD, blkL = P.clothL;
    const by = walk * 0.6;
    ctx.translate(hit * 2.2 - wind * 1.4, 0);
    for (const s of [-1, 1]) {                                                 // long bare legs with two toes
      const kick = s === (id & 1 ? 1 : -1) ? hit * 5 : 0, sw = down ? s * 2 - 3 : (run ? Math.sin(t * 26 + (s > 0 ? Math.PI : 0)) * 6 : walk * s * 4.6) + kick;
      const fx = 0.4 + sw, fy = s * (down ? 8 : 4.2);
      limb(ctx, -1.2, s * 2.6, fx - 0.4, fy, 1.7, legC);
      for (const q of [-0.35, 0.45]) { limb(ctx, fx, fy, fx + 3.3, fy + q * 2.6, 1.05, legD); }
    }
    // the tail and the short wings: loose white plumes, blown back at a run
    const blow = run ? 1.5 : 0;
    for (let i = 0; i < 7; i++) { const q = i / 6 - 0.5, w = down ? 0 : Math.sin(t * 4 + i * 1.3 + id) * 0.5; ell(ctx, -8.6 - (0.5 - Math.abs(q)) * 3 - blow, q * 6.4 + w, 2.5, 1.2, white, q * -0.7); }
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const w = down ? 0 : Math.sin(t * 5 + i + s + id) * 0.4; ell(ctx, -1 - i * 1.9 - blow, by + s * (6 - i * 0.35) + w, 2.5, 1.15, white, s * (0.5 - i * 0.12)); }
    // the body: a great loose ball of black feathers
    ctx.beginPath(); const N = 22; for (let i = 0; i <= N * 2; i++) { const a = i * TAU / (N * 2), r = (i & 1 ? 1.06 : 0.95); ctx.lineTo(-1.4 + Math.cos(a) * 7.6 * r, by + Math.sin(a) * 5.8 * r); } ctx.closePath(); FS(ctx, blk);
    ctx.beginPath(); for (let i = 0; i < PL.length; i += 3) { const x = -1.4 + Math.cos(PL[i]) * PL[i + 1] * 6, y = by + Math.sin(PL[i]) * PL[i + 1] * 4.4, l = PL[i + 2]; ctx.moveTo(x + l, y); ctx.quadraticCurveTo(x, y + 0.9, x - l * 1.3, y + 0.2); } faint(ctx, blkL, 0.55, 0.9);
    ctx.beginPath(); ctx.moveTo(4, by); ctx.lineTo(-7.6, by); faint(ctx, blkD, 1, 0.6);
    // a light cloth and girth: it has been in somebody's stable
    ctx.beginPath(); ctx.moveTo(1.8, by - 5.5); ctx.quadraticCurveTo(3, by, 1.8, by + 5.5); ctx.lineTo(-0.4, by + 5.8); ctx.quadraticCurveTo(0.6, by, -0.4, by - 5.8); ctx.closePath(); FS(ctx, P.trim);
    ctx.beginPath(); ctx.moveTo(1.2, by - 4.6); ctx.quadraticCurveTo(2.2, by, 1.2, by + 4.6); faint(ctx, T('#f4dc98'), 0.5, 0.9);
    // the neck and the little head, darting out to peck
    const nod = down ? 0 : Math.sin(t * 9.2 + id) * walk * 1.2, nx = 12.6 + hit * 4.6 - wind * 3 + nod + (run ? 2.2 : 0), ny = down ? 4.5 : S.look * 4 + Math.sin(t * 1.7 + id) * 0.5;
    ctx.beginPath(); ctx.moveTo(4, by); ctx.quadraticCurveTo(8.4, by * 0.5 - ny * 0.4 + (down ? 3 : wind * 1.6), nx, ny); inked(ctx, legC, 2.1);
    ell(ctx, 5, by, 1.8, 2.5, blk);
    ctx.beginPath(); ctx.moveTo(6.8, by * 0.5 - 1.4); ctx.lineTo(6.8, by * 0.5 + 1.4); ink(ctx, white, 1);                                          // a white ring at the root of the neck
    SV(ctx); ctx.translate(nx, ny); RT(ctx, S.look * 0.4);
    poly(ctx, [1.2, -1.2, 4.6, -0.55, 5, 0, 4.6, 0.55, 1.2, 1.2], T(k.beak));
    ell(ctx, 0, 0, 2.2, 1.8, legC);
    ctx.beginPath(); for (let i = 0; i < 5; i++) { ctx.moveTo(-0.6, (i - 2) * 0.55); ctx.lineTo(-2.7, (i - 2) * 1.05); } ink(ctx, blkD, 0.4);
    ctx.beginPath(); ctx.moveTo(1.6, 0); ctx.lineTo(4.4, 0); faint(ctx, legD, 0.4, 0.8);
    eyes(ctx, 0.7, 1.5, 0.75, T('#1a1210'));
    RS(ctx);
  };

  // ================= the Weasel =================
  CUSTOM.weasel = function (ctx, S) {
    const k = S.k, P = S.P, T = S.T, t = S.t, id = S.id, walk = S.walk, down = S.down;
    const hit = jab(S.atk, 0.25), wind = S.wind, coat = P.cloth, dark = P.clothD, cream = P.trim;
    // It bounds, as a weasel does, and never slithers (user, 2026-12-21): the straight back gathers up short and high, the
    // hind feet landing by the fore, then lets go long and low with the forelegs reaching. run: 0 standing, 1 on the move
    const run = down ? 0 : Math.min(1, Math.hypot(walk, S.bounce)), ph = t * 13 + id * 1.7, gather = run * (0.5 + 0.5 * Math.sin(ph)), reach = run * (0.5 - 0.5 * Math.sin(ph));
    const tuck = Math.max(gather, wind * 0.8), len = 1 + reach * 0.1 - tuck * 0.2 + hit * 0.1, fat = 1 - reach * 0.06 + tuck * 0.17;
    const br = down || run ? 0 : Math.sin(t * 2.6 + id) * 0.12, lean = down ? 2 : S.look * 1.1;      // lean: the one bend it has, the neck towards what it looks at
    const X = function (x) { return x * len; }, bend = function (x) { return down ? lean * (x * x / 40 - 0.6) : x > 2 ? lean * (x - 2) * (x - 2) / 55 : 0; };
    ctx.translate(hit * 5 - wind * 2.2, 0);
    // legs: the pairs work together, fore and hind
    for (const s of [-1, 1]) for (const e of [1, -1]) {
      const bx = X(e > 0 ? 4.8 : -5.2), off = s * run * 0.5;
      const fx = bx + (down ? e * 1.8 : e > 0 ? 1.1 + reach * 3.6 - gather * 2 + hit * 2.6 + off : 0.4 + gather * 3.4 - reach * 3.2 + off);
      const fy = bend(bx) + s * (down ? 5 : e > 0 ? 4.1 - reach * 0.7 - hit : 4.9 + gather * 0.7 - reach * 0.8);
      limb(ctx, bx, bend(bx) + s * 1.8, fx, fy, 1.7, dark); ell(ctx, fx + 0.6, fy, 1.25, 0.95, dark);
    }
    // the tail: carried straight behind, lifting with each bound, its tip a black brush
    const tx = X(-7.6), sway = down ? 1.6 : Math.sin(t * (run ? 6.5 : 1.8) + id) * 0.8, tl = 6.4 + reach * 1 - gather * 1.4;
    ctx.beginPath(); ctx.moveTo(tx, bend(-7.6)); ctx.quadraticCurveTo(tx - tl * 0.5, bend(-7.6), tx - tl, bend(-7.6) + sway); inked(ctx, coat, 1.7);
    ctx.beginPath(); ctx.moveTo(tx - tl + 0.7, bend(-7.6) + sway * 0.9); ctx.quadraticCurveTo(tx - tl - 1, bend(-7.6) + sway * 1.2 - 2.6, tx - tl - 4.2, bend(-7.6) + sway * 1.5); ctx.quadraticCurveTo(tx - tl - 1, bend(-7.6) + sway * 1.2 + 2.6, tx - tl + 0.7, bend(-7.6) + sway * 0.9); ctx.closePath(); FS(ctx, T(k.tip));
    // the body: haunches, a nipped waist, shoulders, a neck
    const B = [[9.2, 1.6], [7, 1.95], [4.6, 2.85], [1.6, 2.3], [-1.6, 2.2], [-4.4, 3.4], [-6.8, 3], [-8.4, 1.5]], w = function (q) { return q[1] * (q[0] > 6 ? 1 : fat) + br; };
    const side = function (s) { const p = []; for (const q of B) p.push([X(q[0]), bend(q[0]) + s * w(q)]); return p; }, up = side(-1), lo = side(1).reverse();
    const flow = function (p) { for (let i = 1; i < p.length - 1; i++) ctx.quadraticCurveTo(p[i][0], p[i][1], (p[i][0] + p[i + 1][0]) / 2, (p[i][1] + p[i + 1][1]) / 2); ctx.lineTo(p[p.length - 1][0], p[p.length - 1][1]); };
    ctx.beginPath(); ctx.moveTo(up[0][0], up[0][1]); flow(up); ctx.quadraticCurveTo(X(-9.2), bend(-9), lo[0][0], lo[0][1]); flow(lo); ctx.closePath(); FS(ctx, coat);
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(X(-4.7), bend(-4.7) + s * 1.75 * fat, 2.4 * len, 1.2 * fat, s * 0.2, 0, TAU); shade(ctx, dark, 0.4); ctx.beginPath(); ctx.ellipse(X(4.4), bend(4.4) + s * 1.55 * fat, 1.7 * len, 0.9 * fat, -s * 0.2, 0, TAU); shade(ctx, dark, 0.32); }      // thighs and shoulders
    ctx.beginPath(); ctx.ellipse(X(-0.6 - tuck), 0, 3.6 * len, 1.15 * fat + tuck * 0.5, 0, 0, TAU); shade(ctx, P.clothL, 0.35 + tuck * 0.4);      // the light on the back, brighter as it arches
    SV(ctx); ctx.translate(X(9.9) + hit * 1.2 + reach * 0.4, bend(9.6)); RT(ctx, down ? 0.5 : S.look * 0.6); ctx.scale(1.2, 1.2);
    for (const s of [-1, 1]) { ell(ctx, -1.3, s * 2.1, 1.05, 1, dark); ell(ctx, -1.2, s * 2.1, 0.5, 0.5, T('#d8a088')); }
    const g = S.atk >= 0 ? Math.sin(Math.min(1, S.atk * 1.7) * Math.PI) : 0;
    if (g > 0.1) { ell(ctx, 3.4, 0, 1.6, 1.3 + g * 0.3, T('#8a2428')); poly(ctx, [4.2, -1, 5, -0.5, 4.2, -0.2], T('#fffbe8')); poly(ctx, [4.2, 1, 5, 0.5, 4.2, 0.2], T('#fffbe8')); }
    ctx.beginPath(); ctx.moveTo(-2.1, 0); ctx.quadraticCurveTo(-1.6, -2.5, 1, -2); ctx.quadraticCurveTo(3.2, -1.3, 4, -0.5); ctx.lineTo(4, 0.5); ctx.quadraticCurveTo(3.2, 1.3, 1, 2); ctx.quadraticCurveTo(-1.6, 2.5, -2.1, 0); ctx.closePath(); FS(ctx, coat);
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(3.8, s * 0.7); ctx.quadraticCurveTo(1.6, s * 1.4, 0, s * 2.1); ctx.quadraticCurveTo(2, s * 2, 3.8, s * 0.7); ctx.fillStyle = cream; ctx.fill(); }
    dots(ctx, [4, 0], 0.62, T('#241414')); eyes(ctx, 1.7, 1.15, 0.46, T('#0c0808'));
    ctx.beginPath(); for (const s of [-1, 1]) for (const q of [0.4, 1]) { ctx.moveTo(3.1, s * 0.8); ctx.lineTo(3.5 - q, s * (2.6 + q * 0.4)); } faint(ctx, cream, 0.22, 0.7);
    RS(ctx);
  };

  // ================= the Young Bull =================
  CUSTOM.youngbull = function (ctx, S) {
    const k = S.k, P = S.P, T = S.T, t = S.t, id = S.id, walk = S.walk, down = S.down, u = S.u;
    const run = !down && !!u.charge, hit = jab(S.atk, 0.32), wind = S.wind;
    const coat = P.cloth, dark = P.clothD, lite = P.clothL, hoof = T(k.hoof), horn = T(k.horn), rope = P.trim;
    const by = walk * 0.35;
    ctx.translate(hit * 3.6 - wind * 2, 0);
    for (const s of [-1, 1]) for (const e of [1, -1]) {
      const bx = e > 0 ? 5 : -5.4, paw = e > 0 && s === (id & 1 ? 1 : -1) && wind > 0.1 ? Math.sin(t * 13) * 1.9 * wind : 0;      // it paws the ground before it goes
      const sw = down ? -e * 1.6 : (run ? Math.sin(t * 24 + (s * e > 0 ? 0 : Math.PI)) * 4 : walk * s * e * 3) + paw, fx = bx + e * 0.9 + sw, fy = s * (down ? 7 : 5.7);
      limb(ctx, bx, s * 3.2, fx, fy, 2.3, dark); ell(ctx, fx + 0.6, fy, 1.4, 1.15, hoof);
    }
    { const w1 = down ? 1 : Math.sin(t * 4 + id) * 2, w2 = down ? 2 : Math.sin(t * 4 + id - 1) * 3.4; ctx.beginPath(); ctx.moveTo(-8.4, by); ctx.quadraticCurveTo(-11, by + w1, -12.8, by + w2); inked(ctx, coat, 0.9); ell(ctx, -13.6, by + w2, 1.5, 0.9, T(k.mane)); }
    trunk(ctx, 9, 5.9, 4.7, 4.6, by, coat);
    ctx.beginPath(); ctx.ellipse(3.6, by, 4, 4.3, 0, 0, TAU); shade(ctx, dark, 0.6);                      // the hump of the shoulders
    ctx.beginPath(); ctx.moveTo(1, by); ctx.lineTo(-7.8, by); faint(ctx, dark, 1.2, 0.6);
    ctx.beginPath(); ctx.ellipse(-4.4, by - 2.4, 2.2, 1.1, -0.2, 0, TAU); shade(ctx, lite, 0.6);
    // a rope about the neck, its frayed end trailing: it broke loose
    ctx.beginPath(); ctx.moveTo(6.9, by - 4.4); ctx.quadraticCurveTo(8.1, by, 6.9, by + 4.4); inked(ctx, rope, 1.3);
    { const w = down ? 1 : Math.sin(t * 6 + id) * 1.2; ctx.beginPath(); ctx.moveTo(6.6, by + 4); ctx.quadraticCurveTo(3.4, by + 6.6 + w, 0, by + 6.4 + w); inked(ctx, rope, 0.9); }
    SV(ctx); ctx.translate(10.2 + hit * 1.2 + wind * 0.4 - (run ? 0.6 : 0), by * 0.4); RT(ctx, down ? 0.45 : S.look * 0.35 + hit * 0.22 * (id & 1 ? 1 : -1));
    for (const s of [-1, 1]) ell(ctx, -1, s * 4, 1.8, 0.9, dark, s * 1.1);
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(-0.7, s * 1.9); ctx.quadraticCurveTo(0.4, s * 6, 5.4, s * 5.2); ctx.quadraticCurveTo(2.4, s * 4.4, 1.5, s * 1.9); ctx.closePath(); FS(ctx, horn); ctx.beginPath(); ctx.moveTo(3, s * 5.1); ctx.lineTo(5.1, s * 5.15); ink(ctx, T('#3a2c22'), 0.8); }
    ctx.beginPath(); ctx.moveTo(-2, -2.9); ctx.quadraticCurveTo(2.2, -3.1, 4.6, -1.7); ctx.quadraticCurveTo(5.8, 0, 4.6, 1.7); ctx.quadraticCurveTo(2.2, 3.1, -2, 2.9); ctx.closePath(); FS(ctx, coat);
    ell(ctx, 4.8, 0, 1.3, 1.9, T(k.snout)); dots(ctx, [5.5, -0.8, 5.5, 0.8], 0.34, T('#2a1414'));
    ctx.beginPath(); ctx.arc(6.2, 0, 1, -1.9, 1.9); ink(ctx, T('#e0b850'), 0.5);                                                                    // a ring in the nose
    ctx.beginPath(); for (let i = 0; i < 6; i++) { const q = (i - 2.5) * 0.62; ctx.moveTo(-1.6, q); ctx.lineTo(1.3 - Math.abs(q) * 0.3, q * 1.05); } ink(ctx, T(k.mane), 0.85);      // the curls between the horns
    eyes(ctx, 2.6, 2.2, 0.52, T('#140808'));
    RS(ctx);
    if (!down && (wind > 0.4 || run)) { const q = (t * 1.6 + id * 0.3) % 1; for (const s of [-1, 1]) { ctx.beginPath(); ctx.arc(16.5 + q * 3.4, s * (1.4 + q * 2), 0.7 + q * 1.3, 0, TAU); shade(ctx, T('#ffffff'), 0.4 * (1 - q)); } }      // its breath
  };

  // ================= the Porcupine =================
  // long quills in rows from the rump forward, banded dark and pale: [where the row stands, how many, how long]. They lie
  // back over it on the road, stand up and spread as it makes ready, and clap down as it lets some fly
  const PQ = [[-5, 5, 9.4], [-2.8, 6, 9.4], [-0.4, 5, 8.2], [2, 4, 6]], PB = [];
  function spines(ctx, flare, t, id, by, dark, pale, still) {
    for (let r = 0; r < PQ.length; r++) {
      const q = PQ[r], n = q[1]; let m = 0;
      for (let j = 0; j < n; j++) {
        const u = j - (n - 1) / 2, a = u * (0.34 + flare * 0.24) + (rnd(r * 5 + j * 3) - 0.5) * 0.16 + (still ? 0 : Math.sin(t * 2.7 + j * 1.7 + r + id) * 0.035);
        PB[m++] = q[0] + rnd(r * 3 + j * 5) * 0.8; PB[m++] = by + u * 1.45; PB[m++] = -Math.cos(a); PB[m++] = Math.sin(a); PB[m++] = (q[2] - Math.abs(u) * 0.35 + rnd(r * 7 + j) * 1.6) * (1 - flare * 0.12);
      }
      ctx.beginPath();
      for (let i = 0; i < m; i += 5) { const x = PB[i], y = PB[i + 1], dx = PB[i + 2], dy = PB[i + 3], l = PB[i + 4], w = 0.85; ctx.moveTo(x - dy * w, y + dx * w); ctx.lineTo(x + dx * l * 0.55 - dy * w, y + dy * l * 0.55 + dx * w); ctx.lineTo(x + dx * l, y + dy * l); ctx.lineTo(x + dx * l * 0.55 + dy * w, y + dy * l * 0.55 - dx * w); ctx.lineTo(x + dy * w, y - dx * w); }
      FS(ctx, pale);
      ctx.beginPath();
      for (let i = 0; i < m; i += 5) { const x = PB[i], y = PB[i + 1], dx = PB[i + 2], dy = PB[i + 3], l = PB[i + 4]; ctx.moveTo(x + dx * l * 0.04, y + dy * l * 0.04); ctx.lineTo(x + dx * l * 0.2, y + dy * l * 0.2); ctx.moveTo(x + dx * l * 0.44, y + dy * l * 0.44); ctx.lineTo(x + dx * l * 0.64, y + dy * l * 0.64); }
      ink(ctx, dark, 1.35);
    }
  }
  CUSTOM.porcupine = function (ctx, S) {
    const k = S.k, P = S.P, T = S.T, t = S.t, id = S.id, walk = S.walk, down = S.down;
    const hit = jab(S.atk, 0.22), wind = S.wind, by = walk * 0.4;
    const flare = down ? -0.35 : Math.max(0, wind * 0.9 - hit * 0.6) + S.breathe * 0.12;
    const hide = P.cloth, dark = P.clothD, lite = P.clothL, claw = T(k.claw);
    ctx.translate(wind * -0.8 + hit * 1.5, 0);
    for (const s of [-1, 1]) for (const e of [1, -1]) {                    // short legs, broad paws with long claws
      const bx = e > 0 ? 4 : -4.2, sw = down ? -e * 1.4 : walk * s * e * 2, fx = bx + e * 0.9 + sw, fy = s * (down ? 6.2 : 5.4);
      limb(ctx, bx, s * 3, fx, fy, 2, dark);
      for (const q of [-0.6, 0, 0.6]) limb(ctx, fx + 0.6, fy + q, fx + 2.1, fy + q * 1.5, 0.5, claw);
      ell(ctx, fx + 0.3, fy, 1.35, 1.15, dark);
    }
    trunk(ctx, 7, 4.5, 5, 5.2, by, hide);
    spines(ctx, flare, t, id, by, T(k.quill), P.trim, down);
    SV(ctx); ctx.translate(7.2 + hit * 0.8, by * 0.5); RT(ctx, down ? 0.4 : S.look * 0.4);
    for (const s of [-1, 1]) ell(ctx, -0.6, s * 2.7, 0.95, 0.85, dark);                                                                       // small round ears
    ctx.beginPath(); ctx.moveTo(-2, -2.9); ctx.quadraticCurveTo(2, -3.1, 4, -1.7); ctx.quadraticCurveTo(5.2, 0, 4, 1.7); ctx.quadraticCurveTo(2, 3.1, -2, 2.9); ctx.closePath(); FS(ctx, hide);
    ell(ctx, 3.4, 0, 1.6, 1.75, lite); ell(ctx, 4.7, 0, 0.7, 0.95, T(k.nose));                                                                  // a blunt pale muzzle
    ctx.beginPath(); for (let i = 0; i < 7; i++) { const q = (i - 3) * 0.72; ctx.moveTo(0.9 - Math.abs(q) * 0.25, q * 0.8); ctx.lineTo(-3.4 + Math.abs(q) * 0.3, q * 1.5); } ink(ctx, P.trim, 0.5);      // the pale crest between the ears
    ctx.beginPath(); for (const s of [-1, 1]) for (const q of [0.2, 0.6]) { ctx.moveTo(3.7, s * 1.2); ctx.lineTo(3.9 - q * 2.4, s * (4 + q)); } faint(ctx, P.trim, 0.3, 0.8);                               // whiskers
    eyes(ctx, 2, 1.95, 0.5, T('#0c0808'));
    RS(ctx);
  };

  Object.assign(KITS, {
    fowler: { cloth: '#a05a30', trim: '#e8d09a', armor: 'leather', head: 'cap', hair: '#5a3a22', beard: 1, weapon: 'bow', back: 'quiver', birds: 1 },
    porcupine: { custom: 'porcupine', fit: 0.94, cloth: '#7a6450', trim: '#f4ead0', quill: '#4a382c', claw: '#d8ccb0', nose: '#1e1616' },
    goat: { custom: 'goat', fit: 0.92, cloth: '#e2dccc', trim: '#8a6a44', horn: '#8a7456', hoof: '#2e2620' },
    crow: { custom: 'crow', fit: 1.02, cloth: '#2c2f3e', trim: '#c8a468', sheen: '#5a6aa0', beak: '#4a4c56', eye: '#e8e4d8', cord: '#c23a30', brass: '#e0b850' },
    ostrich: { custom: 'ostrich', fit: 0.86, cloth: '#2e2a30', trim: '#b03a30', plume: '#f2ece0', skin: '#d89a8a', beak: '#e0b070' },
    weasel: { custom: 'weasel', fit: 0.98, cloth: '#a4603a', trim: '#f0e2c4', tip: '#221a1a' },
    youngbull: { custom: 'youngbull', fit: 0.88, cloth: '#6e3e2a', trim: '#c8b080', horn: '#e4d8bc', hoof: '#241c18', mane: '#3a2018', snout: '#b88a7c' },
    pikeman: { cloth: '#5a7088', trim: '#d8c07a', armor: 'leather', head: 'kettle', weapon: 'spear', pike: 1 },
    woodcutter: { cloth: '#a83e30', trim: '#2e2620', armor: 'tunic', head: 'hair', hair: '#7a3e1e', beard: 1, weapon: 'axe2', oneBit: 1, build: 1.06 },
    miner: { cloth: '#7a6a4a', trim: '#d8b050', armor: 'leather', head: 'kettle', weapon: 'pick', back: 'pack', beard: 1 },
    cutthroat: { cloth: '#6e2a34', trim: '#c8a070', armor: 'sash', head: 'topknot', hair: '#1c1618', weapon: 'daggers' },
    javelinman: { cloth: '#4a72a0', trim: '#e8dcb0', armor: 'tunic', head: 'hair', hair: '#c89a50', weapon: 'javelin', back: 'quiver' },
    sparkadept: { cloth: '#3e62b0', trim: '#e8e0a0', armor: 'robe', head: 'wild', hair: '#d8e4f8', weapon: 'staff', top: 'spark', glow: '#9fc4ff' },
    firepot: { cloth: '#8a4a2a', trim: '#e8b060', armor: 'leather', head: 'bald', beard: 1, hair: '#4a3a30', weapon: 'bomb', pot: 1, back: 'pack' },
    campcook: { cloth: '#e0d4bc', trim: '#a84a34', armor: 'tunic', head: 'cap', weapon: 'ladle', back: 'pack', build: 1.12 },
  });
})(typeof window !== 'undefined' ? window : globalThis);
