// NO ROAD BACK - player unit roster: the soldiers you hire, and the summons you call up for a battle (bought as tokens, see the end).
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
  G.kindName = function (d) { return d.name.replace(/^The /, ''); };      // after a soldier's name: "Ilsa the Unseen", never "the The Unseen"
  G.ROLE_NAMES = { tank: 'Guardian', melee: 'Infantry', skirm: 'Skirmisher', cav: 'Charger', ranged: 'Marksman', caster: 'Caster', support: 'Support', siege: 'Siege' };

  // ---------------- Tier 1: Common ----------------
  def('militia', { name: 'Militia', tier: 1, cost: 28, role: 'melee', hp: 72, dmg: 8, cd: 1.0, speed: 62, armor: 5, r: 10, mass: 1,
    shape: 'sword', color: '#9fb0c0', pack: { per: 0.04, max: 0.4 },
    desc: 'Cheap, steady infantry.', adesc: 'Shoulder to Shoulder: +4% attack damage for every other soldier in the squad (max +40%).' });
  def('spearman', { name: 'Spearman', tier: 1, cost: 36, role: 'melee', hp: 78, dmg: 12, cd: 1.3, reach: 26, speed: 58, armor: 8, r: 10, mass: 1.1,
    shape: 'spear', color: '#b5a67a', brace: true,
    desc: 'Long reach lets him strike from behind the first rank.', adesc: 'Brace: breaks enemy charges on contact.' });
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
  def('hound', { name: 'Hound', tier: 1, cost: 24, role: 'skirm', hp: 46, dmg: 7, cd: 0.7, speed: 108, armor: 0, r: 8, mass: 0.7,
    shape: 'beast', color: '#a9825c', onHit: { slow: [0.3, 1.5] }, prefer: 'weak', tags: ['beast'],
    desc: 'Fast and vicious. Runs down the wounded.', adesc: 'Harry: bites slow the target by 30%.' });

  def('levy', { tier: 1, name: 'Levy Guard', cost: 34, role: 'tank', hp: 114, dmg: 7, cd: 1.2, speed: 54, armor: 20, r: 10.5, mass: 1.5, shape: 'shield', color: '#8a9a7a', brace: true,
    desc: 'A farmhand behind a borrowed shield. Holds a place in the line.', adesc: 'Brace: stops a charge dead on contact.' });
  def('torchbearer', { tier: 1, name: 'Torchbearer', cost: 30, role: 'melee', hp: 70, dmg: 8, cd: 1.05, speed: 64, armor: 0, r: 9.5, mass: 0.9, shape: 'sword', color: '#d8803a', onHit: { burn: [4, 3] },
    desc: 'Carries the fire. Whatever he hits keeps burning.', adesc: 'On hit: sets the enemy burning for 3s.' });
  def('hedgemage', { tier: 1, name: 'Hedge Mage', cost: 40, role: 'caster', hp: 50, dmg: 10, cd: 1.5, range: 205, speed: 54, armor: 0, r: 9.5, mass: 0.9, dtype: 'magic', shape: 'staff', color: '#c8a040', proj: { kind: 'arcane', speed: 400 },
    abil: { id: 'missiles', cd: 7, n: 3, dmg: 9 },      // an ability, where every bolt of his burst before (user, 2026-12-20)
    desc: 'Half-taught and wholly dangerous. Cheap magic for the back rank.', adesc: 'Arcane Missiles: three bolts at once into the enemies in range.' });
  def('outrider', { tier: 1, name: 'Outrider', cost: 46, role: 'cav', hp: 100, dmg: 11, cd: 1.15, speed: 104, armor: 8, r: 12, mass: 2, shape: 'lance', color: '#b89a6a', tags: ['cav'], abil: { id: 'charge', cd: 10, speed: 400, dist: 280, mul: 2.0, knock: 160, min: 90, max: 360 },
    desc: 'A light horseman on a borrowed nag. Fast, and not much else.', adesc: 'Charge: rides through the enemy line, striking everything in the way.' });

  // ---------------- the commons of 2026-12-21: five for the starting companies (G.STARTERS), nine soldiers for hire ----------------
  def('goat', { tier: 1, name: 'Goat', cost: 32, role: 'tank', hp: 104, dmg: 7, cd: 1.1, speed: 64, armor: 10, r: 11, mass: 1.6, shape: 'beast', color: '#d8d0c0', nth: { n: 4, stun: 0.5, knock: 110, name: 'Headbutt' }, tags: ['beast'],
    desc: 'It was not trained to charge at people. It was only pointed at them.', adesc: 'Headbutt: every 4th hit knocks back and stuns for 0.5s.' });
  def('crow', { tier: 1, name: 'Crow', cost: 28, role: 'ranged', hp: 40, dmg: 6, cd: 1.1, range: 180, speed: 84, armor: 0, r: 8.5, mass: 0.5, flying: true, shape: 'wing', color: '#2a2c38', swoop: true, proj: { kind: 'peck', speed: 900 }, onHit: { weak: [0.85, 2] }, tags: ['beast'],
    desc: 'It has carried a great deal of bad news, and enjoyed all of it.', adesc: 'Flying. Peck Eyes: swoops from range; its target deals 15% less damage for 2s.' });
  def('ostrich', { tier: 1, name: 'Ostrich', cost: 30, role: 'cav', hp: 84, dmg: 10, cd: 0.95, speed: 128, armor: 0, r: 11, mass: 1.3, shape: 'beast', color: '#3a3438', tags: ['beast', 'cav'], abil: { id: 'charge', cd: 5, speed: 460, dist: 280, mul: 1.1, knock: 70, min: 80, max: 360, name: 'Sprint' },
    desc: 'It runs from everything. The trick is to stand on the other side of the enemy.', adesc: 'Sprint: a quick charge through the enemy line for 110% attack damage, ready again every 5s.' });
  def('fowler', { tier: 1, name: 'Fowler', cost: 30, role: 'ranged', hp: 44, dmg: 7.5, cd: 1.25, range: 215, speed: 62, armor: 0, r: 9.5, mass: 0.9, shape: 'bow', color: '#9a5a34', proj: { kind: 'arrow', speed: 580 }, cull: [0.35, 1.4],
    desc: 'He has never missed supper. Supper has never been so lucky.', adesc: 'Finisher: +40% damage to enemies below 35% health.' });
  def('porcupine', { tier: 1, name: 'Porcupine', cost: 32, role: 'ranged', hp: 74, dmg: 7.5, cd: 1.25, range: 150, speed: 56, armor: 4, r: 10, mass: 1.1, shape: 'beast', color: '#4a4038', proj: { kind: 'quill', speed: 520 }, thorns: 0.15, tags: ['beast'],
    desc: 'Everyone gives it plenty of room. It uses all of it.', adesc: 'Shoots its quills at short range. Melee attackers take 15% of their damage back.' });
  def('pikeman', { tier: 1, name: 'Pikeman', cost: 40, role: 'melee', hp: 80, dmg: 13, cd: 1.4, reach: 44, speed: 54, armor: 10, r: 10, mass: 1.1, shape: 'spear', color: '#7a8a9a',
    desc: 'Twelve feet of ash, and a man at the safe end.', adesc: 'Long Pike: strikes from the second rank.' });
  def('woodcutter', { tier: 1, name: 'Woodcutter', cost: 38, role: 'melee', hp: 94, dmg: 11.5, cd: 1.2, speed: 60, armor: 3, r: 10.5, mass: 1.2, shape: 'axe', color: '#a8483a', nth: { n: 3, mul: 2, name: 'Fell' },
    desc: 'Two to notch it, one to bring it down.', adesc: 'Fell: every 3rd hit deals double damage.' });
  def('miner', { tier: 1, name: 'Miner', cost: 36, role: 'melee', hp: 96, dmg: 12, cd: 1.15, speed: 56, armor: 8, r: 10, mass: 1.2, shape: 'halberd', color: '#8a7a5a', mpierce: 0.4,
    desc: 'Armor is only another kind of rock.', adesc: 'Pickaxe: hits ignore 40% armor.' });
  def('cutthroat', { tier: 1, name: 'Cutthroat', cost: 36, role: 'skirm', hp: 60, dmg: 9.5, cd: 0.85, speed: 92, armor: 0, r: 9.5, mass: 0.9, shape: 'dagger', color: '#7a2e34', opening: 2, prefer: 'busy',
    desc: 'Prefers to be introduced only once.', adesc: 'Opening Cut: the first hit on each enemy deals double damage.' });
  def('weasel', { tier: 1, name: 'Weasel', cost: 34, role: 'skirm', hp: 58, dmg: 8.5, cd: 0.7, speed: 112, armor: 0, r: 8, mass: 0.6, dodge: 0.2, shape: 'beast', color: '#a8663a', prefer: 'busy', tags: ['beast'],
    desc: 'Goes in where an arm would not fit, and comes out red.', adesc: 'Slip: dodges 20% of attacks.' });
  def('javelinman', { tier: 1, name: 'Javelineer', cost: 40, role: 'ranged', hp: 58, dmg: 11, cd: 1.45, range: 235, speed: 60, armor: 3, r: 10, mass: 1, shape: 'spear', color: '#6a8ab0', proj: { kind: 'javelin', speed: 540 }, onHit: { slow: [0.3, 1.5] },
    desc: 'It need not kill. It need only stay in the leg.', adesc: 'Heavy Javelin: hits slow by 30% for 1.5s.' });
  def('sparkadept', { tier: 1, name: 'Spark Adept', cost: 42, role: 'caster', hp: 48, dmg: 9, cd: 1.5, range: 210, speed: 54, armor: 0, r: 9.5, mass: 0.9, dtype: 'magic', shape: 'staff', color: '#6a9ae0', proj: { kind: 'spark', speed: 520 }, abil: { id: 'chain', cd: 6, dmg: 18, n: 2, jump: 110, fall: 0.8, range: 220, name: 'Spark' },
    desc: 'Every hair on end, and very proud of it.', adesc: 'Spark: lightning leaps between 2 enemies.' });
  def('campcook', { tier: 1, name: 'Camp Cook', cost: 42, role: 'support', hp: 112, dmg: 10, cd: 1.2, speed: 56, armor: 6, r: 10.5, mass: 1.2, shape: 'mace', color: '#d8c8a8', aura: { r: 210, hp: 0.08 },
    desc: 'Nobody asks what is in the pot. Everybody comes back for more.', adesc: 'Hot Broth: allies nearby have 8% more max health.' });
  def('youngbull', { tier: 1, name: 'Young Bull', cost: 44, role: 'cav', hp: 118, dmg: 13, cd: 1.5, speed: 82, armor: 6, r: 13, mass: 2.6, shape: 'beast', color: '#5a3426', tags: ['beast', 'cav'], abil: { id: 'charge', cd: 9, speed: 380, dist: 300, mul: 2, knock: 260, min: 80, max: 360, first: true, name: 'Bull Rush' },
    desc: 'Half grown, wholly offended.', adesc: 'Bull Rush: charges the first enemy in its way for 200% attack damage and throws it back.' });
  def('firepot', { tier: 1, name: 'Firepot Thrower', cost: 44, role: 'siege', hp: 66, dmg: 14, cd: 2.6, range: 215, minRange: 60, speed: 52, armor: 2, r: 10, mass: 1, shape: 'bomb', color: '#c8682e', proj: { kind: 'firepot', speed: 280, lob: true, aoe: 32, burn: [3, 3] },
    desc: 'Eyebrows are the first thing the trade takes.', adesc: 'Lobs a pot of fire a short way onto a small area, setting it alight.' });

  // ---------------- Tier 2: Uncommon ----------------
  def('chirurgeon', { tier: 2, name: 'Field Surgeon', cost: 80, role: 'support', hp: 72, dmg: 5, cd: 1.5, range: 170, speed: 56, armor: 0, r: 9.5, mass: 0.9, dtype: 'magic', shape: 'holy', color: '#d8e8e0', proj: { kind: 'orb', speed: 380 }, abil: { id: 'purify', cd: 9, r: 150, amt: 12 },
    desc: 'Steady hands, strong spirits and a bone saw.', adesc: 'Purge: nearby allies shake off burning, poison, slows, stuns and fear, and are healed a little.' });
  def('warox', { tier: 2, name: 'War Ox', cost: 130, role: 'tank', hp: 430, dmg: 22, cd: 1.6, speed: 58, armor: 14, r: 22, mass: 6, wide: true, shape: 'beast', color: '#8a6a4a', onHit: { knock: 140 }, immune: ['knock'], tags: ['beast', 'large'],
    desc: 'A ton of bad temper in a padded coat. Stands across two posts.', adesc: 'On hit: tosses its victim back down the road. Cannot be knocked back.' });
  def('sellogre', { tier: 2, name: 'Ogre Sellsword', cost: 140, role: 'melee', hp: 330, dmg: 24, cd: 1.9, speed: 52, armor: 8, r: 23, mass: 7, wide: true, shape: 'giant', color: '#a89068', cleave: 30, tags: ['large'],
    desc: 'Works for meat. Hits two or three men at a time.', adesc: 'Cleave: every swing hits the enemies beside its target.' });
  def('swordsman', { name: 'Swordsman', tier: 2, cost: 65, role: 'melee', hp: 112, dmg: 13, cd: 1.0, speed: 60, armor: 18, r: 10.5, mass: 1.2,
    shape: 'sword', color: '#6f8fc4', riposte: 0.3,
    desc: 'Well-drilled man-at-arms.', adesc: 'Riposte: 30% chance to strike back instantly when hit in melee.' });
  def('crossbowman', { name: 'Crossbowman', tier: 2, cost: 70, role: 'ranged', hp: 74, dmg: 26, cd: 2.3, range: 285, speed: 54, armor: 5, r: 10, mass: 1,
    shape: 'xbow', color: '#7aa37a', proj: { kind: 'bolt', speed: 720, pierce: 1, apierce: 0.5 },
    desc: 'Slow, heavy bolts that punch through armor.', adesc: 'Piercing Bolt: bolts ignore 50% armor and pass through to a second enemy.' });
  def('berserker', { name: 'Berserker', tier: 2, cost: 75, role: 'melee', hp: 105, dmg: 14, cd: 1.0, speed: 72, armor: 0, r: 10.5, mass: 1.1,
    shape: 'axe', color: '#c46a4a', cleave: 26, frenzy: 1.0,
    desc: 'Unarmored and furious. Every swing cleaves.', adesc: 'Frenzy: attacks up to 100% faster as his health drops. Attacks hit all enemies around the target.' });
  def('rogue', { name: 'Rogue', tier: 2, cost: 70, role: 'skirm', hp: 75, dmg: 13.5, cd: 0.8, speed: 88, armor: 0, r: 9.5, mass: 0.9,
    shape: 'dagger', color: '#7d6a8f', prefer: 'busy', abil: { id: 'backstab', cd: 6, crit: 2.5, flank: 1.6 },
    desc: 'Fights dirty: works around the melee and knifes whoever is looking the other way.', adesc: 'Backstab: a vicious strike for 250% attack damage - 400% if the victim is busy fighting someone else.' });
  def('pyromancer', { name: 'Pyromancer', tier: 2, cost: 85, role: 'caster', hp: 60, dmg: 10, cd: 1.6, range: 235, speed: 54, armor: 0, r: 9.5, mass: 0.9, dtype: 'magic',
    shape: 'staff', color: '#ee7a3a', proj: { kind: 'fire', speed: 420 }, abil: { id: 'fireball', cd: 6.5, dmg: 26, aoe: 62, burn: [5, 3], range: 260 },
    desc: 'Burns clustered enemies to cinders.', adesc: 'Fireball: explodes in an area and sets enemies ablaze.' });
  def('frostwitch', { name: 'Frost Witch', tier: 2, cost: 85, role: 'caster', hp: 60, dmg: 9, cd: 1.5, range: 225, speed: 54, armor: 0, r: 9.5, mass: 0.9, dtype: 'magic',
    shape: 'staff', color: '#7fd0ee', proj: { kind: 'ice', speed: 440 }, onHit: { slow: [0.2, 1] }, abil: { id: 'frost', cd: 8, dmg: 22, aoe: 80, slow: [0.5, 3], range: 250 },
    desc: 'Slows whole packs to a crawl.', adesc: 'Frost Burst: chills an area, slowing enemies by 50% for 3s.' });
  def('cleric', { name: 'Cleric', tier: 2, cost: 90, role: 'support', hp: 85, dmg: 8, cd: 1.4, range: 150, speed: 56, armor: 12, r: 10, mass: 1.1, dtype: 'magic',
    shape: 'holy', color: '#f5d97a', proj: { kind: 'orb', speed: 400 }, abil: { id: 'healpulse', cd: 7, amt: 20, r: 130 },
    desc: 'Battle chaplain. Heals everyone standing near him.', adesc: 'Prayer of Mending: heals all allies within a wide radius.' });
  def('bard', { name: 'Bard', tier: 2, cost: 75, role: 'support', hp: 66, dmg: 6, cd: 1.2, range: 185, speed: 60, armor: 0, r: 9.5, mass: 0.9,
    shape: 'lute', color: '#e58fc4', proj: { kind: 'note', speed: 420 }, aura: { r: 140, as: 0.15 }, abil: { id: 'warsong', cd: 14, r: 190, haste: 1.3, dur: 4 },
    desc: 'Keeps the march in step. Position him among your fighters.', adesc: 'Marching Tune: allies nearby attack 15% faster. Crescendo: briefly hastens everyone around him.' });
  def('halberdier', { name: 'Halberdier', tier: 2, cost: 72, role: 'melee', hp: 96, dmg: 18, cd: 1.45, reach: 30, speed: 56, armor: 14, r: 10.5, mass: 1.2,
    shape: 'halberd', color: '#a3906a', cleave: 24,
    desc: 'Sweeping polearm strikes from the second rank.', adesc: 'Sweep: long-reach attacks hit several enemies.' });
  def('bannerman', { name: 'Standard Bearer', tier: 2, cost: 70, role: 'support', hp: 95, dmg: 7, cd: 1.3, speed: 56, armor: 15, r: 10.5, mass: 1.2,
    shape: 'banner', color: '#d94f4f', aura: { r: 150, dmg: 0.12, armor: 8 },
    desc: 'Carries the colours. Barely fights, but everyone near him fights harder.', adesc: 'Rallying Standard: allies nearby deal +12% damage and gain +8 armor.' });
  def('apprentice', { name: 'Apprentice', tier: 2, cost: 60, role: 'support', hp: 62, dmg: 8, cd: 1.5, range: 215, speed: 54, armor: 0, r: 9.5, mass: 0.9, dtype: 'magic',
    shape: 'staff', color: '#b9a5ee', proj: { kind: 'arcane', speed: 460 }, aura: { r: 140, acd: 0.2 },
    desc: 'Casts little himself, but feeds power to everyone around him. Post him among soldiers with abilities.', adesc: 'Attunement: the abilities of allies nearby recharge 20% faster.' });

  // ---------------- Tier 3: Rare ----------------
  def('knight', { name: 'Knight', tier: 3, cost: 150, role: 'cav', hp: 195, dmg: 24, cd: 1.3, speed: 96, armor: 35, r: 13.5, mass: 3,
    shape: 'lance', color: '#c9d2e8', tags: ['cav'], abil: { id: 'charge', cd: 9, speed: 430, dist: 330, mul: 2.4, knock: 300, min: 90, max: 400 },
    desc: 'Heavy cavalry. Smashes through formations.', adesc: 'Lance Charge: gallops through enemies, dealing heavy damage and hurling them aside.' });
  def('paladin', { name: 'Paladin', tier: 3, cost: 160, role: 'tank', hp: 205, dmg: 15, cd: 1.2, speed: 56, armor: 40, r: 11.5, mass: 2,
    shape: 'hammer', color: '#f0e6b8', aura: { r: 130, armor: 10 }, vsTag: { undead: 1.5, demon: 1.5 }, abil: { id: 'consecrate', cd: 12, r: 105, heal: 0.12, dmg: 34 },
    desc: 'Holy bulwark. Bane of the dead and the damned.', adesc: 'Consecrate: a burst of holy light heals the allies around him for 12% and smites the enemies there. Nearby allies gain +10 armor.' });
  def('ranger', { name: 'Ranger', tier: 3, cost: 140, role: 'ranged', hp: 99, dmg: 20, cd: 1.4, range: 330, speed: 62, armor: 3, r: 9.5, mass: 0.9, crit: 0.1,
    shape: 'bow', color: '#4f9a5c', proj: { kind: 'arrow', speed: 660 }, abil: { id: 'aimed', cd: 6, mul: 3.5, range: 430 },
    desc: 'Master archer with enormous reach.', adesc: 'Aimed Shot: an unerring arrow that arcs over the melee into the most dangerous enemy.' });
  def('stormcaller', { name: 'Stormcaller', tier: 3, cost: 150, role: 'caster', hp: 86, dmg: 14, cd: 1.5, range: 240, speed: 54, armor: 0, r: 9.5, mass: 0.9, dtype: 'magic',
    shape: 'staff', color: '#74a8ff', proj: { kind: 'spark', speed: 600 }, abil: { id: 'chain', cd: 5.5, dmg: 26, n: 5, jump: 130, fall: 0.85, range: 270 },
    desc: 'Lightning leaps from foe to foe.', adesc: 'Chain Lightning: strikes a target and arcs to 4 more enemies nearby.' });
  def('necromancer', { name: 'Gravecaller', tier: 3, cost: 150, role: 'caster', hp: 91, dmg: 13, cd: 1.5, range: 220, speed: 52, armor: 0, r: 9.5, mass: 0.9, dtype: 'magic',
    shape: 'staff', color: '#8a7ab0', proj: { kind: 'shadow', speed: 420 }, onHit: { vuln: [1.1, 3] }, abil: { id: 'drain', cd: 5, dmg: 34, heal: 0.7, range: 250 },
    desc: 'A hedge necromancer on your payroll. Don\'t ask.', adesc: 'Wither: whatever her bolts hit takes 10% more damage for 3s. Soul Drain: wounds an enemy and gives 70% of the life to a hurt ally.' });
  def('druid', { name: 'Druid', tier: 3, cost: 145, role: 'support', hp: 114, dmg: 10, cd: 1.4, range: 200, speed: 56, armor: 5, r: 10, mass: 1, dtype: 'magic',
    shape: 'staff', color: '#6fbf62', proj: { kind: 'thorn', speed: 440 }, aura: { r: 150, regen: 0.012 }, abil: { id: 'roots', cd: 10, dmg: 12, aoe: 85, dur: 2.5, range: 240 },
    desc: 'Nature\'s warden. Roots foes in place and keeps allies alive.', adesc: 'Entangle: roots enemies in an area. Regrowth: nearby allies slowly regenerate in battle.' });
  def('alchemist', { name: 'Alchemist', tier: 3, cost: 135, role: 'ranged', hp: 91, dmg: 16, cd: 1.9, range: 215, speed: 56, armor: 0, r: 9.5, mass: 0.9,
    shape: 'bomb', color: '#b6d943', proj: { kind: 'bomb', speed: 300, lob: true, aoe: 44, knock: 90 }, abil: { id: 'acid', cd: 9, aoe: 70, dur: 5, vuln: 1.25, dmg: 16, poison: [4, 5], range: 240 },
    desc: 'Lobs explosive flasks over the front line.', adesc: 'Bombs explode in an area. Acid Flask: those it splashes are poisoned and take +25% damage for 5s.' });
  def('ballista', { name: 'Ballista', tier: 3, cost: 150, role: 'siege', hp: 125, dmg: 62, cd: 4.0, range: 430, speed: 34, armor: 10, r: 14, mass: 3,
    shape: 'ballista', color: '#9a7b55', proj: { kind: 'ballista', speed: 820, pierce: 99, apierce: 0.5, knock: 160, r: 6 },
    desc: 'Crewed siege engine. Slow to load, devastating down a lane.', adesc: 'Impale: bolts pierce every enemy in a line, ignoring 50% armor and knocking them back.' });
  def('monk', { name: 'Monk', tier: 3, cost: 130, role: 'melee', hp: 120, dmg: 13, cd: 0.55, speed: 88, armor: 0, r: 9.5, mass: 1, dodge: 0.3,
    shape: 'fist', color: '#e0a040', abil: { id: 'palm', cd: 6, mul: 2.2, knock: 340, stun: 1.0 },
    desc: 'A blur of fists. Hard to hit.', adesc: 'Dodges 30% of attacks. Palm Strike: stuns and launches the target away.' });
  def('ironbreaker', { name: 'Ironbreaker', tier: 3, cost: 155, role: 'tank', hp: 235, dmg: 14, cd: 1.3, speed: 46, armor: 55, r: 11, mass: 3.4,
    shape: 'hammer', color: '#8d8f98', immune: ['knock'], abil: { id: 'slam', cd: 9, r: 85, mul: 1.2, stun: 1.2, knock: 60 },
    desc: 'Dwarf in a walking fortress of plate. Cannot be shoved.', adesc: 'Ground Slam: stuns every enemy around him. Immune to knockback.' });
  // (the id is the old Beastmaster's: his boar is gone, the boar spear stayed)
  def('beastmaster', { name: 'Huntsman', tier: 3, cost: 145, role: 'melee', hp: 165, dmg: 28, cd: 1.3, reach: 34, speed: 60, armor: 14, r: 10.5, mass: 1.3,
    shape: 'spear', color: '#b0763a', brace: true, vsTag: { beast: 1.4 }, onHit: { slow: [0.3, 1.5] },
    desc: 'Hunts boar for a living. A man in armor is only a slower boar.', adesc: 'Boar Spear: very long reach from the second rank; hits slow by 30%. Brace: breaks charges. +40% damage to beasts.' });
  def('witchhunter', { name: 'Witch Hunter', tier: 3, cost: 135, role: 'ranged', hp: 104, dmg: 18, cd: 1.6, range: 265, speed: 60, armor: 5, r: 9.5, mass: 1,
    shape: 'gun', color: '#5a5f6e', proj: { kind: 'shot', speed: 900 }, vsTag: { caster: 1.6, summon: 1.6, undead: 1.25, demon: 1.25 }, abil: { id: 'silence', cd: 7, mul: 2.5, dur: 5, range: 340 },
    desc: 'Hunts spellcasters and their creatures.', adesc: 'Silver Shot: a heavy shot that silences an enemy caster for 5s. +60% damage to casters and summons.' });
  def('runesmith', { name: 'Runesmith', tier: 3, cost: 140, role: 'support', hp: 112, dmg: 10, cd: 1.3, range: 140, speed: 50, armor: 25, r: 10.5, mass: 1.6, dtype: 'magic',
    shape: 'rune', color: '#5fd0c8', proj: { kind: 'rune', speed: 420 }, abil: { id: 'runeshield', cd: 4.5, cut: 0.35, dur: 5, range: 230 },
    desc: 'Dwarven rune-priest. His runes turn skin to stone for a few breaths.', adesc: 'Rune of Stone: the ally in most danger takes 35% less damage for 5s.' });

  def('stalker', { tier: 3, name: 'Stalker', cost: 138, role: 'skirm', hp: 102, dmg: 20, cd: 0.9, speed: 92, armor: 3, r: 9.5, mass: 0.9, dodge: 0.15, shape: 'dagger', color: '#6a7a4a', prefer: 'weak', abil: { id: 'mark', cd: 8, range: 340, vuln: 1.3, dur: 6 },
    desc: 'Picks the one that matters and makes sure everyone knows it.', adesc: 'Mark for Death: the strongest enemy in reach takes 30% more damage from every source for 6s.' });
  // (moved down from rare to uncommon, with an uncommon's strength and price: user, 2026-12-20; the War Rhino took its place)
  def('direbear', { tier: 2, name: 'Dire Bear', cost: 145, role: 'melee', hp: 290, dmg: 17, cd: 1.3, speed: 78, armor: 8, r: 22, mass: 6, wide: true, shape: 'beast', color: '#5a4030', cleave: 28, tags: ['beast', 'large'], abil: { id: 'slam', cd: 10, r: 80, mul: 1.0, stun: 0.7, knock: 120 },
    desc: 'Raised from a cub by someone who is no longer with us.', adesc: 'Maul: rears and comes down on everything around it, stunning for 0.7s.' });
  def('troll', { tier: 3, name: 'Bridge Troll', cost: 240, role: 'tank', hp: 440, dmg: 24, cd: 1.7, speed: 50, armor: 12, r: 23, mass: 7, wide: true, shape: 'giant', color: '#6a9a62', cleave: 26, regen: 0.02, tags: ['large'],
    desc: 'Paid in goats. Very hard to kill and slow to notice it is hurt.', adesc: 'Regenerates 2% of its health every second. Cleaves.' });
  def('drake', { tier: 3, name: 'Drake', cost: 255, role: 'melee', hp: 330, dmg: 21, cd: 1.3, speed: 96, armor: 18, r: 22, mass: 5, wide: true, flying: true, shape: 'dragon', color: '#c8862a', tags: ['beast', 'large'], abil: { id: 'breath', cd: 8, dmg: 34, len: 160, arc: 0.55, burn: [5, 3] },
    desc: 'A young dragon, barely the length of a wagon. It will grow no further on army rations.', adesc: 'Flying. Fire Breath: a short cone of flame that leaves its victims burning.' });

  // ---------------- Tier 4: Epic ----------------
  def('cataphract', { tier: 4, name: 'Cataphract', cost: 275, role: 'cav', hp: 360, dmg: 30, cd: 1.3, speed: 90, armor: 40, r: 14, mass: 4.5, shape: 'lance', color: '#b8a050', immune: ['knock'], tags: ['cav'], abil: { id: 'charge', cd: 8, speed: 430, dist: 340, mul: 2.8, knock: 340, min: 90, max: 420 },
    desc: 'Horse and rider in one coat of scale. Nothing in the way stays in the way.', adesc: 'Charge: rides through the enemy line for 280% attack damage. Cannot be knocked back.' });
  def('mammoth', { tier: 4, name: 'War Mammoth', cost: 465, role: 'cav', hp: 760, dmg: 38, cd: 1.7, speed: 70, armor: 25, r: 26, mass: 11, wide: true, shape: 'beast', color: '#7a5a42', cleave: 40, onHit: { knock: 220 }, immune: ['knock', 'fear'], tags: ['beast', 'large', 'cav'], abil: { id: 'charge', cd: 11, speed: 330, dist: 300, mul: 2.2, knock: 380, min: 80, max: 380 },
    desc: 'The northmen ride them. The road shakes.', adesc: 'Trample: charges through the enemy line, hurling aside everything it touches. Cleaves.' });
  def('stormgiant', { tier: 4, name: 'Storm Giant', cost: 465, role: 'caster', hp: 520, dmg: 30, cd: 1.8, range: 260, speed: 50, armor: 15, r: 24, mass: 9, wide: true, dtype: 'magic', shape: 'giant', color: '#6a8ad8', proj: { kind: 'spark', speed: 640 }, tags: ['large'], abil: { id: 'chain', cd: 6, dmg: 44, n: 6, jump: 150, fall: 0.88, range: 290 },
    desc: 'Came down from the cloud line to see what the noise was.', adesc: 'Chain Lightning: leaps between up to 6 enemies.' });
  def('templar', { tier: 4, name: 'Templar', cost: 280, role: 'tank', hp: 360, dmg: 20, cd: 1.2, speed: 56, armor: 50, r: 11.5, mass: 2.4, shape: 'shield', color: '#e8e0d0', vsTag: { undead: 1.3, demon: 1.3 }, abil: { id: 'bulwark', cd: 12, r: 150, cut: 0.3, dur: 4 },
    desc: 'Sworn to stand between. Where he plants his shield, the line holds.', adesc: 'Bulwark: every ally nearby takes 30% less damage for 4s.' });
  def('plaguedoctor', { tier: 4, name: 'Plague Doctor', cost: 260, role: 'ranged', hp: 150, dmg: 22, cd: 1.6, range: 230, speed: 56, armor: 0, r: 9.5, mass: 0.9, shape: 'bomb', color: '#5a7a4a', proj: { kind: 'bomb', speed: 300, lob: true, aoe: 40, poison: [6, 4] }, abil: { id: 'acid', cd: 8, aoe: 85, dur: 6, vuln: 1.3, dmg: 20, poison: [9, 5], range: 260 },
    desc: 'He knows exactly what is in the flasks. That is the worrying part.', adesc: 'Miasma: a bursting flask that poisons an area and makes its victims take 30% more damage for 6s.' });
  def('valkyrie', { tier: 4, name: 'Valkyrie', cost: 285, role: 'skirm', hp: 240, dmg: 28, cd: 0.9, speed: 120, armor: 20, r: 12, mass: 1.6, flying: true, shape: 'wing', color: '#e8d8a0', prefer: 'weak', abil: { id: 'dive', cd: 7, mul: 2.2, aoe: 50, stun: 0.6, range: 420, knock: 120 },
    desc: 'Chooses who falls. Mostly archers.', adesc: 'Flying. Skyfall: drops onto a distant marksman or caster for 220% attack damage.' });
  def('thornguard', { tier: 4, name: 'Thornguard', cost: 270, role: 'tank', hp: 420, dmg: 16, cd: 1.3, speed: 50, armor: 40, r: 11.5, mass: 2.6, shape: 'shield', color: '#4a7a3a', thorns: 0.4, immune: ['knock'], abil: { id: 'shieldwall', cd: 10, dur: 4, r: 130, taunt: 3.5 },
    desc: 'Armor grown, not forged. Striking it is a mistake.', adesc: 'Thorns: returns 40% of melee damage to the attacker. Shield Wall: taunts nearby enemies and takes 60% less damage for 4s.' });
  def('griffin', { name: 'Griffin Rider', tier: 4, cost: 280, role: 'cav', hp: 265, dmg: 30, cd: 1.2, speed: 122, armor: 20, r: 16, mass: 3, flying: true,
    shape: 'wing', color: '#d9c07a', tags: ['cav', 'large'], prefer: 'weak', abil: { id: 'dive', cd: 8, mul: 1.8, aoe: 70, stun: 0.8, range: 420, knock: 180 },
    desc: 'Flies over the battle line to strike wherever you need.', adesc: 'Flying. Dive: crashes into the enemy backline, stunning everything it lands on.' });
  // (the id is the old Conjurer's)
  def('conjurer', { name: 'Binder', tier: 4, cost: 300, role: 'caster', hp: 146, dmg: 22, cd: 1.4, range: 250, speed: 54, armor: 0, r: 10, mass: 0.9, dtype: 'magic',
    shape: 'staff', color: '#5ac8d8', proj: { kind: 'arcane', speed: 500 }, onHit: { slow: [0.25, 1.5] }, abil: { id: 'prison', cd: 8, n: 3, dur: 3, name: 'Arcane Bonds', text: 'Binds 3 enemies where they stand: held fast for 3s and silenced for 1.8s.' },
    desc: 'Why fight a champion when you can simply stop him?', adesc: 'Her bolts slow by 25%. Arcane Bonds: 3 enemies are held fast for 3s and silenced.' });
  def('archmage', { name: 'Archmage', tier: 4, cost: 300, role: 'caster', hp: 129, dmg: 20, cd: 1.3, range: 285, speed: 54, armor: 0, r: 10, mass: 0.9, dtype: 'magic',
    shape: 'staff', color: '#a06cf0', proj: { kind: 'arcane', speed: 540 }, abil: { id: 'meteor', cd: 10, dmg: 90, aoe: 110, delay: 1.2, range: 340, burn: [6, 3] },
    desc: 'Calls down the sky itself.', adesc: 'Meteor: after a short delay, obliterates a wide area.' });
  def('golem', { name: 'War Golem', tier: 4, cost: 450, role: 'tank', hp: 620, dmg: 34, cd: 1.8, speed: 44, armor: 50, r: 22, mass: 8,
    shape: 'golem', color: '#8f9aa0', cleave: 46, onHit: { knock: 200 }, noHeal: true, immune: ['stun', 'fear', 'poison', 'root', 'knock'], scarRate: 0.5, tags: ['construct', 'large'],
    desc: 'A walking siege tower of stone and iron.', adesc: 'Sweeping blows hurl enemies back. Immune to control. Cannot be healed in battle, but scars half as fast.' });
  def('bloodknight', { name: 'Blood Knight', tier: 4, cost: 260, role: 'melee', hp: 285, dmg: 30, cd: 1.0, speed: 66, armor: 25, r: 11.5, mass: 1.8,
    shape: 'sword', color: '#a81f2f', lifesteal: 0.25, abil: { id: 'bloodrage', cd: 12, cost: 0.1, dur: 5, haste: 1.5, might: 1.4 },
    desc: 'Feeds on the slaughter.', adesc: '25% life steal. Blood Rage: spends 10% health for a burst of speed and power.' });
  def('shadowblade', { name: 'Shadowblade', tier: 4, cost: 250, role: 'skirm', hp: 112, dmg: 30, cd: 0.8, speed: 100, armor: 5, r: 9.5, mass: 0.9, dodge: 0.15,
    shape: 'dagger', color: '#4a4466', prefer: 'weak', abil: { id: 'backstab', cd: 6, crit: 3, exec: 0.35, reset: true },
    desc: 'Finishes what others start.', adesc: 'Hunts the weakest enemy in reach. Execute: strikes for triple attack damage, doubled against enemies below 35% health. A kill readies it again at once.' });
  def('priestess', { name: 'High Priestess', tier: 4, cost: 300, role: 'support', hp: 157, dmg: 12, cd: 1.4, range: 220, speed: 56, armor: 5, r: 10, mass: 0.9, dtype: 'magic',
    shape: 'holy', color: '#fff2c4', proj: { kind: 'holy', speed: 520 }, resurrect: true, abil: { id: 'chainheal', cd: 4, amt: 34, n: 3, range: 240 },
    desc: 'Death itself hesitates in her presence.', adesc: 'Chain Heal: heals 3 wounded allies. Intercession: once per battle, an ally who would die is saved instead.' });
  def('giant', { name: 'Hill Giant', tier: 4, cost: 435, role: 'ranged', hp: 540, dmg: 46, cd: 2.4, range: 250, speed: 50, armor: 15, r: 24, mass: 9,
    shape: 'giant', color: '#b08f6a', tags: ['large'], proj: { kind: 'boulder', speed: 270, lob: true, aoe: 58, knock: 200 }, abil: { id: 'slam', cd: 7, r: 82, mul: 1.0, stun: 0.5, knock: 320 },
    desc: 'Mercenary giant. Hurls boulders, stomps what gets close.', adesc: 'Boulders crush an area. Stomp: knocks back everything around him.' });
  def('chronomancer', { name: 'Chronomancer', tier: 4, cost: 280, role: 'caster', hp: 129, dmg: 14, cd: 1.4, range: 250, speed: 54, armor: 0, r: 10, mass: 0.9, dtype: 'magic',
    shape: 'staff', color: '#58e0d0', proj: { kind: 'arcane', speed: 500 }, abil: { id: 'timewarp', cd: 13, r: 130, dur: 4.5, slow: 0.5, haste: 1.3, range: 280 },
    desc: 'Bends time around the battle line.', adesc: 'Time Warp: enemies caught in the burst are slowed 50% and allies hastened 30%, for 4.5s.' });
  def('warlord', { name: 'Warlord', tier: 4, cost: 270, role: 'melee', hp: 330, dmg: 32, cd: 1.3, speed: 62, armor: 35, r: 12.5, mass: 2.4,
    shape: 'axe', color: '#b8552a', cleave: 34, aura: { r: 140, dmg: 0.1 }, abil: { id: 'warcry', cd: 12, r: 140, fear: 1.8, might: 1.25, dur: 5 },
    desc: 'A veteran commander who leads from the front.', adesc: 'War Cry: terrifies nearby enemies and empowers allies. Cleaving attacks; allies nearby deal +10% damage.' });
  def('bombard', { name: 'Dwarven Bombard', tier: 4, cost: 260, role: 'siege', hp: 155, dmg: 72, cd: 4.6, range: 480, minRange: 110, speed: 30, armor: 15, r: 15, mass: 4,
    shape: 'cannon', color: '#6a5a4a', proj: { kind: 'shell', speed: 330, lob: true, aoe: 86, knock: 220 },
    desc: 'Black-powder mortar. Enormous range, enormous blast, cannot fire at point-blank.', adesc: 'Shells explode in a huge area and scatter enemies.' });

  // ---------------- Tier 5: Legendary ----------------
  def('dragon', { name: 'Dragon', tier: 5, cost: 900, role: 'melee', hp: 920, dmg: 50, cd: 1.4, speed: 92, armor: 35, r: 28, mass: 10, flying: true,
    shape: 'dragon', color: '#d8402a', cleave: 50, immune: ['fear', 'knock'], tags: ['large', 'beast'], abil: { id: 'breath', cd: 7, dmg: 70, len: 210, arc: 0.6, burn: [10, 4] },
    desc: 'A living catastrophe.', adesc: 'Flying. Fire Breath: incinerates everything in a wide cone.' });
  def('seraph', { name: 'Seraph', tier: 5, cost: 560, role: 'support', hp: 430, dmg: 15, cd: 1.2, range: 240, speed: 80, armor: 20, r: 13, mass: 2, flying: true, dtype: 'magic',
    shape: 'wing', color: '#fffbe0', proj: { kind: 'holy', speed: 620 }, vsTag: { undead: 1.4, demon: 1.4 }, abil: { id: 'divine', cd: 13, heal: 0.2, dmg: 60, r: 230 },
    desc: 'A winged herald of the old gods.', adesc: 'Flying. Divine Light: heals every ally nearby for 20% and smites every enemy in the radius.' });
  def('treant', { name: 'Ancient Treant', tier: 5, cost: 780, role: 'tank', hp: 1150, dmg: 40, cd: 1.9, speed: 40, armor: 40, r: 28, mass: 12,
    shape: 'tree', color: '#5a8a3c', cleave: 44, regen: 0.012, scarRate: 0.5, aura: { r: 150, regen: 0.01 }, immune: ['knock', 'fear'], tags: ['large'], abil: { id: 'roots', cd: 9, dmg: 40, aoe: 110, dur: 3, range: 220 },
    desc: 'The forest walks with you.', adesc: 'Regenerates in battle and shelters nearby allies. Entangle roots whole packs. Scars half as fast.' });
  def('swordsaint', { name: 'Sword Saint', tier: 5, cost: 500, role: 'melee', hp: 390, dmg: 33, cd: 0.6, speed: 96, armor: 20, r: 11, mass: 1.5, dodge: 0.25,
    shape: 'sword', color: '#f0f4ff', crit: 0.15, abil: { id: 'bladedance', cd: 8, hits: 6, mul: 1.5, range: 150 },
    desc: 'One blade, a hundred cuts.', adesc: 'Blade Dance: a storm of 6 cuts shared among the enemies around him, 3 at most on a lone enemy. Dodges 25% of attacks.' });
  def('phoenix', { name: 'Phoenix', tier: 5, cost: 580, role: 'ranged', hp: 520, dmg: 28, cd: 1.0, range: 200, speed: 100, armor: 10, r: 16, mass: 2, flying: true, dtype: 'magic',
    shape: 'wing', color: '#ff9a2a', proj: { kind: 'fire', speed: 540 }, onHit: { burn: [8, 3] }, rebirth: { r: 130, dmg: 90 }, immune: ['burn'], tags: ['beast'], abil: { id: 'firerain', cd: 8, aoe: 90, dmg: 44, burn: [9, 3], range: 270, delay: 0.6 },
    desc: 'Dies in flame. Rises in flame.', adesc: 'Flying. Rebirth: once per battle, explodes on death and returns to life. Rains fire on clustered enemies.' });

  def('wyrm', { tier: 5, name: 'Elder Wyrm', cost: 870, role: 'melee', hp: 1000, dmg: 46, cd: 1.5, speed: 70, armor: 40, r: 28, mass: 12, wide: true, shape: 'dragon', color: '#5a9a3a', cleave: 50, onHit: { poison: [10, 4] }, immune: ['fear', 'knock', 'poison'], tags: ['large', 'beast'], abil: { id: 'breath', cd: 7, dmg: 60, len: 200, arc: 0.6, poison: [12, 5] },
    desc: 'Wingless, older than the road, and venomous from end to end.', adesc: 'Venom Breath: a cone of poison. Its bite poisons too.' });
  def('titan', { tier: 5, name: 'Titan', cost: 840, role: 'melee', hp: 1150, dmg: 62, cd: 1.8, speed: 52, armor: 35, r: 28, mass: 13, wide: true, shape: 'giant', color: '#c8b890', cleave: 56, immune: ['knock', 'fear'], tags: ['large'], abil: { id: 'slam', cd: 8, r: 110, mul: 1.2, stun: 1.2, knock: 300 },
    desc: 'The last of the builders of the old walls.', adesc: 'Earthshaker: a blow that stuns and scatters everything around it.' });
  def('brasscolossus', { tier: 5, name: 'Brass Colossus', cost: 840, role: 'tank', hp: 1350, dmg: 36, cd: 1.9, speed: 40, armor: 70, r: 28, mass: 14, wide: true, shape: 'golem', color: '#c8a040', cleave: 44, thorns: 0.25, scarRate: 0.5, aura: { r: 150, armor: 12 }, immune: ['stun', 'fear', 'poison', 'root', 'knock'], tags: ['construct', 'large'], abil: { id: 'shieldwall', cd: 12, dur: 5, r: 150, taunt: 4 },
    desc: 'Cast in one pour for a king nobody remembers.', adesc: 'Allies nearby gain +12 armor. Returns 25% of melee damage. Taunts nearby enemies.' });
  def('roc', { tier: 5, name: 'Roc', cost: 855, role: 'cav', hp: 760, dmg: 44, cd: 1.3, speed: 124, armor: 15, r: 26, mass: 8, wide: true, flying: true, shape: 'wing', color: '#a87a4a', prefer: 'weak', tags: ['beast', 'large'], abil: { id: 'dive', cd: 7, mul: 2.2, aoe: 100, stun: 1.0, range: 460, knock: 280 },
    desc: 'Carries off oxen. Carries off the men who own them.', adesc: 'Flying. Stoop: falls on the enemy rear, stunning and scattering a wide area.' });
  def('lich', { tier: 5, name: 'Lich', cost: 560, role: 'caster', hp: 300, dmg: 24, cd: 1.4, range: 260, speed: 52, armor: 5, r: 10, mass: 1, dtype: 'magic', shape: 'staff', color: '#7ad0c0', proj: { kind: 'shadow', speed: 460 }, abils: [{ id: 'frost', cd: 6, dmg: 70, aoe: 115, slow: [0.5, 3.5], range: 290, name: 'Grave Chill', text: 'The cold of the tomb on a wide area: {dmg} damage, and everything in it is slowed 50% for 3.5s.' }, { id: 'drain', cd: 5, dmg: 70, heal: 0.6, range: 280 }],
    desc: 'Dead for longer than the kingdom has stood, and still under contract.', adesc: 'Grave Chill: a wide burst of cold that slows by 50%. Soul Drain: wounds an enemy and gives the life to a hurt ally.' });
  def('archon', { tier: 5, name: 'Archon', cost: 570, role: 'support', hp: 420, dmg: 16, cd: 1.3, range: 230, speed: 80, armor: 25, r: 13, mass: 2, flying: true, dtype: 'magic', shape: 'wing', color: '#a8d0ff', proj: { kind: 'holy', speed: 600 }, aura: { r: 160, armor: 12 }, abil: { id: 'bulwark', cd: 10, r: 190, cut: 0.4, dur: 4.5 },
    desc: 'A shield-bearer of the upper air.', adesc: 'Flying. Allies nearby gain +12 armor. Aegis: every ally in a wide circle takes 40% less damage for 4.5s.' });
  def('marshal', { tier: 5, name: 'Grand Marshal', cost: 540, role: 'support', hp: 430, dmg: 26, cd: 1.2, speed: 60, armor: 35, r: 11.5, mass: 2, shape: 'banner', color: '#c8a040', aura: { r: 170, dmg: 0.15, as: 0.1 }, abil: { id: 'warsong', cd: 12, r: 200, haste: 1.3, might: 1.25, dur: 5 },
    desc: 'Has won more battles than anyone living. Lost some too, and learned more from those.', adesc: 'Allies nearby deal +15% damage and attack 10% faster. Order of the Day: allies attack 30% faster and hit 25% harder for 5s.' });
  def('vampire', { tier: 5, name: 'Vampire Lord', cost: 550, role: 'melee', hp: 460, dmg: 40, cd: 0.9, speed: 92, armor: 15, r: 11, mass: 1.5, dodge: 0.2, lifesteal: 0.35, shape: 'sword', color: '#8a1a3a', abil: { id: 'drain', cd: 7, dmg: 70, heal: 1, range: 180, self: true },
    desc: 'Marches by night, and in a very large hat.', adesc: '35% life steal. Feast: tears the life from an enemy and keeps all of it.' });
  def('stormlord', { tier: 5, name: 'Storm Lord', cost: 580, role: 'caster', hp: 260, dmg: 26, cd: 1.3, range: 290, speed: 54, armor: 0, r: 10, mass: 0.9, dtype: 'magic', shape: 'staff', color: '#5a8aff', proj: { kind: 'spark', speed: 680 }, onHit: { stun: [0.15, 0.5] }, abil: { id: 'chain', cd: 4.5, dmg: 52, n: 9, jump: 160, fall: 0.9, range: 320 },
    desc: 'The weather follows him about like a dog.', adesc: 'Tempest: lightning that leaps between up to 9 enemies. His bolts sometimes stun.' });
  def('dragoncannon', { tier: 5, name: 'Dragon Cannon', cost: 540, role: 'siege', hp: 300, dmg: 150, cd: 5.0, range: 520, minRange: 120, speed: 28, armor: 20, r: 16, mass: 5, shape: 'cannon', color: '#8a3a2a', proj: { kind: 'shell', speed: 340, lob: true, aoe: 110, knock: 260, burn: [10, 4] },
    desc: 'Cast in the shape of a dragon, by someone who had met one.', adesc: 'Each shell bursts across a wide area and sets it burning. Cannot fire at enemies close by.' });
  // (the id is the old Beast King's)
  def('beastking', { tier: 5, name: 'Horned Hunter', cost: 540, role: 'melee', hp: 480, dmg: 46, cd: 1.0, reach: 40, speed: 78, armor: 24, r: 11, mass: 1.6, shape: 'spear', color: '#a86a2a', cleave: 26, brace: true, vsTag: { beast: 1.4 }, crit: 0.15,
    abil: { id: 'bladedance', cd: 7, hits: 5, mul: 1.6, range: 150, name: 'Whirling Spear', text: 'Five thrusts, {hit} damage each, shared among the enemies around him, 3 at most on a lone enemy.' },
    desc: 'Never learned to speak. Never needed to.', adesc: 'A great spear with the longest reach in the column; every thrust sweeps. Brace: breaks charges. +40% damage to beasts. Whirling Spear: five thrusts among the enemies around him, 3 at most on a lone enemy.' });
  def('oracle', { tier: 5, name: 'Oracle', cost: 560, role: 'support', hp: 280, dmg: 14, cd: 1.4, range: 240, speed: 56, armor: 5, r: 10, mass: 0.9, dtype: 'magic', shape: 'holy', color: '#e0c8ff', proj: { kind: 'holy', speed: 520 }, abils: [{ id: 'chainheal', cd: 3.5, amt: 46, n: 4, range: 260 }, { id: 'timewarp', cd: 14, r: 150, dur: 5, slow: 0.5, haste: 1.35, range: 300 }],
    desc: 'Saw this battle years ago. Says it goes well, mostly.', adesc: 'Chain Heal: leaps between 4 hurt allies. Foresight: slows enemies and hastens allies in an area.' });
  def('deadeye', { tier: 5, name: 'Deadeye', cost: 540, role: 'ranged', hp: 240, dmg: 48, cd: 1.5, range: 400, speed: 62, armor: 5, r: 10, mass: 0.9, crit: 0.3, shape: 'bow', color: '#3a6a5a', proj: { kind: 'arrow', speed: 800, pierce: 2, apierce: 0.5 }, abil: { id: 'aimed', cd: 4, mul: 4.5, range: 520 },
    desc: 'One arrow, one name crossed off.', adesc: 'Arrows pass through three enemies and half their armor. Kill Shot: 450% attack damage to the most dangerous enemy in sight.' });
  def('juggernaut', { tier: 5, name: 'Juggernaut', cost: 550, role: 'tank', hp: 720, dmg: 30, cd: 1.3, speed: 48, armor: 60, r: 12, mass: 5, shape: 'hammer', color: '#6a6e7a', immune: ['stun', 'knock', 'fear'], abil: { id: 'slam', cd: 7, r: 100, mul: 1.4, stun: 1.4, knock: 120 },
    desc: 'Somewhere inside all that iron there is said to be a dwarf.', adesc: 'Cannot be stunned, frightened or moved. Hammerfall: stuns everything around for 1.4s.' });
  def('voidmagus', { tier: 5, name: 'Void Magus', cost: 580, role: 'caster', hp: 250, dmg: 24, cd: 1.4, range: 280, speed: 54, armor: 0, r: 10, mass: 0.9, dtype: 'magic', shape: 'staff', color: '#7a3ac8', proj: { kind: 'arcane', speed: 520 }, abil: { id: 'vortex', cd: 11, range: 320, r: 120, dmg: 90, pull: 260, delay: 0.9 },
    desc: 'Studied the hole in the world until it studied back.', adesc: 'Implosion: after a short warning, every enemy in a wide area is wrenched to its center and hurt.' });

  // ---------------- Tier 6: Ancient (second cycle and later) ----------------
  def('spiderqueen', { tier: 6, name: 'Spider Queen', cost: 1800, role: 'tank', hp: 2600, dmg: 60, cd: 1.4, speed: 62, armor: 45, r: 30, mass: 14, wide: true, shape: 'beast', color: '#3a2a3a', cleave: 50, onHit: { poison: [16, 5] }, immune: ['poison', 'knock', 'root'], tags: ['large', 'beast'],
    abils: [{ id: 'webshot', cd: 7, aoe: 90, slow: [0.55, 4.5], root: 2, range: 420, n: 3, text: 'Spits 3 webs: enemies caught are held fast for 2s and slowed 55% for 4.5s.' }, { id: 'nova', cd: 6, r: 140, dmg: 120, dtype: 'phys', poison: [18, 5], name: 'Venom Burst', text: 'Sprays venom on every enemy around her: {dmg} damage{dots}.' }],
    desc: 'Older than the roads. Every spider in every cellar is a rumour of her.', adesc: 'Her bite poisons. Web Shot: three webs that hold enemies fast. Venom Burst: sprays every enemy around her with poison.' });
  def('watcher', { tier: 6, name: 'The Unblinking', cost: 1950, role: 'caster', hp: 1500, dmg: 60, cd: 1.2, range: 300, speed: 60, armor: 30, r: 30, mass: 12, wide: true, flying: true, dtype: 'magic', shape: 'staff', color: '#3a5a8a', proj: { kind: 'arcane', speed: 600 }, immune: ['fear', 'knock'], tags: ['large'],
    abils: [{ id: 'beam', cd: 7, dmg: 260, len: 560, width: 56, delay: 1.0, name: 'Annihilating Gaze' }, { id: 'scream', cd: 10, r: 170, fear: 2.5, silence: 4, name: 'Dread Stare', text: 'Terrifies the enemies around it for 2.5s and silences them for 4s.' }],
    desc: 'It was looking at you before you were born.', adesc: 'Flying. Annihilating Gaze: after a moment, burns everything along a line. Dread Stare: terrifies and silences the enemies around it.' });
  def('primordial', { tier: 6, name: 'Cinder Primordial', cost: 1875, role: 'melee', hp: 2300, dmg: 95, cd: 1.4, speed: 70, armor: 40, r: 30, mass: 15, wide: true, dtype: 'magic', shape: 'beast', color: '#ff7a2a', cleave: 60, onHit: { burn: [16, 4] }, enrage: { at: 0.5, as: 1.5 }, immune: ['burn', 'knock', 'fear'], tags: ['large', 'elemental'],
    abil: { id: 'nova', cd: 4, r: 130, dmg: 70, dtype: 'magic', burn: [14, 4], name: 'Eruption', text: 'A burst of flame around it: {dmg} damage{dots}.' },
    desc: 'The fire the world was forged in, still looking for something to finish.', adesc: 'Its blows set enemies burning. Eruption: a burst of flame all around it, every 4s. Below half health it attacks 50% faster.' });
  def('gulper', { tier: 6, name: 'Mire Leviathan', cost: 1800, role: 'tank', hp: 3200, dmg: 70, cd: 1.6, speed: 56, armor: 40, r: 30, mass: 16, wide: true, shape: 'beast', color: '#3a7a5a', cleave: 50, regen: 0.015, scarRate: 0.5, immune: ['knock', 'poison'], tags: ['large', 'beast'],
    abils: [{ id: 'tongue', cd: 4, range: 380, dmg: 110, text: 'Drags a distant enemy, by choice one in the rear ranks, out of its line and into the Leviathan\'s jaws: {dmg} damage, stunned for 0.5s.' }, { id: 'slam', cd: 8, r: 130, mul: 1.3, stun: 1.5, knock: 300, name: 'Belly Flop' }],
    desc: 'The swamp is not a place. It is an animal, and this is its mouth.', adesc: 'Regenerates. Tongue Lash: drags enemy marksmen and casters into its jaws. Belly Flop: stuns and scatters everything around it.' });
  def('unseen', { tier: 6, name: 'The Unseen', cost: 1150, role: 'skirm', hp: 800, dmg: 60, cd: 0.6, speed: 120, armor: 20, r: 11.5, mass: 1.4, dodge: 0.4, crit: 0.3, shape: 'dagger', color: '#1e1c2a', prefer: 'busy', cull: [0.35, 1.4],
    abils: [{ id: 'mark', cd: 7, range: 360, vuln: 1.4, dur: 6 }, { id: 'backstab', cd: 5, crit: 3, flank: 1.5 }],      // (Shadowstep and the rear-hunting went for these: user, 2026-12-22)
    desc: 'There is no record of this soldier. There is a record of the gaps.', adesc: 'Dodges 40% of attacks and goes for foes busy with someone else. Finisher: +40% damage to enemies below 35% health. Mark for Death: the strongest enemy in reach takes 40% more damage from every source for 6s. Backstab: triple attack damage, more if the victim is busy.' });
  def('winterqueen', { tier: 6, name: 'Rime Empress', cost: 1200, role: 'caster', hp: 700, dmg: 46, cd: 1.1, range: 290, speed: 70, armor: 15, r: 12, mass: 1.2, flying: true, dtype: 'magic', shape: 'staff', color: '#a8d8f0', proj: { kind: 'ice', speed: 520 }, onHit: { slow: [0.4, 2] }, immune: ['fear'],
    abils: [{ id: 'frost', cd: 6, dmg: 110, aoe: 140, slow: [0.7, 4], range: 320, name: 'Blizzard', text: 'A storm of ice on a wide area: {dmg} damage, and every enemy in it is slowed 70% for 4s.' }, { id: 'prison', cd: 10, n: 4, dur: 3.5, name: 'Ice Tomb', text: 'Freezes 4 enemies solid: held fast for 3.5s and silenced for 2.1s.' }],
    desc: 'She did not conquer the north. It simply stopped moving when she arrived.', adesc: 'Flying. Her bolts slow. Blizzard: a wide storm that slows by 70%. Ice Tomb: freezes 4 enemies in place.' });
  def('siren', { tier: 6, name: 'Siren', cost: 1200, role: 'support', hp: 650, dmg: 34, cd: 1.2, range: 280, speed: 60, armor: 10, r: 10.5, mass: 1, dtype: 'magic', shape: 'holy', color: '#5ad0c0', proj: { kind: 'arcane', speed: 540 }, immune: ['fear'],
    abils: [{ id: 'drown', cd: 7, dmg: 90, dur: 3, range: 320, name: 'Drowning Song' }, { id: 'warsong', cd: 10, r: 200, haste: 1.4, might: 1.25, dur: 5, name: 'Siren Song' }],
    desc: 'Sailors drowned to hear her. Soldiers are easier.', adesc: 'Drowning Song: the most dangerous enemy in reach is dragged under, hurt and stunned for 3s. Siren Song: nearby allies attack 40% faster and hit 25% harder.' });
  def('palerider', { tier: 6, name: 'Pale Rider', cost: 1250, role: 'cav', hp: 1400, dmg: 80, cd: 1.1, speed: 112, armor: 50, r: 15, mass: 6, lifesteal: 0.15, shape: 'lance', color: '#e8e8dc', immune: ['knock', 'fear'], tags: ['cav'],
    abils: [{ id: 'charge', cd: 6, speed: 460, dist: 380, mul: 3.2, knock: 360, min: 90, max: 460 }, { id: 'warcry', cd: 10, r: 170, fear: 2.5, might: 1.3, dur: 5, name: 'Dread' }],
    desc: 'The fourth horseman. The other three sent their regrets.', adesc: '15% life steal. Charge: 320% attack damage through a whole line. Dread: terrifies nearby enemies; allies hit harder.' });
  def('lastguard', { tier: 6, name: 'The Last Guard', cost: 1150, role: 'tank', hp: 1500, dmg: 44, cd: 1.1, speed: 56, armor: 55, r: 12.5, mass: 5, shape: 'shield', color: '#8a8a98', cleave: 24, avenge: { dmg: 0.2, as: 0.12, max: 8 }, immune: ['knock', 'stun', 'fear'],
    abil: { id: 'shieldwall', cd: 9, dur: 5, r: 160, taunt: 4 },
    desc: 'Has outlived every banner he ever served. He is tired of it.', adesc: 'Each time one of your soldiers falls in a battle he gains +20% attack damage and +12% attack speed (up to 8 times). Taunts nearby enemies.' });
  def('goldking', { tier: 6, name: 'The Gilded King', cost: 1300, role: 'ranged', hp: 900, dmg: 44, cd: 1.0, range: 250, speed: 56, armor: 30, r: 11, mass: 1.6, shape: 'holy', color: '#f0c040', proj: { kind: 'shot', speed: 760 }, burst: { r: 70, mul: 0.6 },
    abil: { id: 'mark', cd: 7, range: 360, vuln: 1.5, dur: 7, name: 'Bounty', text: 'Puts a price on the strongest enemy in reach: it takes 50% more damage from every source for 7s.' },
    desc: 'He does not fight wars. He buys them, and keeps the change.', adesc: 'Midas Touch: an enemy he slays bursts into gold, hurting those around it. Bounty: the strongest enemy in reach takes 50% more damage for 7s.' });

  // ================================================================ The recruits of 2026-12-20
  // Thirty-eight more soldiers (and the Dire Bear moved down to uncommon). Rules they were made under (user): no absorbing
  // barriers; a name promises what the unit does; tooltips short and worded alike; 2 squad places is the largest.
  // ---------------- Common ----------------
  def('warbadger', { tier: 1, name: 'Badger', cost: 30, role: 'melee', hp: 84, dmg: 8, cd: 1.0, speed: 64, armor: 6, r: 9.5, mass: 1, shape: 'beast', color: '#6a6a6e', grit: 0.35, tags: ['beast'],
    desc: 'Small, stubborn, and never sensible enough to run.', adesc: 'Grit: attacks 35% faster below half health.' });      // (user, 2026-12-20: a low-cost beast for the front, in the starting companies)
  def('bristleboar', { tier: 1, name: 'Bristleback Boar', cost: 36, role: 'tank', hp: 122, dmg: 7, cd: 1.2, speed: 60, armor: 12, r: 13, mass: 2, shape: 'beast', color: '#6a4a34', thorns: 0.15, tags: ['beast'],
    desc: 'It does not need to bite. It only needs you to hit it.', adesc: 'Quills: melee attackers take 15% of their damage back.' });
  def('herbalist', { tier: 1, name: 'Camp Herbalist', cost: 44, role: 'support', hp: 50, dmg: 4, cd: 1.5, range: 165, speed: 56, armor: 0, r: 9.5, mass: 0.9, dtype: 'magic', shape: 'staff', color: '#7a9a4a', proj: { kind: 'thorn', speed: 420 }, abil: { id: 'poultice', cd: 5, amt: 30, dur: 5, range: 190 },
    desc: 'Knows every weed on the verge, and what it is good for.', adesc: 'Poultice: a hurt ally mends 30 health over 5s.' });
  def('bogwitch', { tier: 1, name: 'Bog Witch', cost: 42, role: 'caster', hp: 48, dmg: 8, cd: 1.6, range: 200, speed: 54, armor: 0, r: 9.5, mass: 0.9, dtype: 'magic', shape: 'staff', color: '#5a7a4a', proj: { kind: 'acid', speed: 400 }, abil: { id: 'mire', cd: 8, aoe: 50, slow: [0.3, 3], poison: [2, 3], range: 220 },
    desc: 'The marsh pays her in favours.', adesc: 'Mire: enemies in an area are slowed 30% for 3s and poisoned.' });
  def('ratcatcher', { tier: 1, name: 'Ratcatcher', cost: 30, role: 'skirm', hp: 52, dmg: 6, cd: 0.6, speed: 92, armor: 0, r: 9.5, mass: 0.9, shape: 'dagger', color: '#6a5a4a', prefer: 'busy', onHit: { poison: [3, 3] },
    desc: 'The poison was for the rats. Mostly.', adesc: 'Fast daggers that poison. Goes for foes busy with someone else.' });
  // ---------------- Uncommon ----------------
  def('longbowman', { tier: 2, name: 'Longbowman', cost: 78, role: 'ranged', hp: 70, dmg: 13, cd: 1.5, range: 310, speed: 56, armor: 2, r: 10, mass: 1, shape: 'bow', color: '#5a7a3a', proj: { kind: 'arrow', speed: 660 }, abil: { id: 'aimed', cd: 7, mul: 2.5, range: 330, root: 1.5, name: 'Pinning Shot' },
    desc: 'A bow as tall as he is, and the shoulders it gave him.', adesc: 'Very long range. Pinning Shot: 250% attack damage; the target is held for 1.5s.' });
  def('retiarius', { tier: 2, name: 'Retiarius', cost: 72, role: 'skirm', hp: 84, dmg: 12, cd: 0.9, reach: 20, speed: 86, armor: 4, r: 10, mass: 1, shape: 'spear', color: '#b88a4a', abil: { id: 'net', cd: 9, range: 170, dur: 2.5 },
    desc: 'Fought for crowds once. The road pays worse and claps less.', adesc: 'Net: one enemy is held for 2.5s.' });
  def('hexer', { tier: 2, name: 'Hexer', cost: 82, role: 'caster', hp: 60, dmg: 9, cd: 1.5, range: 225, speed: 54, armor: 0, r: 9.5, mass: 0.9, dtype: 'magic', shape: 'staff', color: '#7a4aa8', proj: { kind: 'hex', speed: 420 }, abil: { id: 'curse', cd: 7, range: 250, weak: 0.3, dur: 5 },
    desc: 'A doll, a pin, and somebody else\'s bad day.', adesc: 'Hex: the hardest-hitting enemy in range deals 30% less damage for 5s.' });
  def('timberwolf', { tier: 2, name: 'Timber Wolf', cost: 66, role: 'melee', hp: 113, dmg: 12.5, cd: 0.85, speed: 100, armor: 4, r: 11, mass: 1.2, shape: 'beast', color: '#7a7468', crit: 0.2, cull: [0.5, 1.25], tags: ['beast'],
    desc: 'It can smell which one is bleeding.', adesc: '20% critical chance. +25% damage to enemies below half health.' });
  def('rocklobber', { tier: 2, name: 'Rock Lobber', cost: 78, role: 'siege', hp: 120, dmg: 24, cd: 3.4, range: 370, minRange: 90, speed: 50, armor: 6, r: 12, mass: 1.8, shape: 'sling', color: '#8a7a5a', proj: { kind: 'boulder', speed: 280, lob: true, aoe: 48, knock: 100 },
    desc: 'The biggest man in three valleys, and a sling cut from a ship\'s cable.', adesc: 'Hurls a boulder onto an area, knocking enemies back. Cannot hit an enemy right beside him.' });
  def('lancer', { tier: 2, name: 'Lancer', cost: 80, role: 'cav', hp: 128, dmg: 15, cd: 1.2, speed: 100, armor: 18, r: 12.5, mass: 2.4, shape: 'lance', color: '#4a6aa8', tags: ['cav'], abil: { id: 'charge', cd: 9, speed: 420, dist: 310, mul: 2.2, knock: 200, min: 90, max: 380, stun1: 0.8 },
    desc: 'One good lance, one good horse, one good hit.', adesc: 'Charge: 220% attack damage through a line; the first enemy struck is stunned for 0.8s.' });
  // ---------------- Rare ----------------
  def('rocketcart', { tier: 3, name: 'Rocket Cart', cost: 150, role: 'siege', hp: 110, dmg: 30, cd: 3.2, range: 400, minRange: 110, speed: 34, armor: 8, r: 14, mass: 3, shape: 'cannon', color: '#a8503a', proj: { kind: 'rocket', speed: 420, lob: true, aoe: 36 }, abil: { id: 'barrage', cd: 11, n: 5, mul: 0.7, aoe: 36, spread: 60, range: 420, min: 110, kind: 'rocket' },
    desc: 'Nobody stands behind it twice.', adesc: 'Rockets burst over a small area. Barrage: five rockets over an area, 70% attack damage each.' });
  def('hussar', { tier: 3, name: 'Hussar', cost: 148, role: 'cav', hp: 172, dmg: 22, cd: 1.1, speed: 104, armor: 22, r: 13, mass: 2.8, shape: 'lance', color: '#a83a3a', tags: ['cav'], abil: { id: 'charge', cd: 9, speed: 440, dist: 330, mul: 2.4, knock: 240, min: 90, max: 400, after: { haste: 1.3, dur: 4 } },
    desc: 'Feathers, sabre, and no intention of slowing down.', adesc: 'Charge: 240% attack damage through a line, then attacks 30% faster for 4s.' });
  def('greatelk', { tier: 3, name: 'Great Elk', cost: 240, role: 'support', hp: 450, dmg: 25, cd: 1.5, speed: 70, armor: 10, r: 21, mass: 6, wide: true, shape: 'beast', color: '#8a6a44', tags: ['beast', 'large'], abil: { id: 'purify', cd: 8, r: 170, amt: 26, name: 'Forest\'s Blessing', text: 'Heals nearby allies for {heal} and cleanses them.' },
    desc: 'Where it walks, the verge is greener behind it.', adesc: 'Forest\'s Blessing: heals nearby allies and cleanses them.' });
  def('sabrecat', { tier: 3, name: 'Sabrecat', cost: 140, role: 'skirm', hp: 140, dmg: 22, cd: 0.85, speed: 112, armor: 5, r: 12, mass: 1.4, shape: 'beast', color: '#c89a5a', prefer: 'weak', tags: ['beast'], abil: { id: 'dive', cd: 8, mul: 2.0, aoe: 30, stun: 0.5, range: 400, knock: 0 },
    desc: 'Two long reasons to stay in the front rank.', adesc: 'Pounce: leaps onto a distant marksman or caster for 200% attack damage and a 0.5s stun.' });
  def('armadillo', { tier: 3, name: 'Great Armadillo', cost: 235, role: 'tank', hp: 430, dmg: 14, cd: 1.5, speed: 48, armor: 40, r: 22, mass: 7, wide: true, shape: 'beast', color: '#a89a7a', tags: ['beast', 'large'], abil: { id: 'shieldwall', cd: 10, dur: 4.5, r: 120, taunt: 3, name: 'Curl Up' },
    desc: 'A boulder that walks, and sometimes does not.', adesc: 'Curl Up: taunts nearby enemies for 3s and takes 60% less damage for 4.5s.' });
  def('geomancer', { tier: 3, name: 'Geomancer', cost: 150, role: 'caster', hp: 91, dmg: 13, cd: 1.5, range: 230, speed: 54, armor: 0, r: 9.5, mass: 0.9, dtype: 'magic', shape: 'staff', color: '#a8824a', proj: { kind: 'stone', speed: 460 }, abil: { id: 'spikes', cd: 9, len: 300, width: 50, delay: 0.6, dmg: 34, stun: 0.6 },
    desc: 'Asks the ground politely. The ground is not polite.', adesc: 'Stone Spikes: spikes burst up along a line: damage and a 0.6s stun.' });
  def('warchanter', { tier: 3, name: 'War Chanter', cost: 142, role: 'support', hp: 138, dmg: 11.5, cd: 1.3, speed: 56, armor: 15, r: 10.5, mass: 1.3, shape: 'holy', color: '#a84a3a', abil: { id: 'warsong', cd: 10, r: 170, might: 1.25, dur: 5, name: 'Hymn of Wrath' },
    desc: 'The hymn has forty verses. Most fights end by the sixth.', adesc: 'Hymn of Wrath: nearby allies deal 25% more damage for 5s.' });
  def('zweihander', { tier: 3, name: 'Zweihander', cost: 148, role: 'melee', hp: 175, dmg: 30, cd: 1.5, reach: 16, speed: 58, armor: 20, r: 10.5, mass: 1.5, shape: 'sword', color: '#8a8e9a', cleave: 30, mpierce: 0.5,
    desc: 'Double pay, for standing where the pikes are thickest.', adesc: 'Swings hit every enemy beside the target and ignore 50% armor.' });
  def('arbalester', { tier: 3, name: 'Arbalester', cost: 145, role: 'ranged', hp: 125, dmg: 40, cd: 2.6, range: 300, speed: 52, armor: 12, r: 10, mass: 1.2, shape: 'xbow', color: '#5a6a8a', proj: { kind: 'bolt', speed: 760, apierce: 0.6 }, pavise: 0.4,
    desc: 'Winds, aims, looses, and ducks back behind the big shield.', adesc: 'Bolts ignore 60% armor. Pavise: takes 40% less damage from shots.' });
  def('warrhino', { tier: 3, name: 'War Rhino', cost: 250, role: 'cav', hp: 380, dmg: 26, cd: 1.5, speed: 80, armor: 30, r: 22, mass: 8, wide: true, shape: 'beast', color: '#8a8a8a', tags: ['beast', 'large', 'cav'], abil: { id: 'charge', cd: 10, speed: 400, dist: 320, mul: 2.4, knock: 380, min: 80, max: 400 },
    desc: 'Short sight, short temper, long horn.', adesc: 'Charge: 240% attack damage through a line, hurling enemies aside.' });
  // ---------------- Epic ----------------
  def('wardrummer', { tier: 4, name: 'War Drummer', cost: 265, role: 'support', hp: 200, dmg: 12, cd: 1.2, speed: 56, armor: 20, r: 10.5, mass: 1.5, shape: 'hammer', color: '#8a2a2a', aura: { r: 160, as: 0.12 }, abil: { id: 'rally', cd: 8, r: 190 },
    desc: 'The line keeps the beat, or the beat keeps the line.', adesc: 'Allies nearby attack 12% faster. Rally: nearby allies shake off stuns, fear and slows.' });
  def('abbess', { tier: 4, name: 'Abbess', cost: 290, role: 'support', hp: 161, dmg: 12, cd: 1.4, range: 220, speed: 56, armor: 5, r: 10, mass: 0.9, dtype: 'magic', shape: 'holy', color: '#f0e8d0', proj: { kind: 'holy', speed: 520 }, abil: { id: 'benediction', cd: 5, range: 260, heal: 0.25 },
    desc: 'She has buried better soldiers than you, and prays not to again.', adesc: 'Benediction: heals the most badly hurt ally in range for 25% of their health and cleanses them.' });
  def('tbird', { tier: 4, name: 'Thunderbird', cost: 295, role: 'caster', hp: 260, dmg: 22, cd: 1.4, range: 250, speed: 92, armor: 8, r: 13, mass: 1.8, flying: true, dtype: 'magic', shape: 'wing', color: '#4a5a8a', proj: { kind: 'spark', speed: 520 }, tags: ['beast'], abil: { id: 'thunderclap', cd: 8, range: 280, aoe: 70, dmg: 48, stun: 0.8 },
    desc: 'The storm, on a wing of its own.', adesc: 'Flying. Thunderclap: thunder strikes an area: damage and a 0.8s stun.' });
  def('stormbow', { tier: 4, name: 'Stormbow', cost: 280, role: 'ranged', hp: 154, dmg: 30, cd: 1.3, range: 340, speed: 60, armor: 5, r: 10, mass: 1, shape: 'bow', color: '#3a6a8a', proj: { kind: 'arrow', speed: 720 }, abil: { id: 'arrowstorm', cd: 10, range: 360, aoe: 60, n: 3, delay: 0.6, gap: 0.8, mul: 0.9 },
    desc: 'Looses faster than most men can count.', adesc: 'Arrow Storm: 3 waves of arrows fall on an area, 90% attack damage each.' });
  def('trebuchet', { tier: 4, name: 'Trebuchet', cost: 435, role: 'siege', hp: 220, dmg: 95, cd: 5.5, range: 560, minRange: 140, speed: 26, armor: 15, r: 22, mass: 8, wide: true, shape: 'ballista', color: '#7a5a3a', proj: { kind: 'boulder', speed: 300, lob: true, aoe: 80, knock: 240 },
    desc: 'It took a town to build and it takes a wall to answer.', adesc: 'The longest range there is. Stones crush a wide area. Very slow.' });
  def('silverback', { tier: 4, name: 'Silverback', cost: 450, role: 'melee', hp: 600, dmg: 40, cd: 1.5, speed: 70, armor: 20, r: 23, mass: 9, wide: true, shape: 'beast', color: '#3a3a40', cleave: 36, tags: ['beast', 'large'],
    abils: [{ id: 'slam', cd: 9, r: 90, mul: 1.1, stun: 0.8, knock: 100, name: 'Pound' }, { id: 'palm', cd: 7, mul: 1.5, stun: 0.3, knock: 520, name: 'Hurl', text: 'A blow for {hit} damage that throws its target far back and stuns it for 0.3s.' }],
    desc: 'It was the mountain\'s before it was anyone\'s.', adesc: 'Cleaves. Pound: a slam around itself that stuns for 0.8s. Hurl: throws one enemy far back.' });
  def('giantscorpion', { tier: 4, name: 'Giant Scorpion', cost: 270, role: 'skirm', hp: 250, dmg: 26, cd: 0.9, speed: 100, armor: 25, r: 14, mass: 2.2, shape: 'beast', color: '#b8904a', tags: ['beast'], abil: { id: 'sting', cd: 7, mul: 1.6, stun: 1.5, poison: [14, 4] },
    desc: 'The pincers are only there to hold you still.', adesc: 'Sting: 160% attack damage that stuns for 1.5s and poisons.' });
  def('headsman', { tier: 4, name: 'Headsman', cost: 265, role: 'melee', hp: 300, dmg: 52, cd: 1.8, speed: 58, armor: 15, r: 11, mass: 1.8, shape: 'axe', color: '#3a3038', mpierce: 0.5, abil: { id: 'backstab', cd: 7, crit: 2.2, exec: 0.35, name: 'Execute' },
    desc: 'He has never needed a second stroke.', adesc: 'Ignores 50% armor. Execute: 220% attack damage, doubled against enemies below 35% health.' });
  // ---------------- Legendary ----------------
  def('glacierwarden', { tier: 5, name: 'Glacier Warden', cost: 840, role: 'tank', hp: 1250, dmg: 34, cd: 1.5, speed: 44, armor: 65, r: 24, mass: 12, wide: true, shape: 'shield', color: '#9ad0e8', immune: ['knock'], tags: ['large'], abil: { id: 'shieldwall', cd: 11, dur: 5, r: 150, taunt: 4, cut: 0.5, chill: 0.4, name: 'Frozen Aegis' },
    desc: 'The pass was closed when he came. He is why.', adesc: 'Frozen Aegis: taunts nearby enemies for 4s and takes 50% less damage for 5s; those who strike it are slowed 40%.' });
  def('phantom', { tier: 5, name: 'Phantom', cost: 540, role: 'skirm', hp: 300, dmg: 38, cd: 0.7, speed: 116, armor: 10, r: 10.5, mass: 1, dodge: 0.25, shape: 'dagger', color: '#6a6a8a', prefer: 'busy', cull: [0.35, 1.4],
    abil: { id: 'backstab', cd: 5, crit: 3, flank: 1.6 },      // (Shadowstep and the rear-hunting went for these: user, 2026-12-22)
    desc: 'The lamp flickers. Count your officers.', adesc: 'Dodges 25% of attacks and goes for foes busy with someone else. Finisher: +40% damage to enemies below 35% health. Backstab: a vicious strike for 300% attack damage - 480% if the victim is busy fighting someone else.' });
  def('stormrider', { tier: 5, name: 'Storm Rider', cost: 570, role: 'cav', hp: 620, dmg: 46, cd: 1.2, speed: 110, armor: 40, r: 14, mass: 5, shape: 'lance', color: '#3a5ab8', tags: ['cav'], abil: { id: 'charge', cd: 7, speed: 460, dist: 380, mul: 2.6, knock: 300, min: 90, max: 440, shock: 0.8, name: 'Thunder Charge' },
    desc: 'You hear the hooves after.', adesc: 'Thunder Charge: 260% attack damage through a line; lightning strikes each enemy for 80% more.' });
  def('astromancer', { tier: 5, name: 'Astromancer', cost: 580, role: 'caster', hp: 250, dmg: 26, cd: 1.3, range: 290, speed: 54, armor: 0, r: 10, mass: 0.9, dtype: 'magic', shape: 'staff', color: '#3a3a8a', proj: { kind: 'arcane', speed: 560 }, abil: { id: 'firerain', cd: 9, n: 5, aoe: 42, dmg: 60, range: 320, delay: 0.7, kind: 'star', name: 'Starfall', text: 'After a 0.7s warning, 5 small meteors strike 5 areas, {dmg} damage each.' },
    desc: 'Reads the sky, then edits it.', adesc: 'Starfall: after a 0.7s warning, 5 small meteors strike 5 areas, {dmg} damage each.' });
  // ---------------- Ancient ----------------
  def('hundredhanded', { tier: 6, name: 'The Hundred-Handed', cost: 1875, role: 'melee', hp: 2600, dmg: 90, cd: 1.5, speed: 56, armor: 40, r: 28, mass: 15, wide: true, shape: 'giant', color: '#9a8a70', cleave: 70, immune: ['knock', 'fear'], tags: ['large'], abil: { id: 'slam', cd: 7, r: 150, mul: 1.3, stun: 1.2, knock: 320, name: 'Earthshatter' },
    desc: 'The gods locked it under the world. The world has worn thin.', adesc: 'Every swing hits all enemies in reach. Earthshatter: a wide slam that stuns for 1.2s and hurls enemies back.' });
  def('paleastronomer', { tier: 6, name: 'The Pale Astronomer', cost: 1250, role: 'caster', hp: 720, dmg: 48, cd: 1.2, range: 300, speed: 56, armor: 15, r: 10.5, mass: 1, dtype: 'magic', shape: 'staff', color: '#c8c8e0', proj: { kind: 'shadow', speed: 560 }, abil: { id: 'eclipse', cd: 14, dur: 5, dmg: 40, slow: 0.35 },
    desc: 'He charted the day the sun goes out, and carries it with him.', adesc: 'Eclipse: for 5s, every enemy is slowed 35% and hurt each second.' });
  def('hearthmother', { tier: 6, name: 'The Hearthmother', cost: 1200, role: 'support', hp: 760, dmg: 30, cd: 1.3, range: 240, speed: 58, armor: 15, r: 10.5, mass: 1, dtype: 'magic', shape: 'holy', color: '#e8a050', proj: { kind: 'fire', speed: 480 }, onHit: { burn: [8, 3] }, abil: { id: 'hearthfire', cd: 12, rate: 0.03, dur: 6 },
    desc: 'Every campfire on every road is hers, a little.', adesc: 'Her fire burns. Hearthfire: every ally is cleansed and mends 3% health a second for 6s.' });
  def('worldbreaker', { tier: 6, name: 'The Worldbreaker', cost: 1950, role: 'siege', hp: 1100, dmg: 300, cd: 5.5, range: 560, minRange: 140, speed: 26, armor: 35, r: 26, mass: 14, wide: true, shape: 'cannon', color: '#3a3438', tags: ['large'], proj: { kind: 'shell', speed: 340, lob: true, aoe: 100, knock: 280 },
    abil: { id: 'barrage', cd: 13, n: 6, mul: 0.6, aoe: 60, line: 1, range: 600, min: 120, kind: 'shell', knock: 150, gap: 0.18, name: 'Bombardment' },
    desc: 'Cast once, fired rarely, never forgotten.', adesc: 'Shells burst over a wide area. Bombardment: six shells at different enemies, 60% attack damage each.' });
  def('hollowwind', { tier: 6, name: 'The Hollow Wind', cost: 1150, role: 'skirm', hp: 780, dmg: 70, cd: 0.7, speed: 124, armor: 15, r: 11, mass: 1.2, dodge: 0.35, flit: true, shape: 'sword', color: '#c8e0d8', immune: ['root'],
    abil: { id: 'gale', cd: 7, n: 5, mul: 1.6, range: 260 },
    desc: 'The armor is empty. The sword is not.', adesc: 'Dodges 35% of attacks; its attacks carry it through its target. Gale: dashes through up to 5 enemies, 160% attack damage each.' });
  def('wildhunt', { tier: 6, name: 'The Wild Hunt', cost: 1250, role: 'cav', hp: 1350, dmg: 78, cd: 1.1, speed: 114, armor: 45, r: 15, mass: 6, shape: 'lance', color: '#4a8a6a', immune: ['knock', 'fear'], tags: ['cav'], abil: { id: 'charge', cd: 5, speed: 480, dist: 420, mul: 3, knock: 300, min: 90, max: 480, fear: 2, name: 'Endless Charge' },
    desc: 'It has been riding since before there were roads to ride on.', adesc: 'Endless Charge: 300% attack damage through a line; those struck are terrified for 2s.' });

  // ================================================================ Summons
  // Called up from a token for one battle. Tokens are bought at the War Shrine, the Holy Shrine, the Altar of Pacts and the
  // moneylender's (G.SUMMON_SHOPS, js/poi.js) and kept in the summons slots until used. A summons fights as one of the
  // squad - every boost the soldiers have, it has - and is gone when the battle ends. It is no soldier: it takes no place in
  // the squad and no scars or afflictions, and its death costs the squad nothing.
  // Strength comes from the soldiers of the same rarity, shaped by its kind: about 2.8 soldiers' health and 2.1 soldiers' damage
  // in one body, measured against the median soldier of each rarity (2026-12-20; it ran up to 4x at Rare to Legendary before).
  const SUM_HP = [0, 214, 315, 432, 893, 1558, 4288], SUM_DPS = [0, 20, 27, 39, 52, 74, 136];
  const HP_OF = [0, 75, 145, 280, 540, 1040, 2000];                  // the scale a summons' heal is weighed against (kept as it was; no longer sets summons' health)
  const D = function (t, k) { return Math.round(SUM_DPS[t] * k); }, H = function (t, k) { return Math.round(HP_OF[t] * k); };
  const SUM_ROLE = G.SUM_ROLE = {
    striker: { role: 'melee', name: 'Striker', hp: 1, dps: 1, cd: 1, speed: 92, armor: [12, 16, 22, 30, 38, 46], mass: 1.6 },
    marksman: { role: 'ranged', name: 'Marksman', hp: 0.5, dps: 0.95, cd: 1.25, speed: 64, armor: [0, 4, 8, 12, 16, 20], mass: 1.1, range: 280 },
    caster: { role: 'caster', name: 'Caster', hp: 0.45, dps: 0.55, cd: 1.5, speed: 58, armor: [0, 2, 5, 8, 12, 16], mass: 1, range: 250, dtype: 'magic' },
    guardian: { role: 'tank', name: 'Guardian', hp: 2, dps: 0.42, cd: 1.3, speed: 54, armor: [30, 38, 46, 54, 62, 70], mass: 3 },
    support: { role: 'support', name: 'Support', hp: 0.6, dps: 0.3, cd: 1.4, speed: 62, armor: [0, 5, 10, 15, 20, 25], mass: 1, range: 200, dtype: 'magic' },
    beast: { role: 'skirm', name: 'Beast', hp: 1.1, dps: 0.9, cd: 0.9, speed: 118, armor: [8, 12, 18, 25, 32, 40], mass: 1.8, tags: ['beast'] },
  };
  function summon(id, o) {
    const R = SUM_ROLE[o.sum], t = o.tier;
    o.called = true; o.cost = 0;
    o.role = o.role || R.role; o.cd = o.cd || R.cd;
    o.hp = Math.round(SUM_HP[t] * R.hp * (o.hpk || 1));
    o.dmg = Math.round(SUM_DPS[t] * R.dps * (o.dpk || 1) * o.cd * 10) / 10;
    o.speed = o.speed || R.speed; o.armor = o.armor != null ? o.armor : R.armor[t - 1];
    o.mass = o.mass || Math.round(R.mass * (1 + (t - 1) * 0.15) * 10) / 10;
    if (R.range && !o.range) o.range = R.range;
    if (R.dtype && !o.dtype) o.dtype = R.dtype;
    if (R.tags) o.tags = (o.tags || []).concat(R.tags);
    o.shape = o.shape || 'beast';
    return def(id, o);
  }
  // ---------------- Common ----------------
  summon('salamander', { name: 'Ember Salamander', tier: 1, sum: 'striker', cd: 0.9, r: 12, color: '#e0662a', onHit: { burn: [3, 3] },
    abil: { id: 'breath', cd: 7, dmg: D(1, 2), len: 110, arc: 0.6, burn: [3, 3], name: 'Fire Spit' },
    desc: 'A hearth-fire given legs and a temper.', adesc: 'Its bite burns. Fire Spit: a cone of flame that sets foes burning.' });
  summon('quillowl', { name: 'Quill Owl', tier: 1, sum: 'marksman', cd: 1.2, range: 270, r: 11, flying: true, color: '#b98a52', proj: { kind: 'thorn', speed: 600 },
    abil: { id: 'volley', cd: 7, n: 3, name: 'Quill Volley' },
    desc: 'It hunts by night and does not miss by day.', adesc: 'Quill Volley: 3 extra quills at enemies in range.' });
  summon('glimwisp', { name: 'Glimmer Wisp', tier: 1, sum: 'caster', cd: 1.4, range: 240, r: 10, flying: true, color: '#9fd8ff', proj: { kind: 'spark', speed: 460 },
    abil: { id: 'chain', cd: 5.5, dmg: D(1, 1.6), n: 3, jump: 120, fall: 0.85, range: 260, name: 'Arc' },
    desc: 'A spark that never came down.', adesc: 'Arc: lightning leaps between 3 enemies.' });
  summon('tortoise', { name: 'Mossback Tortoise', tier: 1, sum: 'guardian', r: 15, speed: 44, color: '#6f7a3a', immune: ['knock'],
    abil: { id: 'shieldwall', cd: 10, dur: 4, r: 110, taunt: 3, name: 'Withdraw' },
    desc: 'Older than the road, and slower.', adesc: 'Cannot be knocked back. Withdraw: taunts nearby enemies and takes 60% less damage for 4s.' });
  summon('jelly', { name: 'Lantern Jelly', tier: 1, sum: 'support', cd: 1.5, range: 190, r: 11, flying: true, color: '#5fe0d0', proj: { kind: 'orb', speed: 380 },
    abil: { id: 'healpulse', cd: 5, amt: H(1, 1), r: 150, name: 'Soothing Glow' },
    desc: 'It drifts as if the air were water.', adesc: 'Soothing Glow: heals every ally around it.' });
  summon('moonfox', { name: 'Moon Fox', tier: 1, sum: 'beast', dpk: 0.85, cd: 0.8, r: 11, speed: 128, dodge: 0.1, prefer: 'busy', color: '#c8d4e8',
    abil: { id: 'backstab', cd: 6, crit: 2, flank: 1.6, name: 'Ambush' },
    desc: 'Two tails, and both of them lie.', adesc: 'Dodges 10% of attacks. Ambush: 200% attack damage, more against a foe fighting someone else.' });
  // ---------------- Uncommon ----------------
  summon('basilisk', { name: 'Crested Basilisk', tier: 2, sum: 'striker', cd: 1, r: 13, color: '#7fae3a', onHit: { stun: [0.15, 0.8] },
    abil: { id: 'palm', cd: 6, mul: 2.2, knock: 300, stun: 1, name: 'Tail Lash' },
    desc: 'Do not meet its eyes.', adesc: 'Its glare may stun for 0.8s. Tail Lash: 220% attack damage that stuns and knocks back.' });
  summon('cobra', { name: 'Spitting Cobra', tier: 2, sum: 'marksman', cd: 1.3, range: 260, r: 12, color: '#3a3428', proj: { kind: 'acid', speed: 460 }, onHit: { poison: [D(2, 0.2), 4] },
    abil: { id: 'acid', cd: 8, aoe: 70, dur: 5, vuln: 1.25, dmg: D(2, 0.8), poison: [D(2, 0.2), 5], range: 260, name: 'Spit Venom', text: 'Spits venom over an area: {dmg} damage{dots}; those it splashes take 25% more damage for 5s.' },
    desc: 'It aims for the eyes.', adesc: 'Its spit poisons. Spit Venom: poisons an area; those hit take 25% more damage for 5s.' });
  summon('undine', { name: 'Riptide Undine', tier: 2, sum: 'caster', cd: 1.5, range: 250, r: 12, flying: true, color: '#4aa8e8', proj: { kind: 'ice', speed: 420 },
    abil: { id: 'frost', cd: 7, dmg: D(2, 1.4), aoe: 85, slow: [0.5, 3], range: 260, name: 'Undertow' },
    desc: 'The river, in a shape it borrowed.', adesc: 'Undertow: a wave that slows everything it hits.' });
  summon('scarab', { name: 'Bronze Scarab', tier: 2, sum: 'guardian', r: 15, color: '#b07a3a', thorns: 0.3,
    abil: { id: 'shieldwall', cd: 10, dur: 4.5, r: 120, taunt: 3.5, name: 'Carapace' },
    desc: 'It once rolled the sun across the sky.', adesc: 'Returns 30% of melee damage taken. Carapace: taunts nearby enemies and takes 60% less damage for 4.5s.' });
  summon('lark', { name: 'Dawn Lark', tier: 2, sum: 'support', cd: 1.4, range: 200, r: 11, flying: true, color: '#f0c060', proj: { kind: 'note', speed: 400 },
    abils: [{ id: 'warsong', cd: 12, r: 200, haste: 1.3, dur: 5, name: 'Dawnsong' }, { id: 'heal', cd: 4, amt: H(2, 0.3), range: 220, name: 'Mend' }],
    desc: 'Its song is the first light.', adesc: 'Dawnsong: nearby allies attack 30% faster for 5s. Mend: heals the most hurt ally in range.' });
  summon('bramblestag', { name: 'Bramble Stag', tier: 2, sum: 'beast', hpk: 1.35, dpk: 1.25, role: 'cav', cd: 1, r: 14, speed: 120, color: '#8a6a3a',
    abil: { id: 'charge', cd: 6, speed: 420, dist: 300, mul: 2.2, knock: 200, min: 90, max: 380, name: 'Antler Charge' },
    desc: 'The wood sends it when the wood is angry.', adesc: 'Antler Charge: 220% attack damage through a line of enemies.' });
  // ---------------- Rare ----------------
  summon('mantis', { name: 'Jade Mantis', tier: 3, sum: 'striker', cd: 0.75, r: 13, color: '#5ec07a', cleave: 16,
    abil: { id: 'bladedance', cd: 8, hits: 5, mul: 1.3, range: 150, name: 'Scything Flurry' },
    desc: 'Patient as jade, quick as a cut.', adesc: 'Its scythes sweep neighbours too. Scything Flurry: 5 cuts among the enemies around it, 3 at most on a lone enemy.' });
  summon('stormhawk', { name: 'Storm Hawk', tier: 3, sum: 'marksman', cd: 1.2, range: 300, r: 12, flying: true, color: '#6a84b0', proj: { kind: 'spark', speed: 700 }, onHit: { stun: [0.12, 0.5] },
    abil: { id: 'aimed', cd: 6, mul: 3.5, range: 420, name: 'Thunderbolt' },
    desc: 'It rides the front of the storm.', adesc: 'Its bolts may stun. Thunderbolt: 350% attack damage on the most valuable target.' });
  summon('duskmoth', { name: 'Dusk Moth', tier: 3, sum: 'caster', cd: 1.5, range: 250, r: 12, flying: true, color: '#8a6aa8', proj: { kind: 'arcane', speed: 400 },
    abil: { id: 'roots', cd: 8, dmg: D(3, 1.2), aoe: 90, dur: 2.5, range: 260, name: 'Sleep Dust' },
    desc: 'Lamps go out where it has flown.', adesc: 'Sleep Dust: holds every enemy in an area fast for 2.5s.' });
  summon('crystalgolem', { name: 'Crystal Golem', tier: 3, sum: 'guardian', r: 16, speed: 48, color: '#b8a0f0', immune: ['knock'],
    abils: [{ id: 'shieldwall', cd: 10, dur: 4, r: 130, taunt: 3.5, name: 'Crystal Wall' }, { id: 'bulwark', cd: 12, r: 160, cut: 0.2, dur: 4.5, name: 'Prism Ward' }],
    desc: 'Grown, not built, in a cave no one finds twice.', adesc: 'Crystal Wall: taunts and takes 60% less damage for 4s. Prism Ward: allies nearby take 20% less damage for 4.5s.' });
  summon('unicorn', { name: 'Silver Unicorn', tier: 3, sum: 'support', cd: 1.4, range: 210, r: 13, speed: 96, color: '#f0f0ff', proj: { kind: 'holy', speed: 420 },
    abil: { id: 'chainheal', cd: 4, amt: H(3, 0.3), n: 3, range: 240, name: 'Horn Light' },
    desc: 'It came because it was needed. It will not stay.', adesc: 'Horn Light: a heal that leaps between 3 hurt allies.' });
  summon('thunderram', { name: 'Thunder Ram', tier: 3, sum: 'beast', role: 'cav', cd: 1, r: 14, speed: 116, color: '#8a94a8', onHit: { stun: [0.12, 0.6] },
    abil: { id: 'charge', cd: 8, speed: 440, dist: 320, mul: 2.6, knock: 260, min: 90, max: 400, name: 'Thunder Charge' },
    desc: 'Each step is a drum. The last is thunder.', adesc: 'Its blows may stun. Thunder Charge: 260% attack damage through a line.' });
  // ---------------- Epic ----------------
  summon('panther', { name: 'Umbral Panther', tier: 4, sum: 'striker', cd: 0.85, r: 14, speed: 110, dodge: 0.2, prefer: 'busy', color: '#2a2438',
    abil: { id: 'backstab', cd: 5, crit: 3, flank: 1.7, name: 'Shadow Pounce' },
    desc: 'You see its eyes. Then you see nothing.', adesc: 'Dodges 20% of attacks. Shadow Pounce: 300% attack damage, more against a foe fighting someone else.' });
  summon('manticore', { name: 'Manticore', tier: 4, sum: 'marksman', cd: 1.3, range: 290, r: 15, color: '#b0482e', proj: { kind: 'thorn', speed: 620 }, onHit: { poison: [D(4, 0.12), 4] },
    abil: { id: 'volley', cd: 6, n: 4, name: 'Tail Spikes' },
    desc: "A lion's hunger and a scorpion's spite.", adesc: 'Its spikes poison. Tail Spikes: 4 extra spikes at enemies in range.' });
  summon('medusa', { name: 'Abyssal Medusa', tier: 4, sum: 'caster', cd: 1.5, range: 260, r: 14, flying: true, color: '#6a3aa8', proj: { kind: 'shadow', speed: 380 },
    abil: { id: 'vortex', cd: 10, range: 300, r: 115, dmg: D(4, 2.2), pull: 240, delay: 0.9, name: 'Abyssal Pull' },
    desc: 'It rose from water no light has touched.', adesc: 'Abyssal Pull: after a short warning, every enemy in a wide area is wrenched to its center and hurt.' });
  summon('ironhorn', { name: 'Ironhorn Beetle', tier: 4, sum: 'guardian', r: 16, speed: 50, color: '#3a4a52', immune: ['knock'],
    abils: [{ id: 'shieldwall', cd: 10, dur: 4.5, r: 130, taunt: 4, name: 'Brace' }, { id: 'slam', cd: 9, r: 90, mul: 1.4, stun: 1.2, knock: 80, name: 'Horn Toss' }],
    desc: 'Iron is a soft metal, to it.', adesc: 'Brace: taunts and takes 60% less damage for 4.5s. Horn Toss: 140% attack damage around it, stunning.' });
  summon('kirin', { name: 'Golden Kirin', tier: 4, sum: 'support', cd: 1.4, range: 220, r: 14, speed: 100, color: '#e8c060', proj: { kind: 'holy', speed: 420 },
    abils: [{ id: 'heal', cd: 3, amt: H(4, 0.25), range: 230, name: 'Blessing' }, { id: 'purify', cd: 9, r: 170, amt: H(4, 0.15), name: 'Cleansing Light' }],
    desc: 'It walks on grass without bending it.', adesc: 'Blessing: heals the most hurt ally. Cleansing Light: allies nearby shake off burning, poison, slows, stuns and fear.' });
  summon('ninetail', { name: 'Nine-Tail Fox', tier: 4, sum: 'beast', dpk: 0.85, cd: 0.8, r: 13, speed: 135, dodge: 0.15, prefer: 'busy', color: '#f0d8a0', onHit: { burn: [D(4, 0.12), 3] },
    abil: { id: 'dive', cd: 7, mul: 1.9, aoe: 60, stun: 0.5, range: 380, knock: 100, name: 'Foxfire Leap' },
    desc: 'Each tail is a hundred years. It has all nine.', adesc: 'Dodges 15% of attacks; its bite burns. Foxfire Leap: pounces on a distant foe for 190% attack damage.' });
  // ---------------- Legendary ----------------
  summon('naga', { name: 'Naga Dervish', tier: 5, sum: 'striker', cd: 0.9, r: 16, color: '#3aa8a0', cleave: 22,
    abil: { id: 'bladedance', cd: 7, hits: 7, mul: 1.5, range: 160, name: 'Four-Blade Dance' },
    desc: 'Four arms, four blades, and not one of them idle.', adesc: 'Its blades sweep neighbours too. Four-Blade Dance: 7 cuts among the enemies around it, 3 at most on a lone enemy.' });
  summon('gorgon', { name: 'Gorgon', tier: 5, sum: 'marksman', dpk: 1.25, cd: 1.3, range: 320, r: 15, color: '#5a8a4a', proj: { kind: 'arrow', speed: 720 }, onHit: { slow: [0.3, 2] },
    abil: { id: 'silence', cd: 6, mul: 3.8, dur: 3, range: 360, name: 'Stone Gaze' },
    desc: 'Her arrows are the kind part.', adesc: 'Her arrows slow. Stone Gaze: 380% attack damage on a caster, who is silenced for 3s.' });
  summon('stormdjinn', { name: 'Storm Djinn', tier: 5, sum: 'caster', cd: 1.4, range: 280, r: 15, flying: true, color: '#5a8ae8', proj: { kind: 'spark', speed: 520 },
    abil: { id: 'chain', cd: 4.5, dmg: D(5, 1.9), n: 6, jump: 140, fall: 0.85, range: 300, name: 'Tempest' },
    desc: 'Bound to a lamp for an age. Free for an hour.', adesc: 'Tempest: lightning leaps between 6 enemies.' });
  summon('lunamoth', { name: 'Luna Moth', tier: 5, sum: 'support', cd: 1.4, range: 220, r: 14, flying: true, color: '#b8f0c8', proj: { kind: 'orb', speed: 400 },
    abils: [{ id: 'healpulse', cd: 6, amt: H(5, 0.25), r: 170, name: 'Moonlight' }, { id: 'warsong', cd: 13, r: 220, haste: 1.25, might: 1.15, dur: 5, name: 'Night Hymn' }],
    desc: 'It flies only under a full moon. Tonight there is one.', adesc: 'Moonlight: heals every ally around it. Night Hymn: nearby allies attack 25% faster and hit 15% harder for 5s.' });
  summon('chimera', { name: 'Chimera', tier: 5, sum: 'beast', role: 'cav', cd: 1, r: 18, speed: 112, color: '#c08a3a',
    abils: [{ id: 'breath', cd: 7, dmg: D(5, 1.6), len: 160, arc: 0.6, burn: [D(5, 0.1), 3], name: 'Fire Breath' }, { id: 'charge', cd: 10, speed: 440, dist: 300, mul: 2.5, knock: 240, min: 90, max: 380, name: 'Rampage' }],
    desc: 'Lion, goat and serpent, and all three angry.', adesc: 'Fire Breath: a cone of flame that sets foes burning. Rampage: 250% attack damage through a line.' });
  summon('dragonturtle', { name: 'Dragon Turtle', tier: 5, sum: 'guardian', r: 19, speed: 46, color: '#3a7a5a', immune: ['knock'],
    abils: [{ id: 'shieldwall', cd: 10, dur: 5, r: 150, taunt: 4, name: 'Shell Wall' }, { id: 'breath', cd: 9, dmg: D(5, 1.2), len: 140, arc: 0.7, burn: [D(5, 0.08), 3], name: 'Steam Breath', text: 'Breathes a cone of scalding steam: {dmg} damage{dots}.' }],
    desc: 'It carries its fortress, and the fortress breathes.', adesc: 'Cannot be knocked back. Shell Wall: taunts and takes 60% less damage for 5s. Steam Breath: a scalding cone.' });
  // ---------------- Ancient ----------------
  summon('ifrit', { name: 'Ifrit', tier: 6, sum: 'striker', cd: 1, r: 18, flying: true, color: '#e8481e', cleave: 24, onHit: { burn: [D(6, 0.1), 3] },
    abils: [{ id: 'bladedance', cd: 7, hits: 6, mul: 1.45, range: 170, name: 'Cinder Whirl' }, { id: 'nova', cd: 9, r: 120, dmg: D(6, 1.5), burn: [D(6, 0.1), 3], name: 'Firestorm', text: 'A burst of flame around it: {dmg} damage{dots}.' }],
    desc: 'Fire that learned to hate.', adesc: 'Its blades sweep and burn. Cinder Whirl: 6 cuts around it, 3 at most on a lone enemy. Firestorm: a burst of flame around it.' });
  summon('sunsphinx', { name: 'Sun Sphinx', tier: 6, sum: 'marksman', cd: 1.3, range: 320, r: 19, color: '#e8c070', proj: { kind: 'holy', speed: 700 },
    abil: { id: 'beam', cd: 7, dmg: D(6, 3.5), len: 520, width: 50, delay: 1, name: 'Sun Gaze' },
    desc: 'It asked its riddle. No one answered.', adesc: 'Sun Gaze: charges for 1s, then burns everything along a line.' });
  summon('starserpent', { name: 'Star Serpent', tier: 6, sum: 'caster', cd: 1.4, range: 290, r: 18, flying: true, color: '#2a2a6a', proj: { kind: 'arcane', speed: 480 },
    abils: [{ id: 'meteor', cd: 8, dmg: D(6, 2.4), aoe: 120, delay: 1.2, range: 340, name: 'Falling Star' }, { id: 'timewarp', cd: 13, r: 165, dur: 5.5, slow: 0.55, haste: 1.4, range: 280, name: 'Night Sky' }],
    desc: 'It swallowed a sky once, and remembers the taste.', adesc: 'Falling Star: after a warning, a star strikes an area. Night Sky: enemies in it slowed 55%, allies hastened 40%.' });
  summon('worldturtle', { name: 'World Turtle', tier: 6, sum: 'guardian', r: 24, speed: 40, color: '#5a7a4a', immune: ['knock', 'stun'],
    abils: [{ id: 'shieldwall', cd: 10, dur: 5, r: 180, taunt: 5, name: 'Bedrock' }, { id: 'bulwark', cd: 12, r: 220, cut: 0.3, dur: 5, name: 'Shelter' }],
    desc: 'A grove grows on its back, and a shrine in the grove.', adesc: 'Cannot be knocked back or stunned. Bedrock: taunts and takes 60% less damage. Shelter: allies nearby take 30% less damage for 5s.' });
  summon('simurgh', { name: 'Simurgh', tier: 6, sum: 'support', cd: 1.3, range: 240, r: 18, flying: true, color: '#2aa8a0', proj: { kind: 'holy', speed: 460 },
    abils: [{ id: 'divine', cd: 11, heal: 0.25, dmg: D(6, 2), r: 250, name: 'Healing Plumes' }, { id: 'warsong', cd: 12, r: 240, haste: 1.35, might: 1.2, dur: 6, name: 'Song of Ages' }],
    desc: 'One of its feathers heals any wound. It has many.', adesc: 'Healing Plumes: heals nearby allies 25% and burns the enemies among them. Song of Ages: allies attack 35% faster and hit 20% harder for 6s.' });
  summon('hydra', { name: 'Elder Hydra', tier: 6, sum: 'beast', role: 'melee', cd: 0.7, r: 22, speed: 76, color: '#3a8a3a', cleave: 30, regen: 0.012,
    abil: { id: 'nova', cd: 8, r: 150, dmg: D(6, 1.6), dtype: 'phys', poison: [D(6, 0.12), 5], name: 'Five-Headed Spray', text: 'Five heads spit venom at every enemy around it: {dmg} damage{dots}.' },
    desc: 'Cut off a head and two grow back. It began with five.', adesc: 'Bites with five heads and heals 1.2% of its health a second in battle. Five-Headed Spray: venom on every enemy around it.' });
  // ================================================================ The summons of 2026-12-20: one more of each kind at each rarity
  // ---------------- Common ----------------
  summon('razorcrab', { name: 'Razor Crab', tier: 1, sum: 'striker', cd: 1, r: 12, color: '#5a7a9a', mpierce: 0.5,
    abil: { id: 'backstab', cd: 6, crit: 2.2, name: 'Shear', text: 'A vicious strike for {hit} damage.' },
    desc: 'It sharpens them on the rocks, for hours.', adesc: 'Pincers ignore 50% armor. Shear: a strike for 220% attack damage.' });
  summon('dartfrog', { name: 'Dart Frog', tier: 1, sum: 'marksman', cd: 1.2, range: 260, r: 10.5, color: '#2a6ad8', proj: { kind: 'dart', speed: 620 }, onHit: { poison: [3, 3] },
    abil: { id: 'volley', cd: 7, n: 3, name: 'Dart Volley' },
    desc: 'The brighter the frog, the shorter the fight.', adesc: 'Its darts poison. Dart Volley: 3 extra darts at enemies in range.' });
  summon('dewsprite', { name: 'Dew Sprite', tier: 1, sum: 'caster', cd: 1.4, range: 240, r: 10, flying: true, color: '#8ae0e8', proj: { kind: 'ice', speed: 460 },
    abil: { id: 'frost', cd: 6, dmg: D(1, 1.7), aoe: 60, slow: [0.35, 3], range: 250, name: 'Splash', text: 'A burst of cold water: {dmg} damage, slowed 35% for 3s.' },
    desc: 'Born each morning, and cross about it.', adesc: 'Splash: a burst that slows enemies 35% for 3s.' });
  summon('clayidol', { name: 'Clay Idol', tier: 1, sum: 'guardian', r: 14.5, speed: 46, color: '#b8704a', immune: ['poison'],
    abil: { id: 'shieldwall', cd: 10, dur: 4, r: 110, taunt: 3, name: 'Graven Stare' },
    desc: 'Somebody prayed to it once. It remembers.', adesc: 'Graven Stare: taunts nearby enemies and takes 60% less damage for 4s.' });
  summon('hearthcricket', { name: 'Hearth Cricket', tier: 1, sum: 'support', cd: 1.5, range: 190, r: 10.5, color: '#c87a3a', proj: { kind: 'note', speed: 400 },
    abil: { id: 'warsong', cd: 8, r: 200, haste: 1.4, dur: 6, name: 'Hearth Song' },
    desc: 'Luck in the house, they say. It works on the road too.', adesc: 'Hearth Song: nearby allies attack 40% faster for 6s.' });
  summon('ashjackal', { name: 'Ash Jackal', tier: 1, sum: 'beast', cd: 0.8, r: 11.5, speed: 126, prefer: 'busy', color: '#8a8a8a',
    abil: { id: 'backstab', cd: 6, crit: 2.2, flank: 1.8, name: 'Hamstring' },
    desc: 'It follows fires, for what they leave.', adesc: 'Hamstring: 220% attack damage, more against a foe fighting someone else.' });
  // ---------------- Uncommon ----------------
  summon('mongoose', { name: 'Copper Mongoose', tier: 2, sum: 'striker', cd: 0.7, r: 11.5, speed: 110, dodge: 0.3, color: '#c8783a',
    abil: { id: 'bladedance', cd: 7, hits: 4, mul: 1.2, range: 110, name: 'Flurry', text: 'A flurry of 4 bites, {hit} damage each, shared among the enemies around it, 3 at most on a lone enemy.' },
    desc: 'It has never lost to anything with fangs.', adesc: 'Dodges 30% of attacks. Flurry: 4 bites shared among the enemies around it, 3 at most on a lone enemy.' });
  summon('needlewasp', { name: 'Needle Wasp', tier: 2, sum: 'marksman', hpk: 1.4, dpk: 1.35, cd: 1.1, range: 270, r: 11, flying: true, color: '#e8b830', proj: { kind: 'dart', speed: 680 },
    abil: { id: 'volley', cd: 5, n: 3, name: 'Triple Sting' },
    desc: 'The sting grows back by the time it has turned round.', adesc: 'Triple Sting: 3 extra stings at enemies in range.' });
  summon('cinderimp', { name: 'Cinder Imp', tier: 2, sum: 'caster', hpk: 1.4, cd: 1.4, range: 240, r: 10.5, color: '#3a2a2a', proj: { kind: 'fire', speed: 440 }, onHit: { burn: [3, 2] },
    abil: { id: 'fireball', cd: 5, dmg: D(2, 2.25), aoe: 50, burn: [4, 3], range: 260 },
    desc: 'It only wants to see what burns.', adesc: 'Its fire burns. Fireball: bursts over a small area and sets enemies burning.' });
  summon('bogtoad', { name: 'Bog Toad', tier: 2, sum: 'guardian', r: 15.5, speed: 48, color: '#6a7a3a',
    abil: { id: 'tongue', cd: 6, dmg: D(2, 1.4), range: 330, name: 'Tongue', text: 'Drags a distant enemy into its jaws: {dmg} damage, stunned for 0.5s.' },
    desc: 'It waits. Things come to it.', adesc: 'Tongue: drags a distant enemy into its jaws.' });
  summon('prayerheron', { name: 'Prayer Heron', tier: 2, sum: 'support', cd: 1.5, range: 210, r: 11.5, color: '#e8ecf0', proj: { kind: 'orb', speed: 400 },
    abil: { id: 'heal', cd: 3, amt: H(2, 0.5), range: 230, name: 'Still Water' },
    desc: 'It stands on one leg and the wounded stand on two.', adesc: 'Still Water: mends the most badly hurt ally in range.' });
  summon('redlynx', { name: 'Red Lynx', tier: 2, sum: 'beast', cd: 0.85, r: 12, speed: 122, prefer: 'weak', color: '#b8603a',
    abil: { id: 'dive', cd: 7, mul: 1.7, aoe: 30, stun: 0.4, range: 380, knock: 0 },
    desc: 'You see the ears. Then you do not.', adesc: 'Pounce: leaps onto a distant marksman or caster for 170% attack damage.' });
  // ---------------- Rare ----------------
  summon('glassscorpion', { name: 'Glass Scorpion', tier: 3, sum: 'striker', cd: 1, r: 13, color: '#a8e0c8',
    abil: { id: 'sting', cd: 6, mul: 1.8, stun: 1.2, name: 'Glass Sting' },
    desc: 'You can see right through it. That is not a comfort.', adesc: 'Glass Sting: 180% attack damage that stuns for 1.2s.' });
  summon('frostowl', { name: 'Frost Owl', tier: 3, sum: 'marksman', cd: 1.3, range: 290, r: 12, flying: true, color: '#e0f0ff', proj: { kind: 'ice', speed: 620 },
    abil: { id: 'aimed', cd: 6, mul: 2.2, range: 340, slow: [0.5, 3], kind: 'ice', name: 'Rime Shot' },
    desc: 'Silent as snowfall, and about as merciful.', adesc: 'Rime Shot: 220% attack damage on the most valuable target, slowed 50% for 3s.' });
  summon('coralseer', { name: 'Coral Seer', tier: 3, sum: 'caster', cd: 1.5, range: 250, r: 11.5, color: '#e8788a', proj: { kind: 'orb', speed: 440 },
    abil: { id: 'roots', cd: 8, dmg: D(3, 1.2), aoe: 70, dur: 2.5, range: 270, name: 'Rising Tide', text: 'A tide holds every enemy in an area for 2.5s: {dmg} damage.' },
    desc: 'It reads the tide tables of seas that are gone.', adesc: 'Rising Tide: a tide holds every enemy in an area for 2.5s: {dmg} damage.' });
  summon('basaltcrab', { name: 'Basalt Crab', tier: 3, sum: 'guardian', r: 17, speed: 44, color: '#4a4a54', thorns: 0.3, immune: ['knock'],
    abil: { id: 'shieldwall', cd: 10, dur: 4, r: 130, taunt: 3.5, name: 'Hunker' },
    desc: 'The cliff got up and walked.', adesc: 'Melee attackers take 30% of their damage back. Hunker: taunts nearby enemies and takes 60% less damage for 4s.' });
  summon('sunkoi', { name: 'Sun Koi', tier: 3, sum: 'support', cd: 1.5, range: 200, r: 12, flying: true, color: '#f0a030', proj: { kind: 'orb', speed: 400 },
    abil: { id: 'purify', cd: 6, r: 160, amt: H(3, 0.25), name: 'Golden Ripple', text: 'Heals nearby allies for {heal} and cleanses them.' },
    desc: 'It swam up the waterfall, and kept going.', adesc: 'Golden Ripple: heals nearby allies and cleanses them.' });
  summon('ghostelk', { name: 'Ghost Elk', tier: 3, sum: 'beast', cd: 1, r: 14, speed: 116, color: '#b8d8f0', immune: ['poison'],
    abil: { id: 'charge', cd: 7, speed: 440, dist: 330, mul: 2.2, knock: 200, min: 90, max: 400, fear: 1.5, name: 'Haunting Charge' },
    desc: 'The herd it led is long gone. It still leads.', adesc: 'Haunting Charge: 220% attack damage through a line; those struck are terrified for 1.5s.' });
  // ---------------- Epic ----------------
  summon('moltenhound', { name: 'Molten Hound', tier: 4, sum: 'striker', cd: 0.9, r: 14, color: '#e8601e', onHit: { burn: [8, 3] }, immune: ['burn'],
    abil: { id: 'breath', cd: 6, dmg: D(4, 2.2), len: 130, arc: 0.6, burn: [9, 3], name: 'Fire Breath' },
    desc: 'It was a good dog, before the mountain opened.', adesc: 'Its bite burns. Fire Breath: a cone of flame that sets enemies burning.' });
  summon('spinewyvern', { name: 'Spine Wyvern', tier: 4, sum: 'marksman', cd: 1.3, range: 290, r: 14, flying: true, color: '#8a8a5a', proj: { kind: 'spine', speed: 700, pierce: 3, apierce: 0.3 },
    abil: { id: 'volley', cd: 6, n: 4, name: 'Spine Burst' },
    desc: 'It sheds them faster than it grows them, somehow.', adesc: 'Spines pass through several enemies. Spine Burst: 4 extra spines at enemies in range.' });
  summon('wailingshade', { name: 'Wailing Shade', tier: 4, sum: 'caster', dpk: 1.6, cd: 1.4, range: 250, r: 12, flying: true, color: '#8a8aa8', proj: { kind: 'shadow', speed: 480 }, immune: ['poison', 'fear'],
    abil: { id: 'scream', cd: 8, r: 200, fear: 3, silence: 2, name: 'Wail' },
    desc: 'It has forgotten whom it mourns, and mourns louder for it.', adesc: 'Wail: terrifies nearby enemies for 3s and silences them for 2s.' });
  summon('standingstone', { name: 'Standing Stone', tier: 4, sum: 'guardian', r: 18, speed: 40, color: '#8a9a9a', immune: ['knock', 'poison', 'fear'],
    abil: { id: 'bulwark', cd: 9, r: 150, cut: 0.3, dur: 4, name: 'Old Ward' },
    desc: 'Nobody remembers who raised it. It remembers them.', adesc: 'Old Ward: every ally nearby takes 30% less damage for 4s.' });
  summon('pearldragonet', { name: 'Pearl Dragonet', tier: 4, sum: 'support', cd: 1.4, range: 220, r: 13, flying: true, color: '#f0e8f0', proj: { kind: 'orb', speed: 440 },
    abil: { id: 'chainheal', cd: 4, amt: H(4, 0.22), n: 3, range: 240, name: 'Pearl Light' },
    desc: 'Small for a dragon. Generous for one, too.', adesc: 'Pearl Light: a heal that leaps between up to 3 hurt allies.' });
  summon('dreadboar', { name: 'Dread Boar', tier: 4, sum: 'beast', cd: 1.1, r: 16, speed: 108, color: '#2a2428', immune: ['fear'],
    abil: { id: 'charge', cd: 7, speed: 430, dist: 330, mul: 2.2, knock: 300, min: 90, max: 400, after: { slam: { r: 100, mul: 1.2, stun: 0.8, knock: 120 } }, name: 'Rampage' },
    desc: 'Hunters tell the story. None of them tell it first-hand.', adesc: 'Rampage: 220% attack damage through a line. Then slams the ground, stunning for 0.8s.' });
  // ---------------- Legendary ----------------
  summon('thundertiger', { name: 'Thunder Tiger', tier: 5, sum: 'striker', cd: 0.9, r: 16, speed: 110, color: '#f0e8c8', crit: 0.15,
    abil: { id: 'gale', cd: 6, n: 4, mul: 1.5, range: 240, fx: 'bolt', name: 'Lightning Dash' },
    desc: 'The stripes are where the lightning got in.', adesc: 'Lightning Dash: dashes through up to 4 enemies, 150% attack damage each.' });
  summon('glacierwyvern', { name: 'Glacier Wyvern', tier: 5, sum: 'marksman', cd: 1.3, range: 300, r: 17, flying: true, color: '#a8d8f0', proj: { kind: 'ice', speed: 660 }, onHit: { slow: [0.25, 1.5] },
    abil: { id: 'aimed', cd: 6, mul: 2.8, range: 360, stun: 1.5, kind: 'ice', name: 'Deep Freeze' },
    desc: 'It nests where the ice has never once melted.', adesc: 'Its shots slow. Deep Freeze: 280% attack damage on the most valuable target, stunned for 1.5s.' });
  summon('voidjelly', { name: 'Void Jelly', tier: 5, sum: 'caster', cd: 1.4, range: 260, r: 14, flying: true, color: '#5a3a9a', proj: { kind: 'shadow', speed: 480 },
    abil: { id: 'vortex', cd: 9, dmg: D(5, 3), r: 110, pull: 300, delay: 0.9, range: 300, name: 'Collapse', text: 'After a short warning, enemies in a wide area are pulled together for {dmg} damage.' },
    desc: 'It drifts between the stars, and sometimes between you.', adesc: 'Collapse: enemies in a wide area are pulled together for {dmg} damage.' });
  summon('templelion', { name: 'Temple Lion', tier: 5, sum: 'guardian', r: 20, speed: 50, color: '#a8b8a0', immune: ['knock', 'fear', 'poison'],
    abils: [{ id: 'shieldwall', cd: 10, dur: 5, r: 150, taunt: 4, name: 'Stand Guard' }, { id: 'scream', cd: 9, r: 130, fear: 2.5, name: 'Roar' }],
    desc: 'It sat at the gate four hundred years. It was not asleep.', adesc: 'Stand Guard: taunts nearby enemies and takes 60% less damage for 5s. Roar: terrifies nearby enemies for 2.5s.' });
  summon('moonhare', { name: 'Moon Hare', tier: 5, sum: 'support', cd: 1.4, range: 220, r: 13, speed: 86, color: '#e8ecff', proj: { kind: 'orb', speed: 460 },
    abil: { id: 'moonlight', cd: 6, r: 180, amt: H(5, 0.22), haste: 1.3, dur: 5 },
    desc: 'It comes down when the moon is full, and is gone by morning.', adesc: 'Moonlight: heals nearby allies; they attack 30% faster for 5s.' });
  summon('frostmammoth', { name: 'Frost Mammoth', tier: 5, sum: 'beast', cd: 1.4, r: 22, speed: 84, color: '#c8dce8', immune: ['knock'], cleave: 34,
    abil: { id: 'charge', cd: 8, speed: 380, dist: 330, mul: 2.4, knock: 380, min: 80, max: 400, slow: [0.5, 3], name: 'Glacial Charge' },
    desc: 'The last winter never ended. It walks in it still.', adesc: 'Cleaves. Glacial Charge: 240% attack damage through a line; those struck are slowed 50% for 3s.' });
  // ---------------- Ancient ----------------
  summon('garuda', { name: 'Garuda', tier: 6, sum: 'striker', dpk: 0.85, cd: 0.9, r: 19, speed: 118, flying: true, color: '#e84a2a', prefer: 'weak', immune: ['fear'],
    abils: [{ id: 'dive', cd: 7, mul: 2.1, aoe: 70, stun: 0.7, range: 460, knock: 200, name: 'Stoop' }, { id: 'bladedance', cd: 6, hits: 6, mul: 0.9, range: 130, name: 'Talon Storm', text: 'A storm of 6 strikes, {hit} damage each, shared among the enemies around it, 3 at most on a lone enemy.' }],
    desc: 'Its wings hide the sun. Its shadow is the kinder half.', adesc: 'Flying. Stoop: falls on a distant marksman or caster. Talon Storm: 6 strikes shared among the enemies around it, 3 at most on a lone enemy.' });
  summon('quetzal', { name: 'Quetzal', tier: 6, sum: 'marksman', cd: 1.2, range: 310, r: 19, flying: true, color: '#2ab87a', proj: { kind: 'holy', speed: 680 },
    abil: { id: 'beam', cd: 8, dmg: D(6, 4), len: 560, width: 54, delay: 0.9, kind: 'sun', name: 'Sunbeam', text: 'After 0.9s, a beam of sunlight strikes everything along a line for {dmg} damage.' },
    desc: 'The feathered serpent, who taught the sun its road.', adesc: 'Sunbeam: after 0.9s, a beam of sunlight strikes everything along a line for {dmg} damage.' });
  summon('dreameater', { name: 'Dream Eater', tier: 6, sum: 'caster', cd: 1.4, range: 270, r: 17, color: '#3a3a7a', proj: { kind: 'shadow', speed: 500 }, immune: ['fear'],
    abils: [{ id: 'enfeeble', cd: 8, range: 300, aoe: 90, weak: 0.3, dur: 5, name: 'Devour Dreams' }, { id: 'vortex', cd: 11, dmg: D(6, 3), r: 120, pull: 320, delay: 0.9, range: 300, name: 'Inhale', text: 'After a short warning, enemies in a wide area are pulled together for {dmg} damage.' }],
    desc: 'It eats nightmares. It is not particular whose.', adesc: 'Devour Dreams: enemies in an area deal 30% less damage for 5s. Inhale: enemies in a wide area are pulled together for {dmg} damage.' });
  summon('atlasgolem', { name: 'Atlas Golem', tier: 6, sum: 'guardian', r: 25, speed: 44, color: '#a88a5a', immune: ['knock', 'stun', 'fear', 'poison'], cleave: 40,
    abils: [{ id: 'shieldwall', cd: 10, dur: 5, r: 170, taunt: 4, name: 'Bear the Weight' }, { id: 'slam', cd: 8, r: 130, mul: 2.2, stun: 1.2, knock: 260, name: 'World Drop' }],
    desc: 'It was told to hold the sky up. It put it down for you.', adesc: 'Bear the Weight: taunts nearby enemies and takes 60% less damage for 5s. World Drop: a slam that stuns for 1.2s.' });
  summon('whitehart', { name: 'White Hart', tier: 6, sum: 'support', cd: 1.4, range: 230, r: 17, speed: 90, color: '#f4f4ec', proj: { kind: 'holy', speed: 520 },
    abil: { id: 'purify', cd: 6, r: 900, amt: H(6, 0.24), name: 'Grace', text: 'Heals every ally for {heal} and cleanses them.' },
    desc: 'Kings hunted it all their lives. It let none of them close.', adesc: 'Grace: heals every ally and cleanses them.' });
  summon('fenrir', { name: 'Fenrir', tier: 6, sum: 'beast', cd: 1.1, r: 23, speed: 112, color: '#4a4a54', cleave: 36, immune: ['fear', 'root'],
    abils: [{ id: 'charge', cd: 7, speed: 460, dist: 400, mul: 2.6, knock: 340, min: 90, max: 460 }, { id: 'warsong', cd: 10, r: 260, might: 1.25, dur: 5, name: 'Howl' }],
    desc: 'The chain held until the day it mattered.', adesc: 'Cleaves. Charge: 260% attack damage through a line. Howl: nearby allies deal 25% more damage for 5s.' });

  // ================ the third calling: one more of each kind at each rarity (user, 2026-12-22) ================
  // ---------------- Common ----------------
  summon('tinbeetle', { name: 'Tin Beetle', tier: 1, sum: 'striker', cd: 1, r: 12, color: '#8a9aa8', mpierce: 0.3,
    abil: { id: 'backstab', cd: 6, crit: 2.0, name: 'Snap', text: 'A snap of its jaws for {hit} damage.' },
    desc: 'Wound up once, long ago. It has not run down.', adesc: 'Jaws ignore 30% armor. Snap: a bite for 200% attack damage.' });
  summon('pebblemonkey', { name: 'Pebble Monkey', tier: 1, sum: 'marksman', cd: 1.1, range: 250, r: 11, color: '#a8784a', proj: { kind: 'stone', speed: 520 },
    abil: { id: 'volley', cd: 6, n: 3, name: 'Stone Shower' },
    desc: 'It never runs out of stones, or of reasons.', adesc: 'Stone Shower: 3 extra stones at enemies in range.' });
  summon('staticmote', { name: 'Static Mote', tier: 1, sum: 'caster', cd: 1.4, range: 240, r: 10, flying: true, color: '#e8f070', proj: { kind: 'spark', speed: 460 },
    abil: { id: 'chain', cd: 5, dmg: D(1, 1.6), n: 3, jump: 120, fall: 0.85, range: 260, name: 'Zap' },
    desc: 'It crackles when it is pleased, and when it is not.', adesc: 'Zap: lightning leaps between 3 enemies.' });
  summon('granitesnail', { name: 'Granite Snail', tier: 1, sum: 'guardian', r: 14, speed: 48, color: '#9a8a6a', immune: ['knock'],
    abil: { id: 'shieldwall', cd: 10, dur: 4, r: 110, taunt: 3, name: 'Seal Shell' },
    desc: 'It has been crossing this road for a hundred years.', adesc: 'Cannot be knocked back. Seal Shell: taunts nearby enemies and takes 60% less damage for 4s.' });
  summon('fireflies', { name: 'Firefly Swarm', tier: 1, sum: 'support', cd: 1.5, range: 200, r: 11, flying: true, color: '#f0e060', proj: { kind: 'orb', speed: 380 },
    abil: { id: 'heal', cd: 3.5, amt: H(1, 0.8), range: 220, name: 'Warm Light' },
    desc: 'A hundred small lamps that agree on one thing.', adesc: 'Warm Light: heals the most hurt ally in range.' });
  summon('marshotter', { name: 'Marsh Otter', tier: 1, sum: 'beast', cd: 0.8, r: 11, speed: 124, dodge: 0.15, color: '#7a5a3a',
    abil: { id: 'backstab', cd: 6, crit: 2.2, name: 'Dive Bite', text: 'Darts in for {hit} damage.' },
    desc: 'Slippery in water, and out of it.', adesc: 'Dodges 15% of attacks. Dive Bite: 220% attack damage.' });
  // ---------------- Uncommon ----------------
  summon('sparknewt', { name: 'Spark Newt', tier: 2, sum: 'striker', dpk: 0.9, cd: 0.9, r: 11, speed: 104, color: '#4ab0d8', onHit: { stun: [0.12, 0.4] },
    abil: { id: 'dive', cd: 7, mul: 1.8, aoe: 30, range: 320, knock: 0, name: 'Static Leap' },
    desc: 'Touch it once. Only once.', adesc: 'Its bite may stun for 0.4s. Static Leap: jumps onto a distant foe for 180% attack damage.' });
  summon('inksquid', { name: 'Ink Squid', tier: 2, sum: 'marksman', cd: 1.3, range: 260, r: 12, color: '#5a4a7a', proj: { kind: 'shadow', speed: 500 },
    abil: { id: 'aimed', cd: 6, mul: 2.0, range: 320, weak: [0.3, 3], kind: 'shadow', name: 'Ink Shot' },
    desc: 'It writes its threats in the air.', adesc: 'Ink Shot: 200% attack damage; the target deals 30% less damage for 3s.' });
  summon('frostpixie', { name: 'Frost Pixie', tier: 2, sum: 'caster', cd: 1.5, range: 240, r: 10, flying: true, color: '#bfe8ff', proj: { kind: 'ice', speed: 420 },
    abil: { id: 'frost', cd: 7, dmg: D(2, 1.6), aoe: 70, slow: [0.4, 3], range: 260, name: 'Frost Nova', text: 'A burst of frost on a group of enemies: {dmg} damage, slowed 40% for 3s.' },
    desc: 'It leaves rime on everything it laughs at.', adesc: 'Frost Nova: a burst on a group of enemies, slowing them 40% for 3s.' });
  summon('sapling', { name: 'Sapling Treant', tier: 2, sum: 'guardian', r: 15, speed: 46, color: '#6a9a4a',
    abil: { id: 'shieldwall', cd: 10, dur: 4, r: 120, taunt: 3, root: 1.5, name: 'Rootgrasp' },
    desc: 'Young, but it has already decided where it stands.', adesc: 'Rootgrasp: taunts nearby enemies, roots them for 1.5s and takes 60% less damage for 4s.' });
  summon('drumfrog', { name: 'Drum Frog', tier: 2, sum: 'support', cd: 1.4, range: 200, r: 12, color: '#5a8a3a', proj: { kind: 'note', speed: 400 },
    abil: { id: 'warsong', cd: 8, r: 180, might: 1.25, dur: 7, name: 'Croak Beat' },
    desc: 'Its throat is a war drum. Its belly is a bigger one.', adesc: 'Croak Beat: nearby allies deal 25% more damage for 7s.' });
  summon('laughhyena', { name: 'Laughing Hyena', tier: 2, sum: 'beast', cd: 0.8, r: 12, speed: 122, color: '#b89a5a',
    abil: { id: 'backstab', cd: 6, crit: 2.0, pack: 0.15, name: 'Pack Snap' },
    desc: 'It is not laughing with you.', adesc: 'Pack Snap: 200% attack damage, 15% more for each other ally on the same foe.' });
  // ---------------- Rare ----------------
  summon('thornraptor', { name: 'Thornback Raptor', tier: 3, sum: 'striker', cd: 0.9, r: 14, speed: 112, color: '#6a8a3a',
    abil: { id: 'sting', cd: 6, mul: 2.4, poison: [D(3, 0.36), 3], name: 'Rend' },
    desc: 'The thorns are for show. The claws are not.', adesc: 'Rend: 240% attack damage, and the wound poisons.' });
  summon('lightningeel', { name: 'Lightning Eel', tier: 3, sum: 'marksman', cd: 1.2, range: 270, r: 13, color: '#3a6a9a', proj: { kind: 'spark', speed: 620, aoe: 40 },
    abil: { id: 'chain', cd: 6, dmg: D(3, 2.2), n: 3, jump: 130, fall: 0.85, range: 290, name: 'Discharge' },
    desc: 'It hums in the dark water, and then it does not.', adesc: 'Its shots spark onto those beside the target. Discharge: lightning leaps between 3 enemies.' });
  summon('sanddjinni', { name: 'Sand Djinni', tier: 3, sum: 'caster', cd: 1.5, range: 250, r: 13, flying: true, color: '#d8b070', proj: { kind: 'arcane', speed: 420 },
    abil: { id: 'enfeeble', cd: 8, dmg: D(3, 1.6), aoe: 80, weak: 0.2, dur: 4, range: 280, name: 'Sandstorm' },
    desc: 'It grants no wishes. It takes eyes.', adesc: 'Sandstorm: enemies in an area are hurt and deal 20% less damage for 4s.' });
  summon('ironpangolin', { name: 'Iron Pangolin', tier: 3, sum: 'guardian', r: 16, speed: 48, color: '#7a6a5a', thorns: 0.25,
    abils: [{ id: 'shieldwall', cd: 10, dur: 4, r: 130, taunt: 3.5, name: 'Curl' }, { id: 'bulwark', cd: 11, r: 150, cut: 0.2, dur: 4, name: 'Scale Shield' }],
    desc: 'Every scale is a blade laid flat.', adesc: 'Melee attackers take 25% of their damage back. Curl: taunts and takes 60% less damage for 4s. Scale Shield: allies nearby take 20% less damage for 4s.' });
  summon('peacock', { name: 'Rainbow Peacock', tier: 3, sum: 'support', cd: 1.4, range: 210, r: 14, color: '#3a8ac8', proj: { kind: 'holy', speed: 420 },
    abils: [{ id: 'bulwark', cd: 9, r: 170, cut: 0.3, dur: 5, name: 'Display' }, { id: 'rally', cd: 9, r: 160, name: 'Bright Call' }],
    desc: 'Look at it. No, really, look at it.', adesc: 'Display: nearby allies take 30% less damage for 5s. Bright Call: nearby allies shake off stuns, fear and slows.' });
  summon('blightleopard', { name: 'Blight Leopard', tier: 3, sum: 'beast', cd: 0.9, r: 14, speed: 120, color: '#c89a5a',
    abil: { id: 'sting', cd: 6, mul: 2.6, poison: [D(3, 0.3), 3], name: 'Maul' },
    desc: 'Its spots are not spots.', adesc: 'Maul: 260% attack damage, and the wound poisons.' });
  // ---------------- Epic ----------------
  summon('minotaur', { name: 'Brass Minotaur', tier: 4, sum: 'striker', cd: 1.2, r: 17, speed: 88, color: '#b8863a', cleave: 26,
    abil: { id: 'palm', cd: 7, mul: 2.8, knock: 300, stun: 0.3, name: 'Gore' },
    desc: 'Cast in a forge that was also a maze.', adesc: 'Cleaves. Gore: 280% attack damage, knocking the foe back.' });
  summon('ironroc', { name: 'Iron Roc', tier: 4, sum: 'marksman', cd: 1.4, range: 290, r: 16, flying: true, color: '#7a7a80', proj: { kind: 'shot', speed: 700 },
    abil: { id: 'lobshot', cd: 8, dmg: D(4, 2.5), aoe: 70, knock: 150, stun: 1, range: 320, name: 'Boulder Drop' },
    desc: 'It nests on cliffs and drops the cliffs.', adesc: 'Boulder Drop: a boulder on a cluster of enemies, stunning for 1s.' });
  summon('hexowl', { name: 'Hex Owl', tier: 4, sum: 'caster', cd: 1.4, range: 260, r: 13, flying: true, color: '#6a4a8a', proj: { kind: 'hex', speed: 440 },
    abil: { id: 'acid', cd: 8, aoe: 80, dur: 5, vuln: 1.2, dmg: D(4, 1), poison: [D(4, 0.1), 5], range: 280, name: 'Hex Cloud', text: 'A hex over an area: {dmg} damage{dots}; those caught take 20% more damage for 5s.' },
    desc: 'It asks who. It already knows.', adesc: 'Hex Cloud: enemies in an area take 20% more damage from every source for 5s.' });
  summon('bastionrhino', { name: 'Bastion Rhino', tier: 4, sum: 'guardian', r: 19, speed: 56, color: '#8a8a90', immune: ['knock'],
    abils: [{ id: 'shieldwall', cd: 10, dur: 4.5, r: 140, taunt: 3.5, name: 'Horn Wall' }, { id: 'slam', cd: 8, r: 110, mul: 1.0, knock: 320, name: 'Trample' }],
    desc: 'A wall that charges.', adesc: 'Cannot be knocked back. Horn Wall: taunts and takes 60% less damage for 4.5s. Trample: knocks back every enemy around it.' });
  summon('dryad', { name: 'Blossom Dryad', tier: 4, sum: 'support', cd: 1.4, range: 220, r: 13, color: '#f0a0c0', proj: { kind: 'holy', speed: 420 },
    abil: { id: 'bloom', cd: 8, r: 200, rate: 0.06, dur: 6, name: 'Bloom' },
    desc: 'Where she has walked, the wounds close and the grass is greener.', adesc: 'Bloom: every ally around it heals 6% of its health a second for 6s.' });
  summon('gryphon', { name: 'Gryphon', tier: 4, sum: 'beast', dpk: 0.85, cd: 1, r: 16, speed: 120, flying: true, prefer: 'weak', color: '#c8a060',
    abil: { id: 'dive', cd: 7, mul: 2.1, aoe: 40, stun: 0.6, range: 440, knock: 0, name: 'Swoop' },
    desc: 'Half eagle, half lion, all of it hungry.', adesc: 'Flying. Swoop: falls on a distant marksman or caster for 210% attack damage, stunning for 0.6s.' });
  // ---------------- Legendary ----------------
  summon('sabredrake', { name: 'Sabre Drake', tier: 5, sum: 'striker', cd: 0.9, r: 17, speed: 104, color: '#4a6a8a', onHit: { burn: [D(5, 0.08), 3] },
    abil: { id: 'bladedance', cd: 6, hits: 6, mul: 1.4, range: 150, name: 'Rending Spin' },
    desc: 'Its wings are edged, and it knows how to turn.', adesc: 'Its claws burn. Rending Spin: 6 cuts among the enemies around it, 3 at most on a lone enemy.' });
  summon('cometfalcon', { name: 'Comet Falcon', tier: 5, sum: 'marksman', cd: 1.1, range: 310, r: 14, flying: true, color: '#f0c060', proj: { kind: 'holy', speed: 760, pierce: 3 },
    abil: { id: 'volley', cd: 6, n: 6, name: 'Starfall Volley' },
    desc: 'It stoops from above the clouds, still burning.', adesc: 'Its shots pass through several enemies. Starfall Volley: 6 extra shots at enemies in range.' });
  summon('auroraserpent', { name: 'Aurora Serpent', tier: 5, sum: 'caster', cd: 1.4, range: 280, r: 16, flying: true, color: '#7ae0c0', proj: { kind: 'arcane', speed: 460 },
    abil: { id: 'beam', cd: 8, dmg: D(5, 2.6), heal: H(5, 0.25), len: 480, width: 56, delay: 0.7, kind: 'aurora', name: 'Aurora' },
    desc: 'The northern lights, given a spine.', adesc: 'Aurora: a ribbon of light along a line hurts the enemies and heals the allies on it.' });
  summon('eldertreant', { name: 'Elder Treant', tier: 5, sum: 'guardian', r: 20, speed: 42, color: '#4a6a32',
    abils: [{ id: 'shieldwall', cd: 10, dur: 4, r: 150, taunt: 3, venom: D(5, 0.12), name: 'Thornwall' }, { id: 'roots', cd: 11, dmg: D(5, 0.8), aoe: 90, dur: 1.5, range: 260, name: 'Root Field' }],
    desc: 'It was old when the forest was young.', adesc: 'Thornwall: taunts and takes 60% less damage for 4s; melee attackers are poisoned. Root Field: roots every enemy in an area for 1.5s.' });
  summon('silvercrane', { name: 'Silver Crane', tier: 5, sum: 'support', cd: 1.4, range: 240, r: 15, flying: true, color: '#e8eef8', proj: { kind: 'holy', speed: 440 },
    abil: { id: 'chainheal', cd: 5, amt: H(5, 0.2), n: 4, range: 260, cleanse: true, name: 'Crane Dance' },
    desc: 'It dances once a year. Today is the day.', adesc: 'Crane Dance: a heal that leaps between the 4 most hurt allies and cleanses them.' });
  summon('thunderbison', { name: 'Thunder Bison', tier: 5, sum: 'beast', cd: 1.1, r: 20, speed: 100, color: '#5a4a3a', immune: ['knock'],
    abil: { id: 'charge', cd: 8, speed: 420, dist: 330, mul: 2.6, knock: 260, min: 90, max: 420, stun: 1, name: 'Stampede' },
    desc: 'One bison is a stampede.', adesc: 'Cannot be knocked back. Stampede: 260% attack damage through a line, stunning for 1s.' });
  // ---------------- Ancient ----------------
  summon('behemoth', { name: 'Behemoth', tier: 6, sum: 'striker', dpk: 0.92, cd: 1.3, r: 26, speed: 72, color: '#6a5a4a', cleave: 40, immune: ['knock'],
    abils: [{ id: 'spikes', cd: 8, dmg: D(6, 2.1), len: 360, width: 60, delay: 0.6, stun: 1, name: 'Earthsplitter', text: 'After a moment, the earth splits along a line: {dmg} damage, stunning for 1s.' }, { id: 'slam', cd: 9, r: 130, mul: 1.7, knock: 220, name: 'Stomp' }],
    desc: 'The ground remembers where it has walked.', adesc: 'Cleaves; cannot be knocked back. Earthsplitter: the earth splits along a line, stunning for 1s. Stomp: 170% attack damage around it.' });
  summon('skyleviathan', { name: 'Sky Leviathan', tier: 6, sum: 'marksman', cd: 1.4, range: 320, r: 22, flying: true, color: '#3a7ab8', proj: { kind: 'ice', speed: 640 },
    abils: [{ id: 'beam', cd: 8, dmg: D(6, 3.2), len: 540, width: 60, delay: 1.5, knock: 260, kind: 'tide', name: 'Tidal Lance' }, { id: 'frost', cd: 7, dmg: D(6, 1.2), aoe: 90, slow: [0.4, 3], range: 320, name: 'Rain Squall', text: 'A squall over a group of enemies: {dmg} damage, slowed 40% for 3s.' }],
    desc: 'It swims through the sky as if the sea had risen.', adesc: 'Tidal Lance: charges 1.5s, then a jet of water along a line hurls everything aside. Rain Squall: a burst that slows.' });
  summon('eclipsedragon', { name: 'Eclipse Dragon', tier: 6, sum: 'caster', cd: 1.4, range: 300, r: 22, flying: true, color: '#2a1a3a', proj: { kind: 'shadow', speed: 480 },
    abils: [{ id: 'eclipse', cd: 16, dur: 6, dmg: D(6, 0.4), slow: 0.3, name: 'Black Sun' }, { id: 'meteor', cd: 8, dmg: D(6, 1.8), aoe: 110, delay: 1.1, range: 330, name: 'Meteor' }],
    desc: 'When it spreads its wings, the day goes out.', adesc: 'Black Sun: for 6s every enemy is slowed 30% and hurt each second. Meteor: after a warning, a strike on an area.' });
  summon('steamtitan', { name: 'Steam Titan', tier: 6, sum: 'guardian', r: 25, speed: 42, color: '#c8963a', immune: ['knock', 'stun'],
    abils: [{ id: 'shieldwall', cd: 10, dur: 5, r: 170, taunt: 5, name: 'Unbreakable' }, { id: 'nova', cd: 9, r: 140, dmg: D(6, 1.5), burn: [D(6, 0.08), 3], knock: 260, name: 'Steam Vent', text: 'A blast of steam around it: {dmg} damage{dots}, hurling foes back.' }],
    desc: 'Built to guard a harbour. The harbour is gone.', adesc: 'Cannot be knocked back or stunned. Unbreakable: taunts and takes 60% less damage for 5s. Steam Vent: a scalding blast around it.' });
  summon('treeofages', { name: 'Tree of Ages', tier: 6, sum: 'support', cd: 1.4, range: 240, r: 24, speed: 30, color: '#5a8a4a', proj: { kind: 'holy', speed: 420 },
    abils: [{ id: 'hearthfire', cd: 10, rate: 0.09, dur: 4, name: 'Sap of Life' }, { id: 'warsong', cd: 10, r: 240, might: 1.3, dur: 6, name: 'Deep Roots' }],
    desc: 'Every king of the old road was crowned beneath it.', adesc: 'Sap of Life: every ally is cleansed and heals 36% over 4s. Deep Roots: nearby allies deal 30% more damage for 6s.' });
  summon('sunwolf', { name: 'Sun Wolf', tier: 6, sum: 'beast', cd: 1, r: 21, speed: 116, color: '#f0b040', cleave: 34,
    abils: [{ id: 'dive', cd: 7, mul: 2.3, aoe: 80, range: 460, knock: 150, weak: [0.3, 4], name: 'Swallow the Sun' }, { id: 'breath', cd: 8, dmg: D(6, 1.2), len: 150, arc: 0.6, burn: [D(6, 0.1), 3], name: 'Solar Flare' }],
    desc: 'It chases the sun across the sky. One day it will catch it.', adesc: 'Cleaves. Swallow the Sun: leaps onto a foe for 230% attack damage; enemies around it deal 30% less damage for 4s. Solar Flare: a cone of fire.' });

  // ================ the fourth calling: one more of each kind at each rarity, again (user, 2026-12-22) ================
  // (Each from mechanics already in the game, most new to summons: every-Nth-hit, opening blows, riposte, grit, frenzy,
  // finishers, life steal, pavises, auras, and the Mark, Hex, Mire, Drain, Prison, Rain of Fire, Thunderclap, Barrage,
  // Arrow Storm, Poultice, Benediction, Rune of Stone, Time Warp, Consecrate, Rally, Blood Rage and War Cry.)
  // ---------------- Common ----------------
  summon('gamecock', { name: 'Gamecock', tier: 1, sum: 'striker', dpk: 0.9, cd: 0.8, r: 10.5, speed: 104, color: '#c8402a',
    nth: { n: 3, mul: 2, name: 'Spur Kick' },
    abil: { id: 'warcry', cd: 10, r: 110, fear: 1, might: 1.1, dur: 4, name: 'Dawn Call' },
    desc: 'It crows at dawn, and at anything else that moves.', adesc: 'Every 3rd hit deals 200% damage. Dawn Call: terrifies nearby enemies for 1s; allies hit 10% harder for 4s.' });
  summon('echobat', { name: 'Echo Bat', tier: 1, sum: 'marksman', cd: 1.1, range: 260, r: 10, flying: true, color: '#5a4a6a', proj: { kind: 'shadow', speed: 520 },
    abil: { id: 'mark', cd: 8, range: 320, vuln: 1.2, dur: 5, name: 'Echolocate' },
    desc: 'It sees with its ears, and it has heard you.', adesc: 'Echolocate: the strongest enemy in reach takes 20% more damage from every source for 5s.' });
  summon('raincloud', { name: 'Rain Cloud', tier: 1, sum: 'caster', cd: 1.5, range: 240, r: 11, flying: true, color: '#9aa8c0', proj: { kind: 'ice', speed: 440 },
    abil: { id: 'thunderclap', cd: 8, dmg: D(1, 1.6), aoe: 55, stun: 0.5, range: 260, name: 'Little Thunder' },
    desc: 'It follows whoever it likes least.', adesc: 'Little Thunder: thunder strikes an area, stunning for 0.5s.' });
  summon('pillbug', { name: 'Pillbug', tier: 1, sum: 'guardian', r: 13.5, speed: 50, color: '#6a6a78', pavise: 0.4,
    abil: { id: 'shieldwall', cd: 10, dur: 3.5, r: 110, taunt: 2.5, name: 'Roll Up' },
    desc: 'Small, round, and entirely unimpressed.', adesc: 'Takes 40% less damage from shots. Roll Up: taunts nearby enemies and takes 60% less damage for 3.5s.' });
  summon('bumblebee', { name: 'Bumblebee', tier: 1, sum: 'support', cd: 1.4, range: 190, r: 10.5, flying: true, color: '#f0c030', proj: { kind: 'orb', speed: 400 },
    abil: { id: 'poultice', cd: 4, amt: H(1, 1), dur: 5, range: 220, name: 'Honey Salve' },
    desc: 'Busy, buzzing, and very sorry about your wound.', adesc: 'Honey Salve: heals a hurt ally over 5s.' });
  summon('skunk', { name: 'Skunk', tier: 1, sum: 'beast', cd: 0.8, r: 11, speed: 120, color: '#2a2a2a',
    abil: { id: 'enfeeble', cd: 8, range: 80, aoe: 70, weak: 0.25, dur: 4, name: 'Musk Spray' },
    desc: 'Nobody wants to fight it. Nobody wants to stand beside it either.', adesc: 'Musk Spray: enemies in an area deal 25% less damage for 4s.' });
  // ---------------- Uncommon ----------------
  summon('crocodile', { name: 'River Crocodile', tier: 2, sum: 'striker', hpk: 1.1, cd: 1.1, r: 14, speed: 80, color: '#4a6a3a', opening: 1.8,
    abil: { id: 'drown', cd: 8, dmg: D(2, 1.6), dur: 1.5, range: 70, name: 'Death Roll', text: 'Seizes the most dangerous enemy in reach and rolls it under: {dmg} damage, stunned for 1.5s.' },
    desc: 'It has waited at this ford longer than there has been a road.', adesc: 'Its first bite on each enemy deals 180% damage. Death Roll: seizes the most dangerous enemy in reach, stunning it for 1.5s.' });
  summon('pistolshrimp', { name: 'Pistol Shrimp', tier: 2, sum: 'marksman', cd: 1.4, range: 250, r: 11, color: '#e86a4a', proj: { kind: 'orb', speed: 560, knock: 120 }, onHit: { knock: 120 },
    abil: { id: 'aimed', cd: 6, mul: 2.4, range: 320, stun: 0.8, kind: 'orb', name: 'Snap Shot' },
    desc: 'One snap of its claw, and the air itself cracks.', adesc: 'Its shots knock foes back. Snap Shot: 240% attack damage on the most valuable target, stunning for 0.8s.' });
  summon('slime', { name: 'Green Slime', tier: 2, sum: 'caster', hpk: 1.3, cd: 1.5, range: 230, r: 12, speed: 50, color: '#7ab84a', proj: { kind: 'acid', speed: 400 }, onHit: { slow: [0.2, 1.5] },
    abil: { id: 'mire', cd: 5, aoe: 80, slow: [0.5, 3], poison: [D(2, 1), 4], range: 250, name: 'Slime Puddle' },
    desc: 'It eats whatever is thrown at it, and it is thrown everything.', adesc: 'Its spit slows. Slime Puddle: enemies in an area are slowed 50% for 3s and poisoned.' });
  summon('gargoyle', { name: 'Gargoyle', tier: 2, sum: 'guardian', r: 15, speed: 50, color: '#7a7a82', riposte: 0.3, immune: ['poison'],
    abil: { id: 'shieldwall', cd: 10, dur: 4.5, r: 120, taunt: 3.5, name: 'Stone Skin' },
    desc: 'Three hundred years on a cathedral roof. It is glad to stretch.', adesc: 'Immune to poison. Strikes back at 30% of melee blows. Stone Skin: taunts nearby enemies and takes 60% less damage for 4.5s.' });
  summon('nymph', { name: 'Spring Nymph', tier: 2, sum: 'support', cd: 1.4, range: 210, r: 11, color: '#7ad8c8', proj: { kind: 'orb', speed: 420 },
    abil: { id: 'benediction', cd: 3.5, range: 240, heal: 0.45, name: 'Spring Water' },
    desc: 'Every spring has one. This one followed you out.', adesc: 'Spring Water: heals the most hurt ally in range for 45% of their health and cleanses them.' });
  summon('cassowary', { name: 'Cassowary', tier: 2, sum: 'beast', cd: 0.9, r: 13, speed: 124, color: '#2a3a6a', opening: 2,
    abil: { id: 'sting', cd: 6, mul: 2.2, stun: 0.5, name: 'Dagger Kick' },
    desc: 'It never learned to fly, because it never needed to.', adesc: 'Its first kick on each enemy deals 200% damage. Dagger Kick: 220% attack damage, stunning for 0.5s.' });
  // ---------------- Rare ----------------
  summon('oni', { name: 'Red Oni', tier: 3, sum: 'striker', hpk: 1.1, cd: 1.2, r: 15, speed: 84, color: '#c83a2a', riposte: 0.3,
    abil: { id: 'palm', cd: 7, mul: 2.6, knock: 260, stun: 0.6, name: 'Iron Club' },
    desc: 'It came down from the mountain for the wine, and stayed for the fight.', adesc: 'Strikes back at 30% of melee blows. Iron Club: 260% attack damage, stunning for 0.6s and knocking back.' });
  summon('dragonfly', { name: 'Dragonfly', tier: 3, sum: 'marksman', cd: 1.1, range: 280, r: 12, flying: true, color: '#4ab8c8', proj: { kind: 'spark', speed: 680 },
    abil: { id: 'missiles', cd: 6, n: 4, dmg: D(3, 0.9), name: 'Static Darts' },
    desc: 'It hovers wherever the storm is about to break.', adesc: 'Static Darts: 4 bolts at once into the enemies in range.' });
  summon('mosquito', { name: 'Blood Mosquito', tier: 3, sum: 'caster', cd: 1.4, range: 240, r: 11, flying: true, color: '#8a2a3a', proj: { kind: 'dart', speed: 600 },
    abil: { id: 'drain', cd: 5, dmg: D(3, 1.8), heal: 0.8, range: 270, name: 'Siphon' },
    desc: 'It takes from them and gives to you. It keeps a little.', adesc: 'Siphon: drains an enemy and heals a hurt ally for 80% of it.' });
  summon('muskox', { name: 'Musk Ox', tier: 3, sum: 'guardian', r: 17, speed: 52, color: '#5a4a3a', immune: ['knock'], aura: { r: 140, armor: 10 },
    abil: { id: 'shieldwall', cd: 10, dur: 4, r: 130, taunt: 3.5, name: 'Ring of Horns' },
    desc: 'When the wolves come, it does not run. It turns around.', adesc: 'Allies near it have +10 armor. Cannot be knocked back. Ring of Horns: taunts nearby enemies and takes 60% less damage for 4s.' });
  summon('spiritbear', { name: 'Spirit Bear', tier: 3, sum: 'support', hpk: 1.3, cd: 1.4, range: 210, r: 15, speed: 70, color: '#e0eef8', proj: { kind: 'holy', speed: 420 }, aura: { r: 150, regen: 0.015 },
    abil: { id: 'runeshield', cd: 4, cut: 0.45, dur: 4, range: 260, name: 'Spirit Ward' },
    desc: 'White as the first snow, and as quiet.', adesc: 'Allies near it mend 1.5% health a second. Spirit Ward: a hurt or exposed ally takes 45% less damage for 4s.' });
  summon('wolverine', { name: 'Wolverine', tier: 3, sum: 'beast', cd: 0.8, r: 13, speed: 118, color: '#4a3a2a', frenzy: 0.6,
    abil: { id: 'bloodrage', cd: 12, cost: 0.08, dur: 5, haste: 1.4, might: 1.3, name: 'Berserk' },
    desc: 'Pound for pound, the worst thing in the forest.', adesc: 'Faster the more it is hurt (up to +60%). Berserk: spends 8% health to attack 40% faster and deal 30% more damage for 5s.' });
  // ---------------- Epic ----------------
  summon('sandshark', { name: 'Sand Shark', tier: 4, sum: 'striker', dpk: 0.85, cd: 0.9, r: 15, speed: 108, color: '#c8b080', lifesteal: 0.1, cull: [0.35, 1.3],
    abil: { id: 'dive', cd: 7, mul: 2.1, aoe: 50, stun: 0.6, range: 400, knock: 0, name: 'Breach' },
    desc: 'The dunes have a fin in them.', adesc: 'Heals for 10% of the damage it deals; +30% damage to enemies below 35% health. Breach: bursts up under a distant marksman or caster for 210% attack damage, stunning for 0.6s.' });
  summon('blackswan', { name: 'Black Swan', tier: 4, sum: 'marksman', cd: 1.3, range: 290, r: 14, flying: true, color: '#2a2a30', proj: { kind: 'quill', speed: 700, pierce: 2 },
    abil: { id: 'curse', cd: 8, range: 320, weak: 0.35, dur: 5, name: 'Ill Omen' },
    desc: 'Seeing one was always bad luck. For someone.', adesc: 'Its feathers pierce up to 3 foes in a line. Ill Omen: the hardest-hitting enemy in range deals 35% less damage for 5s.' });
  summon('grimoire', { name: 'Living Grimoire', tier: 4, sum: 'caster', dpk: 1.6, cd: 1.4, range: 260, r: 12, flying: true, color: '#7a4a2a', proj: { kind: 'arcane', speed: 460 },
    abil: { id: 'prison', cd: 8, n: 5, dur: 4, name: 'Binding Script', text: 'Binds 5 enemies in written chains: held fast for 4s and silenced for 2.4s.' },
    desc: 'Every page is a law, and every law is a chain.', adesc: 'Binding Script: 5 enemies are held fast for 4s and silenced for 2.4s.' });
  summon('whiteelephant', { name: 'White Elephant', tier: 4, sum: 'guardian', r: 20, speed: 52, color: '#e8e4dc', immune: ['knock'],
    abils: [{ id: 'shieldwall', cd: 10, dur: 4.5, r: 140, taunt: 4, name: 'Tusk Wall' }, { id: 'consecrate', cd: 10, r: 120, heal: 0.08, dmg: D(4, 1.2), name: 'Blessed Ground' }],
    desc: 'Kings went to war over one. This one went to war for you.', adesc: 'Cannot be knocked back. Tusk Wall: taunts nearby enemies and takes 60% less damage for 4.5s. Blessed Ground: heals allies around it for 8% of their health and sears the enemies there.' });
  summon('hummingbird', { name: 'Jewel Hummingbird', tier: 4, sum: 'support', cd: 1.3, range: 210, r: 10, flying: true, color: '#3ad8a0', proj: { kind: 'orb', speed: 480 },
    abil: { id: 'timewarp', cd: 7, r: 220, dur: 6, slow: 0.5, haste: 1.5, range: 280, name: 'Quickened Hour' },
    desc: 'Its heart beats a thousand times a minute. Yours will try to keep up.', adesc: 'Quickened Hour: enemies caught in it are slowed 50% and allies hastened 50% for 6s.' });
  summon('nightmare', { name: 'Nightmare', tier: 4, sum: 'beast', role: 'cav', cd: 1, r: 16, speed: 124, color: '#1a1418', onHit: { burn: [D(4, 0.1), 3] }, immune: ['fear', 'burn'],
    abil: { id: 'charge', cd: 7, speed: 460, dist: 320, mul: 2.2, knock: 220, min: 90, max: 400, fear: 1.2, name: 'Night Gallop' },
    desc: 'Its hoofbeats are the sound you hear just before waking.', adesc: 'Its hooves burn. Night Gallop: 220% attack damage through a line, terrifying those struck for 1.2s.' });
  // ---------------- Legendary ----------------
  summon('yeti', { name: 'Yeti', tier: 5, sum: 'striker', hpk: 1.1, cd: 1.1, r: 19, speed: 88, color: '#e8eef0', cleave: 26, grit: 0.4, immune: ['slow'],
    nth: { n: 4, stun: 0.6, knock: 120, name: 'Crushing Blow' },
    abil: { id: 'slam', cd: 8, r: 100, mul: 1.6, stun: 0.6, knock: 160, name: 'Avalanche' },
    desc: 'Nobody who has seen it up close has said so.', adesc: 'Cleaves. Cannot be slowed. +40% attack speed below half health. Every 4th hit stuns for 0.6s. Avalanche: 160% attack damage around itself, stunning for 0.6s.' });
  summon('cyclops', { name: 'Cyclops', tier: 5, sum: 'marksman', hpk: 1.3, cd: 1.5, range: 300, r: 19, speed: 58, color: '#a87a5a', proj: { kind: 'boulder', speed: 420, lob: true, aoe: 40 },
    abil: { id: 'barrage', cd: 10, n: 5, mul: 0.9, aoe: 40, spread: 70, range: 380, min: 100, kind: 'boulder', knock: 100, name: 'Rockslide' },
    desc: 'It has one eye, and it is on you.', adesc: 'Its boulders burst over an area. Rockslide: 5 boulders over an area, 90% attack damage each.' });
  summon('firemanta', { name: 'Fire Manta', tier: 5, sum: 'caster', cd: 1.4, range: 280, r: 17, flying: true, color: '#5a4a48', proj: { kind: 'fire', speed: 480 },
    abil: { id: 'firerain', cd: 8, n: 6, aoe: 50, dmg: D(5, 1.7), burn: [D(5, 0.1), 3], range: 320, delay: 0.8, name: 'Ember Rain' },
    desc: 'It glides on the heat of burning towns.', adesc: 'Ember Rain: after a short warning, falling embers strike 6 areas, burning.' });
  summon('lamassu', { name: 'Lamassu', tier: 5, sum: 'guardian', r: 20, speed: 50, color: '#c8b080', immune: ['knock', 'fear'],
    abils: [{ id: 'shieldwall', cd: 10, dur: 5, r: 150, taunt: 4, name: 'Gate Guard' }, { id: 'runeshield', cd: 5, cut: 0.3, dur: 4, range: 260, name: 'Warding Wings' }],
    desc: 'It guarded the gate of a city that is now sand. It is guarding still.', adesc: 'Cannot be knocked back or terrified. Gate Guard: taunts nearby enemies and takes 60% less damage for 5s. Warding Wings: a hurt or exposed ally takes 30% less damage for 4s.' });
  summon('pegasus', { name: 'Pegasus', tier: 5, sum: 'support', cd: 1.3, range: 230, r: 17, speed: 90, flying: true, color: '#f4f4ff', proj: { kind: 'holy', speed: 480 }, aura: { r: 150, dmg: 0.12 },
    abil: { id: 'divine', cd: 9, heal: 0.15, dmg: D(5, 1.4), r: 220, name: 'Radiant Wings' },
    desc: 'Where it lands, the ground remembers it was once a meadow.', adesc: 'Allies near it deal 12% more damage. Radiant Wings: heals nearby allies for 15% of their health and smites the enemies among them.' });
  summon('tyrantlizard', { name: 'Tyrant Lizard', tier: 5, sum: 'beast', hpk: 1.2, cd: 1.2, r: 22, speed: 100, color: '#6a7a3a', cleave: 30, immune: ['knock'],
    abils: [{ id: 'sting', cd: 6, mul: 3, stun: 1, name: 'Crushing Bite' }, { id: 'scream', cd: 12, r: 140, fear: 2, name: 'Tyrant Roar' }],
    desc: 'First the ground shakes, then the trees, then you.', adesc: 'Cleaves. Cannot be knocked back. Crushing Bite: 300% attack damage, stunning for 1s. Tyrant Roar: terrifies nearby enemies for 2s.' });
  // ---------------- Ancient ----------------
  summon('nemeanlion', { name: 'Nemean Lion', tier: 6, sum: 'striker', dpk: 0.92, cd: 1, r: 22, speed: 112, color: '#e0a840', cleave: 34, pavise: 0.5, immune: ['knock', 'fear'],
    abils: [{ id: 'dive', cd: 7, mul: 2.3, aoe: 80, stun: 0.7, range: 440, knock: 160, name: 'Great Pounce' }, { id: 'warcry', cd: 12, r: 180, fear: 2, might: 1.15, dur: 5, name: 'Roar' }],
    desc: 'No blade has ever cut its hide. Many have tried.', adesc: 'Cleaves. Takes 50% less damage from shots. Great Pounce: leaps onto a distant marksman or caster for 230% attack damage, stunning for 0.7s. Roar: terrifies nearby enemies for 2s; allies hit 15% harder for 5s.' });
  summon('starcentaur', { name: 'Star Centaur', tier: 6, sum: 'marksman', cd: 1.2, range: 330, r: 20, speed: 100, color: '#3a4a8a', proj: { kind: 'arrow', speed: 780, apierce: 0.4 },
    abils: [{ id: 'arrowstorm', cd: 9, range: 380, aoe: 70, n: 4, delay: 0.6, gap: 0.7, mul: 1.2, name: 'Starfall Arrows' }, { id: 'mark', cd: 8, range: 380, vuln: 1.25, dur: 6, name: "Hunter's Star" }],
    desc: 'It drew its bow before the first star was lit.', adesc: "Arrows ignore 40% armor. Starfall Arrows: 4 waves of arrows on an area, 120% attack damage each. Hunter's Star: the strongest enemy in reach takes 25% more damage from every source for 6s." });
  summon('kraken', { name: 'Kraken', tier: 6, sum: 'caster', hpk: 1.3, cd: 1.4, range: 270, r: 24, speed: 50, color: '#6a3a5a', proj: { kind: 'shadow', speed: 460 }, immune: ['knock'],
    abils: [{ id: 'vortex', cd: 10, dmg: D(6, 2.6), r: 120, pull: 300, delay: 0.9, range: 300, name: 'Maelstrom', text: 'After a short warning, a whirlpool wrenches every enemy in a wide area to its center for {dmg} damage.' },
      { id: 'drown', cd: 7, dmg: D(6, 2.2), dur: 2, range: 300, name: 'Pull Under' }],
    desc: 'Sailors pray to it. It does not listen.', adesc: 'Maelstrom: after a short warning, enemies in a wide area are wrenched together and crushed. Pull Under: the most dangerous enemy in reach is dragged under and stunned for 2s.' });
  summon('walkingkeep', { name: 'Walking Keep', tier: 6, sum: 'guardian', r: 25, speed: 36, color: '#8a8478', pavise: 0.5, immune: ['knock', 'stun', 'fear', 'poison'],
    abils: [{ id: 'shieldwall', cd: 10, dur: 5, r: 170, taunt: 5, name: 'Raise the Gate' }, { id: 'arrowstorm', cd: 9, range: 340, aoe: 70, n: 3, delay: 0.6, gap: 0.8, mul: 1.5, name: 'Arrow Slits' }],
    desc: 'Somebody built a castle. The castle decided to leave.', adesc: 'Takes 50% less damage from shots. Cannot be knocked back, stunned, terrified or poisoned. Raise the Gate: taunts nearby enemies and takes 60% less damage for 5s. Arrow Slits: 3 waves of arrows on an area.' });
  summon('fenghuang', { name: 'Fenghuang', tier: 6, sum: 'support', cd: 1.3, range: 240, r: 18, flying: true, color: '#e85a8a', proj: { kind: 'holy', speed: 500 }, aura: { r: 180, hp: 0.15, acd: 0.15 },
    abils: [{ id: 'benediction', cd: 4, range: 280, heal: 0.3, name: 'Grace Feather' }, { id: 'rally', cd: 8, r: 200, name: 'Song of Harmony' }],
    desc: 'It comes only in times of peace. It came anyway.', adesc: 'Allies near it have +15% max health and 15% faster ability cooldowns. Grace Feather: heals the most hurt ally in range for 30% of their health and cleanses them. Song of Harmony: nearby allies shake off stuns, fear and slows.' });
  summon('sleipnir', { name: 'Sleipnir', tier: 6, sum: 'beast', cd: 0.9, r: 21, speed: 150, color: '#c8c8d0', immune: ['knock', 'slow', 'root'], aura: { r: 180, as: 0.2 },
    abil: { id: 'gale', cd: 6, n: 6, mul: 1.7, range: 280, name: 'Eight-Legged Gallop' },
    desc: 'Eight legs, and every one of them in a hurry.', adesc: 'Allies near it attack 20% faster. Cannot be knocked back, slowed or rooted. Eight-Legged Gallop: dashes through up to 6 enemies, 170% attack damage each.' });

  G.SUMMONS = Object.keys(T).filter(function (id) { return T[id].called; });

  // Every body is half as big again as when these numbers were written (G.BODY 2.25, it was 1.5). So what reaches for a
  // body grows with it: an area that catches foes, a sweep, a reach weapon, the room a charge needs. What covers the
  // squad's own posts grows as the posts did, by a third (a foe's, which covers foes, by half), and a shove by a quarter.
  // Ranges are measured on the field and stay. Applied once, as the data loads (js/data_enemies.js uses it too).
  const GROW = G.GROW = { foe: 1.5, post: 4 / 3, shove: 1.25 };
  const FOE_AREA = { fireball: ['aoe'], frost: ['aoe'], roots: ['aoe'], acid: ['aoe'], meteor: ['aoe'], firerain: ['aoe'], lobshot: ['aoe'], webshot: ['aoe'], dive: ['aoe'],
    slam: ['r'], nova: ['r'], scream: ['r'], vortex: ['r'], shieldwall: ['r'], bladedance: ['range'], breath: ['len'], beam: ['width'], chain: ['jump'], charge: ['min'],
    mire: ['aoe'], enfeeble: ['aoe'], barrage: ['aoe', 'spread'], spikes: ['width'], thunderclap: ['aoe'], arrowstorm: ['aoe'], gale: ['range'] };
  const OWN_AREA = { healpulse: ['r'], purify: ['r'], bulwark: ['r'], warsong: ['r'], warcry: ['r'], consecrate: ['r'], divine: ['r'], timewarp: ['r'], heal: ['range'], chainheal: ['range'], runeshield: ['range'],
    rally: ['r'], moonlight: ['r'], poultice: ['range'], benediction: ['range'] };
  const grow = function (o, k, f) { if (o && typeof o[k] === 'number') o[k] = Math.round(o[k] * f); };
  G.growGeom = function (d, foe) {
    const own = foe ? GROW.foe : GROW.post;
    for (const a of d.abils) {
      if (a.grown) continue;
      a.grown = true;
      for (const k of FOE_AREA[a.id] || []) grow(a, k, GROW.foe);
      for (const k of OWN_AREA[a.id] || []) grow(a, k, own);
      grow(a, 'knock', GROW.shove); grow(a, 'pull', GROW.shove);
    }
    if (d.onHit && !d.onHit.grown) { d.onHit.grown = true; grow(d.onHit, 'knock', GROW.shove); }
    if (d.nth && !d.nth.grown) { d.nth.grown = true; grow(d.nth, 'knock', GROW.shove); }
    if (d.aura && !d.aura.grown) { d.aura.grown = true; grow(d.aura, 'r', own); }
    if (d.proj && !d.proj.grown) { d.proj.grown = true; grow(d.proj, 'aoe', GROW.foe); grow(d.proj, 'splash', GROW.foe); grow(d.proj, 'knock', GROW.shove); }
    if (d.rebirth && !d.rebirth.grown) { d.rebirth.grown = true; grow(d.rebirth, 'r', GROW.foe); }
    const od = d.onDeath;
    if (od && !od.grown) { od.grown = true; if (od.explode) grow(od.explode, 'r', GROW.foe); if (od.buff) grow(od.buff, 'r', GROW.foe); }
    if (d.minRange) d.minRange = Math.round(d.minRange * 1.25);       // too close to shoot: a quarter farther, as the bodies grew
    if (d.cleave) d.cleave = Math.round(d.cleave * 2);                // a sweep reaches the neighbours of a body half as big again (and that body was already bigger)
    d.reach = d.reach ? Math.round(d.reach * GROW.foe) : 8;           // a spear strikes past a comrade half as wide again
  };
  for (const id in T) {
    const d = T[id];
    d.abils = d.abils || (d.abil ? [d.abil] : []);
    d.tags = d.tags || [];
    if (d.role === 'caster' && d.tags.indexOf('caster') < 0) d.tags.push('caster');
    if (d.r >= 18 && d.tags.indexOf('large') < 0) d.tags.push('large');
    d.r = Math.round(d.r * G.BODY * 10) / 10;                       // bodies are drawn and collide at this size
    if (d.r > 50 && !d.called) d.r = Math.round((50 + (d.r - 50) * 0.5) * 10) / 10;      // the very biggest grow less, so one fits a rank (121 across)
    d.wide = !!d.wide || d.r >= 50;                                                 // the giants stand across two posts
    G.growGeom(d, false);
    d.dtype = d.dtype || 'phys';
    d.range = d.range || 0;
    d.armor = d.armor || 0;
  }

  // who may march in a starting company (user, 2026-12-19; the Ratcatcher and War Badger added 2026-12-20, the Mountain Goat, Messenger Crow and
  // Ostrich, Fowler and Porcupine 2026-12-21), and nowhere else: none of them is ever for hire (user, 2026-12-21)
  G.STARTERS = ['militia', 'spearman', 'slinger', 'hound', 'torchbearer', 'ratcatcher', 'warbadger', 'goat', 'crow', 'ostrich', 'fowler', 'porcupine'];
  G.RECRUITABLE = Object.keys(T).filter(id => T[id].tier > 0 && !T[id].called && G.STARTERS.indexOf(id) < 0);

  G.NAMES = ['Aldric', 'Bryn', 'Cedric', 'Dara', 'Edda', 'Finn', 'Gwen', 'Hale', 'Isolde', 'Jory', 'Kara', 'Lorn', 'Mira', 'Ned', 'Osric', 'Perrin', 'Quill', 'Rhea', 'Soren', 'Tamsin',
    'Ulric', 'Vera', 'Wystan', 'Yara', 'Zane', 'Alys', 'Bram', 'Corin', 'Delia', 'Emeric', 'Freya', 'Garrick', 'Hilde', 'Ivo', 'Jessa', 'Kell', 'Lyra', 'Maddox', 'Nell', 'Orla',
    'Piers', 'Roslin', 'Sten', 'Thea', 'Udo', 'Wren', 'Anselm', 'Brisa', 'Cuth', 'Dunstan', 'Elric', 'Fenna', 'Godric', 'Hesper', 'Ingrid', 'Joss', 'Kip', 'Leofric', 'Maeve', 'Odo',
    'Rowan', 'Sibyl', 'Tobin', 'Una', 'Viggo', 'Willa', 'Asher', 'Beck', 'Cass', 'Dov', 'Esme', 'Flint', 'Greta', 'Hob', 'Ilsa', 'Jarl', 'Katla', 'Lief', 'Morwen', 'Nyle'];
})(typeof window !== 'undefined' ? window : globalThis);
