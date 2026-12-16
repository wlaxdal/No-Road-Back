// NO ROAD BACK - DOM user interface, part 4: the two sidebars.
// Left: the purse (which opens relics and everything in effect), the squad as a grid of cells, whoever is selected.
// Right: speed and menu, the backpack, dispatches and the damage meters behind a button each, and the song.
// Down the left board's inner edge runs the road north: where the column is in this land, and where its lord waits.
(function (root) {
  'use strict';
  const G = root.G, CFG = G.CFG, BAL = G.BAL, A = G.Audio, H = G.uih, $ = H.$, pct = H.pct;
  const P = G.UI.prototype;
  const ic = function (k) { return G.icon(k); };
  const face = function (id, px) { return (G.Portrait && G.Portrait.icon(id, px)) || (G.Fig ? G.Fig.icon(id, px) : ''); };
  const esc = function (s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;'); };

  const hook0 = P.hook;
  P.hook = function () {
    hook0.call(this);
    const self = this;
    $('blog').innerHTML = ic('scroll'); $('bmeter').innerHTML = ic('meter');
    $('relico').insertAdjacentHTML('afterbegin', ic('relic'));
    // the box of little pictures under the squad opens everything in effect (on the picture clicked, if one was)
    const box = $('fxbox'); box.dataset.tk = 'fx:all';
    box.addEventListener('click', function (e) { const t = e.target.closest ? e.target.closest('[data-tk]') : null; self.openEffects(t && t !== box ? t.dataset.tk : null); });
    const full = function () { document.removeEventListener('click', full, true); try { if (!document.fullscreenElement) self.fullscreen(); } catch (e) { /* not allowed here */ } };
    document.addEventListener('click', full, true);
    this.g.on('start', function () { self.fxSig = null; self.log = []; $('blog').classList.remove('new'); self.paceKey = null; self.railKey = null; });
  };
  // set a sidebar element's markup, only when it changes
  P.html = function (id, v) { if (this.cache[id] !== v) { this.cache[id] = v; $(id).innerHTML = v; } };

  // ================================================================ speed and pause: one button each
  // 1x, 2x, 3x; at a stop nothing moves, so there it only picks the speed
  P.cyclePace = function () { if (this.g.run && !this.modalOpen) this.speed = this.speed >= this.maxSpeed ? 1 : this.speed + 1; };
  const PACE = ['sp1', 'sp2', 'sp3'];
  P.paceIcon = function () {
    const halt = (this.paused || this.halt) && this.g.state === 'march', sp = Math.max(1, Math.min(3, this.speed)), k = 'p' + sp + (halt ? 'h' : '');
    if (k === this.paceKey) return;
    this.paceKey = k;
    const bp = $('bpace'); bp.innerHTML = ic(PACE[sp - 1]) + '<b class="spd">' + sp + '&times;</b>'; bp.title = 'Speed ' + sp + 'x (F)';
    const b = $('bpause'); b.innerHTML = halt ? ic('play') : ic('pause'); b.classList.toggle('on', halt); b.title = halt ? 'Resume (Space)' : 'Pause (Space)';
  };

  // ================================================================ the road north: a brass rail down the left board's inner edge
  // This land's five stages from the bottom up: four stops, each shown by its picture once it is reached or named on its sign
  // (a "?" when the sign kept quiet, a bare stud while its road is unchosen), and the lord's crest at the top. The brass fills
  // in behind the column's pennant as it marches. Nothing on it tells where enemies wait, or what a road hides.
  P.railState = function () {
    const g = this.g, run = g.run, leg = g.leg, N = BAL.LEGS_PER_BIOME, trail = run.trail || [];
    const road = g.state !== 'poi' && !!leg && !leg.skirmish && leg.length > 1;      // on the march (a fight at a stop is fought at that stop)
    let n = road ? leg.n : run.legsDone - 1, f = road ? Math.max(0, Math.min(1, leg.dist / leg.length)) : 1;
    if (n < 0) { n = 0; f = 0; }
    const li = n % N, first = n - li, stops = [];
    // the land this stage crosses: at the sanctuary the column still stands in the land whose lord it has just beaten
    const land = G.landAt(run.biome - Math.floor(run.legsDone / N) + Math.floor(n / N), run.lands, run.landLock);
    for (let j = 0; j < N - 1; j++) {
      const s = first + j;
      if (s < n) stops.push(['past', trail[s] || '']);
      else if (s > n) stops.push(['open', '']);
      else if (road) stops.push(['next', leg.road && leg.road.poi && leg.road.known !== false ? leg.road.poi : '?']);
      else stops.push(['here', trail[s] || '']);
    }
    let left = 0;
    for (const x of stops) if (x[0] === 'next' || x[0] === 'open') left++;
    const dz = []; for (let j = 0; j < N; j++) { const d = (run.roadD || [])[first + j]; dz.push(first + j <= n && d !== undefined && d !== null ? d : 'x'); }
    return { n: n, dz: dz, li: li, f: f, at: (li + f) / N, stop: !road, land: land, stops: stops, lord: li === N - 1 ? (road ? 'now' : 'beaten') : 'ahead', left: left };
  };
  P.renderRail = function () {
    const el = this.el.rail || (this.el.rail = $('rail'));
    if (!el || !this.g.run) return;
    const s = this.railState(), N = BAL.LEGS_PER_BIOME, ia = G.ItemArt;
    const key = s.land.id + '|' + s.n + '|' + s.stop + '|' + s.lord + '|' + s.stops.join(',') + '|' + s.dz.join('');
    if (key !== this.railKey) {
      this.railKey = key; this.railAt = -1;
      let h = '<div class="rtrk">';
      // one length of the bar for each road of the land, in the colour of that road's danger: green, amber, red
      for (let j = 0; j < N; j++) h += '<i class="rfill d' + s.dz[j] + '" style="bottom:' + j * 100 / N + '%;height:' + 100 / N + '%' + (j < s.li ? ';transform:none' : '') + '"></i>';
      h += '<i class="rpw"><i class="rpen"></i></i>';
      s.stops.forEach(function (x, j) {
        const at = ' style="bottom:' + (j + 1) * 100 / N + '%"';
        if (x[0] === 'open') { h += '<b class="rn open"' + at + '></b>'; return; }
        const pic = x[1] === '?' ? G.icon('question') : x[1] && ia ? ia.poiImg(x[1], 14) : '';
        h += '<b class="rn ' + x[0] + '"' + at + ' data-tk="stop:' + x[0] + '.' + x[1] + '">' + pic + '</b>';
      });
      el.innerHTML = h + '<b class="rlord ' + s.lord + '" style="bottom:100%" data-tk="lord:' + s.lord + '">' + G.icon('crown') + '</b></div>';
      el.classList.toggle('stop', s.stop);
      this.railFill = el.querySelectorAll('.rfill')[s.li]; this.railPen = el.querySelector('.rpw');
    }
    const at = Math.round(s.at * 1000) / 10;
    if (at !== this.railAt) { this.railAt = at; this.railFill.style.transform = 'scaleY(' + s.f.toFixed(3) + ')'; this.railPen.style.transform = 'translateY(' + -at + '%)'; }      // by transform: nothing is laid out or painted again
  };
  P.railTip = function (kind, id) {
    const s = this.railState(), boss = G.ENEMIES[s.land.boss];
    const away = s.lord === 'beaten' ? 'beaten' : s.lord === 'now' ? 'this road' : s.left ? s.left + (s.left === 1 ? ' stop away' : ' stops away') : 'next road';
    if (kind === 'lord') return '<h4>' + (boss ? boss.name : 'The lord') + '</h4><div>' + away.charAt(0).toUpperCase() + away.slice(1) + '</div>';
    if (kind === 'stop') {
      const d = id.indexOf('.'), D = G.POI[id.slice(d + 1)];
      return '<h4>' + (D ? D.name : 'Unknown stop') + '</h4><div>' + ({ past: 'Passed', here: 'You are here', next: 'Next stop' }[id.slice(0, d)] || '') + '</div>';
    }
    return '<h4>' + s.land.name + ' <span class="dim">road ' + (s.n + 1) + '</span></h4><div>Lord: ' + away + '</div>';
  };

  // ================================================================ the squad: thirty cells, three wide
  P.renderRoster = function () {
    const g = this.g, ro = g.run.roster, cap = g.cap;
    let hired = 0, sig = cap + ':';
    for (const u of ro) { sig += u.id + ','; if (u.temp) hired++; }
    if (sig !== this.rosterSig) {
      this.rosterSig = sig;
      const n = Math.max(BAL.MAX_CAP, ro.length);
      let h = '';
      for (let i = 0; i < n; i++) {
        const u = ro[i];
        if (u) { const f = face(u.def.id, 48); h += '<div class="sc" data-u="' + u.id + '" data-tk="unit:' + u.id + '">' + (f ? '<img alt="" src="' + f + '">' : '<i style="background:' + u.def.color + '"></i>') + '<em><b></b><s></s></em></div>'; }
        else h += '<div class="sc ' + (i < cap + hired ? 'none' : 'lock') + '"></div>';
      }
      this.el.roster.innerHTML = h;
      this.el.roster.parentNode.style.setProperty('--srows', Math.ceil(n / 3));
      this.rosterEls = Array.prototype.slice.call(this.el.roster.children);
      this.rosterState = [];
    }
    const rui = this.R.ui;
    for (let i = 0; i < ro.length; i++) {
      const u = ro[i], el = this.rosterEls[i];
      if (!el) continue;
      const base = u.baseMaxHp || u.maxHp || 1;
      const hp = u.down ? 0 : Math.round(Math.max(0, Math.min(1, u.hp / base)) * 20), sc = Math.round(Math.min(1, u.scar) * 20);
      const cls = 'sc' + (u.down ? ' down' : '') + (u.scar >= CFG.DOWN_SCAR ? ' grave' : '') + (u.affl.length ? ' affl' : '') + (u.temp ? ' temp' : '') + (u === this.sel ? ' sel' : '') +
        (rui.dropU === u || rui.dropAll ? ' drop' : '');      // an item from the backpack is held over this portrait (or over the list, for one that works on all)
      const st = hp + '|' + sc + '|' + cls;
      if (this.rosterState[i] === st) continue;
      this.rosterState[i] = st;
      el.className = cls;
      const bar = el.lastChild;
      bar.firstChild.style.width = hp * 5 + '%'; bar.lastChild.style.width = sc * 5 + '%';
    }
  };

  // renown: a bar that fills towards the next place in the squad; beside it, how many march
  P.renownBar = function () {
    const g = this.g, max = g.renownMaxed(), have = g.run.renown || 0, need = g.renownNeed();
    this.html('renownv', ic('star') + (max ? 'Max' : have + ' / ' + need));
    const w = (max ? 100 : Math.max(0, Math.min(100, have / Math.max(1, need) * 100))).toFixed(0) + '%';
    let hired = 0; for (const u of g.run.roster) if (u.temp) hired++;
    this.html('capv', G.icon('person', 'cico') + '<b>' + g.headcount() + '/' + g.cap + '</b>' + (hired ? ' <i>+' + hired + '</i>' : ''));
    if (this.cache.renw !== w) { this.cache.renw = w; $('renfill').style.width = w; }
  };

  // ================================================================ dispatches: a line over the field as it happens, the whole roll behind a button
  P.toast = function (text, kind) {
    if (this.el.right.classList.contains('hidden')) {             // no march under way: the title screen has one line for this
      const b = this.el.menu.querySelector('.best');
      if (b) b.textContent = text;
      return;
    }
    const g = this.g, L = this.log || (this.log = []);
    L.push({ t: text, k: kind || '', n: g.run ? g.run.legsDone + 1 : 0 });
    if (L.length > 120) L.shift();
    if (!this.modalOpen) $('blog').classList.add('new');
    const box = this.el.toasts, d = document.createElement('div');
    d.className = 'toast ' + (kind || ''); d.textContent = text;
    box.appendChild(d);
    while (box.children.length > 3) box.removeChild(box.firstChild);
    setTimeout(function () { d.classList.add('old'); }, 3600);
    setTimeout(function () { if (d.parentNode) d.parentNode.removeChild(d); }, 4500);
  };
  P.openLog = function () { this.openPause(); };
  const pause0 = P.openPause;
  P.openPause = function () {
    const g = this.g;
    if (!g.run || g.state === 'menu' || g.state === 'over') return;
    pause0.call(this);
    $('blog').classList.remove('new');
    const panel = this.el.modal.querySelector('.panel'), body = panel && panel.querySelector('.pbody');
    if (!body) return;
    panel.style.width = '800px';
    // the song, with the next and the last of this land's
    const song = document.createElement('div'); song.className = 'songrow';
    const name = function () { const n = A.now; return !A.ctx ? 'Music starts on your first click' : !A.on ? 'Music off' : !n ? '' : n.fight ? n.fight + ' (battle)' : n.tune; };
    song.innerHTML = '<button class="npb back" title="Previous song">' + ic('play') + '</button><span>&#9834; ' + esc(name()) + '</span><button class="npb" title="Next song">' + ic('play') + '</button>';
    const bs = song.querySelectorAll('button'), turn = function (d) { return function () { A.init(); if (A.skip(d)) { const M = A.mus, t = M.war ? M.ft : M.tr; song.querySelector('span').textContent = '♪ ' + t.name + (M.war ? ' (battle)' : ''); } }; };
    bs[0].onclick = turn(-1); bs[1].onclick = turn(1);
    const vols = body.querySelector('.vols'); vols.parentNode.insertBefore(song, vols.nextSibling);
    // the dispatches beside it
    const L = this.log || [];
    let h = '<div class="sec">Dispatches</div><div class="loglist">', last = -1;
    for (const e of L) { if (e.n !== last) { last = e.n; h += '<div class="lsep">Road ' + e.n + '</div>'; } h += '<div class="toast ' + e.k + '">' + esc(e.t) + '</div>'; }
    if (!L.length) h += '<p class="dim">Nothing yet.</p>';
    const col = document.createElement('div'); col.className = 'logcol'; col.innerHTML = h + '</div>';
    const wrap = document.createElement('div'); wrap.className = 'haltgrid';
    body.parentNode.insertBefore(wrap, body); wrap.appendChild(body); wrap.appendChild(col);
    const box = col.querySelector('.loglist'); box.scrollTop = box.scrollHeight;
  };

  // ================================================================ the damage meters: this battle and the whole march, side by side
  P.openMeters = function () {
    const g = this.g, self = this;
    if (!g.run || g.state === 'menu' || g.state === 'over') return;
    this.openModal();
    const b = this.meterRows('b'), r = this.meterRows('r');
    this.el.modal.innerHTML = '<div class="panel" style="width:680px"><div class="phead"><h2>Damage</h2></div><div class="pbody"><div class="mkey">' + b.head + '</div><div class="meters">' +
      '<div><div class="sec">' + (g.sim.combat ? 'This battle' : 'Last battle') + '</div><div class="mcol">' + b.rows + '</div></div>' +
      '<div><div class="sec">Whole march</div><div class="mcol">' + r.rows + '</div></div>' +
      '</div></div><div class="pfoot"><span class="sp"></span><button class="btn primary" data-a="close">Close</button></div></div>';
    this.mhandlers = { close: function () { self.closeModal(); } };
  };

  // ================================================================ everything in effect (shown with the relics)
  // under the squad: one small picture for everything in effect - items at work, burdens, road conditions, every relic
  const bag0 = P.renderBag;
  P.renderBag = function () { bag0.call(this); this.renderEffects(); };
  P.renderEffects = function () {
    const g = this.g, sim = g.sim, run = g.run, ia = G.ItemArt, it = [];
    if (!ia) return;
    for (const id in sim.boons) it.push(['boon:' + id, ia.icon(id, 44), Math.ceil(sim.boons[id]), 'live']);
    for (const id in run.stage) it.push(['cons:' + id, ia.icon(id, 44), '', 'stage']);
    for (const u of run.roster) if (u.temp) it.push(['unit:' + u.id, face(u.def.id, 44), '', 'stage']);
    const m = run.mods || {};
    if (m.ambush > 0) it.push(['mod:ambush', ic('swords'), m.ambush, 'bad']);
    if (m.comet > 0) it.push(['mod:comet', ic('star'), m.comet, 'bad']);
    if (m.escort > 0) it.push(['mod:escort', ic('person'), '', 'stage']);
    if (run.debt) it.push(['gold:debt', ic('coin'), Math.max(0, run.debt.due - run.legsDone), 'bad']);
    if (run.invest) it.push(['gold:invest', ic('coin'), Math.max(0, run.invest.due - run.legsDone), 'stage']);
    const b = run.bless || {};
    if (b.dmg || b.hp || b.as || b.acd) it.push(['bless:all', G.icon('star', '', G.ICON_TINT.star), '', '']);     // shrine blessings and camp drills, for good
    for (const r of run.relics) { const d = G.RELICS[r.id], left = d.timer > 0 && r.c < d.timer ? d.timer - r.c : 0; it.push(['relic:' + r.id, ia.relicIcon(r.id, 44), left || '', left ? 'bad' : '']); }
    let sig = '';
    for (const e of it) sig += e[0] + e[2] + e[3] + '|';
    if (sig === this.fxSig) return;
    this.fxSig = sig;
    let h = '';
    for (const e of it) h += '<div class="fxi ' + e[3] + '" data-tk="' + e[0] + '">' + (e[1].indexOf('data:') === 0 ? '<img alt="" src="' + e[1] + '">' : '<em>' + e[1] + '</em>') + (e[2] !== '' ? '<b>' + e[2] + '</b>' : '') + '</div>';
    this.el.effects.innerHTML = h;
  };

  // ================================================================ everything in effect, in one panel: a click on that box opens it
  // Grouped by how long it lasts (seconds, to the next stop, a few stages, for good), then wounds. The edge of each card says
  // whom it serves: green for you, red against you, amber both ways.
  const stg = function (n) { return n + (n === 1 ? ' road' : ' roads'); };
  const bare = function (s) { return String(s).replace(/ (for [\d.]+s|until next stop)$/, ''); };     // an item's line, less how long: the badge says that
  const glyph = function (k, col) { return G.icon(k, '', col || G.ICON_TINT[k]); };
  const efCard = function (k, cls, pic, name, text, left, bar, note) {
    return '<div class="efc ' + cls + '" data-k="' + k + '"><div class="efp">' + pic + '</div><div class="eft"><h4>' + name + '</h4>' + (text ? '<p>' + text + '</p>' : '') + (note ? '<div class="efn">' + note + '</div>' : '') + '</div>' +
      (left ? '<b class="efd">' + left + '</b>' : '') + (bar != null ? '<i class="efb" style="width:' + (Math.max(0, Math.min(1, bar)) * 100).toFixed(0) + '%"></i>' : '') + '</div>';
  };
  const EFSEC = { now: 'Right now', stop: 'Until the next stop', soon: 'Next few roads', bless: 'Blessings', relic: 'Relics', wound: 'Wounds' };
  P.openEffects = function (focus) {
    const g = this.g, self = this;
    if (!g.run || g.state === 'menu' || g.state === 'over') return;
    const run = g.run, sim = g.sim, ia = G.ItemArt, m = run.mods || {}, b = run.bless || {};
    const item = function (id) { return ia ? ia.img(id, 40, 'efi') : glyph('flask'); };
    const who = function (u) { const s = face(u.def.id, 40); return s ? '<img class="efi" alt="" src="' + s + '">' : glyph('person'); };
    const sec = { now: [], stop: [], soon: [], bless: [], relic: [], wound: [] }, tally = { good: 0, bad: 0, ev: 0 };
    const add = function (s, k, cls, pic, name, text, left, bar, note) { tally[cls]++; sec[s].push(efCard(k, cls, pic, name, text, left, bar, note)); };
    // items at work, for seconds
    for (const id in sim.boons) { const c = G.CONSUMABLES[id]; add('now', 'boon:' + id, id === 'berserk' ? 'ev' : 'good', item(id), c.name, bare(c.fx), Math.ceil(sim.boons[id]) + 's', sim.boons[id] / (c.dur || 1)); }
    for (const u of sim.units) if (u.team === 0 && !u.dead && u.tonicT > 0) { const c = G.CONSUMABLES.tonic; add('now', 'tonic:' + u.id, 'good', item('tonic'), c.name, bare(c.fx).replace(/^One /, u.name + ' '), Math.ceil(u.tonicT) + 's', u.tonicT / c.dur); }
    // until the next stop
    for (const id in run.stage) { const c = G.CONSUMABLES[id]; add('stop', 'cons:' + id, 'good', item(id), c.name, bare(c.fx), 'Next stop'); }
    for (const u of run.roster) if (u.temp) add('stop', 'unit:' + u.id, 'good', who(u), 'Sellsword', u.name + ' the ' + u.def.name, 'Next stop');
    if (m.escort > 0) add('stop', 'mod:escort', 'ev', glyph('person', '#e3a94a'), 'Caravan escort', '+25% enemies' + (m.escortPay ? ', +' + m.escortPay + ' gold on arrival' : ''), 'Next stop');
    // the next few stages
    if (m.ambush > 0) add('soon', 'mod:ambush', 'bad', glyph('swords', '#ff9a80'), 'Hunted', 'More warbands, led by champions', stg(m.ambush));
    if (m.comet > 0) add('soon', 'mod:comet', 'ev', glyph('star'), 'The Comet', '+20% enemies, +50% gold', stg(m.comet));
    if (run.debt) add('soon', 'gold:debt', 'bad', glyph('coin'), 'Debt', run.debt.amt + ' gold due. Unpaid: all gold taken, and hunters', stg(Math.max(0, run.debt.due - run.legsDone)));
    if (run.invest) add('soon', 'gold:invest', 'good', glyph('coin'), 'Investment', 'Returns ' + run.invest.amt + ' gold', stg(Math.max(0, run.invest.due - run.legsDone)));
    // for good: blessings, then every relic (a pact under its burden counts against you until it pays)
    for (const x of [['dmg', 'swords', 'attack damage'], ['hp', 'heart', 'max health'], ['as', 'bolt', 'attack speed']]) if (b[x[0]]) add('bless', 'bless:all', 'good', glyph(x[1]), '+' + pct(b[x[0]]) + ' ' + x[2], 'All soldiers');
    if (b.acd) add('bless', 'bless:all', 'good', glyph('hourglass'), '-' + pct(-b.acd) + ' ability cooldowns', 'All soldiers');
    for (const r of run.relics) {
      const d = G.RELICS[r.id]; if (!d) continue;
      const live = G.relicLive(r, run) || {}, c = r.c || 0, wait = d.timer > 0 && c < d.timer;
      let cls = 'good', note = live.now ? 'Now: ' + live.now : '';
      if (d.kind === 'pact') { if (wait) cls = 'bad'; else note = 'Fulfilled'; }
      else if (live.neg) cls = 'ev';
      add('relic', 'relic:' + r.id, cls, ia ? ia.relicImg(r.id, 40, 'efi') : glyph('relic'), d.name, d.desc, wait ? stg(d.timer - c) : '', wait ? c / d.timer : null, note);
    }
    // wounds that stay until treated
    for (const u of run.roster) {
      const w = [];
      for (const a of u.affl || []) { const f = G.AFFLICTIONS[a]; if (f) w.push(f.name + ': ' + H.statIcons(f.desc)); }
      if (u.scar > 0.005) w.push(G.icon('drop', 'ii') + '-' + pct(u.scar));
      if (w.length) add('wound', 'unit:' + u.id, 'bad', who(u), u.name + ' <small>' + u.def.name + '</small>', w.join('<br>'));
    }
    let h = '';
    for (const k in EFSEC) if (sec[k].length) h += '<div class="sec">' + EFSEC[k] + '</div><div class="efgrid">' + sec[k].join('') + '</div>';
    if (!h) h = '<div class="efnone">' + G.icon('hourglass') + '<h4>Nothing in effect.</h4><p>Items at work, blessings, relics and wounds show here.</p></div>';
    const tl = function (cls, n, t) { return n ? '<span class="eftl ' + cls + '"><i></i><b>' + n + '</b>' + t + '</span>' : ''; };
    this.openModal();
    this.el.modal.innerHTML = '<div class="panel fxp"><div class="phead"><h2>In effect</h2><div class="sub">' + tl('good', tally.good, 'for you') + tl('bad', tally.bad, 'against you') + tl('ev', tally.ev, 'mixed') + '</div></div>' +
      '<div class="pbody">' + h + '</div><div class="pfoot"><span class="sp"></span><button class="btn primary" data-a="close">Close</button></div></div>';
    this.mhandlers = { close: function () { self.closeModal(); } };
    if (focus) {
      const hit = this.el.modal.querySelectorAll('[data-k="' + focus + '"]');
      for (const e of hit) e.classList.add('hl');
      const pb = this.el.modal.querySelector('.pbody'), e0 = hit[0];        // scrolled to the middle of the panel (both share the panel as offset parent)
      if (e0 && pb) pb.scrollTop = e0.offsetTop - pb.offsetTop - (pb.clientHeight - e0.offsetHeight) / 2;
    }
  };
  P.statusHTML = function () {
    const g = this.g, sim = g.sim, run = g.run, rows = [];
    for (const r of run.relics) {
      const d = G.RELICS[r.id];
      if (d.kind === 'pact' && d.timer > 0 && r.c < d.timer) rows.push([d.name, 'burden, ' + (d.timer - r.c) + ' more stop' + (d.timer - r.c > 1 ? 's' : ''), 'bad']);
    }
    for (const id in sim.boons) rows.push([G.CONSUMABLES[id].name, Math.ceil(sim.boons[id]) + 's left', '']);
    for (const id in run.stage) rows.push([G.CONSUMABLES[id].name, 'to the next stop', 'good']);
    for (const u of run.roster) if (u.temp) rows.push(['Sellsword ' + u.name, 'to the next stop', 'good']);
    const m = run.mods || {};
    if (m.ambush > 0) rows.push(['Hunted', m.ambush + (m.ambush > 1 ? ' roads' : ' road'), 'bad']);
    if (m.comet > 0) rows.push(['The Comet', m.comet + (m.comet > 1 ? ' roads' : ' road'), 'bad']);
    if (m.escort > 0) rows.push(['Caravan escort', 'this road', '']);
    if (run.debt) rows.push(['Debt', run.debt.amt + ' gold in ' + Math.max(0, run.debt.due - run.legsDone) + ' roads', 'bad']);
    if (run.invest) rows.push(['Investment', run.invest.amt + ' gold in ' + Math.max(0, run.invest.due - run.legsDone) + ' roads', 'good']);
    let h = '<div class="sec">In effect</div>';
    if (!rows.length) return h + '<p class="dim">Nothing.</p>';
    h += '<div class="fxlist">';
    for (const r of rows) h += '<div class="fxr ' + r[2] + '"><span>' + r[0] + '</span><b>' + r[1] + '</b></div>';
    return h + '</div>';
  };
})(typeof window !== 'undefined' ? window : globalThis);
