# The zone, level by level

Every level of the Stack, from the black water of the Sump (level 1) to the Crown (level 9), in portrait, landscape and desktop with each layout's HUD on. The light is blue hour always (ZONE-DESCRIPTION.md, Look), so the levels change by their own palettes, the rain (drizzle by default; dry, downpour and the typhoon where a title says so) and the blackout happening instead of a clock. Coordinates are game metres: x west to east, z north to south, y up from the black water; level L's floor is at 6 + (L - 1) x 54 (src/core/constants.ts). The HUD's level and quest are the ones a player holds when they first reach that level.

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

<a href="square-p.jpg"><img src="square-p.jpg" height="180" alt="Nine Dragon Square, portrait 402x874"></a> <a href="square-l.jpg"><img src="square-l.jpg" height="180" alt="Nine Dragon Square, landscape 874x402"></a> <a href="square-d.jpg"><img src="square-d.jpg" height="180" alt="Nine Dragon Square, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The Courier on the pale stone of Nine Dragon Square, the lantern canopy's rim overhead, red lanterns strung across and the ward's lit towers beyond, in drizzle.
- **Where:** Nine Dragon Square, level 5 (0, 92); a new game starts here.
- **Why:** "You start on a peaceful square at street level" (ZONE-DESCRIPTION.md, In the zone); SPAWN in src/core/constants.ts.

## The square under its lantern canopy

<a href="square-canopy-p.jpg"><img src="square-canopy-p.jpg" height="180" alt="The square under its lantern canopy, portrait 402x874"></a> <a href="square-canopy-l.jpg"><img src="square-canopy-l.jpg" height="180" alt="The square under its lantern canopy, landscape 874x402"></a> <a href="square-canopy-d.jpg"><img src="square-canopy-d.jpg" height="180" alt="The square under its lantern canopy, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** Looking up from the square: the canopy ring floats over the street, neon shopfronts and lanterns under it, the rain catching their light on the stone.
- **Where:** Nine Dragon Square, level 5, looking north-west under the canopy.
- **Why:** Each level "feels like the ground: a real street, a sky screen overhead" (ZONE-DESCRIPTION.md, Shape).

## The Jade Rabbit Teahouse

<a href="teahouse-p.jpg"><img src="teahouse-p.jpg" height="180" alt="The Jade Rabbit Teahouse, portrait 402x874"></a> <a href="teahouse-l.jpg"><img src="teahouse-l.jpg" height="180" alt="The Jade Rabbit Teahouse, landscape 874x402"></a> <a href="teahouse-d.jpg"><img src="teahouse-d.jpg" height="180" alt="The Jade Rabbit Teahouse, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The Jade Rabbit Teahouse's two lit storeys of lattice windows and red lanterns, Granny Mei's name plate over the door.
- **Where:** Jade Rabbit Teahouse, west side of the square, level 5 (-49, 89). Granny Mei keeps it.
- **Why:** Life on every level: teahouses (ZONE-DESCRIPTION.md); the first main quest ends here (mq01_courier in src/game/data/quests.ts).

## The Wishing Banyan

<a href="wishing-tree-p.jpg"><img src="wishing-tree-p.jpg" height="180" alt="The Wishing Banyan, portrait 402x874"></a> <a href="wishing-tree-l.jpg"><img src="wishing-tree-l.jpg" height="180" alt="The Wishing Banyan, landscape 874x402"></a> <a href="wishing-tree-d.jpg"><img src="wishing-tree-d.jpg" height="180" alt="The Wishing Banyan, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The Wishing Banyan's dark crown over a bench, a grapple marker on its trunk, the full moon of the sky screen behind it and Little Pearl at its foot.
- **Where:** The Wishing Banyan, level 5 (-22, 92).
- **Why:** A small landmark with a side quest (sq_wishing_ribbon, src/game/data/quests.ts).

## The Heart Pavilion over the Dragon's Throat

<a href="heart-pavilion-p.jpg"><img src="heart-pavilion-p.jpg" height="180" alt="The Heart Pavilion over the Dragon's Throat, portrait 402x874"></a> <a href="heart-pavilion-l.jpg"><img src="heart-pavilion-l.jpg" height="180" alt="The Heart Pavilion over the Dragon's Throat, landscape 874x402"></a> <a href="heart-pavilion-d.jpg"><img src="heart-pavilion-d.jpg" height="180" alt="The Heart Pavilion over the Dragon's Throat, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The red-railed south bridge running out over the Throat to the Heart Pavilion, its tiered roof and gold finial lit at the centre of the city.
- **Where:** The south bridge to the Heart Pavilion, level 5 (0, 36) looking north to (0, 0).
- **Why:** The wells: "great shafts drop through every level, crossed by bridges" (ZONE-DESCRIPTION.md); THROAT_BRIDGES in src/core/constants.ts.

## The South Gate and the road out

<a href="south-gate-p.jpg"><img src="south-gate-p.jpg" height="180" alt="The South Gate and the road out, portrait 402x874"></a> <a href="south-gate-l.jpg"><img src="south-gate-l.jpg" height="180" alt="The South Gate and the road out, landscape 874x402"></a> <a href="south-gate-d.jpg"><img src="south-gate-d.jpg" height="180" alt="The South Gate and the road out, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The South Gate's lit arch and its 九龍疊城 neon sign at the end of the avenue, the cube's wall of windows above it.
- **Where:** The South Gate, level 5 (0, 229), facing south off the cube.
- **Why:** "Four streets enter at the middle of the cube's four sides, halfway up" (ZONE-DESCRIPTION.md, Shape).

## Rat Alley

<a href="rat-alley-p.jpg"><img src="rat-alley-p.jpg" height="180" alt="Rat Alley, portrait 402x874"></a> <a href="rat-alley-l.jpg"><img src="rat-alley-l.jpg" height="180" alt="Rat Alley, landscape 874x402"></a> <a href="rat-alley-d.jpg"><img src="rat-alley-d.jpg" height="180" alt="Rat Alley, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** Rat Alley: a narrow lane of pale tenements, a pink-lit shop and a lantern bracket on the wall, a Courier's width between the walls.
- **Where:** Rat Alley, level 5, from 14 m south-east of (120, -60), looking up the lane.
- **Why:** The level 1-3 band's turf (LEVELS in src/core/constants.ts; spawns in src/game/data/spawns.ts).

## The Lantern Market

<a href="lantern-market-p.jpg"><img src="lantern-market-p.jpg" height="180" alt="The Lantern Market, portrait 402x874"></a> <a href="lantern-market-l.jpg"><img src="lantern-market-l.jpg" height="180" alt="The Lantern Market, landscape 874x402"></a> <a href="lantern-market-d.jpg"><img src="lantern-market-d.jpg" height="180" alt="The Lantern Market, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** Rows of red and gold lanterns hung across the market street on wires, the 夜市 neon arch and a stall's awning on the right.
- **Where:** The Lantern Market, level 4 (0, -95), looking north up the market street.
- **Why:** Night markets on every level (ZONE-DESCRIPTION.md, In the zone); "The night market that never closes" (LEVELS, src/core/constants.ts).

## The Lantern Market in a downpour

<a href="lantern-market-downpour-p.jpg"><img src="lantern-market-downpour-p.jpg" height="180" alt="The Lantern Market in a downpour, portrait 402x874"></a> <a href="lantern-market-downpour-l.jpg"><img src="lantern-market-downpour-l.jpg" height="180" alt="The Lantern Market in a downpour, landscape 874x402"></a> <a href="lantern-market-downpour-d.jpg"><img src="lantern-market-downpour-d.jpg" height="180" alt="The Lantern Market in a downpour, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The same market in a downpour: heavier rain streaks, the lanterns blurred, Lantern-maker Yee at his stall with a Talk prompt up.
- **Where:** The Lantern Market, level 4 (4, -89), facing north, in a downpour.
- **Why:** "Weather with weight: drizzle..." (ZONE-DESCRIPTION.md); the downpour is one of the Weather kinds in src/core/weather.ts.

## The Thirteen Orphans mahjong parlour

<a href="mahjong-p.jpg"><img src="mahjong-p.jpg" height="180" alt="The Thirteen Orphans mahjong parlour, portrait 402x874"></a> <a href="mahjong-l.jpg"><img src="mahjong-l.jpg" height="180" alt="The Thirteen Orphans mahjong parlour, landscape 874x402"></a> <a href="mahjong-d.jpg"><img src="mahjong-d.jpg" height="180" alt="The Thirteen Orphans mahjong parlour, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The Thirteen Orphans Parlour, a two-storey red and lattice hall with a lit door, wires cutting across the sky above it.
- **Where:** Thirteen Orphans Parlour, level 4 (-80, 86).
- **Why:** Mahjong parlours are on the brief's list of life on every level (ZONE-DESCRIPTION.md).

## The Cricket Pit

<a href="cricket-pit-p.jpg"><img src="cricket-pit-p.jpg" height="180" alt="The Cricket Pit, portrait 402x874"></a> <a href="cricket-pit-l.jpg"><img src="cricket-pit-l.jpg" height="180" alt="The Cricket Pit, landscape 874x402"></a> <a href="cricket-pit-d.jpg"><img src="cricket-pit-d.jpg" height="180" alt="The Cricket Pit, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The Cricket Pit's low ring wall in the middle of the street, neon signs and the lantern lines stacked up the buildings behind.
- **Where:** The Cricket Pit, level 4 (140, 70).
- **Why:** A sunken arena for the pit fights side quest (sq_cricket, src/game/data/quests.ts).

## Auntie Seven's noodle stall on the Throat rim

<a href="noodle-stall-p.jpg"><img src="noodle-stall-p.jpg" height="180" alt="Auntie Seven's noodle stall on the Throat rim, portrait 402x874"></a> <a href="noodle-stall-l.jpg"><img src="noodle-stall-l.jpg" height="180" alt="Auntie Seven's noodle stall on the Throat rim, landscape 874x402"></a> <a href="noodle-stall-d.jpg"><img src="noodle-stall-d.jpg" height="180" alt="Auntie Seven's noodle stall on the Throat rim, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** Auntie Seven's noodle stall: a two-storey lattice shophouse with stools out front, her name tag over the counter.
- **Where:** Auntie Seven's Noodles, level 4 (-46, -22), by the Throat rim.
- **Why:** A shop and a quest giver (shop_noodle in src/game/data/shops.ts; auntie_seven in npcs.ts).

## The Opera Stage

<a href="opera-stage-p.jpg"><img src="opera-stage-p.jpg" height="180" alt="The Opera Stage, portrait 402x874"></a> <a href="opera-stage-l.jpg"><img src="opera-stage-l.jpg" height="180" alt="The Opera Stage, landscape 874x402"></a> <a href="opera-stage-d.jpg"><img src="opera-stage-d.jpg" height="180" alt="The Opera Stage, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The Opera Stage: a red and gold proscenium with a neon title board, Madam Plum's tag at its left wing.
- **Where:** The Opera Stage, level 6 (0, -110).
- **Why:** A set-piece fight is staged on it (mq07_opera, src/game/data/quests.ts).

## The Songbird Garden

<a href="songbird-garden-p.jpg"><img src="songbird-garden-p.jpg" height="180" alt="The Songbird Garden, portrait 402x874"></a> <a href="songbird-garden-l.jpg"><img src="songbird-garden-l.jpg" height="180" alt="The Songbird Garden, landscape 874x402"></a> <a href="songbird-garden-d.jpg"><img src="songbird-garden-d.jpg" height="180" alt="The Songbird Garden, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The Songbird Garden: round-crowned trees and low stone tables on a wet terrace, cages lit among the branches.
- **Where:** The Songbird Garden, level 6 (-140, 60).
- **Why:** "Opera, songbirds and tea above the noise" (LEVELS, src/core/constants.ts).

## The Cloud-Mist Teahouse, dry

<a href="cloud-mist-teahouse-p.jpg"><img src="cloud-mist-teahouse-p.jpg" height="180" alt="The Cloud-Mist Teahouse, dry, portrait 402x874"></a> <a href="cloud-mist-teahouse-l.jpg"><img src="cloud-mist-teahouse-l.jpg" height="180" alt="The Cloud-Mist Teahouse, dry, landscape 874x402"></a> <a href="cloud-mist-teahouse-d.jpg"><img src="cloud-mist-teahouse-d.jpg" height="180" alt="The Cloud-Mist Teahouse, dry, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The Cloud-Mist Teahouse terrace with the rain held off: big parasols over the tables and a long lit tea hall behind.
- **Where:** Cloud-Mist Teahouse, level 6 (110, -40), with the rain held off.
- **Why:** Tea Master Lu teaches the umbrella glide here (mq08_umbrella); dry is the lightest Weather kind (src/core/weather.ts).

## The Leap, a plank over the Throat

<a href="the-leap-p.jpg"><img src="the-leap-p.jpg" height="180" alt="The Leap, a plank over the Throat, portrait 402x874"></a> <a href="the-leap-l.jpg"><img src="the-leap-l.jpg" height="180" alt="The Leap, a plank over the Throat, landscape 874x402"></a> <a href="the-leap-d.jpg"><img src="the-leap-d.jpg" height="180" alt="The Leap, a plank over the Throat, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The Leap: a red and white plank sticking out over the Throat's rim, the terrace's red railings and the far side of the well across the gap.
- **Where:** The Leap, level 6, from (-42, -42) looking toward the Throat's centre.
- **Why:** "The freefall: dive a well through level after level" (ZONE-DESCRIPTION.md); the dive starts here in mq09_dive.

## The Calligrapher's Studio

<a href="calligrapher-p.jpg"><img src="calligrapher-p.jpg" height="180" alt="The Calligrapher's Studio, portrait 402x874"></a> <a href="calligrapher-l.jpg"><img src="calligrapher-l.jpg" height="180" alt="The Calligrapher's Studio, landscape 874x402"></a> <a href="calligrapher-d.jpg"><img src="calligrapher-d.jpg" height="180" alt="The Calligrapher's Studio, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The Calligrapher's Studio, a low red-pillared house with paper screens, and a grapple marker on its roof.
- **Where:** The Calligrapher's Studio, level 6 (-60, -150).
- **Why:** The seal-carver who reads the dragon seals (src/game/data/places.ts).

## Paper Offering Street

<a href="paper-offering-street-p.jpg"><img src="paper-offering-street-p.jpg" height="180" alt="Paper Offering Street, portrait 402x874"></a> <a href="paper-offering-street-l.jpg"><img src="paper-offering-street-l.jpg" height="180" alt="Paper Offering Street, landscape 874x402"></a> <a href="paper-offering-street-d.jpg"><img src="paper-offering-street-d.jpg" height="180" alt="Paper Offering Street, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** Paper Offering Street in its green light: rows of round paper lanterns hung low over the street and their reflections in the wet stone.
- **Where:** Paper Offering Street, level 3 (0, 100).
- **Why:** "Paper offerings, dead panels and things that hop" (LEVELS, src/core/constants.ts).

## Coffin Row

<a href="coffin-row-p.jpg"><img src="coffin-row-p.jpg" height="180" alt="Coffin Row, portrait 402x874"></a> <a href="coffin-row-l.jpg"><img src="coffin-row-l.jpg" height="180" alt="Coffin Row, landscape 874x402"></a> <a href="coffin-row-d.jpg"><img src="coffin-row-d.jpg" height="180" alt="Coffin Row, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** Coffin Row: a wall of coffin homes stacked like drawers, each lit square a home, Widow Kam waiting with a quest mark.
- **Where:** Coffin Row, level 3 (-110, -40).
- **Why:** Coffin homes stacked like drawers, where jiangshi hop (src/game/data/places.ts).

## The Altar of Wires

<a href="altar-of-wires-p.jpg"><img src="altar-of-wires-p.jpg" height="180" alt="The Altar of Wires, portrait 402x874"></a> <a href="altar-of-wires-l.jpg"><img src="altar-of-wires-l.jpg" height="180" alt="The Altar of Wires, landscape 874x402"></a> <a href="altar-of-wires-d.jpg"><img src="altar-of-wires-d.jpg" height="180" alt="The Altar of Wires, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** Priest Shek's altar under a tangle of wires, a green flame on a stand beside the Courier and the street's green-lit shrines behind.
- **Where:** The Altar of Wires, level 3 (74, -72).
- **Why:** A Taoist cyber-priest's altar: shop and quest giver (shop_talisman, src/game/data/shops.ts).

## The Ossuary

<a href="ossuary-p.jpg"><img src="ossuary-p.jpg" height="180" alt="The Ossuary, portrait 402x874"></a> <a href="ossuary-l.jpg"><img src="ossuary-l.jpg" height="180" alt="The Ossuary, landscape 874x402"></a> <a href="ossuary-d.jpg"><img src="ossuary-d.jpg" height="180" alt="The Ossuary, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The Ossuary's courtyard: low tiered walls of niches round a green-lit pool, a street of dim signs running off behind it.
- **Where:** The Ossuary, level 3, from 14 m west of (-170, 80).
- **Why:** Lair of the elite Elder of the Ossuary (mq11_ossuary).

## The Ink Pool at the foot of the Inkwell

<a href="ink-pool-p.jpg"><img src="ink-pool-p.jpg" height="180" alt="The Ink Pool at the foot of the Inkwell, portrait 402x874"></a> <a href="ink-pool-l.jpg"><img src="ink-pool-l.jpg" height="180" alt="The Ink Pool at the foot of the Inkwell, landscape 874x402"></a> <a href="ink-pool-d.jpg"><img src="ink-pool-d.jpg" height="180" alt="The Ink Pool at the foot of the Inkwell, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The Ink Pool shrine under its sweeping dark roof, red pillars and a lantern pair, the Inkwell's black shaft rising behind.
- **Where:** The Ink Pool, level 3 (-146, -124): the bottom of the Inkwell.
- **Why:** Five wells pierce the levels (WELLS in src/core/constants.ts); the Inkwell runs from level 3 up to 8.

## Southern Cross Station

<a href="southern-cross-station-p.jpg"><img src="southern-cross-station-p.jpg" height="180" alt="Southern Cross Station, portrait 402x874"></a> <a href="southern-cross-station-l.jpg"><img src="southern-cross-station-l.jpg" height="180" alt="Southern Cross Station, landscape 874x402"></a> <a href="southern-cross-station-d.jpg"><img src="southern-cross-station-d.jpg" height="180" alt="Southern Cross Station, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** Southern Cross Station's deck: blue-lit platforms under the rail beam, cyan neon signs and the rail city's towers in the rain.
- **Where:** Southern Cross Station, level 7 (0, 97.5), on its deck 14 m above the street.
- **Why:** "The monorail runs through a tower: ride it, or fight on its roof" (ZONE-DESCRIPTION.md).

## The Needle Tower

<a href="needle-tower-p.jpg"><img src="needle-tower-p.jpg" height="180" alt="The Needle Tower, portrait 402x874"></a> <a href="needle-tower-l.jpg"><img src="needle-tower-l.jpg" height="180" alt="The Needle Tower, landscape 874x402"></a> <a href="needle-tower-d.jpg"><img src="needle-tower-d.jpg" height="180" alt="The Needle Tower, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The Needle Tower's blue wall of lit windows rising straight up from the deck, the monorail beam crossing it in red light.
- **Where:** On the deck below the Needle Tower, level 7, 14 m south of (92, -92).
- **Why:** "Climbing like Chongqing, where a monorail runs through a tower" (ZONE-DESCRIPTION.md).

## The Rail Depot

<a href="rail-depot-p.jpg"><img src="rail-depot-p.jpg" height="180" alt="The Rail Depot, portrait 402x874"></a> <a href="rail-depot-l.jpg"><img src="rail-depot-l.jpg" height="180" alt="The Rail Depot, landscape 874x402"></a> <a href="rail-depot-d.jpg"><img src="rail-depot-d.jpg" height="180" alt="The Rail Depot, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The Rail Depot yard: a long cyan-edged platform, a signal lamp and the depot shed in blue light.
- **Where:** The Rail Depot, level 7 (-160, 152).
- **Why:** Iron Rail gang turf, level 8-9 (src/game/data/places.ts).

## The Signal Tower

<a href="signal-tower-p.jpg"><img src="signal-tower-p.jpg" height="180" alt="The Signal Tower, portrait 402x874"></a> <a href="signal-tower-l.jpg"><img src="signal-tower-l.jpg" height="180" alt="The Signal Tower, landscape 874x402"></a> <a href="signal-tower-d.jpg"><img src="signal-tower-d.jpg" height="180" alt="The Signal Tower, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The Signal Tower's lit lamps over a stair and gantry, an Iron Rail guard standing at its foot.
- **Where:** The Signal Tower, level 7 (170, -56).
- **Why:** Its brass lever halts the monorail in the main quest (lever_signal, mq12_monorail).

## The Great Furnace

<a href="great-furnace-p.jpg"><img src="great-furnace-p.jpg" height="180" alt="The Great Furnace, portrait 402x874"></a> <a href="great-furnace-l.jpg"><img src="great-furnace-l.jpg" height="180" alt="The Great Furnace, landscape 874x402"></a> <a href="great-furnace-d.jpg"><img src="great-furnace-d.jpg" height="180" alt="The Great Furnace, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The Great Furnace: rust-red stacks and walls in orange heat light, lightning-yellow cracks of fire across the sky screen.
- **Where:** The Great Furnace, level 2 (-106, -60).
- **Why:** "Pumps, furnaces and the heat of nine cities" (LEVELS); the furnace is the centre of mq15_furnace.

## The Pump Hall

<a href="pump-hall-p.jpg"><img src="pump-hall-p.jpg" height="180" alt="The Pump Hall, portrait 402x874"></a> <a href="pump-hall-l.jpg"><img src="pump-hall-l.jpg" height="180" alt="The Pump Hall, landscape 874x402"></a> <a href="pump-hall-d.jpg"><img src="pump-hall-d.jpg" height="180" alt="The Pump Hall, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The Pump Hall: huge rust tanks under the fire-cracked sky, Chief Engineer Ma's quest mark at its door.
- **Where:** The Pump Hall, level 2 (120, 76).
- **Why:** The pumps that hold the black water down (src/game/data/places.ts).

## The Scrapyard

<a href="scrapyard-p.jpg"><img src="scrapyard-p.jpg" height="180" alt="The Scrapyard, portrait 402x874"></a> <a href="scrapyard-l.jpg"><img src="scrapyard-l.jpg" height="180" alt="The Scrapyard, landscape 874x402"></a> <a href="scrapyard-d.jpg"><img src="scrapyard-d.jpg" height="180" alt="The Scrapyard, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The Scrapyard: dark heaps and lamp posts in the orange haze, Magpie the scavenger waiting by her stall.
- **Where:** The Scrapyard, level 2 (-60, 150). The wide takes swing the camera left, off a heap behind the Courier, so Magpie is at the frame's edge there.
- **Why:** Scavenger mechs, level 10-11 (src/game/data/spawns.ts).

## Old Tie's Forge

<a href="old-ties-forge-p.jpg"><img src="old-ties-forge-p.jpg" height="180" alt="Old Tie's Forge, portrait 402x874"></a> <a href="old-ties-forge-l.jpg"><img src="old-ties-forge-l.jpg" height="180" alt="Old Tie's Forge, landscape 874x402"></a> <a href="old-ties-forge-d.jpg"><img src="old-ties-forge-d.jpg" height="180" alt="Old Tie's Forge, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** Old Tie's Forge: a long red lattice workshop under a green neon sign, a brazier glowing on the right.
- **Where:** Old Tie's Forge, level 2 (40, -60).
- **Why:** The weaponsmith: weapon upgrades (menus smith screen, src/ui/menus.ts).

## The Coolant Canal

<a href="coolant-canal-p.jpg"><img src="coolant-canal-p.jpg" height="180" alt="The Coolant Canal, portrait 402x874"></a> <a href="coolant-canal-l.jpg"><img src="coolant-canal-l.jpg" height="180" alt="The Coolant Canal, landscape 874x402"></a> <a href="coolant-canal-d.jpg"><img src="coolant-canal-d.jpg" height="180" alt="The Coolant Canal, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The Coolant Canal: pipes and a gantry over a channel, the foundry's furnace glow behind it.
- **Where:** The Coolant Canal, level 2 (150, -40).
- **Why:** A canal of glowing coolant crossed by pipes (src/game/data/places.ts).

## The Jade Garden

<a href="jade-garden-p.jpg"><img src="jade-garden-p.jpg" height="180" alt="The Jade Garden, portrait 402x874"></a> <a href="jade-garden-l.jpg"><img src="jade-garden-l.jpg" height="180" alt="The Jade Garden, landscape 874x402"></a> <a href="jade-garden-d.jpg"><img src="jade-garden-d.jpg" height="180" alt="The Jade Garden, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The Jade Garden: pale paving under trees and lamps, the humming server pagoda hung in the Throat beyond.
- **Where:** The Jade Garden, level 8 (0, 116).
- **Why:** Glass gardens under the humming pagoda (LEVELS, src/core/constants.ts).

## The Glass Teahouse

<a href="glass-teahouse-p.jpg"><img src="glass-teahouse-p.jpg" height="180" alt="The Glass Teahouse, portrait 402x874"></a> <a href="glass-teahouse-l.jpg"><img src="glass-teahouse-l.jpg" height="180" alt="The Glass Teahouse, landscape 874x402"></a> <a href="glass-teahouse-d.jpg"><img src="glass-teahouse-d.jpg" height="180" alt="The Glass Teahouse, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** Under the Glass Teahouse's amber eave, round tables on the pale terrace and Lady Bai's quest mark.
- **Where:** The Glass Teahouse, level 8 (-100, 48).
- **Why:** The rich level's teahouse and shop (shop_glass, src/game/data/shops.ts).

## The Star Observatory

<a href="star-observatory-p.jpg"><img src="star-observatory-p.jpg" height="180" alt="The Star Observatory, portrait 402x874"></a> <a href="star-observatory-l.jpg"><img src="star-observatory-l.jpg" height="180" alt="The Star Observatory, landscape 874x402"></a> <a href="star-observatory-d.jpg"><img src="star-observatory-d.jpg" height="180" alt="The Star Observatory, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The Star Observatory's brass armillary sphere on its plinth, the astronomer by it, under a violet sky screen.
- **Where:** The Star Observatory, level 8 (114, -112).
- **Why:** A brass armillary sphere under the aurora sky screen (src/game/data/places.ts).

## Under the Pagoda

<a href="under-the-pagoda-p.jpg"><img src="under-the-pagoda-p.jpg" height="180" alt="Under the Pagoda, portrait 402x874"></a> <a href="under-the-pagoda-l.jpg"><img src="under-the-pagoda-l.jpg" height="180" alt="Under the Pagoda, landscape 874x402"></a> <a href="under-the-pagoda-d.jpg"><img src="under-the-pagoda-d.jpg" height="180" alt="Under the Pagoda, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The server pagoda filling the frame: tiers of cyan and magenta server lights hung over the Throat, its spiral ramp lit.
- **Where:** The Throat rim on level 8 (0, 46), looking up at the server pagoda; the wide takes turn so the pagoda stands beside the Courier.
- **Why:** "A pagoda of humming servers hung under the crown" (ZONE-DESCRIPTION.md); PAGODA in src/world/rail.ts.

## The Porcelain Barracks

<a href="porcelain-barracks-p.jpg"><img src="porcelain-barracks-p.jpg" height="180" alt="The Porcelain Barracks, portrait 402x874"></a> <a href="porcelain-barracks-l.jpg"><img src="porcelain-barracks-l.jpg" height="180" alt="The Porcelain Barracks, landscape 874x402"></a> <a href="porcelain-barracks-d.jpg"><img src="porcelain-barracks-d.jpg" height="180" alt="The Porcelain Barracks, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The Porcelain Barracks: a white wall and parade of porcelain urns, a lit tower behind.
- **Where:** The Porcelain Barracks, level 8 (-170, -40).
- **Why:** The porcelain android guards, level 10-12 (src/game/data/places.ts).

## The Sump Dock

<a href="sump-dock-p.jpg"><img src="sump-dock-p.jpg" height="180" alt="The Sump Dock, portrait 402x874"></a> <a href="sump-dock-l.jpg"><img src="sump-dock-l.jpg" height="180" alt="The Sump Dock, landscape 874x402"></a> <a href="sump-dock-d.jpg"><img src="sump-dock-d.jpg" height="180" alt="The Sump Dock, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The Sump Dock: dark planks over the black water, warm lamps along the shore and the Throat's underside overhead.
- **Where:** The Sump Dock, level 1 (0, 70), at the foot of the Throat.
- **Why:** "From black water to an antenna crown" (ZONE-DESCRIPTION.md); the Sump is the bottom level.

## The gate of the drowned fort

<a href="fort-gate-p.jpg"><img src="fort-gate-p.jpg" height="180" alt="The gate of the drowned fort, portrait 402x874"></a> <a href="fort-gate-l.jpg"><img src="fort-gate-l.jpg" height="180" alt="The gate of the drowned fort, landscape 874x402"></a> <a href="fort-gate-d.jpg"><img src="fort-gate-d.jpg" height="180" alt="The gate of the drowned fort, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** A stall front of gold-lit panels beside the Fort Gate road, green neon above it, the Sump's dark ceiling over all.
- **Where:** The Fort Gate, level 1 (-58, -133).
- **Why:** "The old stone fort the whole city was built on, still standing in the black water of the sump" (ZONE-DESCRIPTION.md).

## The Golden Carp, moored in the black water

<a href="golden-carp-p.jpg"><img src="golden-carp-p.jpg" height="180" alt="The Golden Carp, moored in the black water, portrait 402x874"></a> <a href="golden-carp-l.jpg"><img src="golden-carp-l.jpg" height="180" alt="The Golden Carp, moored in the black water, landscape 874x402"></a> <a href="golden-carp-d.jpg"><img src="golden-carp-d.jpg" height="180" alt="The Golden Carp, moored in the black water, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** Weak: a dark Sump lane of red-walled houses and lanterns leading to the gangway; the restaurant itself is out of frame (its golden lens has it).
- **Where:** Beside the Golden Carp Gangway, level 1, 14 m west of (112, 112).
- **Why:** "A gilded floating restaurant as big as a palace, moored in the black water" (ZONE-DESCRIPTION.md).

## The Stilt Village

<a href="stilt-village-p.jpg"><img src="stilt-village-p.jpg" height="180" alt="The Stilt Village, portrait 402x874"></a> <a href="stilt-village-l.jpg"><img src="stilt-village-l.jpg" height="180" alt="The Stilt Village, landscape 874x402"></a> <a href="stilt-village-d.jpg"><img src="stilt-village-d.jpg" height="180" alt="The Stilt Village, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The Stilt Village from its deck: a tower of stilts hung with a red 雨 sign and green neon edges, shanty lights across the black water, Grandmother Sha at the right.
- **Where:** The Stilt Village deck, level 1, from (133, -42) looking east.
- **Why:** Stilt shanties and fishing drones (src/game/data/places.ts).

## The Drowned Shrine under the Rain Well

<a href="drowned-shrine-p.jpg"><img src="drowned-shrine-p.jpg" height="180" alt="The Drowned Shrine under the Rain Well, portrait 402x874"></a> <a href="drowned-shrine-l.jpg"><img src="drowned-shrine-l.jpg" height="180" alt="The Drowned Shrine under the Rain Well, landscape 874x402"></a> <a href="drowned-shrine-d.jpg"><img src="drowned-shrine-d.jpg" height="180" alt="The Drowned Shrine under the Rain Well, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The Drowned Shrine's roof under the Rain Well, the column of rain falling round it, Brother Yat beside it.
- **Where:** The Drowned Shrine, level 1 (-152, 142), under the Rain Well.
- **Why:** A shrine in a permanent column of rain (src/game/data/places.ts).

## The Crown Landing

<a href="crown-landing-p.jpg"><img src="crown-landing-p.jpg" height="180" alt="The Crown Landing, portrait 402x874"></a> <a href="crown-landing-l.jpg"><img src="crown-landing-l.jpg" height="180" alt="The Crown Landing, landscape 874x402"></a> <a href="crown-landing-d.jpg"><img src="crown-landing-d.jpg" height="180" alt="The Crown Landing, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The Crown Landing: a stair coming up out of the Lantern Well onto the crown's wet stone, antennas and lit towers around.
- **Where:** The Crown Landing, level 9 (134, 110), where the Lantern Well stair comes out.
- **Why:** "Antennas, typhoon and open sky" (LEVELS, src/core/constants.ts).

## The Antenna Forest

<a href="antenna-forest-p.jpg"><img src="antenna-forest-p.jpg" height="180" alt="The Antenna Forest, portrait 402x874"></a> <a href="antenna-forest-l.jpg"><img src="antenna-forest-l.jpg" height="180" alt="The Antenna Forest, landscape 874x402"></a> <a href="antenna-forest-d.jpg"><img src="antenna-forest-d.jpg" height="180" alt="The Antenna Forest, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The Antenna Forest: a thicket of masts and wires with red warning lights, grapple markers among them.
- **Where:** The Antenna Forest, level 9 (-100, 80).
- **Why:** "An antenna crown in the clouds" (ZONE-DESCRIPTION.md).

## The Storm Temple

<a href="storm-temple-p.jpg"><img src="storm-temple-p.jpg" height="180" alt="The Storm Temple, portrait 402x874"></a> <a href="storm-temple-l.jpg"><img src="storm-temple-l.jpg" height="180" alt="The Storm Temple, landscape 874x402"></a> <a href="storm-temple-d.jpg"><img src="storm-temple-d.jpg" height="180" alt="The Storm Temple, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The Storm Temple's courtyard: prayer flags on lines, a gold lightning rod and a cyan lamp, the crown's towers beyond.
- **Where:** The Storm Temple, level 9 (110, -100).
- **Why:** Lightning rods and prayer flags; storm monks (src/game/data/places.ts).

## The Pagoda Cradle and the spire

<a href="pagoda-cradle-p.jpg"><img src="pagoda-cradle-p.jpg" height="180" alt="The Pagoda Cradle and the spire, portrait 402x874"></a> <a href="pagoda-cradle-l.jpg"><img src="pagoda-cradle-l.jpg" height="180" alt="The Pagoda Cradle and the spire, landscape 874x402"></a> <a href="pagoda-cradle-d.jpg"><img src="pagoda-cradle-d.jpg" height="180" alt="The Pagoda Cradle and the spire, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The bridge rail at the Throat over the Pagoda Cradle, its violet lit spire rising through the middle of the crown.
- **Where:** The bridges over the Throat on level 9, looking north to the Pagoda Cradle (0, 7).
- **Why:** The pagoda dungeon's door and the climb to the Dragon Crown (mq21_pagoda, mq22_nine_coils).

## The Typhoon Wall in the typhoon

<a href="typhoon-wall-p.jpg"><img src="typhoon-wall-p.jpg" height="180" alt="The Typhoon Wall in the typhoon, portrait 402x874"></a> <a href="typhoon-wall-l.jpg"><img src="typhoon-wall-l.jpg" height="180" alt="The Typhoon Wall in the typhoon, landscape 874x402"></a> <a href="typhoon-wall-d.jpg"><img src="typhoon-wall-d.jpg" height="180" alt="The Typhoon Wall in the typhoon, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** Weak: the crown's edge in the typhoon. The rain is driven sideways past a red gate, but in a still the storm reads as heavy rain; the clips show it blowing.
- **Where:** The Typhoon Wall, level 9, 14 m east of (-200, -200).
- **Why:** "Weather with weight: drizzle, and typhoons that take your glide" (ZONE-DESCRIPTION.md); the typhoon is Weather's storm kind (src/core/weather.ts).
