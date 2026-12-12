// NO ROAD BACK - DOM user interface, part 1: the two sidebars around the field (the march, the squad, the formation, the
// satchel, what is in effect, dispatches), tooltips and input. Part 2 (ui_panels.js) adds the stops, the squad screen
// and the menus to the same class.
(function (root) {
  'use strict';
  const G = root.G, CFG = G.CFG, A = G.Audio;
  const $ = function (id) { return document.getElementById(id); };
  const TC = function (t) { return G.TIERS[t || 1].color; };
  const pct = function (f) { return Math.round(f * 100) + '%'; };
  const sec = function (v) { return (Math.round(v * 10) / 10) + 's'; };
  const coin = function (n) { return '<span class="g"><i class="coin"></i>' + n + '</span>'; };
  const dot = function (c) { return '<span class="dot" style="background:' + c + '"></span>'; };
  // a unit's portrait where it has a drawn figure, else its colour
  const ic = function (d, px) { const src = d && d.id && G.Fig ? G.Fig.icon(d.id, px || 22) : ''; return src ? '<img class="uic" alt="" style="width:' + (px || 22) + 'px;height:' + (px || 22) + 'px" src="' + src + '">' : dot(d && d.color ? d.color : '#888'); };
  const kv = function (k, v) { return '<div><b>' + k + '</b>' + v + '</div>'; };
  const cap = function (s) { return s.charAt(0).toUpperCase() + s.slice(1); };

  // why an item cannot be used right now (see Game.itemBlock)
  const MKEYS = ['atk', 'abil', 'dot', 'sum', 'oth'];
  const MCOL = { atk: '#e8c15a', abil: '#5aa8e8', dot: '#e8744a', sum: '#b98cf0', oth: '#9aa0b0' };
  const MNAME = { atk: 'Attacks', abil: 'Abilities', dot: 'Burn and poison', sum: 'Summons', oth: 'Thorns and other' };
  const MSHORT = { atk: 'Attack', abil: 'Ability', dot: 'Burn/poison', sum: 'Summon', oth: 'Other' };
  function fmt(v) { return v >= 100000 ? (v / 1000).toFixed(0) + 'k' : v >= 10000 ? (v / 1000).toFixed(1) + 'k' : String(Math.round(v)); }
  const WHY = {
    none: 'You have none left.',
    stop: 'Not at a stop: it would wear off before the road resumes.',
    field: 'No enemy has reached the field yet.',
    noneed: 'Nobody needs it right now.',
    active: 'Already in effect.',
    march: 'Only on the open road, with most of the stage still ahead.',
    pact: 'Your pact forbids these items until it is fulfilled.',
  };
  const IMMUNE = { stun: 'stuns', fear: 'fear', charm: 'charm', root: 'roots', knock: 'knockback', burn: 'burning', poison: 'poison', silence: 'silence', slow: 'slows' };
  const PREFER = { back: ['Hunter', 'goes for the rear ranks'], weak: ['Finisher', 'goes for the weakest foe in reach'], busy: ['Opportunist', 'goes for foes that are busy fighting someone else'] };

  function hpBar(u) {
    const base = u.baseMaxHp || u.maxHp || 1, f = u.down ? 0 : Math.max(0, Math.min(1, u.hp / base)), s = u.team === 0 ? Math.min(1, u.scar) : 0;
    return '<div class="bar' + (u.team === 1 ? ' foe' : '') + '"><i style="width:' + (f * 100).toFixed(1) + '%"></i><em style="width:' + (s * 100).toFixed(1) + '%"></em></div>';
  }
  function unitName(u) { return ic(u.def) + u.name + ' <span class="dim">the ' + u.def.name + '</span>'; }
  function woes(u) {
    const p = [];
    if (u.scar > 0.005) p.push('<span class="bad">Scars ' + pct(u.scar) + '</span>');
    for (const a of u.affl) p.push('<span class="bad">' + G.AFFLICTIONS[a].name + '</span>');
    return p.join(' &middot; ');
  }
  function defStats(d, lvl) {
    const m = 1 + 0.2 * ((lvl || 1) - 1);
    const p = ['HP ' + Math.round(d.hp * m), 'Dmg ' + Math.round(d.dmg * m) + ' / ' + d.cd + 's'];
    if (d.armor) p.push('Armor ' + d.armor);
    p.push(d.range > 60 ? 'Range ' + d.range : 'Melee');
    return p.join(' &middot; ');
  }

  // ---- what a unit is and does, in words (shared by the hover tooltip and the squad screen)
  function onHitText(o) {
    const p = [];
    if (o.slow) p.push('slows by ' + pct(o.slow[0]) + ' for ' + sec(o.slow[1]));
    if (o.stun) p.push(pct(o.stun[0]) + ' chance to stun for ' + sec(o.stun[1]));
    if (o.burn) p.push('sets the target burning for ' + sec(o.burn[1]));
    if (o.poison) p.push('poisons for ' + sec(o.poison[1]));
    if (o.knock) p.push('knocks the target back');
    if (o.rot) p.push('its wounds scar ' + pct(o.rot - 1) + ' more');
    if (o.afflict) p.push(pct(o.afflict[1]) + ' chance to leave ' + G.AFFLICTIONS[o.afflict[0]].name + ' (' + G.AFFLICTIONS[o.afflict[0]].desc + ')');
    if (o.vuln) p.push('the target takes ' + pct(o.vuln[0] - 1) + ' more damage for ' + sec(o.vuln[1]));
    return p.join('; ');
  }
  function auraText(a) {
    const p = [];
    if (a.dmg) p.push('+' + pct(a.dmg) + ' damage');
    if (a.as) p.push('+' + pct(a.as) + ' attack speed');
    if (a.armor) p.push('+' + a.armor + ' armor');
    if (a.regen) p.push('regenerate ' + (a.regen * 100).toFixed(1) + '% health a second');
    return 'allies within ' + a.r + ': ' + p.join(', ');
  }
  function traits(u) {
    const d = u.def, t = [];
    if (u.champ) {
      const c = u.champ, p = ['three times the health, hits 45% harder'];
      if (c.hp) p.push('even more health');
      if (c.lifesteal) p.push('heals from the wounds it deals');
      if (c.as && !c.speed) p.push('attacks ' + pct(c.as - 1) + ' faster');
      if (c.speed) p.push('moves ' + pct(c.speed - 1) + ' and attacks ' + pct((c.as || 1) - 1) + ' faster');
      if (c.guard) p.push('braces now and then: half damage for a few seconds');
      if (c.regen) p.push('regenerates ' + pct(c.regen) + ' health a second');
      if (c.thorns) p.push('returns ' + pct(c.thorns) + ' of melee damage');
      if (c.explode) p.push('explodes when it dies');
      t.push(['Champion - ' + c.name, p.join(', ')]);
    }
    if (d.flying) t.push(['Flying', 'crosses over the battle line; most ground hazards pass beneath it']);
    if (d.cleave) t.push(['Cleave', 'every blow also hits those standing close to the target']);
    if (d.proj && d.proj.aoe) t.push(['Explosive shot', 'bursts over an area' + (d.proj.knock ? ' and throws its victims back' : '')]);
    if (d.proj && d.proj.pierce) t.push(['Piercing shot', 'passes through several enemies' + (d.proj.apierce ? ' and ignores ' + pct(d.proj.apierce) + ' of their armor' : '')]);
    if (d.range <= 60 && d.reach > 12) t.push(['Long reach', 'strikes from behind the first rank']);
    if (d.antiLarge) t.push(['Giant-killer', '+' + pct(d.antiLarge - 1) + ' damage to large foes and riders']);
    if (d.brace) t.push(['Brace', 'stops a charge dead on contact']);
    if (d.vsTag) t.push(['Bane', Object.keys(d.vsTag).map(function (k) { return '+' + pct(d.vsTag[k] - 1) + ' vs ' + (k === 'summon' ? 'summoned' : k); }).join(', ')]);
    if (d.riposte) t.push(['Riposte', pct(d.riposte) + ' chance to strike back when hit in melee']);
    if (d.frenzy) t.push(['Frenzy', 'attacks faster the more it is hurt (up to +' + pct(d.frenzy) + ')']);
    if (d.pack) t.push(['Strength in numbers', '+' + pct(d.pack.per) + ' damage for every other ' + d.name + ' (max +' + pct(d.pack.max) + ')']);
    if (d.income) t.push(['Requisition', 'earns ' + d.income + ' gold after every battle']);
    if (d.grow) t.push(['Promising', 'becomes a ' + G.UNITS[d.grow.into].name + ' after ' + d.grow.legs + ' stages' + (u.team === 0 && !u.summon ? ' (' + Math.max(0, d.grow.legs - u.grown) + ' to go)' : '')]);
    if (d.companion) t.push(['Companion', 'a ' + G.UNITS[d.companion].name + ' fights at its side']);
    if (d.resurrect) t.push(['Intercession', 'once a battle, saves a dying ally']);
    if (d.rebirth) t.push(['Rebirth', 'once a battle, rises from death in a burst of flame']);
    if (d.noHeal) t.push(['Unliving', 'cannot be healed']);
    if (d.minRange) t.push(['Siege engine', 'cannot fire at enemies closer than ' + d.minRange]);
    if (d.scarRate && d.scarRate < 1) t.push(['Hardy', 'wounds scar ' + pct(1 - d.scarRate) + ' less']);
    if (d.suicide) t.push(['Volatile', 'runs at the line and blows itself up']);
    if (d.onDeath) {
      const od = d.onDeath;
      if (od.split) t.push(['Brood', 'bursts into ' + od.split.n + ' ' + G.ENEMIES[od.split.type].name + 's when killed']);
      if (od.explode) t.push(['Death burst', 'explodes when killed']);
      if (od.buff) t.push(['Death cry', 'its death drives nearby allies into a fury']);
    }
    if (d.enrage) t.push(['Enrage', 'below ' + pct(d.enrage.at) + ' health it attacks ' + pct(d.enrage.as - 1) + ' faster']);
    if (d.prefer && PREFER[d.prefer]) t.push(PREFER[d.prefer]);
    if (u.onHit) for (const o of u.onHit) { const s = onHitText(o); if (s) t.push(['On hit', s]); }
    if (u.auras) for (const a of u.auras) t.push(['Aura', auraText(a)]);
    if (u.immune && u.immune.length) t.push(['Immune to', u.immune.map(function (k) { return IMMUNE[k] || k; }).join(', ')]);
    return t;
  }
  function conditions(u) {
    const s = [];
    const bad = function (x) { s.push('<span class="st bad">' + x + '</span>'); }, good = function (x) { s.push('<span class="st good">' + x + '</span>'); };
    if (u.down) bad('Struck down - rises when the fighting ends');
    if (u.enraged) bad('Enraged');
    if (u.stun > 0) bad('Stunned ' + sec(u.stun));
    if (u.root > 0) bad('Rooted ' + sec(u.root));
    if (u.slowT > 0) bad('Slowed ' + pct(1 - u.slowF));
    if (u.burnT > 0) bad('Burning');
    if (u.poisT > 0) bad('Poisoned');
    if (u.fearT > 0) bad('Terrified');
    if (u.silT > 0) bad('Silenced');
    if (u.charmT > 0) bad('Charmed');
    if (u.vulnT > 0) bad('Exposed +' + pct(u.vulnF - 1) + ' damage taken');
    if (u.tauntT > 0) bad('Taunted');
    if (u.guardT > 0) good('Braced -' + pct(1 - u.guardF) + ' damage taken');
    if (u.hasteT > 0) good('Hastened +' + pct(u.hasteF - 1));
    if (u.mightT > 0) good('Mighty +' + pct(u.mightF - 1));
    if (u.invisT > 0) good('Unseen');
    if (u.aDmg > 0) good('Inspired +' + pct(u.aDmg) + ' damage');
    if (u.aAs > 0) good('Quickened +' + pct(u.aAs));
    if (u.aArmor > 0) good('Shielded by an ally +' + Math.round(u.aArmor) + ' armor');
    return s;
  }
  function statGrid(g, u) {
    const d = u.def, sim = g.sim;
    const cell = function (k, v) { return '<div><span>' + k + '</span><b>' + v + '</b></div>'; };
    const red = function (a) { return a > 0 ? ' <span class="dim">(-' + pct(1 - 100 / (100 + a)) + ')</span>' : ''; };
    let h = '<div class="tg">';
    h += cell('Health', (u.down ? 0 : Math.min(Math.round(u.maxHp), Math.ceil(u.hp))) + ' / ' + Math.round(u.maxHp));
    h += cell('Damage', d.dmg > 0 ? Math.round(u.dmg) + (d.dtype === 'magic' ? ' magic' : '') : '-');
    h += cell('Attack every', d.dmg > 0 ? (d.cd / Math.max(0.1, sim.asEff(u))).toFixed(2) + 's' : '-');
    h += cell(u.range > 60 ? 'Range' : 'Reach', u.range > 60 ? Math.round(u.range) : 'melee');
    h += cell('Armor', Math.round(u.armor + (u.aArmor || 0)) + red(u.armor + (u.aArmor || 0)));
    h += cell('Speed', Math.round(u.speed));
    if (u.ward > 0) h += cell('Spell ward', Math.round(u.ward) + red(u.ward));
    if (u.crit > 0) h += cell('Critical hits', pct(u.crit) + ' x2');
    if (u.dodge > 0) h += cell('Dodge', pct(u.dodge));
    if (u.ls > 0) h += cell('Life steal', pct(u.ls));
    if (u.thorns > 0) h += cell('Thorns', pct(u.thorns));
    if (u.regen > 0) h += cell('Regeneration', (u.regen * 100).toFixed(1) + '%/s');
    return h + '</div>';
  }
  function abilityLines(u, live) {
    const d = u.def;
    let h = '';
    for (let i = 0; i < d.abils.length; i++) {
      const a = d.abils[i], info = G.abilInfo(a);
      let when = '';
      if (a.cd) {
        when = ' <em>(every ' + Math.round(a.cd * (u.acd || 1)) + 's';
        if (live && !u.down) when += u.abT[i] > 0.05 ? ', ready in ' + Math.ceil(u.abT[i]) + 's' : ', ready';
        when += ')</em>';
      }
      h += '<div><b>' + info.name + '</b>' + when + (info.text ? ': ' + info.text : '') + '</div>';
    }
    return h;
  }
  function unitTip(g, u) {
    const d = u.def, foe = u.team === 1;
    let title, sub, col = '#9aa1b0';
    if (foe) {
      title = (u.champ ? u.champ.name + ' ' : '') + d.name;
      const tags = d.tags.filter(function (t) { return t !== 'caster'; }).map(cap);
      sub = (d.boss ? 'Lord of the land' : u.champ ? 'Champion' : u.summon ? 'Summoned enemy' : 'Enemy') + (tags.length ? ' &middot; ' + tags.join(' &middot; ') : '');
      col = d.boss ? '#ff6a5a' : u.champ ? '#ffd040' : '#ff9a8a';
    } else if (u.summon) {
      title = d.name; sub = 'Summoned ally' + (u.life > 0 ? ' &middot; ' + Math.ceil(u.life) + 's left' : '');
      col = '#8fd0a0';
    } else {
      title = u.name + ' <small>the ' + d.name + '</small>';
      sub = G.TIERS[d.tier || 1].name + ' &middot; ' + G.ROLE_NAMES[d.role] + (u.temp ? ' &middot; Sellsword' : '');
      col = TC(d.tier);
    }
    let h = '<h4>' + ic(d, 26) + title + '</h4><div class="tsub" style="color:' + col + '">' + sub + '</div>' + hpBar(u) + statGrid(g, u);
    const cond = conditions(u);
    if (!foe && !u.summon) {
      if (u.scar > 0.005) cond.push('<span class="st bad">Scars -' + pct(u.scar) + ' max health' + (u.scar >= CFG.DOWN_SCAR ? ' - will die if struck down' : '') + '</span>');
      for (const a of u.affl) cond.push('<span class="st bad">' + G.AFFLICTIONS[a].name + ': ' + G.AFFLICTIONS[a].desc + '</span>');
      if (u.forge > 0) cond.push('<span class="st good">Tempered x' + u.forge + '</span>');
    }
    if (cond.length) h += '<div>' + cond.join('') + '</div>';
    const ab = abilityLines(u, true), tr = traits(u);
    if (ab || tr.length) {
      h += '<div class="ta">' + ab;
      for (const t of tr) h += '<div><b>' + t[0] + '</b>: ' + t[1] + '</div>';
      h += '</div>';
    }
    if (!foe && !u.summon) {
      h += '<div class="ta"><em>' + (u.forge ? 'Tempered ' + u.forge + 'x &middot; ' : '') + (u.kills || 0) + ' kills' + (u.temp ? ' &middot; leaves at the next stop' : '') + '</em></div>';
    }
    if (d.desc) h += '<div class="fl">' + d.desc + '</div>';
    return h;
  }

  const LORD_COL = { greenwood: '#ffc060', gloomweald: '#a8e870', mire: '#b8e040', barrow: '#9ad0ff', frostpeak: '#c8ecff', ashen: '#ff7a20', blight: '#c080ff' };
  class UI {
    constructor(game, R) {
      this.g = game; this.R = R;
      this.speed = 1; this.maxSpeed = 3; this.paused = false; this.modalOpen = false; this.form = false; this.auto = false; this.leaving = false;
      this.el = { left: $('left'), right: $('right'), overlay: $('overlay'), modal: $('modal'), menu: $('menu'), formhint: $('formhint'), fade: $('fade'), toasts: $('toasts'), meter: $('meter'),
        tip: $('tip'), bag: $('bag'), roster: $('roster'), forms: $('forms'), effects: $('effects'), stage: $('stage'), cv: $('cv') };
      this.cache = {};
      this.sq = { sel: null, tab: 'units', confirm: null };
      this.handlers = {}; this.mhandlers = {};
      this.panelKey = '';
      this.seed = 0;
      this.tipKey = null; this.tipT = 0; this.px = -1; this.py = -1; this.overCv = false; this.touchTip = false;
      this.bagSig = null; this.bagT = 0; this.fxSig = null; this.rosterSig = null; this.rosterEls = []; this.rosterState = []; this.formSig = ''; this.marks = [];
      this.bind();
      this.hook();
      this.showMenu();
    }

    // ------------------------------------------------------------------ wiring
    bind() {
      const self = this, st = this.el.stage;
      $('bspeed').onclick = function () { self.cycleSpeed(); };
      $('bpause').onclick = function () { self.togglePause(); };
      $('bsound').onclick = function () { A.init(); A.setOn(!A.on); self.cache = {}; };
      $('bmenu').onclick = function () { self.openPause(); };
      $('chipSquad').onclick = function () { self.openSquad('units'); };
      $('chipRelics').onclick = function () { self.openSquad('relics'); };
      document.addEventListener('keydown', function (e) { A.init(); self.key(e); });
      document.addEventListener('pointerdown', function () { A.init(); }, { passive: true });
      document.addEventListener('pointerup', function () { A.init(); }, { passive: true });      // some phones only let sound start as a finger lifts
      document.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('button,.click,.ucard,.rt')) A.play('click', 0.03); }, true);
      st.addEventListener('pointerdown', function (e) { self.ptr('down', e); });
      st.addEventListener('pointermove', function (e) { self.ptr('move', e); });
      st.addEventListener('pointerup', function (e) { self.ptr('up', e); });
      st.addEventListener('pointercancel', function (e) { self.ptr('cancel', e); });
      // a finger lifting is not a pointer leaving: a tapped tooltip stays up until the next tap
      st.addEventListener('pointerleave', function (e) { if (e.pointerType === 'touch') return; self.px = -1; self.overCv = false; self.showTip(null); });
      st.addEventListener('contextmenu', function (e) { e.preventDefault(); });
      const dispatch = function (map, e) {
        const b = e.target.closest ? e.target.closest('[data-a]') : null;
        if (!b || b.disabled) return false;
        const fn = map[b.dataset.a];
        if (fn) fn(b.dataset.i !== undefined ? +b.dataset.i : undefined, b);
        return true;
      };
      this.el.overlay.addEventListener('click', function (e) { dispatch(self.handlers, e); });
      this.el.menu.addEventListener('click', function (e) { dispatch(self.handlers, e); });
      this.el.modal.addEventListener('click', function (e) { if (e.target === self.el.modal) { self.closeModal(); return; } dispatch(self.mhandlers, e); });
      // the sidebars
      this.logTab = 'log';
      $('logtabs').addEventListener('click', function (e) { const b = e.target.closest ? e.target.closest('button') : null; if (b) self.setLogTab(b.dataset.t); });
      this.el.bag.addEventListener('click', function (e) { const b = e.target.closest ? e.target.closest('[data-use]') : null; if (b) self.use(b.dataset.use); });
      this.el.forms.addEventListener('click', function (e) { const b = e.target.closest ? e.target.closest('[data-f]') : null; if (b) self.pickForm(b.dataset.f); });
      this.el.formhint.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('button')) self.exitForm(); });
      this.el.roster.addEventListener('click', function (e) {
        const b = e.target.closest ? e.target.closest('[data-u]') : null;
        if (!b) return;
        const u = self.findUnit(+b.dataset.u);
        if (u) self.openSquad('units', u);
      });
    }
    hook() {
      const g = this.g, R = this.R, self = this;
      g.on('start', function () {
        self.el.menu.classList.add('hidden'); self.el.left.classList.remove('hidden'); self.el.right.classList.remove('hidden');
        self.hideOverlay(); self.closeModal(true); self.exitForm(true);
        R.reset(); self.paused = false; self.cache = {}; self.meterH = null; self.el.toasts.innerHTML = '';
        self.bagSig = null; self.fxSig = null; self.rosterSig = null; self.formSig = ''; self.frozen = null; self.showTip(null);
        R.titleCard(g.biome.name, g.biome.sub);
        self.buildMarks(g.leg);
      });
      g.on('leg', function (leg) { self.hideOverlay(); self.buildMarks(leg); });
      g.on('boss', function (u) { R.lordEnter(u, 'Lord of ' + g.leg.biome.name.replace(/^The /, 'the '), LORD_COL[g.leg.biome.id], function () { A.play('boss', 0); }); });
      g.on('champion', function (u) { self.toast('A champion approaches: ' + u.champ.name + ' ' + u.def.name, 'bad'); A.play('champion', 0.5); });
      g.on('toast', function (t, k) { self.toast(t, k); });
      g.on('lost', function () { A.play('lost', 0.3); });
      g.on('item', function () { self.bagT = 0; });
      g.on('poi', function () { self.onPoi(); });
      g.on('roads', function () { self.showRoads(); });
      g.on('biome', function (b) { R.biomeCard(b); A.play('biome', 0); });
      g.on('over', function (sum) { self.showOver(sum); });
    }
    key(e) {
      if (e.ctrlKey || e.metaKey || e.altKey || !e.key) return;     // leave the browser's own shortcuts alone
      const k = e.key.toLowerCase(), g = this.g;
      if (k === 'escape') {
        if (this.modalOpen) this.closeModal(); else if (this.form) this.exitForm(); else if (g.run && g.state !== 'menu' && g.state !== 'over') this.openPause();
        return;
      }
      if (!g.run || g.state === 'menu' || g.state === 'over') return;
      if (k === 'tab') { e.preventDefault(); if (this.modalOpen) this.closeModal(); else this.openSquad('units'); return; }
      if (k === 'm') { A.setOn(!A.on); this.cache = {}; return; }
      if (k === 'd') { this.setLogTab(this.logTab === 'log' ? 'battle' : this.logTab === 'battle' ? 'run' : 'log'); return; }
      if (this.modalOpen) return;
      if (k >= '0' && k <= '9' && k.length === 1) {              // the satchel, in the order it is listed
        const id = this.bagIds()[(+k + 9) % 10];
        if (id) this.use(id);
        return;
      }
      if (k === 'e') { this.pickForm('edit'); return; }
      if (g.state !== 'march') return;
      if (k === ' ' || k === 'p') { e.preventDefault(); this.togglePause(); }
      else if (k === 'f') this.cycleSpeed();
    }
    fullscreen() {
      try {
        if (document.fullscreenElement) document.exitFullscreen();
        else if (document.documentElement.requestFullscreen) document.documentElement.requestFullscreen().then(function () {
          if (screen.orientation && screen.orientation.lock) screen.orientation.lock('landscape').catch(function () { /* not on this device */ });
        }).catch(function () { /* not allowed */ });
      } catch (e) { /* unsupported */ }
    }
    cycleSpeed() { this.speed = this.speed >= this.maxSpeed ? 1 : this.speed + 1; }
    togglePause() { if (this.g.state === 'march') this.paused = !this.paused; }
    findUnit(id) {
      const g = this.g;
      if (!g.run || !g.sim) return null;
      for (const u of g.run.roster) if (u.id === id) return u;
      for (const u of g.sim.units) if (u.id === id && !u.dead) return u;
      return null;
    }

    // ------------------------------------------------------------------ the satchel
    use(id) {
      const g = this.g;
      if (!g.run || this.modalOpen || g.state === 'over' || g.state === 'menu') return;
      const r = g.useItem(id);
      if (r === true) {
        this.bagT = 0;
        if (g.state === 'poi') this.refreshOverlay();
        return;
      }
      A.play('deny', 0.1);
      this.toast(G.CONSUMABLES[id].name + ': ' + (WHY[r] || 'not now.'), 'bad');
    }
    // The satchel as it is listed. In a fight the list is frozen: an item used up keeps its line (and its number)
    // until the field is clear, and anything picked up joins the end of its section - so a hotkey never changes its
    // meaning in the middle of a battle.
    bagIds() {
      const g = this.g, live = g.bagList();
      if (g.state !== 'march' || !g.sim.combat) { this.frozen = null; return live; }
      if (!this.frozen) this.frozen = live.slice();
      const fz = this.frozen;
      for (const id of live) {
        if (fz.indexOf(id) >= 0) continue;
        fz.push(id);                                   // bought or gained mid-fight: goes to the end, so no number moves
      }
      return fz;
    }
    renderBag() {
      const g = this.g, run = g.run, list = this.bagIds();
      const blocks = list.map(function (id) { return g.itemBlock(id); });
      let sig = g.bagCount() + '/' + g.bagCap + ';';
      for (let i = 0; i < list.length; i++) sig += list[i] + (run.cons[list[i]] || 0) + blocks[i] + ',';
      if (sig === this.bagSig) return;
      this.bagSig = sig;
      this.set('bagv', g.bagCount() + ' / ' + g.bagCap);
      let h = '', part = '';
      list.forEach(function (id, i) {
        const c = G.CONSUMABLES[id];
        if (c.cat !== part) { part = c.cat; h += '<div class="bsec" style="color:' + G.CONS_CATS[part].col + '">' + G.CONS_CATS[part].name + '</div>'; }
        h += '<button class="item c-' + c.cat + (blocks[i] ? ' off' : '') + '" data-use="' + id + '" data-tk="cons:' + id + '"><kbd>' + (i < 10 ? (i + 1) % 10 : '') + '</kbd><span class="nm">' + c.name + '</span><span class="ct">' + (run.cons[id] || 0) + '</span></button>';
      });
      if (!list.length) h = '<div class="empty">Empty. Apothecaries, merchants and forges sell items; nothing is found on the road.<br><br>Any item can be used at any time on the march.</div>';
      this.el.bag.innerHTML = h;
    }
    // the damage meter: one row per soldier, sorted by damage dealt, for the current (or last) battle or the whole march
    renderMeter() {
      const g = this.g, key = this.logTab === 'run' ? 'r' : 'b', rows = [];
      for (const u of g.run.roster) { const o = u.mt ? u.mt[key] : null; rows.push({ id: u.id, u, o: o || G.Sim.mzero() }); }
      // those who fell stay on the roll: for the battle they died in, and for the whole march
      const fl = g.run.fallen || [];
      for (let i = 0; i < fl.length; i++) { const f = fl[i]; if (f.mt && (key === 'r' || f.bn === (g.run.battleN || 0))) rows.push({ id: 'f' + i, u: null, f, o: f.mt[key] || G.Sim.mzero() }); }
      const x = g.sim.mx[key];
      if (x.atk + x.abil + x.dot + x.sum + x.oth + x.heal > 0.5) rows.push({ id: 'x', u: null, o: x });
      let max = 0.1;
      for (const r of rows) { r.tot = r.o.atk + r.o.abil + r.o.dot + r.o.sum + r.o.oth; if (r.tot > max) max = r.tot; }
      rows.sort(function (a, b) { return b.tot - a.tot; });
      let h = '';
      for (const r of rows) {
        let bar = '';
        for (const k of MKEYS) if (r.o[k] > 0) bar += '<i style="width:' + (r.o[k] / max * 100).toFixed(1) + '%;background:' + MCOL[k] + '"></i>';
        h += '<div class="mt" data-tk="meter:' + r.id + '"><div class="l1"><span>' + (r.u ? ic(r.u.def, 18) + r.u.name : r.f ? '<span class="gone">' + ic(G.UNITS[r.f.type], 18) + '&dagger; ' + r.f.name + '</span>' : 'Items &amp; allies') + '</span><b>' + fmt(r.tot) + '</b></div><div class="bar">' + bar + '</div>' +
          '<div class="l2"><span class="h">+' + fmt(r.o.heal) + '</span>' + (r.u || r.f ? '<span class="t">-' + fmt(r.o.taken) + '</span>' : '') + '</div></div>';
      }
      if (!rows.length) h = '<div class="empty">No one is left.</div>';
      const head = '<div class="mlegend">' + MKEYS.map(function (k) { return '<span><i style="background:' + MCOL[k] + '"></i>' + MSHORT[k] + '</span>'; }).join('') + '</div><div class="mhint">totals: damage &middot; <span class="h">+healing</span> &middot; <span class="t">-taken</span></div>';
      if (this.meterH !== h) { this.meterH = h; this.el.meter.innerHTML = head + h; }
    }
    setLogTab(t) {
      this.logTab = t; this.meterH = null;
      this.el.toasts.classList.toggle('hidden', t !== 'log'); this.el.meter.classList.toggle('hidden', t === 'log');
      const bs = document.querySelectorAll('#logtabs button');
      for (let i = 0; i < bs.length; i++) bs[i].classList.toggle('on', bs[i].dataset.t === t);
      if (t !== 'log' && this.g.run) this.renderMeter();
    }
    renderEffects() {
      const g = this.g, sim = g.sim, run = g.run, rows = [];
      const longer = 1 + g.g('boonDur');
      for (const id in sim.boons) rows.push(['boon:' + id, G.CONSUMABLES[id].name, Math.ceil(sim.boons[id]) + 's', '', Math.min(1, sim.boons[id] / (G.CONSUMABLES[id].dur * longer))]);
      for (const id in run.stage) rows.push(['cons:' + id, G.CONSUMABLES[id].name, 'this stage', 'stage', 0]);
      for (const u of run.roster) if (u.temp) rows.push(['unit:' + u.id, 'Sellsword ' + u.name, 'this stage', 'stage', 0]);
      const m = run.mods || {};
      if (m.ambush > 0) rows.push(['mod:ambush', 'Hunted', m.ambush + (m.ambush > 1 ? ' stages' : ' stage'), 'mod', 0]);
      if (m.comet > 0) rows.push(['mod:comet', 'The Comet', m.comet + (m.comet > 1 ? ' stages' : ' stage'), 'mod', 0]);
      if (m.escort > 0) rows.push(['mod:escort', 'Caravan escort', 'this stage', 'mod', 0]);
      let sig = '';
      for (const r of rows) sig += r[0] + r[2] + '|';
      if (sig === this.fxSig) return;
      this.fxSig = sig;
      let h = '';
      for (const r of rows) h += '<div class="fx ' + r[3] + '" data-tk="' + r[0] + '"><span>' + r[1] + '</span><b>' + r[2] + '</b>' + (r[4] ? '<i style="width:' + (r[4] * 100).toFixed(0) + '%"></i>' : '') + '</div>';
      this.el.effects.innerHTML = h || '<div class="empty">Nothing.</div>';
    }

    // ------------------------------------------------------------------ the squad at a glance
    renderRoster() {
      const ro = this.g.run.roster;
      let sig = '';
      for (const u of ro) sig += u.id + ',';
      if (sig !== this.rosterSig) {
        this.rosterSig = sig;
        let h = '';
        for (const u of ro) h += '<div class="rt" data-tk="unit:' + u.id + '" data-u="' + u.id + '">' + (G.Fig.icon(u.def.id, 24) ? '<img alt="" src="' + G.Fig.icon(u.def.id, 24) + '">' : '<i style="background:' + u.def.color + '"></i>') + '<em><b></b><s></s></em></div>';
        this.el.roster.innerHTML = h;
        this.rosterEls = Array.prototype.slice.call(this.el.roster.children);
        this.rosterState = [];
      }
      for (let i = 0; i < ro.length; i++) {
        const u = ro[i], el = this.rosterEls[i];
        if (!el) continue;
        const base = u.baseMaxHp || u.maxHp || 1;
        const hp = u.down ? 0 : Math.round(Math.max(0, Math.min(1, u.hp / base)) * 20), sc = Math.round(Math.min(1, u.scar) * 20);
        const cls = 'rt' + (u.down ? ' down' : '') + (u.scar >= CFG.DOWN_SCAR ? ' grave' : '') + (u.affl.length ? ' affl' : '') + (u.temp ? ' temp' : '');
        const st = hp + '|' + sc + '|' + cls;
        if (this.rosterState[i] === st) continue;
        this.rosterState[i] = st;
        el.className = cls;
        const bar = el.lastChild;
        bar.firstChild.style.width = hp * 5 + '%'; bar.lastChild.style.width = sc * 5 + '%';
      }
    }

    // ------------------------------------------------------------------ formation: any time the field is clear
    // the land itself striking at the column (a web, a gas cloud, a blizzard...) locks the ranks like an enemy does
    hazardOn() { const g = this.g; if (g.state !== 'march') return false; for (const z of g.sim.zones) if (z.native) return true; return false; }
    canForm() { const g = this.g; return !!g.run && (g.state === 'poi' || (g.state === 'march' && !g.sim.combat && !this.hazardOn())); }
    pickForm(id) {
      const g = this.g;
      if (!g.run || this.modalOpen || g.state === 'over' || g.state === 'menu') return;
      if (!this.canForm()) { A.play('deny', 0.1); this.toast(this.hazardOn() && !g.sim.combat ? 'The ranks cannot be redressed while the land strikes at you.' : 'The ranks cannot be redressed while enemies are on the field.', 'bad'); return; }
      if (id === 'edit') { if (this.form) this.exitForm(); else this.enterForm(); return; }
      if (!G.FORMATIONS[id]) return;
      g.applyFormation(id);
      this.R.ui.sel = null;
      if (g.state === 'poi') { g.save(); if (!this.form) this.enterForm(); }     // step back from the stop to see the ranks reform
      this.formSig = '';
    }
    enterForm() {
      if (!this.canForm() || this.form) return;
      const ui = this.R.ui;
      this.closeModal(true);
      this.form = true; ui.form = true; ui.sel = null; ui.drag = null; ui.hover = null;
      if (this.g.state === 'poi') this.el.overlay.classList.add('hidden');
      this.el.formhint.classList.remove('hidden');
      this.formSig = '';
    }
    exitForm(quiet) {
      if (this.qdrag) { this.qdrag = false; this.R.ui.quick = false; this.R.ui.drag = null; this.R.ui.hover = null; }
      if (!this.form) return;
      const ui = this.R.ui;
      this.form = false; ui.form = false; ui.sel = null; ui.drag = null; ui.hover = null;
      this.el.formhint.classList.add('hidden');
      this.formSig = '';
      if (quiet) return;
      if (this.g.state === 'poi') { this.g.save(); this.refreshOverlay(); }
    }
    renderForms() {
      const g = this.g, cur = g.run.formation, locked = !this.canForm();
      const sig = cur + (this.form ? 'E' : '') + (locked ? 'L' : '') + g.state;
      if (sig === this.formSig) return;
      this.formSig = sig;
      let h = '';
      for (const id in G.FORMATIONS) h += '<button class="fbtn' + (cur === id ? ' on' : '') + '" data-f="' + id + '" data-tk="form:' + id + '">' + G.FORMATIONS[id].name + '</button>';
      h += '<button class="fbtn edit' + (this.form ? ' on' : '') + '" data-f="edit" data-tk="form:edit">' + (this.form ? 'Done' : 'Edit posts') + '</button>';
      this.el.forms.innerHTML = h;
      $('formbox').classList.toggle('locked', locked);
      $('formstate').textContent = locked ? (g.state === 'march' ? (g.sim.combat ? 'locked in battle' : 'locked: hazard') : '') : cur === 'custom' ? 'your own' : '';
      const f = G.FORMATIONS[cur];
      this.el.formhint.innerHTML = '<span><b>' + (f ? f.name : 'Your own formation') + '</b> &mdash; ' + (f ? f.desc : 'Arranged by hand.') +
        '<br><span class="dim">Drag a soldier to a new post, or tap one and then another to swap them. The front rank meets the enemy first.</span></span><button class="btn small primary">Done</button>';
    }

    // ------------------------------------------------------------------ pointer: tooltips everywhere, dragging in the formation editor
    fieldXY(e) {
      const rc = this.el.cv.getBoundingClientRect();
      return { x: (e.clientX - rc.left) * CFG.W / rc.width, y: (e.clientY - rc.top) * CFG.H / rc.height };
    }
    ptr(kind, e) {
      const onCv = e.target === this.el.cv, touch = e.pointerType === 'touch';
      if (kind === 'down' || kind === 'move') {
        this.px = e.clientX; this.py = e.clientY; this.overCv = onCv;
        if (!touch) { this.touchTip = false; this.hover(e.target); }
        else if (kind === 'down') { this.hover(e.target); this.touchTip = !!this.tipKey; }   // a tapped tooltip stays with its unit until the next tap
      }
      // on the march with the field clear, a soldier can be picked up and put down on another post at any time:
      // the world holds its breath while one is in hand
      if (!this.form) {
        const g = this.g, ui = this.R.ui;
        if (kind === 'down') {
          if (!onCv || this.qdrag || this.modalOpen || this.auto || g.state !== 'march' || !this.canForm()) return;
          const p = this.fieldXY(e), u = this.R.unitAt(p.x, p.y, touch ? 14 : 6, true);
          if (!u || u.down || !u.slot) return;
          this.qdrag = true; this.dragMoved = false; this.downX = p.x; this.downY = p.y;
          ui.quick = true; ui.drag = u; ui.mx = p.x; ui.my = p.y; ui.hover = this.R.slotAt(p.x, p.y);
          this.showTip(null);
          try { this.el.cv.setPointerCapture(e.pointerId); } catch (err) { /* not every pointer can be captured */ }
        } else if (this.qdrag) {
          const p = this.fieldXY(e), slot = this.R.slotAt(p.x, p.y);
          ui.mx = p.x; ui.my = p.y;
          if (kind === 'move') {
            ui.hover = slot;
            if (Math.abs(p.x - this.downX) + Math.abs(p.y - this.downY) > 9) this.dragMoved = true;
          } else {
            const u = ui.drag;
            if (kind === 'up' && u && !u.dead && this.dragMoved && slot) { g.setSlot(u, slot.c, slot.r); this.formSig = ''; A.play('ui_drop', 0); }
            this.qdrag = false; ui.quick = false; ui.drag = null; ui.hover = null;
          }
        }
        return;
      }
      // editing posts: drag a soldier onto a post, or tap two soldiers to swap them
      if (!onCv && kind === 'down') return;
      const p = this.fieldXY(e), ui = this.R.ui, g = this.g;
      ui.mx = p.x; ui.my = p.y;
      const slot = this.R.slotAt(p.x, p.y);
      if (kind === 'down') {
        const u = this.R.unitAt(p.x, p.y, touch ? 14 : 8, true);
        this.prevSel = ui.sel; ui.drag = null;
        if (u) { ui.drag = u; this.dragMoved = false; this.downX = p.x; this.downY = p.y; }
        else if (ui.sel && slot) { g.setSlot(ui.sel, slot.c, slot.r); ui.sel = null; this.formSig = ''; A.play('ui_drop', 0); }
        else ui.sel = null;
        ui.hover = slot;
      } else if (kind === 'move') {
        ui.hover = ui.drag || ui.sel ? slot : null;
        if (ui.drag && Math.abs(p.x - this.downX) + Math.abs(p.y - this.downY) > 9) this.dragMoved = true;
      } else {
        const u = ui.drag;
        if (u && kind === 'up' && !u.dead) {
          if (this.dragMoved) { if (slot) { g.setSlot(u, slot.c, slot.r); this.formSig = ''; A.play('ui_drop', 0); } ui.sel = null; }
          else if (this.prevSel && this.prevSel !== u && !this.prevSel.dead && u.slot) { g.setSlot(this.prevSel, u.slot.c, u.slot.r); ui.sel = null; this.formSig = ''; A.play('ui_drop', 0); }
          else ui.sel = this.prevSel === u ? null : u;
        }
        ui.drag = null; ui.hover = null;
      }
    }
    // what is under the pointer: something in a sidebar or panel that carries a tooltip, or a unit on the field
    hover(target) {
      let key = null;
      const el = target && target.closest ? target.closest('[data-tk]') : null;
      if (el) key = el.dataset.tk;
      else if (this.overCv && this.g.run && !this.R.ui.drag && !this.modalOpen && this.el.overlay.classList.contains('hidden')) {
        const rc = this.el.cv.getBoundingClientRect();
        const u = this.R.unitAt((this.px - rc.left) * CFG.W / rc.width, (this.py - rc.top) * CFG.H / rc.height, 5);
        if (u) key = 'unit:' + u.id;
      }
      this.showTip(key);
    }
    tipHtml(key) {
      const g = this.g, i = key.indexOf(':'), kind = key.slice(0, i), id = key.slice(i + 1);
      if (!g.run) return '';
      if (kind === 'unit') {
        const u = this.findUnit(+id);
        this.R.ui.hoverU = u;
        return u ? unitTip(g, u) : '';
      }
      if (kind === 'meter') {
        const f = id.charAt(0) === 'f' ? (g.run.fallen || [])[+id.slice(1)] : null;
        let m;
        const u = f ? { name: f.name, def: G.UNITS[f.type] || { name: 'soldier' } } : id === 'x' ? null : this.findUnit(+id);
        m = f ? f.mt : u ? u.mt : g.sim.mx;
        if (!m) return '';
        if (f && f.bn !== (g.run.battleN || 0)) m = { b: G.Sim.mzero(), r: m.r };
        const part = function (t, o) {
          const tot = o.atk + o.abil + o.dot + o.sum + o.oth;
          const line = function (k) { const v = o[k]; return v > 0.5 ? '<div class="mrow"><span><i style="background:' + MCOL[k] + '"></i>' + MNAME[k] + '</span><b>' + fmt(v) + '</b><em>' + (tot ? Math.round(v / tot * 100) : 0) + '%</em></div>' : ''; };
          return '<div class="tsub">' + t + (u ? ' &middot; ' + Math.round(o.t) + 's in combat' : '') + '</div>' +
            '<div class="mrow tot"><span>Damage dealt</span><b>' + fmt(tot) + '</b><em></em></div>' + line('atk') + line('abil') + line('dot') + line('sum') + line('oth') +
            '<div class="mrow"><span><i style="background:#58d068"></i>Healing done</span><b>' + fmt(o.heal) + '</b><em></em></div>' +
            (u ? '<div class="mrow"><span><i style="background:#e85040"></i>Damage taken</span><b>' + fmt(o.taken) + '</b><em></em></div>' : '');
        };
        return '<h4>' + (u ? u.name + ' <span class="dim">the ' + u.def.name + (f ? ' &middot; fallen at stage ' + (f.leg + 1) : '') + '</span>' : 'Items and unled allies') + '</h4>' + part('This battle', m.b) + part('Whole march', m.r);
      }
      if (kind === 'cons' || kind === 'boon') {
        const c = G.CONSUMABLES[id];
        if (!c) return '';
        const n = g.run.cons[id] || 0;
        let h = '<h4>' + c.name + '</h4><div class="tsub" style="color:' + G.CONS_CATS[c.cat].col + '">' + G.CONS_CATS[c.cat].name + ' &middot; ' + c.tag + '</div><div>' + c.desc + '</div>';
        if (kind === 'boon') return h + '<div class="ok">In effect for ' + Math.ceil(g.sim.boons[id] || 0) + 's more.</div>';
        if (g.run.stage[id]) h += '<div class="ok">In effect until the next stop.</div>';
        if (n > 0) { const why = g.itemBlock(id); h += why ? '<div class="why">' + WHY[why] + '</div>' : '<div class="ok">Click to use.</div>'; }
        return h;
      }
      if (kind === 'form') {
        if (id === 'edit') return '<h4>Edit posts</h4><div>Place soldiers one by one: drag a soldier to a new post, or tap one and then another to swap them. (E)</div>' + (this.canForm() ? '' : '<div class="why">Locked while enemies are on the field.</div>');
        const f = G.FORMATIONS[id];
        return f ? '<h4>' + f.name + '</h4><div>' + f.desc + '</div>' + (this.canForm() ? '' : '<div class="why">Locked while enemies are on the field.</div>') : '';
      }
      if (kind === 'mod') {
        return { ambush: '<h4>Hunted</h4><div>Hunters are on your trail: more warbands, led by champions, striking from the flanks.</div>',
          comet: '<h4>The Comet</h4><div>20% more enemies, 50% more gold.</div>',
          escort: '<h4>Caravan escort</h4><div>25% more enemies on this stage. The caravan master pays on arrival.</div>' }[id] || '';
      }
      if (kind === 'relic') { const r = G.RELICS[id]; return r ? '<h4>' + r.name + '</h4><div>' + r.desc + '</div>' : ''; }
      return '';
    }
    showTip(key) {
      const tip = this.el.tip;
      if (key !== this.tipKey) { this.tipKey = key; this.R.ui.hoverU = null; }
      if (!key) { if (!tip.classList.contains('hidden')) tip.classList.add('hidden'); return; }
      const h = this.tipHtml(key);
      if (!h) { tip.classList.add('hidden'); return; }
      if (this.tipH !== h) { this.tipH = h; tip.innerHTML = h; }
      tip.classList.remove('hidden');
      // place it beside the pointer, inside the stage
      const SW = G.stageW || CFG.STAGE_W, z = G.uiZoom || 1;
      const rc = this.el.stage.getBoundingClientRect(), s = rc.width / SW || 1;
      const mx = (this.px - rc.left) / s, my = (this.py - rc.top) / s;
      const tr = tip.getBoundingClientRect(), w = tr.width / s, hh = tr.height / s;
      let x = mx + 16, y = my + 14;
      if (x + w > SW - 6) x = mx - w - 14;
      if (x < 6) x = 6;
      if (y + hh > CFG.H - 6) y = Math.max(6, CFG.H - 6 - hh);
      tip.style.left = Math.round(x / z) + 'px'; tip.style.top = Math.round(y / z) + 'px';
    }

    // ------------------------------------------------------------------ dispatches
    toast(text, kind) {
      if (this.el.right.classList.contains('hidden')) {             // no march under way: the title screen has one line for this
        const b = this.el.menu.querySelector('.best');
        if (b) b.textContent = text;
        return;
      }
      const box = this.el.toasts, d = document.createElement('div');
      d.className = 'toast ' + (kind || ''); d.textContent = text;
      box.appendChild(d);
      while (box.children.length > 9) box.removeChild(box.firstChild);
      setTimeout(function () { d.classList.add('old'); }, 7000);
    }

    // ------------------------------------------------------------------ sidebars (called every frame)
    set(id, v) { if (this.cache[id] !== v) { this.cache[id] = v; $(id).textContent = v; } }
    cls(id, name, on) { const k = id + '.' + name; if (this.cache[k] !== on) { this.cache[k] = on; $(id).classList.toggle(name, on); } }
    buildMarks(leg) {
      let h = '';
      this.marks = [];
      // nothing on the stage bar tells where the enemy waits
      $('legmarks').innerHTML = h;
    }
    update(dt) {
      const g = this.g;
      if (!g.run || g.state === 'menu') { this.ambience(dt); return; }
      const run = g.run, sim = g.sim, leg = g.leg, march = g.state === 'march';
      // a fight has begun: the ranks can no longer be redressed
      if (this.form && march && sim.combat) { this.exitForm(true); this.toast('To arms! The ranks are locked until the field is clear.', 'bad'); }
      else if ((this.form || this.qdrag) && march && this.hazardOn()) this.exitForm(true);
      let alive = 0, down = 0, hired = 0;
      for (const u of run.roster) { if (u.temp) hired++; else if (u.down) down++; else if (!u.dead) alive++; }
      this.set('goldv', run.gold);
      this.set('squadv', alive + ' / ' + g.cap + (hired ? ' +' + hired : '') + (down ? ' (' + down + ' down)' : ''));
      this.set('renownv', this.renownText());
      this.set('relicv', run.relics.length);
      const tight = (G.sideZoom || 1) > 1.15;                    // a phone: four buttons share one row
      this.set('bspeed', (tight ? '' : 'Speed ') + this.speed + 'x');
      this.set('bpause', this.paused ? 'Resume' : 'Pause');
      this.set('bsound', A.on ? (tight ? 'Sound' : 'Sound on') : 'Muted');
      if (leg) {
        const b = leg.biome;
        this.set('legname', b.name + (run.cycle ? ' (cycle ' + (run.cycle + 1) + ')' : ''));
        let sub;
        if (leg.skirmish) sub = 'Skirmish';
        else if (leg.isBoss) sub = 'The lord of this land awaits';
        else sub = G.DANGER_NAME[leg.road.danger] + (leg.road.mod ? ' - ' + G.ROAD_MODS[leg.road.mod].name : '');
        this.set('legsub', 'Stage ' + (leg.n + 1) + ' - ' + sub);
        this.set('leagues', g.leagues.toFixed(1) + ' leagues');
        const f = leg.length > 0 ? Math.min(1, leg.dist / leg.length) : 1;
        const fw = (f * 100).toFixed(1) + '%';
        if (this.cache.fw !== fw) { this.cache.fw = fw; $('legfill').style.width = fw; }
        const marks = $('legmarks').children;
        for (let i = 0; i < marks.length && i < this.marks.length; i++) if (this.marks[i].cleared && !marks[i].classList.contains('done')) marks[i].classList.add('done');
        const bu = leg.bossUnit && !leg.bossUnit.dead ? leg.bossUnit : leg.guardUnit && !leg.guardUnit.dead ? leg.guardUnit : null;
        const showBoss = !!bu && march;
        this.cls('bossbox', 'hidden', !showBoss);
        if (showBoss) {
          this.set('bossname', (bu.champ ? bu.champ.name + ' ' : '') + bu.def.name + (bu.enraged ? ' - ENRAGED' : ''));
          const bw = (Math.max(0, bu.hp / bu.maxHp) * 100).toFixed(1) + '%';
          if (this.cache.bw !== bw) { this.cache.bw = bw; $('bossfill').style.width = bw; }
        }
      }
      let status = 'On the march', scl = '';
      if (!march) status = g.state === 'over' ? 'Fallen' : 'At a stop';
      else if (this.paused || this.qdrag) { status = 'Paused'; scl = 'alert'; }
      else if (sim.combat) { status = 'Battle'; scl = 'battle'; }
      else if (!sim.marchOn) status = 'Arriving';
      this.set('status', status);
      if (this.cache.scl !== scl) { this.cache.scl = scl; $('status').className = scl; }
      this.renderRoster();
      this.renderForms();
      this.bagT -= dt;
      if (this.bagT <= 0) { this.bagT = 0.15; this.renderBag(); this.renderEffects(); }
      this.meterT = (this.meterT || 0) - dt;
      if (this.meterT <= 0 && this.logTab !== 'log') { this.meterT = 0.4; this.renderMeter(); }
      // keep the tooltip honest: units move under a resting pointer, and their numbers change
      this.tipT -= dt;
      if (this.tipT <= 0) {
        this.tipT = 0.12;
        if (this.overCv && !this.touchTip) this.hover(this.el.cv);
        else if (this.tipKey) this.showTip(this.tipKey);
      }
      A.drum(dt * (this.paused ? 0 : 1), march && !this.paused && sim.vel > 8 && !sim.combat, march && !this.paused && sim.combat);
      this.ambience(dt);
    }
  }

  // what the ambience needs to know about the scene: the land, its weather, the hour, and whether the column is moving
  UI.prototype.ambience = function (dt) {
    const g = this.g, sim = g.sim, leg = g.leg, R = this.R || g.R, S = this.ambS || (this.ambS = {});
    const run = !!(g.run && sim && leg && g.state !== 'menu' && g.state !== 'over'), wx = R && R.wx;
    S.run = run; S.paused = this.paused || this.modalOpen;
    if (run) {
      S.biome = leg.biome.id; S.wx = wx ? wx.kind : 'clear'; S.gust = wx ? wx.gust : 0; S.bolt = wx ? wx.bolt : 0; S.night = !!(leg.road && leg.road.mod === 'night');
      S.combat = !!sim.combat; S.march = g.state === 'march' && !this.paused && sim.vel > 8 && !sim.combat;
      let n = 0; for (let i = 0; i < g.run.roster.length; i++) if (!g.run.roster[i].dead) n++; S.n = n;
      S.road = G.Scene && G.Scene.LOOK[S.biome] ? G.Scene.LOOK[S.biome].road : 'dirt';
      const site = g.state === 'poi' && g.siteOf ? g.siteOf(leg) : null; S.site = site ? site.type : null;
    }
    A.ambience(dt, S);
    // and the band: what mood the music should be in
    const boss = run && leg.isBoss && leg.bossUnit && !leg.bossUnit.dead && sim.units.indexOf(leg.bossUnit) >= 0;
    S.mood = g.state === 'over' ? 'over' : !run ? 'title' : g.state === 'poi' ? 'stop' : boss && sim.combat ? 'lord' : sim.combat ? 'battle' : 'march';
    A.music(dt, S);
  };

  G.UI = UI;
  G.uih = { $: $, TC: TC, pct: pct, coin: coin, dot: dot, ic: ic, kv: kv, hpBar: hpBar, unitName: unitName, woes: woes, defStats: defStats, traits: traits, abilityLines: abilityLines, conditions: conditions, WHY: WHY };
})(typeof window !== 'undefined' ? window : globalThis);
