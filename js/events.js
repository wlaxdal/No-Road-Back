// NO ROAD BACK - road events, shrines, pacts, lairs. Extends G.Game. Headless-safe.
(function (root) {
  'use strict';
  const G = root.G;
  const CFG = G.CFG;
  const P = G.Game.prototype;
  const EV = G.EVENTS = {};

  // ---------------- helpers ----------------
  function N(g) { return g.run.legsDone; }
  function space(g) { return g.cap - g.headcount(); }
  // hand the squad a random item (kind: 'battle' | 'camp' | null) and name it for the story text
  // items are only ever bought: what used to be a find is now a purse
  function purse(g, amt) { return g.addGold(amt) + ' gold'; }
  function scarUnit(g, u, f) { u.scar = Math.min(CFG.SCAR_CAP, u.scar + f); g.sim.recalc(u); u.hp = Math.min(u.hp, u.maxHp); }
  function scarAll(g, f) { for (const u of g.run.roster) scarUnit(g, u, f); }
  function mendAll(g, f) { for (const u of g.run.roster) { g.sim.mend(u, f); if (!u.noRegen) u.hp = u.maxHp; } }
  function cureAll(g) { for (const u of g.run.roster) { u.affl.length = 0; g.sim.recalc(u); u.hp = u.maxHp; } }
  function bless(g, k, amt) { g.run.bless[k] += amt; g.refreshRelics(); }
  function randUnits(g, n) { return g.run.rng.sample(g.run.roster, Math.min(n, g.run.roster.length)); }
  function afflictUnits(g, n, id) { const out = []; for (const u of randUnits(g, n)) if (g.sim.afflict(u, id)) out.push(u.name); return out; }
  function names(a) { return a.length ? a.join(', ') : 'No one'; }
  function unitOfTier(g, t, not) {
    const ids = G.RECRUITABLE.filter(id => G.UNITS[id].tier === t && id !== not);
    return g.run.rng.pick(ids);
  }
  function best(g) { let b = g.run.roster[0]; for (const u of g.run.roster) if ((u.forge || 0) * 1000 + u.maxHp > (b.forge || 0) * 1000 + b.maxHp) b = u; return b; }
  function dies(g) { const u = weakest(g); return u ? u.name + ' the ' + u.def.name + ' dies (your cheapest soldier)' : 'Your cheapest soldier dies'; }
  function gain(g, amt) { return '+' + Math.round(amt * (1 + g.g('gold'))) + ' gold, right away'; }
  function weakest(g) { let b = g.run.roster[0]; for (const u of g.run.roster) if ((u.def.cost || 0) * (1 + (u.forge || 0) * 0.2) < (b.def.cost || 0) * (1 + (b.forge || 0) * 0.2)) b = u; return b; }
  function killUnit(g, u) {
    g.run.lost++;
    g.run.fallen.push({ name: u.name, type: u.def.id, level: u.level, leg: g.run.legsDone, forge: u.forge, mt: u.mt || null, bn: -1 });
    g.removeUnit(u); u.dead = true;
    const us = g.sim.units, i = us.indexOf(u);
    if (i >= 0) us.splice(i, 1);
    g.sim.recalcTeam();
  }
  const leave = function (label, text) { return { label: label || 'Leave', hint: '', go: function () { return text || 'You march on.'; } }; };

  // ================================================================ road events
  EV.wounded_knight = {
    title: 'The Fallen Rider', w: 8, min: 2, icon: 'question',
    text: 'A knight lies pinned beneath his slain destrier, armor rent, one gauntlet still locked around a broken lance. He is breathing. His purse is heavy.',
    choices: function (g) {
      return [
        { label: 'Free him and bind his wounds', hint: '-25 gold. A scarred Knight joins you.', dis: g.run.gold < 25 ? 'Not enough gold' : space(g) < 1 ? 'No room in the squad' : null,
          go: function (g) { g.run.gold -= 25; const u = g.addRecruit('knight', 1, true, { scar: 0.4 }); return u.name + ' swears his sword to your banner. He will need time - and care - to be whole again.'; } },
        { label: 'Take the purse', hint: '+gold. Someone will be ashamed of it.', go: function (g) { const got = g.addGold(45 + 3 * N(g)); const a = afflictUnits(g, 1, 'shaken'); return 'You take ' + got + ' gold and leave him to the crows. ' + names(a) + ' cannot stop looking back.'; } },
        leave('Leave him', 'Not your war. Not your wounded.'),
      ];
    },
  };
  EV.abandoned_cart = {
    title: 'The Abandoned Cart', w: 10, icon: 'cart',
    text: 'A merchant\'s cart sits axle-deep in the ditch. No horse. No merchant. An iron-banded strongbox is chained to the bed.',
    choices: function () {
      return [
        { label: 'Search the cart', hint: 'A little gold, no risk.', go: function (g) { return 'You find ' + g.addGold(22 + 3 * N(g)) + ' gold sewn into the seat cushion.'; } },
        { label: 'Break open the strongbox', hint: '55%: a purse of gold. 45%: it is trapped.', go: function (g) {
          if (g.run.rng.chance(0.55)) { return 'The lock gives. Inside, wrapped in oilcloth: ' + purse(g, 55 + 6 * N(g)) + '.'; }
          const us = randUnits(g, 2); for (const u of us) { scarUnit(g, u, 0.15); g.sim.afflict(u, 'arm'); }
          return 'A spring-blade scythes out of the lid. ' + names(us.map(u => u.name)) + ' are badly cut.';
        } },
        leave(),
      ];
    },
  };
  EV.deserters = {
    title: 'Deserters', w: 8, icon: 'question',
    text: 'Three men in the muddied colours of some lord\'s levy step out of the treeline with their hands raised. They are hungry, frightened, and armed.',
    choices: function (g) {
      return [
        { label: 'Take them in', hint: 'Up to 2 Militia join for free.', dis: space(g) < 1 ? 'No room in the squad' : null, go: function (g) { const k = Math.min(2, space(g)); for (let i = 0; i < k; i++) g.addRecruit('militia', 1, true); return k + ' of them fall in at the back of the column. The third slips away in the night.'; } },
        { label: 'Shake them down', hint: '+gold.', go: function (g) { return 'They hand over ' + g.addGold(28 + 2 * N(g)) + ' gold and run.'; } },
        { label: 'Drill the best of them', hint: '-20 gold. One Militia joins, his arms tempered twice.', dis: g.run.gold < 20 ? 'Not enough gold' : space(g) < 1 ? 'No room in the squad' : null, go: function (g) { g.run.gold -= 20; const u = g.addRecruit('militia', 1, true, { forge: 2 }); return u.name + ' turns out to have a soldier in him after all.'; } },
      ];
    },
  };
  EV.witch = {
    title: 'The Hedge Witch', w: 8, icon: 'question',
    text: 'Smoke curls from a hut on chicken-bone stilts. The woman inside does not look up from her cauldron. "Everything costs," she says. "Choose what you pay with."',
    choices: function (g) {
      return [
        { label: 'Buy a draught of iron', hint: '-30 gold. A random unit is tempered (+10% damage, +10% max health, +6 armor).', dis: g.run.gold < 30 ? 'Not enough gold' : null, go: function (g) { g.run.gold -= 30; const c = g.run.roster.filter(u => (u.forge || 0) < 3); if (!c.length) return 'It does nothing your smiths have not already done.'; const u = g.run.rng.pick(c); g.temper(u); return u.name + ' drinks, retches, and stands up harder than before.'; } },
        { label: 'Pay in blood', hint: 'A random unit is scarred (25%). All units gain +3% max health forever.', go: function (g) { const u = randUnits(g, 1)[0]; scarUnit(g, u, 0.25); bless(g, 'hp', 0.03); return 'She opens ' + u.name + '\'s palm with a bone knife and fills a bowl. What the others drink from it, they do not forget.'; } },
        { label: 'Buy her remedy', hint: '-35 gold. Cure every affliction in the squad.', dis: g.run.gold < 35 ? 'Not enough gold' : null, go: function (g) { g.run.gold -= 35; cureAll(g); return 'Bitter tea, a muttered word, and a dozen old hurts loosen their grip.'; } },
        leave(),
      ];
    },
  };
  EV.plague_village = {
    title: 'The Sick Village', w: 7, min: 1, icon: 'cross',
    text: 'Yellow rags hang from every door. A child watches you from a window, too weak to wave.',
    choices: function (g) {
      return [
        { label: 'Share your supplies', hint: '-35 gold. The squad mends 30% of its scars; gain 2 Bandages.', dis: g.run.gold < 35 ? 'Not enough gold' : null, go: function (g) { g.run.gold -= 35; mendAll(g, 0.3); g.addCons('bandage', 2); return 'The village healer, grey with exhaustion, insists on tending your wounded in return.'; } },
        { label: 'Loot the empty houses', hint: '+gold. Three units fall ill.', go: function (g) { const got = g.addGold(65 + 5 * N(g)); const a = afflictUnits(g, 3, 'venom'); return 'You take ' + got + ' gold from the dead. By nightfall ' + names(a) + ' are coughing.'; } },
        leave('Pass by quickly'),
      ];
    },
  };
  EV.toll_bridge = {
    title: 'The Toll Bridge', w: 8, min: 1, icon: 'skull',
    text: 'Armed men lounge on the only bridge for leagues. Their leader smiles with too many teeth. "Toll\'s a fifth of what you carry."',
    choices: function (g) {
      const toll = Math.max(12, Math.round(g.run.gold * 0.2));
      return [
        { label: 'Pay the toll', hint: '-' + toll + ' gold.', dis: g.run.gold < toll ? 'Not enough gold' : null, go: function (g) { g.run.gold -= toll; return 'They wave you through, counting your coin.'; } },
        { label: 'Cut your way across', hint: 'Fight now. Winner takes the toll-chest.', go: function (g) {
          g.fight = { type: 'warband', mul: 0.42, gold: 0.5 };
          g.panels.splice(1, 0, g.makeReward('The Toll-Chest', 'The bridge is yours, and so is everything they took from better travellers.', [{ kind: 'gold', amt: 45 + 7 * N(g) }, { kind: 'mend', amt: 0.5 }, g.renownMaxed() ? { kind: 'gold', amt: 70 + 9 * N(g) } : { kind: 'renown', amt: 3 }]));
          return 'You draw steel. So do they.';
        } },
        { label: 'Stare them down', hint: 'Needs a squad of 10 or more.', dis: g.run.roster.length < 10 ? 'Your squad is too small to frighten them' : null, go: function () { return 'They look at the length of your column, and remember somewhere else to be.'; } },
      ];
    },
  };
  EV.gambling = {
    title: 'The Devil\'s Dice', w: 6, min: 2, icon: 'coin',
    text: 'A gentleman in a red coat sits at a folding table in the middle of the road, shuffling knucklebones. "A wager, commander? I accept coin. I prefer... other things."',
    choices: function (g) {
      return [
        { label: 'Wager 40 gold', hint: '48%: win 80.', dis: g.run.gold < 40 ? 'Not enough gold' : null, go: function (g) { g.run.gold -= 40; if (g.run.rng.chance(0.48)) { g.run.gold += 80; g.run.goldEarned += 40; return 'The bones fall your way. He pays with a smile that says he will see you again.'; } return 'Snake eyes. He pockets your gold and tips his hat.'; } },
        { label: 'Wager a soul', hint: '50%: a relic. 50%: a random soldier dies.', dis: g.run.roster.length < 3 ? 'He wants more to choose from' : null, go: function (g) {
          if (g.run.rng.chance(0.5)) { const id = g.randomRelic(null, 1)[0]; g.addRelic(id, true); return 'You win. He slides something across the table: ' + G.RELICS[id].name + '. "Enjoy it," he says. "While you can."'; }
          const u = randUnits(g, 1)[0]; const nm = u.name + ' the ' + u.def.name; killUnit(g, u);
          return 'You lose. ' + nm + ' simply stops, mid-step, and folds to the ground.';
        } },
        leave('Walk around him'),
      ];
    },
  };
  EV.lost_company = {
    title: 'The Lost Company', w: 3, min: 6, icon: 'target',
    text: 'A dozen soldiers in the colours of a dead lord sit by the road with their banner furled. They are not for hire - but they would march under a name worth following.',
    choices: function (g) {
      const price = 160 + 25 * N(g), full = g.cap >= G.BAL.MAX_CAP;
      return [
        { label: 'Take their banner beside yours', hint: '-' + price + ' gold. +1 squad capacity, for good.', dis: full ? 'Your banner can hold no more' : g.run.gold < price ? 'Not enough gold' : null, go: function (g) { g.run.gold -= price; g.run.capExtra = (g.run.capExtra || 0) + 1; return 'Their sergeant ties the old colours under yours. There is room for one more in the column now.'; } },
        { label: 'Hear their story', hint: 'All units gain +2% max health forever.', go: function (g) { bless(g, 'hp', 0.02); return 'It is a long story, and a bad one. Your soldiers march closer together afterwards.'; } },
        leave('March on'),
      ];
    },
  };
  EV.veteran = {
    title: 'The Old Sergeant', w: 8, icon: 'target',
    text: 'A one-eyed veteran is teaching farm boys to hold a spear wall. He looks over your column the way a butcher looks at a cow.',
    choices: function (g) {
      return [
        { label: 'Pay for a day of drill', hint: '-35 gold. All units deal +3% damage forever.', dis: g.run.gold < 35 ? 'Not enough gold' : null, go: function (g) { g.run.gold -= 35; bless(g, 'dmg', 0.03); return 'By dusk your soldiers hate him. By dawn they are better.'; } },
        { label: 'Hire him', hint: '-80 gold. A Swordsman joins, his arms tempered twice.', dis: g.run.gold < 80 ? 'Not enough gold' : space(g) < 1 ? 'No room in the squad' : null, go: function (g) { g.run.gold -= 80; const u = g.addRecruit('swordsman', 1, true, { forge: 2 }); return u.name + ' spits, shoulders his pack, and takes a place in the front rank without being told.'; } },
        { label: 'Share his fire', hint: 'The squad mends 12% of its scars.', go: function (g) { mendAll(g, 0.12); return 'He knows a few things about keeping wounds clean.'; } },
      ];
    },
  };
  EV.cursed_chest = {
    title: 'The Whispering Chest', w: 6, min: 2, icon: 'altar',
    text: 'A chest of black iron sits alone on a hilltop, ringed by dead grass. It is whispering your name.',
    choices: function () {
      return [
        { label: 'Open it', hint: 'A cursed relic - great power with a lasting price - and gold.', go: function (g) { const id = g.randomRelic(G.CURSED_POOL, 1)[0]; g.addRelic(id, true); const got = g.addGold(40 + 5 * N(g)); return 'Inside: ' + got + ' gold, and ' + G.RELICS[id].name + '. ' + G.RELICS[id].desc; } },
        leave('Leave it shut', 'The whispering follows you for a mile, then stops.'),
      ];
    },
  };
  EV.fey_ring = {
    title: 'The Fey Ring', w: 6, min: 2, icon: 'shrine',
    text: 'A perfect ring of pale mushrooms. The air inside it shimmers like heat over a forge. Something in there is laughing.',
    choices: function (g) {
      const c = g.run.roster.filter(u => u.def.tier >= 1 && u.def.tier <= 3);
      return [
        { label: 'Send someone in', hint: 'A random soldier is remade as something greater.', dis: c.length ? null : 'No one suitable', go: function (g) {
          const c2 = g.run.roster.filter(u => u.def.tier >= 1 && u.def.tier <= 3); const u = g.run.rng.pick(c2); const old = u.def.name;
          g.transform(u, unitOfTier(g, u.def.tier + 1, u.def.id)); g.sim.recalcTeam();
          return u.name + ' the ' + old + ' steps in. What steps out is ' + u.name + ' the ' + u.def.name + '.';
        } },
        { label: 'Dance with them', hint: '-20 gold. The squad mends 25% of its scars.', dis: g.run.gold < 20 ? 'Not enough gold' : null, go: function (g) { g.run.gold -= 20; mendAll(g, 0.25); return 'You wake at dawn, lighter of purse and somehow rested.'; } },
        leave(),
      ];
    },
  };
  EV.refugees = {
    title: 'Refugees', w: 7, icon: 'question',
    text: 'A column of the dispossessed shuffles past the other way. A boy of fourteen breaks from it and runs alongside your banner.',
    choices: function (g) {
      return [
        { label: 'Give them coin; take the boy as a squire', hint: '-30 gold. A Squire joins.', dis: g.run.gold < 30 ? 'Not enough gold' : space(g) < 1 ? 'No room in the squad' : null, go: function (g) { g.run.gold -= 30; const u = g.addRecruit('militia', 1, true); return u.name + ' cannot lift a sword properly yet. Give him time.'; } },
        { label: 'Press the able-bodied', hint: 'A Militia joins for free.', dis: space(g) < 1 ? 'No room in the squad' : null, go: function (g) { const u = g.addRecruit('militia', 1, true); return u.name + ' did not volunteer, exactly.'; } },
        leave('Keep marching'),
      ];
    },
  };
  EV.tomb = {
    title: 'The Open Barrow', w: 7, min: 2, icon: 'skull',
    text: 'A burial mound, its seal-stone cracked and rolled aside. Cold air breathes out of the dark. Something glints far below.',
    choices: function () {
      return [
        { label: 'Delve deep', hint: '55%: a relic. 45%: two soldiers are cursed and scarred.', go: function (g) {
          if (g.run.rng.chance(0.55)) { const id = g.randomRelic(null, 1)[0]; g.addRelic(id, true); return 'Past the bones of other robbers you find it: ' + G.RELICS[id].name + '.'; }
          const us = randUnits(g, 2); for (const u of us) { scarUnit(g, u, 0.12); g.sim.afflict(u, 'cursed'); }
          return 'The dead were not finished with their treasure. ' + names(us.map(u => u.name)) + ' come out grey-faced and wrong.';
        } },
        { label: 'Take what lies near the entrance', hint: 'A little gold, no risk.', go: function (g) { return 'Grave-goods of the lesser dead: ' + g.addGold(32 + 4 * N(g)) + ' gold.'; } },
        leave(),
      ];
    },
  };
  EV.dragon_nest = {
    title: 'The Scorched Hollow', w: 5, min: 6, icon: 'fire', cond: function (g) { return !g.hasRelic('dragon_egg'); },
    text: 'A crater of fused glass. At its centre, in a nest of charred ribs, sits a single egg the size of a barrel. It is warm. The mother is not here. Yet.',
    choices: function () {
      return [
        { label: 'Take the egg', hint: 'Dragon Egg: hatches into a Dragon after 8 stages. Hunters track you for 3 stages.', go: function (g) { g.addRelic('dragon_egg', true); g.run.mods.ambush = 3; return 'It takes four soldiers to lift. Somewhere above the clouds, something screams.'; } },
        { label: 'Sell the location to a collector', hint: '+gold.', go: function (g) { return 'A discreet man pays ' + g.addGold(85 + 5 * N(g)) + ' gold for a map and asks no questions.'; } },
        leave(),
      ];
    },
  };
  EV.mercenary = {
    title: 'The Sellsword Captain', w: 7, min: 3, icon: 'tent',
    init: function (g, poi) { const n = N(g); poi.d.unit = unitOfTier(g, n >= 12 && g.run.rng.chance(0.5) ? 4 : 3); },
    text: function (g, poi) { const d = G.UNITS[poi.d.unit]; return 'A mercenary company is breaking camp. Its captain offers you one of his best - a ' + d.name + ' - "at a price your gold can meet now, or your word can meet later."'; },
    choices: function (g, poi) {
      const d = G.UNITS[poi.d.unit], now = Math.round(d.cost * 0.8), later = Math.round(d.cost * 1.4);
      return [
        { label: 'Pay now', hint: '-' + now + ' gold (20% off). The ' + d.name + ' joins.', dis: g.run.gold < now ? 'Not enough gold' : space(g) < 1 ? 'No room in the squad' : null, go: function (g) { g.run.gold -= now; const u = g.addRecruit(d.id, 1, true); return u.name + ' the ' + d.name + ' signs on.'; } },
        { label: 'Hire on credit', hint: 'Joins now. Owe ' + later + ' gold in 4 stages - or the collectors come.', dis: g.run.debt ? 'You already owe a debt' : space(g) < 1 ? 'No room in the squad' : null, go: function (g) { g.run.debt = { amt: later, due: N(g) + 4 }; const u = g.addRecruit(d.id, 1, true); return u.name + ' the ' + d.name + ' signs on. The captain\'s clerk writes your name in a ledger, slowly.'; } },
        leave('Decline'),
      ];
    },
  };
  EV.well = {
    title: 'The Wishing Well', w: 7, icon: 'shrine',
    text: 'An old stone well, its rim worn smooth by a thousand hopeful hands. Coins glitter far below the black water.',
    choices: function (g) {
      return [
        { label: 'Toss a coin', hint: '-5 gold. A small blessing, perhaps.', dis: g.run.gold < 5 ? 'Not enough gold' : null, go: function (g) { g.run.gold -= 5; const r = g.run.rng.next(); if (r < 0.3) { bless(g, 'as', 0.01); return 'Your soldiers stand a little straighter.'; } if (r < 0.6) { mendAll(g, 0.1); return 'Old aches fade.'; } if (r < 0.8) { return 'Something bumps the bucket: ' + g.addGold(22) + ' gold.'; } return 'Plink. Nothing.'; } },
        { label: 'Empty your purse into it', hint: '-80 gold. 60%: a relic.', dis: g.run.gold < 80 ? 'Not enough gold' : null, go: function (g) { g.run.gold -= 80; if (g.run.rng.chance(0.6)) { const id = g.randomRelic(null, 1)[0]; g.addRelic(id, true); return 'The water boils, and the bucket rises on its own. In it: ' + G.RELICS[id].name + '.'; } return 'The well accepts your offering in silence.'; } },
        { label: 'Climb down', hint: 'Gain a purse of gold. The climber is hurt.', go: function (g) { const u = randUnits(g, 1)[0]; g.sim.afflict(u, 'limp'); return u.name + ' comes up with ' + purse(g, 60 + 7 * N(g)) + ' and a badly twisted leg.'; } },
        leave(),
      ];
    },
  };
  EV.tourney = {
    title: 'The Village Tourney', w: 6, min: 1, icon: 'target',
    text: 'Bunting, ale, and a roped-off ring. The local champion - a blacksmith with arms like hams - is calling for challengers.',
    choices: function (g) {
      const b = best(g), ch = Math.min(0.9, 0.55 + 0.1 * (b.forge || 0));
      return [
        { label: 'Enter ' + b.name, hint: Math.round(ch * 100) + '%: gold and glory. Otherwise a maimed arm.', go: function (g) {
          if (g.run.rng.chance(ch)) { const got = g.addGold(70 + 5 * N(g)); return b.name + ' puts the smith on his back in the third round. Purse: ' + got + ' gold.'; }
          g.sim.afflict(b, 'arm'); return b.name + ' is carried out of the ring.';
        } },
        { label: 'Watch and rest', hint: 'The squad mends 8% of its scars.', go: function (g) { mendAll(g, 0.08); return 'A day without marching. It helps.'; } },
      ];
    },
  };
  EV.caravan = {
    title: 'The Frightened Caravan', w: 6, min: 2, icon: 'cart',
    text: 'A spice caravan waits at the crossroads, afraid to go on alone. The master wrings his hands. "Escort us one stage. I pay on arrival. Well."',
    choices: function (g) {
      const pay = 90 + 9 * N(g);
      return [
        { label: 'Take the contract', hint: 'Next stage: +25% enemies. On arrival: ' + pay + ' gold.', dis: g.run.mods.escort > 0 ? 'Already under contract' : null, go: function (g) { g.run.mods.escort = 1; g.run.mods.escortPay = pay; return 'The wagons fall in behind your rear rank. Everything with teeth for ten leagues can smell the spice.'; } },
        leave('Decline'),
      ];
    },
  };
  EV.comet = {
    title: 'The Red Comet', w: 5, min: 3, icon: 'star',
    text: 'A bloody smear across the night sky. Wolves howl at it. So do worse things. Your soldiers watch it and feel their palms itch for a hilt.',
    choices: function () {
      return [
        { label: 'March beneath it', hint: 'Next 3 stages: 20% more enemies, 50% more gold.', go: function (g) { g.run.mods.comet = 3; return 'The whole land seems to rise against you - and to carry its wealth in its teeth.'; } },
        leave('Wait for it to pass', 'You make camp until the sky is clean.'),
      ];
    },
  };
  EV.alchemist = {
    title: 'The Hermit Alchemist', w: 7, min: 1, icon: 'question',
    text: 'His eyebrows are gone and his hut is on fire, a little. He seems delighted to have visitors.',
    choices: function (g) {
      return [
        { label: 'Buy a field kit', hint: '-45 gold. 2 Bandages, an Elixir of Purity and a Healing Scroll.', dis: g.run.gold < 45 ? 'Not enough gold' : null, go: function (g) { g.run.gold -= 45; g.addCons('bandage', 2); g.addCons('elixir', 1); g.addCons('draught', 1); return 'He throws in a jar of something green "for luck". You bury it.'; } },
        { label: 'Volunteer a test subject', hint: '50%: tempered twice (+20% damage, +20% max health, +12 armor). 50%: hexed and maimed.', go: function (g) {
          const u = randUnits(g, 1)[0];
          if (g.run.rng.chance(0.5)) { g.temper(u, 2); return u.name + ' drinks the blue one. For a moment their eyes glow. Then they smile.'; }
          g.sim.afflict(u, 'hexed'); g.sim.afflict(u, 'arm'); return u.name + ' drinks the blue one. It should have been the red one.';
        } },
        leave(),
      ];
    },
  };
  EV.fallen_shade = {
    title: 'A Familiar Shade', w: 7, min: 3, icon: 'shrine', cond: function (g) { return g.run.fallen.length > 0; },
    text: function (g) { const f = g.run.fallen[g.run.fallen.length - 1]; return 'At the crossroads stands the shade of ' + f.name + ' the ' + G.UNITS[f.type].name + ', pale as breath on glass. "Commander," it says. "I was not done."'; },
    choices: function (g) {
      const f = g.run.fallen[g.run.fallen.length - 1], d = G.UNITS[f.type], price = Math.round(40 + (d.cost || 40) * 0.5);
      return [
        { label: 'Pay the ferryman\'s price', hint: '-' + price + ' gold. ' + f.name + ' returns, badly scarred.', dis: g.run.gold < price ? 'Not enough gold' : space(g) < 1 ? 'No room in the squad' : null, go: function (g) {
          g.run.gold -= price; g.run.fallen.pop();
          g.addRecruit(f.type, 1, true, { name: f.name, scar: 0.4, forge: f.forge || 0 });
          return f.name + ' draws a long, shuddering breath, and takes their old place in the ranks.';
        } },
        { label: 'Ask its blessing', hint: 'All units gain +3% max health forever.', go: function (g) { bless(g, 'hp', 0.03); return '"Then remember me well." The shade salutes, and is gone.'; } },
        leave('Look away'),
      ];
    },
  };
  EV.smuggler = {
    title: 'The Smuggler', w: 6, min: 2, icon: 'cart',
    text: 'A man with a covered handcart and an honest face, which is how you know. "Genuine relic, commander. Don\'t ask of what."',
    choices: function (g) {
      const price = 80 + 3 * N(g);
      return [
        { label: 'Buy the mystery relic', hint: '-' + price + ' gold. Could be anything - blessed, cursed, or slow to ripen.', dis: g.run.gold < price ? 'Not enough gold' : null, go: function (g) {
          g.run.gold -= price;
          const pool = g.run.rng.chance(0.55) ? G.RELIC_POOL : g.run.rng.chance(0.5) ? G.CURSED_POOL : G.INVEST_POOL;
          const id = g.randomRelic(pool, 1)[0]; g.addRelic(id, true);
          return 'Under the cloth: ' + G.RELICS[id].name + '. ' + G.RELICS[id].desc;
        } },
        leave(),
      ];
    },
  };
  EV.prison_wagon = {
    title: 'The Prison Wagon', w: 6, min: 3, icon: 'skull',
    init: function (g, poi) { const n = N(g); poi.d.a = unitOfTier(g, n >= 10 ? 3 : 2); poi.d.b = unitOfTier(g, n >= 16 ? 3 : 2, poi.d.a); },
    text: 'An iron-barred wagon under heavy guard. Hands reach through the bars. "Free us and we fight for you!" The guards level their weapons.',
    choices: function (g, poi) {
      return [
        { label: 'Break it open', hint: 'Fight the guards now. A freed prisoner joins you.', go: function (g) {
          g.fight = { type: 'elite', mul: 0.45, gold: 0.35 };
          g.panels.splice(1, 0, g.makeReward('The Freed', 'Two of the prisoners can fight. You have room - and patience - for one. Or take the guards\' pay-chest.', [{ kind: 'unit', id: poi.d.a, level: 2 }, { kind: 'unit', id: poi.d.b, level: 2 }, { kind: 'gold', amt: 40 + 6 * N(g) }]));
          return 'No more words. Steel.';
        } },
        leave('Ride on', 'The hands withdraw. The wagon rolls on.'),
      ];
    },
  };

  // ================================================================ shrines
  EV.shrine_blood = {
    title: 'Shrine of the Red Mother', w: 0, icon: 'shrine',
    text: 'A basalt idol, its lap stained black. She gives strength to those who bleed for it.',
    choices: function (g) {
      const price = 60 + 4 * N(g);
      return [
        { label: 'Offer blood', pic: '&#9829;', col: '#ff8a80', sub: '+8% damage for every soldier, for the rest of the march', bad: 'Every soldier is scarred: -10% max health until mended', hint: 'Every unit is scarred (10%). All units deal +8% damage forever.', go: function (g) { scarAll(g, 0.1); g.run.bless.dmg += 0.08; g.refreshRelics(); return 'One by one they open their palms over the bowl. The idol\'s eyes are wet.'; } },
        { label: 'Offer a life', pic: '&#9760;', col: '#e8e0d0', sub: '+10% damage for every soldier, for the rest of the march', bad: dies(g), hint: 'Your weakest soldier dies. All units deal +10% damage forever.', dis: g.run.roster.length < 3 ? 'Too few to spare' : null, go: function (g) { const u = weakest(g); const nm = u.name + ' the ' + u.def.name; killUnit(g, u); bless(g, 'dmg', 0.1); return nm + ' walks to the altar without being asked. The rest of you will remember what you learned today.'; } },
        { label: 'Offer gold', pic: '&#9679;', col: '#f0c860', sub: '+6% damage for every soldier, for the rest of the march', cost: price, hint: '-' + price + ' gold. All units deal +6% damage forever.', dis: g.run.gold < price ? 'Not enough gold' : null, go: function (g) { g.run.gold -= price; bless(g, 'dmg', 0.06); return 'The coins sink into the bowl as if it were deeper than it looks.'; } },
      ];
    },
  };
  EV.shrine_mercy = {
    title: 'Shrine of the Lamp', w: 0, icon: 'cross',
    text: 'A white stone, a clear spring, a lamp that has never gone out. The air smells of clean linen.',
    choices: function (g) {
      const price = 55 + 4 * N(g);
      return [
        { label: 'Pray', hint: 'The squad mends 35% of its scars and each unit sheds one affliction.', go: function (g) { for (const u of g.run.roster) { g.sim.mend(u, 0.35); if (u.affl.length) u.affl.shift(); g.sim.recalc(u); u.hp = u.maxHp; } return 'The spring water is cold, and kind.'; } },
        { label: 'Leave a generous offering', hint: '-' + price + ' gold. Every unit is made whole.', dis: g.run.gold < price ? 'Not enough gold' : null, go: function (g) { g.run.gold -= price; for (const u of g.run.roster) g.fullMend(u); return 'Scars smooth. Curses lift. Your soldiers look years younger.'; } },
      ];
    },
  };
  EV.shrine_fortune = {
    title: 'Shrine of the Laughing Coin', w: 0, icon: 'coin',
    text: 'A grinning brass face with a slot for a mouth. It gives fair weight for whatever it is fed, and it never cheats.',
    choices: function (g) {
      return [
        { label: 'Feed it', pic: '&#9733;', col: '#f0c860', sub: '+1 renown, towards the next squad place', cost: 60, hint: '-60 gold. +1 renown.', dis: g.run.gold < 60 ? 'Not enough gold' : null, go: function (g) { g.run.gold -= 60; g.addRenown(1); return 'It laughs until the hills ring, and by morning the story is ahead of you on the road: +1 renown.'; } },
        { label: 'Buy its blessing', pic: '&#9829;', col: '#a9e0b2', sub: '+4% max health for every soldier, for the rest of the march', cost: 50, hint: '-50 gold. All units gain +4% max health forever.', dis: g.run.gold < 50 ? 'Not enough gold' : null, go: function (g) { g.run.gold -= 50; g.run.bless.hp += 0.04; g.refreshRelics(); return 'It swallows, and warmth settles into your bones and stays.'; } },
        { label: 'Hold out your hand', pic: '&#9679;', col: '#f0c860', sub: gain(g, 30 + 3 * N(g)), hint: 'About ' + (30 + 3 * N(g)) + ' gold.', go: function (g) { return 'It spits a neat stack of coin into your palm: ' + purse(g, 30 + 3 * N(g)) + '.'; } },
      ];
    },
  };
  EV.shrine_war = {
    title: 'Shrine of the Iron Father', w: 0, icon: 'anvil',
    text: 'A ring of rusted swords driven point-down into the earth. Soldiers have prayed here since before there were kings.',
    choices: function (g) {
      const price = 50 + 3 * N(g);
      return [
        { label: 'Keep the vigil', pic: '&#9790;', col: '#b8c8f0', sub: '+4% attack speed for every soldier, for the rest of the march', bad: 'Every soldier is scarred: -6% max health until mended', hint: 'Every unit is scarred (6%). All units attack 4% faster forever.', go: function (g) { scarAll(g, 0.06); bless(g, 'as', 0.04); return 'No sleep. No fire. At dawn they are harder, and more tired.'; } },
        { label: 'Swear the oath', pic: '&#9889;', col: '#f0c860', sub: '+6% attack speed for every soldier, for the rest of the march', cost: price, hint: '-' + price + ' gold. All units attack 6% faster forever.', dis: g.run.gold < price ? 'Not enough gold' : null, go: function (g) { g.run.gold -= price; g.run.bless.as += 0.06; g.refreshRelics(); return 'You leave your gold among the swords. Your soldiers\' hands feel lighter.'; } },
        { label: 'Blood the swords', pic: '&#9760;', col: '#e8e0d0', sub: '+8% attack speed for every soldier, for the rest of the march', bad: dies(g), hint: 'Your weakest soldier dies. All units attack 8% faster forever.', dis: g.run.roster.length < 3 ? 'Too few to spare' : null, go: function (g) { const u = weakest(g); const nm = u.name + ' the ' + u.def.name; killUnit(g, u); bless(g, 'as', 0.08); return nm + ' kneels among the swords. They are not rusted any more.'; } },
      ];
    },
  };

  // ================================================================ altar of pacts / lair / moneylender
  EV.altar = {
    title: 'Altar of Pacts', w: 0, icon: 'altar',
    init: function (g, poi) { const have = g.run.relics.map(r => r.id); poi.d.pacts = g.run.rng.sample(G.PACT_POOL.filter(id => have.indexOf(id) < 0), 3); },
    text: 'A slab of grey stone, older than the road. Those who swear here suffer first - and are repaid many times over, if they live to collect.',
    choices: function (g, poi) {
      const out = poi.d.pacts.map(function (id) {
        const d = G.RELICS[id];
        const m = /^Burden \((\d+) stages\): (.*?)\. Then: (.*?)\.?$/.exec(d.desc);
        return { label: d.name, relic: id, sub: m ? m[3].charAt(0).toUpperCase() + m[3].slice(1) : 'Pact', bad: m ? m[2] + ' for ' + m[1] + ' stages' : '', hint: d.desc, go: function (g) { g.addRelic(id, true); return 'The stone drinks your oath. ' + d.desc; } };
      });
      return out;
    },
  };
  EV.lair = {
    title: 'The Monster\'s Lair', w: 0, icon: 'skull',
    text: 'Gnawed bones, a reek of old blood, and - deeper in - the unmistakable gleam of a hoard. Whatever lives here is home.',
    choices: function (g) {
      const loot = 50 + 6 * N(g);
      return [
        { label: 'Attack the lair', pic: '&#9876;', col: '#ffb0a0', sub: 'Choose a relic or gold', bad: 'Fight a champion', hint: 'Fight a champion and its pack now. Reward: choose a relic.', go: function (g) {
          g.fight = { type: 'elite', mul: 0.6, gold: 0.4 };
          const rel = g.randomRelic(null, 2);
          g.panels.splice(1, 0, g.makeReward('The Hoard', 'The beast is dead. Its hoard is yours - what you can carry of it.', [{ kind: 'relic', id: rel[0] }, { kind: 'relic', id: rel[1] }, { kind: 'gold', amt: 80 + 10 * N(g) }]));
          return 'You form up and advance into the dark.';
        } },
        { label: 'Wake the whole den', pic: '&#9760;', col: '#e8e0d0', sub: 'Choose 1 of 3 relics', bad: 'A far larger fight', hint: 'Fight a champion and a far larger pack now. Reward: choose one of three relics.', go: function (g) {
          g.fight = { type: 'elite', mul: 1, gold: 0.6 };
          const rel = g.randomRelic(null, 3);
          g.panels.splice(1, 0, g.makeReward('The Hoard', 'The den is silent. All of its hoard is yours - what you can carry of it.', rel.map(function (id) { return { kind: 'relic', id: id }; })));
          return 'You beat your shields until the whole hill answers.';
        } },
        { label: 'Rob it quietly', pic: '&#9679;', col: '#f0c860', sub: gain(g, loot), bad: '2 random soldiers are scarred: -15% max health until mended', hint: 'About ' + loot + ' gold. Two soldiers are scarred (15%).', go: function (g) { for (const u of randUnits(g, 2)) scarUnit(g, u, 0.15); return 'In and out with ' + purse(g, loot) + ', and something\'s claws across two backs.'; } },
      ];
    },
  };
  EV.moneylender = {
    title: 'The Moneylender', w: 0, icon: 'coin',
    text: 'A fat man under a parasol, flanked by four guards and a clerk. "Gold grows, commander, if you are patient. Or it can arrive early, if you are not."',
    choices: function (g) {
      return [
        { label: 'Invest 50', pic: '&#9679;', col: '#9ce0a4', sub: '100 gold in 4 stages', cost: 50, hint: 'Receive 100 gold in 4 stages.', dis: g.run.invest ? 'You already hold an investment' : g.run.gold < 50 ? 'Not enough gold' : null, go: function (g) { g.run.gold -= 50; g.run.invest = { amt: 100, due: N(g) + 4 }; return 'The clerk writes. "A pleasure."'; } },
        { label: 'Invest 120', pic: '&#9679;', col: '#9ce0a4', sub: '270 gold in 5 stages', cost: 120, hint: 'Receive 270 gold in 5 stages.', dis: g.run.invest ? 'You already hold an investment' : g.run.gold < 120 ? 'Not enough gold' : null, go: function (g) { g.run.gold -= 120; g.run.invest = { amt: 270, due: N(g) + 5 }; return 'The clerk writes. "A great pleasure."'; } },
        { label: 'Borrow 100', pic: '&#9679;', col: '#ff9a94', sub: '+100 gold now', bad: 'Owe 150 in 4 stages', hint: 'Owe 150 gold in 4 stages - or the collectors come.', dis: g.run.debt ? 'You already owe a debt' : null, go: function (g) { g.run.gold += 100; g.run.debt = { amt: 150, due: N(g) + 4 }; return 'The gold is warm from his hand. His smile is not.'; } },
      ];
    },
  };

  // ================================================================ plumbing
  P.makeEventPoi = function (id) {
    const poi = { type: 'event', ev: id, result: null, done: false, d: {} };
    if (EV[id].init) EV[id].init(this, poi);
    return poi;
  };
  P.pickEvent = function () {
    const run = this.run, n = run.legsDone, self = this;
    let ids = Object.keys(EV).filter(function (id) { const e = EV[id]; return e.w > 0 && n >= (e.min || 0) && (!e.cond || e.cond(self)) && run.usedEvents.indexOf(id) < 0; });
    if (!ids.length) { run.usedEvents = []; ids = ['abandoned_cart', 'veteran', 'well']; }
    const id = run.rng.weighted(ids, function (i) { return EV[i].w; });
    run.usedEvents.push(id);
    if (run.usedEvents.length > 14) run.usedEvents.shift();
    return id;
  };
  P.eventInfo = function (poi) {
    const e = EV[poi.ev];
    return { title: e.title, icon: e.icon || 'question', text: typeof e.text === 'function' ? e.text(this, poi) : e.text, choices: e.choices(this, poi) };
  };
  // shrines, the altar, the lair and the moneylender are an offer, not a halt: the roads onward stand open beside their three choices
  G.freeEvent = function (ev) { return ev === 'altar' || ev === 'lair' || ev === 'moneylender' || (ev || '').indexOf('shrine_') === 0; };
  P.eventChoose = function (poi, i) {
    if (poi.done) return false;
    const c = EV[poi.ev].choices(this, poi)[i];
    if (!c || c.dis) return false;
    poi.result = c.go(this, poi) || 'You march on.';
    poi.done = true;
    this.save();
    return true;
  };
})(typeof window !== 'undefined' ? window : globalThis);
