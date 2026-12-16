// NO ROAD BACK - battle items, camp supplies, relics, pacts and afflictions
(function (root) {
  'use strict';
  const G = root.G || (root.G = {});

  // ---- lasting afflictions (until treated) ----
  G.AFFLICTIONS = {
    arm: { name: 'Maimed Arm', desc: '-20% attack damage', mod: { dmg: -0.2 } },
    limp: { name: 'Limp', desc: '-30% movement speed', mod: { speed: -0.3 } },
    cursed: { name: 'Cursed', desc: 'Takes +20% damage', taken: 1.2 },
    venom: { name: 'Envenomed', desc: '-20% attack speed', mod: { as: -0.2 } },
    drained: { name: 'Soul-Drained', desc: '-15% max health', mod: { hp: -0.15 } },
    seared: { name: 'Seared', desc: 'Does not recover health between battles', noRegen: true },
    frostbite: { name: 'Frostbite', desc: '-25% move speed, -10% attack speed', mod: { speed: -0.25, as: -0.1 } },
    hexed: { name: 'Hexed', desc: '+50% ability cooldowns', mod: { acd: 0.5 } },
    shaken: { name: 'Shaken', desc: '-10% attack damage, takes +10% damage', mod: { dmg: -0.1 }, taken: 1.1 },
  };
  G.INJURIES = ['arm', 'limp', 'shaken'];   // possible results of a near-death blow

  // ---- the satchel: things the squad carries and uses up ----
  // Every item can be used at any time on the march, in a fight or out of one. Most act on the whole squad (or the
  // whole enemy) at once; a target item works on one soldier: the one it is dropped on, or the one who needs it most.
  // 'use' only says which shop shelf stocks it.
  // boon:  a squad-wide effect that lasts dur seconds.   stage: a squad-wide bonus that lasts until the next stop.
  // w: how often it turns up as loot / in shops.   Everything else an item does is in Game.useItem (poi.js).
  const C = G.CONSUMABLES = {};
  function cons(id, o) { o.id = id; C[id] = o; }
  cons('draught', { name: 'Healing Scroll', use: 'battle', price: 30, w: 10, tag: 'Heal', desc: 'Every soldier recovers 30% health.' });
  cons('sip', { name: 'Healing Draught', use: 'battle', price: 14, w: 10, tag: 'Heal', target: true, desc: 'One soldier recovers 30% health: the one you drop it on, or your most wounded.' });
  cons('warhorn', { name: 'War Horn', use: 'battle', price: 40, w: 8, tag: 'Damage', dur: 12, boon: { dmg: 0.35 }, desc: '+35% damage for 12s.' });
  cons('ironbark', { name: 'Mending Scroll', use: 'battle', price: 40, w: 8, tag: 'Regen', dur: 10, boon: { regen: 0.04 }, desc: 'Every soldier regenerates 4% health a second for 10s.' });
  cons('tonic', { name: 'Mending Tonic', use: 'battle', price: 18, w: 8, tag: 'Regen', target: true, dur: 10, regen: 0.04, desc: 'One soldier regenerates 4% health a second for 10s: the one you drop it on, or your most wounded.' });
  cons('quickoil', { name: 'Quickening Oil', use: 'battle', price: 40, w: 7, tag: 'Speed', dur: 10, boon: { as: 0.4, speed: 0.25 }, desc: '+40% attack speed and +25% movement for 10s.' });
  cons('aegis', { name: 'Aegis Scroll', use: 'battle', price: 45, w: 6, tag: 'Guard', dur: 6, boon: { taken: 0.5 }, desc: '-50% damage taken for 6s.' });
  cons('bloodwine', { name: 'Blood Wine', use: 'battle', price: 40, w: 6, tag: 'Leech', dur: 12, boon: { ls: 0.25 }, desc: 'Attacks heal 25% of the damage dealt, for 12s.' });
  cons('berserk', { name: 'Berserker Brew', use: 'battle', price: 35, w: 5, tag: 'Risk', dur: 10, boon: { dmg: 0.6, taken: 1.25 }, desc: '+60% damage, but +25% damage taken, for 10s.' });
  cons('smoke', { name: 'Smoke Bomb', use: 'battle', price: 35, w: 6, tag: 'Evade', dur: 8, boon: { dodge: 0.45 }, desc: 'Soldiers dodge 45% of attacks for 8s.' });
  cons('salts', { name: 'Smelling Salts', use: 'battle', price: 45, w: 6, tag: 'Revive', desc: 'Soldiers struck down this fight rise at once, with 40% health and no new injury.' });
  cons('fireflask', { name: 'Fire Flasks', use: 'battle', price: 40, w: 7, tag: 'Burn', dur: 12, boon: { burn: 0.25 }, desc: 'For 12s every attack sets the foe alight for 4s, burning 25% of the hit each second.' });
  cons('frostbomb', { name: 'Frost Bomb', use: 'battle', price: 40, w: 6, tag: 'Chill', dur: 12, boon: { chill: 0.4 }, desc: 'For 12s every attack slows the foe 40% for 2.5s (champions and lords half as much).' });
  cons('thunder', { name: 'Thunder Rune', use: 'battle', price: 50, w: 5, tag: 'Area', desc: 'Stuns every enemy on the field for 3s (champions and lords less).' });
  cons('holywater', { name: 'Holy Water', use: 'battle', price: 40, w: 4, tag: 'Area', desc: 'Undead and demons on the field lose 28% health (lords 8%) and are stunned 2s.' });
  cons('bandage', { name: 'Bandages', use: 'camp', price: 26, w: 10, tag: 'Mend', target: true, desc: 'Fully mends one soldier\'s scars: the one you drop it on, or your most scarred.' });
  cons('kit', { name: 'Surgeon\'s Kit', use: 'camp', price: 60, w: 5, tag: 'Mend', desc: 'Mends 40% of every soldier\'s scars.' });
  cons('elixir', { name: 'Elixir of Purity', use: 'camp', price: 38, w: 7, tag: 'Cure', desc: 'Lifts one affliction from every soldier.' });
  cons('whetstone', { name: 'Whetstones', use: 'camp', price: 40, w: 6, tag: 'Road', stage: { dmg: 0.15 }, desc: '+15% attack damage until the next stop.' });
  cons('rivets', { name: 'Armor Rivets', use: 'camp', price: 40, w: 6, tag: 'Road', stage: { armor: 15 }, desc: '+15 armor until the next stop.' });
  cons('rations', { name: 'Hearty Rations', use: 'camp', price: 35, w: 6, tag: 'Road', stage: { regen: 0.012 }, desc: 'Soldiers regenerate 1.2% health a second in battle, until the next stop.' });
  cons('swiftroot', { name: 'Swiftroot', use: 'camp', price: 40, w: 6, tag: 'Road', stage: { as: 0.15 }, desc: '+15% attack speed until the next stop.' });
  // the same, said as briefly as it can be: the picture beside its name, then who it works on, what it does and for how
  // long. An item's card (in a shop, in the backpack) says only this, and its price where it is for sale.
  const FX = {
    draught: ['heart', 'All +30% health'], sip: ['heart', 'One +30% health'], warhorn: ['swords', 'All +35% damage for 12s'],
    ironbark: ['heart', 'All +4% health/s for 10s'], tonic: ['heart', 'One +4% health/s for 10s'],
    quickoil: ['bolt', 'All +40% attack speed, +25% move speed for 10s'], aegis: ['shield', 'All -50% damage taken for 6s'],
    bloodwine: ['heart', 'All attacks heal 25% of damage for 12s'], berserk: ['swords', 'All +60% damage, +25% taken for 10s'],
    smoke: ['shield', 'All dodge +45% for 8s'], salts: ['cross', 'All downed rise at 40% health'],
    fireflask: ['flame', 'All attacks burn 25%/s for 12s'], frostbomb: ['snow', 'All attacks slow 40% for 12s'],
    thunder: ['bolt', 'All foes stunned for 3s'], holywater: ['skull', 'Undead and demons -28% health, stunned for 2s'],
    bandage: ['cross', 'One scars -100%'], kit: ['cross', 'All scars -40%'], elixir: ['cross', 'All -1 affliction'],
    whetstone: ['swords', 'All +15% attack damage until next stop'], rivets: ['shield', 'All +15 armor until next stop'],
    rations: ['heart', 'All +1.2% health/s in battle until next stop'], swiftroot: ['bolt', 'All +15% attack speed until next stop'],
  };
  for (const id in C) { const f = FX[id]; if (!f) throw new Error('item without a card line: ' + id); C[id].ico = f[0]; C[id].fx = f[1]; }
  // what an item is for - this is what its colour in the backpack and in shops says
  G.CONS_CATS = {
    off: { name: 'Offensive', col: '#e8744a' }, def: { name: 'Defensive', col: '#5aa8e8' },
    other: { name: 'Other', col: '#d8c070' },
  };
  G.CAT_ORDER = ['off', 'def', 'other'];
  const CAT = {
    off: ['warhorn', 'quickoil', 'berserk', 'fireflask', 'frostbomb', 'thunder', 'holywater', 'whetstone', 'swiftroot'],
    def: ['draught', 'sip', 'ironbark', 'tonic', 'aegis', 'bloodwine', 'smoke', 'salts', 'bandage', 'kit', 'elixir', 'rivets', 'rations'],
    sum: [], other: [],
  };
  for (const k in CAT) for (const id of CAT[k]) C[id].cat = k;
  G.CONS_IDS = Object.keys(C);
  for (const id of G.CONS_IDS) if (!C[id].cat) throw new Error('item without a category: ' + id);
  G.CONS_BATTLE = G.CONS_IDS.filter(function (id) { return C[id].use === 'battle'; });
  G.CONS_CAMP = G.CONS_IDS.filter(function (id) { return C[id].use === 'camp'; });

  // ---- relics: squad-wide. kind: boon | order | invest | pact. coin: a gold relic, which only the moneylender sells ----
  const R = G.RELICS = {};
  function relic(id, o) { o.id = id; o.kind = o.kind || 'boon'; R[id] = o; }
  relic('war_drum', { name: 'War Drum', desc: 'All units attack 10% faster.', mod: { as: 0.1 } });
  relic('whetstone_rack', { name: 'Whetstone Rack', desc: 'Melee units deal +12% attack damage.', mod: { dmg: 0.12 }, cond: 'melee' });
  relic('fletchers_kit', { name: 'Fletcher\'s Kit', desc: 'Ranged soldiers deal +15% attack damage.', mod: { dmg: 0.15 }, cond: 'ranged' });
  relic('tower_shields', { name: 'Headsman\'s Axe', desc: 'Soldiers deal +30% damage to enemies below 35% health.', mod: { exec: 0.3 } });
  relic('field_surgeon', { name: 'Ogre-Tooth Charm', desc: 'Soldiers deal +25% damage to large enemies.', mod: { vsLarge: 0.25 } });
  relic('royal_charter', { name: 'Royal Charter', desc: '+2 squad capacity.', g: { cap: 2 } });
  relic('muster_roll', { name: 'Old Muster Roll', desc: '+1 squad capacity. +5% gold from all sources.', g: { cap: 1, gold: 0.05 }, coin: 1 });
  relic('tax_ledger', { name: 'Tax Ledger', desc: '+25% gold from all sources.', g: { gold: 0.25 }, coin: 1 });
  relic('banner_valor', { name: 'Sanguine Edge', desc: 'Melee attacks heal 8% of the damage dealt.', mod: { ls: 0.08 }, cond: 'melee' });
  relic('vampiric_chalice', { name: 'Bloodlust Charm', desc: 'A soldier who kills attacks 25% faster for 4s.', g: { killHaste: 0.25 } });
  relic('thorned_banner', { name: 'Thorned Banner', desc: 'Melee attackers take 15% of their damage back.', mod: { thorns: 0.15 } });
  relic('sands_haste', { name: 'Sands of Haste', desc: 'Ability cooldowns 15% shorter.', mod: { acd: -0.15 } });
  relic('phoenix_ember', { name: 'Assassin\'s Whetstone', desc: 'Critical hits deal 2.5 times damage instead of double.', g: { critDmg: 0.5 } });
  relic('giants_belt', { name: 'Giant\'s Belt', desc: 'All units gain +15% max health.', mod: { hp: 0.15 } });
  relic('holy_symbol', { name: 'Holy Symbol', desc: 'Healing is 30% stronger. +25% damage to undead and demons.', mod: { heal: 0.3 }, g: { holy: 0.25 } });
  relic('stormglass', { name: 'Stormglass Rod', desc: '+20% spell power.', mod: { ap: 0.2 } });
  relic('lucky_clover', { name: 'Four-Leaf Clover', desc: '+8% critical chance on attacks.', mod: { crit: 0.08 } });
  relic('merc_contract', { name: 'Mercenary Contract', desc: 'Recruits cost 20% less.', g: { recruitCost: -0.2 }, coin: 1 });
  relic('vanguard_boots', { name: 'Veterans\' Roll', desc: '+1.5% attack damage and max health per road a soldier has marched with you (max +24%).', g: { veteran: 0.015 } });
  relic('oil_flasks', { name: 'Pitch Arrows', desc: 'Ranged attacks set their targets ablaze.', onHit: { burn: [4, 3] }, cond: 'ranged' });
  relic('frost_rune', { name: 'Frost Rune', desc: 'Melee attacks slow enemies by 20%.', onHit: { slow: [0.2, 1.5] }, cond: 'melee' });
  relic('grave_bell', { name: 'Bodkin Points', desc: 'Your soldiers\' attacks ignore 30% of enemy armor.', g: { pierce: 0.3 } });
  relic('brazen_horn', { name: 'Brazen Bull', desc: 'Your knockbacks are 50% stronger; your units are shoved 30% less.', mod: { knock: 0.5 }, g: { knockRes: 0.3 } });
  relic('caltrops', { name: 'Kingsblood Chalice', desc: 'Attacks on champions and lords heal 15% of the damage dealt.', g: { lordLs: 0.15 } });
  relic('martyr', { name: 'Martyr\'s Reliquary', desc: 'When a unit falls, the rest heal 15% and deal +20% damage for 6s.', g: { martyr: 1 } });
  relic('satchel', { name: 'Jackal\'s Grin', desc: '+20% damage to stunned, rooted, slowed or terrified enemies.', g: { preyDmg: 0.2 } });
  relic('monocle', { name: 'Marking Dye', desc: 'Ranged attacks mark targets: +12% damage taken for 3s.', onHit: { vuln: [1.12, 3] }, cond: 'ranged' });
  relic('ironclad_wagon', { name: 'Last Stand Standard', desc: 'Once half your soldiers are down in a battle, the rest attack 25% faster and their attacks heal 15% of the damage dealt.', g: { lastStand: 1 } });
  relic('trophy_rack', { name: 'Trophy Rack', desc: '+4% attack damage for every boss slain.', g: { trophy: 0.04 } });
  relic('mercy_bell', { name: 'Chronicle of the March', desc: 'Nothing now. Soldiers attack 1.5% faster for every road you carry it (to +27%).', grows: 1 });
  relic('blackpowder', { name: 'Alchemist\'s Bellows', desc: 'Burn and poison dealt by your soldiers are 40% stronger.', g: { dotAmp: 0.4 } });
  relic('kings_coin', { name: 'Kingslayer\'s Brand', desc: 'Soldiers deal +20% damage to champions and lords.', g: { lordDmg: 0.2 } });
  relic('second_standard', { name: 'Second Standard', desc: '+1 squad capacity. All units gain +5% max health.', mod: { hp: 0.05 }, g: { cap: 1 } });
  relic('beast_totem', { name: 'Totem of the Pack', desc: 'Beasts in your squad have +25% health and attack damage.', mod: { hp: 0.25, dmg: 0.25 }, cond: 'beast' });
  relic('pilgrim_staff', { name: 'Pilgrim\'s Staff', desc: 'Units regenerate 0.6% health per second in battle.', mod: { regen: 0.006 } });
  relic('bounty_board', { name: 'Bounty Board', desc: 'Champions and lords drop double gold.', g: { bounty: 1 }, coin: 1 });
  relic('iron_rations', { name: 'Whetted by War', desc: 'Nothing now. Soldiers gain +2% attack damage for every road you carry it (to +30%).', grows: 1 });
  relic('steel_nerves', { name: 'Mixed Arms Manual', desc: '+2% attack damage per different kind of soldier in the squad (max +24%).', g: { mixed: 0.02 } });
  // relics of desperate hours, and of the satchel
  relic('horn_thunder', { name: 'Grudge-Keeper\'s Tally', desc: 'Scarred soldiers hit harder: +3% damage for every 4% of health lost to scars.', g: { grudge: 0.75 } });
  relic('aegis_standard', { name: 'Cornered Wolf Pelt', desc: 'Soldiers below half health deal +20% damage.', g: { cornered: 0.2 } });
  relic('drill_whistle', { name: 'Deep Pockets', desc: 'Shops charge 20% less for items and supplies.', g: { consCost: -0.2 }, coin: 1 });
  // more places in the column
  relic('heralds_tabard', { name: 'Herald\'s Tabard', desc: '+1 squad capacity. The renown bar needs 25% less to fill.', g: { cap: 1, renownLess: 0.25 } });
  relic('conq_levy', { name: 'Conqueror\'s Levy', desc: '+1 squad capacity per lord slain while carried (to +3).', grows: 1 });
  // gold: the moneylender sells these, and no other stop does
  relic('highway_map', { name: 'Highwayman\'s Map', desc: '+40% gold on Perilous Roads.', g: { perilGold: 0.4 }, coin: 1 });
  relic('miser_chest', { name: 'Miser\'s Strongbox', desc: '+1% damage per 25 gold carried (to +20%).', g: { miser: 0.01 }, coin: 1, grows: 1 });
  relic('fence_token', { name: 'Fence\'s Token', desc: 'Relics for sale cost 25% less.', g: { relicCost: -0.25 }, coin: 1 });
  // investments: weak now, strong later. Only the moneylender sells them. All but the vault grow with every road
  // carried, as INVEST_GROW (below) says.
  relic('world_seed', { name: 'Seed of the World Tree', kind: 'invest', desc: '-10% max health now. Grows +2.5% max health every road (to +50%).', grows: 1 });
  relic('dwarven_vault', { name: 'Dwarven Vault', kind: 'invest', desc: 'Sealed for 6 roads. Then it opens: 2.5 times its price in gold.', timer: 6, coin: 1 });
  relic('usurer_abacus', { name: 'Usurer\'s Abacus', kind: 'invest', desc: 'Nothing now. +2% gold per road carried (to +40%).', grows: 1, coin: 1 });
  relic('grimoire', { name: 'Grimoire of Slow Mastery', kind: 'invest', desc: '-15% spell power now. Grows +3% every road (to +60%).', grows: 1 });
  relic('whetstone_ages', { name: 'Whetstone of Ages', kind: 'invest', desc: '-10% attack damage now. +3% every road (to +50%).', grows: 1 });
  relic('drill_metronome', { name: 'Drillmaster\'s Metronome', kind: 'invest', desc: '-10% attack speed now. +2.5% every road (to +40%).', grows: 1 });
  relic('loaded_dice', { name: 'Loaded Dice', kind: 'invest', desc: 'Nothing now. +1% critical chance on attacks every road (to +20%).', grows: 1 });
  relic('cutthroat_razor', { name: 'Cutthroat\'s Razor', kind: 'invest', desc: 'Nothing now. +5% critical damage every road (to +100%: triple damage).', grows: 1 });
  relic('sapper_auger', { name: 'Sapper\'s Auger', kind: 'invest', desc: 'Nothing now. Attacks ignore 2% more armor every road (to 40%).', grows: 1 });
  relic('leech_jar', { name: 'Leech Jar', kind: 'invest', desc: 'Nothing now. +0.5% life steal on attacks every road (to 12%).', grows: 1 });
  relic('crownbreaker', { name: 'Crownbreaker\'s Maul', kind: 'invest', desc: 'Nothing now. +2% damage to champions and lords every road (to +40%).', grows: 1 });
  relic('giant_harpoon', { name: 'Giant-Tamer\'s Harpoon', kind: 'invest', desc: 'Nothing now. +2% damage to large enemies every road (to +40%).', grows: 1 });
  relic('reaper_glass', { name: 'Reaper\'s Hourglass', kind: 'invest', desc: 'Nothing now. +2% damage to enemies below 35% health every road (to +40%).', grows: 1 });
  relic('trapper_jaws', { name: 'Trapper\'s Jaws', kind: 'invest', desc: 'Nothing now. +1.5% damage to stunned, rooted, slowed or terrified enemies every road (to +35%).', grows: 1 });
  relic('fletcher_quiver', { name: 'Fletcher\'s Quiver', kind: 'invest', desc: 'Ranged soldiers: -10% attack damage now. +3% every road (to +50%).', grows: 1 });
  relic('duelist_gauntlet', { name: 'Duelist\'s Gauntlet', kind: 'invest', desc: 'Melee soldiers: -10% attack speed now. +2.5% every road (to +40%).', grows: 1 });
  relic('summoner_censer', { name: 'Phalanx Censer', kind: 'invest', desc: 'Spears, halberds and other long arms: -10% attack damage now. +3% every road (to +50%).', grows: 1 });
  relic('herbal_mortar', { name: 'Herbalist\'s Mortar', kind: 'invest', desc: '-10% healing now. +2.5% every road (to +45%).', grows: 1 });
  relic('clockwork_heart', { name: 'Clockwork Heart', kind: 'invest', desc: 'Ability cooldowns 10% longer now. 2% shorter every road (to 30% shorter).', grows: 1 });
  relic('plague_brazier', { name: 'Plague Brazier', kind: 'invest', desc: 'Nothing now. Burn and poison 3% stronger every road (to +60%).', grows: 1 });
  relic('quartermaster_keys', { name: 'Quartermaster\'s Keys', kind: 'invest', desc: 'Nothing now. Items and supplies cost 1.5% less every road (to 30% less).', grows: 1, coin: 1 });
  relic('recruiter_tankard', { name: 'Recruiter\'s Tankard', kind: 'invest', desc: 'Nothing now. Recruits cost 1.5% less every road (to 30% less).', grows: 1, coin: 1 });
  relic('chronicler_quill', { name: 'Chronicler\'s Quill', kind: 'invest', desc: 'Nothing now. The renown bar needs 2% less every road (to 40% less).', grows: 1 });
  relic('long_road_banner', { name: 'Banner of the Long Road', kind: 'invest', desc: 'Nothing now. +1 squad capacity every 6 roads (to +3).', grows: 1 });
  // pacts (from the Altar of Pacts): a burden for some legs, then a permanent boon
  relic('pact_iron', { name: 'Pact of Iron', kind: 'pact', desc: 'Burden (4 roads): -20% attack damage. Then: +18% attack damage, permanent.', timer: 4 });
  relic('pact_flesh', { name: 'Pact of Flesh', kind: 'pact', desc: 'Burden (4 roads): -20% max health. Then: +22% max health, permanent.', timer: 4 });
  relic('pact_meek', { name: 'Pact of the Meek', kind: 'pact', desc: 'Burden (3 roads): -10% max health and -10% attack damage. Then: +3 squad capacity, permanent.', timer: 3 });
  relic('pact_hunted', { name: 'Pact of Chains', kind: 'pact', desc: 'Burden (4 roads): -20% attack speed. Then: choose a relic.', timer: 4 });
  relic('pact_hunger', { name: 'Pact of Hunger', kind: 'pact', desc: 'Burden (4 roads): -50% gold from all sources. Then: +40% gold from all sources, permanent.', timer: 4 });
  relic('pact_silence', { name: 'Pact of Rust', kind: 'pact', desc: 'Burden (4 roads): -20 armor. Then: shops charge 30% less for items and supplies.', timer: 4 });

  G.RELIC_POOL = Object.keys(R).filter(id => R[id].kind === 'boon');
  G.INVEST_POOL = Object.keys(R).filter(id => R[id].kind === 'invest');
  G.PACT_POOL = Object.keys(R).filter(id => R[id].kind === 'pact');
  G.RELIC_SHOPS = { altar: G.RELIC_POOL, moneylender: G.INVEST_POOL };       // the two stops that sell them: relics at the altar, investments at the moneylender's

  // Investments whose bonus grows with every stage carried, all read the same way:
  //   [mod: each soldier's or g: the company's, stat ('a+b': both), value now, gain per stage, up to, whom (cond),
  //    what it reads as, 1 if the stat runs the other way (a discount, a shorter cooldown)]
  // A label with '#' takes the number in its place ('recruits 12% cheaper'); any other follows it ('+12% damage'),
  // with the stat's own sign when it runs the other way ('-12% ability cooldowns'). neg: the bonus is still a penalty.
  const GROW = G.INVEST_GROW = {
    world_seed: ['mod', 'hp', -0.10, 0.025, 0.50, null, '% max health'],
    grimoire: ['mod', 'ap', -0.15, 0.03, 0.60, null, '% spell power'],
    usurer_abacus: ['g', 'gold', 0, 0.02, 0.40, null, '% gold'],
    whetstone_ages: ['mod', 'dmg', -0.10, 0.03, 0.50, null, '% attack damage'],
    drill_metronome: ['mod', 'as', -0.10, 0.025, 0.40, null, '% attack speed'],
    loaded_dice: ['mod', 'crit', 0, 0.01, 0.20, null, '% critical chance'],
    cutthroat_razor: ['g', 'critDmg', 0, 0.05, 1.00, null, '% critical damage'],
    sapper_auger: ['g', 'pierce', 0, 0.02, 0.40, null, '# of armor ignored'],
    leech_jar: ['mod', 'ls', 0, 0.005, 0.12, null, '% life steal'],
    crownbreaker: ['g', 'lordDmg', 0, 0.02, 0.40, null, '% damage to champions and lords'],
    giant_harpoon: ['mod', 'vsLarge', 0, 0.02, 0.40, null, '% damage to large enemies'],
    reaper_glass: ['mod', 'exec', 0, 0.02, 0.40, null, '% damage to the badly wounded'],
    trapper_jaws: ['g', 'preyDmg', 0, 0.015, 0.35, null, '% damage to disabled enemies'],
    fletcher_quiver: ['mod', 'dmg', -0.10, 0.03, 0.50, 'ranged', '% ranged attack damage'],
    duelist_gauntlet: ['mod', 'as', -0.10, 0.025, 0.40, 'melee', '% melee attack speed'],
    summoner_censer: ['mod', 'dmg', -0.10, 0.03, 0.50, 'reach', '% long-arm attack damage'],
    herbal_mortar: ['mod', 'heal', -0.10, 0.025, 0.45, null, '% healing'],
    clockwork_heart: ['mod', 'acd', -0.10, 0.02, 0.30, null, '% ability cooldowns', 1],
    plague_brazier: ['g', 'dotAmp', 0, 0.03, 0.60, null, '% burn and poison'],
    quartermaster_keys: ['g', 'consCost', 0, 0.015, 0.30, null, 'items and supplies # cheaper', 1],
    recruiter_tankard: ['g', 'recruitCost', 0, 0.015, 0.30, null, 'recruits # cheaper', 1],
    chronicler_quill: ['g', 'renownLess', 0, 0.02, 0.40, null, 'renown bar # shorter'],
  };
  const growLive = function (gr, c, sg) {
    const v = Math.min(gr[4], gr[2] + gr[3] * c), st = {};
    for (const k of gr[1].split('+')) st[k] = gr[7] ? -v : v;
    const o = { now: gr[6].indexOf('#') >= 0 ? gr[6].replace('#', Math.round(v * 1000) / 10 + '%') : sg(gr[7] ? -v : v) + gr[6], neg: v < 0 };
    o[gr[0]] = st; if (gr[5]) o.cond = gr[5];
    return o;
  };

  // live modifiers of timed relics (pacts / growing investments). inst = {id, c: stages held, k: lords slain while held}
  G.relicLive = function (inst, run) {
    const d = R[inst.id], c = inst.c || 0;
    const sg = function (v) { return (v >= 0 ? '+' : '') + Math.round(v * 1000) / 10; };     // -0.075 -> "-7.5"
    const gr = GROW[inst.id];
    if (gr) return growLive(gr, c, sg);
    switch (inst.id) {
      case 'long_road_banner': { const n = Math.min(3, Math.floor(c / 6)); return { g: { cap: n }, now: '+' + n + ' squad capacity' }; }
      case 'iron_rations': return { mod: { dmg: Math.min(0.3, 0.02 * c) }, now: '+' + Math.round(Math.min(0.3, 0.02 * c) * 100) + '% attack damage' };
      case 'mercy_bell': return { mod: { as: Math.min(0.27, 0.015 * c) }, now: '+' + (Math.min(0.27, 0.015 * c) * 100).toFixed(1).replace('.0', '') + '% attack speed' };
      case 'conq_levy': { const n = Math.min(3, inst.k || 0); return { g: { cap: n }, now: '+' + n + ' squad capacity' }; }
      case 'miser_chest': return { g: d.g, now: '+' + Math.min(20, Math.floor(((run && run.gold) || 0) / 25)) + '% damage' };
      case 'pact_iron': return { mod: { dmg: c >= d.timer ? 0.18 : -0.2 } };
      case 'pact_flesh': return { mod: { hp: c >= d.timer ? 0.22 : -0.2 } };
      case 'pact_meek': return c >= d.timer ? { g: { cap: 3 } } : { mod: { hp: -0.1, dmg: -0.1 } };
      case 'pact_hunted': return { mod: c >= d.timer ? {} : { as: -0.2 } };
      case 'pact_hunger': return { g: { gold: c >= d.timer ? 0.4 : -0.5 } };
      case 'pact_silence': return c >= d.timer ? { g: { consCost: -0.3 } } : { mod: { armor: -20 } };      // with Deep Pockets, prices meet their floor: half
      default: return d;
    }
  };

})(typeof window !== 'undefined' ? window : globalThis);
