# Where a frame's time goes

**Everything here was taken while others worked, on 22 December 2026 (rows B9a to B9d). Open: one
run of each in a quiet hour.** The old game comes first, then [the new pages](#the-new-pages).
Expect these times to be too high.

The game timed is the old one, Dead Drop: the walked route of 1,484 m, desktop picture,
1440 x 900, WebGPU, Chrome on the build Mac (Apple M5 Pro). These are milliseconds of the
processor. The graphics chip is not timed. "Busy" is the average of the slowest 5% of frames.

**Chrome only.** No frame was timed in Firefox or Safari. Six new pages were opened in both engines,
all through WebGL2: WebGPU there is not tested ([TOOLS.md](TOOLS.md#the-game)).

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

The numbers above are the old game's. Its code and this tool, `tools/bench/parts.mjs`, left the
repository on 22 December 2026, so this can only be done again from a commit before that:

```sh
pnpm site
node tools/timing.mjs -- node tools/bench/parts.mjs dist-site/play --slow 1,2 --out parts.json
```

The tool says itself whether the Mac was quiet. To see that it blames the right part, add
`--legs 1 --plant mirror=6`: six milliseconds are wasted in the mirror pass, and show up there.

## The new pages

Two runs of `tools/bench/quiet.mjs`, on 22 December 2026. Processor time in milliseconds, the middle
frame unless it says otherwise.

- **Window:** commit `b22b2c6b`, 05:15 to 05:20, with the other helpers' browsers and tests held
  (`--window`). The Mac's load fell from 34 to 6. Two city testers ran beside the first part.
- **Busy:** commit `dc36cb0f`, 04:45, alone in the timing lock, load 26 to 31.

### The deep street (L1, L6)

`/look/?place=gorge` with people, haze, rain, mirror and the new light, 1920 x 1200, in the window.

| What                            | Full speed | Half speed |
|---------------------------------|-----------:|-----------:|
| Pictures a second (60 at most)  |         60 |         60 |
| Between two pictures, worst     |       16.8 |       16.8 |
| Processor, middle               |        2.2 |        5.0 |
| Processor, 1 in 20              |        2.9 |        7.0 |

- 107 draws and 1.66 million triangles, all passes together.
- "Half speed" slows the page's own thread only. It slows neither the graphics chip nor a worker (B10a
  measured the same sum in a worker: 371 ms and 380 ms). A worker's time has to be doubled by hand.
  On these pages only the light's grids are worked out in one, while the street opens, and that is
  not timed here.
- The street does not start with `&without=steady`.

**How much room there is.** Second window, 22 December 2026, 06:58 to 07:01, commit 16e26572, now 114
draws and 2.32 million triangles. `node tools/bench/quiet.mjs --window --only look`. Three seconds a
step; "holds" is 60 a second with no gap over 17 ms. Steps: 1, 1.2, 1.4, 1.6, 2, 2.5, 3, 4 times the
pixels of 1920 x 1200.

| Street                | Holds at | Next step up         | Load  |
|-----------------------|---------:|----------------------|------:|
| Deep, whole, first    |  2 times | 53.0 a second at 2.5 | 28-22 |
| Deep, whole, last     |  2 times | 52.7 a second at 2.5 |    10 |
| Without people        |  3 times | 45.4 a second at 4   |    11 |
| Without the mirror    |2.5 times | 54.7 a second at 3   | 16-14 |
| Without haze          |  2 times | 56.0 a second at 2.5 | 20-19 |
| Without shadows       |  2 times | 55.7 a second at 2.5 | 12-11 |
| Sunny, without people |  4 times | not tried            |   9-8 |

- **One picture alone** (drawn, then waited for until the chip is done): 11.6 ms at 1920 x 1200, 18.5 at
  twice the pixels. The processor's share in it is 1.9 (4.1 at half speed), and in play it works beside
  the chip. So the chip needs about 9.7 ms at 1920 x 1200, and about 16.6 where 60 just holds: the two
  ways of measuring agree.
- Beside it: the other helpers' browsers, tests and Python were paused. An iPhone simulator drew all
  along (about 0.65 cores of graphics work, 1.5 in all). One Python run used 1.9 cores at the start and
  was gone at the end. The load was mostly dying away, and the first and last reading agree.
- The chip's share before this window (0.7 to 1.8 ms) did not wait for the chip and is void.

**On a laptop: not at 60 yet.** By these numbers the whole street holds 60 on a chip up to about 1.7 times
slower than this Mac's (M5 Pro, 20 graphics cores). How much slower the usual ones are, by one and the
same test, 3DMark Steel Nomad Light, all from Notebookcheck, read on 22 December 2026:

| Graphics chip                 | Points      | Times slower | Page |
|-------------------------------|------------:|-------------:|-----:|
| Apple M5 Pro, 20 cores (ours) |      10,030 |            1 |    1 |
| Apple M5, 10 cores            |       5,221 |          1.9 |    2 |
| Apple M4, 10 cores            |       3,932 |          2.6 |    2 |
| GeForce RTX 3050 4 GB         |       3,903 |          2.6 |    3 |
| Intel Arc 140V                |       3,555 |          2.8 |    2 |
| Radeon 890M                   | 3,198-3,510 |      2.9-3.1 |    3 |
| Radeon 780M                   | 2,869-2,972 |      3.4-3.5 |    3 |
| Snapdragon X1-85              |       2,190 |          4.6 |    3 |
| Intel Iris Xe, 96 units       |       1,283 |          7.8 |    3 |

- Pages: 1 "Apple M5 Pro 20-Core GPU, Benchmarks and Specs" (1244913), 2 "Analysis of the Apple M5 SoC"
  (1144213), 3 "AMD Zen 5 Strix Point iGPU analysis" (868475), each at notebookcheck.net under that number.
- It is another program than ours, so it gives the size of the gap and not our pictures a second. For the
  M1 and M2 no figure of this test was found.
- The earlier "five times slower" was a guess about an iPhone (`docs/v2/SPIKE-WEBGPU.md`).
- **The target:** 60 on a chip 3.4 times slower needs about 4.9 ms of the chip here, against 9.7 today.

### The people of the deep street (R1)

Quiet window, 22 December 2026, 09:21 to 09:25. All states are open at once and stand still, and are
measured by turns, 8 and 9 rounds, at 1920 x 1200. "Picture" is one picture alone, drawn and then
waited for: the middle of the rounds, in milliseconds. "Chip" is that without the processor's share.

| Street                          | Picture | Lowest-highest | Processor | Chip |
|---------------------------------|--------:|---------------:|----------:|-----:|
| New bodies (2fd994af)           |    11.8 |      11.6-11.9 |       1.9 |  9.9 |
| Before (0317232d)               |    11.9 |      11.6-12.5 |       2.0 |  9.9 |
| Simpler skin (`&lite=1`)        |    11.2 |      10.9-11.6 |       1.9 |  9.3 |
| Nobody (`&empty=1`)             |     8.3 |        8.2-8.5 |       0.8 |  7.5 |
| New bodies, second batch        |    12.2 |      11.8-13.3 |       1.9 | 10.3 |
| 6 bodies, the others as figures |    10.5 |      10.3-11.2 |       1.5 |  9.0 |
| No bodies, all as figures       |     9.6 |        9.4-9.8 |       1.3 |  8.3 |

- **All the people cost 2.4 ms of the chip and 1.1 of the processor.** About 2.0 of the chip's is what
  23 bodies cost more than figures in their place.
- The new bodies cost the same as those before. The simpler skin saves 0.6 ms, in every round.
- **The empty street alone needs 7.5 ms of the chip, and the target is 4.9 for everything.**
- Beside it: one Python on one core, an iPhone simulator, load 13 falling to 10. The chip's work and
  the processor's overlap a little, so "chip" is good to a few tenths.

### Mission 1, played pages (22 December, afternoon)

The finished picture of the real game page, drawn again 15 times in a row without the game, 1920 x 1200.
That time by 15 is the slower of chip and processor, here the chip. Everything is taken by turns; the
Mac was busy (load 20 to 60), so only what points the same way in every round counts. No window was
held for the parts.

| Picture (commit 25f29e75)    | Rounds | Milliseconds |
|------------------------------|-------:|-------------:|
| Rocking car, `at=five`       |      1 |          5.7 |
| The same with the new towers |      2 |      6.7-6.8 |
| Zhen's fight, `at=fight`     |      2 |      5.4-5.5 |
| The same with the new towers |      2 |      6.8-7.3 |

- **The new towers cost about 1.6 ms in the fight and 1.0 on the rocking car.** The limit was 1.5; the
  lead let them be switched on. Triangles of all passes in the fight: 0.6-0.8 M before, 1.2-1.4 M with them.
- The processor needs 3 to 5 ms a picture there, giving orders and playing together.

**Where it goes,** the fight without the new towers, four rounds, load 42. One pass is left out at a
time and its last picture stays, so nothing else changes. The whole was about 7.1 ms at that load.

| Pass                               | Costs | Lowest-highest | Rounds |
|------------------------------------|------:|---------------:|-------:|
| Main pass                          |   4.7 |        3.4-4.8 | 4 of 4 |
| Corner shade and haze put together |   1.0 |        0.6-1.5 | 4 of 4 |
| of it corner shade                 |   0.8 |       -0.3-1.7 | 3 of 4 |
| Steady edges                       |   0.4 |       -0.3-0.6 | 3 of 4 |
| Haze, both small passes            |   0.8 |       -0.4-1.4 | 3 of 4 |
| Glow                               |   0.2 |       -0.4-0.4 | 2 of 4 |

The rows overlap, so they don't add up: "put together" contains the two below it that it calls.

**The empty deep street,** two rounds in the quiet window of 15:41, load 25: whole 9.2 to 9.7, without
the mirror 1.5 less in both rounds, without the 128 lamps 0.9 to 2.1 less. Haze and shadows: no
difference that could be told from the noise (0.2 and less).

- Void: the first towers' readings of 15:38. They waited for each single picture, and the browser gives
  that answer only with its next picture, up to 16 ms later.
- Not measured: the new guards, and the owner's window size.

### The walk page (B8c, B8d)

In the window, load 6 to 9.

| Where he runs               | Draws | Frame, full | Frame, half | Draw, half |
|-----------------------------|------:|------------:|------------:|-----------:|
| Houses with rooms           |    33 |         1.1 |         1.9 |        0.7 |
| Towers, far cells that show |    85 |         1.3 |         1.9 |        0.8 |
| Towers, every far cell      |   152 |         1.3 |         2.1 |        0.9 |

"Frame" is all of the page's own work: ticks, body, camera, drawing. On the busy Mac the same frames
took 4.5, 4.4 and 5.3 at half speed.

### The city: from place to place (22 December, evening)

Seconds from choosing a place until he can really walk: the loading picture is gone and a key moves
him. The public page in a new browser, driven by keys. Everybody's test runs were held back both
times, but other programs went on.

| Change of place               | 19:22, load 35 | 19:44, load 60 |
|-------------------------------|---------------:|---------------:|
| The page opens, Stair Street  |            8.9 |           10.3 |
| Stair Street to Night Market  |            9.1 |            9.5 |
| Night Market to the square    |           11.1 |           11.9 |
| The square to Night Market    |              - |            6.4 |
| Night Market to Stair Street  |              - |              - |
| Title to square, first visit  |              - |           15.5 |
| Title to square, files cached |              - |            9.0 |

- One walk each, so a second more or less says nothing.
- The way back to Stair Street is missing both times: the script lost its way, not the page.
- Load is the Mac's own number of programs that want to run.

**Once the street and the market stay standing while he is away** (56df6943), the same walk twice.
This time other test runs went on beside it:

| Change of place               | 20:18, load 80 | 20:55, load 77 |
|-------------------------------|---------------:|---------------:|
| The page opens, Stair Street  |           10.6 |           11.7 |
| Stair Street to Night Market  |           10.9 |            8.7 |
| Night Market to the square    |            9.9 |           13.0 |
| The square to Night Market    |            3.6 |            4.4 |
| Night Market to Stair Street  |            2.6 |            2.8 |
| Title to square, first visit  |           22.7 |           18.2 |
| Title to square, files cached |            9.2 |           11.1 |

- The ways back are under 5 seconds now. A first visit takes as long as before.
- At 20:18 the site answered some requests with an error, so its 22.7 says little.

**First visits on the public page,** nothing cached, before and after the cover lifts as soon as what
is near is drawn and the old place rests on a journey (79266bf9). Seconds until he can walk, one
run each, 1440 x 900:

| Way                          | 21:21, load 77 | 22:22, load 93 |
|------------------------------|---------------:|---------------:|
| Title to the street          |           11.5 |            9.5 |
| Street to Night Market       |           10.5 |           11.9 |
| Title, save in West Market   |           41.0 |           15.3 |
| West Market to square by map |   not measured |            6.2 |
| Back to West Market by map   |   not measured |            2.9 |

- The 41 seconds: the city waited for ground round a place where he did not stand yet, and gave up
  only at its limit of 12 seconds. Three stops timed by themselves before the change: 12.0 each time.
- The last way is not a first visit: he had come from there.

**Memory, not solved yet.** Street and square by turns, in megabytes, after memory nobody holds was
freed. Whatever a visit to the square leaves behind never goes, so the page is loaded anew after six
changes of place. Main as it was at 20:40:

| After change          | Objects | Raw data |
|-----------------------|--------:|---------:|
| 1, on the square      |     344 |    1,290 |
| 2, back in the street |     346 |    1,185 |
| 3, on the square      |     575 |    1,857 |
| 4, back in the street |     571 |    1,666 |

Once the fighting school lets go of the city he leaves (0482b4aa), the same count on main of 21:41.
The cities themselves go now. The raw data hardly fell, and six scenes were still held, so the
page is still loaded anew:

| After change          | Objects | Raw data |
|-----------------------|--------:|---------:|
| 1, on the square      |     258 |    1,240 |
| 2, back in the street |     192 |    1,060 |
| 3, on the square      |     345 |    1,799 |
| 4, back in the street |     345 |    1,632 |

What the whole browser holds, in megabytes, main 4e72e35c (23 December, 00:50), 1440 x 900. "Page"
and "graphics" are the two processes that count; an empty browser has 13 and 19:

| Where he is             |  Page | Graphics | Raw data | Objects |
|-------------------------|------:|---------:|---------:|--------:|
| Square, page just open  | 3,037 |    2,570 |    1,479 |     276 |
| 1, Stair Street         | 2,456 |    2,602 |    1,178 |     262 |
| 2, on the square again  | 4,288 |    3,955 |    1,881 |     412 |
| 3, Stair Street again   | 3,181 |    3,147 |    1,750 |     415 |
| Phone size, square only | 2,616 |    2,112 |    1,199 |     265 |

- Phone size is 390 x 844 with touch, on this Mac, not a phone. Its journeys are not measured.
- A second run, by the browser's own report: from the first to the second visit the graphics process
  grew by 1,315. Ordinary memory in pieces of about 80 KB made up 684 of that, the chip's own
  memory 428.
- The pieces are the browser's own reading of each shader's text. They stay for as long as the page
  holds the shader module, and nothing drawn needs that any more once its pipeline is made. The
  page held about 300 modules. It now lets each go 4 seconds after use (959eb9cd) and makes it
  again from the text when it is asked for.
- Three.js keeps every thing it has drawn, and with it the scene, until that is let go by hand. The
  city does so now when he leaves it.

**The one number to go by** is the square on a fresh page, all processes of the browser together.
The same way again on main 4f8e9ed1 (23 December, 02:38), with all of that in it:

| Where he is            |  Page | Graphics | All processes |
|------------------------|------:|---------:|--------------:|
| Square, page just open | 2,110 |    1,787 |     **3,998** |
| 1, Stair Street        | 1,745 |    1,808 |         3,657 |
| 2, on the square again | 2,856 |    2,372 |         5,325 |

Before that night it was about 5,700 on the fresh page and 8,300 on the square again. 0 page
errors, 0 shaders refused or missing. One run, on a loaded Mac: memory hardly minds that, the
seconds of the two ways (8.0 and 4.0) do.

Once more on main 23aa8402 (23 December, 07:17), after one material for all bodies and the first
district's shapes drawn early. One run, on a loaded Mac:

| Where he is            |  Page | Graphics | All processes |
|------------------------|------:|---------:|--------------:|
| Square, page just open | 1,786 |    2,010 |     **3,906** |
| 1, Stair Street        | 1,807 |    1,882 |         3,790 |
| 2, on the square again | 2,837 |    2,392 |         5,330 |

### Dragon Gate Square before and after its people (23 December, about 07:35)

Before is 1b894cea, now is 4d8edf4d, with people, plants, washing, curtains and the damp ground.
Milliseconds a picture at 1920 x 1200 in the evening, graphics chip included, standing: the middle
of five rounds of 15 pictures drawn in a row. Both pages lay open in one browser and took turns;
the second run opened them the other way round.

| Place | Build  | Run 1 a | Run 1 b | Run 2 a | Run 2 b |
|-------|--------|--------:|--------:|--------:|--------:|
| start | before |    12.7 |    11.3 |    11.1 |    11.3 |
| start | now    |    12.7 |    15.1 |    18.4 |     9.5 |
| stop  | before |    15.2 |    10.7 |    10.2 |    10.2 |
| stop  | now    |    15.0 |     9.5 |    10.4 |     9.5 |

The load was 41 to 51, so these say little: the same build differs from itself by more than the
two differ. The mark of 9 ms at the start was not reached in any turn. Draws at the start are 266
to 271 now and 264 to 272 before. To be measured again when the Mac is quieter.

### Hanging Village (22 December, 19:46)

A picture at 1920 x 1200, graphics chip included: the middle of five rounds of 15 pictures drawn in a
row. "Page" is the processor's share of it. Load 51 to 53.

| Point                        | Picture | Page | Draws | Triangles |
|------------------------------|--------:|-----:|------:|----------:|
| Down the gorge               |     3.8 |  2.9 |    86 |   527,000 |
| Along the first row          |     4.8 |  3.8 |   164 |   898,000 |
| Up from the yards            |     4.1 |  2.6 |   119 |   714,000 |
| From the bridge at New Tower |     3.9 |  2.9 |   107 |   451,000 |

Not timed there: a fight, many people, a phone.

### Dragon Gate Square, the processor alone (22 December, 22:12)

He stands at the start for 10.8 seconds, 1920 x 1200, evening, 536 pictures. Load 94, so the shares
count, not the sums. Milliseconds a picture, each with everything it calls:

| Part                                     |   ms |
|------------------------------------------|-----:|
| All of the page's loop                   | 14.8 |
| three.js drawing the scene               |  9.9 |
| - once for each thing drawn              |  7.0 |
| - of that, values bound for it           |  3.0 |
| - working out where everything is        |  0.9 |
| - what is in sight                       |  0.4 |
| The hero with his clothes                |  2.3 |
| People standing about                    |  1.8 |
| The card table                           |  1.3 |

229 draws and 1.5 million triangles over all passes. The cost lies in each thing drawn, not in
things that never move.

### Districts still closed (22 December, 22:30)

1920 x 1200, evening, main of about 22:00, load 78 to 92. "Drawing" as in the Hanging Village
table, the middle of two. "In play" is the page's whole processor work a picture with the game
going, while he stands still.

| Point                    | Drawing | In play | Draws | Triangles |
|--------------------------|--------:|--------:|------:|----------:|
| Four Towers, road        |     9.5 |    18.3 |   166 |   730,000 |
| Black Streets, stop      |    10.4 |    10.1 |   148 |   740,000 |
| Black Streets, upstream  |     6.1 |     6.4 |   129 |   647,000 |
| Black Streets, shop      |     9.5 |    13.5 |   157 |   735,000 |
| Black Streets, view      |     7.7 |    10.8 |   141 |   614,000 |
| Engine Row, row          |     8.1 |     9.3 |   132 |   546,000 |
| Engine Row, south        |     6.3 |     7.5 |   128 |   496,000 |
| Engine Row, row, noon    |     6.4 |     8.4 |   128 |   536,000 |
| Engine Row, south, noon  |     6.2 |     7.2 |   125 |   492,000 |

The Four Towers' road is the only one that fell below 59 pictures a second: 48.
Their lane is missing: he fell through there, so that run saw nothing of it.

The Four Towers again with their longer road, by their builder (23 December, about 02:00): dev server,
1920 x 1200, load 83 to 90, 6 to 8 seconds at each place. Milliseconds from one picture to the next,
the middle and what 95 of 100 stay under; "thread" is all the page's thread did for a picture:

| Place               | Per second | Middle | 95 of 100 | Thread |
|---------------------|-----------:|-------:|----------:|-------:|
| Arriving            |         57 |   16.7 |      23.4 |   13.1 |
| Road, north end     |         60 |   16.6 |      21.3 |   17.5 |
| Road, from south    |         50 |   16.8 |      31.7 |   17.3 |
| Court               |         59 |   16.4 |      22.5 |   13.6 |
| Lane                |         59 |   16.5 |      22.5 |   14.1 |
| Ballroom            |         59 |   16.6 |      21.7 |   13.2 |

"Road, from south" ran with the profiler on and 2.5 seconds after he was put there, so new materials
were still being built. The browser gives no more than 60 pictures a second.

### The hero, the camera, sound and words

This is what cost 7.4 in the old game at half speed, on a busy Mac. The limit for it is 2. Means, at
half speed, in the window:

| Part                          | Running | Climbing room |
|-------------------------------|--------:|--------------:|
| Camera                        |     0.1 |           0.0 |
| His body, and who is with him |     0.6 |           0.9 |
| Other people, sound, words    |     0.0 |           0.2 |
| Together                      |     0.7 |           1.1 |
| Together, on the busy Mac     |     1.3 |           2.3 |

- Running is among the towers. In the story kit's climbing room he rides on Yun's back, so "his
  body" is two people there.
- **Under the limit.** The biggest part of his body is the cloth of his coat, 0.4 to 0.5.
- The rooms play no music and have no map. Measure again when they are in.

### Drawing (B9b, B9c)

Every draw is counted, shadows too. "Shared" is `src/draw/shared.ts`: one material and one set of
buffers for many meshes. **On the busy Mac.** The window ended after the first line, which took 1.9 at
full and 3.8 at half speed there, so the others will come out lower too.

| What is drawn               | Way    | Draws | Full speed | Half speed |
|-----------------------------|--------|------:|-----------:|-----------:|
| Plain blocks, moving bodies | apart  |   396 |        4.1 |        9.3 |
| Plain blocks, moving bodies | shared |   396 |        0.8 |        1.8 |
| Plan's shapes, 16 m pieces  | apart  |   781 |        8.6 |       20.4 |
| Plan's shapes, 16 m pieces  | shared |   781 |        0.9 |        1.9 |
| Plan's shapes, 64 m pieces  | shared |   189 |        0.7 |        1.5 |
| The same 16 m, WebGL2       | apart  |   781 |       17.0 |       33.7 |
| The same 16 m, WebGL2       | shared |     7 |        0.8 |        1.6 |

- The plan's shapes are the train with the main tower, the great arch, the Red Door and the
  station hall. 35 moving capsules are drawn with them.
- **Sharing buffers is the gain (B9b).** It holds on WebGL2 too, where three.js counts far fewer
  draws because each shared set goes out in one call.
- **Joining pieces further saves little (B9c):** a quarter of the draws, 0.4 less at half speed. The
  page already joins each cell into one piece and gives each building one physics body.
- Not timed yet: the real wall material and the 128 lamps in shared buffers.

### A fight (B9d)

One tick at half speed with a bot fighting, nobody dying. Physics is part of the tick. An earlier run
on the busy Mac, outside the timing lock. In the lock, 12 foes took 1.8.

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

Added up, not measured together, at half speed: the deep street with people and light 5.0, the hero
and the rest 1.1, a tick with 12 foes 1.8. That is about 8 of the 12 allowed. The proof of B9b to B9d
needs one page with all of them, and there is none yet.

```sh
node tools/bench/quiet.mjs                 # all of the above, in the timing lock
node tools/bench/quiet.mjs --only draws    # or look, page, fight
node tools/bench/quiet.mjs --window        # holds everybody's browsers and tests: only on the lead's word
```
