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
  def('robber_baron', { name: 'Black Garrick, the Robber Baron', boss: true, bm: 1.25, hp: 1500, dmg: 30, cd: 1.3, speed: 84, armor: 25, r: 26, mass: 12, shape: 'lance', color: '#3a2a2a', cleave: 46, tags: ['bandit', 'cav', 'large'], immune: ['fear'],
    enrage: { at: 0.4, as: 1.4 },
    abils: [{ id: 'charge', cd: 8, speed: 460, dist: 380, mul: 1.8, knock: 320, min: 100, max: 420 },
      { id: 'callhelp', cd: 15, types: ['thug', 'thug', 'bandit_archer', 'wolf', 'thug'], n: 5 },
      { id: 'slam', cd: 10, r: 95, mul: 1.3, knock: 280, stun: 0.4 }] });

  // ============ The Moneylender's collectors: no land's own, they come for an unpaid debt (world.js collectWave) ============
  // G.COLLECTORS: the chief who leads them, then [who, share of what is left of the band's strength]
  def('collector_chief', { name: 'Chief Collector', grp: 'heavy', u: 9, hp: 430, dmg: 25, cd: 1.6, speed: 54, armor: 25, r: 14, mass: 3.2, shape: 'hammer', color: '#2e2a36', cleave: 30, onHit: { knock: 150 }, aura: { r: 150, dmg: 0.15, as: 0.1 }, tags: ['collector'], immune: ['fear'],
    abil: { id: 'slam', cd: 10, r: 80, mul: 1.2, knock: 220, stun: 0.5 } });
  def('collector_enforcer', { name: 'Enforcer', grp: 'line', u: 9, hp: 135, dmg: 14, cd: 1.25, speed: 60, armor: 18, r: 11.5, mass: 1.9, shape: 'hammer', color: '#4a4658', tags: ['collector'] });
  def('collector_bailiff', { name: 'Bailiff', grp: 'ranged', u: 9, hp: 64, dmg: 15, cd: 2.0, range: 255, speed: 56, armor: 5, r: 10, mass: 1, shape: 'xbow', color: '#5a5040', proj: { kind: 'bolt', speed: 700 }, tags: ['collector'] });
  def('collector_reaver', { name: 'Repossessor', grp: 'flank', u: 9, hp: 109, dmg: 12.5, cd: 0.8, speed: 102, armor: 6, r: 10, mass: 1, shape: 'dagger', color: '#3a3440', prefer: 'back', tags: ['collector'] });
  G.COLLECTORS = { chief: 'collector_chief', band: [['collector_enforcer', 0.5], ['collector_bailiff', 0.27], ['collector_reaver', 0.23]] };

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
  def('weaver_queen', { name: 'Arachne, the Weaver Queen', boss: true, bm: 1.06, hp: 2400, dmg: 34, cd: 1.4, speed: 60, armor: 20, r: 30, mass: 14, shape: 'spider', color: '#6a1a5a', cleave: 44, onHit: { poison: [6, 4] }, tags: ['beast', 'spider', 'large'], immune: ['fear', 'root'],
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
  def('troll_king', { name: 'Gorbag, the Troll King', boss: true, bm: 0.59, hp: 3600, dmg: 46, cd: 1.7, speed: 56, armor: 20, r: 32, mass: 16, shape: 'giant', color: '#2a5a3a', cleave: 50, regen: 0.01, onHit: { knock: 220 }, tags: ['troll', 'large'], immune: ['fear'],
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
  def('barrow_king', { name: 'The Barrow King', boss: true, bm: 0.8, hp: 4600, dmg: 40, cd: 1.5, range: 300, speed: 50, armor: 25, r: 28, mass: 14, dtype: 'magic', shape: 'staff', color: '#5a3a8a', proj: { kind: 'shadow', speed: 480, r: 6 }, tags: ['undead', 'caster', 'large'], immune: ['fear', 'silence'],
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
  def('frost_jarl', { name: 'Hrimgar, Jarl of the White Waste', boss: true, bm: 0.61, hp: 6200, dmg: 62, cd: 1.5, speed: 70, armor: 30, r: 32, mass: 16, shape: 'giant', color: '#d8f0ff', cleave: 52, onHit: { slow: [0.3, 2], knock: 160 }, tags: ['large'], immune: ['fear'],
    enrage: { at: 0.4, as: 1.4 },
    abils: [{ id: 'dive', cd: 9, mul: 1.6, aoe: 105, stun: 1.0, range: 400, knock: 260 },
      { id: 'firerain', cd: 12, aoe: 150, dmg: 42, slow: [0.5, 4], range: 500, delay: 1.4, kind: 'blizzard' },
      { id: 'beam', cd: 8, dmg: 70, len: 480, width: 46, delay: 1.0, slow: [0.5, 3], kind: 'ice' }] });

  // ============ Biome 6: The Ashen Wastes (demons & cultists) ============
  def('cultist', { name: 'Cultist', grp: 'swarm', u: 0, hp: 80, dmg: 11, cd: 1.0, speed: 66, r: 10, mass: 1, shape: 'dagger', color: '#7a2a3a', tags: ['cultist'],
    onDeath: { buff: { r: 120, haste: 1.3, might: 1.2, dur: 4 } } });
  def('imp', { name: 'Imp', grp: 'ranged', u: 0, cm: 1.25, hp: 50, dmg: 10, cd: 1.3, range: 200, speed: 90, r: 8, mass: 0.5, flying: true, dtype: 'magic', shape: 'wing', color: '#e05a3a', proj: { kind: 'fire', speed: 480 }, onHit: { burn: [4, 3] }, tags: ['demon'] });
  def('hellhound', { name: 'Hellhound', grp: 'flank', u: 0, cm: 1.1, hp: 120, dmg: 13, cd: 0.75, speed: 118, r: 10, mass: 1.1, shape: 'beast', color: '#a82a1a', prefer: 'back', onHit: { burn: [5, 3] }, tags: ['demon', 'beast'] });
  def('flame_elemental', { name: 'Flame Elemental', grp: 'line', u: 1, cm: 1.7, hp: 190, dmg: 14, cd: 1.2, speed: 64, r: 12, mass: 1.6, dtype: 'magic', shape: 'orb', color: '#ff8a2a', immune: ['burn'], tags: ['demon'],
    abil: { id: 'nova', cd: 3.2, r: 60, dmg: 8, dtype: 'magic', burn: [4, 2], quiet: true }, onDeath: { explode: { r: 68, dmg: 30, dtype: 'magic', burn: [5, 3] } } });
  def('warlock', { name: 'Warlock', grp: 'support', u: 1, hp: 140, dmg: 15, cd: 1.5, range: 240, speed: 54, r: 10, mass: 1, dtype: 'magic', shape: 'staff', color: '#5a1a4a', proj: { kind: 'fire', speed: 460 }, tags: ['cultist', 'caster'],
    abil: { id: 'firerain', cd: 9, aoe: 90, dmg: 28, burn: [6, 3], range: 300, delay: 1.1 } });
  def('succubus', { name: 'Succubus', grp: 'support', u: 2, hp: 170, dmg: 14, cd: 1.4, range: 220, speed: 80, r: 10, mass: 0.9, flying: true, dtype: 'magic', shape: 'wing', color: '#e03a8a', proj: { kind: 'shadow', speed: 460 }, tags: ['demon', 'caster'],
    abil: { id: 'drain', name: 'Stolen Kiss', cd: 7, dmg: 40, heal: 1.5, range: 240, self: true } });
  def('demon_brute', { name: 'Demon Brute', grp: 'heavy', u: 2, hp: 760, dmg: 44, cd: 1.7, speed: 56, armor: 30, r: 22, mass: 8, shape: 'giant', color: '#8a1a1a', cleave: 42, tags: ['demon', 'large'],
    abil: { id: 'charge', cd: 9, speed: 380, dist: 300, mul: 1.6, knock: 320, min: 90, max: 360 } });
  def('magma_golem', { name: 'Magma Golem', grp: 'heavy', u: 3, hp: 1000, dmg: 46, cd: 2.2, speed: 38, armor: 70, r: 25, mass: 12, shape: 'golem', color: '#c84a1a', cleave: 44, immune: ['burn', 'poison'], tags: ['demon', 'large', 'construct'],
    abil: { id: 'firerain', cd: 7, aoe: 70, dmg: 40, burn: [6, 3], range: 60, delay: 0.8, self: true } });
  def('pit_lord', { name: 'Azgoroth, the Pit Lord', boss: true, bm: 0.84, hp: 8200, dmg: 76, cd: 1.5, speed: 64, armor: 35, r: 34, mass: 18, shape: 'dragon', color: '#6a0a0a', cleave: 60, onHit: { burn: [8, 3], knock: 180 }, tags: ['demon', 'large'], immune: ['fear', 'burn'],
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
    abils: [{ id: 'scream', cd: 10, r: 140, fear: 1.5, silence: 4 }, { id: 'enfeeble', name: 'Dread Whispers', cd: 10, aoe: 90, weak: 0.3, dur: 5, range: 270 }] });
  def('abomination', { name: 'Abomination', grp: 'heavy', u: 2, hp: 900, dmg: 40, cd: 1.8, speed: 50, armor: 15, r: 24, mass: 9, shape: 'giant', color: '#6a4a7a', cleave: 44, regen: 0.01, tags: ['void', 'large'],
    onDeath: { split: { type: 'blightling', n: 5 } } });
  def('rift_horror', { name: 'Rift Horror', grp: 'support', u: 3, hp: 700, dmg: 30, cd: 1.6, range: 200, speed: 44, armor: 20, r: 22, mass: 8, dtype: 'magic', shape: 'orb', color: '#5a1a8a', proj: { kind: 'shadow', speed: 440, r: 6 }, tags: ['void', 'large', 'caster'],
    abil: { id: 'vortex', cd: 10, r: 150, dmg: 26, pull: 480, range: 320, delay: 0.9 } });
  def('blight_hulk', { name: 'Blight Hulk', grp: 'heavy', u: 3, hp: 1500, dmg: 64, cd: 2.1, speed: 46, armor: 40, r: 28, mass: 14, shape: 'giant', color: '#4a2a6a', cleave: 50, onHit: { knock: 280 }, tags: ['void', 'large'],
    abil: { id: 'slam', cd: 9, r: 105, mul: 1.0, knock: 320, stun: 0.8 } });
  def('hollow_titan', { name: 'The Hollow Titan', boss: true, bm: 0.7, hp: 11000, dmg: 90, cd: 1.6, speed: 58, armor: 40, r: 36, mass: 20, shape: 'golem', color: '#2a0a4a', cleave: 62, onHit: { knock: 220 }, tags: ['void', 'large'], immune: ['fear', 'root'],
    enrage: { at: 0.4, as: 1.4 },
    abils: [{ id: 'beam', cd: 7, dmg: 110, len: 560, width: 50, delay: 1.0, kind: 'void' },
      { id: 'vortex', cd: 12, r: 170, dmg: 48, pull: 560, range: 420, delay: 1.0 },
      { id: 'callhelp', cd: 13, types: ['blightling', 'blightling', 'blightling', 'void_stalker', 'blightling', 'void_spitter'], n: 7 },
      { id: 'nova', cd: 10, r: 150, dmg: 55, dtype: 'magic', knock: 300 }] });


  // =====================================================================================================
  // The other lands. Each stands in for one of the seven above: as hard, met at the same point of the march.
  // =====================================================================================================
  // ============ The Amber Coast (wreckers & sea-raiders) - for the Greenwood Road ============
  def('wrecker', { name: 'Wrecker', grp: 'line', u: 0, hp: 44, dmg: 6, cd: 1.05, speed: 64, r: 10, mass: 1, shape: 'axe', color: '#3a6a7a', tags: ['raider'] });
  def('smuggler', { name: 'Smuggler', grp: 'ranged', u: 0, hp: 30, dmg: 7, cd: 1.9, range: 220, speed: 56, r: 9.5, mass: 0.9, shape: 'gun', color: '#5a5a4a', proj: { kind: 'shot', speed: 800 }, tags: ['raider'] });
  def('mastiff', { name: 'Wreckers\' Mastiff', grp: 'flank', u: 0, hp: 32, dmg: 5, cd: 0.8, speed: 108, r: 8.5, mass: 0.8, shape: 'beast', color: '#4a3a2a', prefer: 'back', tags: ['beast'] });
  def('rock_crab', { name: 'Giant Crab', grp: 'line', u: 1, hp: 84, dmg: 8, cd: 1.3, speed: 58, armor: 18, r: 12, mass: 2, shape: 'beast', color: '#c8663a', onHit: { slow: [0.2, 1.2] }, tags: ['beast'] });
  def('harpooner', { name: 'Harpooner', grp: 'ranged', u: 1, hp: 44, dmg: 8, cd: 1.7, range: 210, speed: 58, r: 9.5, mass: 0.9, shape: 'spear', color: '#4a7a8a', proj: { kind: 'javelin', speed: 520 }, tags: ['raider'],
    abil: { id: 'tongue', name: 'Harpoon', text: 'Hooks a distant soldier for {dmg} damage, drags them out of the formation and stuns them for 0.5s.', cd: 13, range: 240, dmg: 5 } });
  def('bosun', { name: 'Bosun', grp: 'heavy', u: 2, hp: 165, dmg: 16, cd: 1.8, speed: 52, armor: 12, r: 14, mass: 2.6, shape: 'hammer', color: '#2a4a5a', cleave: 26, tags: ['raider'],
    onHit: { knock: 120 } });
  def('corsair', { name: 'Corsair', grp: 'flank', u: 2, hp: 100, dmg: 13, cd: 0.9, speed: 96, r: 10, mass: 1, dodge: 0.15, shape: 'dagger', color: '#8a2a3a', prefer: 'back', tags: ['raider'],
    abil: { id: 'backstab', cd: 7, crit: 2.0, flank: 1.5 } });
  def('tide_witch', { name: 'Tide Witch', grp: 'support', u: 3, cm: 1.4, hp: 160, dmg: 12, cd: 1.5, range: 220, speed: 56, r: 10, mass: 1, dtype: 'magic', shape: 'staff', color: '#3a9ab8', proj: { kind: 'ice', speed: 440 }, onHit: { slow: [0.2, 1] }, tags: ['raider', 'caster'],
    abil: { id: 'frost', name: 'Riptide', cd: 9, dmg: 12, aoe: 80, slow: [0.4, 3], range: 250 } });
  def('wrecker_queen', { name: 'Mara Blacktide, the Wrecker Queen', boss: true, bm: 0.98, hp: 1450, dmg: 26, cd: 1.25, speed: 74, armor: 20, r: 24, mass: 11, shape: 'sword', color: '#1e3a4a', cleave: 40, tags: ['raider', 'large'], immune: ['fear'],
    enrage: { at: 0.4, as: 1.4 },
    abils: [{ id: 'dive', name: 'Boarding Leap', cd: 11, mul: 1.3, aoe: 60, stun: 0.4, range: 380, knock: 180 },
      { id: 'callhelp', cd: 15, types: ['wrecker', 'wrecker', 'smuggler', 'mastiff', 'wrecker'], n: 5 },
      { id: 'lobshot', name: 'Broadside', text: 'A cannon shot from the ship offshore crushes an area for {dmg} damage and scatters its victims.', cd: 11, dmg: 16, aoe: 64, range: 440, knock: 160 }] });

  // ============ The Sporewood (fungus) - for the Gloomweald ============
  def('sporeling', { name: 'Sporeling', grp: 'swarm', u: 0, hp: 17, dmg: 3, cd: 0.7, speed: 94, r: 6, mass: 0.5, shape: 'beast', color: '#c8a0d8', tags: ['fungus'] });
  def('myconid', { name: 'Myconid', grp: 'line', u: 0, cm: 0.9, hp: 82, dmg: 11, cd: 1.1, speed: 70, r: 11, mass: 1.3, shape: 'fist', color: '#b87a9a', regen: 0.015, tags: ['fungus'] });
  def('puffcap', { name: 'Puffcap', grp: 'ranged', u: 0, hp: 34, dmg: 5, cd: 1.3, range: 205, speed: 66, r: 8.5, mass: 0.8, shape: 'sling', color: '#d8c86a', proj: { kind: 'thorn', speed: 460 }, onHit: { poison: [2, 3] }, tags: ['fungus'] });
  def('gas_bloat', { name: 'Gas Bloat', grp: 'ranged', u: 1, hp: 56, dmg: 7, cd: 1.9, range: 220, speed: 60, r: 11, mass: 1.2, shape: 'bomb', color: '#9ab84a', proj: { kind: 'acid', speed: 300, lob: true, aoe: 30 }, tags: ['fungus'],
    abil: { id: 'acid', name: 'Spore Burst', cd: 10, aoe: 65, dur: 4, vuln: 1.2, dmg: 6, poison: [2.25, 4], range: 250 } });
  def('lantern_moth', { name: 'Lantern Moth', grp: 'ranged', u: 1, hp: 30, dmg: 9, cd: 1.5, range: 190, speed: 82, r: 7, mass: 0.5, flying: true, dtype: 'magic', shape: 'wing', color: '#f0d86a', proj: { kind: 'arcane', speed: 460 }, tags: ['beast', 'caster'] });
  def('mold_stalker', { name: 'Mold Stalker', grp: 'flank', u: 2, hp: 72, dmg: 13, cd: 0.9, speed: 98, r: 9.5, mass: 0.9, lifesteal: 0.3, shape: 'dagger', color: '#5a7a5a', prefer: 'weak', tags: ['fungus'],
    abil: { id: 'dive', cd: 8, mul: 1.5, aoe: 30, stun: 0.3, range: 240, knock: 40 } });
  def('rot_shambler', { name: 'Rot Shambler', grp: 'heavy', u: 2, hp: 340, dmg: 17, cd: 1.6, speed: 44, armor: 5, r: 20, mass: 5, shape: 'giant', color: '#7a5a6a', regen: 0.01, tags: ['fungus', 'large'],
    onDeath: { split: { type: 'sporeling', n: 6 } } });
  def('elder_cap', { name: 'Elder Cap', grp: 'heavy', u: 3, hp: 400, dmg: 20, cd: 2.1, speed: 38, armor: 25, r: 22, mass: 7, shape: 'tree', color: '#a83a5a', cleave: 38, tags: ['fungus', 'large'],
    abil: { id: 'nova', name: 'Spore Cloud', text: 'A choking cloud around it: {dmg} damage{dots}.', cd: 9, r: 90, dmg: 12, dtype: 'magic', poison: [5, 4] } });
  def('spore_tyrant', { name: 'Old Rot, the Spore Tyrant', boss: true, bm: 1.14, hp: 2500, dmg: 32, cd: 1.5, speed: 52, armor: 25, r: 30, mass: 13, shape: 'tree', color: '#8a2a5a', cleave: 44, tags: ['fungus', 'large'], immune: ['fear', 'poison'],
    enrage: { at: 0.4, as: 1.4 },
    abils: [{ id: 'roots', name: 'Mycelium', cd: 12, dmg: 12, aoe: 90, dur: 1.5, range: 400 },
      { id: 'summon', cd: 9, type: 'sporeling', n: 6, max: 18, life: 60 },
      { id: 'nova', name: 'Spore Cloud', text: 'A choking cloud around it: {dmg} damage{dots}, hurling enemies back.', cd: 12, r: 125, dmg: 24, dtype: 'magic', poison: [6, 4], knock: 160 }] });

  // ============ The Red Steppe (jackal-men & horse-lords) - for the Sunken Mire ============
  def('jackal_raider', { name: 'Jackal Raider', grp: 'swarm', u: 0, hp: 35, dmg: 5, cd: 0.85, speed: 80, r: 8.5, mass: 0.8, shape: 'sword', color: '#b8843a', tags: ['gnoll'] });
  def('jackal_archer', { name: 'Jackal Archer', grp: 'ranged', u: 0, hp: 28, dmg: 5, cd: 1.3, range: 200, speed: 70, r: 8.5, mass: 0.8, shape: 'bow', color: '#a87a4a', proj: { kind: 'arrow', speed: 500 }, tags: ['gnoll'] });
  def('hyena', { name: 'Hyena', grp: 'flank', u: 1, hp: 46, dmg: 6, cd: 0.7, speed: 112, r: 8.5, mass: 0.8, shape: 'beast', color: '#9a8a5a', prefer: 'weak', lifesteal: 0.25, tags: ['beast'] });
  def('bone_reader', { name: 'Bone Reader', grp: 'support', u: 1, hp: 60, dmg: 6, cd: 1.5, range: 180, speed: 66, r: 9, mass: 0.9, dtype: 'magic', shape: 'staff', color: '#d8c8a0', proj: { kind: 'orb', speed: 400 }, tags: ['gnoll', 'caster'],
    abil: { id: 'warsong', name: 'Blood Howl', cd: 11, r: 150, haste: 1.3, dur: 4 } });
  def('steppe_pikeman', { name: 'Steppe Pikeman', grp: 'line', u: 1, hp: 90, dmg: 12, cd: 1.25, reach: 26, speed: 64, armor: 12, r: 11, mass: 1.2, shape: 'spear', color: '#8a5a3a', antiLarge: 1.6, tags: ['gnoll'] });      // Giant-killer, back for the enemy only (user, 2026-12-19): it had +50% before
  def('horse_archer', { name: 'Horse Archer', grp: 'ranged', u: 2, hp: 115, dmg: 10, cd: 1.3, range: 195, speed: 100, armor: 5, r: 13, mass: 2.2, shape: 'bow', color: '#a8523a', proj: { kind: 'arrow', speed: 560 }, tags: ['cav'] });
  def('steppe_lancer', { name: 'Steppe Lancer', grp: 'flank', u: 2, hp: 130, dmg: 14, cd: 1.2, speed: 100, armor: 8, r: 13, mass: 2.4, shape: 'lance', color: '#b83a2a', tags: ['cav'],
    abil: { id: 'charge', cd: 7, speed: 400, dist: 300, mul: 2.0, knock: 240, min: 90, max: 360 } });
  def('wind_caller', { name: 'Wind Caller', grp: 'support', u: 3, hp: 110, dmg: 12, cd: 1.5, range: 220, speed: 56, r: 10, mass: 1, dtype: 'magic', shape: 'staff', color: '#7ab8d8', proj: { kind: 'spark', speed: 520 }, tags: ['gnoll', 'caster'],
    abil: { id: 'chain', cd: 8, dmg: 14, n: 4, jump: 120, fall: 0.85, range: 250 } });
  def('thunderhorn', { name: 'Thunderhorn', grp: 'heavy', u: 3, hp: 540, dmg: 27, cd: 1.9, speed: 60, armor: 25, r: 21, mass: 8, shape: 'beast', color: '#7a6a5a', onHit: { knock: 200 }, tags: ['beast', 'large'],
    abil: { id: 'charge', name: 'Stampede', cd: 10, speed: 340, dist: 300, mul: 1.8, knock: 340, min: 80, max: 360 } });
  def('steppe_khan', { name: 'Tolgan, Khan of the Red Steppe', boss: true, bm: 1, hp: 3400, dmg: 42, cd: 1.4, speed: 90, armor: 25, r: 30, mass: 13, shape: 'lance', color: '#8a1e1a', cleave: 48, onHit: { knock: 180 }, tags: ['cav', 'large'], immune: ['fear'],
    enrage: { at: 0.4, as: 1.4 },
    abils: [{ id: 'charge', cd: 8, speed: 460, dist: 380, mul: 1.7, knock: 340, min: 100, max: 420 },
      { id: 'warcry', cd: 12, r: 150, fear: 1.5, might: 1.25, dur: 5 },
      { id: 'callhelp', cd: 14, types: ['jackal_raider', 'jackal_raider', 'jackal_archer', 'hyena', 'jackal_raider', 'steppe_pikeman'], n: 7 }] });

  // ============ The Iron Ruins (the broken legion of an old empire) - for the Barrowlands ============
  def('scrap_walker', { name: 'Scrap Walker', grp: 'swarm', u: 0, hp: 38, dmg: 7, cd: 1.0, speed: 62, armor: 10, r: 9, mass: 1, shape: 'sword', color: '#9a7a5a', tags: ['construct'] });
  def('bolt_thrower', { name: 'Bolt Thrower', grp: 'ranged', u: 0, hp: 32, dmg: 8, cd: 1.9, range: 250, speed: 54, r: 9.5, mass: 1, shape: 'xbow', color: '#7a8a8a', proj: { kind: 'bolt', speed: 640 }, tags: ['construct'] });
  def('rust_legionary', { name: 'Rusted Legionary', grp: 'line', u: 0, hp: 120, dmg: 10, cd: 1.4, speed: 44, armor: 30, r: 11, mass: 1.8, shape: 'shield', color: '#8a5a3a', tags: ['construct'] });
  def('blade_spinner', { name: 'Blade Spinner', grp: 'flank', u: 1, cm: 0.7, hp: 115, dmg: 13, cd: 0.6, speed: 102, r: 10, mass: 1, shape: 'dagger', color: '#b8c0c8', cleave: 18, prefer: 'back', tags: ['construct'] });
  def('mad_artificer', { name: 'Mad Artificer', grp: 'support', u: 1, hp: 100, dmg: 10, cd: 1.5, range: 230, speed: 52, r: 10, mass: 1, dtype: 'magic', shape: 'staff', color: '#c8862a', proj: { kind: 'spark', speed: 500 }, tags: ['caster'],
    abil: { id: 'summon', cd: 6, type: 'scrap_walker', n: 2, max: 8, life: 60 } });
  def('arc_spark', { name: 'Arc Spark', grp: 'flank', u: 2, hp: 100, dmg: 15, cd: 1.3, speed: 80, r: 9, mass: 0.6, flying: true, dtype: 'magic', dodge: 0.2, shape: 'wing', color: '#7ad0ff', prefer: 'back', onHit: { stun: [0.15, 0.5] }, tags: ['construct'] });
  def('furnace_priest', { name: 'Furnace Priest', grp: 'support', u: 2, hp: 125, dmg: 12, cd: 1.5, range: 200, speed: 56, armor: 10, r: 10, mass: 1.2, dtype: 'magic', shape: 'holy', color: '#d8642a', proj: { kind: 'fire', speed: 440 }, tags: ['caster'],
    abil: { id: 'runeshield', name: 'Iron Ward', cd: 6, cut: 0.4, dur: 4, range: 230 } });
  def('clockwork_charger', { name: 'Clockwork Charger', grp: 'heavy', u: 3, hp: 460, dmg: 27, cd: 1.3, speed: 86, armor: 50, r: 15, mass: 4, shape: 'lance', color: '#8a8a9a', cleave: 24, tags: ['construct', 'cav'],
    abil: { id: 'charge', cd: 8, speed: 420, dist: 320, mul: 2.0, knock: 280, min: 90, max: 380 } });
  def('siege_automaton', { name: 'Siege Automaton', grp: 'heavy', u: 3, hp: 800, dmg: 38, cd: 2.3, speed: 38, armor: 45, r: 26, mass: 10, shape: 'golem', color: '#6a6a5a', cleave: 46, immune: ['poison'], tags: ['construct', 'large'],
    abil: { id: 'lobshot', name: 'Catapult Arm', cd: 9, dmg: 30, aoe: 60, range: 380, knock: 200 } });
  def('iron_magister', { name: 'The Iron Magister', boss: true, bm: 0.76, hp: 4600, dmg: 40, cd: 1.5, range: 300, speed: 48, armor: 35, r: 28, mass: 13, dtype: 'magic', shape: 'golem', color: '#4a5a6a', proj: { kind: 'spark', speed: 560, r: 6 }, tags: ['construct', 'caster', 'large'], immune: ['fear', 'silence', 'poison'],
    enrage: { at: 0.4, as: 1.35 },
    abils: [{ id: 'summon', cd: 9, type: 'scrap_walker', n: 5, max: 16, life: 90 },
      { id: 'firerain', name: 'Bombardment', cd: 12, aoe: 85, dmg: 30, range: 480, delay: 1.2, n: 3 },
      { id: 'beam', cd: 8, dmg: 80, len: 520, width: 44, delay: 1.1 }] });

  // ============ The Scorched Dunes (sand raiders & buried things) - for Frostpeak Pass ============
  def('dune_raider', { name: 'Dune Raider', grp: 'line', u: 0, hp: 104, dmg: 13, cd: 1.05, speed: 66, armor: 8, r: 11, mass: 1.2, shape: 'sword', color: '#c8a05a', tags: ['raider'] });
  def('javelineer', { name: 'Javelineer', grp: 'ranged', u: 0, hp: 78, dmg: 13, cd: 1.6, range: 240, speed: 60, armor: 5, r: 10.5, mass: 1, shape: 'spear', color: '#b88a4a', proj: { kind: 'javelin', speed: 520 }, tags: ['raider'] });
  def('jackal', { name: 'Desert Jackal', grp: 'flank', u: 0, hp: 66, dmg: 9, cd: 0.75, speed: 118, r: 9, mass: 0.8, shape: 'beast', color: '#c8a868', prefer: 'back', lifesteal: 0.2, tags: ['beast'] });
  def('scorpion', { name: 'Giant Scorpion', grp: 'line', u: 1, hp: 130, dmg: 13, cd: 1.1, speed: 70, armor: 20, r: 12, mass: 1.8, shape: 'beast', color: '#8a5a2a', onHit: { poison: [5, 4], afflict: ['venom', 0.05] }, tags: ['beast'] });
  def('vulture', { name: 'Carrion Vulture', grp: 'flank', u: 1, hp: 68, dmg: 11, cd: 0.9, speed: 122, r: 9.5, mass: 0.8, flying: true, shape: 'wing', color: '#5a4a3a', prefer: 'weak', tags: ['beast'] });
  def('dune_lancer', { name: 'Dune Lancer', grp: 'flank', u: 2, hp: 175, dmg: 17, cd: 1.1, speed: 104, armor: 10, r: 13.5, mass: 2.6, shape: 'lance', color: '#d8b060', prefer: 'back', tags: ['raider', 'cav'],
    abil: { id: 'charge', cd: 7, speed: 420, dist: 320, mul: 2.0, knock: 260, min: 90, max: 380 } });
  def('sun_priest', { name: 'Sun Priest', grp: 'support', u: 2, hp: 110, dmg: 12, cd: 1.5, range: 220, speed: 56, r: 10.5, mass: 1, dtype: 'magic', shape: 'holy', color: '#f0c040', proj: { kind: 'fire', speed: 480 }, tags: ['raider', 'caster'],
    abil: { id: 'fireball', name: 'Sunfire', cd: 8, dmg: 24, aoe: 60, burn: [5, 3], range: 250 } });
  def('sandstone_colossus', { name: 'Sandstone Colossus', grp: 'heavy', u: 3, hp: 740, dmg: 40, cd: 2.1, speed: 44, armor: 30, r: 23, mass: 9, shape: 'golem', color: '#c8a870', cleave: 42, immune: ['poison'], tags: ['construct', 'large'],
    abil: { id: 'slam', cd: 10, r: 95, mul: 1.0, knock: 300, stun: 0.7 } });
  def('dune_wurm', { name: 'Dune Wurm', grp: 'heavy', u: 4, hp: 1350, dmg: 62, cd: 2.2, speed: 56, armor: 20, r: 30, mass: 13, shape: 'dragon', color: '#b8905a', cleave: 50, tags: ['beast', 'large'],
    abil: { id: 'dive', name: 'Burrow', text: 'Dives under the sand and bursts up beneath a distant soldier: {hit} damage, stunning those above for 0.8s.', cd: 9, mul: 1.2, aoe: 90, stun: 0.8, range: 360, knock: 240 } });
  def('buried_king', { name: 'Amun-Sek, the Buried King', boss: true, bm: 0.5, hp: 6200, dmg: 60, cd: 1.5, speed: 62, armor: 30, r: 32, mass: 14, shape: 'sword', color: '#d8b040', cleave: 52, onHit: { burn: [7, 3], knock: 160 }, tags: ['undead', 'large'], immune: ['fear', 'burn'],
    enrage: { at: 0.4, as: 1.4 },
    abils: [{ id: 'firerain', name: 'Wrath of the Sun', cd: 11, aoe: 95, dmg: 44, burn: [7, 3], range: 500, delay: 1.3, n: 3 },
      { id: 'callhelp', cd: 14, types: ['dune_raider', 'dune_raider', 'javelineer', 'jackal', 'scorpion', 'dune_raider'], n: 6 },
      { id: 'slam', cd: 9, r: 115, mul: 1.2, knock: 320, stun: 0.9 }] });

  // ============ The Shattered Peaks (storm-sworn) - for the Ashen Wastes ============
  def('storm_zealot', { name: 'Storm Zealot', grp: 'swarm', u: 0, hp: 78, dmg: 11, cd: 1.0, speed: 68, r: 10, mass: 1, shape: 'sword', color: '#5a6ab8', onHit: { stun: [0.08, 0.4] }, tags: ['cultist'] });
  def('spark_sprite', { name: 'Spark Sprite', grp: 'ranged', u: 0, cm: 1.15, hp: 48, dmg: 10, cd: 1.3, range: 200, speed: 92, r: 8, mass: 0.5, flying: true, dtype: 'magic', shape: 'wing', color: '#a8d0ff', proj: { kind: 'spark', speed: 560 }, tags: ['storm'] });
  def('cliff_lynx', { name: 'Cliff Lynx', grp: 'flank', u: 0, cm: 1.1, hp: 112, dmg: 13, cd: 0.75, speed: 120, r: 10, mass: 1, shape: 'beast', color: '#a8a8b8', prefer: 'back', tags: ['beast'],
    abil: { id: 'dive', cd: 9, mul: 1.4, aoe: 24, stun: 0.3, range: 240, knock: 40 } });
  def('gale_elemental', { name: 'Gale Elemental', grp: 'line', u: 1, cm: 0.55, hp: 260, dmg: 24, cd: 1.1, speed: 74, r: 12, mass: 1.4, dtype: 'magic', dodge: 0.2, shape: 'golem', color: '#b8d8f0', onHit: { knock: 120 }, immune: ['poison'], tags: ['storm'] });
  def('storm_shaman', { name: 'Storm Shaman', grp: 'support', u: 1, cm: 1.3, hp: 140, dmg: 15, cd: 1.5, range: 240, speed: 54, r: 10, mass: 1, dtype: 'magic', shape: 'staff', color: '#3a5ac8', proj: { kind: 'spark', speed: 520 }, tags: ['cultist', 'caster'],
    abil: { id: 'chain', cd: 8, dmg: 22, n: 4, jump: 120, fall: 0.85, range: 280 } });
  def('sky_siren', { name: 'Sky Siren', grp: 'support', u: 2, hp: 165, dmg: 14, cd: 1.4, range: 220, speed: 84, r: 10, mass: 0.9, flying: true, dtype: 'magic', shape: 'wing', color: '#d8e8ff', proj: { kind: 'note', speed: 440 }, tags: ['storm', 'caster'],
    abil: { id: 'scream', name: 'Siren Song', cd: 11, r: 130, fear: 1.5, silence: 3 } });
  def('cloud_giant', { name: 'Cloud Giant', grp: 'heavy', u: 2, hp: 760, dmg: 42, cd: 1.8, speed: 52, armor: 25, r: 23, mass: 9, shape: 'giant', color: '#8a9ac8', cleave: 42, onHit: { knock: 220 }, tags: ['large'],
    abil: { id: 'lobshot', cd: 9, dmg: 34, aoe: 64, range: 360, knock: 220 } });
  def('thunderbird', { name: 'Thunderbird', grp: 'heavy', u: 3, cm: 2.1, hp: 820, dmg: 36, cd: 1.6, speed: 96, armor: 20, r: 24, mass: 7, flying: true, shape: 'wing', color: '#3a4a8a', cleave: 36, tags: ['beast', 'large', 'storm'],
    abil: { id: 'dive', name: 'Thunderclap', cd: 8, mul: 1.5, aoe: 80, stun: 0.8, range: 400, knock: 220 } });
  def('storm_tyrant', { name: 'Vael, the Storm Tyrant', boss: true, bm: 0.53, hp: 8200, dmg: 74, cd: 1.5, speed: 66, armor: 35, r: 34, mass: 15, shape: 'wing', color: '#2a3a8a', cleave: 58, onHit: { stun: [0.2, 0.6], knock: 180 }, tags: ['storm', 'large'], immune: ['fear'],
    enrage: { at: 0.4, as: 1.4 },
    abils: [{ id: 'chain', name: 'Tempest', cd: 7, dmg: 62, n: 8, jump: 170, fall: 0.9, range: 440 },
      { id: 'nova', name: 'Thunderclap', text: 'A shockwave for {dmg} damage that hurls back every enemy around and slows them 40% for 3s.', cd: 9, r: 170, dmg: 56, dtype: 'magic', slow: [0.4, 3], knock: 260 },
      { id: 'callhelp', cd: 14, types: ['spark_sprite', 'spark_sprite', 'cliff_lynx', 'storm_zealot', 'storm_zealot', 'cliff_lynx'], n: 6 },
      { id: 'dive', name: 'Skyfall', cd: 10, mul: 1.5, aoe: 110, stun: 1.0, range: 420, knock: 280 }] });

  // ============ The Glass Garden (the cruel fey court) - for the Blight ============
  def('shardling', { name: 'Shardling', grp: 'swarm', u: 0, hp: 58, dmg: 9, cd: 0.8, speed: 94, r: 8, mass: 0.7, shape: 'dagger', color: '#a8e8f0', thorns: 0.2, tags: ['fey'] });
  def('briar_archer', { name: 'Briar Archer', grp: 'ranged', u: 0, hp: 105, dmg: 16, cd: 1.7, range: 270, speed: 58, r: 10.5, mass: 1, shape: 'bow', color: '#5aa86a', proj: { kind: 'thorn', speed: 540 }, tags: ['fey'],
    abil: { id: 'volley', cd: 8, n: 3 } });
  def('mirror_knight', { name: 'Mirror Knight', grp: 'line', u: 0, hp: 500, dmg: 28, cd: 1.2, speed: 64, armor: 45, r: 12.5, mass: 2.2, shape: 'sword', color: '#d0e8f0', thorns: 0.3, tags: ['fey'] });
  def('dream_stalker', { name: 'Dream Stalker', grp: 'flank', u: 1, hp: 165, dmg: 25, cd: 0.9, speed: 102, r: 10, mass: 0.9, dodge: 0.25, shape: 'dagger', color: '#b87ad8', prefer: 'back', tags: ['fey'],
    abil: { id: 'backstab', cd: 7, crit: 2.2, flank: 1.4 } });
  def('enchantress', { name: 'Enchantress', grp: 'support', u: 1, hp: 200, dmg: 20, cd: 1.5, range: 240, speed: 60, r: 10.5, mass: 1, dtype: 'magic', shape: 'staff', color: '#f0a0d8', proj: { kind: 'arcane', speed: 460 }, tags: ['fey', 'caster'],
    abils: [{ id: 'curse', name: 'Bewitch', cd: 8, weak: 0.6, dur: 5, range: 270 }, { id: 'heal', cd: 5, amt: 90, range: 240 }] });
  def('briar_hulk', { name: 'Briar Hulk', grp: 'heavy', u: 2, hp: 860, dmg: 38, cd: 1.8, speed: 50, armor: 20, r: 24, mass: 9, shape: 'tree', color: '#3a8a5a', cleave: 44, thorns: 0.3, regen: 0.008, tags: ['fey', 'large'],
    abil: { id: 'roots', cd: 11, dmg: 20, aoe: 90, dur: 2, range: 240 } });
  def('hour_weaver', { name: 'Hour Weaver', grp: 'support', u: 3, hp: 660, dmg: 28, cd: 1.6, range: 220, speed: 46, armor: 15, r: 20, mass: 5, dtype: 'magic', shape: 'staff', color: '#70e0d0', proj: { kind: 'arcane', speed: 440, r: 6 }, tags: ['fey', 'large', 'caster'],
    abil: { id: 'timewarp', cd: 12, r: 140, dur: 4, slow: 0.45, haste: 1.3, range: 300 } });
  def('glass_stag', { name: 'Glass Stag', grp: 'heavy', u: 3, hp: 1400, dmg: 60, cd: 1.9, speed: 80, armor: 35, r: 26, mass: 10, shape: 'beast', color: '#c8f0f8', cleave: 46, onHit: { knock: 260 }, tags: ['fey', 'beast', 'large'],
    abil: { id: 'charge', cd: 9, speed: 400, dist: 340, mul: 1.6, knock: 340, min: 90, max: 400 } });
  def('glass_queen', { name: 'Ysolde, the Glass Queen', boss: true, bm: 0.8, hp: 11500, dmg: 90, cd: 1.5, range: 280, speed: 56, armor: 35, r: 32, mass: 14, dtype: 'magic', shape: 'wing', color: '#e0f4ff', proj: { kind: 'arcane', speed: 520, r: 6 }, thorns: 0.2, tags: ['fey', 'caster', 'large'], immune: ['fear', 'silence'],
    enrage: { at: 0.4, as: 1.4 },
    abils: [{ id: 'beam', name: 'Prism Ray', cd: 7, dmg: 105, len: 560, width: 50, delay: 1.0, kind: 'ice' },
      { id: 'prison', name: 'Glass Cage', cd: 12, n: 5, dur: 3 },
      { id: 'callhelp', cd: 13, types: ['shardling', 'shardling', 'shardling', 'dream_stalker', 'shardling', 'briar_archer'], n: 7 },
      { id: 'timewarp', cd: 14, r: 170, dur: 4, slow: 0.5, haste: 1.3, range: 420 }] });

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
  // what the bare stats miss, weighed in staged fights (2026-12-20): foes who shoot or cast from behind the line are worth
  // more than their numbers say, and the cheap melee crowding in at the front less (they get in each other's way and die
  // to every sweep). A foe's own cm (in powerOf) settles what is left of it.
  const PRICE = { swarm: 0.6, line: 0.8, flank: 0.85, heavy: 1 };
  function priceOf(d) { return d.range > 60 ? 1.2 : (PRICE[d.grp] || 1); }
  for (const id in E) {
    const d = E[id];
    d.abils = d.abils || (d.abil ? [d.abil] : []);
    d.tags = d.tags || [];
    if (d.r >= 18 && d.tags.indexOf('large') < 0) d.tags.push('large');
    d.r = Math.round(d.r * G.BODY * 10) / 10;                       // bodies are drawn and collide at this size
    G.growGeom(d, true);                                                // areas, sweeps, reach and shoves grow with the bodies (js/data_units.js)
    d.dtype = d.dtype || 'phys';
    d.range = d.range || 0;
    d.armor = d.armor || 0;
    d.role = d.range > 60 ? (d.tags.indexOf('caster') >= 0 ? 'caster' : 'ranged') : (d.grp === 'flank' ? 'skirm' : 'melee');
    d.cost = Math.max(0.8, Math.round(G.powerOf(d) * 0.128 * (d.boss ? 1 : Math.sqrt(FOE.hp * FOE.dmg) * priceOf(d)) * 10) / 10);
  }

  // ---------------- champion affixes (procedural mini-bosses) ----------------
  // what a champion has over an ordinary foe of its kind: health and damage. A giant's strength is all in one body that hits at full strength until it
  // falls, so it gets less (user, 2026-12-21: warbands led by one were far deadlier than any other on the same road)
  const CHAMP = { hp: 3, dmg: 1.45 }, GIANT = { hp: 1.8, dmg: 1.16 }, BRUTE = { hp: 1.5, dmg: 1.1 }, HULK = { hp: 2.2, dmg: 1.25 };
  const GIANTS = { ogre: BRUTE, frost_giant: BRUTE, sandstone_colossus: BRUTE, dune_wurm: BRUTE, magma_golem: BRUTE, demon_brute: GIANT, cloud_giant: GIANT, thunderbird: GIANT, blight_hulk: HULK };
  G.champOf = function (d) { return GIANTS[d.id] || CHAMP; };
  G.AFFIXES = [
    { id: 'hulking', name: 'Hulking', hp: 1.5, r: 1.15, knock: 200 },
    { id: 'vampiric', name: 'Vampiric', lifesteal: 0.8, as: 1.25 },
    { id: 'frenzied', name: 'Frenzied', as: 1.5 },
    { id: 'warded', name: 'Warded', guard: 0.5 },
    { id: 'venomous', name: 'Venomous', onHit: { poison: [6, 4] } },
    { id: 'blazing', name: 'Blazing', onHit: { burn: [6, 4] } },
    { id: 'frost', name: 'Frostbound', hp: 1.25, onHit: { slow: [0.5, 2], stun: [0.25, 0.8] } },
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
      enemies: ['cultist', 'imp', 'hellhound', 'flame_elemental', 'warlock', 'succubus', 'demon_brute', 'magma_golem'], boss: 'pit_lord', tm: 0.82,
      hazard: { kind: 'vent', every: [8, 14], r: 72, warn: 1.7, dmg: 10, pct: 0.14, burn: [3, 3, 0.03] } },
    { id: 'blight', name: 'The Blight', sub: 'Where the world ends, and something else begins.',
      ground: '#2c2438', ground2: '#362c44', road: '#4a4058', deco: ['#201a2a', '#5a3a7a', '#18121e'], tree: '#3a2a52', rock: '#4a4460',
      enemies: ['blightling', 'void_spitter', 'corrupted_knight', 'void_stalker', 'whisperer', 'abomination', 'rift_horror', 'blight_hulk'], boss: 'hollow_titan',
      hazard: { kind: 'rift', every: [10, 16], r: 125, warn: 1.5, dmg: 6, pct: 0.09, pull: 420 } },
  ];
  G.BIOMES.forEach((b, i) => { b.idx = i; b.enemies.forEach(id => { E[id].biome = i; }); E[b.boss].biome = i; });

  // The other land of each pair. A march meets one of the two at each step, chosen by chance when it sets out;
  // a second cycle walks the ones the first did not. kin: the land whose small scenery habits (and music) it shares.
  G.BIOMES_ALT = [
    { id: 'coast', kin: 'greenwood', name: 'The Amber Coast', sub: 'Wreckers light false beacons along the cliff road.', lord: '#7ad0e8',
      ground: '#7a8a4a', ground2: '#8a9a54', road: '#c8b684', deco: ['#5a7a3a', '#a8b060', '#c8b878'], tree: '#4a7a3a', rock: '#9a9488',
      enemies: ['wrecker', 'smuggler', 'mastiff', 'rock_crab', 'harpooner', 'bosun', 'corsair', 'tide_witch'], boss: 'wrecker_queen',
      hazard: null },
    { id: 'sporewood', kin: 'gloomweald', name: 'The Sporewood', sub: 'Everything here is rotting, and all of it is alive.', lord: '#e080c0',
      ground: '#3a3044', ground2: '#443a50', road: '#5e5260', deco: ['#5a3a6a', '#7a5a8a', '#2a2234'], tree: '#5a2a5a', rock: '#5a5060',
      enemies: ['sporeling', 'myconid', 'puffcap', 'gas_bloat', 'lantern_moth', 'mold_stalker', 'rot_shambler', 'elder_cap'], boss: 'spore_tyrant',
      hazard: { kind: 'spores', name: 'Spore clouds', every: [9, 16], r: 70, warn: 1.4, silence: 3, slow: [0.3, 4] } },
    { id: 'steppe', kin: 'greenwood', name: 'The Red Steppe', sub: 'Grass to the sky, and riders on every ridge.', lord: '#ffb060',
      ground: '#8a7a40', ground2: '#96864a', road: '#a8885a', deco: ['#a89648', '#6a6a34', '#b8a858'], tree: '#6a5a34', rock: '#8a7a6a',
      enemies: ['jackal_raider', 'jackal_archer', 'hyena', 'bone_reader', 'steppe_pikeman', 'horse_archer', 'steppe_lancer', 'wind_caller', 'thunderhorn'], boss: 'steppe_khan',
      hazard: { kind: 'grassfire', name: 'Grass fires', every: [10, 18], r: 80, warn: 1.5, dmg: 3, pct: 0.04, burn: [2, 4, 0.02] } },
    { id: 'ruins', kin: 'barrow', name: 'The Iron Ruins', sub: 'An empire fell here. Its soldiers were never told.', lord: '#ffc880',
      ground: '#55574a', ground2: '#5f6152', road: '#7a7468', deco: ['#44463a', '#6e7060', '#34362c'], tree: '#3a3a30', rock: '#8a8478',
      enemies: ['scrap_walker', 'bolt_thrower', 'rust_legionary', 'blade_spinner', 'mad_artificer', 'arc_spark', 'furnace_priest', 'clockwork_charger', 'siege_automaton'], boss: 'iron_magister',
      hazard: { kind: 'wards', name: 'Old wards', every: [9, 15], r: 62, warn: 1.8, dmg: 6, pct: 0.09, stun: 1.0 } },
    { id: 'dunes', kin: 'steppe', name: 'The Scorched Dunes', sub: 'No shade, no water, and the sand moves.', lord: '#ffd860', tm: 1.1,
      ground: '#d0b070', ground2: '#dcbc7c', road: '#e8d098', deco: ['#b89858', '#e4c888', '#a88848'], tree: '#7a6a44', rock: '#b89870',
      enemies: ['dune_raider', 'javelineer', 'jackal', 'scorpion', 'vulture', 'dune_lancer', 'sun_priest', 'sandstone_colossus', 'dune_wurm'], boss: 'buried_king',
      hazard: { kind: 'sinkhole', name: 'Sinkholes', every: [12, 20], r: 110, warn: 1.7, dmg: 5, pct: 0.07, root: 1.5, pull: 320 } },
    { id: 'peaks', kin: 'barrow', name: 'The Shattered Peaks', sub: 'The storm never leaves. It has a master.', lord: '#8ab8ff',
      ground: '#4a4e5e', ground2: '#565a6a', road: '#70727e', deco: ['#3a3e4e', '#6a6e80', '#2a2c38'], tree: '#34363e', rock: '#7a7e8e',
      enemies: ['storm_zealot', 'spark_sprite', 'cliff_lynx', 'gale_elemental', 'storm_shaman', 'sky_siren', 'cloud_giant', 'thunderbird'], boss: 'storm_tyrant',
      hazard: { kind: 'lightning', name: 'Lightning', every: [8, 14], r: 62, warn: 1.3, dmg: 12, pct: 0.13, stun: 0.8, air: true } },
    { id: 'garden', kin: 'blight', name: 'The Glass Garden', sub: 'Beautiful, endless, and it does not want you to leave.', lord: '#a8f0ff',
      ground: '#2a4a4a', ground2: '#325656', road: '#6a8a8a', deco: ['#3a6a62', '#70c0b8', '#1e3636'], tree: '#3a7a7a', rock: '#7ab0b8',
      enemies: ['shardling', 'briar_archer', 'mirror_knight', 'dream_stalker', 'enchantress', 'briar_hulk', 'hour_weaver', 'glass_stag'], boss: 'glass_queen',
      hazard: { kind: 'glamour', name: 'Glamours', every: [10, 16], r: 105, warn: 1.5, dmg: 5, pct: 0.08, fear: 1.5, silence: 3 } },
  ];
  G.BIOMES_ALT.forEach((b, i) => { b.idx = G.BIOMES.length + i; b.slot = i; b.alt = true; b.enemies.forEach(id => { E[id].biome = b.idx; }); E[b.boss].biome = b.idx; });
  G.BIOMES.forEach((b, i) => { b.slot = i; });
  G.LANDS = G.BIOMES.concat(G.BIOMES_ALT);
  // the bodies grew by half: a land's hazards cover a third more ground (the posts grew that much) and pull a quarter harder
  for (const b of G.LANDS) { const h = b.hazard; if (h && !h.grown) { h.grown = true; h.r = Math.round(h.r * G.GROW.post); if (h.pull) h.pull = Math.round(h.pull * G.GROW.shove); } }
  for (const a of G.AFFIXES) { if (a.knock) a.knock = Math.round(a.knock * G.GROW.shove); if (a.aura && a.aura.r) a.aura.r = Math.round(a.aura.r * G.GROW.foe); }
  // which land a march is in: step is run.biome (it counts lords slain), lands the run's own choice of each pair
  // lock (a testing aid, set from the dev menu): 'old' or 'new' keeps a whole march, every cycle of it, to one set of lands
  G.landAt = function (step, lands, lock) {
    const n = G.BIOMES.length, s = ((step % n) + n) % n, cyc = Math.floor(step / n);
    if (lock === 'old') return G.BIOMES[s];
    if (lock === 'new') return G.BIOMES_ALT[s];
    return ((((lands && lands[s]) || 0) + cyc) % 2) ? G.BIOMES_ALT[s] : G.BIOMES[s];
  };

})(typeof window !== 'undefined' ? window : globalThis);
