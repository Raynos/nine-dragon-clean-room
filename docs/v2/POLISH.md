# Polish is the bar

Jake, 2026-12-18: "Everything has to be polished. All the clean zones
fail on polish." The reviews agree. In the latest round of every room
that had a second or third one, polish is the lowest of six categories:

| Room (round)      | Overall low | Polish | Next lowest    |
|-------------------|-------------|-------:|----------------|
| Cratefall (R3)    | polish      |   6.50 | animation 6.75 |
| Mossgate (R2)     | polish      |   6.67 | animation 6.88 |
| Brasscap (R2)     | polish      |   6.33 | animation 6.62 |
| Pine Hollow (R2)  | polish      |   5.50 | animation 5.88 |
| Ours, V1 (R1)     | polish      |   5.50 | animation 6.00 |

A round of fixes at the end did not cure it: Cratefall's polish was 6.50
in round 1, 6.33 in round 2 and 6.50 in round 3. So polish is not a last
step here. **A thing is not done until its checks below pass, and no new
thing starts in an area while its last one is failing.**

We aim for 8 in every category, polish first.

## The faults every room repeats

1. **The camera.** In all eight rooms: inside walls, awnings, trees and
   bosses, or the foe is behind the hero.
2. **Unfair fights.** Three to six attackers at once, hits from off
   screen, a first fight that kills before it teaches.
3. **Snags.** Porch edges, gate posts and banks stop the hero dead.
4. **Clutter.** Stacked toasts, banners over faces, ten thumb buttons, a
   prompt under another button.
5. **Guidance that lies.** Markers through walls, a side quest that steals
   the tracker, a counter at 4 of 3, quests that stall until a reload.
6. **People who are props.** No routines, shared faces, broken cuffs and
   mouths close up, a name floating beside the head.
7. **Good only from the front.** Turn round and it is thin or bare.
8. **Wrong words.** "Click" and "H" on a phone.
9. **Missing frames.** No loading screen, no ending card, nothing pauses.

## Checks, by surface

Each is seen in a real browser on a fresh save, at 402x874, 874x402 and
1440x900, with a picture kept. "Should work" is not a pass.

**Camera**
- Never inside a wall, a body or a roof: 0 frames in a 10-minute bot run.
- In over at most 0.1 s, out over 0.3 to 0.5 s. Thin things fade.
- Hero and attacker both on screen in 95% of fight frames.
- In a talk the speaker's face is clear of the hero, the box and signs.

**Moving**
- Any wall at any angle slides you along. No stop over 0.5 s on a route.
- No drop over 2.5 m beside a main way without a rail or a lip.
- Feet slide under 5 cm on stops and turns. Landings take weight.

**Fights**
- At most two attackers; one at levels 1 to 3. The rest circle.
- An edge mark 0.6 s before any blow from off screen. A blow over a
  quarter of your health warns for 1.2 s.
- Every hit answers in the same frame: hit-stop 60 to 150 ms, sound,
  spark, a body that reacts. Each foe family dies its own way.
- Chains of three, a finisher that holds. Foes let go at 25 to 40 m.

**People**
- Own face, outline and trade tool, readable at 10 m. Hands, cuffs, lids
  and mouths hold at 1 m. Four gestures a talk, eyes on you.
- Three places a day. They step aside, shelter, look up, and talk about
  what just happened.

**Talk, quests, shops**
- Accept within three taps. Skip goes to the choice, never past it.
- One tracker; only you change it. Every count, name and direction is
  true. No step needs luck or a reload.
- A shop shows what is better than yours, buys and sells by touch and
  mouse, and has something worth wanting at every level. What you buy
  shows on the hero at 10 m.

**Screen**
- Phone: seven thumb buttons at most in any state, 44 px or more, the
  middle of the screen clear. Desktop: its own layout, not the phone's
  stretched; 15 px type or more, keys shown, right mouse aims.
- One toast slot, 2.5 s. One banner at a time, never over a face, a boss
  or a panel. Nothing overlaps at any of the three sizes.
- Words match the hand: touch, mouse or gamepad.

**Frame of the game**
- Title: the city alive behind it, Continue first, one tap to play.
- Loading: part of the world, with true progress.
- Main menu, pause, settings, map, bag, log: one skin, all reachable by
  thumb and by keys. Pause really pauses, in talks and menus too.
- Settings: volume by kind, captions and their size, camera speed and
  invert, shake, graphics tier, left hand, keys. They save and apply at
  once.
- Death is kind and quick. Continue returns you to the same spot and
  step. An ending card when the slice ends.

**Every metre**
- Stand anywhere, turn all the way round, look up and down: no bare
  wall, no repeat in sight, no back of a sign. Ten random spots a
  District, four headings each, every round.
- No placeholder, no test label, no clone, no stretched texture.

## Take the best of each room

| Room         | Take                                              |
|--------------|---------------------------------------------------|
| Cratefall    | one idea carried through everything, even loading |
| Mossgate     | a first minute that shows the signature; its tone |
| Brasscap     | a boss on a moving train; menus in one skin       |
| Pine Hollow  | Continue that never fails; people's true rumours  |
| Signal Dunes | ten-chapter writing; fast first rewards           |
| Sky Reach    | travel that is the fun; markers that reroute      |
| Driftwood    | quests that pay in new ways to move               |
| Nalati       | a story that a fresh save finishes; day and night |

## How it is kept

- Each surface has an owner: look, people, scenes and the screens' design
  are Fable's; camera, moving, fights, quests, shops, saves and menus'
  workings are Opus's. The lead checks, and does not pass own work.
- Every delivery says which checks it passed, with pictures, and which
  it failed. A failed check is the next job.
- After each round a fresh reviewer who has not seen the code plays 15
  minutes on each screen size and scores the same 56 criteria.
- The first ten minutes go first. Nothing is shown to Jake as done while
  a check there fails; shown early, it says what fails.
