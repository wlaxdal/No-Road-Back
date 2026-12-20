// NO ROAD BACK - soldiers on the field: four siege machines (onager, rocket cart, trebuchet, the Worldbreaker) and the war drummer.
// Drawn the way js/figures.js draws: a body radius of 10, facing +x, +y the figure's right.
(function (root) {
  'use strict';
  const G = root.G;
  if (!G || !G.Fig || !G.Fig.lib) return;
  const F = G.Fig, L = F.lib, CUSTOM = F.CUSTOM, KITS = F.KITS, SUB = F.SUB;
  const TAU = L.TAU, OUT = L.OUT, PI = Math.PI, lerp = L.lerp, clamp01 = L.clamp01, easeOut = L.easeOut, smooth = L.smooth;
  const ell = L.ell, line = L.line, limb = L.limb, poly = L.poly, glow = L.glow, flame = L.flame, FS = L.FS, SV = L.SV, RS = L.RS, RT = L.RT, rider = L.rider, human = L.human;
  const sin = Math.sin, cos = Math.cos;

  // ---------------- shared brushes ----------------
  const WOOD = '#8a6238', WOODD = '#5a3c22', WOODL = '#b08a54', IRON = '#4a4c56', IROND = '#2c2c34', TYRE = '#3a2c20', ROPE = '#c8b078', ROPED = '#8a7448', STONE = '#9a9a98';
  function pen(ctx) { ctx.strokeStyle = OUT; ctx.lineWidth = L.pw(); }
  function box(ctx, x, y, w, h, col) { ctx.beginPath(); ctx.rect(x, y, w, h); FS(ctx, col); }
  function faint(ctx, col, w, a) { const A = L.alpha(); ctx.globalAlpha = a * A; ctx.strokeStyle = col; ctx.lineWidth = w; ctx.stroke(); ctx.globalAlpha = A; pen(ctx); }
  // a wheel from above: the tyre, its iron band, and cleats that pass over as it rolls
  function wheel(ctx, S, x, y, len, wid) {
    const T = S.T, c = wid * 0.8;
    ctx.beginPath(); ctx.moveTo(x - len + c, y - wid); ctx.lineTo(x + len - c, y - wid); ctx.quadraticCurveTo(x + len, y - wid, x + len, y); ctx.quadraticCurveTo(x + len, y + wid, x + len - c, y + wid);
    ctx.lineTo(x - len + c, y + wid); ctx.quadraticCurveTo(x - len, y + wid, x - len, y); ctx.quadraticCurveTo(x - len, y - wid, x - len + c, y - wid); ctx.closePath(); FS(ctx, T(TYRE));
    line(ctx, x - len * 0.78, y, x + len * 0.78, y, T('#7a7a84'), wid * 0.5);
    const ph = S.walk !== 0 || S.bounce > 0 ? S.t * 1.6 : 0.2;
    ctx.beginPath();
    for (let i = 0; i < 3; i++) { const q = ((i / 3 + ph) % 1 + 1) % 1, cx = x + (q - 0.5) * len * 1.7, hw = wid * Math.sqrt(Math.max(0.1, 1 - (q - 0.5) * (q - 0.5) * 3)); ctx.moveTo(cx, y - hw); ctx.lineTo(cx, y + hw); }
    ctx.strokeStyle = T(IROND); ctx.lineWidth = 0.45; ctx.stroke(); pen(ctx);
  }
  // nail heads and rivets: one path of dots
  function studs(ctx, pts, r, col) { ctx.beginPath(); for (let i = 0; i < pts.length; i += 2) { ctx.moveTo(pts[i] + r, pts[i + 1]); ctx.arc(pts[i], pts[i + 1], r, 0, TAU); } ctx.fillStyle = col; ctx.fill(); }
  // how far a throwing arm has gone over: 0 drawn back and loaded, 1 thrown. It flies over in the first part of the
  // strike, is wound back down through the wait for the next shot, and rests loaded when there is nobody to shoot at.
  function armState(S, swing, shape) {
    const u = S.u, cd = (u.def && u.def.cd) || 5;
    let a;
    if (S.atk >= 0) { const e = clamp01(S.atk / swing); a = shape ? Math.pow(e, shape) : e * e; }
    else {
      const tgt = S.ready ? 1 - smooth(clamp01((1 - u.atkT / cd) / 0.7)) : 0, dt = S.t - (u._armT || 0);
      a = u._arm === undefined || !(dt >= 0 && dt < 0.5) ? tgt : u._arm + Math.max(-dt * 1.1, Math.min(dt * 1.1, tgt - u._arm));
    }
    u._arm = a; u._armT = S.t;
    return a;
  }
  // what stands high is drawn a little way up the screen from its foot, whichever way the machine faces
  let UX = 0, UY = 0;
  function lift(S, k) { if (S.down) { UX = 0; UY = 0; return; } const f = S.u.face || 0; UX = -sin(f) * k; UY = -cos(f) * k; }
  // a crewman, turned to face his work
  function crew(ctx, S, kit, x, y, sc, rot) { SV(ctx); ctx.translate(x, y); RT(ctx, rot); rider(ctx, S, kit, 0, 0, sc); RS(ctx); pen(ctx); }
  const GUNNER = { cloth: '#a8482a', trim: '#e8c870', armor: 'tunic', head: 'cap', weapon: 'linstock' };
  const HAULER = { cloth: '#5a6a4a', trim: '#d8c8a0', armor: 'leather', head: 'hood', weapon: 'none' };

  // ---------------- the onager ----------------
  CUSTOM.onager = function (ctx, S) {
    const P = S.P, T = S.T, t = S.t, atk = S.atk, down = S.down;
    const a = down ? 1 : armState(S, 0.26);
    const hit = atk >= 0.26 ? 1 - (atk - 0.26) / 0.74 : 0, jolt = hit > 0 ? sin((atk - 0.26) * 46) * hit : 0;
    const winding = !down && S.ready && atk < 0 && a > 0.03;
    lift(S, 0.3);
    if (!down) crew(ctx, S, SUB.crew, -13.6, 6.4, 0.56, -0.62 + (winding ? sin(t * 8) * 0.16 : 0));
    ctx.translate(jolt * 0.9 + hit * hit * 1.4, 0);                       // the whole frame bucks when the arm lands
    for (const x of [-7.6, 6.2]) { line(ctx, x, -7, x, 7, T(IROND), 1); for (const s of [-1, 1]) wheel(ctx, S, x, s * 7.5, 2.5, 1.25); }
    // the frame: two sills and their ties
    box(ctx, -10.4, -4.4, 2.2, 8.8, P.clothD); box(ctx, 7.2, -4.4, 2, 8.8, P.clothD);
    for (const s of [-1, 1]) { box(ctx, -11.2, s * 5.3 - 1.25, 21, 2.5, P.cloth); line(ctx, -10.4, s * 5.3 + 0.3, 9, s * 5.3 + 0.3, P.clothD, 0.35); }
    studs(ctx, [-9.3, -5.3, -9.3, 5.3, 8.2, -5.3, 8.2, 5.3], 0.45, T(IROND));
    // the windlass at the tail, its handspikes turning while the arm is hauled down
    const wa = winding ? t * 6 : 0.7;
    limb(ctx, -8.1, -6.9, -8.1, 6.9, 1.7, T(WOODD));
    for (const s of [-1, 1]) { line(ctx, -8.1 - cos(wa) * 2.3, s * 7.2, -8.1 + cos(wa) * 2.3, s * 7.2, T(WOODL), 0.7); line(ctx, -8.1 - sin(wa) * 2.3, s * 7.9, -8.1 + sin(wa) * 2.3, s * 7.9, T(WOODL), 0.7); }
    for (const y of [-1.2, 0, 1.2]) line(ctx, -8.9, y, -7.3, y + 0.3, T(ROPE), 0.45);
    // the skein: a thick twisted bundle of rope the arm is set in
    limb(ctx, 3.2, -6.4, 3.2, 6.4, 3.5, T(ROPE));
    ctx.beginPath(); for (let i = -4; i <= 4; i++) { if (i === 0) continue; ctx.moveTo(1.9, i * 1.35 - 0.55); ctx.lineTo(4.5, i * 1.35 + 0.55); } ctx.strokeStyle = T(ROPED); ctx.lineWidth = 0.5; ctx.stroke(); pen(ctx);
    for (const s of [-1, 1]) ell(ctx, 3.2, s * 6.7, 2.1, 1.05, T(IRON));
    // the arm, its shadow on the frame, and the padded bar it slams into
    const ang = down ? 2.75 : a * 1.72, hgt = sin(ang), tx0 = 3.2 - 12.6 * cos(ang), tipx = tx0 + UX * hgt * 12, tipy = UY * hgt * 12, big = 1 + hgt * 0.22;
    const bx = 5.9 + UX * 7, by = UY * 7, squash = hit * hit;
    if (!down) {
      ctx.beginPath(); ctx.moveTo(3.2, 0.5); ctx.lineTo(tx0, 0.5); faint(ctx, '#0a0814', 2.2, 0.2);
      if (a > 0.03 && atk < 0) line(ctx, -8.1, 0, tipx, tipy, T(ROPE), 0.5);                // the hauling rope
      for (const s of [-1, 1]) limb(ctx, 6.6, s * 5.3, bx, s * 5 + by, 1.5, P.clothD);      // the uprights lean up to the bar
      limb(ctx, bx, -5.6 + by, bx, 5.6 + by, 2.1, T(WOODD));
      limb(ctx, bx - 0.5 + squash * 0.3, -3.5 + by, bx - 0.5 + squash * 0.3, 3.5 + by, 3 - squash * 0.8, T('#d0a878'));
      ctx.beginPath(); for (const y of [-2.2, 0, 2.2]) { ctx.moveTo(bx - 1.7, y + by); ctx.lineTo(bx + 0.7, y + by); } ctx.strokeStyle = T('#8a5a34'); ctx.lineWidth = 0.4; ctx.stroke(); pen(ctx);
    }
    if (atk >= 0 && atk < 0.34) { const A = L.alpha(); ctx.globalAlpha = A * 0.42 * (1 - atk / 0.34); poly(ctx, [-9.4, -2.6, tipx, tipy - 0.8, tipx, tipy + 0.8, -9.4, 2.6], '#ffffff', true); ctx.globalAlpha = A; }
    SV(ctx); if (down) { ctx.translate(3.2, 0); RT(ctx, 0.42); ctx.translate(-3.2, 0); }
    limb(ctx, 3.2, 0, lerp(3.2, tipx, 0.55), lerp(0, tipy, 0.55), 2.5 * (1 + hgt * 0.1), T(WOOD));
    limb(ctx, lerp(3.2, tipx, 0.5), lerp(0, tipy, 0.5), tipx, tipy, 1.9 * big, T(WOOD));
    for (const q of [0.3, 0.62]) { const x = lerp(3.2, tipx, q), y = lerp(0, tipy, q); line(ctx, x - UY * 4, y - 1.2 + UX * 4, x + UY * 4, y + 1.2 - UX * 4, T(IROND), 0.6); }
    ell(ctx, tipx, tipy, 2.7 * big, 2.9 * big, T(WOODD)); ell(ctx, tipx + 0.2, tipy, 1.9 * big, 2.1 * big, T('#3a2616'));
    S.loaded = !down && atk < 0 && a < 0.04;
    if (S.loaded) { ell(ctx, tipx + 0.2, tipy, 1.75, 1.75, T(STONE)); glow(ctx, tipx - 0.3, tipy - 0.5, 0.7, '#ffffff', 0.25); }
    RS(ctx); pen(ctx);
    ell(ctx, 3.2, 0, 1.5, 1.9, T(IRON));
    if (hit > 0) for (const s of [-1, 1]) glow(ctx, 8 + (1 - hit) * 3, s * (6 + (1 - hit) * 3), 2 + (1 - hit) * 3.4, '#cfc6ac', hit * 0.42);
  };

  // ---------------- the rocket cart ----------------
  function rocket(ctx, S, x, y, i) {
    const P = S.P, body = i % 2 ? P.trim : P.cloth, cap = i % 2 ? P.clothD : S.T('#e8c060');
    line(ctx, x - 2.6, y, x, y, S.T(WOODL), 0.45);
    limb(ctx, x, y, x + 5.6, y, 1.55, body);
    ctx.beginPath(); ctx.moveTo(x + 1.5, y - 0.8); ctx.lineTo(x + 1.5, y + 0.8); ctx.moveTo(x + 4.4, y - 0.8); ctx.lineTo(x + 4.4, y + 0.8); ctx.strokeStyle = cap; ctx.lineWidth = 0.42; ctx.stroke(); pen(ctx);
    poly(ctx, [x + 5.9, y - 1.05, x + 8.6, y, x + 5.9, y + 1.05], cap);
  }
  CUSTOM.rocketcart = function (ctx, S) {
    const P = S.P, T = S.T, u = S.u, t = S.t, id = S.id, atk = S.atk, cast = S.cast, down = S.down, cd = (u.def && u.def.cd) || 4;
    if (atk >= 0 && !u._rkOn) { u._rkOn = true; u._rk = ((u._rk || 0) + 3) % 5; } else if (atk < 0) u._rkOn = false;
    const shot = u._rk || 0, kick = atk >= 0 ? sin(Math.min(1, atk * 3) * PI) * 1.3 : 0, shake = cast > 0 ? sin(t * 47) * 0.45 * cast : 0;
    const gone = (1 - cast) * 6.4;                                           // the barrage: one after another they light and go
    if (!down) crew(ctx, S, GUNNER, -12.6, 6.6, 0.56, -0.5);
    ctx.translate(-kick + shake, shake * 0.5);
    // the shafts it is pushed by, the axle and its two wheels
    for (const s of [-1, 1]) limb(ctx, -5.5, s * 4.3, -12.4, s * 3.3, 1.15, T(WOODD));
    limb(ctx, -12.2, -3.5, -12.2, 3.5, 1, T(WOOD));
    line(ctx, 0, -7.6, 0, 7.6, T(IROND), 1.1);
    for (const s of [-1, 1]) { wheel(ctx, S, 0, s * 8.1, 4.5, 1.4); ell(ctx, 0, s * 8.1, 1.1, 0.75, T(WOODL)); }
    box(ctx, -6.6, -5.7, 14, 11.4, T(WOOD));
    ctx.beginPath(); for (const y of [-2.9, 0, 2.9]) { ctx.moveTo(-6.2, y); ctx.lineTo(7, y); } ctx.strokeStyle = T(WOODD); ctx.lineWidth = 0.4; ctx.stroke(); pen(ctx);
    // the rack, its front propped up: a dark bed, the rockets lying in it, slats across
    SV(ctx); if (down) RT(ctx, 0.22);
    poly(ctx, [5.2, -5.2, 8.2, -4.4, 8.2, 4.4, 5.2, 5.2], T('#3a2a1c'));
    box(ctx, -5.6, -5.3, 11.2, 10.6, T('#2a2018'));
    for (let i = 0; i < 5; i++) {
      const y = (i - 2) * 1.92, o = (i * 2) % 5;                             // o: its turn in a barrage
      if (down) { if (i % 2 === 0) rocket(ctx, S, -4.3 + (i - 2) * 0.4, y, i); continue; }
      if (cast > 0) {
        const q = gone - o;
        if (q >= 1) continue;
        const adv = q > 0 ? q * q * 15 : 0;
        rocket(ctx, S, -4.3 + adv, y, i);
        if (q > -1.2) { flame(ctx, -5.4 + adv, y, q > 0 ? 0.8 : 0.42, t, id + i * 2); if (q > 0) glow(ctx, -7.5 + adv * 0.5, y, 2.6, '#e0e0e0', 0.4); }
        continue;
      }
      if (i === shot) {
        if (atk >= 0) { const q = atk * 2.6; if (q < 1) { rocket(ctx, S, -4.3 + q * q * 15, y, i); flame(ctx, -5.4 + q * q * 15, y, 0.8, t, id); } continue; }
        if (S.ready && u.atkT > cd * 0.45) continue;                          // its place stands empty until the next is laid in
      }
      rocket(ctx, S, -4.3, y, i);
      ctx.beginPath(); ctx.moveTo(-4.3, y); ctx.quadraticCurveTo(-5.6, y + 0.9, -6.9, y + (i % 2 ? 0.7 : -0.5)); ctx.strokeStyle = T('#d8d0b8'); ctx.lineWidth = 0.35; ctx.stroke(); pen(ctx);
    }
    for (const s of [-1, 1]) box(ctx, -5.9, s * 5.2 - 0.65, 11.6, 1.3, T(WOOD));
    box(ctx, -3.5, -5.5, 1.15, 11, T(WOODL)); box(ctx, 1.3, -5.5, 1.15, 11, T(WOODL));
    studs(ctx, [-2.9, -5.2, -2.9, 5.2, 1.9, -5.2, 1.9, 5.2], 0.4, T(IROND));
    RS(ctx); pen(ctx);
    if (down) return;
    S.loaded = atk < 0;
    // fire and smoke blown out behind
    if (atk >= 0) {
      const y = (shot - 2) * 1.92, f = 1 - atk;
      if (atk < 0.4) { const k = 1 - atk / 0.4; poly(ctx, [-5.6, y - 1.4, -5.6 - 9 * k, y - 2.6 * k, -5.6 - 5.5 * k, y, -5.6 - 9 * k, y + 2.6 * k, -5.6, y + 1.4], '#ffe9a0', true); glow(ctx, -7, y, 5 * k, '#ffb040', 0.7); }
      for (let i = 0; i < 3; i++) glow(ctx, -7.5 - atk * (5 + i * 4), y + (i - 1) * 2.4 * atk, 2.4 + atk * 3.6, '#d0d0d0', f * 0.5);
    }
    if (cast > 0) {
      glow(ctx, -7.5, 0, 9, '#ffa040', 0.55 * cast);
      for (let i = 0; i < 4; i++) { const ph = (t * 1.7 + i * 0.25) % 1; glow(ctx, -8 - ph * 11, (i - 1.5) * 2.6 + sin(t * 5 + i) * 1.2, 3 + ph * 4.5, '#d6d6d6', (1 - ph) * 0.5 * cast); }
    }
  };

  // ---------------- the trebuchet ----------------
  CUSTOM.trebuchet = function (ctx, S) {
    const P = S.P, T = S.T, t = S.t, id = S.id, atk = S.atk, down = S.down;
    const H = 10, LL = 16.4, SH = 5.4, SL = 7.2;
    const a = down ? 0.92 : armState(S, 0.6, 1.5);
    const after = atk >= 0.6 ? (atk - 0.6) / 0.4 : 0, ring = atk >= 0.6 ? 1 - after : 0;
    const winding = !down && S.ready && atk < 0 && a > 0.03;
    lift(S, 0.3);
    let phi = lerp(-0.58, 1.96, a); if (ring > 0) phi += sin(after * 9) * 0.13 * ring;
    // where the two ends of the arm and the sling's pouch stand: along the machine, and how high
    const tx = -LL * cos(phi), tz = Math.max(0.6, H + LL * sin(phi)), sx = SH * cos(phi), sz = H - SH * sin(phi);
    let sg;
    if (atk >= 0) sg = atk < 0.6 ? lerp(-PI, 2.35, Math.pow(a, 1.15)) : lerp(2.35, 1.5 * PI, smooth(after)) + sin(after * 11) * 0.3 * ring;
    else sg = lerp(-PI, -PI / 2, smooth(clamp01(a * 3)));
    const px = tx - SL * cos(sg), pz = Math.max(0.5, tz + SL * sin(sg));
    const swing = ring > 0 ? sin(after * 10) * 1.7 * ring : down ? 0 : sin(t * 1.3 + id) * 0.14;
    const cx = sx + swing, cz = Math.max(2.4, sz - 3.2);
    if (!down) {
      crew(ctx, S, SUB.crew, -14.6, 6.2, 0.4, -0.5 + (winding ? sin(t * 8) * 0.16 : 0));
      crew(ctx, S, HAULER, -13.4, -6.6, 0.4, 0.55 + (winding ? sin(t * 8 + 2) * 0.16 : 0));
    }
    if (ring > 0) ctx.translate(sin(after * 13) * 0.5 * ring, 0);
    // the base: wheels, sills, ties and the trough the sling lies in
    for (const x of [-7.8, 7.8]) { line(ctx, x, -8, x, 8, T(IROND), 1); for (const s of [-1, 1]) wheel(ctx, S, x, s * 8.4, 2.7, 1.25); }
    box(ctx, -10, -5.4, 1.9, 10.8, P.clothD); box(ctx, 8.3, -5.4, 1.9, 10.8, P.clothD); box(ctx, -1, -5.4, 2, 10.8, P.clothD);
    box(ctx, -10.6, -1.7, 13, 3.4, T(WOODD)); line(ctx, -10, 0, 1.8, 0, T('#3a2616'), 1.5);
    for (const s of [-1, 1]) { box(ctx, -11, s * 6.2 - 1.2, 22, 2.4, P.cloth); line(ctx, -10.4, s * 6.2 + 0.3, 10.4, s * 6.2 + 0.3, P.clothD, 0.35); line(ctx, -5.6, s * 5.2, -1, s * 1.9, P.clothD, 0.9); line(ctx, 5.6, s * 5.2, 1, s * 1.9, P.clothD, 0.9); }
    studs(ctx, [-9, -6.2, -9, 6.2, 9.2, -6.2, 9.2, 6.2, 0, -6.2, 0, 6.2], 0.45, T(IROND));
    // the winch at the tail
    const wa = winding ? t * 6 : 0.7;
    limb(ctx, -9.1, -4.6, -9.1, 4.6, 1.5, T(WOODD));
    for (const s of [-1, 1]) { line(ctx, -9.1 - cos(wa) * 2, s * 4.9, -9.1 + cos(wa) * 2, s * 4.9, T(WOODL), 0.65); line(ctx, -9.1 - sin(wa) * 2, s * 4.3, -9.1 + sin(wa) * 2, s * 4.3, T(WOODL), 0.65); }
    // shadows of what swings overhead
    if (!down) {
      ctx.beginPath(); ctx.moveTo(sx + 0.8, 0.9); ctx.lineTo(tx + 0.8, 0.9); faint(ctx, '#0a0814', 2.4, 0.2);
      ctx.beginPath(); ctx.ellipse(cx + 0.8, 0.9, 3, 3.8, 0, 0, TAU); ctx.fillStyle = 'rgba(10,8,20,0.2)'; ctx.fill();
    }
    SV(ctx); if (down) { RT(ctx, 0.3); ctx.translate(1.5, 2.2); }
    const X = function (x, z) { return x + UX * z; }, Y = function (y, z) { return y + UY * z; };
    const tX = X(tx, tz), tY = Y(0, tz), sX = X(sx, sz), sY = Y(0, sz), aX = X(0, H), aY = Y(0, H);
    // the far legs of the two frames, then the weight box hanging between them
    for (const s of [-1, 1]) limb(ctx, -7.6, s * 6.2, aX, s * 4.7 + aY, 1.5, P.clothD);
    {
      const k = 1 + cz * 0.012, bx = X(cx, cz), by = Y(0, cz), w = 3 * k, h = 3.9 * k;
      line(ctx, sX, sY - 2.2, bx, by - 2.6 * k, T(IROND), 0.7); line(ctx, sX, sY + 2.2, bx, by + 2.6 * k, T(IROND), 0.7);
      box(ctx, bx - w, by - h, w * 2, h * 2, T('#6a5236'));
      ctx.beginPath(); ctx.rect(bx - w + 0.7 * k, by - h + 0.7 * k, (w - 0.7 * k) * 2, (h - 0.7 * k) * 2); ctx.fillStyle = T('#4a4a50'); ctx.fill();
      ell(ctx, bx - 0.6 * k, by - 1.5 * k, 1.3 * k, 1.2 * k, T(STONE)); ell(ctx, bx + 0.7 * k, by + 0.4 * k, 1.4 * k, 1.3 * k, T('#86868a')); ell(ctx, bx - 0.7 * k, by + 2 * k, 1.1 * k, 1 * k, T(STONE));
      ctx.beginPath(); for (const q of [-0.45, 0.45]) { ctx.moveTo(bx - w, by + q * h * 2 * 0.62); ctx.lineTo(bx + w, by + q * h * 2 * 0.62); } ctx.moveTo(bx - w, by - h); ctx.rect(bx - w, by - h, w * 2, h * 2);
      ctx.strokeStyle = T(IROND); ctx.lineWidth = 0.75; ctx.stroke(); pen(ctx);
      studs(ctx, [bx - w + 0.5, by - h + 0.5, bx + w - 0.5, by - h + 0.5, bx - w + 0.5, by + h - 0.5, bx + w - 0.5, by + h - 0.5], 0.4 * k, T('#9a9aa4'));
    }
    for (const s of [-1, 1]) limb(ctx, 7.6, s * 6.2, aX, s * 4.7 + aY, 1.5, P.cloth);
    limb(ctx, aX, aY - 5.2, aX, aY + 5.2, 1.6, T(IRON));
    // the hauling rope, the sling and its pouch
    if (winding) line(ctx, -9.1, 0, tX, tY, T(ROPE), 0.5);
    {
      const pX = X(px, pz), pY = Y(0, pz), k = 1 + pz * 0.012, slack = atk >= 0 ? 0 : 0.9;
      ctx.beginPath(); ctx.moveTo(tX, tY); ctx.quadraticCurveTo((tX + pX) / 2 - UY * 3 * slack, (tY + pY) / 2 - 1.1 - slack, pX, pY - 0.9 * k); ctx.moveTo(tX, tY); ctx.quadraticCurveTo((tX + pX) / 2 + UY * 3 * slack, (tY + pY) / 2 + 1.1 + slack, pX, pY + 0.9 * k);
      ctx.strokeStyle = T(ROPE); ctx.lineWidth = 0.5; ctx.stroke(); pen(ctx);
      ell(ctx, pX, pY, 2 * k, 2.3 * k, T('#7a5636'));
      S.loaded = !down && (atk >= 0 ? a < 0.8 : a < 0.04);
      if (S.loaded) { ell(ctx, pX, pY, 1.75 * k, 1.75 * k, T(STONE)); glow(ctx, pX - 0.4, pY - 0.5, 0.7, '#ffffff', 0.25); }
      if (atk >= 0 && atk < 0.6) { const A = L.alpha(); ctx.globalAlpha = A * 0.34 * (1 - Math.abs(atk / 0.6 - 0.6)); ctx.beginPath(); ctx.moveTo(pX, pY); ctx.quadraticCurveTo(X(tx - 6, tz * 0.6), Y(0, tz * 0.6), X(px - 7, pz * 0.4), Y(0, pz * 0.4)); ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.2; ctx.stroke(); ctx.globalAlpha = A; pen(ctx); }
    }
    // the arm: thick at the weight, slender at the sling, bound with iron
    {
      const mX = lerp(aX, tX, 0.45), mY = lerp(aY, tY, 0.45), dx = tX - sX, dy = tY - sY, d = Math.sqrt(dx * dx + dy * dy) || 1, nx = -dy / d, ny = dx / d;
      limb(ctx, sX, sY, mX, mY, 2.7, T(WOOD)); limb(ctx, lerp(aX, tX, 0.4), lerp(aY, tY, 0.4), tX, tY, 1.8, T(WOOD));
      ctx.beginPath(); for (const q of [0.2, 0.42, 0.7, 0.94]) { const x = lerp(aX, tX, q), y = lerp(aY, tY, q), w = q < 0.43 ? 1.45 : 1; ctx.moveTo(x - nx * w, y - ny * w); ctx.lineTo(x + nx * w, y + ny * w); }
      ctx.strokeStyle = T(IROND); ctx.lineWidth = 0.6; ctx.stroke(); pen(ctx);
      ell(ctx, aX, aY, 1.7, 1.7, T(IRON)); ell(ctx, sX, sY, 1.1, 2.5, T(IRON));
    }
    RS(ctx); pen(ctx);
    if (ring > 0) for (const s of [-1, 1]) glow(ctx, 9 * (after < 0.5 ? 1 : -1), s * 8, 2.4 + after * 3, '#cfc6ac', ring * 0.36);
  };

  // ---------------- the Worldbreaker ----------------
  // rune strokes, each in a 2 x 2 box
  const RUNES = [[-0.6, -1, -0.6, 1, -0.6, -1, 0.6, -0.2, -0.6, 0.3], [0, -1, 0, 1, -0.7, -0.3, 0, 0.4, 0.7, -0.3], [-0.6, -1, 0.6, 0, -0.6, 1], [-0.6, 1, -0.6, -1, 0.6, 1, 0.6, -1], [0, -1, 0.7, 0, 0, 1, -0.7, 0, 0, -1], [-0.6, -1, 0.6, 1, 0.6, -1, -0.6, 1]];
  function runes(ctx, x, w, col, lw, seed) {
    ctx.beginPath();
    for (let j = 0; j < 4; j++) { const r = RUNES[(j + seed) % 6], cy = (j - 1.5) * w * 0.46, bow = (1 - (j - 1.5) * (j - 1.5) / 5) * 0.9; ctx.moveTo(x + bow + r[1] * 0.62, cy + r[0] * 0.62); for (let i = 2; i < r.length; i += 2) ctx.lineTo(x + bow + r[i + 1] * 0.62, cy + r[i] * 0.62); }
    ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.stroke(); pen(ctx);
  }
  function shell(ctx, S, x, y, r) { ell(ctx, x, y, r, r, S.T('#34343e')); ell(ctx, x + r * 0.1, y, r * 0.3, r * 0.3, S.P.trim); glow(ctx, x - r * 0.4, y - r * 0.4, r * 0.4, '#ffffff', 0.2); }
  CUSTOM.worldbreaker = function (ctx, S) {
    const P = S.P, T = S.T, t = S.t, id = S.id, atk = S.atk, cast = S.cast, down = S.down, k = S.k;
    const kick = atk >= 0 ? (atk < 0.1 ? atk / 0.1 : 1 - smooth((atk - 0.1) / 0.9)) : 0, blast = atk >= 0 && atk < 0.4 ? 1 - atk / 0.4 : 0;
    const rumble = cast > 0 ? sin(t * 53) * 0.3 * cast : 0;
    const ember = down ? 0 : 0.55 + 0.25 * sin(t * 2.1 + id) + cast * 0.6 + blast * 0.6;
    lift(S, 0.26);
    if (!down) {
      crew(ctx, S, SUB.dwarfCrew, -16.2, 6.4, 0.36, -0.45);
      crew(ctx, S, SUB.crew, -16, -5.6, 0.34, 0.4 + sin(t * 1.1 + id) * 0.08);
      crew(ctx, S, HAULER, 3.6, 14, 0.34, -1.35);
    }
    ctx.translate(-kick * 3.6 + rumble, rumble * 0.6);
    // the wagon: six iron-shod wheels, a bed of black timber strapped and studded, a tow bar
    for (const x of [-9.4, -1.6, 6.4]) { line(ctx, x, -9.6, x, 9.6, T(IROND), 1.3); for (const s of [-1, 1]) { wheel(ctx, S, x, s * 10.1, 3.3, 1.55); ell(ctx, x, s * 10.1, 1, 0.8, P.trim); } }
    limb(ctx, 9.6, 0, 14.4, 0, 1.5, T(WOODD)); ell(ctx, 14.8, 0, 1.25, 1.25, T(IRON)); ell(ctx, 14.8, 0, 0.5, 0.5, T('#17151b'));
    box(ctx, -13.6, -8.3, 24, 16.6, P.cloth);
    ctx.beginPath(); for (const y of [-5.5, -2.8, 0, 2.8, 5.5]) { ctx.moveTo(-13.2, y); ctx.lineTo(10, y); } ctx.strokeStyle = P.clothD; ctx.lineWidth = 0.4; ctx.stroke(); pen(ctx);
    ctx.beginPath(); for (const x of [-7.2, 7.4]) { ctx.moveTo(x, -8.3); ctx.lineTo(x, 8.3); } ctx.rect(-13.1, -7.8, 23, 15.6); ctx.strokeStyle = T(IRON); ctx.lineWidth = 1.15; ctx.stroke(); pen(ctx);
    for (const x of [-13.6, 8]) for (const s of [-1, 1]) box(ctx, x, s * 6.9 - 1.4, 2.4, 2.8, T(IRON));
    studs(ctx, [-12.4, -6.9, -12.4, 6.9, 9.2, -6.9, 9.2, 6.9, -7.2, -5.6, -7.2, -2.8, -7.2, 0, -7.2, 2.8, -7.2, 5.6, 7.4, -5.6, 7.4, -2.8, 7.4, 0, 7.4, 2.8, 7.4, 5.6, -1.6, -7.8, 2.6, -7.8, -1.6, 7.8, 2.6, 7.8], 0.42, P.trim);
    // on the tail of the bed: the shells, each a load for a cart, and a keg
    shell(ctx, S, -10.9, -5.2, 2.2); shell(ctx, S, -10.9, -0.8, 2.2); shell(ctx, S, -10.2 + UX * 3, -3 + UY * 3, 2.35);
    ell(ctx, -10.6, 4.9, 2, 2, T(WOOD)); ell(ctx, -10.6, 4.9, 1.25, 1.25, T(WOODL)); ell(ctx, -10.6, 4.9, 0.4, 0.4, T(IROND));
    // the cheeks the barrel rides in, wedges driven under its breech
    for (const s of [-1, 1]) { box(ctx, -6.4, s * 6.4 - 1.35, 12.4, 2.7, T('#4a3a30')); line(ctx, -6, s * 6.4, 5.6, s * 6.4, T(IRON), 0.8); }
    poly(ctx, [-8.6, -3.4, -5.4, -2.6, -5.4, -0.5, -8.6, -0.9], T(WOODL)); poly(ctx, [-8.6, 3.4, -5.4, 2.6, -5.4, 0.5, -8.6, 0.9], T(WOODL));
    // the barrel leans up and forward; drawn along its own line
    const bx = -4 + UX * 2.5 - kick * 1.3, by = UY * 2.5, mx = 4.6 + UX * 11 - kick * 1.3, my = UY * 11, dx = mx - bx, dy = my - by, Lb = Math.sqrt(dx * dx + dy * dy), ba = Math.atan2(dy, dx);
    const hot = k.glow, iron = T(k.iron);
    // chains from its lugs down to the corners of the bed
    {
      const nx = -sin(ba), ny = cos(ba), lx = lerp(bx, mx, 0.62), ly = lerp(by, my, 0.62);
      ctx.beginPath(); for (const s of [-1, 1]) { ctx.moveTo(lx + nx * 6 * s, ly + ny * 6 * s); ctx.quadraticCurveTo(7 + kick, s * 7.6, 9.2 + kick * 1.3, s * 6.9); ctx.moveTo(bx + nx * 5 * s, by + ny * 5 * s); ctx.quadraticCurveTo(-8, s * 6.4, -7.2, s * 7.4); }
      ctx.strokeStyle = OUT; ctx.lineWidth = 1.3; ctx.stroke(); ctx.setLineDash([0.8, 0.75]); ctx.strokeStyle = T('#9a9aa6'); ctx.lineWidth = 0.75; ctx.stroke(); ctx.setLineDash([]); pen(ctx);
    }
    SV(ctx); ctx.translate(bx, by); RT(ctx, ba + (down ? 0.16 : 0));
    for (const s of [-1, 1]) { box(ctx, Lb * 0.36, s * 7.2 - 1.3, 3.2, 2.6, iron); ell(ctx, Lb * 0.36 + 1.6, s * 7.3, 1.05, 1.05, P.trim); }
    ell(ctx, -4.6, 0, 1.7, 1.7, P.trim);
    ctx.beginPath(); ctx.moveTo(0, -5.9); ctx.lineTo(Lb, -7.3); ctx.lineTo(Lb, 7.3); ctx.lineTo(0, 5.9); ctx.quadraticCurveTo(-6.6, 0, 0, -5.9); ctx.closePath(); FS(ctx, iron);
    // brass rings round it, and between them the cast runes
    const rings = [0.4, Lb * 0.36, Lb * 0.7];
    for (let i = 0; i < 3; i++) { const x = rings[i], w = 5.9 + 1.4 * x / Lb; ctx.beginPath(); ctx.moveTo(x, -w); ctx.quadraticCurveTo(x + 2.1, 0, x, w); ctx.strokeStyle = OUT; ctx.lineWidth = 2; ctx.stroke(); ctx.strokeStyle = P.trim; ctx.lineWidth = 1.3; ctx.stroke(); ctx.beginPath(); ctx.moveTo(x + 0.35, -w * 0.8); ctx.quadraticCurveTo(x + 1.6, -w * 0.4, x + 1.55, -w * 0.1); ctx.strokeStyle = T('#fff2c0'); ctx.lineWidth = 0.4; ctx.stroke(); pen(ctx); }
    if (down) { runes(ctx, Lb * 0.2, 12, T('#5a4a40'), 0.5, id); runes(ctx, Lb * 0.54, 13, T('#5a4a40'), 0.5, id + 3); }
    else {
      for (const q of [0.2, 0.54]) glow(ctx, Lb * q + 1, 0, 5.4 + cast * 3, hot, 0.2 * ember + cast * 0.3);
      runes(ctx, Lb * 0.2, 12, hot, 0.62 + cast * 0.3, id); runes(ctx, Lb * 0.54, 13, hot, 0.62 + cast * 0.3, id + 3);
      if (ember > 0.8) { runes(ctx, Lb * 0.2, 12, '#fff2c0', 0.26, id); runes(ctx, Lb * 0.54, 13, '#fff2c0', 0.26, id + 3); }
    }
    // the muzzle: a thick lip, a brass ring, the bore with fire deep in it
    ell(ctx, Lb, 0, 3.9, 7.5, iron); ell(ctx, Lb + 0.3, 0, 3.1, 6.4, P.trim); ell(ctx, Lb + 0.5, 0, 2.6, 5.6, T('#0e0c10'));
    if (!down) {
      glow(ctx, Lb + 0.9, 0, 3.4 + cast * 1.6, hot, 0.3 * ember + cast * 0.5);
      if (cast > 0) { glow(ctx, Lb + 1, 0, 7 + cast * 4, '#ffd070', 0.6 * cast); flame(ctx, Lb + 1.2, -1.6, 1 + cast * 0.5, t, id); flame(ctx, Lb + 1.4, 1.8, 0.8 + cast * 0.5, t, id + 3); }
      // heat stands over it
      for (let i = 0; i < 3; i++) { const ph = (t * 0.55 + i / 3 + id * 0.1) % 1, x = Lb + 2 + ph * 9, y = (i - 1) * 2.6; ctx.beginPath(); ctx.moveTo(x, y - 1.6); ctx.quadraticCurveTo(x + 1.2 + sin(t * 6 + i * 2) * 0.9, y, x, y + 1.6); faint(ctx, '#ffe2b0', 0.5, (1 - ph) * (0.26 + cast * 0.3)); }
      if (blast > 0) {
        const f = blast;
        poly(ctx, [Lb + 1, -5, Lb + 15 * f, -11 * f, Lb + 11 * f, -3.4 * f, Lb + 27 * f, 0, Lb + 11 * f, 3.4 * f, Lb + 15 * f, 11 * f, Lb + 1, 5], '#ffe9a0', true);
        poly(ctx, [Lb + 1, -2.6, Lb + 16 * f, 0, Lb + 1, 2.6], '#ffffff', true);
        glow(ctx, Lb + 4, 0, 13 * f, '#ffb040', 0.8);
      }
      if (atk >= 0) for (let i = 0; i < 5; i++) glow(ctx, Lb + 3 + atk * (7 + i * 5), (i - 2) * 3.6 * atk, 4 + atk * 6, i % 2 ? '#b8b8b8' : '#d8d4cc', (1 - atk) * 0.5);
    }
    RS(ctx); pen(ctx);
    if (down) return;
    S.loaded = atk < 0;
    // the ground answers: a ring of dust at the shot, sparks climbing off the runes before a bombardment
    if (atk >= 0) { ctx.beginPath(); ctx.arc(0, 0, 13 + atk * 15, 0, TAU); faint(ctx, '#ffe6b4', 1.4 * (1 - atk) + 0.2, (1 - atk) * 0.4); for (const s of [-1, 1]) for (const x of [-9, 6]) glow(ctx, x - atk * 3, s * (11 + atk * 4), 2.6 + atk * 4, '#cfc6ac', (1 - atk) * 0.4); }
    if (cast > 0) {
      ctx.fillStyle = '#ffe9a0'; const A = L.alpha();
      for (let i = 0; i < 7; i++) { const ph = (t * 1.3 + i * 0.37 + id) % 1, x = bx + dx * (0.1 + (i % 4) * 0.22) + UX * ph * 16 + sin(i * 2.4 + t * 4) * 1.2, y = by + dy * (0.1 + (i % 4) * 0.22) + ((i * 37) % 9 - 4) + UY * ph * 16; ctx.globalAlpha = A * (1 - ph) * cast; ctx.beginPath(); ctx.arc(x, y, 0.55, 0, TAU); ctx.fill(); }
      ctx.globalAlpha = A;
      ctx.beginPath(); ctx.arc(lerp(bx, mx, 0.5), lerp(by, my, 0.5), 9 + (1 - cast) * 12, 0, TAU); faint(ctx, hot, 1.2, cast * 0.55);
    }
  };

  // ---------------- the war drummer ----------------
  function stick(ctx, S, hx, hy, tx, ty, up) {
    limb(ctx, hx, hy, tx, ty, 0.8 + up * 0.25, S.T(WOODL));
    ell(ctx, tx, ty, 0.95 + up * 0.4, 0.95 + up * 0.4, S.T('#f0e6cc'));
  }
  CUSTOM.wardrummer = function (ctx, S) {
    const k = S.k, T = S.T, t = S.t, id = S.id, down = S.down, atk = S.atk, cast = S.cast, wind = S.wind, walk = S.walk;
    // the man: his hands keep to the drum, so the strike and the working are played on it, not thrown as punches
    const sway = down ? 0 : atk >= 0 ? sin(atk * PI) * 0.9 : cast > 0 ? (cast > 0.72 ? -0.9 * smooth((1 - cast) / 0.28) : -0.9 + 1.9 * easeOut(clamp01((0.72 - cast) / 0.12)) * cast / 0.72) : 0;
    ctx.translate(sway, 0);
    S.atk = -1; S.wind = 0; S.cast = 0;
    human(ctx, S, k);
    S.atk = atk; S.wind = wind; S.cast = cast;
    const P = S.P, hide = T('#eadfc4'), cx = 8.7, R = 5.3;
    if (down) {                                                              // the drum lies where it fell, the sticks beside it
      SV(ctx); ctx.translate(9.5, -7.5); RT(ctx, 0.7);
      ell(ctx, 0.9, 0, R, R * 0.74, P.cloth); ell(ctx, 0, 0, R, R * 0.7, P.trim); ell(ctx, 0, 0, R - 0.8, R * 0.7 - 0.7, hide);
      RS(ctx); pen(ctx);
      stick(ctx, S, 1, 13, 8, 15.4, 0); stick(ctx, S, 12, 4, 17, 8.5, 0);
      return;
    }
    // how high each stick stands over the skin (0: on it)
    const rate = atk >= 0 ? 0 : S.ready ? 3.1 + wind * 2.4 : walk !== 0 ? 2.3 : 1.25;
    const up = [0, 0]; let beat = 0, crash = 0;
    for (let i = 0; i < 2; i++) {
      let ph = atk >= 0 ? (atk * 3.5 + i * 0.5) % 1 : (t * rate + id * 0.37 + i * 0.5) % 1;
      up[i] = ph < 0.1 ? 0 : ph < 0.55 ? easeOut((ph - 0.1) / 0.45) : 1 - Math.pow((ph - 0.55) / 0.45, 2.2);
      if (ph < 0.2) beat = Math.max(beat, 1 - ph / 0.2);
    }
    if (cast > 0) {                                                          // Rally: both raised, then down together
      if (cast > 0.72) { up[0] = up[1] = lerp(Math.max(up[0], up[1]), 1.5, smooth(clamp01((1 - cast) / 0.2))); beat = 0; }
      else { const q = (0.72 - cast) / 0.72; up[0] = up[1] = q < 0.1 ? 1.5 * (1 - q / 0.1) : 0; crash = 1 - q; beat = crash; }
    }
    // the strap over his shoulders, the shell with its lacing, the hoop and the skin
    for (const s of [-1, 1]) line(ctx, 0.6, s * 5.6, cx - 3.4, s * 4.2, P.leatherD, 1.15);
    ell(ctx, cx + 1.1, 0, R + 0.2, R + 0.35, P.cloth);
    ctx.beginPath(); for (let i = -5; i < 5; i++) { const a0 = i * 0.26 + 0.13, a1 = a0 + (i % 2 ? 0.2 : -0.2); ctx.moveTo(cx + cos(a0) * R, sin(a0) * R); ctx.lineTo(cx + 1.1 + cos(a1) * (R + 0.15), sin(a1) * (R + 0.3)); }
    ctx.strokeStyle = hide; ctx.lineWidth = 0.4; ctx.stroke(); pen(ctx);
    ell(ctx, cx, 0, R, R, P.trim);
    const pr = R - 0.85 + beat * 0.12;
    ell(ctx, cx, 0, pr, pr, hide);
    ctx.beginPath(); ctx.arc(cx + 0.3, 0, 2.1, 0, TAU); ctx.fillStyle = T('#d6c6a2'); ctx.fill();
    { const pts = []; for (let i = 0; i < 10; i++) { const a = i * TAU / 10 + 0.31; pts.push(cx + cos(a) * (R - 0.42), sin(a) * (R - 0.42)); } studs(ctx, pts, 0.36, T('#fff0b8')); }
    if (beat > 0) { ctx.beginPath(); ctx.arc(cx + 0.3, 0, 1.2 + (1 - beat) * 2.6, 0, TAU); faint(ctx, T('#9a8a68'), 0.4, beat * 0.7); }
    // the sticks, from his hands
    for (let i = 0; i < 2; i++) {
      const s = i ? -1 : 1, hx = 6 + walk * 2 * s, hy = s * 5.6, u1 = Math.min(1, up[i]), hi = Math.max(0, up[i] - 1) * 2;
      const tx = lerp(cx + 0.6, hx + 2.6 - hi * 3.4, u1 * 0.8), ty = lerp(s * 1.5, hy + s * (0.4 + hi * 3.6), u1 * 0.8);
      stick(ctx, S, hx, hy, tx, ty, up[i]);
      ell(ctx, hx, hy, 1.45, 1.45, P.skin);
    }
    // the call goes out: a ring from the drum, a second on its heels
    if (crash > 0) {
      const q = 1 - crash, col = k.glow || '#ffe9a0';
      glow(ctx, cx, 0, 6 + q * 5, col, crash * 0.55);
      ctx.beginPath(); ctx.arc(cx - 4, 0, 7 + q * 22, 0, TAU); faint(ctx, col, 1.5 * crash + 0.3, crash * 0.85);
      if (q > 0.18) { ctx.beginPath(); ctx.arc(cx - 4, 0, 5 + (q - 0.18) * 20, 0, TAU); faint(ctx, '#ffffff', 0.7, crash * 0.6); }
    } else if (atk >= 0) { ctx.beginPath(); ctx.arc(cx, 0, 6 + atk * 7, 0, TAU); faint(ctx, k.glow || '#ffe9a0', 0.7, (1 - atk) * 0.5); }
  };

  Object.assign(KITS, {
    onager: { custom: 'onager', fit: 0.84, cloth: '#9a7448', trim: '#d8c8a0' },
    rocketcart: { custom: 'rocketcart', fit: 0.84, cloth: '#b8382a', trim: '#d8a23a' },
    trebuchet: { custom: 'trebuchet', fit: 0.8, cloth: '#8e6a40', trim: '#c8a860' },
    worldbreaker: { custom: 'worldbreaker', fit: 0.8, cloth: '#3c3238', trim: '#d8a23a', iron: '#30303a', glow: '#ff8a2a' },
    wardrummer: { custom: 'wardrummer', cloth: '#8a2a2a', trim: '#f0c860', armor: 'leather', head: 'feather', weapon: 'fist' },
  });
})(typeof window !== 'undefined' ? window : globalThis);
