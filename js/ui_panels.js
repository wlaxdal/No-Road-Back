// NO ROAD BACK - DOM user interface, part 2: stops, the fork in the road, the squad screen, pause/help, title and game over.
// Stops are drawn over the field only: both sidebars (formation, satchel) stay in reach while the squad is halted.
(function (root) {
  'use strict';
  const G = root.G, CFG = G.CFG, BAL = G.BAL, A = G.Audio, H = G.uih;
  const P = G.UI.prototype;
  const TC = H.TC, pct = H.pct, coin = H.coin, dot = H.dot, ic = H.ic, kv = H.kv, hpBar = H.hpBar, unitName = H.unitName, woes = H.woes, defStats = H.defStats;
  const KIND = { boon: 'Relic', order: 'Relic', cursed: 'Cursed relic', invest: 'Investment', pact: 'Pact' };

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
    const msg = { gold: 'Not enough gold.', full: 'Your squad is full - earn renown or dismiss someone.', sold: 'Already taken.', max: 'Already at the maximum.', none: 'Nothing to mend.',
      used: 'You have already made camp.', bag: 'No room for that in your backpack.' }[res];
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
    h += '<p class="dim" style="font-size:12.5px;margin-top:8px">' + (u.kills || 0) + ' kills. Bandages, kits and elixirs are used from the backpack, beside the field.</p>';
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
        else if (d.grows) t = '<div class="stat good">Now: ' + G.relicLive(r).now + '</div>';
        h += '<div class="card"><div class="tag" style="color:' + (d.kind === 'boon' || d.kind === 'order' ? TC(5) : d.kind === 'invest' ? TC(2) : '#ff8a70') + '">' + KIND[d.kind] + '</div><h3 class="ih">' + (G.ItemArt ? G.ItemArt.relicImg(r.id, 40) : '') + '<span>' + d.name + '</span></h3><div class="desc">' + d.desc + '</div>' + t + '</div>';
      }
      h += '</div>';
      const b = run.bless;
      if (b && (b.dmg || b.hp || b.as)) h += '<div class="sec">Blessings</div><p>' + (b.dmg ? '+' + pct(b.dmg) + ' damage &nbsp; ' : '') + (b.hp ? '+' + pct(b.hp) + ' health &nbsp; ' : '') + (b.as ? '+' + pct(b.as) + ' attack speed' : '') + '</p>';
      h += this.statusHTML();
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
      '<button class="btn" data-a="full">Toggle fullscreen</button>' + (DEV ? '<button class="btn" data-a="dev">Dev menu</button>' : '') + '<button class="btn danger" data-a="quit">' + (this.quitArmed ? 'Really abandon this march?' : 'Abandon the march') + '</button>' +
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
  const DEV_PAGES = [['compendium.html', 'Compendium', 'Every soldier, enemy, champion, land, item, relic, affliction, stop, road and event, by category.'],
    ['sounds.html', 'Sounds and music', 'Every sound, the playlist of music tracks and the ambience of each land.'],
    ['portraits.html', 'Portraits', 'The portrait of every soldier and enemy, large and at the sizes the game uses.'],
    ['items.html', 'Item and relic pictures', 'The picture of every item and relic, large and at the sizes the game uses.'],
    ['effects.html', 'Effects', 'Combat effects and what each item looks like.'],
    ['sites.html', 'Sites', 'The places where stages end.']];
  // which lands the next march crosses: the usual random mix, only the first seven, or only the seven newer ones
  const LANDS_KEY = 'noroadback_devlands', LANDS_OPTS = [['', 'Default', 'random mix'], ['old', 'Original', 'first seven lands'], ['new', 'New', 'seven newer lands']];
  G.devLands = function () { if (!DEV) return null; try { const v = localStorage.getItem(LANDS_KEY); return v === 'old' || v === 'new' ? v : null; } catch (e) { return null; } };
  P.openDev = function () {
    const self = this, g = this.g, inRun = !!g.run && g.state !== 'menu' && g.state !== 'over';
    this.openModal();
    this.el.modal.innerHTML = '<div class="panel narrow" style="width:460px"><div class="phead"><h2>Dev menu</h2><div class="sub">Each page opens in a new tab.</div></div><div class="pbody" style="display:flex;flex-direction:column;gap:9px">' +
      DEV_PAGES.map(function (p, i) { return '<button class="btn' + (i ? '' : ' primary') + '" data-a="page" data-i="' + i + '">' + p[1] + '<br><small style="font-weight:500;opacity:.8">' + p[2] + '</small></button>'; }).join('') +
      '<div style="border-top:1px solid var(--line);padding-top:9px"><div style="font-weight:700;margin-bottom:6px">Lands for the next march</div><div style="display:flex;gap:7px">' +
      LANDS_OPTS.map(function (o, i) { return '<button class="btn' + ((G.devLands() || '') === o[0] ? ' primary' : '') + '" style="flex:1" data-a="lands" data-i="' + i + '">' + o[1] + '<br><small style="font-weight:500;opacity:.8">' + o[2] + '</small></button>'; }).join('') +
      '</div><div class="sub" style="margin-top:6px">Applies when a new march is started, and lasts for all of it. A march already under way keeps its lands.</div></div>' +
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
    this.el.modal.innerHTML = '<div class="panel"><div class="phead"><h2>How to March</h2><div class="sub"></div></div><div class="pbody"><div class="help">' +
      '<h3>The march</h3><p>Your warband marches north on its own and never turns back. When enemies reach the field the column halts and fights, and moves on once the last of them is down. They come from ahead and from both flanks, unannounced, and where they wait is different on every march; reinforcements can arrive in the middle of a battle. Each stage ends where its guardian - or the lord of the land - makes a stand. Beyond lies a stop.</p>' +
      '<h3>The backpack (right)</h3><p>Items turn a fight or patch the company up, and <b>any of them can be used at any time on the march</b>, in a fight or out of one: click it, or drag it out onto the field. Bandages dragged onto a soldier mend that soldier. Each cell holds up to 5 of one item; an item stays in its cell until it is used up, and can be dragged to another. Their colour says what they are for: <span style="color:#e8744a">offensive</span> (damage, haste, stuns, fire), <span style="color:#5aa8e8">defensive</span> (heals, shields, mending, cures), <span style="color:#b98cf0">summons</span> (hounds, a sellsword) and <span style="color:#d8c070">other</span>. Click an item to use it. A green ring means it is in effect; a dimmed one cannot be used right now. Items are never found on the road: apothecaries, merchants and forges sell them.</p>' +
      '<h3>Posts (left)</h3><p>Every soldier stands at a post of the grid, and you decide which. Click a soldier - on the field or in the squad list - while no battle is being fought: the march pauses, the grid appears, and a click on a post or on another soldier - or dragging the soldier there - sends them there (the two trade places). Done, Esc or a click elsewhere lets the march go on. In battle the ranks are locked, but a click still shows a unit\'s details.</p>' +
      '<h3>Wounds</h3><p>Health returns between battles, but every wound leaves a scar: part of the damage is lost from maximum health until mended. A soldier struck down gets back up after the battle - badly scarred and injured. A soldier struck down while gravely scarred (40% or more, red mark) dies for good.</p>' +
      '<h3>Mending</h3><p>Scars and afflictions are mended at Healers (for gold), Campsites (rest), the Sanctuary after each lord, or with Bandages, a Surgeon\'s Kit and Elixirs from your backpack.</p>' +
      '<h3>Stops</h3><p>Nothing at a stop opens a screen. Whoever can be hired stands on the road ahead of the column; what is for sale floats above it with its price; the roads onward are the signposts at the top. Click any of them once to see what it is, and again to buy, hire or set off.</p><h3>Roads</h3><p>Every signpost shows where the road leads and how dangerous it is: one dot for a quiet road, two for the king\'s road, three for a perilous one. Perilous roads bring more enemies and a champion, but pay more gold. Quiet roads are safer and poorer. What you risk early is what carries you far: the enemy grows stronger with every stage, whether you do or not.</p>' +
      '<h3>Growing</h3><p>Soldiers do not level up: the company grows by who you hire, the relics you carry and the blessings you earn. Your banner holds only so many: <b>renown</b> - earned by slaying champions (1), stage guardians (2) and lords (4) - raises squad capacity, slowly and only up to 15; each new place costs more than the last. Beyond that only rare relics, pacts and chance meetings add to it (30 at the very most). Hire from the Recruits waiting at every stop, temper arms at the Forge, collect relics. Cursed relics, pacts and investments hurt now and pay later.</p>' +
      '<h3>Know your enemy</h3><p>Click any soldier or enemy on the field (or tap it) and the left sidebar shows everything about it: health, damage, abilities, traits and what ails it.</p>' +
      '<h3>The sidebars</h3><p>Left: your purse and relic count (click it for your relics, pacts and everything in effect), the squad - one cell per soldier, greyed cells are capacity you have not earned yet - and whoever is selected. Right: speed and pause, the menu, the backpack, then Dispatches (what has happened) and the damage meters, which rank your soldiers by damage dealt in this battle and over the whole march, split into attacks, abilities, burn and poison, summons and other, with healing done and damage taken beneath. The arrows beside the song title play the next or the last song of this land.</p>' +
      '<h3>Controls</h3><p>Space: pause &middot; F: speed &middot; Tab: warband &middot; D: damage meters &middot; M: mute &middot; Esc: menu. Everything can also be clicked or tapped.</p>' +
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
    h += '<button class="btn' + (save ? '' : ' primary') + '" data-a="new">New march</button><button class="btn" data-a="help">How to play</button><button class="btn" data-a="full">Fullscreen</button>' + (DEV ? '<button class="btn" data-a="dev">Dev menu</button>' : '') + '</div>';
    h += '<div class="best">' + (best ? 'Farthest march: ' + best.leagues + ' leagues &middot; ' + best.legs + ' stages &middot; ' + best.biome : 'No march has been recorded yet.') + '</div>';
    this.el.menu.innerHTML = h;
    this.el.menu.classList.remove('hidden');
    this.handlers = {
      cont: function () { const s = G.loadSave(); if (s) { try { g.restore(s); } catch (e) { G.clearSave(); g.state = 'menu'; self.showMenu(); self.toast('The save could not be read.', 'bad'); } } },
      new: function () { self.showWarbands(); },
      help: function () { self.openHelp(); },
      full: function () { self.fullscreen(); },
      dev: function () { self.openDev(); },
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
    const pic = function (id) { return (G.Portrait && G.Portrait.icon(id, 144)) || (G.Fig ? G.Fig.icon(id, 144) : ''); };
    let h = '<div class="panel wide"><div class="phead"><h2>Choose your company</h2></div><div class="pbody"><div class="row">';
    list.forEach(function (w, i) {
      let us = '';
      for (const id of w.units) { const d = G.UNITS[id]; us += '<div class="wbu"><img alt="" src="' + pic(id) + '"><div><b>' + d.name + '</b><span>' + d.desc + '</span></div></div>'; }
      h += '<div class="card click wb" data-a="wb" data-i="' + i + '">' + us + '<div class="grow"></div><div class="wbg">' + coin(w.gold) + '<span class="wbk">' + Object.keys(w.kit || {}).map(function (id) { const c = G.CONSUMABLES[id]; return '<span title="' + c.name + '">' + (G.ItemArt ? G.ItemArt.img(id, 30) : c.name) + '<i>x' + w.kit[id] + '</i></span>'; }).join('') + '</span></div><div class="wbn">Starts with ' + Object.keys(w.kit || {}).map(function (id) { return (w.kit[id] > 1 ? w.kit[id] + ' ' : '') + G.CONSUMABLES[id].name; }).join(' and ') + '</div></div>';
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
