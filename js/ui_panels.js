// NO ROAD BACK - DOM user interface, part 2: stops, the fork in the road, the squad screen, pause/help, title and game over.
// Stops are drawn over the field only: both sidebars (formation, satchel) stay in reach while the squad is halted.
(function (root) {
  'use strict';
  const G = root.G, CFG = G.CFG, BAL = G.BAL, A = G.Audio, H = G.uih;
  const P = G.UI.prototype;
  const TC = H.TC, pct = H.pct, coin = H.coin, dot = H.dot, ic = H.ic, kv = H.kv, hpBar = H.hpBar, unitName = H.unitName, woes = H.woes, defStats = H.defStats;
  const KIND = { boon: 'Relic', order: 'Relic', invest: 'Investment', pact: 'Pact' };
  const I = function (k) { return G.icon(k); };

  // ------------------------------------------------------------------ overlay plumbing
  P.render = function (key, html, handlers, cls) {
    const ov = this.el.overlay;
    const old = ov.querySelector('.pbody'), keep = old && this.panelKey === key ? old.scrollTop : 0;
    if (this.panelKey !== key) A.play('ui_open', 0.2);
    ov.innerHTML = '<div class="panel ' + (cls || '') + '">' + html + '</div>';
    const self = this;
    this.handlers = Object.assign({
      squad: function () { self.openSquad('units'); },
    }, handlers || {});
    this.panelKey = key;
    ov.classList.remove('hidden', 'stop', 'ghost');
    const nb = ov.querySelector('.pbody');
    if (nb && keep) nb.scrollTop = keep;
  };
  P.hideOverlay = function () { this.el.overlay.classList.add('hidden'); this.el.overlay.innerHTML = ''; this.panelKey = ''; };
  P.did = function (res, snd) {
    if (res === true) { A.play(snd || 'ui_buy', 0); this.g.save(); return true; }
    const msg = { gold: 'Not enough gold.', full: 'Squad full.', sold: 'Already taken.', max: 'At the maximum.', none: 'Nothing to mend.',
      used: 'Already rested.', bag: 'Backpack full.', one: 'One per visit.' }[res];
    if (msg) this.toast(msg, 'bad');
    A.play('deny', 0);
    return false;
  };
  P.leave = function () {
    if (this.g.state !== 'poi') return;
    const r = this.g.closePanel();
    if (r === 'fight') { this.hideOverlay(); A.play('warn', 0); }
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
    if (!u) return '<p class="dim">No one left.</p>';
    const g = this.g, d = u.def, sq = this.sq;
    let h = '<h3>' + ic(d, 34) + u.name + ' <span class="dim">the ' + d.name + '</span></h3>' +
      '<div class="sec" style="color:' + TC(d.tier) + ';margin:4px 0 8px">' + G.TIERS[d.tier].name + ' &middot; ' + G.ROLE_NAMES[d.role] + (u.forge ? ' &middot; tempered ' + u.forge + 'x' : '') + '</div>' + hpBar(u) +
      '<div class="kv">' + kv('heart', (u.down ? 0 : Math.min(Math.round(u.maxHp), Math.ceil(u.hp))) + '/' + Math.round(u.maxHp), 'Health') + kv('swords', Math.round(u.dmg) + (d.dtype === 'magic' ? ' magic' : ''), 'Attack damage') +
      kv('hourglass', (d.cd / (u.asMul || 1)).toFixed(2) + 's', 'Attack every') + (H.usesSpell(d) ? kv('spark', pct(u.ap), 'Spell power') : '') + kv('shield', Math.round(u.armor), 'Armor') +
      (u.range > 60 ? kv('arrow', Math.round(u.range), 'Range') : kv('dagger', 'melee', 'Reach')) + kv('boot', Math.round(u.speed), 'Speed') + '</div>';
    const ab = H.abilityLines(u, false, true), tr = H.traits(u);
    if (ab || tr.length) {
      h += '<div class="sec">Abilities</div><div class="traits">' + ab;
      for (const t of tr) h += H.traitLine(t);
      h += '</div>';
    }
    h += '<div class="sec">Condition</div>';
    const pills = [];
    if (u.down) pills.push('<span class="pill bad">Down: rises after the battle</span>');
    if (u.scar > 0.005) pills.push('<span class="pill bad">' + G.icon('drop', 'ii') + '-' + pct(u.scar) + '</span>');
    if (u.scar >= CFG.DOWN_SCAR) pills.push('<span class="pill bad">' + G.icon('skull', 'ii') + 'Grave: dies if struck down</span>');
    for (const a of u.affl) pills.push('<span class="pill bad">' + G.AFFLICTIONS[a].name + ': ' + H.statIcons(G.AFFLICTIONS[a].desc) + '</span>');
    if (u.forge > 0) pills.push('<span class="pill gold">Tempered ' + u.forge + 'x</span>');
    if (u.temp) pills.push('<span class="pill good">Sellsword: leaves at the next stop</span>');
    if (!pills.length) pills.push('<span class="pill good">Hale</span>');
    h += pills.join('');
    h += '<p class="dim" style="font-size:12.5px;margin-top:6px">' + G.icon('skull', 'ii') + (u.kills || 0) + '</p>';
    if (atStop && g.headcount() > 1 && !u.temp) h += '<div class="sec">Sell</div><button class="btn small danger" data-a="dismiss">' + (sq.confirm === u ? 'Sure? Sell ' + u.name : 'Sell (+' + g.sellPrice(u) + ' gold)') + '</button>';
    return h;
  };
  P.renderSquad = function () {
    const g = this.g, run = g.run, sq = this.sq, self = this, atStop = g.state === 'poi';
    if (!sq.sel || run.roster.indexOf(sq.sel) < 0) sq.sel = run.roster[0] || null;
    // the tabs as pictures, their names on hover: soldiers, relics, the fallen
    const tabs = [['units', 'person', 'Soldiers', g.headcount() + '/' + g.cap], ['relics', 'relic', 'Relics', run.relics.length], ['fallen', 'skull', 'Fallen', run.fallen.length]];
    let h = '<div class="panel wide"><div class="phead"><h2>Warband</h2><div class="sub">' + (atStop ? 'Halted: soldiers can be sold.' : 'Paused.') + '</div><div class="purse">' + coin(run.gold) + '</div></div><div class="pbody"><div class="tabs" style="margin-bottom:12px">';
    for (const t of tabs) h += '<button class="tab' + (sq.tab === t[0] ? ' on' : '') + '" data-a="tab" data-k="' + t[0] + '" title="' + t[2] + '">' + G.icon(t[1]) + '<b>' + t[3] + '</b></button>';
    h += '</div>';
    if (sq.tab === 'units') {
      h += '<div class="squad"><div class="ugrid">';
      run.roster.forEach(function (u, i) {
        const d = u.def, f = [];
        if (u.down) f.push('<span class="bad">down</span>');
        if (u.scar >= CFG.DOWN_SCAR) f.push('<span class="bad">' + G.icon('skull', 'ii') + 'grave</span>'); else if (u.scar > 0.005) f.push('<span class="bad">' + G.icon('drop', 'ii') + pct(u.scar) + '</span>');
        if (u.affl.length) f.push('<span class="bad">afflicted</span>');
        if (u.temp) f.push('<span class="good">sellsword</span>');
        h += '<div class="ucard' + (u === sq.sel ? ' sel' : '') + '" data-a="sel" data-i="' + i + '"><div class="t">' + ic(d, 24) + u.name + '</div><div class="s" style="color:' + TC(d.tier) + '">' + d.name + '</div>' + hpBar(u) + '<div class="f">' + (f.join('') || '&nbsp;') + '</div></div>';
      });
      h += '</div><div class="udetail">' + this.unitDetail(sq.sel, atStop) + '</div></div>';
    } else if (sq.tab === 'relics') {
      if (!run.relics.length) h += '<p class="dim">None yet. Lords, champions, shrines and perilous roads give them.</p>';
      h += '<div class="rel">';
      for (const r of run.relics) {
        const d = G.RELICS[r.id];
        let t = '';
        if (d.timer > 0) t = r.c >= d.timer ? '<div class="stat good">Fulfilled</div>' : '<div class="stat bad">Pays in ' + (d.timer - r.c) + ' stop' + (d.timer - r.c > 1 ? 's' : '') + '</div>';
        else if (d.grows) t = '<div class="stat good">Now: ' + G.relicLive(r, run).now + '</div>';
        h += '<div class="card"><div class="tag" style="color:' + (d.kind === 'boon' || d.kind === 'order' ? TC(5) : d.kind === 'invest' ? TC(2) : '#ff8a70') + '">' + KIND[d.kind] + '</div><h3 class="ih">' + (G.ItemArt ? G.ItemArt.relicImg(r.id, 40) : '') + '<span>' + d.name + '</span></h3><div class="desc">' + d.desc + '</div>' + t + '</div>';
      }
      h += '</div>';
      const b = run.bless;
      if (b && (b.dmg || b.hp || b.as || b.acd)) h += '<div class="sec">Blessings</div><p>All ' + H.statIcons((b.dmg ? '+' + pct(b.dmg) + ' attack damage &nbsp; ' : '') + (b.hp ? '+' + pct(b.hp) + ' max health &nbsp; ' : '') + (b.as ? '+' + pct(b.as) + ' attack speed &nbsp; ' : '') + (b.acd ? '-' + pct(-b.acd) + ' ability cooldowns' : '')) + '</p>';
      h += this.statusHTML();
    } else {
      if (!run.fallen.length) h += '<p class="dim">No one has fallen. Yet.</p>';
      h += '<div class="list">';
      for (const f of run.fallen.slice().reverse()) { const d = G.UNITS[f.type]; h += '<div class="li"><span class="nm">' + ic(d) + f.name + ' <span class="dim">the ' + (d ? d.name : f.type) + '</span></span><span class="mid">Fell on road ' + (f.leg + 1) + '</span></div>'; }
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
    this.el.modal.innerHTML = '<div class="panel narrow" style="width:420px"><div class="phead"><h2>Halt</h2></div><div class="pbody"><div class="mstack">' +
      '<button class="btn primary" data-a="close">Resume</button><button class="btn" data-a="squad">Warband</button><button class="btn" data-a="help">How to play</button>' +
      '<button class="btn" data-a="sound">Sound: ' + (A.on ? 'on' : 'off') + '</button>' +
      '<div class="vols">' + [['master', 'Volume'], ['sfx', 'Effects'], ['amb', 'Ambience'], ['music', 'Music']].map(function (v) { return '<label><span>' + v[1] + '</span><input type="range" min="0" max="100" step="1" data-vol="' + v[0] + '" value="' + Math.round(A.vols[v[0]] * 100) + '"><b>' + Math.round(A.vols[v[0]] * 100) + '</b></label>'; }).join('') + '</div>' +
      '<button class="btn" data-a="full">Fullscreen</button>' + (DEV ? '<button class="btn" data-a="dev">Dev menu</button>' : '') + '<button class="btn danger" data-a="quit">' + (this.quitArmed ? 'Confirm: abandon' : 'Abandon march') + '</button>' +
      '<p class="dim" style="font-size:12px;text-align:center;margin-top:2px">Saved at every stop.</p></div></div></div>';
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
      dev: function () { self.quitArmed = false; self.openDev(); },
      quit: function () {
        if (!self.quitArmed) { self.quitArmed = true; self.openPause(); return; }
        self.quitArmed = false; G.clearSave(); self.closeModal(true); g.state = 'menu'; self.showMenu();
      },
    };
  };
  // The dev menu: the pages that show what the game is made of. They open in a new tab, so a march under way is not lost.
  // (The single-file build has no such pages beside it, so it has no dev menu.)
  const DEV = typeof document !== 'undefined' && !!document.querySelector('script[src*="ui_panels"]');
  const DEV_PAGES = [['compendium.html', 'Compendium', 'Every unit, land, item, relic and stop.'],
    ['sounds.html', 'Sounds and music', 'Every sound, track and ambience.'],
    ['portraits.html', 'Portraits', 'Every soldier and enemy.'],
    ['items.html', 'Item and relic pictures', 'Every item and relic.'],
    ['effects.html', 'Effects', 'Combat and item effects.'],
    ['sites.html', 'Sites', 'Where roads end.']];
  // which lands the next march crosses: the usual random mix, only the first seven, or only the seven newer ones
  const LANDS_KEY = 'noroadback_devlands', LANDS_OPTS = [['', 'Default', 'random mix'], ['old', 'Original', 'first seven'], ['new', 'New', 'newer seven']];
  G.devLands = function () { if (!DEV) return null; try { const v = localStorage.getItem(LANDS_KEY); return v === 'old' || v === 'new' ? v : null; } catch (e) { return null; } };
  P.openDev = function () {
    const self = this, g = this.g, inRun = !!g.run && g.state !== 'menu' && g.state !== 'over';
    this.openModal();
    this.el.modal.innerHTML = '<div class="panel narrow" style="width:460px"><div class="phead"><h2>Dev menu</h2><div class="sub">Opens in a new tab.</div></div><div class="pbody"><div class="mstack">' +
      DEV_PAGES.map(function (p, i) { return '<button class="btn' + (i ? '' : ' primary') + '" data-a="page" data-i="' + i + '">' + p[1] + '<small>' + p[2] + '</small></button>'; }).join('') +
      '</div><div class="sec" style="margin-top:16px">Lands, next march</div><div style="display:flex;gap:7px">' +
      LANDS_OPTS.map(function (o, i) { return '<button class="btn' + ((G.devLands() || '') === o[0] ? ' primary' : '') + '" style="flex:1" data-a="lands" data-i="' + i + '">' + o[1] + '<small>' + o[2] + '</small></button>'; }).join('') +
      '</div><p class="dim" style="font-size:12px;margin-top:7px">A march under way keeps its lands.</p>' +
      '</div><div class="pfoot"><span class="sp"></span><button class="btn" data-a="close">Back</button></div></div>';
    this.mhandlers = {
      lands: function (i) { const o = LANDS_OPTS[i]; try { if (o && o[0]) localStorage.setItem(LANDS_KEY, o[0]); else localStorage.removeItem(LANDS_KEY); } catch (e) { /* no storage: stays on default */ } self.openDev(); },
      page: function (i) { const p = DEV_PAGES[i]; if (p) window.open(p[0], '_blank'); },
      close: function () { if (inRun) self.openPause(); else self.closeModal(); },
    };
  };
  P.openHelp = function () {
    const self = this;
    this.openModal();
    const sect = function (icon, title, lines) { return '<h3>' + I(icon) + title + '</h3><ul>' + lines.map(function (l) { return '<li>' + l + '</li>'; }).join('') + '</ul>'; };
    // the pictures a card uses for its figures, with what each means (its key)
    const ii = function (k) { return G.icon(k, 'ii'); };
    const key = [['heart', 'health'], ['hourglass', 'attack every'], ['arrow', 'range'], ['dagger', 'melee'], ['shield', 'armor'], ['boot', 'speed'], ['skull', 'kills']].map(function (p) { return ii(p[0]) + p[1]; }).join(' &middot; ');
    this.el.modal.innerHTML = '<div class="panel"><div class="phead"><h2>How to Play</h2></div><div class="pbody"><div class="help">' +
      sect('arrow', 'The march', ['The column marches north on its own, and <b>halts to fight</b>.', 'Foes come from ahead and both flanks, unannounced.', 'Each road ends at a guardian or a lord. Then a stop.', 'Foes grow stronger every road, whether you do or not.']) +
      sect('flask', 'Backpack', ['<b>Any item, any time</b>: click it, or drag it onto the field or the squad.', 'Drag a healing item onto a soldier or its portrait to treat that one.', 'Edge: <span style="color:var(--road)">green</span> lasts to the next stop, <span style="color:var(--now)">blue</span> works at once.', 'Glowing: in effect. Dim: not now. Up to 5 per pocket.', 'Sold at stops only, never found.']) +
      sect('person', 'Posts', ['Out of battle, drag a soldier to a post. Drop on a soldier to swap.', 'In battle the ranks are locked.']) +
      sect('heart', 'Wounds', ['Health returns after a battle. ' + ii('drop') + '<b>Scars</b> cut max health until mended.', 'Struck down: rises after the battle, badly scarred.', 'Struck down at 60% scars (red edge): <b>dies</b>.', 'Mend at healers, camps and sanctuaries, or with items.']) +
      sect('coin', 'Stops', ['Wares and recruits hang at the sides; roads are the signs.', 'Click once to look, again to buy, hire or go.', 'Dots on a sign: danger. More danger, more gold.', 'Sell a soldier from its card.']) +
      sect('star', 'Growing', ['No levels: hire, temper at forges, gather relics.', '<b>Renown</b> adds squad places, up to 15: champion 1, guardian 2, lord 4.', 'Rare relics and pacts go beyond, up to 24.', 'Pacts and investments: pay now, gain later.']) +
      sect('swords', 'Boosts', [ii('swords') + '<b>Attack damage</b>: attacks and weapon abilities.', ii('spark') + '<b>Spell power</b>: spells and heals. Plain <b>damage</b>: everything.', ii('bolt') + '<b>Attack speed</b>: attacks only, not abilities.', 'Crits and life steal: never spells. Ranged hits steal half.', 'Cards tag each ability ' + ii('swords') + 'or ' + ii('spark') + 'by what it uses.']) +
      sect('scroll', 'Controls', ['<kbd>Space</kbd> pause &middot; <kbd>F</kbd> speed &middot; <kbd>Tab</kbd> warband', '<kbd>D</kbd> damage &middot; <kbd>M</kbd> mute &middot; <kbd>Esc</kbd> menu', 'Click any unit to see all about it.', 'Its card: ' + key + '.']) +
      '</div></div><div class="pfoot"><span class="sp"></span><button class="btn primary" data-a="close">Onward</button></div></div>';
    this.mhandlers = { close: function () { self.closeModal(); } };
  };

  // ------------------------------------------------------------------ title, warbands, game over
  P.showMenu = function () {
    const self = this, g = this.g;
    this.hideOverlay(); this.exitForm(true); this.showTip(null);
    this.el.left.classList.add('hidden'); this.el.right.classList.add('hidden');
    const save = G.loadSave(), best = G.loadBest();
    let h = '<div class="title"><h1>NO ROAD BACK</h1><div class="orn">' + I('swords') + '</div><p>March north. Never turn back.</p></div><div class="mbtns">';
    if (save) h += '<button class="btn primary" data-a="cont">Continue<small>Road ' + (save.run.legsDone + 1) + ' &middot; ' + G.icon('person', 'ii') + save.roster.length + '</small></button>';
    h += '<button class="btn' + (save ? '' : ' primary') + '" data-a="new">New march</button><button class="btn" data-a="help">How to play</button>' + (DEV ? '<button class="btn" data-a="dev">Dev menu</button>' : '') + '</div>';
    // full screen: a small button in the corner; the best march: a crown and how far it went
    h += '<button class="btn fsb" data-a="full" title="Fullscreen">' + I('full') + '</button>';
    h += '<div class="best">' + (best ? G.icon('crown', 'ii') + '<b>' + best.leagues + ' leagues</b>' : 'No marches yet.') + '</div>';
    this.el.menu.innerHTML = h;
    this.el.menu.classList.remove('hidden');
    this.handlers = {
      cont: function () { const s = G.loadSave(); if (s) { try { g.restore(s); } catch (e) { G.clearSave(); g.state = 'menu'; self.showMenu(); self.toast('Save unreadable.', 'bad'); } } },
      new: function () { self.showWarbands(); },
      help: function () { self.openHelp(); },
      full: function () { self.fullscreen(); },
      dev: function () { self.openDev(); },
    };
  };
  P.renownText = function () {
    const g = this.g;
    return G.icon('star', 'ii') + (g.renownMaxed() ? 'Renown maxed' : (g.run.renown || 0) + '/' + g.renownNeed() + ' for +1 ' + G.icon('person', 'ii'));
  };
  P.showWarbands = function () {
    const self = this;
    const seed = this.seed || ((Date.now() ^ (Math.random() * 0x7fffffff)) & 0x7fffffff) || 1;
    const list = G.Game.rollCompanies(seed);
    const pic = function (id) { return (G.Portrait && G.Portrait.icon(id, 144)) || (G.Fig ? G.Fig.icon(id, 144) : ''); };
    let h = '<div class="panel wide"><div class="phead"><h2>Choose a Company</h2></div><div class="pbody"><div class="wbs">';
    list.forEach(function (w, i) {
      let us = '';
      for (const id of w.units) us += '<div class="wbu"><img alt="" src="' + pic(id) + '"><b>' + G.UNITS[id].name + '</b></div>';
      h += '<div class="wbx" data-a="wb" data-i="' + i + '"><div class="wb">' + us + '<div class="wbg">' + coin(w.gold) + '</div></div></div>';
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
      const ep = sum.legs < 5 ? 'The road took them early.' : sum.legs < 15 ? 'They marched farther than most.' : sum.legs < 25 ? 'Bards will sing of this warband.' : 'A legend to outlive kingdoms.';
      const st = function (v, l) { return '<div><b>' + v + '</b><span>' + l + '</span></div>'; };
      const h = '<div class="phead"><h2>The March Ends</h2><div class="sub">' + sum.biome + (sum.cycle ? ' &middot; cycle ' + (sum.cycle + 1) : '') + '</div></div><div class="pbody"><p class="story">' + ep + '</p><div class="stats">' +
        st(sum.leagues, 'Leagues') + st(sum.legs, 'Roads') + st(sum.bosses, 'Lords slain') + st(mins + ' min', 'Time') +
        st(sum.kills, 'Kills') + st(sum.champs || 0, 'Champions') + st(sum.recruited, 'Enlisted') + st(sum.lost, 'Buried') + '</div>' +
        '<p class="overrec ' + (isBest ? 'g' : 'dim') + '">' + (isBest ? 'New record!' : prev ? 'Best: ' + prev.leagues + ' leagues' : '') + '</p></div>' +
        '<div class="pfoot"><span class="sp"></span><button class="btn" data-a="menu">Title</button><button class="btn primary" data-a="again">March again</button></div>';
      self.render('over', h, {
        menu: function () { self.g.state = 'menu'; self.showMenu(); },
        again: function () { self.g.state = 'menu'; self.showMenu(); self.showWarbands(); },
      }, 'narrow');
    }, 1600);
  };
})(typeof window !== 'undefined' ? window : globalThis);
