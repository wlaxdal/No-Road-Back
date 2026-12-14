// NO ROAD BACK - DOM user interface, part 4: the two sidebars.
// Left: the purse (which opens relics and everything in effect), the squad as a grid of cells, whoever is selected.
// Right: speed and menu, the backpack, dispatches and the damage meters behind a button each, and the song.
(function (root) {
  'use strict';
  const G = root.G, CFG = G.CFG, BAL = G.BAL, A = G.Audio, H = G.uih, $ = H.$;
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
    const full = function () { document.removeEventListener('click', full, true); try { if (!document.fullscreenElement) self.fullscreen(); } catch (e) { /* not allowed here */ } };
    document.addEventListener('click', full, true);
    this.g.on('start', function () { self.fxSig = null; self.log = []; $('blog').classList.remove('new'); self.paceKey = null; });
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
    for (let i = 0; i < ro.length; i++) {
      const u = ro[i], el = this.rosterEls[i];
      if (!el) continue;
      const base = u.baseMaxHp || u.maxHp || 1;
      const hp = u.down ? 0 : Math.round(Math.max(0, Math.min(1, u.hp / base)) * 20), sc = Math.round(Math.min(1, u.scar) * 20);
      const cls = 'sc' + (u.down ? ' down' : '') + (u.scar >= CFG.DOWN_SCAR ? ' grave' : '') + (u.affl.length ? ' affl' : '') + (u.temp ? ' temp' : '') + (u === this.sel ? ' sel' : '');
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
    this.html('capv', 'Squad <b>' + g.headcount() + '/' + g.cap + '</b>' + (hired ? ' <i>+' + hired + '</i>' : ''));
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
    for (const e of L) { if (e.n !== last) { last = e.n; h += '<div class="lsep">Stage ' + e.n + '</div>'; } h += '<div class="toast ' + e.k + '">' + esc(e.t) + '</div>'; }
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
    if (run.debt) it.push(['', ic('coin'), Math.max(0, run.debt.due - run.legsDone), 'bad', 'Debt: ' + run.debt.amt + ' gold due in ' + Math.max(0, run.debt.due - run.legsDone) + ' stages']);
    if (run.invest) it.push(['', ic('coin'), Math.max(0, run.invest.due - run.legsDone), 'stage', 'Investment: ' + run.invest.amt + ' gold in ' + Math.max(0, run.invest.due - run.legsDone) + ' stages']);
    for (const r of run.relics) { const d = G.RELICS[r.id], left = d.timer > 0 && r.c < d.timer ? d.timer - r.c : 0; it.push(['relic:' + r.id, ia.relicIcon(r.id, 44), left || '', left ? 'bad' : '']); }
    let sig = '';
    for (const e of it) sig += e[0] + e[2] + e[3] + '|';
    if (sig === this.fxSig) return;
    this.fxSig = sig;
    let h = '';
    for (const e of it) h += '<div class="fxi ' + e[3] + '"' + (e[0] ? ' data-tk="' + e[0] + '"' : '') + (e[4] ? ' title="' + e[4] + '"' : '') + '>' + (e[1].indexOf('data:') === 0 ? '<img alt="" src="' + e[1] + '">' : '<em>' + e[1] + '</em>') + (e[2] !== '' ? '<b>' + e[2] + '</b>' : '') + '</div>';
    this.el.effects.innerHTML = h;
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
    if (m.ambush > 0) rows.push(['Hunted', m.ambush + (m.ambush > 1 ? ' stages' : ' stage'), 'bad']);
    if (m.comet > 0) rows.push(['The Comet', m.comet + (m.comet > 1 ? ' stages' : ' stage'), 'bad']);
    if (m.escort > 0) rows.push(['Caravan escort', 'this stage', '']);
    if (run.debt) rows.push(['Debt', run.debt.amt + ' gold in ' + Math.max(0, run.debt.due - run.legsDone) + ' stages', 'bad']);
    if (run.invest) rows.push(['Investment', run.invest.amt + ' gold in ' + Math.max(0, run.invest.due - run.legsDone) + ' stages', 'good']);
    let h = '<div class="sec">In effect</div>';
    if (!rows.length) return h + '<p class="dim">Nothing.</p>';
    h += '<div class="fxlist">';
    for (const r of rows) h += '<div class="fxr ' + r[2] + '"><span>' + r[0] + '</span><b>' + r[1] + '</b></div>';
    return h + '</div>';
  };
})(typeof window !== 'undefined' ? window : globalThis);
