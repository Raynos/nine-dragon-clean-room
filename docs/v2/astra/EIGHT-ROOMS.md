# Eight rooms and the first hour

**Build the street, its fight and the way back together.** All eight latest
merged reviews gave public events (W11) 7–8. None gave composition (G4),
world construction (W10) or physics (P4) more than 6. Combat (M7) ranged
from 5 to 7. A good event can still lead someone into a wall or pull a
second camp into their first fight.

## What was actually reviewed

These are the 18 merged `docs/REVIEW-R*.md` reports in the eight sibling
checkouts. Each score is the reviewers’ published overall out of ten.
P is the latest polish category. Links open the latest report at its
strengths and gaps. The last column pins the local snapshot containing
the report, source and portrait still cited below. The reviewed build
is the one named **inside** that report.

| Room | R1 | R2 | R3 | P | Latest build reviewed | Snapshot |
|---|---:|---:|---:|---:|---|---|
| [Brasscap](https://github.com/Raynos/brasscap-clean-room/blob/55053d5703edc707332753f0dc70378a3a738e96/docs/REVIEW-R2.md#L1227-L1306) | 6.17 | 6.82 | — | 6.33 | `55cc218` | `55053d570` |
| [Driftwood](https://github.com/Raynos/driftwood-clean-room/blob/b91469cacd2a75f95662fa92159eb2013262ea25/docs/REVIEW-R2.md#L1063-L1120) | 5.80 | 6.68 | — | 5.67 | `dca81c8` | `b91469cac` |
| [Mossgate](https://github.com/Raynos/mossgate-clean-room/blob/7631c87825cd5a035aa2af4c02b0af5a265c3ede/docs/REVIEW-R3.md#L732-L780) | 5.76 | 7.07 | 6.94 | 6.00 | `ae09fae` | `7631c8782` |
| [Nalati](https://github.com/Raynos/nalati-clean-room/blob/0d90fa44624f26172a6536c66e60e63f8fe9ae5b/docs/REVIEW-R2.md#L471-L504) | 6.16 | 6.26 | — | 5.83 | `08bc26a` | `0d90fa446` |
| [Pine Hollow](https://github.com/Raynos/pine-hollow-clean-room/blob/66974ee39c4f6531c560072e246f15343bb1b513/docs/REVIEW-R2.md#L646-L708) | 5.40 | 6.42 | — | 5.50 | `035c546` | `66974ee39` |
| [Showcase Zone / Cratefall](https://github.com/Raynos/showcase-zone-clean-room/blob/1ddfee51f89ec68df147cbc395b49b7bb6fff399/docs/REVIEW-R3.md#L1019-L1052) | 7.07 | 7.14 | 7.02 | 6.50 | `f565b75` | `1ddfee51f` |
| [Signal Dunes](https://github.com/Raynos/signal-dunes-clean-room/blob/9df8bc2cde13241d3f2465340e40f6ff6368efe2/docs/REVIEW-R2.md#L845-L920) | 5.94 | 7.10 | — | 6.50 | `2cbb10a` | `9df8bc2cd` |
| [Sky Reach](https://github.com/Raynos/sky-reach-clean-room/blob/22604e8554305b16245e25feaa1ac50682962e71/docs/REVIEW-R2.md#L972-L1036) | 5.80 | 6.82 | — | 6.00 | `e932bcd` | `22604e855` |

All eight left U4 (phone HUD) and P6 (phone frame rate) unknown. The
reviews include assisted play and staged saves. I checked the reports,
source and stills locally. I did not replay the games. Stills show
composition only. The checks below are proposals for Nine Dragon.
Use the [acceptance matrix](REVIEW-MATRIX.md) to score the resulting build.

Pine Hollow also has three single-reviewer interim rounds, R2 at
`43ed911` (5.56), R3 at `3566c94` (5.89) and [R4 at `f98a55d`](https://github.com/Raynos/pine-hollow-clean-room/blob/66974ee39c4f6531c560072e246f15343bb1b513/docs/REVIEW-R4-INTERIM.md#L1-L22)
(6.07). That R4 build is an ancestor of the merged R2 build.
[Its handoff](https://github.com/Raynos/pine-hollow-clean-room/blob/66974ee39c4f6531c560072e246f15343bb1b513/NEXT.md#L66-L86) records the camera and town work
stopping early. Keep the two review series separate.

## What to take into District One

### Driftwood · Give Shan a street worth wandering

The opening puts the player under sail inside five minutes. Named sailors
fish, shop and answer nearby events. [Timed routes](https://github.com/Raynos/driftwood-clean-room/blob/b91469cacd2a75f95662fa92159eb2013262ea25/src/game/life/sailors.ts#L1-L25)
and a [chat director](https://github.com/Raynos/driftwood-clean-room/blob/b91469cacd2a75f95662fa92159eb2013262ea25/src/game/life/director.ts#L1-L24) give even
offscreen characters jobs and let stale remarks expire. The elite on
the first boat route killed both fresh characters. Later, the
[layered map](https://github.com/Raynos/driftwood-clean-room/blob/b91469cacd2a75f95662fa92159eb2013262ea25/docs/media/hud/map-dry-deep-p.jpg) showed a route across the wrong floor.
“Dive into the Trench” omitted the trip back to the surface
([quest step](https://github.com/Raynos/driftwood-clean-room/blob/b91469cacd2a75f95662fa92159eb2013262ea25/src/sim/quests/content/main.ts#L329-L350)).

**Try it.** Turn away from the story immediately with Shan. Follow a
worker to a stall, see someone answer a disturbance, then return by
another street. Shan should rejoin, react to the actual outcome and
resume the next leg once. No forced dialogue, elite ambush or skipped scene.

### Nalati · Make the action on the button the one that happens

Herding through a ford puts the horse to work early. One reviewer
spent about [150 seconds](https://github.com/Raynos/nalati-clean-room/blob/0d90fa44624f26172a6536c66e60e63f8fe9ae5b/docs/REVIEW-R2.md#L442-L470) trying to mount.
Mount opened dialogue and a race could replace Get down.
[Prompt selection](https://github.com/Raynos/nalati-clean-room/blob/0d90fa44624f26172a6536c66e60e63f8fe9ae5b/src/play/game.ts#L1618-L1636) and
[input handling](https://github.com/Raynos/nalati-clean-room/blob/0d90fa44624f26172a6536c66e60e63f8fe9ae5b/src/play/game.ts#L2319-L2349) have separate priority
chains. In the [wolf fight](https://github.com/Raynos/nalati-clean-room/blob/0d90fa44624f26172a6536c66e60e63f8fe9ae5b/docs/media/hud/combat-p.jpg) a target
label meets a control near the right edge. The [handoff](https://github.com/Raynos/nalati-clean-room/blob/0d90fa44624f26172a6536c66e60e63f8fe9ae5b/NEXT.md#L7-L16)
records 16 built chapters and one of 27 quality bars met.

**Try it.** Stand beside Shan, a vendor and a board. Press Buy as an
event starts or Shan crosses the camera. Keep one action and target
through release, or cancel if invalid. Never redirect a tap. Repeat
while leaving the train and while rotating the phone.

### Signal Dunes · Keep the thumb positions and budget the centre

The [Cantor frame](https://github.com/Raynos/signal-dunes-clean-room/blob/9df8bc2cde13241d3f2465340e40f6ff6368efe2/docs/media/hud/boss-bar-p.jpg) puts the
boss above the pad arc. [Touch policy](https://github.com/Raynos/signal-dunes-clean-room/blob/9df8bc2cde13241d3f2465340e40f6ff6368efe2/src/ui/hudPolicy.ts#L18-L44)
keeps dodge and jump available. [Queued notices](https://github.com/Raynos/signal-dunes-clean-room/blob/9df8bc2cde13241d3f2465340e40f6ff6368efe2/src/ui/hudPolicy.ts#L83-L98)
combine repeats and cap the backlog at five. The review still found
captions, tracking, warnings and rewards competing in a fight. The
phone layout lacked a minimap. In a separate [camera test](https://github.com/Raynos/signal-dunes-clean-room/blob/9df8bc2cde13241d3f2465340e40f6ff6368efe2/NEXT.md#L13-L17)
the target was centred in 7,123 of 7,176 locked frames. A centred
target can still be hidden by text.

**Try it.** Fight under an awning with a subtitle, event,
reward and flank warning due together. Keep the minimap, hands, attack
tell and dodge visible. Defer the reward. Inspect the worst consecutive
obstruction during the wind-up as well as the overall percentage.

### Showcase Zone · Give the counter a visible payoff

Cratefall links a [broken stance](https://github.com/Raynos/showcase-zone-clean-room/blob/1ddfee51f89ec68df147cbc395b49b7bb6fff399/docs/media/combat/broken-p.jpg)
to [plate fragments and interruption](https://github.com/Raynos/showcase-zone-clean-room/blob/1ddfee51f89ec68df147cbc395b49b7bb6fff399/src/systems/mechanics.ts#L128-L140).
[Blade contact](https://github.com/Raynos/showcase-zone-clean-room/blob/1ddfee51f89ec68df147cbc395b49b7bb6fff399/src/systems/combat.ts#L360-L379) drives impact
effects with 55 ms of hit-stop on ordinary melee and 110 ms on heavy hits.
Those are comparison points for fast martial arts. A bot lost just 9 HP
in 22 kills, while running through could pull a dozen mites. One level-one
race paid 1,090 scrip, enough for a shopping trip.

**Try it.** Pass the camp, then deliberately pull it, then retreat through
another group. Limit simultaneous attacks across both groups to two.
Compare a mashed combo with a timed counter. Watch for a visible break,
a bigger health drop and an immediate buffered follow-up. Repeat muted
and with damage numbers off. Verify one side payout leaves a reason to
earn the next upgrade.

### Mossgate · Repeat a lesson and test the shortest route

Fire changes the landscape and matters again against [Old Hush](https://github.com/Raynos/mossgate-clean-room/blob/7631c87825cd5a035aa2af4c02b0af5a265c3ede/docs/media/combat/boss-oldhush-p.jpg).
A [reminder](https://github.com/Raynos/mossgate-clean-room/blob/7631c87825cd5a035aa2af4c02b0af5a265c3ede/src/game/hushlesson.ts#L1-L28) repeats once on a
mistaken strike after eight seconds. The reported boss win came from a staged
level 20. A jump elsewhere dropped a level 3 player among level 18 foes.
The [XP test](https://github.com/Raynos/mossgate-clean-room/blob/7631c87825cd5a035aa2af4c02b0af5a265c3ede/src/sim/quests/xp-chain.test.ts#L94-L119) checks the
main path separately, recording every shortfall before advancing the
fixture for diagnosis.

**Try it.** Let Shan demonstrate a counter, then remind only on a missed
read. Reuse that cue against the Hawk. Walk the story to level 6 with
only required kills, no repeat camps, side jobs or level grants. At each
turn-in log earned XP, gear and available healing. Miss a bridge on
purpose and get back without entering an upper band.

### Pine Hollow · Make losing an event visible

[One portrait](https://github.com/Raynos/pine-hollow-clean-room/blob/66974ee39c4f6531c560072e246f15343bb1b513/docs/media/features/a-happening-p.jpg) shows a
horn invitation, a board prompt and a quest result competing. Reviewers
saw Join steal a hand-in. An [interim reviewer](https://github.com/Raynos/pine-hollow-clean-room/blob/66974ee39c4f6531c560072e246f15343bb1b513/docs/REVIEW-R3-INTERIM.md#L216-L223)
saw a surface event alert in a boss arena 222 m underground. The later
[scheduler](https://github.com/Raynos/pine-hollow-clean-room/blob/66974ee39c4f6531c560072e246f15343bb1b513/src/game/happenings.ts#L40-L58) waits during incompatible
activities. [Losses mark the site](https://github.com/Raynos/pine-hollow-clean-room/blob/66974ee39c4f6531c560072e246f15343bb1b513/src/game/happenings.ts#L269-L282)
until a later win.

**Try it.** Herald a street raid from the next corner. Ignore it, lose it
and win it on separate visits. A shuttered stall, a resident’s response
and a reopened stall can tell the result. Preserve the story hand-in,
show one consistent timer and pay once per win, including after reload.

### Sky Reach · Show the next usable crossing

The [map](https://github.com/Raynos/sky-reach-clean-room/blob/22604e8554305b16245e25feaa1ac50682962e71/docs/media/hud/map-p.jpg) names the east stairs,
shows two legs and gives heights. [The chart](https://github.com/Raynos/sky-reach-clean-room/blob/22604e8554305b16245e25feaa1ac50682962e71/src/game/director/chart.ts#L20-L38)
uses the waypoint’s route. [The arrow](https://github.com/Raynos/sky-reach-clean-room/blob/22604e8554305b16245e25feaa1ac50682962e71/src/hud/waypoint.ts#L1-L17)
distinguishes behind from below. Yet one [fresh run](https://github.com/Raynos/sky-reach-clean-room/blob/22604e8554305b16245e25feaa1ac50682962e71/docs/REVIEW-R2.md#L954-L971)
finished chapter one by 6:16 and still had 0/5 slivers at 15:00. The
[handoff](https://github.com/Raynos/sky-reach-clean-room/blob/22604e8554305b16245e25feaa1ac50682962e71/NEXT.md#L28-L35) also records older checkpoints after
some browser restarts despite successful reloads.

**Try it.** Approach the Station directly beneath the destination, face
away, miss the landing and walk back. Map, minimap and Shan must agree
on the accessible stair or platform. Close the tab and separately quit
the browser after a turn-in. Recover the same objective, companion state,
equipment and payout on the same origin.

### Brasscap · Make the train part of play

Both reviewers saw the Silver Queen fall during a moving train fight.
[Route distance](https://github.com/Raynos/brasscap-clean-room/blob/55053d5703edc707332753f0dc70378a3a738e96/src/game/queen-logic.ts#L58-L84) drives the stop
at the trestle. Long tunnel waits left nothing to do. The
[roof view](https://github.com/Raynos/brasscap-clean-room/blob/55053d5703edc707332753f0dc70378a3a738e96/docs/media/hud/train-p.jpg) shows the cost of keeping
combat controls over a ride. The [paused remaster](https://github.com/Raynos/brasscap-clean-room/blob/55053d5703edc707332753f0dc70378a3a738e96/NEXT.md#L7-L34)
still had 17 open faults after eight rounds of golden images.

**Try it.** Tie the chime, platform name, passenger movement and door
release to the actual approach and stop. Ride past the intended stop
with Shan, step out and come back. Check the return route, companion
position and door clearance. Show the player a landmark they
can reach from the next platform.

## Read the whole hour

Run a direct story path and a free-roam path on the same build. In
[Cratefall](https://github.com/Raynos/showcase-zone-clean-room/blob/1ddfee51f89ec68df147cbc395b49b7bb6fff399/docs/REVIEW-R3.md#L1008-L1017) a mixed route
averaged a new sight every 39 seconds. On the main route the gap was
about a minute.
[Signal Dunes](https://github.com/Raynos/signal-dunes-clean-room/blob/9df8bc2cde13241d3f2465340e40f6ff6368efe2/docs/REVIEW-R2.md#L804-L844) averaged 39 seconds
in one run yet had a 144-second gap. For each five-minute stretch record
what drew the player, what they did and the longest gap, including
backtracking after a death. Exclude repeat toasts, loot spam and chat.

Keep the worst turn, missed hit and recovery clip from each path.
Review at 402×874, 874×402 and 1440×900. Mark physical iPhone checks
separately. A score of 9 for polish still needs fresh review of the
same playable build.
