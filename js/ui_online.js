// NO ROAD BACK - the leaderboard, online (user, 2026-12-21): posting a march's leagues with its effects display, and the
// All time and Daily Road boards. The server is cloud/worker.js, on the same site as the game; opened from a file, or a
// server without it, the boards say they are offline and the game is otherwise unchanged.
// No accounts: a name the player types and a random id kept on this device (noroadback_device).
(function (root) {
  'use strict';
  const G = root.G, A = G.Audio, H = G.uih;
  const P = G.UI.prototype;
  const esc = function (s) { return String(s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); };

  // ------------------------------------------------------------------ talking to the server
  const API = (function () {
    try { const q = new URLSearchParams(location.search).get('api'); if (q && /^https?:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/.test(q)) return q; } catch (e) { /* no location */ }
    return typeof location !== 'undefined' && /^https?:$/.test(location.protocol) ? '' : null;
  })();
  function store() { try { return localStorage; } catch (e) { return null; } }
  function device() {
    const st = store(); let d = st && st.getItem('noroadback_device');
    if (!d || !/^[a-f0-9]{32}$/.test(d)) {
      const b = new Uint8Array(16); crypto.getRandomValues(b); d = Array.from(b, function (x) { return x.toString(16).padStart(2, '0'); }).join('');
      if (st) try { st.setItem('noroadback_device', d); } catch (e) { /* blocked */ }
    }
    return d;
  }
  function getName() { const st = store(); return (st && st.getItem('noroadback_name')) || ''; }
  function setName(n) { const st = store(); if (st) try { st.setItem('noroadback_name', n); } catch (e) { /* blocked */ } }
  function call(path, body) {
    if (API === null) return Promise.reject(new Error('offline'));
    const o = body ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : {};
    return fetch(API + '/api/' + path, o).then(function (r) {
      const ct = r.headers.get('Content-Type') || '';
      if (ct.indexOf('json') < 0) throw new Error('offline');
      return r.json().then(function (j) { if (!r.ok) { const e = new Error(j.error || 'error'); e.code = j.error; throw e; } return j; });
    });
  }
  let CONF = null;
  function config() { return CONF ? Promise.resolve(CONF) : call('config').then(function (c) { CONF = c; return c; }); }

  // Turnstile, Cloudflare's check that a person is posting: loaded only when a march is posted, and only if the server has
  // a site key. It stays out of sight unless it needs the player to tick it
  let tsLoad = null;
  function turnstile(el) {
    return config().then(function (c) {
      if (!c.turnstile) return '';
      if (!tsLoad) tsLoad = new Promise(function (ok, no) {
        const s = document.createElement('script'); s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'; s.async = true;
        s.onload = function () { ok(); }; s.onerror = function () { tsLoad = null; no(new Error('check')); };
        document.head.appendChild(s);
      });
      return tsLoad.then(function () {
        return new Promise(function (ok, no) {
          el.innerHTML = '';
          root.turnstile.render(el, { sitekey: c.turnstile, appearance: 'interaction-only', theme: 'dark', callback: ok, 'error-callback': function () { no(new Error('check')); } });
        });
      });
    });
  }
  const WHY = { name: 'That name will not do. 2-16 letters, numbers, spaces.', 'daily taken': 'Today\'s Daily Road is already posted from here.', 'slow down': 'Too many posts. Try again shortly.',
    check: 'The check failed. Try again.', offline: 'The boards are offline.', version: 'This version of the game is out of date.', daily: 'That Daily Road is over.' };
  function why(e) { return WHY[e && (e.code || e.message)] || 'Could not post. Try again.'; }

  // ------------------------------------------------------------------ posting, from the end-of-march panel
  // the panel's part: a name box and Post, or why this march cannot be posted
  P.postBox = function (sum) {
    if (API === null) return '';
    if (sum.unranked) return '<div class="npost dim">A test march: not posted.</div>';
    if (sum.daily && !G.dailyLive(sum)) return '<div class="npost dim">That Daily Road was reset: not posted.</div>';      // (begun on the road before a reset)
    return '<div class="npost"><input class="nname" maxlength="16" placeholder="Your name" value="' + esc(getName()) + '" spellcheck="false" autocomplete="off">' +
      '<button class="btn primary" data-a="post">Post' + (sum.daily ? ' to the Daily Road' : '') + '</button><div class="nts"></div><div class="nmsg"></div></div>';
  };
  P.postScore = function (sum) {
    const ov = this.el.overlay, box = ov.querySelector('.npost'); if (!box || box.dataset.busy) return;
    const inp = box.querySelector('.nname'), msg = box.querySelector('.nmsg'), btn = box.querySelector('[data-a=post]');
    const name = (inp.value || '').replace(/\s+/g, ' ').trim();
    if (name.length < 2) { msg.textContent = WHY.name; inp.focus(); return; }
    box.dataset.busy = '1'; btn.disabled = true; msg.textContent = 'Posting...'; setName(name);
    const self = this;
    turnstile(box.querySelector('.nts')).then(function (token) {
      return call('score', { name: name, device: device(), leagues: sum.leagues, roads: sum.legs, lords: sum.bosses, secs: Math.round(sum.time), daily: sum.daily || null, seed: sum.seed, ver: sum.ver, gv: root.NRB_VER || null, fx: sum.fx, token: token });      // gv: the game's version, as under the title (user, 2026-12-23)
    }).then(function (r) {
      A.play('ui_pick', 0);
      sum.posted = r.id;
      box.innerHTML = '<div class="nok">' + G.icon('crown', 'ii') + 'Posted &middot; <b>#' + r.rank + '</b> ' + (sum.daily ? 'today' : 'of all time') + '</div><button class="btn small" data-a="boards">Leaderboard</button>';
      self.handlers.boards = function () { self.openBoards(sum.daily ? 'daily' : 'all'); };
    }, function (e) {
      delete box.dataset.busy; btn.disabled = false; msg.textContent = why(e);
      if (e && e.code === 'daily taken') { btn.remove(); inp.remove(); }
    });
  };

  // ------------------------------------------------------------------ the boards
  // a row's portrait: the march's standout soldier, or (posted before that was kept) the rarest of its squad
  function rowFace(x, px) {
    let id = x.best && G.UNITS[x.best] ? x.best : null;
    if (!id) { let sq = []; try { sq = JSON.parse(x.squad || '[]') || []; } catch (e) { /* none */ }
      for (const u of sq) { const d = u && G.UNITS[u.t]; if (d && (!id || (d.tier || 0) > (G.UNITS[id].tier || 0))) id = u.t; } }
    return id ? '<img class="bface" alt="" src="' + H.face(id, px) + '">' : '<i class="bface"></i>';
  }
  const MORE = '<em class="bmore">&rsaquo;</em>';      // a row opens its march
  // the title's two boards: the top ten of each, a row opening that march
  P.fillTitleBoards = function () {
    const self = this, menu = this.el.menu;
    const fill = function (cls, board) {
      const el = menu.querySelector('.tboard.' + cls + ' .tbl'); if (!el) return;
      if (API === null) { el.innerHTML = '<p class="tq">Offline</p>'; return; }
      el.innerHTML = '<p class="tq">...</p>';
      call(board === 'daily' ? 'top?board=daily&date=' + G.dailyDate() : 'top?board=all').then(function (r) {
        if (!el.isConnected) return;
        const rows = r.rows.slice(0, 10);
        el.innerHTML = rows.length ? rows.map(function (x, i) {
          return '<div class="tr1" data-a="trun" data-t="' + board + '" data-id="' + x.id + '" title="See this march"><i>' + (i + 1) + '</i>' + rowFace(x, 48) + '<span>' + esc(x.name) + '</span><b>' + x.leagues + '</b>' + MORE + '</div>';
        }).join('') : '<p class="tq">' + (board === 'daily' ? 'No one has marched it yet.' : 'No marches posted yet.') + '</p>';
        self.fitTitleBoards();      // (fitted again once filled: at the first fit the title may not have been laid out yet)
      }, function () { if (el.isConnected) el.innerHTML = '<p class="tq">Offline</p>'; });
    };
    fill('tl', 'all'); fill('tr', 'daily');
    this.fitTitleBoards();
    if (!this.tbFit) { this.tbFit = true; window.addEventListener('resize', function () { setTimeout(function () { self.fitTitleBoards(); }, 60); }); }
  };
  // the boards take the room either side of the buttons, no more: narrower where the stage is narrow, gone if too narrow
  P.fitTitleBoards = function () {
    const menu = this.el.menu, mb = menu.querySelector('.mbtns'); if (!mb) return;
    const m = mb.getBoundingClientRect();
    for (const b of menu.querySelectorAll('.tboard')) {
      b.style.width = ''; b.style.display = '';
      const r = b.getBoundingClientRect(), room = b.classList.contains('tl') ? m.left - 14 - r.left : r.right - (m.right + 14);
      if (r.width <= room) continue;
      const k = room / r.width, w = parseFloat(getComputedStyle(b).width) * k;
      if (w < 170) b.style.display = 'none'; else b.style.width = w + 'px';
    }
  };
  // a date a number of days on (or back): "2026-12-21" -> "2026-12-20"
  function shiftDay(d, n) { const t = new Date(d + 'T12:00:00Z'); t.setUTCDate(t.getUTCDate() + n); return t.toISOString().slice(0, 10); }
  // the Leaderboard: All time, the Daily Road (today's, or an earlier day's: ‹ and › step through them), and Past days, the
  // Daily Roads that were marched with each one's winner (user, 2026-12-22).
  // quiet: open without a sound or a fetch, when a march is opened over it at once. date: which day's Daily Road; with a tab
  // named and no date, today's; with neither, the day shown last (back from a march opened on it)
  P.openBoards = function (tab, quiet, date) {
    const self = this, best = G.loadBest(), dl = G.dailyMine(), today = G.dailyDate();
    if (date) this.boardDate = date; else if (tab || !this.boardDate) this.boardDate = today;
    tab = tab || this.boardTab || 'all'; this.boardTab = tab;
    const day = this.boardDate > today ? today : this.boardDate, isToday = day === today;
    const mine = tab === 'all' ? (best ? best.leagues + ' leagues' : 'No marches yet.') : dl ? (dl.leagues != null ? dl.leagues + ' leagues' : 'Under way') : 'Not marched yet.';
    const sub = tab === 'all' ? 'All time' : tab === 'days' ? 'Past Daily Roads' : 'The Daily Road &middot; ' + (isToday ? 'today' : day);
    let top = '';
    if (tab === 'daily') top = '<div class="bday"><button class="btn small" data-a="day" data-n="-1" title="The day before">&lsaquo;</button><b>' + (isToday ? 'Today' : day) + '</b>' +
      '<button class="btn small" data-a="day" data-n="1" title="The day after"' + (isToday ? ' disabled' : '') + '>&rsaquo;</button></div>';
    if (tab === 'all' || (tab === 'daily' && isToday)) top += '<div class="bmine">' + G.icon('crown', 'ii') + '<span>Your ' + (tab === 'all' ? 'best' : 'march today') + '</span><b>' + mine + '</b></div>';
    this.openModal(); this.showTip(null);
    this.el.modal.innerHTML = '<div class="panel narrow boards"><div class="phead"><h2>Leaderboard</h2><div class="sub">' + sub + '</div></div>' +
      '<div class="cxtabs">' + [['all', 'All time'], ['daily', 'Daily Road'], ['days', 'Past days']].map(function (t) { return '<button class="btn small' + (tab === t[0] ? ' on' : '') + '" data-a="tab" data-t="' + t[0] + '">' + t[1] + '</button>'; }).join('') + '</div>' +
      '<div class="pbody">' + top + '<div class="blist"><p class="dim bsoon">' + (API === null ? WHY.offline : 'Loading...') + '</p></div></div>' +
      '<div class="pfoot"><button class="btn" data-a="back">Back</button></div></div>';
    this.mhandlers = {
      tab: function (i, b) { A.play('ui_pick', 0); self.openBoards(b.dataset.t); },
      day: function (i, b) { A.play('ui_pick', 0); self.openBoards('daily', false, shiftDay(day, +b.dataset.n)); },
      pick: function (i, b) { A.play('ui_pick', 0); self.openBoards('daily', false, b.dataset.d); },
      back: function () { A.play('ui_pick', 0); self.closeModal(); },
      run: function (i, b) { A.play('ui_open', 0); self.openRun(+b.dataset.id); },
    };
    if (API === null || quiet) return;
    const list = function () { return self.el.modal.querySelector('.boards .blist'); };
    const still = function () { return self.boardTab === tab && (tab !== 'daily' || self.boardDate === day); };
    const fail = function () { const l = list(); if (l) l.innerHTML = '<p class="dim bsoon">' + WHY.offline + '</p>'; };
    if (tab === 'days') {
      call('days').then(function (r) {
        const l = list(); if (!l || !still()) return;
        if (!r.days.length) { l.innerHTML = '<p class="dim bsoon">No Daily Road has been posted yet.</p>'; return; }
        l.innerHTML = '<table class="btab"><tbody>' + r.days.map(function (x) {
          return '<tr data-a="pick" data-d="' + esc(x.date) + '"><td class="bdt">' + (x.date === today ? 'Today' : esc(x.date)) + '</td><td class="bn">' + G.icon('crown', 'ii') + esc(x.name) + '</td><td class="bl"><b>' + x.leagues + '</b> leagues</td><td class="bd">' + x.n + ' marched</td></tr>';
        }).join('') + '</tbody></table>';
      }, fail);
      return;
    }
    call(tab === 'daily' ? 'top?board=daily&date=' + day : 'top?board=all').then(function (r) {
      const l = list(); if (!l || !still()) return;
      if (!r.rows.length) { l.innerHTML = '<p class="dim bsoon">' + (tab === 'daily' && !isToday ? 'No one posted that day.' : 'No marches posted yet.') + '</p>'; return; }
      l.innerHTML = '<table class="btab"><tbody>' + r.rows.map(function (x, i) {
        return '<tr data-a="run" data-id="' + x.id + '" title="See this march"><td class="br">' + (i + 1) + '</td><td class="bn">' + rowFace(x, 56) + esc(x.name) + '</td><td class="bl"><b>' + x.leagues + '</b> leagues</td><td class="bd">' + x.roads + (x.roads === 1 ? ' road' : ' roads') + ' &middot; ' + x.lords + (x.lords === 1 ? ' lord' : ' lords') + '</td><td class="bm">' + MORE + '</td></tr>';
      }).join('') + '</tbody></table>';
    }, fail);
  };

  // a march on the board: what it marched with at the end (its effects display, as kept with the score)
  // fromTitle: Back closes it, as it was opened straight from the title's board
  P.openRun = function (id, fromTitle) {
    const self = this;
    this.el.modal.innerHTML = '<div class="panel narrow boards"><div class="phead"><h2>Loading...</h2></div><div class="pbody"></div><div class="pfoot"><button class="btn" data-a="back">Back</button></div></div>';
    this.mhandlers = { back: function () { A.play('ui_pick', 0); if (fromTitle) self.closeModal(); else self.openBoards(); } };
    call('run/' + id).then(function (r) {
      const p = self.el.modal.querySelector('.boards'); if (!p) return;
      p.querySelector('.phead').innerHTML = '<h2>' + esc(r.name) + '</h2><div class="sub">' + r.leagues + ' leagues &middot; ' + r.roads + (r.roads === 1 ? ' road' : ' roads') + ' &middot; ' + r.lords + (r.lords === 1 ? ' lord' : ' lords') + (r.daily ? ' &middot; Daily Road ' + esc(r.daily) : '') + (r.fx && r.fx.gv ? ' &middot; v' + esc(r.fx.gv) : '') + '</div>';      // (no version on marches posted before it was kept)
      p.querySelector('.pbody').innerHTML = fxView(r.fx || {});
    }, function () { const b = self.el.modal.querySelector('.boards .pbody'); if (b) b.innerHTML = '<p class="dim bsoon">' + WHY.offline + '</p>'; });
  };
  // the effects display, from effectsSnap (world.js); anything this version does not know is left out
  function fxView(fx) {
    const ia = G.ItemArt, out = [];
    const sec = function (t, body) { if (body) out.push('<section class="cxs"><h3>' + t + '</h3>' + body + '</section>'); };
    const tile = function (tk, src, label) { return src ? '<div class="fxt"' + (tk ? ' data-tk="cx:' + tk + '"' : '') + '><img alt="" src="' + src + '">' + (label ? '<i>' + label + '</i>' : '') + '</div>' : ''; };
    // its outstanding soldiers, each with what it did best, in the Metrics' colours, and no card (user, 2026-12-22: in place of the
    // squad it ended with). Posted before the eight were kept: its one standout, if it has one
    const MK = { d: ['swords', '#ecd08e'], h: ['cross', '#7cc489'], t: ['shield', '#dc7f70'] };
    const fmt = function (v) { return v >= 100000 ? (v / 1000).toFixed(0) + 'k' : v >= 10000 ? (v / 1000).toFixed(1) + 'k' : String(Math.round(v)); };      // (as the Metrics)
    const top = (fx.top || []).filter(function (u) { return G.UNITS[u.t] && MK[u.k]; });
    const os = top.length ? top.map(function (u) { return tile(null, H.face(u.t, 48), G.icon(MK[u.k][0], 'ii', MK[u.k][1]) + fmt(u.v)); }) : fx.best && G.UNITS[fx.best] ? [tile(null, H.face(fx.best, 48))] : [];
    sec('Outstanding soldiers', os.length ? '<div class="fxg">' + os.join('') + '</div>' : '');
    const rel = G.relicGroups((fx.relics || []).filter(function (r) { return G.RELICS[r.id]; }));      // (a pact fulfilled more than once: one tile, and how many)
    sec('Relics, vintages and pacts', rel.length ? '<div class="fxg">' + rel.map(function (e) { const r = e.r; return tile('r:' + r.id, ia ? ia.relicIcon(r.id, 48, r.done || G.pactDone(r)) : '', e.n > 1 ? '×' + e.n : ''); }).join('') + '</div>' : '');
    const calls = (fx.calls || []).filter(function (id) { return G.UNITS[id]; });
    sec('Summons', calls.length ? '<div class="fxg">' + calls.map(function (id) { return tile('s:' + id, H.face(id, 48)); }).join('') + '</div>' : '');
    const cons = Object.keys(fx.cons || {}).filter(function (id) { return G.CONSUMABLES[id] && fx.cons[id] > 0; });
    sec('Backpack', cons.length ? '<div class="fxg">' + cons.map(function (id) { return tile('i:' + id, ia ? ia.icon(id, 48) : '', '×' + fx.cons[id]); }).join('') + '</div>' : '');
    const bl = Object.keys(fx.bless || {}).filter(function (k) { return G.BLESS_OF[k] && fx.bless[k]; });
    sec('Blessings', bl.length ? '<dl>' + bl.map(function (k) { return '<dt>' + G.blessText(k, fx.bless[k]) + '</dt><dd></dd>'; }).join('') + '</dl>' : '');
    return out.join('') || '<p class="dim bsoon">Nothing kept.</p>';
  }
})(typeof window !== 'undefined' ? window : globalThis);
