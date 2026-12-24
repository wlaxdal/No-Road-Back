// NO ROAD BACK - formations, points of interest, shops, roads, save/load. Extends G.Game. Headless-safe.
(function (root) {
  'use strict';
  const G = root.G;
  const U = G.util, CFG = G.CFG, BAL = G.BAL;
  const P = G.Game.prototype;
  const MIDC = (CFG.COLS - 1) / 2;                 // the middle column (there are seven)
  const ORDER = (function () { const o = [MIDC]; for (let d = 1; d <= MIDC; d++) o.push(MIDC - d, MIDC + d); return o; })();   // the columns, from the middle outwards

  // ================================================================ formations
  function row(r, cols) { return (cols || ORDER).map(c => [c, r]); }
  // posts written as [d, r]: the posts d steps out from the middle on either side (0 = the centre post, 3 = the two ends) in rank r
  function pair(list) { const o = []; for (const s of list) { if (s[0] === 0) o.push([MIDC, s[1]]); else o.push([MIDC - s[0], s[1]], [MIDC + s[0], s[1]]); } return o; }
  // where each kind of soldier first stands, in order of preference: seven posts across, three ranks deep (rank 0 leads)
  function firstPosts() {
    const front = row(0).concat(row(1));
    const back = row(2).concat(row(1).reverse());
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
    if (this.sim && this.sim.formHold) this.sim.endForm();      // a post set by hand: the squad back on the grid, out of any formation taken up with Form
    const old = u.slot ? { c: u.slot.c, r: u.slot.r } : null, moved = [];
    for (let k = 0; k <= (wideOf(u) ? 1 : 0); k++) { const o = this.slotTaken(c + k, r, u); if (o && moved.indexOf(o) < 0) moved.push(o); }
    u.slot = { c, r };
    for (const o of moved) o.slot = null;
    for (const o of moved) {
      let put = null;
      if (old) for (let k = 0; k <= (wideOf(u) ? 1 : 0) && !put; k++) if (this.slotFits(o, old.c + k, old.r)) put = { c: old.c + k, r: old.r };
      o.slot = put || this.freeSlotFor(o);
    }
    this.updateFrontRow(); this.sim.recalcTeam();
    return true;
  };
  // The company forms up for the first time: fighters in front, marksmen and casters behind. After that every soldier
  // stands where the player puts them.
  P.formUp = function () {
    const run = this.run, T = firstPosts(), taken = {};
    const all = [];
    for (let r = 0; r < CFG.ROWS; r++) for (const c of ORDER) all.push([c, r]);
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
    this.updateFrontRow(); this.sim.recalcTeam();
  };
  // while paused at a stop: units drift to their places so formation edits are visible
  P.settle = function (dt) {
    const sim = this.sim, p = {};
    sim.updateCam(dt, true);     // the view keeps easing back to the stop (it may have followed a fight far up the road, or been drawn back for a big squad)
    for (const u of sim.units) {
      if (u.dead || u.team !== 0) continue;
      let gx, gy;
      if (u.summon) { const ow = u.owner && !u.owner.dead ? u.owner : null; if (!ow) continue; gx = ow.x + 32; gy = ow.y - 12; }
      else { sim.slotPos(u, p); gx = p.x; gy = p.y; }
      const dx = gx - u.x, dy = gy - u.y, d = Math.sqrt(dx * dx + dy * dy);
      u.moving = d > 2; u.target = null; u.kx = 0; u.ky = 0; u.stun = 0; u.fearT = 0; u.root = 0; u.leap = null; u.charge = null; u.h = 0;
      if (d > 2) { const s = Math.min(d, 260 * dt); u.x += dx / d * s; u.y += dy / d * s; u.face = Math.atan2(dy, dx); } else u.face = -Math.PI / 2;
      if (u.flash > 0) u.flash -= dt;
    }
  };

  // ================================================================ POI catalogue
  G.POI = {
    recruit: { name: 'Mustering Post', icon: 'tent', desc: 'Sellswords and volunteers wait by the road, eager for coin.', retired: true },   // no longer a stop: there are recruits at every stop now
    camp: { name: 'Campsite', icon: 'fire', desc: 'A sheltered hollow, and soldiers by the fire.' },      // the first stop of every march, and never seen again (user, 2026-12-21)
    healer: { name: 'Holy Shrine', icon: 'cross', desc: 'The Sisters of the Lamp mend what battle breaks.' },
    shrine: { name: 'War Shrine', icon: 'shrine', desc: 'The old gods of battle still listen here.' },
    altar: { name: 'Altar of Pacts', icon: 'altar', desc: 'Suffer now. Be rewarded later.' },
    moneylender: { name: 'Moneylender', icon: 'coin', desc: 'Gold now, or gold later.' },
    event: { retired: true, name: 'Something on the Road', icon: 'question', desc: 'Who can say?' },
    sanctuary: { name: 'Sanctuary', icon: 'star', desc: 'Peace, and a place for one more soldier.' },
  };
  // after a lord falls the column rests on the lord's own ground, one for each land (user, 2026-12-20): its name and line
  // follow the land the column stands in (sites.js paints it; a land without one would still have the Sanctuary)
  G.LORD_STOPS = {
    greenwood: { name: "Garrick's Stockade", desc: "The Robber Baron's gate is down. Rest, and one more soldier." },
    frostpeak: { name: "The Jarl's Longhall", desc: "The jarl's fire burns for you now. Rest, and one more soldier." },
    coast: { name: "The Wreckers' Cove", desc: "The false light guides no ship now. Rest, and one more soldier." },
    gloomweald: { name: 'The Hollow of Webs', desc: "The Weaver Queen's web hangs empty. Rest, and one more soldier." },
    mire: { name: "The Troll King's Causeway", desc: 'No toll on the causeway now. Rest, and one more soldier.' },
    barrow: { name: 'The Opened Barrow', desc: 'The Barrow King sleeps again. Rest, and one more soldier.' },
    ashen: { name: 'The Sealed Pit', desc: 'The pit is sealed, its fires low. Rest, and one more soldier.' },
    blight: { name: "The Titan's Shell", desc: 'Only the husk remains. Rest, and one more soldier.' },
    sporewood: { name: 'The Withered Ring', desc: 'The ring is dead and grey. Rest, and one more soldier.' },
    steppe: { name: "The Khan's Camp", desc: "The Khan's camp is yours tonight. Rest, and one more soldier." },
    ruins: { name: "The Magister's Foundry", desc: 'The furnace cools. Rest, and one more soldier.' },
    dunes: { name: 'The Tomb Gate', desc: 'The Buried King is buried again. Rest, and one more soldier.' },
    peaks: { name: 'The Stormspire', desc: 'The storm has broken. Rest, and one more soldier.' },
    garden: { name: 'The Shattered Court', desc: "The Glass Queen's court lies in pieces. Rest, and one more soldier." },
  };
  function lordStop() { const g = typeof window !== 'undefined' && window.EM && window.EM.game, b = g && (g.leg ? g.leg.biome : g.biome); return b ? G.LORD_STOPS[b.id] : null; }
  Object.defineProperty(G.POI.sanctuary, 'name', { get: function () { const L = lordStop(); return L ? L.name : 'Sanctuary'; } });
  Object.defineProperty(G.POI.sanctuary, 'desc', { get: function () { const L = lordStop(); return L ? L.desc : 'Peace, and a place for one more soldier.'; } });

  P.poiWeights = function () {
    const run = this.run, n = run.legsDone;
    let scar = 0;
    for (const u of run.roster) scar += u.scar + u.affl.length * 0.08;
    scar /= Math.max(1, run.roster.length);
    const need = this.cap - run.roster.length;
    return {
      healer: 12 + scar * 90,
      shrine: 10, altar: n >= 1 ? 5 : 0, moneylender: n >= 1 ? 4 : 0,      // both from road 2 on
    };
  };
  // the stops the roads from here lead to: k kinds, all different, and never the kind of stop the column stands at
  // (user, 2026-12-17). There are always enough: five kinds from road 2 on (the campsite went on 2026-12-20: user)
  P.pickPoiTypes = function (k) {
    const rng = this.run.rng, w = this.poiWeights(), here = this.run.lastPoi || [];
    const out = [];
    for (let i = 0; i < k; i++) {
      let keys = Object.keys(w).filter(t => out.indexOf(t) < 0 && w[t] > 0 && here.indexOf(t) < 0);
      if (!keys.length) keys = Object.keys(w).filter(t => out.indexOf(t) < 0 && w[t] > 0);
      out.push(rng.weighted(keys, t => w[t]));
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
    const count = 3;
    const types = this.pickPoiTypes(count);
    let dangers = count === 3 ? [0, 1, 2] : rng.pick([[1, 2], [0, 1], [0, 2], [1, 2], [1, 1]]);
    dangers = rng.shuffle(dangers);
    // One road in every land is marched at night, whichever of the three is taken. Which one is drawn when the land's
    // first road is laid out: never the lord's road, and in the first land not before the third road, where the other
    // conditions begin too. A night road has no other condition, and no other road is ever a night road.
    const land = Math.floor(n / BAL.LEGS_PER_BIOME), last = BAL.LEGS_PER_BIOME - 2;
    if (!run.night || run.night.land !== land) run.night = { land, li: rng.int(Math.min(last, Math.max(li, land === 0 ? 2 : 0)), last) };
    const night = li === run.night.li;
    // From the third road, each other condition comes up on about one road in ten (only Fogbound is left: Big Game, the
    // Narrow Pass, Teeming and Ambush Alley are gone, user 2026-12-17, and fog kept the share it had)
    const mods = Object.keys(G.ROAD_MODS).filter(k => k !== 'night');
    // One sign hides where it leads at a lord's stop, always, and none does anywhere else, the campsite included (user,
    // 2026-12-21)
    const veil = fresh ? rng.int(0, count - 1) : -1;
    return types.map((t, i) => ({
      danger: dangers[i], mod: night ? 'night' : n >= 2 && rng.chance(0.1 * mods.length) ? rng.pick(mods) : null, poi: t, known: i !== veil, fresh,
    }));
  };

  // the rarities (1-6) of the soldiers for hire in each land, the first land first, any of them at even odds (as the user
  // set them out, 2026-12-18): Common and Uncommon, then a Rare among them, then Uncommon and Rare, Rare and Epic, a
  // Legendary among those, Epic and Legendary, Legendary alone, and from the eighth land (the second cycle) on, Legendary
  // and Ancient. Summons go by land too (CALL_TIERS).
  // The rarities of the soldiers for hire, by the road just marched (user, 2026-12-19: by the land before). Each row is
  // the odds, in percent, of Common, Uncommon, Rare, Epic, Legendary and Ancient at the stop that ends that road: the
  // first row the first road's (the campsite), the last from the 41st road on. (The 26th's adds up to 95 as
  // it was given: its odds are shared out in the same proportions.)
  // (Roads 2-10 given about twice the Uncommon, the Rare as it was and the Common cut to make room, none after the seventh
  // road: user, 2026-12-21.)
  G.HIRE_ODDS = [[100], [80, 20], [60, 40], [40, 60], [30, 60, 10], [15, 70, 15], [0, 80, 20], [0, 75, 25], [0, 70, 30], [0, 65, 35],
    [0, 60, 40], [0, 50, 50], [0, 40, 60], [0, 30, 70], [0, 20, 75, 5], [0, 10, 80, 10], [0, 0, 85, 15], [0, 0, 80, 20], [0, 0, 75, 25], [0, 0, 70, 30],
    [0, 0, 65, 35], [0, 0, 60, 40], [0, 0, 55, 45], [0, 0, 50, 50], [0, 0, 45, 50, 5], [0, 0, 35, 50, 10], [0, 0, 30, 55, 15], [0, 0, 25, 55, 20], [0, 0, 20, 55, 25], [0, 0, 10, 60, 30],
    [0, 0, 0, 60, 40], [0, 0, 0, 50, 50], [0, 0, 0, 40, 60], [0, 0, 0, 30, 70], [0, 0, 0, 20, 80], [0, 0, 0, 10, 85, 5], [0, 0, 0, 0, 90, 10], [0, 0, 0, 0, 80, 20], [0, 0, 0, 0, 70, 30], [0, 0, 0, 0, 60, 40],
    [0, 0, 0, 0, 50, 50]];
  P.hireOdds = function (legs) { const T = G.HIRE_ODDS, n = legs == null ? this.run.legsDone : legs; return T[Math.max(0, Math.min(T.length - 1, n - 1))]; };
  // what a soldier for hire costs at a stop, on average, after that many roads (the purse on a lord's road goes by it)
  P.hireAvg = function (legs) {
    const od = this.hireOdds(legs); let sum = 0, w = 0;
    od.forEach(function (p, i) { if (!p) return; const ids = G.RECRUITABLE.filter(id => G.UNITS[id].tier === i + 1); if (!ids.length) return; sum += p * ids.reduce((a, id) => a + G.UNITS[id].cost, 0) / ids.length; w += p; });
    return w ? sum / w * BAL.MUSTER_COST * BAL.hireCost(legs == null ? this.run.legsDone : legs) : 60;
  };
  // how many squad places a soldier takes: two for one that stands across two posts (user, 2026-12-19)
  G.placesOf = function (d) { return d && d.wide ? 2 : 1; };
  P.roomFor = function (d) { return this.headcount() + G.placesOf(typeof d === 'string' ? G.UNITS[d] : d) <= this.cap; };
  // soldiers for hire, at every stop: of the road's rarities, and dearer with every road (BAL.hireCost)
  P.rollOffers = function (k) {
    const rng = this.run.rng, od = this.hireOdds(), tiers = od.map((p, i) => i + 1).filter(t => od[t - 1] > 0 && G.RECRUITABLE.some(id => G.UNITS[id].tier === t));
    const out = [], up = BAL.hireCost(this.run.legsDone);
    for (let i = 0; i < k; i++) {
      const tier = rng.weighted(tiers, t => od[t - 1]);
      let ids = G.RECRUITABLE.filter(id => G.UNITS[id].tier === tier && !out.some(o => o.unit === id));
      if (!ids.length) ids = G.RECRUITABLE.filter(id => G.UNITS[id].tier === tier);
      const id = rng.pick(ids);
      const level = 1;
      const price = Math.round(G.UNITS[id].cost * rng.range(0.9, 1.1) * up);
      out.push({ unit: id, level, price, sold: false });
    }
    return out;
  };
  // soldiers on the roll (a sellsword hired for one stage does not take up a place)
  P.headcount = function () { let c = 0; for (const u of this.run.roster) if (!u.temp) c += G.placesOf(u.def); return c; };      // places taken: two for a soldier across two posts
  P.makeReward = function (title, text, options) { return { type: 'reward', title, text, options, taken: false }; };
  // Every stop but the campsite, a lord's too (user, 2026-12-21), sells relics and vintages, mixed (G.RELIC_SHOPS): the altar, the Holy Shrine, the moneylender's and the War
  // Shrine (user, 2026-12-20; each sold one kind or the other before). Every shelf laid out is half of each, the fifth of either kind.
  // Each lays out five, never one the company already carries, and there is no fresh look at them (user, 2026-12-21).
  // Any number of the five may be bought (user, 2026-12-23: one, and then the rest of the shelf shut, before). A relic's price rises along the road on the same curve as the items do,
  // less a fifth through the first land, that discount shrinking over the second to none from the tenth road on (user,
  // 2026-12-18: at the first land's altar a summons and a relic are both within reach). About 100 after the first road,
  // 150 after the fourth, 248 after the eighth, 294 after the tenth and 415 after the twentieth; vintages cost the same
  P.relicOff = function (legs) { const N = G.BAL.LEGS_PER_BIOME; return 0.2 * Math.max(0, Math.min(1, (2 * N - legs) / N)); };
  // the prize for a lord slain with the squad at its fullest: what a relic costs on that road, so it grows as prices do
  // (user, 2026-12-22: it was the lord's own gold over again, 200 at the fifth lord, about 2.4 times less)
  P.lordPrize = function () { return Math.round(173 * G.BAL.itemCost(this.run.legsDone) / 10) * 10; };
  P.relicBase = function (legs) { return 173 * G.BAL.itemCost(legs) * (1 - this.relicOff(legs)); };
  P.relicOffers = function (n, pool, avoid) {        // avoid: the ones just shown, not shown again while there are others
    if (pool === G.MIX_POOL) {                        // half relics, half vintages (the odd one either), the one making up for the other if it runs short; their places mixed
      const h = Math.floor(n / 2) + (n % 2 && this.run.rng.chance(0.5) ? 1 : 0), have = p => p.filter(id => !this.hasRelic(id)).length;
      let a = Math.min(h, have(G.RELIC_POOL)), b = Math.min(n - a, have(G.INVEST_POOL)); a = Math.min(n - b, have(G.RELIC_POOL));
      const out = this.relicOffers(a, G.RELIC_POOL, avoid).concat(this.relicOffers(b, G.INVEST_POOL, avoid));
      return this.run.rng.sample(out, out.length);
    }
    if (n <= 0) return [];
    const run = this.run, c = pool.filter(id => !this.hasRelic(id)), fresh = avoid ? c.filter(id => avoid.indexOf(id) < 0) : c;
    let ids = run.rng.sample(fresh, Math.min(n, fresh.length));
    if (ids.length < n && c.length > ids.length) ids = ids.concat(run.rng.sample(c.filter(id => ids.indexOf(id) < 0), Math.min(n, c.length) - ids.length));
    return ids.map(id => ({ id: id, price: Math.round(this.relicBase(run.legsDone) * run.rng.range(0.93, 1.07)), sold: false, rp: 1 }));      // rp: priced with the early discount
  };
  // what a relic for sale costs
  P.relicPrice = function (o) { return o.price; };
  G.SHELF = 5;      // relics and vintages laid out at a stop (user, 2026-12-21; four before)
  P.makePoi = function (type) {
    const p = this.makePoi0(type);
    if (p && G.RELIC_SHOPS[type]) { p.relicShelf = this.relicOffers(G.SHELF, G.RELIC_SHOPS[type]); p.relicFrom = type; }      // (the kind of stop: a War Shrine's panel is the event 'shrine_war')
    return p;
  };

  // ================================================================ summons: called up for one battle
  // No stop sells them (user, 2026-12-18): as the column sets out on a lord's road, the land offers three tokens, each
  // the thing that calls one up (an egg, a feather, a shell...), and one may be taken, free (giftOffer). Their rarity
  // goes by the land (CALL_TIERS): only Common in the first, a rarity alone or two side by side in each land after
  // (either of two at even odds for each token), climbing to only Ancient from the ninth on. A token waits in a summons
  // slot - one at first, a second once three lords have fallen, a third after six - until it is used in a battle: the
  // summons fights beside the squad, with the squad's relics and boons, and departs when the battle is over.
  // the rarities of the summons in each land, the first land first; from the ninth land on, the last of them (as the
  // user set them out, 2026-12-17)
  // (Since 2026-12-22, user: the chest comes when a lord falls, and holds one rarity alone, by how many lords have
  // fallen: the 1st and 2nd Common, the 3rd and 4th Uncommon, the 5th Rare, the 6th Epic, the 7th Legendary, from the 8th
  // Ancient. Before, it came as a lord's road began and went by the land, two rarities side by side in most.)
  G.CALL_TIERS = [1, 1, 2, 2, 3, 4, 5, 6];
  P.callTiers = function () { const T = G.CALL_TIERS; return [T[Math.max(0, Math.min(T.length - 1, (this.run.bosses || 1) - 1))]]; };
  P.callSlots = function () { return 3; };      // all three from the start (user, 2026-12-20: before, one, then a second and third at 3 and 6 lords slain)
  P.callOffers = function (k, avoid) {        // avoid: the tokens just shown, not shown again while there are others
    const run = this.run, rng = run.rng, tiers = this.callTiers(), out = [];      // the land the column is in (run.biome: lords slain)
    for (let i = 0; i < k; i++) {
      const tier = i < tiers.length && k >= tiers.length ? tiers[i] : rng.pick(tiers);      // one of each of the land's rarities first (user, 2026-12-19), then either at even odds
      const all0 = G.SUMMONS.filter(id => G.UNITS[id].tier === tier && !out.some(o => o.id === id)), unseen = avoid ? all0.filter(id => avoid.indexOf(id) < 0) : all0;
      const all = unseen.length ? unseen : all0;
      const fresh = all.filter(id => !out.some(o => G.UNITS[o.id].sum === G.UNITS[id].sum));      // four different kinds, where it can
      const id = rng.pick(fresh.length ? fresh : all.length ? all : G.SUMMONS.filter(x => G.UNITS[x].tier === tier));
      out.push({ id });
    }
    return out;
  };
  // (Three summons since 2026-12-20: user.)
  // The offer as a lord's road begins (user, 2026-12-18): two summons of the land's rarity, of different kinds, and a
  // purse of gold, one of the three to take, free. Rolled once for each land and kept with the run (run.gift: a reload
  // shows the same). A summons needs a free slot; the gold can always be taken. The purse holds what a soldier of the
  // cheapest rarity for hire in this land costs on average (45 in the first two lands, 99 in the third, 191 in the
  // fourth and fifth...). Tokens are never sold.
  // (Now what a soldier for hire costs on average on the road before the lord's, so it is more in every land: user,
  // 2026-12-19. It was the same 45 in the first two lands, then half of this for a few hours.)
  P.giftGold = function () { return Math.max(60, Math.round(this.hireAvg() / 5) * 5); };
  P.giftOffer = function () {
    const run = this.run; let gf = run.gift;
    if (gf && gf.ids) gf.ids = gf.ids.filter(function (id) { return !!G.UNITS[id]; });      // one no longer in the game is never offered: else the chest could not be taken
    // (No purse of gold in it any more: three summons, one to take. User, 2026-12-20.)
    if (!gf || gf.boss !== run.bosses) gf = run.gift = { boss: run.bosses, ids: this.callOffers(3).map(o => o.id), done: false };      // one chest for every lord slain
    else if (gf.ids.length < 3) { const more = this.callOffers(3, gf.ids).map(o => o.id); for (let i = 0; gf.ids.length < 3 && i < more.length; i++) if (gf.ids.indexOf(more[i]) < 0) gf.ids.push(more[i]); }      // one rolled when it was two summons and gold
    return gf;
  };
  // (With every slot full the chest comes all the same: a summons can be dismissed to make room, or the offer marched
  // past, leaveGift. User, 2026-12-20. Or, since 2026-12-23, one of the three in the slots sold for one of its own: swapGift.)
  // the chest is due at the stop after a lord falls, until a summons is taken from it or it is passed by
  P.giftDue = function () { const run = this.run, gf = run.gift; return run.bosses > 0 && !(gf && gf.boss === run.bosses && gf.done); };
  P.leaveGift = function () { const gf = this.giftOffer(); if (gf.done) return false; gf.done = true; gf.took = 'none'; this.checkpoint(true); return true; };
  P.takeGift = function (i) {      // i: which of the summons
    const run = this.run, gf = this.giftOffer();
    if (gf.done) return 'sold';
    const id = gf.ids[i];
    if (!id || !G.UNITS[id]) return 'sold';
    if ((run.calls || []).length >= this.callSlots()) return 'slots';
    gf.done = true; gf.took = id;
    const calls = run.calls || (run.calls = []), paid = run.callPaid || (run.callPaid = []);
    while (paid.length < calls.length) paid.push(0);
    calls.push(id); paid.push(0);
    this.checkpoint(true);      // the land begins here, for a retry (after the chest, before the road signs)
    return true;
  };
  // With every slot full, one of the chest's summons (i) can be taken in place of the token in slot j, which is sold
  // (user, 2026-12-23) for half what a soldier of its rarity costs to hire on this road: about 30 for a Common at the
  // first lord, 80 for an Uncommon at the third, 180 for a Rare at the fifth, 360 for an Epic at the sixth. Dismissed
  // anywhere else, a token still goes for nothing.
  P.callValue = function (id) {
    const d = G.UNITS[id], ids = d ? G.RECRUITABLE.filter(x => G.UNITS[x].tier === d.tier) : [];
    if (!ids.length) return 0;
    const avg = ids.reduce((a, x) => a + G.UNITS[x].cost, 0) / ids.length;
    return Math.max(5, Math.round(avg * BAL.MUSTER_COST * BAL.hireCost(this.run.legsDone) / 2 / 5) * 5);
  };
  P.swapGift = function (i, j) {
    const run = this.run, gf = this.giftOffer(), calls = run.calls || [];
    if (gf.done) return 'sold';
    const id = gf.ids[i], old = calls[j];
    if (!id || !G.UNITS[id] || !old) return 'sold';
    const v = this.callValue(old);
    gf.done = true; gf.took = id; gf.sold = old;
    calls[j] = id;      // the new one in the old one's slot
    if (run.callPaid) run.callPaid[j] = 0;
    this.addGold(v);
    this.checkpoint(true);      // (as takeGift: the land begins here, for a retry)
    return true;
  };
  // why a summons cannot be called up now ('' when it can): only in a battle
  P.callBlock = function () { return this.state === 'march' && this.sim.combat ? '' : 'calm'; };
  // call up the summons in slot i: at (x, y) on the field when it was dragged there, else in the middle of the view
  P.callUp = function (i, x, y) {
    const run = this.run, id = run.calls && run.calls[i], sim = this.sim;
    if (!id || !G.UNITS[id]) return 'none';
    const b = this.callBlock();
    if (b) return b;
    if (x === undefined || x === null) { const c = sim.viewMid(); x = c.x; y = c.y; }
    const p = sim.freeSpot(x, y, G.UNITS[id].r);
    run.calls.splice(i, 1); if (run.callPaid) run.callPaid.splice(i, 1);
    run.callsUsed = (run.callsUsed || 0) + 1;
    const u = sim.addCalled(id, p.x, p.y);
    this.fire('call', u);
    return true;
  };
  P.makePoi0 = function (type) {
    const run = this.run, rng = run.rng, n = run.legsDone;
    switch (type) {
      case 'recruit': return { type, offers: this.rollOffers(5) };
      case 'camp': return { type };      // (recruits by the fire, and nothing else)
      case 'healer': return { type };      // (its relics: makePoi; user 2026-12-18, no more items)
      case 'shrine': return this.makeEventPoi('shrine_war');      // (its relics and vintages: makePoi)
      case 'altar': return this.makeEventPoi('altar');
      case 'moneylender': return this.makeEventPoi('moneylender');
      case 'sanctuary': {
        for (const u of run.roster) { this.sim.mend(u, 0.35); if (u.affl.length) { u.affl.shift(); this.sim.recalc(u); } u.hp = u.maxHp; }
        return { type };      // (no soldier comes with it free: user, 2026-12-18; nor a relic: user, 2026-12-19. The squad place is the prize, or gold: arrive. Its shops are those of any stop)
      }
      default: return this.makeEventPoi(this.pickEvent());
    }
  };

  // ================================================================ actions: recruiting
  P.buyUnit = function (poi, i) {
    const o = poi.offers[i], run = this.run;
    if (!o || o.sold) return 'sold';
    if (!this.roomFor(o.unit)) return 'full';
    if (run.gold < o.price) return 'gold';
    run.gold -= o.price; o.sold = true;
    this.addRecruit(o.unit, 1, false, { paid: o.price });
    return true;
  };
  // the few who wait at every stop (user, 2026-12-18: at the shrines, the altar and the moneylender's too,
  // where summons were sold): hiring on the road costs more than it did at a mustering post
  G.HIRES = { camp: 1, healer: 1, shrine: 1, altar: 1, moneylender: 1, sanctuary: 1 };      // the stops where soldiers can be hired: all of them, a lord's too (sanctuary; user, 2026-12-21)
  P.musterOffers = function () { const o = this.rollOffers(BAL.MUSTER); for (const x of o) x.price = Math.round(x.price * BAL.MUSTER_COST); return o; };
  P.buyRelic = function (poi, i) {      // as many from the shelf as the gold allows (user, 2026-12-23: one a visit before)
    const o = poi.relicShelf && poi.relicShelf[i];
    if (!o || o.sold) return 'sold';
    const pr = this.relicPrice(o);
    if (this.run.gold < pr) return 'gold';
    this.run.gold -= pr; o.sold = true; this.addRelic(o.id).paid = pr;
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
    if (c.use === 'battle') {
      if (!march && c.dur) return 'stop';    // it would run out before the road resumes
      if (id === 'salts') return sim.downed.length ? '' : 'noneed';
      if (id === 'draught' || id === 'sip' || id === 'tonic') return sim.units.some(u => u.team === 0 && !u.dead && !u.down && !u.def.noHeal && u.hp < u.maxHp * 0.98) ? '' : 'noneed';     // the unliving cannot be healed
      if (id === 'thunder' || id === 'holywater') {
        if (sim.fieldCount === 0) return 'field';
        if (id === 'holywater' && !sim.units.some(e => e.team === 1 && !e.dead && e.inF && (e.def.tags.indexOf('undead') >= 0 || e.def.tags.indexOf('demon') >= 0))) return 'noneed';
      }
      if (c.boon && sim.boons[id] > 2) return 'active';
      return '';
    }
    if (c.march && (!march || !leg || leg.skirmish || leg.bountyUsed || leg.dist > leg.length - 650)) return 'march';
    const ro = run.roster;
    if (id === 'bandage') return ro.some(u => u.scar > 0.005) ? '' : 'noneed';
    return '';
  };
  // the strongest soldier: the dearest to hire, then the hardiest
  function stronger(a, b) { const ca = a.def.cost || 0, cb = b.def.cost || 0; return ca !== cb ? ca > cb : a.maxHp > b.maxHp; }
  P.useItem = function (id, target) {
    const why = this.itemBlock(id);
    if (why) return why;
    if (target && (!G.CONSUMABLES[id].target || this.run.roster.indexOf(target) < 0)) target = null;
    if (target && id === 'bandage' && !(target.scar > 0.005)) return 'noneed1';
    if (target && (id === 'sip' || id === 'tonic') && target.def.noHeal) return 'noheal';
    if (target && (id === 'sip' || id === 'tonic') && (target.dead || target.down || target.hp >= target.maxHp * 0.98)) return 'noneed2';
    const run = this.run, sim = this.sim, c = G.CONSUMABLES[id], n = run.legsDone, an = sim.anchor;
    const squad = sim.units.filter(u => u.team === 0 && !u.dead);
    const foes = sim.units.filter(u => u.team === 1 && !u.dead && u.inF);
    if (c.boon) sim.addBoon(id, c.dur);
    let one = null;                                    // the single soldier an item was used on, if it was
    switch (id) {
      case 'draught': for (const u of squad) sim.heal(null, u, u.baseMaxHp * 0.3); break;      // of their health before scars
      case 'sip': {                                    // one soldier: the one it was dropped on, or whoever is worst hurt
        let b = target || null;
        if (!b) for (const u of squad) if (!u.summon && !u.down && !u.def.noHeal && (!b || u.hp / u.maxHp < b.hp / b.maxHp)) b = u;
        if (!b) return 'noneed';
        sim.heal(null, b, b.baseMaxHp * 0.3);
        one = b;
        break;
      }
      case 'tonic': {                                  // one soldier: the one it was dropped on, or whoever is worst hurt and not already mending
        let b = target || null;
        if (!b) for (const u of squad) if (!u.summon && !u.down && !u.def.noHeal && u.hp < u.maxHp * 0.98 && (!b || (u.tonicT > 2) < (b.tonicT > 2) || ((u.tonicT > 2) === (b.tonicT > 2) && u.hp / u.maxHp < b.hp / b.maxHp))) b = u;
        if (!b) return 'noneed';
        sim.tonic(b, c.regen, c.dur);
        one = b;
        break;
      }
      case 'salts': sim.reviveDowned(0.4, true); break;
      case 'thunder': for (const e of foes) sim.stun(e, 3, null); break;
      case 'holywater':
        for (const e of foes) {
          const tg = e.def.tags;
          if (tg.indexOf('undead') < 0 && tg.indexOf('demon') < 0) continue;
          sim.damage(null, e, e.maxHp * (e.def.boss ? 0.08 : 0.28), 'pure', null);
          if (!e.dead) sim.stun(e, 2, null);
        }
        break;
      case 'bandage': {
        let b = target || null;
        if (!b) for (const u of run.roster) if (!b || u.scar > b.scar) b = u;
        sim.mend(b, 1); if (this.state === 'poi') b.hp = b.maxHp;
        one = b;
        this.toast(b.name + ': scars mended', 'good');
        break;
      }
    }
    run.cons[id]--; if (run.cons[id] <= 0) delete run.cons[id];
    this.syncSlots();
    run.itemsUsed = (run.itemsUsed || 0) + 1;
    sim.emit(one ? { t: 'item', k: id, x: one.x, y: one.y - one.r - 8, battle: false, one: one.id } : { t: 'item', k: id, x: an.x, y: an.y - 20, battle: c.use === 'battle' });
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

  // ================================================================ actions: the Holy Shrine, prizes
  P.needsHeal = function (u) { return u.scar > 0.01 || u.affl.length > 0; };
  P.healCost = function (u) {
    // a share of what the soldier costs to hire: a tenth for the visit, more for deeper scars and each affliction,
    // and never more than 60% - mending is always cheaper than replacing
    const base = u.def.cost || 40;
    return Math.max(2, Math.ceil(base * Math.min(0.6, 0.1 + 0.9 * u.scar + 0.15 * u.affl.length)));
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
  // The Holy Shrine: the Sisters of the Lamp do one thing for the squad each visit (user, 2026-12-17; before, they
  // mended scars and lifted afflictions on arrival). Mend, free: two fifths off every soldier's scars, what
  // the shrine mended on arrival before.
  // Cleanse, free: every affliction lifted. Restore, for gold, dearer farther north: every scar and every affliction, gone.
  G.HOLY = ['mend', 'cleanse', 'restore'];
  G.HOLY_MEND = 0.4;          // the share of each soldier's scars that Mend takes away
  // the soldiers one of them would help now (none: it would do nothing)
  P.holyWho = function (k) {
    return this.run.roster.filter(u => k === 'mend' ? u.scar > 0 : k === 'cleanse' ? u.affl.length > 0 : u.scar > 0 || u.affl.length > 0);
  };
  // (15% less than a Surgeon's Kit cost while there was one)
  P.restoreCost = function () {
    return Math.max(5, Math.round(120 * 0.85 * 0.85 * G.BAL.itemCost(this.run.legsDone)));
  };
  // whether one can be taken: true, or why not
  P.holyCan = function (poi, k) {
    if (poi.used) return 'used';
    if (!this.holyWho(k).length) return 'none';
    if (k === 'restore' && this.run.gold < this.restoreCost()) return 'gold';
    return true;
  };
  P.holyAction = function (poi, k) {
    const ok = this.holyCan(poi, k);
    if (ok !== true) return ok;
    if (k === 'restore') this.run.gold -= this.restoreCost();
    for (const u of this.holyWho(k)) {
      if (k === 'mend') this.sim.mend(u, G.HOLY_MEND);
      else if (k === 'restore') u.scar = 0;
      if (k !== 'mend') u.affl.length = 0;
      this.sim.recalc(u); u.hp = u.maxHp;
    }
    poi.used = k;
    return true;
  };
  P.takeRelic = function (poi, i) {
    if (poi.taken || !poi.relics) return false;
    poi.taken = true; this.addRelic(poi.relics[i]);
    return true;
  };
  P.takeReward = function (poi, i) {
    if (poi.taken) return false;
    const o = poi.options[i];
    if (!o) return false;
    if (o.kind === 'unit' && !this.roomFor(o.id)) return 'full';
    poi.taken = true;
    if (o.kind === 'relic') this.addRelic(o.id);
    else if (o.kind === 'gold') this.addGold(o.amt);
    else if (o.kind === 'mend') { for (const u of this.run.roster) { this.sim.mend(u, o.amt); this.sim.recalc(u); u.hp = u.maxHp; } }
    else if (o.kind === 'unit') this.addRecruit(o.id, o.level || 1);
    return true;
  };
  P.rewardLabel = function (o) {
    if (o.kind === 'relic') return { title: G.RELICS[o.id].name, sub: 'Relic', desc: G.RELICS[o.id].desc };
    if (o.kind === 'gold') return { title: o.amt + ' gold', sub: 'Coin', desc: 'Cold, reliable coin.' };
    if (o.kind === 'mend') return { title: 'Field surgeons', sub: 'Mending', desc: 'Mends ' + Math.round(o.amt * 100) + '% of every soldier\'s scars.' };
    return { title: G.UNITS[o.id].name, sub: 'Recruit', desc: G.UNITS[o.id].adesc || G.UNITS[o.id].desc };
  };

  // ================================================================ arrival / departure flow
  P.healUp = function () {
    for (const u of this.sim.units) if (u.team === 0 && !u.dead) u.hp = u.maxHp;
  };
  P.relicMatured = function (r) {
    const d = G.RELICS[r.id];
    this.toast(d.name + ': fulfilled', 'gold');
    if (d.kind === 'pact') this.fire('pactdone', r);
  };
  P.arrive = function () {
    const run = this.run, leg = this.leg, sim = this.sim, rng = run.rng;
    sim.marchOn = false; sim.zones.length = 0; sim.projs.length = 0; sim.beams.length = 0;
    sim.clearBoons(); sim.combat = false; sim.reserves = false; sim.joined = false; sim.vel = 0; this.recallT = 0; sim.endForm();      // (Recall is ready again at every stop, and a formation taken up with Form is given up)
    sim.panWant = 0; sim.zoomWant = 1; sim.zoomBase = 1; sim.panHold = 0; sim.zoomHold = 0;      // the stop is framed close at once, wherever the last fight drew the view
    sim.reviveDowned();
    if (leg.loot) this.giveLoot({ x: sim.anchor.x, y: sim.anchor.y - 90, r: 12 });      // (whoever had it was never met: it is found all the same)
    // would-be soldiers wait at every stop (G.HIRES)
    const shop = !leg.skirmish && !!leg.road && !!G.HIRES[leg.road.poi];
    this.muster = shop ? { type: 'recruit', n: BAL.MUSTER, offers: this.musterOffers() } : null;
    for (const u of sim.units) if (u.summon && u.life > 0) u.dead = true;
    for (const u of sim.units) if (u.called && !u.dead) sim.kill(u, null, true);      // a summons never follows the column to a stop
    sim.units = sim.units.filter(u => !u.dead);
    this.state = 'poi';
    if (leg.skirmish) { this.healUp(); this.fire('poi'); this.save(); return; }
    run.legsDone++;
    (run.trail || (run.trail = []))[run.legsDone - 1] = leg.road.poi;        // the stops passed, for the rail beside the squad
    this.panels = [];
    // the sellsword takes their leave
    for (const u of run.roster.slice()) {
      if (!u.temp) continue;
      this.tallyLeft(u); this.removeUnit(u); u.dead = true;
      this.toast(u.name + ' takes their pay and leaves', '');
    }
    sim.units = sim.units.filter(u => !u.dead);
    for (const u of run.roster) if (!u.temp) {        // another road marched under the banner, and a rank every 5 (sim.js G.RANKS)
      const r0 = G.rankOf(u.legs); u.legs = (u.legs || 0) + 1;
      if (G.rankOf(u.legs) > r0) this.toast(u.name + ' is now ' + (/^[AEIOU]/.test(G.RANKS[G.rankOf(u.legs)]) ? 'an ' : 'a ') + G.RANKS[G.rankOf(u.legs)], 'gold');
    }
    for (const r of run.relics) { r.c = (r.c || 0) + 1; const d = G.RELICS[r.id]; if (d.timer && r.c === d.timer) this.relicMatured(r); }
    for (const k in run.mods) if (run.mods[k] > 0) run.mods[k]--;
    if (run.mods.escortPay && !(run.mods.escort > 0)) { const got = this.addGold(run.mods.escortPay); this.toast('Escort paid: +' + got + ' gold', 'gold'); run.mods.escortPay = 0; }
    for (const u of run.roster.slice()) {
      if (u.def.grow) {
        u.grown++;
        if (u.grown >= u.def.grow.legs) { const old = u.def.name; this.transform(u, u.def.grow.into); this.toast(u.name + ' becomes a ' + u.def.name, 'gold'); }
      }
    }
    this.refreshRelics();
    // every investment come due returns, those due together as one sum (its coins out of the first one's picture)
    const due = run.invests.filter(o => run.legsDone >= o.due);
    if (due.length) {
      const amt = due.reduce((n, o) => n + o.amt, 0);
      run.gold += amt; this.toast((due.length > 1 ? 'Investments return' : 'Investment returns') + ': +' + amt + ' gold', 'gold');
      this.fire('payout', { amt, from: 'gold:invest:' + due[0].id });
      run.invests = run.invests.filter(o => due.indexOf(o) < 0);
    }
    {
      // paid if it can be. If not, the purse is left alone and the Moneylender's collectors are sent: they wait on the
      // next road that is not a lord's (world.js collectWave), and pay nothing when they fall (user, 2026-12-18)
      // One who has the gold is asked at the stop: pay, or refuse and face them all the same (user, 2026-12-18; settleDebt)
      // Each debt come due is asked for by itself, and each left unpaid sends a band of its own (2026-12-20)
      for (const d of run.debts) if (run.legsDone >= d.due) d.ask = true;
      this.debtDue();
    }
    this.healUp();
    if (leg.isBoss) {
      const purse = this.lordPrize();
      run.bosses++; run.biome++; run.cycle = Math.floor(run.biome / G.BIOMES.length);
      const was = Math.min(BAL.MAX_CAP, run.cap);      // every lord slain: one more place in the squad, to twelve
      run.cap = Math.min(BAL.MAX_CAP, run.cap + (BAL.LORD_PLACE[run.bosses - 1] || 1));
      const more = run.cap - was;
      if (more > 0) this.toast('+' + more + ' squad place' + (more > 1 ? 's' : ''), 'gold');
      else { this.addGold(purse); this.toast('+' + purse + ' gold', 'gold'); }      // no place left to win: gold instead (user, 2026-12-21), a relic's worth (lordPrize)
      const levy = run.relics.find(r => r.id === 'conq_levy');
      if (levy && (levy.k || 0) < 3) { levy.k = (levy.k || 0) + 1; this.refreshRelics(); this.toast('Conqueror\'s Levy: +8% attack speed', 'gold'); }
      this.panels.push(this.makePoi('sanctuary'));      // after a pact's prize, if one is due: nothing waits behind the sanctuary
      if (more > 0) this.fire('place', more);      // the prize, seen coming: a soldier's mark that flies to the squad count (ui_stop.js placeFx)
      else this.fire('lordgold', purse);      // or a great coin, to the purse
      sim.emit({ t: 'sitefx', c: '#fff0a0', s: '\u271A', big: 1 });      // and its healing is seen: light over every soldier
      sim.recalcTeam();
    } else {
      this.panels.push(this.makePoi(leg.road.poi));
      // (the Holy Shrine mends nothing by itself: its Sisters offer one of three kindnesses, see holyAction)
    }
    run.lastPoi = [leg.road.poi];
    this.fire('poi');
    if (!leg.isBoss) this.checkpoint();      // a retry may come back to this stop, as it is now (to a lord's, once its chest is settled)
    this.save();
  };
  // A stop that asks nothing of you (a shop, a shrine, an event already settled) leaves the roads open while you linger.
  P.lingers = function (p) {
    if (!p) return false;
    if (p.type === 'event') return (p.done || G.freeEvent(p.ev)) && !this.fight;
    return p.type === 'camp' || p.type === 'healer' || p.type === 'sanctuary';
  };
  P.syncRoads = function () {
    if (this.state !== 'poi' || this.roads || this.fight || this.panels.length !== 1 || !this.lingers(this.panels[0])) return false;
    this.roads = this.genRoads();
    return true;
  };
  P.closePanel = function () {
    this.panels.shift();
    if (this.fight) { const f = this.fight; this.fight = null; this.startSkirmish(f); return 'fight'; }
    if (this.panels.length) { this.fire('poi'); this.save(); return 'poi'; }
    if (!this.roads) this.roads = this.genRoads();
    if (this.giftDue()) this.giftOffer();      // the lord's chest is filled now, and saved: nothing done at the stop can change it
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
    sim.marchOn = false;
    this.state = 'march';
    this.fire('leg', leg);
  };
  P.addDebt = function (amt, roads) { const run = this.run; run.debts.push({ amt, due: run.legsDone + roads, id: run.debtN = (run.debtN || 0) + 1 }); };
  // the debt to be asked for now, if any; those the purse cannot meet go unpaid without a question
  P.debtDue = function () {
    const run = this.run;
    if (!run) return null;
    for (;;) {
      const d = run.debts.find(o => o.ask);
      if (!d || run.gold >= d.amt) return d || null;
      this.settleDebt(false);
    }
  };
  // the first debt come due: paid, or left unpaid (refused, or the gold is not there) and the collectors sent
  P.settleDebt = function (pay) {
    const run = this.run, d = run && run.debts.find(o => o.ask);
    if (!d) return;
    const can = run.gold >= d.amt;
    if (pay && can) { this.fire('debt'); run.gold -= d.amt; this.toast('Debt repaid: -' + d.amt + ' gold', ''); }
    else { run.collect = (run.collect || 0) + 1; this.fire('unpaid'); this.toast((can ? 'Debt refused' : 'Debt unpaid') + ': the collectors are coming', 'bad'); }
    run.debts = run.debts.filter(o => o !== d);
  };
  // Every soldier sets out from a stop the same way, whether or not the game was reloaded there: at their post, their
  // attack and ability timers drawn afresh. So a road started again from its save is fought with the same dice (2026-12-21)
  // (each is made again from what a save keeps of them, as a reload makes them: nothing of the last fight is carried on)
  // The battle itself is begun afresh too, as a reload begins it: only the ground marched, the Metrics' items and summons
  // and the count of who has been on the field go on (and the fallen lie where they fell)
  P.freshStart = function () {
    const old = this.sim, run = this.run, sim = this.sim = new G.Sim(this);
    sim.scroll = old.scroll; sim.nextId = old.nextId; sim.mx = old.mx; sim.cm = old.cm;
    for (const u of old.units) if (u.dead) sim.units.push(u);
    run.roster = run.roster.map(function (u) { const n = sim.addPlayer(u.def.id, packUnit(u)); n.id = u.id; return n; });
    sim.spread = 1;
    this.updateFrontRow(); sim.recalcTeam();
    for (const u of run.roster) u.hp = u.maxHp;
    this.snapToSlots();
    this.fire('reseat');
  };
  P.depart = function (i) {
    const road = this.roads && this.roads[i];
    if (!road) return false;
    while (this.debtDue()) this.settleDebt(true);      // never asked (a bot, the autopilot): it pays
    this.save(i);      // the run is saved as it sets out, with the road it took: a reload on the road starts that road again, from here (user, 2026-12-21)
    this.fire('depart', i);                // (while the stop still stands: the dev build keeps it, ui_panels.js devKeep)
    this.roads = null; this.panels = []; this.muster = null;      // (the stop's recruits are left behind with it)
    this.freshStart();
    this.startLeg(road);
    if (road.fresh) this.fire('biome', this.biome);
    return true;
  };

  // ================================================================ save / load
  G.SAVE_V = 12;
  function packUnit(u) { return { id: u.id, type: u.def.id, name: u.name, level: u.level, xp: u.xp, scar: u.scar, affl: u.affl, slot: u.slot, forge: u.forge, grown: u.grown, legs: u.legs || 0, kills: u.kills, paid: u.paid || 0, mt: u.mt ? u.mt.r : null, mb: u.mt ? u.mt.b : null, temp: !!u.temp }; }
  P.serialize = function () {
    const run = this.run, o = {};
    for (const k in run) if (k !== 'rng' && k !== 'roster') o[k] = run[k];
    return { v: G.SAVE_V, run: o, rs: run.rng.s, cs: G.rng.s, roster: run.roster.map(packUnit), nid: this.sim.nextId, panels: this.panels, muster: this.muster || null, roads: this.roads, fight: this.fight, scroll: this.sim.scroll, spread: this.sim.spread, wid: this.waveId, grid: 7, mx: this.sim.mx, cm: this.sim.cm, ckpts: this.ckpts || [] };
  };
  // storage may be missing (headless) or blocked (private mode, sandboxed frames): never let it throw
  function store() { try { return typeof localStorage !== 'undefined' && localStorage ? localStorage : null; } catch (e) { return null; } }
  // Saved only at a stop (and as the column leaves one: onRoad, the road taken). Nothing on the road is ever saved, so a
  // reload there ends the march (user, 2026-12-22, as a Daily Road's did from 2026-12-21; a road was played again before that,
  // and before that a lost fight could be undone)
  P.save = function (onRoad) {
    if (this.noSave || this.state !== 'poi' || !this.run) return;
    const st = store();
    if (!st) return;
    try { const o = this.serialize(); if (onRoad != null) o.onRoad = onRoad; st.setItem('noroadback_save', JSON.stringify(o)); } catch (e) { /* storage full or blocked */ }
  };
  P.restore = function (s) {
    const run = this.run = Object.assign({}, s.run);
    // where this land's retry may go back to (a save from before retries has none; one from before every stop kept one, the land's start alone)
    this.ckpts = s.ckpts || (s.ckpt ? [s.ckpt] : []); this.fallAsk = false; this.recallT = 0;
    for (const c of this.ckpts) if (c.legs == null) c.legs = c.start ? 0 : JSON.parse(c.save).run.legsDone || 0;
    if (run.blessN === undefined) run.blessN = G.blessCount(run.bless);
    // soldiers retired since the save was made, and who stands in their place (the Onager: user, 2026-12-21)
    { const RETIRED = { onager: 'firepot' }, now = function (o, k) { if (o && RETIRED[o[k]]) o[k] = RETIRED[o[k]]; };
      for (const u of s.roster || []) now(u, 'type');
      for (const f of (run.fallen || []).concat(run.left || [])) now(f, 'type');
      for (const o of (s.muster && s.muster.offers) || []) now(o, 'unit');
      s.roster = (s.roster || []).filter(function (u) { return !!G.UNITS[u.type]; });      // any other kind no longer in the game: gone from the squad, rather than the run lost
      if (s.muster && s.muster.offers) s.muster.offers = s.muster.offers.filter(function (o) { return !o.unit || !!G.UNITS[o.unit]; }); }
    run.relics = (run.relics || []).filter(r => G.RELICS[r.id]);          // relics retired since the save was made...
    run.rng = new U.RNG(1); run.rng.s = s.rs;
    G.rng = new U.RNG(1); G.rng.s = s.cs;
    run.roster = [];
    this.sim = new G.Sim(this);
    this.sim.scroll = s.scroll || 0; this.sim.spread = 1;
    for (const k of ['mx', 'cm']) if (s[k]) for (const p of ['b', 'r']) Object.assign(this.sim[k][p], s[k][p]);      // the Metrics' items and summons (a save from before 2026-12-20 has none)
    if (!run.cons) run.cons = {};
    { const paid = run.callPaid || [], keep = [];      // the summons tokens carried (a save from before them has none), and what each cost (0: from before that was kept)
      run.calls = (run.calls || []).filter(function (id, i) { const ok = !!(G.UNITS[id] && G.UNITS[id].called); if (ok) keep.push(paid[i] > 0 ? paid[i] : 0); return ok; });
      run.callPaid = keep; }
    if (run.invest) { run.invests = [Object.assign({ id: 1 }, run.invest)]; run.investN = 1; }    // a save from when the moneylender took one investment at a time
    delete run.invest; if (!run.invests) run.invests = [];
    // a save from before the two sizes were told apart: a large one pays 2.7 times a small one of its day
    for (const o of run.invests) if (o.big === undefined) o.big = o.amt > 164 * Math.max(1, BAL.gold(Math.max(0, o.due - 5)) / BAL.gold(2));
    if (!run.debts) { run.debts = run.debt ? [Object.assign({ id: 1 }, run.debt)] : []; run.debtN = run.debts.length; }      // and from when one debt was the most
    delete run.debt;
    for (const id in run.cons) if (!G.CONSUMABLES[id]) delete run.cons[id];             // items retired since the save was made (the forge's supplies)
    delete run.stage;
    // stops retired since the save was made (the forge, the trading post, a Monster Lair): passed, something on the road;
    // stood at, a forge or a trading post is a campsite now
    const gone = { smith: 1, merchant: 1, lair: 1 };
    if (run.trail) run.trail = run.trail.map(t => gone[t] ? 'event' : t);
    if (run.lastPoi) run.lastPoi = run.lastPoi.map(t => t === 'smith' || t === 'merchant' ? 'camp' : t === 'lair' ? 'event' : t);
    if (!run.trail) { run.trail = []; if (run.legsDone && run.lastPoi && run.lastPoi[0]) run.trail[run.legsDone - 1] = run.lastPoi[0]; }     // a save from before the rail
    this.syncSlots();
    this.waveId = s.wid || 0; this.obsChunk = null;
    this.refreshRelics();
    for (const p of s.roster) { const u = this.sim.addPlayer(p.type, p); if (p.id) u.id = p.id; run.roster.push(u); }
    if (s.nid) this.sim.nextId = Math.max(s.nid, this.sim.nextId);
    if (s.grid !== 7) this.formUp();   // a save from an older grid (eight across, five deep): form up afresh
    this.updateFrontRow(); this.sim.recalcTeam();
    for (const u of run.roster) u.hp = u.maxHp;
    this.snapToSlots();
    G.rng.s = s.cs;      // the fights' dice as they were saved: rebuilding the squad above drew on them (a reload played other fights before)
    for (const p of s.panels || []) if (p.type === 'event' && G.OLD_SHRINES.indexOf(p.ev) >= 0) { p.ev = 'shrine_war'; p.d = {}; }     // the shrines before the War Shrine: it stands there now
    this.panels = (s.panels || []).filter(p => p.type !== 'event' || G.EVENTS[p.ev]);      // an event retired since the save was made is gone
    this.roads = s.roads || null; this.muster = s.muster || null; this.fight = s.fight || null;
    { const at = (run.lastPoi || [])[0];      // saved at a stop that sold summons: its recruits wait there now
      if (!this.muster && !this.fight && G.HIRES[at]) this.muster = { type: 'recruit', n: BAL.MUSTER, offers: this.musterOffers() }; }
    if ((s.panels || []).some(p => p.type === 'event' && p.ev === 'lair')) { this.panels = this.panels.filter(p => p.title !== 'The Hoard'); this.fight = null; }   // stood at a Monster Lair: its fight and its hoard go with it
    const ahead = this.roads;
    if (ahead) for (const r of ahead) { if (r.poi === 'camp' || gone[r.poi]) r.poi = 'event'; if (r.poi === 'event') r.poi = ['shrine', 'healer', 'altar', 'moneylender'].find(t => t !== (run.lastPoi || [])[0] && !ahead.some(o => o.poi === t)) || 'moneylender'; if (r.mod && !G.ROAD_MODS[r.mod]) r.mod = null; }     // a road to one leads to a stop that stands, and a condition since retired (Big Game, the Narrow Pass, Teeming, Ambush Alley) is none
    if (ahead && (run.lastPoi || [])[0] === 'camp') for (const r of ahead) r.known = true;      // no hidden sign at the campsite
    for (const p of this.panels) {                                         // ...and any still on offer
      if (p.type === 'smith' || p.type === 'merchant') p.type = 'camp';
      { const k = p.type === 'healer' || p.type === 'sanctuary' ? p.type : p.type === 'event' && p.ev === 'shrine_war' ? 'shrine' : null;      // a shrine's items, from before it sold relics and vintages
        delete p.cons; delete p.shop; delete p.rr; if (p.type === 'camp') delete p.relicShelf; if (k) { if (!p.relicShelf) { p.relicShelf = this.relicOffers(G.SHELF, G.RELIC_SHOPS[k]); p.relicFrom = k; } } }
      if (p.relic) { if (G.RELIC_SHOPS[p.ev] && !p.relicShelf && G.RELICS[p.relic.id]) p.relicShelf = [p.relic]; delete p.relic; }     // a save from when most stops sold a relic
      if (p.relicShelf) {
        p.relicShelf = p.relicShelf.filter(o => G.RELICS[o.id]);
        for (const o of p.relicShelf) if (!o.rp) { if (!o.sold) o.price = Math.round(o.price * (1 - this.relicOff(this.run.legsDone))); o.rp = 1; }      // laid out before the early discount: it applies now
      }
      delete p.callShelf; delete p.rrCall;      // summons are sold nowhere now
      if (p.relics) p.relics = p.relics.filter(id => G.RELICS[id]);
      if (p.options) p.options = p.options.filter(o => o.kind !== 'relic' || G.RELICS[o.id]);
    }
    const n = Math.max(0, run.legsDone - 1);
    this.leg = { n, li: n % BAL.LEGS_PER_BIOME, isBoss: false, biome: this.biome, length: 1, dist: 1, waves: [], road: { danger: 1, mod: null, poi: (run.lastPoi || [])[0] || null }, hazT: 999,
      ambient: { alive: 0, spawned: true, cleared: false, ambient: true }, bossUnit: null, guardUnit: null, skirmish: false, hpMul: 1, dmgMul: 1, done: true };
    this.state = 'poi';
    if (!this.panels.length && !this.roads) this.roads = this.genRoads();
    this.fire('start');
    this.fire(this.panels.length ? 'poi' : 'roads');
    if (s.onRoad != null && this.roads && this.roads[s.onRoad]) {
      this.gameOver(); return;      // a march left on the road ends there, every march (user, 2026-12-22; Daily Roads only from 2026-12-21)
    }
  };
  // ================================================================ retry: once in each land (user, 2026-12-23)
  // A squad that falls may march again, once in each land, from where that land began for it or from any stop of the land it
  // has reached since, as it stood on arriving there; the player picks which on the road rail (user, 2026-12-23: at first
  // only from where the land began). The land begins at the march's start in the first land (the same company and seed),
  // after that at the last lord's stop, its chest settled and the road signs not yet chosen. The checkpoints go with the
  // save, the land's start first: ckpts [{ land: lords slain, legs: roads done there, poi: the stop ('sanctuary' for a
  // lord's), biome: its land, start: { seed, wb } or save: the stop as a save keeps it }]. run.retryLand is the land whose
  // retry has been used. What the march is (a Daily Road, unranked) and the time on the road are carried back; everything
  // else is as it was there
  P.checkpoint = function (first) {      // first: where a land begins (a lord's stop, its chest settled)
    const run = this.run, s = this.serialize(); delete s.ckpts;
    const c = { land: run.bosses || 0, legs: run.legsDone, poi: first ? 'sanctuary' : (run.lastPoi || [])[0] || null, biome: this.leg && this.leg.biome ? this.leg.biome.id : null, save: JSON.stringify(s) };
    const all = this.ckpts || [];
    if (first || !all.length || all[0].land !== c.land) this.ckpts = [c];
    else if (!all.some(o => o.legs === c.legs)) all.push(c);      // (once a stop: a fight there later leaves it as it was on arriving)
  };
  P.canRetry = function () { const ck = this.ckpts || [], run = this.run; return !!(run && ck.length && ck[0].land === (run.bosses || 0) && run.retryLand !== ck[0].land); };
  P.retry = function (i) {      // i: which checkpoint of this land (ckpts), the last reached when none is named
    if (!this.canRetry()) return false;
    const all = this.ckpts, k = i == null ? all.length - 1 : i, ck = all[k];
    if (!ck) return false;
    const run = this.run, keep = { retryLand: all[0].land, time: run.time };
    if (run.daily) keep.daily = run.daily;
    if (run.unranked) keep.unranked = true;
    this.fallAsk = false;
    if (ck.start) { G.clearSave(); this.newRun(ck.start.seed, ck.start.wb, keep); return true; }      // (saved again at the Campsite, as a new march is)
    const s = JSON.parse(ck.save);
    Object.assign(s.run, keep); s.ckpts = all.slice(0, k + 1);      // the stops beyond it are not reached yet
    this.restore(s); this.save();
    return true;
  };
  G.loadSave = function () {
    const st = store();
    if (!st) return null;
    try { const s = st.getItem('noroadback_save'); const o = s ? JSON.parse(s) : null; return o && o.v > 0 && o.v <= G.SAVE_V && o.run && o.roster ? o : null; } catch (e) { return null; }      // older saves too: restore brings them up to date
  };
  G.clearSave = function () { const st = store(); if (st) try { st.removeItem('noroadback_save'); } catch (e) { /* ignore */ } };
  G.loadBest = function () {
    const st = store();
    if (!st) return null;
    try { const s = st.getItem('noroadback_best'); return s ? JSON.parse(s) : null; } catch (e) { return null; }
  };
  // The Daily Road: one march a day for everyone; only the first attempt counts (user, 2026-12-21). Its day turns at
  // midnight in New York, Eastern time (user, 2026-12-22; before, midnight UTC). Its seed comes from that date, salted
  // anew with the change so no Eastern day repeats a road already marched under UTC. noroadback_daily_et keeps today's:
  // { date, leagues } (leagues null while it is under way)
  function eastern(t) {
    try {
      const p = {}; for (const x of new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' }).formatToParts(new Date(t))) p[x.type] = x.value;
      return { date: p.year + '-' + p.month + '-' + p.day, secs: (+p.hour % 24) * 3600 + +p.minute * 60 + +p.second };
    } catch (e) { const d = new Date(t - 5 * 3600000); return { date: d.toISOString().slice(0, 10), secs: d.getUTCHours() * 3600 + d.getUTCMinutes() * 60 + d.getUTCSeconds() }; }      // no time zones here: Eastern standard time
  }
  G.dailyDate = function () { return eastern(Date.now()).date; };
  // how long until the next Daily Road (the next midnight in New York): "5h 12m", "12m"
  G.dailyLeft = function () {
    const m = Math.max(1, Math.ceil((86400 - eastern(Date.now()).secs) / 60)), h = Math.floor(m / 60);
    return h ? h + 'h ' + (m % 60) + 'm' : m + 'm';
  };
  // A Daily Road begun afresh during its day, its midnight turn kept (user, 2026-12-22: "reset the daily run now"): the date, and
  // how many times. Each gives that day a new road, and every device its first attempt again (a march begun on the road before
  // can still be finished, but not posted)
  G.DAILY_RESETS = { '2026-12-22': 1 };
  G.dailyGen = function (date) { return G.DAILY_RESETS[date] || 0; };
  G.dailySeed = function (date) { const n = G.dailyGen(date); let h = 2166136261; const s = 'nrb-daily-et-' + date + (n ? '#' + n : ''); for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 1) || 1; };
  // this device's march of today's Daily Road, or null (one kept from before a reset is not today's); and whether a march is
  // one of the Daily Road as it now stands, its result to be posted
  G.dailyMine = function () { const o = G.loadDaily(), d = G.dailyDate(); return o && o.date === d && (o.gen || 0) === G.dailyGen(d) ? o : null; };
  G.dailyLive = function (sum) { return !!(sum && sum.daily && sum.seed === G.dailySeed(sum.daily)); };
  G.loadDaily = function () { const st = store(); try { const o = st && JSON.parse(st.getItem('noroadback_daily_et') || 'null'); return o && o.date ? o : null; } catch (e) { return null; } };
  G.saveDaily = function (o) { const st = store(); if (st) try { st.setItem('noroadback_daily_et', JSON.stringify(o)); st.removeItem('noroadback_daily'); } catch (e) { /* ignore */ } };
  G.saveBest = function (sum) {
    const st = store();
    if (!st) return false;
    const b = G.loadBest();
    if (b && b.leagues >= sum.leagues) return false;
    try { st.setItem('noroadback_best', JSON.stringify(sum)); } catch (e) { /* ignore */ }
    return true;
  };
})(typeof window !== 'undefined' ? window : globalThis);
