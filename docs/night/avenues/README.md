# The streets across the water

Look for the car sliding past the two low buildings at the upper right. The white lights lead, the red lights follow, and the next block catches them through the alley. The lights along the quay stay put.

| Before | After |
|---|---|
| ![The road runs under the apartments](portNear-before.jpg) | ![Light spilling into the roadway between the apartments](portNear-after.jpg) |
| ![Dark blocks and a strip of waterfront](north-before.jpg) | ![A line of lamps and headlights beyond the quay](north-after.jpg) |
| ![The gaps in the city seen against the hills](slope-before.jpg) | ![At dusk the streets trace the curve of the bay](slope-after.jpg) |

The [University of Hong Kong night photograph](https://arthistory.hku.hk/HKinTransition/image_detail.php?id=54853) helped with the difference in brightness between the tall buildings and the roads. In the [daylight view of Causeway Bay](https://hongkongbusiness.hk/commercial-office/news/noah-holdings-relocates-larger-office-in-times-square-causeway-bay) the small roofs, narrow gaps and service buildings break up the ground between towers. The gaps in our city are still conspicuously empty in [daylight](noon.jpg).

## Follow a bus

| 412 seconds | 414.75 seconds |
|---|---|
| ![Cars between two banks of street lamps](late00.jpg) | ![The traffic has travelled about 29 metres](late11.jpg) |

These are two of twelve fixed-camera samples at quarter-second intervals. Find the short flat-roofed building at the top right. A red bus travels left along the street just below it. This view uses a diagnostic camera outside the playable district at (−295, 338, 61) with a 20° vertical field of view. The game clock reads 18:42. The traffic clock advances separately. The camera, rain and daylight stay fixed.

The road builder and the tower builder now follow the same shoreline. Each frontage checks eight points against the two nearest streets. Five roads wind around the shore. The cars and buses are projected onto the pavement at this distance. They run in two directions, with lengths of 4.5 and 10.5 metres and a nominal speed of 38 km/h. They share a speed within a lane. The far bank is scenery.

A map made once from the actual building footprints stores the shade around each block, its height and two colours of shop light. Four samples toward the sun estimate whether a taller building stands in the way. Low windows cast light beyond the wall after sunset. The light falls off over the pavement and yields to the next shop.

## What it costs

The [95 measurements](survey.csv) cover 14 desktop views at 1440 × 900 and five portrait views at 603 × 1311. The runs used the same Mac, with Chrome touch emulation for portrait. Each row records the same lens, view, time and weather through five builds. Each camera had 68 settling frames followed by timestamp queries. We skipped the first two of 19 samples and counted overlapping GPU intervals only once. All runs finished without shader failures or console warnings.

| Build | Desktop median | Desktop mean | Portrait median | Portrait mean |
|---|---:|---:|---:|---:|
| 0 · Previous bank | 1.544 ms | 1.778 ms | 0.996 ms | 1.081 ms |
| A · Roads and traffic | 1.558 ms | 1.730 ms | 1.421 ms | 1.322 ms |
| B · First lighting pass | 1.370 ms | 1.778 ms | 1.477 ms | 1.359 ms |
| C · Shadow trial | 1.799 ms | 1.867 ms | 0.963 ms | 0.990 ms |
| D · Kept | 1.549 ms | 1.842 ms | 0.811 ms | 0.851 ms |

Each cell summarizes the camera medians for whole-frame GPU work. The desktop mean rose by 0.064 ms. Portrait varied too widely to claim a speedup. CPU time, browser presentation, player controls and animation require separate tests. The footprint map adds 4 MiB on desktop and 1.89 MiB in portrait. Building that map took 14.38 and 8.00 ms respectively at the middle of 14 warm runs in Node.

The comparison starts from [e871cb45](https://github.com/Raynos/nine-dragon-clean-room/commit/e871cb459adb5e73aec07ed67fa07531f2c50a02). The right side applies just the four changed drawing files from the [street layout](https://github.com/Raynos/nine-dragon-clean-room/commit/deeb975c680333613f30cfe6c0f2aa09d0b401b5) and [lighting pass](https://github.com/Raynos/nine-dragon-clean-room/commit/79a457ed379ef033b38ea7bb5ca6a942db817b36) on top of that snapshot.

## Which walls reach the screen

A later [visibility pass](https://github.com/Raynos/nine-dragon-clean-room/commit/b8b28d7c9b93cd177360188334d4b12f7c9eb010) selects the facing wall along each axis before drawing. A pitched roof and the bows of the ferries still carry both flanks, since it is possible to see both from one point. The desktop bank went from 56,832 to 42,972 submitted triangles in the same single draw.

The first whole-frame GPU median actually went up, from 1.549 to 1.710 ms in the desktop survey. I checked the draw separately by alternating frames with a single copy and thirteen copies, measuring GPU time over eighteen consecutive sets of four frames per camera. The figures below give the median additional cost per copy. Repeated opaque draws to the same pixels can share GPU work. This measures the effect of extra geometry and gives no baseline for the cost of shading the first copy.

| Camera | Previous | Facing walls |
|---|---:|---:|
| Waterfront | 0.0517 ms | 0.0361 ms |
| North | 0.0542 ms | 0.0524 ms |
| Street | 0.0420 ms | 0.0372 ms |
| Slope | 0.0787 ms | 0.0479 ms |
| Descent | 0.0527 ms | 0.0498 ms |

The lower triangle count leaves room for more detail. These runs do not establish an increase in game frame rate.

[Back to the playable build and films](../README.md)
