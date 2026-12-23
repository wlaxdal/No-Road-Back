// NO ROAD BACK - boot, scaling and the frame loop.
(function () {
  'use strict';
  const G = window.G, CFG = G.CFG;
  const stage = document.getElementById('stage'), cv = document.getElementById('cv');
  const qs = new URLSearchParams(location.search);

  const game = new G.Game();
  const R = new G.Renderer(cv, game, qs.get('ground') === 'one' ? null : document.getElementById('cvg'));      // &ground=one: the ground on the field's own canvas, as it was
  G.Audio.loadPref();
  R.onFx = function (e) { G.Audio.fx(e); };
  const ui = new G.UI(game, R);

  // fit the 1280x720 stage (sidebar | field | sidebar) into the window, letterboxed, and match the canvas resolution to it
  // On a wide screen (most phones held sideways) the stage grows sideways to fill it, and the room goes to the sidebars.
  // Every screen is laid out as a phone is: panels, menus, tooltips and what a stop lays over the field are drawn larger
  // than the stage around them (--z and friends, at least BIG), and larger still on a small screen, so they can be read
  // and tapped. The sidebars keep the big screen's layout, with the whole squad and backpack in view at once. The phone
  // build (dist/no-road-back-phone.html, or ?phone=1 here) only adds the touch controls, whatever the pointer.
  const PHONE = !!window.NRB_PHONE || qs.get('phone') === '1';
  // The field is drawn at up to twice its size for sharp screens. A phone has the pixels but not always the strength:
  // there it starts lower, and comes down a step whenever frames are being missed (see frame()).
  const TOUCH = PHONE || (window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
  let qCap = TOUCH ? 1.5 : 2, slowN = 0, slowT = 0, slowRuns = 0;
  let fitW = 0, fitH = 0;
  const safe = document.getElementById('safe'), rotate = document.getElementById('rotate');
  function fit() {
    fitW = window.innerWidth; fitH = window.innerHeight;
    ui.cvRect = null;                                        // the field has moved in the window: measure it afresh when next needed
    let il = 0, ir = 0;                                      // a notch or rounded corner: keep clear of it, and as far clear on the other side, so both edges are straight
    if (safe) { const cs = getComputedStyle(safe); il = ir = Math.max(parseFloat(cs.paddingLeft) || 0, parseFloat(cs.paddingRight) || 0); }
    const w = Math.max(200, fitW - il - ir), h = fitH;
    const s = Math.min(w / CFG.STAGE_W, h / CFG.H) || 1;
    // a phone is longer than any monitor, and a browser's bars make its window longer still: there the stage follows it all the way
    const W = Math.round(Math.max(CFG.STAGE_W, Math.min(TOUCH ? 2600 : CFG.STAGE_MAX, w / s)) / 2) * 2;
    const side = (W - CFG.W) / 2, sideMax = (CFG.STAGE_MAX - CFG.W) / 2;
    const BIG = 1.4;
    const z = Math.max(BIG, s < 0.8 ? Math.min(1.45, 0.8 / s) : 1);        // panels, menus, tooltips
    const zs = Math.max(1, side / sideMax);                  // sidebars: the big screen's layout, which past its full width only grows
    const zo = Math.min(z, 1.3);                             // panels over the field only
    const zf = Math.max(BIG, TOUCH && s < 0.8 ? Math.min(1.55, 0.8 / s) : 1);      // what a stop lays over the field, and a soldier's card
    G.stageW = W; G.uiZoom = z; G.sideZoom = zs; G.fieldZoom = zf; G.touch = TOUCH;
    const st = stage.style;
    st.width = W + 'px';
    st.setProperty('--sw', side + 'px'); st.setProperty('--z', z.toFixed(3)); st.setProperty('--zs', zs.toFixed(3)); st.setProperty('--zo', zo.toFixed(3)); st.setProperty('--zf', zf.toFixed(3));
    st.transform = 'translate(calc(-50% + ' + ((il - ir) / 2).toFixed(1) + 'px), -50%) scale(' + s + ')';
    document.body.classList.toggle('touch', TOUCH); document.body.classList.toggle('phone', PHONE);
    document.body.classList.toggle('big', zf > 1.01);
    document.body.classList.toggle('compact', z > 1.01);
    if (rotate) rotate.classList.toggle('hidden', !(fitH > fitW * 1.15 && fitW < 700));
    const q = Math.max(1, Math.min(qCap, Math.round(s * (window.devicePixelRatio || 1) * 4) / 4));
    if (q !== R.q || !R.ready) { R.setQuality(q); R.ready = true; }
  }
  window.addEventListener('resize', fit);
  window.addEventListener('orientationchange', fit);
  fit();

  // ---- optional test switches: ?auto=1 (autopilot) &skill=0..2 &speed=N &seed=N &wb=id &figs=live (every figure painted whole each frame, as before their parts were kept as pictures)
  // &trees=live (every tree and boulder painted each frame, likewise)
  G.figBake = qs.get('figs') !== 'live';
  if (qs.get('trees') === 'live') G.Scene.kept(false);
  if (qs.get('seed')) ui.seed = +qs.get('seed') || 0;
  // a march begun with any test switch (or in the dev build) is marked unranked: no leaderboard takes it (user, 2026-12-21)
  const TEST = ['seed', 'biome', 'auto', 'speed', 'wb', 'skill'].some(function (k) { return qs.get(k) !== null; });
  { const nr = game.newRun.bind(game); game.newRun = function (seed, wb, keep) { nr(seed, wb, keep); if (TEST || G.DEV) game.run.unranked = true; }; }
  if (qs.get('speed')) { ui.maxSpeed = Math.max(3, Math.min(12, +qs.get('speed') || 3)); ui.speed = Math.min(ui.maxSpeed, +qs.get('speed') || 1); }
  if (qs.get('biome')) {                                   // &biome=0..13: start the run in that land (7-13: the other land of each pair)
    const sr = ui.startRun.bind(ui);
    ui.startRun = function (c) { sr(c); const bq = +qs.get('biome') || 0, bn = G.BIOMES.length; game.run.biome = bq % bn; game.run.lands[bq % bn] = bq >= bn ? 1 : 0; if (game.leg) game.leg.biome = game.biome; R.biomeCard(game.biome); };
  }
  let bot = null, botRun = null, botT = 0, poiT = 0;
  if (qs.get('auto')) {
    ui.auto = true;
    if (!ui.seed) ui.seed = (Date.now() & 0x7fffffff) || 1;
    ui.startRun(G.Game.rollCompanies(ui.seed)[(+qs.get('wb') || 0) % 3]);
  }

  // ---- &report=1: how the game really runs on this device. Every few seconds of play it sums up the frames just shown (how
  // long each took to come, and how much of that was this script) with what was on the field, sends the line to the dev
  // server it was loaded from (server.js keeps them in lab/phone-perf.jsonl; nothing leaves the network) and keeps it for
  // the "Copy" button of the small readout in the corner, for when the game was opened from a file instead.
  let REP = null;
  if (qs.get('report')) {
    REP = { f: [], s: 0, d: 0, t: 0, rows: [], sent: 0, id: Math.random().toString(36).slice(2, 8) };
    let gpu = ''; try { const gl = document.createElement('canvas').getContext('webgl'), x = gl && gl.getExtension('WEBGL_debug_renderer_info'); gpu = x ? String(gl.getParameter(x.UNMASKED_RENDERER_WEBGL)) : ''; } catch (e) { }
    REP.dev = { id: REP.id, kind: 'device', ua: navigator.userAgent, gpu: gpu, dpr: window.devicePixelRatio, screen: screen.width + 'x' + screen.height, win: window.innerWidth + 'x' + window.innerHeight, cores: navigator.hardwareConcurrency || 0, mem: navigator.deviceMemory || 0, touch: TOUCH, query: location.search };
    const box = document.createElement('div');
    box.style.cssText = 'position:fixed;left:6px;bottom:6px;z-index:99999;font:600 11px/1.3 monospace;color:#dfe;background:rgba(0,0,0,.62);padding:4px 7px;border:1px solid rgba(255,255,255,.25);pointer-events:auto';
    box.textContent = 'speed report: waiting for play'; document.body.appendChild(box);
    box.addEventListener('click', function () { const txt = JSON.stringify(REP.dev) + '\n' + REP.rows.map(function (r) { return JSON.stringify(r); }).join('\n'); const done = function () { box.textContent = 'copied ' + REP.rows.length + ' lines'; }; if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(done, function () { box.textContent = 'could not copy'; }); else box.textContent = 'could not copy'; });
    const send = function (o) { try { if (location.protocol.indexOf('http') === 0) fetch('/perf', { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify(o), keepalive: true }).then(function (r) { if (r.ok) REP.sent++; }, function () { }); } catch (e) { } };
    send(REP.dev);
    REP.add = function (raw, simMs, drawMs) {
      if (document.hidden || ui.paused || ui.modalOpen || !game.run || (game.state !== 'march' && game.state !== 'poi')) { REP.f.length = 0; REP.s = 0; REP.d = 0; REP.t = 0; return; }
      REP.f.push(raw); REP.s += simMs; REP.d += drawMs; REP.t += raw;
      if (REP.t < 6000) return;
      const f = REP.f.slice().sort(function (a, b) { return a - b; }), n = f.length, at = function (q) { return +f[Math.min(n - 1, Math.floor(n * q))].toFixed(1); };
      let o20 = 0, o34 = 0, mine = 0, foes = 0; for (const v of f) { if (v > 20) o20++; if (v > 34) o34++; }
      if (game.sim) for (const u of game.sim.units) if (!u.dead) { if (u.team === 0) mine++; else foes++; }
      const row = { id: REP.id, n: n, avg: +(REP.t / n).toFixed(2), p50: at(0.5), p95: at(0.95), max: at(1), over20: Math.round(o20 / n * 100), over34: Math.round(o34 / n * 100), sim: +(REP.s / n).toFixed(2), draw: +(REP.d / n).toFixed(2),
        state: game.state, fight: !!(game.sim && game.sim.combat), mine: mine, foes: foes, parts: R.parts.length, q: R.q, lay: R.lay || '', land: game.biome ? game.biome.id : '', road: game.run.legsDone + 1, speed: ui.speed, cv: cv.width + 'x' + cv.height };
      REP.rows.push(row); if (REP.rows.length > 600) REP.rows.shift();
      send(row);
      box.textContent = row.avg + ' ms a frame (95%: ' + row.p95 + ')  ' + (row.fight ? 'fight ' + mine + 'v' + foes : row.state) + '  q' + row.q + '  lines ' + REP.rows.length + (REP.sent ? ', sent ' + REP.sent : '') + '  [tap to copy]';
      REP.f.length = 0; REP.s = 0; REP.d = 0; REP.t = 0;
    };
  }

  const STEP = 1 / 60;
  let last = performance.now(), acc = 0;
  const perf = { sim: 0, draw: 0, n: 0, lastSim: 0, lastDraw: 0 };

  // advance the world by dt real seconds
  function advance(dt) {
    if (game.state === 'march' && !ui.paused && !ui.halt && !ui.grip && R.hold) acc = 0;      // the lord's entrance: the fight holds its breath
    else if (game.state === 'march' && !ui.paused && !ui.halt && !ui.grip) {
      acc += dt * ui.speed;
      let n = 0;
      const maxN = Math.max(4, Math.ceil(ui.speed * 6) + 1);      // enough steps to keep full pace down to 10 frames a second
      while (acc >= STEP && n < maxN) {
        game.update(STEP); acc -= STEP; n++;
        if (game.state !== 'march') { acc = 0; break; }
      }
      if (acc > STEP * 3) acc = 0;                 // the machine cannot keep up: drop time rather than spiral
    } else if (game.sim && game.state === 'poi') game.settle(Math.min(dt, 0.034));   // (a late frame makes nobody leap) at a stop the ranks re-form as posts are edited; on the road nobody takes a step while the march is held or paused
    if (ui.auto && game.run) {
      if (!bot || botRun !== game.run) { bot = new G.Bot(game, { skill: qs.get('skill') === null ? 1 : +qs.get('skill') }); botRun = game.run; }
      if (game.state === 'march') { botT += dt; if (botT > 0.25) { botT = 0; bot.tick(); } }
      else if (game.state === 'poi' && !ui.modalOpen && !ui.form) { poiT += dt; if (poiT > 0.7) { poiT = 0; bot.handlePoi(); } }
    }
  }
  function report(e) { if (!report.n) report.n = 0; if (report.n++ < 3) console.error(e); }      // (an error reporter for the online game will hook in here)
  function frame(now) {
    let dt = (now - last) / 1000;
    const raw = dt;
    last = now;
    if (dt > 0.1) dt = 0.1;
    if (dt < 0) dt = 0;
    if (window.innerWidth !== fitW || window.innerHeight !== fitH) fit();   // some mobile browsers resize without telling anyone
    // frames arriving late for a second and a half, twice running: draw the field a step coarser
    if (TOUCH && qCap > 1 && game.run && raw > 0 && raw < 0.25 && !document.hidden) {
      slowT += raw; slowN++;
      if (slowN >= 90) {
        slowRuns = slowT / slowN > 0.0215 ? slowRuns + 1 : 0; slowT = 0; slowN = 0;
        if (slowRuns >= 2) { slowRuns = 0; qCap = Math.max(1, Math.min(qCap, R.q) - 0.25); fit(); }
      }
    }
    const t0 = performance.now();
    // the player's zoom answers while the game is held, too (nothing else of the view moves then)
    if (game.run && game.state === 'march' && (ui.paused || ui.halt || ui.grip) && game.sim && game.sim.zoomUserT > 0) game.sim.updateCam(dt);
    try { advance(dt); } catch (e) { report(e); }      // one bad step must never stop the game: it is let go, and the next one taken
    const t1 = performance.now();
    R.consumeFx();
    R.acc = game.state === 'march' && !ui.paused && !ui.halt && !ui.grip ? Math.min(acc, STEP) : 0;   // time the world still owes the screen: the ground glides on by that much
    // one picture that cannot be drawn must never stop the game: the frame is given up, the canvas set right, and the
    // next one drawn (a colour no canvas could read froze the Glass Garden: user, 2026-12-19)
    try { R.draw((ui.paused || ui.halt || ui.grip) && game.state === 'march' ? 0 : dt); }
    catch (e) { report(e); R.hold = false; const c = R.ctx; if (c) { if (c.reset) c.reset(); else { for (let i = 0; i < 40; i++) c.restore(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; } } }
    try { ui.update(dt); } catch (e) { report(e); }
    const t2 = performance.now();
    perf.sim += t1 - t0; perf.draw += t2 - t1; perf.n++;
    if (REP && raw > 0) REP.add(raw * 1000, t1 - t0, t2 - t1);
    if (perf.n >= 60) { perf.lastSim = perf.sim / perf.n; perf.lastDraw = perf.draw / perf.n; perf.sim = 0; perf.draw = 0; perf.n = 0; }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  // debug: run the game forward synchronously (used for automated playtests where animation frames are throttled)
  function fast(secs, stopAt) {
    const n = Math.round(secs * 60), sp = ui.speed;
    ui.speed = 1;
    let i = 0;
    for (; i < n; i++) {
      if (stopAt && stopAt(game)) break;
      if (game.state === 'over' || game.state === 'menu') break;
      advance(STEP);
      if (i >= n - 24) { R.consumeFx(); R.draw(STEP); } else if (game.sim) game.sim.fx.length = 0;
    }
    ui.speed = sp;
    R.acc = 0;
    R.consumeFx(); R.draw(STEP); ui.update(STEP);
    last = performance.now();
    return i / 60;
  }

  // leaving the tab mid-battle should not cost the player a fight
  // closing or reloading on the road ends the march (only stops are saved), so the browser asks first
  window.addEventListener('beforeunload', function (e) { if (game.run && (game.state === 'march' || game.fallAsk) && !game.noSave && !ui.auto) { e.preventDefault(); e.returnValue = ''; } });
  document.addEventListener('visibilitychange', function () { if (document.hidden && game.state === 'march' && !ui.auto) ui.paused = true; last = performance.now(); });

  window.EM = { game: game, ui: ui, R: R, perf: perf, fast: fast, advance: advance, rep: REP };
  // all here and laid out: the loading screen goes
  document.body.classList.add('ready');
  { const b = document.getElementById('boot'); if (b) b.remove(); }
})();
