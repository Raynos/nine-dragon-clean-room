# The first ten minutes

What a new player goes through, beat by beat, from the covered road to the
end of quest 2. Open it with `?city=1&new=1` (a fresh start); plain
`?city=1` goes on where you left off. `&bot=1` plays it by itself.

The first time is a machine that never stops to look: it reads each line
for a second and never gets lost. The second is a guess at a person, about
twice that. Nobody has timed a person yet.

| Bot   | Person | What happens           | What it teaches       |
|-------|--------|------------------------|-----------------------|
| 0:00  | 0:00   | The road in. Ma on the | Walk, look, run       |
|       |        | speakers: "Please walk"|                       |
| 0:18  | 0:40   | The square opens       | Follow the mark       |
| 0:28  | 1:00   | Cutscene: "Don't go up | Who matters here      |
|       |        | there" (26 s, skips)   |                       |
| 0:57  | 1:30   | Siu Ling shows the way | Talk                  |
| 1:00  | 2:00   | Up to the roofs        | The hook              |
| 1:08  | 2:30   | Auntie Seven, the cup  | A choice              |
| 1:13  | 3:00   | Two boys want her tea  | Cut, then dodge. One  |
|       |        | money                  | attacks at a time     |
| 1:22  | 3:45   | Level 2. Crossbow      | Levels are felt       |
| 1:25  | 4:00   | Her counter, 51 coins  | Coins buy something   |
| 1:30  | 4:30   | Up to the clock yard   | Stairs, height        |
| 2:08  | 6:00   | The note. Quest 1 done | Reading a clue        |
| 2:15  | 6:15   | Train Street on foot,  | Finding the way by    |
|       |        | trains overhead        | looking               |
| 3:00  | 7:15   | Conductor Pang         | What a quest is       |
| 3:10  | 7:45   | The toll yard: a real  | A shooter; dodging    |
|       |        | den                    | a line                |
| 3:50  | 9:15   | The crowbar, the door  | Carry and bring back  |
| 4:00  | 10:00  | Quest 2 done. Level 3. | (until quest 3 has    |
|       |        | The end card           | its ground)           |

## Five moments (proposed, not built)

Jake: the slice must be full of life and action, like a trailer. Each uses
only foes, people and rides that exist. None stops the story: miss one and
nothing is lost. One attacker at a time still holds.

| # | When, where          | What moves             | What you can do     |
|---|----------------------|------------------------|---------------------|
| 1 | 0:15, the road in    | A Runner bursts past   | Run him down, or    |
|   |                      | with a porter's parcel.| let him go: you     |
|   |                      | The porter runs after, | meet him again in 4 |
|   |                      | people jump aside      |                     |
| 2 | 0:50, the square,    | Two Carp Boys fight    | Watch; or step in,  |
|   | beside the way to    | each other. Eight      | and the winner      |
|   | the stairs           | people in a ring, more | takes you on, alone.|
|   |                      | turn to look           | Coins from the ring |
| 3 | 3:15, Auntie Seven's | The monorail passes    | Cut while the boys  |
|   | terrace, in the      | 17 m over the stall.   | look up: they drop  |
|   | first fight          | Everybody looks up     | their guard for 1 s |
| 4 | 4:45, the climb to   | The thief again, along | Follow by the       |
|   | the clock yard       | the roofs beside the   | stairs, or hook up  |
|   |                      | stairs. The porter     | and cut him off.    |
|   |                      | calls for help         | Parcel back: coins  |
| 5 | 6:40, from the train | Two Visors chase a     | Shoot from the open |
|   |                      | Runner over the roofs  | car: one hit and he |
|   |                      | beside the line, the   | gets away. Or watch |
|   |                      | same way as the train  |                     |

Where they land: one in the first minute, one in each dull stretch. Number
4 is the climb's person and its hook choice, so it replaces both. In order
of worth: 4, 3, 1, 2, 5.

**There already:** the Runner flees on his own feet; the rail runs over the
terrace (6.5 m to the side, 17 m up); people bolt from a fight and look up
at a fall; every stretch of the climb has hook points over it.

**New, small:** a thief who is never an attacker and drops what he holds
when hit; foes who may swing at each other and do no harm; a train told to
come now; people who gather in a ring. One list of moments as data (place,
when, who, what ends it), so later Districts only add lines.

**Not sure of:** whether the hook saves much on the climb. No single hook
there shortens the walk by 25 m today, so the thief's path has to be laid
where one does. Two Visors at level 3 are never fought in number 5.

Lines, all new, to be approved before they are recorded:

- Porter, 1: "My parcel! Stop him! Somebody stop him!"
- Porter, 4: "That's him! Up there, with my parcel!"
- Porter, 4: "I can't climb. You've got a hook, haven't you?"
- Porter, thanks: "Forty years and nobody ever brought one back."
- Onlooker, 2: "Two bowls of noodles on the tall one."
- Carp Boy, 2, when you step in: "This is private. Now it's about you."

## Still a stand-in

- Auntie Seven, Conductor Pang and every foe are capsules.
- Past the square nothing is dressed: the road in, the rim terrace where
  the first fight is, and the station are bare walls in the dark.
- The train is a box.
- Five new lines are written and not recorded: `seven.company`,
  `boy.tea`, `seven.first`, `seven.till`, `seven.again`.
- The second half of the cutscene's acting is the scene lane's, in rounds.
- All menus and the HUD are plain. The skin is `v2/src/ui/skin.css`.

## The dullest minute

The climb to the clock yard: 278 m after the shop with nobody to talk to
and nothing to do but run. Next to fix.

## Too dark, too heavy?

- **Dark.** The square and the stairs read well at phone size. The road
  in, the rim terrace and the clock yard do not: you see windows, the
  Courier and black. It needs lamps on those three, not more exposure.
- **Heavy.** Not measured on a phone.

## Checks

Each check of docs/v2/POLISH.md goes here with pass or fail and a picture,
at 402x874, 874x402 and 1440x900. What is not listed has not been run.
"Counted" means the test suite keeps it so.

| Check                                        | Now                  |
|----------------------------------------------|----------------------|
| The title is there before any script         | Pass: 0.1 s, its     |
|                                              | picture by 0.9 s at  |
|                                              | 1.2 MB/s             |
| Nothing of the game on screen before play    | Pass                 |
| No two thumb buttons touch, 44 px or more    | Pass, five sizes,    |
|                                              | counted              |
| Play begins only when built and dressed      | Pass in Chrome and   |
|                                              | in the iPhone 17     |
|                                              | simulator's Safari;  |
|                                              | no real phone yet    |
| No frame over 100 ms once play has begun     | **Fail:** 2 in 30 s, |
|                                              | worst 133 ms (Chrome,|
|                                              | processor slowed 4x; |
|                                              | it was 350)          |
| A far place is fetched behind the cover      | Pass: up in 0.13 s   |
| Settings used and kept at once               | Pass, but no left    |
|                                              | hand, keys, or       |
|                                              | captions off yet     |
| Lens in a wall, first two quests             | Pass: 0 frames,      |
|                                              | counted              |
| A fight looked at from straight above        | Pass: 0 frames,      |
|                                              | counted              |
| Some of the attacker in the picture, 95%     | Pass, upright only   |
|                                              | just: 95.2, 96.3 and |
|                                              | 96.9%, ten bot runs  |
|                                              | a size, old streets  |
| One attacker at levels 1 to 3                | Pass, counted        |
| Awake again within 60 m                      | Pass, every den,     |
|                                              | counted              |

Pictures of the start, at 0.5 to 2 s, ready, and in play:
`v2/combat/shots/start-tall.jpg`, `start-wide.jpg`, `start-desk.jpg`, and
`start-safari.jpg` from the simulator.
