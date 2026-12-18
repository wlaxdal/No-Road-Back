// NO ROAD BACK - healing sounds to try (2026-12-17): five new ones beside the one the game plays now, to be heard on
// sounds.html and one picked. The game never loads this file: the one picked is moved into SOUNDS in audio.js, where it
// takes the place of aheal (the healing spell's cast) and of the ding that follows it (heal).
// Each recipe is the whole sound of a heal, as aheal and heal heard together are now.
(function () {
  'use strict';
  const A = G.Audio, S = A.SOUNDS;
  const add = function (id, label, note, pv, fn) { S[id] = { label: label, note: note, grp: 'Healing: five to pick from', trial: 1, pv: pv, max: 2, fn: fn }; };

  // what a heal sounds like today: the healing spell's two bells and hiss, and the ding as the soldier is mended
  add('hx_now', 'Now: the heal in the game', 'the cast and the ding heard today', 0.03, function (A) { S.aheal.fn(A); S.heal.fn(A); });

  // 1 - plucked strings running up a scale, the low string under them, a glint where the run ends
  add('hx_harp', '1 · Harp Run', 'plucked strings, running upward', 0.02, function (A) {
    const F = [587, 659, 740, 880, 988, 1175];
    for (let i = 0; i < F.length; i++) A.tone(F[i], 0.55 - i * 0.04, 'triangle', 0.046 + i * 0.004, 0, i * 0.034);
    A.tone(294, 0.5, 'sine', 0.029);
    A.tone(2350, 0.4, 'sine', 0.008, 0, 0.2);
  });

  // 2 - a breath of air rising, and a soft chord spreading out of it, note after note
  add('hx_bloom', '2 · Warm Bloom', 'a soft chord blooming out of a breath of air', 0.02, function (A) {
    A.rise = 1; A.sweep(0.32, 0.028, 450, 2000, 'bandpass', 0, 1.1); A.rise = 0;
    A.tone(349, 0.8, 'sine', 0.055, 0, 0.1);
    A.tone(440, 0.75, 'sine', 0.046, 0, 0.14);
    A.tone(523, 0.7, 'sine', 0.04, 0, 0.18);
    A.tone(698, 0.6, 'triangle', 0.022, 0, 0.22);
  });

  // 3 - three small bells, rising
  add('hx_bells', '3 · Three Bells', 'three small bells, rising', 0.02, function (A) {
    A.metal(659, 0.6, 0.045, 0, 1);
    A.metal(831, 0.6, 0.041, 0.07, 1);
    A.metal(988, 0.75, 0.043, 0.14, 1);
  });

  // 4 - two drops, a sparkle of water, a clear note in it and a warm one under it
  add('hx_water', '4 · Spring Water', 'drops and a sparkle of clear water', 0.03, function (A) {
    A.tone(420, 0.1, 'sine', 0.1, 1050);
    A.tone(620, 0.08, 'sine', 0.065, 1500, 0.09);
    A.sweep(0.4, 0.039, 1800, 4200, 'bandpass', 0.06, 5);
    A.metal(1047, 0.5, 0.054, 0.12, 1);
    A.tone(523, 0.45, 'sine', 0.069, 0, 0.1);
  });

  // 5 - a low pulse rising a fifth with its octave, two high notes a breath apart shimmering over it, a glitter of air
  add('hx_light', '5 · Rising Light', 'a low pulse rising, a shimmer over it', 0.02, function (A) {
    A.tone(220, 0.42, 'sine', 0.106, 330);
    A.tone(440, 0.42, 'triangle', 0.095, 660);
    A.tone(1320, 0.55, 'sine', 0.032, 0, 0.12);
    A.tone(1327, 0.55, 'sine', 0.032, 0, 0.12);
    A.sweep(0.3, 0.037, 3500, 9000, 'highpass', 0.1);
  });
})();
