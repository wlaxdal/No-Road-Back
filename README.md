# No Road Back

A single-player medieval-fantasy squad builder: a roguelike, real-time auto-battler about an endless march north.
Plain HTML5 canvas + JavaScript, no dependencies, no build step. Designed for 16:9 (it letterboxes on anything else) and works with mouse, keyboard or touch.

## Play

Open `index.html` in a browser, or serve the folder:

```
node server.js
```

then visit http://localhost:5173.

## How it plays

- Your warband marches up the road by itself and **halts only to fight**: when enemies reach the field the column stops, the view holds still (it slides up-field only if soldiers would leave the screen), and the march resumes once the field is clear. Enemies arrive unannounced from ahead and from both flanks - there are no arrival markers - and where each warband waits is rolled afresh for every road of every run. Reinforcements can still turn up in the middle of a battle. Each road ends where its guardian - or, every fifth road, the lord of the land - makes a stand. Beyond it is a stop. One road in every land is marched at night (faster foes, more gold), whichever road is taken.
- You start by choosing one of **three random companies** of equal worth (soldiers plus whatever gold was not spent on them).
- Your soldiers fight on their own, and stay in the fight until the last enemy on the field is down. Only then do they fall back in. The column marches low on the screen; when the fight spills past the edge of the view, the view draws back to take it in.
- Each soldier wears a health bar and, beneath it, a blue bar for their ability's cooldown (bright when ready).
- You decide **who marches** (48 unit types in 5 tiers), **where they stand**, **which road to take**, and **when to open the backpack**.
- **Left sidebar**: the road meter, your gold, the squad at a glance, and the selected unit. Click any soldier or enemy to see everything about it there; a click only ever selects. Out of battle, drag one of your soldiers to another post to move it there, or onto another soldier to make the two trade places. The ranks are locked while enemies are on the field. At a stop a soldier can be sold from its card, for a quarter of its hire price (two clicks). The land itself (webs, gas, blizzards...) strikes only during battles. Fallen soldiers stay on the damage meter, marked with a dagger. Item prices in shops rise by 7% of the base price per road.
- **Right sidebar**: the backpack, what is in effect, and dispatches.
  - 22 items, usable **at any time on the march**, in a fight or out of one. Colour says what an item is for: *offensive* (red: damage, haste, stuns, fire) or *defensive* (blue: heals, shields, mending, cures). Most work on the whole squad; a few (Healing Draught, Mending Tonic, Bandages) on one soldier: the one you drop them on (on the field, or its portrait in the squad list), or whoever needs them most. Any item can also be dragged onto the squad list.
  - The **damage meter** shares the dispatch box: `Battle` shows the current (or last) fight, `March` the whole run. One row per soldier: total damage split into attacks, abilities, burn/poison and other, plus healing done and damage taken. Hover a row for the full breakdown. `D` cycles the tabs.
  - Click an item or press its number (`1`-`9`, `0`). Items are never found on the road: trading posts sell them.
- Point at any soldier or enemy (or tap it) to see everything about it: health, attack damage, spell power, armor, abilities (a soldier's are tagged with the stat they use) and their cooldowns, traits, and what currently ails it.
- Boosts name what they raise: **attack damage** (attacks and weapon abilities such as Volley, Slam and Charge), **spell power** (spells and heals), plain **damage** (everything), **attack speed** (attacks only) and **ability cooldowns** (every ability). Crits and life steal never come from spells, and ranged hits steal half.
- Wounds leave **scars** (lost maximum health) and **afflictions**. A soldier struck down gets back up after the battle, scarred and injured; struck down while gravely scarred, they die for good.
- Mending is scarce: Healers (gold), Campsites (rest), the Sanctuary after each lord, and bandages, kits and elixirs from the backpack.
- **Renown** raises squad capacity, slowly: champions give 1, road guardians 2, lords 4, and each new place costs more than the last (10, 14, 18 ...). Renown stops at 15 soldiers. Beyond that only rare relics and pacts add capacity, up to 24 at the very most.
- Soldiers do **not** gain experience or levels. The company grows by who you hire, relics, and permanent blessings from events and campfires (one rest each: eat for max health, drill for attack damage, meditate for spell power, 3% apiece).
- The enemy grows every road; the march always ends eventually. The goal is distance.
- Risk pays: perilous roads, pacts, investments, lairs and the moneylender all hurt now and pay later.
- Relics work at once; vintages start at little or nothing and grow. Both are sold, half and half, at the Altar of Pacts, the Holy Shrine, the moneylender and the War Shrine: each lays out four, and one may be bought per visit. Recruits wait at every stop but a lord's.
- Summons are neither bought nor sold: as each lord's road begins, one of two of the land's rarity, or a purse of gold, may be taken, free.

Controls: `Space` pause, `F` speed, `Tab` in effect, `D` damage meter, `M` mute, `Esc` menu. Everything can also be clicked or tapped.

Progress is saved at every stop (browser local storage).

## Project layout

| Path | Contents |
| --- | --- |
| `js/data_units.js`, `js/data_enemies.js`, `js/data_items.js` | All content: units, enemies, bosses, biomes, items, relics, afflictions |
| `js/sim.js`, `js/abilities.js` | Battle simulation: movement, collision, knockback, projectiles, telegraphed area hits, statuses, abilities |
| `js/world.js` | Run director: roads, waves, scaling, loot, experience. `G.BAL` holds the balance knobs |
| `js/poi.js`, `js/events.js` | Posts, the backpack, recruits at every stop, stops (merchant, healer, camp, shrine, altar, lair, moneylender), road events, save/load |
| `js/figures.js` | Top-down vector figures for every player unit, enemy and lord (kits of armour, head, weapon; separate drawers for beasts, mounts, fliers and machines), posed from the simulation state; also renders the sidebar portraits and the rings that tell the sides apart (pale: yours, red: foes, spiked gold: champions, spiked red: lords). On the field the rigid parts of a figure (torso, head, weapon, shield, boots, hands, a beast's body and head) are painted once into pictures kept on sheets of 1024 x 1024 and stamped from those each frame (`G.Fig.frame` and `frameEnd` around the renderer's frame; `G.Fig.bakeInfo()` tells how many); whatever changes shape (arms, cloaks, plumes, tails, flames) is painted every frame. Every shape is lit from one sun up and to the left (lit brushes: three tones a colour, metal, skin and hair each with their own, and arms with elbows, folds in cloaks, rivets, straps and stitching on the parts); a part's picture is kept for each of eight ways its owner can face, and a figure holds the one it has until it has turned well past the next, so the light never flickers. The bright touches (glints, lit rims) are off (`G.Fig.shine(true)` shows them). `?figs=live` paints every figure whole again, to compare |
| `js/scenery.js` | Ground, road, decorations, trees and rocks, and the weather of each land (painted per 400px chunk and cached; glowing and bubbling things animated on top). A ground tile is built up in layers: the land's colour, broad soft patches, a repeating weave of grass blades (or sand ripples, snow, ash, scree), a road with a ragged edge that the turf falls away to, damp and dusty patches, cart ruts with a lit lip, turf creeping in from the verge, and grain over all of it; paving stones have a lit edge and a dark one, rocks a dark foot and a lit top. A leafy tree or a pine is one picture of its crown, lit from the upper left, shared by trees of a kind, a size and one of four shapes, and it sways whole. The other trees (dead, charred, crystal) and boulders are painted once, part by part, into a small picture of their own, and their parts are set down from that every frame, each slid by its share of the sway and faded by its own glow (`G.Scene.frame` and `frameEnd` around the renderer's frame; `G.Scene.kept()` tells how many pictures and crowns are held); a willow, whose strands bend, is still painted. `?trees=live` paints the dead trees and boulders every frame again, to compare. Add `?biome=0..6` to the URL to start a run in a given land |
| `js/sites.js` | The stops, each drawn as its own place on both sides of the road, with a court across it: every part is lit from one sun and casts a shadow, and the seven stops in use (Campsite, Trading Post, Holy Shrine, War Shrine, Altar of Pacts, Moneylender, Sanctuary) are composed of fewer things drawn at the soldiers' own scale, their keepers drawn by the soldiers' painter (`G.Fig.kit`). Painted once per site and kept; flags, fires, smoke and lights animated on top. `sites.html` shows them all, in any land |
| `js/portraits.js` | The busts shown on cards, in the squad list and at stops, built from the same kits as the figures: every kind of soldier has a face of its own (shape, eyes, brows, nose, mouth, now and then a scar, stubble or freckles, fixed by who it is), lit from the upper left, with a lit and a dark edge and a shadow on a backdrop that glows behind the head. The smallest sizes come in closer on the face. Each is painted once per size and kept |
| `js/vfx.js` | Combat effects: turns what the simulation reports (hits, casts, blasts, deaths) into particles, and draws missiles, area warnings and gathering beams. Also what each satchel item looks like when used and the lasting marks of item buffs on soldiers. The land's own attacks (lava bombs, snowballs, silk, gas, skulls, rift shards) fly in from off screen with a ground shadow instead of a warning circle. Status badges over units live here too; soft shadows and the dark of a night march are in scenery.js, the lord entrance in render.js (lordEnter). `effects.html` replays every effect in a grid |
| `js/render.js`, `js/audio.js`, `js/music.js` | Field rendering, synthesised sound, and the band (the music). `music.html` lists every track to hear and pick from The ground is drawn on a canvas of its own (`#cvg`) under the field's, which is see-through where nothing stands: on a phone, outlines painted on the same canvas as the full-screen ground made every frame far dearer. A night march keeps both on one canvas (its dark is laid over the two together). `?ground=one` puts everything back on one canvas, to compare |
| `preview.html` | Review page: every figure in every pose, live (open `/preview.html` on the dev server) |
| `js/ui.js`, `js/ui_panels.js`, `js/ui_stop.js`, `js/ui_side.js`, `js/main.js` | Sidebars, tooltips and input; stops, squad screen and menus; the frame loop |
| `js/icons.js`, `css/style.css` | The interface's icons (`G.icon`; `G.glyphs` draws `{heart}`-style tokens in item texts) and its look: dark wood, leather and brass, all drawn in CSS and SVG, no image files |
| `js/bot.js`, `test/sim.js` | Autoplayer and the headless balance harness |

The simulation is independent of rendering, so it also runs in Node. The squad is simulated in the frame of the marching column: soldiers on their posts stand still while the ground scrolls beneath them, which is what keeps the march smooth.

## Balance testing

```
node test/sim.js --runs 48 --par 8 --skill 1 --legs --quiet
```

`--skill 0|1|2` picks a careless / average / careful autoplayer, `--legs` prints per-road averages (length, share of time spent fighting, lulls, squad strength), `--par N` uses N processes, `--seed S` fixes the seeds, `--wb 0|1|2` fixes which of the three starting companies is taken, and `--set KEY=VAL,KEY=VAL` overrides numbers in `G.BAL` for one batch (for example `--set B1=6,MIN_CALM=5`).

In the browser, `?auto=1` lets the autoplayer drive (add `&speed=6`, `&skill=2`, `&seed=123`, `&wb=1`).

Current tuning (estimated real time = simulated march time + 32 s per stop screen + 10 s per road choice):

| Autoplayer | Runs | Roads (mean / median / range) | Real time (mean / median / range) |
| --- | --- | --- | --- |
| careless (`--skill 0`) | 32 | 6 / 4 / 2-14 | 16 / 12 / 5-38 min |
| average (`--skill 1`) | 96 | 11.6 / 9 / 2-34 | 27 / 20 / 5-78 min |
| careful (`--skill 2`) | 32 | 14 / 14 / 2-29 | 39 / 37 / 6-84 min |

A regular road lasts about 95 s of march, a little under half of it in combat, with five or six quiet spells of four seconds or more in which soldiers can be moved.


## Audio

All sound is synthesised in `js/audio.js`; each sound is a recipe in its `SOUNDS` table. Sounds play through three buses (effects, ambience, music) into a master volume and a limiter, with per-sound voice caps, pitch and loudness variation, and left/right placement by where they happen in the field. Volumes are in the Halt panel and saved under `noroadback_audio`. `sounds.html` plays every sound on its own, and its "Check every sound" button renders them silently and reports loudness and clipping. A recorded file can replace a recipe: `G.Audio.useFile('hit', 'audio/hit.ogg')`.

Ambience (`G.Audio.ambience`, fed each frame from `UI.prototype.ambience`) runs looping beds per land (`AMB`) and weather (`WXS`) with random small sounds over them, footsteps while marching, and a rising sound for each incoming land hazard.

Music is a small band in `js/music.js` (`G.Audio.music`, fed each frame with the scene's mood), playing on the synthesised instruments and drums of `js/audio.js` (`INST`, `hit`). Each scenario has its own tracks: the title screen, each land on the march, night roads, stops, fights, lords, a lord's fall (heard until the next road, the sanctuary too) and defeat. A track is chords and a tune of eight bars in a style (`ST`: jig, waltz, march, hymn, chant, war drums...) that says which parts play each time round; the first band's tracks are kept as they were (`TUNES`, `RECIPES`, `FIGHTS`) and the new ones (`NEW`) have their tunes written when the game loads (`writeTune`). The band plays one of the scenario's picked tracks (`CHOSEN`) at random, goes on to another when it has gone round, crosses between two when the scenario changes, and picks the march up where it stopped after a fight. `music.html` lists every track with the game's picks ticked: changing the ticks changes what the game plays in that browser (saved under `noroadback_music`; a scenario with none ticked plays all of its), "Copy picks" lists them to build in as `CHOSEN`, and `MusicCheck()` there renders each track silently, played once through, to report its loudness (gated, weighed as loudness meters and as ears at a quiet volume do; each track's level, `TRIM`, brings the mean of the two to its scenario's), how quiet its opening is (`LIFT` raises a quiet introduction and first time round), clipping and silences.

## Playing on a phone

Run `node server.js 8080 --lan` and open the address it prints on a phone on the same Wi-Fi (Windows may ask to let Node through the firewall: allow it on private networks). Hold the phone sideways. On a wide phone screen the view widens to fill it. "Fullscreen" on the title screen hides the browser bars on Android; on an iPhone use Share > Add to Home Screen and start it from there.

Or skip the server: `node tools/bundle.js` writes the whole game into one file, `dist/no-road-back.html`, plus `dist/no-road-back-phone.html`. Copy either to a phone and open it in its browser. Every screen gets the same layout: the sidebars as on a big screen, so the whole squad and backpack stay in view (in fullscreen too), and panels, menus, tooltips and what a stop lays over the field drawn larger. The phone file only adds the touch controls (a soldier's card pinned beside the squad list, larger tap targets) whatever the browser reports; `?phone=1` does the same on the server.
