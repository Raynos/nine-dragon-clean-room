# The city, designed one District at a time

Jake, 2026-12-18, on the generated city: "an absolutely chaotic mess",
"a maze of alleyways", "the wrong side of the coin". On ten paintings of
the whole city: "there's no way we can build something like that". Never
paint the whole city; nobody plays it from outside.

## What we are making

A dense, stacked, roofed-over city with an undercity and an upper city.
It is not open to the sky. Each District is a beautiful place of its
own, with a few mini zones stacked inside it, and the Districts fit
together.

## The loop

For each District, round and round until it is good:

1. **Ten mockups** from the player's eye, one per mini zone or look
   between zones. The brief is the one behind the mockups Jake likes
   (`tools/mockup/brief.txt`), with a finished one attached as the bar.
2. **Grey, standalone.** The District is built by hand to match them, in
   its real place and height, with rough grey bodies of its neighbours
   round it.
3. **Walk it.** Controller-true climbs and falls, and a stranger's eye.
4. **Ten in-engine screenshots of the grey**, from the mockups' cameras.
5. **Ten mockups again, painted over those screenshots.** Tested on four
   frames: the painter keeps every wall, stair and window where it is.
   So the background is the real city. But paint flatters: West Market's
   maze came out inviting. A District passes on foot before it is painted.
6. **Correct the grey** where the painting is dull or wanted something
   that is not there. Back to 3.

Then the Districts are joined. Links between them are fixed forward.

## Before a District's grey is good

From the audit of 2026-12-18. First its plan and section are drawn, and
its joins to its neighbours are fixed (place, height, width, view). Its
mini zones share one big room where they can. Judge it in night light.

1. **Stranger:** after three minutes, four of five point to the heart and
   both ways out, within 45 degrees.
2. **Route:** two turns at most from the heart to each neighbour, by
   links somebody drew.
3. **Heart:** landmark and way on in sight without tilting the camera
   over 20 degrees.
4. **Stack:** three walkable levels in sight from the heart, each within
   40 seconds.
5. **Roof:** sky under 5% of any of 12 fixed frames.
6. **Purpose:** each mini zone has its own activity; never 50 m with
   nothing to do; side ways pay off and loop back.
7. **Difference:** strangers sort 24 plain grey frames by District, 80%
   right.
8. **Real:** climb and fall tests pass, a neighbour's real shape shows,
   30 fps on a real phone when dressed.

Three rounds at most; then the idea changes, not the details.

## The first slice, levels 1 to 6

| District              | Levels | Mini zones                      |
|-----------------------|--------|---------------------------------|
| Dragon Gate Square    | 1-2    | Covered Road, Temple Court,     |
|                       |        | teahouse, Rim, Lift Hall,       |
|                       |        | Underdeck                       |
| Through-Tower Station | 1-2    | Platform, Concourse, Yard,      |
|                       |        | Inner Balconies, Track Edge     |
| West Market           | 2-3    | Gate Hall, Ramp, Food Deck,     |
|                       |        | lantern loft, Chop Shop,        |
|                       |        | Goldfish Steps                  |
| Eighteen Steps        | 2-4    | Head, Barber's Landing, Bridge  |
|                       |        | House, Long Landing, Herbalist, |
|                       |        | Foot                            |
| Taiping Ward          | 4-5    | Water Gate, Dentist Row, Noodle |
|                       |        | Court, Cut Flats, Laundry Deck, |
|                       |        | Light Shaft                     |
| Dragon Vein           | 5-6    | Pipe Gate, Trunk Shaft, Warm    |
|                       |        | Row, Valve Floor, Gauge Yard    |
| Kite Village (pocket) | 3      | one roof, one side quest        |

Taiping Ward goes first, to prove the loop. Then Eighteen Steps and
Dragon Vein, its neighbours, so the join is tested early.

## The upper city is locked

- The Roofs and the Heights are in sight from below: cleaner, lighter,
  other colours. Shutters, guards and chained gates close the ways up.
- The main quest opens them when the story climbs.
- **Pockets.** Three side quests each take you up to one small closed
  piece: Kite Village at level 3, Tea Terraces at level 7, Cloud Terrace
  at level 10. Each goes up by its own way and comes back by it.
- Finishing all three earns a pass that opens the upper city early. The
  foes there keep their levels.
- Pockets need the no-traps test as much as streets do: a hook, a glide
  or a dive never ends behind a locked gate.

## The old plan in numbers, to be beaten

From `CITY-LESSONS.md`: 25 m of street in sight on average, 4.4 turns
and 3.2 junctions to the next District, 14 of 322 streets 8 m or wider.
Hand-planned streets scored about the same as generated ones. The
generator now only fills solid building behind a designed place.
