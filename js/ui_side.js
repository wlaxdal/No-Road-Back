// NO ROAD BACK - DOM user interface, part 4: the two sidebars.
// Left: the purse, the squad as a grid of cells, whoever is selected.
// Right: speed and menu, the backpack, dispatches and the damage meters behind a button each, and the song.
// Down the left board's inner edge runs the road north: where the column is in this land, and where its lord waits.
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
    $('blog').innerHTML = ic('scroll'); $('bmeter').innerHTML = ic('meter'); $('bfull').innerHTML = ic('full');
    // the box of little pictures under the squad opens everything in effect (on the picture clicked, if one was)
    const box = $('fxbox'); box.dataset.tk = 'fx:all';
    box.addEventListener('click', function (e) { const t = e.target.closest ? e.target.closest('[data-tk]') : null; self.openEffects(t && t !== box ? t.dataset.tk : null); });
    const full = function () { document.removeEventListener('click', full, true); try { if (!document.fullscreenElement) self.fullscreen(); } catch (e) { /* not allowed here */ } };
    document.addEventListener('click', full, true);
    $('rail').addEventListener('click', function (e) { const b = e.target.closest ? e.target.closest('[data-rp]') : null; if (b) self.pickRetry(+b.dataset.rp); });      // a stop lit for a retry (ui_panels.js askRetry)
    this.g.on('start', function () { self.fxSig = null; self.callSig = null; self.log = []; $('blog').classList.remove('new'); self.paceKey = null; self.railKey = null; });
  };
  // set a sidebar element's markup, only when it changes
  P.html = function (id, v) { if (this.cache[id] !== v) { this.cache[id] = v; $(id).innerHTML = v; } };

  // ================================================================ speed and pause: slower, faster, pause
  // faster: 1x, 2x, 3x and round to 1x again; slower (dir -1): a step down to half speed, and round to 1x again. Half
  // speed slows the music with it. At a stop nothing moves, so there they only pick the speed.
  P.cyclePace = function (dir) {
    if (!this.g.run || this.modalOpen) return;
    const s = this.speed;
    this.speed = dir < 0 ? (s > 1 ? s - 1 : s === 1 ? 0.5 : 1) : (s < 1 || s >= this.maxSpeed ? 1 : s + 1);
  };
  const PACE = ['sp1', 'sp2', 'sp3'];
  // Recall (under the backpack): every soldier back to their post at once. On the march only, even paused; the bar
  // along its foot refills over BAL.RECALL_CD seconds of the march, and it is full again at every stop.
  P.recallBtn = function () {
    const g = this.g, b = this.el.recall || (this.el.recall = $('brecall'));
    if (!b) return;
    const hd = b.firstElementChild;
    if (!hd.firstChild) {
      hd.innerHTML = ic('recall') + '<b class="rl">Recall</b><span class="rb"><i></i></span>';
      $('binst').innerHTML = ic('rinst') + '<b>Instant</b>'; $('bform').innerHTML = ic('rform') + '<b>Form</b>';
    }
    if ((this.formMenu || this.formPick) && (g.state !== 'march' || !g.run)) this.formEnd();      // the march over while a formation was being picked
    const on = !!(this.formMenu || this.formPick);
    if (on !== this.formLit) { this.formLit = on; $('bform').classList.toggle('on', on); }
    const march = g.state === 'march', t = march && g.recallT > 0 ? g.recallT : 0;
    const st = !march ? 'off' : t > 0 ? 'cool' : 'rdy', q = Math.round((1 - t / BAL.RECALL_CD) * 200) / 200;
    if (st !== this.refSt) { this.refSt = st; b.classList.remove('off', 'cool', 'rdy'); b.classList.add(st); }
    if (q !== this.refQ) { this.refQ = q; b.style.setProperty('--cd', q); }
  };
  // Recall's Instant (R): every soldier back at their post at once, out of any formation taken up with Form
  P.doRecall = function () {
    const g = this.g;
    this.formEnd();
    const n = g.run && g.recall ? g.recall() : 0;
    flash($('binst'), n);
    if (n) A.play('recall', 0);
  };
  const flash = function (b, ok) { if (b) { b.classList.remove('zap', 'no'); void b.offsetWidth; b.classList.add(ok ? 'zap' : 'no'); } };
  // Recall's Form (E; user, 2026-12-23): the game stops and a little menu of the six formations (sim.js G.FORMS) opens
  // beside the button, each drawn for the soldiers on their feet as they stand. One picked, the pointer carries it over
  // the field (render.js drawFormPreview), the wheel turns it, and a click sets the squad down in it there, held until
  // the fight is over (Sim.formPlace). Esc, a right click or Form again thinks better of it, for nothing.
  P.openForm = function () {
    const g = this.g, self = this;
    if (this.formMenu || this.formPick) { this.formEnd(); return; }
    const us = g.run && g.state === 'march' && g.canRecall() && !this.modalOpen && !this.sac ? g.sim.squadUp() : [];
    if (!us.length) { flash($('bform'), false); return; }
    this.select(null, true); this.showTip(null);
    this.formWasPaused = this.paused; this.paused = true; this.formMenu = true;
    const m = this.el.fmenu || (this.el.fmenu = $('formmenu')), lay = G.FORMS.map(function (f) { return G.formLayout(f.id, us); });
    let sc = 0.2;      // one scale for all six, so their sizes can be weighed against each other
    for (const pts of lay) { const b = box(pts); sc = Math.min(sc, (ART_W - 8) / b.w, (ART_H - 16) / b.h); }
    let h = '<div class="fmh">Form</div><div class="fmg">';
    G.FORMS.forEach(function (f, i) { h += '<button class="fmt" data-i="' + i + '">' + formArt(lay[i], sc) + '<b>' + f.name + '</b><span>' + f.hint + '</span></button>'; });
    m.innerHTML = h + '</div><div class="fmf">Then click the field. Wheel turns it.</div>';
    m.classList.remove('hidden');
    m.querySelectorAll('.fmt').forEach(function (t) { t.onclick = function () { self.formChoose(+t.dataset.i); }; });
    // just inside the field's right edge, its foot level with Recall's (set by its corner: it pops in from a little smaller)
    const SW = G.stageW || CFG.STAGE_W, z = G.uiZoom || 1, rc = this.el.stage.getBoundingClientRect(), s = rc.width / SW || 1;
    const br = $('brecall').getBoundingClientRect(), by = Math.min(CFG.H - 6, (br.bottom - rc.top) / s);
    m.style.right = Math.round(((SW - CFG.W) / 2 + 8) / z) + 'px'; m.style.bottom = Math.round((CFG.H - by) / z) + 'px';
    A.play('ui_open', 0);
  };
  P.formChoose = function (i) {
    const f = G.FORMS[i];
    if (!f || !this.formMenu) return;
    this.formMenu = false; this.el.fmenu.classList.add('hidden');
    const fp = this.formPick = this.R.ui.formPick = { id: f.id, ang: 0, x: 0, y: 0, on: false };
    if (!this.ptrTouch) this.formAt(fp, { clientX: this.px, clientY: this.py });      // under the pointer at once (a finger shows it where it next touches)
    this.el.stage.classList.add('placing');
    A.play('ui_pick', 0);
  };
  // the pointer's place on the field, for the formation it carries (false when it is off the field)
  P.formAt = function (fp, e) {
    const rc = this.el.cv.getBoundingClientRect(), R = this.R;
    fp.on = e.clientX >= rc.left && e.clientX <= rc.right && e.clientY >= rc.top && e.clientY <= rc.bottom;
    if (fp.on) { const q = this.fieldXY(e); fp.x = (q.x - CFG.W / 2) / R.zoom + CFG.W / 2; fp.y = q.y / R.zoom + R.camY; }
    return fp.on;
  };
  // the pointer while a formation is carried (ui.js ptr): a click sets it down (a finger, as it lifts), a right click
  // gives it up
  P.formPtr = function (kind, e, onCv, touch) {
    const fp = this.formPick;
    if (kind === 'cancel') { fp.on = false; return; }
    const on = this.formAt(fp, e);
    if (!on || !onCv && !touch) return;
    if (kind === 'down' && e.button === 2) { this.formEnd(); return; }
    if (touch ? kind === 'up' : kind === 'down' && e.button === 0) this.formSet();
  };
  // the wheel turns it a twelfth of a half turn at a time, clockwise as it rolls toward the player
  P.formTurn = function (e) {
    const fp = this.formPick, d = e.deltaMode === 1 ? e.deltaY * 33 : e.deltaY;
    this.formWheel = (d * (this.formWheel || 0) > 0 ? this.formWheel : 0) + d;
    if (Math.abs(this.formWheel) < 50) return;
    fp.ang = (fp.ang + Math.sign(this.formWheel) * Math.PI / 12) % (2 * Math.PI);
    this.formWheel = 0;
  };
  P.formSet = function () {
    const g = this.g, fp = this.formPick;
    const n = fp && fp.on ? g.formRecall(fp.id, fp.x, fp.y, fp.ang) : 0;
    this.formEnd();
    flash($('bform'), n);
    if (n) A.play('recall', 0);
  };
  P.formEnd = function () {
    if (!this.formMenu && !this.formPick) return;
    this.formMenu = false; this.formPick = this.R.ui.formPick = null; this.formWheel = 0;
    if (this.el.fmenu) this.el.fmenu.classList.add('hidden');
    this.el.stage.classList.remove('placing');
    this.paused = !!this.formWasPaused;      // as it was before Form (or as the player set it since)
  };
  // a formation drawn small for its tile in the menu: the soldiers as dots to one scale (front liners in parchment, the
  // rest in Recall's blue) under a chevron for the front
  const ART_W = 104, ART_H = 72;
  function box(pts) {
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    for (const q of pts) { x0 = Math.min(x0, q.x - q.u.r); x1 = Math.max(x1, q.x + q.u.r); y0 = Math.min(y0, q.y - q.u.r); y1 = Math.max(y1, q.y + q.u.r); }
    return { x: (x0 + x1) / 2, y: (y0 + y1) / 2, w: Math.max(1, x1 - x0), h: Math.max(1, y1 - y0) };
  }
  function formArt(pts, sc) {
    const b = box(pts), cx = ART_W / 2, cy = 12 + (ART_H - 12) / 2;
    let h = '<svg class="fma" viewBox="0 0 ' + ART_W + ' ' + ART_H + '"><path class="fmv" d="M' + (cx - 7) + ' 9l7-5.5 7 5.5"/>';
    for (const q of pts) {
      h += '<circle class="' + (G.frontOf(q.u) <= 2 ? 'f' : 'b') + '" cx="' + (cx + (q.x - b.x) * sc).toFixed(1) + '" cy="' + (cy + (q.y - b.y) * sc).toFixed(1) + '" r="' + Math.max(2.4, q.u.r * sc).toFixed(1) + '"/>';
    }
    return h + '</svg>';
  }
  P.paceIcon = function () {
    const halt = (this.paused || this.halt) && this.g.state === 'march', s = this.speed, slow = s < 1, k = 'p' + s + (halt ? 'h' : '');
    if (k === this.paceKey) return;
    this.paceKey = k;
    // the speed in force is written under the button that set it: half under the slower, the rest under the faster
    const lab = '<b class="spd">' + (slow ? '&frac12;' : s) + '&times;</b>';
    const bs = $('bslow'); bs.innerHTML = ic('slow') + (slow ? lab : ''); bs.classList.toggle('lab', slow);
    const bp = $('bpace'); bp.innerHTML = ic(PACE[Math.max(1, Math.min(3, Math.round(s))) - 1]) + (slow ? '' : lab); bp.classList.toggle('lab', !slow);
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
    const el = this.el.rail || (this.el.rail = $('rail')), g = this.g, self = this;
    if (!el || !g.run) return;
    const s = this.railState(), N = BAL.LEGS_PER_BIOME, ia = G.ItemArt;
    // a fallen squad choosing where to retry from (ui_panels.js askRetry): each place it may go back to is lit, by the roads
    // done there counted from the land's first - 0, where the land began, at the foot of the rail; 1 to 4, its stops
    const pick = g.fallAsk && this.retryPick != null ? g.ckpts || [] : null, first = s.n - s.li, rp = {};
    if (pick) pick.forEach(function (c, i) { const p = c.legs - first; if (p >= 0 && p < N) rp[p] = i; });
    const key = s.land.id + '|' + s.n + '|' + s.stop + '|' + s.lord + '|' + s.stops.join(',') + '|' + s.dz.join('') + '|' + (pick ? Object.keys(rp).join('.') + '@' + this.retryPick : '');
    if (key !== this.railKey) {
      this.railKey = key; this.railAt = -1;
      let h = '<div class="rtrk">';
      // one length of the bar for each road of the land, in the colour of that road's danger: green, amber, red
      for (let j = 0; j < N; j++) h += '<i class="rfill d' + s.dz[j] + '" style="bottom:' + j * 100 / N + '%;height:' + 100 / N + '%' + (j < s.li ? ';transform:none' : '') + '"></i>';
      h += '<i class="rpw"><i class="rpen"></i></i>';
      const lit = function (r) { return r == null ? '' : ' rp' + (r === self.retryPick ? ' on' : ''); };
      s.stops.forEach(function (x, j) {
        const at = ' style="bottom:' + (j + 1) * 100 / N + '%"', r = rp[j + 1];
        if (x[0] === 'open') { h += '<b class="rn open"' + at + '></b>'; return; }
        const pic = x[1] === '?' ? G.icon('question') : x[1] && ia ? ia.poiImg(x[1], 14) : '';
        h += '<b class="rn ' + x[0] + lit(r) + '"' + at + (r != null ? ' data-rp="' + r + '" data-tk="retry:' + r + '"' : ' data-tk="stop:' + x[0] + '.' + x[1] + '"') + '>' + pic + '</b>';
      });
      if (rp[0] != null) h += '<b class="rn base' + lit(rp[0]) + '" style="bottom:0%" data-rp="' + rp[0] + '" data-tk="retry:' + rp[0] + '">' + this.retryPic(pick[rp[0]], 14) + '</b>';      // where the land began
      el.innerHTML = h + '<b class="rlord ' + s.lord + '" style="bottom:100%" data-tk="lord:' + s.lord + '">' + G.icon('crown') + '</b></div>';
      el.classList.toggle('stop', s.stop); el.classList.toggle('pick', !!pick);
      this.railFill = el.querySelectorAll('.rfill')[s.li]; this.railPen = el.querySelector('.rpw');
    }
    const at = Math.round(s.at * 1000) / 10;
    if (at !== this.railAt) { this.railAt = at; this.railFill.style.transform = 'scaleY(' + s.f.toFixed(3) + ')'; this.railPen.style.transform = 'translateY(' + -at + '%)'; }      // by transform: nothing is laid out or painted again
  };
  P.railTip = function (kind, id) {
    if (kind === 'retry') { const c = (this.g.ckpts || [])[+id]; return c ? '<h4>' + this.retryName(c) + '</h4><div>' + (+id === this.retryPick ? 'Picked to retry from' : 'Pick to retry from here') + '</div>' : ''; }
    const s = this.railState(), boss = G.ENEMIES[s.land.boss];
    const away = s.lord === 'beaten' ? 'beaten' : s.lord === 'now' ? 'this road' : s.left ? s.left + (s.left === 1 ? ' stop away' : ' stops away') : 'next road';
    // the lord's own card, as the Compendium shows it, with how far off it is (user, 2026-12-23)
    if (kind === 'lord') return boss && G.uih.foeTip ? G.uih.plainly(function () { return G.uih.foeTip(boss); }) + '<div class="rlaway">' + away.charAt(0).toUpperCase() + away.slice(1) + '</div>' : '<h4>' + (boss ? boss.name : 'The lord') + '</h4><div>' + away.charAt(0).toUpperCase() + away.slice(1) + '</div>';
    if (kind === 'stop') {
      const d = id.indexOf('.'), D = G.POI[id.slice(d + 1)];
      return '<h4>' + (D ? D.name : 'Unknown stop') + '</h4><div>' + ({ past: 'Passed', here: 'You are here', next: 'Next stop' }[id.slice(0, d)] || '') + '</div>';
    }
    return '<h4>' + s.land.name + ' <span class="dim">&middot; Road ' + (s.n + 1) + '</span></h4><div>Lord: ' + away + '</div>';
  };

  // ================================================================ the squad: twelve cells, three wide (more while sellswords march with it)
  // A cell for every squad place. A soldier that stands across two posts takes two places (user, 2026-12-19): one tall
  // cell, two rows high, its portrait as wide as the cell. The tall ones are laid out first (CSS order), so that any
  // twelve places always pack into the four rows. A place just won from a lord stays shut until its mark lands (capHold)
  P.renderRoster = function () {
    const g = this.g, ro = g.run.roster, cap = Math.max(1, g.cap - (this.capHold || 0));
    let hired = 0, sig = cap + ':';
    for (const u of ro) { sig += u.id + ','; if (u.temp) hired++; }
    if (sig !== this.rosterSig) {      // (a sellsword is never one of the wide ones' two places: it counts as one cell)
      this.rosterSig = sig;
      let h = '', used = 0;
      for (const u of ro) {
        const f = face(u.def.id, 48), two = !u.temp && G.placesOf(u.def) > 1;
        h += '<div class="sc' + (two ? ' tall' : '') + '" data-u="' + u.id + '" data-tk="unit:' + u.id + '">' + (f ? '<img alt="" src="' + (two ? face(u.def.id, 96) || f : f) + '">' : '<i style="background:' + u.def.color + '"></i>') + '<em><b></b><s></s></em></div>';
        used += two ? 2 : 1;
      }
      const n = Math.max(BAL.MAX_CAP, used);
      for (let i = used; i < n; i++) h += '<div class="sc ' + (i < cap + hired ? 'none' : 'lock') + '"></div>';
      this.el.roster.innerHTML = h;
      this.el.roster.parentNode.style.setProperty('--srows', Math.ceil(n / 3));
      this.rosterEls = Array.prototype.slice.call(this.el.roster.querySelectorAll('.sc[data-u]'));
      this.rosterState = [];
    }
    const rui = this.R.ui;
    for (let i = 0; i < ro.length; i++) {
      const u = ro[i], el = this.rosterEls[i];
      if (!el) continue;
      const base = u.baseMaxHp || u.maxHp || 1;
      const hp = u.down ? 0 : Math.round(Math.max(0, Math.min(1, u.hp / base)) * 20), sc = Math.round(Math.min(1, u.scar) * 20);
      const cls = 'sc' + (!u.temp && G.placesOf(u.def) > 1 ? ' tall' : '') + (u.down ? ' down' : '') + (u.scar >= CFG.DOWN_SCAR ? ' grave' : '') + (u.affl.length ? ' affl' : '') + (u.temp ? ' temp' : '') + (u === this.sel ? ' sel' : '') +
        (rui.dropU === u || rui.dropAll ? ' drop' : '') + (rui.sac && !u.temp ? ' sac' : '');      // an item from the backpack is held over this portrait (or over the list, for one that works on all)
      const st = hp + '|' + sc + '|' + cls;
      if (this.rosterState[i] === st) continue;
      this.rosterState[i] = st;
      el.className = cls;
      const bar = el.lastChild;
      bar.firstChild.style.width = hp * 5 + '%'; bar.lastChild.style.width = sc * 5 + '%';
    }
  };

  // ================================================================ the summons: three slots under the squad
  // One is open from the start, the second once the third lord has fallen, the third after the sixth. A token in a slot
  // waits for a battle: dragged onto the field, its summons comes up where it is let go. A click only picks it, on the
  // road or at a stop, to show its card (user, 2026-12-18: no calling up with a click).
  P.renderCalls = function () {
    const g = this.g, run = g.run, box = this.el.sums;
    if (!run || !box) return;
    const calls = run.calls || [], open = g.callSlots(), live = !g.callBlock(), sel = this.callSel;
    const sig = open + ':' + (live ? 1 : 0) + ':' + calls.join(',') + ':' + (sel == null ? '' : sel);
    if (sig === this.callSig) return;
    this.callSig = sig;
    let h = '';
    for (let i = 0; i < 3; i++) {
      const id = calls[i], d = id && G.UNITS[id];
      if (!d) { h += '<div class="cs none"></div>'; continue; }
      const f = H.face(id, 52);
      h += '<div class="cs full' + (live ? ' live' : '') + (i === sel ? ' sel' : '') + '" data-slot="' + i + '" data-tk="call:' + i + '" style="--tc:' + H.TC(d.tier) + '">' + (f ? '<img alt="" src="' + f + '">' : '<i style="background:' + d.color + '"></i>') + '</div>';
    }
    box.innerHTML = h;
    if (!this.callBound) this.bindCalls();
  };
  P.bindCalls = function () {
    const self = this, box = this.el.sums;
    this.callBound = true;
    let d = null;
    const drop = function () { if (d && d.ghost) d.ghost.remove(); const c = box.querySelector('.cs.lift'); if (c) c.classList.remove('lift'); d = null; self.grip = false; self.R.ui.callAt = null; };
    // where on the field the pointer is, if it is over the field at all: in the field's own coordinates, for in a battle
    // the view slides up the road and draws back (as the renderer's slotAt and unitAt read it)
    const onField = function (e) {
      const rc = self.el.cv.getBoundingClientRect();
      if (e.clientX < rc.left || e.clientX > rc.right || e.clientY < rc.top || e.clientY > rc.bottom) return null;
      const q = self.fieldXY(e), R = self.R;
      return { x: (q.x - CFG.W / 2) / R.zoom + CFG.W / 2, y: q.y / R.zoom + R.camY };
    };
    box.addEventListener('pointerdown', function (e) {
      const c = e.target.closest ? e.target.closest('.cs[data-slot]') : null;
      if (!c || e.button > 0) return;
      d = { slot: +c.dataset.slot, x: e.clientX, y: e.clientY, moved: false, ghost: null };
      try { box.setPointerCapture(e.pointerId); } catch (err) { /* older browsers */ }
    });
    box.addEventListener('pointermove', function (e) {
      if (!d) return;
      if (!d.moved && Math.abs(e.clientX - d.x) + Math.abs(e.clientY - d.y) > 8) {
        d.moved = true; self.showTip(null); self.grip = true;      // the march holds while it is dragged (main.js)
        const src = box.querySelector('.cs[data-slot="' + d.slot + '"]'), im = src && src.querySelector('img');
        if (src) src.classList.add('lift');
        if (im) { d.ghost = im.cloneNode(); d.ghost.className = 'bagghost'; const r = im.getBoundingClientRect(); d.ghost.style.width = r.width + 'px'; d.ghost.style.height = r.height + 'px'; document.body.appendChild(d.ghost); }
      }
      if (d.ghost) { d.ghost.style.left = e.clientX + 'px'; d.ghost.style.top = e.clientY + 'px'; }
      if (d.moved) {      // where it would arrive, drawn on the field under the pointer
        const p = onField(e), id = self.g.run.calls && self.g.run.calls[d.slot], u = id && G.UNITS[id];
        self.R.ui.callAt = p && u ? { x: p.x, y: p.y, r: u.r, c: H.TC(u.tier), ok: !self.g.callBlock() } : null;
      }
    });
    box.addEventListener('pointerup', function (e) {
      if (!d) return;
      const was = d, p = was.moved ? onField(e) : null;
      drop();
      if (!was.moved) self.pickCall(was.slot);      // picked, to be looked at (or sold, at a stop)
      else if (p) self.callUp(was.slot, p.x, p.y);
    });
    box.addEventListener('pointercancel', drop);
    box.addEventListener('lostpointercapture', function () { if (d && d.moved) drop(); });      // (a release that never came would hold the march)
    window.addEventListener('blur', function () { if (d) drop(); });
  };
  // a click on a token picks it, on the road or at a stop: its card (with Sell at a stop) shows where a picked soldier's
  // does; a second click lets it go
  P.pickCall = function (i) {
    const was = this.callSel;
    this.select(null);                // whoever was picked is let go, a soldier or a token
    if (was === i) return;
    this.callSel = i; this.callSig = null;
    A.play('ui_unit', 0);
    this.renderCalls(); this.selH = null; this.renderSel();
  };
  P.callUp = function (i, x, y) {
    const r = this.g.callUp(i, x, y);
    if (r === true) {      // its sound and light come with it onto the field
      const cs = this.callSel;      // a picked token goes with its summons, or moves up a slot with the rest
      if (cs != null) { this.callSel = cs === i ? null : cs > i ? cs - 1 : cs; this.selH = null; this.renderSel(); }
      this.callSig = null; this.renderCalls(); this.showTip(null); return true;
    }
    this.toast(r === 'calm' ? 'Only in battle.' : 'Nothing to call up.', 'bad'); A.play('deny', 0);
    return false;
  };

  // how many march, of how many places (one more for every lord slain)
  P.squadCount = function () {
    const g = this.g;
    let hired = 0; for (const u of g.run.roster) if (u.temp) hired++;
    this.html('capv', G.icon('person', 'cico') + '<b>' + g.headcount() + '/' + Math.max(1, g.cap - (this.capHold || 0)) + '</b>' + (hired ? ' <i>+' + hired + '</i>' : ''));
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
    return;      // (the song and the dispatches are no longer shown here: user, 2026-12-19)
    const panel = this.el.modal.querySelector('.panel'), body = panel && panel.querySelector('.pbody');
    if (!body) return;
    panel.style.width = '800px';
    // the song, with the next and the last of this land's
    const song = document.createElement('div'); song.className = 'songrow';
    const name = function () { const n = A.now; return !A.ctx ? 'Music starts on your first click' : !A.on ? 'Music off' : !n ? '' : n.fight ? n.fight + ' (battle)' : n.tune; };
    song.innerHTML = '<button class="npb back" title="Previous song">' + ic('play') + '</button><span>&#9834; ' + esc(name()) + '</span><button class="npb" title="Next song">' + ic('play') + '</button>';
    const bs = song.querySelectorAll('button'), turn = function (d) { return function () { A.init(); if (A.skip(d)) song.querySelector('span').textContent = '♪ ' + name(); }; };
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

  // ================================================================ the Metrics (damage, healing and damage taken, by source): this battle and the whole march, side by side
  P.openMeters = function () {
    const g = this.g, self = this;
    if (!g.run || g.state === 'menu') return;      // (also from the defeat screen: user, 2026-12-20)
    this.openModal();
    const b = this.meterRows('b'), r = this.meterRows('r');
    this.el.modal.innerHTML = '<div class="panel" style="width:800px"><div class="phead"><h2>Metrics</h2></div><div class="pbody"><div class="mkey">' + b.head + '</div><div class="meters">' +
      '<div><div class="sec">' + (g.sim.combat && g.state !== 'over' ? 'This battle' : 'Last battle') + '</div><div class="mcol">' + b.rows + '</div></div>' +
      '<div><div class="sec">Whole march</div><div class="mcol">' + r.rows + '</div></div>' +
      '</div></div><div class="pfoot"><span class="sp"></span><button class="btn primary" data-a="close">Close</button></div></div>';
    this.mhandlers = { close: function () { self.closeModal(); } };
  };

  // ================================================================ everything in effect (shown with the relics)
  // under the squad: one small picture for everything in effect - items at work, burdens, road conditions, every relic.
  // However many there are, the pictures shrink to fit the box (user, 2026-12-18): 26px while they fit, smaller as they
  // grow in number, down to 16px; past that the last place says how many more (the Status panel shows them all)
  const FX_MAX = 26, FX_MIN = 16;
  const fxFit = function (n, w, h) {      // the largest tiles at which n fit in w x h, or as many as fit at the smallest
    let best = null;
    for (let s = FX_MAX; s >= FX_MIN; s--) {      // (four to a row at 33px was tried and sent back as too large: user, 2026-12-19)
      const g = s > 20 ? 4 : 3, cap = Math.max(1, Math.floor((w + g) / (s + g))) * Math.max(1, Math.floor((h + g) / (s + g)));
      if (!best || cap > best.n) best = { s: s, g: g, n: cap };
      if (cap >= n) break;
    }
    return best;
  };
  // counters (user, 2026-12-21): a round pip for each, a wide one for every five
  const pipsOf = function (n) { return n > 0 ? '<span class="cnt' + (n > 5 && n % 5 ? ' two' : '') + '">' + '<i></i>'.repeat(n > 5 ? n % 5 : n) + (n > 5 ? '<u></u>' + '<i class="v"></i>'.repeat(Math.floor(n / 5)) : '') + '</span>' : ''; };
  const bag0 = P.renderBag;
  P.renderBag = function () { bag0.call(this); this.renderEffects(); };
  P.renderEffects = function () {
    const g = this.g, sim = g.sim, run = g.run, ia = G.ItemArt, it = [];
    if (!ia) return;
    for (const id in sim.boons) it.push(['boon:' + id, ia.icon(id, 44), Math.ceil(sim.boons[id]), 'live']);
    for (const u of run.roster) if (u.temp) it.push(['unit:' + u.id, face(u.def.id, 44), '', 'stage', H.typeTag(u.def)]);      // a sellsword, its type on it
    const m = run.mods || {};
    if (run.collect) it.push(['mod:collect', ic('swords'), run.collect > 1 ? run.collect : '', 'bad']);
    if (m.ambush > 0) it.push(['mod:ambush', ic('swords'), m.ambush, 'bad']);
    if (m.comet > 0) it.push(['mod:comet', ic('star'), m.comet, 'bad']);
    if (m.escort > 0) it.push(['mod:escort', ic('person'), '', 'stage']);
    for (const o of run.debts) it.push(['gold:debt:' + o.id, ic('coin'), Math.max(0, o.due - run.legsDone), 'bad']);      // each debt, its roads to go
    for (const o of run.invests) it.push(['gold:invest:' + o.id, ic('coin'), Math.max(0, o.due - run.legsDone), 'stage']);     // each investment, its roads to go
    const b = run.bless || {};
    if (G.BLESS.some(function (x) { return b[x.k]; })) it.push(['bless:all', G.icon('star', '', G.ICON_TINT.star), '', '', pipsOf(run.blessN || 0)]);     // shrine blessings, for good, and a counter for each one earned
    for (const e of G.relicGroups(run.relics)) { const r = e.r, d = G.RELICS[r.id], left = d.timer > 0 && r.c < d.timer ? d.timer - r.c : 0; it.push(['relic:' + e.k, ia.relicIcon(r.id, 44, G.pactDone(r)), left || '', left ? 'bad' : '', e.n > 1 ? pipsOf(e.n) : '']); }      // (a pact fulfilled more than once: one place, a counter for each)
    const hold = this.fxHold || {};       // places kept empty while their picture is on its way (a fulfilled pact: ui_stop.js pactShow)
    // the room in the box (in its own pixels, as a long phone's zoomed sidebar measures them too): it changes with the
    // window, and while a lord's bar stands above it
    const box = this.el.fxbox || (this.el.fxbox = $('fxbox')), bw = box.clientWidth, bh = box.clientHeight;
    let sig = bw + 'x' + bh + '|';
    for (const e of it) sig += e[0] + e[2] + e[3] + (e[4] || '') + (hold[e[0]] ? '~' : '') + '|';
    if (sig === this.fxSig) return;
    this.fxSig = sig;
    let fit = { s: FX_MAX, g: 4, n: Infinity };      // (not laid out yet: as they were)
    if (bw > 0 && bh > 0) { const cs = getComputedStyle(box); fit = fxFit(it.length, bw - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight), bh - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom)); }
    const shown = it.length > fit.n ? it.slice(0, fit.n - 1) : it;
    let h = '';
    for (const e of shown) h += '<div class="fxi ' + e[3] + (hold[e[0]] ? ' hold' : '') + '" data-tk="' + e[0] + '">' + (e[1].indexOf('data:') === 0 ? '<img alt="" src="' + e[1] + '">' : '<em>' + e[1] + '</em>') + (e[2] !== '' ? '<b>' + e[2] + '</b>' : '') + (e[4] || '') + '</div>';
    if (shown.length < it.length) h += '<div class="fxi more"><em>+' + (it.length - shown.length) + '</em></div>';      // (a click on it opens them all, as on the box)
    const el = this.el.effects;
    el.style.setProperty('--fs', fit.s + 'px'); el.style.setProperty('--fg', fit.g + 'px');
    el.innerHTML = h;
  };

  // ================================================================ everything in effect, in one panel titled Status: a click on that box opens it
  // Grouped by how long it lasts (seconds, to the next stop, a few stages, for good: blessings, relics, then the wagers in a
  // section of their own, the user's wish of 2026-12-17), then the summons in their slots, the
  // squad as the left sidebar shows it, and the fallen. The edge of each card says whom it serves: green for you, red against
  // you, amber both ways. A summons or a soldier shows its card under the pointer (tk: its tooltip's key).
  const stg = function (n) { return n + (n === 1 ? ' road' : ' roads'); };
  const bare = function (s) { return String(s).replace(/ for [\d.]+s$/, ''); };     // an item's line, less how long: the badge says that
  const glyph = function (k, col) { return G.icon(k, '', col || G.ICON_TINT[k]); };
  const efCard = function (k, cls, pic, name, text, left, bar, note, tk) {
    return '<div class="efc ' + cls + '" data-k="' + k + '"' + (tk ? ' data-tk="' + tk + '"' : '') + '><div class="efp">' + pic + '</div><div class="eft"><h4>' + name + '</h4>' + (text ? '<p>' + text + '</p>' : '') + (note ? '<div class="efn">' + note + '</div>' : '') + '</div>' +
      (left ? '<b class="efd">' + left + '</b>' : '') + (bar != null ? '<i class="efb" style="width:' + (Math.max(0, Math.min(1, bar)) * 100).toFixed(0) + '%"></i>' : '') + '</div>';
  };
  const EFSEC = { now: 'Right now', stop: 'Until the next stop', soon: 'Next few roads', bless: 'Blessings', relic: 'Relics', wager: 'Vintages', sum: 'Summons', squad: 'Squad', fallen: 'Fallen' };
  P.openEffects = function (focus) {
    const g = this.g, self = this;
    if (!g.run || g.state === 'menu' || g.state === 'over') return;
    const run = g.run, sim = g.sim, ia = G.ItemArt, m = run.mods || {}, b = run.bless || {};
    const item = function (id) { return ia ? ia.img(id, 40, 'efi') : glyph('flask'); };
    const who = function (u) { const s = face(u.def.id, 40); return s ? H.tagged('<img class="efi" alt="" src="' + s + '">', u.def) : glyph('person'); };      // its type on it
    const sec = { now: [], stop: [], soon: [], bless: [], relic: [], wager: [], sum: [], squad: [], fallen: [] };
    const add = function (s, k, cls, pic, name, text, left, bar, note, tk) { sec[s].push(efCard(k, cls, pic, name, text, left, bar, note, tk)); };
    // items at work, for seconds
    for (const id in sim.boons) { const c = G.CONSUMABLES[id]; add('now', 'boon:' + id, id === 'berserk' ? 'ev' : 'good', item(id), c.name, bare(c.fx), Math.ceil(sim.boons[id]) + 's', sim.boons[id] / (c.dur || 1)); }
    for (const u of sim.units) if (u.team === 0 && !u.dead && u.tonicT > 0) { const c = G.CONSUMABLES.tonic; add('now', 'tonic:' + u.id, 'good', item('tonic'), c.name, bare(c.fx).replace(/^One /, u.name + ' '), Math.ceil(u.tonicT) + 's', u.tonicT / c.dur); }
    // until the next stop
    for (const u of run.roster) if (u.temp) add('stop', 'unit:' + u.id, 'good', who(u), 'Sellsword', u.name + ' the ' + G.kindName(u.def), 'Next stop');
    if (m.escort > 0) add('stop', 'mod:escort', 'ev', glyph('person', '#e3a94a'), 'Caravan escort', '+25% enemies' + (m.escortPay ? ', +' + m.escortPay + ' gold on arrival' : ''), 'Next stop');
    // the next few stages
    if (run.collect) add('soon', 'mod:collect', 'bad', glyph('swords', '#ff9a80'), 'Collectors', 'The Moneylender\'s men' + (run.collect > 1 ? ', ' + run.collect + ' bands' : '') + '. They carry no gold', 'Next road');
    if (m.ambush > 0) add('soon', 'mod:ambush', 'bad', glyph('swords', '#ff9a80'), 'Hunted', 'More warbands, led by champions', stg(m.ambush));
    if (m.comet > 0) add('soon', 'mod:comet', 'ev', glyph('star'), 'The Comet', '+20% enemies, +50% gold', stg(m.comet));
    for (const o of run.debts) add('soon', 'gold:debt:' + o.id, 'bad', glyph('coin'), 'Debt', o.amt + ' gold due. Unpaid: the collectors come', o.due > run.legsDone ? stg(o.due - run.legsDone) : 'Due now');
    for (const o of run.invests) add('soon', 'gold:invest:' + o.id, 'good', glyph('coin'), 'Investment', 'Returns ' + o.amt + ' gold', stg(Math.max(0, o.due - run.legsDone)));
    // for good: blessings, then every relic (a pact under its burden is red until it pays), the wagers apart
    for (const x of G.BLESS) if (b[x.k]) add('bless', 'bless:all', 'good', glyph(x.ico), G.blessText(x.k, b[x.k]), 'All soldiers');
    for (const e of G.relicGroups(run.relics)) {
      const r = e.r, d = G.RELICS[r.id];
      const live = G.relicLive(r, run) || {}, c = r.c || 0, wait = d.timer > 0 && c < d.timer;
      let cls = 'good', note = live.now ? 'Now: ' + live.now : '';
      if (d.kind === 'pact') { if (wait) cls = 'bad'; else note = 'Fulfilled'; }
      else if (live.neg) cls = 'ev';
      add(d.kind === 'invest' ? 'wager' : 'relic', 'relic:' + e.k, cls, ia ? ia.relicImg(r.id, 40, 'efi', G.pactDone(r)) : glyph('relic'), d.name + (e.n > 1 ? ' &times;' + e.n : ''), e.n > 1 ? G.pactSum(r.id, e.n) : G.relicText(r), wait ? stg(d.timer - c) : '', wait ? c / d.timer : null, note);
    }
    // the summons waiting in their slots, each with its card under the pointer
    (run.calls || []).forEach(function (id, i) {
      const d = id && G.UNITS[id]; if (!d) return;
      const s = H.face(d.id, 40);      // its token, as in the slot
      add('sum', 'call:' + i, 'good', s ? H.tagged('<img class="efi" alt="" src="' + s + '">', d) : glyph('person'), d.name, '<span style="color:' + H.TC(d.tier) + '">Summons &middot; ' + G.SUM_ROLE[d.sum].name + '</span>', '', null, '', 'call:' + i);
    });
    // the squad, as the left sidebar shows it: a portrait, its name, health over scars, a mark for afflictions; its card under the pointer
    for (const u of run.roster) {
      const base = u.baseMaxHp || u.maxHp || 1, hp = u.down ? 0 : Math.max(0, Math.min(1, u.hp / base)), sc = Math.min(1, u.scar), s = face(u.def.id, 48);
      const cls = 'sc' + (u.down ? ' down' : '') + (u.scar >= CFG.DOWN_SCAR ? ' grave' : '') + (u.affl.length ? ' affl' : '') + (u.temp ? ' temp' : '');
      sec.squad.push('<div class="' + cls + '" data-tk="unit:' + u.id + '">' + (s ? H.tagged('<img alt="" src="' + s + '">', u.def) : '<i style="background:' + u.def.color + '"></i>') +
        '<b class="scn">' + esc(u.name) + '</b><em><b style="width:' + (hp * 100).toFixed(1) + '%"></b><s style="width:' + (sc * 100).toFixed(1) + '%"></s></em></div>');
    }
    // and those who are gone, the latest first, in grey
    for (let i = run.fallen.length - 1; i >= 0; i--) {
      const f = run.fallen[i], d = G.UNITS[f.type], s = d ? face(d.id, 40) : '';
      sec.fallen.push(efCard('fallen:' + i, 'gone', s ? H.tagged('<img class="efi" alt="" src="' + s + '">', d) : glyph('skull'), f.name + ' <small>' + (d ? d.name : f.type) + '</small>', '', 'Road ' + (f.leg + 1), null, '', d ? 'fell:' + i : ''));
    }
    let h = '';
    for (const k in EFSEC) if (sec[k].length) h += '<div class="sec" data-s="' + k + '">' + EFSEC[k] + '</div><div class="' + (k === 'squad' ? 'efsq' : 'efgrid') + '">' + sec[k].join('') + '</div>';
    if (!h) h = '<div class="efnone">' + G.icon('hourglass') + '<h4>Nothing in effect.</h4><p>Items at work, blessings, relics and summons show here.</p></div>';
    this.openModal();
    this.el.modal.innerHTML = '<div class="panel fxp"><div class="phead"><h2>Status</h2></div>' +      // the title alone: no count of what is for or against (user, 2026-12-17)
      '<div class="pbody">' + h + '</div><div class="pfoot"><span class="dim">' + G.icon('person', 'ii') + g.headcount() + '/' + g.cap + '</span><span class="sp"></span><button class="btn primary" data-a="close">Close</button></div></div>';
    this.mhandlers = { close: function () { self.closeModal(); } };
    if (focus) {
      const hit = this.el.modal.querySelectorAll(focus.charAt(0) === '#' ? '[data-s="' + focus.slice(1) + '"]' : '[data-k="' + focus + '"]');       // '#relic': open at that section
      const sect = focus.charAt(0) === '#';
      if (!sect) for (const e of hit) e.classList.add('hl');
      const pb = this.el.modal.querySelector('.pbody'), e0 = hit[0];        // scrolled to the middle of the panel, or a section to its top (both share the panel as offset parent)
      if (e0 && pb) pb.scrollTop = sect ? e0.offsetTop - pb.offsetTop - 6 : e0.offsetTop - pb.offsetTop - (pb.clientHeight - e0.offsetHeight) / 2;
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
