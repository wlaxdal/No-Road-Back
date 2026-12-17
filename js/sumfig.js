// NO ROAD BACK - summons on the field, part one: lizards, birds, turtles, jellies, foxes and serpents.
// Drawn the way js/figures.js draws: a body radius of 10, facing +x, +y the figure's right.
(function (root) {
  'use strict';
  const G = root.G;
  if (!G || !G.Fig || !G.Fig.lib) return;
  const F = G.Fig, L = F.lib, CUSTOM = F.CUSTOM, KITS = F.KITS;
  const TAU = L.TAU, OUT = L.OUT, PI = Math.PI, mix = L.mix, lerp = L.lerp, clamp01 = L.clamp01, easeOut = L.easeOut, smooth = L.smooth;
  const ell = L.ell, line = L.line, limb = L.limb, poly = L.poly, glow = L.glow, flame = L.flame;
  const sin = Math.sin, cos = Math.cos;

  // ---------------- shared brushes ----------------
  function spine(n) { return { n: 0, x: new Float64Array(n), y: new Float64Array(n), w: new Float64Array(n) }; }
  const AX = new Float64Array(48), AY = new Float64Array(48), BX = new Float64Array(48), BY = new Float64Array(48);
  // a tapering body along a spine (point 0 at the front): one closed path with rounded ends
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
    ctx.closePath(); ctx.fillStyle = fill; ctx.fill(); if (!noStroke) ctx.stroke();
  }
  // the way a spine points at one of its points (towards the front): FX, FY; its right is (-FY, FX)
  let FX = 1, FY = 0;
  function dirAt(q, i) {
    const a = i > 0 ? i - 1 : 0, b = i < q.n - 1 ? i + 1 : q.n - 1;
    const dx = q.x[a] - q.x[b], dy = q.y[a] - q.y[b], d = Math.sqrt(dx * dx + dy * dy) || 1; FX = dx / d; FY = dy / d;
  }
  // the stride: GAMP is 0 standing, up to 1 on the move; GSTEP the phase the legs keep
  let GAMP = 0, GSTEP = 0;
  function gait(S) { GAMP = Math.sqrt(S.walk * S.walk + S.bounce * S.bounce); GSTEP = GAMP > 0 ? S.t * (S.u.moving ? 9.2 : 7.4) + S.id * 1.7 : 0; }
  // a pair of eyes at (x, +-y) that glow; shut when down
  function eyes(ctx, S, x, y, r, col, flare) {
    if (S.down) { ctx.beginPath(); ctx.moveTo(x - r, -y); ctx.lineTo(x + r, -y); ctx.moveTo(x - r, y); ctx.lineTo(x + r, y); ctx.stroke(); return; }
    const c = S.T(col), f = flare || 0;
    glow(ctx, x, -y, r * 2.1 + f, c, 0.34 + f * 0.1); glow(ctx, x, y, r * 2.1 + f, c, 0.34 + f * 0.1);
    ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x, -y, r, 0, TAU); ctx.moveTo(x + r, y); ctx.arc(x, y, r, 0, TAU); ctx.fill();
    ctx.fillStyle = S.T('#ffffff'); ctx.beginPath(); ctx.arc(x + r * 0.25, -y, r * 0.42, 0, TAU); ctx.moveTo(x + r * 0.67, y); ctx.arc(x + r * 0.25, y, r * 0.42, 0, TAU); ctx.fill();
  }
  // the pale flash of a bite or a cut, in front of the jaws
  function snap(ctx, x, y, r, k) {
    if (k <= 0.05) return;
    ctx.beginPath(); ctx.arc(x, y, r, -1.15, 1.15); ctx.arc(x, y, r * 0.55, 1.15, -1.15, true); ctx.closePath();
    ctx.globalAlpha = L.alpha() * 0.6 * k; ctx.fillStyle = '#ffffff'; ctx.fill(); ctx.globalAlpha = L.alpha();
  }
  // a soft see-through fill (for glass-like bells and wings); the outline stays solid
  function veil(ctx, a, fill) { ctx.globalAlpha = L.alpha() * a; ctx.fillStyle = fill; ctx.fill(); ctx.globalAlpha = L.alpha(); ctx.stroke(); }
  const FIRE = ['#ff5a1e', '#ffa62a', '#fff0a0'];
  function fireCols(S, c) { const q = c || FIRE; return [S.T(q[0]), S.T(q[1]), S.T(q[2])]; }

  // ---------------- lizard: the salamander and the basilisk ----------------
  const LZ = spine(16), FEET = new Float64Array(16);
  const SAL_SPOTS = [1, 0.42, 0.62, 2, -0.48, 0.72, 3, 0.36, 0.66, 4, -0.28, 0.58, 6, 0.3, 0.55, 7, -0.32, 0.48, 9, 0.22, 0.4, 10, -0.2, 0.34];
  CUSTOM.lizard = function (ctx, S) {
    const k = S.k, P = S.P, T = S.T, t = S.t, id = S.id, down = S.down, bas = k.v === 'basilisk';
    gait(S);
    const walk = S.walk, bite = S.atk >= 0 ? sin(Math.min(1, S.atk * 1.6) * PI) : 0, crouch = S.wind, cast = S.cast;
    const B = bas ? 1.16 : 1, flare = Math.max(crouch, bite, cast);
    ctx.translate(bite * 2.4 - crouch * 1.3, 0);
    // the spine: the trunk bows with the stride and the tail swings after it
    const n = 14, x0 = 4.4, len = bas ? 19 : 21, ph = GAMP > 0 ? GSTEP : t * 1.7 + id, sway = down ? 0 : GAMP > 0 ? 1 : 0.35, lash = bas ? cast : 0;
    for (let i = 0; i < n; i++) {
      const s = i / (n - 1), tl = Math.max(0, s - 0.42) / 0.58;
      LZ.x[i] = x0 - s * len;
      LZ.y[i] = walk * 1.3 * sin(PI * Math.min(1, s / 0.42)) + sin(ph + PI - tl * 2.6) * tl * 4.2 * sway + lash * 6 * tl * tl + (down ? sin(s * 4 + id) * tl * 4 : 0);
      LZ.w[i] = (s < 0.42 ? 2.3 + 1.2 * sin(PI * s / 0.42) : 2 * Math.pow(1 - tl, 0.85) + 0.3) * B;
    }
    LZ.n = n;
    // legs: out to the side, elbows bent, diagonal pairs stepping together
    const legC = P.clothD;
    for (let j = 0; j < 4; j++) {
      const s = j & 1 ? 1 : -1, hind = j > 1, i = hind ? 5 : 1, fr = hind ? -1 : 1;
      const st = down ? 0 : (hind ? -walk : walk) * s;
      const bx = LZ.x[i], by = LZ.y[i] + s * LZ.w[i] * 0.55;
      const ex = bx + fr * 0.9 + st * 0.9, ey = by + s * (down ? 3.8 : 3.1) * B;
      const fx = bx + fr * (down ? 0.6 : 2.1) + st * 2.5, fy = by + s * (down ? 5.4 : 4.6) * B;
      limb(ctx, bx, by, ex, ey, 1.6 * B, legC); limb(ctx, ex, ey, fx, fy, 1.25 * B, legC);
      FEET[j * 3] = fx; FEET[j * 3 + 1] = fy; FEET[j * 3 + 2] = Math.atan2(s, fr * 1.3);
    }
    ctx.beginPath();
    for (let j = 0; j < 4; j++) for (let q = -1; q <= 1; q++) { const a = FEET[j * 3 + 2] + q * 0.55, l = 1.25 * B; ctx.moveTo(FEET[j * 3], FEET[j * 3 + 1]); ctx.lineTo(FEET[j * 3] + cos(a) * l, FEET[j * 3 + 1] + sin(a) * l); }
    ctx.lineWidth = 1.3; ctx.stroke(); ctx.strokeStyle = legC; ctx.lineWidth = 0.6; ctx.stroke(); ctx.strokeStyle = OUT; ctx.lineWidth = 0.8;
    // the body: pale flanks either side of the back
    ribbon(ctx, LZ, T(k.belly));
    ribbon(ctx, LZ, P.cloth, true, 0.74);
    ribbon(ctx, LZ, P.clothL, true, 0.28);
    const mark = T(k.spot);
    if (!bas) {
      ctx.beginPath();
      for (let j = 0; j < SAL_SPOTS.length; j += 3) { const i = SAL_SPOTS[j]; dirAt(LZ, i); const w = LZ.w[i] * SAL_SPOTS[j + 1], r = SAL_SPOTS[j + 2], x = LZ.x[i] - FY * w, y = LZ.y[i] + FX * w; ctx.moveTo(x + r, y); ctx.arc(x, y, r, 0, TAU); }
      ctx.fillStyle = mark; ctx.fill();
      // a low crest of flame along the spine, blown back, burning in a dark groove
      ribbon(ctx, LZ, mark, true, 0.3);
      if (!down) {
        const c0 = T('#ffa020'), c1 = T('#fff2a0');
        for (let i = 1; i <= 5; i += 2) glow(ctx, LZ.x[i], LZ.y[i], 2.9 + flare, T('#ff7a1e'), 0.22);
        for (let pass = 0; pass < 2; pass++) {
          ctx.beginPath();
          for (let i = 0; i <= 6; i++) {
            dirAt(LZ, i);
            const f = (pass ? 0.55 : 1) * (1.5 + sin(t * 13 + i * 1.9 + id) * 0.4 + sin(t * 7.1 + i * 2.7) * 0.3 + flare * 0.9), wb = pass ? 0.42 : 0.85;
            const bx = LZ.x[i], by = LZ.y[i], rx = -FY, ry = FX, wob = (i % 2 ? 0.7 : -0.7) + sin(t * 9 + i * 1.3 + id) * 0.4;
            const tx = bx - FX * f * 1.6 + rx * wob, ty = by - FY * f * 1.6 + ry * wob;
            ctx.moveTo(bx + rx * wb, by + ry * wb);
            ctx.quadraticCurveTo(bx + FX * 0.9, by + FY * 0.9, bx - rx * wb, by - ry * wb);
            ctx.quadraticCurveTo(bx - FX * f * 0.8 - rx * wb, by - FY * f * 0.8 - ry * wb, tx, ty);
            ctx.quadraticCurveTo(bx - FX * f * 0.8 + rx * wb, by - FY * f * 0.8 + ry * wb, bx + rx * wb, by + ry * wb);
          }
          ctx.fillStyle = pass ? c1 : c0; ctx.fill();
        }
        flame(ctx, LZ.x[n - 1] - 0.4, LZ.y[n - 1], 0.72 + flare * 0.25, t, id + 5, fireCols(S));
      }
    } else {
      // dark chevrons over the back, and a row of spines down it
      ctx.beginPath();
      for (let i = 2; i <= 10; i++) { dirAt(LZ, i); const w = LZ.w[i] * 0.72, x = LZ.x[i], y = LZ.y[i]; ctx.moveTo(x - FX * 0.9 - FY * w, y - FY * 0.9 + FX * w); ctx.lineTo(x + FX * 0.5, y + FY * 0.5); ctx.lineTo(x - FX * 0.9 + FY * w, y - FY * 0.9 - FX * w); }
      ctx.strokeStyle = mark; ctx.lineWidth = 0.9; ctx.stroke(); ctx.strokeStyle = OUT; ctx.lineWidth = 0.8;
      ctx.beginPath();
      for (let i = 3; i <= 9; i += 2) { dirAt(LZ, i); const x = LZ.x[i], y = LZ.y[i], h = (i < 7 ? 2 : 1.5) + flare * 0.4, b = i < 7 ? 0.9 : 0.7; ctx.moveTo(x + FX * 0.4 - FY * b, y + FY * 0.4 + FX * b); ctx.lineTo(x - FX * h, y - FY * h); ctx.lineTo(x + FX * 0.4 + FY * b, y + FY * 0.4 - FX * b); ctx.closePath(); }
      ctx.fillStyle = P.clothD; ctx.fill(); ctx.stroke();
    }
    // the head, on the neck at the front of the spine
    dirAt(LZ, 0);
    ctx.save(); ctx.translate(LZ.x[0], LZ.y[0]); ctx.rotate(Math.atan2(FY, FX) + S.look * 0.5);
    ctx.translate(bite * 1.5 - crouch * 0.6, 0);
    if (bas) {
      // a crown of a frill behind the head, raised when it means to strike
      // seven tines with a web between them, fanned behind the head
      const fr = 1 + flare * 0.2, cr = T(k.crest), A0 = PI * 0.5, AS = PI / 6;
      ctx.beginPath(); ctx.moveTo(1.6, 3.4);
      for (let i = 0; i < 7; i++) { const a = A0 + i * AS, r = (i === 3 ? 5.4 : i % 2 ? 5.1 : 5.6) * fr; ctx.lineTo(0.4 + cos(a - 0.2) * 4 * fr, sin(a - 0.2) * 4 * fr); ctx.lineTo(0.4 + cos(a) * r, sin(a) * r); }
      ctx.lineTo(1.6, -3.4); ctx.closePath(); ctx.fillStyle = cr; ctx.fill(); ctx.stroke();
      ctx.beginPath(); for (let i = 0; i < 7; i++) { const a = A0 + i * AS; ctx.moveTo(0.4 + cos(a) * 2.6, sin(a) * 2.6); ctx.lineTo(0.4 + cos(a) * 4.7 * fr, sin(a) * 4.7 * fr); }
      ctx.strokeStyle = mark; ctx.lineWidth = 0.5; ctx.stroke(); ctx.strokeStyle = OUT; ctx.lineWidth = 0.8;
      if (!down) for (let i = 0; i < 7; i += 2) { const a = A0 + i * AS, r = (i === 3 ? 5.4 : 5.6) * fr; glow(ctx, 0.4 + cos(a) * r, sin(a) * r, 0.55 + flare * 0.3, T(k.eye), 0.95); }
      poly(ctx, [-0.4, -2.5, 2.4, -2.9, 4.8, -1.9, 6.4, -0.7, 6.7, 0, 6.4, 0.7, 4.8, 1.9, 2.4, 2.9, -0.4, 2.5], P.cloth);
      ctx.beginPath(); ctx.ellipse(4.6, 0, 1.6, 1.1, 0, 0, TAU); ctx.fillStyle = P.clothL; ctx.fill();
      line(ctx, 1.8, -2.5, 4.2, -1.3, mark, 0.9); line(ctx, 1.8, 2.5, 4.2, 1.3, mark, 0.9);
      if (!down && flare > 0.15) { ctx.beginPath(); ctx.moveTo(3.4, -1.9); ctx.lineTo(13, -5.6); ctx.lineTo(13, 5.6); ctx.lineTo(3.4, 1.9); ctx.closePath(); ctx.globalAlpha = L.alpha() * 0.16 * flare; ctx.fillStyle = T(k.eye); ctx.fill(); ctx.globalAlpha = L.alpha(); }
      eyes(ctx, S, 3.3, 1.85, 0.62, k.eye, flare * 1.6);
      ctx.fillStyle = T('#1a1410'); ctx.beginPath(); ctx.arc(6, -0.55, 0.3, 0, TAU); ctx.arc(6, 0.55, 0.3, 0, TAU); ctx.fill();
      if (bite > 0.3) { ctx.fillStyle = T('#ffffff'); ctx.beginPath(); ctx.arc(6.3, -1, 0.42, 0, TAU); ctx.arc(6.3, 1, 0.42, 0, TAU); ctx.fill(); }
      snap(ctx, 6.4, 0, 2.6, bite);
    } else {
      ell(ctx, 2.8, 0, 3.4, 2.9, P.cloth);
      ctx.beginPath(); ctx.ellipse(4.2, 0, 1.8, 1.8, 0, 0, TAU); ctx.fillStyle = P.clothL; ctx.fill();
      for (const s of [-1, 1]) ell(ctx, 3.2, s * 1.85, 1.05, 0.95, P.clothD);
      eyes(ctx, S, 3.35, 1.85, 0.6, k.eye, flare);
      ctx.fillStyle = T('#3a140a'); ctx.beginPath(); ctx.arc(5.6, -0.6, 0.28, 0, TAU); ctx.arc(5.6, 0.6, 0.28, 0, TAU); ctx.fill();
      if (bite > 0.3) { ctx.fillStyle = T('#ffffff'); ctx.beginPath(); ctx.arc(5.9, -1, 0.4, 0, TAU); ctx.arc(5.9, 1, 0.4, 0, TAU); ctx.fill(); }
      snap(ctx, 6, 0, 2.5, bite);
      if (!down && (cast > 0 || crouch > 0.2)) flame(ctx, 6.8 + cast * 2.6, 0, 0.35 + cast * 0.75 + crouch * 0.2, t, id + 2, fireCols(S));
    }
    ctx.restore();
  };

  // ---------------- bird: the owl, the lark, the hawk and the simurgh ----------------
  const BIRD = {
    owl: { span: 15.5, x0: 0.4, back: 2.2, ch: 6.2, bow: 2.6, rnd: 1, n: 7, rate: 6.2 },
    lark: { span: 11.5, x0: 0.8, back: 4.4, ch: 3.4, bow: 0.8, rnd: 0.2, n: 5, rate: 11.5 },
    hawk: { span: 16.5, x0: 0.8, back: 6.8, ch: 4.6, bow: 1, rnd: 0, n: 6, rate: 7 },
    simurgh: { span: 17, x0: 0.6, back: 4.8, ch: 6.6, bow: 2.8, rnd: 0.6, n: 8, rate: 4 },
  };
  // one feathered wing from the shoulder: s the side, f how far it is spread, sw how far it is swept back
  function fwing(ctx, s, o, f, sw, c0, c1) {
    const sp = o.span * f, x0 = o.x0, n = o.n;
    const wx = x0 + 1.3 - sw * 0.3, wy = s * sp * 0.46, tx = x0 - o.back - sw, ty = s * sp, rx = x0 - o.ch, ry = s * 1.7;
    ctx.beginPath(); ctx.moveTo(x0 + 0.9, s * 1.5);
    ctx.quadraticCurveTo(x0 + 2.1 - sw * 0.1, s * sp * 0.2, wx, wy);
    ctx.quadraticCurveTo(x0 + 0.6 - sw * 0.6 + o.rnd * 1.4, s * sp * (0.84 + o.rnd * 0.12), tx, ty);
    let px = tx, py = ty;
    for (let i = 1; i <= n; i++) {
      const q = i / n, qx = lerp(tx, rx, q) - sin(q * PI) * o.bow, qy = lerp(ty, ry, q);
      ctx.lineTo((px + qx) / 2 + 0.9, (py + qy) / 2); ctx.lineTo(qx, qy); px = qx; py = qy;
    }
    ctx.closePath(); ctx.fillStyle = c0; ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x0 + 0.9, s * 1.7); ctx.quadraticCurveTo(x0 + 1.8 - sw * 0.1, s * sp * 0.2, wx, wy);
    ctx.quadraticCurveTo(x0 - 0.8 - sw * 0.5, s * sp * 0.58, x0 - o.ch * 0.5, s * 1.7); ctx.closePath(); ctx.fillStyle = c1; ctx.fill();
  }
  // a fan of n tail feathers from (x, y), pointing back
  function fan(ctx, x, y, n, spread, r, col, sway) {
    const hw = spread / Math.max(1, n - 1) * 0.5;
    ctx.beginPath(); ctx.moveTo(x + 0.4, y - 1.2);
    for (let i = 0; i < n; i++) {
      const a = PI + spread / 2 - (n > 1 ? i * spread / (n - 1) : spread / 2) + sway;
      if (i) ctx.lineTo(x + cos(a + hw) * r * 0.84, y + sin(a + hw) * r * 0.84);
      ctx.lineTo(x + cos(a + hw * 0.62) * r, y + sin(a + hw * 0.62) * r); ctx.lineTo(x + cos(a - hw * 0.62) * r, y + sin(a - hw * 0.62) * r);
    }
    ctx.lineTo(x + 0.4, y + 1.2); ctx.closePath(); ctx.fillStyle = col; ctx.fill(); ctx.stroke();
  }
  CUSTOM.bird = function (ctx, S) {
    const k = S.k, v = k.v, o = BIRD[v], P = S.P, T = S.T, t = S.t, id = S.id, down = S.down;
    const atk = S.atk, hit = atk >= 0 ? (atk < 0.3 ? easeOut(atk / 0.3) : 1 - smooth((atk - 0.3) / 0.7)) : 0, wind = S.wind, cast = S.cast;
    let fl = down ? 0 : sin(t * o.rate + id * 1.3);
    if (v === 'hawk' && !down) fl *= 0.3 + 0.7 * Math.max(0, sin(t * 0.8 + id));             // glides between beats
    // wings: spread on the downstroke, drawn in and back on the up; raised and back to gather a strike, flung forward with it
    const f = down ? 1 : 0.8 + 0.2 * fl - wind * 0.16 + hit * 0.06, sw = down ? 0.6 : (1 - fl) * 1.1 + wind * 2.2 - hit * 2.6;
    ctx.translate(hit * 1.4 - wind * 0.8, 0);
    const sway = down ? 0 : sin(t * 1.3 + id) * 0.06, glo = k.glow ? T(k.glow) : null;
    if (glo && !down) glow(ctx, 0, 0, 10 + sin(t * 2.4 + id) * 0.8 + cast * 3, glo, 0.08 + cast * 0.12);
    // ---- what trails behind
    if (v === 'owl') fan(ctx, -2.6, 0, 5, 0.9, 6.4, P.clothD, sway);
    else if (v === 'lark') fan(ctx, -2.8, 0, 2, 0.34, 9.6, P.clothD, sway * 2);
    else if (v === 'hawk') { fan(ctx, -2.8, 0, 4, 0.5, 7, P.cloth, sway); ctx.beginPath(); ctx.arc(-2.8, 0, 5.9, PI - 0.3 + sway, PI + 0.3 + sway); ctx.strokeStyle = P.clothD; ctx.lineWidth = 1; ctx.stroke(); ctx.strokeStyle = OUT; ctx.lineWidth = 0.8; }
    else {
      // the simurgh's plumes: long stems, a vane and an eye at the end of each, gold and crimson by turns
      for (let i = 0; i < 5; i++) {
        const sd = i - 2, wv = down ? 0 : 1, len = 19 - Math.abs(sd) * 2.2 + cast * 1.5, a = PI + sd * (0.27 + cast * 0.08) + sway + sin(t * 1.7 + i * 0.9 + id) * 0.07 * wv;
        const ex = -2.6 + cos(a) * len, ey = sin(a) * len + sin(t * 2.2 + i * 1.4) * 1.3 * wv, cx = -2.6 + cos(a) * len * 0.5, cy = sin(a) * len * 0.5 - sin(t * 2.2 + i * 1.4 + 1.2) * 1.1 * wv;
        const col = T(i % 2 ? k.plume : k.trim), ra = Math.atan2(ey - cy, ex - cx);
        ctx.beginPath(); ctx.moveTo(-2.6, 0); ctx.quadraticCurveTo(cx, cy, ex, ey); ctx.strokeStyle = OUT; ctx.lineWidth = 1.5; ctx.stroke(); ctx.strokeStyle = col; ctx.lineWidth = 0.7; ctx.stroke(); ctx.strokeStyle = OUT; ctx.lineWidth = 0.8;
        ell(ctx, (cx + ex) / 2 - cos(ra) * 0.4, (cy + ey) / 2 - sin(ra) * 0.4, len * 0.27, 1.5, col, ra);
        ell(ctx, ex, ey, 2.4, 1.95, T(k.trim), ra);
        ctx.beginPath(); ctx.ellipse(ex + cos(ra) * 0.1, ey + sin(ra) * 0.1, 1.3, 1.05, ra, 0, TAU); ctx.fillStyle = P.cloth; ctx.fill();
        ctx.fillStyle = T('#1a2a6a'); ctx.beginPath(); ctx.arc(ex + cos(ra) * 0.25, ey + sin(ra) * 0.25, 0.6, 0, TAU); ctx.fill();
        if (!down) glow(ctx, ex, ey, 2.8 + cast * 1.4, glo, 0.2 + cast * 0.3);
      }
    }
    // ---- wings
    for (const s of [-1, 1]) {
      fwing(ctx, s, o, f, sw, v === 'simurgh' ? P.cloth : P.cloth, v === 'owl' ? P.clothL : v === 'hawk' ? P.clothL : T(k.trim));
      const sp = o.span * f, x0 = o.x0;
      if (v === 'owl') {
        ctx.beginPath();
        for (const q of [0.3, 0.48, 0.66, 0.84]) { const lx = x0 + 1 - sw * 0.3 - Math.max(0, q - 0.46) * (o.back + sw + 1.6) * 1.6; ctx.moveTo(lx - 1.2, s * sp * q); ctx.lineTo(lx - 1.2 - lerp(3.8, 1.6, q), s * sp * (q + 0.02)); }
        ctx.strokeStyle = T(k.bar); ctx.lineWidth = 0.75; ctx.stroke(); ctx.strokeStyle = OUT; ctx.lineWidth = 0.8;
      } else if (v === 'hawk') {
        const bc = T(k.bolt), fk = down ? 0 : 0.6 + 0.4 * sin(t * 17 + s * 2 + id);
        ctx.beginPath(); ctx.moveTo(x0 - 0.6, s * 2.4); ctx.lineTo(x0 - 1.9 - sw * 0.35, s * sp * 0.36); ctx.lineTo(x0 - 0.9 - sw * 0.55, s * sp * 0.5); ctx.lineTo(x0 - 3.6 - sw * 0.8, s * sp * 0.8);
        ctx.strokeStyle = OUT; ctx.lineWidth = 1.5; ctx.stroke(); ctx.strokeStyle = bc; ctx.lineWidth = 0.75; ctx.stroke(); ctx.strokeStyle = OUT; ctx.lineWidth = 0.8;
        if (!down) { glow(ctx, x0 - 1.4 - sw * 0.45, s * sp * 0.44, 1.8 + wind * 1.5, bc, 0.3 * fk + wind * 0.25); if (fk > 0.85 || wind > 0.3) { const tx = x0 - o.back - sw, a = Math.floor(t * 14 + s) * 2.3 + id; line(ctx, tx, s * sp, tx + cos(a) * 2.2, s * sp + sin(a) * 2.2, bc, 0.5); } }
      } else if (v === 'simurgh') {
        // crimson flight feathers along the trailing edge
        ctx.beginPath(); for (let i = 2; i <= 6; i++) { const q = i / 8, qx = lerp(o.x0 - o.back - sw, o.x0 - o.ch, q) - sin(q * PI) * o.bow + 0.9, qy = lerp(s * sp, s * 1.7, q); ctx.moveTo(qx + 1.6, qy); ctx.lineTo(qx - 0.2, qy); }
        ctx.strokeStyle = T(k.plume); ctx.lineWidth = 1.2; ctx.stroke(); ctx.strokeStyle = OUT; ctx.lineWidth = 0.8;
      }
    }
    // ---- body and head
    const lk = S.look * (v === 'owl' ? 1.4 : 0.6);
    if (v === 'owl') {
      ell(ctx, -0.6, 0, 5.2, 4.2, P.cloth);
      ctx.beginPath(); for (const q of [-2.6, -0.8, 1]) { ctx.moveTo(q - 1.2, -2.2); ctx.lineTo(q, 0); ctx.lineTo(q - 1.2, 2.2); } ctx.strokeStyle = T(k.bar); ctx.lineWidth = 0.7; ctx.stroke(); ctx.strokeStyle = OUT; ctx.lineWidth = 0.8;
      ctx.save(); ctx.translate(3.6, 0); ctx.rotate(lk);
      for (const s of [-1, 1]) poly(ctx, [0.6, s * 2.6, -1.6, s * 4.4, -0.4, s * 2], P.clothD);                // ear tufts
      ell(ctx, 0.4, 0, 3.6, 3.9, P.cloth);
      for (const s of [-1, 1]) ell(ctx, 1.7, s * 1.5, 2, 1.8, T(k.trim));                                       // the face disc
      eyes(ctx, S, 2.2, 1.5, 0.95, k.eye, wind * 1.2 + cast);
      if (!down) { ctx.fillStyle = T('#1a1008'); ctx.beginPath(); ctx.arc(2.45, -1.5, 0.42, 0, TAU); ctx.arc(2.45, 1.5, 0.42, 0, TAU); ctx.fill(); }
      poly(ctx, [3.4, -0.5, 4.6, 0, 3.4, 0.5], T(k.beak));
      ctx.restore();
    } else if (v === 'lark') {
      ell(ctx, -0.4, 0, 4.4, 2.5, P.cloth);
      ell(ctx, 2.2, 0, 1.9, 2.15, P.trim);                                                                     // the rose breast
      ctx.save(); ctx.translate(3.9, 0); ctx.rotate(lk);
      poly(ctx, [0.6, -0.7, -2.6, -0.6, -1.6, 0, -2.8, 0.55, 0.6, 0.7], P.clothD);                              // the crest, swept back
      ell(ctx, 0, 0, 2.1, 1.9, P.cloth);
      const sing = atk >= 0 ? sin(Math.min(1, atk * 3) * PI) : 0;
      poly(ctx, [1.7, -0.45 - sing * 0.5, 4.2, -sing * 0.7, 1.7, 0.1], T(k.beak)); poly(ctx, [1.7, -0.1, 4.2, sing * 0.7, 1.7, 0.45 + sing * 0.5], T(k.beak));
      eyes(ctx, S, 0.8, 1.05, 0.38, k.eye, cast);
      ctx.restore();
      if (!down) for (let i = 0; i < 3; i++) { const ph = (t * 0.8 + i / 3 + id * 0.13) % 1; glow(ctx, -4 - ph * 9, sin(t * 3 + i * 2.1) * 3.4, 0.9 * (1 - ph) + 0.3, glo, 0.8 * (1 - ph)); }
    } else if (v === 'hawk') {
      ell(ctx, -0.4, 0, 4.8, 2.9, P.cloth);
      ctx.beginPath(); ctx.ellipse(1.4, 0, 2.2, 2.2, 0, -1.2, 1.2); ctx.closePath(); ctx.fillStyle = P.trim; ctx.fill();          // the pale chest
      ctx.save(); ctx.translate(3.8, 0); ctx.rotate(lk);
      ell(ctx, 0, 0, 2.5, 2.3, P.cloth);
      for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(0.9, s * 1.3, 1.1, 0.8, 0, 0, TAU); ctx.fillStyle = P.trim; ctx.fill(); }
      poly(ctx, [1.9, -0.8, 4.5, 0, 1.9, 0.8], T(k.beak)); ell(ctx, 2, 0, 0.55, 0.85, T(k.bolt));
      eyes(ctx, S, 0.9, 1.25, 0.5, k.eye, wind + cast);
      ctx.restore();
    } else {
      ell(ctx, -0.6, 0, 5.4, 3.4, P.cloth);
      ctx.beginPath(); for (const q of [-2.8, -1, 0.8]) { ctx.moveTo(q - 1, -1.6); ctx.quadraticCurveTo(q + 0.6, 0, q - 1, 1.6); } ctx.strokeStyle = T(k.trim); ctx.lineWidth = 0.7; ctx.stroke(); ctx.strokeStyle = OUT; ctx.lineWidth = 0.8;
      ctx.save(); ctx.translate(4, 0); ctx.rotate(lk);
      ctx.beginPath(); for (const s of [-1, 0, 1]) { ctx.moveTo(0, 0); ctx.lineTo(-2.4, s * 1.9); } ctx.strokeStyle = OUT; ctx.lineWidth = 1.2; ctx.stroke(); ctx.strokeStyle = T(k.trim); ctx.lineWidth = 0.5; ctx.stroke(); ctx.strokeStyle = OUT; ctx.lineWidth = 0.8;
      for (const s of [-1, 0, 1]) ell(ctx, -2.5, s * 2, 0.6, 0.6, T(k.trim));                                   // the crest
      ell(ctx, 0, 0, 2.6, 2.4, P.cloth);
      poly(ctx, [2, -0.75, 4.6, 0, 2, 0.75], T(k.beak));
      eyes(ctx, S, 1, 1.3, 0.5, k.eye, cast * 1.5);
      ctx.restore();
    }
    if (down) return;
    // ---- the strike
    if (v === 'owl' && atk >= 0 && atk < 0.7) {
      for (let i = -1; i <= 1; i++) { const x = 6 + atk * 17 - Math.abs(i) * 1.4, y = i * (2.2 + atk * 3); glow(ctx, x + 1.6, y, 1.4, T(k.eye), 0.5 * (1 - atk)); line(ctx, x - 1.6, y, x + 1.6, y, T(k.bar), 0.7); poly(ctx, [x + 1.4, y - 0.5, x + 2.8, y, x + 1.4, y + 0.5], T(k.trim), true); }
    } else if (v === 'lark' && atk >= 0) {
      for (let i = 0; i < 3; i++) { const q = atk * 1.4 - i * 0.2; if (q <= 0 || q >= 1) continue; ctx.beginPath(); ctx.arc(6, 0, 2 + q * 9, -0.75, 0.75); ctx.strokeStyle = i % 2 ? P.trim : glo; ctx.globalAlpha = L.alpha() * (1 - q); ctx.lineWidth = 0.9; ctx.stroke(); }
      ctx.globalAlpha = L.alpha(); ctx.strokeStyle = OUT; ctx.lineWidth = 0.8;
    } else if (v === 'hawk' && atk >= 0 && atk < 0.5) {
      const bc = T(k.bolt), q = Math.min(1, atk * 4), seed = Math.floor(t * 24);
      ctx.beginPath(); ctx.moveTo(8, 0); for (let i = 1; i <= 5; i++) ctx.lineTo(8 + i * 3 * q, ((seed * 7 + i * 13) % 5 - 2) * 0.9 * q);
      ctx.strokeStyle = bc; ctx.globalAlpha = L.alpha() * (1 - atk * 2); ctx.lineWidth = 1.1; ctx.stroke(); ctx.globalAlpha = L.alpha(); ctx.strokeStyle = OUT; ctx.lineWidth = 0.8;
      glow(ctx, 8.5, 0, 2.6 + q * 2, bc, 0.5 * (1 - atk * 2));
    } else if (v === 'simurgh' && hit > 0) { glow(ctx, 8, 0, 2.5 + hit * 4, glo, 0.55 * hit); glow(ctx, 8, 0, 1.2 + hit * 1.5, T('#ffffff'), 0.8 * hit); }
    if (cast > 0 && glo) { ctx.beginPath(); ctx.arc(0, 0, 8 + (1 - cast) * 7, 0, TAU); ctx.strokeStyle = glo; ctx.globalAlpha = L.alpha() * cast * 0.8; ctx.lineWidth = 0.9; ctx.stroke(); ctx.globalAlpha = L.alpha(); ctx.strokeStyle = OUT; ctx.lineWidth = 0.8; }
  };

  // ---------------- turtle: the mossback, the dragon turtle and the world turtle ----------------
  const DSC = [-1.2, -0.9, -1.4, 0.8, -0.2, 0], TUFTS = [-4.4, 4.3, 2.6, -4.6, -6.4, -2.4, 5, 3.4, -2.6, -4.8], STONES = [3, 2.2, 4.4, 1.6, -1.6, 3.4];
  const TREES = [-4.2, -2.6, 1.5, -5.8, 0.4, 1.25, -3.4, 2.6, 1.3, -0.8, -4.2, 1.2, -6.3, -2.4, 1, -2.4, -0.4, 1.15, 2.6, -3.2, 1.05, -4.6, 4.6, 0.95];
  CUSTOM.turtle = function (ctx, S) {
    const k = S.k, v = k.v, P = S.P, T = S.T, t = S.t, id = S.id, down = S.down;
    gait(S);
    const walk = S.walk, bite = S.atk >= 0 ? sin(Math.min(1, S.atk * 1.6) * PI) : 0, wind = S.wind, cast = S.cast;
    const dragon = v === 'dragon', world = v === 'world', tuck = down ? 0.75 : dragon ? 0 : cast * 0.8;
    const skin = T(k.skin), skinD = T(mix(k.skin, '#000000', 0.28)), rx = world ? 8.8 : 8.3, ry = world ? 7.6 : 7.1, cx = -0.6;
    ctx.translate(bite * 0.8 - wind * 0.5, 0);
    // legs, stubby and clawed, diagonal pairs together; the tail
    ctx.fillStyle = skin;
    for (let j = 0; j < 4; j++) {
      const s = j & 1 ? 1 : -1, hind = j > 1, st = (hind ? -walk : walk) * s * 1.5 * (1 - tuck);
      const lx = (hind ? -5.4 : 4.6) + st, ly = s * ((hind ? 5.5 : 5.9) + 1.7 * (1 - tuck));
      ell(ctx, lx, ly, 2.5, 2, skin, hind ? -s * 0.5 : s * 0.45);
      ctx.fillStyle = T('#e8dcc0'); ctx.beginPath();
      for (let c = -1; c <= 1; c++) { const a = (hind ? PI - s * 0.9 : s * 0.75) + c * 0.45, x = lx + cos(a) * 2.3, y = ly + sin(a) * 1.9; ctx.moveTo(x + 0.45, y); ctx.arc(x, y, 0.45, 0, TAU); }
      ctx.fill();
    }
    const tsw = down ? 0.6 : sin(t * 2 + id) * 0.5 + walk * 0.4;
    poly(ctx, [-rx + 0.4, -1.1, -rx - 2.6, tsw, -rx + 0.4, 1.1], skin);
    // ---- the head, on its neck from under the shell (the dragon's lies over the rim)
    const head = function () {
      const hx = (dragon ? 9.6 : 8.9) + bite * 2.6 - wind * 0.8 - tuck * 3.6 + walk * 0.35, hs = (world ? 1.08 : 1) * (1 - tuck * 0.2);
      ctx.save(); ctx.rotate(S.look * 0.12);
      limb(ctx, 5.4, 0, hx - 1.2, 0, 2.8 * hs, skin);
      ctx.translate(hx, 0); ctx.scale(hs, hs);
      if (dragon) {
        const wh = T(k.whisker), wv = down ? 0 : sin(t * 3 + id) * 0.8;
        for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(2.6, s * 1.1); ctx.bezierCurveTo(1.4, s * 3.6, -1.6, s * (2.4 + wv * s), -4.4, s * (4.4 - wv * s)); ctx.strokeStyle = OUT; ctx.lineWidth = 1.2; ctx.stroke(); ctx.strokeStyle = wh; ctx.lineWidth = 0.5; ctx.stroke(); }
        ctx.strokeStyle = OUT; ctx.lineWidth = 0.8;
        for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(-0.8, s * 1.4); ctx.quadraticCurveTo(-2.4, s * 2.8, -4.2, s * 2.6); ctx.quadraticCurveTo(-2.4, s * 2, -0.2, s * 0.8); ctx.closePath(); ctx.fillStyle = T(k.trim); ctx.fill(); ctx.stroke(); }
        ell(ctx, 0, 0, 3, 2.3, skin);
        ell(ctx, 2.5, 0, 1.7, 1.55 + bite * 0.5, T(mix(k.skin, '#ffffff', 0.18)));
        ctx.fillStyle = skinD; ctx.beginPath(); for (let i = 0; i < 6; i += 2) { ctx.moveTo(DSC[i] + 0.4, DSC[i + 1]); ctx.arc(DSC[i], DSC[i + 1], 0.4, 0, TAU); } ctx.fill();
        eyes(ctx, S, 0.9, 1.45, 0.5, k.eye, wind + cast);
        ctx.fillStyle = T('#1a1410'); ctx.beginPath(); ctx.arc(3.7, -0.6, 0.3, 0, TAU); ctx.arc(3.7, 0.6, 0.3, 0, TAU); ctx.fill();
        if (bite > 0.3) { ctx.fillStyle = T('#ffffff'); ctx.beginPath(); ctx.arc(3.9, -1.1, 0.4, 0, TAU); ctx.arc(3.9, 1.1, 0.4, 0, TAU); ctx.fill(); }
        snap(ctx, 4, 0, 2.6, bite);
        if (!down && cast > 0) for (let i = 0; i < 4; i++) { const ph = clamp01(1 - cast + i * 0.12); glow(ctx, 4.5 + ph * 9, sin(i * 2.1 + t * 5) * ph * 2.5, 1.2 + ph * 2.8, T('#f0f4f8'), 0.5 * cast * (1 - ph * 0.5)); }
      } else {
        ell(ctx, 0, 0, world ? 2.9 : 2.6, world ? 2.6 : 2.3, skin);
        ctx.beginPath(); ctx.ellipse(1.2, 0, 1.3, 1.6, 0, 0, TAU); ctx.fillStyle = T(mix(k.skin, '#ffffff', 0.15)); ctx.fill();
        if (world) { line(ctx, -0.2, -1.9, 1.4, -1.2, skinD, 0.9); line(ctx, -0.2, 1.9, 1.4, 1.2, skinD, 0.9); ctx.fillStyle = T(k.grove); ctx.beginPath(); ctx.arc(-1.2, 0.6, 0.6, 0, TAU); ctx.arc(-0.6, -1.1, 0.45, 0, TAU); ctx.fill(); }
        eyes(ctx, S, 0.8, 1.4, 0.45, k.eye, cast);
        poly(ctx, [2.3, -0.9, 3.1, 0, 2.3, 0.9], T('#d8d0b0'), true);
        snap(ctx, 3, 0, 2.3, bite);
      }
      ctx.restore();
    };
    if (!dragon) head();
    // the shell: a dark rim, the dome, its seams and the row of plates down the middle
    ell(ctx, cx, 0, rx, ry, dragon ? T(k.trim) : P.clothD);
    ctx.beginPath(); ctx.ellipse(cx, 0, rx - 1.4, ry - 1.4, 0, 0, TAU); ctx.fillStyle = P.cloth; ctx.fill();
    const ex = rx - 1.4, ey = ry - 1.4;
    ctx.beginPath();
    for (let i = 0; i < 14; i++) { const a = i * TAU / 14 + 0.11; ctx.moveTo(cx + cos(a) * ex, sin(a) * ey); ctx.lineTo(cx + cos(a) * rx, sin(a) * ry); }
    for (const x of [4.9, 1.25, -2.45, -6.1]) for (const s of [-1, 1]) { const q = (x + 0.6 * Math.sign(x) - cx) / ex; ctx.moveTo(x, s * (Math.abs(x) > 4.5 ? 0.6 : 2.1)); ctx.lineTo(x + 0.6 * Math.sign(x), s * ey * Math.sqrt(Math.max(0, 1 - q * q))); }
    ctx.strokeStyle = P.clothD; ctx.lineWidth = 0.6; ctx.stroke();
    ctx.lineWidth = 0.55; ctx.strokeStyle = P.clothD;
    for (const x of [3.1, -0.6, -4.3]) poly(ctx, [x + 1.9, 0, x + 1.1, -2.1, x - 1.1, -2.1, x - 1.9, 0, x - 1.1, 2.1, x + 1.1, 2.1], P.clothL);
    ctx.strokeStyle = OUT; ctx.lineWidth = 0.8;
    glow(ctx, cx - 1.6, -2, 3.2, T('#ffffff'), 0.1);
    const lit = down ? 0 : 0.6 + sin(t * 2.6 + id) * 0.2 + cast * 0.6;
    if (v === 'moss') {
      // tufts of moss and a sprouting sprig with a bud that glows
      const moss = T(k.moss), mossD = T(mix(k.moss, '#000000', 0.35)), mossL = T(mix(k.moss, '#ffffff', 0.35));
      for (let n = 0; n < 10; n += 2) {
        const q0 = TUFTS[n], q1 = TUFTS[n + 1];
        for (let p = 0; p < 2; p++) { ctx.beginPath(); for (let i = 0; i < 4; i++) { const x = q0 + cos(i * 2.1 + q1) * 0.9 - p * 0.25, y = q1 + sin(i * 2.1 + q1) * 0.8 - p * 0.25, r = (0.85 + (i % 2) * 0.35) * (p ? 0.8 : 1.05); ctx.moveTo(x + r, y); ctx.arc(x, y, r, 0, TAU); } ctx.fillStyle = p ? moss : mossD; ctx.fill(); }
        ctx.fillStyle = mossL; ctx.beginPath(); ctx.arc(q0 - 0.5, q1 - 0.4, 0.42, 0, TAU); ctx.fill();
      }
      // the sprig: a stem and two leaves, swaying, with a bud of light
      const sw = down ? 0.5 : sin(t * 1.8 + id) * 0.22, bx = -1.6, by = 0.4, sx = bx + cos(0.6 + sw) * 3, sy = by + sin(0.6 + sw) * 3, sprig = T('#a8e060');
      line(ctx, bx, by, sx, sy, OUT, 1.3); line(ctx, bx, by, sx, sy, T('#6a9a2a'), 0.6);
      ell(ctx, sx - 0.4, sy - 1, 1.4, 0.65, sprig, 1.9 + sw); ell(ctx, sx + 0.6, sy + 0.7, 1.3, 0.6, sprig, 0.2 + sw);
      if (!down) { glow(ctx, sx + 0.3, sy - 0.1, 1.7 + cast * 1.5, T('#e8ff9a'), 0.45 * lit); glow(ctx, sx + 0.3, sy - 0.1, 0.55, T('#ffffd0'), 0.95); }
    } else if (dragon) {
      // gold spikes round the rim and down the plates, raked back
      const gold = T(k.trim);
      ctx.beginPath();
      for (let i = 0; i < 14; i++) { const a = i * TAU / 14 + 0.11 + PI / 14, c = cos(a), s = sin(a); ctx.moveTo(cx + cos(a - 0.17) * (rx - 0.2), sin(a - 0.17) * (ry - 0.2)); ctx.lineTo(cx + c * (rx + 1.5) - 0.5, s * (ry + 1.5)); ctx.lineTo(cx + cos(a + 0.17) * (rx - 0.2), sin(a + 0.17) * (ry - 0.2)); ctx.closePath(); }
      for (const x of [3.1, -0.6, -4.3]) { ctx.moveTo(x + 1, -0.9); ctx.lineTo(x - 2.2, 0); ctx.lineTo(x + 1, 0.9); ctx.closePath(); for (const s of [-1, 1]) { ctx.moveTo(x + 1.1, s * 3.5); ctx.lineTo(x - 1.6, s * 5.2); ctx.lineTo(x - 0.3, s * 2.7); ctx.closePath(); } }
      ctx.fillStyle = gold; ctx.fill(); ctx.stroke();
      if (!down) for (const x of [3.1, -0.6, -4.3]) glow(ctx, x - 0.4, 0, 1.6, T('#ffe08a'), 0.25 * lit);
    } else {
      // a grove of small trees and a stone shrine with its lamp lit
      const leaf = T(k.grove), leafD = T(mix(k.grove, '#000000', 0.3)), leafL = T(mix(k.grove, '#ffffff', 0.3));
      const sx = 0.4, sy = 2.4;
      ctx.fillStyle = T('#d8d0b8'); ctx.beginPath(); for (let i = 0; i < 6; i += 2) { ctx.moveTo(STONES[i] + 0.5, STONES[i + 1]); ctx.arc(STONES[i], STONES[i + 1], 0.5, 0, TAU); } ctx.fill();
      ctx.lineWidth = 0.6;
      for (let i = 0; i < TREES.length; i += 3) { const x = TREES[i], y = TREES[i + 1], r = TREES[i + 2], sw = down ? 0 : sin(t * 1.4 + i + id) * 0.12; ell(ctx, x + sw, y, r * 1.1, r, leafD); ctx.beginPath(); ctx.arc(x + sw + 0.25, y - 0.2, r * 0.72, 0, TAU); ctx.fillStyle = leaf; ctx.fill(); ctx.beginPath(); ctx.arc(x + sw + 0.45, y - 0.4, r * 0.32, 0, TAU); ctx.fillStyle = leafL; ctx.fill(); }
      ctx.lineWidth = 0.8;
      // the shrine: stone walls under a roof whose eaves turn up at the corners
      poly(ctx, [sx - 1.5, sy - 1.5, sx + 1.5, sy - 1.5, sx + 1.5, sy + 1.5, sx - 1.5, sy + 1.5], T('#b0aa9c'));
      const e = 2.4, m = 2.05;
      poly(ctx, [sx - e, sy - e, sx, sy - m, sx + e, sy - e, sx + m, sy, sx + e, sy + e, sx, sy + m, sx - e, sy + e, sx - m, sy], T('#8a8494'));
      ctx.beginPath(); ctx.moveTo(sx - e, sy - e); ctx.lineTo(sx + e, sy + e); ctx.moveTo(sx + e, sy - e); ctx.lineTo(sx - e, sy + e); ctx.strokeStyle = T('#5a5666'); ctx.lineWidth = 0.55; ctx.stroke(); ctx.strokeStyle = OUT; ctx.lineWidth = 0.8;
      ell(ctx, sx, sy, 0.6, 0.6, T('#e0c870'));
      if (!down) { glow(ctx, sx + 2.4, sy, 1.9 + cast * 2, T('#ffd890'), 0.4 * lit); glow(ctx, sx + 2.4, sy, 0.55, T('#fff4d0'), 1); for (let i = 0; i < 3; i++) { const ph = (t * 0.35 + i / 3 + id * 0.1) % 1; glow(ctx, -3 + sin(i * 2.3 + t * 0.7) * 3, -1 + cos(i * 1.7) * 2.6 - ph * 3, 0.5 + ph * 0.3, T('#e8ffd0'), 0.8 * (1 - ph)); } }
    }
    if (cast > 0 && !down) { ctx.beginPath(); ctx.ellipse(cx, 0, rx + 1.4 + (1 - cast) * 3, ry + 1.4 + (1 - cast) * 3, 0, 0, TAU); ctx.strokeStyle = T(k.ward); ctx.globalAlpha = L.alpha() * cast * 0.8; ctx.lineWidth = 1.1; ctx.stroke(); ctx.globalAlpha = L.alpha(); ctx.strokeStyle = OUT; ctx.lineWidth = 0.8; }
    if (dragon) head();
  };

  // ---------------- jelly: the lantern jelly and the abyssal medusa ----------------
  // a bell with a scalloped edge, as one path
  function bell(ctx, rx, ry, n, dip) {
    ctx.beginPath(); ctx.moveTo(rx, 0);
    for (let i = 1; i <= n; i++) { const a = i * TAU / n, am = a - PI / n; ctx.quadraticCurveTo(cos(am) * rx * (1 + dip), sin(am) * ry * (1 + dip), cos(a) * rx, sin(a) * ry); }
    ctx.closePath();
  }
  CUSTOM.jelly = function (ctx, S) {
    const k = S.k, P = S.P, T = S.T, t = S.t, id = S.id, down = S.down, deep = k.v === 'abyssal';
    const atk = S.atk, hit = atk >= 0 ? sin(Math.min(1, atk * 1.6) * PI) : 0, wind = S.wind, cast = S.cast;
    const R = deep ? 7.4 : 6.6, pu = down ? 0 : sin(t * (deep ? 1.9 : 2.6) + id), sq = pu * 0.07 + hit * 0.12 - wind * 0.07;
    const rx = R * (1 - sq * 0.8) * (down ? 1.1 : 1), ry = R * (1 - sq) * (down ? 1.1 : 1);
    const glo = T(k.glow), core = T(k.core);
    if (!down) glow(ctx, 0, 0, R * 1.6 + cast * 4, glo, 0.12 + cast * 0.12);
    // tendrils drift behind, drawn straighter with each beat; the frilled arms in the middle
    const n = deep ? 9 : 7, len = deep ? 15 : 8.5;
    for (let i = 0; i < n + 2; i++) {
      const arm = i >= n, q = arm ? (i - n - 0.5) * 0.3 : i / (n - 1) - 0.5, a = PI + q * 1.7, bx = cos(a) * rx * (arm ? 0.3 : 0.8), by = sin(a) * ry * (arm ? 0.3 : 0.8);
      const Ln = (arm ? len * 0.62 : len * (0.75 + 0.125 * ((i * 7) % 3))) * (down ? 0.7 : 1), amp = arm ? 0.9 : deep ? 2.2 : 1.6;
      ctx.beginPath(); ctx.moveTo(bx, by);
      let px = bx, py = by;
      for (let j = 1; j <= 5; j++) {
        const s = j / 5, x = bx - Ln * s * (1 - pu * 0.07), y = by + q * Ln * s * 0.45 + (down ? sin(i * 2 + s * 4) * 2 * s : sin(t * 2.2 + i * 1.7 + id - s * 3.2) * s * amp);
        ctx.quadraticCurveTo(px, py, (px + x) / 2, (py + y) / 2); px = x; py = y;
      }
      ctx.lineTo(px, py);
      ctx.strokeStyle = OUT; ctx.lineWidth = arm ? 2.6 : 1.2; ctx.stroke(); ctx.strokeStyle = arm ? T(k.trim) : i % 2 ? P.clothL : P.cloth; ctx.lineWidth = arm ? 1.6 : 0.55; ctx.stroke();
    }
    ctx.strokeStyle = OUT; ctx.lineWidth = 0.8;
    // the bell, seen through
    bell(ctx, rx, ry, deep ? 12 : 10, 0.06); veil(ctx, 0.62, P.cloth);
    ctx.beginPath(); ctx.ellipse(0, 0, rx * 0.76, ry * 0.76, 0, 0, TAU);
    for (let i = 0; i < 8; i++) { const a = i * TAU / 8 + 0.2; ctx.moveTo(cos(a) * rx * 0.3, sin(a) * ry * 0.3); ctx.lineTo(cos(a) * rx * 0.76, sin(a) * ry * 0.76); }
    ctx.globalAlpha = L.alpha() * 0.7; ctx.strokeStyle = P.clothL; ctx.lineWidth = 0.5; ctx.stroke(); ctx.globalAlpha = L.alpha(); ctx.strokeStyle = OUT; ctx.lineWidth = 0.8;
    glow(ctx, -rx * 0.3, -ry * 0.35, R * 0.3, T('#ffffff'), 0.24);
    const flare = wind * 0.8 + hit + cast;
    if (deep) {
      // the abyss at its heart, and a ring of spots that pulse in turn
      ctx.beginPath(); ctx.ellipse(0, 0, rx * 0.34, ry * 0.34, 0, 0, TAU); ctx.fillStyle = T(k.deep); ctx.fill();
      if (!down) glow(ctx, 0, 0, 1.6 + flare * 1.4 + pu * 0.3, core, 0.5);
      for (let i = 0; i < 7; i++) {
        const a = i * TAU / 7 + t * 0.3, x = cos(a) * rx * 0.58, y = sin(a) * ry * 0.58, b = down ? 0 : 0.5 + 0.5 * sin(t * 3 - i * 0.9 + id);
        if (!down) glow(ctx, x, y, 1.1 + b * 0.8, core, 0.25 + b * 0.35);
        ctx.fillStyle = down ? P.clothD : core; ctx.beginPath(); ctx.arc(x, y, 0.5, 0, TAU); ctx.fill();
      }
    } else if (!down) {
      glow(ctx, 0, 0, 3.4 + flare * 1.6 + pu * 0.3, core, 0.42);
      flame(ctx, 0.2, 0, 0.5 + flare * 0.25, t, id, fireCols(S, ['#ff8a2a', '#ffc84a', '#fff4c8']));
    } else { ctx.fillStyle = P.clothD; ctx.beginPath(); ctx.arc(0, 0, 1.2, 0, TAU); ctx.fill(); }
    if (down) return;
    if (atk >= 0 && atk < 0.8) { const x = rx + 1.2 + atk * 6; glow(ctx, x, 0, 2 + hit, core, 0.5 * (1 - atk)); glow(ctx, x, 0, 0.9, T('#ffffff'), 0.9 * (1 - atk)); }
    if (cast > 0) {
      if (deep) { ctx.beginPath(); for (let j = 0; j < 3; j++) { const r = R + 2 + j * 1.8, a0 = t * 4 + j * 2.1; ctx.moveTo(cos(a0) * r, sin(a0) * r); ctx.arc(0, 0, r, a0, a0 + 1.7); } ctx.strokeStyle = core; ctx.globalAlpha = L.alpha() * cast * 0.8; ctx.lineWidth = 0.9; ctx.stroke(); }
      else { ctx.beginPath(); ctx.arc(0, 0, R + 1 + (1 - cast) * 8, 0, TAU); ctx.strokeStyle = glo; ctx.globalAlpha = L.alpha() * cast * 0.8; ctx.lineWidth = 1; ctx.stroke(); }
      ctx.globalAlpha = L.alpha(); ctx.strokeStyle = OUT; ctx.lineWidth = 0.8;
    }
  };

  // ---------------- fox: the moon fox and the nine-tailed fox ----------------
  const TL = spine(8), TW = [0.3, 0.78, 1, 0.98, 0.75, 0.32], ORDER9 = [0, 8, 1, 7, 2, 6, 3, 5, 4], TX = new Float64Array(9), TY = new Float64Array(9);
  function tail(ctx, S, x, y, a, len, wid, sw, fill) {
    for (let j = 0; j < 6; j++) {
      const s = j / 5, bend = sw * s * s;
      TL.x[j] = x + cos(a) * len * s - sin(a) * bend; TL.y[j] = y + sin(a) * len * s + cos(a) * bend;
      TL.w[j] = wid * TW[j];
    }
    TL.n = 6;
    // drawn tip first so the ribbon runs from the tip (its rounded end) to the root
    for (let j = 0; j < 3; j++) { const xs = TL.x[j], ys = TL.y[j], ws = TL.w[j]; TL.x[j] = TL.x[5 - j]; TL.y[j] = TL.y[5 - j]; TL.w[j] = TL.w[5 - j]; TL.x[5 - j] = xs; TL.y[5 - j] = ys; TL.w[5 - j] = ws; }
    ribbon(ctx, TL, fill);
  }
  CUSTOM.fox = function (ctx, S) {
    const k = S.k, P = S.P, T = S.T, t = S.t, id = S.id, down = S.down, nine = k.v === 'ninetail';
    gait(S);
    const walk = S.walk, bite = S.atk >= 0 ? sin(Math.min(1, S.atk * 1.6) * PI) : 0, wind = S.wind, cast = S.cast;
    const mark = T(k.mark), tip = T(k.tip), fire = T(k.fire);
    ctx.translate(bite * 2.6 - wind * 1.4, 0);
    // ---- the tails, fanned behind
    const nt = nine ? 9 : 2, go = GAMP > 0 ? 1 : 0;
    for (let o = 0; o < nt; o++) {
      const i = nine ? ORDER9[o] : o, q = nt > 1 ? i / (nt - 1) - 0.5 : 0;
      const spread = nine ? 2.4 + wind * 0.5 + cast * 0.4 : 1.05 + wind * 0.3, a = PI - q * spread * (down ? 1.3 : 1) + (down ? 0.3 : 0);
      const sw = (down ? 1.5 : sin(t * (go ? 6 : 2.4) + i * 0.8 + id + (nine ? 0 : i * 2.2)) * (go ? 1.6 : 1.1) + walk * 0.6) - q * (nine ? 1.6 : 2.4), len = nine ? 8.4 - Math.abs(q) * 1.4 : 9.2;
      tail(ctx, S, -4.4, q * (nine ? 1.4 : 1.8), a, len, nine ? 2 : 2.4, sw, P.cloth);
      const ex = TL.x[0], ey = TL.y[0], ta = Math.atan2(TL.y[0] - TL.y[1], TL.x[0] - TL.x[1]);
      ctx.beginPath(); ctx.ellipse(ex - cos(ta) * 0.9, ey - sin(ta) * 0.9, 1.6, nine ? 1.1 : 1.3, ta, 0, TAU); ctx.fillStyle = tip; ctx.fill();
      TX[o] = ex + cos(ta) * 0.4; TY[o] = ey + sin(ta) * 0.4;
      if (!nine && !down) glow(ctx, ex, ey, 1.6, fire, 0.25 + cast * 0.3);
    }
    // foxfire on the nine tips, each layer in one go
    if (nine && !down) {
      const gr = 2.2 + cast * 1.5 + wind;
      ctx.globalAlpha = L.alpha() * 0.35; ctx.fillStyle = fire; ctx.beginPath(); for (let o = 0; o < 9; o++) { ctx.moveTo(TX[o] + gr, TY[o]); ctx.arc(TX[o], TY[o], gr, 0, TAU); } ctx.fill(); ctx.globalAlpha = L.alpha();
      ctx.beginPath(); for (let o = 0; o < 9; o++) { const r = 0.95 + sin(t * 11 + o * 2) * 0.2; ctx.moveTo(TX[o] + r, TY[o]); ctx.arc(TX[o], TY[o], r, 0, TAU); } ctx.fill();
      ctx.fillStyle = T('#f0fcff'); ctx.beginPath(); for (let o = 0; o < 9; o++) { ctx.moveTo(TX[o] + 0.45, TY[o]); ctx.arc(TX[o], TY[o], 0.45, 0, TAU); } ctx.fill();
    }
    // ---- legs at a trot, diagonal pairs together: slim, with dark socks
    for (let j = 0; j < 4; j++) {
      const s = j & 1 ? 1 : -1, hind = j > 1, st = down ? 0 : (hind ? -walk : walk) * s * 2.8;
      const hx = hind ? -3.2 : 2.8, px = hx + st + (hind ? -0.8 : 1), py = s * (down ? 3.9 : 2.9);
      limb(ctx, hx, s * 1.2, px, py, 0.95, hind ? P.clothD : P.cloth); ell(ctx, px + 0.3, py, 0.9, 0.66, mark);
    }
    // ---- body: slim, darker down the back, a pale chest
    ell(ctx, -0.6, walk * 0.3, 5.3, 2.4, P.cloth);
    ctx.beginPath(); ctx.ellipse(-1.6, walk * 0.3, 3.4, 0.9, 0, 0, TAU); ctx.fillStyle = P.clothD; ctx.globalAlpha = L.alpha() * 0.6; ctx.fill(); ctx.globalAlpha = L.alpha();
    ctx.beginPath(); ctx.ellipse(3.4, 0, 1.6, 1.8, 0, 0, TAU); ctx.fillStyle = P.clothL; ctx.fill();
    // ---- the head: a pointed snout, big ears, eyes that glow
    const hx = 5.2 + bite * 1.4;
    ctx.save(); ctx.translate(hx, 0); ctx.rotate(S.look * 0.6); ctx.scale(1.2, 1.2);
    for (const s of [-1, 1]) { poly(ctx, [-0.9, s * 0.6, -3.4, s * 3.7 + s * wind * 0.4, 0.6, s * 2.4], mark); poly(ctx, [-1, s * 1.2, -2.6, s * 3, -0.1, s * 2.1], T(k.ear), true); }
    ctx.beginPath(); ctx.moveTo(4.6, 0); ctx.quadraticCurveTo(2.4, -0.9 - bite * 0.4, 0.6, -2.3); ctx.quadraticCurveTo(-1.6, -2.1, -1.8, 0); ctx.quadraticCurveTo(-1.6, 2.1, 0.6, 2.3); ctx.quadraticCurveTo(2.4, 0.9 + bite * 0.4, 4.6, 0); ctx.closePath();
    ctx.fillStyle = P.cloth; ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(2.6, 0, 1.6, 0.95, 0, 0, TAU); ctx.fillStyle = P.clothL; ctx.fill();
    ctx.fillStyle = T('#1a1418'); ctx.beginPath(); ctx.arc(4.4, 0, 0.42, 0, TAU); ctx.fill();
    eyes(ctx, S, 1.1, 1.2, 0.45, k.eye, wind + cast);
    if (!nine) {
      // the crescent on the brow
      const c = T(k.fire);
      if (!down) glow(ctx, -0.5, 0, 1.6 + cast * 1.5, c, 0.4 + cast * 0.3);
      ctx.beginPath(); ctx.arc(-0.6, 0, 1, 0.562, 2.58, true); ctx.arc(-0.6, 0.45, 0.85, 3.044, 0.098, false); ctx.closePath(); ctx.fillStyle = down ? P.clothD : T('#f4faff'); ctx.fill();
    } else if (!down) { glow(ctx, -0.5, 0, 1.2 + cast * 1.5, fire, 0.5); ctx.fillStyle = fire; ctx.beginPath(); ctx.moveTo(0.3, 0); ctx.lineTo(-0.6, -0.5); ctx.lineTo(-1.4, 0); ctx.lineTo(-0.6, 0.5); ctx.closePath(); ctx.fill(); }
    if (bite > 0.3) { ctx.fillStyle = T('#ffffff'); ctx.beginPath(); ctx.arc(4.1, -0.75, 0.35, 0, TAU); ctx.arc(4.1, 0.75, 0.35, 0, TAU); ctx.fill(); }
    snap(ctx, 4.4, 0, 2.4, bite);
    ctx.restore();
  };

  // ---------------- serpent: cobra, naga, gorgon, star serpent and hydra ----------------
  const SN = spine(32), NK = spine(10);
  // a serpent's line from (x0, y0) running back: bends of amp radians, so many waves along it; ph moves them down it
  function coil(q, n, x0, y0, len, amp, waves, ph) {
    const ds = len / (n - 1);
    let x = x0, y = y0;
    for (let i = 0; i < n; i++) {
      const s = i / (n - 1), a = PI + amp * Math.min(1, 0.3 + s * 1.4) * sin(waves * TAU * s - ph);
      if (i) { x += cos(a) * ds; y += sin(a) * ds; }
      q.x[i] = x; q.y[i] = y;
    }
    q.n = n;
  }
  function taper(q, w0, w1, hold) { const n = q.n; for (let i = 0; i < n; i++) { const s = i / (n - 1); q.w[i] = s < hold ? w0 : w1 + (w0 - w1) * Math.pow(1 - (s - hold) / (1 - hold), 0.85); } }
  // bands across a spine, every so many points
  function bands(ctx, q, from, step, col, lw, wk) {
    ctx.beginPath();
    for (let i = from; i < q.n - 1; i += step) { dirAt(q, i); const w = q.w[i] * (wk || 0.85); ctx.moveTo(q.x[i] - FY * w, q.y[i] + FX * w); ctx.lineTo(q.x[i] + FY * w, q.y[i] - FX * w); }
    ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.stroke(); ctx.strokeStyle = OUT; ctx.lineWidth = 0.8;
  }
  // a serpent's head at (x, y) looking along a; open 0..1
  function snakeHead(ctx, S, x, y, a, sc, open, horn) {
    const k = S.k, P = S.P;
    ctx.save(); ctx.translate(x, y); ctx.rotate(a); ctx.scale(sc, sc);
    if (horn) { ctx.beginPath(); ctx.moveTo(-0.2, -0.9); ctx.lineTo(-2.4, -1.9); ctx.lineTo(-0.8, -0.2); ctx.closePath(); ctx.moveTo(-0.2, 0.9); ctx.lineTo(-2.4, 1.9); ctx.lineTo(-0.8, 0.2); ctx.closePath(); ctx.fillStyle = horn; ctx.fill(); ctx.stroke(); }
    ell(ctx, 0.7, 0, 2.6, 1.35 + open * 0.35, P.cloth);
    ctx.beginPath(); ctx.ellipse(2.1, 0, 1.15, 0.8 + open * 0.3, 0, 0, TAU); ctx.fillStyle = P.clothL; ctx.fill();
    eyes(ctx, S, 0.5, 0.85, 0.4, k.eye, open);
    if (open > 0.3) { ctx.fillStyle = S.T('#ffffff'); ctx.beginPath(); ctx.arc(3, -0.6, 0.3, 0, TAU); ctx.moveTo(3.3, 0.6); ctx.arc(3, 0.6, 0.3, 0, TAU); ctx.fill(); }
    snap(ctx, 3.2, 0, 1.9, open);
    ctx.restore();
  }
  function tongue(ctx, S, x, y) {
    if (S.down || (S.t * 0.6 + S.id * 0.37) % 1 > 0.14) return;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 1.6, y); ctx.lineTo(x + 2.3, y - 0.5); ctx.moveTo(x + 1.6, y); ctx.lineTo(x + 2.3, y + 0.5);
    ctx.strokeStyle = S.T('#d8343a'); ctx.lineWidth = 0.4; ctx.stroke(); ctx.strokeStyle = OUT; ctx.lineWidth = 0.8;
  }
  const STARS = [2, 0.3, 0.45, 4, -0.5, 0.3, 5, 0.4, 0.35, 7, 0, 0.55, 9, -0.35, 0.3, 10, 0.45, 0.4, 12, -0.2, 0.5, 14, 0.4, 0.3, 15, -0.45, 0.35, 17, 0.1, 0.45, 19, -0.3, 0.3, 20, 0.35, 0.35, 22, -0.1, 0.3];
  const HYD = [-0.95, -0.48, 0, 0.48, 0.95], HYL = [7.2, 8.4, 9.2, 8.4, 7.2], HYD_T = [0.26, 0.12, 0, 0.18, 0.32], HYO = [0, 4, 1, 3, 2];

  // a curved blade held at the origin, pointing along +x; s turns its curve to the outside
  function scimitar(ctx, S, len, s, glo) {
    ctx.save(); ctx.scale(1, s);
    ctx.beginPath(); ctx.moveTo(1, -0.7); ctx.quadraticCurveTo(len * 0.6, -1.4, len, 1.4); ctx.quadraticCurveTo(len * 0.5, 0.75, 1, 0.7); ctx.closePath();
    ctx.fillStyle = S.T('#dfe8ee'); ctx.fill(); ctx.stroke();
    if (!S.down) { ctx.beginPath(); ctx.moveTo(1.8, -0.5); ctx.quadraticCurveTo(len * 0.6, -1, len - 0.6, 1); ctx.strokeStyle = glo; ctx.globalAlpha = L.alpha() * 0.8; ctx.lineWidth = 0.45; ctx.stroke(); ctx.globalAlpha = L.alpha(); ctx.strokeStyle = OUT; ctx.lineWidth = 0.8; }
    ctx.restore();
  }
  // the serpent half below a torso, rippling back from the hips
  function lowerTail(ctx, S, len, w0, ph) {
    const P = S.P, T = S.T;
    coil(SN, 18, -2.4, 0, len, S.down ? 0.5 : 0.72, 1.2, ph);
    taper(SN, w0, 0.3, 0.12);
    ribbon(ctx, SN, P.cloth);
    ribbon(ctx, SN, P.clothD, true, 0.34);
    bands(ctx, SN, 3, 3, T(S.k.gold || S.k.trim), 0.6, 0.92);
  }
  const SERP = {
    naga: function (ctx, S) {
      const k = S.k, T = S.T, t = S.t, id = S.id, down = S.down, u = S.u;
      const atk = S.atk, wind = S.wind, cast = S.cast, go = GAMP > 0, gold = T(k.gold), skin = T(k.skin), pale = T(mix(k.skin, '#ffffff', 0.18)), glo = T(k.glow);
      lowerTail(ctx, S, 21, 3.4, go ? t * 6 + id : t * 0.9 + id);
      // which pair of blades cuts this time: upper right with lower left, or the other two
      if (atk >= 0 && !u.sfOn) { u.sfOn = true; u.sfSide = !u.sfSide; } else if (atk < 0) u.sfOn = false;
      const e = atk >= 0 ? (atk < 0.35 ? easeOut(atk / 0.35) : 1 - smooth((atk - 0.35) / 0.65)) : 0, swing = atk >= 0 && atk < 0.35 ? 1 - atk / 0.35 : 0;
      const side = u.sfSide ? 1 : -1, twist = atk >= 0 ? side * lerp(0.3, -0.3, e) : wind * side * -0.25;
      ctx.save(); ctx.rotate(twist);
      for (let j = 0; j < 4; j++) {
        const s = j & 1 ? 1 : -1, low = j > 1, act = atk >= 0 && (low ? s === -side : s === side);
        const sx = low ? -1.4 : 1, sy = s * (low ? 3.7 : 4.5), ph = t * 2.2 + j * 1.6 + id, dn = down ? 0 : 0.6;
        let hx = (low ? 2.6 : 5.6) + cos(ph) * dn, hy = s * (low ? 7.4 : 6.6) + sin(ph) * dn * 0.7, ba = s * (low ? 1.2 : 0.45);
        if (down) { hx = low ? -2 : 1.4; hy = s * (low ? 8.4 : 8.8); ba = s * 2; }
        else if (act) { hx = lerp(0.6, 8.4, e); hy = s * lerp(8.8, 2.6, e); ba = s * lerp(2.3, -0.5, e); }
        else { hx = lerp(hx, 1.2, wind * 0.5); hy = lerp(hy, s * 8.4, wind * 0.5); ba = lerp(ba, s * 1.9, wind * 0.5); }
        const ex = (sx + hx) / 2 - 0.5, ey = (sy + hy) / 2 + s * 1.3;
        if (act && swing > 0) { ctx.save(); ctx.translate(hx, hy); ctx.beginPath(); ctx.arc(0, 0, 7.8, ba, ba + s * 1.8, s < 0); ctx.arc(0, 0, 3.4, ba + s * 1.8, ba, s > 0); ctx.closePath(); ctx.globalAlpha = L.alpha() * 0.5 * swing; ctx.fillStyle = '#ffffff'; ctx.fill(); ctx.globalAlpha = L.alpha(); ctx.restore(); }
        limb(ctx, sx, sy, ex, ey, 1.75, skin); limb(ctx, ex, ey, hx, hy, 1.5, skin);
        // a gold band above the elbow
        const dx = ex - sx, dy = ey - sy, dl = Math.sqrt(dx * dx + dy * dy) || 1, bx = sx + dx * 0.6, by = sy + dy * 0.6, nx = -dy / dl * 1.1, ny = dx / dl * 1.1;
        line(ctx, bx - nx, by - ny, bx + nx, by + ny, gold, 0.8);
        ctx.save(); ctx.translate(hx, hy); ctx.rotate(ba);
        scimitar(ctx, S, 7.2, s, glo); ell(ctx, 0, 0, 0.85, 0.85, skin); ell(ctx, 1.15, 0, 0.42, 1.2, gold);
        ctx.restore();
      }
      // the torso: bare and scaled, gold at the throat and the waist
      ell(ctx, -0.2, 0, 3.4, 5.2, skin);
      ctx.beginPath(); ctx.ellipse(0.4, 0, 2, 3.3, 0, 0, TAU); ctx.fillStyle = pale; ctx.fill();
      ctx.beginPath(); ctx.arc(0.2, 0, 3.1, -1.15, 1.15); ctx.strokeStyle = gold; ctx.lineWidth = 0.9; ctx.stroke();
      ctx.beginPath(); ctx.ellipse(-0.6, 0, 3.2, 4.9, 0, 2.2, 4.08); ctx.lineWidth = 1.2; ctx.stroke(); ctx.strokeStyle = OUT; ctx.lineWidth = 0.8;
      ell(ctx, 3.3, 0, 0.55, 0.55, glo);
      // the head under a crest of gold, fanned like a hood
      ctx.save(); ctx.translate(1, 0); ctx.rotate(S.look * 0.5 - twist * 0.6);
      ctx.beginPath(); ctx.moveTo(1.6, -2.4); ctx.quadraticCurveTo(-1.2, -4.8, -3.4, -2.7); ctx.quadraticCurveTo(-4.8, 0, -3.4, 2.7); ctx.quadraticCurveTo(-1.2, 4.8, 1.6, 2.4); ctx.closePath();
      ctx.fillStyle = gold; ctx.fill(); ctx.stroke();
      ctx.fillStyle = glo; ctx.beginPath(); for (let i = -1; i <= 1; i++) { const x = i ? -2.9 : -3.6, y = i * 2.2; ctx.moveTo(x + 0.5, y); ctx.arc(x, y, 0.5, 0, TAU); } ctx.fill();
      ell(ctx, 0.3, 0, 2.4, 2.3, skin);
      ctx.beginPath(); ctx.ellipse(1.4, 0, 1.2, 1.5, 0, 0, TAU); ctx.fillStyle = pale; ctx.fill();
      eyes(ctx, S, 1.5, 0.9, 0.42, k.eye, wind + cast);
      ctx.restore();
      ctx.restore();
      if (!down && cast > 0) for (let i = 0; i < 8; i++) { const a = t * 6 + i * TAU / 8, r = 10 + (1 - cast) * 3; line(ctx, cos(a) * r, sin(a) * r, cos(a + 0.5) * r, sin(a + 0.5) * r, glo, 0.6 * cast + 0.2); }
    },
    gorgon: function (ctx, S) {
      const k = S.k, T = S.T, t = S.t, id = S.id, down = S.down;
      const atk = S.atk, wind = S.wind, cast = S.cast, go = GAMP > 0, stone = T(k.trim), skin = T(k.skin), pale = T(mix(k.skin, '#ffffff', 0.18)), hair = T(k.hair);
      lowerTail(ctx, S, 20, 3.2, go ? t * 6 + id : t * 0.9 + id);
      const aim = !down && (S.ready || atk >= 0 || wind > 0), pull = atk >= 0 ? Math.max(0, 1 - atk * 7) : aim ? wind : 0;
      const tw = aim ? 0.55 : 0, st = sin(tw), ct = cos(tw), shR = [-4.4 * st, 4.4 * ct], shL = [4.4 * st, -4.4 * ct];
      let lh = aim ? [7.6 + (atk >= 0 ? sin(Math.min(1, atk * 2.2) * PI) * 1 : 0), -0.6] : [2.6, -6.4], rh = aim ? null : [2.2, 6.2];
      if (down) { lh = [3, -8.4]; rh = [-1, 8.6]; }
      // the torso, turned to the bow when she aims; a stone-grey band across it
      limb(ctx, shL[0], shL[1], lh[0], lh[1], 1.8, skin);
      ctx.save(); ctx.rotate(tw);
      ell(ctx, -0.2, 0, 3.1, 4.8, skin);
      ctx.beginPath(); ctx.ellipse(0.4, 0, 1.9, 3, 0, 0, TAU); ctx.fillStyle = pale; ctx.fill();
      ctx.beginPath(); ctx.moveTo(1.3, -3.6); ctx.quadraticCurveTo(-0.6, 0, -2.6, 3.4); ctx.strokeStyle = OUT; ctx.lineWidth = 1.9; ctx.stroke(); ctx.strokeStyle = stone; ctx.lineWidth = 1.1; ctx.stroke(); ctx.strokeStyle = OUT; ctx.lineWidth = 0.8;
      ctx.restore();
      // the bow: stone-grey, bent as the string comes back
      const quiv = atk >= 0 ? sin(atk * 46) * 1.2 * (1 - atk) : 0, flex = 1 + pull * 0.4, tip = 5.8, bk = -1.6 * flex;
      ctx.save(); ctx.translate(lh[0], lh[1]); if (!aim) ctx.rotate(down ? 0.4 : -PI / 2 + 0.25);
      ctx.beginPath(); ctx.moveTo(bk, -tip); ctx.quadraticCurveTo(2.6, 0, bk, tip); ctx.strokeStyle = OUT; ctx.lineWidth = 2.3; ctx.stroke(); ctx.strokeStyle = stone; ctx.lineWidth = 1.3; ctx.stroke();
      const nx = bk - pull * 5 + quiv;
      ctx.beginPath(); ctx.moveTo(bk, -tip); ctx.lineTo(nx, 0); ctx.lineTo(bk, tip); ctx.strokeStyle = T('#f0ecdc'); ctx.lineWidth = 0.45; ctx.stroke(); ctx.strokeStyle = OUT; ctx.lineWidth = 0.8;
      if (aim && atk < 0 && pull > 0.12) { line(ctx, nx, 0, nx + 8.6, 0, T('#6a5a40'), 0.8); glow(ctx, nx + 9.4, 0, 1.5, T(k.glow), 0.55 * pull); poly(ctx, [nx + 10.4, 0, nx + 8.4, -0.95, nx + 8.4, 0.95], stone); }
      ctx.restore();
      if (aim) rh = [lh[0] + bk - pull * 5.2 - (atk >= 0 ? (1 - atk) * 4 : 0), lh[1] + 0.8];
      limb(ctx, shR[0], shR[1], rh[0], rh[1], 1.8, skin);
      ell(ctx, lh[0], lh[1], 0.9, 0.9, skin); ell(ctx, rh[0], rh[1], 0.9, 0.9, skin);
      // the head: a crown of living snakes, and a gaze that turns flesh to stone
      ctx.save(); ctx.translate(0.8, 0); ctx.rotate(S.look * 0.5 + tw * 0.4);
      for (let i = 0; i < 7; i++) {
        const b = PI * 0.5 + i * PI / 6, c = cos(b), s = sin(b), wv = down ? 0.3 : sin(t * 5 + i * 1.3 + id), L1 = 4.4 + (i % 2) * 0.8;
        const ex = c * L1 - s * wv * 0.6, ey = s * L1 + c * wv * 0.6;
        ctx.beginPath(); ctx.moveTo(c * 1.2, s * 1.2);
        ctx.bezierCurveTo(c * L1 * 0.45 + s * wv * 1.2, s * L1 * 0.45 - c * wv * 1.2, c * L1 * 0.7 - s * wv * 1.2, s * L1 * 0.7 + c * wv * 1.2, ex, ey);
        ctx.strokeStyle = OUT; ctx.lineWidth = 1.7; ctx.stroke(); ctx.strokeStyle = hair; ctx.lineWidth = 1; ctx.stroke();
        ctx.strokeStyle = OUT; ctx.lineWidth = 0.45;
        const ha = b - wv * 0.5;
        ell(ctx, ex + cos(ha) * 0.3, ey + sin(ha) * 0.3, 0.85, 0.62, hair, ha);
        if (!down) { ctx.fillStyle = T(k.eye); ctx.beginPath(); ctx.arc(ex + cos(ha) * 0.55 - sin(ha) * 0.3, ey + sin(ha) * 0.55 + cos(ha) * 0.3, 0.17, 0, TAU); ctx.arc(ex + cos(ha) * 0.55 + sin(ha) * 0.3, ey + sin(ha) * 0.55 - cos(ha) * 0.3, 0.17, 0, TAU); ctx.fill(); }
      }
      ctx.lineWidth = 0.8;
      ell(ctx, 0.3, 0, 2.2, 2.1, skin);
      ctx.beginPath(); ctx.ellipse(1.2, 0, 1.1, 1.35, 0, 0, TAU); ctx.fillStyle = pale; ctx.fill();
      if (!down && cast > 0.15) { ctx.beginPath(); ctx.moveTo(1.6, -0.9); ctx.lineTo(13, -4.4); ctx.lineTo(13, 4.4); ctx.lineTo(1.6, 0.9); ctx.closePath(); ctx.globalAlpha = L.alpha() * 0.2 * cast; ctx.fillStyle = T(k.eye); ctx.fill(); ctx.globalAlpha = L.alpha(); }
      eyes(ctx, S, 1.4, 0.8, 0.38, k.eye, cast * 1.6 + wind * 0.3);
      ctx.restore();
    },
    cobra: function (ctx, S) {
      const k = S.k, P = S.P, T = S.T, t = S.t, id = S.id, down = S.down;
      const atk = S.atk, hit = atk >= 0 ? (atk < 0.25 ? easeOut(atk / 0.25) : 1 - smooth((atk - 0.25) / 0.75)) : 0, wind = S.wind, cast = S.cast, go = GAMP > 0;
      // the coils on the ground, an S that ripples back when it moves
      coil(SN, 16, -0.6, 0, 17, down ? 0.5 : 0.95, 1.15, go ? t * 6.5 + id : t * 0.7 + id);
      taper(SN, 2.2, 0.25, 0.2);
      ribbon(ctx, SN, P.cloth);
      ribbon(ctx, SN, P.clothL, true, 0.3);
      bands(ctx, SN, 2, 2, T(k.band), 0.75);
      // the raised front: neck, hood and head, swaying while it waits
      const sway = down ? 0 : sin(t * 1.6 + id) * 0.55 * (go ? 0.4 : 1), hb = -wind * 1.3 + hit * 1.8, fl = 1 + wind * 0.16 + cast * 0.22 + hit * 0.08;
      limb(ctx, -0.6, 0, 1.6 + hb, sway, 3, P.cloth);
      ctx.save(); ctx.translate(hb, sway); ctx.rotate(sway * 0.12);
      if (!down) { ctx.beginPath(); ctx.ellipse(1.8, 1.2, 3, 3.4 * fl, 0, 0, TAU); ctx.globalAlpha = L.alpha() * 0.18; ctx.fillStyle = '#000000'; ctx.fill(); ctx.globalAlpha = L.alpha(); }
      ctx.beginPath(); ctx.moveTo(5.8, 0);
      ctx.quadraticCurveTo(4.8, -4 * fl, 2.2, -3.7 * fl); ctx.quadraticCurveTo(-0.2, -3.2 * fl, 0.2, 0);
      ctx.quadraticCurveTo(-0.2, 3.2 * fl, 2.2, 3.7 * fl); ctx.quadraticCurveTo(4.8, 4 * fl, 5.8, 0); ctx.closePath();
      ctx.fillStyle = P.cloth; ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(2.6, 0, 2.1, 2.7 * fl, 0, 0, TAU); ctx.fillStyle = P.clothL; ctx.fill();
      // the spectacle on the back of the hood, and its bands
      const mk = T(k.band);
      if (!down) { glow(ctx, 2.3, -1.6 * fl, 1.5, mk, 0.25 + cast * 0.3); glow(ctx, 2.3, 1.6 * fl, 1.5, mk, 0.25 + cast * 0.3); }
      ctx.beginPath(); ctx.arc(2.3, -1.6 * fl, 0.95, 0, TAU); ctx.moveTo(3.25, 1.6 * fl); ctx.arc(2.3, 1.6 * fl, 0.95, 0, TAU);
      ctx.strokeStyle = mk; ctx.lineWidth = 0.7; ctx.stroke();
      ctx.beginPath(); ctx.moveTo(1.5, -1.6 * fl); ctx.quadraticCurveTo(0.8, 0, 1.5, 1.6 * fl); ctx.moveTo(4.6, -2.7 * fl); ctx.quadraticCurveTo(5.2, 0, 4.6, 2.7 * fl); ctx.stroke();
      ctx.strokeStyle = OUT; ctx.lineWidth = 0.8;
      ctx.fillStyle = P.clothD; ctx.beginPath(); ctx.arc(2.3, -1.6 * fl, 0.4, 0, TAU); ctx.arc(2.3, 1.6 * fl, 0.4, 0, TAU); ctx.fill();
      // the head, and what it spits
      ell(ctx, 6.5, 0, 2, 1.5, P.cloth);
      ctx.beginPath(); ctx.ellipse(7.5, 0, 0.9, 0.9, 0, 0, TAU); ctx.fillStyle = P.clothL; ctx.fill();
      eyes(ctx, S, 6.7, 0.95, 0.4, k.eye, wind + cast);
      tongue(ctx, S, 8.4, 0);
      const ven = T(k.venom);
      if (!down && (wind > 0.2 || cast > 0)) glow(ctx, 8.8, 0, 0.8 + wind * 0.8 + cast * 1.4, ven, 0.4);
      if (!down && atk >= 0 && atk < 0.7) {
        const x = 8.6 + atk * 15; glow(ctx, x, 0, 1.6, ven, 0.45 * (1 - atk));
        ctx.fillStyle = ven; ctx.beginPath(); ctx.arc(x, 0, 0.75, 0, TAU); ctx.moveTo(x - 1.48, 0.45); ctx.arc(x - 1.8, 0.45, 0.32, 0, TAU); ctx.moveTo(x - 2.54, -0.35); ctx.arc(x - 2.8, -0.35, 0.26, 0, TAU); ctx.fill();
        ctx.fillStyle = T('#ffffff'); ctx.beginPath(); ctx.arc(x + 0.25, -0.25, 0.24, 0, TAU); ctx.fill();
      }
      if (!down && cast > 0) for (let i = 0; i < 3; i++) { const q = clamp01(1 - cast + i * 0.15); glow(ctx, 9 + q * 7, (i - 1) * q * 3, 1.2 + q * 2.6, ven, 0.4 * cast); }
      ctx.restore();
    },
    cosmic: function (ctx, S) {
      const k = S.k, P = S.P, T = S.T, t = S.t, id = S.id, down = S.down;
      const atk = S.atk, bite = atk >= 0 ? sin(Math.min(1, atk * 1.6) * PI) : 0, wind = S.wind, cast = S.cast;
      const n = 26, neb = T(k.neb), star = T('#ffffff');
      coil(SN, n, 4.2 + bite * 2.2 - wind * 1.4, 0, 32, down ? 0.55 : 0.85, 1.5, down ? 1 : t * (GAMP > 0 ? 4.6 : 2.2) + id);
      taper(SN, 2.3, 0.3, 0.08); SN.w[0] = 1.7;
      if (!down) for (let i = 4; i < n; i += 6) glow(ctx, SN.x[i], SN.y[i], 3.4 + cast * 2, T(k.haze), 0.16 + cast * 0.1);
      ribbon(ctx, SN, P.cloth);
      ctx.globalAlpha = L.alpha() * (0.4 + cast * 0.3); ribbon(ctx, SN, neb, true, 0.5); ctx.globalAlpha = L.alpha();
      // the stars it is made of, twinkling
      ctx.fillStyle = star; ctx.beginPath();
      for (let j = 0; j < STARS.length; j += 3) { const i = STARS[j]; dirAt(SN, i); const w = SN.w[i] * STARS[j + 1], r = STARS[j + 2] * (down ? 0.6 : 0.75 + 0.35 * sin(t * 4 + j + id)), x = SN.x[i] - FY * w, y = SN.y[i] + FX * w; ctx.moveTo(x + r, y); ctx.arc(x, y, r, 0, TAU); }
      ctx.fill();
      if (!down) for (const i of [7, 12, 17]) { dirAt(SN, i); const x = SN.x[i], y = SN.y[i], r = 1.1 + 0.4 * sin(t * 3 + i); glow(ctx, x, y, r * 1.4, neb, 0.5); poly(ctx, [x + r, y, x + 0.18, y + 0.18, x, y + r, x - 0.18, y + 0.18, x - r, y, x - 0.18, y - 0.18, x, y - r, x + 0.18, y - 0.18], star, true); }
      // the head: horned, with a star on its brow
      dirAt(SN, 0);
      ctx.save(); ctx.translate(SN.x[0], SN.y[0]); ctx.rotate(Math.atan2(FY, FX) + S.look * 0.4);
      for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(0.4, s * 1.1); ctx.quadraticCurveTo(-1.4, s * 2.4, -3.4, s * 2.2); ctx.strokeStyle = OUT; ctx.lineWidth = 1.5; ctx.stroke(); ctx.strokeStyle = neb; ctx.lineWidth = 0.7; ctx.stroke(); }
      ctx.strokeStyle = OUT; ctx.lineWidth = 0.8;
      ell(ctx, 0.8, 0, 2.6, 1.9, P.cloth);
      ctx.beginPath(); ctx.ellipse(2.4, 0, 1.4, 1.25 + bite * 0.4, 0, 0, TAU); ctx.fillStyle = P.clothL; ctx.fill();
      eyes(ctx, S, 1.2, 1.1, 0.45, k.eye, wind + cast);
      if (!down) { glow(ctx, -0.2, 0, 1.3 + cast, neb, 0.6); glow(ctx, -0.2, 0, 0.45, star, 1); }
      if (bite > 0.3) { ctx.fillStyle = T('#ffffff'); ctx.beginPath(); ctx.arc(3.5, -0.8, 0.35, 0, TAU); ctx.arc(3.5, 0.8, 0.35, 0, TAU); ctx.fill(); }
      if (!down && (bite > 0 || wind > 0.2)) { const r = 1 + bite * 2.2 + wind; glow(ctx, 4.8, 0, r * 1.6, neb, 0.45); glow(ctx, 4.8, 0, r * 0.6, star, 0.9); }
      ctx.restore();
      if (!down && cast > 0) for (let i = 0; i < 6; i++) { const a = t * 2 + i * TAU / 6, r = 9 + (1 - cast) * 4; glow(ctx, cos(a) * r - 4, sin(a) * r, 0.8, star, cast); }
    },
    hydra: function (ctx, S) {
      const k = S.k, P = S.P, T = S.T, t = S.t, id = S.id, down = S.down;
      const walk = S.walk, atk = S.atk, wind = S.wind, cast = S.cast, belly = T(k.belly), horn = T(k.horn);
      ctx.translate(-wind * 0.6, 0);
      // the tail, thick and swinging
      coil(SN, 9, -7.6, 0, 9.5, down ? 0.4 : 0.55, 0.7, (GAMP > 0 ? GSTEP * 0.5 : t * 1.1) + id);
      taper(SN, 2.8, 0.35, 0.1);
      ribbon(ctx, SN, belly); ribbon(ctx, SN, P.cloth, true, 0.7);
      // four stubby clawed legs
      for (let j = 0; j < 4; j++) {
        const s = j & 1 ? 1 : -1, hind = j > 1, st = down ? 0 : (hind ? -walk : walk) * s * 1.6, fx = (hind ? -5.8 : 0.2) + st, fy = s * 5.3;
        const ca = cos(s * 0.4), sa = sin(s * 0.4);
        ell(ctx, fx, fy, 2.1, 1.6, P.clothD, s * 0.4);
        ctx.fillStyle = horn; ctx.beginPath(); for (let c = -1; c <= 1; c++) { const cx = fx + ca * 1.9 - sa * c * 0.75, cy = fy + sa * 1.9 + ca * c * 0.75; ctx.moveTo(cx + 0.34, cy); ctx.arc(cx, cy, 0.34, 0, TAU); } ctx.fill();
      }
      // the body: a pale belly showing at the flanks, plates down the back
      ell(ctx, -2.4, 0, 6.6, 5.4, belly);
      ctx.beginPath(); ctx.ellipse(-2.6, 0, 6, 4.5, 0, 0, TAU); ctx.fillStyle = P.cloth; ctx.fill();
      ctx.beginPath(); for (let i = 0; i < 4; i++) { const x = 0.4 - i * 2.4; ctx.moveTo(x + 1, 0); ctx.lineTo(x - 0.9, -1); ctx.lineTo(x - 0.4, 0); ctx.lineTo(x - 0.9, 1); ctx.closePath(); } ctx.fillStyle = P.clothD; ctx.fill();
      glow(ctx, -4, -1.8, 2.6, T('#ffffff'), 0.08);
      // five necks fanned forward and bowed out; each head strikes in its turn
      for (let o = 0; o < 5; o++) {
        const i = HYO[o], a0 = HYD[i], d = HYD_T[i];
        const strike = atk >= 0 ? sin(clamp01((atk - d) / 0.55) * PI) : 0, rear = wind * 0.7 + cast * 0.5 * (1 - cast);
        const len = (HYL[i] + strike * 3 - rear * 1.6) * (down ? 0.8 : 1), bx = -2.2 + cos(a0) * 4.6, by = sin(a0) * 3.8;
        const sw = down ? 0.3 : sin(t * 1.3 + i * 1.9 + id) * (1 - strike * 0.7), a = a0 * 1.15 + (down ? 0.3 : 0), bow = down ? 0 : a0 * 1.5 * (1 - strike * 0.6);
        for (let j = 0; j < 7; j++) {
          const s = j / 6, b = bow * sin(s * PI) + sw * 1.4 * sin(s * TAU * 0.8 + i) * s, q = 6 - j;
          NK.x[q] = bx + cos(a) * len * s - sin(a) * b; NK.y[q] = by + sin(a) * len * s + cos(a) * b; NK.w[q] = lerp(2, 1.15, s);
        }
        NK.n = 7;
        ribbon(ctx, NK, P.cloth);
        ctx.globalAlpha = L.alpha() * 0.7; ribbon(ctx, NK, belly, true, 0.35); ctx.globalAlpha = L.alpha();
        const ha = Math.atan2(NK.y[0] - NK.y[1], NK.x[0] - NK.x[1]) + (down ? 0 : sin(t * 0.9 + i * 2.1 + id) * 0.25 * (1 - strike));
        snakeHead(ctx, S, NK.x[0], NK.y[0], ha, 1, strike, horn);
        if (!down && cast > 0) glow(ctx, NK.x[0] + cos(ha) * (3.4 + (1 - cast) * 4), NK.y[0] + sin(ha) * (3.4 + (1 - cast) * 4), 1.4 + (1 - cast) * 2.4, T(k.venom), 0.5 * cast);
        else if (!down && (t * 0.5 + i * 0.29) % 1 < 0.3) glow(ctx, NK.x[0] + cos(ha) * 3.4, NK.y[0] + sin(ha) * 3.4, 0.5, T(k.venom), 0.8);
      }
    },
  };
  CUSTOM.serpent = function (ctx, S) { gait(S); SERP[S.k.v](ctx, S); };

  // ---------------- the kits ----------------
  Object.assign(KITS, {
    salamander: { custom: 'lizard', v: 'salamander', fit: 0.8, cloth: '#e0662a', trim: '#f6b04a', belly: '#f6b04a', spot: '#7a2a12', eye: '#ffd84a' },
    basilisk: { custom: 'lizard', v: 'basilisk', fit: 0.8, cloth: '#7fae3a', trim: '#e8d84a', belly: '#b0c860', spot: '#2a4a1a', eye: '#e8d84a', crest: '#c8c84a' },
    quillowl: { custom: 'bird', v: 'owl', fit: 0.9, cloth: '#b98a52', trim: '#f0dcb0', bar: '#5a3a20', eye: '#ffb02a', beak: '#d8c08a' },
    lark: { custom: 'bird', v: 'lark', fit: 0.9, cloth: '#f0c060', trim: '#f0907a', eye: '#fff4c0', beak: '#6a4a2a', glow: '#ffe08a' },
    stormhawk: { custom: 'bird', v: 'hawk', fit: 0.85, cloth: '#6a84b0', trim: '#e8f0ff', bolt: '#ffe060', eye: '#ffe060', beak: '#3a4250' },
    simurgh: { custom: 'bird', v: 'simurgh', fit: 0.75, cloth: '#2aa8a0', trim: '#e8c060', plume: '#c83a4a', eye: '#fff0b0', beak: '#e8c060', glow: '#ffe8a0' },
    tortoise: { custom: 'turtle', v: 'moss', fit: 0.9, cloth: '#6f7a3a', trim: '#7cb848', skin: '#8a8a5a', moss: '#7cb848', eye: '#e8f08a', ward: '#b8f080' },
    dragonturtle: { custom: 'turtle', v: 'dragon', fit: 0.84, cloth: '#c84a2a', trim: '#f0c040', skin: '#3a7a5a', whisker: '#f0e0a0', eye: '#ffb040', ward: '#ffd070' },
    worldturtle: { custom: 'turtle', v: 'world', fit: 0.88, cloth: '#5a7a4a', trim: '#8ab858', skin: '#7a8a76', grove: '#8ab858', eye: '#f0f0c0', ward: '#d8ffb0' },
    jelly: { custom: 'jelly', v: 'lantern', fit: 0.9, cloth: '#5fe0d0', trim: '#b8fff4', glow: '#7ff0e0', core: '#ffc860' },
    medusa: { custom: 'jelly', v: 'abyssal', fit: 0.85, cloth: '#6a3aa8', trim: '#c890f0', glow: '#a060e0', core: '#e070ff', deep: '#1e0c34' },
    moonfox: { custom: 'fox', v: 'moon', fit: 0.92, cloth: '#c8d4e8', trim: '#5a6a8a', mark: '#5a6a8a', ear: '#e8c8d0', tip: '#f8fbff', eye: '#9ad8ff', fire: '#a8d8ff' },
    ninetail: { custom: 'fox', v: 'ninetail', fit: 0.88, cloth: '#f0d8a0', trim: '#7ad8ff', mark: '#a8784a', ear: '#f0c8b0', tip: '#fff8e8', eye: '#7ad8ff', fire: '#7ad8ff' },
    cobra: { custom: 'serpent', v: 'cobra', fit: 0.92, cloth: '#2e2a22', trim: '#e8c84a', band: '#e8c84a', eye: '#b8ff5a', venom: '#a8f040' },
    naga: { custom: 'serpent', v: 'naga', fit: 0.78, cloth: '#3aa8a0', trim: '#e8c060', gold: '#e8c060', skin: '#56bcae', eye: '#ffe27a', glow: '#7af0e0' },
    gorgon: { custom: 'serpent', v: 'gorgon', fit: 0.8, cloth: '#5a8a4a', trim: '#c8c0a8', skin: '#9ab888', hair: '#82c056', eye: '#e8ff60', glow: '#d8ffa0', weapon: 'bow' },
    starserpent: { custom: 'serpent', v: 'cosmic', fit: 0.6, cloth: '#2a2a6a', trim: '#c8b8ff', neb: '#c8b8ff', haze: '#8a70ff', eye: '#f0e8ff' },
    hydra: { custom: 'serpent', v: 'hydra', fit: 0.8, cloth: '#3a8a3a', trim: '#a8d870', belly: '#a8d870', eye: '#f0f060', horn: '#d8d0b0', venom: '#b8ff5a' },
  });
})(typeof window !== 'undefined' ? window : globalThis);
