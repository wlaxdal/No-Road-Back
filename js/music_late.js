// NO ROAD BACK - twenty fights for the later lands (land 4 on), to be heard on music.html and kept or let go there, as
// the fresh tracks are (2026-12-21). The game never loads this file. Four tiers, heavier as the march goes on:
//   lands 4-5  the column hardened: steady drive, 128-150
//   lands 6-7  epic and legendary foes: harmonic and phrygian, heavier drums, 112-172
//   land 8     the second cycle, ancients met: odd meters and darker scales, 100-186
//   land 9 on  the endless road: the fastest and darkest, locrian, phrygian dominant, kettle drums, 132-180
// Fights keep to strings, drums and low horns: no choir, voices or high winds (every style's other parts are set so).
// Their g is set from a rough level check (plain loudness after the opening, 6-20s, matched to the measured fresh fights
// Cut Through to The Breaking, 2026-12-21): MusicCheck would not finish in a background tab. Measure before building any in.
(function (root) {
  'use strict';
  const A = root.G && root.G.Audio;
  if (!A || !A.trial) return;
  const T = [
    // ---- lands 4-5
    ['battle', 'Iron Resolve', 'steel', 'C', 'aeol', 136, [0, 0, 5, 5, 6, 6, 4, 4], 2301, { L: 'cello', C: 'horn', Cm: 'guide', Cv: 0.03, kit: 'half', ap: 'ost', g: 1.165 }],
    ['battle', 'Shield and Shoulder', 'skirmish', 'G', 'dor', 132, [0, 0, 6, 6, 3, 3, 4, 4], 2302, { g: 1.087 }],
    ['battle', 'The Mercenary\'s Due', 'chase', 'E', 'aeol', 148, [0, 5, 6, 0, 0, 5, 4, 4], 2303, { L: 'cello', C: 'strings', Cko: 0, g: 1.467 }],
    ['battle', 'Lances Lowered', 'gallop', 'A', 'aeol', 150, [0, 0, 5, 5, 6, 6, 4, 0], 2304, { a: 'pizz', r: 'cello', L: 'fiddle', C: 'horn', g: 1.704 }],
    ['battle', 'Hammerfall', 'forge', 'F', 'phry', 128, [0, 1, 0, 6, 0, 1, 5, 0], 2305, { L: 'horn', C: 'cello', p: 'strings', r: 'cello', g: 1.027 }],
    // ---- lands 6-7
    ['battle', 'Banners in the Smoke', 'onslaught', 'D', 'harm', 144, [0, 0, 3, 3, 5, 5, 4, 4], 2306, { L: 'strings', C: 'cello', g: 1.139 }],
    ['battle', 'Drums of the Long War', 'taiko', 'C#', 'aeol', 120, [0, 5, 6, 0, 3, 5, 6, 0], 2307, { intro: 1, dens: 'm', L: 'cello', C: 'strings', p: 'strings', r: 'cello', g: 1.075 }],
    ['battle', 'Crimson Gallop', 'charge', 'Bb', 'harm', 172, [0, 3, 0, 3, 5, 6, 4, 4], 2308, { L: 'cello', C: 'horn', p: 'strings', a: 'tremstr', g: 1.1 }],
    ['battle', 'Veterans\' Wrath', 'steel', 'Ab', 'phry', 146, [0, 0, 1, 1, 5, 5, 6, 6], 2309, { L: 'tremstr', Lo: -1, Lv: 0.085, C: 'cello', Civ: 0, Cko: 0, pvc: 'pow', po: -1, kit: 'three', g: 1.126 }],
    ['battle', 'No Quarter', 'epic', 'E', 'harm', 112, [0, 5, 3, 4, 0, 5, 4, 4], 2310, { L: 'cello', C: 'horn', p: 'strings', a: 'tremstr', g: 1.646 }],
    // ---- land 8
    ['battle', 'The Second Crossing', 'odd', 'D', 'phry', 176, [0, 1, 0, 6, 0, 1, 5, 0], 2311, { m: 7, a: 'pizz', b: 'bass', L: 'cello', C: 'horn', g: 1.536 }],
    ['battle', 'Ancient Foes', 'toccata', 'G', 'harm', 100, [0, 5, 3, 4, 0, 5, 4, 4], 2312, { a: 'cello', b: 'bass', p: 'horn', L: 'strings', C: 'cello', g: 1.572 }],
    ['battle', 'Riders of the Pale', 'onslaught', 'B', 'phry', 150, [0, 1, 0, 6, 0, 1, 5, 5], 2313, { L: 'fiddle', C: 'cello', g: 1.113 }],
    ['battle', 'Gilded Ruin', 'skirmish', 'F#', 'hung', 140, [0, 0, 4, 4, 5, 5, 4, 0], 2314, { L: 'strings', C: 'cello', g: 1.179 }],
    ['battle', 'Nine Steps to the Grave', 'odd', 'A', 'harm', 186, [0, 0, 4, 4, 5, 5, 4, 0], 2315, { m: 9, a: 'pizz', b: 'bass', L: 'fiddle', C: 'cello', g: 1.743 }],
    // ---- land 9 on
    ['battle', 'World\'s Edge', 'steel', 'Eb', 'locr', 152, [0, 0, 1, 1, 4, 4, 1, 1], 2316, { L: 'cello', Lv: 0.1, C: 'horn', Cm: 'guide', Cv: 0.03, p: 'tremstr', pv: 0.009, po: -1, kit: 'timp', g: 1.152 }],
    ['battle', 'The March Without End', 'charge', 'C', 'pdom', 180, [0, 1, 0, 3, 0, 1, 6, 0], 2317, { L: 'strings', C: 'horn', p: 'strings', a: 'tremstr', g: 1.206 }],
    ['battle', 'Last of the Living', 'onslaught', 'E', 'locr', 156, [0, 1, 0, 4, 0, 1, 2, 0], 2318, { L: 'cello', C: 'strings', g: 1.063 }],
    ['battle', 'Bloodied Crown', 'taiko', 'F', 'hung', 132, [0, 0, 5, 5, 4, 4, 5, 0], 2319, { intro: 1, dens: 'b', L: 'horn', C: 'cello', p: 'strings', r: 'cello', g: 0.854 }],
    ['battle', 'Unbroken', 'chase', 'D', 'harm', 168, [0, 0, 5, 5, 3, 3, 4, 4], 2320, { a: 'pizz', L: 'cello', C: 'strings', Cko: 0, g: 1.45 }]
  ];
  A.trial(T);
  // music.html lists them apart, under their tiers
  const id = function (r) { return r[0] + '_' + r[7]; };
  A.LATE = [
    { name: 'Late fights: lands 4-5', note: 'the column hardened', ids: T.slice(0, 5).map(id) },
    { name: 'Late fights: lands 6-7', note: 'epic and legendary foes', ids: T.slice(5, 10).map(id) },
    { name: 'Late fights: land 8', note: 'the second cycle, ancients met', ids: T.slice(10, 15).map(id) },
    { name: 'Late fights: land 9 on', note: 'the endless road', ids: T.slice(15, 20).map(id) }];
  A.LATE.forEach(function (g) { g.ids.forEach(function (x) { if (A.BYID[x]) A.BYID[x].late = 1; }); });
})(typeof window !== 'undefined' ? window : globalThis);
