# Opening the city and reading the street

[V3 remake](../../2026-12-29-codex-v3-remake-PLAN.md) · [Repair B03](../REVIEW.md#the-thirteen-repairs) · [The quiet screen](../PLAY.md#the-quiet-screen) · [First walk](firstwalk.md)

## V02 · Before repairs

**B03 reproduced on 29 December 2026.** The [probe](../../../../../tools/v3/hud.mjs) opened the local production page at `/one/` without search parameters. This was the staging build of `049726043`, city `878defec`, with the same opening and HUD code as `8a68d5ad6`. Each layout started with a fresh Chrome profile. The player pressed Enter or tapped Play, waited 6.5 seconds on the street, walked forward with W or the stick, released, reloaded in the same tab and played again. No changes to the save, camera, position or clock. Both phone layouts used emulated touch.

| Layout | First entrance | After arriving, on both visits | Saved and resumed z |
| --- | --- | --- | ---: |
| Desktop 1440 × 900 | Play | Rough version, G Fly, FPS and frame times, full meters, four locked techniques and an unsolicited work offer | 117.15 m |
| Portrait 402 × 874 | Play anyway, then Play | Fly and FPS under the full meters. A 190 × 132 px task panel included the next fight and an unsolicited work offer | 117.26 m |
| Landscape 874 × 402 | Play anyway, then Play | Fly, FPS, full meters and a second instruction about the upcoming fight | 116.94 m |

All three started at z = 120 m. Each return named Dragon Gate Square and level 1 on the first button. On portrait the three buttons occupied y = 623–819 px. The loading panel alone was 347 px high. All showed file totals and five technical rows during loading. A desktop sample listed 317 pieces, five people and 14 shaders.

The voice production credit was in the document. The [first walk](firstwalk.md) picked it up. Checking ancestor opacity as well as text, it was invisible in these loading and street samples. The stylesheet also exposes it at the end of play. Keep the attribution in Credits.

### Repeat

With a matching city in the local build's films directory, run one layout at a time. Supply a new output folder for each set. The probe writes images, visible boxes and saved positions to the layout folder and closes its own named browser. The numbers above describe these runs. The check does not use a fixed frame rate.

```sh
out="$(mktemp -d)"
node tools/v3/hud.mjs http://127.0.0.1:54107/one/ "$out" desktop
node tools/v3/hud.mjs http://127.0.0.1:54107/one/ "$out" portrait
node tools/v3/hud.mjs http://127.0.0.1:54107/one/ "$out" landscape
```

## V02 · Who is behind the market counter

For [B05](../REVIEW.md#the-thirteen-repairs), the [market walk](../../../../../tools/v3/hud-faces.mjs) made four circuits of the iron stair down from the square to the Night Market floor at 226 m. The player walked through the aisle, round the fruit tables and up to the noodle cart. The second visit started from the save made at the counter. The route uses normal movement and look controls.

On the same V02 staging build at 1440 × 900, the cook had a textured body at the first counter sample and 867 ms into the return, including time to turn the camera. This met the two-second timing check in this run. **The people changed.** At the 1.5-second sample the cook used row 5 of the market cast on arrival and row 14 on return. The two fruit sellers changed from rows 14 and 0 to 13 and 8. The sellers' cap, scarf and work clothes changed in the pictures. At 2.07 m from the player the cook used the reduced mesh and distant material on both visits. The player's hat obscures the cook in the straight view.

The nearest projected figure without a full body on that approach was 1.92 m from the player. Among 685 approach samples, 111 included a head within 1.5 m of the player or lens. None of those 111 had a projected figure at that distance. This run reproduced loss of identity and detail. It cannot establish the original duration of a completely blank face.

Use `--market` after the layout for the observation run. In addition to the images, `faces.json` records the visible rig meshes, texture versions and instances around the player. It excludes the mirror-only copies. Head projection uses 1.52 m above the feet and can include occluded people. Read the pictures alongside those counts.

## V04 · Opening and controls

The [launcher](../../../../../pages/one/title.ts) keeps one Play button. On return its note says Continue, the saved street and the level. The loading estimate still learns from completed loads in this browser. A missing or broken measurement falls back to the first estimate. There is a single progress bar with the destination and a detail from its district. The credit remains in Credits.

In safety the full meters and keyboard strip rest after 2.5 seconds. Hold Tab to read the bindings and meters. Settings → Health and breath → Always keeps the meters on. On glass the bag button stays where it was. The small map can be folded without losing Map. Tap the next action for the log or press J on the default bindings. History keeps up to 32 recent entries during the current visit. An unselected contract and the board stay out of the task panel. Active timed events and danger warnings keep their counts and symbols.

Fresh settings have the counter off. Explicit saved values are respected, including the old true value. F3 and Settings → FPS counter still control it. G has no flight action on an ordinary launch. Flight diagnostics require the explicit local developer query. The four dedicated flight walks request it.

### Production checks

| Layout and build | Play and return | At rest | Saved and resumed z |
| --- | --- | --- | ---: |
| Desktop 1440 × 900, `1cabc634c` plus the launcher and tracker changes | Enter on both visits, 104 px loading panel | 124 px bearing, one 250 × 74 px task | 117.15 m |
| Touch 402 × 874, `59b24441a` | Play at y = 729–797 px with two smaller buttons below, 85 px loading panel | 90 px bearing, one 190 × 68 px task | 117.05 m |

Both profiles started fresh. No warning, Fly, frame cost or credit was visible in the recorded launch, loading and play screens. After 6.5 seconds the full meters and action strip were gone. The remaining task said to get into the cable car. Both players opened History, Bag and Map. Desktop also checked the Tab labels, release, G inactive and F3 on and off.

On the portrait return the probe blocked the local entry module through the automatic retries. The explanation offered a 192 × 44 px “Retry from last save” button. After network recovery a tap reopened the title and Play restored exactly the recorded position. The player then walked to the car, tapped Get in and saw Ho. At 0.5 s into the dialogue, the box, Log and Skip were visible and the fixed HUD and touch controls were gone.

The [thumb cases](../../../../../tests/v3/hud-thumbs.test.ts) check both hands through six portrait and landscape combinations, including inset edges. The [damage check](../../../../../tests/v3/hud-damage.test.ts) projects a hit at the measured Zhen lesson. It previously rose to y = 183 px across “Watch the water”. It now clears the bottom of the lesson by 26 px and can use that space once the lesson disappears.

Use `desktop --controls` or `portrait --tour` after the output path to repeat those checks. Remaining browser checks include the repaired landscape layout, `desktop --dev` for explicit flight and `inset --options` and `side --options` for the saved switches. These captures are scripted desktop and emulated touch. They do not establish a novice's unaided purchase or physical-device acceptance.

## V08 · Close market faces

The [market](../../../../../src/night/people.ts) uses four fixed members of the existing 16-person cast for noodles, tea and the two fruit counters. A seller looks up at a new customer for 2.1 s, goes back to work and glances again. The [rig](../../../../../src/crowd/body.ts) aims from the final working pose, so the hand stirring the pot can continue while the head and eyes move. The [crowd](../../../../../src/crowd/view.ts) counts proximity to the player as well as the camera and the projected height. At saturation a visible arrival inside 3 m can displace someone beyond 4 m. The cap stays at six fine bodies. Reserved bodies are local to each crowd.

Before the fix all five [focused cases](../../../../../tests/v3/hud-faces.test.ts) failed. The low windows used a reduced mesh. The 900 px window still used the far material. A closer arrival could not obtain a body and a named body could be assigned twice. Fixing only the allocation left too little independent eye motion when the cook bent over the pot.

The five cases now pass with the real cut and animation. At 331, 402 and 900 CSS px high they check the close mesh and material, an animated hand and head, both eyes aiming within 0.12 radians of the customer and the return to the work. The other cases exercise a full pool, body ownership, disappearance and reuse across crowds. The 21 focused suites ran 105 tests including the M1 phone luggage case. The production build completed at `671acc230` with the three crowd and market files overlaid.

**Still to verify in play.** Repeat the ordinary launch with `desktop --faces` and `landscape --faces` after the output path. Measure cold and saved return in the new build. Check the angled view beside the hat and compare the two fruit sellers as well as the cook. The runner reports texture, detail and identity, and fails on a projected figure within 1.5 m. Projection alone does not establish visual quality. No post-change two-second timing or last-roof result is claimed here.
