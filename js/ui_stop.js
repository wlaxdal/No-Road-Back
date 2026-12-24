// NO ROAD BACK - DOM user interface, part 3: the backpack, and what a stop looks like.
// Nothing at a stop opens a screen. Whoever can be hired stands on the road; what is for sale floats above it as
// pictures with a price; the roads onward are signposts at the top of the field. A first click on any of them opens a
// small card beside it, a second click does the thing.
(function (root) {
  'use strict';
  const G = root.G, CFG = G.CFG, BAL = G.BAL, A = G.Audio, H = G.uih;
  const P = G.UI.prototype;
  const TC = H.TC, pct = H.pct, coin = H.coin, itemCard = H.itemCard, defStats = H.defStats;
  const KIND = { boon: 'Relic', order: 'Relic', invest: 'Vintage', pact: 'Pact' };
  const KCOL = { boon: '#e3a94a', order: '#e3a94a', invest: '#62c46e', pact: '#b672ea' };
  const FOES = ['Few enemies', 'Some enemies', 'Many enemies'];
  const DCOL = ['#6fd47a', '#e3a94a', '#ff6a5a'];
  const IA = function () { return G.ItemArt; };
  const face = function (id, px) { return (G.Portrait && G.Portrait.icon(id, px)) || ''; };
  const esc = function (s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;'); };

  // a soldier as they stand on the field, the size they are there, facing the column (for those waiting to be hired)
  const figs = {};
  function standing(id) {
    if (figs[id]) return figs[id];
    const d = G.UNITS[id], px = 68, q = 2, cv = document.createElement('canvas'); cv.width = cv.height = px * q;
    const ctx = cv.getContext('2d');
    try {
      ctx.translate(px * q / 2, px * q / 2 + 4); ctx.scale(q * 1.1, q * 1.1);
      G.Fig.draw(ctx, { id: 2, def: d, team: 0, x: 0, y: 0, r: d.r, face: Math.PI / 2, anim: 0, atkT: 9, flash: 0, castA: 0, moving: false, target: null, forge: 0 }, { time: 0.4 }, null, 0, 0);
      return (figs[id] = cv.toDataURL());
    } catch (err) { return (figs[id] = G.Fig.icon(id, 52)); }
  }

  // ================================================================ the backpack (right sidebar)
  // Three cells to a row (user, 2026-12-23: three by four, from two by six), each item drawn to fit its cell: the cell is the
  // item's tile, edged and lit in the colour of its kind, the picture as large as the cell's room allows. Cells tall enough
  // keep a foot under the picture for the count (the usual board and wider ones); wide or short ones carry it in a corner.
  const BAG_COLS = 3, BAG_FOOT = 23;
  const tint = function (hex, a) { const v = parseInt(String(hex).slice(1), 16); return 'rgba(' + (v >> 16 & 255) + ',' + (v >> 8 & 255) + ',' + (v & 255) + ',' + a + ')'; };
  // the room inside a cell, in the backpack's own pixels to a quarter of one, and how many screen pixels make one
  P.bagRoomOf = function (n) {
    const bag = this.el.bag, rows = Math.max(1, Math.ceil(n / BAG_COLS)), c0 = bag.querySelector('.cell'), px = function (s, k) { return parseFloat(s[k]) || 0; };
    let w, h;
    if (c0) { const s = getComputedStyle(c0), bb = s.boxSizing === 'border-box'; w = px(s, 'width') - (bb ? px(s, 'borderLeftWidth') + px(s, 'borderRightWidth') : 0); h = px(s, 'height') - (bb ? px(s, 'borderTopWidth') + px(s, 'borderBottomWidth') : 0); }
    else { const s = getComputedStyle(bag); w = (px(s, 'width') - (BAG_COLS - 1) * px(s, 'columnGap')) / BAG_COLS - 2; h = (px(s, 'height') - (rows - 1) * px(s, 'rowGap')) / rows - 2; }
    const ow = bag.offsetWidth, r = bag.getBoundingClientRect(), q = ow > 0 ? Math.max(1, Math.min(4, Math.round(r.width / ow * (root.devicePixelRatio || 1) * 4) / 4)) : 2;
    w = Math.max(0, Math.floor(w * 4) / 4); h = Math.max(0, Math.floor(h * 4) / 4);
    return { w: w, h: h, q: q, foot: h - BAG_FOOT >= w * 0.7 };      // (room for the foot and still a picture near the width of the cell)
  };
  P.renderBag = function () {
    const g = this.g, run = g.run, sim = g.sim, hold = this.bagHold || {};      // hold: how many of an item are still on their way here (lootFx)
    const slots = g.syncSlots().map(id => id && (run.cons[id] || 0) - (hold[id] || 0) > 0 ? id : null);
    const room = this.bagRoomOf(slots.length);
    let sig = room.w + 'x' + room.h + '@' + room.q + (room.foot ? 'f' : '') + '|';
    const st = slots.map(function (id) {
      if (!id) { sig += '-,'; return null; }
      const off = g.itemBlock(id), live = !!(sim.boons[id] > 0);
      sig += id + ((run.cons[id] || 0) - (hold[id] || 0)) + off + (live ? 'L' : '') + ',';
      return { off: off, live: live };
    });
    if (sig === this.bagSig) return;
    this.bagSig = sig;
    let h = '';
    const ia = IA();
    slots.forEach(function (id, i) {
      if (!id) { h += '<div class="cell none" data-slot="' + i + '"></div>'; return; }
      const c = G.CONSUMABLES[id], s = st[i], cat = G.CONS_CATS[c.cat], col = s.off ? '#665d52' : cat ? cat.col : '#8a94b8';      // (one that cannot be used now: dulled, edge and all)
      const pic = ia ? ia.slot(id, room.w, room.h, room.q, room.foot ? BAG_FOOT : 0) : '';
      h += '<div class="cell k-now' + (s.off ? ' off' : '') + (s.live ? ' live' : '') + '" data-slot="' + i + '" data-id="' + id + '" data-tk="cons:' + id + '" style="--cc:' + col + ';--cg:' + tint(col, s.off ? 0.12 : 0.3) + '">' +
        (pic ? '<img alt="" src="' + pic + '">' : ia ? '' : '<span>' + c.name + '</span>') + '<b>&times;' + ((run.cons[id] || 0) - (hold[id] || 0)) + '</b></div>';
    });
    this.el.bag.innerHTML = h;
    this.el.bag.classList.toggle('foot', room.foot);
    this.el.bag.parentNode.style.setProperty('--rows', Math.ceil(slots.length / BAG_COLS));
    if (!this.bagBound) this.bindBag();
  };
  // a click uses the item; dragging it to another cell moves it there (the two trade places); dragging it out onto the
  // field, or onto the squad list, uses it: one that works on a single soldier works on the soldier it is dropped on
  // (or that soldier's portrait), one that works on all of them anywhere on the list
  P.bindBag = function () {
    const self = this, bag = this.el.bag;
    this.bagBound = true;
    let d = null;
    const drop = function () { if (d && d.ghost) d.ghost.remove(); const c = bag.querySelector('.cell.lift'); if (c) c.classList.remove('lift'); d = null; self.grip = false; self.R.ui.dropU = null; self.R.ui.dropAll = false; };
    // the soldier of yours under the pointer, if it is over the field at all
    const over = function (e) {
      const rc = self.el.cv.getBoundingClientRect();
      if (e.clientX < rc.left || e.clientX > rc.right || e.clientY < rc.top || e.clientY > rc.bottom) return null;
      const q = self.fieldXY(e);
      return { u: self.R.unitAt(q.x, q.y, 16, true) };
    };
    // the squad list under the pointer, and the soldier whose portrait it is (if any)
    const port = function (e) {
      const t = document.elementFromPoint(e.clientX, e.clientY), r = t && t.closest ? t.closest('#roster') : null;
      if (!r) return null;
      const c = t.closest('.sc[data-u]');
      return { u: c ? self.findUnit(+c.dataset.u) : null };
    };
    bag.addEventListener('pointerdown', function (e) {
      const c = e.target.closest ? e.target.closest('.cell[data-id]') : null;
      if (!c || e.button > 0) return;
      d = { slot: +c.dataset.slot, id: c.dataset.id, x: e.clientX, y: e.clientY, moved: false, ghost: null };
      try { bag.setPointerCapture(e.pointerId); } catch (err) { /* older browsers */ }
    });
    bag.addEventListener('pointermove', function (e) {
      if (!d) return;
      if (!d.moved && Math.abs(e.clientX - d.x) + Math.abs(e.clientY - d.y) > 8) {
        d.moved = true; self.showTip(null); self.grip = true;      // the march holds while it is dragged (main.js)
        const src = bag.querySelector('.cell[data-slot="' + d.slot + '"]'), im = src && src.querySelector('img');
        if (src) src.classList.add('lift');
        if (im) {      // the item alone, square and centred on the pointer, as large as it shows in its cell
          const r = im.getBoundingClientRect(), rm = self.bagRoomOf(self.g.syncSlots().length), side = rm.w > 0 ? rm.w : 0, ia = IA(), pic = ia && side ? ia.slot(d.id, side, side, rm.q, 0) : '';
          d.ghost = pic ? new Image() : im.cloneNode(); d.ghost.alt = ''; if (pic) d.ghost.src = pic;
          d.ghost.className = 'bagghost'; d.ghost.style.width = r.width + 'px'; d.ghost.style.height = (pic ? r.width : r.height) + 'px'; document.body.appendChild(d.ghost);
        }
      }
      if (d.ghost) { d.ghost.style.left = e.clientX + 'px'; d.ghost.style.top = e.clientY + 'px'; }
      if (d.moved) {
        const one = G.CONSUMABLES[d.id].target, p = port(e), o = p || !one ? null : over(e);
        self.R.ui.dropU = p ? (one ? p.u : null) : o ? o.u : null;
        self.R.ui.dropAll = !!p && !one;
      }
    });
    bag.addEventListener('pointerup', function (e) {
      if (!d) return;
      const was = d; drop();
      if (!was.moved) { self.use(was.id); return; }
      const t = document.elementFromPoint(e.clientX, e.clientY), c = t && t.closest ? t.closest('.cell[data-slot]') : null;
      const one = G.CONSUMABLES[was.id].target, p = c ? null : port(e);
      if (p) { if (p.u || !one) self.use(was.id, one ? p.u : null); return; }
      const f = c ? null : over(e);
      if (f) { self.use(was.id, one ? f.u : null); return; }
      if (c && self.g.moveSlot(was.slot, +c.dataset.slot)) { A.play('ui_pick', 0); self.bagSig = null; self.renderBag(); if (self.g.state === 'poi') self.g.save(); }
    });
    bag.addEventListener('pointercancel', drop);
    bag.addEventListener('lostpointercapture', function () { if (d && d.moved) drop(); });      // (a release that never came would hold the march)
    window.addEventListener('blur', function () { if (d) drop(); });
  };
  // The road's item (user, 2026-12-21): it springs out of the enemy that carried it, spinning like a tossed coin, lands on
  // the road and hops once, stands there a moment in a crown of light with its name under it, then winds up through a loop
  // and streaks to its cell in the backpack with a tail of sparks. The cell shows it (and one more of it) only as it lands.
  P.lootFx = function (o) {
    const self = this, ia = IA(), hold = this.bagHold || (this.bagHold = {}), id = o.id, c = G.CONSUMABLES[id];
    const b = this.el.cv && this.el.cv.getBoundingClientRect(), D = document;
    let done = false;
    const land = function () {
      if (done || !self.bagHold || self.bagHold !== hold) return;
      done = true; self.g.lootFly = false;
      if (hold[id] > 1) hold[id]--; else delete hold[id];
      self.bagSig = null;
      if (!self.g.run) return;
      self.renderBag(); A.play('lootin', 0);
      const el = self.el.bag.querySelector('.cell[data-id="' + id + '"]');
      if (el) { el.classList.add('got'); setTimeout(function () { el.classList.remove('got'); }, 460); }
    };
    hold[id] = (hold[id] || 0) + 1;
    if (this.auto || D.hidden || !D.body.animate || !ia || !b || !b.width || (root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches)) { land(); return; }
    this.g.lootFly = true;
    A.play('loot', 0);
    this.bagSig = null; this.renderBag();
    const cell = this.el.bag.querySelector('.cell[data-slot="' + this.g.syncSlots().indexOf(id) + '"]') || this.el.bag, t = cell.getBoundingClientRect();
    const S = Math.round(Math.max(44, Math.min(76, b.width * 0.075))), k = S / 60, at = this.unitRect(o), col = (G.CONS_CATS[c.cat] || G.CONS_CATS.other).col;
    // where it springs from, and where it comes down: always well inside the field, toward the middle of it
    const x0 = Math.max(b.left + S, Math.min(b.right - S, at.left + at.width / 2)), y0 = Math.max(b.top + S * 1.5, Math.min(b.bottom - S * 1.6, at.top + at.height / 2));
    const side = x0 < b.left + b.width / 2 ? 1 : -1, gx = side * 46 * k, gy = 20 * k;
    const box = D.createElement('div');
    box.className = 'lootshow'; box.style.cssText = 'left:' + (x0 - S / 2) + 'px;top:' + (y0 - S / 2) + 'px;width:' + S + 'px;height:' + S + 'px;--lc:' + col;
    box.innerHTML = '<i class="lsh"></i><i class="lring"></i><i class="psr"></i><img alt="" src="' + ia.icon(id, S) + '"><b>' + c.name + '</b>';
    D.body.appendChild(box);
    const T = 2350, UP = 520 / T, HOP = 740 / T, GO = 1450 / T, e2 = t.left + t.width / 2 - x0, e3 = t.top + t.height / 2 - y0, s1 = Math.max(0.35, Math.min(1, t.width * 0.8 / S));
    // its place at f (0 to 1) of the whole: [x, y, scale, turn]
    const R0 = 44 * k, dir = e2 >= gx ? 1 : -1;
    const pos = function (f) {
      if (f < UP) { const q = f / UP; return [gx * 0.8 * q, gy * q - Math.sin(Math.PI * q) * 92 * k, 0.25 + 0.8 * Math.min(1, q * 2.2), q * 720]; }
      if (f < HOP) { const q = (f - UP) / (HOP - UP); return [gx * (0.8 + 0.2 * q), gy - Math.sin(Math.PI * q) * 20 * k, 1.05, 720 + q * 360]; }
      if (f < GO) { const q = (f - HOP) / (GO - HOP); return [gx, gy - 9 * k * Math.sin(Math.PI * 0.5 * q) - 2 * k * Math.sin(q * 9), 1.05 + 0.1 * Math.sin(Math.PI * q), 1080]; }
      let q = (f - GO) / (1 - GO); q = q * q * (1.6 - 0.6 * q);      // slow to leave, fast to arrive
      const a = Math.min(1, q / 0.34) * Math.PI * 2, L = q < 0.34 ? 1 : 0;      // the loop, then away in an arc
      const lx = L ? Math.sin(a) * R0 * dir : 0, ly = L ? (Math.cos(a) - 1) * R0 : 0, m = L ? q / 0.34 * 0.06 : 0.06 + 0.94 * (q - 0.34) / 0.66;
      return [gx + lx + (e2 - gx) * m, gy - 9 * k + ly + (e3 - gy + 9 * k) * m - Math.sin(Math.PI * Math.max(0, (m - 0.06) / 0.94)) * 60 * k, 1.05 + (s1 - 1.05) * m, 1080 + 360 * q];
    };
    const tf = function (p) { return 'translate(' + p[0].toFixed(1) + 'px,' + p[1].toFixed(1) + 'px) scale(' + p[2].toFixed(3) + ')'; };
    const im = box.querySelector('img'), N = 72, K = [], KT = [];
    for (let i = 0; i <= N; i++) { const p = pos(i / N); K.push({ transform: tf(p) + ' perspective(400px) rotateY(' + p[3].toFixed(0) + 'deg)', offset: i / N }); KT.push(p); }
    const an = im.animate(K, { duration: T, fill: 'both' });
    im.animate([{ filter: 'brightness(3)' }, { filter: 'brightness(1)', offset: 0.14 }, { filter: 'brightness(1)', offset: GO }, { filter: 'brightness(1.5)' }], { duration: T, fill: 'both' });
    const g0 = 'translate(' + gx + 'px,' + gy + 'px)', still = { duration: T, fill: 'both' };
    box.querySelector('.psr').animate([{ opacity: 0, transform: g0 + ' scale(.3)' }, { opacity: 0, transform: g0 + ' scale(.3)', offset: UP }, { opacity: 1, transform: g0 + ' scale(1) rotate(20deg)', offset: HOP }, { opacity: 1, transform: g0 + ' scale(1) rotate(60deg)', offset: GO }, { opacity: 0, transform: g0 + ' scale(.5) rotate(75deg)', offset: GO + 0.08 }, { opacity: 0, transform: g0 }], still);
    box.querySelector('.lring').animate([{ opacity: 0, transform: g0 + ' scale(.2)' }, { opacity: 0, transform: g0 + ' scale(.2)', offset: UP - 0.01 }, { opacity: 0.95, transform: g0 + ' scale(.5)', offset: UP }, { opacity: 0, transform: g0 + ' scale(1.9)', offset: UP + 0.17 }, { opacity: 0, transform: g0 }], still);
    box.querySelector('.lsh').animate([{ opacity: 0, transform: g0 + ' scale(.3)' }, { opacity: 0.55, transform: g0 + ' scale(1)', offset: UP }, { opacity: 0.55, transform: g0 + ' scale(.9)', offset: GO }, { opacity: 0, transform: g0 + ' scale(.4)', offset: GO + 0.1 }, { opacity: 0, transform: g0 }], still);
    box.querySelector('b').animate([{ opacity: 0, transform: g0 + ' translate(-50%,8px)' }, { opacity: 0, transform: g0 + ' translate(-50%,8px)', offset: UP }, { opacity: 1, transform: g0 + ' translate(-50%,0)', offset: HOP }, { opacity: 1, transform: g0 + ' translate(-50%,0)', offset: GO }, { opacity: 0, transform: g0 + ' translate(-50%,-6px)', offset: GO + 0.07 }, { opacity: 0, transform: g0 }], still);
    const spark = function (x, y, dx, dy, r, wait, life) {
      const s = D.createElement('i'); s.className = 'lootspark'; s.style.cssText = 'left:' + (x0 + x) + 'px;top:' + (y0 + y) + 'px;width:' + r + 'px;height:' + r + 'px;--lc:' + col;
      D.body.appendChild(s);
      s.animate([{ transform: 'translate(-50%,-50%) scale(1)', opacity: 0.95 }, { transform: 'translate(calc(-50% + ' + dx + 'px),calc(-50% + ' + dy + 'px)) scale(.1)', opacity: 0 }], { duration: life, delay: wait, fill: 'both', easing: 'ease-out' });
      if (wait > 0) s.animate([{ visibility: 'hidden' }, { visibility: 'hidden' }], { duration: wait });
      setTimeout(function () { s.remove(); }, wait + life + 60);
    };
    const rn = function (a) { return (Math.random() - 0.5) * a; };
    for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2; spark(0, 0, Math.cos(a) * 46 * k, Math.sin(a) * 34 * k, (5 + Math.random() * 4) * k, 0, 420); }      // out of the fallen
    for (let i = 0; i < 34; i++) { const f = GO + (1 - GO) * (0.06 + 0.92 * i / 33), p = pos(f); spark(p[0] + rn(7), p[1] + rn(7), rn(26), 10 + rn(22), (4 + Math.random() * 7) * k * (0.5 + p[2] * 0.6), f * T, 460); }      // the tail
    const fin = function () {
      if (done) return;
      box.remove(); land();
      for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; spark(e2, e3, Math.cos(a) * 34 * k, Math.sin(a) * 34 * k, 6 * k, 0, 380); }
    };
    an.onfinish = fin; setTimeout(fin, T + 150);      // (and in time even where the page is not being drawn)
  };
  // something won or hired flies from where it was to where it now lives
  P.flyHire = function (from, src) {
    const ro = this.g.run.roster, u = ro[ro.length - 1];
    if (!u) return;
    this.renderRoster();
    this.fly(from, this.el.roster.querySelector('.sc[data-u="' + u.id + '"]') || this.el.roster, src);
  };
  P.fly = function (from, to, src, at) {      // at: where in 'to' it lands, if not in the middle of it; src: a picture, or a glyph's markup (on a medallion)
    if (!from || !to || !src || !document.body.animate) return;
    const a = from, b = (at || to).getBoundingClientRect(), glyph = src.charAt(0) === '<';
    const im = document.createElement(glyph ? 'i' : 'img');
    if (glyph) { im.innerHTML = src; im.className = 'flyer flyico'; } else { im.src = src; im.className = 'flyer'; }
    im.style.left = a.left + 'px'; im.style.top = a.top + 'px'; im.style.width = a.width + 'px'; im.style.height = a.height + 'px';
    document.body.appendChild(im);
    const dx = b.left + b.width / 2 - (a.left + a.width / 2), dy = b.top + b.height / 2 - (a.top + a.height / 2), s = Math.max(0.3, b.width / Math.max(1, a.width));
    const an = im.animate([{ transform: 'translate(0,0) scale(1)', opacity: 1 }, { transform: 'translate(' + dx * 0.5 + 'px,' + (dy * 0.5 - 50) + 'px) scale(1.15)', opacity: 1, offset: 0.45 },
      { transform: 'translate(' + dx + 'px,' + dy + 'px) scale(' + s + ')', opacity: 0.9 }], { duration: 520, easing: 'cubic-bezier(.3,.1,.3,1)' });
    an.onfinish = function () { im.remove(); to.classList.add('got'); setTimeout(function () { to.classList.remove('got'); }, 420); };
  };

  // where things fly to: the purse, and the picture of something in the box of everything in effect (or the box itself)
  P.purseEl = function () { return document.querySelector('#chipRelics .purse') || document.getElementById('chipRelics'); };
  P.fxEl = function (tk) { this.renderEffects(); return (tk && this.el.effects.querySelector('.fxi[data-tk="' + tk + '"]')) || document.getElementById('fxbox'); };
  // what a choice leaves in effect, seen going there: its picture (a relic's, or a glyph on a medallion in its own colour)
  // flies from where it was chosen to its place in the box of everything in effect
  P.flyFx = function (from, tk, pic, col) {
    if (!from || !pic) return;
    const to = this.fxEl(tk);
    this.fly(from, to, G.ICONS[pic] ? G.icon(pic, '', col || G.ICON_TINT[pic]) : pic);
  };
  // where a soldier stands on the screen, as a square around it
  P.unitRect = function (u) {
    const R = this.R, cv = R && R.cv;
    if (!cv || !u) return null;
    const b = cv.getBoundingClientRect(), k = b.width / CFG.W, s = Math.max(24, u.r * 2 * R.zoom * k);
    const x = b.left + ((u.x - CFG.W / 2) * R.zoom + CFG.W / 2) * k, y = b.top + (u.y - R.camY) * R.zoom * k;
    return { left: x - s / 2, top: y - s / 2, width: s, height: s };
  };
  // a handful of coins, from one place to another (an element or a rectangle), one after another along an arc
  P.coinFly = function (from, to, n, owed, wait) {
    if (!from || !to || !document.body.animate) return;
    const a = from.getBoundingClientRect ? from.getBoundingClientRect() : from, b = to.getBoundingClientRect ? to.getBoundingClientRect() : to;
    const ax = a.left + a.width / 2, ay = a.top + a.height / 2, dx = b.left + b.width / 2 - ax, dy = b.top + b.height / 2 - ay;
    let left = n;
    for (let i = 0; i < n; i++) {
      const c = document.createElement('i');
      c.className = 'coin flycoin' + (owed ? ' owed' : '');
      c.style.left = ax + 'px'; c.style.top = ay + 'px';
      document.body.appendChild(c);
      const jx = (Math.random() - 0.5) * 40, jy = (Math.random() - 0.5) * 26, lift = 40 + Math.random() * 60;
      const an = c.animate([
        { transform: 'translate(0,0) scale(.5)', opacity: 0 },
        { transform: 'translate(' + jx + 'px,' + jy + 'px) scale(1.2)', opacity: 1, offset: 0.2 },
        { transform: 'translate(' + (dx * 0.5 + jx * 0.5) + 'px,' + (dy * 0.5 - lift) + 'px) scale(1)', opacity: 1, offset: 0.58 },
        { transform: 'translate(' + dx + 'px,' + dy + 'px) scale(.7)', opacity: 0.9 },
      ], { duration: 620 + Math.random() * 140, delay: (wait || 0) * 1000 + i * 45, easing: 'cubic-bezier(.45,.05,.45,1)', fill: 'backwards' });
      an.onfinish = function () { c.remove(); if (--left === 0 && to.classList) { to.classList.add('got'); setTimeout(function () { to.classList.remove('got'); }, 420); } };
    }
  };
  // how many coins a sum of gold shows as: three for a few, up to seven for a fortune
  P.coinsFor = function (amt) { return Math.max(3, Math.min(7, Math.round(2 + Math.log2(Math.max(1, amt) / 10)))); };
  // whatever is bought at a stop is paid for in sight: its price, out of the purse and into where it was bought
  // (an element or a rectangle, taken before the stop is drawn again)
  P.payFx = function (to, cost) { if (to && cost > 0) this.coinFly(this.purseEl(), to, this.coinsFor(cost)); };
  // a choice at a shrine, the altar or the moneylender, shown and heard: the field lights up (stopfx.js), the gold
  // moves, and what it leaves in effect (a pact, a blessing, an investment or a debt) flies from its card (mr: its
  // medallion, or the gift's picture) to its place among everything in effect
  P.choiceFx = function (c, rc, mr) {
    const sim = this.g.sim, purse = this.purseEl(), gift = c.gift && G.BLESS_OF[c.gift];
    if (gift) this.flyFx(mr, 'bless:all', gift.ico);      // a blessing is for good: into the blessings
    switch (c.fx) {
      case 'pact': {                                               // (to the pact just sworn: there may be others of its kind)
        const rs = this.g.run.relics; let k = rs.length - 1; while (k >= 0 && rs[k].id !== c.relic) k--;
        this.flyFx(mr || rc, 'relic:' + (k >= 0 ? G.relicKey(rs, k) : c.relic), G.ItemArt ? G.ItemArt.relicIcon(c.relic, 46) : ''); sim.emit({ t: 'stopfx', k: 'pact' }); A.play('st_pact', 0); break;
      }
      case 'blood':                                                // the squad bleeds, then the gift comes down in its own colour
        sim.emit({ t: 'stopfx', k: 'blood' }); A.play('st_blood', 0);
        if (c.tint) { sim.emit({ t: 'stopfx', k: 'bless', tint: c.tint, delay: 0.8 }); A.play('st_bless', 0, { at: 0.8 }); }
        break;
      case 'afflict':                                              // the War Shrine's marks sink into the two who bear them, then the gift
        sim.emit({ t: 'stopfx', k: 'afflict', ids: (c.us || []).map(function (u) { return u.id; }) }); A.play('st_afflict', 0);
        sim.emit({ t: 'stopfx', k: 'bless', tint: c.tint, delay: 1.1 }); A.play('st_bless', 0, { at: 1.1 });
        break;
      case 'bless': sim.emit({ t: 'stopfx', k: 'bless', tint: c.tint }); A.play('st_bless', 0); break;
      case 'invest': {                                              // into the picture of the investment just made
        const l = this.g.run.invests, k = l.length ? 'gold:invest:' + l[l.length - 1].id : null;
        this.coinFly(purse, this.fxEl(k), 9); this.flyFx(mr, k, 'coin', c.col); A.play('st_invest', 0); break;
      }
      case 'borrow': {
        const l = this.g.run.debts;
        if (rc) this.coinFly(rc, purse, 9, true); this.flyFx(mr, l.length ? 'gold:debt:' + l[l.length - 1].id : null, 'coin', c.col); A.play('st_borrow', 0); break;
      }
      default: A.play('ui_pick', 0);
    }
  };
  // one of the Holy Shrine's offers taken: the light comes down on every soldier it mends (stopfx.js), and the tithe for
  // the full rite goes out of the purse into its card (its sound is played as it is taken: st_mend, st_cleanse, st_restore)
  P.holyFx = function (k, ids, dark, rc, cost) {
    if (k === 'restore') this.payFx(rc, cost);
    this.g.sim.emit({ t: 'stopfx', k: 'holy_' + k, ids: ids, dark: dark });
  };
  // gold that comes home (an investment returns, the vault opens): coins out of its picture into the purse, and down on the squad
  P.payoutFx = function (o) {
    const from = (o && o.from && this.el.effects.querySelector('.fxi[data-tk="' + o.from + '"]')) || document.getElementById('fxbox');
    this.coinFly(from, this.purseEl(), 12, false, 0.45);
    this.g.sim.emit({ t: 'stopfx', k: 'payout', amt: o && o.amt, delay: 0.3 });
    A.play('st_payout', 0, { at: 0.4 });
  };
  // a pact that has paid (user, 2026-12-17): its picture, green now, comes up large in the middle of the field while its
  // mark breaks on every soldier in green light (stopfx.js), then flies down to its place in the box of everything in
  // effect, which stays empty until it lands. Pacts that pay at the same arrival come up side by side.
  P.pactFx = function (r) {
    const self = this, q = this.pactQ || (this.pactQ = []);
    q.push(r.id);
    if (q.length === 1) setTimeout(function () { const ids = self.pactQ; self.pactQ = []; self.pactShow(ids); }, 0);
  };
  P.pactShow = function (ids) {
    const self = this, ia = G.ItemArt, cv = this.el.cv, hold = this.fxHold || (this.fxHold = {});
    this.g.sim.emit({ t: 'stopfx', k: 'pactdone', delay: 0.8 });
    A.play('st_pactdone', 0, { at: 0.8 });
    const land = function (tk) {        // in its place at last: shown, with a flash
      delete hold[tk];
      const el = self.fxEl(tk);
      if (el && el.classList) { el.classList.add('got'); setTimeout(function () { el.classList.remove('got'); }, 460); }
    };
    const b = cv && cv.getBoundingClientRect();
    if (!document.body.animate || !ia || !b || !b.width || (root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches)) {
      setTimeout(function () { ids.forEach(function (id) { land('relic:' + id); }); }, 900);
      return;
    }
    const S = Math.round(Math.max(96, Math.min(150, b.width * 0.15))), T = 2300;
    ids.forEach(function (id, i) {
      const tk = 'relic:' + id;
      hold[tk] = 1;
      const t = self.fxEl(tk).getBoundingClientRect();
      const x = b.left + b.width / 2 + (i - (ids.length - 1) / 2) * (S + 28) - S / 2, y = b.top + b.height * 0.4 - S / 2;
      const box = document.createElement('div');
      box.className = 'pactshow';
      box.style.left = x + 'px'; box.style.top = y + 'px'; box.style.width = box.style.height = S + 'px';
      box.innerHTML = '<i class="psr"></i><img alt="" src="' + ia.relicIcon(id, S, true) + '">';
      document.body.appendChild(box);
      const far = t.width > 0, dx = far ? t.left + t.width / 2 - (x + S / 2) : 0, dy = far ? t.top + t.height / 2 - (y + S / 2) : 0, s = far ? Math.max(0.1, t.width / S) : 0.3;
      const go = function (k) { return 'translate(' + dx * k + 'px,' + (dy * k - (k > 0 && k < 1 ? 70 : 0)) + 'px)'; }, wait = i * 180;
      const an = box.animate([
        { offset: 0, transform: 'translate(0,0) scale(.3)', opacity: 0, filter: 'brightness(3)', easing: 'cubic-bezier(.2,.8,.3,1)' },
        { offset: 0.1, transform: 'translate(0,0) scale(1.12)', opacity: 1, filter: 'brightness(1.6)' },
        { offset: 0.18, transform: 'translate(0,0) scale(1)', opacity: 1, filter: 'brightness(1)' },
        { offset: 0.6, transform: 'translate(0,0) scale(1)', opacity: 1, filter: 'brightness(1)', easing: 'cubic-bezier(.45,0,.6,1)' },
        { offset: 0.8, transform: go(0.5) + ' scale(' + (1 + s) / 2 + ')', opacity: 1, filter: 'brightness(1.1)', easing: 'cubic-bezier(.3,0,.6,1)' },
        { offset: 1, transform: go(1) + ' scale(' + s + ')', opacity: far ? 1 : 0, filter: 'brightness(1)' },
      ], { duration: T, delay: wait, fill: 'backwards' });
      box.firstChild.animate([{ opacity: 0 }, { opacity: 1, offset: 0.12 }, { opacity: 1, offset: 0.58 }, { opacity: 0, offset: 0.68 }, { opacity: 0 }], { duration: T, delay: wait, fill: 'both' });
      let done = false;
      const fin = function () { if (done) return; done = true; box.remove(); land(tk); };
      an.onfinish = fin; setTimeout(fin, wait + T + 150);       // (and in time even where the page is not being drawn)
    });
  };
  // A squad place won from a lord (user, 2026-12-19, in place of the relic that was offered): a soldier's mark comes up
  // large over the field in time with the three beats of the lord's ground on arrival (audio.js s_lord_*: 0s, 0.4s, 0.8s): its body on
  // the first, its head on the second, and on the third it flies to the squad count, which only then shows the new place.
  // With the squad already as large as it can be, the prize is n gold (gold): a great coin does the same, and flies to the purse.
  P.placeFx = function (n, gold) {
    const self = this, cv = this.el.cv, b = cv && cv.getBoundingClientRect();
    const land = function () {
      self.capHold = 0; self.goldHold = 0; self.rosterSig = null;
      if (!self.g.run) return;
      if (!gold) { self.renderRoster(); self.squadCount(); }
      const el = gold ? self.purseEl() : document.getElementById('capv');
      if (el) { el.classList.add('got'); setTimeout(function () { el.classList.remove('got'); }, 460); }
    };
    if (this.auto || !document.body.animate || !b || !b.width || (root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches)) { land(); return; }
    if (gold) this.goldHold = n; else { this.capHold = n; this.rosterSig = null; }
    this.prizeT = performance.now() + 1500;      // what is for sale comes only when the prize has landed (arriveFx)
    if (gold) A.play('st_coins', 0, { at: 1.42 });
    const S = Math.round(Math.max(110, Math.min(170, b.width * 0.17))), x = b.left + b.width / 2 - S / 2, y = b.top + b.height * 0.42 - S / 2;
    const box = document.createElement('div');
    box.className = 'placeshow' + (gold ? ' gold' : '');
    box.style.left = x + 'px'; box.style.top = y + 'px'; box.style.width = box.style.height = S + 'px';
    box.innerHTML = '<i class="psr"></i><svg viewBox="0 0 24 24"><defs><linearGradient id="plg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff3c8"/><stop offset=".5" stop-color="#e9c56e"/><stop offset="1" stop-color="#a87a2c"/></linearGradient></defs>' +
      (gold ? '<g class="pb"><circle cx="12" cy="12" r="10.4"/><circle class="rim" cx="12" cy="12" r="8.2"/></g><path class="ph" d="M6.9 15.9V8.7l2.7 2.5L12 7.3l2.4 3.9 2.7-2.5v7.2z"/>' :
        '<path class="pb" d="M3.5 22c0-5.6 3.6-9.1 8.5-9.1s8.5 3.5 8.5 9.1z"/><circle class="ph" cx="12" cy="7.3" r="4.3"/>') + '</svg>' + (n > 1 ? '<b>+' + n + '</b>' : '');
    document.body.appendChild(box);
    const t = ((!gold && document.getElementById('capv')) || this.purseEl()).getBoundingClientRect();
    const dx = t.left + Math.min(t.width / 2, 12) - (x + S / 2), dy = t.top + t.height / 2 - (y + S / 2), s = Math.max(0.1, 20 / S);
    const pop = [{ transform: 'scale(.2)', opacity: 0, filter: 'brightness(3)' }, { transform: 'scale(1.18)', opacity: 1, filter: 'brightness(1.7)', offset: 0.45 }, { transform: 'scale(1)', opacity: 1, filter: 'brightness(1)' }];
    const o = { duration: 300, easing: 'cubic-bezier(.2,.8,.3,1)', fill: 'both' };
    box.querySelector('.pb').animate(pop, o);                                        // the first bell: the body
    box.querySelector('.ph').animate(pop, Object.assign({ delay: 400 }, o));           // the second: the head
    box.firstChild.animate([{ opacity: 0 }, { opacity: 1, offset: 0.25 }, { opacity: 1, offset: 0.6 }, { opacity: 0 }], { duration: 1300, fill: 'both' });
    const an = box.animate([                                                         // the third: away to the squad count
      { transform: 'translate(0,0) scale(1)', opacity: 1, filter: 'brightness(1.8)', easing: 'cubic-bezier(.4,0,.6,1)' },
      { transform: 'translate(' + dx * 0.45 + 'px,' + (dy * 0.45 - 60) + 'px) scale(' + (1 + s) / 2 + ')', opacity: 1, filter: 'brightness(1.1)', offset: 0.5, easing: 'cubic-bezier(.3,0,.6,1)' },
      { transform: 'translate(' + dx + 'px,' + dy + 'px) scale(' + s + ')', opacity: 1, filter: 'brightness(1)' }], { duration: 650, delay: 800, fill: 'forwards' });
    let done = false;
    const fin = function () { if (done) return; done = true; box.remove(); land(); };
    an.onfinish = fin; setTimeout(fin, 1700);      // (and in time even where the page is not being drawn)
  };
  // and gold that a debt takes away: out of the purse and gone
  P.debtFx = function () {
    const purse = this.purseEl(), r = purse.getBoundingClientRect();
    this.coinFly(purse, { left: r.left + 40, top: -40, width: 0, height: 0 }, 8, true, 0.45);
    A.play('st_debt', 0, { at: 0.4 });
  };
  // "Offer a life": the stop waits while the player picks who, on the field or among the portraits. Esc, the Cancel
  // button or a click anywhere else thinks better of it. (Sellswords are not theirs to give.)
  P.sacStart = function (p, i) {
    if (this.sel) this.select(null);
    this.sac = { p: p, i: i }; this.R.ui.sac = true; this.stopSel = null;
    this.el.overlay.classList.add('ghost');                    // the stop steps back: every soldier on the field can be clicked
    const h = this.el.formhint;
    h.innerHTML = '<span>' + G.icon('skull', 'ii') + 'Choose who dies.</span><button class="btn small">Cancel</button>';
    h.classList.remove('hidden'); h.classList.add('sac');
    A.play('ui_pick', 0);
  };
  P.sacEnd = function () {
    if (!this.sac) return;
    this.sac = null; this.R.ui.sac = false;
    if (!this.form) this.el.overlay.classList.remove('ghost');
    const h = this.el.formhint; h.classList.add('hidden'); h.classList.remove('sac');
  };
  P.sacPick = function (u) {
    const s = this.sac, g = this.g;
    if (!s) return false;
    this.sacEnd();
    if (u && u.team === 0 && !u.summon && !u.temp && !u.dead && g.run.roster.indexOf(u) >= 0) {
      const x = u.x, y = u.y, c = g.eventInfo(s.p).choices[s.i], ur = this.unitRect(u);
      if (g.eventChoose(s.p, s.i, u)) {
        g.sim.emit({ t: 'death', x: x, y: y, r: u.r, team: 0, c: u.def.color, tags: u.def.tags, s: u.def.shape, u: u, kb: { x: 0, y: -1, f: 0.05 } });
        g.sim.emit({ t: 'stopfx', k: 'sacrifice', x: x, y: y });
        A.play('st_sacrifice', 0);
        if (c && c.tint) { g.sim.emit({ t: 'stopfx', k: 'bless', tint: c.tint, delay: 1.3 }); A.play('st_bless', 0, { at: 1.3 }); }     // then the gift comes down, in its own colour
        if (c && c.gift && G.BLESS_OF[c.gift]) this.flyFx(ur, 'bless:all', G.BLESS_OF[c.gift].ico);      // and the life given goes up into the blessings
      }
    }
    if (g.state === 'poi') this.stopView();
    return true;
  };

  // ================================================================ a stop, on the field
  P.hideOverlay = function () { if (this.R) this.R.ui.mark = null; if (this.sac) this.sacEnd(); this.giftOpen = false; const ov = this.el.overlay; ov.classList.add('hidden'); ov.classList.remove('stop', 'ghost', 'hovering'); this.stopHov = null; ov.innerHTML = ''; this.panelKey = ''; this.stopSel = null; this.stopItems = null; this.arr = null; };
  P.onPoi = function () {
    const g = this.g;
    if (!g.panels.length && !g.roads) { g.closePanel(); return; }
    if (this.stopLeg !== g.run.legsDone) {            // the sound of the place, once, as the column rolls up
      this.stopLeg = g.run.legsDone; this.stopAnnounce = true;
      const site = g.siteOf && g.leg ? g.siteOf(g.leg) : null, lord = site && site.type === 'sanctuary' && site.biome ? 's_lord_' + site.biome.id : null, sting = lord && A.SOUNDS[lord] ? lord : site ? 's_' + site.type : null;
      A.play(sting && A.SOUNDS[sting] ? sting : 'arrive', 0.6);
    }
    this.stopSel = null;
    this.stopView();
    this.askDebt();
  };
  // a debt come due with the gold to pay it: pay, or refuse and meet the collectors on the next road
  P.askDebt = function () {
    const g = this.g, self = this;
    if (!g.run || g.state !== 'poi' || this.modalOpen) return false;
    if (this.auto) { while (g.debtDue()) g.settleDebt(true); return false; }
    const d = g.debtDue();
    if (!d) return false;
    this.openModal(); A.play('ui_open', 0);
    this.el.modal.innerHTML = '<div class="panel ask"><p class="askq">Your debt is due: ' + d.amt + ' gold.</p>' +
      '<div class="pfoot"><button class="btn primary" data-a="pay">Pay ' + d.amt + '</button><button class="btn danger" data-a="refuse">Refuse</button></div>' +
      '<p class="asknote">Refuse, and the collectors come.</p></div>';
    this.modalStay = true;      // to be answered: no Esc or click beside it
    const done = function (pay) { self.modalStay = false; self.closeModal(true); g.settleDebt(pay); g.debtDue(); g.save(); self.refreshOverlay(); self.askDebt(); };      // and the next, if another is due
    this.mhandlers = { pay: function () { done(true); }, refuse: function () { done(false); } };
    return true;
  };
  // what each kind of stop does, line by line on its sign's card (t text colour, p picture, s what the line says). That most sell relics and vintages, and that all hire, goes unsaid
  const DOES = {
    healer: { t: '#ff9a94', s: 'Mends scars and afflictions', p: 'cross' },
    shrine: { t: '#7fe0d8', s: 'Blessings', p: 'star' },
    altar: { t: '#c0a0f4', s: 'Pacts', p: 'drop' },
    moneylender: { t: '#9ce0a4', s: 'Invest or borrow', p: 'coin' },
  };
  P.showRoads = function () { this.stopSel = null; this.stopView(); };
  P.showPanel = function () { this.stopView(); };
  P.refreshOverlay = function () { if (this.g.state === 'poi' && !this.form) this.stopView(); };

  const tile = function (pic, tag, n) { return pic + (n > 1 ? '<i class="n">&times;' + n + '</i>' : '') + (tag ? '<span class="pr">' + tag + '</span>' : ''); };
  const gl = function (pic, col, cls) { col = col || (!cls && G.ICON_TINT[pic]) || ''; return '<em class="gl' + (cls ? ' ' + cls : '') + '"' + (col ? ' style="color:' + col + '"' : '') + '>' + (G.ICONS[pic] ? G.icon(pic) : pic) + '</em>'; };
  // a choice's card: its medallion and name across the top, and under them, from edge to edge, what it does
  const act = function (pic, name, sub) { return '<span class="ah">' + (pic.charAt(0) === '<' ? pic : gl(pic)) + '<b>' + name + '</b></span>' + (sub ? '<span class="at">' + sub + '</span>' : ''); };
  // where what a choice leaves in effect sets off from: its card's medallion, or for a blessing the gift's picture in its
  // first line, as big as the medallion stands once it has arrived (a card still arriving is squashed); taken before the card is gone
  const medal = function (el, gift) {
    const m = el && el.querySelector('.ah > :first-child');
    if (!m) return el ? el.getBoundingClientRect() : null;
    const sm = el.closest('.smid'), k = sm && sm.offsetWidth ? sm.getBoundingClientRect().width / sm.offsetWidth : 1, s = m.offsetWidth * k;
    const b = ((gift && el.querySelector('.at .pos .ii')) || m).getBoundingClientRect();
    return { left: b.left + b.width / 2 - s / 2, top: b.top + b.height / 2 - s / 2, width: s, height: s };
  };
  // one line of what a choice at a stop gives or costs, short, with a picture for the stat or the loss:
  // "+3% max health, all soldiers, permanent" -> [heart] All +3% max health; "A soldier of your choice dies" -> [skull] Pick one to die
  // (the blessings' words, longest first, so that "max health" is found before "health")
  const STAT = { health: 'heart', armor: 'shield', gold: 'coin' };
  for (const b of G.BLESS) STAT[b.w] = b.ico;
  const STAT_RE = new RegExp('^[+-]\\d+%? (' + Object.keys(STAT).sort(function (a, b) { return b.length - a.length; }).join('|') + ')\\b');
  const line = function (t) {
    let s = String(t), all = '', m, then = '';
    if (s.indexOf('<') >= 0) return s;
    if (/, all soldiers, permanent$/.test(s)) { s = s.replace(/, all soldiers, permanent$/, ''); all = 'All '; }
    else s = s.replace(/, permanent$/, '');
    if ((m = /^Then (.+)$/.exec(s))) { then = 'Then '; s = m[1]; }      // what a pact gives once its burden is borne: its picture still leads
    all = then + all;
    if ((m = /^All scarred: (.+)$/.exec(s))) return G.icon('drop', 'ii') + 'All ' + m[1];
    if ((m = /^(\d+) soldiers scarred: (.+)$/.exec(s))) return G.icon('drop', 'ii') + m[1] + ' soldiers ' + m[2];
    if ((m = /^Afflicted: (.+)$/.exec(s))) return G.icon('broken', 'ii') + esc(m[1]);      // the War Shrine's marks: who, and which
    if (s === 'A soldier of your choice dies') return G.icon('skull', 'ii') + 'Pick one to die';
    if ((m = STAT_RE.exec(s))) return G.icon(STAT[m[1]], 'ii') + all + s;
    return all + s;
  };
  const price = function (n, can) { return '<span class="g' + (can ? '' : ' no') + '"><i class="coin"></i>' + n + '</span>'; };

  // a stop's offers arrive once, then float and glow on through every redraw a click makes: --el is how long they
  // have stood, --ph the clock their motions keep (so a redraw picks each one up where it was), --n how many there are
  // make the live nodes under `a` match the freshly built ones under `b`, keeping every node that is already right
  const mKey = function (e) { return e.tagName + '|' + (e.classList[0] || '') + '|' + (e.getAttribute('data-k') || ''); };
  const mSync = function (a, b) {
    const run = a.classList.contains('sopts') && a.className === b.className;      // a row of choices mid-animation: its clock is left running
    const aa = a.attributes, ba = b.attributes;
    for (let i = aa.length - 1; i >= 0; i--) { const n = aa[i].name; if (n !== 'style' && !b.hasAttribute(n)) a.removeAttribute(n); }      // a style the page put there itself (a place, a size) stays
    for (let i = 0; i < ba.length; i++) { const n = ba[i].name, v = ba[i].value; if (run && n === 'style') continue; if (a.getAttribute(n) !== v) a.setAttribute(n, v); }
    mKids(a, b);
  };
  const mKids = function (a, b) {
    let x = a.firstChild, y = b.firstChild;
    while (y) {
      const yn = y.nextSibling;
      if (!x) a.appendChild(y);
      else {
        const xn = x.nextSibling;
        if (x.nodeType === 1 && y.nodeType === 1 && mKey(x) === mKey(y)) { if (!x.isEqualNode(y)) mSync(x, y); }
        else if (!(x.nodeType === 3 && y.nodeType === 3 && x.nodeValue === y.nodeValue)) a.replaceChild(y, x);
        x = xn;
      }
      y = yn;
    }
    while (x) { const xn = x.nextSibling; a.removeChild(x); x = xn; }
  };
  P.optsClock = function (p, opts) {
    const now = performance.now();
    if (this.optsFor !== p) { this.optsFor = p; this.optsAt = now; }
    return '--ph:' + (now / 1000).toFixed(3) + ';--el:' + ((now - this.optsAt) / 1000).toFixed(3) + ';--n:' + (opts.split('class="fb act').length - 1);
  };
  // A stop's things arrive in one quick order as it appears: first what there is to choose (each kind of stop's choices
  // in their own way, see .sopts in style.css; the stop's words and plain answers grow up out of the ground), then what is
  // for sale (each cloth grows up out of the ground and its wares spring up on it from the bottom), then the roads' signs,
  // dropped into the road one by one. A click on any of it finishes it at once.
  const ORG = '50% 100%', FOOT = '50% calc(100% + 14px)';      // what grows, grows from its foot; a sign lands on its post's
  const GROW = function (o) { return [
    { offset: 0, opacity: 0, transform: 'translateY(18px) scale(.7, .06)', transformOrigin: ORG, easing: 'cubic-bezier(.2, .85, .35, 1)' },
    { offset: .4, opacity: o },
    { offset: .6, transform: 'translateY(-3px) scale(1.03, 1.08)', transformOrigin: ORG, easing: 'ease-in-out' },
    { offset: .82, transform: 'translateY(1px) scale(1, .97)', transformOrigin: ORG },
    { offset: 1, opacity: o, transform: 'none', transformOrigin: ORG }]; };
  const DROP = function (o) { return [
    { offset: 0, opacity: 0, transform: 'translateY(-180px)', transformOrigin: FOOT, easing: 'cubic-bezier(.55, 0, .95, .6)' },      // falling, faster and faster
    { offset: .2, opacity: o },
    { offset: .58, transform: 'translateY(0) scale(1.08, .86)', transformOrigin: FOOT, easing: 'cubic-bezier(.25, .7, .4, 1)' },    // lands hard on its post
    { offset: .76, transform: 'translateY(-7px) scale(.97, 1.04)', transformOrigin: FOOT, easing: 'ease-in-out' },
    { offset: 1, opacity: o, transform: 'none', transformOrigin: FOOT }]; };
  P.arriveFx = function (ov, signsOnly) {
    if (!ov.animate || (typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches)) return;
    const list = this.arr = signsOnly && this.arr ? this.arr : [];
    const go = function (el, keys, at, dur) {
      const o = parseFloat(getComputedStyle(el).opacity);
      list.push(el.animate(keys(isNaN(o) ? 1 : o), { duration: dur * 1000, delay: Math.max(0, at) * 1000, fill: 'backwards' }));
    };
    const wait = Math.max(0, ((this.prizeT || 0) - performance.now()) / 1000);      // a lord's prize first, on its way to the squad count or the purse
    let t = 0.05 + wait;
    if (!signsOnly) {
      // the choices come in by themselves, on their own clock (--el: how long they have already stood)
      const so = ov.querySelector('.sopts');
      let shop = 0.06 + wait;
      if (so) {
        const cs = getComputedStyle(so), v = function (k, d) { const x = parseFloat(cs.getPropertyValue(k)); return isNaN(x) ? d : x; };
        const n = so.querySelectorAll('.fb.act').length, el = v('--el', 0), a0 = v('--a0', 0.3), as = v('--as', 0.15), ad = v('--ad', 1);
        t = Math.max(t, a0 + n * as - el);
        shop = Math.max(shop, a0 + (n - 1) * as + Math.min(0.25, 0.2 * ad) - el);
      }
      const cap = ov.querySelector('.smid .scap');
      if (cap) { go(cap, GROW, 0.05, 0.3); t = Math.max(t, 0.12); }
      const pills = ov.querySelectorAll('.spills .fb');
      for (let i = 0; i < pills.length; i++) go(pills[i], GROW, t + i * 0.06, 0.32);
      if (pills.length) shop = Math.max(shop, t + (pills.length - 1) * 0.06 + 0.1);
      // then what is for sale, down both sides at once: each cloth, its wares from the bottom up
      let any = false;
      const cols = ov.querySelectorAll('.scol');
      for (let c = 0; c < cols.length; c++) {
        let at = shop;
        for (let ch = cols[c].firstElementChild; ch; ch = ch.nextElementSibling) {
          if (ch.classList.contains('swares')) {
            any = true; go(ch, GROW, at, 0.34);
            const ws = Array.prototype.slice.call(ch.querySelectorAll('.fb.ware')).sort(function (a, b) { return b.offsetTop - a.offsetTop || a.offsetLeft - b.offsetLeft; });
            for (let k = 0; k < ws.length; k++) go(ws[k], GROW, at + 0.1 + k * 0.035, 0.3);
            at += 0.1 + ws.length * 0.035;
          } else if (ch.classList.contains('fb')) { any = true; go(ch, GROW, at, 0.3); at += 0.06; }
        }
      }
      t = any ? shop + 0.32 : shop;
    }
    // last, the signs, one after another
    const ss = ov.querySelectorAll('.sroads .fb.sign');
    for (let i = 0; i < ss.length; i++) go(ss[i], DROP, t + i * 0.12, 0.52);
  };
  // a road taken: every sign sinks a little on its post and is drawn up out of sight, one after another, then cb()
  const LIFT = function (o) { return [
    { offset: 0, opacity: o, transform: 'none', transformOrigin: FOOT, easing: 'ease-out' },
    { offset: .24, opacity: o, transform: 'translateY(6px) scale(1.05, .93)', transformOrigin: FOOT, easing: 'cubic-bezier(.5, 0, .9, .5)' },
    { offset: .8, opacity: o },
    { offset: 1, opacity: 0, transform: 'translateY(-230px) scale(.97, 1.05)', transformOrigin: FOOT }]; };
  const STILL = function () { return typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches; };
  P.liftUp = function (sel, at) {
    const ov = this.el.overlay, ss = ov.animate ? ov.querySelectorAll(sel) : [];
    if (!ss.length || STILL()) return 0;
    for (let i = 0; i < ss.length; i++) { const o = parseFloat(getComputedStyle(ss[i]).opacity); ss[i].animate(LIFT(isNaN(o) ? 1 : o), { duration: 380, delay: (at || 0) * 1000 + i * 60, fill: 'forwards' }); }
    return 0.38 + (ss.length - 1) * 0.06;
  };
  P.signsUp = function (cb) {
    const self = this, ov = this.el.overlay;
    this.arriveEnd();
    this.stopHover(null);
    const pp = ov.querySelector('.pop'); if (pp) { pp.remove(); this.stopSel = null; this.stopH = null; }      // the sign's card goes with it
    const t = this.liftUp('.sroads .fb.sign', 0);
    if (!t) { cb(); return; }
    this.leaving = true;
    setTimeout(function () { self.leaving = false; cb(); }, t * 1000 + 30);
  };
  // a summons taken from the lord's chest, or the chest passed by: it goes up, and the stop comes down in its place
  P.giftEnd = function (wait) {
    const self = this;
    this.leaving = true;
    const t = this.liftUp('.sroads .fb.chest', wait || 0);
    setTimeout(function () { self.leaving = false; self.giftOpen = false; self.stopSel = null; if (self.g.state === 'poi') self.stopView(); }, ((wait || 0) + t) * 1000 + 30);
  };
  // the chest comes down where the signs stood
  P.chestDrop = function () {
    const ch = this.el.overlay.querySelector('.fb.chest');
    A.play('chest_land', 0, { at: 0.36 });
    if (ch && ch.animate && !STILL()) ch.animate([
      { offset: 0, opacity: 0, transform: 'translateY(-260px) rotate(-7deg)', transformOrigin: '50% 100%', easing: 'cubic-bezier(.55, 0, .95, .6)' },
      { offset: .15, opacity: 1 },
      { offset: .55, transform: 'translateY(0) scale(1.14, .8)', transformOrigin: '50% 100%', easing: 'cubic-bezier(.25, .7, .4, 1)' },
      { offset: .74, transform: 'translateY(-12px) scale(.95, 1.07) rotate(2deg)', transformOrigin: '50% 100%', easing: 'ease-in-out' },
      { offset: .9, transform: 'translateY(0) scale(1.03, .97)', transformOrigin: '50% 100%' },
      { offset: 1, opacity: 1, transform: 'none', transformOrigin: '50% 100%' }], { duration: 660, fill: 'backwards' });
  };
  // clicked: it shudders, then the lid is thrown back on its gold, coins leap out and what it holds is laid out below
  P.openChest = function () {
    const self = this;
    if (this.giftOpening || this.giftOpen) return;
    this.giftOpening = true; A.play('chest_lock', 0);
    setTimeout(function () {
      self.giftOpening = false;
      if (self.g.state !== 'poi' || !self.g.giftDue()) return;
      self.giftOpen = true; A.play('chest_open', 0);
      self.stopView();
      const ch = self.el.overlay.querySelector('.fb.chest');
      if (!ch || !ch.animate || STILL()) return;
      for (let i = 0; i < 16; i++) {
        const s = document.createElement('i'); s.className = i % 4 === 3 ? 'chsp star' : 'chsp'; ch.appendChild(s);
        const a = -Math.PI / 2 + (i / 15 - 0.5) * 2.3 + (Math.random() - 0.5) * 0.3, d = 70 + Math.random() * 70, x = Math.cos(a) * d, y = Math.sin(a) * d;
        s.animate([
          { offset: 0, opacity: 1, transform: 'translate(0, 0) scale(.4)', easing: 'cubic-bezier(.1, .7, .3, 1)' },
          { offset: .45, opacity: 1, transform: 'translate(' + (x * 0.8).toFixed(1) + 'px, ' + y.toFixed(1) + 'px) scale(1.1)', easing: 'cubic-bezier(.5, 0, .9, .6)' },
          { offset: 1, opacity: 0, transform: 'translate(' + (x * 1.15).toFixed(1) + 'px, ' + (y + 90).toFixed(1) + 'px) scale(.7) rotate(' + (i % 2 ? 200 : -200) + 'deg)' }],
          { duration: 760 + Math.random() * 300, delay: Math.random() * 90, fill: 'both' }).onfinish = function () { s.remove(); };
      }
    }, 520);
  };
  P.arriveEnd = function () { const a = this.arr; this.arr = null; if (a) for (let i = 0; i < a.length; i++) try { a[i].finish(); } catch (e) { /* gone */ } };
  P.stopView = function () {
    const g = this.g, run = g.run, self = this;
    if (g.state !== 'poi' || !run) return;
    // everything an option does, on its button: what is gained, what it costs in blood, what it costs in gold
    // what a choice gives, then what it costs; or (later: a pact) the cost first, and what comes of it after
    const fx = function (good, bad, cost, later) {      // (good: one line, or several)
      const gd = good ? [].concat(good).map(function (t) { return '<span class="pos">' + line(t) + '</span>'; }).join('') : '', bd = bad ? '<span class="neg">' + line(bad) + '</span>' : '';
      return (later ? bd + gd : gd + bd) + (cost ? '<span class="neg">' + price(cost, run.gold >= cost) + '</span>' : '');
    };
    if (g.syncRoads()) g.save();
    // a lord has fallen: once the prize is taken and the roads are known, the chest comes down where the signs will stand,
    // and nothing else of the stop shows until a summons is taken from it (user, 2026-12-22: before, it came as a lord's
    // road was chosen)
    const gift = !g.fight && g.roads && g.giftDue() ? g.giftOffer() : null;
    const p = gift ? null : g.panels[0] || null, roads = g.fight || gift ? null : g.roads, m = g.fight || gift ? null : g.muster;      // no road out once a fight has been picked
    const items = this.stopItems = {};
    const ia = IA();
    // one floating button: a first click opens its card, a second does act() (o.one: a first click does it, its button saying all the card would)
    const fb = function (key, cls, inner, o) {
      items[key] = o;
      return '<button class="fb ' + cls + (self.stopSel === key ? ' on' : '') + (o.dim ? ' dim' : '') + '" data-a="pick" data-k="' + key + '"' + (o.u ? ' data-u="' + o.u + '"' : '') + '>' + inner + '</button>';
    };
    const buyRelic = function (i) { return function (el) {
      const o = p.relicShelf[i], id = o.id, cost = g.relicPrice(o), r = el ? el.getBoundingClientRect() : null, src = ia ? ia.relicIcon(id, 46) : '';
      if (self.did(g.buyRelic(p, i), 'relic')) { self.fly(r, self.fxEl('relic:' + id), src); self.payFx(r, cost); }
    }; };

    let opts = '', okind = '', title = '', sub = '', cap = '', acts = '', pills = '', heads = '', relicW = '';
    if (p) {
      const D = G.POI[p.type];
      title = D ? D.name : ''; sub = D ? D.desc : '';
      // ---- relics and vintages (kind 'invest'), mixed, at every stop but the campsite: as many may be bought as the gold
      // allows (user, 2026-12-23: one, and then the rest of the shelf shut, before)
      if (p.relicShelf) p.relicShelf.forEach(function (o, i) {
        if (o.sold) { relicW += '<div class="fb ware sold"></div>'; return; }      // bought: its place stays, empty
        const r = G.RELICS[o.id], rp = g.relicPrice(o), can = run.gold >= rp;
        relicW += fb('r' + i, 'ware rel', tile(ia ? ia.relicImg(o.id, 46) : esc(r.name), price(rp, can)), {
          pop: '<h4>' + r.name + '</h4><div class="k" style="color:' + KCOL[r.kind] + '">' + KIND[r.kind] + '</div><p>' + r.desc + '</p>',
          go: 'buy', cost: rp, why: can ? '' : 'Not enough gold.', act: buyRelic(i), dim: !can,
        });
      });
      // ---- what each kind of stop does
      if (p.type === 'healer') {
        // the Holy Shrine: one of three kindnesses from the Sisters of the Lamp, two free and one for gold (poi.js holyAction),
        // each picture in a ring of lamplight
        if (!p.used) {
          okind = 'holy';
          const rc0 = g.restoreCost(), NONE = { mend: 'No scars to mend.', cleanse: 'No afflictions to lift.', restore: 'Nothing to mend.' };
          const holy = function (k, name, text, good, cost) {
            const r = g.holyCan(p, k), pic = G.OfferArt ? G.OfferArt.img('holy_' + k, 46) : gl('cross', '#ffd0c8');
            opts += fb('holy' + k, 'act', act('<span class="hl">' + pic + '</span>', name, fx(good, '', cost)), {
              pop: '<h4>' + name + '</h4><p>' + text + '</p>', go: k, cost: cost, why: r === 'none' ? NONE[k] : r === 'gold' ? 'Not enough gold.' : '', dim: r !== true, one: 1,
              act: function (el) {
                const rc = el ? el.getBoundingClientRect() : null, ids = function (l) { return l.map(function (u) { return u.id; }); };
                const who = ids(g.holyWho(k)), dark = ids(g.holyWho('cleanse'));
                if (self.did(g.holyAction(p, k), 'st_' + k)) { self.stopSel = null; self.holyFx(k, who, dark, rc, cost); }
              },
            });
          };
          holy('mend', 'Mend', 'The Sisters bind your wounds, and ask nothing.', G.icon('drop', 'ii') + 'All -' + Math.round(G.HOLY_MEND * 100) + '% scars');
          holy('cleanse', 'Cleanse', 'Prayers by lamplight, until every mark fades.', G.icon('broken', 'ii') + 'All afflictions lifted');
          holy('restore', 'Restore', 'The full rite, for a tithe to the shrine.', [G.icon('drop', 'ii') + 'All scars mended', G.icon('broken', 'ii') + 'All afflictions lifted'], rc0);
        }
      } else if (p.type === 'event') {
        const info = g.eventInfo(p), free = G.freeEvent(p.ev);
        title = info.title; sub = '';
        cap = p.done || free ? '' : info.text;
        // a shrine or the altar: three offers as pictures, and the card on each says what it does
        if (!p.done && free) {
          okind = p.ev === 'altar' ? 'pact' : p.ev === 'moneylender' ? 'lender' : 'shrine';
          info.choices.forEach(function (c, i) {
            const can = !c.dis, pic = c.relic && ia ? ia.relicImg(c.relic, 46) : c.art && G.OfferArt && G.OfferArt.has(c.art) ? G.OfferArt.img(c.art, 46) : gl(c.pic || 'star', c.col || '#e9d5ff');
            opts += fb('ev' + i, 'act', act(pic, esc(c.label), fx(c.sub, c.bad, c.cost, c.later)), {
              pop: '<h4>' + esc(c.label) + '</h4><p>' + c.hint + '</p>' + (c.pick ? '' : '<div class="s">Choose one.</div>'), go: c.pick ? 'choose a soldier' : 'choose', why: c.dis || '', dim: !can, one: 1, us: c.us || null,      // us: who it marks, lit on the field while it is hovered
              act: function (el) {
                if (c.pick) { self.sacStart(p, i); return; }
                const rc = el ? el.getBoundingClientRect() : null, mr = medal(el, !!c.gift);
                if (g.eventChoose(p, i)) { self.stopSel = null; self.R.ui.mark = null; self.el.overlay.classList.remove('marks'); self.choiceFx(c, rc, mr); }
              },
            });
          });
        }
        else if (!p.done) info.choices.forEach(function (c, i) {
          pills += fb('ev' + i, 'pill', esc(c.label), { pop: (c.hint ? '<p>' + c.hint + '</p>' : '<p>' + esc(c.label) + '</p>'), go: 'choose', why: c.dis || '', dim: !!c.dis, act: function () { if (g.eventChoose(p, i)) A.play('ui_pick', 0); } });
        });
        else if (g.fight) pills += '<button class="fb pill go" data-a="go">To arms!</button>';
      } else if (p.type === 'reward') {
        title = p.title; sub = ''; okind = 'spoils';
        p.options.forEach(function (o, i) {
          const l = g.rewardLabel(o);
          const pic = !ia ? '' : o.kind === 'relic' ? ia.relicImg(o.id, 46) : o.kind === 'cons' ? ia.img(o.id, 46) : o.kind === 'unit' ? H.tagged('<img class="iic" alt="" style="width:46px;height:46px" src="' + G.Fig.icon(o.id, 46) + '">', G.UNITS[o.id]) :
            (o.kind === 'gold' ? gl('coin', '', 'gold') : gl('cross', 'var(--good)'));
          const full = o.kind === 'unit' && g.headcount() >= g.cap;
          const eff = o.kind === 'gold' ? '+' + o.amt + ' gold' : o.kind === 'unit' ? 'Joins the squad' : l.desc;
          opts += fb('rw' + i, 'act', act(pic || gl('star'), o.kind === 'gold' ? 'Gold' : l.title, fx(eff, full ? 'Squad full' : '')), {
            pop: '<h4>' + l.title + '</h4><div class="k">' + (o.kind === 'relic' ? KIND[G.RELICS[o.id].kind] : l.sub) + '</div>' + (o.kind === 'unit' ? H.plainly(function () { return '<div class="s">' + defStats(G.UNITS[o.id], o.level || 1) + '</div>' + H.unitLines(G.UNITS[o.id], o.level || 1); }) : '<p>' + l.desc + '</p>'),
            go: 'take', why: full ? 'Squad full.' : '', dim: full, one: o.kind !== 'unit', act: function (el) {
              const rc = el ? el.getBoundingClientRect() : null, mr = medal(el), r = g.takeReward(p, i);
              if (r !== true) { self.did(r); return; }
              A.play(o.kind === 'gold' ? 'st_coins' : 'loot', 0);
              if (o.kind === 'relic') self.flyFx(mr, 'relic:' + o.id, ia ? ia.relicIcon(o.id, 46) : '');
              else if (rc && o.kind === 'gold') self.coinFly(rc, self.purseEl(), 10);
              else if (mr && o.kind === 'cons') { self.bagSig = null; self.renderBag(); self.fly(mr, self.el.bag.querySelector('.cell[data-id="' + o.id + '"]'), ia ? ia.icon(o.id, 46) : ''); }
              self.leave();
            },
          });
        });
        if (!p.options.length || p.options.some(function (o) { return o.kind !== 'relic'; })) pills += '<button class="fb pill" data-a="go">Take nothing</button>';      // a pact's prize of relics is taken, not passed up
      } else if (p.type === 'sanctuary') {
        if (!p.taken && p.relics) {      // (only a save from when a lord left a relic: now the squad place is the prize, see placeFx)
          okind = 'sanct';
          p.relics.forEach(function (id, i) {
            const r = G.RELICS[id];
            opts += fb('sx' + i, 'act', act(ia ? ia.relicImg(id, 46) : 'star', r.name, fx(r.desc)), {
              pop: '<h4>' + r.name + '</h4><div class="k" style="color:' + KCOL[r.kind] + '">' + KIND[r.kind] + '</div><p>' + r.desc + '</p>', go: 'take', one: 1,
              act: function (el) { const mr = medal(el), src = ia ? ia.relicIcon(id, 46) : ''; if (g.takeRelic(p, i)) { A.play('relic', 0); g.save(); self.flyFx(mr, 'relic:' + id, src); } },
            });
          });
        }
      }
      if (g.panels.length > 1 && g.lingers(p)) pills += '<button class="fb pill go" data-a="go">Continue</button>';
    }

    // ---- the lord's chest: three summons, one to take, free. It flies into its slot, and the stop comes down. With every
    // slot full, one of the three in the slots is sold to make room for it (askSwap; user, 2026-12-23), or the chest is left
    if (gift) {
      okind = 'gift'; title = 'The Lord\'s Chest';
      const fullC = (run.calls || []).length >= g.callSlots();
      if (!gift.done && !self.giftOpen) okind = '';      // the chest is still shut: nothing laid out yet
      else if (!gift.done) {
        gift.ids.forEach(function (id, i) {
          const d = G.UNITS[id]; if (!d) return;
          const pf = H.face(id, 52);
          opts += fb('gf' + i, 'act', act('<img class="iic" alt="" style="width:46px;height:46px;--tc:' + TC(d.tier) + '" src="' + pf + '">', d.name, fx(G.SUM_ROLE[d.sum].name, fullC ? 'Slots full: sell one' : '')), {
            pop: H.callCard(d), go: 'take',
            one: !document.body.classList.contains('touch'),      // with a mouse one click takes it, its card shown on the way; a touch screen still taps twice (user, 2026-12-21)
            act: function (el) {
              if ((run.calls || []).length >= g.callSlots()) { self.askSwap(i); return; }      // no room: one of the three in the slots sold for it, or the chest left (user, 2026-12-23)
              const r = medal(el);
              if (!self.did(g.takeGift(i), 'calltoken')) return;
              self.callSig = null; self.renderCalls();
              const cs = self.el.sums.querySelectorAll('.cs.full'), slot = cs[cs.length - 1];
              self.fly(r, slot || self.el.sums, pf, slot && slot.querySelector('img'));      // into its slot, over its circle
              self.giftEnd(0.4);      // and the chest goes up, and the stop comes down
            },
          });
        });
        // (no purse of gold beside them any more: user, 2026-12-20)
      }
    }

    // the chest it all comes out of, set down where the signs stood: shut until it is clicked, then open over what it held
    let chest = '';
    if (gift) {
      const open = !!self.giftOpen || gift.done, oa = G.OfferArt;
      const ct = Math.max(1, Math.min(6, (G.UNITS[gift.ids[0]] || {}).tier || g.callTiers()[0] || 1));      // its light: the rarity it holds (user, 2026-12-22)
      chest = fb('chest', 'chest r' + ct + (open ? ' open' : self.giftOpening ? ' shake' : ''), '<img class="chi" alt="" src="' + (oa ? oa.icon((open ? 'chest_open_' : 'chest_shut_') + ct, 120) : '') + '">', { one: 1, pop: '<h4>The Lord\'s Chest</h4>', go: 'open', act: function () { if (open && !gift.done && (run.calls || []).length >= g.callSlots()) self.askSwap(null); else self.openChest(); } });
    }

    // ---- whoever waits to be hired
    let muster = '';
    if (m) {
      let row = '';
      m.offers.forEach(function (o, i) {
        if (o.sold) { row += '<div class="fb ware sold"></div>'; return; }
        const d = G.UNITS[o.unit], tc = TC(d.tier), full = !g.roomFor(d), can = run.gold >= o.price && !full, pf = face(o.unit, 92) || standing(o.unit);
        row += fb('u' + i, 'ware unit', tile(H.tagged('<img class="iic" alt="" style="width:46px;height:46px;--tc:' + tc + '" src="' + pf + '">', d), price(o.price, can)), {
          pop: '<h4>' + d.name + '</h4><div class="k" style="color:' + tc + '">' + G.ROLE_NAMES[d.role] + '</div>' + H.plainly(function () { return '<div class="s">' + defStats(d, o.level) + '</div>' + H.unitLines(d, o.level); }) + (G.placesOf(d) > 1 ? '<div class="trl"><b>Wide</b>: takes 2 squad places</div>' : ''),
          go: 'hire', cost: o.price, why: full ? (G.placesOf(d) > 1 && g.headcount() < g.cap ? 'Needs 2 squad places.' : 'Squad full.') : run.gold < o.price ? 'Not enough gold.' : '', dim: !can,
          act: function (el) { const r = el ? el.getBoundingClientRect() : null; if (self.did(g.buyUnit(m, i), 'ui_recruit')) { self.flyHire(r, pf); self.payFx(r, o.price); } },
        });
      });
      muster = '<div class="swares hire">' + row + '</div>';      // (no fresh look at them, nor at relics and vintages: user, 2026-12-19 and 2026-12-21)
    }

    // ---- the roads onward
    let signs = '';
    if (roads) {
      const boss = roads.length === 1 && roads[0].boss;
      if (!p) {
        title = boss ? 'The Way is Barred' : 'A Fork in the Road';
        const k = BAL.LEGS_PER_BIOME - 1 - (run.legsDone % BAL.LEGS_PER_BIOME);
        sub = boss ? 'Only one road leads on.' : (roads[0].fresh ? 'A new land lies ahead: ' + g.biome.name + '. ' : '') + (k === 1 ? 'The lord of this land waits beyond the next stop.' : 'The lord of this land is ' + k + ' stops away.');
      }
      roads.forEach(function (r, i) {
        const D = G.POI[r.poi] || G.POI.event, dc = boss ? '#ff6a5a' : DCOL[r.danger];
        // what the stop itself does is in its picture (the Holy Shrine's cross, the War Shrine's star...) and
        // on its card, line by line: nothing on the sign's corners (user, 2026-12-18)
        const dz = !boss && r.known ? DOES[r.poi] : null;
        let pips = ''; for (let j = 0; j <= (boss ? 2 : r.danger); j++) pips += '<i></i>';
        const turn = roads.length === 3 ? (i - 1) * 50 : roads.length === 2 ? (i ? 45 : -45) : 0;
        const arrow = '<svg class="arw" viewBox="0 0 24 24" style="transform:rotate(' + turn + 'deg)"><path d="M12 2l8 9h-5v11H9V11H4z"/></svg>';
        signs += fb('road' + i, 'sign', (ia ? ia.poiImg(boss ? 'boss' : r.known ? r.poi : 'unknown', 50) : '') + '<span class="dgr">' + arrow + '<span class="dg" style="--dc:' + dc + '">' + pips + '</span></span>', {
          pop: boss ? '<h4>' + r.bossName + '</h4><div class="k" style="color:' + dc + '">Lord of this land</div>' :
            '<h4>' + G.DANGER_NAME[r.danger] + '</h4><div class="k" style="color:' + dc + '" title="' + FOES[r.danger] + '"><span class="foes">' + '<i></i>'.repeat(r.danger + 1) + '</span></div><p>' + G.icon('arrow', 'ii') + '<b>' + (r.known ? D.name : 'Unknown') + '</b></p>' + (dz && dz.s ? '<div class="s doesl" style="color:' + dz.t + '">' + G.icon(dz.p, 'ii') + dz.s + '</div>' : ''),
          go: boss ? 'face them' : 'march', act: function () { self.takeRoad(i); },
        });
      });
    }
    const notes = [];
    for (const o of run.debts) notes.push('<span class="bad">Debt: ' + o.amt + ' gold due in ' + Math.max(0, o.due - run.legsDone) + ' roads</span>');
    for (const o of run.invests) notes.push('<span class="good">Investment: ' + o.amt + ' gold in ' + Math.max(0, o.due - run.legsDone) + ' roads</span>');

    // who can be hired down the left side, what is for sale down the right, the roads and any choice at the top
    let h = muster ? '<div class="scol left">' + muster + '</div>' : '';
    if (acts || relicW) h += '<div class="scol right">' + (relicW ? '<div class="swares relic">' + relicW + '</div>' : '') + (acts ? '<div class="sacts">' + acts + '</div>' : '') + '</div>';
    const here = p && p.type === 'reward' && g.leg ? G.POI[g.leg.isBoss ? 'sanctuary' : g.leg.road && g.leg.road.poi] : null;      // a prize waiting on arrival: the place is still named
    if (this.stopAnnounce && title) { this.stopAnnounce = false; const lb = document.getElementById('stoplabel'); lb.textContent = (here ? here.name : gift ? G.POI.sanctuary.name : title).replace(/&amp;/g, '&').replace(/&#39;/g, "'"); lb.classList.remove('show'); void lb.offsetWidth; lb.classList.add('show'); }
    if (signs || chest) h += '<div class="sroads' + (chest ? ' chestrow' : '') + '">' + (signs || chest) + '</div>';
    h += '<div class="smid' + (signs || chest || opts ? ' low' : '') + (muster ? ' beside' : '') + '">' + (cap ? '<div class="scap">' + cap + '</div>' : '') + (opts ? '<div class="sopts o-' + okind + '" style="' + this.optsClock(okind === 'gift' ? gift : p, opts) + '">' + opts + '</div>' : '') + (pills ? '<div class="spills">' + pills + '</div>' : '') + '</div>' + heads;
    const sel = this.stopSel && items[this.stopSel];
    if (!sel) this.stopSel = null;
    else h += '<div class="pop">' + sel.pop + (sel.bare ? (sel.full ? '<div class="why">' + sel.full + '</div>' : '<div class="ipr">' + price(sel.cost, !sel.why) + '</div>') :
      sel.why ? '<div class="why">' + sel.why + '</div>' : '<div class="go">' + sel.go.charAt(0).toUpperCase() + sel.go.slice(1) + (sel.cost != null ? coin(sel.cost) : '') + '</div>') + '</div>';

    const ov = this.el.overlay, fresh = !ov.firstChild || !ov.classList.contains('stop'), hadRoads = !fresh && !!ov.querySelector('.sroads .fb.sign'), hadChest = !fresh && !!ov.querySelector('.fb.chest');
    // A stop is drawn again after every tap, purchase and change of post. Building it all afresh each time (every picture
    // decoded again) is a missed frame or several on a phone, just as a soldier sets off: only what has changed is touched.
    const hc = ov.querySelector('.pop.hov'); if (hc) hc.remove();
    if (fresh) ov.innerHTML = h;
    else if (h !== this.stopH) { const t = document.createElement('template'); t.innerHTML = h; mKids(ov, t.content); const pp = ov.querySelector('.pop'); if (pp) pp._placed = null; }
    this.stopH = h;
    ov.classList.add('stop'); ov.classList.remove('hidden');
    this.fitStop();
    if (fresh) this.arriveFx(ov, false);              // the stop appears: everything arrives in order
    else if (chest && !hadChest) this.chestDrop();      // the prize taken: the lord's chest comes down
    else if (signs && !hadRoads) this.arriveFx(ov, !hadChest);      // the roads open later: their signs drop in (after the chest, the whole stop)
    ov.classList.toggle('ghost', !!(this.form || this.sac));      // out of the way while the ranks are set, or a soldier picked
    this.panelKey = 'stop';
    this.handlers = {
      pick: function (i, el) {
        const k = el.dataset.k, it = items[k];
        if (!it) return;
        if (self.stopSel !== k) {
          if (it.one && !it.why && performance.now() - (self.optsAt || 0) > 400) { self.stopSel = null; it.act(el); if (self.g.state === 'poi') self.stopView(); return; }
          self.stopSel = k; A.play('ui_pick', 0); self.stopView(); return;
        }
        if (it.why) { A.play('deny', 0); return; }
        it.act(el);
        if (self.g.state === 'poi') self.stopView();
      },
      go: function () { self.stopSel = null; self.leave(); },
    };
    this.hoverCard(!!hc);
    this.placeStop();
    if (hc && this.stopSel && this.stopSel === this.stopHov) { const pp = ov.querySelector('.pop'); if (pp) pp.style.animation = 'none'; }      // the card is already there: it only gains its last line
    if (!this.stopBound) {
      this.stopBound = true;
      // a mouse resting on something shows its card (user, 2026-12-21); a finger's first tap does, as ever
      ov.addEventListener('pointermove', function (e) {
        if (e.pointerType === 'touch') return;
        const b = !e.buttons && e.target.closest ? e.target.closest('.fb[data-k]') : null;
        self.stopHover(b && /^(u|r|gf|road)\d+$/.test(b.dataset.k) ? b.dataset.k : null);
        self.stopMark(b ? b.dataset.k : null);
      });
      ov.addEventListener('pointerleave', function () { self.stopHover(null); self.stopMark(null); });
      ov.addEventListener('pointerdown', function () { self.arriveEnd(); }, true);      // a click as the stop arrives: it is all there at once
      this.bindShopDrag();
      document.addEventListener('pointerdown', function (e) {
        if (self.sac && e.target !== self.el.cv && !(e.target.closest && e.target.closest('#roster .sc[data-u], #formhint'))) { self.sacEnd(); if (self.g.state === 'poi' && !self.form) self.stopView(); }
        if (!self.stopSel || (e.target.closest && e.target.closest('#overlay .fb, #overlay .pop'))) return;
        self.stopSel = null; if (self.g.state === 'poi' && !self.form) self.stopView();
      });
    }
  };
  // the card of what the mouse rests on, over any other card that a click left open; it goes as the mouse does
  P.stopHover = function (k) {
    if (k && this.arr && this.arr.some(function (a) { return a.playState === 'running'; })) k = null;      // still dropping in: its place is not yet its own
    if (k === (this.stopHov || null)) return;
    this.stopHov = k; this.hoverCard(false);
  };
  // an offer that marks soldiers (the War Shrine's Bear the marks) hovered: they are lit on the field, and the stop fades so
  // they can be seen under it (user, 2026-12-23)
  P.stopMark = function (k) {
    const it = k && this.stopItems && this.stopItems[k], us = it && it.us && it.us.length && !it.dim && !this.form && !this.sac && this.g.state === 'poi' ? it.us : null;
    if (this.R.ui.mark === us) return;
    this.R.ui.mark = us; this.el.overlay.classList.toggle('marks', !!us);
  };
  P.hoverCard = function (still) {
    const ov = this.el.overlay, k = this.stopHov, it = k && this.stopItems && this.stopItems[k], old = ov.querySelector('.pop.hov');
    if (old) old.remove();
    const show = !!it && k !== this.stopSel && !this.leaving && !this.form && !this.sac && ov.classList.contains('stop') && !!ov.querySelector('.fb[data-k="' + k + '"]');
    ov.classList.toggle('hovering', show);
    if (!show) return;
    const c = document.createElement('div'); c.className = 'pop hov'; if (still) c.style.animation = 'none';
    c.innerHTML = it.pop + (it.why ? '<div class="why">' + it.why + '</div>' : '');
    ov.appendChild(c); this.placeStop();
  };
  // Buying by hand: an item dragged from the rug to the backpack is bought (and put in the cell it is dropped on, if that
  // one is free for it); a soldier dragged from the hiring line onto the field is hired and stands at the post they are
  // dropped on. A plain click still works as before.
  P.bindShopDrag = function () {
    const self = this, ov = this.el.overlay, R = this.R, bag = this.el.bag;
    let d = null;
    const clear = function () {
      if (!d) return;
      if (d.ghost) d.ghost.remove();
      if (d.unit) { R.ui.form = !!self.form && self.movable(self.sel); R.ui.hover = null; R.ui.buyWide = false; }
      d = null;
    };
    const postAt = function (e) {
      const rc = self.cvBox();
      if (e.clientX < rc.left || e.clientX > rc.right || e.clientY < rc.top || e.clientY > rc.bottom) return null;
      const t = document.elementFromPoint(e.clientX, e.clientY);
      if (t && t.closest && t.closest('#overlay .fb, #overlay .pop')) return null;      // over the stop's own buttons: not a drop
      const q = self.fieldXY(e); return R.slotAt(q.x, q.y);
    };
    ov.addEventListener('pointerdown', function (e) {
      const b = e.target.closest ? e.target.closest('.fb.ware[data-k]') : null;
      if (!b || e.button > 0 || self.g.state !== 'poi' || self.form) return;
      const k = b.dataset.k, kind = k.charAt(0);
      if (kind !== 'u' || isNaN(+k.slice(1))) return;
      const im0 = b.querySelector('img');
      d = { k: k, i: +k.slice(1), unit: kind === 'u', x: e.clientX, y: e.clientY, moved: false, ghost: null, el: b, rc: b.getBoundingClientRect(), src: im0 ? im0.src : '' };
    });
    document.addEventListener('pointermove', function (e) {
      if (!d) return;
      if (!d.moved) {
        if (Math.abs(e.clientX - d.x) + Math.abs(e.clientY - d.y) <= 9) return;
        d.moved = true; self.showTip(null); self.stopHover(null);
        const im = d.el.querySelector('img');
        if (im) { d.ghost = im.cloneNode(); d.ghost.className = 'bagghost'; const r = im.getBoundingClientRect(); d.ghost.style.width = r.width + 'px'; d.ghost.style.height = r.height + 'px'; document.body.appendChild(d.ghost); }
        if (d.unit) { const m = self.g.muster, o = m && m.offers[d.i]; R.ui.buyWide = !!(o && G.UNITS[o.unit].wide); R.ui.form = true; }
      }
      if (d.ghost) { d.ghost.style.left = e.clientX + 'px'; d.ghost.style.top = e.clientY + 'px'; }
      if (d.unit) R.ui.hover = postAt(e);
    });
    const up = function (e) {
      if (!d) return;
      const was = d, g = self.g, it = self.stopItems && self.stopItems[was.k];
      const post = was.moved ? postAt(e) : null;
      clear();
      if (!was.moved) return;                                      // a click: the button's own handler has it
      // the click that follows a drag let go over the same button must not also open its card
      const eat = function (ev) { ev.stopPropagation(); ev.preventDefault(); };
      document.addEventListener('click', eat, true); setTimeout(function () { document.removeEventListener('click', eat, true); }, 0);
      if (!it || g.state !== 'poi' || !post) return;    // let go anywhere else: nothing is bought
      if (it.why) { self.toast(it.why, 'bad'); A.play('deny', 0); return; }
      if (was.unit) {
        const m = g.fight ? null : g.muster, n = g.run.roster.length, o = m && m.offers[was.i];
        if (!m || !self.did(g.buyUnit(m, was.i), 'ui_recruit')) return;
        const u = g.run.roster[g.run.roster.length - 1];
        if (u && g.run.roster.length > n) { g.setSlot(u, post.c, post.r); g.enterLeft(u); A.play('ui_drop', 0); g.save(); self.flyHire(was.rc, was.src); self.payFx(was.rc, o ? o.price : 0); }
      }
      self.stopSel = null;
      if (g.state === 'poi') self.stopView();
    };
    document.addEventListener('pointerup', up);
    document.addEventListener('pointercancel', function () { clear(); });
    // a picture must not start the browser's own image drag: that would cancel ours
    ov.addEventListener('dragstart', function (e) { e.preventDefault(); });
  };
  // A small touch screen: everything a stop lays over the field is drawn larger (G.fieldZoom), in the same places - the
  // columns down the sides, the signs in a row at the top, the choices in a row below them. A row that would run into a
  // column is drawn as large as the room beside it allows, and moved over.
  P.fitStop = function () {
    const ov = this.el.overlay, zf = G.fieldZoom || 1;
    if (zf <= 1.01) return;
    const W = CFG.W, H = CFG.H;
    const col = function (el, org) {
      if (!el) return 8;
      const z = Math.min(zf, (H - 20) / (el.offsetHeight + 8));
      el.style.transformOrigin = org; el.style.transform = 'scale(' + z.toFixed(3) + ')';
      return 12 + el.offsetWidth * z + 12;
    };
    const lc = ov.querySelector('.scol.left'), rc = ov.querySelector('.scol.right');
    let L = col(lc, '0 0'), R = W - col(rc, '100% 0');
    // wares down one side only (a stop with recruits alone): the middle keeps as clear of the other side as if a shop stood there too
    if (lc && !rc) R = W - L; else if (rc && !lc) L = W - R;
    const row = function (el, w, top) {
      const z = Math.min(zf, (R - L) / w), half = w * z / 2, cx = Math.max(L + half, Math.min(R - half, W / 2));
      el.style.left = Math.round(cx) + 'px'; el.style.top = Math.round(top) + 'px';
      el.style.transformOrigin = '50% 0'; el.style.transform = 'translateX(-50%) scale(' + z.toFixed(3) + ')';
      return z;
    };
    const sr = ov.querySelector('.sroads'), sm = ov.querySelector('.smid');
    let y = sm && sm.classList.contains('low') ? 150 : 128;
    if (sr) y = 30 + (sr.offsetHeight + 14) * row(sr, sr.offsetWidth, 30) + 14;
    if (sm) { let w = 1; for (let i = 0; i < sm.children.length; i++) w = Math.max(w, sm.children[i].offsetWidth); row(sm, w, y); }
  };
  // put the buttons that belong to a soldier over that soldier, and the open card beside its button
  P.placeStop = function () {
    const ov = this.el.overlay, R = this.R, g = this.g;
    if (!ov.classList.contains('stop')) return;
    const hb = ov.querySelectorAll('.hb');
    for (let i = 0; i < hb.length; i++) {
      const u = this.findUnit(+hb[i].dataset.u);
      if (!u) { hb[i].style.display = 'none'; continue; }
      const hx = Math.round((u.x - CFG.W / 2) * R.zoom + CFG.W / 2), hy = Math.round((u.y - R.camY) * R.zoom - (u.r + 16) * R.zoom), hk = hx + ',' + hy;
      if (hb[i]._at !== hk) { hb[i]._at = hk; hb[i].style.left = hx + 'px'; hb[i].style.top = hy + 'px'; }      // written only when it moves: a style written every frame is laid out every frame
    }
    const mu = ov.querySelector('.smuster');
    if (mu) {
      const site = g.siteOf && g.leg ? g.siteOf(g.leg) : null, at = site && G.Sites && G.Sites.musterAt ? G.Sites.musterAt(site.type) : null;
      const ml = at ? Math.round(at.x * R.zoom + CFG.W / 2) : 96, mt = at ? Math.round((site.wy + R.scroll + at.y - 5 - R.camY) * R.zoom) : 430, mz = at ? (R.zoom / 0.9).toFixed(3) : '1', mk = ml + ',' + mt + ',' + mz;
      if (mu._at !== mk) { mu._at = mk; mu.style.left = ml + 'px'; mu.style.top = mt + 'px'; mu.style.setProperty('--mz', mz); }
    }
    this.placePop(ov.querySelector('.pop:not(.hov)'), ov.querySelector('.fb.on'));
    if (this.stopHov) this.placePop(ov.querySelector('.pop.hov'), ov.querySelector('.fb[data-k="' + this.stopHov + '"]'));
  };
  P.placePop = function (pop, on) {
    if (!pop || !on) return;
    const ov = this.el.overlay, R = this.R;
    if (pop._placed === on && pop._z === R.zoom) return;      // measured and placed once; measuring forces a layout
    pop._placed = on; pop._z = R.zoom;
    const o = ov.getBoundingClientRect(), b = on.getBoundingClientRect(), k = o.width / ov.offsetWidth || 1;
    const zp = Math.min(G.fieldZoom || 1, 1.4);
    if (zp > 1.01) { pop.style.transformOrigin = '0 0'; pop.style.transform = 'scale(' + zp.toFixed(3) + ')'; }
    const bx = (b.left - o.left) / k, by = (b.top - o.top) / k, bw = b.width / k, bh = b.height / k, pw = pop.offsetWidth * zp, ph = pop.offsetHeight * zp;
    let x = bx + bw / 2 - pw / 2, y = by + bh + 8;
    const side = on.closest('.scol.left') ? 1 : on.closest('.scol.right') ? -1 : 0;
    if (side) { x = side > 0 ? bx + bw + 10 : bx - pw - 10; y = Math.min(by, ov.offsetHeight - ph - 8); }      // beside a column, not over it
    else if (y + ph > ov.offsetHeight - 8) y = by - ph - 8;
    x = Math.max(8, Math.min(ov.offsetWidth - pw - 8, x));
    pop.style.left = x + 'px'; pop.style.top = Math.max(8, y) + 'px'; pop.style.visibility = 'visible';
  };
})(typeof window !== 'undefined' ? window : globalThis);
