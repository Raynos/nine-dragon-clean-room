# Nine Dragon City 2: location and environment coverage
Pinned main 049726043ac62e634b1e81867733ae8253763554; active city 878defec; static source audit.

- **24 named districts; 71 ownership boxes; 55,426,020 m³** (44.34% of the 500m cube), calculated from src/districts/ground.ts; zero positive-overlap pairs. This includes rock, not just modeled floor. Black Streets and First Station especially contain solid rock. Heights below are not continuous storey counts.
- **132 runtime cards:** 24 parent districts, 104 streamed district subparts, four story overlay cards. Each already has look.ts; 113 have a local floors.ts (others may share base terrain or imported floor geometry). Normal admission flags resolved as enabled for all 132, including Red Door before and after theatrical collapse. Open card does not promise unrestricted movement or finished art: inspect walk volumes, mission events, actual floors/doors and collision. Historical readme six-district/31-plan counts are not the current register.
- **59,506 baked city pieces** in pages/city/now.json, not unique assets/meshes. December 23 plan measured 620,000 m² floor/roof, 218,000 m² connected and 72,000 m² dressed before its expansion; not present-day coverage estimates.
- **53 active seamless room cuts**: 1 Dragon Gate, 52 The Well (Rope Burn + 51 generated well bays), measured from src/zone/city/cuts/878defec.json. The generic room layer has ROOMS_ON_PHONE=false: desktop walkthrough does not validate phone. Separately 39 district folders have indoors.ts; 134 textual id/name/only room definitions (not additive to 53 or proof all simultaneously reachable; some gated or overlap cuts). Black Streets codes five named accessible lower designs from 40 doors, many other homes/facades boarded or empty; do not count every storey/empty window as finished interior. Template home/shop variants and specialized rooms behind doors or short transitions are distinct delivery types.
- **20 main missions** m1–m20 all in pages/one/missions.ts INSIDE, plus 30 side quest-file definitions and one auxiliary main objective file (use-both-hands in M1), not 31 exclusive rooms. True story overlay cards: Medicine Yard / arch-foot; Freight Yard / edge-gate-yard; Hatless Street; Lampless Lane.
- **Transit:** actual 9-car stock and roughly 409m west/east train track in city runtime, M1 cable car and two static distant cabins, Lantern Car/Sky Cable distinct from static shells; hoists and lifts at Foundry, First Station, Night Market, Kite Roofs; ferries at Riverside and Floating Market. Geometry builds must preserve ride pivots, doorway thresholds, deck clearance, passenger start locations and distant LODs. Prior W1–W22 route table is useful evidence, not exhaustive current graph.
- **Art proof:** Dec25 remaster checkpoint reports successful selected routes, not whole city studio quality: most bare walls, room looks, rooms on phones, temple hall and mobile performance remain open. Count plan entries, actual room solids, built variants and verified poses/routes separately.

## Location families and art gaps
| District | Existing design to retain | Highest-value new art |
|---|---|---|
| D1 Dragon Gate | Square, linked fronts, black-eyes room | Rain-drained porticoes, district signage and convincing stair thresholds |
| D2 West Market | Merchants, arches, upstairs rooms | Tiered produce fronts, porter cart/loading, signature darkroom and textile implements; reuse awnings |
| D3 Kitchen Line | Kitchens, terraces, dam road and train | Extraction/grease/stove modules, scullery backs, loading and culvert geometry; reuse core food service |
| D4 Red Door | Theatre, roof/lane, story-collapse swap | Theatre rigging/workshops and intact/collapsed state kits; no movement of exits or roof routes |
| D5 Drowned Market | Drum ring, ice and sign yards | Fish ice trays/scales, wet canopy, grilles and packing fixtures; reuse vendor stands |
| D6 Hum Street | Spiral and bridges, electrical fixtures | Power utility housing, cable/fixing modules; reusable rails and conduit, hero transformers only where model upgrade matters |
| D7 The Well | Curved ring/envelope and 52 room cuts | Proper curved facade-interior thresholds, daylight slots, modular apartments/shops; not 52 wholly different base rooms |
| D8 Coffin Row | Gorge stair chain, masonry and shops | Mortuary/stone cutters' process, wet workshop and hoisted slab kit |
| D9 Temple Street | Temple yard, bridge and stair | Underdressed temple hall: wood brackets / carved gate / incense and offering layout |
| D10 Riverside | Two banks, floating market, washes, yards | Mooring/boats/waterline detailing, ferry boarding and wash stair dressing; reuse stall/canvas |
| D11 Foundry | 12 parts, housing, casting/rolling/slag/hoist | Separate hot and cold machine hero kits, exhaust channels, worker housing; reuse kit ladders/rails |
| D12 Black Streets | Buried river, cave galleries, closed and open homes | Patched arch walls, dark river access, lamps and boarded home shell variants; don't fill every void |
| D13 First Station | Wheels, lift, round hall | Rail-machine ventilation, cable mounts and maintenance room edges; preserve move sockets |
| D14 Night Market | Stacked halls, Dyers' Hall and lower lift | Dyes, stitched washable canvas, wet utilities and distinct hall stairs |
| D15 White Wards | Hospital and spiral ring structure | Wards glass, rolling furniture/ambulatory bay partitions, pulsed lighting and hall signs |
| D16 Hanging Village | Suspended halls, wheel and cliff stair | True stilt joins and curved rainwater/tank fittings; reusable modular homes |
| D17 Sparrow Town | Bird Market, Swallow Walk and below-stacks | Bird care props and aviary facade modules, roof walk backs; reuse existing cage/teahouse family |
| D18 Kite Roofs | Lift, bell round, rooftops and runoff | Kite frames and sewing station, catching nets and tie-down hardware |
| D19 Four Towers | Towers/bridges and mills | Assembled roof ducts and bridge joints; skyline silhouettes, not unseen office work |
| D20 Cloud Gardens | Terraced gardens, tea and cable | Irrigation/planter structural family, tea pavilion details and cable-facility skins |
| D21 New Tower | Galleries/letter walk/sunken court | Distinct mid-distance facade and room routing; letterboxes, gates and stair backdrop |
| D22 Goodnight Bridge | Four chunks along bridge | Exposed bridge joints, domestic porch/window modules, wind/weather ties |
| D23 Engine Row | Wheel-makers, end stairs, last roof | Roof engine and pulley machinery, vent modules and endcap details, reuse workshop/dorm |
| D24 Station Road | Rail corridor, roads and bridges | Terminal fixtures, gates, station signage and carriage surfaces without touching ride/roof fitting |

## Every current labeled card and volume
Card flags, all 71 individual bounding boxes and all 53 room cuts are provided in separate TSVs. Below, K=territory boxes; Y range in meters; volume in million cubic meters; C=cards; I=local indoors.ts folders. A card is not necessarily one floor or one street. Source reference: src/zone/city/district.ts, territory.ts, cuts.ts, src/zone/open/open-rooms.ts, src/zone/rooms/open/room.ts, pages/city/now.json, Dec23 bigger districts plan, Dec25 V3 remaster stop note. No runtime playtest, repo write, publication or builds.
- 1 dragon-gate 3 236.0 310.0 2.023 4 1 dragon-gate, lantern-terrace, radio-lane, shutter-street
- 2 west-market 4 107.5 320.0 2.894 4 3 porters-row, rope-street, the-arches, west-market
- 3 kitchen-line 9 215.0 320.0 2.174 8 1 dam-gardens, dam-meadow, kitchen-line, kitchen-line-arm, lunch-line, north-dam, north-road, north-road-east
- 4 red-door 2 62.0 244.0 2.53 4 1 mask-yard, painters-yard, red-door, stair-below-red-door
- 5 drowned-market 2 60.0 126.0 1.408 4 1 drowned-market, ice-yard, market-bank, sign-yard
- 6 hum-street 2 120.0 248.0 2.774 4 1 hum-street, ring-foot, tower-bridge, wire-bridge
- 7 the-well 2 100.0 236.0 2.173 2 1 the-well, the-well-west
- 8 coffin-row 2 100.0 248.0 3.107 7 3 coffin-river, coffin-row, coffin-stair, coffin-wall, gorge-stairs, temple-stair, temple-stair-low
- 9 temple-street 1 88.0 215.0 1.738 3 1 low-bridge, temple-street, temple-yard
- 10 riverside 4 62.0 100.0 2.185 14 1 boat-yards, carousel-yard, chess-yard, floating-market, lantern-yard, low-road, low-road-east, noodle-yard, river-bank, riverside, riverside-street, sail-yard, shadow-yard, wash-steps
- 11 foundry 6 62.0 215.0 3.976 12 3 casting-floor, foundry, foundry-homes, foundry-rolls, foundry-stair, lantern-hoist, pot-line, round-tower, scrap-yard, slag-heap, slag-road, yard-stair
- 12 black-streets 1 0.0 62.0 1.531 3 1 black-streets, black-streets-west, the-drains
- 13 first-station 1 0.0 58.0 2.349 4 1 first-station, first-station-wheels, round-hall, tower-lift
- 14 night-market 4 82.0 300.0 1.352 4 2 dyers-hall, gorge-lift, night-market, under-market
- 15 white-wards 2 248.0 410.0 2.397 3 1 ring-above, ring-below, white-wards
- 16 hanging-village 4 248.0 395.0 3.09 6 1 cliff-stair, gold-street, golden-carp, hanging-village, steel-door, village-wheel
- 17 sparrow-town 4 62.0 236.0 2.656 6 3 bird-market, east-stairs, sparrow-town, sparrow-town-below, sparrow-town-steps, swallow-walk
- 18 kite-roofs 3 322.0 500.0 1.712 6 2 bell-round, kite-fall, kite-lift, kite-makers, kite-roofs, kite-stair
- 19 four-towers 4 320.0 470.0 2.565 3 1 east-bridge, four-towers, mill-roofs
- 20 cloud-gardens 1 385.0 500.0 1.449 4 1 cloud-gardens, rain-garden, sky-cable, tea-terraces
- 21 new-tower 4 221.0 370.0 1.356 6 1 door-room, hanging-galleries, letter-walk, new-tower, sunken-court, tower-stair
- 22 goodnight-bridge 2 320.0 410.0 1.61 4 3 goodnight-bridge, goodnight-bridge-east, goodnight-bridge-end, goodnight-bridge-west
- 23 engine-row 1 395.0 500.0 2.793 5 1 engine-row, engine-row-last, last-roof, last-stair, wheel-makers
- 24 station-road 3 236.0 320.0 3.584 8 3 hum-stair, stair-to-red-door, station-road, station-road-bridge, station-road-end, station-road-north, station-road-south, tower-walk

Story location data: accompanying nd2-mission-location.tsv preserves quest ID, type, source place label, story gate and physical/interaction target identifiers. These source place labels are not independent map zones. nd2-authored-interiors.tsv is the named-rooms source inventory for districts; definitions do not guarantee progression access.
