# Lessons from the showcase: what Nine Dragon V2 must learn

Written 2026-12-18. Read-only research; no repo was edited.

Short names for sources:

- **Saga** = `/Users/jakeverbaten/projects/games/wildshard/shard-showcase/docs/plans-jake/CLEANROOM-SAGA/`
- **ZR** = `Saga/support/zone-review/` (RUBRIC.md, REVIEWER-BRIEF.md,
  CATALOGUE.md, `board/data.json`, per-room `REVIEW.md`)
- **Master** = `Saga/2026-11-26-opus-cleanroom-saga-master-PLAN.md`
- **Review plan** = `Saga/2026-11-30-opus-zone-review-PLAN.md`
- **Bible** = `docs/HOW-TO-GRAPHICS-BIBLE.md` in this repo
- **Decisions** = `shard-showcase/docs/decisions.md` (D30 to D44)

I recomputed every category score from `ZR/board/data.json`; they match
the published numbers. Inferences are marked "(inference)".

## 1. The scoring

### 1.1 What is scored

`ZR/RUBRIC.md`, "The six categories": 56 criteria, each 0 to 10 with
evidence. A category is the mean of its criteria; overall is the mean of
the six categories, all weighted equally.

| Id | Category                       | Criteria |
|----|--------------------------------|---------:|
| G  | Graphics                       |        6 |
| W  | Good zone, content, world      |       12 |
| M  | Good and fun MMO               |       12 |
| A  | Well animated, well detailed   |        8 |
| U  | UI and HUD well designed       |       11 |
| P  | Polished and detailed, no slop |        7 |

An unmeasured row is `?`, never a middling 5 (RUBRIC, "The scale"); `?`
rows drop out of the mean. **U4** (HUD on the phone) and **P6** (frame
rate on the phone) are `?` in every room: a lane cannot measure a real
iPhone (RUBRIC, "What a lane can't measure"). Audio (M10) is scored on
coverage only.

### 1.2 How reviewers play and score

`ZR/RUBRIC.md` ("How a zone is reviewed", "What a review hands back")
and `ZR/REVIEWER-BRIEF.md`:

- Two blind reviewers, an Opus 5.5 subagent and a Codex GPT 6.2 lane,
  then a third Opus merges; a gap of 3 or more makes the merger recheck
  the evidence (D42).
- A reviewer reads only the rubric, WHAT-GOOD-LOOKS-LIKE and the zone's
  own README, ZONE-DESCRIPTION, NEXT and media index.
- It pins a SHA and plays at 402x874 portrait, 874x402 landscape and
  1440x900 desktop: the first 15 minutes by hand (timing W9), one fight
  in every band, an elite, the boss, and every screen (title, loading,
  map, character, inventory, quest log, chat, shop). The room's bot
  (`tools/play.sh`, `?god`) may do the walking.
- Output: 56 scores with strength, weakness and evidence; six category
  scores; W9 timings; top five strengths; top ten gaps; fix-first list;
  verdict; JSON.
- Caps ("Anchors from the Cratefall pilot"): a W or M row not played is
  capped at 6 or `?`; media frames back G and A, never fun; P7 needs a
  fresh run to the boss, death and restart, and a "zone complete"
  moment (debug-boosted runs count but are flagged); U7 in a
  single-zone room is capped at 8; a bow that stays over the shoulder
  misses D35 (M9).
- Codex scored higher than Opus by citing curated media frames (586
  citations against 79, Review plan ZR17); Jake called a hard "an 8
  needs a played shot" rule "Optional."

### 1.3 What earns an 8 against a 7

RUBRIC, "The scale", has one band table for every criterion:

| Score | Means                                                   |
|------:|---------------------------------------------------------|
| 1-2   | Junk: broken, placeholder, grey or a stand-in           |
| 3-4   | Half-assed: it works, but it's flat or unfinished       |
| 5-6   | Decent: finished and working, but plain; nothing sings  |
| 7-8   | Solid: AA or indie quality, polished, no junk           |
| 9-10  | Nailed it: its own style fully realised and detailed    |

"The number inside a band says how far into it the zone gets." So no
sentence separates a 7 from an 8. REVIEWER-BRIEF: "A 9 or 10 is rare ...
like Wind Waker. Do not inflate." No room has a 9. Jake's bar: "AA Indie
quality ... No junk / no trash / no half assing / no placeholder / no
broken stuff", "not AAA PS5 realism".

Sharper anchors exist for a few rows:

- **U3 to U5** ("a 7 or more needs most of these"): at most seven thumb
  buttons in a fight, one primary at about 18% of landscape height, the
  rest at least 44 pt; context decides what shows; the middle (30 to 70%
  wide, 22 to 75% high) holds only prompts, combat text, crosshair and
  waypoint; one system over portrait, landscape and desktop.
- **W9**: a notice per 20-40 s, an interaction per 1-2 min, a set piece
  per 5-15 min. **M7**: at most 2 attackers, telegraphs, off-screen
  warnings. **M9**: D35, and a desktop right-click toggle.
- **G4 and W10** outside bar (CATALOGUE): camera never inside a wall,
  foe and hero in frame, no snag on a waymarked route, railed lethal
  edges, holds in a 360 degree orbit.

In the catalogue, an 8 means the feature exists, both reviewers played
it, and it was measured ("Both reviewers saw all three parts in play",
Brasscap W11; "blend measured 0 to 1 to 0", Mossgate M9). A 7 is the same
with one named leak (inference).

### 1.4 What "8 in every category" means

A category is a mean, so every row need not hit 8 (inference). But P has
seven rows, P6 is `?`, and P4's best score anywhere is 6. The best
category in any room is 7.4; the best overall is 7.10 (`ZR/CATALOGUE.md`,
table). Round 1 asked only for "at least 7 in every category" (D41), and
no room got there: all nine miss in P.

### 1.5 Criteria every room scored worst on

Mean of the nine newest merged reviews (my recompute):

| Criterion                        | Mean | Best | Rooms at 8 |
|----------------------------------|-----:|-----:|-----------:|
| P4 Physics works                 |  4.9 |    6 |          0 |
| W10 Built well (paths, snags)    |  5.2 |    6 |          0 |
| U3 HUD minimal                   |  5.3 |    7 |          0 |
| M7 Combat is fun and fair        |  5.6 |    7 |          0 |
| A7 NPC animation                 |  5.8 |    7 |          0 |
| G4 Composition                   |  5.8 |    6 |          0 |
| P3 Every m2 polished, 360 orbit  |  5.9 |    7 |          0 |
| U10 Chat and shop UI             |  5.9 |    7 |          0 |
| P2 No slop                       |  6.0 |    7 |          0 |
| A6 NPC models                    |  6.1 |    7 |          0 |
| P5 Stability                     |  6.1 |    7 |          0 |
| P7 Sanity check of done          |  6.1 |    7 |          0 |

29 of 56 criteria have never reached 8 in any room: G2, G4, W1, W9,
W10, M2, M5, M6, M7, M8, A2, A3, A5, A6, A7, U3, U4, U6, U8-U11, P1-P7.
CATALOGUE's own "No room does this well" list: **G4, W10, U4, P4, P6**.

## 2. Per room

Newest merged review (CATALOGUE, "The zones, by overall score").
"8s" = criteria scored 8, of 54 scored.

| Room (round)    |  All |   G |   W |   M |   A |   U |   P | 8s |
|-----------------|-----:|----:|----:|----:|----:|----:|----:|---:|
| Signal Dunes R2 | 7.10 | 7.3 | 7.3 | 7.0 | 7.2 | 7.2 | 6.5 | 19 |
| Cratefall R3    | 7.02 | 7.2 | 7.4 | 7.2 | 6.8 | 7.1 | 6.5 | 15 |
| Mossgate R3     | 6.94 | 7.2 | 7.2 | 7.2 | 6.9 | 7.2 | 6.0 | 14 |
| Brasscap R2     | 6.82 | 7.0 | 7.4 | 6.8 | 6.6 | 6.7 | 6.3 | 11 |
| Driftwood R2    | 6.68 | 7.0 | 6.9 | 7.0 | 6.5 | 7.0 | 5.7 | 12 |
| Pine Hollow R2  | 6.42 | 6.8 | 7.0 | 6.9 | 5.9 | 6.4 | 5.5 |  7 |
| Nalati R2       | 6.26 | 6.3 | 7.2 | 6.2 | 6.0 | 6.0 | 5.8 |  6 |
| Nine Dragon R1  | 6.14 | 6.5 | 6.9 | 6.2 | 6.0 | 5.7 | 5.5 |  6 |
| Sky Reach R1    | 5.84 | 6.3 | 6.5 | 5.5 | 5.9 | 5.5 | 5.3 |  5 |

- Cratefall is the Showcase Zone (`showcase-zone-clean-room`).
- Local checkouts lag GitHub: local `docs/` has Mossgate R2 (R3 is
  newest), Signal Dunes R1 and Nalati R1 only (both R2 merged 2026-12-15).
  I used the merged `REVIEW.md` files in `ZR/`.
- Sky Reach has a V2 remake whose R2 review is open (Review plan ZR28);
  5.84 is its V1 score.

| Room         | Top strength           | Top failure                |
|--------------|------------------------|----------------------------|
| Dunes R2     | Hub; mountain boss     | Camel snags; 3 attackers   |
| Cratefall R3 | One idea; supply drop  | Toothless or trap band 1   |
| Mossgate R3  | Light wakes the land   | Packs swarm; stair leak    |
| Brasscap R2  | Silver Queen on train  | Camera in scenery; snags   |
| Driftwood R2 | Sea idea; sailors      | Unfair opening; Trench     |
| Pine Hollow  | Stacked zone; events   | 4-8 enemy packs; traps     |
| Nalati R2    | The horse is the game  | Combat has no teeth        |
| Nine Dragon  | Throat dive; breadth   | Waypoint walks off ledges  |
| Sky Reach R1 | Traversal; hub menus   | Opening punishes; no crowd |

Source: each merged review's top strengths and top gaps
(`ZR/board/data.json`). Nine Dragon R1 verdict (`project/archive/v1/REVIEW-R1.md`):
"What stops it is how it plays between the set pieces."

## 3. Cross-room patterns

### 3.1 What consistently reached 8

Highest means: W2 depth 7.9, W12 pillars 7.9, U1 title 7.8, M3 hub 7.8,
W7 non-combat 7.7, W4 enemies 7.6, G1 look 7.4, G5 biomes 7.4, W3 quests
7.4, W11 happenings 7.4. Why, in the catalogue's words:

- Breadth is cheap for a Fable one-shot: "None of what either reviewer
  walked was filler" (Brasscap W2).
- One idea carried everywhere: "Everything hangs on crates"
  (Cratefall W12); "light wakes the land" (Mossgate).
- A real hub: "quest givers who talk ... a contract board" (M3).
- Traversal toys that change routes (W7).
- Biomes that read "by shape, colour and light" (G5).

Nine Dragon R1 already had 8 in G5, W2, W3, W4, W7 and W12.

### 3.2 What stuck at 5 to 7, and why

Four causes recur in the reviewers' words.

1. **Camera and collision (G4, P4, M7).** "The lens ... sits inside
   tents, porches and shack walls" (Brasscap). "A camera that buries
   itself in ribs, golems and boss rock" (Dunes). "The chase camera sits
   inside walls in narrow lanes" (Nine Dragon G4). A city of alleys
   worsens this (inference).
2. **Traversal snags and traps (W10, M8, P4).** "A jump east of Maeve
   drops a level-3 hero among level-18 Hushlings" (Mossgate); "the
   straight-line waypoint walks you off well edges" (Nine Dragon, gap 1).
   W10 has no 7 anywhere.
3. **Unfair fights (M7).** "Packs of four to six ... break the
   two-attacker rule" (Pine Hollow); "ranged ... attacks bypass the
   two-attacker melee budget, so the Crown pulls eight at once" (Nine
   Dragon). Only Cratefall reached 7, with the cap built into the combat
   core. The opposite fault also scores low: "In band nobody dies"
   (Nalati).
4. **HUD noise and a thin people layer (U3, U10, M1, A6, A7).** "The
   horn card pops over play every 30-90 s" (Pine Hollow); U10 was 4 in
   Nalati, Nine Dragon and Sky Reach. A7 never passed 7.

P is lowest in every room because it collects those leaks plus finish:
Driftwood P7 4 ("the last two bosses beat a fair player on almost every
try"); Dunes "neither reviewer reached the ending without the room's
debug tools or saves".

### 3.3 What a rebuild buys

(Review plan ZR11, ZR21-ZR24; CATALOGUE.)

| Room        | Before | After | Commits between           |
|-------------|-------:|------:|---------------------------|
| Signal Dunes|   5.94 |  7.10 | 1,149 (V2)                |
| Mossgate    |   5.76 |  7.07 | 408; R3 then fell to 6.94 |
| Driftwood   |   5.80 |  6.68 | not stated                |
| Pine Hollow |   5.40 |  6.42 | 474 (V2)                  |
| Brasscap    |   6.17 |  6.82 | not stated                |
| Nalati      |   6.16 |  6.26 | 1,211 (V2)                |
| Cratefall   |   7.14 |  7.02 | R2 to R3                  |

A rebuild gained +0.1 to +1.2, and a later pass can lose points:
Mossgate R3's P fell to 6.0 "on a repeatable Long Stair gate bypass and
a quarry-wall trap". Nalati's graphics scored 6.33 in both rounds, which
Jake challenged (ZR27). The best result ever is 7.10, so V2's 8 is a step
no room has taken (inference).

## 4. What the saga is for, and the rules a rebuild must keep

### 4.1 Purpose

Master, "Goal": two halves. (1) Nine clean rooms, each "a playable
Fable-built game made from a plain text description ... played on a
phone to its boss". (2) "An engine and format that take them":
mechanics come into Wildshard "server-authoritative and inside the phone
budgets, one piece at a time. Each piece is built once for every zone
that needs it." Done when every zone plays in Wildshard "at its clean
room's quality bar, with the camera rule (D35) and the mechanics its
clean room proved". Gate (Jake, 2026-11-29): "we cant continue the
format stuff until the cleanrooms are done."

The review exists so rooms "borrow concepts & tehcniques from other
zones" (Review plan, "Why"); borrows take "the shape and amount, never
the content" (CATALOGUE intro; D41).

### 4.2 What Wildshard wants back

CATALOGUE tags "Engine candidate" techniques every room rebuilds: a
shared lighting stack, an effects library, a happenings framework (clock,
fail branch, beacon, payout), presence and chat, quests/chat/shops as one
data shape, an attack-slot cap with off-screen warnings, a movement kit,
the D35 camera rig with spring-arm collision, an audio director, world
clocks, one HUD spec, map and inventory UI, save and soft-lock handling,
a frame-rate governor. V2 should keep these modules separable
(inference).

### 4.3 Rules and constraints

- **Engine**: "TypeScript, three.js and Rapier. Single-player; no
  server" (`README.md`). No Wildshard format or engine work now (Master
  gate).
- **Phone first**: iPhone 17 Pro, portrait and landscape HUDs (Genshin
  lead), plus a full desktop HUD like GW2 (`README.md`).
- **Camera D35**: third person; drawing a ranged weapon goes first
  person; desktop right-click aim is a toggle (RUBRIC M9).
- **Zone bar D32**: levels 1 to 10 or more, multi-step main quest to a
  boss, side quests, NPCs, elites, several weapons, peaceful and combat
  content. **Done D33**: plays level 1 to the boss, shown by a bot.
- **No concept images D40**: Jake on 81 candidates: "that openai sloppy
  vibe". V2 now uses Codex mockups (`docs/mockups/`), so this is a live
  tension; see item 20 below.
- **Jake owns Fable runs** (D34). Agents review, brief and measure.
- **Media kit**: `docs/media/` (stills in three views, clips, trailers)
  from `tools/media/`; a whole library takes 20 to 40 minutes on 3
  browsers (fast-media plan FM14, FM16). Needs `?tier=` and
  deterministic staging (FM19).
- **Never stuck** (`Saga/2026-12-08-opus-unstuck-PLAN.md`): saves, an
  open-ground check and a no-progress watch in every room; "It should be
  an unstuck facility". Rescues must not fire on a free hero (US1-US4).
- **Zone brief** (`ZONE-DESCRIPTION.md`, "Shape"): no traps; every way
  down has a way back up; five or more set pieces, each a ten-second
  portrait clip; one 500 m cube, four roads halfway up.
- **Git** (`AGENTS.md`): commit and push often; pathspec commits only.

### 4.4 What `shard-nine-dragon` is

`/Users/jakeverbaten/projects/games/wildshard/shard-nine-dragon` is the
Wildshard engine's Nine Dragon shard (`@wildshard/shard-nine-dragon`
0.0.10): "vertical neon city, Jiehua Neon style" (`docs/prd.md`). It has
231 commits and no README; the last five (to `7de13cf`, 2026-11-25)
are SDK and kit chores. It holds a `src/` shard source (JSON data, a
Blender viewmodel, `wildshard dev src`) and about 227 MB of `public/`.

Its review (`ZR/wildshard-nine-dragon/REVIEW.md`) scored 3.00: "a
beautiful, playable diorama ... none of a zone's content". The pair page
(`ZR/pairs/nine-dragon.md`) says the clean room wins 6.14 to 3.00, with
two engine-side wins: G3 light ("neon on wet paving is the best light of
any Nine Dragon", 7) and a quieter desktop HUD.

It barely matters to V2 (inference): it predates the clean rooms, uses the
superseded ink look, and targets a format V2 does not use. Narrow uses: its
neon-on-wet-paving light is a G3 reference, and its grey viewmodel slab
that "hides the top of every frame" is a P2 warning.

## 5. The graphics bible: process rules for a rebuild

The bible is written for remastering a room (section 11). ADR-0002 says
its notes "were written for the ink look and must be reread against
this before any look work".

### 5.1 The ten laws (Bible, "The ten laws")

Laws 1 to 10 in brief: shape in the mesh; fix the function not the
dressing; light first and never to a painting's RGB; construct, don't hope
noise finds a shape; detail several pixels wide at shipping distance; know
the lever (draw count) and count the shadow pass apart; bake what does not
move; one atmosphere for everything; emitters are lamps, not neon (bloom
threshold 1.15, strength 0.22, marked emitters only); every tier shows
every read (shoot `?tier=phone` each change).

### 5.2 Process rules (Bible 11, How to read this)

- **Read receipt**: before an area's first commit, add a line per
  technique to the top of `docs/LOOK.md`. "No receipt, no build."
  Commits name the entry, `look(§6.10): ...`.
- **Baseline first** (11.2): fixed cameras, a scripted first-play, a
  declared look, five real-reference numbers (shadow length to height,
  horizon, brightness steps, far-hill saturation, sky share), and a
  budget gate per commit.
- **Budgets** (1.2): phone worst view 299 draws, 1.02M triangles
  (ceilings 314 and 1.075M); desktop 412 and 1.65M (ceilings 600 and
  2.65M). "A lane never raises the phone ceiling above the iPhone
  reading (671k, 184)." V1's `NEXT.md` records 0.85 to 1.7M triangles
  and no phone run.
- **Spikes** (11.4, 11.4b): two hours each, renderer fit and style
  (two or three looks behind `?look=`, fixed cameras, one board).
- **Staffing** (11.3): "all fable in main agent and max 3 opus
  subagents", "graphics work fable only, opus work for engine &
  backend", up to two Fable look lanes, one Codex worker (11.10). The
  lead builds every look change and judges none. Lanes wrap up, never
  get killed.
- **Critic** (11.5): a fresh agent every round, never the builder or
  painter; sees frames, sheets, an orbit walk, the declared look and the
  laws; never the plan, past scores or git log. Severity 3 breaks the
  picture at a glance, 2 a player sees in a minute. **Pass: two rounds
  running, none at 3, at most two at 2.** Cap: eight rounds an area.
- **Stop rules** (11.6): a round "moves" if the severity-3 count falls
  or a fault stays off two rounds; two still rounds mean change the
  approach, not the values; a fault named three times needs a debug view
  and a written cause; proof cameras are fixed.
- **Target loop** (11.9): a target is a registered edit of the game's
  own frame, one per fixed camera. It steers form, material, density and
  composition, never a light number. The gap list (up to five items, in
  pixels) is the work list. Three rounds per frame, then a board to Jake.
  The painter never scores.
- **Hand-over** (11.1): "handed over" (critic passed or capped, board
  published, `NEXT.md` lists what is owed) is separate from "signed" (60
  fps on the phone, Jake signs).
- **Assets** (11.7): "Made in code: geometry, materials, bakes".

### 5.3 Which rules assume the ink look

ADR-0002: the ink edges, washes and painted look "do not" carry over;
"materials, lighting and the phone budget need a fresh plan before
mockups are taken as targets."

Drop (ink or painting specific):

- **10.12** "A stylised look: an ink line from depth alone", **10.13** "A
  paint model", the `?look=ink|paint` dial in 10.9, and the "ink lighter
  than a dark scene glows orange" trap.
- The 11.4b style spike as run for V1, and the room note
  `docs/graphics/room/rooms/nine-dragon.md` in the saga ("Keep: ink
  edges and the blue-hour wash").
- The ink fallback for contact shadow at 2.4 (use GTAO or the disc).

Reread, do not delete (inference):

- **Law 9** values are tuned "at a sunset exposure" for a bright,
  low-contrast picture. A Cyberpunk night where neon is the point needs
  its own numbers; the principle (marked emitters, a brightest point)
  holds.
- **Law 8** meets ADR-0002's two skies (real day and night in the Heights,
  permanent neon night below the cloud lid). One function weighted by
  stratum can satisfy both; two unrelated fogs cannot.
- **11.9** needs a game frame to register against; V2's mockups exist
  before the game does. Use them as form targets until a greybox frame
  exists.
- **11.7** "made in code" may not reach realistic facades, signs and
  people. The asset route needs deciding in the plan.

Carry straight over (inference): laws 1, 2, 5, 6, 7, 10; sections 1, 2
and 3 (tiers, lamps, wet ground, lit windows, sky); the critic, stop and
hand-over rules.

## 6. For Nine Dragon V2 to score 8 in every category, the plan must...

1. **Give every one of the 56 criteria a target, an owner and a check,
   and name the 29 no room has reached.** A category of 8.0 is a plan,
   not a hope. Evidence: 1.4, 1.5; best overall 7.10.
2. **Build the camera first.** A spring-arm boom with collision, tested
   in tight alleys before any art. Pass: per-second samples show it never
   inside a solid with foe and hero in frame. Evidence: G4 and P4 best 6;
   Brasscap, Dunes and Nine Dragon all name the camera (3.2).
3. **Make navigation a system.** Route over walkable ground, draw edges
   and water on the minimap, give each stratum a plan view on the map.
   A waypoint-only bot reaches every quest target with 0 falls.
   Evidence: R1 gap 1; W10 best 6.
4. **Test "no traps" and unstuck.** Every landing from a fall, dive or
   glide has a way back up in sight; no mandatory interactable sits in a
   collider. Evidence: ZONE-DESCRIPTION "No traps, ever"; R1 gap 4 (wall
   tap, Mr. Ho behind frontage); Mossgate's stair leak; the unstuck plan.
5. **Cap attackers for every attack kind and give band 1 bite.** Two
   attackers including ranged and casters, off-screen warnings, 0.5 s
   wind-ups, early elites that threaten, no hit-and-run trap. Evidence:
   M7 mean 5.6 (Cratefall best, 7); R1 gap 2.
6. **Fix the finale early.** A boss death resets HP and phase, respawn
   lands on solid ground, a fair player can win without debug saves, and
   a zone-complete card shows. Evidence: R1 gap 3; Driftwood P7 4; Dunes
   P7 6.
7. **Write one HUD spec for all three layouts, quiet at rest.** At most
   five elements at rest, middle clear, chat as an icon and badge, one
   toast slot, hints once, an overlap check. Evidence: U3 mean 5.3, U10 4
   in three rooms; RUBRIC U3-U5 anchors; Bible 10.14.
8. **Put a number on the phone early.** V1 never ran on a phone and drew
   up to 1.7M triangles against a 1.075M ceiling. Realism raises cost
   (ADR-0002). Set draw, triangle and memory ceilings, add a frame
   governor, and shoot `?tier=phone` every commit. Evidence: P6 `?`
   everywhere; Bible 1.2 and law 10. Schedule Jake's phone play for U4
   and P6.
9. **Decide the asset route before art starts.** A Cyberpunk-2077 look
   needs facades, signs and people at a standard "made in code" may not
   reach (Bible 11.7). Choose the pipeline, budget and void Bible
   entries (5.3). Evidence: G2 and P1-P3 best 7; Cratefall needed 752
   commits and 25 targets for 7.2 graphics (`docs/graphics` audit, 1).
10. **Light with real shadows and two atmospheres by stratum.** V1 had
    "no cast shadows at all" (R1 G3 6), so figures floated. Borrow the
    8s: Brasscap raking sun, Cratefall day cycle and wet reflections.
    Day and night in the Heights, neon night below, one function
    (law 8, ADR-0002).
11. **Keep V1's 8s and re-prove them in the new shape.** The Throat
    dive (W7, W12), main quests (W3), breadth (W2, W4), strata that read
    at a glance (G5). Each of five set pieces works as a ten-second
    portrait clip. Evidence: R1 top five strengths.
12. **Fix the people layer.** Named residents on routines, ambient
    chatter, a nearby-crew list, an icon-and-badge radio, and NPC models
    and animation that hold up close. Evidence: R1 M1 5, A6 5, A7 5;
    Driftwood M1 8; A7 best 7. Realistic humans make A6 and A7 harder
    (inference).
13. **Add sinks and reasons to return.** Upgrades worth buying,
    cosmetics, happenings with a fail branch and a far signal. Evidence:
    R1 gap 6 (35k upgrades against 75k to 137k runs); M5 6, M11 6;
    Cratefall M11 8; Brasscap W11 8.
14. **Hint and verify secrets.** Evidence: W8 5 in R1; Pine Hollow W8 8.
15. **Hold D35 and the desktop toggle.** Evidence: R1 right-click was a
    hold; M9 6; four rooms scored 8.
16. **Make title and loading screens real game frames.** Title is
    already 8 in seven rooms, so do not regress it. Evidence: R1 U2 5;
    Cratefall and Driftwood U2 8; Bible 10.8.
17. **Cover audio by place and fight.** Evidence: Cratefall M10 8 with
    about 17 music states, 220 SFX recipes and a tells bus. Reviewers
    cannot hear, so Jake must listen (RUBRIC, "Audio").
18. **Build the review loop in.** Ship `tools/play.sh`, a bot, `?tier=`
    and the media kit; run blind Opus, Codex and merge rounds after each
    Fable run (D41, D42). Plan at least three rounds: rebuilds gained
    +0.1 to +1.2 and a pass can lose points (3.3).
19. **Run the look under the bible's critic and stop rules.** Fresh
    critic each round, severity pass, eight-round cap, three rounds per
    target, fixed proof cameras. Evidence: Bible 11.5, 11.6, 11.9;
    Nalati graphics flat at 6.33 across two rounds.
20. **Settle the mockup question in writing.** D40 rejected concept
    images; V2 uses Codex mockups. State that they steer form, material,
    density and composition only, never light numbers (law 3, 11.9), and
    give way to game frames once a greybox exists (inference). G1 asks
    for "never AI-concept slop".

## 7. Open points for Jake

- Must U4 and P6 be filled by his phone readings before a V2 round counts?
- RUBRIC says the bar "is not AAA PS5 realism"; V2 targets Cyberpunk 2077.
  Whether the G anchors change is unstated (inference: small defects will
  be judged harder in a realistic look).
- Sky Reach's V2 R2 (Review plan ZR28) is the first full-remake datapoint
  still to come.
