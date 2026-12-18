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
    sim.updateCam(dt);           // the view keeps easing back to the stop (it may have followed a fight far up the road)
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
    recruit: { name: 'Mustering Post', icon: 'tent', desc: 'Sellswords and volunteers wait by the road, eager for coin.', retired: true },   // no longer a stop: there are recruits at every stop now
    merchant: { name: 'Trading Post', icon: 'cart', desc: 'Goods of every kind, and soldiers seeking a banner.' },
    healer: { name: 'Holy Shrine', icon: 'cross', desc: 'The Sisters of the Lamp mend what battle breaks.' },
    camp: { name: 'Campsite', icon: 'fire', desc: 'A sheltered hollow, and soldiers by the fire. Time for one thing.' },
    shrine: { name: 'War Shrine', icon: 'shrine', desc: 'The old gods of battle still listen here.' },
    altar: { name: 'Altar of Pacts', icon: 'altar', desc: 'Suffer now. Be rewarded later.' },
    moneylender: { name: 'Moneylender', icon: 'coin', desc: 'Gold now, or gold later.' },
    event: { retired: true, name: 'Something on the Road', icon: 'question', desc: 'Who can say?' },
    sanctuary: { name: 'Sanctuary', icon: 'star', desc: 'Peace, and the spoils of a fallen lord.' },
  };

  P.poiWeights = function () {
    const run = this.run, n = run.legsDone;
    let scar = 0;
    for (const u of run.roster) scar += u.scar + u.affl.length * 0.08;
    scar /= Math.max(1, run.roster.length);
    const need = this.cap - run.roster.length;
    return {
      merchant: 24, healer: 12 + scar * 90, camp: 15,
      shrine: 10, altar: n >= 1 ? 5 : 0, moneylender: n >= 1 ? 4 : 0,      // both from road 2 on
    };
  };
  // the stops the roads from here lead to: k kinds, all different, and never the kind of stop the column stands at
  // (user, 2026-12-17). There are always enough: four kinds from the start, six from road 2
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
    if (n < 2) dangers = count === 3 ? [0, 1, 1] : [0, 1];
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
    return types.map((t, i) => ({
      danger: dangers[i], mod: night ? 'night' : n >= 2 && rng.chance(0.1 * mods.length) ? rng.pick(mods) : null, poi: t, known: !(n >= 2 && rng.chance(0.14)), fresh,
    }));
  };

  // how often each rarity (1-6) comes up n roads north, for soldiers for hire (summons go by land: CALL_TIERS)
  P.tierWeights = function (n) {
    return [0, Math.max(8, 70 - 3 * n), Math.min(40, 24 + n * 0.8), Math.min(36, 1 + n * 1.7), n < 8 ? 0 : Math.min(24, (n - 7) * 1.5), n < 15 ? 0 : Math.min(11, (n - 14) * 0.6), this.run.cycle >= 1 ? 5 + 3 * this.run.cycle : 0];
  };
  // soldiers for hire: rarer the farther north (with a Royal Charter, as if six roads farther still)
  P.rollOffers = function (k) {
    const rng = this.run.rng, n = this.run.legsDone + (this.hasRelic('royal_charter') ? 6 : 0);
    const tw = this.tierWeights(n);      // the Ancients answer only from the second cycle of lands
    const out = [];
    for (let i = 0; i < k; i++) {
      const tier = rng.weighted([1, 2, 3, 4, 5, 6], t => tw[t]);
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
  P.rollCons = function (kinds, mul, stock, pool, cat) {
    const rng = this.run.rng, out = [];
    const disc = Math.max(0.5, 1 + this.g('consCost')) * G.BAL.itemCost(this.run.legsDone);    // dearer the farther north
    for (let i = 0; i < kinds.length; i++) {
      let id, guard = 0;
      do { id = pool ? rng.pick(pool) : this.randomCons(rng, kinds[i], cat); } while (out.some(o => o.id === id) && guard++ < 30);
      if (out.some(o => o.id === id)) continue;
      out.push({ id, price: Math.max(5, Math.round(G.CONSUMABLES[id].price * mul * rng.range(0.92, 1.08) * disc)), left: stock || 1 });
    }
    return out;
  };
  // soldiers on the roll (a sellsword hired for one stage does not take up a place)
  P.headcount = function () { let c = 0; for (const u of this.run.roster) if (!u.temp) c++; return c; };
  P.makeReward = function (title, text, options) { return { type: 'reward', title, text, options, taken: false }; };
  // Two stops sell relics (G.RELIC_SHOPS): the altar where pacts are sworn lays out relics, the moneylender investments.
  // Each lays out four, never one the company already carries, and a fresh look costs what new wares do (rerollRelics).
  // One of the four may be bought; then the rest of the shelf is shut. A relic's price rises along the road on the same curve as the items do,
  // less a fifth through the first land, that discount shrinking over the second to none from the tenth road on (user,
  // 2026-12-18: at the first land's altar a summons and a relic are both within reach). About 100 after the first road,
  // 150 after the fourth, 248 after the eighth, 294 after the tenth and 415 after the twentieth; wagers cost the same
  P.relicOff = function (legs) { const N = G.BAL.LEGS_PER_BIOME; return 0.2 * Math.max(0, Math.min(1, (2 * N - legs) / N)); };
  P.relicBase = function (legs) { return 173 * G.BAL.itemCost(legs) * (1 - this.relicOff(legs)); };
  P.relicOffers = function (n, pool, avoid) {        // avoid: the ones just shown, not shown again while there are others
    const run = this.run, c = pool.filter(id => !this.hasRelic(id)), fresh = avoid ? c.filter(id => avoid.indexOf(id) < 0) : c;
    let ids = run.rng.sample(fresh, Math.min(n, fresh.length));
    if (ids.length < n && c.length > ids.length) ids = ids.concat(run.rng.sample(c.filter(id => ids.indexOf(id) < 0), Math.min(n, c.length) - ids.length));
    return ids.map(id => ({ id: id, price: Math.round(this.relicBase(run.legsDone) * run.rng.range(0.93, 1.07)), sold: false, rp: 1 }));      // rp: priced with the early discount
  };
  // what a relic for sale costs
  P.relicPrice = function (o) { return o.price; };
  // four things on the rug: anything at the trading post, what keeps soldiers alive at the Holy Shrine, what kills at the War Shrine
  P.shopCons = function (kind) {
    return this.rollCons([null, null, null, null], 0.85, 1, null, c => kind === 'mix' || c.cat === kind);
  };
  P.makePoi = function (type) {
    const p = this.makePoi0(type);
    if (p && G.RELIC_SHOPS[type]) p.relicShelf = this.relicOffers(4, G.RELIC_SHOPS[type]);
    if (p && G.CALL_SHOPS[type]) p.callShelf = this.callOffers(4);
    return p;
  };

  // ================================================================ summons: called up for one battle
  // Four stops lay out summons (G.CALL_SHOPS): four tokens, each the thing that calls one up (an egg, a feather, a
  // shell...), and a fresh look costs what new wares do (rerollCalls). Their rarity goes by the land (CALL_TIERS): only Common in the first, a rarity
  // alone or two side by side in each land after (either of two at even odds for each token), climbing to only Ancient
  // from the ninth on. One may be bought each visit, at its rarity's price (CALL_PRICE) and 2% more of that for every road
  // marched (callPrice), so the newest rarity costs about a road and a quarter of gold all march long. A token waits in a summons slot - one at first, a second once three lords have
  // fallen, a third after six - until it is used in a battle: the summons fights beside the squad, with the squad's
  // relics and boons, and departs when the battle is over.
  G.CALL_SHOPS = { shrine: 1, healer: 1, altar: 1, moneylender: 1 };
  // the rarities of the summons for sale in each land, the first land first; from the ninth land on, the last of them
  // (as the user set them out, 2026-12-17)
  G.CALL_TIERS = [[1], [1, 2], [2, 3], [3], [3, 4], [4, 5], [5], [5, 6], [6]];
  // what a summons of each rarity (1-6) costs at the start of the march; every road marched adds CALL_RISE of it (2%,
  // user 2026-12-18), as gold comes in faster with every road: an Ancient one costs about 1,200 in the ninth land
  G.CALL_PRICE = [0, 150, 250, 340, 450, 540, 650];
  G.CALL_RISE = 0.02;
  P.callPrice = function (tier) { return Math.round((G.CALL_PRICE[tier] || 0) * (1 + G.CALL_RISE * (this.run.legsDone || 0))); };
  P.callTiers = function () { const T = G.CALL_TIERS; return T[Math.max(0, Math.min(T.length - 1, this.run.biome || 0))]; };
  P.callSlots = function () { const b = this.run.bosses || 0; return 1 + (b >= 3 ? 1 : 0) + (b >= 6 ? 1 : 0); };
  P.callOffers = function (k, avoid) {        // avoid: the tokens just shown, not shown again while there are others
    const run = this.run, rng = run.rng, tiers = this.callTiers(), out = [];      // the land the column is in (run.biome: lords slain)
    for (let i = 0; i < k; i++) {
      const tier = rng.pick(tiers);      // either of the land's two, even odds
      const all0 = G.SUMMONS.filter(id => G.UNITS[id].tier === tier && !out.some(o => o.id === id)), unseen = avoid ? all0.filter(id => avoid.indexOf(id) < 0) : all0;
      const all = unseen.length ? unseen : all0;
      const fresh = all.filter(id => !out.some(o => G.UNITS[o.id].sum === G.UNITS[id].sum));      // four different kinds, where it can
      const id = rng.pick(fresh.length ? fresh : all.length ? all : G.SUMMONS.filter(x => G.UNITS[x].tier === tier));
      out.push({ id, price: this.callPrice(tier), sold: false });
    }
    return out;
  };
  P.callBought = function (poi) { return !!(poi && poi.callShelf && poi.callShelf.some(o => o.sold)); };      // this visit's one summons
  // A fresh look at a shelf of summons, or of relics (wagers at the moneylender's), for what new wares or recruits cost:
  // more with every look at this shelf (user, 2026-12-17). None once one has been bought from it, its shelf being shut
  P.callRerollCost = function (poi) { return this.rerollBase(poi.rrCall || 0); };
  P.rerollCalls = function (poi) {
    if (!poi || !poi.callShelf) return 'sold';
    if (this.callBought(poi)) return 'one';
    const c = this.callRerollCost(poi);
    if (this.run.gold < c) return 'gold';
    this.run.gold -= c; poi.rrCall = (poi.rrCall || 0) + 1;
    poi.callShelf = this.callOffers(4, poi.callShelf.map(o => o.id));
    return true;
  };
  P.relicPool = function (poi) { return poi ? G.RELIC_SHOPS[poi.ev] || G.RELIC_SHOPS[poi.type] || null : null; };
  P.canRerollRelics = function (poi) {      // only while there is something else to show: more of its relics not carried than are laid out
    const pool = this.relicPool(poi);
    return !!pool && !!poi.relicShelf && !this.relicBought(poi) && pool.filter(id => !this.hasRelic(id)).length > poi.relicShelf.length;
  };
  P.relicRerollCost = function (poi) { return this.rerollBase(poi.rrRelic || 0); };
  P.rerollRelics = function (poi) {
    const pool = this.relicPool(poi);
    if (!pool || !poi.relicShelf) return 'sold';
    if (this.relicBought(poi)) return 'one';
    const c = this.relicRerollCost(poi);
    if (this.run.gold < c) return 'gold';
    this.run.gold -= c; poi.rrRelic = (poi.rrRelic || 0) + 1;
    poi.relicShelf = this.relicOffers(4, pool, poi.relicShelf.map(o => o.id));
    return true;
  };
  P.buyCall = function (poi, i) {
    const o = poi && poi.callShelf && poi.callShelf[i], run = this.run;
    if (!o || o.sold) return 'sold';
    if (this.callBought(poi)) return 'one';
    if ((run.calls || []).length >= this.callSlots()) return 'slots';
    if (run.gold < o.price) return 'gold';
    run.gold -= o.price; o.sold = true;
    const calls = run.calls || (run.calls = []), paid = run.callPaid || (run.callPaid = []);
    while (paid.length < calls.length) paid.push(0);      // tokens from before their prices were kept
    calls.push(o.id); paid.push(o.price);
    return true;
  };
  // At a stop a token can be sold for a quarter of what it cost, as a soldier fetches a quarter of its price (one from
  // before prices were kept: a quarter of its rarity's price)
  P.callSellPrice = function (i) {
    const run = this.run, id = run.calls && run.calls[i], d = id && G.UNITS[id];
    if (!d) return 0;
    let paid = (run.callPaid || [])[i];
    if (!(paid > 0)) paid = G.CALL_PRICE[d.tier] || 0;
    return Math.round(paid * 0.25);
  };
  P.sellCall = function (i) {
    const run = this.run;
    if (this.state !== 'poi' || !run.calls || !G.UNITS[run.calls[i]]) return false;
    const p = this.callSellPrice(i);
    run.gold += p; run.goldEarned += p;
    run.calls.splice(i, 1); if (run.callPaid) run.callPaid.splice(i, 1);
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
      case 'recruit': return { type, offers: this.rollOffers(5), rerolls: 0 };
      case 'merchant': return { type, shop: 'mix', cons: this.shopCons('mix') };
      case 'healer': return { type, shop: 'def', cons: this.shopCons('def') };
      case 'camp': return { type, used: false };
      case 'shrine': { const s = this.makeEventPoi('shrine_war'); s.shop = 'off'; s.cons = this.shopCons('off'); return s; }
      case 'altar': return this.makeEventPoi('altar');
      case 'moneylender': return this.makeEventPoi('moneylender');
      case 'sanctuary': {
        for (const u of run.roster) { this.sim.mend(u, 0.5); if (u.affl.length) { u.affl.shift(); this.sim.recalc(u); } u.hp = u.maxHp; }
        return { type, relics: this.randomRelic(null, 3), taken: false, sworn: this.lordOffers(), swornTaken: false };
      }
      default: return this.makeEventPoi(this.pickEvent());
    }
  };

  // ================================================================ actions: recruiting
  P.buyUnit = function (poi, i) {
    const o = poi.offers[i], run = this.run;
    if (!o || o.sold) return 'sold';
    if (this.headcount() >= this.cap) return 'full';
    if (run.gold < o.price) return 'gold';
    run.gold -= o.price; o.sold = true;
    this.addRecruit(o.unit, 1, false, null);
    return true;
  };
  // the few who wait at every stop: hiring on the road costs more than it did at a mustering post
  G.HIRES = { merchant: 1, camp: 1 };                       // the stops where soldiers can be hired
  G.SELLS = { merchant: 1, healer: 1, shrine: 1 };           // the stops with items for sale
  P.musterOffers = function () { const o = this.rollOffers(BAL.MUSTER); for (const x of o) x.price = Math.round(x.price * BAL.MUSTER_COST); return o; };
  // what a fresh look costs: more with every look at this stop, and more the farther north the stop is (as the purse grows)
  P.rerollBase = function (k) { return Math.round((5 + 5 * k) * (1 + 0.15 * this.run.legsDone)); };
  P.rerollCost = function (poi) { return this.rerollBase(poi.rerolls); };
  P.reroll = function (poi) {
    const c = this.rerollCost(poi);
    if (this.run.gold < c) return 'gold';
    this.run.gold -= c; poi.rerolls++; poi.offers = poi.n ? this.musterOffers() : this.rollOffers(5);
    return true;
  };
  

  // a shop's items sent away for others
  P.shopRerollCost = function (poi) { return this.rerollBase(poi.rr || 0); };
  P.rerollShop = function (poi) {
    if (!poi || !poi.cons) return 'sold';
    const c = this.shopRerollCost(poi);
    if (this.run.gold < c) return 'gold';
    this.run.gold -= c; poi.rr = (poi.rr || 0) + 1;
    poi.cons = poi.shop ? this.shopCons(poi.shop) : this.makePoi0(poi.type).cons;
    return true;
  };
  P.buyCons = function (poi, i) {
    const o = poi.cons[i];
    if (!o || !(o.left > 0)) return 'sold';
    if (this.run.gold < o.price) return 'gold';
    if (!this.canCarry(o.id)) return 'bag';
    this.run.gold -= o.price; o.left--; this.addCons(o.id, 1, true);
    return true;
  };
  P.relicBought = function (poi) { return !!(poi && poi.relicShelf && poi.relicShelf.some(o => o.sold)); };      // this visit's one relic
  P.buyRelic = function (poi, i) {
    const o = poi.relicShelf && poi.relicShelf[i];
    if (!o || o.sold) return 'sold';
    if (this.relicBought(poi)) return 'one';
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
    if (id === 'bandage' || id === 'kit') return ro.some(u => u.scar > 0.005) ? '' : 'noneed';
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
      case 'kit': for (const u of run.roster) { sim.mend(u, 1); if (this.state === 'poi') u.hp = u.maxHp; } this.toast('All scars mended', 'good'); break;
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

  // ================================================================ actions: healer / camp / forge / drill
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
  P.campAction = function (poi, a) {
    if (poi.used) return 'used';
    const run = this.run, b = run.bless;
    if (a === 'eat') {
      b.hp = (b.hp || 0) + 0.03; this.refreshRelics(); this.healUp();
      this.sim.emit({ t: 'stopfx', k: 'eat' });
    } else if (a === 'drill') {                       // attack speed, for good
      b.as = (b.as || 0) + 0.03; this.refreshRelics();
      this.sim.emit({ t: 'stopfx', k: 'drill' });
    } else if (a === 'meditate') {                    // shorter ability cooldowns, for good (a negative acd is a shorter cooldown)
      b.acd = (b.acd || 0) - 0.03; this.refreshRelics();
      this.sim.emit({ t: 'stopfx', k: 'meditate' });
    } else return false;
    poi.used = a;
    return true;
  };
  // The Holy Shrine: the Sisters of the Lamp do one thing for the squad each visit (user, 2026-12-17; before, they
  // mended scars and lifted afflictions on arrival). Mend, free: two fifths off every soldier's scars, twice what a
  // campsite mends (user: "more than a campsite"; 40% is what the shrine mended on arrival before).
  // Cleanse, free: every affliction lifted. Restore, for a little less than a Surgeon's Kit costs there, and dearer
  // farther north as the kit is: every scar and every affliction, gone.
  G.HOLY = ['mend', 'cleanse', 'restore'];
  G.HOLY_MEND = 0.4;          // the share of each soldier's scars that Mend takes away (a campsite: 0.2)
  // the soldiers one of them would help now (none: it would do nothing)
  P.holyWho = function (k) {
    return this.run.roster.filter(u => k === 'mend' ? u.scar > 0 : k === 'cleanse' ? u.affl.length > 0 : u.scar > 0 || u.affl.length > 0);
  };
  // the kit's price on a shop's rug (see rollCons and shopCons), without the haggling, and 15% off that
  P.restoreCost = function () {
    return Math.max(5, Math.round(G.CONSUMABLES.kit.price * 0.85 * 0.85 * Math.max(0.5, 1 + this.g('consCost')) * G.BAL.itemCost(this.run.legsDone)));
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
    if (poi.taken) return false;
    poi.taken = true; this.addRelic(poi.relics[i]);
    return true;
  };
  // A lord slain: one more place in the squad, two for the 4th to 6th (see arrive) and, once its relic is chosen, a soldier to fill one: one of
  // three of the lord's rarity. The first land's lord sends a Common, the next an Uncommon, then a Rare, an Epic, a
  // Legendary (the fifth and sixth lands' lords alike) and from the seventh an Ancient. Until the eighth they come from
  // the cheapest 40% of that rarity (any costing the same as the dearest of those come too); from the eighth any Ancient
  // may answer.
  G.LORD_TIER = [1, 1, 2, 3, 4, 5, 5, 6];
  P.lordPool = function (lords) {
    const tier = G.LORD_TIER[Math.max(1, Math.min(lords, 7))];
    const ids = G.RECRUITABLE.filter(id => G.UNITS[id].tier === tier).sort((a, b) => G.UNITS[a].cost - G.UNITS[b].cost);
    if (lords >= 8) return ids;
    const top = G.UNITS[ids[Math.min(ids.length, Math.max(BAL.LORD_PICK, Math.floor(ids.length * BAL.LORD_CHEAP))) - 1]].cost;
    return ids.filter(id => G.UNITS[id].cost <= top);
  };
  P.lordOffers = function () {
    const pool = this.lordPool(this.run.bosses);
    return this.run.rng.sample(pool, Math.min(BAL.LORD_PICK, pool.length));
  };
  P.takeSworn = function (poi, i) {
    if (!poi.taken || !poi.sworn || poi.swornTaken || !poi.sworn[i]) return false;
    if (this.headcount() >= this.cap) return 'full';
    poi.swornTaken = true;
    this.addRecruit(poi.sworn[i], 1, false, null);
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
    if (r.id === 'dwarven_vault') {        // it opens: 2.5 times what was paid for it (or what it would have cost), and then it is empty
      const run = this.run, amt = Math.round(2.5 * (r.paid || this.relicBase(Math.max(0, run.legsDone - d.timer))));
      run.gold += amt; run.goldEarned += amt; r.spent = true;
      this.toast('Dwarven Vault opens: +' + amt + ' gold', 'gold');
      this.fire('payout', { amt: amt, from: 'relic:dwarven_vault' });
      return;
    }
    this.toast(d.name + ': fulfilled', 'gold');
    if (d.kind === 'pact') this.fire('pactdone', r);
    if (r.id === 'pact_hunted') this.panels.push(this.makeReward('The Chains Fall', 'You have carried the weight long enough. Claim your prize.', this.randomRelic(null, 3).map(id => ({ kind: 'relic', id }))));
  };
  P.arrive = function () {
    const run = this.run, leg = this.leg, sim = this.sim, rng = run.rng;
    sim.marchOn = false; sim.zones.length = 0; sim.projs.length = 0; sim.beams.length = 0;
    sim.clearBoons(); sim.combat = false; sim.reserves = false; sim.joined = false; sim.vel = 0;
    sim.panWant = 0; sim.zoomWant = 1; sim.panHold = 0; sim.zoomHold = 0;      // the stop is framed at once, wherever the last fight drew the view
    sim.reviveDowned();
    // would-be soldiers wait at the trading post and the campsite (G.HIRES)
    const shop = !leg.skirmish && !leg.isBoss && !!leg.road && !!G.HIRES[leg.road.poi];
    this.muster = shop ? { type: 'recruit', n: BAL.MUSTER, offers: this.musterOffers(), rerolls: 0 } : null;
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
      this.removeUnit(u); u.dead = true;
      this.toast(u.name + ' takes their pay and leaves', '');
    }
    sim.units = sim.units.filter(u => !u.dead);
    for (const u of run.roster) if (!u.temp) u.legs = (u.legs || 0) + 1;        // another stage marched under the banner
    for (const r of run.relics) { r.c = (r.c || 0) + 1; const d = G.RELICS[r.id]; if (d.timer && r.c === d.timer) this.relicMatured(r); }
    if (run.relics.some(r => r.spent)) run.relics = run.relics.filter(r => !r.spent);       // an opened vault is gone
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
    if (run.debt && run.legsDone >= run.debt.due) {
      this.fire('debt');
      if (run.gold >= run.debt.amt) { run.gold -= run.debt.amt; this.toast('Debt repaid: -' + run.debt.amt + ' gold', ''); }
      else { run.gold = 0; run.mods.ambush = 3; this.toast('Debt unpaid: all gold taken, hunters sent', 'bad'); }
      run.debt = null;
    }
    this.healUp();
    if (leg.isBoss) {
      run.bosses++; run.biome++; run.cycle = Math.floor(run.biome / G.BIOMES.length);
      const was = run.cap;      // every lord slain: one more place in the squad, two for the fourth, fifth and sixth
      run.cap = Math.min(BAL.MAX_CAP, run.cap + (BAL.LORD_PLACE[run.bosses - 1] || 1));
      if (run.cap > was) this.toast('+' + (run.cap - was) + ' squad place' + (run.cap - was > 1 ? 's' : ''), 'gold');
      const levy = run.relics.find(r => r.id === 'conq_levy');
      if (levy && (levy.k || 0) < 3) { levy.k = (levy.k || 0) + 1; this.refreshRelics(); this.toast('Conqueror\'s Levy: +8% attack speed', 'gold'); }
      this.panels.push(this.makePoi('sanctuary'));      // after a pact's prize, if one is due: nothing waits behind the sanctuary
      sim.emit({ t: 'sitefx', c: '#fff0a0', s: '\u271A', big: 1 });      // and its healing is seen: light over every soldier
      sim.recalcTeam();
    } else {
      this.panels.push(this.makePoi(leg.road.poi));
      // (the Holy Shrine mends nothing by itself: its Sisters offer one of three kindnesses, see holyAction)
      if (leg.road.poi === 'camp') { for (const u of run.roster) { sim.mend(u, 0.2); u.hp = u.maxHp; } sim.emit({ t: 'sitefx', c: '#7dfa8a', s: '\u271A' }); }
    }
    run.lastPoi = [leg.road.poi];
    this.fire('poi');
    this.save();
  };
  // A stop that asks nothing of you (a shop, a camp, an event already settled) leaves the roads open while you linger.
  P.lingers = function (p) {
    if (!p) return false;
    if (p.type === 'event') return (p.done || G.freeEvent(p.ev)) && !this.fight;
    return p.type === 'merchant' || p.type === 'healer' || p.type === 'camp' || p.type === 'sanctuary';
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
  P.depart = function (i) {
    const road = this.roads && this.roads[i];
    if (!road) return false;
    this.fire('depart', i);                // (while the stop still stands: the dev build keeps it, ui_panels.js devKeep)
    this.roads = null; this.panels = [];
    this.startLeg(road);
    if (road.fresh) this.fire('biome', this.biome);
    return true;
  };

  // ================================================================ save / load
  G.SAVE_V = 12;
  function packUnit(u) { return { type: u.def.id, name: u.name, level: u.level, xp: u.xp, scar: u.scar, affl: u.affl, slot: u.slot, forge: u.forge, grown: u.grown, legs: u.legs || 0, kills: u.kills, mt: u.mt ? u.mt.r : null, temp: !!u.temp }; }
  P.serialize = function () {
    const run = this.run, o = {};
    for (const k in run) if (k !== 'rng' && k !== 'roster') o[k] = run[k];
    return { v: G.SAVE_V, run: o, rs: run.rng.s, cs: G.rng.s, roster: run.roster.map(packUnit), panels: this.panels, muster: this.muster || null, roads: this.roads, fight: this.fight, scroll: this.sim.scroll, spread: this.sim.spread, wid: this.waveId, grid: 7 };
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
    run.relics = (run.relics || []).filter(r => G.RELICS[r.id]);          // relics retired since the save was made...
    for (const r of run.relics) if (r.id === 'dwarven_vault' && r.c >= G.RELICS[r.id].timer) r.c = G.RELICS[r.id].timer - 1;   // a vault from when it paid interest opens at the next stop
    run.rng = new U.RNG(1); run.rng.s = s.rs;
    G.rng = new U.RNG(1); G.rng.s = s.cs;
    run.roster = [];
    this.sim = new G.Sim(this);
    this.sim.scroll = s.scroll || 0; this.sim.spread = 1;
    if (!run.cons) run.cons = {};
    { const paid = run.callPaid || [], keep = [];      // the summons tokens carried (a save from before them has none), and what each cost (0: from before that was kept)
      run.calls = (run.calls || []).filter(function (id, i) { const ok = !!(G.UNITS[id] && G.UNITS[id].called); if (ok) keep.push(paid[i] > 0 ? paid[i] : 0); return ok; });
      run.callPaid = keep; }
    if (run.invest) { run.invests = [Object.assign({ id: 1 }, run.invest)]; run.investN = 1; }    // a save from when the moneylender took one investment at a time
    delete run.invest; if (!run.invests) run.invests = [];
    for (const id in run.cons) if (!G.CONSUMABLES[id]) delete run.cons[id];             // items retired since the save was made (the forge's supplies)
    delete run.stage;
    // stops retired since the save was made: the forge became the trading post, and a Monster Lair passed is something on the road
    const noForge = function (t) { return t === 'smith' ? 'merchant' : t === 'lair' ? 'event' : t; };
    if (run.trail) run.trail = run.trail.map(noForge);
    if (run.lastPoi) run.lastPoi = run.lastPoi.map(noForge);
    if (!run.trail) { run.trail = []; if (run.legsDone && run.lastPoi && run.lastPoi[0]) run.trail[run.legsDone - 1] = run.lastPoi[0]; }     // a save from before the rail
    this.syncSlots();
    this.waveId = s.wid || 0; this.obsChunk = null;
    this.refreshRelics();
    for (const p of s.roster) { const u = this.sim.addPlayer(p.type, p); run.roster.push(u); }
    if (s.grid !== 7) this.formUp();   // a save from an older grid (eight across, five deep): form up afresh
    this.updateFrontRow(); this.sim.recalcTeam();
    for (const u of run.roster) u.hp = u.maxHp;
    this.snapToSlots();
    for (const p of s.panels || []) if (p.type === 'event' && G.OLD_SHRINES.indexOf(p.ev) >= 0) { p.ev = 'shrine_war'; p.d = {}; }     // the shrines before the War Shrine: it stands there now
    this.panels = (s.panels || []).filter(p => p.type !== 'event' || G.EVENTS[p.ev]);      // an event retired since the save was made is gone
    this.roads = s.roads || null; this.muster = s.muster || null; this.fight = s.fight || null;
    if ((s.panels || []).some(p => p.type === 'event' && p.ev === 'lair')) { this.panels = this.panels.filter(p => p.title !== 'The Hoard'); this.fight = null; }   // stood at a Monster Lair: its fight and its hoard go with it
    const ahead = this.roads;
    if (ahead) for (const r of ahead) { r.poi = noForge(r.poi); if (r.poi === 'event') r.poi = ['shrine', 'camp', 'merchant', 'healer'].find(t => !ahead.some(o => o.poi === t)); if (r.mod && !G.ROAD_MODS[r.mod]) r.mod = null; }     // a road to one leads to a stop that stands, and a condition since retired (Big Game, the Narrow Pass, Teeming, Ambush Alley) is none
    for (const p of this.panels) {                                         // ...and any still on offer
      if (p.type === 'smith') { p.type = 'merchant'; p.shop = 'mix'; }
      if (p.cons) p.cons = p.cons.filter(o => G.CONSUMABLES[o.id]);
      if (p.relic) { if (G.RELIC_SHOPS[p.ev] && !p.relicShelf && G.RELICS[p.relic.id]) p.relicShelf = [p.relic]; delete p.relic; }     // a save from when most stops sold a relic
      if (p.relicShelf) {
        p.relicShelf = p.relicShelf.filter(o => G.RELICS[o.id]);
        for (const o of p.relicShelf) if (!o.rp) { if (!o.sold) o.price = Math.round(o.price * (1 - this.relicOff(this.run.legsDone))); o.rp = 1; }      // laid out before the early discount: it applies now
      }
      if (p.callShelf) {
        p.callShelf = p.callShelf.filter(o => G.UNITS[o.id] && G.UNITS[o.id].called);
        for (const o of p.callShelf) if (!o.sold) o.price = this.callPrice(G.UNITS[o.id].tier);      // a shelf laid out when they cost what a relic did, or one price all march
      }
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
  };
  G.loadSave = function () {
    const st = store();
    if (!st) return null;
    try { const s = st.getItem('noroadback_save'); const o = s ? JSON.parse(s) : null; return o && o.v === G.SAVE_V ? o : null; } catch (e) { return null; }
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
