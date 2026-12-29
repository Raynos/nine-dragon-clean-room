# City 2 catalogue: props used in playable interior close-ups

**1,115 authored part placements, not 1,115 unique models.** The inventory reads all 39 district `indoors.ts` modules at runtime pin `049726043ac62e634b1e81867733ae8253763554`. It excludes ordinary room furniture (`RoomCard.pieces`, counted in the fixture audit), street-kind minigames without an `indoors.ts` action, and standalone quest scenes. The live game is unchanged.

| Count | What it means |
| ---: | --- |
| 134 | Authored RoomCards in the 39 scanned modules |
| 115 | Existing hands-on actions with a local/world mount (113 standard room-door routes, 2 street cards) |
| 21 | Distinct shared prop setups referenced by those actions |
| 178 | Named render slots across those 21 definitions, including repeated/pooled layers |
| 1,115 | Named slots expanded into all 115 action placements |
| 140 | Definition slots observed moving, scaling, rotating or toggling in a scripted sample |

The scanner uses native `placeIn`, resident district cards and the actual `Hands.parts` definitions instead of parsing text. For one deterministic seed, each of the 21 actual rounds completed with its existing `wise()` input and finite transforms for every sampled frame. This is a CPU logic test, not a browser playthrough or a geometry/pixel validation. Standard room-door routes are source-admitted, not individually walked; the two street cards use the separate open-room route.

- `families.csv`: reuse counts, sample room, exact source and authored lens.
- `actions.csv.gz`: every action's local mount, world mount, facing and source.
- `part-slots.csv.gz`: every room-qualified render slot, including instance layers.
- `summary.json`: all 21 native lens setups and observed motion/visibility keys.

## First art tickets, in order

| Order | What to make | Where to test and what to preserve |
| ---: | --- | --- |
| 1 | **Lantern-sewing machine**: cast body, throat plate, bobbin assembly and thread path. Do the shared machine body before adding cloth variants. | Dragon Gate / Lantern skins; 12 authored users of `stitches`. Leave the needle's pivot and cloth 0–29 reveal order alone. Check the 38° close-up. |
| 2 | **Bird Market radio**: curved dial glass, printed frequencies, worn Bakelite and a grille that reads close. | Bird Market / Sounds wrong; 10 users of `tunes`. Keep needle, knob and tuning-eye cues distinct from static case. |
| 3 | **Suspended training bag**: stitched weight panels, believable attachment, abrasion concentrated at the strike line. | Dragon Gate / Before breakfast; 10 users of `boxes`. Keep the bag pivot, hook mount and moving mark; do not change hit rules. |
| 4 | **Brass steelyard**: engraved graduations, distinct sliding weight, thin hanging chains and worn pan. | Dragon Gate / Second water; six users of `weighs`. Preserve beam/weight/pan pivots and legibility at level. |
| 5 | **Playable darkroom tray**: shallow black basin, visible meniscus, curling prints and lacquered tongs. | West Market / Red light only. This is the playable table, **not** the drying lines already improved. Retain all nine print layers and the 36° red-light view. |

Start with one room and its authored camera. Match material silhouette and scale against stock at the beginning, midway through play, and after completion, including portrait-phone framing (see `fits` in `hands.ts`). Keep `Hands.parts` keys, authored transforms, gameplay cues and mounts unchanged; use separate nodes for pieces driven by play. Do not bundle static room furniture or stamp the same finish into every room before visual review.

## Reproduce

On the pinned checkout with Node 24 and `CITY2_THREE_DIR` pointing to Three 0.187:

    node --experimental-transform-types scan.mjs /path/to/game /existing/output/directory
    gzip -n -9 actions.csv part-slots.csv

The loader resolves executable pinned source and stubs media imports; it does not load the GPU or run the game page.
