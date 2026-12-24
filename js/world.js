// NO ROAD BACK - the march director: run state, legs, waves, scaling, loot, experience. Headless-safe.
(function (root) {
  'use strict';
  const G = root.G || (root.G = {});
  const U = G.util, CFG = G.CFG;

  // ---------------- balance knobs ----------------
  const BAL = G.BAL = {
    LEG_LEN: 1900, BOSS_LEG_LEN: 1650, LEGS_PER_BIOME: 5,
    RECALL_CD: 30,          // Recall (under the backpack): seconds of the march before its Instant or Form can be used again (one cooldown for both)
    END_LEAD: 260,          // the last fight of a stage is sprung this far before its end
    GUARD_SHARE: 0.24,      // share of a stage's threat that waits at its end, led by a champion
    MIN_CALM: 5,          // after the field is cleared, nothing new is sprung for at least this long
    // from the eighth land on (the second time round the lands) a battle's reserve comes in bigger lots, closer together,
    // so a strong squad is not left waiting on one small lot after another (user, 2026-12-18; see reserve): how many
    // foes a lot holds, when the first is due and how long after it the next (seconds), and the least time between two
    // lots when the field is all but clear (1.6 before). frac, if set, is the share held back for the reserve instead.
    RES_LATE: { frac: null, size: [3, 5], first: [2.5, 4.5], gap: [1.5, 3.5], next: 1 },
    SATCHEL: 12,            // cells in the backpack: each holds one kind of item
    STACK: Infinity,        // how many of one item fit in a cell: no limit, only the cells are counted
    START_CAP: 8, MAX_CAP: 12, ITEM_COST: 0.07,      // squad places: eight to start, twelve at most (user, 2026-12-19: 18 at most before)
    HIRE_COST: 0.03,        // a soldier for hire costs this much more with every road marched (hireCost)
    B0: 22, B1: 0.9, B2: 0.07, BG: 1.045, HPG: 1.02, DMGG: 1.012, G0: 60, G1: 11,
    budget: function (n) { return (BAL.B0 + BAL.B1 * n + BAL.B2 * n * n) * Math.pow(BAL.BG, n); },   // enemy threat budget of stage n (more bodies)
    hpMul: function (n) { return Math.pow(BAL.HPG, n); },                 // ...and every body gets a little tougher
    dmgMul: function (n) { return Math.pow(BAL.DMGG, n); },
    hireCost: function (n) { return 1 + BAL.HIRE_COST * (Math.min(n, 20) + Math.max(0, n - 20) * 0.5); },             // ...and so do soldiers for hire (user, 2026-12-19): +3% a road on top of their rarity's price, +1.5% a road after the twentieth (user, 2026-12-21)
    itemCost: function (n) { const late = 1 + BAL.ITEM_COST * n; return n >= 8 ? late : 0.6 + (1 + BAL.ITEM_COST * 8 - 0.6) * n / 8; },             // shop prices of items rise with every stage
    gold: function (n) { return BAL.G0 + BAL.G1 * n; },                   // expected gold dropped over stage n
    maxUnits: function (n) { return Math.min(130, 36 + n * 3); },         // body-count cap per leg (excess budget makes each enemy tougher)
    QUICK_MARCH: 2.6, MUSTER: 5, MUSTER_COST: 1.3,              // soldiers offered for hire at every stop
    DANGER: [0.6, 1.0, 1.3], DANGER_GOLD: [0.85, 1.0, 1.25],      // a road's strength and gold by its danger (quiet, average, perilous)...
    DANGER_CAP: [0.85, 1, 1],       // ...and its share of the most enemies a road holds (maxUnits): a quiet road holds fewer
    BOSS_SHARE: 0.42,       // a boss is worth this share of its leg's whole threat budget...
    BOSS_HP: 2.1,          // ...skewed towards toughness, so the fight lasts
    BOSS_ESCORT: 0.1, BOSS_LEAD: [0.14, 0.18],
    CHAMP_COST: 2.1,
    COLLECT_SHARE: 0.6,     // the collectors' strength, as a share of an average road's (a champion's warband is 0.26); 0.42 before (user, 2026-12-19: buffed)
    COLLECT_LATE: 0.75,     // ...of which they bring this much from the twenty-first road on, and never more men than COLLECT_MAX: past that each of them, the
    COLLECT_MAX: 24,        // chief too, is stronger instead (user, 2026-12-21: 87 came at once on road 32, and nearly always won)
    LORD_PLACE: [1],      // squad places gained for every lord slain, up to MAX_CAP: the only way the squad grows (see arrive)
    START_VALUE: 160, START_BONUS: 10,                                    // worth of every starting company (soldiers + gold)
  };

  G.ROAD_MODS = {
    night: { name: 'Night March', desc: 'The road is marched in the dark.' },
    fog: { name: 'Fogbound', desc: 'The road is marched in fog.' },
  };
  const DANGER_NAME = ['Quiet Road', 'Average Road', 'Perilous Road'];

  class Game {
    constructor() {
      this.handlers = {};
      this.state = 'menu';
      this.sim = null; this.run = null; this.leg = null;
      this.liveRelics = []; this.gsum = {};
      this.panels = []; this.roads = null; this.fight = null;
      this.waveId = 0;
      this.obsChunk = null;
    }
    on(ev, fn) { (this.handlers[ev] || (this.handlers[ev] = [])).push(fn); }
    fire(ev, a, b) { const h = this.handlers[ev]; if (h) for (let i = 0; i < h.length; i++) { try { h[i](a, b); } catch (e) { if (typeof console !== 'undefined') console.error(e); } } }      // one listener's fault (a screen, a sound) must never stop the march halfway through what it was doing
    toast(text, kind) { this.fire('toast', text, kind || ''); }
    g(k) { return this.gsum[k] || 0; }
    get cap() { return Math.min(BAL.MAX_CAP, this.run.cap); }      // eight to start, and one more for every lord slain, to twelve
    get biome() { return G.landAt(this.run.biome, this.run.lands, this.run.landLock); }
    get leagues() { return this.run.dist / CFG.LEAGUE; }

    refreshRelics() {
      this.liveRelics = this.run.relics.map(r => G.relicLive(r, this.run));
      if (this.run.bless) {                                                  // permanent blessings: each soldier's own, and the squad's
        const mod = {}, gs = {};
        for (const k in this.run.bless) if (this.run.bless[k]) ((G.BLESS_OF[k] || {}).g ? gs : mod)[k] = this.run.bless[k];
        this.liveRelics.push({ mod: mod, g: gs });
      }
      const s = {};
      for (const r of this.liveRelics) if (r.g) for (const k in r.g) {
        if (k === 'pierce') s[k] = 1 - (1 - (s[k] || 0)) * (1 - Math.min(1, r.g[k]));      // each ignores a share of the armor the others left: added up, they passed 100% and turned it into a weakness (2026-12-20)
        else s[k] = (s[k] || 0) + r.g[k];
      }
      this.gsum = s;
      if (this.sim) { this.sim.marchSpeed = CFG.MARCH; this.sim.recalcTeam(); }
    }
    hasRelic(id) { return this.run.relics.some(r => r.id === id); }
    addRelic(id, quiet) {
      const d = G.RELICS[id], inst = { id, c: 0 };
      this.run.relics.push(inst);
      this.refreshRelics();
      if (!quiet) this.toast((d.kind === 'invest' ? 'Vintage: ' : 'Relic: ') + d.name, 'gold');
      this.fire('relic', id);
      return inst;
    }
    randomRelic(pool, n) {
      const have = this.run.relics.map(r => r.id);
      const c = (pool || G.RELIC_POOL).filter(id => have.indexOf(id) < 0);
      return this.run.rng.sample(c.length ? c : G.RELIC_POOL, n || 1);
    }
    get bagCap() { return BAL.SATCHEL + this.g('bag'); }
    bagCount() { let c = 0; const cs = this.run.cons; for (const k in cs) if (cs[k] > 0) c++; return c; }      // cells in use
    // The backpack's cells. An item stays in the cell it was put in until it is used up or moved by hand.
    syncSlots() {
      const run = this.run, cap = this.bagCap;
      const s = run.slots || (run.slots = []);
      for (let i = 0; i < s.length; i++) if (s[i] && !(run.cons[s[i]] > 0)) s[i] = null;
      while (s.length < cap) s.push(null);
      while (s.length > cap && s[s.length - 1] === null) s.pop();
      for (const id in run.cons) {
        if (!(run.cons[id] > 0) || s.indexOf(id) >= 0) continue;
        let k = s.indexOf(null);
        if (k < 0) { k = s.length; s.push(null); }
        s[k] = id;
      }
      return s;
    }
    moveSlot(a, b) {
      const s = this.syncSlots();
      if (a === b || !(a >= 0 && b >= 0 && a < s.length && b < s.length)) return false;
      const t = s[a]; s[a] = s[b]; s[b] = t;
      return true;
    }
    canCarry(id) { const have = this.run.cons[id] || 0; return have > 0 ? have < BAL.STACK : this.bagCount() < this.bagCap; }
    // what the lord of this land carries; and as much again is the prize for slaying one with a squad that can grow no more (arrive)
    lordGold() { return 80 + 30 * this.run.biome; }
    addGold(n, x, y) {
      n = Math.round(n);        // nothing adds to gold any more: what is found is what there is
      if (n <= 0) return 0;
      this.run.gold += n; this.run.goldEarned += n;
      if (x !== undefined) this.sim.emit({ t: 'coin', x, y, n });
      return n;
    }
    // put n of an item in the backpack; whatever does not fit is sold on the spot for a little gold. Returns how many fit.
    addCons(id, n, quiet) {
      n = n || 1;
      const have = this.run.cons[id] || 0;
      const room = have > 0 || this.bagCount() < this.bagCap ? Math.max(0, BAL.STACK - have) : 0, take = Math.min(n, room);
      if (take > 0) { this.run.cons[id] = have + take; this.syncSlots(); }
      if (take < n) {
        const gold = this.addGold(Math.round(G.CONSUMABLES[id].price * 0.35 * (n - take)));
        if (!quiet) this.toast('Backpack full: ' + G.CONSUMABLES[id].name + ' sold, +' + gold + ' gold', 'gold');
      }
      return take;
    }

    // ---------------------------------------------------------------- run setup
    // Three random starting companies of the same worth: three or four common soldiers, and whatever gold was not
    // spent on them. Always at least one who can hold a line, and a marksman in at least one of the three. A kind already
    // offered is less likely to be drawn again, so that all of them come up about as often (user, 2026-12-21).
    static rollCompanies(seed) {
      const SEEN = 0.15;      // how much less likely, each time it has been offered
      const rng = new U.RNG(((seed >>> 0) ^ 0x51ed270b) >>> 0);
      const pool = G.STARTERS;
      const front = pool.filter(id => G.UNITS[id].role === 'tank' || G.UNITS[id].role === 'melee');
      const far = pool.filter(id => G.UNITS[id].range > 60);
      const out = [], lead = front.slice(), used = {};
      const draw = (ids, cnt) => rng.weighted(ids, id => (front.indexOf(id) >= 0 ? 0.55 : 1) * Math.pow(SEEN, (used[id] || 0) + (cnt[id] || 0)));      // (one of them leads each company already)
      while (lead.length > 3) lead.splice(Math.floor(rng.next() * lead.length), 1);      // three different kinds to lead them
      for (const id of lead) used[id] = 1;
      for (let k = 0; k < 3; k++) {
        let units, spent, guard = 0;
        const first = lead.splice(Math.floor(rng.next() * lead.length), 1)[0];
        used[first]--;      // (it was held back for this one)
        const needFar = k === 2 && !out.some(o => o.units.some(id => far.indexOf(id) >= 0));
        do {
          units = []; spent = 0;
          const budget = rng.range(100, BAL.START_VALUE - 25), cnt = {};
          const add = id => { units.push(id); spent += G.UNITS[id].cost; cnt[id] = (cnt[id] || 0) + 1; };
          add(first);
          if (needFar) add(draw(far, cnt));
          for (let i = 0; i < 40 && units.length < 4; i++) {
            const ok = pool.filter(id => G.UNITS[id].cost <= budget - spent && (cnt[id] || 0) < 2);
            if (!ok.length) break;
            add(draw(ok, cnt));
          }
        } while ((units.length < 3 || out.some(o => o.units.slice().sort().join() === units.slice().sort().join())) && guard++ < 60);
        for (const id of units) used[id] = (used[id] || 0) + 1;
        units.sort((a, b) => G.UNITS[b].cost - G.UNITS[a].cost);
        out.push({ id: 'c' + k, name: 'Company ' + (k + 1), units, gold: BAL.START_VALUE - spent, value: BAL.START_VALUE, relic: null, kit: { sip: 1, bandage: 1 } });      // every company sets out with one draught and one roll of bandages
      }
      for (const o of out) o.gold += BAL.START_BONUS;      // a little more for each, on top (user, 2026-12-21)
      out.sort((a, b) => a.gold - b.gold);      // laid out by the gold they come with, the least on the left (user, 2026-12-19)
      return out;
    }
    newRun(seed, wb, keep) {      // keep: what a retry carries back to the start (poi.js retry)
      seed = (seed || (Date.now() & 0x7fffffff)) >>> 0;
      G.rng = new U.RNG(seed ^ 0x9e3779b9);
      this.run = {
        seed, rng: new U.RNG(seed), lands: (function () { const r = new U.RNG(seed ^ 0x51ed27); return G.BIOMES.map(function () { return r.next() < 0.5 ? 1 : 0; }); })(), landLock: G.devLands ? G.devLands() : null, gold: wb.gold, cap: BAL.START_CAP, relics: [], cons: Object.assign({}, wb.kit || {}), stage: {},
        roster: [], fallen: [], legsDone: 0, biome: 0, cycle: 0, dist: 0, time: 0, kills: 0, goldEarned: 0, lost: 0, bosses: 0, recruited: 0, capBought: 0,
        debts: [], debtN: 0, invests: [], investN: 0, calls: [], callPaid: [], mods: {}, bless: { dmg: 0, hp: 0, as: 0, acd: 0, crit: 0 }, blessN: 0, warband: wb.id, lastPoi: [], trail: [], usedEvents: [], phoenixUsed: false, champs: 0,
      };
      if (keep) Object.assign(this.run, keep);
      this.ckpts = [{ land: 0, legs: 0, poi: null, start: { seed, wb: JSON.parse(JSON.stringify(wb)) } }]; this.fallAsk = false; this.recallT = 0;      // the first land begins here, for a retry (poi.js retry)
      this.sim = new G.Sim(this); this.leg = null; this.prevSite = null;
      this.panels = []; this.muster = null; this.roads = null; this.fight = null; this.waveId = 0; this.obsChunk = null;
      if (wb.relic) this.run.relics.push({ id: wb.relic, c: 0 });
      this.refreshRelics();
      for (const t of wb.units) this.addRecruit(t, 1, true);
      this.formUp();
      this.snapToSlots();
      this.startLeg({ danger: 1, mod: null, poi: 'camp', known: true });      // the first stop is always the campsite, and no other ever is (user, 2026-12-21)
      // the opening: the view starts close on the squad as it steps off - as close as shows all of it, up to 2.1 - and
      // eases out to the march view (sim.intro); the first warband waits until a few seconds after that (introHold)
      const sim = this.sim, shot = sim.frameSquad(2.1);
      sim.intro = { t: 0, hold: 1.2, dur: 2.6, z0: shot.z, p0: shot.pan };
      this.introHold = sim.intro.hold + sim.intro.dur + 3;
      this.fire('start');
    }
    snapToSlots() {
      const p = {};
      for (const u of this.run.roster) { this.sim.slotPos(u, p); u.x = p.x; u.y = p.y; u.sx = p.x; u.sy = p.y; u.kx = 0; u.ky = 0; }
    }

    // ---------------------------------------------------------------- roster
    addRecruit(type, level, quiet, extra) {
      const run = this.run;
      const name = this.pickName();
      const u = this.sim.addPlayer(type, Object.assign({ level: level || 1, name }, extra || {}));
      run.roster.push(u);
      u.slot = this.freeSlotFor(u);
      run.recruited++;
      this.sim.recalcTeam();
      u.hp = u.maxHp;
      this.updateFrontRow();
      if (!quiet) this.toast(name + ' the ' + G.kindName(u.def) + ' joins', 'good');
      if (this.state === 'poi') this.enterLeft(u);
      return u;
    }
    // a soldier who joins at a stop walks in from the left edge of the field to their post
    enterLeft(u) {
      const p = {}; this.sim.slotPos(u, p);
      u.x = this.sim.anchor.x - 470 - (u.r || 12); u.y = p.y; u.face = 0;
    }
    pickName() {
      const used = this.run.roster.map(u => u.name);
      const c = G.NAMES.filter(n => used.indexOf(n) < 0);
      const list = c.length ? c : G.NAMES;
      return list[Math.floor(this.run.rng.next() * list.length)];
    }
    removeUnit(u) {
      const ro = this.run.roster, i = ro.indexOf(u);
      if (i >= 0) ro.splice(i, 1);
      this.updateFrontRow();
    }
    // a soldier can be sent away at a stop, for nothing (user, 2026-12-19: sold for half its price before)
    sellPrice(u) { return 0; }
    // what a soldier who goes on living leaves behind in the Metrics (user, 2026-12-21: every number checked)
    tallyLeft(u) { if (u.mt) (this.run.left || (this.run.left = [])).push({ name: u.name, type: u.def.id, mt: u.mt, bn: this.run.battleN || 0 }); }
    dismiss(u) {
      if (this.run.roster.length <= 1) return false;
      this.tallyLeft(u);
      this.removeUnit(u);
      u.dead = true;
      const us = this.sim.units, i = us.indexOf(u);
      if (i >= 0) us.splice(i, 1);
      this.sim.recalcTeam();
      return true;
    }
    // soldiers do not level: a unit only gets stronger by being tempered at a forge (or by what the whole company earns)
    temper(u, n) {
      const f = u.hp / u.maxHp;
      u.forge = Math.min(3, (u.forge || 0) + (n || 1));
      this.sim.recalc(u); u.hp = u.maxHp * f;
      this.sim.emit({ t: 'levelup', x: u.x, y: u.y, r: u.r });
    }
    transform(u, type) {
      const d = G.UNITS[type], f = u.hp / u.maxHp;
      u.def = d; u.r = d.r; u.mass = d.mass; u.flying = !!d.flying; u.grown = 0;
      u.abT = d.abils.map(a => a.cd * 0.5);
      this.sim.recalc(u);
      u.hp = u.maxHp * f;
    }

    // ---------------------------------------------------------------- legs & waves
    enemyPool(leg) {
      const run = this.run, b = leg.biome;
      let ids = b.enemies.filter(id => run.cycle > 0 || G.ENEMIES[id].u <= leg.li);
      if (!ids.length) ids = b.enemies.slice(0, 2);
      return ids.map(id => G.ENEMIES[id]);
    }
    // where a stage's stop stands (a fixed place in the world, ahead of where the column will halt)
    siteOf(leg) {
      if (!leg || leg.skirmish || !leg.road || !leg.length || !(leg.isBoss || leg.road.poi)) return null;
      if (leg.siteWy == null) leg.siteWy = this.sim.anchor.y - leg.length + leg.dist - this.sim.scroll - 120;
      return { type: leg.isBoss ? 'sanctuary' : leg.road.poi, wy: leg.siteWy, biome: leg.biome, leg };
    }
    keepSite() { const s = this.siteOf(this.leg); if (s) this.prevSite = s; else if (!this.leg || !this.leg.skirmish) this.prevSite = null; this.obsChunk = null; }
    startLeg(road) {
      this.keepSite();
      const run = this.run, n = run.legsDone, sim = this.sim;
      const li = n % BAL.LEGS_PER_BIOME, isBoss = li === BAL.LEGS_PER_BIOME - 1;
      const leg = this.leg = {
        n, li, isBoss, biome: this.biome, length: isBoss ? BAL.BOSS_LEG_LEN : BAL.LEG_LEN, dist: 0, waves: [], road,
        hazT: 6 + run.rng.next() * 6, ambient: { alive: 0, spawned: true, cleared: false, ambient: true }, bossUnit: null, guardUnit: null, skirmish: false, hpMul: 1, dmgMul: 1, done: false,
      };
      (run.roadD || (run.roadD = []))[n] = isBoss ? 2 : road.danger;      // how dangerous each road was, for the colours of the rail beside the squad
      this.buildLegWaves(leg);
      sim.recalcTeam();
      sim.marchOn = true;
      run.phoenixUsed = false;
      this.state = 'march';
      this.fire('leg', leg);
    }
    // how a road's strength is met: so many bodies' worth (Bu), and how tough each of them is
    scaleOf(leg, B, danger) {
      const pool = this.enemyPool(leg);
      let avg = 0, ws = 0;
      for (const d of pool) { const wt = Math.pow(d.cost, -0.85); avg += d.cost * wt; ws += wt; }
      avg /= ws;
      const r = Math.max(1, B / (BAL.maxUnits(leg.n) * (BAL.DANGER_CAP[danger] || 1) * avg));
      const cyc = 1 + 0.35 * this.run.cycle;
      return { pool, Bu: B / r, hp: BAL.hpMul(leg.n) * Math.pow(r, 1.1) * cyc, dmg: BAL.dmgMul(leg.n) * Math.pow(r, 0.9) * (1 + 0.15 * this.run.cycle) };
    }
    scaleFor(leg, B) {
      const s = this.scaleOf(leg, B, leg.road.danger);
      leg.hpMul = s.hp; leg.dmgMul = s.dmg; leg.pool = s.pool;
      return s.Bu;
    }
    // the item that drops on road n: the land's five are drawn together as it is entered, one from each row of G.LOOT_ROWS
    lootFor(n) {
      const run = this.run, rng = run.rng, N = BAL.LEGS_PER_BIOME, land = Math.floor(n / N);
      if (!run.loot || run.loot.land !== land) {
        const ids = [];
        for (const row of G.LOOT_ROWS) ids.push(rng.pick(row.filter(id => ids.indexOf(id) < 0)));
        const holy = G.unholyLand(this.biome);
        if (holy) ids[2] = 'holywater';      // (costs what the others in its row do)
        const out = rng.shuffle(ids), at = out.indexOf('holywater');
        if (at === N - 1) { const k = rng.int(0, N - 2); out[at] = out[k]; out[k] = 'holywater'; }      // in time to be used on what it is for
        run.loot = { land, ids: out };
      }
      return run.loot.ids[n % N];
    }
    // what an enemy carried is won as it falls, but kept until its battle is over, clear of the fighting (user, 2026-12-21)
    dropLoot(t) {
      const id = t.loot, leg = this.leg; t.loot = null;
      if (id && leg && leg.loot === id) leg.lootDue = true;
    }
    // into the backpack, from where the last of them fell: the interface shows it fall and fly there (ui_stop.js lootFx)
    giveLoot(t) {
      const leg = this.leg, id = leg.loot;
      if (!id) return;
      leg.loot = null; leg.lootDue = false;
      this.addCons(id, 1, true);
      this.fire('loot', { id, x: t.x, y: t.y, r: t.r });
    }
    buildLegWaves(leg) {
      const run = this.run, rng = run.rng, n = leg.n, road = leg.road, L = leg.length;
      let B = BAL.budget(n) * BAL.DANGER[road.danger] * (leg.biome.tm || 1);    // tm: some lands are simply harder country
      if (run.mods.comet > 0) B *= 1.2;
      if (run.mods.escort > 0) B *= 1.25;
      const Bu = this.scaleFor(leg, B);
      leg.budgetU = Bu;
      const pool = leg.pool;
      const has = c => pool.some(d => d.grp === c);
      const flank = () => rng.pick(['left', 'right', 'top']);
      // Every stage is a string of separate battles. Each warband is one battle with a fixed number of enemies: an
      // opening pack and a reserve that keeps coming until it is spent (see reserve and update). Nothing else turns
      // up between them, and the stage's last and largest fight waits at the end.
      const endAt = Math.max(0, L - BAL.END_LEAD);
      // extra champions: on perilous roads, when hunted, and now and then on an average road (never by chance on a quiet one)
      const wantElite = road.danger === 2 || run.mods.ambush > 0 || (road.danger === 1 && n >= 3 && rng.chance(0.15));
      if (leg.isBoss) {
        const boss = G.ENEMIES[leg.biome.boss];
        const rb = Math.max(0.2, BAL.BOSS_SHARE * (boss.bm || 1) * Bu / boss.cost);
        leg.bossHp = rb * BAL.BOSS_HP; leg.bossDmg = rb / BAL.BOSS_HP;
        leg.waves.push(this.makeWave(leg, rng.chance(0.5) ? 'warband' : 'pack', Bu * BAL.BOSS_LEAD[0], L * rng.range(0.05, 0.3)));
        leg.waves.push(this.makeWave(leg, 'warband', Bu * BAL.BOSS_LEAD[1], L * rng.range(0.4, 0.72)));
        const bw = this.makeWave(leg, 'warband', Bu * BAL.BOSS_ESCORT, endAt);
        bw.groups.unshift({ delay: 0, side: 'top', units: [{ type: boss.id, boss: true }] });
        bw.boss = true; bw.last = true;
        leg.waves.push(bw);
      } else {
        // the guardian of the stage: a champion and their following. A quiet road has none: its last fight is a plain warband
        const quiet = road.danger === 0;
        const gw = this.makeWave(leg, quiet ? 'warband' : 'elite', Bu * BAL.GUARD_SHARE, endAt);
        gw.last = true; gw.guard = !quiet;
        let left = Bu * (1 - BAL.GUARD_SHARE);
        let count = 2 + (n >= 4 && rng.chance(0.45) ? 1 : 0);      // fewer, longer battles: what a third warband would have been is in their reserves
        const shares = [];
        let tot = 0;
        for (let i = 0; i < count; i++) { const sh = 0.75 + rng.next() * 0.5; shares.push(sh); tot += sh; }
        // where along the stage each warband waits is rolled afresh for every stage of every march, but they are
        // spread along it: the road is cut into as many stretches as there are warbands and each waits somewhere in
        // the first three quarters of its own, so the first comes early and the march is never long without a fight
        const a0 = L * 0.04, a1 = Math.max(a0, endAt - 300);
        const ats = [], seg = (a1 - a0) / count;
        for (let i = 0; i < count; i++) ats.push(a0 + seg * (i + rng.range(0, 0.75)));
        const gap = L * (n < 3 ? 0.13 : n < 8 ? 0.07 : 0.03);
        for (let i = 1; i < count; i++) if (ats[i] - ats[i - 1] < gap) ats[i] = Math.min(a1, ats[i - 1] + gap);
        let gotWarband = false;
        for (let i = 0; i < count; i++) {
          const opts = [['warband', 36], ['pack', 18], ['pincer', n < 2 ? 0 : 12], ['horde', 12], ['heavies', has('heavy') ? 9 : 0], ['artillery', has('ranged') && n >= 1 ? 8 : 0]];
          let type = rng.weighted(opts, o => o[1])[0];
          if (i === count - 1 && !gotWarband) type = 'warband';
          if (type === 'warband') gotWarband = true;
          const at = ats[i];
          const b = left * shares[i] / tot;
          const late = n < 1 ? 0 : rng.int(0, 2);
          const w = this.makeWave(leg, type, b * (1 - 0.14 * late), at);
          for (let k = 0; k < late; k++) {
            const us = this.pickUnits(pool, ['flank', 'swarm', 'line'], b * 0.14, []);
            if (us.length) w.groups.push({ delay: rng.range(5, 16), side: flank(), units: us });
          }
          leg.waves.push(w);
        }
        if (wantElite) leg.waves.push(this.makeWave(leg, 'elite', Bu * 0.26, rng.range(L * 0.1, Math.max(L * 0.11, endAt - 250))));
        leg.waves.push(gw);
      }
      for (const w of leg.waves) this.reserve(leg, w);
      if (run.collect && !leg.isBoss) {      // where the road is emptiest before its last fight, so that theirs is a battle of its own
        for (; run.collect > 0; run.collect--) {      // a band for each debt left unpaid, each a battle of its own
        const ats = leg.waves.map(w => w.at).filter(a => a < endAt).concat([0, endAt]).sort((a, b) => a - b);
        let at = endAt / 2, gap = -1;
        for (let i = 1; i < ats.length; i++) if (ats[i] - ats[i - 1] > gap) { gap = ats[i] - ats[i - 1]; at = (ats[i] + ats[i - 1]) / 2; }
        leg.waves.push(this.collectWave(leg, at));
        }
      }
      leg.waves.sort((a, b) => a.at - b.at);
      // the road's one item, on an enemy picked from all who will come (never a collector)
      leg.loot = this.lootFor(n);
      { const all = []; for (const w of leg.waves) if (!w.collect) for (const g of w.groups) for (const s of g.units) all.push(s); if (all.length) rng.pick(all).loot = leg.loot; }
      // gold: spread the leg's purse over everything that was built
      let sum = 0;
      for (const w of leg.waves) if (!w.collect) for (const g of w.groups) for (const s of g.units) sum += G.ENEMIES[s.type].cost * (s.champ ? BAL.CHAMP_COST : 1);
      leg.goldPer = BAL.gold(n) * BAL.DANGER_GOLD[road.danger] * (run.mods.comet > 0 ? 1.5 : 1) / Math.max(1, sum);
    }
    // The Moneylender's collectors, come for an unpaid debt: their chief and his band, all at once and from ahead, well over
    // what a champion's warband is on this road (COLLECT_SHARE of the road's strength against a champion's 0.26). They are
    // nobody's champions and carry no gold. They are as strong on a quiet road as on a perilous one: always what an average
    // road of that number would send, whatever else is on it (user, 2026-12-21).
    collectWave(leg, at) {
      const C = G.COLLECTORS, E = G.ENEMIES, as = this.scaleOf(leg, BAL.budget(leg.n), 1), Bu = as.Bu, units = [{ type: C.chief, lead: true }];
      const share = Bu * BAL.COLLECT_SHARE * (leg.n >= 20 ? BAL.COLLECT_LATE : 1), left = Math.max(0, share - E[C.chief].cost);
      let men = 0; for (const b of C.band) men += left * b[1] / E[b[0]].cost;
      const few = Math.min(1, (BAL.COLLECT_MAX - 1) / Math.max(1, men));
      for (const b of C.band) { const n = Math.max(b[0] === 'collector_enforcer' ? 2 : 1, Math.round(left * few * b[1] / E[b[0]].cost)); for (let i = 0; i < n; i++) units.push({ type: b[0] }); }
      // early on even the smallest band (the chief and four) is more than its share: each of them is then that much less
      let cost = 0; for (const s of units) cost += E[s.type].cost;
      const scale = few < 1 && share > cost ? Math.pow(share / cost, 0.75) : Math.sqrt(Math.min(1, share / cost));      // (too many to come: the rest of the strength goes into those who do, and somewhat less of it, for it counts for more in fewer men)
      return { scale, hpMul: as.hp, dmgMul: as.dmg, id: ++this.waveId, at, type: 'collect', groups: [{ delay: 0, side: 'top', units }], open: units.length, triggered: false, spawned: false, cleared: false, alive: 0, t: 0, elite: false, boss: false, collect: true };
    }
    pickUnits(pool, classes, budget, out) {
      const rng = this.run.rng;
      let c = pool.filter(d => classes.indexOf(d.grp) >= 0);
      if (!c.length) c = pool.filter(d => d.grp !== 'support');
      if (!c.length) c = pool;
      let left = budget, guard = 0;
      const mine = [];
      while (left > 0 && guard++ < 150) {
        const aff = c.filter(d => d.cost <= left * 1.35);
        if (!aff.length) break;
        const d = rng.weighted(aff, x => Math.pow(x.cost, -0.85));
        mine.push({ type: d.id }); left -= d.cost;
      }
      if (!mine.length && budget > 0.6) { let ch = c[0]; for (const d of c) if (d.cost < ch.cost) ch = d; mine.push({ type: ch.id }); }
      for (const m of mine) out.push(m);
      return out;
    }
    // A battle is an opening pack - usually the larger part, and always with its lord or champion - and a reserve
    // that comes on in ones, twos and threes from the top and the sides. The reserve is paced by the fight itself
    // (see update): the next lot is due after a few seconds, waits if the field is still as full as it was at the
    // start, and comes at once when few foes are left - so someone is always on the way until the reserve is spent.
    // From the eighth land on its lots are bigger and closer together (BAL.RES_LATE).
    reserve(leg, w) {
      const rng = this.run.rng, pend = [], late = this.run.cycle > 0 ? BAL.RES_LATE : null;
      const from = () => rng.pick(['left', 'right', 'top', 'top']);
      for (const g of w.groups) {
        if (g.delay > 4.5) { for (const s of g.units) pend.push(s); g.units = []; continue; }      // latecomers and flankers
        const can = g.units.filter(s => !s.boss && !s.champ);
        const frac = leg.n < 1 ? rng.range(0.1, 0.3) : late && late.frac ? rng.range(late.frac[0], late.frac[1]) : rng.chance(0.1) ? 0.15 : rng.range(0.32, 0.52);
        const k = Math.min(Math.round(can.length * frac), Math.max(0, g.units.length - 3));
        for (let i = 0; i < k; i++) { const s = can.splice(rng.int(0, can.length - 1), 1)[0]; g.units.splice(g.units.indexOf(s), 1); pend.push(s); }
      }
      w.groups = w.groups.filter(g => g.units.length);
      w.open = 0;
      for (const g of w.groups) w.open += g.units.length;
      if (!w.open && pend.length) { w.groups.push({ delay: 0, side: from(), units: pend.splice(0, Math.min(pend.length, 3)) }); w.open = w.groups[0].units.length; }
      for (let i = pend.length - 1; i > 0; i--) { const j = rng.int(0, i), t = pend[i]; pend[i] = pend[j]; pend[j] = t; }
      if (late) {
        let t = rng.range(late.first[0], late.first[1]);
        while (pend.length) {
          let size = Math.min(pend.length, rng.int(late.size[0], late.size[1]));
          if (pend.length - size > 0 && pend.length - size < late.size[0]) size = pend.length;      // no lot of one or two left trailing behind
          w.groups.push({ delay: t, side: from(), units: pend.splice(0, size), strag: true });
          t += rng.range(late.gap[0], late.gap[1]);
        }
        return;
      }
      let t = rng.range(4, 8);
      while (pend.length) {
        const r = rng.next(), size = Math.min(pend.length, r < 0.45 ? 1 : r < 0.8 ? 2 : 3);
        w.groups.push({ delay: t, side: from(), units: pend.splice(0, size), strag: true });
        t += rng.chance(0.25) ? rng.range(1, 2.5) : rng.range(3, 7);
      }
    }
    makeWave(leg, type, budget, at) {
      const rng = this.run.rng, pool0 = leg.pool;
      let pool = pool0;
      if (this.run.cycle > 0 && rng.chance(0.3)) {                 // later cycles: warbands of mixed origin
        const ob = rng.pick(G.BIOMES);
        pool = pool0.concat(ob.enemies.map(id => G.ENEMIES[id]));
      }
      const w = { id: ++this.waveId, at, type, groups: [], triggered: false, spawned: false, cleared: false, alive: 0, t: 0, elite: false, boss: false };
      const side = () => (rng.chance(0.5) ? 'left' : 'right');
      switch (type) {
        case 'pack': w.groups.push({ delay: 0, side: side(), units: this.pickUnits(pool, ['flank', 'swarm', 'line'], budget, []) }); break;
        case 'pincer':
          w.groups.push({ delay: 0, side: 'left', units: this.pickUnits(pool, ['flank', 'swarm', 'line'], budget * 0.5, []) });
          w.groups.push({ delay: rng.range(0, 4), side: 'right', units: this.pickUnits(pool, ['flank', 'swarm', 'line'], budget * 0.5, []) });
          break;
        case 'horde': { const u = this.pickUnits(pool, ['swarm', 'line'], budget * 0.85, []); this.pickUnits(pool, ['ranged'], budget * 0.15, u); w.groups.push({ delay: 0, side: 'top', units: u }); break; }
        case 'heavies': { const u = this.pickUnits(pool, ['heavy'], budget * 0.7, []); this.pickUnits(pool, ['support', 'ranged'], budget * 0.3, u); w.groups.push({ delay: 0, side: 'top', units: u }); break; }
        case 'artillery': { const u = this.pickUnits(pool, ['line', 'swarm'], budget * 0.4, []); this.pickUnits(pool, ['ranged'], budget * 0.6, u); w.groups.push({ delay: 0, side: 'top', units: u }); break; }
        case 'elite': {
          let c = pool.filter(d => d.cost * BAL.CHAMP_COST <= budget * 0.75 && d.grp !== 'swarm' && !d.suicide);
          if (!c.length) c = pool.filter(d => !d.suicide);
          let ch = c[0];
          for (const d of c) if (d.cost > ch.cost || (d.cost === ch.cost && rng.chance(0.5))) ch = d;
          if (rng.chance(0.35)) ch = rng.pick(c);
          const af = rng.pick(G.AFFIXES);
          const u = [{ type: ch.id, champ: af.id }];
          this.pickUnits(pool, ['line', 'swarm', 'ranged', 'flank'], Math.max(0, budget - ch.cost * BAL.CHAMP_COST), u);
          w.groups.push({ delay: 0, side: rng.chance(0.6) ? 'top' : side(), units: u });
          w.elite = true;
          break;
        }
        default: {
          const u = this.pickUnits(pool, ['line', 'swarm'], budget * 0.55, []);
          this.pickUnits(pool, ['ranged'], budget * 0.27, u);
          this.pickUnits(pool, ['support', 'heavy'], budget * 0.18, u);
          if (leg.n >= 4 && rng.chance(0.3) && u.length > 5) {
            const k = Math.max(1, Math.floor(u.length * 0.25));
            w.groups.push({ delay: rng.range(4, 8), side: side(), units: u.splice(0, k) });
          }
          w.groups.push({ delay: 0, side: 'top', units: u });
        }
      }
      w.groups = w.groups.filter(g => g.units.length);
      return w;
    }
    spawnGroup(w, g) {
      const sim = this.sim, leg = this.leg, rng = this.run.rng, an = sim.anchor;
      g.spawned = true;
      if (g.side !== 'top' && !g.units.some(s => s.boss)) this.fire('wild', g.side);      // foes from the side: heard in the wild before they are seen (user, 2026-12-20)
      const defs = g.units.map(s => G.ENEMIES[s.type]);
      let minSpd = 999;
      for (const d of defs) if (d.speed < minSpd) minSpd = d.speed;
      const grp = { rel: false, spd: Math.max(44, minSpd) };
      const order = g.units.map((s, i) => i).sort((a, b) => rowOf(defs[a]) - rowOf(defs[b]));
      const rows = [[], [], []];
      for (const i of order) rows[rowOf(defs[i])].push(i);
      const cx = g.side === 'top' ? CFG.W / 2 + rng.range(-200, 200) : 0;
      const cy = an.y + rng.range(-290, -70);
      for (let r = 0; r < 3; r++) {
        const row = rows[r], m = row.length;
        for (let k = 0; k < m; k++) {
          const s = g.units[row[k]], d = defs[row[k]];
          const sp = Math.max(22, d.r * 2.3);
          let x, y;
          if (g.side === 'top') {
            x = U.clamp(cx + (k - (m - 1) / 2) * sp + rng.range(-6, 6), 20 + d.r, CFG.W - 20 - d.r);
            y = sim.spawnTop() - 130 - r * 69 - rng.range(0, 20) - Math.floor(k / 18) * 45;      // rows as far apart as the bodies are big
          } else {
            const off = Math.max(30 + d.r + r * 66 + rng.range(0, 18), sim.spawnSideG() + d.r + 14 + r * 66);      // off the field, out of the game's own sight, however big
            x = g.side === 'left' ? -off : CFG.W + off;
            y = cy + (k - (m - 1) / 2) * sp + rng.range(-6, 6);
          }
          const o = { hpMul: w.hpMul || leg.hpMul, dmgMul: w.dmgMul || leg.dmgMul, wave: w, grp };      // (the collectors bring their own)
          if (s.champ) o.champ = G.AFFIXES.find(a => a.id === s.champ);
          if (w.scale) { o.hpMul *= w.scale; o.dmgMul *= w.scale; }
          if (s.boss) { o.hpMul *= leg.bossHp || 1; o.dmgMul *= leg.bossDmg || 1; o.grp = null; x = CFG.W / 2; y = sim.spawnTop() - 190; }
          const u = sim.spawnEnemy(s.type, x, y, o);
          { const ex = sim.spawnExtra(); if (g.side === 'top' || s.boss) u.hurry = ex.top; else if (ex.side > 0) { u.emerge = 1; u.born = 0; } }
          u.goldVal = w.collect ? 0 : d.cost * (s.champ ? BAL.CHAMP_COST : 1) * leg.goldPer;
          if (s.loot) u.loot = s.loot;
          if (s.lead) this.fire('collectors', u);
          if (s.boss) { leg.bossUnit = u; this.fire('boss', u); }
          if (s.champ) { if (w.guard && !leg.guardUnit) leg.guardUnit = u; this.fire('champion', u, w); }
        }
      }
    }
    // boss "call for help" and similar mid-fight reinforcements
    reinforce(src, types, n) {
      const sim = this.sim, rng = this.run.rng, an = sim.anchor, leg = this.leg;
      const side = rng.pick(['left', 'right', 'top']);
      if (side !== 'top') this.fire('wild', side);
      const grp = { rel: true, spd: 999 };
      for (let i = 0; i < n; i++) {
        const type = types[i % types.length];
        let x, y;
        if (side === 'top') { x = rng.range(160, CFG.W - 160); y = sim.spawnTop() - 110 - rng.range(0, 60); }
        else { const r = (G.ENEMIES[type] || { r: 30 }).r, off = Math.max(r + 20 + rng.range(0, 50), sim.spawnSideG() + r + 14); x = side === 'left' ? -off : CFG.W + off; y = an.y + rng.range(-260, 40); }
        const u = sim.spawnEnemy(type, x, y, { hpMul: leg.hpMul, dmgMul: leg.dmgMul, wave: src.wave, grp, summon: true });
        u.goldVal = 0; { const ex = sim.spawnExtra(); if (side === 'top') u.hurry = ex.top; else if (ex.side > 0) { u.emerge = 1; u.born = 0; } }
      }
    }
    spawnHazard() {
      const hz = this.leg.biome.hazard;
      if (!hz) return;
      const sim = this.sim, rng = this.run.rng, an = sim.anchor, dm = this.leg.dmgMul;
      const ro = this.run.roster.filter(u => !u.dead);
      if (!ro.length) return;
      const u = rng.pick(ro);
      const z = { kind: hz.look || hz.kind, r: hz.r, neutral: true, native: true, warn: hz.warn || 1.6, side: -1, src: null, burst: {} };
      const b = z.burst;
      z.x = U.clamp(u.x + rng.range(-50, 50), 40, CFG.W - 40); z.y = u.y + rng.range(-50, 50);
      if (hz.dmg) b.dmg = hz.dmg * dm;
      if (hz.pct) b.pct = hz.pct;
      if (hz.fear) b.fear = hz.fear;
      if (hz.burn) b.burn = [hz.burn[0] * dm, hz.burn[1], hz.burn[2] || 0];
      if (hz.poison) b.poison = [hz.poison[0] * dm, hz.poison[1], hz.poison[2] || 0];
      if (hz.slow) b.slow = hz.slow;
      if (hz.root) b.root = hz.root;
      if (hz.pull) b.pull = hz.pull;
      if (hz.air) b.air = true;
      if (hz.stun) b.stun = hz.stun;
      if (hz.silence) b.silence = hz.silence;
      if (hz.kind === 'blizzard' || hz.kind === 'rift' || hz.wide) { z.x = an.x + rng.range(-150, 150); z.y = an.y + rng.range(-130, 70); }
      sim.addZone(z);
    }

    // ---------------------------------------------------------------- sim host callbacks
    tryPhoenix(u) {
      return false;                        // nothing cheats death any more
    }
    onAfflict(u, id) { this.toast(u.name + ': ' + G.AFFLICTIONS[id].name, 'bad'); }
    onKill(src, t) { }                     // a soldier's kill: nothing acts on it now (the sim still calls it)
    onEnemyKilled(e, killer) {
      const run = this.run, rng = G.rng, d = e.def;
      run.kills++;
      if (d.boss || e.champ) {
        // a Chronicler's Quill writes down every champion and lord slain while it is carried
        let quill = false;
        for (const r of run.relics) if (r.id === 'chronicler_quill' && (r.k || 0) < 25) { r.k = (r.k || 0) + 1; quill = true; }
        if (quill) this.refreshRelics();
      }
      if (d.boss) {
        this.addGold(this.lordGold(), e.x, e.y);
      } else if (e.champ) {
        run.champs++;
        this.addGold((e.goldVal || 0) + 14 + 2 * this.leg.n, e.x, e.y);
        if (e.wave && e.wave.bounty) this.addGold(40 + 8 * this.leg.n, e.x, e.y);
      } else {
        if (e.goldVal > 0 && rng.next() < 0.55) this.addGold(e.goldVal / 0.55, e.x, e.y);
      }
    }
    onUnitDown(u) {
      this.run.downs = (this.run.downs || 0) + 1;
      this.toast(u.name + ' is down', 'bad');
      this.fire('down', u);
      this.martyr();
      this.sim.recalcTeam();
    }
    // a Martyr's Reliquary: whenever a soldier goes down or falls, the rest are healed and fight harder for a while (user, 2026-12-20: it waited for a death before)
    martyr() { if (this.g('martyr')) for (const v of this.run.roster) { if (v.dead) continue; this.sim.heal(null, v, v.maxHp * 0.03); this.sim.might(v, 1.08, 3); } }
    onUnitUp(u, clean) {
      if (!clean) this.sim.afflict(u, G.INJURIES[Math.floor(G.rng.next() * G.INJURIES.length)]);
      this.fire('up', u);
      this.sim.recalcTeam();
    }
    onUnitLost(u) {
      const run = this.run;
      run.lost++;
      run.fallen.push({ name: u.name, type: u.def.id, level: u.level, leg: run.legsDone, forge: u.forge, mt: u.mt || null, bn: run.battleN || 0 });
      this.removeUnit(u);
      this.toast(u.name + ' the ' + G.kindName(u.def) + ' has fallen', 'bad');
      this.fire('lost', u);
      this.martyr();
      this.sim.recalcTeam();
    }
    onWaveCleared(w) {
      if (w.ambient) return;
      this.fire('wavecleared', w);
    }

    // ---------------------------------------------------------------- frame update
    // Recall's Instant: the squad back at its posts at once (Sim.recall); its Form: the squad set down in a formation
    // (Sim.formPlace). Only on the march, then BAL.RECALL_CD seconds of it before either again; every stop makes it
    // ready again (poi.js arrive). Each returns how many soldiers were moved.
    canRecall() { return this.state === 'march' && !!this.sim && !(this.recallT > 0); }
    recall() {
      if (!this.canRecall()) return 0;
      const n = this.sim.recall();
      if (n) this.recallT = BAL.RECALL_CD;
      return n;
    }
    formRecall(id, x, y, ang) {
      if (!this.canRecall()) return 0;
      const n = this.sim.formPlace(id, x, y, ang);
      if (n) this.recallT = BAL.RECALL_CD;
      return n;
    }
    update(dt) {
      if (this.state !== 'march') return;
      const sim = this.sim, run = this.run, leg = this.leg;
      sim.step(dt);
      run.time += dt;
      if (this.recallT > 0) this.recallT -= dt;      // Recall recharges with the march's own time: faster at 2x and 3x, not at all while paused
      if (leg.lootDue && !sim.combat && sim.enemyCount === 0) { const f = sim.lastFell; this.giveLoot(f ? { x: f.x, y: f.wy + sim.scroll, r: f.r } : { x: sim.anchor.x, y: sim.anchor.y - 90, r: 12 }); }
      if (this.introHold > 0) this.introHold -= dt;
      if (sim.moved > 0) { leg.dist += sim.moved; run.dist += sim.moved; }
      // One battle at a time. A warband is sprung by distance, but never while another battle is still being fought,
      // and never within a few seconds of the field being cleared - time to redress the ranks and dig through the
      // supplies. At the stage's end whatever is still owed comes on, one battle after another.
      // Within a battle the reserve keeps coming until it is spent: the next lot when it is due (unless the field is
      // still as full as the opening pack made it), or at once when only a few foes are left.
      const atEnd = leg.dist >= leg.length;
      let busy = sim.enemyCount > 0, pending = false;
      // with nobody hurt there is nothing to wait for, and the column steps out at a quick march; while anyone is still
      // getting their health back (or lying where they fell) it keeps its usual pace
      let hale = !busy && !sim.combat && !sim.downed.length;
      if (hale) for (const u of sim.units) if (u.team === 0 && !u.dead && !u.summon && u.hp < u.maxHp * 0.995) { hale = false; break; }
      sim.quick = hale ? BAL.QUICK_MARCH : 1;
      for (let i = 0; i < leg.waves.length; i++) { const w = leg.waves[i]; if (w.triggered && !w.spawned) { busy = true; break; } }
      const hold = busy || this.introHold > 0 || sim.calmT < (atEnd ? 1.5 : BAL.MIN_CALM);
      let allSpawned = true;
      for (let i = 0; i < leg.waves.length; i++) {
        const w = leg.waves[i];
        if (!w.triggered) {
          if ((leg.dist >= w.at || atEnd) && !hold && !busy) { w.triggered = true; sim.quick = 1; w.t = 0; w.next = 0; busy = true; } else { allSpawned = false; continue; }
        }
        if (!w.spawned) {
          w.t += dt;
          let all = true;
          const ec = sim.enemyCount, full = Math.max(3, w.open || 0), low = Math.max(2, Math.ceil((w.open || 0) * 0.3));
          for (const g of w.groups) {
            if (g.spawned) continue;
            let go = g.delay <= 0 || !g.strag ? w.t >= g.delay : false;
            if (!go && g.strag && w.t >= w.next) go = ec === 0 ? w.t > 1 : ec <= low ? w.t > 1.5 : w.t >= g.delay && ec < full;
            if (go) { if (g.strag) w.next = w.t + (run.cycle > 0 && BAL.RES_LATE ? BAL.RES_LATE.next : 1.6); this.spawnGroup(w, g); } else all = false;
          }
          if (all) { w.spawned = true; if (w.alive <= 0) { w.cleared = true; } }
          else { allSpawned = false; pending = true; }
        }
      }
      sim.reserves = pending;            // the battle is not over while its reserve is still to come
      if (leg.biome.hazard && !leg.skirmish && sim.combat) {          // the land only strikes while a battle is being fought
        leg.hazT -= dt;
        if (leg.hazT <= 0) { const e = leg.biome.hazard.every; leg.hazT = run.rng.range(e[0], e[1]) / (leg.road.danger === 2 ? 1.3 : 1); this.spawnHazard(); }
      }
      // the squad is wiped out - unless a summons still stands for it: the battle is not lost while one fights on, and if it
      // wins, the fallen get up (it stands over them until they do, sim.js)
      let alive = 0;
      for (const u of run.roster) if (!u.dead) alive++;
      if (alive === 0) for (const u of sim.units) if (u.called && !u.dead) { alive = 1; break; }
      if (alive === 0) { for (const u of run.roster) if (u.down) { u.down = false; run.lost++; } this.fall(); return; }
      // end of the leg
      if (leg.dist >= leg.length) {
        sim.marchOn = false;
        if (allSpawned && sim.enemyCount === 0 && !leg.done) {
          leg.endT = (leg.endT || 0) + dt;
          if (leg.endT > (this.lootFly ? 5 : 1.2)) { leg.done = true; this.arrive(); }      // (lootFly: an item is on its way to the backpack, and the stop waits for it)
        }
      }
      this.syncObstacles();
    }
    // rocks and trees are generated per 400px of road; keep the stretch around the column loaded
    syncObstacles() {
      const sim = this.sim, ci = Math.floor((sim.anchor.y - sim.scroll) / 400);
      if (ci !== this.obsChunk) { this.obsChunk = ci; sim.obstacles = this.obstaclesAround(ci); }
    }
    chunkObstacles(ci) {
      const seed = (this.run.seed ^ Math.imul(ci, 0x9E3779B1)) >>> 0;
      const out = [], n = 2 + Math.floor(U.hash(seed) * 3);
      for (let i = 0; i < n; i++) {
        const h1 = U.hash(seed + i * 7 + 1), h2 = U.hash(seed + i * 13 + 2), h3 = U.hash(seed + i * 17 + 3), h4 = U.hash(seed + i * 23 + 4);
        const leftSide = h1 < 0.5, r = 13 + h4 * 16;
        const span = CFG.W / 2 - 320 - r;                       // the road itself (and the column on it, giants on the outer posts too) is always clear
        const x = leftSide ? 30 + h2 * span : CFG.W - 30 - h2 * span;
        const wy = ci * 400 + 70 + h3 * 260;
        const o = { x, wy, y: wy + this.sim.scroll, r, tree: h4 > 0.45 };
        // keep clear lanes between obstacles so nothing gets pocketed
        let ok = true;
        for (const p of out) { const dx = p.x - o.x, dy = p.wy - o.wy, gap = p.r + o.r + 105; if (dx * dx + dy * dy < gap * gap) { ok = false; break; } }
        if (ok) out.push(o);
      }
      return out;
    }
    obstaclesAround(ci) {
      let out = [];
      for (let c = ci - 3; c <= ci + 2; c++) out = out.concat(this.chunkObstacles(c));
      // nothing grows where a stop stands
      const a = this.siteOf(this.leg), b = this.prevSite;
      if (a || b) out = out.filter(o => !(a && Math.abs(o.wy - a.wy) < 300 + o.r) && !(b && Math.abs(o.wy - b.wy) < 300 + o.r));
      return out;
    }

    // what was in effect when the march ended, as the Status panel shows it: kept with the score, for a leaderboard to show
    // what each march used (user, 2026-12-21). Small: ids and counts only
    effectsSnap() {
      const run = this.run, o = {};
      o.relics = (run.relics || []).map(r => { const x = { id: r.id }; if (r.c != null) x.c = r.c; if (r.k != null) x.k = r.k; if (G.pactDone(r)) x.done = 1; return x; });
      o.bless = {}; for (const k in run.bless || {}) if (run.bless[k]) o.bless[k] = run.bless[k];
      o.mods = run.mods || {}; o.invests = (run.invests || []).map(v => ({ amt: v.amt, due: v.due, big: !!v.big }));
      o.calls = (run.calls || []).slice(); o.cons = Object.assign({}, run.cons || {}); o.cap = run.cap;
      o.squad = (run.roster || []).map(u => ({ t: u.def.id, s: Math.round((u.scar || 0) * 100) / 100, a: u.affl || null }));
      // the march's standout: the soldier who dealt and healed the most over the whole march, fallen or not (its portrait
      // stands by the name on the boards; user, 2026-12-22)
      // And its outstanding soldiers, the standout first (user, 2026-12-22: the boards show them in place of the squad it ended
      // with): up to eight, each by what it did best against the most anyone did of it - damage dealt, healing done or damage
      // taken - so the most of each is always among them. t: its kind, k: what it did best (d, h, t, as the Metrics), v: how much
      const recs = [], mx = { d: 1, h: 1, t: 1 };
      const add = (type, mt) => { const m = mt && mt.r; if (!m) return; const v = { d: m.atk + m.abil + m.dot + m.sum + m.oth, h: m.heal, t: m.taken }; for (const k in mx) if (v[k] > mx[k]) mx[k] = v[k]; recs.push({ type, v }); };
      for (const u of run.roster || []) add(u.def.id, u.mt);
      for (const f of (run.fallen || []).concat(run.left || [])) add(f.type, f.mt);
      // (a measure no one did much of - a little life steal in a squad with no healer - is not the most of anything: each counts
      // against at least a fifth of the greatest of the three)
      const floor = Math.max(mx.d, mx.h, mx.t) * 0.2; for (const k in mx) if (mx[k] < floor) mx[k] = floor;
      let best = null;
      for (const r of recs) {
        r.k = 'd'; for (const q of ['h', 't']) if (r.v[q] / mx[q] > r.v[r.k] / mx[r.k]) r.k = q;
        r.s = r.v[r.k] / mx[r.k]; r.sum = r.v.d / mx.d + r.v.h / mx.h + r.v.t / mx.t;
        if (r.v.d + r.v.h > (best ? best.v.d + best.v.h : 0)) best = r;      // the standout: the most dealt and healed together
      }
      o.best = best ? best.type : null;
      const rest = recs.filter(r => r !== best && r.s >= 0.01).sort((a, b) => b.s - a.s || b.sum - a.sum);
      o.top = (best ? [best] : []).concat(rest).slice(0, 8).map(r => ({ t: r.type, k: r.k, v: Math.round(r.v[r.k]) }));
      return o;
    }
    // the squad has fallen. With this land's retry still unused (poi.js retry) whoever watches is asked first ('fall'), the
    // field held as it lies, and the march ends only if they will not (user, 2026-12-23)
    fall() {
      if (this.canRetry() && (this.handlers.fall || []).length) { this.state = 'over'; this.sim.marchOn = false; this.fallAsk = true; this.fire('fall'); return; }
      this.gameOver();
    }
    gameOver() {
      const run = this.run;
      this.state = 'over'; this.fallAsk = false;
      this.sim.marchOn = false;
      const sum = this.summary = {
        leagues: Math.round(this.leagues * 10) / 10, legs: run.legsDone, biome: this.biome.name, cycle: run.cycle, time: run.time, kills: run.kills,
        gold: run.goldEarned, lost: run.lost, bosses: run.bosses, recruited: run.recruited, champs: run.champs,
        fx: this.effectsSnap(), seed: run.seed, daily: run.daily || null, unranked: !!run.unranked, ver: G.SAVE_V,
      };
      this.fire('over', sum);
    }
  }

  function rowOf(d) { return d.grp === 'ranged' || d.grp === 'support' ? 2 : d.grp === 'heavy' ? 1 : 0; }

  G.Game = Game;
  G.DANGER_NAME = DANGER_NAME;
})(typeof window !== 'undefined' ? window : globalThis);
