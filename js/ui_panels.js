// NO ROAD BACK - DOM user interface, part 2: stops, the fork in the road, pause/help, title and game over.
// Stops are drawn over the field only: both sidebars (formation, satchel) stay in reach while the squad is halted.
(function (root) {
  'use strict';
  const G = root.G, CFG = G.CFG, BAL = G.BAL, A = G.Audio, H = G.uih;
  const P = G.UI.prototype;
  const TC = H.TC, pct = H.pct, coin = H.coin, dot = H.dot, ic = H.ic, unitName = H.unitName, woes = H.woes, defStats = H.defStats;
  const KIND = { boon: 'Relic', order: 'Relic', invest: 'Vintage', pact: 'Pact' };
  const I = function (k) { return G.icon(k); };

  // ------------------------------------------------------------------ overlay plumbing
  P.render = function (key, html, handlers, cls) {
    const ov = this.el.overlay;
    const old = ov.querySelector('.pbody'), keep = old && this.panelKey === key ? old.scrollTop : 0;
    if (this.panelKey !== key) A.play('ui_open', 0.2);
    ov.innerHTML = '<div class="panel ' + (cls || '') + '">' + html + '</div>';
    const self = this;
    this.handlers = Object.assign({}, handlers || {});
    this.panelKey = key;
    ov.classList.remove('hidden', 'stop', 'ghost');
    const nb = ov.querySelector('.pbody');
    if (nb && keep) nb.scrollTop = keep;
  };
  P.hideOverlay = function () { this.el.overlay.classList.add('hidden'); this.el.overlay.innerHTML = ''; this.panelKey = ''; };
  P.did = function (res, snd) {
    if (res === true) { A.play(snd || 'ui_buy', 0); this.g.save(); return true; }
    const msg = { gold: 'Not enough gold.', full: 'Squad full.', sold: 'Already taken.', max: 'At the maximum.', none: 'Nothing to mend.',
      used: 'Already rested.', bag: 'Backpack full.', slots: 'Summons slots full.' }[res];
    if (msg) this.toast(msg, 'bad');
    A.play('deny', 0);
    return false;
  };
  P.leave = function () {
    if (this.g.state !== 'poi') return;
    const r = this.g.closePanel();
    if (r === 'fight') { this.hideOverlay(); A.play('warn', 0); }
  };
  // An offer still waiting at this stop that could still be taken: the Holy Shrine's mending; a shrine's gift, a pact,
  // an investment with the moneylender; the sanctuary's relic, then the soldier who would join. (Not wares, recruits, relics or wagers, and not
  // a loan: one who cannot invest and would not borrow marches on unasked.)
  P.offerLeft = function () {
    const g = this.g, p = g.state === 'poi' ? g.panels[0] : null;
    if (!p) return false;
    if (p.type === 'healer') return !p.used && G.HOLY.some(function (k) { return g.holyCan(p, k) === true; });
    if (p.type === 'event') return !p.done && G.freeEvent(p.ev) && g.eventInfo(p).choices.some(function (c) { return !c.dis && c.fx !== 'borrow'; });
    if (p.type === 'sanctuary') return !p.taken && !!(p.relics && p.relics.length);
    return false;
  };
  // marching past one: a red word first, and the way back to it
  P.askMarch = function (i) {
    const self = this;
    this.openModal(); A.play('ui_open', 0);
    this.el.modal.innerHTML = '<div class="panel ask"><p class="askq">Offer not yet taken, march anyways?</p>' +
      '<div class="pfoot"><button class="btn primary" data-a="stay">Take an offer</button><button class="btn danger" data-a="march">March anyways</button></div></div>';
    this.mhandlers = {
      stay: function () { self.stopSel = null; self.closeModal(); },
      march: function () { self.closeModal(true); self.takeRoad(i, true); },
    };
  };
  // the chest on a lord's road with every summons slot full: the same red word, and the way back (to dismiss a summons
  // and take one after all). User, 2026-12-20
  P.askGift = function (i) {
    const self = this, g = this.g;
    this.openModal(); A.play('ui_open', 0);
    this.el.modal.innerHTML = '<div class="panel ask"><p class="askq">Offer not yet taken, march anyways?</p>' +
      '<div class="pfoot"><button class="btn primary" data-a="stay">Take an offer</button><button class="btn danger" data-a="march">March anyways</button></div></div>';
    this.mhandlers = {
      stay: function () { self.stopSel = null; self.closeModal(); },
      march: function () { self.closeModal(true); if (g.leaveGift()) { self.stopSel = null; self.stopView(); self.marchLord(i, 0.1); } },
    };
  };
  P.takeRoad = function (i, sure) {
    const g = this.g, self = this, road = g.roads && g.roads[i];
    if (!road || this.leaving) return;
    if (this.askDebt()) return;                    // a debt due is answered before the column moves
    if (!sure && this.offerLeft()) { this.askMarch(i); return; }
    // a lord's road: first its summons, three to choose from (ui_stop.js stopView), then the column sets out (marchLord)
    // (user, 2026-12-18: a chest comes down where the signs stood, and holds them until it is clicked open)
    const gift = this.giftRoad == null && g.giftDue(road);
    A.play('ui_road', 0);
    // whichever road is taken, the signs are drawn back up first (user, 2026-12-18)
    this.signsUp(function () {
      if (g.state !== 'poi' || !g.roads || g.roads[i] !== road) return;
      if (gift) { self.giftRoad = i; self.giftOpen = self.giftOpening = false; g.giftOffer(); g.save(); self.stopSel = null; self.stopAnnounce = true; self.stopView(); self.chestDrop(); return; }
      if (road.fresh) {
        self.leaving = true; self.el.fade.classList.add('on');
        setTimeout(function () { g.depart(i); self.el.fade.classList.remove('on'); self.leaving = false; }, 480);
      } else g.depart(i);
    });
  };

  // the column sets out on a lord's road once its summons is taken (wait: seconds, for the token to reach its slot)
  P.marchLord = function (i, wait) {
    const g = this.g, self = this;
    this.leaving = true;
    this.liftUp('.sroads .fb.chest', Math.max(0, (wait || 0) - 0.34));      // the chest is drawn up as the column sets out
    setTimeout(function () { self.leaving = false; self.giftRoad = null; self.giftOpen = false; if (g.state === 'poi' && g.roads && g.roads[i]) { A.play('ui_road', 0); g.depart(i); } }, (wait || 0) * 1000);
  };

  // ------------------------------------------------------------------ modal: squad / pause / help
  P.openModal = function () { if (!this.modalOpen) { this.modalOpen = true; this.wasPaused = this.paused; this.paused = true; } this.showTip(null); this.el.modal.classList.remove('hidden'); };
  P.closeModal = function (quiet) {
    if (!this.modalOpen) return;
    this.modalOpen = false; this.paused = !!this.wasPaused && this.g.state === 'march';
    this.el.modal.classList.add('hidden'); this.el.modal.innerHTML = '';
    if (!quiet) this.refreshOverlay();
  };
  P.openPause = function () {
    const g = this.g, self = this;
    if (!g.run || g.state === 'menu' || g.state === 'over') return;
    this.openModal();
    this.el.modal.innerHTML = '<div class="panel narrow halt"><div class="phead"><h2>Halt</h2></div><div class="pbody"><div class="mstack">' +
      '<button class="btn primary" data-a="close">Resume</button>' +
      '<div class="mrow"><button class="btn" data-a="sound">Sound: ' + (A.on ? 'on' : 'off') + '</button><button class="btn" data-a="defvol">Default volume</button></div>' +
      '<div class="vols">' + [['master', 'Volume'], ['sfx', 'Effects'], ['amb', 'Ambience'], ['music', 'Music']].map(function (v) { return '<label><span>' + v[1] + '</span><input type="range" min="0" max="100" step="1" data-vol="' + v[0] + '" value="' + Math.round(A.vols[v[0]] * 100) + '"><b>' + Math.round(A.vols[v[0]] * 100) + '</b></label>'; }).join('') + '</div>' +
      '<button class="btn" data-a="codex">Compendium</button><button class="btn" data-a="full">Fullscreen</button>' + (DEV ? '<button class="btn" data-a="dev">Dev menu</button>' : '') + '<button class="btn danger" data-a="quit">' + (this.quitArmed ? 'Confirm: abandon' : 'Abandon march') + '</button>' +
      '<p class="dim" style="font-size:12px;text-align:center;margin-top:2px">Saved at every stop.</p></div></div></div>';
    const sl = this.el.modal.querySelectorAll('input[data-vol]');
    for (let i = 0; i < sl.length; i++) {
      sl[i].oninput = function () { A.init(); A.setVol(this.getAttribute('data-vol'), this.value / 100); this.nextSibling.textContent = this.value; };
      sl[i].onchange = function () { A.play(this.getAttribute('data-vol') === 'music' ? 'arrive' : 'coin', 0, this.getAttribute('data-vol') === 'music' ? { bus: 'music' } : this.getAttribute('data-vol') === 'amb' ? { bus: 'amb' } : undefined); };   // a sound to judge the level by
    }
    this.mhandlers = {
      close: function () { self.quitArmed = false; self.closeModal(); },
      sound: function () { A.init(); A.setOn(!A.on); self.cache = {}; self.openPause(); },
      // every slider back to where a new player finds it
      defvol: function () { A.init(); const D = A.DEFVOLS || { master: 0.5, sfx: 1, amb: 1, music: 1 }; for (const k in D) A.setVol(k, D[k]); self.cache = {}; self.openPause(); A.play('coin', 0); },
      full: function () { self.fullscreen(); },
      codex: function () { self.quitArmed = false; A.play('ui_open', 0); self.openCodex(null, 'halt'); },
      dev: function () { self.quitArmed = false; self.openDev(); },
      quit: function () {
        if (!self.quitArmed) { self.quitArmed = true; self.openPause(); return; }
        self.quitArmed = false; G.clearSave(); self.closeModal(true); g.state = 'menu'; self.showMenu();
      },
    };
  };
  // The dev menu: the pages that show what the game is made of. They open in a new tab, so a march under way is not lost.
  // (The single-file build has no such pages beside it, so it has no dev menu.)
  const DEV = typeof document !== 'undefined' && !!document.querySelector('script[src*="ui_panels"]'); G.DEV = DEV;
  const DEV_PAGES = [['compendium.html', 'Compendium', 'Every unit, land, item, relic and stop.'],
    ['sounds.html', 'Sounds and music', 'Every sound, track and ambience.'],
    ['portraits.html', 'Portraits', 'Every soldier and enemy.'],
    ['items.html', 'Item and relic pictures', 'Every item and relic.'],
    ['effects.html', 'Effects', 'Combat and item effects.'],
    ['sites.html', 'Sites', 'Where roads end.']];
  // which lands the next march crosses: the usual random mix, only the first seven, or only the seven newer ones
  const LANDS_KEY = 'noroadback_devlands', LANDS_OPTS = [['', 'Default', 'random mix'], ['old', 'Original', 'first seven'], ['new', 'New', 'newer seven']];
  G.devLands = function () { if (!DEV) return null; try { const v = localStorage.getItem(LANDS_KEY); return v === 'old' || v === 'new' ? v : null; } catch (e) { return null; } };
  // Back to the start of a road: each time the column sets off, the stop it leaves is kept as it was (the end of the road
  // before), and "Back to road N" puts the march there again, signs up, and saves it. A new march forgets it.
  const BACK_KEY = 'noroadback_devback';
  const devBack = function () { if (!DEV) return null; try { const v = localStorage.getItem(BACK_KEY), o = v ? JSON.parse(v) : null; return o && o.save && o.save.v === G.SAVE_V ? o : null; } catch (e) { return null; } };
  P.devKeep = function () { const g = this.g; if (!DEV || !g.run) return; try { localStorage.setItem(BACK_KEY, JSON.stringify({ road: g.run.legsDone + 1, save: g.serialize() })); } catch (e) { /* storage full or blocked */ } };
  P.devGoBack = function () {
    const k = devBack();
    if (!k) return;
    try { this.g.restore(k.save); } catch (e) { this.toast('Could not go back.', 'bad'); return; }
    this.g.save();
  };
  P.openDev = function () {
    const self = this, g = this.g, inRun = !!g.run && g.state !== 'menu' && g.state !== 'over', back = devBack();
    this.openModal();
    this.el.modal.innerHTML = '<div class="panel narrow" style="width:460px"><div class="phead"><h2>Dev menu</h2><div class="sub">Opens in a new tab.</div></div><div class="pbody"><div class="mstack">' +
      DEV_PAGES.map(function (p, i) { return '<button class="btn' + (i ? '' : ' primary') + '" data-a="page" data-i="' + i + '">' + p[1] + '<small>' + p[2] + '</small></button>'; }).join('') +
      '</div><div class="sec" style="margin-top:16px">Lands, next march</div><div style="display:flex;gap:7px">' +
      LANDS_OPTS.map(function (o, i) { return '<button class="btn' + ((G.devLands() || '') === o[0] ? ' primary' : '') + '" style="flex:1" data-a="lands" data-i="' + i + '">' + o[1] + '<small>' + o[2] + '</small></button>'; }).join('') +
      '</div><p class="dim" style="font-size:12px;margin-top:7px">A march under way keeps its lands.</p>' +
      '<div class="sec" style="margin-top:16px">Roads</div><div class="mstack"><button class="btn" data-a="goback"' + (back ? '>Back to road ' + back.road + '<small>Start it again, from the stop before it.</small>' : ' disabled>Back to a road<small>From road 2 on.</small>') + '</button></div>' +
      '</div><div class="pfoot"><span class="sp"></span><button class="btn" data-a="close">Back</button></div></div>';
    this.mhandlers = {
      lands: function (i) { const o = LANDS_OPTS[i]; try { if (o && o[0]) localStorage.setItem(LANDS_KEY, o[0]); else localStorage.removeItem(LANDS_KEY); } catch (e) { /* no storage: stays on default */ } self.openDev(); },
      page: function (i) { const p = DEV_PAGES[i]; if (p) window.open(p[0], '_blank'); },
      goback: function () { self.devGoBack(); },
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
      sect('flask', 'Backpack', ['<b>Any item, any time</b>: click it, or drag it onto the field or the squad.', 'Drag a healing item onto a soldier or its portrait to treat that one.', 'Glowing: in effect. Dim: not now.', 'One item drops on every road, from a random enemy.']) +
      sect('egg', 'Summons', ['As each lord\'s road begins, take one of three, free.', 'Click a token to see its card. In battle, drag it onto the field to call up its summons.', 'It fights with your relics and boons, and <b>departs when the battle ends</b>.', 'If every soldier falls, the march goes on <b>while a summons stands</b>.', 'One slot at first, a second after the third lord, a third after the sixth.']) +
      sect('person', 'Posts', ['Out of battle, drag a soldier to a post. Drop on a soldier to swap.', 'In battle the ranks are locked.']) +
      sect('heart', 'Wounds', ['Health returns after a battle. ' + ii('drop') + '<b>Scars</b> cut max health until mended.', 'Struck down: rises after the battle, badly scarred.', 'Struck down at 60% scars (red edge): <b>dies</b>.', 'Mend at Holy Shrines and after each lord, or with items.']) +
      sect('coin', 'Stops', ['Wares and recruits hang at the sides; roads are the signs.', 'Click once to look, again to buy, hire or go.', 'Dots on a sign: danger. More danger, more gold.', 'Sell a soldier or a summons from its card.']) +
      sect('star', 'Growing', ['No levels: hire, and gather relics.', 'Every <b>lord</b> slain: +1 squad place, to 12.', 'Pacts and vintages: pay now, gain later.']) +
      sect('swords', 'Boosts', [ii('swords') + '<b>Attack damage</b>: attacks and weapon abilities.', ii('spark') + '<b>Spell power</b>: spells and heals. Plain <b>damage</b>: everything.', ii('bolt') + '<b>Attack speed</b>: attacks only, not abilities.', 'Crits and life steal: never spells. Ranged hits steal half.', 'Cards tag each ability ' + ii('swords') + 'or ' + ii('spark') + 'by what it uses.', 'On a card, <i class="up">green</i> figures are raised by your boosts, <i class="dn">red</i> lowered.']) +
      sect('scroll', 'Controls', ['<kbd>Space</kbd> pause &middot; <kbd>S</kbd> slower &middot; <kbd>F</kbd> faster', '<kbd>Tab</kbd> status &middot; <kbd>D</kbd> metrics &middot; <kbd>M</kbd> mute &middot; <kbd>Esc</kbd> menu', 'Click any unit to see all about it.', 'Its card: ' + key + '.']) +
      '</div></div><div class="pfoot"><span class="sp"></span><button class="btn primary" data-a="close">Onward</button></div></div>';
    this.mhandlers = { close: function () { self.closeModal(); } };
  };

  // ------------------------------------------------------------------ title, warbands, game over
  P.showMenu = function () {
    const self = this, g = this.g;
    this.hideOverlay(); this.exitForm(true); this.showTip(null);
    this.el.left.classList.add('hidden'); this.el.right.classList.add('hidden');
    const save = G.loadSave(), best = G.loadBest();
    // the march (Continue / New march), the Daily Road, then the Leaderboard and the Compendium side by side (user, 2026-12-21)
    const today = G.dailyDate(), dl = G.loadDaily(), dDone = dl && dl.date === today;
    this.daily = null;
    let h = '<div class="title"><h1>NO ROAD BACK</h1><div class="orn"></div></div><div class="mbtns">';
    if (save) h += '<button class="btn primary" data-a="cont">' + (save.run.daily ? 'Continue Daily' : 'Continue') + '<small>Road ' + (save.run.legsDone + 1) + ' &middot; ' + G.icon('person', 'ii') + save.roster.length + '</small></button>';
    h += '<button class="btn' + (save ? '' : ' primary') + '" data-a="new">New march</button>';
    h += '<button class="btn" data-a="daily">Daily Road<small>' + (dDone ? (dl.leagues != null ? 'Marched today &middot; ' + dl.leagues + ' leagues' : 'Under way') : 'One march for all, today') + '</small></button>';
    h += '<div class="mrow"><button class="btn" data-a="boards">Leaderboard</button><button class="btn" data-a="codex">Compendium</button></div>' + (DEV ? '<button class="btn" data-a="dev">Dev menu</button>' : '') + '</div>';
    // full screen: a small button in the corner; the best march: a crown and how far it went
    h += '<button class="btn fsb" data-a="full" title="Fullscreen">' + I('full') + '</button>';
    h += '<div class="best">' + (best ? G.icon('crown', 'ii') + '<b>' + best.leagues + ' leagues</b>' : 'No marches yet.') + '</div>';
    this.el.menu.innerHTML = h;
    this.el.menu.classList.remove('hidden');
    this.handlers = {
      cont: function () { const s = G.loadSave(); if (s) { try { g.restore(s); } catch (e) { G.clearSave(); g.state = 'menu'; self.showMenu(); self.toast('Save unreadable.', 'bad'); } } },
      new: function () { self.showWarbands(); },
      // today's road, once: after that, the button shows how it went and opens the day's board
      daily: function () {
        const d = G.loadDaily();
        if (d && d.date === G.dailyDate()) { A.play('ui_open', 0); self.openBoards('daily'); return; }
        if (G.loadSave()) { self.toast('A march is under way. Finish it first.', 'bad'); return; }
        self.daily = G.dailyDate(); self.seed = G.dailySeed(self.daily); self.showWarbands();
      },
      boards: function () { A.play('ui_open', 0); self.openBoards('all'); },
      codex: function () { A.play('ui_open', 0); self.openCodex(null, 'menu'); },
      full: function () { self.fullscreen(); },
      dev: function () { self.openDev(); },
    };
  };
  P.showWarbands = function () {
    const self = this;
    const seed = this.seed || ((Date.now() ^ (Math.random() * 0x7fffffff)) & 0x7fffffff) || 1;
    const list = G.Game.rollCompanies(seed);
    const pic = function (id) { return (G.Portrait && G.Portrait.icon(id, 144)) || (G.Fig ? G.Fig.icon(id, 144) : ''); };
    let h = '<div class="panel wide"><div class="phead"><h2>Choose a Company</h2>' + (this.daily ? '<div class="sub">The Daily Road &middot; ' + this.daily + '</div>' : '') + '</div><div class="pbody"><div class="wbs">';
    list.forEach(function (w, i) {
      let us = '';
      for (const id of w.units) us += '<div class="wbu" data-tk="type:' + id + '"><img alt="" src="' + pic(id) + '"><b>' + G.UNITS[id].name + '</b></div>';
      h += '<div class="wbx" data-a="wb" data-i="' + i + '"><div class="wb">' + us + '<div class="wbg"><span class="g"><i class="coin"></i>' + w.gold + '</span></div></div></div>';
    });
    h += '</div></div><div class="pfoot"><button class="btn" data-a="back">Back</button><span class="sp"></span><button class="btn fsi" data-a="full" title="Fullscreen">' + I('full') + '</button></div></div>';
    this.el.menu.innerHTML = h;
    this.handlers = {
      // the screen fades to white, the march begins behind it, and it fades back in on the squad (see sim.intro)
      wb: function (i) {
        if (self.starting) return;
        const f = self.el.fade; self.starting = true;
        f.classList.add('white', 'on');
        setTimeout(function () {
          self.seed = seed; self.startRun(list[i]);
          f.classList.add('slow'); f.classList.remove('on');
          setTimeout(function () { f.classList.remove('white', 'slow'); self.starting = false; }, 1100);
        }, 620);
      },
      back: function () { if (self.daily) self.seed = 0; self.showMenu(); },
      full: function () { self.fullscreen(); },
    };
  };
  // the Leaderboard: all-time and today's Daily Road. Until the boards are online it shows only the player's own marks
  P.openBoards = function (tab) {
    const self = this, best = G.loadBest(), dl = G.loadDaily(), today = G.dailyDate();
    tab = tab || 'all';
    const mine = tab === 'all' ? (best ? best.leagues + ' leagues' : 'No marches yet.') : dl && dl.date === today ? (dl.leagues != null ? dl.leagues + ' leagues' : 'Under way') : 'Not marched yet.';
    this.openModal(); this.showTip(null);
    this.el.modal.innerHTML = '<div class="panel narrow boards"><div class="phead"><h2>Leaderboard</h2><div class="sub">' + (tab === 'all' ? 'All time' : 'The Daily Road &middot; ' + today) + '</div></div>' +
      '<div class="cxtabs"><button class="btn small' + (tab === 'all' ? ' on' : '') + '" data-a="tab" data-t="all">All time</button><button class="btn small' + (tab === 'daily' ? ' on' : '') + '" data-a="tab" data-t="daily">Daily Road</button></div>' +
      '<div class="pbody"><div class="bmine">' + G.icon('crown', 'ii') + '<span>Your ' + (tab === 'all' ? 'best' : 'march today') + '</span><b>' + mine + '</b></div><p class="dim bsoon">The boards open soon.</p></div>' +
      '<div class="pfoot"><button class="btn" data-a="back">Back</button></div></div>';
    this.mhandlers = {
      tab: function (i, b) { A.play('ui_pick', 0); self.openBoards(b.dataset.t); },
      back: function () { A.play('ui_pick', 0); self.closeModal(); },
    };
  };
  P.startRun = function (wb) {
    G.clearSave();
    if (DEV) try { localStorage.removeItem(BACK_KEY); } catch (e) { /* no storage */ }      // a new march: nothing to go back to
    this.g.newRun(this.seed || undefined, wb);
    this.seed = 0;
    if (this.daily) { this.g.run.daily = this.daily; G.saveDaily({ date: this.daily, leagues: null }); this.daily = null; }      // the first attempt is the one that counts
    A.play('begin', 0);
  };
  P.showOver = function (sum) {
    const self = this;
    G.clearSave();
    const prev = G.loadBest(), isBest = G.saveBest(sum);
    if (sum.daily) { const d = G.loadDaily(); if (d && d.date === sum.daily) G.saveDaily({ date: sum.daily, leagues: sum.leagues }); }
    A.play('over', 0);
    this.closeModal(true); this.exitForm(true);
    setTimeout(function () {
      if (self.g.state !== 'over') return;
      const mins = Math.max(1, Math.round(sum.time / 60));
      const ep = sum.legs < 5 ? 'The road took them early.' : sum.legs < 15 ? 'They marched farther than most.' : sum.legs < 25 ? 'Bards will sing of this warband.' : 'A legend to outlive kingdoms.';
      const st = function (v, l) { return '<div><b>' + v + '</b><span>' + l + '</span></div>'; }, back = devBack();
      const h = '<div class="phead"><h2>The March Ends</h2><div class="sub">' + sum.biome + (sum.cycle ? ' &middot; cycle ' + (sum.cycle + 1) : '') + '</div></div><div class="pbody"><p class="story">' + ep + '</p><div class="stats">' +
        st(sum.leagues, 'Leagues') + st(sum.legs, 'Roads') + st(sum.bosses, 'Lords slain') + st(mins + ' min', 'Time') +
        st(sum.kills, 'Kills') + st(sum.champs || 0, 'Champions') + st(sum.recruited, 'Enlisted') + st(sum.lost, 'Buried') + '</div>' +
        '<p class="overrec ' + (isBest ? 'g' : 'dim') + '">' + (isBest ? 'New record!' : prev ? 'Best: ' + prev.leagues + ' leagues' : '') + '</p></div>' +
        '<div class="pfoot">' + (back ? '<button class="btn" data-a="goback">Back to road ' + back.road + '</button>' : '') + '<button class="btn" data-a="meters">Metrics</button><span class="sp"></span><button class="btn" data-a="menu">Title</button><button class="btn primary" data-a="again">March again</button></div>';
      self.render('over', h, {
        menu: function () { self.g.state = 'menu'; self.showMenu(); },
        goback: function () { self.devGoBack(); },
        meters: function () { self.openMeters(); },
        again: function () { self.g.state = 'menu'; self.showMenu(); self.showWarbands(); },
      }, 'narrow');
    }, 1600);
  };
})(typeof window !== 'undefined' ? window : globalThis);
