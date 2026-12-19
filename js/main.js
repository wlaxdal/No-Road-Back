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
    advance(dt);
    const t1 = performance.now();
    R.consumeFx();
    R.acc = game.state === 'march' && !ui.paused && !ui.halt && !ui.grip ? Math.min(acc, STEP) : 0;   // time the world still owes the screen: the ground glides on by that much
    R.draw((ui.paused || ui.halt || ui.grip) && game.state === 'march' ? 0 : dt);
    ui.update(dt);
    const t2 = performance.now();
    perf.sim += t1 - t0; perf.draw += t2 - t1; perf.n++;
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
  document.addEventListener('visibilitychange', function () { if (document.hidden && game.state === 'march' && !ui.auto) ui.paused = true; last = performance.now(); });

  window.EM = { game: game, ui: ui, R: R, perf: perf, fast: fast, advance: advance };
})();
