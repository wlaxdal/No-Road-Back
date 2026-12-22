// NO ROAD BACK - the fourth calling, the casters: their figures on the field and their calling tokens. The rain cloud,
// the green slime, the blood mosquito, the living grimoire, the fire manta and the kraken. Same space as js/figures.js:
// body radius 10, facing +x, +y on the right. Their tokens follow, drawn as js/sumart3.js draws: a raindrop of storm
// glass, the boot the slime spat back, a mosquito in amber, a page torn out under its seal, a ray of black glass with
// fire in its cracks, and an anchor something took hold of.
(function (root) {
  'use strict';
  const G = root.G;
  if (!G || !G.Fig || !G.Fig.lib) return;
  const CUSTOM = G.Fig.CUSTOM, KITS = G.Fig.KITS, lib = G.Fig.lib;
  const TAU = lib.TAU, PI = Math.PI, OUT = lib.OUT, lerp = lib.lerp, easeOut = lib.easeOut, smooth = lib.smooth;
  const ell = lib.ell, poly = lib.poly, glow = lib.glow, FS = lib.FS, SV = lib.SV, RS = lib.RS, RT = lib.RT;
  const sin = Math.sin, cos = Math.cos, abs = Math.abs;
  const SUNA = Math.atan2(-0.78, -0.62);                              // where the sun stands on the screen (js/figures.js lights from there)

  // ---------------- brushes ----------------
  function pen(ctx) { ctx.strokeStyle = OUT; ctx.lineWidth = lib.pw(); }
  function ink(ctx, col, w) { ctx.strokeStyle = col; ctx.lineWidth = w; ctx.stroke(); pen(ctx); }                 // stroke the path, put the pen back
  function inked(ctx, col, w) { ctx.strokeStyle = lib.inkOf(col); ctx.lineWidth = w + 1.3 * lib.pk(); ctx.stroke(); ink(ctx, col, w); }  // the same with a dark edge
  function faint(ctx, col, w, a) { const A = lib.alpha(); ctx.globalAlpha = Math.max(0, Math.min(1, a)) * A; ink(ctx, col, w); ctx.globalAlpha = A; }
  function wash(ctx, col, a) { const A = lib.alpha(); ctx.globalAlpha = Math.max(0, Math.min(1, a)) * A; ctx.fillStyle = col; ctx.fill(); ctx.globalAlpha = A; }      // a see-through fill
  function jab(a, k) { return a < 0 ? 0 : a < k ? easeOut(a / k) : 1 - smooth((a - k) / (1 - k)); }            // a strike: out fast, home slowly
  function rnd(n) { const h = sin(n * 12.9898 + 78.233) * 43758.5453; return h - Math.floor(h); }
  function qx(a, b, c, q) { const m = 1 - q; return m * m * a + 2 * m * q * b + q * q * c; }                     // a point along a curve
  function ring(ctx, x, y, r, col, w, a) { if (a <= 0.01) return; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); faint(ctx, col, w, a); }
  function bolt(ctx, x0, y0, x1, y1, seed, col, w, halo) {           // a jagged spark
    const dx = x1 - x0, dy = y1 - y0, len = Math.sqrt(dx * dx + dy * dy) || 1, nx = -dy / len, ny = dx / len;
    ctx.beginPath(); ctx.moveTo(x0, y0);
    for (let i = 1; i < 4; i++) { const j = (rnd(seed * 3.7 + i * 1.31) - 0.5) * len * 0.45; ctx.lineTo(x0 + dx * i / 4 + nx * j, y0 + dy * i / 4 + ny * j); }
    ctx.lineTo(x1, y1);
    if (halo) faint(ctx, halo, w * 3, 0.45);
    ink(ctx, col, w);
  }
  function leaf(ctx, x0, y0, x1, y1, w, bend) {                       // the path of a fin or a petal from root to tip
    const dx = x1 - x0, dy = y1 - y0, len = Math.sqrt(dx * dx + dy * dy) || 1, nx = -dy / len, ny = dx / len, mx = x0 + dx * 0.45 + nx * (bend || 0), my = y0 + dy * 0.45 + ny * (bend || 0);
    ctx.moveTo(x0, y0); ctx.quadraticCurveTo(mx + nx * w, my + ny * w, x1, y1); ctx.quadraticCurveTo(mx - nx * w, my - ny * w, x0, y0);
  }
  // a tapering body along a spine (point 0 at the front): one closed path with rounded ends
  function spine(n) { return { n: 0, x: new Float64Array(n), y: new Float64Array(n), w: new Float64Array(n) }; }
  const AX = new Float64Array(32), AY = new Float64Array(32), BX = new Float64Array(32), BY = new Float64Array(32);
  function ribbon(ctx, q, fill, noStroke, wk) {
    const n = q.n, X = q.x, Y = q.y, W = q.w, m = wk || 1, e = n - 1;
    for (let i = 0; i < n; i++) {
      const a = i > 0 ? i - 1 : 0, b = i < e ? i + 1 : e;
      let dx = X[a] - X[b], dy = Y[a] - Y[b]; const d = Math.sqrt(dx * dx + dy * dy) || 1; dx /= d; dy /= d;
      const w = W[i] * m;
      AX[i] = X[i] - dy * w; AY[i] = Y[i] + dx * w; BX[i] = X[i] + dy * w; BY[i] = Y[i] - dx * w;
    }
    ctx.beginPath(); ctx.moveTo(AX[0], AY[0]);
    for (let i = 1; i < e; i++) ctx.quadraticCurveTo(AX[i], AY[i], (AX[i] + AX[i + 1]) / 2, (AY[i] + AY[i + 1]) / 2);
    ctx.lineTo(AX[e], AY[e]);
    let ex = X[e] - X[e - 1], ey = Y[e] - Y[e - 1], d = Math.sqrt(ex * ex + ey * ey) || 1;
    ctx.quadraticCurveTo(X[e] + ex / d * W[e] * m * 2, Y[e] + ey / d * W[e] * m * 2, BX[e], BY[e]);
    for (let i = e - 1; i > 0; i--) ctx.quadraticCurveTo(BX[i], BY[i], (BX[i] + BX[i - 1]) / 2, (BY[i] + BY[i - 1]) / 2);
    ctx.lineTo(BX[0], BY[0]);
    ex = X[0] - X[1]; ey = Y[0] - Y[1]; d = Math.sqrt(ex * ex + ey * ey) || 1;
    ctx.quadraticCurveTo(X[0] + ex / d * W[0] * m * 2, Y[0] + ey / d * W[0] * m * 2, AX[0], AY[0]);
    ctx.closePath(); if (noStroke) { ctx.fillStyle = fill; ctx.fill(); } else FS(ctx, fill);
  }
  let FX = 1, FY = 0;                                                 // the way a spine points at one of its points; its right is (-FY, FX)
  function dirAt(q, i) {
    const a = i > 0 ? i - 1 : 0, b = i < q.n - 1 ? i + 1 : q.n - 1;
    const dx = q.x[a] - q.x[b], dy = q.y[a] - q.y[b], d = Math.sqrt(dx * dx + dy * dy) || 1; FX = dx / d; FY = dy / d;
  }
  // how far the figure is turned on the screen: what keeps to the screen (a cloud's belly, falling rain, a wet shine) turns back by it
  function turnOf(ctx, S) {
    const m = ctx.getTransform ? ctx.getTransform() : null;
    return m && (m.a || m.b) ? Math.atan2(m.b, m.a) : (S.u && S.u.face) || 0;
  }

  // ================= the rain cloud =================
  // a small grey cloud in a temper: bumps on top, a flat dark belly, a scowl on the side it is going, and always a little
  // rain falling out of it. It keeps to the screen as the standing stone does (a cloud has a top and a belly, and rain
  // falls down); only its face turns, to whoever it is following. Lightning flickers in it when it means it.
  const CB = [-6.1, 0.3, 2.9, -2.7, -2.0, 3.8, 1.7, -2.9, 4.1, 5.8, -0.4, 3.1];      // its bumps: x, y, r
  function cloudPath(ctx, ox, oy, sx, sy, t, id) {
    ctx.beginPath();
    for (let i = 0; i < CB.length; i += 3) {
      const r = CB[i + 2] * (1 + 0.035 * sin(t * 2.1 + i * 1.9 + id)), x = ox + CB[i] * sx, y = oy + CB[i + 1] * sy;
      ctx.moveTo(x + r * sx, y); ctx.ellipse(x, y, r * sx, r * sy, 0, 0, TAU);
    }
    // the flat belly: a long rounded bar under the bumps (all of it wound the same way, so the fill is their union)
    const x0 = ox - 8.6 * sx, x1 = ox + 8.8 * sx, y0 = oy - 0.4 * sy, y1 = oy + 3.6 * sy, q = 2.2 * sy;
    ctx.moveTo(x0 + q, y0); ctx.lineTo(x1 - q, y0); ctx.quadraticCurveTo(x1, y0, x1, y0 + q); ctx.lineTo(x1, y1 - q); ctx.quadraticCurveTo(x1, y1, x1 - q, y1);
    ctx.lineTo(x0 + q, y1); ctx.quadraticCurveTo(x0, y1, x0, y1 - q); ctx.lineTo(x0, y0 + q); ctx.quadraticCurveTo(x0, y0, x0 + q, y0); ctx.closePath();
  }
  function cloudBody(ctx, ox, oy, sx, sy, t, id, body, top, belly, white, dk, storm) {
    cloudPath(ctx, ox, oy, sx, sy, t, id);
    ctx.strokeStyle = lib.inkOf(body); ctx.lineWidth = lib.pw() * 2.4; ctx.stroke();      // stroked all round, then filled: only the outline is left
    ctx.fillStyle = body; ctx.fill(); pen(ctx);
    ctx.save(); ctx.clip();
    ctx.beginPath(); ctx.ellipse(ox + 0.3 * sx, oy + 4.5 * sy, 10.8 * sx, 3.5 * sy, 0, 0, TAU); wash(ctx, belly, 0.8);       // the dark flat belly
    ctx.beginPath(); ctx.ellipse(ox + 0.3 * sx, oy + 4 * sy, 9.8 * sx, 1.1 * sy, 0, 0, TAU); wash(ctx, belly, 0.6);
    for (let i = 0; i < CB.length; i += 3) {                          // the light on the tops of the bumps
      const x = ox + CB[i] * sx, y = oy + CB[i + 1] * sy, r = CB[i + 2];
      ctx.beginPath(); ctx.ellipse(x - r * 0.16 * sx, y - r * 0.2 * sy, r * 0.8 * sx, r * 0.66 * sy, 0, 0, TAU); wash(ctx, top, 0.55);
      ctx.beginPath(); ctx.ellipse(x - r * 0.34 * sx, y - r * 0.5 * sy, r * 0.3 * sx, r * 0.15 * sy, -0.25, 0, TAU); wash(ctx, white, 0.3);
    }
    ctx.beginPath();                                                  // the creases where the big bumps sit on the rest
    for (const i of [3, 6]) { const x = ox + CB[i] * sx, y = oy + CB[i + 1] * sy, r = CB[i + 2]; ctx.moveTo(x + cos(0.55) * r * sx, y + sin(0.55) * r * sy); ctx.ellipse(x, y, r * sx, r * sy, 0, 0.55, PI - 0.55); }
    faint(ctx, belly, 0.5, 0.75);
    if (storm > 0.01) { const A = lib.alpha(); ctx.globalAlpha = A * storm; ctx.fillStyle = dk; ctx.fillRect(ox - 14, oy - 12, 28, 20); ctx.globalAlpha = A; }
    ctx.restore();
  }
  CUSTOM.raincloud = function (ctx, S) {
    const k = S.k, P = S.P, T = S.T, t = S.t, id = S.id, down = S.down;
    const atk = down ? -1 : S.atk, blow = jab(atk, 0.22), wind = down ? 0 : S.wind, cast = down ? 0 : S.cast, cs = smooth(cast);
    const body = P.cloth, top = T(k.top), belly = T(k.belly), storm = T(k.storm), rain = T(k.rain), white = T('#f4f6fa'), dark = T(k.eye), glo = T(k.glow), hot = T(k.bolt);
    const rot = turnOf(ctx, S); RT(ctx, -rot);                         // to the screen: +x is its right, +y down it
    const fx = cos(rot), fy = sin(rot), going = !down && (S.walk !== 0 || S.bounce !== 0);
    if (down) {
      // ---- spent: a flat grey mist lying in its own puddle, its eyes shut, still sulking
      ctx.beginPath(); ctx.ellipse(0.6, 3.6, 11.4, 3.8, 0, 0, TAU); wash(ctx, T('#54708c'), 0.5);
      ctx.beginPath(); ctx.ellipse(-3, 3.2, 4.6, 1.1, -0.05, 0, TAU); wash(ctx, T('#d4e6f6'), 0.25);
      cloudBody(ctx, 0, 1.6, 1.12, 0.52, 0, id, body, top, belly, white, storm, 0);
      ctx.beginPath();
      for (const s of [-1, 1]) { const ex = s * 1.9 - 0.4, ey = 0.9; ctx.moveTo(ex - 0.8, ey); ctx.quadraticCurveTo(ex, ey + 0.55, ex + 0.8, ey); ctx.moveTo(ex + s * 0.9, ey - 0.75); ctx.lineTo(ex - s * 0.7, ey - 0.4); }
      ink(ctx, dark, 0.45);
      ctx.beginPath(); ctx.moveTo(-1.2, 2.3); ctx.quadraticCurveTo(-0.8, 2.0, -0.4, 2.3); ctx.quadraticCurveTo(0, 2.6, 0.4, 2.3); ink(ctx, dark, 0.36);
      return;
    }
    const bob = sin(t * 1.7 + id) * 0.45, push = blow * 1.4 - wind * 0.8;
    ctx.translate(fx * push, fy * push * 0.6 + bob - 1);
    // ---- the rain: always a little of it, a downpour when it casts; slanting back from the way it goes
    const nR = cast > 0.05 ? 13 : 8, D = 7.2, slant = -fx * (going ? 1 : 0.35);
    ctx.beginPath();
    for (let i = 0; i < nR; i++) {                                    // each drop falls, then splashes where it lands
      const ph = (t * (1.4 + rnd(i * 3.1 + id) * 0.5) + rnd(i * 7.7 + id)) % 1;
      if (ph >= 0.8) continue;
      const q = ph / 0.8, x = -7.4 + 14.8 * rnd(i * 1.37 + id * 0.3) + q * slant * 2, y = 3.4 + q * D;
      ctx.moveTo(x - slant * 0.45, Math.max(3.4, y - 1.7)); ctx.lineTo(x, y);
    }
    faint(ctx, rain, 0.42, 0.8);
    for (let i = 0; i < nR; i++) {
      const ph = (t * (1.4 + rnd(i * 3.1 + id) * 0.5) + rnd(i * 7.7 + id)) % 1;
      if (ph < 0.8) continue;
      const q = (ph - 0.8) / 0.2, x = -7.4 + 14.8 * rnd(i * 1.37 + id * 0.3) + slant * 2, r = 0.3 + q * 0.9;
      ctx.beginPath(); ctx.ellipse(x, 3.4 + D, r, r * 0.4, 0, 0, TAU); faint(ctx, rain, 0.26, 0.7 * (1 - q));
    }
    // ---- the cloud, swelling to blow and darkening to cast
    const sw = wind * 0.07 - blow * 0.03 + cs * 0.05, sx = 1 + sw, sy = 1 + sw * 1.2;
    cloudBody(ctx, 0, 0, sx, sy, t, id, body, top, belly, white, storm, cs * 0.5);
    // ---- lightning flickering in it when it casts, and a little thunder let fall
    if (cast > 0.04) {
      const q = Math.floor(t * 12 + id * 3), on = rnd(q * 1.31 + id) > 0.35, fl = cs * (on ? 1 : 0.3);
      cloudPath(ctx, 0, 0, sx, sy, t, id); ctx.save(); ctx.clip();
      const bx = -4 + rnd(q * 2.3) * 8, by = -2.8 + rnd(q * 3.7) * 2.6;
      glow(ctx, bx, by, 5.4, glo, 0.65 * fl);
      if (on) bolt(ctx, bx - 2, by - 1.8, bx + 1.6, by + 2.4, q, hot, 0.5, glo);
      ctx.restore();
      if (on) { const gx = (1.5 + rnd(q * 5.1) * 3) * (fx >= 0 ? 1 : -1); bolt(ctx, gx * 0.4, 3.4, gx, 10.6, q + 9, hot, 0.65, glo); glow(ctx, gx, 10.6, 2.6, glo, 0.55 * cs); }
    }
    // ---- the face, on the side it is going: a scowl under a heavy brow
    const sq = 1 - abs(fx) * 0.2, look = S.look || 0, fcx = fx * 2.6 + look * 0.7, fcy = 0.5 + fy * 0.8;
    const gap = 1.8 * sq, fury = Math.max(cs, wind * 0.7, blow * 0.6);
    for (const s of [-1, 1]) {
      const r = 0.95 * (1 + 0.12 * s * fx), ex = fcx + s * gap, ey = fcy - 0.3;
      ctx.beginPath(); ctx.ellipse(ex, ey, r * sq, r * 1.1, 0, 0, TAU); ctx.fillStyle = white; ctx.fill();
      ctx.save(); ctx.clip();
      ctx.fillStyle = dark; ctx.beginPath(); ctx.arc(ex + fx * 0.34 + look * 0.2, ey + 0.3 + fy * 0.2, 0.55 * r, 0, TAU); ctx.fill();
      const xo = ex + s * r * 1.3, xi = ex - s * r * 1.3, yo = ey - r * 0.55 + fury * 0.15, yi = ey + 0.05 + fury * 0.3;
      ctx.beginPath(); ctx.moveTo(xo, ey - r * 1.6); ctx.lineTo(xi, ey - r * 1.6); ctx.lineTo(xi, yi); ctx.lineTo(xo, yo); ctx.closePath(); ctx.fillStyle = body; ctx.fill();
      ctx.restore();
      ctx.beginPath(); ctx.ellipse(ex, ey, r * sq, r * 1.1, 0, 0, TAU); ctx.strokeStyle = lib.inkOf(body); ctx.lineWidth = 0.35 * lib.pk(); ctx.stroke(); pen(ctx);
      ctx.beginPath(); ctx.moveTo(xo + s * 0.1, yo - 0.3); ctx.lineTo(xi - s * 0.15, yi - 0.25); ink(ctx, dark, 0.62);
    }
    const my = fcy + 1.75;
    if (blow > 0.05 || wind > 0.1) {                                  // lips pursed, then blowing
      const o = 0.32 + Math.max(blow * 0.5, wind * 0.12);
      ctx.beginPath(); ctx.ellipse(fcx + fx * 0.3, my - 0.15, o * 0.9, o, 0, 0, TAU); ctx.fillStyle = dark; ctx.fill();
      if (wind > 0.1) for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(fcx + s * gap * 1.2, my - 0.35, 0.95 * wind, 0.75 * wind, 0, 0, TAU); wash(ctx, top, 0.8 * wind); }
    } else if (cs > 0.25) {                                           // teeth set
      ctx.beginPath(); ctx.rect(fcx - 1, my - 0.45, 2, 0.9); ctx.fillStyle = white; ctx.fill(); ink(ctx, dark, 0.3);
      ctx.beginPath(); ctx.moveTo(fcx - 1, my); for (let i = 1; i <= 4; i++) ctx.lineTo(fcx - 1 + i * 0.5, my + (i & 1 ? -0.4 : 0.4)); ink(ctx, dark, 0.22);
    } else { ctx.beginPath(); ctx.arc(fcx, my + 0.75, 0.95, -PI * 0.82, -PI * 0.18); ink(ctx, dark, 0.45); }       // the sulk
    // ---- the blow: a gust of sleet out of its mouth, the way it is going
    if (atk >= 0 && atk < 0.7) {
      const a = 1 - atk / 0.7, d0 = 1.8, d1 = d0 + easeOut(Math.min(1, atk * 2.2)) * 11, px = -fy, py = fx, mx = fcx + fx * 0.6, my2 = my - 0.1;
      ctx.beginPath();
      for (let j = -1; j <= 1; j++) { const o = j * 1.1; ctx.moveTo(mx + fx * d0 + px * o * 0.4, my2 + fy * d0 + py * o * 0.4); ctx.quadraticCurveTo(mx + fx * (d0 + d1) / 2 + px * (o + 0.5), my2 + fy * (d0 + d1) / 2 + py * (o + 0.5), mx + fx * d1 + px * o, my2 + fy * d1 + py * o); }
      faint(ctx, white, 0.45, 0.8 * a);
      for (let j = 0; j < 5; j++) { const dd = lerp(d0, d1, 0.45 + rnd(j * 2.1 + id) * 0.55), o = (rnd(j * 5.3) - 0.5) * 2.6; glow(ctx, mx + fx * dd + px * o, my2 + fy * dd + py * o, 0.42, j & 1 ? rain : white, a); }
    }
  };

  // ================= the green slime =================
  // a mound of clear green slime with two dull little eyes at its front; everything that has been thrown at it is still
  // in it, a sword, a bone, coins, an arrow, slowly going. It wobbles, and it spits.
  const SN = 14, SX = new Float64Array(SN), SY = new Float64Array(SN);
  const PN = 20, PX = new Float64Array(PN), PY = new Float64Array(PN);       // the edge of the puddle it throws down
  function slimeShape(R, t, id, st, side, front, down) {
    for (let i = 0; i < SN; i++) {
      const a = i * TAU / SN, c = cos(a), s = sin(a);
      let r = R * (1 + 0.055 * sin(3 * a + t * 3.3 + id) + 0.04 * sin(2 * a - t * 2.4 + id * 2) + 0.028 * sin(5 * a - t * 1.7 + id * 3));
      if (down) r *= 1 + 0.1 * sin(5 * a + id) + 0.07 * sin(3 * a + 1.3 + id * 2);
      r *= 1 + st * c + side * s * s + front * (c > 0 ? c * c : -0.3 * c * c);
      SX[i] = c * r; SY[i] = s * r;
    }
  }
  function blobPath(ctx, k, fresh) {                                  // a smooth closed curve through the shape's points, scaled by k
    const n = SN; if (fresh !== false) ctx.beginPath();
    ctx.moveTo((SX[n - 1] + SX[0]) / 2 * k, (SY[n - 1] + SY[0]) / 2 * k);
    for (let i = 0; i < n; i++) { const j = i + 1 < n ? i + 1 : 0; ctx.quadraticCurveTo(SX[i] * k, SY[i] * k, (SX[i] + SX[j]) / 2 * k, (SY[i] + SY[j]) / 2 * k); }
    ctx.closePath();
  }
  function arrow(ctx, x0, y0, a, len, wood, steel, fletch) {         // an arrow: its head at (x0, y0), the shaft running back at a
    const c = cos(a), s = sin(a), x1 = x0 - c * len, y1 = y0 - s * len;
    ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); inked(ctx, wood, 0.32);
    for (const f of [-1, 1]) { ctx.beginPath(); ctx.moveTo(x1 + c * 1.6, y1 + s * 1.6); ctx.quadraticCurveTo(x1 + c * 0.4 - s * f * 0.9, y1 + s * 0.4 + c * f * 0.9, x1 - c * 0.3 - s * f * 0.7, y1 - s * 0.3 + c * f * 0.7); ctx.lineTo(x1, y1); ctx.closePath(); FS(ctx, fletch); }
    poly(ctx, [x0 + c * 1.1, y0 + s * 1.1, x0 - s * 0.5, y0 + c * 0.5, x0 + s * 0.5, y0 - c * 0.5], steel);
  }
  function oddments(ctx, t, id, k, T, out) {                          // what it has eaten, each slowly turning; out: spilled from a fallen one
    const steel = T(k.steel), brass = T(k.brass), leather = T(k.leather), bone = T(k.bone), gold = T(k.gold), wood = T(k.wood), fletch = T(k.fletch);
    const dr = function (j) { return out ? 0 : sin(t * 0.45 + j * 2.1 + id) * 0.12; };
    // a short sword, hilt and all
    SV(ctx); ctx.translate(out ? 3.2 : -1, out ? -7.6 : -2.5); RT(ctx, (out ? -0.3 : 0.38) + dr(1));
    ctx.beginPath(); ctx.moveTo(-0.4, -0.42); ctx.lineTo(4.4, -0.36); ctx.lineTo(5.3, 0); ctx.lineTo(4.4, 0.36); ctx.lineTo(-0.4, 0.42); ctx.closePath(); FS(ctx, steel);
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(4.2, 0); faint(ctx, T('#ffffff'), 0.22, 0.7);
    ctx.beginPath(); ctx.moveTo(-0.45, -1.3); ctx.lineTo(-0.45, 1.3); inked(ctx, brass, 0.5);
    ctx.beginPath(); ctx.moveTo(-0.6, 0); ctx.lineTo(-2.2, 0); inked(ctx, leather, 0.55);
    ell(ctx, -2.5, 0, 0.48, 0.48, brass);
    RS(ctx);
    // a bone, gnawed clean
    SV(ctx); ctx.translate(out ? -9.6 : -2.9, out ? 3.6 : 2.5); RT(ctx, (out ? 0.9 : -0.5) + dr(2));
    ctx.beginPath(); ctx.moveTo(-1.8, 0); ctx.lineTo(1.8, 0); inked(ctx, bone, 0.7);
    for (const e of [-1, 1]) for (const f of [-1, 1]) ell(ctx, e * 1.95, f * 0.36, 0.5, 0.5, bone);
    RS(ctx);
    // coins
    const C = out ? [7.6, 6.4, 0.3, 9.2, 4.6, 1.2, -4.4, -9.4, 2] : [2.6, 3.3, 0.3, 3.4, 2.5, 1.2, -4.5, -0.7, 2];
    for (let i = 0; i < C.length; i += 3) { ell(ctx, C[i], C[i + 1], 0.78, 0.62, gold, C[i + 2] + dr(i)); ctx.beginPath(); ctx.ellipse(C[i], C[i + 1], 0.42, 0.3, C[i + 2] + dr(i), 0, TAU); faint(ctx, T('#8a6a10'), 0.18, 0.8); }
    // an arrow, swallowed whole
    if (!out) arrow(ctx, 1.4 + sin(t * 0.4 + id) * 0.2, 1.4, 2.55 + dr(4), 5.6, wood, steel, fletch);
  }
  CUSTOM.slime = function (ctx, S) {
    const k = S.k, P = S.P, T = S.T, t = S.t, id = S.id, down = S.down;
    const atk = down ? -1 : S.atk, spit = jab(atk, 0.22), wind = down ? 0 : S.wind, cast = down ? 0 : S.cast, cs = smooth(cast);
    const goo = P.cloth, deep = T(k.deep), lite = T(k.lite), haze = T(k.haze), white = T('#ffffff'), eyeC = T(k.eye);
    const going = !down && (S.walk !== 0 || S.bounce !== 0), g = going ? sin(S.step) : 0;
    const rot = turnOf(ctx, S), la = SUNA - rot, lx = cos(la), ly = sin(la);      // the sun, in its own frame
    if (down) {
      // ---- a spent puddle: what it ate lying in it and out of it, its eyes shut
      const R = 9.6;
      slimeShape(R, 0, id, 0, 0, 0, true);
      blobPath(ctx, 1); FS(ctx, deep);
      ctx.save(); blobPath(ctx, 0.94); ctx.clip(); oddments(ctx, 0, id, k, T, false); ctx.restore();
      blobPath(ctx, 1); wash(ctx, goo, 0.5);
      blobPath(ctx, 0.9); faint(ctx, lite, 0.4, 0.4);
      oddments(ctx, 0, id, k, T, true);
      ctx.beginPath(); for (const s of [-1, 1]) { ctx.moveTo(R * 0.48 - 0.6, s * 1.9); ctx.quadraticCurveTo(R * 0.48, s * 1.9 + 0.5, R * 0.48 + 0.6, s * 1.9); } ink(ctx, eyeC, 0.4);
      return;
    }
    const R = 8.4 * (1 + cs * 0.12);
    const st = going ? 0.07 * g : 0, side = wind * 0.14 - spit * 0.05 + cs * 0.06, front = spit * 0.24 - wind * 0.16;
    ctx.translate((going ? g * 0.5 : 0) + spit * 1.2 - wind * 0.9, 0);
    // ---- the wet trail it leaves
    if (going) {
      ctx.beginPath(); ctx.ellipse(-R * 0.95, 0, R * 0.8, R * 0.62, 0, 0, TAU); wash(ctx, goo, 0.2);
      ctx.beginPath(); for (let i = 0; i < 4; i++) { const x = -R * 1.3 - i * 1.7 - (t * 2 % 1.7), y = sin(i * 2.3 + id) * 2.6; ctx.moveTo(x + 0.45, y); ctx.arc(x, y, 0.45, 0, TAU); } wash(ctx, goo, 0.35);
    }
    // ---- the puddle it throws down round itself
    if (cs > 0.02) {
      const pr = R * (1.25 + (1 - cast) * 0.5);
      for (let i = 0; i < PN; i++) { const a = i * TAU / PN, r = pr * (1 + 0.1 * sin(a * 5 + id) + 0.06 * sin(a * 3 + t * 2)); PX[i] = cos(a) * r; PY[i] = sin(a) * r; }
      ctx.beginPath(); ctx.moveTo((PX[PN - 1] + PX[0]) / 2, (PY[PN - 1] + PY[0]) / 2);
      for (let i = 0; i < PN; i++) { const j = i + 1 < PN ? i + 1 : 0; ctx.quadraticCurveTo(PX[i], PY[i], (PX[i] + PX[j]) / 2, (PY[i] + PY[j]) / 2); }
      ctx.closePath(); wash(ctx, goo, 0.34 * cs); faint(ctx, lite, 0.5, 0.65 * cs);
      glow(ctx, 0, 0, pr, haze, 0.2 * cs);
      ctx.beginPath(); for (let j = 0; j < 9; j++) { const a = j * TAU / 9 + id, r = pr + 1.2 + (1 - cast) * 5 + rnd(j + id) * 2, b = 0.45 + rnd(j * 3.3) * 0.6; ctx.moveTo(cos(a) * r + b, sin(a) * r); ctx.arc(cos(a) * r, sin(a) * r, b, 0, TAU); }
      wash(ctx, goo, cs); faint(ctx, deep, 0.3, cs * 0.8);
      ctx.beginPath(); for (let j = 0; j < 6; j++) { const a = j * 2.4 + id, r = R + 1.2 + rnd(j * 5.7) * (pr - R - 1.5), b = 0.3 + ((t * 0.8 + j * 0.37) % 1) * 0.5; ctx.moveTo(cos(a) * r + b, sin(a) * r); ctx.arc(cos(a) * r, sin(a) * r, b, 0, TAU); }
      faint(ctx, lite, 0.25, cs * 0.9);
    }
    // ---- its shape: a wobbling mound, drawn out ahead as it creeps, pulled in to spit and thrown forward with it
    slimeShape(R, t, id, st, side, front, false);
    // ---- the thin wet skirt it spreads round its foot
    blobPath(ctx, 1.12); wash(ctx, goo, 0.3);
    // ---- deep inside: dark green, and the things it has eaten
    blobPath(ctx, 1); FS(ctx, deep);
    ctx.save(); blobPath(ctx, 0.93); ctx.clip();
    glow(ctx, -lx * R * 0.3, -ly * R * 0.3, R * 0.9, goo, 0.55);
    oddments(ctx, t, id, k, T, false);
    ctx.restore();
    // ---- the clear green over them, the light caught in it
    blobPath(ctx, 1); wash(ctx, goo, 0.56);
    glow(ctx, lx * R * 0.15, ly * R * 0.15, R * 0.55, lite, 0.18);
    ctx.beginPath(); ctx.arc(0, 0, R * 0.84, la + PI - 1.1, la + PI + 1.1); faint(ctx, lite, 0.6, 0.5);         // light come through it, on the far side
    // bubbles rising in it
    ctx.beginPath();
    for (let j = 0; j < 5; j++) { const ph = (t * 0.35 + j * 0.23 + id * 0.1) % 1, a = j * 2.7 + id, r = R * (0.15 + 0.6 * rnd(j * 4.1 + id)), b = 0.25 + ph * 0.35; const x = cos(a) * r + (ph - 0.5), y = sin(a) * r; ctx.moveTo(x + b, y); ctx.arc(x, y, b, 0, TAU); }
    faint(ctx, white, 0.22, 0.75);
    // the shine on it, from the sun
    ctx.beginPath(); ctx.ellipse(lx * R * 0.52, ly * R * 0.52, R * 0.36, R * 0.17, la + PI / 2, 0, TAU); wash(ctx, white, 0.35);
    glow(ctx, lx * R * 0.62, ly * R * 0.62, 0.75, white, 0.9); glow(ctx, lx * R * 0.4 - ly * 1.6, ly * R * 0.4 + lx * 1.6, 0.4, white, 0.7);
    // ---- the eyes: two dull beads near the front, blinking now and then
    const ex = R * 0.5, ey = 1.8, blink = (t * 0.6 + id * 0.37) % 3.4 < 0.1;
    for (const s of [-1, 1]) {
      if (blink) { ctx.beginPath(); ctx.moveTo(ex - 0.6, s * ey); ctx.lineTo(ex + 0.6, s * ey); ink(ctx, eyeC, 0.4); continue; }
      ctx.beginPath(); ctx.ellipse(ex, s * ey, 0.85, 0.66, 0, 0, TAU); ctx.fillStyle = eyeC; ctx.fill();
      ctx.fillStyle = white; ctx.beginPath(); ctx.arc(ex + lx * 0.32, s * ey + ly * 0.25, 0.24, 0, TAU); ctx.fill();
    }
    // ---- the spit: a glob gathered at its front, then let fly
    if (wind > 0.1 && atk < 0) {
      ctx.beginPath(); ctx.ellipse(R * 0.86, 0, 0.6, 0.85, 0, 0, TAU); ctx.fillStyle = deep; ctx.fill();
      ell(ctx, R * 0.98 + wind * 0.4, 0, 0.5 + wind * 0.75, 0.5 + wind * 0.65, goo);
    }
    if (atk >= 0 && atk < 0.75) {
      const a = 1 - atk / 0.75, x = R + 1 + atk * 16;
      if (atk < 0.3) { ctx.beginPath(); ctx.moveTo(R * 0.9, 0); ctx.quadraticCurveTo((R + x) / 2, 0.6, x - 1, 0); faint(ctx, goo, 0.7, (0.3 - atk) * 3); }
      ctx.beginPath(); ctx.ellipse(R * 0.88, 0, 0.7 * a, 1.0 * a, 0, 0, TAU); ctx.fillStyle = deep; ctx.fill();
      glow(ctx, x, 0, 2.4, haze, 0.35 * a);
      ctx.beginPath(); for (let j = 1; j <= 3; j++) { const dx = x - j * 1.9, dr = 0.6 - j * 0.12; ctx.moveTo(dx + dr, sin(j * 2.1) * 0.5); ctx.arc(dx, sin(j * 2.1) * 0.5, dr, 0, TAU); } wash(ctx, goo, a);
      ctx.beginPath(); ctx.ellipse(x, 0, 1.35 - atk * 0.3, 1.05, 0, 0, TAU); FS(ctx, goo);
      glow(ctx, x - 0.4, -0.35, 0.45, white, 0.9);
    }
  };

  // ================= the blood mosquito =================
  // a mosquito as big as a hound: six long legs banded white at the joints, two narrow wings of glass that never stop,
  // feathered feelers, a needle of a proboscis, and a swollen belly of dark blood that lights from within as it drinks.
  const MQ = spine(8);
  const MW = [1.4, 2.15, 2.5, 2.6, 2.45, 2.05, 1.45, 0.65];
  const MLEG = [1.9, 0.9, 4.6, 3.8, 8.6, 5.0, 0.8, 1.3, 1.4, 5.4, -1.2, 9.8, -0.3, 1.0, -3.6, 4.8, -10.2, 8.0];   // root, knee and foot of each leg on its right
  function mWing(ctx, L, W) {                                         // a long narrow wing along +x from its root
    ctx.beginPath(); ctx.moveTo(0, -0.25);
    ctx.bezierCurveTo(L * 0.3, -W * 1.05, L * 0.82, -W * 0.95, L, -W * 0.15);
    ctx.bezierCurveTo(L * 1.03, W * 0.45, L * 0.72, W * 0.8, L * 0.38, W * 0.6);
    ctx.quadraticCurveTo(L * 0.12, W * 0.45, 0, 0.25); ctx.closePath();
  }
  CUSTOM.mosquito = function (ctx, S) {
    const k = S.k, P = S.P, T = S.T, t = S.t, id = S.id, down = S.down;
    const atk = down ? -1 : S.atk, stab = jab(atk, 0.22), wind = down ? 0 : S.wind, cast = down ? 0 : S.cast, cs = smooth(cast);
    const red = P.cloth, dark = T(k.dark), scale = T(k.scale), blood = T(k.blood), glo = T(k.glow), wingC = T(k.wing), vein = T(k.vein), legC = T(k.leg), eyeC = T(k.eye), white = T('#ffffff');
    const beat = down ? 0 : sin(t * 47 + id), pulse = down ? 0 : 0.5 + 0.5 * sin(t * 3.1 + id);
    const full = down ? 0.72 : 1 + cs * 0.38 + pulse * 0.04;
    ctx.translate(stab * 2.4 - wind * 1.4, down ? 0 : sin(t * 3.3 + id) * 0.35);
    if (!down) glow(ctx, -5, 0, 7 + cs * 4, glo, 0.05 + cs * 0.18 + pulse * 0.03);
    // ---- the legs, under it all: the front pair reaching ahead, the hind pair trailing; curled up under it when it falls
    for (const s of [-1, 1]) for (let j = 0; j < 3; j++) {
      const o = j * 6, rx = MLEG[o], ry = s * MLEG[o + 1];
      let kx = MLEG[o + 2], ky = MLEG[o + 3], fx = MLEG[o + 4], fy = MLEG[o + 5];
      if (down) { kx = lerp(rx, kx, 0.7) + (j - 1) * 0.5; ky *= 0.72; fx = lerp(kx, rx, 0.5) + 0.8 - j * 0.6; fy = ky * 0.45; }
      else { const w = sin(t * 2.3 + j * 1.9 + s * 0.8 + id); fy += w * 0.5; fx += w * 0.3 * (j - 1); ky += w * 0.2; if (j === 0) fx += stab * 1.2 - wind * 0.8; }
      const mx = lerp(kx, fx, 0.55) + (j === 2 ? 0.8 : 0), my = lerp(ky, fy, 0.55) + 0.7;
      ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(kx, s * ky); ctx.quadraticCurveTo(mx, s * my, fx, s * fy);
      ink(ctx, legC, 0.5);
      ctx.fillStyle = scale; ctx.beginPath();
      for (const q of [0.02, 0.5]) { const x = qx(kx, mx, fx, q), y = s * qx(ky, my, fy, q); ctx.moveTo(x + 0.22, y); ctx.arc(x, y, 0.22, 0, TAU); }
      ctx.fill();
    }
    // ---- the belly: long, banded, swollen with blood; it lights from within as it drinks
    const n = 8, sway = down ? 0.8 : sin(t * 1.7 + id) * 0.7 + wind * 0.9;
    for (let i = 0; i < n; i++) { const s = i / (n - 1); MQ.x[i] = -1.4 - s * 9.6; MQ.y[i] = sway * s * s; MQ.w[i] = MW[i] * (i ? full : 1); }
    MQ.n = n;
    ribbon(ctx, MQ, red);
    ribbon(ctx, MQ, blood, true, 0.6);
    if (!down) { const g = 0.22 + pulse * 0.15 + cs * 0.6; for (const i of [2, 4]) glow(ctx, MQ.x[i], MQ.y[i], 2.6 + cs * 1.6, glo, g * 0.6); }
    ctx.beginPath();
    for (let i = 1; i < n - 1; i++) { dirAt(MQ, i); const w = MQ.w[i] * 0.98, x = MQ.x[i] - FX * 0.35, y = MQ.y[i] - FY * 0.35; ctx.moveTo(x - FY * w, y + FX * w); ctx.quadraticCurveTo(x + FX * 0.6, y + FY * 0.6, x + FY * w, y - FX * w); }
    faint(ctx, dark, 0.38, down ? 0.7 : 0.5);
    ctx.beginPath();
    for (let i = 1; i < n - 1; i++) { dirAt(MQ, i); const w = MQ.w[i] * 0.88, x = MQ.x[i] - FX * 0.75, y = MQ.y[i] - FY * 0.75; ctx.moveTo(x - FY * w, y + FX * w); ctx.quadraticCurveTo(x + FX * 0.5, y + FY * 0.5, x + FY * w, y - FX * w); }
    faint(ctx, scale, 0.24, down ? 0.15 : 0.28);
    ctx.beginPath(); ctx.moveTo(MQ.x[1], MQ.y[1] - MQ.w[1] * 0.5); ctx.quadraticCurveTo(MQ.x[3], MQ.y[3] - MQ.w[3] * 0.72, MQ.x[5], MQ.y[5] - MQ.w[5] * 0.5); faint(ctx, white, 0.65, down ? 0.12 : 0.5);
    // ---- the thorax: a dark hump with a lyre of white scales on it
    ell(ctx, 0.5, 0, 2.7, 2.25, dark);
    ctx.beginPath(); ctx.moveTo(2.4, -0.5); ctx.quadraticCurveTo(0.6, -1.9, -1.6, -0.9); ctx.moveTo(2.4, 0.5); ctx.quadraticCurveTo(0.6, 1.9, -1.6, 0.9); ctx.moveTo(1.9, 0); ctx.lineTo(-1.2, 0);
    faint(ctx, scale, 0.4, down ? 0.4 : 0.85);
    // ---- the wings: two long blades of glass, a blur where they beat
    for (const s of [-1, 1]) {
      SV(ctx); ctx.translate(0.3, s * 1.3); ctx.scale(1, s);
      const a = down ? (s > 0 ? 2.25 : 2.95) : PI - 0.5 - cs * 0.4 + wind * 0.15 + beat * 0.1;
      if (!down) { ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, 9.4, PI - 1.15 - cs * 0.4, PI - 0.2); ctx.closePath(); wash(ctx, wingC, 0.13); }
      RT(ctx, a);
      mWing(ctx, 9.6, 1.7); wash(ctx, wingC, down ? 0.4 : 0.3); ctx.strokeStyle = vein; ctx.lineWidth = 0.35 * lib.pk(); ctx.stroke(); pen(ctx);
      ctx.beginPath(); ctx.moveTo(0.4, -0.2); ctx.quadraticCurveTo(5, -0.9, 9.4, -0.4); ctx.moveTo(1, 0.2); ctx.quadraticCurveTo(5, 0.5, 8.6, 0.6); ctx.moveTo(3.4, -0.7); ctx.lineTo(3.8, 0.4); ctx.moveTo(6.2, -0.8); ctx.lineTo(6.6, 0.5);
      faint(ctx, vein, 0.28, 0.8);
      ctx.beginPath(); ctx.moveTo(1.2, -0.9); ctx.quadraticCurveTo(5, -1.7, 8.8, -0.9); faint(ctx, white, 0.5, down ? 0.25 : 0.65);
      RS(ctx);
    }
    // ---- the head: feathered feelers, the palps, the needle, and two great red eyes
    const hx = 3.4, L = 7.2 + stab * 1.8 - wind * 0.6, droop = down ? 1.8 : sin(t * 2 + id) * 0.15;
    for (const s of [-1, 1]) {
      const tx = hx + 3.3, ty = s * (2.6 + (down ? 0.6 : sin(t * 1.9 + s + id) * 0.2));
      ctx.beginPath(); ctx.moveTo(hx + 0.9, s * 0.55); ctx.quadraticCurveTo(hx + 2.2, s * 1.0, tx, ty); ink(ctx, dark, 0.32);
      ctx.beginPath(); for (let i = 1; i <= 5; i++) { const q = i / 6, x = qx(hx + 0.9, hx + 2.2, tx, q), y = qx(s * 0.55, s * 1.0, ty, q), l = 0.7 * (1 - q * 0.5); ctx.moveTo(x, y); ctx.lineTo(x - l * 0.4, y + s * l); ctx.moveTo(x, y); ctx.lineTo(x + l * 0.3, y - s * l * 0.8); }
      faint(ctx, dark, 0.22, 0.9);
    }
    ctx.beginPath(); ctx.moveTo(hx + 1, 0); ctx.quadraticCurveTo(hx + 1 + L * 0.5, droop * 0.3, hx + 1 + L, droop); inked(ctx, dark, 0.28);
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(hx + 1, s * 0.3); ctx.lineTo(hx + 3.2, s * 0.5); inked(ctx, dark, 0.28); }
    if (!down) glow(ctx, hx + 1 + L, droop, 0.55 + stab * 0.6 + wind * 0.5, blood, 0.85);
    ell(ctx, hx, 0, 1.45, 1.35, dark);
    for (const s of [-1, 1]) {
      ell(ctx, hx + 0.25, s * 0.85, 1.0, 0.9, eyeC);
      if (!down) { ctx.fillStyle = T('#ff8a7a'); ctx.beginPath(); ctx.arc(hx + 0.05, s * 0.6, 0.26, 0, TAU); ctx.fill(); glow(ctx, hx + 0.5, s * 0.95, 0.9, glo, 0.25 + cs * 0.4); }
    }
    if (down) return;
    // ---- the stab: a bead of blood at its point, then the needle driven in
    const tipx = hx + 1 + L, tipy = droop;
    if (wind > 0.1 && atk < 0) glow(ctx, tipx, tipy, 1 + wind * 1.4, glo, 0.5 * wind);
    if (atk >= 0 && atk < 0.7) {
      const a = 1 - atk / 0.7, x = tipx + 1 + atk * 16;
      ctx.beginPath(); ctx.moveTo(tipx + 0.5, tipy); ctx.lineTo(x, tipy); faint(ctx, glo, 1.2, 0.35 * a); faint(ctx, blood, 0.5, 0.9 * a);
      glow(ctx, x, tipy, 1.6, glo, 0.6 * a); glow(ctx, x, tipy, 0.6, white, a);
    }
    // ---- the siphon: blood drawn in along three streams to the point of the needle; the belly swells and glows
    if (cast > 0.03) {
      for (let j = 0; j < 3; j++) {
        const sx = tipx + 9 + (j === 1 ? 3 : 0), sy = (j - 1) * 6.5;
        for (let m = 0; m < 6; m++) {
          const ph = (t * 1.6 + m / 6 + j * 0.31) % 1, x = lerp(sx, tipx + 0.6, ph), y = lerp(sy, tipy, ph) - sin(ph * PI) * (j - 1) * 1.6;
          glow(ctx, x, y, 0.45 + ph * 0.4, blood, cs * (0.35 + ph * 0.65));
        }
      }
      ring(ctx, -4.5, 0, 8.5 + (1 - cast) * 5, glo, 0.9, cs * 0.5);
    }
  };

  // ================= the living grimoire =================
  // a thick old spellbook flying open: its boards beat like wings and its pages riffle; an eye is inked across the middle
  // of it, the gutter its pupil; a red ribbon streams behind and a strap with a brass clasp swings from one board.
  // Chains of written law turn about it, and lash out to bind.
  const GL = 6.0, GW = 6.6, GM = 1.15;                                // half its length along the spine, a page's width, the boards' margin
  const GTXT = [-5.1, -4.3, -3.5, 2.8, 3.6, 4.4, 5.2];               // where its lines of script run, across each page
  function chainLinks(ctx, x0, y0, x1, y1, bow, wav, ph) {           // a written chain from one point to another: a link, a letter, a link...
    const n = Math.max(2, Math.floor(Math.hypot(x1 - x0, y1 - y0) / 1.05)), a = Math.atan2(y1 - y0, x1 - x0), px = -sin(a), py = cos(a);
    for (let i = 1; i <= n; i++) {
      const q = i / n, o = sin(q * PI) * bow + sin(q * 9 - ph) * wav, x = lerp(x0, x1, q) + px * o, y = lerp(y0, y1, q) + py * o;
      if (i & 1) { ctx.moveTo(x + cos(a) * 0.55, y + sin(a) * 0.55); ctx.ellipse(x, y, 0.55, 0.32, a, 0, TAU); }
      else { ctx.moveTo(x - cos(a) * 0.5, y - sin(a) * 0.5); ctx.lineTo(x + cos(a) * 0.5, y + sin(a) * 0.5); }
    }
  }
  function scriptRing(ctx, rx, ry, tilt, spin, front) {               // a ring of chain round the book; the half behind it is drawn first
    const n = 28, ct = cos(tilt), st = sin(tilt);
    for (let i = 0; i < n; i++) {
      const q = i / n * TAU + spin, sq = sin(q);
      if ((sq > 0) !== front) continue;
      const x0 = cos(q) * rx, y0 = sq * ry, x = x0 * ct - y0 * st, y = x0 * st + y0 * ct, ta = Math.atan2(cos(q) * ry, -sin(q) * rx) + tilt;
      if (i & 1) { ctx.moveTo(x + cos(ta) * 0.6, y + sin(ta) * 0.6); ctx.ellipse(x, y, 0.6, 0.34, ta, 0, TAU); }
      else { ctx.moveTo(x - cos(ta) * 0.5, y - sin(ta) * 0.5); ctx.lineTo(x + cos(ta) * 0.5, y + sin(ta) * 0.5); }
    }
  }
  CUSTOM.grimoire = function (ctx, S) {
    const k = S.k, P = S.P, T = S.T, t = S.t, id = S.id, down = S.down;
    const atk = down ? -1 : S.atk, clap = jab(atk, 0.2), wind = down ? 0 : S.wind, cast = down ? 0 : S.cast, cs = smooth(cast);
    const hide = P.cloth, hideD = T(k.hideD), gold = P.trim, page = T(k.page), pageD = T(k.pageD), inkC = T(k.ink), script = T(k.script), glo = T(k.glow), ribbonC = T(k.ribbon), iris = T(k.iris), white = T('#ffffff');
    if (down) {
      // ---- shut, lying on its back board: the eye tooled on its cover closed, the strap undone, a page torn loose beside it
      SV(ctx); ctx.translate(-2.6, 7.4); RT(ctx, 0.45);
      ctx.beginPath(); ctx.moveTo(-3.2, -2.3); ctx.lineTo(3.1, -2.5); ctx.lineTo(3.3, 2.2); ctx.lineTo(1.6, 2.6); ctx.lineTo(0.2, 2.1); ctx.lineTo(-1.4, 2.7); ctx.lineTo(-3.2, 2.3); ctx.closePath(); FS(ctx, page);
      ctx.beginPath(); for (let i = 0; i < 4; i++) { const y = -1.5 + i * 1; ctx.moveTo(-2.4, y); ctx.lineTo(2.4 - (i & 1) * 1.2, y); } ink(ctx, inkC, 0.25);
      RS(ctx);
      const hw = GW / 2 + 0.3;
      ctx.beginPath(); ctx.rect(-GL, -hw + 0.4, 2 * GL, 2 * hw); FS(ctx, page);                 // the pages' fore-edge showing under the board
      ctx.beginPath(); for (const m of [0.2, 0.45]) { ctx.moveTo(-GL + 0.3, hw + 0.4 - m); ctx.lineTo(GL - 0.3, hw + 0.4 - m); } faint(ctx, pageD, 0.3, 0.9);
      const bx = GL + GM, by = hw + GM * 0.6;
      ctx.beginPath(); ctx.moveTo(-bx + 0.5, -by); ctx.lineTo(bx - 0.5, -by); ctx.quadraticCurveTo(bx, -by, bx, -by + 0.5); ctx.lineTo(bx, by - 0.9); ctx.quadraticCurveTo(bx, by - 0.4, bx - 0.5, by - 0.4); ctx.lineTo(-bx + 0.5, by - 0.4); ctx.quadraticCurveTo(-bx, by - 0.4, -bx, by - 0.9); ctx.lineTo(-bx, -by + 0.5); ctx.quadraticCurveTo(-bx, -by, -bx + 0.5, -by); ctx.closePath(); FS(ctx, hide);
      ctx.beginPath(); ctx.rect(-bx + 1, -by + 1, 2 * bx - 2, 2 * by - 2.4); faint(ctx, gold, 0.3, 0.6);
      ctx.beginPath(); ctx.rect(-bx, -by, 2 * bx, 1.1); wash(ctx, hideD, 0.7);                         // the spine
      ctx.beginPath(); for (const x of [-3.6, -1.2, 1.2, 3.6]) { ctx.moveTo(x, -by + 0.1); ctx.lineTo(x, -by + 1); } ink(ctx, gold, 0.35);
      for (const e of [-1, 1]) poly(ctx, [e * bx, by - 0.4, e * (bx - 2), by - 0.4, e * bx, by - 2.4], gold);
      // the eye on it, shut
      ctx.beginPath(); ctx.moveTo(-2.4, 0.2); ctx.quadraticCurveTo(0, -2.2, 2.4, 0.2); ctx.quadraticCurveTo(0, 1.6, -2.4, 0.2); faint(ctx, gold, 0.4, 0.85);
      ctx.beginPath(); for (let i = -2; i <= 2; i++) { const x = i * 0.9; ctx.moveTo(x, 0.95 - abs(i) * 0.2); ctx.lineTo(x * 1.15, 1.7 - abs(i) * 0.2); } faint(ctx, gold, 0.3, 0.8);
      // the strap, undone
      ctx.beginPath(); ctx.moveTo(-0.7, by - 0.4); ctx.quadraticCurveTo(-1.2, by + 1.6, 0.6, by + 2.8); ctx.lineTo(1.8, by + 2.4); ctx.quadraticCurveTo(0.4, by + 1.4, 0.7, by - 0.4); ctx.closePath(); FS(ctx, hideD);
      ctx.beginPath(); ctx.ellipse(1.6, by + 3.1, 1.1, 0.8, 0.5, 0, TAU); FS(ctx, gold);
      return;
    }
    // ---- the beat of its boards: up and down; laid flat to cast, clapped shut to strike
    let phi = 0.48 + 0.36 * sin(t * 4.4 + id);
    phi = lerp(phi, 0.06, Math.max(wind * 0.8, cs));
    phi = lerp(phi, 1.32, clap);
    const c = cos(phi), lift = sin(phi), look = S.look || 0;
    ctx.translate(clap * 1.6 - wind * 0.8, sin(t * 2.2 + id) * 0.3);
    glow(ctx, 0, 0, 12 + cs * 5, glo, 0.07 + cs * 0.12);
    // ---- the ribbon marking its place, streaming behind
    { const w1 = sin(t * 3.1 + id) * 1.6, w2 = sin(t * 3.1 + id - 1.4) * 2.4;
      ctx.beginPath(); ctx.moveTo(-GL + 0.4, 0.3); ctx.quadraticCurveTo(-GL - 3.5, w1, -GL - 7.4, w2); inked(ctx, ribbonC, 0.9);
      poly(ctx, [-GL - 7.0, w2 - 0.7, -GL - 8.6, w2 - 0.9, -GL - 7.8, w2, -GL - 8.6, w2 + 0.9, -GL - 7.0, w2 + 0.7], ribbonC); }
    // ---- the chain of written law about it: the half behind first
    const spin = t * 0.8 + id, tilt = 0.55, rRx = 11 + cs * 1.5, rRy = 5.6;
    ctx.beginPath(); scriptRing(ctx, rRx, rRy, tilt, spin, false); faint(ctx, glo, 1.5, 0.25); faint(ctx, script, 0.4, 0.7);
    // ---- the boards: old leather, gold at the corners, a line tooled round each
    for (const s of [-1, 1]) {
      const yo = s * (GW + GM) * c, r = 0.4;
      ctx.beginPath(); ctx.moveTo(-GL - GM, 0); ctx.lineTo(GL + GM, 0); ctx.lineTo(GL + GM, yo - s * r); ctx.quadraticCurveTo(GL + GM, yo, GL + GM - r, yo); ctx.lineTo(-GL - GM + r, yo); ctx.quadraticCurveTo(-GL - GM, yo, -GL - GM, yo - s * r); ctx.closePath(); FS(ctx, hide);
      if (lift > 0.25) { ctx.beginPath(); ctx.moveTo(-GL - GM + 0.3, yo + s * 0.2); ctx.lineTo(GL + GM - 0.3, yo + s * 0.2); faint(ctx, hideD, 0.5 + lift * 0.9, 0.9); }
      for (const e of [-1, 1]) { const x = e * (GL + GM); poly(ctx, [x, yo, x - e * 2.2, yo, x, yo - s * 2.2 * c], gold); }
    }
    // ---- the pages: a thick block each side, their edges showing at the fore-edge; script on them, glowing as it casts
    for (const s of [-1, 1]) {
      const yo = s * GW * c, y0 = s * 0.1, r = 0.5;
      ctx.beginPath(); ctx.moveTo(-GL, y0); ctx.lineTo(GL, y0); ctx.lineTo(GL, yo - s * r * c); ctx.quadraticCurveTo(GL, yo, GL - r, yo); ctx.lineTo(-GL + r, yo); ctx.quadraticCurveTo(-GL, yo, -GL, yo - s * r * c); ctx.closePath(); FS(ctx, page);
      ctx.beginPath(); for (const m of [0.22, 0.42]) { ctx.moveTo(-GL + 0.4, yo + s * m * (0.4 + lift)); ctx.lineTo(GL - 0.4, yo + s * m * (0.4 + lift)); } faint(ctx, pageD, 0.3, 0.9);
      ctx.beginPath(); ctx.rect(-GL, 0, 2 * GL, s * 1.5 * c); wash(ctx, pageD, 0.45);
      ctx.beginPath();
      for (let i = 0; i < GTXT.length; i++) {
        const x = GTXT[i], ya = s * 1.0 * c, yb = s * (GW - 0.9) * c, cut = 0.3 + rnd(i * 3.7 + s) * 0.4;
        ctx.moveTo(x, ya); ctx.lineTo(x, lerp(ya, yb, cut - 0.07)); ctx.moveTo(x, lerp(ya, yb, cut + 0.07)); ctx.lineTo(x, yb * (i === 2 || i === 6 ? 0.66 : 1));
      }
      const lit = Math.max(cs, wind * 0.6) * (0.75 + 0.25 * sin(t * 9 + s));
      if (lit > 0.02) faint(ctx, glo, 1.2, 0.5 * lit);
      ink(ctx, lit > 0.3 ? script : inkC, 0.32);
      ctx.beginPath(); ctx.rect(GTXT[6] - 0.5, s * 1.0 * c, 1.1, s * 1.2 * c); ctx.fillStyle = ribbonC; ctx.fill();      // a red initial at the head of each page
      ctx.beginPath(); ctx.rect(GTXT[6] - 0.25, s * 1.2 * c, 0.6, s * 0.8 * c); ctx.fillStyle = gold; ctx.fill();
    }
    // ---- the gutter, and the eye inked across it: it looks about, wakes as it casts, shuts as the boards clap
    ctx.beginPath(); ctx.moveTo(-GL, 0); ctx.lineTo(GL, 0); ink(ctx, pageD, 0.4);
    const open = 1 - clap * 0.85, ecx = 0.3, ey = 3.1 * c, ew = 1.9 * (0.3 + 0.7 * open) * (1 + cs * 0.12);
    ctx.beginPath(); ctx.moveTo(ecx, -ey); ctx.quadraticCurveTo(ecx + ew * 2, 0, ecx, ey); ctx.quadraticCurveTo(ecx - ew * 2, 0, ecx, -ey); ctx.closePath();
    ctx.fillStyle = T('#fffaf0'); ctx.fill();
    ctx.save(); ctx.clip();
    const ix = ecx + look * 0.5 + (cs > 0 ? 0.25 * cs : 0), ir = 1.35 * Math.min(1, 0.4 + c * 0.7);
    glow(ctx, ix, 0, ir * 1.8, glo, 0.35 + cs * 0.4);
    ctx.beginPath(); ctx.ellipse(ix, 0, ir, ir * c, 0, 0, TAU); ctx.fillStyle = iris; ctx.fill(); ink(ctx, inkC, 0.3);
    ctx.beginPath(); ctx.ellipse(ix, 0, ir * 0.9, 0.3 * (1 - cs * 0.4), 0, 0, TAU); ctx.fillStyle = T('#140a06'); ctx.fill();
    glow(ctx, ix - 0.5, -0.5 * c, 0.3, white, 0.9);
    ctx.restore();
    ctx.beginPath(); ctx.moveTo(ecx, -ey); ctx.quadraticCurveTo(ecx + ew * 2, 0, ecx, ey); ctx.quadraticCurveTo(ecx - ew * 2, 0, ecx, -ey); ctx.closePath(); ink(ctx, inkC, 0.45);
    ctx.beginPath();                                                  // rays round it, as an illuminator would draw them
    for (let i = 0; i < 10; i++) { const a = (i + 0.5) / 10 * TAU, x = ecx + cos(a) * ew * 1.2, y = sin(a) * ey * 0.95, ux = cos(a) * 0.9, uy = sin(a) * 0.9 * c; ctx.moveTo(x + ux * 0.3, y + uy * 0.3); ctx.lineTo(x + ux, y + uy); }
    faint(ctx, gold, 0.35, 0.9);
    // ---- a page turning over: now and then, and fast as it casts
    { const rate = cs > 0.1 ? 3.4 : wind > 0.1 ? 2.2 : 0.3, u = (t * rate + id * 0.31) % 1, win = rate > 1 ? 1 : 0.4;
      if (u < win) {
        const v = u / win, ye = GW * c * cos(PI * v), w = GL - 0.4;
        ctx.beginPath(); ctx.moveTo(-w, 0); ctx.lineTo(w, 0); ctx.quadraticCurveTo(w + 0.4, ye * 0.6, w - 0.3, ye); ctx.lineTo(-w + 0.5, ye); ctx.quadraticCurveTo(-w - 0.2, ye * 0.6, -w, 0); ctx.closePath(); FS(ctx, page);
        if (abs(ye) > 1.5) { ctx.beginPath(); for (const x of GTXT) { ctx.moveTo(x, ye * 0.18); ctx.lineTo(x, ye * 0.82); } faint(ctx, inkC, 0.28, 0.55); }
      } }
    // the headbands at either end of the spine
    for (const e of [-1, 1]) { ctx.beginPath(); ctx.ellipse(e * (GL + 0.25), 0, 0.45, 0.95, 0, 0, TAU); FS(ctx, ribbonC); }
    // ---- the strap and its brass clasp, swinging from the right board
    { const yo = (GW + GM) * c, sw = sin(t * 3.4 + id) * 0.5 + clap * 0.6, ax = 0.8, bx = ax + sw, by = yo + 2.6;
      ctx.beginPath(); ctx.moveTo(ax - 0.7, yo - 0.2); ctx.lineTo(ax + 0.7, yo - 0.2); ctx.lineTo(bx + 0.6, by); ctx.lineTo(bx - 0.6, by); ctx.closePath(); FS(ctx, hideD);
      ctx.beginPath(); ctx.moveTo(bx - 1.1, by - 0.2); ctx.lineTo(bx + 1.1, by - 0.2); ctx.quadraticCurveTo(bx + 1.3, by + 1.6, bx, by + 1.9); ctx.quadraticCurveTo(bx - 1.3, by + 1.6, bx - 1.1, by - 0.2); ctx.closePath(); FS(ctx, gold);
      ctx.fillStyle = T('#2a1a0e'); ctx.beginPath(); ctx.arc(bx, by + 0.7, 0.3, 0, TAU); ctx.fill(); }
    // letters lifting off the pages
    ctx.beginPath();
    for (let j = 0; j < 5; j++) { const ph = (t * 0.5 + j * 0.2 + id * 0.17) % 1, s = j & 1 ? 1 : -1, x = GTXT[j % 7] - ph * 2, y = s * (1.5 + ph * 6.5) * c; ctx.moveTo(x - 0.35, y); ctx.lineTo(x + 0.35, y - s * 0.3); ctx.moveTo(x, y - 0.35); ctx.lineTo(x, y + 0.35); }
    faint(ctx, script, 0.35, 0.7);
    // ---- the half of the chain in front
    ctx.beginPath(); scriptRing(ctx, rRx, rRy, tilt, spin, true); faint(ctx, glo, 1.6, 0.3); faint(ctx, script, 0.45, 0.9);
    // ---- the strike: the boards clap, and a burst of burning letters flies ahead
    if (wind > 0.1 && atk < 0) { glow(ctx, GL + 2, 0, 1.4 + wind * 1.8, glo, 0.55 * wind); }
    if (atk >= 0 && atk < 0.75) {
      const a = 1 - atk / 0.75, x = GL + 2 + atk * 17;
      glow(ctx, x, 0, 2.6, glo, 0.6 * a);
      ctx.beginPath(); for (let j = 0; j < 6; j++) { const q = j * TAU / 6 + t * 3, r = 1 + atk * 2.4, cx = x + cos(q) * r, cy = sin(q) * r; ctx.moveTo(cx - 0.35, cy - 0.3); ctx.lineTo(cx + 0.35, cy + 0.3); ctx.moveTo(cx - 0.3, cy + 0.35); ctx.lineTo(cx + 0.1, cy - 0.35); }
      faint(ctx, script, 0.45, a);
    }
    // ---- the binding: three chains of script lash out ahead, a circle of law under it
    if (cast > 0.03) {
      const reach = 5 + easeOut(Math.min(1, cast * 1.6)) * 15;
      ctx.beginPath();
      for (let j = -1; j <= 1; j++) chainLinks(ctx, GL * 0.5, 0, GL * 0.5 + reach, j * reach * 0.45, -j * 1.2, 0.2, t * 12 + j);
      faint(ctx, glo, 1.6, cs * 0.4); faint(ctx, script, 0.45, cs);
      for (let j = -1; j <= 1; j++) ring(ctx, GL * 0.5 + reach, j * reach * 0.45, 1.1, script, 0.6, cs);
      ring(ctx, 0, 0, 12.5 + (1 - cast) * 4, script, 0.8, cs * 0.6);
      ctx.beginPath(); for (let i = 0; i < 12; i++) { const a = i * TAU / 12 - t * 0.6, r = 12.5 + (1 - cast) * 4; ctx.moveTo(cos(a) * (r - 1), sin(a) * (r - 1)); ctx.lineTo(cos(a + 0.1) * (r + 1), sin(a + 0.1) * (r + 1)); }
      faint(ctx, script, 0.4, cs * 0.6);
    }
  };

  // ================= the fire manta =================
  // a great ray of ash and ember riding the hot air: broad charcoal wings veined with fire and burning along their
  // edges, two horns of fin curled before its mouth, a long whip of a tail; sparks stream off it as it goes.
  const MCR = [                                                       // cracks across its right wing at full span (mirrored for the left)
    [0.8, 3.2, -0.4, 5.4, 0.6, 7.6, -0.6, 10, -1.2, 12.6, -1.8, 14.4],
    [-0.4, 5.4, -2.4, 6.3, -4.2, 6.0, -5.4, 7.4],
    [-3.6, 3.4, -4.2, 4.8, -3.8, 6.2],
    [2.4, 4.0, 2.2, 6.4, 1.2, 8.6],
    [-0.6, 10, -2.4, 10.4, -3.4, 11.6],
  ];
  CUSTOM.firemanta = function (ctx, S) {
    const k = S.k, P = S.P, T = S.T, t = S.t, id = S.id, down = S.down;
    const atk = down ? -1 : S.atk, spit = jab(atk, 0.24), wind = down ? 0 : S.wind, cast = down ? 0 : S.cast, cs = smooth(cast);
    const ash = P.cloth, char = T(k.char), pale = T(k.pale), ember = T(k.ember), hot = T(k.hot), glo = T(k.glow), eyeC = T(k.eye), white = T('#fff4d8'), smoke = T(k.smoke), cold = T(k.cold);
    const ph = t * 1.9 + id, flap = down ? 0 : sin(ph);
    const f = down ? 0.93 : 1 - 0.035 * (1 - cos(ph)) + cs * 0.08, tb = down ? 0.6 : flap * 1.4 + spit * 1.6 - wind * 0.6, rip = down ? 0 : sin(ph - 1.3) * 0.9;
    const heat = down ? 0 : 0.55 + 0.2 * sin(t * 3.7 + id) + cs * 0.45 + spit * 0.2 + wind * 0.15;      // how bright the fire in it burns
    ctx.translate(spit * 2 - wind * 1.2, 0);
    if (!down) glow(ctx, -2, 0, 17 + cs * 5, glo, 0.08 + cs * 0.1);
    const HS = 3.0, WTx = -1.8 - tb, WTy = 15.6 * f, LCx = 3.0, LCy = 10.2 * f, TCx = -5.4 + rip, TCy = 9.4 * f;
    const outline = function () {                                     // a broad rhomb: the leading edges out to the tips, the trailing edges curved in
      ctx.beginPath(); ctx.moveTo(4.5, 0); ctx.lineTo(4.3, 1.8); ctx.lineTo(3.4, HS);
      ctx.quadraticCurveTo(LCx, LCy, WTx, WTy); ctx.quadraticCurveTo(TCx, TCy, -6.8, 2.9); ctx.quadraticCurveTo(-7.8, 1.6, -8.6, 0.5);
      ctx.lineTo(-8.6, -0.5); ctx.quadraticCurveTo(-7.8, -1.6, -6.8, -2.9); ctx.quadraticCurveTo(TCx, -TCy, WTx, -WTy); ctx.quadraticCurveTo(LCx, -LCy, 3.4, -HS);
      ctx.lineTo(4.3, -1.8); ctx.closePath();
    };
    // ---- the tail: a long whip, its tip a coal
    const tw1 = down ? 1.4 : sin(t * 2.6 + id) * 1.6 + flap * 0.5, tw2 = down ? 3 : sin(t * 2.6 + id - 1.4) * 2.6, tlx = -21.5;
    ctx.beginPath(); ctx.moveTo(-8, 0); ctx.quadraticCurveTo(-14, tw1, tlx, tw2); inked(ctx, char, 0.55);
    ctx.beginPath(); ctx.moveTo(-8, 0); ctx.quadraticCurveTo(-11, tw1 * 0.5, -13.4, qx(0, tw1, tw2, 0.42)); inked(ctx, ash, 0.95);
    if (!down) { glow(ctx, tlx, tw2, 1.4 + heat, glo, 0.4 * heat); glow(ctx, tlx, tw2, 0.5, hot, 0.9); }
    // ---- the wings and body: ash on charcoal, the edges darker
    outline(); FS(ctx, ash);
    ctx.save(); outline(); ctx.clip();
    outline(); faint(ctx, char, 3.4, 0.75);
    ctx.beginPath(); ctx.ellipse(-1.6, 0, 6.4, 3.3, 0, 0, TAU); wash(ctx, T(k.pale), 0.2);          // the body's ridge
    ctx.beginPath(); ctx.moveTo(2.6, 0); ctx.lineTo(-7.4, 0); faint(ctx, char, 0.7, 0.6);
    for (const s of [-1, 1]) { ctx.beginPath(); leaf(ctx, 2.2, s * 2.4, -2.2, s * 7.2, 1.3, s * 0.7); wash(ctx, pale, 0.55); }       // pale shoulder marks
    // the cracks: fire seen through the ash
    ctx.beginPath();
    for (const s of [-1, 1]) for (const c of MCR) { for (let i = 0; i < c.length; i += 2) { const y = c[i + 1] * f, x = c[i] - tb * (c[i + 1] / 15.6) * (c[i + 1] / 15.6); if (i) ctx.lineTo(x, s * y); else ctx.moveTo(x, s * y); } }
    if (down) faint(ctx, cold, 0.55, 0.8);
    else { faint(ctx, glo, 1.3, 0.2 * heat); faint(ctx, ember, 0.55, 0.45 + 0.4 * heat); faint(ctx, hot, 0.22, 0.4 + 0.6 * cs); }
    // the edges, burning
    if (!down) { outline(); faint(ctx, ember, 0.8, 0.4 * heat); }
    ctx.restore();
    if (!down) { outline(); faint(ctx, glo, 1.6, 0.25 * heat); faint(ctx, hot, 0.3, 0.6 * heat); }
    // ---- the horns of fin before its mouth: curled up as it glides, opened to feed
    const open = Math.max(wind, spit * 0.7, cs * 0.5), fd = down ? 0.6 : 0;
    for (const s of [-1, 1]) {
      ctx.beginPath(); leaf(ctx, 3.6, s * 2.3, 7.8 + open * 0.8 - fd, s * (1.5 + open * 1.4 + fd), 1.0, s * (0.6 - open * 0.6)); FS(ctx, ash);
      ctx.beginPath(); ctx.moveTo(4, s * 2.3); ctx.quadraticCurveTo(5.6, s * (2.3 + open * 0.8), 7.2 + open * 0.8 - fd, s * (1.4 + open * 1.4 + fd)); faint(ctx, down ? cold : ember, 0.4, down ? 0.5 : 0.7 * heat);
    }
    // ---- the mouth: a wide dark gape, a furnace when it spits
    ctx.beginPath(); ctx.moveTo(4.2, -1.6); ctx.quadraticCurveTo(5.1, 0, 4.2, 1.6); ctx.quadraticCurveTo(4.5, 0, 4.2, -1.6); ctx.closePath(); ctx.fillStyle = char; ctx.fill();
    if (!down && open > 0.05) glow(ctx, 4.8, 0, 1.2 + open * 2, glo, 0.6 * open);
    // ---- the eyes on either side of its head
    for (const s of [-1, 1]) {
      if (down) { ctx.beginPath(); ctx.moveTo(2.2, s * 2.9); ctx.lineTo(3.2, s * 3.1); ink(ctx, char, 0.4); continue; }
      glow(ctx, 2.6, s * 3.0, 1.1, glo, 0.4 * heat); ctx.beginPath(); ctx.ellipse(2.6, s * 3.0, 0.55, 0.42, 0, 0, TAU); ctx.fillStyle = eyeC; ctx.fill(); ink(ctx, char, 0.25);
    }
    if (down) {
      // ---- cold now: a last wisp of smoke going up off it
      for (let i = 0; i < 3; i++) { const q = (t * 0.25 + i / 3) % 1; glow(ctx, -2 + i * 2.2 - q * 2, -q * 6 + i, 2.2 + q * 2, smoke, 0.25 * (1 - q)); }
      return;
    }
    // ---- sparks streaming off the wingtips, the trailing edges and the tail
    for (let i = 0; i < 12; i++) {
      const p = (t * 0.8 + i / 12 + id * 0.13) % 1, src = i % 4, s = i % 8 < 4 ? 1 : -1;
      const x0 = src < 2 ? WTx : src === 2 ? TCx + 0.6 : tlx, y0 = src < 2 ? (src ? 1 : -1) * WTy : src === 2 ? s * TCy * 0.72 : tw2;
      glow(ctx, x0 - p * 9, y0 + sin(p * 5 + i) * 1.3 * p, 0.4 + (1 - p) * 0.45, i & 1 ? hot : ember, (1 - p) * 0.9);
    }
    // ---- the spit: fire gathered in its mouth, then flung
    if (atk >= 0 && atk < 0.72) {
      const a = 1 - atk / 0.72, x = 6 + atk * 18;
      for (let i = 1; i <= 3; i++) glow(ctx, x - i * 2.2, sin(i * 2 + t * 9) * 0.5, 1.4 - i * 0.25, i & 1 ? ember : hot, 0.6 * a);
      glow(ctx, x, 0, 3, glo, 0.55 * a); glow(ctx, x, 0, 1.2, hot, a); glow(ctx, x, 0, 0.5, white, a);
    }
    // ---- the ember rain: wings spread and blazing, embers flung out all round to fall
    if (cast > 0.03) {
      for (let i = 0; i < 16; i++) {
        const a = i * TAU / 16 + rnd(i + id) * 0.3, r = 7 + (1 - cast) * 12 + rnd(i * 3.1) * 4, x = cos(a) * r * 1.05 - 1.5, y = sin(a) * r;
        ctx.beginPath(); ctx.moveTo(x - cos(a) * 1.4, y - sin(a) * 1.4); ctx.lineTo(x, y); faint(ctx, ember, 0.5, cs * 0.7);
        glow(ctx, x, y, 0.9, i & 1 ? hot : ember, cs);
      }
      ring(ctx, -1.5, 0, 15 + (1 - cast) * 5, glo, 1.2, cs * 0.35);
    }
  };

  // ================= the kraken =================
  // the thing sailors pray to: a great mantle the colour of a bruise, crusted with barnacles and an old harpoon still in
  // it; two eyes like ship's lamps under heavy lids; a crown of writhing arms thick with suckers, two of them long and
  // clubbed. It brings a churn of black water with it, and a whirlpool when it calls one.
  const KA = spine(14);
  const KARM = [-2.05, -1.5, -0.95, -0.38, 0.38, 0.95, 1.5, 2.05];       // where its eight arms leave the head
  const KLEN = [12.5, 14.5, 15.5, 13.5, 13.5, 15.5, 14.5, 12.5];
  const KBARN = [-9.6, -2.6, 0.9, -8.4, -3.4, 0.7, -10.6, -1.4, 0.6, -4.2, 3.6, 0.8, -5.2, 4.4, 0.6, -11, 2.2, 0.7, -7.2, -4.8, 0.5];
  function karm(ctx, x0, y0, a0, len, w0, bend, ph, amp, curl, club, fill, under, suck) {
    const n = 14, d = len / (n - 1);
    let x = x0, y = y0, a = a0;
    for (let j = 0; j < n; j++) {
      const s = j / (n - 1);
      KA.x[j] = x; KA.y[j] = y; KA.w[j] = w0 * Math.pow(1 - s, 0.85) + 0.16 + (club ? w0 * 0.9 * Math.max(0, 1 - abs(s - 0.86) / 0.12) : 0);
      a += (bend + amp * sin(ph - s * 4.4) + curl * s * s * s * 7) / (n - 1);
      x += cos(a) * d; y += sin(a) * d;
    }
    KA.n = n;
    ribbon(ctx, KA, fill);
    // the pale underside showing along its inner edge, set with suckers
    const side = curl >= 0 ? 1 : -1;
    ctx.fillStyle = under; ctx.beginPath();
    for (let j = 2; j < n - 1; j++) { dirAt(KA, j); const w = KA.w[j], r = w * 0.4, ox = -FY * side * w * 0.52, oy = FX * side * w * 0.52; ctx.moveTo(KA.x[j] + ox + r, KA.y[j] + oy); ctx.arc(KA.x[j] + ox, KA.y[j] + oy, r, 0, TAU); }
    ctx.fill();
    ctx.fillStyle = suck; ctx.beginPath();
    for (let j = 2; j < n - 1; j++) { dirAt(KA, j); const w = KA.w[j], r = w * 0.17, ox = -FY * side * w * 0.52, oy = FX * side * w * 0.52; ctx.moveTo(KA.x[j] + ox + r, KA.y[j] + oy); ctx.arc(KA.x[j] + ox, KA.y[j] + oy, r, 0, TAU); }
    ctx.fill();
  }
  CUSTOM.kraken = function (ctx, S) {
    const k = S.k, P = S.P, T = S.T, t = S.t, id = S.id, down = S.down;
    const atk = down ? -1 : S.atk, lash = jab(atk, 0.26), wind = down ? 0 : S.wind, cast = down ? 0 : S.cast, cs = smooth(cast);
    const skin = P.cloth, dark = P.clothD, lite = P.clothL, under = T(k.under), suck = T(k.sucker), water = T(k.water), deepW = T(k.deep), foam = T(k.foam), glo = T(k.glow), eyeC = T(k.eye), barn = T(k.barnacle), white = T('#ffffff'), spot = T(k.spot);
    const going = !down && (S.walk !== 0 || S.bounce !== 0);
    const ph = down ? id : t * (going ? 3 : 1.5) + id, breathe = down ? 0 : sin(t * 1.3 + id);
    ctx.translate(lash * 1.2 - wind * 1.0, 0);
    // ---- the black water it brings: a churn about it, foam at its edge; a whirlpool when it calls one
    if (down) { glow(ctx, -1.5, 0, 14, water, 0.45); }
    else {
      const wr = 13.5 + cs * 6, wr2 = 11.5 + cs * 5;
      SV(ctx); ctx.translate(-1.2, 0); ctx.scale(1, wr2 / wr);       // dark water welling up round it, deepest under the mantle
      glow(ctx, 0, 0, wr, water, 0.7); glow(ctx, -3, 0, wr * 0.6, deepW, 0.5);
      ctx.beginPath(); for (let i = 0; i < 11; i++) { const a = i * TAU / 11 + t * 0.22 + id, l = 0.18 + rnd(i * 2.3) * 0.26, r = wr * (0.7 + rnd(i * 5.1) * 0.12); ctx.moveTo(cos(a) * r, sin(a) * r); ctx.arc(0, 0, r, a, a + l); }
      faint(ctx, foam, 0.55, 0.55);                                   // broken foam on the churn
      for (let j = 0; j < 2; j++) {                                   // ripples running out
        const q = (t * 0.35 + j * 0.5 + id * 0.1) % 1, r = wr * (0.72 + q * 0.32);
        ctx.beginPath(); for (let i = 0; i < 4; i++) { const a = i * TAU / 4 + j + id; ctx.moveTo(cos(a) * r, sin(a) * r); ctx.arc(0, 0, r, a, a + 0.9); }
        faint(ctx, foam, 0.4, 0.35 * (1 - q));
      }
      RS(ctx);
      if (cs > 0.02) {                                                // the maelstrom: water wrenched round in a spiral
        for (let j = 0; j < 6; j++) {
          const a0 = j * TAU / 6 - t * 2.6; ctx.beginPath();
          for (let m = 0; m <= 10; m++) { const u = m / 10, r = lerp(wr * 1.02, 3, u), a = a0 + u * 3.4, x = -1.2 + cos(a) * r, y = sin(a) * r * (wr2 / wr); if (m) ctx.lineTo(x, y); else ctx.moveTo(x, y); }
          faint(ctx, foam, 0.9, cs * 0.7); faint(ctx, glo, 2, cs * 0.15);
        }
      }
    }
    // ---- the eight arms, writhing; flung wide as it casts, laid out limp when it dies
    const spread = down ? 1.16 : 1 + cs * 0.26 - wind * 0.06;
    for (let i = 0; i < 8; i++) {
      const s = i < 4 ? -1 : 1, a0 = KARM[i] * spread + (down ? 0 : sin(t * 0.9 + i * 2.1 + id) * 0.08 + cs * sin(t * 2 + i) * 0.1);
      const rx = 2.4 + cos(a0) * 2.2, ry = sin(a0) * 2.7, cv = (i & 1 ? 1 : -1) * s;
      karm(ctx, rx, ry, a0, KLEN[i] * (down ? 1.04 : 1), 1.9, down ? (rnd(i * 3.3 + id) - 0.5) * 1.2 : -s * 0.12, ph + i * 1.37, down ? 0.05 : 0.55 + cs * 0.4, down ? cv * (0.3 + rnd(i * 7.1 + id) * 0.9) : cv * (1.1 + 0.35 * sin(t * 0.7 + i)), false, skin, under, suck);
    }
    // ---- the two long arms, clubbed: one draws back to lash, then strikes out ahead
    for (const s of [-1, 1]) {
      let a0 = s * 0.14, len = 19, bend = -s * 0.05, curl = s * 0.45, amp = 0.32;
      if (s > 0 && !down) { len = lerp(len, 11, wind) + lash * 6; bend = lerp(bend, -2.2, wind) * (1 - lash); curl = lerp(curl, 2, wind) * (1 - lash); amp *= 1 - lash; a0 += wind * 0.5 - lash * 0.2; }
      if (down) { len = 17; amp = 0.04; curl = s * 0.2; bend = s * 0.1; }
      karm(ctx, 3.4, s * 1.0, a0, len, 1.0, bend, ph * 1.2 + s, amp, curl, true, skin, under, suck);
      if (s > 0 && lash > 0.3) { const e = KA.n - 1; ctx.beginPath(); for (let j = 0; j < 6; j++) { const a = j * 1.05 + t * 4, r = 1.2 + lash * 1.6; ctx.moveTo(KA.x[e] + cos(a) * r + 0.35, KA.y[e] + sin(a) * r); ctx.arc(KA.x[e] + cos(a) * r, KA.y[e] + sin(a) * r, 0.35, 0, TAU); } wash(ctx, foam, lash * 0.8); }
    }
    // ---- the mantle: a great sac lying back from the head, mottled, crusted with barnacles, lights pulsing in its skin
    const mx = -6.2, mrx = 7.6 * (1 + breathe * 0.025) * (down ? 1.07 : 1), mry = 6.2 * (1 - breathe * 0.02) * (down ? 0.9 : 1);
    ell(ctx, mx, 0, mrx, mry, skin);
    ctx.save(); ctx.beginPath(); ctx.ellipse(mx, 0, mrx, mry, 0, 0, TAU); ctx.clip();
    ctx.beginPath(); ctx.ellipse(mx - 1.4, 0, mrx * 0.62, mry * 0.24, 0, 0, TAU); wash(ctx, dark, 0.35);       // the ridge along its back
    ctx.fillStyle = dark; ctx.beginPath();
    for (let i = 0; i < 14; i++) { const a = i * 2.39 + 0.4, r = 0.3 + 0.62 * rnd(i * 1.9), x = mx + cos(a) * mrx * r, y = sin(a) * mry * r, b = 0.35 + rnd(i * 4.1) * 0.55; ctx.moveTo(x + b, y); ctx.ellipse(x, y, b, b * 0.8, a, 0, TAU); }
    const A = lib.alpha(); ctx.globalAlpha = A * 0.55; ctx.fill(); ctx.globalAlpha = A;
    ctx.beginPath(); for (const s of [-1, 1]) { ctx.moveTo(mx + 4.6, s * 3.6); ctx.quadraticCurveTo(mx + 1, s * 5.6, mx - 3.6, s * 5.2); ctx.moveTo(mx + 2, s * 1.6); ctx.quadraticCurveTo(mx - 1.4, s * 2.8, mx - 5.2, s * 2.2); } faint(ctx, dark, 0.5, 0.6);
    ctx.restore();
    if (!down) for (let i = 0; i < 5; i++) { const a = i * 1.3 + 0.9, x = mx + cos(a) * mrx * 0.55, y = sin(a) * mry * 0.6, p = 0.5 + 0.5 * sin(t * 2.2 + i * 1.7 + id); glow(ctx, x, y, 1.2 + cs * 0.6, spot, (0.35 + cs * 0.4) * p + 0.15); glow(ctx, x, y, 0.4, white, 0.65 * p); }
    for (let i = 0; i < KBARN.length; i += 3) {                        // barnacles: little grey cones, each with a slit
      const x = mx + 4.2 + KBARN[i] * 0.95, y = KBARN[i + 1], r = KBARN[i + 2] * 0.8;
      ell(ctx, x, y, r, r * 0.9, barn);
      ctx.beginPath(); ctx.moveTo(x - r * 0.45, y + r * 0.1); ctx.lineTo(x + r * 0.45, y - r * 0.1); ink(ctx, T('#3a3430'), 0.25);
    }
    // the old harpoon still in it, its rope trailing
    { const hx = mx - 2.4, hy = -2.8, ha = 2.5;
      ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(hx + cos(ha) * 5.4, hy + sin(ha) * 5.4); inked(ctx, T('#7a5a3a'), 0.5);
      const ex = hx + cos(ha) * 5.4, ey = hy + sin(ha) * 5.4, rw = down ? 0.6 : sin(t * 1.6 + id) * 0.8;
      ctx.beginPath(); ctx.moveTo(ex, ey); ctx.quadraticCurveTo(ex - 2.4, ey - 2 + rw, ex - 4.6, ey - 0.6 + rw * 1.5); ink(ctx, T('#c8b080'), 0.35);
      ell(ctx, hx, hy, 0.5, 0.5, T('#5a5a62')); }
    // ---- the head, broad between the eyes
    ell(ctx, 0.6, 0, 4.2, 5.3, skin);
    ctx.beginPath(); ctx.moveTo(-1.8, -2.4); ctx.quadraticCurveTo(0.6, -1.3, 2.9, -1.8); ctx.moveTo(-1.8, 2.4); ctx.quadraticCurveTo(0.6, 1.3, 2.9, 1.8); faint(ctx, dark, 0.45, 0.6);
    // ---- the eyes: great lamps with a bar for a pupil, under heavy lids; shut when it dies
    for (const s of [-1, 1]) {
      const ex = 1.1, ey = s * 4.5, er = 1.95, eh = 1.65;
      ell(ctx, ex, ey, 2.65, 2.25, lite);
      if (down) { ctx.beginPath(); ctx.ellipse(ex + 0.2, ey, er, eh, 0, 0, TAU); ctx.fillStyle = skin; ctx.fill(); ctx.beginPath(); ctx.moveTo(ex - 1.5, ey); ctx.quadraticCurveTo(ex + 0.2, ey + s * 0.6, ex + 1.9, ey); ink(ctx, dark, 0.5); continue; }
      const blaze = 0.55 + cs * 0.6 + wind * 0.3;
      glow(ctx, ex + 0.2, ey, 3.6 + cs * 1.6, eyeC, 0.2 * blaze);
      ctx.beginPath(); ctx.ellipse(ex + 0.2, ey, er, eh, 0, 0, TAU); ctx.fillStyle = eyeC; ctx.fill();
      ctx.save(); ctx.clip();
      glow(ctx, ex + 0.6, ey - s * 0.25, 1.7, white, 0.4);
      ctx.fillStyle = T('#120810'); ctx.beginPath(); ctx.ellipse(ex + 0.35 + (S.look || 0) * 0.35, ey, 1.35, 0.44 * (1 - cs * 0.3), 0, 0, TAU); ctx.fill();
      ctx.beginPath(); ctx.ellipse(ex + 0.2, ey + s * 1.85, 2.6, 1.5 + wind * 0.25 - cs * 0.35, 0, 0, TAU); ctx.fillStyle = skin; ctx.fill();     // the heavy lid, on its outer side
      ctx.restore();
      ctx.beginPath(); ctx.ellipse(ex + 0.2, ey, er, eh, 0, 0, TAU); ink(ctx, dark, 0.4);
      ctx.fillStyle = white; ctx.beginPath(); ctx.arc(ex - 0.4, ey - s * 0.55, 0.28, 0, TAU); ctx.fill();
    }
  };

  // ================= the kits =================
  Object.assign(KITS, {
    raincloud: { custom: 'raincloud', fit: 0.9, cloth: '#9aa8c0', trim: '#e8eef8', top: '#d2dae8', belly: '#5c6880', storm: '#3e475a', rain: '#9cc8ee', eye: '#1c1e28', glow: '#cfe4ff', bolt: '#fff4b8' },
    slime: { custom: 'slime', fit: 0.92, cloth: '#7ab84a', trim: '#d8f8a0', deep: '#2e6a22', lite: '#d0f890', haze: '#a8e05a', eye: '#10180c', steel: '#9aa4ac', brass: '#c8a040', leather: '#5a3a22', bone: '#e8dcc0', gold: '#f0c840', wood: '#8a6238', fletch: '#c83a2a' },
    mosquito: { custom: 'mosquito', fit: 0.82, cloth: '#8a2a3a', trim: '#ffb0b8', dark: '#2a1418', scale: '#e0d4c8', blood: '#c8142a', glow: '#ff3a48', wing: '#dceaf4', vein: '#5a6a7a', leg: '#3a2226', eye: '#6a0e18' },
    grimoire: { custom: 'grimoire', fit: 1.02, cloth: '#7a4a2a', trim: '#e8c060', hideD: '#4a2a16', page: '#f2e6c8', pageD: '#b89a6a', ink: '#3a2414', script: '#ffd890', glow: '#ffc860', ribbon: '#a82a2a', iris: '#f0a020' },
    firemanta: { custom: 'firemanta', fit: 0.68, cloth: '#5a4a48', trim: '#ffb060', char: '#2a2222', pale: '#9a8c86', ember: '#ff6a1a', hot: '#ffe08a', glow: '#ff8a30', eye: '#ffd040', smoke: '#6a6260', cold: '#4a2a22' },
    kraken: { custom: 'kraken', fit: 0.6, cloth: '#6a3a5a', trim: '#f0c8d8', under: '#d898b8', sucker: '#f4d8e4', water: '#1e3a4a', deep: '#0e1e28', foam: '#d8f0f0', glow: '#5ae0c8', spot: '#7af0d8', eye: '#ffc83a', barnacle: '#d8d0c0' },
  });

  // ================= the calling tokens =================
  // A raindrop of storm-glass, the boot it spat back, a mosquito in amber, a page torn out under its seal, a ray of black
  // glass with fire in its cracks, and an anchor something took hold of.
  if (G.SumArt && G.SumArt.lib && G.ItemArt && G.ItemArt.lib) {
    const INK = '#14121a';
    const DRAW = G.SumArt.DRAW, TOKENS = G.SumArt.TOKENS;
    // the live context and the brushes: fetched as each token is baked, never at load
    let X = null, path, poly2, circ, oval, rr, line, glow2, star, lin, rad, at, clip, bez, ribbon2, trace;
    const use = function () {
      const A = G.ItemArt.lib, B = G.SumArt.lib;
      path = A.path; poly2 = A.poly; circ = A.circ; oval = A.oval; rr = A.rr; line = A.line; glow2 = A.glow; star = A.star;
      lin = B.lin; rad = B.rad; at = B.at; clip = B.clip; bez = B.bez; ribbon2 = B.ribbon; trace = B.trace;
      X = A.ctx();
    };
    const def = function (kind, fn) { DRAW[kind] = function (o) { use(); try { fn(o); } finally { X = null; } }; };
    const drop = function (x, y, s, col) { path(function () { X.moveTo(x, y - 4 * s); X.bezierCurveTo(x + 2.6 * s, y - 0.6 * s, x + 2.8 * s, y + 2.6 * s, x, y + 2.6 * s); X.bezierCurveTo(x - 2.8 * s, y + 2.6 * s, x - 2.6 * s, y - 0.6 * s, x, y - 4 * s); X.closePath(); }, col, INK, 1.1); circ(x - 0.8 * s, y + 0.6 * s, 0.7 * s, 'rgba(255,255,255,0.85)', null); };
    const cord = function (f, col, w) { path(f, null, INK, w + 2); path(f, null, col, w); };

    // the Rain Cloud's drop: a raindrop of storm-glass hung from a silver cap, a small grey storm turning in it and a
    // thread of lightning running down out of it
    def('c_raincloud', function () {
      glow2(32, 38, 25, 'rgba(160,190,230,0.42)');
      cord(function () { X.moveTo(32.6, 1); X.quadraticCurveTo(30.8, 5, 32, 8.6); }, '#8a96a8', 1.3);
      at(32, 36, 0.1, function () {
        const dropS = function () { X.moveTo(0, -21); X.bezierCurveTo(3.5, -13, 15.5, -4, 15.5, 6); X.bezierCurveTo(15.5, 15.5, 8.4, 21.5, 0, 21.5); X.bezierCurveTo(-8.4, 21.5, -15.5, 15.5, -15.5, 6); X.bezierCurveTo(-15.5, -4, -3.5, -13, 0, -21); X.closePath(); };
        path(dropS, lin(-13, -12, 13, 20, ['#dfeaf6', '#9ab6d6', '#56769c', '#2c3e58']), null);
        clip(dropS, function () {
          // a little storm cloud turning in it: grey puffs on a dark flat belly, rain falling out of it
          [[-7, 10.5, -8.6, 15.5], [-3, 11, -4.6, 16.5], [4.5, 11, 2.9, 16.5], [8.5, 10.5, 7, 15]].forEach(function (r) { line(r, 'rgba(205,228,255,0.85)', 1.1); });
          oval(0.5, 6.4, 11, 3.6, 'rgba(78,88,112,0.95)', null);
          [[-6.2, 3.2, 4.2], [-1.4, 0, 5.2], [4.4, 1.4, 4.6], [8.2, 4.4, 3]].forEach(function (c) { circ(c[0], c[1], c[2], 'rgba(158,168,190,1)', null); });
          oval(0.5, 5.2, 10.4, 2.8, 'rgba(158,168,190,1)', null);
          oval(0.6, 7.6, 10, 1.6, 'rgba(70,80,104,0.85)', null);
          [[-6.8, 2, 2.2], [-2.2, -1.6, 2.8], [3.6, 0, 2.4]].forEach(function (c) { circ(c[0], c[1], c[2], 'rgba(232,238,248,0.75)', null); });
          const z = [1.6, 8.6, -2, 13, 1.4, 13.4, -1.6, 20];
          line(z, 'rgba(255,240,140,0.55)', 4.2); line(z, '#fff6c0', 1.6);
          path(function () { X.moveTo(-11.5, 2); X.bezierCurveTo(-13, 9, -10.5, 14.5, -6, 17.5); }, null, 'rgba(255,255,255,0.6)', 2);
          oval(-5.5, -6.5, 1.8, 4.2, 'rgba(255,255,255,0.75)', null, 0, 0.55);
        });
        path(dropS, null, INK, 2.3);
        path(function () { X.moveTo(-4.2, -16.5); X.quadraticCurveTo(0, -24, 4.2, -16.5); X.quadraticCurveTo(0, -14.8, -4.2, -16.5); X.closePath(); }, lin(-4, -22, 4, -15, ['#ffffff', '#a8b4c4', '#5a6678']), INK, 1.5);
        circ(0, -24.4, 2.5, null, INK, 3.2); circ(0, -24.4, 2.5, null, '#d8e2ee', 1.4);
      });
      drop(13, 52, 0.85, rad(13, 52, 3, ['#eaf4ff', '#8ab8e8'], 12, 51)); drop(51, 49, 1, rad(51, 49, 3.4, ['#eaf4ff', '#8ab8e8'], 50, 48));
      star(50, 14, 2.1, '#eef6ff');
    });

    // the Green Slime's boot: an old leather boot it spat back out, slime still running off it
    def('c_slime', function () {
      glow2(32, 38, 25, 'rgba(150,230,80,0.4)');
      at(31, 35, -0.1, function () {
        // the puddle it stands in
        oval(3.6, 17.4, 19.4, 3.4, lin(-14, 14, 20, 21, ['#c8f080', '#7ac83a', '#3e8a1e']), INK, 1.5);
        oval(-9, 17, 4.6, 1, 'rgba(240,255,210,0.6)', null);
        const boot = function () { X.moveTo(-12, -16); X.lineTo(3.4, -16); X.quadraticCurveTo(3.2, -6, 4.6, 0.5); X.quadraticCurveTo(12, 2.6, 18, 7); X.quadraticCurveTo(21.6, 9.6, 20.4, 13); X.lineTo(-12.6, 13); X.quadraticCurveTo(-13.4, 0, -12, -16); X.closePath(); };
        path(boot, lin(-12, -16, 20, 13, ['#a87a4e', '#704a2a', '#3e2614']), null);
        clip(boot, function () {
          [[-11, -2, -3, 1, 4, -1], [-11, 3, -2, 6, 6, 3.5]].forEach(function (p) { path(function () { X.moveTo(p[0], p[1]); X.quadraticCurveTo(p[2], p[3], p[4], p[5]); }, null, 'rgba(40,20,8,0.5)', 1.2); });
          oval(14, 8, 4, 2.4, 'rgba(255,220,170,0.25)', null, 0, 0.4);
          path(function () { X.moveTo(-10.4, -14); X.lineTo(-10.6, 9); }, null, 'rgba(255,230,190,0.3)', 1.6);
        });
        path(boot, null, INK, 2.2);
        path(function () { X.moveTo(-13, 12.2); X.lineTo(20.8, 12.2); X.quadraticCurveTo(21.2, 15.6, 18.6, 15.8); X.lineTo(-12.8, 15.8); X.closePath(); }, '#2a1c12', INK, 1.6);
        for (let x = -10; x < 18; x += 2.6) line([x, 14, x + 1.3, 14], 'rgba(220,190,140,0.55)', 0.8);
        // a strap and buckle about the ankle
        path(function () { X.moveTo(-12.4, -3.4); X.quadraticCurveTo(-4, -1.6, 4.4, -2.6); X.lineTo(4.6, 0.6); X.quadraticCurveTo(-4, 1.6, -12.6, -0.2); X.closePath(); }, '#4a2e18', INK, 1.3);
        rr(-2.2, -3.4, 4, 4.4, 0.8, null, INK, 2.6); rr(-2.2, -3.4, 4, 4.4, 0.8, null, '#b8b0a0', 1.2);
        // the slime poured over the top of it, running down and dripping off
        const goo = function () {
          X.moveTo(-14.5, -15); X.quadraticCurveTo(-15, -22, -8, -22.5); X.quadraticCurveTo(-3, -25, 2, -22.5); X.quadraticCurveTo(6.5, -21, 5.6, -15);
          X.quadraticCurveTo(5.2, -11, 5, -7); X.quadraticCurveTo(4.8, -3.6, 3.4, -3.6); X.quadraticCurveTo(2, -3.6, 2.2, -8);
          X.quadraticCurveTo(1, -11, -2, -10.5); X.quadraticCurveTo(-4, -10.2, -4.4, -7); X.quadraticCurveTo(-4.8, -4.8, -6, -5); X.quadraticCurveTo(-7, -5.2, -7, -8);
          X.quadraticCurveTo(-8, -10.5, -11, -10); X.quadraticCurveTo(-13, -9.5, -13.4, -3); X.quadraticCurveTo(-13.8, 0.5, -15, 0); X.quadraticCurveTo(-16, -0.5, -15.4, -6); X.closePath();
        };
        path(goo, lin(-14, -24, 6, -2, ['#e8ffa8', '#9ade4a', '#4a9a22']), INK, 1.8);
        clip(goo, function () {
          path(function () { X.moveTo(-12, -19); X.quadraticCurveTo(-6, -23, 1, -21); }, null, 'rgba(255,255,255,0.7)', 1.8);
          [[-5, -16, 1.6], [1.5, -14, 1.1], [-10, -12, 0.9], [3.6, -8, 0.7]].forEach(function (b) { circ(b[0], b[1], b[2], 'rgba(230,255,200,0.35)', 'rgba(240,255,220,0.9)', 0.6); });
        });
        // a glob on the toe and drops falling
        path(function () { X.moveTo(13, 5.2); X.quadraticCurveTo(17, 3.6, 19.6, 7.6); X.quadraticCurveTo(20.6, 9.6, 19.4, 10); X.quadraticCurveTo(18.4, 10.2, 18, 8.6); X.quadraticCurveTo(15.4, 7, 13, 5.2); X.closePath(); }, lin(13, 4, 20, 10, ['#d8ff98', '#7ac83a']), INK, 1.3);
        drop(19.2, 15.6, 0.75, rad(19.2, 15.6, 2.6, ['#e8ffb0', '#7ac83a'], 18.6, 15));
        drop(-15.2, 4.6, 0.8, rad(-15.2, 4.6, 2.6, ['#e8ffb0', '#7ac83a'], -15.8, 4));
      });
      star(51, 13, 2, '#f0ffd8');
    });

    // the Blood Mosquito's amber: a lump of amber with a mosquito caught in it, its belly still red, hung from a gold cap
    def('c_mosquito', function () {
      glow2(32, 36, 25, 'rgba(255,170,60,0.42)');
      at(32, 35, 0, function () {
        // a lump of amber, not a cut stone: a smooth knobbly outline round its knobs
        const AP = [[-3, -18.4], [6.4, -17.4], [12.4, -11.6], [17.4, -2.4], [12.6, 3.6], [15.8, 11.4], [5, 19.8], [-5.4, 17.2], [-12, 14.6], [-17.4, 3.6], [-13.4, -4.6], [-13.8, -13.4]];
        const am = function () { const n = AP.length, m = function (i) { const a = AP[i % n], b = AP[(i + 1) % n]; return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; }; const s = m(n - 1); X.moveTo(s[0], s[1]); for (let i = 0; i < n; i++) { const q = m(i); X.quadraticCurveTo(AP[i][0], AP[i][1], q[0], q[1]); } X.closePath(); };
        path(am, rad(-3, -4, 24, ['#ffe9a8', '#f4ae40', '#cc7418', '#6e3608'], -7, -9), null);
        clip(am, function () {
          poly2([-9, -10, 2, -14.4, 6, -6, -4, -3], 'rgba(255,248,215,0.16)', null);       // a polished face or two catching the light
          poly2([6, -6, 13, -2.6, 11, 7, 3, 3], 'rgba(120,50,0,0.14)', null);
          at(0.5, 2.5, -0.55, function () {
            [-1, 1].forEach(function (s) { oval(-3.4, s * 4.4, 6.6, 1.9, 'rgba(255,250,225,0.45)', 'rgba(60,30,10,0.75)', 0.8, s * 0.32); });
            [[2, 1, 6, 5, 9, 6.4], [0.5, 1, 1, 6, -2, 10], [-1, 1, -5, 5, -11, 8]].forEach(function (l) { [-1, 1].forEach(function (s) { line([l[0], s * l[1], l[2], s * l[3], l[4], s * l[5]], 'rgba(40,16,8,0.9)', 1); }); });
            oval(-6.6, 0, 6.2, 2.7, rad(-6, -0.6, 6.4, ['#ff5060', '#9a1424', '#3a0810'], -5, -1.4), 'rgba(40,10,10,0.9)', 1);
            [-9.8, -7.6, -5.4, -3.2].forEach(function (x) { line([x, -2.3, x + 0.5, 0, x, 2.3], 'rgba(40,6,10,0.6)', 0.7); });
            oval(0.4, 0, 2.6, 2.1, '#3a1a14', 'rgba(20,8,6,0.9)', 1);
            circ(3.6, 0, 1.5, '#5a1a14', 'rgba(20,8,6,0.9)', 0.9);
            line([4.8, 0, 13.5, 0.6], 'rgba(30,10,6,0.95)', 0.9);
            [-1, 1].forEach(function (s) { line([4.4, s * 0.6, 7, s * 2.6], 'rgba(30,10,6,0.85)', 0.6); });
          }, 1.2);
          [[-9, -9, 1.1], [10, 9, 0.8], [-6, 12, 0.7], [8, -10, 0.6]].forEach(function (b) { circ(b[0], b[1], b[2], 'rgba(255,245,200,0.35)', 'rgba(255,250,220,0.8)', 0.6); });
          oval(-7, -9, 4.4, 2.6, 'rgba(255,255,255,0.55)', null, 0, -0.6);
          path(function () { X.moveTo(-13.5, 4); X.bezierCurveTo(-13, 11, -8, 16, -2, 17); }, null, 'rgba(255,240,200,0.45)', 1.8);
        });
        path(am, null, INK, 2.3);
        path(function () { X.moveTo(-6.4, -15.6); X.quadraticCurveTo(-2, -21.6, 3.4, -16.6); X.lineTo(1.8, -14); X.quadraticCurveTo(-2, -17.4, -5, -13.4); X.closePath(); }, lin(-6, -20, 3, -14, ['#fff2b4', '#f0bc44', '#a8700e']), INK, 1.5);
        circ(-1.6, -22.4, 2.8, null, INK, 3.4); circ(-1.6, -22.4, 2.8, null, '#f0c860', 1.6);
      });
      star(51, 14, 2.2, '#fff0d0'); star(13, 51, 1.8, '#fff0d0');
    });

    // the Living Grimoire's page: a page torn out of it, lines of law on it still burning, a red seal pressed with the
    // eye at its foot, and a short chain run through its head
    def('c_grimoire', function () {
      glow2(32, 33, 26, 'rgba(255,200,110,0.4)');
      at(31, 34, -0.16, function () {
        const pg = function () { X.moveTo(-13, -18); X.lineTo(12.6, -19); X.lineTo(14, 12); X.lineTo(11.4, 14.4); X.lineTo(9.6, 12.4); X.lineTo(7.2, 15.8); X.lineTo(4.4, 13.4); X.lineTo(1.6, 16.6); X.lineTo(-1.6, 14); X.lineTo(-4.4, 16.2); X.lineTo(-7.4, 13.6); X.lineTo(-10, 15.6); X.lineTo(-13.4, 13.8); X.closePath(); };
        path(pg, lin(-13, -18, 14, 16, ['#fff6dc', '#ecdcb2', '#c8a674']), null);
        clip(pg, function () {
          for (let i = 0; i < 8; i++) {
            const y = -12.6 + i * 3.3, x0 = i === 0 ? -5 : -10.6, x1 = 10.8 - (i * 7 % 5), gl = i === 2 || i === 5;
            if (gl) line([x0, y, x1, y + 0.2], 'rgba(255,180,60,0.6)', 2.8);
            const col = gl ? '#fff2b8' : '#4a2e1c';
            line([x0, y, x1 - 4.2, y + 0.1], col, 1.1); line([x1 - 3, y + 0.1, x1, y + 0.2], col, 1.1);
          }
          rr(-11.2, -15.4, 5.4, 5.4, 1, '#b8261e', INK, 1);
          path(function () { X.moveTo(-9.6, -11.2); X.quadraticCurveTo(-8.6, -15, -7.6, -11.2); X.moveTo(-9.2, -12.6); X.lineTo(-8, -12.6); }, null, '#f8d070', 1.1);
          [[9, -14, 2.2], [-8, 9, 1.6], [6, 2, 1.2]].forEach(function (f) { circ(f[0], f[1], f[2], 'rgba(150,100,40,0.22)', null); });
          path(function () { X.moveTo(14, 4); X.quadraticCurveTo(10, 9, 13, 14); }, null, 'rgba(90,50,20,0.35)', 3);
        });
        path(pg, null, INK, 2);
        // the seal: red wax pressed with an eye, two tails of ribbon under it
        [-1, 1].forEach(function (s) { path(function () { X.moveTo(5.6 + s * 1.4, 10); X.lineTo(5.6 + s * 4.2, 20.6); X.lineTo(5.6 + s * 2.4, 19.4); X.lineTo(5.6 + s * 1.6, 21.6); X.lineTo(5.6 - s * 0.6, 11); X.closePath(); }, '#8a1a1a', INK, 1.2); });
        path(function () { for (let i = 0; i <= 14; i++) { const a = i / 14 * Math.PI * 2, r = 6.4 + (i & 1 ? 0.6 : 0); const x = 5.6 + Math.cos(a) * r, y = 8.6 + Math.sin(a) * r; if (i) X.lineTo(x, y); else X.moveTo(x, y); } X.closePath(); }, rad(4, 6.6, 8, ['#f06a5a', '#b8261e', '#5a0c0a'], 3.4, 6), INK, 1.8);
        circ(5.6, 8.6, 4.3, null, 'rgba(60,8,6,0.6)', 1);
        path(function () { X.moveTo(2.4, 8.6); X.quadraticCurveTo(5.6, 5.4, 8.8, 8.6); X.quadraticCurveTo(5.6, 11.8, 2.4, 8.6); X.closePath(); }, 'rgba(255,170,150,0.35)', 'rgba(60,8,6,0.85)', 1);
        circ(5.6, 8.6, 1.3, 'rgba(60,8,6,0.9)', null);
        // the chain run through a hole at its head
        circ(0.6, -14.6, 1.5, '#3a2a1a', INK, 1);
        const link = function (x, y, a, w) { at(x, y, a, function () { oval(0, 0, 4, 2.2, null, INK, w + 2); oval(0, 0, 4, 2.2, null, lin(-4, -2, 4, 2, ['#e0e2ea', '#7a7e8a', '#3a3c46']), w); }); };
        link(0.8, -17.2, 1.5, 1.6); link(1.6, -23.4, 1.62, 1.6);
      });
      star(50, 15, 2.2, '#fff2c8'); star(12, 48, 1.8, '#fff2c8');
    });

    // the Fire Manta's charm: a ray cut from black volcanic glass, wings wide, fire still glowing in its cracks, hung
    // from a loop between its horns
    def('c_firemanta', function () {
      glow2(32, 34, 27, 'rgba(255,110,30,0.5)');
      at(32, 31, 0, function () {
        // the tail first, hanging down and curling, its tip a coal
        const tail = function () { X.moveTo(-1.4, 9); X.bezierCurveTo(-1, 16, 5, 19, 3, 26); };
        path(tail, null, INK, 4); path(tail, null, '#3a3030', 2);
        glow2(3, 26, 5, 'rgba(255,150,50,0.9)'); circ(3, 26, 1.3, '#ffd070', null);
        const ray = function () {
          X.moveTo(0, -11.6); X.quadraticCurveTo(2.6, -12.4, 4, -10.2); X.quadraticCurveTo(13, -8, 23.5, 2.4);
          X.quadraticCurveTo(12.4, 2.6, 4.8, 9.4); X.quadraticCurveTo(2, 11.4, 0, 11.6); X.quadraticCurveTo(-2, 11.4, -4.8, 9.4);
          X.quadraticCurveTo(-12.4, 2.6, -23.5, 2.4); X.quadraticCurveTo(-13, -8, -4, -10.2); X.quadraticCurveTo(-2.6, -12.4, 0, -11.6); X.closePath();
        };
        // the horns of fin, curled
        [-1, 1].forEach(function (s) { path(function () { X.moveTo(s * 2.6, -10.6); X.quadraticCurveTo(s * 5.6, -14, s * 3.4, -18.4); X.quadraticCurveTo(s * 1.4, -16.4, s * 2.4, -14.6); X.quadraticCurveTo(s * 2.6, -12.6, s * 0.6, -11); X.closePath(); }, lin(0, -18, s * 5, -10, ['#5a5250', '#1c1616']), INK, 1.5); });
        path(ray, lin(-16, -12, 16, 12, ['#6a605c', '#3a3230', '#16100e']), null);
        clip(ray, function () {
          [-1, 1].forEach(function (s) { oval(s * 4.6, -4.4, 4.4, 2, 'rgba(200,190,184,0.28)', null, 0, s * 0.5); });
          const cracks = [[0, -8, -1, -3, 1, 2, 0, 7], [2, -6, 8, -3, 13, -1, 19, 1.4], [8, -3, 10, 2, 9, 5.6], [-2, -6, -7, -3, -12, -2, -18, 1], [-7, -3, -9, 2, -6.6, 6], [13, -1, 15, 2.2]];
          cracks.forEach(function (p) { line(p, 'rgba(255,120,30,0.55)', 3.6); line(p, '#ffb040', 1.4); line(p, '#fff0b0', 0.5); });
          path(function () { X.moveTo(-20, 1); X.quadraticCurveTo(-10, -7, -3, -9.4); }, null, 'rgba(255,255,255,0.35)', 1.4);
        });
        path(ray, null, INK, 2.2);
        path(function () { X.moveTo(23.5, 2.4); X.quadraticCurveTo(12.4, 2.6, 4.8, 9.4); X.moveTo(-23.5, 2.4); X.quadraticCurveTo(-12.4, 2.6, -4.8, 9.4); }, null, 'rgba(255,140,40,0.85)', 1.2);
        [-1, 1].forEach(function (s) { circ(s * 3.6, -8, 1.1, '#ffd040', INK, 0.8); });
        // the loop it hangs from, between its horns
        circ(0, -15.6, 2.4, null, INK, 3.4); circ(0, -15.6, 2.4, null, '#c8a060', 1.5);
      });
      [[50, 52, 1.1], [14, 50, 0.9], [46, 10, 0.8]].forEach(function (e) { circ(e[0], e[1], e[2], '#ffc060', null); });
    });

    // the Kraken's anchor: a ship's anchor, black iron crusted with barnacles, one of its arms wound round the shank and
    // holding on still
    def('c_kraken', function () {
      glow2(32, 34, 26, 'rgba(110,220,200,0.35)');
      at(32, 32, 0.3, function () {
        const iron = function (x0, y0, x1, y1) { return lin(x0, y0, x1, y1, ['#a8a4a0', '#5a5654', '#2a2828']); };
        const arm = function (P, w0, w1, n) { return ribbon2(P, function (q) { return lerp(w0, w1, q); }, n || 20); };
        // the arm where it passes behind the shank
        const back = arm(bez([-5.5, 4], [-3, 1.5], [3, 0.5], [5.5, -2]), 4.6, 3.8);
        path(back.shape, lin(-5, 4, 5, -2, ['#5a2a48', '#3a1a30']), INK, 1.4);
        // the ring, the stock, the shank, the crown and the flukes
        circ(0, -22.4, 3.9, null, INK, 4.8); circ(0, -22.4, 3.9, null, iron(-4, -26, 4, -18), 2.4);
        rr(-2.2, -19, 4.4, 36, 1.8, iron(-2.2, 0, 2.2, 0), INK, 1.8);
        rr(-11.5, -16, 23, 3.8, 1.8, iron(0, -16, 0, -12), INK, 1.6);
        [-1, 1].forEach(function (s) { circ(s * 11.6, -14.1, 1.6, iron(s * 11, -15.5, s * 12, -12.6), INK, 1.2); });
        path(function () { X.moveTo(-15, 6.5); X.quadraticCurveTo(-13.4, 18.4, 0, 19.4); X.quadraticCurveTo(13.4, 18.4, 15, 6.5); X.lineTo(12.2, 8); X.quadraticCurveTo(10.4, 15.2, 0, 15.6); X.quadraticCurveTo(-10.4, 15.2, -12.2, 8); X.closePath(); }, iron(-15, 6, 15, 19), INK, 1.8);
        [-1, 1].forEach(function (s) { poly2([s * 13.6, 9.8, s * 17.8, 1.6, s * 11.4, 4.2, s * 11.6, 7.8], iron(s * 11, 2, s * 18, 10), INK, 1.5); });
        // rust and barnacles
        [[-1, 9, 1.4], [1, -6, 1], [-8, 16, 1.2], [9, 15.4, 1]].forEach(function (r) { circ(r[0], r[1], r[2], 'rgba(150,70,30,0.6)', null); });
        [[-11.4, 13.6, 1.6], [-9.6, 15.8, 1.3], [1.4, 12, 1.2], [12.6, 12.4, 1.1]].forEach(function (b) { circ(b[0], b[1], b[2], '#d8d0c0', INK, 0.9); circ(b[0] + 0.1, b[1] + 0.1, b[2] * 0.42, '#3a3430', null); });
        // the arm in front: up from below, over the shank, round the stock, its tip curled
        const front = arm(bez([16, 24], [9, 21], [-2, 12], [-5.5, 4]), 6.4, 4.6, 24);
        const top = arm(bez([5.5, -2], [7, -6], [-3, -7], [-6, -12]), 3.8, 2.2, 20);
        const tip = arm(bez([-6, -12], [-8, -16], [-3, -20], [-1.5, -17]), 2.2, 0.6, 16);
        [front, top, tip].forEach(function (a) { path(a.shape, lin(-6, -18, 16, 24, ['#9a5a82', '#6a3a5a', '#3a1a32']), INK, 1.6); });
        // its suckers along the inner edge
        [[front, 3, 21, 3], [top, 3, 18, 3], [tip, 2, 13, 3]].forEach(function (g) { for (let i = g[1]; i < g[2]; i += g[3]) { const p = g[0].Z[i], c = g[0].C[i], q = [lerp(p[0], c[0], 0.3), lerp(p[1], c[1], 0.3)], r = Math.max(0.6, Math.hypot(p[0] - c[0], p[1] - c[1]) * 0.42); circ(q[0], q[1], r, '#f0c8dc', 'rgba(60,20,40,0.85)', 0.7); circ(q[0], q[1], r * 0.38, '#8a4a6a', null); } });
        [front, top].forEach(function (a) { trace(a.A.slice(2, a.A.length - 3), 'rgba(255,220,240,0.35)', 1.1); });
      });
      star(51, 13, 2.2, '#d8fff4'); star(12, 51, 1.8, '#d8fff4');
    });

    const MINE = {
      raincloud: { k: 'c_raincloud' }, slime: { k: 'c_slime' }, mosquito: { k: 'c_mosquito' },
      grimoire: { k: 'c_grimoire' }, firemanta: { k: 'c_firemanta' }, kraken: { k: 'c_kraken' },
    };
    for (const id in MINE) TOKENS[id] = MINE[id];
  }
})(typeof window !== 'undefined' ? window : globalThis);
