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
  cons('draught', { name: 'Healing Draught', use: 'battle', price: 30, w: 10, tag: 'Heal', desc: 'Every soldier recovers 30% of their health at once.' });
  cons('warhorn', { name: 'War Horn', use: 'battle', price: 40, w: 8, tag: 'Damage', dur: 12, boon: { dmg: 0.35 }, desc: '+35% damage for 12s.' });
  cons('ironbark', { name: 'Ironbark Tonic', use: 'battle', price: 40, w: 8, tag: 'Armor', dur: 10, boon: { taken: 0.6, firm: true }, desc: '-40% damage taken and no knockback for 10s.' });
  cons('quickoil', { name: 'Quickening Oil', use: 'battle', price: 40, w: 7, tag: 'Speed', dur: 10, boon: { as: 0.4, speed: 0.25 }, desc: '+40% attack speed and +25% movement for 10s.' });
  cons('aegis', { name: 'Aegis Scroll', use: 'battle', price: 45, w: 6, tag: 'Shield', desc: 'Every soldier gains a shield worth 30% of their health for 10s.' });
  cons('bloodwine', { name: 'Blood Wine', use: 'battle', price: 40, w: 6, tag: 'Leech', dur: 12, boon: { ls: 0.25 }, desc: 'Attacks heal for 25% of the damage they deal, for 12s.' });
  cons('berserk', { name: 'Berserker Brew', use: 'battle', price: 35, w: 5, tag: 'Risk', dur: 10, boon: { dmg: 0.6, taken: 1.25 }, desc: '+60% damage, but +25% damage taken, for 10s.' });
  cons('smoke', { name: 'Smoke Bomb', use: 'battle', price: 35, w: 6, tag: 'Evade', dur: 8, boon: { dodge: 0.45 }, desc: 'Your soldiers dodge 45% of attacks for 8s.' });
  cons('ash', { name: 'Phoenix Ash', use: 'battle', price: 60, w: 3, tag: 'Save', dur: 12, boon: { ward: true }, desc: 'For 12s, a soldier who would be struck down is restored to 35% health instead (once each).' });
  cons('banner', { name: 'Rally Banner', use: 'battle', price: 35, w: 6, tag: 'Cleanse', dur: 6, boon: { as: 0.2 }, desc: 'Stuns, fear, charm, slows, burns and poison are shaken off. +20% attack speed for 6s.' });
  cons('salts', { name: 'Smelling Salts', use: 'battle', price: 45, w: 6, tag: 'Revive', desc: 'Soldiers struck down in this fight get back up at once, with 40% health and no new injury.' });
  cons('hounds', { name: 'Hunting Horn', use: 'battle', price: 50, w: 5, tag: 'Summon', desc: 'Four war hounds answer the call and fight beside you for 25s.' });
  cons('fireflask', { name: 'Fire Flasks', use: 'battle', price: 45, w: 7, tag: 'Area', desc: 'Every enemy on the field loses 12% of its health (lords 4%) and is set burning.' });
  cons('frostbomb', { name: 'Frost Bomb', use: 'battle', price: 40, w: 6, tag: 'Area', desc: 'Every enemy on the field is frozen for 1.2s, then slowed 50% for 7s.' });
  cons('thunder', { name: 'Thunder Rune', use: 'battle', price: 50, w: 5, tag: 'Area', desc: 'Every enemy on the field is stunned for 3s (champions and lords for less).' });
  cons('nets', { name: 'Weighted Nets', use: 'battle', price: 35, w: 5, tag: 'Area', desc: 'Every enemy on the field that walks is rooted for 4s.' });
  cons('holywater', { name: 'Holy Water', use: 'battle', price: 40, w: 4, tag: 'Area', desc: 'The undead and demons on the field lose 28% of their health (lords 8%) and are stunned for 2s.' });
  cons('bandage', { name: 'Bandages', use: 'camp', price: 26, w: 10, tag: 'Mend', desc: 'Fully mends the scars of your most scarred soldier.' });
  cons('kit', { name: 'Surgeon\'s Kit', use: 'camp', price: 60, w: 5, tag: 'Mend', desc: 'Mends 40% of every soldier\'s scars.' });
  cons('elixir', { name: 'Elixir of Purity', use: 'camp', price: 38, w: 7, tag: 'Cure', desc: 'Lifts one affliction from every soldier.' });
  cons('whetstone', { name: 'Whetstones', use: 'camp', price: 40, w: 6, tag: 'Stage', stage: { dmg: 0.15 }, desc: '+15% damage until the next stop.' });
  cons('rivets', { name: 'Armor Rivets', use: 'camp', price: 40, w: 6, tag: 'Stage', stage: { armor: 15 }, desc: '+15 armor until the next stop.' });
  cons('rations', { name: 'Hearty Rations', use: 'camp', price: 35, w: 6, tag: 'Stage', stage: { regen: 0.012 }, desc: 'Soldiers regenerate 1.2% health per second in battle until the next stop.' });
  cons('salve', { name: 'Stoneskin Salve', use: 'camp', price: 40, w: 5, tag: 'Stage', stage: { scar: -0.5 }, desc: 'Soldiers scar 50% slower until the next stop.' });
  cons('contract', { name: 'Sellsword\'s Contract', use: 'camp', price: 55, w: 3, tag: 'Hire', desc: 'A seasoned sellsword marches and fights with you until the next stop.' });
  cons('bounty', { name: 'Bounty Notice', use: 'camp', price: 30, w: 4, tag: 'Risk', march: true, desc: 'On the march only: a champion and their warband come for you on this stage - carrying a purse of gold and worth 2 extra renown.' });
  // what an item is for - this is what its colour in the satchel and in shops says
  G.CONS_CATS = {
    off: { name: 'Offensive', col: '#e8744a' }, def: { name: 'Defensive', col: '#5aa8e8' },
    sum: { name: 'Summons', col: '#b98cf0' }, other: { name: 'Other', col: '#d8c070' },
  };
  G.CAT_ORDER = ['off', 'def', 'sum', 'other'];
  const CAT = {
    off: ['warhorn', 'quickoil', 'berserk', 'fireflask', 'frostbomb', 'thunder', 'nets', 'holywater', 'whetstone'],
    def: ['draught', 'ironbark', 'aegis', 'bloodwine', 'smoke', 'ash', 'banner', 'salts', 'bandage', 'kit', 'elixir', 'rivets', 'rations', 'salve'],
    sum: ['hounds', 'contract'], other: ['bounty'],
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
  relic('tower_shields', { name: 'Pavise Wall', desc: 'Units in the front rank gain +20 armor.', mod: { armor: 20 }, cond: 'front' });
  relic('field_surgeon', { name: 'Field Surgeon', desc: 'After every stage, all units mend 10% of their scars.', g: { legMend: 0.1 } });
  relic('royal_charter', { name: 'Royal Charter', desc: '+2 squad capacity.', g: { cap: 2 } });
  relic('kings_colours', { name: 'The King\'s Colours', desc: '+2 squad capacity. Recruits cost 10% more.', g: { cap: 2, recruitCost: 0.1 } });
  relic('muster_roll', { name: 'Old Muster Roll', desc: '+1 squad capacity. +5% gold from all sources.', g: { cap: 1, gold: 0.05 } });
  relic('tax_ledger', { name: 'Tax Ledger', desc: '+25% gold from all sources.', g: { gold: 0.25 } });
  relic('banner_valor', { name: 'Banner of Valor', desc: 'Items with a timed effect last 40% longer.', g: { boonDur: 0.4 } });
  relic('vampiric_chalice', { name: 'Crimson Chalice', desc: 'Units heal 8% of their health when they kill.', g: { killHeal: 0.08 } });
  relic('thorned_banner', { name: 'Thorned Banner', desc: 'Melee attackers take 15% of their damage back.', mod: { thorns: 0.15 } });
  relic('sands_haste', { name: 'Sands of Haste', desc: 'Abilities recharge 15% faster.', mod: { acd: -0.15 } });
  relic('phoenix_ember', { name: 'Phoenix Ember', desc: 'The first unit to fall on each stage is restored at 40% health instead.', g: { phoenix: 1 } });
  relic('giants_belt', { name: 'Giant\'s Belt', desc: 'All units gain +15% max health.', mod: { hp: 0.15 } });
  relic('holy_symbol', { name: 'Holy Symbol', desc: 'Healing is 30% stronger. +25% damage to undead and demons.', mod: { heal: 0.3 }, g: { holy: 0.25 } });
  relic('stormglass', { name: 'Stormglass Rod', desc: '+20% ability power.', mod: { ap: 0.2 } });
  relic('lucky_clover', { name: 'Four-Leaf Clover', desc: '+8% critical chance.', mod: { crit: 0.08 } });
  relic('merc_contract', { name: 'Mercenary Contract', desc: 'Recruits cost 20% less.', g: { recruitCost: -0.2 } });
  relic('vanguard_boots', { name: 'Vanguard Boots', desc: 'March 15% faster. Units move 8% faster.', mod: { speed: 0.08 }, g: { march: 0.15 } });
  relic('oil_flasks', { name: 'Pitch Arrows', desc: 'Marksmen set their targets ablaze.', onHit: { burn: [4, 3] }, cond: 'ranged' });
  relic('frost_rune', { name: 'Frost Rune', desc: 'Melee attacks slow enemies by 20%.', onHit: { slow: [0.2, 1.5] }, cond: 'melee' });
  relic('grave_bell', { name: 'Grave Bell', desc: '20% of slain enemies rise as thralls for the rest of the battle (max 6).', g: { graveBell: 0.2 } });
  relic('brazen_horn', { name: 'Brazen Bull', desc: 'Your knockbacks are 50% stronger; your units are shoved 30% less.', mod: { knock: 0.5 }, g: { knockRes: 0.3 } });
  relic('caltrops', { name: 'Caltrops', desc: 'Enemy charges deal 40% less damage and the charger takes 30 damage.', g: { caltrops: 1 } });
  relic('martyr', { name: 'Martyr\'s Reliquary', desc: 'When a unit falls, the rest heal 15% and deal +20% damage for 6s.', g: { martyr: 1 } });
  relic('satchel', { name: 'Warding Salts', desc: 'Every battle begins with a shield worth 12% health on each unit.', g: { startShield: 0.12 } });
  relic('monocle', { name: 'Sharpshooter\'s Monocle', desc: 'Marksmen and casters gain +15% range.', mod: { range: 0.15 }, cond: 'ranged' });
  relic('ironclad_wagon', { name: 'Ironclad Wagon', desc: 'Units scar 30% slower.', mod: { scar: -0.3 } });
  relic('trophy_rack', { name: 'Trophy Rack', desc: '+4% damage for every boss slain.', g: { trophy: 0.04 } });
  relic('mercy_bell', { name: 'Bell of Mercy', desc: 'Healers charge 40% less. Resting mends 20% more.', g: { healCost: -0.4, restBonus: 0.2 } });
  relic('blackpowder', { name: 'Blackpowder Keg', desc: 'Explosions and area abilities are 15% larger.', mod: { aoe: 0.15 } });
  relic('kings_coin', { name: 'King\'s Stipend', desc: 'Gain 15 gold at every stop.', g: { stipend: 15 } });
  relic('second_standard', { name: 'Second Standard', desc: '+1 squad capacity. All units gain +5% max health.', mod: { hp: 0.05 }, g: { cap: 1 } });
  relic('beast_totem', { name: 'Totem of the Pack', desc: 'Summoned creatures have +40% health and damage.', mod: { hp: 0.4, dmg: 0.4 }, cond: 'summon' });
  relic('pilgrim_staff', { name: 'Pilgrim\'s Staff', desc: 'Units regenerate 0.6% health per second in battle.', mod: { regen: 0.006 } });
  relic('bounty_board', { name: 'Bounty Board', desc: 'Champions and lords drop double gold.', g: { bounty: 1 } });
  relic('iron_rations', { name: 'Iron Rations', desc: 'Units recover between battles twice as fast.', g: { regenMul: 1.0 } });
  relic('steel_nerves', { name: 'Litany of Courage', desc: 'Fear, charm and stun last 50% shorter on your units.', g: { tenacity: 0.5 } });
  // relics of the satchel
  relic('horn_thunder', { name: 'Horn of Thunder', desc: 'Whenever you use an item, every enemy on the field is stunned for 0.8s.', g: { itemStun: 0.8 } });
  relic('aegis_standard', { name: 'Aegis Standard', desc: 'Whenever you use an item, every soldier gains a shield worth 10% health.', g: { itemShield: 0.1 } });
  relic('drill_whistle', { name: 'Deep Pockets', desc: '+4 satchel space. Shops charge 20% less for items and supplies.', g: { bag: 4, consCost: -0.2 } });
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
  relic('pact_meek', { name: 'Pact of the Meek', kind: 'pact', desc: 'Burden (3 stages): you cannot recruit. Then: +3 squad capacity forever.', timer: 3 });
  relic('pact_hunted', { name: 'Pact of the Hunted', kind: 'pact', desc: 'Burden (4 stages): an extra champion hunts you every stage. Then: choose a relic.', timer: 4 });
  relic('pact_hunger', { name: 'Pact of Hunger', kind: 'pact', desc: 'Lose all your gold now. +40% gold from all sources forever.', timer: 0, g: { gold: 0.4 } });
  relic('pact_silence', { name: 'Pact of Empty Hands', kind: 'pact', desc: 'Burden (4 stages): you cannot use items. Then: +5 satchel space, and timed items last 30% longer.', timer: 4 });

  G.RELIC_POOL = Object.keys(R).filter(id => R[id].kind === 'boon');
  G.CURSED_POOL = Object.keys(R).filter(id => R[id].kind === 'cursed');
  G.INVEST_POOL = Object.keys(R).filter(id => R[id].kind === 'invest');
  G.PACT_POOL = Object.keys(R).filter(id => R[id].kind === 'pact');

  // live modifiers of timed relics (pacts / growing investments). inst = {id, c: legs held}
  G.relicLive = function (inst) {
    const d = R[inst.id], c = inst.c || 0;
    switch (inst.id) {
      case 'world_seed': return { mod: { hp: Math.min(0.5, -0.1 + 0.025 * c) } };
      case 'grimoire': return { mod: { ap: Math.min(0.6, -0.15 + 0.03 * c) } };
      case 'pact_iron': return { mod: { dmg: c >= d.timer ? 0.18 : -0.2 } };
      case 'pact_flesh': return { mod: { hp: c >= d.timer ? 0.22 : -0.2 } };
      case 'pact_meek': return { g: c >= d.timer ? { cap: 3 } : { noRecruit: 1 } };
      case 'pact_hunted': return { g: c >= d.timer ? {} : { beacon: 1 } };
      case 'pact_silence': return { g: c >= d.timer ? { bag: 5, boonDur: 0.3 } : { noItems: 1 } };
      default: return d;
    }
  };

})(typeof window !== 'undefined' ? window : globalThis);
