# Zone review, round 3: Nine Dragon

> Written by: Claude (Opus merger lane)

A review of this game as an MMO zone, made 2027-01-01 at commit
`aca740f`. Two reviewers played it separately and scored 56 criteria
out of 10 in six groups (G graphics, W zone and content, M a good and
fun MMO, A animation and detail, U UI and HUD, P polish); a third
merged the two. A `?` means nobody had the evidence to score it. Read
"Top ten gaps" and "Fix-first" for what to do next; `BORROW-R3.md`
beside this file is the build brief that follows from it.

**Evidence names.** Each score lists pictures by the Opus reviewer, the
Codex reviewer and the merger. They are kept outside this repo.

## Scores

| Category | Score | `?` | Opus | Codex |
|----------|------:|----:|-----:|------:|
| G: Graphics | 7.67 | 0 | 8.17 | 7.17 |
| W: Zone, content, world | 7.83 | 0 | 8.17 | 7.17 |
| M: Good and fun MMO | 7.42 | 0 | 7.67 | 7.17 |
| A: Animated, detailed | 7.00 | 0 | 7.12 | 7.12 |
| U: UI and HUD | 7.20 | 1 | 7.80 | 7.00 |
| P: Polish, no slop | 6.50 | 1 | 7.00 | 5.50 |
| **Overall** | **7.27** | 2 | 7.65 | 6.85 |

A category is the mean of its rows without the `?` ones. Overall is the mean
of the six categories before rounding.

| Id | Criterion | Score | Opus | Codex |
|----|-----------|------:|-----:|------:|
| G1 | Look and feel | 9 | 9 | 8 |
| G2 | Detail | 8 | 8 | 7 |
| G3 | Light and image | 8 | 8 | 8 |
| G4 | Composition | 6 | 7 | 6 |
| G5 | Biomes distinct | 8 | 9 | 7 |
| G6 | Effects | 7 | 8 | 7 |
| W1 | First five minutes | 8 | 9 | 7 |
| W2 | Zone depth | 9 | 9 | 8 |
| W3 | Zone quests | 8 | 9 | 7 |
| W4 | Zone enemies | 8 | 8 | 7 |
| W5 | Special bosses | 8 | 8 | 8 |
| W6 | Combat activities | 7 | 7 | 7 |
| W7 | Non-combat activities | 9 | 9 | 8 |
| W8 | Exploring pays | 8 | 8 | 8 |
| W9 | Density and flow | 8 | 8 | 7 |
| W10 | Built well | 6 | 7 | 5 |
| W11 | Happenings | 6 | 7 | 6 |
| W12 | Pillars and signature | 9 | 9 | 8 |
| M1 | Alive like an MMO | 7 | 8 | 7 |
| M2 | Levels and con colours | 6 | 7 | 6 |
| M3 | A hub | 8 | 8 | 8 |
| M4 | Quests, chat, shops | 7 | 7 | 7 |
| M5 | Loot and economy | 7 | 7 | 8 |
| M6 | Core loop | 8 | 8 | 7 |
| M7 | Combat | 8 | 8 | 7 |
| M8 | Movement and mounts | 9 | 9 | 8 |
| M9 | Camera controls | 8 | 8 | 8 |
| M10 | Audio | 6 | 7 | 6 |
| M11 | World systems, return | 7 | 7 | 7 |
| M12 | Verdict | 8 | 8 | 7 |
| A1 | Hero model | 8 | 8 | 8 |
| A2 | Hero motion | 7 | 8 | 7 |
| A3 | Combat animations | 7 | 7 | 7 |
| A4 | Enemy models | 7 | 7 | 6 |
| A5 | Enemy animations | 7 | 7 | 7 |
| A6 | NPC models | 6 | 6 | 7 |
| A7 | NPC animations | 7 | 7 | 7 |
| A8 | Mounts and creatures | 7 | 7 | 8 |
| U1 | Title screen | 9 | 9 | 8 |
| U2 | Loading screen | 8 | 8 | 8 |
| U3 | HUD | 7 | 8 | 6 |
| U4 | HUD on the phone | `?` | `?` | `?` |
| U5 | HUD on desktop | 7 | 8 | 7 |
| U6 | Minimap | 6 | 7 | 6 |
| U7 | World and zone map | 7 | 8 | 7 |
| U8 | Character, inventory | 8 | 8 | 8 |
| U9 | Quest HUD and log | 6 | 7 | 6 |
| U10 | Chat and shop UI | 7 | 7 | 7 |
| U11 | Hints once | 7 | 8 | 7 |
| P1 | No placeholder | 7 | 8 | 6 |
| P2 | No slop | 7 | 7 | 6 |
| P3 | Every m2, 360 degrees | 6 | 7 | 5 |
| P4 | Physics | 5 | 6 | 4 |
| P5 | Stability | 8 | 8 | 6 |
| P6 | Frame rate | `?` | `?` | `?` |
| P7 | Sanity of done | 6 | 6 | 6 |

## What was played, and what was staged

- From the bare address, by keys: Opus played missions 1 and 2 and into 3;
  the merger mission 1 and the start of 2; Codex 15 minutes that stayed
  inside mission 1.
- Beaten by keys: Zhen's first duel, the Rail King, Kang and Luk, all by
  Opus. Codex's later fights are short exchanges, and nobody has beaten the
  last Zhen.
- These rows rest partly on staged play, meaning start parameters, the
  zone's own saves or being placed near a spot by script: W3 to W7, M5, M7,
  M9, A4, A5, P7, and the high and low districts in G5, W2 and P3. Faults
  that came from the staging are not counted.
- Not checked by anyone: the sound itself, a real phone, a clean frame rate,
  rare enemies, arenas, sparring, rematches, and natural levelling after
  level 3.

## Each score, with its evidence

### G: Graphics

**G1 Look and feel: 9**

- Strength: The title, the wet square and the fall past the neon look like
  one confident film, and the style is the game's own: concrete, lacquer
  red, paper lanterns, carp kites. Ren's straw hat and red scarf lead
  straight from the title into the lantern crowd. The look holds from the
  river to the roofs.
- Weakness: The lion-dance model is crude beside everything else, and the
  painted portraits are richer than the faces they speak for. The identity
  thins on the high roofs: General Mok's pale rooftop could belong to
  another game.
- Evidence: opus: d00-load.png, d06.jpg, oe0.jpg, nb0.jpg, oj6.jpg, pi1.jpg,
  bf0.jpg, db_0.jpg; codex: loading.png, stalls.png, vista.png, mok.png;
  merger: r1t.jpg, m-first.jpg, m-pw.jpg

**G2 Detail: 8**

- Strength: Streets are dense with placed life: washing, cages, baskets,
  signs, posters, fruit, steam, wiring, rust. Rooms such as the darkroom and
  the clock room hold the right objects. Dragon Gate Square, the Night
  Market, West Market and Red Door carry this row.
- Weakness: Working interiors and back lanes are thinner. The Hum Street
  switch hall has flat dark walls and a large corrugated box, the sledge
  tunnel is plain facets, and behind Riverside blank walls and repeated
  shutters come down to walking height.
- Evidence: opus: abz.jpg, ow0.jpg, pe0.jpg, ot_10.jpg, pt0.jpg, gm_4.jpg,
  pl2.jpg; codex: step.png, engine.png, blackstreet.png, riverwalk.png;
  merger: fl_5.jpg, w_1.jpg

**G3 Light and image: 8**

- Strength: Time of day, rain and wet stone carry the mood. Lanterns pool on
  the paving, temple candles stretch in the polished floor, and one red bulb
  lights the darkroom. In one walk through West Market the merger saw rain
  at dusk turn to sun with long soft shadows.
- Weakness: Under stairs and at tower edges much of the stone merges into
  one dark value, and some towers by the square read as unlit black blocks
  at night. The lit floor broke into hard screen squares once, in one fight;
  28 frames of two more fights and a walk at the same place did not show it
  again, so it weighs little.
- Evidence: opus: ow1.jpg, po_0.jpg, pp1.jpg, pe1.jpg, pi1.jpg, pj0.jpg,
  pj5.jpg, ph_6.jpg; codex: shek.png, blackstreet.png, understairs.png,
  gap.png; merger: m-fl.jpg, fl_5.jpg

**G4 Composition: 6**

- Strength: Viewpoints, arrivals and cut scenes are properly framed. The
  square works from the street, from 20 m up and from inside the well, and
  the telescope and the lift both open on a planned view.
- Weakness: The play camera undoes much of it, and each draft found faults
  the other missed. In fights it climbs to a steep look-down and stall
  poles, awnings or a bystander stand in the way, which the merger met at
  Red Door. A short dodge put the hospital camera behind black geometry, the
  switch cabinet cuts across the last duel, and the crowd hides the mat in
  the ending.
- Evidence: opus: of4.jpg, oj6.jpg, pr0.jpg, br0.jpg, ph_2.jpg, pb_1.jpg,
  bn1.jpg, T-hum-streetstop-2.jpg; codex: vista.png, below.png, side.png,
  lin2.png, twins.png, mat.png; merger: u4_1b.jpg, m-cam.jpg

**G5 Biomes distinct: 8**

- Strength: 24 districts were looked at, and most can be named from one
  frame: incense coils on Temple Street, teal and magenta over the Drowned
  Market's canal, forge orange, white wards, the moon gate and pines of
  Cloud Gardens, blue grating on Goodnight Bridge. Height changes the light
  and the air as well as the props.
- Weakness: About five night streets share one kit. Station Road, Hum
  Street, Kitchen Line and Kite Roofs lean on the same rails, bulbs,
  shutters and awnings, and the same food stall and the same coats turn up
  from the lowest walk to the highest.
- Evidence: opus: m-t1.jpg, m-t2.jpg, m-t3.jpg, m-t4.jpg,
  T-temple-streets-0.jpg, T-drowned-market-0.jpg, T-white-wardstra-0.jpg;
  codex: lin.png, yip.png, mok.png, stationpath.png, hum.png; merger:
  ox3.jpg, ox7.jpg

**G6 Effects: 7**

- Strength: Rain, splashes, steam, fireworks and the bank of rising lanterns
  belong to the style. The crossbow bolt crawling over a wet floor to a
  second man is a lovely, readable effect.
- Weakness: The effect seen most, a sword hit, is mostly a number and a
  small spark. In a crowd the text reads before the impact does, and the big
  red floor warnings cover the ground under the fighter.
- Evidence: opus: of4.jpg, oj7.jpg, nv_0b.jpg, nl0.jpg, oj4.jpg; codex:
  wet.png, updraft.png, zcuts.png, climb.png, slash.png; merger: e_3.jpg,
  fl_13.jpg

### W: Zone, content, world

**W1 First five minutes: 8**

- Strength: A festival square, a cable car, a roof fight, a second car, a
  hook across, ten guards, a duel with your sister and a fall to the title
  card. The merger played it from a new save in about four and a half
  minutes without getting lost or dying, and the way was clear at every
  step.
- Weakness: One of the three players never reached that title card in 15
  minutes. Missing the jump between the two cars lets the umbrella carry you
  down and off the mission, and the words then say only 'Get into the cable
  car', as if all were lost. The parry lesson arrives in the middle of a
  fight, and one player died standing still to read it. Off the mission's
  line, the street thief got away before a player had his bearings.
- Evidence: opus: d06.jpg, e2.jpg, h2.jpg, l3.jpg, z5.jpg, w1.jpg, w3.jpg;
  codex: gate2.png, tea.png, vista.png, pit.png, w9end.png; merger:
  m-first.jpg, m-gap.jpg, g3.jpg, h_end.jpg, e_23.jpg

**W2 Zone depth: 9**

- Strength: 24 districts stacked over 400 m, 20 missions and about 30 side
  stories. Patient, cook and rooftop general give different reasons to stop
  at different heights, and no district looked at was a filler street. This
  row rests on all 24 being visited, most of them by map travel.
- Weakness: Care is uneven. Red Door, West Market, the square and the Night
  Market are far richer than Hum Street's works, the tunnels or the long
  bare walk behind Riverside. The crater from Ren's fall is already in the
  Night Market on a new save, before he has fallen.
- Evidence: opus: m-t1.jpg, m-t4.jpg, w5.jpg, y4.jpg, oz0.jpg, qd2.jpg;
  codex: turnin.png, cargo.png, prints.png, lin.png, under.png,
  riverwalk.png; merger: cr1.jpg, m-cr.jpg, ox3.jpg

**W3 Zone quests: 8**

- Strength: The best writing here is in the quests. Each has a human reason,
  a job that differs, and an answer the city keeps: the thief goes down to
  face the woman he robbed, and she asks if he has eaten. Two side stories
  were played to the end and both seen endings differ to the last line.
- Weakness: No one has played the middle of the main quest as one line, so
  its build is not shown. Stories begin by nearness without asking and take
  the tracker, though it goes back to the earlier quest when they end.
  Foreman Wu's fight never names the red handle that matters. The endings
  were seen from a start parameter.
- Evidence: opus: oo_0.jpg, op_8.jpg, oq_1.jpg, oq_choice.jpg, ot_11.jpg,
  ng_3.jpg, fb5.jpg, la2.jpg, lg3.jpg, ot_6.jpg, ou_z.jpg; codex:
  goddess.png, well3.png, odds3.png, solo.png, shared.png; merger: w1.jpg,
  w_1.jpg, w_3.jpg

**W4 Zone enemies: 8**

- Strength: About fifteen kinds were fought: cleavers, runners, dockers,
  toll gun, spear, rifle, twin knives, dash sword, batons, shields,
  sergeants, drones. They ask for different answers, and elites stand as
  soft gates. The higher bands rest on staged starts.
- Weakness: Nobody met a rare variant. The early game leans on more copies
  of the baton man, street gangs of one band share a silhouette, and a
  warden's 2,366 HP is long rather than harder once you are over level.
- Evidence: opus: or_4.jpg, jf_4.jpg, gk_4.jpg, qc1.jpg, kb_4.jpg, pb_0.jpg,
  nt0.jpg; codex: clockfight.png, cargo.png, pike2.png, brakeguard.png,
  batons.png, sweep.png; merger: e_3.jpg, fl_5.jpg

**W5 Special bosses: 8**

- Strength: Each head has his own rule and his own room. Kang must be stood
  still against, the Rail King is fought on a moving train, Luk swings two
  cans and then the bare pole, Wu makes you watch your heels on live
  stripes, Lady Sung reads honest blows. Four were beaten by keys: Zhen's
  first duel, the Rail King, Kang and Luk (Luk from level 7 against his 4).
- Weakness: Wu killed one player three times with a hint that under-tells,
  and nobody has beaten the last Zhen: 70 s took nothing off her 46,011 HP
  in one try, and about 900 in another. General Mok's stage is unusually
  empty, and several fights open with much the same invitation to stand and
  parry. Most bosses past level 4 rest on staged starts and short exchanges.
- Evidence: opus: dg6.jpg, dh3.jpg, fb5.jpg, rb_3.jpg, gr0.jpg, jc_4.jpg,
  jd_5.jpg, kf_4.jpg; codex: wu1.png, wu3.png, lin.png, mok.png, gap.png,
  zparry.png; merger: e_9.jpg, n_6.jpg, o1.jpg

**W6 Combat activities: 7**

- Strength: There is real variety: street camps, holding a doorway beside
  Kang against fourteen, seven men on a net over a temple, a clock to take
  back before the hour, a train compartment, a timed night shift, gangs on
  the Work board.
- Weakness: Most free-roam fights are still three or four men in a lane, the
  second cable car adds bodies before it adds new behaviour, and patrols
  break into quiet errands. Nobody played the sparring, the rematches or the
  arena.
- Evidence: opus: gh_10.jpg, op_6.jpg, rc0.jpg, qc5.jpg, nv_1b.jpg,
  pb_1.jpg; codex: wave.png, sweep.png, othercar.png, rail.png, clock2.png,
  marketfight.png; merger: m-fl.jpg

**W7 Non-combat activities: 9**

- Strength: You take a photo in the market, and in the darkroom your own
  picture hangs on the line and comes up in the tray as you rock it. There
  is also a kite fight, a porters' race, dice, a pigeon that learns to trust
  you and the lantern wind. All of these were played, and none felt like
  filler.
- Weakness: Some are easy to miss or to misread. The wind ride is offered
  for a few seconds after the view, the kite fight says little about what
  went wrong, the roof race is easy to overshoot before the first ring makes
  sense, and the finished print is small for the work of making it.
- Evidence: opus: oy2.jpg, pe0.jpg, pf1.jpg, pf3.jpg, oc3.jpg, ox_3.jpg,
  ox_z.jpg, ol1.jpg, pv1.jpg, oj5.jpg; codex: secondrise.png, tray.png,
  prints.png, call.png, hoop.png, raceview.png

**W8 Exploring pays: 8**

- Strength: Every district counts its viewpoints and hidden things, and
  walking about gave a better blade, boots and coins. Turning over a
  resident's photograph paid twelve coins and pointed at another door, and
  the pigeon's ring names a man five districts up.
- Weakness: The count gives no hint of where or how high to look. Two hidden
  things in the square were a bundle and a bag with no story, and shuttered
  back passages look as promising as the one that opens.
- Evidence: opus: pt0.jpg, pt1.jpg, pt2.jpg, of7.jpg, pv1.jpg, qd0.jpg,
  or_10.jpg; codex: spark.png, cache.png, inside.png, photoBack.png,
  southmap.png

**W9 Density and flow: 8**

- Strength: Both timed runs meet the target: one notice per 21 s and one per
  36 s, an interaction every 38 to 75 s, and a set piece every three to five
  minutes. Quiet walks sit between the peaks.
- Weakness: The flow depends on not slipping. One run lost 65 s at a wall on
  Station Road; the other spent two minutes on repeated guard tries and then
  left the mission's line altogether. Between far goals the long walks carry
  only street life and the same gangs.
- Evidence: opus: cu0.jpg, cu3.jpg, cv0.jpg; codex: parade.png, vista.png,
  climb.png, guard5.png, turnin.png, w9end.png; timings table below

**W10 Built well: 6**

- Strength: The city is joined up. The merger ran 150 m from the Night
  Market up to the lookout by the arrow in 17 s with no snag, and a drop
  from a cable car at 412 m to the river needs no seam or load.
- Weakness: Height is where it fails. At the well the arrow ends under a
  shelf 2.3 m up, nothing says it is a jump, and the distance flickers
  between 4 and 16 m as you hop. One player saw it jump from 3 to 17 m on a
  side step. Another arrow points through a wall on Station Road, a low
  landing can leave 650 to 1,190 m of walking, and tight nooks catch the
  hero.
- Evidence: opus: or_8.jpg, on0.jpg, pq3.jpg, pr2.jpg, cu3.jpg, om_9.jpg,
  pc1.jpg, pr4.jpg; codex: hook.png, othercar.png, well2.png, well3.png,
  pit.png, w9end.png; merger: m-well.jpg, z5.jpg, h_end.jpg

**W11 Happenings: 6**

- Strength: Thieves run whether you care or not and get away if you do
  nothing. Contracts carry a real clock, a dragon dance goes round the
  square through the middle of a fight, and gold beams mark views from afar.
- Weakness: The street events are thin at both ends: one player's first clue
  to the theft was the line saying it had failed, with no idea where to cut
  the next one off, and the other ended it with a single press for 311 XP.
  Public contracts start without a choice and toast 'Accepted'.
- Evidence: opus: ok0.jpg, ok1.jpg, op_12.jpg, qc5.jpg, rb_7.jpg, oe0.jpg;
  codex: job.png, approach.png, market.png, marketfight.png

**W12 Pillars and signature: 9**

- Strength: Dive off the lantern wind, fall between carp kites into the lit
  well, catch the air and rise through fireworks over the gorge. Two players
  did it by keys, and both got the second climb. Both hands, doors and
  windows run through the story, the controls and the last lever.
- Weakness: The signature ride sits behind a viewpoint prompt that many
  players will pass. The first mission's roof, its other great moment, is
  easy to fall out of.
- Evidence: opus: oi1.jpg, oi2.jpg, oj3.jpg, oj5.jpg, oj7.jpg, w3.jpg,
  lh2.jpg; codex: inspection.png, hatch.png, climb.png, dive.png,
  secondrise.png, pit.png; merger: d_6.jpg, e_23.jpg

### M: Good and fun MMO

**M1 Alive like an MMO: 7**

- Strength: Crowds sit at shows, eat, carry, queue, duck when a fight
  starts, and talk about what you did: 'Forty metres, three signs, and he's
  kept his hat on.' Events and weather go on without you.
- Weakness: The MMO half is thin. The other adventurers are four named
  people on the Street Wire with fixed branches, one was met in person and
  his talk menu is muddled, and nobody is seen sharing the hard routes. The
  same faces repeat in the busiest places.
- Evidence: opus: nb0.jpg, pt0.jpg, abz.jpg, fb9.jpg, bi0.jpg, bh0.jpg;
  codex: parade.png, step.png, marketfight.png, line.png, cup.png,
  reply.png; merger: sn_foundry1.jpg, m-pw.jpg

**M2 Levels and con colours: 6**

- Strength: Bands are printed on the map, the arrival card and the name
  plates, with green, yellow and red by level, and '!' givers stand on the
  street and the map. Engine Row clearly warns a level 4 hero off.
- Weakness: The bands mean less than they say. Gangs scale to the hero (the
  New Tower's card reads 'Levels 16 to 18' and under it 'Gangs a level above
  you'), so a level 8 patrol killed a level 7 hero in the square marked
  'Levels 1 to 3', while a level 1 hero finished a job in a 4 to 6 district.
  The map does little to show how hard a giver's job is.
- Evidence: opus: oz0.jpg, qd2.jpg, qc1.jpg, rd_4.jpg, oq_9.jpg, nb0.jpg;
  codex: cargo.png, fuse.png, turnin.png, southmap.png, engine.png
- Since then (2027-01-02): every gang keeps its district's level, whoever
  comes, and the 'Gangs a level above you' line is gone. The level 8 patrol
  was the New Tower's (Letter Walk, 16 to 18) brought down to the hero,
  beside the square and not in it. The score is for the version played.

**M3 A hub: 8**

- Strength: Dragon Gate Square has smith, tailor, food, tea, dice, cards,
  board, givers, a viewpoint and a travel stop in one readable ring, and it
  is the best-looking place in the game. In one short walk you can eat, hear
  the elder and take a story.
- Weakness: The hub's own smith cannot teach the one new weapon: he refused
  the crossbow lesson from every spot tried, in two separate runs. The board
  offers three short jobs, and people with work are hard to pick out of the
  crowd.
- Evidence: opus: oe0.jpg, rc0.jpg, nb1.jpg, ol0.jpg, om0.jpg, nc3.jpg,
  nda.jpg; codex: tea.png, board.png, yee.png, vista.png, work.png,
  counter.png; merger: sm_dg1.jpg, m-smdg.jpg

**M4 Quests, chat, shops: 7**

- Strength: Accept, track, turn in, buy, sell, undo a sale, improve, eat and
  bet all worked by hand. Talk scenes have held choices and short lines, and
  the tracker goes back to the earlier quest when a side story ends.
- Weakness: The lesson that unlocks the bow is refused at every spot tried
  at three of eight smiths, and the bow cannot be bought without it. Stories
  and public contracts take the tracker unasked. Street Wire talk follows
  fixed branches, and a pinned place is one more dot to tell apart from the
  goal.
- Evidence: opus: nm1.jpg, rc1.jpg, na3.jpg, jb_6.jpg, ot_6.jpg, ou_z.jpg,
  bh0.jpg; codex: track.png, turnin.png, sold.png, cup.png, pinned.png;
  merger: m-sm.jpg, sn_hanging-1.jpg, w_3.jpg

**M5 Loot and economy: 7**

- Strength: Small honest numbers, up arrows, better gear put on for you,
  scrap that feeds 'Improve', and fittings that trade one habit for another.
  The 72-coin bow is worth wanting, because you can try it first.
- Weakness: Upgrades are mostly a few per cent, death takes nothing, and
  coins pile up past the first hours. One coat marked as better cost ten
  health when it was changed.
- Evidence: opus: nb1.jpg, nm0.jpg, nm1.jpg, qe0.jpg, rc2.jpg, or_10.jpg;
  codex: lesson.png, own.png, sale.png, sold.png, worn.png, fitted.png;
  merger: p1.jpg

**M6 Core loop: 8**

- Strength: A clean run goes from arrival to a train-roof boss and a bag of
  loot in 15 minutes, and each mission level brings a new move. The merger
  was level 2 with 'Rising Cut' after the first mission. Kills pay even on a
  failed try.
- Weakness: A run that slips ends the same 15 minutes at level 1, a
  kilometre from its goal. Beyond level 3 nobody has levelled naturally, so
  how growth feels in the middle is not shown.
- Evidence: opus: dh3.jpg, x1.jpg, ng_4.jpg, or_6.jpg; codex: slash.png,
  down.png, turnin.png, inventory.png, w9end.png; merger: f_8.jpg, n_6.jpg

**M7 Combat: 8**

- Strength: Named blows, a ring that turns blue when to press, off-screen
  arrows, then Counter, Throw and Finish. Bosses teach in short sentences,
  and hook, throw and bow mix in. In the merger's fights men took turns and
  the ring read well even in rain.
- Weakness: The bow cannot open a fight: five charged bolts at 10 m and 5 m
  passed through men who had not noticed, with no damage and no reaction.
  Three warning arrows can pile up behind you, the high camera hides some
  tells, and no one could confirm a limit of two attackers on Normal.
- Evidence: opus: op_4.jpg, pa2.jpg, rb_2.jpg, nv_0b.jpg, qc4.jpg,
  nr_0b.jpg, ns_0b.jpg; codex: zparry.png, zcuts.png, cargo.png, climb.png;
  merger: m-bolt.jpg, u1_0a.jpg, u1_0b.jpg, u3_1b.jpg, bb_4.jpg

**M8 Movement and mounts: 9**

- Strength: Run, climb, hook, swing, glide, dive and ride are quick and
  sure. One player jumped the rail of a cable car at 412 m, opened the
  umbrella and landed 190 m below; another rode 145 m up in a cage and
  learned to trade height for a second lift.
- Weakness: There is no mount of one's own; trains, cars, sledge and lifts
  stand in for it. He sticks in tight corners, the race line is easy to
  overshoot, and the cage can leave you further along a route you did not
  want.
- Evidence: opus: pp1.jpg, pq1.jpg, pq4.jpg, pr2.jpg, l3.jpg, o3.jpg,
  pl3.jpg, oj6.jpg; codex: hook.png, othercar.png, ascent.png, dive.png,
  secondrise.png, raceview.png; merger: g1.jpg, h_0.jpg

**M9 Camera controls: 8**

- Strength: Drawing the bow goes to first person with a proper held weapon,
  right click keeps the sights up until pressed again, and the sword comes
  back by itself at arm's length. First person is there at any time on T,
  also inside the lift.
- Weakness: Nothing on screen tells a new player about T. The bow and hands
  fill much of the lower view, and practice prompts compete with the plates.
  The tight third-person camera is counted under G4.
- Evidence: opus: ni0.jpg, ni1.jpg, nj2.jpg, nv_0a.jpg, nv_2b.jpg, oy0.jpg;
  codex: draw.png, sight.png, bolt.png, cageview.png; merger: u0.jpg,
  u1_0a.jpg

**M10 Audio: 6**

- Strength: Coverage is broad: street, height and fight music with a layer
  for when they only look for you, around 160 effects, district ambience,
  work sounds and recorded speech. This scores coverage only.
- Weakness: Nobody could hear it, so the sound itself is '?'. The game's one
  list of music gives three pieces by height and one for fights, and calls
  all four stand-ins made in code.
- Evidence: codex: settings.png; notes
  notes; source
  src/sound/score.ts

**M11 World systems, return: 7**

- Strength: Day and night, rain and fog change the same street. Reasons to
  come back: stories that go on later, medals, hidden counts, the pigeon,
  photographs, rematches and a free city after the end.
- Weakness: Little was seen that makes day two differ from day one. Some
  changes of light follow mission starts rather than a clock, and no system
  links players, real or pretended, in something shared.
- Evidence: opus: oe0.jpg, pi1.jpg, of7.jpg, pv1.jpg, ox_z.jpg, os_4.jpg,
  li_10.jpg; codex: roofduel.png, market.png, engine.png, call.png,
  rollfilm.png; merger: m-fl.jpg

**M12 Verdict: 8**

- Strength: Yes, both players would play another. Kang's ticket, the net,
  the darkroom and the last list of windows stay with you, and one went back
  for the kite, a weapon lesson and more stories after seeing the ending.
- Weakness: It is a superb single-player city with an MMO's bones, not a
  place that feels shared. A long walk back after one missed landing is what
  would make a player stop.
- Evidence: opus: ng_1.jpg, pf3.jpg, le_10.jpg; codex: cleared.png,
  windride.png, lesson.png, odds3.png, pit.png

### A: Animated, detailed

**A1 Hero model: 8**

- Strength: Woven hat, red scarf, layered blue coat, scroll and umbrella
  read from any distance and hold up in close talk. The cup and the gold bow
  change what he holds.
- Weakness: Close-ups show a stiffer face than the portrait beside it, and
  hard seams show at the sleeves. A change of coat is clearer in the panel
  than on his back.
- Evidence: opus: qa0.jpg, nb0.jpg, pv1.jpg, oo_0.jpg; codex: ho.png,
  bolt.png, worn.png, fitted.png; merger: m-cam.jpg, w_1.jpg

**A2 Hero motion: 7**

- Strength: He climbs, hangs, glides, carries a pole, sits, eats and offers
  a hand, each in its own pose, and the scarf and coat follow. Landings
  settle well.
- Weakness: The edges give him away. Against walls and eaves he runs on the
  spot, at the carriage lip his feet have nothing under them, and in the
  first cut scene he stands a beat before he lies down.
- Evidence: opus: br0.jpg, bw1.jpg, pq1.jpg, ox_1.jpg, na3.jpg, w4.jpg,
  pr4.jpg; codex: well.png, hook.png, afterdrop.png, ledge.png; merger:
  g1.jpg, j3.jpg

**A3 Combat animations: 7**

- Strength: Parry, counter, finish and thrown men read clearly, beaten men
  fall where they were hit or hang over the rail on their tethers, and a
  pike knockdown sells its reach.
- Weakness: Light swings look weightless beside the heavy ones, and in a
  crowd the XP line says more than the finishing motion. Swings go on in the
  air beside the car as if he stood there. Captures were capped at 30 fps,
  so timing is judged with care.
- Evidence: opus: h3.jpg, op_2.jpg, op_8.jpg, pb_1.jpg, qc0.jpg, kf_6.jpg;
  codex: joined.png, zparry.png, pike2.png, slash.png, braked2.png; merger:
  bb_3.jpg, i9.jpg

**A4 Enemy models: 7**

- Strength: Guards, sergeant, Luk, Kang, Lady Sung and the inspector are
  distinct by outline and dress, Yip's long point and the shields read from
  a distance, and gangs wear colours that belong to their street.
- Weakness: Rank-and-file gang men share faces and builds and are simpler
  than the hero up close. General Mok's narrow grey figure reads like a
  bystander until his name shows, and several other named men need the name
  over their heads too.
- Evidence: opus: rb_0.jpg, fb5.jpg, jj_4.jpg, jc_4.jpg, qc1.jpg, nt0.jpg;
  codex: yip.png, clockfight.png, inspection.png, mok.png; merger: fl_5.jpg,
  u3_1b.jpg

**A5 Enemy animations: 7**

- Strength: Wind-ups differ by weapon and can be read, and bosses change
  stance and height with each phase. Gangs idle by sitting, leaning and
  talking before they see you.
- Weakness: The cue text often carries the warning for small motions. Groups
  waiting for a turn shuffle in a loose ring, and some hits give only a
  number.
- Evidence: opus: rb_3.jpg, rb_7.jpg, op_6.jpg, kb_5.jpg, nt0.jpg; codex:
  shekstrike.png, zparry.png, twins.png, combo.png; merger: e_9.jpg,
  e_13.jpg

**A6 NPC models: 6**

- Strength: Named people are recognisable: Mrs Fong, Kang, the keeper,
  Doctor Lin, old Chu, the Rail King with his beard. Clothes suit the place.
- Weakness: The crowd is where the money ran out. The same few faces and
  coats in yellow, orange and green repeat in every district, the Lantern
  Car's passengers look like plain mannequins, and the smith's face all but
  vanishes when you raise a weapon beside him.
- Evidence: opus: ot_7.jpg, jg_3.jpg, ng_1.jpg, pp3.jpg, pp5.jpg, be0.jpg,
  T-foundrystop-0.jpg; codex: rail.png, inspection.png, well3.png; merger:
  g6.jpg, m-cr.jpg

**A7 NPC animations: 7**

- Strength: People cook, sweep, queue, sell, pray, eat noodles and turn to
  watch a fight or take cover from it. A man waits with a pole on his
  shoulders and talks with it still there.
- Weakness: Lips and eyes are stiff in close talk, which often holds one
  pose for a whole line. Walkers pass through one another and through the
  hero.
- Evidence: opus: nf0.jpg, rb_0.jpg, pt0.jpg, fb9.jpg, ok1.jpg, be1.jpg,
  db_2.jpg; codex: blackstreet.png, step.png, marketfight.png, odds2.png;
  merger: fl_15.jpg

**A8 Mounts and creatures: 7**

- Strength: The carp kites are beautiful in design and in flight, pigeons
  land on his wrist, and the long dragon moves through the square as one
  body. The cage and the cargo coach feel the right size.
- Weakness: The lion is crude. There are few living creatures besides birds,
  the pigeon's ring is easier to read in its message than on the leg, and
  contact with a moving car looks wrong along its outer edge.
- Evidence: opus: oh5.jpg, oj5.jpg, pv2.jpg, op_13.jpg, ok0.jpg, bf0.jpg,
  bf2.jpg; codex: perch.png, fly.png, below.png, cargo.png, ledge.png

### U: UI and HUD

**U1 Title screen: 9**

- Strength: A living scene with a bold mark and three choices, on screen in
  a few seconds. On return it shows the district where you stopped, and the
  button says so: 'Continue, Station Road, level 2'.
- Weakness: Nothing of weight. The note that a new game said 'Continue' came
  from a page already loaded once; a clean browser shows only Play, Settings
  and Credits.
- Evidence: opus: d00-load.png, d01-load.png, pk_t.jpg, qa0.jpg, qe1.jpg;
  codex: loading.png, ready.png; merger: a0.jpg, r1t.jpg, pt.jpg

**U2 Loading screen: 8**

- Strength: Each district has its own picture, name, level band and one
  useful line of direction, with an honest bar. Travel inside the city skips
  it in about 1.5 s.
- Weakness: One travel screen is plain black with a tip and loses that care.
  A reload can name a neighbouring district before it puts you back, and on
  the phone the card lingers over play as it fades.
- Evidence: opus: d04.jpg, ot_0.jpg, qa1.jpg, qa2.jpg; codex: opening.png,
  wu.png, lastroof.png, reload.png, cutafter.png

**U3 HUD: 7**

- Strength: It fades to almost nothing when you walk. HP shows in fights,
  prompts say what the key does, and one system holds across three layouts.
- Weakness: Notices stack at the moment something starts. On a touch phone
  the speaker's line, 'New story' with its title and the new tracker fill
  the middle over the people for about three seconds, and the film notice
  writes over the quest box. The cue pill is small beside a busy fight.
- Evidence: opus: or_9.jpg, op_4.jpg, oe0.jpg, qc5.jpg, rb_7.jpg; codex:
  gate2.png, duckhud.png, roofshot.png; merger: m-py.jpg, py1.jpg, m-ph.jpg

**U4 HUD on the phone: `?`**

- Strength: '?' by rule until a real phone is used. In touch emulation:
  attack 92 px, jump, dodge and hook 60, parry 56, seven buttons in a fight,
  icons only, nothing moves, and the parry button lights with the cue. An
  elite and two guards were beaten with two thumbs.
- Weakness: In landscape the map legend is cut off at both ends, and mashing
  attack beside a job accepted the job. The duel's teaching line sits in the
  middle of the landscape view. The keyboard letters in one draft's phone
  frames came from its keyboard; by thumb none show.
- Evidence: opus: qa3.jpg, qb2.jpg, qc1.jpg, qc4.jpg, qe2.jpg, qe3.jpg,
  qc5.jpg; codex: gate2.png, landscape.png, roofduel.png; merger: m-ph.jpg,
  m-pw.jpg, m-py.jpg

**U5 HUD on desktop: 7**

- Strength: A clear bar with real keys on it, a boss plate with posture and
  the name of the next blow, minimap, tracker and four menu keys. The middle
  stays free, and exploring gives the room back to the street.
- Weakness: It is lean for a full MMO HUD: a meal shows as one icon, but
  there is no list of buffs and no detail on the target. The small, alike
  icons need a second look in a fight, their key labels repeat for ever, and
  the district banner can cover much of the left view.
- Evidence: opus: rb_2.jpg, rb_3.jpg, op_8.jpg, oe0.jpg; codex: yip.png,
  twins.png, blackstreet.png, engine.png; merger: o1.jpg, fl_5.jpg

**U6 Minimap: 6**

- Strength: Small, round and readable, with street shape, givers, stops and
  foes, the district name under it and a north mark that holds against
  bright walls.
- Weakness: In busy squares and at the well the icons sit on one spot. In a
  city built in layers it does little to say whether a mark is on your
  street or on a roof above it.
- Evidence: opus: oe0.jpg, qb0.jpg, qc1.jpg, pj7.jpg; codex: track.png,
  well2.png, well3.png; merger: x_end.jpg, y1.jpg

**U7 World and zone map: 7**

- Strength: The city as four stacked sheets is a fine answer to a vertical
  zone: bands, bosses, side stories, stops, counts and 'Nearest to your
  quest first'. Both players planned trips from it, on desktop and phone.
- Weakness: Names collide around the square and on the upper sheet, the last
  climb of a route cannot be traced, and on a landscape phone the legend is
  cut off at both ends. Scored under the cap of 8 for a single-zone room.
- Evidence: opus: cg-map.jpg, oz0.jpg, qd0.jpg, qd1.jpg, qd2.jpg, ba2.jpg,
  qe3.jpg; codex: citymap.png, southmap.png, atlas.png, pinned.png

**U8 Character, inventory: 8**

- Strength: One sheet, four slots, twenty cells, plain words: '9% more
  damage', Put on, Take apart. Named gear compares clearly, and the phone
  has the same sheet.
- Weakness: There is no view of the hero in his gear, and the number behind
  a per cent is never shown. On a portrait phone the compact sheet leaves
  little room for the figures you want before changing coats.
- Evidence: opus: ba0.jpg, qe0.jpg, nn0.jpg; codex: character.png,
  inventory.png, gear.png, worn.png, fitted.png

**U9 Quest HUD and log: 6**

- Strength: The tracker gives distance, height, the next act and 'Quicker:
  travel stop, 50 m'. The log splits running work from leads and puts Follow
  under the step. After a minute lost it offers Unstuck by itself.
- Weakness: It is weakest when you most need it. After a fall off the first
  mission it says to get into the cable car, not that your progress is kept;
  at the well it gives a flickering distance and no word about jumping; on
  Station Road it points through a wall. It also changes to whatever started
  last.
- Evidence: opus: ba1.jpg, pq6.jpg, oe0.jpg, cv0.jpg, ot_6.jpg, ou_z.jpg,
  cu3.jpg; codex: journal.png, follow.png, track.png, well2.png, well3.png,
  w9end.png; merger: g3.jpg, g6.jpg, m-well.jpg, w1.jpg

**U10 Chat and shop UI: 7**

- Strength: The shop is quick and clear: compare, buy, wear, sell, undo.
  Talk has portraits, a log and a skip, and a contact's answer can carry a
  button for the place he names.
- Weakness: The Work board and race results use a plain text list that looks
  like another game, and the Street Wire is one more. Its full panel takes
  you out of the street, and the type in the smith's list is small.
- Evidence: opus: nm0.jpg, nm1.jpg, rc1.jpg, rc0.jpg, rd_0.jpg, ox_z.jpg,
  bh0.jpg; codex: cup.png, reply.png, shop.png, sale.png, sold.png; merger:
  p1.jpg

**U11 Hints once: 7**

- Strength: Move, look and parry hints came once, and the smith lets you
  practise before you pay. No dev text was met, and a bad address gives 'The
  game could not start' with a way back.
- Weakness: One hint sends players wrong: 'No clear shot. Try the other side
  of the counter.' has no working side at three smiths. Zhen's instruction
  stays up through live exchanges, and the same 'open the map' advice
  follows you without teaching the missing link.
- Evidence: opus: d06.jpg, ot_1.jpg, nc3.jpg, nf0.jpg; codex: lesson.png,
  roofduel.png, duel4.png, w9end.png; merger: sm_dg1.jpg, m-smdg.jpg,
  b_4.jpg

### P: Polish, no slop

**P1 No placeholder: 7**

- Strength: No stencil, grid floor or stand-in model was found in 24
  districts. The temple, the foundry, the fuse bridge and the markets have
  surfaces and fixtures made for them.
- Weakness: Plain shapes remain in places a player stands. The landing discs
  near the square carry bare box crates, the switch hall and sledge tunnel
  are close to empty, the garden duel floor is a plain slab, and the tower's
  switch gear has large flat sides at fighting distance.
- Evidence: opus: m-t1.jpg, m-t4.jpg, pj5.jpg, pl2.jpg, gm_4.jpg; codex:
  shek.png, turnin.png, furnace.png, mok.png, gap.png, riverwalk.png;
  merger: ox1.jpg, ox2.jpg

**P2 No slop: 7**

- Strength: One hand seems to have chosen colours, words and props. Red,
  gold and dark wood run from doors to menus, and most corners hold up.
- Weakness: The lion, the copied crowd, the plain list menus and the
  identical rear shutters are below the rest. A half-transparent smith
  stands over the weapon view, and the Night Market shows the wreck of a
  fall that has not happened yet.
- Evidence: opus: oe0.jpg, nb0.jpg, bf0.jpg, db_0.jpg, rc0.jpg, pp5.jpg;
  codex: hat.png, journal.png, fitted.png, riverwalk.png; merger: cr1.jpg

**P3 Every m2, 360 degrees: 6**

- Strength: A full circle was turned in most districts toured, and the main
  streets, the terraces and the drop below the lift are finished in most
  directions. The far city holds as a view.
- Weakness: The faults come back in several districts, not in one corner.
  Rooms show a black void over their walls when the camera rises, black
  unlit blocks stand by the square, far tower textures stretch, the Hanging
  Village's cliff smears up close, and Riverside's back is raw concrete.
  Backed into the furniture, the flat loses half the picture to black, and a
  turn in a side lane fills the frame with wall.
- Evidence: opus: po_0.jpg, po_1.jpg, po_2.jpg, po_3.jpg, pi2.jpg, pi4.jpg,
  p1.jpg, q1.jpg, pj5.jpg, pd0.jpg, T-hanging-villag-1.jpg; codex:
  below.png, side.png, blackstreet.png, wall.png, backlane.png,
  riverwalk.png

**P4 Physics: 5**

- Strength: Falling men, tethers, washing, carried loads and the glide
  behave, the train carries you through a fight, and no one fell through the
  world. Counters hold him: the merger walked hard into one and he stopped
  at it.
- Weakness: People clip into each other and the hero, and a woman stands
  with a stool through her legs. The camera leaves rooms through the
  ceiling. A player beat the brake guard while hanging in the air outside
  the car: the merger could not stay up as long, but swings do hold him up
  for about a second. He also wedged behind a stool and under an eave.
- Evidence: opus: h3.jpg, ox_1.jpg, pq3.jpg, d08.jpg, ok1.jpg, rd_6.jpg,
  pd0.jpg, pc1.jpg, pr4.jpg; codex: drop.png, afterdrop.png, ledge.png,
  braked.png, braked2.png; merger: q1.jpg, q3.jpg, j3.jpg, m-edge.jpg

**P5 Stability: 8**

- Strength: Hours of play in three runs and dozens of loads without a crash
  or an error of the game's own. Reloads work: in a roof fight, in the Rail
  King fight, after a death there and on the coffin sledge, each came back
  to the same fight or prompt with XP kept.
- Weakness: A reload during the short talk before the Rail King repeats the
  two cleavers, about five seconds of fight. The refused lesson is a small
  dead end at some smiths. Both are cheap, and the long loads seen belong to
  a shared machine.
- Evidence: opus: pk_t.jpg, pk_u.jpg, nc3.jpg; codex: rail.png,
  railreload.png, w9end.png, landscape.png, cleared.png; merger: r1a.jpg,
  r1b.jpg, n_6.jpg, o1.jpg, o3.jpg

**P6 Frame rate: `?`**

- Strength: '?': shared machines and a 30 fps cap in the browser tool leave
  no clean evidence. Play held through both phone layouts.
- Weakness: Loads took 5 to 13 s. No isolated frame trace and no phone
  measurement exist.
- Evidence: codex: opening.png, landscape.png, zparry.png, secondrise.png

**P7 Sanity of done: 6**

- Strength: From the bare address one player went through missions 1 and 2
  and into 3, and the merger through mission 1 and into 2, with no forged
  save. Death and restart work, nothing is lost, and both endings lead to a
  title card and a free city.
- Weakness: No one has run from level 1 to the last boss, and no one has
  beaten her: from mission 3 on all play used start parameters or the zone's
  own saves. There is no plain 'complete' moment or tally, only the card.
- Evidence: opus: w3.jpg, abz.jpg, x1.jpg, nb0.jpg, kf_8.jpg, le_15.jpg,
  li_9.jpg; codex: down.png, finalwindow.png, endtitle.png, cleared.png,
  shared.png, skip40.png; merger: e_23.jpg, f_8.jpg, h_go.jpg

## W9 timings

First 15 minutes or so from a new save, game time, tool pauses left out.
Loot and chat lines are not counted.

| Measure | Opus, 950 s | Codex, 900 s | Wanted |
|---------|-------------|--------------|--------|
| Notices | about 45, one per 21 s | 25, one per 36 s | per 20-40 s |
| Interactions | about 25, per 38 s | 12, per 75 s | per 1-2 min |
| Set pieces | 6, per 160 s | 3, per 300 s | per 5-15 min |
| Longest gap | about 65 s | not measured | under 40 s |

| Opus, at (s) | Set piece |
|-------------:|-----------|
| 60 | Fight on the cable car roof |
| 243 | Duel with Zhen |
| 306 | The fall and the title card |
| 344 | Guards and sergeant in the crater |
| 527 | Carried up the tower past searchlights |
| 814 | The Rail King on a moving train |

| Codex, in (s) | Peak |
|--------------:|------|
| 0-109 | Procession through the square |
| 450-514 | Ticket inspection, hatch, out on the roof |
| 627-746 | Crossing between the two cars |

## Top five strengths

1. Stories with consequences. Human reasons, short lines and answers the
   city keeps, up to two endings that differ to the last line.
2. A joined-up vertical city that is a joy to move through. Hook, umbrella,
   lantern wind, cars and cages, and from 412 m to the river by jump and
   umbrella with no load.
3. A look of its own, held from the river to the roofs: concrete, lacquer
   red, paper lanterns, carp kites, wet stone.
4. Side things made with love. The darkroom that develops your own
   photograph, the pigeon that learns to trust you, the kites, the porters'
   pole.
5. Fights and bosses that teach. One rule each, told in a few words, in
   rooms that matter: a moving train, live stripes, a patient on a table.

## Top ten gaps

Ranked by how much the fix would raise W and M.

1. A missed crossing on the first mission costs too much. The umbrella
   carries you off the mission, the words sound as if all is lost, and a low
   landing can mean a kilometre on foot. Put him back near the jump, and say
   that his progress is kept. (W1, W10, W12, M12)
2. Ways up are not shown. The arrow ends under a shelf or behind a wall, and
   the distance flickers. Mark the foot of the climb, name the jump, stair,
   hook or lift, and hold the number still. (W10, U9, W3)
3. The crossbow fails in two plain ways. Bolts pass through men who have not
   noticed you, and the lesson that unlocks it was refused at every spot
   tried in Dragon Gate Square, Hanging Galleries and Mill Roofs. (M7, M3,
   M4)
4. Stories and public contracts start unasked and take the tracker. It goes
   back afterwards, but the choice should be the player's: offer, then
   start. (W3, W11, M4, U9)
5. The fight camera climbs and hides behind things. Keep it lower, fade what
   stands between, and make the one man who is about to strike obvious when
   several warnings stack up behind. (M7, G4)
6. Level bands mean little. Gangs scale to the hero, so a level 8 patrol
   walks a 'Levels 1 to 3' square. Keep low districts low, and show how hard
   a giver's job is. (M2)
7. Happenings and money carry little weight. Signal a theft early and show
   where to cut it off, make the chase longer than one press, and give coins
   something to want after the bow. (W11, M5)
8. The shared half of the MMO is thin. Four named people on the Street Wire,
   a muddled talk menu, and a crowd with the same few faces and coats in
   every district. (M1, M11)
9. Some bosses under-tell or stand on bare floors. Name Wu's red handle,
   give the last duel an easier first opening, and give General Mok's roof
   something to fight around. (W5)
10. Care thins off the main streets. The walk behind Riverside, the Hum
    Street switch hall and the rear shutter lanes need a find, a shortcut or
    a meeting. (W2, W8, P3)

## Fix first

No P row scored 0 to 2. Broken or misleading things a player meets:

- Crossbow lesson refused at the smith's counter: every spot tried in Dragon
  Gate Square, Hanging Galleries and Mill Roofs, and two of three in the
  Foundry. At Tea Terraces, Coffin Row and Goodnight Bridge it starts from
  the sides but not from the middle.
- Crossbow bolts do nothing to men who have not noticed you: five charged
  shots at 10 m and 5 m, no damage, no reaction.
- Falling off the first mission between the two cars: progress is kept, but
  the tracker does not say so and the walk can be long.
- Arrow and distance at the well in The Goddess Wants Duck: the goal is a
  shelf 2.3 m up, and nothing says to jump.
- Side stories and public contracts that begin by nearness, without a
  choice.
- Room camera that rises over the walls into black, and the hospital camera
  behind black geometry.
- A reload in the talk before the Rail King brings the two cleavers back.
- On a phone: speaker's line, 'New story' title and tracker on top of each
  other for three seconds, and the map legend cut off in landscape.
- Night Market crater and broken stalls are there on a new save, before the
  fall that makes them.
- Seen once, not repeated: the lit floor broken into screen squares by the
  West Market bridge.

## Verdict

Yes, this is a fun zone, and in story, movement, look and side things it
stands well over the bar. One player wanted to hear what the man in the net
would say next; the other went back for the kites after seeing the ending.
What holds it back is handling, not ambition: a wrong step on the first
mission costs too much, ways up are not shown, the fight camera gets in the
way, the new weapon fails in two plain ways, and stories start without
asking. It is also a great single-player city more than a shared one. The
first mission, the streets and both endings are well proven; the middle of
the main quest was seen only in pieces, from staged starts, and nobody has
beaten the last boss.

## Disagreements

No row differed by 3 or more, and U4 and P6 are `?` in both drafts. These
nine differed by 2, and each was settled by playing it or by opening the
captures of both.

| Id | Criterion | Opus | Codex | Merged |
|----|-----------|-----:|------:|-------:|
| G5 | Biomes distinct | 9 | 7 | 8 |
| W1 | First five minutes | 9 | 7 | 8 |
| W3 | Zone quests | 9 | 7 | 8 |
| W10 | Built well | 7 | 5 | 6 |
| U3 | HUD | 8 | 6 | 7 |
| P1 | No placeholder | 8 | 6 | 7 |
| P3 | Every m2, 360 degrees | 7 | 5 | 6 |
| P4 | Physics | 6 | 4 | 5 |
| P5 | Stability | 8 | 6 | 8 |

- **G5:** All the district sheets from both drafts were looked at side by
  side. Most districts read from one frame, which Codex's smaller sample
  could not show. But Station Road, Hum Street, Kitchen Line and Kite Roofs
  share one kit of rails, bulbs and shutters, so Opus's claim that every one
  reads alone is too strong.
- **W1:** Played again from a new save: to the title card in about four and
  a half minutes, every step clear, no death. That supports Opus. But the
  jump Codex missed does drop you off the mission, and the words there are
  poor, so it is not a 9.
- **W3:** Opus played two side stories to the end and both endings were seen
  by both, which shows payoffs Codex had not reached. The middle of the main
  quest was never played as a line, and stories do start unasked. The merger
  saw the tracker go back by itself afterwards, which neither draft says.
- **W10:** Both are right about different parts. The ground joins up well
  and the way back to the cable car is short and clear (150 m, 17 s). The
  well step is as unclear as Codex says: a shelf overhead, a flickering
  number, no word about jumping.
- **U3:** Checked with touch emulation set before loading. The stack of
  speaker's line, 'New story' and tracker over the middle is real and lasts
  about three seconds. Otherwise the screen is as quiet as Opus says.
- **P1:** No stand-in was found anywhere, as Opus says. Codex's plain
  surfaces are real too, in places where you stand and fight: the duel
  floors, the switch gear, the crates on the landing discs.
- **P3:** The captures of both show black voids, smeared cliffs and bare
  backs in several districts, more than a few corners. The main streets and
  the views down are finished in most directions, more than Codex's sample
  showed.
- **P4:** Codex's two hardest faults are weaker than written. The counter
  stops the hero, and the strike from outside the car could not be repeated,
  though air swings do hold him up for about a second. Clipping people, the
  stool and the camera through ceilings remain.
- **P5:** Reloads were played in a roof fight, in the Rail King fight, after
  a death there and in the talk before him. The first three came back to the
  same fight, with XP kept. The last repeats the two cleavers, as Codex
  says, which is about five seconds of fight. The shutters Codex was 'sent
  back' to are where it already stood.

### Found wrong or overstated in the drafts

- Codex: missing the jump between the cars loses the whole approach. It does
  not. The lookout offers 'Go on: One Hand', and the same step comes back
  with the earlier fights still won (merger: h_go.jpg).
- Codex: the reload that sent it back to shutters it had passed. Its own
  frames show the same place before and after (codex: w9end.png,
  landscape.png).
- Codex: Ren standing inside the counter. The frame shows him behind a
  stall, against the rail, and a counter in the square stops him when he
  walks hard into it (codex: counter.png; merger: q1.jpg).
- Codex: Zhen's empty health bar in the first duel. That duel is fought on
  posture only, by design.
- Codex: 'Continue' on a fresh title. A clean browser shows only Play,
  Settings and Credits (merger: a0.jpg).
- Codex: keyboard keys shown on the phone. They came from its keyboard
  input; in the merger's portrait run by thumb none showed.
- Codex: striking the brake guard from outside the car. Its frames are real,
  but the strike could not be repeated, so it counts as rare.
- Opus: the crater in the Night Market as a change you leave behind. It is
  there on a new save.
- Opus: that the tracker stays with whatever started last. It goes back to
  the earlier quest when the side story ends.
- Opus: that only Red Door teaches the crossbow. Three more smiths do, from
  the side of the counter.
- Opus: that every one of 24 districts can be named from one frame. About
  five share one kit.

## Launch

```sh
# in a built copy of the repo at the SHA above
node tools/media/serve.mjs --dir site --port 5526

# start on a blank page, then go to the game
agent-browser --session <name> --idle-timeout 2h \
  --profile "$PWD/profile" --webgpu \
  --args "--mute-audio,--use-mock-keychain,--password-store=basic" \
  open about:blank
agent-browser --session <name> set viewport 1440 900
agent-browser --session <name> open http://127.0.0.1:5526/
```

- `--idle-timeout` and `--profile` matter: the browser tool was set to close
  after two idle minutes, and the save goes with it.
- For a phone, set touch emulation and the size (402x874 or 874x402) before
  the page loads.
- To start at a later beat: `?city=city&stories=all&from=<quest>.<step>`.
  The parameter leaves the address once loaded, so a reload after it is a
  normal one.
