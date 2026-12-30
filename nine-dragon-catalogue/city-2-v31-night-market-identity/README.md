# City 2 V3.1 · Night Market packed-far façade identity pilot

**A render-attribute fix, not a new building/model.** Existing Night Market-facing 68.3 m slab, source **group 1963 / persistent piece id 18786 / packed source-array index 18603 / native row 256491**. Current main `6918843a7f12cf77fc128d400de2a045e9885719` and original public release 878defec (SHA256 `7f242b7d2de694a7d050b0f17508550f157fd139ab58f7d04a52bd52048a978c`), worker archive blob `df3b6a8fbfb0a56bdd1ccdddf0155b511fb3aa98` row **6080**.

![Matched source-native face proxy, not gameplay](01-night-market-far-identity.jpg)

## What now works in native code

The CityFronts worker's complete box has seed 123. Native cell partition cuts the box across Y=192: lower centre y=186.5 becomes seed 211, upper centre y=220.65 becomes seed 82. Both visible walls from v3/market (eye 5.6,228.6,87.4; 50° vertical FOV), around 173–200 m away, are **packed far**; the prior 327 worker-fitted relief pieces cannot solve that view.

This pilot adds a standalone render identity map to `Cells`. The metadata gate requires exactly one full native original source (piece index, group, paint, dimensions and non-rotated uncut geometry) and exactly both documented cell fragments. Failure returns an empty map. The map holds the immutable complete façade span and exact archive seed, not rehashed rounded coordinates. Only the four vertical faces of each matched fragment use it in `joinMesh`; roof/underside paint, underlying solids, collision/masks/room metadata and all existing position/normal/index bytes are unchanged. Since this box is split **only vertically**, its bay endpoints remain whole integer coordinates (4 or 7 full-side bays). No fractional horizontal phase is rounded or silently taken as solved. The patch defaults OFF and is gated with `?marketFacadeIdentity=1`; it is a local experiment for integrator review, not enabled in game or on main.

| Native current-source check (no GPU) | Result |
|---|---:|
| Source-box containing cells, after stock undress, hollows and 289 cuts | 327 |
| OFF native vs stock byte-identical mesh checks, desktop + phone | **654 / 654** |
| All native collision lists unchanged (stock/OFF/ON) | **327 / 327** |
| ON desktop and phone mesh geometry unchanged | all 654 checks |
| ON cells changed in either tier | **2** |
| Owner seed bytes changed per tier | **32** |
| Other desktop paint bytes unchanged | **6,529,792** |
| Source desktop far mesh triangles in this base box test | 1,088,304, unchanged |
| Worker-native bays / holes | 494 / 422 |
| Checked non-walk worker dice addresses with phase discrepancies | **0 / 489** |
| Old fragment seed changes kind at canonical source address | 369 / 489 |
| Existing elevated aperture exact source-dice dimensions after canonical seed | **358 / 417** |
| Worker overrides, partially clipped/otherwise distinct elevated apertures | 59 |
| Added render geometry / changed layout / new model designs | **0** |

Tests also verify fail-closed altered source box/paint/id/span, room-masked row removal, duplicate originals, default no URL flag, exact source hashes of the transitive native imports and current packed payload. The native FarView current `again(id, true)` dirty replacement holds the previous mesh until a replacement is made, keeps its slot hidden during the near handoff, and demolition removes it immediately. The patch does not change that current runtime routing; matched native fake-renderer lifecycle test included. Native source land and later roofs, actual live district masks, story state and renderer effects are not part of the 327 boxed-cell proof, so these measurements are not citywide live render costs. No claimed frame-time improvement.

## Four exact worker masks are the next material-authoring substrate

`worker_masks/*.png` are four existing face-local analytical RGBA maps, 64 px/m. Channels encode independent **wide, barred, shutters, balcony** opening footprints (alpha = balcony class, NOT ordinary transparency). `worker-mask-manifest.json.gz` records the native exact hole extents, canonical bay/seed/dice, current behind state and balcony rail type, and per-face dimensions. Source native `CityFronts.in` + `Passages` with all 289 cuts and 334 approaches returned the same 494 bays; there are **138 wide, 83 barred, 35 shutter and 161 balcony footprints**, 417 unique elevated original openings; 5 walk/other are deliberately held. Masks have disjoint pixel occupancy, quantized at half-texel sample centers. This is a four-treatment input, not four new model designs, baked occupancy/emissive, or an implemented material replacement. This can be extended to a compact canonical far shader mask without inventing visible apartments or overriding near authored state. The source photo's third panel visualizes worker aperture-state data on the packed plane, not mounted near detail.

## Integration gate

- Re-pin this patch against actual next current build and release. The file-based native proof is pinned to the main above; art branch only. Runtime opening/covers, blackout, story states, camera residency, current shadow/reflection/exposure/settling and live shader tests are required before use.
- Test matched actual v3/market **packed far** on/off, then a hands-off approach to worker. Record route/aboard and update counts, actual camera/lens/buffer dimensions and same-build lighting, shadow and reflection state. Do not clear GPU effects to force a nicer comparison. Current host GPU unavailable. The fresh picture is a CPU proxy using the actual vertex planes and source `thrown`, not a screenshot or exact WGSL paint. Native worker overrides differ from arithmetic far shader despite canonical dice; no full identity of near aperture/occupancy/color claimed.
- General horizontal-fragment pilot needs separate continuous vertex phase (or provable representable integer phases), original archived owner identity plus exact current source gate; do not overload physical `BoxCol.was`. Do not globally enable relief meshes across 186,708 views to address this bounded fix.

## Reproduce

Use pinned checkout containing current code and Git objects, Node 24, Three 0.187. `hooks.mjs` applies the packaged `cells-pilot.ts` only in the test module loader; `?stock` uses exact upstream unmodified file. No shared source checkout edits. Obtain release asset from source pages/city/now.json, verify sha above, and use 334 approach sill coordinates from previously published `city-2-v31-housing-1963/sills.json` (art `ee678d2`). No internet assets needed for photo. 

```sh
git -C /path/to/main apply --check /path/to/package/night-market-identity.patch
CITY2_THREE_DIR=/path/to/three node --experimental-transform-types validate.mjs \
  /path/to/main /path/to/878defec-city.gz /path/to/sills.json /path/to/package
python render-proxy.py /path/to/package
```

`receipt.json`, `source-hashes.json` and `proof.json.gz` are re-runnable native proof. `night-market-identity.patch` is the opt-in handoff; it has not been merged or pushed to gameplay main, and the photos are offline proxy-model diagnostics. The 02 actual-frame inset shows the isolated model at actual camera framing; no fake surroundings.
