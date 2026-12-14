// NO ROAD BACK - player unit roster (48 recruitable units + summons)
(function (root) {
  'use strict';
  const G = root.G || (root.G = {});
  const T = G.UNITS = {};
  const SIZE = G.UNIT_SIZE = 1.2;
  // ordinary soldiers grow by a fifth; the already huge grow less, so they still fit a post in the column
  G.sizeUp = function (r) { return Math.round((r <= 16 ? r * SIZE : 16 * SIZE + (r - 16) * 0.9) * 10) / 10; };      // every body on the field is drawn (and collides) this much larger than its listed radius
  function def(id, o) { o.id = id; o.side = 0; o.r = G.sizeUp(o.r); T[id] = o; return o; }

  G.TIERS = [null,
    { name: 'Common', color: '#b9bcc2' },
    { name: 'Uncommon', color: '#62c46e' },
    { name: 'Rare', color: '#4f9bf0' },
    { name: 'Epic', color: '#b672ea' },
    { name: 'Legendary', color: '#f2a531' },
    { name: 'Ancient', color: '#ff5a6a' }];      // only met from the second cycle of lands on
  G.ROLE_NAMES = { tank: 'Guardian', melee: 'Infantry', skirm: 'Skirmisher', cav: 'Charger', ranged: 'Marksman', caster: 'Caster', support: 'Support', siege: 'Siege' };

  // ---------------- Tier 1: Common ----------------
  def('militia', { name: 'Militia', tier: 1, cost: 28, role: 'melee', hp: 72, dmg: 8, cd: 1.0, speed: 62, armor: 5, r: 10, mass: 1,
    shape: 'sword', color: '#9fb0c0', pack: { per: 0.04, max: 0.4 },
    desc: 'Cheap, steady infantry.', adesc: 'Shoulder to Shoulder: +4% damage for every other soldier in the squad (max +40%).' });
  def('spearman', { name: 'Spearman', tier: 1, cost: 36, role: 'melee', hp: 78, dmg: 11, cd: 1.3, reach: 26, speed: 58, armor: 8, r: 10, mass: 1.1,
    shape: 'spear', color: '#b5a67a', antiLarge: 1.6, brace: true,
    desc: 'Long reach lets him strike from behind the first rank.', adesc: 'Brace: breaks enemy charges on contact and deals +60% damage to large foes and riders.' });
  def('shieldbearer', { name: 'Shieldbearer', tier: 2, cost: 68, role: 'tank', hp: 140, dmg: 7, cd: 1.2, speed: 52, armor: 35, r: 11, mass: 1.9,
    shape: 'shield', color: '#7f95ad', abil: { id: 'shieldwall', cd: 11, dur: 4, r: 110, taunt: 3 },
    desc: 'Holds the line and blocks arrows with his body.', adesc: 'Shield Wall: takes 60% less damage for 4s and taunts nearby enemies.' });
  def('archer', { name: 'Archer', tier: 1, cost: 40, role: 'ranged', hp: 50, dmg: 9, cd: 1.3, range: 250, speed: 58, armor: 0, r: 9.5, mass: 0.9,
    shape: 'bow', color: '#8fbf7a', proj: { kind: 'arrow', speed: 560 }, abil: { id: 'volley', cd: 8, n: 3 },
    desc: 'Reliable ranged damage from the back rows.', adesc: 'Volley: looses 3 extra arrows at random enemies in range.' });
  def('slinger', { name: 'Slinger', tier: 1, cost: 26, role: 'ranged', hp: 42, dmg: 6, cd: 0.95, range: 175, speed: 64, armor: 0, r: 9, mass: 0.8,
    shape: 'sling', color: '#c9b48a', proj: { kind: 'stone', speed: 480 }, onHit: { stun: [0.15, 0.6] },
    desc: 'Short range, quick hands, cheap as dirt.', adesc: 'Concussive Shot: 15% chance to daze the target for 0.6s.' });
  def('acolyte', { name: 'Acolyte', tier: 1, cost: 45, role: 'support', hp: 48, dmg: 4, cd: 1.5, range: 170, speed: 56, armor: 0, r: 9.5, mass: 0.9, dtype: 'magic',
    shape: 'holy', color: '#f1e3a0', proj: { kind: 'orb', speed: 380 }, abil: { id: 'heal', cd: 3.2, amt: 15, range: 200 },
    desc: 'A novice healer. Mends wounds in battle, but not scars.', adesc: 'Mend: heals the most wounded ally in range.' });
  def('hound', { name: 'War Hound', tier: 1, cost: 24, role: 'skirm', hp: 46, dmg: 7, cd: 0.7, speed: 108, armor: 0, r: 8, mass: 0.7,
    shape: 'beast', color: '#a9825c', onHit: { slow: [0.3, 1.5] }, prefer: 'back', tags: ['beast'],
    desc: 'Fast and vicious. Runs down archers and casters.', adesc: 'Harry: bites slow the target by 30%.' });

  def('levy', { tier: 1, name: 'Levy Guard', cost: 34, role: 'tank', hp: 114, dmg: 7, cd: 1.2, speed: 54, armor: 20, r: 10.5, mass: 1.5, shape: 'shield', color: '#8a9a7a', brace: true,
    desc: 'A farmhand behind a borrowed shield. Holds a place in the line.', adesc: 'Brace: stops a charge dead on contact.' });
  def('torchbearer', { tier: 1, name: 'Torchbearer', cost: 30, role: 'melee', hp: 70, dmg: 8, cd: 1.05, speed: 64, armor: 0, r: 9.5, mass: 0.9, shape: 'sword', color: '#d8803a', onHit: { burn: [4, 3] },
    desc: 'Carries the fire. Whatever he hits keeps burning.', adesc: 'On hit: sets the enemy burning for 3s.' });
  def('hedgemage', { tier: 1, name: 'Hedge Mage', cost: 40, role: 'caster', hp: 50, dmg: 10, cd: 1.5, range: 205, speed: 54, armor: 0, r: 9.5, mass: 0.9, dtype: 'magic', shape: 'staff', color: '#9a8ad0', proj: { kind: 'arcane', speed: 400, aoe: 32 },
    desc: 'Half-taught and wholly dangerous. Cheap magic for the back rank.', adesc: 'Arcane Burst: every bolt bursts, hurting the enemies beside its target.' });
  def('outrider', { tier: 1, name: 'Outrider', cost: 46, role: 'cav', hp: 100, dmg: 11, cd: 1.15, speed: 104, armor: 8, r: 12, mass: 2, shape: 'lance', color: '#b89a6a', tags: ['cav'], abil: { id: 'charge', cd: 10, speed: 400, dist: 280, mul: 2.0, knock: 160, min: 90, max: 360 },
    desc: 'A light horseman on a borrowed nag. Fast, and not much else.', adesc: 'Charge: rides through the enemy line, striking everything in the way.' });

  // ---------------- Tier 2: Uncommon ----------------
  def('chirurgeon', { tier: 2, name: 'Field Surgeon', cost: 80, role: 'support', hp: 60, dmg: 5, cd: 1.5, range: 170, speed: 56, armor: 0, r: 9.5, mass: 0.9, dtype: 'magic', shape: 'holy', color: '#d8e8e0', proj: { kind: 'orb', speed: 380 }, abil: { id: 'purify', cd: 9, r: 150, amt: 12 },
    desc: 'Steady hands, strong spirits and a bone saw.', adesc: 'Purge: nearby allies shake off burning, poison, slows, stuns and fear, and are healed a little.' });
  def('warox', { tier: 2, name: 'War Ox', cost: 88, role: 'tank', hp: 310, dmg: 15, cd: 1.6, speed: 58, armor: 14, r: 22, mass: 6, wide: true, shape: 'beast', color: '#8a6a4a', onHit: { knock: 140 }, immune: ['knock'], tags: ['beast', 'large'],
    desc: 'A ton of bad temper in a padded coat. Stands across two posts.', adesc: 'On hit: tosses its victim back down the road. Cannot be knocked back.' });
  def('sellogre', { tier: 2, name: 'Ogre Sellsword', cost: 92, role: 'melee', hp: 330, dmg: 24, cd: 1.9, speed: 52, armor: 8, r: 23, mass: 7, wide: true, shape: 'giant', color: '#a89068', cleave: 30, tags: ['large'],
    desc: 'Works for meat. Hits two or three men at a time.', adesc: 'Cleave: every swing hits the enemies beside its target.' });
  def('swordsman', { name: 'Swordsman', tier: 2, cost: 65, role: 'melee', hp: 112, dmg: 13, cd: 1.0, speed: 60, armor: 18, r: 10.5, mass: 1.2,
    shape: 'sword', color: '#6f8fc4', riposte: 0.3,
    desc: 'Well-drilled man-at-arms.', adesc: 'Riposte: 30% chance to strike back instantly when hit in melee.' });
  def('crossbowman', { name: 'Crossbowman', tier: 2, cost: 70, role: 'ranged', hp: 62, dmg: 26, cd: 2.3, range: 285, speed: 54, armor: 5, r: 10, mass: 1,
    shape: 'xbow', color: '#7aa37a', proj: { kind: 'bolt', speed: 720, pierce: 1, apierce: 0.5 },
    desc: 'Slow, heavy bolts that punch through armor.', adesc: 'Piercing Bolt: bolts ignore 50% armor and pass through to a second enemy.' });
  def('berserker', { name: 'Berserker', tier: 2, cost: 75, role: 'melee', hp: 105, dmg: 14, cd: 1.0, speed: 72, armor: 0, r: 10.5, mass: 1.1,
    shape: 'axe', color: '#c46a4a', cleave: 26, frenzy: 1.0,
    desc: 'Unarmored and furious. Every swing cleaves.', adesc: 'Frenzy: attacks up to 100% faster as his health drops. Attacks hit all enemies around the target.' });
  def('rogue', { name: 'Rogue', tier: 2, cost: 70, role: 'skirm', hp: 66, dmg: 12, cd: 0.8, speed: 88, armor: 0, r: 9.5, mass: 0.9,
    shape: 'dagger', color: '#7d6a8f', prefer: 'busy', abil: { id: 'backstab', cd: 6, crit: 2.5, flank: 1.6 },
    desc: 'Fights dirty: works around the melee and knifes whoever is looking the other way.', adesc: 'Backstab: a vicious strike for 250% damage - 400% if the victim is busy fighting someone else.' });
  def('pyromancer', { name: 'Pyromancer', tier: 2, cost: 85, role: 'caster', hp: 50, dmg: 10, cd: 1.6, range: 235, speed: 54, armor: 0, r: 9.5, mass: 0.9, dtype: 'magic',
    shape: 'staff', color: '#ee7a3a', proj: { kind: 'fire', speed: 420 }, abil: { id: 'fireball', cd: 6.5, dmg: 26, aoe: 62, burn: [5, 3], range: 260 },
    desc: 'Burns clustered enemies to cinders.', adesc: 'Fireball: explodes in an area and sets enemies ablaze.' });
  def('frostwitch', { name: 'Frost Witch', tier: 2, cost: 85, role: 'caster', hp: 50, dmg: 9, cd: 1.5, range: 225, speed: 54, armor: 0, r: 9.5, mass: 0.9, dtype: 'magic',
    shape: 'staff', color: '#7fd0ee', proj: { kind: 'ice', speed: 440 }, onHit: { slow: [0.2, 1] }, abil: { id: 'frost', cd: 8, dmg: 14, aoe: 80, slow: [0.5, 3], range: 250 },
    desc: 'Slows whole packs to a crawl.', adesc: 'Frost Burst: chills an area, slowing enemies by 50% for 3s.' });
  def('cleric', { name: 'Cleric', tier: 2, cost: 90, role: 'support', hp: 85, dmg: 8, cd: 1.4, range: 150, speed: 56, armor: 12, r: 10, mass: 1.1, dtype: 'magic',
    shape: 'holy', color: '#f5d97a', proj: { kind: 'orb', speed: 400 }, abil: { id: 'healpulse', cd: 7, amt: 20, r: 130 },
    desc: 'Battle chaplain. Heals everyone standing near him.', adesc: 'Prayer of Mending: heals all allies within a wide radius.' });
  def('bard', { name: 'Bard', tier: 2, cost: 75, role: 'support', hp: 55, dmg: 6, cd: 1.2, range: 185, speed: 60, armor: 0, r: 9.5, mass: 0.9,
    shape: 'lute', color: '#e58fc4', proj: { kind: 'note', speed: 420 }, aura: { r: 140, as: 0.15 }, abil: { id: 'warsong', cd: 14, r: 190, haste: 1.3, dur: 4 },
    desc: 'Keeps the march in step. Position him among your fighters.', adesc: 'Marching Tune: allies nearby attack 15% faster. Crescendo: briefly hastens everyone around him.' });
  def('halberdier', { name: 'Halberdier', tier: 2, cost: 72, role: 'melee', hp: 96, dmg: 16, cd: 1.45, reach: 30, speed: 56, armor: 14, r: 10.5, mass: 1.2,
    shape: 'halberd', color: '#a3906a', cleave: 24, antiLarge: 1.5,
    desc: 'Sweeping polearm strikes from the second rank.', adesc: 'Sweep: long-reach attacks hit several enemies and deal +50% to large foes.' });
  def('bannerman', { name: 'Standard Bearer', tier: 2, cost: 70, role: 'support', hp: 95, dmg: 7, cd: 1.3, speed: 56, armor: 15, r: 10.5, mass: 1.2,
    shape: 'banner', color: '#d94f4f', aura: { r: 150, dmg: 0.12, armor: 8 },
    desc: 'Carries the colours. Barely fights, but everyone near him fights harder.', adesc: 'Rallying Standard: allies nearby deal +12% damage and gain +8 armor.' });
  def('apprentice', { name: 'Apprentice', tier: 2, cost: 60, role: 'support', hp: 52, dmg: 8, cd: 1.5, range: 215, speed: 54, armor: 0, r: 9.5, mass: 0.9, dtype: 'magic',
    shape: 'staff', color: '#b9a5ee', proj: { kind: 'arcane', speed: 460 }, aura: { r: 140, acd: 0.2 },
    desc: 'Casts little himself, but feeds power to everyone around him. Post him among soldiers with abilities.', adesc: 'Attunement: the abilities of allies nearby recharge 20% faster.' });

  // ---------------- Tier 3: Rare ----------------
  def('knight', { name: 'Knight', tier: 3, cost: 150, role: 'cav', hp: 195, dmg: 24, cd: 1.3, speed: 96, armor: 35, r: 13.5, mass: 3,
    shape: 'lance', color: '#c9d2e8', tags: ['cav'], abil: { id: 'charge', cd: 9, speed: 430, dist: 330, mul: 2.4, knock: 300, min: 90, max: 400 },
    desc: 'Heavy cavalry. Smashes through formations.', adesc: 'Lance Charge: gallops through enemies, dealing heavy damage and hurling them aside.' });
  def('paladin', { name: 'Paladin', tier: 3, cost: 160, role: 'tank', hp: 205, dmg: 15, cd: 1.2, speed: 56, armor: 40, r: 11.5, mass: 2,
    shape: 'hammer', color: '#f0e6b8', aura: { r: 130, armor: 10 }, vsTag: { undead: 1.5, demon: 1.5 }, abil: { id: 'consecrate', cd: 12, r: 105, heal: 0.12, dmg: 34 },
    desc: 'Holy bulwark. Bane of the dead and the damned.', adesc: 'Consecrate: a burst of holy light heals the allies around him for 12% and smites the enemies there. Nearby allies gain +10 armor.' });
  def('ranger', { name: 'Ranger', tier: 3, cost: 140, role: 'ranged', hp: 76, dmg: 20, cd: 1.4, range: 330, speed: 62, armor: 3, r: 9.5, mass: 0.9, crit: 0.1,
    shape: 'bow', color: '#4f9a5c', proj: { kind: 'arrow', speed: 660 }, abil: { id: 'aimed', cd: 6, mul: 3.5, range: 430 },
    desc: 'Master archer with enormous reach.', adesc: 'Aimed Shot: an unerring arrow that arcs over the melee into the most dangerous enemy.' });
  def('stormcaller', { name: 'Stormcaller', tier: 3, cost: 150, role: 'caster', hp: 66, dmg: 14, cd: 1.5, range: 240, speed: 54, armor: 0, r: 9.5, mass: 0.9, dtype: 'magic',
    shape: 'staff', color: '#74a8ff', proj: { kind: 'spark', speed: 600 }, abil: { id: 'chain', cd: 5.5, dmg: 26, n: 5, jump: 130, fall: 0.85, range: 270 },
    desc: 'Lightning leaps from foe to foe.', adesc: 'Chain Lightning: strikes a target and arcs to 4 more enemies nearby.' });
  def('necromancer', { name: 'Gravecaller', tier: 3, cost: 150, role: 'caster', hp: 66, dmg: 11, cd: 1.5, range: 220, speed: 52, armor: 0, r: 9.5, mass: 0.9, dtype: 'magic',
    shape: 'staff', color: '#8a7ab0', proj: { kind: 'shadow', speed: 420 }, abil: { id: 'summon', cd: 5.5, type: 'skeleton_ally', n: 1, max: 4, life: 26 },
    desc: 'A hedge necromancer on your payroll. Don\'t ask.', adesc: 'Raise Dead: calls up skeleton thralls (up to 4) that fight until the battle ends.' });
  def('druid', { name: 'Druid', tier: 3, cost: 145, role: 'support', hp: 88, dmg: 10, cd: 1.4, range: 200, speed: 56, armor: 5, r: 10, mass: 1, dtype: 'magic',
    shape: 'staff', color: '#6fbf62', proj: { kind: 'thorn', speed: 440 }, aura: { r: 150, regen: 0.012 }, abil: { id: 'roots', cd: 10, dmg: 12, aoe: 85, dur: 2.5, range: 240 },
    desc: 'Nature\'s warden. Roots foes in place and keeps allies alive.', adesc: 'Entangle: roots enemies in an area. Regrowth: nearby allies slowly regenerate in battle.' });
  def('alchemist', { name: 'Alchemist', tier: 3, cost: 135, role: 'ranged', hp: 70, dmg: 16, cd: 1.9, range: 215, speed: 56, armor: 0, r: 9.5, mass: 0.9,
    shape: 'bomb', color: '#b6d943', proj: { kind: 'bomb', speed: 300, lob: true, aoe: 44, knock: 90 }, abil: { id: 'acid', cd: 9, aoe: 70, dur: 5, vuln: 1.25, dmg: 16, poison: [4, 5], range: 240 },
    desc: 'Lobs explosive flasks over the front line.', adesc: 'Bombs explode in an area. Acid Flask: those it splashes are poisoned and take +25% damage for 5s.' });
  def('ballista', { name: 'Ballista', tier: 3, cost: 150, role: 'siege', hp: 125, dmg: 62, cd: 4.0, range: 430, speed: 34, armor: 10, r: 14, mass: 3,
    shape: 'ballista', color: '#9a7b55', proj: { kind: 'ballista', speed: 820, pierce: 99, apierce: 0.5, knock: 160, r: 6 },
    desc: 'Crewed siege engine. Slow to load, devastating down a lane.', adesc: 'Impale: bolts pierce every enemy in a line, ignoring 50% armor and knocking them back.' });
  def('monk', { name: 'Monk', tier: 3, cost: 130, role: 'melee', hp: 102, dmg: 11, cd: 0.55, speed: 88, armor: 0, r: 9.5, mass: 1, dodge: 0.3,
    shape: 'fist', color: '#e0a040', abil: { id: 'palm', cd: 6, mul: 2.2, knock: 340, stun: 1.0 },
    desc: 'A blur of fists. Hard to hit.', adesc: 'Dodges 30% of attacks. Palm Strike: stuns and launches the target away.' });
  def('ironbreaker', { name: 'Ironbreaker', tier: 3, cost: 155, role: 'tank', hp: 235, dmg: 14, cd: 1.3, speed: 46, armor: 55, r: 11, mass: 3.4,
    shape: 'hammer', color: '#8d8f98', immune: ['knock'], abil: { id: 'slam', cd: 9, r: 85, mul: 1.2, stun: 1.2, knock: 60 },
    desc: 'Dwarf in a walking fortress of plate. Cannot be shoved.', adesc: 'Ground Slam: stuns every enemy around him. Immune to knockback.' });
  def('beastmaster', { name: 'Beastmaster', tier: 3, cost: 145, role: 'ranged', hp: 92, dmg: 13, cd: 1.4, range: 195, speed: 60, armor: 5, r: 10, mass: 1,
    shape: 'spear', color: '#b0763a', proj: { kind: 'javelin', speed: 500 }, companion: 'boar_ally',
    desc: 'Fights alongside a great boar that returns for every battle.', adesc: 'Companion: a war boar joins each battle.' });
  def('witchhunter', { name: 'Witch Hunter', tier: 3, cost: 135, role: 'ranged', hp: 80, dmg: 18, cd: 1.6, range: 265, speed: 60, armor: 5, r: 9.5, mass: 1,
    shape: 'gun', color: '#5a5f6e', proj: { kind: 'shot', speed: 900 }, vsTag: { caster: 1.6, summon: 1.6, undead: 1.25, demon: 1.25 }, abil: { id: 'silence', cd: 7, mul: 2.5, dur: 5, range: 340 },
    desc: 'Hunts spellcasters and their creatures.', adesc: 'Silver Shot: a heavy shot that silences an enemy caster for 5s. +60% damage to casters and summons.' });
  def('runesmith', { name: 'Runesmith', tier: 3, cost: 140, role: 'support', hp: 112, dmg: 10, cd: 1.3, range: 140, speed: 50, armor: 25, r: 10.5, mass: 1.6, dtype: 'magic',
    shape: 'rune', color: '#5fd0c8', proj: { kind: 'rune', speed: 420 }, abil: { id: 'runeshield', cd: 4.5, cut: 0.35, dur: 5, range: 230 },
    desc: 'Dwarven rune-priest. His runes turn skin to stone for a few breaths.', adesc: 'Rune of Stone: the ally in most danger takes 35% less damage for 5s.' });

  def('stalker', { tier: 3, name: 'Stalker', cost: 138, role: 'skirm', hp: 86, dmg: 17, cd: 0.9, speed: 92, armor: 3, r: 9.5, mass: 0.9, dodge: 0.15, shape: 'dagger', color: '#6a7a4a', prefer: 'weak', abil: { id: 'mark', cd: 8, range: 340, vuln: 1.3, dur: 6 },
    desc: 'Picks the one that matters and makes sure everyone knows it.', adesc: 'Mark for Death: the strongest enemy in reach takes 30% more damage from every source for 6s.' });
  def('direbear', { tier: 3, name: 'Dire Bear', cost: 150, role: 'melee', hp: 350, dmg: 22, cd: 1.3, speed: 78, armor: 10, r: 22, mass: 6, wide: true, shape: 'beast', color: '#5a4030', cleave: 28, tags: ['beast', 'large'], abil: { id: 'slam', cd: 9, r: 80, mul: 1.1, stun: 0.8, knock: 120 },
    desc: 'Raised from a cub by someone who is no longer with us.', adesc: 'Maul: rears and comes down on everything around it, stunning for 0.8s.' });
  def('troll', { tier: 3, name: 'Bridge Troll', cost: 160, role: 'tank', hp: 440, dmg: 24, cd: 1.7, speed: 50, armor: 12, r: 23, mass: 7, wide: true, shape: 'giant', color: '#6a9a62', cleave: 26, regen: 0.02, tags: ['large'],
    desc: 'Paid in goats. Very hard to kill and slow to notice it is hurt.', adesc: 'Regenerates 2% of its health every second. Cleaves.' });
  def('drake', { tier: 3, name: 'Drake', cost: 170, role: 'melee', hp: 330, dmg: 21, cd: 1.3, speed: 96, armor: 18, r: 22, mass: 5, wide: true, flying: true, shape: 'dragon', color: '#c8862a', tags: ['beast', 'large'], abil: { id: 'breath', cd: 8, dmg: 34, len: 160, arc: 0.55, burn: [5, 3] },
    desc: 'A young dragon, barely the length of a wagon. It will grow no further on army rations.', adesc: 'Flying. Fire Breath: a short cone of flame that leaves its victims burning.' });

  // ---------------- Tier 4: Epic ----------------
  def('cataphract', { tier: 4, name: 'Cataphract', cost: 275, role: 'cav', hp: 400, dmg: 30, cd: 1.3, speed: 90, armor: 55, r: 14, mass: 4.5, shape: 'lance', color: '#b8a050', immune: ['knock'], tags: ['cav'], abil: { id: 'charge', cd: 8, speed: 430, dist: 340, mul: 2.8, knock: 340, min: 90, max: 420 },
    desc: 'Horse and rider in one coat of scale. Nothing in the way stays in the way.', adesc: 'Charge: rides through the enemy line for 280% damage. Cannot be knocked back.' });
  def('mammoth', { tier: 4, name: 'War Mammoth', cost: 310, role: 'cav', hp: 760, dmg: 38, cd: 1.7, speed: 70, armor: 25, r: 26, mass: 11, wide: true, shape: 'beast', color: '#7a5a42', cleave: 40, onHit: { knock: 220 }, immune: ['knock', 'fear'], tags: ['beast', 'large', 'cav'], abil: { id: 'charge', cd: 11, speed: 330, dist: 300, mul: 2.2, knock: 380, min: 80, max: 380 },
    desc: 'The northmen ride them. The road shakes.', adesc: 'Trample: charges through the enemy line, hurling aside everything it touches. Cleaves.' });
  def('stormgiant', { tier: 4, name: 'Storm Giant', cost: 310, role: 'caster', hp: 520, dmg: 30, cd: 1.8, range: 260, speed: 50, armor: 15, r: 24, mass: 9, wide: true, dtype: 'magic', shape: 'giant', color: '#6a8ad8', proj: { kind: 'spark', speed: 640 }, tags: ['large'], abil: { id: 'chain', cd: 6, dmg: 44, n: 6, jump: 150, fall: 0.88, range: 290 },
    desc: 'Came down from the cloud line to see what the noise was.', adesc: 'Chain Lightning: leaps between up to 6 enemies.' });
  def('templar', { tier: 4, name: 'Templar', cost: 280, role: 'tank', hp: 360, dmg: 20, cd: 1.2, speed: 56, armor: 50, r: 11.5, mass: 2.4, shape: 'shield', color: '#e8e0d0', vsTag: { undead: 1.3, demon: 1.3 }, abil: { id: 'bulwark', cd: 12, r: 150, cut: 0.3, dur: 4 },
    desc: 'Sworn to stand between. Where he plants his shield, the line holds.', adesc: 'Bulwark: every ally nearby takes 30% less damage for 4s.' });
  def('plaguedoctor', { tier: 4, name: 'Plague Doctor', cost: 260, role: 'ranged', hp: 96, dmg: 14, cd: 1.6, range: 230, speed: 56, armor: 0, r: 9.5, mass: 0.9, shape: 'bomb', color: '#5a7a4a', proj: { kind: 'bomb', speed: 300, lob: true, aoe: 40, poison: [6, 4] }, abil: { id: 'acid', cd: 8, aoe: 85, dur: 6, vuln: 1.3, dmg: 20, poison: [9, 5], range: 260 },
    desc: 'He knows exactly what is in the flasks. That is the worrying part.', adesc: 'Miasma: a bursting flask that poisons an area and makes its victims take 30% more damage for 6s.' });
  def('valkyrie', { tier: 4, name: 'Valkyrie', cost: 285, role: 'skirm', hp: 240, dmg: 28, cd: 0.9, speed: 120, armor: 20, r: 12, mass: 1.6, flying: true, shape: 'wing', color: '#e8d8a0', prefer: 'back', abil: { id: 'dive', cd: 7, mul: 2.2, aoe: 50, stun: 0.6, range: 420, knock: 120 },
    desc: 'Chooses who falls. Mostly archers.', adesc: 'Flying. Skyfall: drops onto a distant marksman or caster for 220% damage.' });
  def('thornguard', { tier: 4, name: 'Thornguard', cost: 270, role: 'tank', hp: 420, dmg: 16, cd: 1.3, speed: 50, armor: 40, r: 11.5, mass: 2.6, shape: 'shield', color: '#4a7a3a', thorns: 0.4, immune: ['knock'], abil: { id: 'shieldwall', cd: 10, dur: 4, r: 130, taunt: 3.5 },
    desc: 'Armour grown, not forged. Striking it is a mistake.', adesc: 'Thorns: returns 40% of melee damage to the attacker. Shield Wall: taunts nearby enemies and takes 60% less damage for 4s.' });
  def('griffin', { name: 'Griffin Rider', tier: 4, cost: 280, role: 'cav', hp: 265, dmg: 30, cd: 1.2, speed: 122, armor: 20, r: 16, mass: 3, flying: true,
    shape: 'wing', color: '#d9c07a', tags: ['cav', 'large'], prefer: 'back', abil: { id: 'dive', cd: 8, mul: 1.8, aoe: 70, stun: 0.8, range: 420, knock: 180 },
    desc: 'Flies over the battle line to strike wherever you need.', adesc: 'Flying. Dive: crashes into the enemy backline, stunning everything it lands on.' });
  def('conjurer', { name: 'Conjurer', tier: 4, cost: 300, role: 'caster', hp: 100, dmg: 16, cd: 1.4, range: 250, speed: 54, armor: 0, r: 10, mass: 0.9, dtype: 'magic',
    shape: 'staff', color: '#5ac8d8', proj: { kind: 'arcane', speed: 500 }, abil: { id: 'summon', cd: 8, type: 'bound_elemental', n: 1, max: 2, life: 45, name: 'Bind Elemental', text: 'Binds a hulking elemental to fight in the front line (up to 2 at once).' },
    desc: 'Why hire a shield wall when you can summon one?', adesc: 'Bind Elemental: conjures a hulking elemental to hold the line (up to 2 at once).' });
  def('archmage', { name: 'Archmage', tier: 4, cost: 300, role: 'caster', hp: 92, dmg: 20, cd: 1.3, range: 285, speed: 54, armor: 0, r: 10, mass: 0.9, dtype: 'magic',
    shape: 'staff', color: '#a06cf0', proj: { kind: 'arcane', speed: 540 }, abil: { id: 'meteor', cd: 10, dmg: 90, aoe: 110, delay: 1.2, range: 340, burn: [6, 3] },
    desc: 'Calls down the sky itself.', adesc: 'Meteor: after a short delay, obliterates a wide area.' });
  def('golem', { name: 'War Golem', tier: 4, cost: 300, role: 'tank', hp: 620, dmg: 34, cd: 1.8, speed: 44, armor: 50, r: 22, mass: 8,
    shape: 'golem', color: '#8f9aa0', cleave: 46, onHit: { knock: 200 }, noHeal: true, immune: ['stun', 'fear', 'poison', 'charm', 'root', 'knock'], scarRate: 0.5, tags: ['construct', 'large'],
    desc: 'A walking siege tower of stone and iron.', adesc: 'Sweeping blows hurl enemies back. Immune to control. Cannot be healed in battle, but scars half as fast.' });
  def('bloodknight', { name: 'Blood Knight', tier: 4, cost: 260, role: 'melee', hp: 285, dmg: 30, cd: 1.0, speed: 66, armor: 25, r: 11.5, mass: 1.8,
    shape: 'sword', color: '#a81f2f', lifesteal: 0.25, abil: { id: 'bloodrage', cd: 12, cost: 0.1, dur: 5, haste: 1.5, might: 1.4 },
    desc: 'Feeds on the slaughter.', adesc: 'Heals for 25% of damage dealt. Blood Rage: spends 10% health for a burst of speed and power.' });
  def('shadowblade', { name: 'Shadowblade', tier: 4, cost: 250, role: 'skirm', hp: 112, dmg: 30, cd: 0.8, speed: 100, armor: 5, r: 9.5, mass: 0.9, dodge: 0.15,
    shape: 'dagger', color: '#4a4466', prefer: 'weak', abil: { id: 'backstab', cd: 6, crit: 3, exec: 0.35, reset: true },
    desc: 'Finishes what others start.', adesc: 'Hunts the weakest enemy in reach. Execute: strikes for triple damage, doubled against enemies below 35% health. A kill readies it again at once.' });
  def('priestess', { name: 'High Priestess', tier: 4, cost: 300, role: 'support', hp: 112, dmg: 12, cd: 1.4, range: 220, speed: 56, armor: 5, r: 10, mass: 0.9, dtype: 'magic',
    shape: 'holy', color: '#fff2c4', proj: { kind: 'holy', speed: 520 }, resurrect: true, abil: { id: 'chainheal', cd: 4, amt: 34, n: 3, range: 240 },
    desc: 'Death itself hesitates in her presence.', adesc: 'Chain Heal: heals 3 wounded allies. Intercession: once per battle, an ally who would die is saved instead.' });
  def('giant', { name: 'Hill Giant', tier: 4, cost: 290, role: 'ranged', hp: 540, dmg: 46, cd: 2.4, range: 250, speed: 50, armor: 15, r: 24, mass: 9,
    shape: 'giant', color: '#b08f6a', tags: ['large'], proj: { kind: 'boulder', speed: 270, lob: true, aoe: 58, knock: 200 }, abil: { id: 'slam', cd: 7, r: 82, mul: 1.0, stun: 0.5, knock: 320 },
    desc: 'Mercenary giant. Hurls boulders, stomps what gets close.', adesc: 'Boulders crush an area. Stomp: knocks back everything around him.' });
  def('chronomancer', { name: 'Chronomancer', tier: 4, cost: 280, role: 'caster', hp: 92, dmg: 14, cd: 1.4, range: 250, speed: 54, armor: 0, r: 10, mass: 0.9, dtype: 'magic',
    shape: 'staff', color: '#58e0d0', proj: { kind: 'arcane', speed: 500 }, abil: { id: 'timewarp', cd: 13, r: 130, dur: 4.5, slow: 0.5, haste: 1.3, range: 280 },
    desc: 'Bends time around the battle line.', adesc: 'Time Warp: enemies caught in the burst are slowed 50% and allies hastened 30%, for 4.5s.' });
  def('warlord', { name: 'Warlord', tier: 4, cost: 270, role: 'melee', hp: 330, dmg: 32, cd: 1.3, speed: 62, armor: 35, r: 12.5, mass: 2.4,
    shape: 'axe', color: '#b8552a', cleave: 34, aura: { r: 140, dmg: 0.1 }, abil: { id: 'warcry', cd: 12, r: 140, fear: 1.8, might: 1.25, dur: 5 },
    desc: 'A veteran commander who leads from the front.', adesc: 'War Cry: terrifies nearby enemies and empowers allies. Cleaving attacks; allies nearby deal +10% damage.' });
  def('bombard', { name: 'Dwarven Bombard', tier: 4, cost: 260, role: 'siege', hp: 155, dmg: 72, cd: 4.6, range: 480, minRange: 110, speed: 30, armor: 15, r: 15, mass: 4,
    shape: 'cannon', color: '#6a5a4a', proj: { kind: 'shell', speed: 330, lob: true, aoe: 86, knock: 220 },
    desc: 'Black-powder mortar. Enormous range, enormous blast, cannot fire at point-blank.', adesc: 'Shells explode in a huge area and scatter enemies.' });

  // ---------------- Tier 5: Legendary ----------------
  def('dragon', { name: 'Dragon', tier: 5, cost: 600, role: 'melee', hp: 920, dmg: 50, cd: 1.4, speed: 92, armor: 35, r: 28, mass: 10, flying: true,
    shape: 'dragon', color: '#d8402a', cleave: 50, immune: ['fear', 'charm', 'knock'], tags: ['large', 'beast'], abil: { id: 'breath', cd: 7, dmg: 70, len: 210, arc: 0.6, burn: [10, 4] },
    desc: 'A living catastrophe.', adesc: 'Flying. Fire Breath: incinerates everything in a wide cone.' });
  def('seraph', { name: 'Seraph', tier: 5, cost: 560, role: 'support', hp: 430, dmg: 15, cd: 1.2, range: 240, speed: 80, armor: 20, r: 13, mass: 2, flying: true, dtype: 'magic',
    shape: 'wing', color: '#fffbe0', proj: { kind: 'holy', speed: 620 }, vsTag: { undead: 1.4, demon: 1.4 }, abil: { id: 'divine', cd: 13, heal: 0.2, dmg: 24, r: 230 },
    desc: 'A winged herald of the old gods.', adesc: 'Flying. Divine Light: heals every ally nearby for 20% and smites every enemy in the radius.' });
  def('treant', { name: 'Ancient Treant', tier: 5, cost: 520, role: 'tank', hp: 1150, dmg: 40, cd: 1.9, speed: 40, armor: 40, r: 28, mass: 12,
    shape: 'tree', color: '#5a8a3c', cleave: 44, regen: 0.012, scarRate: 0.5, aura: { r: 150, regen: 0.01 }, immune: ['knock', 'fear'], tags: ['large'], abil: { id: 'roots', cd: 9, dmg: 20, aoe: 110, dur: 2.5, range: 220 },
    desc: 'The forest walks with you.', adesc: 'Regenerates in battle and shelters nearby allies. Entangle roots whole packs. Scars half as fast.' });
  def('swordsaint', { name: 'Sword Saint', tier: 5, cost: 500, role: 'melee', hp: 390, dmg: 38, cd: 0.6, speed: 96, armor: 20, r: 11, mass: 1.5, dodge: 0.25,
    shape: 'sword', color: '#f0f4ff', crit: 0.15, abil: { id: 'bladedance', cd: 8, hits: 6, mul: 1.5, range: 150 },
    desc: 'One blade, a hundred cuts.', adesc: 'Blade Dance: a storm of 6 cuts shared among the enemies around him. Dodges 25% of attacks.' });
  def('phoenix', { name: 'Phoenix', tier: 5, cost: 580, role: 'ranged', hp: 520, dmg: 28, cd: 1.0, range: 200, speed: 100, armor: 10, r: 16, mass: 2, flying: true, dtype: 'magic',
    shape: 'wing', color: '#ff9a2a', proj: { kind: 'fire', speed: 540 }, onHit: { burn: [8, 3] }, rebirth: { r: 130, dmg: 90 }, immune: ['burn'], tags: ['beast'], abil: { id: 'firerain', cd: 8, aoe: 90, dmg: 44, burn: [9, 3], range: 270, delay: 0.6 },
    desc: 'Dies in flame. Rises in flame.', adesc: 'Flying. Rebirth: once per battle, explodes on death and returns to life. Rains fire on clustered enemies.' });

  def('wyrm', { tier: 5, name: 'Elder Wyrm', cost: 580, role: 'melee', hp: 1000, dmg: 46, cd: 1.5, speed: 70, armor: 40, r: 28, mass: 12, wide: true, shape: 'dragon', color: '#5a9a3a', cleave: 50, onHit: { poison: [10, 4] }, immune: ['fear', 'charm', 'knock', 'poison'], tags: ['large', 'beast'], abil: { id: 'breath', cd: 7, dmg: 60, len: 200, arc: 0.6, poison: [12, 5] },
    desc: 'Wingless, older than the road, and venomous from end to end.', adesc: 'Venom Breath: a cone of poison. Its bite poisons too.' });
  def('titan', { tier: 5, name: 'Titan', cost: 560, role: 'melee', hp: 1150, dmg: 62, cd: 1.8, speed: 52, armor: 35, r: 28, mass: 13, wide: true, shape: 'giant', color: '#c8b890', cleave: 56, immune: ['knock', 'fear'], tags: ['large'], abil: { id: 'slam', cd: 8, r: 110, mul: 1.2, stun: 1.2, knock: 300 },
    desc: 'The last of the builders of the old walls.', adesc: 'Earthshaker: a blow that stuns and scatters everything around it.' });
  def('brasscolossus', { tier: 5, name: 'Brass Colossus', cost: 560, role: 'tank', hp: 1350, dmg: 36, cd: 1.9, speed: 40, armor: 70, r: 28, mass: 14, wide: true, shape: 'golem', color: '#c8a040', cleave: 44, thorns: 0.25, scarRate: 0.5, aura: { r: 150, armor: 12 }, immune: ['stun', 'fear', 'poison', 'charm', 'root', 'knock'], tags: ['construct', 'large'], abil: { id: 'shieldwall', cd: 12, dur: 5, r: 150, taunt: 4 },
    desc: 'Cast in one pour for a king nobody remembers.', adesc: 'Allies nearby gain +12 armor. Returns 25% of melee damage. Taunts nearby enemies.' });
  def('roc', { tier: 5, name: 'Roc', cost: 570, role: 'cav', hp: 760, dmg: 44, cd: 1.3, speed: 124, armor: 15, r: 26, mass: 8, wide: true, flying: true, shape: 'wing', color: '#a87a4a', prefer: 'back', tags: ['beast', 'large'], abil: { id: 'dive', cd: 7, mul: 2.2, aoe: 100, stun: 1.0, range: 460, knock: 280 },
    desc: 'Carries off oxen. Carries off the men who own them.', adesc: 'Flying. Stoop: falls on the enemy rear, stunning and scattering a wide area.' });
  def('lich', { tier: 5, name: 'Lich', cost: 560, role: 'caster', hp: 300, dmg: 24, cd: 1.4, range: 260, speed: 52, armor: 5, r: 10, mass: 1, dtype: 'magic', shape: 'staff', color: '#7ad0c0', proj: { kind: 'shadow', speed: 460 }, abils: [{ id: 'summon', cd: 5, type: 'skeleton_ally', n: 2, max: 7, life: 30 }, { id: 'drain', cd: 6, dmg: 60, heal: 0.6, range: 280 }],
    desc: 'Dead for longer than the kingdom has stood, and still under contract.', adesc: 'Raise Dead: keeps up to 7 thralls in the fight. Soul Drain: wounds an enemy and gives the life to a hurt ally.' });
  def('archon', { tier: 5, name: 'Archon', cost: 570, role: 'support', hp: 420, dmg: 16, cd: 1.3, range: 230, speed: 80, armor: 25, r: 13, mass: 2, flying: true, dtype: 'magic', shape: 'wing', color: '#a8d0ff', proj: { kind: 'holy', speed: 600 }, aura: { r: 160, armor: 12 }, abil: { id: 'bulwark', cd: 10, r: 190, cut: 0.4, dur: 4.5 },
    desc: 'A shield-bearer of the upper air.', adesc: 'Flying. Allies nearby gain +12 armor. Aegis: every ally in a wide circle takes 40% less damage for 4.5s.' });
  def('marshal', { tier: 5, name: 'Grand Marshal', cost: 540, role: 'support', hp: 430, dmg: 26, cd: 1.2, speed: 60, armor: 35, r: 11.5, mass: 2, shape: 'banner', color: '#c8a040', aura: { r: 170, dmg: 0.15, as: 0.1 }, abil: { id: 'warsong', cd: 12, r: 200, haste: 1.3, might: 1.25, dur: 5 },
    desc: 'Has won more battles than anyone living. Lost some too, and learned more from those.', adesc: 'Allies nearby deal +15% damage and attack 10% faster. Order of the Day: allies attack 30% faster and hit 25% harder for 5s.' });
  def('vampire', { tier: 5, name: 'Vampire Lord', cost: 550, role: 'melee', hp: 460, dmg: 40, cd: 0.9, speed: 92, armor: 15, r: 11, mass: 1.5, dodge: 0.2, lifesteal: 0.35, shape: 'sword', color: '#8a1a3a', abil: { id: 'drain', cd: 7, dmg: 70, heal: 1, range: 180, self: true },
    desc: 'Marches by night, and in a very large hat.', adesc: 'Heals for 35% of the damage it deals. Feast: tears the life from an enemy and keeps all of it.' });
  def('stormlord', { tier: 5, name: 'Storm Lord', cost: 580, role: 'caster', hp: 260, dmg: 26, cd: 1.3, range: 290, speed: 54, armor: 0, r: 10, mass: 0.9, dtype: 'magic', shape: 'staff', color: '#5a8aff', proj: { kind: 'spark', speed: 680 }, onHit: { stun: [0.15, 0.5] }, abil: { id: 'chain', cd: 4.5, dmg: 52, n: 9, jump: 160, fall: 0.9, range: 320 },
    desc: 'The weather follows him about like a dog.', adesc: 'Tempest: lightning that leaps between up to 9 enemies. His bolts sometimes stun.' });
  def('dragoncannon', { tier: 5, name: 'Dragon Cannon', cost: 540, role: 'siege', hp: 300, dmg: 150, cd: 5.0, range: 520, minRange: 120, speed: 28, armor: 20, r: 16, mass: 5, shape: 'cannon', color: '#8a3a2a', proj: { kind: 'shell', speed: 340, lob: true, aoe: 110, knock: 260, burn: [10, 4] },
    desc: 'Cast in the shape of a dragon, by someone who had met one.', adesc: 'Each shell bursts across a wide area and sets it burning. Cannot fire at enemies close by.' });
  def('beastking', { tier: 5, name: 'Beast King', cost: 540, role: 'ranged', hp: 420, dmg: 30, cd: 1.2, range: 210, speed: 62, armor: 12, r: 11, mass: 1.4, shape: 'spear', color: '#a86a2a', proj: { kind: 'javelin', speed: 540 }, companion: 'tiger_ally', abil: { id: 'summon', cd: 6, type: 'hound', n: 2, max: 6, life: 30 },
    desc: 'Never learned to speak. Never needed to.', adesc: 'Fights beside a war tiger. Call of the Pack: keeps up to 6 war hounds in the fight.' });
  def('oracle', { tier: 5, name: 'Oracle', cost: 560, role: 'support', hp: 280, dmg: 14, cd: 1.4, range: 240, speed: 56, armor: 5, r: 10, mass: 0.9, dtype: 'magic', shape: 'holy', color: '#e0c8ff', proj: { kind: 'holy', speed: 520 }, abils: [{ id: 'chainheal', cd: 3.5, amt: 46, n: 4, range: 260 }, { id: 'timewarp', cd: 14, r: 150, dur: 5, slow: 0.5, haste: 1.35, range: 300 }],
    desc: 'Saw this battle years ago. Says it goes well, mostly.', adesc: 'Chain Heal: leaps between 4 hurt allies. Foresight: slows enemies and hastens allies in an area.' });
  def('deadeye', { tier: 5, name: 'Deadeye', cost: 540, role: 'ranged', hp: 240, dmg: 48, cd: 1.5, range: 400, speed: 62, armor: 5, r: 10, mass: 0.9, crit: 0.3, shape: 'bow', color: '#3a6a5a', proj: { kind: 'arrow', speed: 800, pierce: 2, apierce: 0.5 }, abil: { id: 'aimed', cd: 4, mul: 4.5, range: 520 },
    desc: 'One arrow, one name crossed off.', adesc: 'Arrows pass through three enemies and half their armor. Kill Shot: 450% damage to the most dangerous enemy in sight.' });
  def('juggernaut', { tier: 5, name: 'Juggernaut', cost: 550, role: 'tank', hp: 950, dmg: 30, cd: 1.3, speed: 48, armor: 75, r: 12, mass: 5, shape: 'hammer', color: '#6a6e7a', immune: ['stun', 'knock', 'fear'], abil: { id: 'slam', cd: 7, r: 100, mul: 1.4, stun: 1.4, knock: 120 },
    desc: 'Somewhere inside all that iron there is said to be a dwarf.', adesc: 'Cannot be stunned, frightened or moved. Hammerfall: stuns everything around for 1.4s.' });
  def('voidmagus', { tier: 5, name: 'Void Magus', cost: 580, role: 'caster', hp: 250, dmg: 24, cd: 1.4, range: 280, speed: 54, armor: 0, r: 10, mass: 0.9, dtype: 'magic', shape: 'staff', color: '#7a3ac8', proj: { kind: 'arcane', speed: 520 }, abil: { id: 'vortex', cd: 11, range: 320, r: 120, dmg: 90, pull: 260, delay: 0.9 },
    desc: 'Studied the hole in the world until it studied back.', adesc: 'Implosion: after a short warning, everything in a wide area is wrenched to its centre and hurt.' });

  // ---------------- Tier 6: Ancient (second cycle and later) ----------------
  def('spiderqueen', { tier: 6, name: 'Spider Queen', cost: 1200, role: 'tank', hp: 2600, dmg: 70, cd: 1.4, speed: 62, armor: 45, r: 30, mass: 14, wide: true, shape: 'beast', color: '#3a2a3a', cleave: 50, onHit: { poison: [16, 5] }, immune: ['poison', 'knock', 'root'], tags: ['large', 'beast'],
    abils: [{ id: 'webshot', cd: 7, aoe: 90, slow: [0.55, 4.5], root: 2, range: 420, n: 3, text: 'Spits 3 webs: enemies caught are held fast for 2s and slowed 55% for 4.5s.' }, { id: 'summon', cd: 6, type: 'broodling', n: 2, max: 6, life: 30, name: 'Brood', text: 'Hatches venomous broodlings, up to 6 at once.' }],
    desc: 'Older than the roads. Every spider in every cellar is a rumour of her.', adesc: 'Her bite poisons. Web Shot: three webs that hold enemies fast. Brood: keeps up to 6 venomous broodlings in the fight.' });
  def('watcher', { tier: 6, name: 'The Unblinking', cost: 1300, role: 'caster', hp: 1500, dmg: 60, cd: 1.2, range: 300, speed: 60, armor: 30, r: 30, mass: 12, wide: true, flying: true, dtype: 'magic', shape: 'staff', color: '#3a5a8a', proj: { kind: 'arcane', speed: 600 }, immune: ['fear', 'charm', 'knock'], tags: ['large'],
    abils: [{ id: 'beam', cd: 7, dmg: 260, len: 560, width: 56, delay: 1.0, name: 'Annihilating Gaze' }, { id: 'scream', cd: 10, r: 170, fear: 2.5, silence: 4, name: 'Dread Stare', text: 'Terrifies the enemies around it for 2.5s and silences them for 4s.' }],
    desc: 'It was looking at you before you were born.', adesc: 'Flying. Annihilating Gaze: after a moment, burns everything along a line. Dread Stare: terrifies and silences the enemies around it.' });
  def('primordial', { tier: 6, name: 'Cinder Primordial', cost: 1250, role: 'melee', hp: 2300, dmg: 95, cd: 1.4, speed: 70, armor: 40, r: 30, mass: 15, wide: true, dtype: 'magic', shape: 'beast', color: '#ff7a2a', cleave: 60, onHit: { burn: [16, 4] }, enrage: { at: 0.5, as: 1.5 }, immune: ['burn', 'knock', 'fear'], tags: ['large', 'elemental'],
    abil: { id: 'nova', cd: 4, r: 130, dmg: 70, dtype: 'magic', burn: [14, 4], name: 'Eruption', text: 'A burst of flame that sets every enemy around it burning.' },
    desc: 'The fire the world was forged in, still looking for something to finish.', adesc: 'Its blows set enemies burning. Eruption: a burst of flame all around it, every 4s. Below half health it attacks 50% faster.' });
  def('gulper', { tier: 6, name: 'Mire Leviathan', cost: 1200, role: 'tank', hp: 3200, dmg: 85, cd: 1.6, speed: 56, armor: 40, r: 30, mass: 16, wide: true, shape: 'beast', color: '#3a7a5a', cleave: 50, regen: 0.015, scarRate: 0.5, immune: ['knock', 'poison'], tags: ['large', 'beast'],
    abils: [{ id: 'tongue', cd: 4, range: 380, dmg: 110, text: 'Drags a distant enemy - by choice a marksman or caster - out of its line and into the Leviathan\'s jaws.' }, { id: 'slam', cd: 8, r: 130, mul: 1.3, stun: 1.5, knock: 300, name: 'Belly Flop' }],
    desc: 'The swamp is not a place. It is an animal, and this is its mouth.', adesc: 'Regenerates. Tongue Lash: drags enemy marksmen and casters into its jaws. Belly Flop: stuns and scatters everything around it.' });
  def('unseen', { tier: 6, name: 'The Unseen', cost: 1150, role: 'skirm', hp: 800, dmg: 85, cd: 0.6, speed: 120, armor: 20, r: 11.5, mass: 1.4, dodge: 0.4, crit: 0.3, shape: 'dagger', color: '#1e1c2a', prefer: 'back',
    abils: [{ id: 'dive', cd: 6, mul: 2.5, aoe: 40, stun: 1.2, range: 460, knock: 0, name: 'Shadowstep', text: 'Vanishes, and reappears on a distant marksman or caster: 250% damage and a 1.2s stun.' }, { id: 'backstab', cd: 5, crit: 3, flank: 1.5 }],
    desc: 'There is no record of this soldier. There is a record of the gaps.', adesc: 'Dodges 40% of attacks and hunts the enemy rear. Shadowstep: appears on a distant marksman or caster. Backstab: triple damage, more if the victim is busy.' });
  def('winterqueen', { tier: 6, name: 'Rime Empress', cost: 1200, role: 'caster', hp: 700, dmg: 46, cd: 1.1, range: 290, speed: 70, armor: 15, r: 12, mass: 1.2, flying: true, dtype: 'magic', shape: 'staff', color: '#a8d8f0', proj: { kind: 'ice', speed: 520 }, onHit: { slow: [0.4, 2] }, immune: ['fear'],
    abils: [{ id: 'frost', cd: 6, dmg: 110, aoe: 140, slow: [0.7, 4], range: 320, name: 'Blizzard', text: 'A storm of ice on a wide area: heavy damage, and everything in it is slowed 70% for 4s.' }, { id: 'prison', cd: 10, n: 4, dur: 3.5, name: 'Ice Tomb', text: 'Freezes 4 enemies solid: held fast for 3.5s, and silenced.' }],
    desc: 'She did not conquer the north. It simply stopped moving when she arrived.', adesc: 'Flying. Her bolts slow. Blizzard: a wide storm that slows by 70%. Ice Tomb: freezes 4 enemies in place.' });
  def('siren', { tier: 6, name: 'Siren', cost: 1200, role: 'support', hp: 650, dmg: 34, cd: 1.2, range: 280, speed: 60, armor: 10, r: 10.5, mass: 1, dtype: 'magic', shape: 'holy', color: '#5ad0c0', proj: { kind: 'arcane', speed: 540 }, immune: ['charm', 'fear'],
    abils: [{ id: 'charm', cd: 7, dur: 6, range: 320, name: 'Beguile', text: 'Turns the most dangerous enemy in reach against its own side for 6s. Lords cannot be turned.' }, { id: 'warsong', cd: 10, r: 200, haste: 1.4, might: 1.25, dur: 5, name: 'Siren Song' }],
    desc: 'Sailors drowned to hear her. Soldiers are easier.', adesc: 'Beguile: the most dangerous enemy in reach fights for you for 6s. Siren Song: nearby allies attack 40% faster and hit 25% harder.' });
  def('palerider', { tier: 6, name: 'Pale Rider', cost: 1250, role: 'cav', hp: 1400, dmg: 80, cd: 1.1, speed: 112, armor: 50, r: 15, mass: 6, lifesteal: 0.15, shape: 'lance', color: '#e8e8dc', immune: ['knock', 'fear'], tags: ['cav'],
    abils: [{ id: 'charge', cd: 6, speed: 460, dist: 380, mul: 3.2, knock: 360, min: 90, max: 460 }, { id: 'warcry', cd: 10, r: 170, fear: 2.5, might: 1.2, dur: 5, name: 'Dread' }],
    desc: 'The fourth horseman. The other three sent their regrets.', adesc: 'Heals for 15% of the damage dealt. Charge: 320% damage through a whole line. Dread: terrifies nearby enemies; allies hit harder.' });
  def('lastguard', { tier: 6, name: 'The Last Guard', cost: 1150, role: 'tank', hp: 1800, dmg: 64, cd: 1.1, speed: 56, armor: 70, r: 12.5, mass: 5, shape: 'shield', color: '#8a8a98', cleave: 24, avenge: { dmg: 0.2, as: 0.12, max: 8 }, immune: ['knock', 'stun', 'fear'],
    abil: { id: 'shieldwall', cd: 9, dur: 5, r: 160, taunt: 4 },
    desc: 'Has outlived every banner he ever served. He is tired of it.', adesc: 'Each time one of your soldiers falls in a battle he gains +20% damage and +12% attack speed (up to 8 times). Taunts nearby enemies.' });
  def('goldking', { tier: 6, name: 'The Gilded King', cost: 1300, role: 'ranged', hp: 900, dmg: 44, cd: 1.0, range: 250, speed: 56, armor: 30, r: 11, mass: 1.6, shape: 'holy', color: '#f0c040', proj: { kind: 'shot', speed: 760 }, income: 20, pierce: 1,
    abil: { id: 'mark', cd: 7, range: 360, vuln: 1.5, dur: 7, name: 'Bounty', text: 'Puts a price on the strongest enemy in reach: it takes 50% more damage from every source for 7s.' },
    desc: 'He does not fight wars. He buys them, and keeps the change.', adesc: 'Earns 20 gold after every battle. Bounty: the strongest enemy in reach takes 50% more damage for 7s.' });

  // ---------------- Summons (not recruitable) ----------------
  def('skeleton_ally', { name: 'Thrall', tier: 0, role: 'melee', hp: 55, dmg: 9, cd: 1.0, speed: 68, armor: 0, r: 9, mass: 0.9, shape: 'sword', color: '#d8d8c4', tags: ['undead', 'summon'] });
  def('boar_ally', { name: 'War Boar', tier: 0, role: 'melee', hp: 240, dmg: 20, cd: 1.2, speed: 84, armor: 10, r: 13, mass: 3, shape: 'beast', color: '#5a4030', cleave: 20, tags: ['beast', 'summon'] });
  def('bound_elemental', { name: 'Bound Elemental', tier: 0, role: 'melee', hp: 300, dmg: 24, cd: 1.3, speed: 66, armor: 18, r: 14, mass: 3.5, dtype: 'magic', shape: 'beast', color: '#5ac8d8', cleave: 24, tags: ['elemental', 'summon'] });
  def('tiger_ally', { name: 'War Tiger', tier: 0, role: 'melee', hp: 240, dmg: 20, cd: 1.2, speed: 88, armor: 10, r: 14, mass: 3, shape: 'beast', color: '#e08a2a', cleave: 20, tags: ['beast', 'summon'] });
  def('broodling', { name: 'Broodling', tier: 0, role: 'skirm', hp: 90, dmg: 14, cd: 0.7, speed: 110, armor: 0, r: 8, mass: 0.7, shape: 'beast', color: '#3a2a3a', onHit: { poison: [5, 3] }, tags: ['beast', 'summon'] });
  def('bear_ally', { name: 'War Bear', tier: 0, role: 'melee', hp: 240, dmg: 20, cd: 1.2, speed: 80, armor: 10, r: 14, mass: 3, shape: 'beast', color: '#6a4a32', cleave: 20, tags: ['beast', 'summon'] });

  for (const id in T) {
    const d = T[id];
    d.abils = d.abils || (d.abil ? [d.abil] : []);
    d.tags = d.tags || [];
    if (d.role === 'caster' && d.tags.indexOf('caster') < 0) d.tags.push('caster');
    if (d.r >= 18 && d.tags.indexOf('large') < 0) d.tags.push('large');
    d.r = Math.round(d.r * G.BODY * 10) / 10;                       // bodies are drawn and collide at this size
    d.wide = !!d.wide || d.r >= 36;                                                 // the giants stand across two posts
    if (d.cleave) d.cleave = Math.round(d.cleave * 1.35);               // a sweep reaches the neighbours of a bigger body
    d.dtype = d.dtype || 'phys';
    d.range = d.range || 0;
    d.reach = d.reach || 5;
    d.armor = d.armor || 0;
  }

  G.RECRUITABLE = Object.keys(T).filter(id => T[id].tier > 0);

  G.NAMES = ['Aldric', 'Bryn', 'Cedric', 'Dara', 'Edda', 'Finn', 'Gwen', 'Hale', 'Isolde', 'Jory', 'Kara', 'Lorn', 'Mira', 'Ned', 'Osric', 'Perrin', 'Quill', 'Rhea', 'Soren', 'Tamsin',
    'Ulric', 'Vera', 'Wystan', 'Yara', 'Zane', 'Alys', 'Bram', 'Corin', 'Delia', 'Emeric', 'Freya', 'Garrick', 'Hilde', 'Ivo', 'Jessa', 'Kell', 'Lyra', 'Maddox', 'Nell', 'Orla',
    'Piers', 'Roslin', 'Sten', 'Thea', 'Udo', 'Wren', 'Anselm', 'Brisa', 'Cuth', 'Dunstan', 'Elric', 'Fenna', 'Godric', 'Hesper', 'Ingrid', 'Joss', 'Kip', 'Leofric', 'Maeve', 'Odo',
    'Rowan', 'Sibyl', 'Tobin', 'Una', 'Viggo', 'Willa', 'Asher', 'Beck', 'Cass', 'Dov', 'Esme', 'Flint', 'Greta', 'Hob', 'Ilsa', 'Jarl', 'Katla', 'Lief', 'Morwen', 'Nyle'];
})(typeof window !== 'undefined' ? window : globalThis);
