# Combat

Melee, ranged, the grapple, enemies of every band, rares, elites and bosses, staged with the hero kept alive (health never below 85%), natural spawns off and the camera held. Each in portrait, landscape and desktop.

Re-shoot: `node tools/media/shoot.mjs combat/` (see `../README.md`). Captions live in `tools/media/shots.js`; regenerate this file with `node tools/media/readme.mjs`.

## Contents

- [The neon jian: a combo](#the-neon-jian-a-combo)
- [The jian's skill: the flying thrust](#the-jians-skill-the-flying-thrust)
- [The guandao hooks a foe](#the-guandao-hooks-a-foe)
- [The guandao's sweep](#the-guandaos-sweep)
- [The rope dart](#the-rope-dart)
- [The repeating crossbow](#the-repeating-crossbow)
- [A charged bolt jumps between foes](#a-charged-bolt-jumps-between-foes)
- [The firework launcher](#the-firework-launcher)
- [Thunder talismans](#thunder-talismans)
- [A plunging strike](#a-plunging-strike)
- [A perfect dodge](#a-perfect-dodge)
- [Enemies, levels 1-3: the Rat Gang and rogue sweepers](#enemies-levels-1-3-the-rat-gang-and-rogue-sweepers)
- [Enemies, levels 4-6: the Neon Visors](#enemies-levels-4-6-the-neon-visors)
- [Enemies, levels 7-9: jiangshi and the Iron Rail gang](#enemies-levels-7-9-jiangshi-and-the-iron-rail-gang)
- [Enemies, levels 10-12: the Foundry and the porcelain guard](#enemies-levels-10-12-the-foundry-and-the-porcelain-guard)
- [Enemies, levels 13-15: the drowned and the Golden Carp's staff](#enemies-levels-13-15-the-drowned-and-the-golden-carps-staff)
- [Enemies, levels 16-20: the Crown](#enemies-levels-16-20-the-crown)
- [A rare: the Rat Gang Big Brother](#a-rare-the-rat-gang-big-brother)
- [A rare: the Gilded Sweeper](#a-rare-the-gilded-sweeper)
- [Elite: Red Pole Kwan](#elite-red-pole-kwan)
- [Elite: the Elder of the Ossuary](#elite-the-elder-of-the-ossuary)
- [Elite: the Slag King](#elite-the-slag-king)
- [Elite: the Hollow Emperor](#elite-the-hollow-emperor)
- [Boss: the Drowned General](#boss-the-drowned-general)
- [Boss: Madam Xu of the Golden Carp](#boss-madam-xu-of-the-golden-carp)
- [Boss: the Abbot of Wires](#boss-the-abbot-of-wires)
- [The Dragon of Nine Coils](#the-dragon-of-nine-coils)
- [The Dragon of Nine Coils, close](#the-dragon-of-nine-coils-close)

## The neon jian: a combo

<a href="jian-combo-p.jpg"><img src="jian-combo-p.jpg" height="180" alt="The neon jian: a combo, portrait 402x874"></a> <a href="jian-combo-l.jpg"><img src="jian-combo-l.jpg" height="180" alt="The neon jian: a combo, landscape 874x402"></a> <a href="jian-combo-d.jpg"><img src="jian-combo-d.jpg" height="180" alt="The neon jian: a combo, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The third stroke of a jian combo: a cyan blade trail hanging in the rain and gold damage numbers; the thugs are already down, and the left-hand feed counts the XP, cash and loot.
- **Where:** Taiping Ward, level 5 (0, 112), against Rat Gang thugs.
- **Why:** "A neon jian whose strokes hang glowing in the mist" (ZONE-DESCRIPTION.md, Weapons); the jian combo is in src/actors/player.ts.

## The jian's skill: the flying thrust

<a href="jian-flying-thrust-p.jpg"><img src="jian-flying-thrust-p.jpg" height="180" alt="The jian's skill: the flying thrust, portrait 402x874"></a> <a href="jian-flying-thrust-l.jpg"><img src="jian-flying-thrust-l.jpg" height="180" alt="The jian's skill: the flying thrust, landscape 874x402"></a> <a href="jian-flying-thrust-d.jpg"><img src="jian-flying-thrust-d.jpg" height="180" alt="The jian's skill: the flying thrust, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The jian's skill: the Courier lunging through a Neon Visor Blade, a ring of light where it hits and the 技 button dark while it cools.
- **Where:** The Lantern Market, level 4, against two Neon Visor Blades.
- **Why:** The skill button (技) is each melee weapon's heavy move; the jian lunges through the target (SKILL in src/actors/player.ts).

## The guandao hooks a foe

<a href="guandao-hook-p.jpg"><img src="guandao-hook-p.jpg" height="180" alt="The guandao hooks a foe, portrait 402x874"></a> <a href="guandao-hook-l.jpg"><img src="guandao-hook-l.jpg" height="180" alt="The guandao hooks a foe, landscape 874x402"></a> <a href="guandao-hook-d.jpg"><img src="guandao-hook-d.jpg" height="180" alt="The guandao hooks a foe, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The guandao's hook: the Visor Blade lifted off its feet and thrown past the Courier toward the drop.
- **Where:** The Teahouse Terraces, level 6 (0, -76).
- **Why:** "A hooked guandao that catches a foe and throws them over the rail" (ZONE-DESCRIPTION.md); Game.throwDir picks the nearest drop (src/core/game.ts).

## The guandao's sweep

<a href="guandao-sweep-p.jpg"><img src="guandao-sweep-p.jpg" height="180" alt="The guandao's sweep, portrait 402x874"></a> <a href="guandao-sweep-l.jpg"><img src="guandao-sweep-l.jpg" height="180" alt="The guandao's sweep, landscape 874x402"></a> <a href="guandao-sweep-d.jpg"><img src="guandao-sweep-d.jpg" height="180" alt="The guandao's sweep, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** A guandao sweep hitting three at once: white hit flashes on two welders and the mech, their bars and damage numbers over them.
- **Where:** The Rust Foundry, level 2 (40, -40), against welders and a mech.
- **Why:** The guandao hits a wide arc (weapons.ts: "hits a 160° arc").

## The rope dart

<a href="rope-dart-p.jpg"><img src="rope-dart-p.jpg" height="180" alt="The rope dart, portrait 402x874"></a> <a href="rope-dart-l.jpg"><img src="rope-dart-l.jpg" height="180" alt="The rope dart, landscape 874x402"></a> <a href="rope-dart-d.jpg"><img src="rope-dart-d.jpg" height="180" alt="The rope dart, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The rope dart's wide sweep through three jiangshi at once, green-white hit flashes and damage numbers over Coffin Row's lamps.
- **Where:** Paper Offering Street, level 3 (0, 124), against jiangshi.
- **Why:** The third melee weapon: long reach sweeps (ropedart in src/game/data/weapons.ts).

## The repeating crossbow

<a href="crossbow-volley-p.jpg"><img src="crossbow-volley-p.jpg" height="180" alt="The repeating crossbow, portrait 402x874"></a> <a href="crossbow-volley-l.jpg"><img src="crossbow-volley-l.jpg" height="180" alt="The repeating crossbow, landscape 874x402"></a> <a href="crossbow-volley-d.jpg"><img src="crossbow-volley-d.jpg" height="180" alt="The repeating crossbow, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** First person with the repeating crossbow mid-volley: the bow's glowing stock low right, two porcelain guards ahead in the Jade Garden, 5/10 bolts left.
- **Where:** The Jade Garden, level 8 (0, 142), in first person against porcelain guards.
- **Why:** Ranged weapons go first person (README.md, Camera); bolts in src/combat/gun.ts.

## A charged bolt jumps between foes

<a href="crossbow-charged-p.jpg"><img src="crossbow-charged-p.jpg" height="180" alt="A charged bolt jumps between foes, portrait 402x874"></a> <a href="crossbow-charged-l.jpg"><img src="crossbow-charged-l.jpg" height="180" alt="A charged bolt jumps between foes, landscape 874x402"></a> <a href="crossbow-charged-d.jpg"><img src="crossbow-charged-d.jpg" height="180" alt="A charged bolt jumps between foes, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** A charged bolt: green lightning jumping between three drowned on the wet dock, each with its name, bar and a big damage number.
- **Where:** The Sump Dock, level 1 (0, 84), aimed down sights, in a downpour.
- **Why:** "A repeating crossbow whose charged bolts jump between foes on wet stone" (ZONE-DESCRIPTION.md).

## The firework launcher

<a href="firework-launcher-p.jpg"><img src="firework-launcher-p.jpg" height="180" alt="The firework launcher, portrait 402x874"></a> <a href="firework-launcher-l.jpg"><img src="firework-launcher-l.jpg" height="180" alt="The firework launcher, landscape 874x402"></a> <a href="firework-launcher-d.jpg"><img src="firework-launcher-d.jpg" height="180" alt="The firework launcher, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The firework launcher on the shoulder after a rocket: damage numbers over a row of Market Toughs and a Visor Gunner under the 夜市 arch, 3/4 rockets left.
- **Where:** The Lantern Market, level 4 (0, -62).
- **Why:** "A firework launcher whose rockets weave down a crowded alley, then burst in gold and cinnabar" (ZONE-DESCRIPTION.md).

## Thunder talismans

<a href="thunder-talismans-p.jpg"><img src="thunder-talismans-p.jpg" height="180" alt="Thunder talismans, portrait 402x874"></a> <a href="thunder-talismans-l.jpg"><img src="thunder-talismans-l.jpg" height="180" alt="Thunder talismans, landscape 874x402"></a> <a href="thunder-talismans-d.jpg"><img src="thunder-talismans-d.jpg" height="180" alt="Thunder talismans, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** First person with a thunder talisman in hand: a storm monk at the far end of the Antenna Forest struck for 475, a bolt of lightning beside it, 5/6 talismans left.
- **Where:** The Antenna Forest, level 9 (-90, 104).
- **Why:** The third ranged weapon: talismans thrown in a fan (thunder in src/game/data/weapons.ts; src/combat/gun.ts).

## A plunging strike

<a href="plunge-p.jpg"><img src="plunge-p.jpg" height="180" alt="A plunging strike, portrait 402x874"></a> <a href="plunge-l.jpg"><img src="plunge-l.jpg" height="180" alt="A plunging strike, landscape 874x402"></a> <a href="plunge-d.jpg"><img src="plunge-d.jpg" height="180" alt="A plunging strike, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The plunging strike landing: a gold shock ring and white-hot hits on the Rat Gang thugs around the Courier, the loot feed ticking up.
- **Where:** Taiping Ward, level 5, landing among three Rat Gang thugs.
- **Why:** Attack in the air from height slams down and sweeps the ring around the landing (Player.startPlunge, src/actors/player.ts).

## A perfect dodge

<a href="perfect-dodge-p.jpg"><img src="perfect-dodge-p.jpg" height="180" alt="A perfect dodge, portrait 402x874"></a> <a href="perfect-dodge-l.jpg"><img src="perfect-dodge-l.jpg" height="180" alt="A perfect dodge, landscape 874x402"></a> <a href="perfect-dodge-d.jpg"><img src="perfect-dodge-d.jpg" height="180" alt="A perfect dodge, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** Weak: the Courier mid-dodge past a Neon Visor Blade by the Opera Stage; the dodge's slow-motion does not read in a still, and the Blade is the small figure behind.
- **Where:** The Teahouse Terraces, level 6, under a Neon Visor Blade's swing.
- **Why:** A dodge at the last instant slows the world and refills stamina (Player.hurt, src/actors/player.ts).

## Enemies, levels 1-3: the Rat Gang and rogue sweepers

<a href="band-1-3-p.jpg"><img src="band-1-3-p.jpg" height="180" alt="Enemies, levels 1-3: the Rat Gang and rogue sweepers, portrait 402x874"></a> <a href="band-1-3-l.jpg"><img src="band-1-3-l.jpg" height="180" alt="Enemies, levels 1-3: the Rat Gang and rogue sweepers, landscape 874x402"></a> <a href="band-1-3-d.jpg"><img src="band-1-3-d.jpg" height="180" alt="Enemies, levels 1-3: the Rat Gang and rogue sweepers, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** Two Rat Gang thugs and two rogue sweepers lined up on the square, a sweeper's spark charging on the left.
- **Where:** Taiping Ward, level 5 (0, 112).
- **Why:** The first band, on the start level (LEVELS in src/core/constants.ts; src/game/data/enemies.ts).

## Enemies, levels 4-6: the Neon Visors

<a href="band-4-6-p.jpg"><img src="band-4-6-p.jpg" height="180" alt="Enemies, levels 4-6: the Neon Visors, portrait 402x874"></a> <a href="band-4-6-l.jpg"><img src="band-4-6-l.jpg" height="180" alt="Enemies, levels 4-6: the Neon Visors, landscape 874x402"></a> <a href="band-4-6-d.jpg"><img src="band-4-6-d.jpg" height="180" alt="Enemies, levels 4-6: the Neon Visors, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** A Neon Visor Blade, Market Tough, Visor Gunner, Pit Brawler and Painted-Face Assassin under the market's lanterns.
- **Where:** The Lantern Market, level 4 (0, -62).
- **Why:** The Lantern Market and Teahouse Terraces band (src/game/data/enemies.ts).

## Enemies, levels 7-9: jiangshi and the Iron Rail gang

<a href="band-7-9-p.jpg"><img src="band-7-9-p.jpg" height="180" alt="Enemies, levels 7-9: jiangshi and the Iron Rail gang, portrait 402x874"></a> <a href="band-7-9-l.jpg"><img src="band-7-9-l.jpg" height="180" alt="Enemies, levels 7-9: jiangshi and the Iron Rail gang, landscape 874x402"></a> <a href="band-7-9-d.jpg"><img src="band-7-9-d.jpg" height="180" alt="Enemies, levels 7-9: jiangshi and the Iron Rail gang, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** Wired jiangshi, a paper bride, Iron Rail Cutter and Breaker and a signal drone in the green of the Ghost Alleys.
- **Where:** Paper Offering Street, level 3 (0, 124).
- **Why:** "Things that hop" (LEVELS); the Ghost Alleys and Rail City band (src/game/data/enemies.ts).

## Enemies, levels 10-12: the Foundry and the porcelain guard

<a href="band-10-12-p.jpg"><img src="band-10-12-p.jpg" height="180" alt="Enemies, levels 10-12: the Foundry and the porcelain guard, portrait 402x874"></a> <a href="band-10-12-l.jpg"><img src="band-10-12-l.jpg" height="180" alt="Enemies, levels 10-12: the Foundry and the porcelain guard, landscape 874x402"></a> <a href="band-10-12-d.jpg"><img src="band-10-12-d.jpg" height="180" alt="Enemies, levels 10-12: the Foundry and the porcelain guard, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** Rust welders, porcelain guards, a scavenger mech and a crane drone in the pale Jade Garden.
- **Where:** The Jade Garden, level 8 (0, 142).
- **Why:** The Rust Foundry and Cloud Pavilions band (src/game/data/enemies.ts).

## Enemies, levels 13-15: the drowned and the Golden Carp's staff

<a href="band-13-15-p.jpg"><img src="band-13-15-p.jpg" height="180" alt="Enemies, levels 13-15: the drowned and the Golden Carp's staff, portrait 402x874"></a> <a href="band-13-15-l.jpg"><img src="band-13-15-l.jpg" height="180" alt="Enemies, levels 13-15: the drowned and the Golden Carp's staff, landscape 874x402"></a> <a href="band-13-15-d.jpg"><img src="band-13-15-d.jpg" height="180" alt="Enemies, levels 13-15: the drowned and the Golden Carp's staff, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** A Drowned One, a Golden Carp waiter and bouncer, a ghost of the garrison and a bloated jiangshi by the Sump's dock.
- **Where:** The Sump Dock, level 1 (0, 84).
- **Why:** The Sump band: drowned, fort ghosts and Golden Carp staff (src/game/data/enemies.ts).

## Enemies, levels 16-20: the Crown

<a href="band-16-20-p.jpg"><img src="band-16-20-p.jpg" height="180" alt="Enemies, levels 16-20: the Crown, portrait 402x874"></a> <a href="band-16-20-l.jpg"><img src="band-16-20-l.jpg" height="180" alt="Enemies, levels 16-20: the Crown, landscape 874x402"></a> <a href="band-16-20-d.jpg"><img src="band-16-20-d.jpg" height="180" alt="Enemies, levels 16-20: the Crown, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** Storm monks, a crown hornet, a pagoda warden and a coil warden among the masts of the Antenna Forest.
- **Where:** The Antenna Forest, level 9 (-90, 104).
- **Why:** The Crown band and the endgame (src/game/data/enemies.ts).

## A rare: the Rat Gang Big Brother

<a href="rare-p.jpg"><img src="rare-p.jpg" height="180" alt="A rare: the Rat Gang Big Brother, portrait 402x874"></a> <a href="rare-l.jpg"><img src="rare-l.jpg" height="180" alt="A rare: the Rat Gang Big Brother, landscape 874x402"></a> <a href="rare-d.jpg"><img src="rare-d.jpg" height="180" alt="A rare: the Rat Gang Big Brother, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** Rat Gang Big Brother, a rare in a gold-tinted jacket, his own name over his bar.
- **Where:** Taiping Ward, level 5.
- **Why:** Each common type has a rare variant with its own name, tint and better loot (rare in src/game/data/enemies.ts; forceRare in balance.ts).

## A rare: the Gilded Sweeper

<a href="rare-sweeper-p.jpg"><img src="rare-sweeper-p.jpg" height="180" alt="A rare: the Gilded Sweeper, portrait 402x874"></a> <a href="rare-sweeper-l.jpg"><img src="rare-sweeper-l.jpg" height="180" alt="A rare: the Gilded Sweeper, landscape 874x402"></a> <a href="rare-sweeper-d.jpg"><img src="rare-sweeper-d.jpg" height="180" alt="A rare: the Gilded Sweeper, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The Gilded Sweeper, a rare sweeper bot in gold, on the wet stone of the square.
- **Where:** Taiping Ward, level 5.
- **Why:** A rare sweeper in gold (src/game/data/enemies.ts).

## Elite: Red Pole Kwan

<a href="elite-red-pole-p.jpg"><img src="elite-red-pole-p.jpg" height="180" alt="Elite: Red Pole Kwan, portrait 402x874"></a> <a href="elite-red-pole-l.jpg"><img src="elite-red-pole-l.jpg" height="180" alt="Elite: Red Pole Kwan, landscape 874x402"></a> <a href="elite-red-pole-d.jpg"><img src="elite-red-pole-d.jpg" height="180" alt="Elite: Red Pole Kwan, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** Red Pole Kwan, the Neon Visors' enforcer, red-lit in the market with his name over his bar.
- **Where:** The Lantern Market, level 4.
- **Why:** The Red Pole is the mq05_red_pole fight; elites carry their own health and damage multipliers (src/game/data/enemies.ts).

## Elite: the Elder of the Ossuary

<a href="elite-ossuary-p.jpg"><img src="elite-ossuary-p.jpg" height="180" alt="Elite: the Elder of the Ossuary, portrait 402x874"></a> <a href="elite-ossuary-l.jpg"><img src="elite-ossuary-l.jpg" height="180" alt="Elite: the Elder of the Ossuary, landscape 874x402"></a> <a href="elite-ossuary-d.jpg"><img src="elite-ossuary-d.jpg" height="180" alt="Elite: the Elder of the Ossuary, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The Elder of the Ossuary in its robe on the green street, its long bar labelled.
- **Where:** Paper Offering Street, level 3.
- **Why:** The elite of mq11_ossuary (src/game/data/enemies.ts).

## Elite: the Slag King

<a href="elite-slag-king-p.jpg"><img src="elite-slag-king-p.jpg" height="180" alt="Elite: the Slag King, portrait 402x874"></a> <a href="elite-slag-king-l.jpg"><img src="elite-slag-king-l.jpg" height="180" alt="Elite: the Slag King, landscape 874x402"></a> <a href="elite-slag-king-d.jpg"><img src="elite-slag-king-d.jpg" height="180" alt="Elite: the Slag King, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** Weak: in portrait the Slag King, White Hot, stands half behind the Courier in the foundry's orange light; in landscape and desktop he stands clear beside him, his name and bar over him.
- **Where:** The Rust Foundry, level 2 (40, -40).
- **Why:** The foundry's elite welder (src/game/data/enemies.ts).

## Elite: the Hollow Emperor

<a href="elite-hollow-emperor-p.jpg"><img src="elite-hollow-emperor-p.jpg" height="180" alt="Elite: the Hollow Emperor, portrait 402x874"></a> <a href="elite-hollow-emperor-l.jpg"><img src="elite-hollow-emperor-l.jpg" height="180" alt="Elite: the Hollow Emperor, landscape 874x402"></a> <a href="elite-hollow-emperor-d.jpg"><img src="elite-hollow-emperor-d.jpg" height="180" alt="Elite: the Hollow Emperor, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The Hollow Emperor, a robed elite, among the masts of the Crown, its level-20 bar labelled.
- **Where:** The Antenna Forest, level 9.
- **Why:** An endgame elite on the Crown (src/game/data/enemies.ts).

## Boss: the Drowned General

<a href="boss-drowned-general-p.jpg"><img src="boss-drowned-general-p.jpg" height="180" alt="Boss: the Drowned General, portrait 402x874"></a> <a href="boss-drowned-general-l.jpg"><img src="boss-drowned-general-l.jpg" height="180" alt="Boss: the Drowned General, landscape 874x402"></a> <a href="boss-drowned-general-d.jpg"><img src="boss-drowned-general-d.jpg" height="180" alt="Boss: the Drowned General, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** Weak: the boss card 沉寨將軍 THE DROWNED GENERAL, "WHO WALKS MY WALL", and his bar over the Courier's swing; the General is a dark figure at the back of his hall.
- **Where:** The Drowned General's hall in the drowned fort, level 1 (-98, -148).
- **Why:** The first mini dungeon's boss (DEFS in src/core/dungeons.ts).

## Boss: Madam Xu of the Golden Carp

<a href="boss-madam-xu-p.jpg"><img src="boss-madam-xu-p.jpg" height="180" alt="Boss: Madam Xu of the Golden Carp, portrait 402x874"></a> <a href="boss-madam-xu-l.jpg"><img src="boss-madam-xu-l.jpg" height="180" alt="Boss: Madam Xu of the Golden Carp, landscape 874x402"></a> <a href="boss-madam-xu-d.jpg"><img src="boss-madam-xu-d.jpg" height="180" alt="Boss: Madam Xu of the Golden Carp, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** Weak: Madam Xu's card 金鯉徐夫人 over her bar on the gold-lit gaming floor; the room is tight, so the camera sits close behind the Courier and she is hard to make out.
- **Where:** The Golden Carp's gaming floor, level 1 (130, 172).
- **Why:** The second mini dungeon's boss (DEFS in src/core/dungeons.ts).

## Boss: the Abbot of Wires

<a href="boss-abbot-p.jpg"><img src="boss-abbot-p.jpg" height="180" alt="Boss: the Abbot of Wires, portrait 402x874"></a> <a href="boss-abbot-l.jpg"><img src="boss-abbot-l.jpg" height="180" alt="Boss: the Abbot of Wires, landscape 874x402"></a> <a href="boss-abbot-d.jpg"><img src="boss-abbot-d.jpg" height="180" alt="Boss: the Abbot of Wires, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The Abbot of Wires in violet among the pagoda's server racks, his card 線院方丈 "I AM THE PRAYER THAT RUNS FOREVER" over his bar.
- **Where:** The lowest tier of the server pagoda, under the Crown.
- **Why:** The third mini dungeon's boss (DEFS in src/core/dungeons.ts; PAGODA in src/world/rail.ts).

## The Dragon of Nine Coils

<a href="dragon-p.jpg"><img src="dragon-p.jpg" height="180" alt="The Dragon of Nine Coils, portrait 402x874"></a> <a href="dragon-l.jpg"><img src="dragon-l.jpg" height="180" alt="The Dragon of Nine Coils, landscape 874x402"></a> <a href="dragon-d.jpg"><img src="dragon-d.jpg" height="180" alt="The Dragon of Nine Coils, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The Dragon of Nine Coils, a long coiled body of red and cyan light, wrapping past the Courier on the Dragon Crown, the card 九龍 DRAGON OF NINE COILS, "Cut it apart".
- **Where:** The Dragon Crown, level 9, 34 m over the Crown (0, 472, 0), in the typhoon.
- **Why:** The final boss (mq22_nine_coils; src/core/dragon.ts).

## The Dragon of Nine Coils, close

<a href="dragon-close-p.jpg"><img src="dragon-close-p.jpg" height="180" alt="The Dragon of Nine Coils, close, portrait 402x874"></a> <a href="dragon-close-l.jpg"><img src="dragon-close-l.jpg" height="180" alt="The Dragon of Nine Coils, close, landscape 874x402"></a> <a href="dragon-close-d.jpg"><img src="dragon-close-d.jpg" height="180" alt="The Dragon of Nine Coils, close, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** Two seconds on, the dragon's head swung in close over the Courier: gold horns, red fins and its cyan spine lit, a white glare at its brow, the name card fading under its bar.
- **Where:** The Dragon Crown, level 9.
- **Why:** It "circles in the storm, rakes the ring with its length, breathes lightning, and brings its head down on you" (src/core/dragon.ts).
