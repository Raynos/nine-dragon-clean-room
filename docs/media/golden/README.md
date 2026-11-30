# Golden frames

Fixed lenses, HUD off, every look change is measured against. The game has no painted targets and no day cycle, so this is the "now" column only: one lens per level and per set piece, all at blue hour in the default drizzle unless the title says otherwise.

Re-shoot: `node tools/media/shoot.mjs golden/` (see `../README.md`). Captions live in `tools/media/shots.js`; regenerate this file with `node tools/media/readme.mjs`.

## Contents

- [Nine Dragon Square from the south](#nine-dragon-square-from-the-south)
- [The Dragon's Throat at street level](#the-dragons-throat-at-street-level)
- [Down the Dragon's Throat from the Crown](#down-the-dragons-throat-from-the-crown)
- [The Lantern Market street](#the-lantern-market-street)
- [The Opera Stage](#the-opera-stage)
- [Paper Offering Street](#paper-offering-street)
- [Rail City's towers from over the Throat](#rail-citys-towers-from-over-the-throat)
- [The Great Furnace](#the-great-furnace)
- [The Jade Garden](#the-jade-garden)
- [The server pagoda from below](#the-server-pagoda-from-below)
- [The Sump Dock and the black water](#the-sump-dock-and-the-black-water)
- [The road to the drowned fort](#the-road-to-the-drowned-fort)
- [The Golden Carp](#the-golden-carp)
- [The Crown in the typhoon](#the-crown-in-the-typhoon)
- [The Dragon Crown ring](#the-dragon-crown-ring)
- [The Throat's rim on the Teahouse Terraces](#the-throats-rim-on-the-teahouse-terraces)
- [Coffin Row from above](#coffin-row-from-above)
- [The Cloud-Mist Teahouse terrace](#the-cloud-mist-teahouse-terrace)

## Nine Dragon Square from the south

![Nine Dragon Square from the south](square.jpg)

(landscape 874x402)

- **What:** Nine Dragon Square wide: a red torii gate and lamp posts on the wet stone, a vertical neon sign at right, the lit ward and the canopy ring floating over the far side.
- **Where:** Level 5, lens at (22, 214, 150) looking north to (0, 213, 80).
- **Why:** The first thing a new game shows after the title (SPAWN, src/core/constants.ts).

## The Dragon's Throat at street level

![The Dragon's Throat at street level](throat-level-5.jpg)

(landscape 874x402)

- **What:** The south bridge running to the Heart Pavilion, ringed by a lantern-lit railing round the Throat, the tower blocks of the ward stacked behind.
- **Where:** Level 5, lens at (0, 215, 72) looking north down the south bridge to the Heart Pavilion (0, 0).
- **Why:** The wells "drop through every level, crossed by bridges" (ZONE-DESCRIPTION.md).

## Down the Dragon's Throat from the Crown

![Down the Dragon's Throat from the Crown](down-the-throat.jpg)

(landscape 874x402)

- **What:** Down the Throat from the Crown: the walls of the well fall away in lit windows, the server pagoda's lit tiers hanging below and the bridge's railing at the frame's edge.
- **Where:** Level 9, lens on the north bridge at (3, 443, -30) looking straight down the Throat.
- **Why:** "Bridges over the wells, with nine levels of neon mist below you" (ZONE-DESCRIPTION.md).

## The Lantern Market street

![The Lantern Market street](lantern-market.jpg)

(landscape 874x402)

- **What:** The market's red gate and 夜市 neon framing the street, lantern lines and striped stall awnings running away under it.
- **Where:** Level 4, lens at (0, 167, -48) looking north up the market.
- **Why:** Night markets, Chinese signs everywhere (ZONE-DESCRIPTION.md, Look).

## The Opera Stage

![The Opera Stage](opera-stage.jpg)

(landscape 874x402)

- **What:** The Opera Stage at the end of a wide terrace, its red and gold front lit, crates and lamp posts in the rain before it and wires overhead.
- **Where:** Level 6, lens at (0, 278, -66) looking north to the stage.
- **Why:** Teahouse Terraces' set piece (mq07_opera).

## Paper Offering Street

![Paper Offering Street](paper-offering-street.jpg)

(landscape 874x402)

- **What:** Paper Offering Street in green light: white lantern globes in rows on posts, stall roofs and paper figures down the street.
- **Where:** Level 3, lens at (0, 118, 140) looking north up the street.
- **Why:** Ghost Alleys: "paper offerings, dead panels and things that hop" (LEVELS).

## Rail City's towers from over the Throat

![Rail City's towers from over the Throat](needle-tower.jpg)

(landscape 874x402)

- **What:** Rail City's blue towers crowding the Throat's edge, lit windows and neon signs, a green beam of light rising through them.
- **Where:** Level 7, lens 30 m over the Throat's rim at (20, 360, -20), looking north-east toward the Needle Tower (92, -92).
- **Why:** "Where a monorail runs through a tower" (ZONE-DESCRIPTION.md); RAIL in src/world/rail.ts.

## The Great Furnace

![The Great Furnace](great-furnace.jpg)

(landscape 874x402)

- **What:** The Great Furnace's rust stack seen over red-framed foundry roofs, orange window light and fire-cracked yellow streaks across the sky screen.
- **Where:** Level 2, lens at (-78, 66, -30) looking west toward the furnace (-106, -60).
- **Why:** Rust Foundry: "pumps, furnaces and the heat of nine cities" (LEVELS).

## The Jade Garden

![The Jade Garden](jade-garden.jpg)

(landscape 874x402)

- **What:** The Jade Garden's pale stone court with round-crowned trees and pavilions, the server pagoda glowing in the distance and a vertical violet sign at the left.
- **Where:** Level 8, lens at (0, 396, 152) looking north over the garden.
- **Why:** Cloud Pavilions: "glass gardens under the humming pagoda" (LEVELS).

## The server pagoda from below

![The server pagoda from below](under-the-pagoda.jpg)

(landscape 874x402)

- **What:** The server pagoda from below: a drum of cyan and magenta lights on its spiral ramp, hung under the disc of the Crown's floor, lamps flaring in the foreground.
- **Where:** Level 8, lens at (0, 393, 62) looking up the Throat at the pagoda.
- **Why:** "A pagoda of humming servers hung under the crown" (ZONE-DESCRIPTION.md); PAGODA in src/world/rail.ts.

## The Sump Dock and the black water

![The Sump Dock and the black water](sump-dock.jpg)

(landscape 874x402)

- **What:** The Sump Dock: a lit stall row on planks over the black water, lamps along the shore and the Throat's dark disc overhead.
- **Where:** Level 1, lens at (0, 11, 104) looking north over the Sump Dock to the Throat.
- **Why:** The black water on the cube's floor (WATER_Y in src/core/constants.ts).

## The road to the drowned fort

![The road to the drowned fort](fort-gate.jpg)

(landscape 874x402)

- **What:** Weak: a dark Sump street running north toward the Fort Gate between low roofs and green lamps; the fort's wall is too far and too dark to read in the frame.
- **Where:** Level 1, lens at (-58, 16, -100) looking north down the street to the Fort Gate (-58, -133).
- **Why:** The first mini dungeon's gate (ZONE-DESCRIPTION.md; DEFS in src/core/dungeons.ts).

## The Golden Carp

![The Golden Carp](golden-carp.jpg)

(landscape 874x402)

- **What:** The Golden Carp: a gilded floating restaurant with a lantern-hung roof and a lit sign, its gangway railings leading out over the black water.
- **Where:** Level 1, lens at (96, 14, 130) looking south-east to the restaurant.
- **Why:** The second mini dungeon (ZONE-DESCRIPTION.md; DEFS in src/core/dungeons.ts).

## The Crown in the typhoon

![The Crown in the typhoon](crown-typhoon.jpg)

(landscape 874x402)

- **What:** The Crown's towers and wires in the typhoon, the rain driven sideways in long streaks across lit windows and neon.
- **Where:** Level 9, lens at (-30, 453, 30) by the Throat looking west over the Antenna Forest, typhoon blowing.
- **Why:** The Crown: "antennas, typhoon and open sky" (LEVELS); Weather's typhoon (src/core/weather.ts).

## The Dragon Crown ring

![The Dragon Crown ring](dragon-crown.jpg)

(landscape 874x402)

- **What:** The Dragon Crown: a railed ring platform with violet light pillars and a glowing centre, hung over the crown's towers in the rain.
- **Where:** Level 9, lens at (26, 482, 26) over the ring platform at (0, 472, 0).
- **Why:** The final boss arena (dragon_crown in src/game/data/places.ts; src/core/dragon.ts).

## The Throat's rim on the Teahouse Terraces

![The Throat's rim on the Teahouse Terraces](the-leap.jpg)

(landscape 874x402)

- **What:** The Throat's railed rim curving away on the Teahouse Terraces, a lit teahouse on the right and the terrace levels stacked beyond.
- **Where:** Level 6, lens at (-20, 284, -52) looking north-west along the Throat's railed rim toward the Leap (-31, -31).
- **Why:** The dive in mq09_dive starts here (src/game/data/quests.ts).

## Coffin Row from above

![Coffin Row from above](coffin-row.jpg)

(landscape 874x402)

- **What:** Coffin Row from above: walls of coffin homes stacked like drawers, each a lit window, round a green-lit yard.
- **Where:** Level 3, lens at (-80, 126, -40) looking west down on Coffin Row (-110, -40).
- **Why:** Coffin homes stacked like drawers (src/game/data/places.ts).

## The Cloud-Mist Teahouse terrace

![The Cloud-Mist Teahouse terrace](teahouse-terraces.jpg)

(landscape 874x402)

- **What:** A street of the Teahouse Terraces: a long lit tea hall, parasol tables, big red lanterns and a vertical red sign.
- **Where:** Level 6, lens at (90, 277, -16) looking north-east to the Cloud-Mist Teahouse (110, -40).
- **Why:** Teahouse Terraces: "opera, songbirds and tea above the noise" (LEVELS).
