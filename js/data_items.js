// NO ROAD BACK - battle items, camp supplies, relics, pacts and afflictions
(function (root) {
  'use strict';
  const G = root.G || (root.G = {});

  // ---- lasting afflictions (until treated) ----
  G.AFFLICTIONS = {
    arm: { name: 'Maimed Arm', desc: '-20% damage', mod: { dmg: -0.2 } },
    limp: { name: 'Limp', desc: '-30% movement speed', mod: { speed: -0.3 } },
    cursed: { name: 'Cursed', desc: 'Takes +20% damage', taken: 1.2 },
    venom: { name: 'Envenomed', desc: '-20% attack speed', mod: { as: -0.2 } },
    drained: { name: 'Soul-Drained', desc: '-15% max health', mod: { hp: -0.15 } },
    seared: { name: 'Seared', desc: 'Does not recover health between battles', noRegen: true },
    frostbite: { name: 'Frostbite', desc: '-25% move speed, -10% attack speed', mod: { speed: -0.25, as: -0.1 } },
    hexed: { name: 'Hexed', desc: 'Abilities recharge 50% slower', mod: { acd: 0.5 } },
    shaken: { name: 'Shaken', desc: '-10% damage, takes +10% damage', mod: { dmg: -0.1 }, taken: 1.1 },
  };
  G.INJURIES = ['arm', 'limp', 'shaken'];   // possible results of a near-death blow

  // ---- the satchel: things the squad carries and uses up ----
  // Every item can be used at any time on the march, in a fight or out of one. They act on the whole squad (or the
  // whole enemy) at once - there is nothing to aim and nobody to pick. 'use' only says which shop shelf stocks it.
  // boon:  a squad-wide effect that lasts dur seconds.   stage: a squad-wide bonus that lasts until the next stop.
  // w: how often it turns up as loot / in shops.   Everything else an item does is in Game.useItem (poi.js).
  const C = G.CONSUMABLES = {};
  function cons(id, o) { o.id = id; C[id] = o; }
  cons('draught', { name: 'Healing Scroll', use: 'battle', price: 30, w: 10, tag: 'Heal', desc: 'Every soldier recovers 30% of their health at once.' });
  cons('sip', { name: 'Healing Draught', use: 'battle', price: 14, w: 10, tag: 'Heal', target: true, desc: 'One soldier recovers 30% of their health at once: the one you drop it on, or else your most wounded.' });
  cons('warhorn', { name: 'War Horn', use: 'battle', price: 40, w: 8, tag: 'Damage', dur: 12, boon: { dmg: 0.35 }, desc: '+35% damage for 12s.' });
  cons('ironbark', { name: 'Mending Tonic', use: 'battle', price: 40, w: 8, tag: 'Regen', dur: 10, boon: { regen: 0.04 }, desc: 'Every soldier regenerates 4% of their health per second for 10s.' });
  cons('quickoil', { name: 'Quickening Oil', use: 'battle', price: 40, w: 7, tag: 'Speed', dur: 10, boon: { as: 0.4, speed: 0.25 }, desc: '+40% attack speed and +25% movement for 10s.' });
  cons('aegis', { name: 'Aegis Scroll', use: 'battle', price: 45, w: 6, tag: 'Guard', dur: 6, boon: { taken: 0.5 }, desc: '-50% damage taken for 6s.' });
  cons('bloodwine', { name: 'Blood Wine', use: 'battle', price: 40, w: 6, tag: 'Leech', dur: 12, boon: { ls: 0.25 }, desc: 'Attacks heal for 25% of the damage they deal, for 12s.' });
  cons('berserk', { name: 'Berserker Brew', use: 'battle', price: 35, w: 5, tag: 'Risk', dur: 10, boon: { dmg: 0.6, taken: 1.25 }, desc: '+60% damage, but +25% damage taken, for 10s.' });
  cons('smoke', { name: 'Smoke Bomb', use: 'battle', price: 35, w: 6, tag: 'Evade', dur: 8, boon: { dodge: 0.45 }, desc: 'Your soldiers dodge 45% of attacks for 8s.' });
  cons('salts', { name: 'Smelling Salts', use: 'battle', price: 45, w: 6, tag: 'Revive', desc: 'Soldiers struck down in this fight get back up at once, with 40% health and no new injury.' });
  cons('fireflask', { name: 'Fire Flasks', use: 'battle', price: 40, w: 7, tag: 'Burn', dur: 12, boon: { burn: 0.25 }, desc: 'For 12s your soldiers fight with burning weapons: every hit sets the enemy alight for 4s, burning for 25% of that hit each second.' });
  cons('frostbomb', { name: 'Frost Bomb', use: 'battle', price: 40, w: 6, tag: 'Chill', dur: 12, boon: { chill: 0.4 }, desc: 'For 12s your soldiers fight with rimed weapons: every hit slows the enemy by 40% for 2.5s (champions and lords by half).' });
  cons('thunder', { name: 'Thunder Rune', use: 'battle', price: 50, w: 5, tag: 'Area', desc: 'Every enemy on the field is stunned for 3s (champions and lords for less).' });
  cons('holywater', { name: 'Holy Water', use: 'battle', price: 40, w: 4, tag: 'Area', desc: 'The undead and demons on the field lose 28% of their health (lords 8%) and are stunned for 2s.' });
  cons('bandage', { name: 'Bandages', use: 'camp', price: 26, w: 10, tag: 'Mend', target: true, desc: 'Fully mends the scars of one soldier: the one you drop it on, or else your most scarred.' });
  cons('kit', { name: 'Surgeon\'s Kit', use: 'camp', price: 60, w: 5, tag: 'Mend', desc: 'Mends 40% of every soldier\'s scars.' });
  cons('elixir', { name: 'Elixir of Purity', use: 'camp', price: 38, w: 7, tag: 'Cure', desc: 'Lifts one affliction from every soldier.' });
  cons('whetstone', { name: 'Whetstones', use: 'camp', price: 40, w: 6, tag: 'Stage', stage: { dmg: 0.15 }, desc: '+15% damage until the next stop.' });
  cons('rivets', { name: 'Armor Rivets', use: 'camp', price: 40, w: 6, tag: 'Stage', stage: { armor: 15 }, desc: '+15 armor until the next stop.' });
  cons('rations', { name: 'Hearty Rations', use: 'camp', price: 35, w: 6, tag: 'Stage', stage: { regen: 0.012 }, desc: 'Soldiers regenerate 1.2% health per second in battle until the next stop.' });
  cons('swiftroot', { name: 'Swiftroot', use: 'camp', price: 40, w: 6, tag: 'Stage', stage: { as: 0.15 }, desc: '+15% attack speed until the next stop.' });
  // the same, said as briefly as it can be (for the little cards at a stop)
  const FX = { draught: '♥ +30% health, at once', sip: '♥ +30% health, one soldier', warhorn: '⚔ +35% damage · 12s', ironbark: '♥ +4% health a second · 10s', quickoil: '⚡ +40% attack speed, +25% pace · 10s',
    aegis: '⛨ -50% damage taken · 6s', bloodwine: '♥ hits heal 25% · 12s', berserk: '⚔ +60% damage, +25% taken · 10s', smoke: '⛨ dodge 45% · 8s',
    salts: 'The fallen rise at 40% ♥', fireflask: '⚔ hits burn 25% a second · 12s',
    frostbomb: '❄ hits slow 40% · 12s', thunder: '⚡ stuns every enemy 3s', holywater: 'Undead and demons -28% ♥, stunned 2s', bandage: '✚ mends one soldier\'s scars',
    kit: '✚ mends 40% of all scars', elixir: '✚ lifts 1 affliction each', whetstone: '⚔ +15% damage · this road', rivets: '⛨ +15 armor · this road',
    rations: '♥ +1.2% a second in battle · this road', swiftroot: '⚡ +15% attack speed · this road' };
  for (const id in C) C[id].fx = FX[id] || C[id].desc;
  // what an item is for - this is what its colour in the backpack and in shops says
  G.CONS_CATS = {
    off: { name: 'Offensive', col: '#e8744a' }, def: { name: 'Defensive', col: '#5aa8e8' },
    sum: { name: 'Summons', col: '#b98cf0' }, other: { name: 'Other', col: '#d8c070' },
  };
  G.CAT_ORDER = ['off', 'def', 'sum', 'other'];
  const CAT = {
    off: ['warhorn', 'quickoil', 'berserk', 'fireflask', 'frostbomb', 'thunder', 'holywater', 'whetstone', 'swiftroot'],
    def: ['draught', 'sip', 'ironbark', 'aegis', 'bloodwine', 'smoke', 'salts', 'bandage', 'kit', 'elixir', 'rivets', 'rations'],
    sum: [], other: [],
  };
  for (const k in CAT) for (const id of CAT[k]) C[id].cat = k;
  G.CONS_IDS = Object.keys(C);
  for (const id of G.CONS_IDS) if (!C[id].cat) throw new Error('item without a category: ' + id);
  G.CONS_BATTLE = G.CONS_IDS.filter(function (id) { return C[id].use === 'battle'; });
  G.CONS_CAMP = G.CONS_IDS.filter(function (id) { return C[id].use === 'camp'; });

  // ---- relics: squad-wide. kind: boon | order | cursed | invest ----
  const R = G.RELICS = {};
  function relic(id, o) { o.id = id; o.kind = o.kind || 'boon'; R[id] = o; }
  relic('war_drum', { name: 'War Drum', desc: 'All units attack 10% faster.', mod: { as: 0.1 } });
  relic('whetstone_rack', { name: 'Whetstone Rack', desc: 'Melee units deal +12% damage.', mod: { dmg: 0.12 }, cond: 'melee' });
  relic('fletchers_kit', { name: 'Fletcher\'s Kit', desc: 'Marksmen and siege deal +15% damage.', mod: { dmg: 0.15 }, cond: 'ranged' });
  relic('tower_shields', { name: 'Headsman\'s Axe', desc: 'Soldiers deal +30% damage to enemies below 35% health.', mod: { exec: 0.3 } });
  relic('field_surgeon', { name: 'Ogre-Tooth Charm', desc: 'Soldiers deal +25% damage to large enemies.', mod: { vsLarge: 0.25 } });
  relic('royal_charter', { name: 'Royal Charter', desc: '+2 squad capacity.', g: { cap: 2 } });
  relic('kings_colours', { name: 'The King\'s Colours', desc: '+2 squad capacity. Recruits cost 10% more.', g: { cap: 2, recruitCost: 0.1 } });
  relic('muster_roll', { name: 'Old Muster Roll', desc: '+1 squad capacity. +5% gold from all sources.', g: { cap: 1, gold: 0.05 } });
  relic('tax_ledger', { name: 'Tax Ledger', desc: '+25% gold from all sources.', g: { gold: 0.25 } });
  relic('banner_valor', { name: 'Sanguine Edge', desc: 'Melee soldiers heal for 8% of the damage they deal.', mod: { ls: 0.08 }, cond: 'melee' });
  relic('vampiric_chalice', { name: 'Bloodlust Charm', desc: 'A soldier who kills attacks 25% faster for 4s.', g: { killHaste: 0.25 } });
  relic('thorned_banner', { name: 'Thorned Banner', desc: 'Melee attackers take 15% of their damage back.', mod: { thorns: 0.15 } });
  relic('sands_haste', { name: 'Sands of Haste', desc: 'Abilities recharge 15% faster.', mod: { acd: -0.15 } });
  relic('phoenix_ember', { name: 'Assassin\'s Whetstone', desc: 'Critical hits deal 2.5 times damage instead of double.', g: { critDmg: 0.5 } });
  relic('giants_belt', { name: 'Giant\'s Belt', desc: 'All units gain +15% max health.', mod: { hp: 0.15 } });
  relic('holy_symbol', { name: 'Holy Symbol', desc: 'Healing is 30% stronger. +25% damage to undead and demons.', mod: { heal: 0.3 }, g: { holy: 0.25 } });
  relic('stormglass', { name: 'Stormglass Rod', desc: '+20% ability power.', mod: { ap: 0.2 } });
  relic('lucky_clover', { name: 'Four-Leaf Clover', desc: '+8% critical chance.', mod: { crit: 0.08 } });
  relic('merc_contract', { name: 'Mercenary Contract', desc: 'Recruits cost 20% less.', g: { recruitCost: -0.2 } });
  relic('vanguard_boots', { name: 'Veterans\' Roll', desc: 'Every soldier gains +1.5% damage and max health for each stage they have marched with you (max +24%).', g: { veteran: 0.015 } });
  relic('oil_flasks', { name: 'Pitch Arrows', desc: 'Marksmen set their targets ablaze.', onHit: { burn: [4, 3] }, cond: 'ranged' });
  relic('frost_rune', { name: 'Frost Rune', desc: 'Melee attacks slow enemies by 20%.', onHit: { slow: [0.2, 1.5] }, cond: 'melee' });
  relic('grave_bell', { name: 'Bodkin Points', desc: 'Your soldiers\' attacks ignore 30% of enemy armor.', g: { pierce: 0.3 } });
  relic('brazen_horn', { name: 'Brazen Bull', desc: 'Your knockbacks are 50% stronger; your units are shoved 30% less.', mod: { knock: 0.5 }, g: { knockRes: 0.3 } });
  relic('caltrops', { name: 'Kingsblood Chalice', desc: 'Soldiers heal for 15% of the damage they deal to champions and lords.', g: { lordLs: 0.15 } });
  relic('martyr', { name: 'Martyr\'s Reliquary', desc: 'When a unit falls, the rest heal 15% and deal +20% damage for 6s.', g: { martyr: 1 } });
  relic('satchel', { name: 'Jackal\'s Grin', desc: 'Soldiers deal +20% damage to enemies that are stunned, rooted, slowed or terrified.', g: { preyDmg: 0.2 } });
  relic('monocle', { name: 'Marking Dye', desc: 'Marksmen mark their targets: they take 12% more damage for 3s.', onHit: { vuln: [1.12, 3] }, cond: 'ranged' });
  relic('ironclad_wagon', { name: 'Last Stand Standard', desc: 'When half your soldiers have been struck down in a battle, the rest attack 25% faster and heal for 15% of the damage they deal until it ends.', g: { lastStand: 1 } });
  relic('trophy_rack', { name: 'Trophy Rack', desc: '+4% damage for every boss slain.', g: { trophy: 0.04 } });
  relic('mercy_bell', { name: 'Chronicle of the March', desc: 'Nothing now. Soldiers attack 1.5% faster for every stage you carry it (to +27%).', grows: 1 });
  relic('blackpowder', { name: 'Alchemist\'s Bellows', desc: 'Burn and poison dealt by your soldiers are 40% stronger.', g: { dotAmp: 0.4 } });
  relic('kings_coin', { name: 'Kingslayer\'s Brand', desc: 'Soldiers deal +20% damage to champions and lords.', g: { lordDmg: 0.2 } });
  relic('second_standard', { name: 'Second Standard', desc: '+1 squad capacity. All units gain +5% max health.', mod: { hp: 0.05 }, g: { cap: 1 } });
  relic('beast_totem', { name: 'Totem of the Pack', desc: 'Summoned creatures have +40% health and damage.', mod: { hp: 0.4, dmg: 0.4 }, cond: 'summon' });
  relic('pilgrim_staff', { name: 'Pilgrim\'s Staff', desc: 'Units regenerate 0.6% health per second in battle.', mod: { regen: 0.006 } });
  relic('bounty_board', { name: 'Bounty Board', desc: 'Champions and lords drop double gold.', g: { bounty: 1 } });
  relic('iron_rations', { name: 'Whetted by War', desc: 'Nothing now. Soldiers gain +2% damage for every stage you carry it (to +30%).', grows: 1 });
  relic('steel_nerves', { name: 'Mixed Arms Manual', desc: 'Soldiers deal +2% damage for every different kind of soldier under the banner (max +24%).', g: { mixed: 0.02 } });
  // relics of desperate hours, and of the satchel
  relic('horn_thunder', { name: 'Grudge-Keeper\'s Tally', desc: 'Scarred soldiers hit harder: +3% damage for every 4% of health lost to scars.', g: { grudge: 0.75 } });
  relic('aegis_standard', { name: 'Cornered Wolf Pelt', desc: 'Soldiers below half health deal +20% damage.', g: { cornered: 0.2 } });
  relic('drill_whistle', { name: 'Deep Pockets', desc: '+4 backpack cells. Shops charge 20% less for items and supplies.', g: { bag: 4, consCost: -0.2 } });
  // cursed: power with a price
  relic('golden_idol', { name: 'Golden Idol', kind: 'cursed', desc: '+60% gold from all sources. Enemies have +15% health.', g: { gold: 0.6, enemyHp: 0.15 } });
  relic('blood_pact', { name: 'Blood Oath', kind: 'cursed', desc: 'All units deal +25% damage but scar twice as fast.', mod: { dmg: 0.25, scar: 1.0 } });
  relic('glass_sigil', { name: 'Glass Sigil', kind: 'cursed', desc: 'All units deal +40% damage but have -25% max health.', mod: { dmg: 0.4, hp: -0.25 } });
  relic('reckless_banner', { name: 'Reckless Banner', kind: 'cursed', desc: '+25% attack speed, -15 armor.', mod: { as: 0.25, armor: -15 } });
  relic('hungry_crown', { name: 'The Hungry Crown', kind: 'cursed', desc: '+3 squad capacity. Recruits cost 30% more.', g: { cap: 3, recruitCost: 0.3 } });
  relic('beacon', { name: 'Doom Beacon', kind: 'cursed', desc: 'Every stage has an extra champion - and every champion slain is worth double renown.', g: { beacon: 1 } });
  // investments: weak now, strong later
  relic('dragon_egg', { name: 'Dragon Egg', kind: 'invest', desc: 'Warm, heavy, useless. Hatches into a Dragon after 8 stages.', timer: 8 });
  relic('world_seed', { name: 'Seed of the World Tree', kind: 'invest', desc: '-10% max health now. Grows +2.5% max health every stage (to +50%).', timer: 0 });
  relic('dwarven_vault', { name: 'Dwarven Vault', kind: 'invest', desc: 'At every stop, earn 10% interest on your gold (max 40).', g: { interest: 0.1 } });
  relic('grimoire', { name: 'Grimoire of Slow Mastery', kind: 'invest', desc: '-15% ability power now. Grows +3% every stage (to +60%).', timer: 0 });
  relic('war_college', { name: 'War College Charter', kind: 'invest', desc: 'Recruits join with tempered arms (+10% damage, +10% max health, +6 armor) but cost 15% more.', g: { recruitForge: 1, recruitCost: 0.15 } });
  // pacts (from the Altar of Pacts): a burden for some legs, then a permanent boon
  relic('pact_iron', { name: 'Pact of Iron', kind: 'pact', desc: 'Burden (4 stages): -20% damage. Then: +18% damage forever.', timer: 4 });
  relic('pact_flesh', { name: 'Pact of Flesh', kind: 'pact', desc: 'Burden (4 stages): -20% max health. Then: +22% max health forever.', timer: 4 });
  relic('pact_meek', { name: 'Pact of the Meek', kind: 'pact', desc: 'Burden (3 stages): -10% max health and -10% damage. Then: +3 squad capacity forever.', timer: 3 });
  relic('pact_hunted', { name: 'Pact of Chains', kind: 'pact', desc: 'Burden (4 stages): -20% attack speed. Then: choose a relic.', timer: 4 });
  relic('pact_hunger', { name: 'Pact of Hunger', kind: 'pact', desc: 'Burden (4 stages): -50% gold from all sources. Then: +40% gold from all sources forever.', timer: 4 });
  relic('pact_silence', { name: 'Pact of Rust', kind: 'pact', desc: 'Burden (4 stages): -20 armor. Then: +5 backpack cells, and shops charge 15% less for items and supplies.', timer: 4 });

  G.RELIC_POOL = Object.keys(R).filter(id => R[id].kind === 'boon');
  G.CURSED_POOL = Object.keys(R).filter(id => R[id].kind === 'cursed');
  G.INVEST_POOL = Object.keys(R).filter(id => R[id].kind === 'invest');
  G.PACT_POOL = Object.keys(R).filter(id => R[id].kind === 'pact');

  // live modifiers of timed relics (pacts / growing investments). inst = {id, c: legs held}
  G.relicLive = function (inst) {
    const d = R[inst.id], c = inst.c || 0;
    switch (inst.id) {
      case 'iron_rations': return { mod: { dmg: Math.min(0.3, 0.02 * c) }, now: '+' + Math.round(Math.min(0.3, 0.02 * c) * 100) + '% damage' };
      case 'mercy_bell': return { mod: { as: Math.min(0.27, 0.015 * c) }, now: '+' + (Math.min(0.27, 0.015 * c) * 100).toFixed(1).replace('.0', '') + '% attack speed' };
      case 'world_seed': return { mod: { hp: Math.min(0.5, -0.1 + 0.025 * c) } };
      case 'grimoire': return { mod: { ap: Math.min(0.6, -0.15 + 0.03 * c) } };
      case 'pact_iron': return { mod: { dmg: c >= d.timer ? 0.18 : -0.2 } };
      case 'pact_flesh': return { mod: { hp: c >= d.timer ? 0.22 : -0.2 } };
      case 'pact_meek': return c >= d.timer ? { g: { cap: 3 } } : { mod: { hp: -0.1, dmg: -0.1 } };
      case 'pact_hunted': return { mod: c >= d.timer ? {} : { as: -0.2 } };
      case 'pact_hunger': return { g: { gold: c >= d.timer ? 0.4 : -0.5 } };
      case 'pact_silence': return c >= d.timer ? { g: { bag: 5, consCost: -0.15 } } : { mod: { armor: -20 } };
      default: return d;
    }
  };

})(typeof window !== 'undefined' ? window : globalThis);
