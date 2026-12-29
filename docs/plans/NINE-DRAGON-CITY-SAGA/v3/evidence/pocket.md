# At arm’s length in Dragon Gate

[Opening walk](firstwalk.md) · [Train checks](coach.md) · [Acceptance walks](../PLAY.md)

## Where the handle went

At 402 × 874 in portrait, walk forward on the first street until the arrow reads 24 m. The lens passes Auntie Seven. Her kettle used to cross the paving alone for part of the pass. The lens already clears anyone between the camera and Tao. The kettle and broom were in the scenery batch, which had no knowledge of the current body or the lens.

The crowd poses a carrier for the next picture. At that picture’s submission, the district uses the new pose once or sends the prop out of sight if nobody is holding it. This order matters. A trial that cleared both slots at the start of each frame passed a wrist check on the CPU and still showed an empty hand in the live view. The test now checks the same submission order as the page. The kettle's top grip sits on the left wrist. The sweeper’s stance and height set the length and angle of the tied broom. Neither needs another mesh or a new draw. The cheap figures in the distance keep their existing cost. The original opaque batch has no grain fade, so a prop is shown while at least half the body remains in both camera masks. That makes the prop switch off before an almost invisible hand can leave it floating in the foreground.

The [hands test](../../../../../tests/v3/pocket-hands.test.ts) measured 10.05 cm of error at the kettle handle before the change. During a turn it now requires under 1 cm at the wrist. Both sweeper grips stay within 4.5 cm of the shaft through forty frames. It checks the outgoing worker, the seated customer's cup pose on the same borrowed body, a second binding and complete release. The city now supplies the existing camera and player priority rule with the player's feet. It can promote a resident near Tao even if the lens is further away.

| Under the handle | Past the lens |
| --- | --- |
| ![At the 26 m arrow, the green kettle hangs from Auntie Seven’s wrist.](pocket/held.jpg) | ![At the 22 m arrow the lens has passed her. Nobody carries the kettle into an empty space.](pocket/clear.jpg) |

On a production build of 16df2095b with the changes from 6de2868f and 8a4bf214d and the city priority change, the portrait input trace recorded 51 pictures with Tao between z = 102 and 90 m. Forty-five included the carrier’s kettle. At z = 98.28 m the instance had full scale. Near z = 94.50 m the lens hid it with the carrier. Compare the [old loose kettle](../../v3.1/first/ownerless.jpg). These pictures are from the `--hands` run. Its extra stops for photographs disqualify it from the timing comparison.

## Who stands next to the tap

On desktop at 1280 × 720, the [One Tap route](../../../../../tools/v3/public-walk.mjs) starts from a staged event warning in The Well. It presses Play, opens the offer and starts the repair. This is a repeatable camera check. The event and starting position were supplied.

| Before the priority change | With the player's position |
| --- | --- |
| ![A plain orange body and cone hat at the foreground of the queue.](pocket/tap.jpg) | ![At the same tap the orange coat has folds, a separate collar and a head with hair.](pocket/served.jpg) |

Both launched views drew 11 residents. During the second visit six had the finer body, the existing maximum. On Continue it was six of ten. All four people sampled within three metres after Continue had a fine body. One at 2.82 m still used a cheaper body in the launch sample. The camera had turned a little between captures. The [priority checks](../../../../../tests/v3/hud-faces.test.ts) cover the swaps without depending on the photograph.

## Storage in an empty market

The renderer compiled the street materials with an empty triangle for each near mesh. The arrays behind those triangles still had the capacity of the entire market. At the opening, the stall cloth, metalwork and paper meshes held no active ranges at any of the thirteen sampled marks. Their backing arrays occupied 1,668,000, 5,870,000 and 592,000 bytes respectively.

The phone now compiles the same materials with three vertices and three indices each. When a real object arrives, its storage grows to fit. Each larger allocation keeps active coordinates, colours, index ranges and free slots. The old geometry is disposed. A separate error on the last removal left its previous index span in use, sometimes all 36,000 indices in the [geometry check](../../../../../tests/v3/pocket-geometry.test.ts). The drawing range now follows the newly returned slot. The test fills, punctures, refills and empties a thousand boxes. There is no change to sight distance, material tier or stall capacity.



## First street to first fight

Fresh profiles on the same Mac used Chrome with WebGPU and a coarse pointer at 402 × 874, DPR 2. The clock starts on entering play. The [input route](../../../../../tools/v3/fight.mjs) uses the current position and mission state to drive movement, dialogue and fighting over 60 s. Renderer memory means `info.memory.total`, in decimal MB. The following are median and maximum samples. They are observations from one run each. Loading, combat and camera timing vary. None measures physical phone RAM.

| Held production version | Samples | MB | Draws | Triangles, millions |
| --- | ---: | ---: | ---: | ---: |
| 16df2095b with street painters | 1,579 | 582.55 / 641.12 | 314 / 505 | 1.89 / 4.61 |
| Same with variable near buffers | 1,591 | 587.33 / 633.73 | 309 / 512 | 1.93 / 4.34 |

The deterministic saving on three empty buffers was 8,130,000 bytes down to 444. The full route still peaked at more than double the 300 MB renderer goal. Around the hatch the first build reported 343.92 MB of attributes, 67.03 MB of indices and 206.81 MB of textures. None of these checks warrants a lower detail tier.

The [meter](../../../../../tools/v3/pocket-meter.mjs) counts live arrays by identity. On the hand route 31,703,400 of 190,456,508 distinct CPU bytes were identical to an earlier buffer of the same type, attribute and length. It compared every byte before calling two arrays equal and skipped comparisons below 4,096 bytes. Equal arrays can have different owners and mutation lifetimes. Their equality alone never authorises sharing. The optional inventory uses the renderer’s allocation map and tracks a buffer once across the main pass, reflections and shadows.

On a local production build served at port 54102 run each command with a new output directory. Only one browser should be open at a time.

```sh
FIGHT_ADDRESS=http://127.0.0.1:54102/one/ POCKET_METER=1 node tools/v3/fight.mjs /tmp/first-minute portrait --minute
FIGHT_ADDRESS=http://127.0.0.1:54102/one/ node tools/v3/fight.mjs /tmp/first-hands portrait --hands
node tools/v3/public-walk.mjs http://127.0.0.1:54102/one/ /tmp/first-tap tap
```

## The missing gallery in One More Cut

A touch pilot continued an earned Normal stair clear into `old-floors` on a local production build at 874 × 402 CSS pixels, DPR 2. This isolates the point where the pilot reaches `g-6`. A separate real render ran for each image. The pilot crosses slightly different amounts of the same landing between captures.

| Before, two metres from Down | After, three metres from Down |
| --- | --- |
| ![Feet over empty space, with the lit corridor and the entire landing missing](pocket/gallery-missing.jpg) | ![The floor reaches the lit corridor and its wooden ceiling, right wall and desk are present](pocket/gallery-landed.jpg) |

Both builds use the published `7db01d2dd` scene and the same Normal [old-floors checkpoint](../../../../../tests/v3/gallery/old-floors.json). The second includes only the change in `src/draw/shared.ts`. These are controlled browser probes on the Mac. Physical phone results and a second human crossing are outstanding.

| During the gallery | Frames observed | Camera and shadow together | Shadow encoded last | Shared tables with mismatched indices | Missing bindings |
| --- | ---: | ---: | ---: | ---: | ---: |
| Original | 130 | 91 | 18 | 91 | 0 |
| Separate table | 133 | 94 | 13 | 0 | 0 |

In original frame 77 the camera put 46 entries into table 429 for the batch. They began `80 87 88 89 90 91`. Before submission, the light wrote 166 entries into 429 beginning `0 1 2 3 4 5`. The floor held his weight throughout. The camera lost its instance addresses. After the change frame 79 used camera table 450 for 43 entries and shadow table 470 for 166. The shadow still came last. The pilot continued to the theatre with both children. The new table costs 784 bytes in this gallery. The geometry, matrices, instance count, direction of the light and culling distance stay the same.

### Repeating the crossing

Serve the production build locally. Use a fresh output path. The optional observer reads the WebGPU instance bindings just before each draw. It leaves player and renderer state to the page. The audit requires a pair of draws and fails on a shared or unbound table. `passes.json` records the slot numbers for each frame. `walk.json` records the pilot, the shots and the counts.

```sh
GALLERY_AUDIT=1 GALLERY_SESSION=nine-dragon-v3-firstwalk node tools/v3/underpass.mjs http://127.0.0.1:54102/one/ tests/v3/gallery/old-floors.json /tmp/one-more-crossing landscape
node tools/test.mjs tests/v3/pocket-shadows.test.ts
```
