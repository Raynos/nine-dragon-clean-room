# Zone review, round 2: Nine Dragon

> Written by: Claude (Opus merger lane)

A review of this game as an MMO zone, made 2026-12-26 at commit
`620d5cd`. Two reviewers played it separately and scored 56 criteria
out of 10 in six groups (G graphics, W zone and content, M a good and
fun MMO, A animation and detail, U UI and HUD, P polish); a third
merged the two. A `?` means nobody had the evidence to score it. Read
"Top ten gaps" and "Fix-first" for what to do next; `BORROW-R2.md`
beside this file is the build brief that follows from it.

**Evidence names.** `opus/x` is a picture by the Opus reviewer, `codex/x`
one by the Codex reviewer and `merge/x` one by the merger. The pictures
are kept outside this repo.

## Category scores

| Id | Category                  | Score | `?` |
|----|---------------------------|------:|----:|
| G  | Graphics                  |   7.5 |   0 |
| W  | Good zone, content, world |   7.4 |   0 |
| M  | Good and fun MMO          |   6.7 |   0 |
| A  | Well animated, detailed   |   6.9 |   0 |
| U  | UI and HUD                |   6.3 |   1 |
| P  | Polished, no slop         |   6.0 |   1 |
|    | **Overall**               |   6.8 |   2 |

## Three points settled by play and by the source

**The train coach in mission 2.** It fails on every desktop load: two of
two in the merge from a fresh profile, two of two in the Opus draft, and
the Codex pictures of the same fight show it too, though that draft did
not name it. The browser rejects the shader:
the coach passes 17 values between shader stages and a browser allows 16
unless the page asks for more, which this one does not, although the chip
here offers 28. The player sees a train without roofs or sides: a row of
yellow window panes over the track, and an open luggage van where he and
the Rail King stand on air and fight. The fight itself works, and the
scenes inside the van look right once it has loaded. In phone layout,
which draws a simpler coach, the roof is there and looks good.

**The bow.** A player can never use one. Loot leaves bows out on purpose.
One bow piece does exist, the Crossbow string, paid for the side story
The Wall at level 7, so "the slot stays empty for good" is not quite
right; but the city puts the blade back in his hand and ranged mode off
at every tick, in the free city and on the train. F and 5 were pressed
at level 2 and F at level 7 in the merge, and nothing changed. The key
list still offers them.

**The hero inside the cable car roof.** It takes the hour's idling. After
90 seconds of waiting in the same talk he stood 4 cm lower than Zhen and
2 cm lower than at the start, which nobody can see, and he fought the
whole duel on top of the roof. Codex, who did not idle, has his boots on
the roof in every picture. It is a slow drift, worth a line in a fix
list, and no score here counts it.

## What rests on staged play

- **By input alone:** missions 1 and 3 whole, the first quarter of an
  hour twice, the walk home from the train, contracts, shops, death.
- **Entered by query, then played by input:** the train and the Rail
  King, parts of missions 3, 8, 12, 14, 15 and 18, and mission 20 from
  the last duel. This bears on W3, W5, M7 and P7.
- **Room saves and debug travel, then played by input:** fights above
  level 6, the district tour, most side games, the glide, the lookouts
  and the cats. This bears on G5, W2, W4, W6, W7, W8 and A8.
- **Eased:** Codex played on Easy from the middle of mission 1, and its
  long fights say little about fairness; M7 leans on the Opus fights.
- **Not played by anybody:** most of missions 4 to 19, one unbroken run
  from level 1 to 20, a power cut, a rare foe.

## G: Graphics

| Id | Criterion            | Score | Opus | Codex |
|----|----------------------|------:|-----:|------:|
| G1 | Look and feel        |     8 |    8 |     8 |
| G2 | Detail of the zone   |     8 |    8 |     8 |
| G3 | Light and image      |     8 |    8 |     8 |
| G4 | Composition          |     6 |    7 |     6 |
| G5 | Biomes look distinct |     8 |    9 |     8 |
| G6 | Effects              |     7 |    7 |     7 |

**G1 Look and feel: 8**

Strength: A stacked Hong Kong at dusk with a style of its own: painted
plaster, wet stone, neon and lanterns under a violet sky. The title, the cable
car over the gorge and the first look down the Night Market are wow frames,
and the red scarf leads the eye through all of them.

Weakness: Close up, some faces and hands are plain beside that city. The last
tower deck, a blank floor and a thin mast, has to carry the story's biggest
reunion with little help.

Evidence: `opus/001-title`, `opus/076`, `opus/m-dist1`, `opus/m-dist2`,
`codex/start`, `codex/market`, `codex/clash20c`

**G2 Detail of the zone: 8**

Strength: Set dressing is dense and particular: radios on a repair shelf,
hanging straps and a bilingual warning in the cable car, washing, gas bottles,
fruit, hand-painted signs. Hum Street and the radio bench could each be a
small diorama.

Weakness: Several shop backs end in black recesses, and corners beside some
travel stops are bare concrete. Large lit window bands read as flat sheets up
close, and potted plants near the lens are a few flat blades.

Evidence: `opus/h-radio-0`, `opus/n-hum2-2`, `opus/143`, `codex/jump`,
`codex/stall`, `codex/yun`, `codex/sky7`, `merge/riv-1`

**G3 Light and image: 8**

Strength: Warm lamps against a cold sky do most of the work and do it well:
slag glow in the Foundry, cyan and amber on wet paving, bulbs over stalls.
Rain and haze set the towers behind one another, and the sunset throws long
shadows over the last roof.

Weakness: It is one fixed evening. The clinic loses its boss against a black
wall, a few lanes leave the hero a silhouette, and the brightest food lights
wash out hands and steam.

Evidence: `opus/f-0`, `opus/d-foundry-a`, `opus/143`, `codex/heat`,
`codex/leverdone`, `codex/lin2`, `codex/fish2`

**G4 Composition: 6**

Strength: Arrivals are framed on purpose: the gate holds a whole cable car
between red posts, and the kite street and the garden tea house open like
pictures. The last count turns a skyline into one family's window.

Weakness: Two of the five lookouts tried in the merge show the wrong thing, as
they did for Codex: The gorge films the underside of an awning, The long table
a wall of corrugated iron. Talk cameras sometimes put a post or the hero's own
hat before the speaker, and from the last tower the city ends in a cut block
on a flat sea.

Evidence: `codex/square6`, `codex/lastlight`, `codex/vista`, `codex/long`,
`merge/lk-gorge-b`, `merge/lk-table-b`, `merge/lk-cloud-a`, `opus/125-0`,
`opus/e2-3`

**G5 Biomes look distinct: 8**

Strength: More than twenty districts were seen and most can be named from one
still. Hum Street has wire and radios, the Foundry orange slag, White Wards
mint tile, the Bird Market gold cages, Kite Roofs paper fish, the Drowned
Market black water.

Weakness: All of them share one dusk sky, and the concrete ones (First
Station, Coffin Row, the long stairs) sit close together. On some indoor
landings only the banner told the player that the district had changed.

Evidence: `opus/m-dist1`, `opus/m-dist2`, `opus/m140`, `codex/ward14`,
`codex/postmap`, `codex/turn`, `merge/bird-a`, `merge/cat1-2`

**G6 Effects: 7**

Strength: Blade sparks, red strike lanes, rain, slag light and paper confetti
belong to the painting. The updraft carries scraps past the umbrella, and the
dark lamp fight with Fok turns an effect into a rule.

Weakness: The ultimate, Nine Dragons, looked modest when fired with nobody
near. Ordinary cuts leave small marks and floating numbers, and gold beams
over finds can hide the find itself.

Evidence: `opus/m-fok`, `opus/w-ult`, `opus/m-g5`, `codex/hit`, `codex/wind`,
`codex/heat`, `codex/sky5`

## W: Good zone, content, world

| Id  | Criterion             | Score | Opus | Codex |
|-----|-----------------------|------:|-----:|------:|
| W1  | First five minutes    |     7 |    9 |     6 |
| W2  | Zone depth            |     9 |    9 |     8 |
| W3  | Zone quests           |     8 |    9 |     8 |
| W4  | Zone enemies          |     7 |    7 |     8 |
| W5  | Special bosses        |     8 |    8 |     9 |
| W6  | Combat activities     |     6 |    6 |     8 |
| W7  | Non-combat activities |     9 |    8 |     9 |
| W8  | Exploring pays        |     7 |    8 |     7 |
| W9  | Density and flow      |     7 |    8 |     6 |
| W10 | Built well            |     6 |    7 |     5 |
| W11 | Happenings            |     6 |    6 |     7 |
| W12 | Pillars and charm     |     9 |    9 |     9 |

**W1 First five minutes: 7**

Strength: Within seconds a thief runs past and a dragon dance crosses the
square, and the waiting cable car is a concrete goal. Steered at the marker,
the walk to it took about eight seconds in the merge, twice out of twice, and
the first fight has a view, a hazard and a joke.

Weakness: The way on is a narrow ramp over a long drop. Both reviewers went
over the edge on their first try, and so did a run in the merge that held one
line and never steered. One lost eleven minutes getting back, because the
tracker then names the square above and not the stair to it. The ten-man wave
later goes on too long.

Evidence: `opus/003`, `opus/005`, `opus/009`, `opus/018`, `codex/p1`,
`codex/gate`, `codex/cable2`, `merge/w1-run1`, `merge/w1-b`

**W2 Zone depth: 9**

Strength: A whole city: 20 main missions, 31 side stories and about 110 built
places from the river to the roofs for levels 1 to 20. The districts visited
each had their own trade, contract, food and people, with playable differences
from the lowest quay to the top deck.

Weakness: Street gangs carry the same types up into the teens, so the middle
of the range leans on place more than on foes. The wash house, where men fight
in waves for money, is built and its door is shut.

Evidence: `opus/m-dist1`, `opus/m-dist2`, `opus/122`, `opus/l-2`,
`codex/power`, `codex/wardstreet`, `codex/planks`, `codex/gate20`

**W3 Zone quests: 8**

Strength: The best thing here. Missions change shape each time: a duel you
cannot win, a doorman beaten by standing still, a painted door carried home, a
climb that becomes a talk about who died when the power failed. The writing is
short, dry and human, and the ending makes you choose with your hands.

Weakness: Only missions 1 and 3 were played whole, and 2 and 20 in long parts,
so the middle rests on samples. Near the end the tracker says only a name and
metres, the choices do not say they must be held, and work between missions is
thin fetch-or-beat.

Evidence: `opus/m049`, `opus/m062`, `opus/134-3`, `opus/139-0`, `opus/m-e9`,
`opus/e7-3`, `codex/run9`, `codex/wall3`, `codex/ice4`

**W4 Zone enemies: 7**

Strength: Cleavers, dockers, baton guards, toll guns, slingers, spears, dash
swords and twin knives each ask for a different answer. Tung's men using
stolen front doors as shields is a great idea, and elites lead patrols.

Weakness: The same street men met at level 3 were there at level 11 with
larger numbers, and tougher guards could be told by their health long before
their shape. No rare turned up in either draft.

Evidence: `opus/126`, `opus/127`, `opus/m-g5`, `opus/m-g11`, `codex/ward`,
`codex/toll`, `codex/easy5live`

**W5 Special bosses: 8**

Strength: Each boss has a rule, taught by the room: Kang must be moved one
step, Mrs Yiu lifts you on chains, Yeung punishes spilt tea, Fok fights with
the lamp out, deaf Fung feels your steps, and Tsui hangs your own habits on
the wall. Each has a talk or a story entrance.

Weakness: On every desktop load the Rail King's coach has no roof and no
sides, so his fight is fought on air over an open luggage van. The last
rooftop is bare for such a duel, with a plain grey box standing on it.

Evidence: `opus/m-yiu`, `opus/m-fung`, `opus/m-e2`, `opus/e2-3`, `codex/yiu3`,
`codex/quiet`, `codex/tsui3`, `codex/reel`, `merge/coach-a1`, `merge/coach-f2`

**W6 Combat activities: 6**

Strength: Contracts post new gangs in every district, patrols walk the streets
and heads can be fought again. Holding Kang's doorway against fourteen was a
proper stand, and throwing guards off a moving roof is a joy.

Weakness: Outside missions the fights are mostly "beat three men". The one
repeatable wave fight, for money in the wash house, is written and built, but
its door stays shut in this version. The wave on the cable car belongs to a
mission and is not an activity to come back to.

Evidence: `opus/115`, `opus/m-g5`, `opus/g17-1`, `opus/137-end`, `codex/hit2`,
`codex/ten`, `codex/toll2`, `codex/toll3`

**W7 Non-combat activities: 9**

Strength: Dice and beads at real tables, a radio to tune, lamps to race,
rivets to tap, a cutting kite to fly, an umbrella that rides updrafts and soup
with a cook who talks. In the merge a job to carry fish heads upstairs had the
stair's cats trotting after. Each has its own staging and none feels like
filler.

Weakness: The lamp race and rivets tell the rule but not the next lamp. The
bead table opened at a stake of five when every bet allowed four at most, and
the kite says the line is too short without showing how to win it back.

Evidence: `opus/m-dice`, `opus/h-lamp-1`, `opus/h-radio-1`, `opus/h-rivet-1`,
`opus/m-kite`, `codex/beads`, `codex/win`, `codex/wind2`, `codex/fed`,
`merge/fish-cats2`

**W8 Exploring pays: 7**

Strength: Every district lists its viewpoints and hidden things, with counts
that go up on the map. A look out and a satchel beside the slag paid about
1,300 experience each at level 15, and a look out marks finds near it.

Weakness: The gorge and The long table lookouts are blocked, and the first of
them is in the market a new player falls into. A tall light marks each find,
every prize is called Hidden thing, and most hold coins.

Evidence: `opus/f-0`, `opus/f-3`, `opus/m-find`, `opus/l-2`, `codex/loot`,
`codex/cart`, `codex/thing2`, `merge/lk-gorge-a`, `merge/lk-table-a`

**W9 Density and flow: 7**

Strength: On foot between missions something new came every 5 to 15 seconds: a
tea stall story, a patrol, a contract, a chest, a room to enter. Mission 1
lands four set pieces, and the first quarter of an hour of the other run still
held 22 notices.

Weakness: The same quarter of an hour went quiet twice, for more than a minute
each time, while the player walked back to the car. The long wave in mission 1
is minutes with nothing new to see.

Evidence: `opus/018`, `opus/049`, `opus/108`, `opus/109`, `opus/115`,
`codex/market`, `codex/contracts`, `codex/cable2`, `codex/run9`

**W10 Built well: 6**

Strength: Streets lead somewhere, stairs and lifts join the four heights, and
the tracker offers the quicker travel stop. A long fall opens the umbrella
instead of killing you, and Unstuck and travel both return you to useful
ground.

Weakness: The very first path drops you if you miss its narrow ramp. After a
fall the tracker counts metres on foot and leaves you to find which stair goes
up, and a stair detour swapped districts with no clear way back. Posts, crates
and stalls snag a run.

Evidence: `opus/107`, `opus/105`, `opus/089`, `opus/m-glide`, `codex/heremap`,
`codex/path3`, `codex/turn`, `codex/run8`, `merge/w1-b`

**W11 Happenings: 6**

Strength: Small things go on by themselves: a thief, a quarrel, a shower. The
goldfish run gives a real twenty seconds and resets when you fail, and thefts
run out without you.

Weakness: There is no large public event with a timer, a way to fail and a
signal seen from afar. The thief is easier to find in the log than in the
crowd, and the timed delivery starts at a board with no sign across the
district. A power cut exists in the source and nobody met one.

Evidence: `opus/003`, `opus/115`, `opus/m-glide`, `codex/ice4`, `codex/melt`,
`codex/square`, `codex/part`

**W12 Pillars and charm: 9**

Strength: Height is the pillar and nearly everything uses it: hooks, umbrella,
lifts, fights on roofs. The signature moments are the zone's own: through the
hatch of a moving car, across the gap by hook, both hands on the rope, the red
door, the lever.

Weakness: The vertical play is strongest in missions; in ordinary street
fights height matters much less. After the crossing the brake is easy to lose
from sight.

Evidence: `opus/m049`, `opus/m056`, `opus/138`, `opus/m-f0`, `codex/roof`,
`codex/swing`, `codex/back`, `codex/stand`

## M: Good and fun MMO

| Id  | Criterion                   | Score | Opus | Codex |
|-----|-----------------------------|------:|-----:|------:|
| M1  | Feels alive                 |     7 |    7 |     7 |
| M2  | Levels, con colours, givers |     7 |    8 |     7 |
| M3  | A hub                       |     8 |    8 |     8 |
| M4  | Quests, chat and shops      |     6 |    7 |     6 |
| M5  | Loot and economy            |     6 |    5 |     8 |
| M6  | Core loop                   |     7 |    8 |     7 |
| M7  | Combat is fun and fair      |     8 |    8 |     7 |
| M8  | Movement and mounts         |     7 |    7 |     8 |
| M9  | Camera controls             |     4 |    5 |     3 |
| M10 | Audio (coverage)            |     6 |    7 |     6 |
| M11 | World systems and return    |     6 |    6 |     7 |
| M12 | Verdict                     |     8 |    8 |     8 |

**M1 Feels alive: 7**

Strength: Streets are busy with sellers, porters, eaters and passers-by at
real jobs, and a dragon procession passes the board. After a quest their lines
change: "You can walk through there now. I did. Twice."

Weakness: It is alive like a good single-player city, not like an MMO: no
other adventurers and no chat of any kind. One passer-by's worry followed the
player for a long time.

Evidence: `opus/p-1`, `opus/n-hum2-2`, `opus/117`, `codex/market`,
`codex/part`, `codex/car`, `merge/bird-a`

**M2 Levels, con colours, givers: 7**

Strength: Bands are stated on entering, plates carry levels, wardens wear
crowns and red text warns when a place is far above you. A kill opened level 2
and a new attack in the middle of a fight.

Weakness: Some districts say "Gangs matched to your level", which softens the
bands. Late missions pay so much that small kills stop mattering, and no grey
"!" for outgrown givers was seen.

Evidence: `opus/122`, `opus/115`, `opus/m-dist2`, `opus/m-f0`, `codex/pole`,
`codex/sgt`, `codex/loot`, `codex/shoptry`

**M3 A hub: 8**

Strength: Dragon Gate Square and the Night Market work as hubs: work, trade,
tables, food and stories on adjoining aisles, and Mrs Fong turns the same
market into a story place. The red door grows into a home.

Weakness: The services are spread over two squares and several levels, and
nothing says which is the place to come back to. The trader's prompt is easy
to miss across a laden stall, and labels stack up on the local map.

Evidence: `opus/150`, `opus/l-1`, `opus/076`, `opus/123`, `codex/stall`,
`codex/contracts`, `codex/shop`, `codex/local2`

**M4 Quests, chat and shops: 6**

Strength: Accept, track, travel, turn in, buy, wear and sell all worked every
time, and a kite job carried through past the ending. Buying shows the change
against what you wear.

Weakness: There is no chat at all: Enter and slash do nothing. Walking into a
district takes its contract by itself and puts it over the side job you were
watching, and a sale can't be undone.

Evidence: `opus/111`, `opus/113`, `opus/s-sell-0`, `opus/120`, `codex/follow`,
`codex/sell2`, `codex/toll3`, `codex/chat`, `merge/nm-b`

**M5 Loot and economy: 6**

Strength: Drops have grades and named pieces, traders restock by the clock,
and coins go into gear, food, stakes, coat dyes and a smith who takes scrap.
Early on two purchases emptied the purse and changed the numbers at once.

Weakness: The gains are small: 3 to 7 % damage a blade, and a 1,638-coin coat
adds 72 to 617 health. The Bow slot is dead for the whole game, and the one
bow piece that can be had, paid for a side story, does nothing. One late
mission pays more than a whole early shop.

Evidence: `opus/s-0-1`, `opus/l-3`, `opus/s-sell-0`, `codex/shop`,
`codex/bag`, `codex/upgrade`, `codex/tailor`, `merge/bag-l6`

**M6 Core loop: 7**

Strength: Fight, take the piece, learn a form from a district head, go one
street higher: it holds. Missions close on a title card, a line and a level,
and a new technique went straight into use.

Weakness: The gain from gear is hard to feel beside the gain from levels, and
with one kind of sword the build never really changes. The run that fell at
the start had no finished mission after fifteen minutes.

Evidence: `opus/113`, `opus/117`, `opus/139-0`, `opus/m-f0`, `codex/blade`,
`codex/equipped`, `codex/pole`

**M7 Combat is fun and fair: 8**

Strength: Parry, dodge, hook and heavy each answer a clear sign, few attack at
once, and men off screen get an arrow. A level 5 and 6 gang fell in 18 seconds
with eight parries and felt earned. The first duel with Zhen, checked in the
merge, answers parries with a filling bar and a dry "Good." and was over in
about a minute.

Weakness: There is one kind of sword in twenty levels, and once the signs are
learnt street gangs hardly hurt. Kang and the last duel say Blocked again and
again before they say why, and on a narrow roof bodies hide the swing.

Evidence: `opus/m-g5`, `opus/m-yiu`, `opus/m-e1`, `codex/fight`,
`codex/easy3live`, `codex/finalduel`, `merge/zh-f1`, `merge/zh-f3`

**M8 Movement and mounts: 7**

Strength: Run, dodge, hook and glide join up well. The hatch jump, the lamp
hook and the umbrella lift let you use the space above and beside the road,
and riding on top of a cable car and a train is part of the story.

Weakness: There is no mount. The second mission's wall was fiddly, a lamp post
stops a run dead, and the hook back leaves you hanging with little idea of the
next move.

Evidence: `opus/m-glide`, `opus/018`, `opus/m084`, `codex/jump2`,
`codex/swing`, `codex/back`, `codex/wind2`

**M9 Camera controls: 4**

Strength: The third-person camera is smooth, turns freely and pulls back for
fights, and settings hold its speed. It takes over to line up important talks.

Weakness: The other half is missing. The key list offers a bow on F and more
on 5, and neither does anything, so there is no first-person sight, and
right-click is a heavy cut and never an aim. In lanes and under girders walls
and posts hide the hero.

Evidence: `opus/w-bow-1`, `opus/g11-2`, `opus/011`, `codex/sky3`,
`codex/sky4`, `codex/keys`, `codex/aim12`, `merge/bow-after-F`

**M10 Audio (coverage): 6**

Strength: Coverage is wide: about 3,500 files, with mission music, ambience
and work sounds, fight music that knows how many are on you, recorded voices
with captions, and five sliders.

Weakness: The free city has three calm pieces, picked by height, for more than
a hundred places, with rests between them. Nothing was heard, so this scores
what exists; the sound itself is `?` until somebody listens.

Evidence: `opus/011`, `codex/settings`, `codex/wave2live`, `codex/ward14b`

**M11 World systems and return: 6**

Strength: A city clock turns shops and people. Heads come back, contracts
refill, tables limit a night's loss, and finds, medals, complaint stories and
a kite job are left after the ending. Showers pass over.

Weakness: Day and night do not show: the sky is set once, to an early evening,
and stays there while the clock runs. No daily reset or rotating event was
seen.

Evidence: `opus/s-0-1`, `opus/m-glide`, `opus/l-4`, `codex/win`, `codex/post`,
`codex/tied`, `codex/reopen`

**M12 Verdict: 8**

Strength: Yes. Both reviewers would play another zone by these people: story,
bosses and place reward the hours, and the ending is moving. One went on after
it for a kite job and two more heads.

Weakness: What holds it back is what an MMO needs between missions: a second
weapon, a repeatable fight, a changing sky and other people.

Evidence: `opus/m-e9`, `opus/m-f0`, `opus/m-fung`, `codex/race`, `codex/tied`,
`codex/tsui3`, `codex/gate20`

## A: Well animated, detailed

| Id | Criterion             | Score | Opus | Codex |
|----|-----------------------|------:|-----:|------:|
| A1 | Main character model  |     8 |    8 |     8 |
| A2 | Main character motion |     7 |    7 |     7 |
| A3 | Combat animations     |     8 |    8 |     8 |
| A4 | Enemy models          |     7 |    7 |     7 |
| A5 | Enemy animations      |     7 |    7 |     7 |
| A6 | NPC models            |     6 |    6 |     7 |
| A7 | NPC animations        |     7 |    7 |     8 |
| A8 | Mounts and creatures  |     5 |    4 |   `?` |

**A1 Main character model: 8**

Strength: Ren Tao is a strong figure: woven hat, long red scarf, layered blue
coat with an embroidered hem. He reads at any distance, and a dyed coat shows
at once.

Weakness: His face is stiff in talks, and the painted portrait is finer than
the model and never changes its clothes. New boots or a plated coat are hard
to spot on him.

Evidence: `opus/129-1`, `opus/113`, `opus/p-0`, `codex/pick`, `codex/sky5`,
`codex/post`

**A2 Main character motion: 7**

Strength: Run, dodge, hook, hang and glide have distinct poses. He leans into
turns, tucks his knees for the roof jump, and scarf and coat move with him.

Weakness: Small turns and stops are abrupt. At a stair rail his boots balance
on almost nothing, and in talks he stands still for long stretches.

Evidence: `opus/m-glide`, `opus/m041`, `opus/m084`, `codex/walk`,
`codex/jump2`, `codex/rail`, `codex/wall`

**A3 Combat animations: 8**

Strength: There is a clear line from drawn-back blade to contact to the guard
sailing outward. Parries stop the man in front of you, staggered foes fold,
and the locked blades and the final handclasp are staged with care.

Weakness: The chain of basic cuts repeats quickly, the ultimate is less
striking than its dragon button promises, and in a crowd the change of target
is hard to follow. No shot can be fired, so there is none to judge.

Evidence: `opus/m-g5`, `opus/m025`, `opus/w-ult`, `codex/hit`, `codex/hit2`,
`codex/clash20c`, `codex/hand2`

**A4 Enemy models: 7**

Strength: Bosses are characters at a glance: the doorman, the lift keeper, the
lamp man, Ho with his hard hat, Zhen in her long purple coat.

Weakness: Dockers, runners and baton guards are plain men in grey-blue work
clothes that blur together in the dark. Doctor Lin almost vanishes in the dark
of the clinic.

Evidence: `opus/m-g5`, `opus/m-g11`, `opus/m-yiu`, `opus/135`, `codex/run9`,
`codex/duel`, `codex/lin2`

**A5 Enemy animations: 7**

Strength: Wind-ups are readable and long enough to answer. The shield doors,
Kang's planted feet and Fung listening through the floor are acted, and beaten
guards clear the railing with weight.

Weakness: Waiting men circle in much the same way and put their weapons
through the same space, so the next attacker is hard to pick. Some falls end
in stiff poses.

Evidence: `opus/127`, `opus/m134`, `opus/m-fung`, `opus/g17-2`, `codex/hit2`,
`codex/easy5live`, `codex/toll2`

**A6 NPC models: 6**

Strength: Named people have their own dress and a good painted portrait, and
the cook's apron, the vendors' sleeves and the porters' hats tell their
trades. Ho was recognised when he came back.

Weakness: Bodies and faces are simpler than the city round them, and the
market repeats a few tunics. In phone layout the market crowd is flat-coloured
and nearly faceless at arm's length, and still was after 45 seconds; on
desktop it is so for a few seconds after a jump.

Evidence: `opus/129-1`, `opus/h-radio-0`, `opus/065-1`, `codex/guard2`,
`codex/ho2`, `merge/p2-late`, `merge/p2-late2`, `merge/ph-nm-c`

**A7 NPC animations: 7**

Strength: People work: they mend, carry, sort, serve, eat and lean on rails. A
dragon is really carried through the square, Ho holds out a palm for your
blades, and an audience gets up as a door opens.

Weakness: In talks gestures are few and loops show. Some seated passengers
hold one pose through a confrontation, and at the evening door a few people
look parked in rows.

Evidence: `opus/n-hum2-2`, `opus/h-dice-1`, `opus/p-2`, `codex/ho`,
`codex/car`, `codex/home`, `codex/home2`

**A8 Mounts and creatures: 5**

Strength: There are more animals than either draft met: cats on the western
stair, well made and in several coats, that get up and trot after whoever
carries fish. Goldfish swim in a lit tank, and the dragon, the kites, trains
and cable cars are fine moving things.

Weakness: There is no mount at all. The animals live in a few corners that a
player can miss for the whole game, as both reviewers did, and the Bird
Market's cages show gold light more than birds.

Evidence: `merge/cat-close`, `merge/cat-close2`, `merge/fish-cats2`,
`merge/bird-a`, `codex/fish2`, `opus/005`, `opus/m-kite`, `opus/105`

## U: UI and HUD

| Id  | Criterion                 | Score | Opus | Codex |
|-----|---------------------------|------:|-----:|------:|
| U1  | Title screen              |     8 |    8 |     8 |
| U2  | Loading screen            |     7 |    8 |     7 |
| U3  | HUD minimal               |     5 |    6 |     4 |
| U4  | HUD on the phone          |   `?` |  `?` |   `?` |
| U5  | HUD on desktop            |     7 |    8 |     7 |
| U6  | Minimap                   |     6 |    7 |     6 |
| U7  | World and zone map        |     7 |    8 |     7 |
| U8  | Character and inventory   |     7 |    7 |     8 |
| U9  | Quest HUD and log         |     7 |    8 |     6 |
| U10 | Chat and shop UI          |     5 |    6 |     5 |
| U11 | Hints once, no dev chrome |     4 |    4 |     3 |

**U1 Title screen: 8**

Strength: Rain, lanterns and one figure from behind under the Chinese title
set the tone at once. Play is obvious and rolls into the same street, and a
returning player finds his place.

Weakness: On the phone a returning player is first told "Still rough on a
phone. It plays best on a computer." The three wide buttons cover much of the
lower picture in portrait.

Evidence: `opus/001-title`, `opus/013-0`, `opus/m012`, `codex/title`,
`codex/load`

**U2 Loading screen: 7**

Strength: A framed picture, the place's name and levels, a line heard in the
street or a tip, and honest progress. Loads took 8 to 22 seconds here.

Weakness: The same picture of the square stands behind the Night Market and
mission 2, while White Wards has its own. The rows read like a developer's
log: "347 pieces", "13 shaders", "136 files".

Evidence: `opus/014-3`, `opus/m014`, `codex/travel`, `codex/unstuck`,
`codex/kingdown`, `codex/lin`

**U3 HUD minimal: 5**

Strength: One frame, one tracker, one log and a row of icons in one style, and
the fighting lane stays free. Talks, rides, meals and games clear the rest
away.

Weakness: Health and breath stay on screen with nothing to fight. On desktop
the frame counter and "Rough version. Not finished." never leave, a Fly button
waits in the free city, and a stack of old reward lines sits lower left in
quiet streets.

Evidence: `opus/h-rivet-2`, `opus/076`, `opus/k-1`, `codex/market`,
`codex/loot`, `codex/kitefight`, `merge/w1-a`, `merge/ph-sq`

**U4 HUD on the phone: `?`**

Strength: Not scored: no real phone. In touch emulation both layouts are
clean: one large cut disc of 92 px and six smaller ones of 53 to 60 px, a
stick, nothing overlapping.

Weakness: Notes only: in portrait the tracker fills a good part of the upper
right, Fly and the frame counter sit under the health bar, and the technique
disc changes sides against the cut disc when the phone is turned.

Evidence: `opus/m-port`, `opus/m-land`, `codex/portrait`, `codex/land`,
`merge/ph-nm-a`, `merge/ph-sq`, `merge/coach-phone`

**U5 HUD on desktop: 7**

Strength: A full bar with keys, techniques, ultimate and experience, a target
frame with stagger, compass, tracker and log. It reads as an MMO at once, and
signs over a foe's head name the key to press.

Weakness: In Tsui's room her card counters lie on top of the fight log. The
tracker covers district signs and lit windows, and long quest text makes three
blocks of it.

Evidence: `opus/076`, `opus/m-g5`, `opus/h-lamp-0`, `codex/fight2`,
`codex/hit`, `codex/reel`

**U6 Minimap: 6**

Strength: It turns with you, draws the real street outline and marks stops,
food, shops, goals and foes in a few clear shapes. Foes stay on it when bodies
hide the next swing.

Weakness: In the Night Market the marks pile into one knot. It is dark on
dark, and in a city this tall it says little of what is above or below, which
is what the first walk needs.

Evidence: `opus/h-rivet-0`, `opus/m-g5`, `codex/square6`, `codex/roof2`,
`codex/gate`, `merge/ph-nm-c`, `merge/dt-nm-c`

**U7 World and zone map: 7**

Strength: The city map is a lovely answer to a tall city: four sheets, one
above the other, with a line through where you stand, and a side panel with
finds, stories and a Travel button.

Weakness: Labels cover one another on the local sheet and crowd the middle
one, and the top and bottom sheets are thin strips. Neither view shows how two
pins at different heights connect.

Evidence: `opus/l-2`, `opus/122`, `opus/077`, `codex/stop3`, `codex/citymap`,
`codex/local2`, `codex/heremap`

**U8 Character and inventory: 7**

Strength: One clear screen: what you wear, what you carry, what changes if you
put it on, coins and scrap below. Red and green compare quickly, and one Enter
swaps a blade.

Weakness: One of five slots, Bow, is of no use for the whole game. Stats are
few, the page does not list the forms you have learnt, and a dressed hero
starts with every slot empty.

Evidence: `opus/l-3`, `opus/113`, `opus/072`, `codex/character`,
`codex/blade`, `codex/equipped`, `merge/bag-l6`

**U9 Quest HUD and log: 7**

Strength: The next step is named with a distance, a pointer and the quicker
way by stop. The log splits main, running and available stories with a level
on each, and lets you follow another.

Weakness: The diamond gives a bearing without the approach, and "710 m on
foot" can be a hundred metres straight down. A district's contract takes the
side line by itself, and near the ending the tracker is a name and metres.

Evidence: `opus/l-4`, `opus/107`, `opus/e7-3`, `codex/return`, `codex/follow`,
`codex/ridge3`, `merge/nm-b`, `merge/w1-b`

**U10 Chat and shop UI: 5**

Strength: Buying and selling takes one click or one key, prices and gains are
on the row, scrap can be sold all at once, and the trader answers you.

Weakness: There is no chat: no icon, no badge, nowhere to write. The street's
talk goes by in the fight log and can't be answered.

Evidence: `opus/s-0-1`, `opus/s-sell-0`, `opus/111`, `codex/shop`,
`codex/sell1`, `codex/sell2`, `codex/chat`

**U11 Hints once, no dev chrome: 4**

Strength: Hints arrive when they are needed and are short: the double jump at
the hatch, "Stand still. Block.", the tea rule. Most get out of the way
afterwards.

Weakness: Every desktop player sees a frame counter with frame times, "Rough
version. Not finished.", a Fly cheat from the first second and a voice-tool
credit. Some prompts repeat into later fights.

Evidence: `opus/003`, `opus/m134`, `opus/076`, `codex/roof`, `codex/quiet`,
`codex/settings`, `merge/w1-a`

## P: Polished, no slop

| Id | Criterion              | Score | Opus | Codex |
|----|------------------------|------:|-----:|------:|
| P1 | No placeholder         |     5 |    5 |     6 |
| P2 | No slop                |     6 |    7 |     6 |
| P3 | Every seen m2 polished |     6 |    6 |     5 |
| P4 | Physics works          |     6 |    7 |     5 |
| P5 | Stability              |     6 |    6 |     7 |
| P6 | Steady frame rate      |   `?` |  `?` |   `?` |
| P7 | Sanity check of done   |     7 |    7 |     7 |

**P1 No placeholder: 5**

Strength: On desktop the streets, stalls and cable cars are finished work,
down to fittings and warning signs. Nothing grey or stencilled was met on foot
there.

Weakness: The train's roofs and sides are missing on desktop. In phone layout
the market crowd is flat stand-ins, and the log says that signs, awnings and
house fronts of the plain city keep "the plain boxes". A bare grey box stands
on the last rooftop.

Evidence: `merge/coach-a1`, `merge/coach-side`, `merge/p2-late2`,
`merge/ph-nm-c`, `opus/093`, `opus/e2-3`, `codex/market`, `codex/jump`

**P2 No slop: 6**

Strength: One hand is visible across a very large city, in signs, cloth,
lamps, food and talk. No filler text was met.

Weakness: Two lookouts film an awning and an iron wall, one loading picture
serves for several places, the shop opening behind Yun is plain black, and one
talk is framed on the hero's back.

Evidence: `opus/123`, `opus/125-0`, `codex/yun`, `codex/travel`,
`codex/kingdown`, `merge/lk-gorge-a`, `merge/lk-table-b`

**P3 Every seen m2 polished: 6**

Strength: Most streets hold in a full turn, with something made for each side,
and there are undersides and rails even below the main road.

Weakness: Turn round at some stops and there is an empty dark corner or a wall
of flat brown. From height the edge of the city is a cut block in a plain sea.

Evidence: `opus/142`, `opus/143`, `opus/d-sparrow-b`, `opus/e2-3`,
`codex/sky3`, `codex/sky6`, `codex/below`, `merge/bird-c`, `merge/cat2-2`

**P4 Physics works: 6**

Strength: Falls, hooks, throws, pushed men and gliding behaved for hours.
Moving roofs carry the hero properly, and wind lifts and holds the open
umbrella.

Weakness: He can perch astride a stair rail or wedge behind crates in a fight,
and buildings often swallow the camera. The edge of the boarding ramp is hard
to square with the rail you see.

Evidence: `opus/m025`, `opus/m-glide`, `codex/swing`, `codex/hang`,
`codex/rail`, `codex/cable`, `codex/wind2`, `merge/zh-fight0`

**P5 Stability: 6**

Strength: No crash, no lost save and no fall out of the world in many hours
over desktop, portrait and landscape. The ending and the chosen hand survived
a reload.

Weakness: One picture fails on every desktop load of the train in mission 2:
the coach passes more values between shader stages than the browser's default
allows. Unstuck was needed twice after awkward landings.

Evidence: `opus/093`, `opus/106`, `merge/coach-a0`, `merge/coach-side`,
`merge/coach-phone`, `codex/unstuck`, `codex/reset`, `codex/reopen`

**P6 Steady frame rate: `?`**

Strength: Not scored. On this Mac the counter mostly read 20 to 60 in every
layout, on hardware WebGPU, and it shows the longest frame as well.

Weakness: Arriving in a district had single frames of 200 to 770 ms. The Mac
was shared and emulation is not a phone, so the row stays open.

Evidence: `opus/m-port`, `opus/h-radio-0`, `codex/market`, `codex/ho2`,
`merge/p2-late`, `merge/dt-nm-c`

**P7 Sanity check of done: 7**

Strength: All three parts exist. Missions 1 and 3 ran start to end unaided,
death puts you back at the fight with coins and experience kept, and the
ending has a title card, a reward, a saved choice and things to do after.

Weakness: Nobody ran levels 1 to 20 in one line. Parts of mission 2, the
middle bands and mission 20 were entered by query, saves or debug travel.

Evidence: `opus/m062`, `opus/m117`, `opus/139-0`, `opus/m-f0`, `codex/death`,
`codex/kingdown`, `codex/endtitle`, `codex/post`, `codex/reopen`

## W9 timings

Two unaided starts, by the game's clock, with menus and tool pauses out.

**Desktop, the first quarter of an hour (Codex).** It fell off the
boarding edge in the first minute and found the market instead.

| Game time   | What happened                                 | Kind         |
|-------------|-----------------------------------------------|--------------|
| 0:00-0:40   | Lantern square, then the fall into the market | 2 notices    |
| 0:40-1:20   | Awnings, a telescope, a bright sack           | 2 notices    |
| 1:20-2:10   | A stair to The Well, back by Unstuck          | notice       |
| 2:10-2:55   | Paper birds, a find, a job board              | 3 notices    |
| 2:55-4:40   | The ice job, failed twice; the bead table     | 3 notices    |
| 4:40-5:40   | A bet lost; a sword and a coat bought         | interactions |
| 5:40-6:20   | A quarrel, the dragon, a thief                | 3 notices    |
| 6:20-8:45   | Falls again, walks back, nothing new          | gap          |
| 8:45-9:35   | Noodles; the lit gate seen head on            | notice       |
| 9:35-11:50  | Misses the ramp again, nothing new            | gap          |
| 11:50-15:00 | Cable car: inspection, hatch, waves, hook     | set piece    |

About 22 notices, 14 interactions and one long set piece: 41 s, 64 s and 15
min apart on average. The aim is a notice per 20 to 40 s, an interaction per 1
to 2 min and a set piece per 5 to 15 min.

**Portrait by touch, mission 1 (Opus).** Its second start; on the first it
went over the same edge.

|  Time (s) | What was new                         | Kind        |
|----------:|--------------------------------------|-------------|
|        17 | Thief, then the dragon dance         | notice      |
|        49 | The Well and the cable car           | notice      |
|       118 | Fight on the cable car roof          | set piece   |
|       220 | Second wave                          | interaction |
|   275-289 | The other car; it starts to move     | 2 notices   |
|       316 | Hanging from the car by the hook     | set piece   |
|   418-789 | Ten-man wave, nothing new to see     | gap         |
|   790-812 | Ho, then the duel you cannot win     | set piece   |
|   877-911 | Title card, the fall into the market | set piece   |
| 993-1,074 | Sergeant, Mrs Fong, mission done     | payoff      |

On foot between missions the same reviewer met something new every 5 to 15
seconds.

## Top five strengths

1. A city with a face of its own in every district, painted by one hand
   (G1, G2, G5, W2).
2. Missions and dialogue that change shape each time and end on a real
   choice (W3, W12).
3. Bosses that each teach one rule from what is in the room, and then
   test it (W5, M7).
4. Side games with their own staging: beads, kites, rivets, a radio, a
   stair of cats (W7).
5. The cable car: talk, hatch, roof fight and a hook across the gap, all
   in the first mission (W1, W12).

## Top ten gaps

Ranked by how much fixing each would raise W and M.

1. **One kind of weapon.** The bow is listed on the keys and in the bag
   and can never be used, and no other blade or gun turned up. It holds
   down M5, M6, M7 and M9.
2. **No fight to come back to.** The wave fight for money is written and
   built, and its door in the Black Streets is shut (W6, M6, M11).
3. **The first path is easy to fall off and hard to get back to.** Light
   the mouth of the boarding ramp, close the open edge beside it, and
   after a fall name the stair up (W1, W9, W10, U9).
4. **The Rail King's coach has no roof or sides on desktop,** in his own
   set piece (W5, P1, P5).
5. **The sky never changes** while the city's clock runs (M11, G3).
6. **No large public event** with a timer, a way to fail and a signal
   seen from afar (W11, M1).
7. **It isn't alive as an MMO:** no chat and no other adventurers (M1,
   M4, U10).
8. **Street foes repeat** from level 3 to 11, and gear hardly matters
   beside levels (W4, M5, M6).
9. **No mount,** and animals only in corners few will find (M8, A8).
10. **Blocked views:** two lookouts that film an awning and an iron
    wall, and lanes where posts hide the hero (W8, G4, M9).

## Fix first

No P row scored 0 to 2. Broken or misleading things, in order:

- **The hollow coach in mission 2.** Pass one value fewer between the
  shader stages, or ask the device for a higher limit where it has one.
  Then look at it on a desktop, not only in phone layout.
- **The bow.** Hide the slot, F, 5 and the Crossbow string, or let the
  bow be drawn, with first-person sights and a right-click toggle.
- **The boarding ramp** in the first minute: a wider mouth, and no open
  edge beside it.
- **The two blocked lookouts,** The gorge and The long table.
- **What every player sees of the workshop:** the frame counter, "Rough
  version. Not finished.", the Fly button, the voice-tool credit.
- **The market crowd in phone layout,** which stays flat-coloured at
  arm's length.
- **The bead table,** which opens at a stake no bet accepts.
- **The ending's choices:** say that the key must be held, and give the
  walk to the red door an instruction.
- **Small:** the hero sinks about a centimetre a minute into the cable
  car roof while a talk waits.

## Disagreements

The drafts differ by 3 or more, or one of them is `?`, on three rows.

| Row | Opus | Codex | Merged |
|-----|-----:|------:|-------:|
| W1  |    9 |     6 |      7 |
| M5  |    5 |     8 |      6 |
| A8  |    4 |   `?` |      5 |

- **W1.** The hook is as good as Opus says. But its own play log records that
  it overshot the car and fell 26 m on the first try, which its row leaves
  out, and Codex fell too. In the merge, steering at the marker boarded the
  car in about eight seconds, twice out of twice, and a run that did not steer
  went over at the same spot. A clear goal with a trap before it: 7.
- **M5.** The shops are as Codex shows them: restocked by the clock, graded,
  with dyes, food and scrap to spend on. The numbers are as Opus shows them: a
  few per cent a piece, and one slot in five that does nothing for the whole
  game, which the Codex row does not mention. A working economy whose goods
  hardly matter: 6.
- **A8.** Opus met no animal and Codex had no sample. The merge found cats on
  the western stair and played the job that has them walk up behind the hero;
  they are good models with good motion. Still no mount, which is half the
  row: 5.

Rows two points apart, and what decided them:

- **W6, 6 over 8.** The Codex score rests on a mission's wave and one
  contract, and its own note calls contracts a body count. The source confirms
  that the wave fight's door is shut.
- **W9, 7.** The density is real wherever one walks; so are two dead stretches
  in the only unbroken quarter of an hour.
- **W10, 6 and P4, 6.** The Codex falls and snags are a player's. The hero
  inside the roof, which Opus counted, is not.
- **M9, 4.** The camera itself earns more than a 3, but half of what the row
  asks for does not exist and the key list says it does.
- **U3, 5.** Two things it does well, the clear middle and the way talks and
  games empty the screen; four that never leave it.
- **U9, 7.** The marker does lead to the car and the log is good. It fails
  after a fall and near the ending.

Where the drafts sat a point apart, the fault or strength that one had missed
decided: blocked lookouts (G4, W8), the coach (W5), unplayed middle missions
(W3), the phone crowd (A6, P1), the dead Bow slot (U8), and the cats (W7).

**Found wrong in the drafts**

- Opus: the Bow slot does not stay empty for good; a side story fills
  it once, to no effect. A sale does not always go one row at a time;
  scrap has a Sell all button. "Next to no animals" is not so. The hero
  inside the roof, listed under W10 and P4, needs the hour's idling the
  draft mentions. Two points are incomplete: the coach fault is given
  without saying that phone layout draws it, and the plain people last a
  few seconds on desktop but were still there after 45 in phone layout.
  Its first fall, in its play log, is missing from W1.
- Codex: its boss row does not mention the missing coach that its own
  pictures show. Its first narrow pictures were made with a mouse and
  show the desktop bar at phone width; no row here uses them for the
  layout.

`U4` and `P6` stay `?` in both drafts and here: they need a real phone.
M10 is scored on what exists, never on how it sounds.

## Launch

From the root of a prepared copy of the reviewed SHA, with its built
`site/` folder:

```bash
node tools/media/serve.mjs --dir site --port 5506
agent-browser --session <name> --webgpu --args "--mute-audio" \
  open http://127.0.0.1:5506/
```

`?city=city&stories=all&from=<quest>.<step>[.<beat>]&stand=x,y,z` starts
any beat, and an empty profile starts a new player. The train fight is
`from=m2.king.king&stand=187,285.05,-3.4`; the first duel is
`from=m1.ten.both-hands`. Phone layout needs a touch screen in emulation
with a short side under 600 px. Click the picture once before turning
the view with the mouse.

## Verdict

Yes, this is a fun zone, and at its best it is above the bar. The city is
beautiful and different at every height, the missions are inventive and well
written, the bosses teach before they test, and the side games are treats.
What keeps it from being a great MMO zone sits between the missions: one kind
of sword, a bow that is promised and cannot be drawn, no fight to come back
to, a sky that stays at dusk, and nobody else about. Two things hurt sooner:
the first path dropped both reviewers off its edge, and on desktop the train
of mission 2 has no roof. The story is close to done; the everyday game around
it still needs work.

## Scores as data

```json
{
 "zone": "Nine Dragon",
 "side": "cleanroom",
 "sha": "620d5cd5e04a40bffe3511d1847235e1b097da94",
 "author": "merged",
 "scores": {
  "G1": 8,
  "G2": 8,
  "G3": 8,
  "G4": 6,
  "G5": 8,
  "G6": 7,
  "W1": 7,
  "W2": 9,
  "W3": 8,
  "W4": 7,
  "W5": 8,
  "W6": 6,
  "W7": 9,
  "W8": 7,
  "W9": 7,
  "W10": 6,
  "W11": 6,
  "W12": 9,
  "M1": 7,
  "M2": 7,
  "M3": 8,
  "M4": 6,
  "M5": 6,
  "M6": 7,
  "M7": 8,
  "M8": 7,
  "M9": 4,
  "M10": 6,
  "M11": 6,
  "M12": 8,
  "A1": 8,
  "A2": 7,
  "A3": 8,
  "A4": 7,
  "A5": 7,
  "A6": 6,
  "A7": 7,
  "A8": 5,
  "U1": 8,
  "U2": 7,
  "U3": 5,
  "U4": null,
  "U5": 7,
  "U6": 6,
  "U7": 7,
  "U8": 7,
  "U9": 7,
  "U10": 5,
  "U11": 4,
  "P1": 5,
  "P2": 6,
  "P3": 6,
  "P4": 6,
  "P5": 6,
  "P6": null,
  "P7": 7
 },
 "opus": {
  "G1": 8,
  "G2": 8,
  "G3": 8,
  "G4": 7,
  "G5": 9,
  "G6": 7,
  "W1": 9,
  "W2": 9,
  "W3": 9,
  "W4": 7,
  "W5": 8,
  "W6": 6,
  "W7": 8,
  "W8": 8,
  "W9": 8,
  "W10": 7,
  "W11": 6,
  "W12": 9,
  "M1": 7,
  "M2": 8,
  "M3": 8,
  "M4": 7,
  "M5": 5,
  "M6": 8,
  "M7": 8,
  "M8": 7,
  "M9": 5,
  "M10": 7,
  "M11": 6,
  "M12": 8,
  "A1": 8,
  "A2": 7,
  "A3": 8,
  "A4": 7,
  "A5": 7,
  "A6": 6,
  "A7": 7,
  "A8": 4,
  "U1": 8,
  "U2": 8,
  "U3": 6,
  "U4": null,
  "U5": 8,
  "U6": 7,
  "U7": 8,
  "U8": 7,
  "U9": 8,
  "U10": 6,
  "U11": 4,
  "P1": 5,
  "P2": 7,
  "P3": 6,
  "P4": 7,
  "P5": 6,
  "P6": null,
  "P7": 7
 },
 "codex": {
  "G1": 8,
  "G2": 8,
  "G3": 8,
  "G4": 6,
  "G5": 8,
  "G6": 7,
  "W1": 6,
  "W2": 8,
  "W3": 8,
  "W4": 8,
  "W5": 9,
  "W6": 8,
  "W7": 9,
  "W8": 7,
  "W9": 6,
  "W10": 5,
  "W11": 7,
  "W12": 9,
  "M1": 7,
  "M2": 7,
  "M3": 8,
  "M4": 6,
  "M5": 8,
  "M6": 7,
  "M7": 7,
  "M8": 8,
  "M9": 3,
  "M10": 6,
  "M11": 7,
  "M12": 8,
  "A1": 8,
  "A2": 7,
  "A3": 8,
  "A4": 7,
  "A5": 7,
  "A6": 7,
  "A7": 8,
  "A8": null,
  "U1": 8,
  "U2": 7,
  "U3": 4,
  "U4": null,
  "U5": 7,
  "U6": 6,
  "U7": 7,
  "U8": 8,
  "U9": 6,
  "U10": 5,
  "U11": 3,
  "P1": 6,
  "P2": 6,
  "P3": 5,
  "P4": 5,
  "P5": 7,
  "P6": null,
  "P7": 7
 },
 "notes": {
  "G1": {
   "s": "A stacked Hong Kong at dusk with a style of its own: painted plaster, wet stone, neon and lanterns under a violet sky. The title, the cable car over the gorge and the first look down the Night Market are wow frames, and the red scarf leads the eye through all of them.",
   "w": "Close up, some faces and hands are plain beside that city. The last tower deck, a blank floor and a thin mast, has to carry the story's biggest reunion with little help.",
   "e": "opus/001-title, opus/076, opus/m-dist1, opus/m-dist2, codex/start, codex/market, codex/clash20c"
  },
  "G2": {
   "s": "Set dressing is dense and particular: radios on a repair shelf, hanging straps and a bilingual warning in the cable car, washing, gas bottles, fruit, hand-painted signs. Hum Street and the radio bench could each be a small diorama.",
   "w": "Several shop backs end in black recesses, and corners beside some travel stops are bare concrete. Large lit window bands read as flat sheets up close, and potted plants near the lens are a few flat blades.",
   "e": "opus/h-radio-0, opus/n-hum2-2, opus/143, codex/jump, codex/stall, codex/yun, codex/sky7, merge/riv-1"
  },
  "G3": {
   "s": "Warm lamps against a cold sky do most of the work and do it well: slag glow in the Foundry, cyan and amber on wet paving, bulbs over stalls. Rain and haze set the towers behind one another, and the sunset throws long shadows over the last roof.",
   "w": "It is one fixed evening. The clinic loses its boss against a black wall, a few lanes leave the hero a silhouette, and the brightest food lights wash out hands and steam.",
   "e": "opus/f-0, opus/d-foundry-a, opus/143, codex/heat, codex/leverdone, codex/lin2, codex/fish2"
  },
  "G4": {
   "s": "Arrivals are framed on purpose: the gate holds a whole cable car between red posts, and the kite street and the garden tea house open like pictures. The last count turns a skyline into one family's window.",
   "w": "Two of the five lookouts tried in the merge show the wrong thing, as they did for Codex: The gorge films the underside of an awning, The long table a wall of corrugated iron. Talk cameras sometimes put a post or the hero's own hat before the speaker, and from the last tower the city ends in a cut block on a flat sea.",
   "e": "codex/square6, codex/lastlight, codex/vista, codex/long, merge/lk-gorge-b, merge/lk-table-b, merge/lk-cloud-a, opus/125-0, opus/e2-3"
  },
  "G5": {
   "s": "More than twenty districts were seen and most can be named from one still. Hum Street has wire and radios, the Foundry orange slag, White Wards mint tile, the Bird Market gold cages, Kite Roofs paper fish, the Drowned Market black water.",
   "w": "All of them share one dusk sky, and the concrete ones (First Station, Coffin Row, the long stairs) sit close together. On some indoor landings only the banner told the player that the district had changed.",
   "e": "opus/m-dist1, opus/m-dist2, opus/m140, codex/ward14, codex/postmap, codex/turn, merge/bird-a, merge/cat1-2"
  },
  "G6": {
   "s": "Blade sparks, red strike lanes, rain, slag light and paper confetti belong to the painting. The updraft carries scraps past the umbrella, and the dark lamp fight with Fok turns an effect into a rule.",
   "w": "The ultimate, Nine Dragons, looked modest when fired with nobody near. Ordinary cuts leave small marks and floating numbers, and gold beams over finds can hide the find itself.",
   "e": "opus/m-fok, opus/w-ult, opus/m-g5, codex/hit, codex/wind, codex/heat, codex/sky5"
  },
  "W1": {
   "s": "Within seconds a thief runs past and a dragon dance crosses the square, and the waiting cable car is a concrete goal. Steered at the marker, the walk to it took about eight seconds in the merge, twice out of twice, and the first fight has a view, a hazard and a joke.",
   "w": "The way on is a narrow ramp over a long drop. Both reviewers went over the edge on their first try, and so did a run in the merge that held one line and never steered. One lost eleven minutes getting back, because the tracker then names the square above and not the stair to it. The ten-man wave later goes on too long.",
   "e": "opus/003, opus/005, opus/009, opus/018, codex/p1, codex/gate, codex/cable2, merge/w1-run1, merge/w1-b"
  },
  "W2": {
   "s": "A whole city: 20 main missions, 31 side stories and about 110 built places from the river to the roofs for levels 1 to 20. The districts visited each had their own trade, contract, food and people, with playable differences from the lowest quay to the top deck.",
   "w": "Street gangs carry the same types up into the teens, so the middle of the range leans on place more than on foes. The wash house, where men fight in waves for money, is built and its door is shut.",
   "e": "opus/m-dist1, opus/m-dist2, opus/122, opus/l-2, codex/power, codex/wardstreet, codex/planks, codex/gate20"
  },
  "W3": {
   "s": "The best thing here. Missions change shape each time: a duel you cannot win, a doorman beaten by standing still, a painted door carried home, a climb that becomes a talk about who died when the power failed. The writing is short, dry and human, and the ending makes you choose with your hands.",
   "w": "Only missions 1 and 3 were played whole, and 2 and 20 in long parts, so the middle rests on samples. Near the end the tracker says only a name and metres, the choices do not say they must be held, and work between missions is thin fetch-or-beat.",
   "e": "opus/m049, opus/m062, opus/134-3, opus/139-0, opus/m-e9, opus/e7-3, codex/run9, codex/wall3, codex/ice4"
  },
  "W4": {
   "s": "Cleavers, dockers, baton guards, toll guns, slingers, spears, dash swords and twin knives each ask for a different answer. Tung's men using stolen front doors as shields is a great idea, and elites lead patrols.",
   "w": "The same street men met at level 3 were there at level 11 with larger numbers, and tougher guards could be told by their health long before their shape. No rare turned up in either draft.",
   "e": "opus/126, opus/127, opus/m-g5, opus/m-g11, codex/ward, codex/toll, codex/easy5live"
  },
  "W5": {
   "s": "Each boss has a rule, taught by the room: Kang must be moved one step, Mrs Yiu lifts you on chains, Yeung punishes spilt tea, Fok fights with the lamp out, deaf Fung feels your steps, and Tsui hangs your own habits on the wall. Each has a talk or a story entrance.",
   "w": "On every desktop load the Rail King's coach has no roof and no sides, so his fight is fought on air over an open luggage van. The last rooftop is bare for such a duel, with a plain grey box standing on it.",
   "e": "opus/m-yiu, opus/m-fung, opus/m-e2, opus/e2-3, codex/yiu3, codex/quiet, codex/tsui3, codex/reel, merge/coach-a1, merge/coach-f2"
  },
  "W6": {
   "s": "Contracts post new gangs in every district, patrols walk the streets and heads can be fought again. Holding Kang's doorway against fourteen was a proper stand, and throwing guards off a moving roof is a joy.",
   "w": "Outside missions the fights are mostly \"beat three men\". The one repeatable wave fight, for money in the wash house, is written and built, but its door stays shut in this version. The wave on the cable car belongs to a mission and is not an activity to come back to.",
   "e": "opus/115, opus/m-g5, opus/g17-1, opus/137-end, codex/hit2, codex/ten, codex/toll2, codex/toll3"
  },
  "W7": {
   "s": "Dice and beads at real tables, a radio to tune, lamps to race, rivets to tap, a cutting kite to fly, an umbrella that rides updrafts and soup with a cook who talks. In the merge a job to carry fish heads upstairs had the stair's cats trotting after. Each has its own staging and none feels like filler.",
   "w": "The lamp race and rivets tell the rule but not the next lamp. The bead table opened at a stake of five when every bet allowed four at most, and the kite says the line is too short without showing how to win it back.",
   "e": "opus/m-dice, opus/h-lamp-1, opus/h-radio-1, opus/h-rivet-1, opus/m-kite, codex/beads, codex/win, codex/wind2, codex/fed, merge/fish-cats2"
  },
  "W8": {
   "s": "Every district lists its viewpoints and hidden things, with counts that go up on the map. A look out and a satchel beside the slag paid about 1,300 experience each at level 15, and a look out marks finds near it.",
   "w": "The gorge and The long table lookouts are blocked, and the first of them is in the market a new player falls into. A tall light marks each find, every prize is called Hidden thing, and most hold coins.",
   "e": "opus/f-0, opus/f-3, opus/m-find, opus/l-2, codex/loot, codex/cart, codex/thing2, merge/lk-gorge-a, merge/lk-table-a"
  },
  "W9": {
   "s": "On foot between missions something new came every 5 to 15 seconds: a tea stall story, a patrol, a contract, a chest, a room to enter. Mission 1 lands four set pieces, and the first quarter of an hour of the other run still held 22 notices.",
   "w": "The same quarter of an hour went quiet twice, for more than a minute each time, while the player walked back to the car. The long wave in mission 1 is minutes with nothing new to see.",
   "e": "opus/018, opus/049, opus/108, opus/109, opus/115, codex/market, codex/contracts, codex/cable2, codex/run9"
  },
  "W10": {
   "s": "Streets lead somewhere, stairs and lifts join the four heights, and the tracker offers the quicker travel stop. A long fall opens the umbrella instead of killing you, and Unstuck and travel both return you to useful ground.",
   "w": "The very first path drops you if you miss its narrow ramp. After a fall the tracker counts metres on foot and leaves you to find which stair goes up, and a stair detour swapped districts with no clear way back. Posts, crates and stalls snag a run.",
   "e": "opus/107, opus/105, opus/089, opus/m-glide, codex/heremap, codex/path3, codex/turn, codex/run8, merge/w1-b"
  },
  "W11": {
   "s": "Small things go on by themselves: a thief, a quarrel, a shower. The goldfish run gives a real twenty seconds and resets when you fail, and thefts run out without you.",
   "w": "There is no large public event with a timer, a way to fail and a signal seen from afar. The thief is easier to find in the log than in the crowd, and the timed delivery starts at a board with no sign across the district. A power cut exists in the source and nobody met one.",
   "e": "opus/003, opus/115, opus/m-glide, codex/ice4, codex/melt, codex/square, codex/part"
  },
  "W12": {
   "s": "Height is the pillar and nearly everything uses it: hooks, umbrella, lifts, fights on roofs. The signature moments are the zone's own: through the hatch of a moving car, across the gap by hook, both hands on the rope, the red door, the lever.",
   "w": "The vertical play is strongest in missions; in ordinary street fights height matters much less. After the crossing the brake is easy to lose from sight.",
   "e": "opus/m049, opus/m056, opus/138, opus/m-f0, codex/roof, codex/swing, codex/back, codex/stand"
  },
  "M1": {
   "s": "Streets are busy with sellers, porters, eaters and passers-by at real jobs, and a dragon procession passes the board. After a quest their lines change: \"You can walk through there now. I did. Twice.\"",
   "w": "It is alive like a good single-player city, not like an MMO: no other adventurers and no chat of any kind. One passer-by's worry followed the player for a long time.",
   "e": "opus/p-1, opus/n-hum2-2, opus/117, codex/market, codex/part, codex/car, merge/bird-a"
  },
  "M2": {
   "s": "Bands are stated on entering, plates carry levels, wardens wear crowns and red text warns when a place is far above you. A kill opened level 2 and a new attack in the middle of a fight.",
   "w": "Some districts say \"Gangs matched to your level\", which softens the bands. Late missions pay so much that small kills stop mattering, and no grey \"!\" for outgrown givers was seen.",
   "e": "opus/122, opus/115, opus/m-dist2, opus/m-f0, codex/pole, codex/sgt, codex/loot, codex/shoptry"
  },
  "M3": {
   "s": "Dragon Gate Square and the Night Market work as hubs: work, trade, tables, food and stories on adjoining aisles, and Mrs Fong turns the same market into a story place. The red door grows into a home.",
   "w": "The services are spread over two squares and several levels, and nothing says which is the place to come back to. The trader's prompt is easy to miss across a laden stall, and labels stack up on the local map.",
   "e": "opus/150, opus/l-1, opus/076, opus/123, codex/stall, codex/contracts, codex/shop, codex/local2"
  },
  "M4": {
   "s": "Accept, track, travel, turn in, buy, wear and sell all worked every time, and a kite job carried through past the ending. Buying shows the change against what you wear.",
   "w": "There is no chat at all: Enter and slash do nothing. Walking into a district takes its contract by itself and puts it over the side job you were watching, and a sale can't be undone.",
   "e": "opus/111, opus/113, opus/s-sell-0, opus/120, codex/follow, codex/sell2, codex/toll3, codex/chat, merge/nm-b"
  },
  "M5": {
   "s": "Drops have grades and named pieces, traders restock by the clock, and coins go into gear, food, stakes, coat dyes and a smith who takes scrap. Early on two purchases emptied the purse and changed the numbers at once.",
   "w": "The gains are small: 3 to 7 % damage a blade, and a 1,638-coin coat adds 72 to 617 health. The Bow slot is dead for the whole game, and the one bow piece that can be had, paid for a side story, does nothing. One late mission pays more than a whole early shop.",
   "e": "opus/s-0-1, opus/l-3, opus/s-sell-0, codex/shop, codex/bag, codex/upgrade, codex/tailor, merge/bag-l6"
  },
  "M6": {
   "s": "Fight, take the piece, learn a form from a district head, go one street higher: it holds. Missions close on a title card, a line and a level, and a new technique went straight into use.",
   "w": "The gain from gear is hard to feel beside the gain from levels, and with one kind of sword the build never really changes. The run that fell at the start had no finished mission after fifteen minutes.",
   "e": "opus/113, opus/117, opus/139-0, opus/m-f0, codex/blade, codex/equipped, codex/pole"
  },
  "M7": {
   "s": "Parry, dodge, hook and heavy each answer a clear sign, few attack at once, and men off screen get an arrow. A level 5 and 6 gang fell in 18 seconds with eight parries and felt earned. The first duel with Zhen, checked in the merge, answers parries with a filling bar and a dry \"Good.\" and was over in about a minute.",
   "w": "There is one kind of sword in twenty levels, and once the signs are learnt street gangs hardly hurt. Kang and the last duel say Blocked again and again before they say why, and on a narrow roof bodies hide the swing.",
   "e": "opus/m-g5, opus/m-yiu, opus/m-e1, codex/fight, codex/easy3live, codex/finalduel, merge/zh-f1, merge/zh-f3"
  },
  "M8": {
   "s": "Run, dodge, hook and glide join up well. The hatch jump, the lamp hook and the umbrella lift let you use the space above and beside the road, and riding on top of a cable car and a train is part of the story.",
   "w": "There is no mount. The second mission's wall was fiddly, a lamp post stops a run dead, and the hook back leaves you hanging with little idea of the next move.",
   "e": "opus/m-glide, opus/018, opus/m084, codex/jump2, codex/swing, codex/back, codex/wind2"
  },
  "M9": {
   "s": "The third-person camera is smooth, turns freely and pulls back for fights, and settings hold its speed. It takes over to line up important talks.",
   "w": "The other half is missing. The key list offers a bow on F and more on 5, and neither does anything, so there is no first-person sight, and right-click is a heavy cut and never an aim. In lanes and under girders walls and posts hide the hero.",
   "e": "opus/w-bow-1, opus/g11-2, opus/011, codex/sky3, codex/sky4, codex/keys, codex/aim12, merge/bow-after-F"
  },
  "M10": {
   "s": "Coverage is wide: about 3,500 files, with mission music, ambience and work sounds, fight music that knows how many are on you, recorded voices with captions, and five sliders.",
   "w": "The free city has three calm pieces, picked by height, for more than a hundred places, with rests between them. Nothing was heard, so this scores what exists; the sound itself is `?` until somebody listens.",
   "e": "opus/011, codex/settings, codex/wave2live, codex/ward14b"
  },
  "M11": {
   "s": "A city clock turns shops and people. Heads come back, contracts refill, tables limit a night's loss, and finds, medals, complaint stories and a kite job are left after the ending. Showers pass over.",
   "w": "Day and night do not show: the sky is set once, to an early evening, and stays there while the clock runs. No daily reset or rotating event was seen.",
   "e": "opus/s-0-1, opus/m-glide, opus/l-4, codex/win, codex/post, codex/tied, codex/reopen"
  },
  "M12": {
   "s": "Yes. Both reviewers would play another zone by these people: story, bosses and place reward the hours, and the ending is moving. One went on after it for a kite job and two more heads.",
   "w": "What holds it back is what an MMO needs between missions: a second weapon, a repeatable fight, a changing sky and other people.",
   "e": "opus/m-e9, opus/m-f0, opus/m-fung, codex/race, codex/tied, codex/tsui3, codex/gate20"
  },
  "A1": {
   "s": "Ren Tao is a strong figure: woven hat, long red scarf, layered blue coat with an embroidered hem. He reads at any distance, and a dyed coat shows at once.",
   "w": "His face is stiff in talks, and the painted portrait is finer than the model and never changes its clothes. New boots or a plated coat are hard to spot on him.",
   "e": "opus/129-1, opus/113, opus/p-0, codex/pick, codex/sky5, codex/post"
  },
  "A2": {
   "s": "Run, dodge, hook, hang and glide have distinct poses. He leans into turns, tucks his knees for the roof jump, and scarf and coat move with him.",
   "w": "Small turns and stops are abrupt. At a stair rail his boots balance on almost nothing, and in talks he stands still for long stretches.",
   "e": "opus/m-glide, opus/m041, opus/m084, codex/walk, codex/jump2, codex/rail, codex/wall"
  },
  "A3": {
   "s": "There is a clear line from drawn-back blade to contact to the guard sailing outward. Parries stop the man in front of you, staggered foes fold, and the locked blades and the final handclasp are staged with care.",
   "w": "The chain of basic cuts repeats quickly, the ultimate is less striking than its dragon button promises, and in a crowd the change of target is hard to follow. No shot can be fired, so there is none to judge.",
   "e": "opus/m-g5, opus/m025, opus/w-ult, codex/hit, codex/hit2, codex/clash20c, codex/hand2"
  },
  "A4": {
   "s": "Bosses are characters at a glance: the doorman, the lift keeper, the lamp man, Ho with his hard hat, Zhen in her long purple coat.",
   "w": "Dockers, runners and baton guards are plain men in grey-blue work clothes that blur together in the dark. Doctor Lin almost vanishes in the dark of the clinic.",
   "e": "opus/m-g5, opus/m-g11, opus/m-yiu, opus/135, codex/run9, codex/duel, codex/lin2"
  },
  "A5": {
   "s": "Wind-ups are readable and long enough to answer. The shield doors, Kang's planted feet and Fung listening through the floor are acted, and beaten guards clear the railing with weight.",
   "w": "Waiting men circle in much the same way and put their weapons through the same space, so the next attacker is hard to pick. Some falls end in stiff poses.",
   "e": "opus/127, opus/m134, opus/m-fung, opus/g17-2, codex/hit2, codex/easy5live, codex/toll2"
  },
  "A6": {
   "s": "Named people have their own dress and a good painted portrait, and the cook's apron, the vendors' sleeves and the porters' hats tell their trades. Ho was recognised when he came back.",
   "w": "Bodies and faces are simpler than the city round them, and the market repeats a few tunics. In phone layout the market crowd is flat-coloured and nearly faceless at arm's length, and still was after 45 seconds; on desktop it is so for a few seconds after a jump.",
   "e": "opus/129-1, opus/h-radio-0, opus/065-1, codex/guard2, codex/ho2, merge/p2-late, merge/p2-late2, merge/ph-nm-c"
  },
  "A7": {
   "s": "People work: they mend, carry, sort, serve, eat and lean on rails. A dragon is really carried through the square, Ho holds out a palm for your blades, and an audience gets up as a door opens.",
   "w": "In talks gestures are few and loops show. Some seated passengers hold one pose through a confrontation, and at the evening door a few people look parked in rows.",
   "e": "opus/n-hum2-2, opus/h-dice-1, opus/p-2, codex/ho, codex/car, codex/home, codex/home2"
  },
  "A8": {
   "s": "There are more animals than either draft met: cats on the western stair, well made and in several coats, that get up and trot after whoever carries fish. Goldfish swim in a lit tank, and the dragon, the kites, trains and cable cars are fine moving things.",
   "w": "There is no mount at all. The animals live in a few corners that a player can miss for the whole game, as both reviewers did, and the Bird Market's cages show gold light more than birds.",
   "e": "merge/cat-close, merge/cat-close2, merge/fish-cats2, merge/bird-a, codex/fish2, opus/005, opus/m-kite, opus/105"
  },
  "U1": {
   "s": "Rain, lanterns and one figure from behind under the Chinese title set the tone at once. Play is obvious and rolls into the same street, and a returning player finds his place.",
   "w": "On the phone a returning player is first told \"Still rough on a phone. It plays best on a computer.\" The three wide buttons cover much of the lower picture in portrait.",
   "e": "opus/001-title, opus/013-0, opus/m012, codex/title, codex/load"
  },
  "U2": {
   "s": "A framed picture, the place's name and levels, a line heard in the street or a tip, and honest progress. Loads took 8 to 22 seconds here.",
   "w": "The same picture of the square stands behind the Night Market and mission 2, while White Wards has its own. The rows read like a developer's log: \"347 pieces\", \"13 shaders\", \"136 files\".",
   "e": "opus/014-3, opus/m014, codex/travel, codex/unstuck, codex/kingdown, codex/lin"
  },
  "U3": {
   "s": "One frame, one tracker, one log and a row of icons in one style, and the fighting lane stays free. Talks, rides, meals and games clear the rest away.",
   "w": "Health and breath stay on screen with nothing to fight. On desktop the frame counter and \"Rough version. Not finished.\" never leave, a Fly button waits in the free city, and a stack of old reward lines sits lower left in quiet streets.",
   "e": "opus/h-rivet-2, opus/076, opus/k-1, codex/market, codex/loot, codex/kitefight, merge/w1-a, merge/ph-sq"
  },
  "U4": {
   "s": "Not scored: no real phone. In touch emulation both layouts are clean: one large cut disc of 92 px and six smaller ones of 53 to 60 px, a stick, nothing overlapping.",
   "w": "Notes only: in portrait the tracker fills a good part of the upper right, Fly and the frame counter sit under the health bar, and the technique disc changes sides against the cut disc when the phone is turned.",
   "e": "opus/m-port, opus/m-land, codex/portrait, codex/land, merge/ph-nm-a, merge/ph-sq, merge/coach-phone"
  },
  "U5": {
   "s": "A full bar with keys, techniques, ultimate and experience, a target frame with stagger, compass, tracker and log. It reads as an MMO at once, and signs over a foe's head name the key to press.",
   "w": "In Tsui's room her card counters lie on top of the fight log. The tracker covers district signs and lit windows, and long quest text makes three blocks of it.",
   "e": "opus/076, opus/m-g5, opus/h-lamp-0, codex/fight2, codex/hit, codex/reel"
  },
  "U6": {
   "s": "It turns with you, draws the real street outline and marks stops, food, shops, goals and foes in a few clear shapes. Foes stay on it when bodies hide the next swing.",
   "w": "In the Night Market the marks pile into one knot. It is dark on dark, and in a city this tall it says little of what is above or below, which is what the first walk needs.",
   "e": "opus/h-rivet-0, opus/m-g5, codex/square6, codex/roof2, codex/gate, merge/ph-nm-c, merge/dt-nm-c"
  },
  "U7": {
   "s": "The city map is a lovely answer to a tall city: four sheets, one above the other, with a line through where you stand, and a side panel with finds, stories and a Travel button.",
   "w": "Labels cover one another on the local sheet and crowd the middle one, and the top and bottom sheets are thin strips. Neither view shows how two pins at different heights connect.",
   "e": "opus/l-2, opus/122, opus/077, codex/stop3, codex/citymap, codex/local2, codex/heremap"
  },
  "U8": {
   "s": "One clear screen: what you wear, what you carry, what changes if you put it on, coins and scrap below. Red and green compare quickly, and one Enter swaps a blade.",
   "w": "One of five slots, Bow, is of no use for the whole game. Stats are few, the page does not list the forms you have learnt, and a dressed hero starts with every slot empty.",
   "e": "opus/l-3, opus/113, opus/072, codex/character, codex/blade, codex/equipped, merge/bag-l6"
  },
  "U9": {
   "s": "The next step is named with a distance, a pointer and the quicker way by stop. The log splits main, running and available stories with a level on each, and lets you follow another.",
   "w": "The diamond gives a bearing without the approach, and \"710 m on foot\" can be a hundred metres straight down. A district's contract takes the side line by itself, and near the ending the tracker is a name and metres.",
   "e": "opus/l-4, opus/107, opus/e7-3, codex/return, codex/follow, codex/ridge3, merge/nm-b, merge/w1-b"
  },
  "U10": {
   "s": "Buying and selling takes one click or one key, prices and gains are on the row, scrap can be sold all at once, and the trader answers you.",
   "w": "There is no chat: no icon, no badge, nowhere to write. The street's talk goes by in the fight log and can't be answered.",
   "e": "opus/s-0-1, opus/s-sell-0, opus/111, codex/shop, codex/sell1, codex/sell2, codex/chat"
  },
  "U11": {
   "s": "Hints arrive when they are needed and are short: the double jump at the hatch, \"Stand still. Block.\", the tea rule. Most get out of the way afterwards.",
   "w": "Every desktop player sees a frame counter with frame times, \"Rough version. Not finished.\", a Fly cheat from the first second and a voice-tool credit. Some prompts repeat into later fights.",
   "e": "opus/003, opus/m134, opus/076, codex/roof, codex/quiet, codex/settings, merge/w1-a"
  },
  "P1": {
   "s": "On desktop the streets, stalls and cable cars are finished work, down to fittings and warning signs. Nothing grey or stencilled was met on foot there.",
   "w": "The train's roofs and sides are missing on desktop. In phone layout the market crowd is flat stand-ins, and the log says that signs, awnings and house fronts of the plain city keep \"the plain boxes\". A bare grey box stands on the last rooftop.",
   "e": "merge/coach-a1, merge/coach-side, merge/p2-late2, merge/ph-nm-c, opus/093, opus/e2-3, codex/market, codex/jump"
  },
  "P2": {
   "s": "One hand is visible across a very large city, in signs, cloth, lamps, food and talk. No filler text was met.",
   "w": "Two lookouts film an awning and an iron wall, one loading picture serves for several places, the shop opening behind Yun is plain black, and one talk is framed on the hero's back.",
   "e": "opus/123, opus/125-0, codex/yun, codex/travel, codex/kingdown, merge/lk-gorge-a, merge/lk-table-b"
  },
  "P3": {
   "s": "Most streets hold in a full turn, with something made for each side, and there are undersides and rails even below the main road.",
   "w": "Turn round at some stops and there is an empty dark corner or a wall of flat brown. From height the edge of the city is a cut block in a plain sea.",
   "e": "opus/142, opus/143, opus/d-sparrow-b, opus/e2-3, codex/sky3, codex/sky6, codex/below, merge/bird-c, merge/cat2-2"
  },
  "P4": {
   "s": "Falls, hooks, throws, pushed men and gliding behaved for hours. Moving roofs carry the hero properly, and wind lifts and holds the open umbrella.",
   "w": "He can perch astride a stair rail or wedge behind crates in a fight, and buildings often swallow the camera. The edge of the boarding ramp is hard to square with the rail you see.",
   "e": "opus/m025, opus/m-glide, codex/swing, codex/hang, codex/rail, codex/cable, codex/wind2, merge/zh-fight0"
  },
  "P5": {
   "s": "No crash, no lost save and no fall out of the world in many hours over desktop, portrait and landscape. The ending and the chosen hand survived a reload.",
   "w": "One picture fails on every desktop load of the train in mission 2: the coach passes more values between shader stages than the browser's default allows. Unstuck was needed twice after awkward landings.",
   "e": "opus/093, opus/106, merge/coach-a0, merge/coach-side, merge/coach-phone, codex/unstuck, codex/reset, codex/reopen"
  },
  "P6": {
   "s": "Not scored. On this Mac the counter mostly read 20 to 60 in every layout, on hardware WebGPU, and it shows the longest frame as well.",
   "w": "Arriving in a district had single frames of 200 to 770 ms. The Mac was shared and emulation is not a phone, so the row stays open.",
   "e": "opus/m-port, opus/h-radio-0, codex/market, codex/ho2, merge/p2-late, merge/dt-nm-c"
  },
  "P7": {
   "s": "All three parts exist. Missions 1 and 3 ran start to end unaided, death puts you back at the fight with coins and experience kept, and the ending has a title card, a reward, a saved choice and things to do after.",
   "w": "Nobody ran levels 1 to 20 in one line. Parts of mission 2, the middle bands and mission 20 were entered by query, saves or debug travel.",
   "e": "opus/m062, opus/m117, opus/139-0, opus/m-f0, codex/death, codex/kingdown, codex/endtitle, codex/post, codex/reopen"
  }
 },
 "verdict": "Yes, this is a fun zone, and at its best it is above the bar. The city is beautiful and different at every height, the missions are inventive and well written, the bosses teach before they test, and the side games are treats. What keeps it from being a great MMO zone sits between the missions: one kind of sword, a bow that is promised and cannot be drawn, no fight to come back to, a sky that stays at dusk, and nobody else about. Two things hurt sooner: the first path dropped both reviewers off its edge, and on desktop the train of mission 2 has no roof. The story is close to done; the everyday game around it still needs work.",
 "top_strengths": [
  "A city with a face of its own in every district, painted by one hand",
  "Missions and dialogue that change shape each time and end on a real choice",
  "Bosses that each teach one rule from what is in the room, and then test it",
  "Side games with their own staging: beads, kites, rivets, a radio, a stair of cats",
  "The cable car: talk, hatch, roof fight and a hook across the gap in the first mission"
 ],
 "top_gaps": [
  "One kind of weapon: the bow is listed and can never be used",
  "No fight to come back to: the wave fight is built and its door is shut",
  "The first path is easy to fall off and hard to get back to",
  "The Rail King's coach has no roof or sides on desktop",
  "The sky never changes while the city's clock runs",
  "No large public event with a timer, a way to fail and a signal from afar",
  "No chat and no other adventurers",
  "Street foes repeat, and gear hardly matters beside levels",
  "No mount, and animals only in corners few will find",
  "Blocked views: two lookouts, and lanes where posts hide the hero"
 ],
 "fix_first": [
  "The hollow coach in mission 2 on desktop",
  "The bow: hide it everywhere or let it be drawn",
  "The boarding ramp in the first minute",
  "The two blocked lookouts, The gorge and The long table",
  "Frame counter, rough-version chip, Fly button and voice-tool credit",
  "The market crowd in phone layout",
  "The bead table's first stake",
  "The ending's choices: say that the key must be held",
  "The slow sinking into the cable car roof while a talk waits"
 ]
}
```
