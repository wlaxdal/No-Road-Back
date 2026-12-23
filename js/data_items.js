// NO ROAD BACK - battle items, camp supplies, relics, pacts and afflictions
(function (root) {
  'use strict';
  const G = root.G || (root.G = {});

  // ---- lasting afflictions (until treated) ----
  G.AFFLICTIONS = {
    arm: { name: 'Maimed Arm', desc: '-20% attack damage', mod: { dmg: -0.2 } },
    limp: { name: 'Limp', desc: '-30% movement speed', mod: { speed: -0.3 } },
    cursed: { name: 'Cursed', desc: '+20% damage taken', taken: 1.2 },
    venom: { name: 'Envenomed', desc: '-20% attack speed', mod: { as: -0.2 } },
    drained: { name: 'Soul-Drained', desc: '-15% max health', mod: { hp: -0.15 } },
    frostbite: { name: 'Frostbite', desc: '-25% movement speed, -10% attack speed', mod: { speed: -0.25, as: -0.1 } },
    hexed: { name: 'Hexed', desc: '+50% ability cooldowns', mod: { acd: 0.5 } },
    shaken: { name: 'Shaken', desc: '-10% attack damage, +10% damage taken', mod: { dmg: -0.1 }, taken: 1.1 },
  };
  G.INJURIES = ['arm', 'limp', 'shaken'];   // possible results of a near-death blow

  // ---- blessings: lasting gifts to every soldier, from the War Shrine (run.bless) ----
  // k: what it adds to; g: a figure for the whole squad (as some relics have), not each soldier's own. Then its picture,
  // its words ("+8% attack damage") and the colour of the light it comes down in (stopfx.js).
  G.BLESS = [
    { k: 'dmg', ico: 'swords', w: 'attack damage', tint: 'amber' },
    { k: 'as', ico: 'bolt', w: 'attack speed', tint: 'blue' },
    { k: 'crit', ico: 'dagger', w: 'attack critical chance', tint: 'gold' },
    { k: 'critDmg', ico: 'dagger', w: 'critical damage', tint: 'gold', g: 1 },
    { k: 'ap', ico: 'spark', w: 'spell power', tint: 'violet' },
    { k: 'acd', ico: 'hourglass', w: 'ability cooldowns', tint: 'sand' },
    { k: 'ls', ico: 'heart', w: 'life steal', tint: 'crimson' },
    { k: 'dotAmp', ico: 'flame', w: 'burn and poison damage', tint: 'ember', g: 1 },
    { k: 'pierce', ico: 'shield', w: 'armor ignored', tint: 'steel', g: 1 },
    { k: 'preyDmg', ico: 'lock', w: 'damage to disabled enemies', tint: 'green', g: 1 },
    { k: 'hp', ico: 'heart', w: 'max health', tint: 'rose' },
    { k: 'heal', ico: 'cross', w: 'healing', tint: 'white' },
  ];
  G.BLESS_OF = {}; for (const b of G.BLESS) G.BLESS_OF[b.k] = b;
  // "+8% attack damage", "-5% ability cooldowns"
  G.blessText = function (k, v) { return (v < 0 ? '-' : '+') + Math.round(Math.abs(v) * 100) + '% ' + G.BLESS_OF[k].w; };

  // ---- the satchel: things the squad carries and uses up ----
  // Every item can be used at any time on the march, in a fight or out of one. Most act on the whole squad (or the
  // whole enemy) at once; a target item works on one soldier: the one it is dropped on, or the one who needs it most.
  // 'use' only says which shop shelf stocks it.
  // boon:  a squad-wide effect that lasts dur seconds.   stage: a squad-wide bonus that lasts until the next stop.
  // w: how often it turns up as loot / in shops.   Everything else an item does is in Game.useItem (poi.js).
  const C = G.CONSUMABLES = {};
  function cons(id, o) { o.id = id; C[id] = o; }
  cons('draught', { name: 'Healing Scroll', use: 'battle', price: 30, w: 10, tag: 'Heal', desc: 'Every soldier recovers 30% health.' });
  cons('sip', { name: 'Healing Draught', use: 'battle', price: 10, w: 10, tag: 'Heal', target: true, desc: 'One soldier recovers 30% health: the one you drop it on, or your most wounded.' });
  cons('warhorn', { name: 'War Horn', use: 'battle', price: 40, w: 8, tag: 'Damage', dur: 12, boon: { dmg: 0.35 }, desc: '+35% damage for 12s.' });
  cons('ironbark', { name: 'Mending Scroll', use: 'battle', price: 40, w: 8, tag: 'Regen', dur: 6, boon: { regen: 0.06 }, desc: 'Every soldier regenerates 6% health a second for 6s.' });
  cons('tonic', { name: 'Mending Tonic', use: 'battle', price: 12, w: 8, tag: 'Regen', target: true, dur: 6, regen: 0.1, desc: 'One soldier regenerates 10% health a second for 6s: the one you drop it on, or your most wounded.' });
  cons('quickoil', { name: 'Quickening Oil', use: 'battle', price: 40, w: 7, tag: 'Speed', dur: 10, boon: { as: 0.5, speed: 0.25 }, desc: '+50% attack speed and +25% movement for 10s.' });
  cons('aegis', { name: 'Aegis Scroll', use: 'battle', price: 45, w: 6, tag: 'Guard', dur: 6, boon: { taken: 0.5 }, desc: '-50% damage taken for 6s.' });
  cons('berserk', { name: 'Berserker Brew', use: 'battle', price: 35, w: 5, tag: 'Risk', dur: 10, boon: { dmg: 0.6, taken: 1.25 }, desc: '+60% damage, but +25% damage taken, for 10s.' });
  cons('salts', { name: 'Smelling Salts', use: 'battle', price: 45, w: 6, tag: 'Revive', desc: 'Soldiers struck down this fight rise at once, with 40% health and no new injury.' });
  cons('thunder', { name: 'Thunder Rune', use: 'battle', price: 50, w: 5, tag: 'Area', desc: 'Stuns every enemy on the field for 3s (champions and lords less).' });
  cons('holywater', { name: 'Holy Water', use: 'battle', price: 40, w: 4, tag: 'Area', desc: 'Undead and demons on the field lose 28% health (lords 8%) and are stunned 2s.' });
  cons('bandage', { name: 'Bandages', use: 'camp', price: 26, w: 10, tag: 'Mend', target: true, desc: 'Fully mends one soldier\'s scars: the one you drop it on, or your most scarred.' });
  // the same, said as briefly as it can be: the picture beside its name, then who it works on, what it does and for how
  // long. An item's card (in a shop, in the backpack) says only this, and its price where it is for sale.
  const FX = {
    draught: ['heart', 'All +30% health'], sip: ['heart', 'One +30% health'], warhorn: ['swords', 'All +35% damage for 12s'],
    ironbark: ['heart', 'All +6% health/s for 6s'], tonic: ['heart', 'One +10% health/s for 6s'],
    quickoil: ['bolt', 'All +50% attack speed, +25% movement speed for 10s'], aegis: ['shield', 'All -50% damage taken for 6s'],
    berserk: ['swords', 'All +60% damage, +25% taken for 10s'],
    salts: ['cross', 'All downed rise at 40% health, no affliction'],
    thunder: ['bolt', 'All foes stunned for 3s'], holywater: ['skull', 'Undead and demons -28% health (lords -8%), stunned for 2s'],
    bandage: ['cross', 'One -100% scars'],
  };
  for (const id in C) { const f = FX[id]; if (!f) throw new Error('item without a card line: ' + id); C[id].ico = f[0]; C[id].fx = f[1]; }
  // what an item is for - this is what its colour in the backpack and in shops says
  G.CONS_CATS = {
    off: { name: 'Offensive', col: '#e8744a' }, def: { name: 'Defensive', col: '#5aa8e8' },
    other: { name: 'Other', col: '#d8c070' },
  };
  G.CAT_ORDER = ['off', 'def', 'other'];
  const CAT = {
    off: ['warhorn', 'quickoil', 'berserk', 'thunder', 'holywater'],
    def: ['draught', 'sip', 'ironbark', 'tonic', 'aegis', 'salts', 'bandage'],
    sum: [], other: [],
  };
  for (const k in CAT) for (const id of CAT[k]) C[id].cat = k;
  G.CONS_IDS = Object.keys(C);
  for (const id of G.CONS_IDS) if (!C[id].cat) throw new Error('item without a category: ' + id);
  G.CONS_BATTLE = G.CONS_IDS.filter(function (id) { return C[id].use === 'battle'; });
  G.CONS_CAMP = G.CONS_IDS.filter(function (id) { return C[id].use === 'camp'; });

  // Items are sold nowhere: one drops on every road, off an enemy picked at random (user, 2026-12-21; world.js lootFor). Each
  // land's five roads drop one from each of these rows, in any order: never the same thing twice in a land, never dear on every
  // road, and every land worth about as much as the next (156 to 172 gold at list price).
  G.LOOT_ROWS = [['sip', 'tonic'], ['bandage', 'draught'], ['berserk', 'warhorn', 'ironbark', 'quickoil'], ['berserk', 'warhorn', 'ironbark', 'quickoil'], ['aegis', 'salts', 'thunder']];
  // the lands of the undead and of demons: Holy Water drops there, on one of the roads before the lord's, and in no other land
  G.unholyLand = function (land) {
    const e = land.enemies.filter(function (id) { const t = G.ENEMIES[id].tags; return t.indexOf('undead') >= 0 || t.indexOf('demon') >= 0; });
    return e.length * 2 >= land.enemies.length;
  };

  // ---- relics: squad-wide. kind: boon | order | invest | pact. None of them adds to gold or takes from prices ----
  const R = G.RELICS = {};
  function relic(id, o) { o.id = id; o.kind = o.kind || 'boon'; R[id] = o; }
  relic('war_drum', { name: 'War Drum', desc: '+10% attack speed.', mod: { as: 0.1 } });
  relic('whetstone_rack', { name: 'Whetstone Rack', desc: 'Melee soldiers deal +20% attack damage.', mod: { dmg: 0.2 }, cond: 'melee' });
  relic('fletchers_kit', { name: 'Fletcher\'s Kit', desc: 'Ranged soldiers deal +15% attack damage.', mod: { dmg: 0.15 }, cond: 'ranged' });
  relic('tower_shields', { name: 'Headsman\'s Axe', desc: 'Soldiers deal +30% damage to enemies below 35% health.', mod: { exec: 0.3 } });
  relic('field_surgeon', { name: 'Charm of Second Wind', desc: 'Soldiers below a third of their health gain +40% attack speed.', g: { secondWind: 0.4 } });
  relic('royal_charter', { name: 'Royal Charter', desc: 'Abilities have a 20% chance to be used twice.', g: { echo: 0.2 } });      // under the king's seal, what is ordered once may be done twice
  relic('muster_roll', { name: 'Old Muster Roll', desc: '+6% attack damage for each other soldier of the same kind in the squad (to +30%).', g: { kin: 0.06 } });
  relic('tax_ledger', { name: 'Blood Tithe', desc: 'Soldiers gain attack damage equal to 1.5% of their max health.', g: { tithe: 0.015 } });
  relic('banner_valor', { name: 'Sanguine Edge', desc: '+8% life steal for melee soldiers.', mod: { ls: 0.08 }, cond: 'melee' });
  relic('vampiric_chalice', { name: 'Bloodlust Charm', desc: '+15% life steal below half health.', g: { bloodlust: 0.15 } });
  relic('thorned_banner', { name: 'Thorned Banner', desc: 'Melee attacks poison for 60% of attack damage over 3s.', onHit: { poisonPct: [0.6, 3] }, cond: 'melee' });      // (a share of attack damage since 2026-12-21: a flat 12 before, user)
  relic('sands_haste', { name: 'Sands of Haste', desc: '-15% ability cooldowns.', mod: { acd: -0.15 } });
  relic('phoenix_ember', { name: 'Assassin\'s Whetstone', desc: 'Critical hits deal 2.6 times damage instead of double (attacks and spells).', g: { critDmg: 0.6 } });      // (its +6% crit chance went: critical damage only, as it now serves spells too. User, 2026-12-22)
  relic('giants_belt', { name: 'Giant\'s Belt', desc: '+15% max health.', mod: { hp: 0.15 } });
  relic('holy_symbol', { name: 'Holy Symbol', desc: '+30% healing. +12% damage to undead and demons.', mod: { heal: 0.3 }, g: { holy: 0.12 } });
  relic('stormglass', { name: 'Stormglass Rod', desc: '+20% spell power.', mod: { ap: 0.2 } });
  relic('lucky_clover', { name: 'Four-Leaf Clover', desc: '+8% attack critical chance.', mod: { crit: 0.08 } });
  relic('merc_contract', { name: 'Mercenary Contract', desc: 'Each attack a soldier lands in a row on the same enemy deals 5% more damage (to +25%).', g: { focus: 0.05 } });
  relic('vanguard_boots', { name: 'Veterans\' Roll', desc: '+1% attack damage and max health per road a soldier has marched with you (to +16%).', g: { veteran: 0.01 } });
  relic('oil_flasks', { name: 'Pitch Arrows', desc: 'Ranged attacks burn for 60% of attack damage over 3s.', onHit: { burnPct: [0.6, 3] }, cond: 'ranged' });
  relic('frost_rune', { name: 'Frost Rune', desc: 'Melee attacks slow enemies by 20%.', onHit: { slow: [0.2, 1.5] }, cond: 'melee' });
  relic('grave_bell', { name: 'Bodkin Points', desc: '+50% armor ignored.', g: { pierce: 0.5 } });
  relic('brazen_horn', { name: 'Brazen Bull', desc: 'Melee attacks have a 10% chance to stun for 1s.', onHit: { stun: [0.1, 1] }, cond: 'melee' });
  relic('caltrops', { name: 'Bloodletter\'s Chalice', desc: '+6% attack critical chance. 25% life steal on attack critical hits.', mod: { crit: 0.06 }, g: { critLs: 0.25 } });
  relic('martyr', { name: 'Martyr\'s Reliquary', desc: 'When a soldier goes down, the rest heal 3% and deal +8% damage for 3s.', g: { martyr: 1 } });
  relic('satchel', { name: 'Jackal\'s Grin', desc: 'Attacks have a 20% chance to strike twice.', g: { twice: 0.2 } });
  relic('monocle', { name: 'Marking Dye', desc: 'Ranged attacks mark targets: +12% damage taken for 3s.', onHit: { vuln: [1.12, 3] }, cond: 'ranged' });
  relic('ironclad_wagon', { name: 'Last Stand Standard', desc: 'Once half your soldiers are down in a battle, the rest gain +25% attack speed and +15% life steal.', g: { lastStand: 1 } });
  relic('blackpowder', { name: 'Alchemist\'s Bellows', desc: '+40% burn and poison damage.', g: { dotAmp: 0.4 } });
  relic('kings_coin', { name: 'Witchfire Brand', desc: 'Soldiers deal +20% damage to burning or poisoned enemies.', g: { dotDmg: 0.2 } });
  relic('second_standard', { name: 'Second Standard', desc: '+8% max health and +8% attack damage.', mod: { hp: 0.08, dmg: 0.08 } });
  relic('beast_totem', { name: 'Totem of the Pack', desc: '+6% damage for each other soldier attacking the same enemy (to +24%).', g: { pack: 0.06 } });
  relic('pilgrim_staff', { name: 'Pilgrim\'s Staff', desc: 'Soldiers regenerate 0.6% health a second in battle.', mod: { regen: 0.006 } });
  relic('bounty_board', { name: 'Bounty Board', desc: '+40% damage to enemies that have struck down a soldier.', g: { wanted: 0.4 } });
  relic('steel_nerves', { name: 'Mixed Arms Manual', desc: '+2% attack damage per different kind of soldier in the squad (to +24%).', g: { mixed: 0.02 } });
  // relics of desperate hours, and of the satchel
  relic('horn_thunder', { name: 'Grudge-Keeper\'s Tally', desc: 'Soldiers deal +25% damage to the last enemy that struck them.', g: { grudge: 0.25 } });
  relic('aegis_standard', { name: 'Cornered Wolf Pelt', desc: 'Soldiers below half health deal +20% damage.', g: { cornered: 0.2 } });
  relic('drill_whistle', { name: 'Drill Whistle', desc: 'Every 4th attack a soldier lands is a critical hit.', g: { cadence: 1 } });
  // the herald's call, and the lords' fall
  relic('heralds_tabard', { name: 'Herald\'s Tabard', desc: 'When a soldier uses an ability, all soldiers gain +20% attack speed for 3s.', g: { rally: 0.2 } });
  // the road's wisdom: strike the one who has turned to another, and how a hoard of fury grows
  relic('highway_map', { name: 'Highwayman\'s Map', desc: '+12% damage to enemies attacking another soldier.', g: { ambush: 0.12 } });
  relic('miser_chest', { name: 'Miser\'s Strongbox', desc: '+3% damage for every 4s of battle (to +24%).', g: { ramp: 0.03 } });
  // struck before they know it, and struck while they are held: the Harpoon's and the Jaws' effects, at once (user, 2026-12-21)
  relic('dark_lantern', { name: 'Shuttered Lantern', desc: '+25% damage to enemies at full health.', g: { freshDmg: 0.25 } });
  relic('poacher_snare', { name: 'Poacher\'s Snare', desc: '+25% damage to stunned, rooted, slowed or terrified enemies.', g: { preyDmg: 0.25 } });
  // for casters: what spells could not have (user, 2026-12-22). Spell crit is spells' own: attack crit never reaches them; critical damage is for both
  relic('seer_lens', { name: 'Seer\'s Lens', desc: '+10% spell critical chance.', g: { spellCrit: 0.10 } });
  relic('witch_brand', { name: 'Witch\'s Brand', desc: 'Enemies struck by a spell take +12% damage from every source for 3s. Stacks with marks.', g: { brand: 0.12 } });
  relic('ember_script', { name: 'Ember Script', desc: 'Damaging spells burn for 30% of their damage over 3s.', g: { spellBurn: 0.30 } });
  relic('whirring_cogwheel', { name: 'Whirring Cogwheel', desc: 'Each attack a soldier lands takes 0.3s off its ability cooldowns.', g: { cogwheel: 0.3 } });
  // investments, called wagers wherever the player reads it (the gold put in with the moneylender stays an Investment): weak now, strong later. Only the moneylender sells them. All grow with every road
  // carried, as INVEST_GROW (below) says (or, the quill, with every champion and lord slain).
  relic('world_seed', { name: 'Seed of the World Tree', kind: 'invest', desc: '-10% max health at first. +2.5% every road (to +50%).', grows: 1 });
  relic('dwarven_vault', { name: 'Twin-Headed Flail', kind: 'invest', desc: '+2% chance to strike twice every road (to +30%).', grows: 1 });      // (user, 2026-12-20: was 1% to 20%, behind the Jackal's Grin at the same price)
  relic('usurer_abacus', { name: 'Stalker\'s Cloak', kind: 'invest', desc: '+1.5% damage to enemies attacking another soldier every road (to +30%).', grows: 1 });
  relic('grimoire', { name: 'Grimoire of Slow Mastery', kind: 'invest', desc: '-15% spell power at first. +3% every road (to +60%).', grows: 1 });
  relic('whetstone_ages', { name: 'Whetstone of Ages', kind: 'invest', desc: '-10% attack damage at first. +3% every road (to +50%).', grows: 1 });
  relic('drill_metronome', { name: 'Drillmaster\'s Metronome', kind: 'invest', desc: '-10% attack speed at first. +2.5% every road (to +40%).', grows: 1 });
  relic('loaded_dice', { name: 'Loaded Dice', kind: 'invest', desc: '+1% attack critical chance every road (to +20%).', grows: 1 });
  relic('cutthroat_razor', { name: 'Cutthroat\'s Razor', kind: 'invest', desc: '+5% critical damage every road, attacks and spells (to +100%: triple damage).', grows: 1 });      // (its +6% crit chance went: user, 2026-12-22)
  relic('sapper_auger', { name: 'Sapper\'s Auger', kind: 'invest', desc: '+4% armor ignored every road (to +80%).', grows: 1 });
  relic('leech_jar', { name: 'Leech Jar', kind: 'invest', desc: '+0.8% life steal every road (to +16%).', grows: 1 });
  relic('crownbreaker', { name: 'Ember Maul', kind: 'invest', desc: '+3% damage to burning or poisoned enemies every road (to +60%).', grows: 1 });
  relic('giant_harpoon', { name: 'Ambusher\'s Harpoon', kind: 'invest', desc: '+2% damage to enemies at full health every road (to +40%).', grows: 1 });
  relic('reaper_glass', { name: 'Reaper\'s Hourglass', kind: 'invest', desc: '+3% damage to enemies below 35% health every road (to +60%).', grows: 1 });
  relic('trapper_jaws', { name: 'Trapper\'s Jaws', kind: 'invest', desc: '+3% damage to stunned, rooted, slowed or terrified enemies every road (to +60%).', grows: 1 });
  relic('fletcher_quiver', { name: 'Fletcher\'s Quiver', kind: 'invest', desc: 'Ranged attacks slow enemies by 2.5% more every road (to 50%).', grows: 1 });
  relic('duelist_gauntlet', { name: 'Duelist\'s Gauntlet', kind: 'invest', desc: 'Melee soldiers: +1.5% attack critical chance every road (to +30%).', grows: 1 });
  relic('summoner_censer', { name: 'Phalanx Censer', kind: 'invest', desc: 'Spears, halberds and other long arms mark targets: +2.5% damage taken every road (to +50%).', grows: 1 });
  relic('herbal_mortar', { name: 'Herbalist\'s Mortar', kind: 'invest', desc: '+5% healing every road (to +80%).', grows: 1 });
  relic('clockwork_heart', { name: 'Clockwork Heart', kind: 'invest', desc: '+10% ability cooldowns at first. -2% every road (to -30%).', grows: 1 });
  relic('plague_brazier', { name: 'Plague Brazier', kind: 'invest', desc: '+6% burn and poison damage every road (to +120%).', grows: 1 });
  relic('quartermaster_keys', { name: 'Avenger\'s Dagger', kind: 'invest', desc: '+4% damage to enemies that have struck down a soldier every road (to +80%).', grows: 1 });
  relic('recruiter_tankard', { name: 'Berserker\'s Horn', kind: 'invest', desc: '+1.5% life steal below half health every road (to +30%).', grows: 1 });
  relic('chronicler_quill', { name: 'Chronicler\'s Quill', kind: 'invest', desc: '+1% attack damage for every champion or lord slain while carried (to +25%).', grows: 1 });
  relic('long_road_banner', { name: 'Banner of the Long Road', kind: 'invest', desc: '-6% attack damage and max health at first. +1.5% every road (to +20%).', grows: 1 });      // (nothing lost at first before: user, 2026-12-19)
  // relics until 2026-12-20: they give nothing until roads are marched, lords slain or soldiers lost (user)
  relic('iron_rations', { name: 'Whetted by War', kind: 'invest', desc: '+2% attack damage every road (to +30%).', grows: 1 });
  relic('mercy_bell', { name: 'Chronicle of the March', kind: 'invest', desc: '+1.5% attack speed every road (to +27%).', grows: 1 });
  relic('conq_levy', { name: 'Conqueror\'s Levy', kind: 'invest', desc: '+8% attack speed for every lord slain while carried (to +24%).', grows: 1 });
  relic('trophy_rack', { name: 'Trophy Rack', kind: 'invest', desc: '+4% attack damage for every lord slain this march.', g: { trophy: 0.04 } });
  relic('fence_token', { name: 'Cairn of the Fallen', kind: 'invest', desc: '+2% attack damage for every soldier fallen this march (to +24%).', g: { fallen: 0.02 } });   // in the Fence's Token's place (and id)
  relic('codex_omens', { name: 'Codex of Omens', kind: 'invest', desc: '+1.5% spell critical chance every road (to +30%).', grows: 1 });      // (user, 2026-12-22: for casters)
  relic('ashen_codex', { name: 'Ashen Codex', kind: 'invest', desc: 'Damaging spells burn for 3% of their damage every road (to 60% over 3s).', grows: 1 });      // (user, 2026-12-22: for casters)
  // pacts (from the Altar of Pacts): a burden for some legs, then a permanent boon. Any may be sworn again: they add up
  relic('pact_iron', { name: 'Pact of Iron', kind: 'pact', desc: 'Burden (4 roads): -15% attack damage. Then: +14% attack damage, permanent.', timer: 4 });
  relic('pact_flesh', { name: 'Pact of Flesh', kind: 'pact', desc: 'Burden (4 roads): -15% max health. Then: +17% max health, permanent.', timer: 4 });
  // two more that pay in max health, each for a different burden (user, 2026-12-18)
  relic('pact_stone', { name: 'Pact of Stone', kind: 'pact', desc: 'Burden (4 roads): +20% ability cooldowns. Then: +15% max health, permanent.', timer: 4 });
  relic('pact_bone', { name: 'Pact of Bone', kind: 'pact', desc: 'Burden (4 roads): -10% attack damage and -10% attack speed. Then: +16% max health, permanent.', timer: 4 });
  relic('pact_meek', { name: 'Pact of the Meek', kind: 'pact', desc: 'Burden (3 roads): -8% max health and -8% attack damage. Then: +12% attack speed, permanent.', timer: 3 });
  relic('pact_hunted', { name: 'Pact of Chains', kind: 'pact', desc: 'Burden (4 roads): -15% attack speed. Then: +15% spell power, permanent.', timer: 4 });      // (a relic of choice before, then cooldowns: user, 2026-12-18)
  relic('pact_hunger', { name: 'Pact of Hunger', kind: 'pact', desc: 'Burden (4 roads): -30% healing. Then: +12% life steal, permanent.', timer: 4 });      // (said as life steal: it is the same, user, 2026-12-21)
  relic('pact_silence', { name: 'Pact of Rust', kind: 'pact', desc: 'Burden (4 roads): -15 armor. Then: +45% armor ignored, permanent.', timer: 4 });

  G.RELIC_POOL = Object.keys(R).filter(id => R[id].kind === 'boon');
  G.INVEST_POOL = Object.keys(R).filter(id => R[id].kind === 'invest');
  G.PACT_POOL = Object.keys(R).filter(id => R[id].kind === 'pact');
  G.PACT_HP = ['pact_flesh', 'pact_stone', 'pact_bone'];      // the pacts that pay in max health: an altar offers exactly one of them (user, 2026-12-18)
  // relics and vintages (kind 'invest', called wagers until 2026-12-20) are sold together, mixed, at every stop that sells
  // either: the altar, the Holy Shrine, the moneylender's and the War Shrine (user, 2026-12-20)
  G.MIX_POOL = G.RELIC_POOL.concat(G.INVEST_POOL);
  G.RELIC_SHOPS = { altar: G.MIX_POOL, healer: G.MIX_POOL, moneylender: G.MIX_POOL, shrine: G.MIX_POOL, sanctuary: G.MIX_POOL };      // (sanctuary: a lord's stop; none at the campsite: user, 2026-12-21)

  // Investments whose bonus grows with every stage carried, all read the same way:
  //   [mod: each soldier's or g: the company's, stat ('a+b': both), value now, gain per stage, up to, whom (cond),
  //    what it reads as, 1 if the stat runs the other way (a discount, a shorter cooldown)]
  // A label with '#' takes the number in its place ('recruits 12% cheaper'); any other follows it ('+12% damage'),
  // with the stat's own sign when it runs the other way ('-12% ability cooldowns'). neg: the bonus is still a penalty.
  const GROW = G.INVEST_GROW = {
    world_seed: ['mod', 'hp', -0.10, 0.025, 0.50, null, '% max health'],
    grimoire: ['mod', 'ap', -0.15, 0.03, 0.60, null, '% spell power'],
    whetstone_ages: ['mod', 'dmg', -0.10, 0.03, 0.50, null, '% attack damage'],
    drill_metronome: ['mod', 'as', -0.10, 0.025, 0.40, null, '% attack speed'],
    loaded_dice: ['mod', 'crit', 0, 0.01, 0.20, null, '% attack critical chance'],
    codex_omens: ['g', 'spellCrit', 0, 0.015, 0.30, null, '% spell critical chance'],
    ashen_codex: ['g', 'spellBurn', 0, 0.03, 0.60, null, '% of spell damage as burn'],
    sapper_auger: ['g', 'pierce', 0, 0.04, 0.80, null, '% armor ignored'],
    leech_jar: ['mod', 'ls', 0, 0.008, 0.16, null, '% life steal'],
    crownbreaker: ['g', 'dotDmg', 0, 0.03, 0.60, null, '% damage to burning or poisoned enemies'],
    giant_harpoon: ['g', 'freshDmg', 0, 0.02, 0.40, null, '% damage to enemies at full health'],
    reaper_glass: ['mod', 'exec', 0, 0.03, 0.60, null, '% damage to enemies below 35% health'],
    trapper_jaws: ['g', 'preyDmg', 0, 0.03, 0.60, null, '% damage to stunned, rooted, slowed or terrified enemies'],
    duelist_gauntlet: ['mod', 'crit', 0, 0.015, 0.30, 'melee', '% melee attack critical chance'],      // (was melee attack speed: the Metronome's, for fewer. User, 2026-12-19)
    herbal_mortar: ['mod', 'heal', 0, 0.05, 0.80, null, '% healing'],
    clockwork_heart: ['mod', 'acd', -0.10, 0.02, 0.30, null, '% ability cooldowns', 1],
    plague_brazier: ['g', 'dotAmp', 0, 0.06, 1.20, null, '% burn and poison damage'],
    dwarven_vault: ['g', 'twice', 0, 0.02, 0.30, null, '% chance to strike twice'],
    usurer_abacus: ['g', 'ambush', 0, 0.015, 0.30, null, '% damage to enemies attacking another soldier'],
    quartermaster_keys: ['g', 'wanted', 0, 0.04, 0.80, null, '% damage to enemies that have struck down a soldier'],
    recruiter_tankard: ['g', 'bloodlust', 0, 0.015, 0.30, null, '% life steal below half health'],
    iron_rations: ['mod', 'dmg', 0, 0.02, 0.30, null, '% attack damage'],
    mercy_bell: ['mod', 'as', 0, 0.015, 0.27, null, '% attack speed'],
    long_road_banner: ['mod', 'dmg+hp', -0.06, 0.015, 0.20, null, '% attack damage and max health'],
  };
  const growLive = function (gr, c, sg) {
    const v = Math.min(gr[4], gr[2] + gr[3] * c), st = {};
    for (const k of gr[1].split('+')) st[k] = gr[7] ? -v : v;
    const o = { now: gr[6].indexOf('#') >= 0 ? gr[6].replace('#', Math.round(v * 1000) / 10 + '%') : sg(gr[7] ? -v : v) + gr[6], neg: v < 0 };
    o[gr[0]] = st; if (gr[5]) o.cond = gr[5];
    return o;
  };

  // a pact whose burden is over: it has paid, for good
  // what a relic in hand says it does: a fulfilled pact names only what it gives, its burden being past (user, 2026-12-20)
  G.relicText = function (inst) {
    const d = R[inst.id];
    if (!d) return '';
    const m = G.pactDone(inst) && /\. Then: (.*?)(, permanent)?\.?$/.exec(d.desc);
    return m ? m[1].charAt(0).toUpperCase() + m[1].slice(1) + '.' : d.desc;
  };
  G.pactDone = function (inst) { const d = R[inst.id]; return !!d && d.kind === 'pact' && !(d.timer > 0 && (inst.c || 0) < d.timer); };
  // A pact sworn again adds up (user, 2026-12-22): what n fulfilled of one kind give together, said as one says it ("+32% max
  // health."). Armor ignored does not simply add: each ignores a share of what the others left (as world.js refreshRelics)
  G.pactSum = function (id, n) {
    const d = R[id], m = d && /\. Then: (.*?)(, permanent)?\.?$/.exec(d.desc);
    if (!m) return d ? d.desc : '';
    const lv = G.relicLive({ id: id, c: d.timer || 0 }), share = !!(lv && lv.g && lv.g.pierce);
    const t = m[1].replace(/(\d+(?:\.\d+)?)%/, function (s, v) { v = +v / 100; return Math.round((share ? 1 - Math.pow(1 - v, n) : v * n) * 100) + '%'; });
    return t.charAt(0).toUpperCase() + t.slice(1) + '.';
  };
  // What is held, as it is shown (the box of everything in effect, Status, a march on the boards): every relic and every
  // pact under its burden on its own; each kind of fulfilled pact once, with how many there are (n). k: its key, a pact
  // under its burden told from another of its kind by where it is held (id@i)
  G.relicKey = function (relics, i) { const r = relics[i], d = r && R[r.id]; return !d ? '' : d.kind === 'pact' && !G.pactDone(r) ? r.id + '@' + i : r.id; };
  G.relicGroups = function (relics) {
    const out = [], done = {};
    (relics || []).forEach(function (r, i) {
      const d = R[r.id]; if (!d) return;
      if (d.kind === 'pact' && G.pactDone(r)) { if (done[r.id]) done[r.id].n++; else out.push(done[r.id] = { r: r, n: 1, k: r.id }); return; }
      out.push({ r: r, n: 1, k: G.relicKey(relics, i) });
    });
    return out;
  };
  // live modifiers of timed relics (pacts / growing investments). inst = {id, c: stages held, k: lords slain while held}
  G.relicLive = function (inst, run) {
    const d = R[inst.id], c = inst.c || 0;
    const sg = function (v) { return (v >= 0 ? '+' : '') + Math.round(v * 1000) / 10; };     // -0.075 -> "-7.5"
    const gr = GROW[inst.id];
    if (gr) return growLive(gr, c, sg);
    switch (inst.id) {
      // (these two were the Whetstone's attack damage for fewer soldiers; now what their attacks do to the enemy. User, 2026-12-19)
      case 'fletcher_quiver': { const v = Math.min(0.50, 0.025 * c), o = { cond: 'ranged', now: 'Ranged attacks slow by ' + Math.round(v * 1000) / 10 + '%' }; if (v > 0) o.onHit = { slow: [v, 1.5] }; return o; }
      case 'summoner_censer': { const v = Math.min(0.50, 0.025 * c), o = { cond: 'reach', now: 'Long arms mark for +' + Math.round(v * 1000) / 10 + '% damage taken' }; if (v > 0) o.onHit = { vuln: [1 + v, 3] }; return o; }
      case 'cutthroat_razor': { const v = Math.min(1, 0.05 * c); return { g: { critDmg: v }, now: '+' + Math.round(v * 100) + '% critical damage' }; }      // (no critical chance of its own since 2026-12-22: critical damage only, for attacks and spells)
      case 'chronicler_quill': { const v = Math.min(0.25, 0.01 * (inst.k || 0)); return { mod: { dmg: v }, now: '+' + Math.round(v * 100) + '% attack damage' }; }      // k: champions and lords slain while carried
      case 'conq_levy': { const n = Math.min(3, inst.k || 0); return { mod: { as: 0.08 * n }, now: '+' + 8 * n + '% attack speed' }; }
      case 'trophy_rack': return { g: d.g, now: '+' + Math.round(d.g.trophy * ((run && run.bosses) || 0) * 100) + '% attack damage' };
      case 'fence_token': return { g: d.g, now: '+' + Math.round(Math.min(0.24, d.g.fallen * ((run && run.fallen) || []).length) * 100) + '% attack damage' };
      case 'pact_iron': return { mod: { dmg: c >= d.timer ? 0.14 : -0.15 } };
      case 'pact_flesh': return { mod: { hp: c >= d.timer ? 0.17 : -0.15 } };
      case 'pact_stone': return { mod: c >= d.timer ? { hp: 0.15 } : { acd: 0.2 } };
      case 'pact_bone': return { mod: c >= d.timer ? { hp: 0.16 } : { dmg: -0.1, as: -0.1 } };
      case 'pact_meek': return { mod: c >= d.timer ? { as: 0.12 } : { hp: -0.08, dmg: -0.08 } };
      case 'pact_hunted': return { mod: c >= d.timer ? { ap: 0.15 } : { as: -0.15 } };
      case 'pact_hunger': return { mod: c >= d.timer ? { ls: 0.12 } : { heal: -0.3 } };
      case 'pact_silence': return c >= d.timer ? { g: { pierce: 0.45 } } : { mod: { armor: -15 } };
      default: return d;
    }
  };

})(typeof window !== 'undefined' ? window : globalThis);
