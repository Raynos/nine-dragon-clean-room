# Combat

Melee, ranged, the grapple, enemies of every band, rares, elites and bosses, staged with the hero kept alive (health never below 85%), natural spawns off and the camera held. Portrait unless the title says otherwise.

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
- [The Dragon of Nine Coils, landscape](#the-dragon-of-nine-coils-landscape)

## The neon jian: a combo

![The neon jian: a combo](jian-combo.jpg)

- **What:** The third stroke of a jian combo: a cyan blade trail hanging in the rain and gold damage numbers; the thugs are already down, and the left-hand feed counts the XP, cash and loot.
- **Where:** Taiping Ward, level 5 (0, 112), against Rat Gang thugs.
- **Why:** "A neon jian whose strokes hang glowing in the mist" (ZONE-DESCRIPTION.md, Weapons); the jian combo is in src/actors/player.ts.

## The jian's skill: the flying thrust

![The jian's skill: the flying thrust](jian-flying-thrust.jpg)

- **What:** The jian's skill: the Courier lunging through a Neon Visor Blade, a ring of light where it hits and the 技 button dark while it cools.
- **Where:** The Lantern Market, level 4, against two Neon Visor Blades.
- **Why:** The skill button (技) is each melee weapon's heavy move; the jian lunges through the target (SKILL in src/actors/player.ts).

## The guandao hooks a foe

![The guandao hooks a foe](guandao-hook.jpg)

- **What:** The guandao's hook: the Visor Blade lifted off its feet and thrown past the Courier toward the drop.
- **Where:** The Teahouse Terraces, level 6 (0, -76).
- **Why:** "A hooked guandao that catches a foe and throws them over the rail" (ZONE-DESCRIPTION.md); Game.throwDir picks the nearest drop (src/core/game.ts).

## The guandao's sweep

![The guandao's sweep](guandao-sweep.jpg)

- **What:** A guandao sweep hitting three at once: white hit flashes on two welders and the mech, their bars and damage numbers over them.
- **Where:** The Rust Foundry, level 2 (40, -40), against welders and a mech.
- **Why:** The guandao hits a wide arc (weapons.ts: "hits a 160° arc").

## The rope dart

![The rope dart](rope-dart.jpg)

- **What:** The rope dart's wide sweep through three jiangshi at once, green-white hit flashes and damage numbers over Coffin Row's lamps.
- **Where:** Paper Offering Street, level 3 (0, 124), against jiangshi.
- **Why:** The third melee weapon: long reach sweeps (ropedart in src/game/data/weapons.ts).

## The repeating crossbow

![The repeating crossbow](crossbow-volley.jpg)

- **What:** First person with the repeating crossbow mid-volley: the bow's glowing stock low right, two porcelain guards ahead in the Jade Garden, 5/10 bolts left.
- **Where:** The Jade Garden, level 8 (0, 142), in first person against porcelain guards.
- **Why:** Ranged weapons go first person (README.md, Camera); bolts in src/combat/gun.ts.

## A charged bolt jumps between foes

![A charged bolt jumps between foes](crossbow-charged.jpg)

- **What:** A charged bolt: green lightning jumping between three drowned on the wet dock, each with its name, bar and a big damage number.
- **Where:** The Sump Dock, level 1 (0, 84), aimed down sights, in a downpour.
- **Why:** "A repeating crossbow whose charged bolts jump between foes on wet stone" (ZONE-DESCRIPTION.md).

## The firework launcher

![The firework launcher](firework-launcher.jpg)

- **What:** The firework launcher on the shoulder after a rocket: damage numbers over a row of Market Toughs and a Visor Gunner under the 夜市 arch, 3/4 rockets left.
- **Where:** The Lantern Market, level 4 (0, -62).
- **Why:** "A firework launcher whose rockets weave down a crowded alley, then burst in gold and cinnabar" (ZONE-DESCRIPTION.md).

## Thunder talismans

![Thunder talismans](thunder-talismans.jpg)

- **What:** First person with a thunder talisman in hand: a storm monk at the far end of the Antenna Forest struck for 475, a bolt of lightning beside it, 5/6 talismans left.
- **Where:** The Antenna Forest, level 9 (-90, 104).
- **Why:** The third ranged weapon: talismans thrown in a fan (thunder in src/game/data/weapons.ts; src/combat/gun.ts).

## A plunging strike

![A plunging strike](plunge.jpg)

- **What:** The plunging strike landing: a gold shock ring and white-hot hits on the Rat Gang thugs around the Courier, the loot feed ticking up.
- **Where:** Taiping Ward, level 5, landing among three Rat Gang thugs.
- **Why:** Attack in the air from height slams down and sweeps the ring around the landing (Player.startPlunge, src/actors/player.ts).

## A perfect dodge

![A perfect dodge](perfect-dodge.jpg)

- **What:** Weak: the Courier mid-dodge past a Neon Visor Blade by the Opera Stage; the dodge's slow-motion does not read in a still, and the Blade is the small figure behind.
- **Where:** The Teahouse Terraces, level 6, under a Neon Visor Blade's swing.
- **Why:** A dodge at the last instant slows the world and refills stamina (Player.hurt, src/actors/player.ts).

## Enemies, levels 1-3: the Rat Gang and rogue sweepers

![Enemies, levels 1-3: the Rat Gang and rogue sweepers](band-1-3.jpg)

- **What:** Two Rat Gang thugs and two rogue sweepers lined up on the square, a sweeper's spark charging on the left.
- **Where:** Taiping Ward, level 5 (0, 112).
- **Why:** The first band, on the start level (LEVELS in src/core/constants.ts; src/game/data/enemies.ts).

## Enemies, levels 4-6: the Neon Visors

![Enemies, levels 4-6: the Neon Visors](band-4-6.jpg)

- **What:** A Neon Visor Blade, Market Tough, Visor Gunner, Pit Brawler and Painted-Face Assassin under the market's lanterns.
- **Where:** The Lantern Market, level 4 (0, -62).
- **Why:** The Lantern Market and Teahouse Terraces band (src/game/data/enemies.ts).

## Enemies, levels 7-9: jiangshi and the Iron Rail gang

![Enemies, levels 7-9: jiangshi and the Iron Rail gang](band-7-9.jpg)

- **What:** Wired jiangshi, a paper bride, Iron Rail Cutter and Breaker and a signal drone in the green of the Ghost Alleys.
- **Where:** Paper Offering Street, level 3 (0, 124).
- **Why:** "Things that hop" (LEVELS); the Ghost Alleys and Rail City band (src/game/data/enemies.ts).

## Enemies, levels 10-12: the Foundry and the porcelain guard

![Enemies, levels 10-12: the Foundry and the porcelain guard](band-10-12.jpg)

- **What:** Rust welders, porcelain guards, a scavenger mech and a crane drone in the pale Jade Garden.
- **Where:** The Jade Garden, level 8 (0, 142).
- **Why:** The Rust Foundry and Cloud Pavilions band (src/game/data/enemies.ts).

## Enemies, levels 13-15: the drowned and the Golden Carp's staff

![Enemies, levels 13-15: the drowned and the Golden Carp's staff](band-13-15.jpg)

- **What:** A Drowned One, a Golden Carp waiter and bouncer, a ghost of the garrison and a bloated jiangshi by the Sump's dock.
- **Where:** The Sump Dock, level 1 (0, 84).
- **Why:** The Sump band: drowned, fort ghosts and Golden Carp staff (src/game/data/enemies.ts).

## Enemies, levels 16-20: the Crown

![Enemies, levels 16-20: the Crown](band-16-20.jpg)

- **What:** Storm monks, a crown hornet, a pagoda warden and a coil warden among the masts of the Antenna Forest.
- **Where:** The Antenna Forest, level 9 (-90, 104).
- **Why:** The Crown band and the endgame (src/game/data/enemies.ts).

## A rare: the Rat Gang Big Brother

![A rare: the Rat Gang Big Brother](rare.jpg)

- **What:** Rat Gang Big Brother, a rare in a gold-tinted jacket, his own name over his bar.
- **Where:** Taiping Ward, level 5.
- **Why:** Each common type has a rare variant with its own name, tint and better loot (rare in src/game/data/enemies.ts; forceRare in balance.ts).

## A rare: the Gilded Sweeper

![A rare: the Gilded Sweeper](rare-sweeper.jpg)

- **What:** The Gilded Sweeper, a rare sweeper bot in gold, on the wet stone of the square.
- **Where:** Taiping Ward, level 5.
- **Why:** A rare sweeper in gold (src/game/data/enemies.ts).

## Elite: Red Pole Kwan

![Elite: Red Pole Kwan](elite-red-pole.jpg)

- **What:** Red Pole Kwan, the Neon Visors' enforcer, red-lit in the market with his name over his bar.
- **Where:** The Lantern Market, level 4.
- **Why:** The Red Pole is the mq05_red_pole fight; elites carry their own health and damage multipliers (src/game/data/enemies.ts).

## Elite: the Elder of the Ossuary

![Elite: the Elder of the Ossuary](elite-ossuary.jpg)

- **What:** The Elder of the Ossuary in its robe on the green street, its long bar labelled.
- **Where:** Paper Offering Street, level 3.
- **Why:** The elite of mq11_ossuary (src/game/data/enemies.ts).

## Elite: the Slag King

![Elite: the Slag King](elite-slag-king.jpg)

- **What:** Weak: the Slag King, White Hot, in the foundry's orange light; his name and bar show, but he stands half behind the Courier.
- **Where:** The Rust Foundry, level 2 (40, -40).
- **Why:** The foundry's elite welder (src/game/data/enemies.ts).

## Elite: the Hollow Emperor

![Elite: the Hollow Emperor](elite-hollow-emperor.jpg)

- **What:** The Hollow Emperor, a robed elite, among the masts of the Crown, its level-20 bar labelled.
- **Where:** The Antenna Forest, level 9.
- **Why:** An endgame elite on the Crown (src/game/data/enemies.ts).

## Boss: the Drowned General

![Boss: the Drowned General](boss-drowned-general.jpg)

- **What:** Weak: the boss card 沉寨將軍 THE DROWNED GENERAL, "WHO WALKS MY WALL", and his bar over the Courier's swing; the General is a dark figure at the back of his hall.
- **Where:** The Drowned General's hall in the drowned fort, level 1 (-98, -148).
- **Why:** The first mini dungeon's boss (DEFS in src/core/dungeons.ts).

## Boss: Madam Xu of the Golden Carp

![Boss: Madam Xu of the Golden Carp](boss-madam-xu.jpg)

- **What:** Weak: Madam Xu's card 金鯉徐夫人 over her bar on the gold-lit gaming floor; the room is tight, so the camera sits close behind the Courier and she is hard to make out.
- **Where:** The Golden Carp's gaming floor, level 1 (130, 172).
- **Why:** The second mini dungeon's boss (DEFS in src/core/dungeons.ts).

## Boss: the Abbot of Wires

![Boss: the Abbot of Wires](boss-abbot.jpg)

- **What:** The Abbot of Wires in violet among the pagoda's server racks, his card 線院方丈 "I AM THE PRAYER THAT RUNS FOREVER" over his bar.
- **Where:** The lowest tier of the server pagoda, under the Crown.
- **Why:** The third mini dungeon's boss (DEFS in src/core/dungeons.ts; PAGODA in src/world/rail.ts).

## The Dragon of Nine Coils

![The Dragon of Nine Coils](dragon.jpg)

- **What:** The Dragon of Nine Coils, a long coiled body of red and cyan light, wrapping past the Courier on the Dragon Crown, the card 九龍 DRAGON OF NINE COILS, "Cut it apart".
- **Where:** The Dragon Crown, level 9, 34 m over the Crown (0, 472, 0), in the typhoon.
- **Why:** The final boss (mq22_nine_coils; src/core/dragon.ts).

## The Dragon of Nine Coils, landscape

![The Dragon of Nine Coils, landscape](dragon-landscape.jpg)

(landscape 874x402)

- **What:** The dragon's head and coils over the Crown's ring in landscape, a lightning strike flashing white beside the Courier, its bar across the top; the red at the screen's edges is the hurt vignette.
- **Where:** The Dragon Crown, level 9.
- **Why:** The final boss in the landscape layout (src/core/dragon.ts).
