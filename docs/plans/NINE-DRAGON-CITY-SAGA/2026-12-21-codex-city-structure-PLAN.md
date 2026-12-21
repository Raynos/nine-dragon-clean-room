# Building one city across six districts

> **State:** in progress, 2026-12-21: The apartment survey now finds one connected mass and no unsupported cells. Walk the Bridge House return and the Taiping descent before calling the streets finished.

21 December 2026 · [City master plan](2026-12-19-astra-city-megabuild-master-PLAN.md) · [Playable chapter](2026-12-19-astra-levels-1-6-PLAN.md) · [Next session](../../../NEXT.md) · [All plans](../README.md)

**The player should be able to look up from Dragon Vein and recognise what they stood on in Taiping.** Keep the crowded alleys, descending shops and short cuts. Give the high streets a lower address, put the station on a viaduct and let a shaft reveal a place someone can actually reach.

## Progress

| Row | Work | State | Evidence or next check |
| --- | --- | --- | --- |
| CS1 | Seat the apartments after cutting the streets | Done | [Skyline survey](#look-across-the-city) · `c0a41f6d`, `858b9f9b` |
| CS2 | Carry the rail and Square platform on shared piers | Done | [Station comparison](#follow-the-rail-to-the-market) · `c0a41f6d` |
| CS3 | Support the market with workshops and keep the darkroom accessible | Done | [Market gallery](#follow-the-rail-to-the-market) · `d0edbf01`, `e7ff9245` |
| CS4 | Join Taiping landings and channel walls and give floors real undersides | Done | [Three views](#walk-down-through-taiping) · `a4102a26` |
| CS5 | Walk from Bridge House to the lantern well and back | Open | [Start behind Bridge House](#next-design-pass). Check the high crossing from the market below. |
| CS6 | Follow the laundry stairs down to the valve floor and look up | Open | Check the stair landings, shaft edges and lower entrances from the moving camera. |
| CS7 | Compare the whole route from a moving train and a rooftop | Open | Revisit the skyline in both directions. Check where the train enters the tower. |
| CS8 | Repeat the six-district walk on a physical phone | Open | [Inspection route](#repeatable-inspection) with turns, drops and safe exits. |

## What failed

The street plan, apartment volumes and decorative surfaces were built separately. Cutting an alley through a bank of flats could remove its entire ground floor. The collision and navigation tests could still find a way along the alley. A single slab could be the market floor above and show the same paving underneath in a different district. In places the collision model let the player pass all the way through the view.

The [street section](2026-12-19-opus-stack-PLAN.md) describes 353 pieces of ground. Street heights there are relative to Dragon Gate Square. Add 250 for the coordinates in this review. X increases east, Z increases south. The pictures come from the game in desktop Chrome. Street comparisons use fixed cameras with the HUD hidden. Trains, weather and people can move between pictures. The [playtest comparisons](../../v2/astra/BUILD.md#after-the-player-review) include the HUD.

## District decisions

| District | What gives the street its shape | What to protect on the next pass |
| --- | --- | --- |
| Dragon Gate Square | The station shares its columns with the track. Shops and stairs meet the street underneath. | See the train from the square and from Siu’s roof. Keep passage on both sides of the stair. |
| Through-Tower Station | The tower steps over a train portal. The concourse, upper works and Clock Yard have separate bearing walls. | Check approach, reverse, boarding, rooftop exit and the moving view from the window. |
| West Market | Fruit sellers occupy the rising roof of the ring hall and workshops. Homes overlook the public gallery. | Preserve the darkroom, service balcony, fish stairs and view down the lantern well. |
| Eighteen Steps | Bridge House carries an upper street, with a light roof over the stalls. | Look along the entire return from Goldfish Steps. Keep the courtyard tree, fire rescue and east umbrella jump exposed. |
| Taiping Ward | The laundry and stair landings meet inhabited service buildings. Open shafts admit light or carry a route. | Walk both directions around each landing and look down. A guardrail opening must agree with the next stair or drop. |
| Dragon Vein | The channel runs below those same buildings. Pump rooms, portals and service beams explain the changes of height. | Keep the passage under the steps, the valve sightlines, combat lanes and emergency steam route clear. |

## Look across the city

The [apartment generator](../../../src/cityscape/faces.ts) checks support **after** carving streets, train passages and light wells. An occupied five-metre cell can stand on a lower storey or project one bay from a face-sharing neighbour that bears directly below. A second projection at the same height cannot use the first as its only support. Larger bridges get their own structure.

| Survey of 1,000,000 positions | Earlier | Revised |
| --- | ---: | ---: |
| Occupied cells | 765,673 | 762,600 |
| Separate groups connected by shared faces | 12 | 1 |
| Occupied cells above the base failing the bearing rule | 1,304 | 0 |

The [skyline suite](../../../tests/stack-skyline.test.ts) checks the local rule, workshop placement and flight clearances. The group counts came from a six-neighbour flood fill of the two occupancy grids. The survey excludes props, hand-built structures and the thickness of individual balconies. Even a connected block can have an ugly run of stepped projections. Check the profile against the sky.

| Earlier | Revised |
| --- | --- |
| ![Earlier view across the city from the kite launch](../../v2/astra/photos/city/skyline-before.webp) | ![Revised view across the city from the kite launch](../../v2/astra/photos/city/skyline-after.webp) |

## Follow the rail to the market

**Dragon Gate Square.** The [platform and route](../../../src/ground/stack-rail.ts) share their support positions with the [drawn viaduct](../../../src/cityscape/viaduct.ts). Follow the red braces down to the square. Compare the air around the train and the space underneath the stair.

| Earlier | Revised |
| --- | --- |
| ![Earlier view of the train and supports across Dragon Gate Square](../../v2/astra/photos/city/station-before.webp) | ![Revised view of the train and supports across Dragon Gate Square](../../v2/astra/photos/city/station-after.webp) |

**West Market.** A hanging strip of apartments used to end over the lanterns. The replacement is an exposed gallery between buildings. The [trestle](../../../src/places/stack/trestle.ts) places the deck at 265.12. [The crossing](../../../src/cityscape/tower-crossing.ts) follows those bearings. The [ramp building](../../../src/places/stack/market.ts) steps from Valve Floor at 206 to the ring at 238 and the fruit stalls at 248–255. The darkroom is cut into this section at X −34, Z 12. Its entrance, developer and light switch are playable.

| Earlier | Revised |
| --- | --- |
| ![Earlier view of West Market and the gallery from the train line](../../v2/astra/photos/city/market-before.webp) | ![Revised view of West Market and the gallery from the train line](../../v2/astra/photos/city/market-after.webp) |

## Walk down through Taiping

**Laundry Deck.** The walk from a15 via a12 to a8 was a set of fenced holes with little to explain the changes of level. The [channel section](../../../src/ground/channel.ts) now gives those landings walls, shutters and a reason to be there. Leave the light shaft at X −15.5, Z −7 open. A downward cast from 222 should reach f1 at 196.

| Earlier | Revised |
| --- | --- |
| ![Earlier descent from Taiping towards the laundry](../../v2/astra/photos/city/laundry-before.webp) | ![Revised descent from Taiping towards the laundry](../../v2/astra/photos/city/laundry-after.webp) |

**Dry Channel.** Look up from f1 at the same cores. The columns and occupied rooms continue down towards the foundation. The crossing at f3 leaves headroom for the route along f4.

| Earlier | Revised |
| --- | --- |
| ![Earlier view up towards the Ward from the channel](../../v2/astra/photos/city/pump-before.webp) | ![Revised view up towards the Ward from the channel](../../v2/astra/photos/city/pump-after.webp) |

**Under the steps.** [Street undersides](../../../src/cityscape/structure.ts) follow the panels, slopes and openings of the actual floors. The kite scaffold keeps its own open lattice. The camera below should see beams, concrete and service pipes. The stair above keeps its treads and smooth walking surface.

| Earlier | Revised |
| --- | --- |
| ![Earlier underside of the upper streets above Dragon Vein](../../v2/astra/photos/city/soffit-before.webp) | ![Revised underside of the upper streets above Dragon Vein](../../v2/astra/photos/city/soffit-after.webp) |

## Repeatable inspection

Each row gives a camera position, a point it looks at and the vertical field of view in degrees. Use a 16∶9 frame, then repeat from a moving player at street height. Where a camera is outside the walking surface, place the character on the adjacent street so local details load.

| View | Eye X, Y, Z | Look at X, Y, Z | FOV |
| --- | --- | --- | ---: |
| Skyline | 68, 331.6, −54.4 | 0, 302, 4 | 55 |
| Station | −13, 249.74, 9 | −28, 255, −18 | 62 |
| Market | −16, 263, −10 | −16, 265, 16 | 48 |
| Laundry | −45, 226, −2.3 | −20, 221, 0 | 48 |
| Dry Channel | −34, 197.3, −1 | −54, 209, 0 | 53 |
| Under the steps | −7, 195, 27 | −8, 208, 6 | 59 |

1. Recheck the fixed views whenever the [street layout](../../v2/stack-plan.data.mjs), [ground](../../../src/ground/stack.ts) or [apartment shell](../../../src/ground/stack-shell.ts) changes. Inspect the approach and reverse view as well as the exact frame.
2. In a new game, walk through all six districts before accepting the first delivery. Try roofs, umbrella descents, a fall past the lowest street and a reload. The rescue threshold is 188.2. A missed landing should return the player to the route. Real roofs should catch them.
3. Play the market detour, Eighteen Steps rescue and the 9∶40 encounter. Disembark during the fight and try boarding again. Check normal service after the quest. Keep story scenes and restricted rooms tied to their quest conditions.
4. Repeat the entire trip on a phone. Check frame pacing while rotating, the camera underneath each flight, the availability of safe exits from high roofs and the distinction between a street and a thin ledge. This remains a player review item.

~~~sh
pnpm test tests/stack-skyline.test.ts tests/stack-rail-art.test.ts tests/stack-camera.test.ts tests/ground/stack.test.ts --maxWorkers 2 --hookTimeout 60000
pnpm test tests/chapter/navigation.test.ts tests/chapter/detours.test.ts tests/chapter/connections.test.ts tests/chapter/carriage.test.ts --maxWorkers 2 --hookTimeout 60000
~~~

## Next design pass

Start behind Bridge House looking back towards the lantern well. Check how the lower apartment returns meet the high bridge from both directions. Next, walk from the last station pier to the adjoining tower and inspect the turns under the deck. Treat each remaining unsupported object as a question about the floor below it. Extend the building if the space is unused, frame a portal if a route passes through it, or remove the projection if neither makes sense. Preserve sightlines to the train and the umbrella launch. Check the nearest hidden room after every infill change.
