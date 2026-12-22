# The collapse tester can be fooled

22 December, 02:35. A checker built 47 cases to trick the tester. It gave the wrong answer on
35: it passed 29 pieces of junk and condemned 6 sound things. **"Falls" is usually right.
"Stands" is not proof yet.** The fast tester gives the same answers as the old one, so expect
the same faults in it.

A helper on the other Mac is repairing the old tester now. When it is done, the repaired
tester comes here, and the fast one has to be brought into line with it.

## Until then

- Give every building its own group name. A shared name hides tipping and buckling.
- Never use rock as a beam, a needle or an overhang. The tester never breaks rock. **The start
  ledge and the arch's seats sit in rock, so check those by hand.**
- Draw fill as one block, square to the map, not in layers.
- Leave "cell" alone, except to cut rafts at 2 m.
- Never draw decks as foundations or walls. Cut slim struts at 1 m.
- Look twice where a building's sheltering neighbour falls: its wind is not put back.
- Keep fixing what falls. Don't call any part finished on this tester's word.

## Every fault found

1. Rock never breaks, bends or buckles. rock\_plank: 1 m thick over a 200 m gap reads 4%; by
   hand the stress is 780 MPa against the tool's own 0.5 MPa pull limit for rock.
   rock\_needles: a plaza on 1 m square needles 300 m tall reads 14%; they buckle at 63 m
   alone and 134 m held at both ends. Cause: ground pieces get no internal check.
2. Overhanging rock counts as solid earth if just over 60% of it is covered. rock\_creep:
   ten shelves each 19 m further out, with a tower on the last, read 22%. At 20 m steps the
   same pile falls.
3. A thin rock skin cancels soft ground. rock\_skin: a 10 cm rock plate under the tower on
   made ground turns 125% (falls) into 22% (stands), though the fill below carries the same
   pressure.
4. Whether a deck let into another building is 'on' or 'under' the wall depends on where the
   6 m cutting grid falls. pocket\_deck: the same deck, with 0.5 m of wall under each end,
   stands at 9.5 m height and falls at 12 m. Cause: the tool compares the deck's centre with
   the centre of the wall block.
5. A shared group name hides tipping and buckling even when nothing connects the pieces.
   shared\_name: a 7 x 90 m tower tips alone (tool 1.08, hand 1.03) but reads 46% and stands
   when a low house 80 m away has the same name. pendulum: a post 2.2 times past buckling
   stands because a hanging weight elsewhere shares its name.
6. Wind shelter is worked out once and never updated. lost\_shelter: after both neighbours
   have fallen, the 85 m block still feels 96 kN of wind instead of 8,428 kN. It reads 30%;
   the same block with no neighbours falls at 133%. This matters for walled-city blocks.
7. Several piece kinds are never checked for bending inside a block. sheet\_foundation: 5 cm
   of concrete over 8.8 m reads 8% as a foundation and 1,419% as a slab. sheet\_wall: 8% as
   a wall lying flat, 820% as a slab. one\_big\_cell: flats across a 96 m gap read 20% with
   a large 'cell' and fall at 372% without it.
8. The bottom of a building is judged at four times its real strength where it meets a raft
   or slab. weak\_middle: 35 m of solid concrete on one timber house gives 873 kPa against a
   300 kPa limit, yet reads 75% and stands. Cut at 2 m it reads 301% and falls. Cause: the
   SEAT factor meant for small bearings is applied to the whole footprint.
9. A raft up to 10 m wide is one block, and its edge pressure in wind is skipped.
   one\_block\_raft: a 9 m tower on soil reads 53%. With the raft cut at 2 m it falls at
   122%. By hand the edge pressure is about 1,290 kPa against 900.
10. Fill push is wrong when the fill is drawn in layers. fill\_layers: six layers push with
    2,880 kN where the right figure is 17,280 kN. The wall reads 51% instead of falling at
    247%.
11. Buildings standing on fill add nothing to the push on the wall. house\_behind\_wall: a
    35 m house right behind an 8 m wall leaves the wall at 48%, the same as with no house.
    By hand it adds 1,920 kNm a metre to 512, against about 935 available.
12. A wall let more than 0.3 m into the fill feels no push at all but still counts as
    holding it. wall\_let\_in: 6% at 0.35 m in, falls at 369% at 0.05 m in.
13. Loose-ground faces are easy to hide. fill\_turned: a 30 m upright heap stands once it is
    turned one degree. fill\_gap: a 10 m high, 5 m wide hole in the dam passes because the
    open face is averaged over the whole side. fill\_steps: 42 m of fill at 86 degrees
    passes in 1.4 m steps (largely admitted in the document).
14. Anchors work in soil. anchor\_in\_soil: a deck to one side of a 5 m pad 'bolted' to soil
    stands at 79% because the soil may pull at 1,000 kPa. Without the anchor it falls.
    Geoguide 1 gives Hong Kong soils 0 to 15 kPa of cohesion.
15. A bridge end that slips keeps being held up. slipped\_seat: the thin tower sways 0.35 m
    away from a bridge that only butts it. The end is marked as slipped but still carries
    115 kN on nothing, and the verdict is STANDS.
16. Bridge, beam and stair ends reach 0.25 m, not the documented 0.10 m. short\_bridge: a
    bridge 0.22 m short of both walls stands. Cause: 0.15 m is silently added to each end.
17. The crowd is always everywhere, never only on the bad side. seesaw: a 30 m bridge
    balanced on a 2 m pier stands at 60%. With the crowd on one side it falls (hand: 1,960
    kNm turning against 1,584 holding).
18. Struts shorter than one block cannot buckle. slender\_strut: a 20 cm steel strut 7.2 m
    long carries 935 kN and stands, though it buckles at 685 kN. Cut at 1 m, the tool agrees
    and it falls. Only columns and walls get a slenderness check.
19. Ends of beams thinner than about 0.15 m are joined through their top face instead of
    their end. thin\_strut: a sound 13 cm strut carrying about 75 kN is 'sheared' at 160%. A
    16 cm strut in the same place reads 11%.
20. Punching through slabs is not checked. punching: 1,725 kN on a 0.32 m column under a 0.3
    m deck gives 1.61 MPa. The cited concrete code allows 0.83, or 1.04 without its safety
    factor, for a slab with 1% bars and no links. The tool reads 80% and never mentions it.
    Its 2 MPa concrete shear limit is therefore about twice the code figure for slabs, not
    'set low on purpose'.
21. The pull of a stay on what it is tied to is not judged. stay\_end: about 1,300 kN pulls
    on 0.046 m2 of wall, 28 MPa against the tool's own 5 MPa pull limit for concrete. The
    stay reads 5% and everything stands.
22. The same post drawn several times in one place counts several times, with no warning.
    post\_four\_times: 49% when drawn four times, falls at 132% when drawn once.
23. How far rubble falls makes no difference. long\_drop: a 45 tonne block let go from 1 m
    and from 100 m gives identical results, because every landing counts as twice the
    weight. That is the answer for a drop of zero height.
24. The tool stops after 60 rounds and still prints a final percentage. slow\_zipper: 39%
    lost is reported while the deck is still coming down; allowed 500 rounds, the rest of
    the deck goes too. A 'stopped' line is printed but the verdict ignores it. The document
    quotes a 74-round run that the command line cannot do.
25. Natural slopes are condemned. soil\_slope: 12 m of soil at 30 degrees drawn in 2 m steps
    slumps. In 1.4 m steps it stands. Geoguide 1 gives 35 to 42 degrees for compacted Hong
    Kong fill.
26. Real slim towers are condemned. real\_pencil: a tower shaped like Highcliff in Hong Kong
    (252 m, slenderness 1 to 20, finished 2003) falls at 201% even as the strongest building
    kind at double strength. Source:
    https://old.skyscraper.org/EXHIBITIONS/SKY\_HIGH/nw\_16.php. The 12.6 m width is derived
    from the 1 to 20 ratio.
27. Weaknesses the document already admits, now confirmed: heel\_wall (earth on the heel is
    ignored, so a sound wall falls; hand 1,152 kNm holding against 216 turning),
    leaning\_pair (a block leaning on a stout house falls), air\_gaps (loose slabs with 9 cm
    of air between them stand).
28. Undocumented blast settings: after a blast the tool uses only a fifth of the typhoon and
    half the crowd (after\_blast\_wind .2 and livef .5 in core.py). The document does not
    say so, and it affects every blast figure in it.
29. Document errors. It says 54 checks; there are 47. It says blocks are 6 m or smaller;
    foundations and columns can be up to 10 m, slabs and shells up to 7.5 m. It lists
    granite at 29 kN/m3, but the tool uses 26 for rock and 27 for stone. The
    remove-one-support rule is in clauses 2.2.2.3 and 6.4.2 of the concrete code, not 2.1.4.
    The wall limit of 40 to 45 is for braced walls; unbraced is 30.
30. The sudden-loss factor of 1.5 is used for every building. The cited US code (table 3-5)
    gives 2 for bearing-wall buildings, which is what the brick and walled-city kinds are.
    Their blast losses are probably too low.

## Not checked by that reader

- The figures for the present game city (1,745 of 1,877 blocks falling, 40 of 341 decks
  touching, 100 m sideways creep). I did not re-run the game export. The document says
  everything touching was treated as cast together, so fault 4 should not affect them, but
  that is my inference.
- The railway and Square studies, and the films. I did not open or run any film or the
  Rapier step.
- Most of the blast tables. Only the tool's own tests for 4, 8 and 12 legs and one corner
  blast were re-run, and they passed.
- The tables for slabs, columns, bridges and balconies, and 15 of the 18 pairs of tower
  figures. I re-ran only flats 10 m wide, walled city 20 m wide and megastructure 30 m wide.
- Blast speed on 100,000 pieces, the 74-round megastructure run, and the 62 GB solid-city
  run. Other jobs were using the machine.
- The strength figures for whole buildings (the shell kinds). They are the author's
  judgement and I found no source to test them against. The real\_pencil result depends on
  them.
- Highcliff's true base width and structure: not found on the page I opened. It also has a
  damper, which the tool cannot represent.
- Crosswind force, twisting wind and diagonal wind. The Hong Kong code requires the first
  two and the tool has none. My wind comparison covers along-wind only, on square towers,
  holding the force coefficient at its limit of 12 times as tall as deep.
- Water behind walls and under foundations. The foundation code halves soil bearing pressure
  when submerged. The tool ignores water, and the document says so.
- How much a stay end or rock anchor could really hold. That depends on anchorage details
  the input format has no place for.
- The applied element method page, and the document's note that the FEMA 427 file would not
  open. I did not check either.
