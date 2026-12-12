// NO ROAD BACK - formations, points of interest, shops, roads, save/load. Extends G.Game. Headless-safe.
(function (root) {
  'use strict';
  const G = root.G;
  const U = G.util, CFG = G.CFG, BAL = G.BAL;
  const P = G.Game.prototype;
  const ORDER = [3, 4, 2, 5, 1, 6, 0, 7];        // the eight columns, from the middle outwards

  // ================================================================ formations
  G.FORMATIONS = {
    line: { name: 'Shield Line', desc: 'A broad front rank with marksmen behind. Strong against attacks from ahead.', spread: 1 },
    wedge: { name: 'Wedge', desc: 'A spearhead that drives into the enemy and shelters its core.', spread: 1 },
    box: { name: 'Square', desc: 'Fighters ring the vulnerable. Best against ambushes from the flanks.', spread: 1 },
    wings: { name: 'Twin Wings', desc: 'Two strong flanks around a guarded centre.', spread: 1 },
    loose: { name: 'Loose Order', desc: 'Every other post is left empty. Blasts and breath catch fewer of you, but the line is porous.', spread: 1 },
  };
  function row(r, cols) { return (cols || ORDER).map(c => [c, r]); }
  // posts written as [d, r]: the pair of posts d steps out from the middle (0 = the two centre posts, 3 = the two ends) in rank r
  function pair(list) { const o = []; for (const s of list) o.push([3 - s[0], s[1]], [4 + s[0], s[1]]); return o; }
  // where each kind of soldier stands, in order of preference: eight posts across, three ranks deep (rank 0 leads)
  function slotsFor(id) {
    if (id === 'wedge') {
      const front = pair([[0, 0], [1, 1], [2, 2], [0, 1], [3, 2], [1, 0], [2, 1]]);
      const back = pair([[0, 2], [1, 2], [0, 1], [2, 2], [3, 2]]);
      return { front, mid: pair([[3, 2], [2, 2]]).concat(back), back, support: pair([[0, 2], [1, 2]]).concat(back) };
    }
    if (id === 'box') {
      const sides = pair([[3, 1], [3, 0], [3, 2]]);
      const front = pair([[0, 0], [1, 0], [2, 0]]).concat(sides, pair([[0, 2], [1, 2], [2, 2]]));
      const back = pair([[0, 1], [1, 1], [2, 1]]);
      return { front, mid: sides.concat(back), back, support: pair([[0, 1], [1, 1]]).concat(back) };
    }
    if (id === 'wings') {
      const front = pair([[3, 0], [2, 0], [3, 1], [2, 1], [0, 0], [1, 0]]);
      const back = pair([[0, 1], [1, 1]]).concat(row(2));
      return { front, mid: pair([[3, 1], [3, 2], [2, 2]]).concat(back), back, support: pair([[0, 2], [1, 2]]).concat(back) };
    }
    const front = row(0).concat(row(1));
    const back = row(2).concat(row(1).reverse());
    if (id === 'loose') {
      const ev = l => l.filter(s => (s[0] + s[1]) % 2 === 0);
      return { front: ev(front), mid: ev(row(1).concat(back)), back: ev(back), support: ev(row(2).concat(row(1))) };
    }
    return { front, mid: pair([[3, 1], [2, 1]]).concat(row(1), back), back, support: row(2).concat(row(1).reverse()) };
  }
  // A giant stands across two posts of one rank: slot.c is the left one.
  const wideOf = u => !!u.def.wide;
  P.slotTaken = function (c, r, except) {
    for (const u of this.run.roster) if (u !== except && u.slot && u.slot.r === r && (u.slot.c === c || (wideOf(u) && u.slot.c + 1 === c))) return u;
    return null;
  };
  // can u stand at (c, r)? Everyone but u (and "also", if given) must be clear of the posts it would hold.
  P.slotFits = function (u, c, r, also) {
    if (r < CFG.ROW_MIN || r > CFG.ROW_MAX || c < 0 || c + (wideOf(u) ? 1 : 0) >= CFG.COLS) return false;
    for (let k = 0; k <= (wideOf(u) ? 1 : 0); k++) { const o = this.slotTaken(c + k, r, u); if (o && o !== also) return false; }
    return true;
  };
  P.freeSlotFor = function (u) {
    const role = u.def.role;
    const rows = role === 'tank' || role === 'melee' ? [0, 1, 2] : role === 'cav' || role === 'skirm' ? [1, 0, 2] : [2, 1, 0];
    const cols = role === 'cav' || role === 'skirm' ? ORDER.slice().reverse() : ORDER;
    for (const r of rows.concat([CFG.ROW_MAX])) for (const c of cols) if (this.slotFits(u, c, r)) return { c, r };
    return { c: wideOf(u) ? 3 : 0, r: CFG.ROW_MAX };           // no room anywhere: the rear rank doubles up
  };
  P.updateFrontRow = function () {
    let m = 9;
    for (const u of this.run.roster) if (u.slot && u.slot.r < m) m = u.slot.r;
    this.sim.frontRow = m === 9 ? 0 : m;
  };
  // Put u on a post (a giant takes that post and the one to its right). Whoever stood there takes u's old place if they
  // fit in it, or else the nearest free post of their kind.
  P.setSlot = function (u, c, r) {
    if (wideOf(u)) c = Math.min(c, CFG.COLS - 2);
    if (c < 0 || c >= CFG.COLS || r < CFG.ROW_MIN || r > CFG.ROW_MAX) return false;
    const old = u.slot ? { c: u.slot.c, r: u.slot.r } : null, moved = [];
    for (let k = 0; k <= (wideOf(u) ? 1 : 0); k++) { const o = this.slotTaken(c + k, r, u); if (o && moved.indexOf(o) < 0) moved.push(o); }
    u.slot = { c, r };
    for (const o of moved) o.slot = null;
    for (const o of moved) {
      let put = null;
      if (old) for (let k = 0; k <= (wideOf(u) ? 1 : 0) && !put; k++) if (this.slotFits(o, old.c + k, old.r)) put = { c: old.c + k, r: old.r };
      o.slot = put || this.freeSlotFor(o);
    }
    this.run.formation = 'custom';
    this.updateFrontRow(); this.sim.recalcTeam();
    return true;
  };
  P.applyFormation = function (id) {
    const run = this.run, T = slotsFor(id), taken = {};
    const all = [];
    for (let r = 0; r < CFG.ROWS; r++) for (const c of ORDER) all.push([c, r]);
    if (id === 'loose') all.sort((a, b) => Math.abs((a[0] + a[1]) % 2) - Math.abs((b[0] + b[1]) % 2));
    for (const c of ORDER) all.push([c, CFG.ROW_MAX]);
    const free = (c, r) => c >= 0 && c < CFG.COLS && !taken[c + ',' + r];
    const place = function (u, list) {
      const l = list.concat(all), w = wideOf(u);
      for (const s of l) {
        // a giant offered a post takes it with the post on its right, or failing that the one on its left
        const c = !w ? s[0] : free(s[0], s[1]) && free(s[0] + 1, s[1]) ? s[0] : free(s[0], s[1]) && free(s[0] - 1, s[1]) ? s[0] - 1 : -1;
        if (c < 0 || !free(c, s[1])) continue;
        taken[c + ',' + s[1]] = 1; if (w) taken[(c + 1) + ',' + s[1]] = 1;
        u.slot = { c, r: s[1] }; return;
      }
      u.slot = { c: w ? 3 : 0, r: CFG.ROW_MAX };
    };
    const ro = run.roster.slice();
    const tough = u => u.maxHp * (1 + u.armor / 100);
    const big = l => l.filter(wideOf).concat(l.filter(u => !wideOf(u)));           // giants first: they need two posts together
    const front = big(ro.filter(u => u.def.role === 'tank').sort((a, b) => tough(b) - tough(a)).concat(ro.filter(u => u.def.role === 'melee').sort((a, b) => tough(b) - tough(a))));
    const mid = big(ro.filter(u => u.def.role === 'cav' || u.def.role === 'skirm'));
    const back = big(ro.filter(u => u.def.role === 'ranged' || u.def.role === 'caster' || u.def.role === 'siege').sort((a, b) => a.range - b.range));
    const sup = big(ro.filter(u => u.def.role === 'support'));
    for (const u of front) place(u, T.front);
    for (const u of mid) place(u, T.mid);
    for (const u of sup) place(u, T.support);
    for (const u of back) place(u, T.back);
    run.formation = id;
    this.sim.spread = G.FORMATIONS[id].spread;
    this.updateFrontRow(); this.sim.recalcTeam();
  };
  // while paused at a stop: units drift to their places so formation edits are visible
  P.settle = function (dt) {
    const sim = this.sim, p = {};
    for (const u of sim.units) {
      if (u.dead || u.team !== 0) continue;
      let gx, gy;
      if (u.summon) { const ow = u.owner && !u.owner.dead ? u.owner : null; if (!ow) continue; gx = ow.x + 32; gy = ow.y - 12; }
      else { sim.slotPos(u, p); gx = p.x; gy = p.y; }
      const dx = gx - u.x, dy = gy - u.y, d = Math.sqrt(dx * dx + dy * dy);
      u.moving = d > 2; u.target = null; u.kx = 0; u.ky = 0; u.stun = 0; u.fearT = 0; u.charmT = 0; u.root = 0; u.leap = null; u.charge = null; u.h = 0;
      if (d > 2) { const s = Math.min(d, 260 * dt); u.x += dx / d * s; u.y += dy / d * s; u.face = Math.atan2(dy, dx); } else u.face = -Math.PI / 2;
      if (u.flash > 0) u.flash -= dt;
    }
  };

  // ================================================================ POI catalogue
  G.POI = {
    recruit: { name: 'Mustering Post', icon: 'tent', desc: 'Sellswords and volunteers wait by the road, eager for coin.' },
    merchant: { name: 'Wandering Merchant', icon: 'cart', desc: 'A wagon heavy with tonics, powders and things best not asked about.' },
    healer: { name: 'Healer\'s Tent', icon: 'cross', desc: 'The Sisters of the Lamp mend what battle has broken - for a donation.' },
    camp: { name: 'Campsite', icon: 'fire', desc: 'A defensible hollow. There is time for one thing before you must move on.' },
    smith: { name: 'Field Forge', icon: 'anvil', desc: 'A travelling smith will temper your arms and armor.' },
    apothecary: { name: 'Apothecary\'s Cart', icon: 'flask', desc: 'Draughts, oils and bandages, brewed on the road and sold cheap by the dose.' },
    shrine: { name: 'Roadside Shrine', icon: 'shrine', desc: 'Old gods still listen here.' },
    altar: { name: 'Altar of Pacts', icon: 'altar', desc: 'Suffer now. Be rewarded later.' },
    lair: { name: 'Monster Lair', icon: 'skull', desc: 'Something guards a hoard.' },
    moneylender: { name: 'Moneylender', icon: 'coin', desc: 'Gold now, or gold later.' },
    event: { name: 'Something on the Road', icon: 'question', desc: 'Who can say?' },
    sanctuary: { name: 'Sanctuary', icon: 'star', desc: 'A moment of peace, and the spoils of a fallen lord.' },
  };

  P.poiWeights = function () {
    const run = this.run, n = run.legsDone;
    let scar = 0;
    for (const u of run.roster) scar += u.scar + u.affl.length * 0.08;
    scar /= Math.max(1, run.roster.length);
    const need = this.cap - run.roster.length;
    return {
      recruit: 24 + (need > 2 ? 8 : 0) + (n < 4 ? 10 : 0) + Math.min(26, run.gold / 10), merchant: 13 + Math.min(8, run.gold / 40), healer: 10 + scar * 90, camp: 15, smith: n >= 1 ? 13 : 0, apothecary: 21,
      shrine: 8, event: 20, altar: n >= 3 ? 5 : 0, lair: n >= 3 ? 6 : 0, moneylender: n >= 2 ? 4 : 0,
    };
  };
  P.pickPoiTypes = function (k) {
    const rng = this.run.rng, w = this.poiWeights(), last = this.run.lastPoi || [];
    const out = [];
    for (let i = 0; i < k; i++) {
      const keys = Object.keys(w).filter(t => out.indexOf(t) < 0 && w[t] > 0);
      out.push(rng.weighted(keys, t => w[t] * (last.indexOf(t) >= 0 ? 0.25 : 1)));
    }
    return out;
  };
  P.genRoads = function () {
    const run = this.run, rng = run.rng, n = run.legsDone, li = n % BAL.LEGS_PER_BIOME;
    const fresh = li === 0 && n > 0;
    if (li === BAL.LEGS_PER_BIOME - 1) {
      const boss = G.ENEMIES[this.biome.boss];
      return [{ danger: 1, mod: null, poi: 'sanctuary', known: true, boss: true, bossName: boss.name }];
    }
    const count = rng.chance(0.55) ? 3 : 2;
    const types = this.pickPoiTypes(count);
    // never two forks in a row without somewhere to hire
    if (types.indexOf('recruit') < 0) { if (run.dry >= 1) { types[rng.int(0, count - 1)] = 'recruit'; run.dry = 0; } else run.dry = (run.dry || 0) + 1; } else run.dry = 0;
    let dangers = count === 3 ? [0, 1, 2] : rng.pick([[1, 2], [0, 1], [0, 2], [1, 2], [1, 1]]);
    if (n < 2) dangers = count === 3 ? [0, 1, 1] : [0, 1];
    dangers = rng.shuffle(dangers);
    const mods = Object.keys(G.ROAD_MODS);
    return types.map((t, i) => ({
      danger: dangers[i], mod: n >= 2 && rng.chance(0.3) ? rng.pick(mods) : null, poi: t, known: !(n >= 2 && rng.chance(0.14)), fresh,
    }));
  };

  P.rollOffers = function (k, up) {
    const rng = this.run.rng, n = this.run.legsDone + (up ? 6 : 0);
    const tw = [0, Math.max(8, 70 - 3 * n), Math.min(40, 24 + n * 0.8), Math.min(36, 1 + n * 1.7), n < 8 ? 0 : Math.min(24, (n - 7) * 1.5), n < 15 ? 0 : Math.min(11, (n - 14) * 0.6)];
    const out = [];
    for (let i = 0; i < k; i++) {
      const tier = rng.weighted([1, 2, 3, 4, 5], t => tw[t]);
      let ids = G.RECRUITABLE.filter(id => G.UNITS[id].tier === tier && !out.some(o => o.unit === id));
      if (!ids.length) ids = G.RECRUITABLE.filter(id => G.UNITS[id].tier === tier);
      const id = rng.pick(ids);
      const level = 1;
      const price = Math.round(G.UNITS[id].cost * rng.range(0.9, 1.1) * Math.max(0.4, 1 + this.g('recruitCost')));
      out.push({ unit: id, level, price, sold: false });
    }
    return out;
  };
  // a shelf of items for sale: one per entry of kinds ('battle' | 'camp' | null), never the same thing twice
  P.rollCons = function (kinds, mul, stock, pool) {
    const rng = this.run.rng, out = [];
    const disc = Math.max(0.5, 1 + this.g('consCost')) * G.BAL.itemCost(this.run.legsDone);    // dearer the farther north
    for (let i = 0; i < kinds.length; i++) {
      let id, guard = 0;
      do { id = pool ? rng.pick(pool) : this.randomCons(rng, kinds[i]); } while (out.some(o => o.id === id) && guard++ < 30);
      if (out.some(o => o.id === id)) continue;
      out.push({ id, price: Math.max(5, Math.round(G.CONSUMABLES[id].price * mul * rng.range(0.92, 1.08) * disc)), left: stock || 1 });
    }
    return out;
  };
  // soldiers on the roll (a sellsword hired for one stage does not take up a place)
  P.headcount = function () { let c = 0; for (const u of this.run.roster) if (!u.temp) c++; return c; };
  P.makeReward = function (title, text, options) { return { type: 'reward', title, text, options, taken: false }; };
  P.makePoi = function (type) {
    const run = this.run, rng = run.rng, n = run.legsDone;
    switch (type) {
      case 'recruit': return { type, offers: this.rollOffers(5), rerolls: 0 };
      case 'merchant': {
        const rid = this.randomRelic(null, 1)[0];
        return { type, cons: this.rollCons(['battle', 'battle', 'battle', 'camp', 'camp'], 1, 2), relic: { id: rid, price: Math.round(190 + n * 10 + rng.range(-15, 15)), sold: false } };
      }
      case 'apothecary': return { type, cons: this.rollCons(['battle', 'battle', 'battle', 'battle', 'battle', 'camp', 'camp', 'camp'], 0.85, 3) };
      case 'smith': return { type, cons: this.rollCons(['camp', 'camp'], 0.85, 1, ['whetstone', 'rivets', 'salve']) };
      case 'healer': return { type };
      case 'camp': return { type, used: false };
      case 'shrine': return this.makeEventPoi(rng.pick(['shrine_blood', 'shrine_mercy', 'shrine_fortune', 'shrine_war']));
      case 'altar': return this.makeEventPoi('altar');
      case 'lair': return this.makeEventPoi('lair');
      case 'moneylender': return this.makeEventPoi('moneylender');
      case 'sanctuary': {
        for (const u of run.roster) { this.sim.mend(u, 0.5); if (u.affl.length) { u.affl.shift(); this.sim.recalc(u); } if (!u.noRegen) u.hp = u.maxHp; }
        return { type, relics: this.randomRelic(null, 3), taken: false };
      }
      default: return this.makeEventPoi(this.pickEvent());
    }
  };

  // ================================================================ actions: recruiting
  P.buyUnit = function (poi, i) {
    const o = poi.offers[i], run = this.run;
    if (!o || o.sold) return 'sold';
    if (this.g('noRecruit')) return 'pact';
    if (this.headcount() >= this.cap) return 'full';
    if (run.gold < o.price) return 'gold';
    run.gold -= o.price; o.sold = true;
    this.addRecruit(o.unit, 1, false, this.g('recruitForge') ? { forge: 1 } : null);
    return true;
  };
  P.rerollCost = function (poi) { return 10 + 10 * poi.rerolls; };
  P.reroll = function (poi) {
    const c = this.rerollCost(poi);
    if (this.run.gold < c) return 'gold';
    this.run.gold -= c; poi.rerolls++; poi.offers = this.rollOffers(5);
    return true;
  };
  

  P.buyCons = function (poi, i) {
    const o = poi.cons[i];
    if (!o || !(o.left > 0)) return 'sold';
    if (this.run.gold < o.price) return 'gold';
    if (this.bagCount() >= this.bagCap) return 'bag';
    this.run.gold -= o.price; o.left--; this.addCons(o.id, 1, true);
    return true;
  };
  P.buyRelic = function (poi) {
    const o = poi.relic;
    if (!o || o.sold) return 'sold';
    if (this.run.gold < o.price) return 'gold';
    this.run.gold -= o.price; o.sold = true; this.addRelic(o.id);
    return true;
  };

  // ================================================================ the satchel: battle items and camp supplies
  // Why an item cannot be used right now ('' when it can):
  //   none - you have none            stop - pointless at a stop (it would run out before the road resumes)
  //   field - nothing on the field to hit
  //   noneed - it would do nothing    active - already in effect      march - only on the march, not this late
  //   pact - your pact forbids it
  P.itemBlock = function (id) {
    const run = this.run, sim = this.sim, c = G.CONSUMABLES[id], leg = this.leg;
    if (!c || !(run.cons[id] > 0)) return 'none';
    const march = this.state === 'march';
    if (!march && this.state !== 'poi') return 'stop';
    if (this.g('noItems')) return 'pact';
    if (c.use === 'battle') {
      if (!march && (c.boon || id === 'hounds' || id === 'aegis')) return 'stop';   // it would run out before the road resumes
      if (id === 'salts') return sim.downed.length ? '' : 'noneed';
      if (id === 'draught') return sim.units.some(u => u.team === 0 && !u.dead && !u.down && u.hp < u.maxHp * 0.98) ? '' : 'noneed';
      if (id === 'fireflask' || id === 'frostbomb' || id === 'thunder' || id === 'nets' || id === 'holywater') {
        if (sim.fieldCount === 0) return 'field';
        if (id === 'holywater' && !sim.units.some(e => e.team === 1 && !e.dead && e.inF && (e.def.tags.indexOf('undead') >= 0 || e.def.tags.indexOf('demon') >= 0))) return 'noneed';
      }
      if (c.boon && sim.boons[id] > 2) return 'active';
      return '';
    }
    if (c.march && (!march || !leg || leg.skirmish || leg.bountyUsed || leg.dist > leg.length - 650)) return 'march';
    if (c.stage) return run.stage[id] ? 'active' : '';
    const ro = run.roster;
    if (id === 'bandage' || id === 'kit') return ro.some(u => u.scar > 0.005) ? '' : 'noneed';
    if (id === 'elixir') return ro.some(u => u.affl.length > 0) ? '' : 'noneed';
    if (id === 'contract') return ro.some(u => u.temp) ? 'active' : '';
    return '';
  };
  P.useItem = function (id) {
    const why = this.itemBlock(id);
    if (why) return why;
    const run = this.run, sim = this.sim, c = G.CONSUMABLES[id], n = run.legsDone, an = sim.anchor;
    const squad = sim.units.filter(u => u.team === 0 && !u.dead);
    const foes = sim.units.filter(u => u.team === 1 && !u.dead && u.inF);
    const longer = 1 + this.g('boonDur');
    if (c.boon) sim.addBoon(id, c.dur * longer);
    if (c.stage) { run.stage[id] = 1; sim.recalcTeam(); }
    switch (id) {
      case 'draught': for (const u of squad) sim.heal(null, u, u.maxHp * 0.3); break;
      case 'aegis': for (const u of squad) sim.shieldUp(u, u.maxHp * 0.3, 10 * longer); break;
      case 'banner': for (const u of squad) sim.cleanse(u); break;
      case 'salts': sim.reviveDowned(0.4, true); break;
      case 'hounds': for (let i = 0; i < 4; i++) { const h = sim.spawnAlly('hound', an.x + (i - 1.5) * 50, an.y - 84 - (i % 2) * 16, 25, 1 + 0.09 * n, null); if (h) h.keep = true; } break;
      case 'fireflask': for (const e of foes) { const b = e.def.boss ? 1 / 3 : 1; sim.damage(null, e, e.maxHp * 0.12 * b, 'pure', null); if (!e.dead) sim.burn(e, e.maxHp * 0.015 * b, 4, null); } break;
      case 'frostbomb': for (const e of foes) { sim.stun(e, 1.2, null); sim.slow(e, 0.5, 7); } break;
      case 'thunder': for (const e of foes) sim.stun(e, 3, null); break;
      case 'nets': for (const e of foes) if (!e.flying) sim.root(e, 4, null); break;
      case 'holywater':
        for (const e of foes) {
          const tg = e.def.tags;
          if (tg.indexOf('undead') < 0 && tg.indexOf('demon') < 0) continue;
          sim.damage(null, e, e.maxHp * (e.def.boss ? 0.08 : 0.28), 'pure', null);
          if (!e.dead) sim.stun(e, 2, null);
        }
        break;
      case 'bandage': {
        let b = null;
        for (const u of run.roster) if (!b || u.scar > b.scar) b = u;
        sim.mend(b, 1); if (this.state === 'poi' && !b.noRegen) b.hp = b.maxHp;
        this.toast(b.name + ' the ' + b.def.name + ' is bandaged: scars mended', 'good');
        break;
      }
      case 'kit': for (const u of run.roster) { sim.mend(u, 0.4); if (this.state === 'poi' && !u.noRegen) u.hp = u.maxHp; } break;
      case 'elixir': for (const u of run.roster) if (u.affl.length) { u.affl.shift(); sim.recalc(u); } break;
      case 'contract': {
        const tier = U.clamp(2 + Math.floor(n / 8), 2, 4);
        let ids = G.RECRUITABLE.filter(k => G.UNITS[k].tier === tier && !G.UNITS[k].income && !G.UNITS[k].grow);
        if (!ids.length) ids = G.RECRUITABLE.filter(k => G.UNITS[k].tier === tier);
        const u = this.addRecruit(run.rng.pick(ids), Math.min(4, 1 + Math.floor(n / 6)), true, { temp: true });
        run.recruited--;
        this.toast(u.name + ' the ' + u.def.name + ' takes your coin - and marches with you to the next stop', 'good');
        break;
      }
      case 'bounty': {
        const leg = this.leg;
        const w = this.makeWave(leg, 'elite', (leg.budgetU || 12) * 0.2, leg.dist + 230);
        w.bounty = true; leg.bountyUsed = true;
        leg.waves.push(w);
        this.toast('The notice is posted. Someone is coming to collect.', 'bad');
        break;
      }
    }
    if (this.state === 'march') {                  // relics that answer to the satchel
      const st = this.g('itemStun'), sh = this.g('itemShield');
      if (st) for (const e of foes) if (!e.dead) sim.stun(e, st, null);
      if (sh) for (const u of squad) sim.shieldUp(u, u.maxHp * sh, 8);
    }
    const kept = false;
    if (kept) this.toast('The ' + c.name + ' is not used up!', 'good');
    else { run.cons[id]--; if (run.cons[id] <= 0) delete run.cons[id]; }
    run.itemsUsed = (run.itemsUsed || 0) + 1;
    sim.emit({ t: 'item', k: id, x: an.x, y: an.y - 20, battle: c.use === 'battle' });
    this.fire('item', id);
    if (this.state === 'poi') this.save();
    return true;
  };
  // the items in the satchel, in the order they are shown (and numbered for the keyboard)
  P.bagList = function () {
    const cs = this.run.cons, out = [];
    for (const k of G.CAT_ORDER) for (const id of G.CONS_IDS) if (G.CONSUMABLES[id].cat === k && cs[id] > 0) out.push(id);
    return out;
  };

  // ================================================================ actions: healer / camp / forge / drill
  P.needsHeal = function (u) { return u.scar > 0.01 || u.affl.length > 0; };
  P.healCost = function (u) {
    const t = u.def.tier || 1;
    return Math.ceil((6 + 95 * u.scar + 14 * u.affl.length) * (0.5 + 0.25 * t) * (1 + 0.015 * this.run.legsDone) * Math.max(0.3, 1 + this.g('healCost')));
  };
  P.fullMend = function (u) { u.scar = 0; u.affl.length = 0; this.sim.recalc(u); u.hp = u.maxHp; };
  P.healUnit = function (u) {
    if (!this.needsHeal(u)) return 'none';
    const c = this.healCost(u);
    if (this.run.gold < c) return 'gold';
    this.run.gold -= c; this.fullMend(u);
    return true;
  };
  P.healAllCost = function () {
    let s = 0;
    for (const u of this.run.roster) if (this.needsHeal(u)) s += this.healCost(u);
    return Math.ceil(s * 0.85);
  };
  P.healAll = function () {
    const c = this.healAllCost();
    if (c <= 0) return 'none';
    if (this.run.gold < c) return 'gold';
    this.run.gold -= c;
    for (const u of this.run.roster) this.fullMend(u);
    return true;
  };
  P.campAction = function (poi, a) {
    if (poi.used) return 'used';
    const run = this.run, n = run.legsDone;
    if (a === 'rest') {
      const f = 0.6 + this.g('restBonus');
      for (const u of run.roster) { this.sim.mend(u, f); if (u.affl.length) u.affl.shift(); this.sim.recalc(u); u.hp = u.maxHp; }
    } else if (a === 'drill') {
      run.bless.dmg += 0.03; this.refreshRelics();
    } else if (a === 'forage') {
      this.addGold(45 + 9 * n);
    } else return false;
    poi.used = a;
    return true;
  };
  P.forgeCost = function (u) { return Math.round(35 * (u.forge + 1) * (0.6 + 0.4 * (u.def.tier || 1))); };
  P.forgeUnit = function (u) {
    if (u.forge >= 3) return 'max';
    const c = this.forgeCost(u);
    if (this.run.gold < c) return 'gold';
    this.run.gold -= c; u.forge++;
    const f = u.hp / u.maxHp; this.sim.recalc(u); u.hp = u.maxHp * f;
    return true;
  };
  P.takeRelic = function (poi, i) {
    if (poi.taken) return false;
    poi.taken = true; this.addRelic(poi.relics[i]);
    return true;
  };
  P.takeReward = function (poi, i) {
    if (poi.taken) return false;
    const o = poi.options[i];
    if (!o) return false;
    if (o.kind === 'unit' && this.headcount() >= this.cap) return 'full';
    poi.taken = true;
    if (o.kind === 'relic') this.addRelic(o.id);
    else if (o.kind === 'gold') this.addGold(o.amt);
    else if (o.kind === 'renown') this.addRenown(o.amt);
    else if (o.kind === 'mend') { for (const u of this.run.roster) { this.sim.mend(u, o.amt); this.sim.recalc(u); u.hp = u.maxHp; } }
    else if (o.kind === 'unit') this.addRecruit(o.id, o.level || 1);
    return true;
  };
  P.rewardLabel = function (o) {
    if (o.kind === 'relic') return { title: G.RELICS[o.id].name, sub: 'Relic', desc: G.RELICS[o.id].desc };
    if (o.kind === 'gold') return { title: o.amt + ' gold', sub: 'Coin', desc: 'Cold, reliable coin.' };
    if (o.kind === 'renown') return { title: o.amt + ' renown', sub: 'Fame', desc: 'Word of the deed travels ahead of you. Renown raises how many soldiers will follow your banner.' };
    if (o.kind === 'mend') return { title: 'Field surgeons', sub: 'Mending', desc: 'Every soldier has ' + Math.round(o.amt * 100) + '% of their scars mended.' };
    return { title: G.UNITS[o.id].name, sub: 'Recruit', desc: G.UNITS[o.id].adesc || G.UNITS[o.id].desc };
  };

  // ================================================================ arrival / departure flow
  P.healUp = function () {
    for (const u of this.sim.units) if (u.team === 0 && !u.dead && !u.noRegen) u.hp = u.maxHp;
  };
  P.relicMatured = function (r) {
    const d = G.RELICS[r.id];
    if (r.id === 'dragon_egg') return;                    // handled each arrival (needs a free place)
    this.toast(d.name + ' is fulfilled!', 'gold');
    if (r.id === 'pact_hunted') this.panels.push(this.makeReward('The Hunt Ends', 'You have outlived everything they sent. Claim your prize.', this.randomRelic(null, 3).map(id => ({ kind: 'relic', id }))));
  };
  P.arrive = function () {
    const run = this.run, leg = this.leg, sim = this.sim, rng = run.rng;
    sim.marchOn = false; sim.zones.length = 0; sim.projs.length = 0; sim.beams.length = 0;
    sim.clearBoons(); sim.combat = false; sim.joined = false; sim.vel = 0;
    sim.reviveDowned();
    for (const u of sim.units) if (u.summon && u.life > 0) u.dead = true;
    sim.units = sim.units.filter(u => !u.dead);
    this.state = 'poi';
    if (leg.skirmish) { this.healUp(); this.fire('poi'); this.save(); return; }
    run.legsDone++;
    this.panels = [];
    // what was bought for one stage ends here: supplies wear off, and the sellsword takes their leave
    run.stage = {};
    for (const u of run.roster.slice()) {
      if (!u.temp) continue;
      this.removeUnit(u); u.dead = true;
      this.toast(u.name + ' the ' + u.def.name + ' has earned their coin and moves on', '');
    }
    sim.units = sim.units.filter(u => !u.dead);
    for (const r of run.relics) { r.c = (r.c || 0) + 1; const d = G.RELICS[r.id]; if (d.timer && r.c === d.timer) this.relicMatured(r); }
    const egg = run.relics.find(r => r.id === 'dragon_egg');
    if (egg && egg.c >= G.RELICS.dragon_egg.timer && this.headcount() < this.cap) {
      run.relics.splice(run.relics.indexOf(egg), 1);
      this.addRecruit('dragon', 1, true);
      this.toast('The Dragon Egg hatches! A Dragon joins the march.', 'gold');
    }
    for (const k in run.mods) if (run.mods[k] > 0) run.mods[k]--;
    if (run.mods.escortPay && !(run.mods.escort > 0)) { this.addGold(run.mods.escortPay); this.toast('The caravan master pays what he owes.', 'gold'); run.mods.escortPay = 0; }
    for (const u of run.roster.slice()) {
      if (u.def.grow) {
        u.grown++;
        if (u.grown >= u.def.grow.legs) { const old = u.def.name; this.transform(u, u.def.grow.into); this.toast(u.name + ' the ' + old + ' is now a ' + u.def.name + '!', 'gold'); }
      }
    }
    this.refreshRelics();
    const lm = this.g('legMend');
    if (lm > 0) for (const u of run.roster) sim.mend(u, lm);
    if (this.g('stipend')) this.addGold(this.g('stipend'));
    const it = this.g('interest');
    if (it) { const amt = Math.min(40, Math.floor(run.gold * it)); if (amt > 0) { run.gold += amt; run.goldEarned += amt; this.toast('Vault interest: +' + amt + ' gold', 'gold'); } }
    if (run.invest && run.legsDone >= run.invest.due) { run.gold += run.invest.amt; this.toast('Your investment returns ' + run.invest.amt + ' gold', 'gold'); run.invest = null; }
    if (run.debt && run.legsDone >= run.debt.due) {
      if (run.gold >= run.debt.amt) { run.gold -= run.debt.amt; this.toast('Debt of ' + run.debt.amt + ' gold repaid', ''); }
      else { run.gold = 0; run.mods.ambush = 3; this.toast('You cannot pay. The collectors take everything - and send hunters.', 'bad'); }
      run.debt = null;
    }
    this.healUp();
    if (leg.isBoss) {
      run.bosses++; run.biome++; run.cycle = Math.floor(run.biome / G.BIOMES.length);
      this.panels.unshift(this.makePoi('sanctuary'));
      sim.recalcTeam();
    } else {
      if (leg.road.danger === 2) {
        const n = run.legsDone;
        const roll = rng.next();
        const prize = roll < 0.35 ? { kind: 'relic', id: this.randomRelic(null, 1)[0] } : roll < 0.7 ? { kind: 'unit', id: this.rollOffers(1, 1)[0].unit } : this.renownMaxed() ? { kind: 'gold', amt: 90 + 12 * n } : { kind: 'renown', amt: 4 };
        this.panels.push(this.makeReward('Spoils of the Perilous Road', 'The hard road pays those who survive it. Take one.', [
          prize, { kind: 'mend', amt: 0.5 }, { kind: 'gold', amt: 50 + 8 * n }]));
      }
      this.panels.push(this.makePoi(leg.road.poi));
    }
    run.lastPoi = [leg.road.poi];
    this.fire('poi');
    this.save();
  };
  P.closePanel = function () {
    this.panels.shift();
    if (this.fight) { const f = this.fight; this.fight = null; this.startSkirmish(f); return 'fight'; }
    if (this.panels.length) { this.fire('poi'); this.save(); return 'poi'; }
    this.roads = this.genRoads();
    this.fire('roads'); this.save();
    return 'roads';
  };
  P.startSkirmish = function (f) {
    this.keepSite();
    const run = this.run, sim = this.sim, n = run.legsDone;
    const leg = this.leg = {
      n, li: Math.max(0, (n - 1) % BAL.LEGS_PER_BIOME), isBoss: false, biome: this.biome, length: 0, dist: 0, waves: [], road: { danger: 1, mod: null, poi: null },
      hazT: 999, ambient: { alive: 0, spawned: true, cleared: false, ambient: true }, bossUnit: null, guardUnit: null, skirmish: true, hpMul: 1, dmgMul: 1, done: false,
    };
    const Bu = this.scaleFor(leg, BAL.budget(n) * (f.mul || 0.45));
    const w = this.makeWave(leg, f.type || 'elite', Bu, 0);
    leg.waves.push(w);
    let sum = 0;
    for (const g of w.groups) for (const s of g.units) sum += G.ENEMIES[s.type].cost * (s.champ ? BAL.CHAMP_COST : 1);
    leg.goldPer = BAL.gold(n) * (f.gold || 0.35) / Math.max(1, sum);
    sim.marchOn = false; sim.rangeMul = 1;
    this.state = 'march';
    this.fire('leg', leg);
  };
  P.depart = function (i) {
    const road = this.roads && this.roads[i];
    if (!road) return false;
    this.roads = null;
    this.startLeg(road);
    if (road.fresh) this.fire('biome', this.biome);
    return true;
  };

  // ================================================================ save / load
  function packUnit(u) { return { type: u.def.id, name: u.name, level: u.level, xp: u.xp, scar: u.scar, affl: u.affl, slot: u.slot, forge: u.forge, grown: u.grown, kills: u.kills, mt: u.mt ? u.mt.r : null, temp: !!u.temp }; }
  P.serialize = function () {
    const run = this.run, o = {};
    for (const k in run) if (k !== 'rng' && k !== 'roster') o[k] = run[k];
    return { v: 4, run: o, rs: run.rng.s, cs: G.rng.s, roster: run.roster.map(packUnit), panels: this.panels, roads: this.roads, fight: this.fight, scroll: this.sim.scroll, spread: this.sim.spread, wid: this.waveId, grid: 8 };
  };
  // storage may be missing (headless) or blocked (private mode, sandboxed frames): never let it throw
  function store() { try { return typeof localStorage !== 'undefined' && localStorage ? localStorage : null; } catch (e) { return null; } }
  P.save = function () {
    if (this.noSave) return;
    const st = store();
    if (!st) return;
    try { st.setItem('noroadback_save', JSON.stringify(this.serialize())); } catch (e) { /* storage full or blocked */ }
  };
  P.restore = function (s) {
    const run = this.run = Object.assign({}, s.run);
    run.rng = new U.RNG(1); run.rng.s = s.rs;
    G.rng = new U.RNG(1); G.rng.s = s.cs;
    run.roster = [];
    this.sim = new G.Sim(this);
    this.sim.scroll = s.scroll || 0; this.sim.spread = 1;
    if (!run.cons) run.cons = {};
    if (!run.stage) run.stage = {};
    this.waveId = s.wid || 0; this.obsChunk = null;
    this.refreshRelics();
    for (const p of s.roster) { const u = this.sim.addPlayer(p.type, p); run.roster.push(u); }
    if (s.grid !== 8) { const f = run.formation; this.applyFormation(G.FORMATIONS[f] ? f : 'line'); run.formation = f; }   // a save from an older grid: form up afresh
    this.updateFrontRow(); this.sim.recalcTeam();
    for (const u of run.roster) u.hp = u.maxHp;
    this.snapToSlots();
    this.panels = s.panels || []; this.roads = s.roads || null; this.fight = s.fight || null;
    const n = Math.max(0, run.legsDone - 1);
    this.leg = { n, li: n % BAL.LEGS_PER_BIOME, isBoss: false, biome: this.biome, length: 1, dist: 1, waves: [], road: { danger: 1, mod: null, poi: (run.lastPoi || [])[0] || null }, hazT: 999,
      ambient: { alive: 0, spawned: true, cleared: false, ambient: true }, bossUnit: null, guardUnit: null, skirmish: false, hpMul: 1, dmgMul: 1, done: true };
    this.state = 'poi';
    if (!this.panels.length && !this.roads) this.roads = this.genRoads();
    this.fire('start');
    this.fire(this.panels.length ? 'poi' : 'roads');
  };
  G.loadSave = function () {
    const st = store();
    if (!st) return null;
    try { const s = st.getItem('noroadback_save'); const o = s ? JSON.parse(s) : null; return o && o.v === 4 ? o : null; } catch (e) { return null; }
  };
  G.clearSave = function () { const st = store(); if (st) try { st.removeItem('noroadback_save'); } catch (e) { /* ignore */ } };
  G.loadBest = function () {
    const st = store();
    if (!st) return null;
    try { const s = st.getItem('noroadback_best'); return s ? JSON.parse(s) : null; } catch (e) { return null; }
  };
  G.saveBest = function (sum) {
    const st = store();
    if (!st) return false;
    const b = G.loadBest();
    if (b && b.leagues >= sum.leagues) return false;
    try { st.setItem('noroadback_best', JSON.stringify(sum)); } catch (e) { /* ignore */ }
    return true;
  };
})(typeof window !== 'undefined' ? window : globalThis);
