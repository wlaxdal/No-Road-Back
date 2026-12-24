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
  // the lord's chest with every summons slot full, one of its summons clicked (i): one of the three in the slots is sold
  // for it, for half what a soldier of its rarity costs here, and it takes that one's slot; or the chest is left (user,
  // 2026-12-23: before, leave it or go back and dismiss one). The chest itself clicked (i null): only whether to leave it
  P.askSwap = function (i) {
    const self = this, g = this.g, run = g.run, gf = g.giftOffer(), id = i != null ? gf.ids[i] : null, d = id && G.UNITS[id];
    if (gf.done) return;
    this.openModal(); A.play('ui_open', 0);
    let row = '';
    if (d) (run.calls || []).forEach(function (cid, j) {
      const c = G.UNITS[cid]; if (!c) return;
      row += '<button class="swp" data-a="sell" data-i="' + j + '" style="--tc:' + TC(c.tier) + '"><img alt="" src="' + H.face(cid, 56) + '"><b>' + c.name + '</b><span class="g"><i class="coin"></i>+' + g.callValue(cid) + '</span></button>';
    });
    this.el.modal.innerHTML = '<div class="panel ask' + (row ? ' swap' : '') + '"><p class="askq">' + (row ? 'Slots full. Sell one to take ' + d.name + '?' : 'Summons slots full. Leave the chest?') + '</p>' + (row ? '<div class="swapr">' + row + '</div>' : '') +
      '<div class="pfoot"><button class="btn primary" data-a="stay">Back</button><button class="btn danger" data-a="leave">Leave the chest</button></div></div>';
    this.mhandlers = {
      stay: function () { self.stopSel = null; self.closeModal(); },
      leave: function () { self.closeModal(true); if (g.leaveGift()) { g.save(); self.stopSel = null; self.giftEnd(0.05); } },
      sell: function (j, el) {      // the token in slot j sold: its gold into the purse, and the chest's summons into its slot
        const old = (run.calls || [])[j], v = old ? g.callValue(old) : 0, rc = el ? el.getBoundingClientRect() : null;
        const card = self.el.overlay.querySelector('.fb[data-k="gf' + i + '"]'), m = card && (card.querySelector('.ah > :first-child') || card), from = m ? m.getBoundingClientRect() : null;
        self.closeModal(true);
        if (!self.did(g.swapGift(i, j), 'calltoken')) { self.refreshOverlay(); return; }
        A.play('st_coins', 0);
        if (rc) self.coinFly(rc, self.purseEl(), self.coinsFor(v));
        self.stopSel = null; self.callSig = null; self.renderCalls();
        const slot = self.el.sums.querySelectorAll('.cs')[j];
        self.fly(from, slot || self.el.sums, H.face(id, 52), slot && slot.querySelector('img'));      // into the sold one's slot
        self.giftEnd(0.4);      // and the chest goes up, and the stop comes down
        if (g.state === 'poi') self.stopView();
      },
    };
  };
  // the squad has fallen with this land's retry unused (poi.js retry): march again from a place in this land, or let the
  // march end. Asked before the defeat screen, a moment after the fall, over the field as the defeat screen is (the sidebars
  // stay in reach): where it may go back to is lit on the road rail beside the squad - where the land began and every stop
  // reached since - the nearest picked to begin with, any other picked there (user, 2026-12-23). The autopilot always
  // marches again, from the nearest
  P.askRetry = function () {
    const self = this, g = this.g;
    if (this.auto) { g.retry(); return; }
    this.exitForm(true); this.select(null); this.showTip(null);
    A.play('over', 0); this.overSnd = true;
    this.retryPick = g.ckpts.length - 1;
    setTimeout(function () { if (g.fallAsk) self.showRetry(); }, 1000);
  };
  // a place a retry goes back to, by name (inline: as it reads after "Retry from"): the march's start, a lord's stop (by its
  // land) or a stop by its kind
  P.retryName = function (c, inline) {
    if (!c) return '';
    if (c.start) return inline ? 'the start of the march' : 'Start of the march';
    if (c.poi === 'sanctuary' || !c.poi) { const L = G.LORD_STOPS[c.biome], n = L ? L.name : 'The Sanctuary'; return inline ? n.replace(/^The /, 'the ') : n; }
    const D = G.POI[c.poi], n = D ? D.name : 'Stop';
    return inline ? 'the ' + n : n;
  };
  // and its picture: the stop's own, a lord's crown, the start's flag
  P.retryPic = function (c, px) { const ia = G.ItemArt; return !c ? '' : c.start ? G.icon('flag') : c.poi && c.poi !== 'sanctuary' && ia ? ia.poiImg(c.poi, px) : G.icon('crown'); };
  P.showRetry = function () {
    const self = this, g = this.g, i = this.retryPick, c = g.ckpts[i];
    if (!g.fallAsk || !c) return;
    const h = '<p class="askq">Your squad has fallen.</p>' +
      '<p class="rfrom"><i class="rpic">' + this.retryPic(c, 18) + '</i><span>Retry from <b>' + this.retryName(c, true) + '</b></span></p>' +
      '<div class="pfoot"><button class="btn primary" data-a="retry">Retry</button><button class="btn danger" data-a="end">End the march</button></div>' +
      '<p class="asknote">' + (g.ckpts.length > 1 ? 'Or pick another lit stop on the road at left.<br>' : '') + 'One retry in each land.</p>';
    this.render('fall', h, {
      retry: function () { self.retryPick = null; self.hideOverlay(); self.overSnd = false; A.play('begin', 0); g.retry(i); },
      end: function () { self.retryPick = null; self.hideOverlay(); self.overNow = true; g.gameOver(); },
    }, 'ask');
  };
  // a lit stop clicked on the rail (ui_side.js): the retry goes back there
  P.pickRetry = function (i) {
    if (!this.g.fallAsk || this.retryPick == null || i === this.retryPick || !this.g.ckpts[i]) return;
    this.retryPick = i; A.play('ui_pick', 0);
    this.showRetry();
  };
  P.takeRoad = function (i, sure) {
    const g = this.g, self = this, road = g.roads && g.roads[i];
    if (!road || this.leaving) return;
    if (this.askDebt()) return;                    // a debt due is answered before the column moves
    if (!sure && this.offerLeft()) { this.askMarch(i); return; }
    A.play('ui_road', 0);
    // whichever road is taken, the signs are drawn back up first (user, 2026-12-18)
    this.signsUp(function () {
      if (g.state !== 'poi' || !g.roads || g.roads[i] !== road) return;
      if (road.fresh) {
        self.leaving = true; self.el.fade.classList.add('on');
        setTimeout(function () { try { g.depart(i); } finally { self.el.fade.classList.remove('on'); self.leaving = false; } }, 480);      // (never left behind a dark screen)
      } else g.depart(i);
    });
  };

  // ------------------------------------------------------------------ modal: squad / pause / help
  P.openModal = function () { if (this.formEnd) this.formEnd(); if (!this.modalOpen) { this.modalOpen = true; this.wasPaused = this.paused; this.paused = true; } this.showTip(null); this.el.modal.classList.remove('hidden'); };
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
      '<div class="mrow"><button class="btn" data-a="sound">Sound: ' + (A.on ? 'on' : 'off') + ' (M)</button><button class="btn" data-a="defvol">Default volume</button></div>' +
      '<div class="vols">' + [['master', 'Volume'], ['sfx', 'Effects'], ['amb', 'Ambience'], ['music', 'Music']].map(function (v) { return '<label><span>' + v[1] + '</span><input type="range" min="0" max="100" step="1" data-vol="' + v[0] + '" value="' + Math.round(A.vols[v[0]] * 100) + '"><b>' + Math.round(A.vols[v[0]] * 100) + '</b></label>'; }).join('') + '</div>' +
      '<div class="mrow"><button class="btn" data-a="codex">Compendium</button><button class="btn q" data-a="help" title="How the game goes">?</button></div><button class="btn" data-a="full">Fullscreen</button>' + (DEV ? '<button class="btn" data-a="dev">Dev menu</button>' : '') + '<button class="btn danger" data-a="quit">' + (this.quitArmed ? 'Confirm: abandon' : 'Abandon march') + '</button>' +
      (g.state === 'poi' ? '<p class="dim" style="font-size:12px;text-align:center;margin-top:2px">Saved at every stop.</p>' : '<p class="hwarn">Saved only at stops. Leaving the game on the road ends the march.</p>') + '</div></div></div>';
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
      codex: function () { self.quitArmed = false; A.play('ui_open', 0); self.openCodex(null, 'halt', 'cx'); },
      help: function () { self.quitArmed = false; A.play('ui_open', 0); self.openCodex(null, 'halt', 'help'); },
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

  // ------------------------------------------------------------------ title, warbands, game over
  P.showMenu = function () {
    const self = this, g = this.g;
    this.hideOverlay(); this.exitForm(true); this.showTip(null);
    this.el.left.classList.add('hidden'); this.el.right.classList.add('hidden');
    const save = G.loadSave(), best = G.loadBest();
    // the march (Continue / New march), the Daily Road, then the Leaderboard and the Compendium side by side (user, 2026-12-21)
    const today = G.dailyDate(), dl = G.dailyMine(), dDone = !!dl;
    this.daily = null;
    let h = '<div class="title"><h1>NO ROAD BACK</h1><div class="orn"></div><p class="ver">v' + (root.NRB_VER || 'dev') + '</p></div><div class="mbtns">';      // the version (tools/bundle.js; user, 2026-12-23)
    if (save) h += '<button class="btn primary" data-a="cont">' + (save.run.daily ? 'Continue Daily' : 'Continue') + '<small>' + (save.onRoad != null ? 'Left on the road' : 'Road ' + (save.run.legsDone + 1) + ' &middot; ' + G.icon('person', 'ii') + save.roster.length) + '</small></button>';
    h += '<button class="btn' + (save ? '' : ' primary') + '" data-a="new">New march</button>';
    h += '<button class="btn" data-a="daily">Daily Road<small>' + (dDone ? (dl.leagues != null ? dl.leagues + ' leagues &middot; next in <span class="dleft">' + G.dailyLeft() + '</span>' : 'Under way') : 'One march for all &middot; <span class="dleft">' + G.dailyLeft() + '</span> left') + '</small></button>';
    h += '<div class="mrow"><button class="btn" data-a="boards">Leaderboard</button><button class="btn" data-a="codex">Compendium</button><button class="btn q" data-a="help" title="How the game goes">?</button></div>' + (DEV ? '<button class="btn" data-a="dev">Dev menu</button>' : '') + '</div>';
    // full screen: a small button in the corner; the best march: a crown and how far it went
    h += '<button class="btn fsb" data-a="full" title="Fullscreen">' + I('full') + '</button>';
    // the two boards, either side of the buttons: all time on the left, today's Daily Road on the right (user, 2026-12-22)
    h += '<div class="tboard tl"><h3 data-a="boards">All time</h3><div class="tbl"></div></div><div class="tboard tr"><h3 data-a="dboard">Daily Road<span title="' + today + ' (Eastern)"><i class="dleft">' + G.dailyLeft() + '</i> left</span></h3><div class="tbl"></div></div>';
    h += '<div class="best">' + (best ? G.icon('crown', 'ii') + '<b>' + best.leagues + ' leagues</b>' : 'No marches yet.') + '</div>';
    this.el.menu.innerHTML = h;
    this.el.menu.classList.remove('hidden');
    if (this.fillTitleBoards) this.fillTitleBoards();
    // the countdown to the next Daily Road ticks while the title is up; at midnight (Eastern) the title is drawn afresh for the new road
    clearInterval(this.dlTick);
    this.dlTick = setInterval(function () {
      if (self.g.state !== 'menu' || !self.el.menu.querySelector('.dleft')) { clearInterval(self.dlTick); return; }
      if (G.dailyDate() !== today) { if (!self.modalOpen) self.showMenu(); return; }
      const t = G.dailyLeft(); for (const e of self.el.menu.querySelectorAll('.dleft')) e.textContent = t;
    }, 15000);
    this.handlers = {
      cont: function () { const s = G.loadSave(); if (s) { try { g.restore(s); } catch (e) { G.clearSave(); g.state = 'menu'; self.showMenu(); self.toast('Save unreadable.', 'bad'); } } },
      new: function () { self.showWarbands(); },
      // today's road, once: after that, the button shows how it went and opens the day's board
      daily: function () {
        if (G.dailyMine()) { A.play('ui_open', 0); self.openBoards('daily'); return; }
        if (G.loadSave()) { self.toast('A march is under way. Finish it first.', 'bad'); return; }
        self.daily = G.dailyDate(); self.seed = G.dailySeed(self.daily); self.showWarbands();
      },
      boards: function () { A.play('ui_open', 0); self.openBoards('all'); },
      dboard: function () { A.play('ui_open', 0); self.openBoards('daily'); },
      trun: function (i, b) { A.play('ui_open', 0); self.openBoards(b.dataset.t, true); self.openRun(+b.dataset.id, true); },
      codex: function () { A.play('ui_open', 0); self.openCodex(null, 'menu', 'cx'); },
      help: function () { A.play('ui_open', 0); self.openCodex(null, 'menu', 'help'); },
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
          try { self.seed = seed; self.startRun(list[i]); } catch (e) { console.error(e); }      // (never left behind a white screen)
          f.classList.add('slow'); f.classList.remove('on');
          setTimeout(function () { f.classList.remove('white', 'slow'); self.starting = false; }, 1100);
        }, 620);
      },
      back: function () { if (self.daily) self.seed = 0; self.showMenu(); },
      full: function () { self.fullscreen(); },
    };
  };
  P.startRun = function (wb) {
    G.clearSave();
    if (DEV) try { localStorage.removeItem(BACK_KEY); } catch (e) { /* no storage */ }      // a new march: nothing to go back to
    this.g.newRun(this.seed || undefined, wb);
    this.seed = 0;
    if (this.daily) { this.g.run.daily = this.daily; G.saveDaily({ date: this.daily, gen: G.dailyGen(this.daily), leagues: null }); this.daily = null; }      // the first attempt is the one that counts
    A.play('begin', 0);
  };
  P.showOver = function (sum) {
    const self = this;
    G.clearSave();
    const prev = G.loadBest(), isBest = G.saveBest(sum);
    if (G.dailyLive(sum)) { const d = G.loadDaily(); if (d && d.date === sum.daily && (d.gen || 0) === G.dailyGen(sum.daily)) G.saveDaily({ date: sum.daily, gen: d.gen || 0, leagues: sum.leagues }); }
    if (!this.overSnd) A.play('over', 0);      // (heard already as the squad fell, if a retry was offered)
    const wait = this.overNow ? 0 : 1600;      // (no pause after a retry turned down: the fall was a while ago)
    this.overSnd = false; this.overNow = false;
    this.closeModal(true); this.exitForm(true);
    setTimeout(function () {
      if (self.g.state !== 'over') return;
      const mins = Math.max(1, Math.round(sum.time / 60));
      const ep = sum.legs < 5 ? 'The road took them early.' : sum.legs < 15 ? 'They marched farther than most.' : sum.legs < 25 ? 'Bards will sing of this warband.' : 'A legend to outlive kingdoms.';
      const st = function (v, l) { return '<div><b>' + v + '</b><span>' + l + '</span></div>'; }, back = devBack();
      const h = '<div class="phead"><h2>The March Ends</h2><div class="sub">' + sum.biome + (sum.cycle ? ' &middot; cycle ' + (sum.cycle + 1) : '') + '</div></div><div class="pbody"><p class="story">' + ep + '</p><div class="stats">' +
        st(sum.leagues, 'Leagues') + st(sum.legs, 'Roads') + st(sum.bosses, 'Lords slain') + st(mins + ' min', 'Road time') +
        st(sum.kills, 'Kills') + st(sum.champs || 0, 'Champions') + st(sum.recruited, 'Enlisted') + st(sum.lost, 'Buried') + '</div>' +
        '<p class="overrec ' + (isBest ? 'g' : 'dim') + '">' + (isBest ? 'New record!' : prev ? 'Best: ' + prev.leagues + ' leagues' : '') + '</p>' + (self.postBox ? self.postBox(sum) : '') + '</div>' +
        '<div class="pfoot">' + (back ? '<button class="btn" data-a="goback">Back to road ' + back.road + '</button>' : '') + '<button class="btn" data-a="meters">Metrics</button><span class="sp"></span><button class="btn" data-a="menu">Title</button><button class="btn primary" data-a="again">March again</button></div>';
      self.render('over', h, {
        menu: function () { self.g.state = 'menu'; self.showMenu(); },
        goback: function () { self.devGoBack(); },
        meters: function () { self.openMeters(); },
        post: function () { self.postScore(sum); },
        again: function () { self.g.state = 'menu'; self.showMenu(); self.showWarbands(); },
      }, 'narrow');
    }, wait);
  };
})(typeof window !== 'undefined' ? window : globalThis);
