// NO ROAD BACK - fresh tracks, five for each scenario, to be heard on music.html and kept or let go there. The game never
// loads this file, so none of them plays in it: those kept are moved into NEW in music.js, with their g and lift (the
// fifteen kept on 2026-12-17 are there now; the rest wait here).
// Each is a recipe as NEW's are: [scenario, name, style, key, scale, tempo, chords (one a bar, or two a bar in brackets),
// seed, other choices]. Among the other choices g is the track's level and lift its quiet opening raised, measured on
// music.html as TRIM and LIFT are. Fights and lords keep to strings, drums and low horns: no choir, voices or high winds.
(function (root) {
  'use strict';
  const A = root.G && root.G.Audio;
  if (!A || !A.trial) return;
  A.trial([
    ['title', 'The Last Gate', 'toccata', 'D', 'aeol', 96, [0, 5, 3, 4, 0, 5, 6, 0], 2001, { g: 0.932, lift: [2] }],
    ['title', 'Oath of the Company', 'pibroch', 'A', 'mixo', 72, [0, 6, 3, 0, 5, 6, 4, 0], 2002, { g: 0.73, lift: [7.5] }],
    ['title', 'Northward', 'wayfarer', 'G', 'dor', 104, [0, 6, 3, 0, 2, 3, 4, 0], 2003, { C: 'cello', Civ: 0, Cko: -1 }],
    ['title', 'What We Leave Behind', 'ballad', 'E', 'aeol', 70, [0, 3, 5, 2, 6, 3, 4, 0], 2004, { L: 'cello', C: 'horn', g: 0.895, lift: [9, 0.5] }],
    ['title', 'Muster at the Crossroads', 'march', 'F', 'dor', 100, [0, 6, 3, 0, 2, 6, 4, 0], 2005, { L2: 'fiddle', C: 'cello', g: 0.919, lift: [9] }],

    ['greenwood', 'Hazel and Thorn', 'wayfarer', 'D', 'maj', 112, [0, 3, 0, 4, 0, 3, 4, 0], 2011, { g: 1.047 }],
    ['greenwood', 'The Miller\'s Polska', 'polska', 'G', 'dor', 112, [0, 6, 3, 0, 0, 6, 4, 0], 2012, { g: 1.084 }],
    ['greenwood', 'Hunt in the Beechwood', 'hunt', 'F', 'maj', 120, [0, 3, 4, 0, 5, 3, 4, 0], 2013, { g: 1.12, lift: [5] }],
    ['greenwood', 'Dappled Light', 'pastoral', 'C', 'maj', 100, [0, 3, 5, 4, 0, 3, 4, 0], 2015, { L: 'ocarina', a: 'lute', g: 0.637, lift: [9] }],

    ['gloomweald', 'The Spider\'s Waltz', 'macabre', 'D', 'harm', 132, [0, 3, 0, 4, 5, 3, 4, 0], 2022, { L: 'celesta', C: 'cello', g: 0.775, lift: [5] }],
    ['gloomweald', 'Hag\'s Circle', 'trance', 'B', 'phry', 140, [0, 1, 0, 6, 0, 1, 6, 0], 2023, { m: 5, L: 'reed', C: 'aah', g: 0.638, lift: [9] }],
    ['gloomweald', 'Eyes in the Thicket', 'nocturne', 'F#', 'aeol', 64, [0, 5, 3, 4, 0, 5, 6, 0], 2024, { m: 8, L: 'ocarina', B: 'glass', g: 0.667, lift: [9] }],
    ['gloomweald', 'Under the Black Boughs', 'trem', 'C', 'dor', 62, [0, 3, 0, 6, 0, 3, 4, 0], 2025, { L: 'cello', C: 'celesta', g: 0.944, lift: [9] }],

    ['mire', 'Stilt-Walkers', 'trance', 'D', 'dor', 132, [0, 3, 1, 4, 0, 3, 6, 0], 2031, { m: 7, L: 'ocarina', g: 0.542, lift: [9] }],
    ['mire', 'Peat Smoke', 'pibroch', 'F', 'phry', 66, [0, 1, 0, 6, 0, 1, 5, 0], 2032, { L: 'reed', C: 'ocarina', g: 0.517, lift: [9] }],
    ['mire', 'Sunken Bells', 'ambient', 'C', 'phry', 60, [0, 1, 0, 5, 0, 1, 6, 0], 2033, { B: 'bell', L: 'cello', p: 'aah', g: 1.029, lift: [9, 9] }],
    ['mire', 'The Mire Remembers', 'hymn', 'F', 'aeol', 58, [0, [5, 3], 0, [6, 4], 0, [3, 5], 4, 0], 2035, { p: 'aah', L: 'voice', C: 'cello', B: 'glass', g: 0.667, lift: [9] }],

    ['barrow', 'Grave-Goods', 'pibroch', 'D', 'aeol', 64, [0, 6, 0, 3, 0, 6, 4, 0], 2041, { g: 0.898, lift: [6.5] }],
    ['barrow', 'The Cairn Watch', 'dirge', 'G', 'phry', 60, [0, 1, 6, 0, 0, 1, 5, 0], 2042, { L: 'cello', C: 'horn', g: 1.479 }],
    ['barrow', 'Bone Flutes', 'macabre', 'A', 'aeol', 120, [0, 5, 0, 4, 3, 0, 4, 0], 2043, { L: 'ocarina', g: 0.587, lift: [8.5] }],
    ['barrow', 'Kings Beneath the Hill', 'toccata', 'C', 'harm', 84, [0, 5, 3, 4, 0, 5, 4, 0], 2044, { g: 0.758, lift: [1] }],

    ['frostpeak', 'Sledge-Runners', 'polska', 'E', 'aeol', 112, [0, 6, 5, 6, 0, 6, 4, 0], 2051, { g: 1.161 }],
    ['frostpeak', 'The White Silence', 'trem', 'F#', 'aeol', 60, [0, 5, 0, 3, 0, 5, 4, 0], 2052, { L: 'glass', C: 'celesta', g: 1.011, lift: [9] }],
    ['frostpeak', 'Shelter in the Pass', 'ballad', 'D', 'mixo', 74, [0, 3, 6, 0, 5, 3, 4, 0], 2053, { L: 'horn', C: 'cello', g: 0.909, lift: [9] }],
    ['frostpeak', 'Avalanche Drums', 'taiko', 'B', 'aeol', 108, [0, 5, 6, 0, 3, 5, 6, 0], 2054, { L: 'horn', C: 'cello', p: 'strings', g: 0.829, lift: [1.5] }],

    ['ashen', 'Slag and Sparks', 'forge', 'D', 'phry', 104, [0, 6, 5, 1, 0, 6, 1, 0], 2061, { L: 'horn', g: 1.158, lift: [4.5] }],
    ['ashen', 'Cinderwalk', 'wayfarer', 'A', 'harm', 104, [0, 3, 4, 0, 5, 3, 4, 0], 2062, { L: 'reed', C: 'cello', Civ: 0, Cko: -1, a: 'dulcimer', g: 0.494, lift: [3.5] }],
    ['ashen', 'Ember Rite', 'trance', 'E', 'pdom', 150, [0, 1, 0, 3, 0, 6, 1, 0], 2064, { m: 9, L: 'reed', g: 0.561, lift: [9] }],
    ['ashen', 'Black Glass', 'toccata', 'F', 'phry', 92, [0, 1, 5, 6, 0, 1, 6, 0], 2065, { L: 'brass', g: 1.109 }],

    ['blight', 'Unravelling', 'clock', 'C', 'locr', 92, [0, 2, 1, 0, 4, 2, 1, 0], 2071, { a: 'marimba', g: 1.44, lift: [6.5] }],
    ['blight', 'The Hollow Choir', 'hymn', 'Ab', 'locr', 56, [0, [1, 4], 0, [2, 1], 0, [4, 1], 2, 0], 2072, { p: 'aah', C: 'glass', g: 0.757, lift: [9] }],
    ['blight', 'Static Sky', 'trem', 'D', 'locr', 64, [0, 4, 1, 0, 2, 4, 1, 0], 2074, { L: 'cello', g: 1.161, lift: [9] }],
    ['blight', 'Rift Toll', 'carillon', 'Bb', 'locr', 66, [0, 1, 4, 0, 0, 1, 2, 0], 2075, { L: 'horn', g: 0.83, lift: [9] }],

    ['coast', 'Wrecker\'s Moon', 'shanty', 'A', 'aeol', 116, [0, 6, 5, 4, 0, 6, 4, 0], 2081, { m: 8, g: 1.119, lift: [9] }],
    ['coast', 'Gull Cry', 'pastoral', 'F', 'mixo', 92, [0, 6, 3, 0, 5, 6, 4, 0], 2083, { L: 'ocarina', g: 0.783, lift: [9] }],
    ['coast', 'Salt Stars', 'nocturne', 'E', 'dor', 62, [0, 3, 0, 1, 6, 3, 4, 0], 2084, { m: 8, L: 'whistle', C: 'cello', B: 'bell', g: 0.581, lift: [9] }],
    ['coast', 'Net-Menders\' Dance', 'polska', 'C', 'mixo', 116, [0, 3, 6, 0, 0, 3, 4, 0], 2085, { L: 'reed', C: 'fiddle', g: 0.667, lift: [4] }],

    ['sporewood', 'Glimmercaps', 'mbox', 'Eb', 'lyd', 84, [0, 1, 0, 4, 0, 1, 5, 0], 2091, { m: 6, a: 'kalimba', L: 'marimba', wob: 20, g: 3.39, lift: [1.5] }],
    ['sporewood', 'Rootdeep', 'trance', 'G', 'dor', 120, [0, 3, 0, 6, 0, 3, 4, 0], 2092, { m: 5, L: 'kalimba', C: 'aah', g: 1.107, lift: [7.5] }],
    ['sporewood', 'Puffball Jig', 'jig', 'A', 'dor', 150, [0, 6, 0, 3, 2, 6, 3, 0], 2093, { L: 'marimba', C: 'ocarina', s: 'pizz', g: 0.999, lift: [4] }],
    ['sporewood', 'The Slow Bloom', 'ambient', 'C#', 'lyd', 62, [0, 1, 0, 1, 4, 1, 5, 0], 2094, { L: 'celesta', p: 'aah', B: 'kalimba', g: 1.19, lift: [8.5, 8] }],

    ['steppe', 'Khagan\'s Road', 'wayfarer', 'E', 'dor', 112, [0, 6, 3, 0, 0, 6, 4, 0], 2102, { L: 'gurdy', C: 'ney', pent: 1, g: 1.023 }],
    ['steppe', 'Endless Sky', 'pibroch', 'D', 'mixo', 70, [0, 0, 6, 0, 3, 3, 6, 0], 2103, { L: 'ney', C: 'gurdy', pent: 1, g: 0.58, lift: [9] }],
    ['steppe', 'Horse Fair', 'salt', 'G', 'mixo', 172, [0, 6, 0, 3, 0, 6, 4, 0], 2104, { L: 'fiddle', C: 'reed', g: 0.922, lift: [2.5] }],
    ['steppe', 'Dust of Riders', 'gallop', 'B', 'aeol', 140, [0, 3, 6, 0, 0, 3, 4, 0], 2105, { L: 'gurdy', C: 'cello', g: 1.161 }],

    ['ruins', 'Iron Liturgy', 'toccata', 'E', 'aeol', 88, [0, 5, 6, 0, 3, 5, 4, 0], 2111, { L: 'brass', g: 1.135 }],
    ['ruins', 'Ghost Legion', 'march', 'G', 'harm', 96, [0, 3, 5, 4, 0, 3, 4, 0], 2113, { L2: 'cello', p: 'aah', g: 0.929, lift: [9] }],
    ['ruins', 'The Empty Forum', 'ambient', 'A', 'dor', 64, [0, 2, 3, 0, 6, 3, 4, 0], 2114, { L: 'horn', B: 'bell', p: 'strings', g: 0.929, lift: [9, 9] }],
    ['ruins', 'Siege Engines', 'forge', 'C', 'phry', 100, [0, 6, 0, 1, 0, 6, 5, 0], 2115, { L: 'horn', g: 0.899, lift: [4.5] }],

    ['dunes', 'Oasis Night', 'nocturne', 'D', 'pdom', 64, [0, 1, 0, 6, 0, 1, 6, 0], 2121, { m: 8, a: 'dulcimer', L: 'ney', B: 'glass', g: 0.667, lift: [9] }],
    ['dunes', 'Sandstorm Rite', 'trance', 'E', 'hung', 150, [0, 5, 4, 0, 0, 5, 6, 0], 2122, { m: 7, g: 0.637, lift: [9] }],
    ['dunes', 'Tomb of the Sun-King', 'chant', 'F#', 'hung', 60, [0, 0, 5, 0, 0, 6, 4, 0], 2124, { C: 'ney', acc: 'gong', g: 1.021, lift: [3.5] }],
    ['dunes', 'Dune-Dancers', 'salt', 'C', 'pdom', 176, [0, 1, 0, 3, 0, 1, 6, 0], 2125, { L: 'ney', C: 'dulcimer', g: 0.699, lift: [5.5] }],

    ['peaks', 'Stormbreak', 'chase', 'G', 'dor', 150, [0, 6, 3, 0, 0, 6, 4, 0], 2131, { g: 1.186, lift: [3.5] }],
    ['peaks', 'The Last Ridge', 'pibroch', 'A', 'dor', 68, [0, 3, 6, 0, 0, 3, 4, 0], 2132, { g: 0.755, lift: [7.5] }],
    ['peaks', 'Where Eagles Turn', 'pastoral', 'E', 'lyd', 96, [0, 1, 5, 4, 0, 1, 4, 0], 2134, { C: 'horn', g: 0.637, lift: [9] }],
    ['peaks', 'Shattered Crown', 'epic', 'C', 'aeol', 96, [0, 3, 6, 2, 5, 3, 4, 0], 2135, { L: 'brass', g: 1.009, lift: [9] }],

    ['garden', 'Glasswing', 'clock', 'B', 'lyd', 100, [0, 5, 1, 4, 0, 5, 1, 0], 2141, { a: 'harp', L: 'celesta', B: 'glass', C: 'flute', g: 1.031, lift: [7] }],
    ['garden', 'Thistledown Dance', 'polska', 'D', 'lyd', 120, [0, 1, 0, 4, 0, 1, 5, 0], 2142, { L: 'flute', C: 'celesta', s: 'harp', g: 0.588, lift: [3.5] }],
    ['garden', 'Court of Mirrors', 'ballad', 'F', 'lyd', 84, [0, 1, 4, 0, 5, 1, 4, 0], 2143, { m: 6, L: 'celesta', B: 'glass', g: 0.838, lift: [9, 1.5] }],
    ['garden', 'Silver Fountain', 'hymn', 'Ab', 'lyd', 62, [0, [1, 4], 0, [5, 1], 0, [4, 1], 5, 0], 2144, { p: 'aah', L: 'glass', C: 'flute', B: 'celesta', g: 0.731, lift: [9] }],

    ['night', 'Wolf Hour', 'heart', 'D', 'phry', 64, [0, 1, 0, 0, 5, 6, 1, 0], 2151, { fast: 1, L: 'cello', g: 1.023 }],
    ['night', 'Stars Over the Column', 'nocturne', 'G', 'dor', 60, [0, 3, 0, 6, 0, 3, 4, 0], 2152, { m: 8, L: 'ocarina', g: 0.555, lift: [9] }],
    ['night', 'The Long Watch', 'pibroch', 'E', 'aeol', 62, [0, 5, 0, 6, 0, 5, 4, 0], 2153, { pm: ['rL', 'rbL', 'rbLC', 'rbdLC'], g: 0.773, lift: [7] }],
    ['night', 'Dark Waters', 'trem', 'A', 'phry', 56, [0, 1, 0, 1, 0, 5, 6, 0], 2154, { L: 'ocarina', g: 0.513, lift: [9] }],
    ['night', 'Embers and Owls', 'ambient', 'C', 'aeol', 58, [0, 5, 3, 4, 0, 5, 6, 0], 2155, { L: 'whistle', B: 'kalimba', p: 'strings', g: 0.573, lift: [9, 9] }],

    ['stop', 'Mending Hour', 'nocturne', 'F', 'maj', 64, [0, 3, 0, 4, 0, 3, 4, 0], 2161, { a: 'lute', L: 'flute', g: 0.414, lift: [9] }],
    ['stop', 'Warm Hands', 'wayfarer', 'G', 'maj', 92, [0, 3, 4, 0, 0, 3, 4, 0], 2162, { L: 'whistle', C: 'cello', Civ: 0, Cko: -1, g: 0.373, lift: [3.5] }],
    ['stop', 'Washing Day', 'pastoral', 'D', 'mixo', 88, [0, 3, 0, 6, 5, 3, 6, 0], 2163, { L: 'ocarina', a: 'lute', g: 0.438, lift: [9] }],
    ['stop', 'A Turn Around the Fire', 'polska', 'A', 'dor', 100, [0, 6, 3, 0, 2, 6, 3, 0], 2164, { L: 'flute', C: 'cello', s: 'harp', g: 0.423, lift: [3.5] }],
    ['stop', 'Candle and Psalter', 'hymn', 'E', 'maj', 60, [0, 5, [3, 4], 0, 3, [0, 5], 4, 0], 2165, { p: 'organ', L: 'cello', C: 'flute', g: 0.508, lift: [6] }],

    // strings, drums and low horns only
    ['battle', 'Cut Through', 'skirmish', 'D', 'aeol', 138, [0, 0, 5, 5, 6, 6, 4, 4], 2171, { g: 1.096 }],
    ['battle', 'Hold Fast', 'onslaught', 'E', 'harm', 132, [0, 0, 3, 3, 5, 5, 4, 4], 2172, { g: 1.084 }],
    ['battle', 'Blood and Rain', 'steel', 'G', 'phry', 140, [0, 0, 1, 1, 6, 6, 5, 5], 2173, { L: 'cello', Lv: 0.1, Civ: -2, Cko: 0, kit: 'toms', ap: 'gallop', g: 1.109 }],
    ['battle', 'Spear and Drum', 'taiko', 'B', 'dor', 124, [0, 0, 6, 6, 3, 3, 4, 4], 2174, { intro: 1, dens: 'm', L: 'cello', C: 'strings', p: 'strings', r: 'cello', g: 1.202 }],
    ['battle', 'The Breaking', 'charge', 'A', 'aeol', 168, [0, 3, 0, 3, 5, 6, 4, 4], 2175, { L: 'cello', C: 'horn', p: 'strings', a: 'tremstr', g: 1.096, lift: [0.5] }],
    // five more fights (2026-12-18), each in a style no other fresh fight uses or set another way. Their g is an estimate
    // (that of the other fresh fights), not measured: MusicCheck would not finish in a background tab that day
    ['battle', 'Ravens Over the Field', 'chase', 'C', 'harm', 156, [0, 0, 5, 5, 3, 3, 4, 4], 2176, { L: 'cello', C: 'strings', Cko: 0, g: 1.1 }],
    ['battle', 'Iron Tide', 'forge', 'D', 'aeol', 126, [0, 6, 0, 5, 0, 6, 4, 4], 2177, { L: 'horn', p: 'strings', C: 'cello', g: 1.1 }],
    ['battle', 'Wolves at the Flank', 'gallop', 'G', 'dor', 160, [0, 0, 6, 6, 3, 3, 4, 0], 2178, { a: 'pizz', L: 'cello', C: 'horn', g: 1.1 }],
    ['battle', 'The Line Holds', 'steel', 'Bb', 'harm', 120, [0, 0, 5, 5, 3, 3, 4, 4], 2179, { kit: 'timp', ap: 'ost', L: 'strings', Lo: -1, C: 'horn', Cm: 'guide', Cv: 0.03, p: 'tremstr', pv: 0.009, po: -1, g: 1.1 }],
    ['battle', 'Last Light on Spears', 'onslaught', 'F#', 'dor', 146, [0, 3, 0, 6, 0, 3, 4, 4], 2180, { L: 'fiddle', C: 'cello', g: 1.1 }],

    ['lord', 'Hall of the Tyrant', 'toccata', 'D', 'harm', 112, [0, 3, 0, 5, 3, 5, 4, 4], 2181, { a: 'cello', b: 'bass', p: 'horn', L: 'strings', C: 'cello', g: 1.668, lift: [0.5] }],
    ['lord', 'Kingsbane', 'skirmish', 'F#', 'phry', 144, [0, 0, 1, 1, 5, 5, 6, 6], 2182, { g: 1.789 }],
    ['lord', 'Throne-Breaker', 'onslaught', 'C', 'aeol', 138, [0, 6, 5, 4, 0, 6, 5, 4], 2183, { L: 'strings', C: 'cello', g: 1.631 }],
    ['lord', 'Single Combat', 'epic', 'E', 'phry', 120, [0, 1, 0, 6, 0, 1, 5, 6], 2185, { L: 'cello', C: 'horn', p: 'strings', a: 'tremstr', g: 1.466, lift: [9] }],

    ['victory', 'Ring Out', 'carillon', 'D', 'maj', 96, [0, 4, 5, 3, 0, 3, 4, 0], 2191, { g: 0.946, lift: [9] }],
    ['victory', 'Free Roads', 'wayfarer', 'A', 'maj', 116, [0, 5, 3, 4, 0, 5, 4, 0], 2192, { L: 'whistle', C: 'fiddle', g: 0.459, lift: [3.5] }],
    ['victory', 'Torches on the Walls', 'polska', 'G', 'maj', 120, [0, 4, 0, 3, 5, 3, 4, 0], 2193, { g: 0.961 }],
    ['victory', 'Laurels', 'fanfare', 'C', 'lyd', 100, [0, 1, 0, 4, 0, 1, 4, 0], 2194, { L: 'horn', p: 'strings', g: 0.76, lift: [6.5] }],
    ['victory', 'The Hunt Is Over', 'hunt', 'F', 'mixo', 124, [0, 6, 3, 0, 0, 6, 4, 0], 2195, { g: 1.051, lift: [4] }],

    ['defeat', 'Ashes of the Column', 'pibroch', 'G', 'aeol', 58, [0, 6, 5, 6, 3, 5, 4, 0], 2201, { pm: ['rL', 'rbL', 'rbLC', 'rbLC'], g: 0.523, lift: [6.5] }],
    ['defeat', 'No Grave, No Name', 'dirge', 'A', 'aeol', 56, [0, 3, 0, 5, 3, 0, 4, 0], 2202, { m: 6, L: 'cello', C: 'voice', B: 'bell', g: 0.923 }],
    ['defeat', 'The Road Forgets', 'nocturne', 'E', 'aeol', 56, [0, 6, 5, 4, 0, 3, 4, 0], 2203, { m: 8, L: 'cello', C: 'voice', shape: 'fall', g: 0.753, lift: [9, 0.5] }],
    ['defeat', 'Crows', 'heart', 'C#', 'aeol', 56, [0, 0, 5, 5, 3, 3, 4, 0], 2204, { L: 'ocarina', B: 'bell', g: 0.412 }],
    ['defeat', 'Carried Home', 'hymn', 'F', 'aeol', 54, [0, [3, 5], 0, [6, 4], 5, [3, 4], 4, 0], 2205, { p: 'strings', L: 'horn', C: 'cello', shape: 'fall', g: 0.494, lift: [9] }]
  ]);
})(typeof window !== 'undefined' ? window : globalThis);
