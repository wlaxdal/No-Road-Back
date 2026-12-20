// NO ROAD BACK - audio: every sound is synthesised with WebAudio (no asset files needed; a recorded file can stand in for any one).
(function (root) {
  'use strict';
  const G = root.G;

  // Every sound is a recipe in SOUNDS. A recipe is played through one "voice": its own gain and stereo position, feeding
  // one of three buses (effects, ambience, music), which feed the master volume and then a limiter.
  //   pv   - how far the pitch may drift from one playing to the next (0 for tunes, which must stay in key)
  //   max  - how many of this sound may be heard at once; more than that and the new one is dropped
  //   flat - not placed left or right in the field (interface sounds, fanfares)
  // To use a recorded file for a sound in place of its recipe: G.Audio.useFile('hit', 'audio/hit.ogg').
  // how loud each bus is at a given slider setting: music and ambience sit well under the effects (all three at full is
  // the mix the game is set for; before 2026-12-17 these were twice as loud; ambience came down again, from 0.3, on 2026-12-18)
  const BASE = { music: 0.275, amb: 0.18 };
  const PREF_V = 2;      // the volumes kept in storage are for these levels (unmarked: for the old ones, twice as loud)
  const SOUNDS = {
// ---- arriving at a place on the road: a few notes that say what kind of place it is
    s_recruit: { label: 'Arrive: muster post', grp: 'Sites: arrival', pv: 0, max: 1, flat: 1, fn: function (A) { for (let i = 0; i < 4; i++) A.noise(0.03, 0.1, 2400, 'bandpass', i * 0.07, 1.5); A.tone(294, 0.22, 'sawtooth', 0.06, 296, 0.3); A.tone(392, 0.5, 'sawtooth', 0.06, 394, 0.5); A.tone(196, 0.6, 'triangle', 0.08, 0, 0.5); } },
    s_merchant: { label: 'Arrive: merchant', grp: 'Sites: arrival', pv: 0, max: 1, flat: 1, fn: function (A) { for (let i = 0; i < 3; i++) A.metal(3000 + i * 400, 0.08, 0.03, i * 0.07); [523, 659, 784, 1047].forEach(function (f, i) { A.tone(f, 0.22, 'triangle', 0.08, 0, 0.22 + i * 0.09); }); } },
    s_healer: { label: 'Arrive: Holy Shrine', grp: 'Sites: arrival', pv: 0, max: 1, flat: 1, fn: function (A) { A.metal(523, 1.2, 0.07, 0, 1); A.metal(784, 1.2, 0.06, 0.25, 1); A.tone(262, 0.9, 'sine', 0.06, 0, 0.1); } },
    s_camp: { label: 'Arrive: camp', grp: 'Sites: arrival', pv: 0, max: 1, flat: 1, fn: function (A) { A.sweep(0.5, 0.08, 300, 1500, 'bandpass', 0, 0.8); for (let i = 0; i < 4; i++) A.noise(0.02, 0.06, 3500 + Math.random() * 2000, 'highpass', 0.1 + i * 0.09); [196, 247, 294].forEach(function (f, i) { A.tone(f, 0.6, 'triangle', 0.09, 0, 0.2 + i * 0.16); }); } },
    s_apothecary: { label: 'Arrive: apothecary', grp: 'Sites: arrival', pv: 0, max: 1, flat: 1, fn: function (A) { for (let i = 0; i < 4; i++) { const f = 350 + Math.random() * 400; A.tone(f, 0.05, 'sine', 0.07, f * 1.8, i * 0.07); } [880, 1047, 1319].forEach(function (f, i) { A.tone(f, 0.3, 'sine', 0.06, 0, 0.3 + i * 0.1); }); } },
    s_shrine: { label: 'Arrive: shrine', grp: 'Sites: arrival', pv: 0, max: 1, flat: 1, fn: function (A) { A.metal(440, 1.6, 0.08, 0, 1); A.metal(660, 1.4, 0.05, 0.3, 1); A.sweep(0.8, 0.04, 3000, 8000, 'highpass', 0.2); } },
    s_altar: { label: 'Arrive: dark altar', grp: 'Sites: arrival', pv: 0, max: 1, flat: 1, fn: function (A) { A.tone(110, 1.1, 'sawtooth', 0.07, 104); A.tone(156, 1.1, 'sine', 0.07, 150, 0.1); A.sweep(0.9, 0.05, 2500, 900, 'bandpass', 0.1, 7); } },
    s_moneylender: { label: 'Arrive: moneylender', grp: 'Sites: arrival', pv: 0, max: 1, flat: 1, fn: function (A) { for (let i = 0; i < 4; i++) A.metal(2800 + (i % 2) * 600, 0.08, 0.03, i * 0.08); A.tone(330, 0.25, 'triangle', 0.08, 0, 0.36); A.tone(311, 0.5, 'triangle', 0.08, 0, 0.58); } },
    s_event: { label: 'Arrive: crossroads', grp: 'Sites: arrival', pv: 0, max: 1, flat: 1, fn: function (A) { A.sweep(0.7, 0.06, 500, 1200, 'bandpass', 0, 2); A.tone(392, 0.3, 'triangle', 0.07, 0, 0.1); A.tone(523, 0.6, 'triangle', 0.07, 0, 0.32); } },
    s_sanctuary: { label: 'Arrive: sanctuary', grp: 'Sites: arrival', pv: 0, max: 1, flat: 1, fn: function (A) { A.metal(220, 2.4, 0.1, 0, 1); A.metal(330, 2.0, 0.06, 0.4, 1); A.metal(440, 1.8, 0.05, 0.8, 1); A.sweep(1.4, 0.04, 3000, 9000, 'highpass', 0.3); } },
    // ---- arriving at a lord's own ground, one for each land (user, 2026-12-20): three beats, at 0s, 0.4s and 0.8s, as the
    // Sanctuary's bells were, for the squad place's mark (ui_stop.js placeFx) keeps time with them
    s_lord_greenwood: { label: "Arrive: Garrick's Stockade", grp: 'Sites: arrival', pv: 0, max: 1, flat: 1, fn: function (A) { [0, 0.4, 0.8].forEach(function (t, i) { A.noise(0.09, 0.16, 500, 'lowpass', t); A.tone(160 - i * 12, 0.2, 'triangle', 0.09, 120, t); }); A.tone(294, 0.5, 'sawtooth', 0.035, 294, 0.85); A.tone(392, 0.9, 'sawtooth', 0.035, 392, 1.25); } },
    s_lord_gloomweald: { label: 'Arrive: Hollow of Webs', grp: 'Sites: arrival', pv: 0, max: 1, flat: 1, fn: function (A) { [880, 740, 622].forEach(function (f, i) { A.tone(f, 0.5, 'triangle', 0.06, f * 0.98, i * 0.4); A.tone(f * 2.01, 0.25, 'sine', 0.02, 0, i * 0.4); }); A.tone(98, 1.8, 'sine', 0.06, 92); A.sweep(1.4, 0.03, 2000, 600, 'bandpass', 0.2, 6); } },
    s_lord_mire: { label: "Arrive: Troll King's Causeway", grp: 'Sites: arrival', pv: 0, max: 1, flat: 1, fn: function (A) { [0, 0.4, 0.8].forEach(function (t, i) { A.tone(180 + i * 30, 0.14, 'sine', 0.09, 320 + i * 40, t); A.noise(0.12, 0.05, 700, 'bandpass', t + 0.04, 3); }); A.tone(82, 1.4, 'triangle', 0.07, 70, 0.1); } },
    s_lord_barrow: { label: 'Arrive: Opened Barrow', grp: 'Sites: arrival', pv: 0, max: 1, flat: 1, fn: function (A) { A.metal(110, 2.6, 0.09, 0, 1); A.metal(147, 2.2, 0.06, 0.4, 1); A.metal(98, 2.4, 0.07, 0.8, 1); A.sweep(1.8, 0.035, 1800, 500, 'bandpass', 0.3, 5); } },
    s_lord_frostpeak: { label: "Arrive: Jarl's Longhall", grp: 'Sites: arrival', pv: 0, max: 1, flat: 1, fn: function (A) { [0, 0.4, 0.8].forEach(function (t, i) { A.tone(72, 0.45, 'sine', 0.13, 48, t); A.noise(0.06, 0.08, 300, 'lowpass', t); A.metal(2093 + i * 300, 0.6, 0.02, t + 0.05, 1); }); A.sweep(1.6, 0.03, 4000, 9000, 'highpass', 0.6); } },
    s_lord_ashen: { label: 'Arrive: Sealed Pit', grp: 'Sites: arrival', pv: 0, max: 1, flat: 1, fn: function (A) { [0, 0.4, 0.8].forEach(function (t) { A.tone(55, 0.6, 'sawtooth', 0.06, 38, t); A.noise(0.15, 0.1, 200, 'lowpass', t); }); for (let i = 0; i < 6; i++) A.noise(0.02, 0.06, 3000 + Math.random() * 3000, 'highpass', 0.2 + Math.random() * 1.2); A.sweep(1.2, 0.04, 6000, 2000, 'highpass', 0.9); } },
    s_lord_blight: { label: "Arrive: Titan's Shell", grp: 'Sites: arrival', pv: 0, max: 1, flat: 1, fn: function (A) { [0, 0.4, 0.8].forEach(function (t, i) { A.tone(146 + i * 9, 1.1, 'sine', 0.06, 140 + i * 9, t); A.tone(155 + i * 9, 1.1, 'sine', 0.05, 150 + i * 9, t); }); A.sweep(1.6, 0.04, 400, 1600, 'bandpass', 0.2, 8); } },
    s_lord_coast: { label: "Arrive: Wreckers' Cove", grp: 'Sites: arrival', pv: 0, max: 1, flat: 1, fn: function (A) { A.metal(392, 1.6, 0.07, 0, 1); A.metal(330, 1.6, 0.06, 0.4, 1); A.metal(392, 1.8, 0.06, 0.8, 1); A.sweep(1.6, 0.05, 300, 1400, 'lowpass', 0, 1); A.sweep(1.4, 0.04, 1400, 300, 'lowpass', 1.1, 1); } },
    s_lord_sporewood: { label: 'Arrive: Withered Ring', grp: 'Sites: arrival', pv: 0, max: 1, flat: 1, fn: function (A) { [0, 0.4, 0.8].forEach(function (t, i) { A.tone(520 - i * 60, 0.1, 'sine', 0.08, 1100 - i * 120, t); A.noise(0.3, 0.03, 6000, 'highpass', t + 0.05); }); A.tone(130, 1.6, 'triangle', 0.05, 123, 0.1); } },
    s_lord_steppe: { label: "Arrive: Khan's Camp", grp: 'Sites: arrival', pv: 0, max: 1, flat: 1, fn: function (A) { [0, 0.4, 0.8].forEach(function (t) { A.tone(84, 0.28, 'sine', 0.14, 52, t); A.noise(0.08, 0.1, 400, 'lowpass', t); }); A.tone(220, 1.1, 'sawtooth', 0.045, 222, 0.82); A.tone(330, 0.7, 'sawtooth', 0.03, 331, 1.0); } },
    s_lord_ruins: { label: "Arrive: Magister's Foundry", grp: 'Sites: arrival', pv: 0, max: 1, flat: 1, fn: function (A) { [0, 0.4, 0.8].forEach(function (t, i) { A.metal(1150 - i * 120, 0.45, 0.06, t); A.noise(0.03, 0.08, 3000, 'highpass', t); }); A.sweep(0.9, 0.07, 6000, 2500, 'highpass', 1.0); } },
    s_lord_dunes: { label: 'Arrive: Tomb Gate', grp: 'Sites: arrival', pv: 0, max: 1, flat: 1, fn: function (A) { A.metal(196, 2.2, 0.08, 0, 1); A.metal(147, 2.2, 0.06, 0.4, 1); A.metal(131, 2.6, 0.07, 0.8, 1); A.sweep(1.8, 0.04, 2500, 5000, 'bandpass', 0.2, 2); } },
    s_lord_peaks: { label: 'Arrive: Stormspire', grp: 'Sites: arrival', pv: 0, max: 1, flat: 1, fn: function (A) { [0, 0.4, 0.8].forEach(function (t) { A.sweep(0.12, 0.08, 8000, 2000, 'highpass', t); A.tone(1400, 0.08, 'square', 0.02, 300, t); }); A.noise(2.0, 0.09, 160, 'lowpass', 0.2); } },
    s_lord_garden: { label: 'Arrive: Shattered Court', grp: 'Sites: arrival', pv: 0, max: 1, flat: 1, fn: function (A) { A.metal(1568, 1.4, 0.05, 0, 1); A.metal(1319, 1.4, 0.05, 0.4, 1); A.metal(2093, 1.8, 0.05, 0.8, 1); for (let i = 0; i < 5; i++) A.metal(2600 + Math.random() * 1600, 0.2, 0.02, 0.9 + i * 0.07); } },
    // ---- what a place sounds like while you are stopped there
    p_murmur: { label: 'Voices', grp: 'Sites: ambience', bus: 'amb', pv: 0.2, max: 2, fn: function (A) { for (let i = 0; i < 5; i++) { const f = 300 + Math.random() * 300; A.sweep(0.12, 0.11, f, f + (Math.random() - 0.5) * 300, 'bandpass', i * 0.13 + Math.random() * 0.05, 4); } } },
    p_flag: { label: 'A flag snaps', grp: 'Sites: ambience', bus: 'amb', pv: 0.2, max: 1, fn: function (A) { A.sweep(0.2, 0.1, 600, 1300, 'bandpass', 0, 1.5); A.sweep(0.16, 0.08, 700, 1100, 'bandpass', 0.24, 1.5); } },
    p_coins: { label: 'Coins counted', grp: 'Sites: ambience', bus: 'amb', pv: 0.15, max: 2, fn: function (A) { for (let i = 0; i < 3; i++) A.metal(3200 + Math.random() * 800, 0.07, 0.02, i * 0.08 + Math.random() * 0.03); } },
    p_cart: { label: 'A cart creaks', grp: 'Sites: ambience', bus: 'amb', pv: 0.15, max: 1, fn: function (A) { A.tone(160, 0.4, 'sawtooth', 0.04, 130); A.sweep(0.4, 0.08, 600, 1000, 'bandpass', 0, 6); } },
    p_chime: { label: 'Chimes', grp: 'Sites: ambience', bus: 'amb', pv: 0.02, max: 2, fn: function (A) { A.metal([1047, 1319, 1568, 1760][Math.random() * 4 | 0], 1.4, 0.03, 0, 1); } },
    p_water: { label: 'Running water', grp: 'Sites: ambience', bus: 'amb', pv: 0.2, max: 2, fn: function (A) { for (let i = 0; i < 6; i++) { const f = 900 + Math.random() * 900; A.tone(f, 0.03, 'sine', 0.02, f * 1.4, Math.random() * 0.5); } A.noise(0.5, 0.012, 4000, 'highpass'); } },
    p_fire: { label: 'A fire burning', grp: 'Sites: ambience', bus: 'amb', pv: 0.2, max: 2, fn: function (A) { for (let i = 0; i < 5; i++) A.noise(0.02, 0.05, 3000 + Math.random() * 3000, 'highpass', Math.random() * 0.5); A.noise(0.5, 0.05, 300, 'lowpass'); } },
    p_anvil: { label: 'Hammer on anvil', grp: 'Sites: ambience', bus: 'amb', pv: 0.04, max: 1, fn: function (A) { for (let i = 0; i < 3; i++) { A.metal(1150, 0.25, 0.05, i * 0.32); A.noise(0.02, 0.07, 3000, 'highpass', i * 0.32); } } },
    p_bellows: { label: 'Bellows', grp: 'Sites: ambience', bus: 'amb', pv: 0.1, max: 1, fn: function (A) { A.rise = 1; A.sweep(0.6, 0.07, 200, 700, 'lowpass', 0, 1); A.rise = 0; A.sweep(0.5, 0.06, 700, 250, 'lowpass', 0.58, 1); } },
    p_quench: { label: 'Hot iron quenched', grp: 'Sites: ambience', bus: 'amb', pv: 0.1, max: 1, fn: function (A) { A.sweep(0.9, 0.08, 6000, 2500, 'highpass'); } },
    p_bubble: { label: 'A cauldron bubbles', grp: 'Sites: ambience', bus: 'amb', pv: 0.2, max: 2, fn: function (A) { for (let i = 0; i < 4; i++) { const f = 300 + Math.random() * 400; A.tone(f, 0.05, 'sine', 0.05, f * 1.9, Math.random() * 0.4); } } },
    p_surf: { label: 'Waves on the shore', grp: 'Sites: ambience', bus: 'amb', pv: 0.15, max: 1, fn: function (A) { A.sweep(1.5, 0.05, 250, 1300, 'lowpass', 0, 1); A.sweep(1.9, 0.045, 1300, 220, 'lowpass', 1.2, 1); A.noise(1.2, 0.012, 5000, 'highpass', 1.3); } },
    p_zap: { label: 'Stored lightning crackles', grp: 'Sites: ambience', bus: 'amb', pv: 0.15, max: 1, fn: function (A) { for (let i = 0; i < 3; i++) A.sweep(0.07, 0.04, 9000, 2500, 'highpass', i * 0.06 + Math.random() * 0.04); A.tone(1300, 0.06, 'square', 0.01, 280, 0.02); } },
    wild: { label: 'Foes rustle in the wild', grp: 'World: creatures and the land', pv: 0.12, max: 2, fn: function (A) { for (let i = 0; i < 6; i++) A.noise(0.09 + Math.random() * 0.08, 0.05, 2600 + Math.random() * 1800, 'bandpass', i * 0.11 + Math.random() * 0.04, 1.4); A.noise(0.12, 0.07, 180, 'lowpass', 0.05); A.noise(0.12, 0.06, 160, 'lowpass', 0.38); A.noise(0.02, 0.06, 3200, 'highpass', 0.52); A.noise(0.015, 0.04, 2400, 'highpass', 0.56); } },
    p_horse: { label: 'Horses snort and stamp', grp: 'Sites: ambience', bus: 'amb', pv: 0.15, max: 1, fn: function (A) { A.noise(0.26, 0.06, 700, 'bandpass', 0, 2); A.noise(0.2, 0.045, 520, 'bandpass', 0.3, 2); for (let i = 0; i < 2; i++) A.noise(0.05, 0.06, 260, 'lowpass', 0.7 + i * 0.22); } },
    p_glass: { label: 'Glass clinks', grp: 'Sites: ambience', bus: 'amb', pv: 0.15, max: 1, fn: function (A) { A.metal(2600, 0.2, 0.025); A.metal(3100, 0.2, 0.02, 0.12); } },
    p_hum: { label: 'A choir hums', grp: 'Sites: ambience', bus: 'amb', pv: 0.02, max: 1, fn: function (A) { A.rise = 1; A.tone(220, 1.2, 'sine', 0.03); A.tone(330, 1.2, 'sine', 0.02); A.tone(277, 1.2, 'sine', 0.015); A.rise = 0; A.tone(220, 1.4, 'sine', 0.03, 0, 1.15); A.tone(330, 1.4, 'sine', 0.02, 0, 1.15); } },
    p_darkhum: { label: 'A dark hum', grp: 'Sites: ambience', bus: 'amb', pv: 0.04, max: 1, fn: function (A) { A.tone(82, 2.2, 'sawtooth', 0.02, 78); A.tone(116, 2.2, 'sine', 0.035, 112); } },
    p_quill: { label: 'A quill scratches', grp: 'Sites: ambience', bus: 'amb', pv: 0.15, max: 1, fn: function (A) { for (let i = 0; i < 4; i++) A.sweep(0.07, 0.07, 3000 + Math.random() * 1000, 4500, 'bandpass', i * 0.11 + Math.random() * 0.03, 5); } },
    // ---- the interface
    ui_open: { label: 'A panel opens', grp: 'Interface', pv: 0.05, max: 1, flat: 1, fn: function (A) { A.sweep(0.14, 0.06, 1800, 3600, 'bandpass', 0, 2); } },
    ui_buy: { label: 'Bought', grp: 'Interface', pv: 0, max: 2, flat: 1, fn: function (A) { A.metal(3000, 0.08, 0.03); A.metal(3600, 0.08, 0.03, 0.06); A.metal(2800, 0.1, 0.03, 0.12); A.tone(180, 0.06, 'sine', 0.14, 110, 0.18); } },
    ui_recruit: { label: 'Recruited', grp: 'Interface', pv: 0, max: 2, flat: 1, fn: function (A) { A.noise(0.03, 0.1, 2400, 'bandpass', 0, 1.5); A.noise(0.03, 0.1, 2400, 'bandpass', 0.06, 1.5); A.tone(294, 0.12, 'triangle', 0.09, 0, 0.12); A.tone(392, 0.25, 'triangle', 0.09, 0, 0.24); } },
    ui_reroll: { label: 'New faces', grp: 'Interface', pv: 0.05, max: 2, flat: 1, fn: function (A) { for (let i = 0; i < 4; i++) A.sweep(0.05, 0.06, 2000, 4200, 'bandpass', i * 0.06, 2); } },
    ui_forge: { label: 'Forged', grp: 'Interface', pv: 0, max: 2, flat: 1, fn: function (A) { A.metal(1150, 0.35, 0.09); A.noise(0.03, 0.14, 3000, 'highpass'); A.tone(120, 0.08, 'sine', 0.2, 70); A.metal(1150, 0.3, 0.06, 0.22); A.noise(0.03, 0.1, 3000, 'highpass', 0.22); } },
    ui_pick: { label: 'A choice made', grp: 'Interface', pv: 0, max: 2, flat: 1, fn: function (A) { A.sweep(0.12, 0.05, 2000, 4000, 'bandpass'); A.tone(440, 0.2, 'sine', 0.07, 0, 0.08); A.tone(660, 0.25, 'sine', 0.05, 0, 0.14); } },
    ui_road: { label: 'A road taken', grp: 'Interface', pv: 0, max: 1, flat: 1, fn: function (A) { for (let i = 0; i < 3; i++) A.noise(0.05, 0.14, 500, 'lowpass', i * 0.14); A.tone(294, 0.2, 'triangle', 0.07, 0, 0.1); A.tone(440, 0.4, 'triangle', 0.07, 0, 0.3); } },
    ui_drop: { label: 'A soldier takes a post', grp: 'Interface', pv: 0.08, max: 2, flat: 1, fn: function (A) { A.tone(200, 0.05, 'sine', 0.14, 120); A.noise(0.02, 0.06, 1500, 'bandpass'); } },
    relic: { label: 'A relic claimed', grp: 'Interface', pv: 0, max: 1, flat: 1, fn: function (A) { [392, 494, 587, 784, 988].forEach(function (f, i) { A.tone(f, 0.4, 'triangle', 0.08, 0, i * 0.1); }); A.metal(784, 1.6, 0.06, 0.5, 1); A.sweep(1.0, 0.04, 3000, 9000, 'highpass', 0.3); } },
    // after a lord's fall, soldiers come to the banner: a drum roll, a horn call rising to a held note, timpani and strings under it
    // the chest before a lord's road: it lands, its lock is worked, and it opens on gold
    chest_land: { label: 'A chest lands', grp: 'Interface', pv: 0.03, max: 1, flat: 1, fn: function (A) {
      A.tone(96, 0.2, 'sine', 0.3, 48); A.noise(0.09, 0.2, 500, 'lowpass'); A.tone(190, 0.07, 'triangle', 0.1, 120, 0.01);
      for (let i = 0; i < 5; i++) A.metal(2600 + Math.random() * 1500, 0.06, 0.022, 0.03 + i * 0.035 + Math.random() * 0.02);      // what is inside shifts
      A.tone(84, 0.12, 'sine', 0.12, 50, 0.25); A.metal(3100, 0.05, 0.015, 0.27); } },
    chest_lock: { label: 'A chest unlocked', grp: 'Interface', pv: 0.03, max: 1, flat: 1, fn: function (A) {
      for (let i = 0; i < 4; i++) { A.tone(230 - i * 8, 0.04, 'triangle', 0.09, 150, i * 0.085); A.metal(1900 + (i % 2) * 500, 0.05, 0.03, i * 0.085 + 0.02); }      // the lid knocks, the hasp rattles
      A.metal(1250, 0.07, 0.07, 0.4); A.noise(0.02, 0.1, 3200, 'highpass', 0.4); A.tone(140, 0.06, 'sine', 0.14, 90, 0.41); } },      // and the lock gives
    chest_open: { label: 'A chest opens', grp: 'Interface', pv: 0, max: 1, flat: 1, fn: function (A) {
      A.tone(150, 0.3, 'sawtooth', 0.035, 250); A.sweep(0.3, 0.06, 500, 1300, 'bandpass', 0, 7);                       // the lid creaks up
      A.tone(110, 0.14, 'sine', 0.16, 70, 0.27); A.noise(0.04, 0.08, 700, 'lowpass', 0.27);                            // and falls back on its hinges
      [1174.7, 1396.9, 1568, 1760, 2093, 2349.3, 2637, 2793.8, 3136, 3520].forEach(function (f, i) { const at = 0.22 + i * 0.045 + Math.random() * 0.02; A.tone(f, 0.55, 'sine', 0.026 - i * 0.0012, 0, at); A.tone(f * 1.004, 0.45, 'sine', 0.012, 0, at + 0.01); });      // a soft magical shimmer as the summons rise (no gold in it: user, 2026-12-20)
      A.sweep(0.9, 0.018, 2500, 7000, 'bandpass', 0.2, 4);
      [523.25, 659.25, 783.99, 1046.5, 1318.5, 1568].forEach(function (f, i) { A.tone(f, 0.5, 'triangle', 0.055, 0, 0.3 + i * 0.065); A.tone(f * 2, 0.3, 'sine', 0.02, 0, 0.3 + i * 0.065); });      // its light: a run up a bright chord
      A.metal(2093, 1.3, 0.04, 0.7, 1); A.metal(3136, 1.1, 0.025, 0.76, 1); A.tone(261.63, 0.9, 'sine', 0.06, 0, 0.3); A.tone(392, 0.9, 'sine', 0.04, 0, 0.3);
      A.sweep(0.7, 0.025, 4000, 9000, 'highpass', 0.3); } },
    sworn: { label: 'Summons offered on a lord\'s road', grp: 'Interface', pv: 0, max: 1, flat: 1, fn: function (A) {
      for (let i = 0; i < 6; i++) A.hit('snare', i * 0.075, 0.05 + i * 0.014);
      [[220, 0.08, 0.17], [293.66, 0.26, 0.17], [369.99, 0.44, 0.19], [440, 0.64, 1.0]].forEach(function (n) { A.note('horn', n[0], n[1], n[2], 0.12); A.note('brass', n[0] / 2, n[1], n[2], 0.06); });
      A.hit('timp', 0.08, 0.18); A.hit('timp', 0.64, 0.32); A.hit('snare', 0.64, 0.17);
      for (const f of [146.83, 220, 293.66]) A.note('strings', f, 0.64, 1.2, 0.045);
      A.note('bell', 880, 0.64, 1.3, 0.04); A.metal(1760, 1.0, 0.022, 0.72, 1);
    } },
    // ---- a choice made at a stop, each with its own picture on the field (stopfx.js) or coins flying in the panels
    st_pact: { label: 'A pact is sworn', grp: 'Stops: choices', pv: 0, max: 1, flat: 1, rev: 0.4, fn: function (A) {
      A.rise = 1; A.sweep(0.5, 0.08, 300, 1800, 'bandpass', 0, 2); A.rise = 0;                 // a breath drawn in
      A.tone(55, 1.6, 'sawtooth', 0.05, 50, 0.45); A.tone(58.3, 1.6, 'sawtooth', 0.045, 52, 0.45);    // a low grinding second
      A.note('choir', 207.65, 0.45, 1.0, 0.05); A.note('choir', 220, 0.45, 1.0, 0.04);
      A.hit('timp', 0.48, 0.3); A.metal(146.8, 1.4, 0.05, 0.5, 1);                             // the mark goes in
      A.sweep(1.2, 0.05, 3000, 600, 'bandpass', 0.55, 6); } },                                  // and a whisper falls away
    st_pactdone: { label: 'A pact is fulfilled', grp: 'Stops: choices', pv: 0, max: 1, flat: 1, rev: 0.4, fn: function (A) {
      A.noise(0.06, 0.14, 2400, 'bandpass', 0, 1.2); A.metal(1318.5, 0.45, 0.06); A.metal(1760, 0.4, 0.045, 0.04); A.metal(987.8, 0.5, 0.04, 0.09);   // the chain snaps
      A.hit('timp', 0.1, 0.2);
      [261.63, 329.63, 392, 523.25, 659.25, 783.99].forEach(function (f, i) { A.note('harp', f, 0.16 + i * 0.055, 0.9, 0.045); });            // and a bright run up
      for (const f of [261.63, 329.63, 392]) A.note('strings', f, 0.42, 1.2, 0.035);
      A.note('bell', 1046.5, 0.48, 1.4, 0.035);
    } },
    st_sacrifice: { label: 'A life given', grp: 'Stops: choices', pv: 0, max: 1, flat: 1, rev: 0.5, fn: function (A) {
      A.hit('kick', 0, 0.3); A.hit('kick', 0.32, 0.24);                                         // a heartbeat, the last
      A.metal(98, 2.6, 0.09, 0.62, 1); A.tone(73.4, 2.0, 'sine', 0.08, 0, 0.62);               // a deep gong
      A.note('choir', 293.66, 0.7, 1.4, 0.05); A.note('choir', 349.23, 0.75, 1.3, 0.04); A.note('choir', 440, 0.8, 1.2, 0.035);
      A.sweep(1.6, 0.06, 200, 2400, 'bandpass', 0.6, 1.5); } },                                 // the red light runs out over the squad
    st_blood: { label: 'Blood offered', grp: 'Stops: choices', pv: 0, max: 1, flat: 1, rev: 0.35, fn: function (A) {
      for (let i = 0; i < 4; i++) A.noise(0.12, 0.05, 1600 + i * 300, 'bandpass', i * 0.07, 2);   // palms opened, one after another
      A.hit('kick', 0.3, 0.22); A.hit('kick', 0.52, 0.18);
      A.note('pad', 146.83, 0.3, 1.2, 0.05); A.note('pad', 174.61, 0.3, 1.2, 0.04);
      A.metal(587, 1.2, 0.04, 0.7, 1); } },
    st_afflict: { label: 'Afflictions laid on', grp: 'Stops: choices', pv: 0, max: 1, flat: 1, rev: 0.45, fn: function (A) {
      A.sweep(0.5, 0.06, 2400, 500, 'bandpass', 0, 3);                                          // a hiss through the swords
      A.hit('timp', 0.18, 0.22); A.metal(116.5, 1.1, 0.05, 0.18, 1);                            // the first mark goes in
      A.hit('timp', 0.48, 0.2); A.metal(164.8, 1.1, 0.045, 0.48, 1);                            // and the second, a tritone off
      A.note('pad', 110, 0.2, 1.4, 0.04); A.note('pad', 116.54, 0.25, 1.3, 0.035);             // a sour low second
      A.sweep(1.1, 0.04, 2600, 500, 'bandpass', 0.6, 6); } },                                   // and a whisper falls away
    st_bless: { label: 'A blessing descends', grp: 'Stops: choices', pv: 0, max: 1, flat: 1, rev: 0.5, fn: function (A) {
      A.rise = 1; A.sweep(0.6, 0.05, 1500, 6000, 'highpass', 0, 0.7); A.rise = 0;
      [392, 494, 587, 784].forEach(function (f, i) { A.note('choir', f, 0.05 + i * 0.06, 1.1 - i * 0.06, 0.035); });
      A.metal(1568, 1.4, 0.035, 0.3, 1); A.metal(2093, 1.2, 0.025, 0.42, 1); } },
    // the Holy Shrine's three offers (poi.js holyAction). Mend: a warm harp rising over a soft chord
    st_mend: { label: 'The Sisters mend', grp: 'Stops: choices', pv: 0, max: 1, flat: 1, rev: 0.5, fn: function (A) {
      [349, 440, 523, 698].forEach(function (f, i) { A.note('harp', f, i * 0.08, 1.3, 0.05); });
      A.note('pad', 349, 0.02, 1.5, 0.022); A.note('pad', 523, 0.02, 1.5, 0.016);
      A.metal(1397, 1.2, 0.024, 0.34, 1); } },
    // Cleanse: the dark drawn out in a rush of air, then clear glass ringing
    st_cleanse: { label: 'Afflictions lifted', grp: 'Stops: choices', pv: 0, max: 1, flat: 1, rev: 0.55, fn: function (A) {
      A.rise = 1; A.sweep(0.65, 0.05, 500, 2400, 'bandpass', 0, 1.4); A.rise = 0;
      [784, 988, 1175, 1568].forEach(function (f, i) { A.note('glass', f, 0.28 + i * 0.08, 1.1, 0.038); });
      A.metal(2349, 1.3, 0.023, 0.62, 1); } },
    // Restore, the full rite: the shrine's bell, a held chord and a harp climbing into light
    st_restore: { label: 'The full rite', grp: 'Stops: choices', pv: 0, max: 1, flat: 1, rev: 0.6, fn: function (A) {
      A.metal(523, 2.4, 0.045, 0, 1);
      A.rise = 1; A.sweep(0.8, 0.035, 1200, 5200, 'highpass', 0.1, 0.7); A.rise = 0;
      [262, 330, 392, 523].forEach(function (f, i) { A.note('choir', f, 0.15 + i * 0.05, 1.5 - i * 0.05, 0.028); });
      [523, 659, 784, 1047, 1319].forEach(function (f, i) { A.note('harp', f, 0.3 + i * 0.07, 1.0, 0.04); });
      A.metal(2093, 1.3, 0.022, 0.72, 1); } },
    st_coins: { label: 'Gold received', grp: 'Stops: choices', pv: 0, max: 1, flat: 1, fn: function (A) {
      for (let i = 0; i < 8; i++) A.metal(2800 + ((i * 7) % 5) * 320, 0.1, 0.03, i * 0.045 + (i % 2) * 0.012);
      A.noise(0.12, 0.05, 500, 'lowpass', 0.42); A.tone(196, 0.16, 'triangle', 0.05, 150, 0.42); } },     // the purse swallows it
    st_invest: { label: 'Gold invested', grp: 'Stops: choices', pv: 0, max: 1, flat: 1, fn: function (A) {
      for (let i = 0; i < 6; i++) A.metal(3000 - i * 180, 0.1, 0.028, i * 0.05);               // counted out, coin by coin
      for (let i = 0; i < 5; i++) A.sweep(0.07, 0.03, 3500, 5200, 'bandpass', 0.38 + i * 0.075, 3);     // the clerk's quill
      A.noise(0.09, 0.09, 260, 'lowpass', 0.8); A.tone(110, 0.14, 'sine', 0.08, 70, 0.8); } },     // and his stamp
    st_borrow: { label: 'Gold borrowed', grp: 'Stops: choices', pv: 0, max: 1, flat: 1, fn: function (A) {
      for (let i = 0; i < 7; i++) A.metal(2400 + ((i * 5) % 4) * 380, 0.1, 0.028, i * 0.05);
      A.note('pad', 98, 0.35, 1.1, 0.05); A.note('pad', 103.83, 0.35, 1.1, 0.04);              // something owed
      A.noise(0.1, 0.06, 500, 'lowpass', 0.4); } },
    st_payout: { label: 'An investment pays out', grp: 'Stops: choices', pv: 0, max: 1, flat: 1, fn: function (A) {
      A.metal(2349, 0.5, 0.05, 0, 1); A.metal(3136, 0.6, 0.04, 0.08, 1);
      for (let i = 0; i < 12; i++) A.metal(2600 + ((i * 7) % 6) * 260, 0.1, 0.026, 0.12 + i * 0.05);
      [523.25, 659.25, 783.99, 1046.5].forEach(function (f, i) { A.tone(f, 0.25, 'triangle', 0.06, 0, 0.15 + i * 0.08); }); } },
    st_debt: { label: 'A debt collected', grp: 'Stops: choices', pv: 0, max: 1, flat: 1, fn: function (A) {
      for (let i = 0; i < 6; i++) A.metal(3000 - i * 260, 0.1, 0.028, i * 0.06);
      A.tone(220, 0.5, 'triangle', 0.05, 110, 0.35); A.noise(0.14, 0.06, 300, 'lowpass', 0.4); } },
    st_eat: { label: 'A meal by the fire', grp: 'Stops: choices', pv: 0, max: 1, flat: 1, fn: function (A) {
      for (let i = 0; i < 14; i++) A.noise(0.03, 0.03 + Math.random() * 0.03, 2500 + Math.random() * 3000, 'bandpass', Math.random() * 1.2, 4);   // the fire crackles
      A.noise(1.3, 0.03, 400, 'lowpass', 0);
      A.metal(1800, 0.2, 0.03, 0.1);                                                           // a spoon on a bowl
      // soldiers munching (user, 2026-12-19, in place of the flute): three of them, each biting once - a bright crack -
      // and then chewing at a pace of their own, every chew a dull crunch with a soft wet close after it
      [[0.25, 0.34, 1150], [0.42, 0.29, 950], [0.6, 0.38, 1350]].forEach(function (m, k) {
        A.noise(0.045, 0.085, 2600 + k * 300, 'bandpass', m[0] - 0.12, 1.2);
        for (let i = 0; i < 6; i++) {
          const at = m[0] + i * m[1] * (0.92 + Math.random() * 0.16), v = 0.075 * (1 - i * 0.09);
          A.noise(0.06, v, m[2] * (0.9 + Math.random() * 0.2), 'bandpass', at, 1.6);
          A.noise(0.05, v * 0.6, 420, 'lowpass', at + 0.085);
        }
      });
      A.tone(150, 0.32, 'sine', 0.03, -18, 2.3); } },      // and a contented grunt
    st_drill: { label: 'A drill', grp: 'Stops: choices', pv: 0, max: 1, flat: 1, fn: function (A) {
      for (let i = 0; i < 3; i++) {
        const t = i * 0.28;
        A.noise(0.08, 0.06, 900, 'bandpass', t, 3);                                             // "hup!"
        A.metal(1200 + i * 90, 0.35, 0.06, t + 0.14); A.metal(1700 + i * 70, 0.3, 0.04, t + 0.15);    // steel on steel
        A.hit('snare', t + 0.14, 0.1);
      }
      A.hit('timp', 0.84, 0.28); } },
    st_meditate: { label: 'Meditation', grp: 'Stops: choices', pv: 0, max: 1, flat: 1, rev: 0.6, fn: function (A) {
      A.metal(196, 3.2, 0.06, 0, 1); A.metal(294, 2.6, 0.04, 0.9, 1);                          // two singing bowls
      A.rise = 1; A.sweep(1.4, 0.03, 400, 1200, 'bandpass', 0, 2); A.rise = 0;                  // a long breath in
      A.sweep(1.6, 0.025, 1200, 300, 'bandpass', 1.4, 2);                                       // and out
      A.note('choir', 196, 0.2, 2.0, 0.02); } },
    // ---- the world: small sounds that come and go on the ambience bus
    a_bird: { label: 'Songbird', grp: 'World: creatures and the land', bus: 'amb', pv: 0.2, max: 2, fn: function (A) { const n = 2 + (Math.random() * 3 | 0), f = 2400 + Math.random() * 1200; for (let i = 0; i < n; i++) A.tone(f * (1 + (i % 2) * 0.12), 0.06, 'sine', 0.045, f * 1.3, i * 0.09); } },
    a_bird2: { label: 'Warbler', grp: 'World: creatures and the land', bus: 'amb', pv: 0.15, max: 2, fn: function (A) { const f = 1800 + Math.random() * 600; A.tone(f, 0.12, 'sine', 0.04, f * 1.5); A.tone(f * 1.5, 0.1, 'sine', 0.04, f, 0.13); A.tone(f * 1.2, 0.16, 'sine', 0.035, f * 1.6, 0.26); } },
    a_crow: { label: 'Crow', grp: 'World: creatures and the land', bus: 'amb', pv: 0.1, max: 2, fn: function (A) { for (let i = 0; i < 2 + (Math.random() * 2 | 0); i++) { A.tone(520, 0.16, 'sawtooth', 0.04, 420, i * 0.26); A.noise(0.14, 0.04, 1500, 'bandpass', i * 0.26, 2); } } },
    a_owl: { label: 'Owl', grp: 'World: creatures and the land', bus: 'amb', pv: 0.06, max: 1, fn: function (A) { A.tone(360, 0.25, 'sine', 0.07, 330); A.tone(350, 0.45, 'sine', 0.07, 300, 0.42); } },
    a_cricket: { label: 'Crickets', grp: 'World: creatures and the land', bus: 'amb', pv: 0.08, max: 2, fn: function (A) { for (let g = 0; g < 3; g++) for (let i = 0; i < 4; i++) A.tone(4200, 0.025, 'sine', 0.022, 0, g * 0.3 + i * 0.045); } },
    a_frog: { label: 'Frog', grp: 'World: creatures and the land', bus: 'amb', pv: 0.15, max: 2, fn: function (A) { A.tone(180, 0.09, 'square', 0.035, 140); A.tone(190, 0.13, 'square', 0.035, 130, 0.15); } },
    a_plop: { label: 'Marsh bubble', grp: 'World: creatures and the land', bus: 'amb', pv: 0.25, max: 2, fn: function (A) { A.tone(300, 0.07, 'sine', 0.07, 700); } },
    a_drip: { label: 'Drip', grp: 'World: creatures and the land', bus: 'amb', pv: 0.2, max: 2, fn: function (A) { A.tone(1400, 0.04, 'sine', 0.04, 2200); } },
    a_creak: { label: 'Creaking bough', grp: 'World: creatures and the land', bus: 'amb', pv: 0.15, max: 1, fn: function (A) { A.tone(140, 0.45, 'sawtooth', 0.03, 108); A.sweep(0.45, 0.04, 500, 900, 'bandpass', 0, 6); } },
    a_bat: { label: 'Bats', grp: 'World: creatures and the land', bus: 'amb', pv: 0.1, max: 1, fn: function (A) { for (let i = 0; i < 3; i++) A.tone(6000, 0.03, 'sine', 0.02, 7000, i * 0.07); } },
    a_moan: { label: 'A moan on the wind', grp: 'World: creatures and the land', bus: 'amb', pv: 0.1, max: 1, fn: function (A) { A.tone(220, 1.6, 'sine', 0.04, 180); A.tone(331, 1.6, 'sine', 0.022, 270); A.sweep(1.6, 0.03, 500, 300, 'bandpass', 0, 6); } },
    a_bell: { label: 'A far bell', grp: 'World: creatures and the land', bus: 'amb', pv: 0.02, max: 1, fn: function (A) { A.metal(330, 2.2, 0.035, 0, 1); } },
    a_howl: { label: 'Wolf', grp: 'World: creatures and the land', bus: 'amb', pv: 0.08, max: 1, fn: function (A) { A.tone(330, 0.5, 'sine', 0.045, 450); A.tone(450, 0.9, 'sine', 0.045, 330, 0.48); } },
    a_icecrack: { label: 'Ice cracking', grp: 'World: creatures and the land', bus: 'amb', pv: 0.15, max: 1, fn: function (A) { for (let i = 0; i < 3; i++) A.noise(0.03, 0.06, 2500 + Math.random() * 2000, 'bandpass', i * 0.06, 5); A.tone(900, 0.18, 'triangle', 0.03, 300); } },
    a_gust: { label: 'A gust', grp: 'World: creatures and the land', bus: 'amb', pv: 0.15, max: 1, fn: function (A) { A.rise = 1; A.sweep(1.0, 0.1, 400, 1400, 'bandpass', 0, 2); A.rise = 0; A.sweep(1.0, 0.1, 1400, 500, 'bandpass', 0.95, 2); } },
    a_lava: { label: 'Lava bubble', grp: 'World: creatures and the land', bus: 'amb', pv: 0.25, max: 2, fn: function (A) { A.tone(90, 0.12, 'sine', 0.1, 150); A.noise(0.08, 0.05, 600, 'lowpass', 0.1); } },
    a_crackle: { label: 'Embers crackle', grp: 'World: creatures and the land', bus: 'amb', pv: 0.15, max: 2, fn: function (A) { for (let i = 0; i < 4; i++) A.noise(0.02, 0.05, 3500 + Math.random() * 2500, 'highpass', Math.random() * 0.4); } },
    a_quake: { label: 'The ground grumbles', grp: 'World: creatures and the land', bus: 'amb', pv: 0.1, max: 1, fn: function (A) { A.tone(40, 1.4, 'sine', 0.14, 30); A.noise(1.2, 0.08, 150, 'lowpass'); } },
    a_whisper: { label: 'Whispers', grp: 'World: creatures and the land', bus: 'amb', pv: 0.15, max: 1, fn: function (A) { A.sweep(0.9, 0.05, 1800, 3200, 'bandpass', 0, 8); A.sweep(0.7, 0.04, 3000, 1500, 'bandpass', 0.3, 8); } },
    a_ping: { label: 'Crystal chime', grp: 'World: creatures and the land', bus: 'amb', pv: 0.2, max: 2, fn: function (A) { A.metal(1568, 1.2, 0.028, 0, 1); } },
    a_throb: { label: 'The Blight pulses', grp: 'World: weather', bus: 'amb', pv: 0.04, max: 1, fn: function (A) { A.tone(55, 0.9, 'sine', 0.18, 50); A.tone(82, 0.9, 'sine', 0.08, 76); } },
    a_thunder: { label: 'Thunder', grp: 'World: weather', bus: 'amb', pv: 0.1, max: 2, fn: function (A) { A.noise(0.05, 0.22, 4000, 'highpass'); A.noise(1.6, 0.3, 300, 'lowpass', 0.05); A.tone(50, 1.2, 'sine', 0.25, 28, 0.05); A.noise(1.4, 0.12, 160, 'lowpass', 0.9); } },
    a_patter: { label: 'Raindrops close by', grp: 'World: weather', bus: 'amb', pv: 0.3, max: 3, fn: function (A) { for (let i = 0; i < 3; i++) A.noise(0.03, 0.02, 1200 + Math.random() * 1400, 'bandpass', Math.random() * 0.25, 1.5); } },
    st_dirt: { label: 'Footsteps: dirt road', grp: 'World: the march', bus: 'amb', pv: 0.2, max: 5, fn: function (A) { A.noise(0.07, 0.22, 420, 'lowpass', 0, 0.7); A.sweep(0.06, 0.04, 1300, 800, 'bandpass', 0.006, 0.9); } },
    st_mud: { label: 'Footsteps: mud', grp: 'World: the march', bus: 'amb', pv: 0.2, max: 5, fn: function (A) { A.sweep(0.09, 0.18, 300, 900, 'lowpass', 0, 3); A.noise(0.04, 0.04, 1200, 'bandpass', 0.05, 2); } },
    st_stone: { label: 'Footsteps: stone', grp: 'World: the march', bus: 'amb', pv: 0.2, max: 5, fn: function (A) { A.noise(0.05, 0.17, 500, 'lowpass', 0, 0.9); A.sweep(0.06, 0.06, 1000, 700, 'bandpass', 0.004, 1.6); } },
    st_snow: { label: 'Footsteps: snow', grp: 'World: the march', bus: 'amb', pv: 0.2, max: 5, fn: function (A) { A.sweep(0.09, 0.14, 2600, 1400, 'bandpass', 0, 2.5); } },
    a_gear: { label: 'Gear and harness', grp: 'World: the march', bus: 'amb', pv: 0.3, max: 2, fn: function (A) { A.metal(2600 + Math.random() * 1200, 0.06, 0.007); A.metal(3400, 0.05, 0.005, 0.07); } },
    // ---- the land strikes: what is heard coming before it lands (A.arg: how long it is in the air)
    hz_vent: { label: 'Incoming: lava bomb', grp: 'World: the land strikes', pv: 0.06, max: 2, fn: function (A) { const d = A.arg || 1.7; A.rise = 1; A.sweep(d, 0.2, 300, 2000, 'bandpass', 0, 0.8); A.tone(700, d, 'sawtooth', 0.03, 250); A.rise = 0; } },
    hz_blizzard: { label: 'Incoming: great snowball', grp: 'World: the land strikes', pv: 0.06, max: 2, fn: function (A) { const d = A.arg || 1.8; A.rise = 1; A.sweep(d, 0.2, 2500, 900, 'bandpass', 0, 3); A.tone(1200, d, 'sine', 0.035, 500); A.rise = 0; } },
    hz_web: { label: 'Incoming: silk', grp: 'World: the land strikes', pv: 0.08, max: 2, fn: function (A) { const d = A.arg || 1.4; A.rise = 1; A.sweep(d, 0.14, 5000, 2500, 'bandpass', 0, 4); A.rise = 0; } },
    hz_gas: { label: 'Incoming: marsh gas', grp: 'World: the land strikes', pv: 0.08, max: 2, fn: function (A) { const d = A.arg || 1.5; A.rise = 1; A.tone(500, d, 'sine', 0.06, 220); A.sweep(d, 0.1, 1200, 600, 'bandpass', 0, 5); A.rise = 0; } },
    hz_grave: { label: 'Incoming: restless skull', grp: 'World: the land strikes', pv: 0.08, max: 2, fn: function (A) { const d = A.arg || 1.8; A.rise = 1; A.tone(900, d, 'sine', 0.06, 300); A.tone(1350, d, 'sine', 0.03, 450); A.rise = 0; } },
    hz_rift: { label: 'Incoming: shard of sky', grp: 'World: the land strikes', pv: 0.06, max: 2, fn: function (A) { const d = A.arg || 1.5; A.rise = 1; A.tone(800, d, 'sawtooth', 0.04, 120); A.tone(840, d, 'sawtooth', 0.03, 126); A.sweep(d, 0.1, 4000, 500, 'bandpass', 0, 3); A.rise = 0; } },
    hz_spores: { label: 'Incoming: spore puffball', grp: 'World: the land strikes', pv: 0.08, max: 2, fn: function (A) { const d = A.arg || 1.5; A.rise = 1; A.sweep(d, 0.08, 500, 1300, 'bandpass', 0, 1.2); A.tone(240, d, 'sine', 0.035, 170); A.rise = 0; for (let i = 0; i < 4; i++) A.sweep(0.22, 0.045, 1500, 600, 'bandpass', d * (0.1 + i * 0.22), 1.5); } },
    hz_grassfire: { label: 'Incoming: burning tumbleweed', grp: 'World: the land strikes', pv: 0.06, max: 2, fn: function (A) { const d = A.arg || 1.6; A.rise = 1; A.sweep(d, 0.13, 300, 1400, 'bandpass', 0, 0.7); A.rise = 0; for (let i = 0; i < 10; i++) A.noise(0.02, 0.04 + Math.random() * 0.05, 2500 + Math.random() * 3000, 'highpass', d * Math.sqrt(Math.random())); } },
    hz_wards: { label: 'Incoming: ward-stone', grp: 'World: the land strikes', pv: 0.06, max: 2, fn: function (A) { const d = A.arg || 1.8; A.rise = 1; A.tone(520, d, 'sine', 0.035, 1040); A.tone(784, d, 'triangle', 0.016, 1568); A.sweep(d, 0.05, 2000, 5000, 'bandpass', 0, 6); A.rise = 0; A.note('glass', 1318.5, d * 0.55, 0.5, 0.03); A.note('glass', 1568, d * 0.8, 0.5, 0.03); } },
    hz_sinkhole: { label: 'Incoming: dust devil', grp: 'World: the land strikes', pv: 0.08, max: 2, fn: function (A) { const d = A.arg || 1.7; A.rise = 1; A.sweep(d, 0.1, 1500, 3800, 'bandpass', 0, 1.5); A.sweep(d, 0.06, 300, 700, 'bandpass', 0, 1); A.rise = 0; for (let i = 0; i < 5; i++) A.sweep(d / 5 + 0.08, 0.04, 3200, 1400, 'bandpass', i * d / 5, 4); } },
    hz_lightning: { label: 'Incoming: ball lightning', grp: 'World: the land strikes', pv: 0.06, max: 2, fn: function (A) { const d = A.arg || 1.5; A.rise = 1; A.tone(100, d, 'sawtooth', 0.035, 200); A.tone(104, d, 'square', 0.015, 208); A.sweep(d, 0.05, 1800, 6000, 'bandpass', 0, 5); A.rise = 0; for (let i = 0; i < 6; i++) A.noise(0.015, 0.05, 5000, 'highpass', Math.random() * d); } },
    hz_glamour: { label: 'Incoming: fey moth', grp: 'World: the land strikes', pv: 0.1, max: 2, fn: function (A) { const d = A.arg || 1.6; A.rise = 1; A.tone(1320, d, 'sine', 0.022, 1580); A.tone(1335, d, 'sine', 0.022, 1600); A.rise = 0; A.note('bell', 1760, d * 0.35, 0.6, 0.025); A.note('bell', 2093, d * 0.65, 0.6, 0.022); for (let i = 0; i < 4; i++) A.sweep(0.12, 0.025, 4000, 2500, 'bandpass', d * (0.15 + i * 0.2), 5); } },
    // ---- explosions, one for each family of blast
    bfire: { label: 'Blast: fire', grp: 'Explosions', pv: 0.08, max: 3, fn: function (A) { A.noise(0.45, 0.4, 700, 'lowpass'); A.sweep(0.35, 0.14, 2500, 300, 'bandpass'); A.tone(95, 0.3, 'sine', 0.3, 38); for (let i = 0; i < 4; i++) A.noise(0.03, 0.08, 3000 + Math.random() * 2000, 'highpass', 0.08 + i * 0.07 + Math.random() * 0.03); } },
    bslam: { label: 'Blast: ground slam', grp: 'Explosions', pv: 0.08, max: 3, fn: function (A) { A.tone(70, 0.35, 'sine', 0.4, 28); A.noise(0.25, 0.3, 300, 'lowpass'); for (let i = 0; i < 3; i++) A.noise(0.04, 0.1, 1200 + Math.random() * 800, 'bandpass', 0.06 + i * 0.06, 2); } },
    bfrost: { label: 'Blast: frost', grp: 'Explosions', pv: 0.06, max: 3, fn: function (A) { A.noise(0.3, 0.2, 600, 'lowpass'); A.metal(2400, 0.4, 0.06); A.tone(1800, 0.2, 'sine', 0.04, 900); for (let i = 0; i < 5; i++) A.noise(0.03, 0.09, 4000 + Math.random() * 3000, 'bandpass', 0.03 + i * 0.045, 5); } },
    broots: { label: 'Blast: roots', grp: 'Explosions', pv: 0.1, max: 3, fn: function (A) { A.tone(110, 0.3, 'sawtooth', 0.08, 70); A.sweep(0.3, 0.12, 300, 1200, 'bandpass', 0, 3); A.noise(0.2, 0.2, 400, 'lowpass'); for (let i = 0; i < 3; i++) A.noise(0.03, 0.1, 700 + Math.random() * 500, 'bandpass', 0.05 + i * 0.07, 4); } },
    bholy: { label: 'Blast: holy', grp: 'Explosions', pv: 0.03, max: 2, fn: function (A) { A.metal(660, 0.9, 0.09, 0, 1); A.tone(990, 0.6, 'sine', 0.06); A.sweep(0.5, 0.06, 3000, 9000, 'highpass'); A.tone(130, 0.3, 'sine', 0.2, 60); } },
    bgrave: { label: 'Blast: grave', grp: 'Explosions', pv: 0.08, max: 2, fn: function (A) { A.tone(60, 0.5, 'sine', 0.3, 35); A.noise(0.4, 0.22, 260, 'lowpass'); A.tone(180, 0.5, 'sawtooth', 0.04, 90); for (let i = 0; i < 4; i++) A.noise(0.02, 0.1, 1800 + Math.random() * 1500, 'bandpass', 0.1 + i * 0.05, 5); } },
    bvoid: { label: 'Blast: void', grp: 'Explosions', pv: 0.08, max: 2, fn: function (A) { A.tone(220, 0.6, 'sawtooth', 0.09, 40); A.tone(233, 0.6, 'sawtooth', 0.07, 42); A.sweep(0.6, 0.1, 3000, 150, 'bandpass', 0, 2.5); A.tone(55, 0.5, 'sine', 0.3, 30); } },
    bsplash: { label: 'Blast: acid or gas', grp: 'Explosions', pv: 0.1, max: 3, fn: function (A) { A.noise(0.25, 0.22, 900, 'lowpass'); for (let i = 0; i < 4; i++) { const f = 300 + Math.random() * 500; A.tone(f, 0.05, 'sine', 0.08, f * 2, 0.04 + i * 0.05); } A.sweep(0.3, 0.08, 1500, 5000, 'bandpass', 0.05, 2); } },
    bweb: { label: 'Blast: web', grp: 'Explosions', pv: 0.1, max: 3, fn: function (A) { A.sweep(0.18, 0.12, 3000, 800, 'bandpass', 0, 2); A.tone(500, 0.12, 'triangle', 0.06, 250); A.noise(0.08, 0.1, 500, 'lowpass'); } },
    btime: { label: 'Blast: time', grp: 'Explosions', pv: 0.04, max: 2, fn: function (A) { A.tone(880, 0.5, 'sine', 0.07, 440); A.tone(1320, 0.5, 'sine', 0.05, 660, 0.05); A.metal(1200, 0.5, 0.04, 0, 1); A.sweep(0.5, 0.05, 6000, 800, 'bandpass', 0, 4); } },
    bspore: { label: 'Blast: spores', grp: 'Explosions', pv: 0.1, max: 3, fn: function (A) { A.noise(0.35, 0.26, 450, 'lowpass'); A.tone(130, 0.25, 'sine', 0.16, 70); A.sweep(0.6, 0.07, 700, 2600, 'bandpass', 0.06, 1.2); for (let i = 0; i < 3; i++) A.sweep(0.25, 0.04, 1800, 700, 'bandpass', 0.15 + i * 0.12, 1.5); } },
    bgrass: { label: 'Blast: grass fire', grp: 'Explosions', pv: 0.08, max: 3, fn: function (A) { A.sweep(0.3, 0.22, 180, 900, 'bandpass', 0, 0.7); A.noise(0.6, 0.22, 800, 'lowpass', 0.03); A.tone(75, 0.35, 'sine', 0.25, 38); for (let i = 0; i < 7; i++) A.noise(0.025, 0.07, 2500 + Math.random() * 3000, 'highpass', 0.1 + i * 0.09 + Math.random() * 0.05); } },
    bward: { label: 'Blast: ward-stone', grp: 'Explosions', pv: 0.08, max: 2, fn: function (A) { A.noise(0.16, 0.3, 1600, 'bandpass', 0, 0.8); A.tone(90, 0.25, 'sine', 0.22, 45); for (let i = 0; i < 5; i++) A.noise(0.03, 0.1, 1800 + Math.random() * 2200, 'bandpass', 0.03 + i * 0.05, 3); A.metal(1320, 0.7, 0.05, 0.02, true); A.tone(2640, 0.4, 'sine', 0.025, 2600, 0.05); } },
    bsink: { label: 'Blast: sinkhole', grp: 'Explosions', pv: 0.06, max: 2, fn: function (A) { A.tone(52, 0.8, 'sine', 0.35, 26); A.noise(0.7, 0.26, 240, 'lowpass'); A.sweep(0.9, 0.1, 4000, 1200, 'bandpass', 0.08, 1.5); A.sweep(0.5, 0.06, 900, 300, 'bandpass', 0.3, 1); } },
    bbolt: { label: 'Blast: lightning', grp: 'Explosions', pv: 0.06, max: 2, fn: function (A) { A.noise(0.07, 0.5, 3500, 'highpass'); A.noise(0.14, 0.32, 1400, 'bandpass', 0.015, 0.7); A.tone(58, 0.9, 'sine', 0.3, 30, 0.04); A.noise(1.1, 0.24, 180, 'lowpass', 0.06); for (let i = 0; i < 3; i++) A.noise(0.02, 0.1, 6000, 'highpass', 0.03 + i * 0.04); } },
    bglamour: { label: 'Blast: glamour', grp: 'Explosions', pv: 0.1, max: 3, fn: function (A) { A.tone(700, 0.1, 'sine', 0.12, 1500); A.noise(0.1, 0.12, 2500, 'bandpass', 0, 1); for (let i = 0; i < 7; i++) { const f = 1800 + Math.random() * 2600; A.tone(f, 0.14, 'sine', 0.03, f * 1.02, 0.04 + i * 0.045); } A.note('bell', 1568, 0.05, 0.7, 0.03); A.note('bell', 2093, 0.1, 0.7, 0.025); } },
    rumble: { label: 'A big blast: the deep part underneath', grp: 'Explosions', pv: 0.06, max: 2, fn: function (A) { A.tone(48, 0.8, 'sine', 0.4, 24); A.noise(0.8, 0.3, 220, 'lowpass'); } },
    beamup: { label: 'A beam gathers', grp: 'Explosions', pv: 0.05, max: 2, fn: function (A) { A.tone(180, 0.9, 'sawtooth', 0.05, 900); A.sweep(0.9, 0.06, 500, 5000, 'bandpass', 0, 3); } },
    // ---- abilities
    acharge: { label: 'Ability: a charge', grp: 'Abilities', pv: 0.08, max: 2, fn: function (A) { A.sweep(0.4, 0.12, 300, 1800, 'bandpass', 0, 1); for (let i = 0; i < 5; i++) A.tone(90, 0.05, 'sine', 0.16, 50, i * 0.07); } },
    awar: { label: 'Ability: war cry or song', grp: 'Abilities', pv: 0.05, max: 2, fn: function (A) { A.tone(196, 0.5, 'sawtooth', 0.1, 220); A.tone(294, 0.5, 'sawtooth', 0.07, 330, 0.03); A.noise(0.3, 0.1, 1000, 'bandpass', 0, 0.8); } },
    // the bard's Crescendo: a strum of the lute, down and lightly back up, on a chord picked at random
    abard: { label: 'Ability: the bard\'s Crescendo', grp: 'Abilities', pv: 0.02, max: 1, fn: function (A) {
      const ch = [[98, 123.47, 146.83, 196, 246.94, 392], [130.81, 164.81, 196, 261.63, 329.63], [146.83, 220, 293.66, 369.99], [82.41, 123.47, 164.81, 196, 246.94, 329.63]][Math.floor(Math.random() * 4)];
      A.noise(0.03, 0.05, 2600, 'highpass', 0, 0.7);                                                      // the pick across the strings
      ch.forEach(function (f, i) { A.note('lute', f, i * 0.022, 0.95 - i * 0.05, 0.075); });
      ch.slice(-3).reverse().forEach(function (f, i) { A.note('lute', f, 0.24 + i * 0.018, 0.6, 0.038); });
    } },
    asummon: { label: 'Ability: summoning', grp: 'Abilities', pv: 0.06, max: 2, fn: function (A) { A.tone(110, 0.6, 'sawtooth', 0.07, 330); A.tone(165, 0.6, 'sine', 0.07, 495, 0.05); A.sweep(0.6, 0.07, 400, 3000, 'bandpass', 0, 3); } },
    awhip: { label: 'Ability: roots, net or tongue lash out', grp: 'Abilities', pv: 0.1, max: 2, fn: function (A) { A.sweep(0.16, 0.12, 500, 4000, 'bandpass', 0, 2); A.noise(0.03, 0.16, 3500, 'highpass', 0.15); } },
    afire: { label: 'Ability: fire unleashed', grp: 'Abilities', pv: 0.08, max: 2, fn: function (A) { A.sweep(0.5, 0.16, 300, 2400, 'bandpass', 0, 0.7); A.tone(120, 0.4, 'sawtooth', 0.06, 70); A.noise(0.4, 0.14, 500, 'lowpass'); } },
    adash: { label: 'Ability: a sudden strike', grp: 'Abilities', pv: 0.1, max: 3, fn: function (A) { A.sweep(0.1, 0.13, 1500, 7000, 'bandpass', 0, 1.5); A.metal(2200, 0.1, 0.04, 0.06); } },
    // the healing spells: plucked strings running up a scale, the low string under them, a glint where the run ends.
    // "Harp Run", the user's pick of five (2026-12-17). It is the whole sound of a spell's heal: the ding of each soldier
    // it mends (heal) keeps quiet under it, see fx
    aheal: { label: 'Ability: healing magic', grp: 'Abilities', pv: 0.02, max: 2, fn: function (A) {
      const F = [587, 659, 740, 880, 988, 1175];
      for (let i = 0; i < F.length; i++) A.tone(F[i], 0.55 - i * 0.04, 'triangle', 0.028 + i * 0.0024, 0, i * 0.034);
      A.tone(294, 0.5, 'sine', 0.017);
      A.tone(2350, 0.4, 'sine', 0.008, 0, 0.2); } },
    afrost: { label: 'Ability: frost magic', grp: 'Abilities', pv: 0.06, max: 2, fn: function (A) { A.sweep(0.3, 0.1, 8000, 1500, 'bandpass', 0, 3); A.metal(1900, 0.3, 0.05); A.tone(1400, 0.25, 'sine', 0.04, 700); } },
    adark: { label: 'Ability: hex, scream or warp', grp: 'Abilities', pv: 0.08, max: 2, fn: function (A) { A.tone(330, 0.5, 'sawtooth', 0.06, 160); A.tone(349, 0.5, 'sine', 0.06, 170); A.sweep(0.5, 0.07, 2500, 500, 'bandpass', 0, 5); } },
    ashield: { label: 'Ability: shields up', grp: 'Abilities', pv: 0.05, max: 2, fn: function (A) { A.metal(600, 0.3, 0.08); A.tone(150, 0.12, 'sine', 0.2, 80); A.noise(0.05, 0.14, 1200, 'lowpass'); } },
    apoof: { label: 'Vanishing or appearing', grp: 'Abilities', pv: 0.12, max: 2, fn: function (A) { A.sweep(0.16, 0.1, 2500, 500, 'bandpass', 0, 1); A.tone(600, 0.1, 'sine', 0.04, 200); } },
    // ---- the satchel: each item sounds like what it does
    i_draught: { label: 'Healing Scroll', grp: 'Items: in battle', pv: 0.02, max: 2, flat: 1, fn: function (A) { A.tone(240, 0.06, 'sine', 0.12, 420); A.tone(260, 0.06, 'sine', 0.12, 460, 0.09); [523, 659, 784, 1047].forEach(function (f, i) { A.tone(f, 0.2, 'sine', 0.08, 0, 0.18 + i * 0.07); }); } },
    i_warhorn: { label: 'War Horn', grp: 'Items: in battle', pv: 0.02, max: 2, flat: 1, fn: function (A) { A.tone(147, 0.8, 'sawtooth', 0.14, 155); A.tone(220, 0.8, 'sawtooth', 0.09, 233, 0.04); A.tone(294, 0.6, 'triangle', 0.06, 0, 0.18); A.noise(0.6, 0.06, 900, 'bandpass', 0, 0.7); } },
    i_ironbark: { label: 'Mending Scroll', grp: 'Items: in battle', pv: 0.03, max: 2, flat: 1, fn: function (A) { A.tone(120, 0.22, 'sawtooth', 0.08, 85); A.sweep(0.22, 0.1, 400, 900, 'bandpass', 0, 4); A.metal(500, 0.3, 0.08, 0.2); A.noise(0.08, 0.18, 700, 'lowpass', 0.2); } },
    i_quickoil: { label: 'Quickening Oil', grp: 'Items: in battle', pv: 0.03, max: 2, flat: 1, fn: function (A) { for (let i = 0; i < 4; i++) A.tone(500 + i * 120, 0.09, 'triangle', 0.08, 1500 + i * 300, i * 0.06); A.sweep(0.3, 0.07, 1500, 8000, 'bandpass', 0, 2); } },
    i_aegis: { label: 'Aegis Scroll', grp: 'Items: in battle', pv: 0.02, max: 2, flat: 1, fn: function (A) { A.metal(784, 0.9, 0.08, 0, 1); A.tone(196, 0.7, 'sine', 0.12); A.tone(294, 0.7, 'sine', 0.07, 0, 0.05); A.sweep(0.5, 0.05, 2000, 8000, 'highpass'); } },
    i_bloodwine: { label: 'Blood Wine', grp: 'Items: in battle', pv: 0.03, max: 2, flat: 1, fn: function (A) { A.tone(110, 0.14, 'sine', 0.28, 70); A.tone(110, 0.16, 'sine', 0.24, 65, 0.2); A.tone(233, 0.6, 'sawtooth', 0.05, 220, 0.05); A.tone(240, 0.06, 'sine', 0.08, 380); } },
    i_berserk: { label: 'Berserker Brew', grp: 'Items: in battle', pv: 0.04, max: 2, flat: 1, fn: function (A) { A.tone(130, 0.55, 'sawtooth', 0.14, 85); A.tone(138, 0.55, 'sawtooth', 0.1, 92); A.noise(0.45, 0.2, 900, 'bandpass', 0, 0.7); A.tone(70, 0.2, 'sine', 0.3, 35); } },
    i_salts: { label: 'Smelling Salts', grp: 'Items: in battle', pv: 0.03, max: 2, flat: 1, fn: function (A) { A.sweep(0.22, 0.1, 5000, 9000, 'highpass'); A.tone(440, 0.3, 'sine', 0.1, 1320, 0.12); } },
    i_fireflask: { label: 'Fire Flasks', grp: 'Items: in battle', pv: 0.04, max: 2, flat: 1, fn: function (A) { A.noise(0.1, 0.12, 2600, 'bandpass', 0, 1.2); A.sweep(0.42, 0.24, 300, 2600, 'bandpass', 0.08, 0.9); A.noise(0.7, 0.2, 520, 'lowpass', 0.12); A.tone(80, 0.5, 'sine', 0.2, 48, 0.1); for (let i = 0; i < 9; i++) A.noise(0.025, 0.09, 3500 + Math.random() * 3500, 'highpass', 0.3 + i * 0.06 + Math.random() * 0.03); } },
    i_frostbomb: { label: 'Frost Bomb', grp: 'Items: in battle', pv: 0.03, max: 2, flat: 1, fn: function (A) { A.sweep(0.6, 0.14, 5200, 900, 'bandpass', 0, 1.6); A.noise(0.5, 0.07, 6500, 'highpass', 0.05); for (let i = 0; i < 8; i++) A.noise(0.02, 0.08, 5000 + Math.random() * 3500, 'bandpass', 0.12 + i * 0.055 + Math.random() * 0.02, 7); A.metal(2900, 0.7, 0.07, 0.18, 1); A.metal(3900, 0.5, 0.045, 0.34, 1); A.tone(2200, 0.4, 'sine', 0.04, 1500, 0.2); } },
    i_thunder: { label: 'Thunder Rune', grp: 'Items: in battle', pv: 0.04, max: 2, flat: 1, fn: function (A) { A.noise(0.05, 0.4, 5000, 'highpass'); A.noise(0.6, 0.4, 500, 'lowpass', 0.02); A.tone(60, 0.7, 'sine', 0.4, 28, 0.02); for (let i = 0; i < 5; i++) A.noise(0.03, 0.14, 3000 + Math.random() * 3000, 'bandpass', 0.06 + i * 0.05, 4); A.noise(0.9, 0.16, 180, 'lowpass', 0.3); } },
    i_holywater: { label: 'Holy Water', grp: 'Items: in battle', pv: 0.02, max: 2, flat: 1, fn: function (A) { A.noise(0.2, 0.16, 2500, 'bandpass', 0, 1); A.sweep(0.25, 0.08, 1500, 5000, 'bandpass', 0.03, 2); A.metal(880, 0.9, 0.08, 0.25, 1); A.tone(1320, 0.6, 'sine', 0.05, 0, 0.25); } },
    i_bandage: { label: 'Bandages and field kits', grp: 'Items: in camp', pv: 0.05, max: 2, flat: 1, fn: function (A) { A.sweep(0.22, 0.1, 1500, 4000, 'bandpass', 0, 1.5); A.sweep(0.22, 0.09, 1800, 4500, 'bandpass', 0.2, 1.5); A.tone(523, 0.2, 'sine', 0.06, 0, 0.36); } },
    // ---- melee, by what does the hitting
    slash: { label: 'Blade: sword or dagger slash', grp: 'Melee', pv: 0.09, max: 4, fn: function (A) { A.sweep(0.09, 0.12, 5200, 1800, 'bandpass', 0, 1.2); A.metal(1900, 0.12, 0.05); } },
    stab: { label: 'Point: spear or lance thrust', grp: 'Melee', pv: 0.09, max: 3, fn: function (A) { A.sweep(0.05, 0.1, 3000, 6000, 'bandpass', 0, 1.5); A.noise(0.045, 0.13, 900, 'lowpass', 0.02); } },
    chop: { label: 'Axe or halberd chop', grp: 'Melee', pv: 0.09, max: 3, fn: function (A) { A.sweep(0.08, 0.12, 3000, 900, 'bandpass', 0, 1.2); A.tone(140, 0.09, 'sine', 0.2, 60, 0.03); A.noise(0.06, 0.14, 700, 'lowpass', 0.03); } },
    thud: { label: 'Blunt: hammer, staff or fist', grp: 'Melee', pv: 0.1, max: 4, fn: function (A) { A.tone(120, 0.12, 'sine', 0.28, 45); A.noise(0.07, 0.18, 600, 'lowpass'); } },
    smash: { label: 'A giant or golem strikes', grp: 'Melee', pv: 0.1, max: 2, fn: function (A) { A.tone(80, 0.22, 'sine', 0.36, 32); A.noise(0.16, 0.26, 400, 'lowpass'); A.noise(0.05, 0.1, 2000, 'bandpass', 0, 1); } },
    claw: { label: 'Claws or fangs', grp: 'Melee', pv: 0.12, max: 4, fn: function (A) { A.sweep(0.045, 0.13, 2600, 4200, 'bandpass', 0, 3); A.sweep(0.045, 0.12, 2400, 4000, 'bandpass', 0.05, 3); A.noise(0.05, 0.1, 500, 'lowpass', 0.02); } },
    clank: { label: 'The blow lands on armour', grp: 'Melee', pv: 0.12, max: 3, fn: function (A) { A.metal(1400, 0.18, 0.08); A.noise(0.03, 0.1, 3500, 'highpass'); } },
    block: { label: 'Blocked by a guard', grp: 'Melee', pv: 0.08, max: 2, fn: function (A) { A.tone(190, 0.07, 'square', 0.08, 150); A.metal(700, 0.16, 0.07); A.noise(0.05, 0.14, 900, 'lowpass'); } },
    crit: { label: 'Critical hit', grp: 'Melee', pv: 0.05, max: 2, fn: function (A) { A.metal(2600, 0.25, 0.07); A.tone(160, 0.14, 'sine', 0.3, 50); A.noise(0.05, 0.18, 3000, 'bandpass', 0, 1); } },
    whiff: { label: 'A miss', grp: 'Melee', pv: 0.15, max: 2, fn: function (A) { A.sweep(0.14, 0.12, 900, 2800, 'bandpass', 0, 1.5); } },
    swing: { label: 'A wide cleaving swing', grp: 'Melee', pv: 0.1, max: 2, fn: function (A) { A.sweep(0.2, 0.16, 500, 2400, 'bandpass', 0, 1); } },
    arrowhit: { label: 'A missile strikes home', grp: 'Melee', pv: 0.12, max: 3, fn: function (A) { A.noise(0.025, 0.17, 2400, 'bandpass', 0, 2); A.tone(300, 0.04, 'triangle', 0.08, 180); } },
    // ---- missiles loosed
    bow: { label: 'Bow', grp: 'Missiles', pv: 0.08, max: 4, fn: function (A) { A.tone(330, 0.09, 'triangle', 0.1, 150); A.sweep(0.12, 0.06, 2500, 5500, 'bandpass', 0.01, 1.2); } },
    xbow: { label: 'Crossbow or ballista', grp: 'Missiles', pv: 0.08, max: 3, fn: function (A) { A.noise(0.02, 0.16, 2500, 'bandpass', 0, 2); A.tone(220, 0.05, 'square', 0.07, 110); A.sweep(0.1, 0.05, 3000, 6000, 'highpass', 0.02); } },
    toss: { label: 'Something thrown: stone, javelin, web', grp: 'Missiles', pv: 0.12, max: 3, fn: function (A) { A.sweep(0.16, 0.13, 700, 2200, 'bandpass', 0, 1.4); } },
    gun: { label: 'Gun, cannon or bomb', grp: 'Missiles', pv: 0.08, max: 2, fn: function (A) { A.noise(0.22, 0.3, 900, 'lowpass'); A.tone(110, 0.14, 'sine', 0.3, 40); A.noise(0.03, 0.15, 4000, 'highpass'); } },
    sfire: { label: 'Spell: fire', grp: 'Spells', pv: 0.08, max: 3, fn: function (A) { A.sweep(0.28, 0.12, 400, 1800, 'bandpass', 0, 0.8); A.tone(160, 0.2, 'sawtooth', 0.05, 90); } },
    sice: { label: 'Spell: ice', grp: 'Spells', pv: 0.06, max: 3, fn: function (A) { A.metal(2100, 0.3, 0.05); A.tone(1600, 0.18, 'sine', 0.05, 2400); A.sweep(0.1, 0.04, 6000, 8000, 'highpass'); } },
    sarcane: { label: 'Spell: arcane', grp: 'Spells', pv: 0.06, max: 3, fn: function (A) { A.tone(520, 0.2, 'triangle', 0.09, 1100); A.tone(780, 0.2, 'sine', 0.05, 1650, 0.03); } },
    sspark: { label: 'Spell: lightning', grp: 'Spells', pv: 0.1, max: 3, fn: function (A) { for (let i = 0; i < 3; i++) A.noise(0.03, 0.1, 3000 + Math.random() * 2500, 'bandpass', i * 0.035, 4); A.tone(1400, 0.08, 'square', 0.04, 500); } },
    sshadow: { label: 'Spell: shadow or void', grp: 'Spells', pv: 0.08, max: 3, fn: function (A) { A.tone(260, 0.3, 'sawtooth', 0.07, 70); A.sweep(0.3, 0.07, 1500, 300, 'bandpass', 0, 2); } },
    sholy: { label: 'Spell: holy', grp: 'Spells', pv: 0.03, max: 2, fn: function (A) { A.metal(880, 0.5, 0.06, 0, 1); A.tone(1320, 0.3, 'sine', 0.05); } },
    sacid: { label: 'Spell: acid or gas', grp: 'Spells', pv: 0.1, max: 3, fn: function (A) { A.tone(300, 0.06, 'sine', 0.1, 700); A.tone(380, 0.06, 'sine', 0.08, 820, 0.07); A.noise(0.1, 0.05, 1800, 'bandpass', 0.02, 3); } },
    // ---- how things die
    dhuman: { label: 'Death: a man', grp: 'Deaths', pv: 0.12, max: 3, fn: function (A) { A.tone(170, 0.22, 'sawtooth', 0.09, 80); A.noise(0.12, 0.14, 350, 'lowpass', 0.05); } },
    dbeast: { label: 'Death: a beast', grp: 'Deaths', pv: 0.14, max: 3, fn: function (A) { A.tone(520, 0.2, 'sawtooth', 0.07, 180); A.tone(540, 0.2, 'square', 0.03, 190); A.noise(0.1, 0.1, 400, 'lowpass', 0.08); } },
    dundead: { label: 'Death: the undead', grp: 'Deaths', pv: 0.12, max: 3, fn: function (A) { for (let i = 0; i < 5; i++) A.noise(0.02, 0.11, 1800 + Math.random() * 1600, 'bandpass', i * 0.035 + Math.random() * 0.02, 5); A.tone(90, 0.2, 'sine', 0.1, 50); } },
    dvoid: { label: 'Death: demon or void-thing', grp: 'Deaths', pv: 0.1, max: 3, fn: function (A) { A.tone(300, 0.35, 'sawtooth', 0.08, 40); A.tone(317, 0.35, 'sawtooth', 0.06, 43); A.sweep(0.3, 0.06, 2400, 200, 'bandpass', 0, 3); } },
    dghost: { label: 'Death: spirit or fey', grp: 'Deaths', pv: 0.1, max: 2, fn: function (A) { A.tone(700, 0.45, 'sine', 0.06, 300); A.tone(1050, 0.45, 'sine', 0.03, 450); A.sweep(0.4, 0.04, 3000, 800, 'bandpass'); } },
    dstone: { label: 'Death: golem or tree', grp: 'Deaths', pv: 0.1, max: 2, fn: function (A) { A.noise(0.3, 0.24, 500, 'lowpass'); for (let i = 0; i < 4; i++) A.noise(0.03, 0.12, 900 + Math.random() * 900, 'bandpass', 0.05 + i * 0.05, 3); A.tone(70, 0.2, 'sine', 0.2, 35); } },
    dlarge: { label: 'Death: something huge', grp: 'Deaths', pv: 0.1, max: 2, fn: function (A) { A.tone(75, 0.4, 'sine', 0.34, 30); A.noise(0.3, 0.24, 350, 'lowpass'); A.tone(130, 0.3, 'sawtooth', 0.06, 60); } },
    hurt: { label: 'A soldier is hurt', grp: 'Melee', pv: 0.06, max: 4, fn: function (A) { A.tone(150, 0.1, 'sine', 0.24, 70); A.noise(0.07, 0.2, 500, 'lowpass'); A.tone(210, 0.12, 'sawtooth', 0.05, 140, 0.02); } },
    cast: { label: 'Ability cast', grp: 'Spells', pv: 0.06, max: 3, fn: function (A) { A.tone(440, 0.16, 'triangle', 0.07, 880); A.sweep(0.2, 0.08, 1200, 4000, 'bandpass', 0, 2); } },
    boom: { label: 'Explosion', grp: 'Explosions', pv: 0.06, max: 3, fn: function (A) { A.noise(0.4, 0.42, 520, 'lowpass'); A.tone(90, 0.3, 'sine', 0.3, 38); } },
    bigboom: { label: 'Large explosion', grp: 'Explosions', pv: 0.06, max: 2, fn: function (A) { A.noise(0.8, 0.6, 380, 'lowpass'); A.tone(70, 0.6, 'sine', 0.45, 28); } },
    // a soldier mended by anything but a spell (a draught, a healing zone, a relic): the last two strings of the healing
    // spells' harp run
    heal: { label: 'Heal', grp: 'Soldiers', pv: 0, max: 2, flat: 1, fn: function (A) { A.tone(988, 0.34, 'triangle', 0.025); A.tone(1175, 0.3, 'triangle', 0.022, 0, 0.034); } },
    coin: { label: 'Gold picked up', grp: 'Interface', pv: 0, max: 3, flat: 1, fn: function (A) { A.metal(3200, 0.08, 0.035); A.metal(4100, 0.1, 0.03, 0.05); } },
    loot: { label: 'Loot found', grp: 'Interface', pv: 0, max: 2, flat: 1, fn: function (A) { A.noise(0.02, 0.12, 2000, 'bandpass'); A.tone(150, 0.2, 'sawtooth', 0.03, 190, 0.03); [784, 988, 1175, 1568].forEach(function (f, i) { A.tone(f, 0.14, 'triangle', 0.09, 0, 0.2 + i * 0.07); }); A.metal(1568, 0.8, 0.04, 0.45, 1); } },
    death: { label: 'A foe dies', grp: 'Deaths', pv: 0.06, max: 4, fn: function (A) { A.noise(0.14, 0.22, 300, 'lowpass'); } },
    down: { label: 'A soldier goes down', grp: 'Soldiers', pv: 0.06, max: 2, fn: function (A) { A.tone(110, 0.18, 'sine', 0.3, 45); A.noise(0.14, 0.2, 400, 'lowpass'); A.tone(294, 0.5, 'triangle', 0.1, 147, 0.08); A.tone(220, 0.6, 'triangle', 0.07, 110, 0.14); } },
    lost: { label: 'A soldier is lost', grp: 'Soldiers', pv: 0, max: 2, flat: 1, fn: function (A) { A.tone(220, 0.7, 'triangle', 0.16, 70); A.tone(165, 0.9, 'sine', 0.12, 60, 0.1); } },
    levelup: { label: 'Level up', grp: 'Soldiers', pv: 0, max: 2, flat: 1, fn: function (A) { [523, 659, 784, 1047].forEach((f, i) => A.tone(f, 0.14, 'triangle', 0.09, 0, i * 0.06)); } },
    // a summons called up: the rush of it coming, the weight of it landing, a bright chord as it takes shape
    call: { label: 'A summons called up', grp: 'Soldiers', pv: 0, max: 2, flat: 1, fn: function (A) { A.sweep(0.5, 0.06, 260, 4400, 'bandpass', 0, 2.5); A.tone(98, 0.55, 'sine', 0.13, 49, 0.24); A.noise(0.3, 0.05, 900, 'lowpass', 0.24); [523, 659, 784, 1047, 1319].forEach(function (f, i) { A.tone(f, 0.55, 'triangle', 0.045, 0, 0.22 + i * 0.04); }); A.metal(1047, 1.5, 0.05, 0.24, 1); } },
    // and when it goes: a falling shimmer and a breath of air
    depart: { label: 'A summons departs', grp: 'Soldiers', pv: 0, max: 3, flat: 1, fn: function (A) { [1568, 1319, 1047, 784].forEach(function (f, i) { A.tone(f, 0.4, 'sine', 0.035, f * 1.25, i * 0.08); }); A.sweep(0.7, 0.03, 2400, 9000, 'highpass', 0.05); } },
    // a summons token bought: two bell notes and a glint
    calltoken: { label: 'A summons taken', grp: 'Interface', pv: 0, max: 1, flat: 1, fn: function (A) { A.metal(659, 0.9, 0.06, 0, 1); A.metal(988, 1.1, 0.05, 0.12, 1); A.tone(1319, 0.3, 'triangle', 0.04, 0, 0.16); A.sweep(0.5, 0.03, 3000, 9000, 'highpass', 0.1); } },
    revive: { label: 'Revive', grp: 'Soldiers', pv: 0, max: 2, flat: 1, fn: function (A) { [392, 523, 659, 784, 1047].forEach(function (f, i) { A.tone(f, 0.16, 'triangle', 0.09, 0, i * 0.06); }); A.sweep(0.5, 0.04, 2000, 7000, 'highpass'); } },
    warn: { label: 'Warning', grp: 'Tunes', pv: 0, max: 2, flat: 1, fn: function (A) { A.tone(196, 0.55, 'sawtooth', 0.1, 185); A.tone(294, 0.55, 'sawtooth', 0.06, 280); } },
    boss: { label: 'The lord arrives', grp: 'Tunes', bus: 'music', pv: 0, max: 1, flat: 1, fn: function (A) { A.hit('timp', 0, 0.34); A.hit('timp', 0.35, 0.26); A.hit('timp', 0.7, 0.36); A.note('brass', 73.42, 0, 1.5, 0.16); A.note('brass', 110, 0, 1.5, 0.12); A.note('brass', 146.83, 0.7, 1.1, 0.1); A.note('brass', 155.56, 0.7, 1.1, 0.08); A.note('choir', 220, 0.7, 1.3, 0.07); A.note('choir', 261.63, 0.7, 1.3, 0.05); } },
    champion: { label: 'A champion arrives', grp: 'Tunes', bus: 'music', pv: 0, max: 1, flat: 1, fn: function (A) { A.hit('timp', 0, 0.28); A.note('brass', 146.83, 0, 0.45, 0.12); A.note('brass', 138.59, 0.45, 0.8, 0.12); A.note('brass', 207.65, 0.45, 0.8, 0.07); A.hit('timp', 0.45, 0.22); } },
    charge: { label: 'Item: offensive', grp: 'Tunes', pv: 0, max: 2, flat: 1, fn: function (A) { A.tone(220, 0.5, 'sawtooth', 0.13, 660); A.tone(330, 0.5, 'sawtooth', 0.07, 990, 0.05); } },
    hold: { label: 'Item: defensive', grp: 'Tunes', pv: 0, max: 2, flat: 1, fn: function (A) { A.tone(110, 0.25, 'square', 0.14, 100); A.tone(110, 0.3, 'square', 0.14, 95, 0.18); } },
    regroup: { label: 'Item: rally', grp: 'Tunes', pv: 0, max: 2, flat: 1, fn: function (A) { A.tone(440, 0.14, 'triangle', 0.12); A.tone(587, 0.2, 'triangle', 0.12, 0, 0.13); } },
    click: { label: 'Button', grp: 'Interface', pv: 0, max: 2, flat: 1, fn: function (A) { A.tone(520, 0.03, 'triangle', 0.06, 380); A.noise(0.012, 0.06, 2500, 'bandpass'); } },
    buy: { label: 'Purchase', grp: 'Interface', pv: 0, max: 2, flat: 1, fn: function (A) { A.tone(988, 0.06, 'square', 0.05); A.tone(1319, 0.1, 'square', 0.05, 0, 0.06); } },
    deny: { label: 'Not allowed', grp: 'Interface', pv: 0, max: 2, flat: 1, fn: function (A) { A.tone(180, 0.08, 'triangle', 0.1, 150); A.tone(150, 0.12, 'triangle', 0.1, 120, 0.09); } },
    arrive: { label: 'Arrival at a stop', grp: 'Tunes', pv: 0, max: 2, flat: 1, fn: function (A) { [392, 523, 659, 784].forEach((f, i) => A.tone(f, 0.2, 'triangle', 0.09, 0, i * 0.1)); } },
    begin: { label: 'The march begins', grp: 'Tunes', bus: 'music', pv: 0, max: 1, flat: 1, fn: function (A) { for (let i = 0; i < 6; i++) A.hit('snare', i * 0.07, 0.08 + i * 0.02); A.note('brass', 220, 0.42, 0.2, 0.11); A.note('brass', 293.66, 0.64, 0.2, 0.11); A.note('brass', 440, 0.86, 0.9, 0.12); A.note('brass', 220, 0.86, 0.9, 0.07); A.hit('kick', 0.86, 0.28); } },
    victory: { label: 'A lord falls', grp: 'Tunes', bus: 'music', pv: 0, max: 1, flat: 1, fn: function (A) { [[293.66, 0, 0.16], [293.66, 0.2, 0.16], [369.99, 0.4, 0.18], [440, 0.6, 0.22], [587.33, 0.85, 1.1]].forEach(function (n) { A.note('brass', n[0], n[1], n[2], 0.12); A.note('brass', n[0] / 2, n[1], n[2], 0.07); }); for (const f of [146.83, 185, 220]) A.note('pad', f, 0.85, 1.3, 0.05); A.hit('timp', 0, 0.26); A.hit('timp', 0.6, 0.22); A.hit('timp', 0.85, 0.34); A.hit('snare', 0.85, 0.18); A.note('bell', 1174.66, 0.85, 1.4, 0.05); } },
    over: { label: 'Defeat', grp: 'Tunes', bus: 'music', pv: 0, max: 1, flat: 1, fn: function (A) { [[293.66, 0, 0.7], [261.63, 0.7, 0.7], [233.08, 1.4, 0.7], [220, 2.1, 1.6]].forEach(function (n) { A.note('voice', n[0], n[1], n[2], 0.11); }); for (const f of [146.83, 174.61, 220]) A.note('pad', f, 0, 2.0, 0.045); for (const f of [110, 146.83, 174.61]) A.note('pad', f, 2.1, 1.8, 0.045); A.note('bell', 146.83, 2.1, 2.4, 0.09); A.hit('timp', 2.1, 0.26); } },
    enrage: { label: 'Enrage', grp: 'Explosions', pv: 0.06, max: 2, fn: function (A) { A.tone(110, 0.6, 'sawtooth', 0.14, 240); A.tone(117, 0.6, 'sawtooth', 0.1, 250); A.noise(0.5, 0.18, 800, 'bandpass', 0, 0.7); A.tone(60, 0.25, 'sine', 0.3, 30); } },
    beam: { label: 'Beam fires', grp: 'Explosions', pv: 0.06, max: 2, fn: function (A) { A.tone(900, 0.4, 'sawtooth', 0.1, 120); A.tone(450, 0.4, 'square', 0.05, 60); A.noise(0.35, 0.22, 1500, 'bandpass'); A.tone(70, 0.3, 'sine', 0.3, 35); } },
    biome: { label: 'A new land', grp: 'Tunes', bus: 'music', pv: 0, max: 1, flat: 1, fn: function (A) { [[293.66, 0, 0.22], [329.63, 0.24, 0.22], [349.23, 0.48, 0.22], [440, 0.72, 1.3]].forEach(function (n) { A.note('flute', n[0], n[1], n[2], 0.1); A.note('bell', n[0] * 2, n[1], n[2], 0.04); }); for (const f of [146.83, 174.61, 220]) A.note('pad', f, 0.5, 1.6, 0.05); A.hit('kick', 0.72, 0.22); } },
  };
  SOUNDS.i_sip = Object.assign({}, SOUNDS.i_draught, { label: 'Healing Draught' });      // one soldier's draught sounds like the scroll's
  SOUNDS.i_tonic = Object.assign({}, SOUNDS.i_ironbark, { label: 'Mending Tonic' });     // and one soldier's tonic like the mending scroll
  // which melee sound a weapon makes, and which sound a missile makes as it is loosed
  const WEAPON = { sword: 'slash', dagger: 'slash', lance: 'stab', spear: 'stab', halberd: 'chop', axe: 'chop', hammer: 'thud', staff: 'thud', fist: 'thud', shield: 'thud', banner: 'thud', holy: 'thud', lute: 'thud', coin: 'thud', orb: 'thud', rune: 'thud',
    giant: 'smash', golem: 'smash', tree: 'smash', cannon: 'smash', ballista: 'smash', beast: 'claw', claw: 'claw', spider: 'claw', wing: 'claw', dragon: 'claw', ghost: 'claw', bow: 'thud', xbow: 'thud', sling: 'thud', gun: 'thud', bomb: 'thud' };
  const MISSILE = { arrow: 'bow', bolt: 'xbow', ballista: 'xbow', stone: 'toss', boulder: 'toss', javelin: 'toss', thorn: 'toss', web: 'toss', shot: 'gun', shell: 'gun', bomb: 'gun', fire: 'sfire', fireball: 'sfire', vent: 'sfire', meteor: 'sfire',
    ice: 'sice', blizzard: 'sice', arcane: 'sarcane', orb: 'sarcane', rune: 'sarcane', note: 'sarcane', spark: 'sspark', shadow: 'sshadow', void: 'sshadow', rift: 'sshadow', grave: 'sshadow', holy: 'sholy', acid: 'sacid', gas: 'sacid' };
  const BLAST = { fire: 'bfire', blast: 'bfire', meteor: 'bfire', vent: 'bfire', slam: 'bslam', frost: 'bfrost', blizzard: 'bfrost', roots: 'broots', holy: 'bholy', grave: 'bgrave', vortex: 'bvoid', rift: 'bvoid', acid: 'bsplash', gas: 'bsplash', web: 'bweb', time: 'btime',
    spores: 'bspore', grassfire: 'bgrass', wards: 'bward', sinkhole: 'bsink', lightning: 'bbolt', glamour: 'bglamour', gold: 'bholy' };
  const CAST_BY = { bard: 'abard' };      // a soldier whose ability has a sound of its own
  const ABIL = { charge: 'acharge', warsong: 'awar', warcry: 'awar', bloodrage: 'awar', summon: 'asummon', roots: 'awhip', webshot: 'awhip', net: 'awhip', tongue: 'awhip', firerain: 'afire', meteor: 'afire', fireball: 'afire', breath: 'afire',
    dive: 'adash', backstab: 'adash', bladedance: 'adash', palm: 'adash', aimed: 'adash', volley: 'adash', heal: 'aheal', healpulse: 'aheal', chainheal: 'aheal', divine: 'aheal', consecrate: 'aheal', purify: 'aheal', frost: 'afrost', nova: 'afrost', chain: 'sspark',
    vortex: 'adark', timewarp: 'adark', hex: 'adark', silence: 'adark', charm: 'adark', drown: 'adark', scream: 'adark', shieldwall: 'ashield', runeshield: 'ashield', acid: 'sacid', slam: null,
    poultice: 'aheal', benediction: 'aheal', hearthfire: 'aheal', moonlight: 'aheal', mire: 'sacid', curse: 'adark', enfeeble: 'adark', eclipse: 'adark', barrage: 'afire', spikes: null,
    thunderclap: 'sspark', arrowstorm: 'adash', rally: 'awar', sting: 'adash', gale: 'adash' };
  // each land's bed (wind level and pitch, low air, hiss, drone) and the small sounds heard there by day and by night: name, seconds between
  const AMB = {
    coast: { wind: 0.075, wf: 560, air: 0.05, day: ['a_bird2', 5, 'a_gust', 14, 'a_crow', 24], night: ['a_cricket', 3, 'a_gust', 12, 'a_owl', 18] },
    sporewood: { wind: 0.035, wf: 320, air: 0.11, day: ['a_drip', 3, 'a_ping', 9, 'a_creak', 10, 'a_plop', 7], night: ['a_drip', 3, 'a_ping', 7, 'a_bat', 6, 'a_creak', 9] },
    steppe: { wind: 0.085, wf: 600, air: 0.05, day: ['a_gust', 9, 'a_bird', 8, 'a_crow', 18], night: ['a_cricket', 2, 'a_howl', 14, 'a_gust', 11] },
    ruins: { wind: 0.07, wf: 520, air: 0.07, day: ['a_creak', 8, 'a_crow', 12, 'a_bell', 30, 'a_ping', 14], night: ['a_creak', 7, 'a_owl', 13, 'a_bell', 28, 'a_ping', 12] },
    dunes: { wind: 0.095, wf: 700, air: 0.05, day: ['a_gust', 7, 'a_crow', 28], night: ['a_gust', 8, 'a_howl', 22, 'a_cricket', 5] },
    peaks: { wind: 0.1, wf: 760, air: 0.06, day: ['a_gust', 6, 'a_quake', 20, 'a_crow', 26], night: ['a_gust', 6, 'a_quake', 18, 'a_howl', 24] },
    garden: { wind: 0.03, wf: 880, air: 0.09, day: ['a_ping', 4, 'a_bird2', 7, 'a_whisper', 12], night: ['a_ping', 4, 'a_whisper', 6, 'a_owl', 14] },
    greenwood: { wind: 0.05, wf: 500, air: 0.05, day: ['a_bird', 3.5, 'a_bird2', 6, 'a_crow', 22], night: ['a_cricket', 2.2, 'a_owl', 11, 'a_howl', 30] },
    gloomweald: { wind: 0.04, wf: 340, air: 0.1, day: ['a_creak', 9, 'a_drip', 3, 'a_crow', 14, 'a_bat', 12], night: ['a_creak', 8, 'a_drip', 3, 'a_bat', 5, 'a_owl', 12] },
    mire: { wind: 0.035, wf: 420, air: 0.08, day: ['a_frog', 3, 'a_plop', 4, 'a_drip', 6, 'a_bird2', 16], night: ['a_frog', 2, 'a_plop', 4, 'a_cricket', 3] },
    barrow: { wind: 0.09, wf: 620, air: 0.07, day: ['a_moan', 10, 'a_crow', 9, 'a_bell', 34], night: ['a_moan', 7, 'a_owl', 14, 'a_bell', 30, 'a_howl', 26] },
    frostpeak: { wind: 0.055, wf: 820, air: 0.06, day: ['a_gust', 11, 'a_icecrack', 13, 'a_howl', 32], night: ['a_gust', 10, 'a_icecrack', 12, 'a_howl', 18] },
    ashen: { wind: 0.05, wf: 300, air: 0.2, hiss: 0.012, day: ['a_lava', 2.6, 'a_crackle', 2.2, 'a_quake', 17], night: ['a_lava', 2.6, 'a_crackle', 2.2, 'a_quake', 15] },
    blight: { wind: 0.04, wf: 900, air: 0.1, drone: 0.02, day: ['a_whisper', 6, 'a_ping', 5, 'a_quake', 24], night: ['a_whisper', 4, 'a_ping', 5, 'a_quake', 20] }
  };
  // what the weather adds: to the wind and its pitch, rain, hiss, and small sounds of its own
  const WXS = {
    clear: { wind: 0 }, clouds: { wind: 0.02 }, shafts: { wind: 0 }, mist: { wind: -0.01, air: 0.03 },
    rain: { wind: 0.02, rain: 0.015, v: ['a_patter', 2] }, drizzle: { wind: 0.01, rain: 0.009, v: ['a_patter', 3.6] }, storm: { wind: 0.045, wf: 150, rain: 0.024, air: 0.03, v: ['a_patter', 1.4, 'a_gust', 10] },
    snow: { wind: 0.015, hiss: 0.0025, hf: 6000 }, blizzard: { wind: 0.045, wf: 250, hiss: 0.007, hf: 6000, v: ['a_gust', 7] },
    embers: { wind: 0, v: ['a_crackle', 1.6] }, ashfall: { wind: 0.02, hiss: 0.02, hf: 3500 }, spores: { wind: 0, hiss: 0.008, hf: 7000, v: ['a_ping', 4] }, pulse: { wind: 0.01, v: ['a_throb', 3.2] }
  };
  // what is heard at each kind of stop: name, seconds between
  const SITE = { recruit: ['p_murmur', 2.5, 'a_gear', 3, 'p_flag', 6], merchant: ['p_murmur', 2.2, 'p_coins', 4, 'p_cart', 11], healer: ['p_chime', 4, 'p_water', 2.5], camp: ['p_fire', 1.6, 'a_crackle', 2.4],
    apothecary: ['p_bubble', 1.8, 'p_glass', 5, 'p_fire', 6], shrine: ['p_fire', 2.2, 'a_crackle', 3, 'p_anvil', 9, 'p_hum', 8], altar: ['p_darkhum', 5, 'a_whisper', 4],
    moneylender: ['p_coins', 3, 'p_quill', 4], event: [], sanctuary: ['p_hum', 5, 'p_chime', 5, 'a_bell', 14],
    // each lord's own ground (user, 2026-12-20), heard in place of the Sanctuary's when the column stops there
    lord_greenwood: ['p_fire', 2, 'a_crackle', 3, 'p_murmur', 5, 'p_coins', 7], lord_gloomweald: ['p_fire', 2.4, 'a_creak', 6, 'a_whisper', 8, 'a_drip', 4],
    lord_mire: ['p_bubble', 2.5, 'a_frog', 3, 'a_plop', 4, 'p_fire', 5], lord_barrow: ['a_moan', 8, 'a_whisper', 6, 'a_crow', 12],
    lord_frostpeak: ['p_fire', 1.6, 'a_crackle', 2.4, 'p_murmur', 6, 'a_gust', 9], lord_ashen: ['a_lava', 2, 'a_crackle', 2.2, 'a_quake', 12, 'p_darkhum', 7],
    lord_blight: ['a_throb', 3, 'a_whisper', 5, 'p_darkhum', 6], lord_coast: ['p_surf', 3.5, 'p_fire', 3, 'a_creak', 8],
    lord_sporewood: ['a_drip', 3, 'a_whisper', 9, 'a_ping', 6], lord_steppe: ['p_fire', 2, 'p_horse', 6, 'p_flag', 5, 'p_murmur', 6],
    lord_ruins: ['p_fire', 2, 'p_bellows', 6, 'p_anvil', 9, 'p_quench', 12], lord_dunes: ['a_gust', 6, 'a_whisper', 9, 'a_crow', 16],
    lord_peaks: ['p_zap', 3, 'a_gust', 6, 'a_quake', 16], lord_garden: ['p_glass', 4, 'a_ping', 3, 'a_whisper', 10] };
  const STEP = { dirt: 'st_dirt', mud: 'st_mud', flag: 'st_stone', basalt: 'st_stone', snow: 'st_snow', warp: 'st_stone' };
  // ---------------- the band's instruments (what it plays, and when, is in music.js) ----------------
  // w - the waves that make the tone [shape, pitch ratio, level]; a/r - attack and release in seconds; lp - a low-pass filter
  // [start, end] in Hz, or lpk - the same as multiples of the note's pitch; it moves over lpt seconds (else over the first
  // quarter second); q - how sharply the filter rings; vib - vibrato [rate, depth in cents], coming in over vd seconds;
  // glide - the note starts this many cents off and slides onto its pitch over gt seconds; nz - breath in the tone at its
  // start (nzs: how much of it stays, nzf: where it sits, a multiple of the pitch); dec - it dies away like a plucked string;
  // bell - struck: each wave dies on its own over bd seconds (else a little longer than the note), the higher ones sooner
  // by bk; gn - louder or quieter, so that one level sounds as loud on any instrument.
  const INST = {
    flute: { w: [['sine', 1, 1], ['triangle', 2, 0.12]], a: 0.05, r: 0.14, vib: [5, 8] },
    reed: { w: [['square', 1, 0.45], ['sine', 1, 0.55]], a: 0.04, r: 0.12, lp: [1500, 1100] },
    brass: { w: [['sawtooth', 1, 0.6], ['sawtooth', 1.003, 0.4]], a: 0.06, r: 0.14, lp: [500, 2000] },
    voice: { w: [['sine', 1, 0.8], ['sine', 2, 0.14], ['triangle', 1.002, 0.2]], a: 0.22, r: 0.4, vib: [4.5, 10] },
    pluck: { w: [['triangle', 1, 1], ['sine', 2, 0.2]], a: 0.005, r: 0.1, dec: 1 },
    bass: { w: [['triangle', 1, 1], ['sine', 0.5, 0.5]], a: 0.01, r: 0.1, dec: 1 },
    pad: { w: [['sawtooth', 1, 0.5], ['sawtooth', 1.006, 0.5]], a: 0.5, r: 0.8, lp: [700, 700] },
    choir: { w: [['sine', 1, 0.6], ['sine', 1.004, 0.4], ['sine', 2, 0.12]], a: 0.5, r: 0.9, vib: [4, 6] },
    bell: { w: [['sine', 1, 1], ['sine', 2, 0.5], ['sine', 3.01, 0.3], ['sine', 4.2, 0.18]], a: 0.004, r: 0.2, bell: 1 },
    glass: { w: [['sine', 1, 1], ['sine', 1.012, 0.6], ['sine', 2.76, 0.3]], a: 0.01, r: 0.3, bell: 1 },
    // strings: bowed, trembling, plucked
    fiddle: { w: [['sawtooth', 1, 0.55], ['sawtooth', 1.004, 0.4]], a: 0.035, r: 0.12, lpk: [5, 7], lpt: 0.12, q: 1.1, vib: [5.6, 13], vd: 0.16, glide: -22, gt: 0.05 },
    cello: { w: [['sawtooth', 1, 0.6], ['sawtooth', 0.997, 0.4]], a: 0.08, r: 0.22, lpk: [5, 8], lpt: 0.2, q: 0.9, vib: [5, 11], vd: 0.25, glide: -15, gt: 0.07 },
    strings: { w: [['sawtooth', 1, 0.42], ['sawtooth', 1.006, 0.36], ['sawtooth', 0.995, 0.36]], a: 0.32, r: 0.6, lpk: [3.5, 5], lpt: 0.4, vib: [4.8, 7], vd: 0.3 },
    tremstr: { w: [['sawtooth', 1, 0.42], ['sawtooth', 1.007, 0.36], ['sawtooth', 0.994, 0.36]], a: 0.025, r: 0.08, lpk: [4.5, 4.5] },
    pizz: { w: [['triangle', 1, 1], ['sawtooth', 1, 0.25]], a: 0.003, r: 0.12, dec: 1, lpk: [9, 2], lpt: 0.12 },
    harp: { w: [['triangle', 1, 1], ['sine', 2, 0.22], ['sine', 3, 0.06]], a: 0.003, r: 0.7, dec: 1, lpk: [10, 3], lpt: 0.35 },
    lute: { w: [['sawtooth', 1, 0.45], ['triangle', 1.003, 0.55]], a: 0.004, r: 0.3, dec: 1, lpk: [10, 2.5], lpt: 0.22, q: 1.4 },
    dulcimer: { w: [['triangle', 1, 1], ['triangle', 1.004, 0.8], ['sine', 2, 0.3]], a: 0.003, bell: 1, bd: 1.5, bk: 0.3 },
    // winds
    horn: { w: [['sawtooth', 1, 0.5], ['triangle', 1, 0.6]], a: 0.07, r: 0.25, lpk: [1.4, 3.6], lpt: 0.16, vib: [4.6, 6], vd: 0.4, glide: -18, gt: 0.06 },
    whistle: { w: [['sine', 1, 1], ['sine', 2, 0.07], ['sine', 3, 0.03]], a: 0.015, r: 0.07, vib: [5.5, 12], vd: 0.18, nz: 1.6, nzs: 0.15, nzf: 1.5 },
    ocarina: { w: [['sine', 1, 1], ['sine', 2, 0.05]], a: 0.04, r: 0.1, vib: [5, 7], vd: 0.25, nz: 0.9, nzs: 0.15, nzf: 1 },
    ney: { w: [['sine', 1, 0.9], ['triangle', 1, 0.25], ['sine', 2, 0.08]], a: 0.1, r: 0.22, vib: [5, 11], vd: 0.3, glide: -40, gt: 0.12, nz: 2.2, nzs: 0.45, nzf: 1.2 },
    gurdy: { w: [['sawtooth', 1, 0.5], ['square', 1.002, 0.3]], a: 0.04, r: 0.1, lpk: [5, 5], q: 2, vib: [6, 8], vd: 0.1 },
    // keys and voices
    organ: { w: [['sine', 0.5, 0.3], ['triangle', 1, 0.9], ['sine', 2, 0.45], ['sine', 4, 0.16]], a: 0.05, r: 0.16, vib: [5.8, 3] },
    aah: { w: [['sawtooth', 1, 0.42], ['sawtooth', 1.005, 0.36], ['sawtooth', 0.996, 0.36]], a: 0.45, r: 0.8, lp: [1100, 1100], q: 1.6, vib: [4.6, 9], vd: 0.25 },
    crew: { w: [['sawtooth', 1, 0.45], ['sawtooth', 1.007, 0.4], ['sine', 1, 0.4]], a: 0.07, r: 0.22, lp: [700, 1300], q: 1.4, vib: [5, 10], vd: 0.15, glide: -30, gt: 0.08 },
    lowchoir: { w: [['sine', 1, 0.7], ['sine', 1.004, 0.5], ['sine', 2, 0.2], ['triangle', 0.998, 0.25]], a: 0.6, r: 1, vib: [4, 5] },
    // struck: bells, bars and tongues
    celesta: { w: [['sine', 1, 1], ['sine', 2, 0.35], ['sine', 4, 0.1]], a: 0.003, r: 0.3, bell: 1, bd: 1.6, bk: 0.8 },
    mbox: { w: [['sine', 1, 1], ['sine', 3, 0.16], ['sine', 5.4, 0.07]], a: 0.002, bell: 1, bd: 1.2, bk: 1.6 },
    marimba: { w: [['sine', 1, 1], ['sine', 4, 0.22], ['sine', 9.9, 0.05]], a: 0.003, bell: 1, bd: 0.6, bk: 2.2 },
    kalimba: { w: [['sine', 1, 1], ['sine', 5.4, 0.12], ['sine', 2, 0.08]], a: 0.002, bell: 1, bd: 1, bk: 1.6 },
    // the low end
    drone: { w: [['sawtooth', 1, 0.4], ['sawtooth', 1.003, 0.35], ['sine', 0.5, 0.35]], a: 1.2, r: 1.5, lpk: [4, 4] },
    sub: { w: [['sine', 1, 1], ['triangle', 2, 0.12]], a: 0.03, r: 0.3 },
    upright: { w: [['triangle', 1, 1], ['sine', 1, 0.6], ['sine', 2, 0.15]], a: 0.006, r: 0.18, dec: 1, lpk: [6, 2], lpt: 0.3 }
  };
  const BUSES = ['sfx', 'amb', 'music'], VOICES = 48;     // VOICES: the most single tones and noises that may sound at once, over everything
  // The land's sounds are booked this far ahead. One asked for 'now' can reach the audio thread a few milliseconds late,
  // past its soft start, and begin at full strength: a click. Nothing on the land waits on the eye, so it can wait 50 ms.
  const AMB_LEAD = 0.05;

  const A = G.Audio = {
    ctx: null, master: null, bus: null, limiter: null, meter: null, on: true, vol: 0.5, vols: { master: 0.5, sfx: 1, amb: 1, music: 1 }, DEFVOLS: { master: 0.5, sfx: 1, amb: 1, music: 1 },
    last: {}, vq: [], voices: 0, recent: {}, drumT: 0, beat: 0, noiseBuf: null, bedBuf: null, revBuf: null, out: null, pitch: 1, soft: 0, t0: 0, files: {}, dropped: 0,
    SOUNDS: SOUNDS, BUSES: BUSES,

    // ctx may be handed in (an OfflineAudioContext, to render a sound for checking); otherwise the page's own is made
    init(given) {
      if (this.ctx && !given) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
      const AC = root.AudioContext || root.webkitAudioContext;
      if (!given && !AC) return;
      try {
        const c = this.ctx = given || new AC();
        this.master = c.createGain(); this.master.gain.value = this.on ? this.vols.master : 0;
        // the limiter: a hard-kneed compressor near the top, so a field full of explosions cannot distort
        const lim = this.limiter = c.createDynamicsCompressor();
        lim.threshold.value = -9; lim.knee.value = 4; lim.ratio.value = 16; lim.attack.value = 0.002; lim.release.value = 0.16;
        const trim = c.createGain(); trim.gain.value = 2.2;      // the recipes are quiet; bring a busy fight up to a healthy level before the limiter
        this.master.connect(trim); trim.connect(lim); lim.connect(c.destination);
        if (c.createAnalyser) { this.meter = c.createAnalyser(); this.meter.fftSize = 1024; lim.connect(this.meter); }
        this.bus = {};
        for (const b of BUSES) { const g = this.bus[b] = c.createGain(); g.gain.value = this.vols[b] * (BASE[b] || 1); g.connect(this.master); }
        const len = c.sampleRate * 1.0, buf = c.createBuffer(1, len, c.sampleRate), d = buf.getChannelData(0);
        for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
        this.noiseBuf = buf;
        // the beds' own noise, nine seconds of it: a one-second loop is heard as a pattern repeating every second
        const bl = Math.floor(c.sampleRate * 9), bb = this.bedBuf = c.createBuffer(1, bl, c.sampleRate), bd = bb.getChannelData(0);
        for (let i = 0; i < bl; i++) bd[i] = Math.random() * 2 - 1;
        // a little room: a short noise tail to send some sounds through
        const rl = Math.floor(c.sampleRate * 1.3), rb = this.revBuf = c.createBuffer(2, rl, c.sampleRate);
        for (let ch = 0; ch < 2; ch++) { const r = rb.getChannelData(ch); for (let i = 0; i < rl; i++) r[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / rl, 2.6); }
        const cv = c.createConvolver(); cv.buffer = rb; const rg = c.createGain(); rg.gain.value = 0.5; this.reverb = c.createGain(); this.reverb.connect(cv); cv.connect(rg); rg.connect(this.bus.sfx);
        this.last = {}; this.vq = []; this.recent = {}; this.voices = 0; this.amb = null; this.mus = null;
        for (const n in this.files) if (this.files[n].url && !this.files[n].buf) this.fetchFile(n);
      } catch (e) { this.ctx = null; }
    },
    setOn(v) { this.on = v; if (this.master) this.master.gain.value = v ? this.vols.master : 0; try { localStorage.setItem('noroadback_sound', v ? '1' : '0'); } catch (e) { /* ignore */ } },
    // which: 'master', 'sfx', 'amb' or 'music'; v from 0 to 1
    setVol(which, v) {
      v = Math.max(0, Math.min(1, +v || 0)); this.vols[which] = v; if (which === 'master') this.vol = v;
      const node = which === 'master' ? this.master : this.bus && this.bus[which];
      if (node && this.ctx) { const g = which === 'master' && !this.on ? 0 : v * (BASE[which] || 1); if (node.gain.setTargetAtTime) node.gain.setTargetAtTime(g, this.ctx.currentTime, 0.02); else node.gain.value = g; }
      this.savePref();
    },
    savePref() { try { localStorage.setItem('noroadback_audio', JSON.stringify(Object.assign({ v: PREF_V }, this.vols))); } catch (e) { /* ignore */ } },
    loadPref() {
      try {
        const s = localStorage.getItem('noroadback_sound'); if (s === '0') this.on = false;
        const v = JSON.parse(localStorage.getItem('noroadback_audio') || 'null');
        if (v) {
          for (const k in this.vols) if (typeof v[k] === 'number') this.vols[k] = Math.max(0, Math.min(1, v[k]));
          // kept from when music and ambience were twice as loud for the same setting: doubled, so they sound as they did
          if (!(v.v >= PREF_V)) { this.vols.music = Math.min(1, this.vols.music * 2); this.vols.amb = Math.min(1, this.vols.amb * 2); this.savePref(); }
        }
        this.vol = this.vols.master;
      } catch (e) { /* ignore */ }
    },
    // the loudest the output has been over the last moment (0..1 and beyond); for the sound-test page's meter
    level() {
      if (!this.meter) return 0;
      const d = this.mbuf || (this.mbuf = new Float32Array(this.meter.fftSize)); this.meter.getFloatTimeDomainData(d);
      let m = 0; for (let i = 0; i < d.length; i++) { const a = d[i] < 0 ? -d[i] : d[i]; if (a > m) m = a; } return m;
    },
    useFile(name, url) { this.files[name] = { url: url, buf: null }; if (this.ctx) this.fetchFile(name); },
    fetchFile(name) {
      const f = this.files[name], c = this.ctx;
      fetch(f.url).then(function (r) { return r.arrayBuffer(); }).then(function (b) { return c.decodeAudioData(b); }).then(function (buf) { f.buf = buf; }).catch(function () { /* the recipe stays in use */ });
    },

    // one source ends: its voice is free again
    hold(src, name, t, dur) { this.vq.push({ n: name, e: t + dur + 0.03 }); },
    // how many tones and noises are sounding at time t: all of them, and those of one sound
    count(t, name) { const q = this.vq; let n = 0, w = 0; for (let i = 0; i < q.length; i++) { const v = q[i]; if (v.e > t) { q[w++] = v; if (v.n === name) n++; } } q.length = w; this.voices = w; return n; },
    tone(freq, dur, type, vol, slide, delay) {
      const c = this.ctx; if (!c || !this.on) return;
      const t = this.t0 + c.currentTime + (delay || 0), k = this.pitch;
      const o = c.createOscillator(), g = c.createGain();
      o.type = type || 'sine'; o.frequency.setValueAtTime(freq * k, t);
      if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, slide * k), t + dur);
      if (this.soft && !this.rise) { g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol || 0.2, t + 0.008); }      // the land's sounds come in without a click
      else { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol || 0.2, t + (this.rise ? dur * 0.92 : 0.008)); }
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g); g.connect(this.out || this.bus.sfx); this.hold(o, this.cur || '_', t, dur); o.start(t); o.stop(t + dur + 0.03);
    },
    noise(dur, vol, freq, ftype, delay, q) {
      const c = this.ctx; if (!c || !this.on || !this.noiseBuf) return;
      const t = this.t0 + c.currentTime + (delay || 0);
      const s = c.createBufferSource(); s.buffer = this.noiseBuf; s.loop = true;
      const f = c.createBiquadFilter(); f.type = ftype || 'lowpass'; f.frequency.value = (freq || 1200) * this.pitch; f.Q.value = q || 0.8;
      const g = c.createGain();
      if (this.soft) { g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime((vol || 0.2) * 1.6, t + 0.003); }    // a struck noise starts at full strength; the land's do not
      else g.gain.setValueAtTime((vol || 0.2) * 1.6, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      s.connect(f); f.connect(g); g.connect(this.out || this.bus.sfx); this.hold(s, this.cur || '_', t, dur); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.03);
    },
    // noise through a filter that slides from f0 to f1: a whoosh, a swish, a rush of air
    sweep(dur, vol, f0, f1, ftype, delay, q) {
      const c = this.ctx; if (!c || !this.on || !this.noiseBuf) return;
      const t = this.t0 + c.currentTime + (delay || 0), k = this.pitch;
      const s = c.createBufferSource(); s.buffer = this.noiseBuf; s.loop = true;
      const f = c.createBiquadFilter(); f.type = ftype || 'bandpass'; f.Q.value = q || 1; f.frequency.setValueAtTime(f0 * k, t); f.frequency.exponentialRampToValueAtTime(Math.max(40, f1 * k), t + dur);
      const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime((vol || 0.1) * 1.6, t + (this.rise ? dur * 0.92 : Math.min(0.03, dur * 0.3))); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      s.connect(f); f.connect(g); g.connect(this.out || this.bus.sfx); this.hold(s, this.cur || '_', t, dur); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.03);
    },
    // struck metal: a handful of partials that are not in tune with each other, the high ones dying first. bell: rounder and longer
    metal(freq, dur, vol, delay, bell) {
      const c = this.ctx; if (!c || !this.on) return;
      const t = this.t0 + c.currentTime + (delay || 0), k = this.pitch, P = bell ? [1, 2.0, 3.01, 4.2] : [1, 2.76, 5.4, 8.93];
      for (let i = 0; i < P.length; i++) {
        if (freq * P[i] * k > 15000) continue;                  // above what can be heard (or played)
        const o = c.createOscillator(), g = c.createGain(), d = dur / (1 + i * (bell ? 0.5 : 0.9));
        o.type = i === 0 && !bell ? 'triangle' : 'sine'; o.frequency.setValueAtTime(freq * P[i] * k, t);
        if (this.soft) { g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime((vol || 0.06) / (1 + i * 0.6), t + 0.004); }
        else { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime((vol || 0.06) / (1 + i * 0.6), t + 0.004); }
        g.gain.exponentialRampToValueAtTime(0.0001, t + d);
        o.connect(g); g.connect(this.out || this.bus.sfx); this.hold(o, this.cur || '_', t, d); o.start(t); o.stop(t + d + 0.03);
      }
    },
    // Play a sound by name. gap: the least time between two of them. o (optional): x - where in the field it happens
    // (0..880), for left and right; vol - louder or quieter than usual; bus - 'sfx' (default), 'amb' or 'music';
    // rev - how much of it goes through the room (0..1); at - seconds from now.
    play(name, gap, o) {
      const c = this.ctx; if (!c || !this.on) return false;
      const S = SOUNDS[name]; if (!S) return false;
      const now = c.currentTime + ((o && o.at) || 0), l = this.last[name];
      if (l !== undefined && now - l < (gap === undefined ? 0.05 : gap)) return false;
      if (this.count(now, name) > (S.max - 1) * (S.parts || 1) || this.voices >= VOICES) { this.dropped++; return false; }
      this.last[name] = now;
      // many of the same thing at once: each a little quieter, so a volley is a volley and not a wall
      let R = this.recent[name]; if (!R || now - R.t > 0.3) R = this.recent[name] = { t: now, n: 0 }; R.n++;
      const crowd = 1 / Math.sqrt(R.n), vary = S.pv ? 0.85 + Math.random() * 0.3 : 1;
      const out = c.createGain(); out.gain.value = (o && o.vol !== undefined ? o.vol : 1) * crowd * vary;
      let tail = out;
      if (!S.flat && o && o.x !== undefined && c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = Math.max(-0.75, Math.min(0.75, (o.x / 880 - 0.5) * 1.7)); out.connect(p); tail = p; }
      const bus = (o && o.bus) || S.bus || 'sfx', lead = bus === 'amb' ? AMB_LEAD : 0;
      tail.connect(this.bus[bus]);
      if (o && o.rev || S.rev) { const sg = c.createGain(); sg.gain.value = (o && o.rev) || S.rev; tail.connect(sg); sg.connect(this.reverb); }
      this.out = out; this.cur = name; this.t0 = ((o && o.at) || 0) + lead; this.pitch = S.pv ? 1 + (Math.random() * 2 - 1) * S.pv : 1; this.arg = (o && o.d) || 0; this.rise = 0; this.soft = bus === 'amb' ? 1 : 0;
      const f = this.files[name];
      if (f && f.buf) { const src = c.createBufferSource(); src.buffer = f.buf; src.playbackRate.value = this.pitch; src.connect(out); this.hold(src, name, now + lead, f.buf.duration); src.start(now + lead); }
      else { const v0 = this.vq.length; S.fn(this); if (!S.parts) S.parts = Math.max(1, this.vq.length - v0); }
      this.out = null; this.cur = null; this.t0 = 0; this.pitch = 1; this.rise = 0; this.soft = 0;
      return true;
    },
    // ---------------- ambience: the land, its weather, the night, and the tramp of the column ----------------
    // Four beds of filtered noise and a low drone run all the time and are steered toward the levels the scene asks for;
    // over them, small sounds (birds, drips, thunder) come at random. st: { run, biome, wx, gust, bolt, night, march,
    // combat, paused, n (soldiers), road, at (seconds ahead, for rendering without playing) }
    ambience(dt, st) {
      const c = this.ctx; if (!c || !this.bus) return;
      let M = this.amb;
      if (!M) {
        M = this.amb = { L: {}, T: {}, stepT: 0, bolt: 0, key: '' };
        // each bed reads the long noise at its own speed, from its own place, so no two line up and none repeats soon
        const mk = function (A, name, ftype, f0, q, rate) {
          const src = c.createBufferSource(); src.buffer = A.bedBuf || A.noiseBuf; src.loop = true; src.playbackRate.value = rate; const f = c.createBiquadFilter(); f.type = ftype; f.frequency.value = f0; f.Q.value = q;
          const g = c.createGain(); g.gain.value = 0; src.connect(f); f.connect(g); g.connect(A.bus.amb); src.start(0, Math.random() * src.buffer.duration); M.L[name] = { f: f, g: g, s: src, r: rate };
        };
        mk(this, 'wind', 'bandpass', 500, 0.7, 1); mk(this, 'air', 'lowpass', 160, 0.7, 0.93); mk(this, 'rain', 'bandpass', 1300, 0.35, 1.07); mk(this, 'hiss', 'bandpass', 5000, 1.2, 0.97);
        const dg = c.createGain(); dg.gain.value = 0; dg.connect(this.bus.amb); M.L.drone = { g: dg };
        for (const fq of [55, 55.7, 82.4]) { const o = c.createOscillator(); o.type = 'sine'; o.frequency.value = fq; o.connect(dg); o.start(); }
      }
      const T = c.currentTime + (st.at || 0), P = st.run && this.on ? AMB[st.biome] || AMB.greenwood : null, wx = st.wx, set = function (n, v, f) { const L = M.L[n]; L.g.gain.setTargetAtTime(v, T, 0.6); if (f && L.f) L.f.frequency.setTargetAtTime(f, T, 0.5); };
      if (!P) { for (const n in M.L) set(n, 0); return; }
      // the beds' speed wanders a little, now and then, so the long noise never comes round the same way twice
      if (!(M.drift > T)) { M.drift = T + 2 + Math.random() * 3; for (const n of ['wind', 'air', 'rain', 'hiss']) { const L = M.L[n]; L.s.playbackRate.setTargetAtTime(L.r * (0.94 + Math.random() * 0.12), T, 1.5); } }
      // BED: the constant beds (wind, low air, rain, hiss, drone) as a share of what the lands' tables say; the small sounds
      // over them (birds, drips, thunder) are not touched by it. (The beds were too loud: user, 2026-12-19.)
      const BED = 0.55;
      const duck = (st.combat ? 0.55 : 1) * (st.paused ? 0.5 : 1), bd = duck * BED, gust = st.gust || 0, night = st.night ? 1 : 0;
      const W2 = WXS[wx] || WXS.clear;
      set('wind', (P.wind + W2.wind + night * 0.03) * (1 + gust * 1.3) * bd, (P.wf + (W2.wf || 0)) * (1 + gust * 0.5));
      set('air', (P.air + (W2.air || 0)) * bd);
      set('rain', (W2.rain || 0) * bd);
      set('hiss', ((W2.hiss || 0) + (P.hiss || 0)) * bd, W2.hf || 5000);
      set('drone', (P.drone || 0) * bd);
      if (st.paused) return;
      // the small sounds: each has its own clock
      const sk = st.site === 'sanctuary' && SITE['lord_' + st.biome] ? 'lord_' + st.biome : st.site, site = sk && SITE[sk] ? sk : null, key = st.biome + ':' + wx + ':' + night + ':' + site; if (M.key !== key) { M.key = key; M.T = {}; }
      const V = night && P.night ? P.night : P.day, self = this;
      const tick = function (list, quiet) {
        for (let i = 0; i < list.length; i += 2) {
          const n = list[i], every = list[i + 1]; let t = M.T[n]; if (t === undefined) t = M.T[n] = every * (0.3 + Math.random());
          t -= dt; if (t <= 0) { t = every * (0.5 + Math.random()); self.play(n, 0, { x: Math.random() * 880, vol: (0.5 + Math.random() * 0.6) * duck * quiet, at: st.at || 0, rev: 0.25 }); }
          M.T[n] = t;
        }
      };
      tick(V, (wx === 'rain' || wx === 'storm' || wx === 'blizzard' ? 0.4 : 1) * (site ? 0.45 : 1)); if (W2.v) tick(W2.v, 1);
      if (site) tick(SITE[site], 1.2);         // stopped somewhere: the place itself is heard over the land
      if (wx === 'storm' && st.bolt > 0.4 && M.bolt <= 0.4) this.play('a_thunder', 0, { x: Math.random() * 880, at: (st.at || 0) + 0.15 + Math.random() * 0.5, rev: 0.4 });
      M.bolt = st.bolt || 0;
      // the column on the move: more soldiers, more feet
      if (st.march) {
        M.stepT -= dt;
        if (M.stepT <= 0) {
          M.stepT = Math.max(0.09, 0.62 / Math.max(2, Math.min(7, (st.n || 4) * 0.7))) * (0.8 + Math.random() * 0.4);
          this.play(STEP[st.road] || 'st_dirt', 0, { x: 300 + Math.random() * 280, vol: 0.5 + Math.random() * 0.5, at: st.at || 0 });
          if (Math.random() < 0.08) this.play('a_gear', 0, { x: 300 + Math.random() * 280, vol: 0.7 + Math.random() * 0.5, at: st.at || 0 });
        }
      }
    },
    // sim fx -> sound
    fx(e) {
      const P = this.pos; P.x = e.x; P.vol = 1;
      switch (e.t) {
        case 'hit': {
          const cls = e.melee ? (WEAPON[e.w] || 'thud') : null;
          if (e.team === 0) {                                  // one of yours takes it
            if (e.n < 6) break;
            if (e.blk) { this.play('block', 0.1, P); break; }
            this.play('hurt', 0.07, P); if (cls) { P.vol = 0.6; this.play(cls, 0.09, P); }
          } else if (e.blk) this.play('block', 0.1, P);
          else if (cls) { this.play(cls, 0.05, P); if (e.arm) { P.vol = 0.8; this.play('clank', 0.14, P); } }
          else if (e.phys) this.play('arrowhit', 0.07, P);
          if (e.crit && e.team !== 0) { P.vol = 1; this.play('crit', 0.12, P); }
          break;
        }
        case 'miss': this.play('whiff', 0.12, P); break;
        case 'swing': this.play('swing', 0.15, P); break;
        case 'shoot': this.play(MISSILE[e.k] || 'sarcane', 0.06, P); break;
        case 'cast': { const n = (e.by && CAST_BY[e.by]) || ABIL[e.k]; if (n !== null) this.play(n || 'cast', 0.08, P); break; }
        case 'boom': { const n = BLAST[e.k] || 'boom'; if (e.r > 150) { P.vol = 1.25; this.play(n, 0.1, P); P.vol = 1; this.play('rumble', 0.25, P); } else { P.vol = e.r < 68 ? 0.7 : 1; this.play(n, 0.1, P); } break; }
        case 'zone': if (e.n && SOUNDS['hz_' + e.k]) { P.d = e.w; this.play('hz_' + e.k, 0.2, P); P.d = 0; } break;
        case 'charge': this.play('acharge', 0.15, P); break;
        case 'bolt': this.play('sspark', 0.06, P); break;
        case 'slash': this.play('slash', 0.05, P); break;
        case 'cone': this.play('afire', 0.2, P); break;
        case 'blink': case 'poof': this.play('apoof', 0.1, P); break;
        case 'beamwarn': P.x = e.b ? e.b.x : 440; this.play('beamup', 0.3, P); break;
        case 'heal': if (e.n > 8 && !e.ab) this.play('heal', 0.18, P); break;      // (a spell's heal is heard in its cast: aheal)
        case 'coin': this.play('coin', 0.07, P); break;
        case 'loot': this.play('loot', 0.3, P); break;
        case 'death': {
          if (e.boss) { this.play('bigboom', 0, P); this.play('dlarge', 0, P); this.play('victory', 0, { at: 1.1 }); break; }
          if (e.team === 0) { this.play('death', 0.06, P); break; }
          const T = e.tags || [], h = function (x) { return T.indexOf(x) >= 0; }, sp = e.s;
          this.play(sp === 'golem' || sp === 'tree' || h('construct') ? 'dstone' : h('undead') ? 'dundead' : sp === 'ghost' || h('fey') ? 'dghost' : h('void') || h('demon') ? 'dvoid' : h('large') || sp === 'giant' ? 'dlarge'
            : h('beast') || h('spider') || sp === 'beast' || sp === 'claw' || sp === 'spider' || sp === 'wing' || sp === 'dragon' ? 'dbeast' : 'dhuman', 0.06, P);
          break;
        }
        case 'down': this.play('down', 0.15, P); break;
        case 'levelup': this.play('levelup', 0.4, P); break;
        case 'revive': this.play('revive', 0.2, P); break;
        case 'call': this.play('call', 0, P); break;
        case 'depart': this.play('depart', 0.15, P); break;
        case 'item': { const n = 'i_' + (e.k === 'kit' ? 'bandage' : e.k); P.vol = 0.75; this.play(SOUNDS[n] ? n : 'regroup', 0, P); break; }
        case 'enrage': this.play('enrage', 0.5, P); break;
        case 'beamfire': this.play('beam', 0.2, P); break;
        default: break;
      }
    },
    // a sparse marching drum while the column is on the move
drum() { /* the drum is part of the music now */ },
    // one note on an instrument. Inside a recipe "at" counts from when the sound is played; the band sets the clock itself.
    note(inst, freq, at, dur, vol) {
      const c = this.ctx; if (!c || !this.on) return;
      const I = INST[inst] || INST.flute, t = this.t0 + c.currentTime + (at || 0), out = this.out || this.bus.music, v = (vol || 0.1) * (I.gn || 1), end = t + dur, R = I.r || 0.1;
      const g = c.createGain(); let tail = g;
      if (I.lp || I.lpk) {
        const f = c.createBiquadFilter(), L = I.lpk ? [Math.min(16000, freq * I.lpk[0]), Math.min(16000, freq * I.lpk[1])] : I.lp;
        f.type = 'lowpass'; f.Q.value = I.q || 0.7; f.frequency.setValueAtTime(L[0], t);
        if (I.lpt) f.frequency.exponentialRampToValueAtTime(L[1], t + I.lpt); else f.frequency.linearRampToValueAtTime(L[1], t + Math.min(dur, 0.25));
        g.connect(f); tail = f;
      }
      tail.connect(out);
      if (!I.bell) {
        g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + I.a);
        if (I.dec) g.gain.exponentialRampToValueAtTime(0.0001, end + R); else { g.gain.setValueAtTime(v, Math.max(t + I.a, end)); g.gain.exponentialRampToValueAtTime(0.0001, end + R); }
      } else g.gain.value = 1;
      let lfo = null;
      if (I.vib) {
        lfo = c.createOscillator(); lfo.frequency.value = I.vib[0]; const lg = c.createGain();
        if (I.vd) { lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(I.vib[1], t + I.vd); } else lg.gain.value = I.vib[1];
        lfo.connect(lg); lfo.start(t); lfo.stop(end + R + 0.05); lfo = lg;
      }
      for (let i = 0; i < I.w.length; i++) {
        const w = I.w[i], fq = freq * w[1]; if (fq > 16000) continue;                // above what can be heard (or played)
        const o = c.createOscillator(); o.type = w[0];
        if (I.glide) { o.frequency.setValueAtTime(fq * Math.pow(2, I.glide / 1200), t); o.frequency.exponentialRampToValueAtTime(fq, t + (I.gt || 0.06)); } else o.frequency.setValueAtTime(fq, t);
        if (lfo) lfo.connect(o.detune);
        let dst = g, stop = end + R + 0.05;
        if (I.bell) { const pg = c.createGain(), d = (I.bd || Math.max(0.25, dur * 1.6)) / (1 + i * (I.bk !== undefined ? I.bk : 0.5)); pg.gain.setValueAtTime(0.0001, t); pg.gain.exponentialRampToValueAtTime(v * w[2], t + I.a); pg.gain.exponentialRampToValueAtTime(0.0001, t + d); pg.connect(g); dst = pg; stop = t + d + 0.05; }
        else if (w[2] !== 1) { const pg = c.createGain(); pg.gain.value = w[2]; pg.connect(g); dst = pg; }
        o.connect(dst); o.start(t); o.stop(stop);
        if (this.cur) this.hold(o, this.cur, t, stop - t);
      }
      // breath: a puff of noise as the note speaks, and a little of it under the note
      if (I.nz && this.noiseBuf) {
        const n = c.createBufferSource(), bp = c.createBiquadFilter(), ng = c.createGain(), k = v * I.nz, s = k * (I.nzs || 0.2);
        n.buffer = this.noiseBuf; n.loop = true; bp.type = 'bandpass'; bp.frequency.value = Math.min(12000, freq * (I.nzf || 2)); bp.Q.value = 1.4;
        ng.gain.setValueAtTime(0.0001, t); ng.gain.exponentialRampToValueAtTime(k, t + 0.015); ng.gain.exponentialRampToValueAtTime(s, t + 0.12);
        ng.gain.setValueAtTime(s, Math.max(t + 0.12, end)); ng.gain.exponentialRampToValueAtTime(0.0001, end + R);
        n.connect(bp); bp.connect(ng); ng.connect(out); n.start(t, Math.random() * 0.5); n.stop(end + R + 0.05);
      }
    },
    // one stroke on a drum: kick, tom, timp, snare, hat, shaker; and for the band frame and edge (a frame drum's skin and
    // rim), taiko, rim, tamb, dum and tek (a goblet drum's low and high), clap, block, stomp, heart, anvil, gong and cym
    hit(kind, at, vol) {
      const c = this.ctx; if (!c || !this.on) return;
      const t = this.t0 + c.currentTime + (at || 0), out = this.out || this.bus.music, v = vol || 0.2, self = this;
      const drop = function (f0, f1, d, lv, dl, type) { const s = t + (dl || 0), o = c.createOscillator(), g = c.createGain(); if (type) o.type = type; o.frequency.setValueAtTime(f0, s); o.frequency.exponentialRampToValueAtTime(f1, s + d); g.gain.setValueAtTime(0.0001, s); g.gain.exponentialRampToValueAtTime(lv, s + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, s + d); o.connect(g); g.connect(out); o.start(s); o.stop(s + d + 0.03); if (self.cur) self.hold(o, self.cur, s, d); };
      const hiss = function (type, fq, q, d, lv, dl, rise) { const s = t + (dl || 0), n = c.createBufferSource(); n.buffer = self.noiseBuf; n.loop = true; const f = c.createBiquadFilter(); f.type = type; f.frequency.value = fq; f.Q.value = q; const g = c.createGain(); if (rise) { g.gain.setValueAtTime(0.0001, s); g.gain.exponentialRampToValueAtTime(lv * 1.6, s + rise); } else g.gain.setValueAtTime(lv * 1.6, s); g.gain.exponentialRampToValueAtTime(0.0001, s + d); n.connect(f); f.connect(g); g.connect(out); n.start(s, Math.random() * 0.5); n.stop(s + d + 0.03); if (self.cur) self.hold(n, self.cur, s, d); };
      // struck metal: partials out of tune with each other, the high ones dying first
      const ring = function (f0, P, d, lv, a) { for (let i = 0; i < P.length; i++) { const o = c.createOscillator(), g = c.createGain(), di = d / (1 + i * 0.7); o.frequency.value = f0 * P[i]; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(lv / (1 + i * 0.5), t + (a || 0.003)); g.gain.exponentialRampToValueAtTime(0.0001, t + di); o.connect(g); g.connect(out); o.start(t); o.stop(t + di + 0.03); if (self.cur) self.hold(o, self.cur, t, di); } };
      switch (kind) {
        case 'kick': drop(120, 42, 0.2, v); break;
        case 'tom': drop(170, 85, 0.17, v * 0.8); break;
        case 'timp': drop(98, 72, 0.55, v); hiss('lowpass', 300, 0.7, 0.2, v * 0.3); break;
        case 'snare': hiss('bandpass', 1900, 1, 0.1, v * 0.7); drop(200, 150, 0.07, v * 0.4); break;
        case 'hat': hiss('highpass', 6500, 0.7, 0.03, v * 0.35); break;
        case 'frame': drop(105, 68, 0.24, v); hiss('lowpass', 600, 0.8, 0.05, v * 0.25); break;
        case 'edge': hiss('bandpass', 2600, 2, 0.035, v * 0.7); drop(340, 290, 0.035, v * 0.3); break;
        case 'taiko': drop(82, 44, 0.65, v); drop(165, 70, 0.1, v * 0.4); hiss('lowpass', 260, 0.7, 0.35, v * 0.45); break;
        case 'rim': hiss('bandpass', 3400, 5, 0.025, v * 0.9); drop(1250, 950, 0.02, v * 0.35, 0, 'triangle'); break;
        case 'tamb': hiss('highpass', 7500, 0.8, 0.14, v * 0.5); hiss('bandpass', 10500, 4, 0.18, v * 0.5, 0.008); break;
        case 'dum': drop(128, 82, 0.3, v); hiss('lowpass', 420, 1, 0.05, v * 0.2); break;
        case 'tek': hiss('bandpass', 4200, 3, 0.03, v * 0.8); drop(640, 470, 0.03, v * 0.3); break;
        case 'clap': for (let k = 0; k < 3; k++) hiss('bandpass', 1300, 1.6, 0.02, v * 0.7, k * 0.011); hiss('bandpass', 1200, 1.2, 0.13, v * 0.45, 0.033); break;
        case 'block': drop(980, 940, 0.06, v * 0.7, 0, 'triangle'); hiss('bandpass', 2500, 6, 0.015, v * 0.3); break;
        case 'stomp': drop(95, 50, 0.16, v); hiss('lowpass', 900, 0.7, 0.07, v * 0.45); break;
        case 'heart': drop(72, 40, 0.2, v); drop(66, 38, 0.17, v * 0.7, 0.17); break;
        case 'anvil': ring(1320, [1, 2.76, 5.4, 8.93], 0.9, v); hiss('highpass', 4000, 0.8, 0.02, v * 0.6); break;
        case 'gong': ring(98, [1, 1.52, 2.03, 2.71, 3.4, 4.1], 5, v, 0.04); hiss('lowpass', 700, 0.6, 1.5, v * 0.25, 0, 0.3); break;
        case 'cym': hiss('highpass', 4800, 0.6, 1.9, v * 0.45); hiss('bandpass', 8500, 1, 1.2, v * 0.3); break;
        default: hiss('bandpass', 4200, 1.5, 0.05, v * 0.4);                         // a shaker
      }
    },
    pos: { x: 440, vol: 1, d: 0 }, WEAPON: WEAPON, MISSILE: MISSILE, BLAST: BLAST, ABIL: ABIL, AMB: AMB, WXS: WXS, SITE: SITE, amb: null, mus: null, INST: INST,
  };
})(typeof window !== 'undefined' ? window : globalThis);
