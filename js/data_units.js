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
    { name: 'Legendary', color: '#f2a531' }];
  G.ROLE_NAMES = { tank: 'Guardian', melee: 'Infantry', skirm: 'Skirmisher', cav: 'Charger', ranged: 'Marksman', caster: 'Caster', support: 'Support', siege: 'Siege' };

  // ---------------- Tier 1: Common ----------------
  def('militia', { name: 'Militia', tier: 1, cost: 28, role: 'melee', hp: 72, dmg: 8, cd: 1.0, speed: 62, armor: 5, r: 10, mass: 1,
    shape: 'sword', color: '#9fb0c0', pack: { per: 0.06, max: 0.42 },
    desc: 'Cheap, steady infantry.', adesc: 'Strength in Numbers: +6% damage for every other Militia in the squad (max +42%).' });
  def('spearman', { name: 'Spearman', tier: 1, cost: 36, role: 'melee', hp: 78, dmg: 11, cd: 1.3, reach: 26, speed: 58, armor: 8, r: 10, mass: 1.1,
    shape: 'spear', color: '#b5a67a', antiLarge: 1.6, brace: true,
    desc: 'Long reach lets him strike from behind the first rank.', adesc: 'Brace: breaks enemy charges on contact and deals +60% damage to large foes and riders.' });
  def('shieldbearer', { name: 'Shieldbearer', tier: 1, cost: 42, role: 'tank', hp: 135, dmg: 6, cd: 1.2, speed: 52, armor: 35, r: 11, mass: 1.9,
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
  def('squire', { name: 'Squire', tier: 1, cost: 38, role: 'melee', hp: 62, dmg: 7, cd: 1.1, speed: 62, armor: 10, r: 10, mass: 1,
    shape: 'sword', color: '#c2c9e0', grow: { legs: 5, into: 'knight' },
    desc: 'Weak today. Keep him alive and he earns his spurs.', adesc: 'Earn Spurs: after surviving 5 stages of the march, becomes a Knight.' });
  def('quartermaster', { name: 'Quartermaster', tier: 1, cost: 42, role: 'ranged', hp: 60, dmg: 5, cd: 1.6, range: 200, speed: 56, armor: 5, r: 10, mass: 1,
    shape: 'coin', color: '#d8b64a', proj: { kind: 'bolt', speed: 600 }, income: 4,
    desc: 'A poor fighter who takes a place in the ranks, but pays for himself.', adesc: 'Requisition: +4 gold after every battle won (up to 3 Quartermasters count).' });

  // ---------------- Tier 2: Uncommon ----------------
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
  def('apprentice', { name: 'Apprentice', tier: 2, cost: 60, role: 'caster', hp: 45, dmg: 8, cd: 1.5, range: 215, speed: 54, armor: 0, r: 9.5, mass: 0.9, dtype: 'magic',
    shape: 'staff', color: '#b9a5ee', proj: { kind: 'arcane', speed: 460 }, grow: { legs: 6, into: 'archmage' },
    desc: 'A fumbling student of the arcane. Patience is rewarded.', adesc: 'Long Study: after surviving 6 stages of the march, becomes an Archmage.' });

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
    shape: 'spear', color: '#b0763a', proj: { kind: 'javelin', speed: 500 }, companion: 'bear_ally',
    desc: 'Fights alongside a great bear that returns for every battle.', adesc: 'Companion: a war bear joins each battle.' });
  def('witchhunter', { name: 'Witch Hunter', tier: 3, cost: 135, role: 'ranged', hp: 80, dmg: 18, cd: 1.6, range: 265, speed: 60, armor: 5, r: 9.5, mass: 1,
    shape: 'gun', color: '#5a5f6e', proj: { kind: 'shot', speed: 900 }, vsTag: { caster: 1.6, summon: 1.6, undead: 1.25, demon: 1.25 }, abil: { id: 'silence', cd: 7, mul: 2.5, dur: 5, range: 340 },
    desc: 'Hunts spellcasters and their creatures.', adesc: 'Silver Shot: a heavy shot that silences an enemy caster for 5s. +60% damage to casters and summons.' });
  def('runesmith', { name: 'Runesmith', tier: 3, cost: 140, role: 'support', hp: 112, dmg: 10, cd: 1.3, range: 140, speed: 50, armor: 25, r: 10.5, mass: 1.6, dtype: 'magic',
    shape: 'rune', color: '#5fd0c8', proj: { kind: 'rune', speed: 420 }, abil: { id: 'runeshield', cd: 4.5, cut: 0.35, dur: 5, range: 230 },
    desc: 'Dwarven rune-priest. His runes turn skin to stone for a few breaths.', adesc: 'Rune of Stone: the ally in most danger takes 35% less damage for 5s.' });

  // ---------------- Tier 4: Epic ----------------
  def('griffin', { name: 'Griffin Rider', tier: 4, cost: 280, role: 'cav', hp: 265, dmg: 30, cd: 1.2, speed: 122, armor: 20, r: 16, mass: 3, flying: true,
    shape: 'wing', color: '#d9c07a', tags: ['cav', 'large'], prefer: 'back', abil: { id: 'dive', cd: 8, mul: 1.8, aoe: 70, stun: 0.8, range: 420, knock: 180 },
    desc: 'Flies over the battle line to strike wherever you need.', adesc: 'Flying. Dive: crashes into the enemy backline, stunning everything it lands on.' });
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

  // ---------------- Summons (not recruitable) ----------------
  def('skeleton_ally', { name: 'Thrall', tier: 0, role: 'melee', hp: 55, dmg: 9, cd: 1.0, speed: 68, armor: 0, r: 9, mass: 0.9, shape: 'sword', color: '#d8d8c4', tags: ['undead', 'summon'] });
  def('bear_ally', { name: 'War Bear', tier: 0, role: 'melee', hp: 240, dmg: 20, cd: 1.2, speed: 80, armor: 10, r: 14, mass: 3, shape: 'beast', color: '#6a4a32', cleave: 20, tags: ['beast', 'summon'] });

  for (const id in T) {
    const d = T[id];
    d.abils = d.abils || (d.abil ? [d.abil] : []);
    d.tags = d.tags || [];
    if (d.role === 'caster' && d.tags.indexOf('caster') < 0) d.tags.push('caster');
    if (d.r >= 18 && d.tags.indexOf('large') < 0) d.tags.push('large');
    d.r = Math.round(d.r * G.BODY * 10) / 10;                       // bodies are drawn and collide at this size
    d.wide = d.r >= 36;                                                 // the giants stand across two posts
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
