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

- Your company marches north by itself and **halts only to fight**: foes come unannounced, from ahead and from both flanks, and the column marches on once the field is clear. The goal is distance, counted in leagues; foes grow stronger every road, so every march ends.
- You start by choosing one of **three companies** of equal worth. Soldiers never gain levels: the company grows by who you hire, relics, vintages, pacts and the War Shrine's blessings.
- You decide **who marches** (144 kinds of soldier in six rarities; better ones come for hire, at rising prices, the farther you march), **where they stand** (drag to a post out of battle), **which road to take**, and **when to use an item**.
- **Squad places**: eight at the start, one more for each lord slain, twelve at most; past that a lord pays gold. Wide soldiers take two places. A soldier can be dismissed from its card at a stop, for no gold.
- **Lands** are five roads long, the fifth ending at the land's lord. Each road is **Quiet**, **Average** or **Perilous**, and may be walked by night or in fog.
- **Stops** come between roads, and recruits wait at every one. The Campsite is the first stop only. The **Holy Shrine** mends scars and lifts afflictions, the **War Shrine** gives a lasting blessing for a sacrifice, the **Altar of Pacts** trades a few roads of burden for a lasting reward, and the **Moneylender** takes investments and lends (an unpaid debt sends collectors). After a lord comes a squad place (or gold), mending, and the lord's chest.
- **Relics** work at once; **vintages** grow as the march goes on. Every stop but the Campsite has a shelf of five; buy as many as you can afford.
- **Items** are never sold: one drops on every road. Some work only in battle; one meant for one soldier goes on whoever it is dropped on.
- **Summons**: each lord slain leaves a chest of three to choose from. Drag one onto the field in battle: it fights for 45 seconds, that battle only, and holds off defeat while it stands. Three slots; with all three full, one can be sold at the chest (half what a soldier of its rarity costs to hire there) to take a new one.
- **Wounds** leave scars (lost max health, up to 60%). A soldier struck down rises after the fight with more scars and an affliction; struck down at 60% scars, they are gone for good.
- Boosts name what they raise: **attack damage** (attacks and weapon abilities), **spell power** (spells, most heals), plain **damage** (everything), **attack speed** and **ability cooldowns**. The Compendium (from the Halt menu) explains every rule, soldier, foe, relic and item.
- **Status** (`Tab`) shows everything in effect; **Metrics** (`D`) the damage, healing and damage taken of every soldier, for this battle and the whole march.

Controls: `Space` pause, `S` slower, `F` faster, `R` Recall's Instant (every soldier back to their post), `E` Recall's Form (pick one of six formations, Line, Wedge, Crescent, Ring, Scatter or Huddle, laid out for the squad as it stands, then click the field to set the squad down in it; the wheel turns it; held until the fight ends; Instant and Form share 30 s of the march to recharge, ready again at every stop), `Tab` Status, `D` Metrics, `M` sound, `-` `+` zoom, `Esc` Halt. Everything can also be clicked or tapped.

The march is saved at every stop (browser local storage). Leaving it on the road ends it. A squad that falls may retry once in each land: from where the land began (the last lord's stop, its chest taken, or the start of the march) or any stop reached since, picked on the road rail beside the squad.

## Project layout

| Path | Contents |
| --- | --- |
| `js/data_units.js`, `js/data_enemies.js`, `js/data_items.js` | All content: units, enemies, bosses, biomes, items, relics, afflictions |
| `js/sim.js`, `js/abilities.js` | Battle simulation: movement, collision, knockback, projectiles, telegraphed area hits, statuses, abilities |
| `js/world.js` | Run director: roads, waves, scaling, drops. `G.BAL` holds the balance knobs |
| `js/poi.js`, `js/events.js` | Posts, the backpack, recruits at every stop, the stops (Campsite, Holy Shrine, War Shrine, Altar of Pacts, Moneylender, a lord's stop), save/load |
| `js/figures.js` | Top-down vector figures for every player unit, enemy and lord (kits of armor, head, weapon; separate drawers for beasts, mounts, fliers and machines), posed from the simulation state; also renders the sidebar portraits and the rings that tell the sides apart (pale: yours, red: foes, spiked gold: champions, spiked red: lords). On the field the rigid parts of a figure (torso, head, weapon, shield, boots, hands, a beast's body and head) are painted once into pictures kept on sheets of 1024 x 1024 and stamped from those each frame (`G.Fig.frame` and `frameEnd` around the renderer's frame; `G.Fig.bakeInfo()` tells how many); whatever changes shape (arms, cloaks, plumes, tails, flames) is painted every frame. Every shape is lit from one sun up and to the left (lit brushes: three tones a colour, metal, skin and hair each with their own, and arms with elbows, folds in cloaks, rivets, straps and stitching on the parts); a part's picture is kept for each of eight ways its owner can face, and a figure holds the one it has until it has turned well past the next, so the light never flickers. The bright touches (glints, lit rims) are off (`G.Fig.shine(true)` shows them). `?figs=live` paints every figure whole again, to compare |
| `js/scenery.js` | Ground, road, decorations, trees and rocks, and the weather of each land (painted per 400px chunk and cached; glowing and bubbling things animated on top). A ground tile is built up in layers: the land's colour, broad soft patches, a repeating weave of grass blades (or sand ripples, snow, ash, scree), a road with a ragged edge that the turf falls away to, damp and dusty patches, cart ruts with a lit lip, turf creeping in from the verge, and grain over all of it; paving stones have a lit edge and a dark one, rocks a dark foot and a lit top. A leafy tree or a pine is one picture of its crown, lit from the upper left, shared by trees of a kind, a size and one of four shapes, and it sways whole. The other trees (dead, charred, crystal) and boulders are painted once, part by part, into a small picture of their own, and their parts are set down from that every frame, each slid by its share of the sway and faded by its own glow (`G.Scene.frame` and `frameEnd` around the renderer's frame; `G.Scene.kept()` tells how many pictures and crowns are held); a willow, whose strands bend, is still painted. `?trees=live` paints the dead trees and boulders every frame again, to compare. Add `?biome=0..6` to the URL to start a run in a given land |
| `js/sites.js` | The stops, each drawn as its own place on both sides of the road, with a court across it: every part is lit from one sun and casts a shadow, and the six stops in use (Campsite, Holy Shrine, War Shrine, Altar of Pacts, Moneylender, Sanctuary) are composed of fewer things drawn at the soldiers' own scale, their keepers drawn by the soldiers' painter (`G.Fig.kit`). Painted once per site and kept; flags, fires, smoke and lights animated on top. `sites.html` shows them all, in any land |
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
| careless (`--skill 0`) | 32 | 5.6 / 4 / 4-14 | 12 / 9 / 8-32 min |
| average (`--skill 1`) | 96 | 13.2 / 14 / 4-29 | 30 / 30 / 9-64 min |
| careful (`--skill 2`) | 32 | 11.9 / 9 / 4-29 | 26 / 20 / 9-66 min |

A road lasts about 65 s of march at first and 100 s or more by the fourth land, about two thirds of it in combat, with about four quiet spells of four seconds or more in which soldiers can be moved.


## Audio

All sound is synthesised in `js/audio.js`; each sound is a recipe in its `SOUNDS` table. Sounds play through three buses (effects, ambience, music) into a master volume and a limiter, with per-sound voice caps, pitch and loudness variation, and left/right placement by where they happen in the field. Volumes are in the Halt panel and saved under `noroadback_audio`. `sounds.html` plays every sound on its own, and its "Check every sound" button renders them silently and reports loudness and clipping. A recorded file can replace a recipe: `G.Audio.useFile('hit', 'audio/hit.ogg')`.

Ambience (`G.Audio.ambience`, fed each frame from `UI.prototype.ambience`) runs looping beds per land (`AMB`) and weather (`WXS`) with random small sounds over them, footsteps while marching, and a rising sound for each incoming land hazard.

Music is a small band in `js/music.js` (`G.Audio.music`, fed each frame with the scene's mood), playing on the synthesised instruments and drums of `js/audio.js` (`INST`, `hit`). Each scenario has its own tracks: the title screen, each land on the march, night roads, stops, fights, lords, a lord's fall (heard until the next road, the sanctuary too) and defeat. A track is chords and a tune of eight bars in a style (`ST`: jig, waltz, march, hymn, chant, war drums...) that says which parts play each time round; the first band's tracks are kept as they were (`TUNES`, `RECIPES`, `FIGHTS`) and the new ones (`NEW`) have their tunes written when the game loads (`writeTune`). The band plays one of the scenario's picked tracks (`CHOSEN`) at random, goes on to another when it has gone round, crosses between two when the scenario changes, and picks the march up where it stopped after a fight. `music.html` lists every track with the game's picks ticked: changing the ticks changes what the game plays in that browser (saved under `noroadback_music`; a scenario with none ticked plays all of its), "Copy picks" lists them to build in as `CHOSEN`, and `MusicCheck()` there renders each track silently, played once through, to report its loudness (gated, weighed as loudness meters and as ears at a quiet volume do; each track's level, `TRIM`, brings the mean of the two to its scenario's), how quiet its opening is (`LIFT` raises a quiet introduction and first time round), clipping and silences.

## Playing on a phone

Run `node server.js 8080 --lan` and open the address it prints on a phone on the same Wi-Fi (Windows may ask to let Node through the firewall: allow it on private networks). Hold the phone sideways. On a wide phone screen the view widens to fill it. "Fullscreen" on the title screen hides the browser bars on Android; on an iPhone use Share > Add to Home Screen and start it from there.

Or skip the server: `node tools/bundle.js` writes the whole game into one file, `dist/no-road-back.html`, plus `dist/no-road-back-phone.html`. Copy either to a phone and open it in its browser. Every screen gets the same layout: the sidebars as on a big screen, so the whole squad and backpack stay in view (in fullscreen too), and panels, menus, tooltips and what a stop lays over the field drawn larger. The phone file only adds the touch controls (a soldier's card pinned beside the squad list, larger tap targets) whatever the browser reports; `?phone=1` does the same on the server.
