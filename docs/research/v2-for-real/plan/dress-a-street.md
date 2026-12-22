# Dress a street of the city

From the first two streets done by hand on 2026-12-22: mission 3's stair and
the terrace before the Red Door Theatre. The kit is `src/look/street/`.

## The order

1. **Take the plan.** The join gives a list of streets for each district.
   Leave out streets with faults and those nobody can reach. `faults(plan)`
   says what is wrong; `dress` refuses a plan with faults.
2. **Look at it plain.** `/look/?place=kit&plan=<name>#<the plan as json>`.
   Look from both ends and from the middle.
3. **Compare the plan with the city's pieces there.** What the plan leaves
   out shows as a hole: ledges, kerbs, the real place of a door.
4. **Give it one thing to steer by:** a lit name, a great door, a shrine.
5. **Place 15 to 20 things by hand** in `BY_HAND` (`by-hand.ts`), under the
   plan's name. Group them as people would: a cart with its stools, a table
   with its tea. Lanterns and lamps go into `FROM_KIT` in the same file.
6. **Light the middle.** Lamps on walls leave it black.
7. **Add people**, as in `folk.ts`: some alone, two who talk, one at work.
8. **Tests, pictures, ship.** `tests/look/by-hand.test.ts` holds the free way.

## The calls

| Call                        | What it does                              |
| --------------------------- | ----------------------------------------- |
| `streetLook(plan, also)`    | all a mission page needs of a street      |
| `Front.clear`, `Front.tidy` | nothing hung there; nothing at its foot   |
| `Placed.deck`               | falls with that deck, or is left out      |
| `facade(block, wall)`       | the kit's upper floors on a tower's wall  |
| `deepFilm(dark.tone)`       | opens the lens in a very dark street      |
| `StreetPlan.dead`           | nobody lives there: no lamp, no window    |
| `StreetPlan.day`            | seen by day: wall lamps out, few windows  |
| `StreetPlan.sky`            | nothing is strung higher: somebody flies  |

## What it took

| Street            | Things placed | By hand | Waiting for pictures |
| ----------------- | ------------- | ------- | -------------------- |
| Mission 3's stair | 15            | 10 min  | up to 14 min a round |
| Theatre's terrace | 21            | 12 min  | 2 to 5 min a round   |
| Dark street       | 15            | 7 min   | 13 min a round       |
| Kitchen lane      | 17            | 2 min   | no picture seen yet  |
| Mission 4's glide | 22, and roofs | 10 min  | 11 min a round       |

These are an agent's minutes from notes, not a stopwatch's. They hold small
changes to code, but not the kit itself (about 25 minutes, once for all
streets). None of the five is finished, so the numbers will grow.

## What went wrong

- Things stood in the free way or in a wall's ledge: test it, don't guess.
- The way had no railing where the plan had a gap. Look along every edge.
- A pictures' run takes the files as they are at that moment. Don't save
  half a change while one waits.
- Light boxes on a stair stood above its steps and made it black.
- Scanned lanterns looked like plastic; the kit's paper ones glow.
- The evening sun shone through a street that lies in the rock. Give such a
  street boxes of rock for the light (`DARK_ROCK` in `dark.ts`).
- A strong lamp beside washing burns it white. Hang the lamp between lines.
- Few plans are streets: many have rails on both sides and no house at all.
