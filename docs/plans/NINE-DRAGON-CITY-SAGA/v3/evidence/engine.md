# Engine Row and the foot of the Last Stair

[Playing Both Hands](../PLAY.md#repair-the-path-under-the-player) · [B11](../REVIEW.md#the-thirteen-repairs)

## V02 · Before repairs

Tested the city at `72610018f`, film `878defec-7f242b7d.city.gz`. I used the production player controller in free play, with the city's ground, district solids and terrain. The old rail tests include a jump barrier for missions. Free play ignores it.

The five bad coordinates in the handoff are **where the player ended up**. The [Engine Row walk](../../../../../tools/walks/engine-row.mjs) starts him on the boards at y = 450.12. The following are minima in metres over the 159 ticks from the start of the run through settling, including 42 ticks with the keys up.

| Approach | Start x, z | Facing | Lowest y | What happened |
| --- | --- | --- | ---: | --- |
| Rail by the houses | −225, −145 | east | 440.60 | Landed stunned below the row |
| Tea | −225.2, −158 | east | 440.25 | Landed stunned below the row |
| North rail | −226.6, −176 | east | 448.66 | Lost the street above the stair |
| End of the rock | −234.6, −223.4 | 1.9 radians | 420.35 | Still descending |
| Wind reader's hut | −232, −215.4 | east | 441.84 | Ran up the wall, landed stunned below |

W and Shift start a dodge. Two Space taps at ticks 8 and 33 register as **one jump** in these controller traces. The first press expires in the dodge. A true second jump needs a separate check.

At x = −185 a walk from z = −160.5 stopped at −159.40. From z = −157.5 it stopped at −158.60. The street's south handrail spans the route, with a second barrier in Last Stair. The next test must cross in both directions on foot.

The gap search also found unsafe walks at the crates (−185.7, 400.1, −86.4 and −186.5, 400.1, −86.7), the tea roof (−195.2, 409.5, −102.1), a lower corner (−177.3, 393.8, −139.9) and below Engine Row (−220, 441.7, −106.8). The two Last Roof results are lift entrances. The static search omits both the moving board and its gate.

With sprint held independently of dodge, the same two four-tick presses counted twice. The first two runs reached a higher roof at 453.59 m. North and the end of the rock fell to 420.32 and 415.61 m respectively, and the hut run again landed at 441.84 m. The bars before the gangway and the company gate must stay closed.

### The fitter

With every walking tile loaded, the real fitter and his guard went the length of the beat and back in 37 seconds. At 19 seconds their z coordinates were −171.59 and −173.29. At 37 seconds they were −189.01 and −190.71. This used the level 19 camp, its ordinary movement and dynamic closures from the dressed street. It leaves a question about streamed play. A clear line between two walkable points and a pair of observations six seconds apart cannot establish a full round.
