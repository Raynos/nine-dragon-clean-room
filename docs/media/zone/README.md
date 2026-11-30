# The zone, level by level

Every level of the Stack, from the black water of the Sump (level 1) to the Crown (level 9), as a phone player sees it in portrait, HUD on. The light is blue hour always (ZONE-DESCRIPTION.md, Look), so the levels change by their own palettes, the rain (drizzle by default; dry, downpour and the typhoon where a title says so) and the blackout happening instead of a clock. Coordinates are game metres: x west to east, z north to south, y up from the black water; level L's floor is at 6 + (L - 1) x 54 (src/core/constants.ts). The HUD's level and quest are the ones a player holds when they first reach that level.

Re-shoot: `node tools/media/shoot.mjs zone/` (see `../README.md`). Captions live in `tools/media/shots.js`; regenerate this file with `node tools/media/readme.mjs`.

## Contents

- [Nine Dragon Square](#nine-dragon-square)
- [The square under its lantern canopy](#the-square-under-its-lantern-canopy)
- [The Jade Rabbit Teahouse](#the-jade-rabbit-teahouse)
- [The Wishing Banyan](#the-wishing-banyan)
- [The Heart Pavilion over the Dragon's Throat](#the-heart-pavilion-over-the-dragons-throat)
- [The South Gate and the road out](#the-south-gate-and-the-road-out)
- [Rat Alley](#rat-alley)
- [The Lantern Market](#the-lantern-market)
- [The Lantern Market in a downpour](#the-lantern-market-in-a-downpour)
- [The Thirteen Orphans mahjong parlour](#the-thirteen-orphans-mahjong-parlour)
- [The Cricket Pit](#the-cricket-pit)
- [Auntie Seven's noodle stall on the Throat rim](#auntie-sevens-noodle-stall-on-the-throat-rim)
- [The Opera Stage](#the-opera-stage)
- [The Songbird Garden](#the-songbird-garden)
- [The Cloud-Mist Teahouse, dry](#the-cloud-mist-teahouse-dry)
- [The Leap, a plank over the Throat](#the-leap-a-plank-over-the-throat)
- [The Calligrapher's Studio](#the-calligraphers-studio)
- [Paper Offering Street](#paper-offering-street)
- [Coffin Row](#coffin-row)
- [The Altar of Wires](#the-altar-of-wires)
- [The Ossuary](#the-ossuary)
- [The Ink Pool at the foot of the Inkwell](#the-ink-pool-at-the-foot-of-the-inkwell)
- [Southern Cross Station](#southern-cross-station)
- [The Needle Tower](#the-needle-tower)
- [The Rail Depot](#the-rail-depot)
- [The Signal Tower](#the-signal-tower)
- [The Great Furnace](#the-great-furnace)
- [The Pump Hall](#the-pump-hall)
- [The Scrapyard](#the-scrapyard)
- [Old Tie's Forge](#old-ties-forge)
- [The Coolant Canal](#the-coolant-canal)
- [The Jade Garden](#the-jade-garden)
- [The Glass Teahouse](#the-glass-teahouse)
- [The Star Observatory](#the-star-observatory)
- [Under the Pagoda](#under-the-pagoda)
- [The Porcelain Barracks](#the-porcelain-barracks)
- [The Sump Dock](#the-sump-dock)
- [The gate of the drowned fort](#the-gate-of-the-drowned-fort)
- [The Golden Carp, moored in the black water](#the-golden-carp-moored-in-the-black-water)
- [The Stilt Village](#the-stilt-village)
- [The Drowned Shrine under the Rain Well](#the-drowned-shrine-under-the-rain-well)
- [The Crown Landing](#the-crown-landing)
- [The Antenna Forest](#the-antenna-forest)
- [The Storm Temple](#the-storm-temple)
- [The Pagoda Cradle and the spire](#the-pagoda-cradle-and-the-spire)
- [The Typhoon Wall in the typhoon](#the-typhoon-wall-in-the-typhoon)

## Nine Dragon Square

![Nine Dragon Square](square.jpg)

- **What:** The Courier on the pale stone of Nine Dragon Square, the lantern canopy's rim overhead, red lanterns strung across and the ward's lit towers beyond, in drizzle.
- **Where:** Nine Dragon Square, level 5 (0, 92); a new game starts here.
- **Why:** "You start on a peaceful square at street level" (ZONE-DESCRIPTION.md, In the zone); SPAWN in src/core/constants.ts.

## The square under its lantern canopy

![The square under its lantern canopy](square-canopy.jpg)

- **What:** Looking up from the square: the canopy ring floats over the street, neon shopfronts and lanterns under it, the rain catching their light on the stone.
- **Where:** Nine Dragon Square, level 5, looking north-west under the canopy.
- **Why:** Each level "feels like the ground: a real street, a sky screen overhead" (ZONE-DESCRIPTION.md, Shape).

## The Jade Rabbit Teahouse

![The Jade Rabbit Teahouse](teahouse.jpg)

- **What:** The Jade Rabbit Teahouse's two lit storeys of lattice windows and red lanterns, Granny Mei's name plate over the door.
- **Where:** Jade Rabbit Teahouse, west side of the square, level 5 (-49, 89). Granny Mei keeps it.
- **Why:** Life on every level: teahouses (ZONE-DESCRIPTION.md); the first main quest ends here (mq01_courier in src/game/data/quests.ts).

## The Wishing Banyan

![The Wishing Banyan](wishing-tree.jpg)

- **What:** The Wishing Banyan's dark crown over a bench, a grapple marker on its trunk, the full moon of the sky screen behind it and Little Pearl at its foot.
- **Where:** The Wishing Banyan, level 5 (-22, 92).
- **Why:** A small landmark with a side quest (sq_wishing_ribbon, src/game/data/quests.ts).

## The Heart Pavilion over the Dragon's Throat

![The Heart Pavilion over the Dragon's Throat](heart-pavilion.jpg)

- **What:** The red-railed south bridge running out over the Throat to the Heart Pavilion, its tiered roof and gold finial lit at the centre of the city.
- **Where:** The south bridge to the Heart Pavilion, level 5 (0, 36) looking north to (0, 0).
- **Why:** The wells: "great shafts drop through every level, crossed by bridges" (ZONE-DESCRIPTION.md); THROAT_BRIDGES in src/core/constants.ts.

## The South Gate and the road out

![The South Gate and the road out](south-gate.jpg)

- **What:** The South Gate's lit arch and its 九龍疊城 neon sign at the end of the avenue, the cube's wall of windows above it.
- **Where:** The South Gate, level 5 (0, 229), facing south off the cube.
- **Why:** "Four streets enter at the middle of the cube's four sides, halfway up" (ZONE-DESCRIPTION.md, Shape).

## Rat Alley

![Rat Alley](rat-alley.jpg)

- **What:** Rat Alley: a narrow lane of pale tenements, a pink-lit shop and a lantern bracket on the wall, a Courier's width between the walls.
- **Where:** Rat Alley, level 5, from 14 m south-east of (120, -60), looking up the lane.
- **Why:** The level 1-3 band's turf (LEVELS in src/core/constants.ts; spawns in src/game/data/spawns.ts).

## The Lantern Market

![The Lantern Market](lantern-market.jpg)

- **What:** Rows of red and gold lanterns hung across the market street on wires, the 夜市 neon arch and a stall's awning on the right.
- **Where:** The Lantern Market, level 4 (0, -95), looking north up the market street.
- **Why:** Night markets on every level (ZONE-DESCRIPTION.md, In the zone); "The night market that never closes" (LEVELS, src/core/constants.ts).

## The Lantern Market in a downpour

![The Lantern Market in a downpour](lantern-market-downpour.jpg)

- **What:** The same market in a downpour: heavier rain streaks, the lanterns blurred, Lantern-maker Yee at his stall with a Talk prompt up.
- **Where:** The Lantern Market, level 4 (4, -89), facing north, in a downpour.
- **Why:** "Weather with weight: drizzle..." (ZONE-DESCRIPTION.md); the downpour is one of the Weather kinds in src/core/weather.ts.

## The Thirteen Orphans mahjong parlour

![The Thirteen Orphans mahjong parlour](mahjong.jpg)

- **What:** The Thirteen Orphans Parlour, a two-storey red and lattice hall with a lit door, wires cutting across the sky above it.
- **Where:** Thirteen Orphans Parlour, level 4 (-80, 86).
- **Why:** Mahjong parlours are on the brief's list of life on every level (ZONE-DESCRIPTION.md).

## The Cricket Pit

![The Cricket Pit](cricket-pit.jpg)

- **What:** The Cricket Pit's low ring wall in the middle of the street, neon signs and the lantern lines stacked up the buildings behind.
- **Where:** The Cricket Pit, level 4 (140, 70).
- **Why:** A sunken arena for the pit fights side quest (sq_cricket, src/game/data/quests.ts).

## Auntie Seven's noodle stall on the Throat rim

![Auntie Seven's noodle stall on the Throat rim](noodle-stall.jpg)

- **What:** Auntie Seven's noodle stall: a two-storey lattice shophouse with stools out front, her name tag over the counter.
- **Where:** Auntie Seven's Noodles, level 4 (-46, -22), by the Throat rim.
- **Why:** A shop and a quest giver (shop_noodle in src/game/data/shops.ts; auntie_seven in npcs.ts).

## The Opera Stage

![The Opera Stage](opera-stage.jpg)

- **What:** The Opera Stage: a red and gold proscenium with a neon title board, Madam Plum's tag at its left wing.
- **Where:** The Opera Stage, level 6 (0, -110).
- **Why:** A set-piece fight is staged on it (mq07_opera, src/game/data/quests.ts).

## The Songbird Garden

![The Songbird Garden](songbird-garden.jpg)

- **What:** The Songbird Garden: round-crowned trees and low stone tables on a wet terrace, cages lit among the branches.
- **Where:** The Songbird Garden, level 6 (-140, 60).
- **Why:** "Opera, songbirds and tea above the noise" (LEVELS, src/core/constants.ts).

## The Cloud-Mist Teahouse, dry

![The Cloud-Mist Teahouse, dry](cloud-mist-teahouse.jpg)

- **What:** The Cloud-Mist Teahouse terrace with the rain held off: big parasols over the tables and a long lit tea hall behind.
- **Where:** Cloud-Mist Teahouse, level 6 (110, -40), with the rain held off.
- **Why:** Tea Master Lu teaches the umbrella glide here (mq08_umbrella); dry is the lightest Weather kind (src/core/weather.ts).

## The Leap, a plank over the Throat

![The Leap, a plank over the Throat](the-leap.jpg)

- **What:** The Leap: a red and white plank sticking out over the Throat's rim, the terrace's red railings and the far side of the well across the gap.
- **Where:** The Leap, level 6, from (-42, -42) looking toward the Throat's centre.
- **Why:** "The freefall: dive a well through level after level" (ZONE-DESCRIPTION.md); the dive starts here in mq09_dive.

## The Calligrapher's Studio

![The Calligrapher's Studio](calligrapher.jpg)

- **What:** The Calligrapher's Studio, a low red-pillared house with paper screens, and a grapple marker on its roof.
- **Where:** The Calligrapher's Studio, level 6 (-60, -150).
- **Why:** The seal-carver who reads the dragon seals (src/game/data/places.ts).

## Paper Offering Street

![Paper Offering Street](paper-offering-street.jpg)

- **What:** Paper Offering Street in its green light: rows of round paper lanterns hung low over the street and their reflections in the wet stone.
- **Where:** Paper Offering Street, level 3 (0, 100).
- **Why:** "Paper offerings, dead panels and things that hop" (LEVELS, src/core/constants.ts).

## Coffin Row

![Coffin Row](coffin-row.jpg)

- **What:** Coffin Row: a wall of coffin homes stacked like drawers, each lit square a home, Widow Kam waiting with a quest mark.
- **Where:** Coffin Row, level 3 (-110, -40).
- **Why:** Coffin homes stacked like drawers, where jiangshi hop (src/game/data/places.ts).

## The Altar of Wires

![The Altar of Wires](altar-of-wires.jpg)

- **What:** Priest Shek's altar under a tangle of wires, a green flame on a stand beside the Courier and the street's green-lit shrines behind.
- **Where:** The Altar of Wires, level 3 (74, -72).
- **Why:** A Taoist cyber-priest's altar: shop and quest giver (shop_talisman, src/game/data/shops.ts).

## The Ossuary

![The Ossuary](ossuary.jpg)

- **What:** The Ossuary's courtyard: low tiered walls of niches round a green-lit pool, a street of dim signs running off behind it.
- **Where:** The Ossuary, level 3, from 14 m west of (-170, 80).
- **Why:** Lair of the elite Elder of the Ossuary (mq11_ossuary).

## The Ink Pool at the foot of the Inkwell

![The Ink Pool at the foot of the Inkwell](ink-pool.jpg)

- **What:** The Ink Pool shrine under its sweeping dark roof, red pillars and a lantern pair, the Inkwell's black shaft rising behind.
- **Where:** The Ink Pool, level 3 (-146, -124): the bottom of the Inkwell.
- **Why:** Five wells pierce the levels (WELLS in src/core/constants.ts); the Inkwell runs from level 3 up to 8.

## Southern Cross Station

![Southern Cross Station](southern-cross-station.jpg)

- **What:** Southern Cross Station's deck: blue-lit platforms under the rail beam, cyan neon signs and the rail city's towers in the rain.
- **Where:** Southern Cross Station, level 7 (0, 97.5), on its deck 14 m above the street.
- **Why:** "The monorail runs through a tower: ride it, or fight on its roof" (ZONE-DESCRIPTION.md).

## The Needle Tower

![The Needle Tower](needle-tower.jpg)

- **What:** The Needle Tower's blue wall of lit windows rising straight up from the deck, the monorail beam crossing it in red light.
- **Where:** On the deck below the Needle Tower, level 7, 14 m south of (92, -92).
- **Why:** "Climbing like Chongqing, where a monorail runs through a tower" (ZONE-DESCRIPTION.md).

## The Rail Depot

![The Rail Depot](rail-depot.jpg)

- **What:** The Rail Depot yard: a long cyan-edged platform, a signal lamp and the depot shed in blue light.
- **Where:** The Rail Depot, level 7 (-160, 152).
- **Why:** Iron Rail gang turf, level 8-9 (src/game/data/places.ts).

## The Signal Tower

![The Signal Tower](signal-tower.jpg)

- **What:** The Signal Tower's lit lamps over a stair and gantry, an Iron Rail guard standing at its foot.
- **Where:** The Signal Tower, level 7 (170, -56).
- **Why:** Its brass lever halts the monorail in the main quest (lever_signal, mq12_monorail).

## The Great Furnace

![The Great Furnace](great-furnace.jpg)

- **What:** The Great Furnace: rust-red stacks and walls in orange heat light, lightning-yellow cracks of fire across the sky screen.
- **Where:** The Great Furnace, level 2 (-106, -60).
- **Why:** "Pumps, furnaces and the heat of nine cities" (LEVELS); the furnace is the centre of mq15_furnace.

## The Pump Hall

![The Pump Hall](pump-hall.jpg)

- **What:** The Pump Hall: huge rust tanks under the fire-cracked sky, Chief Engineer Ma's quest mark at its door.
- **Where:** The Pump Hall, level 2 (120, 76).
- **Why:** The pumps that hold the black water down (src/game/data/places.ts).

## The Scrapyard

![The Scrapyard](scrapyard.jpg)

- **What:** The Scrapyard: dark heaps and lamp posts in the orange haze, Magpie the scavenger waiting by her stall.
- **Where:** The Scrapyard, level 2 (-60, 150).
- **Why:** Scavenger mechs, level 10-11 (src/game/data/spawns.ts).

## Old Tie's Forge

![Old Tie's Forge](old-ties-forge.jpg)

- **What:** Old Tie's Forge: a long red lattice workshop under a green neon sign, a brazier glowing on the right.
- **Where:** Old Tie's Forge, level 2 (40, -60).
- **Why:** The weaponsmith: weapon upgrades (menus smith screen, src/ui/menus.ts).

## The Coolant Canal

![The Coolant Canal](coolant-canal.jpg)

- **What:** The Coolant Canal: pipes and a gantry over a channel, the foundry's furnace glow behind it.
- **Where:** The Coolant Canal, level 2 (150, -40).
- **Why:** A canal of glowing coolant crossed by pipes (src/game/data/places.ts).

## The Jade Garden

![The Jade Garden](jade-garden.jpg)

- **What:** The Jade Garden: pale paving under trees and lamps, the humming server pagoda hung in the Throat beyond.
- **Where:** The Jade Garden, level 8 (0, 116).
- **Why:** Glass gardens under the humming pagoda (LEVELS, src/core/constants.ts).

## The Glass Teahouse

![The Glass Teahouse](glass-teahouse.jpg)

- **What:** Under the Glass Teahouse's amber eave, round tables on the pale terrace and Lady Bai's quest mark.
- **Where:** The Glass Teahouse, level 8 (-100, 48).
- **Why:** The rich level's teahouse and shop (shop_glass, src/game/data/shops.ts).

## The Star Observatory

![The Star Observatory](star-observatory.jpg)

- **What:** The Star Observatory's brass armillary sphere on its plinth, the astronomer by it, under a violet sky screen.
- **Where:** The Star Observatory, level 8 (114, -112).
- **Why:** A brass armillary sphere under the aurora sky screen (src/game/data/places.ts).

## Under the Pagoda

![Under the Pagoda](under-the-pagoda.jpg)

- **What:** The server pagoda filling the frame: tiers of cyan and magenta server lights hung over the Throat, its spiral ramp lit.
- **Where:** The Throat rim on level 8 (0, 46), looking up at the server pagoda.
- **Why:** "A pagoda of humming servers hung under the crown" (ZONE-DESCRIPTION.md); PAGODA in src/world/rail.ts.

## The Porcelain Barracks

![The Porcelain Barracks](porcelain-barracks.jpg)

- **What:** The Porcelain Barracks: a white wall and parade of porcelain urns, a lit tower behind.
- **Where:** The Porcelain Barracks, level 8 (-170, -40).
- **Why:** The porcelain android guards, level 10-12 (src/game/data/places.ts).

## The Sump Dock

![The Sump Dock](sump-dock.jpg)

- **What:** The Sump Dock: dark planks over the black water, warm lamps along the shore and the Throat's underside overhead.
- **Where:** The Sump Dock, level 1 (0, 70), at the foot of the Throat.
- **Why:** "From black water to an antenna crown" (ZONE-DESCRIPTION.md); the Sump is the bottom level.

## The gate of the drowned fort

![The gate of the drowned fort](fort-gate.jpg)

- **What:** A stall front of gold-lit panels beside the Fort Gate road, green neon above it, the Sump's dark ceiling over all.
- **Where:** The Fort Gate, level 1 (-58, -133).
- **Why:** "The old stone fort the whole city was built on, still standing in the black water of the sump" (ZONE-DESCRIPTION.md).

## The Golden Carp, moored in the black water

![The Golden Carp, moored in the black water](golden-carp.jpg)

- **What:** Weak: a dark Sump lane of red-walled houses and lanterns leading to the gangway; the restaurant itself is out of frame (its golden lens has it).
- **Where:** Beside the Golden Carp Gangway, level 1, 14 m west of (112, 112).
- **Why:** "A gilded floating restaurant as big as a palace, moored in the black water" (ZONE-DESCRIPTION.md).

## The Stilt Village

![The Stilt Village](stilt-village.jpg)

- **What:** The Stilt Village from its deck: a tower of stilts hung with a red 雨 sign and green neon edges, shanty lights across the black water, Grandmother Sha at the right.
- **Where:** The Stilt Village deck, level 1, from (133, -42) looking east.
- **Why:** Stilt shanties and fishing drones (src/game/data/places.ts).

## The Drowned Shrine under the Rain Well

![The Drowned Shrine under the Rain Well](drowned-shrine.jpg)

- **What:** The Drowned Shrine's roof under the Rain Well, the column of rain falling round it, Brother Yat beside it.
- **Where:** The Drowned Shrine, level 1 (-152, 142), under the Rain Well.
- **Why:** A shrine in a permanent column of rain (src/game/data/places.ts).

## The Crown Landing

![The Crown Landing](crown-landing.jpg)

- **What:** The Crown Landing: a stair coming up out of the Lantern Well onto the crown's wet stone, antennas and lit towers around.
- **Where:** The Crown Landing, level 9 (134, 110), where the Lantern Well stair comes out.
- **Why:** "Antennas, typhoon and open sky" (LEVELS, src/core/constants.ts).

## The Antenna Forest

![The Antenna Forest](antenna-forest.jpg)

- **What:** The Antenna Forest: a thicket of masts and wires with red warning lights, grapple markers among them.
- **Where:** The Antenna Forest, level 9 (-100, 80).
- **Why:** "An antenna crown in the clouds" (ZONE-DESCRIPTION.md).

## The Storm Temple

![The Storm Temple](storm-temple.jpg)

- **What:** The Storm Temple's courtyard: prayer flags on lines, a gold lightning rod and a cyan lamp, the crown's towers beyond.
- **Where:** The Storm Temple, level 9 (110, -100).
- **Why:** Lightning rods and prayer flags; storm monks (src/game/data/places.ts).

## The Pagoda Cradle and the spire

![The Pagoda Cradle and the spire](pagoda-cradle.jpg)

- **What:** The bridge rail at the Throat over the Pagoda Cradle, its violet lit spire rising through the middle of the crown.
- **Where:** The bridges over the Throat on level 9, looking north to the Pagoda Cradle (0, 7).
- **Why:** The pagoda dungeon's door and the climb to the Dragon Crown (mq21_pagoda, mq22_nine_coils).

## The Typhoon Wall in the typhoon

![The Typhoon Wall in the typhoon](typhoon-wall.jpg)

- **What:** Weak: the crown's edge in the typhoon. The rain is driven sideways past a red gate, but in a still the storm reads as heavy rain; the clips show it blowing.
- **Where:** The Typhoon Wall, level 9, 14 m east of (-200, -200).
- **Why:** "Weather with weight: drizzle, and typhoons that take your glide" (ZONE-DESCRIPTION.md); the typhoon is Weather's storm kind (src/core/weather.ts).
