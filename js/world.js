// NO ROAD BACK - the march director: run state, legs, waves, scaling, loot, experience. Headless-safe.
(function (root) {
  'use strict';
  const G = root.G || (root.G = {});
  const U = G.util, CFG = G.CFG;

  // ---------------- balance knobs ----------------
  const BAL = G.BAL = {
    LEG_LEN: 1900, BOSS_LEG_LEN: 1650, LEGS_PER_BIOME: 5,
    END_LEAD: 260,          // the last fight of a stage is sprung this far before its end
    GUARD_SHARE: 0.24,      // share of a stage's threat that waits at its end, led by a champion
    MIN_CALM: 5,          // after the field is cleared, nothing new is sprung for at least this long
    SATCHEL: 12,            // how many battle items and camp supplies the squad can carry
    START_CAP: 8, MAX_CAP: 30, ITEM_COST: 0.07,
    B0: 22, B1: 0.9, B2: 0.07, BG: 1.045, HPG: 1.02, DMGG: 1.012, G0: 60, G1: 11,
    budget: function (n) { return (BAL.B0 + BAL.B1 * n + BAL.B2 * n * n) * Math.pow(BAL.BG, n); },   // enemy threat budget of stage n (more bodies)
    hpMul: function (n) { return Math.pow(BAL.HPG, n); },                 // ...and every body gets a little tougher
    dmgMul: function (n) { return Math.pow(BAL.DMGG, n); },
    itemCost: function (n) { return 1 + BAL.ITEM_COST * n; },             // shop prices of items rise with every stage
    gold: function (n) { return BAL.G0 + BAL.G1 * n; },                   // expected gold dropped over stage n
    maxUnits: function (n) { return Math.min(130, 36 + n * 3); },         // body-count cap per leg (excess budget makes each enemy tougher)
    DANGER: [0.8, 1.0, 1.3], DANGER_GOLD: [0.85, 1.0, 1.25],
    BOSS_SHARE: 0.42,       // a boss is worth this share of its leg's whole threat budget...
    BOSS_HP: 2.1,          // ...skewed towards toughness, so the fight lasts
    BOSS_ESCORT: 0.1, BOSS_LEAD: [0.14, 0.18],
    CHAMP_COST: 2.1,
    RENOWN_NEED: 10, RENOWN_STEP: 4, RENOWN_CAP: 15, RENOWN_CHAMP: 1, RENOWN_GUARD: 2, RENOWN_BOSS: 4,    // renown for slaying champions, stage guardians and lords
    START_VALUE: 320,                                    // worth of every starting company (soldiers + gold)
  };

  G.ROAD_MODS = {
    ambush: { name: 'Ambush Alley', desc: 'Every attack comes from the flanks.' },
    narrow: { name: 'Narrow Pass', desc: 'Enemies can only come from ahead.' },
    night: { name: 'Night March', desc: 'Enemies move 20% faster. +25% gold.' },
    fog: { name: 'Fogbound', desc: 'All ranged attacks have 25% less range.' },
    horde: { name: 'Teeming', desc: 'Swarms of lesser foes.' },
    giants: { name: 'Big Game', desc: 'Fewer enemies, but every warband is led by a champion.' },
  };
  const DANGER_NAME = ['Quiet Road', 'King\'s Road', 'Perilous Road'];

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
    fire(ev, a, b) { const h = this.handlers[ev]; if (h) for (let i = 0; i < h.length; i++) h[i](a, b); }
    toast(text, kind) { this.fire('toast', text, kind || ''); }
    g(k) { return this.gsum[k] || 0; }
    get cap() { return Math.min(BAL.MAX_CAP, this.run.cap + this.g('cap') + (this.run.capExtra || 0)); }
    get biome() { return G.BIOMES[this.run.biome % G.BIOMES.length]; }
    get leagues() { return this.run.dist / CFG.LEAGUE; }

    refreshRelics() {
      this.liveRelics = this.run.relics.map(G.relicLive);
      if (this.run.bless) this.liveRelics.push({ mod: this.run.bless });   // permanent shrine blessings
      const s = {};
      for (const r of this.liveRelics) if (r.g) for (const k in r.g) s[k] = (s[k] || 0) + r.g[k];
      this.gsum = s;
      if (this.sim) { this.sim.marchSpeed = CFG.MARCH * (1 + this.g('march')); this.sim.recalcTeam(); }
    }
    hasRelic(id) { return this.run.relics.some(r => r.id === id); }
    addRelic(id, quiet) {
      const d = G.RELICS[id];
      this.run.relics.push({ id, c: 0 });
      if (id === 'pact_hunger') this.run.gold = 0;
      this.refreshRelics();
      if (!quiet) this.toast('Relic: ' + d.name, 'gold');
      this.fire('relic', id);
    }
    randomRelic(pool, n) {
      const have = this.run.relics.map(r => r.id);
      const c = (pool || G.RELIC_POOL).filter(id => have.indexOf(id) < 0);
      return this.run.rng.sample(c.length ? c : G.RELIC_POOL, n || 1);
    }
    // a random battle item or camp supply; rarer ones turn up more often the farther the march has come
    randomCons(rng, kind) {
      const n = this.run.legsDone;
      const ids = G.CONS_IDS.filter(id => !kind || G.CONSUMABLES[id].use === kind);
      return (rng || this.run.rng).weighted(ids, id => { const c = G.CONSUMABLES[id]; return c.w * (c.price >= 45 ? 0.6 + n * 0.03 : 1); });
    }
    get bagCap() { return BAL.SATCHEL + this.g('bag'); }
    bagCount() { let c = 0; const cs = this.run.cons; for (const k in cs) c += cs[k]; return c; }
    addGold(n, x, y) {
      n = Math.round(n * (1 + this.g('gold')));
      if (n <= 0) return 0;
      this.run.gold += n; this.run.goldEarned += n;
      if (x !== undefined) this.sim.emit({ t: 'coin', x, y, n });
      return n;
    }
    // put n of an item in the satchel; whatever does not fit is sold on the spot for a little gold. Returns how many fit.
    addCons(id, n, quiet) {
      n = n || 1;
      const room = Math.max(0, this.bagCap - this.bagCount()), take = Math.min(n, room);
      if (take > 0) this.run.cons[id] = (this.run.cons[id] || 0) + take;
      if (take < n) {
        const gold = this.addGold(Math.round(G.CONSUMABLES[id].price * 0.35 * (n - take) / (1 + this.g('gold'))));
        if (!quiet) this.toast('Satchel full: ' + G.CONSUMABLES[id].name + ' sold for ' + gold + ' gold', 'gold');
      }
      return take;
    }
    // Renown is how the company grows: champions, guardians and lords slain add to it, and every time it fills
    // another soldier may march under the banner.
    renownNeed() { return BAL.RENOWN_NEED + BAL.RENOWN_STEP * (this.run.cap - BAL.START_CAP); }
    renownMaxed() { return this.run.cap >= BAL.RENOWN_CAP; }
    addRenown(n) {
      const run = this.run;
      if (run.cap >= BAL.RENOWN_CAP) return;
      run.renown = (run.renown || 0) + n;
      let up = 0;
      while (run.cap < BAL.RENOWN_CAP && run.renown >= this.renownNeed()) { run.renown -= this.renownNeed(); run.cap++; up++; }
      if (run.cap >= BAL.RENOWN_CAP) run.renown = 0;
      if (up) { this.toast('Renown grows: +' + up + ' squad capacity', 'gold'); this.sim.recalcTeam(); }
    }

    // ---------------------------------------------------------------- run setup
    // Three random starting companies of the same worth: common soldiers (a veteran or two at most) and whatever
    // gold was not spent on them. Always at least one soldier who can hold a line.
    static rollCompanies(seed) {
      const rng = new U.RNG(((seed >>> 0) ^ 0x51ed270b) >>> 0);
      const pool = G.RECRUITABLE.filter(id => G.UNITS[id].tier <= 2);
      const front = pool.filter(id => G.UNITS[id].role === 'tank' || G.UNITS[id].role === 'melee');
      const ADJ = ['Grey', 'Crooked', 'Last', 'Iron', 'Ragged', 'Sworn', 'Black', 'Lucky', 'Broken', 'Pale', 'Red', 'Wandering'];
      const NOUN = ['Lanterns', 'Oaths', 'Ravens', 'Shields', 'Hounds', 'Banners', 'Pikes', 'Wolves', 'Candles', 'Roads', 'Brothers', 'Strangers'];
      const out = [], names = {};
      for (let k = 0; k < 3; k++) {
        let units, spent, guard = 0;
        do {
          units = []; spent = 0;
          const budget = rng.range(190, 250), cnt = {};
          let t2 = 0;
          const add = id => { units.push(id); spent += G.UNITS[id].cost; cnt[id] = (cnt[id] || 0) + 1; if (G.UNITS[id].tier === 2) t2++; };
          add(rng.pick(front));
          for (let i = 0; i < 40 && units.length < 7; i++) {
            const ok = pool.filter(id => G.UNITS[id].cost <= budget - spent && (cnt[id] || 0) < 2 && (G.UNITS[id].tier === 1 || t2 < 2));
            if (!ok.length) break;
            add(rng.weighted(ok, id => G.UNITS[id].tier === 1 ? 3 : 1.4));
          }
        } while ((units.length < 4 || units.filter(id => front.indexOf(id) >= 0).length < 2 || out.some(o => o.units.slice().sort().join() === units.slice().sort().join())) && guard++ < 60);
        let name;
        do { name = 'The ' + rng.pick(ADJ) + ' ' + rng.pick(NOUN); } while (names[name]);
        names[name] = 1;
        units.sort((a, b) => G.UNITS[b].cost - G.UNITS[a].cost);
        out.push({ id: 'c' + k, name, units, gold: BAL.START_VALUE - spent, value: BAL.START_VALUE, relic: null, kit: null });
      }
      return out;
    }
    newRun(seed, wb) {
      seed = (seed || (Date.now() & 0x7fffffff)) >>> 0;
      G.rng = new U.RNG(seed ^ 0x9e3779b9);
      this.run = {
        seed, rng: new U.RNG(seed), gold: wb.gold, cap: BAL.START_CAP, relics: [], cons: Object.assign({}, wb.kit || {}), stage: {}, renown: 0,
        roster: [], fallen: [], legsDone: 0, biome: 0, cycle: 0, dist: 0, time: 0, kills: 0, goldEarned: 0, lost: 0, bosses: 0, recruited: 0, capBought: 0,
        debt: null, invest: null, mods: {}, bless: { dmg: 0, hp: 0, as: 0 }, warband: wb.id, lastPoi: [], usedEvents: [], phoenixUsed: false, formation: 'line', champs: 0,
      };
      this.sim = new G.Sim(this); this.leg = null; this.prevSite = null;
      this.panels = []; this.roads = null; this.fight = null; this.waveId = 0; this.obsChunk = null;
      if (wb.relic) this.run.relics.push({ id: wb.relic, c: 0 });
      this.refreshRelics();
      for (const t of wb.units) this.addRecruit(t, 1, true);
      this.applyFormation('line');
      this.snapToSlots();
      this.startLeg({ danger: 1, mod: null, poi: 'apothecary', known: true });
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
      if (!quiet) this.toast(name + ' the ' + u.def.name + ' joins the march', 'good');
      return u;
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
    dismiss(u) {
      if (this.run.roster.length <= 1) return false;
      if (!u.temp) this.addGold(Math.round((u.def.cost || 20) * 0.25 / (1 + this.g('gold'))));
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
      this.sim.emit({ t: 'levelup', x: u.x, y: u.y });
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
      this.buildLegWaves(leg);
      sim.rangeMul = road.mod === 'fog' ? 0.75 : 1;
      sim.recalcTeam();
      sim.marchOn = true;
      run.phoenixUsed = false;
      this.state = 'march';
      this.fire('leg', leg);
    }
    scaleFor(leg, B) {
      const pool = this.enemyPool(leg);
      let avg = 0, ws = 0;
      for (const d of pool) { const wt = Math.pow(d.cost, -0.85); avg += d.cost * wt; ws += wt; }
      avg /= ws;
      const r = Math.max(1, B / (BAL.maxUnits(leg.n) * avg));
      const cyc = 1 + 0.35 * this.run.cycle;
      leg.hpMul = BAL.hpMul(leg.n) * Math.pow(r, 1.1) * cyc;
      leg.dmgMul = BAL.dmgMul(leg.n) * Math.pow(r, 0.9) * (1 + 0.15 * this.run.cycle);
      leg.pool = pool;
      return B / r;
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
      const flank = () => (road.mod === 'narrow' ? 'top' : road.mod === 'ambush' ? rng.pick(['left', 'right']) : rng.pick(['left', 'right', 'top']));
      // Every stage is one unbroken push. Warbands are sprung at uneven intervals along it (and their stragglers
      // and flankers turn up while the fight is already on), and its last and largest fight waits at the end.
      const endAt = Math.max(0, L - BAL.END_LEAD);
      // extra champions: on perilous roads, when hunted, and now and then anywhere
      const wantElite = road.danger === 2 || this.g('beacon') > 0 || run.mods.ambush > 0 || (n >= 3 && rng.chance(0.15));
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
        if (this.g('beacon') > 0) leg.waves.push(this.makeWave(leg, 'elite', Bu * 0.2, L * 0.25));
      } else {
        const giants = road.mod === 'giants';
        // the guardian of the stage: a champion and their following
        const gw = this.makeWave(leg, 'elite', Bu * BAL.GUARD_SHARE, endAt);
        gw.last = true; gw.guard = true;
        let left = Bu * (1 - BAL.GUARD_SHARE) * (giants ? 0.8 : 1);
        // roaming packs: small, and they only ever turn up while a fight is already on (see update)
        const roam = n < 1 ? 0 : rng.int(0, 2) + (road.danger === 2 ? 1 : 0);
        for (let i = 0; i < roam; i++) {
          const b = left * 0.07;
          const w = this.makeWave(leg, 'pack', b, rng.range(L * 0.06, Math.max(L * 0.07, endAt - 200)));
          w.minor = true; left -= b;
          leg.waves.push(w);
        }
        let count = n === 0 ? 2 : 3 + (n >= 4 && rng.chance(0.45) ? 1 : 0);
        const shares = [];
        let tot = 0;
        for (let i = 0; i < count; i++) { const sh = 0.75 + rng.next() * 0.5; shares.push(sh); tot += sh; }
        // where along the stage each warband waits is rolled afresh for every stage of every march: they may come
        // early or late, far apart or hard on each other's heels (in the first stages they keep some distance)
        const a0 = L * 0.05, a1 = Math.max(a0, endAt - 300);
        const ats = [];
        for (let i = 0; i < count; i++) ats.push(rng.range(a0, a1));
        ats.sort((x, y) => x - y);
        const gap = L * (n < 3 ? 0.13 : n < 8 ? 0.07 : 0.03);
        for (let i = 1; i < count; i++) if (ats[i] - ats[i - 1] < gap) ats[i] = Math.min(a1, ats[i - 1] + gap);
        let gotWarband = false;
        for (let i = 0; i < count; i++) {
          let type;
          if (road.mod === 'ambush') type = rng.chance(0.5) && n >= 1 ? 'pincer' : 'pack';
          else if (road.mod === 'horde') type = rng.chance(0.7) ? 'horde' : 'warband';
          else if (giants) type = 'elite';
          else {
            const opts = [['warband', 36], ['pack', road.mod === 'narrow' ? 0 : 18], ['pincer', road.mod === 'narrow' || n < 2 ? 0 : 12], ['horde', 12], ['heavies', has('heavy') ? 9 : 0], ['artillery', has('ranged') && n >= 1 ? 8 : 0]];
            type = rng.weighted(opts, o => o[1])[0];
            if (i === count - 1 && !gotWarband) type = 'warband';
          }
          if (type === 'warband') gotWarband = true;
          const at = ats[i];
          const b = left * shares[i] / tot;
          const late = n < 1 || giants ? 0 : rng.int(0, 2);
          const w = this.makeWave(leg, type, b * (1 - 0.14 * late), at);
          for (let k = 0; k < late; k++) {
            const us = this.pickUnits(pool, ['flank', 'swarm', 'line'], b * 0.14, []);
            if (us.length) w.groups.push({ delay: rng.range(5, 16), side: flank(), units: us });
          }
          leg.waves.push(w);
        }
        if (wantElite && !giants) leg.waves.push(this.makeWave(leg, 'elite', Bu * 0.26, rng.range(L * 0.1, Math.max(L * 0.11, endAt - 250))));
        leg.waves.push(gw);
      }
      if (road.mod === 'ambush') for (const w of leg.waves) for (const g of w.groups) if (g.side === 'top' && !g.units.some(x => x.boss)) g.side = rng.pick(['left', 'right']);
      for (const w of leg.waves) this.straggle(leg, w);
      leg.waves.sort((a, b) => a.at - b.at);
      // gold: spread the leg's purse over everything that was built
      let sum = 0;
      for (const w of leg.waves) for (const g of w.groups) for (const s of g.units) sum += G.ENEMIES[s.type].cost * (s.champ ? BAL.CHAMP_COST : 1);
      leg.goldPer = BAL.gold(n) * BAL.DANGER_GOLD[road.danger] * (road.mod === 'night' ? 1.25 : 1) * (run.mods.comet > 0 ? 1.5 : 1) / Math.max(1, sum);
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
    // A warband does not arrive as one block. Its opening pack is what you see first; the rest are stragglers who come
    // in ones, twos and threes from the top and the sides at uneven moments while the fight is on (and at once if the
    // field empties before they are due - see update). Lords and champions always lead; a roaming pack is all stragglers.
    straggle(leg, w) {
      const rng = this.run.rng, mod = leg.road.mod, pend = [];
      const from = () => (mod === 'narrow' ? 'top' : mod === 'ambush' ? rng.pick(['left', 'right']) : rng.pick(['left', 'right', 'top', 'top']));
      for (const g of w.groups) {
        if (g.delay > 4.5) { for (const s of g.units) pend.push(s); g.units = []; continue; }      // latecomers and flankers
        const can = g.units.filter(s => !s.boss && !s.champ);
        let k;
        if (w.minor) k = can.length;
        else {
          const frac = leg.n < 1 ? rng.range(0, 0.2) : rng.chance(0.15) ? 0 : rng.range(0.2, 0.45);
          k = Math.min(Math.round(can.length * frac), Math.max(0, g.units.length - 3));
        }
        for (let i = 0; i < k; i++) { const s = can.splice(rng.int(0, can.length - 1), 1)[0]; g.units.splice(g.units.indexOf(s), 1); pend.push(s); }
      }
      w.groups = w.groups.filter(g => g.units.length);
      for (let i = pend.length - 1; i > 0; i--) { const j = rng.int(0, i), t = pend[i]; pend[i] = pend[j]; pend[j] = t; }
      let t = w.minor ? rng.range(0.5, 3) : rng.range(3, 8);
      while (pend.length) {
        const r = rng.next(), size = Math.min(pend.length, r < 0.55 ? 1 : r < 0.85 ? 2 : 3);
        w.groups.push({ delay: t, side: from(), units: pend.splice(0, size), strag: true });
        t += rng.chance(0.25) ? rng.range(0.5, 2) : rng.range(2.5, 9);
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
      const narrow = leg.road.mod === 'narrow';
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
          w.groups.push({ delay: 0, side: narrow || rng.chance(0.6) ? 'top' : side(), units: u });
          w.elite = true;
          break;
        }
        default: {
          const u = this.pickUnits(pool, ['line', 'swarm'], budget * 0.55, []);
          this.pickUnits(pool, ['ranged'], budget * 0.27, u);
          this.pickUnits(pool, ['support', 'heavy'], budget * 0.18, u);
          if (!narrow && leg.n >= 4 && rng.chance(0.3) && u.length > 5) {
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
      const defs = g.units.map(s => G.ENEMIES[s.type]);
      let minSpd = 999;
      for (const d of defs) if (d.speed < minSpd) minSpd = d.speed;
      const grp = { rel: false, spd: Math.max(44, minSpd) };
      const order = g.units.map((s, i) => i).sort((a, b) => rowOf(defs[a]) - rowOf(defs[b]));
      const rows = [[], [], []];
      for (const i of order) rows[rowOf(defs[i])].push(i);
      const night = leg.road.mod === 'night' ? 1.2 : 1;
      const cx = g.side === 'top' ? CFG.W / 2 + rng.range(-200, 200) : 0;
      const cy = an.y + rng.range(-290, -70);
      for (let r = 0; r < 3; r++) {
        const row = rows[r], m = row.length;
        for (let k = 0; k < m; k++) {
          const s = g.units[row[k]], d = defs[row[k]];
          const sp = Math.max(22, d.r * 2.3);
          let x, y;
          if (g.side === 'top') {
            x = U.clamp(cx + (k - (m - 1) / 2) * sp + rng.range(-6, 6), 40, CFG.W - 40);
            y = sim.viewTop() - 130 - r * 46 - rng.range(0, 20) - Math.floor(k / 18) * 30;
          } else {
            const off = 50 + r * 44 + rng.range(0, 18);
            x = g.side === 'left' ? -off : CFG.W + off;
            y = cy + (k - (m - 1) / 2) * sp + rng.range(-6, 6);
          }
          const o = { hpMul: leg.hpMul, dmgMul: leg.dmgMul, wave: w, grp };
          if (s.champ) o.champ = G.AFFIXES.find(a => a.id === s.champ);
          if (s.boss) { o.hpMul *= leg.bossHp || 1; o.dmgMul *= leg.bossDmg || 1; o.grp = null; x = CFG.W / 2; y = sim.viewTop() - 190; }
          const u = sim.spawnEnemy(s.type, x, y, o);
          if (night > 1) { u.spdBonus = night; sim.recalc(u); }
          u.goldVal = d.cost * (s.champ ? BAL.CHAMP_COST : 1) * leg.goldPer;
          if (s.boss) { leg.bossUnit = u; this.fire('boss', u); }
          if (s.champ) { if (w.guard && !leg.guardUnit) leg.guardUnit = u; this.fire('champion', u, w); }
        }
      }
    }
    // boss "call for help" and similar mid-fight reinforcements
    reinforce(src, types, n) {
      const sim = this.sim, rng = this.run.rng, an = sim.anchor, leg = this.leg;
      const side = rng.pick(['left', 'right', 'top']);
      const grp = { rel: true, spd: 999 };
      for (let i = 0; i < n; i++) {
        const type = types[i % types.length];
        let x, y;
        if (side === 'top') { x = rng.range(160, CFG.W - 160); y = sim.viewTop() - 110 - rng.range(0, 60); }
        else { x = side === 'left' ? -40 - rng.range(0, 50) : CFG.W + 40 + rng.range(0, 50); y = an.y + rng.range(-260, 40); }
        const u = sim.spawnEnemy(type, x, y, { hpMul: leg.hpMul, dmgMul: leg.dmgMul, wave: src.wave, grp, summon: true });
        u.goldVal = 0;
      }
    }
    graveTrap(z) {
      const sim = this.sim, leg = this.leg;
      for (let i = 0; i < z.n; i++) {
        const a = G.rng.next() * 6.283;
        sim.spawnEnemy(z.spawn, z.x + Math.cos(a) * 26, z.y + Math.sin(a) * 26, { hpMul: leg.hpMul, dmgMul: leg.dmgMul, wave: leg.ambient, summon: true });
      }
      this.toast('The graves stir!', 'bad');
    }
    spawnHazard() {
      const hz = this.leg.biome.hazard;
      if (!hz) return;
      const sim = this.sim, rng = this.run.rng, an = sim.anchor, dm = this.leg.dmgMul;
      const ro = this.run.roster.filter(u => !u.dead);
      if (!ro.length) return;
      const u = rng.pick(ro);
      const z = { kind: hz.kind, r: hz.r, neutral: true, native: true, warn: hz.warn || 1.6, side: -1, src: null, burst: {} };
      const b = z.burst;
      z.x = U.clamp(u.x + rng.range(-50, 50), 40, CFG.W - 40); z.y = u.y + rng.range(-50, 50);
      if (hz.dmg) b.dmg = hz.dmg * dm;
      if (hz.burn) b.burn = [hz.burn[0] * dm, hz.burn[1]];
      if (hz.poison) b.poison = [hz.poison[0] * dm, hz.poison[1]];
      if (hz.slow) b.slow = hz.slow;
      if (hz.root) b.root = hz.root;
      if (hz.pull) b.pull = hz.pull;
      if (hz.air) b.air = true;
      if (hz.kind === 'blizzard' || hz.kind === 'rift') { z.x = an.x + rng.range(-150, 150); z.y = an.y + rng.range(-130, 70); }
      else if (hz.kind === 'grave') { b.spawn = true; z.spawn = hz.spawn; z.n = hz.n; z.x = an.x + rng.range(-210, 210); z.y = an.y - rng.range(110, 230); }
      sim.addZone(z);
    }

    // ---------------------------------------------------------------- sim host callbacks
    tryPhoenix(u) {
      if (!this.g('phoenix') || this.run.phoenixUsed) return false;
      this.run.phoenixUsed = true;
      this.toast(u.name + ' rises from the Phoenix Ember!', 'good');
      return true;
    }
    onAfflict(u, id) { this.toast(u.name + ' is ' + G.AFFLICTIONS[id].name, 'bad'); }
    onKill(src, t) {
      const kh = this.g('killHeal');
      if (kh && !src.summon) this.sim.heal(null, src, src.maxHp * kh);
    }
    onEnemyKilled(e, killer) {
      const run = this.run, rng = G.rng, d = e.def;
      run.kills++;
      const bounty = this.g('bounty') ? 2 : 1;
      if (d.boss) {
        this.addGold((80 + 30 * run.biome) * bounty, e.x, e.y);
        this.addRenown(BAL.RENOWN_BOSS);
      } else if (e.champ) {
        run.champs++;
        this.addGold(((e.goldVal || 0) + 14 + 2 * this.leg.n) * bounty, e.x, e.y);
        let rn = (this.leg.guardUnit === e ? BAL.RENOWN_GUARD : BAL.RENOWN_CHAMP) * (this.g('beacon') > 0 ? 2 : 1);
        if (e.wave && e.wave.bounty) { this.addGold(40 + 8 * this.leg.n, e.x, e.y); rn += 2; }
        this.addRenown(rn);
      } else {
        if (e.goldVal > 0 && rng.next() < 0.55) this.addGold(e.goldVal / 0.55, e.x, e.y);
      }
      const gb = this.g('graveBell');
      if (gb && !d.boss && rng.next() < gb) {
        let c = 0;
        for (const v of this.sim.units) if (v.team === 0 && v.summon && v.def.id === 'skeleton_ally' && !v.owner && !v.dead) c++;
        if (c < 6) { const s = this.sim.spawnSummon({ team: 0, ap: 1 + 0.06 * this.leg.n, x: e.x, y: e.y }, 'skeleton_ally', e.x, e.y, 30); if (s) s.owner = null; }
      }
    }
    onUnitDown(u) {
      this.run.downs = (this.run.downs || 0) + 1;
      this.toast(u.name + ' the ' + u.def.name + ' is struck down!', 'bad');
      this.fire('down', u);
      if (u.def.pack) this.sim.recalcTeam();
    }
    onUnitUp(u, clean) {
      if (!clean) this.sim.afflict(u, G.INJURIES[Math.floor(G.rng.next() * G.INJURIES.length)]);
      this.fire('up', u);
      if (u.def.pack) this.sim.recalcTeam();
    }
    onUnitLost(u) {
      const run = this.run;
      run.lost++;
      run.fallen.push({ name: u.name, type: u.def.id, level: u.level, leg: run.legsDone, forge: u.forge, mt: u.mt || null, bn: run.battleN || 0 });
      this.removeUnit(u);
      this.toast(u.name + ' the ' + u.def.name + ' has fallen', 'bad');
      this.fire('lost', u);
      if (this.g('martyr')) for (const v of run.roster) { if (v.dead) continue; this.sim.heal(null, v, v.maxHp * 0.15); this.sim.might(v, 1.2, 6); }
      if (u.def.pack) this.sim.recalcTeam();
    }
    onWaveCleared(w) {
      if (w.ambient) return;
      const run = this.run;
      let inc = 0, qm = 0;
      for (const u of run.roster) {
        if (u.dead) continue;
        if (u.def.income && qm < 3) { inc += u.def.income; qm++; }
      }
      if (inc) this.addGold(inc, this.sim.anchor.x, this.sim.anchor.y + 40);
      this.fire('wavecleared', w);
    }

    // ---------------------------------------------------------------- frame update
    update(dt) {
      if (this.state !== 'march') return;
      const sim = this.sim, run = this.run, leg = this.leg;
      sim.step(dt);
      run.time += dt;
      if (sim.moved > 0) { leg.dist += sim.moved; run.dist += sim.moved; }
      // Warbands are sprung by distance, whether or not a fight is already on. Stragglers are different: a roaming pack
      // waits for a battle and then trickles into it, and whoever is still on the way hurries in when the field is
      // nearly empty, so nobody wanders up alone between fights. The one promise the road keeps:
      // once the field is cleared, nothing new is sprung for a few seconds - time to redress the ranks and dig
      // through the supplies - until the stage's end is reached, where everything still owed arrives at once.
      const atEnd = leg.dist >= leg.length;
      const hold = !atEnd && sim.enemyCount === 0 && sim.calmT < BAL.MIN_CALM;
      let allSpawned = true, battle = false;
      for (let i = 0; i < leg.waves.length; i++) { const w = leg.waves[i]; if (!w.minor && w.triggered && w.alive > 2) { battle = true; break; } }
      for (let i = 0; i < leg.waves.length; i++) {
        const w = leg.waves[i];
        if (!w.triggered) { if ((leg.dist >= w.at && !hold && (!w.minor || battle)) || atEnd) { w.triggered = true; w.t = 0; } else { allSpawned = false; continue; } }
        if (!w.spawned) {
          w.t += dt;
          let all = true;
          for (const g of w.groups) {
            if (g.spawned) continue;
            // whoever is still on the way hurries when the field is nearly empty: the next lot at once if it is bare, or one lot every couple of seconds while the last one or two foes stand
            const hurry = g.delay > 0 && w.t > 1.5 && (sim.enemyCount === 0 || (sim.enemyCount <= 2 && w.t >= (w.hurry || 0)));
            if (w.t >= g.delay || hurry) { if (hurry && w.t < g.delay) w.hurry = w.t + 2; this.spawnGroup(w, g); } else all = false;
          }
          if (all) { w.spawned = true; if (w.alive <= 0) { w.cleared = true; } }
          else allSpawned = false;
        }
      }
      if (leg.biome.hazard && !leg.skirmish) {
        leg.hazT -= dt;
        if (leg.hazT <= 0) { const e = leg.biome.hazard.every; leg.hazT = run.rng.range(e[0], e[1]) / (leg.road.danger === 2 ? 1.3 : 1); this.spawnHazard(); }
      }
      // the squad is wiped out
      let alive = 0;
      for (const u of run.roster) if (!u.dead) alive++;
      if (alive === 0) { for (const u of run.roster) if (u.down) { u.down = false; run.lost++; } this.gameOver(); return; }
      // end of the leg
      if (leg.dist >= leg.length) {
        sim.marchOn = false;
        if (allSpawned && sim.enemyCount === 0 && !leg.done) {
          leg.endT = (leg.endT || 0) + dt;
          if (leg.endT > 1.2) { leg.done = true; this.arrive(); }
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
        const span = CFG.W / 2 - 262 - r;                       // the road itself (and the column on it) is always clear
        const x = leftSide ? 30 + h2 * span : CFG.W - 30 - h2 * span;
        const wy = ci * 400 + 70 + h3 * 260;
        const o = { x, wy, y: wy + this.sim.scroll, r, tree: h4 > 0.45 };
        // keep clear lanes between obstacles so nothing gets pocketed
        let ok = true;
        for (const p of out) { const dx = p.x - o.x, dy = p.wy - o.wy, gap = p.r + o.r + 70; if (dx * dx + dy * dy < gap * gap) { ok = false; break; } }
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

    gameOver() {
      const run = this.run;
      this.state = 'over';
      this.sim.marchOn = false;
      const sum = this.summary = {
        leagues: Math.round(this.leagues * 10) / 10, legs: run.legsDone, biome: this.biome.name, cycle: run.cycle, time: run.time, kills: run.kills,
        gold: run.goldEarned, lost: run.lost, bosses: run.bosses, recruited: run.recruited, champs: run.champs,
      };
      this.fire('over', sum);
    }
  }

  function rowOf(d) { return d.grp === 'ranged' || d.grp === 'support' ? 2 : d.grp === 'heavy' ? 1 : 0; }

  G.Game = Game;
  G.DANGER_NAME = DANGER_NAME;
})(typeof window !== 'undefined' ? window : globalThis);
