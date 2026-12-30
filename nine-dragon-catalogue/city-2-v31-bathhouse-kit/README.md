# Bathhouse interior retrofit — cedar, copper and wet stone

Six genuinely distinct native model designs, replacing five large fixtures in each of ten authored bathhouse room cards. This is a whole-room kit rather than polishing one tiny interaction prop. The scenes are based on actual source card placements, and the renderer uses the original game-supplied CC0 KTX2 surface scans. All fixtures retain native Look IDs, dimensions, origins, use, size and seat/interaction coordinates, with no world layout/collision changes.

| Model | Actual card placements | What changed |
|---|---:|---|
| Oblong stave bath | 10 | 44 fitted timber staves, round overhanging wood rim and beveled copper hoop profiles with rivets; original water height |
| Hot-water coopered vat | 10 | 34 tapered staves, dark inner cavity, thick rounded lip, copper bands, water and broad scoop handle |
| Glazed masonry trough | 10 | Beveled stacked legs, recessed basin, integrated drain and low brass tap, contrasting glaze apron and wash bowl |
| Wet stone waiting bench | 6 | Beveled pedestal legs, cut-stone stepped back, continuous seating slab and scored joints |
| Slatted timber waiting bench | 4 | Five separate rounded seat slats on curved metal frames, mounting hardware and timber back |
| Trestle clothes/towel rail | 10 | Capped trestle feet and hangers, shaped cotton panels with contrasting hems, supported slatted storage platform |

These are six recipe designs, **50 exact fixture placements**, not 50 unique models or standalone GLBs. `bathhouse-cedar.patch` adds native source `src/zone/rooms/bath-kit.ts` and only changes the bathhouse room-kit placement conversion when `?bathArt=cedar` is explicitly requested. It is opt-in and not live integrated. The remaining furniture, room shell, people, lamps and interactive rules are unchanged.

## Actual existing rooms

| District / card ID | Room center x, y, z (m) |
|---|---|
| Cloud Gardens / cloud-in-the-bath | 230.320, 417.210, -119.520 |
| The Well / second-bucket | 12.430, 214.310, 91.770 |
| Dyers Hall / blue-to-the-elbow | -11.000, 214.300, 92.970 |
| Goodnight Bridge West / rope-hands | -134.630, 341.050, -55.720 |
| Station Road / in-and-out | 178.486, 253.420, -33.940 |
| Four Towers / until-the-bell | 137.910, 333.400, -175.700 |
| Stair to Red Door / paint-comes-off | 153.008, 195.300, -20.101 |
| Foundry / soot-off | -68.579, 68.330, 167.599 |
| Sparrow Town / red-water | 195.806, 106.300, 195.040 |
| Black Streets / warm-pipe | -58.011, 21.300, 81.945 |

Stable six model IDs are in `designs.json`. Exact local/world positions, rotations, dimensions and triangle counts are in `catalogue.json`; the underlying kit is `src/zone/rooms/nine.ts`, and room cards originate in each of these districts' `indoors.ts`. `receipt.json` contains explicit geometry hashes and box fits; `integration-receipt.json` records the actual patch's opt-in test through the native room-card construction path.

## Validation and limitations

- Pinned source `049726043ac62e634b1e81867733ae8253763554`. All ten actual room definition files and fourteen shared art/room sources/configs matched bytes at main `04354e3fa60338ec7eea738f8dc48cedbb977d62`. Patch applied cleanly to a scratch overlay; shared checkout untouched.
- Collision solids, original action and seat data, lives, lamps, front, door, dimensions and placements were identical for stock and candidate. No changes to source `faults()` on all ten room cards; currently zero faults. Each new geometry envelope lies inside its native declared width/depth/height within 2 mm. All position arrays finite, index ranges valid, changed-piece geometry hashes differ and non-target pieces match.
- Across 50 placements, affected fixture triangle totals increase from **43,348 to 244,080**; an individual furnished room's total fixture geometry is about 26.2k–27.4k instead of 6.4k–7.0k. This is a visible room-level geometry budget, not a measured framerate. No distant scenery, collision, world persistence or interaction code is altered. Do not promote until inspected on a real game host, including phone and the native cutaway camera.
- Matched renders show all actual source furniture positions, native wall/floor geometry and unchanged surrounding furniture, with front/near-side wall, its mirror and ceiling removed for visibility. **CPU cutaway model renders, not game captures.** Same camera, exposure, stock-room lamps and studio lighting in each pair (Cycles CPU, 960 × 704, 88 samples max, adaptive .03; no denoiser available). Native CC0 scan colour/height/roughness KTX2s are locally transcoded through the Three.js Basis decoder to 512px review textures; actual renderer's wet lighting, height blend, edge wear and shadows are approximated in Blender. No added concept art or generated filler.

## Reproduce

Use pinned source, Node 24, Three .187, Blender and Python Pillow. The check scripts use source-native Shape and the original room imports. They do not clone or edit the shared checkout.

```sh
export CITY2_THREE_DIR=/absolute/path/to/node_modules/three
export game=/absolute/path/to/pinned-game
export pack=/absolute/path/to/this-directory
export PREVIEW_DIR=/absolute/path/to/scratch-preview
mkdir -p "$PREVIEW_DIR"
node --experimental-transform-types "$pack/check.mjs" "$game" "$pack"
node "$pack/decode.mjs" "$PREVIEW_DIR/scans" "$game"
blender -b -t 5 --python "$pack/preview.py" -- "$PREVIEW_DIR"
git -C "$game" apply --check "$pack/bathhouse-cedar.patch"
```

Integration QA uses a disposable overlay with only `src/zone/rooms/kinds.ts` copied from the pinned checkout and native patch applied there. Run `integration.mjs` in fresh Node processes with stock (no overlay), overlay unset flag, overlay invalid flag and overlay cedar flag, then `verify-integration.py`. The URL flag is read on card construction; navigate/reload the game to change it.

Actual patch integration verification:
```sh
mkdir -p "$PREVIEW_DIR/overlay/src/zone/rooms"
cp "$game/src/zone/rooms/kinds.ts" "$PREVIEW_DIR/overlay/src/zone/rooms/"
(cd "$PREVIEW_DIR/overlay" && patch -p1 < "$pack/bathhouse-cedar.patch")
env -u BATH_OVERLAY_DIR node --experimental-transform-types "$pack/integration.mjs" "$game" "$pack" '' "$PREVIEW_DIR/stock-integration.json"
export BATH_OVERLAY_DIR="$PREVIEW_DIR/overlay"
node --experimental-transform-types "$pack/integration.mjs" "$game" "$pack" '' "$PREVIEW_DIR/default-integration.json"
node --experimental-transform-types "$pack/integration.mjs" "$game" "$pack" '?bathArt=invalid' "$PREVIEW_DIR/invalid-integration.json"
node --experimental-transform-types "$pack/integration.mjs" "$game" "$pack" '?bathArt=cedar' "$PREVIEW_DIR/cedar-integration.json"
python "$pack/verify-integration.py" "$PREVIEW_DIR" "$pack"
```
