# The Courier and the proof scene: round log

Latest round only is kept here as pictures. Clips and frames live in
`~/.cache/nine-dragon-hero/`, outside the repo. Real game references are
judged in words only; none are stored here.

- `r2/`: the fixed cameras and the movement strips, round 2 (2026-12-18).
- `scene/`: the proof scene "Don't go up there", wide and tall boards.

## Silhouette list (against docs/mockups/arrival-square-d.jpg)

| # | Detail | r1 | r2 |
|---|--------|----|----|
| 1 | wide shallow straw hat, finial | yes | yes |
| 2 | short dark hair at the nape | no | no |
| 3 | bulky red scarf, long ragged tail | part | part |
| 4 | navy knee coat, deep folds, worn hem | part | part |
| 5 | full sleeves into bracers | yes | yes |
| 6 | red sash, belt, pouches | part | part |
| 7 | long scabbard on the hip | yes | yes |
| 8 | high boots, bloused trousers | part | part |
| 9 | relaxed stance, weight on one hip | no | part |
| 10 | broad shoulders, rounded | no | part |

## Round 2: what changed

- Setting off from a stand no longer drags the feet and sinks the hips:
  the foot that is behind lifts at once (found by the new tests).
- Standing: weight on one hip, elbows in, arms not a pair, head drifts.
- Shoulders are the sleeve's rounded head, not a squared-off box.
- Body types: child, adult and old differ in shoulders, chest and limbs.
- Hands share the face's skin tone; knuckles, nails and tendons tinted.
- Skull wider, ears stand off it; eye whites and wet shine toned down.
- Glide and dive strips show the figure again (the camera had lost it).

## Three worst faults now, honestly

1. Faces close up: waxy skin, painted hair, ears as flaps. Old Yeung
   holds at medium shot; the Courier holds under the hat; Siu Ling only
   because of her hood.
2. The coat is smooth: no heavy folds, seams, wear or beaded rain.
3. Hands are paddles with fused-looking fingers.

## Numbers (desktop test machine)

| Tier | Triangles | Bones | Update, mean |
|------|-----------|-------|--------------|
| hero | 41,962 | 58 | 0.07 ms |
| heroPhone | 17,573 | 58 | 0.04 ms |
| npc | 13,245 | 36 | 0.04 ms |

A planted foot creeps at most 12 mm in a frame (the toe settling as it
lands). Still wrong: at walking pace the Courier takes stairs two at a
time, the knee comes up to the waist and pushes the coat out, and the
knee folds nearly shut for a frame.

## Proof scene: score sheet (0 to 3, my own marks, not yet Jake's)

| Row | Mark | Why |
|-----|------|-----|
| Mouth | 2 | baked tracks; shuts on M, B, P; not judged by ear |
| Eyes | 1 | aim and blink; still glassy close up |
| Feeling | 2 | Old Yeung reads with the sound off |
| Body | 1 | gestures land; weight and hands are plain |
| Staging | 2 | who stands where tells it |
| Camera | 2 | eight shots, reframed for a tall screen |
| Light | 2 | key and wet rim per shot; set is bare |
| Sound | ? | levels measured (-17 LUFS, peak -1.9 dB), not heard |
| Hand back | 2 | eases into the follow camera, no cut |

## Standing loop on "Don't go up there" (from Jake, via the coordinator)

The scene is never finished. Each round: capture all eight shots in both
screen shapes, judge against the Cyberpunk stills (kept outside the
repo, verdicts in words), score five things out of 10 (people, animation
and acting, staging and camera, light, background), fix the lowest, log
a before and after of the same frame here, and send the coordinator a
new clip when a round visibly improves. Target 8 on each.

Work order for people: skin, hair as cards, eyes (lids, lashes, lid
shadow) then ears, hands with separate fingers, cloth (folds, seams,
wear, wet shoulders, knee through coat on stairs), then an acting pass
(weight shifts, breath, listening, hands that do something). Where a
face still fails, stage round it. People are code-made: no scanned or
downloaded heads. After that the cast for the next scenes: Chief
Engineer Ma, Auntie Seven, Conductor Pang (docs/v2/QUESTS.md). Scene
order: arrival, dont-go-up-there, plumb-line, lift-sticks.

### Open notes

- Scene lane's checker flags two hand-placed shots: "she drops in"
  (something solid between lens and the girl; her chest leaves frame at
  about 13.1 s wide) and "up the stairs" (Courier then Yeung cross her
  head; Courier's hips leave frame 14.3 s wide, feet 14.2 s tall).
  `faults(phys, score, live)` in v2/src/scene/safe.ts lists them.
- The real square (look lane, branch worktree-agent-aa43b69b036bdd69c,
  commit bad487c, not yet on main; page /v2/?city=1&dress=1): put the
  set's origin at world (26.9, 260, -26.8), yaw -0.927 rad; world =
  origin + (x cos t + z sin t, y, -x sin t + z cos t). Real stairs: foot
  at world (24, 260, -34), 5 m wide, rising 4 m over 20 m toward
  (8, 264, -22): gentler and wider than the set's, so the stair marks
  need re-solving. Food stall at world (28.56, 260, -30.42) = set
  (-1.9, -3.5). STAIRS is exported from v2/src/look/city.ts. Lights:
  `__dress.lightCourier = false`, then
  `look.actorLight(0 | 1, pos | null, [r, g, b], power, radius)`;
  lantern 7, street lamp 26, key 9 at 2 m.
