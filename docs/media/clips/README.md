# Clips

Short gameplay videos, each 10 s or less, H.264 at 30 fps with no sound, frame-stepped on a fixed clock: the game is frozen, stepped two 60 Hz frames, and captured, for every video frame.

Re-shoot: `node tools/media/shoot.mjs clips/` (see `../README.md`). Captions live in `tools/media/clips.js`; regenerate this file with `node tools/media/readme.mjs`.

## Contents

- [A walk across Nine Dragon Square](#a-walk-across-nine-dragon-square)
- [Through the Lantern Market in a downpour](#through-the-lantern-market-in-a-downpour)
- [Grappling up the square](#grappling-up-the-square)
- [The umbrella glide over the Throat](#the-umbrella-glide-over-the-throat)
- [The freefall: diving down the Throat](#the-freefall-diving-down-the-throat)
- [The monorail into Southern Cross](#the-monorail-into-southern-cross)
- [Riding the monorail's roof](#riding-the-monorails-roof)
- [The cable car down the Throat](#the-cable-car-down-the-throat)
- [Up the vein to the Dragon Crown](#up-the-vein-to-the-dragon-crown)
- [Taking the Dragon Line](#taking-the-dragon-line)
- [A street fight with the jian](#a-street-fight-with-the-jian)
- [The guandao against the foundry's welders](#the-guandao-against-the-foundrys-welders)
- [First person with the crossbow](#first-person-with-the-crossbow)
- [The firework launcher in the market](#the-firework-launcher-in-the-market)
- [The Drowned General](#the-drowned-general)
- [The Dragon of Nine Coils rises](#the-dragon-of-nine-coils-rises)
- [The blackout kills the neon](#the-blackout-kills-the-neon)
- [The typhoon on the Crown](#the-typhoon-on-the-crown)
- [A conversation with Granny Mei](#a-conversation-with-granny-mei)

## A walk across Nine Dragon Square

[![A walk across Nine Dragon Square](square-walk.jpg)](square-walk.mp4)

Video: [square-walk.mp4](square-walk.mp4), 8 s, portrait 402x874, 1551 KB.

- **What:** Eight seconds walking north across Nine Dragon Square in the drizzle: lantern lines overhead, the wet stone throwing back their light, the ward's towers and the Throat's railing ahead, the game's camera following.
- **Where:** Nine Dragon Square, level 5, walking north toward the Throat.
- **Why:** The first street a new game shows (SPAWN in src/core/constants.ts).

## Through the Lantern Market in a downpour

[![Through the Lantern Market in a downpour](market-in-the-rain.jpg)](market-in-the-rain.mp4)

Video: [market-in-the-rain.mp4](market-in-the-rain.mp4), 8 s, portrait 402x874, 2206 KB.

- **What:** Running up the Lantern Market in a downpour, under rows of red lanterns and past the stalls, the banner 燈籠夜市 LANTERN MARKET coming up as the area is found.
- **Where:** The Lantern Market, level 4, running north up the market street from (0, -58).
- **Why:** "Weather with weight" (ZONE-DESCRIPTION.md); the downpour is one of the Weather kinds (src/core/weather.ts).

## Grappling up the square

[![Grappling up the square](grapple-up.jpg)](grapple-up.mp4)

Video: [grapple-up.mp4](grapple-up.mp4), 7 s, portrait 402x874, 1468 KB.

- **What:** Three grapple zips off the square: up toward the canopy, across to the Wishing Banyan (its banner 許願樹 comes up) and on, the cable flashing out each time.
- **Where:** Nine Dragon Square, level 5, from the stone up toward the canopy and the Wishing Banyan.
- **Why:** "The wrist grapple: hook any sign, mast or balcony" (ZONE-DESCRIPTION.md); Player.startZip in src/actors/player.ts.

## The umbrella glide over the Throat

[![The umbrella glide over the Throat](glide-over-the-throat.jpg)](glide-over-the-throat.mp4)

Video: [glide-over-the-throat.mp4](glide-over-the-throat.mp4), 7 s, portrait 402x874, 1558 KB.

- **What:** The red umbrella opens off the Leap and the Courier drifts down over the terraces' red railings and roofs toward the Throat's far side.
- **Where:** Off the Leap on the Teahouse Terraces, level 6 (-30, -30), out over the Throat.
- **Why:** "The umbrella glide: open it to drift down" (ZONE-DESCRIPTION.md); Player.tickGlide.

## The freefall: diving down the Throat

[![The freefall: diving down the Throat](freefall.jpg)](freefall.mp4)

Video: [freefall.mp4](freefall.mp4), 6 s, portrait 402x874, 1608 KB.

- **What:** A head-first dive down the Throat: level after level streams past, Taiping Ward's banner 太平坊 on the way down, until the Courier lands on a bridge in the Lantern Market under its 夜市 banner.
- **Where:** The Dragon's Throat from under the Cloud Pavilions (8) down to a bridge in the Lantern Market (4).
- **Why:** "The freefall: dive a well through level after level" (ZONE-DESCRIPTION.md). Each level is built as the hero falls into it (Game.update, level streaming by altitude); its yields run on the stepped clock here.

## The monorail into Southern Cross

[![The monorail into Southern Cross](monorail.jpg)](monorail.mp4)

Video: [monorail.mp4](monorail.mp4), 9 s, portrait 402x874, 619 KB.

- **What:** The monorail running in along the loop and braking into Southern Cross, Conductor Pang waiting on the lit deck.
- **Where:** Southern Cross Station, level 7, on the deck.
- **Why:** The Rail City monorail loop (RAIL and RAIL_STATIONS in src/world/rail.ts; Train in src/core/rides.ts).

## Riding the monorail's roof

[![Riding the monorail's roof](monorail-roof.jpg)](monorail-roof.mp4)

Video: [monorail-roof.mp4](monorail-roof.mp4), 8 s, portrait 402x874, 1297 KB.

- **What:** Riding the middle car's roof into Southern Cross, its neon trim under the Courier's feet, the station's banner 南十字站 up and Rail City's towers sliding past.
- **Where:** On the middle car's roof, level 7, along the loop.
- **Why:** "Ride it, or fight on its roof" (ZONE-DESCRIPTION.md); the roof is a moving physics platform (Train in src/core/rides.ts).

## The cable car down the Throat

[![The cable car down the Throat](cable-car.jpg)](cable-car.mp4)

Video: [cable-car.mp4](cable-car.mp4), 10 s, portrait 402x874, 2455 KB.

- **What:** The cable car from the Teahouse Terraces down through the Throat: Taiping Ward's banner 太平坊 as it passes level 5, then the Lantern Market's 夜市 as it arrives.
- **Where:** From the Teahouse Terraces rim (6) into the Throat toward the Lantern Market (4).
- **Why:** CABLE in src/world/rail.ts; CableCar in src/core/rides.ts.

## Up the vein to the Dragon Crown

[![Up the vein to the Dragon Crown](crown-lift.jpg)](crown-lift.mp4)

Video: [crown-lift.mp4](crown-lift.mp4), 8 s, portrait 402x874, 1365 KB.

- **What:** The lift's violet disc carrying the Courier up the vein to the Dragon Crown, sparks falling, the banner 龍冠臺 DRAGON CROWN at the top.
- **Where:** The pagoda hub, level 9, up to the Dragon Crown 34 m above.
- **Why:** The last climb before the final boss (Lift in src/core/rides.ts).

## Taking the Dragon Line

[![Taking the Dragon Line](dragon-line.jpg)](dragon-line.mp4)

Video: [dragon-line.mp4](dragon-line.mp4), 6 s, portrait 402x874, 347 KB.

- **What:** Weak: the Dragon Line called at the level 5 dock: the green burst, the fade, and the arrival at the Rust Foundry under its banner 鏽爐; at the arrival a stall's awning stands between the camera and the Courier.
- **Where:** From the level 5 dock (38, -38) to the Rust Foundry's (level 2).
- **Why:** "The Dragon Line: fast travel between the levels you have found" (ZONE-DESCRIPTION.md); Game.travel. Its fade timer runs on the stepped clock here.

## A street fight with the jian

[![A street fight with the jian](jian-fight.jpg)](jian-fight.mp4)

Video: [jian-fight.mp4](jian-fight.mp4), 8 s, portrait 402x874, 1656 KB.

- **What:** Four rounds of jian combos and dodges through Rat Gang thugs and a sweeper: blade arcs, damage numbers, the loot feed counting kills.
- **Where:** Taiping Ward, level 5 (0, 112), against Rat Gang thugs and a sweeper.
- **Why:** "Every swing ... is juicy, with real weight" (README.md, The bar); the jian's combo is in src/actors/player.ts.

## The guandao against the foundry's welders

[![The guandao against the foundry's welders](guandao-fight.jpg)](guandao-fight.mp4)

Video: [guandao-fight.mp4](guandao-fight.mp4), 8 s, portrait 402x874, 1520 KB.

- **What:** Weak: guandao sweeps and the hook against welders and a mech; the welders' torch flames flare white over much of the frame, and the fight drifts by the Dragon Line dock.
- **Where:** The Rust Foundry, level 2 (40, -40).
- **Why:** The guandao hits a wide arc and its skill hooks (src/game/data/weapons.ts; src/actors/player.ts).

## First person with the crossbow

[![First person with the crossbow](crossbow.jpg)](crossbow.mp4)

Video: [crossbow.mp4](crossbow.mp4), 7 s, portrait 402x874, 1563 KB.

- **What:** First person: aim down the crossbow, a ten-bolt volley that drops the porcelain guards, then a reload.
- **Where:** The Jade Garden, level 8 (0, 142), against porcelain guards.
- **Why:** "With a ranged weapon in hand the game goes first person, like PUBG Mobile" (README.md, Camera); src/combat/gun.ts.

## The firework launcher in the market

[![The firework launcher in the market](fireworks.jpg)](fireworks.mp4)

Video: [fireworks.mp4](fireworks.mp4), 7 s, portrait 402x874, 1369 KB.

- **What:** Four rockets from the firework launcher down the market street at the toughs under the 夜市 arch.
- **Where:** The Lantern Market, level 4 (0, -62).
- **Why:** "Rockets weave down a crowded alley, then burst in gold and cinnabar" (ZONE-DESCRIPTION.md).

## The Drowned General

[![The Drowned General](boss-drowned-general.jpg)](boss-drowned-general.mp4)

Video: [boss-drowned-general.mp4](boss-drowned-general.mp4), 9 s, portrait 402x874, 1021 KB.

- **What:** The Drowned General's entrance card, then the fight: the General crossing his hall to the Courier, jian combos and dodges, his bar dropping.
- **Where:** The Drowned General's hall in the drowned fort, level 1 (-98, -148).
- **Why:** The first mini dungeon's boss: its entrance card and its bar (DEFS in src/core/dungeons.ts).

## The Dragon of Nine Coils rises

[![The Dragon of Nine Coils rises](dragon-p.jpg)](dragon-p.mp4)

Video: [dragon-p.mp4](dragon-p.mp4), 10 s, portrait 402x874, 1918 KB.

- **What:** The Dragon of Nine Coils rising out of the Throat onto the Crown in the typhoon, its card 九龍 DRAGON OF NINE COILS, "Cut it apart", as it coils past the Courier.
- **Where:** The Dragon Crown, level 9, in the typhoon.
- **Why:** The final boss rises out of the Throat and circles the ring once before it fights (mq22_nine_coils; the 'rise' mode in src/core/dragon.ts).

## The blackout kills the neon

[![The blackout kills the neon](blackout.jpg)](blackout.mp4)

Video: [blackout.mp4](blackout.mp4), 7 s, portrait 402x874, 599 KB.

- **What:** The Blackout falling on Paper Offering Street: the street lamps die, the card 停電 BLACKOUT, "Every sign on the level dies at once", and the jiangshi coming in out of the dark.
- **Where:** Paper Offering Street, level 3.
- **Why:** "A blackout that kills the neon" (ZONE-DESCRIPTION.md, Quests; blackout in src/game/data/happenings.ts).

## The typhoon on the Crown

[![The typhoon on the Crown](typhoon.jpg)](typhoon.mp4)

Video: [typhoon.mp4](typhoon.mp4), 7 s, portrait 402x874, 1752 KB.

- **What:** Walking north through the Antenna Forest in the typhoon, rain driven sideways, the banner 天線林 ANTENNA FOREST as the area is found.
- **Where:** The Antenna Forest, level 9, walking north into the storm.
- **Why:** "Typhoons that take your glide" (ZONE-DESCRIPTION.md); Weather's typhoon (src/core/weather.ts).

## A conversation with Granny Mei

[![A conversation with Granny Mei](conversation.jpg)](conversation.mp4)

Video: [conversation.mp4](conversation.mp4), 7 s, portrait 402x874, 452 KB.

- **What:** Granny Mei at her teahouse: the camera closes in on her, her line types out ("Is that my seal? Give it here...") and the choice comes up.
- **Where:** Granny Mei at the Jade Rabbit Teahouse, level 5.
- **Why:** Conversations frame the speaker and type their lines out with a blip per letter group (src/ui/dialogue.ts).
