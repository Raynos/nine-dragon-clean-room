# The look

[M] measured, [E] estimated, [G] a guess. Pictures are named by number, as in
`docs/mockups/both-hands/scenes/`. Row numbers match the
[build plan](../../../plans/NINE-DRAGON-CITY-SAGA/2026-12-22-opus-both-hands-mega-build-PLAN.md).
How the main faces and bodies get made is in [faces.md](faces.md), which wins over
this chapter where they differ.

## 1. What the player gets

A city that reads as a film still at a glance: warm windows by the thousand,
neon smeared down wet stone, bridges fading into blue haze. The top has
mornings; the bottom is always night. When a district loses power you see it go
black from across the city. Look closely and it is still a game. **The city can
reach about 70% of its pictures, and named faces close up about 50%. Today's
game is at 25 to 30%.** All three are [G]; row L1 replaces them with scores.

## 2. What exists today

**Keep**

| File                        | Why                                       |
|-----------------------------|-------------------------------------------|
| `src/look/lamps.ts`         | A 3D grid of baked lamp light. Lamps have |
|                             | owners and can be dropped: our power cut  |
| `src/look/post.ts`          | Corner shade, glow, exposure              |
| `src/look/paving.ts`,       | A true mirror for one wet street; the     |
| `ground.ts`                 | best thing in the game now                |
| `src/look/glass.ts`         | Windows with rooms behind them            |
| `src/look/signs.ts`         | Real Chinese lettering on signs           |
| `src/look/far.ts`           | Far city as a few meshes                  |
| `src/town/figures.ts`       | Cheap walking figures, one draw a look    |
| `src/hero/` skeleton, cloth | Movement, 20 face shapes, cloth that      |
| solver                      | swings                                    |
| `tools/foundry/`            | Turns outside models into small files     |

The old city is gone from `main`. Read its parts on the tag:

- the mirror: `git show dead-drop:src/look/paving.ts`, `ground.ts` beside it.
  A new one is in `src/look/light/mirror.ts`; the two are not compared
- the far city: `git show dead-drop:src/look/far.ts`. New: `src/far/far.ts`
- the ten street lights of the old city. `src/look/street-light.ts` stays, but
  only with the light that goes with him

**Must go or change**

- **Surfaces.** All 16 come from formulas. The main reason the game looks like
  plastic.
- **Named heads, hair and clothes.** Faces are 15 sliders and a painted map.
  Hair is a solid lump.
- **The brightness test, `tools/capture/grey.mjs`.** It wants 31 to 42% average
  grey and 3 to 15% nearly black. The nine approved city pictures measure 18 to
  29% and 20 to 59% [M]. **Every one would fail.**
- **Ten street lights.** `src/look/street-light.ts` turns the many-light system
  off.
- **Rain.** `src/look/showers.ts` keeps one roof height per spot, wrong where
  streets are stacked.
- **Haze.** Two samples a ray cannot show shafts or layers.

## 3. The design

### What each technique costs

Timed in a throwaway canyon, simpler than the real city: 3.3 million triangles,
1920×1200, a fast Mac with 40 GPU cores. **The laptop column is about five times
that, a guess for 10 cores. Nobody has tried an ordinary laptop.**

| Key | Technique                             | Mac ms | Laptop ms |
|-----|---------------------------------------|-------:|----------:|
| B   | Scanned surfaces, windows, glow,      |    0.9 |       4.5 |
|     | edge smoothing                        |        |           |
| G   | Light grid: far lamps, sky, bounce    |   in B |      in B |
| N   | Nearest 128 signs as real lights      |    0.1 |       0.5 |
| S   | Shadows: sun and two lamps            |   0.3* |       1.5 |
| C   | Shade in corners                      |    0.2 |       1.0 |
| M   | Mirror: one wet street, or water      |   0.3* |       1.5 |
| H   | Haze, 32 steps, quarter size          |    0.1 |       0.5 |
| P   | People, near and far                  |    0.2 |       1.5 |
| W   | Rain, steam, sparks, dust             |   0.2* |       1.0 |
| T   | Colour grade, film grain              |   0.1* |       0.3 |
|     | Held back for falling buildings       |        |       1.7 |
|     | **Total, of 16.7 allowed**            |        |  **14.0** |

\* Estimated, not timed. H was timed without light shafts.

**Too dear for play:** screen-space reflections (0.6 on the Mac) and lens blur
(0.5), which is kept for cutscenes. Drawing at two thirds size and enlarging
saved only 14% [M]: a reserve.

**The processor is tighter than the graphics chip.** `engine-big.md` puts
drawing at 18 ms on a half-speed laptop. The look must fit the engine chapter's
draw count.

### The nine city pictures

Five things each, with keys from the table. Percentages [G]. The city is a valley
with hollow towers, so 17 and 18 show its shape. 16 was one great hillside: keep it
only for its misty light.

**01 Stuck in the middle: 70%.** Ledge street over a drop (B). Four lit bridges
at four depths (B, H). Pink and teal glow from below (G, H). Wet rail and slabs
(M). One warm stall with steam (N, W). *Cannot match:* no two objects alike.

**02 Up from the deep: 75%.** Nearly black walls (C, T). A blue shaft from one
hole (S, H). Two signs in rippling water (M, N). Bridges stacked into haze (H).
Rain (W). *Cannot match:* light bouncing between wet walls.

**02b The market below: 60%.** Big neon lettering with real tubes (N). Pink
steam (H, W). Twenty detailed people (P). Arches up to a pale sky (B, H). Wet
slabs (M). *Cannot match:* that many good people and goods at once.

**03 Down from the top edge: 60%.** Low gold sun (S). Pot and shoes in extreme
close-up (B, close maps). Train on tall piers (B). Real leaves (B, cut-outs).
Blue depth with one pink crack (H, G). *Cannot match:* foliage and the close-up.

**04 Inside the hollow tower: 65%.** Ring streets curving away (B). Rain in
shafts from the round hole (S, H, W). Hundreds of warm windows (B, G). A glowing
market floor full of tiny people (P, G). A wet ledge (M). *Cannot match:* soft
shadows from hundreds of lamps.

**05 The whole city at dusk: 80%.** Hill outline on a graded sky (far city, T).
Thousands of windows (B). Gold top (S, T). Neon cracks (G, H). Broken streaks in
water (M). *Cannot match:* true detail in every far window.

**06 Lower half dark: 80%.** As 05, with the power number below.

**17 The hollow towers: 65%.** A round tower from above, lit streets inside it (B,
G). Arched bridge with shops on top and a train in it (B). City on peaks, fading
back (H). Pink and teal haze from below (G, H). Wet roof with washing (M, wind).
*Cannot match:* bare rock with a hundred unlike houses on it.

**18 The valley: 65%.** One wall in shadow, sun on the far rim (S, T). Truss bridge
with a train, covered bridge with shops (B). Arch behind arch in haze (H). River
and pink neon far below (M, N, H). Roof with washing and card players (P, wind).
*Cannot match:* rock and plants between the houses.

### Light

- **Four hours, blended:** dawn (16), noon (no approved picture), dusk (03, 05,
  18) and night (17).
- **Depth.** Each grid cell stores how much sky it sees. That falls to about 8%
  two street widths below the roofline (`what-looks-real.md`). Below that, lamps
  carry the street at any hour, except under an opening.
- **The eye adjusts, but not fully:** at most 1.5 stops on the way down [G].
- **New brightness targets,** from the pictures [M]: dusk, night and deep
  average 18 to 29%, with 20 to 59% nearly black. Strong colour covers under 9%
  of the frame. The noon draft averages 43%, with 2% nearly black.
- **Hundreds of signs.** Within 60 m, neon has real glass tubes. The nearest 128
  light things directly. All others glow, feed the light grid and colour the
  haze.
- **Two grids.** A fine one follows the player: 128 m across, 1.5 m cells. A
  coarse one covers the zone: 5.4 m cells. About 20 MB in all [E].

**Switching a district off.** Every lamp, sign and window knows its district and
street. One number per district, 0 to 1, drives them all, as in the people
chapter. Streets drop out in turn over six seconds while the grid is rebuilt in
slices under 2 ms; 232 lamps in one go took 24 to 32 ms [M]. Far windows, haze
and reflections follow. About one window in 50 keeps a candle [G].

### Haze, wet ground and weather

- Haze thins evenly with distance, plus layers by height. Contrast left at 500
  m: 75% on a normal day, 52% on a thick one, 14% in fog.
- One mirror at a time: the player's street, or the water in view. Other wet
  decks get painted streaks under nearby signs.
- Rain falls only where the grid sees sky. Lower down it drips from edges.
- A storm (14) adds wind to all cloth, and lightning.

### Surfaces, near and far

**24 scanned surfaces:** concrete (5), tile (4), plaster (3), rust and painted
metal (4), timber (2), paving (3), roofing (2), rock (1). Each has colour,
height, relief and shine at 1,024 pixels for 2 m. Eight get double for
close-ups. Poly Haven's licence allows this (checked).

Dirt streaks start at pipes, sills and air conditioners. Glass keeps today's
rooms. Awnings and washing use four weaves and move in the wind.

| Distance   | What is drawn                                       |
|------------|-----------------------------------------------------|
| 0–15 m     | Full parts: pipes, cables, bolts, close maps, dirt  |
| 15–60 m    | Same parts, fewer of them, shared maps              |
| 60–150 m   | One joined mesh per 64 m cell; relief from pictures |
| 150 m–edge | Shell: lit windows, sign colour, power number       |
| Beyond     | Skyline: at most 6 draws, 150,000 triangles [E]     |

Neighbouring steps cross-fade over 8 m, matched in brightness within 3%. The
skyline shares the haze, hour and power numbers, with painted hills and sky
behind it.

**Far crowds** follow the people chapter: 250 simple figures and 2,000 shapes of
about 40 triangles, in three draws at most.

### Characters

**Clothes.** The sword masters (Tao, Zhen, Master Ren, Madam Rain, Master Lo and
General Mok) wear classic wuxia clothes, worn and practical. Everyone else dresses like a modern city: jackets, boots, work clothes,
with the odd old touch. No costumes, no cartoon weapons, real faces.

**The new route, for each named person:**

1. **Face sheet.** Front, three-quarter and side, calm, in flat light. Built from
   the approved pictures. No new pictures unless the owner asks (question 1).
2. **Head and body.** Shape a base body to the sheet. Two are tried on Ren Tao's
   head: one in the public domain, one on Epic's terms, which the owner accepts. The
   free one wins if it is good enough. See [faces.md](faces.md).
3. **Skin and eyes.** Colour from the sheet, pores from scans, light softened
   through skin, a wet layer on the eye.
4. **Hair.** Flat strips of painted strands, about 20,000 triangles.
5. **Clothes.** Modelled with their folds. Scarf, sash, tassel, coat tail and
   torn hems move, using today's solver.
6. **Export** onto today's skeleton and 20 face shapes, so animation carries
   over.

| Person        | Hardest part                         | Close-up |
|---------------|--------------------------------------|---------:|
| Ren Tao       | Torn layers; face under the hat      |      55% |
| Zhen          | Small calm smile; long wet hair      |      45% |
| The Rail King | Wet leather coat, beard, armoured arm |      60% |

At fighting distance add about 15 points.

Triangles each: 120,000 close up, 40,000 in play, 25,000 on a phone. Two at
120,000 cost under 0.1 ms on the Mac [M]: **the limit is making them well, not
drawing them**.

**Checking a likeness,** in order:

1. Render at the sheet's angle and light. Twelve face distances must agree
   within 3%.
2. Fresh judges pick the right sheet from five similar faces, 8 times in 10.
3. The owner says yes.

### Memory, and what the phone gives up

| Look's share, MB [E]       | Laptop | Phone |
|----------------------------|-------:|------:|
| Scanned surfaces           |    150 |    25 |
| Two named people on stage  |    130 |    35 |
| Signs, dirt, window rooms  |     60 |    20 |
| Screen, shadows, mirror    |    250 |   110 |
| Light grids                |     20 |    10 |
| **Total**                  |**610** |**200**|

Meshes belong to the engine chapter. **When four people share a scene,** only the speaker
and the listener keep full pictures. The others use quarter size, or the supper in mission
15 would need 248 MB.

The phone keeps the same city, hours, power cuts and wet streets, at 30 frames a
second. It gives up shafts (today's haze stays), corner shade, lamp shadows, all
but 12 lights, half the mirror's sharpness and most of the crowd.

### How a picture is judged

- **Nine fixed cameras** in the real game, one per city picture, plus one per
  person. They never move.
- **Closeness is a score.** Each of the five things gets 0 to 4: missing, wrong,
  plainly a game, same at a glance, same. The total out of 20 is the percentage.
- **Three fresh judges** who did not build it see unlabelled frames. Known-bad
  shots come first; a judge who passes those is replaced.
- **No staging.** Every round adds five random street frames and a 20-second
  moving clip, with frame time and memory printed. Over budget fails.
- **Judges can keep a row open. Only the owner passes it,** and the build goes on
  meanwhile. After three rounds without gain, or eight in all, report.

## 4. Work rows

"Yes" means the owner must approve. People rows (L15 on) can run beside any city
row.

**Foundations**

- **L1. Cameras, scores, costs.** Judge kit, new brightness bands, cost test in
  `tools/bench/`. Needs: nothing. Beside: L2. Done: today's game is scored; every
  cost is timed on the build Mac at 1920 x 1200, with the laptop column marked as a
  guess until there is one to borrow.
- **L2. Scanned surfaces.** 24 sets, loader, dirt, licences noted. Needs: nothing.
  Beside: L1, L3. Done: at 1 m and 20 m, all three judges prefer it to today's wall.
- **L3. Dark grade.** Exposure limit, colour, grain. Needs: L1. Beside: L2.
  Done: frames land in the new bands.
- **L4. Picture 01, one stretch.** 50 m of ledge street, the drop, four bridges.
  Needs: L2, L3 and the grey city (B7). Beside: L5. Done: 11 of 20 or better, inside 10.8 ms, which leaves room for people and falls.
  **Yes.**

**Light and air**

- **L5. Two light grids, 128 lights.** Needs: L1. Beside: L2 to L4. Done: no
  seam or pop on a 200 m walk.
- **L6. Marched haze and shafts.** Needs: L5. Beside: L7, L8. Done: 02's shaft
  shows; under 0.7 ms on the laptop.
- **L7. Power number.** Needs: L5. Beside: L6, L8. Done: a lit street goes dark
  in six seconds with no frame over 20 ms. **Yes.**
- **L8. Four hours and depth.** Needs: L5, and Z3 for the clock. Beside: L6, L9. Done: judges sort one
  street's shots by hour and by depth. **Yes.**
- **L9. Wet ground, water, stacked rain, storm.** Needs: L5. Beside: L8. Done:
  no rain under any roof.

**City at size**

- **L10. Near-to-far hand-over.** Needs: L2 and far cells (B8d). Beside: L11.
  Done: a 200 m flight with no visible swap.
- **L11. Far city.** Needs: L7 and the grey zone (B7). Beside: L10. Done: 05 and
  06 score 16 for light, on the real valley's outline. **Yes.**
- **L12. Leaves, rock, cloth in wind.** Needs: L2. Beside: L10. Done: judges
  prefer them to today's.
- **L13. Far crowds.** Needs: the first crowd (R1). Beside: L12.
  Done: a floor of 500 in at most three draws.
- **L14a–L14f. The other pictures,** one a sitting: 02, 02b, 03, 04, 17, 18. Needs:
  L6 to L13. Done: section 3's percentage. **Yes, each.**
- **L23a–L23c. Shared furniture,** 50 objects a sitting, 150 for the first
  district. Needs: L2. Done: five rooms made from it do not look alike. About 250
  more come with later districts [E].
- **L24a, L24b. Building parts.** a: arches, piers, rails, covered bridges and
  tower rings. b: open doors, closed fronts, counters, windows, awnings and signs.
  Needs: L2. Beside: L4. Done: a newcomer tells an open door from a shut one.

**People**

- **L15. Face sheets:** Ren Tao, Zhen, the Rail King. Needs: nothing. **Yes.**
- **L16a–L16h. One head, then his robes and her hair.** These are rows F1 to F8 of
  [faces.md](faces.md), in the same order, renamed because the film rows are also F.
  L16a is done; L16b and L16c are being tried outside the game. **Yes** for L16d
  and L16h.
- **L17. His body, clothes and hair, moving.** Needs: L16g, L16h. Done: a run, a cut
  and a hang with no cloth through skin. **Yes.**
- **L18, L19. Zhen, the Rail King.** Needs: L17, and L16f for her hair. Done: all three checks. L18 feeds
  row P20, which puts her in motion. **Yes, each.**
- **L20a–L20f. Kang, Mrs Fong, Uncle Shing, Yun, Fei, Master Ren,** a row each.
  Needs: L17. Done: check 2. **Yes, each.** Yun and Fei are women. The
  owner has confirmed it, so ignore the test pictures that show men and work from
  the story bible. All other bosses are made with their districts, Foreman Wu
  included.
- **L21a. Residents.** Needs: L17. Beside: L18 to L20. Done: 24 near bodies in
  budget: 12,000 triangles each within 10 m, 6,000 beyond, one draw each.
- **L21b, L21c. Foe bodies,** levels 1 to 6, then the rest. Needs: L21a. Done:
  every kind is told apart at 20 m and dressed for a real job. L21b includes the plain
  baton guard of mission 1.
- **L25. Talk portraits,** rendered from the finished heads. Needs: L18 to L20.
  Done: each reads at phone size.

**Last**

- **L22. Phone.** Parked until there is a real phone. Until then every row from L4 is
  timed at the phone's settings on a slowed laptop. Done: the nine cameras at 30
  frames a second on a real phone.

## 5. Look first

**After four sittings (L1 to L4):** picture 01 as a 50 m walk, beside its still,
on a laptop. **At the same time (L15, L16b, L16c):** Ren Tao's head turning in the
game's light beside his sheet.

## 6. Risks, worst first

1. **Faces stay doll-like.** *Test:* L16b and L16c, before anyone else is made. No
   paid artist: if neither head passes after three rounds, show the owner, then keep
   faces small in frame.
2. **An ordinary laptop cannot hold it.** Five times is a guess, and draw time
   is already over. *Test:* L1. Cut in this order: drawn size, lamp shadows,
   mirror sharpness, crowd.
3. **One good corner, then sameness.** *Test:* random frames from L4 onward.
4. **Our own judges are too kind.** *Test:* known-bad shots every round.
5. **Dark and haze hide a bad city; noon exposes it.** *Test:* L8 shoots L4's
   street at noon.

## 7. Questions for the owner

Answered on 22 December: free outside scans and base bodies may be used, with the
licence recorded, and no artist is paid for faces. The build uses the recommended
answers below until the owner overrules one.

1. **Are `ren-tao-front.jpg` and `zhen-a-face.jpg` their faces, seen from the
   front?** Recommended: yes. Shape the sides by hand from the approved pictures.
2. **Which laptop decides?** Recommended: a plain one, about 10 GPU cores.
3. **Is `03b-down-from-the-top-edge-noon.jpg` how midday should look?**
   Recommended: yes.

## 8. Fill in later

- **City layout:** sun direction, openings that let light down, water, skyline,
  all nine cameras.
- **District count:** each one's light colour, surfaces and power circuits.
- **Story:** which districts go dark, the hour of each scene, the other bosses.
