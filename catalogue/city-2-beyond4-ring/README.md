# Beyond 4: the existing New Tower is the façade to inspect

The [archived game frame](https://github.com/Raynos/nine-dragon-clean-room/blob/e3247f04eaf35ae6a52e064511e696ecbb8e21d0/docs/plans/NINE-DRAGON-CITY-SAGA/v3.1/field/gap-beyond4-d.jpg) shows an orange checkerboard behind a red cable cabin. The source traces point strongly to **The New Tower (D21), owner 2700**, not a missing skyline building. The New Tower’s own plan describes the 32-slice ring at (120, 140), 45 m outer radius. The west cable cabin is the independent image anchor: it projects to (568, 179) in the nominal source-derived camera, within the actual cabin in the archive. The other cabin is off-frame to the upper left.

[Annotated archive frame](review.webp): cyan is CPU sampling, orange is off-tower control, gold is the projected cabin center. This is an unchanged game capture with an overlay, **not a new render or visual fix**.

- Five camera assumptions near the authored third-person start, with different boom/shoulder/height, returned **270/270 tower-region rays** on owner 2700 in the offline stock far base, and **0/20 tower hits** at the off-tower controls.
- There are 60 distinct native source rows, four cells, sampled slices 15–24, and 143.8–171.7 m from estimated lens to face. [far-rows.csv](far-rows.csv) keeps per-row centers and coverage. Count rows, not new assets. These samples are not an exhaustive footprint and do not prove current in-game residency.
- Surface codes 65, 68, 70, 73, and 75 share palette index 115 for these hits. The stock homes shader is the first material path to inspect. The nearby cable cabin is drawn by the separate skyline cabin path; do not recolor or rebuild it. The New Tower mission blackout and single-storey reveal have separate meshes in `src/districts/new-tower/{look,foot}.ts`; do not change them.

## Reproduce the offline attribution

Use the worktree at `049726043ac62e634b1e81867733ae8253763554`, its packed release `878defec` (the script checks the byte digest), Three 0.187 and Node 24. From the game checkout:

```sh
CITY2_THREE_DIR=/path/to/three node --experimental-transform-types \
  /path/to/trace.mjs "$PWD" /path/to/878defec-city.gz /tmp/tower-trace.json
```

The source lens is estimated using the published player starting point (−0.5, 278.05, −1), heading +30°, pitch −8°, wide-camera constants and 1.15× boom. This is not a camera recovered from pixels. The CPU stage omits dynamic district dressing, occlusion masks, lights and actual GPU visibility; a match in these tests warrants checking the target in game, not editing the entire ring.

## First live test

With a pinned **private GPU-capable** build and its production server URL, stage the single archived shot. Do not use the archived screenshot as arm A. Run from the pinned checkout; keep capture products private.

```sh
work=$(mktemp -d)
printf '%s\n' '[["beyond4",[-0.5,278.05,-1,30],8437,0,640,"x12-y13-z12"]]' > "$work/cameras.json"
node tools/survey/v3.mjs gaps "$work/cameras.json" "$work/kit"
for take in A1 A2; do
  MEDIA_SESSION="beyond4-$(basename "$work")-$take" MEDIA_CAMERAS="$work/$take-camera.json" \
    node "$work/kit/tools/media/shoot.mjs" --url "$site/one" \
    --out "$work/$take" --workers 1 --view d --no-same-stage gaps/gap-beyond4
done
```

Expect 1440×900 DPR 1, game hour 18.64, dry weather. Verify a complete camera sidecar with pose and projection for both runs, comparable frames, actual GPU backend and stable loaded cells. Temporarily tag one far face, e.g. row 261708 if still visible in the measured lens, then remove the tag. Only after that check, fit a narrow treatment to the existing far homes: low-frequency spandrels and fewer isolated hot windows, with no extra silhouettes, draw calls, physics or changed near art. Keep the cabin and neighboring blocks as controls, compare 160 px and full-size, and check the native far/near handoff in motion. Nothing in this package edits the game.
