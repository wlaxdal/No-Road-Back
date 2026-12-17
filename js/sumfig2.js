// NO ROAD BACK - summons figures, part two: the beetle, stag, mantis, moth, lion and djinn bodies, and the summons dressed
// as a wisp, an elemental and a golem. Same space as js/figures.js: body radius 10, facing +x, +y on the right.
(function (root) {
  'use strict';
  const G = root.G;
  if (!G || !G.Fig || !G.Fig.lib) return;
  const CUSTOM = G.Fig.CUSTOM, KITS = G.Fig.KITS, lib = G.Fig.lib;
  const TAU = lib.TAU, OUT = lib.OUT, mix = lib.mix, lerp = lib.lerp, easeOut = lib.easeOut, smooth = lib.smooth;
  const ell = lib.ell, line = lib.line, limb = lib.limb, poly = lib.poly, glow = lib.glow, flame = lib.flame, wing = lib.wing;

  // ---------------- brushes ----------------
  function pen(ctx) { ctx.strokeStyle = OUT; ctx.lineWidth = 0.8; }
  function ink(ctx, col, w) { ctx.strokeStyle = col; ctx.lineWidth = w; ctx.stroke(); pen(ctx); }                 // stroke the path, put the pen back
  function inked(ctx, col, w) { ctx.strokeStyle = OUT; ctx.lineWidth = w + 1.5; ctx.stroke(); ink(ctx, col, w); }  // the same with a dark edge
  function faint(ctx, col, w, a) { const A = lib.alpha(); ctx.globalAlpha = a * A; ink(ctx, col, w); ctx.globalAlpha = A; }
  function jab(a, k) { return a < 0 ? 0 : a < k ? easeOut(a / k) : 1 - smooth((a - k) / (1 - k)); }            // a strike: out fast, home slowly
  function rnd(n) { const h = Math.sin(n * 12.9898 + 78.233) * 43758.5453; return h - Math.floor(h); }
  function tube(ctx, x0, y0, cx, cy, x1, y1, w, col) { ctx.beginPath(); ctx.moveTo(x0, y0); ctx.quadraticCurveTo(cx, cy, x1, y1); inked(ctx, col, w); }
  function eyes(ctx, x, y, r, col, a) { for (const s of [-1, 1]) { glow(ctx, x, s * y, r * 2.4, col, 0.38 * a); glow(ctx, x, s * y, r, col, 1); } }
  function puff(ctx, x, y, rx, ry, n, d, fill) {                     // a scalloped edge: fleece, manes
    ctx.beginPath(); ctx.moveTo(x + rx, y);
    for (let i = 1; i <= n; i++) { const a = i * TAU / n, m = a - Math.PI / n; ctx.quadraticCurveTo(x + Math.cos(m) * rx * (1 + d), y + Math.sin(m) * ry * (1 + d), x + Math.cos(a) * rx, y + Math.sin(a) * ry); }
    ctx.closePath(); ctx.fillStyle = fill; ctx.fill(); ctx.stroke();
  }
  function bolt(ctx, x0, y0, x1, y1, seed, col, w, halo) {           // a jagged spark
    const dx = x1 - x0, dy = y1 - y0, len = Math.sqrt(dx * dx + dy * dy) || 1, nx = -dy / len, ny = dx / len;
    ctx.beginPath(); ctx.moveTo(x0, y0);
    for (let i = 1; i < 4; i++) { const j = (rnd(seed * 3.7 + i * 1.31) - 0.5) * len * 0.45; ctx.lineTo(x0 + dx * i / 4 + nx * j, y0 + dy * i / 4 + ny * j); }
    ctx.lineTo(x1, y1);
    if (halo) faint(ctx, halo, w * 3, 0.45);
    ink(ctx, col, w);
  }
  function fireCrest(ctx, x0, x1, n, len, t, seed, c0, c1) {         // flames along a spine
    for (let pass = 0; pass < 2; pass++) {
      const sc = pass ? 0.55 : 1, w = pass ? 0.55 : 1.15;
      ctx.beginPath();
      for (let i = 0; i < n; i++) {
        const x = lerp(x0, x1, i / (n - 1)), f = Math.sin(t * 11 + i * 2.3 + seed), side = (i & 1 ? 0.5 : -0.5) + f * 0.4;
        ctx.moveTo(x + w, -w * 0.9); ctx.lineTo(x - len * sc * (1 + f * 0.3), side); ctx.lineTo(x + w, w * 0.9);
      }
      ctx.fillStyle = pass ? c1 : c0; ctx.fill();
    }
  }

  // ================= beetle: the bronze scarab and the ironhorn =================
  const RIVETS = [[3.4, 2.2], [0, 2.8], [-3.4, 2.3], [1.7, 4.4], [-1.8, 4.4]];
  function rake(ctx, kx, ky, fx, fy, s, col) {                        // a broad, toothed digging foreleg
    const dx = fx - kx, dy = fy - ky, len = Math.sqrt(dx * dx + dy * dy) || 1, ox = -dy / len * s, oy = dx / len * s;
    ctx.beginPath(); ctx.moveTo(kx - ox * 0.7, ky - oy * 0.7); ctx.lineTo(kx + ox * 0.8, ky + oy * 0.8);
    for (let i = 1; i <= 3; i++) { const q = i / 3.3; ctx.lineTo(kx + dx * (q - 0.12) + ox, ky + dy * (q - 0.12) + oy); ctx.lineTo(kx + dx * q + ox * 2.1, ky + dy * q + oy * 2.1); }
    ctx.lineTo(fx + ox * 0.5, fy + oy * 0.5); ctx.lineTo(fx - ox * 0.5, fy - oy * 0.5);
    ctx.closePath(); ctx.fillStyle = col; ctx.fill(); ctx.stroke();
  }
  CUSTOM.beetle = function (ctx, S) {
    const k = S.k, P = S.P, T = S.T, t = S.t, id = S.id, walk = S.walk, down = S.down, rhino = k.v === 'rhino';
    const hit = jab(S.atk, 0.3), wind = S.wind, cast = down ? 0 : S.cast;
    const shell = P.cloth, lite = P.clothL, sheen = P.trim, legC = T(k.leg), shine = T(k.glow), eye = T(k.eye);
    const pulse = down ? 0 : 0.6 + Math.sin(t * 2.4 + id) * 0.25;
    ctx.translate(hit * (rhino ? 3 : 2.2) - wind * 1.3, 0);
    // ---- six legs, stepping in two threes
    const f = down ? 0.62 : 1, lw = rhino ? 1.8 : 1.3;
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) {
      const st = (i === 1 ? -s : s) * walk * 2;
      let hx = 3.6, hy = 2.6, kx = 6.6 + st * 0.5, ky = 6.2, fx = 9.8 + st, fy = 7.2;
      if (i === 1) { hx = 0.8; hy = 3.6; kx = 1.6 + st * 0.5; ky = 8; fx = -0.2 + st; fy = 10.2; }
      if (i === 2) { hx = -2.2; hy = 3.4; kx = -4.4 + st * 0.5; ky = 7.6; fx = -8.4 + st; fy = 9.2; }
      if (i === 0) { fx += hit * (rhino ? 0.6 : 2.6); fy += hit * (rhino ? 0.8 : -2.4); }
      if (down) fx = lerp(fx, kx, 0.45);
      limb(ctx, hx, s * hy, kx, s * ky * f, lw, legC);
      if (i === 0 && !rhino) rake(ctx, kx, s * ky * f, fx, s * fy * f, s, legC);
      else limb(ctx, kx, s * ky * f, fx, s * fy * f, lw * 0.8, legC);
    }
    // ---- the wing cases, parting on cast
    const ex = rhino ? -2.6 : -2.3, rx = rhino ? 7.5 : 7, ry = rhino ? 5.8 : 6.2, open = cast * 0.3;
    if (open > 0.02) glow(ctx, ex, 0, 6.8, shine, 0.65 * cast);
    for (const s of [-1, 1]) {
      ctx.save();
      if (open > 0.02) { ctx.translate(ex + rx, 0); ctx.rotate(-s * open); ctx.translate(-ex - rx, 0); }
      ctx.beginPath(); ctx.ellipse(ex, 0, rx, ry, 0, s > 0 ? 0 : Math.PI, s > 0 ? Math.PI : TAU); ctx.closePath();
      ctx.fillStyle = shell; ctx.fill(); ctx.stroke();
      ctx.fillStyle = lite; ctx.beginPath(); ctx.ellipse(ex + 1.6, s * ry * 0.48, rx * 0.52, ry * 0.2, 0, 0, TAU); ctx.fill();
      line(ctx, ex + rx - 0.6, s * 0.45, ex - rx + 0.9, s * 0.45, sheen, rhino ? 0.45 : 0.7);
      if (rhino) {                                                    // glowing rivets
        ctx.beginPath(); for (const q of RIVETS) { ctx.moveTo(ex + q[0] + 0.55, s * q[1]); ctx.arc(ex + q[0], s * q[1], 0.55, 0, TAU); }
        ctx.fillStyle = sheen; ctx.fill();
        if (pulse) for (let i = 0; i < 3; i++) glow(ctx, ex + RIVETS[i][0], s * RIVETS[i][1], 1.3, shine, 0.3 * pulse);
      }
      ctx.restore();
    }
    if (!rhino && pulse && open <= 0.02) { ctx.beginPath(); ctx.moveTo(ex + rx - 1, 0); ctx.lineTo(ex - rx + 1.5, 0); faint(ctx, shine, 2.2, 0.3 * pulse); }
    // ---- the shield behind the head
    ell(ctx, 4.3, 0, rhino ? 3.7 : 3.2, rhino ? 5 : 5.2, shell);
    ctx.fillStyle = lite; ctx.beginPath(); ctx.ellipse(4.8, -1.9, 1.5, 1.3, 0, 0, TAU); ctx.fill();
    if (!rhino) { if (pulse) glow(ctx, 4.2, 0, 2.6 + cast * 2 + hit * 2, shine, 0.35 * pulse + cast * 0.3 + hit * 0.3); ell(ctx, 4.2, 0, 1.25, 1.25, sheen); }  // a sun disc
    else line(ctx, 6.8, 0, 2, 0, sheen, 0.5);
    // ---- the head
    const hx = 7.5 + hit * 1.1;
    if (!rhino) {
      for (const s of [-1, 1]) { line(ctx, hx - 0.4, s * 2.2, hx + 1.8, s * 4.6, legC, 0.7); ell(ctx, hx + 2.3, s * 5.1, 1.2, 0.75, legC, s * 0.8); }   // clubbed feelers
      ctx.beginPath(); for (let i = 0; i <= 8; i++) { const a = -1.4 + i * 0.35, rr = i % 2 ? 3 : 3.8; ctx.lineTo(hx + Math.cos(a) * rr, Math.sin(a) * rr); }
      ctx.lineTo(hx - 1.2, 2.4); ctx.lineTo(hx - 1.2, -2.4); ctx.closePath(); ctx.fillStyle = P.clothD; ctx.fill(); ctx.stroke();
      if (!down) eyes(ctx, hx - 0.8, 2.5, 0.5, eye, pulse);
      if (hit > 0.3) { ctx.beginPath(); ctx.arc(hx - 2, 0, 9.4, -0.75, 0.75); faint(ctx, shine, 1.1, (hit - 0.3) * 1.3); }
    } else {
      ell(ctx, hx, 0, 2.4, 2.8, P.clothD);
      const toss = S.atk >= 0 ? Math.sin(S.atk * TAU) * hit * 2.4 : 0, tip = hx + 9.8 + hit * 1.4;
      ctx.beginPath(); ctx.moveTo(hx - 0.6, -2.1); ctx.quadraticCurveTo(hx + 4.4, -2.3, tip - 1, toss - 0.6); ctx.lineTo(tip, toss); ctx.quadraticCurveTo(hx + 4.4, 2.3, hx - 0.6, 2.1); ctx.closePath();
      ctx.fillStyle = T(k.horn); ctx.fill(); ctx.stroke();
      line(ctx, hx + 0.8, -0.7, tip - 2.4, toss - 0.35, sheen, 0.6);
      if (!down) { eyes(ctx, hx - 0.6, 2.3, 0.5, eye, pulse); glow(ctx, tip - 0.6, toss, 1.4 + hit * 2, shine, 0.3 + hit * 0.4); }
      if (hit > 0.4) { ctx.beginPath(); ctx.arc(hx + 2, toss * 0.5, 9.5, -0.5, 0.5); faint(ctx, T('#ffffff'), 1, (hit - 0.4) * 1.2); }
    }
  };

  // ================= stag: the bramble stag, the unicorn, the thunder ram, the kirin =================
  const DEER = {
    bramble: { len: 8.6, wid: 3.8, neck: 4.4, nw: 3.1, leg: 1.15, out: 2.2, splay: 1.5, stride: 4.2, hr: 2.8, hw: 2 },
    unicorn: { len: 9.2, wid: 4.2, neck: 4.6, nw: 3.6, leg: 1.3, out: 2.1, splay: 1.5, stride: 4.2, hr: 3.1, hw: 2.15 },
    ram: { len: 7.6, wid: 4.6, neck: 1.6, nw: 3.8, leg: 1.6, out: 1.2, splay: 0.4, stride: 2.8, hr: 2.7, hw: 2.4 },
    kirin: { len: 9, wid: 4, neck: 4.4, nw: 3.3, leg: 1.2, out: 2.1, splay: 1.5, stride: 4.2, hr: 2.7, hw: 2.1 },
  };
  const CURLS = [[-5, -2], [-2.4, 2.2], [0.4, -1.6], [2.8, 1.8], [-6, 1.8], [-2.2, -0.2], [1.4, 0.6]];
  function antlers(ctx, x0, sweep, bone, vine, leaf, bud, budA) {     // branching antlers wound with a thorny vine
    for (const s of [-1, 1]) {
      ctx.save(); ctx.translate(x0, s * 0.9); ctx.rotate(-s * sweep);
      ctx.beginPath();
      ctx.moveTo(0, 0); ctx.quadraticCurveTo(-1.8, s * 3.6, -0.4, s * 6.6); ctx.quadraticCurveTo(0.6, s * 8.4, -1.2, s * 10);
      ctx.moveTo(-1, s * 3.2); ctx.lineTo(1.8, s * 4.4);
      ctx.moveTo(-0.4, s * 6.4); ctx.lineTo(2.4, s * 7.2);
      ctx.moveTo(-0.2, s * 8.2); ctx.lineTo(-3, s * 9);
      inked(ctx, bone, 1);
      ctx.beginPath(); ctx.moveTo(0.2, s * 0.6); ctx.lineTo(-1.5, s * 2.4); ctx.lineTo(-0.5, s * 4.2); ctx.lineTo(-1.3, s * 5.8); ctx.lineTo(0.3, s * 7.4); ctx.lineTo(-0.9, s * 9);
      ctx.moveTo(-1.5, s * 2.4); ctx.lineTo(-2.3, s * 2.1); ctx.moveTo(-1.3, s * 5.8); ctx.lineTo(-2.2, s * 5.9); ctx.moveTo(0.3, s * 7.4); ctx.lineTo(1, s * 7.9);
      ink(ctx, vine, 0.6);
      ell(ctx, -2.2, s * 3.4, 1.1, 0.55, leaf, s * 0.5); ell(ctx, 0.9, s * 5.6, 1.1, 0.55, leaf, -s * 0.6); ell(ctx, -1.8, s * 8.4, 1, 0.5, leaf, s * 0.4);
      if (budA > 0) { glow(ctx, 2.4, s * 7.2, 1.3, bud, budA); glow(ctx, 1.8, s * 4.4, 1.1, bud, budA); glow(ctx, -1.2, s * 10, 1.3, bud, budA); }
      ctx.restore();
    }
  }
  function curl(ctx, cx, cy, s, col, ridge) {                         // a curled ram's horn
    ctx.beginPath();
    for (let i = 0; i <= 12; i++) { const q = i / 12, a = -1.45 - q * 4.5, r = 2.6 - q * 1.3, x = cx + Math.cos(a) * r, y = cy + s * Math.sin(a) * r; if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); }
    ctx.strokeStyle = OUT; ctx.lineWidth = 3.7; ctx.stroke(); ctx.strokeStyle = col; ctx.lineWidth = 2.2; ctx.stroke();
    ctx.beginPath();
    for (let i = 1; i < 6; i++) { const q = i / 6, a = -1.45 - q * 4.5, r = 2.6 - q * 1.3, c = Math.cos(a), sn = Math.sin(a); ctx.moveTo(cx + c * (r - 0.8), cy + s * sn * (r - 0.8)); ctx.lineTo(cx + c * (r + 0.8), cy + s * sn * (r + 0.8)); }
    ink(ctx, ridge, 0.4);
  }
  CUSTOM.stag = function (ctx, S) {
    const k = S.k, P = S.P, T = S.T, t = S.t, id = S.id, walk = S.walk, down = S.down, v = k.v, o = DEER[v] || DEER.bramble;
    const butt = jab(S.atk, 0.34), wind = S.wind, cast = down ? 0 : S.cast;
    const Lb = o.len, W = o.wid, coat = P.cloth, dark = P.clothD, lite = P.clothL, acc = P.trim;
    const legC = T(k.legC || mix(k.cloth, '#000000', 0.35)), hoof = T(k.hoof), eye = T(k.eye), shine = T(k.glow);
    const fire = [T('#f05a1e'), T(k.mane || '#f07a3a'), T('#ffe08a')], maneD = T(mix(k.trim, '#4a5a9a', 0.5));
    const pulse = down ? 0 : 0.6 + Math.sin(t * 2.4 + id) * 0.2 + cast * 0.4;
    const by = walk * 0.3;
    ctx.translate(butt * 3.4 - wind * 1.6, 0);
    if (v === 'unicorn' && !down) glow(ctx, 2, 0, 13 + cast * 4, shine, 0.1 + cast * 0.15);
    // ---- legs, swung in diagonal pairs
    for (const s of [-1, 1]) for (const e of [1, -1]) {
      const bx = e > 0 ? Lb * 0.5 : -Lb * 0.55, sw = down ? -e * 1.6 : walk * s * e * o.stride + e * butt * 1.8;
      const fx = bx + e * o.splay + sw, fy = s * (W + (down ? 0.5 : o.out));
      limb(ctx, bx, s * W * 0.4, fx, fy, o.leg, legC);
      ell(ctx, fx + e * 0.25, fy, 1.05 * o.leg, 0.8 * o.leg, hoof);
    }
    // ---- the tail
    if (v === 'unicorn') {
      const w1 = Math.sin(t * 4.6 + id) * 1.6 + walk * 1.2, w2 = Math.sin(t * 4.6 + id - 1.4) * 2.6 + walk * 2;
      tube(ctx, -Lb + 0.8, 0, -Lb - 3.6, w1, -Lb - 8.6, w2, 2.5, acc);
      ctx.beginPath(); ctx.moveTo(-Lb + 0.2, 0.4); ctx.quadraticCurveTo(-Lb - 3.6, w1 + 0.5, -Lb - 7.8, w2 + 0.8); ink(ctx, maneD, 0.5);
    } else if (v === 'kirin') {
      const w1 = Math.sin(t * 4 + id) * 1.4, w2 = Math.sin(t * 4 + id - 1.2) * 2.4;
      tube(ctx, -Lb + 0.8, 0, -Lb - 3.4, w1, -Lb - 6.6, w2, 1.2, coat);
      if (!down) flame(ctx, -Lb - 7.4, w2, 0.55 + cast * 0.3, t, id, fire);
    } else ell(ctx, -Lb - 0.3, 0, 1.5, 1.1, T(v === 'ram' ? k.fleece : k.rump));
    // ---- the body
    ell(ctx, 0, by, Lb, W, coat);
    if (v === 'ram') {
      const fl = T(k.fleece), flD = T(mix(k.fleece, '#4a5060', 0.4));
      puff(ctx, -0.8, by, Lb * 0.86, W * 0.9, 13, 0.2, fl);
      ctx.beginPath(); for (const q of CURLS) { ctx.moveTo(q[0] + 0.9, by + q[1]); ctx.arc(q[0], by + q[1], 0.9, 0, 4.4); } ink(ctx, flD, 0.5);
    } else if (v === 'unicorn') {
      ctx.fillStyle = T('#ffffff'); ctx.beginPath(); ctx.ellipse(-0.4, by - W * 0.3, Lb * 0.66, W * 0.3, 0, 0, TAU); ctx.fill();
    } else {
      ctx.fillStyle = dark; ctx.beginPath(); ctx.ellipse(-0.6, by, Lb * 0.76, W * 0.3, 0, 0, TAU); ctx.fill();
      if (v === 'bramble') ell(ctx, -Lb * 0.8, by, 2.2, W * 0.64, T(k.rump));
      if (v === 'kirin') {
        ctx.beginPath();
        for (let r = -1; r <= 1; r += 2) for (let i = 0; i < 5; i++) { const x = -Lb * 0.66 + i * 2.9 + (r > 0 ? 1.4 : 0), y = by + r * 2.2; ctx.moveTo(x, y + 0.9); ctx.arc(x, y, 0.9, Math.PI * 0.5, Math.PI * 1.5); }
        ink(ctx, dark, 0.45);
        if (!down) fireCrest(ctx, Lb * 0.4, -Lb * 0.7, 6, 2.3 + cast * 1.4, t, id, fire[1], fire[2]);
      }
    }
    // ---- neck and head, turned as one
    ctx.save(); ctx.translate(Lb * 0.62, by); ctx.rotate(down ? 0.6 : S.look * 0.5);
    const hx = o.neck + 2 + butt * 1.4 - wind * 0.8, hr = o.hr, hw = o.hw;
    limb(ctx, -1.4, 0, hx - hr * 0.5, 0, o.nw, coat);
    if (v === 'unicorn') {                                           // the mane along the neck
      const m1 = Math.sin(t * 6 + id) * 0.4 + walk * 0.5, m2 = Math.sin(t * 6 + id - 1.5) * 0.6 + walk * 0.8;
      ctx.beginPath(); ctx.moveTo(hx - 1.4, 0.7); ctx.lineTo(-1.6, 1);
      ctx.quadraticCurveTo(-4.6, 0.4 - m2, -5.6, -2.6 - m2); ctx.quadraticCurveTo(-2.8, -2.6 - m2, -0.8, -3.4 - m1); ctx.quadraticCurveTo(hx * 0.4, -3.8 - m1, hx - 1.2, -1.6);
      ctx.closePath(); ctx.fillStyle = acc; ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(hx - 1.8, -0.6); ctx.quadraticCurveTo(hx * 0.4, -2.4 - m1, -1, -2.4 - m2); ctx.moveTo(hx - 2.6, 0.2); ctx.quadraticCurveTo(hx * 0.3, -1 - m1, -2.6, -1.2 - m2); ink(ctx, maneD, 0.5);
    }
    if (v === 'kirin' && !down) fireCrest(ctx, hx - 1.6, -1.6, 4, 2.2 + cast * 1.2, t, id + 3, fire[1], fire[2]);
    // ears
    for (const s of [-1, 1]) {
      if (v === 'bramble') ell(ctx, hx - hr * 0.55, s * (hw + 0.5), 1.8, 0.85, dark, s * 0.7);
      else if (v === 'unicorn') poly(ctx, [hx - 1.4, s * 1.2, hx - 2.8, s * 2.7, hx - 0.6, s * 1.9], coat);
      else if (v === 'kirin') ell(ctx, hx - 1.5, s * 2.1, 1.3, 0.6, dark, s * 0.7);
      else ell(ctx, hx - 0.4, s * 2.6, 1.2, 0.7, dark, s * 1.1);
    }
    // the head
    ell(ctx, hx, 0, hr, hw, coat);
    if (v === 'ram') ell(ctx, hx + 2, 0, 1.6, 1.5, dark);
    else if (v === 'kirin') {
      ell(ctx, hx + 2.8, 0, 2.4, 1.45, lite);
      ctx.fillStyle = T('#3a2410'); ctx.beginPath(); ctx.arc(hx + 4.6, -0.6, 0.34, 0, TAU); ctx.arc(hx + 4.6, 0.6, 0.34, 0, TAU); ctx.fill();
    } else {
      ell(ctx, hx + hr * 0.82, 0, 1.7, hw * 0.68, v === 'unicorn' ? T('#e4e0f0') : lite);
      ctx.fillStyle = T(v === 'unicorn' ? '#b8a0b0' : '#1a1414'); ctx.beginPath(); ctx.arc(hx + hr * 0.82 + 1.1, -0.5, 0.34, 0, TAU); ctx.arc(hx + hr * 0.82 + 1.1, 0.5, 0.34, 0, TAU); ctx.fill();
    }
    if (v === 'bramble') antlers(ctx, hx - 1, butt * 0.9 + wind * 0.5, T(k.antler), T(k.vine), acc, shine, pulse * 0.5 + cast * 0.4);
    else if (v === 'unicorn') {                                     // the spiral horn
      const hb = hx + 0.6, hl = 7.4;
      if (!down) glow(ctx, hb + hl, 0, 1.8 + pulse * 1.4 + cast * 3 + wind * 1.2, shine, 0.35 + cast * 0.3);
      ell(ctx, hx - 0.4, -0.2, 1.3, 0.9, acc);                        // forelock
      poly(ctx, [hb, -0.95, hb + hl, 0, hb, 0.95], T(k.horn));
      ctx.beginPath(); for (let i = 1; i <= 4; i++) { const x = hb + i * hl / 5, w = 0.95 * (1 - i / 5); ctx.moveTo(x - 0.5, -w); ctx.lineTo(x + 0.3, w); } ink(ctx, T(mix(k.horn, '#8a7a5a', 0.45)), 0.4);
      if (cast > 0.05 || butt > 0.3) { ctx.beginPath(); for (let i = 0; i < 6; i++) { const a = i * TAU / 6 + t * 2, r0 = 2, r1 = 3.4 + Math.max(cast, butt) * 3; ctx.moveTo(hb + hl + Math.cos(a) * r0, Math.sin(a) * r0); ctx.lineTo(hb + hl + Math.cos(a) * r1, Math.sin(a) * r1); } faint(ctx, shine, 0.6, 0.8 * Math.max(cast, butt)); }
    } else if (v === 'ram') {
      for (const s of [-1, 1]) curl(ctx, hx - 0.6, s * 3, s, T(k.horn), T(mix(k.horn, '#5a5040', 0.5)));
      if (!down) {
        const q = Math.floor(t * 10 + id * 0.37), hot = butt > 0.2 || cast > 0.1, spark = T(k.glow);
        for (let i = 0; i < (hot ? 4 : 2); i++) {
          if (!hot && rnd(q * 1.1 + i * 3.3) < 0.5) continue;
          const s = i & 1 ? 1 : -1, a = rnd(q * 2.3 + i * 7.1) * TAU, x0 = hx - 0.6 + Math.cos(a) * 2.6, y0 = s * 3 + Math.sin(a) * 2.6;
          bolt(ctx, x0, y0, x0 + Math.cos(a) * 2.8, y0 + Math.sin(a) * 2.8, q + i * 13, spark, 0.5, spark);
        }
        if (butt > 0.35) for (const s of [-1, 1]) bolt(ctx, hx + 1.6, s * 3.4, hx + 6.4, s * (1 + rnd(q + s) * 2), q * 5 + s, T('#ffffff'), 0.6, spark);
      }
    } else if (v === 'kirin') {                                     // short jade antlers and whiskers
      ctx.beginPath(); for (const s of [-1, 1]) { ctx.moveTo(hx - 0.9, s * 0.9); ctx.lineTo(hx - 3.4, s * 2); ctx.moveTo(hx - 2.2, s * 1.45); ctx.lineTo(hx - 2.5, s * 2.7); } inked(ctx, T(k.antler), 0.7);
      ctx.beginPath(); for (const s of [-1, 1]) { const wv = Math.sin(t * 4 + id + s) * 0.7; ctx.moveTo(hx + 3.6, s * 1.2); ctx.quadraticCurveTo(hx + 2.4, s * 2.8, hx - 1.4 + wv, s * 3.1 + wv * 0.5); } ink(ctx, T('#f0d070'), 0.45);
      if (!down && butt > 0.15) flame(ctx, hx + 5.6 + butt * 1.8, 0, 0.3 + butt * 0.5, t, id + 7, fire);
    }
    if (!down) eyes(ctx, hx + 0.5, hw * 0.72, 0.45, eye, pulse);
    ctx.restore();
    if (v !== 'unicorn' && cast > 0) glow(ctx, 0, 0, 12 + (1 - cast) * 6, shine, 0.22 * cast);
    if (v === 'ram' && !down) {                                     // sparks in the fleece
      const q = Math.floor(t * 7 + id), spark = T(k.glow);
      if (rnd(q * 0.37 + 1) > 0.5) { const x0 = -5 + rnd(q) * 8, y0 = by + (rnd(q + 3) - 0.5) * W * 1.2; bolt(ctx, x0, y0, x0 + 2.4, y0 + (rnd(q + 7) - 0.5) * 3, q * 3, spark, 0.5, spark); }
    }
  };

  // ================= mantis =================
  function forearm(ctx, bx, by, kx, ky, s, fill, edge) {              // the thick, spined upper foreleg
    const dx = kx - bx, dy = ky - by, len = Math.sqrt(dx * dx + dy * dy) || 1, ux = dx / len, uy = dy / len, nx = -uy * s, ny = ux * s;
    ctx.beginPath(); ctx.moveTo(bx + nx * 0.8, by + ny * 0.8);
    ctx.quadraticCurveTo(bx + dx * 0.5 + nx * 1.3, by + dy * 0.5 + ny * 1.3, kx + nx * 0.6, ky + ny * 0.6);
    ctx.lineTo(kx - nx * 0.6, ky - ny * 0.6);
    ctx.quadraticCurveTo(bx + dx * 0.45 - nx * 1.9, by + dy * 0.45 - ny * 1.9, bx - nx * 0.8, by - ny * 0.8);
    ctx.closePath(); ctx.fillStyle = fill; ctx.fill(); ctx.stroke();
    ctx.beginPath(); for (let i = 0; i < 3; i++) { const q = 0.3 + i * 0.2, px = bx + dx * q - nx * 1.2, py = by + dy * q - ny * 1.2; ctx.moveTo(px, py); ctx.lineTo(px - nx * 1.2 - ux * 0.5, py - ny * 1.2 - uy * 0.5); } ink(ctx, edge, 0.55);
  }
  function scythe(ctx, kx, ky, tx, ty, s, fill, edge, shine, a) {    // the curved blade, spined on its edge
    const dx = tx - kx, dy = ty - ky, len = Math.sqrt(dx * dx + dy * dy) || 1;
    let bx = -dy / len, bw = dx / len;
    if (bx + s * bw < 0) { bx = -bx; bw = -bw; }
    ctx.beginPath(); ctx.moveTo(kx + bx * 0.9, ky + bw * 0.9);
    ctx.quadraticCurveTo(kx + dx * 0.55 + bx * 2.4, ky + dy * 0.55 + bw * 2.4, tx, ty);
    ctx.quadraticCurveTo(kx + dx * 0.5 + bx * 0.4, ky + dy * 0.5 + bw * 0.4, kx - bx * 0.7, ky - bw * 0.7);
    ctx.closePath(); ctx.fillStyle = fill; ctx.fill(); ctx.stroke();
    ctx.beginPath(); for (let i = 1; i <= 3; i++) { const q = 0.18 + i * 0.18, px = kx + dx * q + bx * 0.35, py = ky + dy * q + bw * 0.35; ctx.moveTo(px, py); ctx.lineTo(px - bx * 1.3 + dx * 0.05, py - bw * 1.3 + dy * 0.05); } ink(ctx, edge, 0.5);
    if (a > 0) { ctx.beginPath(); ctx.moveTo(kx + dx * 0.2 + bx * 0.5, ky + dy * 0.2 + bw * 0.5); ctx.quadraticCurveTo(kx + dx * 0.55 + bx * 1.2, ky + dy * 0.55 + bw * 1.2, tx - dx * 0.06, ty - dy * 0.06); faint(ctx, shine, 0.6, a); }
  }
  CUSTOM.mantis = function (ctx, S) {
    const k = S.k, P = S.P, T = S.T, t = S.t, id = S.id, walk = S.walk, down = S.down, u = S.u;
    const body = P.cloth, lite = P.clothL, edge = T(k.edge), pale = T(k.pale), eye = T(k.eye), shine = T(k.glow);
    if (S.atk >= 0 && !u.mtOn) { u.mtOn = true; u.mtSide = !u.mtSide; } else if (S.atk < 0) u.mtOn = false;
    const a = S.atk, hs = u.mtSide ? -1 : 1, next = -hs, wind = S.wind, cast = down ? 0 : S.cast;
    const cut = jab(a, 0.26);
    const sway = down ? 0 : Math.sin(t * 1.7 + id) * 0.5;               // idle sway
    const pulse = down ? 0 : 0.6 + Math.sin(t * 2.2 + id) * 0.2 + cast * 0.4;
    ctx.translate(cut * 1.6 - wind * 0.8, 0);
    if (cast > 0) glow(ctx, 1, 0, 11 + (1 - cast) * 5, shine, 0.25 * cast);
    // ---- four walking legs, long and thin
    for (const s of [-1, 1]) {
      const st = walk * s * 1.8, f = down ? 0.7 : 1;
      ctx.beginPath();
      ctx.moveTo(1.6, s * 1); ctx.lineTo(2.6 + st * 0.4, s * 6.2 * f); ctx.lineTo(1 + st, s * 10.2 * f);
      ctx.moveTo(-0.4, s * 1.2); ctx.lineTo(-3.4 - st * 0.4, s * 6.4 * f); ctx.lineTo(-8.6 - st, s * 9.4 * f);
      inked(ctx, edge, 0.85);
    }
    // ---- the pale abdomen under the folded wing cases
    ell(ctx, -5, 0, 7, 3.2, pale);
    for (const s of [1, -1]) {
      ctx.beginPath(); ctx.moveTo(2.4, s * 0.3); ctx.quadraticCurveTo(-3, s * 3.8, -12.6, s * 0.5); ctx.quadraticCurveTo(-5, -s * 1.1, 2.4, s * 0.3);
      ctx.fillStyle = body; ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(1.6, s * 1); ctx.quadraticCurveTo(-3, s * 3.2, -11.6, s * 0.7); ink(ctx, edge, 0.6);
      ctx.beginPath(); ctx.moveTo(0.8, s * 0.4); ctx.quadraticCurveTo(-4, s * 1.8, -10.4, s * 0.2); faint(ctx, shine, 0.5, 0.5 + pulse * 0.4);
    }
    // ---- the long neck
    limb(ctx, 0.8, 0, 7.4 + cut * 0.6, sway * 0.3, 2, body);
    // ---- the forelegs: folded at rest, spread to threaten, one sweeps across on a cut
    for (const s of [-1, 1]) {
      const op = Math.max(s === next ? wind : wind * 0.4, cast);
      let af = lerp(0.24, 0.6, op), lf = lerp(6.6, 6.2, op), at = lerp(Math.PI - 0.12, 1.45, op), sw = 0;
      if (a >= 0 && s === hs) {
        if (a < 0.26) { const e = easeOut(a / 0.26); af = lerp(0.6, 0.1, e); lf = lerp(6.2, 7.6, e); at = lerp(1.45, -1.25, e); sw = 1 - a / 0.26; }
        else if (a < 0.45) { af = 0.1; lf = 7.6; at = -1.25; }
        else { const e = smooth((a - 0.45) / 0.55); af = lerp(0.1, 0.24, e); lf = lerp(7.6, 6.6, e); at = lerp(-1.25, Math.PI - 0.12, e); }
      }
      if (down) { af = 1.1; lf = 5.4; at = af + 2.5; }
      const bx = 6 + cut * 0.6, by = s * 1, lt = 5.4;
      const kx = bx + Math.cos(af) * lf, ky = by + s * Math.sin(af) * lf, tx = kx + Math.cos(at) * lt, ty = ky + s * Math.sin(at) * lt;
      if (sw > 0) {
        const ca = Math.atan2(ty - ky, tx - kx), a0 = s > 0 ? ca : ca - 2, a1 = s > 0 ? ca + 2 : ca;
        ctx.beginPath(); ctx.arc(kx, ky, lt + 0.6, a0, a1); ctx.arc(kx, ky, lt * 0.35, a1, a0, true); ctx.closePath();
        const A = lib.alpha(); ctx.globalAlpha = A * 0.6 * sw; ctx.fillStyle = T('#e1ffeb'); ctx.fill(); ctx.globalAlpha = A;
      }
      forearm(ctx, bx, by, kx, ky, s, body, edge);
      scythe(ctx, kx, ky, tx, ty, s, body, edge, shine, down ? 0 : 0.45 + pulse * 0.3 + sw * 0.4);
    }
    // ---- the triangular head
    const hx = 8.4 + cut * 0.7;
    ctx.save(); ctx.translate(hx, sway * 0.3); ctx.rotate(S.look * 0.9 + sway * 0.12 + hs * cut * 0.15);
    ctx.beginPath(); for (const s of [-1, 1]) { ctx.moveTo(1.6, s * 0.6); ctx.quadraticCurveTo(4.4, s * 1.4, 7.2, s * 4.2 + sway * 0.6); } ink(ctx, edge, 0.5);
    poly(ctx, [-1, -1.1, 0.3, -2.5, 2.6, 0, 0.3, 2.5, -1, 1.1], body);
    ctx.fillStyle = lite; ctx.beginPath(); ctx.moveTo(0.2, -1.2); ctx.lineTo(1.9, 0); ctx.lineTo(0.2, 1.2); ctx.closePath(); ctx.fill();
    for (const s of [-1, 1]) ell(ctx, 0.35, s * 2.05, 0.95, 0.8, down ? edge : eye);
    if (!down) eyes(ctx, 0.45, 2.05, 0.4, shine, pulse);
    ctx.restore();
  };

  // ================= moth: the dusk moth and the luna moth =================
  CUSTOM.moth = function (ctx, S) {
    const k = S.k, P = S.P, T = S.T, t = S.t, id = S.id, down = S.down, luna = k.v === 'luna';
    const beat = down ? -0.3 : Math.sin(t * (luna ? 5.2 : 7.2) + id);
    const hit = S.atk >= 0 ? Math.sin(Math.min(1, S.atk * 1.5) * Math.PI) : 0, cast = down ? 0 : S.cast;
    const f = 0.84 + beat * 0.16 + cast * 0.1 + hit * 0.08, sw = beat * 0.9 - hit * 1.4 - cast * 0.6;
    const wingC = P.cloth, wingD = P.clothD, wingL = P.clothL, fur = T(k.fur), furD = T(k.furD), spot = T(k.spot), spotD = T(k.spotD), shine = T(k.glow), ant = T(k.ant);
    const pulse = down ? 0 : 0.6 + Math.sin(t * 2 + id) * 0.25 + cast * 0.4 + hit * 0.4;
    ctx.translate(hit * 1.6, 0);
    if (!down) glow(ctx, -1, 0, 12.5 + cast * 3, shine, (luna ? 0.14 : 0.07) + cast * 0.12);
    // ---- hindwings (long tails on the luna)
    for (const s of [-1, 1]) {
      const wv = Math.sin(t * 3.2 + id + s * 0.6) * 1.4;
      ctx.beginPath(); ctx.moveTo(-0.2, s * 1.3);
      ctx.quadraticCurveTo(0.6 - sw * 0.4, s * 9.2 * f, -4.4 - sw * 0.5, s * 8.6 * f);
      if (luna) {
        ctx.quadraticCurveTo(-7.2, s * 7.2 * f, -9.4, s * 5.6 * f + wv * 0.3);
        ctx.quadraticCurveTo(-13.4, s * 4.6 + wv * 0.8, -17.6, s * 3.6 + wv * 1.6);
        ctx.quadraticCurveTo(-12.8, s * 2.8 + wv * 0.8, -8.6, s * 3.3 * f + wv * 0.3);
        ctx.quadraticCurveTo(-6.4, s * 2, -4.6, s * 1.2);
      } else ctx.quadraticCurveTo(-8.4 - sw * 0.3, s * 7 * f, -5.2, s * 1.2);
      ctx.closePath(); ctx.fillStyle = luna ? wingC : wingD; ctx.fill(); ctx.stroke();
      const ex = -3.4 - sw * 0.4, ey = s * 5.2 * f;
      ell(ctx, ex, ey, luna ? 0.85 : 1.2, luna ? 0.85 : 1.1, spot); ell(ctx, ex + 0.1, ey, luna ? 0.4 : 0.55, luna ? 0.4 : 0.5, spotD);
    }
    // ---- forewings
    for (const s of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(2.6, s * 1.2);
      ctx.quadraticCurveTo(6.6 - sw, s * 5.6 * f, 5.2 - sw, s * 12 * f);
      ctx.quadraticCurveTo(1.2 - sw, s * 12.8 * f, -2.2 - sw * 0.6, s * 9.8 * f);
      ctx.quadraticCurveTo(-1.8 - sw * 0.3, s * 5 * f, -0.4, s * 1.4);
      ctx.closePath(); ctx.fillStyle = wingC; ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(5.2 - sw, s * 12 * f); ctx.quadraticCurveTo(1.2 - sw, s * 12.8 * f, -2.2 - sw * 0.6, s * 9.8 * f); ctx.quadraticCurveTo(1.4 - sw * 0.8, s * 9.6 * f, 5.2 - sw, s * 12 * f);
      ctx.fillStyle = luna ? wingL : wingD; ctx.fill();
      ctx.beginPath(); ctx.moveTo(1.6, s * 1.6); ctx.quadraticCurveTo(2 - sw * 0.5, s * 6 * f, 3.6 - sw, s * 10.6 * f); ctx.moveTo(1, s * 1.8); ctx.quadraticCurveTo(-0.2 - sw * 0.4, s * 6 * f, -1.2 - sw * 0.5, s * 9.2 * f); faint(ctx, luna ? T(mix(k.cloth, '#3a7a4a', 0.4)) : wingL, 0.45, 0.8);
      if (luna) { ctx.beginPath(); ctx.moveTo(2.8, s * 1.4); ctx.quadraticCurveTo(6.4 - sw, s * 5.6 * f, 5.1 - sw, s * 11.6 * f); ink(ctx, T(k.edge), 0.9); }
      const ex = 1.4 - sw * 0.7, ey = s * 7 * f;
      if (pulse) glow(ctx, ex, ey, luna ? 1.8 : 2.8, spot, 0.3 * pulse);
      ell(ctx, ex, ey, luna ? 1 : 1.7, luna ? 1 : 1.5, spot); ell(ctx, ex + 0.1, ey, luna ? 0.45 : 0.8, luna ? 0.45 : 0.7, spotD);
    }
    // ---- the body: a banded abdomen, a ruff of fur, feathery feelers
    ell(ctx, -4.4, 0, 4.4, 2, fur);
    ctx.beginPath(); for (const x of [-2.8, -4.6, -6.4]) { ctx.moveTo(x, -1.8); ctx.quadraticCurveTo(x - 0.7, 0, x, 1.8); } ink(ctx, furD, 0.55);
    puff(ctx, 1.2, 0, 2.8, 2.5, 9, 0.28, fur);
    for (const s of [-1, 1]) { ctx.save(); ctx.translate(4.9, s * 0.7); ctx.rotate(s * (0.62 + beat * 0.05)); ell(ctx, 2.5, 0, 2.6, 0.95, ant); line(ctx, 0.2, 0, 4.9, 0, furD, 0.4); ctx.restore(); }
    ell(ctx, 4.2, 0, 1.5, 1.6, furD);
    if (!down) eyes(ctx, 4.9, 1, 0.45, shine, pulse);
    // ---- falling dust, and a ring of it on cast
    if (!down) for (let i = 0; i < 4; i++) { const ph = (t * 0.6 + i * 0.25 + id * 0.17) % 1; glow(ctx, -4 - ph * 11, Math.sin(i * 2.4 + id) * (2 + ph * 6), 0.8 * (1 - ph) + 0.25, i & 1 ? spot : shine, (1 - ph) * 0.75); }
    if (cast > 0) for (let i = 0; i < 8; i++) { const a = i * TAU / 8 + t * 2, rr = 6 + (1 - cast) * 9; glow(ctx, Math.cos(a) * rr, Math.sin(a) * rr, 1, i & 1 ? spot : shine, cast * 0.85); }
    if (hit > 0.05) for (let i = 0; i < 5; i++) { const q = (i - 2) / 2, d = 5 + S.atk * 12 * (0.7 + Math.abs(q) * 0.3); glow(ctx, d, q * (1 + S.atk * 6), 0.9 + hit * 0.5, i & 1 ? spot : shine, hit * 0.9); }    // a puff of dust on attack
  };

  // ================= lion: the umbral panther, the manticore, the chimera, the sun sphinx =================
  const CATS = {
    panther: { len: 9.6, wid: 3.9, head: 0.95, paw: 0.95, pounce: 4.4 },
    manticore: { len: 9, wid: 4.5, head: 1.04, paw: 1.05, pounce: 1.4 },
    chimera: { len: 9.4, wid: 5, head: 1.1, paw: 1.15, pounce: 3 },
    sphinx: { len: 9.4, wid: 4.7, head: 1, paw: 1.2, pounce: 0.8 },
  };
  const ROSETTES = [[-6.4, -1.8], [-6, 2], [-3.4, -2.6], [-3, 0.4], [-2.6, 2.8], [0.2, -1.8], [0.4, 1.6], [3, -0.4], [-8, 0], [3.4, 2.4]];
  function foldedWing(ctx, s, Lb, W, lift, cols) {                   // a feathered wing folded along the back
    ctx.save(); ctx.translate(Lb * 0.34, s * 1.2); ctx.rotate(s * lift);
    ctx.beginPath(); ctx.moveTo(1, 0);
    ctx.quadraticCurveTo(-2.4, s * (W + 1.4), -8, s * (W + 0.4));
    for (let i = 0; i < 4; i++) { const x = -8 - i * 2.2; ctx.lineTo(x - 1.6, s * (W - 0.8 - i * 0.7)); ctx.lineTo(x - 2.2, s * (W - 0.2 - i * 0.7)); }
    ctx.lineTo(-Lb - 4.6, s * 1.4); ctx.quadraticCurveTo(-6, s * 0.2, 1, 0);
    ctx.closePath(); ctx.fillStyle = cols[0]; ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, s * 0.7); ctx.quadraticCurveTo(-2.6, s * (W + 0.3), -6.8, s * (W - 0.2)); ink(ctx, cols[1], 0.9);
    ctx.beginPath(); for (let i = 0; i < 4; i++) { const q = i / 3, x = -2.6 - q * 3.4, y = s * (1.9 + q * (W - 2.2)); ctx.moveTo(x, y - 0.9); ctx.arc(x, y, 0.9, -Math.PI / 2, Math.PI / 2, true); } ink(ctx, cols[2], 0.45);
    ctx.beginPath(); for (let i = 0; i < 3; i++) { ctx.moveTo(-6.4 - i * 2.4, s * (W - 0.9 - i * 0.6)); ctx.lineTo(-10.4 - i * 2.2, s * (1.8 + i * 0.3)); } ink(ctx, cols[2], 0.5);
    ctx.restore();
  }
  CUSTOM.lion = function (ctx, S) {
    const k = S.k, P = S.P, T = S.T, t = S.t, id = S.id, walk = S.walk, down = S.down, v = k.v, o = CATS[v] || CATS.panther;
    const bite = S.atk >= 0 ? Math.sin(Math.min(1, S.atk * 1.6) * Math.PI) : 0, crouch = S.wind, cast = down ? 0 : S.cast;
    const Lb = o.len, W = o.wid, hd = o.head, fur = P.cloth, dark = P.clothD, lite = P.clothL, acc = P.trim, eye = T(k.eye);
    const pulse = down ? 0 : 0.6 + Math.sin(t * 2.2 + id) * 0.2 + cast * 0.4;
    const by = walk * 0.4, hx = Lb + 2.3 + bite * 1.2;
    const fire = [T('#ff5a1e'), T('#ffa62a'), T('#fff0a0')];
    ctx.translate(bite * o.pounce - crouch * 1.6, 0);
    if (v === 'panther' && cast > 0) glow(ctx, -1, 0, 13 + (1 - cast) * 5, acc, 0.3 * cast);    // a shadow glow on cast
    // ---- what trails behind
    if (v === 'panther') {
      const w1 = Math.sin(t * 2.6 + id) * 2.4, w2 = Math.sin(t * 2.6 + id - 1.3) * 3.4, tx = -Lb - 12.6, ty = w2 * 1.3 - 1.4;
      ctx.beginPath(); ctx.moveTo(-Lb + 1, 0); ctx.quadraticCurveTo(-Lb - 4, w1, -Lb - 7.6, w1 * 0.6 + w2 * 0.4); ctx.quadraticCurveTo(-Lb - 11, w2, tx, ty);
      inked(ctx, fur, 1.4);
      if (!down) for (let i = 0; i < 3; i++) { const ph = (t * 0.8 + i / 3 + id * 0.1) % 1; glow(ctx, tx - ph * 4, ty + Math.sin(t * 2 + i) * ph * 2, 1.4 + ph * 1.6, acc, (1 - ph) * 0.35); }
    } else if (v === 'chimera') {                                    // a serpent for a tail, looking back
      const snake = T(k.snake), w1 = Math.sin(t * 3 + id) * 3, w2 = Math.sin(t * 3 + id - 1.6) * 3.4, sx = -Lb - 10.6, sy = w2;
      ctx.beginPath(); ctx.moveTo(-Lb + 1, 0); ctx.quadraticCurveTo(-Lb - 3.6, w1, -Lb - 6.6, (w1 + w2) * 0.5); ctx.quadraticCurveTo(-Lb - 9, w2 * 1.2, sx, sy);
      inked(ctx, snake, 2);
      ctx.beginPath(); ctx.moveTo(-Lb + 0.4, 0); ctx.quadraticCurveTo(-Lb - 3.6, w1, -Lb - 6.6, (w1 + w2) * 0.5); faint(ctx, T(mix(k.snake, '#e8e070', 0.5)), 0.5, 0.8);
      ctx.save(); ctx.translate(sx, sy); ctx.rotate(Math.PI + Math.sin(t * 3 + id - 2.4) * 0.6);
      if (!down && Math.sin(t * 5 + id) > 0.3) { ctx.beginPath(); ctx.moveTo(2.4, 0); ctx.lineTo(4, 0); ctx.lineTo(4.7, -0.6); ctx.moveTo(4, 0); ctx.lineTo(4.7, 0.6); ink(ctx, T('#e03a3a'), 0.45); }
      poly(ctx, [-0.8, -1.1, 1.2, -1.5, 2.9, 0, 1.2, 1.5, -0.8, 1.1], snake);
      if (!down) eyes(ctx, 1.3, 0.8, 0.35, T('#f0e040'), 1);
      ctx.restore();
    } else if (v === 'sphinx') {
      const w1 = Math.sin(t * 1.8 + id) * 1.6, w2 = Math.sin(t * 1.8 + id - 1) * 2.4;
      tube(ctx, -Lb + 1, 0, -Lb - 4, w1, -Lb - 8, w2, 1.2, fur); ell(ctx, -Lb - 8.6, w2, 1.5, 1.1, T(k.gold));
    }
    if (v === 'manticore') {                                         // small bat wings at the shoulders
      const flap = down ? -0.6 : -0.35 + Math.sin(t * 3.4 + id) * 0.3 + bite * 0.5 + crouch * 0.3 + cast * 0.6;
      for (const s of [-1, 1]) { ctx.save(); ctx.translate(Lb * 0.16, 0); ctx.scale(0.72, 0.72); wing(ctx, s, flap, 15, [T(k.wing), T(k.wingD)], true); ctx.restore(); }
    }
    // ---- paws
    for (const s of [-1, 1]) {
      const reach = v === 'panther' ? bite * 3 : bite * 1.2, fx = Lb * 0.62 + walk * s * 3 + reach;
      ell(ctx, fx, s * (W + 0.5), 2.6 * o.paw, 1.8 * o.paw, dark);
      ell(ctx, -Lb * 0.62 - walk * s * 3, s * (W + 0.3), 2.6 * o.paw, 1.8 * o.paw, dark);
      if (bite > 0.35 && v === 'panther') { ctx.beginPath(); for (let i = -1; i <= 1; i++) { ctx.moveTo(fx + 2.2, s * (W + 0.5) + i * 0.8); ctx.lineTo(fx + 3.6, s * (W + 0.5) + i * 1.1); } ink(ctx, T('#f0ead8'), 0.5); }
    }
    // ---- the body
    ell(ctx, 0, by, Lb, W, fur);
    if (v === 'panther') {
      ctx.fillStyle = lite; ctx.beginPath(); ctx.ellipse(-1, by - W * 0.3, Lb * 0.6, W * 0.22, 0, 0, TAU); ctx.fill();     // a sheen on the black
      ctx.beginPath(); for (const q of ROSETTES) { ctx.moveTo(q[0] + 0.9, by + q[1]); ctx.arc(q[0], by + q[1], 0.9, 0, TAU); }
      faint(ctx, acc, 0.4 + cast * 0.4, 0.3 + pulse * 0.2 + cast * 0.5);
    } else {
      ctx.fillStyle = lite; ctx.beginPath(); ctx.ellipse(-Lb * 0.2, by, Lb * 0.55, W * 0.58, 0, 0, TAU); ctx.fill();
    }
    if (v === 'sphinx') { const lift = down ? 0 : cast * 0.35 + bite * 0.12 + Math.sin(t * 1.4 + id) * 0.03; for (const s of [-1, 1]) foldedWing(ctx, s, Lb, W, lift, [T(k.wing), acc, T(mix(k.wing, '#6a4a1a', 0.45))]); }
    // ---- the mane, then the head
    if (v === 'manticore' || v === 'chimera') puff(ctx, hx - 1.4, by, 5.8 * hd, 6.2 * hd, 13, 0.22, T(k.mane));
    ctx.save(); ctx.translate(hx, by); ctx.rotate(S.look * 0.7);
    if (v !== 'sphinx') {
      for (const s of [-1, 1]) ell(ctx, -1.7 * hd, s * 3.1 * hd, 1.4 * hd, 1.4 * hd, v === 'panther' ? fur : dark);
      ell(ctx, 0, 0, 3.9 * hd, 3.5 * hd, fur);
      ell(ctx, 3.1 * hd, 0, 2.1 * hd, 1.8 * hd + bite * 0.7, v === 'panther' ? fur : lite);
      poly(ctx, [4.3 * hd, -0.75, 5.2 * hd, 0, 4.3 * hd, 0.75], T(v === 'panther' ? '#4a3a5a' : '#2a1a14'));
      if (bite > 0.3) { ctx.fillStyle = T('#ffffff'); ctx.beginPath(); ctx.arc(4.4 * hd, -1.4 * hd, 0.5, 0, TAU); ctx.arc(4.4 * hd, 1.4 * hd, 0.5, 0, TAU); ctx.fill(); }
      if (!down) eyes(ctx, 1 * hd, 1.6 * hd, 0.55, eye, pulse); else { ctx.fillStyle = T('#1a1414'); ctx.beginPath(); ctx.arc(hd, -1.6 * hd, 0.5, 0, TAU); ctx.arc(hd, 1.6 * hd, 0.5, 0, TAU); ctx.fill(); }
      if (v === 'chimera' && !down) { const fs = 0.4 + bite * 0.5 + cast * 0.8 + crouch * 0.3; flame(ctx, 5.4 * hd + fs * 1.6, 0, fs, t, id, fire); if (cast > 0.2) flame(ctx, 9 * hd + cast * 3, 0, cast * 0.9, t, id + 3, fire); }
    } else {                                                         // the sphinx: a calm face in a striped headcloth
      const gold = T(k.gold), skin = T(k.face), gaze = Math.max(cast, bite, crouch * 0.6);
      for (const s of [-1, 1]) poly(ctx, [0.2, s * 2.4, -4.6, s * 3.4, -5, s * 6, -0.8, s * 4.8], gold);
      ctx.beginPath(); for (const s of [-1, 1]) { ctx.moveTo(-1.6, s * 3.1); ctx.lineTo(-4.8, s * 4.2); ctx.moveTo(-0.6, s * 4.3); ctx.lineTo(-4.9, s * 5.3); } ink(ctx, acc, 0.75);
      poly(ctx, [-2, -1.4, -7.6, -0.9, -7.6, 0.9, -2, 1.4], gold);
      ctx.beginPath(); ctx.moveTo(-3.2, 0); ctx.lineTo(-7.4, 0); ink(ctx, acc, 0.8);
      ctx.beginPath(); ctx.moveTo(2.2, -2.6); ctx.quadraticCurveTo(-0.6, -4.6, -3.4, -3.4); ctx.quadraticCurveTo(-4.8, 0, -3.4, 3.4); ctx.quadraticCurveTo(-0.6, 4.6, 2.2, 2.6); ctx.closePath();
      ctx.fillStyle = gold; ctx.fill(); ctx.stroke();
      ctx.beginPath(); for (const r of [2.2, 3.4, 4.6]) { ctx.moveTo(1.8 + r * Math.cos(Math.PI * 0.64), r * Math.sin(Math.PI * 0.64)); ctx.arc(1.8, 0, r, Math.PI * 0.64, Math.PI * 1.36); } ink(ctx, acc, 0.8);
      ell(ctx, 2.2, 0, 1.9, 2.2, skin);
      ctx.beginPath(); ctx.arc(2.2, 0, 1.9, Math.PI * 0.6, Math.PI * 1.4); ink(ctx, gold, 0.9);
      line(ctx, 2.9, 0, 4.1, 0, T(mix(k.face, '#6a3a1a', 0.5)), 0.55);
      if (!down && gaze > 0.1) eyes(ctx, 3, 0.85, 0.4, T(k.glow), gaze);
      else { ctx.beginPath(); for (const s of [-1, 1]) { ctx.moveTo(2.5, s * 0.55); ctx.lineTo(3.3, s * 1.05); } ink(ctx, T('#3a2410'), 0.4); }
      if (!down) { glow(ctx, 0.6, 0, 1.4 + pulse + gaze * 2.4, T(k.glow), 0.35 + gaze * 0.3); }
      ell(ctx, 0.6, 0, 0.7, 0.7, T('#ffe070'));                      // a sun disc on the brow
    }
    ctx.restore();
    // ---- over the back
    if (v === 'chimera') {                                           // a goat's head at the shoulder
      const goat = T(k.goat), nod = down ? 0 : Math.sin(t * 2 + id) * 0.4 + bite * 1.2 + cast * 0.8;
      const gx = Lb * 0.45 + nod, gy = -W - 1.8;
      limb(ctx, Lb * 0.05, -W * 0.45 + by, gx - 1.2, gy + 0.6, 2.8, goat);
      for (const s of [-1, 1]) ell(ctx, gx - 0.8, gy + s * 1.9, 1.3, 0.55, T(mix(k.goat, '#000000', 0.2)), s * 0.5);
      ell(ctx, gx, gy, 2.5, 1.45, goat);
      ell(ctx, gx + 2.3, gy, 1.3, 0.9, T(mix(k.goat, '#ffffff', 0.25)));
      poly(ctx, [gx + 2.4, gy - 0.5, gx + 3.6, gy - 0.1, gx + 2.4, gy + 0.5], T(mix(k.goat, '#000000', 0.35)));
      ctx.beginPath(); for (const s of [-1, 1]) { ctx.moveTo(gx - 0.2, gy + s * 0.7); ctx.quadraticCurveTo(gx - 3, gy + s * 0.6, gx - 4.4, gy + s * 2.4); ctx.quadraticCurveTo(gx - 4.9, gy + s * 3.9, gx - 3.4, gy + s * 3.7); }
      inked(ctx, T(k.goatHorn), 1.1);
      ctx.beginPath(); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const x = gx - 1.4 - i * 1.1; ctx.moveTo(x, gy + s * (0.3 + i * 0.35)); ctx.lineTo(x + 0.3, gy + s * (1.3 + i * 0.4)); } ink(ctx, T(mix(k.goatHorn, '#000000', 0.45)), 0.4);
      if (!down) { ctx.save(); ctx.translate(0, gy); eyes(ctx, gx + 0.7, 0.85, 0.35, eye, pulse); ctx.restore(); }
    } else if (v === 'manticore') {                                  // the scorpion's tail, arched over the back, stinger forward
      const flick = S.atk >= 0 ? Math.sin(Math.min(1, S.atk * 1.4) * Math.PI) : 0;
      const x0 = -Lb + 0.8, cx = -Lb - 9 + flick * 3, cy = 2.6, x2 = -1 - crouch * 1.5 + flick * (Lb + 5) + cast * 2, y2 = 2 - flick * 1.4;
      let px = x2, py = y2, ang = 0;
      for (let i = 0; i <= 9; i++) {
        const q = i / 9, mq = 1 - q, x = mq * mq * x0 + 2 * mq * q * cx + q * q * x2, y = mq * mq * 0 + 2 * mq * q * cy + q * q * y2;
        if (i === 9) { ang = Math.atan2(y - py, x - px); }
        px = x; py = y;
        if (i < 9) ell(ctx, x, y + by, 1.8 - q * 0.25, 1.55 - q * 0.2, i % 2 ? dark : fur);
      }
      ctx.save(); ctx.translate(x2, y2 + by); ctx.rotate(ang);
      for (let i = 0; i < 6; i++) { const a = i * TAU / 6 + 0.5; poly(ctx, [Math.cos(a - 0.3) * 1.9, Math.sin(a - 0.3) * 1.9, Math.cos(a) * 3.1, Math.sin(a) * 3.1, Math.cos(a + 0.3) * 1.9, Math.sin(a + 0.3) * 1.9], acc); }
      ell(ctx, 0, 0, 2.3, 2, T(mix(k.cloth, '#000000', 0.45)));
      ctx.beginPath(); ctx.moveTo(1.6, -1); ctx.quadraticCurveTo(4, -1.2, 5, 0.6); ctx.quadraticCurveTo(3.6, 0.2, 1.6, 1); ctx.closePath(); ctx.fillStyle = acc; ctx.fill(); ctx.stroke();
      if (!down) glow(ctx, 5, 0.6, 1 + pulse * 0.6 + flick + cast * 2.6, T(k.venom), 0.5 + flick * 0.4 + cast * 0.3);
      ctx.restore();
    }
  };

  // ================= djinn: the storm djinn and the ifrit =================
  function scimitar(ctx, steel, hot, gold, grip) {                    // drawn at the hand, along +x, bowed toward +y
    limb(ctx, -2.2, 0, 0.8, 0, 1.2, grip);
    ctx.beginPath(); ctx.moveTo(1, 0.45); ctx.quadraticCurveTo(7, 0.9, 12.8, 3.4); ctx.bezierCurveTo(12.2, 0.6, 8.6, -1.7, 5, -1.15); ctx.quadraticCurveTo(2.6, -0.8, 1, -0.75); ctx.closePath();
    ctx.fillStyle = steel; ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(2, -0.45); ctx.quadraticCurveTo(5.6, -0.8, 8.4, -0.55); ctx.quadraticCurveTo(11, -0.1, 12.2, 2.4); ink(ctx, hot, 0.5);
    ell(ctx, 0.9, 0, 0.75, 1.9, gold);
  }
  CUSTOM.djinn = function (ctx, S) {
    const k = S.k, P = S.P, T = S.T, t = S.t, id = S.id, down = S.down, u = S.u, ifrit = k.v === 'ifrit';
    const skin = P.cloth, skinD = P.clothD, skinL = P.clothL, shine = T(k.glow), eye = T(k.eye), band = P.trim;
    const a = S.atk, wind = S.wind, cast = down ? 0 : S.cast, br = S.breathe;
    if (a >= 0 && !u.djOn) { u.djOn = true; u.djSide = !u.djSide; } else if (a < 0) u.djOn = false;
    const hs = u.djSide ? -1 : 1, next = -hs;
    const pulse = down ? 0 : 0.6 + Math.sin(t * 2.6 + id) * 0.25 + cast * 0.4;
    const sway = down ? 0 : Math.sin(t * 1.8 + id);
    const fire = [T('#ff5a1e'), T('#ffa62a'), T('#fff0a0')];
    // ---- the tail: smoke or fire
    const tc = ifrit ? [T('#a8200a'), T('#ff6a1e'), T('#ffc23a')] : [T(k.smoke), T(mix(k.smoke, k.cloth, 0.55)), T(mix(k.cloth, '#ffffff', 0.35))];
    const n = 7, tl = down ? 8 : 14 + Math.abs(S.walk) * 2, tcol = ifrit ? tc : [OUT, tc[0], tc[2]];
    const tailAt = function (i, k, dx, dy) { const q = i / (n - 1), r = 5.4 * (1 - q * 0.74) * k * (ifrit && !down ? 1 + Math.sin(t * 9 + i * 2) * 0.08 : 1), x = -1.6 - q * tl + dx, y = Math.sin(t * 2.4 + id - q * 3.2) * q * 3.4 + S.walk * q * 1.2 + dy; ctx.moveTo(x + r, y); ctx.arc(x, y, r, 0, TAU); };
    for (let pass = 0; pass < 3; pass++) {                           // edge, body, light
      ctx.beginPath(); for (let i = n - 1; i >= 0; i--) tailAt(i, pass === 0 ? 1.12 : pass === 1 ? 1 : 0.55, pass === 2 ? 0.5 : 0, pass === 2 ? -0.6 : 0);
      ctx.fillStyle = tcol[pass]; ctx.fill();
    }
    if (!ifrit) {
      ctx.beginPath(); for (let i = 1; i < n; i += 2) tailAt(i, 0.6, 0.8, 0.9); ctx.fillStyle = tc[1]; ctx.fill();
      if (!down) { const q = Math.floor(t * 8 + id); if (rnd(q * 0.71) > 0.45) { const x0 = -4 - rnd(q) * 8; bolt(ctx, x0, -2, x0 - 3, 2.4, q, T('#ffffff'), 0.45, shine); } }
    } else if (!down) {
      flame(ctx, -1.6 - tl, Math.sin(t * 2.4 + id - 3.2) * 3.4, 0.7, t, id, fire);
      for (let i = 0; i < 3; i++) { const ph = (t * 1.2 + i / 3 + id * 0.1) % 1; glow(ctx, -6 - ph * 12, Math.sin(t * 3 + i * 2) * 4 * ph, 0.9 * (1 - ph) + 0.3, i & 1 ? fire[2] : fire[1], 1 - ph); }
    }
    // ---- where the hands go
    let rh = [4.8 + br, 7.8], lh = [4.8 + br, -7.8], ra = 0.5, la = -0.5, sw = 0;
    if (ifrit) { rh = [5.2, 8.2]; lh = [5.2, -8.2]; }
    const H = function (s) { return s > 0 ? rh : lh; };
    if (a < 0 && wind > 0) { const h = H(next); h[0] = lerp(h[0], ifrit ? -0.4 : 1.6, wind); h[1] = next * lerp(Math.abs(h[1]), ifrit ? 10.4 : 9.6, wind); if (ifrit) { if (next > 0) ra = lerp(0.5, 2.5, wind); else la = -lerp(0.5, 2.5, wind); } }
    if (a >= 0) {
      const h = H(hs), x0 = ifrit ? -0.4 : 1.6, y0 = ifrit ? 10.4 : 9.6, x1 = ifrit ? 9.4 : 12, y1 = ifrit ? 2.6 : 3.4, xr = h[0], yr = Math.abs(h[1]);
      let ang = 0.5;
      if (a < 0.3) { const e = easeOut(a / 0.3); h[0] = lerp(x0, x1, e); h[1] = hs * lerp(y0, y1, e); ang = lerp(2.5, -1.3, e); sw = 1 - a / 0.3; }
      else if (a < 0.55) { h[0] = x1; h[1] = hs * y1; ang = -1.3; }
      else { const e = smooth((a - 0.55) / 0.45); h[0] = lerp(x1, xr, e); h[1] = hs * lerp(y1, yr, e); ang = lerp(-1.3, 0.5, e); }
      if (hs > 0) ra = ang; else la = -ang;
    }
    if (cast > 0) { const e = smooth(cast); if (ifrit) { rh = [lerp(rh[0], 1.4, e), lerp(rh[1], 11, e)]; lh = [lerp(lh[0], 1.4, e), lerp(lh[1], -11, e)]; ra = lerp(ra, 1.4, e); la = lerp(la, -1.4, e); } else { rh = [lerp(rh[0], 10, e), lerp(rh[1], 3.6, e)]; lh = [lerp(lh[0], 10, e), lerp(lh[1], -3.6, e)]; } }
    if (down) { rh = [2, 9.6]; lh = [2.6, -9.4]; ra = 1.2; la = -1; sw = 0; }
    // ---- arms with brass bands (iron on the ifrit)
    for (const s of [-1, 1]) {
      const h = H(s), sx = 0.2, sy = s * 6.6;
      limb(ctx, sx, sy, h[0], h[1], 3.3, skin);
      ctx.save(); ctx.translate(lerp(sx, h[0], 0.42), lerp(sy, h[1], 0.42)); ctx.rotate(Math.atan2(h[1] - sy, h[0] - sx));
      ctx.beginPath(); ctx.rect(-0.75, -2.2, 1.5, 4.4); ctx.fillStyle = ifrit ? T(k.crack) : band; ctx.fill(); ctx.stroke(); ctx.restore();
    }
    // ---- the torso
    ell(ctx, -0.4, 0, 4.6, 7.8 + br * 0.4, skin);
    ell(ctx, 0.9, 0, 3, 4.8, skinL);
    if (ifrit) {
      ctx.beginPath();
      ctx.moveTo(3, -3.4); ctx.lineTo(1, -1.6); ctx.lineTo(1.8, 0.4); ctx.lineTo(0.2, 2.8);
      ctx.moveTo(-1.8, -6); ctx.lineTo(-0.4, -3.6); ctx.lineTo(-2.6, -1.4); ctx.lineTo(-1.6, 0.6);
      ctx.moveTo(-1.4, 4.2); ctx.lineTo(0.6, 5.6); ctx.lineTo(-0.6, 7.2);
      ctx.moveTo(2.6, 3.2); ctx.lineTo(1.4, 4.6);
      ink(ctx, T(k.crack), 0.9);
      faint(ctx, shine, 0.35, 0.5 + pulse * 0.4);
      if (!down) glow(ctx, 1.2, 0, 2.6 + pulse, shine, 0.3 * pulse);
    } else {
      ctx.beginPath(); ctx.arc(1.6, 0, 3.6, -1.15, 1.15); ink(ctx, band, 1.1);       // a collar of brass
      ctx.beginPath(); ctx.moveTo(3.4, 0); ctx.lineTo(-0.6, 0); faint(ctx, skinD, 0.5, 0.7);
    }
    // ---- the head
    ctx.save(); ctx.translate(1.8, 0); ctx.rotate(S.look * 0.6 + (down ? 0.4 : 0));
    if (!ifrit) {                                                    // a topknot
      tube(ctx, -1.4, 0, -4.4, sway * 1.4, -7.6, sway * 2.6, 1.2, P.hair);
      ell(ctx, -1.2, 0, 1.3, 1.3, P.hair);
    } else for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(0.8, s * 2.2); ctx.quadraticCurveTo(-0.6, s * 5.2, -3.8, s * 5.8); ctx.quadraticCurveTo(-1.4, s * 4, -0.7, s * 1.8); ctx.closePath(); ctx.fillStyle = T(k.horn); ctx.fill(); ctx.stroke(); }
    for (const s of [-1, 1]) poly(ctx, [-0.4, s * 2.8, -1.8, s * 4.6, 0.8, s * 3.1], skin);
    ell(ctx, 0, 0, 3.3, 3.1, skin);
    if (!ifrit) poly(ctx, [2.5, -1, 5, 0, 2.5, 1], P.hair);           // a pointed beard
    else if (!down) flame(ctx, -1.6, 0, 0.95 + cast * 0.4, t, id, fire);
    if (!down) eyes(ctx, 2.1, 1.2, 0.45, eye, pulse);
    ctx.restore();
    // ---- hands: lightning, or flaming blades
    if (!ifrit) {
      for (const s of [-1, 1]) { const h = H(s); if (!down) glow(ctx, h[0] + 0.6, h[1], 2.6 + pulse * 0.8, shine, 0.4 * pulse); ell(ctx, h[0], h[1], 1.8, 1.8, skinL); }
      if (!down) {
        const q = Math.floor(t * 12 + id), white = T('#ffffff');
        if (rnd(q * 0.7 + id) > 0.6 || cast > 0.1) bolt(ctx, rh[0] + 1, rh[1] * 0.92, lh[0] + 1, lh[1] * 0.92, q, white, 0.55, shine);
        if (a >= 0 && a < 0.45) { const h = H(hs); bolt(ctx, h[0] + 1.4, h[1], h[0] + 9, h[1] * 0.2, q + 5, white, 0.7, shine); glow(ctx, h[0] + 1.4, h[1], 3.4, shine, 0.6 * (1 - a / 0.45)); }
        if (cast > 0.1) for (const s of [-1, 1]) { const h = H(s); bolt(ctx, h[0] + 1.4, h[1], h[0] + 9 + cast * 3, h[1] * 0.4 + s * rnd(q + s) * 2, q * 3 + s, white, 0.6, shine); }
      }
    } else {
      const steel = T('#ffc870'), hot = T('#fff6d8'), gold = T(k.trim), grip = T(k.crack);
      for (const s of [-1, 1]) {
        const h = H(s), ang = s > 0 ? ra : la;
        if (s === hs && sw > 0) {
          const a0 = s > 0 ? ang : ang - 2.1, a1 = s > 0 ? ang + 2.1 : ang;
          ctx.beginPath(); ctx.arc(h[0], h[1], 13, a0, a1); ctx.arc(h[0], h[1], 5, a1, a0, true); ctx.closePath();
          const A = lib.alpha(); ctx.globalAlpha = A * 0.5 * sw; ctx.fillStyle = T('#ffbe5a'); ctx.fill(); ctx.globalAlpha = A;
        }
        ctx.save(); ctx.translate(h[0], h[1]); ctx.rotate(ang); ctx.scale(1, s);
        scimitar(ctx, steel, hot, gold, grip);
        if (!down) flame(ctx, 8.4, 1.2, 0.55, t, id + s * 3, fire);
        ctx.restore();
        ell(ctx, h[0], h[1], 1.8, 1.8, skin);
      }
      if (cast > 0.05) for (let i = 0; i < 4; i++) { const q = i * TAU / 4 + t * 1.5 + 0.4, rr = 11 + (1 - cast) * 5; flame(ctx, Math.cos(q) * rr, Math.sin(q) * rr, 0.6 + cast * 0.6, t, id + i, fire); }
    }
  };

  // ================= the summons that wear older bodies =================
  // the glimmer wisp: the wisp with sparks
  CUSTOM.sparkwisp = function (ctx, S) {
    CUSTOM.wisp(ctx, S);
    if (S.down) return;
    const t = S.t, id = S.id, T = S.T, q = Math.floor(t * 11 + id * 0.5), hot = S.atk >= 0 || S.cast > 0 || S.wind > 0.5;
    const white = T('#ffffff'), blue = T(S.k.cloth);
    for (let i = 0; i < (hot ? 4 : 3); i++) {
      if (!hot && rnd(q * 1.7 + i * 4.1 + id) < 0.45) continue;
      const a = rnd(q * 0.9 + i * 2.7 + id * 1.3) * TAU, r0 = 3.4, r1 = hot ? 10 : 7.4;
      bolt(ctx, Math.cos(a) * r0, Math.sin(a) * r0, Math.cos(a + 0.35) * r1, Math.sin(a + 0.35) * r1, q * 7 + i, white, 0.55, blue);
    }
  };
  // the riptide undine: the elemental's shape in water (the old body has fixed fire colours)
  CUSTOM.undine = function (ctx, S) {
    const k = S.k, T = S.T, t = S.t, id = S.id, reach = S.atk >= 0 ? Math.sin(S.atk * Math.PI) : 0, w = S.wind, cast = S.cast;
    const deep = T(k.deep), water = T(k.cloth), light = T(k.light), foam = T(k.trim);
    if (S.down) { ell(ctx, 0, 0, 6.4, 5.4, deep); ell(ctx, 1, 0.6, 2.8, 2.2, water); return; }
    glow(ctx, 0, 0, 14 + Math.sin(t * 3) * 1, water, 0.16 + cast * 0.14);
    for (let i = 0; i < 9; i++) { const a = i * TAU / 9 + t * 0.9 + Math.sin(t * 2 + i) * 0.2, rr = 5 + Math.sin(t * 5 + i * 1.7 + id) * 1.1; ctx.fillStyle = i % 2 ? water : deep; ctx.beginPath(); ctx.arc(Math.cos(a) * rr - 1.4, Math.sin(a) * rr, 3.3, 0, TAU); ctx.fill(); }
    for (let i = 0; i < 3; i++) { const ph = (t * 1.3 + i * 0.33) % 1; glow(ctx, -6 - ph * 8, Math.sin(t * 4 + i * 2) * 4, 1.7 * (1 - ph) + 0.4, i % 2 ? foam : light, 1 - ph); }
    for (const s of [-1, 1]) {
      const hx = 6 + reach * 6 - w * 2.4 + cast * 2, hy = s * (7.4 - reach * 3.4 - cast * 2);
      ctx.beginPath(); ctx.moveTo(0, s * 4.6); ctx.quadraticCurveTo(3, s * 8, hx, hy);
      ctx.strokeStyle = deep; ctx.lineWidth = 3.4; ctx.stroke(); ctx.strokeStyle = light; ctx.lineWidth = 1.4; ctx.stroke(); pen(ctx);
      glow(ctx, hx, hy, 3 + reach * 1.6 + w, light, 0.45);
      ctx.fillStyle = foam; ctx.beginPath();
      for (let j = 0; j < 4; j++) { const q = j * TAU / 4 + t * 4 * s, rr = 1.4 + reach; ctx.moveTo(hx + Math.cos(q) * rr + 0.8, hy + Math.sin(q) * rr); ctx.arc(hx + Math.cos(q) * rr, hy + Math.sin(q) * rr, 0.8, 0, TAU); }
      ctx.fill();
    }
    if (reach > 0.25) {                                               // a wave on attack
      const wx = 8 + S.atk * 8, wa = (reach - 0.25) * 1.3;
      ctx.beginPath(); ctx.arc(wx - 5, 0, 6, -0.7, 0.7); faint(ctx, light, 2.4, wa); faint(ctx, foam, 0.9, wa);
      ctx.fillStyle = foam; ctx.beginPath(); for (const y of [-3.4, 0, 3.4]) { ctx.moveTo(wx + 2.2 + 0.7, y); ctx.arc(wx + 2.2, y, 0.7, 0, TAU); } ctx.fill();
    }
    if (cast > 0) { ctx.beginPath(); ctx.arc(0, 0, 8 + (1 - cast) * 7, 0, TAU); faint(ctx, foam, 1.2, cast * 0.8); }
    ctx.fillStyle = water; ctx.beginPath(); ctx.arc(0, 0, 6.2, 0, TAU); ctx.fill();
    ctx.fillStyle = light; ctx.beginPath(); ctx.arc(0.6, Math.sin(t * 6) * 0.4, 4.4, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.arc(0, 0, 5.2, t * 1.6, t * 1.6 + 2.2); ctx.moveTo(Math.cos(t * 1.6 + 3.3) * 3.4, Math.sin(t * 1.6 + 3.3) * 3.4); ctx.arc(0, 0, 3.4, t * 1.6 + 3.3, t * 1.6 + 5); ink(ctx, foam, 1);
    ctx.fillStyle = foam; ctx.beginPath(); ctx.arc(1.2, 0, 2.2, 0, TAU); ctx.fill();
    ctx.fillStyle = deep; ctx.beginPath(); ctx.ellipse(3.4, -1.7, 0.6, 1, 0.3, 0, TAU); ctx.ellipse(3.4, 1.7, 0.6, 1, -0.3, 0, TAU); ctx.fill();
  };
  // the crystal golem: the golem with crystal shards
  const SPIRES = [[-1.6, -10.2, 4.4, -2.1, 1.3], [0.8, -10.8, 2.8, -1.35, 0.9], [-1.6, 10.2, 4.4, 2.1, 1.3], [0.8, 10.8, 2.8, 1.35, 0.9], [-5, -2.6, 4.6, -2.65, 1.4], [-5.4, 2.2, 5.2, 2.75, 1.5], [-6.6, 0, 3.4, Math.PI, 1.1]];
  CUSTOM.crystalgolem = function (ctx, S) {
    CUSTOM.golem(ctx, S);
    const k = S.k, P = S.P, T = S.T, t = S.t, down = S.down;
    const face = P.clothL, shade = P.clothD, white = T(k.facet), shine = T(k.glow);
    const cast = down ? 0 : S.cast, pulse = down ? 0 : 0.5 + Math.sin(t * 2.2 + S.id) * 0.25 + cast * 0.5;
    if (cast > 0) { glow(ctx, -1, 0, 10 + (1 - cast) * 6, shine, 0.3 * cast); ctx.beginPath(); ctx.arc(-1, 0, 9 + (1 - cast) * 8, 0, TAU); faint(ctx, white, 0.8, cast * 0.8); }
    ctx.beginPath(); ctx.moveTo(-5.6, -7.6); ctx.lineTo(-2.4, -3.6); ctx.lineTo(3.6, -8.4); ctx.moveTo(-2.4, -3.6); ctx.lineTo(-7.2, 0); ctx.lineTo(-3, 3.8); ctx.lineTo(-5.6, 7.6); ctx.moveTo(-3, 3.8); ctx.lineTo(3.6, 8.4);
    faint(ctx, white, 0.5, 0.55);
    if (pulse) glow(ctx, -3.2, 0, 3 + pulse * 2, shine, 0.28 * pulse);
    for (const q of SPIRES) {
      const x = q[0], y = q[1], len = q[2], c = Math.cos(q[3]), s = Math.sin(q[3]), w = q[4], tx = x + c * len, ty = y + s * len, mx = x + c * len * 0.35, my = y + s * len * 0.35;
      poly(ctx, [x, y, mx - s * w, my + c * w, tx, ty], face); poly(ctx, [x, y, mx + s * w, my - c * w, tx, ty], shade);
      line(ctx, x + c * 0.4, y + s * 0.4, tx - c * 0.5, ty - s * 0.5, white, 0.4);
    }
  };

  // ================= the kits =================
  Object.assign(KITS, {
    scarab: { custom: 'beetle', v: 'scarab', fit: 0.88, cloth: '#b07a3a', trim: '#3ac8b0', leg: '#5a3a1c', glow: '#5af0d0', eye: '#8affe8' },
    ironhorn: { custom: 'beetle', v: 'rhino', fit: 0.8, cloth: '#3a4a52', trim: '#8ac0c8', leg: '#1e262c', horn: '#4a5a64', glow: '#a8f0ff', eye: '#a8f0ff' },
    bramblestag: { custom: 'stag', v: 'bramble', fit: 0.8, cloth: '#8a6a3a', trim: '#5a8a3a', rump: '#d8c8a0', antler: '#d8c8a0', vine: '#3a6a2a', hoof: '#2a2018', eye: '#c8ff70', glow: '#e0ff90' },
    unicorn: { custom: 'stag', v: 'unicorn', fit: 0.78, cloth: '#f0f0ff', trim: '#c8d8ff', legC: '#d8d8ea', hoof: '#f0d070', horn: '#f8f2e4', eye: '#a8c8ff', glow: '#e0ecff' },
    thunderram: { custom: 'stag', v: 'ram', fit: 0.86, cloth: '#8a94a8', trim: '#ffe060', fleece: '#e0e4f0', horn: '#cfc6ae', hoof: '#2a2a30', eye: '#ffe060', glow: '#ffe060' },
    kirin: { custom: 'stag', v: 'kirin', fit: 0.78, cloth: '#e8c060', trim: '#3aa86a', mane: '#f07a3a', hoof: '#3aa86a', antler: '#3aa86a', eye: '#7af0a8', glow: '#fff0b0' },
    mantis: { custom: 'mantis', fit: 0.86, cloth: '#5ec07a', trim: '#b8f0c8', pale: '#b8f0c8', edge: '#2a6a3a', eye: '#d8ffe0', glow: '#b0ffd0' },
    duskmoth: { custom: 'moth', v: 'dusk', fit: 0.84, cloth: '#8a6aa8', trim: '#e8c070', spot: '#e8c070', spotD: '#3a2440', fur: '#b8a0c8', furD: '#5a4470', ant: '#d8c090', glow: '#f0d890' },
    lunamoth: { custom: 'moth', v: 'luna', fit: 0.84, cloth: '#b8f0c8', trim: '#8a4a6a', spot: '#f0e070', spotD: '#8a4a6a', fur: '#f4fff4', furD: '#a8c8b0', ant: '#e8e8b0', edge: '#8a4a6a', glow: '#e0ffe8' },
    panther: { custom: 'lion', v: 'panther', fit: 0.8, cloth: '#2a2438', trim: '#8a5ad8', eye: '#e8d040' },
    manticore: { custom: 'lion', v: 'manticore', fit: 0.78, cloth: '#b0482e', trim: '#2a1410', mane: '#6a2010', wing: '#7a2a1a', wingD: '#4a1810', eye: '#ffd040', venom: '#c8f040' },
    chimera: { custom: 'lion', v: 'chimera', fit: 0.76, cloth: '#c08a3a', trim: '#4a2a14', mane: '#4a2a14', goat: '#b8aa90', goatHorn: '#4a3a2a', snake: '#4a7a3a', eye: '#ffd040' },
    sunsphinx: { custom: 'lion', v: 'sphinx', fit: 0.74, cloth: '#e8c070', trim: '#3a5ac8', gold: '#f0d070', wing: '#f0d48a', face: '#d8a868', eye: '#fff0a0', glow: '#fff0a0' },
    stormdjinn: { custom: 'djinn', v: 'storm', fit: 0.84, cloth: '#5a8ae8', trim: '#c8a040', smoke: '#34406e', glow: '#d0e8ff', eye: '#e8f6ff', hair: '#e0ecff' },
    ifrit: { custom: 'djinn', v: 'ifrit', fit: 0.76, cloth: '#e8481e', trim: '#ffd060', crack: '#2a1a14', glow: '#ffd060', eye: '#fff0a0', horn: '#2a1a14' },
    glimwisp: { custom: 'sparkwisp', cloth: '#9fd8ff', trim: '#ffffff' },
    undine: { custom: 'undine', cloth: '#4aa8e8', trim: '#c8f0ff', deep: '#2a6ab0', light: '#8ad0f8' },
    crystalgolem: { custom: 'crystalgolem', fit: 0.8, cloth: '#b8a0f0', trim: '#f4eeff', rune: '#f4eeff', facet: '#ffffff', glow: '#e8dcff' },
  });
})(typeof window !== 'undefined' ? window : globalThis);
