# Two swallows over Dragon Gate

**[Play Nine Dragon City](https://raynos.github.io/nine-dragon-clean-room/)** · [How to ride the lantern wind](../README.md) · [Previous crossing](../peal/README.md)

The fruit seller has two empty hooks under his striped awning. His children have each lost a kite. Go up from the brass viewer and steer left for the red bird or right for the jade one. Start steering about a second after takeoff. The umbrella can snag a tail even if you dive straight afterwards.

| First trip | Second trip |
|---|---|
| ![The red paper bird caught on the canopy](red.jpg) | ![The jade bird on a rightward line](jade.jpg) |
| ![A dive below the washing with the red bird](dive.jpg) | ![Both birds under the awning](hooks.jpg) |

Land and press **E** or tap **Return red kite** or **Return jade kite**. Walk back to the viewer and take the other line. The seller can accept the birds in either order. You can also bring them together. The family reward pays once.

![The red and jade outlines meet above the viaduct](cross.jpg)

After the last ember dies, return to the seller for **Watch swallow fireworks**. [Photograph the pair and make a print for the family](../family/README.md).

Each bird in the sky is a set of burning stars. The points start together with different velocities and fall under gravity and drag. The outline makes sense from the roof by the stall. From another angle it opens into a much narrower cloud. [San-en’s examples of shaped shells](https://san-en-fireworks.com/index/products/productse/) informed the effect.

[Watch again and time your photograph](pair/README.md) · [After both returns](return.jpg) · [Touch play, save and Continue](continue.jpg)

## From the hills

| Tenth build · 23284b05a | Eleventh build · b2a9c7d4f |
|---|---|
| ![Old ridges across the sunset](last-then.jpg) | ![Sunlight on the western channel](last-now.jpg) |
| ![Old eastern ridge](east-then.jpg) | ![Dawn enters the valley](east-now.jpg) |
| ![Old hills above the estates](above-then.jpg) | ![Stepped granite ridges and woodland](above-now.jpg) |
| ![Rain on the old hat](cut-then.jpg) | ![Wet cane over the head ring](cut-now.jpg) |

[Matched lenses, hours and weather](conditions.csv) include elevated cameras used only for inspection. The new terrain uses [USGS elevations distributed through Mapzen](https://registry.opendata.aws/terrain-tiles/). Distance compresses beyond the waterfront. The artist’s adjustments lift relief by 15% and turn the western islands up to 14° towards sunset. The playable streets retain their fictional geography. Compare the layers of buildings, open water and headlands in [this harbour view](https://commons.wikimedia.org/wiki/File%3AHong_Kong_Harbour_Lugard_Road%2C_Sunset.jpg).

## Independent review

All three reviewers inspected the same eleventh build. Each sampled the movement and stereo audio in all 19 play recordings, checked the traces, and inspected the additional camera sets. These scores predate the changes to the phone lens, the stall, the ferry geometry and the silver burst.

| Category | Graphics | Motion | Direction | Evidence and correction |
|---|---:|---:|---:|---|
| Photorealism | 6 | 5 | 5 | The seller raises his arm with straight knees and a sharply bent wrist. Move the weight onto the nearer foot. |
| Visual fidelity | 7 | 6 | 7 | A lamp fills the portrait crossing with a flat white patch near 7.5 s. Preserve the housing and its edge at that exposure. |
| Lighting | 7 | 6 | 7 | At the hooks the opening behind the seller is a solid yellow rectangle. Give it depth and put shadows under the steel feet. |
| Materials and textures | 7 | 7 | 7 | The garlic and citrus under the birds merge into continuous ridges. Separate the pieces, vary the skins and darken the gaps. |
| Environmental detail | 8 | 7 | 8 | Both hooks survive a reload. The empty grey ground between the high estates needs connecting streets. |
| VFX | 8 | 8 | 8 | [The portrait crop](edge.jpg) loses wing tips. Both colours stand clear for only six 20 Hz samples before the silver shell. Reframe and separate the reports. |
| Animation | 7 | 7 | 7 | After landing, the folded kite reappears on the peg in one step. Keep the parcel on Tao’s sash until the seller lifts it. |
| Physics | 6 | 6 | 7 | The pullout reaches about 40 m/s². The arm stays almost straight. Let the shoulder and elbow take the impulse and let the clothesline yield. |
| Sound design | 7 | 6 | 7 | Between 44.5 and 46 s the three bursts sound alike. Give the shorter-lived outlines their own crack and trailing hiss. |
| Immersion | 7 | 7 | 7 | The radio anecdote starts over both handoffs. Reserve the reply for the family. |
| Gameplay | 8 | 8 | 8 | The two banks lead to different outcomes. Before contact the red target’s centre is in the desktop view for about 0.20 s. Show the line earlier. |
| Art direction | 8 | 8 | 8 | The red bird can disappear among the sash and orange fish. Give the first turn a stronger silhouette against the sky. |
| Performance | 5 | 5 | 5 | Desktop and portrait boarding account for 21 of 26 long intervals in seven matched runs. Spread character assembly over the walk. |
| Overall wow factor | 9 | 8 | 9 | The stall and the sky tell the same story. Hold the intersection for longer, particularly in portrait. |

## Recorded results

All 19 runs finished at 100 HP. The recordings and 126 additional views produced no page errors or console warnings. The phone runs use Chrome touch emulation at 402 × 874 CSS pixels on a Mac. The games started through Play. The local capture build enables audio in the automated browser.

- [Input routes and timings](runs.csv) include all 15 earlier routes and four new ones. The gate interval covers z = 119.99 to 61 m. Flight intervals cover the ride, with both returns included for the two full trips.
- [Individual callbacks](callbacks.csv) cover seven matched routes. Intervals over 60 ms rose from 19 in 2,822 to 26 in 2,810. Recording, screenshots and browser scheduling affect these numbers.
- A separate dive with GPU timestamps measured median and 95th percentile GPU spans of 7.80 and 12.17 ms on desktop and 6.14 and 9.80 ms in portrait. Overlapping GPU passes count once. The recorded desktop dive peaked at 6.58 million submitted triangles.
- [Silk draws and offers](silk.csv) count actual submissions. No callback was added to the kite itself, which would have changed its occlusion behaviour. [Catch sounds](sounds.csv) give the ten trigger positions, and [handoff samples](seller.csv) give the camera and mesh state at the two hooks. Each full trip registered a single red catch and a single jade catch in that order. Both arrivals offered the correct kite back.
