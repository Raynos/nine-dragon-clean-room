# The city: brief for the designers

**Read `ONE-CITY.md` first.** The three layouts are now one city.

Planning only. No game code, commits, pushes or branches. DECISIONS.md and
story-v2/BOTH-HANDS-BRIEF.md rule. This file says what a city concept must do.

## What the owner wants

The most vertical city anyone has seen in a game, and one that could be real.
Chongqing's stacked ground, the Walled City's packed homes, Night City's scale.
Four cities were rejected for the same reason: they were a solid block with
holes cut in it, so buildings and decks floated. The first film of the new hill
looked real but was far too tame. It is the floor to beat, not the target.

The target is three approved pictures, in `docs/mockups/both-hands/scenes/`:
01-stuck-in-the-middle, 02-up-from-the-deep, 04-inside-the-hollow-tower
(the files ending in `-approved.jpg`).

## The ground: sloped, and a slice of something bigger

This section was added on 22 December and rules over the rest of the file.

- The whole city stands on steep natural ground: a hill, a valley, or several
  hills together, as in Chongqing and Hong Kong. No concept may stand on flat
  ground or be only a structure.
- The mega city is far larger than the zone. We build one 500 m cube cut out of
  it. The slope, the streets and the skyline carry on past every side.
- So each concept must show the cut. Draw a map of the larger city with the cube
  marked on it, and say why the cube sits there. Then say what the player meets
  at each of the four sides, above and below: a cliff, water, a closed gate, a
  viaduct running on, a street that turns back. No invisible walls and no city
  that just stops. The four ways out to other zones are natural places for this.
- What lies outside the cube is seen and never walked. Say how it is drawn
  cheaply.
- Do the slope sum honestly. Ground that climbs all 500 m across a 500 m box
  averages 45 degrees, and a valley with both sides inside is steeper still.
  State how much height comes from the ground, how much from cliffs and walls,
  and how much from buildings.
- 24 districts is now a ceiling, not a target. Say how many the cube really holds
  with each one still feeling like a place, and show the sum. Fewer and richer
  beats more and thin. The total of about 1,000 places to enter stays.

## The shape is chosen: a valley with hollow towers

Also added on 22 December, and rules over everything above it.

- The city is a steep valley. City climbs both sides, bridges and trains cross
  it, neon lies along the bottom and sun catches the rim. See
  `18-ground-the-valley-approved.jpg`.
- Giant round hollow towers stand in the valley with streets around the inside,
  and bridges run through them from side to side. See
  `17-hollow-towers-approved.jpg`.
- The three concepts are now three different layouts of this one idea.

## What every concept must have

- Everything inside a cube of 500 x 500 x 500 m. The start is at 0 m, with
  250 m of city above and 250 m below. Real content in both halves.
- Up to 24 districts, each a place with its own shape, not a floor number.
- About 10 levels you can walk on above and below one spot, and more you only
  see. Name at least six spots and count the levels at each.
- The four great views: stuck in the middle, up from the bottom, down from the
  top, inside a giant hollow tower with streets round the inside.
- Every load has a path to the ground that a player can see: rock, wall, pier,
  arch, column, named bridge. Nothing hangs in the air.
- Levels 1 to 12 lead down to the bottom, 13 to 20 climb to the highest roof.
  Four ways out to the other zones. Three dungeons.
- Story places: the cable car and night market of the opening; the old block
  that falls at level 6, which can fall without taking its neighbours; the
  buried first power station at the bottom; the highest roof; a hideout.
- Trains, cable cars, lifts and escalators that go somewhere. Room to grapple,
  climb, wall-run and glide.
- The lower half can be switched off district by district, and that must be
  visible from far away.
- About 1,000 places to enter in all, shared between the districts, sized as `interiors.md` says.
- Bright and open at the top, permanent neon at the bottom, and daylight that
  really reaches some deep places.

## What to read

In `docs/research/v2-for-real/`: DECISIONS.md, engine-big.md (sections 2, 3, 6
and 8 above all), city-design.md (the diagnosis and the banned list; its layout
is only one idea). In `docs/research/vertical-cities/`: start with
kowloon-structure, chongqing-ground, chongqing-buildings, imagined-cities,
night-city-deep, what-stands-what-falls and what-looks-real, then what you need.

## What to hand over

In your own folder under `docs/research/v2-for-real/big/`:

1. `concept.md`, under 1,500 words: the one idea in a sentence, how a stranger
   would draw it from memory, what holds it up, the districts with heights,
   the walk from level 1 to 20, the six counted spots, what is weak about it.
2. `city.py` or similar: the city as data, every piece knowing what it stands on.
3. Pictures as JPEG, about 1600 px wide: a cut through the whole cube with a
   person for scale, the city from outside, and the four views from a player's
   eye height. Plain grey with light, shadow and haze is right. Shape comes
   first; no texture work.
4. `stands.md`: what the collapse tester said, with its output, and what you
   changed. Report failures as failures.
