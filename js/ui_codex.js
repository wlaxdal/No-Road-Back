// NO ROAD BACK - the Compendium: what every stat and effect means, how the march works, and a codex of everything met on
// it (user, 2026-12-21). Opened from the title screen and the Halt menu. The codex shows what has been seen on some
// march (kept in noroadback_seen); the rest stands as a dark shape with a question mark.
(function (root) {
  'use strict';
  const G = root.G, A = G.Audio, H = G.uih;
  const P = G.UI.prototype;
  const SEEN_KEY = 'noroadback_seen';

  // ------------------------------------------------------------------ what has been seen, on any march
  // u: soldiers and summons met (hired, offered, fought beside), f: foes met, r: relics, vintages and pacts seen, i: items held
  let SEEN = null, dirty = false, saveT = 0;
  function seen() {
    if (SEEN) return SEEN;
    try { SEEN = JSON.parse(localStorage.getItem(SEEN_KEY) || 'null'); } catch (e) { SEEN = null; }
    if (!SEEN || typeof SEEN !== 'object') SEEN = {};
    for (const k of ['u', 'f', 'r', 'i']) if (!SEEN[k] || typeof SEEN[k] !== 'object') SEEN[k] = {};
    return SEEN;
  }
  function mark(k, id) { const s = seen(); if (id && !s[k][id]) { s[k][id] = 1; dirty = true; } }
  function flush() { if (!dirty) return; dirty = false; try { localStorage.setItem(SEEN_KEY, JSON.stringify(SEEN)); } catch (e) { /* storage blocked */ } }
  // looked over every so often while a march is on: who is on the field, in the squad, on offer, and what is carried
  P.codexScan = function (dt) {
    saveT += dt; if (saveT < 1) return; saveT = 0;
    const g = this.g, run = g.run; if (!run) return;
    if (g.sim) for (const u of g.sim.units) { if (u.team === 1) mark('f', u.def.id); else if (G.UNITS[u.def.id]) mark('u', u.def.id); }
    for (const u of run.roster) mark('u', u.def.id);
    for (const id of run.calls || []) mark('u', id);
    if (run.gift && run.gift.ids) for (const id of run.gift.ids) mark('u', id);
    for (const r of run.relics || []) mark('r', r.id);
    for (const id in run.cons || {}) mark('i', id);
    if (g.muster && g.muster.offers) for (const o of g.muster.offers) if (o.unit) mark('u', o.unit);
    for (const p of g.panels || []) {
      for (const o of p.relicShelf || []) mark('r', o.id);
      for (const o of p.options || []) { if (o.kind === 'relic' && o.id) mark('r', o.id); if (o.kind === 'unit' && o.id) mark('u', o.id); }
      if (p.d && p.d.pacts) for (const id of p.d.pacts) mark('r', typeof id === 'string' ? id : id.id);
    }
    flush();
  };

  // ------------------------------------------------------------------ the pages
  // two books (user, 2026-12-23): the Compendium of what there is (units, relics, items), and "?" of how the game goes
  const BOOKS = {
    cx: { title: 'Compendium', tabs: [['soldiers', 'Soldiers'], ['summons', 'Summons'], ['foes', 'Foes'], ['relics', 'Relics'], ['items', 'Items']] },
    help: { title: '?', tabs: [['stats', 'Stats'], ['effects', 'Effects'], ['march', 'The March'], ['stops', 'Stops']] },
  };
  // the written pages: [section, [[term, what it means], ...]] (filled from G.CODEX_TEXT, js/codex_text.js)
  const TEXT = function () { return G.CODEX_TEXT || {}; };

  function textPage(id) {
    const secs = TEXT()[id] || [];
    return secs.map(function (s) {
      return '<section class="cxs"><h3>' + s[0] + '</h3><dl>' + s[1].map(function (e) { return '<dt>' + e[0] + '</dt><dd>' + e[1] + '</dd>'; }).join('') + '</dl></section>';
    }).join('');
  }
  // a tile: its picture, its name, its colour; unseen, a shape and a question mark
  function tile(k, id, name, col, src) {
    const known = !!seen()[k.charAt(0) === 's' ? 'u' : k][id];
    if (!known) return '<div class="cxt un" style="--tc:' + col + '"><div class="cxp">?</div><b>?</b></div>';
    return '<div class="cxt" data-tk="cx:' + k + ':' + id + '" style="--tc:' + col + '"><div class="cxp"><img alt="" src="' + (src || '') + '"></div><b>' + name + '</b></div>';
  }
  function group(title, tiles, total, got) {
    return '<section class="cxs"><h3>' + title + '<span class="cxn">' + got + ' / ' + total + '</span></h3><div class="cxg">' + tiles + '</div></section>';
  }
  function byTier(ids, k) {
    const out = [];
    for (let t = 1; t <= 6; t++) {
      const list = ids.filter(function (id) { return G.UNITS[id].tier === t; }).sort(function (a, b) { return G.UNITS[a].name < G.UNITS[b].name ? -1 : 1; });
      if (!list.length) continue;
      const tc = G.TIERS[t].color;
      out.push(group(G.TIERS[t].name, list.map(function (id) { return tile(k, id, G.UNITS[id].name, tc, H.face(id, 64)); }).join(''), list.length, list.filter(function (id) { return seen().u[id]; }).length));
    }
    return out.join('');
  }
  function soldiersPage() {
    const ids = Object.keys(G.UNITS).filter(function (id) { const d = G.UNITS[id]; return d.tier > 0 && !d.called && (G.RECRUITABLE.indexOf(id) >= 0 || G.STARTERS.indexOf(id) >= 0); });
    return byTier(ids, 'u');
  }
  function summonsPage() { return byTier(Object.keys(G.UNITS).filter(function (id) { return G.UNITS[id].called; }), 's'); }
  function foesPage() {
    const S = seen().f, out = [], done = {};
    const lands = G.BIOMES.concat(G.BIOMES_ALT || []);
    for (const b of lands) {
      const ids = (b.enemies || []).concat(b.boss ? [b.boss] : []).filter(function (id) { return G.ENEMIES[id] && !done[id]; });
      if (!ids.length) continue;
      for (const id of ids) done[id] = 1;
      out.push(group(b.name, ids.map(function (id) { const d = G.ENEMIES[id]; return tile('f', id, d.name, d.boss ? '#ff6a5a' : '#c9a058', H.face(id, 64)); }).join(''), ids.length, ids.filter(function (id) { return S[id]; }).length));
    }
    const rest = Object.keys(G.ENEMIES).filter(function (id) { return !done[id] && !G.ENEMIES[id].hide; });
    if (rest.length) out.push(group('Collectors', rest.map(function (id) { const d = G.ENEMIES[id]; return tile('f', id, d.name, d.boss ? '#ff6a5a' : '#c9a058', H.face(id, 64)); }).join(''), rest.length, rest.filter(function (id) { return S[id]; }).length));
    return out.join('');
  }
  function relicsPage() {
    const S = seen().r, ia = G.ItemArt, out = [];
    for (const kind of [['boon', 'Relics'], ['invest', 'Vintages'], ['pact', 'Pacts']]) {
      const ids = Object.keys(G.RELICS).filter(function (id) { const r = G.RELICS[id]; return (r.kind === kind[0] || (kind[0] === 'boon' && r.kind === 'order')) && !r.hide; })
        .sort(function (a, b) { return G.RELICS[a].name < G.RELICS[b].name ? -1 : 1; });
      if (!ids.length) continue;
      out.push(group(kind[1], ids.map(function (id) { return tile('r', id, G.RELICS[id].name, kind[0] === 'pact' ? '#b672ea' : kind[0] === 'invest' ? '#62c46e' : '#e3a94a', ia ? ia.relicIcon(id, 64) : ''); }).join(''), ids.length, ids.filter(function (id) { return S[id]; }).length));
    }
    return out.join('');
  }
  function itemsPage() {
    const S = seen().i, ia = G.ItemArt, out = [];
    for (const cat of G.CAT_ORDER || Object.keys(G.CONS_CATS)) {
      const c = G.CONS_CATS[cat]; if (!c) continue;
      const ids = Object.keys(G.CONSUMABLES).filter(function (id) { return G.CONSUMABLES[id].cat === cat && !G.CONSUMABLES[id].hide; });
      if (!ids.length) continue;
      out.push(group(c.name, ids.map(function (id) { return tile('i', id, G.CONSUMABLES[id].name, c.col, ia ? ia.icon(id, 64) : ''); }).join(''), ids.length, ids.filter(function (id) { return S[id]; }).length));
    }
    return out.join('');
  }
  const PAGES = { soldiers: soldiersPage, summons: summonsPage, foes: foesPage, relics: relicsPage, items: itemsPage };

  // the card of a codex tile (on hover, or a tap)
  P.codexTip = function (key) {
    const k = key.split(':'), kind = k[0], id = k[1];
    if (kind === 'u' && G.UNITS[id]) return H.plainly(function () { return H.typeTip(G.UNITS[id]); });
    if (kind === 's' && G.UNITS[id]) return H.plainly(function () { return H.callTip(G.UNITS[id], ''); });      // with its face, as soldiers and foes are
    if (kind === 'f' && G.ENEMIES[id]) return H.plainly(function () { return H.foeTip(G.ENEMIES[id]); });
    if (kind === 'r' && G.RELICS[id]) { const r = G.RELICS[id]; return '<h4>' + r.name + '</h4><div class="k" style="color:' + (r.kind === 'pact' ? '#b672ea' : r.kind === 'invest' ? '#62c46e' : '#e3a94a') + '">' + ({ boon: 'Relic', order: 'Relic', invest: 'Vintage', pact: 'Pact' }[r.kind] || '') + '</div><div>' + r.desc + '</div>'; }
    if (kind === 'i' && G.CONSUMABLES[id]) return H.itemCard(G.CONSUMABLES[id]);
    return '';
  };

  // ------------------------------------------------------------------ the panel
  // from: 'menu' (the title screen) or 'halt' (the Halt menu): where Back goes
  P.openCodex = function (tab, from, book) {      // book: 'cx' the Compendium, 'help' the "?" pages
    const self = this;
    book = book || this.codexBook || 'cx'; this.codexBook = book;
    const B = BOOKS[book], TABS = B.tabs, last = this.codexTabs || (this.codexTabs = {});
    if (!tab || !TABS.some(function (t) { return t[0] === tab; })) tab = last[book] || TABS[0][0];
    last[book] = tab; this.codexTab = tab;
    if (from) this.codexFrom = from;
    this.openModal(); this.showTip(null);
    const body = PAGES[tab] ? PAGES[tab]() : textPage(tab);
    this.el.modal.innerHTML = '<div class="panel wide codex"><div class="phead"><h2>' + B.title + '</h2></div>' +
      '<div class="cxtabs">' + TABS.map(function (t) { return '<button class="btn small' + (t[0] === tab ? ' on' : '') + '" data-a="tab" data-t="' + t[0] + '">' + t[1] + '</button>'; }).join('') + '</div>' +
      '<div class="pbody cxb">' + (body || '<p class="dim">Nothing here yet.</p>') + '</div>' +
      '<div class="pfoot"><button class="btn" data-a="back">Back</button></div></div>';
    const pb = this.el.modal.querySelector('.cxb'); if (pb && this.codexScroll && this.codexScroll[tab]) pb.scrollTop = this.codexScroll[tab];
    this.mhandlers = {
      tab: function (i, b) { self.keepCodexScroll(); A.play('ui_pick', 0); self.openCodex(b.dataset.t, null, book); },
      back: function () { self.keepCodexScroll(); A.play('ui_pick', 0); if (self.codexFrom === 'halt') self.openPause(); else self.closeModal(); },
    };
  };
  P.keepCodexScroll = function () { const pb = this.el.modal.querySelector('.cxb'); if (pb) (this.codexScroll || (this.codexScroll = {}))[this.codexTab] = pb.scrollTop; };
  G.codexSeen = seen;
})(typeof window !== 'undefined' ? window : globalThis);
