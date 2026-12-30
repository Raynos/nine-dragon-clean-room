# H19 opposite-bank / current pavement rebase preflight (CPU only)

**Pinned source:** a18eb080dd12e9f20c35d474931601001882d350. H18 remains frozen at deeb975c680333613f30cfe6c0f2aa09d0b401b5. The H18 images and 110 actual source WebGPU captures remain valid for that earlier source; they are not proof of the new current backdrop. No browser/GPU run or gameplay integration was performed for this H19 draft. No changes to main, H18 package, upstream lighting, or art branch.

## What changed upstream

- `src/look/light/harbour.ts` current blob 57d08a9a…: exported `waterfront(phone)` (same generator as old private `blocks(phone)`), permits an explicit `lots` parameter on `oppositeBank`; original `downstairs` reads a new pavement texture to produce shadows and warm/cold ground spill; revised street, asphalt, hash, post, traffic and inland blends. Current source also guards far land to radius <2610m. These are upstream original ground-light changes, NOT our material upgrades.
- `src/look/light/kowloon/pavement.ts` new: original `pavement(lots,phone,coast)` bakes a 2,816m square RGBA field (R sky obstruction, G first-wall height, B amber spill, A cool spill), linear filtered on native source.
- `pages/city/day.ts`: constructs `const lots=waterfront(phone)` once, creates original pavement from those exact lots, uses same array to render oppositeBank; passes same pavement into HarbourLight.behind and disposes on day teardown.
- `pages/city/harbour-light.ts`: optional pavement propagated into `harbour(...,{rain,glow,pavement})` when terrain exists. Time/light tint interpolation unchanged. Other changed light module workwear.ts is not imported in the opposite-bank subset.
- 17 of previous 19 audited stock source dependency blobs unchanged; 2 changed (harbour.ts and harbour-light.ts). New pavement + explicit day.ts integration path audited. Exact recorded silver camera CSV unchanged. See source-delta.json for current and prior blobs.

## Exact CPU native identity

The **current source generated exact original native typed-attribute register is byte-for-byte identical to H18**; SHA256 of both gzip registers `fcc076bd4a28d6e57234fdd3f25e64c1dc22313f3af350f7b4850e4d63bda0d3`. This is an actual new CPU extraction, not inference from a rename.

| Tier | Original waterfront array count (before fleet) | Total native draw parts | Eligible exact ground-lot selector | Stock triangles |
|---|---:|---:|---:|---:|
| Desktop | 6,894 | 7,104 | 4,702 | 56,832 |
| Phone | 3,727 | 3,937 | 2,654 | 31,496 |

Counts are separately regenerated source tiers, not additive unique buildings. Full exact current register including geometry positions, normals, indices, per-row center/seed/size/pier/turn/velocity/part/east/west matches H18; source selector indices exact independently each tier. CPU original attribute parity 398,448 bytes desktop and 221,096 bytes phone; all eight original typed attributes compared across current stock using explicit authoritative shared lots, default stock independent generator, optional candidate using same lots, and zero-selector candidate. Source draw/cull contract and lot order identical; stock has no added selector; default candidate's selector is zero. This is CPU equality, not GPU buffer proof.

Native pavement independent source bake is deterministic in both tiers. Desktop 1024² RGBA, 4,194,304 bytes, SHA e5f0088bb6bc30f4b707b7a70784f58c522399ceaca02d6475a3ad964fdf660a. Phone 704² RGBA, 1,982,464 bytes, SHA d10cce949840380f0adde3179c64b87d807a08e2c6e73b2de5986c099de2eced. Full original authoritative waterfront arrays remain unmutated before/after building stock, optional candidate, zero/default candidate and two independent pavement bakes. Per-channel nonzero pixel counts and sums are in CPU receipt. No pavement texture replacement or new design.

## Exact H19 rebase strategy

1. **Start from current source, never H18's entire harbour file.** Rebase ONLY four H18 optional material hunks via `combined-only-rebase-draft.diff`; all applied with zero fuzz. Prefix of candidate through current source shoreline, new original streets/ground lighting, land, water, waterfront generator, and source helper functions is byte-identical. The H19 draft leaves current original harbour.ts intact.
2. Use the new authoritative array API in the optional twin: `oppositeBankCombined(sun,under,lamps,phone,reversed,tide,bolt, lots=waterfront(phone), selected=[],strength=0,diagnostic=0,roofStrength=0,approvedPhoneSelection=false)`. Original source list stays `lots.concat(fleet())`. Candidate selector uses current exact per-tier IDs only. Never accidentally pass the selector where new lots parameter belongs. Do not apply H18 candidate module that still calls old private blocks().
3. Production Day's original source `lots=waterfront(phone)` and `pavement(lots,phone,coast)` remain the authoritative geometry and ground texture. Both stock and candidate in review must receive the SAME lots. Both render modes must reference original current pavement in the same original sky/harbour context: `harbour(...,{rain,glow,pavement:groundMap})`. Do not render H18 old sky that omits pavement: that would discard upstream ground shadows/lamps and misattribute the improvement. `preview-h19-draft.mjs` makes these exact changes.
4. Existing material treatment remains opt-in: selector float attribute, window-preserving façade macro reflectance, derivative-aware roof filter, broad roof weather/membrane hierarchy. Current original light/traffic/displacement/window formulas remain stock; emission values are not changed. One selected bank material draw in eventual integration, not two simultaneous draws. No additional geometry, buildings, GLBs, or source placements.
5. Keep new current exact CPU source register and separate source tiers. Candidate config has explicit current source pin/blobs, original current pavement SHA and precise lot SHA. Before future GPU run verify latest main hasn't changed any audited blobs and source camera CSV. If main advances materially, rebuild the CPU register and rebase again; do not assume this draft still applies.

## Reproducibility and next proof (NOT performed in H19)

An independent rebuild into a fresh empty mirror succeeded, CPU receipt and gzip register byte-identical to first H19 preflight, Vite compile succeeded, compiled modules include new original pavement.ts. Build success is only TypeScript/bundle proof; TSL/WebGPU runtime acceptance not yet tested.

```sh
python rebuild-mirror.py REPO EMPTY_WORK NODE_MODULES H18_PUBLISH
cd EMPTY_WORK
mkdir verify
CITY2_THREE_DIR=NODE_MODULES/three node verify-cpu.mjs "$PWD/source" "$PWD/verify" H18_PUBLISH/current-stock-source.json.gz
./node_modules/.bin/vite build
```

Future GPU lane owner should capture same desktop+phone 55+55 frames, preserving new current source pavement in all stock/candidate modes, verifying 8 original native GPU attribute readbacks, original current per-tier selector, exact no-op/repeat/restored, same source mask/roof mask, one-pixel/1-LSB postgrade tolerance only, zero substantive off-target differences. Strict draft validates precise source Node lot SHA and source pavement CPU byte hash in browser; if differing browser math exposes a last-bit mismatch, retain exact native typed attributes and inspect/reconcile the original source pavement bytes against two independent same-browser bakes before accepting (do not silently waive). Current source CPU pavement and stock source map must remain original, not a candidate texture. Reproject pure yaw roof-interior residual again against CURRENT stock, not H18 image comparisons. Capture above/south, cross daytime and exact recorded cross dusk/wet, night and wet controls. H18 previous measurements are not automatically current given new ground lighting.

```sh
mkdir -p REVIEW/desktop REVIEW/phone REVIEW/desktop-extra
CHROME=CHROME_PATH WIDTH=960 HEIGHT=600 PATIENCE=90000 node capture.mjs dist REVIEW/desktop
CHROME=CHROME_PATH WIDTH=960 HEIGHT=600 PATIENCE=90000 ND2_QUERY='&phone=1' ND2_LENSES='above,south,above-motion,south-night,above-wet,cross-day,cross' node capture.mjs dist REVIEW/phone
CHROME=CHROME_PATH WIDTH=960 HEIGHT=600 PATIENCE=90000 ND2_LENSES='cross-day,cross' node capture.mjs dist REVIEW/desktop-extra
# copy candidate-config-draft.json into REVIEW/source-selection-receipt.json
python verify-and-compose.py REVIEW
python motion-reproject.py REVIEW
```

All images must be labeled actual source render subset; this harness uses original current pavement, terrain, dome and fixed grade, not full game foreground/clouds/weather particles, actual phone hardware or hardware performance. No claim of citywide playable integration.
