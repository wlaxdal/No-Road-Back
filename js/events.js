// NO ROAD BACK - road events, shrines, pacts, the moneylender. Extends G.Game. Headless-safe.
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
  function mendAll(g, f) { for (const u of g.run.roster) { g.sim.mend(u, f); u.hp = u.maxHp; } }
  function cureAll(g) { for (const u of g.run.roster) { u.affl.length = 0; g.sim.recalc(u); u.hp = u.maxHp; } }
  function bless(g, k, amt) { g.run.bless[k] = (g.run.bless[k] || 0) + amt; g.run.blessN = (g.run.blessN || 0) + 1; g.refreshRelics(); }      // (blessN: how many were earned, the number on the star)
  function randUnits(g, n) { return g.run.rng.sample(g.run.roster, Math.min(n, g.run.roster.length)); }
  function afflictUnits(g, n, id) { const out = []; for (const u of randUnits(g, n)) if (g.sim.afflict(u, id)) out.push(u.name); return out; }
  function names(a) { return a.length ? a.join(', ') : 'No one'; }
  function unitOfTier(g, t, not) {
    const ids = G.RECRUITABLE.filter(id => G.UNITS[id].tier === t && id !== not);
    return g.run.rng.pick(ids);
  }
  function best(g) { let b = g.run.roster[0]; for (const u of g.run.roster) if ((u.forge || 0) * 1000 + u.maxHp > (b.forge || 0) * 1000 + b.maxHp) b = u; return b; }
  function dies() { return 'A soldier of your choice dies'; }
  function sacOk(g, u) { return !!u && !u.dead && !u.temp && !u.summon && g.run.roster.indexOf(u) >= 0; }
  function weakest(g) { let b = null; for (const u of g.run.roster) if (!u.temp && (!b || (u.def.cost || 0) < (b.def.cost || 0))) b = u; return b; }
  function killUnit(g, u) {
    g.run.lost++;
    g.run.fallen.push({ name: u.name, type: u.def.id, level: u.level, leg: Math.max(0, g.run.legsDone - 1), forge: u.forge, mt: u.mt || null, bn: g.run.battleN || 0 });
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
        { label: 'Buy a draught of iron', hint: '-30 gold. A random unit is tempered (+10% attack damage, +10% max health, +6 armor).', dis: g.run.gold < 30 ? 'Not enough gold' : null, go: function (g) { g.run.gold -= 30; const c = g.run.roster.filter(u => (u.forge || 0) < 3); if (!c.length) return 'It does nothing your smiths have not already done.'; const u = g.run.rng.pick(c); g.temper(u); return u.name + ' drinks, retches, and stands up harder than before.'; } },
        { label: 'Pay in blood', hint: 'A random unit is scarred (25%). +3% max health, permanent.', go: function (g) { const u = randUnits(g, 1)[0]; scarUnit(g, u, 0.25); bless(g, 'hp', 0.03); return 'She opens ' + u.name + '\'s palm with a bone knife and fills a bowl. What the others drink from it, they do not forget.'; } },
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
          g.panels.splice(1, 0, g.makeReward('The Toll-Chest', 'The bridge is yours, and so is everything they took from better travellers.', [{ kind: 'gold', amt: 45 + 7 * N(g) }, { kind: 'mend', amt: 0.5 }]));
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
      return [
        { label: 'Hear their story', hint: '+2% max health, permanent.', go: function (g) { bless(g, 'hp', 0.02); return 'It is a long story, and a bad one. Your soldiers march closer together afterwards.'; } },
        leave('March on'),
      ];
    },
  };
  EV.veteran = {
    title: 'The Old Sergeant', w: 8, icon: 'target',
    text: 'A one-eyed veteran is teaching farm boys to hold a spear wall. He looks over your column the way a butcher looks at a cow.',
    choices: function (g) {
      return [
        { label: 'Pay for a day of drill', hint: '-35 gold. +3% attack damage, permanent.', dis: g.run.gold < 35 ? 'Not enough gold' : null, go: function (g) { g.run.gold -= 35; bless(g, 'dmg', 0.03); return 'By dusk your soldiers hate him. By dawn they are better.'; } },
        { label: 'Hire him', hint: '-80 gold. A Swordsman joins, his arms tempered twice.', dis: g.run.gold < 80 ? 'Not enough gold' : space(g) < 1 ? 'No room in the squad' : null, go: function (g) { g.run.gold -= 80; const u = g.addRecruit('swordsman', 1, true, { forge: 2 }); return u.name + ' spits, shoulders his pack, and takes a place in the front rank without being told.'; } },
        { label: 'Share his fire', hint: 'The squad mends 12% of its scars.', go: function (g) { mendAll(g, 0.12); return 'He knows a few things about keeping wounds clean.'; } },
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
  EV.mercenary = {
    title: 'The Sellsword Captain', w: 7, min: 3, icon: 'tent',
    init: function (g, poi) { const n = N(g); poi.d.unit = unitOfTier(g, n >= 12 && g.run.rng.chance(0.5) ? 4 : 3); },
    text: function (g, poi) { const d = G.UNITS[poi.d.unit]; return 'A mercenary company is breaking camp. Its captain offers you one of his best - a ' + d.name + ' - "at a price your gold can meet now, or your word can meet later."'; },
    choices: function (g, poi) {
      const d = G.UNITS[poi.d.unit], now = Math.round(d.cost * 0.8), later = Math.round(d.cost * 1.4);
      return [
        { label: 'Pay now', hint: '-' + now + ' gold (20% off). The ' + d.name + ' joins.', dis: g.run.gold < now ? 'Not enough gold' : space(g) < G.placesOf(d) ? 'No room in the squad' : null, go: function (g) { g.run.gold -= now; const u = g.addRecruit(d.id, 1, true); return u.name + ' the ' + d.name + ' signs on.'; } },
        { label: 'Hire on credit', hint: 'Joins now. Owe ' + later + ' gold in 4 roads - or the collectors come.', dis: space(g) < G.placesOf(d) ? 'No room in the squad' : null, go: function (g) { g.addDebt(later, 4); const u = g.addRecruit(d.id, 1, true); return u.name + ' the ' + d.name + ' signs on. The captain\'s clerk writes your name in a ledger, slowly.'; } },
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
    text: 'A spice caravan waits at the crossroads, afraid to go on alone. The master wrings his hands. "Escort us one road. I pay on arrival. Well."',
    choices: function (g) {
      const pay = 90 + 9 * N(g);
      return [
        { label: 'Take the contract', hint: 'Next road: +25% enemies. On arrival: ' + pay + ' gold.', dis: g.run.mods.escort > 0 ? 'Already under contract' : null, go: function (g) { g.run.mods.escort = 1; g.run.mods.escortPay = pay; return 'The wagons fall in behind your rear rank. Everything with teeth for ten leagues can smell the spice.'; } },
        leave('Decline'),
      ];
    },
  };
  EV.comet = {
    title: 'The Red Comet', w: 5, min: 3, icon: 'star',
    text: 'A bloody smear across the night sky. Wolves howl at it. So do worse things. Your soldiers watch it and feel their palms itch for a hilt.',
    choices: function () {
      return [
        { label: 'March beneath it', hint: 'Next 3 roads: 20% more enemies, 50% more gold.', go: function (g) { g.run.mods.comet = 3; return 'The whole land seems to rise against you - and to carry its wealth in its teeth.'; } },
        leave('Wait for it to pass', 'You make camp until the sky is clean.'),
      ];
    },
  };
  EV.alchemist = {
    title: 'The Hermit Alchemist', w: 7, min: 1, icon: 'question',
    text: 'His eyebrows are gone and his hut is on fire, a little. He seems delighted to have visitors.',
    choices: function (g) {
      return [
        { label: 'Buy a field kit', hint: '-45 gold. 3 Bandages and a Healing Scroll.', dis: g.run.gold < 45 ? 'Not enough gold' : null, go: function (g) { g.run.gold -= 45; g.addCons('bandage', 3); g.addCons('draught', 1); return 'He throws in a jar of something green "for luck". You bury it.'; } },
        { label: 'Volunteer a test subject', hint: '50%: tempered twice (+20% attack damage, +20% max health, +12 armor). 50%: hexed and maimed.', go: function (g) {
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
        { label: 'Pay the ferryman\'s price', hint: '-' + price + ' gold. ' + f.name + ' returns, badly scarred.', dis: g.run.gold < price ? 'Not enough gold' : space(g) < G.placesOf(d) ? 'No room in the squad' : null, go: function (g) {
          g.run.gold -= price; g.run.fallen.pop();
          g.addRecruit(f.type, 1, true, { name: f.name, scar: 0.4, forge: f.forge || 0 });
          return f.name + ' draws a long, shuddering breath, and takes their old place in the ranks.';
        } },
        { label: 'Ask its blessing', hint: '+3% max health, permanent.', go: function (g) { bless(g, 'hp', 0.03); return '"Then remember me well." The shade salutes, and is gone.'; } },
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
        { label: 'Buy the mystery relic', hint: '-' + price + ' gold. Could be anything - blessed or slow to ripen.', dis: g.run.gold < price ? 'Not enough gold' : null, go: function (g) {
          g.run.gold -= price;
          const pool = g.run.rng.chance(0.55) ? G.RELIC_POOL : G.INVEST_POOL;
          const id = g.randomRelic(pool, 1)[0]; g.addRelic(id, true).paid = price;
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

  // ================================================================ the war shrine
  // Three gifts drawn from the blessings (G.BLESS), one for each price: scars on everyone, two afflictions on each of two
  // soldiers, or a life of your choosing. The dearer the price, the larger the gift. What is offered, and who would bear
  // the afflictions, is settled on arrival and shown before anything is paid.
  // (shorter ability cooldowns were one of them until 2026-12-18: the user had spell power stand in their place, which was here already)
  const GIFT = {          // what each gift is worth: [for scars, for afflictions, for a life]
    dmg: [0.08, 0.10, 0.12], as: [0.05, 0.06, 0.08], crit: [0.04, 0.05, 0.06], critDmg: [0.20, 0.25, 0.30],
    ap: [0.10, 0.12, 0.15], ls: [0.03, 0.04, 0.05], dotAmp: [0.15, 0.20, 0.25],
    pierce: [0.08, 0.10, 0.12], preyDmg: [0.10, 0.12, 0.15], hp: [0.05, 0.06, 0.08], heal: [0.10, 0.12, 0.15],
  };
  // how many gifts a save from before they were counted (2026-12-21) holds: the fewest that add up to each
  G.blessCount = function (b) {
    let n = 0;
    for (const k in b) {
      const v = Math.round(b[k] * 1000); if (!(v > 0)) continue;
      const w = (GIFT[k] || []).map(x => Math.round(x * 1000)), best = [0];
      for (let i = 1; i <= v; i++) best[i] = Math.min(...w.map(x => i >= x ? best[i - x] + 1 : Infinity));
      n += w.length && best[v] < Infinity ? best[v] : 1;
    }
    return n;
  };
  const NOTE = { preyDmg: ' (stunned, rooted, slowed or terrified)' };      // (crit and life steal said " on attacks" here until their own words did: 2026-12-22)
  const SHRINE_SCARS = 0.08;
  const MARKS = ['arm', 'venom', 'cursed', 'shaken', 'drained'];       // the afflictions it lays on: each costs any soldier something
  const PAIRS = [];
  for (let i = 0; i < MARKS.length; i++) for (let j = i + 1; j < MARKS.length; j++) PAIRS.push([MARKS[i], MARKS[j]]);
  // the three gifts, in the order of their prices. Max health is always one of them, at any of the three prices; a save
  // from before that finds it in place of one of the gifts it was shown
  function gifts(g, poi) {
    const d = poi.d, rng = g.run.rng;
    if (!d.gifts || d.gifts.length !== 3 || d.gifts.some(k => !GIFT[k])) {
      d.gifts = rng.shuffle(Object.keys(GIFT).filter(k => k !== 'hp')).slice(0, 2);
      d.gifts.splice(rng.int(0, 2), 0, 'hp');
    } else if (d.gifts.indexOf('hp') < 0) d.gifts[rng.int(0, 2)] = 'hp';
    return d.gifts;
  }
  function canBear(u, a) { return !u.dead && !u.temp && !u.summon && u.affl.length <= 1 && u.affl.indexOf(a[0]) < 0 && u.affl.indexOf(a[1]) < 0; }
  // who would bear the afflictions, and which two: those named on arrival while they still can; if one cannot (sold,
  // fallen, too afflicted already) another takes their place, and another pair if no two soldiers can take this one.
  // null when no two soldiers can bear any pair. The dice are only rolled when something has to change.
  function marks(g, poi) {
    const d = poi.d, ro = g.run.roster;
    const find = function (w) { return ro.find(u => u.name === w[0] && u.def.id === w[1]); };
    if (d.mark) {
      const us = d.mark.who.map(find);
      if (us.length === 2 && us[0] && us[1] && us[0] !== us[1] && canBear(us[0], d.mark.a) && canBear(us[1], d.mark.a)) return { a: d.mark.a, us: us };
    }
    const ok = PAIRS.filter(a => ro.filter(u => canBear(u, a)).length >= 2);
    if (!ok.length) { d.mark = null; return null; }
    const a = (d.mark && ok.find(p => p.join() === d.mark.a.join())) || g.run.rng.pick(ok);
    const keep = d.mark ? d.mark.who.map(find).filter((u, i, all) => u && canBear(u, a) && all.indexOf(u) === i).slice(0, 2) : [];
    const us = keep.concat(g.run.rng.sample(ro.filter(u => keep.indexOf(u) < 0 && canBear(u, a)), 2 - keep.length));
    d.mark = { a: a, who: us.map(u => [u.name, u.def.id]) };
    return { a: a, us: us };
  }
  function both(us) { return us.map(u => u.name).join(' and '); }
  EV.shrine_war = {
    title: 'War Shrine', w: 0, icon: 'shrine',
    text: 'A ring of rusted swords around a black stone. The old gods of battle give to those who pay.',
    init: function (g, poi) { gifts(g, poi); marks(g, poi); },
    choices: function (g, poi) {
      const k = gifts(g, poi), m = marks(g, poi);
      // the gift each price buys: its line on the button ("All +8% attack damage"), and the words of its card
      const sub = function (i) { return G.blessText(k[i], GIFT[k[i]][i]) + ', all soldiers, permanent'; };
      const card = function (i) { return G.blessText(k[i], GIFT[k[i]][i]) + (NOTE[k[i]] || '') + ', permanent.'; };
      const give = function (g, i) { bless(g, k[i], GIFT[k[i]][i]); };
      const an = m ? m.a.map(id => G.AFFLICTIONS[id]) : null;
      const pct = Math.round(SHRINE_SCARS * 100) + '%';
      return [
        { label: 'Offer blood', pic: 'drop', col: '#ff8a80', art: 'war_blood', fx: 'blood', gift: k[0], tint: G.BLESS_OF[k[0]].tint, sub: sub(0), bad: 'All scarred: +' + pct + ' scars', hint: 'All +' + pct + ' scars. ' + card(0),
          go: function (g) { scarAll(g, SHRINE_SCARS); give(g, 0); return 'One by one they open their palms over the stone. It drinks, and gives.'; } },
        { label: 'Bear the marks', pic: 'broken', col: '#c890ff', art: 'war_marks', fx: 'afflict', gift: k[1], tint: G.BLESS_OF[k[1]].tint, us: m ? m.us : null, sub: sub(1),
          bad: m ? 'Afflicted: ' + m.us.map(u => u.name).join(', ') + ': ' + an.map(a => a.name).join(', ') : 'Afflicted: two soldiers, two afflictions each',
          hint: (m ? both(m.us) + ' each take ' + an.map(a => a.name + ' (' + a.desc.charAt(0).toLowerCase() + a.desc.slice(1) + ')').join(' and ') + ', until lifted. ' : 'Two soldiers each take two afflictions, until lifted. ') + card(1),
          dis: m ? null : 'Too few to bear it.',
          go: function (g, poi) { const n = marks(g, poi); if (!n) return 'No one can bear it.'; for (const u of n.us) for (const a of n.a) g.sim.afflict(u, a); give(g, 1); return both(n.us) + ' step into the ring of swords, and come out marked.'; } },
        { label: 'Offer a life', pic: 'skull', col: '#e8e0d0', art: 'war_life', pick: 1, gift: k[2], tint: G.BLESS_OF[k[2]].tint, sub: sub(2), bad: dies(g), hint: 'Choose a soldier to die. ' + card(2), dis: g.headcount() < 3 ? 'Too few to spare.' : null,
          go: function (g, poi, u) { if (!sacOk(g, u)) u = weakest(g); const nm = u.name + ' the ' + G.kindName(u.def); killUnit(g, u); give(g, 2); return nm + ' kneels among the swords. The rest of you will remember what you learned today.'; } },
      ];
    },
  };
  // the shrines there were before the War Shrine took their place: a save standing at one finds the War Shrine there
  G.OLD_SHRINES = ['shrine_blood', 'shrine_fortune', 'shrine_mercy'];

  // ================================================================ altar of pacts / moneylender
  EV.altar = {
    title: 'Altar of Pacts', w: 0, icon: 'altar',
    // three pacts not yet sworn: always one that pays in max health (while any is left to swear), never two
    init: function (g, poi) {
      const have = g.run.relics.map(r => r.id), rng = g.run.rng, free = G.PACT_POOL.filter(id => have.indexOf(id) < 0);
      const hp = rng.sample(free.filter(id => G.PACT_HP.indexOf(id) >= 0), 1);
      poi.d.pacts = rng.shuffle(hp.concat(rng.sample(free.filter(id => G.PACT_HP.indexOf(id) < 0), 3 - hp.length)));
    },
    text: 'A slab of grey stone, older than the road. Those who swear here suffer first - and are repaid many times over, if they live to collect.',
    choices: function (g, poi) {
      const out = poi.d.pacts.map(function (id) {
        const d = G.RELICS[id];
        const m = /^Burden \((\d+) roads\): (.*?)\. Then: (.*?)\.?$/.exec(d.desc);
        // its card says it in the order it comes: the burden, for so many roads, and then what it is borne for
        // (the reward read first looked as if it came at once)
        return { label: d.name, relic: id, fx: 'pact', later: 1, sub: m ? 'Then ' + m[3] : 'Pact', bad: m ? m[2] + ' for ' + m[1] + ' roads' : '', hint: d.desc, go: function (g) { g.addRelic(id, true); return 'The stone drinks your oath. ' + d.desc; } };
      });
      return out;
    },
  };
  EV.moneylender = {
    title: 'Moneylender', w: 0, icon: 'coin',
    text: 'A fat man under a parasol, flanked by four guards and a clerk. "Gold grows, commander, if you are patient. Or it can arrive early, if you are not."',
    choices: function (g) {
      // the stakes grow with what a stage pays (as they stand at stage 2, where he first sets up); the rates never change.
      // One small investment, one large and one loan at a time: another of a kind only when the last has been paid (user, 2026-12-21)
      const s = Math.max(1, G.BAL.gold(N(g)) / G.BAL.gold(2)), r = v => v < 100 ? Math.round(v / 5) * 5 : Math.round(v / 10) * 10;
      const a = r(50 * s), ra = r(a * 2), b = r(120 * s), rb = r(b * 2.25), c = r(100 * s), rc = r(c * 1.5);
      const held = big => g.run.invests.some(o => !!o.big === big), small = held(false) ? 'One small investment at a time.' : null, large = held(true) ? 'One large investment at a time.' : null, owe = g.run.debts.length ? 'One loan at a time.' : null;
      return [
        { label: 'Invest ' + a, pic: 'coin', col: '#9ce0a4', fx: 'invest', sub: ra + ' gold in 4 roads', cost: a, hint: 'Receive ' + ra + ' gold in 4 roads.', dis: small || (g.run.gold < a ? 'Not enough gold.' : null), go: function (g) { g.run.gold -= a; g.run.invests.push({ amt: ra, due: N(g) + 4, id: g.run.investN = (g.run.investN || 0) + 1 }); return 'The clerk writes. "A pleasure."'; } },
        { label: 'Invest ' + b, pic: 'coin', col: '#9ce0a4', fx: 'invest', sub: rb + ' gold in 5 roads', cost: b, hint: 'Receive ' + rb + ' gold in 5 roads.', dis: large || (g.run.gold < b ? 'Not enough gold.' : null), go: function (g) { g.run.gold -= b; g.run.invests.push({ amt: rb, due: N(g) + 5, big: true, id: g.run.investN = (g.run.investN || 0) + 1 }); return 'The clerk writes. "A great pleasure."'; } },
        { label: 'Borrow ' + c, pic: 'coin', col: '#ff9a94', fx: 'borrow', sub: '+' + c + ' gold now', bad: 'Owe ' + rc + ' gold in 4 roads', hint: 'Owe ' + rc + ' gold in 4 roads, or the collectors come.', dis: owe, go: function (g) { g.run.gold += c; g.addDebt(rc, 4); return 'The gold is warm from his hand. His smile is not.'; } },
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
  // shrines, the altar and the moneylender are an offer, not a halt: the roads onward stand open beside their three choices
  G.freeEvent = function (ev) { return ev === 'altar' || ev === 'moneylender' || (ev || '').indexOf('shrine_') === 0; };
  P.eventChoose = function (poi, i, u) {
    if (poi.done) return false;
    const c = EV[poi.ev].choices(this, poi)[i];
    if (!c || c.dis) return false;
    poi.result = c.go(this, poi, u) || 'You march on.';
    poi.done = true;
    this.save();
    return true;
  };
})(typeof window !== 'undefined' ? window : globalThis);
