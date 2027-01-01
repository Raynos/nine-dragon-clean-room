# City 2 tea room — lacquer and porcelain service

Opt-in art replacement for the shared playable tea-pour action. A lacquer serving tray has a fine worn edge and inlay, three glazed porcelain cups have cobalt-painted rings and low diamonds, and the clay teapot has a rounded belly, distinct lid seam, foot and ornamental band. No new room or interaction. The original red fill-line is retained and a visible inner red surface at the same heights is added; the liquid surfaces, animated stream and spilled tea remain unchanged. The previously detached teapot handle endpoints now bridge to the body within the original bounds. The spout/handle path and overall bounds are retained.

The two changed named mesh parts are `tray` (one serving tray and three copies of a cup design) and `pot` (one teapot). These are three reusable designs, not six distinct sets or eighteen unique models. The existing six placements are:

| Room | World mount |
|---|---|
| Bird Market / five-minutes | (205.393, 128.36, 214.340) |
| Goodnight Bridge / neither-bank | (-95.835, 342.05, -66.83) |
| Kitchen Line / second-pour | (-195.531, 254.4, 26.530) |
| Kite Makers / while-it-dries | (199.717, 399.43, -189.227) |
| Porters Row / tasting | (-237.184, 254.35, 235.415) |
| Temple Street / last-cup | (-136.124, 114.3, 17.449) |

Exact local/world mounts, yaws and deduplicated design IDs are in `catalogue.json`. Source: [interactive prop catalogue](../city-2-interactive-props/), `pours` in `src/zone/rooms/things-to-do.ts`. Flag `?teaService=porcelain`; default and unrecognized flag produce byte-identical stock geometry. No main edits.

## Tests and receipts

- Across seven native render parts: **2,260 → 5,292 triangles**. Only tray and pot hashes change; both AABBs are exactly identical; all five liquid/stream/spill buffers stock.
- All 488 success ticks (including per-cup fill fraction, audio, position, rotation, scale, and visibility) and 300 overpour ticks match. No cup accepted in the deliberate continuous-hold case.
- 17,856 rays per version against other **visible** interaction parts over the same motion and three camera aspects; every occluded/not-occluded bit matches stock (matching digest). Some lower liquid surfaces are naturally concealed behind cups; no new occlusion detected. Margins ≥84.7 CSS px at the sampled cue points, excluding room geometry and HUD.
- Additional first-hit red material test with front-face culling in the empty pose: stock red line has 0/168 visible triangle-centroid samples at all three fitted aspect ratios; the candidate has 72/168 new inner-line samples first-hitting red, and 30/168 rays towards the original buried line also first-hit red. Counts are not rendered pixels. This is a specific improvement to the cue visibility, without altering fill logic. See `cues.mjs` and the two receipts.
- Compared all six actual room definitions and four shared source files against the public main tip `04354e3fa60338ec7eea738f8dc48cedbb977d62`: identical bytes to pinned baseline. Native source is not edited in the public game.

## Matched review pictures

All three images are isolated renders of exported native meshes and motion states: a 128-sample Cycles studio approximation. They are not gameplay captures, nor real game PBR material or room integration. Two pairs use the fitted authored desktop lens; the final pair uses a separate elevated inspection angle so the cup interiors and fill surfaces can be checked. The actual game camera and behaviour do not change. The teapot is suspended in the stock interaction even at rest; no fake hands or table pose are added to these renders.

- `01-opening.jpg`, initial state, empty cups.
- `02-pouring.jpg`, tick 91, actual stream and first cup filling.
- `03-completed.jpg`, all three cups filled, inspection angle.

## Reproduction

Use disposable game checkout `049726043ac62e634b1e81867733ae8253763554`, Node 24, Three .187, set `CITY2_THREE_DIR` and `pack` (absolute path to this directory).

```sh
git apply --check "$pack/tea-service-porcelain.patch"
git apply "$pack/tea-service-porcelain.patch"
node --experimental-transform-types "$pack/check.mjs" "$PWD" "$pack"
node --experimental-transform-types "$pack/fit.mjs" "$PWD" /tmp/tea-stock.json ''
node --experimental-transform-types "$pack/fit.mjs" "$PWD" /tmp/tea-porcelain.json
node --experimental-transform-types "$pack/cues.mjs" "$PWD" /tmp/cues-stock.json ''
node --experimental-transform-types "$pack/cues.mjs" "$PWD" /tmp/cues-porcelain.json
cmp /tmp/tea-stock.json /tmp/tea-porcelain.json
git apply -R "$pack/tea-service-porcelain.patch"
```

Set `PREVIEW` to an existing sibling preview directory for the three exported frames per variant. `preview.py` renders them; `compose.py` creates labeled JPEG pairs. Keep flag off until verified in actual rooms, especially the Porters Row tasting camera. This art work does not fix the distant district render or certify live performance.
