# Where a frame's time goes

**Taken while others worked, on 22 December 2026 (row B9a). Open: one run in a quiet hour.**
Expect these times to be too high.

The game timed is the old one, Dead Drop: the walked route of 1,484 m, desktop picture,
1440 x 900, WebGPU, Chrome on the build Mac (Apple M5 Pro). These are milliseconds of the
processor. The graphics chip is not timed. "Busy" is the average of the slowest 5% of frames.

| Milliseconds         | Full speed |      | Half speed |      |
|----------------------|-----------:|-----:|-----------:|-----:|
|                      |     Middle | Busy |     Middle | Busy |
| Main pass            |        6.2 | 10.1 |       11.9 | 27.8 |
| Shadow pass          |        0.8 |  1.2 |        1.4 |  3.2 |
| Mirror pass          |        1.0 |  1.4 |        1.7 |  4.0 |
| Picture effects      |        0.7 |  1.0 |        1.8 |  3.7 |
| Game logic           |        0.5 |  1.3 |        1.8 |  8.7 |
| Physics              |        0.6 |  1.0 |        2.4 |  7.5 |
| Crowd                |        1.1 |  2.2 |        2.4 |  8.5 |
| Streaming            |        0.1 |  0.2 |        0.3 |  1.3 |
| Views, camera, sound |        3.2 |  4.4 |        7.4 | 13.6 |
| **All of these**     |       14.0 | 22.7 |       31.0 | 78.4 |

The middle column does not add up exactly: each line is the middle of its own list.

| Draws                | Middle | Busy |
|----------------------|-------:|-----:|
| Main pass            |    173 |  231 |
| Shadow pass          |     28 |   34 |
| Mirror pass          |     27 |   28 |
| Picture effects      |     18 |   18 |
| **All passes**       |    248 |  311 |

- Full speed: 17,543 frames, with the Mac's load at 35. The draws are from this run, and they
  match three.js's own count in every frame.
- Half speed: 8,281 frames, load 16. A second half-speed run at load 45 gave 38.4 ms in the
  middle and put the parts in nearly the same order.

## What it says

The target is 12 ms at half speed, for 395 draws and the game logic together.

- **Drawing is just over half:** 16.8 of 31 ms, or about 0.07 ms a draw. At that price 395
  draws would take 27 ms.
- **Taking all the logic, physics and crowd away would not be enough.** They are 6.6 ms.
- **Views, camera and sound cost more than logic and physics together,** and no row names
  them. What is inside that part has not been timed apart.

## The order

1. **B9b, share materials and buffers.** It goes at the biggest part.
2. **B9c, join cells and merge bodies.** The same part, and it needs B9b first.
3. **B9d, work off the main thread.** The smallest saving. Time the views, camera and sound
   apart before choosing what to move.

The table cannot say which of B9b and B9c saves more, because it does not split a draw's cost.
B9b is first because B9c is built on it.

## Do it again

```sh
pnpm site
node tools/timing.mjs -- node tools/bench/parts.mjs dist-site/play --slow 1,2 --out parts.json
```

The tool says itself whether the Mac was quiet. To see that it blames the right part, add
`--legs 1 --plant mirror=6`: six milliseconds are wasted in the mirror pass, and show up there.
