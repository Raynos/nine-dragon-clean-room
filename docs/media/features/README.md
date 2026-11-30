# Features

One showcase per system: getting around, the rides, the story, the world's life and the RPG.

Re-shoot: `node tools/media/shoot.mjs features/` (see `../README.md`). Captions live in `tools/media/shots.js`; regenerate this file with `node tools/media/readme.mjs`.

## Contents

- [The wrist grapple](#the-wrist-grapple)
- [The umbrella glide](#the-umbrella-glide)
- [The freefall dive down the Throat](#the-freefall-dive-down-the-throat)
- [The monorail at Southern Cross](#the-monorail-at-southern-cross)
- [Riding the monorail's roof](#riding-the-monorails-roof)
- [The cable car down the Throat](#the-cable-car-down-the-throat)
- [The vein lift up to the Dragon Crown](#the-vein-lift-up-to-the-dragon-crown)
- [A Dragon Line dock](#a-dragon-line-dock)
- [Riding the Dragon Line](#riding-the-dragon-line)
- [The sky screen overhead](#the-sky-screen-overhead)
- [The levels below, down the Throat](#the-levels-below-down-the-throat)
- [The market crowd](#the-market-crowd)
- [Happening: the Lantern Festival](#happening-the-lantern-festival)
- [Happening: the Ghost Procession](#happening-the-ghost-procession)
- [Happening: the Midnight Rush](#happening-the-midnight-rush)
- [Happening: a Neon Visor raid](#happening-a-neon-visor-raid)
- [Happening: the Steam Burst](#happening-the-steam-burst)
- [Happening: Typhoon Signal No. 10](#happening-typhoon-signal-no-10)
- [A Dragon Seal](#a-dragon-seal)
- [A mini dungeon's door](#a-mini-dungeons-door)
- [Loot from a kill](#loot-from-a-kill)
- [Drinking a remedy](#drinking-a-remedy)

## The wrist grapple

![The wrist grapple](grapple.jpg)

- **What:** The Courier mid-zip, pulled up off the square toward a grapple point by the Wishing Banyan, the canopy ring overhead.
- **Where:** Nine Dragon Square, level 5, zipping up toward the canopy.
- **Why:** "The wrist grapple: hook any sign, mast or balcony and swing up the side of the city" (ZONE-DESCRIPTION.md, Getting around); Player.startZip in src/actors/player.ts.

## The umbrella glide

![The umbrella glide](umbrella-glide.jpg)

- **What:** The red umbrella open over the Courier, drifting off the terrace's railing above the Throat, the line "九龍喉 · NINE LEVELS OF NEON MIST BELOW" fading in over the frame.
- **Where:** Off the Leap on the Teahouse Terraces, level 6 (-30, -30), gliding out over the Throat.
- **Why:** "The umbrella glide: open it to drift down" (ZONE-DESCRIPTION.md); Tea Master Lu teaches it in mq08_umbrella (Player.tickGlide).

## The freefall dive down the Throat

![The freefall dive down the Throat](freefall.jpg)

- **What:** Diving head first down the Throat, the ring of Rail City's rim around the Courier and its banner, 軌城 RAIL CITY, "Level 7 of 9", as the level streams in.
- **Where:** Inside the Dragon's Throat, falling past level 7.
- **Why:** "The freefall: dive a well through level after level" (ZONE-DESCRIPTION.md); the dive and its speed lines are Player.tickDive.

## The monorail at Southern Cross

![The monorail at Southern Cross](monorail-station.jpg)

- **What:** The monorail pulled in at Southern Cross: its cars along the lit deck, the station's name board and Conductor Pang waiting on the platform.
- **Where:** Southern Cross Station, level 7, on the platform as the train pulls in.
- **Why:** "A monorail runs through a tower: ride it, or fight on its roof" (ZONE-DESCRIPTION.md); the loop and stations are RAIL and RAIL_STATIONS in src/world/rail.ts.

## Riding the monorail's roof

![Riding the monorail's roof](monorail-roof.jpg)

- **What:** Standing on the middle car's roof as the train runs into Southern Cross, its neon trim under the Courier's feet and the station's banner 南十字站 overhead.
- **Where:** On the middle car's roof, level 7, crossing the south avenue at speed.
- **Why:** "Ride it, or fight on its roof" (ZONE-DESCRIPTION.md); the roof is a moving physics platform (Train in src/core/rides.ts).

## The cable car down the Throat

![The cable car down the Throat](cable-car.jpg)

- **What:** The cable car's gondola hanging in the Throat with the Courier aboard, Taiping Ward's banner 太平坊 up as it passes level 5, the lit wells' walls all round.
- **Where:** The cable car from the Teahouse Terraces rim (6) down through the Throat to the Lantern Market (4).
- **Why:** One of the city's rides (CABLE in src/world/rail.ts; CableCar in src/core/rides.ts).

## The vein lift up to the Dragon Crown

![The vein lift up to the Dragon Crown](crown-lift.jpg)

- **What:** The lift's violet disc carrying the Courier up the vein from the pagoda hub, sparks falling off it, the crown's towers around.
- **Where:** The lift from the pagoda hub (level 9) up the vein to the Dragon Crown.
- **Why:** The last climb before the final boss (Lift in src/core/rides.ts; PAGODA.crownY in src/world/rail.ts).

## A Dragon Line dock

![A Dragon Line dock](dragon-line-dock.jpg)

- **What:** The Rust Foundry's Dragon Line dock: a gold frame on the rim with a column of green light rising from it and green lamps around, the "Call the Dragon Line" button up.
- **Where:** The Dragon Line dock on the Rust Foundry, level 2.
- **Why:** "The Dragon Line: fast travel between the levels you have found" (ZONE-DESCRIPTION.md, Getting around); docks are dock_1..dock_9 (src/game/data/interactables.ts).

## Riding the Dragon Line

![Riding the Dragon Line](dragon-line-ride.jpg)

- **What:** The moment the Dragon Line is called: a green ring bursts out round the Courier and sparks rise before the fade.
- **Where:** At the level 5 dock (38, -38), the instant the Dragon Line is called to the Rust Foundry.
- **Why:** The line's green burst and the fade cover the level change (Game.travel, src/core/game.ts).

## The sky screen overhead

![The sky screen overhead](sky-screen.jpg)

- **What:** Weak: looking straight up under the market's gate: its 夜市 neon, lanterns and wires; the sky screen itself is mostly behind the arch.
- **Where:** The Lantern Market, level 4, looking straight up.
- **Why:** "Every level feels like the ground: a real street, a sky screen overhead" (ZONE-DESCRIPTION.md, Shape); THEMES in src/world/theme.ts give each level its sky.

## The levels below, down the Throat

![The levels below, down the Throat](levels-below.jpg)

- **What:** Straight down over the rim's railing: the Heart Pavilion's roof on level 5 far below, the Throat's walls lit with the windows of the levels between.
- **Where:** The Throat's south rim on the Teahouse Terraces, level 6, looking down.
- **Why:** Only the level you stand on is built in full; the others show as lit shaft impostors (City in src/world/city.ts, shaft.ts).

## The market crowd

![The market crowd](crowd.jpg)

- **What:** Walkers on the market street by the 夜市 gate, the Courier among them under the lantern lines.
- **Where:** The Lantern Market street, level 4.
- **Why:** "Alive and dense" (README.md, The bar); walkers fill the streets of the active level (Crowd in src/core/crowd.ts).

## Happening: the Lantern Festival

![Happening: the Lantern Festival](lantern-festival.jpg)

- **What:** The festival's banner, 元宵燈會 LANTERN FESTIVAL, "Lanterns go up the length of the street and riddles hang under every one", over the square, its tracker card under the quest.
- **Where:** Nine Dragon Square, level 5, during the Lantern Festival.
- **Why:** "Lanterns go up the length of the street and riddles hang under every one" (src/game/data/happenings.ts).

## Happening: the Ghost Procession

![Happening: the Ghost Procession](ghost-procession.jpg)

- **What:** A paper bride hopping in beside the Courier on Paper Offering Street, the Ghost Procession's tracker ("Break up the ghost wedding") under the quest.
- **Where:** Paper Offering Street, level 3.
- **Why:** "A wedding of the dead hops down Paper Offering Street" (src/game/data/happenings.ts).

## Happening: the Midnight Rush

![Happening: the Midnight Rush](market-rush.jpg)

- **What:** The Midnight Rush's tracker ("Beat back the looters") under the quest card, the Courier at the market gate with a tough on the right.
- **Where:** The Lantern Market, level 4.
- **Why:** "A crate of contraband neon lands in the market. Every stall-holder, thief and tough on the level goes for it" (src/game/data/happenings.ts).

## Happening: a Neon Visor raid

![Happening: a Neon Visor raid](triad-raid.jpg)

- **What:** A Visor crew round the Courier on the terrace by the Opera Stage, the raid's tracker ("Send the Visor crew packing") at the right.
- **Where:** The Teahouse Terraces, level 6.
- **Why:** "Visor crews sweep the street to collect protection money" (src/game/data/happenings.ts).

## Happening: the Steam Burst

![Happening: the Steam Burst](steam-burst.jpg)

- **What:** Steam and a welder's flare glowing white beside the Courier in the foundry, the Steam Burst's tracker ("Cut down the welders in the steam") at the right.
- **Where:** The Rust Foundry, level 2.
- **Why:** "The pumps choke and the pipes blow. White steam fills the streets" (src/game/data/happenings.ts).

## Happening: Typhoon Signal No. 10

![Happening: Typhoon Signal No. 10](typhoon-signal.jpg)

- **What:** Typhoon Signal No. 10's tracker ("Silence the monks calling the storm") over the Antenna Forest, the rain driving across the masts.
- **Where:** The Antenna Forest, level 9.
- **Why:** "Rain goes sideways, the antennas scream, and no umbrella will hold" (src/game/data/happenings.ts); the storm is Weather's typhoon (src/core/weather.ts).

## A Dragon Seal

![A Dragon Seal](dragon-seal.jpg)

- **What:** The Dragon Seal's marker at the Market Cross ahead of the Courier, the level's banner 燈籠夜市 LANTERN MARKET, "Discovered", overhead.
- **Where:** The Dragon Seal at the Market Cross, level 4.
- **Why:** One seal per level; relighting them is the main story's spine (seal_1..seal_9 in src/game/data/interactables.ts).

## A mini dungeon's door

![A mini dungeon's door](dungeon-door.jpg)

- **What:** The breach in the drowned fort's wall, its banner 寨缺 FORT BREACH, "Discovered", over the Sump's dark street.
- **Where:** The breach in the drowned fort's wall, level 1.
- **Why:** "Three mini dungeons" (ZONE-DESCRIPTION.md, Quests); the fort is the first (DEFS in src/core/dungeons.ts).

## Loot from a kill

![Loot from a kill](loot.jpg)

- **What:** The hit that drops a Market Tough: damage numbers, the body falling, and its XP and cash in the left-hand feed.
- **Where:** The Lantern Market, level 4, as a Market Tough falls.
- **Why:** Kills drop cash and items by loot table (RPG.applyDrops, src/game/rpg.ts; tables in src/game/data/loot.ts).

## Drinking a remedy

![Drinking a remedy](heal.jpg)

- **What:** An Egg Tart eaten at 40% health: the "+ Egg Tart" toast in green and green sparks round the Courier's feet.
- **Where:** Nine Dragon Square, level 5, at 40% health.
- **Why:** The heal button drinks the best remedy in the bag (Game.usePotion, src/core/game.ts; items in src/game/data/items.ts).
