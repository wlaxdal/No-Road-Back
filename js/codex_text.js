// NO ROAD BACK - the Compendium's written pages (ui_codex.js): [section, [[term, what it means], ...]] per tab.
// Every number here is the game's own (checked against sim.js, world.js, poi.js, events.js and data_items.js on
// 2026-12-21): change one there, change it here.
(function (root) {
  'use strict';
  root.G.CODEX_TEXT = {
    stats: [
      ['What boosts raise', [
        ['Attack damage', 'Attacks, and weapon abilities such as Volley, Slam and Charge.'],
        ['Spell power', 'Spells and heals, and the burns and poisons a unit\'s own blows leave.'],
        ['Damage', 'Everything: attacks, abilities, spells. Each such boost multiplies on its own.'],
        ['Attack speed', 'Attacks only.'],
        ['Ability cooldowns', 'Every ability. At most 60% shorter.'],
        ['Adding up', 'Boosts to one stat are summed: +10% and +15% attack damage make +25%. Damage boosts are the exception: each multiplies on its own.'],
        ['Lowest', 'Penalties never take a stat below 20% of its base. Attack and movement speed: 30%.'],
      ]],
      ['Defence', [
        ['Armor', 'Cuts physical damage: taken × 100 / (100 + armor). Never cuts magic, burns or poisons.'],
        ['Max health', 'Raised by boosts, lowered by scars.'],
        ['Dodge', 'At most 60%. Shots are dodged less often; lobbed shots never.'],
      ]],
      ['Strikes', [
        ['Critical hits', 'Double damage, more with crit damage boosts. Only attacks crit, never spells. Most soldiers start at 0%.'],
        ['Life steal', 'Heals by a share of attack damage dealt. Shots steal half. Spells never steal.'],
        ['Long reach', 'Spears and pikes strike from behind the front rank.'],
      ]],
      ['Healing', [
        ['Healing boosts', 'Raise every heal: spells, regeneration, life steal, items.'],
        ['After a fight', 'Everyone recovers 7% of max health a second.'],
        ['At a stop', 'Full health.'],
      ]],
    ],
    effects: [
      ['On the field', [
        ['Burn, Poison', 'Damage over time, as magic: armor never cuts it. One of each at a time; a new one takes over only if it holds more damage.'],
        ['Slow', 'Slower movement. Lords feel half of it.'],
        ['Stun', 'Does nothing. Champions shrug off part of it, lords most.'],
        ['Root', 'Cannot move. Flyers are never rooted.'],
        ['Silence', 'No abilities.'],
        ['Fear', 'Runs away, no abilities. Lords are never afraid.'],
        ['Knockback', 'Heavy bodies, champions and lords are hard to move.'],
        ['Vulnerable', 'Takes more damage.'],
        ['Weakened', 'Deals less damage.'],
        ['Haste, Might', 'Faster attacks; more damage.'],
        ['Guard', 'Takes less damage.'],
        ['Stacking', 'One of each kind at a time. A stronger one takes over; a weaker one waits.'],
      ]],
      ['Wounds', [
        ['Scars', 'Every blow scars a little: lost max health, up to 60%.'],
        ['Struck down', 'A soldier with under 60% scars is only struck down: +20% scars and an injury, and they rise after the fight.'],
        ['Death', 'Struck down at 60% scars: gone for good.'],
        ['Afflictions', 'At most three each, until mended.'],
      ]],
      ['Afflictions', [
        ['Maimed Arm', '-20% attack damage.'],
        ['Limp', '-30% movement speed.'],
        ['Cursed', 'Takes +20% damage.'],
        ['Envenomed', '-20% attack speed.'],
        ['Soul-Drained', '-15% max health.'],
        ['Frostbite', '-25% movement speed, -10% attack speed.'],
        ['Hexed', '+50% ability cooldowns.'],
        ['Shaken', '-10% attack damage, takes +10% damage.'],
      ]],
      ['Champions', [
        ['Champion', 'Three times the health, half again the damage, and one mark:'],
        ['Hulking', 'More health, bigger, knocks back.'],
        ['Vampiric', 'Heavy life steal, faster attacks.'],
        ['Frenzied', 'Much faster attacks.'],
        ['Warded', 'Now and then takes half damage for a while.'],
        ['Venomous, Blazing', 'Poisons, burns.'],
        ['Frostbound', 'Slows, and may stun.'],
        ['Commanding', 'Nearby foes deal +25% damage.'],
        ['Regenerating', 'Heals 2% a second.'],
        ['Thorned', 'Returns 40% of melee damage.'],
        ['Swift', 'Faster in all things.'],
      ]],
    ],
    march: [
      ['The road north', [
        ['Leagues', 'The distance marched: your score.'],
        ['Lands', 'Five roads each. The fifth ends at the lord.'],
        ['Battles', 'The column halts when foes come and marches on when the field is clear.'],
        ['Guardian', 'A champion and its warband wait at the end of most roads.'],
        ['After the seventh lord', 'The march goes on through darker lands, stronger every land.'],
      ]],
      ['Choosing a road', [
        ['Quiet Road', 'Weaker foes, less gold, no champion at the end.'],
        ['Average Road', 'As it comes.'],
        ['Perilous Road', 'Stronger foes, more gold, always an extra champion.'],
        ['Night, Fog', 'Darker going. The foes are the same.'],
        ['The hidden sign', 'At a lord\'s stop one road keeps its stop secret.'],
      ]],
      ['The squad', [
        ['Places', 'Eight to start, one more for each lord, twelve at most. A lord beyond that pays gold.'],
        ['Wide soldiers', 'Take two places and two posts side by side.'],
        ['Posts', 'Drag a soldier to a post, or onto another to swap. Locked while foes are on the field.'],
        ['Dismiss', 'From a soldier\'s card at a stop. No gold back.'],
        ['Rarity', 'Better soldiers come for hire the farther you march. Prices rise every road.'],
      ]],
      ['Gold and gear', [
        ['Gold', 'From fallen foes, champions and lords. The Moneylender deals in it too.'],
        ['Items', 'One drops on every road. Use them any time; drop one on a soldier for one alone. A full backpack sells what comes.'],
        ['Summons', 'Each lord slain leaves a chest of three; take one. Lords 1-2: Common. 3-4: Uncommon. 5: Rare. 6: Epic. 7: Legendary. 8 on: Ancient. Drag it onto the field in battle. It fights for 30 seconds, that battle only, and holds off defeat while it stands.'],
      ]],
      ['Saving', [
        ['When', 'At every stop, and as the column sets out.'],
        ['Leaving mid-road', 'Continue marches that road again from its start.'],
      ]],
    ],
    stops: [
      ['Every stop', [
        ['Recruits', 'Five for hire at every stop.'],
        ['Relics and vintages', 'A shelf of five at every stop but the Campsite. One may be bought.'],
        ['Relic', 'Works at once, for good.'],
        ['Vintage', 'Grows with every road it is carried. Some start out costing you.'],
        ['One choice', 'Each stop\'s own offer is taken once.'],
      ]],
      ['The stops', [
        ['Campsite', 'The first stop only. Recruits.'],
        ['Holy Shrine', 'Mend: every soldier loses 40% of their scars. Cleanse: every affliction gone. Restore, for gold: both, wholly.'],
        ['War Shrine', 'A gift for the whole squad, for good, for a sacrifice: blood (scars on everyone), marks (afflictions on two), or a life.'],
        ['Altar of Pacts', 'A burden for four roads, then a lasting reward. One of the three always pays in max health.'],
        ['Moneylender', 'Invest small or large and be paid double or more some roads later. Or borrow, and owe half again.'],
        ['A lord\'s stop', 'A squad place, mending for all (35% of scars, the oldest affliction, full health), recruits, and a shelf.'],
      ]],
      ['Debts', [
        ['When due', 'Pay, or refuse.'],
        ['Unpaid', 'The Moneylender\'s collectors wait on the next road. They carry no gold.'],
      ]],
    ],
  };
})(typeof window !== 'undefined' ? window : globalThis);
