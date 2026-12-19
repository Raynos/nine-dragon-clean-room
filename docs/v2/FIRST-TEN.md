# The first ten minutes

What a new player goes through, beat by beat, from the covered road to the
end of quest 4, on the sunny ground. Open it with `?city=1&new=1` (a fresh
start); plain `?city=1` goes on where you left off. `&bot=1` plays it by
itself, and `&quest=<id>` begins at a quest.

The first time is a machine in the test suite (one run, seed 3). It never
gets lost, and the cutscenes cost it nothing. The second is a guess at a
person: twice that, and the cutscene's 26 s. Nobody has timed a person yet.

| Bot   | Person | What happens           | What it teaches       |
|-------|--------|------------------------|-----------------------|
| 0:00  | 0:00   | The road in. A thief   | Walk, look, run       |
|       |        | with a porter's parcel |                       |
| 0:27  | 0:55   | The square opens       | Follow the mark       |
| 0:41  | 1:20   | Cutscene: "Don't go up | Who matters here      |
|       |        | there" (skips)         |                       |
| 0:48  | 2:00   | Siu Ling: throw a hook | The hook              |
| 0:49  | 2:05   | Auntie Seven, the cup  | A choice              |
| 1:01  | 2:30   | The boys want her tea  | Cut, then dodge. One  |
|       |        | money                  | attacks at a time     |
| 1:09  | 2:45   | Level 2. Her counter   | Coins buy something   |
| 1:11  | 2:50   | To the broken clock;   | A fight one may walk  |
|       |        | two boys in a ring     | past                  |
| 1:21  | 3:10   | Quest 2. Train Street  | Finding the way by    |
|       |        | on foot; the thief on  | looking; the hook for |
|       |        | the roofs              | a short cut           |
| 1:38  | 3:40   | Conductor Pang         | What a quest is       |
| 1:49  | 4:05   | The tower yard         | A shooter; dodging    |
|       |        |                        | a line                |
| 2:05  | 4:35   | The crowbar, the door  | Carry and bring back  |
| 2:15  | 4:55   | Quest 3. The train     | The ride, its view    |
| 3:05  | 6:35   | West Market, Yee       | Asking for somebody   |
| 3:26  | 7:20   | A fight for a lantern  | A long arm (the pole) |
| 3:46  | 8:00   | Over the awnings with  | Jumps, and care       |
|       |        | it, and a quiet minute |                       |
| 4:22  | 9:10   | Quest 4. The train     |                       |
| 4:57  | 10:20  | Old Yeung, Siu Ling    |                       |
| 5:15  | 10:55  | The race down the      | Dash                  |
|       |        | stair; two Visors      |                       |
| 5:45  | 11:55  | The glass. The end     |                       |
|       |        | card                   |                       |

## Five moments

None stops the story: miss one and nothing is lost. One attacker at a time
still holds. 1, 2 and 4 are one list, `v2/src/game/moments.ts`; 3 is
`v2/src/game/passing.ts`.

| # | Where                | What moves             | State               |
|---|----------------------|------------------------|---------------------|
| 1 | The road in          | The thief runs past    | Built               |
|   |                      | with a porter's parcel |                     |
| 2 | The square, on the   | Two Carp Boys fight in | Built. Step in, or  |
|   | way to the clock     | a ring of people       | walk past           |
| 3 | The first fight      | The train passes over, | Built. The boys     |
|   |                      | everybody looks up     | drop their guard    |
| 4 | Train Street         | The thief again, along | Built               |
|   |                      | the roofs              |                     |
| 5 | Between stations     | The thief a third time | To do: riders       |
|   |                      | on the moving train    | cannot walk on its  |
|   |                      |                        | roof yet            |

## The strangers' test

Can somebody who has never been here tell which way to go, with no marker?
`node v2/tools/strangers.mjs <page> <folder>` stops at the start of every
walk of quests 1 to 4, at each turn and every 40 m, and takes four pictures
at head height that go once round. The viewers get the folder; the answers
are in `<folder>-key`. Right at 9 of 10. Not yet run on viewers.

## Still a stand-in

- The Visors are capsules; their bodies are being made.
- The new lines are written and spoken, and nobody has listened to the
  last two takes.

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
