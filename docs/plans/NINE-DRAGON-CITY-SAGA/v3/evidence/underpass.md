# V08 · The stair below Red Door

[The only stair](stair.md) · [City surfaces](../CITY.md)

## In the built game

**One descent on desktop.** [The sergeant charges](underpass-charge.jpg) after the second drop. The wall, brackets, riser and iron edge have come down with the stair. Ren has room to hold Stop, hit back and [run down the inner flight](underpass-descent.jpg). The fifth defeat was direct, with 191 of 191 health left. The stair took 42.70 mission seconds on the second desktop run.

![Running under the lamps towards the break in the gallery](underpass-gallery.jpg)

On reopening the save that run earned, Ren ran [through the last two bays](underpass-desktop-gap.jpg) and jumped from local z 21.31. The first grounded sample on `e-top` was at 5.67 s on the house clock, 0.32 s before the landing photo. On [the second turn](underpass-turn.jpg) a lamp cord passed in front of Ren. The neighbouring stair wall is mostly out of frame on this approach. [At the beam](underpass-rescue.jpg) both children are distinct and the head-on end of the beam reads as a plain brown square. It is the loose load drawn by [the kit](../../../../../src/kit/apart-view.ts). The rescued pair overlap Ren in [the last turn to the wash yard](underpass-court.jpg). The game reported both children present through to the exit.

Each check below used Chromium with WebGPU under `/one/`, level 6 on Normal, difficulty multiplier 1. The build was pinned at `7db01d2d`. Desktop stair 1280 × 800, gallery 1440 × 900. Both phone layouts were emulated with a coarse pointer, DPR 2 and the phone renderer. Each page used the real controls and a fresh local profile. The image readings below come from play and are independent of the seeded combat test.

| Last stair attempt per layout | Direct defeats | Drops | Parries / Stops | Hits / falls | Camera |
| --- | ---: | ---: | ---: | ---: | --- |
| Desktop, 30 cuts | 5 | 2 | 8 / 7 | 0 / 0 | Clear for both waves and the charge |
| Landscape 874 × 402, 16 presses | 1 | 1 | 3 / 1 | 1 / 1 | One blocked ray, counted as 0.25 s |
| [Portrait 402 × 874](underpass-portrait.json), 172 presses | 4 | 2 | 8 / 6 | 4 / 0 | Clear rays, 1.68 s with the attacker out of frame during a warning |

| Gallery on a separate page | Source of the save | Inputs | First grounded on `e-top` | Last house time | Result |
| --- | --- | --- | ---: | ---: | --- |
| Desktop | Desktop stair above | 26 key presses | 5.67 s | 37.70 s | Both rescued, theatre |
| Landscape | Earlier desktop stair | 5 touch presses | 5.92 s | 37.77 s | Both rescued, theatre. [Missing floor at the jump](#the-missing-house-on-the-published-build) |

The [stair lens readings](../../../../../tools/chain/lens.mjs) showed no blind hits. The monitor casts four rays a second. A clear reading can still miss a lamp or a cord between samples. No fall during either gallery run. The portrait stair reached the time limit. There was no portrait gallery page. Independent review, a physical handset and a continuous run from the beginning of the mission remain open.

### Portrait at the wall

On the first [pair of shields](underpass-portrait-shield.jpg) the warning and Stop instruction were clear. By the [first charge](underpass-portrait-charge.jpg) Ren had taken two hits. The sergeant began charges 16 and 19 off screen at 43.18 and 57.27 s on the fight clock. On the latter the next sample with the sergeant in frame was at 58.88 s, only 0.73 m away. He struck at 59.22 s. Both ram hits and both earlier shield hits occurred with the attacker in frame. The time out of frame before impact still matters.

From 60.20 to 138.45 s the samples placed Ren at (104.20, 216.21, 32.65) and the sergeant at (105.25, 216.21, 32.62), 1.05 m apart next to the upper landing wall. There were 119 more attack taps and no new warning. [The last frame](underpass-portrait-end.jpg) shows a one-point cut. Ren had 31 of 191 and the sergeant 143 of 449 when the 152 s page allowance ended. This tactic did not finish the fight. The input run kept cutting from close range. It did not try stepping away. The nearby sergeant and the distant lost sergeant below are separate failures.

## Starting view

In the built game at `0288f04b2`, a level 6 player on Normal came down the stair with five direct kills, two drops and no falls in 52 mission seconds. The desktop run used ordinary keyboard input from an earned save. The lens log recorded 1.50 seconds of blocked rays during the first exchange and no unseen warnings or blind hits.

[The charge](underpass-before-stair.jpg) shows the bare return wall and blocks that meet at a corner in midair. [Running under the moving rooms](underpass-before-gallery.jpg) shows a 20 m strip of concrete with four lights whose cords end in the air. In the actual house meshes, ten lamp hooks lack a support within the radius of the fitting. All 50 steps, including the six outer panels that break away, lack a raised grip. The version with painted furniture starts at 174 movers and 102,922 triangles.

## Design and values

- **§5.9** · Carry the two stair hooks on wall brackets. Fit iron stringers 110 mm wide under the half-metre treads. Give the gallery lamps crosspieces on the joists and the old stair lights arms running to the wall.
- **§4.8** · Seat a 20 mm slip strip in each tread with about 4 mm showing. Leave the worn centre quieter than the 150 mm ends. Turn the tiled skirting with the run of the stairs.
- **§4.9** · Vary replacements, exposed fittings and boards by piece. Leave the house's random sequence alone.
- **§5.11** · Run a water riser past the tenement's shared meters and the theatre workers' drying things. Keep wall fittings shallow. Give the back of the landing, neighbours, broken overheads and old rescue turn the same attention.

The two 1.6 m drops separate the outer stair panels from the inner flight. The gallery ceiling moves away from its wall. Keep the hardware on its own moving piece. Preserve the open edge, the 2.33 m throat, the hole through the brick and the light that shows the way across. Keep the existing camera, combat and physics. Look for detached parts, shimmering surfaces and a lost silhouette during the charge and the running jump.

## Where the first attempts went wrong

**Start in the corridor.** An additional desktop run on a working build used the mission's [key helper](../../../../../tests/one/m6-keys.ts) from an earned `corridor` save. It reached [the switch on the bottom corridor](underpass-cable.jpg) around x 99.7, y 222.8, z 32.9. It did not get through before the 165 second limit. The helper also steers the view. I excluded that run from the live stair and lens results. A direct replay from the earned stair save does not prove uninterrupted passage from the corridor.

**Wait at the edge.** [The sergeant starts his charge](underpass-edge.jpg) on the first landscape pass. After the second drop Ren stayed at the lip of `d-top`, at (1.71, 0.03, 1.18) in the frame of the tilted stair. The sergeant stopped at (4.74, −1.72, 0.67) beside inner tread `d-i-5`. Its outer edge is z = 0.4. The adjacent panel `d-o-2` was already gone. He repeatedly wound up and struck without reaching Ren. At 128.25 s on the fight clock the game counted foe 17 as `lost`. The gallery opened. The run failed the five direct defeats check.

On the next attempt the player walked back towards the middle of the intact landing while the second drop was moving. That run took 66 trusted touch presses, 11 parries, nine Stops and four hits. All five were defeated directly. There were 0.75 s of blocked camera rays in the earlier shield fight, zero in the charge, and no blind hits. The scratch launcher reported a shell error after recording the result when its archive path was edited during the run. The browser had closed and the port was free. Keep this as a comparison of two positions. The cause of the lost guard is still open.

**Dodge from the landing.** On the first desktop pass at `7db01d2d`, Ren broke [the first pair of shields](underpass-shields.jpg) and fought through [the first drop](underpass-first-drop.jpg) and the second. At [the sergeant's Slide prompt](underpass-dodge.jpg), Ren was near the centre of `d-top`. At 42.17 s I sent direction and Shift towards the sergeant, 3.14 m away. The game registered a dodge and zero Slides. At 42.45 s Ren was over the missing `d-o-1` panel, beyond the inner tread. He took 23 damage from the fall at 42.98 s and [returned to the landing](underpass-back.jpg). The first four enemies had been defeated directly. I kept the controls and timing on later attempts and chose the other taught answer to the ram, holding Stop.

**Let the shield hit from the side.** On the first 874 × 402 run of that build, the second guard stood [between Ren and the rail](underpass-side.jpg) as the first pair split up. The script tried to cut through every fourth warning. When that guard struck after the first drop, Ren went from z 33.20 to 35.61 in half a second. A fall registered at 19.82 s, after 16 touch presses, one direct defeat, three parries and a Stop. Subsequent attempts tried to guard every visible warning.

**Release the stick to jump.** A standing jump during the desktop baseline and the first landscape jump after a run both reached [the lower turn](underpass-short.jpg). On the latter Ren was still on `g-7` at z = 20.89, lifted the moving thumb and tapped Jump. He landed on `e1-turn` at height 6.63 m in the house, two storeys below the required `e-top`. His fall counter still said zero. The check requires the quiet on the upper landing, then the rescue and theatre.

**Watch the first bay.** One [landscape frame](underpass-vanish.jpg) at 1.98 s, on `g-0`, shows the character and wallpaper over empty space. The floors, beams and walls are present in the adjacent captures on the turn and farther down the gallery. This was the phone tier in Chromium on WebGPU. The isolated frame does not establish how long the loss lasted or why. I added two more samples around it. The next landscape run showed the full gallery at 2.05, 2.18 and 2.53 s. The moving thumb stayed on the stick, a second thumb tapped Jump and Ren stood on `e-top` at 6.35 s. Both children made it to the last flight.

## The missing house on the published build

The separate [landscape walk](underpass-landscape.json) at `7db01d2d` used the original earned `old-floors` checkpoint. It reached the theatre with both children and no falls on Normal, through five trusted touch presses and zero keyboard presses. [The first bay](underpass-landscape-under.jpg) held, including the slab under the eastern houses. But the moving house disappeared again on the run to the jump. The cast, wallpaper, fixed wash room and neighbours were still in the picture. No page exception fired.

| Capture | House time | Feet | Renderer calls | Triangles | Batched draws |
| --- | ---: | --- | ---: | ---: | ---: |
| [Under the lamps](underpass-landscape-open.jpg) | 3.77 s | `g-4` | 293 | 932,778 | 28 |
| [Floor missing](underpass-landscape-gap.jpg) | 4.67 s | `g-6` | 301 | 930,404 | 166 |
| [Across the jump](underpass-landscape-old.jpg) | 6.28 s | `e-top` | 87 | 430,975 | 17 |

The mesh named `Shared • what moves in there` reported visible with 174 instances at all three readings. The last column is its `_multiDrawCount`. The reads precede asynchronous captures. A high count near a missing frame is a clue only. On `g-6` the measured feet were at (116.648, 213.030, 54.902) and still grounded. The second thumb jumped from `g-7` at local z 20.88 and reached the upper landing. The visual failure remains open.

The [phone comparison](../../v3.1/COST.md) also needs attention at the **first** bay. At `g-0` this run read 334 renderer calls and 943,853 triangles near 1.93 s, then 326 and 942,829 near 2.08 s. The earlier working copy read 328 and 933,523 near 2.05 s. Both peak readings exceed the 314 draw comparison. These are total scene counters during play, including other passes. They cannot identify the owner of that cost or measure sustained presentation. This is a separate issue from losing the house at `g-6`.

## Follow the water

The riser beside the scarred wooden rail supplies the meters and valve on the high landing. A practice crane in gold and white and the wet hems clipped to the wall turn up again among the grilles, repaired shutters and rehearsal coats of the long wash gallery. Each of the eight bays has its own use. The side facing the void has a drain. At the jump the drain ends, the brackets finish under the lip, and there's daylight before the next strip of tile.

From the first landing of the old house the brick refuge used to open onto a blank shelf. Across the gap a coat now hangs at the sink above a towel drying on the iron rail. The two posts and raking braces holding up the floor are visible again on the last turn, beyond the two children. The pipe leads back past three drying lines to the tanks on the lower roof. Their feet stand on the existing 0.60 m roof. The wood strip between x 12.4 and 16 remains the way out.

Looking back from the second flight showed the bare concrete end of the neighbouring service wing at x −18.58. Its half landings now alternate across ten floors, right around the end of the wall. The roof has a drain and repaired sheets. Looking out from the gallery gave a less obvious fault. A ray from the landscape camera through the bottom of the nearest eastern block met a flat underside at y −1.91 m, with the rock far below at −128 m. Four buildings over that cut now rest on braced towers. The supports are omitted when the buildings are absent.

## How to walk it again

Use the built game under `/one/` and a level 6 Normal save earned at `one-stair`. [The stair input run](../../../../../tools/v3/stair-play.mjs) describes the shield and ram responses. For these captures I used a private copy with the session name changed, the entry shot at 1.1 s, extra shots when the two drops began and on the descent, and the following footwork before the check for an empty stair. The second drop removes the last outside treads. Walk to the middle of the landing while it moves, then release the controls.

```js
if (report.drops === 2 && s.moving) {
  const back = { x: 105.56, z: 32.47 };
  if (Math.hypot(back.x - s.pos.x, back.z - s.pos.z) > .42) await walk(s, back);
  else await free();
  continue;
}
```

For the later attempts, omit the `missed.add` line so the player tries to answer every visible warning. Keep the shield reaction delay of 0.35 to 0.45 seconds. For the ram keep the wait of at least 0.95 s and the 3.2 m limit, then always use `await press(s, 'parry', .8)`. This holds Stop even if the prompt offers Slide. The guard can still land a hit.

Keep the storage written by the game on reaching `old-floors` as `{ "kept": { … } }`. [The gallery input run](../../../../../tools/v3/underpass.mjs) reopens that save on an empty shelf. Pass it the local address, save file, fresh output folder and `desktop`, `portrait` or `landscape`. It walks out under the lamps, takes the running jump with the stick still held, waits for the conversation, then walks the four flights. On the third turn it holds Stop on the beam and checks that the children accompany Ren on the fourth. The goal is the saved `theatre` beat. The two halves of this check use separate page loads. Neither changes the camera, health, time or positions.

## Geometry and cost at `7db01d2d`

The isolated build uses the published tree at `7db01d2dd729bb7783dffcb4ed1f43df035d8c37`. For comparison with later work on retiring combat listeners, this version has the earlier `roof.ts` (6bfd89d1), `fall.ts` (2e6e9aeb), `stands.ts` (fdca210b) and `ears.ts` (3aa9fe80). These are the file object IDs. A new page for each checkpoint cannot measure accumulation over repeated in-page retries.

All final staircase and gallery pages, including those played after `2dafa349c` and `45dca72b7` landed, used that same archive. The four corresponding files at `34f7bf2b4` had changed to 4095a32f, 20f7acee, d5d1901c and f74b9798. The pictures and counts here predate those changes.

The [geometry checks](../../../../../tests/v3/underpass.test.ts) inspect actual triangles. Pulling the roof away before looking for a fitting rules out a bracket on the wrong wall. During both drops the tests follow the stair pieces, including the six panels that must take their ironwork away with them. They also inspect the 50 grips, eight gallery bays, tank feet, pass, western return and four eastern supports. The original meshes lacked supports for ten lamp hooks, raised grips on 50 steps and the wall fittings in all eight bays.

| Existing mesh | Before | After | Added triangles |
| --- | --- | --- | ---: |
| Painted house | 174 movers, 102,922 triangles | 174 movers, 137,400 triangles | 34,478 |
| House with fallback furniture | 177 movers, 123,859 triangles | 177 movers, 158,337 triangles | 34,478 |
| Fixed ground, painted city | One court | Same ground mesh | 9,812 |
| Fixed ground, fallback city | One court | Same ground mesh | 8,594 |

These are construction counts. A view draws only part of the house and also includes the cast, the town and other passes. The change adds no light, collision, physics body, frame callback or independent mover. [The existing stair tests](../../../../../tests/v3/stair.test.ts) got all 30 seeded players through on Normal, 28 on the first attempt and two on the second. Their continuous descent checks sampled seven frames at each of the three aspect ratios, zero blocked or hidden.

The [mission](../../../../../tests/one/m6.test.ts), [save](../../../../../tests/one/m6-save.test.ts), [city mission](../../../../../tests/one/one-more-cut.test.ts) and geometry suites passed together, 52 checks across four files. The mission suite logs the C7 and C8 timeout fallback during its run. This exercise did not verify film playback. Filtered types passed for the three source files and the geometry test.
