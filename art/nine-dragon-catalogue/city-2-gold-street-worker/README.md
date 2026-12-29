# Gold Street rear courses: real worker transport for the A/B

Applies to game source at 049726043ac62e634b1e81867733ae8253763554. Apply **this patch instead of** the earlier gold-rear-ab.patch, not on top of it. The two façade changes are the same as the earlier trial. No live rendering or gameplay change is claimed.

The old query check happened inside the Hanging Village geometry worker. Its location points to its own script, so a normal game capture could accidentally compare stock with stock. The page now reads the flag only when requesting Hanging Village, uses it in the shape cache key, and sends the same typed shape option to the worker and to the page fallback. An omitted or unknown value uses stock. No other district receives the flag, even if the page URL contains it.

## Verified

The Node test calls the game's real page shape requester, SureWorker, worker handler, Hanging Village shape builder, room-cut loader, packer and unpacker. Node worker_threads carries cloned requests and transferred typed arrays. The harness maps Vite's shape and cut imports to the real fixtures, uses the normal Node graphics-free data path, and does not emulate a browser renderer. The worker location deliberately has no query.

| arm | village-across source triangles | result |
| --- | ---: | --- |
| stock worker | 60,209 | reference |
| patched worker, query absent | 60,209 | all packed mesh bytes and metadata identical |
| patched worker, query set to courses | 60,479 | only village-across changes |
| patched worker, unknown query | 60,209 | identical to off |
| patched page fallback off/on | 60,209 / 60,479 | same +270, only village-across changes |

Worker requests and replies are logged. The test switches from off to on without a reload, then repeats on and verifies that cache use generated no extra worker message. Switching back gives the off geometry. With the trial query set, Mill Roofs receives no flag. Pane, board, bill, lens, lamp and solid outputs are unchanged, as are the other geometry batches. The test does not assert wall appearance, in-game distance or real graphics performance.

## Reproduce

With Node 24 and dependencies installed from the pinned game lockfile, use a separate clean checkout. Invoke from this handoff folder:

```sh
export CITY2_REPO=/absolute/path/to/pinned/game
node --experimental-transform-types repro/prove.mjs stock
git -C "$CITY2_REPO" apply --check "$PWD/gold-rear-ab-worker.patch"
git -C "$CITY2_REPO" apply "$PWD/gold-rear-ab-worker.patch"
node --experimental-transform-types repro/prove.mjs patched
node repro/verify.mjs
```

## Before comparing actual game images

Use the same patched build with the flag absent/present, the normal desktop zone/hanging-village mark, and matched camera matrices, renderer, light, weather and resident districts. Inspect the actual loaded district on the page, not only the query string:

```js
const v = window.__city?.dress.all.get('hanging-village')
const q = typeof v === 'object' && v.looks.look?.shapes['village-across']
return q ? { triangles: q.triangles, panes: q.panes.length, source: q.tiles ? 'worker' : 'page' } : null
```

The source check above is valid before any renderer cut-in overwrites the Shape wrapper; in a live game a cached/tiled wrapper is not proof of which path ran. For proof of worker origin, record the actual posted option and successful worker answer before the renderer consumes it. Require 60,209 on the baseline and 60,479 on the trial and equal pane counts; reject identical count, changed renderer, unstable camera/lighting or unloaded districts. The counts can confirm the geometry was requested, not that it is in the image. If normal over-the-shoulder composition hides the two walls, a diagnostic camera can start at (-175, 360.095, -123.8) looking toward (-167.4, 346.8, -99.2), 48° vertical at 1440×900. Label that view diagnostic and keep the normal player shot as visual acceptance.
