# Where a frame's time goes

**Everything here was taken while others worked, on 22 December 2026 (rows B9a to B9d). Open: one
run of each in a quiet hour.** The old game comes first, then [the new pages](#the-new-pages).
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
  them. On the new pages this part is small: see below.

## The order

1. **B9b, share materials and buffers.** It goes at the biggest part.
2. **B9c, join cells and merge bodies.** The same part, and it needs B9b first.
3. **B9d, work off the main thread.** The smallest saving. Measured since: not worth it yet.

The table cannot say which of B9b and B9c saves more, because it does not split a draw's cost.
B9b is first because B9c is built on it.

## Do it again

```sh
pnpm site
node tools/timing.mjs -- node tools/bench/parts.mjs dist-site/play --slow 1,2 --out parts.json
```

The tool says itself whether the Mac was quiet. To see that it blames the right part, add
`--legs 1 --plant mirror=6`: six milliseconds are wasted in the mirror pass, and show up there.

## The new pages

All at half speed, in milliseconds, with the Mac's load between 33 and 51.

### Drawing (B9b)

Every draw is counted, shadows too. "Shared" is `src/draw/shared.ts`: one material and one set of
buffers for many meshes.

| What is drawn                       | Draws | Apart | Shared |
|-------------------------------------|------:|------:|-------:|
| Plain blocks and moving bodies      |   396 |   7.6 |    1.6 |
| The same, cells coming and going    |   396 |   9.5 |    1.8 |
| The plan's shapes, in 16 m pieces   |   623 |  13.9 |    1.6 |

- The plan's shapes are the train with the main tower, the great arch, the Red Door and the
  station hall. 35 moving capsules are drawn with them.
- One shared material without shared buffers saves little: 6.3 of 7.6.
- Not timed yet: WebGL2, the real wall material, the 128 lamps.

### The hero, the camera, sound and words

This is what cost 7.4 in the old game. The limit for it is 2.

| Part                                 | Middle or mean | 1 in 20 |
|--------------------------------------|---------------:|--------:|
| Camera                               |           0.08 |     0.3 |
| His body, running                    |            1.2 |     1.7 |
| His body, in the story kit's rooms   |     1.3 to 1.7 |     2.8 |
| Sound                                |           0.08 |       – |
| Words on the screen                  |     0.1 to 0.3 |       – |

- Together 1.4 while running and 1.6 to 2.1 in the kit's rooms, so the 7.4 is gone. In the kit's
  carrying rooms "his body" has the people he carries in it.
- Over half of his body is the cloth of his coat, 0.8.
- The rooms played no music and had no map. Measure again when they are in.
- The other people in those rooms cost 1.3 more. That is the crowd's budget (R1).

### A fight (B9d)

One tick with a bot fighting, nobody dying. Physics is part of the tick.

| Foes awake | Middle | 1 in 20 | Physics |
|-----------:|-------:|--------:|--------:|
|          1 |    0.6 |     1.1 |     0.1 |
|          6 |    1.2 |     2.3 |     0.2 |
|         12 |    1.5 |     3.1 |     0.2 |
|         24 |    1.8 |     3.5 |     0.1 |

**So B9d should wait.** Moving this off the main thread would save 1 to 2 ms of 12, and every blow
would then wait for an answer from the other thread. Look again if the falling buildings (B10), the
crowd or a boss push a tick over 4.

### Does it fit?

Added up, not measured together: drawing 1.6, the hero and the rest 2, a tick with 12 foes 1.5. That
is about 5 of the 12 allowed. The crowd, the light, the real materials and a falling building are not
in it. The proof of B9b to B9d needs one page with all of them.

```sh
pnpm next --port 47361
node tools/timing.mjs -- node tools/bench/draws.mjs http://localhost:47361/draws/ \
  --ways own,shared --five --cut 16
node tools/timing.mjs -- node tools/bench/new-parts.mjs page \
  "http://localhost:47361/kit/?room=climb&bot=well"
node tools/timing.mjs -- node tools/bench/new-parts.mjs fight \
  "http://localhost:47361/yard/?play=dummy&bot=1"
```
