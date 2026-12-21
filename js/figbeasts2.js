// NO ROAD BACK - soldiers that are creatures, part two: the Thunderbird, the Silverback, the Giant Scorpion and the
// Hundred-Handed on the field. Same space as js/figures.js: body radius 10, facing +x, +y on the right.
(function (root) {
  'use strict';
  const G = root.G;
  if (!G || !G.Fig || !G.Fig.lib) return;
  const CUSTOM = G.Fig.CUSTOM, KITS = G.Fig.KITS, lib = G.Fig.lib;
  const TAU = lib.TAU, OUT = lib.OUT, PI = Math.PI, mix = lib.mix, lerp = lib.lerp, clamp01 = lib.clamp01, easeOut = lib.easeOut, smooth = lib.smooth;
  const ell = lib.ell, line = lib.line, limb = lib.limb, poly = lib.poly, glow = lib.glow, FS = lib.FS, SV = lib.SV, RS = lib.RS, RT = lib.RT;
  const sin = Math.sin, cos = Math.cos;

  // ---------------- brushes ----------------
  function pen(ctx) { ctx.strokeStyle = OUT; ctx.lineWidth = lib.pw(); }
  function ink(ctx, col, w) { ctx.strokeStyle = col; ctx.lineWidth = w; ctx.stroke(); pen(ctx); }                       // stroke the path, put the pen back
  function inked(ctx, col, w) { ctx.strokeStyle = lib.inkOf(col); ctx.lineWidth = w + 1.2 * lib.pk(); ctx.stroke(); ink(ctx, col, w); }      // the same with a dark edge
  function faint(ctx, col, w, a) { const A = lib.alpha(); ctx.globalAlpha = a * A; ink(ctx, col, w); ctx.globalAlpha = A; }
  function wash(ctx, col, a) { const A = lib.alpha(); ctx.globalAlpha = a * A; ctx.fillStyle = col; ctx.fill(); ctx.globalAlpha = A; }
  function jab(a, k) { return a < 0 ? 0 : a < k ? easeOut(a / k) : 1 - smooth((a - k) / (1 - k)); }                    // out fast, home slowly
  function rnd(n) { const h = sin(n * 12.9898 + 78.233) * 43758.5453; return h - Math.floor(h); }
  // a closed, rounded shape through the middles of its corners
  function blob(ctx, p, fill, noStroke) {
    const n = p.length;
    ctx.beginPath(); ctx.moveTo((p[n - 2] + p[0]) / 2, (p[n - 1] + p[1]) / 2);
    for (let i = 0; i < n; i += 2) { const j = (i + 2) % n; ctx.quadraticCurveTo(p[i], p[i + 1], (p[i] + p[j]) / 2, (p[i + 1] + p[j + 1]) / 2); }
    ctx.closePath(); if (noStroke) { ctx.fillStyle = fill; ctx.fill(); } else FS(ctx, fill);
  }
  // one feather laid into the open path: from its quill (bx, by) to its tip, w wide
  function quill(ctx, bx, by, px, py, w) {
    const dx = px - bx, dy = py - by, d = Math.sqrt(dx * dx + dy * dy) || 1, nx = -dy / d * w, ny = dx / d * w, mx = bx + dx * 0.62, my = by + dy * 0.62;
    ctx.moveTo(bx - nx * 0.6, by - ny * 0.6); ctx.quadraticCurveTo(mx - nx * 1.3, my - ny * 1.3, px, py); ctx.quadraticCurveTo(mx + nx * 1.3, my + ny * 1.3, bx + nx * 0.6, by + ny * 0.6); ctx.closePath();
  }
  // a jagged spark between two points
  function spark(ctx, x0, y0, x1, y1, seed, col, w, halo) {
    const dx = x1 - x0, dy = y1 - y0;
    ctx.beginPath(); ctx.moveTo(x0, y0);
    for (let i = 1; i < 4; i++) { const j = (rnd(seed * 3.1 + i * 1.7) - 0.5) * 0.6; ctx.lineTo(x0 + dx * i / 4 - dy * j, y0 + dy * i / 4 + dx * j); }
    ctx.lineTo(x1, y1);
    if (halo) faint(ctx, halo, w * 3.2, 0.4);
    ink(ctx, col, w);
  }
  // a ring spreading over the ground from a blow, and the cracks under it
  function shockwave(ctx, x, y, k, r0, r1, col, cracks, seed) {
    const A = lib.alpha(), r = lerp(r0, r1, easeOut(k));
    ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.globalAlpha = A * (1 - k) * 0.75; ink(ctx, col, 1.5 - k);
    ctx.beginPath(); ctx.arc(x, y, r * 0.62, 0, TAU); ctx.globalAlpha = A * (1 - k) * 0.4; ink(ctx, col, 0.8);
    if (cracks) {
      ctx.beginPath();
      for (let i = 0; i < cracks; i++) {
        const a = i * TAU / cracks + rnd(seed + i) * 0.7, l = r0 + (r1 - r0) * 0.6 * (0.55 + rnd(seed + i * 3.3) * 0.45) * Math.min(1, k * 4), b = a + (rnd(seed + i * 7.1) - 0.5) * 0.7;
        ctx.moveTo(x + cos(a) * r0 * 0.4, y + sin(a) * r0 * 0.4); ctx.lineTo(x + cos(a) * l * 0.6, y + sin(a) * l * 0.6); ctx.lineTo(x + cos(b) * l, y + sin(b) * l);
      }
      ctx.globalAlpha = A * (1 - k * k) * 0.6; ink(ctx, 'rgba(30,22,18,1)', 0.7);
    }
    ctx.globalAlpha = A;
  }

  // ================= the Thunderbird: a great storm bird, sparks along its flight feathers =================
  KITS.tbird = { custom: 'tbird', fit: 0.8, cloth: '#3d5680', trim: '#f4dfa0', head: '#f3f0e6', beak: '#eaa828', bolt: '#bfe8ff', eye: '#ffe45a' };
  const TTX = new Float64Array(12), TTY = new Float64Array(12), TMX = new Float64Array(12), TMY = new Float64Array(12);
  // one wing in its own frame (the shoulder at 0,0, the span along s*y), turned forward by th; f is how far it is spread
  function twing(ctx, S, s, th, f, c, energy) {
    const L = 14.5 * f, n = 11, wx = 2.2, wy = s * 0.4 * L, hx = 0.6, hy = s * 0.62 * L;
    SV(ctx); ctx.translate(1.3, s * 2.1); RT(ctx, -s * th);
    // flight feathers: the secondaries lie back, the primaries fan round to the tip like fingers
    ctx.beginPath();
    for (let i = 0; i < n; i++) {
      const q = i / (n - 1), sec = q <= 0.4, k = sec ? q / 0.4 : (q - 0.4) / 0.6;
      const bx = sec ? lerp(-1.6, wx - 1, k) : lerp(wx - 1, hx, k), by = sec ? lerp(s * 0.7, wy, k) : lerp(wy, hy, k);
      const ph = sec ? 0.03 + 0.2 * k : lerp(0.24, 1.36, Math.pow(k, 1.1)), len = (sec ? lerp(7.2, 8.4, k) : 8.4 + 1.2 * sin(k * PI * 0.7)) * (0.88 + 0.12 * f);
      const px = bx - cos(ph) * len, py = by + s * sin(ph) * len;
      quill(ctx, bx, by, px, py, sec ? 1.5 : 1.2);
      TTX[i] = px; TTY[i] = py; TMX[i] = lerp(bx, px, 0.44); TMY[i] = lerp(by, py, 0.44);
    }
    FS(ctx, c.fl);
    // the white-gold bars across them
    ctx.beginPath(); ctx.moveTo(TMX[0], TMY[0]); for (let i = 1; i < n; i++) ctx.lineTo(TMX[i], TMY[i]); ink(ctx, c.bar, 1.2);
    ctx.beginPath(); ctx.moveTo(lerp(TMX[0], TTX[0], 0.6), lerp(TMY[0], TTY[0], 0.6)); for (let i = 1; i < n; i++) ctx.lineTo(lerp(TMX[i], TTX[i], 0.6), lerp(TMY[i], TTY[i], 0.6)); faint(ctx, c.bar, 0.5, 0.7);
    // the coverts over the arm, a paler row at the leading edge
    blob(ctx, [-2.2, s * 0.1, 1.8, 0, wx + 1.3, wy * 0.8, wx + 1.1, wy + s * 0.8, hx + 1.5, hy + s * 1.6, hx - 1, hy + s * 1.1, wx - 2.9, wy + s * 0.4, -3.6, s * 1.9], c.cv);
    blob(ctx, [-0.6, s * 0.6, 1.5, s * 0.6, wx + 0.6, wy * 0.84, wx + 0.5, wy + s * 0.8, hx + 0.8, hy + s * 1, wx - 0.9, wy + s * 0.4, -1.2, s * 1.7], c.cvL, true);
    ctx.beginPath(); for (let i = 1; i <= 6; i++) { const q = i / 7, x = lerp(-2.6, wx - 2.2, Math.min(1, q / 0.62)) - Math.max(0, q - 0.62) * 4, y = lerp(s * 1.4, hy, q); ctx.moveTo(x + 1.3, y - s * 0.5); ctx.quadraticCurveTo(x - 0.3, y, x + 0.5, y + s * 1); } faint(ctx, c.fl, 0.5, 0.7);
    // sparks that leap from tip to tip
    if (!S.down) {
      const tick = Math.floor(S.t * 12), m = energy > 0.3 ? 4 : 2;
      for (let j = 0; j < m; j++) {
        const i = 2 + Math.floor(rnd(tick * 1.7 + j * 5.3 + s * 2.1 + S.id) * 8);
        if (rnd(tick + j * 9.1 + s) < 0.5 + energy * 0.5) spark(ctx, TTX[i], TTY[i], TTX[i + 1] - (j & 1 ? 1.6 : 0), TTY[i + 1] + s * (j & 1 ? 1.4 : 0), tick + j * 3 + s, c.white, 0.4, c.bolt);
        glow(ctx, TTX[i], TTY[i], 2.4 + energy, c.bolt, 0.32 + energy * 0.2); glow(ctx, TTX[i], TTY[i], 0.45, c.white, 0.95);
      }
    }
    RS(ctx); pen(ctx);
  }
  CUSTOM.tbird = function (ctx, S) {
    const k = S.k, P = S.P, T = S.T, t = S.t, id = S.id, down = S.down;
    const atk = S.atk, hit = jab(atk, 0.3), wind = S.wind, p = S.cast > 0 ? 1 - S.cast : -1;
    const clap = p < 0 ? 0 : p < 0.24 ? easeOut(p / 0.24) : p < 0.5 ? 1 : 1 - smooth((p - 0.5) / 0.5), flash = p >= 0.2 ? clamp01((p - 0.2) / 0.8) : -1;
    const fl = down ? 0 : sin(t * 5.6 + id * 1.3);
    const c = { fl: T(mix(k.cloth, '#101626', 0.24)), cv: P.cloth, cvL: P.clothL, bar: P.trim, bolt: T(k.bolt), white: T('#ffffff') };
    const energy = Math.max(wind, clap, hit);
    let th = down ? -0.5 : -0.24 + 0.16 * fl - wind * 0.5 + hit * 0.7, f = down ? 0.92 : 0.86 + 0.14 * fl - wind * 0.08;
    th = lerp(th, 1.36, clap); f = lerp(f, 1, clap);
    ctx.translate(hit * 1.6 - wind * 0.9 - clap * 1.2, 0);
    if (!down) glow(ctx, 0, 0, 11 + energy * 4, c.bolt, 0.05 + energy * 0.08);
    // the forked tail: two long streamers and two shorter feathers between them
    const sw = down ? 0.5 : sin(t * 1.7 + id) * 0.5;
    blob(ctx, [-3.6, -2.4, -9, -4.4 + sw, -18, -7 + sw * 1.6, -15.4, -3.4 + sw * 1.3, -12.4, -1.6 + sw, -10.6, sw * 0.8, -12.4, 1.6 + sw, -15.4, 3.4 + sw * 1.3, -18, 7 + sw * 1.6, -9, 4.4 + sw, -3.6, 2.4], c.fl);
    ctx.beginPath(); for (const s of [-1, 1]) { ctx.moveTo(-5, s * 1.1); ctx.lineTo(-13.2, s * 3.2 + sw * 1.2); ctx.moveTo(-5, s * 0.3); ctx.lineTo(-11, s * 1.2 + sw * 0.9); } ctx.moveTo(-5, 0); ctx.lineTo(-9.6, sw * 0.7); faint(ctx, c.cv, 0.5, 0.9);
    ctx.beginPath(); for (const s of [-1, 1]) { ctx.moveTo(-13.4, s * 2.6 + sw * 1.2); ctx.lineTo(-14.6, s * 5.6 + sw * 1.3); } ink(ctx, c.bar, 1.1);
    if (!down) for (const s of [-1, 1]) { glow(ctx, -16.4, s * 6 + sw * 1.5, 2.3, c.bolt, 0.25 + 0.15 * sin(t * 13 + s + id)); glow(ctx, -16.4, s * 6 + sw * 1.5, 0.4, c.white, 0.9); }
    // wings
    for (const s of [-1, 1]) twing(ctx, S, s, th, f, c, energy);
    // the body: a slate back with a paler mantle, a white ruff at the neck
    ell(ctx, -0.6, 0, 5.6, 3.4, P.cloth);
    ctx.beginPath(); for (const q of [-4, -2, 0, 2]) { ctx.moveTo(q - 1.1, -2.2); ctx.quadraticCurveTo(q + 0.9, 0, q - 1.1, 2.2); } faint(ctx, P.clothL, 0.6, 0.85);
    ctx.beginPath(); ctx.moveTo(-5.4, 0); ctx.lineTo(3, 0); faint(ctx, P.clothD, 0.7, 0.6);
    const hc = T(k.head), hd = T(mix(k.head, k.cloth, 0.3));
    blob(ctx, [5.4, 0, 4.6, -2.9, 2.4, -2.4, 3, -1.1, 2, 0, 3, 1.1, 2.4, 2.4, 4.6, 2.9], hd);
    // the head: pale, dark-browed, a crest swept back, a hooked beak
    SV(ctx); ctx.translate(6.4 + hit * 0.8, 0); RT(ctx, S.look * 0.6);
    ctx.beginPath(); quill(ctx, -0.8, 0, -4.6, 0, 0.75); quill(ctx, -0.6, -0.9, -3.8, -1.9, 0.6); quill(ctx, -0.6, 0.9, -3.8, 1.9, 0.6); FS(ctx, P.clothD);
    ell(ctx, 0, 0, 2.6, 2.3, hc);
    const bk = T(k.beak), gape = atk >= 0 ? sin(Math.min(1, atk * 2.5) * PI) * 0.5 : clap * 0.3;
    poly(ctx, [1.8, 0.2, 4.2, 0.3 + gape, 1.8, 1], T(mix(k.beak, '#000000', 0.25)));
    blob(ctx, [1.6, -1.15, 3.6, -0.95, 5.3, -0.1, 5.5, 0.7, 4.4, 0.25, 3, 0.5, 1.6, 0.5], bk);
    poly(ctx, [4.5, -0.45, 5.5, 0.05, 5.5, 0.75, 4.7, 0.2], T('#4a3010'), true);
    ell(ctx, 1.75, -0.3, 0.5, 0.85, T(mix(k.beak, '#ffffff', 0.45)));
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(1.9, s * 0.75); ctx.quadraticCurveTo(0.6, s * 1.2, -1, s * 2.15); ctx.lineTo(-0.2, s * 1.3); ctx.closePath(); ctx.fillStyle = P.clothD; ctx.fill(); }
    if (down) { ctx.beginPath(); for (const s of [-1, 1]) { ctx.moveTo(0.5, s * 1.45); ctx.lineTo(1.5, s * 1.25); } ink(ctx, OUT, 0.5); }
    else for (const s of [-1, 1]) { if (energy > 0.2) glow(ctx, 1, s * 1.42, 2.3, T(k.eye), 0.3 * energy); glow(ctx, 1, s * 1.42, 0.52, T(k.eye), 1); glow(ctx, 1.2, s * 1.42, 0.2, T('#3a2a08'), 1); }
    RS(ctx); pen(ctx);
    if (down) return;
    // a bolt from the beak
    if (atk >= 0 && atk < 0.5) {
      const q = Math.min(1, atk * 4), tick = Math.floor(t * 24), A = lib.alpha();
      ctx.globalAlpha = A * (1 - atk * 2);
      spark(ctx, 12, 0, 12 + 12 * q, (rnd(tick) - 0.5) * 3, tick, c.white, 0.6, c.bolt); spark(ctx, 12 + 5 * q, 0, 12 + 10 * q, (rnd(tick + 4) - 0.5) * 9, tick + 2, c.white, 0.5, c.bolt);
      ctx.globalAlpha = A; glow(ctx, 12.4, 0, 2.2 + q * 1.6, c.bolt, 0.5 * (1 - atk * 2));
    }
    // the thunderclap: a flash where the wings meet, a ring, forks of lightning
    if (flash >= 0 && flash < 1) {
      const cx = 13.4, A = lib.alpha(), a = 1 - flash, tick = Math.floor(t * 20);
      glow(ctx, cx, 0, 5 + flash * 5, c.bolt, 0.6 * a); glow(ctx, cx, 0, 2.6 * a + 0.6, c.white, 0.95 * a);
      ctx.globalAlpha = A * a;
      ctx.beginPath(); ctx.arc(cx, 0, 2.5 + easeOut(flash) * 14, 0, TAU); ink(ctx, c.white, 1 * a + 0.3);
      ctx.beginPath(); ctx.arc(cx, 0, 1.5 + easeOut(flash) * 9, 0, TAU); ink(ctx, T(k.trim), 0.7);
      for (let i = 0; i < 6; i++) { const an = i * TAU / 6 + rnd(tick + i) * 0.8, r0 = 2 + flash * 4, r1 = r0 + 3.5 + rnd(tick * 2 + i) * 3.5; spark(ctx, cx + cos(an) * r0, sin(an) * r0, cx + cos(an) * r1, sin(an) * r1, tick + i * 2, c.white, 0.5, c.bolt); }
      ctx.globalAlpha = A;
    }
  };

  // ================= the Silverback: a giant gorilla on its knuckles =================
  KITS.silverback = { custom: 'silverback', fit: 0.9, cloth: '#2e2c34', trim: '#b9c0cb', hide: '#4c4750', eye: '#e8a23c' };
  const SBA = new Float64Array(8);
  // where one arm's fist is: SBA[0..1] the fist, [2] its size, [3] how much of the swing is through
  function sbFist(S, s, hs, raise, slam) {
    const A = S.atk, wind = S.wind, sx = 3, sy = s * 6.6;
    let ph = s * 0.1, R = 7.4 + S.walk * s * 2.5, sc = 1;
    if (S.down) { ph = s * 1.25; R = 9.2; }
    else if (s === hs && A >= 0) { const thru = easeOut(Math.min(1, A / 0.42)), back = A > 0.42 ? smooth((A - 0.42) / 0.58) : 0; ph = lerp(lerp(s * 2.05, -s * 0.85, thru), ph, back); R = lerp(8.4 + 4.4 * sin(PI * Math.min(1, A / 0.42)), R, back); sc = 1 + 0.18 * (1 - back); }
    else if (s === hs && wind > 0) { ph = lerp(ph, s * 2.05, wind); R = lerp(R, 8.4, wind); sc = 1 + 0.1 * wind; }
    let fx = sx + cos(ph) * R, fy = sy + sin(ph) * R;
    if (raise > 0 || slam > 0) { fx += (7.9 - fx) * raise + (14 - fx) * slam; fy += (s * 2.5 - fy) * raise + (s * 2.9 - fy) * slam; sc = 1 + 0.42 * raise + 0.12 * slam; }
    SBA[0] = fx; SBA[1] = fy; SBA[2] = sc;
  }
  function sbArm(ctx, S, s, c, bend) {
    const sx = 3, sy = s * 6.6, fx = SBA[0], fy = SBA[1], sc = SBA[2];
    const dx = fx - sx, dy = fy - sy, d = Math.sqrt(dx * dx + dy * dy) || 1;
    let nx = -dy / d, ny = dx / d; if (ny * s < 0) { nx = -nx; ny = -ny; }
    const e = Math.max(1.2, bend * Math.sqrt(Math.max(0, 64 - d * d * 0.25))), ex = (sx + fx) / 2 + nx * e, ey = (sy + fy) / 2 + ny * e;
    limb(ctx, sx, sy, ex, ey, 4.9, c.coat); limb(ctx, ex, ey, fx, fy, 4.3 * (0.6 + 0.4 * sc), c.coat);
    SV(ctx); ctx.translate(fx, fy); RT(ctx, Math.atan2(fy - ey, fx - ex)); ctx.scale(sc, sc);
    ell(ctx, 0.5, 0, 2.7, 2.6, c.hide);
    ctx.beginPath(); for (const q of [-1.3, 0, 1.3]) { ctx.moveTo(2.1, q - 0.45); ctx.quadraticCurveTo(2.9, q, 2.1, q + 0.45); } faint(ctx, c.hideD, 0.5, 0.9);
    RS(ctx); pen(ctx);
  }
  CUSTOM.silverback = function (ctx, S) {
    const k = S.k, P = S.P, T = S.T, t = S.t, id = S.id, down = S.down, u = S.u;
    const c = { coat: P.cloth, coatD: P.clothD, hide: T(k.hide), hideD: T(mix(k.hide, '#000000', 0.45)) };
    if (S.atk >= 0 && !u.atkOn) { u.atkOn = true; u.atkSide = !u.atkSide; } else if (S.atk < 0) u.atkOn = false;
    const hs = u.atkSide ? -1 : 1, A = S.atk, wind = S.wind, walk = S.walk, p = S.cast > 0 ? 1 - S.cast : -1;
    const thru = A >= 0 ? easeOut(Math.min(1, A / 0.42)) : 0, back = A > 0.42 ? smooth((A - 0.42) / 0.58) : 0;
    const raise = p < 0 ? 0 : p < 0.24 ? easeOut(p / 0.24) : p < 0.4 ? 1 : p < 0.48 ? 1 - (p - 0.4) / 0.08 : 0;
    const slam = p < 0.4 ? 0 : p < 0.48 ? (p - 0.4) / 0.08 : 1 - smooth((p - 0.48) / 0.52), shock = p > 0.48 ? (p - 0.48) / 0.52 : -1;
    const br = down ? 0 : S.breathe, sway = down ? 0 : walk * 0.05;
    const tw = down ? 0 : hs * (A >= 0 ? (0.24 * (1 - thru) - 0.36 * thru) * (1 - back) : 0.24 * wind) + sway;
    ctx.translate((A >= 0 ? thru * (1 - back) * 1.8 : -wind * 0.8) + slam * 1.6 - raise * 1, 0);
    SV(ctx); RT(ctx, tw);
    // hind feet, turned out
    for (const s of [-1, 1]) {
      const fx = -6.8 - walk * s * 2.3, fy = s * (down ? 6.6 : 5.6);
      limb(ctx, -5.6, s * 3.8, fx, fy, 3.6, c.coat); ell(ctx, fx + 0.9, fy + s * 0.5, 2.5, 1.9, c.hide, s * 0.5);
    }
    // arms that rest on the ground go under the shoulders; a swinging or a raised one is drawn last
    const over = [false, false];
    for (const s of [-1, 1]) {
      const up = !down && (raise > 0.15 || slam > 0.1 || (s === hs && (A >= 0 ? back < 0.6 : wind > 0.4)));
      over[s < 0 ? 0 : 1] = up;
      if (!up) { sbFist(S, s, hs, raise, slam); sbArm(ctx, S, s, c, down ? 0.2 : 0.62); }
    }
    // the trunk: a broad back, heavy at the shoulders
    const bw = 1 + br * 0.03;
    blob(ctx, [6.4, 0, 5.6, -5.4 * bw, 2.4, -8.6 * bw, -2.6, -7.6 * bw, -7.2, -5.8, -10.2, -3.2, -10.8, 0, -10.2, 3.2, -7.2, 5.8, -2.6, 7.6 * bw, 2.4, 8.6 * bw, 5.6, 5.4 * bw], c.coat);
    ell(ctx, 0.6, 0, 5.6, 7.4 * bw, c.coat);
    // the silver saddle over the loins, its hair brushed forward at the edge
    const sil = P.trim, A0 = lib.alpha();
    ctx.beginPath(); ctx.moveTo(-0.8, -6.5); ctx.quadraticCurveTo(1.6, 0, -0.8, 6.5); ctx.quadraticCurveTo(-4.4, 6.9, -7.6, 4.6); ctx.quadraticCurveTo(-9.9, 0, -7.6, -4.6); ctx.quadraticCurveTo(-4.4, -6.9, -0.8, -6.5); ctx.closePath();
    wash(ctx, sil, 0.9);
    ctx.beginPath(); ctx.ellipse(-3.2, -1.2, 3.4, 3.6, 0, 0, TAU); wash(ctx, T(mix(k.trim, '#ffffff', 0.5)), 0.3);
    ctx.beginPath(); for (let i = -4; i <= 4; i++) { const y = i * 1.45, x = 0.35 - y * y * 0.045; ctx.moveTo(x - 0.9, y); ctx.lineTo(x + 0.9 + (i & 1) * 0.5, y + (i > 0 ? -0.25 : 0.25)); } faint(ctx, sil, 0.75, 0.9);
    ctx.beginPath(); for (let i = -3; i <= 3; i++) { const y = i * 1.5 + 0.7; ctx.moveTo(-8.4 + y * y * 0.05, y); ctx.lineTo(-7 + y * y * 0.05, y * 0.94); } for (const q of [-5.4, -3.2]) { ctx.moveTo(q, -4.4); ctx.quadraticCurveTo(q + 0.8, 0, q, 4.4); } faint(ctx, T(mix(k.trim, '#000000', 0.42)), 0.5, 0.55);
    ctx.beginPath(); ctx.moveTo(-9.6, 0); ctx.lineTo(3.4, 0); faint(ctx, c.coatD, 0.8, 0.55);
    ctx.globalAlpha = A0;
    // shoulders
    for (const s of [-1, 1]) ell(ctx, 3, s * 6.5 * bw, 3.9, 3.5, P.cloth, s * 0.35);
    // the head: a domed skull with a crest along it, a heavy brow, a bare muzzle
    SV(ctx); ctx.translate(7 + (A >= 0 ? thru * (1 - back) * 0.8 : 0), 0); RT(ctx, down ? 0.5 : S.look * 0.5 + (A >= 0 ? -hs * 0.2 * (1 - back) : hs * 0.15 * wind));
    for (const s of [-1, 1]) ell(ctx, 0.5, s * 3.3, 1, 0.85, c.hide);
    ell(ctx, 0.5, 0, 3.7, 3.4, P.cloth);
    ell(ctx, -0.5, 0, 3, 1.05, P.clothL);
    const roar = down ? 0 : Math.max(A >= 0 ? sin(Math.min(1, A * 2) * PI) : 0, raise * 0.8);
    ell(ctx, 3.5 + roar * 0.4, 0, 1.9 + roar * 0.3, 2.35, c.hide);
    if (roar > 0.2) { ell(ctx, 4.5 + roar * 0.4, 0, 0.9, 1.3 * roar, T('#6a1a1a')); ctx.fillStyle = T('#f4efe0'); ctx.beginPath(); ctx.arc(4.9 + roar * 0.4, -0.85 * roar, 0.3, 0, TAU); ctx.arc(4.9 + roar * 0.4, 0.85 * roar, 0.3, 0, TAU); ctx.fill(); }
    else { ctx.fillStyle = c.hideD; ctx.beginPath(); ctx.arc(4.7, -0.6, 0.38, 0, TAU); ctx.arc(4.7, 0.6, 0.38, 0, TAU); ctx.fill(); }
    ctx.beginPath(); ctx.moveTo(2.2, -2.7); ctx.quadraticCurveTo(3.5, 0, 2.2, 2.7); inked(ctx, c.coatD, 1.25);
    if (down) { ctx.beginPath(); for (const s of [-1, 1]) { ctx.moveTo(3.05, s * 0.95); ctx.lineTo(3.25, s * 1.75); } ink(ctx, OUT, 0.45); }
    else for (const s of [-1, 1]) { glow(ctx, 3.3, s * 1.35, 0.48, T(k.eye), 1); if (roar > 0.2) glow(ctx, 3.3, s * 1.35, 1.2, T(k.eye), 0.4); }
    RS(ctx); pen(ctx);
    for (const s of [-1, 1]) if (over[s < 0 ? 0 : 1]) {
      sbFist(S, s, hs, raise, slam);
      // the sweep of the haymaker
      if (s === hs && A >= 0 && A < 0.5) {
        const sx = 3, sy = s * 6.6, a1 = Math.atan2(SBA[1] - sy, SBA[0] - sx), R = Math.sqrt((SBA[0] - sx) * (SBA[0] - sx) + (SBA[1] - sy) * (SBA[1] - sy)) + 1.4, a0 = a1 + s * Math.min(1.5, 2.9 * thru);
        ctx.beginPath(); ctx.arc(sx, sy, R, a0, a1, s > 0); ctx.arc(sx, sy, Math.max(0, R - 3.6), a1, a0 - s * 0.1, s < 0); ctx.closePath(); wash(ctx, '#ffffff', 0.3 * (1 - A * 2));
      }
      sbArm(ctx, S, s, c, raise > 0 || slam > 0 ? 0.5 : 0.4);
    }
    RS(ctx); pen(ctx);
    // the pound: rings and cracks where the fists came down
    if (shock >= 0 && shock < 1) { shockwave(ctx, 14.5, 0, shock, 3, 15, T('#f0e6d0'), 9, id); if (shock < 0.3) glow(ctx, 14.5, 0, 5, T('#fff6e0'), 0.5 * (1 - shock / 0.3)); }
  };

  // ================= the Giant Scorpion: armoured plates, two pincers, the sting arched over its back =================
  KITS.giantscorpion = { custom: 'giantscorpion', fit: 0.82, cloth: '#d2a050', trim: '#6e4220', claw: '#bd7c30', bulb: '#3c2218', venom: '#8ae84a' };
  function bez(u, a, b, c, d) { const v = 1 - u; return v * v * v * a + 3 * v * v * u * b + 3 * v * u * u * c + u * u * u * d; }
  function bezd(u, a, b, c, d) { const v = 1 - u; return 3 * v * v * (b - a) + 6 * v * u * (c - b) + 3 * u * u * (d - c); }
  const SCW = [2.7, 3.3, 3.8, 4.2, 4.4, 4.3, 3.9];                      // the plates of the back, rear to front
  // one pincer at the end of its arm, pointing along +x; open 0..1
  function chela(ctx, s, open, c) {
    SV(ctx); ctx.translate(2.4, -s * 0.9); RT(ctx, -s * open * 0.75);
    blob(ctx, [-0.6, -s * 0.1, 1.2, -s * 1.2, 3.6, -s * 1, 5.4, s * 0.5, 3.4, s * 0.1, 1.4, s * 0.5], c.claw);
    ctx.beginPath(); ctx.moveTo(4, -s * 0.5); ctx.lineTo(5.4, s * 0.5); ink(ctx, c.dark, 0.8);
    RS(ctx);
    blob(ctx, [2, s * 0.2, 2.6, s * 2.2, 5.2, s * 2, 7.6, s * 0.3, 7.5, -s * 0.1, 5, s * 0.6, 3.4, s * 0.3], c.claw);
    ctx.beginPath(); ctx.moveTo(6, s * 0.9); ctx.lineTo(7.6, 0); ink(ctx, c.dark, 0.9);
    ell(ctx, 0.9, s * 0.3, 2.9, 2.2, c.claw, s * 0.2);
    ctx.beginPath(); ctx.arc(0.9, s * 0.3, 1.5, 0, TAU); faint(ctx, c.dark, 0.45, 0.5);
    ctx.beginPath(); for (let i = 0; i < 3; i++) { ctx.moveTo(3.6 + i * 0.9, s * 0.42 - s * i * 0.08); ctx.lineTo(3.8 + i * 0.9, -s * 0.05 - s * i * 0.08); } faint(ctx, c.dark, 0.4, 0.9);
    pen(ctx);
  }
  CUSTOM.giantscorpion = function (ctx, S) {
    const k = S.k, P = S.P, T = S.T, t = S.t, id = S.id, down = S.down;
    const amp = Math.sqrt(S.walk * S.walk + S.bounce * S.bounce), step = amp > 0 ? t * (S.u.moving ? 9.2 : 7.4) + id * 1.7 : 0;
    const A = S.atk, thrust = jab(A, 0.3), wind = S.wind, p = S.cast > 0 ? 1 - S.cast : -1;
    const whip = p < 0 ? 0 : p < 0.1 ? -0.5 * (p / 0.1) : p < 0.26 ? lerp(-0.5, 1, easeOut((p - 0.1) / 0.16)) : 1 - smooth((p - 0.26) / 0.74);
    const c = { claw: T(k.claw), dark: P.trim, plate: P.cloth, leg: T(mix(k.cloth, k.trim, 0.45)) };
    ctx.translate(thrust * 1.6 - wind * 0.8 + Math.max(0, whip) * 1.2, 0);
    // eight legs, stepping in turn
    for (const s of [-1, 1]) for (let j = 0; j < 4; j++) {
      const hx = 4.4 - j * 1.7, hy = s * 2.7, st = down ? 0 : sin(step + j * PI + (s > 0 ? PI : 0)) * 0.24 * Math.min(1, amp * 1.3);
      const a = (0.82 + j * 0.5 - st) * s, bend = (down ? 1.5 : lerp(-0.62, 0.66, j / 3)) * s, l1 = down ? 3 : 4.3, l2 = down ? 3.2 : 4.9 + (j === 3 ? 0.8 : 0);
      const kx = hx + cos(a) * l1, ky = hy + sin(a) * l1, fx = kx + cos(a + bend) * l2, fy = ky + sin(a + bend) * l2;
      limb(ctx, hx, hy, kx, ky, 1.45, c.leg); limb(ctx, kx, ky, fx, fy, 1.05, c.leg);
      ctx.beginPath(); ctx.moveTo(lerp(kx, fx, 0.7), lerp(ky, fy, 0.7)); ctx.lineTo(fx, fy); ink(ctx, c.dark, 0.7);
    }
    // the tail's path: back from the body, up, and forward over it (a whip throws it far over the head)
    const sw = down ? 0 : sin(t * 1.9 + id) * 0.7 + S.walk * 0.5, wf = Math.max(0, whip), wb = Math.max(0, -whip);
    let x0 = -6.4, y0 = 0, x1 = -16.5 - wb * 2, y1 = sw * 0.6, x2 = -13.5 + wf * 12 - wb * 2, y2 = sw * 1.6, x3 = lerp(0.4, 16.5, wf) - wb * 4 - wind * 1.5 + thrust * 1, y3 = sw * (1 - wf);
    if (down) { x1 = -12; y1 = 1; x2 = -15; y2 = 5; x3 = -12; y3 = 10; }
    const NS = 5;
    // the first rings lie low, behind the body
    for (let i = 0; i < 2; i++) { const q = (i + 0.5) / (NS + 0.6), x = bez(q, x0, x1, x2, x3), y = bez(q, y0, y1, y2, y3); ell(ctx, x, y, 1.75, 1.55, c.plate, Math.atan2(bezd(q, y0, y1, y2, y3), bezd(q, x0, x1, x2, x3))); }
    // the pincers' arms
    const open = down ? 0.12 : A >= 0 ? (A < 0.3 ? 0.8 * (1 - A / 0.3) : 0.05) : 0.36 + sin(t * 1.5 + id) * 0.1 + wind * 0.5;
    for (const s of [-1, 1]) {
      const bx = 5.6, by = s * 2.5, ex = 8.4 + thrust * 1.6 - wind * 0.8, ey = s * (6.6 - thrust * 2.4 + wind * 0.6 + (down ? -1 : 0)), hx = 10.8 + thrust * 4.6 - wind * 1.4 + S.walk * s * 0.4, hy = s * (5.2 - thrust * 2.6 + (down ? -1.4 : 0));
      limb(ctx, bx, by, ex, ey, 2.1, c.claw); limb(ctx, ex, ey, hx, hy, 1.9, c.claw);
      SV(ctx); ctx.translate(hx, hy); RT(ctx, -s * (0.32 - thrust * 0.2));
      chela(ctx, s, open + (s > 0 ? 0 : sin(t * 1.1 + id) * 0.06), c);
      RS(ctx);
      if (A >= 0.24 && A < 0.5) glow(ctx, hx + 6.4, hy - s * 2.2, 2.2, T('#ffffff'), 0.6 * (1 - (A - 0.24) / 0.26));
    }
    pen(ctx);
    // the back: seven plates, each lapping the one behind, dark at its edge
    for (let i = 0; i < 7; i++) {
      const x = -6 + i * 1.25, w = SCW[i];
      ell(ctx, x, 0, 1.7, w, c.plate);
      ctx.beginPath(); ctx.ellipse(x, 0, 1.45, w - 0.25, 0, PI * 0.62, PI * 1.38); faint(ctx, c.dark, 0.6, 0.75);
    }
    // the head shield, with its eyes and jaws
    for (const s of [-1, 1]) ell(ctx, 7.3, s * 0.85, 1.05, 0.75, c.claw);
    blob(ctx, [7.2, 0, 6.9, -2.9, 4.4, -4.3, 1.7, -4.1, 1.2, 0, 1.7, 4.1, 4.4, 4.3, 6.9, 2.9], c.plate);
    ell(ctx, 3.9, 0, 2.2, 2.9, c.plate);
    ctx.beginPath(); ctx.moveTo(6.6, 0); ctx.lineTo(2, 0); faint(ctx, c.dark, 0.5, 0.6);
    ctx.fillStyle = T('#1a1210'); ctx.beginPath(); ctx.arc(4.6, -0.75, 0.5, 0, TAU); ctx.arc(4.6, 0.75, 0.5, 0, TAU); ctx.arc(6.3, -2.2, 0.3, 0, TAU); ctx.arc(6.3, 2.2, 0.3, 0, TAU); ctx.arc(5.8, -2.8, 0.26, 0, TAU); ctx.arc(5.8, 2.8, 0.26, 0, TAU); ctx.fill();
    if (!down) { ctx.fillStyle = T('#ffd890'); ctx.beginPath(); ctx.arc(4.75, -0.85, 0.17, 0, TAU); ctx.arc(4.75, 0.65, 0.17, 0, TAU); ctx.fill(); }
    // the raised rings of the tail, larger as they come up and over, then the bulb and the sting
    const A0 = lib.alpha();
    for (let i = 2; i < NS; i++) {
      const q = (i + 0.5) / (NS + 0.6), x = bez(q, x0, x1, x2, x3), y = bez(q, y0, y1, y2, y3), an = Math.atan2(bezd(q, y0, y1, y2, y3), bezd(q, x0, x1, x2, x3)), up = down ? 0 : sin(q * PI) * (1 - wf * 0.4);
      if (!down) { ctx.beginPath(); ctx.ellipse(x + 0.5, y + 0.9, 2.2, 1.9, an, 0, TAU); wash(ctx, 'rgba(10,6,14,1)', 0.2); }
      ell(ctx, x, y, 1.9 + up * 0.5, 1.6 + up * 0.35, c.plate, an);
      ctx.beginPath(); ctx.ellipse(x, y, 1.6 + up * 0.5, 1.35 + up * 0.35, an, PI * 0.6, PI * 1.4); faint(ctx, c.dark, 0.55, 0.8);
    }
    ctx.globalAlpha = A0;
    const ta = Math.atan2(bezd(1, y0, y1, y2, y3), bezd(1, x0, x1, x2, x3)), ven = T(k.venom), bulb = T(k.bulb);
    SV(ctx); ctx.translate(x3, y3); RT(ctx, ta + (down ? 0.3 : 0));
    if (!down) { ctx.beginPath(); ctx.ellipse(0.6, 1, 2.6, 2.1, 0, 0, TAU); wash(ctx, 'rgba(10,6,14,1)', 0.2); }
    blob(ctx, [1.6, -1.1, 3.6, -1.2, 5.6, -0.1, 6.3, 1.1, 4.6, 0.5, 3.2, 0.5, 1.6, 0.9], bulb);
    ell(ctx, 0, 0, 2.5, 2.05, bulb);
    ctx.beginPath(); ctx.arc(-0.2, 0, 1.2, PI * 1.1, PI * 1.9); faint(ctx, T(mix(k.bulb, '#ffffff', 0.4)), 0.5, 0.7);
    if (!down) {
      const pulse = 0.7 + 0.3 * sin(t * 4 + id);
      glow(ctx, 6.4, 1.2, 2 + wf * 2.4 + wind, ven, 0.5 * pulse + wf * 0.3); glow(ctx, 6.4, 1.2, 0.75, ven, 1); glow(ctx, 6.2, 1, 0.26, T('#ffffff'), 0.9);
      const dr = (t * 0.9 + id * 0.37) % 1; glow(ctx, 6.5 + dr * 0.6, 1.4 + dr * 2.2, 0.45 * (1 - dr) + 0.15, ven, 0.9 * (1 - dr));
    }
    RS(ctx); pen(ctx);
    if (down) return;
    // the sting's lash: a green streak, and venom thrown ahead
    if (p >= 0.1 && p < 0.6) {
      const a = 1 - (p - 0.1) / 0.5;
      ctx.beginPath(); ctx.moveTo(x0 - 6, 0); ctx.quadraticCurveTo(3, -3.5, x3 + 2, y3); ctx.quadraticCurveTo(3, 3.5, x0 - 6, 0); wash(ctx, ven, 0.16 * a);
      ctx.beginPath(); ctx.arc(x3 + 4, 0, 4.5, -1.1, 1.1); faint(ctx, ven, 1.1, 0.8 * a);
      for (let i = 0; i < 5; i++) { const an = (i - 2) * 0.42, d = 5 + (1 - a) * 9 + rnd(id + i) * 3; glow(ctx, x3 + 3 + cos(an) * d, sin(an) * d, 0.9 * a + 0.2, ven, 0.9 * a); }
    }
  };

  // ================= the Hundred-Handed: a primordial giant under a fan of arms =================
  KITS.hundredhanded = { custom: 'hundredhanded', fit: 0.84, cloth: '#958c76', trim: '#c9953a', beard: '#e2ddd0', stone: '#7c7870', wood: '#6e4c2c', glow: '#ffd67a' };
  // the arms: tier (0 the farthest back), side, the angle it is held at, its reach, what it holds
  const HARMS = [];
  (function () {
    const tiers = [{ ox: -4.2, oy: 3, r: 10.4, a: [1.2, 1.95, 2.72] }, { ox: -1.8, oy: 5.4, r: 12, a: [0.7, 1.3, 1.92, 2.52] }, { ox: 0.9, oy: 7.4, r: 11.2, a: [0.26, 0.9, 1.56] }];
    const holds = { '2:-1:1': 'club', '2:1:1': 'blade', '1:-1:2': 'rock', '1:1:1': 'rock', '1:1:3': 'club', '1:-1:0': 'blade', '2:1:2': 'rock' };
    for (let tr = 0; tr < 3; tr++) for (const s of [-1, 1]) for (let j = 0; j < tiers[tr].a.length; j++) HARMS.push({ tier: tr, s: s, ox: tiers[tr].ox, oy: tiers[tr].oy * s, a: tiers[tr].a[j], r: tiers[tr].r, hold: holds[tr + ':' + s + ':' + j] || '', n: HARMS.length });
  })();
  function hhItem(ctx, hold, c) {
    if (hold === 'club') { limb(ctx, -1.6, 0, 6.6, 0, 1.5, c.wood); ell(ctx, 6.4, 0, 2.6, 1.7, c.wood); ctx.fillStyle = c.bronze; ctx.beginPath(); ctx.arc(5.6, -0.8, 0.42, 0, TAU); ctx.arc(7.2, 0.5, 0.42, 0, TAU); ctx.arc(6.3, 0.9, 0.36, 0, TAU); ctx.arc(7.3, -0.7, 0.36, 0, TAU); ctx.fill(); }
    else if (hold === 'blade') {
      line(ctx, -1.8, 0, 0.6, 0, c.wood, 1.1);
      poly(ctx, [1, -1.25, 6.2, -1.1, 7.4, -0.2, 6.4, 0.1, 7, 0.9, 5.6, 1.2, 1, 1.25], c.bronze);
      line(ctx, 1.4, -0.2, 6.2, -0.2, c.bronzeL, 0.45); line(ctx, 0.9, -2, 0.9, 2, c.bronze, 1.1);
      ctx.beginPath(); ctx.moveTo(3.2, 1.2); ctx.lineTo(3.6, 0.5); ctx.moveTo(4.8, -1.1); ctx.lineTo(4.5, -0.5); ink(ctx, c.verd, 0.5);
    }
  }
  function hhRock(ctx, c) {
    poly(ctx, [-3, -0.6, -1.6, -2.8, 1.2, -3, 3.1, -1.2, 2.9, 1.4, 0.8, 3, -2, 2.4], c.stone);
    ctx.beginPath(); ctx.moveTo(-1.6, -2.8); ctx.lineTo(-0.3, -0.4); ctx.lineTo(2.9, 1.4); ctx.moveTo(-0.3, -0.4); ctx.lineTo(-2, 2.4); faint(ctx, c.stoneD, 0.5, 0.8);
    ctx.beginPath(); ctx.moveTo(-1.2, -2.2); ctx.lineTo(0.9, -2.4); ctx.lineTo(2.3, -1); faint(ctx, c.stoneL, 0.5, 0.7);
  }
  CUSTOM.hundredhanded = function (ctx, S) {
    const k = S.k, P = S.P, T = S.T, t = S.t, id = S.id, down = S.down;
    const A = S.atk, wind = S.wind, walk = S.walk, p = S.cast > 0 ? 1 - S.cast : -1;
    const raise = p < 0 ? 0 : p < 0.24 ? easeOut(p / 0.24) : p < 0.4 ? 1 : p < 0.48 ? 1 - (p - 0.4) / 0.08 : 0;
    const slam = p < 0.4 ? 0 : p < 0.48 ? (p - 0.4) / 0.08 : 1 - smooth((p - 0.48) / 0.52), shock = p > 0.48 ? (p - 0.48) / 0.52 : -1;
    const skin = P.cloth, bronze = P.trim, gl = T(k.glow);
    const c = { wood: T(k.wood), bronze: bronze, bronzeL: T(mix(k.trim, '#ffffff', 0.5)), verd: T('#5c8a72'), stone: T(k.stone), stoneD: T(mix(k.stone, '#000000', 0.45)), stoneL: T(mix(k.stone, '#ffffff', 0.4)) };
    const tcol = [T(mix(k.cloth, '#1a1622', 0.46)), T(mix(k.cloth, '#1a1622', 0.2)), skin], lift = T(mix(k.cloth, '#fff2d6', 0.25));
    const lunge = jab(A, 0.4);
    ctx.translate(lunge * 1.8 - wind * 0.9 + slam * 1 - raise * 0.6, 0);
    if (!down) glow(ctx, -1, 0, 15 + raise * 3, gl, 0.07 + raise * 0.07 + 0.02 * sin(t * 1.7 + id));
    // feet
    for (const s of [-1, 1]) ell(ctx, 0.6 + walk * s * 3.4, s * 3.9, 3.6, 2.5, tcol[1]);
    // a kilt of dark hide trailing behind the hips
    blob(ctx, [-3, -6.4, -7.4, -5.6 + walk * 0.5, -9.4, -2, -9.8 - S.bounce * 0.5, 0, -9.4, 2, -7.4, 5.6 + walk * 0.5, -3, 6.4, -1, 0], T('#4a3a30'));
    ctx.beginPath(); for (const q of [-4, -1.4, 1.4, 4]) { ctx.moveTo(-3.6, q * 0.9); ctx.lineTo(-9, q); } faint(ctx, T('#2c221c'), 0.6, 0.7);
    // the fan of arms, the farthest first
    for (let i = 0; i < HARMS.length; i++) {
      const o = HARMS[i], s = o.s, tr = o.tier;
      if (tr === 2 && i === 14) hhTrunk(ctx, S, c, skin, bronze, gl, raise);             // the trunk lies under the foremost arms
      let a = o.a, R = o.r, bend = (i & 1 ? 0.2 : -0.14), hs = 1;
      if (down) { a = o.a * 0.86 + (rnd(i + id) - 0.5) * 0.5; R *= 0.78; bend = (rnd(i * 3 + id) - 0.5) * 0.7; }
      else {
        a += sin(t * 1.25 + i * 1.9 + id) * 0.1 + sin(t * 0.7 + i * 0.83) * 0.05 + walk * 0.05 * (i & 1 ? 1 : -1);
        R *= 1 + sin(t * 1.6 + i * 2.3 + id) * 0.04;
        if (A >= 0) { const h = jab(clamp01((A - (2.72 - o.a) * 0.07) / 0.8), 0.36); a *= 1 - 0.6 * h; R *= 1 + 0.17 * h; hs += 0.15 * h; }
        else if (wind > 0) { a = Math.min(2.95, a * (1 + 0.14 * wind)); R *= 1 - 0.1 * wind; }
        if (raise > 0) { R *= 1 - 0.5 * raise; hs += 0.5 * raise; bend += 0.14 * raise * (i & 1 ? 1 : -1); a = lerp(a, a * 0.82 + 0.34, raise); }
        if (slam > 0) { R *= 1 + 0.2 * slam; a = lerp(a, a * 0.9, slam); }
      }
      const hx = o.ox + cos(a) * R, hy = o.oy + s * sin(a) * R, dx = hx - o.ox, dy = hy - o.oy;
      const ex = o.ox + dx * 0.5 - dy * bend * s, ey = o.oy + dy * 0.5 + dx * bend * s, fa = Math.atan2(hy - ey, hx - ex);
      const col = raise > 0.3 && tr > 0 ? (tr === 2 ? lift : tcol[2]) : tcol[tr], w = tr === 0 ? 1.9 : tr === 1 ? 2.7 : 3.5;
      if (tr === 0) { ctx.beginPath(); ctx.moveTo(o.ox, o.oy); ctx.quadraticCurveTo(ex, ey, hx, hy); inked(ctx, col, w); }
      else { limb(ctx, o.ox, o.oy, ex, ey, w, col); limb(ctx, ex, ey, hx, hy, w * 0.86, col); }
      if (tr === 2) { const bx = lerp(ex, hx, 0.5), by = lerp(ey, hy, 0.5), cx = lerp(ex, hx, 0.8), cy = lerp(ey, hy, 0.8); ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(cx, cy); ctx.lineCap = 'butt'; inked(ctx, bronze, w * 0.92); ctx.lineCap = 'round'; }
      SV(ctx); ctx.translate(hx, hy); RT(ctx, fa + (o.hold === 'club' || o.hold === 'blade' ? s * -0.5 : 0)); ctx.scale(hs, hs);
      if (o.hold === 'club' || o.hold === 'blade') hhItem(ctx, o.hold, c);
      ell(ctx, 0.3, 0, tr === 0 ? 1.3 : tr === 1 ? 1.8 : 2.25, tr === 0 ? 1.2 : tr === 1 ? 1.6 : 2, col);
      if (o.hold === 'rock') { ctx.translate(1.2, 0); hhRock(ctx, c); }
      else if (tr > 0 && !o.hold) { ctx.beginPath(); for (const q of [-0.8, 0, 0.8]) { ctx.moveTo(1.2, q * (tr === 2 ? 1.2 : 1)); ctx.lineTo(2 + (tr === 2 ? 0.3 : 0), q * (tr === 2 ? 1.5 : 1.2)); } faint(ctx, lib.inkOf(col), 0.45, 0.9); }
      RS(ctx); pen(ctx);
    }
    if (down) return;
    // the Earthshatter: the ground rings and splits all round
    if (shock >= 0 && shock < 1) { shockwave(ctx, 2, 0, shock, 6, 27, T('#f4e2b8'), 14, id); if (shock < 0.3) glow(ctx, 2, 0, 16, gl, 0.3 * (1 - shock / 0.3)); }
    // the wave of a strike
    if (A >= 0.1 && A < 0.55) { const q = (A - 0.1) / 0.45, Al = lib.alpha(); ctx.globalAlpha = Al * (1 - q) * 0.5; ctx.beginPath(); ctx.arc(2, 0, 13 + q * 5, -1.25 + q * 0.3, 1.25 - q * 0.3); ink(ctx, T('#ffffff'), 2.2 * (1 - q) + 0.4); ctx.globalAlpha = Al; }
  };
  // the trunk and head of the Hundred-Handed
  function hhTrunk(ctx, S, c, skin, bronze, gl, raise) {
    const k = S.k, T = S.T, t = S.t, id = S.id, down = S.down, br = down ? 0 : S.breathe, bw = 1 + br * 0.03;
    const dk = T(mix(k.cloth, '#1a1622', 0.4));
    blob(ctx, [4.2, 0, 3.8, -5.2 * bw, 1.6, -9 * bw, -2.6, -8.6 * bw, -5.4, -5.6, -6.4, 0, -5.4, 5.6, -2.6, 8.6 * bw, 1.6, 9 * bw, 3.8, 5.2 * bw], skin);
    for (const s of [-1, 1]) ell(ctx, -0.6, s * 4.3 * bw, 3.6, 3.9, skin, s * 0.2);
    // weathering: old cracks, and a seam of light down the spine
    ctx.beginPath(); ctx.moveTo(-4.6, -3.2); ctx.lineTo(-3, -2.4); ctx.lineTo(-2.6, -0.9); ctx.moveTo(-1.6, 6.4); ctx.lineTo(-0.4, 5); ctx.lineTo(-1, 3.6); ctx.moveTo(1.8, -6.8); ctx.lineTo(0.6, -5.6); ctx.moveTo(-4.2, 3.6); ctx.lineTo(-3.2, 4.6); faint(ctx, dk, 0.5, 0.75);
    ctx.beginPath(); ctx.moveTo(-5.6, 0); ctx.lineTo(-4, 0.5); ctx.lineTo(-2.8, -0.4); ctx.lineTo(-1.2, 0.3); ctx.lineTo(0.2, 0); ink(ctx, down ? dk : bronze, 0.6);
    if (!down) { const pu = 0.5 + 0.5 * sin(t * 1.7 + id); for (const q of [-4.4, -2.6, -0.8]) glow(ctx, q, 0, 1.5 + raise, gl, 0.28 + 0.2 * pu + raise * 0.3); }
    // a bronze torque round the neck
    ctx.beginPath(); ctx.ellipse(1.8, 0, 3.5, 4.3, 0, PI * 0.56, PI * 1.44); inked(ctx, bronze, 1);
    // the head: grey hair, a diadem, the beard jutting forward
    SV(ctx); ctx.translate(2.6, 0); RT(ctx, down ? 0.5 : S.look * 0.5);
    const beard = T(k.beard), hair = T(mix(k.beard, '#6a6660', 0.45));
    blob(ctx, [-3.4, 0, -3, -2.8, -0.6, -3.5, 0.4, -2, 0.4, 2, -0.6, 3.5, -3, 2.8], hair);
    blob(ctx, [1.6, -2.9, 4.4, -2.3, 6.4, -1, 7.7, 0.15, 6.4, 1.1, 4.4, 2.3, 1.6, 2.9], beard);
    ctx.beginPath(); ctx.moveTo(3.2, -1.6); ctx.lineTo(6, -0.6); ctx.moveTo(3.4, 0); ctx.lineTo(6.8, 0.15); ctx.moveTo(3.2, 1.6); ctx.lineTo(6, 0.8); faint(ctx, hair, 0.5, 0.9);
    ell(ctx, 0.8, 0, 3, 2.9, skin);
    ell(ctx, 3.5, 0, 0.9, 0.7, skin);
    ctx.beginPath(); ctx.moveTo(-1.6, -2.2); ctx.quadraticCurveTo(-2.6, 0, -1.6, 2.2); faint(ctx, hair, 1.5, 0.9);
    // the diadem: a band with three points and a stone at the brow
    ctx.beginPath(); ctx.ellipse(0.8, 0, 2.75, 2.65, 0, -PI * 0.72, PI * 0.72); inked(ctx, bronze, 1.05);
    poly(ctx, [2.9, -0.7, 4.7, 0, 2.9, 0.7], bronze);
    for (const s of [-1, 1]) poly(ctx, [1.9, s * 1.9, 3.2, s * 2.9, 0.9, s * 2.75], bronze);
    if (down) ell(ctx, 3.2, 0, 0.5, 0.5, T('#7a3020'));
    else { glow(ctx, 3.2, 0, 1.6 + raise, gl, 0.6); glow(ctx, 3.2, 0, 0.55, T('#fff6d8'), 1); for (const s of [-1, 1]) glow(ctx, 2.9, s * 1.5, 0.5 + raise * 0.3, gl, 1); }
    RS(ctx); pen(ctx);
  }
})(typeof window !== 'undefined' ? window : globalThis);
