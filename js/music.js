// NO ROAD BACK - music: a small band, synthesised as it plays (no audio files). Each scenario - the title screen, each land,
// a night road, a stop, a fight, a lord, a lord's fall, a defeat - has its own tracks. The band plays one at random, moves to
// another when it has been played through, and crosses between them when the scenario changes: a fight breaks in at once,
// and the march picks up again where it stopped. music.html lists every track to hear and pick from: the game plays the
// picked tracks of a scenario, or all of them while none of that scenario is picked.
(function (root) {
  'use strict';
  const G = root.G, A = G && G.Audio;
  if (!A) return;
  const clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; };

  // ---------------- keys, scales and the notation of a tune ----------------
  const SCALE = { maj: [0, 2, 4, 5, 7, 9, 11], mixo: [0, 2, 4, 5, 7, 9, 10], lyd: [0, 2, 4, 6, 7, 9, 11], aeol: [0, 2, 3, 5, 7, 8, 10], dor: [0, 2, 3, 5, 7, 9, 10],
    phry: [0, 1, 3, 5, 7, 8, 10], harm: [0, 2, 3, 5, 7, 8, 11], locr: [0, 1, 3, 5, 6, 8, 10], pdom: [0, 1, 4, 5, 7, 8, 10], hung: [0, 2, 3, 6, 7, 8, 11] };
  const MODE = { maj: 'major', mixo: 'mixolydian', lyd: 'lydian', aeol: 'minor', dor: 'dorian', phry: 'phrygian', harm: 'harmonic minor', locr: 'locrian', pdom: 'phrygian dominant', hung: 'gypsy minor' };
  const KEY = { E: 82.41, F: 87.31, 'F#': 92.5, G: 98, Ab: 103.83, A: 110, Bb: 116.54, B: 123.47, C: 130.81, 'C#': 138.59, D: 146.83, Eb: 155.56 };
  const NOTE = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];
  const keyName = function (f) { return NOTE[((Math.round(12 * Math.log2(f / 261.63)) % 12) + 12) % 12]; };
  // how the eighths of a bar fall into beats: 4/4, 6/8 (a jig), 3/4 (a waltz, given as [2, 2, 2]), and the odd ones
  const GR = { 5: [3, 2], 6: [3, 3], 7: [3, 2, 2], 8: [2, 2, 2, 2], 9: [2, 2, 2, 3] };
  const starts = function (gr) { const s = []; let p = 0; for (const g of gr) { s.push(p); p += g; } return s; };
  const meter = function (t) { return t.m === 6 ? (t.gr[0] === 2 ? '3/4' : '6/8') : t.m === 8 ? '4/4' : t.m + '/8'; };
  // A tune is written in eighth notes, bars split by "|": a number is a step of the scale (0 the key note, 7 the octave,
  // -1 the step below), "#" or "b" after it a half step up or down, "-" holds the note before, "." is a rest.
  // a and b are its two four-bar halves; prog is the chord under each of the eight bars (two in brackets: half a bar each).
  function bars(str) { return str.split('|').map(function (b) { return b.trim().split(/\s+/); }); }
  const isNote = function (t) { return t !== undefined && t !== '.' && t !== '-'; };
  const parse = function (t) { return { d: parseInt(t, 10), x: t.indexOf('#') > 0 ? 1 : t.indexOf('b') > 0 ? -1 : 0 }; };
  function rngOf(seed) { let a = seed >>> 0; return function () { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

  // ---------------- the first band's tracks (as they were) ----------------
  const TUNES = {
    title: { root: 146.83, scale: 'aeol', bpm: 72, lead: 'bell', oct: 2, pad: 'pad', prog: [0, 5, 2, 6, 0, 5, 3, 4],
      a: '0 - 2 3 4 - - 2 | 5 - 4 - 2 - - - | 4 - 5 7 6 - 4 - | 4 - - - - - . .', b: '7 - - 6 4 - 5 - | 4 - 2 - 0 - - - | 3 - 4 5 4 - 2 - | 0 - - - - - . .' },
    greenwood: { root: 146.83, scale: 'mixo', bpm: 100, lead: 'flute', oct: 2, pad: 'pad', prog: [0, 6, 3, 0, 0, 6, 3, 0],
      a: '4 - 4 5 7 - 5 4 | 2 - 4 - 0 - - . | 4 - 4 5 7 - 9 7 | 8 - 7 - 7 - - .', b: '7 - 9 7 5 - 4 - | 5 - 4 2 0 - 2 - | 4 - 5 4 2 - 0 2 | 0 - - - . . . .' },
    gloomweald: { root: 110, scale: 'aeol', bpm: 88, lead: 'reed', oct: 2, pad: 'pad', prog: [0, 0, 5, 6, 0, 0, 3, 4],
      a: '0 - 2 - 4 - - 2 | 0 - - - . . 4 5 | 7 - 5 - 4 - 2 - | 4 - - - - - . .', b: '7 - - 5 4 - 2 - | 4 - - 2 0 - - . | 5 - 4 - 2 - 0 - | 0 - - - . . . .' },
    mire: { root: 82.41, scale: 'phry', bpm: 80, lead: 'reed', oct: 2, pad: 'pad', prog: [0, 0, 1, 0, 0, 0, 6, 0],
      a: '0 - - - 1 - 0 - | . . . . 4 - 3 - | 1 - - - 0 - - - | . . . . . . . .', b: '4 - - 5 4 - 3 - | 1 - - - . . . . | 3 - 1 - 0 - - - | . . . . . . . .' },
    barrow: { root: 146.83, scale: 'dor', bpm: 76, lead: 'voice', oct: 1, pad: 'choir', prog: [0, 0, 6, 6, 3, 3, 0, 0],
      a: '4 - - - 7 - - - | 6 - - - 4 - - - | 5 - - 4 2 - - - | 4 - - - - - . .', b: '7 - - - 8 - 7 - | 6 - - - 4 - - - | 3 - - 2 0 - - - | 0 - - - - - . .' },
    frostpeak: { root: 92.5, scale: 'aeol', bpm: 92, lead: 'bell', oct: 3, pad: 'pad', prog: [0, 5, 2, 6, 0, 5, 3, 4],
      a: '0 . 4 . 7 . 4 . | 5 . 7 . 9 . 7 . | 4 . 7 . 9 . 7 . | 8 - 7 - 4 - - .', b: '7 . 9 . 11 . 9 . | 7 . 5 . 4 . 2 . | 4 . 5 . 7 . 4 . | 0 - - - . . . .' },
    ashen: { root: 130.81, scale: 'harm', bpm: 104, lead: 'brass', oct: 1, pad: 'pad', prog: [0, 0, 3, 4, 0, 5, 4, 0],
      a: '0 - - 2 3 - 2 0 | 4 - - - 3 - 2 - | 3 - - 4 5 - 4 3 | 4 - - - 6 - 4 .', b: '7 - - 6 5 - 4 - | 5 - 4 3 2 - 0 - | 4 - 3 - 2 - 6 - | 7 - - - . . . .' },
    blight: { root: 123.47, scale: 'locr', bpm: 84, lead: 'glass', oct: 2, pad: 'choir', prog: [0, 0, 4, 0, 0, 1, 4, 0],
      a: '0 - - - 4 - - 3 | 1 - - - . . . . | 0 - 3 - 4 - 6 - | 5 - - - - - . .', b: '7 - - 6 4 - - - | 3 - 1 - 0 - - - | . . 4 - 3 - 1 - | 0 - - - . . . .' },
    coast: { root: 130.81, scale: 'dor', bpm: 108, lead: 'reed', oct: 2, pad: 'pad', prog: [0, 6, 0, 3, 0, 6, 3, 0],
      a: '0 - 2 4 4 - 2 0 | 6 - 4 - 2 - - . | 0 - 2 4 4 - 5 7 | 7 - 5 - 4 - - .', b: '7 - 7 5 4 - 2 - | 3 - 2 0 2 - - . | 4 - 5 4 2 - 0 2 | 0 - - - . . . .' },
    sporewood: { root: 103.83, scale: 'phry', bpm: 82, lead: 'glass', oct: 2, pad: 'choir', prog: [0, 1, 0, 5, 0, 1, 3, 0],
      a: '0 . . 3 1 - - . | 4 - 3 - 1 - 0 - | . . 5 - 4 - 3 - | 1 - - - - - . .', b: '7 - 5 - 4 - - 3 | 1 - - - 3 - - . | 4 . 3 . 1 . 0 . | 0 - - - . . . .' },
    steppe: { root: 146.83, scale: 'dor', bpm: 112, lead: 'pluck', oct: 2, pad: 'pad', prog: [0, 0, 6, 0, 3, 3, 6, 0],
      a: '0 0 4 - 0 0 4 - | 6 - 4 2 0 - - . | 0 0 4 - 4 4 7 - | 6 - 7 - 4 - - .', b: '7 7 9 - 7 - 6 4 | 3 - 4 6 4 - - . | 6 6 4 - 2 2 0 - | 0 - - - . . . .' },
    ruins: { root: 98, scale: 'aeol', bpm: 78, lead: 'bell', oct: 2, pad: 'pad', prog: [0, 5, 3, 4, 0, 5, 6, 0],
      a: '0 . 0 4 . 0 . 2 | 5 . 5 7 . 5 . 4 | 3 . 3 5 . 3 . 2 | 4 - - - 6 - - .', b: '7 . 7 4 . 7 . 5 | 5 . 4 2 . 0 . 2 | 6 . 6 4 . 2 . 1 | 0 - - - . . . .' },
    dunes: { root: 110, scale: 'pdom', bpm: 90, lead: 'reed', oct: 2, pad: 'pad', prog: [0, 0, 1, 0, 0, 3, 1, 0],
      a: '0 - 1 2 1 - 0 - | 4 - - 3 2 - 1 - | 0 - 1 2 4 - 5 4 | 4 - - - - - . .', b: '7 - 8 7 5 - 4 - | 5 4 2 1 2 - - . | 4 - 2 1 0 - 1 - | 0 - - - . . . .' },
    peaks: { root: 87.31, scale: 'dor', bpm: 96, lead: 'brass', oct: 2, pad: 'choir', prog: [0, 3, 6, 0, 5, 3, 4, 0],
      a: '0 - - - 4 - - - | 7 - - 6 4 - - . | 6 - - 4 6 - 7 - | 9 - - - 7 - - .', b: '11 - - 9 7 - - - | 6 - 7 - 4 - - . | 3 - 4 - 2 - 0 - | 0 - - - - - . .' },
    garden: { root: 123.47, scale: 'lyd', bpm: 86, lead: 'glass', oct: 3, pad: 'choir', prog: [0, 1, 0, 4, 0, 1, 5, 0],
      a: '4 . 7 . 3 . 7 . | 2 - - 3 4 - - . | 4 . 7 . 9 . 7 . | 8 - - - - - . .', b: '7 . 4 . 3 . 2 . | 1 - 2 - 4 - - . | 5 . 4 . 3 . 1 . | 0 - - - . . . .' }
  };
  // in a fight every land shared one shape: a driving bass under short stabs, in that land's own key
  const FIGHT = { prog: [0, 0, 0, 0, 5, 5, 4, 4], ost: [0, 0, 7, 0, 0, 0, 7, 0], kick: [0, 3, 4], a: '0 . 0 . 3 . 2 . | 0 . 0 . 4 - 3 . | 0 . 0 . 3 . 2 . | 4 - 3 - 2 - 0 .', b: '5 . 5 . 7 - 5 . | 5 . 5 . 4 - 2 . | 4 . 4 . 6 - 4 . | 4 - 3 - 2 - 0 -' };
  const NAMES = { title: 'The Long Road', greenwood: 'The Greenwood Road', gloomweald: 'Gloomweald', mire: 'The Sunken Mire', barrow: 'The Barrowlands', frostpeak: 'Frostpeak', ashen: 'The Ashen Waste', blight: 'The Blight',
    coast: 'The Amber Coast', sporewood: 'The Sporewood', steppe: 'The Red Steppe', ruins: 'The Iron Ruins', dunes: 'The Scorched Dunes', peaks: 'The Shattered Peaks', garden: 'The Glass Garden' };
  const RECIPES = [
    // scenario, name, root, scale, bpm, lead, octave, pad, chords, style, seed, (highest note)
    ['title', 'Ashes of Home', 110, 'aeol', 66, 'voice', 2, 'choir', [0, 3, 6, 4, 0, 3, 5, 0], 'slow', 11],
    ['title', 'Roll of the Fallen', 146.83, 'dor', 70, 'pluck', 2, 'pad', [0, 6, 5, 6, 0, 2, 6, 0], 'call', 12],
    ['title', 'Lantern at the Gate', 130.81, 'aeol', 76, 'glass', 2, 'choir', [0, 5, 3, 4, 0, 5, 6, 0], 'arp', 13],
    ['title', 'Before the March', 98, 'dor', 80, 'flute', 3, 'pad', [0, 3, 0, 6, 0, 3, 4, 0], 'flow', 14],
    ['greenwood', 'King\'s Highway', 130.81, 'mixo', 100, 'brass', 1, 'pad', [0, 4, 3, 0, 5, 3, 4, 0], 'call', 25],
    ['greenwood', 'Poacher\'s Jig', 98, 'mixo', 116, 'pluck', 3, 'pad', [0, 6, 0, 3, 0, 6, 3, 0], 'dance', 22],
    ['greenwood', 'Under the Oaks', 130.81, 'mixo', 92, 'flute', 1, 'pad', [0, 3, 0, 4, 5, 3, 6, 0], 'flow', 23],
    ['greenwood', 'Morning Muster', 110, 'dor', 100, 'reed', 2, 'pad', [0, 6, 3, 0, 0, 6, 2, 0], 'call', 24],
    ['gloomweald', 'Webs in the Canopy', 110, 'phry', 84, 'pluck', 2, 'pad', [0, 1, 0, 6, 0, 1, 6, 0], 'arp', 31],
    ['gloomweald', 'No Sun Here', 98, 'aeol', 80, 'voice', 2, 'choir', [0, 5, 0, 3, 0, 5, 4, 0], 'slow', 32],
    ['gloomweald', 'The Old Trees Watch', 123.47, 'aeol', 90, 'reed', 2, 'pad', [0, 6, 5, 4, 0, 6, 3, 0], 'flow', 33],
    ['gloomweald', 'Lost Path', 110, 'dor', 86, 'flute', 2, 'pad', [0, 0, 3, 6, 0, 0, 2, 0], 'sparse', 34],
    ['mire', 'Slow Water', 82.41, 'phry', 72, 'voice', 2, 'choir', [0, 0, 1, 0, 0, 6, 1, 0], 'slow', 41],
    ['mire', 'Lights in the Fog', 87.31, 'aeol', 78, 'glass', 3, 'pad', [0, 5, 0, 6, 0, 5, 3, 0], 'sparse', 42],
    ['mire', 'Rot and Reed', 82.41, 'phry', 84, 'reed', 2, 'pad', [0, 1, 6, 0, 0, 1, 3, 0], 'call', 43],
    ['mire', 'The Drowned Bell', 73.42, 'phry', 76, 'bell', 3, 'choir', [0, 0, 6, 0, 0, 1, 6, 0], 'arp', 44],
    ['barrow', 'Kings Under Stone', 146.83, 'aeol', 70, 'brass', 1, 'choir', [0, 5, 6, 0, 3, 5, 4, 0], 'slow', 51],
    ['barrow', 'Cold Vigil', 130.81, 'dor', 74, 'glass', 2, 'choir', [0, 0, 3, 3, 6, 6, 0, 0], 'sparse', 52],
    ['barrow', 'Procession', 110, 'aeol', 80, 'voice', 2, 'choir', [0, 6, 0, 6, 5, 5, 4, 0], 'call', 53],
    ['barrow', 'Names Worn Away', 123.47, 'dor', 68, 'bell', 2, 'pad', [0, 3, 0, 6, 0, 3, 2, 0], 'slow', 54],
    ['frostpeak', 'The High Pass', 92.5, 'aeol', 96, 'flute', 3, 'pad', [0, 5, 6, 0, 0, 5, 4, 0], 'flow', 61],
    ['frostpeak', 'Snowblind', 98, 'dor', 88, 'glass', 3, 'choir', [0, 3, 6, 5, 0, 3, 4, 0], 'arp', 62, 11],
    ['frostpeak', 'Ice Chimes', 110, 'aeol', 100, 'bell', 3, 'pad', [0, 6, 5, 6, 0, 2, 6, 0], 'arp', 63, 11],
    ['frostpeak', 'Thin Air', 82.41, 'aeol', 84, 'voice', 2, 'choir', [0, 5, 0, 2, 0, 5, 6, 0], 'sparse', 64],
    ['ashen', 'Cinder March', 130.81, 'harm', 108, 'brass', 1, 'pad', [0, 0, 5, 4, 0, 3, 4, 0], 'call', 71],
    ['ashen', 'Forge of the Mountain', 110, 'phry', 100, 'reed', 2, 'pad', [0, 1, 0, 6, 0, 1, 3, 0], 'dance', 72],
    ['ashen', 'Red Sky', 146.83, 'harm', 96, 'voice', 1, 'choir', [0, 5, 3, 4, 0, 5, 4, 0], 'slow', 73],
    ['ashen', 'Brimstone', 98, 'harm', 112, 'pluck', 2, 'pad', [0, 3, 4, 0, 5, 3, 4, 0], 'arp', 74],
    ['blight', 'Wrong Stars', 123.47, 'locr', 80, 'glass', 2, 'choir', [0, 4, 0, 1, 0, 4, 1, 0], 'sparse', 81],
    ['blight', 'The Rift Hums', 110, 'locr', 76, 'voice', 2, 'choir', [0, 0, 1, 0, 0, 2, 1, 0], 'slow', 82],
    ['blight', 'Unmaking', 130.81, 'phry', 88, 'reed', 2, 'pad', [0, 1, 6, 1, 0, 1, 4, 0], 'call', 83],
    ['blight', 'What Walks Behind', 92.5, 'locr', 84, 'bell', 3, 'choir', [0, 2, 4, 0, 0, 2, 1, 0], 'arp', 84],
    ['coast', 'False Beacons', 110, 'dor', 96, 'flute', 2, 'pad', [0, 3, 6, 0, 0, 3, 4, 0], 'flow', 101],
    ['coast', 'Wreckers\' Reel', 146.83, 'mixo', 120, 'pluck', 2, 'pad', [0, 6, 0, 4, 0, 6, 3, 0], 'dance', 102],
    ['coast', 'Salt on the Wind', 130.81, 'dor', 88, 'voice', 1, 'choir', [0, 0, 3, 6, 0, 5, 6, 0], 'slow', 103],
    ['sporewood', 'Soft Ground', 98, 'phry', 76, 'voice', 2, 'choir', [0, 1, 0, 3, 0, 1, 6, 0], 'slow', 111],
    ['sporewood', 'Glowcaps', 116.54, 'aeol', 90, 'bell', 3, 'pad', [0, 5, 3, 0, 0, 5, 1, 0], 'arp', 112, 11],
    ['sporewood', 'It Breathes', 103.83, 'locr', 80, 'reed', 2, 'choir', [0, 0, 1, 4, 0, 0, 1, 0], 'sparse', 113],
    ['steppe', 'Riders on the Ridge', 130.81, 'dor', 118, 'brass', 1, 'pad', [0, 6, 0, 3, 0, 6, 4, 0], 'call', 121],
    ['steppe', 'Grass to the Sky', 146.83, 'mixo', 100, 'flute', 2, 'pad', [0, 0, 6, 3, 0, 4, 6, 0], 'flow', 122],
    ['steppe', 'The Khan\'s Fires', 110, 'aeol', 108, 'pluck', 3, 'pad', [0, 5, 0, 6, 0, 5, 4, 0], 'dance', 123],
    ['ruins', 'The Broken Legion', 110, 'aeol', 84, 'brass', 1, 'pad', [0, 0, 5, 3, 0, 6, 4, 0], 'call', 131],
    ['ruins', 'Still Turning', 98, 'dor', 92, 'pluck', 3, 'pad', [0, 3, 0, 5, 0, 3, 6, 0], 'arp', 132],
    ['ruins', 'Dust of Empire', 123.47, 'aeol', 70, 'glass', 2, 'choir', [0, 5, 0, 3, 6, 5, 4, 0], 'sparse', 133],
    ['dunes', 'No Shade', 98, 'pdom', 80, 'voice', 2, 'choir', [0, 0, 1, 0, 3, 1, 0, 0], 'slow', 141],
    ['dunes', 'Caravan', 123.47, 'pdom', 104, 'pluck', 2, 'pad', [0, 1, 0, 3, 0, 1, 6, 0], 'dance', 142],
    ['dunes', 'The Buried King', 110, 'harm', 86, 'brass', 1, 'choir', [0, 3, 4, 0, 5, 3, 4, 0], 'call', 143],
    ['peaks', 'Thunderhead', 98, 'aeol', 104, 'brass', 1, 'pad', [0, 5, 6, 0, 3, 5, 4, 0], 'call', 151],
    ['peaks', 'Above the Cloud Line', 87.31, 'dor', 84, 'flute', 3, 'choir', [0, 3, 0, 6, 0, 3, 4, 0], 'flow', 152],
    ['peaks', 'Stormglass', 92.5, 'dor', 100, 'bell', 3, 'pad', [0, 6, 3, 5, 0, 6, 4, 0], 'arp', 153, 11],
    ['garden', 'Petals of Glass', 130.81, 'lyd', 92, 'bell', 3, 'pad', [0, 1, 4, 0, 0, 1, 5, 0], 'arp', 161, 11],
    ['garden', 'The Court Dances', 110, 'lyd', 104, 'flute', 2, 'pad', [0, 4, 1, 0, 5, 4, 1, 0], 'dance', 162],
    ['garden', 'Stay a While', 123.47, 'lyd', 74, 'voice', 2, 'choir', [0, 0, 1, 5, 0, 4, 1, 0], 'slow', 163]
  ];
  // fights: name, chords, the bass figure under each bar, where the kick drum falls, seed for the stabs
  const FIGHTS = [
    ['Shield to Shield', [0, 0, 5, 5, 3, 3, 4, 4], [0, 7, 0, 7, 0, 7, 0, 7], [0, 4, 6], 91],
    ['Blood and Iron', [0, 6, 0, 6, 5, 5, 4, 4], [0, 0, 0, 7, 0, 0, 4, 7], [0, 3, 6], 92],
    ['No Quarter', [0, 0, 3, 3, 0, 0, 4, 4], [0, 4, 7, 4, 0, 4, 7, 4], [0, 2, 4, 6], 93],
    ['The Charge', [0, 5, 0, 5, 3, 4, 0, 0], [0, 0, 7, 7, 0, 0, 4, 4], [0, 3, 4, 7], 94]
  ];
  // the first band's melody writer: rhythms a bar may take, by style (x - a note begins, "-" it holds, "." silence)
  const RHY = {
    flow: ['x - x x x - x -', 'x x x - x - - -', 'x - - x x - x x', 'x - x - x x x -'],
    slow: ['x - - - x - - -', 'x - - - - - x -', 'x - - x - - - -', 'x - x - - - - -'],
    sparse: ['x - - - . . x -', '. . x - x - - -', 'x - - - - - . .', '. . . . x - x -'],
    arp: ['x . x . x . x .', 'x . x . x - x .', 'x x x . x . x .'],
    dance: ['x - x x x - x x', 'x x x x x - x -', 'x - x x x x x -'],
    call: ['x - - x x - - -', 'x x x - - - . .', 'x - x - x - - -'],
    stab: ['x . x . x . x .', 'x . x . x - x .', 'x . . x . . x .', 'x x . x x . x .', 'x - x . x - x .']
  };
  const END_A = ['x - x - x - - .', 'x - - - - - . .', 'x - - x x - - .'], END_B = ['x - - - . . . .', 'x - x - x - - -', 'x x x - x - - .'];
  function composeOld(prog, style, seed, hi, stab) {
    const R = rngOf(seed * 7919 + 13), pick = function (a) { return a[Math.floor(R() * a.length)]; }, T = RHY[style] || RHY.flow, top = hi || (stab ? 7 : 9);
    const near = function (tones, to) { tones.sort(function (x, y) { return Math.abs(x - to) - Math.abs(y - to); }); return tones[R() < 0.3 && tones.length > 1 ? 1 : 0]; };
    const halves = [];
    let prev = pick([0, 2, 4]);
    for (let h = 0; h < 2; h++) {
      if (h && !stab) prev = pick([4, 7, 7]);
      const r0 = pick(T), r1 = pick(T), out = [];
      for (let b = 0; b < 4; b++) {
        const ch = prog[h * 4 + b], last = b === 3;
        const rh = (last ? (stab ? 'x - x - x - x .' : pick(h ? END_B : END_A)) : b === 0 ? r0 : b === 1 ? r1 : R() < 0.7 ? r0 : pick(T)).split(' ');
        const tones = [];
        for (let k = 0; k <= top; k++) { const m = (((k - ch) % 7) + 7) % 7; if (m === 0 || m === 2 || m === 4) tones.push(k); }
        let n = 0, ons = 0; for (const x of rh) if (x === 'x') ons++;
        const row = [];
        for (let p = 0; p < 8; p++) {
          if (rh[p] !== 'x') { row.push(rh[p]); continue; }
          n++;
          let d;
          if (last && n === ons && h && !stab) d = prev > 5 && top >= 7 ? 7 : 0;
          else if (style === 'arp') d = near(tones.filter(function (x) { return x !== prev; }), prev + pick([-2, 2, 2, 3, -3]));
          else if (last && n === ons) d = near(tones.slice(), prev);
          else if (p === 0 || p === 4) d = near(R() < 0.75 ? tones.filter(function (x) { return x !== prev; }) : tones.slice(), prev);
          else { d = prev + pick(h ? [-1, -1, -2, 1, 1] : [1, 1, 2, -1, -1]); if (d < 0) d = prev + 1; else if (d > top) d = prev - 1; }
          d = Math.max(0, Math.min(top, d)); row.push(String(d)); prev = d;
        }
        out.push(row.join(' '));
      }
      halves.push(out.join(' | '));
    }
    return halves;
  }

  // ---------------- the new melody writer ----------------
  // A tune of two four-bar halves, each following a line that rises to a high point and falls away. The first half: a
  // figure, an answer to it, the figure again moved onto its new chord, and a pause on the way (a note of the chord, not
  // the key note). The second climbs higher, answers, repeats its own figure (or the first one), and comes home. The notes
  // on the main beats are notes of the chord; those between them walk by step from one to the next, or turn about it.
  // the rhythms a bar may take, by metre and how busy the tune is (s sparse, m middling, b busy), and those that end a half
  const RB = {
    8: { s: ['x - - - x - - -', 'x - x - x - - -', 'x - - x x - - -', 'x - x - x - x -', 'x - - - x - x -'],
      m: ['x - x x x - x -', 'x - - x x - x -', 'x x x - x - - -', 'x - x - x x x -', 'x - x x x - - -', 'x x x x x - - -'],
      b: ['x x x x x - x x', 'x - x x x x x -', 'x x x - x x x x', 'x x x x x x x -', 'x - x x x - x x'],
      A: ['x - x - x - - .', 'x x x - x - - .', 'x - - x x - - .'], B: ['x - x - x - - .', 'x - - - x - - .', 'x x x - x - - .', 'x - - - - - - .'] },
    6: { s: ['x - - x - -', 'x - - - - x', 'x - x x - -', 'x - - x - x'], m: ['x - x x - x', 'x x x x - -', 'x - x x - -', 'x - - x x x', 'x x x x - x'],
      b: ['x x x x x x', 'x - x x x x', 'x x x x - x', 'x x x x x x'], A: ['x - x x - .', 'x x x x - .'], B: ['x - x x - .', 'x - - x - .', 'x - - - - .'] },
    w: { s: ['x - - - x -', 'x - - - - -', 'x - x - x -'], m: ['x - x - x -', 'x - - x x -', 'x - - - x -', 'x x x - x -'],
      b: ['x x x x x -', 'x - x x x x', 'x x x - x x'], A: ['x - x - - .', 'x x x - - .'], B: ['x - - - - .', 'x - x - - .'] },
    5: { s: ['x - - x -', 'x - - - -'], m: ['x - x x -', 'x x x x -', 'x - - x x'], b: ['x x x x x', 'x - x x x'], A: ['x x x - .', 'x - - - .'], B: ['x - - - .'] },
    7: { s: ['x - - x - x -', 'x - - x - - -'], m: ['x - x x - x -', 'x x x x - x -', 'x - - x x x -'], b: ['x x x x x x x', 'x - x x x x x', 'x x x x - x x'],
      A: ['x - x x - - .', 'x x x x - - .'], B: ['x - - x - - .', 'x - - - - - .'] },
    9: { s: ['x - x - x - x - -', 'x - - - x - x - -'], m: ['x - x x x - x - x', 'x x x - x - x - -'], b: ['x x x x x x x x x', 'x - x x x - x x x'],
      A: ['x - x - x - - - .', 'x x x - x - - - .'], B: ['x - x - x - - - .', 'x - - - x - - - .'] }
  };
  const PENT = function (sc) { return SCALE[sc][2] === 4 ? [0, 1, 2, 4, 5] : [0, 2, 3, 4, 6]; };
  function writeTune(o) {
    const R = rngOf(o.seed * 7919 + 101), pick = function (a) { return a[Math.floor(R() * a.length)]; };
    const m = o.m, lo = o.lo, hi = o.hi, free = o.free || 0, waltz = m === 6 && o.gr[0] === 2;
    const RT = RB[waltz ? 'w' : m], SK = waltz ? [0] : m === 8 || m === 9 ? [0, 4] : [0, 3];
    const chordAt = function (b, p) { const e = o.prog[b]; return Array.isArray(e) ? e[p < m / 2 ? 0 : 1] : e; };
    const isCT = function (d, c) { const x = (((d - c) % 7) + 7) % 7; return x === 0 || x === 2 || x === 4; };
    const okP = function (d) { return !o.pent || o.pent.indexOf(((d % 7) + 7) % 7) >= 0; };
    const cts = function (c) { const t = []; for (let d = lo; d <= hi; d++) if (isCT(d, c) && okP(d)) t.push(d); return t; };
    const dA = o.dens || 'm', dB = o.dens2 || dA;
    // the rhythm of each bar: bars 2 and 6 repeat the figure of bars 0 and 4 (or bar 6 that of bar 0)
    const r0 = pick(RT[dA]), r4 = pick(RT[dB]), back = R() < 0.4;
    const rh = [r0, R() < 0.3 ? r0 : pick(RT[dA]), r0, pick(RT.A), r4, R() < 0.3 ? r4 : pick(RT[dB]), back ? r0 : r4, pick(RT.B)].map(function (s) { return s.split(' '); });
    const copyOf = [-1, -1, 0, -1, -1, -1, back ? 0 : 4, -1];
    // the line each half follows: from where it starts up to its high point, then down to where it rests
    const top = Math.min(hi - 1, 9), sA = pick([0, 2, 4, 4, 2, 0]), pA = Math.min(top, sA + pick([3, 4, 5, 5])), pB = Math.min(top, Math.max(pA + pick([0, 1, 2]), pick([7, 8, 9])));
    const LN = o.shape === 'fall' ? [[pA, Math.min(top, pA + 1), pick([1, 2, 4]), 0.15], [Math.min(top, pick([5, 7])), Math.min(top, pick([7, 8])), 0, 0.15]]
      : [[sA, pA, pick([1, 2, 4, 4, 6]), pick([0.35, 0.5, 0.6])], [Math.min(pB - 1, pick([4, 5, 7])), pB, pick([0, 0, 7]), pick([0.25, 0.35, 0.5])]];
    const tgt = function (b, p) {
      const L = LN[b < 4 ? 0 : 1], x = ((b % 4) * m + p) / (4 * m);
      return clamp(x < L[3] ? L[0] + (L[1] - L[0]) * x / L[3] : L[1] + (L[2] - L[1]) * (x - L[3]) / (1 - L[3]), lo + 1, hi - 1);
    };
    const lp = o.leap || 0;
    let prev = null, iv = 0, rep = 0;
    // a note on a main beat: a note of the chord near the line, not far from the last, not the same again and again
    const skel = function (b, p, avoid) {
      const c = chordAt(b, p), T = tgt(b, p);
      let cand = cts(c); if (free && R() < free) { cand = []; for (let d = lo; d <= hi; d++) if (okP(d)) cand.push(d); }
      if (prev === null) { let best = cand[0]; for (const x of cand) if (Math.abs(x - T) < Math.abs(best - T)) best = x; return best; }
      const near = cand.filter(function (x) { return Math.abs(x - prev) <= 4; }); if (near.length) cand = near;
      let best = cand[0], bs = 1e9;
      for (const x of cand) {
        let s = Math.abs(x - T) + 0.3 * (1 - lp) * Math.abs(x - prev) + (x === prev ? (rep ? 3 : 2) : 0) + (avoid && ((x % 7) + 7) % 7 === 0 ? 2.5 : 0) + R() * 0.8;
        if (Math.abs(iv) >= 3 && Math.sign(x - prev) === Math.sign(iv)) s += 1;           // after a leap, turn back
        if (s < bs) { bs = s; best = x; }
      }
      return best;
    };
    // where a half comes to rest: a note of the chord but not the key note (the first), the key note (the second)
    const rest = function (b, p, home) {
      const c = chordAt(b, p), T = tgt(b, p);
      let cand = cts(c).filter(function (x) { return home ? isCT(0, c) ? ((x % 7) + 7) % 7 === 0 : true : ((x % 7) + 7) % 7 !== 0; });
      if (!cand.length) cand = cts(c);
      let best = cand[0], bs = 1e9;
      for (const x of cand) { const s = Math.abs(x - T) * 0.6 + Math.abs(x - prev) + (Math.abs(x - prev) > 4 ? 3 : 0) + (x === prev ? 3 : 0); if (s < bs) { bs = s; best = x; } }
      return best;
    };
    // the notes between two main notes: by step from one toward the other, turning about it when there is time to spare
    let lastBefore = null;
    const walk = function (a, b, k, bi, ps) {
      const out = []; let cur = a;
      for (let i = 0; i < k; i++) {
        const r = k - i, c = chordAt(bi, ps[i]), w = lp >= 0.5 ? 3 : 2; let best = cur, bs = 1e9;
        for (let x = cur - w; x <= cur + w; x++) {
          if (x < lo || x > hi) continue;
          const st = Math.abs(x - cur), ct = isCT(x, c);
          let s = st === 1 ? (ct ? 0 : lp * 0.5) : st === 2 ? 0.9 - lp * (ct ? 1.3 : 0.5) : st === 3 ? 2.2 - lp * (ct ? 1.6 : 0) : 1.6;
          const reach = Math.abs(x - b) - r; if (reach > 0) s += 4 * reach;
          if (Math.abs(b - cur) >= r && Math.sign(x - cur) !== Math.sign(b - cur)) s += 1.2;
          if (i === k - 1 && x === b) s += 1.2;
          if (x === (i ? out[i - 1 - 1] : null) || (i === 1 && x === a) || (i === 0 && x === lastBefore)) s += 0.9;
          if (!okP(x)) s += 3;
          s += R() * 0.5;
          if (s < bs) { bs = s; best = x; }
        }
        out.push(best); cur = best;
      }
      return out;
    };
    const bars = [], plan = [];
    // the first note of bar b, decided before the bar ahead of it is filled in, so that bar can lead into it
    const shift = [];
    const firstOf = function (b) {
      const cb = copyOf[b];
      if (cb >= 0) {
        const src = bars[cb]; let f0 = null; for (const tk of src) if (typeof tk === 'number') { f0 = tk; break; }
        let best = 0, bs = 1e9;
        for (const s of cts(chordAt(b, 0))) {
          const sh = s - f0; let out = 0; for (const tk of src) if (typeof tk === 'number' && (tk + sh < lo || tk + sh > hi)) out++;
          const sc = Math.abs(s - tgt(b, 0)) + 0.4 * Math.abs(s - prev) + out * 5 + (Math.abs(s - prev) > 4 ? 3 : 0) + R() * 0.4;
          if (sc < bs) { bs = sc; best = sh; }
        }
        shift[b] = best; return f0 + best;
      }
      let ons = 0; for (const tk of rh[b]) if (tk === 'x') ons++;
      if ((b === 3 || b === 7) && ons === 1) return rest(b, 0, b === 7);
      return skel(b, 0, b === 7);
    };
    for (let b = 0; b < 8; b++) {
      const r = rh[b], on = []; for (let p = 0; p < m; p++) if (r[p] === 'x') on.push(p);
      const row = r.slice(), cad = b === 3 || b === 7, cb = copyOf[b];
      if (plan[b] === undefined) plan[b] = firstOf(b);
      // the main notes of the bar
      const main = {};
      if (cb >= 0) {
        for (const p of on) { let d = clamp(bars[cb][p] + shift[b], lo, hi); if (p === 0) d = plan[b]; else if (SK.indexOf(p) >= 0 && !isCT(d, chordAt(b, p)) && R() >= free) { let n = d, best = 9; for (const x of cts(chordAt(b, p))) if (Math.abs(x - d) < best) { best = Math.abs(x - d); n = x; } d = n; } row[p] = d; }
        for (const p of on) if (p === 0 || SK.indexOf(p) >= 0) main[p] = row[p];
      }
      for (let i = 0; i < on.length; i++) {
        const p = on[i];
        if (cb >= 0) break;
        if (p === 0) { main[p] = plan[b]; prev = plan[b]; continue; }
        if (cad && i === on.length - 1) { main[p] = rest(b, p, b === 7); continue; }
        if (SK.indexOf(p) >= 0) { const d = skel(b, p); iv = d - prev; rep = d === prev ? rep + 1 : 0; prev = d; main[p] = d; }
      }
      // what leads on: the first note of the next bar
      if (b < 7) { const keep = prev; prev = main[on.filter(function (p) { return main[p] !== undefined; }).pop()]; plan[b + 1] = firstOf(b + 1); prev = keep; }
      // the notes between the main ones (in a copied bar only those after its last main note, which must lead somewhere new)
      const anchors = on.filter(function (p) { return main[p] !== undefined; });
      for (let i = 0; i < anchors.length; i++) {
        const a = anchors[i], z = i + 1 < anchors.length ? anchors[i + 1] : m, to = i + 1 < anchors.length ? main[z] : b < 7 ? plan[b + 1] : main[a];
        const mid = on.filter(function (p) { return p > a && p < z; });
        if (cb >= 0 && i + 1 < anchors.length) continue;
        if (cad && i === anchors.length - 1) continue;
        const w = walk(main[a], to, mid.length, b, mid);
        mid.forEach(function (p, k) { row[p] = w[k]; });
      }
      for (const p of on) if (main[p] !== undefined) row[p] = main[p];
      bars.push(row);
      for (let p = m - 1; p >= 0; p--) if (typeof row[p] === 'number') { iv = row[p] - (prev === null ? row[p] : prev); prev = row[p]; break; }
    }
    const str = function (row) { return row.map(function (x) { return typeof x === 'number' ? String(x) : x; }); };
    return [bars.slice(0, 4).map(str), bars.slice(4).map(str)];
  }

  // ---------------- the parts a track is made of ----------------
  // A track has up to eight bars of chords and its tune, played four times round. Each part has a letter, and each time
  // round (and the bar or two of introduction) lists the letters that play: L the tune, C a second line, p held chords,
  // s chords struck on the beat, a a broken-chord figure, b bass, r a drone, d drums, B bells, x a crash at the head of a round.
  // Part types: pad (chords, voiced close to the last), arp, bass (R root, F fifth, O octave, T third, L the fifth below,
  // P the key note, A a step into the next chord), drone, lead, ctr (dup: the tune again, moved by iv steps or ko octaves;
  // echo: the tune dly eighths later; guide: long notes of the chord moving by step), bell, chime (bells at random), perc
  // (a line of strokes for each drum: X loud, x, o soft, 1-9, r a roll; a fill in the bars listed in fb), acc.
  const ARP = { pick: [0, 2, 3, 2, 1, 2, 3, 2], up: [0, 1, 2, 3, 4, 3, 2, 1], harp: [0, 2, 3, 4, 5, 4, 3, 2], alb: [0, 2, 1, 2], wave: [0, 1, 2, 3, 4, 5, 4, 3],
    up6: [0, 1, 2, 3, 2, 1], pick6: [0, 2, 3, 1, 2, 3], roll6: [0, 2, 4, 5, 4, 2], ost: [0, 0, 2, 0, 3, 0, 2, 0], drive: [0, 0, 0, 2, 0, 0, 3, 2], gallop: [0, -1, 0, 2],
    peal: [5, 4, 3, 2, 1, 0, -1, -1], odd5: [0, 2, 3, 0, 2], odd7: [0, 2, 3, 0, 2, 1, 2], odd9: [0, 2, 0, 2, 0, 2, 0, 2, 3] };
  const KICKS = function (at) { let s = ''; for (let i = 0; i < 8; i++) s += at.indexOf(i) >= 0 ? 'X' : '.'; return s; };
  const six = function (r) { return r.m === 6; };
  // war drums under driving strings, in sixteenths: steel (Steel on Steel's), half (half time, heavier), three (the great
  // drums in threes, threes and twos), timp (kettle drums), toms (toms answering the great drums)
  const KITS = {
    steel: { lines: { taiko: [['X.....X...X.....', 'X.....X...X...x.'], 0.28], snare: ['....X.......X...', 0.14], hat: ['xoxoxoxoxoxoxoxo', 0.055] }, fill: { tom: ['....X.X.XXXXXXXX', 0.17] } },
    half: { lines: { taiko: [['X.........X.....', 'X.........X...x.'], 0.3], snare: ['........X.......', 0.15], hat: ['x.x.x.x.x.x.x.x.', 0.05] }, fill: { tom: ['X...X...X.X.XXXX', 0.17], snare: ['........X.X.XXXX', 0.12] } },
    three: { lines: { taiko: [['X.....X.....X...', 'X.....X.....X.x.'], 0.28], snare: ['....X.......X...', 0.12], hat: ['xoxoxoxoxoxoxoxo', 0.05] }, fill: { tom: ['X..X..X.XXXXXXXX', 0.17] } },
    timp: { lines: { timp: [['X.......X.......', 'X.......X.....x.'], 0.24], taiko: ['X...............', 0.2], snare: [['....X.......X...', '....X.......X.xx'], 0.13], hat: ['x.x.x.x.x.x.x.x.', 0.05] }, fill: { timp: ['X...X...rrrrrrrr', 0.22] } },
    toms: { lines: { taiko: [['X.....X.X.......', 'X.....X.X.....x.'], 0.27], tom: [['..........X...X.', '..........X.XX..'], 0.14], snare: ['....X.......X...', 0.13], hat: ['x.x.x.x.x.x.x.x.', 0.05] }, fill: { tom: ['XX.XX.X.XXXXXXXX', 0.17] } }
  };
  const ST = {
    // the first band: chords held, bass on the strong beats, the tune, a marching drum; the second time through the tune
    // rests, the third has a plucked voice above it
    band: function (r) { return { label: 'the first band', m: 8, gr: GR[8], pm: ['pbdL', 'pbdL', 'pbd', 'pbdLC'], parts: [
      { k: 'p', t: 'pad', i: r.pad || 'pad', v: 0.035, vc: 'root', o: 1 },
      { k: 'b', t: 'bass', i: 'bass', v: 0.2, pat: ['R - - - F - - -'], leg: 0.875, o: 0, raw: 1 },
      { k: 'L', t: 'lead', i: r.lead, v: 0.1, o: r.oct },
      { k: 'C', t: 'ctr', mode: 'dup', iv: 2, ko: 0, i: 'pluck', v: 0.045, at: [0, 4], len: 2, ch: 'lead' },
      { k: 'd', t: 'perc', lines: { kick: ['X.......', 0.26], tom: ['....X...', 0.14], shaker: ['..X...X.', 0.08] }, fill: { tom: ['....X.77', 0.14] }, fb: [7] }] }; },
    // the first fights: war drums, a driving bass and brass stabs in the land's key; with a lord, kettle drums, a choir and
    // heavy brass chords on top
    fight: function (r) { return { label: 'the first band at war', m: 8, gr: GR[8], key: 'land', pm: ['pdbL', 'pdbL', 'pdbL', 'pdbL'].map(function (s) { return s + (r.lord ? 'x' : ''); }), parts: [
      { k: 'p', t: 'pad', i: 'pad', v: 0.0105, vc: 'root', o: 1 },
      { k: 'd', t: 'perc', lines: { kick: [KICKS(r.kick), 0.3], snare: ['..X...X.', 0.2], hat: ['95959595', 0.12] }, fill: { tom: ['....6789', 0.25] }, fb: [3, 7] },
      { k: 'b', t: 'bass', mode: 'ost', ost: r.ost, i: 'bass', v: 0.2, leg: 0.9, o: 0 },
      { k: 'L', t: 'lead', i: 'brass', v: 0.075, o: 1, leg: 0.85 }].concat(r.lord ? [
      { k: 'x', t: 'perc', lines: { timp: ['9.....66', 0.32] } },
      { k: 'x', t: 'pad', i: 'choir', deg: [0, 4], vs: [1, 0.75], v: 0.06, o: 1 },
      { k: 'x', t: 'pad', i: 'brass', deg: [0, 4, 9], vs: [1, 0.7, 0.6], v: 0.1, o: 0, every: 2, len: 3 }] : []) }; },
    // a jig: a drone, a bodhran, a fiddle or a whistle with the tune, a lute on the beats; a second instrument joins later
    jig: function (r) { return { label: 'jig', m: 6, gr: GR[6], dens: 'b', dens2: 'm', intro: 1, im: 'rd', pm: ['rdL', 'rdsbL', 'rdsbLC', 'rdsbLC'], parts: [
      { k: 'r', t: 'drone', i: r.r || 'drone', d: [0, 4], v: 0.026 },
      { k: 'd', t: 'perc', lines: { frame: [['X..x..', 'X..x.x'], 0.26], edge: [['.xx.xx', '.xx.x.'], 0.11] }, fill: { frame: ['X.xX.x', 0.26], edge: ['.x..xx', 0.11] }, fb: [7] },
      { k: 's', t: 'pad', i: r.s || 'lute', on: [0, 3], len: 2, vc: 'tri', v: 0.024, ch: 'arp' },
      { k: 'b', t: 'bass', i: r.b || 'upright', pat: ['R . . F . .', 'R . . O . .'], v: 0.14 },
      { k: 'L', t: 'lead', i: r.L || 'fiddle', v: 0.095, orn: 0.25, vars: { 2: 'e' } },
      { k: 'C', t: 'ctr', mode: 'dup', iv: -2, i: r.C || 'whistle', v: 0.045 }] }; },
    // a reel or a hornpipe: a boom-chick of bass and lute, a fast fiddle, a whistle a third above it
    reel: function (r) { return { label: r.sw ? 'hornpipe' : 'reel', m: 8, gr: GR[8], dens: 'b', dens2: 'b', intro: 1, im: 'db', pm: ['dbsL', 'dbsL', 'dbsLC', 'dbsLC'], parts: [
      { k: 'd', t: 'perc', lines: { frame: [['X...x.x.', 'X...x...'], 0.24], edge: ['..x...xx', 0.1] }, fill: { frame: ['X.x.X.XX', 0.24] }, fb: [7] },
      { k: 'b', t: 'bass', i: r.b || 'upright', pat: ['R . . . F . . .', 'R . . . O . A .'], v: 0.14 },
      { k: 's', t: 'pad', i: r.s || 'lute', on: [2, 6], len: 1.5, vc: 'tri', v: 0.022, ch: 'arp' },
      { k: 'L', t: 'lead', i: r.L || 'fiddle', v: 0.09, orn: 0.2, vars: { 3: 'e' } },
      { k: 'C', t: 'ctr', mode: 'dup', iv: 2, i: r.C || 'whistle', v: 0.04 }] }; },
    // a waltz: bass on one, the chord on two and three, a tune above; later a slow line below it and a bell
    waltz: function (r) { return { label: 'waltz', m: 6, gr: [2, 2, 2], dens: 'm', dens2: 's', intro: 1, im: 'bs', pm: ['bsL', 'bsLp', 'bspCB', 'bspLCB'], parts: [
      { k: 'b', t: 'bass', i: r.b || 'upright', pat: ['R - . . . .', 'F - . . . .'], v: 0.14 },
      { k: 's', t: 'pad', i: r.s || 'harp', on: [2, 4], len: 1.6, vc: 'tri', v: 0.022, ch: 'arp' },
      { k: 'p', t: 'pad', i: r.p || 'strings', vc: 'tri', v: 0.012 },
      { k: 'L', t: 'lead', i: r.L || 'flute', v: 0.09 },
      { k: 'C', t: 'ctr', mode: 'guide', i: r.C || 'cello', v: 0.045 },
      { k: 'B', t: 'bell', i: r.B || 'celesta', every: 2, v: 0.03 }] }; },
    // a ballad: a harp picked under a slow tune, strings coming in behind, a low line in place of the tune the third time
    ballad: function (r) { const s6 = six(r); return { label: 'ballad', m: s6 ? 6 : 8, gr: s6 ? [2, 2, 2] : GR[8], dens: 's', dens2: 'm', intro: 1, im: 'a', pm: ['aL', 'apbL', 'apbCB', 'apbLC'], parts: [
      { k: 'a', t: 'arp', i: r.a || 'harp', pat: s6 ? 'pick6' : 'pick', len: 3, v: 0.04 },
      { k: 'p', t: 'pad', i: r.p || 'strings', vc: 'add9', v: 0.012 },
      { k: 'b', t: 'bass', i: r.b || 'sub', pat: [s6 ? 'R - - - - -' : 'R - - - - - - -'], v: 0.11 },
      { k: 'L', t: 'lead', i: r.L || 'voice', v: 0.09 },
      { k: 'C', t: 'ctr', mode: 'guide', i: r.C || 'cello', v: 0.045 },
      { k: 'B', t: 'bell', i: r.B || 'bell', every: 4, v: 0.028 }] }; },
    // a march: snare and bass drum, a low pizzicato pulse, horns with the tune; fifes take it up an octave the third time
    march: function (r) { return { label: 'march', m: 8, gr: GR[8], dens: 'm', dens2: 's', intro: 1, im: 'd', pm: ['dbaL', 'dbapLx', 'dbaLx', 'dbapLCx'], parts: [
      { k: 'd', t: 'perc', lines: { snare: [['X.ox.ox.X.oxX.o.', 'X.ox.ox.X.ox.xX.'], 0.16], kick: ['X.......X.......', 0.22] }, fill: { snare: ['X.ox.oxXrrrrX.X.', 0.16] }, fb: [7] },
      { k: 'x', t: 'acc', kind: 'cym', v: 0.18 },
      { k: 'b', t: 'bass', i: r.b || 'bass', pat: ['R . R . F . R .', 'R . R . F . A .'], v: 0.15, leg: 0.6 },
      { k: 'a', t: 'arp', i: r.a || 'pizz', pat: 'ost', len: 1, v: 0.028 },
      { k: 'p', t: 'pad', i: r.p || 'strings', vc: 'tri', v: 0.012 },
      { k: 'L', t: 'lead', i: r.L || 'horn', v: 0.095, vars: { 2: '+' }, vi: { 2: r.L2 || 'whistle' } },
      { k: 'C', t: 'ctr', mode: 'dup', iv: -2, i: r.C || 'horn', v: 0.045 }] }; },
    // a hymn: organ or voices in slow chords, a melody sung over them, a second voice below it, a bell each verse
    hymn: function (r) { return { label: 'hymn', m: 8, gr: GR[8], dens: 's', dens2: 's', intro: 1, im: 'p', pm: ['pbL', 'pbLB', 'pbCB', 'pbLCB'], parts: [
      { k: 'p', t: 'pad', i: r.p || 'organ', on: [0, 4], vc: r.vc || 'tri', v: 0.02 },
      { k: 'b', t: 'bass', i: r.b || 'sub', pat: ['R - - - R - - -'], v: 0.12 },
      { k: 'L', t: 'lead', i: r.L || 'voice', v: 0.09 },
      { k: 'C', t: 'ctr', mode: 'dup', iv: -2, i: r.C || 'voice', v: 0.045 },
      { k: 'B', t: 'bell', i: r.B || 'bell', every: 4, v: 0.032 }] }; },
    // chant: a drone, one voice, then a second singing a fourth below it, a choir and a gong for the last verses
    chant: function (r) { return { label: 'chant', m: 8, gr: GR[8], dens: 's', dens2: 's', free: 0.35, lo: -2, hi: 7, intro: 1, im: 'r', pm: ['rL', 'rLC', 'rpLx', 'rpLCx'], parts: [
      { k: 'r', t: 'drone', i: r.r || 'lowchoir', d: [0, 4], v: 0.03 },
      { k: 'p', t: 'pad', i: r.p || 'aah', vc: 'pow', v: 0.014 },
      { k: 'L', t: 'lead', i: r.L || 'voice', v: 0.095 },
      { k: 'C', t: 'ctr', mode: 'dup', iv: -3, ko: 0, i: r.C || 'voice', v: 0.05 },
      { k: 'x', t: 'acc', kind: r.acc || 'gong', v: 0.16 }] }; },
    // still air: slow swelling chords over a low note, small bells falling here and there, a few notes of a tune
    ambient: function (r) { return { label: 'still air', m: 8, gr: GR[8], dens: r.dens || 's', dens2: 's', free: 0.15, intro: 1, im: 'pr', pm: ['prB', 'prbBL', 'prbB', 'prbBL'], parts: [
      { k: 'p', t: 'pad', i: r.p || 'strings', vc: r.vc || 'add9', v: 0.015 },
      { k: 'r', t: 'drone', i: r.r || 'drone', d: [0], v: 0.022 },
      { k: 'b', t: 'bass', i: r.b || 'sub', pat: ['R - - - - - - -'], v: 0.1 },
      { k: 'B', t: 'chime', i: r.B || 'glass', p: 0.14, v: 0.028 },
      { k: 'L', t: 'lead', i: r.L || 'whistle', v: 0.08 }] }; },
    // battle strings: a driving figure of short bowed notes, war drums, brass with the theme over a choir
    ostinato: function (r) { return { label: 'driving strings', m: 8, gr: GR[8], dens: 's', dens2: 'm', intro: 1, im: 'ad', pm: ['adbL', 'adbpLx', 'adbpLx', 'adbpLCx'], parts: [
      { k: 'a', t: 'arp', i: r.a || 'cello', pat: r.ap || 'drive', rate: 2, len: 0.45, v: 0.03, oo: r.a === 'strings' ? 0 : -1 },
      { k: 'd', t: 'perc', lines: KITS.steel.lines, fill: KITS.steel.fill, fb: [7] },
      { k: 'b', t: 'bass', i: r.b || 'bass', pat: ['R . R . R . R .'], v: 0.14, leg: 0.5 },
      { k: 'p', t: 'pad', i: r.p || 'aah', vc: 'tri', v: 0.015 },
      { k: 'x', t: 'acc', kind: 'cym', v: 0.18 },
      { k: 'L', t: 'lead', i: r.L || 'brass', v: 0.09 },
      { k: 'C', t: 'ctr', mode: 'dup', iv: -2, i: r.C || 'horn', v: 0.045 }] }; },
    // war drums: great drums and their rims, a drone, horn calls answered an octave up
    taiko: function (r) { return { label: 'war drums', m: 8, gr: GR[8], dens: 's', dens2: 's', intro: r.intro !== undefined ? r.intro : 2, im: 'd', pm: ['drL', 'drpL', 'drpC', 'drpLC'], parts: [
      { k: 'd', t: 'perc', lines: { taiko: [['X..x..X.', 'X..x..XX'], 0.3], rim: ['.x.x.x.x', 0.06], frame: ['....X...', 0.14] }, fill: { taiko: ['X.XxX.XX', 0.3] }, fb: [3, 7] },
      { k: 'r', t: 'drone', i: r.r || 'drone', d: [0], v: 0.028 },
      { k: 'p', t: 'pad', i: r.p || 'lowchoir', vc: 'pow', v: 0.018 },
      { k: 'L', t: 'lead', i: r.L || 'horn', v: 0.1 },
      { k: 'C', t: 'ctr', mode: 'dup', i: r.C || 'reed', v: 0.045 }] }; },
    // the forge: anvils on the beat, great drums, a drone, brass in the heat, a low string doubling it
    forge: function (r) { return { label: 'anvils and drums', m: 8, gr: GR[8], dens: 'm', dens2: 's', intro: 1, im: 'd', pm: ['drL', 'drpL', 'drpC', 'drpLC'], parts: [
      { k: 'd', t: 'perc', lines: { anvil: [['X...x...', 'X...x.x.'], 0.05], taiko: ['X..x....', 0.26], rim: ['..x...x.', 0.055] }, fill: { taiko: ['X..xX.XX', 0.26] }, fb: [7] },
      { k: 'r', t: 'drone', i: r.r || 'drone', d: [0, 4], v: 0.024 },
      { k: 'p', t: 'pad', i: r.p || 'lowchoir', vc: 'pow', v: 0.018 },
      { k: 'L', t: 'lead', i: r.L || 'brass', v: 0.09 },
      { k: 'C', t: 'ctr', mode: 'dup', ko: -1, i: r.C || 'cello', v: 0.045 }] }; },
    // doom: an organ hammering out its chords, kettle drums, a choir with the theme
    doom: function (r) { return { label: 'organ, choir and kettle drums', m: 8, gr: GR[8], dens: 's', dens2: 'm', intro: 1, im: 'pd', pm: ['pdbL', 'pdbLx', 'pdbLCx', 'pdbLCx'], parts: [
      { k: 'p', t: 'pad', i: r.p || 'organ', on: [0, 3, 6], len: 2, vc: 'tri', v: 0.019 },
      { k: 'd', t: 'perc', lines: { timp: ['X..X..X.', 0.24], taiko: ['X.......', 0.2] }, fill: { timp: ['X..X.rrr', 0.24] }, fb: [7] },
      { k: 'b', t: 'bass', i: r.b || 'organ', pat: ['R . . R . . R .'], v: 0.05, leg: 0.8 },
      { k: 'L', t: 'lead', i: r.L || 'crew', v: 0.1 },
      { k: 'C', t: 'ctr', mode: 'dup', iv: -2, i: r.C || 'crew', v: 0.05 },
      { k: 'x', t: 'acc', kind: 'gong', v: 0.18 }] }; },
    // clockwork: ticking blocks and rims, a plucked figure, bells, a bass that turns over and over, an echo of the tune
    clock: function (r) { return { label: 'clockwork', m: 8, gr: GR[8], dens: 'm', dens2: 'm', intro: 1, im: 'da', pm: ['dab', 'dabL', 'dabBC', 'dabLB'], parts: [
      { k: 'd', t: 'perc', lines: { block: ['x.o.x.o.x.o.x.o.', 0.055], rim: ['....X.......X...', 0.08], kick: ['X.......X.......', 0.13] } },
      { k: 'a', t: 'arp', i: r.a || 'pizz', pat: 'alb', rate: 2, len: 0.8, v: 0.028 },
      { k: 'b', t: 'bass', i: r.b || 'upright', pat: ['R . . R . . F .'], v: 0.14 },
      { k: 'B', t: 'bell', i: r.B || 'celesta', every: 1, v: 0.028 },
      { k: 'L', t: 'lead', i: r.L || 'glass', v: 0.085 },
      { k: 'C', t: 'ctr', mode: 'echo', dly: 3, i: r.C || 'mbox', v: 0.032 }] }; },
    // a caravan: dum and tek of a goblet drum, a drone, a reed with the tune, a lute playing it an octave down
    caravan: function (r) { return { label: 'caravan', m: 8, gr: GR[8], dens: 'm', dens2: 'b', intro: 1, im: 'dr', pm: ['drL', 'drbLC', 'drbC', 'drbLC'], parts: [
      { k: 'd', t: 'perc', lines: { dum: ['X...X...', 0.24], tek: [['.x.x..x.', '.x.x..xx'], 0.12], tamb: ['..o...o.', 0.07] }, fill: { tek: ['.xxx.xxx', 0.12] }, fb: [7] },
      { k: 'r', t: 'drone', i: r.r || 'drone', d: [0, 4], v: 0.022 },
      { k: 'b', t: 'bass', i: r.b || 'upright', pat: ['R . . R R . . .'], v: 0.13 },
      { k: 'L', t: 'lead', i: r.L || 'ney', v: 0.09, orn: 0.35 },
      { k: 'C', t: 'ctr', mode: 'dup', ko: -1, i: r.C || 'lute', v: 0.05 }] }; },
    // a music box: a small tinkling figure and tune over a soft chord (wob: how far out of tune it has worn)
    mbox: function (r) { const m = r.m || 6; return { label: 'music box', m: m, gr: m === 6 ? [2, 2, 2] : GR[8], dens: 'm', dens2: 'm', intro: 1, im: 'a', pm: ['aL', 'abL', 'abpB', 'abpL'], parts: [
      { k: 'a', t: 'arp', i: r.a || 'mbox', pat: m === 6 ? 'up6' : 'harp', len: 2, v: 0.028, wob: r.wob || 0 },
      { k: 'b', t: 'bass', i: r.b || 'harp', pat: [m === 6 ? 'R - - - - -' : 'R - - - F - - -'], v: 0.05 },
      { k: 'p', t: 'pad', i: r.p || 'pad', vc: 'add9', v: 0.009 },
      { k: 'B', t: 'chime', i: r.B || 'celesta', p: 0.08, v: 0.022 },
      { k: 'L', t: 'lead', i: r.L || 'mbox', v: 0.075, wob: r.wob || 0 }] }; },
    // a heartbeat: one slow beat, a low hum, cold strings, a thin tune now and then
    heart: function (r) { return { label: 'heartbeat', m: 8, gr: GR[8], dens: 's', dens2: 's', free: 0.1, intro: 1, im: 'db', pm: ['dbp', 'dbpL', 'dbpB', 'dbpLB'], parts: [
      { k: 'd', t: 'perc', lines: { heart: [r.fast ? 'X...X...' : 'X.......', 0.28] } },
      { k: 'b', t: 'bass', i: r.b || 'sub', pat: ['R - - - - - - -'], v: 0.12 },
      { k: 'p', t: 'pad', i: r.p || 'strings', vc: 'sus2', v: 0.014 },
      { k: 'B', t: 'chime', i: r.B || 'glass', p: 0.07, v: 0.024 },
      { k: 'L', t: 'lead', i: r.L || 'whistle', v: 0.072 }] }; },
    // a shanty: stamping and clapping, one voice calls and the crew answer in two parts, a squeezebox under them
    shanty: function (r) { const m = r.m || 6; return { label: 'shanty', m: m, gr: m === 6 ? GR[6] : GR[8], dens: 'm', dens2: 'm', intro: 1, im: 'd', pm: ['dLC', 'dsLC', 'dsbLC', 'dsbLC'], parts: [
      { k: 'd', t: 'perc', lines: m === 6 ? { stomp: ['X.....', 0.22], clap: ['...X..', 0.12] } : { stomp: ['X...X...', 0.22], clap: ['..X...X.', 0.12] } },
      { k: 's', t: 'pad', i: r.s || 'reed', on: m === 6 ? [0, 3] : [0, 2, 4, 6], len: 1.5, vc: 'tri', v: 0.012, ch: 'arp' },
      { k: 'b', t: 'bass', i: r.b || 'upright', pat: [m === 6 ? 'R . . F . .' : 'R . . . F . . .'], v: 0.12 },
      { k: 'L', t: 'lead', i: r.L || 'voice', v: 0.1, bars: [0, 1, 4, 5] },
      { k: 'C', t: 'ctr', mode: 'dup', ko: 0, i: r.C || 'crew', v: 0.065, bars: [2, 3, 6, 7] },
      { k: 'C', t: 'ctr', mode: 'dup', iv: -2, ko: 0, i: r.C || 'crew', v: 0.045, bars: [2, 3, 6, 7] }] }; },
    // a gallop: hooves in the drum, a lute plucked fast, a fiddle over a deep drone, a horn line later
    gallop: function (r) { return { label: 'gallop', m: 8, gr: GR[8], dens: 'm', dens2: 'b', intro: 1, im: 'da', pm: ['dar', 'darL', 'darLC', 'darLC'], parts: [
      { k: 'd', t: 'perc', lines: { frame: ['X.xxX.xxX.xxX.xx', 0.16], kick: ['X.......X.......', 0.19] }, fill: { frame: ['X.xxX.xxXxXxXXXX', 0.16] }, fb: [7] },
      { k: 'a', t: 'arp', i: r.a || 'lute', pat: 'gallop', rate: 2, len: 0.7, v: 0.026 },
      { k: 'r', t: 'drone', i: r.r || 'drone', d: [0, 4], v: 0.024 },
      { k: 'L', t: 'lead', i: r.L || 'fiddle', v: 0.09, orn: 0.15 },
      { k: 'C', t: 'ctr', mode: 'guide', i: r.C || 'horn', v: 0.045 }] }; },
    // pastoral: a harp rolling in six, a flute, soft strings, a slow line below it the third time
    pastoral: function (r) { return { label: 'pastoral', m: 6, gr: GR[6], dens: 'm', dens2: 's', intro: 1, im: 'a', pm: ['aL', 'abpL', 'abpdC', 'abpdLC'], parts: [
      { k: 'a', t: 'arp', i: r.a || 'harp', pat: 'roll6', len: 2.5, v: 0.036 },
      { k: 'b', t: 'bass', i: r.b || 'upright', pat: ['R - - F - -'], v: 0.11 },
      { k: 'p', t: 'pad', i: r.p || 'strings', vc: 'tri', v: 0.012 },
      { k: 'd', t: 'perc', lines: { shaker: ['.o.o.o', 0.05], frame: ['x.....', 0.1] } },
      { k: 'L', t: 'lead', i: r.L || 'flute', v: 0.09 },
      { k: 'C', t: 'ctr', mode: 'guide', i: r.C || 'cello', v: 0.045 }] }; },
    // epic: low strings driving, kettle drums, a horn theme with a choir behind and a second horn below it
    epic: function (r) { return { label: 'epic', m: 8, gr: GR[8], dens: 's', dens2: 'm', intro: 1, im: 'a', pm: ['abd', 'abdpL', 'abdpLCx', 'abdpLCx'], parts: [
      { k: 'a', t: 'arp', i: r.a || 'cello', pat: 'ost', rate: 2, len: 0.45, v: 0.028, oo: r.a === 'strings' ? 0 : -1 },
      { k: 'b', t: 'bass', i: r.b || 'bass', pat: ['R - - - R - - -'], v: 0.14 },
      { k: 'd', t: 'perc', lines: { timp: [['X.......', 'X.....x.'], 0.26] }, fill: { timp: ['X...rrrr', 0.23] }, fb: [7] },
      { k: 'p', t: 'pad', i: r.p || 'aah', vc: 'tri', v: 0.015 },
      { k: 'L', t: 'lead', i: r.L || 'horn', v: 0.1 },
      { k: 'C', t: 'ctr', mode: 'dup', iv: -2, i: r.C || 'horn', v: 0.045 },
      { k: 'x', t: 'acc', kind: 'cym', v: 0.18 }] }; },
    // a dirge: a muffled drum, a low string, a slow lament, a bell tolling
    dirge: function (r) { const s6 = six(r); return { label: 'dirge', m: s6 ? 6 : 8, gr: s6 ? [2, 2, 2] : GR[8], dens: 's', dens2: 's', intro: 1, im: 'db', pm: ['dbp', 'dbpL', 'dbpLB', 'dbpLCB'], parts: [
      { k: 'd', t: 'perc', lines: { timp: [[s6 ? 'X.....' : 'X.......', s6 ? '......' : '........'], 0.2] } },
      { k: 'b', t: 'bass', i: r.b || 'cello', pat: [s6 ? 'R - - - - -' : 'R - - - - - - -'], v: 0.07 },
      { k: 'p', t: 'pad', i: r.p || 'strings', vc: 'tri', v: 0.014 },
      { k: 'L', t: 'lead', i: r.L || 'voice', v: 0.088 },
      { k: 'C', t: 'ctr', mode: 'guide', i: r.C || 'cello', v: 0.042 },
      { k: 'B', t: 'bell', i: r.B || 'bell', every: 2, v: 0.038, oo: -1 }] }; },
    // a fanfare: brass chords punched out, kettle drums and snare, a peal of bells, the tune in brass with a horn below
    fanfare: function (r) { return { label: 'fanfare', m: 8, gr: GR[8], dens: 'm', dens2: 'm', intro: 1, im: 'd', pm: ['pdbL', 'pdbLCx', 'pdbLCax', 'pdbLCax'], parts: [
      { k: 'p', t: 'pad', i: r.p || 'brass', on: [0, 3, 6], len: 1.5, vc: 'tri', v: 0.016 },
      { k: 'd', t: 'perc', lines: { timp: ['X...X...', 0.22], snare: [['....X.X.', '....X.XX'], 0.11] }, fill: { snare: ['X.X.rrrr', 0.11] }, fb: [7] },
      { k: 'b', t: 'bass', i: r.b || 'bass', pat: ['R . . F R . . F'], v: 0.14, leg: 0.7 },
      { k: 'L', t: 'lead', i: r.L || 'brass', v: 0.09 },
      { k: 'C', t: 'ctr', mode: 'dup', iv: -2, i: r.C || 'horn', v: 0.045 },
      { k: 'a', t: 'arp', i: r.a || 'bell', pat: 'peal', len: 2, v: 0.028, bars: [0, 2, 4, 6], oo: -1 },
      { k: 'x', t: 'acc', kind: 'cym', v: 0.2 }] }; },
    // a nocturne: a slow harp, a soft high tune, a warm chord far behind, now and then a bell
    nocturne: function (r) { const m = r.m || 6; return { label: 'nocturne', m: m, gr: m === 6 ? [2, 2, 2] : GR[8], dens: 's', dens2: 'm', intro: 1, im: 'a', pm: ['aL', 'abL', 'abpB', 'abpLC'], parts: [
      { k: 'a', t: 'arp', i: r.a || 'harp', pat: m === 6 ? 'up6' : 'wave', len: 3, v: 0.032 },
      { k: 'b', t: 'bass', i: r.b || 'sub', pat: [m === 6 ? 'R - - - - -' : 'R - - - - - - -'], v: 0.09 },
      { k: 'p', t: 'pad', i: r.p || 'pad', vc: 'add9', v: 0.01 },
      { k: 'B', t: 'chime', i: r.B || 'celesta', p: 0.06, v: 0.02 },
      { k: 'L', t: 'lead', i: r.L || 'flute', v: 0.078 },
      { k: 'C', t: 'ctr', mode: 'dup', iv: -2, i: r.C || 'whistle', v: 0.032 }] }; },
    // the tavern: the oom-pah-pah of a lute, a fiddle, a whistle above it, a tambourine
    tavern: function (r) { return { label: 'tavern', m: 6, gr: [2, 2, 2], dens: 'm', dens2: 'b', intro: 1, im: 'bs', pm: ['bsL', 'bsdL', 'bsdLC', 'bsdLC'], parts: [
      { k: 'b', t: 'bass', i: r.b || 'upright', pat: ['R - . . . .', 'F - . . . .'], v: 0.13 },
      { k: 's', t: 'pad', i: r.s || 'lute', on: [2, 4], len: 1.4, vc: 'tri', v: 0.022, ch: 'arp' },
      { k: 'd', t: 'perc', lines: { tamb: ['..x.x.', 0.06] } },
      { k: 'L', t: 'lead', i: r.L || 'fiddle', v: 0.085, orn: 0.2 },
      { k: 'C', t: 'ctr', mode: 'dup', iv: 2, i: r.C || 'whistle', v: 0.036 }] }; },
    // court dance: a tabor, a lute strummed, a recorder with the tune, a viol below it
    court: function (r) { return { label: 'court dance', m: 8, gr: GR[8], dens: 'm', dens2: 'm', intro: 1, im: 'ds', pm: ['dsbL', 'dsbLC', 'dsbC', 'dsbLC'], parts: [
      { k: 'd', t: 'perc', lines: { frame: ['X...x.x.', 0.15], edge: ['..o...o.', 0.07] } },
      { k: 's', t: 'pad', i: r.s || 'lute', on: [0, 4], len: 3, vc: 'tri', v: 0.02, ch: 'arp' },
      { k: 'b', t: 'bass', i: r.b || 'cello', pat: ['R - - - F - - -'], v: 0.065 },
      { k: 'L', t: 'lead', i: r.L || 'flute', v: 0.088, orn: 0.15 },
      { k: 'C', t: 'ctr', mode: 'guide', i: r.C || 'cello', v: 0.042 }] }; },
    // odd steps: a lopsided drum in fives, sevens or nines, a plucked figure on its beats, a reed with the tune
    odd: function (r) { const m = r.m || 7, D = { 5: ['X..x.', '.xx.x'], 7: ['X..x.x.', '.xx.x.x'], 9: ['X.x.x.x..', '.x.x.x.xx'] }[m]; return { label: 'odd steps', m: m, gr: GR[m], dens: 'm', dens2: 'm', intro: 1, im: 'da', pm: ['dab', 'dabL', 'dabLC', 'dabLC'], parts: [
      { k: 'd', t: 'perc', lines: { frame: [D[0], 0.22], tek: [D[1], 0.1] }, fill: { frame: [D[0].replace(/\./g, 'x'), 0.2] }, fb: [7] },
      { k: 'a', t: 'arp', i: r.a || 'pluck', pat: 'odd' + m, len: 1.5, v: 0.03 },
      { k: 'b', t: 'bass', i: r.b || 'upright', pat: [{ 5: 'R . . F .', 7: 'R . . F . R .', 9: 'R . F . R . F . .' }[m]], v: 0.13 },
      { k: 'L', t: 'lead', i: r.L || 'reed', v: 0.088 },
      { k: 'C', t: 'ctr', mode: 'dup', iv: 2, i: r.C || 'flute', v: 0.035 }] }; },
    // trembling strings: one chord shivering, a low pulse, a thin tune with a glassy echo
    trem: function (r) { return { label: 'trembling strings', m: 8, gr: GR[8], dens: 's', dens2: 's', free: 0.1, intro: 1, im: 'p', pm: ['pb', 'pbL', 'pbBC', 'pbLCB'], parts: [
      { k: 'p', t: 'pad', i: r.p || 'tremstr', on: 'all', rate: 2, len: 0.45, vc: 'tri', v: 0.0085 },
      { k: 'b', t: 'bass', i: r.b || 'sub', pat: ['R - - - R - - -'], v: 0.11 },
      { k: 'L', t: 'lead', i: r.L || 'voice', v: 0.082 },
      { k: 'C', t: 'ctr', mode: 'echo', dly: 4, i: r.C || 'glass', v: 0.028 },
      { k: 'B', t: 'chime', i: r.B || 'glass', p: 0.05, v: 0.02 }] }; },
    // war pipes: two drones under a chanter thick with grace notes, a second chanter in harmony, a pipe band's snares and bass drum
    pipes: function (r) { return { label: 'war pipes', m: 8, gr: GR[8], dens: 'b', dens2: 'm', intro: 1, im: 'rd', pm: ['rdL', 'rdbL', 'rdbLC', 'rdbLC'], parts: [
      { k: 'r', t: 'drone', i: r.r || 'drone', d: [0, 7], v: 0.03 },
      { k: 'd', t: 'perc', lines: { snare: [['X.oxX.oxX.oxXrX.', 'X.oxX.oxXrXrX.x.'], 0.12], kick: ['X...X...', 0.22], tom: [['......x.', '....x.x.'], 0.11] }, fill: { snare: ['XrXrX.X.rrrrX.X.', 0.13], tom: ['X.X.XXXX', 0.13] }, fb: [3, 7] },
      { k: 'b', t: 'bass', i: r.b || 'bass', pat: ['R . . . R . F .'], v: 0.12 },
      { k: 'L', t: 'lead', i: r.L || 'gurdy', v: 0.09, orn: 0.5 },
      { k: 'C', t: 'ctr', mode: 'dup', iv: -2, i: r.C || 'reed', v: 0.04 }] }; },
    // a saltarello: a tambourine shaken on every eighth, dum and tek of a hand drum, a drone, a lute struck on the beats, a shawm
    // leaping with the tune, a fiddle a third below it
    salt: function (r) { return { label: 'saltarello', m: 6, gr: GR[6], dens: 'b', dens2: 'b', intro: 1, im: 'dr', pm: ['drbL', 'drbsL', 'drbsLC', 'drbsLC'], parts: [
      { k: 'd', t: 'perc', lines: { dum: [['X..X..', 'X..X.x'], 0.24], tek: [['.xx.x.', '.xx.xx'], 0.1], tamb: ['XoxXox', 0.07] }, fill: { dum: ['X.XX.X', 0.24], tek: ['xxxxxx', 0.1] }, fb: [7] },
      { k: 'r', t: 'drone', i: r.r || 'drone', d: [0, 4], v: 0.022 },
      { k: 'b', t: 'bass', i: r.b || 'upright', pat: ['R . . F . .', 'R . . O . .'], v: 0.13 },
      { k: 's', t: 'pad', i: r.s || 'lute', on: [0, 3], len: 1.5, vc: 'tri', v: 0.022, ch: 'arp' },
      { k: 'L', t: 'lead', i: r.L || 'reed', v: 0.092, orn: 0.3 },
      { k: 'C', t: 'ctr', mode: 'dup', iv: -2, i: r.C || 'fiddle', v: 0.04 }] }; },
    // a chase: pizzicato running in sixteenths, held strings, low drums in threes, threes and twos, a fiddle with the tune and
    // cellos an octave under it
    chase: function (r) { return { label: 'chase', m: 8, gr: [3, 3, 2], dens: 'm', dens2: 'b', intro: 1, im: 'ad', pm: ['adbL', 'adbpL', 'adbpLCx', 'adbpLCx'], parts: [
      { k: 'a', t: 'arp', i: r.a || 'pizz', pat: 'drive', rate: 2, len: 0.5, v: 0.026 },
      { k: 'd', t: 'perc', lines: { kick: ['X..X..X.', 0.2], tom: [['......xx', '.....x.x'], 0.12], snare: ['....X...', 0.09], hat: ['xoxoxoxoxoxoxoxo', 0.045] }, fill: { tom: ['X.XX.XXXXXXXXXXX', 0.14] }, fb: [7] },
      { k: 'b', t: 'bass', i: r.b || 'bass', pat: ['R . . R . . R .'], v: 0.14 },
      { k: 'p', t: 'pad', i: r.p || 'strings', vc: 'tri', v: 0.012 },
      { k: 'L', t: 'lead', i: r.L || 'fiddle', v: 0.088 },
      { k: 'C', t: 'ctr', mode: 'dup', ko: -1, i: r.C || 'cello', v: 0.045 },
      { k: 'x', t: 'acc', kind: 'cym', v: 0.16 }] }; },
    // the horde: stamping feet and clapping hands, great drums, a low choir on open fifths, the tune roared by many voices, brass
    // an octave under it, a gong at each round
    horde: function (r) { return { label: 'horde', m: 8, gr: GR[8], dens: 's', dens2: 'm', intro: 1, im: 'd', pm: ['dpbL', 'dpbL', 'dpbLCx', 'dpbLCx'], parts: [
      { k: 'd', t: 'perc', lines: { stomp: [['X..X..X.', 'X..X.XX.'], 0.24], clap: ['....X...', 0.14], taiko: [['X.......', 'X.....X.'], 0.26] }, fill: { taiko: ['X.X.XXXX', 0.26], clap: ['..X.X.XX', 0.14] }, fb: [3, 7] },
      { k: 'p', t: 'pad', i: r.p || 'lowchoir', vc: 'pow', v: 0.02 },
      { k: 'b', t: 'bass', i: r.b || 'sub', pat: ['R . . R . . R .'], v: 0.12 },
      { k: 'L', t: 'lead', i: r.L || 'crew', v: 0.1 },
      { k: 'C', t: 'ctr', mode: 'dup', ko: -1, i: r.C || 'brass', v: 0.045 },
      { k: 'x', t: 'acc', kind: 'gong', v: 0.16 }] }; },
    // a dance of the dead: bones rattling on the blocks, a kettle drum on the one, plucked strings on two and three, a marimba
    // with the tune, a fiddle a third under it, strings behind
    macabre: function (r) { return { label: 'dance of the dead', m: 6, gr: [2, 2, 2], dens: 'm', dens2: 'b', intro: 1, im: 'db', pm: ['dbsL', 'dbsLC', 'dbspLC', 'dbspLC'], parts: [
      { k: 'd', t: 'perc', lines: { block: [['X.x.x.', 'X.x.xx'], 0.075], timp: ['X.....', 0.18] }, fill: { block: ['XxXxXx', 0.075], timp: ['X...rr', 0.18] }, fb: [7] },
      { k: 'b', t: 'bass', i: r.b || 'upright', pat: ['R . . . . .', 'F . . . . .'], v: 0.13 },
      { k: 's', t: 'pad', i: r.s || 'pizz', on: [2, 4], len: 1, vc: 'tri', v: 0.02, ch: 'arp' },
      { k: 'p', t: 'pad', i: r.p || 'strings', vc: 'tri', v: 0.01 },
      { k: 'L', t: 'lead', i: r.L || 'marimba', v: 0.1 },
      { k: 'C', t: 'ctr', mode: 'dup', iv: -2, i: r.C || 'fiddle', v: 0.04 }] }; },
    // a charge: kettle drums at the gallop, a snare, strings sawing at the chord, horns holding it, trumpets with the tune and
    // horns a third under it, a crash at each round
    charge: function (r) { return { label: 'charge', m: 6, gr: GR[6], dens: 'm', dens2: 'm', intro: 1, im: 'd', pm: ['dabL', 'dabpLx', 'dabpLCx', 'dabpLCx'], parts: [
      { k: 'd', t: 'perc', lines: { timp: [['X.xX.x', 'X.xX.r'], 0.2], snare: [['...X..', '...X.x'], 0.1], kick: ['X..X..', 0.16] }, fill: { snare: ['X.rX.r', 0.11], timp: ['X.xXxX', 0.2] }, fb: [7] },
      { k: 'a', t: 'arp', i: r.a || 'tremstr', pat: 'roll6', len: 0.6, v: 0.022 },
      { k: 'b', t: 'bass', i: r.b || 'bass', pat: ['R . . F . .', 'R . . O . A'], v: 0.14 },
      { k: 'p', t: 'pad', i: r.p || 'horn', vc: 'tri', v: 0.012 },
      { k: 'L', t: 'lead', i: r.L || 'brass', v: 0.09 },
      { k: 'C', t: 'ctr', mode: 'dup', iv: -2, i: r.C || 'horn', v: 0.045 },
      { k: 'x', t: 'acc', kind: 'cym', v: 0.18 }] }; },
    // driving strings as Steel on Steel has them, all strings: strings on the tune in place of brass and on the chords in
    // place of the choir. Low strings driving in sixteenths, war drums (kit: one of KITS), a bass, held chords (trembling
    // strings tremble on them), a second line under the tune. Its own choices: ap, ao (the strings' figure, an octave up or
    // down), bp, bo (the bass, an octave up or down), pv, pvc, po (the chords' level, voicing, an octave up or down), Lo, Lv
    // (the tune an octave up or down, its level), Cm, Civ, Cko, Cv (the second line's manner, steps from the tune, octave
    // and level)
    steel: function (r) { const K = KITS[r.kit || 'steel']; return { label: 'driving strings', m: 8, gr: GR[8], dens: 's', dens2: 'm', intro: 1, im: 'ad', pm: ['adbL', 'adbpLx', 'adbpLCx', 'adbpLCx'], parts: [
      { k: 'a', t: 'arp', i: r.a || 'cello', pat: r.ap || 'drive', rate: 2, len: 0.45, v: 0.03, oo: r.ao !== undefined ? r.ao : r.a === 'strings' ? 0 : -1 },
      { k: 'd', t: 'perc', lines: K.lines, fill: K.fill, fb: [7] },
      { k: 'b', t: 'bass', i: r.b || 'bass', pat: [r.bp || 'R . R . R . R .'], v: 0.14, leg: 0.5, oo: r.bo || 0 },
      Object.assign({ k: 'p', t: 'pad', i: r.p || 'strings', vc: r.pvc || 'tri', v: r.pv || 0.015, oo: r.po || 0 }, r.p === 'tremstr' ? { on: 'all', rate: 2, len: 0.45 } : {}),
      { k: 'x', t: 'acc', kind: 'cym', v: 0.18 },
      { k: 'L', t: 'lead', i: r.L || 'cello', v: r.Lv || 0.09, oo: r.Lo || 0 },
      { k: 'C', t: 'ctr', mode: r.Cm || 'dup', iv: r.Civ !== undefined ? r.Civ : -2, ko: r.Cko, i: r.C || 'strings', v: r.Cv || 0.045 }] }; },
    // ---- the styles first written for the fresh tracks (js/music_fresh.js); some of the game's own use them now ----
    // a wayfarer's song: a bass walking from chord to chord, a lute picking, a soft frame drum and a shaker, a fiddle with
    // the tune and a whistle a third under it, a bell each verse (Civ, Cko: the second line's steps from the tune, octave)
    wayfarer: function (r) { return { label: 'wayfaring', m: 8, gr: GR[8], dens: 'm', dens2: 'm', intro: 1, im: 'ab', pm: ['abdL', 'abdpL', 'abdpLC', 'abdpLCB'], parts: [
      { k: 'a', t: 'arp', i: r.a || 'lute', pat: 'pick', len: 1.6, v: 0.025 },
      { k: 'b', t: 'bass', i: r.b || 'upright', pat: ['R . T . F . A .', 'R . F . O . A .'], v: 0.13 },
      { k: 'd', t: 'perc', lines: { frame: [['X...x...', 'X...x.x.'], 0.12], shaker: ['.o.o.o.o', 0.045] } },
      { k: 'p', t: 'pad', i: r.p || 'strings', vc: 'tri', v: 0.01 },
      { k: 'L', t: 'lead', i: r.L || 'fiddle', v: 0.088, orn: 0.15 },
      { k: 'C', t: 'ctr', mode: 'dup', iv: r.Civ !== undefined ? r.Civ : -2, ko: r.Cko, i: r.C || 'whistle', v: 0.032 },
      { k: 'B', t: 'bell', i: r.B || 'bell', every: 4, v: 0.024 }] }; },
    // a toccata: an organ running in sixteenths through each chord over its pedal, kettle drums, a horn with the theme and
    // cellos an octave under it, strings behind, a gong at each round (low strings may run in place of the organ, a bass
    // under them)
    toccata: function (r) { const og = !r.a || r.a === 'organ', ob = !r.b || r.b === 'organ'; return { label: 'toccata', m: 8, gr: GR[8], dens: 's', dens2: 'm', intro: 1, im: 'ab', pm: ['abL', 'abdL', 'abdpLCx', 'abdpLCx'], parts: [
      { k: 'a', t: 'arp', i: r.a || 'organ', pat: r.ap || 'wave', rate: 2, len: og ? 0.5 : 0.45, v: og ? 0.016 : 0.03, oo: og || r.a === 'strings' ? 0 : -1 },
      { k: 'b', t: 'bass', i: r.b || 'organ', pat: ['R - - - R - - -'], v: ob ? 0.05 : 0.14 },
      { k: 'd', t: 'perc', lines: { timp: [['X.......', 'X...X...'], 0.24] }, fill: { timp: ['X...rrrr', 0.22] }, fb: [3, 7] },
      { k: 'p', t: 'pad', i: r.p || 'strings', vc: 'tri', v: 0.012 },
      { k: 'L', t: 'lead', i: r.L || 'horn', v: 0.095 },
      { k: 'C', t: 'ctr', mode: 'dup', iv: 0, ko: r.Cko !== undefined ? r.Cko : -1, i: r.C || 'cello', v: 0.045 },
      { k: 'x', t: 'acc', kind: 'gong', v: 0.14 }] }; },
    // a slow air on the pipes: two drones, a chanter thick with grace notes, a second chanter under it; a bass drum and a
    // soft snare take it up the third time round, a lament turned to a march
    pibroch: function (r) { return { label: 'slow air', m: 8, gr: GR[8], dens: 's', dens2: 'm', intro: 1, im: 'r', pm: ['rL', 'rbL', 'rbdLC', 'rbdLC'], parts: [
      { k: 'r', t: 'drone', i: r.r || 'drone', d: [0, 7], v: 0.03 },
      { k: 'b', t: 'bass', i: r.b || 'sub', pat: ['R - - - - - - -'], v: 0.09 },
      { k: 'd', t: 'perc', lines: { kick: ['X.......', 0.17], snare: [['....x...', '....x.o.'], 0.06] }, fill: { snare: ['....xrrr', 0.07] }, fb: [7] },
      { k: 'L', t: 'lead', i: r.L || 'gurdy', v: 0.09, orn: 0.6 },
      { k: 'C', t: 'ctr', mode: 'dup', iv: -2, i: r.C || 'reed', v: 0.035 }] }; },
    // a skirmish, for fights: great drums and toms in threes, threes and twos, trembling strings driving the chord, low horns
    // striking it, cellos with the theme and strings a third under them, a crash at each round
    skirmish: function (r) { return { label: 'skirmish', m: 8, gr: [3, 3, 2], dens: 's', dens2: 'm', intro: 1, im: 'ad', pm: ['adbL', 'adbsL', 'adbspLCx', 'adbspLCx'], parts: [
      { k: 'a', t: 'arp', i: r.a || 'tremstr', pat: r.ap || 'drive', rate: 2, len: 0.45, v: 0.024, oo: -1 },
      { k: 'd', t: 'perc', lines: { taiko: [['X..X..X.', 'X..X..XX'], 0.28], tom: [['......x.', '.....xx.'], 0.13], snare: ['...x...x', 0.08], hat: ['x.x.x.x.x.x.x.x.', 0.04] }, fill: { tom: ['X.XX.XXXXXXXXXXX', 0.15] }, fb: [7] },
      { k: 'b', t: 'bass', i: r.b || 'bass', pat: ['R . . R . . R .'], v: 0.14 },
      { k: 's', t: 'pad', i: r.s || 'horn', on: [0, 3, 6], len: 1.2, vc: 'pow', v: 0.016, oo: -1, ch: 'arp' },
      { k: 'p', t: 'pad', i: r.p || 'strings', vc: 'tri', v: 0.011, oo: -1 },
      { k: 'L', t: 'lead', i: r.L || 'cello', v: 0.095 },
      { k: 'C', t: 'ctr', mode: 'dup', iv: -2, ko: 0, i: r.C || 'strings', v: 0.04 },
      { k: 'x', t: 'acc', kind: 'cym', v: 0.16 }] }; },
    // the hunt: kettle drums at a gallop in six, horns calling the tune and a fiddle answering it an octave up, a lute plucked
    // under them, strings later
    hunt: function (r) { return { label: 'the hunt', m: 6, gr: GR[6], dens: 'm', dens2: 'm', intro: 1, im: 'd', pm: ['dbaLC', 'dbaLC', 'dbapLC', 'dbapLC'], parts: [
      { k: 'd', t: 'perc', lines: { timp: [['X..x..', 'X..x.x'], 0.18], frame: ['..x..x', 0.08] }, fill: { timp: ['X.xX.x', 0.2] }, fb: [3, 7] },
      { k: 'b', t: 'bass', i: r.b || 'upright', pat: ['R . . F . .', 'R . . O . .'], v: 0.13 },
      { k: 'a', t: 'arp', i: r.a || 'lute', pat: 'pick6', len: 1.4, v: 0.024 },
      { k: 'p', t: 'pad', i: r.p || 'strings', vc: 'tri', v: 0.011 },
      { k: 'L', t: 'lead', i: r.L || 'horn', v: 0.1, bars: [0, 1, 4, 5] },
      { k: 'C', t: 'ctr', mode: 'dup', ko: r.Cko !== undefined ? r.Cko : 1, i: r.C || 'fiddle', v: 0.075, bars: [2, 3, 6, 7] }] }; },
    // a ritual dance: a frame drum, claps and a goblet drum's tek in fives, sevens or nines, a drone, a reed flute with the
    // tune and a voice humming it an octave under, a gong at each round
    trance: function (r) { const m = r.m || 7, D = { 5: ['X.x..', '..X.x', '.x.xx'], 7: ['X..x.x.', '...X..x', '.x...xx'], 9: ['X.x.x..x.', '....X...x', '.x.x...xx'] }[m]; return { label: 'ritual dance', m: m, gr: GR[m], dens: 'm', dens2: 'm', intro: 1, im: 'dr', pm: ['drbL', 'drbLC', 'drbLCx', 'drbLCx'], parts: [
      { k: 'd', t: 'perc', lines: { frame: [D[0], 0.2], clap: [D[1], 0.09], tek: [D[2], 0.08] }, fill: { frame: [D[0].replace(/\./g, 'x'), 0.2] }, fb: [7] },
      { k: 'r', t: 'drone', i: r.r || 'drone', d: [0, 4], v: 0.024 },
      { k: 'b', t: 'bass', i: r.b || 'sub', pat: [{ 5: 'R . . . .', 7: 'R . . . R . .', 9: 'R . . . R . . . .' }[m]], v: 0.11 },
      { k: 'L', t: 'lead', i: r.L || 'ney', v: 0.09, orn: 0.3 },
      { k: 'C', t: 'ctr', mode: 'dup', ko: -1, i: r.C || 'voice', v: 0.035 },
      { k: 'x', t: 'acc', kind: 'gong', v: 0.14 }] }; },
    // a carillon: tower bells pealing down through each chord, an organ holding it, kettle drums, brass with the tune and a
    // horn a third under it, a crash at each round
    carillon: function (r) { return { label: 'carillon', m: 8, gr: GR[8], dens: 's', dens2: 'm', intro: 1, im: 'a', pm: ['abL', 'abpdL', 'abpdLC', 'abpdLCx'], parts: [
      { k: 'a', t: 'arp', i: r.a || 'bell', pat: 'peal', len: 2.5, v: 0.026, oo: -1 },
      { k: 'b', t: 'bass', i: r.b || 'bass', pat: ['R - - - F - - -'], v: 0.12 },
      { k: 'p', t: 'pad', i: r.p || 'organ', on: [0, 4], vc: 'tri', v: 0.016 },
      { k: 'd', t: 'perc', lines: { timp: [['X.......', 'X...X...'], 0.2] }, fill: { timp: ['X...rrrr', 0.2] }, fb: [7] },
      { k: 'L', t: 'lead', i: r.L || 'brass', v: 0.088 },
      { k: 'C', t: 'ctr', mode: 'dup', iv: -2, i: r.C || 'horn', v: 0.042 },
      { k: 'x', t: 'acc', kind: 'cym', v: 0.16 }] }; },
    // a polska: a dance in three leaning on its first and last beats, stamping on them, a lute struck, a fiddle with the tune
    // ringing with grace notes and a hurdy-gurdy a third under it, strings later
    polska: function (r) { return { label: 'polska', m: 6, gr: [2, 2, 2], dens: 'm', dens2: 'b', intro: 1, im: 'bd', pm: ['bdL', 'bdsLC', 'bdspLC', 'bdspLC'], parts: [
      { k: 'b', t: 'bass', i: r.b || 'upright', pat: ['R - . . F .', 'R - . . O .'], v: 0.13 },
      { k: 'd', t: 'perc', lines: { stomp: [['X...x.', 'X...xx'], 0.16], frame: ['..o...', 0.06] } },
      { k: 's', t: 'pad', i: r.s || 'lute', on: [0, 4], len: 1.6, vc: 'tri', v: 0.02, ch: 'arp' },
      { k: 'p', t: 'pad', i: r.p || 'strings', vc: 'tri', v: 0.01 },
      { k: 'L', t: 'lead', i: r.L || 'fiddle', v: 0.09, orn: 0.3, vars: { 3: 'e' } },
      { k: 'C', t: 'ctr', mode: 'dup', iv: -2, i: r.C || 'gurdy', v: 0.038 }] }; },
    // an onslaught, for fights: great drums in six, trembling strings rolling through the chord, low horns holding it, cellos
    // with the theme and strings a third under them, a crash at each round
    onslaught: function (r) { return { label: 'onslaught', m: 6, gr: GR[6], dens: 'm', dens2: 'm', intro: 1, im: 'ad', pm: ['adbL', 'adbpL', 'adbpLCx', 'adbpLCx'], parts: [
      { k: 'a', t: 'arp', i: r.a || 'tremstr', pat: 'roll6', rate: 2, len: 0.45, v: 0.022, oo: -1 },
      { k: 'd', t: 'perc', lines: { taiko: [['X..X..', 'X..X.x'], 0.27], snare: ['...X..', 0.09], tom: [['......', '....xx'], 0.12] }, fill: { taiko: ['X.XX.X', 0.27], tom: ['xxxxxx', 0.14] }, fb: [3, 7] },
      { k: 'b', t: 'bass', i: r.b || 'bass', pat: ['R . . R . .', 'R . . F . .'], v: 0.14 },
      { k: 'p', t: 'pad', i: r.p || 'horn', vc: 'pow', v: 0.013, oo: -1 },
      { k: 'L', t: 'lead', i: r.L || 'cello', v: 0.095 },
      { k: 'C', t: 'ctr', mode: 'dup', iv: -2, ko: 0, i: r.C || 'strings', v: 0.04 },
      { k: 'x', t: 'acc', kind: 'cym', v: 0.16 }] }; }
  };

  const LEAP = { fanfare: 0.8, epic: 0.5, taiko: 0.5, march: 0.4, ostinato: 0.4, forge: 0.4, clock: 0.4, doom: 0.3, gallop: 0.3, jig: 0.3, reel: 0.25, waltz: 0.3, tavern: 0.3, mbox: 0.3, odd: 0.3,
    shanty: 0.2, pastoral: 0.2, ambient: 0.2, heart: 0.2, court: 0.15, nocturne: 0.15, ballad: 0.1, trem: 0.1, caravan: 0.1,
    charge: 0.7, horde: 0.5, chase: 0.4, macabre: 0.4, salt: 0.35, pipes: 0.3, steel: 0.4,
    wayfarer: 0.25, toccata: 0.4, pibroch: 0.2, skirmish: 0.4, hunt: 0.6, trance: 0.2, carillon: 0.5, polska: 0.3, onslaught: 0.4 }, SHAPE = { dirge: 'fall' };
  // ---------------- the new tracks ----------------
  // [scenario, name, style, key, scale, tempo, chords (one a bar, or two a bar in brackets), seed, other choices]
  // Other choices name an instrument for a part (L the tune, L2 the tune's second voice in a march, C the second line,
  // p held chords, s struck chords, a the figure, b bass, r the drone, B bells) or change the style: m (eighths in a bar),
  // dens (how busy the tune is: s, m, b), pent (pentatonic tune), wob (a worn music box, in cents), sw (a hornpipe's swing),
  // intro (bars before the tune), pm (which parts play each time round), g (louder or quieter). A new seed gives a new tune
  // in the same manner; ts (the tune's own seed) gives a new tune and keeps the track's seed, which names it; tune (a tune
  // written out as the first band's are, as To Arms' FIGHT) is played in place of one written from the seed.
  const NEW = [
    ['title', 'No Road Back', 'epic', 'D', 'aeol', 84, [0, 5, 2, 6, 3, 0, 4, 0], 1001],
    ['title', 'The Column Wakes', 'march', 'C', 'dor', 96, [0, 6, 3, 0, 0, 6, 4, 0], 1002],
    ['title', 'Hearthsong', 'ballad', 'G', 'aeol', 72, [0, 3, 6, 2, 5, 3, 4, 0], 1003],
    ['title', 'Vigil of the Lantern', 'hymn', 'A', 'dor', 64, [0, [3, 6], 0, [4, 6], 0, [2, 3], [4, 6], 0], 1004],
    ['title', 'Distant Pipes', 'ambient', 'E', 'aeol', 76, [0, 5, 3, 6, 0, 5, 6, 0], 1005, { dens: 'm', B: 'celesta' }],

    ['greenwood', 'Hedge and Hollow', 'jig', 'D', 'mixo', 160, [0, 6, 3, 0, 0, 6, 4, 0], 1011],
    ['greenwood', 'Ploughman\'s Waltz', 'waltz', 'G', 'maj', 138, [0, 3, 0, 4, 0, 3, 4, 0], 1012],
    ['greenwood', 'Greenwood Fifes', 'march', 'A', 'mixo', 104, [0, 3, 6, 0, 0, 3, 4, 0], 1013],
    ['greenwood', 'Under Leaf and Bough', 'ballad', 'C', 'maj', 80, [0, 5, 3, 4, 0, 5, [3, 4], 0], 1014, { a: 'lute', L: 'flute' }],
    ['greenwood', 'The Tinker\'s Reel', 'reel', 'E', 'dor', 184, [0, 6, 0, 6, 0, 6, 3, 0], 1015],

    ['gloomweald', 'Silk Between the Trees', 'mbox', 'A', 'aeol', 76, [0, 5, 3, 4, 0, 5, 6, 0], 1021, { wob: 12 }],
    ['gloomweald', 'Spinner\'s Round', 'odd', 'D', 'phry', 150, [0, 1, 0, 6, 0, 1, 6, 0], 1022, { m: 7, a: 'pizz' }],
    ['gloomweald', 'The Hush', 'trem', 'B', 'aeol', 66, [0, 0, 5, 5, 3, 3, 4, 0], 1023],
    ['gloomweald', 'Witchwood Dance', 'jig', 'E', 'aeol', 150, [0, 6, 5, 6, 0, 6, 4, 0], 1024, { L: 'reed', C: 'flute', s: 'pizz' }],
    ['gloomweald', 'Moss and Bone', 'ballad', 'G', 'dor', 70, [0, 3, 0, 6, 0, 3, 4, 0], 1025, { L: 'cello', C: 'flute' }],

    ['mire', 'Will-o\'-the-Wisp', 'ambient', 'F#', 'phry', 70, [0, 1, 0, 6, 0, 1, 5, 0], 1031, { L: 'ocarina' }],
    ['mire', 'Bog Lanterns', 'heart', 'E', 'phry', 60, [0, 0, 1, 1, 0, 0, 6, 0], 1032],
    ['mire', 'Reed Cutters', 'odd', 'A', 'dor', 150, [0, 3, 0, 6, 0, 3, 4, 0], 1033, { m: 5, a: 'kalimba' }],
    ['mire', 'The Drowned Choir', 'chant', 'D', 'phry', 62, [0, 0, 1, 0, 0, 1, 6, 0], 1034],
    ['mire', 'Croaking Hollow', 'clock', 'G', 'phry', 96, [0, 1, 0, 5, 0, 1, 6, 0], 1035, { a: 'marimba', L: 'reed', B: 'kalimba', C: 'ocarina' }],

    ['barrow', 'Organum of the Barrow', 'chant', 'D', 'dor', 60, [0, 0, 6, 0, 0, 3, 6, 0], 1041],
    ['barrow', 'The Dead King\'s March', 'dirge', 'C', 'aeol', 64, [0, 5, 3, 4, 0, 5, 4, 0], 1042, { L: 'horn' }],
    ['barrow', 'Cold Chapel', 'hymn', 'A', 'aeol', 62, [0, [5, 3], 0, [4, 6], 0, [3, 5], 4, 0], 1043],
    ['barrow', 'Tolling for the Nameless', 'ambient', 'B', 'aeol', 66, [0, 5, 0, 3, 0, 5, 4, 0], 1044, { B: 'bell', L: 'voice', p: 'aah' }],
    ['barrow', 'Harp Upon the Cairn', 'ballad', 'E', 'aeol', 66, [0, 3, 0, 4, 5, 3, 4, 0], 1045, { m: 6, L: 'whistle' }],

    ['frostpeak', 'Ice Bridge', 'mbox', 'F#', 'aeol', 88, [0, 5, 2, 6, 0, 5, 4, 0], 1051, { m: 8, a: 'celesta', L: 'glass' }],
    ['frostpeak', 'Horns Over the Pass', 'chant', 'D', 'aeol', 66, [0, 0, 6, 0, 5, 5, 6, 0], 1052, { L: 'horn', C: 'horn', r: 'strings', acc: 'timp' }],
    ['frostpeak', 'Snowfall Waltz', 'waltz', 'E', 'aeol', 120, [0, 5, 3, 6, 0, 5, 4, 0], 1053],
    ['frostpeak', 'Boots in the Snow', 'jig', 'G', 'aeol', 120, [0, 6, 5, 6, 0, 6, 4, 0], 1054, { L: 'cello', C: 'horn', r: 'strings', s: 'pizz' }],
    ['frostpeak', 'Lonely Cairn', 'nocturne', 'B', 'aeol', 64, [0, 3, 5, 4, 0, 3, 4, 0], 1055, { a: 'celesta', L: 'whistle', p: 'strings' }],

    ['ashen', 'Anvil Song', 'forge', 'C', 'harm', 96, [0, 0, 3, 4, 0, 5, 4, 0], 1061],
    ['ashen', 'Brimstone Drums', 'taiko', 'E', 'pdom', 112, [0, 1, 0, 6, 0, 1, 6, 0], 1062, { L: 'reed', C: 'brass' }],
    ['ashen', 'Embers of the Fallen', 'dirge', 'A', 'harm', 60, [0, 3, 4, 0, 5, 3, 4, 0], 1063, { m: 6, L: 'cello', C: 'horn', p: 'aah' }],
    ['ashen', 'Molten Stride', 'odd', 'D', 'phry', 160, [0, 1, 6, 0, 0, 1, 5, 0], 1064, { m: 7 }],
    ['ashen', 'Cinder Chant', 'chant', 'C', 'phry', 60, [0, 0, 1, 0, 0, 0, 1, 0], 1065],

    ['blight', 'Wrong Hours', 'odd', 'B', 'locr', 140, [0, 1, 0, 4, 0, 1, 4, 0], 1071, { m: 5, a: 'kalimba', L: 'glass' }],
    ['blight', 'The Sky Is Torn', 'trem', 'F', 'locr', 60, [0, 0, 1, 1, 4, 4, 1, 0], 1072],
    ['blight', 'Choir of the Rift', 'chant', 'Bb', 'locr', 58, [0, 0, 0, 1, 0, 0, 1, 0], 1073, { C: 'aah' }],
    ['blight', 'Pulse of the Void', 'heart', 'G', 'locr', 72, [0, 1, 0, 2, 0, 1, 4, 0], 1074, { fast: 1 }],
    ['blight', 'Broken Music Box', 'mbox', 'D', 'locr', 70, [0, 1, 0, 4, 0, 1, 2, 0], 1075, { wob: 30 }],

    ['coast', 'Haul Away, Wreckers', 'shanty', 'D', 'dor', 132, [0, 6, 3, 0, 0, 6, 4, 0], 1081],
    ['coast', 'Tide Lullaby', 'pastoral', 'A', 'dor', 96, [0, 3, 0, 6, 0, 3, 4, 0], 1082, { L: 'whistle' }],
    ['coast', 'Salt Hornpipe', 'reel', 'C', 'mixo', 168, [0, 3, 4, 0, 0, 3, 4, 0], 1083, { sw: 0.18 }],
    ['coast', 'Beacon Waltz', 'tavern', 'A', 'aeol', 128, [0, 6, 5, 4, 0, 6, 4, 0], 1084],
    ['coast', 'Fog Bell', 'ambient', 'Bb', 'dor', 64, [0, 0, 3, 3, 0, 0, 6, 0], 1085, { B: 'bell', L: 'ocarina' }],

    ['sporewood', 'Spore Drift', 'ambient', 'Ab', 'phry', 66, [0, 1, 0, 5, 0, 1, 6, 0], 1091, { B: 'kalimba', L: 'glass', p: 'aah' }],
    ['sporewood', 'Mycelium Waltz', 'mbox', 'G', 'dor', 84, [0, 3, 0, 6, 0, 3, 4, 0], 1092, { a: 'kalimba', L: 'celesta', wob: 15 }],
    ['sporewood', 'Toadstool Hop', 'odd', 'C', 'dor', 170, [0, 3, 0, 6, 0, 3, 6, 0], 1093, { m: 7, a: 'marimba', L: 'ocarina' }],
    ['sporewood', 'It Breathes Beneath', 'heart', 'E', 'phry', 58, [0, 0, 1, 0, 0, 0, 5, 0], 1094, { L: 'voice' }],
    ['sporewood', 'Glowcap Glade', 'clock', 'Bb', 'lyd', 96, [0, 1, 0, 4, 0, 1, 5, 0], 1095, { a: 'kalimba' }],

    ['steppe', 'Ten Thousand Hooves', 'gallop', 'D', 'dor', 132, [0, 6, 0, 3, 0, 6, 3, 0], 1101],
    ['steppe', 'Wind Over Grass', 'chant', 'A', 'mixo', 66, [0, 0, 6, 0, 0, 3, 6, 0], 1102, { L: 'ney', C: 'flute', r: 'drone', pent: 1 }],
    ['steppe', 'The Khan\'s Drums', 'taiko', 'E', 'aeol', 116, [0, 6, 5, 6, 0, 6, 4, 0], 1103],
    ['steppe', 'Riders\' Jig', 'jig', 'G', 'dor', 156, [0, 6, 3, 0, 0, 6, 4, 0], 1104, { L: 'gurdy', pent: 1 }],
    ['steppe', 'Fire on the Plain', 'ballad', 'B', 'dor', 92, [0, 3, 6, 0, 0, 3, 4, 0], 1105, { a: 'lute', b: 'upright' }],

    ['ruins', 'Still Ticking', 'clock', 'A', 'aeol', 108, [0, 5, 3, 4, 0, 5, 4, 0], 1111],
    ['ruins', 'Requiem for a Legion', 'hymn', 'D', 'aeol', 64, [0, [5, 3], [6, 2], 4, 0, [3, 5], [4, 6], 0], 1112, { p: 'horn', L: 'horn', C: 'cello' }],
    ['ruins', 'Rust and Rain', 'ambient', 'G', 'aeol', 66, [0, 3, 5, 4, 0, 3, 4, 0], 1113, { L: 'cello' }],
    ['ruins', 'The Broken Drum', 'march', 'C', 'aeol', 92, [0, 6, 5, 4, 0, 6, 4, 0], 1114, { L2: 'fiddle' }],
    ['ruins', 'Engines of the Old Empire', 'forge', 'E', 'aeol', 104, [0, 5, 6, 0, 0, 5, 4, 0], 1115],

    ['dunes', 'Caravan of Brass', 'caravan', 'D', 'pdom', 100, [0, 1, 0, 6, 0, 1, 6, 0], 1121],
    ['dunes', 'Sun Without Mercy', 'chant', 'E', 'pdom', 60, [0, 0, 1, 0, 0, 0, 1, 0], 1122, { L: 'ney', C: 'ney', r: 'drone' }],
    ['dunes', 'The Buried King', 'dirge', 'A', 'harm', 60, [0, 3, 4, 0, 5, 3, 4, 0], 1123, { L: 'horn' }],
    ['dunes', 'Dance of the Sands', 'odd', 'C', 'pdom', 180, [0, 1, 0, 3, 0, 1, 6, 0], 1124, { m: 9, a: 'dulcimer' }],
    ['dunes', 'Mirage', 'ambient', 'F#', 'hung', 66, [0, 0, 5, 0, 0, 5, 4, 0], 1125, { L: 'glass', p: 'aah' }],

    ['peaks', 'Thunder Road', 'epic', 'D', 'aeol', 92, [0, 5, 6, 0, 3, 5, 4, 0], 1131],
    ['peaks', 'Stormcall', 'ostinato', 'E', 'dor', 120, [0, 6, 3, 0, 0, 6, 4, 0], 1132],
    ['peaks', 'Eyrie Winds', 'ambient', 'F#', 'dor', 70, [0, 3, 0, 6, 0, 3, 4, 0], 1133, { L: 'flute', p: 'aah' }],
    ['peaks', 'Skyfall Gallop', 'gallop', 'A', 'aeol', 136, [0, 5, 6, 0, 0, 5, 4, 0], 1134, { L: 'horn', C: 'fiddle' }],
    ['peaks', 'Cathedral of Cloud', 'hymn', 'C', 'dor', 64, [0, [6, 3], 0, [4, 6], 0, [3, 6], [4, 6], 0], 1135, { p: 'aah' }],

    ['garden', 'Fey Court Waltz', 'waltz', 'D', 'lyd', 132, [0, 1, 0, 4, 0, 1, 5, 0], 1141, { L: 'celesta' }],
    ['garden', 'Pavane for a Glass Queen', 'court', 'G', 'lyd', 84, [0, 4, 1, 0, 5, 4, 1, 0], 1142],
    ['garden', 'Prism Rain', 'mbox', 'A', 'lyd', 92, [0, 1, 4, 0, 0, 1, 5, 0], 1143, { m: 8, a: 'glass', L: 'celesta' }],
    ['garden', 'The Moth Queen\'s Lullaby', 'nocturne', 'E', 'lyd', 60, [0, 1, 0, 5, 0, 1, 4, 0], 1144, { L: 'whistle' }],
    ['garden', 'Glamour', 'ambient', 'Bb', 'lyd', 66, [0, 0, 1, 1, 0, 0, 4, 0], 1145, { L: 'voice', p: 'aah', B: 'celesta' }],

    ['night', 'Owl Light', 'nocturne', 'A', 'aeol', 60, [0, 5, 3, 4, 0, 5, 4, 0], 1151, { L: 'ocarina' }],
    ['night', 'Footsteps in the Dark', 'heart', 'E', 'aeol', 64, [0, 0, 5, 5, 0, 0, 4, 0], 1152],
    ['night', 'Moonless', 'ambient', 'D', 'dor', 60, [0, 6, 0, 3, 0, 6, 4, 0], 1153, { L: 'glass', p: 'aah' }],
    ['night', 'Watchfires Out', 'trem', 'G', 'aeol', 58, [0, 5, 0, 6, 0, 5, 4, 0], 1154, { L: 'cello' }],
    ['night', 'Lantern Bearer', 'ballad', 'C', 'dor', 66, [0, 3, 0, 6, 0, 3, 4, 0], 1155, { m: 6, a: 'lute', L: 'flute' }],

    ['stop', 'By the Fire', 'ballad', 'G', 'mixo', 76, [0, 6, 3, 0, 0, 6, 4, 0], 1161, { a: 'lute', L: 'whistle' }],
    ['stop', 'A Quiet Hour', 'nocturne', 'D', 'maj', 66, [0, 5, 3, 4, 0, 5, 4, 0], 1162, { m: 8 }],
    ['stop', 'Inn of the Last Lantern', 'tavern', 'F', 'maj', 120, [0, 3, 4, 0, 0, 3, 4, 0], 1163, { g: 0.85 }],
    ['stop', 'Resting Boots', 'mbox', 'C', 'maj', 76, [0, 3, 0, 4, 0, 3, 4, 0], 1164, { m: 8, L: 'celesta' }],
    ['stop', 'Evensong', 'hymn', 'Bb', 'maj', 62, [0, [3, 0], [5, 4], 0, [3, 4], [5, 3], 4, 0], 1165, { p: 'aah' }],

    ['battle', 'Steel on Steel', 'ostinato', 'D', 'aeol', 140, [0, 0, 5, 5, 3, 3, 4, 4], 1171],
    ['battle', 'Break Their Line', 'taiko', 'A', 'phry', 128, [0, 1, 0, 6, 0, 1, 6, 1], 1172, { intro: 1, dens: 'm' }],
    ['battle', 'Gallop of Blades', 'gallop', 'E', 'aeol', 150, [0, 5, 6, 0, 0, 5, 6, 4], 1173, { C: 'horn' }],
    ['battle', 'Shieldwall', 'march', 'C', 'harm', 132, [0, 3, 4, 0, 0, 5, 4, 4], 1174, { L: 'brass', L2: 'horn' }],
    ['battle', 'Red Frenzy', 'odd', 'B', 'phry', 200, [0, 1, 0, 6, 0, 1, 6, 1], 1175, { m: 7, L: 'fiddle', a: 'pizz' }],
    ['battle', 'Pipes at the Ford', 'pipes', 'A', 'mixo', 150, [0, 6, 0, 3, 0, 6, 3, 0], 1211],
    ['battle', 'The Knife Dance', 'salt', 'D', 'harm', 184, [0, 3, 0, 4, 0, 5, 4, 0], 1212],
    ['battle', 'Swarm of Arrows', 'chase', 'F', 'aeol', 160, [0, 6, 5, 6, 0, 6, 3, 4], 1213],
    ['battle', 'The Horde Sings', 'horde', 'F#', 'phry', 124, [0, 6, 0, 5, 0, 6, 5, 1], 1214],
    ['battle', 'Bone Rattle', 'macabre', 'G', 'harm', 168, [0, 4, 0, 5, 3, 0, 4, 0], 1215],
    ['battle', 'Sound the Charge', 'charge', 'Bb', 'aeol', 180, [0, 5, 6, 0, 0, 5, 4, 4], 1216],
    ['battle', 'Ninefold', 'odd', 'C#', 'hung', 190, [0, 0, 4, 4, 5, 5, 4, 0], 1217, { m: 9, L: 'brass', C: 'horn', a: 'dulcimer', b: 'bass', pm: ['dabL', 'dabL', 'dabLC', 'dabLC'] }],
    ['battle', 'Tavern Brawl', 'reel', 'E', 'dor', 176, [0, 3, 6, 0, 0, 3, 6, 4], 1218],
    ['battle', 'Whirling Blades', 'caravan', 'Eb', 'pdom', 168, [0, 1, 0, 3, 0, 1, 6, 0], 1219, { L: 'reed', pm: ['drL', 'drbLC', 'drbL', 'drbLC'] }],
    ['battle', 'Hammer and Tongs', 'forge', 'Ab', 'phry', 136, [0, 1, 0, 6, 0, 1, 5, 6], 1220],
    // after Steel on Steel, without its brass or its choir: cellos, strings or a fiddle on the tune, low, strings on the chords
    ['battle', 'No Ground Given', 'steel', 'F', 'aeol', 136, [0, 0, 6, 6, 5, 5, 4, 4], 1221, { ts: 154, L: 'cello', Lv: 0.1, Cko: 0, po: -1 }],
    ['battle', 'Sworn to the Line', 'steel', 'E', 'harm', 126, [0, 0, 3, 3, 5, 5, 4, 4], 1222, { ts: 77, L: 'cello', Lv: 0.1, C: 'cello', Civ: 0, Cko: -1, kit: 'half', ap: 'ost' }],
    ['battle', 'Riven Shields', 'steel', 'D', 'phry', 150, [0, 0, 1, 1, 5, 5, 6, 6], 1223, { ts: 386, L: 'tremstr', Lo: -1, Lv: 0.085, C: 'cello', Civ: 0, Cko: 0, pvc: 'pow', po: -1, kit: 'three', ap: 'gallop', bp: 'R . . R . . R .', dens: 'm' }],
    ['battle', 'The Red Field', 'steel', 'Eb', 'aeol', 132, [0, 0, 2, 2, 5, 5, 6, 6], 1224, { ts: 633, L: 'strings', Lo: -1, C: 'horn', Cm: 'guide', Cv: 0.03, p: 'tremstr', pv: 0.009, po: -1, kit: 'timp', ap: 'alb' }],
    ['battle', 'Edge of the Blade', 'steel', 'A', 'dor', 144, [0, 0, 6, 6, 3, 3, 4, 4], 1225, { ts: 284, L: 'fiddle', Lo: -1, Lv: 0.088, C: 'cello', Cko: 0, kit: 'toms', ap: 'up', ao: 0, bo: -1, dens: 'm' }],
    // To Arms (the first band's fight) set other ways: its tune and chords (the gallop's with a major fourth chord, as the
    // dorian has it), each in a key and at a pace of its own, the tune there from the first time round
    ['battle', 'To Arms, for strings', 'steel', 'C#', 'harm', 140, FIGHT.prog, 1226, { tune: FIGHT, L: 'tremstr', Lv: 0.085, C: 'cello', Civ: 0, Cko: -1 }],
    ['battle', 'To Arms, on war drums', 'taiko', 'E', 'aeol', 116, FIGHT.prog, 1227, { tune: FIGHT, L: 'horn', C: 'tremstr', p: 'cello' }],
    ['battle', 'To Arms, at a gallop', 'gallop', 'D', 'dor', 152, [0, 0, 0, 0, 3, 3, 4, 4], 1228, { tune: FIGHT, C: 'cello', pm: ['darL', 'darL', 'darLC', 'darLC'] }],
    ['battle', 'To Arms, at the forge', 'forge', 'F', 'aeol', 132, FIGHT.prog, 1229, { tune: FIGHT, p: 'cello' }],
    ['battle', 'To Arms, slow and heavy', 'epic', 'Eb', 'aeol', 100, FIGHT.prog, 1230, { tune: FIGHT, L: 'cello', C: 'cello', p: 'strings', pm: ['abdL', 'abdpL', 'abdpLCx', 'abdpLCx'] }],

    ['lord', 'The Lord of This Land', 'epic', 'C', 'harm', 108, [0, 3, 4, 0, 5, 3, 4, 4], 1181, { L: 'brass' }],
    ['lord', 'Crown of Thorns', 'doom', 'G', 'harm', 120, [0, 5, 3, 4, 0, 5, 4, 4], 1182],
    ['lord', 'Dread Waltz', 'waltz', 'D', 'harm', 150, [0, 3, 4, 0, 5, 3, 4, 4], 1183, { L: 'cello', s: 'organ', C: 'brass', B: 'bell' }],
    ['lord', 'Throne of Bones', 'taiko', 'E', 'phry', 120, [0, 1, 0, 1, 0, 5, 1, 0], 1184, { intro: 1, L: 'brass', C: 'crew', p: 'aah' }],
    ['lord', 'The Last Stand', 'ostinato', 'F#', 'aeol', 152, [0, 5, 6, 4, 0, 5, 6, 4], 1185, { L: 'horn', C: 'brass', a: 'strings' }],

    ['victory', 'The Lord Is Fallen', 'fanfare', 'D', 'maj', 108, [0, 3, 0, 4, 5, 3, 4, 0], 1191],
    ['victory', 'Dancing on the Barrow', 'jig', 'G', 'maj', 160, [0, 3, 4, 0, 0, 3, 4, 0], 1192],
    ['victory', 'Te Deum', 'hymn', 'C', 'maj', 72, [0, [3, 0], [5, 4], 0, [3, 4], [5, 3], 4, 0], 1193],
    ['victory', 'Bells of the Free Towns', 'fanfare', 'A', 'mixo', 100, [0, 6, 3, 0, 0, 6, 4, 0], 1194, { L: 'horn', p: 'organ' }],
    ['victory', 'March Home', 'march', 'Bb', 'maj', 104, [0, 3, 4, 0, 0, 5, 4, 0], 1195],

    ['defeat', 'The March Ends', 'dirge', 'D', 'aeol', 58, [0, 5, 3, 4, 0, 5, 4, 0], 1201],
    ['defeat', 'Carrion Wind', 'ambient', 'A', 'phry', 56, [0, 1, 0, 5, 0, 1, 6, 0], 1202],
    ['defeat', 'Lament for the Company', 'ballad', 'E', 'aeol', 60, [0, 3, 5, 4, 0, 3, 4, 0], 1203, { m: 6, L: 'cello', C: 'flute', shape: 'fall' }],
    ['defeat', 'Requiem', 'hymn', 'C', 'aeol', 56, [0, [5, 3], [6, 0], 4, 0, [3, 5], 4, 0], 1204, { p: 'aah', shape: 'fall' }],
    ['defeat', 'Last Light', 'mbox', 'G', 'aeol', 60, [0, 5, 3, 4, 0, 5, 4, 0], 1205, { wob: 10 }],

    // the fresh tracks kept on music.html (2026-12-17), each with the level (g) and the opening raised (lift) measured there
    ['gloomweald', 'Web of Hours', 'clock', 'E', 'phry', 100, [0, 1, 0, 6, 0, 1, 5, 0], 2021, { a: 'harp', L: 'celesta', B: 'glass', C: 'pizz', g: 1.183, lift: [6.5] }],
    ['mire', 'Frogsong', 'odd', 'G', 'mixo', 160, [0, 6, 0, 3, 0, 6, 4, 0], 2034, { m: 9, a: 'marimba', L: 'kalimba', C: 'ocarina', g: 0.998, lift: [4.5] }],
    ['barrow', 'Mound-Mist', 'ambient', 'Eb', 'aeol', 60, [0, 0, 5, 5, 3, 3, 4, 0], 2045, { r: 'lowchoir', B: 'bell', L: 'whistle', g: 0.639, lift: [8, 8] }],
    ['frostpeak', 'Rime', 'hymn', 'G', 'dor', 60, [0, 6, [3, 0], 4, 0, 6, [3, 4], 0], 2055, { p: 'strings', L: 'glass', C: 'cello', B: 'celesta', g: 0.802, lift: [9] }],
    ['ashen', 'The Furnace Breathes', 'heart', 'C', 'pdom', 70, [0, 1, 0, 1, 0, 6, 1, 0], 2063, { fast: 1, L: 'ney', B: 'kalimba', g: 0.767 }],
    ['blight', 'Seven Wrong Steps', 'trance', 'F#', 'locr', 130, [0, 1, 0, 4, 0, 1, 4, 0], 2073, { m: 7, L: 'glass', C: 'aah', g: 1.044, lift: [7] }],
    ['coast', 'Amber Tide', 'wayfarer', 'D', 'mixo', 108, [0, 6, 0, 4, 5, 6, 3, 0], 2082, { L: 'whistle', C: 'fiddle', a: 'harp', g: 0.561, lift: [3.5] }],
    ['sporewood', 'Mycelial Clock', 'clock', 'F', 'dor', 104, [0, 6, 0, 3, 2, 6, 4, 0], 2095, { a: 'marimba', L: 'ocarina', B: 'glass', C: 'kalimba', g: 0.823, lift: [9, 0.5] }],
    ['steppe', 'Red Grass Rising', 'hunt', 'A', 'dor', 132, [0, 6, 0, 3, 0, 6, 3, 0], 2101, { C: 'gurdy', Cko: 0, g: 1.021, lift: [4.5] }],
    ['ruins', 'Gears Under Moss', 'clock', 'D', 'dor', 112, [0, 6, 3, 0, 0, 6, 4, 0], 2112, { a: 'dulcimer', L: 'cello', B: 'bell', C: 'glass', g: 1.427, lift: [1] }],
    ['dunes', 'Salt Road', 'caravan', 'A', 'phry', 104, [0, 1, 6, 1, 0, 1, 5, 0], 2123, { L: 'reed', C: 'dulcimer', g: 0.523, lift: [9] }],
    ['peaks', 'Lightning Steps', 'taiko', 'D', 'phry', 120, [0, 0, 1, 1, 6, 6, 1, 0], 2133, { C: 'cello', g: 1.083, lift: [0.5] }],
    ['garden', 'Glamour-Spun', 'waltz', 'A', 'lyd', 140, [0, 2, 1, 4, 0, 2, 1, 0], 2145, { L: 'glass', p: 'aah', B: 'celesta', g: 1.429 }],
    ['lord', 'Last of the Line', 'steel', 'Bb', 'harm', 148, [0, 0, 5, 5, 3, 3, 4, 4], 2184, { L: 'strings', Lv: 0.085, C: 'cello', Civ: 0, Cko: -1, kit: 'timp', ap: 'ost', pvc: 'pow', po: -1, g: 1.748 }],
    // the champions' fight since 2026-12-18, in place of To Arms, for strings (its level an estimate, not yet measured)
    ['battle', 'The Line Holds', 'steel', 'Bb', 'harm', 120, [0, 0, 5, 5, 3, 3, 4, 4], 2179, { kit: 'timp', ap: 'ost', L: 'strings', Lo: -1, C: 'horn', Cm: 'guide', Cv: 0.03, p: 'tremstr', pv: 0.009, po: -1, g: 1.1 }],
    // the fight of the second cycle and on, in place of To Arms (the user's pick from the late fights, 2026-12-21; its level from a rough check)
    ['battle', 'Veterans\' Wrath', 'steel', 'Ab', 'phry', 146, [0, 0, 1, 1, 5, 5, 6, 6], 2309, { L: 'tremstr', Lo: -1, Lv: 0.085, C: 'cello', Civ: 0, Cko: 0, pvc: 'pow', po: -1, kit: 'three', g: 1.126 }],
  ];

  // ---------------- building the list ----------------
  // where each instrument sits best: its key note is put in the octave nearest this pitch
  const REG = { flute: 520, whistle: 700, ocarina: 450, ney: 330, reed: 330, fiddle: 400, gurdy: 330, voice: 250, choir: 240, aah: 240, crew: 220, lowchoir: 110, brass: 220, horn: 200,
    cello: 130, strings: 260, tremstr: 260, organ: 260, pad: 260, harp: 260, lute: 200, dulcimer: 330, pizz: 200, pluck: 330, bell: 520, glass: 600, celesta: 700, mbox: 900, kalimba: 420, marimba: 330,
    bass: 85, sub: 60, upright: 75, drone: 110 };
  const TRACKS = [], BYID = {}, ALL = {};
  const add = function (t) { TRACKS.push(t); BYID[t.id] = t; (ALL[t.scn] || (ALL[t.scn] = [])).push(t); };
  function finish(t) {
    t.np = t.cur || t.key === 'land' ? 4 : clamp(Math.round(75 / (8 * t.m * 30 / t.bpm)), 4, 8); t.len = (t.intro || 0) + 8 * t.np;
    t.sp = starts(t.gr); let h = 0; for (const s of t.sp) if (Math.abs(s - t.m / 2) <= Math.abs(h - t.m / 2)) h = s; t.half = h;
    t.parts.forEach(function (pt, i) {
      pt.id = i;
      if (pt.t === 'bass' && pt.pat) pt.pats = pt.pat.map(function (s) { return s.split(/\s+/); });
      if (pt.t === 'arp') pt.pa = typeof pt.pat === 'string' ? ARP[pt.pat] : pt.pat;
      if (pt.t === 'perc') {
        pt.ln = []; const seen = {};
        for (const k in pt.lines || {}) { const L = pt.lines[k]; pt.ln.push({ k: k, p: Array.isArray(L[0]) ? L[0] : [L[0]], v: L[1] }); seen[k] = 1; }
        if (pt.fill) { pt.fl = {}; for (const k in pt.fill) { pt.fl[k] = { p: pt.fill[k][0], v: pt.fill[k][1] }; if (!seen[k]) pt.ln.push({ k: k, p: null, v: pt.fill[k][1] }); } pt.fb = pt.fb || [7]; }
      }
    });
    return t;
  }
  // Each track's level, the first band's too, so that every track of a scenario is as loud as the others. Measured with
  // MusicCheck in music.html, each played once through: its loudness the mean of two weighings, as loudness meters weigh it
  // and as ears do at a quiet volume (deep notes counting for much less), brought to what the first band played on average
  // (the power mean): lands to its land tracks, the title screen to its title tracks, fights to its fights, lords to To Arms
  // with the lord's drums; nights 1.5 dB, a lord's fall 1 dB, stops 3 dB and defeat 4 dB under the lands. The title tune,
  // quietly (defeat_asnow: the chords of No Road Back, the title track kept, alone) as quiet as the first band's was after a
  // defeat, some 10 dB under the other defeat tracks
  const TRIM = {
    title: 1.46, title_11: 0.887, title_12: 1.84, title_13: 1.39, title_14: 0.639, title_1001: 1, title_1002: 0.678, title_1003: 0.86, title_1004: 0.668, title_1005: 0.54,
    greenwood: 0.695, greenwood_25: 1.41, greenwood_22: 1.76, greenwood_23: 0.949, greenwood_24: 0.645, greenwood_1011: 0.969, greenwood_1012: 0.672, greenwood_1013: 0.791, greenwood_1014: 0.52, greenwood_1015: 0.964,
    gloomweald: 0.653, gloomweald_31: 2.08, gloomweald_32: 0.999, gloomweald_33: 0.623, gloomweald_34: 0.737, gloomweald_1021: 1.84, gloomweald_1022: 0.629, gloomweald_1023: 0.877, gloomweald_1024: 0.539, gloomweald_1025: 0.985,
    mire: 0.836, mire_41: 0.933, mire_42: 1.52, mire_43: 0.724, mire_44: 1.57, mire_1031: 0.636, mire_1032: 0.577, mire_1033: 0.51, mire_1034: 0.856, mire_1035: 0.653,
    barrow: 1.04, barrow_51: 1.33, barrow_52: 1.5, barrow_53: 1.01, barrow_54: 1.51, barrow_1041: 0.838, barrow_1042: 0.976, barrow_1043: 0.732, barrow_1044: 0.886, barrow_1045: 0.505,
    frostpeak: 1.64, frostpeak_61: 0.62, frostpeak_62: 1.53, frostpeak_63: 1.51, frostpeak_64: 1.1, frostpeak_1051: 1.63, frostpeak_1052: 1.08, frostpeak_1053: 0.586, frostpeak_1054: 1.32, frostpeak_1055: 0.547,
    ashen: 1.45, ashen_71: 1.47, ashen_72: 0.728, ashen_73: 1.1, ashen_74: 2.11, ashen_1061: 1.25, ashen_1062: 0.569, ashen_1063: 1.46, ashen_1064: 0.637, ashen_1065: 0.875,
    blight: 1.57, blight_81: 1.58, blight_82: 0.982, blight_83: 0.623, blight_84: 1.65, blight_1071: 1.04, blight_1072: 0.814, blight_1073: 0.916, blight_1074: 0.587, blight_1075: 1.86,
    coast: 0.616, coast_101: 0.695, coast_102: 1.71, coast_103: 1.15, coast_1081: 1.12, coast_1082: 0.547, coast_1083: 0.894, coast_1084: 1.03, coast_1085: 0.607,
    sporewood: 1.71, sporewood_111: 0.922, sporewood_112: 1.49, sporewood_113: 0.642, sporewood_1091: 1.01, sporewood_1092: 1.58, sporewood_1093: 0.563, sporewood_1094: 0.913, sporewood_1095: 1.44,
    steppe: 1.78, steppe_121: 1.43, steppe_122: 0.656, steppe_123: 1.73, steppe_1101: 1.19, steppe_1102: 0.531, steppe_1103: 0.938, steppe_1104: 0.821, steppe_1105: 0.998,
    ruins: 1.84, ruins_131: 1.51, ruins_132: 1.98, ruins_133: 1.55, ruins_1111: 1.44, ruins_1112: 0.894, ruins_1113: 1.15, ruins_1114: 0.853, ruins_1115: 1.35,
    dunes: 0.664, dunes_141: 0.999, dunes_142: 1.88, dunes_143: 1.49, dunes_1121: 0.705, dunes_1122: 0.597, dunes_1123: 1.01, dunes_1124: 0.628, dunes_1125: 1.03,
    peaks: 1.32, peaks_151: 1.51, peaks_152: 0.683, peaks_153: 1.57, peaks_1131: 0.93, peaks_1132: 1.15, peaks_1133: 0.721, peaks_1134: 0.998, peaks_1135: 0.677,
    garden: 1.48, garden_161: 1.49, garden_162: 0.749, garden_163: 0.891, garden_1141: 1.24, garden_1142: 0.673, garden_1143: 1.32, garden_1144: 0.607, garden_1145: 0.932,
    night_1151: 0.547, night_1152: 0.5, night_1153: 0.924, night_1154: 1, night_1155: 0.435,
    stop_1161: 0.343, stop_1162: 0.421, stop_1163: 0.895, stop_1164: 1.11, stop_1165: 0.5,
    battle: 1.03, battle_91: 0.965, battle_92: 0.988, battle_93: 1.01, battle_94: 1.01, battle_1171: 0.971, battle_1172: 0.812, battle_1173: 1.1, battle_1174: 0.82, battle_1175: 0.86,
    battle_1211: 0.856, battle_1212: 0.566, battle_1213: 1.07, battle_1214: 0.763, battle_1215: 1.12, battle_1216: 0.939, battle_1217: 1.04, battle_1218: 0.866, battle_1219: 0.55, battle_1220: 1.24,
    battle_1221: 0.96, battle_1223: 1.252, battle_1224: 1.404, battle_1226: 1.223, battle_1227: 1.266, battle_1228: 1.237, battle_1229: 1.388,
    battle_1230: 1.266,
    lord_asnow: 1, lord_1181: 1.42, lord_1182: 1.15, lord_1183: 1.84, lord_1184: 1.72, lord_1185: 1.35,
    victory_1191: 0.979, victory_1192: 0.817, victory_1193: 0.571, victory_1194: 0.786, victory_1195: 0.652,
    defeat_1201: 0.602, defeat_1202: 0.322, defeat_1203: 0.558, defeat_1204: 0.422, defeat_1205: 1.24, defeat_asnow: 2.28 };
  // a quiet opening raised (dB: the introduction, then each time round; see lifted() below) to 5 dB under the rest of its
  // track, by 9 dB at most, so that a track does not begin all but unheard under the game (measured as TRIM is)
  const LIFT = {
    title_1001: [9, 2], title_1002: [9], title_1003: [9], title_1004: [6.5], title_1005: [9, 9],
    greenwood_1011: [4.5], greenwood_1012: [4], greenwood_1013: [9], greenwood_1014: [9],
    gloomweald_1021: [3.5], gloomweald_1022: [8, 1.5], gloomweald_1023: [9], gloomweald_1024: [8.5], gloomweald_1025: [9, 1.5],
    mire_1031: [9, 9], mire_1033: [8.5, 2], mire_1034: [2.5], mire_1035: [9, 1.5],
    barrow_1041: [2.5], barrow_1042: [2, 0.5], barrow_1043: [6.5], barrow_1044: [9, 9], barrow_1045: [9],
    frostpeak_1051: [1.5], frostpeak_1052: [7.5], frostpeak_1053: [6], frostpeak_1054: [4], frostpeak_1055: [9],
    ashen_1061: [2.5], ashen_1062: [3], ashen_1064: [8.5, 1.5], ashen_1065: [2],
    blight_1071: [4.5], blight_1072: [9], blight_1073: [3], blight_1075: [3],
    coast_1081: [9], coast_1082: [9], coast_1084: [2], coast_1085: [9, 9],
    sporewood_1091: [9, 9], sporewood_1092: [5.5], sporewood_1093: [8], sporewood_1095: [4.5],
    steppe_1102: [9], steppe_1104: [5.5], steppe_1105: [9],
    ruins_1111: [7.5], ruins_1112: [7.5], ruins_1113: [9, 9], ruins_1114: [9], ruins_1115: [2],
    dunes_1121: [7.5], dunes_1122: [9], dunes_1123: [1, 1], dunes_1124: [5], dunes_1125: [9, 9],
    peaks_1131: [9, 2], peaks_1133: [9, 9], peaks_1134: [3], peaks_1135: [9],
    garden_1142: [9], garden_1143: [5.5], garden_1144: [9], garden_1145: [9, 9],
    night_1151: [9], night_1153: [9, 8.5], night_1154: [9], night_1155: [9],
    stop_1161: [9], stop_1162: [9], stop_1163: [2.5], stop_1164: [2.5], stop_1165: [9],
    battle_1174: [8], battle_1175: [5], battle_1211: [3.5], battle_1212: [5.5], battle_1213: [3], battle_1214: [5.5], battle_1215: [2], battle_1216: [2.5],
    battle_1217: [1], battle_1219: [7.5], battle_1220: [0.5], battle_1230: [9],
    lord_1181: [9], lord_1182: [1.5],
    victory_1191: [3.5], victory_1192: [4.5], victory_1193: [7.5], victory_1194: [6.5], victory_1195: [9],
    defeat_1201: [3, 0.5], defeat_1202: [9, 9], defeat_1203: [9, 1], defeat_1204: [9], defeat_1205: [4] };
  const LV_TITLE = { p: 0.8, b: 0.35, L: 0.8, C: 0.8, d: 0 }, LV_LAND = { p: 0.5, b: 0.6, L: 0.8, C: 0.8, d: 1 };   // how the first band mixed itself
  function oldTune(id, name, scn, src, A2, B2, seed) {
    const s = ST.band(src);
    return finish({ id: id, name: name, scn: scn, cur: 1, label: s.label, root: src.root, scale: src.scale, bpm: src.bpm, prog: src.prog, m: 8, gr: GR[8], intro: 0, im: '', pm: s.pm, parts: s.parts,
      A: A2, B: B2, lv: scn === 'title' ? LV_TITLE : LV_LAND, seed: seed || 0, lead: src.lead, g: TRIM[id] || 1 });
  }
  for (const k in TUNES) { const t = TUNES[k]; add(oldTune(k, NAMES[k], k, t, bars(t.a), bars(t.b))); }
  RECIPES.forEach(function (r) {
    const m = composeOld(r[8], r[9], r[10], r[11]), src = { root: r[2], scale: r[3], bpm: r[4], lead: r[5], oct: r[6], pad: r[7], prog: r[8] };
    add(oldTune(r[0] + '_' + r[10], r[1], r[0], src, bars(m[0]), bars(m[1]), r[10]));
  });
  function oldFight(id, name, scn, f, A2, B2, lord) {
    const s = ST.fight({ kick: f.kick, ost: f.ost, lord: lord });
    return finish({ id: id, name: name, scn: scn, cur: 1, label: s.label, key: 'land', bpm: lord ? 150 : 140, prog: f.prog, m: 8, gr: GR[8], intro: 0, im: '', pm: s.pm, parts: s.parts, A: A2, B: B2, g: TRIM[id] || 1 });
  }
  add(oldFight('battle', 'To Arms', 'battle', FIGHT, bars(FIGHT.a), bars(FIGHT.b)));
  FIGHTS.forEach(function (r) { const m = composeOld(r[1], 'stab', r[4], 0, true); add(oldFight('battle_' + r[4], r[0], 'battle', { prog: r[1], ost: r[2], kick: r[3] }, bars(m[0]), bars(m[1]))); });
  // what the scenarios that had no music of their own play now, so that keeping it is one of the choices
  add(oldFight('lord_asnow', 'To Arms, with the lord\'s drums', 'lord', FIGHT, bars(FIGHT.a), bars(FIGHT.b), true));
  const SOFT = { b: 0.5, L: 0.5, C: 0.5, d: 0, x: 0 };
  add({ id: 'stop_asnow', name: 'The land\'s tune, softer', scn: 'stop', cur: 1, follow: 'land', mix: SOFT, tempo: 0.9, note: 'The land\'s own track, quieter and without drums, as at stops now' });
  add({ id: 'night_asnow', name: 'The land\'s tune', scn: 'night', cur: 1, follow: 'land', note: 'The land\'s own track, as on night roads now' });
  add({ id: 'victory_asnow', name: 'The land\'s tune, softer', scn: 'victory', cur: 1, follow: 'land', mix: SOFT, tempo: 0.9, note: 'The land\'s own track, softer, as at the sanctuary after a lord now' });
  // (alone: only the parts in its mix play, from the first bar to the last)
  add({ id: 'defeat_asnow', name: 'The title tune, quietly', scn: 'defeat', cur: 1, follow: 'title', mix: { p: 0.45 }, alone: 1, tempo: 0.8, g: TRIM.defeat_asnow, note: 'The title screen\'s track, its chords alone and slower, as after a defeat now' });
  // and the new ones, each brought to its scenario's loudness (TRIM, above), a quiet opening raised (LIFT)
  // (a recipe's g and lift, among its other choices, do as TRIM and LIFT do: measured on music.html for the fresh tracks,
  // those tried out there and those kept from them)
  function build(r) {
    const o = r[8] || {}, s = ST[r[2]](o), root = typeof r[3] === 'number' ? r[3] : KEY[r[3]], id = r[0] + '_' + r[7];
    const t = { id: id, name: r[1], scn: r[0], label: s.label, root: root, scale: r[4], bpm: r[5], prog: r[6], seed: r[7],
      m: s.m, gr: s.gr, sw: o.sw || 0, intro: o.intro !== undefined ? o.intro : (s.intro || 0), im: s.im || '', pm: o.pm || s.pm, parts: s.parts, g: (o.g || 1) * (TRIM[id] || 1),
      lift: o.lift || LIFT[id] || null };
    const tu = o.tune ? [bars(o.tune.a), bars(o.tune.b)] : writeTune({ prog: t.prog, m: t.m, gr: t.gr, seed: o.ts || t.seed, dens: o.dens || s.dens || 'm', dens2: o.dens2 || s.dens2, lo: s.lo !== undefined ? s.lo : -3, hi: s.hi || 9, free: s.free || 0,
      pent: o.pent ? PENT(t.scale) : null, leap: o.leap !== undefined ? o.leap : LEAP[r[2]] || 0, shape: o.shape || SHAPE[r[2]] });
    t.A = tu[0]; t.B = tu[1];
    return finish(t);
  }
  NEW.forEach(function (r) { add(build(r)); });
  // the scenarios, in the order music.html lists them
  const LANDS = ['greenwood', 'gloomweald', 'mire', 'barrow', 'frostpeak', 'ashen', 'blight', 'coast', 'sporewood', 'steppe', 'ruins', 'dunes', 'peaks', 'garden'];
  const SCENES = [{ id: 'title', name: 'Title screen', note: 'the title screen and choosing a company' }]
    .concat(LANDS.map(function (l, i) { return { id: l, name: NAMES[l], note: 'land ' + (i + 1) + ', on the march', land: 1 }; }))
    .concat([{ id: 'night', name: 'Night roads', note: 'marching on each land\'s night road' }, { id: 'stop', name: 'Stops', note: 'at any stop' },
      { id: 'battle', name: 'Fights', note: 'a fight on the road; once a champion is in it, To Arms, for strings' }, { id: 'lord', name: 'Lord fights', note: 'a land\'s lord' },
      { id: 'victory', name: 'A lord falls', note: 'from a lord\'s fall to the next road, the sanctuary too' }, { id: 'defeat', name: 'Defeat', note: 'when the march ends' }]);
  const ISLAND = {}; LANDS.forEach(function (l) { ISLAND[l] = 1; });

  // ---------------- which tracks the game plays ----------------
  // the game's own picks, chosen on music.html. A browser can play its own instead (ticked there, saved under
  // noroadback_music); a scenario with nothing picked plays all of its tracks
  const CHOSEN = ['title_1001', 'greenwood_22', 'greenwood_1013', 'greenwood_2014', 'gloomweald_31', 'gloomweald_1022', 'gloomweald_2021',
    'mire_42', 'mire_1035', 'mire_2034', 'barrow_54', 'barrow_1044', 'barrow_2045', 'frostpeak_1052', 'frostpeak_1054', 'frostpeak_2055',
    'ashen_1062', 'ashen_1064', 'ashen_2063', 'blight_1071', 'blight_1074', 'blight_2073', 'coast_102', 'coast_1085', 'coast_2082',
    'sporewood', 'sporewood_1093', 'sporewood_2095', 'steppe', 'steppe_1103', 'steppe_2101', 'ruins_1111', 'ruins_1113', 'ruins_2112',
    'dunes_142', 'dunes_1124', 'dunes_2123', 'peaks_1131', 'peaks_1134', 'peaks_2133', 'garden_1145', 'garden_2145',
    'night_1152', 'night_1153', 'stop_asnow', 'battle', 'battle_2179', 'lord_1185', 'lord_2184', 'victory_1194', 'defeat_asnow'];
  const PICKS = 'noroadback_music', same = function (a, b) { return a.every(function (id) { return b.indexOf(id) >= 0; }) && b.every(function (id) { return a.indexOf(id) >= 0; }); };
  // this browser's own picks, or null. Picks saved before the game had its own, or the same as the game's, are let go,
  // so that later changes to the game's picks come through
  const readPicks = function () {
    let v = null; try { v = JSON.parse(localStorage.getItem(PICKS) || 'null'); } catch (e) { /* none */ }
    if (v && Array.isArray(v.ids)) { const ids = v.ids.filter(function (id) { return BYID[id]; }); if (!same(ids, CHOSEN)) return ids; }
    if (v) try { localStorage.removeItem(PICKS); } catch (e) { /* ignore */ }
    return null;
  };
  const usePicks = function () { const o = readPicks(); A.picks = o || CHOSEN.slice(); A.ownPicks = !!o; };
  usePicks();
  if (root.addEventListener) root.addEventListener('storage', function (e) { if (e.key === PICKS) usePicks(); });
  // A fight with a champion in it (champ) plays the champions' fight, CHAMP_FIGHT, while it is picked, and any other fight
  // the other fights picked: To Arms for a fight, The Line Holds once a champion is in it (the user's choice, 2026-12-18; To Arms, for strings before)
  // From the second cycle of lands on (late), a fight without a champion plays Veterans' Wrath, LATE_FIGHT (user, 2026-12-21)
  const CHAMP_FIGHT = 'battle_2179', LATE_FIGHT = 'battle_2309';
  function pool(scn, champ, late) {
    const all = ALL[scn] || ALL.title, p = all.filter(function (t) { return A.picks.indexOf(t.id) >= 0; }), q = p.length ? p : all;
    if (scn !== 'battle') return q;
    if (late && !champ && BYID[LATE_FIGHT]) return [BYID[LATE_FIGHT]];
    const c = q.filter(function (t) { return t.id === CHAMP_FIGHT; }), o = q.filter(function (t) { return t.id !== CHAMP_FIGHT && t.id !== LATE_FIGHT; });
    return champ ? (c.length ? c : q) : (o.length ? o : q);
  }
  // a land's next tune: one not yet heard there, and once all have been, the one heard longest ago, so that none comes
  // round again until the others have had their turn (at a long stop the first came back after one other; user, 2026-12-19)
  function landTrack(M, land, not) {
    const p = pool(land), h = M.hist[land] || (M.hist[land] = []);      // h: the tunes heard, the latest last
    const heard = function (t) { const i = h.indexOf(t.id); if (i >= 0) h.splice(i, 1); h.push(t.id); };
    if (not && h.indexOf(not.id) < 0) heard(not);
    const unheard = p.filter(function (t) { return t !== not && h.indexOf(t.id) < 0; });
    let t = unheard.length ? unheard[Math.floor(Math.random() * unheard.length)] : null;
    if (!t) for (const id of h) { t = p.find(function (x) { return x.id === id && x !== not; }); if (t) break; }
    if (!t) t = p[0];
    if (t) heard(t);
    return t;
  }
  function pickTrack(scn, not, champ, late) { const p = pool(scn, champ, late); if (p.length < 2) return p[0]; let t; do { t = p[Math.floor(Math.random() * p.length)]; } while (t === not); return t; }

  // ---------------- the band itself ----------------
  // two decks, so one track can fade while the next begins; each has a channel per kind of part, placed left or right and
  // sent in its own measure to a hall shared by both
  const CHAN = { lead: [0, 0.22], ctr: [0.28, 0.32], pad: [0, 0.4], arp: [-0.28, 0.3], bass: [0, 0.05], drone: [0, 0.25], perc: [0.06, 0.12], bell: [-0.15, 0.45] };
  const TCH = { lead: 'lead', ctr: 'ctr', pad: 'pad', arp: 'arp', bass: 'bass', drone: 'drone', perc: 'perc', acc: 'perc', bell: 'bell', chime: 'bell' };
  function hall(c) {
    const len = Math.floor(c.sampleRate * 2.6), b = c.createBuffer(2, len, c.sampleRate), pre = c.sampleRate * 0.012;
    for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); let lp = 0; for (let i = 0; i < len; i++) { const k = i / len; lp += (0.55 - 0.45 * k) * ((Math.random() * 2 - 1) - lp); d[i] = lp * Math.pow(1 - k, 2.2) * (i < pre ? i / pre : 1); } }
    const cv = c.createConvolver(); cv.buffer = b; return cv;
  }
  function band(A, c) {
    const M = { c: c, decks: [], cur: null, want: '', saved: {}, hist: {}, land: null, biome: 'greenwood' };
    M.rev = hall(c); const rg = c.createGain(); rg.gain.value = 0.55; M.rev.connect(rg); rg.connect(A.bus.music);
    for (let i = 0; i < 2; i++) {
      const d = { dry: c.createGain(), wet: c.createGain(), ch: {} };
      d.dry.gain.value = 0; d.wet.gain.value = 0; d.dry.connect(A.bus.music); d.wet.connect(M.rev);
      for (const k in CHAN) {
        const g = c.createGain(); let tail = g;
        if (c.createStereoPanner && CHAN[k][0]) { const p = c.createStereoPanner(); p.pan.value = CHAN[k][0]; g.connect(p); tail = p; }
        tail.connect(d.dry); const s = c.createGain(); s.gain.value = CHAN[k][1]; tail.connect(s); s.connect(d.wet); d.ch[k] = g;
      }
      M.decks.push(d);
    }
    return M;
  }
  const fade = function (d, to, at, tau) { for (const p of [d.dry.gain, d.wet.gain]) p.setTargetAtTime(to, at, tau); };
  const oct = function (reg, root) { return Math.round(Math.log2(reg / root)); };
  // a player: one track on one deck, and where it has got to
  function start(M, t, scn, deck, at, o, now) {
    let src = t, tr = t;
    if (t.follow) {    // a choice that plays another track (as the first band did): the land's own, or the title screen's
      src = t;
      if (t.follow === 'land') {
        const sv = M.saved[M.biome], land = ISLAND[M.biome] ? M.biome : 'greenwood';
        // the land's tune played through here (at a stop, say): the land's next, from its start, as the march goes on to
        // its next. (It went back to where the march had left the last one, so a stop made near a tune's end played its
        // last few bars over and over; seen 2026-12-17 with Spinner's Round.)
        const past = o.after || (sv && !o.held && sv.bar >= sv.tr.len ? sv.tr : null);      // (or the march had just reached its end)
        if (past) { tr = landTrack(M, land, past); delete M.saved[M.biome]; o.bar = 0; M.land = tr; }
        else {
          tr = sv ? sv.tr : M.land && M.land.scn === M.biome ? M.land : landTrack(M, land);
          if (sv && !o.held) o.bar = sv.bar;      // where the land's tune is now, not where this scene last left off with it
        }
      }
      else { const sv = M.saved.title; tr = sv ? sv.tr : pickTrack('title'); }
    }
    const key = tr.key === 'land' ? (M.land || BYID[M.biome] || BYID.greenwood) : tr;
    const P = { src: src, tr: tr, scn: scn, deck: deck, t: at, bar: o.bar || 0, step: 0, held: !!o.held, fresh: true, dim: 1, mix: src.mix || null, alone: src.alone ? Object.keys(src.mix).join('') : '',
      root: key.root, sc: SCALE[key.scale] || SCALE.aeol, vc: {}, vk: {}, gv: {}, o: {}, ko: {} };
    P.bpm = tr.bpm * (src.tempo || 1);         // a fight in the land's key keeps its own steady tempo, whatever the land's tune
    P.sd = 30 / P.bpm;
    if (P.bar >= tr.len) P.bar = tr.intro || 0;
    let lead = null; for (const pt of tr.parts) if (pt.t === 'lead') { lead = pt; break; }
    P.oL = lead ? (lead.o !== undefined ? lead.o : oct(REG[lead.i] || 400, P.root) + (lead.oo || 0)) : oct(400, P.root);
    for (const pt of tr.parts) {
      let reg = REG[pt.i] || 260; if (pt.t === 'bass') reg = 95; else if (pt.t === 'drone') reg = Math.min(reg, 130);
      P.o[pt.id] = pt.o !== undefined ? pt.o : oct(reg, P.root) + (pt.oo || 0);
      if (pt.t === 'ctr') P.ko[pt.id] = pt.ko !== undefined ? pt.ko : lead ? Math.round(Math.log2((REG[pt.i] || 400) / (REG[lead.i] || 400))) : 0;
    }
    for (const p of [deck.dry.gain, deck.wet.gain]) { p.cancelScheduledValues(now); p.setTargetAtTime(0, now, 0.02); p.setTargetAtTime(1, Math.max(now, at - 0.02), 0.04); }
    return P;
  }
  // where a track had got to when something broke in, so it can pick up there
  function park(M, P, now) {
    if (P.held || P.done) return;
    const at = { src: P.src, tr: P.tr, bar: P.step ? P.bar + 1 : P.bar, left: now };
    M.saved[P.scn] = at;
    if (P.src.follow === 'land') M.saved[M.biome] = { src: P.tr, tr: P.tr, bar: at.bar, left: now };
  }

  // ---------------- playing a step: each part's notes on one eighth ----------------
  const X = {}, ZERO = [0], CT3 = [0, 2, 4];
  const hum = function () { return (Math.random() - 0.5) * 0.01; }, vel = function () { return 0.92 + Math.random() * 0.16; };
  const wob = function (pt) { return pt.wob ? Math.pow(2, (Math.random() * 2 - 1) * pt.wob / 1200) : 1; };
  const low = function (c) { return c > 3 ? c - 7 : c; }, lowB = function (c) { return c > 4 ? c - 7 : c; };
  const nearest = function (list, to) { let b = list[0]; for (let i = 1; i < list.length; i++) if (Math.abs(list[i] - to) < Math.abs(b - to)) b = list[i]; return b; };
  function freq(P, d, o, acc) { const n = ((d % 7) + 7) % 7; return P.root * Math.pow(2, (P.sc[n] + 12 * (Math.floor(d / 7) + o) + (acc || 0)) / 12); }
  const chordAt = function (prog, pb, s, m) { const e = prog[pb]; return Array.isArray(e) ? e[s < m / 2 ? 0 : 1] : e; };
  const rowOf = function (tr, pb) { return pb < 4 ? tr.A[pb] : tr.B[pb - 4]; };
  function nextNote(tr, pb, s) {
    for (let k = 0; k < 2; k++) { const row = rowOf(tr, (pb + k) % 8); for (let p = k ? 0 : s; p < row.length; p++) if (isNote(row[p])) return parse(row[p]).d; }
    return null;
  }
  const VC = { tri: [0, 2, 4], sus2: [0, 1, 4], sus4: [0, 3, 4], add9: [0, 2, 4, 8], sev: [0, 2, 4, 6], pow: [0, 4, 7], open: [0, 4, 9] };
  // a chord voiced as close as it can be to the last one, so the parts move by small steps
  function voice(prev, ch, kind) {
    const sh = VC[kind] || VC.tri;
    if (kind === 'pow' || kind === 'open') { const b = prev ? nearest([ch, ch - 7], prev[0]) : low(ch); return sh.map(function (k) { return b + k; }); }
    const n = sh.length, base = sh.map(function (k) { return ch + k; });
    let best = null, bc = 1e9;
    for (let inv = 0; inv < n; inv++) for (let oc = -2; oc <= 1; oc++) {
      const v = base.map(function (d, i) { return d + (i < inv ? 7 : 0) + 7 * oc; }).sort(function (a, b) { return a - b; });
      if (v[0] < -3 || v[n - 1] > 10) continue;
      let cost = 0; if (prev && prev.length === n) for (let i = 0; i < n; i++) cost += Math.abs(v[i] - prev[i]); else cost = Math.abs(v[0] - 1) * 2;
      if (cost < bc) { bc = cost; best = v; }
    }
    return best || base;
  }
  const PL = {
    pad: function (A, P, pt, x) {
      if (pt.every && x.pb % pt.every !== (pt.off || 0)) return;
      if (pt.bars && pt.bars.indexOf(x.pb) < 0) return;
      const all = pt.on === 'all', on = all ? null : pt.on || ZERO;
      if (!all && on.indexOf(x.step) < 0) return;
      let vc;
      if (pt.deg) vc = pt.deg.map(function (k) { return x.ch + k; });
      else if (pt.vc === 'root') vc = [x.ch, x.ch + 2, x.ch + 4];
      else { if (P.vk[pt.id] !== x.ch || !P.vc[pt.id]) { P.vc[pt.id] = voice(P.vc[pt.id], x.ch, pt.vc); P.vk[pt.id] = x.ch; } vc = P.vc[pt.id]; }
      const rate = pt.rate || 1;
      let len = pt.len; if (!len) { if (all) len = 1 / rate; else { let n = x.m; for (const s of on) if (s > x.step && s < n) n = s; len = n - x.step; } }
      const o = P.o[pt.id];
      for (let r = 0; r < rate; r++) for (let i = 0; i < vc.length; i++) A.note(pt.i, freq(P, vc[i], o), r * x.sd / rate + hum(), len * x.sd * (pt.leg || 1), pt.v * x.lv * (pt.vs ? pt.vs[i] : 1) * vel());
    },
    arp: function (A, P, pt, x) {
      if (pt.bars && pt.bars.indexOf(x.pb) < 0) return;
      const pat = pt.pa, rate = pt.rate || 1, c0 = low(x.ch), o = P.o[pt.id];
      for (let r = 0; r < rate; r++) {
        const i = pat[(x.step * rate + r) % pat.length]; if (i < 0) continue;
        const d = c0 + CT3[i % 3] + 7 * Math.floor(i / 3);
        A.note(pt.i, freq(P, d, o) * wob(pt), r * x.sd / rate + hum(), (pt.len || 1) * x.sd, pt.v * x.lv * vel() * (x.strong && !r ? 1.12 : 1));
      }
    },
    bass: function (A, P, pt, x) {
      const o = P.o[pt.id];
      if (pt.mode === 'ost') { A.note(pt.i, freq(P, x.ch + pt.ost[x.step], o), 0, x.sd * (pt.leg || 0.9), pt.v * x.lv); return; }
      const pat = pt.pats[x.pb % pt.pats.length], tk = pat[x.step];
      if (!tk || tk === '.' || tk === '-') return;
      let len = 1; while (x.step + len < x.m && pat[x.step + len] === '-') len++;
      const r = pt.raw ? x.ch : lowB(x.ch);
      let d = r;
      if (tk === 'F') d = r + 4; else if (tk === 'O') d = r + 7; else if (tk === 'T') d = r + 2; else if (tk === 'L') d = r - 3; else if (tk === 'P') d = 0;
      else if (tk === 'A') { const n = lowB(x.nch); d = n === r ? r + 1 : n + (n > r ? -1 : 1); }
      A.note(pt.i, freq(P, d, o), hum(), len * x.sd * (pt.leg || 0.92), pt.v * x.lv * vel());
    },
    drone: function (A, P, pt, x) {
      if (x.step !== 0 || (x.pb % 4 !== 0 && !x.first)) return;
      const n = 4 - (x.pb % 4), o = P.o[pt.id];
      for (const d of pt.d) A.note(pt.i, freq(P, d, o), 0, n * x.m * x.sd + 0.3, pt.v * x.lv);
    },
    lead: function (A, P, pt, x) {
      if (pt.bars && pt.bars.indexOf(x.pb) < 0) return;
      const row = rowOf(P.tr, x.pb), tk = row[x.step]; if (!isNote(tk)) return;
      let len = 1; while (x.step + len < x.m && row[x.step + len] === '-') len++;
      const vr = pt.vars ? pt.vars[x.pk] : null, inst = (pt.vi && pt.vi[x.pk]) || pt.i, n = parse(tk);
      const d = n.d + (vr === '+' ? 7 : vr === '-' ? -7 : 0), o = P.oL, v = pt.v * x.lv * (x.strong ? 1 : 0.86) * vel(), w = wob(pt);
      if (pt.orn && x.strong && len >= 2 && Math.random() < pt.orn) A.note(inst, freq(P, d + 1, o) * w, -0.055, 0.05, v * 0.5);
      if (vr === 'e' && len >= 3) {   // the held note gives way to a step toward the next one
        const nx = nextNote(P.tr, x.pb, x.step + len), dir = nx === null || nx >= d ? 1 : -1;
        A.note(inst, freq(P, d, o, n.x) * w, hum(), (len - 1) * x.sd * 0.92, v);
        A.note(inst, freq(P, d + dir, o) * w, (len - 1) * x.sd + hum(), x.sd * 0.85, v * 0.8);
        return;
      }
      A.note(inst, freq(P, d, o, n.x) * w, hum(), len * x.sd * (pt.leg || 0.92), v);
    },
    ctr: function (A, P, pt, x) {
      if (pt.bars && pt.bars.indexOf(x.pb) < 0) return;
      if (pt.mode === 'guide') {
        const at = pt.half ? [0, x.half] : ZERO; if (at.indexOf(x.step) < 0) return;
        const prev = P.gv[pt.id] !== undefined ? P.gv[pt.id] : 2, c = x.ch, th = [], all = [];
        for (let d = -3; d <= 9; d++) { const y = (((d - c) % 7) + 7) % 7; if (y === 2) th.push(d); if (y === 0 || y === 2 || y === 4) all.push(d); }
        let d = nearest(th, prev); if (Math.abs(d - prev) > 2) d = nearest(all, prev);
        const len = pt.half && !x.step ? x.half : x.m - x.step;
        A.note(pt.i, freq(P, d, P.o[pt.id]), hum(), len * x.sd * 0.96, pt.v * x.lv * vel());
        P.gv[pt.id] = d; return;
      }
      let pb = x.pb, s = x.step;
      if (pt.mode === 'echo') { if (x.pass <= 0 && pb === 0 && s < pt.dly) return; s -= pt.dly; while (s < 0) { s += x.m; pb = (pb + 7) % 8; } }
      if (pt.at && pt.at.indexOf(x.step) < 0) return;
      const row = rowOf(P.tr, pb), tk = row[s]; if (!isNote(tk)) return;
      let len = pt.len || 1; if (!pt.len) while (s + len < x.m && row[s + len] === '-') len++;
      const n = parse(tk);
      A.note(pt.i, freq(P, n.d + (pt.iv || 0), P.oL + P.ko[pt.id], n.x) * wob(pt), hum(), len * x.sd * (pt.len ? 1 : 0.92), pt.v * x.lv * vel());
    },
    bell: function (A, P, pt, x) {
      if (x.step !== (pt.at || 0) || x.pb % (pt.every || 1) !== (pt.off || 0)) return;
      A.note(pt.i, freq(P, low(x.ch) + 7, P.o[pt.id]), 0, (pt.len || 4) * x.sd, pt.v * x.lv);
    },
    chime: function (A, P, pt, x) {
      if (Math.random() >= pt.p) return;
      const d = low(x.ch) + CT3[Math.floor(Math.random() * 3)] + (Math.random() < 0.5 ? 7 : 0);
      A.note(pt.i, freq(P, d, P.o[pt.id]), Math.random() * x.sd * 0.4, x.sd * 3, pt.v * x.lv * (0.45 + Math.random() * 0.55));
    },
    perc: function (A, P, pt, x) {
      const fill = pt.fl && x.pass >= 0 && pt.fb.indexOf(x.pb) >= 0;
      for (const ln of pt.ln) {
        const f = fill && pt.fl[ln.k], pat = f ? f.p : ln.p ? ln.p[x.pb % ln.p.length] : null; if (!pat) continue;
        const res = Math.max(1, Math.round(pat.length / x.m)), v = (f ? f.v : ln.v) * x.lv;
        for (let r = 0; r < res; r++) {
          const ch = pat.charAt(x.step * res + r), at = r * x.sd / res;
          if (!ch || ch === '.') continue;
          if (ch === 'r') { for (let k = 0; k < 3; k++) A.hit(ln.k, at + k * x.sd / res / 3, v * 0.5 * vel()); continue; }
          A.hit(ln.k, at + hum() * 0.6, v * (ch === 'X' ? 1 : ch === 'x' ? 0.7 : ch === 'o' ? 0.4 : +ch / 9) * vel());
        }
      }
    },
    acc: function (A, P, pt, x) { if (x.pass > 0 && x.pb === 0 && x.step === 0) A.hit(pt.kind, 0, pt.v * x.lv); }
  };
  // A quiet opening, lifted: tr.lift is how many dB the introduction and the first times round are raised (every part
  // playing in each), so a track does not begin all but unheard. A part carried on from the section before eases down to
  // its new level over the first two bars, as the parts joining it come in.
  function lifted(tr, pass, inBar, s8, k) {
    const L = tr.lift, it = tr.intro ? 1 : 0, s = pass < 0 ? 0 : pass + it, now = L[s] || 0;
    if (s > 0 && inBar < 2) {
      const before = L[s - 1] || 0, p = s - 1 - it, mask = p < 0 ? tr.im : tr.pm[p < 4 ? p : 2 + (p % 2)];
      if (before > now && mask.indexOf(k) >= 0) return Math.pow(10, (before + (now - before) * (inBar + s8 / tr.m) / 2) / 20);
    }
    return now ? Math.pow(10, now / 20) : 1;
  }
  function step(A, M, P) {
    const tr = P.tr, m = tr.m, intro = tr.intro || 0;
    let pass = -1, pb;
    if (P.bar < intro) pb = 8 - intro + P.bar;
    else { const b = P.bar - intro; pass = Math.floor(b / 8); pb = b % 8; }
    if (pass >= tr.np) { if (P.held) { P.bar = intro; return step(A, M, P); } P.done = true; return; }
    const x = X; x.pb = pb; x.pass = pass; x.pk = pass < 4 ? pass : 2 + (pass % 2); x.step = P.step; x.m = m; x.sd = P.sd; x.half = tr.half; x.first = P.fresh; x.strong = tr.sp.indexOf(P.step) >= 0;
    x.ch = chordAt(tr.prog, pb, P.step, m); x.nch = chordAt(tr.prog, (pb + 1) % 8, 0, m);
    A.t0 = P.t + (tr.sw && P.step % 2 ? tr.sw * P.sd : 0) - M.c.currentTime;
    const mask = P.alone || (pass < 0 ? tr.im : tr.pm[x.pk]), g = (tr.g || 1) * (P.src !== tr && P.src.g || 1);   // a track's own level, and that of the choice that plays it
    for (const pt of tr.parts) {
      if (mask.indexOf(pt.k) < 0) continue;
      const lv = (tr.lv && tr.lv[pt.k] !== undefined ? tr.lv[pt.k] : 1) * (P.mix && P.mix[pt.k] !== undefined ? P.mix[pt.k] : 1) * g
        * (tr.lift && !P.alone ? lifted(tr, pass, pass < 0 ? P.bar : pb, P.step, pt.k) : 1);
      if (!(lv > 0)) continue;
      A.out = P.deck.ch[pt.ch || TCH[pt.t]]; x.lv = lv;
      PL[pt.t](A, P, pt, x);
    }
    A.t0 = 0; A.out = null; P.fresh = false;
    P.t += P.sd; P.step++; if (P.step >= m) { P.step = 0; P.bar++; }
  }

  // ---------------- what the game asks for ----------------
  // st: { mood: 'title' | 'march' | 'night' | 'stop' | 'battle' | 'lord' | 'victory' | 'over' | 'off', biome, paused, at, pace (tempo, 1 or less),
  //       champ (a champion is in this fight), track (one track held on repeat, as music.html asks), from (the bar to start it
  //       at), ahead (seconds to write ahead) }
  const WAR = { battle: 1, lord: 1 }, ENTRY = { defeat: 4, victory: 3.2 }, RESUME = { title: 1, night: 1, stop: 1 };
  const SCN = { title: 'title', night: 'night', stop: 'stop', battle: 'battle', lord: 'lord', victory: 'victory', over: 'defeat' };
  function stinger(A, M, P, at) {   // a fight breaks out: say so at once
    A.t0 = at - M.c.currentTime; A.out = A.bus.music;
    A.hit('timp', 0, 0.3); A.hit('snare', 0, 0.22); A.note('brass', P.root * 2, 0, 0.35, 0.09); A.note('brass', P.root * 3, 0, 0.35, 0.06);
    A.t0 = 0; A.out = null;
  }
  const nowOf = function (P) { if (!P) return null; const w = !!WAR[P.scn]; return { tune: P.tr.name, id: P.src.id, scn: P.scn, fight: w ? P.tr.name : null, fid: w ? P.src.id : null }; };
  A.music = function (dt, st) {
    const c = this.ctx; if (!c || !this.bus) return;
    let M = this.mus; if (!M || M.c !== c) M = this.mus = band(this, c);
    const now = c.currentTime + (st.at || 0), held = st.track && BYID[st.track] ? BYID[st.track] : null;
    const on = this.on && this.vols.music > 0 && this.vols.master > 0 && (held || (st.mood && st.mood !== 'off'));
    if (st.biome) M.biome = st.biome;
    if (!on) { if (M.cur) { park(M, M.cur, now); fade(M.cur.deck, 0, now, 0.4); M.cur = null; } M.want = ''; this.now = null; return; }
    const scn = held ? held.scn : st.mood === 'march' ? (ISLAND[st.biome] ? st.biome : 'greenwood') : SCN[st.mood] || 'title';
    const champ = !held && scn === 'battle' && !!st.champ;      // and a champion joining a fight brings in the champions' fight
    const late = !held && scn === 'battle' && !!st.late;      // the second cycle on: its own fight
    const want = held ? 'held:' + held.id + ':' + (st.from || 0) : scn + (champ ? '+champ' : '') + (late ? '+late' : '');
    if (M.want !== want || (M.cur && M.cur.done)) {
      const old = M.cur, war = !!WAR[scn], wasWar = !!(old && WAR[old.scn]), deck = M.decks[old && old.deck === M.decks[0] ? 1 : 0];
      let at = now + 0.08;
      if (old && old.done) at = Math.max(now + 0.05, old.t + 0.4);                 // played through: the next after a breath
      else if (old && held) { fade(old.deck, 0, now, 0.06); at = now + 0.15; }       // music.html: from one track to the next at once
      else if (old && war && old.scn === scn) { park(M, old, now); fade(old.deck, 0, now, 0.45); at = now + 0.25; }      // a champion joins the fight: its music over the last
      else if (old) { park(M, old, now); fade(old.deck, 0, now, war ? 0.1 : wasWar ? 0.5 : 0.8); at = now + (war ? 0.3 : wasWar ? 0.9 : 0.7); }
      if (!held && ENTRY[scn] && !(old && old.scn === scn)) at = now + ENTRY[scn];  // let the fanfare or the lament of the moment sound first
      let P;
      if (held) P = start(M, held, scn, deck, at, { held: true, bar: st.from || 0 }, now);
      else {
        const sv = M.saved[scn], fresh = old && old.done && old.scn === scn;
        if (sv && !fresh && (RESUME[scn] || ISLAND[scn]) && pool(scn).indexOf(sv.src) >= 0 && now - sv.left < 300 && sv.bar < sv.tr.len) P = start(M, sv.src, scn, deck, at, { bar: sv.bar }, now);
        else P = start(M, ISLAND[scn] ? landTrack(M, scn, fresh ? old.src : sv && sv.src) : pickTrack(scn, fresh ? old.src : sv && sv.src, champ, late), scn, deck, at, fresh && old.src.follow === 'land' ? { after: old.tr } : {}, now);
        P.champ = champ; P.late = late;
      }
      if (war && !wasWar && !held) stinger(this, M, P, now);
      if (ISLAND[scn]) M.land = P.tr;
      M.cur = P; M.want = want;
    }
    const P = M.cur;
    // the game at half speed: the band at half tempo, the same notes at the same pitch (from the next eighth on)
    const pace = st.pace > 0 && st.pace < 1 ? st.pace : 1;
    if (P.pace !== pace) { P.pace = pace; P.sd = 30 / (P.bpm * pace); }
    const dim = st.paused ? 0.45 : 1; if (P.dim !== dim) { P.dim = dim; fade(P.deck, dim, Math.max(now, P.t - 0.02), 0.3); }
    this.now = nowOf(P);
    if (st.paused) { if (P.t < now) P.t = now + 0.05; return; }
    if (P.t < now - 0.3) P.t = now + 0.05;                                         // the page was asleep: do not play the backlog
    const ahead = st.ahead || 0.22;                                                // how far ahead to write the notes (more in a hidden page)
    for (let n = 0; P.t < now + ahead && !P.done && n < 64; n++) step(this, M, P);
  };
  // the next (or the last) track of what is being played
  A.skip = function (dir) {
    const M = this.mus, P = M && M.cur; if (!P || P.held) return false;
    const p = pool(P.scn, P.champ, P.late); if (p.length < 2) return false;
    const t = p[(p.indexOf(P.src) + (dir < 0 ? -1 : 1) + p.length) % p.length], now = M.c.currentTime;
    fade(P.deck, 0, now, 0.12);
    M.cur = start(M, t, P.scn, M.decks[P.deck === M.decks[0] ? 1 : 0], now + 0.25, {}, now); M.cur.champ = P.champ; M.cur.late = P.late;
    if (ISLAND[P.scn]) M.land = M.cur.tr;
    this.now = nowOf(M.cur); return true;
  };
  // for music.html: the picks, and where the playing track has got to
  A.setPicks = function (ids) {
    ids = ids.filter(function (id) { return BYID[id]; }); this.picks = ids; this.ownPicks = !same(ids, CHOSEN);
    try { if (this.ownPicks) localStorage.setItem(PICKS, JSON.stringify({ ids: ids })); else localStorage.removeItem(PICKS); } catch (e) { /* ignore */ }
  };
  A.where = function () {
    const P = this.mus && this.mus.cur; if (!P) return null;
    const intro = P.tr.intro || 0, b = P.bar - intro;
    return { id: P.src.id, intro: b < 0, round: b < 0 ? 0 : Math.floor(b / 8) + 1, of: P.tr.np, bar: b < 0 ? b + intro + 1 : (b % 8) + 1 };
  };
  const INAME = { flute: 'flute', reed: 'shawm', brass: 'brass', voice: 'voice', pluck: 'plucked strings', bass: 'bass', pad: 'pad', choir: 'choir', bell: 'bells', glass: 'glass bells', fiddle: 'fiddle', cello: 'cello',
    strings: 'strings', tremstr: 'trembling strings', pizz: 'pizzicato', harp: 'harp', lute: 'lute', dulcimer: 'dulcimer', horn: 'horns', whistle: 'whistle', ocarina: 'ocarina', ney: 'reed flute', gurdy: 'hurdy-gurdy',
    organ: 'organ', aah: 'choir', crew: 'voices', lowchoir: 'low choir', celesta: 'celesta', mbox: 'music box', marimba: 'marimba', kalimba: 'thumb piano', drone: 'drone', sub: 'low bass', upright: 'bass' };
  const DNAME = { kick: 'drum', tom: 'drum', timp: 'kettle drums', snare: 'snare', hat: 'cymbals', shaker: 'shaker', frame: 'frame drum', edge: 'frame drum', taiko: 'war drums', rim: 'rims', tamb: 'tambourine',
    dum: 'goblet drum', tek: 'goblet drum', clap: 'claps', block: 'woodblock', stomp: 'stamping', heart: 'heartbeat', anvil: 'anvils', gong: 'gong', cym: 'cymbal' };
  A.describe = function (t) {
    if (t.follow) return t.note;
    const ins = [], seen = {}, put = function (n) { if (n && !seen[n]) { seen[n] = 1; ins.push(n); } };
    const order = ['lead', 'ctr', 'arp', 'pad', 'drone', 'bass', 'bell', 'chime', 'perc', 'acc'];
    for (const ty of order) for (const pt of t.parts) if (pt.t === ty && !(t.lv && t.lv[pt.k] === 0)) {
      if (ty === 'perc') for (const ln of pt.ln) put(DNAME[ln.k]); else if (ty === 'acc') put(DNAME[pt.kind]); else { put(INAME[pt.i]); if (pt.vi) for (const k in pt.vi) put(INAME[pt.vi[k]]); }
    }
    const key = t.key === 'land' ? 'in the land\'s key' : keyName(t.root) + ' ' + MODE[t.scale];
    return [t.label, meter(t), key, t.bpm + ' bpm'].filter(Boolean).join(' · ') + ' · ' + ins.join(', ');
  };
  // music.html tries out tracks the game does not play (js/music_fresh.js, which the game never loads): built as the new
  // ones are, to be heard and measured there, and kept out of every scenario's list (TRIAL holds them, by scenario)
  const TRIAL = {};
  A.trial = function (list) {
    for (const r of list) { const t = build(r); if (BYID[t.id]) continue; t.trial = 1; TRACKS.push(t); BYID[t.id] = t; (TRIAL[t.scn] || (TRIAL[t.scn] = [])).push(t); }
    return TRIAL;
  };
  Object.assign(A, { TRACKS: TRACKS, BYID: BYID, ALL: ALL, TRIAL: TRIAL, SCENES: SCENES, LANDS: LANDS, CHOSEN: CHOSEN, pool: pool, pickTrack: pickTrack, SCALE: SCALE, now: null, mus: null });
})(typeof window !== 'undefined' ? window : globalThis);
