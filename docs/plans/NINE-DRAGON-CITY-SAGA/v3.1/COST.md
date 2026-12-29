# The cost of a finished street

[Graphics plan](../2026-12-29-codex-v3.1-graphics-PLAN.md) · [The first minute](OPENING.md) · [The inherited limits](../v3/CITY.md#the-cost-of-a-street) · [Original phone comparison](../../../v2/SPIKE-WEBGPU.md) · [Car tests](../v3/evidence/coach.md)

**Budget the view the player can reach.** From a stair at the edge of a territory the phone may draw a furnished room, both sides of a street, a bridge, two roofs and open sky over the next district. From the car roof it has to change much of that set while two characters are fighting. The 44.34% of district territory and the subsequent 31.91% of outside channels share one frame, one memory allowance and one streaming system. A territory boundary cannot be a place where the detail runs out.

## What is already over the line

### Two moving viewpoints

A production comparison on city `878defec` turned the same camera and fought the same opponents after an earned Continue. On `bf44bb6ba` the phone still reported four groups falling back to plain boxes. By `16df2095b` the houses and shop bays, sign boards, lift cars and the group containing awnings and stalls were painted. The four warnings disappeared on every repeat. The multiple KTX2 loader warning remained. Both builds used Chrome 159.0.8154.112 with WebGPU, a fresh profile and the local server with caching disabled. The touch layouts were **Chrome emulation** at 402 × 874 and 874 × 402, device scale 2. No physical phone took these measurements.

The following are paired diagnostic runs. Each cell reads **median / highest sample**. MB is a million bytes. Each trial starts at the first playable roof. We took a renderer reading on each animation frame during the pan, pursuit and hits. They cover the whole rendered view, including the city behind the car. The runs are short and the fights vary. There were other changes between these builds. Use an isolated reversal on the same source to assign cost to any one painter.

| Mission and view | Build | Frames | Renderer MB | Draws | Triangles, millions |
| --- | --- | ---: | ---: | ---: | ---: |
| M2 portrait | Before | 176 | 291.2 / 291.2 | 142 / 244 | 1.045 / 1.728 |
| M2 portrait | Painted | 174 | 365.9 / 365.9 | 159 / 283 | 1.085 / 1.804 |
| M2 landscape | Before | 164 | 289.5 / 289.5 | 154 / 240 | 1.280 / 2.002 |
| M2 landscape | Painted | 175 | 366.4 / 366.4 | 172 / 283 | 1.305 / 2.068 |
| M19 portrait | Before | 165 | 391.1 / 401.8 | 200 / 233 | 1.325 / 1.653 |
| M19 portrait | Painted | 157 | 496.9 / 504.3 | 241 / 268 | 1.303 / 1.600 |
| M19 landscape | Before | 170 | 461.1 / 485.0 | 230 / 259 | 1.826 / 1.944 |
| M19 landscape | Painted | 161 | 479.6 / 503.9 | 273 / 301 | 1.849 / 2.054 |

Three consequences for the next build follow.

1. **Keep the painted street.** Even the previous M19 landscape median was 461.1 MB and 1.826 million triangles. Removing the new detail would leave both problems unresolved. The M19 portrait median increased by 105.8 MB while the median triangle count decreased. Audit allocated capacity, live data, texture residency and the overlap of old and new views independently.
2. **The expensive frame depends on where the camera is.** The largest observed painted phone difference against 300 MB was about 204.3 MB at M19 portrait. At M2 landscape the high sample was 2,067,928 triangles, 992,928 above 1,075,000. At M19 landscape 301 draws left only 13 under 314. Those observations came from different frames. The 13 calls cannot be spent repeatedly on every new apartment.
3. **Watch the desktop as well.** A measured desktop M19 run on the earlier build reached 437 draws and 3,428,352 triangles at 1440 × 900. The game can exceed the older targets before the new city is built. Keep the full coach, its doors, moving contact, opponents, attack cues and view of the city in the comparison. Confirm whether these counters include the same passes as the earlier limits before declaring any headroom.

### The first-minute comparison

Start at (−10.30, 250.03, 120.00) with the actual controls. Take readings on the ordinary approach at z about 96 m and 80 m, at Ho, under the hatch, on the rising roof, at the return grapple and at 60 s. Retain the [reverse and missed approaches](OPENING.md#the-openings-other-minute) as separate views. Repeat after arriving from the higher territory. The far side of a wall may be on screen before the street carrying its address.

On 29 December the same two builds took this route in two additional fresh portrait sessions. Play was pressed in each. The camera and combat driver used touch events and visible controls under Chrome WebGPU. The clock starts after ground contact and a 0.6 s allowance for the ready card to fade. Both arrived at the ten-guard encounter during the minute. These runs ended there. Neither claims completion of that fight.

| Mark | Before time and renderer MB | Painted time and renderer MB |
| --- | ---: | ---: |
| Starting square | 0.02 s · 283.6 | 0.04 s · 333.5 |
| Tile wall and passing kettle | 4.03 s · 375.7 | 3.94 s · 436.1 |
| Ramp | 6.62 s · 455.1 | 6.61 s · 501.4 |
| Pail at inspection | 7.45 s · 480.8 | 7.44 s · 536.4 |
| Inside at hatch | 10.13 s · 578.7 | 10.00 s · 623.7 |
| First roof opponents | 12.8 s · 560.6 | 12.8 s · 606.3 |
| Crossing cue | 40.7 s · 501.3 | 39.5 s · 552.3 |
| Other car | 48.3 s · 501.3 | 46.2 s · 552.3 |
| First of the ten | 49.2 s · 504.3 | 47.2 s · 556.4 |
| End of minute | 60.0 s · 440.1 | 60.1 s · 501.8 |

| One minute of animation-frame samples | Before | Painted |
| --- | ---: | ---: |
| Samples | 1,591 | 1,579 |
| Median / peak renderer MB | 540.4 / 585.6 | 582.5 / 641.1 |
| Median / peak draws | 271 / 455 | 314 / 505 |
| Median / peak triangles | 1,825,958 / 4,402,902 | 1,891,421 / 4,611,832 |
| Samples above 300 MB | 1,564 | 1,579 |
| Samples above 314 draws | 258 | 788 |
| Samples above 1,075,000 triangles | 1,483 | 1,517 |

**Start the recovery at the hatch and the first three opponents.** On the painted run the triangle maximum came at 13.48 s, the memory maximum at 13.76 s and the draw maximum at 15.60 s. The three earlier maxima were in this encounter too. A benchmark left idle beside the fruit seller would miss all three. The screenshots, console inspection and automated input make these unsuitable for measuring display frame rate. The [24 m kettle pair](OPENING.md#the-kettle-at-24-metres) exposes a visual error on this very route. Require its repair while reducing cost.

At the hatch the renderer attributed 343.92 MB to attributes, 67.03 MB to indices and 206.81 MB to textures on the painted version. On the previous version those figures were 328.64, 66.21 and 178.57 MB. Trace the extra 28.24 MB of texture storage to format, owner and mip use before changing sampling. Compare the crowd, its equipment and the car's own assets against the temporarily overlapping districts. The 585.6 MB earlier peak establishes the scale of the work even without the four painters.

The CPU-side inventory gives a concrete starting point. At the sampled marks the painted fronts used up to 256,508 and 170,976 reserved vertices in their first two 262,144-vertex shared blocks. Each block's attribute and index arrays totalled 8.91 MB. Keep capacity for both workloads. By contrast, at the marks where the three near buffers appeared, the stall cloth, metalwork and wall paper buffers held 1.668, 5.870 and 0.592 MB respectively with no live ranges recorded. Recheck between marks and in the market. Defer or reuse empty reservations first, warm the required materials independently and measure the cost of the first real use. The inventory is a clue to allocation pressure. It measures neither a guaranteed 8.13 MB saving nor all device memory.

### What to measure together

| Cost | Inherited reference | Same-build evidence to attach |
| --- | --- | --- |
| Frame cadence | 60 fps, about 16.67 ms per presented frame | Frame-time sequence, median, p95, p99, worst continuous second and count of frames above 33 and 50 ms. Show CPU preparation and actual GPU work separately. A callback arriving does not establish a presented frame. |
| Whole frame on desktop | 395 draws and 2.65 million triangles where the old counts are comparable | The open-zone pair was 395 and 2.8 million. The graphics reference was 600 and 2.65 million. Keep raw values, shadow and effect passes, and the mapping used for the tighter comparison. |
| Whole frame on phone | 314 draws and 1.075 million triangles | Same backend, render target and view. Capture the busiest frame, highest upload frame and most expensive turn. Keep the raw peaks even if the median is low. |
| Memory | Renderer 300 MB, page 700 MB, process peak goal 1.6 GB | Plot each on the same time axis with load, first view, room overlap, flight, exit and return marked. They can count the same allocation. Never add them as independent costs. A configured cache limit does not certify residence. |
| Streaming | At most two frames over 33 ms on the matched Well lap. No repeatable transition over 50 ms or visible unpainted interval. | Cold and warm traces including decode, main-thread preparation, GPU upload and first visible frame. Deliberately reverse before a request returns. |
| Added content | Older allowances of 8 MB per new district, 1 MB extra per opened part, 60 extra draws and 400k extra triangles remain bounded by the whole frame | Count compressed delivery, decoded arrays, mip levels actually kept, instanced data, collision, navigation, animation and simultaneous old and new sets. Reuse is measured by distinct resident resources. |

When any dimension starts above its allowance, recover that deficit on the current route first. A change that spends fewer draws while increasing the existing memory or triangle excess needs a second pass. Keep an explicit open row for every remaining excess. No district can buy a pass with the average of its cheapest rooms.

## Where to recover cost

### 1. Attribute the peak before changing detail

At each camera mark, collect the renderer's totals for geometry attributes, indices, textures, render targets, uniforms, shader programs and other tracked buffers. Check the actual keys available in the current backend. Separately list unique CPU arrays by owner, including hidden and detached objects. Match each occupied range to its allocation. A material drawn twice may share one buffer. A geometry with no live triangles may still hold its entire reservation.

Compare the first approach, reverse, next street and second arrival. Fold in the time between requesting a room and its last visible frame, the previous room's last use, the oldest pending upload, and the peak simultaneous memory. Attribute the overlap to actual object identities. Record an unknown remainder if the renderer cannot account for it. Keep GPU captures used for attribution apart from timing runs.

### 2. Reuse the phone's working space

- The [front painter](../../../../src/zone/city/painters/fronts.ts) currently halves the near capacities on phones. The wall pool can still reserve 280,000 vertices and 150,000 triangles on first use. The [pool](../../../../src/fronts/pool.ts) allocates on the first piece and can retain a sparse allocation after the tile leaves. Measure used vertices, indices, holes, longest contiguous need and upload volume for each skin. Start with compact phone pages, grow only on observed pressure and keep a complete lower-detail form visible until all parts are ready. Prefer reusing a freed range to copying an active mesh.
- The [shared mesh allocator](../../../../src/draw/shared.ts) defaults to blocks of 262,144 vertices and 393,216 indices. The front painter also has a separate bars set. Count what is live in each before assigning a smaller first block. Simulate a large shop opening, several adjacent windows and the cold reverse. Reject a smaller block that creates repeated extra draws, a visible missing pane or constant reallocation.
- [Stalls and wall objects](../../../../src/zone/city/painters/things.ts) reserve space for the nearby object plus a wall allowance. On phone the near solid limit is 50,000 plus 70,000 vertices. Count wall-only, market-only and simultaneous cases. Keep rare, large pieces out of the permanent empty reservation. Preserve the first detailed frame when a person steps from the booth to the room behind it.
- Keep material variants for wear, reflected colour and local stories on shared sheets. Check [picture decoding](../../../../src/look/pictures.ts), [scan loading](../../../../src/look/scans/scans.ts) and [worker retirement](../../../../src/draw/idle.ts) together. Match format, device support, colour space, mip range, sampler and lifetime before merging resources. Share a decoder only if both callers can use it safely, including cancellation, wake-up and retries after a failed decode. Measure the workers before and after. A warning disappearing by itself is no saving.

### 3. Spend geometry where movement reveals it

Mark every silhouette, ledge, aperture, shadow contact and moving part in the paired view before removing triangles. Start with sealed backs, duplicate coplanar surfaces, empty index ranges, subpixel bevels inside an unbroken silhouette and surfaces fully behind opaque masonry. Replace distant repeated structure with measured coarse geometry carrying the same sky holes, depth, local light group and change of state. Do a slow side step and a fast turn under it. A painted horizon that breaks parallax when the car passes fails.

Around a right-angle alley, load the depth behind the turn while the approaching wall is still visible. Look through windows and open doors as well as along roads. Above a street, look across to higher and lower decks before touching down. Keep the old complete view until the next complete view can take over, using one coordinated handoff for bars, glass, cloth, wall and sign. Reverse during that handoff. Neither an exposed grey box, a glass-only building, an extra wall across the door nor a burst of duplicated geometry is acceptable.

### 4. Protect what a person can use

Retain every cue for a real action, from the visible rung to the sleeve that proves someone is at the night window. At the working distance preserve text strokes, the opening behind the shutter, the goods on the board, lift alignment and the face answering. In the middle distance keep the room's light, the moving silhouette, the right colour and the way in. In long views maintain the identifiable roof, structural attachment, dark gaps and local pattern of occupied floors. Match states across views. Smaller cloth folds can merge into a larger fold. An open stall cannot become a blank brown block.

Test the same occupied route on both tiers. The equivalent phone footage must show the same keeper, stock, door state, standing place, clue, payoff and way out. Do not reduce the room count, people with appointments, sign coverage, usable geometry, fall protections or range at which the next required action becomes readable. Avoid broad fog, black windows and forced camera cuts as substitutes for the missing view.

## Running the comparison

1. Freeze the candidate and asset versions, save or fresh start, hour, weather, route, camera inputs and output size. Keep separate runs for normal uncontrolled population variation. Identify the renderer, actual internal pixel count, display scale, browser, OS, device, power mode, initial temperature or thermal state when available, charging state and battery. Record unavailable measurements as unknown.
2. Capture picture evidence on the ordinary build. Use a separate measurement run with camera marks, then a timing-only run with no capture, overlays or expensive per-frame inspection. Do at least three matched pairs. Alternate which build goes first. Hold resolution and state fixed, restart for cold reads, then isolate warm repeats and re-entry. Repeat the old and new path on the same device and include variation across pairs.
3. On the reference iPhone 17 Pro in Safari have a person walk in portrait and landscape. Repeat on the weakest supported real device available and identify it. Turn while moving, rotate in the cabin, open a room under load, leave it, suspend, resume and re-enter. Verify metal work, lit glass, faces, signals and text as well as frame pacing. Use a separate fallback run where the backend is supported. Inspect the shader and light cost there independently.
4. Keep one continuous hour on the busy route. Include the full cable ride, return grapple, night crowd, bowl run, ring, blackout fight, Well lap, highest connected descent, reverse climb, occupied room and the first street again. Compare the first and last ten minutes under equivalent load. Record changes in thermal state, memory, responsiveness, crashes, lost input and reloads. A separate hour waiting in conversation tests foot stability and cannot replace this route.
5. Cut the connection during a new room or district request. Reverse direction, restore the connection, switch orientation and arrive again. Check the doorway, character and save on both visits. No fall through an exit, jump in controls, missing face, unrecoverable load, unexpected repaint of a completed task or visible switch to bare boxes.
6. Retain a row for each measured route and device with the build, exact location, baseline, peak owner, change, paired results, weakest view and open discrepancy. Re-run the most expensive first-territory and exterior views together after each shared change. Before archive, attach the real-device evidence and independent visual judgments to the very same build.
