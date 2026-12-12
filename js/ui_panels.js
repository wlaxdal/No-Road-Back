// NO ROAD BACK - DOM user interface, part 2: stops, the fork in the road, the squad screen, pause/help, title and game over.
// Stops are drawn over the field only: both sidebars (formation, satchel) stay in reach while the squad is halted.
(function (root) {
  'use strict';
  const G = root.G, CFG = G.CFG, BAL = G.BAL, A = G.Audio, H = G.uih;
  const P = G.UI.prototype;
  const TC = H.TC, pct = H.pct, coin = H.coin, dot = H.dot, ic = H.ic, kv = H.kv, hpBar = H.hpBar, unitName = H.unitName, woes = H.woes, defStats = H.defStats;
  const KIND = { boon: 'Relic', order: 'Relic', cursed: 'Cursed relic', invest: 'Investment', pact: 'Pact' };
  const DANGER_DESC = [
    'Fewer enemies. Less gold to be had.',
    'The ordinary dangers of the march.',
    'Many more enemies, led by a champion. More gold - and a choice of spoils for the survivors.',
  ];

  // ------------------------------------------------------------------ overlay plumbing
  P.render = function (key, html, handlers, cls) {
    const ov = this.el.overlay;
    const old = ov.querySelector('.pbody'), keep = old && this.panelKey === key ? old.scrollTop : 0;
    if (this.panelKey !== key) A.play('ui_open', 0.2);
    ov.innerHTML = '<div class="panel ' + (cls || '') + '">' + html + '</div>';
    const self = this;
    this.handlers = Object.assign({
      squad: function () { self.openSquad('units'); },
      go: function () { self.leave(); },
    }, handlers || {});
    this.panelKey = key;
    ov.classList.remove('hidden');
    const nb = ov.querySelector('.pbody');
    if (nb && keep) nb.scrollTop = keep;
  };
  P.hideOverlay = function () { this.el.overlay.classList.add('hidden'); this.el.overlay.innerHTML = ''; this.panelKey = ''; };
  P.head = function (title, sub) {
    const g = this.g;
    return '<div class="phead"><h2>' + title + '</h2><div class="sub">' + (sub || '') + '</div><div class="purse">' + coin(g.run.gold) + ' &nbsp; <span class="dim">Squad</span> ' + g.headcount() + '/' + g.cap + '</div></div>';
  };
  P.foot = function (label, extra) {
    return '<div class="pfoot"><button class="btn" data-a="squad">Squad</button>' + (extra || '') +
      '<span class="sp"></span>' + (label === null ? '' : '<button class="btn primary" data-a="go">' + (label || 'Move on') + '</button>') + '</div>';
  };
  P.did = function (res, snd) {
    if (res === true) { A.play(snd || 'ui_buy', 0); this.g.save(); return true; }
    const msg = { gold: 'Not enough gold.', full: 'Your squad is full - earn renown or dismiss someone.', sold: 'Already taken.', pact: 'Your pact forbids recruiting.', max: 'Already at the maximum.', none: 'Nothing to mend.',
      used: 'You have already made camp.', bag: 'Your satchel is full - use something first.' }[res];
    if (msg) this.toast(msg, 'bad');
    A.play('deny', 0);
    return false;
  };
  P.leave = function () {
    if (this.g.state !== 'poi') return;
    const r = this.g.closePanel();
    if (r === 'fight') { this.hideOverlay(); A.play('warn', 0); }
  };
  P.onPoi = function () {
    const g = this.g;
    if (!g.panels.length) { g.closePanel(); return; }
    const site = g.siteOf && g.leg ? g.siteOf(g.leg) : null, sting = site ? 's_' + site.type : null;
    A.play(sting && A.SOUNDS[sting] ? sting : 'arrive', 0.6);
    this.showPanel();
  };
  P.refreshOverlay = function () {
    const g = this.g;
    if (g.state !== 'poi' || this.form) return;
    if (g.panels.length) this.showPanel(); else if (g.roads) this.showRoads();
  };
  P.showPanel = function () {
    const p = this.g.panels[0];
    if (!p) return;
    switch (p.type) {
      case 'recruit': this.pRecruit(p); break;
      case 'merchant': this.pMerchant(p); break;
      case 'apothecary': this.pApothecary(p); break;
      case 'healer': this.pHealer(p); break;
      case 'camp': this.pCamp(p); break;
      case 'smith': this.pSmith(p); break;
      case 'event': this.pEvent(p); break;
      case 'reward': this.pReward(p); break;
      case 'sanctuary': this.pSanctuary(p); break;
      default: this.leave();
    }
  };

  // ------------------------------------------------------------------ stops
  P.offerCard = function (o, i, full) {
    const d = G.UNITS[o.unit], tc = TC(d.tier), can = !o.sold && this.g.run.gold >= o.price && !full && !this.g.g('noRecruit');
    return '<div class="card' + (o.sold ? ' sold' : '') + '"><div class="tier" style="background:' + tc + '"></div>' +
      '<div class="tag" style="color:' + tc + '">' + G.TIERS[d.tier].name + ' &middot; ' + G.ROLE_NAMES[d.role] + '</div>' +
      '<h3>' + ic(d, 34) + d.name + '</h3>' +
      '<div class="desc">' + d.desc + '</div><div class="desc dim">' + (d.adesc || '') + '</div><div class="grow"></div>' +
      '<div class="stat">' + defStats(d, o.level) + '</div>' +
      '<button class="btn small ' + (can ? 'primary' : 'weak') + '" data-a="buy" data-i="' + i + '">' + (o.sold ? 'Hired' : 'Hire &middot; ' + coin(o.price)) + '</button></div>';
  };
  P.pRecruit = function (p) {
    const g = this.g, self = this, full = g.headcount() >= g.cap;
    let h = this.head('Mustering Post', G.POI.recruit.desc) + '<div class="pbody">';
    if (g.g('noRecruit')) h += '<p class="bad" style="margin-bottom:10px">Your pact forbids you from recruiting.</p>';
    else if (full) h += '<p class="bad" style="margin-bottom:10px">Your squad is at capacity (' + g.cap + '). Renown from slain champions, guardians and lords raises it; or dismiss someone from the Squad screen.</p>';
    h += '<div class="row">';
    p.offers.forEach(function (o, i) { h += self.offerCard(o, i, full); });
    h += '</div></div>';
    const extra = '<button class="btn" data-a="reroll">New faces &middot; ' + coin(g.rerollCost(p)) + '</button>';
    this.render('recruit', h + this.foot('Move on', extra), {
      buy: function (i) { self.did(g.buyUnit(p, i), 'ui_recruit'); self.showPanel(); },
      reroll: function () { self.did(g.reroll(p), 'ui_reroll'); self.showPanel(); },
    }, 'wide');
  };
  // a shelf of battle items and camp supplies for sale
  P.consCard = function (o, i, cls) {
    const g = this.g, c = G.CONSUMABLES[o.id], gone = !(o.left > 0), full = g.bagCount() >= g.bagCap;
    const can = !gone && g.run.gold >= o.price && !full;
    return '<div class="card shelf ' + (cls || '') + (gone ? ' sold' : '') + '"><div class="tag" style="color:' + G.CONS_CATS[c.cat].col + '">' + G.CONS_CATS[c.cat].name + ' &middot; ' + c.tag + '</div><h3>' + c.name + '</h3><div class="desc">' + c.desc + '</div><div class="grow"></div>' +
      '<div class="stat">' + (gone ? 'Sold out' : o.left + ' in stock') + ' &middot; you carry ' + (g.run.cons[o.id] || 0) + '</div>' +
      '<button class="btn small ' + (can ? 'primary' : 'weak') + '" data-a="cons" data-i="' + i + '">' + (gone ? 'Sold out' : 'Buy &middot; ' + coin(o.price)) + '</button></div>';
  };
  P.bagNote = function () {
    const g = this.g, n = g.bagCount(), c = g.bagCap;
    return '<p class="note">Your satchel holds ' + n + ' of ' + c + '.' + (n >= c ? ' <span class="bad">It is full - use something from the satchel on the right to make room.</span>' : '') +
      ' ' + G.CAT_ORDER.map(function (k) { return '<span style="color:' + G.CONS_CATS[k].col + '">' + G.CONS_CATS[k].name + '</span>'; }).join(' &middot; ') + '. Any item can be used at any time on the march.</p>';
  };
  P.pMerchant = function (p) {
    const g = this.g, self = this;
    let h = this.head('Wandering Merchant', G.POI.merchant.desc) + '<div class="pbody">' + this.bagNote() + '<div class="row wrap">';
    p.cons.forEach(function (o, i) { h += self.consCard(o, i, 'c3'); });
    if (p.relic) {
      const r = G.RELICS[p.relic.id], can = !p.relic.sold && g.run.gold >= p.relic.price;
      h += '<div class="card shelf c3' + (p.relic.sold ? ' sold' : '') + '"><div class="tier" style="background:' + TC(5) + '"></div><div class="tag" style="color:' + TC(5) + '">' + KIND[r.kind] + '</div><h3>' + r.name + '</h3><div class="desc">' + r.desc + '</div><div class="grow"></div><button class="btn small ' + (can ? 'primary' : 'weak') + '" data-a="relic">' + (p.relic.sold ? 'Sold' : 'Buy &middot; ' + coin(p.relic.price)) + '</button></div>';
    }
    this.render('merchant', h + '</div></div>' + this.foot(), {
      cons: function (i) { self.did(g.buyCons(p, i)); self.showPanel(); },
      relic: function () { self.did(g.buyRelic(p), 'relic'); self.showPanel(); },
    });
  };
  P.pApothecary = function (p) {
    const g = this.g, self = this;
    let h = this.head('Apothecary\'s Cart', G.POI.apothecary.desc) + '<div class="pbody">' + this.bagNote() + '<div class="row wrap">';
    p.cons.forEach(function (o, i) { h += self.consCard(o, i, ''); });
    this.render('apothecary', h + '</div></div>' + this.foot(), {
      cons: function (i) { self.did(g.buyCons(p, i)); self.showPanel(); },
    }, 'wide');
  };
  P.pHealer = function () {
    const g = this.g, self = this, ro = g.run.roster;
    let h = this.head('Healer\'s Tent', G.POI.healer.desc) + '<div class="pbody">';
    const hurt = ro.filter(function (u) { return g.needsHeal(u); });
    if (!hurt.length) h += '<p class="story">Your soldiers are whole. The Sisters bless your march and ask for nothing.</p>';
    else {
      h += '<p class="note">Scars lower a soldier\'s maximum health. Afflictions weaken them. Both stay until they are mended.</p><div class="list">';
      ro.forEach(function (u, i) {
        if (!g.needsHeal(u)) return;
        const c = g.healCost(u);
        h += '<div class="li"><span class="nm">' + unitName(u) + '</span><span class="mid">' + hpBar(u) + '<div style="margin-top:4px">' + woes(u) + '</div></span><button class="btn small ' + (g.run.gold >= c ? 'primary' : 'weak') + '" data-a="heal" data-i="' + i + '">Mend &middot; ' + coin(c) + '</button></div>';
      });
      h += '</div>';
    }
    const all = g.healAllCost();
    const extra = hurt.length > 1 ? '<button class="btn ' + (g.run.gold >= all ? '' : 'weak') + '" data-a="all">Mend everyone &middot; ' + coin(all) + '</button>' : '';
    this.render('healer', h + '</div>' + this.foot('Move on', extra), {
      heal: function (i) { self.did(g.healUnit(ro[i]), 'heal'); self.showPanel(); },
      all: function () { self.did(g.healAll(), 'aheal'); self.showPanel(); },
    });
  };
  P.pCamp = function (p) {
    const g = this.g, self = this, n = g.run.legsDone;
    let h = this.head('Campsite', G.POI.camp.desc) + '<div class="pbody">';
    if (p.used) {
      const t = { rest: 'The fires burn low. Wounds are washed and bound, and for one night nobody keeps a hand on their sword.', drill: 'Until the light fails they drill: shield to shield, volley on volley. They will be better for it.', forage: 'The foragers return at dusk with full packs and a little coin from the last village.' }[p.used];
      h += '<div class="result"><p class="story">' + t + '</p></div>';
    } else {
      h += '<div class="row">' +
        '<div class="card click" data-a="camp" data-k="rest"><div class="tag good">Rest</div><h3>Bind your wounds</h3><div class="desc">Every soldier mends ' + pct(0.6 + g.g('restBonus')) + ' of their scars and shakes off one affliction.</div></div>' +
        '<div class="card click" data-a="camp" data-k="drill"><div class="tag" style="color:var(--blue)">Drill</div><h3>Train until dark</h3><div class="desc">All units deal +3% damage for the rest of the march.</div></div>' +
        '<div class="card click" data-a="camp" data-k="forage"><div class="tag g">Forage</div><h3>Scour the countryside</h3><div class="desc">Gain about ' + Math.round((45 + 9 * n) * (1 + g.g('gold'))) + ' gold.</div></div></div>';
    }
    this.render('camp', h + '</div>' + this.foot(p.used ? 'Break camp' : 'Move on without camping'), {
      camp: function (i, el) { self.did(g.campAction(p, el.dataset.k), el.dataset.k === 'rest' ? 'aheal' : 'levelup'); self.showPanel(); },
    }, 'narrow');
  };
  P.pSmith = function (p) {
    const g = this.g, self = this, ro = g.run.roster;
    let h = this.head('Field Forge', G.POI.smith.desc) + '<div class="pbody">';
    if (p.cons && p.cons.length) {
      h += '<div class="sec">From the smith\'s bench - lasts until the next stop</div><div class="row wrap">';
      p.cons.forEach(function (o, i) { h += self.consCard(o, i, 'c3'); });
      h += '</div>';
    }
    h += '<div class="sec">Temper arms and armor - +10% damage, +10% max health and +6 armor each time, three times at most</div><div class="list">';
    ro.forEach(function (u, i) {
      if (u.temp) return;
      const c = g.forgeCost(u), max = u.forge >= 3;
      h += '<div class="li"><span class="nm">' + unitName(u) + '</span><span class="mid">Tempered ' + u.forge + ' / 3</span><button class="btn small ' + (max ? 'off' : g.run.gold >= c ? 'primary' : 'weak') + '" data-a="forge" data-i="' + i + '">' + (max ? 'Finished' : 'Temper &middot; ' + coin(c)) + '</button></div>';
    });
    this.render('smith', h + '</div></div>' + this.foot(), {
      cons: function (i) { self.did(g.buyCons(p, i)); self.showPanel(); },
      forge: function (i) { self.did(g.forgeUnit(ro[i]), 'ui_forge'); self.showPanel(); },
    });
  };
  P.pEvent = function (p) {
    const g = this.g, self = this, info = g.eventInfo(p);
    let h = this.head(info.title, '') + '<div class="pbody"><p class="story">' + info.text + '</p>';
    if (p.done) h += '<div class="result"><p class="story">' + p.result + '</p></div>';
    else info.choices.forEach(function (c, i) {
      h += '<button class="btn choice' + (c.dis ? ' off' : '') + '" data-a="pick" data-i="' + i + '">' + c.label + (c.hint ? '<small>' + c.hint + '</small>' : '') + (c.dis ? '<small class="why">' + c.dis + '</small>' : '') + '</button>';
    });
    this.render('event', h + '</div>' + this.foot(p.done ? (g.fight ? 'To arms!' : 'Move on') : null), {
      pick: function (i) { if (g.eventChoose(p, i)) A.play('ui_pick', 0); self.showPanel(); },
    }, 'narrow');
  };
  P.rewardCard = function (o, i) {
    const l = this.g.rewardLabel(o);
    const c = o.kind === 'relic' ? TC(5) : o.kind === 'cons' ? G.CONS_CATS[G.CONSUMABLES[o.id].cat].col : o.kind === 'unit' ? TC(G.UNITS[o.id].tier) : '#ffd75a';
    let sub = l.sub, extra = '';
    if (o.kind === 'relic') sub = KIND[G.RELICS[o.id].kind];
    if (o.kind === 'unit') { const d = G.UNITS[o.id]; sub = G.TIERS[d.tier].name + ' ' + G.ROLE_NAMES[d.role]; extra = '<div class="stat">' + defStats(d, o.level || 1) + '</div>'; }
    return '<div class="card click" data-a="take" data-i="' + i + '"><div class="tier" style="background:' + c + '"></div><div class="tag" style="color:' + c + '">' + sub + '</div><h3>' + l.title + '</h3><div class="desc">' + l.desc + '</div><div class="grow"></div>' + extra + '</div>';
  };
  P.pReward = function (p) {
    const g = this.g, self = this;
    let h = this.head(p.title, '') + '<div class="pbody"><p class="story">' + p.text + '</p><div class="row">';
    p.options.forEach(function (o, i) { h += self.rewardCard(o, i); });
    this.render('reward', h + '</div></div>' + this.foot('Take nothing'), {
      take: function (i) { const r = g.takeReward(p, i); if (r === true) { A.play('loot', 0); self.leave(); } else self.did(r); },
    });
  };
  P.pSanctuary = function (p) {
    const g = this.g, self = this;
    let h = this.head('Sanctuary', 'The lord of this land is dead. For one night, nothing hunts you.') +
      '<div class="pbody"><p class="story">Your soldiers rest among the spoils. Half of every scar is mended, and an affliction lifted from each. Word of the deed spreads: your renown grows.</p><div class="sec">Claim one relic from the hoard</div><div class="row">';
    p.relics.forEach(function (id, i) { h += self.rewardCard({ kind: 'relic', id: id }, i); });
    this.render('sanctuary', h + '</div></div>' + this.foot(p.taken ? 'March into the next land' : 'Take nothing'), {
      take: function (i) { if (g.takeRelic(p, i)) { A.play('relic', 0); self.leave(); } },
    });
  };

  // ------------------------------------------------------------------ the fork in the road
  P.showRoads = function () {
    const g = this.g, roads = g.roads, self = this;
    if (!roads) return;
    const boss = roads.length === 1 && roads[0].boss;
    const k = BAL.LEGS_PER_BIOME - 1 - (g.run.legsDone % BAL.LEGS_PER_BIOME);
    const lord = k === 1 ? 'The lord of this land waits beyond the next stop.' : 'The lord of this land is ' + k + ' stages away.';
    let h = this.head(boss ? 'The Way is Barred' : 'A Fork in the Road', boss ? '' : (roads[0].fresh ? 'A new land lies ahead: ' + g.biome.name + '. ' : '') + lord) + '<div class="pbody">';
    if (boss) {
      h += '<p class="story">There is only one road from here, and ' + roads[0].bossName + ' stands upon it. Mend what you can, set your ranks, fill your satchel, and go to meet them. Beyond lies a sanctuary - and a new land.</p>' +
        '<div class="row"><div class="card road d2"><div class="dn">' + roads[0].bossName + '</div><div class="desc">Two warbands guard the approach. Then the lord, and whatever answers their call. The march does not halt until it reaches them.</div><button class="btn primary go" data-a="road" data-i="0">Face them</button></div></div>';
    } else {
      h += '<div class="row">';
      roads.forEach(function (r, i) {
        const D = G.POI[r.poi] || G.POI.event;
        h += '<div class="card road d' + r.danger + '"><div class="dn">' + G.DANGER_NAME[r.danger] + '</div><div class="desc">' + DANGER_DESC[r.danger] + '</div>';
        if (r.mod) h += '<div class="mod"><b>' + G.ROAD_MODS[r.mod].name + '</b> &mdash; ' + G.ROAD_MODS[r.mod].desc + '</div>';
        h += '<div class="grow"></div><div class="dest"><span class="dim">Leads to</span> <b>' + (r.known ? D.name : 'Somewhere unknown') + '</b><div class="desc">' + (r.known ? D.desc : 'No scout has returned from this road.') + '</div></div>' +
          '<button class="btn primary go" data-a="road" data-i="' + i + '">Take this road</button></div>';
      });
      h += '</div><p class="note" style="margin:12px 0 0">The column does not stop for a fight. Every stage ends where its guardian makes a stand.</p>';
    }
    const run = g.run;
    const notes = [];
    if (run.debt) notes.push('<span class="bad">Debt: ' + run.debt.amt + ' gold due in ' + Math.max(0, run.debt.due - run.legsDone) + ' stages</span>');
    if (run.invest) notes.push('<span class="good">Investment: ' + run.invest.amt + ' gold in ' + Math.max(0, run.invest.due - run.legsDone) + ' stages</span>');
    if (notes.length) h += '<p style="margin-top:10px">' + notes.join(' &nbsp; ') + '</p>';
    this.render('roads', h + '</div>' + this.foot(null), { road: function (i) { self.takeRoad(i); } }, roads.length === 3 ? '' : 'narrow');
  };
  P.takeRoad = function (i) {
    const g = this.g, self = this, road = g.roads && g.roads[i];
    if (!road || this.leaving) return;
    A.play('ui_road', 0);
    if (road.fresh) {
      this.leaving = true; this.el.fade.classList.add('on');
      setTimeout(function () { g.depart(i); self.el.fade.classList.remove('on'); self.leaving = false; }, 480);
    } else g.depart(i);
  };

  // ------------------------------------------------------------------ modal: squad / pause / help
  P.openModal = function () { if (!this.modalOpen) { this.modalOpen = true; this.wasPaused = this.paused; this.paused = true; } this.showTip(null); this.el.modal.classList.remove('hidden'); };
  P.closeModal = function (quiet) {
    if (!this.modalOpen) return;
    this.modalOpen = false; this.paused = !!this.wasPaused && this.g.state === 'march';
    this.el.modal.classList.add('hidden'); this.el.modal.innerHTML = '';
    if (!quiet) this.refreshOverlay();
  };
  P.openSquad = function (tab, sel) {
    const g = this.g, sq = this.sq;
    if (!g.run || g.state === 'menu' || g.state === 'over') return;
    sq.tab = tab || sq.tab || 'units'; sq.confirm = null;
    if (sel) sq.sel = sel;
    this.openModal(); this.renderSquad();
  };
  P.unitDetail = function (u, atStop) {
    if (!u) return '<p class="dim">No one is left.</p>';
    const g = this.g, d = u.def, sq = this.sq;
    let h = '<h3>' + ic(d, 34) + u.name + ' <span class="dim" style="font-size:15px">the ' + d.name + '</span></h3>' +
      '<div class="sec" style="color:' + TC(d.tier) + ';margin:4px 0 8px">' + G.TIERS[d.tier].name + ' &middot; ' + G.ROLE_NAMES[d.role] + (u.forge ? ' <span class="dim">(tempered ' + u.forge + 'x)</span>' : '') + '</div>' + hpBar(u) +
      '<div class="kv">' + kv('Health', (u.down ? 0 : Math.min(Math.round(u.maxHp), Math.ceil(u.hp))) + ' / ' + Math.round(u.maxHp)) + kv('Damage', Math.round(u.dmg) + (d.dtype === 'magic' ? ' magic' : '')) + kv('Attack every', (d.cd / (u.asMul || 1)).toFixed(2) + 's') +
      kv('Armor', Math.round(u.armor)) + kv('Reach', u.range > 60 ? Math.round(u.range) : 'Melee') + kv('Speed', Math.round(u.speed)) + '</div>' +
      '<p style="font-size:13px;line-height:1.4;color:#c9c4b6">' + d.desc + '</p>';
    const ab = H.abilityLines(u, false), tr = H.traits(u);
    if (ab || tr.length) {
      h += '<div class="sec">Abilities and traits</div><div class="traits">' + ab;
      for (const t of tr) h += '<div><b>' + t[0] + '</b>: ' + t[1] + '</div>';
      h += '</div>';
    }
    h += '<div class="sec">Condition</div>';
    const pills = [];
    if (u.down) pills.push('<span class="pill bad">Struck down - will rise when the fighting ends</span>');
    if (u.scar > 0.005) pills.push('<span class="pill bad">Scars: -' + pct(u.scar) + ' maximum health</span>');
    if (u.scar >= CFG.DOWN_SCAR) pills.push('<span class="pill bad">Gravely scarred - will die if struck down again</span>');
    for (const a of u.affl) pills.push('<span class="pill bad">' + G.AFFLICTIONS[a].name + ': ' + G.AFFLICTIONS[a].desc + '</span>');
    if (u.forge > 0) pills.push('<span class="pill gold">Tempered x' + u.forge + '</span>');
    if (u.temp) pills.push('<span class="pill good">Sellsword - leaves at the next stop</span>');
    if (!pills.length) pills.push('<span class="pill">Hale and whole</span>');
    h += pills.join('');
    h += '<p class="dim" style="font-size:12.5px;margin-top:8px">' + (u.kills || 0) + ' kills. Bandages, kits and elixirs are used from the satchel, beside the field.</p>';
    if (atStop && g.headcount() > 1 && !u.temp) h += '<div class="sec">Discharge</div><button class="btn small danger" data-a="dismiss">' + (sq.confirm === u ? 'Really dismiss ' + u.name + '?' : 'Dismiss for ' + Math.round((d.cost || 20) * 0.25) + ' gold') + '</button>';
    return h;
  };
  P.renderSquad = function () {
    const g = this.g, run = g.run, sq = this.sq, self = this, atStop = g.state === 'poi';
    if (!sq.sel || run.roster.indexOf(sq.sel) < 0) sq.sel = run.roster[0] || null;
    const tabs = [['units', 'Soldiers (' + g.headcount() + '/' + g.cap + ')'], ['relics', 'Relics (' + run.relics.length + ')'], ['fallen', 'The Fallen (' + run.fallen.length + ')']];
    let h = '<div class="panel wide"><div class="phead"><h2>The Warband</h2><div class="sub">' + (atStop ? 'Halted: soldiers can be discharged here.' : 'On the march. The game is paused while you look.') + '</div><div class="purse">' + coin(run.gold) + '</div></div><div class="pbody"><div class="tabs" style="margin-bottom:10px">';
    for (const t of tabs) h += '<button class="tab' + (sq.tab === t[0] ? ' on' : '') + '" data-a="tab" data-k="' + t[0] + '">' + t[1] + '</button>';
    h += '</div>';
    if (sq.tab === 'units') {
      h += '<div class="squad"><div class="ugrid">';
      run.roster.forEach(function (u, i) {
        const d = u.def, f = [];
        if (u.down) f.push('<span class="bad">DOWN</span>');
        if (u.scar >= CFG.DOWN_SCAR) f.push('<span class="bad">grave</span>'); else if (u.scar > 0.005) f.push('<span class="bad">scar ' + pct(u.scar) + '</span>');
        if (u.affl.length) f.push('<span class="bad">' + u.affl.length + ' affl.</span>');
        if (u.temp) f.push('<span class="good">sellsword</span>');
        h += '<div class="ucard' + (u === sq.sel ? ' sel' : '') + '" data-a="sel" data-i="' + i + '"><div class="t">' + ic(d, 24) + u.name + '</div><div class="s" style="color:' + TC(d.tier) + '">' + d.name + '</div>' + hpBar(u) + '<div class="f">' + (f.join('') || '&nbsp;') + '</div></div>';
      });
      h += '</div><div class="udetail">' + this.unitDetail(sq.sel, atStop) + '</div></div>';
    } else if (sq.tab === 'relics') {
      if (!run.relics.length) h += '<p class="dim">No relics yet. Lords, champions, shrines and perilous roads yield them.</p>';
      h += '<div class="rel">';
      for (const r of run.relics) {
        const d = G.RELICS[r.id];
        let t = '';
        if (d.timer > 0) t = r.c >= d.timer ? '<div class="stat good">Fulfilled</div>' : '<div class="stat bad">' + (d.timer - r.c) + ' more stop' + (d.timer - r.c > 1 ? 's' : '') + ' until it pays</div>';
        h += '<div class="card"><div class="tag" style="color:' + (d.kind === 'boon' || d.kind === 'order' ? TC(5) : d.kind === 'invest' ? TC(2) : '#ff8a70') + '">' + KIND[d.kind] + '</div><h3>' + d.name + '</h3><div class="desc">' + d.desc + '</div>' + t + '</div>';
      }
      h += '</div>';
      const b = run.bless;
      if (b && (b.dmg || b.hp || b.as)) h += '<div class="sec">Blessings</div><p>' + (b.dmg ? '+' + pct(b.dmg) + ' damage &nbsp; ' : '') + (b.hp ? '+' + pct(b.hp) + ' health &nbsp; ' : '') + (b.as ? '+' + pct(b.as) + ' attack speed' : '') + '</p>';
    } else {
      if (!run.fallen.length) h += '<p class="dim">No one has fallen. Yet.</p>';
      h += '<div class="list">';
      for (const f of run.fallen.slice().reverse()) { const d = G.UNITS[f.type]; h += '<div class="li"><span class="nm">' + ic(d) + f.name + ' <span class="dim">the ' + (d ? d.name : f.type) + '</span></span><span class="mid">Fell on stage ' + (f.leg + 1) + '</span></div>'; }
      h += '</div>';
    }
    h += '</div><div class="pfoot">' + '<span class="dim">' + self.renownText() + '</span><span class="sp"></span><button class="btn primary" data-a="close">Close</button></div></div>';
    const body = this.el.modal.querySelector('.ugrid'), det = this.el.modal.querySelector('.udetail');
    const s1 = body ? body.scrollTop : 0, s2 = det ? det.scrollTop : 0;
    this.el.modal.innerHTML = h;
    const nb = this.el.modal.querySelector('.ugrid'), nd = this.el.modal.querySelector('.udetail');
    if (nb) nb.scrollTop = s1;
    if (nd && this.lastSel === sq.sel) nd.scrollTop = s2;
    this.lastSel = sq.sel;
    this.mhandlers = {
      sel: function (i) { sq.sel = run.roster[i]; sq.confirm = null; self.renderSquad(); },
      tab: function (i, el) { sq.tab = el.dataset.k; self.renderSquad(); },
      close: function () { self.closeModal(); },
      dismiss: function () {
        if (sq.confirm === sq.sel) { g.dismiss(sq.sel); sq.sel = null; sq.confirm = null; g.save(); A.play('coin', 0); } else sq.confirm = sq.sel;
        self.renderSquad();
      },
    };
  };
  P.openPause = function () {
    const g = this.g, self = this;
    if (!g.run || g.state === 'menu' || g.state === 'over') return;
    this.openModal();
    this.el.modal.innerHTML = '<div class="panel narrow" style="width:420px"><div class="phead"><h2>Halt</h2><div class="sub"></div></div><div class="pbody" style="display:flex;flex-direction:column;gap:9px">' +
      '<button class="btn primary" data-a="close">Return to the march</button><button class="btn" data-a="squad">The warband</button><button class="btn" data-a="help">How to play</button>' +
      '<button class="btn" data-a="sound">Sound: ' + (A.on ? 'on' : 'off') + '</button>' +
      '<div class="vols">' + [['master', 'Volume'], ['sfx', 'Effects'], ['amb', 'Ambience'], ['music', 'Music']].map(function (v) { return '<label><span>' + v[1] + '</span><input type="range" min="0" max="100" step="1" data-vol="' + v[0] + '" value="' + Math.round(A.vols[v[0]] * 100) + '"><b>' + Math.round(A.vols[v[0]] * 100) + '</b></label>'; }).join('') + '</div>' +
      '<button class="btn" data-a="full">Toggle fullscreen</button><button class="btn danger" data-a="quit">' + (this.quitArmed ? 'Really abandon this march?' : 'Abandon the march') + '</button>' +
      '<p class="dim" style="font-size:12px;text-align:center;margin-top:4px">Progress is saved at every stop.</p></div></div>';
    const sl = this.el.modal.querySelectorAll('input[data-vol]');
    for (let i = 0; i < sl.length; i++) {
      sl[i].oninput = function () { A.init(); A.setVol(this.getAttribute('data-vol'), this.value / 100); this.nextSibling.textContent = this.value; };
      sl[i].onchange = function () { A.play(this.getAttribute('data-vol') === 'music' ? 'arrive' : 'coin', 0, this.getAttribute('data-vol') === 'music' ? { bus: 'music' } : this.getAttribute('data-vol') === 'amb' ? { bus: 'amb' } : undefined); };   // a sound to judge the level by
    }
    this.mhandlers = {
      close: function () { self.quitArmed = false; self.closeModal(); },
      squad: function () { self.quitArmed = false; self.sq.tab = 'units'; self.renderSquad(); },
      help: function () { self.quitArmed = false; self.openHelp(); },
      sound: function () { A.init(); A.setOn(!A.on); self.cache = {}; self.openPause(); },
      full: function () { self.fullscreen(); },
      quit: function () {
        if (!self.quitArmed) { self.quitArmed = true; self.openPause(); return; }
        self.quitArmed = false; G.clearSave(); self.closeModal(true); g.state = 'menu'; self.showMenu();
      },
    };
  };
  P.openHelp = function () {
    const self = this;
    this.openModal();
    this.el.modal.innerHTML = '<div class="panel"><div class="phead"><h2>How to March</h2><div class="sub"></div></div><div class="pbody"><div class="help">' +
      '<h3>The march</h3><p>Your warband marches north on its own and never turns back. When enemies reach the field the column halts and fights, and moves on once the last of them is down. They come from ahead and from both flanks, unannounced, and where they wait is different on every march; reinforcements can arrive in the middle of a battle. Each stage ends where its guardian - or the lord of the land - makes a stand. Beyond lies a stop.</p>' +
      '<h3>The satchel (right)</h3><p>Items turn a fight or patch the company up, and <b>any of them can be used at any time on the march</b>, in a fight or out of one. Their colour says what they are for: <span style="color:#e8744a">offensive</span> (damage, haste, stuns, fire), <span style="color:#5aa8e8">defensive</span> (heals, shields, mending, cures), <span style="color:#b98cf0">summons</span> (hounds, a sellsword) and <span style="color:#d8c070">other</span>. Click an item or press its number. Items are never found on the road: apothecaries, merchants and forges sell them.</p>' +
      '<h3>Formation (left)</h3><p>Whenever the field is clear - on the march or at a stop - pick a formation, or simply drag a soldier to a new post (the game pauses while you hold one). Edit posts does the same with taps. When enemies reach the field - or the land itself strikes at you - the ranks are locked until the last of them is down; after every fight the road stays quiet for a few seconds.</p>' +
      '<h3>Wounds</h3><p>Health returns between battles, but every wound leaves a scar: part of the damage is lost from maximum health until mended. A soldier struck down gets back up after the battle - badly scarred and injured. A soldier struck down while gravely scarred (40% or more, red mark) dies for good.</p>' +
      '<h3>Mending</h3><p>Scars and afflictions are mended at Healers (for gold), Campsites (rest), the Sanctuary after each lord, or with Bandages, a Surgeon\'s Kit and Elixirs from your satchel.</p>' +
      '<h3>Roads</h3><p>After each stop you choose a road. Perilous roads bring more enemies and a champion, but pay more gold and a choice of spoils. Quiet roads are safer and poorer. What you risk early is what carries you far: the enemy grows stronger with every stage, whether you do or not.</p>' +
      '<h3>Growing</h3><p>Soldiers do not level up: the company grows by who you hire, what the Forge tempers, the relics you carry and the blessings you earn. Your banner holds only so many: <b>renown</b> - earned by slaying champions (1), stage guardians (2) and lords (4) - raises squad capacity, slowly and only up to 15; each new place costs more than the last. Beyond that only rare relics, pacts and chance meetings add to it (30 at the very most). Hire at Mustering Posts, temper arms at the Forge, collect relics. Cursed relics, pacts and investments hurt now and pay later.</p>' +
      '<h3>Know your enemy</h3><p>Point at any soldier or enemy on the field (or tap it) to see everything about it: health, damage, abilities, traits and what ails it.</p>' +
      '<h3>Damage meter (right)</h3><p>The Battle and March tabs beside Dispatches rank your soldiers by total damage dealt - in the current fight, or over the whole march - split into attacks, abilities, burn and poison, summons and other, with healing done and damage taken underneath. Point at a row for exact totals.</p>' +
      '<h3>Controls</h3><p>1-9, 0: use the satchel item with that number &middot; E: edit posts &middot; Space: pause &middot; F: speed &middot; Tab: warband &middot; D: damage meter &middot; M: mute &middot; Esc: menu. Everything can also be clicked or tapped.</p>' +
      '</div></div><div class="pfoot"><span class="sp"></span><button class="btn primary" data-a="close">Understood</button></div></div>';
    this.mhandlers = { close: function () { self.closeModal(); } };
  };

  // ------------------------------------------------------------------ title, warbands, game over
  P.showMenu = function () {
    const self = this, g = this.g;
    this.hideOverlay(); this.exitForm(true); this.showTip(null);
    this.el.left.classList.add('hidden'); this.el.right.classList.add('hidden');
    const save = G.loadSave(), best = G.loadBest();
    let h = '<div class="title"><h1>NO ROAD BACK</h1><p>March north. Fall as far from home as you can.</p></div><div class="mbtns">';
    if (save) h += '<button class="btn primary" data-a="cont">Continue the march<br><small style="font-weight:500;opacity:.85">Stage ' + (save.run.legsDone + 1) + ' &middot; ' + (save.run.dist / CFG.LEAGUE).toFixed(1) + ' leagues &middot; ' + save.roster.length + ' soldiers</small></button>';
    h += '<button class="btn' + (save ? '' : ' primary') + '" data-a="new">New march</button><button class="btn" data-a="help">How to play</button><button class="btn" data-a="full">Fullscreen</button></div>';
    h += '<div class="best">' + (best ? 'Farthest march: ' + best.leagues + ' leagues &middot; ' + best.legs + ' stages &middot; ' + best.biome : 'No march has been recorded yet.') + '</div>';
    this.el.menu.innerHTML = h;
    this.el.menu.classList.remove('hidden');
    this.handlers = {
      cont: function () { const s = G.loadSave(); if (s) { try { g.restore(s); } catch (e) { G.clearSave(); g.state = 'menu'; self.showMenu(); self.toast('The save could not be read.', 'bad'); } } },
      new: function () { self.showWarbands(); },
      help: function () { self.openHelp(); },
      full: function () { self.fullscreen(); },
    };
  };
  P.renownText = function () {
    const g = this.g;
    return g.renownMaxed() ? 'Renown can raise capacity no further' : 'Renown ' + (g.run.renown || 0) + ' / ' + g.renownNeed() + ' to +1 capacity';
  };
  P.showWarbands = function () {
    const self = this;
    const seed = this.seed || ((Date.now() ^ (Math.random() * 0x7fffffff)) & 0x7fffffff) || 1;
    const list = G.Game.rollCompanies(seed);
    let h = '<div class="panel wide"><div class="phead"><h2>Choose your company</h2><div class="sub">Three bands answer the call. Each is worth the same: what is not spent on soldiers comes as gold.</div></div><div class="pbody"><div class="row">';
    list.forEach(function (w, i) {
      const cnt = {};
      let worth = 0;
      for (const id of w.units) { cnt[id] = (cnt[id] || 0) + 1; worth += G.UNITS[id].cost; }
      const us = Object.keys(cnt).map(function (id) { const d = G.UNITS[id]; return '<div class="curow">' + ic(d) + (cnt[id] > 1 ? cnt[id] + ' x ' : '') + d.name + ' <span class="dim">&middot; ' + d.role + '</span><div class="dim" style="margin:1px 0 5px 16px;font-size:11.5px">' + (d.adesc || d.desc) + '</div></div>'; }).join('');
      h += '<div class="card click wb" data-a="wb" data-i="' + i + '"><h3>' + w.name + '</h3><div class="units" style="margin-top:6px">' + us + '</div><div class="grow"></div>' +
        '<div class="stat">' + w.units.length + ' soldiers worth ' + worth + ' &middot; ' + coin(w.gold) + ' gold</div></div>';
    });
    h += '</div></div><div class="pfoot"><button class="btn" data-a="back">Back</button><span class="sp"></span></div></div>';
    this.el.menu.innerHTML = h;
    this.handlers = {
      wb: function (i) { self.seed = seed; self.startRun(list[i]); },
      back: function () { self.showMenu(); },
    };
  };
  P.startRun = function (wb) {
    G.clearSave();
    this.g.newRun(this.seed || undefined, wb);
    this.seed = 0;
    A.play('begin', 0);
  };
  P.showOver = function (sum) {
    const self = this;
    G.clearSave();
    const prev = G.loadBest(), isBest = G.saveBest(sum);
    A.play('over', 0);
    this.closeModal(true); this.exitForm(true);
    setTimeout(function () {
      if (self.g.state !== 'over') return;
      const mins = Math.max(1, Math.round(sum.time / 60));
      const ep = sum.legs < 5 ? 'The road took them before the songs could begin.' : sum.legs < 15 ? 'They marched farther than most. The road remembers them.' : sum.legs < 25 ? 'Bards will sing of this warband for a generation.' : 'A legend that will outlive kingdoms.';
      const st = function (v, l) { return '<div><b>' + v + '</b><span>' + l + '</span></div>'; };
      const h = '<div class="phead"><h2>The March Ends</h2><div class="sub">' + sum.biome + (sum.cycle ? ' - cycle ' + (sum.cycle + 1) : '') + '</div></div><div class="pbody"><p class="story">' + ep + '</p><div class="stats">' +
        st(sum.leagues, 'Leagues marched') + st(sum.legs, 'Stages cleared') + st(sum.bosses, 'Lords slain') + st(mins + ' min', 'On the road') +
        st(sum.kills, 'Enemies slain') + st(sum.champs || 0, 'Champions slain') + st(sum.recruited, 'Soldiers enlisted') + st(sum.lost, 'Soldiers buried') + '</div>' +
        '<p class="' + (isBest ? 'g' : 'dim') + '">' + (isBest ? 'A new record - your farthest march yet.' : prev ? 'Your farthest march: ' + prev.leagues + ' leagues.' : '') + '</p></div>' +
        '<div class="pfoot"><span class="sp"></span><button class="btn" data-a="menu">Title</button><button class="btn primary" data-a="again">March again</button></div>';
      self.render('over', h, {
        menu: function () { self.g.state = 'menu'; self.showMenu(); },
        again: function () { self.g.state = 'menu'; self.showMenu(); self.showWarbands(); },
      }, 'narrow');
    }, 1600);
  };
})(typeof window !== 'undefined' ? window : globalThis);
