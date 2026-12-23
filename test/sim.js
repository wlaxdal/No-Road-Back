// Headless balance harness: plays full runs with the heuristic bot and reports how far / how long they last.
// usage: node test/sim.js --runs 12 --seed 1 --skill 1 [--wb 0|1|2] [--legs] [--trace] [--costs] [--retry]
'use strict';
(function main() {
const path = require('path');
globalThis.G = {};
['util', 'data_units', 'data_enemies', 'data_items', 'sim', 'abilities', 'world', 'poi', 'events', 'bot'].forEach(f => require(path.join(__dirname, '..', 'js', f + '.js')));
const G = globalThis.G;

function arg(name, def) { const i = process.argv.indexOf('--' + name); return i >= 0 ? (process.argv[i + 1] === undefined || process.argv[i + 1].startsWith('--') ? true : process.argv[i + 1]) : def; }
const RUNS = +arg('runs', 8), SEED = +arg('seed', 1), SKILL = +arg('skill', 1), WB = arg('wb', null), TRACE = !!arg('trace', false), LEGS = !!arg('legs', false);
const POI_SECONDS = 32, ROAD_SECONDS = 10;     // assumed human decision time per stop
// --set KEY=VAL,KEY=VAL overrides numbers in G.BAL for this batch (tuning experiments)
const SET = arg('set', '');
// --ban id,id (or --ban tierN) takes soldiers out of every roster for this batch (to weigh what a unit is worth)
const BAN = arg('ban', '');
const LANDS = arg('lands', null);
// --retry: the bot takes each land's retry when its squad falls (as a player may: poi.js retry), from the last stop it reached
// (--retry start: from where the land began); without it, a fall ends the run
const RETRY = arg('retry', false);
if (typeof BAN === 'string' && BAN) { const b = BAN.split(','); G.RECRUITABLE = G.RECRUITABLE.filter(id => b.indexOf(id) < 0 && b.indexOf('tier' + G.UNITS[id].tier) < 0); }
if (typeof SET === 'string' && SET) for (const kv of SET.split(',')) { const p = kv.split('='); if (!(p[0] in G.BAL)) throw new Error('unknown balance key ' + p[0]); G.BAL[p[0]] = +p[1]; }

if (arg('costs', false)) {
  console.log('--- enemy threat costs');
  for (const b of G.BIOMES) console.log(b.name + ': ' + b.enemies.concat([b.boss]).map(id => id + '=' + G.ENEMIES[id].cost).join('  '));
  console.log('--- player unit power per 100 gold');
  const rows = G.RECRUITABLE.map(id => { const d = G.UNITS[id]; const p = G.powerOf(d) * 0.128; return { id, tier: d.tier, cost: d.cost, power: +p.toFixed(1), per100: +(p / d.cost * 100).toFixed(1) }; });
  console.table(rows);
  process.exit(0);
}

function playRun(seed, skill, wbId) {
  const game = new G.Game();
  game.noSave = true;
  const wb = G.Game.rollCompanies(seed)[(wbId ? +wbId || 0 : seed) % 3];
  let legInfo = null;
  const upow = u => G.powerOf(u.def) * 0.128 * (1 + 0.2 * (u.level - 1)) * Math.sqrt(1 - u.scar);
  game.on('leg', leg => {
    if (leg.skirmish) return;
    const k = Math.sqrt(leg.hpMul * leg.dmgMul);
    let wmax = 0, wtot = 0, cnt = 0;
    for (const w of leg.waves) { let p = 0; for (const g of w.groups) for (const sp of g.units) { p += G.ENEMIES[sp.type].cost * (sp.champ ? G.BAL.CHAMP_COST : 1) * (sp.boss ? G.BAL.BOSS_SHARE * (G.ENEMIES[sp.type].bm || 1) * G.BAL.budget(leg.n) / G.ENEMIES[sp.type].cost : 1) * k; cnt++; } wtot += p; if (p > wmax) wmax = p; }
    let pw = 0; for (const u of game.run.roster) pw += upow(u);
    legInfo = { pw, wmax, wtot, cnt, danger: leg.road.danger };
  });
  const bossLog = [];
  let curBoss = null;
  game.on('boss', u => { curBoss = { leg: game.leg.n, t0: game.run.time, hp: u.maxHp, dmg: u.dmg, pw: legInfo.pw, downs0: game.run.downs || 0, lost0: game.run.lost, unit: u, win: false, dur: 0 }; bossLog.push(curBoss); });
  let retries = 0;
  if (RETRY) game.on('fall', () => {
    if (curBoss) { curBoss.dur = game.run.time - curBoss.t0; curBoss.downs = (game.run.downs || 0) - curBoss.downs0; curBoss.lost = game.run.lost - curBoss.lost0; curBoss.unit = null; curBoss = null; }      // a lost fight with a lord, closed before the march goes back
    retries++; game.retry(RETRY === 'start' ? 0 : undefined);
  });
  game.newRun(seed, wb);
  if (LANDS !== null) game.run.lands = game.run.lands.map(() => +LANDS ? 1 : 0);      // --lands 0|1: walk only the first (or only the other) land of each pair
  game.sim.fxOn = false;
  const bot = new G.Bot(game, { skill });
  const dt = 1 / 60, maxSteps = 60 * 60 * 60 * 5;
  let steps = 0, lastLeg = 0, legStart = 0, lostAt = 0;
  // how much of each stage is fighting, and how many real lulls (4s or more with no enemy on the field) it leaves
  let fightT = 0, lullT = 0, lulls = 0, march0 = 0;
  const legs = [];
  const t0 = Date.now();
  while (game.state !== 'over' && steps < maxSteps) {
    if (game.state === 'march') {
      game.update(dt); steps++;
      if (!game.leg.skirmish && game.state === 'march') {
        if (game.sim.combat) { fightT += dt; if (lullT >= 4) lulls++; lullT = 0; } else lullT += dt;
        if (game.sim.vel > 1) march0 += dt;
      }
      if (curBoss && (curBoss.unit.dead || game.state === 'over')) { curBoss.win = curBoss.unit.dead && game.state !== 'over'; curBoss.dur = game.run.time - curBoss.t0; curBoss.downs = (game.run.downs || 0) - curBoss.downs0; curBoss.lost = game.run.lost - curBoss.lost0; curBoss.unit = null; curBoss = null; }
      if (steps % 15 === 0) bot.tick();
      if (game.run.legsDone !== lastLeg) {
        const run = game.run, ro = run.roster;
        let lv = 0, sc = 0, val = 0;
        for (const u of ro) { lv += u.level; sc += u.scar; val += (u.def.cost || 0); }
        legs.push({ leg: lastLeg, pw: legInfo.pw, wmax: legInfo.wmax, wtot: legInfo.wtot, cnt: legInfo.cnt, secs: run.time - legStart, fight: fightT, lulls: lulls + (lullT >= 4 ? 1 : 0), moving: march0, size: ro.length, cap: game.cap, lvl: ro.length ? lv / ro.length : 0, scar: ro.length ? sc / ro.length : 0, val, gold: run.gold, lost: run.lost - lostAt, relics: run.relics.length });
        lastLeg = run.legsDone; legStart = run.time; lostAt = run.lost; fightT = 0; lullT = 0; lulls = 0; march0 = 0;
        if (TRACE) { const l = legs[legs.length - 1]; console.log(`  leg ${l.leg} ${l.secs.toFixed(0)}s size ${l.size}/${l.cap} lvl ${l.lvl.toFixed(1)} scar ${(l.scar * 100).toFixed(0)}% value ${l.val} gold ${l.gold} lost ${l.lost} relics ${l.relics} :: ${ro.map(u => u.def.id).join(',')}`); }
      }
    } else if (game.state === 'poi') bot.handlePoi();
    else break;
  }
  const s = game.summary || { legs: game.run.legsDone, leagues: game.leagues, time: game.run.time, kills: game.run.kills, lost: game.run.lost, bosses: game.run.bosses, gold: game.run.goldEarned };
  s.timeout = game.state !== 'over';
  s.wall = (Date.now() - t0) / 1000;
  s.simMin = s.time / 60;
  s.realMin = (s.time + bot.pois * POI_SECONDS + s.legs * ROAD_SECONDS) / 60;
  s.wb = wb.id; s.seed = seed; s.legLog = legs; s.final = game.run.roster.length; s.deathInfo = legInfo; s.bossLog = bossLog; s.downs = game.run.downs || 0; s.items = game.run.itemsUsed || 0; s.used = bot.used; s.retries = retries;
  return s;
}

const PAR = +arg('par', 1), JSON_OUT = !!arg('json', false), QUIET = !!arg('quiet', false);
function finish(results) {
  results.sort((a, b) => a.seed - b.seed);
  if (!QUIET) for (const s of results) console.log(`seed ${String(s.seed).padStart(6)} ${s.wb.padEnd(9)} legs ${String(s.legs).padStart(3)}  leagues ${String(s.leagues).padStart(6)}  sim ${s.simMin.toFixed(1).padStart(5)}m  real~${s.realMin.toFixed(0).padStart(3)}m  kills ${String(s.kills).padStart(5)}  lost ${String(s.lost).padStart(3)}  downs ${String(s.downs).padStart(3)}  bosses ${s.bosses}  gold ${String(s.gold).padStart(6)}  wall ${s.wall.toFixed(1)}s${s.timeout ? '  TIMEOUT' : ''}`);
  report(results);
}
if (PAR > 1 && !JSON_OUT) {
  const cp = require('child_process');
  const per = Math.ceil(RUNS / PAR);
  let done = 0; const all = [];
  for (let k = 0; k < PAR; k++) {
    const args = [__filename, '--json', '--runs', String(Math.min(per, RUNS - k * per)), '--seed', String(SEED + k * per * 7919), '--skill', String(SKILL)];
    if (WB) args.push('--wb', WB);
    if (typeof SET === 'string' && SET) args.push('--set', SET);
    if (typeof BAN === 'string' && BAN) args.push('--ban', BAN);
    if (LANDS !== null) args.push('--lands', String(LANDS));
    if (RETRY) args.push('--retry'); if (RETRY === 'start') args.push('start');
    if (RUNS - k * per <= 0) { done++; continue; }
    const ch = cp.spawn(process.execPath, args, { stdio: ['ignore', 'pipe', 'inherit'] });
    let buf = '';
    ch.stdout.on('data', d => { buf += d; });
    ch.on('close', () => { try { for (const r of JSON.parse(buf)) all.push(r); } catch (e) { console.error('child parse error', e.message, buf.slice(0, 300)); } if (++done === PAR) finish(all); });
  }
  return;
}
const results = [];
for (let i = 0; i < RUNS; i++) {
  const seed = SEED + i * 7919;
  if (TRACE) console.log('run seed ' + seed);
  const s = playRun(seed, SKILL, WB);
  results.push(s);
}
if (JSON_OUT) { for (const r of results) for (const b of r.bossLog) delete b.unit; process.stdout.write(JSON.stringify(results)); return; }
finish(results);
function report(results) {
function stat(a) { const s = a.slice().sort((x, y) => x - y); const m = s.reduce((x, y) => x + y, 0) / s.length; return { mean: m, med: s[Math.floor(s.length / 2)], min: s[0], max: s[s.length - 1] }; }
const L = stat(results.map(r => r.legs)), T = stat(results.map(r => r.realMin)), S = stat(results.map(r => r.simMin));
console.log(`\nskill ${SKILL}  runs ${RUNS}`);
console.log(`legs   mean ${L.mean.toFixed(1)}  median ${L.med}  min ${L.min}  max ${L.max}`);
if (RETRY) { const R = stat(results.map(r => r.retries || 0)); console.log(`retry  mean ${R.mean.toFixed(1)} used per run  (${results.filter(r => r.retries).length} of ${results.length} runs used one)`); }
const TO = results.filter(r => r.timeout).length; if (TO) console.log('TIMEOUTS ' + TO + ' (runs that hit the step limit without ending)');
{ const it = stat(results.map(r => r.items)); const tot = {}; for (const r of results) for (const k in (r.used || {})) tot[k] = (tot[k] || 0) + r.used[k]; console.log(`items  mean ${it.mean.toFixed(1)} used per run   ${Object.keys(tot).sort((a, b) => tot[b] - tot[a]).map(k => k + ' ' + tot[k]).join(', ')}`); }
console.log(`real~  mean ${T.mean.toFixed(0)}m  median ${T.med.toFixed(0)}m  min ${T.min.toFixed(0)}m  max ${T.max.toFixed(0)}m   (sim mean ${S.mean.toFixed(0)}m)`);
{
  const by = {};
  for (const r of results) for (const b of r.bossLog) (by[b.leg] || (by[b.leg] = [])).push(b);
  for (const k of Object.keys(by).sort((a, b) => a - b)) {
    const a = by[k], av = f => a.reduce((x, y) => x + f(y), 0) / a.length;
    console.log(`boss@leg ${String(k).padStart(2)} n=${String(a.length).padStart(2)}  win ${(av(b => b.win ? 1 : 0) * 100).toFixed(0).padStart(3)}%  hp ${av(b => b.hp).toFixed(0).padStart(5)}  dmg ${av(b => b.dmg).toFixed(1).padStart(5)}  squadP ${av(b => b.pw).toFixed(0).padStart(4)}  dur ${av(b => b.dur).toFixed(0).padStart(3)}s  downs ${av(b => b.downs || 0).toFixed(1)}  deaths ${av(b => b.lost || 0).toFixed(1)}`);
  }
}
if (LEGS) {
  console.log('\nper-leg averages across runs that reached the leg');
  const maxLeg = Math.max.apply(null, results.map(r => r.legLog.length));
  for (let l = 0; l < maxLeg; l++) {
    const rows = results.map(r => r.legLog[l]).filter(Boolean);
    const avg = k => rows.reduce((a, b) => a + b[k], 0) / rows.length;
    console.log(`leg ${String(l).padStart(2)} n=${String(rows.length).padStart(2)}  ${avg('secs').toFixed(0).padStart(4)}s fight ${(avg('fight') / avg('secs') * 100).toFixed(0).padStart(2)}% lulls ${avg('lulls').toFixed(1)}  P ${avg('pw').toFixed(0).padStart(4)}  wave ${avg('wmax').toFixed(0).padStart(4)} (${(avg('wmax') / avg('pw')).toFixed(2)})  legTot ${avg('wtot').toFixed(0).padStart(5)}  foes ${avg('cnt').toFixed(0).padStart(3)}  size ${avg('size').toFixed(1).padStart(4)}/${avg('cap').toFixed(0)}  lvl ${avg('lvl').toFixed(1)}  scar ${(avg('scar') * 100).toFixed(0).padStart(2)}%  value ${avg('val').toFixed(0).padStart(5)}  gold ${avg('gold').toFixed(0).padStart(4)}  lost/leg ${avg('lost').toFixed(1)}  relics ${avg('relics').toFixed(1)}`);
  }
}
}
})();
