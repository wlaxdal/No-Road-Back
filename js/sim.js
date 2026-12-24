// NO ROAD BACK - real-time combat simulation (physics, AI, projectiles, zones). Headless-safe.
(function (root) {
  'use strict';
  const G = root.G || (root.G = {});
  const U = G.util;
  const rand = function () { return G.rng.next(); };
  // ranks by the roads a soldier has marched with the squad (u.legs; user, 2026-12-23): one every 5 roads, Veteran at 15, the last
  // at 25; each rank is +1% max health and a star, and the count goes on past the last rank without more
  G.RANKS = ['Recruit', 'Regular', 'Seasoned', 'Veteran', 'Elite', 'Legend'];
  G.RANK_EVERY = 5; G.RANK_HP = 0.01;
  G.rankOf = function (legs) { return Math.min(G.RANKS.length - 1, Math.floor((legs || 0) / G.RANK_EVERY)); };

  // The simulation lives in the frame of the marching column: the squad's anchor never moves, and the world
  // (ground, scenery, the next stop) scrolls past underneath it. sim.scroll is the distance marched so far.
  const CFG = G.CFG = {
    W: 880, H: 720,        // the battlefield (the canvas); the sidebars sit left and right of it
    CALL_LIFE: 45,         // seconds a summons stays on the field once called (user, 2026-12-23: 30 from 2026-12-22; it stayed the whole battle before)
    STAGE_W: 1280, STAGE_MAX: 1640, SIDE: 200,
    ANCHOR_SY: 510,        // screen y of the squad anchor (the middle rank): the column marches low on the screen, a giant on the rear rank still whole
    VIEW_MIN: 0.6,      // how far out the player may turn the view: 0.6 of where it stands (two thirds as much road again, top to bottom)
    ZOOM_MIN: 0.4, SLOT: 121.3, SLOT_X: 78, COLS: 7, ROWS: 3,   // posts are 78 apart across and 121.3 apart down the column; columns run 0..COLS-1
    ZOOM_SQUAD: 0.85, ZOOM_N: [8, 18],     // the march view draws back as the squad grows: as close as ever up to 8 soldiers, to 0.85 at 18 (Sim.squadZoom). A fight keeps that distance: the view only slides (user, 2026-12-19; a fixed 0.75 and 0.82 were tried and sent back)
    ROW_MIN: 0, ROW_MAX: 3, ROW_MID: 1.875,   // presets fill ranks 0-2; the rear rank (3) takes the overflow. Seven posts across and four ranks
                                             // cover the ground the eight by five grid did: rank 0 stands where its forward rank stood
    WIDE: 50,              // a soldier this big (radius) stands across two posts side by side: slot.c is the left one (set as the data loads: d.wide)
    CAM_MAX: 330,          // how far the view may slide up-field to keep a distant melee on screen
    MARCH: 45,             // march speed px/s
    SCAR_RATE: 0.08,       // fraction of damage taken that becomes a permanent scar
    SCAR_CAP: 0.6,
    DOWN_SCAR: 0.6,        // a unit struck down with less scarring than this is only knocked out of the battle...
    DOWN_ADD: 0.2,         // ...and gets back up afterwards with this much extra scarring and an injury
    DOWN_HP: 0.3,
    REGEN_OOC: 0.07,       // out-of-combat recovery per second (fraction of max hp)
    MAXR: 108,             // the biggest body there can be (a Hulking champion of the biggest foe is about 100): how far apart two centres may touch
    LEAGUE: 500,           // px per league
  };

  const BACK = { ranged: 1, caster: 1, support: 1, siege: 1 };
  const LINE = { tank: 1, melee: 1 };
  G.isBackline = function (u) { return !!BACK[u.def.role]; };
  // what of a soldier the view must show: its body, and the bars and badges riding over it; and the room kept round them
  G.viewZoom = 1;      // the player's own zoom (Sim.userZoom): 1, where the view stands, down to CFG.VIEW_MIN; kept from road to road
  const shotTop = function (u) { return u.y - u.r - (u.h || 0) - (u.flying ? 18 : 0) - 30; };
  const shotBot = function (u) { return u.y + u.r + 6; };
  const SHOT_M = 46;

  class Sim {
    constructor(host) {
      this.host = host;
      this.units = [];
      this.teams = [[], []];
      this.projs = []; this.zones = []; this.beams = [];
      this.fx = []; this.fxOn = true;
      this.t = 0;
      this.anchor = { x: CFG.W / 2, y: 0 };
      this.spread = 1;
      this.frontRow = 0;
      this.combat = false; this.calmT = 99; this.combatT = 0; this.joined = false; this.formHold = null;
      this.marchOn = false; this.marchSpeed = CFG.MARCH; this.moved = 0; this.vel = 0; this.scroll = 0;
      this.cam = 0; this.camT = 0; this.zoom = 1; this.zoomWant = 1; this.zoomHold = 0; this.pan = 0; this.panWant = 0; this.panHold = 0;
      this.zoomBase = 1;               // the march view's zoom (squadZoom), or 1 at a stop: what the view comes back to after a fight
      this.intro = null;               // the opening of a march: the view starts close on the squad and eases out (world newRun)
      this.spellC = false;      // what is being dealt now is a spell: an ability that runs on spell power (Seer's Lens, Witch's Brand, Ember Script)
      this.kind = 'atk'; this.mx = { b: Sim.mzero(), r: Sim.mzero() };   // damage meter: what is dealing damage right now; items + unowned allies
      this.cm = { b: Sim.mzero(), r: Sim.mzero() };                    // ...and the summons called up, all together
      this.grid = new U.Grid(80, 28, 40);
      this.boons = {};                 // squad-wide effects of battle items: id -> seconds left
      this.bDmg = 0; this.bTaken = 1; this.bAs = 0; this.bSpd = 0; this.bDodge = 0; this.bRegen = 0;
      this.obstacles = [];
      this.fieldCount = 0; this.ownCount = 0;
      this.nextId = 1;
      this.auraT = 0;
      this.q = [];
      this.waveCheck = [];
      this.enemyCount = 0;
      this.downed = [];
    }

    emit(o) { if (this.fxOn && this.fx.length < 900) this.fx.push(o); }

    // ------------------------------------------------------------------ units
    makeUnit(def, team, x, y) {
      const n = def.abils.length;
      const u = {
        id: this.nextId++, def, team, side: team, x, y, kx: 0, ky: 0, face: team === 0 ? -Math.PI / 2 : Math.PI / 2,
        r: def.r, mass: def.mass, flying: !!def.flying,
        level: 1, xp: 0, scar: 0, affl: [], slot: null, forge: 0, grown: 0, legs: 0, kills: 0, paid: 0, name: '', inF: team === 0, leashL: 1e9,
        hp: 1, maxHp: 1, baseMaxHp: 1, dmg: 0, asMul: 1, armor: 0, speed: def.speed, range: def.range, ap: 1, acd: 1, crit: 0, ls: 0, thorns: 0, regen: 0,
        scarRate: 1, dodge: 0, ward: 0, taken: 1, ten: 1, rot: 1, holy: 0,
        m: {}, onHit: null, immune: null, auras: null,
        aAs: 0, aDmg: 0, aArmor: 0, aRegen: 0, aRegS: null, aAcd: 0, aHp: 0, nHp: 0, avN: 0, nthN: 0,
        atkT: rand() * 0.6, abT: new Array(n), thinkT: rand() * 0.3, dotT: rand() * 0.5,
        target: null, idleT: 0,
        stun: 0, root: 0, slowT: 0, slowF: 1, burnT: 0, burnD: 0, burnSrc: null, poisT: 0, poisD: 0, poisSrc: null, fearT: 0, silT: 0,
        hasteT: 0, hasteF: 1, mightT: 0, mightF: 1, vulnT: 0, vulnF: 1, tauntT: 0, tauntBy: null,
        guardT: 0, guardF: 1, invisT: 0, chanT: 0,
        weakT: 0, weakF: 1, chillT: 0, chillF: 1, venT: 0, venP: 0, ecl: null,      // weakened (deals less), a cold guard (those who strike it are slowed), an Eclipse it is holding up
        charge: null, leap: null,
        summon: false, owner: null, life: 0, sumMul: 1,
        hpMul: 1, dmgMul: 1, champ: null, wave: null, grp: null, enraged: false,
        dead: false, flash: 0, anim: 0, moving: false, lx: x, ly: y, sideT: 0, sideDir: 1, farT: 0, stuckN: 0, ghostT: 0, down: false,
        nearDeath: false, rebirthUsed: false, resUsed: false, shT: 4, sx: x, sy: y, h: 0,
        grudge: null, wind: false, windUsed: false, again: false, abAgain: 0, focusE: null, focusN: 0, atkN: 0, wanted: false,      // the enemy that last struck it, a second wind (and its first breath seen), a second blow due (and, by bit, an ability to be used again), the enemy struck in a row (and how often), attacks counted, a price on its head
      };
      for (let i = 0; i < n; i++) u.abT[i] = def.abils[i].cd * (0.35 + 0.5 * rand());
      return u;
    }

    addPlayer(type, o) {
      o = o || {};
      const d = G.UNITS[type];
      const u = this.makeUnit(d, 0, o.x !== undefined ? o.x : this.anchor.x + (rand() - 0.5) * 120, o.y !== undefined ? o.y : this.anchor.y + 96 + rand() * 24);
      u.level = 1; u.xp = 0;
      u.scar = o.scar || 0; u.affl = o.affl ? o.affl.filter(a => G.AFFLICTIONS[a]) : []; u.forge = o.forge || 0; u.grown = o.grown || 0; u.legs = o.legs || 0;     // afflictions retired since a save was made (Seared) are gone
      if (o.mt) u.mt = { b: Object.assign(Sim.mzero(), o.mb), r: Object.assign(Sim.mzero(), o.mt) };
      u.kills = o.kills || 0; u.paid = o.paid > 0 ? o.paid : 0; u.name = o.name || ''; u.slot = o.slot || null; u.temp = !!o.temp;      // paid: what it was hired for (0: it came free, or from before that was kept)
      this.recalc(u); u.hp = u.maxHp;
      this.units.push(u);
      return u;
    }

    spawnEnemy(type, x, y, o) {
      o = o || {};
      const d = G.ENEMIES[type];
      const u = this.makeUnit(d, 1, x, y);
      u.hpMul = (o.hpMul || 1) * (d.boss ? 1 : G.FOE.hp); u.dmgMul = (o.dmgMul || 1) * (d.boss ? 1 : G.FOE.dmg); u.wave = o.wave || null; u.grp = o.grp || null;
      if (u.wave) u.wave.alive++;
      if (d.boss) u.ten = 0.3;
      if (o.champ) { const ck = G.champOf(d); u.champ = o.champ; u.hpMul *= ck.hp * (o.champ.hp || 1); u.dmgMul *= ck.dmg; u.r = d.r * 1.22 * (o.champ.r || 1); u.mass = d.mass * 2.2; u.ten = 0.55; }
      if (o.summon) { u.summon = true; u.owner = o.owner || null; u.life = o.life || 0; }
      this.recalc(u); u.hp = u.maxHp;
      this.units.push(u);
      return u;
    }

    spawnSummon(owner, type, x, y, life) {
      if (this.units.length > 260) return null;
      if (owner.team === 1) {
        // a lord's are the road's, as those it calls for help are (user, 2026-12-20): its own multipliers lean 2.1 to toughness
        const lg = owner.def.boss ? this.host.leg || {} : null;
        const hm = lg ? lg.hpMul || 1 : (owner.champ ? owner.hpMul / G.champOf(owner.def).hp : owner.hpMul) / G.FOE.hp, dm = lg ? lg.dmgMul || 1 : (owner.champ ? owner.dmgMul / G.champOf(owner.def).dmg : owner.dmgMul) / G.FOE.dmg;
        return this.spawnEnemy(type, x, y, { hpMul: hm, dmgMul: dm, wave: owner.wave, summon: true, owner, life });
      }
      return this.spawnAlly(type, x, y, life, owner.ap || 1, owner);
    }
    // a temporary ally that belongs to nobody in particular (called in by a battle item)
    spawnAlly(type, x, y, life, mul, owner) {
      if (this.units.length > 260) return null;
      const u = this.makeUnit(G.UNITS[type], 0, x, y);
      u.summon = true; u.owner = owner || null; u.life = life || 0; u.sumMul = mul || 1;
      this.recalc(u); u.hp = u.maxHp;
      this.units.push(u);
      this.emit({ t: 'poof', x, y, c: '#cfc' });
      return u;
    }
    // A summons called up from its token (js/poi.js callUp): it fights for the squad until the battle is over, with the
    // squad's relics and boons, and then departs. It has no post: it holds the ground where it was called, and goes for
    // whatever comes near. Its skills are nearly ready when it arrives, for it comes when it is needed.
    addCalled(type, x, y) {
      const d = G.UNITS[type], u = this.makeUnit(d, 0, x, y);
      u.summon = true; u.called = true; u.sumMul = 1; u.hx = x; u.hy = y; u.born = 0; u.life = u.lifeMax = CFG.CALL_LIFE;
      u.atkT = 0.45 + rand() * 0.2; u.thinkT = 0.3;                                   // a breath to take shape
      for (let i = 0; i < u.abT.length; i++) u.abT[i] = d.abils[i].cd * (0.08 + 0.14 * rand()) + 0.5;
      this.recalc(u); u.hp = u.maxHp;
      this.units.push(u);
      this.emit({ t: 'call', x, y, r: u.r, tier: d.tier, u });
      return u;
    }
    // where something of radius r can stand near (x, y), clear of everyone else (and on the field: no higher than the
    // fight's top edge lets anyone stand, so it is never out of the player's sight)
    freeSpot(x, y, r) {
      const top = (this.fTop == null ? this.viewTop() : this.fTop) + r + 34, bot = this.anchor.y - CFG.ANCHOR_SY + CFG.H - r - 10;
      const clear = (px, py) => { for (const v of this.units) { if (v.dead) continue; const dx = v.x - px, dy = v.y - py, m = v.r + r + 4; if (dx * dx + dy * dy < m * m) return false; } return true; };
      const fit = (px, py) => ({ x: Math.max(r + 16, Math.min(CFG.W - r - 16, px)), y: Math.max(top, Math.min(bot, py)) });
      for (let ring = 0; ring < 9; ring++) {
        const n = ring ? 10 + ring * 4 : 1, rad = ring * (r * 0.8 + 10);
        for (let i = 0; i < n; i++) { const a = i / n * 6.2832 + ring, p = fit(x + Math.cos(a) * rad, y + Math.sin(a) * rad * 0.8); if (clear(p.x, p.y)) return p; }
      }
      return fit(x, y);
    }
    // the middle of what the player sees of the field: where a summons clicked (not dragged) arrives
    viewMid() { return { x: CFG.W / 2, y: this.anchor.y - CFG.ANCHOR_SY + CFG.H / 2 + (this.pan || 0) }; }

    // ---- damage meter: per soldier, for the current battle (b) and the whole run (r) ----
    // damage dealt by its source, then healing (h_) and damage taken (t_) the same way (user, 2026-12-21): their totals, and
    // the parts of them: attacks (life steal), abilities, over time (burn and poison; regeneration), and the rest
    static mzero() { return { atk: 0, abil: 0, dot: 0, sum: 0, oth: 0, heal: 0, h_atk: 0, h_abil: 0, h_dot: 0, h_oth: 0, taken: 0, t_atk: 0, t_abil: 0, t_dot: 0, t_oth: 0, t: 0 }; }
    // into the whole march, and into the battle while there is one (what the land does between two belongs to neither)
    mPut(m, k, v) { if (this.combat) m.b[k] += v; m.r[k] += v; }
    mrec(u) { return u.mt || (u.mt = { b: Sim.mzero(), r: Sim.mzero() }); }
    mAdd(src, v, kind) {
      let u = src;
      if (u && u.summon && !u.called) { u = u.owner; kind = 'sum'; }
      const m = u && u.called ? this.cm : u && u.team === 0 && !u.summon ? this.mrec(u) : this.mx;
      this.mPut(m, kind, v);
    }
    // health won back outside heal(): getting up again, a Phoenix reborn, a wound closing by itself (all in the audit of 2026-12-20)
    mGain(src, t, h0, kind) { if (t.team === 0 && this.combat && t.hp > h0) this.mHeal(src, t.hp - Math.max(0, h0), kind); }
    mTaken(t, v, kind) { const m = t.called ? this.cm : this.mrec(t); this.mPut(m, 'taken', v); this.mPut(m, 't_' + kind, v); }
    // what a charge, a leap's landing or a last burst does is an ability's, whenever it falls
    asAbil(f) { const k = this.kind; this.kind = 'abil'; f(); this.kind = k; }
    mHeal(src, v, kind) {
      let u = src;
      if (u && u.summon && !u.called) u = u.owner;
      const m = u && u.called ? this.cm : u && u.team === 0 && !u.summon ? this.mrec(u) : this.mx;
      this.mPut(m, 'heal', v); this.mPut(m, 'h_' + (kind || 'oth'), v);
    }
    // A soldier's post: their place on the grid the player sets at a stop, round the column's anchor
    gridPos(u, out) {
      const s = u.slot, sp = CFG.SLOT * this.spread;
      out.x = this.anchor.x + (s ? s.c + (u.def.wide ? 0.5 : 0) - (CFG.COLS - 1) / 2 : 0) * CFG.SLOT_X * this.spread;
      out.y = this.anchor.y + ((s ? s.r : CFG.ROW_MID) - CFG.ROW_MID) * sp;
      return out;
    }
    // Where a soldier makes for, and fights within a leash of: their place in a formation taken up with Form (u.fpos,
    // beside the anchor, so it marches with the column) until the fight is over, else their post
    slotPos(u, out) {
      const f = u.fpos;
      if (f) { out.x = this.anchor.x + f.x; out.y = this.anchor.y + f.y; return out; }
      return this.gridPos(u, out);
    }
    // the soldiers on their feet: those Recall takes up (summons stay where they are, the fallen where they fell)
    squadUp() { return this.units.filter(function (u) { return u.team === 0 && !u.summon && !u.called && !u.dead; }); }
    // where a soldier may be set down: inside the field, as step() keeps them
    fieldBox() {
      return { x0: 14, x1: CFG.W - 14, y0: (this.fTop != null ? this.fTop : this.viewTop()) + 12, y1: this.anchor.y - CFG.ANCHOR_SY + CFG.H - 12 };
    }
    // Each soldier of go taken up and set down at once where at(u, out) puts them, or, where something stands there
    // (a foe, a summons, a fallen comrade, a rock, one set down before them), on the nearest free ground to it: behind
    // first, then to either side, the road ahead last. Returns how many were moved.
    teleport(go, at) {
      const obs = this.obstacles, b = this.fieldBox(), p = { x: 0, y: 0 }, stay = [], set = [];
      for (const u of this.units) if (go.indexOf(u) < 0 && (!u.dead || u.down)) stay.push(u);
      const clear = function (u, x, y, list, f) {
        for (let k = 0; k < list.length; k++) { const o = list[k], dx = x - o.x, dy = y - o.y, rr = (u.r + o.r) * f; if (dx * dx + dy * dy < rr * rr) return false; }
        return true;
      };
      const free = function (u, x, y) {
        if (x < b.x0 || x > b.x1 || y < b.y0 || y > b.y1) return false;
        return (u.flying || clear(u, x, y, obs, 1)) && clear(u, x, y, stay, 0.9) && clear(u, x, y, set, 0.9);
      };
      for (const u of go) {
        at(u, p);
        let gx = Math.max(b.x0, Math.min(b.x1, p.x)), gy = Math.max(b.y0, Math.min(b.y1, p.y));
        if (!free(u, gx, gy)) {
          let found = false;
          for (let d = 8; d <= 480 && !found; d += 8) {
            const n = Math.max(8, 2 * Math.round(d / 12));
            for (let i = 0; i < n && !found; i++) {
              const k = (i + 1) >> 1, a = Math.PI / 2 + (i & 1 ? -k : k) * (2 * Math.PI / n);      // straight back first, then round both ways by turns
              const x = gx + Math.cos(a) * d, y = gy + Math.sin(a) * d;
              if (free(u, x, y)) { gx = x; gy = y; found = true; }
            }
          }
        }
        const dx = gx - u.x, dy = gy - u.y;
        if (dx * dx + dy * dy > 36) this.emit({ t: 'tele', x: u.x, y: u.y, r: u.r });      // taken up (one already in place only lights up)
        u.x = gx; u.y = gy; u.h = 0; u.kx = 0; u.ky = 0; u.leap = null; u.charge = null; u.moving = false; u.idleT = 0; u.face = -Math.PI / 2;
        set.push(u);
        this.emit({ t: 'tele', x: gx, y: gy, r: u.r, land: 1 });      // and set down
      }
      return go.length;
    }
    // Recall's Instant (under its bar, beside Form): every soldier on their feet back at their post at once, and any
    // formation taken up with Form given up. Returns how many were moved.
    recall() {
      const go = this.squadUp(), self = this;
      if (!go.length) return 0;
      this.endForm();
      const rk = function (u) { const s = u.slot; return s ? s.r * 16 + s.c : 999; };
      go.sort(function (a, b) { return rk(a) - rk(b); });      // the front rank first
      return this.teleport(go, function (u, p) { return self.gridPos(u, p); });
    }
    // Recall's Form (user, 2026-12-23): the squad in one of the formations (G.formLayout) with its middle at (cx, cy), its
    // front turned ang from straight up the road (clockwise), moved bodily into the field where it would spill over the
    // edge. What the preview draws (render.js drawFormPreview), and where formPlace sets each soldier down
    formSpots(id, cx, cy, ang) {
      const pts = G.formLayout(id, this.squadUp());
      if (!pts.length) return pts;
      const c = Math.cos(ang || 0), s = Math.sin(ang || 0), b = this.fieldBox();
      let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
      for (const q of pts) {
        const x = q.x * c - q.y * s, y = q.x * s + q.y * c;
        q.x = cx + x; q.y = cy + y;
        if (q.x < x0) x0 = q.x; if (q.x > x1) x1 = q.x; if (q.y < y0) y0 = q.y; if (q.y > y1) y1 = q.y;
      }
      const fit = function (lo, hi, a, z) { return hi - lo < z - a ? (lo < a ? a - lo : hi > z ? z - hi : 0) : (a + z - lo - hi) / 2; };
      const mx = fit(x0, x1, b.x0, b.x1), my = fit(y0, y1, b.y0, b.y1);
      for (const q of pts) { q.x += mx; q.y += my; }
      return pts;
    }
    // ...and taken up: each soldier set down on their spot (or the nearest free ground) and held there, fighting from it
    // as from their post, until the fight is over (step: formHold), the march reaches a stop or Instant is used. Taken up
    // between fights, the squad marches in it and holds it through the next fight. Returns how many were moved.
    formPlace(id, cx, cy, ang) {
      const pts = this.formSpots(id, cx, cy, ang);
      if (!pts.length) return 0;
      const go = pts.map(function (q) { return q.u; }), an = this.anchor;
      this.teleport(go, function (u, p) { const q = pts[go.indexOf(u)]; p.x = q.x; p.y = q.y; return p; });
      for (const u of this.units) if (u.team === 0 && !u.summon) u.fpos = go.indexOf(u) >= 0 ? { x: u.x - an.x, y: u.y - an.y } : null;      // the fallen go to their posts when they rise
      this.formHold = { id: id, armed: this.combat };
      return go.length;
    }
    endForm() {
      this.formHold = null;
      for (const u of this.units) if (u.fpos) u.fpos = null;
    }
    // Top edge of the field, in field coordinates. Soldiers stay inside the field, and a foe counts as on it once
    // inside. It sits where the march keeps it; the view may show more of the land around it (see updateCam).
    viewTop() { return this.anchor.y - CFG.ANCHOR_SY - this.cam; }
    // Top edge of the fight. In a battle the view slides up the road after the squad, and whatever it shows is part of
    // the fight: a foe the player can see can be seen by the soldiers too. It only grows while the battle lasts.
    fightTop() {
      const vt = this.viewTop();
      if (!this.combat) {
        // the fight is over: the edge comes back down only behind the soldiers walking home, never through them
        if (this.fTop == null || this.fTop >= vt) return this.fTop = vt;
        let top = vt;
        for (let i = 0; i < this.units.length; i++) { const u = this.units[i]; if (!u.dead && u.y - 13 < top) top = u.y - 13; }
        return this.fTop = Math.max(this.fTop, top);
      }
      // the view as the game holds it, not as far out as the player has turned it: zooming out only shows more road, it
      // does not bring the fight on sooner (user, 2026-12-20: a lord met the squad early with the view zoomed out)
      // (gPan: where the view's middle would be without the player's zoom, kept by updateCam)
      const vz = G.viewZoom || 1, zg = this.zoom / vz, pg = vz === 1 || this.gPan == null ? this.pan : this.gPan, vis = this.anchor.y - CFG.ANCHOR_SY + CFG.H / 2 + pg - CFG.H / (2 * zg);
      return this.fTop = Math.min(vt, vis, this.fTop == null ? vt : this.fTop);
    }
    // where foes come in unseen: above the field, and above as much of the road as the view shows (now, or once it settles)
    spawnTop() {
      const z = Math.min(this.zoom, this.zoomWant), c = Math.min(this.pan, this.panWant);
      return Math.min(this.viewTop(), this.anchor.y - CFG.ANCHOR_SY + CFG.H / 2 + c - CFG.H / (2 * z));
    }
    // The closest view, no closer than zMax and never farther out than the march view, that shows every soldier whole
    // (bars and badges too, with room round them), and how far its middle sits from the march view's: the opening shot
    // of a march (world newRun). Its zoom is about the middle of the road, so a soldier on a flank post counts both ways.
    frameSquad(zMax) {
      let top = 1e9, bot = -1e9, side = 0;
      for (const u of this.units) {
        if (u.dead || u.team !== 0 || u.summon) continue;
        top = Math.min(top, shotTop(u)); bot = Math.max(bot, shotBot(u));
        side = Math.max(side, Math.abs(u.x - CFG.W / 2) + u.r);
      }
      if (bot <= top) return { z: zMax, pan: 0 };
      const z = Math.max(this.squadZoom(), Math.min(zMax, CFG.H / (bot - top + 2 * SHOT_M), CFG.W / (2 * (side + SHOT_M))));
      return { z, pan: (top + bot) / 2 - (this.anchor.y - CFG.ANCHOR_SY + CFG.H / 2) };
    }
    // The march view's zoom: drawn back as the squad grows, as close as ever up to ZOOM_N[0] soldiers and ZOOM_SQUAD at
    // ZOOM_N[1] (user, 2026-12-18). Soldiers count, the downed too; summons do not.
    squadZoom() {
      let n = 0;
      for (const u of this.units) if (u.team === 0 && !u.summon && (!u.dead || u.down)) n++;
      const a = CFG.ZOOM_N[0], b = CFG.ZOOM_N[1], f = Math.max(0, Math.min(1, (n - a) / (b - a)));
      return Math.round((1 - (1 - CFG.ZOOM_SQUAD) * f) * 100) / 100;
    }
    // where the march view's middle sits, drawn back to zoom z, from the closest march view's: its lower edge stays the
    // field's, so what it gains is road ahead and a strip of land either side
    marchPan(z) { return CFG.H / 2 * (1 - 1 / z); }
    // how far past the field's side edges the view reaches (now, or once it settles): foes coming in from a side start
    // out beyond it, unseen, as those from the top start out above it (spawnTop)
    spawnSide() { const z = Math.min(this.zoom, this.zoomWant); return Math.max(0, CFG.W / (2 * z) - CFG.W / 2); }
    // How much farther out than the game's own view the player's zoom puts those spawn lines (top, side): a foe set down
    // that much farther off hurries it back, so zooming out never makes a fight come later (user, 2026-12-20)
    // Where foes from a side are set down (user, 2026-12-20): just past the game's own view, however far the player has
    // zoomed out, so with the view drawn back they step out of the wild beside the road, fading in, rather than walking in
    // from farther off. At the closest view that is still out of sight, as before.
    spawnSideG() { return this.spawnSide() - this.spawnExtra().side; }
    spawnExtra() {
      const vz = G.viewZoom || 1;
      if (vz === 1) return { top: 0, side: 0 };
      const z = Math.min(this.zoom, this.zoomWant) / vz, pg = this.gPan == null ? this.pan : Math.min(this.gPan, this.gPanWant == null ? this.gPan : this.gPanWant);
      const gTop = Math.min(this.viewTop(), this.anchor.y - CFG.ANCHOR_SY + CFG.H / 2 + pg - CFG.H / (2 * z)), gSide = Math.max(0, CFG.W / (2 * z) - CFG.W / 2);
      return { top: Math.max(0, gTop - this.spawnTop()), side: Math.max(0, this.spawnSide() - gSide) };
    }
    // The view follows the squad. On the march it keeps the column low on the screen, the road ahead above it, drawn
    // back for a big squad (squadZoom; at a stop, stop: true, it comes in close again). In a fight it slides up the
    // road to keep your soldiers in the middle (pan: how far its middle has moved from the closest march view's), and
    // draws back further, as far as it takes (ZOOM_MIN, 0.4, is only a floor nothing should reach; 0.64 until 2026-12-19:
    // user), when they spread too wide or too deep to fit. It shows no empty ground
    // below the field that nobody stands on. Your own move it, and the foes they can strike (so a fight at the view's edge
    // is seen whole); no other enemy does, and once the fight is over it
    // settles back to the march view. How far the march view is drawn back is only reconsidered out of a fight, so a
    // soldier falling never pulls the view in mid-battle.
    updateCam(dt, stop) {
      // the opening shot: close on the squad as it steps off, held a moment, then easing out to the march view
      const it = this.intro;
      if (it) {
        it.t += dt;
        const f = Math.max(0, Math.min(1, (it.t - it.hold) / it.dur)), e = f * f * f * (f * (f * 6 - 15) + 10);
        const zb = (this.zoomBase = this.squadZoom()) * G.viewZoom, pb = this.marchPan(zb);
        this.zoom = this.zoomWant = it.z0 + (zb - it.z0) * e; this.pan = this.panWant = it.p0 + (pb - it.p0) * e; this.zoomV = 0; this.panV = 0;
        if (f >= 1) this.intro = null;
        return;
      }
      if (this.zoomUserT > 0) this.zoomUserT -= dt;
      this.camT -= dt;
      if (this.camT <= 0) {
        this.camT = 0.2;
        if (!this.combat) this.zoomBase = stop ? 1 : this.squadZoom();
        // the player's own hand on it (G.viewZoom, 1 down to VIEW_MIN: the wheel, or - and =): further out than the
        // view would stand, never nearer; not at a stop, which is laid out at its own size, unless a fight is on there
        const zb = Math.round(this.zoomBase * (stop && !this.combat ? 1 : G.viewZoom) * 1000) / 1000, mid = this.anchor.y - CFG.ANCHOR_SY + CFG.H / 2, bot0 = mid + CFG.H / 2, M = SHOT_M;
        let z = zb, top = 1e9, bot = -1e9, side = 0, sTop = 1e9, sBot = -1e9;      // (sTop, sBot: your own soldiers alone)
        if (this.combat) {
          const us = this.units;
          for (let i = 0; i < us.length; i++) {
            const u = us[i];
            if (u.dead || u.team !== 0 || u.down) continue;
            const t = shotTop(u), b = shotBot(u);      // the bars and badges riding over it count too
            if (t < top) top = t;
            if (b > bot) bot = b;
            const l = M - (u.x - u.r), r = u.x + u.r - (CFG.W - M);
            if (l > side) side = l;
            if (r > side) side = r;
          }
          // ...and every foe one of your soldiers can strike from where it stands (user, 2026-12-19: before, only your
          // own moved the view, and a foe being fought at its edge was cut off), and every foe one of them is going for.
          // A foe that has counted goes on counting for three seconds after, and until it is a good way farther off than
          // it came in: the soldier fighting it falling, or stepping back out of reach, must not send the view straight
          // home while the foe is still there (user, 2026-12-19). Its margin is smaller than a soldier's.
          sTop = top; sBot = bot;
          if (bot > top) {
            const D = M - 22;
            for (let i = 0; i < us.length; i++) {
              const e = us[i];
              if (e.team === 0) continue;
              if (e.dead || e.invisT > 0) { e.camIn = 0; continue; }
              const slack = e.camIn > 0 ? 90 : 0;
              let hit = false;
              for (let j = 0; j < us.length && !hit; j++) {
                const p = us[j];
                if (p.team !== 0 || p.dead || p.down) continue;
                if (p.target === e || e.target === p && !(e.range > 0)) { hit = true; break; }      // the one it is going for, or one coming at it hand to hand
                const dx = e.x - p.x, dy = e.y - p.y, ad = (p.range > 0 ? p.range : p.def.reach || 0) + p.r + e.r + slack;
                if (dx * dx + dy * dy <= ad * ad) hit = true;
              }
              if (hit) e.camIn = 15; else if (e.camIn > 0) e.camIn--;
              if (!(e.camIn > 0)) continue;
              const t = shotTop(e) + D, b = shotBot(e) - D;
              if (t < top) top = t;
              if (b > bot) bot = b;
              const l = M - D - (e.x - e.r), r = e.x + e.r - (CFG.W - M + D);
              if (l > side) side = l;
              if (r > side) side = r;
            }
          }
          // (the view no longer draws back to fit them: it keeps its distance and only slides to follow. User, 2026-12-19)
        }
        if (this.zoomUserT > 0) this.zoomHold = 0;      // the player's own zoom: at once
        else if (z > this.zoomWant) {                 // coming back in: only after the edges have been clear for a moment
          this.zoomHold += 0.2;
          if (this.zoomHold < (this.combat ? 3 : 1.4) || z - this.zoomWant < 0.04 && z < zb) z = this.zoomWant;      // (in a fight: not for three seconds)
          else this.zoomHold = 1;
        } else this.zoomHold = 0;
        this.zoomWant = z;
        if (this.combat && bot > top) {
          // the squad in the middle, but the view's lower edge no lower than the field's (or the lowest soldier's)
          let c = Math.min((top + bot) / 2, Math.max(bot0, bot + M) - CFG.H / (2 * z)) - mid;
          // your own soldiers come first: the foes they fight never slide one of them out of the view (if they are
          // spread deeper than it shows, it sits on their middle)
          if (sBot > sTop) {
            const hv = CFG.H / (2 * z), lo = sBot + 8 - hv - mid, hi = sTop - 8 + hv - mid;
            c = lo > hi ? (sTop + sBot) / 2 - mid : Math.max(lo, Math.min(hi, c));
          }
          this.panHold = 0;
          if (Math.abs(c - this.panWant) > 14) this.panWant = c;        // not after every shuffle of a foot
          // the same, for the view as the game holds it without the player's zoom (only the fight's edge uses it: fightTop)
          const gz = z / (G.viewZoom || 1);
          let gc = Math.min((top + bot) / 2, Math.max(bot0, bot + M) - CFG.H / (2 * gz)) - mid;
          if (sBot > sTop) { const hv = CFG.H / (2 * gz), lo = sBot + 8 - hv - mid, hi = sTop - 8 + hv - mid; gc = lo > hi ? (sTop + sBot) / 2 - mid : Math.max(lo, Math.min(hi, gc)); }
          if (this.gPanWant == null || Math.abs(gc - this.gPanWant) > 14) this.gPanWant = gc;
        } else if ((this.panHold += 0.2) >= 1.2) { this.panWant = this.marchPan(this.zoomWant); this.gPanWant = this.marchPan(this.zoomWant / (G.viewZoom || 1)); }      // the fight is over: back to the march view
      }
      // The view glides: it eases into a move and out of it again (a damped spring carrying its own speed), so a
      // target that shifts in steps never shows as a jerk.
      if (this.zoom !== this.zoomWant || this.zoomV) {
        this.zoom = this.glide(this.zoom, this.zoomWant, this.zoomV || 0, this.zoomUserT > 0 ? 0.26 : this.zoomWant < this.zoom ? 0.45 : 0.9, dt); this.zoomV = GV;
        if (Math.abs(this.zoomWant - this.zoom) < 0.0005 && Math.abs(GV) < 0.002) { this.zoom = this.zoomWant; this.zoomV = 0; }
      }
      if (this.pan !== this.panWant || this.panV) {
        this.pan = this.glide(this.pan, this.panWant, this.panV || 0, this.combat ? 1.15 : 0.75, dt); this.panV = GV;      // (slower in a fight: what it frames changes often there)
        if (Math.abs(this.panWant - this.pan) < 0.05 && Math.abs(GV) < 0.5) { this.pan = this.panWant; this.panV = 0; }
      }
      if ((G.viewZoom || 1) === 1 || this.gPan == null || this.gPanWant == null) { this.gPan = this.pan; this.gPanV = this.panV || 0; if ((G.viewZoom || 1) === 1) this.gPanWant = this.panWant; }      // (the same as the view's own at the player's nearest)
      else { this.gPan = this.glide(this.gPan, this.gPanWant, this.gPanV || 0, this.combat ? 1.15 : 0.75, dt); this.gPanV = GV; }
    }
    // the player turns the zoom: d steps out (below 0) or in. True if it moved
    userZoom(d) {
      const z = Math.max(CFG.VIEW_MIN, Math.min(1, Math.round((G.viewZoom + d * 0.08) * 100) / 100));
      if (z === G.viewZoom) return false;
      G.viewZoom = z; this.zoomUserT = 1.2; this.camT = 0;
      return true;
    }
    glide(cur, to, vel, time, dt) {
      const w = 2 / time, x = w * dt, e = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x);
      const ch = cur - to, tmp = (vel + w * ch) * dt;
      GV = (vel - w * tmp) * e;
      return to + (ch + tmp) * e;
    }
    // recompute derived stats from def + level + item + relics + afflictions (+ enemy scaling)
    recalc(u) {
      const d = u.def, m = u.m;
      m.hp = 0; m.dmg = 0; m.as = 0; m.armor = 0; m.speed = 0; m.range = 0; m.ap = 0; m.acd = 0; m.crit = 0; m.ls = 0; m.thorns = 0; m.regen = 0;
      m.scar = 0; m.dodge = 0; m.ward = 0; m.exec = 0; m.xp = 0; m.heal = 0; m.aoe = 0; m.knock = 0; m.legMend = 0;
      let onHit = d.onHit ? [d.onHit] : null;
      let immune = d.immune ? d.immune.slice() : null;
      let auras = d.aura ? [d.aura] : null;
      let taken = 1, lvl = 1, hpMul = 1, dmgMul = 1, as2 = 1, spd2 = 1, regen2 = 0, ls2 = 0, th2 = 0;
      const add = function (mod) { for (const k in mod) m[k] = (m[k] || 0) + mod[k]; };
      const host = this.host;
      if (u.team === 0) {
        lvl = u.summon ? u.sumMul : 1 + 0.2 * (u.level - 1);
        if (!u.summon) {
          for (let i = 0; i < u.affl.length; i++) {
            const a = G.AFFLICTIONS[u.affl[i]];
            if (!a) continue;
            if (a.mod) add(a.mod);
            if (a.taken) taken *= a.taken;
          }
        }
        const rel = host ? host.liveRelics : null;
        if (rel) for (let i = 0; i < rel.length; i++) {
          const r = rel[i], c = r.cond;
          if (!r.mod && !r.onHit) continue;
          let ok;
          if (!c) ok = !u.summon || !(r.mod && r.mod.xp);
          else if (c === 'melee') ok = d.range <= 60;
          else if (c === 'ranged') ok = d.range > 60;
          else if (c === 'front') ok = !!u.slot && u.slot.r <= this.frontRow;
          else if (c === 'beast') ok = (!u.summon || u.called) && d.tags.indexOf('beast') >= 0;
          else if (c === 'reach') ok = (!u.summon || u.called) && d.range <= 60 && d.reach >= 30;      // a spear or a pike (reach grew with the bodies)
          else ok = false;
          if (!ok) continue;
          if (r.mod) add(r.mod);
          if (r.onHit) (onHit || (onHit = [])).push(r.onHit);
        }
        if (host) {
          const tr = host.g('trophy'); if (tr) m.dmg += tr * host.run.bosses;
          const fa = host.g('fallen'); if (fa) m.dmg += Math.min(0.24, fa * host.run.fallen.length);      // Cairn of the Fallen
          u.holy = host.g('holy');
          if (!u.summon || u.called) {      // a summons fights as one of the squad
            const vt = host.g('veteran'); if (vt) { const v = Math.min(0.16, vt * (u.legs || 0)); m.dmg += v; m.hp += v; }
            const mx = host.g('mixed'); if (mx) { const seen = {}, ro = host.run.roster; let c = 0; for (let i = 0; i < ro.length; i++) if (!seen[ro[i].def.id]) { seen[ro[i].def.id] = 1; c++; } m.dmg += Math.min(0.24, mx * c); }
            const kn = host.g('kin'); if (kn) { const ro = host.run.roster; let c = 0; for (let i = 0; i < ro.length; i++) if (ro[i] !== u && !ro[i].temp && ro[i].def.id === d.id) c++; m.dmg += Math.min(0.3, kn * c); }      // an Old Muster Roll: more of the same kind
          }
          if (d.avenge && u.avN) { m.dmg += d.avenge.dmg * u.avN; m.as += d.avenge.as * u.avN; }
          if (d.pack) { let c = 0; const ro = host.run.roster; for (let i = 0; i < ro.length; i++) if (ro[i] !== u && !ro[i].dead && !ro[i].temp) c++; m.dmg += Math.min(d.pack.max, d.pack.per * c); }
        }
        m.dmg += 0.1 * u.forge; m.hp += 0.1 * u.forge; m.armor += 6 * u.forge;
        if (!u.summon) m.hp += G.RANK_HP * G.rankOf(u.legs);      // its rank
      } else {
        hpMul = u.hpMul; dmgMul = u.dmgMul;
        const af = u.champ;
        if (af) {
          if (af.onHit) (onHit || (onHit = [])).push(af.onHit);
          if (af.aura) (auras || (auras = [])).push(af.aura);
          if (af.knock) (onHit || (onHit = [])).push({ knock: af.knock });
          if (af.as) as2 = af.as; if (af.speed) spd2 = af.speed;
          if (af.regen) regen2 = af.regen; if (af.lifesteal) ls2 = af.lifesteal; if (af.thorns) th2 = af.thorns;
        }
      }
      u.baseMaxHp = d.hp * lvl * Math.max(0.2, 1 + m.hp) * hpMul * (1 + u.aHp);      // (aHp: a Camp Cook near by)
      u.maxHp = u.baseMaxHp * (1 - u.scar);
      u.dmg = d.dmg * lvl * Math.max(0.2, 1 + m.dmg) * dmgMul;
      if (u.team === 0 && host && (!u.summon || u.called)) { const bt = host.g('tithe'); if (bt) u.dmg += bt * u.maxHp; }      // a Blood Tithe: the more blood in a soldier, the harder its blows
      u.asMul = Math.max(0.3, 1 + m.as) * as2;
      u.armor = d.armor + m.armor;
      u.speed = d.speed * Math.max(0.3, 1 + m.speed) * spd2 * (u.spdBonus || 1);
      u.range = d.range * (1 + m.range);
      u.ap = lvl * Math.max(0.2, 1 + m.ap) * dmgMul;
      u.acd = Math.max(0.4, 1 + m.acd);
      u.crit = (d.crit || 0) + m.crit;
      u.ls = (d.lifesteal || 0) + m.ls + ls2;
      u.thorns = (d.thorns || 0) + m.thorns + th2;
      u.regen = (d.regen || 0) + m.regen + regen2;
      u.iRegen = 0;                    // the share of that which comes from items (none now: the forge's rations are gone)
      u.scarRate = (d.scarRate || 1) * Math.max(0.1, 1 + m.scar);
      u.dodge = Math.min(0.6, (d.dodge || 0) + m.dodge);
      u.ward = (d.ward || 0) + m.ward;
      u.taken = taken;
      u.onHit = onHit; u.immune = immune; u.auras = auras;
      u.rot = d.onHit && d.onHit.rot ? d.onHit.rot : 1;
      if (u.hp > u.maxHp) u.hp = u.maxHp;
    }
    recalcTeam() { for (const u of this.units) if (u.team === 0 && !u.dead) this.recalc(u); }

    isImmune(u, k) { return !!u.immune && u.immune.indexOf(k) >= 0; }

    // ------------------------------------------------------------------ status helpers
    // a soldier has been struck down: with half of them gone, a company that carries the Last Stand Standard rallies
    fell() {
      this.fallenN = (this.fallenN || 0) + 1;
      // those who take up the sword of the fallen
      if (this.combat) for (const u of this.units) { const av = u.def.avenge; if (av && u.team === 0 && !u.dead && u.avN < av.max) { u.avN++; this.recalc(u); if (this.fxOn) this.emit({ t: 'cast', x: u.x, y: u.y, r: u.r, k: 'warcry', team: 0 }); } }
      if (!this.lastStand && this.combat && this.startN > 1 && this.fallenN * 2 >= this.startN && this.host.g('lastStand')) { this.lastStand = true; this.host.toast('Last stand!', 'bad'); }
    }
    tenacity(t) { return t.team === 0 ? 1 : t.ten; }
    stun(t, dur, src) {
      if (t.dead || this.isImmune(t, 'stun')) return;
      dur *= this.tenacity(t);
      if (dur > t.stun) t.stun = dur;
      t.charge = null;
    }
    slow(t, f, dur) {
      if (t.dead || this.isImmune(t, 'slow')) return;
      if (t.def.boss) f *= 0.5;
      this.timed(t, 'slowF', 'slowT', 1 - f, dur, -1);
    }
    root(t, dur, src) {
      if (t.dead || this.isImmune(t, 'root') || t.flying) return;
      dur *= t.team === 0 ? 1 : t.ten;
      if (dur > t.root) t.root = dur;
      t.charge = null;
    }
    fear(t, dur, src) {
      if (t.dead || this.isImmune(t, 'fear')) return;
      dur *= this.tenacity(t);
      if (dur > t.fearT) t.fearT = dur;
      t.charge = null;
    }
    silence(t, dur) { if (t.dead || this.isImmune(t, 'silence')) return; dur *= t.team === 0 ? 1 : Math.max(0.5, t.ten); if (dur > t.silT) t.silT = dur; }
    // A unit burns with one fire and suffers one poison at a time. A new one takes over only if it has more damage left
    // to deal than the one it would replace (a weak burn never stretches a strong one).
    burn(t, dps, dur, src) {
      if (t.dead || this.isImmune(t, 'burn')) return;
      if (src && src.team === 0) dps *= 1 + this.host.g('dotAmp');
      if (t.burnT > 0 && dps * dur <= t.burnD * t.burnT) return;
      t.burnD = dps; t.burnT = dur; t.burnSrc = src;
    }
    poison(t, dps, dur, src) {
      if (t.dead || this.isImmune(t, 'poison')) return;
      if (src && src.team === 0) dps *= 1 + this.host.g('dotAmp');
      if (t.poisT > 0 && dps * dur <= t.poisD * t.poisT) return;
      t.poisD = dps; t.poisT = dur; t.poisSrc = src;
    }
    // One slow, one haste, one weakness... at a time, the strongest. A stronger one takes over for its own time; a weaker one
    // waits until it is all but spent, and never makes it last longer (before 2026-12-20 a 20% slow on every hit held a 60% one
    // for good). dir: 1 if more is stronger, -1 if less is
    timed(t, kF, kT, f, dur, dir) {
      if (t[kT] > 0 && f !== t[kF]) {
        if ((f - t[kF]) * dir < 0 && t[kT] > 0.25) return;
        t[kF] = f; t[kT] = dur;
      } else { t[kF] = f; if (!(t[kT] > dur)) t[kT] = dur; }
    }
    haste(t, f, dur) { if (!t.dead) this.timed(t, 'hasteF', 'hasteT', f, dur, 1); }
    might(t, f, dur) { if (!t.dead) this.timed(t, 'mightF', 'mightT', f, dur, 1); }
    // weakened: deals a share less damage for a while (f is what it still deals). The deeper weakness wins.
    weak(t, f, dur) { if (!t.dead) this.timed(t, 'weakF', 'weakT', f, dur, -1); }
    vuln(t, f, dur) { if (!t.dead) this.timed(t, 'vulnF', 'vulnT', f, dur, 1); }
    // braced: takes a share less damage for a while (f is what still gets through). The stronger guard wins; nothing absorbs damage outright.
    guard(t, f, dur) { if (!t.dead) this.timed(t, 'guardF', 'guardT', f, dur, -1); }
    knock(t, nx, ny, force, src) {
      if (t.dead || t.leap || this.isImmune(t, 'knock')) return;
      if (src && src.m.knock) force *= 1 + src.m.knock;
      if (t.def.boss) force *= 0.25;
      const f = force / Math.pow(t.mass, 0.75);
      t.kx += nx * f; t.ky += ny * f;
      if (t.charge) t.charge = null;
    }
    cleanse(t) { t.stun = 0; t.root = 0; t.slowT = 0; t.fearT = 0; t.silT = 0; t.burnT = 0; t.poisT = 0; t.vulnT = 0; t.brandT = 0; t.weakT = 0; }
    afflict(t, id) {
      if (t.dead || t.team !== 0 || t.summon || this.isImmune(t, 'afflict')) return false;
      if (!G.AFFLICTIONS[id] || t.affl.indexOf(id) >= 0 || t.affl.length >= 3) return false;
      t.affl.push(id);
      this.recalc(t);
      this.emit({ t: 'status', x: t.x, y: t.y, r: t.r, k: 'afflict' });
      if (this.host.onAfflict) this.host.onAfflict(t, id);
      return true;
    }
    // The healing stat (Holy Symbol, Herbalist's Mortar, the War Shrine's gift: m.heal) scales every kind of health a
    // soldier gets back, as the user wished (2026-12-17): healing abilities, regeneration, life steal, items from the
    // backpack, a Martyr's Reliquary, getting up again and recovering on the march. It is read on the one healed (all
    // three reach the whole squad and its summons, so it is the healer's as well); a foe has none
    healMul(t) { const h = t.m && t.m.heal; return h ? Math.max(0, 1 + h) : 1; }
    heal(src, t, amt) {
      if (t.dead || t.def.noHeal) return 0;
      amt *= this.healMul(t);
      const b = t.hp;
      t.hp = Math.min(t.maxHp, t.hp + amt);
      const done = t.hp - b;
      if (done > 0 && t.team === 0 && this.combat) this.mHeal(src, done, src && this.kind === 'abil' ? 'abil' : 'oth');
      if (done > 0.5 && this.fxOn) this.emit({ t: 'heal', x: t.x, y: t.y - t.r, n: done, ab: this.kind === 'abil' ? 1 : 0 });      // ab: an ability's (its cast has the sound)
      return done;
    }
    mend(t, frac) { t.scar = Math.max(0, t.scar * (1 - frac)); if (t.scar < 0.005) t.scar = 0; t.maxHp = t.baseMaxHp * (1 - t.scar); }

    // ------------------------------------------------------------------ queries
    enemiesNear(side, x, y, r) {
      const out = [], q = [];
      this.grid.query(x, y, r + CFG.MAXR, q);
      for (let i = 0; i < q.length; i++) {
        const e = q[i];
        if (e.dead || e.side === side || e.leap || e.invisT > 0) continue;
        const dx = e.x - x, dy = e.y - y, rr = r + e.r;
        if (dx * dx + dy * dy <= rr * rr) out.push(e);
      }
      return out;
    }
    alliesNear(side, x, y, r) {
      const out = [], q = [];
      this.grid.query(x, y, r + CFG.MAXR, q);
      for (let i = 0; i < q.length; i++) {
        const e = q[i];
        if (e.dead || e.side !== side || e.leap) continue;
        const dx = e.x - x, dy = e.y - y, rr = r + e.r;
        if (dx * dx + dy * dy <= rr * rr) out.push(e);
      }
      return out;
    }
    nearestEnemy(u, maxD, skip) {
      const foes = this.teams[1 - u.side];
      let best = null, bd = maxD * maxD;
      for (let i = 0; i < foes.length; i++) {
        const e = foes[i];
        if (e.dead || e.invisT > 0 || e.leap || !e.inF || (skip && skip.indexOf(e) >= 0)) continue;
        const dx = e.x - u.x, dy = e.y - u.y, d2 = dx * dx + dy * dy;
        if (d2 < bd) { bd = d2; best = e; }
      }
      return best;
    }
    nearestEnemyAt(side, x, y, maxD, skip) {
      const foes = this.teams[1 - side];
      let best = null, bd = maxD * maxD;
      for (let i = 0; i < foes.length; i++) {
        const e = foes[i];
        if (e.dead || e.invisT > 0 || e.leap || !e.inF || (skip && skip.indexOf(e) >= 0)) continue;
        const dx = e.x - x, dy = e.y - y, d2 = dx * dx + dy * dy;
        if (d2 < bd) { bd = d2; best = e; }
      }
      return best;
    }
    // enemy within range whose surroundings hold the most enemies (for area abilities)
    pickCluster(u, range, aoe, minDist) {
      const foes = this.teams[1 - u.side];
      let best = null, bs = -1;
      const md2 = minDist ? minDist * minDist : 0;
      for (let i = 0; i < foes.length; i++) {
        const e = foes[i];
        if (e.dead || e.invisT > 0 || e.leap || !e.inF) continue;
        const dx = e.x - u.x, dy = e.y - u.y, d2 = dx * dx + dy * dy, rr = range + e.r;      // in reach if its near edge is: as the caster walks up to it (abilGoal)
        if (d2 > rr * rr || d2 < md2) continue;
        let n = 0;
        for (let j = 0; j < foes.length; j++) {
          const f = foes[j];
          if (f.dead) continue;
          const ex = f.x - e.x, ey = f.y - e.y, ar = aoe + f.r;      // caught if any of it is under the blast, as blasts hit
          if (ex * ex + ey * ey < ar * ar) n += u.side === 0 || f.def.tags.indexOf('large') < 0 ? 1 : 2;      // the squad aims where most foes stand, big or small (the enemy still favours your giants)
        }
        const s = n + rand() * 0.5;
        if (s > bs) { bs = s; best = e; }
      }
      return best;
    }
    hurtAlly(u, range, thresh, noGuard) {
      const al = this.teams[u.side];
      let best = null, bs = thresh;
      const r2 = range * range;
      for (let i = 0; i < al.length; i++) {
        const v = al[i];
        if (v.dead || v.def.noHeal || v.leap) continue;
        if (noGuard && v.guardT > 0.5) continue;
        const dx = v.x - u.x, dy = v.y - u.y;
        if (dx * dx + dy * dy > r2) continue;
        const f = v.hp / v.maxHp;
        if (f < bs) { bs = f; best = v; }
      }
      return best;
    }

    // ------------------------------------------------------------------ damage
    damage(src, t, amt, dtype, o) {
      if (t.dead || amt <= 0 || t.leap) return 0;
      if (src && src.team === t.team && src !== t) return 0;   // never hurt your own
      let crit = false;
      // a spell of a soldier's: an ability on spell power, not an attack (bolts and blasts count; burns and thorns do not)
      const spell = !!src && src.team === 0 && this.spellC && this.kind === 'abil' && !(o && (o.melee || o.proj || o.thorn));
      if (src) {
        let mul = 1 + src.aDmg;
        if (src.mightT > 0) mul *= src.mightF;
        if (src.weakT > 0) mul *= src.weakF;
        if (src.team === 0) mul *= 1 + this.bDmg;
        const sd = src.def, tt = t.def.tags;
        // Giant-killer: an enemy with a long arm hits large soldiers and riders harder. Never one of the player's (user,
        // 2026-12-18: taken from everyone; 2026-12-19: given back to the enemy's melee units that had it)
        if (sd.antiLarge && src.team !== 0 && !(sd.range > 0) && (tt.indexOf('large') >= 0 || tt.indexOf('cav') >= 0)) mul *= sd.antiLarge;
        if (sd.vsTag) { for (const k in sd.vsTag) { if (tt.indexOf(k) >= 0 || (k === 'summon' && t.summon)) { mul *= sd.vsTag[k]; break; } } }
        if (src.m.exec && t.hp < t.maxHp * 0.35) mul *= 1 + src.m.exec;
        if (sd.opening && o && o.melee) { const c = t.cut || (t.cut = []); if (c.indexOf(src.id) < 0) { c.push(src.id); mul *= sd.opening; } }      // a Cutthroat: the first blow on each enemy
        if (sd.cull && t.hp < t.maxHp * sd.cull[0]) mul *= sd.cull[1];      // a Timber Wolf: harder on what is already failing
        if (src.holy && (tt.indexOf('undead') >= 0 || tt.indexOf('demon') >= 0)) mul *= 1 + src.holy;
        if (src.team === 0) {                    // relics that reward how, when and whom the company strikes
          const H = this.host; let k;
          if ((k = H.g('preyDmg')) && (t.stun > 0 || t.root > 0 || t.slowT > 0 || t.fearT > 0)) mul *= 1 + k;
          if ((k = H.g('dotDmg')) && (t.burnT > 0 || t.poisT > 0)) mul *= 1 + k;      // a Witchfire Brand, an Ember Maul: on what already burns or festers
          if ((k = H.g('freshDmg')) && t.hp >= t.maxHp) mul *= 1 + k;      // an Ambusher's Harpoon: the first blow on a fresh enemy
          if ((k = H.g('cornered')) && src.hp < src.maxHp * 0.5) mul *= 1 + k;
          if ((k = H.g('wanted')) && t.wanted) mul *= 1 + k;                // a Bounty Board, an Avenger's Dagger: whoever struck a soldier down
          if ((k = H.g('grudge')) && src.grudge === t) mul *= 1 + k;       // a Grudge-Keeper's Tally: the last enemy that struck this soldier
          if ((k = H.g('ambush')) && t.target && t.target !== src && t.target.team === 0 && !t.target.dead) mul *= 1 + k;      // a Highwayman's Map, a Stalker's Cloak: an enemy busy with another soldier
          if ((k = H.g('pack'))) { const n = this.onTarget(src, t); if (n) mul *= 1 + k * Math.min(4, n); }      // Totem of the Pack: the others on the same enemy
          if ((k = H.g('ramp')) && this.combat) mul *= 1 + k * Math.min(8, Math.floor(this.combatT / 4));      // a Miser's Strongbox: the longer the battle, the harder
          if ((k = H.g('focus')) && o && (o.melee || o.proj)) {             // a Mercenary Contract: blow after blow on the same enemy
            // (a sweep's other victims neither build the run nor break it: they kept a cleaver's at nothing before 2026-12-20)
            if (src.focusE === t) { if (src.focusN < 5) src.focusN++; } else if (src.target === t || !src.focusE || src.focusE.dead) { src.focusE = t; src.focusN = 0; }
            if (src.focusE === t) mul *= 1 + k * src.focusN;
          }
        }
        let beat = false;
        if (src.team === 0 && o && (o.melee || o.proj) && !o.crit && this.host.g('cadence')) { src.atkN++; if (src.atkN >= 4) { src.atkN = 0; beat = true; } }      // a Drill Whistle: every 4th attack
        if (o && o.crit) crit = true;
        else if (o && (o.melee || o.proj) && (beat || (src.crit > 0 && rand() < src.crit))) { crit = true; mul *= 2 + (src.team === 0 ? this.host.g('critDmg') : 0); }
        else if (spell && rand() < this.host.g('spellCrit')) { crit = true; mul *= 2 + this.host.g('critDmg'); }      // a Seer's Lens, a Codex of Omens: spells' own critical chance (attack crit never reaches them)
        amt *= mul;
      }
      let taken = t.taken;
      if (t.vulnT > 0) taken *= t.vulnF;
      if (t.brandT > 0) taken *= t.brandF;      // a Witch's Brand: a layer of its own, on top of any mark
      if (t.guardT > 0) taken *= t.guardF;
      if (t.def.pavise && o && (o.proj || o.bolt)) taken *= 1 - t.def.pavise;      // an Arbalester behind the pavise: shots do less
      if (t.team === 0) taken *= this.bTaken;
      if (dtype === 'phys') {
        let ar = t.armor + t.aArmor;
        if (o && o.apierce) ar *= 1 - o.apierce;
        if (src && src.team === 0) { const k = this.host.g('pierce'); if (k) ar *= 1 - k; }
        if (ar > 0) taken *= 100 / (100 + ar); else if (ar < 0) taken *= 1 - ar / 100;
      } else if (dtype !== 'pure' && t.ward > 0) taken *= 100 / (100 + t.ward);
      if (t.team === 0 && src && src.team === 1) { if (!this.joined) this.joined = true; if (this.kind !== 'dot') t.grudge = src; }
      amt *= taken;
      if (amt < 0.5) amt = 0.5;
      const dealt = amt, room = t.hp;
      if (amt > 0) {
        t.hp -= amt; t.flash = 0.12;
        if (t.team === 0 && !t.summon) {
          let sr = CFG.SCAR_RATE * t.scarRate;
          if (src && src.rot > 1) sr *= src.rot;
          t.scar = Math.min(CFG.SCAR_CAP, t.scar + amt * sr / t.baseMaxHp);
          t.maxHp = t.baseMaxHp * (1 - t.scar);
        }
      }
      const mk = o && o.thorn || (!src && this.kind !== 'dot') ? 'oth' : this.kind;      // (no one's: an item, or the land itself)
      if (t.team === 1) { if (!src || src.team === 0) this.mAdd(src, Math.min(dealt, room), mk); }
      else if ((!t.summon || t.called) && amt > 0) this.mTaken(t, Math.min(dealt, room), mk);      // (a killing blow counts for the health that was left, as it does for whoever dealt it)
      if (src && !src.dead && o && !o.thorn) {
        if (o.melee || o.proj) {
          let ls = src.ls;
          if (src.team === 0 && this.lastStand) ls += 0.15;
          if (src.team === 0 && src.hp < src.maxHp * 0.5) ls += this.host.g('bloodlust');
          const cls = crit && src.team === 0 ? this.host.g('critLs') : 0;        // a Bloodletter's Chalice: a critical hit heals a share of itself, ranged or not
          if ((ls > 0 || cls > 0) && amt > 0 && !src.def.noHeal) { const h0 = src.hp; src.hp = Math.min(src.maxHp, src.hp + amt * (ls * (o.melee ? 1 : 0.5) + cls) * this.healMul(src)); if (src.team === 0 && src.hp > h0) this.mHeal(src, src.hp - h0, 'atk'); }      // always Life steal in the metrics, an ability's strike too (user, 2026-12-21)
          if (o.melee && t.thorns > 0) this.damage(t, src, dealt * t.thorns, 'phys', { thorn: true });
          // a Whirring Cogwheel: each attack landed on the soldier's own target winds its abilities on
          if (src.team === 0 && this.kind !== 'abil' && t === src.target && src.abT && src.abT.length) { const k = this.host.g('cogwheel'); if (k) for (let i = 0; i < src.abT.length; i++) if (src.abT[i] > 0) src.abT[i] = Math.max(0, src.abT[i] - k); }
          if (o.melee && t.chillT > 0 && !src.dead) this.slow(src, t.chillF, 2);      // a Frozen Aegis: whoever strikes it is slowed
          if (o.melee && t.venT > 0 && !src.dead) this.poison(src, t.venP, 3, t);      // an Elder Treant's Thornwall: whoever strikes it is poisoned
          const list = o.onHit || src.onHit;
          if (list && !t.dead) this.applyOnHit(src, t, list, o);
        }
      }
      if (spell && !t.dead) {
        const H = this.host; let k;
        if ((k = H.g('brand'))) { t.brandT = 3; t.brandF = 1 + k; }
        if ((k = H.g('spellBurn')) && amt > 0) this.burn(t, dealt * k / 3, 3, src);      // an Ember Script, an Ashen Codex: a share of the spell, burnt in over 3s
      }
      if (this.fxOn) this.emit({ t: 'hit', x: t.x, y: t.y - t.r, n: dealt, crit, team: t.team, big: dealt > t.maxHp * 0.18, phys: dtype === 'phys', melee: !!(o && o.melee), w: src ? src.def.shape : null, arm: t.armor >= 30, blk: t.guardT > 0, gc: G.goreOf ? G.goreOf(t.def.tags) : null, sx: src ? t.x - src.x : 0, sy: src ? t.y - src.y : 0 });
      if (t.hp <= 0) {
        if (this.fxOn) {                              // for the body: thrown away from the blow, harder for a heavy one
          const bl = this.blastAt, ox = bl ? bl.x : src ? src.x : t.x, oy = bl ? bl.y : src ? src.y : t.y - 1;
          const dx = t.x - ox, dy = t.y - oy, d = Math.sqrt(dx * dx + dy * dy) || 1;
          t.kb = { x: dx / d, y: dy / d, f: Math.min(1, dealt / t.maxHp) * (bl ? 1.7 : o && o.melee ? 1 : 0.4) + (bl ? 0.5 : o && o.melee ? 0.25 : 0.08) };
        }
        this.kill(t, src);
      } else {
        if (t.team === 0) {
          if (!t.summon && !t.nearDeath && t.hp < t.maxHp * 0.15) { t.nearDeath = true; this.emit({ t: 'status', x: t.x, y: t.y, r: t.r, k: 'peril' }); }
          if (!t.windUsed && t.hp < t.maxHp / 3 && (!t.summon || t.called) && this.host.g('secondWind')) { t.windUsed = true; this.emit({ t: 'cast', x: t.x, y: t.y, r: t.r, k: 'warcry', team: 0 }); }      // a Charm of Second Wind: its first breath in a battle (the speed itself: asEff)
        }
        if (t.def.enrage && !t.enraged && t.hp < t.maxHp * t.def.enrage.at) {      // a soldier's too (the Cinder Primordial's, which never came before 2026-12-22)
          t.enraged = true; this.emit({ t: 'enrage', x: t.x, y: t.y, r: t.r });
        }
      }
      return dealt;
    }

    applyOnHit(src, t, list, o) {
      for (let i = 0; i < list.length; i++) {
        const h = list[i];
        if (h.slow) this.slow(t, h.slow[0], h.slow[1]);
        if (h.stun && rand() < h.stun[0]) this.stun(t, h.stun[1], src);
        if (h.burn) this.burn(t, h.burn[0] * src.ap, h.burn[1], src);
        if (h.poison) this.poison(t, h.poison[0] * src.ap, h.poison[1], src);
        if (h.burnPct) this.burn(t, src.dmg * h.burnPct[0] / h.burnPct[1], h.burnPct[1], src);      // a share of attack damage, over so long (Pitch Arrows)
        if (h.poisonPct) this.poison(t, src.dmg * h.poisonPct[0] / h.poisonPct[1], h.poisonPct[1], src);      // a share of attack damage, over so long (the Thorned Banner)
        if (h.knock && o.melee) { const dx = t.x - src.x, dy = t.y - src.y, d = Math.sqrt(dx * dx + dy * dy) || 1; this.knock(t, dx / d, dy / d, h.knock, src); }
        if (h.afflict && t.team === 0 && rand() < h.afflict[1]) this.afflict(t, h.afflict[0]);
        if (h.vuln) this.vuln(t, h.vuln[0], h.vuln[1]);
        if (h.weak) this.weak(t, h.weak[0], h.weak[1]);
      }
    }

    kill(t, src, expire) {
      if (t.dead) return;
      if (!expire) {
        if (t.def.rebirth && !t.rebirthUsed) {
          t.rebirthUsed = true; t.hp = Math.min(t.maxHp, t.maxHp * 0.6 * this.healMul(t)); this.mGain(t, t, 0, 'abil'); this.cleanse(t);
          this.asAbil(() => this.blast(t, t.side, t.x, t.y, t.def.rebirth.r, t.def.rebirth.dmg * t.ap, 'magic', { burn: [8, 3], knock: 275, kind: 'fire' }));
          this.emit({ t: 'revive', x: t.x, y: t.y, r: t.r });
          return;
        }
        if (t.team === 0 && !t.summon) {
          const al = this.teams[0];
          for (let i = 0; i < al.length; i++) {
            const p = al[i];
            if (p.def.resurrect && !p.resUsed && !p.dead && p !== t && p.team === 0) {
              p.resUsed = true; t.hp = Math.min(t.maxHp, t.maxHp * 0.4 * this.healMul(t)); this.mGain(p, t, 0, 'abil'); this.cleanse(t); this.guard(t, 0.5, 5);
              this.emit({ t: 'revive', x: t.x, y: t.y, r: t.r }); this.emit({ t: 'beam', x: p.x, y: p.y, x2: t.x, y2: t.y, c: '#fff6c0' });
              return;
            }
          }
          if (this.host.tryPhoenix(t)) { t.hp = t.maxHp * 0.4; this.mGain(null, t, 0); this.cleanse(t); this.emit({ t: 'revive', x: t.x, y: t.y, r: t.r }); return; }
          if (t.scar < CFG.DOWN_SCAR) { this.knockDown(t, src); return; }
        }
      }
      t.dead = true; t.hp = 0; t.charge = null;
      if (t.wave) this.waveCheck.push(t.wave);
      if (t.called) { this.emit({ t: 'depart', x: t.x, y: t.y, r: t.r, tier: t.def.tier, fell: !expire, u: t }); return; }      // a summons goes back where it came from, fallen or not
      if (t.team === 1) this.lastFell = { x: t.x, wy: t.y - this.scroll, r: t.r };
      if (t.loot) this.host.dropLoot(t);      // what it carried, however it went
      if (expire) { this.emit({ t: 'poof', x: t.x, y: t.y, r: t.r, c: '#aaa' }); if (t.wave) t.wave.alive--; return; }
      const d = t.def;
      if (t.team === 1) {
        const od = d.onDeath;
        if (od) {
          if (od.split) for (let i = 0; i < od.split.n; i++) {
            const a = rand() * 6.283;
            this.spawnEnemy(od.split.type, t.x + Math.cos(a) * t.r * 0.6, t.y + Math.sin(a) * t.r * 0.6, { hpMul: (t.champ ? t.hpMul / G.champOf(t.def).hp : t.hpMul) / G.FOE.hp, dmgMul: (t.champ ? t.dmgMul / G.champOf(t.def).dmg : t.dmgMul) / G.FOE.dmg, wave: t.wave, summon: true });
          }
          if (od.explode) this.asAbil(() => this.blast(t, t.side, t.x, t.y, od.explode.r, od.explode.dmg * t.ap, od.explode.dtype || 'magic', { burn: od.explode.burn, knock: 200, kind: 'fire' }));
          if (od.buff) { const al = this.alliesNear(t.side, t.x, t.y, od.buff.r); for (const v of al) { this.haste(v, od.buff.haste, od.buff.dur); this.might(v, od.buff.might, od.buff.dur); } }
        }
        if (t.wave) t.wave.alive--;
        if (!t.summon) this.host.onEnemyKilled(t, src);
      } else if (!t.summon) { this.fell(); this.markWanted(src); this.host.onUnitLost(t, src); }
      if (src && src.team === 0 && !src.dead && t.team === 1) { src.kills++; this.host.onKill(src, t); }
      if (src && src.def.burst && !src.dead && src.team !== t.team && !this.bursting) {      // Midas Touch: what it slays bursts into gold (what that kills does not)
        const b = src.def.burst; this.bursting = true;
        this.asAbil(() => this.blast(src, src.side, t.x, t.y, b.r, src.dmg * b.mul, 'phys', { kind: 'gold' }));
        this.bursting = false;
      }
      this.emit({ t: 'death', x: t.x, y: t.y, r: t.r, team: t.team, c: d.color, boss: !!d.boss, tags: d.tags, s: d.shape, u: t, kb: t.kb || null });
    }

    // Struck down but not killed: out of this battle, back on their feet (scarred and injured) once it is won.
    knockDown(t, src) {
      t.dead = true; t.down = true; t.hp = 0; t.charge = null; t.leap = null; t.target = null; t.h = 0;
      if (t.team === 0 && !t.summon) { this.fell(); this.markWanted(src); }
      t.kx = 0; t.ky = 0; t.guardT = 0;
      this.cleanse(t);
      t.scar = Math.min(CFG.SCAR_CAP, t.scar + CFG.DOWN_ADD * t.scarRate);
      t.maxHp = t.baseMaxHp * (1 - t.scar);
      this.downed.push(t);
      this.emit({ t: 'down', x: t.x, y: t.y, r: t.r, c: t.def.color });
      if (this.host.onUnitDown) this.host.onUnitDown(t, src);
    }
    reviveDowned(hpFrac, clean) {
      const list = this.downed;
      if (!list.length) return;
      this.downed = [];
      for (const u of list) {
        if (!u.down) continue;
        u.dead = false; u.down = false; u.stun = 0; u.target = null; u.idleT = 0; u.riseT = 1.5;      // getting up: comrades standing on the spot are eased aside, not shoved
        this.recalc(u);
        u.hp = Math.max(1, Math.min(u.maxHp, (hpFrac ? u.baseMaxHp * hpFrac : u.maxHp * CFG.DOWN_HP) * this.healMul(u)));      // Smelling Salts count health before scars
        if (this.units.indexOf(u) < 0) this.units.push(u);
        this.emit({ t: 'revive', x: u.x, y: u.y, r: u.r });
        if (this.host.onUnitUp) this.host.onUnitUp(u, clean);
      }
    }

    // area damage + effects against everything hostile to `side`
    blast(src, side, x, y, r, dmg, dtype, fx) {
      const q = [];
      this.grid.query(x, y, r + CFG.MAXR, q);
      let n = 0;
      this.blastAt = { x, y };
      for (let i = 0; i < q.length; i++) {
        const e = q[i];
        if (e.dead || e.side === side || e.leap) continue;
        if (src && e.team === src.team) continue;
        const dx = e.x - x, dy = e.y - y, d = Math.sqrt(dx * dx + dy * dy);
        if (d > r + e.r) continue;
        n++;
        if (dmg > 0) this.damage(src, e, dmg, dtype, fx && fx.atk ? fx.atk : null);
        if (e.dead || !fx) continue;
        if (fx.burn) this.burn(e, fx.burn[0] * (src ? src.ap : 1), fx.burn[1], src);
        if (fx.poison) this.poison(e, fx.poison[0] * (src ? src.ap : 1), fx.poison[1], src);
        if (fx.slow) this.slow(e, fx.slow[0], fx.slow[1]);
        if (fx.stun) this.stun(e, fx.stun, src);
        if (fx.root) this.root(e, fx.root, src);
        if (fx.fear) this.fear(e, fx.fear, src);
        if (fx.silence) this.silence(e, fx.silence);
        if (fx.vuln) this.vuln(e, fx.vuln[0], fx.vuln[1]);
        if (fx.weak) this.weak(e, 1 - fx.weak[0], fx.weak[1]);      // [share less damage dealt, seconds]
        if (fx.knock) { const dd = d || 1; this.knock(e, dx / dd, dy / dd, fx.knock * (1 - 0.5 * Math.min(1, d / (r + e.r))), src); }
        if (fx.pull && d > 18) this.knock(e, -dx / d, -dy / d, fx.pull * Math.pow(e.mass, 0.75) * Math.min(1, d / 90), null);      // eases off over the last body-width
      }
      if (this.fxOn && !(fx && fx.quiet)) this.emit({ t: 'boom', x, y, r, k: (fx && fx.kind) || 'blast' });
      this.blastAt = null;
      return n;
    }

    // ------------------------------------------------------------------ attacks & projectiles
    attack(u, t) {
      const d = u.def;
      u.atkT = d.cd; u.anim = 0.34;
      if (u.again) u.again = false;
      else if (u.team === 0) { const k = this.host.g('twice'); if (k && rand() < k) { u.atkT = Math.min(d.cd, 0.14); u.again = true; } }      // a Jackal's Grin, a Twin-Headed Flail: strikes twice
      u.face = Math.atan2(t.y - u.y, t.x - u.x);
      if (d.proj) this.fire(u, t, d.proj, u.dmg, null);
      else if (d.nth) this.nthBlow(u, t, d.nth);
      else this.melee(u, t, 1, null);
    }
    // a Mountain Goat's Headbutt, a Woodcutter's Fell: every so many blows, one that does more (a blow that is dodged does not count)
    nthBlow(u, t, h) {
      const big = u.nthN >= h.n - 1, got = this.melee(u, t, big && h.mul ? h.mul : 1, null);
      if (!(got > 0)) return;
      if (!big) { u.nthN++; return; }
      u.nthN = 0;
      if (this.fxOn) this.emit({ t: 'heavy', x: t.x, y: t.y, r: t.r });
      if (t.dead) return;
      if (h.stun) this.stun(t, h.stun, u);
      if (h.knock) { const dx = t.x - u.x, dy = t.y - u.y, dd = Math.sqrt(dx * dx + dy * dy) || 1; this.knock(t, dx / dd, dy / dd, h.knock, u); }
    }
    melee(u, t, mul, o) {
      if (u.team !== t.team) this.joined = true;
      const dg = t.dodge + (t.team === 0 ? this.bDodge : 0);
      if (dg > 0 && rand() < dg) { this.emit({ t: 'miss', x: t.x, y: t.y - t.r }); return 0; }
      const d = u.def, dmg = u.dmg * mul;
      let total = 0;
      if (d.cleave) {
        const list = this.enemiesNear(u.side, t.x, t.y, d.cleave * (1 + (u.m.aoe || 0)));
        for (let i = 0; i < list.length; i++) total += this.damage(u, list[i], list[i] === t ? dmg : dmg * 0.7, d.dtype, { melee: true, apierce: d.mpierce });
        if (list.indexOf(t) < 0) total += this.damage(u, t, dmg, d.dtype, { melee: true, apierce: d.mpierce });
        this.emit({ t: 'swing', x: t.x, y: t.y, r: d.cleave, team: u.team });
      } else total = this.damage(u, t, dmg, d.dtype, { melee: true, apierce: d.mpierce });
      if (d.flit && !u.dead && !t.dead && !u.leap && !(o && o.rip) && u.root <= 0) this.flit(u, t);      // the Hollow Wind: through its target and out the other side
      if (!(o && o.rip) && t.def.riposte && !t.dead && t.stun <= 0 && !u.dead && rand() < t.def.riposte) {
        const dx = u.x - t.x, dy = u.y - t.y;
        if (dx * dx + dy * dy < (u.r + t.r + 21) * (u.r + t.r + 21)) { t.anim = 0.2; this.melee(t, u, 1, { rip: true }); }
      }
      return total;
    }
    fire(u, t, pd, dmg, o) {
      const p = {
        kind: pd.kind, x: u.x, y: u.y, side: u.side, src: u, dmg, dtype: u.def.dtype, r: pd.r || 4, pierce: pd.pierce || 0, apierce: pd.apierce || 0,
        knock: pd.knock || 0, life: 2, hit: null, target: t, onHit: u.onHit, arc: !!(o && o.arc), crit: !!(o && o.crit), silence: (o && o.silence) || 0, afflict: (o && o.afflict) || null,
        root: (o && o.root) || 0, slow: (o && o.slow) || null, stun: (o && o.stun) || 0, spell: !!(o && o.spell), weak: (o && o.weak) || null,
        lob: false, vx: 0, vy: 0, speed: pd.speed, h: 0, burn: pd.burn || null, poison: pd.poison || null, splash: pd.lob ? 0 : (pd.aoe || 0) * (1 + (u.m.aoe || 0)),
      };
      const dx = t.x - u.x, dy = t.y - u.y, d = Math.sqrt(dx * dx + dy * dy) || 1;
      if (pd.lob) {
        p.lob = true; p.sx = u.x; p.sy = u.y;
        p.tx = t.x + (rand() - 0.5) * 14; p.ty = t.y + (rand() - 0.5) * 14;
        p.T = Math.max(0.35, d / pd.speed); p.tt = 0; p.aoe = pd.aoe * (1 + (u.m.aoe || 0)); p.arcH = Math.min(110, 26 + d * 0.28);
      } else {
        p.vx = dx / d * pd.speed; p.vy = dy / d * pd.speed;
        const o0 = Math.min(u.r * 0.7, d * 0.5); p.x += dx / d * o0; p.y += dy / d * o0;      // loosed from the shooter's edge, not its middle
        p.life = p.pierce > 2 ? (u.range + 140) / pd.speed : d / pd.speed + 0.5;
      }
      if (u.def.swoop) { u.swX = t.x; u.swY = t.y; }      // (where the Crow is seen to fly to: render.js)
      p.mk = this.kind; p.sp = this.spellC; this.projs.push(p);
      if (this.fxOn) this.emit({ t: 'shoot', x: u.x, y: u.y, k: pd.kind });
      return p;
    }
    // generic lobbed payload (abilities): spec {kind,speed,aoe,dmg,dtype,burn,slow,stun,knock,poison,zone}
    lob(u, tx, ty, spec) {
      const dx = tx - u.x, dy = ty - u.y, d = Math.sqrt(dx * dx + dy * dy) || 1;
      const p = {
        kind: spec.kind, x: u.x, y: u.y, side: u.side, src: u, dmg: spec.dmg || 0, dtype: spec.dtype || 'magic', r: 5, lob: true, sx: u.x, sy: u.y, tx, ty,
        T: Math.max(0.35, d / (spec.speed || 340)), tt: 0, aoe: (spec.aoe || 0) * (1 + (u.m.aoe || 0)), arcH: Math.min(120, 30 + d * 0.3), h: 0,
        spec, knock: spec.knock || 0, onHit: null,
      };
      p.mk = this.kind; p.sp = this.spellC; this.projs.push(p);
      if (this.fxOn) this.emit({ t: 'shoot', x: u.x, y: u.y, k: spec.kind });
      return p;
    }
    land(p) {
      this.kind = p.mk || 'atk'; this.spellC = !!p.sp;
      const sp = p.spec;
      if (p.aoe > 0) this.blast(p.src, p.side, p.tx, p.ty, p.aoe, p.dmg, p.dtype, sp ? sp : { knock: p.knock, kind: p.kind, burn: p.burn, poison: p.poison,
        atk: p.src && p.src.team === 0 ? { proj: true, onHit: p.onHit } : null });      // a soldier's lobbed attack is an attack like any other: it can crit, leech and carry what relics put on attacks (2026-12-20)
    }
    projHit(p, e) {
      this.kind = p.mk || 'atk'; this.spellC = !!p.sp;
      const dg = e.dodge + (e.team === 0 ? this.bDodge : 0);
      if (dg > 0 && !p.arc && rand() < dg * 0.6) { this.emit({ t: 'miss', x: e.x, y: e.y - e.r }); return; }
      // a spell that flies as a bolt (Arcane Missiles, a hex) is still a spell: no life steal, no critical hit, nothing that
      // rides on attacks (user, 2026-12-22: the Hedge Mage's missiles leeched and crit as shots before)
      this.damage(p.src, e, p.dmg, p.dtype, p.spell ? { bolt: true, apierce: p.apierce } : { proj: true, apierce: p.apierce, onHit: p.onHit, crit: p.crit });
      if (p.splash > 0) {                                   // a bolt that bursts: those beside the victim take half
        const near = this.enemiesNear(p.side, e.x, e.y, p.splash);
        for (let i = 0; i < near.length; i++) if (near[i] !== e) this.damage(p.src, near[i], p.dmg * 0.5, p.dtype, null);
        this.emit({ t: 'ring', x: e.x, y: e.y, r: p.splash, c: '#c9f', q: 1 });
      }
      if (e.dead) return;
      if (p.knock) { const s = Math.sqrt(p.vx * p.vx + p.vy * p.vy) || 1; this.knock(e, p.vx / s, p.vy / s, p.knock, p.src); }
      if (p.silence) this.silence(e, p.silence);
      if (p.root) { this.root(e, p.root, p.src); this.emit({ t: 'status', x: e.x, y: e.y, r: e.r, k: 'pin' }); }
      if (p.slow) this.slow(e, p.slow[0], p.slow[1]);
      if (p.stun) this.stun(e, p.stun, p.src);
      if (p.weak) this.weak(e, 1 - p.weak[0], p.weak[1]);
      if (p.afflict && rand() < p.afflict[1]) this.afflict(e, p.afflict[0]);
    }
    updateProjs(dt) {
      const ps = this.projs, q = this.q;
      for (let i = ps.length - 1; i >= 0; i--) {
        const p = ps[i];
        let done = false;
        if (p.wait > 0) { p.wait -= dt; continue; }      // (one of a barrage, not loosed yet)
        if (p.lob) {
          p.tt += dt;
          const f = p.tt / p.T;
          if (f >= 1) { p.x = p.tx; p.y = p.ty; this.land(p); done = true; }
          else { p.x = p.sx + (p.tx - p.sx) * f; p.y = p.sy + (p.ty - p.sy) * f; p.h = Math.sin(Math.PI * f) * p.arcH; }
        } else if (p.arc) {
          const t = p.target;
          if (!t || t.dead) done = true;
          else {
            const dx = t.x - p.x, dy = t.y - p.y, d = Math.sqrt(dx * dx + dy * dy) || 1, step = p.speed * dt;
            if (d <= step + t.r) { this.projHit(p, t); done = true; }
            else { p.vx = dx / d * p.speed; p.vy = dy / d * p.speed; p.x += p.vx * dt; p.y += p.vy * dt; }
          }
        } else {
          const t = p.target;
          if (t && !t.dead && p.pierce < 3) {       // gentle homing so volleys mostly connect
            const dx = t.x - p.x, dy = t.y - p.y, d = Math.sqrt(dx * dx + dy * dy) || 1;
            const k = Math.min(1, 5 * dt);
            p.vx += (dx / d * p.speed - p.vx) * k; p.vy += (dy / d * p.speed - p.vy) * k;
            const s = Math.sqrt(p.vx * p.vx + p.vy * p.vy) || 1; p.vx = p.vx / s * p.speed; p.vy = p.vy / s * p.speed;
          }
          p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt;
          if (p.life <= 0) done = true;
          else {
            this.grid.query(p.x, p.y, p.r + CFG.MAXR, q);
            for (let k = 0; k < q.length; k++) {
              const e = q[k];
              if (e.dead || e.side === p.side || e.leap || e.invisT > 0) continue;
              if (p.src && e.team === p.src.team) continue;
              if (p.hit && p.hit.indexOf(e.id) >= 0) continue;
              const dx = e.x - p.x, dy = e.y - p.y, rr = e.r + p.r;
              if (dx * dx + dy * dy <= rr * rr) {
                this.projHit(p, e);
                if (p.pierce > 0) { p.pierce--; (p.hit || (p.hit = [])).push(e.id); p.dmg *= 0.85; p.target = null; }
                else { done = true; break; }
              }
            }
          }
        }
        if (done) { ps[i] = ps[ps.length - 1]; ps.pop(); }
      }
    }

    // ------------------------------------------------------------------ zones & beams
    // A zone is a telegraphed, one-time area effect: a ring on the ground for z.warn seconds, then a single burst.
    // Nothing lingers on the ground afterwards - what it does to those caught in it (burn, slow, poison...) rides on them.
    addZone(z) {
      z.t = 0; z.warn = z.warn > 0 ? z.warn : 0.05; z.w0 = z.warn; z.neutral = !!z.neutral; z.sp = this.spellC;
      this.zones.push(z);
      if (this.fxOn) this.emit({ t: 'zone', x: z.x, y: z.y, r: z.r, k: z.kind, n: z.neutral, w: z.warn });
      return z;
    }
    burstZone(z) {
      const b = z.burst || {};
      if (z.neutral) { this.neutralBurst(z, b); return; }
      this.spellC = !!z.sp;
      this.blast(z.src, z.side, z.x, z.y, z.r, b.dmg || 0, b.dtype || 'magic', b);
      if (b.heal || b.haste || b.might) {
        const al = this.alliesNear(z.side, z.x, z.y, z.r);
        for (let i = 0; i < al.length; i++) {
          const v = al[i];
          if (b.heal) this.heal(z.src, v, v.maxHp * b.heal);
          if (b.haste) this.haste(v, b.haste[0], b.haste[1]);
          if (b.might) this.might(v, b.might[0], b.might[1]);
        }
      }
    }
    updateZones(dt) {
      const zs = this.zones;
      for (let i = zs.length - 1; i >= 0; i--) {
        const z = zs[i];
        z.warn -= dt;
        if (z.warn > 0) continue;
        zs[i] = zs[zs.length - 1]; zs.pop();
        this.burstZone(z);
      }
      const bs = this.beams;
      for (let i = bs.length - 1; i >= 0; i--) {
        const b = bs[i];
        b.t += dt;
        if (!b.fired && b.t >= b.delay) {
          b.fired = true; this.spellC = !!b.sp;
          const ex = b.x + Math.cos(b.ang) * b.len, ey = b.y + Math.sin(b.ang) * b.len;
          const foes = this.teams[1 - b.side];
          for (let k = 0; k < foes.length; k++) {
            const e = foes[k];
            if (e.dead || e.leap) continue;
            if (segDist(e.x, e.y, b.x, b.y, ex, ey) <= b.width * 0.5 + e.r) {
              this.damage(b.src, e, b.dmg, 'magic', null);
              if (!e.dead) { if (b.slow) this.slow(e, b.slow[0], b.slow[1]); if (b.burn) this.burn(e, b.burn[0], b.burn[1], b.src); if (b.stun) this.stun(e, b.stun, b.src); if (b.knock) this.knock(e, Math.cos(b.ang), Math.sin(b.ang), b.knock, b.src); }
            }
          }
          if (b.heal > 0 && b.src && !b.src.dead) {      // an Aurora: the same ribbon of light mends the allies it crosses
            const al = this.teams[b.side];
            for (let k = 0; k < al.length; k++) { const v = al[k]; if (v.dead || v.leap || v.def.noHeal) continue; if (segDist(v.x, v.y, b.x, b.y, ex, ey) <= b.width * 0.5 + v.r) this.heal(b.src, v, b.heal); }
          }
          this.emit({ t: 'beamfire', x: b.x, y: b.y, x2: ex, y2: ey, w: b.width, k: b.kind });
        }
        if (b.t >= b.delay + 0.3) { bs[i] = bs[bs.length - 1]; bs.pop(); }
      }
    }
    // the land itself lashes out: hurts both sides alike (but the locals know where not to step)
    neutralBurst(z, b) {
      const q = [];
      this.grid.query(z.x, z.y, z.r + CFG.MAXR, q);
      for (let i = 0; i < q.length; i++) {
        const e = q[i];
        if (e.dead || e.leap || (e.flying && !b.air) || (z.native && e.team === 1)) continue;
        const dx = e.x - z.x, dy = e.y - z.y, d2 = dx * dx + dy * dy;
        if (d2 > (z.r + e.r) * (z.r + e.r)) continue;
        if (b.dmg || b.pct) this.damage(null, e, (b.dmg || 0) + (b.pct || 0) * e.maxHp, 'magic', null);      // part flat, part a share of the victim's health: the big are hit harder than the small
        if (e.dead) continue;
        if (b.burn) this.burn(e, b.burn[0] + (b.burn[2] || 0) * e.maxHp, b.burn[1], null);
        if (b.poison) this.poison(e, b.poison[0] + (b.poison[2] || 0) * e.maxHp, b.poison[1], null);
        if (b.slow) this.slow(e, b.slow[0], b.slow[1]);
        if (b.root) this.root(e, b.root, null);
        if (b.fear) this.fear(e, b.fear, null);
        if (b.stun) this.stun(e, b.stun, null);
        if (b.silence) this.silence(e, b.silence);
        if (b.pull && d2 > 324) { const d = Math.sqrt(d2); this.knock(e, -dx / d, -dy / d, b.pull * Math.pow(e.mass, 0.75) * Math.min(1, d / 90), null); }
      }
      this.emit({ t: 'boom', x: z.x, y: z.y, r: z.r, k: z.kind || 'fire' });
    }
    addBeam(b) { b.t = 0; b.fired = false; b.sp = this.spellC; this.beams.push(b); this.emit({ t: 'beamwarn', b }); }

    // ------------------------------------------------------------------ boons: squad-wide effects of battle items
    addBoon(id, dur) { if (!(this.boons[id] > dur)) this.boons[id] = dur; this.calcBoons(); }
    clearBoons() { this.boons = {}; this.calcBoons(); for (const u of this.units) u.tonicT = 0; }
    // a Mending Tonic: one soldier regenerates rate of their health a second, for dur seconds
    tonic(u, rate, dur, src) { if (u.tonicT > 0.5 && u.tonicR > rate) return;      // a weaker mending never replaces a stronger one
      if (rate > u.tonicR) u.tonicT = 0; u.tonicR = rate; u.tonicT = Math.max(u.tonicT || 0, dur); u.tonicS = src || null; }      // src: who gets the credit in the Metrics (none for the Mending Tonic)
    calcBoons() {
      let dmg = 0, taken = 1, as = 0, spd = 0, dodge = 0, regen = 0;
      for (const id in this.boons) {
        const b = G.CONSUMABLES[id].boon;
        if (!b) continue;
        if (b.dmg) dmg += b.dmg;
        if (b.taken) taken *= b.taken;
        if (b.as) as += b.as;
        if (b.speed) spd += b.speed;
        if (b.dodge) dodge += b.dodge;
        if (b.regen) regen += b.regen;
      }
      this.bDmg = dmg; this.bTaken = taken; this.bAs = as; this.bSpd = spd; this.bDodge = dodge; this.bRegen = regen;
    }
    tickBoons(dt) {
      let gone = false;
      for (const id in this.boons) { this.boons[id] -= dt; if (this.boons[id] <= 0) { delete this.boons[id]; gone = true; } }
      if (gone) this.calcBoons();
    }

    // ------------------------------------------------------------------ battle hooks
    onBattleStart() {
      this.mx.b = Sim.mzero(); this.cm.b = Sim.mzero();
      if (this.host.run) this.host.run.battleN = (this.host.run.battleN || 0) + 1;
      for (const u of this.units) if (u.mt) u.mt.b = Sim.mzero();
      this.fallenN = 0; this.lastStand = false; this.startN = 0;      // how many soldiers began this battle, and how many of them have fallen
      for (const u of this.units) if (u.team === 0 && !u.summon && !u.dead) this.startN++;
      const list = this.units.slice();
      for (const u of list) {
        if (u.dead) continue;
        u.idleT = 0;
        if (u.team !== 0) continue;
        u.resUsed = false; u.rebirthUsed = false; u.nearDeath = false; u.grudge = null; u.windUsed = false; u.again = false; u.abAgain = 0; u.enraged = false;
        if (u.avN) { u.avN = 0; this.recalc(u); }
      }
    }
    // an enemy that has struck a soldier down: a Bounty Board (or an Avenger's Dagger) puts a price on its head
    markWanted(src) {
      if (!src || src.team !== 1 || src.dead || src.wanted || !this.host.g('wanted')) return;
      src.wanted = true;
      if (this.fxOn) this.emit({ t: 'ring', x: src.x, y: src.y, r: src.r + 16, c: '#ff4a3a', q: 1 });
    }
    // how many other soldiers are attacking the same enemy (Totem of the Pack)
    onTarget(src, t) {
      const al = this.teams[0]; let n = 0;
      for (let i = 0; i < al.length; i++) { const v = al[i]; if (v !== src && v.target === t && v.team === 0 && !v.dead) n++; }
      return n;
    }

    asEff(u) {
      let a = u.asMul * (1 + u.aAs);
      if (u.hasteT > 0) a *= u.hasteF;
      if (u.def.frenzy) a *= 1 + u.def.frenzy * (1 - u.hp / u.maxHp);
      if (u.def.grit && u.hp < u.maxHp * 0.5) a *= 1 + u.def.grit;      // a War Badger's Grit
      if (u.team === 0) { a *= 1 + this.bAs; if (this.lastStand) a *= 1.25; if (u.wind) a *= 1 + this.host.g('secondWind'); }      // a Charm of Second Wind
      if (u.enraged) a *= u.def.enrage.as;
      return a;
    }

    // ------------------------------------------------------------------ AI
    think(u) {
      const mvd2 = (u.x - u.lx) * (u.x - u.lx) + (u.y - u.ly) * (u.y - u.ly);
      u.lx = u.x; u.ly = u.y;
      if (u.moving) {
        const exp = u.speed * 0.09;
        if (mvd2 < exp * exp) {
          // blocked: sidestep, wider each time; if hopelessly wedged, shoulder through the scenery
          u.stuckN++;
          if (u.sideT <= 0) u.sideDir = rand() < 0.5 ? -1 : 1;
          u.sideT = 0.55 + 0.2 * Math.min(4, u.stuckN);
          if (u.stuckN >= 5) { u.ghostT = 2.5; u.stuckN = 2; }
        } else if (u.stuckN > 0) u.stuckN--;
      } else u.stuckN = 0;
      const an = this.anchor;
      if (u.team === 1) {
        const dx = u.x - an.x, dy = u.y - an.y, d2 = dx * dx + dy * dy;
        if (d2 > 780 * 780) u.farT += 0.3; else u.farT = 0;
        if (d2 > 1800 * 1800 || u.farT > 45) { this.kill(u, null, true); return; }
      }
      if (u.tauntT > 0 && u.tauntBy && !u.tauntBy.dead && u.tauntBy.side !== u.side) { u.target = u.tauntBy; return; }
      const isP = u.team === 0 && !u.summon;
      if (isP) {
        const sp = this.slotPos(u, TMP); u.sx = sp.x; u.sy = sp.y;
        if (!this.combat) { u.target = null; u.idleT = 0; u.leashL = 1e9; u.abGoal = null; return; }
      }
      const d = u.def, pref = d.prefer, foes = this.teams[1 - u.side], mr = d.minRange ? d.minRange + 8 : 0;
      // While enemies are on the field nobody walks back to their post: every soldier presses toward the nearest
      // foe. What keeps the formation's shape is a leash from the post - short for guardians, longer for fighters,
      // and for marksmen just enough to bring a target into range. A soldier with nothing in reach has the leash
      // pay out, so a stand-off (archers plinking from afar) is always run down within a few seconds.
      let L = 1e9, L0 = 1e9, reach = 0;
      if (isP) {
        const role = d.role;
        if (u.range > 60) { L0 = 173; reach = u.range + u.r; }      // a marksman's shot reaches from its own edge
        else { L0 = role === 'tank' ? 147 : role === 'melee' ? 247 : this.joined ? 1e9 : 247; reach = (d.reach || 0) + u.r; }
        L = L0 < 1e8 ? L0 + Math.max(0, u.idleT - 0.9) * 126 : L0;      // a third more than when the posts were closer together
        u.leashL = L;
      } else if (u.summon && u.team === 0) u.leashL = 1e9;
      const cur = u.target;
      let best = null, bs = 1e12, bestIn = false;
      for (let i = 0; i < foes.length; i++) {
        const e = foes[i];
        if (e.dead || e.invisT > 0 || e.leap || !e.inF) continue;
        const dx = e.x - u.x, dy = e.y - u.y;
        let s = Math.sqrt(dx * dx + dy * dy) - e.r, inBase = true;
        if (L < 1e8) {
          const px = e.x - u.sx, py = e.y - u.sy, sd = Math.sqrt(px * px + py * py) - e.r - reach;
          inBase = sd <= L0;
          if (sd > L) s += 260 + (sd - L);                  // out of reach for now: anything reachable comes first
        }
        if (pref === 'back') { if (BACK[e.def.role]) s -= 220; }
        else if (pref === 'weak') s += (e.hp / e.maxHp) * 180;
        else if (pref === 'busy') { if (e.target && e.target !== u && !e.target.dead) s -= 90; }
        if (e === cur) s -= 45;
        if (mr && dx * dx + dy * dy < mr * mr) s += 900;      // a siege engine cannot fire at a foe this close: any it can hit comes first (user, 2026-12-20)
        if (s < bs) { bs = s; best = e; bestIn = inBase; }
      }
      u.target = best;
      if (isP || (u.called)) {
        if (!best || bestIn) u.idleT = 0; else u.idleT += 0.3;
        // a skill that is ready comes before another plain blow: whoever is out of its reach walks into it
        const ab = d.abils;
        u.abGoal = ab.length && u.abT[0] <= 0.4 && u.silT <= 0 ? this.abilGoal(u, ab[0]) : null;
      }
      if (best && u.grp && !u.grp.rel && bs < 330) u.grp.rel = true;
    }

    // Where a soldier has to stand to use a skill that is ready: near the comrade who needs the healing, or within
    // reach of the enemy. Null when it is in reach already (or the skill is one that needs no walking).
    abilGoal(u, a) {
      const id = a.id, hl = AB_HEAL[id];
      let g = null, need = 0;
      if (hl) {
        let bs = 1e9;
        const al = this.teams[u.side];
        for (let i = 0; i < al.length; i++) {
          const v = al[i];
          if (v === u || v.dead || v.leap || (v.summon && !v.called) || v.def.noHeal) continue;
          const f = v.hp / v.maxHp;
          if (f >= hl) continue;
          const dx = v.x - u.x, dy = v.y - u.y, sc = f + Math.sqrt(dx * dx + dy * dy) * 0.0006;
          if (sc < bs) { bs = sc; g = v; }
        }
        need = (a.range || a.r * (1 + (u.m.aoe || 0))) * 0.85;
      } else if (u.range > 60 && AB_FOE[id]) {
        g = u.target;
        if (!g || g.dead || !g.inF || g.invisT > 0) g = this.nearestEnemy(u, 2000);
        if (g) need = (a.range || u.range) + g.r - 12;
      } else if (u.range > 60 && AB_RALLY[id]) {
        let bd = 1e12;
        const al = this.teams[u.side];
        for (let i = 0; i < al.length; i++) {
          const v = al[i];
          if (v === u || v.dead || (v.summon && !v.called) || !v.target || v.range > 60) continue;
          const dx = v.x - u.x, dy = v.y - u.y, d2 = dx * dx + dy * dy;
          if (d2 < bd) { bd = d2; g = v; }
        }
        need = a.r * 0.6;
      }
      if (!g) return null;
      const dx = g.x - u.x, dy = g.y - u.y;
      if (dx * dx + dy * dy <= need * need) return null;
      u.abNeed = need;
      return g;
    }

    act(u, dt) {
      const an = this.anchor;
      const isP = u.team === 0;
      let spd = u.speed;
      if (u.slowT > 0) spd *= u.slowF;
      if (u.team === 0) spd *= 1 + this.bSpd;
      else { if (u.grp && !u.grp.rel && u.grp.spd < spd) spd = u.grp.spd; if (u.farT > 4) spd *= 1.8; if (u.hurry > 0) { u.hurry -= spd * 2 * dt; spd *= 3; } }      // (hurry: the extra road the player's zoom set it down on)
      let t = u.target;
      if (t && (t.dead || t.invisT > 0)) { t = u.target = null; }
      let mvx = 0, mvy = 0;
      if (u.fearT > 0) {
        const e = this.nearestEnemy(u, 420);
        if (e) { const dx = u.x - e.x, dy = u.y - e.y, d = Math.sqrt(dx * dx + dy * dy) || 1; mvx = dx / d * spd; mvy = dy / d * spd; }
      } else if (t) {
        let dx = t.x - u.x, dy = t.y - u.y, d = Math.sqrt(dx * dx + dy * dy) || 0.01;
        const ad = u.range > 0 ? u.range + u.r + t.r : u.r + t.r + u.def.reach;
        if (d <= ad && u.inF) {                           // nobody strikes from beyond the edge of the field
          u.face = Math.atan2(dy, dx);
          if (u.def.suicide) { this.detonate(u); return; }
          const close = u.def.minRange && d < u.def.minRange;
          if (u.atkT <= 0 && u.def.dmg > 0 && !close) this.attack(u, t);
          else if (close && u.root <= 0) {      // too close to fire: back off (still facing it) until it can (user, 2026-12-20)
            const want = u.def.minRange - d + 10;
            let gx = u.x - dx / d * want, gy = u.y - dy / d * want;
            if (isP && !u.summon) {                            // no farther from its post than its leash, and never off the field
              const sdx = gx - u.sx, sdy = gy - u.sy, sd = Math.sqrt(sdx * sdx + sdy * sdy), lim = Math.max(u.leashL < 1e8 ? u.leashL : 220, 120);
              if (sd > lim) { gx = u.sx + sdx / sd * lim; gy = u.sy + sdy / sd * lim; }
            }
            gx = Math.max(u.r + 12, Math.min(CFG.W - u.r - 12, gx));
            // (pinned at the end of its leash it stands its ground rather than circle)
            const bx = gx - u.x, by = gy - u.y, bd = Math.sqrt(bx * bx + by * by), gain = Math.hypot(t.x - gx, t.y - gy) - d;
            if (bd > 3 && gain > 6) { const step = Math.min(spd * 0.85, bd / dt); mvx = bx / bd * step; mvy = by / bd * step; }
          }
        } else if (u.root <= 0) {
          if (isP && !u.summon && u.leashL < 1e8) {       // press toward the enemy, as far as the leash allows
            const want = Math.max(0, d - ad + 6);
            let gx = u.x + dx / d * want, gy = u.y + dy / d * want;
            const sdx = gx - u.sx, sdy = gy - u.sy, sd = Math.sqrt(sdx * sdx + sdy * sdy);
            if (sd > u.leashL) { gx = u.sx + sdx / sd * u.leashL; gy = u.sy + sdy / sd * u.leashL; }
            const vt = (this.fTop == null ? this.viewTop() : this.fTop) + u.r + 34; if (gy < vt) gy = vt;      // never out of the player's sight, bars and all
            dx = gx - u.x; dy = gy - u.y; d = Math.sqrt(dx * dx + dy * dy);
          }
          if (d > 3) {
            const step = Math.min(spd, d / dt);
            mvx = dx / d * step; mvy = dy / d * step;
            if (u.sideT > 0) { u.sideT -= dt; const a = (1.15 + 0.15 * Math.min(3, u.stuckN)) * u.sideDir, c = Math.cos(a), s = Math.sin(a); const rx = mvx * c - mvy * s; mvy = mvx * s + mvy * c; mvx = rx; }
          }
        }
      } else if (isP && !u.summon) {
        // The fighting is over: back to your post, and then stay exactly on it. The post does not move (the ground
        // does), so a column at rest on its posts marches without a tremor.
        if (!this.combat) {
          const dx = u.sx - u.x, dy = u.sy - u.y, d = Math.sqrt(dx * dx + dy * dy);
          if (d > 0.01) {
            const step = Math.min(Math.max(spd, 64) * (d > 26 ? 1.7 : 1.15), d / dt);
            mvx = dx / d * step; mvy = dy / d * step;
            if (u.sideT > 0 && d > 22) { u.sideT -= dt; const a = 1.15 * u.sideDir, c = Math.cos(a), s = Math.sin(a); const rx = mvx * c - mvy * s; mvy = mvx * s + mvy * c; mvx = rx; }
          }
        }
      } else if (u.called) {
        // a summons with no foe in sight waits where it was called up
        const dx = u.hx - u.x, dy = u.hy - u.y, d = Math.sqrt(dx * dx + dy * dy);
        if (d > 40) { const s = Math.max(spd, 70); mvx = dx / d * s; mvy = dy / d * s; }
      } else if (u.team === 0) {
        const ow = u.owner && !u.owner.dead ? u.owner : null;
        const gx = ow ? ow.x + 32 : an.x, gy = ow ? ow.y - 12 : an.y - 40;
        const dx = gx - u.x, dy = gy - u.y, d = Math.sqrt(dx * dx + dy * dy);
        if (d > 30) { const s = Math.max(spd, 70); mvx = dx / d * s; mvy = dy / d * s; }
      } else {
        const dx = an.x - u.x, dy = an.y - u.y, d = Math.sqrt(dx * dx + dy * dy) || 1;
        if (d > 40) { mvx = dx / d * spd; mvy = dy / d * spd; }
      }
      const gl = u.abGoal;
      if (gl) {
        if (!this.combat || gl.dead || u.abT[0] > 0.4 || u.fearT > 0) u.abGoal = null;
        else {
          const dx = gl.x - u.x, dy = gl.y - u.y, d = Math.sqrt(dx * dx + dy * dy);
          if (d > u.abNeed) { mvx = dx / d * spd; mvy = dy / d * spd; }
        }
      }
      if (u.root > 0) { mvx = 0; mvy = 0; }
      u.moving = mvx !== 0 || mvy !== 0;
      if (u.moving) {
        u.x += mvx * dt; u.y += mvy * dt;
        if (!t || u.fearT > 0) u.face = Math.atan2(mvy, mvx);
        else u.face = Math.atan2(t.y - u.y, t.x - u.x);
      } else if (isP && !t && !this.combat && this.vel > 3) u.face = -Math.PI / 2;      // eyes front on the march
    }

    detonate(u) {
      const s = u.def.suicide;
      u.dead = true; u.hp = 0;
      if (u.wave) { u.wave.alive--; this.waveCheck.push(u.wave); }
      this.asAbil(() => this.blast(u, u.side, u.x, u.y, s.r, s.dmg * u.ap, 'phys', { knock: s.knock, kind: 'fire' }));
      this.emit({ t: 'death', x: u.x, y: u.y, r: u.r, team: u.team, c: u.def.color, tags: u.def.tags, s: u.def.shape });
    }

    chargeHit(c, t, nx, ny) {
      const ch = c.charge;
      if (!ch || ch.hit.indexOf(t.id) >= 0) return;
      ch.hit.push(t.id);
      let dmg = ch.dmg;
      if (t.def.brace && t.stun <= 0) {
        this.asAbil(() => this.damage(t, c, t.dmg * 2.2, 'phys', { melee: true }));
        c.charge = null; this.stun(c, 0.6, t); dmg *= 0.4;
        this.emit({ t: 'status', x: c.x, y: c.y, r: c.r, k: 'brace' });
      }
      if (c.dead) return;
      this.asAbil(() => this.damage(c, t, dmg, 'phys', { melee: true }));
      this.knock(t, nx, ny, ch.knock, c);
      if (!t.dead) {
        if (ch.stun1 && ch.hit.length === 1) this.stun(t, ch.stun1, c);      // a Lancer: the first one struck
        if (ch.stun) this.stun(t, ch.stun, c);      // a Thunder Bison: every one struck
        if (ch.fear) this.fear(t, ch.fear, c);
        if (ch.slow) this.slow(t, ch.slow[0], ch.slow[1]);
      }
      if (ch.shock) { this.emit({ t: 'bolt', x: c.x, y: c.y, x2: t.x, y2: t.y }); if (!t.dead) this.asAbil(() => this.damage(c, t, ch.shock, 'magic', null)); }      // a Storm Rider: lightning along its path
      if (c.charge) {
        c.charge.t -= 0.1 * (t.mass / c.mass);
        if (ch.first || t.mass > c.mass * 1.6) { c.charge = null; this.chargeEnd(c, ch); }      // (first: a Young Bull stops at the first it hits)
      }
    }

    // a charge has run its course: what some chargers do as they pull up
    chargeEnd(u, ch) {
      if (u.dead) return;
      if (ch.shock) this.emit({ t: 'bolt', x: ch.sx, y: ch.sy, x2: u.x, y2: u.y });
      const a = ch.after;
      if (!a) return;
      if (a.haste) { this.haste(u, a.haste, a.dur); this.emit({ t: 'ring', x: u.x, y: u.y, r: u.r + 18, c: '#fc8', q: 1 }); }
      if (a.slam) { u.anim = 0.3; this.asAbil(() => this.blast(u, u.side, u.x, u.y, a.slam.r, u.dmg * a.slam.mul, u.def.dtype, { stun: a.slam.stun, knock: a.slam.knock, kind: 'slam' })); }
    }
    // the Hollow Wind's blow carries it through its target to the far side (a short, low dash)
    flit(u, t) {
      const dx = t.x - u.x, dy = t.y - u.y, d = Math.sqrt(dx * dx + dy * dy) || 1, far = t.r + u.r + 6;
      const tx = t.x + dx / d * far, ty = t.y + dy / d * far;
      if (tx < u.r || tx > CFG.W - u.r) return;
      this.emit({ t: 'dash', x: u.x, y: u.y, x2: tx, y2: ty, c: u.def.color });
      u.leap = { sx: u.x, sy: u.y, tx: tx, ty: ty, t: 0, T: 0.12, H: 0, drag: true, land: null };
    }
    // an Eclipse held over the field: while it lasts every enemy on the field is slowed and hurt once a second
    eclipse(u, dt) {
      const e = u.ecl;
      if (u.dead || u.down || !this.combat) { u.ecl = null; this.emit({ t: 'eclipse', off: 1 }); return; }
      e.t -= dt; e.tick -= dt;
      if (e.tick <= 0) {
        e.tick += 1;
        const foes = this.teams[1 - u.side];
        this.kind = 'abil'; this.spellC = true;
        for (let i = foes.length - 1; i >= 0; i--) {
          const f = foes[i];
          if (!f || f.dead || f.leap || !f.inF) continue;
          this.slow(f, e.slow, 1.3);
          this.damage(u, f, e.dmg, 'magic', null);
        }
        this.kind = 'atk'; this.spellC = false;
      }
      if (e.t <= 0) { u.ecl = null; this.emit({ t: 'eclipse', off: 1 }); }
    }

    // ------------------------------------------------------------------ per-unit update
    updateUnit(u, dt) {
      if (u.flash > 0) u.flash -= dt;
      if (u.castA > 0) u.castA -= dt;
      if (u.anim > 0) u.anim -= dt;
      if (u.slowT > 0) u.slowT -= dt;
      if (u.fearT > 0) u.fearT -= dt;
      if (u.silT > 0) u.silT -= dt;
      if (u.hasteT > 0) u.hasteT -= dt;
      u.wind = this.combat && u.team === 0 && !u.down && u.hp < u.maxHp / 3 && (!u.summon || u.called) && this.host.g('secondWind') > 0;      // a Charm of Second Wind, while below a third
      if (u.mightT > 0) u.mightT -= dt;
      if (u.vulnT > 0) u.vulnT -= dt;
      if (u.brandT > 0) u.brandT -= dt;
      if (u.weakT > 0) u.weakT -= dt;
      if (u.chillT > 0) u.chillT -= dt;
      if (u.venT > 0) u.venT -= dt;
      if (u.ecl) this.eclipse(u, dt);
      if (u.tauntT > 0) u.tauntT -= dt;
      if (u.guardT > 0) u.guardT -= dt;
      if (u.ghostT > 0) u.ghostT -= dt;
      if (u.invisT > 0) u.invisT -= dt;
      if (u.riseT > 0) u.riseT -= dt;
      if (u.root > 0) u.root -= dt;
      if (u.born !== undefined && u.born < 2) u.born += dt;
      if (u.summon) {
        // a summoned thing lasts as long as its time, its master and the battle do (hounds loosed on a quiet road wait for the next one)
        let gone = false;
        if (u.life > 0) { u.life -= dt; if (u.life <= 0) gone = true; }
        if (u.owner && (u.owner.dead || u.owner.down)) gone = true;
        // (a summons left alone on a field it has won stands over the fallen squad until they are on their feet)
        if (u.team === 0) { if (this.combat) u.fought = true; else if ((u.fought || !u.keep) && !(u.called && !this.ownCount && this.downed.length)) gone = true; }
        if (gone) { this.kill(u, null, true); return; }
      }
      u.dotT -= dt;
      if (u.dotT <= 0) {
        u.dotT += 0.5;
        if (u.burnT > 0) { u.burnT -= 0.5; this.kind = 'dot'; this.damage(u.burnSrc && u.burnSrc.team !== u.team ? u.burnSrc : null, u, u.burnD * 0.5, 'magic', null); this.kind = 'atk'; if (u.dead) return; }
        if (u.poisT > 0) { u.poisT -= 0.5; this.kind = 'dot'; this.damage(u.poisSrc && u.poisSrc.team !== u.team ? u.poisSrc : null, u, u.poisD * 0.5, 'magic', null); this.kind = 'atk'; if (u.dead) return; }
        if (u.team === 0 && this.bRegen > 0 && !u.def.noHeal && u.hp < u.maxHp) { const b = u.hp; u.hp = Math.min(u.maxHp, u.hp + u.baseMaxHp * this.bRegen * 0.5 * this.healMul(u)); this.mGain(null, u, b); }   // Mending Scroll: in a fight or on the march
        if (u.tonicT > 0) { u.tonicT -= 0.5; if (!u.def.noHeal && u.hp < u.maxHp) { const b = u.hp; u.hp = Math.min(u.maxHp, u.hp + u.baseMaxHp * u.tonicR * 0.5 * this.healMul(u)); if (u.team === 0 && this.combat) this.mHeal(u.tonicS, u.hp - b, u.tonicS ? 'abil' : 'oth'); } }    // Mending Tonic: the same, for one
        if (this.combat) {
          const ar = u.def.noHeal ? 0 : u.aRegen, rg = u.def.noHeal ? 0 : u.regen + ar;      // (unliving: no Pilgrim's Staff either)
          if (rg > 0 && u.hp < u.maxHp) {
            const ir = Math.min(rg, u.iRegen || 0), full = u.maxHp * (rg - ir) + u.baseMaxHp * ir, b = u.hp;
            u.hp = Math.min(u.maxHp, u.hp + full * 0.5 * this.healMul(u));
            if (u.team === 0 && u.hp > b) {      // an aura's share is its owner's healing (Druid, Treant), the rest the soldier's own
              const got = u.hp - b, au = ar > 0 && u.aRegS ? got * Math.min(1, u.maxHp * ar / full) : 0;
              if (au > 0) this.mHeal(u.aRegS, au, 'dot');
              if (got > au) this.mHeal(u, got - au, 'dot');
            }
          }
        }
        if (u.champ && u.champ.guard) { u.shT -= 0.5; if (u.shT <= 0) { u.shT = 9; this.guard(u, 1 - u.champ.guard, 4); } }
      }
      if (u.leap) {
        const L = u.leap;
        L.t += dt;
        const f = Math.min(1, L.t / L.T);
        u.x = L.sx + (L.tx - L.sx) * f; u.y = L.sy + (L.ty - L.sy) * f; u.h = L.drag ? 0 : Math.sin(Math.PI * f) * L.H;
        if (f >= 1) {
          u.leap = null; u.h = 0;
          if (L.land) this.asAbil(() => this.blast(u, u.side, u.x, u.y, L.land.aoe, L.land.dmg, u.def.dtype, { stun: L.land.stun, knock: L.land.knock, silence: L.land.silence, weak: L.land.weak, kind: L.land.kind || 'slam' }));
        }
        return;
      }
      if (u.stun > 0) { u.stun -= dt; u.moving = false; return; }
      if (u.chanT > 0) { u.chanT -= dt; u.moving = false; return; }
      if (u.charge) {
        const c = u.charge;
        c.t -= dt; u.x += c.vx * dt; u.y += c.vy * dt; u.moving = true;
        if (c.t <= 0) { u.charge = null; this.chargeEnd(u, c); }
        return;
      }
      u.thinkT -= dt;
      if (u.thinkT <= 0) { u.thinkT = 0.26 + rand() * 0.08; this.think(u); if (u.dead) return; }
      if (u.atkT > 0) u.atkT -= dt * this.asEff(u);
      const ab = u.def.abils;
      if (ab.length) {
        let can = u.silT <= 0 && u.fearT <= 0;
        if (can) {
          can = u.team === 0 ? this.combat : u.inF;
        }
        for (let i = 0; i < ab.length; i++) {
          if (u.abT[i] > 0) { u.abT[i] -= dt * (1 + u.aAcd); continue; }
          if (!can) continue;
          const a = ab[i];
          this.kind = 'abil'; this.spellC = (G.ABIL_USES[a.id] || 'spell power') !== 'attack damage';
          const res = G.ABIL[a.id](this, u, a);
          this.kind = 'atk'; this.spellC = false;
          if (res) {
            u.abT[i] = res === 'reset' ? 0.7 : a.cd * u.acd * (0.9 + 0.2 * rand()); if (i === 0) u.abW = false;
            u.castA = 0.45;
            if (u.team === 0 && (!u.summon || u.called)) {
              const k = this.host.g('rally'); if (k) for (const v of this.units) if (v.team === 0 && !v.dead && (!v.summon || v.called)) this.haste(v, 1 + k, 3);      // a Herald's Tabard
              const bit = 1 << i;      // a Royal Charter: now and then an ability comes round again at once (and that second use never brings a third)
              if (u.abAgain & bit) u.abAgain &= ~bit;
              else if (res !== 'reset') { const e = this.host.g('echo'); if (e && rand() < e) { u.abT[i] = Math.min(u.abT[i], 0.5); u.abAgain |= bit; } }
            }
            if (this.fxOn && !a.quiet) this.emit({ t: 'cast', x: u.x, y: u.y, r: u.r, k: a.id, team: u.team, by: u.def.id });
            if (u.dead || u.charge || u.leap || u.chanT > 0) return;
          } else { u.abT[i] = 0.3 + rand() * 0.25; if (i === 0) u.abW = true; }      // ready, with nothing to use it on yet: looks again shortly (abW keeps its bar full meanwhile)
        }
      }
      this.act(u, dt);
    }

    updateAuras() {
      const us = this.units;
      for (let i = 0; i < us.length; i++) { const u = us[i]; u.aAs = 0; u.aDmg = 0; u.aArmor = 0; u.aRegen = 0; u.aRegS = null; u.aAcd = 0; u.nHp = 0; }
      for (let i = 0; i < us.length; i++) {
        const u = us[i];
        if (u.dead || !u.auras || u.leap) continue;
        for (let k = 0; k < u.auras.length; k++) {
          const a = u.auras[k];
          const al = this.alliesNear(u.side, u.x, u.y, a.r);
          for (let j = 0; j < al.length; j++) {
            const v = al[j];
            if (a.as && a.as > v.aAs) v.aAs = a.as;
            if (a.dmg && a.dmg > v.aDmg) v.aDmg = a.dmg;
            if (a.armor && a.armor > v.aArmor) v.aArmor = a.armor;
            if (a.regen && a.regen > v.aRegen) { v.aRegen = a.regen; v.aRegS = u; }
            if (a.acd && a.acd > v.aAcd) v.aAcd = a.acd;
            if (a.hp && a.hp > v.nHp) v.nHp = a.hp;
          }
        }
      }
      // more health while a cook is near: the share of it that is left stays the same as it comes and goes, so walking in and out mends nothing
      for (let i = 0; i < us.length; i++) { const u = us[i]; if (u.nHp !== u.aHp && !u.dead) { const f = u.hp / u.maxHp; u.aHp = u.nHp; this.recalc(u); u.hp = u.maxHp * f; } }
    }

    collide() {
      const us = this.units, q = this.q, grid = this.grid, obs = this.obstacles, MAXR = CFG.MAXR;
      for (let i = 0; i < us.length; i++) {
        const u = us[i];
        if (u.dead || u.leap) continue;
        if (!u.flying && u.ghostT <= 0) {
          for (let k = 0; k < obs.length; k++) {
            const ob = obs[k], dx = u.x - ob.x, dy = u.y - ob.y, rr = u.r + ob.r, d2 = dx * dx + dy * dy;
            if (d2 < rr * rr) { const d = Math.sqrt(d2) || 0.01; u.x = ob.x + dx / d * rr; u.y = ob.y + dy / d * rr; if (u.charge) u.charge = null; }
          }
        }
        grid.query(u.x, u.y, u.r + MAXR, q);
        for (let k = 0; k < q.length; k++) {
          const v = q[k];
          if (v.id <= u.id || v.dead || v.leap || u.flying !== v.flying) continue;
          const rr = u.r + v.r, dx = v.x - u.x, dy = v.y - u.y, d2 = dx * dx + dy * dy;
          if (d2 >= rr * rr) continue;
          let d = Math.sqrt(d2), nx, ny;
          if (d < 0.01) { const a = rand() * 6.283; nx = Math.cos(a); ny = Math.sin(a); d = 0.01; } else { nx = dx / d; ny = dy / d; }
          const hostile = u.side !== v.side;
          if (hostile) {
            if (u.charge) this.chargeHit(u, v, nx, ny);
            if (v.charge && !v.dead) this.chargeHit(v, u, -nx, -ny);
            if (u.dead || v.dead) continue;
          }
          let mu = u.mass * (u.charge ? 4 : u.moving ? 1 : 1.8), mv = v.mass * (v.charge ? 4 : v.moving ? 1 : 1.8);
          let ov = (rr - d) * (hostile ? 0.85 : 0.5); const tot = mu + mv;
          if (!hostile && ov > 0.9 && (u.riseT > 0 || v.riseT > 0)) ov = 0.9;
          const pu = ov * mv / tot, pv = ov * mu / tot;
          u.x -= nx * pu; u.y -= ny * pu; v.x += nx * pv; v.y += ny * pv;
        }
      }
    }

    // ------------------------------------------------------------------ main step
    step(dt) {
      this.t += dt;
      const us = this.units, an = this.anchor;
      this.tickBoons(dt);
      this.updateCam(dt);
      const top = this.fightTop(), bot = an.y - CFG.ANCHOR_SY + CFG.H;

      // rebuild team lists + grid, see who is on the field
      const t0 = this.teams[0], t1 = this.teams[1];
      t0.length = 0; t1.length = 0;
      this.grid.reset(CFG.W / 2 - 1120, an.y - 1700);
      let ec = 0, fc = 0, oc = 0;
      for (let i = 0; i < us.length; i++) {
        const u = us[i];
        if (u.dead) continue;
        u.side = u.team;
        (u.side === 0 ? t0 : t1).push(u);
        if (!u.leap) this.grid.insert(u);
        if (u.team === 1) { ec++; if (u.inF) fc++; } else if (!u.summon) oc++;
      }
      this.enemyCount = ec; this.fieldCount = fc; this.ownCount = oc;
      // A battle begins when the first enemy steps onto the field, and lasts until the last of them is down -
      // including those still walking in and the reserve yet to come - so the squad holds its ground through a lull
      // instead of falling back to its posts. (If nobody shows for a long while, the column gives up waiting.)
      if (fc > 0) this.waitT = 0; else if (this.combat) this.waitT = (this.waitT || 0) + dt;
      if (fc > 0 || (this.combat && (ec > 0 || this.reserves) && this.waitT < 25)) {
        if (!this.combat) { this.combat = true; this.combatT = 0; this.onBattleStart(); }
        this.calmT = 0; this.combatT += dt;
        if (!this.joined && this.combatT > 6) this.joined = true;
      } else {
        this.calmT += dt;
        if (this.combat && this.calmT > 0.7) { this.combat = false; this.joined = false; this.lastStand = false; for (const u of this.units) if (u.avN) { u.avN = 0; this.recalc(u); } }
        if (!this.combat && this.calmT > 1.2 && this.downed.length) this.reviveDowned();
      }
      // a formation taken up with Form holds until the fight is over (taken up on the march, through the next one)
      if (this.formHold) { if (this.combat) this.formHold.armed = true; else if (this.formHold.armed) this.endForm(); }

      // the march: the column halts to fight, and moves on when the field is clear; it stops at the end of the stage
      const want = !this.marchOn || this.combat ? 0 : this.marchSpeed * (this.quick || 1);
      this.vel += (want - this.vel) * Math.min(1, dt * (want ? 2.4 : 5));
      if (want === 0 && this.vel < 0.4) this.vel = 0;
      this.moved = this.vel * dt;
      this.scroll += this.moved;
      const obs = this.obstacles;
      for (let i = 0; i < obs.length; i++) obs[i].y = obs[i].wy + this.scroll;

      this.auraT -= dt;
      if (this.auraT <= 0) { this.auraT = 0.5; this.updateAuras(); }

      const calm = !this.combat && this.calmT > 1.0;
      const regenMul = calm ? CFG.REGEN_OOC * dt : 0;
      const n = us.length;
      for (let i = 0; i < n; i++) {
        const u = us[i];
        if (u.dead) continue;
        this.updateUnit(u, dt);
        if (u.dead) continue;
        if (u.kx !== 0 || u.ky !== 0) {
          u.x += u.kx * dt; u.y += u.ky * dt;
          const f = Math.exp(-5.5 * dt); u.kx *= f; u.ky *= f;
          if (u.kx * u.kx + u.ky * u.ky < 4) { u.kx = 0; u.ky = 0; }
        }
        if (calm && u.team === 0 && u.hp < u.maxHp) u.hp = Math.min(u.maxHp, u.hp + u.maxHp * regenMul * this.healMul(u));
      }
      this.collide();
      // field bounds: the fight stays on the field. Enemies walk in from beyond its edges and cannot leave again.
      const W = CFG.W;
      for (let i = 0; i < us.length; i++) {
        const u = us[i];
        if (u.dead) continue;
        if (u.team === 0) {
          if (u.x < 14) u.x = 14; else if (u.x > W - 14) u.x = W - 14;
          if (u.y > bot - 12) u.y = bot - 12; else if (u.y < top + 12 && !u.leap) u.y = top + 12;
        } else if (u.inF) {
          if (u.leap) continue;
          if (u.x < 5) u.x = 5; else if (u.x > W - 5) u.x = W - 5;
          if (u.y < top + 5) u.y = top + 5; else if (u.y > bot - 5) u.y = bot - 5;
        } else {
          if (u.x > 9 && u.x < W - 9 && u.y > top + 9 && u.y < bot - 9) u.inF = true;
          else if (u.x < -320) u.x = -320; else if (u.x > W + 320) u.x = W + 320;
        }
      }
      this.updateProjs(dt);
      this.kind = 'abil';
      this.updateZones(dt);
      this.kind = 'atk'; this.spellC = false;
      if (this.combat) for (let i = 0; i < t0.length; i++) { const u = t0[i]; if (u.team === 0 && !u.summon && !u.down) { const m = this.mrec(u); m.b.t += dt; m.r.t += dt; } }

      // sweep the dead
      let w = 0;
      for (let i = 0; i < us.length; i++) { const u = us[i]; if (!u.dead) us[w++] = u; }
      us.length = w;
      if (this.waveCheck.length) {
        const wc = this.waveCheck; this.waveCheck = [];
        for (const wv of wc) if (wv.alive <= 0 && !wv.cleared && wv.spawned) { wv.cleared = true; this.host.onWaveCleared(wv); }
      }
    }
  }

  const TMP = { x: 0, y: 0 };
  // skills a soldier will walk into reach for: the healing ones (with how hurt a comrade must be), the ones aimed at
  // an enemy, and the ones that lift the comrades around
  const AB_HEAL = { heal: 0.88, healpulse: 0.8, chainheal: 0.9, purify: 0.8, divine: 0.75, runeshield: 0.97, poultice: 0.85, benediction: 0.8, moonlight: 0.8 };
  const AB_FOE = { volley: 1, missiles: 1, aimed: 1, silence: 1, fireball: 1, frost: 1, chain: 1, roots: 1, acid: 1, meteor: 1, timewarp: 1, firerain: 1, mark: 1, drain: 1, vortex: 1, hex: 1, prison: 1,
    pinshot: 1, curse: 1, mire: 1, barrage: 1, spikes: 1, thunderclap: 1, arrowstorm: 1, enfeeble: 1 };
  const AB_RALLY = { warsong: 1, bulwark: 1, rally: 1 };
  let GV = 0;      // the speed glide() leaves the view with
  function segDist(px, py, ax, ay, bx, by) {
    const vx = bx - ax, vy = by - ay, wx = px - ax, wy = py - ay;
    const c1 = vx * wx + vy * wy;
    if (c1 <= 0) return Math.sqrt(wx * wx + wy * wy);
    const c2 = vx * vx + vy * vy;
    if (c2 <= c1) return Math.sqrt((px - bx) * (px - bx) + (py - by) * (py - by));
    const b = c1 / c2, qx = ax + b * vx, qy = ay + b * vy;
    return Math.sqrt((px - qx) * (px - qx) + (py - qy) * (py - qy));
  }
  G.segDist = segDist;

  // ================================================================ formations (Recall's Form; user, 2026-12-23)
  // Six shapes the squad can be set down in, laid out for the soldiers on their feet just now: guardians in front, then
  // infantry, chargers and skirmishers; supports and casters behind them, marksmen and siege engines at the back
  // (FRONT). The front is up the road (-y) until the player turns it. The spacing goes by each soldier's size, so a wide
  // one takes the room it needs. Each layout is centred on its middle.
  const FRONT = { tank: 0, melee: 1, cav: 1.5, skirm: 2, support: 3, caster: 3.5, ranged: 4, siege: 5 };
  G.frontOf = function (u) { const f = FRONT[u.def.role]; return f == null ? 2.5 : f; };
  G.FORMS = [
    { id: 'line', name: 'Line', hint: 'A wide front to meet a charge.' },
    { id: 'wedge', name: 'Wedge', hint: 'Drives through to one foe.' },
    { id: 'crescent', name: 'Crescent', hint: 'Wraps round a big foe.' },
    { id: 'ring', name: 'Ring', hint: 'Guards every side.' },
    { id: 'scatter', name: 'Scatter', hint: 'Spread out against blasts.' },
    { id: 'huddle', name: 'Huddle', hint: 'Close round the healers.' },
  ];
  const FGX = 12, FGY = 24;      // the gap between two soldiers side by side, and between two ranks
  // the first in the middle, the rest out to either side by turns
  function midOut(list) { const o = []; for (let i = 0; i < list.length; i++) { if (i % 2) o.push(list[i]); else o.unshift(list[i]); } return o; }
  function chunk(list, n) { const out = []; for (let i = 0; i < list.length; i += n) out.push(list.slice(i, i + n)); return out; }
  const maxR = function (l) { return l.reduce(function (m, u) { return Math.max(m, u.r); }, 0); };
  const span = function (l, gx) { return l.reduce(function (s, u) { return s + 2 * u.r + gx; }, 0) - gx; };
  const FW = 760;      // the widest a formation's rank may be: well inside the field (852 across)
  // as few ranks as hold the list (at most maxN in each, none wider than maxW), as even as can be
  function rowsFit(list, gx, maxN, maxW) {
    for (let k = Math.max(1, Math.ceil(list.length / maxN)); ; k++) {
      const rows = chunk(list, Math.ceil(list.length / k));
      if (k >= list.length || rows.every(function (r) { return span(r, gx) <= maxW; })) return rows;
    }
  }
  // ranks one behind another, the first at the front, each from its middle out (stagger: every other rank moved over)
  function ranks(rows, gx, gy, stagger) {
    const out = []; let y = 0, prev = 0;
    rows.forEach(function (row, k) {
      const mr = maxR(row), o = midOut(row);
      if (k) y += prev + mr + gy;
      let x = -span(o, gx) / 2 + (stagger && k % 2 ? stagger : 0);
      for (const u of o) { out.push({ u: u, x: x + u.r, y: y }); x += 2 * u.r + gx; }
      prev = mr;
    });
    return out;
  }
  // along a circle of radius R round (0, oy), from the middle (at angle a0) out to either side by turns
  function arcAt(list, R, oy, a0) {
    const o = midOut(list), out = [];
    let s = -span(o, FGX) / 2;
    for (const u of o) { const a = a0 + (s + u.r) / R; out.push({ u: u, x: Math.cos(a) * R, y: oy + Math.sin(a) * R }); s += 2 * u.r + FGX; }
    return out;
  }
  // any two still too close (wide soldiers, a crowded ring) pushed apart, keeping the shape
  function relax(pts, gap) {
    for (let it = 0; it < 40; it++) {
      let moved = false;
      for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) {
        const a = pts[i], b = pts[j], need = a.u.r + b.u.r + gap;
        let dx = b.x - a.x, dy = b.y - a.y;
        const d2 = dx * dx + dy * dy;
        if (d2 >= need * need) continue;
        let d = Math.sqrt(d2);
        if (d < 0.01) { dx = j % 2 ? 1 : -1; dy = 0.3; d = Math.sqrt(dx * dx + dy * dy); }
        const k = (need - d) / 2 / d;
        a.x -= dx * k; a.y -= dy * k; b.x += dx * k; b.y += dy * k; moved = true;
      }
      if (!moved) break;
    }
    return pts;
  }
  G.formLayout = function (id, units) {
    const us = units.slice().sort(function (a, b) { return G.frontOf(a) - G.frontOf(b) || b.maxHp - a.maxHp || a.id - b.id; });
    const F = us.filter(function (u) { return G.frontOf(u) <= 2; }), B = us.filter(function (u) { return G.frontOf(u) > 2; }), n = us.length;
    let pts = [];
    if (!n) return pts;
    if (id === 'line') pts = ranks(rowsFit(F, FGX, 8, FW).concat(rowsFit(B, FGX, 8, FW)), FGX, FGY);      // the front liners abreast, the rest a rank behind
    else if (id === 'wedge') { const rows = []; for (let i = 0, k = 1; i < n; i += k, k++) rows.push(us.slice(i, i + k)); pts = ranks(rows, FGX, 8); }      // one at the point, then two, three...
    else if (id === 'crescent') {      // the front liners on an arc of about a third of a circle, its horns forward; the rest on a wider one behind
      let a = F.length ? F : B, b = F.length ? B : [];
      while (a.length > 2 && span(a, FGX) > 1000) { b = a.slice(-1).concat(b); a = a.slice(0, -1); }      // no wider than the field: the last of the front liners back with the rest
      const R0 = Math.max(120, span(a, FGX) / (Math.PI * 2 / 3));
      pts = arcAt(a, R0, -R0, Math.PI / 2);
      if (b.length) pts = pts.concat(arcAt(b, R0 + maxR(a) + maxR(b) + FGY, -R0, Math.PI / 2));
    } else if (id === 'ring') {      // the front liners (half the squad at least) round the outside, the strongest at the front; the rest inside
      const O = n <= 3 ? n : Math.max(F.length, Math.ceil(n / 2)), out = us.slice(0, O), inn = us.slice(O);
      const Ri = inn.length > 1 ? Math.max((span(inn, FGX) + FGX) / (2 * Math.PI), maxR(inn) + 6) : 0;
      const Ro = Math.max((span(out, FGX) + FGX) / (2 * Math.PI), inn.length ? Ri + maxR(inn) + maxR(out) + FGY : 0, n > 1 ? maxR(out) + 6 : 0);
      pts = n === 1 ? [{ u: us[0], x: 0, y: 0 }] : arcAt(out, Ro, 0, -Math.PI / 2);
      if (inn.length === 1) pts.push({ u: inn[0], x: 0, y: 0 });
      else if (inn.length) pts = pts.concat(arcAt(inn, Ri, 0, -Math.PI / 2 + Math.PI / inn.length));
    } else if (id === 'scatter') { const k = Math.max(2, Math.ceil(Math.sqrt(n * 1.6))); pts = ranks(rowsFit(F, 74, k, FW - 40).concat(rowsFit(B, 74, k, FW - 40)), 74, 58, 40); }      // loose ranks, every other one moved over
    else if (id === 'huddle') {
      // packed round the middle (a hex of places, the nearest first): the supports there, then casters and marksmen,
      // the front liners round them with the guardians to the front
      const h = 2 * us.reduce(function (s, u) { return s + u.r; }, 0) / n + 4, cells = [];
      for (let r = -4; r <= 4; r++) for (let c = -4; c <= 4; c++) cells.push({ x: (c + (r & 1) * 0.5) * h, y: r * h * 0.866 });
      const d = function (p) { return Math.sqrt(p.x * p.x + p.y * p.y); };
      const dk = function (p) { return Math.round(d(p) / h * 10); };      // (to a tenth of a place: the grid's rows are not quite even)
      cells.sort(function (p, q) { return dk(p) - dk(q) || Math.abs(p.y) - Math.abs(q.y) || p.y - q.y; });      // the nearest places, of two as near the one to the side, so it stays round
      const shape = cells.slice(0, n).sort(function (p, q) { return (d(p) - 0.3 * p.y) - (d(q) - 0.3 * q.y); });      // the middle first, a little toward the back
      const ci = shape.slice(0, B.length), co = shape.slice(B.length).sort(function (p, q) { return p.y - q.y || Math.abs(p.x) - Math.abs(q.x); });
      ci.forEach(function (p, i) { pts.push({ u: B[i], x: p.x, y: p.y }); });
      co.forEach(function (p, i) { pts.push({ u: F[i], x: p.x, y: p.y }); });
    }
    relax(pts, id === 'huddle' ? 4 : id === 'scatter' ? 40 : 8);
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    for (const q of pts) { if (q.x < x0) x0 = q.x; if (q.x > x1) x1 = q.x; if (q.y < y0) y0 = q.y; if (q.y > y1) y1 = q.y; }
    const mx = (x0 + x1) / 2, my = (y0 + y1) / 2;
    for (const q of pts) { q.x -= mx; q.y -= my; }
    return pts;
  };
  G.Sim = Sim;
})(typeof window !== 'undefined' ? window : globalThis);
