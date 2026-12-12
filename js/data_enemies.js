// NO ROAD BACK - enemy roster, bosses, champion affixes and biomes
(function (root) {
  'use strict';
  const G = root.G || (root.G = {});
  const T = G.UNITS;
  const E = G.ENEMIES = {};
  // global trim on rank-and-file enemies: the squad fights hordes, not equals (bosses are scaled separately)
  const FOE = G.FOE = { hp: 0.72, dmg: 0.76 };
  function def(id, o) { o.id = id; o.side = 1; o.r = G.sizeUp(o.r); E[id] = o; T[id] = o; return o; }

  // grp: composition class used by the wave builder -> line | swarm | ranged | support | heavy | flank
  // u: leg within the biome (0-4) from which the enemy can appear

  // ============ Biome 1: The Greenwood Road (bandits & beasts) ============
  def('thug', { name: 'Bandit Thug', grp: 'line', u: 0, hp: 46, dmg: 6, cd: 1.1, speed: 62, r: 10, mass: 1, shape: 'sword', color: '#8a5a3c', tags: ['bandit'] });
  def('bandit_archer', { name: 'Bandit Archer', grp: 'ranged', u: 0, hp: 32, dmg: 6, cd: 1.7, range: 230, speed: 56, r: 9.5, mass: 0.9, shape: 'bow', color: '#7a6a3c', proj: { kind: 'arrow', speed: 500 }, tags: ['bandit'] });
  def('wolf', { name: 'Wolf', grp: 'flank', u: 0, hp: 30, dmg: 5, cd: 0.8, speed: 112, r: 8.5, mass: 0.7, shape: 'beast', color: '#6e6e72', prefer: 'back', tags: ['beast'] });
  def('boar', { name: 'Wild Boar', grp: 'flank', u: 1, hp: 85, dmg: 10, cd: 1.3, speed: 72, r: 11.5, mass: 1.8, shape: 'beast', color: '#5a4030', tags: ['beast'],
    abil: { id: 'charge', cd: 7, speed: 330, dist: 260, mul: 2.0, knock: 220, min: 70, max: 300 } });
  def('poacher', { name: 'Poacher', grp: 'ranged', u: 1, hp: 42, dmg: 7, cd: 1.6, range: 200, speed: 58, r: 9.5, mass: 0.9, shape: 'bow', color: '#5f7a4a', proj: { kind: 'arrow', speed: 500 }, tags: ['bandit'],
    abil: { id: 'net', cd: 9, dur: 2.5, range: 230 } });
  def('brute', { name: 'Bandit Brute', grp: 'heavy', u: 2, hp: 160, dmg: 17, cd: 1.9, speed: 50, armor: 10, r: 14, mass: 2.6, shape: 'hammer', color: '#6a3c2a', cleave: 28, onHit: { knock: 140 }, tags: ['bandit'] });
  def('highwayman', { name: 'Highwayman', grp: 'flank', u: 2, hp: 115, dmg: 13, cd: 1.2, speed: 100, armor: 8, r: 13, mass: 2.4, shape: 'lance', color: '#4a3a5a', prefer: 'back', tags: ['bandit', 'cav'],
    abil: { id: 'charge', cd: 8, speed: 400, dist: 300, mul: 2.0, knock: 240, min: 90, max: 360 } });
  def('bandit_captain', { name: 'Bandit Captain', grp: 'support', u: 3, hp: 190, dmg: 14, cd: 1.2, speed: 58, armor: 20, r: 12, mass: 1.8, shape: 'banner', color: '#a03a2a', aura: { r: 150, dmg: 0.2, as: 0.1 }, tags: ['bandit'],
    abil: { id: 'warsong', cd: 12, r: 170, haste: 1.35, dur: 4 } });
  def('robber_baron', { name: 'Black Garrick, the Robber Baron', boss: true, bm: 1.1, hp: 1500, dmg: 30, cd: 1.3, speed: 84, armor: 25, r: 26, mass: 12, shape: 'lance', color: '#3a2a2a', cleave: 46, tags: ['bandit', 'cav', 'large'], immune: ['charm', 'fear'],
    enrage: { at: 0.4, as: 1.4 },
    abils: [{ id: 'charge', cd: 8, speed: 460, dist: 380, mul: 1.8, knock: 320, min: 100, max: 420 },
      { id: 'callhelp', cd: 15, types: ['thug', 'thug', 'bandit_archer', 'wolf', 'thug'], n: 5 },
      { id: 'slam', cd: 10, r: 95, mul: 1.3, knock: 280, stun: 0.4 }] });

  // ============ Biome 2: The Gloomweald (spiders & dark fey) ============
  def('spiderling', { name: 'Spiderling', grp: 'swarm', u: 0, hp: 18, dmg: 3, cd: 0.7, speed: 100, r: 6, mass: 0.4, shape: 'spider', color: '#3a3a3a', tags: ['beast', 'spider'] });
  def('venom_spider', { name: 'Venom Spider', grp: 'line', u: 0, hp: 78, dmg: 8, cd: 1.0, speed: 84, r: 11, mass: 1.2, shape: 'spider', color: '#4a6a2a', onHit: { poison: [4, 4], afflict: ['venom', 0.07] }, tags: ['beast', 'spider'] });
  def('thorn_sprite', { name: 'Thorn Sprite', grp: 'ranged', u: 0, hp: 36, dmg: 5, cd: 1.2, range: 210, speed: 70, r: 8, mass: 0.6, shape: 'staff', color: '#8aa04a', proj: { kind: 'thorn', speed: 480 }, tags: ['fey'],
    abil: { id: 'volley', cd: 7, n: 3 } });
  def('web_spinner', { name: 'Web Spinner', grp: 'ranged', u: 1, hp: 52, dmg: 7, cd: 1.8, range: 220, speed: 66, r: 10.5, mass: 1, shape: 'spider', color: '#b8b8c8', proj: { kind: 'web', speed: 420 }, onHit: { slow: [0.3, 1.5] }, tags: ['beast', 'spider'],
    abil: { id: 'webshot', cd: 8, aoe: 70, slow: [0.5, 4], root: 1.0, range: 260 } });
  def('wisp', { name: 'Will-o-Wisp', grp: 'ranged', u: 1, hp: 30, dmg: 9, cd: 1.5, range: 190, speed: 80, r: 7, mass: 0.4, flying: true, dtype: 'magic', shape: 'orb', color: '#9af0e0', proj: { kind: 'arcane', speed: 460 }, tags: ['fey', 'caster'] });
  def('shade', { name: 'Shade Stalker', grp: 'flank', u: 2, hp: 70, dmg: 14, cd: 0.9, speed: 96, r: 9.5, mass: 0.9, shape: 'dagger', color: '#2a2a4a', prefer: 'busy', tags: ['fey'],
    abil: { id: 'backstab', cd: 7, crit: 2.2, flank: 1.5 } });
  def('broodmother', { name: 'Broodmother', grp: 'heavy', u: 2, hp: 330, dmg: 16, cd: 1.5, speed: 46, armor: 10, r: 20, mass: 5, shape: 'spider', color: '#5a2a4a', tags: ['beast', 'spider', 'large'],
    abil: { id: 'summon', cd: 6, type: 'spiderling', n: 3, max: 9, life: 60 }, onDeath: { split: { type: 'spiderling', n: 5 } } });
  def('treant_e', { name: 'Gloom Treant', grp: 'heavy', u: 3, hp: 420, dmg: 22, cd: 2.2, speed: 36, armor: 30, r: 22, mass: 8, shape: 'tree', color: '#3a4a2a', cleave: 40, tags: ['fey', 'large'],
    abil: { id: 'roots', cd: 10, dmg: 10, aoe: 80, dur: 2.2, range: 220 } });
  def('weaver_queen', { name: 'Arachne, the Weaver Queen', boss: true, bm: 1.1, hp: 2400, dmg: 34, cd: 1.4, speed: 60, armor: 20, r: 30, mass: 14, shape: 'spider', color: '#6a1a5a', cleave: 44, onHit: { poison: [6, 4] }, tags: ['beast', 'spider', 'large'], immune: ['charm', 'fear', 'root'],
    enrage: { at: 0.4, as: 1.4 },
    abils: [{ id: 'webshot', cd: 7, aoe: 80, slow: [0.55, 4.5], root: 1.2, range: 420, n: 3 },
      { id: 'summon', cd: 9, type: 'spiderling', n: 6, max: 18, life: 60 },
      { id: 'nova', cd: 11, r: 135, dmg: 30, dtype: 'magic', poison: [8, 5], knock: 180 }] });

  // ============ Biome 3: The Sunken Mire (goblins, trolls, swamp things) ============
  def('goblin', { name: 'Goblin', grp: 'swarm', u: 0, hp: 34, dmg: 5, cd: 0.9, speed: 74, r: 8.5, mass: 0.7, shape: 'dagger', color: '#6a9a3a', tags: ['goblin'] });
  def('goblin_slinger', { name: 'Goblin Slinger', grp: 'ranged', u: 0, hp: 28, dmg: 5, cd: 1.3, range: 190, speed: 70, r: 8.5, mass: 0.7, shape: 'sling', color: '#8aa83a', proj: { kind: 'stone', speed: 460 }, tags: ['goblin'] });
  def('goblin_bomber', { name: 'Goblin Bomber', grp: 'flank', u: 1, hp: 30, dmg: 0, cd: 1, speed: 98, r: 8.5, mass: 0.7, shape: 'bomb', color: '#d86a2a', suicide: { r: 62, dmg: 34, knock: 210 }, cm: 1.6, tags: ['goblin'] });
  def('goblin_shaman', { name: 'Goblin Shaman', grp: 'support', u: 1, hp: 60, dmg: 6, cd: 1.5, range: 180, speed: 66, r: 9, mass: 0.8, dtype: 'magic', shape: 'staff', color: '#3aa88a', proj: { kind: 'orb', speed: 400 }, tags: ['goblin', 'caster'],
    abil: { id: 'heal', cd: 4, amt: 30, range: 210 } });
  def('boar_rider', { name: 'Boar Rider', grp: 'flank', u: 2, hp: 130, dmg: 14, cd: 1.2, speed: 96, armor: 8, r: 13, mass: 2.4, shape: 'lance', color: '#5a7a2a', tags: ['goblin', 'cav'],
    abil: { id: 'charge', cd: 7, speed: 400, dist: 300, mul: 2.0, knock: 240, min: 90, max: 360 } });
  def('giant_toad', { name: 'Giant Toad', grp: 'heavy', u: 2, hp: 200, dmg: 14, cd: 1.5, speed: 50, r: 16, mass: 3.5, shape: 'beast', color: '#4a8a5a', prefer: 'back', tags: ['beast'],
    abil: { id: 'tongue', cd: 8, range: 280, dmg: 12 } });
  def('bog_hag', { name: 'Bog Hag', grp: 'support', u: 3, hp: 110, dmg: 12, cd: 1.5, range: 220, speed: 54, r: 10, mass: 1, dtype: 'magic', shape: 'staff', color: '#5a4a7a', proj: { kind: 'shadow', speed: 420 }, tags: ['caster'],
    abil: { id: 'hex', cd: 7, dmg: 20, afflict: ['cursed', 0.5], range: 260 } });
  def('mire_lurker', { name: 'Mire Lurker', grp: 'line', u: 1, hp: 95, dmg: 13, cd: 1.2, speed: 68, armor: 10, r: 11.5, mass: 1.5, shape: 'claw', color: '#3a5a4a', onHit: { slow: [0.3, 1.5] }, tags: ['beast'] });
  def('bog_troll', { name: 'Bog Troll', grp: 'heavy', u: 3, hp: 520, dmg: 26, cd: 1.8, speed: 48, armor: 10, r: 20, mass: 6, shape: 'giant', color: '#4a6a4a', cleave: 34, regen: 0.025, onHit: { knock: 160 }, tags: ['troll', 'large'] });
  def('troll_king', { name: 'Gorbag, the Troll King', boss: true, bm: 0.66, hp: 3600, dmg: 46, cd: 1.7, speed: 56, armor: 20, r: 32, mass: 16, shape: 'giant', color: '#2a5a3a', cleave: 50, regen: 0.01, onHit: { knock: 220 }, tags: ['troll', 'large'], immune: ['charm', 'fear'],
    enrage: { at: 0.4, as: 1.4 },
    abils: [{ id: 'lobshot', cd: 6, dmg: 60, aoe: 72, range: 440, knock: 220 },
      { id: 'slam', cd: 9, r: 115, mul: 1.2, knock: 340, stun: 0.8 },
      { id: 'callhelp', cd: 14, types: ['goblin', 'goblin', 'goblin_slinger', 'goblin_bomber', 'goblin', 'goblin'], n: 7 }] });

  // ============ Biome 4: The Barrowlands (undead) ============
  def('skeleton', { name: 'Skeleton', grp: 'swarm', u: 0, hp: 42, dmg: 7, cd: 1.0, speed: 60, armor: 5, r: 9.5, mass: 0.9, shape: 'sword', color: '#d8d8c4', tags: ['undead'] });
  def('skeleton_archer', { name: 'Skeleton Archer', grp: 'ranged', u: 0, hp: 30, dmg: 7, cd: 1.6, range: 240, speed: 56, r: 9.5, mass: 0.8, shape: 'bow', color: '#c8c8a8', proj: { kind: 'arrow', speed: 520 }, tags: ['undead'] });
  def('zombie', { name: 'Rotting Dead', grp: 'line', u: 0, hp: 150, dmg: 11, cd: 1.5, speed: 38, r: 11, mass: 1.6, shape: 'claw', color: '#6a7a4a', onHit: { rot: 1.5 }, tags: ['undead'] });
  def('ghoul', { name: 'Ghoul', grp: 'flank', u: 1, hp: 90, dmg: 12, cd: 0.7, speed: 104, r: 10, mass: 1, shape: 'claw', color: '#8a8a9a', lifesteal: 0.4, prefer: 'weak', tags: ['undead'],
    abil: { id: 'dive', cd: 7, mul: 1.5, aoe: 40, stun: 0.3, range: 260, knock: 60 } });
  def('necromancer_e', { name: 'Necromancer', grp: 'support', u: 1, hp: 100, dmg: 10, cd: 1.5, range: 230, speed: 52, r: 10, mass: 1, dtype: 'magic', shape: 'staff', color: '#4a2a6a', proj: { kind: 'shadow', speed: 420 }, tags: ['caster'],
    abil: { id: 'summon', cd: 6, type: 'skeleton', n: 2, max: 8, life: 60 } });
  def('wraith', { name: 'Wraith', grp: 'flank', u: 2, hp: 110, dmg: 16, cd: 1.3, speed: 76, r: 10, mass: 0.6, flying: true, dtype: 'magic', dodge: 0.25, shape: 'ghost', color: '#a0c0d8', prefer: 'back', onHit: { afflict: ['drained', 0.1] }, tags: ['undead'] });
  def('banshee', { name: 'Banshee', grp: 'support', u: 2, hp: 120, dmg: 12, cd: 1.5, range: 200, speed: 70, r: 10, mass: 0.6, flying: true, dtype: 'magic', shape: 'ghost', color: '#d0d8f0', proj: { kind: 'shadow', speed: 440 }, tags: ['undead', 'caster'],
    abil: { id: 'scream', cd: 9, r: 135, fear: 2.0, silence: 3 } });
  def('death_knight', { name: 'Death Knight', grp: 'heavy', u: 3, hp: 480, dmg: 28, cd: 1.3, speed: 88, armor: 45, r: 15, mass: 4.5, shape: 'lance', color: '#2a2a3a', cleave: 26, tags: ['undead', 'cav'],
    abil: { id: 'charge', cd: 8, speed: 420, dist: 320, mul: 2.0, knock: 280, min: 90, max: 380 } });
  def('bone_colossus', { name: 'Bone Colossus', grp: 'heavy', u: 3, hp: 800, dmg: 40, cd: 2.2, speed: 40, armor: 30, r: 26, mass: 12, shape: 'giant', color: '#e8e8d0', cleave: 48, tags: ['undead', 'large'],
    abil: { id: 'slam', cd: 9, r: 100, mul: 1.0, knock: 260, stun: 0.6 }, onDeath: { split: { type: 'skeleton', n: 4 } } });
  def('barrow_king', { name: 'The Barrow King', boss: true, bm: 1.12, hp: 4600, dmg: 40, cd: 1.5, range: 300, speed: 50, armor: 25, r: 28, mass: 14, dtype: 'magic', shape: 'staff', color: '#5a3a8a', proj: { kind: 'shadow', speed: 480, r: 6 }, tags: ['undead', 'caster', 'large'], immune: ['charm', 'fear', 'silence'],
    enrage: { at: 0.4, as: 1.35 },
    abils: [{ id: 'summon', cd: 9, type: 'skeleton', n: 5, max: 16, life: 90 },
      { id: 'prison', cd: 12, n: 4, dur: 3 },
      { id: 'beam', cd: 8, dmg: 80, len: 520, width: 44, delay: 1.1 }] });

  // ============ Biome 5: Frostpeak Pass (orcs, ogres, ice beasts) ============
  def('orc', { name: 'Orc Raider', grp: 'line', u: 0, hp: 110, dmg: 13, cd: 1.1, speed: 62, armor: 12, r: 11, mass: 1.5, shape: 'axe', color: '#5a7a4a', tags: ['orc'] });
  def('orc_hunter', { name: 'Orc Hunter', grp: 'ranged', u: 0, hp: 80, dmg: 14, cd: 1.7, range: 250, speed: 58, armor: 5, r: 10.5, mass: 1.2, shape: 'spear', color: '#7a8a4a', proj: { kind: 'javelin', speed: 520 }, tags: ['orc'] });
  def('ice_wolf', { name: 'Ice Wolf', grp: 'flank', u: 0, hp: 70, dmg: 9, cd: 0.8, speed: 116, r: 9, mass: 0.8, shape: 'beast', color: '#c8e0f0', prefer: 'back', onHit: { slow: [0.35, 2], afflict: ['frostbite', 0.05] }, tags: ['beast'] });
  def('orc_berserker', { name: 'Orc Berserker', grp: 'line', u: 1, hp: 130, dmg: 16, cd: 1.0, speed: 72, r: 11, mass: 1.5, shape: 'axe', color: '#8a4a3a', cleave: 26, frenzy: 1.0, tags: ['orc'] });
  def('harpy', { name: 'Harpy', grp: 'flank', u: 1, hp: 70, dmg: 11, cd: 0.9, speed: 124, r: 9.5, mass: 0.7, flying: true, shape: 'wing', color: '#a08a9a', prefer: 'back', tags: ['beast'] });
  def('warg_rider', { name: 'Warg Rider', grp: 'flank', u: 2, hp: 180, dmg: 17, cd: 1.1, speed: 108, armor: 10, r: 13.5, mass: 2.6, shape: 'lance', color: '#4a5a3a', prefer: 'back', tags: ['orc', 'cav'],
    abil: { id: 'charge', cd: 7, speed: 420, dist: 320, mul: 2.0, knock: 260, min: 90, max: 380 } });
  def('orc_shaman', { name: 'Orc Shaman', grp: 'support', u: 2, hp: 110, dmg: 12, cd: 1.5, range: 220, speed: 56, r: 10.5, mass: 1.2, dtype: 'magic', shape: 'staff', color: '#3a8a6a', proj: { kind: 'spark', speed: 520 }, tags: ['orc', 'caster'],
    abil: { id: 'warsong', cd: 10, r: 160, haste: 1.4, might: 1.25, dur: 5 } });
  def('ogre', { name: 'Ogre', grp: 'heavy', u: 3, hp: 720, dmg: 42, cd: 2.0, speed: 48, armor: 15, r: 23, mass: 9, shape: 'giant', color: '#9a8a6a', cleave: 44, onHit: { knock: 260 }, tags: ['large'],
    abil: { id: 'slam', cd: 10, r: 95, mul: 1.0, knock: 300, stun: 0.7 } });
  def('frost_giant', { name: 'Frost Giant', grp: 'heavy', u: 4, hp: 1300, dmg: 60, cd: 2.4, range: 280, speed: 44, armor: 25, r: 30, mass: 14, shape: 'giant', color: '#a8d0e8', proj: { kind: 'boulder', speed: 280, lob: true, aoe: 62, knock: 220 }, onHit: { slow: [0.3, 2] }, tags: ['large'],
    abil: { id: 'slam', cd: 8, r: 100, mul: 0.8, knock: 320, stun: 0.6 } });
  def('frost_jarl', { name: 'Hrimgar, Jarl of the White Waste', boss: true, bm: 0.78, hp: 6200, dmg: 62, cd: 1.5, speed: 70, armor: 30, r: 32, mass: 16, shape: 'giant', color: '#d8f0ff', cleave: 52, onHit: { slow: [0.3, 2], knock: 160 }, tags: ['large'], immune: ['charm', 'fear'],
    enrage: { at: 0.4, as: 1.4 },
    abils: [{ id: 'dive', cd: 9, mul: 1.6, aoe: 105, stun: 1.0, range: 400, knock: 260 },
      { id: 'firerain', cd: 12, aoe: 150, dmg: 42, slow: [0.5, 4], range: 500, delay: 1.4, kind: 'blizzard' },
      { id: 'beam', cd: 8, dmg: 70, len: 480, width: 46, delay: 1.0, slow: [0.5, 3], kind: 'ice' }] });

  // ============ Biome 6: The Ashen Wastes (demons & cultists) ============
  def('cultist', { name: 'Cultist', grp: 'swarm', u: 0, hp: 80, dmg: 11, cd: 1.0, speed: 66, r: 10, mass: 1, shape: 'dagger', color: '#7a2a3a', tags: ['cultist'],
    onDeath: { buff: { r: 120, haste: 1.3, might: 1.2, dur: 4 } } });
  def('imp', { name: 'Imp', grp: 'ranged', u: 0, cm: 1.15, hp: 50, dmg: 10, cd: 1.3, range: 200, speed: 90, r: 8, mass: 0.5, flying: true, dtype: 'magic', shape: 'wing', color: '#e05a3a', proj: { kind: 'fire', speed: 480 }, onHit: { burn: [4, 3] }, tags: ['demon'] });
  def('hellhound', { name: 'Hellhound', grp: 'flank', u: 0, cm: 1.1, hp: 120, dmg: 13, cd: 0.75, speed: 118, r: 10, mass: 1.1, shape: 'beast', color: '#a82a1a', prefer: 'back', onHit: { burn: [5, 3], afflict: ['seared', 0.06] }, tags: ['demon', 'beast'] });
  def('flame_elemental', { name: 'Flame Elemental', grp: 'line', u: 1, cm: 1.3, hp: 190, dmg: 14, cd: 1.2, speed: 64, r: 12, mass: 1.6, dtype: 'magic', shape: 'orb', color: '#ff8a2a', immune: ['burn'], tags: ['demon'],
    abil: { id: 'nova', cd: 3.2, r: 60, dmg: 8, dtype: 'magic', burn: [4, 2], quiet: true }, onDeath: { explode: { r: 68, dmg: 30, dtype: 'magic', burn: [5, 3] } } });
  def('warlock', { name: 'Warlock', grp: 'support', u: 1, hp: 140, dmg: 15, cd: 1.5, range: 240, speed: 54, r: 10, mass: 1, dtype: 'magic', shape: 'staff', color: '#5a1a4a', proj: { kind: 'fire', speed: 460 }, tags: ['cultist', 'caster'],
    abil: { id: 'firerain', cd: 9, aoe: 90, dmg: 28, burn: [6, 3], range: 300, delay: 1.1 } });
  def('succubus', { name: 'Succubus', grp: 'support', u: 2, hp: 170, dmg: 14, cd: 1.4, range: 220, speed: 80, r: 10, mass: 0.9, flying: true, dtype: 'magic', shape: 'wing', color: '#e03a8a', proj: { kind: 'shadow', speed: 460 }, tags: ['demon', 'caster'],
    abil: { id: 'charm', cd: 12, dur: 4, range: 270 } });
  def('demon_brute', { name: 'Demon Brute', grp: 'heavy', u: 2, hp: 760, dmg: 44, cd: 1.7, speed: 56, armor: 30, r: 22, mass: 8, shape: 'giant', color: '#8a1a1a', cleave: 42, tags: ['demon', 'large'],
    abil: { id: 'charge', cd: 9, speed: 380, dist: 300, mul: 1.6, knock: 320, min: 90, max: 360 } });
  def('magma_golem', { name: 'Magma Golem', grp: 'heavy', u: 3, hp: 1000, dmg: 46, cd: 2.2, speed: 38, armor: 70, r: 25, mass: 12, shape: 'golem', color: '#c84a1a', cleave: 44, immune: ['burn', 'poison'], tags: ['demon', 'large', 'construct'],
    abil: { id: 'firerain', cd: 7, aoe: 70, dmg: 40, burn: [6, 3], range: 60, delay: 0.8, self: true } });
  def('pit_lord', { name: 'Azgoroth, the Pit Lord', boss: true, bm: 0.66, hp: 8200, dmg: 76, cd: 1.5, speed: 64, armor: 35, r: 34, mass: 18, shape: 'dragon', color: '#6a0a0a', cleave: 60, onHit: { burn: [8, 3], knock: 180 }, tags: ['demon', 'large'], immune: ['charm', 'fear', 'burn'],
    enrage: { at: 0.4, as: 1.4 },
    abils: [{ id: 'nova', cd: 9, r: 175, dmg: 60, dtype: 'magic', burn: [8, 4], knock: 240 },
      { id: 'firerain', cd: 11, aoe: 95, dmg: 55, burn: [9, 3], range: 520, delay: 1.2, n: 3 },
      { id: 'callhelp', cd: 14, types: ['imp', 'imp', 'hellhound', 'cultist', 'cultist', 'hellhound'], n: 6 },
      { id: 'charge', cd: 10, speed: 440, dist: 360, mul: 1.5, knock: 340, min: 120, max: 420 }] });

  // ============ Biome 7: The Blight (void-touched horrors) ============
  def('blightling', { name: 'Blightling', grp: 'swarm', u: 0, hp: 60, dmg: 9, cd: 0.8, speed: 92, r: 8, mass: 0.6, shape: 'claw', color: '#7a3aa8', tags: ['void'] });
  def('void_spitter', { name: 'Void Spitter', grp: 'ranged', u: 0, hp: 110, dmg: 16, cd: 1.8, range: 260, speed: 56, r: 10.5, mass: 1.1, shape: 'orb', color: '#a85ad8', proj: { kind: 'acid', speed: 300, lob: true, aoe: 40 }, tags: ['void'],
    abil: { id: 'acid', cd: 8, aoe: 70, dur: 5, vuln: 1.25, dmg: 20, poison: [5, 5], range: 280 } });
  def('corrupted_knight', { name: 'Corrupted Knight', grp: 'line', u: 0, hp: 520, dmg: 30, cd: 1.2, speed: 64, armor: 50, r: 12.5, mass: 3, shape: 'sword', color: '#3a1a5a', lifesteal: 0.3, tags: ['void'] });
  def('void_stalker', { name: 'Void Stalker', grp: 'flank', u: 1, hp: 150, dmg: 22, cd: 0.9, speed: 100, r: 10, mass: 1, dodge: 0.2, shape: 'dagger', color: '#1a0a3a', prefer: 'back', tags: ['void'],
    abil: { id: 'dive', cd: 9, range: 240, aoe: 26, mul: 1.8, stun: 0.5, knock: 40 } });
  def('whisperer', { name: 'Whisperer', grp: 'support', u: 1, hp: 180, dmg: 16, cd: 1.5, range: 240, speed: 60, r: 10.5, mass: 0.8, flying: true, dtype: 'magic', shape: 'ghost', color: '#d8a8ff', proj: { kind: 'shadow', speed: 460 }, tags: ['void', 'caster'],
    abils: [{ id: 'scream', cd: 10, r: 140, fear: 1.5, silence: 4 }, { id: 'charm', cd: 14, dur: 4, range: 270 }] });
  def('abomination', { name: 'Abomination', grp: 'heavy', u: 2, hp: 900, dmg: 40, cd: 1.8, speed: 50, armor: 15, r: 24, mass: 9, shape: 'giant', color: '#6a4a7a', cleave: 44, regen: 0.01, tags: ['void', 'large'],
    onDeath: { split: { type: 'blightling', n: 5 } } });
  def('rift_horror', { name: 'Rift Horror', grp: 'support', u: 3, hp: 700, dmg: 30, cd: 1.6, range: 200, speed: 44, armor: 20, r: 22, mass: 8, dtype: 'magic', shape: 'orb', color: '#5a1a8a', proj: { kind: 'shadow', speed: 440, r: 6 }, tags: ['void', 'large', 'caster'],
    abil: { id: 'vortex', cd: 10, r: 150, dmg: 26, pull: 480, range: 320, delay: 0.9 } });
  def('blight_hulk', { name: 'Blight Hulk', grp: 'heavy', u: 3, hp: 1500, dmg: 64, cd: 2.1, speed: 46, armor: 40, r: 28, mass: 14, shape: 'giant', color: '#4a2a6a', cleave: 50, onHit: { knock: 280 }, tags: ['void', 'large'],
    abil: { id: 'slam', cd: 9, r: 105, mul: 1.0, knock: 320, stun: 0.8 } });
  def('hollow_titan', { name: 'The Hollow Titan', boss: true, bm: 0.8, hp: 11000, dmg: 90, cd: 1.6, speed: 58, armor: 40, r: 36, mass: 20, shape: 'golem', color: '#2a0a4a', cleave: 62, onHit: { knock: 220 }, tags: ['void', 'large'], immune: ['charm', 'fear', 'root'],
    enrage: { at: 0.4, as: 1.4 },
    abils: [{ id: 'beam', cd: 7, dmg: 110, len: 560, width: 50, delay: 1.0, kind: 'void' },
      { id: 'vortex', cd: 12, r: 170, dmg: 48, pull: 560, range: 420, delay: 1.0 },
      { id: 'callhelp', cd: 13, types: ['blightling', 'blightling', 'blightling', 'void_stalker', 'blightling', 'void_spitter'], n: 7 },
      { id: 'nova', cd: 10, r: 150, dmg: 55, dtype: 'magic', knock: 300 }] });

  // ---------------- normalise + auto threat-cost ----------------
  // cost ~ Lanchester power: sqrt(effective hp * effective dps), with premiums for range/aoe/speed/abilities
  G.powerOf = function (d) {
    const ehp = d.hp * (1 + (d.armor || 0) / 100) * (1 + (d.dodge || 0)) * (1 + (d.regen || 0) * 12);
    let dps = (d.dmg || 1) / d.cd;
    if (d.suicide) dps = d.suicide.dmg * 0.35;
    if (d.cleave || (d.proj && d.proj.aoe)) dps *= 1.35;
    if (d.range > 60) dps *= 1.2;
    if (d.frenzy) dps *= 1.3;
    let p = Math.sqrt(ehp * dps);
    p *= 1 + Math.max(0, (d.speed - 60)) / 260;
    const nab = (d.abils ? d.abils.length : (d.abil ? 1 : 0));
    p *= 1 + 0.16 * nab;
    if (d.aura) p *= 1.2;
    if (d.lifesteal) p *= 1 + d.lifesteal * 0.5;
    if (d.flying) p *= 1.08;
    if (d.onHit) p *= 1.06;
    return p * (d.cm || 1);
  };
  for (const id in E) {
    const d = E[id];
    d.abils = d.abils || (d.abil ? [d.abil] : []);
    d.tags = d.tags || [];
    if (d.r >= 18 && d.tags.indexOf('large') < 0) d.tags.push('large');
    d.r = Math.round(d.r * G.BODY * 10) / 10;                       // bodies are drawn and collide at this size
    if (d.cleave) d.cleave = Math.round(d.cleave * 1.35);               // a sweep reaches the neighbours of a bigger body
    d.dtype = d.dtype || 'phys';
    d.range = d.range || 0;
    d.reach = d.reach || 5;
    d.armor = d.armor || 0;
    d.role = d.range > 60 ? (d.tags.indexOf('caster') >= 0 ? 'caster' : 'ranged') : (d.grp === 'flank' ? 'skirm' : 'melee');
    d.cost = Math.max(0.8, Math.round(G.powerOf(d) * 0.128 * (d.boss ? 1 : Math.sqrt(FOE.hp * FOE.dmg)) * 10) / 10);
  }

  // ---------------- champion affixes (procedural mini-bosses) ----------------
  G.AFFIXES = [
    { id: 'hulking', name: 'Hulking', hp: 1.5, r: 1.15, knock: 200 },
    { id: 'vampiric', name: 'Vampiric', lifesteal: 0.4 },
    { id: 'frenzied', name: 'Frenzied', as: 1.5 },
    { id: 'warded', name: 'Warded', guard: 0.5 },
    { id: 'venomous', name: 'Venomous', onHit: { poison: [6, 4] } },
    { id: 'blazing', name: 'Blazing', onHit: { burn: [6, 3] }, explode: true },
    { id: 'frost', name: 'Frostbound', onHit: { slow: [0.4, 2] } },
    { id: 'warlord', name: 'Commanding', aura: { r: 170, dmg: 0.25 } },
    { id: 'regen', name: 'Regenerating', regen: 0.02 },
    { id: 'thorned', name: 'Thorned', thorns: 0.4 },
    { id: 'swift', name: 'Swift', speed: 1.4, as: 1.2 },
  ];

  // ---------------- biomes ----------------
  G.BIOMES = [
    { id: 'greenwood', name: 'The Greenwood Road', sub: 'Bandits and beasts stalk the king\'s highway.',
      ground: '#4f6f3a', ground2: '#5a7c42', road: '#8b7550', deco: ['#3f5c2e', '#6b8f4c', '#2f4a24'], tree: '#2f5a2a', rock: '#7a7a6e',
      enemies: ['thug', 'bandit_archer', 'wolf', 'boar', 'poacher', 'brute', 'highwayman', 'bandit_captain'], boss: 'robber_baron', hazard: null },
    { id: 'gloomweald', name: 'The Gloomweald', sub: 'Webs hang thick between the black trees.',
      ground: '#2f4038', ground2: '#374a40', road: '#5a5648', deco: ['#243430', '#44584a', '#1c2a26'], tree: '#1f3a30', rock: '#4a4f52',
      enemies: ['spiderling', 'venom_spider', 'thorn_sprite', 'web_spinner', 'wisp', 'shade', 'broodmother', 'treant_e'], boss: 'weaver_queen',
      hazard: { kind: 'web', every: [9, 16], r: 66, warn: 1.4, root: 1.5, slow: [0.45, 5] } },
    { id: 'mire', name: 'The Sunken Mire', sub: 'Every step sinks. Something is always watching.',
      ground: '#4a5238', ground2: '#56603e', road: '#6a6044', deco: ['#3a4a3a', '#2f5a52', '#5a6a3a'], tree: '#3a4a2a', rock: '#5a5a4a',
      enemies: ['goblin', 'goblin_slinger', 'goblin_bomber', 'goblin_shaman', 'mire_lurker', 'boar_rider', 'giant_toad', 'bog_hag', 'bog_troll'], boss: 'troll_king',
      hazard: { kind: 'gas', every: [10, 18], r: 78, warn: 1.5, dmg: 3, pct: 0.05, poison: [2, 5, 0.02], slow: [0.25, 4] } },
    { id: 'barrow', name: 'The Barrowlands', sub: 'The dead here do not stay buried.',
      ground: '#4a4a52', ground2: '#54545e', road: '#6a665e', deco: ['#3a3a44', '#62626e', '#2a2a32'], tree: '#33333a', rock: '#8a8a90',
      enemies: ['skeleton', 'skeleton_archer', 'zombie', 'ghoul', 'necromancer_e', 'wraith', 'banshee', 'death_knight', 'bone_colossus'], boss: 'barrow_king',
      hazard: { kind: 'grave', every: [9, 15], r: 66, warn: 1.8, dmg: 6, pct: 0.1, fear: 2.5 } },
    { id: 'frostpeak', name: 'Frostpeak Pass', sub: 'Thin air, thick snow, and war drums in the wind.',
      ground: '#c9d6de', ground2: '#d8e3ea', road: '#a8b4bc', deco: ['#b4c4ce', '#e8f0f4', '#9aaab6'], tree: '#4a6a62', rock: '#8a98a4',
      enemies: ['orc', 'orc_hunter', 'ice_wolf', 'orc_berserker', 'harpy', 'warg_rider', 'orc_shaman', 'ogre', 'frost_giant'], boss: 'frost_jarl', tm: 1.1,
      hazard: { kind: 'blizzard', every: [12, 20], r: 165, warn: 1.8, dmg: 5, pct: 0.08, slow: [0.35, 5], air: true } },
    { id: 'ashen', name: 'The Ashen Wastes', sub: 'The ground smokes. The sky has forgotten blue.',
      ground: '#3a2c2a', ground2: '#463430', road: '#5a4a44', deco: ['#2a1e1c', '#6a3a2a', '#1e1614'], tree: '#241a18', rock: '#4a3e3c',
      enemies: ['cultist', 'imp', 'hellhound', 'flame_elemental', 'warlock', 'succubus', 'demon_brute', 'magma_golem'], boss: 'pit_lord',
      hazard: { kind: 'vent', every: [8, 14], r: 72, warn: 1.7, dmg: 10, pct: 0.14, burn: [3, 3, 0.03] } },
    { id: 'blight', name: 'The Blight', sub: 'Where the world ends, and something else begins.',
      ground: '#2c2438', ground2: '#362c44', road: '#4a4058', deco: ['#201a2a', '#5a3a7a', '#18121e'], tree: '#3a2a52', rock: '#4a4460',
      enemies: ['blightling', 'void_spitter', 'corrupted_knight', 'void_stalker', 'whisperer', 'abomination', 'rift_horror', 'blight_hulk'], boss: 'hollow_titan',
      hazard: { kind: 'rift', every: [10, 16], r: 125, warn: 1.5, dmg: 6, pct: 0.09, pull: 420 } },
  ];
  G.BIOMES.forEach((b, i) => { b.idx = i; b.enemies.forEach(id => { E[id].biome = i; }); E[b.boss].biome = i; });
})(typeof window !== 'undefined' ? window : globalThis);
