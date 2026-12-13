// NO ROAD BACK - DOM user interface, part 3: the backpack, and what a stop looks like.
// Nothing at a stop opens a screen. Whoever can be hired stands on the road; what is for sale floats above it as
// pictures with a price; the roads onward are signposts at the top of the field. A first click on any of them opens a
// small card beside it, a second click does the thing.
(function (root) {
  'use strict';
  const G = root.G, CFG = G.CFG, BAL = G.BAL, A = G.Audio, H = G.uih;
  const P = G.UI.prototype;
  const TC = H.TC, pct = H.pct, coin = H.coin, defStats = H.defStats;
  const KIND = { boon: 'Relic', order: 'Relic', cursed: 'Cursed relic', invest: 'Investment', pact: 'Pact' };
  const KCOL = { boon: '#e3a94a', order: '#e3a94a', cursed: '#e0705e', invest: '#62c46e', pact: '#b672ea' };
  const FOES = ['Few enemies', 'More enemies', 'Many enemies'];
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
  P.renderBag = function () {
    const g = this.g, run = g.run, slots = g.syncSlots(), sim = g.sim;
    let sig = '';
    const st = slots.map(function (id) {
      if (!id) { sig += '-,'; return null; }
      const off = g.itemBlock(id), live = !!(run.stage[id] || sim.boons[id] > 0);
      sig += id + (run.cons[id] || 0) + off + (live ? 'L' : '') + ',';
      return { off: off, live: live };
    });
    if (sig === this.bagSig) return;
    this.bagSig = sig;
    let h = '';
    slots.forEach(function (id, i) {
      if (!id) { h += '<div class="cell none" data-slot="' + i + '"></div>'; return; }
      const c = G.CONSUMABLES[id], s = st[i];
      h += '<div class="cell ' + (c.stage ? 'k-road' : 'k-now') + (s.off ? ' off' : '') + (s.live ? ' live' : '') + '" data-slot="' + i + '" data-id="' + id + '" data-tk="cons:' + id + '">' +
        (IA() ? IA().img(id, 64) : '<span>' + c.name + '</span>') + '<b>x' + (run.cons[id] || 0) + '</b></div>';
    });
    this.el.bag.innerHTML = h;
    this.el.bag.parentNode.style.setProperty('--rows', Math.ceil(slots.length / 2));
    if (!this.bagBound) this.bindBag();
  };
  // a click uses the item; dragging it to another cell moves it there (the two trade places); dragging it out onto the
  // field uses it, and one that works on a single soldier works on the soldier it is dropped on
  P.bindBag = function () {
    const self = this, bag = this.el.bag;
    this.bagBound = true;
    let d = null;
    const drop = function () { if (d && d.ghost) d.ghost.remove(); const c = bag.querySelector('.cell.lift'); if (c) c.classList.remove('lift'); d = null; self.R.ui.dropU = null; };
    // the soldier of yours under the pointer, if it is over the field at all
    const over = function (e) {
      const rc = self.el.cv.getBoundingClientRect();
      if (e.clientX < rc.left || e.clientX > rc.right || e.clientY < rc.top || e.clientY > rc.bottom) return null;
      const q = self.fieldXY(e);
      return { u: self.R.unitAt(q.x, q.y, 16, true) };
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
        d.moved = true; self.showTip(null);
        const src = bag.querySelector('.cell[data-slot="' + d.slot + '"]'), im = src && src.querySelector('img');
        if (src) src.classList.add('lift');
        if (im) { d.ghost = im.cloneNode(); d.ghost.className = 'bagghost'; const r = im.getBoundingClientRect(); d.ghost.style.width = r.width + 'px'; d.ghost.style.height = r.height + 'px'; document.body.appendChild(d.ghost); }
      }
      if (d.ghost) { d.ghost.style.left = e.clientX + 'px'; d.ghost.style.top = e.clientY + 'px'; }
      if (d.moved) { const o = G.CONSUMABLES[d.id].target ? over(e) : null; self.R.ui.dropU = o ? o.u : null; }
    });
    bag.addEventListener('pointerup', function (e) {
      if (!d) return;
      const was = d; drop();
      if (!was.moved) { self.use(was.id); return; }
      const t = document.elementFromPoint(e.clientX, e.clientY), c = t && t.closest ? t.closest('.cell[data-slot]') : null;
      const f = c ? null : over(e);
      if (f) { self.use(was.id, G.CONSUMABLES[was.id].target ? f.u : null); return; }
      if (c && self.g.moveSlot(was.slot, +c.dataset.slot)) { A.play('ui_pick', 0); self.bagSig = null; self.renderBag(); if (self.g.state === 'poi') self.g.save(); }
    });
    bag.addEventListener('pointercancel', drop);
  };
  // something bought flies from where it was to where it now lives
  P.fly = function (from, to, src) {
    if (!from || !to || !src || !document.body.animate) return;
    const a = from, b = to.getBoundingClientRect();
    const im = document.createElement('img');
    im.src = src; im.className = 'flyer';
    im.style.left = a.left + 'px'; im.style.top = a.top + 'px'; im.style.width = a.width + 'px'; im.style.height = a.height + 'px';
    document.body.appendChild(im);
    const dx = b.left + b.width / 2 - (a.left + a.width / 2), dy = b.top + b.height / 2 - (a.top + a.height / 2), s = Math.max(0.3, b.width / Math.max(1, a.width));
    const an = im.animate([{ transform: 'translate(0,0) scale(1)', opacity: 1 }, { transform: 'translate(' + dx * 0.5 + 'px,' + (dy * 0.5 - 50) + 'px) scale(1.15)', opacity: 1, offset: 0.45 },
      { transform: 'translate(' + dx + 'px,' + dy + 'px) scale(' + s + ')', opacity: 0.9 }], { duration: 520, easing: 'cubic-bezier(.3,.1,.3,1)' });
    an.onfinish = function () { im.remove(); to.classList.add('got'); setTimeout(function () { to.classList.remove('got'); }, 420); };
  };

  // ================================================================ a stop, on the field
  P.hideOverlay = function () { const ov = this.el.overlay; ov.classList.add('hidden'); ov.classList.remove('stop', 'ghost'); ov.innerHTML = ''; this.panelKey = ''; this.stopSel = null; this.stopItems = null; };
  P.onPoi = function () {
    const g = this.g;
    if (!g.panels.length && !g.roads) { g.closePanel(); return; }
    if (this.stopLeg !== g.run.legsDone) {            // the sound of the place, once, as the column rolls up
      this.stopLeg = g.run.legsDone; this.stopAnnounce = true;
      const site = g.siteOf && g.leg ? g.siteOf(g.leg) : null, sting = site ? 's_' + site.type : null;
      A.play(sting && A.SOUNDS[sting] ? sting : 'arrive', 0.6);
    }
    this.stopSel = null;
    this.stopView();
  };
  // what each kind of stop does, as a badge on its signpost: c badge colour, t text colour, p picture, s what the note says
  const SWORDS = '<path d="M4 4l13 13M20 4L7 17M4.500 20l3.500-3.500M19.500 20L16 16.500" fill="none" stroke="#fff" stroke-width="2.600" stroke-linecap="round"/>';
  const DOES = {
    healer: { c: '#b8383a', t: '#ff9a94', s: 'Every scar is mended there.', p: '<path d="M9 3h6v6h6v6h-6v6H9v-6H3V9h6z"/>' },
    smith: { c: '#5f6b7a', t: '#c3ccd8', s: 'Soldiers can be tempered there.', p: '<path d="M3 4h12l4 4v3h-4V9H3zM7 9h3.400v12H7z"/>' },
    shrine: { c: '#2a8a84', t: '#7fe0d8', s: 'A blessing can be won there.', p: '<path d="M12 2l2.900 6.600 7.100.700-5.400 4.800 1.600 7L12 17.400l-6.200 3.700 1.600-7L2 9.300l7.100-.700z"/>' },
    camp: { c: '#cc561c', t: '#ffb07a', s: 'One rest there: eat, drill or forage.', p: '<path d="M12 2c1 4 6 6.500 6 12a6 6 0 0 1-12 0c0-2.500 1.200-4 2.500-5.500.300 2 1.200 3 2.200 3.300C10 8.500 10.500 5 12 2z"/>' },
    altar: { c: '#5a3a94', t: '#c0a0f4', s: 'A pact can be sworn there: suffer now, gain later.', p: '<path d="M12 2c4 6 7 9.300 7 13a7 7 0 0 1-14 0c0-3.700 3-7 7-13z"/>' },
    lair: { c: '#3a3530', t: '#e0d6c4', s: 'A beast can be fought there for its hoard.', p: SWORDS },
    moneylender: { c: '#3d8a48', t: '#9ce0a4', s: 'Gold can be invested or borrowed there.', p: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5.200" fill="none" stroke="#3d8a48" stroke-width="2"/>' },
    boss: { c: '#a02a22', t: '#ff9a94', s: 'A battle to the death with the lord.', p: SWORDS },
    unknown: { c: '#6a6258', t: '#d8d0c0', s: '', p: '<path d="M8 9a4 4 0 1 1 6.200 3.300c-1.400 1-2.200 1.700-2.200 3.200" fill="none" stroke="#fff" stroke-width="2.800" stroke-linecap="round"/><circle cx="12" cy="19.500" r="1.700"/>' },
  };
  P.showRoads = function () { this.stopSel = null; this.stopView(); };
  P.showPanel = function () { this.stopView(); };
  P.refreshOverlay = function () { if (this.g.state === 'poi' && !this.form) this.stopView(); };

  const tile = function (pic, tag, n) { return pic + (n > 1 ? '<i class="n">x' + n + '</i>' : '') + (tag ? '<span class="pr">' + tag + '</span>' : ''); };
  const act = function (pic, name, sub) { return (pic.charAt(0) === '<' ? pic : '<em class="gl">' + pic + '</em>') + '<span class="at"><b>' + name + '</b>' + (sub ? '<i>' + sub + '</i>' : '') + '</span>'; };
  const price = function (n, can) { return '<span class="g' + (can ? '' : ' no') + '"><i class="coin"></i>' + n + '</span>'; };

  P.stopView = function () {
    const g = this.g, run = g.run, self = this;
    if (g.state !== 'poi' || !run) return;
    if (g.syncRoads()) g.save();
    const p = g.panels[0] || null, roads = g.roads, m = g.fight ? null : g.muster;
    const items = this.stopItems = {};
    const ia = IA();
    // one floating button: a first click opens its card, a second does act()
    const fb = function (key, cls, inner, o) {
      items[key] = o;
      return '<button class="fb ' + cls + (self.stopSel === key ? ' on' : '') + (o.dim ? ' dim' : '') + '" data-a="pick" data-k="' + key + '"' + (o.u ? ' data-u="' + o.u + '"' : '') + '>' + inner + '</button>';
    };
    const buyCons = function (i) { return function (el) {
      const o = p.cons[i], r = el ? el.getBoundingClientRect() : null, src = ia ? ia.icon(o.id, 46) : '';
      if (!self.did(g.buyCons(p, i))) return;
      self.bagSig = null; self.renderBag();
      self.fly(r, self.el.bag.querySelector('.cell[data-id="' + o.id + '"]'), src);
    }; };
    const buyRelic = function (el) {
      const r = el ? el.getBoundingClientRect() : null, src = ia ? ia.relicIcon(p.relic.id, 46) : '';
      if (self.did(g.buyRelic(p), 'relic')) self.fly(r, document.getElementById('chipRelics'), src);
    };

    let title = '', sub = '', cap = '', wares = '', acts = '', pills = '', heads = '', shopRe = '', relicW = '';
    if (p) {
      const D = G.POI[p.type];
      title = D ? D.name : ''; sub = D ? D.desc : '';
      // ---- things for sale
      if (p.cons) p.cons.forEach(function (o, i) {
        if (!(o.left > 0)) { wares += '<div class="fb ware sold"></div>'; return; }      // bought: its place stays, empty
        const c = G.CONSUMABLES[o.id], cat = G.CONS_CATS[c.cat], have = run.cons[o.id] || 0, room = g.canCarry(o.id), can = run.gold >= o.price && room;
        wares += fb('c' + i, 'ware ' + (c.stage ? 'k-road' : 'k-now'), tile(ia ? ia.img(o.id, 46) : esc(c.name), price(o.price, can), o.left), {
          pop: '<h4>' + c.name + '</h4><div class="k" style="color:' + (c.stage ? '#8fd88a' : '#8cc0f0') + '">' + (c.stage ? 'Lasts until the next stop' : c.dur ? 'Lasts ' + c.dur + 's' : 'Used at once') + ' &middot; ' + c.tag + '</div><p>' + c.fx + '</p><div class="s">' + o.left + ' left' + (have ? ' &middot; you carry ' + have : '') + '</div>',
          go: 'buy', cost: o.price, why: !room ? (have ? 'You carry as many as fit.' : 'Your backpack is full.') : run.gold < o.price ? 'Not enough gold.' : '', act: buyCons(i), dim: !can,
        });
      });
      if (p.relic && !p.relic.sold) {
        const r = G.RELICS[p.relic.id], can = run.gold >= p.relic.price;
        relicW += fb('relic', 'ware rel', tile(ia ? ia.relicImg(p.relic.id, 46) : esc(r.name), price(p.relic.price, can)), {
          pop: '<h4>' + r.name + '</h4><div class="k" style="color:' + KCOL[r.kind] + '">' + KIND[r.kind] + '</div><p>' + r.desc + '</p>',
          go: 'buy', cost: p.relic.price, why: can ? '' : 'Not enough gold.', act: buyRelic, dim: !can,
        });
      }
      if (p.cons && p.shop !== 'stage') {
        const rc = g.shopRerollCost(p);
        shopRe = '<button class="fb reroll shop' + (run.gold >= rc ? '' : ' dim') + '" data-a="rerollshop" title="Send the items away and see what else there is (the relic stays)"><em>&#8635;</em>' + price(rc, run.gold >= rc) + '</button>';
      }
      // ---- what each kind of stop does
      if (p.type === 'smith') {
        run.roster.forEach(function (u) {
          if (u.temp || u.forge >= 3) return;
          const c = g.forgeCost(u), can = run.gold >= c;
          heads += fb('forge' + u.id, 'hb', '<em>&#9874;</em>' + price(c, can), {
            u: u.id, pop: '<h4>Temper ' + u.name + '</h4><p>&#9876; +10% damage &middot; &#9829; +10% health &middot; &#9960; +6 armor</p><div class="s">Tempered ' + u.forge + ' of 3</div>',
            go: 'temper', cost: c, why: can ? '' : 'Not enough gold.', dim: !can, act: function () { self.did(g.forgeUnit(u), 'ui_forge'); },
          });
        });
      } else if (p.type === 'camp') {
        if (!p.used) {
          const camp = function (k, pic, name, text, snd) {
            acts += fb('camp' + k, 'act', act(pic, name, { eat: '+3% health', drill: '+3% damage', forage: 'Find gold' }[k]), { pop: '<h4>' + name + '</h4><p>' + text + '</p><div class="s">One of the three, once.</div>', go: name.toLowerCase(), act: function () { self.did(g.campAction(p, k), snd); } });
          };
          camp('eat', '&#9829;', 'Eat', '&#9829; +3% maximum health for the rest of the march.', 'aheal');
          camp('drill', '&#9876;', 'Drill', '&#9876; +3% damage for the rest of the march.', 'levelup');
          camp('forage', '&#10047;', 'Forage', 'About ' + Math.round((45 + 9 * run.legsDone) * (1 + g.g('gold'))) + ' gold.', 'levelup');
        }
      } else if (p.type === 'event') {
        const info = g.eventInfo(p);
        title = info.title; sub = '';
        cap = p.done ? '' : info.text;
        if (!p.done) info.choices.forEach(function (c, i) {
          pills += fb('ev' + i, 'pill', esc(c.label), { pop: (c.hint ? '<p>' + c.hint + '</p>' : '<p>' + esc(c.label) + '</p>'), go: 'choose', why: c.dis || '', dim: !!c.dis, act: function () { if (g.eventChoose(p, i)) A.play('ui_pick', 0); } });
        });
        else if (g.fight) pills += '<button class="fb pill go" data-a="go">To arms!</button>';
      } else if (p.type === 'reward') {
        title = p.title; sub = ''; cap = p.text;
        p.options.forEach(function (o, i) {
          const l = g.rewardLabel(o);
          const pic = !ia ? '' : o.kind === 'relic' ? ia.relicImg(o.id, 46) : o.kind === 'cons' ? ia.img(o.id, 46) : o.kind === 'unit' ? '<img class="iic" alt="" style="width:46px;height:46px" src="' + G.Fig.icon(o.id, 46) + '">' :
            (o.kind === 'gold' ? '<em class="gl gold">&#9679;</em>' : o.kind === 'renown' ? '<em class="gl">&#9733;</em>' : '<em class="gl">&#10010;</em>');
          const full = o.kind === 'unit' && g.headcount() >= g.cap;
          acts += fb('rw' + i, 'act', act(pic || '<em class="gl">&#9733;</em>', l.title, o.kind === 'relic' ? 'Relic' : o.kind === 'unit' ? 'Joins you' : o.kind === 'cons' ? 'Item' : ''), {
            pop: '<h4>' + l.title + '</h4><div class="k">' + (o.kind === 'relic' ? KIND[G.RELICS[o.id].kind] : l.sub) + '</div><p>' + l.desc + '</p>' + (o.kind === 'unit' ? '<div class="s">' + defStats(G.UNITS[o.id], o.level || 1) + '</div>' : ''),
            go: 'take', why: full ? 'Your squad is full.' : '', dim: full, act: function () { const r = g.takeReward(p, i); if (r === true) { A.play('loot', 0); self.leave(); } else self.did(r); },
          });
        });
        pills += '<button class="fb pill" data-a="go">Take nothing</button>';
      } else if (p.type === 'sanctuary') {
        if (!p.taken) {
          cap = 'The lord of this land is dead. Scars are half mended. Claim one relic from the hoard.';
          p.relics.forEach(function (id, i) {
            const r = G.RELICS[id];
            acts += fb('sx' + i, 'act', act(ia ? ia.relicImg(id, 46) : '&#9733;', r.name, KIND[r.kind]), {
              pop: '<h4>' + r.name + '</h4><div class="k" style="color:' + KCOL[r.kind] + '">' + KIND[r.kind] + '</div><p>' + r.desc + '</p>', go: 'take',
              act: function (el) { const rc = el ? el.getBoundingClientRect() : null, src = ia ? ia.relicIcon(id, 46) : ''; if (g.takeRelic(p, i)) { A.play('relic', 0); g.save(); self.fly(rc, document.getElementById('chipRelics'), src); } },
            });
          });
        } else cap = 'For one night, nothing hunts you.';
      }
      if (g.panels.length > 1 && g.lingers(p)) pills += '<button class="fb pill go" data-a="go">Continue</button>';
    }

    // ---- whoever waits to be hired
    let muster = '';
    if (m) {
      const full = g.headcount() >= g.cap;
      let row = '';
      m.offers.forEach(function (o, i) {
        if (o.sold) { row += '<div class="fb ware sold"></div>'; return; }
        const d = G.UNITS[o.unit], tc = TC(d.tier), can = run.gold >= o.price && !full, pf = face(o.unit, 92) || standing(o.unit);
        row += fb('u' + i, 'ware unit', tile('<img class="iic" alt="" style="width:46px;height:46px;--tc:' + tc + '" src="' + pf + '">', price(o.price, can)), {
          pop: '<h4>' + d.name + '</h4><div class="k" style="color:' + tc + '">' + G.TIERS[d.tier].name + ' &middot; ' + G.ROLE_NAMES[d.role] + '</div><div class="s">' + defStats(d, o.level) + '</div><p>' + (d.adesc || d.desc) + '</p>',
          go: 'hire', cost: o.price, why: full ? 'Your squad is full (' + g.cap + ').' : run.gold < o.price ? 'Not enough gold.' : '', dim: !can,
          act: function () { self.did(g.buyUnit(m, i), 'ui_recruit'); },
        });
      });
      const rc = g.rerollCost(m);
      muster = '<div class="swares hire">' + row + '</div><button class="fb reroll shop' + (run.gold >= rc ? '' : ' dim') + '" data-a="reroll" title="Send these away and see who else is here"><em>&#8635;</em>' + price(rc, run.gold >= rc) + '</button>';
    }

    // ---- the roads onward
    let signs = '';
    if (roads) {
      const boss = roads.length === 1 && roads[0].boss;
      if (!p) {
        title = boss ? 'The Way is Barred' : 'A Fork in the Road';
        const k = BAL.LEGS_PER_BIOME - 1 - (run.legsDone % BAL.LEGS_PER_BIOME);
        sub = boss ? 'Only one road leads on.' : (roads[0].fresh ? 'A new land lies ahead: ' + g.biome.name + '. ' : '') + (k === 1 ? 'The lord of this land waits beyond the next stop.' : 'The lord of this land is ' + k + ' stages away.');
      }
      roads.forEach(function (r, i) {
        const D = G.POI[r.poi] || G.POI.event, dc = boss ? '#ff6a5a' : DCOL[r.danger];
        const hire = !boss && r.known && !!G.HIRES[r.poi], sells = !boss && r.known && !!G.SELLS[r.poi];
        // what the stop itself does, in whichever corner of the sign is still free
        const dz = DOES[boss ? 'boss' : r.known ? r.poi : 'unknown'];
        const does = dz ? '<i class="does ' + (!sells ? 'tr' : !hire ? 'tl' : 'br') + '" style="background:' + dz.c + '"><svg viewBox="0 0 24 24">' + dz.p + '</svg></i>' : '';
        let pips = ''; for (let j = 0; j <= (boss ? 2 : r.danger); j++) pips += '<i></i>';
        const turn = roads.length === 3 ? (i - 1) * 50 : roads.length === 2 ? (i ? 45 : -45) : 0;
        const arrow = '<svg class="arw" viewBox="0 0 24 24" style="transform:rotate(' + turn + 'deg)"><path d="M12 2l8 9h-5v11H9V11H4z"/></svg>';
        signs += fb('road' + i, 'sign', (ia ? ia.poiImg(boss ? 'boss' : r.known ? r.poi : 'unknown', 50) : '') + '<span class="dgr">' + arrow + '<span class="dg" style="--dc:' + dc + '">' + pips + '</span></span>' + (r.mod ? '<i class="mod">!</i>' : '') + (sells ? '<i class="sell"><svg viewBox="0 0 24 24"><path d="M9 2h6v2.2h-1.2v3.4c3.2 1.3 5.2 4.2 5.2 7.4 0 4-3 7-7 7s-7-3-7-7c0-3.2 2-6.1 5.2-7.4V4.2H9z"/></svg></i>' : '') + (hire ? '<i class="hire"><svg viewBox="0 0 24 24"><circle cx="12" cy="7.5" r="4.2"/><path d="M3.5 22c0-5.5 3.6-9 8.5-9s8.5 3.5 8.5 9z"/></svg></i>' : '') + does, {
          pop: boss ? '<h4>' + r.bossName + '</h4><div class="k" style="color:' + dc + '">Lord of this land</div><p>Two warbands guard the approach, then the lord. The march does not halt until it reaches them.</p><div class="s doesl" style="color:' + dz.t + '">' + dz.s + '</div><div class="s">Beyond: a sanctuary, and a new land.</div>' :
            '<h4>' + G.DANGER_NAME[r.danger] + (r.mod ? ' - ' + G.ROAD_MODS[r.mod].name : '') + '</h4><div class="k" style="color:' + dc + '">' + FOES[r.danger] + '</div><p>To <b>' + (r.known ? D.name : 'somewhere unknown') + '</b></p>',
          go: boss ? 'face them' : 'take this road', act: function () { self.takeRoad(i); },
        });
      });
    }
    const notes = [];
    if (run.debt) notes.push('<span class="bad">Debt: ' + run.debt.amt + ' gold due in ' + Math.max(0, run.debt.due - run.legsDone) + ' stages</span>');
    if (run.invest) notes.push('<span class="good">Investment: ' + run.invest.amt + ' gold in ' + Math.max(0, run.invest.due - run.legsDone) + ' stages</span>');

    // who can be hired down the left side, what is for sale down the right, the roads and any choice at the top
    let h = muster ? '<div class="scol left">' + muster + '</div>' : '';
    if (wares || acts || relicW) h += '<div class="scol right">' + (wares ? '<div class="swares">' + wares + '</div>' + shopRe : '') + (relicW ? '<div class="swares relic">' + relicW + '</div>' : '') + (acts ? '<div class="sacts">' + acts + '</div>' : '') + '</div>';
    if (this.stopAnnounce && title) { this.stopAnnounce = false; const lb = document.getElementById('stoplabel'); lb.textContent = title.replace(/&amp;/g, '&').replace(/&#39;/g, "'"); lb.classList.remove('show'); void lb.offsetWidth; lb.classList.add('show'); }
    if (signs) h += '<div class="sroads">' + signs + '</div>';
    h += '<div class="smid">' + (cap ? '<div class="scap">' + cap + '</div>' : '') + (pills ? '<div class="spills">' + pills + '</div>' : '') + '</div>' + heads;
    const sel = this.stopSel && items[this.stopSel];
    if (!sel) this.stopSel = null;
    else h += '<div class="pop">' + sel.pop + (sel.why ? '<div class="why">' + sel.why + '</div>' : '<div class="go">Click again to ' + sel.go + (sel.cost != null ? ' &middot; ' + coin(sel.cost) : '') + '</div>') + '</div>';

    const ov = this.el.overlay;
    ov.innerHTML = h;
    ov.classList.add('stop'); ov.classList.remove('hidden');
    ov.classList.toggle('ghost', !!this.form);
    this.panelKey = 'stop';
    this.handlers = {
      pick: function (i, el) {
        const k = el.dataset.k, it = items[k];
        if (!it) return;
        if (self.stopSel !== k) { self.stopSel = k; A.play('ui_pick', 0); self.stopView(); return; }
        if (it.why) { A.play('deny', 0); return; }
        it.act(el);
        if (self.g.state === 'poi') self.stopView();
      },
      reroll: function () { if (self.did(g.reroll(m), 'ui_reroll')) { self.stopSel = null; self.stopView(); const q = self.el.overlay.querySelectorAll('.ware.unit'); for (let i = 0; i < q.length; i++) q[i].classList.add('in'); } },
      rerollshop: function () { if (self.did(g.rerollShop(p), 'ui_reroll')) { self.stopSel = null; self.stopView(); const q = self.el.overlay.querySelectorAll('.swares:not(.relic):not(.hire) .ware'); for (let i = 0; i < q.length; i++) q[i].classList.add('in'); } },
      go: function () { self.stopSel = null; self.leave(); },
    };
    this.placeStop();
    if (!this.stopBound) {
      this.stopBound = true;
      document.addEventListener('pointerdown', function (e) {
        if (!self.stopSel || (e.target.closest && e.target.closest('#overlay .fb, #overlay .pop'))) return;
        self.stopSel = null; if (self.g.state === 'poi' && !self.form) self.stopView();
      });
    }
  };
  // put the buttons that belong to a soldier over that soldier, and the open card beside its button
  P.placeStop = function () {
    const ov = this.el.overlay, R = this.R, g = this.g;
    if (!ov.classList.contains('stop')) return;
    const hb = ov.querySelectorAll('.hb');
    for (let i = 0; i < hb.length; i++) {
      const u = this.findUnit(+hb[i].dataset.u);
      if (!u) { hb[i].style.display = 'none'; continue; }
      hb[i].style.left = ((u.x - CFG.W / 2) * R.zoom + CFG.W / 2) + 'px';
      hb[i].style.top = ((u.y - R.camY) * R.zoom - (u.r + 16) * R.zoom) + 'px';
    }
    const mu = ov.querySelector('.smuster');
    if (mu) {
      const site = g.siteOf && g.leg ? g.siteOf(g.leg) : null, at = site && G.Sites && G.Sites.musterAt ? G.Sites.musterAt(site.type) : null;
      if (at) { mu.style.left = (at.x * R.zoom + CFG.W / 2) + 'px'; mu.style.top = ((site.wy + R.scroll + at.y - 5 - R.camY) * R.zoom) + 'px'; mu.style.setProperty('--mz', (R.zoom / 0.9).toFixed(3)); }
      else { mu.style.left = '96px'; mu.style.top = '430px'; mu.style.setProperty('--mz', 1); }
    }
    const pop = ov.querySelector('.pop'), on = ov.querySelector('.fb.on');
    if (!pop || !on) return;
    const o = ov.getBoundingClientRect(), b = on.getBoundingClientRect(), k = o.width / ov.offsetWidth || 1;
    const bx = (b.left - o.left) / k, by = (b.top - o.top) / k, bw = b.width / k, bh = b.height / k, pw = pop.offsetWidth, ph = pop.offsetHeight;
    let x = bx + bw / 2 - pw / 2, y = by + bh + 8;
    const side = on.closest('.scol.left') ? 1 : on.closest('.scol.right') ? -1 : 0;
    if (side) { x = side > 0 ? bx + bw + 10 : bx - pw - 10; y = Math.min(by, ov.offsetHeight - ph - 8); }      // beside a column, not over it
    else if (y + ph > ov.offsetHeight - 8) y = by - ph - 8;
    x = Math.max(8, Math.min(ov.offsetWidth - pw - 8, x));
    pop.style.left = x + 'px'; pop.style.top = Math.max(8, y) + 'px'; pop.style.visibility = 'visible';
  };
})(typeof window !== 'undefined' ? window : globalThis);
