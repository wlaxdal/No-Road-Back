// NO ROAD BACK - the Compendium's written pages (ui_codex.js): [section, [[term, what it means], ...]] per tab.
// Every number here is the game's own (checked against sim.js, world.js, poi.js, events.js and data_items.js on
// 2026-12-21): change one there, change it here.
(function (root) {
  'use strict';
  root.G.CODEX_TEXT = {
    stats: [
      ['What boosts raise', [
        ['Attack damage', 'Attacks, and weapon abilities such as Volley, Slam and Charge.'],
        ['Spell power', 'Spells, most heals, and the burns and poisons a unit\'s own blows leave.'],
        ['Damage', 'Everything: attacks, abilities, spells.'],
        ['Attack speed', 'Attacks only.'],
        ['Ability cooldowns', 'Every ability. At most 60% shorter.'],
        ['Adding up', 'Specific stat boosts add up (+10% and +15% make +25%); damage boosts of different kinds multiply.'],
        ['Lowest', 'Penalties never take a stat below 20% of its base. Attack and movement speed: 30%.'],
      ]],
      ['Defense', [
        ['Armor', 'Cuts physical damage: taken × 100 / (100 + armor). Never cuts magic, burns or poisons.'],
        ['Armor ignored', 'Each source ignores its share of what the others leave: 50% and 50% make 75%.'],
        ['Max health', 'Raised by boosts; lowered by scars, Soul-Drained and some pacts.'],
        ['Dodge', 'At most 60%. Only blows and shots: shots less often, lobbed shots never.'],
      ]],
      ['Strikes', [
        ['Critical hits', 'Double damage or more. Attacks and spells have separate critical chances; most start at 0%.'],
        ['Life steal', 'Heals by a share of attack damage dealt. Shots steal half. Spells never steal.'],
        ['Long reach', 'Spears, pikes and other long arms strike from behind the first rank.'],
        ['Thorns', 'Returns a share of melee damage taken to the attacker.'],
      ]],
      ['Healing', [
        ['Healing boosts', 'Raise every heal: spells, regeneration, life steal, items.'],
        ['After a fight', 'Everyone recovers 7% of max health a second.'],
        ['At a stop', 'Full health.'],
      ]],
    ],
    effects: [
      ['On the field', [
        ['Burn, Poison', 'Magic damage over time, never cut by armor.'],
        ['No stacking', 'One burn and one poison at most: more of the same never adds up. A stronger one replaces it.'],
        ['Slow', 'Slower movement. Lords feel half of it.'],
        ['Stun', 'Does nothing.'],
        ['Root', 'Cannot move. Flyers are never rooted.'],
        ['Silence', 'No abilities.'],
        ['Fear', 'Runs away, no abilities. Lords are never afraid.'],
        ['Tenacity', 'Champions shake off stuns, roots, silences and fear sooner; lords sooner still.'],
        ['Knockback', 'Heavy bodies, champions and lords are hard to move.'],
        ['Exposed', 'Takes more damage.'],
        ['Weakened', 'Deals less damage.'],
        ['Hastened, Mighty', 'Faster attacks; more damage.'],
        ['Braced', 'Takes less damage.'],
        ['Stacking', 'One of each kind at a time. A stronger one takes over; a weaker one is lost.'],
      ]],
      ['Wounds', [
        ['Scars', 'Every blow scars a little: lost max health, up to 60%.'],
        ['Struck down', 'Under 60% scars, only struck down: +20% scars and an affliction, and up again after the fight.'],
        ['Death', 'Struck down at 60% scars: gone for good.'],
        ['Afflictions', 'At most three each, until lifted.'],
      ]],
      ['Afflictions', [
        ['Maimed Arm', '-20% attack damage.'],
        ['Limp', '-30% movement speed.'],
        ['Cursed', '+20% damage taken.'],
        ['Envenomed', '-20% attack speed.'],
        ['Soul-Drained', '-15% max health.'],
        ['Frostbite', '-25% movement speed, -10% attack speed.'],
        ['Shaken', '-10% attack damage, +10% damage taken.'],
      ]],
      ['Champions', [
        ['Champion', 'Three times the health and +45% damage (giants less), and one mark:'],
        ['Hulking', 'More health, bigger; its blows knock back.'],
        ['Vampiric', 'Heavy life steal, faster attacks.'],
        ['Frenzied', 'Much faster attacks.'],
        ['Warded', 'Now and then takes half damage for a while.'],
        ['Venomous, Blazing', 'Poisons, burns.'],
        ['Frostbound', 'More health; slows, and may stun.'],
        ['Commanding', 'Nearby foes deal +25% damage.'],
        ['Regenerating', 'Heals 2% a second.'],
        ['Thorned', 'Returns 40% of melee damage.'],
        ['Swift', 'Faster moving and attacking.'],
      ]],
    ],
    march: [
      ['The road north', [
        ['Leagues', 'The distance marched: your score.'],
        ['Lands', 'Five roads each. The fifth ends at the lord.'],
        ['Battles', 'The column halts when foes come and marches on when the field is clear.'],
        ['Road\'s end', 'A champion and its warband wait at the end of most roads.'],
        ['The land', 'In battle most lands strike at your squad, never the foes. Flyers escape most of it.'],
        ['Ranks', 'Every 5 roads a soldier marches: a rank, a star and +1% max health. Legend at 25.'],
        ['After the seventh lord', 'The march goes on through darker lands, stronger every land.'],
        ['Recall', 'Instant or Form, then 30 s of the march before either again. Ready at every stop.'],
        ['Instant', 'Every soldier back to their post at once.'],
        ['Form', 'Pick a formation, then click the field to set the squad down in it. The wheel turns it. Held until the fight ends.'],
        ['Keys', 'Space: pause. S, F: slower, faster. R: instant. E: form. Tab: Status. D: Metrics. M: sound. - +: zoom. Esc: Halt.'],
      ]],
      ['Choosing a road', [
        ['Quiet Road', 'Weaker foes, less gold, no champion.'],
        ['Average Road', 'As it comes; from the fourth road, sometimes an extra champion.'],
        ['Perilous Road', 'Stronger foes, more gold, an extra champion; the land strikes more often.'],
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
        ['Gold', 'From fallen foes, champions, lords and sold summons. The Moneylender deals in it too.'],
        ['Items', 'One drops on every road; some work only in battle. Drop one for one soldier onto them.'],
        ['Summons', 'Each lord slain leaves a chest of three; take one. Three slots; when full, sell one to make room.'],
        ['Their rarity', 'Lords 1-2: Common. 3-4: Uncommon. 5: Rare. 6: Epic. 7: Legendary. 8 on: Ancient.'],
        ['In battle', 'Drag one onto the field: it fights for 45 seconds, that battle only, and holds off defeat.'],
      ]],
      ['Saving', [
        ['When', 'At every stop.'],
        ['Leaving mid-road', 'Ends the march.'],
        ['Retry', 'Once in each land, a fallen squad may go back to where the land began, or any stop since.'],
      ]],
    ],
    stops: [
      ['Every stop', [
        ['Recruits', 'Five for hire at every stop.'],
        ['Relics and vintages', 'A shelf of five at every stop but the Campsite. Buy as many as you can afford.'],
        ['Relic', 'Works at once, for good.'],
        ['Vintage', 'Grows as the march goes on, most with every road. Some start out costing you.'],
        ['One choice', 'Each stop\'s own offer is taken once.'],
      ]],
      ['The stops', [
        ['Campsite', 'The first stop only. Recruits.'],
        ['Holy Shrine', 'Mend: all lose 40% of scars. Cleanse: all afflictions lifted. Restore, for gold: both, in full.'],
        ['War Shrine', 'A lasting gift for all, for blood (scars on all), marks (afflictions on two) or a life.'],
        ['Altar of Pacts', 'A burden, then a lasting reward; sworn again, it adds up. One of three always pays in max health.'],
        ['Moneylender', 'Invest small or large: paid double or more some roads later. Or borrow, and owe half again.'],
        ['A lord\'s stop', 'A squad place or gold. Mends 35% of scars and the oldest affliction. Recruits, a shelf.'],
      ]],
      ['Debts', [
        ['When due', 'Pay, or refuse. Short of gold, it goes unpaid.'],
        ['Unpaid', 'The Moneylender\'s collectors wait on the next road. They carry no gold.'],
      ]],
    ],
  };
})(typeof window !== 'undefined' ? window : globalThis);
