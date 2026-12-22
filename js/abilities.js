// NO ROAD BACK - ability library shared by player units and enemies.
// Each ability: fn(sim, unit, params) -> true if cast (starts cooldown), false to retry shortly, 'reset' for instant re-arm.
// Area abilities never leave anything lying on the ground: they are one hit (some after a short, visible warning), and
// whatever they inflict - burning, poison, slowness - rides on the units that were caught.
(function (root) {
  'use strict';
  const G = root.G || (root.G = {});
  const A = G.ABIL = {};
  const rand = function () { return G.rng.next(); };
  const am = function (u) { return 1 + (u.m.aoe || 0); };
  function dist(a, b) { const dx = b.x - a.x, dy = b.y - a.y; return Math.sqrt(dx * dx + dy * dy); }
  function isBack(e) { const r = e.def.role; return r === 'ranged' || r === 'caster' || r === 'support' || r === 'siege'; }
  function foesOf(S, u) { return S.teams[1 - u.side]; }
  function valid(u, e) { return !e.dead && !e.leap && e.inF && e.invisT <= 0; }

  // ---------------------------------------------------------------- marksmen
  A.volley = function (S, u, a) {
    const pd = u.def.proj;
    if (!pd) return false;
    const list = S.enemiesNear(u.side, u.x, u.y, u.range + u.r);      // as far as its own shots reach: from its edge
    if (!list.length) return false;
    for (let i = 0; i < a.n; i++) S.fire(u, list[Math.floor(rand() * list.length)], pd, u.dmg * 0.8, null);
    return true;
  };
  // Arcane Missiles (the Hedge Mage): n bolts of its own kind at the enemies in range, each for a.dmg by its spell
  // power, not by its attack (user, 2026-12-20). They carry none of what its attacks do on a hit.
  A.missiles = function (S, u, a) {
    const pd = u.def.proj;
    if (!pd) return false;
    const list = S.enemiesNear(u.side, u.x, u.y, u.range + u.r);
    if (!list.length) return false;
    for (let i = 0; i < a.n; i++) { const p = S.fire(u, list[Math.floor(rand() * list.length)], pd, a.dmg * u.ap, { spell: true }); if (p) { p.onHit = null; p.dtype = 'magic'; } }
    return true;
  };
  A.aimed = function (S, u, a) {
    let best = null, bs = -1e9;
    for (const e of foesOf(S, u)) {
      if (!valid(u, e)) continue;
      const d = dist(u, e);
      if (d > a.range + e.r) continue;
      const s = Math.min(60, e.maxHp * 0.03) + (isBack(e) ? 45 : 0) - d * 0.02 + rand() * 8;
      if (s > bs) { bs = s; best = e; }
    }
    if (!best) return false;
    S.fire(u, best, { kind: a.kind || 'arrow', speed: 780 }, u.dmg * a.mul, { arc: true, crit: true, root: a.root, slow: a.slow, stun: a.stun, weak: a.weak });
    return true;
  };
  A.silence = function (S, u, a) {
    let best = null, bd = 1e9;
    for (const e of foesOf(S, u)) {
      if (!valid(u, e) || e.silT > 0) continue;
      if (e.def.tags.indexOf('caster') < 0) continue;
      const d = dist(u, e);
      if (d > a.range + e.r) continue;
      if (d < bd) { bd = d; best = e; }
    }
    if (!best) { const t = u.target; if (t && valid(u, t) && dist(u, t) <= a.range + t.r) best = t; }
    if (!best) return false;
    S.fire(u, best, { kind: 'shot', speed: 1000 }, u.dmg * a.mul, { arc: true, crit: true, silence: a.dur });
    return true;
  };

  // ---------------------------------------------------------------- guardians
  A.shieldwall = function (S, u, a) {
    const list = S.enemiesNear(u.side, u.x, u.y, a.r);
    if (!list.length) return false;
    S.guard(u, 1 - (a.cut || 0.6), a.dur);
    if (a.chill) { u.chillT = a.dur; u.chillF = a.chill; }      // a Frozen Aegis: whoever strikes it meanwhile is slowed
    if (a.venom) { u.venT = a.dur; u.venP = a.venom * u.ap; }      // a Thornwall: whoever strikes it meanwhile is poisoned (a.venom a second, for 3s)
    for (const e of list) if (!e.def.boss) { e.tauntT = a.taunt; e.tauntBy = u; e.target = u; }
    if (a.root) for (const e of list) if (!e.flying) S.root(e, a.root, u);      // a Sapling Treant: and holds them there
    S.emit({ t: 'ring', x: u.x, y: u.y, r: a.r, c: a.chill ? '#bfeaff' : '#9bd' });
    return true;
  };
  A.slam = function (S, u, a) {
    const list = S.enemiesNear(u.side, u.x, u.y, a.r * 0.75);
    if (!list.length) return false;
    u.anim = 0.3;
    S.blast(u, u.side, u.x, u.y, a.r * am(u), u.dmg * a.mul, u.def.dtype, { stun: a.stun, knock: a.knock, kind: 'slam' });
    return true;
  };
  A.nova = function (S, u, a) {
    const list = S.enemiesNear(u.side, u.x, u.y, a.r * 0.9);
    if (list.length < (a.need || 1)) return false;
    S.blast(u, u.side, u.x, u.y, a.r, a.dmg * u.ap, a.dtype || 'magic', { burn: a.burn, poison: a.poison, slow: a.slow, knock: a.knock, kind: a.quiet ? 'aura' : 'nova', quiet: a.quiet });
    if (a.quiet) S.emit({ t: 'ring', x: u.x, y: u.y, r: a.r, c: '#f84', q: 1 });
    return true;
  };
  A.consecrate = function (S, u, a) {
    const r = a.r * am(u);
    const en = S.enemiesNear(u.side, u.x, u.y, r);
    if (!en.length) return false;
    for (const v of S.alliesNear(u.side, u.x, u.y, r)) S.heal(u, v, v.maxHp * a.heal);
    S.blast(u, u.side, u.x, u.y, r, a.dmg * u.ap, 'magic', { kind: 'holy' });
    S.emit({ t: 'ring', x: u.x, y: u.y, r, c: '#ffe' });
    return true;
  };
  A.runeshield = function (S, u, a) {
    if (!S.combat && u.team === 0) return false;
    let t = S.hurtAlly(u, a.range, 0.97, true);
    if (!t) {
      let bs = 1e9;
      for (const v of S.teams[u.side]) {
        if (v.dead || v.guardT > 0.5 || (v.summon && !v.called) || !v.target) continue;
        if (dist(u, v) > a.range) continue;
        const s = v.y * (u.team === 0 ? 1 : -1);
        if (s < bs) { bs = s; t = v; }
      }
    }
    if (!t) return false;
    S.guard(t, 1 - a.cut, a.dur);
    S.emit({ t: 'beam', x: u.x, y: u.y, x2: t.x, y2: t.y, c: '#6fe0d8' });
    return true;
  };

  // ---------------------------------------------------------------- healers
  A.heal = function (S, u, a) {
    const t = S.hurtAlly(u, a.range, 0.88);
    if (!t) return false;
    S.heal(u, t, a.amt * u.ap);
    S.emit({ t: 'beam', x: u.x, y: u.y, x2: t.x, y2: t.y, c: '#9f9' });
    return true;
  };
  A.healpulse = function (S, u, a) {
    const r = a.r * am(u);
    const list = S.alliesNear(u.side, u.x, u.y, r);
    let need = false;
    for (const v of list) if (v.hp < v.maxHp * 0.8 && !v.def.noHeal) { need = true; break; }
    if (!need) return false;
    for (const v of list) S.heal(u, v, a.amt * u.ap);
    S.emit({ t: 'ring', x: u.x, y: u.y, r, c: '#9f9' });
    return true;
  };
  A.chainheal = function (S, u, a) {
    const cand = [];
    for (const v of S.teams[u.side]) {
      if (v.dead || v.def.noHeal || v.leap || v.hp >= v.maxHp * 0.9) continue;
      if (dist(u, v) > a.range) continue;
      cand.push(v);
    }
    if (!cand.length) return false;
    cand.sort(function (p, q) { return p.hp / p.maxHp - q.hp / q.maxHp; });
    let px = u.x, py = u.y;
    for (let i = 0; i < Math.min(a.n, cand.length); i++) {
      const v = cand[i];
      if (a.cleanse) S.cleanse(v);
      S.heal(u, v, a.amt * u.ap * (1 - 0.15 * i));
      S.emit({ t: 'beam', x: px, y: py, x2: v.x, y2: v.y, c: '#fff6c0' });
      px = v.x; py = v.y;
    }
    return true;
  };
  A.divine = function (S, u, a) {
    if (!S.combat && u.team === 0) return false;
    const al = S.alliesNear(u.side, u.x, u.y, a.r), en = S.enemiesNear(u.side, u.x, u.y, a.r);
    let hurt = false;
    for (const v of al) if (v.hp < v.maxHp * 0.75) { hurt = true; break; }
    if (!hurt && en.length < 2) return false;
    for (const v of al) S.heal(u, v, v.maxHp * a.heal);
    for (const e of en) S.damage(u, e, a.dmg * u.ap, 'magic', null);
    S.emit({ t: 'ring', x: u.x, y: u.y, r: a.r, c: '#ffe' });
    S.emit({ t: 'boom', x: u.x, y: u.y, r: a.r * 0.5, k: 'holy' });
    return true;
  };

  // ---------------------------------------------------------------- casters
  A.fireball = function (S, u, a) {
    const t = S.pickCluster(u, a.range, a.aoe);
    if (!t) return false;
    S.lob(u, t.x, t.y, { kind: 'fireball', speed: 380, aoe: a.aoe, dmg: a.dmg * u.ap, dtype: 'magic', burn: a.burn, knock: 60 });
    return true;
  };
  A.frost = function (S, u, a) {
    const t = S.pickCluster(u, a.range, a.aoe);
    if (!t) return false;
    S.emit({ t: 'beam', x: u.x, y: u.y, x2: t.x, y2: t.y, c: '#aef' });
    S.blast(u, u.side, t.x, t.y, a.aoe * am(u), a.dmg * u.ap, 'magic', { slow: a.slow, kind: 'frost' });
    return true;
  };
  A.chain = function (S, u, a) {
    let cur = u.target;
    if (!cur || !valid(u, cur) || dist(u, cur) > a.range + cur.r) cur = S.nearestEnemy(u, a.range);
    if (!cur) return false;
    let dmg = a.dmg * u.ap, px = u.x, py = u.y;
    const hit = [];
    for (let i = 0; i < a.n && cur; i++) {
      hit.push(cur);
      S.emit({ t: 'bolt', x: px, y: py, x2: cur.x, y2: cur.y });
      px = cur.x; py = cur.y;
      S.damage(u, cur, dmg, 'magic', null);
      dmg *= a.fall;
      cur = S.nearestEnemyAt(u.side, px, py, a.jump, hit);
      if (cur && cur.team === u.team) cur = null;
    }
    return true;
  };
  A.roots = function (S, u, a) {
    const t = S.pickCluster(u, a.range, a.aoe);
    if (!t) return false;
    S.blast(u, u.side, t.x, t.y, a.aoe * am(u), a.dmg * u.ap, 'magic', { root: a.dur, kind: 'roots' });
    return true;
  };
  A.acid = function (S, u, a) {
    const t = S.pickCluster(u, a.range, a.aoe);
    if (!t) return false;
    S.lob(u, t.x, t.y, { kind: 'acid', speed: 320, aoe: a.aoe, dmg: a.dmg * u.ap, dtype: 'magic', poison: a.poison, vuln: [a.vuln, a.dur] });
    return true;
  };
  A.meteor = function (S, u, a) {
    const t = S.pickCluster(u, a.range, a.aoe);
    if (!t) return false;
    S.addZone({ kind: 'meteor', x: t.x, y: t.y, r: a.aoe * am(u), side: u.side, src: u, warn: a.delay, burst: { dmg: a.dmg * u.ap, dtype: 'magic', burn: a.burn, knock: 170, kind: 'meteor' } });
    return true;
  };
  A.timewarp = function (S, u, a) {
    const t = S.pickCluster(u, a.range, a.r);
    if (!t) return false;
    const r = a.r * am(u);
    S.blast(u, u.side, t.x, t.y, r, 0, 'magic', { slow: [a.slow, a.dur], kind: 'time' });
    for (const v of S.alliesNear(u.side, t.x, t.y, r)) S.haste(v, a.haste, a.dur);
    S.emit({ t: 'beam', x: u.x, y: u.y, x2: t.x, y2: t.y, c: '#8fe' });
    return true;
  };
  // a telegraphed strike from above (fire, or ice with kind 'blizzard'): one burst when the warning runs out
  A.firerain = function (S, u, a) {
    const kind = a.kind || 'fire';
    const burst = function () { return { dmg: a.dmg * u.ap, dtype: 'magic', burn: a.burn, slow: a.slow, kind }; };
    if (a.self) {
      if (!S.enemiesNear(u.side, u.x, u.y, a.aoe + 40).length) return false;
      S.addZone({ kind, x: u.x, y: u.y, r: a.aoe, side: u.side, src: u, warn: a.delay, burst: burst() });
      return true;
    }
    const n = a.n || 1, used = [];
    for (let i = 0; i < n; i++) {
      let t = i === 0 ? S.pickCluster(u, a.range, a.aoe) : null;
      if (!t) {
        const c = [];
        for (const e of foesOf(S, u)) if (valid(u, e) && used.indexOf(e) < 0 && dist(u, e) <= a.range) c.push(e);
        if (!c.length) break;
        t = c[Math.floor(rand() * c.length)];
      }
      used.push(t);
      S.addZone({ kind, x: t.x, y: t.y, r: a.aoe * am(u), side: u.side, src: u, warn: a.delay, burst: burst() });
    }
    return used.length > 0;
  };
  A.summon = function (S, u, a) {
    if (u.team === 0 && !S.combat) return false;
    let c = 0;
    for (const v of S.units) if (v.owner === u && !v.dead) c++;
    if (c >= a.max) return false;
    for (let i = 0; i < a.n && c < a.max; i++, c++) {
      const sd = G.UNITS[a.type] || G.ENEMIES[a.type], ang = rand() * 6.283, rr = u.r + (sd ? sd.r : 20) + 8 + rand() * 20;      // beside its maker, not inside it
      S.spawnSummon(u, a.type, u.x + Math.cos(ang) * rr, u.y + Math.sin(ang) * rr, a.life);
    }
    return true;
  };

  // ---------------------------------------------------------------- the later recruits
  // every ally nearby shakes off what ails them, and is healed a little
  A.purify = function (S, u, a) {
    if (u.team === 0 && !S.combat) return false;
    const list = S.alliesNear(u.side, u.x, u.y, a.r);
    let need = 0;
    for (const v of list) if (v.stun > 0 || v.root > 0 || v.slowT > 0 || v.fearT > 0 || v.silT > 0 || v.burnT > 0 || v.poisT > 0 || v.hp < v.maxHp * 0.8) need++;
    if (!need) return false;
    for (const v of list) { S.cleanse(v); S.heal(u, v, a.amt * u.ap); }
    S.emit({ t: 'ring', x: u.x, y: u.y, r: a.r, c: '#cfe' });
    return true;
  };
  // every ally nearby takes less damage for a while
  A.bulwark = function (S, u, a) {
    if (u.team === 0 && !S.combat) return false;
    const list = S.alliesNear(u.side, u.x, u.y, a.r);
    let fighting = 0;
    for (const v of list) if (v.target) fighting++;
    if (fighting < 2) return false;
    for (const v of list) S.guard(v, 1 - a.cut, a.dur);
    S.emit({ t: 'ring', x: u.x, y: u.y, r: a.r, c: '#bdf' });
    return true;
  };
  // the most dangerous enemy in reach takes more damage from everyone
  A.mark = function (S, u, a) {
    let best = null, bs = -1e9;
    for (const e of foesOf(S, u)) {
      if (!valid(u, e) || (e.vulnT > 1 && e.vulnF >= a.vuln)) continue;      // (a lesser mark, a Marking Dye's, is no reason to pass it by)
      const d = dist(u, e);
      if (d > a.range + e.r) continue;
      const s = Math.min(80, e.hp * 0.04) - d * 0.02 + rand() * 6;
      if (s > bs) { bs = s; best = e; }
    }
    if (!best) return false;
    S.vuln(best, a.vuln, a.dur);
    S.emit({ t: 'beam', x: u.x, y: u.y, x2: best.x, y2: best.y, c: '#f66' });
    S.emit({ t: 'ring', x: best.x, y: best.y, r: best.r + 16, c: '#f66', q: 1 });
    return true;
  };
  // life torn out of an enemy and given to whoever needs it most (or kept)
  A.drain = function (S, u, a) {
    let t = u.target && valid(u, u.target) && dist(u, u.target) <= a.range + u.target.r ? u.target : null;
    if (!t) { let bd = 1e9; for (const e of foesOf(S, u)) { if (!valid(u, e)) continue; const d = dist(u, e); if (d <= a.range + e.r && d < bd) { bd = d; t = e; } } }
    if (!t) return false;
    const got = S.damage(u, t, a.dmg * u.ap, 'magic', null) || 0;
    const to = a.self ? u : (S.hurtAlly(u, 400, 0.95) || u);
    if (got > 0 && !to.dead) S.heal(u, to, got * a.heal);
    S.emit({ t: 'beam', x: t.x, y: t.y, x2: to.x, y2: to.y, c: '#c6f' });
    return true;
  };

  // ---------------------------------------------------------------- movers
  // a charge runs dist, or as far as its target if that is farther (user, 2026-12-21: none stops short)
  A.charge = function (S, u, a) {
    const t = u.target;
    if (!t || t.dead || u.root > 0) return false;
    const dx = t.x - u.x, dy = t.y - u.y, d = Math.sqrt(dx * dx + dy * dy);
    if (d < a.min + t.r || d > a.max) return false;
    u.charge = { vx: dx / d * a.speed, vy: dy / d * a.speed, t: Math.min(Math.max(a.dist, d), d + 165) / a.speed, dmg: u.dmg * a.mul, knock: a.knock, hit: [], sx: u.x, sy: u.y,
      stun1: a.stun1, stun: a.stun, fear: a.fear, slow: a.slow, shock: a.shock ? u.dmg * a.shock : 0, after: a.after, first: !!a.first };
    u.face = Math.atan2(dy, dx);
    S.emit({ t: 'charge', x: u.x, y: u.y, r: u.r, team: u.team });
    return true;
  };
  A.dive = function (S, u, a) {
    if (u.root > 0) return false;
    let t = null, bs = 1e9;
    for (const e of foesOf(S, u)) {
      if (!valid(u, e)) continue;
      const d = dist(u, e);
      if (d < 150 || d > a.range) continue;
      const s = d - (isBack(e) ? 260 : 0) + rand() * 30;
      if (s < bs) { bs = s; t = e; }
    }
    if (!t) return false;
    const d = dist(u, t), gap = Math.min(d * 0.9, (u.r + t.r) * 0.9);      // it lands against its prey, not on top of it
    const tx = t.x - (t.x - u.x) / (d || 1) * gap, ty = t.y - (t.y - u.y) / (d || 1) * gap;
    u.leap = { sx: u.x, sy: u.y, tx: tx, ty: ty, t: 0, T: Math.max(0.3, d / 560), H: a.low ? 0 : 40 + d * 0.12, drag: !!a.low, land: { aoe: a.aoe * am(u), dmg: u.dmg * a.mul, stun: a.stun, knock: a.knock, silence: a.silence, weak: a.weak, kind: a.low ? 'grave' : 'slam' } };
    if (a.low) { S.emit({ t: 'poof', x: u.x, y: u.y, r: u.r, c: '#3a3a5a' }); u.invisT = u.leap.T; }      // it goes unseen, not up
    u.target = t;
    return true;
  };
  // A vicious strike on whoever the unit is fighting. No vanishing, no appearing behind the lines: the knife goes
  // into the enemy in front of it - and deeper if that enemy is busy with somebody else, or already failing.
  A.backstab = function (S, u, a) {
    const t = u.target;
    if (!t || !valid(u, t)) return false;
    const dx = t.x - u.x, dy = t.y - u.y, d = Math.sqrt(dx * dx + dy * dy) || 1;
    if (d > u.r + t.r + u.def.reach + 12) return false;
    let mul = a.crit;
    if (a.flank && t.target && t.target !== u && !t.target.dead) mul *= a.flank;
    if (a.pack) { let n = 0; for (const v of S.teams[u.side]) if (v !== u && !v.dead && v.target === t) n++; mul *= 1 + a.pack * n; }      // a Laughing Hyena: more for every ally on the same foe
    if (a.exec && t.hp < t.maxHp * a.exec) mul *= 2;
    u.anim = 0.25; u.face = Math.atan2(dy, dx);
    S.emit({ t: 'slash', x: u.x, y: u.y, x2: t.x, y2: t.y });
    S.damage(u, t, u.dmg * mul, u.def.dtype, { melee: true, crit: true, apierce: u.def.mpierce });
    u.atkT = u.def.cd * 0.5;
    return (a.reset && t.dead) ? 'reset' : true;
  };
  A.bladedance = function (S, u, a) {
    const en = S.enemiesNear(u.side, u.x, u.y, a.range);
    if (!en.length) return false;
    en.sort(function (p, q) { return dist(u, p) - dist(u, q); });
    const hits = en.length === 1 ? Math.min(3, a.hits) : a.hits;
    u.anim = 0.3;
    for (let i = 0; i < hits; i++) {
      for (let k = en.length - 1; k >= 0; k--) if (en[k].dead) en.splice(k, 1);      // no cut is spent on one already fallen
      if (!en.length || u.dead) break;
      const e = en[i % en.length];
      S.emit({ t: 'slash', x: u.x, y: u.y, x2: e.x, y2: e.y });
      S.damage(u, e, u.dmg * a.mul, 'phys', { melee: true });
    }
    return true;
  };
  A.palm = function (S, u, a) {
    const t = u.target;
    if (!t || t.dead) return false;
    const dx = t.x - u.x, dy = t.y - u.y, d = Math.sqrt(dx * dx + dy * dy) || 1;
    if (d > u.r + t.r + u.def.reach + 9) return false;
    u.anim = 0.25;
    S.damage(u, t, u.dmg * a.mul, 'phys', { melee: true });
    if (!t.dead) { S.stun(t, a.stun, u); S.knock(t, dx / d, dy / d, a.knock, u); }
    return true;
  };

  // ---------------------------------------------------------------- shouts & self-buffs
  A.warsong = function (S, u, a) {
    if (u.team === 0 && !S.combat) return false;
    const list = S.alliesNear(u.side, u.x, u.y, a.r);
    let fighting = 0;
    for (const v of list) if (v.target) fighting++;
    if (fighting < 2) return false;
    for (const v of list) { if (a.haste) S.haste(v, a.haste, a.dur); if (a.might) S.might(v, a.might, a.dur); }
    S.emit({ t: 'ring', x: u.x, y: u.y, r: a.r, c: u.team === 0 ? '#fc8' : '#f66' });
    return true;
  };
  A.warcry = function (S, u, a) {
    const en = S.enemiesNear(u.side, u.x, u.y, a.r);
    if (en.length < 2) return false;
    for (const e of en) S.fear(e, a.fear, u);
    for (const v of S.alliesNear(u.side, u.x, u.y, a.r + 40)) S.might(v, a.might, a.dur);
    S.emit({ t: 'ring', x: u.x, y: u.y, r: a.r, c: '#fa4' });
    return true;
  };
  A.bloodrage = function (S, u, a) {
    const t = u.target;
    if (!t || u.hp < u.maxHp * 0.3 || dist(u, t) > u.r + t.r + 60) return false;
    u.hp -= u.maxHp * a.cost; if (u.team === 0) S.mTaken(u, u.maxHp * a.cost, 'oth');
    S.haste(u, a.haste, a.dur); S.might(u, a.might, a.dur);
    S.emit({ t: 'ring', x: u.x, y: u.y, r: u.r + 20, c: '#f33' });
    return true;
  };
  A.breath = function (S, u, a) {
    const t = u.target;
    if (!t || t.dead || dist(u, t) > a.len * 0.75 + t.r) return false;
    const ang = Math.atan2(t.y - u.y, t.x - u.x);
    for (const e of S.enemiesNear(u.side, u.x, u.y, a.len)) {
      let da = Math.atan2(e.y - u.y, e.x - u.x) - ang;
      while (da > Math.PI) da -= 6.2832; while (da < -Math.PI) da += 6.2832;
      if (Math.abs(da) < a.arc || dist(u, e) < u.r + e.r + 18) {
        S.damage(u, e, a.dmg * u.ap, 'magic', null);
        if (!e.dead && a.burn) S.burn(e, a.burn[0] * u.ap, a.burn[1], u);
        if (!e.dead && a.poison) S.poison(e, a.poison[0] * u.ap, a.poison[1], u);
      }
    }
    S.emit({ t: 'cone', x: u.x, y: u.y, r: u.r, ang, len: a.len, arc: a.arc });
    return true;
  };

  // ---------------------------------------------------------------- enemy tricks
  A.net = function (S, u, a) {
    const t = u.target;
    if (!t || t.dead || t.flying || dist(u, t) > a.range) return false;
    S.root(t, a.dur, u);
    t.netOn = true;                               // the renderer drapes the net over it while it is held (vfx.js marks)
    S.emit({ t: 'net', x: u.x, y: u.y, x2: t.x, y2: t.y });
    S.emit({ t: 'status', x: t.x, y: t.y, r: t.r, k: 'net' });
    return true;
  };
  A.webshot = function (S, u, a) {
    const n = a.n || 1, used = [];
    for (let i = 0; i < n; i++) {
      let t = i === 0 ? S.pickCluster(u, a.range, a.aoe) : null;
      if (!t) {
        const c = [];
        for (const e of foesOf(S, u)) if (valid(u, e) && used.indexOf(e) < 0 && dist(u, e) <= a.range) c.push(e);
        if (!c.length) break;
        t = c[Math.floor(rand() * c.length)];
      }
      used.push(t);
      S.lob(u, t.x, t.y, { kind: 'web', speed: 380, aoe: a.aoe, dmg: 0, slow: a.slow, root: a.root });
    }
    return used.length > 0;
  };
  A.tongue = function (S, u, a) {
    let t = null, bs = 1e9;
    for (const e of foesOf(S, u)) {
      if (!valid(u, e) || e.mass > 4 || S.isImmune(e, 'knock')) continue;
      const d = dist(u, e);
      if (d < 135 || d > a.range) continue;
      const s = d - (isBack(e) ? 200 : 0);
      if (s < bs) { bs = s; t = e; }
    }
    if (!t) return false;
    S.emit({ t: 'beam', x: u.x, y: u.y, x2: t.x, y2: t.y, c: '#e88' });
    S.damage(u, t, a.dmg * u.ap, 'phys', null);
    if (t.dead) return true;
    const dx = t.x - u.x, dy = t.y - u.y, d = Math.sqrt(dx * dx + dy * dy) || 1;
    t.leap = { sx: t.x, sy: t.y, tx: u.x + dx / d * (u.r + t.r + 3), ty: u.y + dy / d * (u.r + t.r + 3), t: 0, T: 0.3, H: 0, drag: true, land: null };
    t.charge = null;
    S.stun(t, 0.5, u);
    return true;
  };
  A.hex = function (S, u, a) {
    let t = u.target;
    if (!t || !valid(u, t) || dist(u, t) > a.range + t.r) t = S.nearestEnemy(u, a.range);
    if (!t) return false;
    S.fire(u, t, { kind: 'hex', speed: 420 }, a.dmg * u.ap, { arc: true, afflict: a.afflict, spell: true });
    return true;
  };
  A.scream = function (S, u, a) {
    const en = S.enemiesNear(u.side, u.x, u.y, a.r);
    if (en.length < 2) return false;
    for (const e of en) { S.fear(e, a.fear, u); if (a.silence) S.silence(e, a.silence); }
    S.emit({ t: 'ring', x: u.x, y: u.y, r: a.r, c: '#c9f' });
    return true;
  };
  // the Siren's song: the most dangerous enemy in reach is dragged under, hurt and held stunned
  A.drown = function (S, u, a) {
    let t = null, bs = -1;
    for (const e of foesOf(S, u)) {
      if (!valid(u, e) || e.stun > 0.5 || e.team === u.team || S.isImmune(e, 'stun')) continue;
      if (dist(u, e) > a.range + e.r) continue;
      const s = e.dmg / e.def.cd + rand() * 4;
      if (s > bs) { bs = s; t = e; }
    }
    if (!t) return false;
    S.emit({ t: 'beam', x: u.x, y: u.y, x2: t.x, y2: t.y, c: '#5ad0c0' });
    S.emit({ t: 'ring', x: t.x, y: t.y, r: t.r + 18, c: '#5ad0c0' });
    S.damage(u, t, a.dmg * u.ap, 'magic', {});
    S.stun(t, a.dur, u);
    return true;
  };
  A.vortex = function (S, u, a) {
    const t = S.pickCluster(u, a.range, a.r);
    if (!t) return false;
    S.addZone({ kind: 'vortex', x: t.x, y: t.y, r: a.r, side: u.side, src: u, warn: a.delay || 0.9, burst: { dmg: a.dmg * u.ap, dtype: 'magic', pull: a.pull, kind: 'vortex' } });
    return true;
  };
  A.beam = function (S, u, a) {
    const t = S.pickCluster(u, a.len * 0.9, 105) || u.target;
    if (!t || t.dead) return false;
    const ang = Math.atan2(t.y - u.y, t.x - u.x);
    S.addBeam({ x: u.x, y: u.y, ang, len: a.len, width: a.width, delay: a.delay, dmg: a.dmg * u.ap, side: u.side, src: u, slow: a.slow, burn: a.burn, stun: a.stun, knock: a.knock, heal: a.heal ? a.heal * u.ap : 0, kind: a.kind || 'death' });
    u.chanT = a.delay + 0.15; u.face = ang;
    return true;
  };
  A.callhelp = function (S, u, a) {
    if (S.enemyCount > 70) return false;
    S.host.reinforce(u, a.types, a.n);
    return true;
  };
  A.prison = function (S, u, a) {
    const c = [];
    for (const e of foesOf(S, u)) if (valid(u, e) && !e.flying && !S.isImmune(e, 'root') && dist(u, e) < 520) c.push(e);
    if (!c.length) return false;
    for (let i = 0; i < a.n && c.length; i++) {
      const k = Math.floor(rand() * c.length), e = c[k];
      c.splice(k, 1);
      S.root(e, a.dur, u); S.silence(e, a.dur * 0.6);
      S.emit({ t: 'status', x: e.x, y: e.y, r: e.r, k: 'prison' });
    }
    return true;
  };
  A.lobshot = function (S, u, a) {
    const t = S.pickCluster(u, a.range, a.aoe, 138) || S.pickCluster(u, a.range, a.aoe);
    if (!t) return false;
    u.anim = 0.3;
    S.lob(u, t.x, t.y, { kind: 'boulder', speed: 300, aoe: a.aoe, dmg: a.dmg * u.ap, dtype: 'phys', knock: a.knock, stun: a.stun });
    return true;
  };

  // ---------------------------------------------------------------- the recruits and summons of 2026-12-20
  // a poultice: one hurt soldier mends a.amt (by spell power) over a.dur seconds
  A.poultice = function (S, u, a) {
    const t = S.hurtAlly(u, a.range, 0.85);
    if (!t || t.tonicT > 1) return false;
    S.tonic(t, a.amt * u.ap / a.dur / t.baseMaxHp, a.dur, u);
    S.emit({ t: 'beam', x: u.x, y: u.y, x2: t.x, y2: t.y, c: '#a8e070' });
    S.emit({ t: 'status', x: t.x, y: t.y, r: t.r, k: 'mend' });
    return true;
  };
  // the mire: no damage of its own; those caught are slowed and poisoned
  A.mire = function (S, u, a) {
    const t = S.pickCluster(u, a.range, a.aoe);
    if (!t) return false;
    S.lob(u, t.x, t.y, { kind: 'mire', speed: 300, aoe: a.aoe, dmg: 0, dtype: 'magic', slow: a.slow, poison: a.poison });
    return true;
  };
  // a curse: the hardest-hitting enemy in range deals a share less damage for a while
  A.curse = function (S, u, a) {
    let t = null, bs = -1;
    for (const e of foesOf(S, u)) {
      if (!valid(u, e) || e.weakT > 1 || e.team === u.team) continue;
      if (dist(u, e) > a.range + e.r) continue;
      const s = e.dmg / e.def.cd + rand() * 3;
      if (s > bs) { bs = s; t = e; }
    }
    if (!t) return false;
    S.weak(t, 1 - a.weak, a.dur);
    S.emit({ t: 'beam', x: u.x, y: u.y, x2: t.x, y2: t.y, c: '#b060e0' });
    S.emit({ t: 'status', x: t.x, y: t.y, r: t.r, k: 'curse' });
    return true;
  };
  // every enemy in an area is weakened (deals a share less damage)
  A.enfeeble = function (S, u, a) {
    const t = S.pickCluster(u, a.range, a.aoe);
    if (!t) return false;
    const r = a.aoe * am(u);
    if (a.dmg) S.blast(u, u.side, t.x, t.y, r, a.dmg * u.ap, 'magic', { kind: a.kind || 'blast', quiet: true });      // a Sandstorm: it hurts as well
    for (const e of S.enemiesNear(u.side, t.x, t.y, r)) S.weak(e, 1 - a.weak, a.dur);
    S.emit({ t: 'beam', x: u.x, y: u.y, x2: t.x, y2: t.y, c: '#8a70e0' });
    S.emit({ t: 'boom', x: t.x, y: t.y, r: r, k: 'dream' });
    return true;
  };
  // several shots lobbed at once (by attack damage): scattered over one area, or (a.line) one each at different enemies
  A.barrage = function (S, u, a) {
    const c = a.line ? null : (S.pickCluster(u, a.range, a.spread, a.min) || S.pickCluster(u, a.range, a.spread));
    const pool = [];
    if (a.line) { for (const e of foesOf(S, u)) { if (!valid(u, e)) continue; const d = dist(u, e); if (d <= a.range + e.r && d >= (a.min || 0)) pool.push(e); } }
    if (a.line ? !pool.length : !c) return false;
    u.anim = 0.3;
    for (let i = 0; i < a.n; i++) {
      let tx, ty;
      if (a.line) { const k = Math.floor(rand() * pool.length), e = pool[k]; if (pool.length > 1) pool.splice(k, 1); tx = e.x + (rand() - 0.5) * 30; ty = e.y + (rand() - 0.5) * 30; }
      else { const ang = rand() * 6.283, rr = Math.sqrt(rand()) * a.spread; tx = c.x + Math.cos(ang) * rr; ty = c.y + Math.sin(ang) * rr; }
      const p = S.lob(u, tx, ty, { kind: a.kind || 'rocket', speed: (a.speed || 360) * (0.85 + 0.3 * rand()), aoe: a.aoe, dmg: u.dmg * a.mul, dtype: 'phys', knock: a.knock || 0, burn: a.burn });
      if (p) p.wait = i * (a.gap || 0.12);      // one after another, not all in the same breath
    }
    return true;
  };
  // stone spikes: after a moment, a line of them bursts up and stuns
  A.spikes = function (S, u, a) {
    const t = S.pickCluster(u, a.len * 0.85, 90) || u.target;
    if (!t || t.dead || dist(u, t) > a.len) return false;
    const ang = Math.atan2(t.y - u.y, t.x - u.x);
    S.addBeam({ x: u.x, y: u.y, ang, len: a.len, width: a.width, delay: a.delay, dmg: a.dmg * u.ap, side: u.side, src: u, stun: a.stun, kind: 'spikes' });
    u.chanT = a.delay + 0.1; u.face = ang;
    return true;
  };
  // the drum: soldiers around shake off stuns, fear and slows (nothing else)
  A.rally = function (S, u, a) {
    if (u.team === 0 && !S.combat) return false;
    const list = S.alliesNear(u.side, u.x, u.y, a.r);
    let need = 0;
    for (const v of list) if (v.stun > 0 || v.fearT > 0 || v.slowT > 0) need++;
    if (!need) return false;
    for (const v of list) { v.stun = 0; v.fearT = 0; v.slowT = 0; }
    S.emit({ t: 'ring', x: u.x, y: u.y, r: a.r, c: '#fc8' });
    return true;
  };
  // the weakest soldier in range is healed a share of their health (by spell power) and cleansed
  A.benediction = function (S, u, a) {
    const t = S.hurtAlly(u, a.range, 0.8);
    if (!t) return false;
    S.cleanse(t);
    S.heal(u, t, t.maxHp * a.heal * u.ap);
    S.emit({ t: 'beam', x: u.x, y: u.y, x2: t.x, y2: t.y, c: '#fff6c0' });
    S.emit({ t: 'ring', x: t.x, y: t.y, r: t.r + 18, c: '#fff6c0', q: 1 });
    return true;
  };
  // a clap of thunder over a cluster: damage and a stun
  A.thunderclap = function (S, u, a) {
    const t = S.pickCluster(u, a.range, a.aoe);
    if (!t) return false;
    S.emit({ t: 'bolt', x: u.x, y: u.y - 20, x2: t.x, y2: t.y });
    S.blast(u, u.side, t.x, t.y, a.aoe * am(u), a.dmg * u.ap, 'magic', { stun: a.stun, kind: 'lightning' });
    return true;
  };
  // arrows rain on one area in waves, each a single burst (by attack damage)
  A.arrowstorm = function (S, u, a) {
    const t = S.pickCluster(u, a.range, a.aoe);
    if (!t) return false;
    for (let i = 0; i < a.n; i++) S.addZone({ kind: 'arrows', x: t.x, y: t.y, r: a.aoe * am(u), side: u.side, src: u, warn: a.delay + i * a.gap, burst: { dmg: u.dmg * a.mul, dtype: 'phys', kind: 'arrows' } });
    return true;
  };
  // a sting: a blow that stuns and poisons
  A.sting = function (S, u, a) {
    const t = u.target;
    if (!t || t.dead) return false;
    const dx = t.x - u.x, dy = t.y - u.y, d = Math.sqrt(dx * dx + dy * dy) || 1;
    if (d > u.r + t.r + u.def.reach + 9) return false;
    u.anim = 0.25; u.face = Math.atan2(dy, dx);
    S.emit({ t: 'slash', x: u.x, y: u.y, x2: t.x, y2: t.y });
    S.damage(u, t, u.dmg * a.mul, 'phys', { melee: true });
    if (!t.dead) { if (a.stun) S.stun(t, a.stun, u); if (a.poison) S.poison(t, a.poison[0] * u.ap, a.poison[1], u); }
    return true;
  };
  // the Eclipse: for a.dur seconds every enemy on the field is slowed and hurt once a second (S.eclipse)
  A.eclipse = function (S, u, a) {
    if (u.ecl) return false;
    let any = false;
    for (const e of foesOf(S, u)) if (valid(u, e)) { any = true; break; }
    if (!any) return false;
    u.ecl = { t: a.dur, tick: 0.2, dmg: a.dmg * u.ap, slow: a.slow };
    S.emit({ t: 'eclipse', dur: a.dur });
    return true;
  };
  // the hearth: every soldier, wherever they stand, is cleansed and mends a share of their health a second
  A.hearthfire = function (S, u, a) {
    if (u.team === 0 && !S.combat) return false;
    let need = 0;
    const list = [];
    for (const v of S.teams[u.side]) {
      if (v.dead || v.leap || (v.summon && !v.called)) continue;
      list.push(v);
      if (v.hp < v.maxHp * 0.85 || v.stun > 0 || v.fearT > 0 || v.burnT > 0 || v.poisT > 0) need++;
    }
    if (!need) return false;
    for (const v of list) { S.cleanse(v); S.tonic(v, a.rate * u.ap, a.dur, u); S.emit({ t: 'status', x: v.x, y: v.y, r: v.r, k: 'hearth' }); }
    S.emit({ t: 'ring', x: u.x, y: u.y, r: 260, c: '#ffb060' });
    return true;
  };
  // a Bloom: every ally around it mends a share of its health a second for a while (by spell power)
  A.bloom = function (S, u, a) {
    if (u.team === 0 && !S.combat) return false;
    const r = a.r * am(u), list = S.alliesNear(u.side, u.x, u.y, r);
    let need = 0;
    for (const v of list) if (v.hp < v.maxHp * 0.85 && !v.def.noHeal) need++;
    if (!need) return false;
    for (const v of list) { S.tonic(v, a.rate * u.ap, a.dur, u); S.emit({ t: 'status', x: v.x, y: v.y, r: v.r, k: 'mend' }); }
    S.emit({ t: 'ring', x: u.x, y: u.y, r, c: '#ffc8e0' });
    return true;
  };
  // heals those around it (by spell power) and quickens them
  A.moonlight = function (S, u, a) {
    if (u.team === 0 && !S.combat) return false;
    const r = a.r * am(u), list = S.alliesNear(u.side, u.x, u.y, r);
    let need = 0;
    for (const v of list) if (v.target || v.hp < v.maxHp * 0.8) need++;
    if (need < 2) return false;
    for (const v of list) { S.heal(u, v, a.amt * u.ap); S.haste(v, a.haste, a.dur); }
    S.emit({ t: 'ring', x: u.x, y: u.y, r, c: '#dfe8ff' });
    return true;
  };
  // a run of dashes: through one enemy after another, a blow each (by attack damage), ending beside the last
  A.gale = function (S, u, a) {
    if (u.root > 0) return false;
    const en = S.enemiesNear(u.side, u.x, u.y, a.range);
    if (!en.length) return false;
    let px = u.x, py = u.y, last = null;
    const hit = [];
    for (let i = 0; i < a.n; i++) {
      let t = null, bd = 1e12;
      for (const e of en) { if (e.dead || e === last || (hit.indexOf(e) >= 0 && en.length > hit.length)) continue; const dx = e.x - px, dy = e.y - py, d2 = dx * dx + dy * dy; if (d2 < bd) { bd = d2; t = e; } }
      if (!t) break;
      S.emit(a.fx === 'bolt' ? { t: 'bolt', x: px, y: py, x2: t.x, y2: t.y, c: '#ffe890' } : { t: 'dash', x: px, y: py, x2: t.x, y2: t.y, c: u.def.color });
      S.damage(u, t, u.dmg * a.mul, u.def.dtype, { melee: true, apierce: u.def.mpierce });
      if (hit.indexOf(t) < 0) hit.push(t);
      px = t.x; py = t.y; last = t;
    }
    if (!last) return false;
    const dx = px - u.x, dy = py - u.y, d = Math.sqrt(dx * dx + dy * dy) || 1, gap = last.r + u.r + 4;
    u.leap = { sx: u.x, sy: u.y, tx: Math.max(u.r, Math.min(G.CFG.W - u.r, px - dx / d * gap)), ty: py - dy / d * gap, t: 0, T: 0.18, H: 0, drag: true, land: null };
    u.target = last.dead ? null : last;
    return true;
  };

  // ---------------------------------------------------------------- what each ability does, in words (for tooltips)
  const pc = function (f) { return Math.round(f * 100) + '%'; };
  const sec = function (v) { return (Math.round(v * 10) / 10) + 's'; };
  // Every number a card gives is the one the unit would deal or heal now, with everything that is on it counted: relics,
  // blessings, afflictions, a battle's boosts and curses (user, 2026-12-21). What depends on the enemy (its armor, a bane)
  // is not, nor critical hits. Without a unit of the field (the compendium) they are the plain ones.
  const num = function (x) { return x >= 9.95 ? String(Math.round(x)) : String(Math.round(x * 10) / 10); };
  G.outMul = function (u, sim) {      // what multiplies all damage it deals (the head of Sim.damage, which has the same)
    let k = 1 + (u.aDmg || 0);
    if (u.mightT > 0) k *= u.mightF;
    if (u.weakT > 0) k *= u.weakF;
    if (u.team === 0 && sim) {
      const H = sim.host; let c;
      k *= 1 + sim.bDmg;
      if ((c = H.g('cornered')) && u.hp < u.maxHp * 0.5) k *= 1 + c;
      if ((c = H.g('ramp')) && sim.combat) k *= 1 + c * Math.min(8, Math.floor(sim.combatT / 4));
    }
    return k;
  };
  G.abilNums = function (u, sim) {
    const out = G.outMul(u, sim), ap = u.ap === undefined ? 1 : u.ap, dmg = u.dmg === undefined ? u.def.dmg : u.dmg;
    const heal = u.m && u.m.heal ? Math.max(0, 1 + u.m.heal) : 1, dot = u.team === 0 && sim ? 1 + sim.host.g('dotAmp') : 1;
    return {
      hit: function (m) { return num(dmg * m * out); },                       // by attack damage
      sp: function (x) { return num(x * ap * out); },                         // by spell power
      dot: function (b) { return num(b[0] * ap * out * dot * b[1]) + ' over ' + sec(b[1]); },      // a burn or a poison: all it will do
      pdot: function (b) { return num(dmg * b[0] * out * dot) + ' over ' + sec(b[1]); },      // a burn or a poison of a share of attack damage
      raw: function (b) { return num(b[0] * out * dot * b[1]) + ' over ' + sec(b[1]); },           // one that does not grow with spell power
      mend: function (x) { return num(x * ap * heal); },
      share: function (f, sp) { return pc1(f * (sp ? ap : 1) * heal); },      // a share of someone's health (sp: it grows with spell power)
      cost: function (f) { return u.maxHp > 1 ? num(u.maxHp * f) : pc(f); },
    };
  };
  const pc1 = function (f) { return Math.round(f * 1000) / 10 + '%'; };
  const dots = function (a, v) { return (a.burn ? ', burning for ' + v.dot(a.burn) : '') + (a.poison ? ', poisoned for ' + v.dot(a.poison) : ''); };
  G.ABIL_INFO = {
    volley: ['Volley', (a, v) => 'Looses ' + a.n + ' shots at once into the enemies in range, ' + v.hit(0.8) + ' damage each.'],
    missiles: ['Arcane Missiles', (a, v) => 'Looses ' + a.n + ' bolts at once into the enemies in range, ' + v.sp(a.dmg) + ' damage each.'],
    aimed: ['Aimed Shot', (a, v) => 'A sure hit for ' + v.hit(a.mul) + ' damage on the most valuable target' + (a.root ? ', held for ' + sec(a.root) : '') + (a.slow ? ', slowed ' + pc(a.slow[0]) + ' for ' + sec(a.slow[1]) : '') + (a.stun ? ', stunned for ' + sec(a.stun) : '') + (a.weak ? '; it deals ' + pc(a.weak[0]) + ' less damage for ' + sec(a.weak[1]) : '') + '.'],
    silence: ['Silencing Shot', (a, v) => 'Hits a caster, or else its target, for ' + v.hit(a.mul) + ' damage and silences them for ' + sec(a.dur) + '.'],
    shieldwall: ['Shield Wall', (a, v) => 'Taunts nearby enemies for ' + sec(a.taunt) + (a.root ? ', holding them fast for ' + sec(a.root) + ',' : '') + ' and takes ' + pc(a.cut || 0.6) + ' less damage for ' + sec(a.dur) + (a.chill ? '; those who strike it are slowed ' + pc(a.chill) : '') + (a.venom ? '; those who strike it are poisoned for ' + v.dot([a.venom, 3]) : '') + '.'],
    slam: ['Slam', (a, v) => 'Smashes the ground: ' + v.hit(a.mul) + ' damage around itself' + (a.stun ? ', stunning for ' + sec(a.stun) : '') + (a.knock ? (a.stun ? ' and' : ',') + ' hurling enemies back' : '') + '.'],
    nova: ['Nova', (a, v) => 'A burst around itself: ' + v.sp(a.dmg) + (a.dtype === 'phys' ? '' : ' magic') + ' damage' + dots(a, v) + (a.slow ? ', slowed ' + pc(a.slow[0]) + ' for ' + sec(a.slow[1]) : '') + (a.knock ? ', hurling enemies back' : '') + '.'],
    consecrate: ['Consecrate', (a, v) => 'A burst of holy light: heals allies around it for ' + v.share(a.heal) + ' of their max health and deals ' + v.sp(a.dmg) + ' damage to the enemies there.'],
    runeshield: ['Rune of Stone', a => 'Marks a hurt or exposed ally with a rune: ' + Math.round(a.cut * 100) + '% less damage taken for ' + sec(a.dur) + '.'],
    heal: ['Heal', (a, v) => 'Heals the most badly hurt ally in range for ' + v.mend(a.amt) + '.'],
    healpulse: ['Healing Pulse', (a, v) => 'Heals every ally around it for ' + v.mend(a.amt) + '.'],
    chainheal: ['Chain Heal', (a, v) => 'Heals ' + v.mend(a.amt) + ', leaping between up to ' + a.n + ' hurt allies' + (a.cleanse ? ' and cleansing them' : '') + '; 15% less for each after the first.'],
    bloom: ['Bloom', (a, v) => 'Every ally around it mends ' + v.share(a.rate, 1) + ' health a second for ' + sec(a.dur) + '.'],
    divine: ['Divine Light', (a, v) => 'Heals nearby allies for ' + v.share(a.heal) + ' of their max health and deals ' + v.sp(a.dmg) + ' damage to the enemies among them.'],
    fireball: ['Fireball', (a, v) => 'An exploding ball of fire: ' + v.sp(a.dmg) + ' damage' + dots(a, v) + '.'],
    frost: ['Frost Burst', (a, v) => 'A blast of cold on an area: ' + v.sp(a.dmg) + ' damage, slowed ' + pc(a.slow[0]) + ' for ' + sec(a.slow[1]) + '.'],
    chain: ['Chain Lightning', (a, v) => 'Lightning for ' + v.sp(a.dmg) + ' damage that leaps between up to ' + a.n + ' enemies' + (a.fall < 1 ? ', ' + pc(1 - a.fall) + ' weaker with each leap' : '') + '.'],
    roots: ['Entangle', (a, v) => 'Roots every enemy in an area for ' + sec(a.dur) + (a.dmg ? ': ' + v.sp(a.dmg) + ' damage' : '') + '.'],
    acid: ['Acid Flask', (a, v) => 'A bursting flask: ' + v.sp(a.dmg) + ' damage' + dots(a, v) + '; those it splashes take ' + pc(a.vuln - 1) + ' more damage for ' + sec(a.dur) + '.'],
    meteor: ['Meteor', (a, v) => 'After a ' + sec(a.delay) + ' warning, a meteor strikes an area: ' + v.sp(a.dmg) + ' damage' + dots(a, v) + '.'],
    timewarp: ['Time Warp', a => 'Enemies caught in it are slowed ' + pc(a.slow) + ', allies hastened ' + pc(a.haste - 1) + ', for ' + sec(a.dur) + '.'],
    firerain: [a => (a.kind === 'blizzard' ? 'Ice Storm' : a.self ? 'Eruption' : 'Rain of Fire'), (a, v) => 'After a ' + sec(a.delay) + ' warning, ' + (a.self ? 'the ground around it erupts' : (a.n > 1 ? a.n + ' areas are' : 'an area is') + ' struck from above') + ': ' + v.sp(a.dmg) + ' damage' + dots(a, v) + (a.slow ? ', slowed ' + pc(a.slow[0]) + ' for ' + sec(a.slow[1]) : '') + '.'],
    summon: ['Summon', a => 'Calls up to ' + a.max + ' ' + ((G.ENEMIES[a.type] || G.UNITS[a.type] || { name: 'minion' }).name) + 's to fight.'],
    charge: ['Charge', (a, v) => a.first ? 'Charges the first enemy in its way for ' + v.hit(a.mul) + ' damage and throws it back.' : 'Thunders through enemies in a line for ' + v.hit(a.mul) + ' damage, hurling them aside' + (a.stun1 ? '; the first struck is stunned for ' + sec(a.stun1) : '') + (a.stun ? '; those struck are stunned for ' + sec(a.stun) : '') + (a.fear ? '; those struck are terrified for ' + sec(a.fear) : '') + (a.slow ? '; those struck are slowed ' + pc(a.slow[0]) + ' for ' + sec(a.slow[1]) : '') + (a.shock ? '; lightning strikes each for ' + v.hit(a.shock) + ' more' : '') + (a.after && a.after.haste ? '. Then attacks ' + pc(a.after.haste - 1) + ' faster for ' + sec(a.after.dur) : '') + (a.after && a.after.slam ? '. Then slams the ground for ' + v.hit(a.after.slam.mul) + ' damage, stunning for ' + sec(a.after.slam.stun) : '') + '.'],
    dive: ['Pounce', (a, v) => 'Leaps onto a distant enemy, by choice one in the rear ranks: ' + v.hit(a.mul) + ' damage to all where it lands' + (a.stun ? ', stunning for ' + sec(a.stun) : '') + (a.silence ? ', silencing for ' + sec(a.silence) : '') + (a.weak ? '; enemies around it deal ' + pc(a.weak[0]) + ' less damage for ' + sec(a.weak[1]) : '') + '.'],
    backstab: [a => (a.reset ? 'Execute' : 'Backstab'), (a, v) => 'A vicious strike for ' + v.hit(a.crit) + ' damage' + (a.flank ? ' - ' + v.hit(a.crit * a.flank) + ' if the victim is fighting someone else' : '') + (a.exec ? ' - doubled against enemies below ' + pc(a.exec) + ' health' : '') + (a.pack ? ', ' + pc(a.pack) + ' more for each other ally on the same enemy' : '') + (a.reset ? '. A kill readies it again at once' : '') + '.'],
    bladedance: ['Blade Dance', (a, v) => 'A storm of ' + a.hits + ' cuts, ' + v.hit(a.mul) + ' damage each, shared among the enemies around it, 3 at most on a lone enemy.'],
    palm: ['Stunning Blow', (a, v) => 'A blow for ' + v.hit(a.mul) + ' damage that stuns for ' + sec(a.stun) + ' and knocks back.'],
    warsong: ['War Song', a => 'Nearby allies ' + (a.haste ? 'attack ' + pc(a.haste - 1) + ' faster' : '') + (a.haste && a.might ? ' and ' : '') + (a.might ? 'deal ' + pc(a.might - 1) + ' more damage' : '') + ' for ' + sec(a.dur) + '.'],
    warcry: ['War Cry', a => 'Terrifies nearby enemies for ' + sec(a.fear) + '; allies deal ' + pc(a.might - 1) + ' more damage for ' + sec(a.dur) + '.'],
    bloodrage: ['Blood Rage', (a, v) => 'Spends ' + v.cost(a.cost) + ' health to attack ' + pc(a.haste - 1) + ' faster and deal ' + pc(a.might - 1) + ' more damage for ' + sec(a.dur) + '.'],
    breath: [a => (a.poison ? 'Venom Breath' : 'Breath'), (a, v) => 'Breathes a cone of ' + (a.poison ? 'venom' : 'flame') + ': ' + v.sp(a.dmg) + ' damage' + dots(a, v) + '.'],
    purify: ['Purge', (a, v) => 'Nearby allies shake off burns, poisons, slows, stuns, roots, silence, fear, marks and weakness, and are healed for ' + v.mend(a.amt) + '.'],
    bulwark: ['Bulwark', a => 'Every ally nearby takes ' + pc(a.cut) + ' less damage for ' + sec(a.dur) + '.'],
    mark: ['Mark for Death', a => 'The strongest enemy in reach takes ' + pc(a.vuln - 1) + ' more damage from every source for ' + sec(a.dur) + '.'],
    drain: [a => (a.self ? 'Feast' : 'Soul Drain'), (a, v) => 'Deals ' + v.sp(a.dmg) + ' damage to an enemy and ' + (a.self ? 'heals itself for ' : 'heals a hurt ally for ') + v.share(a.heal) + ' of it.'],
    net: ['Net', a => 'Throws a net over its target, rooting it for ' + sec(a.dur) + '.'],
    webshot: ['Web Shot', a => 'Spits ' + (a.n > 1 ? a.n + ' webs' : 'a web') + ': those caught are held fast for ' + sec(a.root) + ' and slowed ' + pc(a.slow[0]) + ' for ' + sec(a.slow[1]) + '.'],
    tongue: ['Tongue Lash', (a, v) => 'Drags a distant soldier out of the formation and into its jaws: ' + v.sp(a.dmg) + ' damage, stunned for 0.5s.'],
    hex: ['Hex', (a, v) => 'A curse for ' + v.sp(a.dmg) + ' damage' + (a.afflict ? ', with a ' + pc(a.afflict[1]) + ' chance of ' + G.AFFLICTIONS[a.afflict[0]].name + ' (' + G.AFFLICTIONS[a.afflict[0]].desc + ')' : '') + '.'],
    scream: ['Scream', a => 'Terrifies nearby enemies for ' + sec(a.fear) + (a.silence ? ' and silences them for ' + sec(a.silence) : '') + '.'],
    drown: ['Drowning Song', (a, v) => 'Drags the most dangerous enemy in reach under: ' + v.sp(a.dmg) + ' damage, stunned for ' + sec(a.dur) + '.'],
    vortex: ['Implosion', (a, v) => 'After a short warning, space folds: every enemy in a wide area is wrenched to its center for ' + v.sp(a.dmg) + ' damage.'],
    beam: ['Death Ray', (a, v) => 'Charges for ' + sec(a.delay) + ', then strikes every enemy along a line for ' + v.sp(a.dmg) + ' damage' + (a.burn ? ', burning for ' + v.raw(a.burn) : '') + (a.slow ? ', slowed ' + pc(a.slow[0]) + ' for ' + sec(a.slow[1]) : '') + (a.stun ? ', stunning for ' + sec(a.stun) : '') + (a.knock ? ', hurling them along it' : '') + (a.heal ? '; allies along it are healed for ' + v.mend(a.heal) : '') + '.'],
    callhelp: ['Call to Arms', a => 'Summons ' + a.n + ' reinforcements from beyond the field.'],
    prison: ['Bone Prison', a => 'Roots ' + a.n + ' soldiers for ' + sec(a.dur) + ' and silences them for ' + sec(a.dur * 0.6) + '.'],
    lobshot: ['Hurl Boulder', (a, v) => 'Hurls a boulder that crushes an area for ' + v.sp(a.dmg) + ' damage' + (a.stun ? ', stunning for ' + sec(a.stun) + ',' : '') + ' and scatters its victims.'],
    poultice: ['Poultice', (a, v) => 'Heals a hurt ally for ' + v.mend(a.amt) + ' over ' + sec(a.dur) + '.'],
    mire: ['Mire', (a, v) => 'Enemies in an area are slowed ' + pc(a.slow[0]) + ' for ' + sec(a.slow[1]) + dots(a, v) + '.'],
    curse: ['Hex', a => 'The hardest-hitting enemy in range deals ' + pc(a.weak) + ' less damage for ' + sec(a.dur) + '.'],
    enfeeble: ['Enfeeble', (a, v) => (a.dmg ? 'Enemies in an area take ' + v.sp(a.dmg) + ' damage and deal ' : 'Enemies in an area deal ') + pc(a.weak) + ' less damage for ' + sec(a.dur) + '.'],
    barrage: ['Barrage', (a, v) => 'Looses ' + a.n + ' shots ' + (a.line ? 'at different enemies' : 'over an area') + ', ' + v.hit(a.mul) + ' damage each' + dots(a, v) + '.'],
    spikes: ['Stone Spikes', (a, v) => 'After ' + sec(a.delay) + ', spikes burst up along a line: ' + v.sp(a.dmg) + ' damage and a ' + sec(a.stun) + ' stun.'],
    rally: ['Rally', a => 'Nearby allies shake off stuns, fear and slows.'],
    benediction: ['Benediction', (a, v) => 'Heals the most badly hurt ally in range for ' + v.share(a.heal, 1) + ' of their max health and cleanses them.'],
    thunderclap: ['Thunderclap', (a, v) => 'Thunder strikes an area: ' + v.sp(a.dmg) + ' damage and a ' + sec(a.stun) + ' stun.'],
    arrowstorm: ['Arrow Storm', (a, v) => a.n + ' waves of arrows fall on an area, ' + v.hit(a.mul) + ' damage each.'],
    sting: ['Sting', (a, v) => { const p = []; if (a.stun) p.push('stuns for ' + sec(a.stun)); if (a.burn) p.push('burns for ' + v.dot(a.burn)); if (a.poison) p.push('poisons for ' + v.dot(a.poison)); return 'A blow for ' + v.hit(a.mul) + ' damage' + (p.length ? ' that ' + p.join(' and ') : '') + '.'; }],
    eclipse: ['Eclipse', (a, v) => 'For ' + sec(a.dur) + ', every enemy is slowed ' + pc(a.slow) + ' and takes ' + v.sp(a.dmg) + ' damage each second.'],
    hearthfire: ['Hearthfire', (a, v) => 'Every ally is cleansed and mends ' + v.share(a.rate, 1) + ' health a second for ' + sec(a.dur) + '.'],
    moonlight: ['Moonlight', (a, v) => 'Heals nearby allies for ' + v.mend(a.amt) + '; they attack ' + pc(a.haste - 1) + ' faster for ' + sec(a.dur) + '.'],
    gale: ['Gale', (a, v) => 'Dashes ' + a.n + ' times among the enemies around it, ' + v.hit(a.mul) + ' damage each, never twice running at one.'],
  };
  // the stat an ability's numbers grow with, as soldier cards name it: attack damage (u.dmg: weapon abilities) or spell
  // power (u.ap: spells and heals). Abilities that deal no damage and heal no one have neither.
  G.ABIL_USES = {};
  ['volley', 'aimed', 'silence', 'slam', 'charge', 'dive', 'backstab', 'bladedance', 'palm', 'barrage', 'arrowstorm', 'sting', 'gale'].forEach(function (k) { G.ABIL_USES[k] = 'attack damage'; });
  ['nova', 'consecrate', 'heal', 'healpulse', 'chainheal', 'divine', 'fireball', 'frost', 'chain', 'roots', 'acid', 'meteor', 'firerain', 'purify', 'drain',
    'breath', 'tongue', 'hex', 'vortex', 'beam', 'lobshot', 'drown', 'missiles', 'poultice', 'mire', 'spikes', 'benediction', 'thunderclap', 'eclipse', 'hearthfire', 'moonlight', 'bloom'].forEach(function (k) { G.ABIL_USES[k] = 'spell power'; });
  // u: whose it is, sim: the field it stands on. A name of its own may bring words of its own (a.text), with its numbers
  // left open: {hit} {dmg} {heal} {dots}
  G.abilInfo = function (a, u, sim) {
    const e = G.ABIL_INFO[a.id];
    if (!e) return { name: a.id, text: '' };
    const v = G.abilNums(u || { def: { dmg: 0 }, team: 1 }, sim);
    let text = '';
    if (a.text) text = a.text.replace(/\{(\w+)\}/g, (m, k) => k === 'hit' ? v.hit(a.mul || a.crit) : k === 'dmg' ? v.sp(a.dmg) : k === 'heal' ? v.mend(a.amt) : k === 'dots' ? dots(a, v) : m);
    else try { text = e[1](a, v); } catch (err) { text = ''; }
    return { name: a.name || (typeof e[0] === 'function' ? e[0](a) : e[0]), text: text, cd: a.cd, uses: G.ABIL_USES[a.id] || '' };
  };
})(typeof window !== 'undefined' ? window : globalThis);
