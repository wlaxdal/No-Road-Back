// NO ROAD BACK - canvas renderer: the field between the two sidebars. Ground tiles, units, projectiles, telegraphs,
// particles, formation overlay. The squad's column stands still on the canvas; the land scrolls past beneath it.
// Placeholder vector art only - every shape is drawn from code so it can be swapped for sprites later.
(function (root) {
  'use strict';
  const G = root.G;
  const CFG = G.CFG, U = G.util;
  const TAU = Math.PI * 2;
  // the interface's book face (the same as the sidebars'), and its plain face for small numbers
  const SERIF = '"Palatino Linotype", "Book Antiqua", Palatino, "URW Palladio L", Georgia, serif', SANS = '"Segoe UI", Candara, system-ui, sans-serif';

  const ZONE_COL = {
    fire: [255, 120, 40], acid: [160, 220, 60], web: [225, 225, 235], holy: [255, 236, 150], time: [90, 230, 220], vortex: [150, 80, 220], meteor: [255, 90, 40],
    blizzard: [190, 225, 255], gas: [150, 185, 60], grave: [70, 70, 84], vent: [255, 110, 30], rift: [130, 50, 200],
  };
  const PROJ_COL = { quill: '#efe4c8',
    arrow: '#e8dcb0', bolt: '#d8d8d8', stone: '#b8b0a0', orb: '#fff2b0', fire: '#ff8a30', fireball: '#ff7a20', ice: '#9fe0ff', arcane: '#c79bff', spark: '#9fc4ff', shadow: '#8a5ad0', thorn: '#9fd060',
    bomb: '#3a3a3a', ballista: '#e0d0a0', javelin: '#d0c090', shot: '#ffe9a0', rune: '#6fe0d8', note: '#ff9fd8', holy: '#fff6c0', boulder: '#8a8272', shell: '#444', web: '#e8e8f0', acid: '#b8e040', hex: '#b060e0',
  };
  const BOOM_COL = { fire: '#ff8a30', blast: '#ffd080', slam: '#d8c8a0', frost: '#a8e4ff', roots: '#7fbf50', holy: '#fff0a0', grave: '#9a9ab0', meteor: '#ff6a20', blizzard: '#c8ecff', vortex: '#a060e0', acid: '#b8e040',
    web: '#e8e8f0', gas: '#a8c850', vent: '#ff7a20', rift: '#a060e0', time: '#7fe6dc' };
  // battle items and camp supplies: the colour of the signal that goes up when one is used
  const ITEM_COL = { draught: '#7dfa8a', sip: '#7dfa8a', warhorn: '#ffb040', ironbark: '#8ce696', tonic: '#8ce696', quickoil: '#fff08c', aegis: '#bfe4ff', berserk: '#ff5030',
    banner: '#a8f0a0', salts: '#fff6c0', hounds: '#cfa070', thunder: '#fff0a0', holywater: '#fff6c0' };
  const ITEM_FLASH = { thunder: [255, 244, 170], holywater: [255, 246, 192] };

  function rgba(c, a) { return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + a + ')'; }
  function shade(hex, f) {            // lighten (f>0) or darken (f<0) a #rrggbb colour
    const n = parseInt(hex.slice(1), 16);
    let r = n >> 16, g = (n >> 8) & 255, b = n & 255;
    if (f >= 0) { r += (255 - r) * f; g += (255 - g) * f; b += (255 - b) * f; } else { r *= 1 + f; g *= 1 + f; b *= 1 + f; }
    return 'rgb(' + (r | 0) + ',' + (g | 0) + ',' + (b | 0) + ')';
  }
  const shadeCache = {};
  // a rarity's colour as 'r,g,b' (for the light under a summons)
  const trgb = function (t) { const c = (G.TIERS[t] || G.TIERS[1]).color, n = parseInt(c.slice(1), 16); return ((n >> 16) & 255) + ',' + ((n >> 8) & 255) + ',' + (n & 255); };
  function sh(hex, f) { const k = hex + f; return shadeCache[k] || (shadeCache[k] = shade(hex, f)); }

  class Renderer {
    // The ground has a canvas of its own under the field's (gcv), and the field's is see-through where nothing stands. On a
    // phone one outlined shape drawn on the same canvas as the full-screen ground made the whole frame cost half as much
    // again; apart, neither costs more than itself. Without gcv everything is on one canvas, as it used to be.
    constructor(canvas, game, gcv) {
      this.cv = canvas; this.gcv = gcv || null;
      this.ctx = canvas.getContext('2d', { alpha: !!gcv });
      this.gctx = gcv ? gcv.getContext('2d', { alpha: false }) : null;
      this.lay = false;               // this frame's ground went onto its own canvas
      this.game = game;
      this.q = 1;
      this.parts = [];
      this.warns = [];
      this.tiles = {}; this.tileOrder = [];
      this.shake = 0; this.time = 0;
      this.fade = 0; this.fadeDir = 0; this.card = null;
      this.amb = [];
      this.list = [];
      this.ui = { form: false, sel: null, hover: null, hoverU: null, drag: null, dx: 0, dy: 0, dropU: null, dropAll: false, sac: false };
      this.onFx = null;               // audio hook
      this.camY = 0; this.zoom = 1; this.viewH = CFG.H; this.viewL = 0; this.scroll = 0; this.lastScroll = null; this.ds = 0;
      this.acc = 0;                   // simulated time still owed to the world (set by the frame loop): the ground glides on by that much
      this.flashT = 0; this.flashC = null; this.dustT = 0;
    }
    setQuality(q) {
      this.q = q;
      this.cv.width = Math.round(CFG.W * q); this.cv.height = Math.round(CFG.H * q);
      if (this.gcv) { this.gcv.width = this.cv.width; this.gcv.height = this.cv.height; }
      this.tiles = {}; this.tileOrder = [];
      G.Fig.flush(); G.Scene.flush();      // the figures' pictures, and the trees', were made for the old size
    }
    reset() { this.lord = null; this.hold = false; this.lastScroll = null; this.flashT = 0; this.ui.hoverU = null; this.ui.mark = null; this.ui.recallHov = false; this.parts.length = 0; this.warns.length = 0; this.tiles = {}; this.tileOrder = []; this.amb.length = 0; this.shake = 0; G.Fig.flush(); G.Scene.flush(); }
    warn(side) { for (const w of this.warns) if (w.side === side) { w.t = 2.6; return; } this.warns.push({ side, t: 2.6 }); }
    biomeCard(b, delay) { this.card = { name: b.name, t: -(delay || 0), dread: !!(this.game.run && this.game.run.cycle > 0) }; this.tiles = {}; this.tileOrder = []; this.amb.length = 0; this.wx = null; this.siteCache = {}; this.siteOrder = []; G.Fig.flush(); G.Scene.flush(); }      // (a new land: the last one's foes and trees are forgotten)
    dreadIn() { this.dreadT = 0; this.shake = Math.max(this.shake, 12); }      // the first land of a new cycle: a blood moon rises over the field
    titleCard(name, sub, low, delay) { this.card = { name, sub, t: -(delay || 0), low: !!low }; }      // delay: seconds before it shows
    // the lord of a land does not simply walk on: when it comes into sight the fight holds its breath for a moment
    lordEnter(u, sub, col, onRoar) { this.lord = { u, sub, col: col || '#ff7a50', onRoar, t: -1, wait: 0, roared: false }; }
    lordStep(dt, camY) {
      const L = this.lord; if (!L) { this.hold = false; return 0; }
      const u = L.u, P = this.parts;
      if (u.dead || !this.game.sim || this.game.sim.units.indexOf(u) < 0) { this.lord = null; this.hold = false; return 0; }
      if (L.t < 0) { L.wait += dt; if (u.y - camY > 56 || L.wait > 7) L.t = 0; else return 0; }
      const T = 3.0; L.t += dt; this.hold = L.t < T - 0.35;
      if (L.t >= T + 0.25) { this.lord = null; this.hold = false; return 0; }
      const t = L.t;
      if (t < 1.0) {                                         // power gathers on it; the ground trembles
        this.shake = Math.max(this.shake, 2 + t * 4);
        if (P.length < 600) for (let i = 0; i < 2; i++) { const a = Math.random() * TAU, d = 90 + Math.random() * 80; P.push({ k: 'dot', x: u.x + Math.cos(a) * d, y: u.y + Math.sin(a) * d * 0.8, vx: -Math.cos(a) * d * 1.5, vy: -Math.sin(a) * d * 1.2, life: 0.6, max: 0.6, c: L.col, r: 2.6 }); }
        if (Math.random() < dt * 5) P.push({ k: 'ring', x: u.x, y: u.y, r0: u.r + 90, r1: u.r + 4, life: 0.5, max: 0.5, c: L.col, w: 2 });
      } else if (!L.roared) {                                // and then it lets everyone know
        L.roared = true; this.shake = Math.max(this.shake, 16);
        for (let i = 0; i < 3; i++) P.push({ k: 'shock', x: u.x, y: u.y, r0: u.r, r1: 200 + i * 130, life: 0.8 + i * 0.15, max: 0.8 + i * 0.15, delay: i * 0.1, c: i ? L.col : '#ffffff', w: 6 - i, fill: i ? 0 : 0.08 });
        P.push({ k: 'rays', x: u.x, y: u.y, r: u.r + 80, n: 14, life: 0.7, max: 0.7, c: L.col, spin: 1.2 });
        P.push({ k: 'flash', x: u.x, y: u.y, r: u.r * 3, life: 0.4, max: 0.4, c: '#ffffff', grow: 1.2 });
        P.push({ k: 'cracks', g: 1, x: u.x, y: u.y, r: u.r * 3.2, life: 5, max: 5, seed: Math.random() * 100, c: '#140c0a' });
        for (let i = 0; i < 18; i++) { const a = i * TAU / 18 + Math.random() * 0.3, v = 120 + Math.random() * 140; P.push({ k: 'smoke', x: u.x + Math.cos(a) * u.r, y: u.y + Math.sin(a) * u.r, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.8, life: 0.8 + Math.random() * 0.5, max: 1.3, r: 9 + Math.random() * 8, c: '170,150,130', a: 0.45 }); }
        if (L.onRoar) L.onRoar();
      }
      // the view leans up the road toward it, then settles back
      const k = t < 0.6 ? t / 0.6 : t > T - 0.6 ? Math.max(0, (T - t) / 0.6) : 1, e = k * k * (3 - 2 * k);
      return Math.max(0, Math.min(150, 250 - (u.y - camY))) * e;
    }
    drawLord() {
      const L = this.lord, ctx = this.ctx; if (!L || L.t < 0) return;
      const t = L.t, T = 3.0, W = CFG.W, H = CFG.H, k = Math.min(1, t / 0.4) * Math.min(1, Math.max(0, (T + 0.2 - t) / 0.5)), bar = 52 * k * k * (3 - 2 * k);
      ctx.fillStyle = 'rgba(0,0,0,' + (0.16 * k).toFixed(3) + ')'; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#07080b'; ctx.fillRect(0, 0, W, bar); ctx.fillRect(0, H - bar, W, bar);
      ctx.fillStyle = L.col; ctx.globalAlpha = 0.5 * k; ctx.fillRect(0, bar, W, 1.5); ctx.fillRect(0, H - bar - 1.5, W, 1.5); ctx.globalAlpha = 1;
      // (no name banner across the field: user, 2026-12-18. Its name stands over it as on any lord)
    }

    // ------------------------------------------------------------------ fx -> particles
    consumeFx() {
      const sim = this.game.sim;
      if (!sim) return;
      const fx = sim.fx, P = this.parts;
      for (let i = 0; i < fx.length; i++) {
        const e = fx[i];
        if (this.onFx) this.onFx(e);
        if (e.t === 'stopfx') { if (G.StopFx) G.StopFx.spawn(this, e); continue; }      // a choice made at a stop, shown on the squad
        if (P.length > 700 && e.t !== 'death' && e.t !== 'boom') continue;
        if (G.Vfx.spawn(this, e)) continue;
        switch (e.t) {
          case 'hit':
            if (e.big || e.crit || e.n >= (e.team === 0 ? 8 : 14)) {
              const sz = Math.min(20, (e.crit ? 14 : e.big ? 12.5 : 10.5) + Math.sqrt(e.n) * 0.28), L = e.crit || e.big ? 0.85 : 0.65;
              P.push({ k: 'text', x: e.x + (Math.random() - 0.5) * 12, y: e.y - 4, vx: (Math.random() - 0.5) * 44, vy: -62 - Math.random() * 18, grav: 150, life: L, max: L, s: Math.round(e.n) + (e.crit ? '!' : ''), c: e.crit ? '#ffe45a' : e.team === 0 ? '#ff7a6a' : '#ffffff', size: sz });
            }
            if (e.big) this.shake = Math.max(this.shake, e.team === 0 ? (e.crit ? 6 : 4.5) : (e.crit ? 4 : 2.6));       // a heavy blow is felt
            break;
          case 'heal': if (e.n >= 4) P.push({ k: 'text', x: e.x + (Math.random() - 0.5) * 8, y: e.y - 4, vy: -30, life: 0.85, max: 0.85, s: '+' + Math.round(e.n), c: '#7dfa8a', size: Math.min(16, 11 + Math.sqrt(e.n) * 0.25) }); break;
          case 'miss': P.push({ k: 'text', x: e.x, y: e.y - 12, vy: -22, life: 0.8, max: 0.8, s: 'DODGE', c: '#d8f0ff', size: 10 }); break;      // a dodged blow or shot, above the dodger's head
          case 'coin': P.push({ k: 'text', x: e.x, y: e.y - 8, vy: -30, life: 0.9, max: 0.9, s: '+' + e.n, c: '#ffd75a', size: 12 }); break;
          case 'loot': P.push({ k: 'ring', x: e.x, y: e.y, r0: 4, r1: 26, life: 0.6, max: 0.6, c: '#ffe9a0', w: 2 }); P.push({ k: 'text', x: e.x, y: e.y - 12, vy: -22, life: 1.0, max: 1.0, s: 'loot!', c: '#ffe9a0', size: 12 }); break;
          case 'death':
            for (let j = 0; j < (e.boss ? 26 : 5); j++) { const a = Math.random() * TAU, s = 30 + Math.random() * (e.boss ? 190 : 70); P.push({ k: 'dot', x: e.x, y: e.y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 0.45 + Math.random() * 0.3, max: 0.75, c: e.c, r: 2 + Math.random() * (e.boss ? 5 : 2.5) }); }
            P.push({ k: 'stain', x: e.x, y: e.y, r: e.r * 1.1, life: 7, max: 7, c: e.team === 0 ? '#5a1010' : '#2a1a1a' });
            if (e.boss) { this.shake = Math.max(this.shake, 14); P.push({ k: 'ring', x: e.x, y: e.y, r0: 10, r1: 260, life: 0.9, max: 0.9, c: '#fff', w: 5 }); }
            break;
          case 'down': P.push({ k: 'ring', x: e.x, y: e.y, r0: e.r, r1: e.r + 22, life: 0.5, max: 0.5, c: '#ff5a4a', w: 3 }); P.push({ k: 'text', x: e.x, y: e.y - e.r - 6, vy: -18, life: 1.2, max: 1.2, s: 'DOWN', c: '#ff5a4a', size: 12 }); break;
          case 'revive': P.push({ k: 'ring', x: e.x, y: e.y, r0: (e.r || 20) + 24, r1: (e.r || 20) * 0.3, life: 0.6, max: 0.6, c: '#fff6c0', w: 3 }); break;
          case 'levelup': P.push({ k: 'ring', x: e.x, y: e.y, r0: (e.r || 20) * 0.4, r1: (e.r || 20) + 14, life: 0.7, max: 0.7, c: '#ffe45a', w: 2.5 }); P.push({ k: 'text', x: e.x, y: e.y - (e.r || 10) - 8, vy: -22, life: 1.0, max: 1.0, s: 'LEVEL UP', c: '#ffe45a', size: 11 }); break;
          case 'boom': {
            const c = BOOM_COL[e.k] || '#ffd080';
            P.push({ k: 'boom', x: e.x, y: e.y, r: e.r, life: 0.38, max: 0.38, c });
            if (e.r > 120) this.shake = Math.max(this.shake, Math.min(10, e.r / 21));
            break;
          }
          case 'ring': P.push({ k: 'ring', x: e.x, y: e.y, r0: 8, r1: e.r, life: 0.45, max: 0.45, c: e.c, w: e.q ? 2 : 3 }); break;
          case 'swing': P.push({ k: 'arc', x: e.x, y: e.y, r: e.r, life: 0.18, max: 0.18, c: e.team === 0 ? '#ffffff' : '#ffb0a0' }); break;
          case 'cast': P.push({ k: 'ring', x: e.x, y: e.y, r0: e.r + 2, r1: e.r + 14, life: 0.3, max: 0.3, c: e.team === 0 ? '#bfe4ff' : '#ffb4b4', w: 2 }); break;
          case 'beam': case 'bolt': case 'slash': P.push({ k: 'line', x: e.x, y: e.y, x2: e.x2, y2: e.y2, life: 0.22, max: 0.22, c: e.c || (e.t === 'bolt' ? '#bcd8ff' : '#ffffff'), w: e.t === 'bolt' ? 3 : 2, jag: e.t === 'bolt' }); break;
          case 'beamfire': P.push({ k: 'line', x: e.x, y: e.y, x2: e.x2, y2: e.y2, life: 0.35, max: 0.35, c: e.k === 'ice' ? '#bfeaff' : e.k === 'void' ? '#c080ff' : '#d8a0ff', w: e.w }); this.shake = Math.max(this.shake, 6); break;
          case 'eclipse': this.eclT = e.off ? Math.min(this.eclT || 0, 0.6) : e.dur; break;
          case 'tele': {      // Recall: a column of pale blue light where a soldier is taken up, and where it is set down
            const r = e.r || 14, L = e.land ? 0.6 : 0.45;
            P.push({ k: 'tele', x: e.x, y: e.y, r: r, life: L, max: L, land: e.land ? 1 : 0 });
            if (e.land) P.push({ k: 'ring', x: e.x, y: e.y, r0: r * 0.4, r1: r + 26, life: 0.5, max: 0.5, c: '#bfe4ff', w: 2.5 });
            for (let j = 0; j < (e.land ? 6 : 9); j++) { const a = Math.random() * TAU, s = 8 + Math.random() * 26, l = 0.4 + Math.random() * 0.3; P.push({ k: 'dot', x: e.x + Math.cos(a) * r * 0.6, y: e.y + Math.sin(a) * r * 0.4, vx: Math.cos(a) * s, vy: -50 - Math.random() * 90, life: l, max: l, c: j & 1 ? '#eaf6ff' : '#8fc8ff', r: 1.6 + Math.random() * 1.4 }); }
            break;
          }
          case 'blink': P.push({ k: 'ring', x: e.x, y: e.y, r0: 16, r1: 2, life: 0.25, max: 0.25, c: '#b8a0ff', w: 2 }); break;
          case 'poof': for (let j = 0; j < 5; j++) { const a = Math.random() * TAU; P.push({ k: 'dot', x: e.x, y: e.y, vx: Math.cos(a) * 30, vy: Math.sin(a) * 30, life: 0.35, max: 0.35, c: e.c, r: 2.5 }); } break;
          case 'charge': P.push({ k: 'ring', x: e.x, y: e.y, r0: 6, r1: 24, life: 0.3, max: 0.3, c: '#e8d8b0', w: 2 }); break;
          case 'cone': P.push({ k: 'cone', x: e.x, y: e.y, ang: e.ang, len: e.len, arc: e.arc, life: 0.4, max: 0.4 }); break;
          case 'enrage': P.push({ k: 'ring', x: e.x, y: e.y, r0: e.r, r1: e.r + 60, life: 0.7, max: 0.7, c: '#ff3020', w: 4 }); P.push({ k: 'text', x: e.x, y: e.y - e.r - 10, vy: -16, life: 1.4, max: 1.4, s: 'ENRAGED', c: '#ff4030', size: 14 }); break;
          case 'item': {
            const c = ITEM_COL[e.k] || (e.battle ? '#ffd080' : '#a8f0a0');
            P.push({ k: 'text', x: e.x, y: e.y - (e.one ? 14 : 92), vy: -14, life: 1.5, max: 1.5, s: G.CONSUMABLES[e.k].name, c, size: e.one ? 11 : 15 });
            if (ITEM_FLASH[e.k]) { this.flashC = ITEM_FLASH[e.k]; this.flashT = 0.45; }
            break;
          }
          case 'status': {
            const s = { brace: 'BRACED', prison: 'BOUND', afflict: 'AFFLICTED', net: 'NETTED', peril: '!', pin: 'PINNED', curse: 'HEXED' }[e.k];
            if (s) P.push({ k: 'text', x: e.x, y: e.y - (e.r || 10) - 8, vy: -18, life: 0.9, max: 0.9, s, c: e.k === 'afflict' || e.k === 'peril' ? '#ff6a5a' : '#e0c0ff', size: e.k === 'peril' ? 16 : 10 });
            break;
          }
          default: break;
        }
      }
      fx.length = 0;
    }

    // ------------------------------------------------------------------ ground tiles (cached per 400px chunk)
    tile(ci) {
      const b = this.game.leg ? this.game.leg.biome : this.game.biome;
      const key = b.id + ':' + ci;
      let t = this.tiles[key];
      if (t) return t;
      const q = this.q, W = CFG.W, H = 400;
      const EX = t_ex(b);         // (the land painted beyond the field's sides, for the wild: G.Scene.wideOn)
      t = document.createElement('canvas');
      t.width = Math.round((W + 2 * EX) * q); t.height = Math.round(H * q);
      const c = t.getContext('2d');
      c.scale(q, q); c.translate(EX, 0);
      t.props = G.Scene.tile(c, b, ci, this.game.run.seed);          // paints the ground; returns what glows and bubbles on it
      t.ex = EX;
      if (EX) { t.crowns = G.Scene.crowns(ci, this.game.run.seed, b, q * 0.8); t.border = t.crowns.front; } else t.border = G.Scene.border(ci, this.game.run.seed);
      this.tiles[key] = t; this.tileOrder.push(key);
      if (this.tileOrder.length > (EX ? 7 : 9)) { const old = this.tileOrder.shift(); delete this.tiles[old]; }
      return t;
    }

    // ------------------------------------------------------------------ frame
    draw(dt) {
      const g = this.game, ctx = this.ctx, q = this.q;
      this.time += dt;
      ctx.setTransform(q, 0, 0, q, 0, 0);
      if (!g.sim || !g.run) { ctx.fillStyle = '#14161c'; ctx.fillRect(0, 0, CFG.W, CFG.H); this.drawCard(dt); return; }
      const sim = g.sim, leg = g.leg, biome = leg ? leg.biome : g.biome;
      const march = g.state === 'march';
      let sx = 0, sy = 0;
      if (this.shake > 0.3) { sx = (Math.random() - 0.5) * this.shake; sy = (Math.random() - 0.5) * this.shake; this.shake *= Math.pow(0.002, dt); } else this.shake = 0;
      // The column is the frame of reference: soldiers standing at their posts do not move a pixel, and the land glides
      // past underneath. Between two steps of the simulation the ground keeps moving by the time still owed, so the
      // scroll is even at any frame rate.
      const lead = march ? sim.vel * this.acc : 0;
      const scroll = this.scroll = sim.scroll + lead;
      let ds = this.lastScroll === null ? 0 : scroll - this.lastScroll;
      if (ds < 0 || ds > 60) ds = 0;
      this.lastScroll = scroll; this.ds = ds; this.lead = lead;
      // the view follows the squad (sim.updateCam): its middle slides up the road in a fight, and it draws back
      // (sim.zoom below 1) when the squad spreads too far to fit
      const z = this.zoom = sim.zoom || 1, vh = this.viewH = CFG.H / z, vl = this.viewL = CFG.W / 2 - CFG.W / (2 * z);
      if (G.figBake) G.Fig.frame(ctx, q, z);      // from here to frameEnd the figures' rigid parts are stamped from pictures of them
      G.Scene.frame(ctx, q, z);                   // and so are trees and boulders
      let camY = sim.anchor.y - CFG.ANCHOR_SY + CFG.H / 2 + (sim.pan || 0) - vh / 2;
      camY = this.camY = camY - this.lordStep(dt, camY);
      // The ground goes onto its own canvas, and the field's is wiped clear. A night march keeps both on one canvas,
      // its dark laid over the two together.
      const lay = this.lay = !!this.gctx && !(leg && leg.road && leg.road.mod === 'night'), gx = lay ? this.gctx : ctx;
      if (lay) { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, this.cv.width, this.cv.height); ctx.setTransform(q, 0, 0, q, 0, 0); gx.setTransform(q, 0, 0, q, 0, 0); }
      const tx = Math.round(sx), ty = Math.round(sy) - camY;
      if (z !== 1) { ctx.translate(CFG.W / 2, 0); ctx.scale(z, z); ctx.translate(-CFG.W / 2, 0); if (lay) { gx.translate(CFG.W / 2, 0); gx.scale(z, z); gx.translate(-CFG.W / 2, 0); } }
      ctx.translate(tx, ty); if (lay) gx.translate(tx, ty);

      // ground (a flat fill underneath hides the hairline between two tiles at fractional offsets)
      gx.fillStyle = biome.ground; gx.fillRect(vl - 20, camY - 20, CFG.W / z + 40, vh + 40);
      const c0 = Math.floor((camY - 20 - scroll) / 400), c1 = Math.floor((camY + vh + 20 - scroll) / 400);
      for (let ci = c0; ci <= c1; ci++) { const t = this.tile(ci); gx.drawImage(t, -t.ex, ci * 400 + scroll, CFG.W + 2 * t.ex, 400.6); }
      const wide = G.Scene.wideOn(biome);
      if (z < 1 && !wide) {                              // beyond the field's edges: the same land, mirrored and in shadow
        for (let k = 0; k < 2; k++) {
          gx.save(); gx.translate(k ? 2 * CFG.W : 0, 0); gx.scale(-1, 1);
          for (let ci = c0; ci <= c1; ci++) gx.drawImage(this.tile(ci), 0, ci * 400 + scroll, CFG.W, 400.6);
          gx.restore();
        }
      }
      for (let ci = c0; ci <= c1; ci++) G.Scene.props(ctx, this.tile(ci).props, ci * 400 + scroll, this.time);

      // a little dust under marching boots
      if (march && dt > 0 && sim.vel > 8 && !sim.combat) {
        this.dustT -= dt;
        if (this.dustT <= 0) {
          this.dustT = 0.08;
          const ro = g.run.roster, u = ro.length ? ro[(Math.random() * ro.length) | 0] : null;
          if (u && !u.dead && !u.flying && this.parts.length < 600) this.parts.push({ k: 'dust', x: u.x + (Math.random() - 0.5) * u.r * 1.6, y: u.y + u.r * 0.7, life: 0.9, max: 0.9, c: sh(biome.road, 0.3), r: 1.5 + Math.random() * 2 });
        }
      }

      // stains and other ground-level particles
      this.sites = this.sitesNow(g, leg);
      this.drawPoi(ctx, g, leg, false);
      {      // footprints, where the road is soft: earth, mud, snow, sand. Never on flags or rock, on the turf, or in a stop's yard
        const kind = G.Scene.LOOK[biome.id] ? G.Scene.LOOK[biome.id].road : '', soft = kind === 'dirt' || kind === 'mud' || kind === 'snow';
        if (this.stepKey !== biome.id) { this.stepKey = biome.id; this.stepCol = sh(biome.road, kind === 'snow' ? -0.2 : -0.3); }
        const S = this.sites, sc = this.scroll, mid = CFG.W / 2, half = G.Scene.ROAD - 8, H = G.Sites.HALF + 10;
        G.Vfx.steps(ctx, this, sim, soft, this.stepCol, kind === 'dirt' ? 0.42 : 0.38, kind === 'dirt' ? 5 : 8, function (x, y) {
          if (Math.abs(x - mid) > half) return false;
          for (let i = 0; i < S.length; i++) if (Math.abs(y - (S[i].wy + sc)) < H) return false;
          return true;
        });
      }
      this.drawParts(ctx, dt, true);
      G.Vfx.zones(ctx, sim, this);
      if (this.ui.form) this.drawSlots(ctx, g);
      else if (this.ui.formPick) this.drawFormPreview(ctx, g);
      else if (this.ui.recallHov && g.state === 'march') this.drawRecallPosts(ctx, g);
      const ca = this.ui.callAt;
      if (ca) {        // a summons token held over the field: where it would arrive (red when there is no battle to call it into)
        const c = ca.ok ? ca.c : '#ff5a4a', rr = ca.r * 1.45;
        ctx.save(); ctx.globalAlpha = 0.16; ctx.fillStyle = c; ctx.beginPath(); ctx.ellipse(ca.x, ca.y, rr, rr * 0.8, 0, 0, TAU); ctx.fill();
        ctx.globalAlpha = 0.85; ctx.strokeStyle = c; ctx.lineWidth = 2.5; ctx.setLineDash([8, 6]); ctx.lineDashOffset = -this.time * 24; ctx.beginPath(); ctx.ellipse(ca.x, ca.y, rr, rr * 0.8, 0, 0, TAU); ctx.stroke(); ctx.restore();
      }

      // y-sorted bodies: units, downed, obstacles
      const L = this.list; L.length = 0;
      const mg = CFG.MAXR + 20, top = camY - mg, bot = camY + vh + mg;      // a body half off the view is still drawn, however big
      for (const u of sim.units) if (!u.dead && u.y > top && u.y < bot && u.x > vl - mg && u.x < CFG.W - vl + mg) L.push(u);
      for (const u of sim.downed) if (u.down) L.push(u);
      if (g.syncObstacles) g.syncObstacles();
      const obs = sim.obstacles;
      for (const o of obs) if (o.y > top && o.y < bot + 40) L.push(o);
      L.sort(byY);
      for (let i = 0; i < L.length; i++) { const o = L[i]; if (o.def) { if (o.down) this.drawDowned(ctx, o); else { G.Vfx.aura(ctx, o, sim, this, false); this.drawUnit(ctx, o, sim); G.Vfx.aura(ctx, o, sim, this, true); } } else this.drawObstacle(ctx, o, biome, o.wy + scroll); }

      // the tree line at the field's edges stands over whatever walks beneath it (and the deep wood, where there is one)
      // ...but thins to a glimpse over anyone standing under it, so a fight at the road's edge is never hidden (user, 2026-12-20)
      const holes = this.canopyHoles(L), cx = holes.length ? this.canopyCtx(ctx) : ctx;
      if (wide) for (let ci = c0 - 1; ci <= c1 + 1; ci++) this.drawCrowns(cx, this.tile(ci), ci, scroll);
      for (let ci = c0 - 1; ci <= c1; ci++) { const bd = this.tile(ci).border; for (let i = 0; i < bd.length; i++) { const o = bd[i], oy = o.wy + scroll; if (oy > top - 20 && oy < bot + 20 && !this.inSite(o.wy, o.r)) G.Scene.obstacle(cx, o, biome, oy, this.time); } }
      if (holes.length) this.canopyCut(ctx, cx, holes);
      this.drawPoi(ctx, g, leg, true);

      G.Vfx.beams(ctx, sim, this);
      G.Vfx.projs(ctx, sim, this);
      G.Vfx.hazards(ctx, sim, this, dt);
      this.drawParts(ctx, dt, false);
      this.drawBars(ctx, L, sim);
      this.drawSwap(ctx, g);
      if (z < 0.999 && !wide) {                          // beyond the field's edges the land is lost in fog: it thickens outwards and nothing ends in a hard line
        const m = -vl + 20, y0 = camY - 20, hh = vh + 40, IN = 46;
        const fs = Math.min(1, (1 - z) / 0.06); ctx.globalAlpha = fs * fs * (3 - 2 * fs);      // the fog gathers and thins with the zoom, so it never pops in or out
        for (let k = 0; k < 2; k++) {
          const x0 = k ? CFG.W - IN : IN, x1 = k ? CFG.W + m : -m, gr = ctx.createLinearGradient(x0, 0, x1, 0), f = IN / (IN + m);
          gr.addColorStop(0, 'rgba(14,17,24,0)'); gr.addColorStop(f, 'rgba(14,17,24,0.5)'); gr.addColorStop(Math.min(1, f + (1 - f) * 0.45), 'rgba(14,17,24,0.9)'); gr.addColorStop(1, 'rgba(14,17,24,1)');
          ctx.fillStyle = gr; ctx.fillRect(Math.min(x0, x1), y0, IN + m, hh);
        }
        ctx.globalAlpha = 1;
      }

      G.Fig.frameEnd(); G.Scene.frameEnd();
      ctx.setTransform(q, 0, 0, q, 0, 0);
      if (wide) this.edgeMist(ctx);
      this.drawAmbience(ctx, dt, biome, leg);
      this.drawDread(ctx, dt);
      this.drawLord();
      this.drawCard(dt);
    }

    // the places where stages end: the one ahead, and the one just left behind
    sitesNow(g, leg) {
      const out = [];
      if (g.prevSite) out.push(g.prevSite);
      const s = g.siteOf ? g.siteOf(leg) : null; if (s) out.push(s);
      return out;
    }
    siteLayer(type, biome) {
      const key = type + ':' + biome.id + ':' + this.q, C = this.siteCache || (this.siteCache = {}), O = this.siteOrder || (this.siteOrder = []);
      let t = C[key]; if (t) return t;
      const q = this.q, S = G.Sites;
      const PX = S.PADX;      // (a stop's yards and the paths off them reach past the field's sides)
      t = document.createElement('canvas'); t.width = Math.round((CFG.W + 2 * PX) * q); t.height = Math.round(S.HALF * 2 * q);
      const c = t.getContext('2d'); c.scale(q, q); c.translate(CFG.W / 2 + PX, S.HALF);
      t.anim = S.paint(c, type, biome);
      C[key] = t; O.push(key); if (O.length > 4) delete C[O.shift()];
      return t;
    }
    drawPoi(ctx, g, leg, over) {
      const L = this.sites, S = G.Sites;
      for (let i = 0; i < L.length; i++) {
        const s = L[i], y = s.wy + this.scroll;
        if (y < this.camY - S.HALF - 40 || y > this.camY + this.viewH + S.HALF + 40) continue;
        const layer = this.siteLayer(s.type, s.biome);
        if (!over) ctx.drawImage(layer, -S.PADX, y - S.HALF, CFG.W + 2 * S.PADX, S.HALF * 2);
        S.anim(ctx, layer.anim, CFG.W / 2, y, this.time, over);
        // (no name tag over a stop as it comes into view: only the banner when the column halts there. User, 2026-12-20)
      }
    }

    // Who stands where the trees reach over the field: only near its two sides, where the wood and its front row stand
    canopyHoles(L) {
      const H = this.holes || (this.holes = []); H.length = 0; const W = CFG.W, E = 190;
      for (let i = 0; i < L.length; i++) { const u = L[i]; if (!u.def || (u.x > E && u.x < W - E)) continue; H.push(u); }
      return H;
    }
    // the canopy is painted apart (same view), then a soft hole is taken out of it over each of them, and it is laid on
    canopyCtx(ctx) {
      const cv = ctx.canvas; let oc = this.canopyCv;
      if (!oc) { oc = this.canopyCv = document.createElement('canvas'); this.canopyX = oc.getContext('2d'); }
      if (oc.width !== cv.width || oc.height !== cv.height) { oc.width = cv.width; oc.height = cv.height; }
      const c = this.canopyX; c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; c.clearRect(0, 0, oc.width, oc.height); c.setTransform(ctx.getTransform());
      return c;
    }
    canopyCut(ctx, c, holes) {
      c.globalCompositeOperation = 'destination-out';
      for (let i = 0; i < holes.length; i++) {
        const u = holes[i], R = Math.max(46, u.r * 2.6 + 22), x = u.x, y = u.y - u.r * 0.3 - (u.flying ? 18 : 0), g = c.createRadialGradient(x, y, R * 0.3, x, y, R);
        g.addColorStop(0, 'rgba(0,0,0,0.8)'); g.addColorStop(0.55, 'rgba(0,0,0,0.55)'); g.addColorStop(1, 'rgba(0,0,0,0)');
        c.fillStyle = g; c.beginPath(); c.arc(x, y, R, 0, TAU); c.fill();
      }
      c.globalCompositeOperation = 'source-over';
      ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.drawImage(this.canopyCv, 0, 0); ctx.restore();
    }
    // the deep wood of one chunk, left out where a stop stands
    drawCrowns(ctx, t, ci, scroll) {
      const cr = t.crowns; if (!cr) return;
      const a0 = ci * 400 - cr.pad, a1 = a0 + cr.h, cut = [];
      for (const s of this.sites) { const lo = s.wy - G.Sites.HALF - 30, hi = s.wy + G.Sites.HALF + 30; if (hi > a0 && lo < a1) cut.push([lo, hi]); }
      cut.sort(function (p, q2) { return p[0] - q2[0]; });
      const segs = []; let y = a0;
      for (const p of cut) { if (p[0] > y) segs.push([y, Math.min(p[0], a1)]); y = Math.max(y, p[1]); }
      if (y < a1) segs.push([y, a1]);
      const piece = function (C, lo, hi) { if (hi - lo < 1) return; for (const st of C.strips) ctx.drawImage(st.cv, 0, (lo - a0) * C.q, st.cv.width, (hi - lo) * C.q, st.x0, lo + scroll, C.w, hi - lo); };
      for (const sg of segs) piece(cr, sg[0], sg[1]);
      if (cut.length) {      // beside a stop the wood stands on, but no tree of it reaches into the stop's yard
        const cc = t.crownsCut || (t.crownsCut = G.Scene.crowns(ci, this.game.run.seed, this.game.leg ? this.game.leg.biome : this.game.biome, cr.q, true));
        for (const p of cut) piece(cc, Math.max(a0, p[0]), Math.min(a1, p[1]));
      }
    }
    // a soft mist at the view's two side edges, at any zoom
    edgeMist(ctx) {
      const W = CFG.W, H = CFG.H, M = 90;
      if (!this.mistG) {
        const mk = function (x0, x1) { const g = ctx.createLinearGradient(x0, 0, x1, 0); g.addColorStop(0, 'rgba(196,204,196,0.34)'); g.addColorStop(0.18, 'rgba(150,162,152,0.2)'); g.addColorStop(1, 'rgba(150,162,152,0)'); return g; };
        const dk = function (x0, x1) { const g = ctx.createLinearGradient(x0, 0, x1, 0); g.addColorStop(0, 'rgba(10,16,12,0.5)'); g.addColorStop(1, 'rgba(10,16,12,0)'); return g; };
        this.mistG = [mk(0, M), mk(W, W - M), dk(0, M * 0.7), dk(W, W - M * 0.7)];
      }
      const m = this.mistG;
      ctx.fillStyle = m[2]; ctx.fillRect(0, 0, M * 0.7, H); ctx.fillStyle = m[3]; ctx.fillRect(W - M * 0.7, 0, M * 0.7, H);
      ctx.fillStyle = m[0]; ctx.fillRect(0, 0, M, H); ctx.fillStyle = m[1]; ctx.fillRect(W - M, 0, M, H);
    }
    inSite(wy, r) { const L = this.sites; for (let i = 0; i < L.length; i++) if (Math.abs(wy - L[i].wy) < G.Sites.HALF + r) return true; return false; }
    drawObstacle(ctx, o, b, y) {
      return G.Scene.obstacle(ctx, o, b, y, this.time);
    }
    drawObstacleOld(ctx, o, b, y) {
      const x = o.x, r = o.r;
      ctx.fillStyle = 'rgba(0,0,0,0.22)'; ctx.beginPath(); ctx.ellipse(x + 4, y + r * 0.55, r * 1.05, r * 0.6, 0, 0, TAU); ctx.fill();
      if (o.tree) {
        ctx.fillStyle = sh(b.tree, -0.25); ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
        ctx.fillStyle = b.tree; ctx.beginPath(); ctx.arc(x - r * 0.18, y - r * 0.22, r * 0.78, 0, TAU); ctx.fill();
        ctx.fillStyle = sh(b.tree, 0.18); ctx.beginPath(); ctx.arc(x - r * 0.3, y - r * 0.38, r * 0.42, 0, TAU); ctx.fill();
      } else {
        ctx.fillStyle = sh(b.rock, -0.2); ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
        ctx.fillStyle = b.rock; ctx.beginPath(); ctx.ellipse(x - r * 0.12, y - r * 0.18, r * 0.8, r * 0.7, 0.4, 0, TAU); ctx.fill();
        ctx.fillStyle = sh(b.rock, 0.22); ctx.beginPath(); ctx.ellipse(x - r * 0.28, y - r * 0.34, r * 0.36, r * 0.26, 0.4, 0, TAU); ctx.fill();
      }
    }

    // An area effect is a warning and then a single blow: the circle fills as the moment comes, lands once, and is gone.
    drawZones(ctx, sim) {
      const zs = sim.zones, t = this.time;
      for (let i = 0; i < zs.length; i++) {
        const z = zs[i];
        const col = ZONE_COL[z.kind] || [235, 205, 160];
        const f = Math.max(0, Math.min(1, 1 - z.warn / (z.w0 || 1)));
        const ours = z.side === 0 && !z.neutral;
        const pulse = 0.5 + 0.5 * Math.sin(t * (9 + 16 * f));
        ctx.fillStyle = rgba(col, ours ? 0.06 : 0.08 + 0.08 * f); ctx.beginPath(); ctx.arc(z.x, z.y, z.r, 0, TAU); ctx.fill();
        ctx.fillStyle = rgba(col, ours ? 0.10 : 0.16 + 0.12 * pulse); ctx.beginPath(); ctx.arc(z.x, z.y, z.r * f, 0, TAU); ctx.fill();
        ctx.strokeStyle = ours ? 'rgba(255,255,255,0.45)' : rgba(col, 0.6 + 0.35 * pulse); ctx.lineWidth = ours ? 1.5 : 2.5; ctx.setLineDash([8, 6]);
        ctx.beginPath(); ctx.arc(z.x, z.y, z.r, 0, TAU); ctx.stroke(); ctx.setLineDash([]);
      }
    }

    drawZones(ctx, sim) {
      const zs = sim.zones, t = this.time;
      for (let i = 0; i < zs.length; i++) {
        const z = zs[i];
        if (z.y < this.camY - 200 || z.y > this.camY + this.viewH + 200) continue;
        const col = ZONE_COL[z.kind] || [200, 200, 200];
        if (z.warn > 0) {                         // telegraph: closing ring
          const f = 0.5 + 0.5 * Math.sin(t * 14);
          ctx.strokeStyle = rgba(col, 0.55 + 0.35 * f); ctx.lineWidth = 2.5; ctx.setLineDash([8, 6]);
          ctx.beginPath(); ctx.arc(z.x, z.y, z.r, 0, TAU); ctx.stroke(); ctx.setLineDash([]);
          ctx.fillStyle = rgba(col, 0.10 + 0.08 * f); ctx.beginPath(); ctx.arc(z.x, z.y, z.r, 0, TAU); ctx.fill();
          continue;
        }
        const fadeIn = Math.min(1, z.t * 4), fadeOut = Math.min(1, (z.dur - z.t) * 2), a = Math.max(0, Math.min(fadeIn, fadeOut));
        ctx.fillStyle = rgba(col, 0.20 * a); ctx.beginPath(); ctx.arc(z.x, z.y, z.r, 0, TAU); ctx.fill();
        ctx.strokeStyle = rgba(col, 0.55 * a); ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(z.x, z.y, z.r, 0, TAU); ctx.stroke();
        if (z.kind === 'web') {
          ctx.strokeStyle = rgba(col, 0.4 * a); ctx.lineWidth = 1; ctx.beginPath();
          for (let k = 0; k < 8; k++) { const an = k * TAU / 8; ctx.moveTo(z.x, z.y); ctx.lineTo(z.x + Math.cos(an) * z.r, z.y + Math.sin(an) * z.r); }
          ctx.stroke(); ctx.beginPath(); ctx.arc(z.x, z.y, z.r * 0.5, 0, TAU); ctx.stroke();
        } else if (z.kind === 'vortex' || z.kind === 'rift' || z.kind === 'time') {
          ctx.strokeStyle = rgba(col, 0.6 * a); ctx.lineWidth = 2;
          for (let k = 0; k < 3; k++) { const an = t * (z.kind === 'time' ? -1.2 : 2.6) + k * TAU / 3; ctx.beginPath(); ctx.arc(z.x, z.y, z.r * (0.3 + 0.22 * k), an, an + 1.6); ctx.stroke(); }
        } else if (z.kind === 'grave') {
          ctx.fillStyle = rgba([200, 200, 210], 0.7 * a);
          for (let k = 0; k < 3; k++) { const gx = z.x + (k - 1) * z.r * 0.5, gy = z.y + ((k % 2) - 0.5) * z.r * 0.4; ctx.fillRect(gx - 4, gy - 9, 8, 14); ctx.fillRect(gx - 7, gy - 5, 14, 3); }
        } else if (z.kind === 'fire' || z.kind === 'blizzard' || z.kind === 'gas' || z.kind === 'acid' || z.kind === 'holy') {
          ctx.fillStyle = rgba(col, 0.55 * a);
          for (let k = 0; k < 7; k++) { const an = k * 0.9 + t * (0.6 + k * 0.1), rr = z.r * (0.25 + 0.6 * ((k * 0.37) % 1)); const px = z.x + Math.cos(an) * rr, py = z.y + Math.sin(an) * rr * 0.9 - ((t * 30 + k * 13) % 14); ctx.beginPath(); ctx.arc(px, py, 2.5 + (k % 3), 0, TAU); ctx.fill(); }
        }
      }
    }

    drawBeams(ctx, sim) {
      const bs = sim.beams;
      for (let i = 0; i < bs.length; i++) {
        const b = bs[i];
        if (b.fired) continue;
        const f = Math.min(1, b.t / b.delay);
        ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(b.ang);
        ctx.fillStyle = 'rgba(255,60,60,' + (0.10 + 0.22 * f) + ')'; ctx.fillRect(0, -b.width / 2, b.len, b.width);
        ctx.strokeStyle = 'rgba(255,120,120,' + (0.4 + 0.5 * f) + ')'; ctx.lineWidth = 2; ctx.strokeRect(0, -b.width / 2, b.len, b.width);
        ctx.fillStyle = 'rgba(255,200,200,' + (0.5 * f) + ')'; ctx.fillRect(0, -b.width / 2 * f, b.len, b.width * f * 0.25);
        ctx.restore();
      }
    }

    drawProjs(ctx, sim) {
      const ps = sim.projs;
      for (let i = 0; i < ps.length; i++) {
        const p = ps[i], c = PROJ_COL[p.kind] || '#fff';
        if (p.lob) {
          ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.beginPath(); ctx.ellipse(p.x, p.y, 5, 2.5, 0, 0, TAU); ctx.fill();
          const r = p.kind === 'boulder' ? 8 : p.kind === 'shell' ? 6 : 5;
          ctx.fillStyle = c; ctx.beginPath(); ctx.arc(p.x, p.y - p.h, r, 0, TAU); ctx.fill();
          if (p.kind === 'fireball' || p.kind === 'bomb' || p.kind === 'shell') { ctx.fillStyle = '#ffd060'; ctx.beginPath(); ctx.arc(p.x, p.y - p.h, r * 0.45, 0, TAU); ctx.fill(); }
          continue;
        }
        const s = Math.sqrt(p.vx * p.vx + p.vy * p.vy) || 1, nx = p.vx / s, ny = p.vy / s;
        switch (p.kind) {
          case 'arrow': case 'bolt': case 'javelin': case 'ballista': case 'thorn': case 'quill': {
            const len = p.kind === 'ballista' ? 26 : p.kind === 'javelin' ? 16 : 11;
            ctx.strokeStyle = c; ctx.lineWidth = p.kind === 'ballista' ? 3 : 1.8;
            ctx.beginPath(); ctx.moveTo(p.x - nx * len, p.y - ny * len - 6); ctx.lineTo(p.x, p.y - 6); ctx.stroke();
            break;
          }
          case 'stone': case 'shot': ctx.fillStyle = c; ctx.beginPath(); ctx.arc(p.x, p.y - 6, p.kind === 'shot' ? 2.5 : 3, 0, TAU); ctx.fill(); break;
          default:
            ctx.fillStyle = c; ctx.globalAlpha = 0.35; ctx.beginPath(); ctx.arc(p.x - nx * 6, p.y - ny * 6 - 6, 4.5, 0, TAU); ctx.fill();
            ctx.globalAlpha = 1; ctx.beginPath(); ctx.arc(p.x, p.y - 6, 4, 0, TAU); ctx.fill();
            ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(p.x, p.y - 6, 1.6, 0, TAU); ctx.fill();
        }
      }
    }

    // ------------------------------------------------------------------ units
    drawDowned(ctx, u) {
      if (G.Fig.has(u)) {
        G.Fig.drawDown(ctx, u, this);
        ctx.strokeStyle = '#ff5a4a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(u.x - 6, u.y - u.r - 12); ctx.lineTo(u.x + 6, u.y - u.r - 12); ctx.moveTo(u.x, u.y - u.r - 18); ctx.lineTo(u.x, u.y - u.r - 6); ctx.stroke();
        return;
      }
      ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.beginPath(); ctx.ellipse(u.x, u.y + 2, u.r * 1.2, u.r * 0.6, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = sh(u.def.color, -0.45); ctx.strokeStyle = '#1a1a1a'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.ellipse(u.x, u.y, u.r * 1.15, u.r * 0.6, 0.3, 0, TAU); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = '#ff5a4a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(u.x - 6, u.y - u.r - 12); ctx.lineTo(u.x + 6, u.y - u.r - 12); ctx.moveTo(u.x, u.y - u.r - 18); ctx.lineTo(u.x, u.y - u.r - 6); ctx.stroke();
    }

    // a foe stepping out of the wild beside the road fades in (world.js: set down within the player's wider view)
    // a Messenger Crow strikes from range by flying there and back: where it is seen now, off its true place, and which way it faces
    swoop(u) {
      const el = u.def.cd - u.atkT;
      if (u.swX === undefined || u.dead || u.atkT <= 0 || el < 0 || el >= 0.72) return null;
      const dx = u.swX - u.x, dy = u.swY - u.y, d = Math.sqrt(dx * dx + dy * dy) || 1, k = Math.max(0, d - u.r - 14) / d;
      const out = el < 0.2 ? 1 - Math.pow(1 - el / 0.2, 2) : 1 - (function (q) { return q * q * (3 - 2 * q); })((el - 0.2) / 0.52);
      const side = el < 0.2 ? 0 : Math.sin((el - 0.2) / 0.52 * Math.PI) * (u.id & 1 ? 26 : -26);      // home by a wider way
      return { x: dx * k * out - dy / d * side, y: dy * k * out + dx / d * side, face: Math.atan2(dy, dx) + (el < 0.24 ? 0 : (u.id & 1 ? 1 : -1) * Math.PI * Math.sin(Math.min(1, (el - 0.24) / 0.4) * Math.PI)) };
    }
    drawUnit(ctx, u, sim) {
      const sw = u.def.swoop ? this.swoop(u) : null;
      if (!sw) { this.drawUnit1(ctx, u, sim); return; }
      const x = u.x, y = u.y, f = u.face;
      u.x += sw.x; u.y += sw.y; u.face = sw.face;
      this.drawUnit1(ctx, u, sim);
      u.x = x; u.y = y; u.face = f;
    }
    drawUnit1(ctx, u, sim) {
      const f = u.emerge ? Math.min(1, (u.born || 0) / 0.9) : 1;
      if (f >= 1) { if (u.emerge) u.emerge = 0; this.drawUnit0(ctx, u, sim); return; }
      ctx.save(); ctx.globalAlpha *= f * f; this.drawUnit0(ctx, u, sim); ctx.restore();
    }
    drawUnit0(ctx, u, sim) {
      if (u.invisT > 0) return;        // gone from sight (a Phantom's Shadowstep)
      if (this.ui.sac && u.team === 0 && !u.summon && !u.dead && !u.temp) {        // a soldier who could be given at the shrine glows red
        const k = 0.5 + 0.5 * Math.sin(this.time * 5), cy = u.y - u.r * 0.4, r = u.r * (2.3 + 0.3 * k), gr = ctx.createRadialGradient(u.x, cy, 0, u.x, cy, r);
        gr.addColorStop(0, 'rgba(255,50,30,' + (0.6 + 0.25 * k).toFixed(3) + ')'); gr.addColorStop(0.55, 'rgba(255,50,30,' + (0.3 + 0.12 * k).toFixed(3) + ')'); gr.addColorStop(1, 'rgba(255,50,30,0)');
        ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(u.x, cy, r, 0, TAU); ctx.fill();
      }
      if (this.ui.mark && this.ui.mark.indexOf(u) >= 0 && !u.dead) {        // a soldier an offer would mark (ui_stop.js stopHover): a violet glow
        const k = 0.5 + 0.5 * Math.sin(this.time * 5), cy = u.y - u.r * 0.4, r = u.r * (2.3 + 0.3 * k), gr = ctx.createRadialGradient(u.x, cy, 0, u.x, cy, r);
        gr.addColorStop(0, 'rgba(190,120,255,' + (0.65 + 0.25 * k).toFixed(3) + ')'); gr.addColorStop(0.55, 'rgba(190,120,255,' + (0.3 + 0.12 * k).toFixed(3) + ')'); gr.addColorStop(1, 'rgba(190,120,255,0)');
        ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(u.x, cy, r, 0, TAU); ctx.fill();
      }
      if (this.ui.dropU === u || (this.ui.dropAll && u.team === 0 && !u.summon && !u.dead)) { ctx.strokeStyle = '#7dfa8a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(u.x, u.y, u.r * 1.5, 0, TAU); ctx.stroke(); ctx.fillStyle = 'rgba(125,250,138,0.18)'; ctx.fill(); }      // an item is held over this soldier
      if (u.called) {        // a summons: a soft light of its rarity on the ground under it
        const k = 0.5 + 0.5 * Math.sin(this.time * 2.2 + u.id), rg = u.r * (1.55 + 0.12 * k), c = trgb(u.def.tier), gr = ctx.createRadialGradient(u.x, u.y, u.r * 0.2, u.x, u.y, rg);
        gr.addColorStop(0, 'rgba(' + c + ',' + (0.34 + 0.12 * k).toFixed(3) + ')'); gr.addColorStop(0.6, 'rgba(' + c + ',' + (0.12 + 0.05 * k).toFixed(3) + ')'); gr.addColorStop(1, 'rgba(' + c + ',0)');
        ctx.fillStyle = gr; ctx.beginPath(); ctx.ellipse(u.x, u.y, rg, rg * 0.78, 0, 0, TAU); ctx.fill();
      }
      const d = u.def, r = u.r, x = u.x, lift = u.flying ? 18 + Math.sin(this.time * 3 + u.id) * 3 : 0, y = u.y - (u.h || 0) - lift;
      const fig = G.Fig.has(u);
      // shadow
      if (!fig) {
        ctx.fillStyle = 'rgba(0,0,0,0.26)';
        ctx.beginPath(); ctx.ellipse(u.x, u.y + r * 0.55, r * (lift || u.h ? 0.8 : 1), r * 0.45, 0, 0, TAU); ctx.fill();
      }
      const player = u.team === 0;
      let col = d.color;
      const face = u.face, fx = Math.cos(face), fy = Math.sin(face);
      const atk = u.anim > 0 ? Math.sin(Math.max(0, 1 - u.anim / 0.34) * Math.PI) : 0;
      const bob = u.moving ? Math.sin(this.time * 11 + u.id * 1.7) * 0.9 : 0;      // a soldier at their post stands still: the march is smooth
      const by = y + bob;
      const outline = player ? '#f6f2e4' : u.champ ? '#ffd040' : d.boss ? '#ff4030' : '#2a0c0c';
      ctx.lineWidth = d.boss || u.champ ? 3 : player ? 2 : 1.8;
      ctx.strokeStyle = outline;
      const shape = d.shape;

      // ---- body
      if (fig) {
        const ar = u.called && u.born < 0.55 ? Math.max(0, u.born / 0.55) : 1;      // a summons takes shape in the light it came in
        if (ar < 1) { ctx.save(); ctx.globalAlpha *= ar * ar; const s = 0.45 + 0.55 * ar; ctx.translate(u.x, u.y); ctx.scale(s, s); ctx.translate(-u.x, -u.y); }
        G.Fig.draw(ctx, u, this, sim, x, y);
        if (ar < 1) ctx.restore();
      }
      else if (shape === 'beast') {
        ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(x, by, r * 1.25, r * 0.82, face, 0, TAU); ctx.fill(); ctx.stroke();
        ctx.fillStyle = sh(d.color, -0.25); ctx.beginPath(); ctx.arc(x + fx * r * (0.95 + atk * 0.3), by + fy * r * (0.95 + atk * 0.3), r * 0.5, 0, TAU); ctx.fill(); ctx.stroke();
      } else if (shape === 'spider') {
        ctx.strokeStyle = sh(d.color, -0.4); ctx.lineWidth = Math.max(1.2, r * 0.14);
        ctx.beginPath();
        for (let k = 0; k < 8; k++) { const a = face + 0.5 + k * (Math.PI - 1) / 3.5 + (k >= 4 ? Math.PI - 0.55 : 0) + (u.moving ? Math.sin(this.time * 18 + k) * 0.18 : 0); ctx.moveTo(x, by); ctx.lineTo(x + Math.cos(a) * r * 1.7, by + Math.sin(a) * r * 1.7); }
        ctx.stroke();
        ctx.strokeStyle = outline; ctx.lineWidth = d.boss || u.champ ? 3 : 1.8;
        ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x, by, r * 0.9, 0, TAU); ctx.fill(); ctx.stroke();
        ctx.fillStyle = sh(d.color, 0.25); ctx.beginPath(); ctx.arc(x + fx * r * 0.7, by + fy * r * 0.7, r * 0.42, 0, TAU); ctx.fill();
      } else if (shape === 'wing' || shape === 'dragon') {
        const flap = Math.sin(this.time * (shape === 'dragon' ? 6 : 11) + u.id) * 0.35;
        const px = -fy, py = fx, wl = r * (shape === 'dragon' ? 1.9 : 1.6);
        ctx.fillStyle = sh(d.color, -0.2);
        for (const s of [-1, 1]) {
          ctx.beginPath(); ctx.moveTo(x, by);
          ctx.lineTo(x + px * s * wl - fx * r * (0.3 + flap), by + py * s * wl - fy * r * (0.3 + flap));
          ctx.lineTo(x + px * s * wl * 0.6 - fx * r * 1.1, by + py * s * wl * 0.6 - fy * r * 1.1);
          ctx.closePath(); ctx.fill(); ctx.stroke();
        }
        if (shape === 'dragon') { ctx.lineWidth = r * 0.3; ctx.strokeStyle = sh(d.color, -0.2); ctx.beginPath(); ctx.moveTo(x, by); ctx.lineTo(x - fx * r * 1.7, by - fy * r * 1.7); ctx.stroke(); ctx.lineWidth = 3; ctx.strokeStyle = outline; }
        ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(x, by, r * 0.95, r * 0.7, face, 0, TAU); ctx.fill(); ctx.stroke();
        ctx.fillStyle = sh(d.color, 0.2); ctx.beginPath(); ctx.arc(x + fx * r * (0.8 + atk * 0.3), by + fy * r * (0.8 + atk * 0.3), r * 0.4, 0, TAU); ctx.fill(); ctx.stroke();
      } else if (shape === 'ghost') {
        ctx.globalAlpha = 0.72; ctx.fillStyle = col;
        ctx.beginPath(); ctx.arc(x, by - r * 0.2, r * 0.9, Math.PI, 0);
        for (let k = 0; k <= 4; k++) ctx.lineTo(x + r * 0.9 - k * r * 0.45, by + r * (0.75 + (k % 2 ? 0.25 : 0) + Math.sin(this.time * 6 + k + u.id) * 0.1));
        ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.globalAlpha = 1;
        ctx.fillStyle = '#10101a'; ctx.beginPath(); ctx.arc(x - r * 0.3, by - r * 0.3, r * 0.14, 0, TAU); ctx.arc(x + r * 0.3, by - r * 0.3, r * 0.14, 0, TAU); ctx.fill();
      } else if (shape === 'orb') {
        ctx.fillStyle = sh(d.color, -0.3); ctx.globalAlpha = 0.45; ctx.beginPath(); ctx.arc(x, by, r * (1.25 + Math.sin(this.time * 7 + u.id) * 0.12), 0, TAU); ctx.fill(); ctx.globalAlpha = 1;
        ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x, by, r * 0.85, 0, TAU); ctx.fill(); ctx.stroke();
        ctx.fillStyle = sh(d.color, 0.55); ctx.beginPath(); ctx.arc(x - r * 0.2, by - r * 0.25, r * 0.36, 0, TAU); ctx.fill();
      } else if (shape === 'tree') {
        ctx.fillStyle = '#4a3420'; ctx.beginPath(); ctx.arc(x, by, r * 0.55, 0, TAU); ctx.fill(); ctx.stroke();
        ctx.fillStyle = col;
        for (let k = 0; k < 5; k++) { const a = k * TAU / 5 + Math.sin(this.time + u.id) * 0.1; ctx.beginPath(); ctx.arc(x + Math.cos(a) * r * 0.55, by + Math.sin(a) * r * 0.55 - r * 0.2, r * 0.55, 0, TAU); ctx.fill(); ctx.stroke(); }
        ctx.fillStyle = sh(d.color, 0.15); ctx.beginPath(); ctx.arc(x, by - r * 0.25, r * 0.6, 0, TAU); ctx.fill();
      } else if (shape === 'golem' || shape === 'ballista' || shape === 'cannon') {
        ctx.save(); ctx.translate(x, by); ctx.rotate(face);
        ctx.fillStyle = col;
        if (shape === 'golem') { rr(ctx, -r * 0.85, -r * 0.85, r * 1.7, r * 1.7, r * 0.3); ctx.fill(); ctx.stroke(); ctx.fillStyle = sh(d.color, -0.3); ctx.fillRect(r * 0.2 + atk * r * 0.4, -r * 1.2, r * 0.7, r * 0.5); ctx.fillRect(r * 0.2 + atk * r * 0.4, r * 0.7, r * 0.7, r * 0.5); ctx.fillStyle = '#ffd060'; ctx.fillRect(r * 0.35, -r * 0.3, r * 0.25, r * 0.6); }
        else {
          rr(ctx, -r * 0.9, -r * 0.7, r * 1.5, r * 1.4, 3); ctx.fill(); ctx.stroke();
          ctx.fillStyle = '#2a2420'; ctx.fillRect(-r * 0.7, -r * 0.95, r * 0.5, r * 0.3); ctx.fillRect(-r * 0.7, r * 0.65, r * 0.5, r * 0.3);
          ctx.strokeStyle = shape === 'cannon' ? '#1e1e22' : '#d8c8a0'; ctx.lineWidth = shape === 'cannon' ? r * 0.55 : 3;
          ctx.beginPath(); ctx.moveTo(-r * 0.2, 0); ctx.lineTo(r * (1.3 - atk * 0.35), 0); ctx.stroke();
          if (shape === 'ballista') { ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(r * 0.5, -r * 0.95); ctx.quadraticCurveTo(r * 0.95, 0, r * 0.5, r * 0.95); ctx.stroke(); }
        }
        ctx.restore();
      } else {
        // humanoids (and giants: just bigger, with shoulders)
        if (shape === 'giant') { ctx.fillStyle = sh(d.color, -0.25); ctx.beginPath(); ctx.ellipse(x, by, r * 0.75, r * 1.12, face, 0, TAU); ctx.fill(); ctx.stroke(); }
        ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x, by, r * (shape === 'giant' ? 0.82 : 0.92), 0, TAU); ctx.fill(); ctx.stroke();
        // head
        ctx.fillStyle = sh(d.color, 0.3); ctx.beginPath(); ctx.arc(x + fx * r * 0.22, by + fy * r * 0.22, r * 0.42, 0, TAU); ctx.fill();
        this.drawWeapon(ctx, u, x, by, r, face, fx, fy, atk, shape);
      }

      // ---- status rings
      // (burning, poison, a stun and silence show as the badges over the health bar and nowhere else: user, 2026-12-18)
      G.Vfx.marks(ctx, u, x, by, r, face, this.time);
    }

    drawWeapon(ctx, u, x, y, r, face, fx, fy, atk, shape) {
      const px = -fy, py = fx;                 // right-hand side
      const hx = x + px * r * 0.8 + fx * r * 0.2, hy = y + py * r * 0.8 + fy * r * 0.2;   // hand
      const ext = atk * r * 0.7;
      ctx.lineCap = 'round';
      switch (shape) {
        case 'sword': case 'dagger': {
          const len = shape === 'sword' ? r * 1.5 : r * 0.95, sw = (atk - 0.5) * 1.2;
          const a = face + sw, cx = Math.cos(a), cy = Math.sin(a);
          ctx.strokeStyle = '#e8ecf2'; ctx.lineWidth = shape === 'sword' ? 2.6 : 2;
          ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(hx + cx * len, hy + cy * len); ctx.stroke();
          if (shape === 'dagger') { const lx = x - px * r * 0.8 + fx * r * 0.2, ly = y - py * r * 0.8 + fy * r * 0.2; ctx.beginPath(); ctx.moveTo(lx, ly); ctx.lineTo(lx + Math.cos(face - sw) * len, ly + Math.sin(face - sw) * len); ctx.stroke(); }
          break;
        }
        case 'spear': case 'lance': case 'halberd': {
          const len = r * (shape === 'lance' ? 2.6 : 2.3);
          ctx.strokeStyle = '#8a6a44'; ctx.lineWidth = 2.2;
          ctx.beginPath(); ctx.moveTo(hx - fx * r * 0.7 + fx * ext, hy - fy * r * 0.7 + fy * ext); ctx.lineTo(hx + fx * (len + ext), hy + fy * (len + ext)); ctx.stroke();
          ctx.fillStyle = '#e8ecf2'; ctx.beginPath(); ctx.arc(hx + fx * (len + ext), hy + fy * (len + ext), shape === 'halberd' ? 3.6 : 2.6, 0, TAU); ctx.fill();
          break;
        }
        case 'axe': case 'hammer': {
          const len = r * 1.35, a = face + (atk - 0.5) * 1.6, cx = Math.cos(a), cy = Math.sin(a);
          ctx.strokeStyle = '#8a6a44'; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(hx + cx * len, hy + cy * len); ctx.stroke();
          ctx.fillStyle = shape === 'axe' ? '#d8dce4' : '#9a9aa2'; ctx.beginPath(); ctx.arc(hx + cx * len, hy + cy * len, shape === 'axe' ? r * 0.38 : r * 0.44, 0, TAU); ctx.fill();
          break;
        }
        case 'shield': {
          ctx.strokeStyle = '#cfd6e2'; ctx.lineWidth = Math.max(3.5, r * 0.4);
          ctx.beginPath(); ctx.arc(x + fx * ext * 0.5, y + fy * ext * 0.5, r * 1.05, face - 0.95, face + 0.95); ctx.stroke();
          break;
        }
        case 'bow': case 'xbow': case 'sling': {
          const bx = x + fx * r * 0.9, by = y + fy * r * 0.9;
          ctx.strokeStyle = '#9a7648'; ctx.lineWidth = 2;
          if (shape === 'sling') { ctx.beginPath(); ctx.arc(hx + fx * r * 0.5, hy + fy * r * 0.5, r * 0.3, 0, TAU); ctx.stroke(); }
          else { ctx.beginPath(); ctx.arc(bx - fx * r * 0.5, by - fy * r * 0.5, r * 0.85, face - 1.1, face + 1.1); ctx.stroke(); if (shape === 'xbow') { ctx.beginPath(); ctx.moveTo(x + fx * r * 0.2, y + fy * r * 0.2); ctx.lineTo(x + fx * r * 1.5, y + fy * r * 1.5); ctx.stroke(); } }
          break;
        }
        case 'gun': ctx.strokeStyle = '#2a2a30'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(hx + fx * r * (1.5 - atk * 0.3), hy + fy * r * (1.5 - atk * 0.3)); ctx.stroke(); break;
        case 'staff': case 'holy': case 'rune': {
          const tx = hx + fx * r * 0.9, ty = hy + fy * r * 0.9;
          ctx.strokeStyle = '#7a5a3a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(hx - fx * r * 0.6, hy - fy * r * 0.6); ctx.lineTo(tx, ty); ctx.stroke();
          ctx.fillStyle = shape === 'holy' ? '#fff6c0' : sh(u.def.color, 0.45);
          ctx.beginPath(); ctx.arc(tx, ty, r * (0.3 + atk * 0.18), 0, TAU); ctx.fill();
          if (shape === 'holy') { ctx.strokeStyle = 'rgba(255,246,192,0.7)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(x, y, r * 1.2, 0, TAU); ctx.stroke(); }
          break;
        }
        case 'banner': {
          const lx = x - px * r * 0.7, ly = y - py * r * 0.7;
          ctx.strokeStyle = '#6a4a2a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(lx, ly + 2); ctx.lineTo(lx, ly - r * 2.4); ctx.stroke();
          ctx.fillStyle = u.def.color; ctx.strokeStyle = '#2a1a10'; ctx.lineWidth = 1;
          ctx.beginPath(); ctx.moveTo(lx, ly - r * 2.4); ctx.lineTo(lx + r * 1.2 + Math.sin(this.time * 5 + u.id) * 1.5, ly - r * 2.05); ctx.lineTo(lx, ly - r * 1.6); ctx.closePath(); ctx.fill(); ctx.stroke();
          break;
        }
        case 'lute': ctx.fillStyle = '#b07a40'; ctx.beginPath(); ctx.arc(hx + fx * r * 0.2, hy + fy * r * 0.2, r * 0.36, 0, TAU); ctx.fill(); ctx.strokeStyle = '#6a4a2a'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(hx + fx * r * 0.9 - px * 3, hy + fy * r * 0.9 - py * 3); ctx.stroke(); break;
        case 'fist': case 'claw': {
          ctx.fillStyle = shape === 'fist' ? '#f0d0a0' : '#e8e8d8';
          for (const s of [-1, 1]) { const e2 = s > 0 ? ext : ext * 0.3; ctx.beginPath(); ctx.arc(x + px * s * r * 0.6 + fx * (r * 0.75 + e2), y + py * s * r * 0.6 + fy * (r * 0.75 + e2), r * 0.24, 0, TAU); ctx.fill(); }
          break;
        }
        case 'bomb': ctx.fillStyle = '#26262a'; ctx.beginPath(); ctx.arc(hx + fx * r * 0.4, hy + fy * r * 0.4, r * 0.4, 0, TAU); ctx.fill(); ctx.fillStyle = '#ffb030'; ctx.beginPath(); ctx.arc(hx + fx * r * 0.4, hy + fy * r * 0.4 - r * 0.45, 1.6 + Math.sin(this.time * 20) * 0.6, 0, TAU); ctx.fill(); break;
        case 'coin': ctx.fillStyle = '#ffd75a'; ctx.beginPath(); ctx.arc(hx, hy, r * 0.3, 0, TAU); ctx.fill(); break;
        default: break;
      }
      ctx.lineCap = 'butt';
    }

    // health bars & pips, drawn after all bodies so they are never hidden
    // (a Crow off on its swoop takes its bar and marks with it)
    drawBars(ctx, L, sim) {
      const at = [];
      for (let i = 0; i < L.length; i++) { const u = L[i], s = u.def && u.def.swoop ? this.swoop(u) : null; if (s) { at.push(u, u.x, u.y); u.x += s.x; u.y += s.y; } }
      this.drawBars0(ctx, L, sim);
      for (let i = 0; i < at.length; i += 3) { at[i].x = at[i + 1]; at[i].y = at[i + 2]; }
    }
    drawBars0(ctx, L, sim) {
      const sel = this.ui.sel, hov = this.ui.hoverU;
      for (let i = 0; i < L.length; i++) {
        const u = L[i];
        if (!u.def) continue;
        const d = u.def;
        if (u === hov) {                         // what the tooltip is talking about (and how far it can reach)
          ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(u.x, u.y, u.r + 5, 0, TAU); ctx.stroke();
          if (u.range > 60 && !u.down) { ctx.strokeStyle = 'rgba(255,255,255,0.2)'; ctx.setLineDash([6, 8]); ctx.beginPath(); ctx.arc(u.x, u.y, u.range + u.r, 0, TAU); ctx.stroke(); ctx.setLineDash([]); }
        }
        if (this.ui.mark && this.ui.mark.indexOf(u) >= 0 && !u.dead) {       // and a ring over it, to be seen through all else
          ctx.strokeStyle = '#d6a8ff'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(u.x, u.y, u.r + 7 + 1.5 * Math.sin(this.time * 5), 0, TAU); ctx.stroke();
        }
        if (u === sel) {                         // the selected unit, and how far it can reach
          ctx.strokeStyle = '#ffe45a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(u.x, u.y, u.r + 6, 0, TAU); ctx.stroke();
          if (u.range > 60 && !u.down) { ctx.strokeStyle = 'rgba(255,228,90,0.25)'; ctx.lineWidth = 1.5; ctx.setLineDash([6, 8]); ctx.beginPath(); ctx.arc(u.x, u.y, u.range + u.r, 0, TAU); ctx.stroke(); ctx.setLineDash([]); }
        }
        if (u.down) continue;
        const player = u.team === 0, chief = !player && G.COLLECTORS && d.id === G.COLLECTORS.chief;      // the Chief Collector wears its name as a lord does (user, 2026-12-19), in the Moneylender's gold
        G.Vfx.status(ctx, u, u.x, u.y - (u.h || 0) - (u.flying ? 18 : 0) - u.r - (d.boss || chief ? 40 : player ? 20 : u.champ ? 28 : 17), this.time);   // just over the health bar, or over the name a lord or champion wears
        if (d.boss || chief) {                            // the lord of the land wears its health where everyone can see it
          const w = Math.max(104, Math.round(u.r * 1.8)), x = u.x - w / 2, y = u.y - (u.h || 0) - (u.flying ? 18 : 0) - u.r - 20;
          ctx.fillStyle = 'rgba(10,10,12,0.8)'; ctx.fillRect(x - 1, y - 1, w + 2, 9);
          ctx.fillStyle = chief ? '#d9a530' : u.enraged ? '#ff7a30' : '#e0402e'; ctx.fillRect(x, y, w * Math.max(0, u.hp / u.maxHp), 7);
          ctx.font = '700 13px ' + SERIF; ctx.textAlign = 'center';
          ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,0.7)'; ctx.strokeText(d.name, u.x, y - 5);
          ctx.fillStyle = chief ? '#ffdf8a' : '#ffb4a0'; ctx.fillText(d.name, u.x, y - 5);
          continue;
        }
        if (!player && u.hp >= u.maxHp && !u.champ) continue;
        const w = Math.round(Math.min(84, Math.max(26, u.r * 1.4))), h = 5;      // half as big again, as the bodies are
        const x = u.x - w / 2, y = u.y - (u.h || 0) - (u.flying ? 18 : 0) - u.r - (player ? 12 : 9);
        ctx.fillStyle = 'rgba(10,10,12,0.75)'; ctx.fillRect(x - 1, y - 1, w + 2, h + 2);
        if (player && (!u.summon || u.called)) {
          const base = u.baseMaxHp || u.maxHp, sw = w * Math.min(1, u.scar);
          const f = Math.max(0, u.hp / base);
          ctx.fillStyle = f / (1 - u.scar + 1e-6) > 0.5 ? '#58d068' : f / (1 - u.scar + 1e-6) > 0.25 ? '#e8c040' : '#e85040';
          ctx.fillRect(x, y, w * f, h);
          if (sw > 0.5) { ctx.fillStyle = '#6a1a1a'; ctx.fillRect(x + w - sw, y, sw, h); ctx.fillStyle = '#b03a30'; for (let k = x + w - sw; k < x + w; k += 3) ctx.fillRect(k, y, 1, h); }
          let ly = y + h + 2;
          if (u.abT && u.abT.length) {                    // ability cooldown: fills as it recharges, bright when ready
            const ab = d.abils[0], full = ab.cd * (u.acd || 1);
            const f2 = u.abW ? 1 : 1 - Math.max(0, Math.min(1, u.abT[0] / full));
            ctx.fillStyle = 'rgba(10,10,12,0.75)'; ctx.fillRect(x - 1, y + h + 1, w + 2, 4);
            ctx.fillStyle = f2 >= 1 ? '#8fe6ff' : '#3f8fd0'; ctx.fillRect(x, y + h + 1, w * f2, 3);
            ly = y + h + 6;
          }
          if (u.called && u.lifeMax) {                    // a summons' time on the field: drains as it runs out
            const f3 = Math.max(0, Math.min(1, u.life / u.lifeMax));
            ctx.fillStyle = 'rgba(10,10,12,0.75)'; ctx.fillRect(x - 1, ly - 1, w + 2, 4);
            ctx.fillStyle = f3 > 0.2 ? '#e8dcb0' : '#f0a060'; ctx.fillRect(x, ly, w * f3, 2);
            ly += 4;
          }
          if (u.called) { ctx.strokeStyle = G.TIERS[d.tier].color; ctx.lineWidth = 1.2; ctx.strokeRect(x - 2, y - 2, w + 4, ly - y + 2); }      // a summons' bars are framed in its rarity
          if (u.forge > 0) { ctx.fillStyle = '#ffb45a'; for (let k = 0; k < u.forge; k++) ctx.fillRect(x + k * 5, ly, 4, 3); }
          if (u.affl.length) { ctx.fillStyle = '#c060ff'; ctx.beginPath(); ctx.arc(x + w + 5, y + 2.5, 3, 0, TAU); ctx.fill(); }
          if (u.scar >= CFG.DOWN_SCAR) { ctx.fillStyle = '#ff5040'; ctx.beginPath(); ctx.arc(x - 5, y + 2.5, 3.2, 0, TAU); ctx.fill(); }
        } else {
          ctx.fillStyle = player ? '#8fd0a0' : u.champ ? '#ffb030' : '#e05a4a';
          ctx.fillRect(x, y, w * Math.max(0, u.hp / u.maxHp), h);
        }
        if (u.champ) { ctx.font = '700 11px ' + SERIF; ctx.textAlign = 'center'; ctx.fillStyle = '#ffd040'; ctx.fillText(u.champ.name + ' ' + d.name, u.x, y - 4); }
      }
    }

    // ------------------------------------------------------------------ particles
    drawParts(ctx, dt, ground) {
      const P = this.parts;
      for (let i = P.length - 1; i >= 0; i--) {
        const p = P[i];
        const isGround = p.k === 'stain' || p.k === 'dust' || p.g === 1;
        if (isGround !== ground) continue;
        p.life -= dt;
        if (isGround) p.y += this.ds;            // what lies on the ground is left behind by the march
        if (p.life <= 0) { P[i] = P[P.length - 1]; P.pop(); continue; }
        const f = p.life / p.max;
        switch (p.k) {
          case 'dust': ctx.fillStyle = p.c; ctx.globalAlpha = 0.3 * f; ctx.beginPath(); ctx.arc(p.x, p.y, p.r * (1.7 - 0.7 * f), 0, TAU); ctx.fill(); ctx.globalAlpha = 1; break;
          case 'stain': ctx.fillStyle = p.c; ctx.globalAlpha = 0.35 * Math.min(1, f * 3); ctx.beginPath(); ctx.ellipse(p.x, p.y, p.r, p.r * 0.6, 0, 0, TAU); ctx.fill(); ctx.globalAlpha = 1; break;
          case 'text':
            if (p.grav) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += p.grav * dt; p.vx *= 0.97; } else { p.y += p.vy * dt; p.vy *= 0.96; }
            ctx.globalAlpha = Math.min(1, f * 2.5); ctx.font = '800 ' + (p.size * (f > 0.82 ? 1 + (f - 0.82) * 3.4 : 1)).toFixed(1) + 'px ' + SANS; ctx.textAlign = 'center';
            ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,0.75)'; ctx.strokeText(p.s, p.x, p.y); ctx.fillStyle = p.c; ctx.fillText(p.s, p.x, p.y); ctx.globalAlpha = 1;
            break;
          case 'dot': p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 0.92; p.vy *= 0.92; ctx.globalAlpha = f; ctx.fillStyle = p.c; ctx.beginPath(); ctx.arc(p.x, p.y, p.r * (0.5 + f * 0.5), 0, TAU); ctx.fill(); ctx.globalAlpha = 1; break;
          case 'spark': ctx.strokeStyle = p.c; ctx.globalAlpha = f; ctx.lineWidth = 1.5; ctx.beginPath(); for (let k = 0; k < 4; k++) { const a = k * 1.57 + 0.6; ctx.moveTo(p.x + Math.cos(a) * 3, p.y + Math.sin(a) * 3); ctx.lineTo(p.x + Math.cos(a) * (7 + (1 - f) * 5), p.y + Math.sin(a) * (7 + (1 - f) * 5)); } ctx.stroke(); ctx.globalAlpha = 1; break;
          case 'ring': { const r = p.r0 + (p.r1 - p.r0) * (1 - f); ctx.strokeStyle = p.c; ctx.globalAlpha = f; ctx.lineWidth = p.w; ctx.beginPath(); ctx.arc(p.x, p.y, Math.max(1, r), 0, TAU); ctx.stroke(); ctx.globalAlpha = 1; break; }
          case 'boom': { const r = p.r * (0.35 + 0.65 * (1 - f)); ctx.fillStyle = p.c; ctx.globalAlpha = 0.55 * f; ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, TAU); ctx.fill(); ctx.globalAlpha = f; ctx.strokeStyle = '#fff'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, TAU); ctx.stroke(); ctx.globalAlpha = 1; break; }
          case 'arc': ctx.strokeStyle = p.c; ctx.globalAlpha = f; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(p.x, p.y, p.r * (0.6 + 0.4 * (1 - f)), -2.4 + (1 - f) * 2, -0.4 + (1 - f) * 2); ctx.stroke(); ctx.globalAlpha = 1; break;
          case 'line':
            ctx.strokeStyle = p.c; ctx.globalAlpha = f; ctx.lineWidth = p.w * (0.4 + 0.6 * f); ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(p.x, p.y);
            if (p.jag) { const mx = (p.x + p.x2) / 2 + (Math.random() - 0.5) * 16, my = (p.y + p.y2) / 2 + (Math.random() - 0.5) * 16; ctx.lineTo(mx, my); }
            ctx.lineTo(p.x2, p.y2); ctx.stroke(); ctx.lineCap = 'butt'; ctx.globalAlpha = 1;
            break;
          case 'cone': ctx.fillStyle = '#ff8a30'; ctx.globalAlpha = 0.5 * f; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.arc(p.x, p.y, p.len * (0.5 + 0.5 * (1 - f)), p.ang - p.arc, p.ang + p.arc); ctx.closePath(); ctx.fill(); ctx.globalAlpha = 1; break;
          case 'tele': {      // Recall's column of light: it narrows and rises where a soldier is taken up, and fades round one set down
            const g = 1 - f, w = p.r * (p.land ? 0.45 + 0.75 * f : 0.08 + 1.1 * f), H = p.r * (p.land ? 3.8 : 3.8 + 2.6 * g), cy = p.y + p.r * 0.3 - H / 2;
            ctx.globalCompositeOperation = 'lighter';
            const gr = ctx.createLinearGradient(0, cy - H / 2, 0, cy + H / 2);
            gr.addColorStop(0, 'rgba(140,200,255,0)'); gr.addColorStop(0.5, 'rgba(160,212,255,' + (0.34 * f).toFixed(3) + ')'); gr.addColorStop(1, 'rgba(225,243,255,' + (0.62 * f).toFixed(3) + ')');
            ctx.fillStyle = gr;
            ctx.beginPath(); ctx.ellipse(p.x, cy, w * 1.7, H / 2, 0, 0, TAU); ctx.globalAlpha = 0.45; ctx.fill();      // the glow round it
            ctx.beginPath(); ctx.ellipse(p.x, cy, w * 0.75, H / 2, 0, 0, TAU); ctx.globalAlpha = 1; ctx.fill();          // and its bright core
            ctx.globalAlpha = 0.45 * f; ctx.fillStyle = '#bfe4ff'; ctx.beginPath(); ctx.ellipse(p.x, p.y + p.r * 0.2, p.r * (1.1 + 0.35 * g), p.r * (0.42 + 0.14 * g), 0, 0, TAU); ctx.fill();      // a pool of light on the ground
            ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
            break;
          }
          default: if (p.sf) G.StopFx.part(ctx, p, f, dt); else G.Vfx.part(ctx, p, f, dt); break;
        }
      }
    }

    // ------------------------------------------------------------------ formation editor overlay
    // empty posts as rings, the posts somebody holds filled in pale blue (wherever that soldier is just now), the picked
    // soldier's own in gold, and in bright gold the one a dragged soldier would land on (user, 2026-12-21)
    // The Recall button hovered (ui.js): the posts that the soldiers on their feet would be called back to, the formation's
    // own rings (as drawSlots draws them at a stop) in Recall's blue, their dashes turning as a summons' landing ring's do.
    // A wide soldier holds two. Under the bodies, so whoever already stands on their post is ringed round the feet.
    drawRecallPosts(ctx, g) {
      const sim = g.sim, sp = CFG.SLOT * sim.spread, spx = CFG.SLOT_X * sim.spread, an = sim.anchor, p = { x: 0, y: 0 };
      ctx.save(); ctx.beginPath();
      for (const u of sim.units) {
        if (u.team !== 0 || u.summon || u.called || u.dead) continue;
        const s = u.slot;
        if (!s) { sim.slotPos(u, p); ctx.moveTo(p.x + 24, p.y); ctx.arc(p.x, p.y, 24, 0, TAU); continue; }
        for (let k = 0; k <= (u.def.wide ? 1 : 0); k++) {
          const x = an.x + (s.c + k - (CFG.COLS - 1) / 2) * spx, y = an.y + (s.r - CFG.ROW_MID) * sp;
          ctx.moveTo(x + 24, y); ctx.arc(x, y, 24, 0, TAU);
        }
      }
      ctx.fillStyle = 'rgba(80,160,255,0.32)'; ctx.fill();
      ctx.strokeStyle = 'rgba(8,18,40,0.6)'; ctx.lineWidth = 5; ctx.stroke();      // a dark edge under it, to be seen on pale ground and snow
      ctx.strokeStyle = '#9fd4ff'; ctx.lineWidth = 2.8; ctx.setLineDash([8, 6]); ctx.lineDashOffset = -this.time * 24; ctx.stroke();
      ctx.restore();
    }
    // Recall's Form: the formation picked, carried by the pointer (ui_side.js formChoose): where each soldier would be set
    // down, as rings their own size in Recall's blue, a faint line from each to their place, and a chevron for its front
    drawFormPreview(ctx, g) {
      const fp = this.ui.formPick, sim = g.sim;
      if (!fp || !fp.on || !sim) return;
      const pts = sim.formSpots(fp.id, fp.x, fp.y, fp.ang);
      if (!pts.length) return;
      let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
      ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      ctx.beginPath();
      for (const q of pts) { ctx.moveTo(q.u.x, q.u.y); ctx.lineTo(q.x, q.y); }
      ctx.strokeStyle = 'rgba(8,18,40,0.32)'; ctx.lineWidth = 4.5; ctx.setLineDash([6, 6]); ctx.stroke();      // a dark edge under it, as the rings have
      ctx.strokeStyle = 'rgba(200,232,255,0.85)'; ctx.lineWidth = 2; ctx.stroke();
      ctx.beginPath();
      for (const q of pts) {
        const r = Math.max(16, q.u.r * 0.92);
        ctx.moveTo(q.x + r, q.y); ctx.arc(q.x, q.y, r, 0, TAU);
        x0 = Math.min(x0, q.x - q.u.r); x1 = Math.max(x1, q.x + q.u.r); y0 = Math.min(y0, q.y - q.u.r); y1 = Math.max(y1, q.y + q.u.r);
      }
      ctx.fillStyle = 'rgba(80,160,255,0.3)'; ctx.fill();
      ctx.setLineDash([]); ctx.strokeStyle = 'rgba(8,18,40,0.6)'; ctx.lineWidth = 5; ctx.stroke();
      ctx.strokeStyle = '#9fd4ff'; ctx.lineWidth = 2.8; ctx.setLineDash([8, 6]); ctx.lineDashOffset = -this.time * 24; ctx.stroke();
      // the front: a chevron just beyond the foremost soldier, pointing the way the formation faces
      const dx = Math.sin(fp.ang), dy = -Math.cos(fp.ang), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
      let f = 0;
      for (const q of pts) f = Math.max(f, (q.x - cx) * dx + (q.y - cy) * dy + q.u.r);
      const ax = cx + dx * (f + 24), ay = cy + dy * (f + 24), px = -dy * 16, py = dx * 16;
      ctx.setLineDash([]); ctx.beginPath();
      ctx.moveTo(ax - dx * 11 + px, ay - dy * 11 + py); ctx.lineTo(ax, ay); ctx.lineTo(ax - dx * 11 - px, ay - dy * 11 - py);
      ctx.strokeStyle = 'rgba(8,18,40,0.6)'; ctx.lineWidth = 9; ctx.stroke();
      ctx.strokeStyle = '#d4ecff'; ctx.lineWidth = 4.5; ctx.stroke();
      ctx.restore();
    }
    drawSlots(ctx, g) {
      const sim = g.sim, sp = CFG.SLOT * sim.spread, spx = CFG.SLOT_X * sim.spread, ui = this.ui;
      const held = ui.sel, wide = ui.buyWide || (!!held && held.def.wide), hc = ui.hover ? (wide ? Math.min(ui.hover.c, CFG.COLS - 2) : ui.hover.c) : -9;
      const taken = {}, own = {};
      if (g.run) for (const u of g.run.roster) if (u.slot && !u.dead) for (let k = 0; k <= (u.def.wide ? 1 : 0); k++) (u === held ? own : taken)[u.slot.r * 16 + u.slot.c + k] = 1;
      // all the posts of one kind in one stroke: a stroke for each kind, not one for each post
      for (let pass = 0; pass < 5; pass++) {
        ctx.beginPath();
        for (let r = CFG.ROW_MIN; r <= CFG.ROW_MAX; r++) for (let c = 0; c < CFG.COLS; c++) {
          const hov = !!ui.hover && ui.hover.r === r && (c === hc || (wide && c === hc + 1));
          const id = r * 16 + c;
          if ((hov ? 4 : own[id] ? 3 : taken[id] ? 2 : r < 2 ? 1 : 0) !== pass) continue;
          const x = sim.anchor.x + (c - (CFG.COLS - 1) / 2) * spx, y = sim.anchor.y + (r - CFG.ROW_MID) * sp;
          ctx.moveTo(x + 24, y); ctx.arc(x, y, 24, 0, TAU);     // the posts grew apart with the soldiers (x4/3), and so did their rings
        }
        if (pass > 1) { ctx.fillStyle = pass === 4 ? 'rgba(255,228,90,0.24)' : pass === 3 ? 'rgba(255,228,90,0.14)' : 'rgba(120,196,255,0.3)'; ctx.fill(); }
        ctx.strokeStyle = ['rgba(255,255,255,0.5)', 'rgba(255,255,255,0.68)', 'rgba(170,220,255,0.95)', 'rgba(255,228,90,0.75)', 'rgba(255,228,90,0.95)'][pass];
        ctx.lineWidth = pass === 4 ? 2.5 : pass > 1 ? 2 : 1.5; ctx.stroke();
      }
      if (ui.drag) { const u = ui.drag; ctx.globalAlpha = 0.6; ctx.fillStyle = u.def.color; ctx.strokeStyle = '#ffe45a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(ui.dx, ui.dy, u.r, 0, TAU); ctx.fill(); ctx.stroke(); ctx.globalAlpha = 1; }
    }
    // over a post somebody holds: whoever would give it up is ringed where they stand, and the post wears two arrows
    drawSwap(ctx, g) {
      const ui = this.ui, sim = g.sim, h = ui.hover;
      if (!ui.form || !h || !g.run || !g.slotTaken) return;
      const held = ui.buyWide ? null : ui.drag, wide = ui.buyWide || (!!held && held.def.wide), c = wide ? Math.min(h.c, CFG.COLS - 2) : h.c, who = [];
      for (let k = 0; k <= (wide ? 1 : 0); k++) { const o = g.slotTaken(c + k, h.r, held); if (o && who.indexOf(o) < 0) who.push(o); }
      if (!who.length) return;
      const p = 0.5 + 0.5 * Math.sin(this.time * 7);
      for (const o of who) {
        ctx.beginPath(); ctx.arc(o.x, o.y, o.r + 7 + p * 2, 0, TAU);
        ctx.fillStyle = 'rgba(120,196,255,' + (0.05 + p * 0.06).toFixed(3) + ')'; ctx.fill();
        ctx.strokeStyle = 'rgba(10,20,34,0.7)'; ctx.lineWidth = 5.5; ctx.stroke(); ctx.strokeStyle = '#8fd0ff'; ctx.lineWidth = 3; ctx.stroke();
      }
      const x = sim.anchor.x + (c + (wide ? 0.5 : 0) - (CFG.COLS - 1) / 2) * CFG.SLOT_X * sim.spread + 30, y = sim.anchor.y + (h.r - CFG.ROW_MID) * CFG.SLOT * sim.spread - 32;
      ctx.save(); ctx.translate(x, y);
      ctx.beginPath(); ctx.arc(0, 0, 16, 0, TAU); ctx.fillStyle = 'rgba(16,20,28,0.94)'; ctx.fill(); ctx.strokeStyle = '#8fd0ff'; ctx.lineWidth = 2; ctx.stroke();
      ctx.strokeStyle = '#f4f9ff'; ctx.lineWidth = 2.6; ctx.lineCap = ctx.lineJoin = 'round'; ctx.beginPath();
      ctx.moveTo(-8, -4); ctx.lineTo(8, -4); ctx.moveTo(3.6, -8.4); ctx.lineTo(8, -4); ctx.lineTo(3.6, 0.4);
      ctx.moveTo(8, 4.6); ctx.lineTo(-8, 4.6); ctx.moveTo(-3.6, 0.6); ctx.lineTo(-8, 4.6); ctx.lineTo(-3.6, 8.8);
      ctx.stroke(); ctx.restore();
    }
    // ------------------------------------------------------------------ screen-space layers
    drawAmbience(ctx, dt, biome, leg) {
      G.Scene.weather(this, ctx, dt, biome, leg, this.game);
      if (this.eclT > 0 || this.eclA > 0) {      // an Eclipse: the field goes dark and violet while it lasts (eased in and out)
        this.eclA = Math.max(0, Math.min(1, (this.eclA || 0) + (this.eclT > 0.5 ? dt * 2.5 : -dt * 2)));
        if (this.eclT > 0) this.eclT -= dt;
        if (this.eclA > 0) {
          ctx.fillStyle = 'rgba(14,8,34,' + (0.42 * this.eclA).toFixed(3) + ')'; ctx.fillRect(0, 0, CFG.W, CFG.H);
          const cx = CFG.W * 0.78, cy = 70, a = this.eclA, gr = ctx.createRadialGradient(cx, cy, 26, cx, cy, 80);
          gr.addColorStop(0, 'rgba(230,225,255,' + (0.9 * a).toFixed(3) + ')'); gr.addColorStop(0.3, 'rgba(180,170,255,' + (0.35 * a).toFixed(3) + ')'); gr.addColorStop(1, 'rgba(120,100,220,0)');
          ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(cx, cy, 80, 0, TAU); ctx.fill();
          ctx.fillStyle = 'rgba(8,4,16,' + a.toFixed(3) + ')'; ctx.beginPath(); ctx.arc(cx, cy, 28, 0, TAU); ctx.fill();
        }
      }
      if (this.flashT > 0) {                   // a thrown flask, a thunderstone: the whole field lights up for a moment
        ctx.fillStyle = rgba(this.flashC, 0.42 * (this.flashT / 0.45)); ctx.fillRect(0, 0, CFG.W, CFG.H);
        this.flashT -= dt;
      }
    }
    // From the second cycle of lands on, the endless march: the field is drawn redder and closes in at its edges in a dark
    // crimson that slowly beats, and as each new cycle begins a blood moon rises over it, eclipsed, and sinks again (user, 2026-12-21)
    drawDread(ctx, dt) {
      const run = this.game.run, cyc = run ? run.cycle : 0, W = CFG.W, H = CFG.H;
      if (cyc < 1) { this.dreadT = null; return; }
      let t = this.dreadT, k = 1;
      if (t != null) { t = this.dreadT = t + dt; if (t > 4.4) this.dreadT = t = null; else k = Math.min(1, Math.max(0, (t - 2.2) / 2)); }
      // the lasting look: a little redder, and a beating crimson dark at the edges (a touch deeper each cycle)
      const deep = Math.min(1, 0.8 + 0.2 * cyc), beat = 0.88 + 0.12 * Math.sin(this.time * 1.7) * Math.sin(this.time * 0.6 + 1);
      if (k > 0) {
        ctx.fillStyle = 'rgba(46,2,0,' + (0.26 * k * deep).toFixed(3) + ')'; ctx.fillRect(0, 0, W, H);      // (a veil, not a multiply: the ground is drawn on a canvas of its own beneath)
        const gr = ctx.createRadialGradient(W / 2, H / 2, H * 0.28, W / 2, H / 2, Math.hypot(W, H) * 0.54), a = k * deep * beat;
        gr.addColorStop(0, 'rgba(110,8,2,0)'); gr.addColorStop(0.4, 'rgba(110,8,2,' + (0.3 * a).toFixed(3) + ')'); gr.addColorStop(1, 'rgba(36,0,0,' + (0.9 * a).toFixed(3) + ')');
        ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H);
        // and embers rise through it, slowly, each in its own time
        const T = this.time;
        for (let i = 0; i < 28; i++) {
          const sp = 16 + (i % 5) * 7, y = H + 20 - ((T * sp + i * 173) % (H + 40)), x = ((i * 0.618) % 1) * W + Math.sin(T * 0.6 + i * 2.1) * 24;
          const f = (0.3 + 0.4 * Math.abs(Math.sin(T * 2.3 + i))) * k, s = 1.2 + (i % 3) * 0.6;
          ctx.fillStyle = 'rgba(255,' + (70 + (i % 4) * 25) + ',30,' + f.toFixed(3) + ')'; ctx.fillRect(x - s / 2, y - s / 2, s, s);
        }
      }
      if (t == null) return;
      // the crossing: a red flash, the field dark, and the moon
      if (t < 0.35) { ctx.fillStyle = 'rgba(200,24,12,' + (0.55 * (1 - t / 0.35)).toFixed(3) + ')'; ctx.fillRect(0, 0, W, H); }
      const env = t < 0.4 ? t / 0.4 : t > 3 ? Math.max(0, 1 - (t - 3) / 1.4) : 1;
      ctx.fillStyle = 'rgba(12,0,0,' + (0.6 * env).toFixed(3) + ')'; ctx.fillRect(0, 0, W, H);
      const cx = W / 2, cy = H * 0.42, r = 58 + 12 * Math.min(1, t / 3), m = env * Math.min(1, t / 0.6);
      if (m <= 0) return;
      ctx.save(); ctx.translate(cx, cy);
      ctx.globalAlpha = m * 0.5; ctx.strokeStyle = '#ff3a20'; ctx.lineWidth = 2;
      for (let i = 0; i < 12; i++) { const a = i * TAU / 12 + t * 0.12, l = r * (1.6 + 0.5 * Math.sin(t * 2 + i * 1.7)); ctx.beginPath(); ctx.moveTo(Math.cos(a) * r * 1.15, Math.sin(a) * r * 1.15); ctx.lineTo(Math.cos(a) * l, Math.sin(a) * l); ctx.stroke(); }
      ctx.globalAlpha = m;
      const halo = ctx.createRadialGradient(0, 0, r * 0.9, 0, 0, r * 2.4); halo.addColorStop(0, 'rgba(255,50,24,0.55)'); halo.addColorStop(1, 'rgba(255,20,10,0)');
      ctx.fillStyle = halo; ctx.beginPath(); ctx.arc(0, 0, r * 2.4, 0, TAU); ctx.fill();
      const disc = ctx.createRadialGradient(-r * 0.3, -r * 0.3, r * 0.1, 0, 0, r); disc.addColorStop(0, '#e0442a'); disc.addColorStop(0.7, '#a01808'); disc.addColorStop(1, '#5a0802');
      ctx.fillStyle = disc; ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.fill();
      const e = Math.min(1, t / 2.4), ex = (1 - e) * r * 1.9 + e * r * 0.16, ey = -(1 - e) * r * 0.5 - e * r * 0.08;      // the dark that slides over it, leaving a crescent
      ctx.fillStyle = '#0a0000'; ctx.beginPath(); ctx.arc(ex, ey, r * 0.98, 0, TAU); ctx.fill();
      ctx.restore(); ctx.globalAlpha = 1;
    }
    drawWarns(ctx, dt) {
      const W = this.warns;
      for (let i = W.length - 1; i >= 0; i--) {
        const w = W[i];
        w.t -= dt;
        if (w.t <= 0) { W.splice(i, 1); continue; }
        const a = Math.min(1, w.t) * (0.55 + 0.45 * Math.sin(this.time * 12));
        ctx.fillStyle = 'rgba(255,70,50,' + a + ')';
        ctx.beginPath();
        if (w.side === 'top') { ctx.moveTo(CFG.W / 2 - 26, 40); ctx.lineTo(CFG.W / 2 + 26, 40); ctx.lineTo(CFG.W / 2, 14); }
        else if (w.side === 'left') { ctx.moveTo(40, CFG.H / 2 - 26); ctx.lineTo(40, CFG.H / 2 + 26); ctx.lineTo(14, CFG.H / 2); }
        else { ctx.moveTo(CFG.W - 40, CFG.H / 2 - 26); ctx.lineTo(CFG.W - 40, CFG.H / 2 + 26); ctx.lineTo(CFG.W - 14, CFG.H / 2); }
        ctx.closePath(); ctx.fill();
        const gr = w.side === 'top' ? ctx.createLinearGradient(0, 0, 0, 70) : w.side === 'left' ? ctx.createLinearGradient(0, 0, 70, 0) : ctx.createLinearGradient(CFG.W, 0, CFG.W - 70, 0);
        gr.addColorStop(0, 'rgba(255,40,30,' + 0.35 * a + ')'); gr.addColorStop(1, 'rgba(255,40,30,0)');
        ctx.fillStyle = gr;
        if (w.side === 'top') ctx.fillRect(0, 0, CFG.W, 70); else if (w.side === 'left') ctx.fillRect(0, 0, 70, CFG.H); else ctx.fillRect(CFG.W - 70, 0, 70, CFG.H);
      }
    }
    drawCard(dt) {
      const c = this.card, ctx = this.ctx;
      if (!c) return;
      c.t += dt;
      if (c.t < 0) return;
      const T = 3.4;
      if (c.t >= T) { this.card = null; return; }
      const a = c.t < 0.5 ? c.t / 0.5 : c.t > T - 0.8 ? (T - c.t) / 0.8 : 1;
      const W = CFG.W, low = !!c.low, sub = !!c.sub, h = low ? 80 : sub ? 154 : 112, top = low ? 562 : 325 - h / 2, mid = W / 2;   // a name alone: a narrower band round the same middle
      const gr = ctx.createLinearGradient(0, 0, W, 0), k = (low ? 0.74 : 0.68) * a;
      gr.addColorStop(0, 'rgba(12,8,6,0)'); gr.addColorStop(0.2, 'rgba(12,8,6,' + k.toFixed(3) + ')'); gr.addColorStop(0.8, 'rgba(12,8,6,' + k.toFixed(3) + ')'); gr.addColorStop(1, 'rgba(12,8,6,0)');
      ctx.fillStyle = gr; ctx.fillRect(0, top, W, h);
      ctx.globalAlpha = a;
      const lw = (low ? 190 : 270) * Math.min(1, c.t / 0.7);
      ctx.fillStyle = c.dread ? '#c0281a' : '#c9a058';
      for (const y of [top + 8, top + h - 9]) {
        ctx.fillRect(mid - lw, y, lw * 2, 1.3);
        ctx.save(); ctx.translate(mid, y + 0.6); ctx.rotate(Math.PI / 4); ctx.fillRect(-3.2, -3.2, 6.4, 6.4); ctx.restore();
      }
      ctx.textAlign = 'center';
      ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(0,0,0,0.55)';
      ctx.font = '700 ' + (low ? 30 : 44) + 'px ' + SERIF; ctx.fillStyle = low ? '#ffb4a0' : c.dread ? '#ffc8b4' : '#f6e8c6';
      const ny = low ? 603 : sub ? 324 : top + h / 2 + 15;
      ctx.strokeText(c.name, mid, ny); ctx.fillText(c.name, mid, ny);
      if (sub) { ctx.font = 'italic ' + (low ? 15 : 19) + 'px ' + SERIF; ctx.fillStyle = '#cdbf9c'; ctx.fillText(c.sub, mid, low ? 627 : 362); }
      ctx.globalAlpha = 1;
    }

    // world position of a formation slot nearest to a screen point (or null)
    slotAt(sx, sy) {
      const sim = this.game.sim, sp = CFG.SLOT * sim.spread;
      const wx = (sx - CFG.W / 2) / this.zoom + CFG.W / 2, wy = sy / this.zoom + this.camY;
      const c = Math.round((wx - sim.anchor.x) / (CFG.SLOT_X * sim.spread) + (CFG.COLS - 1) / 2), r = Math.round((wy - sim.anchor.y) / sp + CFG.ROW_MID);
      if (c < 0 || c >= CFG.COLS || r < CFG.ROW_MIN || r > CFG.ROW_MAX) return null;
      return { c, r };
    }
    // the unit under a point of the field (canvas coordinates): friend, foe or fallen. pad widens the catch for fingers;
    // mine restricts it to your own soldiers (formation editing)
    unitAt(sx, sy, pad, mine) {
      const sim = this.game.sim;
      if (!sim) return null;
      const wy = sy / this.zoom + this.camY;
      sx = (sx - CFG.W / 2) / this.zoom + CFG.W / 2;
      let best = null, bd = pad === undefined ? 4 : pad;
      const test = function (u) {
        const dx = u.x - sx, dy = u.y - (u.h || 0) - (u.flying && !u.down ? 18 : 0) - wy, d = Math.sqrt(dx * dx + dy * dy) - u.r;
        if (d < bd) { bd = d; best = u; }
      };
      for (const u of sim.units) { if (u.dead) continue; if (mine && (u.team !== 0 || u.summon)) continue; test(u); }
      for (const u of sim.downed) if (u.down) test(u);
      return best;
    }
  }

  function byY(a, b) { return a.y - b.y; }
  function t_ex(b) { return G.Scene.wideOn(b) ? G.Scene.EX : 0; }
  function rr(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y); ctx.quadraticCurveTo(x + w, y, x + w, y + r); ctx.lineTo(x + w, y + h - r); ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h); ctx.lineTo(x + r, y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - r); ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y); ctx.closePath(); }

  G.Renderer = Renderer;
})(typeof window !== 'undefined' ? window : globalThis);
