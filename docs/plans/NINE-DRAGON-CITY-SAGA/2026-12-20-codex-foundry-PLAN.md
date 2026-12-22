# Nine Dragon Foundry decisions

> **State:** in progress, 2026-12-21: The pinned handoff has 106 recorded choices and 41 runtime models. Seven district objects still need camera comparisons.

Use this log to choose the next replacement. The first test is the object in the street, at walking distance, in a phone layout as well as a close camera. A good portfolio render can still be the wrong object for a moving platform, a clue or a doorway.

[All plans](../README.md) · [Game](https://raynos.github.io/nine-dragon-clean-room/play/) · [Runtime selections](../../../tools/foundry/selection.json) · [Rendering goals](2026-12-19-astra-graphics-maxx-PLAN.md) · [Tokyo light and material studies](2026-12-20-codex-covered-road-realism-PLAN.md)

## Progress

| Row | Work | State | Evidence or next check |
| --- | --- | --- | --- |
| FA1 | Index the pinned handoff and record all 72 district decisions | Done | [District decisions](../../v2/astra/FOUNDRY-INDEX.md#levels-16-review) and [target inventory](../../v2/astra/FOUNDRY-TARGETS.csv) at `f6e52449` |
| FA2 | Integrate the 41 selected models across 40 briefs | Done | [Selections](../../../tools/foundry/selection.json) and [clearance tests](../../../tests/render/foundry.test.ts) |
| FA3 | Compare the delivery rack in the Square | Open | Recess the shelf near the courier. Check whether parcels look like quest drops. |
| FA4 | Fit the fish crate under the loading awning | Open | Keep search and delivery props distinguishable in West Market. |
| FA5 | Test the noodle stove against the cook’s reach | Open | Match worktop, pot and steam height on the food deck. |
| FA6 | Compare the weigh house tills | Open | Check whether an open cash drawer implies a reward. |
| FA7 | Test the refrigerated display in the ice room | Open | Check door swing and visibility through the glass. |
| FA8 | Fit a named shop door at Eighteen Steps | Open | Find a matching closed shop without an entrance trigger. |
| FA9 | Check the service arch in Dragon Vein | Open | Test headroom, the camera and the hook at one opening before repeating it. |

## What Dot built

A **target** is one brief, such as the lantern arch, a particular coat or a surface treatment. **Packs** collect the work. The artist can deliver a replacement for an existing brief without creating a new target. A **GLB** is a file. One object often has two, detailed for close inspection and lighter for a view from across the street. Some GLBs are swatches, revisions or a whole scene. A working example in the catalogue shows the artist's scene. Only the comparisons below show the result in the game.

| Git snapshot | Targets | Packs | Packs containing a portable GLB | Portable GLB entries | Estimated groups by name |
| --- | ---: | ---: | ---: | ---: | ---: |
| [0f69638](https://github.com/Raynos/nine-dragon-clean-room/tree/0f69638/art/nine-dragon-catalogue) | 1,535 | 294 | 220 | 1,774 | 933 |
| [f6e52449](https://github.com/Raynos/nine-dragon-clean-room/tree/f6e52449/art/nine-dragon-catalogue) | 1,535 | 380 | 306 | 1,956 | 1,024 |

Dot reported 117 model files plus 15 material previews **in one hour** at the earlier snapshot. The table counts entire deliveries from Git. The last column groups filenames in a pack after removing common distance and platform labels. The archive sometimes has several versions of a single idea. That estimate cannot tell us how many finished objects are ready for an in-game camera.

The [target inventory](../../v2/astra/FOUNDRY-TARGETS.csv) gives each brief its current source, pack availability and decision. At the second snapshot 1,080 briefs link to a kit containing a GLB, 17 to another portable delivery and 438 to source or other files. **Unreviewed** leaves a brief open for a future pass. The [live review counts](../../v2/astra/FOUNDRY-INDEX.md) distinguish actual choices from inventory.

## What to check when more art arrives

Start with the [72 district decisions](../../v2/astra/FOUNDRY-INDEX.md) or filter the [pack inventory](../../v2/astra/FOUNDRY-PACKS.csv) by name, tree or selection. The inventory covers every folder at the review pin. Decisions describe individual objects. A shared pack can contribute one good piece and contain a dozen that have never been tested in the game.

```sh
git fetch --no-tags origin art:refs/remotes/origin/art
python3 tools/foundry/review.py
python3 tools/foundry/review.py --counts --from-ref 0f69638 --ref f6e52449
python3 tools/foundry/review.py --check
```

The first command after the fetch compares the current art tip with the review pin. It prints target replacements, new portable versions, other folder edits and any missing or stale handoff details alongside the previous decision. The last command checks the reviewed snapshot, its pack hashes, selected runtime archives and all three generated reports. Run these in a checkout with the art history. No branch change, raw archive merge or execution of artist code is involved.

**20 December · [f6e52449](https://github.com/Raynos/nine-dragon-clean-room/tree/f6e524498c3597d5884dc56838356439a6eb2f50/art/nine-dragon-catalogue)** · 380 packs and 2,068 embedded GLB entries including historical material. The handoff pins 1,956 GLB entries in portable deliveries. A further 24 are inside source archives and 88 are outside that portable or source selection. Across the tree there are 2,035 unique GLBs by byte content. The thumbnail pass loaded 2,033 unchanged. A thumbnail proves the loader can display a file. It says little about a camera in motion or the fit to a character’s hand.

**For the artist** · Both tiers of `ultra-listening-rain-temple-doors-v2` need one metadata correction. Their root carries a text description in `extras.pivot`. The project’s Three r187 GLTFLoader treats this field on a parent as a numeric pivot and resets the first child’s offset. The geometry itself is finite. Renaming only the label in two disposable preview files restored valid bounds on both doors. Use a descriptive name such as `pivotDescription` for future exports and verify the hinges again. The art branch is unchanged.

**Earlier adaptations** · The [folding chessboard](../../../src/chapter/tea-layout.ts), [Ward phone](../../../tools/bake-ward-phone.mjs) and [night desk](../../../src/cityscape/night-desk.ts) have native interactions or measured parts. Preserve those when comparing incoming replacements. The current manifest counts only models delivered by the new compact prop loader.

## First pass · 20 December 2026

The review started at [art 1c7fd26a](https://github.com/Raynos/nine-dragon-clean-room/tree/1c7fd26ab93c79f03983858b1f515899b5c8cc96/art/nine-dragon-catalogue). The catalogue listed 1,535 design targets across 333 packs. There were 271 packs with embedded GLBs and 62 with other deliverables. An archive walk found 1,966 GLB entries, including 1,935 byte-distinct files. Those counts include different distance levels, material samples and pieces of larger kits. They cannot establish an upgrade rate.

The first six districts each have twelve signature targets. At this pin, 64 of those 72 point to a pack that contains at least one GLB. A hit only establishes that there is something to inspect. Shared props can also earn a place. Avoid judging a whole kit on one successful piece.

## West Market · wet market weighing scale

| Before | Selected mid model |
| --- | --- |
| ![Plain brass pan and a blank dial on the old counter](../../v2/astra/photos/foundry/scale-before.jpg) | ![Enamel case with individual feet, printed metric dial and brushed steel pan](../../v2/astra/photos/foundry/scale-after.jpg) |
| [Phone view before](../../v2/astra/photos/foundry/scale-phone-before.jpg) | [Phone view after](../../v2/astra/photos/foundry/scale-phone-after.jpg) |

**Use** the mid model from `ultra-west-market-weighing-scale-v2` at the six fish counters. You can read the unit, capacity, Chinese and English place name, and individual ticks. The light separates the steel rim from the chipped green body. Match the established oversized hardware at 1.84 times the source size and face the service aisle on both banks. Keep the old scale as the distant and failed-download silhouette.

**Adjust** the empty pan to zero. The source pointer read 2.2 kg. Rotate its own node 66° around local Z. Omit the nearly invisible 4.5% clear cover, preserve the printed face, and bake contact shading into the counter. The pointer is decorative. The separate quest scales still own the weighing game.

**Pass over** the near version for now. The mid model already resolves the tick marks in both views. The older `WM04_fishmonger_counter_scale` bundles a second counter and unmarked dial. Replacing the entire row would duplicate furniture, lose the legible face and mismatch the sloped stalls. Keep the existing striped awnings, bilingual boards and animated aquarium.

**Cost and checks** · 1,440,988 source bytes became 38,514 bytes including a 512 × 396 WebP sheet. A single instanced draw submits 3,667 triangles per scale. The model is requested only near a stall. The desktop WebGPU and phone-layout WebGL2 captures use the same fixed in-game cameras. Deliberately failing the request preserved the original counter. The captures are browser evidence. Physical phone memory and frame times need separate reporting.

## West Market · today's catch

| Before | Six stalls after delivery |
| --- | --- |
| ![Three identical fish on square blue blocks](../../v2/astra/photos/foundry/fish-before.jpg) | ![Bream on enamel dishes, an ice crock and chalk prices](../../v2/astra/photos/foundry/fish-after.jpg) |
| ![The old row from uphill](../../v2/astra/photos/foundry/fish-1-before.jpg) | ![A basket on the end and different orders on each counter](../../v2/astra/photos/foundry/fish-1-after.jpg) |
| [Counter on phone](../../v2/astra/photos/foundry/fish-before-phone.jpg) · [Approach on phone](../../v2/astra/photos/foundry/fish-1-before-phone.jpg) | [Counter on phone](../../v2/astra/photos/foundry/fish-after-phone.jpg) · [Approach on phone](../../v2/astra/photos/foundry/fish-1-after-phone.jpg) |

The upgrade is easier to see from halfway up the hill. A shopkeeper has left the empty scale at zero. The plates nest, ice catches the sun and a brass nail supports a board that someone could change tomorrow. The shutter darkens beneath the signs and close to the worktop. Those shadows are baked into the slats and counter. No extra lights run for them.

| Selected mid model | Download once | Decision |
| --- | ---: | --- |
| Silverfin bream on enamel | 24,251 B | The dark rim and flank stripes resolve from the aisle. Keep the live swimming fish in the tanks. |
| Silverfin crushed ice | 35,208 B | A change in height breaks the repeated trays. Use one per stall, at a different end for each bank. |
| Silverfin chalk prices | 21,061 B | Use on four shutters clear of the main sign. Keep the large bilingual trade names as the navigation layer. |
| North Market dried seafood | 68,310 B | The open weave changes the silhouette. Limit it to four baskets, away from the pans. At 8,030 triangles this is the first piece to revisit if a lighter version appears. |

Skip the matching near versions. The aisle loses the extra small detail and benefits more from different stock. All five models together transfer **187,344 bytes** in place of 2,399,888 source bytes. The near batch draws only sites within 9 m on phone or 14 m on desktop with a 1 m buffer on exit. A failed transfer keeps simple stock in every slot. Leaving the area restores the full distant batch and closes the textures. The browser checks include a deliberately blocked transfer. The [test](../../../tests/render/foundry.test.ts) also moves between groups and checks release.

## Through-Tower Station · a place to wait

| Before | After |
| --- | --- |
| ![Closed shutter and the edge of the repair shop](../../v2/astra/photos/foundry/platform-before.jpg) | ![Three molded seats and a lit drinks cabinet](../../v2/astra/photos/foundry/platform-after.jpg) |
| ![Walking towards the ticket windows](../../v2/astra/photos/foundry/platform-1-before.jpg) | ![The waiting bay stays off the painted route](../../v2/astra/photos/foundry/platform-1-after.jpg) |
| [Phone approach](../../v2/astra/photos/foundry/platform-1-before-phone.jpg) · [Front](../../v2/astra/photos/foundry/platform-before-phone.jpg) | [Phone approach](../../v2/astra/photos/foundry/platform-1-after-phone.jpg) · [Front](../../v2/astra/photos/foundry/platform-after-phone.jpg) · [Labels](../../v2/astra/photos/foundry/platform-2-after-phone.jpg) |

**Use** the mid Heron Soda Works cabinet and Tide Shell three-seat bench against the closed shutter between the shortcut and the clock shop. The original cabinet's twelve different bottles, coin controls, Chinese labels and side graphic survive at street distance. The amber seat ties the cool cabinet to the brass frames. The legs and cabinet cast soft contact shadows on this deck only. A cool pool extends from the light box onto the concourse.

**Change the placement.** The bench is catalogued for a carriage. The carriage has its own row, seated riders and moving doors. Keep those intact. The same seat mold in the transfer hall suggests a common transit operator. The machine and seats are scenery. The bench is a real landing. The drinks are not a new shop.

**Pass over** the near variants. A single transparent pane replaces the source glass so the [printed labels](../../v2/astra/photos/foundry/platform-2-after.jpg) remain visible. The first light gave the upper shelf a white hotspot. The final pool uses a lower intensity and slightly rougher glass. Keep the existing ticket windows, fare signs and pendulum display.

**Cost and checks** · The cabinet fell from 901,184 to 59,786 bytes and the bench from 514,508 to 68,078. The cabinet has 7,160 triangles, the seats 8,824. Both replace small silhouettes within 11 m on phones and 17 m on desktop. The [navigation check](../../../tests/ground/stack.test.ts) tests the entire passenger lane and all three turns off it in the shipping format. The cabinet blocks movement independently of the art request.

## Covered Road · breakfast service

| Before | After |
| --- | --- |
| [Steamer and bowl](../../v2/astra/photos/foundry/counter-before.jpg) · [Phone](../../v2/astra/photos/foundry/counter-before-phone.jpg) | [Bamboo and broth](../../v2/astra/photos/foundry/counter-after.jpg) · [Phone](../../v2/astra/photos/foundry/counter-after-phone.jpg) |
| [Tea counter](../../v2/astra/photos/foundry/counter-1-before.jpg) · [Phone](../../v2/astra/photos/foundry/counter-1-before-phone.jpg) | [Customer tray](../../v2/astra/photos/foundry/counter-1-after.jpg) · [Phone](../../v2/astra/photos/foundry/counter-1-after-phone.jpg) |
| [Service window](../../v2/astra/photos/foundry/counter-2-before.jpg) · [Phone](../../v2/astra/photos/foundry/counter-2-before-phone.jpg) | [Lunch rush](../../v2/astra/photos/foundry/counter-2-after.jpg) · [Phone](../../v2/astra/photos/foundry/counter-2-after-phone.jpg) |

**Use** the Willow steamer lid and buns, Watergate bowl and three hanging chili bunches at the noodle counter. The previous empty blue-striped bowl looked unfinished from the street. The lower bamboo tiers now take their diameter and bands from the open basket above. At the tea house, use a pair of Mist Leaf tins and the Black Lotus tray. The maker's label, open handle and two filled cups read at player height.

**Keep** both operators’ working sets. Their grips, ladle, streams and cups are timed together. A second set on the customer's side gives the finished order a place to wait. Drop the large yellow box that competed with the tins, seal the other three jars and put the steamer over the existing plume. The first experiment left isolated dark marks under the caddies and tray on failed downloads. All five pieces now have simple local shapes too.

**Cost and checks** · The five original compact conversions took 242,444 bytes. After comparing full and reduced triangle counts from the same cameras, the final five total 125,204 bytes. The street requests the three food models and two tea models separately. A new phone game requested none of these during its title or on entering the opening scene. Once in control, walks within 11.7 m of a counter start fetching its contents. The detailed models take over at 6.7 m on a phone and 10 m on a desktop. The elevated chilies get one extra metre. Recheck with all `.ndp` requests blocked as well as with the camera on the seller.

## Eighteen Steps · follow the trolley downhill

| Before | After |
| --- | --- |
| [Fei’s work space](../../v2/astra/photos/foundry/steps-before.jpg) · [Phone](../../v2/astra/photos/foundry/steps-before-phone.jpg) | [Stool beneath the drawers](../../v2/astra/photos/foundry/steps-after.jpg) · [Phone](../../v2/astra/photos/foundry/steps-after-phone.jpg) |
| [Upper landing](../../v2/astra/photos/foundry/steps-1-before.jpg) · [Phone](../../v2/astra/photos/foundry/steps-1-before-phone.jpg) | [Roadside shrine](../../v2/astra/photos/foundry/steps-1-after.jpg) · [Phone](../../v2/astra/photos/foundry/steps-1-after-phone.jpg) |
| [Barber’s neighbour](../../v2/astra/photos/foundry/steps-2-before.jpg) · [Phone](../../v2/astra/photos/foundry/steps-2-before-phone.jpg) | [Suspended flowers](../../v2/astra/photos/foundry/steps-2-after.jpg) · [Phone](../../v2/astra/photos/foundry/steps-2-after-phone.jpg) |
| [Waterworks](../../v2/astra/photos/foundry/steps-3-before.jpg) · [Phone](../../v2/astra/photos/foundry/steps-3-before-phone.jpg) | [Drain](../../v2/astra/photos/foundry/steps-3-after.jpg) · [Phone](../../v2/astra/photos/foundry/steps-3-after-phone.jpg) |
| [South column](../../v2/astra/photos/foundry/steps-4-before.jpg) · [Phone](../../v2/astra/photos/foundry/steps-4-before-phone.jpg) | [Bronze outlet](../../v2/astra/photos/foundry/steps-4-after.jpg) · [Phone](../../v2/astra/photos/foundry/steps-4-after-phone.jpg) |

**Use** the mid cobbler stool, step-side altar, hanging flowers and corner outlet. The apron faces the player without blocking Fei's turn. The shrine stands on a level slab beneath the warning notice. The first pass put the stool's shadow below the wet paving. Its feet now meet the 30 mm overlay. Four hooks take their height from the grade at each lintel. Lower sill plants now grow from the soil.

**Keep** the existing trolley, lever, fire buckets, key bowl, barber pole and angled rail runs. The altar is a landmark with no interaction prompt. A dry bronze outlet on its own looked ornamental. The final version leaks into a flush grate with a falling highlight and an expanding ring. A cap, arc and drain remain visible if the detailed outlet cannot load. The matched long channel sections in the art pack need separate transforms before they can follow the grade here.

**Cost and checks** · Four local props total 127,469 bytes after baking, from 1,363,636 source bytes. Near detail reaches 8 m on phones, 13 m on desktop and 2 m farther for the shrine. [Clearance tests](../../../tests/render/landings.test.ts) unpack the shipping meshes and check drawer clearance, flat ground, the tower post and the trajectory to the grate.

## Taiping Ward · the green pharmacy blade

| Before | After |
| --- | --- |
| [Repeated treatment bay](../../v2/astra/photos/foundry/pharmacy-before.jpg) · [Phone](../../v2/astra/photos/foundry/pharmacy-before-phone.jpg) | [Dispensary](../../v2/astra/photos/foundry/pharmacy-after.jpg) · [Phone](../../v2/astra/photos/foundry/pharmacy-after-phone.jpg) |
| [Chair](../../v2/astra/photos/foundry/pharmacy-1-before.jpg) · [Phone](../../v2/astra/photos/foundry/pharmacy-1-before-phone.jpg) | [Waiting bench and trolley](../../v2/astra/photos/foundry/pharmacy-1-after.jpg) · [Phone](../../v2/astra/photos/foundry/pharmacy-1-after-phone.jpg) |
| [Old shelf](../../v2/astra/photos/foundry/pharmacy-2-before.jpg) · [Phone](../../v2/astra/photos/foundry/pharmacy-2-before-phone.jpg) | [Prescription cartons](../../v2/astra/photos/foundry/pharmacy-2-after.jpg) · [Phone](../../v2/astra/photos/foundry/pharmacy-2-after-phone.jpg) |

**Use** the patient queue bench, enamel trolley and paired medicine shelves in the fifth bay. A neon pharmacy sign used to lead to another empty dental chair. It now leads to a waiting area with laminated seats, sealed supplies, a tray and folded towels. The task lamp lights the right-hand side. Its power follows the blackout and the moving blind.

**Keep** the occupied dental examination, the two fitted worktops and the active medicine cabinet in surgery. These three props stay behind the shop window. All four wheels stand on the raised shop floor. The window stays closed to traffic. [Blackout](../../v2/astra/photos/foundry/pharmacy-blind.jpg) and [missing art](../../v2/astra/photos/foundry/pharmacy-fallback.jpg) were both forced in phone layout. The blind closed and reopened. The registered lamp power went from 1.98 to zero and back to 1.98 in both tests.

**Cost and checks** · Three downloads total 110,172 bytes. In the trolley trial, [allowing simplification across hard edges](../../../tools/foundry/reduce.mjs) on ten materials brought 9,866 triangles down to 4,206. Printed material 6 stays strict. Compare the bottle label, drawer faces and wheel spokes if the artist changes the materials or their order. The [clearance test](../../../tests/render/foundry.test.ts) checks the assembled models against each other and the curtain.

## Dragon Gate Square · the bell keeper’s offerings

On the way to the clock shop, look for the jade dragon above a bench. Its plinth sits on a short stone ledge between two pipes. Follow the matching bench ends to Lift Hall. The gardener there keeps a fruiting kumquat and a flowering camellia in different glazes. Upstairs, a bronze bowl sits on the red runner. Three narrow wisps rise from the glowing incense. The chest has recessed doors and worn pulls. The player can still ring the original bell.

| Earlier | In game |
| --- | --- |
| ![The flat wall and an angular planter at the tea bench](../../v2/astra/photos/foundry/court-before.jpg) | ![Tide Listener relief and the flowering jar at Clock Yard](../../v2/astra/photos/foundry/court-after.jpg) |
| ![Bench legs and a faceted shrub in Lift Hall](../../v2/astra/photos/foundry/court-1-before.jpg) | ![Twin Carp castings and the egret jar with fruit](../../v2/astra/photos/foundry/court-1-after.jpg) |
| ![The previous bowl on a plain rectangular altar](../../v2/astra/photos/foundry/court-2-before.jpg) | ![Twin River censer, offering chest and incense smoke](../../v2/astra/photos/foundry/court-2-after.jpg) |
| Phone [Clock Yard](../../v2/astra/photos/foundry/court-before-phone.jpg) · [Lift Hall](../../v2/astra/photos/foundry/court-1-before-phone.jpg) · [offering](../../v2/astra/photos/foundry/court-2-before-phone.jpg) | Phone [Clock Yard](../../v2/astra/photos/foundry/court-after-phone.jpg) · [Lift Hall](../../v2/astra/photos/foundry/court-1-after-phone.jpg) · [offering](../../v2/astra/photos/foundry/court-2-after-phone.jpg) |

Four briefs produce five close models. The jars share a source and have separate roots. They load independently, with the orientation of each painting set for its wall. We dimmed the white glaze after the first noon comparison and restored contact below the small feet. The bench anchor is 456 mm high. With the paving and scale adjustment its seat is within 2 mm of the original collision. The dragon stays away from the shrine entrance, couplets, crossing and hanging prayers. The smaller rooftop benches keep their original outline.

The five compressed files total 325,229 bytes. Each streams on approach with a local silhouette in reserve. In the fixed landscape WebGL2 phone views, Clock Yard drew 215 calls and 823k triangles, Lift Hall 143 and 312k, and the offering 127 and 335k. These counts describe individual views. See [placement](../../../src/cityscape/court-furniture.ts) and [checks](../../../tests/render/foundry.test.ts).

## Covered Road · the shop in a shower

| Earlier | In play |
| --- | --- |
| ![Blank wall at the end of the shop](../../v2/astra/photos/foundry/runoff-before.jpg) | ![Zinc hood over the service wall and tin gutter on the last stripe](../../v2/astra/photos/foundry/runoff-after.jpg) |
| ![Front of the awning beside the lantern](../../v2/astra/photos/foundry/runoff-1-before.jpg) | ![Strainer and brass collar above the paving joint](../../v2/astra/photos/foundry/runoff-1-after.jpg) |
| ![The row of slabs leaving the shop](../../v2/astra/photos/foundry/runoff-2-before.jpg) | ![The pool and damp seam lead to a recessed drain](../../v2/astra/photos/foundry/runoff-2-after.jpg) |
| ![Earlier low reverse view](../../v2/astra/photos/foundry/runoff-3-before.jpg) | ![A ripple breaks reflected light beside the cat](../../v2/astra/photos/foundry/runoff-3-after.jpg) |
| Phone [wall](../../v2/astra/photos/foundry/runoff-before-phone.jpg) · [lip](../../v2/astra/photos/foundry/runoff-1-before-phone.jpg) · [slabs](../../v2/astra/photos/foundry/runoff-2-before-phone.jpg) · [low](../../v2/astra/photos/foundry/runoff-3-before-phone.jpg) | Phone [wall](../../v2/astra/photos/foundry/runoff-after-phone.jpg) · [lip](../../v2/astra/photos/foundry/runoff-1-after-phone.jpg) · [slabs](../../v2/astra/photos/foundry/runoff-2-after-phone.jpg) · [low](../../v2/astra/photos/foundry/runoff-3-after-phone.jpg) |

Three mid-distance models take 64,427 bytes on approach. The gutter comes from Throat’s Foot. Its strainer is 54 cm right of centre, exactly over the nozzle. Preserve that when updating the mesh. The alternative rooftop scupper’s tall back would run through the awning. The long Silver Rill grate looks like a step here. The small street drain sits 21 mm proud with a dark bed. The thin first attempt left paving visible between its slats. Lowering the cowl’s albedo lets the restaurant sign and lantern stay bright. The stove keeps its own hot hood inside.

The [shower study](2026-12-20-codex-covered-road-realism-PLAN.md#the-noodle-shop-in-a-shower) compares wet and dry cameras. In the four phone views above the replacement added two or three draws. The widest separate view down the street reached 237 draws and 1,004,079 triangles, just over the phone triangle target. The subsequent [visibility check](../../v2/astra/PHONE-STARTUP.md#covered-road-after-the-first-step) brought a new capture at that camera to 833,186 with the same pixels. The cameras share a save, weather, position and lens. Cat and resident timing varies.

## Covered Road · the repair shelf

| Earlier | In play |
| --- | --- |
| ![Fuse panel near the entrance](../../v2/astra/photos/foundry/swallow-before.jpg) | ![An oscillating fan, tools and a ticket book by the side aisle](../../v2/astra/photos/foundry/swallow-after.jpg) |
| ![The view across from the noodle shop](../../v2/astra/photos/foundry/swallow-1-before.jpg) | ![The new shelf leaves the repair bench clear](../../v2/astra/photos/foundry/swallow-1-after.jpg) |
| Phone [tools](../../v2/astra/photos/foundry/swallow-before-phone.jpg) · [street](../../v2/astra/photos/foundry/swallow-1-before-phone.jpg) · [low](../../v2/astra/photos/foundry/swallow-2-before-phone.jpg) | Phone [tools](../../v2/astra/photos/foundry/swallow-after-phone.jpg) · [street](../../v2/astra/photos/foundry/swallow-1-after-phone.jpg) · [low](../../v2/astra/photos/foundry/swallow-2-after-phone.jpg) · [failed downloads](../../v2/astra/photos/foundry/swallow-fallback.jpg) |

The Jade Swallow is the first moving model through this loader. Preserve the `Swallow_Slow_Sweep` take, pedestal, neck pivot and blade axle. The workshop fan has attractive orange blades but lacks both tracks. The taller rooftop model reaches into the tools. The ticket book marks the pickup side of the business, away from the circuit board in the operator’s hands. We tried the pegboard below the coiled leads and lost the spanners behind the drawers. The final position takes the place of a duplicate panel above the fan. The opposite fuse box remains.

The three files total 115,162 bytes. The close phone view went from 51 to 57 draws, 96,279 to 110,715 triangles. Blocking downloads kept the simpler blades, tickets, tools and solid shelf in place. The [animation](../../../src/cityscape/prop-motion.ts) shares one set of buffers and an atlas for all three parts. The [rig checks](../../../tests/render/foundry.test.ts) cover the 9.6 second loop, ±21° sweep, independent blade travel, axle alignment, source ranges and clear aisle.

For another articulated delivery, pin a named `loop` in the selection and use one site per moving model. This path accepts rigid parts with evenly spaced quaternion keys, translation-only bind poses at pivots, a fixed base and contiguous joint ranges. The offline baker rejects unsupported animation. Continue to use the character pipeline for skinned actors.

## Dragon Vein · the middle furnace

| Before | After |
| --- | --- |
| ![Identical louvres along the passage](../../v2/astra/photos/foundry/kiln-before.jpg) | ![Forced draught and two inspection lamps](../../v2/astra/photos/foundry/kiln-after.jpg) |
| ![Copper lines above the door](../../v2/astra/photos/foundry/kiln-1-before.jpg) | ![A bracket supports the short marked coupling](../../v2/astra/photos/foundry/kiln-1-after.jpg) |
| [Passage](../../v2/astra/photos/foundry/kiln-2-before.jpg) · [Phone](../../v2/astra/photos/foundry/kiln-before-phone.jpg) | [Passage](../../v2/astra/photos/foundry/kiln-2-after.jpg) · [Phone](../../v2/astra/photos/foundry/kiln-after-phone.jpg) · [Downloads blocked](../../v2/astra/photos/foundry/kiln-fallback.jpg) |

**Use** three pieces at one working bay. The condensate line needs a shelf at the level of the two feet, with its elbows behind the brass guards. The two inspection heads keep their original `Inspection_Aim` tracks. The upper light casts a warm pool on the post. Keep the lamp pair together here. Their cable and base plates barely clear the centre rail.

The export for the industrial fan has a distinct impeller material in the same mesh as the housing. The bake gives that material one turn every 1.84 seconds on the measured shaft. It leaves the wire guard still. The off-centre blade tips stay inside the rim through the turn. Future versions should export the impeller as a child on that axis. The [geometry test](../../../tests/render/foundry.test.ts) checks both hinges, rotation, blade radius and clear passage for every sample.

**Keep** the live Pipe Gate needle. Neither the three blank gauges from Pump Cathedral nor the three valve wheels from Three Crowns can take its place. The [bleed at the rim](2026-12-20-codex-covered-road-realism-PLAN.md#dragon-vein--the-pressure-line) follows the pressure the player actually changed.

The three downloads total 152,893 bytes, requested only near this bay. In a matched landscape WebGL2 pass, looking up from the end of the return shelf cost 937,124 triangles in 186 calls before and 956,605 in 192 after. Turning on the spot toward the fan cost 593,441 in 147 before and 612,722 in 153 after. The earlier approach had fewer surrounding buildings in memory and undercounted this corner. Check it again after changing visibility or adding a second bank.

## Covered Road · what’s on tonight

| Before | After |
| --- | --- |
| ![Two blank bills under the lease](../../v2/astra/photos/foundry/print-before.jpg) | ![Mending, Terrace Music and Black Lotus](../../v2/astra/photos/foundry/print-after.jpg) |
| ![Red tabs on a teal shutter](../../v2/astra/photos/foundry/print-1-before.jpg) | ![Spring tea, lanterns and the morning market](../../v2/astra/photos/foundry/print-1-after.jpg) |
| ![The old slips on the mail wall](../../v2/astra/photos/foundry/print-2-before.jpg) | ![Community notices and the Nine Dragon Morning](../../v2/astra/photos/foundry/print-2-after.jpg) |
| [Street](../../v2/astra/photos/foundry/print-3-before.jpg) · [Phone](../../v2/astra/photos/foundry/print-before-phone.jpg) | [Street](../../v2/astra/photos/foundry/print-3-after.jpg) · [Phone](../../v2/astra/photos/foundry/print-after-phone.jpg) · [Mail wall](../../v2/astra/photos/foundry/print-2-after-phone.jpg) |

**Use** eight individual sheets from Wall Stories. The first three go with the tailor and the roof above. The other shutter advertises food and markets. The newspaper goes beside the residents’ board. In the first test the missing-person sign obscured it, and the simple paper showed through the curl. The [revised positions](https://github.com/Raynos/nine-dragon-clean-room/blob/dead-drop/src/look/street-notices.ts) keep all eight clear of the signs and their own backings.

Each file keeps its printed artwork, tacks and uneven surface. Six get a rolled lower corner with the ink following the arc. The masks clip less than 0.3% of each source print. We keep those edge nicks as dark ink on opaque stock. Check the lettering at shoulder height before accepting another finish. Tiny type should stay out of the quest instructions.

**Keep** the purchase menu and property clues in the game. The price list and dated claim ticket from the same pack could promise interactions the wall cannot provide. The separate six-flyer sheet has a much larger cutout mask, with scheduled events and services. It needs a matching venue.

Together the eight files cost 115,665 bytes. Each close sheet uses 180 triangles. Requests start within 7.5 m in the phone layout and 10.4 m on desktop, after the opening. At a distance the original street draw supplies the coloured backing and header. The [clearance test](../../../tests/render/foundry.test.ts) uses the decoded vertices, scale and measured depth of each curl.

## Updating an accepted prop

1. Fetch `origin/art` and record its full commit. Compare the new asset, its variants, its placement contract and our previous reason for keeping or declining it.
2. In [selection.json](../../../tools/foundry/selection.json) pin the exact target, member path and SHA-256 of the embedded GLB. The [baker](../../../tools/foundry/bake.py) reads that member without executing pack code. It bakes the active node transforms, smooth normals, paint, roughness, metal response and lettering. The runtime uses the original surface normals and a shared material per prop. It omits tangent-space normal maps.
3. Install the locked Node dependencies with `pnpm install --frozen-lockfile`. The optional `retain` setting runs [meshoptimizer](../../../tools/foundry/reduce.mjs) offline. Its value is a target fraction within material and shape error limits. Inspect the outcome next to the full version. Run the documented bake command, then repeat with `--check`. Update the [decision list](../../../tools/foundry/decisions.json) and regenerate with `python3 tools/foundry/review.py --write`. Advance its review pin only after addressing differences from the previous comparison. Keep the source pin and the resulting small binary together. Pages needs neither Python nor an art checkout. Never add raw source archives to the game build.
4. Revisit the same camera and normal approach path. Check both backends, failure fallback, repeated entry, collision clearance, and whether a clue or interaction is obscured. Record the cost and the rejected alternative here.
