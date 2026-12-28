# City 2 · compare the real cross-district view

This is an **opt-in capture and diagnostics patch**, not replacement buildings or a visual fix. Main and the shipped game are unchanged. It is based on pinned main `049726043ac62e634b1e81867733ae8253763554`.

## What the source says, and how to test it

- **Three systems can produce an apparent loss of detail.** The district renderer can intentionally leave adjoining districts out (especially on phone). The plain-city façade worker can be busy or fall back to its coarse geometry. The farther city uses a separate far-cell renderer. Do not treat them as the same LOD or infer the guilty system from one frame.
- [Fronts](https://github.com/Raynos/nine-dragon-clean-room/blob/049726043ac62e634b1e81867733ae8253763554/src/zone/city/painters/fronts.ts) uses 64 m flat cells, 32 m coarse tiles and 8 m fine tiles; on desktop, box-distance load/unload gates for coarse and fine are 14/20 m and 7/10 m. The phone experiment halves those distances. These are **distances to the tile bounds**, not range to an individual façade.
- **The existing `fronts=far` flag is not a clean A/B:** it removes fine bay geometry *and* suppresses desktop rock-window detail. The new diagnostic flag `fronts=coarse-only` leaves the default desktop rock-window path intact and suppresses only fine bay tiles. Stock default path is unchanged. The existing `fronts=flat` remains useful as a coarse diagnostic, not as proof of the effect of one isolated detail.
- Sidecars now distinguish fallback flats, completed flats, requested/in/broken coarse, fine and rock tiles, far-cell status and intentionally held districts. The harness waits for the local worker too. The comparator fails on camera, viewport, effective GPU backend, browser identity, backend query, time, district residency or far-cell mismatch, and rejects missing or still-loading data. The coarse-only pair also rejects broken tiles, mismatched resident rock IDs, or a different resident coarse count. Counters are global context for the capture, not proof about which geometry is under a particular pixel.
- Use **Hanging Village** (existing crossing-gorge scene) and **Canyon** (fixed camera above Dragon Gate), with **The Well stair** as the near/far same-picture control and **Mill Roofs** for a second real viewpoint. Start with one pair. If the comparator says `inactive-fine-tier`, stock had no resident fine tiles; do not interpret unchanged pixels as evidence. Use the stair (or a fixed camera near a façade) until stock has visible foreground detail and the pair says `active-fine-tier`. If the over-the-shoulder capture drifts, retain it as context and compare the fixed canyon camera. Do not weaken the camera gate to accept a moving frame.
- Read results in order: (1) does coarse-only actually touch the disputed backdrop, or only nearby detail? (2) Is the target district held in phone controls? (3) Does the same shape stay flat with a settled worker and identical far cells? In (3), examine the true distant silhouette/tone path before spending geometry on near objects.
- On the current cloud browser, the public game returned HTTP 200 but reported no 3D support and did not start. No matched live captures or visual/performance claims accompany this patch. A previously captured gallery still provides context, but those archived frames are not this A/B.

## Use

Apply [viewport-probe.patch](viewport-probe.patch) on a separate City 2 worktree, never main, and serve that build on a machine with working WebGPU. The stock and trial shots must use the **same build and effective backend**. Check the host GPU report separately: the WebGPU flag does not prove hardware acceleration.

    bash capture-pairs.sh /path/to/worktree http://127.0.0.1:5211 coarse-only /tmp/vista-pair v3/canyon
    bash capture-pairs.sh /path/to/worktree http://127.0.0.1:5211 phone /tmp/vista-phone zone/hanging-village
    node test-readiness.mjs /path/to/worktree/tools/media/adapter.js
    node test-compare.mjs

The phone path in the media harness emulates layout and device selection; it is not a physical iPhone benchmark. Do not turn on default phone façades or increase distance/memory thresholds on the strength of this check.
