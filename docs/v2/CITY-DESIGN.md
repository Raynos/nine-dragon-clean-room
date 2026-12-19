# The city, designed

Jake walked the grey city on 2026-12-18: "an absolutely chaotic mess",
"a horizontal and vertical maze", "a maze of alleyways". "It needs to be
designed, it needs to have life breathed into it." He asked for about
ten mockups for each of the 24 Districts.

## What went wrong

The Districts were good ideas in words (`DISTRICTS.md`). The generator
then stacked boxes and threaded streets between them until everything
connected. It tested that you can get anywhere. Nothing tested that you
know where you are. Streets turn for no reason, look alike, and lead to
more streets.

Measured on the old plan (`CITY-LESSONS.md`): you see 25 m of street
ahead on average. The next District is 200 m, 4.4 turns and 3.2 junctions
away, and 15 turns at worst. 14 of 322 streets are 8 m or wider. It was
not only the generator: the streets planned by hand, without its lanes,
score about the same (28 m, 4.5 turns). The new design has to beat these
numbers by a wide margin: at least 60 m of sight on the main route, and
no more than one turn to a neighbour.

## Rules for the new design (draft, to be tested on mockups)

1. **One spine.** One wide, bright, unbroken main route runs from the
   top of the city to the bottom. If you are lost, find it. It is never
   more than one turn away.
2. **A District is one place, not a net of streets.** It has one big
   shape you could draw in five seconds, one heart, one landmark, one
   main street, and at most two or three side loops.
3. **No alley without a reason.** Every side way ends in something (a
   shop, a view, a fight, a secret, a person) and comes back to the main
   street by another way. Buildings are solid between places.
4. **See the next place.** From the heart of each District you see the
   landmark of every District it leads to.
5. **Every link is an event.** Two Districts join by one or two ways you
   remember: a cable car, a stair, a bridge, a train through a tower.
   Never by an alley.
6. **Height is a view.** You can look down on where you came from and up
   at where you are going. Terraces and drops, not floors.
7. **Wide, then narrow.** Squares and main streets of 12 to 40 m; tight
   places are short, chosen, and open onto something big.
8. **Something is going on.** Each District has one thing its people do,
   which you see, hear and smell from the edge.
9. **One look each.** One light colour, one material, one shape of roof
   or sign. Tell it from one unlabelled frame.

## How it gets designed

1. **The whole city's shape:** ten mockups of ten different answers.
   Pick one, or parts of two.
2. **The map:** place the 24 Districts on that shape, with the spine and
   every link drawn. Merge or cut Districts that have no reason to be.
3. **Each District:** five ideas, each painted twice, once from above
   (the layout) and once at eye level (how it feels). Ten pictures. The
   first slice's six come first, then the second slice, then the rest.
4. **Grey again, by hand:** the chosen layout built as plain shapes,
   walked by a stranger who is asked "where are you, and which way is
   the market?" before any of it is dressed.

The controller-true climb and fall tests stay. New ones join them: turns
from each District's heart to its neighbours, how far you see along a
street, dead ends that end in nothing, and landmarks seen from each
heart.

## What stays

Dragon Gate Square's look (Jake likes it), the quests and their people,
moving, fights, sound, the graphics kit, streaming. Quests name places,
so they move with them.
