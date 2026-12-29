# Engine Row and the foot of the Last Stair

[Playing Both Hands](../PLAY.md#repair-the-path-under-the-player) · [B11](../REVIEW.md#the-thirteen-repairs)

## V02 · Before repairs

Tested the city at `72610018f`, film `878defec-7f242b7d.city.gz`. I used the production player controller in free play, with the city's ground, district solids and terrain. The old rail tests include a jump barrier for missions. Free play ignores it.

The five bad coordinates in the handoff are **where the player ended up**. The [Engine Row walk](../../../../../tools/walks/engine-row.mjs) starts him on the boards at y = 450.12. The following are minima in metres over the 159 ticks from the start of the run through settling, including 42 ticks with the keys up.

| Approach | Start x, z | Facing | Lowest y | What happened |
| --- | --- | --- | ---: | --- |
| Rail by the houses | −225, −145 | east | 440.60 | Landed stunned below the row |
| Tea | −225.2, −158 | east | 440.25 | Landed stunned below the row |
| North rail | −226.6, −176 | east | 448.66 | Lost the street above the stair |
| End of the rock | −234.6, −223.4 | 1.9 radians | 420.35 | Still descending |
| Wind reader's hut | −232, −215.4 | east | 441.84 | Ran up the wall, landed stunned below |

W and Shift start a dodge. Two Space taps at ticks 8 and 33 register as **one jump** in these controller traces. The first press expires in the dodge. A true second jump needs a separate check.

At x = −185 a walk from z = −160.5 stopped at −159.40. From z = −157.5 it stopped at −158.60. The street's south handrail spans the route, with a second barrier in Last Stair. The next test must cross in both directions on foot.

The gap search also found unsafe walks at the crates (−185.7, 400.1, −86.4 and −186.5, 400.1, −86.7), the tea roof (−195.2, 409.5, −102.1), a lower corner (−177.3, 393.8, −139.9) and below Engine Row (−220, 441.7, −106.8). The two Last Roof results are lift entrances. The static search omits both the moving board and its gate.

With sprint held independently of dodge, the same two four-tick presses counted twice. The first two runs reached a higher roof at 453.59 m. North and the end of the rock fell to 420.32 and 415.61 m respectively, and the hut run again landed at 441.84 m. The bars before the gangway and the company gate must stay closed.

### The fitter

With every walking tile loaded, the real fitter and his guard went the length of the beat and back in 37 seconds. At 19 seconds their z coordinates were −171.59 and −173.29. At 37 seconds they were −189.01 and −190.71. This used the level 19 camp, its ordinary movement and dynamic closures from the dressed street. It leaves a question about streamed play. A clear line between two walkable points and a pair of observations six seconds apart cannot establish a full round.


### The fitter in the built game

I then ran the city at the same revision with the Engine Row walk's save, travelled to the stop and stood north-facing at (−226.4, 450.12, −165.6). In 48 seconds of streamed play the fitter and guard reached both ends and returned without a fight, a reset or a contract. The fitter moved from z = −189.05 to −171.59 and back to −189.01. The guard stayed 1.7 m behind.

The previous walk measured the difference between two z coordinates six seconds apart. During that successful round I could reproduce two failures of the measurement.

| Seconds after the first observation | First z | Turn z | Last z | Net distance | Distance walked |
| --- | ---: | ---: | ---: | ---: | ---: |
| 15 to 21 | −172.55 | −171.59 | −173.88 | 1.33 m | 3.25 m |
| 33 to 39 | −187.08 | −189.01 | −187.70 | 0.62 m | 3.24 m |

Each turn includes a three-second rest. I kept the patrol's route, timing and combat rules. The walk now samples every half-second, requires more than two metres walked in **every** six-second window including turns, and checks both straight directions. Both men must stay on the boards, reach an end, walk to the other end and come all the way back.

## V03 · On the boards

The five exposed bays have iron crossbars 2.36 m above the boards, with a projecting timber cap at 3.56 m. The spaces between members remain open. There is still a deliberate glide east at z = −140. Below engine five a short return meets the descending stair. Holding the same diagonal all the way down that flight also reached a second exposed edge, now railed on the lower balcony.

At the foot of Last Stair, the south rail now turns either side of a planked crossing. The gap is 2.95 m wide between rail centres. The lamp moved clear and the lantern walk has a handrail all the way to the red entrance. The crates and lower balconies at Wheel Makers have continuous rails. The two roof parapets dip to a low sill across the old openings. A single jump still gets across the alley in both directions.

The two marked Last Roof openings are legitimate lift stops. I tested each with the board below and a player walking into the gate, then kept walking as the board came up. The real gates held until the board was flush. No new Last Roof collision was needed.

The [free-play tests](../../../../../tests/v3/engine.test.ts) check 135 jump approaches and the walk back, an unsteered shove, visibility at eye level, a grapple, a glide, closed gates, ordinary runs, both rooftops and the live lift gates. They cross x = −185 in both directions and follow the two corners all the way between the Last Stair shelf and Wheel Makers. For this first run I baked the crossing column into memory from the corrected ground. The joint bake needs to carry the same walk.

The ten suites including Engine Row, its neighbours, the audio engine and the rail checks passed 120 active tests. The optional gap and run searches passed 126 active tests. Those searches also **print** candidates, including a dash over the side of the stair, a walk starting 95 cm above the Last Roof and a dash at the step below the wheel shop. They need separate inspection. None of the five marked running gaps at the crates, roof, balcony and stair still shows up.

### Crossing on the shared floors

The joint bake at `5b7dfe015` contains the five changed columns. I removed the test's in-memory substitute, added the separate roof solids loaded by the page and followed the moving arrow as well as walking the route with the player controller. Both directions pass. All 155,459 floors in those columns have support, with zero inside a wall or house (`EVERY=1 WHOLE=1`, columns 0,0 through 0,2 and 1,1 through 1,2).

I walked to the three extra dash starts. On Last Roof a sample started on the 90 cm parapet. The sample at the wheel shop starts against the handrail of one flight and lands on the handrail of the next. Approaching from the actual tread on either side holds, including a dash. From the public stair at (−224.09, 450.14, −184), however, a turn to the right after five metres could carry the player across the metre-thick wall at z = −176.52 and over its edge. The top of the wall is flush with the road. A new run of handrail sits on that stone to the next higher wall. The run search repeated against 34 Engine Row and 107 Last Stair rails reports zero overshoots. With the new approach regression the ten suites pass 121 active tests.

### The planks to the basket

The first joint bake split the lower Hanging Village route into separate groups of 404 and 34 floors. The previous graph had connected the train stop to the Village Wheel landing. A local rebuild of column (1,2) also failed to find a path. A second pass measuring the width available to a standing body found three narrow turns past house fronts. At z = −94.5, for instance, x = −176.15 to −176.075 was open. Both ordinary grid lines clipped something.

The three extra samples in `71d1ef98b` follow the boards through those turns. They change neither the houses nor the rail. The [plank test](../../../../../tests/v3/engine-planks.test.ts) bakes the local column and drives the free player over its route in both directions, with no jump. It also checks the actual shipped tile. Both checks passed after `bbed0cf8e`.

The [page walk](../../../../../tools/v3/engine-walk.mjs) separates the ordinary Shift sequence from two jumps without a dodge and includes a portrait stick variant. The original page trace recorded the first fall to 440.60 m and the full fitter round. Chrome disconnected on the repaired build during arrival. The repaired controller runs and lift checks above are independent of that browser attempt. A completed page walk and the comparison pictures are still outstanding.

## V07 · Roof watch

At (−186.5, 490.05, −127) heading west the original roof kit stopped the free player at x = −193.65. The solid tin hut was centred on (−195.5, 490, −127.8). A walk through the opening now crosses the scorched mat and reaches the far landing. The service room has a through door on the old boards, a west shutter and a south window. It shares the real tower floor. The outside stair still climbs from x = −187.02 at 480 m to x = −212.02 at 490 m in 59 treads. The lower hut and awning remain.

[The roof check](../../../../../tests/v3/engine-watch.test.ts) loads the film, the surviving roof kit, Last Roof and the new watch. It tests fresh local floors at y level 7 in columns (0,1), (0,2), (1,1) and (1,2). Each working position routes to and from the join. The production climber walks both directions through the two jambs and up and down the stair with no jump. A sight line from the room clears the sill and the guard to the top stair lamp. The path round the aerial needed one extra metre before the turn.

The phone and desktop shapes clear the workers and their stops. I checked all 24 hours in quarter-hour steps for workers sharing a name or leaving the watch empty. The live town crowd walked Kwai up from the lower shelf and Tin from the west post to the bench. The ordinary cut can begin at both drums, the workbench and the foot of the stair. The street's power falls to zero before the candles come on at the bench, tea table and spare sheave. Restoring the feed puts them out.

### The Whistle Post

Take the signed key from the bench, work the shutter on the scorched mat and count the raised tabs. The whistle has a visible reading. Facing the drum from the three brass footplates, step left for one, centre for two or right for three. A wrong stamp keeps the parcel and lets the player correct it. The first parcel takes gloves to the west post. The next trip carries an empty oil tin east. The trip lasts twelve seconds including the hoist and lowering. The pressure mark, direction and cargo follow the accepted order, even across a reload.

[The relay check](../../../../../tests/v3/engine-relay.test.ts) uses the saved city clock, stored order, real offers and parcel meshes. It covers leaving a menu, stale presses, a failed stamp, reloading at the midpoint, waiting away from the roof, a single payment per delivery, both directions and the copper clasp at the lower landing. The clasp stays on the hat after the roof unloads.

### The roof from the rock

The joint navigation file at `f561d3f6e` has a public walk up the outside of Last Roof. From the entrance at 400.2 m, head east across the rock, then south on the Wheel Makers passage at x = −182. At z = −130.5 turn west up the first of nine flights. Four of the return flights run just outside the tower's old walking bounds. Recording their actual slopes puts them back inside the route search while keeping every existing fitting on the landings.

The [exterior check](../../../../../tests/v3/engine-roof-link.test.ts) excludes the dungeon rooms. The player controller walked both ways from the rock to the watch with no jump or ride. The Governor's gate, both lift gates and the streaming box are unchanged. The two lift boarding checks still pass. The shared on-foot check reports 410 gates and stops joined.

These are controller, town, power, mesh and save checks. The rendered fixed views on desktop and touch, visual shift and blackout review, and play through a streaming boundary still need a browser pass.
