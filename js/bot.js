// NO ROAD BACK - a heuristic autoplayer used for balance test runs (headless) and the in-browser demo mode.
(function (root) {
  'use strict';
  const G = root.G;

  // skill 0 = careless, 1 = average player, 2 = careful optimiser
  class Bot {
    constructor(game, opts) {
      this.g = game; opts = opts || {};
      this.skill = opts.skill === undefined ? 1 : opts.skill;
      this.log = [];
      this.pois = 0;
      this.cool = 0; this.used = {};
    }
    avgScar() { const ro = this.g.run.roster; let s = 0; for (const u of ro) s += u.scar + u.affl.length * 0.06; return ro.length ? s / ro.length : 0; }
    value(u) { return (u.def.cost || 20) * (1 + 0.15 * (u.forge || 0)); }

    has(id) { return this.g.run.cons[id] > 0; }
    use(id) {
      if (!this.has(id) || this.g.useItem(id) !== true) return false;
      this.cool = 2.5; this.used[id] = (this.used[id] || 0) + 1;
      return true;
    }
    any(ids) { for (const id of ids) if (this.use(id)) return true; return false; }

    // ---- on the march (called about four times a second): battle items in a fight, camp supplies in a lull
    tick() {
      const g = this.g, s = g.sim;
      if (g.state !== 'march') return;
      if (this.cool > 0) { this.cool -= 0.25; return; }
      if (s.enemyCount > 0) { if (s.combat) this.fight(); } else this.lull();
    }
    fight() {
      const g = this.g, s = g.sim, run = g.run, sk = this.skill;
      let hp = 0, mx = 0, cc = 0, alive = 0;
      for (const u of run.roster) { if (u.dead) continue; alive++; hp += u.hp; mx += u.maxHp; if (u.stun > 0 || u.fearT > 0 || u.charmT > 0) cc++; }
      const f = mx ? hp / mx : 1, downed = s.downed.length;
      let ehp = 0, big = false, unholy = 0, fc = 0;
      for (const e of s.units) {
        if (e.team !== 1 || e.dead || !e.inF) continue;
        fc++; ehp += e.hp;
        if (e.def.boss || e.champ) big = true;
        if (e.def.tags.indexOf('undead') >= 0 || e.def.tags.indexOf('demon') >= 0) unholy++;
      }
      if (sk === 0) {                                   // careless: only reaches for the satchel in a panic, and grabs anything
        if (f < 0.35) this.any(G.CONS_BATTLE);
        return;
      }
      const threat = ehp / Math.max(1, hp);             // above 1: there is more of them on the field than of us
      const spare = g.bagCount() >= g.bagCap - 1;       // a full satchel is a wasted satchel
      const hard = big || threat > (sk >= 2 ? 0.85 : 1.1) || fc >= 12 || (spare && fc >= 5);
      // emergencies
      if (downed >= (sk >= 2 ? 1 : 2) && this.use('salts')) return;
      if (f < 0.45 && this.use('draught')) return;
      if (f < 0.5 && hard && this.any(['ash', 'aegis', 'ironbark', 'smoke'])) return;
      if (cc >= Math.max(2, alive * 0.3) && this.use('banner')) return;
      if (!hard || !s.joined || s.combatT < 1.5) return;
      // a hard fight: break their charge, then pour it on
      if (fc >= 5 && this.any(['thunder', 'frostbomb', 'nets'])) return;
      if (unholy >= 4 && this.use('holywater')) return;
      if (fc >= 6 && this.use('fireflask')) return;
      if (this.any(['warhorn', 'quickoil', 'bloodwine', 'hounds'])) return;
      if (f > 0.6 && threat > 1.2 && this.use('berserk')) return;
      if (f < 0.75 && this.any(['ironbark', 'aegis', 'smoke'])) return;
    }
    // camp supplies: what mends, when it is needed; what lasts a stage, on the stages that matter
    mendUp() {
      const ro = this.g.run.roster;
      if (!ro.length) return false;
      let worst = 0, sum = 0, affl = 0;
      for (const u of ro) { if (u.scar > worst) worst = u.scar; sum += u.scar; affl += u.affl.length; }
      if (worst >= (this.skill >= 2 ? 0.22 : 0.28) && this.use('bandage')) return true;
      if (sum / ro.length >= 0.14 && this.use('kit')) return true;
      if (affl >= 2 && this.use('elixir')) return true;
      return false;
    }
    lull() {
      const g = this.g, leg = g.leg, sk = this.skill;
      if (sk === 0 || !leg) return;
      if (this.mendUp()) return;
      if (leg.skirmish || leg.dist > leg.length * 0.5) return;
      const tough = leg.isBoss || leg.road.danger === 2 || g.bagCount() >= g.bagCap - 1;
      if (tough && this.any(['whetstone', 'rivets', 'rations', 'salve', 'contract'])) return;
      if (sk >= 2 && !leg.isBoss && this.avgScar() < 0.08 && g.headcount() >= Math.min(g.cap, 8)) this.use('bounty');
    }

    // ---- stops
    handlePoi() {
      const g = this.g;
      let guard = 0;
      while (g.state === 'poi' && guard++ < 20) {
        if (g.panels.length) {
          this.pois++;
          this.panel(g.panels[0]);
          this.housekeeping();
          if (g.closePanel() === 'fight') return;
        } else if (g.roads) {
          this.housekeeping();
          const i = this.pickRoad(g.roads);
          const road = g.roads[i];
          // supplies that last a stage are worth the most when opened before it begins
          if (this.skill >= 1 && (road.boss || road.danger === 2)) { let k = 0; while (k++ < 6 && this.any(['whetstone', 'rivets', 'rations', 'salve', 'contract'])) { /* open them all */ } }
          this.cool = 0;
          g.applyFormation(road.mod === 'ambush' && this.skill >= 1 ? 'box' : 'line');
          g.depart(i);
          return;
        } else return;
      }
    }
    housekeeping() {
      const g = this.g, run = g.run;
      let guard = 0;
      while (guard++ < 8 && this.mendUp()) { /* keep going while something helps */ }
      this.cool = 0;
    }
    // buy from a shelf of items (merchant, apothecary, forge)
    shop(p) {
      const g = this.g, run = g.run, sk = this.skill;
      if (!p.cons) return;
      const sc = this.avgScar(), full = g.headcount() >= g.cap;
      const keep = sk === 0 ? 0 : full ? 30 : 70;                   // gold held back for hiring
      const want = function (id) {
        const c = G.CONSUMABLES[id], have = run.cons[id] || 0;
        if (id === 'bandage') return (sc > 0.08 ? 3 : 1) - have;
        if (id === 'kit') return sc > 0.12 ? 1 - have : 0;
        if (id === 'draught') return 2 - have;
        if (id === 'contract') return run.gold > 220 ? 1 - have : 0;
        if (id === 'bounty') return sk >= 2 ? 1 - have : 0;
        if (id === 'holywater') return run.gold > 160 ? 1 - have : 0;
        return (c.use === 'battle' && run.gold > 320 && sk >= 1 ? 2 : 1) - have;
      };
      let bought = true, guard = 0;
      while (bought && guard++ < 20) {
        bought = false;
        for (let i = 0; i < p.cons.length; i++) {
          const o = p.cons[i];
          if (!(o.left > 0) || want(o.id) <= 0 || run.gold < o.price + keep) continue;
          if (g.bagCount() >= g.bagCap - (sk >= 1 ? 1 : 0)) return;
          if (g.buyCons(p, i) === true) bought = true;
        }
      }
    }
    reserve() { return this.skill >= 2 ? 30 : 10; }

    panel(p) {
      const g = this.g, run = g.run;
      switch (p.type) {
        case 'reward': {
          let pick = 0;
          const room = g.bagCap - g.bagCount();
          const pref = g.cap < G.BAL.MAX_CAP && this.skill >= 1 ? ['relic', 'renown', 'unit', this.avgScar() > 0.15 ? 'mend' : 'gold', 'gold', 'mend'] : ['relic', 'unit', 'gold', 'renown', 'mend'];
          let bs = 99;
          p.options.forEach((o, i) => { let s = pref.indexOf(o.kind); if (o.kind === 'unit' && g.headcount() >= g.cap) s = 50; if (s < bs) { bs = s; pick = i; } });
          g.takeReward(p, pick);
          break;
        }
        case 'sanctuary': g.takeRelic(p, Math.floor(run.rng.next() * p.relics.length)); break;
        case 'recruit': this.recruit(p); break;
        case 'merchant': this.merchant(p); break;
        case 'apothecary': this.shop(p); break;
        case 'smith': {
          const c = run.roster.filter(u => u.forge < 3 && !u.temp).sort((a, b) => this.value(b) - this.value(a));
          for (const u of c) { if (run.gold - g.forgeCost(u) < 60) break; g.forgeUnit(u); }
          this.shop(p);
          break;
        }
        case 'healer': {
          const c = run.roster.filter(u => g.needsHeal(u) && (u.scar > (this.skill >= 1 ? 0.06 : 0.2) || u.affl.length)).sort((a, b) => this.value(b) * (b.scar + 0.1 * b.affl.length) - this.value(a) * (a.scar + 0.1 * a.affl.length));
          for (const u of c) { if (run.gold - g.healCost(u) < this.reserve()) continue; g.healUnit(u); }
          break;
        }
        case 'camp': {
          const sc = this.avgScar();
          const grave = run.roster.some(u => u.scar >= 0.3);
          g.campAction(p, sc > 0.12 || (grave && this.skill >= 1) ? 'rest' : run.gold < 40 && this.skill >= 1 ? 'forage' : 'drill');
          break;
        }
        case 'event': this.event(p); break;
      }
    }
    recruit(p) {
      const g = this.g, run = g.run;
      let guard = 0;
      while (guard++ < 12) {
        const ro = run.roster.filter(u => !u.temp);
        if (g.g('noRecruit')) break;
        if (ro.length >= g.cap) {
          // full: replace the weakest with a better offer
          if (this.skill >= 1) {
            let wk = ro[0];
            for (const u of ro) if (this.value(u) < this.value(wk)) wk = u;
            let bi = -1, bv = 0;
            const need = run.gold > 400 ? 1.15 : run.gold > 200 ? 1.35 : 1.8;
            p.offers.forEach((o, i) => { if (o.sold || o.price > run.gold) return; const v = G.UNITS[o.unit].cost * (1 + 0.35 * (o.level - 1)); if (v > bv && v > this.value(wk) * need) { bv = v; bi = i; } });
            if (bi >= 0) { g.dismiss(wk); g.buyUnit(p, bi); continue; }
          }
          break;
        }
        // composition needs
        let front = 0, heal = 0;
        for (const u of ro) { if (u.def.role === 'tank' || u.def.role === 'melee') front++; if (u.def.role === 'support') heal++; }
        const ff = front / Math.max(1, ro.length);
        let bi = -1, bs = -1;
        p.offers.forEach((o, i) => {
          if (o.sold || o.price > run.gold) return;
          const d = G.UNITS[o.unit];
          let s = d.cost * (1 + 0.35 * (o.level - 1)) / Math.sqrt(o.price);
          if (this.skill >= 1) {
            const isFront = d.role === 'tank' || d.role === 'melee';
            if (ff < 0.4 && isFront) s *= 1.7;
            if (ff > 0.6 && !isFront) s *= 1.5;
            if (d.role === 'support' && heal < 1 + ro.length / 8) s *= 1.5;
            if (d.income && run.legsDone > 8) s *= 0.4;
            if (d.grow && run.legsDone > 14) s *= 0.6;
          }
          if (s > bs) { bs = s; bi = i; }
        });
        if (bi < 0) {
          if (this.skill >= 1 && run.gold > 110 + 40 * p.rerolls && p.rerolls < (this.skill >= 2 ? 4 : 2)) { g.reroll(p); continue; }
          break;
        }
        g.buyUnit(p, bi);
      }
    }
    merchant(p) {
      const g = this.g, run = g.run;
      if (p.relic && !p.relic.sold && run.gold > p.relic.price + 60) g.buyRelic(p);
      this.shop(p);
    }
    event(p) {
      const g = this.g, run = g.run, rng = run.rng;
      const info = g.eventInfo(p);
      const ch = info.choices;
      const healthy = this.avgScar() < 0.2 && g.headcount() >= Math.min(g.cap, 6);
      let pick = ch.length - 1, bs = -1;
      ch.forEach((c, i) => {
        if (c.dis) return;
        let s = rng.next();
        const h = (c.hint || '') + ' ' + c.label;
        if (i < ch.length - 1) s += 0.5;                               // doing something beats walking away
        if (/Fight|Attack/.test(h)) s += healthy ? 0.5 : -2;
        if (/dies|soul|life/i.test(h)) s -= this.skill >= 1 ? 1.2 : 0.3;
        if (/joins/.test(h)) s += 0.5;
        if (/relic/i.test(h) && !/cursed/i.test(h)) s += 0.3;
        if (/collectors/.test(h)) s -= 0.6;
        if (/scarred|hurt|maimed|hexed|fall ill/.test(h) && !healthy) s -= 0.8;
        if (p.ev === 'altar' && i < ch.length - 1) s += healthy && run.legsDone < 22 ? 0.3 : -1;
        if (p.ev === 'shrine_mercy') s += i === 0 ? 0.6 : (this.avgScar() > 0.25 ? 1 : -0.5);
        if (s > bs) { bs = s; pick = i; }
      });
      g.eventChoose(p, pick);
    }
    pickRoad(roads) {
      const g = this.g, run = g.run;
      if (roads.length === 1) return 0;
      const sc = this.avgScar(), full = g.headcount() / g.cap;
      const grave = run.roster.filter(u => u.scar >= 0.3).length;
      const want = { recruit: full < 0.9 ? 3 : (run.gold > 150 ? 2 : 0.6), merchant: run.gold > 110 ? 2 : 0.6, healer: (sc > 0.2 ? 3.5 : sc > 0.1 ? 1.5 : 0.2) + grave * 0.8, camp: (sc > 0.15 ? 3 : 1.6) + grave * 0.5, smith: run.gold > 160 ? 1.6 : 0.5,
        apothecary: run.gold > 70 ? 1.7 : 0.5, shrine: 1.6, event: 1.4, altar: 1.2, lair: sc < 0.15 ? 1.8 : 0.3, moneylender: 1 };
      let bi = 0, bs = -1e9;
      roads.forEach((r, i) => {
        let s = (r.known ? (want[r.poi] || 1) : 1.3) + run.rng.next() * (this.skill >= 2 ? 0.3 : 1.2);
        const strong = sc < 0.12 && full > 0.75;
        if (r.danger === 2) s += strong ? 1.2 : sc > 0.22 ? -3 : -0.6;
        if (r.danger === 0) s += sc > 0.25 ? 1.5 : strong ? -0.6 : 0.2;
        if (this.skill === 0) s = run.rng.next();
        if (s > bs) { bs = s; bi = i; }
      });
      return bi;
    }
  }
  G.Bot = Bot;
})(typeof window !== 'undefined' ? window : globalThis);
