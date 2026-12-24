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
  // an item's card, in a shop or in the backpack: its name with its picture, then who it works on, what it does and for how long
  const itemCard = function (c) { return '<h4>' + c.name + G.icon(c.ico, 'ii hi', G.ICON_TINT[c.ico]) + '</h4><div class="ifx">' + c.fx + '</div>'; };
  const dot = function (c) { return '<span class="dot" style="background:' + c + '"></span>'; };
  // a unit's portrait where it has a drawn figure, else its colour
  const face = function (id, px) {      // the portrait; failing that, the figure seen from above (a summons: the token that calls it)
    const d = G.UNITS && G.UNITS[id];
    if (d && d.called) return G.SumArt ? G.SumArt.icon(id, px) : '';
    return (G.Portrait && G.Portrait.icon(id, px)) || (G.Fig ? G.Fig.icon(id, px) : '');
  };
  const ic = function (d, px) { const src = d && d.id ? face(d.id, px || 22) : ''; return src ? '<img class="uic" alt="" style="width:' + (px || 22) + 'px;height:' + (px || 22) + 'px" src="' + src + '">' : dot(d && d.color ? d.color : '#888'); };
  // a figure on the squad screen: its picture (the name shows on hover), then its value
  const kv = function (p, v, t) { return '<div title="' + t + '"><b>' + G.icon(p) + '</b>' + v + '</div>'; };
  const cap = function (s) { return s.charAt(0).toUpperCase() + s.slice(1); };
  const tagName = function (t) { return { cav: 'Rider', gnoll: 'Jackal' }[t] || cap(t); };      // a foe's kind, in the words the cards use (riders: the Giant-killer's)
  // a stat moved by some percent, as its picture and the number: "-30% movement speed" -> boot -30% (wounds, blessings)
  const STAT_IC = { 'attack damage': 'swords', 'attack speed': 'bolt', 'max health': 'heart', health: 'heart', 'movement speed': 'boot', 'move speed': 'boot', 'ability cooldowns': 'hourglass' };
  const statIcons = function (t) {
    return String(t).replace(/([+-]\d+%) (attack damage|attack speed|max health|movement speed|move speed|ability cooldowns|health)\b/g, function (m, n, k) { return G.icon(STAT_IC[k], 'ii') + n; });
  };
  // what an ability draws on, as a picture: swords for attack damage, a spark for spell power
  const usesIcon = function (k) { return G.icon(k === 'spell power' ? 'spark' : 'swords', 'ii ut'); };

  // why an item cannot be used right now (see Game.itemBlock)
  // the Metrics: three measures, each split by where it came from (user, 2026-12-21)
  const MSRC = ['atk', 'abil', 'dot', 'oth'];
  const MCOL = { atk: '#e8c15a', abil: '#5aa8e8', dot: '#e8744a', oth: '#9aa0b0', reg: '#5cc474' };
  const MEAS = [
    { p: '', tot: null, cls: 'd', label: 'Damage', name: 'Damage dealt', of: { atk: 'Attacks', abil: 'Abilities', dot: 'Burn and poison', oth: 'Thorns and other' } },
    { p: 'h_', tot: 'heal', cls: 'h', label: 'Healed', name: 'Healing done', of: { atk: 'Life steal', abil: 'Abilities', dot: 'Regeneration', oth: 'Items and other' } },
    { p: 't_', tot: 'taken', cls: 't', label: 'Taken', name: 'Damage taken', of: { atk: 'Attacks', abil: 'Abilities', dot: 'Burn and poison', oth: 'Thorns and other' } }];
  const MLEG = [['atk', 'Attacks'], ['abil', 'Abilities'], ['dot', 'Burn and poison'], ['reg', 'Regeneration'], ['oth', 'Other']];
  // one measure of a record: its total and its parts, [source, amount, colour]. What an older save did not split is Other
  function measure(o, m) {
    const v = {}; let sum = 0;
    for (const k of MSRC) sum += v[k] = o[m.p + k] || 0;
    const tot = m.tot ? o[m.tot] || 0 : sum + (o.sum || 0);
    if (tot > sum) v.oth += tot - sum;
    return { tot: tot, parts: MSRC.filter(function (k) { return v[k] > 0; }).map(function (k) { return [k, v[k], MCOL[m.p === 'h_' && k === 'dot' ? 'reg' : k]]; }) };
  }
  function fmt(v) { return v >= 100000 ? (v / 1000).toFixed(0) + 'k' : v >= 10000 ? (v / 1000).toFixed(1) + 'k' : String(Math.round(v)); }
  const WHY = {
    none: 'None left.',
    stop: 'Not at a stop: it would wear off.',
    field: 'No enemy on the field yet.',
    noneed: 'No one needs it.',
    noneed1: 'No scars to mend.',
    noneed2: 'Not hurt.',
    noheal: 'Cannot be healed.',
    active: 'Already in effect.',
    march: 'Only early on the open road.',
    pact: 'Forbidden by your pact.',
  };
  const IMMUNE = { stun: 'stuns', fear: 'fear', root: 'roots', knock: 'knockback', burn: 'burning', poison: 'poison', silence: 'silence', slow: 'slows' };
  // (Hunter is for enemies only: soldiers and summons go for the wounded or the busy instead; user, 2026-12-23)
  const PREFER = { back: ['Hunter', 'goes for the rear ranks'], weak: ['Predator', 'goes for the most badly hurt enemy in reach'], busy: ['Opportunist', 'goes for enemies busy with someone else'] };

  function hpBar(u) {
    const base = u.baseMaxHp || u.maxHp || 1, f = u.down ? 0 : Math.max(0, Math.min(1, u.hp / base)), s = u.team === 0 ? Math.min(1, u.scar) : 0;
    return '<div class="bar' + (u.team === 1 ? ' foe' : '') + '"><i style="width:' + (f * 100).toFixed(1) + '%"></i><em style="width:' + (s * 100).toFixed(1) + '%"></em></div>';
  }
  function unitName(u) { return ic(u.def) + u.name + ' <span class="dim">the ' + G.kindName(u.def) + '</span>'; }
  function woes(u) {
    const p = [];
    if (u.scar > 0.005) p.push('<span class="bad">Scars ' + pct(u.scar) + '</span>');
    for (const a of u.affl) p.push('<span class="bad">' + G.AFFLICTIONS[a].name + '</span>');
    return p.join(' &middot; ');
  }
  // what a soldier's abilities draw on (see G.ABIL_USES): spell power shows on cards only for those who have a spell
  function usesSpell(d) { return d.abils.some(function (a) { return G.ABIL_USES[a.id] === 'spell power'; }); }
  // a summons: what it is (which of the six kinds; its rarity is only its colour), its figures and its skills, and what it does
  function callSub(d) { return 'Summons &middot; ' + G.SUM_ROLE[d.sum].name + ' &middot; ' + G.CFG.CALL_LIFE + 's'; }
  // One not yet in the squad (a recruit at a stop, a summons in its token), as it would stand in it: the squad's relics,
  // blessings and the like counted, so that its card has the same figures and the same words as a soldier's (user, 2026-12-21).
  // Made apart from the field, without a draw on the run's dice.
  let GAME = null;
  function prospect(d, lvl) {
    const sim = GAME && GAME.run && GAME.sim, u = { id: -1, def: d, team: 0, side: 0, level: lvl || 1, scar: 0, affl: [], slot: null, forge: 0, grown: 0, legs: 0, avN: 0, kills: 0, m: {}, champ: null,
      summon: !!d.called, called: !!d.called, sumMul: 1, hpMul: 1, dmgMul: 1, hp: 1e9, aAs: 0, aDmg: 0, aArmor: 0, aRegen: 0, aAcd: 0, aHp: 0, hasteT: 0, mightT: 0, weakT: 0, abT: d.abils.map(function () { return 0; }) };
    if (sim) sim.recalc(u);
    else { u.hp = u.maxHp = d.hp; u.dmg = d.dmg; u.ap = 1; u.acd = 1; u.asMul = 1; u.armor = d.armor || 0; u.range = d.range; u.crit = d.crit || 0; u.dodge = d.dodge || 0; u.ls = d.lifesteal || 0; u.thorns = d.thorns || 0; u.regen = d.regen || 0; u.onHit = d.onHit ? [d.onHit] : null; u.auras = d.aura ? [d.aura] : null; u.immune = d.immune || null; }
    return u;
  }
  // The same soldier as it would be with nothing of the player's on it: no relics, vintages or blessings, no item or
  // comrade's help. What a card says more or less than this is a boost, and is marked as one (user, 2026-12-21).
  // null when there is nothing to compare (an enemy, the compendium)
  function bare(u) {
    const sim = GAME && GAME.run && GAME.sim;
    if (u.team !== 0 || !sim || !sim.recalc) return null;
    const o = Object.assign({}, u, { m: {}, aAs: 0, aDmg: 0, aArmor: 0, aRegen: 0, aAcd: 0, aHp: 0, hasteT: 0, mightT: 0, weakT: 0, wind: false, own: null }), s = Object.create(sim);
    s.host = { liveRelics: [], g: function () { return 0; }, run: Object.assign({}, sim.host.run, { roster: sim.host.run.roster.map(function (x) { return x === u ? o : x; }) }) };
    s.bDmg = 0; s.bAs = 0; s.lastStand = false; s.combat = false;
    const f = u.maxHp > 0 ? u.hp / u.maxHp : 1;
    s.recalc(o); o.hp = o.maxHp * f; o.sim = s;
    return o;
  }
  // a text's numbers in green where boosts raise them, in red where they lower them (less: the other way about, for times)
  function tint(now, own, less) {
    now = String(now); own = String(own);
    if (now === own) return now;
    const N = /(\d+(?:\.\d+)?%?)/, a = now.split(N), b = own.split(N);
    if (a.length !== b.length) return now;
    for (let i = 0; i < a.length; i += 2) if (a[i] !== b[i]) return now;
    return a.map(function (x, i) { return i % 2 && x !== b[i] ? '<i class="' + ((parseFloat(x) > parseFloat(b[i])) !== !!less ? 'up' : 'dn') + '">' + x + '</i>' : x; }).join('');
  }
  // the figures not every unit has, by name: under a recruit's abilities, and in the compendium
  // (attack crit: spells have their own, from a Seer's Lens or a Codex of Omens; the times is the critical damage, for both)
  const critX = function () { return 'x' + +(2 + (GAME && GAME.run ? GAME.g('critDmg') : 0)).toFixed(2); };      // x2.25, not x2.3
  const RARE = [['Attack crit', 'crit', function (v) { return pct(v) + ' ' + critX(); }], ['Dodge', 'dodge', pct], ['Life steal', 'ls', pct], ['Thorns', 'thorns', pct], ['Regen', 'regen', function (v) { return (v * 100).toFixed(1) + '% health a second'; }]];
  function rareStats(u) { return RARE.filter(function (r) { return u[r[1]] > 0; }).map(function (r) { return [r[0], r[2](u[r[1]])]; }); }
  // everything a unit can do, line by line: its own, then under a heading of their own what your boosts give it.
  // rare: with the figures above (a soldier in the squad has them among its figures)
  function allLines(u, live, rare) {
    const o = bare(u), own = traits(u, GAME && GAME.run && GAME.sim, o ? (o.onHit || []).length : null), was = o ? traits(o, o.sim, null) : null, gift = [];
    let h = abilityLines(u, live, true, o), j = 0;
    for (const t of own) {
      if (t.boost) { gift.push(t); continue; }
      if (was && was[j]) t[1] = tint(t[1], was[j][1]);
      j++; h += traitLine(t);
    }
    for (const r of RARE) {
      const v = u[r[1]], w = o ? o[r[1]] : v;
      if (!(v > 0)) continue;
      if (!(w > 0)) gift.push([r[0], r[2](v)]); else if (rare) h += traitLine([r[0], tint(r[2](v), r[2](w))]);
    }
    if (GAME && GAME.run && u.team === 0 && GAME.g('spellCrit') > 0 && (u.def.abils || []).some(function (a) { return G.ABIL_USES[a.id] === 'spell power'; })) gift.push(['Spell crit', pct(GAME.g('spellCrit')) + ' ' + critX()]);
    if (gift.length) h += '<div class="bst"><h5>' + G.icon('star', 'ii') + 'From your boosts</h5>' + gift.map(traitLine).join('') + '</div>';
    return h;
  }
  // what one of them can do, line by line, in the words of a soldier's card
  function unitLines(d, lvl) {
    const u = prospect(d, lvl);
    return '<div class="ulines">' + allLines(u, false, true) + '</div>';
  }
  // a kind of soldier, not one in the squad: a starting company's, one who fell (user, 2026-12-21). title: its own name, if it had one
  function typeTip(d, title) { return '<h4>' + ic(d, 34) + (title || d.name) + '</h4><div class="tsub" style="color:' + TC(d.tier) + '">' + G.ROLE_NAMES[d.role] + '</div><div class="cstat">' + defStats(d, 1) + '</div><div class="ta">' + unitLines(d, 1) + (G.placesOf(d) > 1 ? '<div class="trl"><b>Wide</b>: takes 2 squad places</div>' : '') + '</div>'; }
  // a kind of foe, as the Compendium shows it: what it does, not its numbers (they grow every road)
  function foeTip(d) {
    const tags = (d.tags || []).map(tagName), l = unitLines(d, 1), none = l.indexOf('<div class="ulines"></div>') === 0;      // (no empty band under a foe that has no lines)
    return '<h4>' + ic(d, 34) + d.name + '</h4><div class="tsub" style="color:' + (d.boss ? '#ff6a5a' : '#ff9a8a') + '">' + (d.boss ? 'Lord' : 'Enemy') + (tags.length ? ' &middot; ' + tags.join(' &middot; ') : '') + '</div>' + (none ? '' : '<div class="ta">' + l + '<div class="dim">Base numbers: on the road they grow with the march.</div></div>');
  }
  // a summons on offer, a recruit for hire: what it is of itself, with none of the player's boosts counted (user, 2026-12-21);
  // a summons token's card and a soldier's in the squad count them
  function callCard(d) { return plainly(function () { return '<h4>' + d.name + '</h4><div class="k" style="color:' + TC(d.tier) + '">' + callSub(d) + '</div><div class="s">' + defStats(d, 1) + '</div>' + unitLines(d, 1); }); }
  function plainly(f) { const was = GAME && GAME.run; if (!was) return f(); GAME.run = null; try { return f(); } finally { GAME.run = was; } }
  const CALL_USE = '<div class="ta"><em>In battle, drag it onto the field. Fights for ' + G.CFG.CALL_LIFE + 's, or until the battle ends.</em></div>';
  // a unit's type, as a small white glyph in a corner of its portrait in shops, offers and the Status panel (user,
  // 2026-12-18; never on the squad in the sidebar): a summons by its kind, anyone else by role
  const TYPE_GLYPH = { tank: 'shield', melee: 'sword', skirm: 'dagger', cav: 'horse', ranged: 'bow', caster: 'spark', support: 'cross', siege: 'catapult' };
  const SUM_GLYPH = { striker: 'sword', marksman: 'bow', caster: 'spark', guardian: 'shield', support: 'cross', beast: 'paw' };
  function typeTag(d) { const k = d && (d.called ? SUM_GLYPH[d.sum] : TYPE_GLYPH[d.role]); return k ? '<i class="utag">' + G.icon(k) + '</i>' : ''; }
  function tagged(pic, d) { const t = typeTag(d); return t ? '<span class="ut">' + pic + t + '</span>' : pic; }      // a portrait's markup, its type on it
  // extra: the Sell button, when the token is picked at a stop
  function callTip(d, extra) { return '<h4>' + ic(d, 34) + d.name + '</h4><div class="tsub" style="color:' + TC(d.tier) + '">' + callSub(d) + '</div>' + (extra ? '<div class="trow end">' + extra + '</div>' : '') + '<div class="cstat">' + defStats(d, 1) + '</div><div class="ta">' + unitLines(d, 1) + '</div>'; }
  // a spear, a halberd or another long arm strikes from behind the first rank: said on the soldier's card in the field and
  // on its card at a stop, in the same words
  const REACH_T = ['Long reach', 'strikes from behind the first rank'];
  function longReach(d) { return d.range <= 60 && d.reach >= 30; }      // a spear, a pike, a halberd: the same test as the Phalanx Censer's (sim.js), so the Zweihander is not one
  // attack damage as cards show it: to a tenth under 20, where a tenth is a real share of a blow, whole above (user, 2026-12-22)
  function adm(v) { return v < 19.95 ? String(Math.round(v * 10) / 10) : String(Math.round(v)); }
  // a recruit's figures on its card at a stop, as pictures: health, attack damage, attack every, armor, range or melee
  function defStats(d, lvl) {
    const u = prospect(d, lvl), o = bare(u) || u, s = function (k, v) { return '<span class="ds">' + G.icon(k, 'ii') + v + '</span>'; };
    return s('heart', tint(Math.round(u.maxHp), Math.round(o.maxHp))) + s('swords', tint(adm(u.dmg), adm(o.dmg)) + (d.dtype === 'magic' ? '&nbsp;magic' : '')) + s('hourglass', tint((d.cd / u.asMul).toFixed(2), (d.cd / o.asMul).toFixed(2), true) + 's') + (Math.abs(u.ap - 1) > 0.004 && usesSpell(d) ? s('spark', tint(pct(u.ap), pct(o.ap))) : '') +
      (u.armor ? s('shield', tint(Math.round(u.armor), Math.round(o.armor))) : '') + s('dagger', u.range > 60 ? 'ranged&nbsp;(' + tint(Math.round(u.range), Math.round(o.range)) + ')' : 'melee');      // ranged: the melee's picture, its range beside (user, 2026-12-23)
  }

  // ---- what a unit is and does, in words (shared by the hover tooltip and the squad screen)
  function onHitText(o, v) {
    const p = [];
    if (o.slow) p.push('slows ' + pct(o.slow[0]) + ' for ' + sec(o.slow[1]));
    if (o.stun) p.push(pct(o.stun[0]) + ' chance to stun for ' + sec(o.stun[1]));
    if (o.burn) p.push('burns for ' + v.dot(o.burn));
    if (o.poison) p.push('poisons for ' + v.dot(o.poison));
    if (o.burnPct) p.push('burns for ' + v.pdot(o.burnPct));
    if (o.poisonPct) p.push('poisons for ' + v.pdot(o.poisonPct));
    if (o.knock) p.push('knocks back');
    if (o.rot) p.push('its wounds scar ' + pct(o.rot - 1) + ' more');
    if (o.afflict) p.push(pct(o.afflict[1]) + ' chance of ' + G.AFFLICTIONS[o.afflict[0]].name + ' (' + G.AFFLICTIONS[o.afflict[0]].desc + ')');
    if (o.weak) p.push('target deals ' + pct(1 - o.weak[0]) + ' less damage for ' + sec(o.weak[1]));
    if (o.vuln) p.push('target takes +' + pct(o.vuln[0] - 1) + ' damage for ' + sec(o.vuln[1]));
    return p.join('; ');
  }
  // the picture for what a blow does, on a card's on-hit line: [glyph, colour if not its usual one]
  function hitIcon(o) {
    return o.burn || o.burnPct ? ['flame'] : o.poison || o.poisonPct ? ['drop', '#9ad36f'] : o.slow ? ['snow'] : o.stun ? ['star'] : o.rot ? ['drop'] : o.afflict ? ['skull'] : o.knock ? ['arrow', '#d8d0c0'] : ['swords'];
  }
  // one line under a card's abilities: "Label: what it does", or for a blow, its picture and a few words ("Burns 3s")
  function traitLine(t) {
    if (!t[2]) return '<div><b>' + t[0] + '</b>: ' + t[1] + '</div>';
    const s = statIcons(t[1].replace(/(burns|poisons) for /g, '$1 '));
    return '<div class="hit">' + G.icon(t[2][0], 'ii', t[2][1] || G.ICON_TINT[t[2][0]]) + cap(s) + '</div>';
  }
  function auraText(a) {
    const p = [];
    if (a.dmg) p.push('+' + pct(a.dmg) + ' damage');
    if (a.as) p.push('+' + pct(a.as) + ' attack speed');
    if (a.armor) p.push('+' + a.armor + ' armor');
    if (a.hp) p.push('+' + pct(a.hp) + ' max health');
    if (a.acd) p.push('-' + pct(1 - 1 / (1 + a.acd)) + ' ability cooldowns');
    if (a.regen) p.push('regenerate ' + (a.regen * 100).toFixed(1) + '% health a second');
    return 'allies within ' + a.r + ': ' + p.join(', ');
  }
  // sim: whose relics count; nHit: how many of its on-hit effects are its own (the rest are boosts, and say so)
  function traits(u, sim, nHit) {
    const d = u.def, t = [], v = G.abilNums(u, sim === undefined ? GAME && GAME.run && GAME.sim : sim);
    if (u.champ) {
      const c = u.champ, ck = G.champOf(d), p = [+(ck.hp * (c.hp || 1)).toFixed(1) + 'x health, +' + pct(ck.dmg - 1) + ' damage'];
      if (c.lifesteal) p.push(pct(c.lifesteal) + ' life steal');
      if (c.as && !c.speed) p.push('+' + pct(c.as - 1) + ' attack speed');
      if (c.speed) p.push('+' + pct(c.speed - 1) + ' movement speed, +' + pct((c.as || 1) - 1) + ' attack speed');
      if (c.guard) p.push('braces: half damage, briefly');
      if (c.regen) p.push('regenerates ' + pct(c.regen) + ' a second');
      if (c.thorns) p.push('returns ' + pct(c.thorns) + ' of melee damage');
      t.push(['Champion - ' + c.name, p.join(', ')]);
    }
    if (d.flying) t.push(['Flying', 'flies over the line and most hazards']);
    if (d.cleave) t.push(['Cleave', 'blows also hit those beside the target, for ' + v.hit(0.7)]);
    if (d.proj && d.proj.aoe) t.push(d.proj.lob ? ['Explosive shot', 'bursts over an area' + (d.proj.burn ? ', burning for ' + v.dot(d.proj.burn) : '') + (d.proj.poison ? ', poisoning for ' + v.dot(d.proj.poison) : '') + (d.proj.knock ? ', knocking back' : '')] : ['Splash', 'those beside the target take half']);
    if (d.proj && d.proj.pierce) t.push(['Piercing shot', 'hits ' + (d.proj.pierce > 9 ? 'every enemy' : 'up to ' + (d.proj.pierce + 1) + ' enemies') + ' in a line, 15% weaker after each' + (d.proj.apierce ? '; ignores ' + pct(d.proj.apierce) + ' armor' : '') + (d.proj.knock ? '; knocks back' : '')]);
    else if (d.proj && d.proj.apierce) t.push(['Armor-breaker', 'shots ignore ' + pct(d.proj.apierce) + ' armor']);
    if (longReach(d)) t.push(REACH_T.slice());
    if (d.brace) t.push(['Brace', 'stops charges dead']);
    if (d.antiLarge) t.push(['Giant-killer', '+' + pct(d.antiLarge - 1) + ' damage to large soldiers and riders']);      // (enemies only: sim.js)
    if (d.vsTag) t.push(['Bane', Object.keys(d.vsTag).map(function (k) { return '+' + pct(d.vsTag[k] - 1) + ' vs ' + (k === 'summon' ? 'summoned' : k); }).join(', ')]);
    if (d.riposte) t.push(['Riposte', pct(d.riposte) + ' chance to strike back in melee']);
    if (d.grit) t.push(['Grit', '+' + pct(d.grit) + ' attack speed below half health']);
    if (d.frenzy) t.push(['Frenzy', 'faster the more it is hurt (up to +' + pct(d.frenzy) + ')']);
    if (d.pack) t.push(['Shoulder to shoulder', '+' + pct(d.pack.per) + ' attack damage per other soldier (max +' + pct(d.pack.max) + ')']);
    if (d.avenge) t.push(['Take up the sword', '+' + pct(d.avenge.dmg) + ' attack damage, +' + pct(d.avenge.as) + ' attack speed per ally fallen this battle' + (u.avN ? ' (now ' + u.avN + '/' + d.avenge.max + ')' : ' (max ' + d.avenge.max + ')')]);
    if (d.burst) t.push(['Midas Touch', 'what it slays bursts, hurting those around it for ' + v.hit(d.burst.mul)]);
    if (d.grow) t.push(['Promising', 'becomes a ' + G.UNITS[d.grow.into].name + ' after ' + d.grow.legs + ' roads' + (u.team === 0 && !u.summon ? ' (' + Math.max(0, d.grow.legs - u.grown) + ' left)' : '')]);
    if (d.resurrect) t.push(['Intercession', 'once a battle, saves a dying ally at 40% health; it takes 50% less damage for 5s']);
    if (d.rebirth) t.push(['Rebirth', 'once a battle, rises again at 60% health in a burst of flame: ' + v.sp(d.rebirth.dmg) + ' damage, burning for ' + v.dot([8, 3])]);
    if (d.noHeal) t.push(['Unliving', 'cannot be healed']);
    if (d.minRange) t.push([d.role === 'siege' && d.shape !== 'sling' && d.shape !== 'bomb' ? 'Siege engine' : 'Lobbed', 'cannot fire closer than ' + d.minRange]);
    if (d.mpierce) t.push(['Armor-breaker', 'blows ignore ' + pct(d.mpierce) + ' armor']);
    if (d.cull) t.push(['Finisher', '+' + pct(d.cull[1] - 1) + ' damage to enemies below ' + pct(d.cull[0]) + ' health']);
    if (d.nth) t.push([d.nth.name, 'every ' + (d.nth.n === 3 ? '3rd' : d.nth.n + 'th') + ' hit ' + (d.nth.mul ? 'deals ' + v.hit(d.nth.mul) + ' damage' : 'knocks back and stuns for ' + sec(d.nth.stun))]);
    if (d.opening) t.push(['Opening cut', 'the first hit on each enemy deals ' + v.hit(d.opening) + ' damage']);
    if (d.pavise) t.push(['Pavise', 'takes ' + pct(d.pavise) + ' less damage from shots']);
    if (d.flit) t.push(['Hollow', 'its attacks carry it through its target']);
    if (d.scarRate && d.scarRate < 1) t.push(['Hardy', 'wounds scar ' + pct(1 - d.scarRate) + ' less']);
    if (d.suicide) t.push(['Volatile', 'runs at the line and blows itself up for ' + v.sp(d.suicide.dmg)]);
    if (d.onDeath) {
      const od = d.onDeath;
      if (od.split) t.push(['Brood', 'bursts into ' + od.split.n + ' ' + G.ENEMIES[od.split.type].name + 's when killed']);
      if (od.explode) t.push(['Death burst', 'explodes when killed for ' + v.sp(od.explode.dmg) + (od.explode.burn ? ', burning for ' + v.dot(od.explode.burn) : '')]);
      if (od.buff) t.push(['Death cry', 'its death makes nearby allies attack ' + pct(od.buff.haste - 1) + ' faster and deal ' + pct(od.buff.might - 1) + ' more damage for ' + sec(od.buff.dur)]);
    }
    if (d.enrage) t.push(['Enrage', 'below ' + pct(d.enrage.at) + ' health, +' + pct(d.enrage.as - 1) + ' attack speed']);
    if (d.prefer && PREFER[d.prefer]) t.push(PREFER[d.prefer]);
    // a knock on hit lands with blows only (a shot's knock is the shot's own), and is said once (a Hulking champion of a kind that
    // already knocks back has two)
    const shot = (u.range || d.range) > 60 && !(d.proj && d.proj.knock); let kn = false;
    (u.onHit || []).forEach(function (o, i) { const o2 = o.knock && (shot || kn) ? Object.assign({}, o, { knock: 0 }) : o; if (o2.knock) kn = true; const s = onHitText(o2, v); if (s) { const l = ['On hit', s, hitIcon(o)]; if (nHit != null && i >= nHit) l.boost = true; t.push(l); } });
    if (u.auras) for (const a of u.auras) t.push(['Aura', auraText(a)]);
    if (u.immune && u.immune.length) t.push(['Immune to', u.immune.map(function (k) { return IMMUNE[k] || k; }).join(', ')]);
    return t;
  }
  const rate = function (f) { return '+' + +(f * 100).toFixed(1) + '% health a second'; };
  function conditions(u) {      // everything on it now: each lasting state in sim.js has its line here
    const s = [];
    const bad = function (x) { s.push('<span class="st bad">' + x + '</span>'); }, good = function (x) { s.push('<span class="st good">' + x + '</span>'); };
    if (u.down) bad('Down: rises after the battle');
    if (u.enraged) good('Enraged +' + pct(u.def.enrage.as - 1) + ' attack speed');
    if (u.stun > 0) bad('Stunned ' + sec(u.stun));
    if (u.root > 0) bad('Rooted ' + sec(u.root));
    if (u.slowT > 0) bad('Slowed ' + pct(1 - u.slowF));
    if (u.burnT > 0) bad('Burning');
    if (u.poisT > 0) bad('Poisoned');
    if (u.fearT > 0) bad('Terrified');
    if (u.silT > 0) bad('Silenced');
    if (u.vulnT > 0) bad('Exposed +' + pct(u.vulnF - 1) + ' damage taken');
    if (u.weakT > 0) bad('Weakened -' + pct(1 - u.weakF) + ' damage dealt');
    if (u.wanted && GAME && GAME.run && GAME.g('wanted') > 0) bad('Wanted +' + pct(GAME.g('wanted')) + ' damage taken');      // (a Bounty Board)
    if (u.tauntT > 0) bad('Taunted');
    if (u.guardT > 0) good('Braced -' + pct(1 - u.guardF) + ' damage taken');
    if (u.hasteT > 0) good('Hastened +' + pct(u.hasteF - 1) + ' attack speed');
    if (u.mightT > 0) good('Mighty +' + pct(u.mightF - 1) + ' damage');
    if (u.chillT > 0) good('Icy: slows attackers ' + pct(u.chillF));
    if (u.wind) good('Second wind +' + pct(GAME.g('secondWind')) + ' attack speed');
    if (u.tonicT > 0) good('Mending ' + rate(u.tonicR));
    if (u.invisT > 0) good('Unseen');
    if (u.aDmg > 0) good('Inspired +' + pct(u.aDmg) + ' damage');
    if (u.aAs > 0) good('Quickened +' + pct(u.aAs) + ' attack speed');
    if (u.aArmor > 0) good('Shielded +' + Math.round(u.aArmor) + ' armor');
    if (u.aRegen > 0) good('Tended ' + rate(u.aRegen));
    if (u.aAcd > 0) good('Focused -' + pct(1 - 1 / (1 + u.aAcd)) + ' ability cooldowns');
    if (u.aHp > 0) good('Fed +' + pct(u.aHp) + ' max health');
    return s;
  }
  // a card's figures: a picture and a number for each common one (How to play has the key), a short word for the rare ones
  function statGrid(g, u) {
    const d = u.def, sim = g.sim, o = bare(u) || u, os = o.sim || sim;
    const T = function (f, less) { return tint(f(u, sim), f(o, os), less); };
    // a whole number that rounds the same with and without the boosts is still marked when the boosts move it by 1% or more
    // (user, 2026-12-22: +20% attack damage less a pact's -15% showed 12 against 11.5, both "12", and looked unboosted)
    const TR = function (f, fm) { fm = fm || function (v) { return String(Math.round(v)); }; const a = f(u, sim), b = f(o, os), s = fm(a), t = fm(b); return s === t && b > 0 && Math.abs(a / b - 1) >= 0.01 ? '<i class="' + (a > b ? 'up' : 'dn') + '">' + s + '</i>' : tint(s, t); };
    // a figure that would not fit beside another goes on a line of its own (user, 2026-12-22: a champion's Regen line widened the
    // first column and pushed the second past the card's edge): a named one (Regen, Attack crit, Life steal, Ward) always (w), and on
    // the narrow card at the foot of the field one of 11 letters or more (l: a champion's 13149/14362), where two of 10 just fit
    const cell = function (k, v) { const nm = !G.ICONS[k], c = nm ? 'w' : String(v).replace(/<[^>]*>/g, '').length >= 11 ? 'l' : ''; return '<div' + (c ? ' class="' + c + '"' : '') + '><span>' + (nm ? k : G.icon(k)) + '</span><b>' + v + '</b></div>'; };
    const red = function (a) { return a > 0 ? ' <span class="dim">(-' + pct(1 - 100 / (100 + a)) + ')</span>' : ''; };
    let h = '<div class="tg">';
    h += cell('heart', (u.down ? 0 : Math.min(Math.round(u.maxHp), Math.ceil(u.hp))) + '/' + TR(function (x) { return x.maxHp; }));
    h += cell('swords', d.dmg > 0 ? TR(function (x, s) { return x.dmg * G.outMul(x, s); }, adm) + (d.dtype === 'magic' ? ' magic' : '') : '-');
    h += cell('hourglass', d.dmg > 0 ? T(function (x, s) { return (d.cd / Math.max(0.1, s.asEff(x))).toFixed(2); }, true) + 's' : '-');
    if (usesSpell(d)) h += cell('spark', T(function (x) { return pct(x.ap); }));
    h += cell('dagger', u.range > 60 ? 'ranged (' + TR(function (x) { return x.range; }) + ')' : 'melee');
    h += cell('shield', TR(function (x) { return x.armor + (x.aArmor || 0); }) + red(u.armor + (u.aArmor || 0)));
    h += cell('boot', TR(function (x) { return x.speed; }));
    if (u.ward > 0) h += cell('Ward', T(function (x) { return Math.round(x.ward); }) + red(u.ward));
    for (const r of RARE) if (u[r[1]] > 0 && o[r[1]] > 0) h += cell(r[0], T(function (x) { return r[2](x[r[1]]); }));
    return h + '</div>';
  }
  // A unit's abilities, one a line. With icons (the game's cards): "Volley [swords] 7.76s ✓", what it draws on as a picture,
  // its cooldown to the hundredth of a second as the attack time is shown, and a tick when it is ready: no countdown while it
  // is not (user, 2026-12-17). Without (the compendium): "Volley · attack damage (every 8s, ready)", its cooldown as it is.
  // own: the unit without its boosts, to mark what they change (bare)
  function abilityLines(u, live, icons, own) {
    const d = u.def;
    let h = '';
    for (let i = 0; i < d.abils.length; i++) {
      const a = d.abils[i], info = G.abilInfo(a, u, GAME && GAME.run && GAME.sim);
      if (own) info.text = tint(info.text, G.abilInfo(a, own, own.sim).text);
      let when = '';
      if (a.cd) {
        const cd = a.cd * (u.acd || 1), wait = live && !u.down ? (u.abT[i] > 0.05 ? Math.ceil(u.abT[i]) : 0) : -1;
        when = icons ? ' <em class="cd">' + (own ? tint(cd.toFixed(2), (a.cd * (own.acd || 1)).toFixed(2), true) : cd.toFixed(2)) + 's' + (wait === 0 ? ' ' + G.icon('check', 'ii', '#9ad36f') : '') + '</em>' :
          ' <em>(every ' + +cd.toFixed(2) + 's' + (wait > 0 ? ', ready in ' + wait + 's' : wait === 0 ? ', ready' : '') + ')</em>';
      }
      const tag = info.uses && u.team === 0 ? (icons ? ' ' + usesIcon(info.uses) : ' <span class="dim">&middot; ' + info.uses + '</span>') : '';
      h += '<div><b>' + info.name + '</b>' + tag + when + (info.text ? ': ' + info.text : '') + '</div>';
    }
    return h;
  }
  function unitTip(g, u, extra) {
    const d = u.def, foe = u.team === 1;
    let title, sub, col = '#9aa1b0';
    if (foe) {
      title = (u.champ ? u.champ.name + ' ' : '') + d.name;
      const tags = d.tags.map(tagName);
      sub = (d.boss ? 'Lord' : u.champ ? 'Champion' : u.summon ? 'Summoned' : 'Enemy') + (tags.length ? ' &middot; ' + tags.join(' &middot; ') : '');
      col = d.boss ? '#ff6a5a' : u.champ ? '#ffd040' : '#ff9a8a';
    } else if (u.called) {
      title = d.name; sub = 'Summons &middot; ' + G.SUM_ROLE[d.sum].name + (u.life > 0 ? ' &middot; ' + Math.ceil(u.life) + 's left' : '');
      col = TC(d.tier);
    } else if (u.summon) {
      title = d.name; sub = 'Summoned' + (u.life > 0 ? ' &middot; ' + Math.ceil(u.life) + 's left' : '');
      col = '#8fd0a0';
    } else {
      title = u.name + ' <small>the ' + G.kindName(d) + '</small>';
      sub = G.ROLE_NAMES[d.role] + (u.temp ? ' &middot; Sellsword' : '');      // its rarity is only its colour
      col = TC(d.tier);
    }
    let h = '<h4>' + ic(d, 34) + title + '</h4><div class="tsub" style="color:' + col + '">' + sub + '</div>' + (extra ? '<div class="trow">' + hpBar(u) + extra + '</div>' : hpBar(u)) + statGrid(g, u);
    const cond = conditions(u);
    // wounds: scars as a drop of blood and how much max health they take (a skull once one more fall kills), afflictions
    // with a picture for what they take
    if (!foe && !u.summon) {
      if (u.scar > 0.005) cond.push('<span class="st bad">' + G.icon('drop', 'ii') + '-' + pct(u.scar) + (u.scar >= CFG.DOWN_SCAR ? ' &middot; ' + G.icon('skull', 'ii') + 'Grave' : '') + '</span>');
      for (const a of u.affl) cond.push('<span class="st bad">' + G.AFFLICTIONS[a].name + ': ' + statIcons(G.AFFLICTIONS[a].desc) + '</span>');
      if (u.forge > 0) cond.push('<span class="st good">Tempered x' + u.forge + '</span>');
    }
    if (cond.length) h += '<div>' + cond.join('') + '</div>';
    const ln = allLines(u, true, false);
    if (ln) h += '<div class="ta">' + ln + '</div>';
    // the kills, as a skull and a number (the card is for deciding: its flavour is left to the compendium)
    if (!foe && !u.summon) {
      if (!u.temp) {      // its rank and the roads it has marched (sim.js G.RANKS; user, 2026-12-23)
        const rk = G.rankOf(u.legs), n = u.legs || 0;
        h += '<div class="ta rank"><span>' + (rk ? '<span class="rstars">' + G.icon('star', 'ii').repeat(rk) + '</span>' : '') + '<b>' + G.RANKS[rk] + '</b>' + (rk ? ' <span class="up">+' + Math.round(rk * G.RANK_HP * 100) + '% hp</span>' : '') + ' -</span> <span>' + n + (n === 1 ? ' road' : ' roads') + ' traveled</span></div>';      // (a narrow card breaks it between the two, never inside)
      }
      h += '<div class="ta"><em>' + (u.forge ? 'Tempered ' + u.forge + 'x &middot; ' : '') + G.icon('skull', 'ii') + (u.kills || 0) + (u.temp ? ' &middot; leaves at the next stop' : '') + '</em></div>';
    }
    return h;
  }

  const LORD_COL = { greenwood: '#ffc060', gloomweald: '#a8e870', mire: '#b8e040', barrow: '#9ad0ff', frostpeak: '#c8ecff', ashen: '#ff7a20', blight: '#c080ff' };
  class UI {
    constructor(game, R) {
      this.g = GAME = game; this.R = R;
      this.speed = 1; this.maxSpeed = 3; this.paused = false; this.modalOpen = false; this.form = false; this.auto = false; this.leaving = false;
      this.el = { left: $('left'), right: $('right'), overlay: $('overlay'), modal: $('modal'), menu: $('menu'), formhint: $('formhint'), fade: $('fade'), toasts: $('toasts'), meter: $('meter'),
        tip: $('tip'), bag: $('bag'), roster: $('roster'), sums: $('sums'), info: $('unitinfo'), effects: $('effects'), stage: $('stage'), cv: $('cv') };
      this.cache = {};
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
      $('bslow').onclick = function () { self.cyclePace(-1); };
      $('bpace').onclick = function () { self.cyclePace(1); };
      $('bpause').onclick = function () { self.togglePause(); };
      $('blog').onclick = function () { self.openLog(); };
      $('bmeter').onclick = function () { self.openMeters(); };
      $('bfull').onclick = function () { self.fullscreen(); };
      $('binst').onclick = function () { self.doRecall(); };
      $('binst').onpointerenter = function () { self.R.ui.recallHov = true; };      // hovered: the soldiers' posts are shown on the field (render.js drawRecallPosts)
      $('binst').onpointerleave = function () { self.R.ui.recallHov = false; };
      $('bform').onclick = function () { self.openForm(); };
      document.addEventListener('keydown', function (e) { A.init(); self.key(e); });
      // the wheel over the field turns the view out and in (not over the sidebars, or a panel with its own scrolling)
      st.addEventListener('wheel', function (e) {
        if (self.modalOpen || !e.deltaY || (e.target.closest && e.target.closest('.side, .panel, .pop'))) return;
        e.preventDefault();
        if (self.formPick) self.formTurn(e); else self.viewZoom(e.deltaY > 0 ? -1 : 1);      // (a formation carried by the pointer turns instead)
      }, { passive: false });
      document.addEventListener('pointerdown', function () { A.init(); }, { passive: true });
      document.addEventListener('pointerup', function () { A.init(); }, { passive: true });      // some phones only let sound start as a finger lifts
      document.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('button,.click,.sc')) A.play('click', 0.03); }, true);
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
      this.el.modal.addEventListener('click', function (e) { if (e.target === self.el.modal) { if (!self.modalStay) self.closeModal(); return; } dispatch(self.mhandlers, e); });
      // the sidebars
      this.logTab = 'log';
      this.el.bag.addEventListener('click', function (e) { const b = e.target.closest ? e.target.closest('[data-use]') : null; if (b) self.use(b.dataset.use); });
      this.el.formhint.addEventListener('click', function (e) {      // the banner that asks who is to be sacrificed: its Cancel
        if (!(e.target.closest && e.target.closest('button'))) return;
        if (self.sac) { self.sacEnd(); if (self.g.state === 'poi') self.stopView(); }
      });
      const sell = function (e) {      // a soldier's Dismiss, or a summons token's
        const b = e.target.closest ? e.target.closest('[data-sell],[data-sellc]') : null; if (!b) return;
        e.stopPropagation();
        if (b.dataset.sellc != null) self.callDismiss(+b.dataset.sellc); else self.sellClick(+b.dataset.sell, b);
      };
      this.el.info.addEventListener('click', sell); this.el.tip.addEventListener('click', sell);
      this.el.roster.addEventListener('click', function (e) {
        const b = e.target.closest ? e.target.closest('[data-u]') : null;
        if (!b) return;
        const u = self.findUnit(+b.dataset.u);
        if (!u || self.modalOpen) return;
        if (self.sac) { self.sacPick(u); return; }                   // the one to be sacrificed
        // a portrait only ever selects: soldiers change posts only by being dragged on the field
        if (u === self.sel) self.select(null);
        else { A.play('ui_unit', 0); self.select(u, self.g.state !== 'poi'); }
      });
    }
    hook() {
      const g = this.g, R = this.R, self = this;
      g.on('start', function () {
        self.el.menu.classList.add('hidden'); self.el.left.classList.remove('hidden'); self.el.right.classList.remove('hidden');
        self.hideOverlay(); self.closeModal(true); self.exitForm(true);
        R.reset(); self.sel = null; self.form = false; R.ui.sel = null; R.ui.form = false; self.selH = null; self.el.formhint.classList.add('hidden'); self.paused = false; self.cache = {}; self.meterH = null; self.el.toasts.innerHTML = '';
        self.fxHold = {}; self.bagHold = {}; self.g.lootFly = false; for (const e of document.querySelectorAll('.pactshow, .lootshow, .lootspark')) e.remove();      // a pact's or an item's picture still on its way from the last march
        self.bagSig = null; self.fxSig = null; self.rosterSig = null; self.formSig = ''; self.frozen = null; self.showTip(null);
        const it = g.sim && g.sim.intro;          // at the opening of a march the land's name shows as the view settles
        R.titleCard(g.biome.name, '', false, it ? it.hold + it.dur - 0.8 : 0);
        self.buildMarks(g.leg);
      });
      g.on('reseat', function () {      // the squad made afresh as it sets out (poi.js freshStart): nothing may still point at the soldiers it was
        self.exitForm(true); self.sel = null; R.ui.sel = null; R.ui.hover = null; R.ui.hoverU = null; R.ui.dropU = null; self.selH = null; self.held = null;
        self.rosterSig = null; self.fxSig = null; self.callSig = null; self.formSig = ''; self.showTip(null);
      });
      g.on('leg', function (leg) { self.hideOverlay(); self.buildMarks(leg); });
      g.on('boss', function (u) { R.lordEnter(u, 'Lord of ' + g.leg.biome.name.replace(/^The /, 'the '), (g.leg.biome.lord || LORD_COL[g.leg.biome.id]), function () { A.play('boss', 0); }); });
      g.on('wild', function (side) { A.play('wild', 1.5, { x: side === 'left' ? 0 : 880 }); });      // a rustle on the side they come from
      g.on('champion', function (u) { self.toast('Champion: ' + u.champ.name + ' ' + u.def.name, 'bad'); A.play('champion', 0.5); });
      g.on('toast', function (t, k) { self.toast(t, k); });
      g.on('lost', function () { A.play('lost', 0.3); });
      g.on('item', function () { self.bagT = 0; });
      g.on('loot', function (o) { self.lootFx(o); });
      g.on('poi', function () { self.onPoi(); });
      g.on('payout', function (o) { self.payoutFx(o); });
      g.on('pactdone', function (r) { self.pactFx(r); });
      g.on('place', function (n) { self.placeFx(n); });
      g.on('lordgold', function (n) { self.placeFx(n, true); });
      g.on('debt', function () { self.debtFx(); });
      g.on('unpaid', function () { A.play('st_debt', 0, { at: 0.4 }); });
      // the collectors come on as a lord does, for a moment, with no name across the field
      g.on('collectors', function (u) { R.lordEnter(u, '', '#e0b040', function () { A.play('champion', 0); }); self.toast('The collectors have come', 'bad'); });
      g.on('roads', function () { self.showRoads(); });
      g.on('depart', function () { self.devKeep(); });
      g.on('biome', function (b) {      // a new land; the first of a new cycle comes in under a blood moon (user, 2026-12-21)
        const run = g.run, dread = !!run && run.cycle > 0 && run.biome % G.BIOMES.length === 0;
        R.biomeCard(b, dread ? 2.9 : 0);
        if (dread) { R.dreadIn(); A.play('dread', 0); } else A.play('biome', 0);
      });
      g.on('fall', function () { self.askRetry(); });      // this land's retry still unused: asked before the march ends
      g.on('over', function (sum) { self.showOver(sum); });
    }
    key(e) {
      if (e.ctrlKey || e.metaKey || e.altKey || !e.key) return;     // leave the browser's own shortcuts alone
      if (e.target && e.target.closest && e.target.closest('input, textarea')) { if (e.key === 'Enter' && e.target.classList.contains('nname')) this.postScore(this.g.summary); return; }      // typing a name
      const k = e.key.toLowerCase(), g = this.g;
      if (k === 'escape') {
        if (this.formMenu || this.formPick) { this.formEnd(); return; }      // Recall's Form, thought better of
        if (this.sac) { this.sacEnd(); if (g.state === 'poi') this.stopView(); return; }
        if (this.modalOpen) { if (!this.modalStay) this.closeModal(); } else if (this.sel || this.callSel != null) this.select(null); else if (g.run && g.state !== 'menu' && g.state !== 'over') this.openPause();
        return;
      }
      if (!g.run || g.state === 'menu' || g.state === 'over') return;
      if (k === 'tab') { e.preventDefault(); if (this.modalOpen) this.closeModal(); else this.openEffects(); return; }
      if (k === 'm') { A.setOn(!A.on); this.cache = {}; return; }
      if (k === 'd') { if (this.modalOpen) this.closeModal(); else this.openMeters(); return; }
      if (this.modalOpen) return;
      if (k === 'f') { this.cyclePace(1); return; }      // at a stop too, as the buttons are: there they only pick the speed
      if (k === 's') { this.cyclePace(-1); return; }
      if (g.state !== 'march') return;
      if (k === ' ' || k === 'p') { e.preventDefault(); this.togglePause(); }
      else if (k === 'r') this.doRecall();
      else if (k === 'e') this.openForm();
      else if (k === '-' || k === '_') this.viewZoom(-1);      // the view: out, and back in (never nearer than it stands)
      else if (k === '=' || k === '+') this.viewZoom(1);
    }
    viewZoom(d) { const g = this.g; if (g.run && g.sim && (g.state === 'march' || g.fight)) g.sim.userZoom(d); }
    fullscreen() {
      try {
        if (document.fullscreenElement) document.exitFullscreen();
        else if (document.documentElement.requestFullscreen) document.documentElement.requestFullscreen().then(function () {
          if (screen.orientation && screen.orientation.lock) screen.orientation.lock('landscape').catch(function () { /* not on this device */ });
        }).catch(function () { /* not allowed */ });
      } catch (e) { /* unsupported */ }
    }
    togglePause() { if (this.g.state === 'march') { this.paused = !this.paused; if (this.formMenu || this.formPick) this.formWasPaused = this.paused; } }      // (the player's own word outlasts Form's stop)
    findUnit(id) {
      const g = this.g;
      if (!g.run || !g.sim) return null;
      for (const u of g.run.roster) if (u.id === id) return u;
      for (const u of g.sim.units) if (u.id === id && !u.dead) return u;
      return null;
    }

    // ------------------------------------------------------------------ the satchel
    use(id, target) {
      const g = this.g;
      if (!g.run || this.modalOpen || g.state === 'over' || g.state === 'menu') return;
      const r = g.useItem(id, target);
      if (r === true) {
        this.bagT = 0;
        if (g.state === 'poi') this.refreshOverlay();
        return;
      }
      A.play('deny', 0.1);
      this.toast(G.CONSUMABLES[id].name + ': ' + (WHY[r] || 'not now.'), 'bad');
    }
    renderBag() { /* the backpack is drawn by ui_stop.js */ }
    // the Metrics: one row per soldier, the most damage first, for the current (or last) battle or the whole march. Each
    // measure has a bar, against the most anyone did of it
    // who is on the roll for one measure (key 'b' this or the last battle, 'r' the whole march), most damage first, with
    // each one's three measures and the most anyone did of each
    meterList(key) {
      const g = this.g, rows = [], now = g.run.battleN || 0;
      for (const u of g.run.roster) rows.push({ id: u.id, u: u, o: (u.mt && u.mt[key]) || G.Sim.mzero() });
      // those who fell or left stay on the roll: for the last battle they were in, and for the whole march
      const gone = function (list, c) { (list || []).forEach(function (f, i) { if (f.mt && (key === 'r' || f.bn === now)) rows.push({ id: c + i, f: f, left: c === 'l', o: f.mt[key] || G.Sim.mzero() }); }); };
      gone(g.run.fallen, 'f'); gone(g.run.left, 'l');
      const any = function (o) { return MEAS.some(function (m) { return measure(o, m).tot > 0.5; }); };
      const x = g.sim.mx[key], cm = g.sim.cm && g.sim.cm[key];      // (the summons called up, together)
      if (any(x)) rows.push({ id: 'x', o: x, items: true });
      if (cm && any(cm)) rows.push({ id: 'c', o: cm });
      const max = [0.1, 0.1, 0.1];
      for (const r of rows) r.m = MEAS.map(function (m, i) { const v = measure(r.o, m); if (v.tot > max[i]) max[i] = v.tot; return v; });
      rows.sort(function (a, b) { return Math.round(b.m[0].tot) - Math.round(a.m[0].tot) || b.m[1].tot - a.m[1].tot || b.m[2].tot - a.m[2].tot; });
      return { rows: rows, max: max };
    }
    meterRows(key) {
      const L = this.meterList(key), rows = L.rows, max = L.max;
      let h = '';
      for (const r of rows) {
        const f = r.f, d = r.u ? r.u.def : f ? G.UNITS[f.type] : null;
        const who = r.u ? ic(d, 22) + '<span>' + r.u.name + '</span>' : f ? (d ? ic(d, 22) : '') + '<span>' + (r.left ? '' : '&dagger; ') + f.name + (r.left ? ' <small>left</small>' : '') + '</span>' : r.items ? '<span>Items, relics</span>' : G.icon('egg', 'ii') + '<span>Summons</span>';
        h += '<div class="mt" data-tk="meter:' + r.id + '"><div class="who' + (f ? ' gone' : '') + '">' + who + '</div><div class="ms">';
        r.m.forEach(function (v, i) {
          if (i === 2 && r.items) return;      // (an item is never hurt)
          h += '<div class="ml ' + MEAS[i].cls + (v.tot < 0.5 ? ' nil' : '') + '"><span>' + MEAS[i].label + '</span><div class="bar">' +
            (v.tot < 0.5 ? [] : v.parts).map(function (p) { return '<i style="width:' + (p[1] / max[i] * 100).toFixed(1) + '%;background:' + p[2] + '"></i>'; }).join('') + '</div><b>' + fmt(v.tot) + '</b></div>';
        });
        h += '</div></div>';
      }
      if (!rows.length) h = '<div class="empty">No one is left.</div>';
      const head = '<div class="mlegend">' + MLEG.map(function (l) { return '<span><i style="background:' + MCOL[l[0]] + '"></i>' + l[1] + '</span>'; }).join('') + '</div>';
      return { head: head, rows: h };
    }
    renderEffects() {
      const g = this.g, sim = g.sim, run = g.run, rows = [];
      for (const id in sim.boons) rows.push(['boon:' + id, G.CONSUMABLES[id].name, Math.ceil(sim.boons[id]) + 's', '', Math.min(1, sim.boons[id] / G.CONSUMABLES[id].dur)]);
      for (const u of run.roster) if (u.temp) rows.push(['unit:' + u.id, 'Sellsword ' + u.name, 'this road', 'stage', 0]);
      const m = run.mods || {};
      if (run.collect) rows.push(['mod:collect', 'Collectors' + (run.collect > 1 ? ' \u00d7' + run.collect : ''), 'next road', 'mod', 0]);
      if (m.ambush > 0) rows.push(['mod:ambush', 'Hunted', m.ambush + (m.ambush > 1 ? ' roads' : ' road'), 'mod', 0]);
      if (m.comet > 0) rows.push(['mod:comet', 'The Comet', m.comet + (m.comet > 1 ? ' roads' : ' road'), 'mod', 0]);
      if (m.escort > 0) rows.push(['mod:escort', 'Caravan escort', 'this road', 'mod', 0]);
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
        for (const u of ro) h += '<div class="rt" data-u="' + u.id + '">' + (face(u.def.id, 26) ? '<img alt="" src="' + face(u.def.id, 26) + '">' : '<i style="background:' + u.def.color + '"></i>') + '<em><b></b><s></s></em></div>';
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

    // ------------------------------------------------------------------ selecting a unit, and moving a soldier to another post
    // the land itself striking at the column (a web, a gas cloud, a blizzard...) locks the ranks like an enemy does
    hazardOn() { const g = this.g; if (g.state !== 'march') return false; for (const z of g.sim.zones) if (z.native) return true; return false; }
    canForm() { const g = this.g; return !!g.run && (g.state === 'poi' || (g.state === 'march' && !g.sim.combat && !this.hazardOn())); }
    // one of your own soldiers, on its feet and at a post
    movable(u) { return !!u && u.team === 0 && !u.summon && !u.down && !u.dead && !!u.slot && this.g.run.roster.indexOf(u) >= 0; }
    // Select a unit (or nothing). Its details go in the left sidebar. Out of battle the march holds still while a unit
    // is selected, and one of your own soldiers can then be sent to another post.
    select(u, noPause) {
      if (this.sac) this.sacEnd();
      const g = this.g, ui = this.R.ui, was = this.form;
      if (u && (!g.run || g.state === 'over' || g.state === 'menu')) u = null;
      this.sel = u || null; ui.sel = this.sel; ui.hover = null; ui.drag = null; this.held = null; this.selH = null; this.sellAsk = null;
      if (this.callSel != null) { this.callSel = null; this.callSig = null; }      // and a picked summons token is let go
      const form = !!u && !noPause && !this.auto && this.canForm() && (g.state === 'march' || this.movable(u));
      this.form = form; ui.form = form && this.movable(u);      // no banner: the posts light up; a drop, Esc or a click anywhere else lets the soldier go
      if (g.state === 'poi') {
        if (form) this.el.overlay.classList.add('ghost');            // the stop stays in view, out of the way, while the ranks are set
        else if (was) { g.save(); this.el.overlay.classList.remove('ghost'); this.refreshOverlay(); }
      }
      this.renderSel();
    }
    exitForm() { if (this.sel) this.select(null); }
    // the march only holds still while a soldier is actually being dragged to a new post, not while one is merely selected
    get halt() { return this.form && !!this.R.ui.drag; }
    // a click on a unit of the field (or of the squad list), or on a post of the grid: it only ever selects. A soldier
    // goes to another post, or trades places with another, only by being dragged there (see ptr)
    clickField(u) {
      if (u && u !== this.sel) { A.play('ui_unit', 0); this.select(u); } else this.select(null);
    }
    // At a stop one of your own soldiers can be dismissed from its card (the selected one's, or under a finger the pinned one),
    // for no gold (user, 2026-12-19: sold before): a click asks, a second click sends it away. Never the last soldier, nor a
    // sellsword, who leaves at the next stop anyway.
    sellHtml(u) {
      const g = this.g;
      if (!u || g.state !== 'poi' || this.auto || this.modalOpen || u.team !== 0 || u.summon || u.temp || g.run.roster.indexOf(u) < 0 || g.headcount() <= 1) return '';
      const ask = this.sellAsk === u.id;
      return '<button class="btn small sellb' + (ask ? ' danger' : '') + '" data-sell="' + u.id + '" title="' + (ask ? 'Click again to dismiss' : 'Dismiss this soldier') + '">' + (ask ? 'Sure?' : 'Dismiss') + '</button>';
    }
    // the card of a picked token, as its card shows anywhere, with its Dismiss (for no gold: user, 2026-12-19): a click
    // asks, a second throws the token away. Not while a battle is on, when it could be called up instead
    callCard(i) {
      const g = this.g, id = (g.run.calls || [])[i], d = id && G.UNITS[id];
      if (!d) return '';
      const ask = this.sellAsk === 'c' + i, can = !this.auto && !this.modalOpen && !(g.state === 'march' && g.sim.combat);
      return callTip(d, can ? '<button class="btn small sellb' + (ask ? ' danger' : '') + '" data-sellc="' + i + '" title="' + (ask ? 'Click again to dismiss' : 'Dismiss this summons') + '">' + (ask ? 'Sure?' : 'Dismiss') + '</button>' : '') + CALL_USE;
    }
    callDismiss(i) {
      const g = this.g, calls = g.run.calls || [];
      if (!calls[i] || (g.state === 'march' && g.sim.combat)) return;
      if (this.sellAsk !== 'c' + i) { this.sellAsk = 'c' + i; A.play('ui_pick', 0); this.selH = null; this.renderSel(); if (this.pinKey) this.showTip(this.pinKey); return; }
      this.sellAsk = null;
      calls.splice(i, 1); if (g.run.callPaid) g.run.callPaid.splice(i, 1);
      A.play('ui_pick', 0);
      this.callSel = null; this.callSig = null; this.selH = null; this.renderCalls(); this.renderSel(); this.showTip(null);
      if (g.state === 'poi') { g.save(); this.refreshOverlay(); }      // (never saved on the road: a reload there would keep the road's gains and march it again)
    }
    sellClick(id, el) {
      const g = this.g, u = this.findUnit(id);
      if (!u || !this.sellHtml(u)) return;
      if (this.sellAsk !== id) { this.sellAsk = id; A.play('ui_pick', 0); this.renderSel(); if (this.pinKey) this.showTip(this.pinKey); return; }
      this.sellAsk = null;
      if (!g.dismiss(u)) return;
      A.play('ui_pick', 0);
      this.select(null); this.showTip(null);
      g.save(); this.refreshOverlay();
    }
    renderSel() {
      const g = this.g, ui = this.R.ui;
      let u = this.sel;
      if (u && ((u.dead && !u.down) || (u.team === 0 && !u.summon && g.run.roster.indexOf(u) < 0))) { this.select(null); return; }
      if (this.form && !this.canForm()) { this.form = false; ui.form = false; }
      // a picked summons token (callSel: its slot), on the road or at a stop, while it is still there
      let cs = this.callSel;
      if (cs != null && (!g.run || g.state === 'over' || g.state === 'menu' || !(g.run.calls || [])[cs])) { cs = this.callSel = null; this.callSig = null; }
      // under a finger one of your own shows its card beside the squad list, where a tap on its portrait shows it (a token
      // picked, its card the same way); only a foe has the card at the foot of the field
      const pin = u && G.touch && u.team === 0 && !u.summon ? 'unit:' + u.id : cs != null && G.touch ? 'call:' + cs : null;
      if (pin !== this.pinKey) { const old = this.pinKey; this.pinKey = pin; if (pin || this.tipKey === old) this.showTip(null); }
      const h = u && !pin && !ui.drag ? unitTip(g, u, this.sellHtml(u)) : cs != null && !pin ? this.callCard(cs) : '';      // none while a soldier is being dragged
      if (h !== this.selH) { this.selH = h; this.el.info.innerHTML = h; this.el.info.classList.toggle('hidden', !h); }
    }

    // ------------------------------------------------------------------ pointer: tooltips in the sidebars, clicks on the field
    // Where the field sits in the window. Measured once and kept until the window changes (main.js clears it): asking
    // on every movement of a finger makes the browser lay the whole page out again each time, which a phone cannot do.
    cvBox() { return this.cvRect || (this.cvRect = this.el.cv.getBoundingClientRect()); }
    fieldXY(e) {
      const rc = this.cvBox();
      return { x: (e.clientX - rc.left) * CFG.W / rc.width, y: (e.clientY - rc.top) * CFG.H / rc.height };
    }
    ptr(kind, e) {
      const onCv = e.target === this.el.cv, touch = e.pointerType === 'touch';
      if (kind === 'down' || kind === 'move') {
        this.px = e.clientX; this.py = e.clientY; this.overCv = onCv;
        if (!touch) { this.touchTip = false; this.hover(e.target); }
        else if (kind === 'down') { this.hover(e.target); this.touchTip = !!this.tipKey; }   // a tapped tooltip stays until the next tap
      }
      const g = this.g, ui = this.R.ui, R = this.R;
      if (kind === 'down') this.ptrTouch = touch;
      // Recall's Form: its menu open (a press anywhere else closes it), or a formation carried over the field
      if (this.formMenu) { if (kind === 'down' && !(e.target.closest && e.target.closest('#formmenu, #bform'))) this.formEnd(); return; }
      if (this.formPick) { this.formPtr(kind, e, onCv, touch); return; }
      // a soldier held by the pointer: dragged to a post and let go there, or - if the pointer never moved - simply clicked
      if (this.held && kind !== 'down') {
        const u = this.held, p = this.fieldXY(e), slot = R.slotAt(p.x, p.y);
        if (kind === 'move') {
          if (Math.abs(p.x - this.downX) + Math.abs(p.y - this.downY) > 9) this.dragMoved = true;
          if (this.dragMoved) { const first = !ui.drag; ui.drag = u; ui.dx = (p.x - CFG.W / 2) / R.zoom + CFG.W / 2; ui.dy = p.y / R.zoom + R.camY; if (first) { this.renderSel(); this.showTip(null); } }
          ui.hover = slot;
          return;
        }
        this.held = null; ui.drag = null; ui.hover = null;
        if (this.dragMoved) this.renderSel();
        if (this.sel !== u || !this.form || !this.movable(u) || !this.canForm()) return;
        if (this.dragMoved) { if (kind === 'up' && slot) { g.setSlot(u, slot.c, slot.r); A.play('ui_drop', 0); this.select(null); } }
        else if (this.heldWasSel) this.select(null);              // a click on the soldier already selected lets it go
        return;
      }
      if (!g.run || !onCv || this.modalOpen || g.state === 'over' || g.state === 'menu') { ui.hover = null; return; }
      const p = this.fieldXY(e);
      if (kind === 'move') { ui.hover = null; return; }         // a post lights up only under a soldier being dragged
      if (kind !== 'down') return;
      const u = R.unitAt(p.x, p.y, touch ? 14 : 6), was = this.sel;
      if (this.sac) { this.sacPick(u); return; }                     // the one to be sacrificed (anything else thinks better of it)
      const mine = this.movable(u) && !this.auto && this.canForm();
      // one of your own, with no other soldier waiting to be sent somewhere: pick it up
      if (mine) {
        if (u !== was || !this.form) { A.play('ui_unit', 0); this.select(u); }
        if (this.sel === u && this.form) {
          this.held = u; this.heldWasSel = u === was; this.dragMoved = false; this.downX = p.x; this.downY = p.y;
          try { this.el.cv.setPointerCapture(e.pointerId); } catch (err) { /* not every pointer can be captured */ }
        }
        return;
      }
      this.clickField(u);
    }
    // what is under the pointer: something in a sidebar or panel that carries a tooltip, or a unit on the field
    hover(target) {
      let key = null;
      const el = target && target.closest ? target.closest('[data-tk]') : null;
      if (el) key = el.dataset.tk;
      this.showTip(key);
    }
    tipHtml(key, pinned) {
      const g = this.g, i = key.indexOf(':'), kind = key.slice(0, i), id = key.slice(i + 1);
      if (kind === 'cx') return this.codexTip ? this.codexTip(id) : '';      // a tile of the Compendium's codex
      if (kind === 'type') {        // a starting company's soldier, before its march: nothing of the last one counts
        const was = g.run; g.run = null;
        try { return G.UNITS[id] ? typeTip(G.UNITS[id]) : ''; } finally { g.run = was; }
      }
      if (!g.run) return '';
      if (kind === 'fell') { const f = (g.run.fallen || [])[+id], d = f && G.UNITS[f.type]; return d ? typeTip(d, f.name + ' <small>the ' + G.kindName(d) + '</small>') : ''; }
      if (kind === 'unit') {
        const u = this.findUnit(+id);
        this.R.ui.hoverU = u;
        return u ? unitTip(g, u, pinned ? this.sellHtml(u) : '') : '';
      }
      if (kind === 'call') {        // the token in a summons slot, there or on its card in everything in effect
        const cid = g.run.calls && g.run.calls[+id], d = cid && G.UNITS[cid];
        if (!d) return '';
        return pinned ? this.callCard(+id) : callTip(d, '') + CALL_USE;
      }
      if (kind === 'mini') {        // the Metrics button: a small damage meter, kept up to date while the pointer rests on it (user, 2026-12-22)
        if (!g.run || g.state === 'menu') return '';
        let key = 'b', L = this.meterList('b');
        const live = g.sim.combat && g.state !== 'over';
        if (!L.rows.some(function (r) { return r.m[0].tot >= 0.5 || r.m[1].tot >= 0.5 || r.m[2].tot >= 0.5; })) { key = 'r'; L = this.meterList('r'); }
        const show = L.rows.filter(function (r) { return r.m[0].tot >= 0.5 || r.m[1].tot >= 0.5 || r.m[2].tot >= 0.5; }), N = 10;
        let h = '<h4>Metrics</h4><div class="tsub">' + (key === 'r' ? 'Whole march' : live ? 'This battle' : 'Last battle') + '</div>';
        if (!show.length) return h + '<div class="dim">Nothing done yet.</div>';
        h += '<div class="mini"><div class="mh"><span></span><span></span><span class="d">Damage</span><span class="h">Healed</span><span class="t">Taken</span></div>';
        for (const r of show.slice(0, N)) {
          const f = r.f, d = r.u ? r.u.def : f ? G.UNITS[f.type] : null, nm = r.u ? r.u.name : f ? f.name : r.items ? 'Items, relics' : 'Summons';
          const pic = d ? ic(d, 20) : G.icon(r.items ? 'relic' : 'egg', 'ii');
          const v = r.m[0];
          h += '<div class="mr' + (f ? ' gone' : '') + '">' + pic + '<span class="nm">' + (f && !r.left ? '&dagger; ' : '') + nm + '</span><div class="bar">' +
            v.parts.map(function (p) { return '<i style="width:' + (p[1] / L.max[0] * 100).toFixed(1) + '%;background:' + p[2] + '"></i>'; }).join('') + '</div>' +
            '<b class="d">' + (v.tot >= 0.5 ? fmt(v.tot) : '') + '</b><b class="h">' + (r.m[1].tot >= 0.5 ? fmt(r.m[1].tot) : '') + '</b><b class="t">' + (!r.items && r.m[2].tot >= 0.5 ? fmt(r.m[2].tot) : '') + '</b></div>';
        }
        if (show.length > N) h += '<div class="more">+' + (show.length - N) + ' more</div>';
        return h + '</div><div class="mfoot">Click for the full Metrics (D)</div>';
      }
      if (kind === 'meter') {
        const c = id.charAt(0), left = c === 'l', f = c === 'f' || left ? (g.run[left ? 'left' : 'fallen'] || [])[+id.slice(1)] : null;
        const u = f ? { name: f.name, def: G.UNITS[f.type] || { name: 'soldier' } } : c === 'x' || c === 'c' ? null : this.findUnit(+id);
        let m = f ? f.mt : u ? u.mt || { b: G.Sim.mzero(), r: G.Sim.mzero() } : c === 'c' ? g.sim.cm : c === 'x' ? g.sim.mx : null;
        if (!m) return '';
        if (f && f.bn !== (g.run.battleN || 0)) m = { b: G.Sim.mzero(), r: m.r };
        const part = function (t, o) {
          return '<div class="tsub">' + t + (u ? ' &middot; ' + Math.round(o.t) + 's fighting' : '') + '</div>' + MEAS.map(function (q, i) {
            if (i === 2 && c === 'x') return '';
            const v = measure(o, q);
            return '<div class="mrow tot ' + q.cls + '"><span>' + q.name + '</span><b>' + fmt(v.tot) + '</b><em></em></div>' + v.parts.filter(function (p) { return p[1] >= 0.5; }).map(function (p) {
              return '<div class="mrow"><span><i style="background:' + p[2] + '"></i>' + q.of[p[0]] + '</span><b>' + fmt(p[1]) + '</b><em>' + Math.round(p[1] / v.tot * 100) + '%</em></div>'; }).join('');
          }).join('');
        };
        return '<h4>' + (u ? u.name + ' <span class="dim">the ' + G.kindName(u.def) + (left ? ' &middot; left' : f ? ' &middot; fell on road ' + (f.leg + 1) : '') + '</span>' : c === 'c' ? 'Summons' : 'Items, relics') + '</h4>' + part(g.sim.combat && g.state !== 'over' ? 'This battle' : 'Last battle', m.b) + part('Whole march', m.r);
      }
      if (kind === 'cons' || kind === 'boon') {
        const c = G.CONSUMABLES[id];
        if (!c) return '';
        // a dimmed cell already says it cannot be used now, and trying says why (see use)
        if (kind === 'boon') return itemCard(c) + '<div class="ilft">' + G.icon('hourglass', 'ii', G.ICON_TINT.hourglass) + Math.ceil(g.sim.boons[id] || 0) + 's left</div>';
        return itemCard(c);
      }
      if (kind === 'mod') {
        return { collect: '<h4>Collectors</h4><div>The Moneylender\'s men wait on the next road' + (g.run.collect > 1 ? ', in ' + g.run.collect + ' bands' : '') + '. They carry no gold.</div>', ambush: '<h4>Hunted</h4><div>More warbands, led by champions, from the flanks.</div>',
          comet: '<h4>The Comet</h4><div>20% more enemies, 50% more gold.</div>',
          escort: '<h4>Caravan escort</h4><div>+25% enemies this road. Paid on arrival.</div>' }[id] || '';
      }
      // a relic, or one kind of fulfilled pact, all of them added up; a pact under its burden, told by where it is held (id@i)
      if (kind === 'relic') {
        const at = id.indexOf('@'), rid = at < 0 ? id : id.slice(0, at), r = G.RELICS[rid]; if (!r) return '';
        const rs = g.run.relics, mine = at >= 0 ? [rs[+id.slice(at + 1)]].filter(x => x && x.id === rid) : rs.filter(x => x.id === rid && (r.kind !== 'pact' || G.pactDone(x)));
        const own = mine[0], n = mine.length, lv = own && G.relicLive(own, g.run);
        return '<h4>' + r.name + (n > 1 ? ' &times;' + n : '') + '</h4><div>' + (n > 1 ? G.pactSum(rid, n) : own ? G.relicText(own) : r.desc) + '</div>' + (lv && lv.now ? '<div>Now: ' + lv.now + '</div>' : '') + (own && G.pactDone(own) ? '<div class="tdone">Fulfilled</div>' : '');
      }
      if (kind === 'rail' || kind === 'stop' || kind === 'lord' || kind === 'retry') return this.railTip(kind, id);
      if (kind === 'fx') return '<h4>Status</h4><div>Click to see everything (Tab).</div>';
      if (kind === 'bless') {                     // every blessing, one to a line: its picture, then what it gives
        const b = g.run.bless || {}, p = [];
        for (const x of G.BLESS) if (b[x.k]) p.push(G.icon(x.ico, 'ii', G.ICON_TINT[x.ico]) + G.blessText(x.k, b[x.k]));
        return '<h4>Blessings</h4><div>All soldiers:</div><div>' + p.join('<br>') + '</div>';
      }
      if (kind === 'gold') {
        const o = (g.run.debts || []).find(function (x) { return 'debt:' + x.id === id; }) || (g.run.invests || []).find(function (x) { return 'invest:' + x.id === id; }); if (!o) return '';      // 'invest:3': one investment of several
        const n = Math.max(0, o.due - g.run.legsDone), when = n ? 'in ' + n + (n === 1 ? ' road' : ' roads') : 'now';      // (due now: asked again before the march)
        return /^debt/.test(id) ? '<h4>Debt</h4><div>' + o.amt + ' gold due ' + when + '. Unpaid: the collectors come.</div>' : '<h4>Investment</h4><div>Returns ' + o.amt + ' gold ' + when + '.</div>';
      }
      return '';
    }
    showTip(key) {
      const tip = this.el.tip;
      let pinned = false;
      if (this.pinKey && (!key || key === this.pinKey)) { key = this.R.ui.drag ? null : this.pinKey; pinned = !!key; }      // the selected soldier's card stays up, but out of the way of a drag
      if (key !== this.tipKey) { this.tipKey = key; this.R.ui.hoverU = null; }
      if (!key) { if (!tip.classList.contains('hidden')) tip.classList.add('hidden'); return; }
      const h = this.tipHtml(key, pinned);
      if (!h) { tip.classList.add('hidden'); return; }
      if (this.tipH !== h) { this.tipH = h; tip.innerHTML = h; }
      tip.classList.toggle('see', /^(unit|mini):/.test(key));      // a soldier's card and the mini meter: the field shows through (user, 2026-12-22)
      tip.classList.remove('hidden');
      // place it beside the pointer, inside the stage
      const SW = G.stageW || CFG.STAGE_W, z = G.uiZoom || 1;
      const rc = this.el.stage.getBoundingClientRect(), s = rc.width / SW || 1;
      const mx = (this.px - rc.left) / s, my = (this.py - rc.top) / s;
      const tr = tip.getBoundingClientRect(), w = tr.width / s, hh = tr.height / s;
      let x = mx + 16, y = my + 14;
      if (pinned) {                                 // beside the squad list, level with the soldier's portrait
        const c = this.el.roster.querySelector('[data-u="' + key.slice(5) + '"]'), cr = c ? c.getBoundingClientRect() : null;
        x = (SW - CFG.W) / 2 + 8; y = cr ? (cr.top - rc.top) / s : 80;
      }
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
    }
    update(dt) {
      const g = this.g;
      if (!g.run || g.state === 'menu') { if (this.dreadOn) { this.dreadOn = false; document.body.classList.remove('dread'); } this.ambience(dt); return; }
      const run = g.run, sim = g.sim, leg = g.leg, march = g.state === 'march';
      if (this.codexScan) this.codexScan(dt);      // what is met on the march goes into the Compendium's codex
      let alive = 0, down = 0, hired = 0;
      for (const u of run.roster) { if (u.temp) hired++; else if (u.down) down++; else if (!u.dead) alive++; }
      this.set('goldv', Math.max(0, run.gold - (this.goldHold || 0)));
      this.html('roadv', 'League <b>' + (Math.floor(g.leagues) + 1) + '</b>');
      const dr = g.run.cycle > 0; if (this.dreadOn !== dr) { this.dreadOn = dr; document.body.classList.toggle('dread', dr); }      // the second cycle on: the league band burns red      // the league the column is marching through, from 1
      this.squadCount();
      this.paceIcon();
      this.recallBtn();
      this.cls('pausev', 'hidden', !(this.paused && march && !this.modalOpen));
      if (leg) {
        const bu = leg.bossUnit && !leg.bossUnit.dead ? leg.bossUnit : leg.guardUnit && !leg.guardUnit.dead ? leg.guardUnit : null;
        const showBoss = !!bu && march;
        this.cls('bossbox', 'hidden', true);          // no enemy's health is shown in the sidebar
        if (showBoss) {
          this.set('bossname', bu.enraged ? 'ENRAGED' : '');
          const bw = (Math.max(0, bu.hp / bu.maxHp) * 100).toFixed(1) + '%';
          if (this.cache.bw !== bw) { this.cache.bw = bw; $('bossfill').style.width = bw; }
        }
      }
      this.renderRoster();
      this.renderCalls();
      this.renderRail();
      if (this.panelKey === 'stop') this.placeStop();
      this.bagT -= dt;
      if (this.bagT <= 0) { this.bagT = 0.15; this.renderBag(); }
      // keep the tooltip honest: units move under a resting pointer, and their numbers change
      this.tipT -= dt;
      if (this.tipT <= 0) {
        this.tipT = 0.12;
        this.renderSel();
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
    // and the band: what mood the music should be in. The lord's music plays out the fight it began; its fall is heard until
    // the next road, at the sanctuary too
    const boss = run && leg.isBoss && leg.bossUnit && !leg.bossUnit.dead && sim.units.indexOf(leg.bossUnit) >= 0, fell = run && leg.isBoss && leg.bossUnit && leg.bossUnit.dead;
    S.mood = g.state === 'over' ? 'over' : !run ? 'title' : g.state === 'poi' ? (leg.isBoss ? 'victory' : 'stop') : (boss || fell) && sim.combat ? 'lord' : sim.combat ? 'battle' : fell ? 'victory' : S.night ? 'night' : 'march';
    // a fight with a champion in it, from the moment one is seen in it to its end: the band plays the champions' fight
    if (S.mood !== 'battle') S.champ = false;
    else if (!S.champ) for (const x of sim.units) if (x.team === 1 && x.champ && !x.dead) { S.champ = true; break; }
    S.late = run && g.run.biome >= 3;      // from land 4 on (the Barrowlands; user, 2026-12-22: land 8, the second cycle, before): Veterans' Wrath for its fights
    S.pace = run && g.state === 'march' && this.speed < 1 ? this.speed : 1;      // half speed on the road: half tempo too
    A.music(dt, S);
    // what the band is playing, always in sight: in the right sidebar on the march, in the corner of the title screen
    const np = A.now, txt = !A.ctx ? 'Music starts with your first click' : !A.on || !(A.vols.music > 0) || !(A.vols.master > 0) ? 'Music off' : !np ? '' : np.fight ? np.fight + '  (battle)' : np.tune;
    if (this.cache.np !== txt) { this.cache.np = txt; $('npv').textContent = txt; $('npt').textContent = txt; }
    const onTitle = !g.run || g.state === 'menu';
    if (this.cache.npT !== onTitle) { this.cache.npT = onTitle; $('nptitle').classList.add('hidden'); }      // (what is playing is no longer shown on the title: user, 2026-12-19)
  };

  G.UI = UI;
  G.uih = { typeTip: typeTip, foeTip: foeTip, plainly: plainly, callCard: callCard, callTip: callTip, face: face, typeTag: typeTag, tagged: tagged, unitLines: unitLines, rareStats: rareStats, usesSpell: usesSpell, $: $, TC: TC, pct: pct, coin: coin, itemCard: itemCard, dot: dot, ic: ic, kv: kv, hpBar: hpBar, unitName: unitName, woes: woes, defStats: defStats, traits: traits, traitLine: traitLine, abilityLines: abilityLines, conditions: conditions, statIcons: statIcons, WHY: WHY };
})(typeof window !== 'undefined' ? window : globalThis);
