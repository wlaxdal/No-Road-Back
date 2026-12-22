// NO ROAD BACK - figures: top-down vector soldiers, drawn part by part and posed from the simulation's state.
// Everything is designed for a body radius of 10 and scaled to the unit; +x is the way the figure faces, +y its right.
(function (root) {
  'use strict';
  const G = root.G || (root.G = {});
  const TAU = Math.PI * 2;

  // ---------------- colour helpers (cached) ----------------
  const cache = {};
  function rgb(c) { const n = parseInt(c.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
  function mix(a, b, k) {
    const key = a + b + k;
    let v = cache[key];
    if (!v) {
      const x = rgb(a), y = rgb(b), h = function (i) { const n = Math.round(x[i] + (y[i] - x[i]) * k); return (n < 16 ? '0' : '') + n.toString(16); };
      v = cache[key] = '#' + h(0) + h(1) + h(2);
    }
    return v;
  }
  const lerp = function (a, b, k) { return a + (b - a) * k; };
  const clamp01 = function (v) { return v < 0 ? 0 : v > 1 ? 1 : v; };
  const easeOut = function (k) { return 1 - (1 - k) * (1 - k) * (1 - k); };
  const smooth = function (k) { return k * k * (3 - 2 * k); };

  const SKIN = ['#ecc8a0', '#dcae84', '#c08a5e', '#8e5e40', '#f2d6ba'];
  const HAIR = ['#3a2a1c', '#6a4a2a', '#b08a4a', '#1e1a18', '#8a3a20', '#a8a8a4'];
  const OUT = 'rgba(20,16,18,0.9)';

  // ---------------- what each soldier wears and carries ----------------
  const KITS = {
    // tier 1
    militia: { cloth: '#8b9a6a', trim: '#d8c890', armor: 'tunic', head: 'kettle', weapon: 'sword', off: 'round' },
    spearman: { cloth: '#b59a5a', trim: '#f0e2b0', armor: 'leather', head: 'coif', weapon: 'spear', off: 'round' },
    shieldbearer: { cloth: '#5f7f9f', trim: '#e0e6ee', armor: 'mail', head: 'helm', weapon: 'short', off: 'tower' },
    archer: { cloth: '#4f8a4a', trim: '#d9c48a', armor: 'leather', head: 'hood', weapon: 'bow', back: 'quiver' },
    slinger: { cloth: '#c2a878', trim: '#7a5a3a', armor: 'tunic', head: 'hair', weapon: 'sling', back: 'pouch' },
    acolyte: { cloth: '#e9dfb4', trim: '#c9a44a', armor: 'robe', head: 'hair', weapon: 'staff', top: 'sun', glow: '#fff0a0' },
    hound: { custom: 'hound', cloth: '#a9825c', trim: '#c84a3a' },
    squire: { cloth: '#aeb8d6', trim: '#6a78a8', armor: 'tunic', head: 'hair', weapon: 'sword', off: 'round' },
    quartermaster: { cloth: '#8a6a3a', trim: '#e8c860', armor: 'leather', head: 'cap', weapon: 'xbow', back: 'pack' },
    // tier 2
    swordsman: { cloth: '#3f66b0', trim: '#e8d9a0', armor: 'mail', head: 'helm', weapon: 'sword', off: 'kite' },
    crossbowman: { cloth: '#5f8a5f', trim: '#d8d0a0', armor: 'mail', head: 'kettle', weapon: 'xbow', back: 'quiver' },
    berserker: { cloth: '#8a3a26', trim: '#d8b070', armor: 'bare', head: 'wild', weapon: 'axe2', paint: '#b02a1e' },
    rogue: { cloth: '#5d4a6f', trim: '#b8a8d0', armor: 'leather', head: 'mask', weapon: 'daggers', back: 'cloak' },
    pyromancer: { cloth: '#b8401e', trim: '#ffc24a', armor: 'robe', head: 'hat', weapon: 'staff', top: 'flame', glow: '#ff8a2a' },
    frostwitch: { cloth: '#4a9fc8', trim: '#e6f6ff', armor: 'robe', head: 'hat', weapon: 'staff', top: 'ice', glow: '#a8e8ff' },
    cleric: { cloth: '#e8d8a0', trim: '#b8862a', armor: 'mail', head: 'tonsure', weapon: 'mace', off: 'book', glow: '#fff0a0', halo: 1 },
    bard: { cloth: '#c85a9a', trim: '#ffe08a', armor: 'tunic', head: 'feather', weapon: 'lute', back: 'cloak' },
    halberdier: { cloth: '#8a7a4a', trim: '#e0d0a0', armor: 'mail', head: 'kettle', weapon: 'halberd' },
    bannerman: { cloth: '#c83a3a', trim: '#ffd75a', armor: 'mail', head: 'helm', weapon: 'short', off: 'banner' },
    apprentice: { cloth: '#8a78c8', trim: '#e0d8ff', armor: 'robe', head: 'hair', weapon: 'staff', top: 'orb', glow: '#c79bff' },
    // tier 3
    knight: { custom: 'knight', fit: 0.84, cloth: '#5a6fb8', trim: '#f0d878' },
    paladin: { cloth: '#f0e6b8', trim: '#d8a82a', armor: 'plate', head: 'great', weapon: 'hammer', off: 'kite', glow: '#fff0a0', halo: 1 },
    ranger: { cloth: '#2f6a3c', trim: '#a8c890', armor: 'leather', head: 'hood', weapon: 'bow', back: 'cloakquiver', long: 1 },
    stormcaller: { cloth: '#3a68c8', trim: '#d0e4ff', armor: 'robe', head: 'hood', weapon: 'staff', top: 'spark', glow: '#9fc4ff' },
    necromancer: { cloth: '#26222a', trim: '#9af0b0', armor: 'robe', head: 'hood', weapon: 'staff', top: 'skull', glow: '#8af0a0' },
    druid: { cloth: '#4f8a44', trim: '#c8a86a', armor: 'robe', head: 'antler', weapon: 'staff', top: 'leaf', glow: '#a8f080' },
    alchemist: { cloth: '#7a9a2a', trim: '#e8f0a0', armor: 'leather', head: 'goggles', weapon: 'bomb', back: 'pack' },
    ballista: { custom: 'ballista', fit: 0.86, cloth: '#9a7b55', trim: '#d8c8a0' },
    monk: { cloth: '#d8902a', trim: '#7a3a1a', armor: 'sash', head: 'bald', weapon: 'fist' },
    ironbreaker: { cloth: '#6f7480', trim: '#d8a84a', armor: 'plate', head: 'dwarf', weapon: 'hammer', off: 'tower', build: 1.12 },
    beastmaster: { cloth: '#9a6630', trim: '#e8d8b0', armor: 'fur', head: 'wild', weapon: 'spear' },
    witchhunter: { cloth: '#3a3e4c', trim: '#c8b070', armor: 'leather', head: 'tricorn', weapon: 'gun', back: 'cloak' },
    runesmith: { cloth: '#3a9a94', trim: '#a8fff4', armor: 'mail', head: 'dwarf', weapon: 'staff', top: 'rune', glow: '#7ff0e4', build: 1.1 },
    // tier 4
    griffin: { custom: 'griffin', fit: 0.8, cloth: '#d9c07a', trim: '#f4f0e0' },
    archmage: { cloth: '#6a3ac8', trim: '#ffd75a', armor: 'robe', head: 'hat', weapon: 'staff', top: 'star', glow: '#d0a8ff', back: 'cloak' },
    golem: { custom: 'golem', fit: 0.8, cloth: '#8f9aa0', trim: '#ffd060' },
    bloodknight: { cloth: '#8a1626', trim: '#1e1a20', armor: 'plate', head: 'horned', weapon: 'great', back: 'cloak' },
    shadowblade: { cloth: '#1c1a22', trim: '#c83a4a', armor: 'leather', head: 'mask', weapon: 'katana', dark: 1 },      // no cloak, one long blade, red trim: not the Rogue (user, 2026-12-21)
    priestess: { cloth: '#fff2c4', trim: '#e0b84a', armor: 'robe', head: 'circlet', weapon: 'staff', top: 'sun', glow: '#fff6c0', halo: 1 },
    giant: { cloth: '#8a6a44', trim: '#5a4630', armor: 'fur', head: 'bald', weapon: 'boulder', skin: '#c9a078' },
    chronomancer: { cloth: '#2a9a90', trim: '#f0e0a0', armor: 'robe', head: 'hood', weapon: 'staff', top: 'hourglass', glow: '#7ff0e0' },
    warlord: { cloth: '#a8481e', trim: '#f0c860', armor: 'plate', head: 'horned', weapon: 'axe', off: 'round', back: 'cloak' },
    bombard: { custom: 'bombard', fit: 0.86, cloth: '#6a5a4a', trim: '#c89a4a' },
    // tier 5
    dragon: { custom: 'dragon', fit: 0.62, cloth: '#c8361e', trim: '#f0b040' },
    seraph: { custom: 'seraph', fit: 0.85, cloth: '#fffbe0', trim: '#f0c850', armor: 'robe', head: 'circlet', weapon: 'staff', top: 'sun', glow: '#fff6c0', halo: 1 },
    treant: { custom: 'treant', cloth: '#5a8a3c', trim: '#ffb040' },
    swordsaint: { cloth: '#f0f4ff', trim: '#c83a3a', armor: 'tunic', head: 'topknot', weapon: 'katana' },
    phoenix: { custom: 'phoenix', fit: 0.8, cloth: '#ff9a2a', trim: '#fff0a0' },
    // summoned
    skeleton_ally: { cloth: '#d8d8c4', trim: '#8a8a78', armor: 'bone', head: 'skull', weapon: 'sword', skin: '#e4e4d0' },
    bear_ally: { custom: 'bear', cloth: '#6a4a32', trim: '#3a2a1c' },
    tiger_ally: { custom: 'tiger', cloth: '#e08a2a', trim: '#1c1410', eye: '#f0e060' },
    boar_ally: { custom: 'boar', cloth: '#5a4030', trim: '#e8d8b0' },
    bound_elemental: { custom: 'elemental', cloth: '#5ac8d8', trim: '#e8ffff' },
    conjurer: { cloth: '#1f6a7a', trim: '#e8ffff', armor: 'robe', head: 'hood', weapon: 'staff', top: 'star', glow: '#7ae8f0', back: 'cloak' },
  };
  // riders and crews borrow the soldier drawing
  const SUB = {
    knightRider: { cloth: '#5a6fb8', trim: '#f0d878', armor: 'plate', head: 'great', weapon: 'lance', off: 'kite', mounted: 1 },
    griffinRider: { cloth: '#7a5a3a', trim: '#f0e0b0', armor: 'leather', head: 'helm', weapon: 'spear', mounted: 1 },
    crew: { cloth: '#7a5a3a', trim: '#d8c8a0', armor: 'tunic', head: 'cap', weapon: 'none' },
    dwarfCrew: { cloth: '#6a4a3a', trim: '#d8a84a', armor: 'leather', head: 'dwarf', weapon: 'linstock', build: 1.1 },
  };

  // ---------------- small drawing primitives: lit brushes ----------------
  // The sun stands up and to the left of the screen. ROT follows every turn of the canvas, so each form is lit from
  // there whichever way its owner faces: exactly from there, not from the nearest of a few set ways, or a helmet that
  // sways with the stride would have its shine hop from one place to the next.
  const SUNA = Math.atan2(-0.78, -0.62);
  let LW = 0.6, PW = 0.8, PK = 1;                         // outlines: a form's own, the plain pen, and how far both are thinned (a big summons is drawn many times enlarged)
  function pen(k) { PK = k; LW = 0.6 * k; PW = 0.8 * k; }
  const GX = typeof document !== 'undefined' ? document.createElement('canvas').getContext('2d') : null;      // gradients are made on a canvas of their own, never on the brush that only measures
  let ROT = 0; const RSTK = [];
  let LROT = NaN, LA = 0, LX = 0, LY = 0;                 // the way to the sun in the frame being drawn in
  function sunv() { if (ROT !== LROT) { LROT = ROT; LA = SUNA - ROT; LX = Math.cos(LA); LY = Math.sin(LA); } }
  function SV(ctx) { RSTK.push(ROT); ctx.save(); }
  function RS(ctx) { ROT = RSTK.length ? RSTK.pop() : 0; ctx.restore(); }
  function RT(ctx, a) { ROT += a; ctx.rotate(a); }
  function isHex(c) { return typeof c === 'string' && c.length === 7 && c.charCodeAt(0) === 35; }
  const MAT = {};                                         // colour -> 1 metal, 2 skin, 3 hair
  const SH_TINT = '#1b1736', DEEP = '#0e0b14', HI_TINT = '#fff2d6';
  const toneC = {};
  function tones(c) {
    let v = toneC[c];
    if (!v) {
      const m = MAT[c] || 0;
      v = toneC[c] = m === 1 ? { hi: mix(c, '#ffffff', 0.78), mid: mix(c, HI_TINT, 0.22), lo: mix(c, SH_TINT, 0.44), deep: mix(c, DEEP, 0.68), out: mix(c, DEEP, 0.8) }
        : { hi: mix(c, HI_TINT, m === 2 ? 0.3 : 0.36), mid: c, lo: mix(c, SH_TINT, m === 2 ? 0.26 : 0.36), deep: mix(c, DEEP, 0.56), out: mix(c, DEEP, 0.76) };
    }
    return v;
  }
  // a dome's light is kept lying along +x; whoever fills with it turns the canvas toward the sun first
  const domes = {};
  function dome(ctx, c) {
    let g = domes[c];
    if (!g) {
      const t = tones(c);
      g = (GX || ctx).createRadialGradient(0.46, 0, 0, 0.1, 0, 1.04);
      if (MAT[c] === 1) { g.addColorStop(0, t.hi); g.addColorStop(0.14, t.mid); g.addColorStop(0.5, c); g.addColorStop(0.8, t.lo); g.addColorStop(1, t.deep); }
      else { g.addColorStop(0, t.hi); g.addColorStop(0.36, c); g.addColorStop(0.62, c); g.addColorStop(0.87, t.lo); g.addColorStop(1, t.deep); }
      domes[c] = g;
    }
    return g;
  }
  let WASH = null;
  function wash(ctx) {
    if (!WASH) { WASH = (GX || ctx).createLinearGradient(11, 0, -11, 0); WASH.addColorStop(0, 'rgba(255,244,214,0.24)'); WASH.addColorStop(0.42, 'rgba(255,244,214,0)'); WASH.addColorStop(0.58, 'rgba(24,20,48,0)'); WASH.addColorStop(1, 'rgba(24,20,48,0.36)'); }
    return WASH;
  }
  function inkOf(c) { return isHex(c) ? tones(c).out : OUT; }
  // fill and ink whatever path is open: its own colour, a wash of light across it, an outline in its own dark
  function FS(ctx, col) {
    ctx.fillStyle = col; ctx.fill();
    if (!isHex(col)) { ctx.stroke(); return; }
    sunv(); ctx.rotate(LA); ctx.fillStyle = wash(ctx); ctx.fill(); ctx.rotate(-LA);      // the path stays where it was laid; only the light turns
    ctx.strokeStyle = tones(col).out; ctx.lineWidth = LW; ctx.stroke(); ctx.strokeStyle = OUT; ctx.lineWidth = PW;
  }
  function ell(ctx, x, y, rx, ry, fill, rot) {
    if (!isHex(fill) || (rx < 1.25 && ry < 1.25)) {
      ctx.beginPath(); ctx.ellipse(x, y, rx, ry, rot || 0, 0, TAU); ctx.fillStyle = fill; ctx.fill();
      ctx.strokeStyle = inkOf(fill); ctx.lineWidth = LW; ctx.stroke(); ctx.strokeStyle = OUT; ctx.lineWidth = PW; return;
    }
    ctx.save(); ctx.translate(x, y); if (rot) ctx.rotate(rot); ctx.scale(rx, ry);
    sunv(); ctx.rotate(LA - (rot || 0));
    ctx.beginPath(); ctx.arc(0, 0, 1, 0, TAU); ctx.fillStyle = dome(ctx, fill); ctx.fill();
    ctx.restore();
    ctx.beginPath(); ctx.ellipse(x, y, rx, ry, rot || 0, 0, TAU); ctx.strokeStyle = tones(fill).out; ctx.lineWidth = LW; ctx.stroke(); ctx.strokeStyle = OUT; ctx.lineWidth = PW;
  }
  function line(ctx, x0, y0, x1, y1, col, w) { ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.strokeStyle = col; ctx.lineWidth = w; ctx.stroke(); ctx.strokeStyle = OUT; ctx.lineWidth = PW; }
  // a limb is a rounded bar: dark underside, its colour, a pale line along the lit side
  function limb(ctx, x0, y0, x1, y1, w, col) {
    ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1);
    if (!isHex(col)) { ctx.strokeStyle = OUT; ctx.lineWidth = w + 1.5 * PK; ctx.stroke(); ctx.strokeStyle = col; ctx.lineWidth = w; ctx.stroke(); ctx.strokeStyle = OUT; ctx.lineWidth = PW; return; }
    sunv(); const t = tones(col), ox = LX * w * 0.16, oy = LY * w * 0.16;
    ctx.strokeStyle = t.out; ctx.lineWidth = w + 1.2 * PK; ctx.stroke();
    ctx.strokeStyle = t.lo; ctx.lineWidth = w; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x0 + ox, y0 + oy); ctx.lineTo(x1 + ox, y1 + oy); ctx.strokeStyle = col; ctx.lineWidth = w * 0.7; ctx.stroke();
    if (w > 1.3) { ctx.beginPath(); ctx.moveTo(x0 + ox * 2.2, y0 + oy * 2.2); ctx.lineTo(x1 + ox * 2.2, y1 + oy * 2.2); ctx.strokeStyle = t.hi; ctx.lineWidth = w * 0.24; ctx.globalAlpha = BASEA * 0.6; ctx.stroke(); ctx.globalAlpha = BASEA; }
    ctx.strokeStyle = OUT; ctx.lineWidth = PW;
  }
  function poly(ctx, pts, fill, noStroke) {
    ctx.beginPath(); ctx.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) ctx.lineTo(pts[i], pts[i + 1]); ctx.closePath();
    if (noStroke) { ctx.fillStyle = fill; ctx.fill(); } else FS(ctx, fill);
  }
  let BASEA = 1;                                          // spirits are drawn see-through
  const glows = {};
  function glow(ctx, x, y, r, col, a) {
    if (r < 2.2 || !isHex(col)) { ctx.globalAlpha = a * BASEA; ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); ctx.globalAlpha = BASEA; return; }
    let g = glows[col];
    if (!g) { const c = rgb(col).join(','); g = glows[col] = (GX || ctx).createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(0, 'rgba(' + c + ',1)'); g.addColorStop(0.4, 'rgba(' + c + ',0.55)'); g.addColorStop(1, 'rgba(' + c + ',0)'); }
    ctx.save(); ctx.translate(x, y); ctx.scale(r * 1.5, r * 1.5); ctx.globalAlpha = a * BASEA; ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, 1, 0, TAU); ctx.fill(); ctx.restore(); ctx.globalAlpha = BASEA;
  }


  // ---------------- baked parts ----------------
  // Most of a figure is rigid pieces (a torso, a helmet, a sword, a shield, a boot) that only move and turn. On the field
  // each one is painted once into a picture of its own - per kit, colours and size - and stamped from that afterwards,
  // which costs a fraction of painting it afresh. Whatever changes shape from moment to moment (arms, a cloak, a plume,
  // a banner, flames, the arc of a cut) is still painted, every frame, exactly as it always was: nothing is approximated.
  // Only the renderer's own frame does this (G.Fig.frame and frameEnd around it): icons, cards, the summons' bodies and
  // anything see-through are painted whole.
  const BK = { on: typeof document !== 'undefined', set: false, ctx: null, px: 1, over: 1.6, per: 24, left: 0, max: 10, pages: [], stage: null, pend: [], made: 0, wipes: 0, wipeT: 0, lean: false, hit: 0, miss: 0, area: 0 };
  const SHEET = 1024, BIG = 480, NONE = { w: 0 };
  // A part is lit from where the sun stands, so its picture depends on which way its owner faces: one is kept for each
  // of NB facings, and LB is the one the figure being drawn needs. A figure keeps the facing it has until it has turned
  // well past the next, so the light on it never flickers between two while it walks or sways; what is painted every
  // frame (arms, cloaks) is lit exactly.
  const NB = 8, LSTEP = TAU / 8;
  let LB = 0;
  function lfig(u, face) {
    const a = face / LSTEP; let b = u._lb;
    if (b === undefined || Math.abs(a - b - NB * Math.round((a - b) / NB)) > 0.8) { b = Math.round(a) % NB; if (b < 0) b += NB; u._lb = b; }
    LB = b;
  }
  const SPR = new Map(), COLS = new Map(), RES = [], KLIST = [null], KINFO = [null];
  for (let i = 0; i < 32; i++) RES.push(Math.pow(2, i / 3));          // the sizes pictures are kept at, in pixels to one of the figure's own units
  let ISO = false;                                                     // (a test: every part painted on its own, with a fresh pen, as its picture would be)
  let BAKE = false, TIER = 0, TN = 0, PXU = 1;                         // for the figure being drawn: stamped or painted, its size, its tint (0 none, 1 struck white, 2 fallen)
  // the kinds of part
  const P_BOOT = 1, P_HAND = 2, P_TORSO = 3, P_WEAP = 4, P_SHLD = 5, P_HEAD = 6, P_HEADU = 7, P_HEADO = 8, P_FIST = 9, P_BOW = 10, P_ARROW = 11,
    P_PAW = 12, P_QBODY = 13, P_QBACK = 14, P_QHEAD = 15, P_QHEADU = 16, P_QHEADO = 17, P_MEARS = 18, P_SLEG = 19, P_SBODY = 20, P_SEYES = 21;
  const tierOf = function (px) { const t = Math.ceil(Math.log2(px * BK.over) * 3 - 0.01); return t < 0 ? 0 : t > 31 ? 31 : t; };      // the next size up: a picture is never stretched
  // a kit's number (0 for one made up elsewhere, like the summons': those are painted), and a colour's
  function kitN(k) { const n = k._n; return n && KLIST[n] === k ? n : 0; }
  function colN(c) { let n = COLS.get(c); if (n === undefined) { n = COLS.size < 1900 ? 2048 + COLS.size : 0; COLS.set(c, n); } return n; }
  // which of a soldier's own colours a part shows (1 skin, 2 hair, 4 tempered steel), as a number to tell its pictures apart
  function pvOf(P, m) { return TN + (m & 1 ? 3 * P.sk : 0) + (m & 2 ? 18 * P.hr : 0) + (m & 4 ? 126 * P.fg : 0); }
  const H_NAMED = { helm: 1, dwarf: 1, kettle: 1, coif: 1, great: 1, horned: 1, hood: 1, mask: 1, hat: 1, tricorn: 1, cap: 1, feather: 1, bald: 1, topknot: 1, tonsure: 1, wild: 1, antler: 1, goggles: 1, circlet: 1, skull: 1 };
  const H_SKIN = { coif: 1, hood: 1, cap: 1, feather: 1, bald: 1, topknot: 1, tonsure: 1, wild: 1, antler: 1, goggles: 1, circlet: 1, skull: 1 };
  const H_HAIR = { dwarf: 1, tonsure: 1, topknot: 1, goggles: 1 };      // (wild hair and the hair under a circlet are loose ends: painted, in no picture)
  function kitInfo(k) {
    const h = k.head, a = k.armor, plain = !H_NAMED[h];
    return {
      hm: (H_SKIN[h] || plain || k.ears ? 1 : 0) | (H_HAIR[h] || plain || k.beard ? 2 : 0) | (h === 'helm' || h === 'dwarf' || h === 'kettle' || h === 'great' ? 4 : 0),
      // a head with a loose end (a plume, a hood's tail, a hat's tip, a feather, a topknot's tail, long or wild hair) is kept as what
      // lies under it and what lies over it, the loose end painted between: hv 1 always, 4 for plain hair (long on one head in three)
      hv: h === 'great' || h === 'hood' || h === 'mask' || h === 'hat' || h === 'feather' || h === 'topknot' || h === 'circlet' || h === 'wild' ? 1 : plain ? 4 : 0,
      hu: !!k.beard || h !== 'great',      // whether anything lies under it,
      ho: h === 'great' || h === 'hood' || h === 'mask' || h === 'circlet' || !!(k.ears || k.tusks || k.horns || k.crown || k.eyes),      // and over it
      tm: (a === 'bare' || a === 'sash' || a === 'bone' || k.jerkin ? 1 : 0) | (a === 'mail' || a === 'plate' ? 4 : 0),
    };
  }

  // a brush that paints nothing and only notes how far the strokes reach: it sizes a part's picture
  const MX = {
    a: 1, b: 0, c: 0, d: 1, e: 0, f: 0, st: [], x0: 0, y0: 0, x1: 0, y1: 0, X0: 0, Y0: 0, X1: 0, Y1: 0,
    lineWidth: 0.8, fillStyle: '', strokeStyle: '', globalAlpha: 1, lineCap: '', lineJoin: '',
    begin: function () { this.a = 1; this.b = 0; this.c = 0; this.d = 1; this.e = 0; this.f = 0; this.st.length = 0; this.lineWidth = 0.8; this.X0 = this.Y0 = 1e9; this.X1 = this.Y1 = -1e9; this.beginPath(); },
    save: function () { this.st.push(this.a, this.b, this.c, this.d, this.e, this.f, this.lineWidth); },
    restore: function () { const s = this.st; if (s.length) { this.lineWidth = s.pop(); this.f = s.pop(); this.e = s.pop(); this.d = s.pop(); this.c = s.pop(); this.b = s.pop(); this.a = s.pop(); } },
    translate: function (x, y) { this.e += this.a * x + this.c * y; this.f += this.b * x + this.d * y; },
    rotate: function (r) { const co = Math.cos(r), si = Math.sin(r), a = this.a, b = this.b; this.a = a * co + this.c * si; this.b = b * co + this.d * si; this.c = this.c * co - a * si; this.d = this.d * co - b * si; },
    scale: function (x, y) { this.a *= x; this.b *= x; this.c *= y; this.d *= y; },
    beginPath: function () { this.x0 = this.y0 = 1e9; this.x1 = this.y1 = -1e9; },
    p: function (x, y) { const X = this.a * x + this.c * y + this.e, Y = this.b * x + this.d * y + this.f; if (X < this.x0) this.x0 = X; if (X > this.x1) this.x1 = X; if (Y < this.y0) this.y0 = Y; if (Y > this.y1) this.y1 = Y; },
    moveTo: function (x, y) { this.p(x, y); }, lineTo: function (x, y) { this.p(x, y); },
    quadraticCurveTo: function (cx, cy, x, y) { this.p(cx, cy); this.p(x, y); },
    bezierCurveTo: function (ax, ay, bx, by, x, y) { this.p(ax, ay); this.p(bx, by); this.p(x, y); },
    arc: function (x, y, r) { this.p(x - r, y - r); this.p(x + r, y - r); this.p(x - r, y + r); this.p(x + r, y + r); },
    ellipse: function (x, y, rx, ry) { this.arc(x, y, rx > ry ? rx : ry); },
    rect: function (x, y, w, h) { this.p(x, y); this.p(x + w, y); this.p(x, y + h); this.p(x + w, y + h); },
    closePath: function () {}, setLineDash: function () {},
    fill: function () { this.take(0); },
    stroke: function () { this.take(this.lineWidth * 0.5 * Math.sqrt(Math.max(this.a * this.a + this.b * this.b, this.c * this.c + this.d * this.d))); },
    take: function (g) { if (this.x1 < this.x0) return; if (this.x0 - g < this.X0) this.X0 = this.x0 - g; if (this.y0 - g < this.Y0) this.Y0 = this.y0 - g; if (this.x1 + g > this.X1) this.X1 = this.x1 + g; if (this.y1 + g > this.Y1) this.Y1 = this.y1 + g; },
  };

  // the sheets the pictures are kept on: shelves, each filled from the left with pictures of about its height
  function sheet(w, h) {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d'); g.imageSmoothingEnabled = false;
    c.addEventListener('contextlost', flush); c.addEventListener('contextrestored', flush);      // a browser may take a hidden picture's memory back: then everything is baked afresh
    return { c: c, g: g, rows: [], top: 0 };
  }
  function place(w, h) {
    const P = BK.pages, hh = (h + 3) & ~3;
    let br = null, bp = null, bd = 1e9;                    // the shelf it fits most snugly
    for (let i = 0; i < P.length; i++) {
      const rows = P[i].rows;
      for (let j = 0; j < rows.length; j++) { const r = rows[j], d = r.h - h; if (d >= 0 && d < bd && r.x + w <= SHEET) { br = r; bp = P[i]; bd = d; } }
    }
    if (!br || bd > (h >> 3) + 4) {                        // none snug enough: a new shelf, where a sheet has room for one
      for (let i = 0; i < P.length; i++) { const pg = P[i]; if (pg.top + hh <= SHEET) { const y = pg.top; pg.rows.push({ y: y, h: hh, x: w + 1 }); pg.top += hh + 1; return { pg: pg, x: 0, y: y }; } }
      if (!br) {
        if (P.length >= BK.max) return null;
        const pg = sheet(SHEET, SHEET); P.push(pg);
        pg.rows.push({ y: 0, h: hh, x: w + 1 }); pg.top = hh + 1;
        return { pg: pg, x: 0, y: 0 };
      }
    }
    const x = br.x; br.x += w + 1;
    return { pg: bp, x: x, y: br.y };
  }
  function wipe() {
    const now = Date.now(); if (now - BK.wipeT < 30000) BK.lean = true; BK.wipeT = now;      // filled twice in half a minute: from here to the next land only figures on their feet are kept (the struck and the fallen are painted)
    SPR.clear(); BK.wipes++; BK.area = 0;
    for (const pg of BK.pages) { pg.g.clearRect(0, 0, SHEET, SHEET); pg.rows.length = 0; pg.top = 0; }
  }
  function flush() {
    wipe(); BK.wipes--; BK.wipeT = 0; BK.lean = false; BK.pend.length = 0;
    const st = BK.stage; if (st) { st.g.setTransform(1, 0, 0, 1, 0, 0); st.g.clearRect(0, 0, st.c.width, st.c.height); st.x = st.y = st.h = 0; }
  }
  // New pictures are painted on a sheet of their own while a frame is drawn, and moved to their places once it is done:
  // so no sheet is painted on in the middle of being stamped from.
  function commit() {
    const P = BK.pend, st = BK.stage;
    for (let i = 0; i < P.length; i++) {
      const p = P[i]; let at = place(p.sw, p.sh);
      if (!at) { wipe(); at = place(p.sw, p.sh); if (!at) continue; }        // every sheet is full: they all start afresh (what waits here still goes in)
      at.pg.g.drawImage(st.c, p.sx, p.sy, p.sw, p.sh, at.x, at.y, p.sw, p.sh); BK.area += p.sw * p.sh;
      SPR.set(p.key, { c: at.pg.c, sx: at.x, sy: at.y, sw: p.sw, sh: p.sh, x: p.x, y: p.y, w: p.sw / p.res, h: p.sh / p.res });
    }
    P.length = 0;
    st.g.setTransform(1, 0, 0, 1, 0, 0); st.g.clearRect(0, 0, st.c.width, st.c.height); st.x = st.y = st.h = 0;
  }
  // q: how many of the canvas's pixels make one unit of the field (the renderer's quality); zoom: how far the view is drawn back
  // or in. Pictures are kept at one size for the march and a close fight and (on a computer) a smaller one for a view drawn
  // far back, so a view that slides remakes nothing and none is ever stretched. A close-up (rare, and of few figures) is painted.
  function frame(ctx, q, zoom) {
    if (BK.pend.length) commit();
    const z = zoom || 1, ph = !!G.touch;
    if (!BK.set) {                                         // a phone keeps smaller pictures, one size of them, and fewer sheets
      const o = ph ? 1.3 : 1.6; if (o !== BK.over) { BK.over = o; flush(); }
      BK.max = ph ? 12 : 24;
    }
    BAKE = false; BK.ctx = BK.on && z < 1.02 ? ctx : null; BK.px = (q || 1) * (z > 0.8 || ph ? 1 : 0.8);
    BK.left = ph && BK.per > 10 ? 10 : BK.per;             // so many new pictures a frame, fewer on a phone: the rest wait their turn, painted meanwhile
  }
  function frameEnd() { BK.ctx = null; BAKE = false; if (BK.pend.length) commit(); }

  function bake(key, alt, fn, a, b, c, d, e, f) {
    const r0 = ROT, n0 = RSTK.length; ROT = LB * LSTEP;                      // painted as it will lie on the field, so the light falls on it from the right side
    try {
      MX.begin(); fn(MX, a, b, c, d, e, f);
      if (MX.X1 < MX.X0) { SPR.set(key, NONE); return; }                     // nothing is painted: there is nothing to stamp
      const res = RES[TIER], mg = 0.2 + 1 / res, x0 = MX.X0 - mg, y0 = MX.Y0 - mg;
      const sw = Math.ceil((MX.X1 + mg - x0) * res), sh = Math.ceil((MX.Y1 + mg - y0) * res);
      if (sw > BIG || sh > BIG) { SPR.set(key, null); return; }              // too big to be worth keeping: it stays painted
      let st = BK.stage;
      if (!st) { const s0 = sheet(SHEET, 512); st = BK.stage = { c: s0.c, g: s0.g, x: 0, y: 0, h: 0 }; }
      if (st.x + sw > st.c.width) { st.x = 0; st.y += st.h + 1; st.h = 0; }
      if (st.y + sh > st.c.height) { BK.left = 0; return; }                  // no room left to paint in during this frame
      const sx = st.x, sy = st.y, g = st.g; st.x += sw + 1; if (sh > st.h) st.h = sh;
      g.setTransform(res, 0, 0, res, sx - x0 * res, sy - y0 * res);
      g.globalAlpha = 1; g.lineJoin = 'round'; g.lineCap = 'round'; g.strokeStyle = OUT; g.lineWidth = PW;
      fn(g, a, b, c, d, e, f);
      BK.pend.push({ key: key, sx: sx, sy: sy, sw: sw, sh: sh, x: x0, y: y0, res: res });
      SPR.set(key, alt); BK.left--; BK.made++;                               // until the frame is over the next size along stands in, or the part is painted
    } catch (err) {
      BK.on = false; BK.ctx = null; BAKE = false; SPR.clear(); BK.pend.length = 0;
      if (typeof console !== 'undefined') console.warn('figures: parts are painted, not baked', err);
    } finally { ROT = r0; RSTK.length = n0; }
  }
  function want(key, fn, a, b, c, d, e, f) {
    if (!BK.on) return null;
    let alt = null;                                                          // the same picture at another size will do meanwhile
    for (let i = 1; i < 4 && !alt; i++) { if (TIER + i < 32) alt = SPR.get(key + i) || null; if (!alt && TIER >= i) alt = SPR.get(key - i) || null; }
    if (!alt) alt = SPR.get(key + ((LB + 1) % NB - LB) * 32) || SPR.get(key + ((LB + NB - 1) % NB - LB) * 32) || null;      // or the same part lit from one facing round
    if (alt === NONE) { SPR.set(key, NONE); return NONE; }
    if (BK.left > 0) bake(key, alt, fn, a, b, c, d, e, f);
    return alt;
  }
  // the picture of a part, when there is one to stamp (asked for when there is not)
  function spr(kn, pid, pv, lv, fn, a, b, c, d, e, f) {
    const key = ((((kn * 32 + pid) * 512 + pv) * 16 + lv) * 64 + LB) * 32 + TIER, sp = SPR.get(key);
    return sp === undefined ? want(key, fn, a, b, c, d, e, f) : sp;
  }
  // One part, at (x, y): stamped from its picture, or painted by fn. kn is the kit's number (or a colour's), 0 to paint;
  // pv and lv tell apart the pictures of one part (its colours; which of its few forms).
  function part(ctx, kn, pid, pv, lv, x, y, fn, a, b, c, d, e, f) {
    if (kn && BASEA === 1) {
      const sp = spr(kn, pid, pv, lv, fn, a, b, c, d, e, f);
      if (sp) { BK.hit++; if (sp.w) ctx.drawImage(sp.c, sp.sx, sp.sy, sp.sw, sp.sh, sp.x + x, sp.y + y, sp.w, sp.h); return; }
      BK.miss++;
      if (ISO) {
        const ss = ctx.strokeStyle, lw = ctx.lineWidth, fs = ctx.fillStyle, lc = ctx.lineCap;
        ctx.strokeStyle = OUT; ctx.lineWidth = PW; ctx.lineCap = 'round';
        if (x || y) { ctx.translate(x, y); fn(ctx, a, b, c, d, e, f); ctx.translate(-x, -y); } else fn(ctx, a, b, c, d, e, f);
        ctx.strokeStyle = ss; ctx.lineWidth = lw; ctx.fillStyle = fs; ctx.lineCap = lc;
        return;
      }
    }
    if (x || y) { ctx.translate(x, y); fn(ctx, a, b, c, d, e, f); ctx.translate(-x, -y); } else fn(ctx, a, b, c, d, e, f);
  }
  function boot(ctx, col) { ell(ctx, 0, 0, 3, 2, col); }
  function handS(ctx, col) { ell(ctx, 0, 0, 1.75, 1.75, col); }
  function handB(ctx, col) { ell(ctx, 0, 0, 2.3, 2.3, col); }
  function paw(ctx, rx, ry, col) { ell(ctx, 0, 0, rx, ry, col); }

  // ---------------- weapons, drawn at the hand and pointing along +x ----------------
  const REACH ={ sword: 15.6, katana: 17, great: 20.5, axe: 12.5, axe2: 15.5, hammer: 12.5, mace: 11.5, pick: 12.5, ladle: 12, halberd: 20.5, daggers: 8, club: 14.5 };
  function staffTop(ctx, S, k, x, power) {
    const P = S.P, t = S.t, id = S.id;
    switch (k.top) {
      case 'flame': flame(ctx, x + 0.7, 0, 0.8 + power, t, id); break;
      case 'ice':
        glow(ctx, x + 1, 0, 4 + power * 3, '#a8e8ff', 0.3);
        SV(ctx); ctx.translate(x + 1.2, 0); RT(ctx, t * 0.8 + id);
        poly(ctx, [0, -3.2 - power, 1.5, 0, 0, 3.2 + power, -1.5, 0], '#e8faff'); poly(ctx, [-2.6 - power, 0, 0, 1.1, 2.6 + power, 0, 0, -1.1], '#bfeeff');
        RS(ctx); break;
      case 'spark': {
        glow(ctx, x + 1, 0, 3.6 + power * 3, '#9fc4ff', 0.35);
        ell(ctx, x + 1, 0, 1.7, 1.7, '#e8f2ff');
        ctx.strokeStyle = '#d8e8ff'; ctx.lineWidth = 0.7;
        for (let i = 0; i < 3; i++) { const a = Math.floor(t * 14 + i * 3) * 2.4 + id + i * 2.1, l = 3 + power * 3 + (i % 2); ctx.beginPath(); ctx.moveTo(x + 1, 0); ctx.lineTo(x + 1 + Math.cos(a) * l * 0.5 + Math.sin(a) * 0.9, Math.sin(a) * l * 0.5 - Math.cos(a) * 0.9); ctx.lineTo(x + 1 + Math.cos(a) * l, Math.sin(a) * l); ctx.stroke(); }
        ctx.strokeStyle = OUT; ctx.lineWidth = PW; break;
      }
      case 'skull':
        glow(ctx, x + 1, 0, 3.8 + power * 3, '#8af0a0', 0.3);
        ell(ctx, x + 1, 0, 2.1, 1.9, '#e4e4d0'); ctx.fillStyle = '#1a2a1e'; ctx.beginPath(); ctx.arc(x + 1.8, -0.8, 0.5, 0, TAU); ctx.arc(x + 1.8, 0.8, 0.5, 0, TAU); ctx.fill(); break;
      case 'leaf':
        glow(ctx, x + 1, 0, 3.4 + power * 3, '#a8f080', 0.25);
        for (let i = -1; i <= 1; i++) { SV(ctx); ctx.translate(x, 0); RT(ctx, i * 0.75 + Math.sin(t * 2 + id + i) * 0.1); ell(ctx, 2.4, 0, 2.3, 1.05, i ? '#5fae48' : '#86d062'); RS(ctx); }
        break;
      case 'orb': glow(ctx, x + 1, 0, 3.6 + power * 3, k.glow, 0.32); ell(ctx, x + 1, 0, 1.9, 1.9, k.glow); glow(ctx, x + 0.5, -0.6, 0.6, '#ffffff', 0.8); break;
      case 'star': {
        glow(ctx, x + 1.2, 0, 4.2 + power * 3.4, k.glow, 0.34);
        SV(ctx); ctx.translate(x + 1.2, 0); RT(ctx, t * 1.2);
        const p = []; for (let i = 0; i < 10; i++) { const a = i * TAU / 10, rr = i % 2 ? 1.2 : 3 + power; p.push(Math.cos(a) * rr, Math.sin(a) * rr); }
        poly(ctx, p, '#fff2b0'); RS(ctx); break;
      }
      case 'hourglass':
        glow(ctx, x + 1, 0, 3.6 + power * 3, k.glow, 0.3);
        SV(ctx); ctx.translate(x + 1.2, 0); RT(ctx, t * 1.6);
        poly(ctx, [-2.2, -1.7, 2.2, 1.7, 2.2, -1.7, -2.2, 1.7], '#f0e0a0'); RS(ctx); break;
      case 'rune':
        glow(ctx, x + 1, 0, 3.8 + power * 3, k.glow, 0.3);
        ctx.beginPath(); ctx.rect(x - 1.2, -2.6, 3.6, 5.2); FS(ctx, P.steelD);
        line(ctx, x - 0.2, -1.4, x + 1.4, 0, k.glow, 0.7); line(ctx, x + 1.4, 0, x - 0.2, 1.4, k.glow, 0.7); break;
      default: {                                         // sun: a gilded disc with rays
        glow(ctx, x + 1.2, 0, 4 + power * 3.4, '#fff0a0', 0.32);
        ctx.strokeStyle = '#ffe9a0'; ctx.lineWidth = 0.7;
        for (let i = 0; i < 8; i++) { const a = i * TAU / 8 + t * 0.6; ctx.beginPath(); ctx.moveTo(x + 1.2 + Math.cos(a) * 2.2, Math.sin(a) * 2.2); ctx.lineTo(x + 1.2 + Math.cos(a) * (3.4 + power * 1.6), Math.sin(a) * (3.4 + power * 1.6)); ctx.stroke(); }
        ctx.strokeStyle = OUT; ctx.lineWidth = PW;
        ell(ctx, x + 1.2, 0, 1.9, 1.9, P.trim);
      }
    }
  }
  function weapon0(ctx, S, k, name) {
    const P = S.P;
    switch (name) {
      case 'sword': blade(ctx, P, 15.4, 1.15); break;
      case 'short': blade(ctx, P, 9.8, 1.1); break;
      case 'daggers': blade(ctx, P, 7.6, 0.95); break;
      case 'great': blade(ctx, P, 20.2, 1.55); break;
      case 'katana': blade(ctx, P, 16.6, 0.85, 0.9); break;
      case 'axe': case 'axe2': {
        const two = name === 'axe2', L = two ? 13 : 10.5;
        limb(ctx, two ? -6.5 : -2.5, 0, L, 0, 1.4, P.wood);
        ctx.beginPath(); ctx.moveTo(L - 3.6, 0.6); ctx.quadraticCurveTo(L - 4.6, 4.2, L - 0.8, 5.4); ctx.quadraticCurveTo(L + 1.6, 3, L + 0.4, 0.6); ctx.closePath(); FS(ctx, P.steel);
        if (two && !k.oneBit) { ctx.beginPath(); ctx.moveTo(L - 3.6, -0.6); ctx.quadraticCurveTo(L - 4.6, -4.2, L - 0.8, -5.4); ctx.quadraticCurveTo(L + 1.6, -3, L + 0.4, -0.6); ctx.closePath(); FS(ctx, P.steel); }
        for (const s of two && !k.oneBit ? [1, -1] : [1]) { ctx.beginPath(); ctx.moveTo(L - 3.9, s * 3); ctx.quadraticCurveTo(L - 3.5, s * 4.5, L - 1, s * 4.8); ctx.strokeStyle = tones(P.steel).lo; ctx.lineWidth = 0.4; ctx.stroke(); }      // the ground edge
        ctx.strokeStyle = OUT; ctx.lineWidth = PW;
        seg(ctx, L - 1.6, -0.95, L - 1.6, 0.95, P.steelD, 1); for (const x of [-1.4, 0.4]) seg(ctx, x, -0.75, x, 0.75, P.leatherD, 0.8);      // the socket, the grip's bindings
        break;
      }
      case 'pick':                                     // a miner's: a long curved head, sharp at both ends
        limb(ctx, -3, 0, 11, 0, 1.5, P.wood);
        ctx.beginPath(); ctx.moveTo(8.2, -7.4); ctx.quadraticCurveTo(12.6, -4, 12.6, 0); ctx.quadraticCurveTo(12.6, 4, 8.2, 7.4); ctx.quadraticCurveTo(10, 3.4, 10, 0); ctx.quadraticCurveTo(10, -3.4, 8.2, -7.4); ctx.closePath(); FS(ctx, P.steel);
        seg(ctx, 11.2, -1.2, 11.2, 1.2, P.steelD, 1.6); break;
      case 'ladle':                                    // a cook's, as long as an arm
        limb(ctx, -2.5, 0, 8.6, 0, 1.2, P.steelD);
        ell(ctx, 10.6, 0, 3, 3, P.steel); ell(ctx, 10.6, 0, 1.9, 1.9, S.T('#b8642c')); break;
      case 'hammer':
        limb(ctx, -3, 0, 10.5, 0, 1.5, P.wood);
        ctx.beginPath(); ctx.rect(8.4, -3.5, 4.2, 7); FS(ctx, P.steel);
        line(ctx, 10.5, -3.5, 10.5, 3.5, P.trim, 0.9); break;
      case 'club':
        ctx.beginPath(); ctx.moveTo(-3, -0.8); ctx.lineTo(9, -2.3); ctx.quadraticCurveTo(15.4, 0, 9, 2.3); ctx.lineTo(-3, 0.8); ctx.closePath(); FS(ctx, k.boneClub ? S.T('#e4e0cc') : P.wood);
        { const wl = tones(k.boneClub ? S.T('#e4e0cc') : P.wood).lo; seg(ctx, -1, -0.3, 8, -1.1, wl, 0.3, 0.6); seg(ctx, 0.5, 0.4, 9.5, 1.2, wl, 0.3, 0.6); seg(ctx, 0.2, -1.15, 0.2, 1.15, P.leatherD, 1.1); }      // its grain, the grip's binding
        ctx.fillStyle = P.steelD; for (const q of [[8, -1.2], [10.6, 0.9], [12.2, -0.8]]) { ctx.beginPath(); ctx.arc(q[0], q[1], 0.7, 0, TAU); ctx.fill(); }
        break;
      case 'mace':
        limb(ctx, -2.5, 0, 9, 0, 1.4, P.wood);
        ell(ctx, 10, 0, 2.5, 2.5, P.steel);
        ctx.fillStyle = P.steelD; for (let i = 0; i < 6; i++) { const a = i * TAU / 6; ctx.beginPath(); ctx.arc(10 + Math.cos(a) * 2.6, Math.sin(a) * 2.6, 0.7, 0, TAU); ctx.fill(); }
        break;
      case 'spear': case 'javelin': case 'lance': {
        const b = name === 'javelin' ? -5 : name === 'lance' ? -9 : -8, e = name === 'javelin' ? 11 : name === 'lance' ? 22 : k.pike ? 25 : 15.5;
        limb(ctx, b, 0, e, 0, name === 'lance' ? 1.7 : 1.2, name === 'lance' ? P.cloth : P.wood);
        if (name === 'lance') { for (let i = 0; i < 6; i++) seg(ctx, 3.4 + i * 3, -0.85, 4.4 + i * 3, 0.85, P.trim, 0.45, 0.85); poly(ctx, [-1.5, -2.2, 1.6, -1.4, 1.6, 1.4, -1.5, 2.2], P.trim); }      // painted in a spiral
        else seg(ctx, e - 1.6, -0.6, e - 1.6, 0.6, P.leatherD, 0.9);
        poly(ctx, [e - 0.4, -1.5, e + 4.6, 0, e - 0.4, 1.5], P.steel);
        seg(ctx, e + 0.2, 0, e + 3.6, 0, tones(P.steel).lo, 0.3, 0.8);
        break;
      }
      case 'halberd':
        limb(ctx, -8.5, 0, 17, 0, 1.3, P.wood);
        poly(ctx, [16.4, -1.1, 21, 0, 16.4, 1.1], P.steel);
        ctx.beginPath(); ctx.moveTo(12.4, 0.6); ctx.quadraticCurveTo(11.4, 5, 15.6, 5.6); ctx.quadraticCurveTo(17, 3, 16.2, 0.6); ctx.closePath(); FS(ctx, P.steel);
        poly(ctx, [13.4, -0.6, 14.4, -3.2, 15.4, -0.6], P.steelD);
        ctx.beginPath(); ctx.moveTo(12.2, 3.2); ctx.quadraticCurveTo(12.4, 4.7, 15.2, 5); ctx.strokeStyle = tones(P.steel).lo; ctx.lineWidth = 0.4; ctx.stroke(); ctx.strokeStyle = OUT; ctx.lineWidth = PW;
        for (const x of [9.4, 11.4]) seg(ctx, x, -0.8, x, 0.8, P.steelD, 0.8);
        break;
      case 'staff':
        limb(ctx, -7.5, 0, 9.6, 0, 1.3, P.wood);
        ctx.beginPath(); ctx.arc(9.9, 0, 1.9, 0.9, TAU - 0.9); ctx.strokeStyle = P.trim; ctx.lineWidth = 1.1; ctx.stroke(); ctx.strokeStyle = OUT; ctx.lineWidth = PW;
        break;
      case 'xbow': case 'gun':
        if (name === 'gun') {
          limb(ctx, -3.5, 0, 1.5, 0, 2.3, P.wood); limb(ctx, 1.5, 0, 13, 0, 1.3, '#3a3a42');
          line(ctx, 2.5, -1.2, 4.5, -1.2, P.trim, 0.9);
          for (const x of [5.4, 10.2]) seg(ctx, x, -0.75, x, 0.75, P.trim, 0.55); dot(ctx, 13.1, 0, 0.36, '#121216'); seg(ctx, -2.6, 0, 0.6, 0, tones(P.wood).lo, 0.3, 0.6);
        } else {
          limb(ctx, -3.5, 0, 9, 0, 1.7, P.wood); seg(ctx, -1.2, -0.95, -1.2, 0.95, P.leatherD, 0.8); ring(ctx, 10.1, 0, 1.15, 1.15, P.steelD, 0.55);      // the grip's binding, the stirrup
          ctx.beginPath(); ctx.moveTo(6.6, -6.4); ctx.quadraticCurveTo(10.4, 0, 6.6, 6.4); ctx.strokeStyle = OUT; ctx.lineWidth = 2.3; ctx.stroke(); ctx.strokeStyle = P.steelD; ctx.lineWidth = 1.3; ctx.stroke();
          const cocked = S.loaded ? 1 : 0;
          ctx.beginPath(); ctx.moveTo(6.6, -6.4); ctx.lineTo(6.6 - cocked * 5, 0); ctx.lineTo(6.6, 6.4); ctx.strokeStyle = 'rgba(240,236,220,0.9)'; ctx.lineWidth = 0.5; ctx.stroke();
          ctx.strokeStyle = OUT; ctx.lineWidth = PW;
          if (cocked) { line(ctx, 1.6, 0, 9.6, 0, P.trim, 0.9); poly(ctx, [9.4, -1.1, 11.8, 0, 9.4, 1.1], P.steel, true); }
        }
        break;
      case 'linstock': limb(ctx, -2, 0, 9, 0, 1, P.wood); for (const x of [5.6, 7]) seg(ctx, x, -0.6, x + 0.5, 0.6, P.leatherD, 0.5); break;
      default: break;
    }
  }
  // what burns or shines at the end of one: never still, so always painted
  function weaponFx(ctx, S, k, name, power) {
    if (name === 'staff') staffTop(ctx, S, k, 10, power || 0);
    else if (name === 'linstock') flame(ctx, 9.6, 0, 0.45, S.t, S.id);
  }

  // ---------------- heads ----------------
  // Some heads have a loose end that never keeps its shape (a plume, a hood's tail, long hair). st picks what is painted, so
  // that the rest can be kept as pictures: 0 all of it, 1 only what lies under the loose end, 2 the loose end, 3 what lies over it.
  function head(ctx, S, k, walk, ph, wob, st) {
    const P = S.P, hx = 1.3, id = S.id, h = k.head;
    const U = st === 0 || st === 1, M = st === 0 || st === 2, O = st === 0 || st === 3;
    const hairCap = function (r, back) {                       // hair over the back of the head
      ctx.beginPath(); ctx.arc(hx, 0, r, 0.95, TAU - 0.95); if (back) ctx.quadraticCurveTo(hx - back, walk * 1.2, hx + r * Math.cos(0.95), r * Math.sin(0.95)); ctx.closePath(); FS(ctx, P.hair);
      if (!back) { const hl = tones(P.hair).lo; for (const s of [-1, 0, 1]) seg(ctx, hx - 0.2, s * 1.5, hx - r * 0.84, s * 2.3, hl, 0.34, 0.6); }      // its strands
    };
    const face = function () { ell(ctx, hx, 0, 4, 3.9, P.skin); ell(ctx, hx + 3.75, 0, 0.72, 0.6, P.skin); };      // and the nose
    const H2 = HEAD2[h];
    if (U && (k.beard || h === 'dwarf')) {                     // a beard lies under whatever the head wears
      ctx.beginPath(); ctx.moveTo(hx + 2, -3.2); ctx.quadraticCurveTo(hx + 8.6, 0, hx + 2, 3.2); ctx.closePath(); FS(ctx, P.hair);
      const hl = tones(P.hair).lo; for (const s of [-1, 0, 1]) seg(ctx, hx + 3.9, s * 1.1, hx + 6.2 - Math.abs(s) * 0.9, s * 0.7, hl, 0.34, 0.65);
    }
    if (H2) H2(ctx, S, k, P, hx, walk, wob, U, M, O);
    else {
    switch (h) {
      case 'helm': case 'dwarf':
        if (!U) break;
        ell(ctx, hx, 0, 4.1, 4.0, P.steel);
        ctx.beginPath(); ctx.arc(hx, 0, 3.0, 0, TAU); ctx.strokeStyle = P.steelD; ctx.lineWidth = 0.6; ctx.stroke();
        ctx.beginPath(); ctx.moveTo(hx - 3.6, 0); ctx.lineTo(hx + 3.4, 0); ctx.strokeStyle = OUT; ctx.lineWidth = 2.3; ctx.stroke(); ctx.strokeStyle = P.trim; ctx.lineWidth = 1.3; ctx.stroke();
        line(ctx, hx + 3.6, 0, hx + 5.4, 0, P.steelD, 1.2);
        if (SHINE) glow(ctx, hx - 1.2, -2.1, 0.9, '#ffffff', 0.5);
        break;
      case 'kettle':
        if (!U) break;
        ell(ctx, hx, 0, 5.4, 5.3, P.steelD); ell(ctx, hx, 0, 3.5, 3.4, P.steel);
        if (SHINE) glow(ctx, hx - 1, -1.6, 0.9, '#ffffff', 0.5);
        break;
      case 'coif':
        if (!U) break;
        ell(ctx, hx, 0, 4.3, 4.2, P.steelD);
        ctx.beginPath(); ctx.ellipse(hx + 2.3, 0, 1.9, 2.7, 0, 0, TAU); ctx.fillStyle = P.skin; ctx.fill();
        break;
      case 'great': case 'horned':
        if (h === 'horned') { if (U) for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(hx - 0.5, s * 3.4); ctx.quadraticCurveTo(hx + 1, s * 7.8, hx + 4.6, s * 7.2); ctx.quadraticCurveTo(hx + 2, s * 5.6, hx + 1.4, s * 3.2); ctx.closePath(); FS(ctx, '#e8e0c8'); } }
        else if (M) { ctx.beginPath(); ctx.moveTo(hx - 2.6, -1.1); ctx.quadraticCurveTo(hx - 7, walk * 1.3 - 0.6, hx - 9.6, walk * 2); ctx.quadraticCurveTo(hx - 7, walk * 1.3 + 1.4, hx - 2.6, 1.1); ctx.closePath(); FS(ctx, P.trim); }      // the plume
        if (h === 'horned' ? U : O) {
          ctx.beginPath(); ctx.moveTo(hx - 3.6, -3.4); ctx.lineTo(hx + 2.6, -3.7); ctx.quadraticCurveTo(hx + 5.2, 0, hx + 2.6, 3.7); ctx.lineTo(hx - 3.6, 3.4); ctx.quadraticCurveTo(hx - 4.8, 0, hx - 3.6, -3.4); ctx.closePath();
          FS(ctx, h === 'horned' ? P.steelD : P.steel);
          line(ctx, hx - 3, 0, hx + 4, 0, P.trim, 0.9); line(ctx, hx + 2.9, -2.3, hx + 2.9, 2.3, '#1a1a20', 1);
          { const sd = tones(P.steel).deep; for (const s of [-1, 1]) { for (let i = 0; i < 3; i++) dot(ctx, hx + 0.1 + i * 0.85, s * 1.45, 0.2, sd); dot(ctx, hx - 3.1, s * 2.5, 0.26, sd); } seg(ctx, hx - 3.5, -2.9, hx - 3.5, 2.9, sd, 0.45, 0.5); }      // breaths, rivets, the seam at the back
        }
        break;
      case 'hood': case 'mask':
        if (M) {                                               // the hood, and its tail
          ctx.beginPath(); ctx.arc(hx, 0, 4.4, -2.2, 2.2); ctx.quadraticCurveTo(hx - 5, 2.2, hx - 7.6, walk * 0.8); ctx.quadraticCurveTo(hx - 5, -2.2, hx + 4.4 * Math.cos(-2.2), 4.4 * Math.sin(-2.2)); ctx.closePath();
          FS(ctx, P.clothD);
        }
        if (O) {
          ctx.beginPath(); ctx.ellipse(hx + 2.6, 0, 1.7, 2.6, 0, 0, TAU); ctx.fillStyle = h === 'mask' ? '#1c1a22' : P.skin; ctx.fill();
          if (h === 'mask') { ctx.fillStyle = P.trim; ctx.beginPath(); ctx.arc(hx + 3.1, -1.1, 0.45, 0, TAU); ctx.arc(hx + 3.1, 1.1, 0.45, 0, TAU); ctx.fill(); }
          ctx.beginPath(); ctx.arc(hx + 0.6, 0, 3.6, -0.85, 0.85); ctx.strokeStyle = mix(k.cloth, '#000000', 0.55); ctx.lineWidth = 1.1; ctx.stroke();
          ctx.strokeStyle = OUT; ctx.lineWidth = PW;
        }
        break;
      case 'hat':
        if (U) {
          ell(ctx, hx, 0, 6.3, 6.3, P.clothD); ell(ctx, hx - 0.4, 0, 3.6, 3.6, P.cloth);
          ctx.beginPath(); ctx.arc(hx - 0.4, 0, 3.6, 0, TAU); ctx.strokeStyle = P.trim; ctx.lineWidth = 1; ctx.stroke(); ctx.strokeStyle = OUT; ctx.lineWidth = PW;
        }
        if (M) {                                               // its tip flops
          ctx.beginPath(); ctx.moveTo(hx + 1.4, -2.2); ctx.quadraticCurveTo(hx - 4, -1.4 + wob * 0.4, hx - 8.4, 2.4 + wob); ctx.quadraticCurveTo(hx - 3, 2.6 + wob * 0.4, hx + 1.4, 2.2); ctx.closePath();
          FS(ctx, P.cloth);
        }
        break;
      case 'tricorn':
        if (!U) break;
        poly(ctx, [hx + 6.6, 0, hx - 4.4, -6, hx - 3, 0, hx - 4.4, 6], P.clothD); ell(ctx, hx - 0.4, 0, 3.2, 3.2, P.cloth);
        line(ctx, hx - 2, -2.6, hx + 0.8, -2.6, P.trim, 0.8);
        for (const s of [-1, 1]) seg(ctx, hx + 6, 0, hx - 4, s * 5.5, P.trim, 0.4, 0.8); dot(ctx, hx - 2.4, 2.9, 0.6, P.trim);      // its piped edge, a cockade
        break;
      case 'cap': if (U) { face(); ell(ctx, hx - 0.5, 0, 3.7, 3.7, P.clothD); line(ctx, hx - 0.5, -3.2, hx - 0.5, 3.2, P.trim, 0.8); seg(ctx, hx - 3.7, 0, hx + 2.7, 0, tones(P.clothD).lo, 0.4, 0.7); dot(ctx, hx - 0.5, 0, 0.6, P.trim); } break;
      case 'feather':
        if (U) { face(); ell(ctx, hx - 0.4, 0, 4.6, 4.2, P.clothD); }
        if (M) { ctx.beginPath(); ctx.moveTo(hx, 2.6); ctx.quadraticCurveTo(hx - 5, 5.4 + walk, hx - 9, 3.6 + walk * 1.6); ctx.quadraticCurveTo(hx - 5, 3.2 + walk, hx, 1.6); ctx.closePath(); FS(ctx, P.trim); ctx.beginPath(); ctx.moveTo(hx, 2.1); ctx.quadraticCurveTo(hx - 5, 4.3 + walk, hx - 8.6, 3.6 + walk * 1.6); ctx.strokeStyle = tones(P.trim).lo; ctx.lineWidth = 0.34; ctx.stroke(); ctx.strokeStyle = OUT; ctx.lineWidth = PW; }
        break;
      case 'bald': case 'topknot': case 'tonsure':
        if (U) {
          face();
          for (const s of [-1, 1]) ell(ctx, hx - 0.2, s * 4, 0.9, 1.1, P.skin);
          if (h === 'tonsure') { ctx.beginPath(); ctx.arc(hx - 0.3, 0, 3.2, 0, TAU); ctx.strokeStyle = P.hair; ctx.lineWidth = 1.5; ctx.stroke(); ctx.strokeStyle = OUT; ctx.lineWidth = PW; }
          if (h === 'topknot') { hairCap(4.1, 0); ell(ctx, hx - 2.6, 0, 1.6, 1.6, P.hair); }
        }
        if (M && h === 'topknot') line(ctx, hx - 3.8, 0, hx - 7.4, walk * 1.6, P.hair, 1.3);
        break;
      case 'wild':
        if (U) face();
        if (M) { ctx.beginPath(); for (let i = 0; i <= 8; i++) { const a = 1.0 + i * (TAU - 2.0) / 8, rr = i % 2 ? 6.2 + Math.sin(ph + i) * 0.3 : 4.2; ctx.lineTo(hx + Math.cos(a) * rr, Math.sin(a) * rr); } ctx.closePath(); FS(ctx, P.hair); const hl = tones(P.hair).lo; for (let i = 1; i <= 7; i += 2) { const a = 1.0 + i * (TAU - 2.0) / 8, rr = 5.3 + Math.sin(ph + i) * 0.3; seg(ctx, hx + Math.cos(a) * 2.5, Math.sin(a) * 2.5, hx + Math.cos(a) * rr, Math.sin(a) * rr, hl, 0.34, 0.6); } }
        break;
      case 'antler':
        if (!U) break;
        for (const s of [-1, 1]) { line(ctx, hx - 0.5, s * 3, hx + 2.5, s * 7.4, '#e0d4b0', 1.1); line(ctx, hx + 0.9, s * 5.2, hx - 1.8, s * 7.4, '#e0d4b0', 0.9); line(ctx, hx + 1.8, s * 6.4, hx + 4.3, s * 6.1, '#e0d4b0', 0.75); }
        ell(ctx, hx, 0, 4.3, 4.2, P.clothD); ctx.beginPath(); ctx.ellipse(hx + 2.5, 0, 1.7, 2.5, 0, 0, TAU); ctx.fillStyle = P.skin; ctx.fill();
        break;
      case 'goggles': if (U) { face(); hairCap(4.1, 0); line(ctx, hx + 2.4, -3.4, hx + 2.4, 3.4, P.leatherD, 1.4); ell(ctx, hx + 2.9, -1.5, 1.1, 1.1, '#bfe8ff'); ell(ctx, hx + 2.9, 1.5, 1.1, 1.1, '#bfe8ff'); } break;
      case 'circlet':
        if (U) face();
        if (M) hairCap(4.2, 9);
        if (O) { ctx.beginPath(); ctx.arc(hx, 0, 3.3, -2.3, 2.3); ctx.strokeStyle = P.trim; ctx.lineWidth = 0.9; ctx.stroke(); ctx.strokeStyle = OUT; ctx.lineWidth = PW; ell(ctx, hx + 3.3, 0, 0.72, 0.72, P.trim); }
        break;
      case 'skull': if (U) { ell(ctx, hx, 0, 3.9, 3.7, P.skin); ctx.fillStyle = '#1e1e22'; ctx.beginPath(); ctx.arc(hx + 2.2, -1.4, 0.9, 0, TAU); ctx.arc(hx + 2.2, 1.4, 0.9, 0, TAU); ctx.fill(); dot(ctx, hx + 3.3, 0, 0.36, '#1e1e22'); seg(ctx, hx - 2.6, -0.6, hx - 0.6, 0.3, tones(P.skin).lo, 0.3, 0.7); seg(ctx, hx - 0.6, 0.3, hx - 1.2, 1.5, tones(P.skin).lo, 0.3, 0.7); } break;
      default:
        if (U) face();
        if (id % 3 === 0 ? M : U) hairCap(4.1, id % 3 === 0 ? 8 : 0);
    }
    }
    if (!O) return;
    // ---- what marks a goblin, an orc, a demon, a king
    if (k.ears) for (const s of [-1, 1]) poly(ctx, [hx - 0.8, s * 3.3, hx - 2.6, s * 7.4, hx + 1.4, s * 3.7], P.skin);
    if (k.tusks) for (const s of [-1, 1]) poly(ctx, [hx + 2.9, s * 1.5, hx + 5.6, s * 2.3, hx + 3.1, s * 2.9], S.T('#f0ead0'));
    if (k.horns) for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(hx - 1, s * 3.2); ctx.quadraticCurveTo(hx - 0.5, s * (5.6 + k.horns * 2), hx + 2.6 + k.horns, s * (5.2 + k.horns * 2)); ctx.quadraticCurveTo(hx + 1.2, s * (4.4 + k.horns), hx + 0.8, s * 3); ctx.closePath(); FS(ctx, S.T(k.hornCol || '#2a2020')); }
    if (k.crown) { ctx.beginPath(); ctx.arc(hx - 0.2, 0, 3.3, 0, TAU); ctx.strokeStyle = S.T('#f0c040'); ctx.lineWidth = 1.5; ctx.stroke(); ctx.strokeStyle = OUT; ctx.lineWidth = PW; for (let i = 0; i < 6; i++) { const a = i * TAU / 6; poly(ctx, [hx - 0.2 + Math.cos(a - 0.22) * 3.5, Math.sin(a - 0.22) * 3.5, hx - 0.2 + Math.cos(a) * 5.4, Math.sin(a) * 5.4, hx - 0.2 + Math.cos(a + 0.22) * 3.5, Math.sin(a + 0.22) * 3.5], S.T('#f0c040')); } }
    if (k.eyes && !S.down) { for (const s of [-1, 1]) { glow(ctx, hx + 2.9, s * 1.35, 1.5, k.eyes, 0.45); glow(ctx, hx + 2.9, s * 1.35, 0.6, k.eyes, 1); } }
  }
  // a head, and the halo over it
  function headPart(ctx, S, k, kn) {
    const walk = S.walk, ph = S.t * 6 + S.id, wob = walk * 1.2 + S.breathe;
    if (kn) {
      const I = KINFO[kn], pv = pvOf(S.P, I.hm);
      if (I.hv === 1 || (I.hv === 4 && S.id % 3 === 0)) {    // a loose end: painted between the pictures of what lies under it and over it
        if (I.hu) part(ctx, kn, P_HEADU, pv, 0, 0, 0, head, S, k, 0, 0, 0, 1);
        head(ctx, S, k, walk, ph, wob, 2);
        if (I.ho) part(ctx, kn, P_HEADO, pv, 0, 0, 0, head, S, k, 0, 0, 0, 3);
      } else part(ctx, kn, P_HEAD, pv, 0, 0, 0, head, S, k, 0, 0, 0, 0);
    } else head(ctx, S, k, walk, ph, wob, 0);
    if (k.halo && !S.down) { ctx.beginPath(); ctx.arc(1.3, 0, 6.6 + Math.sin(S.t * 2 + S.id) * 0.3, 0, TAU); ctx.strokeStyle = 'rgba(255,240,170,0.75)'; ctx.lineWidth = 0.9; ctx.stroke(); ctx.strokeStyle = OUT; ctx.lineWidth = PW; }
  }

  // ---------------- torsos ----------------
  function torso(ctx, S, k) {
    const P = S.P, T2 = k.jerkin ? JERKIN : TORSO2[k.armor || 'robe'];
    if (T2) T2(ctx, S, k, P);
    else switch (k.armor) {
      case 'mail':
        ell(ctx, 0, 0, 5.3, 9.1, P.steelD); ell(ctx, 0.1, 0, 4.7, 6.3, P.cloth);
        line(ctx, -3.6, 0, 4.2, 0, P.trim, 1.3);
        ell(ctx, 0.2, -7.7, 2.7, 2.5, P.steel); ell(ctx, 0.2, 7.7, 2.7, 2.5, P.steel);
        if (SHINE) { glow(ctx, -0.5, -8.3, 0.7, '#ffffff', 0.5); glow(ctx, -0.5, 7.1, 0.7, '#ffffff', 0.5); }
        break;
      case 'plate':
        ell(ctx, 0, 0, 5.6, 9.2, P.steel);
        ell(ctx, 0.2, 0, 3.4, 4.6, P.cloth); line(ctx, -2.6, 0, 3.4, 0, P.trim, 1.1);
        ell(ctx, 0.2, -7.9, 3.5, 3.2, P.steel); ell(ctx, 0.2, 7.9, 3.5, 3.2, P.steel);
        for (const s of [-1, 1]) { ctx.beginPath(); ctx.arc(0.2, s * 7.9, 2.2, 0, TAU); ctx.strokeStyle = P.trim; ctx.lineWidth = 0.8; ctx.stroke(); }
        ctx.strokeStyle = OUT; ctx.lineWidth = PW;
        if (SHINE) { glow(ctx, -0.8, -8.8, 0.8, '#ffffff', 0.55); glow(ctx, -0.8, 7, 0.8, '#ffffff', 0.55); }
        break;
      case 'leather': case 'fur':
        ell(ctx, 0, 0, 5.1, 8.9, P.cloth); ell(ctx, -0.2, 0, 3.9, 5.4, P.leather);
        line(ctx, 3.6, -4.6, -3.6, 4.8, P.leatherD, 1.5);
        if (k.armor === 'fur') { ctx.beginPath(); for (let i = 0; i <= 10; i++) { const a = Math.PI * 0.5 + i * Math.PI / 10, rr = i % 2 ? 6.4 : 5; ctx.lineTo(Math.cos(a) * rr * 0.75, Math.sin(a) * rr * 1.5); } ctx.closePath(); FS(ctx, P.trim); }
        else { ell(ctx, 0.2, -7.4, 2.6, 2.4, P.leatherD); ell(ctx, 0.2, 7.4, 2.6, 2.4, P.leatherD); }
        break;
      case 'tunic':
        ell(ctx, 0, 0, 5.1, 8.9, P.cloth); line(ctx, -4.4, -5.2, -4.4, 5.2, P.leatherD, 1.3);
        ell(ctx, 0.2, -7.3, 2.4, 2.4, P.clothL); ell(ctx, 0.2, 7.3, 2.4, 2.4, P.clothL);
        break;
      case 'bare': case 'sash':
        ell(ctx, 0, 0, 5.2, 9, P.skin);
        if (k.armor === 'sash') { ctx.beginPath(); ctx.ellipse(0, 0, 5.2, 9, 0, -0.5, Math.PI - 0.5); ctx.closePath(); FS(ctx, P.cloth); line(ctx, -3.6, -3, 3.6, 3, P.trim, 1.1); }
        else { line(ctx, 3.8, -5, -3.8, 5, P.leatherD, 1.6); line(ctx, 3.8, 5, -3.8, -5, P.leatherD, 1.6); if (k.paint) { line(ctx, 0.5, -8, 2.5, -6, k.paint, 1); line(ctx, 0.5, 8, 2.5, 6, k.paint, 1); } }
        break;
      case 'bone':
        ell(ctx, 0, 0, 4.2, 8.2, '#3a3a40'); for (let i = -2; i <= 2; i++) line(ctx, -2.6, i * 2.6, 2.8, i * 2.6, P.skin, 1); line(ctx, -3.4, 0, 3.4, 0, P.skin, 1.2);
        break;
      default:                                               // robe
        ell(ctx, 0, 0, 5.4, 9.0, P.cloth);
        ctx.beginPath(); ctx.arc(0.8, 0, 5.4, 0, TAU); ctx.strokeStyle = P.trim; ctx.lineWidth = 1.2; ctx.stroke(); ctx.strokeStyle = OUT; ctx.lineWidth = PW;
        ell(ctx, 0.3, -7.3, 2.5, 2.5, P.clothL); ell(ctx, 0.3, 7.3, 2.5, 2.5, P.clothL);
    }
    if (k.spikes) for (const s of [-1, 1]) { poly(ctx, [-1.6, s * 9.4, 0.4, s * 13.6, 2.6, s * 9.2], S.T(k.spikes)); poly(ctx, [-4.4, s * 6.4, -6.4, s * 9.6, -2.4, s * 8], S.T(k.spikes)); }
    if (k.back === 'quiver' || k.back === 'cloakquiver') quiver2(ctx, S, k);
    else if (k.back === 'pack') {
      ctx.beginPath(); ctx.rect(-6.6, -4, 4.6, 8); FS(ctx, P.leather); line(ctx, -6.6, 0, -2, 0, P.leatherD, 1); ell(ctx, -4.3, -5.4, 1.6, 1.6, P.trim);
    } else if (k.back === 'pouch') { ell(ctx, -3, 5, 2.2, 2, P.leather); }
    else if (k.back === 'rocksack') rocksack(ctx, S, k);
    if (k.birds) for (const q of [[-4.6, 5.6, 0.5], [-2.4, 7.2, 0.15]]) {      // the Fowler's bag for the day, hung by the feet from his belt
      const g = S.T('#2f7a4e'), b = S.T('#a08058');
      ctx.save(); ctx.translate(q[0], q[1]); ctx.rotate(2.2 + q[2]);
      ell(ctx, 0, 0, 2.5, 1.35, b); ell(ctx, 3.1, 0.1, 1.05, 0.9, g); seg(ctx, 2.1, -0.6, 2.1, 0.7, S.T('#f0ead8'), 0.5, 0.95); seg(ctx, 4.1, 0.1, 5, 0.1, S.T('#e0a838'), 0.6, 0.95); seg(ctx, -1.4, 0, 0.9, 0, tones(b).lo, 0.5, 0.8);
      ctx.restore();
    }
  }
  // the Rock Lobber's sack of stones, slung on his back by a strap over the left shoulder
  function rocksack(ctx, S, k) {
    const P = S.P, sk = S.T('#b4935c'), st = tones(sk), rk = T8(S), r8 = tones(rk);
    castSh(ctx, -5.8, 1.8, 3.2, 3.6, 0.8, 0.3);
    // the stones press out through the sacking: a lumpy bag, its neck tied off toward his left shoulder
    for (const q of [[-5.0, 3.4, 2.2, 2.0], [-6.8, 1.4, 2.1, 2.3], [-4.7, 0.1, 1.9, 1.8]]) ell(ctx, q[0], q[1], q[2], q[3], sk);
    curve(ctx, -6.0, 3.0, -5.4, 2.2, -4.8, 1.9, st.lo, 0.45, 0.7); curve(ctx, -7.9, 2.6, -8.5, 1.3, -7.9, -0.2, st.lo, 0.4, 0.6);   // its creases
    dot(ctx, -7.4, 0.7, 0.5, st.hi); dot(ctx, -5.3, 2.8, 0.45, st.hi);
    ell(ctx, -4.3, -1.9, 1.2, 1.05, rk); dot(ctx, -4.05, -2.25, 0.34, r8.hi);     // a stone at the neck
    band(ctx, -3.6, -2.8, -2.7, -4.0, P.leatherD, 0.6);                   // the tie, and the strap from it over the shoulder
    curve(ctx, -2.8, -3.9, -0.6, -7.4, 2.6, -6.8, tones(P.leatherD).out, 1.3); curve(ctx, -2.8, -3.9, -0.6, -7.4, 2.6, -6.8, P.leatherD, 0.8);
  }

  // ---------------- the pieces a soldier is put together from ----------------
  // a cloak and a robe's skirt trail behind: they sway with the stride and stir with the breath
  function tail(ctx, S, k, walk, br) {
    const P = S.P;
    if (k.back === 'cloak' || k.back === 'cloakquiver') {
      ctx.beginPath(); ctx.moveTo(1, -7.4); ctx.quadraticCurveTo(-5, -8.6, -11.5 - Math.abs(walk) * 1.5, -4.6 + walk * 1.6);
      ctx.quadraticCurveTo(-9.5, br, -11.5 - Math.abs(walk) * 1.5, 4.6 + walk * 1.6); ctx.quadraticCurveTo(-5, 8.6, 1, 7.4); ctx.closePath();
      FS(ctx, k.dark ? '#1e1a2c' : P.clothD);
      folds(ctx, k.dark ? '#1e1a2c' : P.clothD, walk, 11 + Math.abs(walk) * 1.5, 8, null);
    }
    if (k.armor === 'robe') {
      ctx.beginPath(); ctx.moveTo(2, -7.6); ctx.quadraticCurveTo(-3, -9.6, -8.2 - Math.abs(walk) * 1.2, -5.4 + walk * 1.2);
      ctx.quadraticCurveTo(-10.4, br, -8.2 - Math.abs(walk) * 1.2, 5.4 + walk * 1.2); ctx.quadraticCurveTo(-3, 9.6, 2, 7.6); ctx.closePath();
      FS(ctx, P.clothD);
      folds(ctx, P.clothD, walk, 9.4 + Math.abs(walk) * 1.2, 8.6, P.trim);
    }
  }
  function fist(ctx, S, k) {
    const P = S.P;
    if (k.weapon === 'claw') { for (let i = -1; i <= 1; i++) line(ctx, 1.2, i * 1.1, 4.6, i * 1.7, S.T(k.clawCol || '#e8e0c8'), 0.9); ell(ctx, 0, 0, 2.2, 2.2, P.skin); }
    else { ell(ctx, 0, 0, 2.4, 2.4, P.skin); line(ctx, -1.4, -1.6, -1.4, 1.6, P.cloth, 1.2); }
  }
  // a bow at the bow hand: bent by the pull, its string shivering after the shot
  function bow(ctx, S, k, pull, quiv) {
    const P = S.P, flex = 1 + pull * 0.45, tip = 8.2 * (k.long ? 1.22 : 1);
    bowLimb(ctx, P, flex, tip);
    const nx = -2.2 * flex - pull * 6.4 + quiv;
    ctx.beginPath(); ctx.moveTo(-2.2 * flex, -tip); ctx.lineTo(nx, 0); ctx.lineTo(-2.2 * flex, tip); ctx.strokeStyle = 'rgba(240,236,220,0.9)'; ctx.lineWidth = 0.5; ctx.stroke();
    ctx.strokeStyle = OUT; ctx.lineWidth = PW;
  }
  // the arrow on its string, from the nock
  function arrow(ctx, S) {
    const P = S.P;
    line(ctx, 0, 0, 12.5, 0, P.wood, 0.9);
    poly(ctx, [14.6, 0, 12, -1.3, 12, 1.3], P.steel, true);
    ctx.strokeStyle = P.trim; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.moveTo(0.4, -1.1); ctx.lineTo(2.4, 0); ctx.lineTo(0.4, 1.1); ctx.stroke();
    ctx.strokeStyle = OUT;
  }
  function bomb(ctx, S, k) {
    if (k.pot) { ell(ctx, 1, 0, 3, 2.8, S.T('#b8683a')); ell(ctx, 1, 0, 1.7, 1.6, S.T('#7a3c1e')); ell(ctx, 1, 0, 1, 1, S.T('#ffb040')); return; }      // a clay firepot, open at the top
    ell(ctx, 1, 0, 2.6, 2.6, '#2a2a30'); ell(ctx, 1, 0, 1.2, 1.2, k.cloth); line(ctx, 2.6, -1.4, 4, -2.6, S.P.leather, 0.8); }
  function lute(ctx, S) {
    limb(ctx, -1, 0, 8.4, 0, 1.2, S.P.leatherD);
    ell(ctx, -3, 0, 3.6, 2.9, S.T('#c08a48')); ell(ctx, -3, 0, 1.1, 1.1, '#3a2414');
    line(ctx, -5.6, -0.5, 8, -0.5, 'rgba(250,244,220,0.8)', 0.3); line(ctx, -5.6, 0.5, 8, 0.5, 'rgba(250,244,220,0.8)', 0.3);
  }
  function book(ctx, S) {
    const P = S.P;
    ctx.beginPath(); ctx.rect(-2, -2.6, 4, 5.2); FS(ctx, P.leatherD);
    ctx.beginPath(); ctx.rect(-1.4, -2, 2.8, 4); ctx.fillStyle = S.T('#f4ecd0'); ctx.fill(); line(ctx, 0, -2, 0, 2, P.trim, 0.5);
  }
  function knob(ctx, S) { ell(ctx, 0, 0, 1.5, 1.5, S.P.wood); ell(ctx, 0, 0, 0.8, 0.8, S.P.trim); }      // the hand on a standard's pole

  // ---------------- the parts as they are drawn now: lit, and with more to them ----------------
  // The bright touches: white glints, the lit edge of a brim or a rim, the pale line along a helmet's ridge. Left out
  // unless asked for; with them a figure's shine stays where the sun puts it while the figure turns under it.
  let SHINE = false;
  const SHADE = 'rgba(16,10,30,';
  function sun() { sunv(); return [LX, LY]; }                               // the way to the sun, in the part's own frame
  // which side of a ridge or an edge the light lies on: -1 or 1, sliding across as the light swings over it
  function side() { sunv(); const v = LY * 5; return v < -1 ? -1 : v > 1 ? 1 : v; }
  // a flat face on that side takes the light; how strongly fades to nothing as the light comes to lie along the edge
  function bevel(ctx, col, a) { ctx.fillStyle = col; ctx.globalAlpha = BASEA * a; ctx.fill(); ctx.globalAlpha = BASEA; }
  // the shadow one part throws on what lies under it: the same oval, pushed away from the sun
  function castSh(ctx, x, y, rx, ry, h, a) { const l = sun(); ctx.beginPath(); ctx.ellipse(x - l[0] * h, y - l[1] * h, rx, ry, 0, 0, TAU); ctx.fillStyle = SHADE + (a || 0.28) + ')'; ctx.fill(); }
  function ring(ctx, x, y, rx, ry, col, w, a0, a1) { ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, a0 === undefined ? 0 : a0, a1 === undefined ? TAU : a1); ctx.strokeStyle = col; ctx.lineWidth = w; ctx.stroke(); ctx.strokeStyle = OUT; ctx.lineWidth = PW; }
  // a bright edge on the sunward side of a round form
  function rim(ctx, x, y, rx, ry, col, w, span, a) { if (!SHINE) return; sunv(); const l = LA; ctx.globalAlpha = BASEA * (a === undefined ? 0.8 : a); ring(ctx, x, y, rx, ry, col, w, l - (span || 1), l + (span || 1)); ctx.globalAlpha = BASEA; }
  function glint(ctx, x, y, r, a) { if (!SHINE) return; const l = sun(); ctx.globalAlpha = BASEA * (a === undefined ? 0.8 : a); ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.ellipse(x + l[0] * r * 0.46, y + l[1] * r * 0.46, Math.max(0.36, r * 0.2), Math.max(0.3, r * 0.13), Math.atan2(l[1], l[0]) + Math.PI / 2, 0, TAU); ctx.fill(); ctx.globalAlpha = BASEA; }
  function dot(ctx, x, y, r, col) { ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fillStyle = col; ctx.fill(); }
  function curve(ctx, x0, y0, cx, cy, x1, y1, col, w, a) { ctx.beginPath(); ctx.moveTo(x0, y0); ctx.quadraticCurveTo(cx, cy, x1, y1); ctx.strokeStyle = col; ctx.lineWidth = w; if (a !== undefined) ctx.globalAlpha = BASEA * a; ctx.stroke(); ctx.globalAlpha = BASEA; ctx.strokeStyle = OUT; ctx.lineWidth = PW; }
  function seg(ctx, x0, y0, x1, y1, col, w, a) { if (a !== undefined) ctx.globalAlpha = BASEA * a; line(ctx, x0, y0, x1, y1, col, w); ctx.globalAlpha = BASEA; }
  // a dotted or stitched oval (the caps are round, so "on" is the gap between the ends of a stitch)
  function dashes(ctx, x, y, rx, ry, col, w, on, off, a) { ctx.setLineDash([on, off]); ctx.globalAlpha = BASEA * (a === undefined ? 1 : a); ring(ctx, x, y, rx, ry, col, w); ctx.globalAlpha = BASEA; ctx.setLineDash([]); }
  function band(ctx, x0, y0, x1, y1, col, w) { line(ctx, x0, y0, x1, y1, tones(col).out, w + 0.7); line(ctx, x0, y0, x1, y1, col, w); }

  // ---------------- a bare head seen from above: ears, nose, brow ----------------
  function scalp(ctx, P, hx, ears) {
    if (ears) for (const s of [-1, 1]) { ell(ctx, hx - 0.3, s * 3.9, 1.0, 1.3, P.skin); dot(ctx, hx - 0.2, s * 3.9, 0.4, tones(P.skin).lo); }
    ell(ctx, hx + 3.6, 0, 1.0, 0.85, P.skin);                               // the nose
    ell(ctx, hx, 0, 4, 3.9, P.skin);
    ctx.beginPath(); ctx.arc(hx + 0.2, 0, 3.15, -0.95, 0.95); ctx.strokeStyle = SHADE + '0.2)'; ctx.lineWidth = 0.9; ctx.stroke(); ctx.strokeStyle = OUT; ctx.lineWidth = PW;   // the brow
  }

  const HEAD2 = {
    kettle: function (ctx, S, k, P, hx, walk, wob, U, M, O) {
      if (!U) return;
      const st = tones(P.steel);
      castSh(ctx, hx, 0, 5.5, 5.4, 1.3);
      ell(ctx, hx, 0, 5.6, 5.5, P.steelD);                                  // the brim
      rim(ctx, hx, 0, 5.1, 5.0, st.hi, 0.5, 0.95, 0.75);
      ring(ctx, hx, 0, 3.85, 3.75, SHADE + '0.5)', 0.9);                    // dark where the crown rises out of it
      ell(ctx, hx, 0, 3.6, 3.5, P.steel);                                   // the crown
      if (SHINE) { seg(ctx, hx - 3.2, 0, hx + 3.2, 0, st.deep, 0.75, 0.55); seg(ctx, hx - 3, 0, hx + 3, 0, st.hi, 0.3, 0.9); }   // its ridge
      for (let i = 0; i < 8; i++) { const a = (i + 0.5) * TAU / 8; dot(ctx, hx + Math.cos(a) * 4.7, Math.sin(a) * 4.62, 0.3, st.deep); }
      glint(ctx, hx, 0, 3.5);
    },
    helm: function (ctx, S, k, P, hx, walk, wob, U, M, O) {
      if (!U) return;
      const st = tones(P.steel), tr = tones(P.trim), up = side();
      castSh(ctx, hx, 0, 4.4, 4.3, 1.2);
      ctx.beginPath(); ctx.arc(hx - 0.5, 0, 5.0, 1.15, TAU - 1.15); ctx.closePath(); FS(ctx, P.steelD);                     // the mail curtain at the neck
      dashes(ctx, hx - 0.5, 0, 4.45, 4.45, st.deep, 0.4, 0.05, 0.8, 0.75);
      poly(ctx, [hx + 3.2, -0.75, hx + 6.1, -0.45, hx + 6.1, 0.45, hx + 3.2, 0.75], P.steel);                                // the nasal
      ell(ctx, hx, 0, 4.15, 4.05, P.steel);
      ring(ctx, hx, 0, 3.55, 3.45, st.lo, 0.5);                             // the brow band
      seg(ctx, hx - 0.2, -3.5, hx - 0.2, 3.5, st.lo, 0.9, 0.8); if (SHINE) seg(ctx, hx - 0.2, -3.5, hx - 0.2, 3.5, st.hi, 0.25, 0.8);
      band(ctx, hx - 3.7, 0, hx + 3.5, 0, P.trim, 1.3);                     // the crest
      if (SHINE) seg(ctx, hx - 3.3, up * 0.28, hx + 3.2, up * 0.28, tr.hi, 0.35, 0.9);
      for (const q of [[2.6, 2.3], [2.6, -2.3], [-2.6, 2.3], [-2.6, -2.3]]) dot(ctx, hx + q[0], q[1], 0.32, st.deep);
      glint(ctx, hx, 0, 4);
    },
    coif: function (ctx, S, k, P, hx, walk, wob, U, M, O) {
      if (!U) return;
      const st = tones(P.steelD);
      castSh(ctx, hx, 0, 4.4, 4.3, 1.2);
      ell(ctx, hx - 0.6, 0, 4.9, 4.9, P.steelD);                            // the mail falls to the shoulders
      ell(ctx, hx, 0, 4.3, 4.2, P.steelD);
      dashes(ctx, hx, 0, 3.5, 3.4, st.deep, 0.4, 0.05, 0.8, 0.7); dashes(ctx, hx, 0, 2.5, 2.4, st.deep, 0.4, 0.05, 0.8, 0.6); dashes(ctx, hx - 0.6, 0, 4.5, 4.5, st.deep, 0.36, 0.05, 0.8, 0.6);
      ctx.beginPath(); ctx.ellipse(hx + 2.3, 0, 2.1, 2.9, 0, 0, TAU); ctx.fillStyle = SHADE + '0.55)'; ctx.fill();
      ell(ctx, hx + 2.6, 0, 1.6, 2.4, P.skin); ell(ctx, hx + 3.9, 0, 0.7, 0.6, P.skin);
      glint(ctx, hx - 0.6, 0, 3.4, 0.4);
    },
    hood: function (ctx, S, k, P, hx, walk, wob, U, M, O) {
      const cl = tones(P.clothD), mask = k.head === 'mask';
      if (U) {
      ctx.beginPath();                                                      // the mantle over the shoulders
      for (let i = 0; i <= 14; i++) { const a = i * TAU / 14, rr = i % 2 ? 1 : 0.9, px = -0.5 + Math.cos(a) * 4.9 * rr, py = Math.sin(a) * 7.7 * rr; if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py); }
      ctx.closePath(); FS(ctx, P.cloth);
      dashes(ctx, -0.5, 0, 3.8, 6.3, tones(P.cloth).deep, 0.28, 0.4, 0.85, 0.5);
      castSh(ctx, hx, 0, 4.5, 4.4, 1.2);
      }
      if (M) {                                                              // the hood and its tail sway: painted
      ctx.beginPath(); ctx.arc(hx, 0, 4.5, -2.2, 2.2); ctx.quadraticCurveTo(hx - 5.2, 2.3, hx - 8, walk * 0.9); ctx.quadraticCurveTo(hx - 5.2, -2.3, hx + 4.5 * Math.cos(-2.2), 4.5 * Math.sin(-2.2)); ctx.closePath();
      FS(ctx, P.clothD);
      // folds run back to the point
      curve(ctx, hx + 1.4, -3.2, hx - 3.2, -2.6, hx - 7.2, walk * 0.9 - 0.3, cl.deep, 0.45, 0.7); curve(ctx, hx + 1.4, 3.2, hx - 3.2, 2.6, hx - 7.2, walk * 0.9 + 0.3, cl.deep, 0.45, 0.7);
      if (SHINE) curve(ctx, hx + 2.4, 0, hx - 2, sun()[1] * 1.2, hx - 6.4, walk * 0.8, cl.hi, 0.6, 0.55);
      }
      if (!O) return;
      // the opening, and the face in its shade
      ctx.beginPath(); ctx.ellipse(hx + 2.5, 0, 2.05, 2.95, 0, 0, TAU); ctx.fillStyle = mask ? '#14121a' : mix(P.skin, '#1a1024', 0.72); ctx.fill();
      ring(ctx, hx + 2.5, 0, 2.05, 2.95, cl.hi, 0.5, 1.2, TAU - 1.2);
      if (mask) { ctx.fillStyle = P.trim; ctx.beginPath(); ctx.arc(hx + 3.2, -1.1, 0.45, 0, TAU); ctx.arc(hx + 3.2, 1.1, 0.45, 0, TAU); ctx.fill(); }
      else { ell(ctx, hx + 3.15, 0, 1.2, 2.0, P.skin); ctx.beginPath(); ctx.ellipse(hx + 2.5, 0, 1.25, 2.3, 0, 0, TAU); ctx.fillStyle = SHADE + '0.4)'; ctx.fill(); }
    },
    hat: function (ctx, S, k, P, hx, walk, wob, U, M, O) {
      const cl = tones(P.cloth), cd = tones(P.clothD), tr = tones(P.trim);
      if (U) {
      castSh(ctx, hx, 0, 6.4, 6.4, 1.5);
      SV(ctx); ctx.translate(hx, 0); ctx.scale(6.6, 6.6);                   // a wide brim, a little out of true
      ctx.beginPath();
      for (let i = 0; i <= 24; i++) { const a = i * TAU / 24, rr = 0.985 + Math.sin(a * 3 + 1) * 0.04 + Math.sin(a * 5 + 1.3) * 0.022; if (i) ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); else ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); }
      ctx.closePath(); sunv(); ctx.rotate(LA); ctx.fillStyle = dome(ctx, P.clothD); ctx.fill(); ctx.rotate(-LA); ctx.strokeStyle = cd.out; ctx.lineWidth = 0.09; ctx.stroke();
      RS(ctx); ctx.strokeStyle = OUT; ctx.lineWidth = PW;
      rim(ctx, hx, 0, 6.0, 6.0, cd.hi, 0.5, 1.0, 0.6);
      dashes(ctx, hx, 0, 5.5, 5.5, P.trim, 0.3, 0.5, 1.2, 0.75);            // stitching round the edge
      ring(ctx, hx - 0.3, 0, 4.0, 4.0, SHADE + '0.42)', 1.0);
      ell(ctx, hx - 0.4, 0, 3.7, 3.7, P.cloth);                             // the crown
      ctx.beginPath(); ctx.arc(hx - 0.4, 0, 3.6, 0, TAU); ctx.strokeStyle = tr.out; ctx.lineWidth = 1.5; ctx.stroke(); ctx.strokeStyle = P.trim; ctx.lineWidth = 0.95; ctx.stroke(); ctx.strokeStyle = OUT; ctx.lineWidth = PW;   // the band
      rim(ctx, hx - 0.4, 0, 3.6, 3.6, tr.hi, 0.35, 0.9, 0.9);
      poly(ctx, [hx + 2.7, -0.95, hx + 4.2, -0.95, hx + 4.2, 0.95, hx + 2.7, 0.95], P.trim);                                 // its buckle
      }
      if (!M) return;
      // the point droops back
      ctx.beginPath(); ctx.moveTo(hx + 1.5, -2.4); ctx.quadraticCurveTo(hx - 4, -1.6 + wob * 0.4, hx - 8.8, 2.4 + wob); ctx.quadraticCurveTo(hx - 3, 2.9 + wob * 0.4, hx + 1.5, 2.4); ctx.closePath();
      FS(ctx, P.cloth);
      curve(ctx, hx + 0.6, -0.4, hx - 3.4, 0.1 + wob * 0.4, hx - 8.2, 2.3 + wob, cl.hi, 0.55, 0.6);
      curve(ctx, hx - 1.2, 2.3, hx - 2.2, 0.6, hx - 2.6, -1.2, cl.deep, 0.4, 0.55); curve(ctx, hx - 4, 2.4 + wob * 0.5, hx - 4.6, 1.2, hx - 4.9, wob * 0.3, cl.deep, 0.4, 0.5);
    },
    bald: function (ctx, S, k, P, hx, walk, wob, U, M, O) {
      if (!U) return;
      castSh(ctx, hx, 0, 4.1, 4, 1.2);
      scalp(ctx, P, hx, !k.ears);
      if (k.paint) { seg(ctx, hx - 3.3, 0, hx + 3.2, 0, k.paint, 1.1, 0.85); seg(ctx, hx + 1.4, -2.9, hx + 2.6, -1.2, k.paint, 0.7, 0.85); seg(ctx, hx + 1.4, 2.9, hx + 2.6, 1.2, k.paint, 0.7, 0.85); }
      else curve(ctx, hx - 2.6, -1.6, hx - 1, -2.4, hx + 0.6, -1.9, tones(P.skin).lo, 0.35, 0.7);
      glint(ctx, hx, 0, 3.6, 0.3);
    },
    tonsure: function (ctx, S, k, P, hx, walk, wob, U, M, O) {
      if (!U) return;
      const hr = tones(P.hair);
      castSh(ctx, hx, 0, 4.1, 4, 1.2);
      scalp(ctx, P, hx, true);
      ctx.beginPath(); ctx.arc(hx - 0.2, 0, 3.15, 0.75, TAU - 0.75); ctx.strokeStyle = hr.out; ctx.lineWidth = 2.1; ctx.stroke(); ctx.strokeStyle = P.hair; ctx.lineWidth = 1.5; ctx.stroke(); ctx.strokeStyle = OUT; ctx.lineWidth = PW;
      ctx.beginPath(); ctx.arc(hx - 0.2, 0, 3.3, 1.2, TAU - 1.2); ctx.setLineDash([0.4, 0.9]); ctx.strokeStyle = hr.hi; ctx.lineWidth = 0.3; ctx.globalAlpha = BASEA * 0.6; ctx.stroke(); ctx.setLineDash([]); ctx.globalAlpha = BASEA; ctx.strokeStyle = OUT; ctx.lineWidth = PW;
      glint(ctx, hx - 0.4, 0, 2.2, 0.35);
    },
  };
  HEAD2.mask = HEAD2.hood;
  // ---------------- torsos ----------------
  const TORSO2 = {
    tunic: function (ctx, S, k, P) {
      const cl = tones(P.cloth);
      ell(ctx, 0, 0, 5.2, 8.9, P.cloth);
      seg(ctx, -4.5, -5.3, -4.5, 5.3, P.leatherD, 1.3); dot(ctx, -4.5, 0, 0.55, P.trim);                                     // the belt and its buckle, at the back
      curve(ctx, -3.6, -5.6, -1.6, -1, -1, 5.8, tones(P.leather).out, 1.5); curve(ctx, -3.6, -5.6, -1.6, -1, -1, 5.8, P.leather, 0.9);   // the sword strap
      for (const s of [-1, 1]) {
        ell(ctx, 0.2, s * 7.4, 2.75, 2.65, P.clothL);                       // the sleeve heads
        ctx.beginPath(); ctx.arc(0.2, s * 7.4, 2.7, s > 0 ? -2.5 : 0.64, s > 0 ? -0.64 : 2.5); ctx.strokeStyle = cl.deep; ctx.lineWidth = 0.45; ctx.stroke(); ctx.strokeStyle = OUT; ctx.lineWidth = PW;
        curve(ctx, -0.9, s * 6.2, 0.2, s * 7.6, -0.6, s * 9.2, cl.lo, 0.4, 0.7);
      }
    },
    mail: function (ctx, S, k, P) {
      const st = tones(P.steelD);
      ell(ctx, 0, 0, 5.4, 9.1, P.steelD);                                   // the hauberk
      dashes(ctx, 0, 0, 4.85, 8.5, st.deep, 0.4, 0.05, 0.8, 0.75); dashes(ctx, 0, 0, 4.2, 7.7, st.deep, 0.4, 0.05, 0.8, 0.6);
      ell(ctx, 0.1, 0, 4.7, 6.3, P.cloth);                                  // the surcoat over it
      ring(ctx, 0.1, 0, 4.05, 5.65, P.trim, 0.5);
      band(ctx, -3.8, 0, 4.3, 0, P.trim, 1.3);
      for (const s of [-1, 1]) {
        castSh(ctx, 0.2, s * 7.7, 2.9, 2.7, 0.7, 0.24);
        ell(ctx, 0.2, s * 7.7, 3.0, 2.8, P.steel);                          // the shoulder plates
        ring(ctx, 0.2, s * 7.7, 2.0, 1.85, tones(P.steel).lo, 0.4);
        ctx.beginPath(); ctx.arc(0.2, s * 7.7, 2.75, s > 0 ? -2.6 : 0.54, s > 0 ? -0.54 : 2.6); ctx.strokeStyle = P.trim; ctx.lineWidth = 0.55; ctx.stroke(); ctx.strokeStyle = OUT; ctx.lineWidth = PW;
        dot(ctx, 0.2, s * 7.7, 0.4, tones(P.steel).deep);
        glint(ctx, 0.2, s * 7.7, 2.6);
      }
    },
    leather: function (ctx, S, k, P) {
      const le = tones(P.leather), ld = tones(P.leatherD), fur = k.armor === 'fur';
      ell(ctx, 0, 0, 5.2, 8.9, P.cloth);                                    // the shirt
      ell(ctx, -0.2, 0, 4.0, 5.6, P.leather);                               // the jerkin
      dashes(ctx, -0.2, 0, 3.4, 4.9, le.hi, 0.26, 0.4, 0.8, 0.55);          // its stitching
      curve(ctx, 3.7, -4.7, 0.6, -0.4, -3.7, 4.9, ld.out, 2.1); curve(ctx, 3.7, -4.7, 0.6, -0.4, -3.7, 4.9, P.leatherD, 1.4);   // the strap
      curve(ctx, 3.5, -4.6, 0.5, -0.5, -3.6, 4.6, ld.hi, 0.3, 0.5);
      if (fur) { ctx.beginPath(); for (let i = 0; i <= 12; i++) { const a = Math.PI * 0.5 + i * Math.PI / 12, rr = i % 2 ? 6.5 : 5; ctx.lineTo(Math.cos(a) * rr * 0.75, Math.sin(a) * rr * 1.5); } ctx.closePath(); FS(ctx, P.trim); curve(ctx, -3.2, -5, -4.4, 0, -3.2, 5, tones(P.trim).lo, 0.5, 0.7); }
      else for (const s of [-1, 1]) {
        castSh(ctx, 0.2, s * 7.4, 2.6, 2.4, 0.6, 0.22);
        ell(ctx, 0.2, s * 7.4, 2.75, 2.55, P.leatherD);                     // the shoulder pads
        dashes(ctx, 0.2, s * 7.4, 2.0, 1.85, ld.hi, 0.24, 0.35, 0.75, 0.6);
        dot(ctx, 0.2, s * 7.4, 0.45, P.trim);
      }
    },
    robe: function (ctx, S, k, P) {
      const cl = tones(P.cloth), tr = tones(P.trim);
      ell(ctx, 0, 0, 5.5, 9.0, P.cloth);
      ctx.beginPath(); ctx.arc(0.8, 0, 5.4, 0, TAU); ctx.strokeStyle = tr.out; ctx.lineWidth = 1.8; ctx.stroke(); ctx.strokeStyle = P.trim; ctx.lineWidth = 1.15; ctx.stroke(); ctx.strokeStyle = OUT; ctx.lineWidth = PW;   // the yoke
      for (const s of [-1, 1]) {
        ell(ctx, 0.3, s * 7.3, 2.75, 2.75, P.clothL);
        curve(ctx, -1.6, s * 6.4, 0.4, s * 7.2, -0.8, s * 9.4, cl.lo, 0.45, 0.75); curve(ctx, 0.8, s * 5.6, 1.9, s * 7.2, 0.9, s * 9.2, cl.lo, 0.4, 0.6);
      }
    },
    bare: function (ctx, S, k, P) {
      const sk = tones(P.skin), ld = tones(P.leatherD), sash = k.armor === 'sash';
      ell(ctx, 0, 0, 5.3, 9, P.skin);
      curve(ctx, -4.2, 0, -1, 0, 1.5, 0, sk.lo, 0.5, 0.6);                                                                   // the spine
      for (const s of [-1, 1]) { curve(ctx, -3.4, s * 1.6, -1.2, s * 4.2, -3, s * 6.2, sk.lo, 0.5, 0.55); ell(ctx, 0.3, s * 7.5, 3.0, 2.8, P.skin); }   // shoulder blades, shoulders
      if (sash) { ctx.beginPath(); ctx.ellipse(0, 0, 5.3, 9, 0, -0.5, Math.PI - 0.5); ctx.closePath(); FS(ctx, P.cloth); seg(ctx, -3.6, -3, 3.6, 3, P.trim, 1.1); return; }
      for (const s of [-1, 1]) { curve(ctx, 3.9, s * -5.1, 0, 0, -3.9, s * 5.1, ld.out, 2.2); curve(ctx, 3.9, s * -5.1, 0, 0, -3.9, s * 5.1, P.leatherD, 1.5); }
      ell(ctx, -3.3, 0, 1.2, 1.2, P.steelD);
      castSh(ctx, 0.3, -7.5, 3.1, 2.9, 0.6, 0.22); ell(ctx, 0.3, -7.6, 3.2, 3.0, P.leather);                                 // one shoulder under hide
      dashes(ctx, 0.3, -7.6, 2.4, 2.2, tones(P.leather).hi, 0.26, 0.4, 0.8, 0.6); for (const q of [[-1.2, -8.4], [1.6, -8.2], [0.3, -6.2]]) dot(ctx, q[0], q[1], 0.42, P.steelD);
      if (k.paint) { seg(ctx, 0.5, 8.4, 2.5, 6.2, k.paint, 1, 0.85); seg(ctx, -1.4, 8.6, 0.4, 6.2, k.paint, 0.8, 0.85); }
    },
  };
  TORSO2.fur = TORSO2.leather; TORSO2.sash = TORSO2.bare;
  // a sleeveless jerkin of rough hide over a strongman's bare shoulders, and a wide belt (the Rock Lobber's)
  function JERKIN(ctx, S, k, P) {
    const sk = tones(P.skin), cl = tones(P.cloth), lt = tones(P.leatherD);
    ell(ctx, 0, 0, 5.5, 9.3, P.skin);                                       // the back and the great slope of the shoulders
    for (const s of [-1, 1]) {
      ell(ctx, 0.5, s * 7.7, 3.3, 3.0, P.skin);                             // shoulders, round with muscle
      curve(ctx, -1.6, s * 6.3, 0.6, s * 8.9, 2.6, s * 7.4, sk.lo, 0.5, 0.6);
      dot(ctx, -0.2, s * 7.3, 0.9, sk.hi);
    }
    ctx.beginPath(); ctx.moveTo(4.2, -4.8); ctx.quadraticCurveTo(5.4, 0, 4.2, 4.8); ctx.quadraticCurveTo(0.2, 6.4, -4.6, 5.6);   // the jerkin: cut away at the shoulders
    ctx.quadraticCurveTo(-6.0, 0, -4.6, -5.6); ctx.quadraticCurveTo(0.2, -6.4, 4.2, -4.8); ctx.closePath(); FS(ctx, P.cloth);
    for (const s of [-1, 1]) curve(ctx, 3.6, s * 4.6, 0.6, s * 6.0, -3.8, s * 5.3, cl.hi, 0.45, 0.6);          // its rough edges at the armholes
    curve(ctx, -2.2, -3.6, -3.4, 0, -2.2, 3.6, cl.lo, 0.5, 0.6); curve(ctx, 1.8, -3.9, 0.8, 0, 1.8, 3.9, cl.lo, 0.4, 0.5);     // the seams of the hide
    dashes(ctx, -0.2, 0, 3.6, 4.6, cl.deep, 0.28, 0.4, 0.9, 0.5);
    ell(ctx, 3.9, 0, 1.3, 2.2, P.skin);                                       // the open neck
    // the wide belt shows round the small of his back
    ctx.beginPath(); ctx.ellipse(0.2, 0, 5.0, 8.2, 0, Math.PI - 0.62, Math.PI + 0.62); ctx.strokeStyle = lt.out; ctx.lineWidth = 2.2; ctx.stroke(); ctx.strokeStyle = P.leatherD; ctx.lineWidth = 1.5; ctx.stroke(); ctx.strokeStyle = OUT; ctx.lineWidth = PW;
  }
  function quiver2(ctx, S, k) {
    const P = S.P, le = tones(P.leatherD), up = side();
    SV(ctx); ctx.translate(-2.6, 3.6); RT(ctx, 0.55);
    castSh(ctx, -0.6, 0, 4.2, 1.8, 0.8, 0.24);
    for (let i = -1; i <= 1; i++) {                                          // the arrows: shaft, then fletching
      seg(ctx, -4.4, i * 0.95, -7.2, i * 1.3, P.wood, 0.45);
      poly(ctx, [-6.2, i * 1.18, -8.4, i * 1.45 - 0.65, -8.0, i * 1.42, -8.4, i * 1.45 + 0.65], i ? P.trim : S.T('#f4efe2'), true);
    }
    ctx.beginPath(); ctx.moveTo(-4.7, -1.7); ctx.lineTo(3.4, -1.35); ctx.quadraticCurveTo(4.2, 0, 3.4, 1.35); ctx.lineTo(-4.7, 1.7); ctx.closePath(); FS(ctx, P.leatherD);
    seg(ctx, -4.4, -1.65, -4.4, 1.65, P.trim, 0.55); seg(ctx, -1, -1.5, -1, 1.5, le.deep, 0.4, 0.7); seg(ctx, 1.6, -1.4, 1.6, 1.4, le.deep, 0.4, 0.7);
    seg(ctx, -4, up, 3, up * 0.9, le.hi, 0.3, 0.6);
    RS(ctx);
  }

  // ---------------- an arm with an elbow in it ----------------
  function arm(ctx, S, k, sh, h, s, sleeve) {
    const P = S.P, a = k.armor;
    if (a === 'bone') { limb(ctx, sh[0], sh[1], h[0], h[1], a === 'bone' ? 1.6 : 3.1, sleeve); return; }
    const dx = h[0] - sh[0], dy = h[1] - sh[1], d = Math.hypot(dx, dy) || 0.01, bend = Math.max(0, Math.min(1.7, (11 - d) * 0.24));
    const ex = sh[0] + dx * 0.5 - dy / d * bend * s, ey = sh[1] + dy * 0.5 + dx / d * bend * s;
    const at = function (f) { return [ex + (h[0] - ex) * f, ey + (h[1] - ey) * f]; };
    const robe = !a || a === 'robe';
    if (k.jerkin) {                                                          // a strongman's bare arm: thick, the forearm wrapped in cloth strips
      const br = k.brawn || 1, w0 = at(0.4), w1 = at(0.86), wr = tones(P.trim);
      limb(ctx, sh[0], sh[1], ex, ey, 3.3 * br, P.skin); limb(ctx, ex, ey, h[0], h[1], 2.9 * br, P.skin);
      limb(ctx, w0[0], w0[1], w1[0], w1[1], 3.0 * br, P.trim);
      ctx.beginPath(); for (const f of [0.22, 0.5, 0.78]) { const p = [w0[0] + (w1[0] - w0[0]) * f, w0[1] + (w1[1] - w0[1]) * f], q = 1.5 * br; ctx.moveTo(p[0] - dy / d * q + dx / d * 0.5, p[1] + dx / d * q + dy / d * 0.5); ctx.lineTo(p[0] + dy / d * q - dx / d * 0.5, p[1] - dx / d * q - dy / d * 0.5); }
      ctx.strokeStyle = wr.deep; ctx.lineWidth = 0.35; ctx.globalAlpha = BASEA * 0.6; ctx.stroke(); ctx.globalAlpha = BASEA; ctx.strokeStyle = OUT; ctx.lineWidth = PW;
      return;
    }
    limb(ctx, sh[0], sh[1], ex, ey, robe ? 3.5 : 3.2, sleeve);
    if (robe) {                                                              // a wide sleeve, trimmed at the cuff
      const c0 = at(0.84), c1 = at(0.72);
      limb(ctx, ex, ey, c0[0], c0[1], 4.0, sleeve); limb(ctx, c1[0], c1[1], c0[0], c0[1], 3.9, P.trim);
      return;
    }
    limb(ctx, ex, ey, h[0], h[1], 2.9, sleeve);
    const b0 = at(0.42), b1 = at(0.84);
    if (a === 'mail') limb(ctx, b0[0], b0[1], b1[0], b1[1], 3.0, P.steel);                       // a vambrace
    else if (a === 'plate') { limb(ctx, b0[0], b0[1], b1[0], b1[1], 3.1, P.steelD); ell(ctx, ex, ey, 1.9, 1.9, P.steel); }
    else if (a === 'leather' || a === 'fur' || a === 'tunic') limb(ctx, b0[0], b0[1], b1[0], b1[1], 3.0, a === 'tunic' ? P.leather : P.leatherD);   // a bracer
    else { const w0 = at(0.64); limb(ctx, w0[0], w0[1], b1[0], b1[1], 2.9, P.leatherD); }                                     // bare: a wrist wrap
  }

  // ---------------- blades, hafts and shields ----------------
  function blade(ctx, P, len, w, curve2) {
    const st = tones(P.steel), sd = side(), up = sd < 0 ? -1 : 1, lit = Math.abs(sd), le = tones(P.leatherD);
    const edge = function () {
      ctx.beginPath(); ctx.moveTo(1.4, -w);
      if (curve2) { ctx.quadraticCurveTo(len * 0.6, -w - curve2, len, -curve2 * 1.6); ctx.quadraticCurveTo(len * 0.6, w * 0.4 - curve2 * 0.4, 1.4, w); }
      else { ctx.lineTo(len - 3.2, -w * 0.8); ctx.lineTo(len, 0); ctx.lineTo(len - 3.2, w * 0.8); ctx.lineTo(1.4, w); }
      ctx.closePath();
    };
    limb(ctx, -2.5, 0, 0.9, 0, 1.35, P.leatherD);                            // the grip and its binding
    for (const gx of [-1.7, -0.9, -0.1]) seg(ctx, gx, -0.6, gx + 0.3, 0.6, le.hi, 0.25, 0.7);
    edge(); ctx.fillStyle = P.steel; ctx.fill();
    if (!curve2) {
      ctx.beginPath(); ctx.moveTo(1.4, 0); ctx.lineTo(1.4, up * w); ctx.lineTo(len - 3.2, up * w * 0.8); ctx.lineTo(len, 0); ctx.closePath(); bevel(ctx, st.hi, lit);                      // the bevel that takes the sun
      ctx.beginPath(); ctx.moveTo(1.4, 0); ctx.lineTo(1.4, -up * w); ctx.lineTo(len - 3.2, -up * w * 0.8); ctx.lineTo(len, 0); ctx.closePath(); bevel(ctx, st.lo, 0.75 * lit);
      seg(ctx, 2.2, 0, len * 0.6, 0, st.deep, 0.34, 0.8);                    // the fuller
    } else { ctx.beginPath(); ctx.moveTo(1.6, -w * 0.7); ctx.quadraticCurveTo(len * 0.6, -w * 0.7 - curve2, len - 0.6, -curve2 * 1.55); ctx.strokeStyle = st.hi; ctx.lineWidth = 0.35; ctx.stroke(); }
    edge(); ctx.strokeStyle = st.out; ctx.lineWidth = 0.5; ctx.stroke(); ctx.strokeStyle = OUT; ctx.lineWidth = PW;
    poly(ctx, [0.55, -w - 2.0, 1.25, -w - 2.2, 2.0, -w - 1.4, 2.0, w + 1.4, 1.25, w + 2.2, 0.55, w + 2.0], P.trim);          // the cross
    ell(ctx, -2.9, 0, 1.15, 1.15, P.trim);                                   // the pommel
  }
  const WEAPON2 = {
    mace: function (ctx, S, k, P) {
      limb(ctx, -2.6, 0, 8.6, 0, 1.4, P.wood); limb(ctx, -2.4, 0, 0.6, 0, 1.5, P.leatherD); seg(ctx, 6.6, -0.75, 6.6, 0.75, P.steelD, 0.7);
      for (let i = 0; i < 6; i++) { const a = i * TAU / 6 + 0.3, c = Math.cos(a), s = Math.sin(a); poly(ctx, [10 + c * 1.5 - s * 0.75, s * 1.5 + c * 0.75, 10 + c * 3.5, s * 3.5, 10 + c * 1.5 + s * 0.75, s * 1.5 - c * 0.75], P.steelD); }
      ell(ctx, 10, 0, 2.2, 2.2, P.steel); glint(ctx, 10, 0, 2.1);
      dot(ctx, 10, 0, 0.45, tones(P.steel).deep);
    },
    hammer: function (ctx, S, k, P) {
      const st = tones(P.steel);
      limb(ctx, -3.2, 0, 10.6, 0, 1.5, P.wood); limb(ctx, -3, 0, 0.8, 0, 1.6, P.leatherD);
      castSh(ctx, 10.5, 0, 2.4, 3.6, 0.7, 0.22);
      ctx.beginPath(); ctx.moveTo(8.2, -3.7); ctx.lineTo(12.8, -3.7); ctx.lineTo(12.4, -2.4); ctx.lineTo(12.4, 2.4); ctx.lineTo(12.8, 3.7); ctx.lineTo(8.2, 3.7); ctx.lineTo(8.6, 2.4); ctx.lineTo(8.6, -2.4); ctx.closePath(); FS(ctx, P.steel);
      seg(ctx, 8.5, -2.5, 12.5, -2.5, st.lo, 0.4); seg(ctx, 8.5, 2.5, 12.5, 2.5, st.lo, 0.4);
      band(ctx, 10.5, -2.2, 10.5, 2.2, P.trim, 0.9);
      glint(ctx, 10.5, 0, 2.2, 0.55);
    },
    staff: function (ctx, S, k, P) {
      const tr = tones(P.trim);
      limb(ctx, -7.6, 0, 9.6, 0, 1.35, P.wood);
      ell(ctx, -7.7, 0, 0.95, 0.95, P.steelD);                               // the shod foot
      for (const gx of [-1.2, 0.2, 1.6]) seg(ctx, gx, -0.72, gx + 0.3, 0.72, P.leatherD, 0.6);                               // the grip
      band(ctx, 7.6, -0.75, 7.6, 0.75, P.trim, 0.6);
      ctx.beginPath(); ctx.arc(10.1, 0, 2.05, 0.95, TAU - 0.95); ctx.strokeStyle = tr.out; ctx.lineWidth = 1.7; ctx.stroke(); ctx.strokeStyle = P.trim; ctx.lineWidth = 1.05; ctx.stroke();   // the cradle
      ctx.strokeStyle = OUT; ctx.lineWidth = PW;
    },
    spear: function (ctx, S, k, P) {
      const st = tones(P.steel), sd = side(), up = sd < 0 ? -1 : 1, e = 15.5;
      const leaf = function () { ctx.beginPath(); ctx.moveTo(e - 0.6, 0); ctx.quadraticCurveTo(e + 0.6, -1.9, e + 5, 0); ctx.quadraticCurveTo(e + 0.6, 1.9, e - 0.6, 0); ctx.closePath(); };
      limb(ctx, -8, 0, e, 0, 1.25, P.wood);
      for (const gx of [-0.6, 0.6, 1.8]) seg(ctx, gx, -0.66, gx + 0.25, 0.66, P.leatherD, 0.55);
      seg(ctx, e - 1.1, -0.85, e - 1.1, 0.85, P.steelD, 0.9);                // the socket
      leaf(); ctx.fillStyle = P.steel; ctx.fill();
      ctx.beginPath(); ctx.moveTo(e - 0.6, 0); ctx.quadraticCurveTo(e + 0.6, up * 1.9, e + 5, 0); ctx.closePath(); bevel(ctx, st.hi, Math.abs(sd));
      leaf(); ctx.strokeStyle = st.out; ctx.lineWidth = 0.5; ctx.stroke(); ctx.strokeStyle = OUT; ctx.lineWidth = PW;
      seg(ctx, e, 0, e + 4.2, 0, st.deep, 0.28, 0.7);
    },
  };
  function weapon(ctx, S, k, name) {
    const f = WEAPON2[name];
    if (f) f(ctx, S, k, S.P); else weapon0(ctx, S, k, name);
  }
  function bowLimb(ctx, P, flex, tip) {
    const w = tones(P.wood);
    ctx.beginPath(); ctx.moveTo(-2.2 * flex, -tip); ctx.quadraticCurveTo(3.4, 0, -2.2 * flex, tip);
    ctx.strokeStyle = w.out; ctx.lineWidth = 2.2; ctx.stroke(); ctx.strokeStyle = w.lo; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-2.2 * flex + 0.3, -tip + 0.4); ctx.quadraticCurveTo(3.7, 0, -2.2 * flex + 0.3, tip - 0.4); ctx.strokeStyle = P.wood; ctx.lineWidth = 0.9; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-2.2 * flex + 0.5, -tip + 1.2); ctx.quadraticCurveTo(3.9, 0, -2.2 * flex + 0.5, tip - 1.2); ctx.strokeStyle = w.hi; ctx.lineWidth = 0.3; ctx.globalAlpha = BASEA * 0.7; ctx.stroke(); ctx.globalAlpha = BASEA;
    ctx.beginPath(); ctx.moveTo(0.42, -1.7); ctx.quadraticCurveTo(0.62, 0, 0.42, 1.7); ctx.strokeStyle = tones(P.leatherD).out; ctx.lineWidth = 2.4; ctx.stroke(); ctx.strokeStyle = P.leatherD; ctx.lineWidth = 1.7; ctx.stroke();   // the grip
    ctx.strokeStyle = OUT; ctx.lineWidth = PW;
    dot(ctx, -2.2 * flex, -tip, 0.55, P.trim); dot(ctx, -2.2 * flex, tip, 0.55, P.trim);                                     // horn nocks
  }
  function shield(ctx, S, k, kind) {
    const P = S.P, st = tones(P.steel), sd = tones(P.steelD), l = sun();
    if (kind === 'round') {
      castSh(ctx, 0.2, 0.3, 3.3, 5.7, 1.2, 0.3);
      ell(ctx, 0.2, 0.3, 3.4, 5.8, P.wood);                                 // the boards
      for (const px of [-1.5, -0.3, 0.9, 2.1]) { const hh = 5.7 * Math.sqrt(Math.max(0, 1 - Math.pow((px - 0.2) / 3.4, 2))); seg(ctx, px, 0.3 - hh, px, 0.3 + hh, tones(P.wood).deep, 0.3, 0.6); }
      ring(ctx, 0.2, 0.3, 2.15, 3.7, tones(P.cloth).out, 1.45); ring(ctx, 0.2, 0.3, 2.15, 3.7, P.cloth, 1.0);               // a painted ring
      ring(ctx, 0.2, 0.3, 3.1, 5.5, P.steelD, 0.75); rim(ctx, 0.2, 0.3, 3.1, 5.5, st.hi, 0.4, 1.0, 0.85);                    // the iron rim
      ring(ctx, 0.2, 0.3, 3.45, 5.85, sd.out, 0.45);
      for (let i = 0; i < 6; i++) { const a = i * TAU / 6 + 0.5; dot(ctx, 0.2 + Math.cos(a) * 3.05, 0.3 + Math.sin(a) * 5.4, 0.3, sd.deep); }
      castSh(ctx, 0.5, 0.3, 1.5, 1.6, 0.4, 0.3);
      ell(ctx, 0.5, 0.3, 1.55, 1.65, P.steel); glint(ctx, 0.5, 0.3, 1.6);     // the boss
    } else if (kind === 'tower') {
      const body = function () { ctx.beginPath(); ctx.moveTo(1.7, -8.7); ctx.quadraticCurveTo(4.9, 0, 1.7, 8.7); ctx.lineTo(-1.9, 9.1); ctx.quadraticCurveTo(0.8, 0, -1.9, -9.1); ctx.closePath(); };
      ctx.save(); ctx.translate(-l[0] * 1.2, -l[1] * 1.2); body(); ctx.fillStyle = SHADE + '0.3)'; ctx.fill(); ctx.restore();
      body(); FS(ctx, P.cloth);
      curve(ctx, 0.2, -8.6, 3.0, 0, 0.2, 8.6, tones(P.cloth).deep, 0.35, 0.6);
      for (const sy of [-6.2, 6.2]) { curve(ctx, -1.1, sy * 1.02, 0.9, sy, 2.9, sy * 0.98, tones(P.trim).out, 1.4); curve(ctx, -1.1, sy * 1.02, 0.9, sy, 2.9, sy * 0.98, P.trim, 0.85); }
      ctx.beginPath(); ctx.moveTo(1.7, -8.7); ctx.quadraticCurveTo(4.9, 0, 1.7, 8.7); ctx.strokeStyle = sd.out; ctx.lineWidth = 1.9; ctx.stroke(); ctx.strokeStyle = P.steel; ctx.lineWidth = 1.25; ctx.stroke();
      ctx.beginPath(); ctx.moveTo(1.9, -8.2); ctx.quadraticCurveTo(5.0, 0, 1.9, 8.2); ctx.strokeStyle = st.hi; ctx.lineWidth = 0.3; ctx.stroke(); ctx.strokeStyle = OUT; ctx.lineWidth = PW;
      ell(ctx, 1.7, 0, 1.5, 1.5, P.trim); glint(ctx, 1.7, 0, 1.5, 0.6);
      for (const sy of [-4.4, -2.6, 2.6, 4.4]) dot(ctx, 2.6 - Math.abs(sy) * 0.1, sy, 0.3, sd.deep);
    } else {
      const body = function () { ctx.beginPath(); ctx.moveTo(2.3, -6.5); ctx.quadraticCurveTo(4.8, 0, 2.3, 6.9); ctx.lineTo(-0.8, 8.4); ctx.quadraticCurveTo(-3.3, 0.6, -2.0, -6.5); ctx.closePath(); };
      ctx.save(); ctx.translate(-l[0] * 1.2, -l[1] * 1.2); body(); ctx.fillStyle = SHADE + '0.3)'; ctx.fill(); ctx.restore();
      body(); FS(ctx, P.cloth);
      curve(ctx, 0.2, -6.4, 0.9, 0, 0.5, 7.4, tones(P.trim).out, 1.5); curve(ctx, 0.2, -6.4, 0.9, 0, 0.5, 7.4, P.trim, 0.95);                         // the device: a cross
      band(ctx, -2.2, -1.6, 3.3, -1.6, P.trim, 0.95);
      body(); ctx.strokeStyle = sd.out; ctx.lineWidth = 1.35; ctx.stroke(); ctx.strokeStyle = P.steelD; ctx.lineWidth = 0.8; ctx.stroke();
      ctx.beginPath(); ctx.moveTo(2.3, -6.5); ctx.quadraticCurveTo(4.8, 0, 2.3, 6.9); ctx.strokeStyle = P.steel; ctx.lineWidth = 0.9; ctx.stroke(); ctx.strokeStyle = OUT; ctx.lineWidth = PW;
      ell(ctx, 0.7, -1.6, 1.3, 1.3, P.steel); glint(ctx, 0.7, -1.6, 1.3);
    }
  }
  // folds in what hangs behind: a robe's skirt, a cloak
  function folds(ctx, col, walk, far, wide, trim) {
    const c = tones(col), sy = sun()[1];
    for (const f of [-0.62, -0.2, 0.24, 0.66]) curve(ctx, 0.5, f * wide * 0.8, -far * 0.5, f * wide * 0.95 + walk * 0.5, -far + 0.7, f * wide * 0.72 + walk * 1.1, c.deep, 0.5, 0.5);
    curve(ctx, 0.6, sy * wide * 0.4, -far * 0.5, sy * wide * 0.5 + walk * 0.5, -far + 1.4, sy * wide * 0.36 + walk, c.hi, 0.6, 0.4);
    if (trim) curve(ctx, -far + 1.3, -wide * 0.62 + walk, -far - 0.4, walk * 0.4, -far + 1.3, wide * 0.62 + walk, trim, 0.45, 0.8);
  }

  // ---------------- flame ----------------
  function flame(ctx, x, y, s, t, seed, cols) {
    const c = cols || ['#ff5a1e', '#ffa62a', '#fff0a0'];
    glow(ctx, x, y, 4.2 * s + Math.sin(t * 9 + seed) * 0.5, c[1], 0.3);
    ctx.fillStyle = c[0];
    for (let i = 0; i < 5; i++) {                                            // tongues lick out and back
      const a = seed + i * TAU / 5 + Math.sin(t * 3.1 + i * 1.7 + seed) * 0.5, len = (2.6 + Math.sin(t * 11 + i * 2.3 + seed) * 0.9) * s, w = 1.25 * s;
      const cx = Math.cos(a), sy = Math.sin(a);
      ctx.beginPath(); ctx.moveTo(x - sy * w, y + cx * w); ctx.quadraticCurveTo(x + cx * len * 0.7 - sy * w * 0.6, y + sy * len * 0.7 + cx * w * 0.6, x + cx * len, y + sy * len); ctx.quadraticCurveTo(x + cx * len * 0.7 + sy * w * 0.6, y + sy * len * 0.7 - cx * w * 0.6, x + sy * w, y - cx * w); ctx.closePath();
      ctx.fill();
    }
    ctx.beginPath(); ctx.arc(x, y, 1.75 * s, 0, TAU); ctx.fill();
    const a2 = t * 7.3 + seed;
    ctx.fillStyle = c[1]; ctx.beginPath(); ctx.arc(x + Math.sin(a2) * 0.3 * s, y + Math.cos(a2 * 1.3) * 0.3 * s, 1.3 * s, 0, TAU); ctx.fill();
    ctx.fillStyle = c[2]; ctx.beginPath(); ctx.arc(x + Math.sin(a2 * 1.4) * 0.25 * s, y + Math.cos(a2) * 0.25 * s, 0.75 * s, 0, TAU); ctx.fill();
  }

  // ---------------- a beast on four legs (an elephant keeps its old shapes) ----------------
  function qold(o) { return !!(o.trunk || o.flap); }
  function paw2(ctx, p, col) {
    const d = tones(col).deep;
    ell(ctx, 0, 0, 2.4 * p, 1.65 * p, col);
    seg(ctx, 1.1 * p, -0.5 * p, 2.1 * p, -0.5 * p, d, 0.25, 0.8); seg(ctx, 1.1 * p, 0.5 * p, 2.1 * p, 0.5 * p, d, 0.25, 0.8);
  }
  // ---- a wild boar (user, 2026-12-22: it read as a bear): a wedge, all shoulder, the rump slight; a mane of bristles down
  // the spine; a long snout ending in a flat disc, small pointed ears, tusks curling out of the jaw; small trotters
  const HOOF = '#2a2018';
  function hoof2(ctx, p, col) {
    ell(ctx, 0.4 * p, 0, 1.25 * p, 0.95 * p, col);
    seg(ctx, 0.5 * p, 0, 1.6 * p, 0, tones(col).hi, 0.3, 0.7);
  }
  function pigBody(ctx, S, o) {
    const P = S.P, L = o.len, W = o.wid, fur = P.cloth, fu = tones(fur), l = sun();
    ctx.beginPath(); ctx.moveTo(L * 1.02, 0);
    ctx.bezierCurveTo(L * 1.02, -W * 1.22, L * 0.38, -W * 1.24, -L * 0.18, -W * 0.98);
    ctx.bezierCurveTo(-L * 0.62, -W * 0.8, -L * 1.0, -W * 0.74, -L * 1.0, 0);
    ctx.bezierCurveTo(-L * 1.0, W * 0.74, -L * 0.62, W * 0.8, -L * 0.18, W * 0.98);
    ctx.bezierCurveTo(L * 0.38, W * 1.24, L * 1.02, W * 1.22, L * 1.02, 0);
    ctx.closePath(); FS(ctx, fur);
    ctx.globalAlpha = BASEA * 0.55; ctx.beginPath(); ctx.ellipse(L * 0.12, 0, L * 0.86, W * 0.5, 0, 0, TAU); ctx.fillStyle = P.clothD; ctx.fill(); ctx.globalAlpha = BASEA;      // the dark stripe of the back
    for (let i = 0; i < 9; i++) {                           // a grizzled coat: short pale hairs on the flanks
      const x = L * (0.7 - i * 0.17), s = i % 2 ? 1 : -1, y = s * W * (0.62 + ((i * 37) % 5) * 0.04);
      seg(ctx, x, y, x - 1.3, y + s * 0.35, fu.hi, 0.35, 0.45);
    }
    curve(ctx, L * 0.8, l[1] * W * 0.7, 0, l[1] * W * 0.72, -L * 0.8, l[1] * W * 0.52, fu.hi, 0.6, 0.45);
    curve(ctx, L * 0.8, -l[1] * W * 0.86, 0, -l[1] * W * 0.8, -L * 0.82, -l[1] * W * 0.64, fu.deep, 0.7, 0.4);
  }
  // the mane: coarse bristles standing up along the spine, longest over the shoulders
  function pigMane(ctx, S, o) {
    const L = o.len, x0 = L * 1.08, x1 = -L * 0.5, n = 17, mane = mix(S.P.clothD, '#120c0a', 0.45);
    const pts = [x0 + 0.4, 0];
    for (const s of [-1, 1]) for (let j = 0; j <= n; j++) {
      const i = s < 0 ? j : n - j, q = i / n, x = x0 + (x1 - x0) * q;
      const h = 0.35 + 1.55 * Math.sin(Math.min(1, q * 1.7) * Math.PI * 0.5) * (1 - q * 0.6);
      pts.push(x - (i % 2 ? 0.7 : 0), s * h * (i % 2 ? 1 : 0.6));
    }
    pts.push(x1 - 0.8, 0);
    poly(ctx, pts, mane);
  }
  function pigHead(ctx, S, o, bite, st) {
    const P = S.P, fur = P.cloth, dark = P.clothD, hs = o.head, fu = tones(fur);
    const U = st === 0 || st === 1, M = st === 0 || st === 2, O = st === 0 || st === 3;
    if (U) castSh(ctx, 1.6 * hs, 0, 4.6 * hs, 3.2 * hs, 0.9, 0.24);
    if (M) {                                                // the lower jaw, seen as it drops
      const g = 1.5 + bite * 0.7;
      ctx.beginPath(); ctx.moveTo(0.6 * hs, -2.2 * hs); ctx.lineTo(5.4 * hs, -g * hs * 0.8); ctx.quadraticCurveTo(6.1 * hs, 0, 5.4 * hs, g * hs * 0.8); ctx.lineTo(0.6 * hs, 2.2 * hs); ctx.closePath(); FS(ctx, P.clothL);
    }
    if (!O) return;
    for (const s of [-1, 1]) {                              // small ears, pricked and pointed back
      poly(ctx, [-0.2 * hs, s * 2.5 * hs, -3.6 * hs, s * 4.9 * hs, -2.6 * hs, s * 1.4 * hs], dark);
      seg(ctx, -0.9 * hs, s * 2.5 * hs, -3 * hs, s * 4 * hs, tones(dark).hi, 0.35, 0.5);
    }
    ctx.beginPath(); ctx.moveTo(-2.9 * hs, 0);              // the skull drawn out into the snout
    ctx.bezierCurveTo(-2.9 * hs, -2.8 * hs, -1.3 * hs, -3.2 * hs, 0.4 * hs, -3 * hs);
    ctx.quadraticCurveTo(2 * hs, -2.7 * hs, 3 * hs, -1.75 * hs);
    ctx.lineTo(5.9 * hs, -1.2 * hs); ctx.quadraticCurveTo(6.2 * hs, 0, 5.9 * hs, 1.2 * hs); ctx.lineTo(3 * hs, 1.75 * hs);
    ctx.quadraticCurveTo(2 * hs, 2.7 * hs, 0.4 * hs, 3 * hs);
    ctx.bezierCurveTo(-1.3 * hs, 3.2 * hs, -2.9 * hs, 2.8 * hs, -2.9 * hs, 0);
    ctx.closePath(); FS(ctx, fur);
    curve(ctx, -2.4 * hs, 0, 1.4 * hs, 0, 5.4 * hs, 0, fu.lo, 0.7, 0.5);                       // the ridge of the snout
    for (const x of [3.4, 4.2, 5]) seg(ctx, x * hs, -0.8 * hs, x * hs, 0.8 * hs, fu.lo, 0.3, 0.45);    // its wrinkles
    const sn = S.T('#9a7268');
    ell(ctx, 6.15 * hs, 0, 0.7 * hs, 1.4 * hs, sn);                                               // the flat disc of the nose
    dot(ctx, 6.35 * hs, -0.5 * hs, 0.28 * hs, '#2a1614'); dot(ctx, 6.35 * hs, 0.5 * hs, 0.28 * hs, '#2a1614');
    for (const s of [-1, 1]) { dot(ctx, 1.1 * hs, s * 2.05 * hs, 0.5 * hs, '#140e0e'); dot(ctx, 1.25 * hs, s * 1.95 * hs, 0.17 * hs, 'rgba(255,255,255,0.8)'); }
    const tk = S.T('#f0ead0');
    for (const s of [-1, 1]) poly(ctx, [3.9 * hs, s * 1.45 * hs, 5.2 * hs, s * 2.2 * hs, 4.5 * hs, s * 3.7 * hs, 4.4 * hs, s * 2.5 * hs, 3.5 * hs, s * 1.9 * hs], tk);   // tusks curling up out of the jaw
  }
  // the body: deep in the chest, drawn in at the loins
  function qbody(ctx, S, o) {
    if (qold(o)) { qbody0(ctx, S, o); return; }
    if (o.pig) { pigBody(ctx, S, o); return; }
    const P = S.P, L = o.len, W = o.wid, fur = P.cloth, fu = tones(fur), l = sun();
    ctx.beginPath(); ctx.moveTo(L * 0.98, 0);
    ctx.bezierCurveTo(L * 0.95, -W * 1.12, L * 0.3, -W * 1.1, -L * 0.1, -W * 0.8);
    ctx.bezierCurveTo(-L * 0.45, -W * 1.06, -L * 1.02, -W * 0.9, -L, 0);
    ctx.bezierCurveTo(-L * 1.02, W * 0.9, -L * 0.45, W * 1.06, -L * 0.1, W * 0.8);
    ctx.bezierCurveTo(L * 0.3, W * 1.1, L * 0.95, W * 1.12, L * 0.98, 0);
    ctx.closePath(); FS(ctx, fur);
    ctx.globalAlpha = BASEA * 0.6; ctx.beginPath(); ctx.ellipse(-L * 0.12, 0, L * 0.72, W * 0.5, 0, 0, TAU); ctx.fillStyle = P.clothD; ctx.fill(); ctx.globalAlpha = BASEA;      // the saddle of darker hair
    curve(ctx, L * 0.7, l[1] * W * 0.62, 0, l[1] * W * 0.66, -L * 0.78, l[1] * W * 0.58, fu.hi, 0.6, 0.5);
    curve(ctx, L * 0.7, -l[1] * W * 0.8, 0, -l[1] * W * 0.72, -L * 0.8, -l[1] * W * 0.78, fu.deep, 0.7, 0.4);
    if (o.stripes) for (const fx of [-0.66, -0.4, -0.14, 0.12, 0.38]) {       // a tiger's coat: dark bars in from either flank
      const sx = fx * L, hh = W * Math.sqrt(1 - fx * fx) * 0.92;
      for (const s of [-1, 1]) seg(ctx, sx, s * hh, sx - 0.7, s * hh * 0.3, P.trim, 1.25);
    }
  }
  // what does not rise and fall with the body: a ridge of bristles, the neck, a collar
  function qback(ctx, S, o) {
    if (qold(o)) { qback0(ctx, S, o); return; }
    const P = S.P, L = o.len, W = o.wid, hs = o.head;
    if (o.pig) { castSh(ctx, L * 0.92, 0, 3.1 * hs, 3.4 * hs, 0.8, 0.22); ell(ctx, L * 0.9, 0, 2.9 * hs, 3.3 * hs, P.cloth); pigMane(ctx, S, o); return; }
    if (o.bristle) { for (let i = 0; i < 6; i++) poly(ctx, [-L * 0.7 + i * L * 0.24, -0.9, -L * 0.7 + i * L * 0.24 - 1.4, 0, -L * 0.7 + i * L * 0.24, 0.9], P.clothD, true); }
    castSh(ctx, L * 0.92, 0, 2.9 * hs, 3.1 * hs, 0.8, 0.22);
    ell(ctx, L * 0.9, 0, 2.6 * hs, 3.0 * hs, P.cloth);
    if (o.collar) { band(ctx, L * 0.74, -W * 0.72, L * 0.74, W * 0.72, P.trim, 1.25); dot(ctx, L * 0.74, 0, 0.5, P.steel); }
  }
  // A head about the middle of its skull. The muzzle gapes with the bite, so st picks what is painted: 0 all of it,
  // 1 the shadow under it, 2 the muzzle, 3 what lies over that (skull, ears, nose, eyes, teeth once they show, tusks, horns)
  function qhead(ctx, S, o, bite, st) {
    if (qold(o)) { qhead0(ctx, S, o, bite, st); return; }
    if (o.pig) { pigHead(ctx, S, o, bite, st); return; }
    const P = S.P, fur = P.cloth, dark = P.clothD, hs = o.head;
    const U = st === 0 || st === 1, M = st === 0 || st === 2, O = st === 0 || st === 3;
    if (U) castSh(ctx, 0, 0, 3.9 * hs, 3.5 * hs, 0.9, 0.24);
    if (M) {
      ctx.beginPath(); ctx.moveTo(1.2 * hs, -2.4 * hs); ctx.quadraticCurveTo(5.6 * hs, -1.7 * hs - bite * 0.5, 5.7 * hs, 0); ctx.quadraticCurveTo(5.6 * hs, 1.7 * hs + bite * 0.5, 1.2 * hs, 2.4 * hs); ctx.closePath(); FS(ctx, P.clothL);
      seg(ctx, 2.4 * hs, 0, 4.6 * hs, 0, tones(P.clothL).lo, 0.35, 0.6);
    }
    if (!O) return;
    const dk = tones(dark);
    ell(ctx, 0, 0, 3.9 * hs, 3.5 * hs, fur);
    curve(ctx, -2.6 * hs, 0, -0.6 * hs, 0, 2.4 * hs, 0, tones(fur).lo, 0.5, 0.5);
    for (const s of [-1, 1]) {
      if (o.round) { ell(ctx, -1.7, s * 3.2, 1.7, 1.7, dark); dot(ctx, -1.6, s * 3.1, 0.8, dk.deep); }
      else {
        ctx.beginPath(); ctx.moveTo(-0.2 * hs, s * 2.3 * hs); ctx.quadraticCurveTo(-1.2 * hs, s * 5.6 * hs, -4.4 * hs, s * 4.6 * hs); ctx.quadraticCurveTo(-3 * hs, s * 2.6 * hs, -1.9 * hs, s * 1.7 * hs); ctx.closePath(); FS(ctx, dark);
        curve(ctx, -1 * hs, s * 2.8 * hs, -2 * hs, s * 4.2 * hs, -3.6 * hs, s * 4.1 * hs, dk.hi, 0.35, 0.5);
      }
    }
    ell(ctx, 5.2 * hs, 0, 0.95 * hs, 1.05 * hs, '#1a1414'); dot(ctx, 5.0 * hs, -0.3 * hs, 0.28 * hs, 'rgba(255,255,255,0.6)');
    for (const s of [-1, 1]) { dot(ctx, 1.2 * hs, s * 1.75 * hs, 0.62 * hs, '#140e0e'); dot(ctx, 1.4 * hs, s * 1.6 * hs, 0.2 * hs, 'rgba(255,255,255,0.8)'); }
    if (bite > 0.3) { ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(4.6 * hs, -1.6 * hs, 0.5, 0, TAU); ctx.arc(4.6 * hs, 1.6 * hs, 0.5, 0, TAU); ctx.fill(); }
    if (o.tusks) for (const s of [-1, 1]) poly(ctx, [2.4 * hs, s * 1.7, 5.6 * hs, s * 3.4, 3.6 * hs, s * 1.2], S.T('#f0ead0'));
    if (o.eye && !S.down) { glow(ctx, 1.2, -1.75 * hs, 1.3, o.eye, 0.5); glow(ctx, 1.2, 1.75 * hs, 1.3, o.eye, 0.5); glow(ctx, 1.2, -1.75 * hs, 0.5, o.eye, 1); glow(ctx, 1.2, 1.75 * hs, 0.5, o.eye, 1); }
    if (o.horns) for (const s of [-1, 1]) { curve(ctx, -0.6, s * 3 * hs, 0.4, s * 7 * hs, 4.6 * hs, s * 6.2 * hs, OUT, 2.2); curve(ctx, -0.6, s * 3 * hs, 0.4, s * 7 * hs, 4.6 * hs, s * 6.2 * hs, S.T('#f0ead0'), 1.2); }
  }
  // How it goes (user, 2026-12-21: no more boards on sliding paws). 'run': dogs and cats trot on the march and bound in a
  // fight, gathering up and letting go; 'roll': bears and boars swing their weight from side to side; 'tread': oxen and the
  // mammoth set down one foot at a time and nod. The body is still stamped from its picture, only leaned and drawn out a little.
  function quadruped(ctx, S, o) {
    const P = S.P, walk = S.walk, atk = S.atk, t = S.t, id = S.id, old = qold(o), down = S.down, g = o.gait || 'run';
    const bite = atk >= 0 ? Math.sin(Math.min(1, atk * 1.6) * Math.PI) : 0, crouch = S.wind;
    const L = o.len, W = o.wid, fur = P.cloth, dark = P.clothD, m = L / 7.6;
    const kn = (BAKE || ISO) && BASEA === 1 ? kitN(S.k) : 0;
    const amp = down ? 0 : Math.min(1, Math.hypot(walk, S.bounce)), ph = S.step || 0, bound = g === 'run' && S.u.moving ? amp : 0;
    const beat = ph * 1.25, gather = Math.max(bound * (0.5 + 0.5 * Math.sin(beat)), crouch * 0.6), reach = Math.max(bound * (0.5 - 0.5 * Math.sin(beat)), bite * 0.7);
    let sx = 1 + reach * 0.11 - gather * 0.15, sy = 1 - reach * 0.05 + gather * 0.1, by = walk * 0.4, yaw = 0, nod = reach * 0.5 - gather * 0.3, hy = 0;
    if (g === 'roll') { const h = o.heavy || 1; by = Math.sin(ph - 0.6) * amp * 1.1 * h; yaw = Math.sin(ph + 0.9) * amp * 0.075 * h; hy = -by * 0.7; nod = Math.cos(ph * 2) * amp * 0.5; }
    else if (g === 'tread') { by = Math.sin(ph * 0.75 + 0.8) * amp * 0.6; yaw = Math.cos(ph * 0.75) * amp * 0.03; nod = Math.sin(ph * 1.5) * amp * 1.0; }
    ctx.translate(bite * 3.4 - crouch * 1.4, 0);
    // legs: each reaches from the body to its paw
    let mf = 0, mb = 0;                                      // how far the right fore and hind paws are out, for the muscles over them
    for (const s of [-1, 1]) for (const e of [1, -1]) {
      let d, up = 0;
      if (down) d = e * 1.5;
      else if (bound > 0) d = m * ((e > 0 ? 0.6 + reach * 3.4 - gather * 2.6 : gather * 3.4 - reach * 3.4) + s * 0.55 * bound);
      else if (g === 'roll') { const q = o.heavy < 1 ? (s * e > 0 ? 0 : Math.PI) : s > 0 ? 0 : Math.PI, w = ph + q - (e < 0 ? 0.7 : 0); d = Math.sin(w) * amp * 2.9; up = Math.max(0, Math.cos(w)) * amp; }
      else if (g === 'tread') {                              // three feet on the ground, one coming forward
        let w = (ph * 0.75 / TAU + (e > 0 ? 0.25 : 0) + (s > 0 ? 0.5 : 0)) % 1; if (w < 0) w += 1;
        d = (w < 0.7 ? 1 - w / 0.35 : -1 + 2 * smooth((w - 0.7) / 0.3)) * amp * 2.6; up = w > 0.7 ? Math.sin((w - 0.7) / 0.3 * Math.PI) * amp : 0;
      } else d = walk * s * e * 2.8;
      if (s > 0) { if (e > 0) mf = d; else mb = d; }
      const px = e * L * 0.62 + d, wy = W + (e > 0 ? 0.6 : 0.4) + (down ? 1.2 : bound > 0 ? gather * (e > 0 ? -0.3 : 0.6) - reach * 0.7 : 0), py = s * wy, p = o.paw * (1 + up * 0.1);
      if (old) { limb(ctx, e * L * 0.5, s * W * 0.6, px - e * 0.5, py - s * 0.6, 2.6 * o.paw, dark); part(ctx, kn, P_PAW, TN, 0, px, py, paw, 2.5 * o.paw, 1.7 * o.paw, dark); continue; }
      limb(ctx, (e > 0 ? L * 0.42 : -L * 0.48) * sx, by + s * W * 0.7, px - e * 0.5, py - s * 0.3, (e > 0 ? 2.1 : 2.4) * o.paw * (o.pig ? 0.8 : 1), dark);
      const pf = o.pig ? hoof2 : paw2, pc = o.pig ? HOOF : dark;
      if (up > 0.05 && p !== o.paw) { SV(ctx); ctx.translate(px, py); ctx.scale(p / o.paw, p / o.paw); part(ctx, kn, P_PAW, TN, 0, 0, 0, pf, o.paw, pc); RS(ctx); }
      else part(ctx, kn, P_PAW, TN, 0, px, py, pf, o.paw, pc);
    }
    if (o.tail) {                                           // out behind at a run, level at a trot, slack when down; only a hound at rest wags
      const b = -L * sx, wag = o.wags && !S.ready && amp < 0.05;
      const ty = down ? 1.4 : bound > 0 ? Math.sin(beat) * 0.35 : amp > 0.05 ? walk * 0.7 : wag ? Math.sin(t * 8 + id) * 1.8 : Math.sin(t * 1.9 + id) * 0.8;
      const ty2 = down ? 4 : bound > 0 ? Math.sin(beat - 1) * 0.9 : amp > 0.05 ? Math.sin(ph - 0.9) * amp * 1.3 : wag ? Math.sin(t * 8 + id + 1) * 3 : Math.sin(t * 1.9 + id - 0.8) * 1.8;
      const x1 = b - 3 - reach * 0.6, x2 = b - 5.8 - reach * 1.6 + gather * 0.8;
      if (o.pig) { const ex = b - 1.9, ey = ty2 * 0.35; curve(ctx, b + 0.8, by, b - 0.6, by * 0.6 + ty * 0.4, ex, ey, tones(fur).out, 1.1); curve(ctx, b + 0.8, by, b - 0.6, by * 0.6 + ty * 0.4, ex, ey, P.clothD, 0.55); ell(ctx, ex - 0.3, ey, 0.75, 0.55, tones(P.clothD).deep); }
      else {
      curve(ctx, b + 1, by, x1, by * 0.6 + ty, x2, ty2, tones(fur).out, 2.5); curve(ctx, b + 1, by, x1, by * 0.6 + ty, x2, ty2, fur, 1.5); curve(ctx, b - 2.6, by * 0.6 + ty * 0.75, x1 - 1, ty * 0.9 + by * 0.3, x2 + 0.1, ty2, P.clothL, 0.7);
      }
    }
    SV(ctx); ctx.translate(0, by); if (yaw) RT(ctx, yaw); ctx.scale(sx, sy);
    part(ctx, kn, P_QBODY, TN, 0, 0, 0, qbody, S, o);
    if (amp > 0.05) {                                       // shoulder blades and haunches work under the coat
      ctx.globalAlpha = BASEA * 0.3 * amp; ctx.fillStyle = dark; ctx.beginPath();
      const o2 = bound > 0 ? 1 : -1;
      for (const s of [-1, 1]) { const f = L * 0.5 + mf * (s > 0 ? 1 : o2) * 0.36, h = -L * 0.56 + mb * (s > 0 ? 1 : o2) * 0.32; ctx.moveTo(f + L * 0.23, s * W * 0.56); ctx.ellipse(f, s * W * 0.56, L * 0.23, W * 0.27, 0, 0, TAU); ctx.moveTo(h + L * 0.26, s * W * 0.52); ctx.ellipse(h, s * W * 0.52, L * 0.26, W * 0.3, 0, 0, TAU); }
      ctx.fill(); ctx.globalAlpha = BASEA;
    }
    if (!old || o.collar || o.bristle) part(ctx, kn, P_QBACK, TN, 0, 0, 0, qback, S, o);
    RS(ctx);
    ctx.translate(0, by + yaw * L + hy);
    // head, ears, muzzle
    const hx = (L + 2.2) * (1 + (sx - 1) * 0.8) + bite * 1.2 + nod;
    if (kn && bite > 0) {                                   // the jaws gape: the muzzle is painted between the pictures of what lies under it and over it
      const teeth = bite > 0.3 ? 1 : 0;
      part(ctx, kn, P_QHEADU, TN, 0, hx, 0, qhead, S, o, 0, 1);
      ctx.translate(hx, 0); qhead(ctx, S, o, bite, 2); ctx.translate(-hx, 0);
      part(ctx, kn, P_QHEADO, TN, teeth, hx, 0, qhead, S, o, teeth, 3);
    } else part(ctx, kn, P_QHEAD, TN, 0, hx, 0, qhead, S, o, bite, 0);
    if (o.flame && !S.down) { flame(ctx, -L * 0.2, 0, 0.9, t, id); flame(ctx, L * 0.4, 0, 0.6, t, id + 2); flame(ctx, -L - 3, 0, 0.7, t, id + 4); }
    if (o.trunk) { const sw = Math.sin(t * 3 + id) * 1.6 + bite * 2; limb(ctx, hx + 3.6 * o.head, 0, hx + 7.4 * o.head, sw * 0.5, 2.6 * o.head, fur); limb(ctx, hx + 7.4 * o.head, sw * 0.5, hx + 10.4 * o.head, sw, 1.9 * o.head, fur); const lo = tones(fur).lo; for (let i = 0; i < 4; i++) { const q = i / 3, tx = hx + (4.4 + q * 5.2) * o.head, ty = sw * (0.1 + q * 0.8), hw = (1.15 - q * 0.4) * o.head; seg(ctx, tx, ty - hw, tx, ty + hw, lo, 0.3, 0.6); } }
    if (o.rider) rider(ctx, S, o.rider, -1, -yaw * L - hy, o.rs || 0.62);
  }

  // ---------------- a soldier on foot (also riders and crews) ----------------
  function human(ctx, S, k) {
    const P = S.P, t = S.t, id = S.id, down = S.down, walk = k.mounted ? 0 : S.walk, atk = S.atk, wind = S.wind, cast = S.cast, ready = S.ready;
    const w = k.weapon;
    const kn = (BAKE || ISO) && BASEA === 1 ? kitN(k) : 0, gpv = kn ? pvOf(P, 4) : 0;      // the kit's number while its parts are stamped from their pictures (0: all painted), and its gear's colours
    let twist = walk * 0.13, lunge = 0;
    let rh = [3.2 + walk * 2.4, 8.4], lh = [2.6 - walk * 2.4, -8.4];
    let wAng = 0, swing = 0, burst = 0, lAng = 0, twoHand = false, power = wind * 0.9 + cast * 0.9, showItem = true;
    const offKind = k.off;
    if (offKind === 'kite' || offKind === 'round') lh = [5.6 - walk * 1.6, -6.2];
    if (offKind === 'tower') lh = [7.2, -2.6];
    if (offKind === 'book') lh = [5.4, -5.4];
    if (offKind === 'banner') lh = [3.6, -7.8];

    if (w === 'sword' || w === 'axe' || w === 'hammer' || w === 'mace' || w === 'katana' || w === 'club' || w === 'pick' || w === 'ladle') {
      rh = [4.4 + walk * 2.4, 8.2]; wAng = -0.2 + walk * 0.16;
      if (atk >= 0) {
        if (atk < 0.38) { const e = easeOut(atk / 0.38); wAng = lerp(2.55, -1.45, e); rh = [lerp(-1.2, 8.4, e), lerp(10.4, 3.6, e)]; twist = lerp(0.5, -0.46, e); swing = 1 - atk / 0.38; }
        else if (atk < 0.62) { wAng = -1.45; rh = [8.4, 3.6]; twist = -0.46; }
        else { const e = smooth((atk - 0.62) / 0.38); wAng = lerp(-1.45, -0.2, e); rh = [lerp(8.4, 4.4, e), lerp(3.6, 8.2, e)]; twist = lerp(-0.46, 0, e); }
        lunge = (atk < 0.38 ? easeOut(atk / 0.38) : 1 - smooth(clamp01((atk - 0.5) / 0.5))) * 4.2;
        if (offKind === 'kite' || offKind === 'round') lh = [3.6, -8];
      } else if (wind > 0) {
        wAng = lerp(wAng, 2.55, wind); rh = [lerp(rh[0], -1.2, wind), lerp(8.2, 10.4, wind)]; twist = lerp(twist, 0.5, wind); lunge = -1.6 * wind;
        if (offKind === 'kite' || offKind === 'round') lh = [lerp(lh[0], 7.4, wind), lerp(-6.2, -3.4, wind)];
      }
    } else if (w === 'great' || w === 'axe2' || w === 'halberd') {
      // both hands on the haft: carried across the body, swung in a wide flat arc
      twoHand = true; rh = [5.2, 3.4]; wAng = -0.5 + walk * 0.1;
      if (atk >= 0) {
        if (atk < 0.42) { const e = easeOut(atk / 0.42); wAng = lerp(2.3, -1.7, e); rh = [lerp(1, 7, e), lerp(7.6, -1.6, e)]; twist = lerp(0.62, -0.62, e); swing = 1 - atk / 0.42; }
        else if (atk < 0.66) { wAng = -1.7; rh = [7, -1.6]; twist = -0.62; }
        else { const e = smooth((atk - 0.66) / 0.34); wAng = lerp(-1.7, -0.5, e); rh = [lerp(7, 5.2, e), lerp(-1.6, 3.4, e)]; twist = lerp(-0.62, 0, e); }
        lunge = (atk < 0.42 ? easeOut(atk / 0.42) : 1 - smooth(clamp01((atk - 0.5) / 0.5))) * 4.6;
      } else if (wind > 0) { wAng = lerp(wAng, 2.3, wind); rh = [lerp(5.2, 1, wind), lerp(3.4, 7.6, wind)]; twist = lerp(twist, 0.62, wind); lunge = -1.8 * wind; }
      const grip = w === 'great' ? -2.2 : -5.5;
      lh = [rh[0] + Math.cos(wAng) * grip, rh[1] + Math.sin(wAng) * grip];
    } else if (w === 'spear' || w === 'short' || w === 'lance') {
      // the thrust: back, then straight out along the line of sight
      rh = [3.6 + walk * 2, 8]; wAng = -0.08;
      if (w === 'lance') { rh = [2, 7.4]; wAng = -0.1; }
      if (atk >= 0) { const e = atk < 0.3 ? easeOut(atk / 0.3) : atk < 0.55 ? 1 : 1 - smooth((atk - 0.55) / 0.45); rh = [lerp(-0.6, 10.4, e), lerp(9.2, 6, e)]; wAng = lerp(-0.02, -0.2, e); twist = lerp(0.4, -0.38, e); lunge = e * 3.6; }
      else if (wind > 0) { rh = [lerp(rh[0], -0.6, wind), lerp(rh[1], 9.2, wind)]; wAng = -0.02; twist = lerp(twist, 0.4, wind); lunge = -1.4 * wind; if (offKind === 'tower') lh = [8.2, -2]; }
    } else if (w === 'daggers' || w === 'fist' || w === 'claw') {
      // two quick hands: they take turns
      if (atk >= 0 && !S.u.atkOn) { S.u.atkOn = true; S.u.atkSide = !S.u.atkSide; } else if (atk < 0) S.u.atkOn = false;
      const right = !S.u.atkSide;
      rh = [6 + walk * 2, 5.6]; lh = [6 - walk * 2, -5.6]; wAng = -0.25; lAng = 0.25;
      const hit = right ? rh : lh, sgn = right ? 1 : -1;
      if (atk >= 0) { const e = atk < 0.3 ? easeOut(atk / 0.3) : 1 - smooth((atk - 0.3) / 0.7); hit[0] = lerp(1.5, 12, e); hit[1] = sgn * lerp(7.6, 2, e); twist = sgn * lerp(0.42, -0.42, e); lunge = e * 3.4; swing = atk < 0.3 ? 1 - atk / 0.3 : 0; }
      else if (wind > 0) { const nx = !right; const h2 = nx ? rh : lh, s2 = nx ? 1 : -1; h2[0] = lerp(h2[0], 1.5, wind); h2[1] = s2 * lerp(5.6, 7.6, wind); twist = s2 * 0.42 * wind; }
    } else if (w === 'bow') {
      if (ready || atk >= 0) { twist = 0.62; lh = [10.2, -0.6]; rh = [6.2, 0.6]; if (atk >= 0) { const k2 = Math.sin(Math.min(1, atk * 2.2) * Math.PI); lh[0] += k2 * 1.5; lunge = -k2 * 0.8; } }
      else { lh = [4.6 - walk * 2.6, -8.2]; rh = [3 + walk * 3, 8.2]; }
    } else if (w === 'xbow' || w === 'gun') {
      // shouldered and levelled in a fight, carried across the chest on the march
      if (ready || atk >= 0) { twist = 0.3; rh = [4.6, 3.4]; lh = [9.6, 0.6]; wAng = -0.12; if (atk >= 0) { const k2 = Math.sin(Math.min(1, atk * 2.4) * Math.PI); lunge = -k2 * (w === 'gun' ? 2.6 : 1.4); burst = 1 - atk; } }
      else { rh = [3.4, 6.2]; wAng = -0.95 + walk * 0.06; lh = [rh[0] + Math.cos(wAng) * 6, rh[1] + Math.sin(wAng) * 6]; }
      twoHand = true;
    } else if (w === 'sling' && k.cable) {
      // the cable sling: the right hand high over his head, turning the whirl; the left points the way the stone will go.
      // On the throw the arm comes over and through, and he steps into it
      const cs = S.cab = cableState(S);
      rh = [3 + walk * 2.4, 9.4]; lh = [2.6 - walk * 2.4, -9.2];
      if (atk >= 0) { const e = atk < 0.3 ? easeOut(atk / 0.3) : 1 - smooth((atk - 0.3) / 0.7); rh = [lerp(-1.4, 11.4, e), lerp(5.4, 5.6, e)]; lh = [lerp(9.4, 3.4, e), lerp(-5.6, -9.4, e)]; twist = lerp(0.42, -0.5, e); lunge = e * 3.4; }
      else if (cs.q > 0) { const q = smooth(cs.q); rh = [lerp(rh[0], 1.6 + Math.cos(cs.a) * 1.2, q), lerp(rh[1], 3.4 + Math.sin(cs.a) * 1.2, q)]; lh = [lerp(lh[0], 9.4, q), lerp(lh[1], -5.6, q)]; twist = q * (0.18 + wind * 0.24); lunge = -wind * 1.2; }
    } else if (w === 'sling') {
      rh = [3 + walk * 2.6, 8.4];
      if (atk >= 0) { const e = atk < 0.3 ? easeOut(atk / 0.3) : 1 - smooth((atk - 0.3) / 0.7); rh = [lerp(0, 10, e), lerp(9.6, 5.4, e)]; twist = lerp(0.4, -0.4, e); lunge = e * 2; }
      else if (wind > 0) { rh = [lerp(rh[0], 0, wind), lerp(8.4, 9.6, wind)]; twist = 0.4 * wind; }
    } else if (w === 'bomb' || w === 'javelin' || w === 'boulder') {
      // the throw: the arm goes back with it, comes over, and the hand is empty until the next one is fetched
      rh = [3.4 + walk * 2.4, 8.4]; wAng = -0.06;
      if (w === 'boulder') { rh = [5, 9.4]; lh = [3 - walk * 2.4, -9.4]; }
      if (atk >= 0) {
        const e = atk < 0.32 ? easeOut(atk / 0.32) : 1 - smooth((atk - 0.32) / 0.68);
        rh = [lerp(-3.4, 10.2, e), lerp(9.8, 5.2, e)]; twist = lerp(0.55, -0.5, e); lunge = e * 3; showItem = false;
        if (w === 'boulder') { rh = [lerp(-2, 10.2, e), lerp(5, 4.6, e)]; lh = [rh[0], -rh[1]]; twist = 0; }
      } else if (wind > 0) {
        rh = [lerp(rh[0], -3.4, wind), lerp(rh[1], 9.8, wind)]; twist = lerp(twist, 0.55, wind); lunge = -1.5 * wind;
        if (w === 'boulder') { rh = [lerp(5, -2, wind), lerp(9.4, 5, wind)]; lh = [lerp(lh[0], -2, wind), -lerp(9.4, 5, wind)]; twist = 0; }
      } else if (ready && S.u.atkT > S.u.def.cd * 0.55) showItem = false;
    } else if (w === 'staff') {
      rh = [3.2 + walk * 1.8, 8.6]; lh = [2.6 - walk * 3, -8.4]; wAng = -0.1 + walk * 0.1;
      if (atk >= 0) {
        const e = atk < 0.3 ? easeOut(atk / 0.3) : 1 - smooth((atk - 0.3) / 0.7);
        wAng = lerp(-0.1, -0.62, Math.max(e, 0.35)); rh = [lerp(1.2, 9.6, e), lerp(9.4, 5.2, e)]; lh = [4.5, -7]; twist = lerp(0.3, -0.3, e); lunge = e * 1.8; burst = 1 - atk; power += burst * 0.6;
      } else if (wind > 0) { wAng = lerp(wAng, 0.5, wind); rh = [lerp(rh[0], 1.2, wind), lerp(8.6, 9.4, wind)]; twist = lerp(twist, 0.3, wind); lunge = -1.1 * wind; }
      if (cast > 0) { const e = smooth(cast); wAng = lerp(wAng, -0.7, e); rh = [lerp(rh[0], 7.4, e), lerp(rh[1], 4.8, e)]; lh = [lerp(lh[0], 7.2, e), lerp(lh[1], -5, e)]; }
    } else if (w === 'lute') {
      const strum = atk >= 0 ? Math.sin(atk * 30) * 1.6 : ready ? Math.sin(t * 9 + id) * 0.9 : 0;
      lh = [7.4, -3.8]; rh = [3.4, 3.2 + strum]; twist = 0.2 + (atk >= 0 ? Math.sin(atk * Math.PI) * 0.2 : 0);
    } else if (w === 'linstock') { rh = [5 + wind * 3, 7]; wAng = -0.5; }
    if (cast > 0 && w !== 'staff') { const e = smooth(cast); lh = [lerp(lh[0], 7.6, e), lerp(lh[1], -5.4, e)]; if (!twoHand) power += e; }
    if (down) { rh = [-1.5, 11.2]; lh = [3.5, -11]; twist = 0; lunge = 0; swing = 0; burst = 0; showItem = true; }

    ctx.translate(lunge, 0);
    if (k.build) ctx.scale(0.94, k.build);
    const ct = Math.cos(twist), st = Math.sin(twist);
    const shR = [-7.7 * st, 7.7 * ct], shL = [7.7 * st, -7.7 * ct];
    const robe = k.armor === 'robe';

    // ---- a cloak streams behind, and a robe's skirt
    if (robe || k.back === 'cloak' || k.back === 'cloakquiver') tail(ctx, S, k, walk, S.breathe);      // (never the same shape twice: painted)
    // ---- feet
    if (!robe && !down && !k.mounted) { const bn = kn ? colN(P.boot) : 0; part(ctx, bn, P_BOOT, 0, 0, 1.2 + walk * 5.6, -3.8, boot, P.boot); part(ctx, bn, P_BOOT, 0, 0, 1.2 - walk * 5.6, 3.8, boot, P.boot); }
    // ---- the standard flies from its pole behind the bearer
    if (offKind === 'banner' && !down) {
      const fx = lh[0], fy = lh[1];
      ctx.beginPath(); ctx.moveTo(fx, fy - 0.4);
      for (let i = 1; i <= 6; i++) ctx.lineTo(fx - i * 2.6, fy - 0.4 + Math.sin(t * 6 - i * 0.9 + id) * i * 0.42);
      for (let i = 6; i >= 1; i--) ctx.lineTo(fx - i * 2.6, fy + 6.6 + Math.sin(t * 6 - i * 0.9 + id) * i * 0.42);
      ctx.lineTo(fx, fy + 6.6); ctx.closePath(); FS(ctx, P.cloth);
      ell(ctx, fx - 7, fy + 3.1 + Math.sin(t * 6 - 2.6 + id) * 1.1, 1.9, 1.9, P.trim);
    }

    // ---- arms
    const bareArm = k.armor === 'bare' || k.armor === 'sash' || k.armor === 'fur';
    const sleeve = bareArm ? P.skin : k.armor === 'mail' ? P.steelD : k.armor === 'plate' ? P.steel : k.armor === 'bone' ? P.skin : P.cloth;
    const aw = k.armor === 'bone' ? 1.6 : 3.1;
    arm(ctx, S, k, shL, lh, -1, sleeve);
    if (w !== 'bow') arm(ctx, S, k, shR, rh, 1, sleeve);

    // ---- torso
    SV(ctx); RT(ctx, twist); part(ctx, kn, P_TORSO, kn ? pvOf(P, KINFO[kn].tm) : 0, 0, 0, 0, torso, S, k); RS(ctx);

    // ---- what is held in the right hand
    const hcol = k.armor === 'plate' ? P.steelD : P.skin, hn = kn && !down ? colN(hcol) : 0;
    const hand = function (h, big) { if (!down) part(ctx, hn, P_HAND, big ? 1 : 0, 0, h[0], h[1], big ? handB : handS, hcol); };
    let leftDone = false;
    if (REACH[w]) {
      if (swing > 0) {                                  // a cut leaves a pale arc behind the blade
        const L = REACH[w];
        SV(ctx);
        if (w === 'daggers') { const h = S.u.atkSide ? lh : rh; ctx.translate(h[0], h[1]); ctx.beginPath(); ctx.moveTo(-6, -0.9); ctx.lineTo(L, 0); ctx.lineTo(-6, 0.9); ctx.closePath(); }
        else { ctx.translate(rh[0], rh[1]); const a0 = wAng, a1 = Math.min(2.55, wAng + 2.1); ctx.beginPath(); ctx.arc(0, 0, L + 0.3, a0, a1); ctx.arc(0, 0, L * 0.42, a1, a0, true); ctx.closePath(); }
        ctx.fillStyle = 'rgba(255,255,255,' + (0.55 * swing).toFixed(2) + ')'; ctx.fill(); RS(ctx);
      }
      SV(ctx);
      if (down) { ctx.translate(7.5, 12.5); RT(ctx, 1.1); } else { ctx.translate(rh[0], rh[1]); RT(ctx, wAng); }
      if (!S.noGear) part(ctx, kn, P_WEAP, gpv, 0, 0, 0, weapon, S, k, w);
      // a blade aflame along its length, or ('tip') a torch: two flames at the head of the club, one on the wood and one just past its end (user, 2026-12-20)
      if (k.flameBlade === 'tip' && !down) for (let i = 0; i < 2; i++) flame(ctx, 10.6 + i * 3.6, 0, 0.75, t, id + i * 3);
      else if (k.flameBlade && !down) for (let i = 0; i < 4; i++) flame(ctx, 4.5 + i * 4.6, 0, 0.75, t, id + i * 3);
      RS(ctx);
      if (w === 'daggers' && !down) { SV(ctx); ctx.translate(lh[0], lh[1]); RT(ctx, lAng); part(ctx, kn, P_WEAP, gpv, 0, 0, 0, weapon, S, k, w); RS(ctx); hand(lh); leftDone = true; }
      hand(rh); if (twoHand) { hand(lh); leftDone = true; }
    } else if (w === 'spear' || w === 'lance' || w === 'short' || w === 'staff' || w === 'linstock') {
      SV(ctx);
      if (down) { ctx.translate(6, 12); RT(ctx, 1.2); } else { ctx.translate(rh[0], rh[1]); RT(ctx, wAng); }
      if (!S.noGear) { part(ctx, kn, P_WEAP, gpv, 0, 0, 0, weapon, S, k, w); if (!down) weaponFx(ctx, S, k, w, power); }
      if (w === 'staff' && burst > 0) { ctx.beginPath(); ctx.arc(10.6, 0, 2 + (1 - burst) * 9, 0, TAU); ctx.strokeStyle = k.glow; ctx.globalAlpha = burst * 0.9; ctx.lineWidth = 1.2 * burst + 0.3; ctx.stroke(); ctx.globalAlpha = BASEA; ctx.strokeStyle = OUT; ctx.lineWidth = PW; }
      RS(ctx);
      hand(rh); if (w === 'staff') { hand(lh); leftDone = true; }
    } else if (w === 'fist' || w === 'claw') {
      const fpv = kn ? pvOf(P, 1) : 0;
      part(ctx, kn, P_FIST, fpv, 0, lh[0], lh[1], fist, S, k); part(ctx, kn, P_FIST, fpv, 0, rh[0], rh[1], fist, S, k);
      if (swing > 0) { const h = S.u.atkSide ? lh : rh; glow(ctx, h[0] + 2, h[1], 3.4, '#ffffff', 0.5 * swing); }
      leftDone = true;
    } else if (w === 'bow') {
      const aim = ready || atk >= 0;
      const pull = atk >= 0 ? Math.max(0, 1 - atk * 7) : aim ? wind : 0;
      const quiv = atk >= 0 ? Math.sin(atk * 46) * 1.5 * (1 - atk) : 0;
      const nock = aim && atk < 0 && pull > 0.12;
      SV(ctx); ctx.translate(lh[0], lh[1]);
      if (!aim) RT(ctx, down ? 0.4 : -1.05);
      if (kn && pull === 0 && quiv === 0) part(ctx, kn, P_BOW, gpv, 0, 0, 0, bow, S, k, 0, 0);      // carried: a picture. Drawn or shivering, it is painted
      else bow(ctx, S, k, pull, quiv);
      if (nock) part(ctx, kn, P_ARROW, gpv, 0, -2.2 * (1 + pull * 0.45) - pull * 6.4 + quiv, 0, arrow, S);
      RS(ctx); ctx.strokeStyle = OUT; ctx.lineWidth = PW;
      if (aim) rh = [lh[0] - 2.2 - pull * 6.9 - (atk >= 0 ? (1 - atk) * 5.5 : 0), lh[1] + 0.9];
      arm(ctx, S, k, shR, rh, 1, sleeve);
      hand(rh); hand(lh); leftDone = true;
    } else if (w === 'xbow' || w === 'gun') {
      S.loaded = !down && (atk < 0 && (!ready || S.u.atkT < S.u.def.cd * 0.6));
      SV(ctx); ctx.translate(rh[0], rh[1]); RT(ctx, wAng); part(ctx, kn, P_WEAP, gpv, S.loaded ? 1 : 0, 0, 0, weapon, S, k, w);
      if (w === 'gun' && burst > 0.45) { const f = (burst - 0.45) / 0.55; poly(ctx, [13, -1, 13 + 6 * f, -2.6 * f, 13 + 3.4 * f, 0, 13 + 6 * f, 2.6 * f, 13, 1], '#ffe9a0', true); glow(ctx, 14, 0, 3.4 * f, '#ffb040', 0.6); }
      if (w === 'gun' && burst > 0 && burst <= 0.75) { glow(ctx, 14 + (1 - burst) * 5, -1, 2.2 + (1 - burst) * 3.4, '#d8d8d8', burst * 0.5); }
      RS(ctx);
      hand(rh); hand(lh); leftDone = true;
    } else if (w === 'sling' && k.cable) {
      // (the cable sling is drawn over his head: below)
    } else if (w === 'sling') {
      // the pouch whirls on its cords before the cast
      if (!down) {
        const whirl = atk < 0 && ready ? t * (9 + wind * 12) + id : 0, len = atk >= 0 ? 6 : ready ? 7 : 5;
        const px = atk >= 0 ? rh[0] + 5 : rh[0] + (ready ? Math.cos(whirl) * len : -1.5), py = atk >= 0 ? rh[1] - 1 : rh[1] + (ready ? Math.sin(whirl) * len * 0.8 : 4.2);
        line(ctx, rh[0], rh[1], px, py, P.leatherD, 0.7);
        ell(ctx, px, py, 1.5, 1.2, atk >= 0 ? P.leather : '#9a9a98');
      }
      hand(rh);
    } else if (w === 'bomb' || w === 'javelin' || w === 'boulder') {
      if (showItem) {
        SV(ctx); ctx.translate(rh[0], rh[1]);
        if (w === 'bomb') { part(ctx, kn, P_WEAP, TN, 0, 0, 0, bomb, S, k); if (!down) flame(ctx, 4.2, -2.8, 0.32 + wind * 0.3, t, id); }
        else if (w === 'javelin') { RT(ctx, wAng); part(ctx, kn, P_WEAP, gpv, 0, 0, 0, weapon, S, k, 'javelin'); }
        RS(ctx);
      }
      if (w !== 'boulder') hand(rh);
    } else if (w === 'lute') {
      SV(ctx); ctx.translate(4.4, 0.6); RT(ctx, -0.95); part(ctx, kn, P_WEAP, TN, 0, 0, 0, lute, S); RS(ctx);
      hand(rh); hand(lh); leftDone = true;
      if (!down && (ready || atk >= 0)) { for (let i = 0; i < 2; i++) { const ph = (t * 0.9 + i * 0.5 + id * 0.3) % 1; glow(ctx, 9 + ph * 7, (i ? 5 : -5) + Math.sin(ph * 6 + i) * 2, 1.2, i ? P.trim : '#ffffff', (1 - ph) * 0.9); } }
    } else hand(rh);

    // ---- the left arm's burden
    if (offKind === 'kite' || offKind === 'round') { SV(ctx); ctx.translate(lh[0] + 0.6, lh[1] + 0.4); RT(ctx, down ? 0.9 : -0.42 + twist * 0.5); if (!S.noGear) part(ctx, kn, P_SHLD, gpv, 0, 0, 0, shield, S, k, offKind); RS(ctx); }
    else if (offKind === 'tower') { SV(ctx); ctx.translate(lh[0] + 1.4, lh[1] + 1.8); RT(ctx, down ? 0.9 : twist * 0.4); if (!S.noGear) part(ctx, kn, P_SHLD, gpv, 0, 0, 0, shield, S, k, 'tower'); RS(ctx); }
    else if (offKind === 'book') { SV(ctx); ctx.translate(lh[0] + 0.8, lh[1]); RT(ctx, -0.3); part(ctx, kn, P_SHLD, TN, 0, 0, 0, book, S); RS(ctx); if (power > 0.1) glow(ctx, lh[0] + 0.8, lh[1], 3 + power * 3, k.glow || '#fff0a0', 0.35 * Math.min(1, power)); }
    else if (offKind === 'banner') part(ctx, kn, P_SHLD, TN, 0, lh[0], lh[1], knob, S);
    else if (!leftDone) hand(lh);

    if (cast > 0 && k.glow) {                             // a working: motes circle the caster
      ctx.fillStyle = k.glow;
      for (let i = 0; i < 5; i++) { const a = t * 5 + i * TAU / 5, rr = 11 + (1 - cast) * 5; ctx.globalAlpha = cast * 0.85; ctx.beginPath(); ctx.arc(Math.cos(a) * rr, Math.sin(a) * rr, 1.1, 0, TAU); ctx.fill(); }
      ctx.globalAlpha = BASEA;
    }
    // ---- head
    SV(ctx); RT(ctx, S.look + twist * 0.35); headPart(ctx, S, k, kn); RS(ctx);
    if (w === 'sling' && k.cable) { if (!S.noGear) cableSling(ctx, S, k, rh); hand(rh); }
    if (w === 'boulder') {                               // the rock: at the hip, then hoisted over the head
      if (showItem) {
        const bx = down ? 6 : rh[0] + 0.5, by = down ? 13 : lerp(rh[1] + 1.2, 0, wind), rs = down ? 0.8 : 0.72 + wind * 0.28;
        ctx.beginPath(); for (let i = 0; i < 9; i++) { const a = i * TAU / 9, rr = (5.4 + ((i * 37 + id) % 5) * 0.5) * rs; ctx.lineTo(bx + Math.cos(a) * rr, by + Math.sin(a) * rr); } ctx.closePath(); FS(ctx, T8(S)); glow(ctx, bx - 1.2, by - 1.6, 1.8, '#ffffff', 0.18);
      }
      hand(rh, true); hand(lh, true);
    }
  }
  function T8(S) { return S.T(S.k.rock || '#8a8a86'); }

  // ---------------- the Rock Lobber's cable sling ----------------
  // How far into the whirl he is (q: 0 the pouch hangs at his side, 1 it flies round over his head), where the pouch is
  // in its round (a: kept on the unit and run on at the whirl's own pace, so a change of pace never jumps it) and how
  // long the cable is let out (len: wider as the throw comes). He fetches a stone and starts it turning once the last is away.
  function cableState(S) {
    const u = S.u, cd = (u.def && u.def.cd) || 3;
    let q = 0;
    if (!S.down && S.atk < 0) q = S.cast > 0 ? smooth(clamp01(S.cast * 2.2)) : S.ready ? clamp01((cd * 0.8 - (u.atkT || 0)) / 0.45) : 0;
    const rate = 4.6 + S.wind * 7 + S.cast * 4, dt = S.t - (u._cabT === undefined ? S.t : u._cabT);
    u._cabA = (u._cabA === undefined ? S.id * 1.7 : u._cabA) + (dt >= 0 && dt < 0.5 ? dt : 0) * rate; u._cabT = S.t;
    return { q, a: u._cabA, len: lerp(12.5, 18, Math.max(S.wind, S.cast)) };
  }
  function cableSling(ctx, S, k, h) {
    const P = S.P, cs = S.cab || cableState(S), atk = S.atk, rope = S.T('#b8a070'), ro = tones(rope);
    let px = h[0] - 4.6 - S.walk * 1.4, py = h[1] + 3.4, cx = h[0] - 1.4, cy = h[1] + 3.6, full = true, trail = null, ta = 0;      // hanging at his side, a stone in it
    if (S.down) { px = h[0] + 8.6; py = h[1] + 4.2; cx = h[0] + 3.4; cy = h[1] + 7.2; full = false; }                                // slack where it fell
    else if (atk >= 0) {
      const L = 17.5, fx = h[0] + 15.4, fy = h[1] - 4.4;
      if (atk < 0.32) {                              // over the top from behind him, and let go
        const e = easeOut(atk / 0.32), ph = lerp(Math.PI * 1.05, -0.28, e), at = function (p) { return [h[0] + Math.cos(p) * L, h[1] + 1 + Math.sin(p) * L * 0.3]; };
        const p0 = at(ph); px = p0[0]; py = p0[1]; const c0 = at(ph + 0.45); cx = lerp(h[0], c0[0], 0.55); cy = lerp(h[1], c0[1], 0.55);
        full = e < 0.72; trail = []; for (let i = 0; i <= 5; i++) trail.push(at(ph + i * 0.22)); ta = 0.5 * (1 - e * 0.6);
      } else {                                       // the empty pouch snaps out ahead, then drops back to his side
        const e = smooth((atk - 0.32) / 0.68);
        px = lerp(fx, px, e); py = lerp(fy, py, e); cx = lerp(h[0] + 8, cx, e); cy = lerp(h[1] - 2.4, cy, e); full = false;
      }
    } else if (cs.q > 0) {                           // the whirl: the cable lags behind the pouch, and a pale wake follows it round
      const q = smooth(cs.q), a = cs.a, L = cs.len;
      px = lerp(px, h[0] + Math.cos(a) * L, q); py = lerp(py, h[1] + Math.sin(a) * L, q);
      cx = lerp(cx, h[0] + Math.cos(a - 0.32) * L * 0.55, q); cy = lerp(cy, h[1] + Math.sin(a - 0.32) * L * 0.55, q);
      full = cs.q > 0.04 || S.cast > 0;
      if (q > 0.4) { ctx.beginPath(); ctx.arc(h[0], h[1], L, a - 0.8 - S.wind * 0.9, a - 0.15); ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.6; ctx.globalAlpha = BASEA * (q - 0.4) * (0.32 + S.wind * 0.4); ctx.stroke(); ctx.globalAlpha = BASEA; ctx.strokeStyle = OUT; ctx.lineWidth = PW; }
    }
    if (trail) { ctx.beginPath(); ctx.moveTo(trail[0][0], trail[0][1]); for (let i = 1; i < trail.length; i++) ctx.lineTo(trail[i][0], trail[i][1]); ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.4; ctx.globalAlpha = BASEA * ta; ctx.stroke(); ctx.globalAlpha = BASEA; ctx.strokeStyle = OUT; ctx.lineWidth = PW; }
    // the cable to where it parts into the pouch's two cords
    let dx = px - cx, dy = py - cy; const d = Math.hypot(dx, dy) || 1; dx /= d; dy /= d;
    const mx = px - dx * 2.6, my = py - dy * 2.6, nx = -dy * 1.5, ny = dx * 1.5;
    const rope3 = function (x0, y0, x1, y1, x2, y2, w) {
      ctx.beginPath(); ctx.moveTo(x0, y0); ctx.quadraticCurveTo(x1, y1, x2, y2);
      ctx.strokeStyle = ro.out; ctx.lineWidth = w + 0.75; ctx.stroke(); ctx.strokeStyle = rope; ctx.lineWidth = w; ctx.stroke();
    };
    rope3(h[0], h[1], cx, cy, mx, my, 1.15);
    ctx.setLineDash([0.55, 0.75]); ctx.strokeStyle = ro.lo; ctx.lineWidth = 0.55; ctx.stroke(); ctx.setLineDash([]);          // the lay of the cable
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(mx, my); ctx.lineTo(px + nx * s * 0.9, py + ny * s * 0.9); ctx.strokeStyle = ro.out; ctx.lineWidth = 1.2; ctx.stroke(); ctx.strokeStyle = rope; ctx.lineWidth = 0.6; ctx.stroke(); }
    ctx.strokeStyle = OUT; ctx.lineWidth = PW;
    // the pouch, and the stone in it
    SV(ctx); ctx.translate(px, py); RT(ctx, Math.atan2(dy, dx));
    if (full) {
      ell(ctx, -0.3, 0, 2.0, 2.9, P.leatherD);
      const rk = T8(S), r8 = tones(rk);
      ctx.beginPath(); for (let i = 0; i < 8; i++) { const a = i * TAU / 8, rr = 2.5 + ((i * 37 + S.id) % 5) * 0.16; ctx.lineTo(0.6 + Math.cos(a) * rr, Math.sin(a) * rr); } ctx.closePath(); FS(ctx, rk);
      curve(ctx, -0.4, -1.2, 0.8, -0.2, 0.4, 1.4, r8.lo, 0.4, 0.6); dot(ctx, 0.0, -0.9, 0.55, r8.hi);
    } else { ell(ctx, 0, 0, 1.3, 2.6, P.leatherD); curve(ctx, 0, -1.8, 0.6, 0, 0, 1.8, tones(P.leatherD).hi, 0.35, 0.6); }
    RS(ctx);
    if (S.down) { ctx.beginPath(); for (let i = 0; i < 8; i++) { const a = i * TAU / 8, rr = 2.6 + ((i * 37 + S.id) % 5) * 0.16; ctx.lineTo(h[0] + 13 + Math.cos(a) * rr, h[1] - 2 + Math.sin(a) * rr); } ctx.closePath(); FS(ctx, T8(S)); }      // the stone rolled away
    ring(ctx, h[0], h[1], 1.9, 1.9, rope, 0.8);                               // the cable's end, wound round his fist
  }

  // ---------------- creatures, mounts and machines ----------------
  function qbody0(ctx, S, o) {
    const P = S.P, L = o.len, W = o.wid;
    ell(ctx, 0, 0, L, W, P.cloth);
    ell(ctx, -L * 0.25, 0, L * 0.5, W * 0.62, P.clothL);
    if (!o.stripes) { const lo = tones(P.cloth).lo; for (const fx of [-0.62, -0.44, 0.5, 0.66]) { const hh = W * Math.sqrt(1 - fx * fx) * 0.8; seg(ctx, fx * L, -hh, fx * L + 0.5, hh, lo, 0.34, 0.5); } seg(ctx, -L * 0.72, 0, L * 0.4, 0, lo, 0.4, 0.35); }      // the folds of a thick hide, the line of the spine
    if (o.stripes) for (const fx of [-0.66, -0.4, -0.14, 0.12, 0.38]) {       // a tiger's coat: dark bars in from either flank
      const sx = fx * L, hh = W * Math.sqrt(1 - fx * fx) * 0.92;
      for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(sx, s * hh); ctx.lineTo(sx - 0.7, s * hh * 0.3); ctx.strokeStyle = P.trim; ctx.lineWidth = 1.25; ctx.lineCap = 'round'; ctx.stroke(); ctx.lineCap = 'butt'; }
    }
  }
  // what lies along the back and does not rise and fall with the body: a collar, a ridge of bristles
  function qback0(ctx, S, o) {
    const P = S.P, L = o.len, W = o.wid;
    if (o.collar) line(ctx, L * 0.55, -W * 0.8, L * 0.55, W * 0.8, P.trim, 1.3);
    if (o.bristle) { for (let i = 0; i < 6; i++) poly(ctx, [-L * 0.7 + i * L * 0.24, -0.9, -L * 0.7 + i * L * 0.24 - 1.4, 0, -L * 0.7 + i * L * 0.24, 0.9], P.clothD, true); }
  }
  // A head about the middle of its skull. The muzzle gapes with the bite, so st picks what is painted: 0 all of it,
  // 1 the ears and skull under the muzzle, 2 the muzzle, 3 what lies over it (nose, eyes, teeth once they show, tusks, horns)
  function qhead0(ctx, S, o, bite, st) {
    const P = S.P, fur = P.cloth, dark = P.clothD, h = o.head;
    const U = st === 0 || st === 1, M = st === 0 || st === 2, O = st === 0 || st === 3;
    if (o.stripes) { ctx.strokeStyle = P.trim; ctx.lineWidth = 1.25; ctx.lineCap = 'butt'; }       // a tiger's head is inked with the pen its stripes were
    if (U) {
      for (const s of [-1, 1]) { if (o.round) ell(ctx, -1.6, s * 3.2, 1.6, 1.6, dark); else poly(ctx, [-2.6, s * 2, -3.4, s * 4.8, -0.4, s * 3.2], dark); }
      ell(ctx, 0, 0, 3.9 * h, 3.5 * h, fur);
    }
    if (M) ell(ctx, 3.3 * h, 0, 2.2 * h, 1.8 * h + bite * 0.8, P.clothL);
    if (O) {
      ell(ctx, 4.9 * h, 0, 0.8, 0.9, '#1a1414');
      ctx.fillStyle = '#1a1414'; ctx.beginPath(); ctx.arc(1, -1.7 * h, 0.55, 0, TAU); ctx.arc(1, 1.7 * h, 0.55, 0, TAU); ctx.fill();
      if (bite > 0.3) { ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(4.4 * h, -1.5 * h, 0.5, 0, TAU); ctx.arc(4.4 * h, 1.5 * h, 0.5, 0, TAU); ctx.fill(); }
      if (o.tusks) for (const s of [-1, 1]) poly(ctx, [2.4 * h, s * 1.7, 5.6 * h, s * 3.4, 3.6 * h, s * 1.2], S.T('#f0ead0'));
      if (o.eye && !S.down) { glow(ctx, 1, -1.7 * h, 1.3, o.eye, 0.5); glow(ctx, 1, 1.7 * h, 1.3, o.eye, 0.5); glow(ctx, 1, -1.7 * h, 0.5, o.eye, 1); glow(ctx, 1, 1.7 * h, 0.5, o.eye, 1); }
      if (o.horns) for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(-0.6, s * 3 * h); ctx.quadraticCurveTo(0.4, s * 7 * h, 4.6 * h, s * 6.2 * h); ctx.strokeStyle = OUT; ctx.lineWidth = 2.2; ctx.stroke(); ctx.strokeStyle = S.T('#f0ead0'); ctx.lineWidth = 1.2; ctx.stroke(); }
      if (o.flap) for (const s of [-1, 1]) { ell(ctx, -1.4, s * 4.4 * h, 2.4 * h, 3 * h, dark); ell(ctx, -1.5, s * 4.5 * h, 1.5 * h, 2 * h, fur); seg(ctx, -1.5, s * 3 * h, -1.9, s * 6 * h, tones(fur).lo, 0.3, 0.6); }      // the ear's inner side, a vein in it
    }
    ctx.strokeStyle = OUT; ctx.lineWidth = PW; ctx.lineCap = 'round';
  }
  function wing(ctx, s, flap, len, cols, bat) {
    // one wing from the shoulder: s is -1 (left) or 1 (right); flap -1..1 folds it
    const f = 0.84 + flap * 0.16, sweep = flap * 2.2;
    ctx.beginPath(); ctx.moveTo(2, s * 2);
    if (bat) {
      ctx.lineTo(6 - sweep, s * len * 0.55 * f); ctx.lineTo(2.5 - sweep, s * len * f);
      ctx.quadraticCurveTo(-1, s * len * 0.8 * f, -3.5 - sweep, s * len * 0.84 * f); ctx.quadraticCurveTo(-3, s * len * 0.6 * f, -7 - sweep, s * len * 0.6 * f);
      ctx.quadraticCurveTo(-5, s * len * 0.36 * f, -8.5, s * len * 0.3 * f); ctx.quadraticCurveTo(-5, s * 3, -4, s * 1.5);
    } else {
      ctx.quadraticCurveTo(5 - sweep, s * len * 0.55 * f, 2.4 - sweep, s * len * f);
      for (let i = 1; i <= 5; i++) { const k = i / 5; ctx.lineTo(2.4 - sweep - k * 9 + 1.3, s * len * f * (1 - k * 0.78) + s * 0.4); ctx.lineTo(2.4 - sweep - k * 9, s * len * f * (1 - k * 0.8)); }
      ctx.lineTo(-4, s * 1.5);
    }
    ctx.closePath(); FS(ctx, cols[0]);
    if (bat) { for (const k of [0.84, 0.6, 0.3]) line(ctx, 3, s * 2.4, (k === 0.3 ? -8.5 : k === 0.6 ? -7 - sweep : -3.5 - sweep), s * len * k * f, cols[1], 0.8); line(ctx, 2, s * 2, 6 - sweep, s * len * 0.55 * f, cols[1], 1.3); line(ctx, 6 - sweep, s * len * 0.55 * f, 2.5 - sweep, s * len * f, cols[1], 1.1); }
    else { ctx.beginPath(); ctx.moveTo(2, s * 2.6); ctx.quadraticCurveTo(4 - sweep, s * len * 0.5 * f, 1.6 - sweep, s * len * 0.86 * f); ctx.lineTo(-1, s * len * 0.5 * f); ctx.closePath(); ctx.fillStyle = cols[1]; ctx.fill(); }
  }
  function rider(ctx, S, kit, x, y, sc) {
    SV(ctx); ctx.translate(x, y); ctx.scale(sc, sc);
    const P0 = S.P, px = PXU, tr = TIER; S.P = palette(kit, S.T, S.id, S.u.forge);
    if (BAKE) { PXU *= sc; TIER = tierOf(PXU); }           // a rider is drawn smaller than the mount: so are the pictures of their parts
    human(ctx, S, kit); S.P = P0; PXU = px; TIER = tr;
    RS(ctx); ctx.strokeStyle = OUT; ctx.lineWidth = PW;
  }

  const CUSTOM = {
    hound: function (ctx, S) { quadruped(ctx, S, { len: 7.4, wid: 3.6, head: 0.85, paw: 0.85, tail: 1, wags: 1, collar: 1 }); },
    bear: function (ctx, S) { quadruped(ctx, S, { len: 9, wid: 5.6, head: 1.15, paw: 1.3, round: 1, gait: 'roll' }); },
    knight: function (ctx, S) {
      const P = S.P, T = S.T, walk = S.walk, t = S.t, id = S.id, charge = S.atk >= 0 ? Math.sin(S.atk * Math.PI) : 0;
      const hide = T('#7a5a3c'), mane = T('#3a2a1c');
      ctx.translate(charge * 2.4, 0);
      for (const s of [-1, 1]) { ell(ctx, 6.6 + walk * s * 3.4, s * 4.9, 2.4, 1.6, '#2a2018'); ell(ctx, -6.6 - walk * s * 3.4, s * 4.9, 2.4, 1.6, '#2a2018'); }
      ctx.beginPath(); ctx.moveTo(-10.4, 0); ctx.quadraticCurveTo(-14, Math.sin(t * 7 + id) * 2.4, -16.5, Math.sin(t * 7 + id + 1) * 3.6); ctx.strokeStyle = OUT; ctx.lineWidth = 3; ctx.stroke(); ctx.strokeStyle = mane; ctx.lineWidth = 1.9; ctx.stroke(); ctx.strokeStyle = OUT; ctx.lineWidth = PW;
      ell(ctx, -0.5, 0, 10.6, 5, hide);                                              // the horse
      ell(ctx, -1.6, 0, 8.4, 5.3, P.cloth);                                           // caparison
      ctx.beginPath(); ctx.ellipse(-1.6, 0, 6.8, 4, 0, 0, TAU); ctx.strokeStyle = P.trim; ctx.lineWidth = 0.8; ctx.stroke(); ctx.strokeStyle = OUT;
      limb(ctx, 8.6, 0, 13 + walk * 0.6, 0, 4.2, hide);                               // neck
      line(ctx, 8.4, 0, 13, 0, mane, 1.3);
      ell(ctx, 15.2 + walk * 0.6, 0, 3.3, 2.2, T('#8a6a48'));
      ell(ctx, 14.6 + walk * 0.6, 0, 2.2, 2.4, P.steel);                              // chamfron
      for (const s of [-1, 1]) poly(ctx, [12.6, s * 1.4, 11.4, s * 3, 13.6, s * 2.2], hide);
      rider(ctx, S, SUB.knightRider, -1.6, 0, 0.74);
    },
    griffin: function (ctx, S) {
      const P = S.P, T = S.T, t = S.t, id = S.id, flap = S.down ? -0.6 : Math.sin(t * 7.5 + id), strike = S.atk >= 0 ? Math.sin(S.atk * Math.PI) : 0;
      ctx.translate(strike * 3, 0);
      ctx.beginPath(); ctx.moveTo(-9, 0); ctx.quadraticCurveTo(-13, Math.sin(t * 5 + id) * 2, -15.5, Math.sin(t * 5 + id + 1) * 3); ctx.strokeStyle = OUT; ctx.lineWidth = 2.4; ctx.stroke(); ctx.strokeStyle = P.cloth; ctx.lineWidth = 1.4; ctx.stroke(); ctx.strokeStyle = OUT; ctx.lineWidth = PW;
      ell(ctx, -16, Math.sin(t * 5 + id + 1) * 3.2, 1.6, 1.3, T('#6a4a2a'));
      for (const s of [-1, 1]) wing(ctx, s, flap, 17, [P.cloth, P.trim]);
      for (const s of [-1, 1]) { ell(ctx, -6.5, s * 3.6, 2.2, 1.6, P.clothD); poly(ctx, [7, s * 2.4, 11.5 + strike * 3, s * 3.4, 10.5 + strike * 3, s * 4.6, 7.4, s * 4], T('#e8b83a')); }
      ell(ctx, -2, 0, 8.6, 4.4, P.cloth);
      ell(ctx, 5.4, 0, 4, 3.7, P.trim);                                                // feathered chest
      ell(ctx, 9.6 + strike * 1.5, 0, 3, 2.7, T('#fbf8ee'));
      poly(ctx, [11.6 + strike * 1.5, -1.3, 15.4 + strike * 2.4, 0, 11.6 + strike * 1.5, 1.3], T('#e8a82a'));
      ctx.fillStyle = '#1a1414'; ctx.beginPath(); ctx.arc(10.4 + strike * 1.5, -1.5, 0.5, 0, TAU); ctx.arc(10.4 + strike * 1.5, 1.5, 0.5, 0, TAU); ctx.fill();
      if (!S.k.noRider) rider(ctx, S, SUB.griffinRider, -2.6, 0, 0.5);
    },
    phoenix: function (ctx, S) {
      const P = S.P, T = S.T, t = S.t, id = S.id, flap = S.down ? -0.6 : Math.sin(t * 8 + id), strike = S.atk >= 0 ? Math.sin(S.atk * Math.PI) : 0;
      if (!S.down) glow(ctx, 0, 0, 15 + Math.sin(t * 5) * 1.2, '#ff8a20', 0.16);
      for (let i = -1; i <= 1; i++) {                                                   // tail plumes of fire
        ctx.beginPath(); ctx.moveTo(-4, i * 1.4); ctx.quadraticCurveTo(-11, i * 4 + Math.sin(t * 6 + i + id) * 2.4, -17 - (i ? 0 : 3), i * 6 + Math.sin(t * 6 + i + id + 1) * 3.6);
        ctx.strokeStyle = T('#ff5a1e'); ctx.lineWidth = 2.6; ctx.stroke(); ctx.strokeStyle = T('#ffd04a'); ctx.lineWidth = 1; ctx.stroke();
      }
      ctx.strokeStyle = OUT; ctx.lineWidth = PW;
      for (const s of [-1, 1]) wing(ctx, s, flap, 17, [T('#ff6a1e'), T('#ffc23a')]);
      ell(ctx, -0.5, 0, 6.4, 3.6, P.cloth); ell(ctx, 1, 0, 3.6, 2.2, T('#ffe08a'));
      ell(ctx, 7 + strike * 2, 0, 2.6, 2.3, T('#ffb03a'));
      poly(ctx, [8.8 + strike * 2, -1, 12 + strike * 3, 0, 8.8 + strike * 2, 1], T('#fff0a0'));
      for (let i = -1; i <= 1; i++) line(ctx, 5.6 + strike * 2, i * 1.2, 2.6 + strike * 2, i * 2.6 + Math.sin(t * 9 + i) * 0.6, T('#ff5a1e'), 0.9);
      if (!S.down) for (let i = 0; i < 4; i++) { const ph = (t * 1.3 + i * 0.25 + id * 0.1) % 1; glow(ctx, -6 - ph * 12, Math.sin(i * 2.4 + t * 3) * 6, 1.1 * (1 - ph) + 0.3, i % 2 ? '#ffd04a' : '#ff7a2a', 1 - ph); }
    },
    dragon: function (ctx, S) {
      const P = S.P, T = S.T, t = S.t, id = S.id, flap = S.down ? -0.6 : Math.sin(t * 5 + id), bite = S.atk >= 0 ? Math.sin(Math.min(1, S.atk * 1.5) * Math.PI) : 0, rear = S.wind;
      const belly = P.trim, mem = T(mix(S.k.cloth, '#2a0a08', 0.45));
      // tail: a chain of shrinking segments that sways
      for (let i = 9; i >= 0; i--) { const k = i / 9; ell(ctx, -6 - k * 13, Math.sin(t * 3.4 + id - k * 3.2) * k * 4.6, 3.6 * (1 - k * 0.78), 3 * (1 - k * 0.78), i % 2 ? P.cloth : P.clothD); }
      poly(ctx, [-19.5, Math.sin(t * 3.4 + id - 3.2) * 4.6 - 1.8, -23, Math.sin(t * 3.4 + id - 3.6) * 5, -19.5, Math.sin(t * 3.4 + id - 3.2) * 4.6 + 1.8], belly);
      if (!S.k.noWings) for (const s of [-1, 1]) wing(ctx, s, flap, S.k.wingLen || 19, [mem, P.clothD], true);
      if (S.k.noWings) {      // a wyrm walks (user, 2026-12-21: it seemed to hover): legs sprawled as a lizard's, stepping in diagonal pairs, a foot lifted as it swings forward
        const amp = S.down ? 0 : Math.min(1, Math.hypot(S.walk, S.bounce)), ph = (S.step || 0) * 0.8;
        for (const s of [-1, 1]) for (const fore of [1, 0]) {
          const a = ph + (fore ? 0 : Math.PI) + (s > 0 ? Math.PI : 0), sw = Math.sin(a) * amp, up = Math.max(0, Math.cos(a)) * amp;
          const hx = fore ? 4.2 : -4.8, fx = hx + 1 + sw * 3.6, fy = s * (7.4 - up * 1.1);
          limb(ctx, hx, s * 3.2, fx - 0.5, fy, 2.6, P.clothD);
          ell(ctx, fx, fy, 2 + up * 0.3, 1.6 + up * 0.2, P.clothD);
          for (const c of [-1, 0, 1]) line(ctx, fx + 1.3, fy + c * 0.75, fx + 2.4, fy + c * 1.1, '#f0e6c8', 0.55);
        }
      } else for (const s of [-1, 1]) { ell(ctx, 4.6, s * 4.6, 2.6, 1.9, P.clothD); ell(ctx, -5, s * 4.4, 2.8, 2, P.clothD); }
      ell(ctx, -1, 0, 8.4, 4.9, P.cloth);
      for (let i = -3; i <= 3; i++) poly(ctx, [i * 2.2 - 1.6, -1, i * 2.2 - 0.6, 0, i * 2.2 - 1.6, 1], belly, true);     // ridge
      const nx = 6.5 + bite * 4 - rear * 2;
      limb(ctx, 5.4, 0, nx + 3, 0, 4.6, P.cloth);
      for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(nx + 3.4, s * 1.8); ctx.quadraticCurveTo(nx + 0.5, s * 4.4, nx - 1.6, s * 5.2); ctx.strokeStyle = OUT; ctx.lineWidth = 1.9; ctx.stroke(); ctx.strokeStyle = T('#f0e6c8'); ctx.lineWidth = 1; ctx.stroke(); }
      ctx.strokeStyle = OUT; ctx.lineWidth = PW;
      ell(ctx, nx + 5, 0, 3.9, 3.1, P.cloth);
      ell(ctx, nx + 8.4, 0, 2.7, 2 + bite * 0.9, P.clothL);
      ctx.fillStyle = S.down ? '#3a3a30' : '#ffe45a'; ctx.beginPath(); ctx.arc(nx + 5.6, -1.9, 0.75, 0, TAU); ctx.arc(nx + 5.6, 1.9, 0.75, 0, TAU); ctx.fill();
      ctx.fillStyle = '#1a1010'; ctx.beginPath(); ctx.arc(nx + 10, -0.8, 0.4, 0, TAU); ctx.arc(nx + 10, 0.8, 0.4, 0, TAU); ctx.fill();
      if (rear > 0.3 || S.cast > 0) glow(ctx, nx + 10.6, 0, 2 + rear * 2 + S.cast * 3, '#ffb040', 0.6);
    },
    seraph: function (ctx, S) {
      const T = S.T, t = S.t, id = S.id, flap = S.down ? -0.6 : Math.sin(t * 4 + id);
      if (!S.down) glow(ctx, 0, 0, 14, '#fff6c0', 0.16);
      for (const s of [-1, 1]) { SV(ctx); RT(ctx, s * -0.5); wing(ctx, s, flap * 0.7, 15, [T('#f4efdc'), T('#ffffff')]); RS(ctx); wing(ctx, s, flap, 22, [T('#ffffff'), T('#fff2c4')]); }
      human(ctx, S, S.k);
    },
    golem: function (ctx, S) {
      const P = S.P, t = S.t, walk = S.walk, atk = S.atk, wind = S.wind;
      const slam = atk >= 0 ? (atk < 0.35 ? easeOut(atk / 0.35) : 1 - smooth((atk - 0.35) / 0.65)) : 0;
      const stone = P.cloth, dark = P.clothD, lite = P.clothL, eye = S.k.trim, pulse = S.down ? 0 : 0.6 + Math.sin(t * 3) * 0.25;
      ell(ctx, 1 + walk * 3, -4.4, 3.2, 2.4, dark); ell(ctx, 1 - walk * 3, 4.4, 3.2, 2.4, dark);
      // arms: boulders for fists
      const rf = [lerp(4 + walk * 1.5, 13, slam) - wind * 4, lerp(9.4, 4.5, slam)], lf = [4 - walk * 1.5, -9.4];
      limb(ctx, 0, 8.4, rf[0], rf[1], 4.4, dark); limb(ctx, 0, -8.4, lf[0], lf[1], 4.4, dark);
      poly(ctx, [-5.6, -7.6, 3.6, -8.4, 6.2, -3, 6.2, 3, 3.6, 8.4, -5.6, 7.6, -7.2, 0], stone);
      line(ctx, -5, -3, -1, -1.4, dark, 0.7); line(ctx, -1, -1.4, -2.4, 2.6, dark, 0.7); line(ctx, 2, 5, 4.4, 2.4, dark, 0.7);
      ell(ctx, -0.6, -9, 4, 3.5, lite); ell(ctx, -0.6, 9, 4, 3.5, lite);
      // the rune on its back burns as it works
      const rune = S.k.rune || '#7ff0e4';
      if (pulse) { ctx.globalAlpha = pulse; line(ctx, -4.6, 0, -2, -2.2, rune, 0.9); line(ctx, -2, -2.2, -2, 2.2, rune, 0.9); line(ctx, -2, 2.2, -4.6, 0, rune, 0.9); ctx.globalAlpha = BASEA; }
      if (S.k.cracks && pulse) { ctx.globalAlpha = pulse; for (const q of [[-5, -5, -2, -3.4, 0.4, -6], [1, 5.6, 3, 3, 5, 5], [-5.6, 3, -3.6, 5, -1.6, 4.4], [2, -6.4, 4.4, -4.4, 5.4, -1.6]]) { line(ctx, q[0], q[1], q[2], q[3], S.k.cracks, 1); line(ctx, q[2], q[3], q[4], q[5], S.k.cracks, 1); } ctx.globalAlpha = BASEA; glow(ctx, rf[0], rf[1], 3, S.k.cracks, 0.3); glow(ctx, lf[0], lf[1], 3, S.k.cracks, 0.3); }
      if (S.k.core) { if (pulse) glow(ctx, -0.6, 0, 5.4, S.k.core, 0.3 + pulse * 0.2); ell(ctx, -0.6, 0, 3.2, 3.6, '#08040e'); if (pulse) { ctx.beginPath(); ctx.arc(-0.6, 0, 2 + Math.sin(t * 2) * 0.5, t * 1.5, t * 1.5 + 4); ctx.strokeStyle = S.k.core; ctx.lineWidth = 0.8; ctx.stroke(); ctx.strokeStyle = OUT; } }
      for (const f of [lf, rf]) { ctx.beginPath(); for (let i = 0; i < 7; i++) { const a = i * TAU / 7 + 0.3, rr = 3.9 + (i % 2) * 0.7; ctx.lineTo(f[0] + Math.cos(a) * rr, f[1] + Math.sin(a) * rr); } ctx.closePath(); FS(ctx, lite); }
      if (slam > 0.8) { ctx.beginPath(); ctx.arc(rf[0] + 2, rf[1], 5 + (1 - slam) * 20, -1, 1); ctx.strokeStyle = 'rgba(255,255,255,0.6)'; ctx.lineWidth = 1; ctx.stroke(); ctx.strokeStyle = OUT; ctx.lineWidth = PW; }
      ctx.beginPath(); ctx.rect(-1, -3, 5.6, 6); FS(ctx, lite);
      if (pulse) { glow(ctx, 3.6, 0, 2.6, eye, 0.35 * pulse); line(ctx, 3.6, -1.8, 3.6, 1.8, eye, 1.1); }
    },
    treant: function (ctx, S) {
      const P = S.P, T = S.T, t = S.t, id = S.id, walk = S.walk, atk = S.atk, wind = S.wind;
      const slam = atk >= 0 ? (atk < 0.35 ? easeOut(atk / 0.35) : 1 - smooth((atk - 0.35) / 0.65)) : 0;
      const bark = T(S.k.bark || '#5a4028'), barkD = T(mix(S.k.bark || '#5a4028', '#000000', 0.35)), sway = Math.sin(t * 1.3 + id) * 0.5;
      for (let i = 0; i < 6; i++) { const a = i * TAU / 6 + 0.4, l = 7.5 + (i % 2) * 2 + (i % 2 ? walk : -walk) * 1.4; limb(ctx, Math.cos(a) * 3, Math.sin(a) * 3, Math.cos(a) * l, Math.sin(a) * l, 1.5, barkD); }
      const reach = lerp(8, 14.5, slam) - wind * 3;
      for (const s of [-1, 1]) {
        const hx = s > 0 ? reach : 8 - walk * s, hy = s * lerp(8.4, s > 0 ? 4 : 8.4, slam);
        limb(ctx, 0, s * 5, hx, hy, 3, bark);
        for (let i = -1; i <= 1; i++) line(ctx, hx, hy, hx + 2.6, hy + i * 1.7, barkD, 0.9);
      }
      ell(ctx, 0, 0, 5.6, 5.4, bark);
      // the crown: clumps of leaves that breathe
      const greens = [P.clothD, P.cloth, P.clothL];
      for (let i = 0; i < 7; i++) { const a = i * TAU / 7 + sway * 0.08, rr = 5.4; ell(ctx, -1.6 + Math.cos(a) * rr, Math.sin(a) * rr * 1.15, 3.9 + (i % 3) * 0.4, 3.7, greens[i % 3]); }
      ell(ctx, -1.6 + sway * 0.4, sway * 0.4, 4.6, 4.6, P.cloth);
      glow(ctx, -2.6, -1.6, 1.6, '#ffffff', 0.14);
      if (!S.down) { ctx.fillStyle = S.k.trim; ctx.beginPath(); ctx.arc(4.2, -1.8, 0.8, 0, TAU); ctx.arc(4.2, 1.8, 0.8, 0, TAU); ctx.fill(); glow(ctx, 4.2, -1.8, 1.6, S.k.trim, 0.3); glow(ctx, 4.2, 1.8, 1.6, S.k.trim, 0.3); }
    },
    ballista: function (ctx, S) {
      const P = S.P, T = S.T, atk = S.atk, pull = atk >= 0 ? Math.max(0, 1 - atk * 8) : S.ready ? clamp01(1 - S.u.atkT / 1.4) : 0;
      const kick = atk >= 0 ? Math.sin(Math.min(1, atk * 2.5) * Math.PI) : 0, quiv = atk >= 0 ? Math.sin(atk * 40) * 1.6 * (1 - atk) : 0;
      if (!S.down) rider(ctx, S, SUB.crew, -12.5, 4, 0.56);
      ctx.translate(-kick * 1.8, 0);
      for (const s of [-1, 1]) { ctx.beginPath(); ctx.rect(-6.4, s * 6.2 - 1.2, 6.4, 2.4); FS(ctx, '#3a2c20'); }
      ctx.beginPath(); ctx.rect(-9.5, -2.2, 18, 4.4); FS(ctx, P.cloth);
      line(ctx, -8.6, 0, 7.6, 0, P.clothD, 1); ctx.beginPath(); ctx.rect(-5, -4.8, 3, 9.6); FS(ctx, P.clothD);
      const flex = 1 + pull * 0.4, wood = T('#6a4a2a');
      ctx.beginPath(); ctx.moveTo(4 - flex * 2.6, -11.6); ctx.quadraticCurveTo(10, 0, 4 - flex * 2.6, 11.6); ctx.strokeStyle = OUT; ctx.lineWidth = 3; ctx.stroke(); ctx.strokeStyle = wood; ctx.lineWidth = 1.9; ctx.stroke();
      const nx = 4 - flex * 2.6 - pull * 9 + quiv;
      ctx.beginPath(); ctx.moveTo(4 - flex * 2.6, -11.6); ctx.lineTo(nx, 0); ctx.lineTo(4 - flex * 2.6, 11.6); ctx.strokeStyle = 'rgba(240,236,220,0.9)'; ctx.lineWidth = 0.6; ctx.stroke(); ctx.strokeStyle = OUT; ctx.lineWidth = PW;
      if (pull > 0.12 && atk < 0) { line(ctx, nx, 0, nx + 17, 0, wood, 1.3); poly(ctx, [nx + 16.5, -1.7, nx + 21, 0, nx + 16.5, 1.7], P.steel); }
    },
    bombard: function (ctx, S) {
      const P = S.P, T = S.T, atk = S.atk, kick = atk >= 0 ? (atk < 0.15 ? atk / 0.15 : 1 - smooth((atk - 0.15) / 0.85)) : 0;
      if (!S.down) rider(ctx, S, SUB.dwarfCrew, -12, -5.4, 0.58);
      ctx.translate(-kick * 3.4, 0);
      for (const s of [-1, 1]) ell(ctx, -1.5, s * 7.6, 3.6, 1.7, '#3a2c20');
      ctx.beginPath(); ctx.rect(-8.5, -5.6, 13, 11.2); FS(ctx, P.cloth);
      line(ctx, -5, -5.6, -5, 5.6, '#2a2420', 1.2); line(ctx, 1, -5.6, 1, 5.6, '#2a2420', 1.2);
      ctx.beginPath(); ctx.moveTo(-5.4, -3.9); ctx.lineTo(9, -4.4); ctx.lineTo(9, 4.4); ctx.lineTo(-5.4, 3.9); ctx.quadraticCurveTo(-7.4, 0, -5.4, -3.9); ctx.closePath(); FS(ctx, T('#2e2e34'));
      for (const x of [-2.4, 3, 8]) line(ctx, x, -4.2, x, 4.2, P.trim, 1.1);
      ell(ctx, 9.2, 0, 1.5, 3.3, '#0e0e12');
      glow(ctx, 1, -1.8, 1.6, '#ffffff', 0.16);
      if (atk >= 0 && atk < 0.3) { const f = 1 - atk / 0.3; poly(ctx, [10, -2, 10 + 13 * f, -5 * f, 10 + 8 * f, 0, 10 + 13 * f, 5 * f, 10, 2], '#ffe9a0', true); glow(ctx, 12, 0, 6 * f, '#ffb040', 0.7); }
      if (atk >= 0) for (let i = 0; i < 3; i++) glow(ctx, 12 + atk * (8 + i * 5), (i - 1) * 3.4 * atk, 3 + atk * 4, '#c8c8c8', (1 - atk) * 0.5);
    },
  };

  // ================= the other side: everything that comes down the road at you =================
  const GOB = '#7fae48', ORC = '#6f8f4e', BONE = '#e4e4d0';
  Object.assign(SUB, {
    highwayRider: { cloth: '#4a3a5a', trim: '#c8b070', armor: 'leather', head: 'tricorn', weapon: 'sword', back: 'cloak', mounted: 1 },
    baronRider: { cloth: '#2e2226', trim: '#c83a2a', armor: 'plate', head: 'great', weapon: 'lance', off: 'kite', back: 'cloak', mounted: 1 },
    goblinRider: { cloth: '#6a5a3a', trim: '#d8c890', armor: 'leather', head: 'bald', weapon: 'spear', skin: GOB, ears: 1, mounted: 1 },
    orcRider: { cloth: '#4a5a3a', trim: '#d8c890', armor: 'fur', head: 'topknot', weapon: 'spear', skin: ORC, tusks: 1, hair: '#1e1a18', mounted: 1 },
    deathRider: { cloth: '#2a2a3a', trim: '#7ad0ff', armor: 'plate', head: 'horned', weapon: 'lance', back: 'cloak', eyes: '#7ad0ff', mounted: 1 },
  });
  Object.assign(KITS, {
    // the Moneylender's collectors: black and grey, his gold on their trim
    collector_chief: { cloth: '#2e2a36', trim: '#e0b040', armor: 'plate', head: 'tricorn', weapon: 'hammer', back: 'cloak', build: 1.14 },
    collector_enforcer: { cloth: '#4a4658', trim: '#e0b040', armor: 'mail', head: 'kettle', weapon: 'mace', off: 'round' },
    collector_bailiff: { cloth: '#5a5040', trim: '#e0b040', armor: 'leather', head: 'hat', weapon: 'xbow', back: 'pouch' },
    collector_reaver: { cloth: '#3a3440', trim: '#e0b040', armor: 'leather', head: 'mask', weapon: 'daggers', back: 'cloak' },
    // the king's road
    thug: { cloth: '#8a5a3c', trim: '#3a2a1c', armor: 'leather', head: 'cap', weapon: 'club' },
    bandit_archer: { cloth: '#7a6a3c', trim: '#c8b890', armor: 'leather', head: 'hood', weapon: 'bow', back: 'quiver' },
    wolf: { custom: 'wolf', cloth: '#6e6e72', trim: '#3a3a3e' },
    boar: { custom: 'boar', cloth: '#5a4030', trim: '#2a1c14' },
    poacher: { cloth: '#5f7a4a', trim: '#d8c8a0', armor: 'fur', head: 'cap', weapon: 'bow', back: 'quiver' },
    brute: { cloth: '#6a3c2a', trim: '#2a1c14', armor: 'bare', head: 'bald', weapon: 'hammer', build: 1.14, paint: '#2a1c14' },
    highwayman: { custom: 'mount', fit: 0.84, cloth: '#4a3a5a', trim: '#c8b070', mount: { hide: '#3a2c24', mane: '#18120e', rider: 'highwayRider' } },
    bandit_captain: { cloth: '#a03a2a', trim: '#f0c860', armor: 'mail', head: 'feather', weapon: 'sword', off: 'banner', back: 'cloak' },
    robber_baron: { custom: 'mount', fit: 0.8, cloth: '#8a1a1a', trim: '#f0c860', mount: { hide: '#1e1a1c', mane: '#0c0a0a', capa: 1, chamfron: 1, rider: 'baronRider' } },
    // the wildwood
    spiderling: { custom: 'spider', fit: 0.8, cloth: '#3a3a3a', trim: '#a03a2a', sp: { abd: 0.8 } },
    venom_spider: { custom: 'spider', fit: 0.8, cloth: '#4a6a2a', trim: '#d8f040', sp: { abd: 1, mark: 'stripe' } },
    thorn_sprite: { cloth: '#8aa04a', trim: '#d8408a', armor: 'robe', head: 'wild', weapon: 'staff', top: 'leaf', glow: '#c8f070', skin: '#c8d88a', hair: '#4f7a2a', ears: 1 },
    web_spinner: { custom: 'spider', fit: 0.8, cloth: '#b8b8c8', trim: '#6a6a8a', sp: { abd: 1.15, mark: 'web' } },
    wisp: { custom: 'wisp', cloth: '#9af0e0', trim: '#ffffff' },
    shade: { cloth: '#2a2a4a', trim: '#8a8ad8', armor: 'leather', head: 'mask', weapon: 'daggers', back: 'cloak', dark: 1, eyes: '#b0a0ff', ghostly: 0.82 },
    broodmother: { custom: 'spider', fit: 0.78, cloth: '#5a2a4a', trim: '#e8d8c0', sp: { abd: 1.35, mark: 'eggs' } },
    treant_e: { custom: 'treant', cloth: '#3a4a2a', trim: '#e04a30', bark: '#3a2e26' },
    weaver_queen: { custom: 'spider', fit: 0.76, cloth: '#6a1a5a', trim: '#f0c040', sp: { abd: 1.3, mark: 'crown', fang: 1.6 } },
    // the marsh
    goblin: { cloth: '#6a5a3a', trim: '#d8c890', armor: 'leather', head: 'bald', weapon: 'short', skin: GOB, ears: 1, build: 0.94 },
    goblin_slinger: { cloth: '#8a7a3a', trim: '#5a4a2a', armor: 'tunic', head: 'cap', weapon: 'sling', back: 'pouch', skin: GOB, ears: 1, build: 0.94 },
    goblin_bomber: { cloth: '#d86a2a', trim: '#f0e0a0', armor: 'leather', head: 'goggles', weapon: 'bomb', back: 'pack', skin: GOB, ears: 1, hair: '#2a2a1a', build: 0.94 },
    goblin_shaman: { cloth: '#3aa88a', trim: '#f0e0a0', armor: 'robe', head: 'wild', weapon: 'staff', top: 'skull', glow: '#8af0c0', skin: GOB, ears: 1, hair: '#c83a2a' },
    boar_rider: { custom: 'boar', fit: 0.9, cloth: '#5a4030', trim: '#2a1c14', riderKit: 'goblinRider' },
    giant_toad: { custom: 'toad', fit: 0.9, cloth: '#4a8a5a', trim: '#d8e070' },
    bog_hag: { cloth: '#5a4a7a', trim: '#a8e070', armor: 'robe', head: 'hat', weapon: 'staff', top: 'orb', glow: '#a8e070', skin: '#9ab08a' },
    mire_lurker: { cloth: '#3a5a4a', trim: '#8ad0a0', armor: 'bare', head: 'bald', weapon: 'claw', skin: '#4a7a62', eyes: '#f0e070', spikes: '#2a4a3a', paint: '#2a4a3a' },
    bog_troll: { cloth: '#4a6a4a', trim: '#3a2a1c', armor: 'bare', head: 'bald', weapon: 'club', skin: '#6a9a62', ears: 1, tusks: 1, build: 1.14, paint: '#3a5a3a' },
    troll_king: { cloth: '#2a5a3a', trim: '#f0c040', armor: 'bare', paint: '#f0c040', spikes: '#e8e0c8', head: 'bald', weapon: 'club', skin: '#4f8a56', ears: 1, tusks: 1, crown: 1, build: 1.16, back: 'cloak' },
    // the barrows
    skeleton: { cloth: '#d8d8c4', trim: '#8a8a78', armor: 'bone', head: 'skull', weapon: 'sword', off: 'round', skin: BONE },
    skeleton_archer: { cloth: '#c8c8a8', trim: '#8a8a78', armor: 'bone', head: 'skull', weapon: 'bow', back: 'quiver', skin: BONE },
    zombie: { cloth: '#6a7a4a', trim: '#3a3a2a', armor: 'tunic', head: 'bald', weapon: 'claw', skin: '#93a078', clawCol: '#5a5a4a' },
    ghoul: { cloth: '#8a8a9a', trim: '#3a3a4a', armor: 'bare', head: 'bald', weapon: 'claw', skin: '#a8a8b8', eyes: '#ff4a3a', build: 0.96, paint: '#5a5a6a' },
    necromancer_e: { cloth: '#4a2a6a', trim: '#9af0b0', armor: 'robe', head: 'hood', weapon: 'staff', top: 'skull', glow: '#8af0a0', skin: '#c8c8b8' },
    wraith: { custom: 'ghost', cloth: '#a0c0d8', trim: '#e8f6ff', armor: 'robe', head: 'hood', weapon: 'claw', skin: '#d8e8f0', eyes: '#ffffff', clawCol: '#e8f6ff' },
    banshee: { custom: 'ghost', cloth: '#d0d8f0', trim: '#ffffff', armor: 'robe', head: 'circlet', weapon: 'claw', skin: '#eef2ff', hair: '#f4f6ff', eyes: '#7ad0ff', clawCol: '#ffffff' },
    death_knight: { custom: 'mount', fit: 0.84, cloth: '#2a2a3a', trim: '#7ad0ff', mount: { hide: '#d8d8c4', mane: '#5a5a50', bone: 1, eye: '#7ad0ff', rider: 'deathRider' } },
    bone_colossus: { cloth: '#e8e8d0', trim: '#8a8a78', armor: 'bone', head: 'skull', weapon: 'club', skin: BONE, horns: 1.4, hornCol: '#c8c8b0', boneClub: 1, build: 1.16, eyes: '#8af0a0', spikes: '#d8d8c4' },
    barrow_king: { cloth: '#5a3a8a', trim: '#f0c040', armor: 'robe', head: 'skull', weapon: 'staff', top: 'skull', glow: '#b080ff', skin: BONE, crown: 1, eyes: '#b080ff', back: 'cloak' },
    // the white waste
    orc: { cloth: '#5a4a3a', trim: '#c8b890', armor: 'leather', head: 'topknot', weapon: 'axe', off: 'round', skin: ORC, tusks: 1, hair: '#1e1a18' },
    orc_hunter: { cloth: '#7a6a4a', trim: '#e8e0d0', armor: 'fur', head: 'topknot', weapon: 'javelin', back: 'quiver', skin: ORC, tusks: 1, hair: '#1e1a18' },
    ice_wolf: { custom: 'wolf', cloth: '#c8e0f0', trim: '#8ab0c8', eye: '#7ad0ff' },
    orc_berserker: { cloth: '#8a4a3a', trim: '#d8b070', armor: 'bare', head: 'wild', weapon: 'axe2', skin: ORC, tusks: 1, hair: '#8a1a1a', paint: '#c83a2a' },
    harpy: { custom: 'winged', fit: 0.9, cloth: '#a08a9a', trim: '#e8d8e0', armor: 'bare', head: 'wild', weapon: 'claw', skin: '#d8c0b0', hair: '#5a4a5a', wings: { len: 23, cols: ['#8a7486', '#c8b8c4'] }, paint: '#8a7486', clawCol: '#e8c040' },
    warg_rider: { custom: 'wolf', fit: 0.92, cloth: '#3e3a36', trim: '#1e1a18', eye: '#ffb040', big: 1, riderKit: 'orcRider' },
    orc_shaman: { cloth: '#3a8a6a', trim: '#e8e0d0', armor: 'robe', head: 'antler', weapon: 'staff', top: 'spark', glow: '#8af0d0', skin: ORC, tusks: 1 },
    ogre: { cloth: '#7a6a4a', trim: '#5a4630', armor: 'fur', head: 'bald', weapon: 'club', skin: '#b8a078', tusks: 1, build: 1.18 },
    frost_giant: { cloth: '#7aa0c0', trim: '#f0f6ff', armor: 'fur', head: 'wild', weapon: 'boulder', skin: '#a8d0e8', hair: '#f0f6ff', beard: 1, rock: '#c8ecff' },
    frost_jarl: { cloth: '#b8d8f0', trim: '#f0c040', armor: 'plate', head: 'horned', weapon: 'axe2', skin: '#c8e4f4', hair: '#f0f6ff', beard: 1, back: 'cloak', eyes: '#7ad0ff', build: 1.1 },
    // the hellmouth
    cultist: { cloth: '#7a2a3a', trim: '#f0a040', armor: 'robe', head: 'hood', weapon: 'short' },
    imp: { custom: 'winged', fit: 0.92, cloth: '#e05a3a', trim: '#2a1010', armor: 'bare', head: 'bald', weapon: 'claw', skin: '#e06a4a', horns: 0.6, ears: 1, eyes: '#ffe45a', wings: { len: 17, bat: 1, cols: ['#8a2a1a', '#5a1810'] }, tail: 1, paint: '#a83a22' },
    hellhound: { custom: 'wolf', cloth: '#7a221a', trim: '#2a1010', eye: '#ffd040', flame: 1 },
    flame_elemental: { custom: 'elemental', cloth: '#ff8a2a', trim: '#fff0a0' },
    warlock: { cloth: '#5a1a4a', trim: '#ff6ad0', armor: 'robe', head: 'hood', weapon: 'staff', top: 'orb', glow: '#ff6ad0', eyes: '#ff6ad0', horns: 0.8 },
    succubus: { custom: 'winged', fit: 0.9, cloth: '#e03a8a', trim: '#2a1020', armor: 'tunic', head: 'circlet', weapon: 'claw', skin: '#f0b8c8', hair: '#2a1020', horns: 0.7, wings: { len: 21, bat: 1, cols: ['#7a1a4a', '#4a1030'] }, tail: 1, clawCol: '#2a1020' },
    demon_brute: { cloth: '#8a1a1a', trim: '#2a1010', armor: 'bare', head: 'bald', weapon: 'claw', skin: '#a8322a', horns: 1.6, hornCol: '#1e1414', eyes: '#ffd040', build: 1.18, paint: '#5a1414', spikes: '#1e1414', clawCol: '#1e1414' },
    magma_golem: { custom: 'golem', fit: 0.8, cloth: '#4a3028', trim: '#ffb040', rune: '#ff7a20', cracks: '#ff8a2a' },
    pit_lord: { custom: 'winged', fit: 0.8, cloth: '#6a0a0a', trim: '#f0a040', armor: 'bare', head: 'bald', weapon: 'great', skin: '#8a1a14', horns: 2.2, hornCol: '#1a1010', eyes: '#ffe45a', build: 1.12, wings: { len: 25, bat: 1, cols: ['#7a1410', '#3a0808'] }, tail: 1, paint: '#f08a2a', spikes: '#1a1010', flameBlade: 1 },
    // the blight
    blightling: { cloth: '#7a3aa8', trim: '#2a103a', armor: 'bare', head: 'bald', weapon: 'claw', skin: '#9a5ac8', eyes: '#e8ff5a', ears: 1, build: 0.92, paint: '#4a1a6a' },
    void_spitter: { custom: 'eye', cloth: '#a85ad8', trim: '#e8ff5a', tent: 5 },
    corrupted_knight: { cloth: '#3a1a5a', trim: '#c060ff', armor: 'plate', head: 'great', weapon: 'sword', off: 'kite', eyes: '#c060ff', spikes: '#1a0a2a' },
    void_stalker: { cloth: '#1a0a3a', trim: '#c060ff', armor: 'leather', head: 'mask', weapon: 'daggers', back: 'cloak', dark: 1, eyes: '#e8ff5a', ghostly: 0.85 },
    whisperer: { custom: 'ghost', cloth: '#d8a8ff', trim: '#ffffff', armor: 'robe', head: 'hood', weapon: 'claw', skin: '#f0e0ff', eyes: '#e8ff5a', clawCol: '#ffffff' },
    abomination: { cloth: '#6a4a7a', trim: '#2a103a', armor: 'bare', head: 'bald', weapon: 'claw', skin: '#9a7aa8', eyes: '#e8ff5a', build: 1.24, paint: '#5a2a6a', lumps: 1 },
    rift_horror: { custom: 'eye', fit: 0.9, cloth: '#5a1a8a', trim: '#ff5ad0', tent: 9, teeth: 1 },
    blight_hulk: { cloth: '#4a2a6a', trim: '#2a103a', armor: 'bare', head: 'bald', weapon: 'club', skin: '#6a4a94', horns: 1, hornCol: '#1a0a2a', eyes: '#c060ff', build: 1.2, paint: '#2a103a', spikes: '#c060ff' },
    hollow_titan: { custom: 'golem', fit: 0.8, cloth: '#3a2a4e', trim: '#c060ff', rune: '#c060ff', cracks: '#a040f0', core: '#c060ff' },
  });

  // a horse (or what is left of one) and whoever sits on it
  function mtail(ctx, col, ph) {
    ctx.beginPath(); ctx.moveTo(-10.4, 0); ctx.quadraticCurveTo(-14, Math.sin(ph) * 2.4, -16.5, Math.sin(ph + 1) * 3.6);
    ctx.strokeStyle = OUT; ctx.lineWidth = 3; ctx.stroke(); ctx.strokeStyle = col; ctx.lineWidth = 1.9; ctx.stroke(); ctx.strokeStyle = OUT; ctx.lineWidth = PW;
  }
  function mbody(ctx, S, o) {
    const P = S.P, T = S.T;
    ell(ctx, -0.5, 0, 10.6, 5, T(o.hide));
    if (o.bone) { for (let i = -3; i <= 3; i++) line(ctx, i * 2.4 - 0.5, -4, i * 2.4 - 0.5, 4, T('#3a3a40'), 1); line(ctx, -9, 0, 9, 0, T('#3a3a40'), 1.2); }
    if (o.capa) { ell(ctx, -1.6, 0, 8.4, 5.3, P.cloth); ctx.beginPath(); ctx.ellipse(-1.6, 0, 6.8, 4, 0, 0, TAU); ctx.strokeStyle = P.trim; ctx.lineWidth = 0.8; ctx.stroke(); ctx.strokeStyle = OUT; }
    else ell(ctx, -2, 0, 4.4, 4.6, T('#3a2a20'));                                   // saddle
  }
  function mmane(ctx, col) { line(ctx, 8.4, 0, 13, 0, col, 1.3); }
  function mhead(ctx, S, o) { ell(ctx, 15.2, 0, 3.3, 2.2, S.T(mix(o.hide, '#ffffff', 0.12))); if (o.chamfron) ell(ctx, 14.6, 0, 2.2, 2.4, S.P.steel); }
  function mears(ctx, S, o) {
    const hide = S.T(o.hide);
    for (const s of [-1, 1]) poly(ctx, [12.6, s * 1.4, 11.4, s * 3, 13.6, s * 2.2], hide);
    if (o.eye && !S.down) for (const s of [-1, 1]) { glow(ctx, 15.4, s * 1.5, 1.3, o.eye, 0.5); glow(ctx, 15.4, s * 1.5, 0.5, o.eye, 1); }
  }
  function mount(ctx, S, o) {
    const P = S.P, T = S.T, walk = S.walk, t = S.t, id = S.id, charge = S.atk >= 0 ? Math.sin(S.atk * Math.PI) : 0;
    const hide = T(o.hide), mane = T(o.mane), hoof = T('#2a2018');
    const kn = (BAKE || ISO) && BASEA === 1 ? kitN(S.k) : 0;
    ctx.translate(charge * 2.4, 0);
    for (const s of [-1, 1]) { part(ctx, kn, P_PAW, TN, 0, 6.6 + walk * s * 3.4, s * 4.9, paw, 2.4, 1.6, hoof); part(ctx, kn, P_PAW, TN, 0, -6.6 - walk * s * 3.4, s * 4.9, paw, 2.4, 1.6, hoof); }
    mtail(ctx, mane, t * 7 + id);                            // (swishing: painted)
    part(ctx, kn, P_QBODY, TN, 0, 0, 0, mbody, S, o);
    limb(ctx, 8.6, 0, 13 + walk * 0.6, 0, 4.2, hide);        // the neck reaches with the stride (painted)
    if (!o.bone) part(ctx, kn, P_QBACK, TN, 0, 0, 0, mmane, mane);
    part(ctx, kn, P_QHEAD, kn ? pvOf(P, 4) : 0, 0, walk * 0.6, 0, mhead, S, o);
    part(ctx, kn, P_MEARS, TN, 0, 0, 0, mears, S, o);
    rider(ctx, S, SUB[o.rider], -1.6, 0, 0.74);
  }
  CUSTOM.knight = function (ctx, S) { mount(ctx, S, { hide: '#7a5a3c', mane: '#3a2a1c', capa: 1, chamfron: 1, rider: 'knightRider' }); };
  CUSTOM.mount = function (ctx, S) { mount(ctx, S, S.k.mount); };
  CUSTOM.tiger = function (ctx, S) { quadruped(ctx, S, { len: 9.2, wid: 4.4, head: 1.08, paw: 1.1, tail: 1, round: 1, stripes: 1, eye: S.k.eye }); };
  CUSTOM.wolf = function (ctx, S) { const k = S.k, b = k.big ? 1.25 : 1; quadruped(ctx, S, { len: 7.8 * b, wid: 3.7 * b, head: 0.9 * b, paw: 0.9 * b, tail: 1, eye: k.eye, flame: k.flame, bristle: k.big, rider: k.riderKit && SUB[k.riderKit] }); };
  CUSTOM.ox = function (ctx, S) { quadruped(ctx, S, { len: 9.4, wid: 5.4, head: 1.1, paw: 1.1, round: 1, tail: 1, horns: 1, collar: 1, gait: 'tread' }); };
  CUSTOM.mammoth = function (ctx, S) { const k = S.k; quadruped(ctx, S, { len: 9.6, wid: 6.2, head: 1.2, paw: 1.35, round: 1, tusks: 1, trunk: 1, flap: 1, bristle: 1, gait: 'tread', rider: k.riderKit && SUB[k.riderKit], rs: 0.56 }); };
  CUSTOM.boar = function (ctx, S) { const k = S.k; quadruped(ctx, S, { len: 8.4, wid: 5, head: 1.05, paw: 0.9, pig: 1, tail: 1, gait: 'roll', heavy: 0.55, rider: k.riderKit && SUB[k.riderKit], rs: 0.6 }); };

  // a spider's leg is one stiff bent piece, turned about the hip: here pointing along +x, on the right side
  function sleg(ctx, L, col) {
    const kx = Math.cos(-0.35) * L * 0.55, ky = Math.sin(-0.35) * L * 0.55;
    limb(ctx, 0, 0, kx, ky, 1.5, col); limb(ctx, kx, ky, Math.cos(0.12) * L, Math.sin(0.12) * L, 1, col);
  }
  // abdomen and its markings, and the head; then (unless only is set) the fangs and the eyes over them
  function sbody(ctx, S, o, bite, only) {
    const P = S.P, a = o.abd;
    ell(ctx, -5.4 * a, 0, 5.4 * a, 4.5 * a, P.cloth);
    if (o.mark === 'stripe') { for (let i = -1; i <= 1; i++) line(ctx, -5.4 * a + i * 2.4 * a, -3 * a, -5.4 * a + i * 2.4 * a, 3 * a, P.trim, 1.1); }
    else if (o.mark === 'web') ell(ctx, -5.4 * a, 0, 2.6 * a, 2.2 * a, P.clothL);
    else if (o.mark === 'eggs') { for (let i = 0; i < 7; i++) { const q = i * TAU / 7; ell(ctx, -6 * a + Math.cos(q) * 2.6 * a, Math.sin(q) * 2.2 * a, 1.25, 1.25, P.trim); } ell(ctx, -6 * a, 0, 1.4, 1.4, P.trim); }
    else if (o.mark === 'crown') { poly(ctx, [-2.4 * a, 0, -5 * a, -2.2 * a, -8.6 * a, 0, -5 * a, 2.2 * a], P.trim); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) poly(ctx, [-3 * a - i * 2.6 * a, s * 4 * a, -4 * a - i * 2.6 * a, s * 6.6 * a, -5 * a - i * 2.6 * a, s * 3.8 * a], P.trim); }
    else poly(ctx, [-3.4 * a, -1.2, -5.4 * a, 0, -3.4 * a, 1.2, -7.4 * a, 1.6, -5.6 * a, 0, -7.4 * a, -1.6], P.trim);   // the red hourglass
    glow(ctx, -6.4 * a, -1.6 * a, 1.6 * a, '#ffffff', 0.14);
    ell(ctx, 1.8, 0, 3.6, 3.1, P.clothL);
    if (only) return;
    sfangs(ctx, S, o, bite); seyes(ctx, S);
  }
  function sfangs(ctx, S, o, bite) {
    const f = (o.fang || 1) * (1 + bite * 0.5);
    for (const s of [-1, 1]) poly(ctx, [4.4, s * 0.5, 4.8 + 2.6 * f, s * (1.5 - bite * 1), 4.2, s * 1.8], S.T('#1a1010'));
  }
  function seyes(ctx, S) {
    if (!S.down) { ctx.fillStyle = S.T('#ff4030'); ctx.beginPath(); for (const q of [[4.2, 0.7], [4.2, -0.7], [3.5, 1.7], [3.5, -1.7]]) { ctx.moveTo(q[0] + 0.55, q[1]); ctx.arc(q[0], q[1], 0.55, 0, TAU); } ctx.fill(); }
  }
  CUSTOM.spider = function (ctx, S) {
    const P = S.P, o = S.k.sp, t = S.t, id = S.id, a = o.abd;
    const bite = S.atk >= 0 ? Math.sin(Math.min(1, S.atk * 1.6) * Math.PI) : 0, rear = S.wind, cast = S.cast;
    const scuttle = S.u.moving && !S.down ? t * 16 + id : 0;
    const kn = (BAKE || ISO) && BASEA === 1 ? kitN(S.k) : 0;
    ctx.translate(bite * 3 - rear * 1.2, 0);
    const ANG = [0.5, 1.1, 1.85, 2.5];
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) {
      let ang = ANG[i] + (scuttle ? Math.sin(scuttle + i * 1.7 + (s > 0 ? 0 : Math.PI)) * 0.2 : Math.sin(t * 1.3 + i + id) * 0.03);
      let L = 11 + (i === 1 || i === 2 ? 1.2 : 0);
      if (i === 0) { ang -= rear * 0.3 + bite * 0.25; L += bite * 1.5; }
      if (S.down) { ang += 0.25; L *= 0.7; }
      const bx = 2.4 - i * 1.5, by = s * 2.4;
      if (kn && !(i === 0 && bite > 0)) {                  // its picture, turned about the hip and mirrored for the left side (a foreleg reaching to bite is painted)
        const sp = spr(kn, P_SLEG, TN, i === 1 || i === 2 ? 1 : 0, sleg, L, P.clothD);
        if (sp) { BK.hit++; SV(ctx); ctx.translate(bx, by); if (s < 0) ctx.scale(1, -1); RT(ctx, ang); ctx.drawImage(sp.c, sp.sx, sp.sy, sp.sw, sp.sh, sp.x, sp.y, sp.w, sp.h); RS(ctx); continue; }
        BK.miss++;
      }
      const kx = bx + Math.cos(ang - 0.35) * L * 0.55, ky = by + s * Math.sin(ang - 0.35) * L * 0.55;
      const fx = bx + Math.cos(ang + 0.12) * L, fy = by + s * Math.sin(ang + 0.12) * L;
      limb(ctx, bx, by, kx, ky, 1.5, P.clothD); limb(ctx, kx, ky, fx, fy, 1, P.clothD);
    }
    // abdomen and its markings, head, fangs and eyes (fangs closing on a bite are painted, between the pictures under and over them)
    if (kn && bite > 0) { part(ctx, kn, P_SBODY, TN, 1, 0, 0, sbody, S, o, 0, 1); sfangs(ctx, S, o, bite); part(ctx, kn, P_SEYES, TN, 0, 0, 0, seyes, S); }
    else part(ctx, kn, P_SBODY, TN, 0, 0, 0, sbody, S, o, bite, 0);
    if (o.mark === 'web') glow(ctx, -10.6 * a, 0, 1.6 + cast * 3 + rear * 1.5, '#ffffff', 0.5);      // silk gathers at the spinnerets as it works
  };


  CUSTOM.wisp = function (ctx, S) {
    const k = S.k, t = S.t, id = S.id, T = S.T;
    if (S.down) { ell(ctx, 0, 0, 2.4, 2.4, T(k.cloth)); return; }
    const fl = Math.sin(t * 9 + id) * 0.6, zap = S.atk >= 0 ? 1 - S.atk : 0;
    for (let i = 1; i <= 4; i++) { const ph = (t * 1.6 + i * 0.25) % 1; glow(ctx, -3 - ph * 9, Math.sin(t * 4 + i * 2 + id) * 2.4, 1.6 * (1 - ph) + 0.3, k.cloth, (1 - ph) * 0.7); }
    glow(ctx, 0, 0, 9.5 + fl + zap * 4, k.cloth, 0.16); glow(ctx, 0, 0, 6.4 + fl * 0.6 + S.wind * 2, k.cloth, 0.34); glow(ctx, 0, 0, 4, k.cloth, 0.9);
    glow(ctx, 0.4, 0, 2.3 + zap * 1.5, '#ffffff', 0.95);
    ctx.fillStyle = '#1a3a3a'; ctx.beginPath(); ctx.arc(1.6, -1, 0.5, 0, TAU); ctx.arc(1.6, 1, 0.5, 0, TAU); ctx.fill();
  };

  CUSTOM.elemental = function (ctx, S) {
    const T = S.T, t = S.t, id = S.id, reach = S.atk >= 0 ? Math.sin(S.atk * Math.PI) : 0, w = S.wind;
    const c = [T('#d8361a'), T('#ff7a1e'), T('#ffc23a'), T('#fff0a0')];
    if (S.down) { ell(ctx, 0, 0, 6, 5, T('#3a2a24')); ell(ctx, 1, 0.6, 2.4, 2, T('#d8361a')); return; }
    glow(ctx, 0, 0, 14 + Math.sin(t * 6) * 1, '#ff8a20', 0.18);
    for (let i = 0; i < 9; i++) { const a = i * TAU / 9 + Math.sin(t * 3 + i) * 0.25, rr = 5 + Math.sin(t * 7 + i * 1.7 + id) * 1.3; ctx.fillStyle = c[i % 2]; ctx.beginPath(); ctx.arc(Math.cos(a) * rr - 1.4, Math.sin(a) * rr, 3.3, 0, TAU); ctx.fill(); }
    for (let i = 0; i < 3; i++) { const ph = (t * 1.4 + i * 0.33) % 1; glow(ctx, -6 - ph * 8, Math.sin(t * 5 + i * 2) * 4, 2 * (1 - ph) + 0.4, i % 2 ? '#ffc23a' : '#ff7a1e', 1 - ph); }
    for (const s of [-1, 1]) { const hx = 6 + reach * 6 - w * 2.4, hy = s * (7.4 - reach * 3.4); ctx.beginPath(); ctx.moveTo(0, s * 4.6); ctx.quadraticCurveTo(3, s * 8, hx, hy); ctx.strokeStyle = c[1]; ctx.lineWidth = 3.2; ctx.stroke(); ctx.strokeStyle = c[2]; ctx.lineWidth = 1.4; ctx.stroke(); ctx.strokeStyle = OUT; ctx.lineWidth = PW; flame(ctx, hx, hy, 0.75 + reach * 0.5 + w * 0.3, t, id + s); }
    ctx.fillStyle = c[1]; ctx.beginPath(); ctx.arc(0, 0, 6.2, 0, TAU); ctx.fill();
    ctx.fillStyle = c[2]; ctx.beginPath(); ctx.arc(0.6, Math.sin(t * 8) * 0.4, 4.4, 0, TAU); ctx.fill();
    ctx.fillStyle = c[3]; ctx.beginPath(); ctx.arc(1.2, 0, 2.4, 0, TAU); ctx.fill();
    ctx.fillStyle = '#4a1408'; ctx.beginPath(); ctx.ellipse(3.4, -1.7, 0.6, 1, 0.3, 0, TAU); ctx.ellipse(3.4, 1.7, 0.6, 1, -0.3, 0, TAU); ctx.fill();
  };

  CUSTOM.eye = function (ctx, S) {
    const P = S.P, T = S.T, k = S.k, t = S.t, id = S.id, n = k.tent;
    const spit = S.atk >= 0 ? Math.sin(Math.min(1, S.atk * 1.8) * Math.PI) : 0, w = S.wind + S.cast;
    ctx.translate(spit * 1.6 - S.wind * 1, 0);
    for (let i = 0; i < n; i++) {                                                    // tendrils trail behind and to the sides
      const a = 1.25 + i * (TAU - 2.5) / (n - 1), wob = S.down ? 0 : Math.sin(t * 3 + i * 1.3 + id), L = (S.down ? 7 : 11.5) + (i % 2) * 1.6;
      ctx.beginPath(); ctx.moveTo(Math.cos(a) * 5, Math.sin(a) * 5);
      ctx.quadraticCurveTo(Math.cos(a + wob * 0.25) * L * 0.7, Math.sin(a + wob * 0.25) * L * 0.7, Math.cos(a - wob * 0.2) * L, Math.sin(a - wob * 0.2) * L);
      ctx.strokeStyle = OUT; ctx.lineWidth = 2.8; ctx.stroke(); ctx.strokeStyle = P.clothD; ctx.lineWidth = 1.7; ctx.stroke(); ctx.strokeStyle = OUT; ctx.lineWidth = PW;
      ell(ctx, Math.cos(a - wob * 0.2) * L, Math.sin(a - wob * 0.2) * L, 0.9, 0.9, P.trim);
    }
    ell(ctx, 0, 0, 6.8, 6.8, P.cloth);
    for (const q of [[-4, -3, -1.5, -4.6], [-5, 1, -2.6, 3.4], [-1, 5, 1.6, 5.4]]) line(ctx, q[0], q[1], q[2], q[3], P.clothD, 0.8);
    glow(ctx, -2.4, -2.6, 2, '#ffffff', 0.16);
    if (k.teeth) { for (let i = 0; i < 9; i++) { const a = -1.3 + i * 2.6 / 8; poly(ctx, [Math.cos(a - 0.1) * 6.6, Math.sin(a - 0.1) * 6.6, Math.cos(a) * (8.4 + spit * 1.4), Math.sin(a) * (8.4 + spit * 1.4), Math.cos(a + 0.1) * 6.6, Math.sin(a + 0.1) * 6.6], T('#f0ead0')); } }
    ell(ctx, 2.4, 0, 3.7, 4.1, S.down ? T('#8a8090') : T('#f4ecf8'));
    if (!S.down) {
      if (w > 0.1 || spit > 0) glow(ctx, 3.6, 0, 3.4 + w * 2.4 + spit * 3, k.trim, 0.4);
      ell(ctx, 3.5, Math.sin(t * 0.9 + id) * 0.5, 2.3, 2.7, k.trim); ell(ctx, 4, Math.sin(t * 0.9 + id) * 0.5, 0.75 + spit * 0.8, 2.2 - w * 0.6, '#12041c');
    } else line(ctx, 2.4, -3.4, 2.4, 3.4, OUT, 1);
  };

  CUSTOM.ghost = function (ctx, S) {
    const P = S.P, t = S.t, id = S.id;
    BASEA = S.down ? 0.45 : 0.74 + Math.sin(t * 2 + id) * 0.08; ctx.globalAlpha = BASEA;
    ctx.beginPath(); ctx.moveTo(-2, -6.4);                                           // the trailing shroud
    for (let i = 1; i <= 7; i++) ctx.lineTo(-2 - i * 2.7, -6.4 * (1 - i / 7.4) + Math.sin(t * 4 + i * 0.9 + id) * (0.4 + i * 0.25));
    for (let i = 7; i >= 1; i--) ctx.lineTo(-2 - i * 2.7 + 1.2, 6.4 * (1 - i / 7.4) + Math.sin(t * 4 + i * 0.9 + id + 0.8) * (0.4 + i * 0.25));
    ctx.lineTo(-2, 6.4); ctx.closePath(); FS(ctx, P.clothD);
    if (S.k.head === 'circlet' && S.cast > 0) { for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(4, 0, 6 + i * 5 + (1 - S.cast) * 10, -0.7, 0.7); ctx.strokeStyle = 'rgba(220,240,255,' + (S.cast * 0.7).toFixed(2) + ')'; ctx.lineWidth = 1.1; ctx.stroke(); } ctx.strokeStyle = OUT; ctx.lineWidth = PW; }
    human(ctx, S, S.k);
  };

  CUSTOM.winged = function (ctx, S) {
    const k = S.k, T = S.T, t = S.t, id = S.id, o = k.wings, flap = S.down ? -0.7 : Math.sin(t * (o.bat ? 7 : 8.5) + id);
    if (k.tail) { const sw = Math.sin(t * 3 + id) * 3; ctx.beginPath(); ctx.moveTo(-4, 0); ctx.quadraticCurveTo(-9, sw * 0.5, -13, sw); ctx.strokeStyle = OUT; ctx.lineWidth = 2.6; ctx.stroke(); ctx.strokeStyle = T(k.skin); ctx.lineWidth = 1.5; ctx.stroke(); ctx.strokeStyle = OUT; ctx.lineWidth = PW; poly(ctx, [-12.6, sw - 1.6, -15.6, sw, -12.6, sw + 1.6], T(k.skin)); }
    for (const s of [-1, 1]) wing(ctx, s, flap, o.len, [T(o.cols[0]), T(o.cols[1])], o.bat);
    human(ctx, S, k);
  };

  // ---------------- the figure ----------------
  function palette(k, T, id, forge) {
    const f = Math.min(3, forge || 0);
    const p = {
      skin: T(k.skin || SKIN[id % SKIN.length]), hair: T(k.hair || HAIR[(id * 7) % HAIR.length]),
      cloth: T(k.cloth), clothD: T(mix(k.cloth, '#000000', 0.3)), clothL: T(mix(k.cloth, '#ffffff', 0.22)), trim: T(k.trim),
      steel: T(f ? mix('#cdd6e0', '#ffe2a0', f * 0.2) : '#cdd6e0'), steelD: T('#8d98a6'), leather: T('#80593a'), leatherD: T('#553a22'), wood: T('#8a6238'), boot: T('#3a2c22'),
      sk: k.skin ? 0 : 1 + id % SKIN.length, hr: k.hair ? 0 : 1 + (id * 7) % HAIR.length, fg: f,      // which of these are the soldier's own, for telling pictures apart
    };
    MAT[p.steel] = 1; MAT[p.steelD] = 1; MAT[p.skin] = 2; MAT[p.hair] = 3;
    return p;
  }
  const tDown = function (c) { return mix(c, '#22222c', 0.5); };
  const tFlash = function (c) { return mix(c, '#ffffff', 0.7); };
  const tNone = function (c) { return c; };

  function draw(ctx, u, R, sim, x, y, down, plain) {
    const k = KITS[u.def.id], r = u.r, t = R.time, id = u.id;
    ROT = 0; RSTK.length = 0;
    const fl = !down && u.flash > 0;
    const T = down ? tDown : tNone;                  // (no white flash when struck: user, 2026-12-18. The flinch stays)
    // on the march the column stands still on screen while the land moves, so the soldiers stride in place, in time with the pace
    const pace = !down && !u.moving && u.team === 0 && sim && sim.vel > 0 && !plain ? clamp01(sim.vel / ((sim.marchSpeed || 40) * 0.7)) : 0;
    const going = !down && (u.moving || pace > 0.05), amp = u.moving ? 1 : pace * 0.8;
    const step = going ? t * (u.moving ? 9.2 : 7.4) + id * 1.7 : 0;
    if (u.anim > (u.animMax || 0)) u.animMax = u.anim; else if (u.anim <= 0) u.animMax = 0;
    const atk = !down && u.anim > 0 ? clamp01(1 - u.anim / (u.animMax || 0.34)) : -1;
    const ready = !down && !!sim && sim.combat && !!u.target && !u.target.dead;
    const windLen = k.weapon === 'bow' ? 0.7 : 0.5;
    const cast = !down && u.castA > 0 ? clamp01(u.castA / 0.45) : 0;
    const walk = going ? Math.sin(step) * amp : 0;
    const S = {
      u, k, t, id, down, T, P: palette(k, T, id, u.forge),
      walk, step, bounce: going ? Math.abs(Math.cos(step)) * amp : 0,
      atk, ready, cast, wind: atk < 0 && ready ? smooth(clamp01(1 - u.atkT / windLen)) : 0,
      breathe: Math.sin(t * 2.2 + id) * 0.25, look: 0, loaded: false, noGear: !!u.noGear,
    };
    if (!going && !down && !ready && atk < 0 && cast <= 0) S.look = Math.sin(t * 0.8 + id * 2.3) * Math.sin(t * 0.31 + id) * 0.55;
    // a soldier of yours with nobody to fight while the battle is still on (the next of them not yet come up) does not stand
    // like a post: they watch for them, turning to look about, sway on their feet, and now and then shift their footing.
    // Each keeps their own time, and every part of it is a smooth wave, so nothing jumps.
    let turn = 0;
    if (!going && !down && !ready && atk < 0 && cast <= 0 && !plain && u.team === 0 && sim && sim.combat && !(u.stun > 0)) {
      const c = (t * 0.3 + id * 0.377) % 1, sh = c < 0.24 ? Math.sin(c / 0.24 * Math.PI) : 0, st = t * 8.4 + id * 1.7;      // sh: the moment they shift their feet
      S.walk = Math.sin(st) * 0.55 * sh; S.bounce = Math.abs(Math.cos(st)) * 0.5 * sh; S.step = st;
      S.look = Math.sin(t * 1.25 + id * 2.3) * 0.5 + Math.sin(t * 0.47 + id) * 0.3;
      turn = Math.sin(t * 0.62 + id * 1.9) * 0.26 + Math.sin(t * 1.7 + id * 0.7) * 0.07;
      const rr = Math.min(1.6, r / 10); x += Math.sin(t * 1.05 + id * 1.3) * 1.5 * rr; y += Math.cos(t * 0.8 + id * 2.1) * 0.9 * rr;
    }

    const face = down ? (u.cface != null ? u.cface : 0.6 + (id % 7) * 0.8) : u.face + turn;
    // the flinch when struck: eased in and out rather than a jump back and a jump home, and no bigger on a big body; a
    // champion beset by several at once shook from blow to blow (user, 2026-12-22)
    let rec = 0;
    if (!plain && !down) {
      const dt = u.recT != null ? Math.min(0.1, Math.max(0, t - u.recT)) : 0; u.recT = t;
      u.recD = (u.recD || 0) + ((fl ? 3 : 0) - (u.recD || 0)) * Math.min(1, dt * 22);
      rec = u.recD;
    }
    const s0 = r / 10 * (k.fit || 1), s = s0 * (1 + (u.flying ? 0 : S.bounce * 0.035)), rs = Math.min(s, 1);

    // ---- on the ground: shadow and the ring that marks a soldier of yours
    if (!plain) {
      const lifted = y < u.y - 2;
      if (G.shade) { const up = Math.max(0, u.y - y); G.shade(ctx, u.x + r * 0.22 + up * 0.3, u.y + r * 0.32 + up * 0.12, r * (lifted ? 0.84 : 1.06), r * (lifted ? 0.7 : 0.9), lifted ? 0.26 : 0.42); }
      else { ctx.fillStyle = lifted ? 'rgba(0,0,0,0.17)' : 'rgba(0,0,0,0.24)'; ctx.beginPath(); ctx.ellipse(u.x + r * 0.16, u.y + r * 0.26, r * (lifted ? 0.86 : 1.02), r * (lifted ? 0.8 : 0.96), 0, 0, TAU); ctx.fill(); }
      if (!down && u.team !== 0) {                                  // foes: a dark ring; gold and spiked for a champion, red for the lord of the land
        const boss = u.def.boss, champ = !!u.champ;
        ctx.strokeStyle = boss ? 'rgba(255,70,50,0.85)' : champ ? 'rgba(255,208,64,0.9)' : 'rgba(205,44,32,0.72)'; ctx.lineWidth = boss ? 3.4 : champ ? 2.9 : 2;
        ctx.beginPath(); ctx.arc(u.x, u.y, r * 1.16, 0, TAU); ctx.stroke();
        if (champ || boss) { ctx.fillStyle = ctx.strokeStyle; const n = boss ? 12 : 8; for (let i = 0; i < n; i++) { const a = i * TAU / n + t * 0.3, c = Math.cos(a), sn = Math.sin(a), r0 = r * 1.16, r1 = r0 + (boss ? 9 : 7); ctx.beginPath(); ctx.moveTo(u.x + Math.cos(a - 0.09) * r0, u.y + Math.sin(a - 0.09) * r0); ctx.lineTo(u.x + c * r1, u.y + sn * r1); ctx.lineTo(u.x + Math.cos(a + 0.09) * r0, u.y + Math.sin(a + 0.09) * r0); ctx.fill(); } }
      }
    }
    SV(ctx);
    ctx.translate(x - Math.cos(face) * rec * rs, y - Math.sin(face) * rec * rs);
    lfig(u, face - turn);      // (the light keeps to where they stand: a look about is too small a turn to change it)
    RT(ctx, face + (fl ? ((id & 1) ? 0.22 : -0.22) : 0)); ctx.scale(s, s);
    ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.strokeStyle = OUT; ctx.lineWidth = PW;
    TN = down ? 2 : 0;
    if (k.ghostly && !down) { BASEA = k.ghostly; ctx.globalAlpha = BASEA; }
    else if (ctx === BK.ctx && ctx.globalAlpha === 1 && !(TN && BK.lean)) {      // on the field, and solid: its parts are stamped from their pictures
      PXU = BK.px * s0; TIER = tierOf(PXU); BAKE = true;
    }
    { const sp = BAKE ? Math.pow(2, (TIER - 1) / 3) / (BK.over * BK.px) : s0;      // a big figure's outlines are thinned to a soldier's weight (by the size its pictures are kept at, so one picture serves all of that size)
      if (sp > 2.2) { pen(Math.max(0.35, 2.2 / sp)); ctx.lineWidth = PW; } }
    if (k.custom) CUSTOM[k.custom](ctx, S); else human(ctx, S, k);
    pen(1);
    RS(ctx);
    ctx.lineCap = 'butt'; ctx.lineJoin = 'miter'; BASEA = 1; ctx.globalAlpha = 1; BAKE = false;
  }

  // ---------------- the later recruits ----------------
  Object.assign(SUB, {
    outriderRider: { cloth: '#8a6a3a', trim: '#e0d0a0', armor: 'leather', head: 'cap', weapon: 'spear', mounted: 1 },
    paleRider: { cloth: '#e8e8dc', trim: '#5a5a66', armor: 'plate', head: 'skull', weapon: 'lance', back: 'cloak', eyes: '#b0ffe0', skin: '#e4e4d0', mounted: 1 },
    cataphractRider: { cloth: '#b8a050', trim: '#f4e8b0', armor: 'plate', head: 'great', weapon: 'lance', off: 'round', mounted: 1 },
    mahoutRider: { cloth: '#a84a2a', trim: '#f0d890', armor: 'fur', head: 'wild', weapon: 'spear', mounted: 1 },
  });
  Object.assign(KITS, {
    levy: { cloth: '#7a8a5a', trim: '#c8b880', armor: 'tunic', head: 'cap', weapon: 'short', off: 'kite' },
    torchbearer: { cloth: '#a85a2a', trim: '#f0c860', armor: 'tunic', head: 'hair', weapon: 'club', flameBlade: 'tip' },
    hedgemage: { cloth: '#a8842e', trim: '#3a2818', armor: 'robe', head: 'hood', weapon: 'staff', top: 'orb', glow: '#ffd27a' },      // ochre, a colour no other caster wears (user, 2026-12-22: in green it was the Camp Herbalist's twin; three purple hoods before that)
    outrider: { custom: 'mount', fit: 0.84, cloth: '#8a6a3a', trim: '#e0d0a0', mount: { hide: '#9a7a5a', mane: '#4a3424', rider: 'outriderRider' } },
    chirurgeon: { cloth: '#d8e0d8', trim: '#a83a3a', armor: 'robe', head: 'cap', weapon: 'short', off: 'book', back: 'pack' },
    warox: { custom: 'ox', fit: 0.92, cloth: '#7a5a3c', trim: '#e8e0c8' },
    sellogre: { cloth: '#6a5a3a', trim: '#3a2e20', armor: 'fur', head: 'bald', weapon: 'club', skin: '#b8a078', tusks: 1, build: 1.16 },
    stalker: { cloth: '#4a5a34', trim: '#a8b880', armor: 'leather', head: 'hood', weapon: 'daggers', back: 'cloak' },
    direbear: { custom: 'bear', fit: 0.9, cloth: '#4a3426', trim: '#c84a3a' },
    troll: { cloth: '#4a6a4a', trim: '#3a2a1c', armor: 'bare', head: 'bald', weapon: 'club', skin: '#7aa870', ears: 1, tusks: 1, build: 1.14, paint: '#4a7a4a' },
    drake: { custom: 'dragon', wingLen: 15, fit: 0.66, cloth: '#c8862a', trim: '#f0e0a0' },
    cataphract: { custom: 'mount', fit: 0.84, cloth: '#b8a050', trim: '#f4e8b0', mount: { hide: '#5a4a3a', mane: '#1e1814', capa: 1, chamfron: 1, rider: 'cataphractRider' } },
    mammoth: { custom: 'mammoth', fit: 0.86, cloth: '#6a4a36', trim: '#f0e8d0', riderKit: 'mahoutRider' },
    stormgiant: { cloth: '#4a6ab8', trim: '#7d8fb4', armor: 'fur',      // in furs: not the Spark Adept (user, 2026-12-21)
      head: 'wild', weapon: 'staff', top: 'spark', glow: '#a8c8ff', skin: '#a8b8d8', hair: '#f0f6ff', beard: 1 },
    templar: { cloth: '#e8e0d0', trim: '#a8262a', armor: 'plate', head: 'great', weapon: 'sword', off: 'tower' },
    plaguedoctor: { cloth: '#2a2e2a', trim: '#8ad06a', armor: 'robe', head: 'mask', weapon: 'bomb', back: 'pack', dark: 1 },
    valkyrie: { custom: 'winged', fit: 0.9, cloth: '#d8c070', trim: '#f4f0e0', armor: 'mail', head: 'helm', weapon: 'spear', off: 'round', wings: { len: 24, cols: ['#c8c0b0', '#ffffff'] } },
    thornguard: { cloth: '#3a6a34', trim: '#a8d070', armor: 'plate', head: 'antler', weapon: 'mace', off: 'tower', spikes: '#2a4a24' },
    wyrm: { custom: 'dragon', noWings: 1, fit: 0.7, cloth: '#4a8a34', trim: '#d8f070' },
    titan: { cloth: '#b8a878', trim: '#f0d878', armor: 'plate', head: 'great', weapon: 'hammer', build: 1.16 },
    brasscolossus: { custom: 'golem', fit: 0.8, cloth: '#b88a34', trim: '#fff0a0', rune: '#fff0a0' },
    roc: { custom: 'raptor', bird: 'roc', fit: 0.64, cloth: '#8a5a34', trim: '#f0e0c0', quill: '#5a3820', head: '#fbf4e2', beak: '#e8a82a' },
    lich: { cloth: '#2a4a4a', trim: '#7af0d8', armor: 'robe', head: 'skull', weapon: 'staff', top: 'skull', glow: '#7af0d8', skin: '#e4e4d0', crown: 1, eyes: '#7af0d8', back: 'cloak' },
    archon: { custom: 'seraph', fit: 0.85, cloth: '#a8c8f0', trim: '#f0f6ff', armor: 'plate', head: 'helm', weapon: 'sword', off: 'kite', glow: '#c8e0ff', halo: 1 },
    marshal: { cloth: '#7a1e2a', trim: '#f0c860', armor: 'plate', head: 'feather', weapon: 'sword', off: 'banner', back: 'cloak' },
    vampire: { cloth: '#3a0e1e', trim: '#c82a4a', armor: 'leather', head: 'tricorn', weapon: 'sword', back: 'cloak', skin: '#e8e0e4', eyes: '#ff4a5a', dark: 1 },
    stormlord: { cloth: '#2a4ab8', trim: '#f0f6ff', armor: 'robe', head: 'circlet', weapon: 'staff', top: 'spark', glow: '#8ab8ff', back: 'cloak' },
    dragoncannon: { custom: 'bombard', fit: 0.86, cloth: '#8a3a2a', trim: '#f0c040' },
    beastking: { cloth: '#8a5a24', trim: '#f0e0b0', armor: 'fur', head: 'antler', weapon: 'spear', back: 'cloak', paint: '#c83a2a' },
    oracle: { cloth: '#c8b0f0', trim: '#fff6c0', armor: 'robe', head: 'circlet', weapon: 'staff', top: 'hourglass', glow: '#e0d0ff', halo: 1 },
    deadeye: { cloth: '#6a2a2a', trim: '#e0c070', armor: 'leather', head: 'tricorn', weapon: 'bow', back: 'quiver', long: 1 },      // a hat and red: not the Ranger (user, 2026-12-21)
    juggernaut: { cloth: '#34363e', trim: '#f0a040', armor: 'plate', head: 'great',      // shut in a great helm: not the Ironbreaker (user, 2026-12-21)
      weapon: 'hammer', off: 'tower', build: 1.16, spikes: '#3a3e4a' },
    voidmagus: { cloth: '#3a1a6a', trim: '#c080ff', armor: 'robe', head: 'hood', weapon: 'staff', top: 'star', glow: '#b060ff', eyes: '#d0a0ff', back: 'cloak', dark: 1 },
    spiderqueen: { custom: 'spider', fit: 0.8, cloth: '#3a2a3a', trim: '#e03a8a', sp: { abd: 1.3, mark: 'stripe', fang: 1.5 } },
    broodling: { custom: 'spider', fit: 0.8, cloth: '#3a2a3a', trim: '#e03a8a', sp: { abd: 0.8 } },
    watcher: { custom: 'eye', fit: 0.8, cloth: '#2a4a7a', trim: '#ffe05a', tent: 9 },
    primordial: { custom: 'elemental', fit: 0.85, cloth: '#ff7a2a', trim: '#fff0a0' },
    gulper: { custom: 'toad', fit: 0.82, cloth: '#3a7a5a', trim: '#e8e070' },
    unseen: { cloth: '#1e1c2a', trim: '#c8c8e8', armor: 'leather', head: 'hood', weapon: 'daggers', back: 'cloak', dark: 1, eyes: '#ffffff' },
    winterqueen: { custom: 'ghost', cloth: '#a8d8f0', trim: '#ffffff', armor: 'robe', head: 'circlet', weapon: 'claw', skin: '#e8f4ff', hair: '#ffffff', eyes: '#5ad0ff', clawCol: '#d8f4ff', crown: 1 },
    siren: { cloth: '#1a8a80', trim: '#ffd0e8', armor: 'robe', head: 'circlet', weapon: 'staff', top: 'star', glow: '#7af0e0', skin: '#c8f0e4', hair: '#2a6a8a' },
    palerider: { custom: 'mount', fit: 0.84, cloth: '#e8e8dc', trim: '#5a5a66', mount: { hide: '#e8e8dc', mane: '#8a8a80', bone: 1, eye: '#b0ffe0', rider: 'paleRider' } },
    lastguard: { cloth: '#6a6a78', trim: '#b8a060', armor: 'plate', head: 'great', weapon: 'sword', off: 'tower', back: 'cloak', hair: '#f0f0f0' },
    goldking: { cloth: '#d8a020', trim: '#fff0a0', armor: 'robe', head: 'circlet', weapon: 'staff', top: 'star', glow: '#ffe07a', crown: 1, back: 'cloak', beard: 1, hair: '#f0f0f0' },
  });

  // ---------------- the other seven lands ----------------
  Object.assign(SUB, {
    horseArcher: { cloth: '#a8523a', trim: '#f0d890', armor: 'leather', head: 'cap', weapon: 'bow', back: 'quiver', mounted: 1 },
    steppeLancer: { cloth: '#b83a2a', trim: '#f0d890', armor: 'fur', head: 'topknot', weapon: 'lance', mounted: 1 },
    khanRider: { cloth: '#8a1e1a', trim: '#f0c040', armor: 'plate', head: 'horned', weapon: 'lance', off: 'round', back: 'cloak', mounted: 1 },
    clockRider: { cloth: '#8a8a9a', trim: '#f0a040', armor: 'plate', head: 'great', weapon: 'lance', eyes: '#ffb040', mounted: 1 },
    duneLancer: { cloth: '#d8b060', trim: '#7a3a2a', armor: 'tunic', head: 'hood', weapon: 'lance', off: 'round', mounted: 1 },
  });
  const JACK = '#b08a52', FUN = '#d8b8c8', GLASS = '#c8f0f8';
  Object.assign(KITS, {
    // the amber coast
    wrecker: { cloth: '#3a6a7a', trim: '#e0d0a0', armor: 'tunic', head: 'cap', weapon: 'axe' },
    smuggler: { cloth: '#5a5a4a', trim: '#c8b070', armor: 'leather', head: 'tricorn', weapon: 'gun' },
    mastiff: { custom: 'hound', cloth: '#4a3a2a', trim: '#8a8a8a' },
    rock_crab: { custom: 'crab', fit: 0.84, cloth: '#c8663a', trim: '#f0d0a0', leg: '#8a4024', edge: '#f4d8b0', eye: '#ffe070' },
    harpooner: { cloth: '#4a7a8a', trim: '#e0d8c0', armor: 'bare', head: 'cap', weapon: 'javelin', back: 'quiver' },
    bosun: { cloth: '#2a4a5a', trim: '#d8c890', armor: 'leather', head: 'bald', weapon: 'hammer', build: 1.14, beard: 1 },
    corsair: { cloth: '#8a2a3a', trim: '#f0d890', armor: 'sash', head: 'mask', weapon: 'daggers' },
    tide_witch: { cloth: '#2a7a98', trim: '#c8f0ff', armor: 'robe', head: 'wild', weapon: 'staff', top: 'ice', glow: '#8ae0ff', hair: '#e0f4f4' },
    wrecker_queen: { cloth: '#1e3a4a', trim: '#f0c040', armor: 'mail', head: 'tricorn', weapon: 'sword', off: 'round', back: 'cloak', hair: '#8a1a1a', build: 1.08 },
    // the sporewood
    sporeling: { cloth: '#c8a0d8', trim: '#7a4a8a', armor: 'bare', head: 'hat', weapon: 'claw', skin: FUN, build: 0.86 },
    myconid: { cloth: '#b87a9a', trim: '#f0e0e8', armor: 'bare', head: 'hat', weapon: 'fist', skin: FUN, paint: '#8a4a6a' },
    puffcap: { cloth: '#d8c86a', trim: '#8a7a2a', armor: 'bare', head: 'hat', weapon: 'sling', skin: '#e8e0b8' },
    gas_bloat: { custom: 'toad', fit: 0.9, cloth: '#9ab84a', trim: '#e8f0a0' },
    lantern_moth: { custom: 'wisp', cloth: '#f0d86a', trim: '#fff8d0' },
    mold_stalker: { cloth: '#4a6a4a', trim: '#a8e0a0', armor: 'bare', head: 'hood', weapon: 'claw', skin: '#8aa888', eyes: '#d0ff70', clawCol: '#d0e0c0', paint: '#2a4a2a' },
    rot_shambler: { cloth: '#7a5a6a', trim: '#3a2a34', armor: 'bare', head: 'hat', weapon: 'club', skin: '#a890a0', build: 1.16, paint: '#5a3a4a', spikes: '#d8b8c8' },
    elder_cap: { custom: 'treant', cloth: '#a83a5a', trim: '#f0e0a0', bark: '#d8c8c0' },
    spore_tyrant: { custom: 'treant', cloth: '#8a2a5a', trim: '#b8ff70', bark: '#5a4a50' },
    // the red steppe
    jackal_raider: { cloth: '#8a4a2a', trim: '#e0c890', armor: 'leather', head: 'bald', weapon: 'short', skin: JACK, ears: 1, build: 0.96 },
    jackal_archer: { cloth: '#7a5a3a', trim: '#e0c890', armor: 'tunic', head: 'bald', weapon: 'bow', back: 'quiver', skin: JACK, ears: 1, build: 0.96 },
    hyena: { custom: 'wolf', cloth: '#9a8a5a', trim: '#4a3a2a', eye: '#f0d040' },
    bone_reader: { cloth: '#d8c8a0', trim: '#8a2a1a', armor: 'robe', head: 'antler', weapon: 'staff', top: 'skull', glow: '#ffb070', skin: JACK, ears: 1 },
    steppe_pikeman: { cloth: '#8a5a3a', trim: '#e0c890', armor: 'fur', head: 'topknot', weapon: 'spear', off: 'round', skin: JACK, ears: 1 },
    horse_archer: { custom: 'mount', fit: 0.84, cloth: '#a8523a', trim: '#f0d890', mount: { hide: '#b89a6a', mane: '#3a2a1c', rider: 'horseArcher' } },
    steppe_lancer: { custom: 'mount', fit: 0.84, cloth: '#b83a2a', trim: '#f0d890', mount: { hide: '#6a4a34', mane: '#1e1614', rider: 'steppeLancer' } },
    wind_caller: { cloth: '#5a98b8', trim: '#f0f6ff', armor: 'robe', head: 'feather', weapon: 'staff', top: 'spark', glow: '#b0e0ff', skin: JACK, ears: 1 },
    thunderhorn: { custom: 'ox', fit: 0.9, cloth: '#7a6a5a', trim: '#b83a2a' },
    steppe_khan: { custom: 'mount', fit: 0.8, cloth: '#8a1e1a', trim: '#f0c040', mount: { hide: '#2a1e1a', mane: '#0c0a0a', capa: 1, chamfron: 1, rider: 'khanRider' } },
    // the iron ruins
    scrap_walker: { cloth: '#9a7a5a', trim: '#5a4a3a', armor: 'plate', head: 'helm', weapon: 'short', skin: '#8a7a6a', eyes: '#ffb040' },
    bolt_thrower: { cloth: '#7a8a8a', trim: '#c8a060', armor: 'plate', head: 'kettle', weapon: 'xbow', skin: '#8a8a8a', eyes: '#ffb040' },
    rust_legionary: { cloth: '#8a5a3a', trim: '#c8a060', armor: 'plate', head: 'great', weapon: 'short', off: 'tower', eyes: '#ffb040' },
    blade_spinner: { cloth: '#b8c0c8', trim: '#f0a040', armor: 'plate', head: 'mask', weapon: 'daggers', skin: '#a0a8b0', eyes: '#ffb040', build: 0.94 },
    mad_artificer: { cloth: '#a8661a', trim: '#f0e0a0', armor: 'leather', head: 'goggles', weapon: 'staff', top: 'spark', glow: '#ffc060', back: 'pack' },
    arc_spark: { custom: 'wisp', cloth: '#7ad0ff', trim: '#ffffff' },
    furnace_priest: { cloth: '#b84a1a', trim: '#f0c040', armor: 'robe', head: 'great', weapon: 'mace', off: 'book', glow: '#ff9a3a', eyes: '#ffb040' },
    clockwork_charger: { custom: 'mount', fit: 0.84, cloth: '#8a8a9a', trim: '#f0a040', mount: { hide: '#7a7a86', mane: '#3a3a44', capa: 1, chamfron: 1, eye: '#ffb040', rider: 'clockRider' } },
    siege_automaton: { custom: 'golem', fit: 0.8, cloth: '#6a6a5a', trim: '#f0a040', rune: '#ffb040' },
    iron_magister: { custom: 'golem', fit: 0.78, cloth: '#3a4a5a', trim: '#7ad0ff', rune: '#7ad0ff', cracks: '#a8e0ff' },
    // the scorched dunes
    dune_raider: { cloth: '#c8a05a', trim: '#7a3a2a', armor: 'tunic', head: 'hood', weapon: 'sword', off: 'round' },
    javelineer: { cloth: '#b88a4a', trim: '#f0e0b0', armor: 'tunic', head: 'hood', weapon: 'javelin', back: 'quiver' },
    jackal: { custom: 'wolf', cloth: '#c8a868', trim: '#6a5030' },
    scorpion: { custom: 'giantscorpion', fit: 0.8, cloth: '#7a4a24', trim: '#2e1a10', claw: '#9a6a30', bulb: '#d8a83a', venom: '#c8f040' },
    vulture: { custom: 'raptor', bird: 'vulture', fit: 0.74, cloth: '#4c3e32', trim: '#e6d9c4', quill: '#2a221c', head: '#d88a7c', beak: '#d8c090' },
    dune_lancer: { custom: 'mount', fit: 0.84, cloth: '#d8b060', trim: '#7a3a2a', mount: { hide: '#c8a878', mane: '#6a5030', rider: 'duneLancer' } },
    sun_priest: { cloth: '#f0c040', trim: '#ffffff', armor: 'robe', head: 'circlet', weapon: 'staff', top: 'sun', glow: '#fff0a0', halo: 1 },
    sandstone_colossus: { custom: 'golem', fit: 0.8, cloth: '#c8a870', trim: '#f0e0b0', rune: '#40d0c0' },
    dune_wurm: { custom: 'wurm', fit: 0.92, cloth: '#b8905a', trim: '#e8d4a4', sand: '#d2b078' },
    buried_king: { cloth: '#d8b040', trim: '#2a7a8a', armor: 'bone', head: 'skull', weapon: 'great', skin: '#d8d0b0', crown: 1, eyes: '#ffd040', back: 'cloak', build: 1.14 },
    // the shattered peaks
    storm_zealot: { cloth: '#4a5aa8', trim: '#f0f6ff', armor: 'robe', head: 'hood', weapon: 'mace' },
    spark_sprite: { custom: 'wisp', cloth: '#a8d0ff', trim: '#ffffff' },
    cliff_lynx: { custom: 'redlynx', port: 'lynx', fit: 1.12, cloth: '#9a9aac', trim: '#eef0f8', belly: '#eceef6', spot: '#4a4a5a', paw: '#c2c2d0', sheen: '#d0d0e0', ear: '#eef0f8', nose: '#c87a84', eye: '#a8e0ff' },
    gale_elemental: { custom: 'elemental', cloth: '#b8d8f0', trim: '#ffffff' },
    storm_shaman: { cloth: '#2a4ab8', trim: '#d0e4ff', armor: 'robe', head: 'antler', weapon: 'staff', top: 'spark', glow: '#9fc4ff' },
    sky_siren: { custom: 'winged', fit: 0.9, cloth: '#b8c8f0', trim: '#ffffff', armor: 'tunic', head: 'circlet', weapon: 'claw', skin: '#e0e8f8', hair: '#f0f6ff', wings: { len: 22, cols: ['#8a9ac8', '#e0e8ff'] } },
    cloud_giant: { cloth: '#7a8ab8', trim: '#f0f6ff', armor: 'fur', head: 'wild', weapon: 'boulder', skin: '#b8c4e0', hair: '#f0f6ff', beard: 1, rock: '#8a8e9e' },
    thunderbird: { custom: 'tbird', fit: 0.7, cloth: '#3a4a8a', trim: '#a8d0ff', head: '#c8d8f4', beak: '#e8b84a', bolt: '#c8b0ff', eye: '#e8d0ff' },
    storm_tyrant: { custom: 'winged', fit: 0.8, cloth: '#2a3a8a', trim: '#f0c040', armor: 'plate', head: 'horned', weapon: 'great', skin: '#a8b8e0', eyes: '#a8e0ff', build: 1.12, wings: { len: 28, cols: ['#2a3460', '#7a9ae0'] } },
    // the glass garden
    shardling: { cloth: '#a8e8f0', trim: '#ffffff', armor: 'bare', head: 'bald', weapon: 'claw', skin: GLASS, eyes: '#ff70c0', ears: 1, build: 0.9, spikes: '#ffffff', clawCol: '#ffffff' },
    briar_archer: { cloth: '#3a8a5a', trim: '#f0a0c8', armor: 'leather', head: 'circlet', weapon: 'bow', back: 'quiver', skin: '#d8f0d8', hair: '#f0a0c8', ears: 1 },
    mirror_knight: { cloth: '#d0e8f0', trim: '#ffffff', armor: 'plate', head: 'great', weapon: 'sword', off: 'kite', eyes: '#70e0ff' },
    dream_stalker: { cloth: '#7a4a98', trim: '#f0c0ff', armor: 'leather', head: 'mask', weapon: 'daggers', back: 'cloak', eyes: '#f0a0ff', ghostly: 0.85 },
    enchantress: { cloth: '#e080c0', trim: '#fff0f8', armor: 'robe', head: 'circlet', weapon: 'staff', top: 'star', glow: '#ffb0e0', skin: '#f8e8f0', hair: '#fff0a0', ears: 1 },
    briar_hulk: { custom: 'treant', cloth: '#3a8a5a', trim: '#f070a0', bark: '#2a4a3a' },
    hour_weaver: { cloth: '#3aa898', trim: '#f0e0a0', armor: 'robe', head: 'antler', weapon: 'staff', top: 'hourglass', glow: '#7ff0e0', skin: '#d8f0e8', ears: 1, build: 1.1 },
    glass_stag: { custom: 'stag', port: 'greatelk', v: 'bramble', moss: '#8adcf0', leaf: '#d8fbff', fit: 0.76, cloth: '#bfe6f2', trim: '#70e0ff', rump: '#f2fdff', antler: '#eafcff', vine: '#7ad8f0', hoof: '#4a8aa0', legC: '#86bccc', eye: '#70e0ff', glow: '#c8f8ff' },
    glass_queen: { custom: 'winged', fit: 0.8, cloth: '#e0f4ff', trim: '#70e0ff', armor: 'robe', head: 'circlet', weapon: 'staff', top: 'star', glow: '#a8f0ff', skin: '#f0f8ff', hair: '#ffffff', crown: 1, eyes: '#70e0ff', build: 1.08, wings: { len: 28, cols: ['#70c8e0', '#e0ffff'] } },
  });

  // ---------------- the recruits of 2026-12-20 (those drawn as people, or people on horses) ----------------
  Object.assign(SUB, {
    lancerRider: { cloth: '#4a6aa8', trim: '#e0e0e8', armor: 'mail', head: 'helm', weapon: 'lance', off: 'kite', mounted: 1 },
    hussarRider: { cloth: '#a83a3a', trim: '#f0c860', armor: 'plate', head: 'feather', weapon: 'sword', back: 'cloak', mounted: 1 },
    stormRiderK: { cloth: '#3a5ab8', trim: '#e0ecff', armor: 'plate', head: 'horned', weapon: 'lance', back: 'cloak', eyes: '#a8e0ff', mounted: 1 },
    wildHuntRider: { cloth: '#3a6a4a', trim: '#c8e0a0', armor: 'fur', head: 'antler', weapon: 'spear', back: 'cloak', eyes: '#c8ffb0', skin: '#c8d0b8', mounted: 1 },
  });
  Object.assign(KITS, {
    herbalist: { cloth: '#6a8a4a', trim: '#e0d8a0', armor: 'robe', head: 'hood', weapon: 'staff', top: 'leaf', glow: '#b8f080', back: 'pack' },
    bogwitch: { cloth: '#4a4a2e', trim: '#a8c060', armor: 'robe', head: 'hat', weapon: 'staff', top: 'orb', glow: '#a8e060', hair: '#6a7a4a', skin: '#b8c8a0' },
    ratcatcher: { cloth: '#5a4a3a', trim: '#a89a7a', armor: 'leather', head: 'cap', weapon: 'daggers', back: 'pouch' },
    // a strongman, not a giant: bare arms (brawn: how thick), a sleeveless jerkin (the portrait shows his tunic), a ship's cable for a sling (cable) and a sack of rocks
    rocklobber: { cloth: '#94744c', trim: '#ddd0b0', armor: 'tunic', jerkin: 1, head: 'hair', hair: '#4a3020', beard: 1, weapon: 'sling', cable: 1, back: 'rocksack', build: 1.14, brawn: 1.3, rock: '#8e8a82' },
    longbowman: { cloth: '#4a6a3a', trim: '#d8c890', armor: 'leather', head: 'feather', weapon: 'bow', back: 'quiver', long: 1 },
    retiarius: { cloth: '#b88a4a', trim: '#e8d8a0', armor: 'sash', head: 'bald', weapon: 'spear', off: 'round', build: 1.04 },
    hexer: { cloth: '#5a2a6a', trim: '#c890e0', armor: 'robe', head: 'wild', hair: '#3a2a3a', weapon: 'staff', top: 'rune',      // wild hair and a rune: not the Gravecaller (user, 2026-12-21)
      glow: '#c070f0', dark: 1, eyes: '#e0a0ff' },
    timberwolf: { custom: 'wolf', cloth: '#7a7468', trim: '#3a3630', eye: '#f0c040' },
    lancer: { custom: 'mount', fit: 0.84, cloth: '#4a6aa8', trim: '#e0e0e8', mount: { hide: '#8a6a4a', mane: '#2a1e14', rider: 'lancerRider' } },
    hussar: { custom: 'mount', fit: 0.84, cloth: '#a83a3a', trim: '#f0c860', mount: { hide: '#3a2a20', mane: '#120c0a', capa: 1, rider: 'hussarRider' } },
    geomancer: { cloth: '#8a6a3a', trim: '#d8b870', armor: 'robe', head: 'circlet', weapon: 'staff', top: 'rune', glow: '#e8c070' },
    warchanter: { cloth: '#7a2a22', trim: '#e8c860', armor: 'mail', head: 'tonsure', weapon: 'mace', off: 'book' },
    zweihander: { cloth: '#8a3a3a', trim: '#e8d8b0', armor: 'plate', head: 'feather', weapon: 'great' },
    arbalester: { cloth: '#5a6a8a', trim: '#d8d8e0', armor: 'mail', head: 'kettle', weapon: 'xbow', off: 'tower', back: 'quiver' },
    abbess: { cloth: '#f0e8d8', trim: '#3a3a5a', armor: 'robe', head: 'hood', weapon: 'staff', top: 'sun', glow: '#fff0b0', halo: 1 },
    stormbow: { cloth: '#2a4a6a', trim: '#a8d8ff', armor: 'leather', head: 'hood', weapon: 'bow', back: 'cloakquiver', long: 1 },
    headsman: { cloth: '#2a2228', trim: '#5a4a4a', armor: 'leather', head: 'mask', weapon: 'axe2', build: 1.1, dark: 1 },
    glacierwarden: { cloth: '#9ad0e8', trim: '#f0faff', armor: 'plate', head: 'great', weapon: 'mace', off: 'tower', glow: '#bfeaff', build: 1.16, spikes: '#e0f6ff', eyes: '#bfeaff' },
    phantom: { cloth: '#aab4cc', trim: '#eef2ff', armor: 'leather', head: 'hood', weapon: 'daggers', back: 'cloak',      // pale: not the Unseen (user, 2026-12-21)
      eyes: '#e0e8ff', ghostly: 0.8 },
    stormrider: { custom: 'mount', fit: 0.84, cloth: '#3a5ab8', trim: '#e0ecff', mount: { hide: '#2a2e3a', mane: '#a8c8ff', chamfron: 1, eye: '#a8e0ff', rider: 'stormRiderK' } },
    astromancer: { cloth: '#2a2a6a', trim: '#f0e0a0', armor: 'robe', head: 'hat', weapon: 'staff', top: 'star', glow: '#c8c0ff', beard: 1, hair: '#e0e0e8' },
    paleastronomer: { cloth: '#d8d8e8', trim: '#3a3a6a', armor: 'robe', head: 'circlet', weapon: 'staff', top: 'orb', glow: '#a8a8ff', skin: '#f0f0f8', hair: '#ffffff', eyes: '#c8c8ff', back: 'cloak', crown: 1 },
    hearthmother: { cloth: '#c86a2a', trim: '#ffe0a0', armor: 'robe', head: 'circlet', weapon: 'staff', top: 'flame', glow: '#ffb060', hair: '#e8e0d0', back: 'cloak' },
    hollowwind: { cloth: '#a8c8c0', trim: '#f0fff8', armor: 'plate', head: 'great', weapon: 'katana', back: 'cloak', eyes: '#c8fff0', ghostly: 0.72 },
    wildhunt: { custom: 'mount', fit: 0.84, cloth: '#3a6a4a', trim: '#c8e0a0', mount: { hide: '#2a3a2a', mane: '#6aa87a', eye: '#a8ffb0', rider: 'wildHuntRider' } },
  });

  // a small portrait of a unit type, for the sidebars and panels (cached as an image)
  const icons = {};
  function icon(defId, px) {
    const key = defId + ':' + px;
    if (icons[key]) return icons[key];
    const d = G.UNITS && G.UNITS[defId];
    if (!d || !KITS[defId] || typeof document === 'undefined') return '';
    const c = document.createElement('canvas'), q = 2; c.width = c.height = px * q;
    const ctx = c.getContext('2d'), big = d.r > 24, sc = px * q / (big ? 52 : 34) * (10 / d.r);      // a big body is drawn smaller in its frame
    ctx.translate(px * q / 2, px * q / 2 + px * q * 0.06); ctx.scale(sc, sc);
    draw(ctx, { id: 2, def: d, team: 0, x: 0, y: 0, r: d.r, face: -Math.PI / 2, anim: 0, atkT: 9, flash: 0, castA: 0, moving: false, target: null, forge: 0 }, { time: 0.4 }, null, 0, 0, false, true);
    return (icons[key] = c.toDataURL());
  }

  // every kit here has a number its parts' pictures are kept under (kits added later, like the summons', have none: those are painted)
  for (const tab of [KITS, SUB]) for (const id in tab) { const k = tab[id]; k._n = KLIST.length; KLIST.push(k); KINFO.push(kitInfo(k)); }
  if (typeof document !== 'undefined') document.addEventListener('visibilitychange', function () { if (!document.hidden) flush(); });      // back from another tab or app: the pictures may not have been kept

  G.Fig = {
    // a figure that is no unit of the game (those who stand at a stop): k is a kit, as in KITS
    kit: function (ctx, k, x, y, r, face, id, t) { KITS.__folk = k; draw(ctx, { id: id || 1, def: { id: '__folk', r: r }, team: 0, x: x, y: y, r: r, face: face, anim: 0, atkT: 9, flash: 0, castA: 0, moving: false, target: null, forge: 0 }, { time: t === undefined ? 0.4 : t }, null, x, y, false, true); delete KITS.__folk; },
    shine: function (on) { if (on !== undefined) { SHINE = !!on; flush(); } return SHINE; },      // the bright touches (glints, lit rims): off unless asked for
    // baked parts: the renderer calls frame(ctx, quality, zoom) before it draws the field and frameEnd() after; flush() forgets every picture (a new land, a new size of field)
    frame: frame, frameEnd: frameEnd, flush: flush,
    baked: function (on) { if (on !== undefined) { BK.on = !!on && typeof document !== 'undefined'; flush(); } return BK.on; },
    bakeInfo: function () { return { on: BK.on, pictures: SPR.size, sheets: BK.pages.length, used: +(BK.pages.reduce(function (a, pg) { return a + pg.top; }, 0) / SHEET).toFixed(2), area: +(BK.area / (SHEET * SHEET)).toFixed(2), made: BK.made, wipes: BK.wipes, lean: BK.lean, stamped: BK.hit, painted: BK.miss, waiting: BK.pend.length }; },
    bakeSet: function (o) { if (o.per !== undefined) BK.per = o.per; if (o.max !== undefined) BK.max = o.max; if (o.over !== undefined) { BK.set = true; if (o.over !== BK.over) { BK.over = o.over; flush(); } } if (o.max !== undefined) BK.set = true; if (o.iso !== undefined) ISO = !!o.iso; },
    has: function (u) { return !!KITS[u.def.id]; },
    draw: function (ctx, u, R, sim, x, y) { draw(ctx, u, R, sim, x, y, false, false); },
    drawDown: function (ctx, u, R) { draw(ctx, u, R, null, u.x, u.y, true, false); },
    drawCorpse: function (ctx, u, R) { draw(ctx, u, R, null, u.x, u.y, true, true); },
    // what a soldier drops when they fall: { w: a weapon, s: a shield }
    gearOf: function (u) {
      const k = KITS[u.def.id];
      if (!k || k.custom) return null;
      const w = k.weapon, o = k.off, hw = !!REACH[w] || w === 'spear' || w === 'lance' || w === 'short' || w === 'staff', hs = o === 'kite' || o === 'round' || o === 'tower';
      return hw || hs ? { w: hw, s: hs } : null;
    },
    drawGear: function (ctx, u, R, x, y, rot, which) {
      const k = KITS[u.def.id], s = u.r / 10 * (k.fit || 1);
      const S = { u: u, k: k, t: R.time, id: u.id, down: true, T: tDown, P: palette(k, tDown, u.id, u.forge), walk: 0, step: 0, bounce: 0, atk: -1, ready: false, cast: 0, wind: 0, breathe: 0, look: 0, loaded: false };
      SV(ctx); ctx.translate(x, y); RT(ctx, rot); ctx.scale(s, s);
      ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.strokeStyle = OUT; ctx.lineWidth = PW;
      if (which === 'w') { ctx.translate(-6, 0); weapon(ctx, S, k, k.weapon, 0); } else shield(ctx, S, k, k.off);
      RS(ctx); ctx.lineCap = 'butt'; ctx.lineJoin = 'miter';
    },
    icon: icon, KITS: KITS, SUB: SUB,
    // for the summons' bodies, drawn in js/sumfig.js: the table of creature shapes and the brushes they are drawn with
    CUSTOM: CUSTOM,
    lib: { TAU: TAU, OUT: OUT, mix: mix, lerp: lerp, clamp01: clamp01, easeOut: easeOut, smooth: smooth, ell: ell, line: line, limb: limb, poly: poly, glow: glow, flame: flame, FS: FS, SV: SV, RS: RS, RT: RT, inkOf: inkOf, pw: function () { return PW; }, pk: function () { return PK; }, wing: wing, quadruped: quadruped, human: human, rider: rider,
      alpha: function () { return BASEA; } },
  };
})(typeof window !== 'undefined' ? window : globalThis);
