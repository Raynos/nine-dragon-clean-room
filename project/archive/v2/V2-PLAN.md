# Nine Dragon City V2: the log

> **Current V2 plans** · [City Megabuild](../../../docs/plans/NINE-DRAGON-CITY-SAGA/2026-12-19-astra-city-megabuild-master-PLAN.md) · [Levels 1–6](../../../docs/plans/NINE-DRAGON-CITY-SAGA/2026-12-19-astra-levels-1-6-PLAN.md) · [Graphics Maxx](../../../docs/plans/NINE-DRAGON-CITY-SAGA/2026-12-19-astra-graphics-maxx-PLAN.md)
>
> Historical development log.

> Written by: Claude (Opus 5.5), 2026-12-18, at `7473008`.
> The master plan and the resume state for V2. A session that arrives
> cold reads "Where it stands" first, then the milestone it is on.

**Status:** M0 started on 2026-12-18 with Jake's go. The V2 tree is
`v2/`. The renderer spike is on branch `spike/webgpu`. The four M0
reports are in.

## Where it stands

- 2026-12-18: Jake judged the old shape (nine flat slabs round a 40 m
  hole) "a really bad idea". Twelve games were researched
  (`docs/research/vertical-cities/`), the brief was rewritten with
  Jake, and section 2 was locked. Codex painted four views in three
  shapes (`docs/mockups/`, board at `docs/board/index.html`); Jake
  approved them as look targets.
- `src/` is the wrong way to build the zone. V2 is a new tree on
  `main`; old modules are ported only where the audit says keep or
  adapt.
- Verdicts of the M0 reports:
  - `project/archive/v2/AUDIT.md`: 17 files keep, 30 adapt, 32 drop. 36 of 79
    files assume slabs. All of `render/` and the slab generator go.
    The camera's collision needs a fix and the autopilot a rewrite.
    Its "Port order" section is the work list for M1.
  - `docs/v2/SPIKE-WEBGPU.md`: pass on desktop and on Jake's iPhone:
    60 fps on WebGPU (Safari's cap), 35 on WebGL2. The WebGL2 backend has no clustered
    lights, so it keeps a 12-light pool and a baked lamp map.
  - `project/archive/v2/SIBLINGS-WEBGPU.md`: only Brasscap shipped WebGPU, on
    desktop. Rooms that kept two render paths never finished. V2 has
    one path: `WebGPURenderer`, whose own WebGL2 backend is the
    fallback.
  - `project/archive/v2/LESSONS-SHOWCASE.md`: the best room scored 7.10, and 29
    of 56 criteria have never reached 8 in any room. M0 turns its
    list into a target, an owner and a check per criterion.
- **Autonomous build** since 2026-12-18 (Jake: "now you have the
  autonomous build permissions"). Do not wait for a go between
  milestones. Take the recommended default on small calls, write it
  in section 2, and share progress as boards. Phone readings, voices
  and taste stay Jake's.
- **Stop at the end of the first slice** (Jake, same day: "we should
  pause at the first slice, but you can definitely look loop the first
  slice"). The whole-cube greybox and levels 1 to 6 are in. Loop on
  their look and feel as long as it helps. Do not start the second
  slice or anything after it until Jake has played the first and says
  go.
- **Compare before the stop** (Jake: "when the first slice is done
  compare it to the other highly ranked clean rooms in their photos &
  videos and see what we can do to IMPROVE graphics quality"). Shoot
  the slice with the same kinds of stills and clips, and put them
  beside the best of Signal Dunes (7.10), Cratefall (7.02), Mossgate
  (6.94) and Brasscap (6.82) from each room's `docs/media/`, and
  beside our own mockups. A fresh blind critic ranks them per graphics
  criterion and names what the winner does better. Fable fixes the
  biggest gaps; shoot and rank again. Borrow technique, never content.
  Publish the comparison as a board.
- **How the look loops run** (Jake, same day: use the look loop, the
  nine-camera dome and the gauntlet loop). Every look lane does this:
  - *Look loop and domes:* the method is Wildshard's
    `engine/docs/look-loop.md`. Nine fixed cameras round a standing
    point, re-shot exactly each round; a second nine round the focal
    point when a hero view looks 30 to 50 m out. Target over capture
    on one board, gap list with form first, a TOP-10 by frame area,
    then a 12-frame orbit walk. No fitted LUT, no moved cameras.
  - *Gauntlet loop:* put real Cyberpunk 2077 screenshots beside ours
    at the same kind of shot. A fresh harsh critic ranks them blind
    and names the biggest gap; fix that one; shoot again. Always the
    biggest lever, never five rounds on one detail. Two flat rounds
    mean a new approach.
  - The real screenshots live outside the repo, in
    `~/.cache/nine-dragon-refs/cp2077/`, and are never committed or
    published. They set the quality bar; the designs stay our own.
- **Picks in** (Jake, same day): the lift home is broken until you have
  climbed out once; the 9:40 is a ride you keep; you choose whether to
  spare Ma, so there are two endings.
- **The 3D plan is a starting place** (Jake, 2026-12-18: "leave it as
  kind of a starting place and then kind of vibe out the rest"). It
  looked partial. Shape the greybox by eye from inside it, fill the
  blank mass between Districts, and change the plan freely; only the
  settled decisions, the level path, the Throat as the one full-height
  shaft and the no-traps tests are fixed.
- **More sky** (Jake, same day: "we might need multiple points where
  we can look to the sky"). About eight openings, each its own shape,
  smaller and rarer the deeper you are. The Floor and Metro keep only
  the Throat's distant light.
- **Fully voiced, with in-game cutscenes** (Jake, 2026-12-18: "Can we
  have everything fully voice acted? Can we have in-game cutscenes?
  ... Definitely a Fable plan. Definitely need to see it in the slice.
  Definitely need to iterate on it"). Every line in the game is voiced
  by Drama 3. Scenes and quests are in English (section 8, "Voices").
  Scenes play in the engine, in the
  real place, with the same characters; no video files. The Courier's
  lane (Fable) gives every face a rig that can act, writes
  `docs/v2/CUTSCENES.md`, then builds one 20 to 30 second two-person
  scene as the proof and loops on it. Three or four scenes ship in the
  first slice. The biggest risk is acting without motion capture.
- **Boards for Jake:** progress photos and videos on one page
  (`docs/board/progress.html`), with A/B/C picks wherever taste
  decides. Build on with the recommended option until he picks.
- **M0 base merged** (`84f30b2`): V2 boots on WebGPU and its WebGL2
  backend at both tiers; physics, hero, camera and hook picker pass 80
  tests; the test course is `pnpm v2`, then
  `http://localhost:47329/?course=1` (keyboard only so far). Still
  owed from M0: `docs/LOOK.md` (with the look kit) and the
  per-criterion table.
- **3D city plan merged** (`288c581`): 24 Districts, 192 streets, 76
  Links in `v2/src/city/`, drawings beside it, no-traps tests in every
  story state. The lead's check found two faults, being fixed before
  the generator builds on it: no street joined the four Roads
  Districts, and streets were at most 10 m tall, so the city would have
  felt like tunnels and not the approved canyons.
- **Touch, rescue, rides and streaming merged.** The test course plays
  by thumb. Phone link for builds of main, on Jake's own network only:
  the spike's address with `/v2/?course=1`. The lead rebuilds it with
  `vite build --config v2/vite.config.ts` into
  `~/.cache/nine-dragon-spike/v2`.
- **Combat and foes merged** (`cf027ce`, thumbs in `9a884e0`): thirteen
  foes, three weapons and the hook as a weapon. `/v2/?arena=1` plays by
  thumb from level 1; add `&bot=1` to watch. Played by scripted fingers
  in both shapes and on both backends, never by a person. Open: the
  camera squeezes in against walls; HUD names need English first.
- **First cutscene merged** (`bd64504`): "Don't go up there", 26 s, four
  voiced lines, eight shots, both screen shapes; live at
  `/hero/?scene=1` on the phone link. Staging and light hold up;
  bodies, hair and faces do not yet, so that lane loops on people
  before any new scene. It is a first pass (Jake): scene, background,
  animation and models all stay in the look loop, scored each round,
  and it moves into the real square once that is dressed.
- **Look rounds 7 to 10 merged** (`e3b5c03`): own scores 5.5 to 7 out of
  10 against a bar of 8. One city cell is dressed at
  `/v2/?city=1&dress=1`; next the whole view from the square, with the
  Courier in it.
- **Wall freeze fixed** (`2111fc2`): pressed against a wall in the air,
  the hero could hang there as if standing (41 of 482 falls).
- **Sound and mouth timing merged** (`0d0836d`): one audio graph, voice
  lines as data, and mouth tracks timed to the words for every voiced
  line. The Courier's sound-only measurer is the fallback for barks.
- **Look kit merged** (`9e9a8ac`): `v2/src/look/`, `docs/LOOK.md`, a
  proof corner of the arrival square in `v2/look/`, six rounds in. The
  mockup still wins on layered form, light contrast, carved detail and
  people. Phone link: the spike's address with `/look/?tier=phone`.
  Mist is asked on the progress page; thin is built meanwhile.
- **Courier and cutscene plan merged** (`8cffbee`): `v2/src/hero/`
  with an acting face rig, and `docs/v2/CUTSCENES.md`, accepted by the
  lead. Scene 3 (Ma and the plumb line) plays in Dragon Vein: she has
  come up from the Pump Cathedral to look at a fresh crack. Asked on
  the progress page: would Jake act lines to a camera. Until he says
  yes, faces are animated by hand and nothing is downloaded.
- **Dressing hand-over merged** (`179a433`): `v2/src/world/dress.ts`
  gives the look kit each cell's solids, sky openings, walls and slots.
- **Greybox merged** (`1ee0270`): the whole city at `/v2/?city=1`
  (`&at=<district id>`, `&story=`), built in a worker and streamed by
  cell. Walked by script on WebGPU and WebGL2 at phone size. No rides
  or solid story doors yet, and the no-traps test on real colliders is
  not written, so nothing is called climbable yet.
- Running: the no-traps test (Opus, city); the scene player (Opus,
  engine); levels 1 to 6 as a game: fights in the city, quests, saves
  and a small HUD (Opus, combat); the whole view from the square,
  dressed, with the Courier in it (Fable, look); better people for the
  first cutscene (Fable, Courier).

**Play it:** https://raynos.github.io/nine-dragon-clean-room/ is rebuilt
on every push to main that touches `v2/` (Jake's go, 2026-12-18: "early
and often"). So main must always play: a part that is not fit to show
stays off the start page (`v2/site/index.html`), not off main.

### First slice checklist (levels 1 to 6)

The slice is the priority (Jake, 2026-12-18); the first cutscene is one
piece of it. Jake likes the square's look ("a great start"), so it sets
the standard for the other five Districts. All six reach a 6 out of 10
before any one is pushed to 8.

| Piece                     | State                                  |
|---------------------------|----------------------------------------|
| Grey city, streaming      | on main                                |
| No traps in the six       | running; does not pass yet             |
| Moving, hook, glide, rides| on main                                |
| Fights, 13 foes, 3 elites | on main in the arena                   |
| Foes in the streets       | on main; not yet seen in the city page |
| Levels, saves, small HUD  | to build                               |
| 8 main quests             | outline and lines done; engine to build|
| 6 side quests             | outline done                           |
| Voices                    | main line in the build, lips baked     |
| Dragon Gate Square look   | 6.5 in the city; no people, no clutter |
| Station look              | 4.5; needs remassing and a train       |
| West Market look          | 4.5; no market on the ground           |
| Eighteen Steps look       | 5.5; ramps where stairs should be      |
| Taiping Ward look         | 5; needs remassing                     |
| Dragon Vein look          | 4.5; no pipes, needs remassing         |
| Courier in the game       | in the dressed city                    |
| Foes' and people's bodies | to build                               |
| Cutscenes                 | 1 of 4, first pass                     |
| Sound in the city         | on main; nobody has listened yet       |
| Real iPhone reading       | owed                                   |

## 1. The goal and the bar

Rebuild Nine Dragon City as one continuous, hyper-vertical Mass that
a hero plays alone from level 1 to the final boss, on a phone, at a
AAA realistic look.

**The bar:** a fresh blind review on the same 56 criteria as
`project/archive/v1/REVIEW-R1.md` (two reviewers and a merger) scores **8 or more
in every category**, played on the iPhone 17 Pro from level 1 to the
final boss. No sibling room has reached it. Sky Reach's V2 plan shows
why the leaders stayed near seven: set pieces, bosses and hubs earned
8, while framing, clean traversal and physics never passed 6. Those
three are this plan's spine, not its polish.

| Cat | Name                 | R1   | Weakest in R1            |
|-----|----------------------|------|--------------------------|
| G   | Graphics             | 6.50 | G4 composition 5         |
| W   | Zone and content     | 6.92 | W10 clean traversal 4    |
| M   | Good and fun MMO     | 6.25 | M1 alive 5, M7 combat 5  |
| A   | Animation and detail | 6.00 | A6, A7 NPCs 5            |
| U   | UI and HUD           | 5.70 | U3 minimal 4, U10 shop 4 |
| P   | Polish               | 5.50 | P4 physics 4             |

What a player must be able to do for each category to earn an 8:

- **G:** tell their height from any one frame; see wet neon, rain,
  cast shadows and real materials up close; find the Spire up any
  Well; never see the camera in a wall; get a wow from frame one.
- **W:** go from the roads to the Undercity and up to the Spire's tip
  with no dead end, snag or one-way fall; find something worth the
  detour in every District; film five set pieces; trust the waypoint.
- **M:** fight two foes at a time, never eight; see every wind-up;
  feel six weapons differ; use height in a fight; see a lived-in city
  (routines, happenings seen from afar); spend money that matters.
- **A:** see hero, foes and townsfolk move like a shipped game:
  planted feet, readable attacks, faces that hold up in dialogue.
- **U:** play portrait and landscape clear of safe areas; see a HUD
  that rests; plan a route two strata away from the map alone; shop
  without fighting the screen; see each hint once.
- **P:** orbit anywhere and find no placeholder or floating prop;
  never snag; resume after backgrounding; hold a locked 30 fps on
  the phone and 60 on desktop.

## 2. Decisions

Locked; do not reopen. Sources: `ZONE-DESCRIPTION.md` (truth),
`GLOSSARY.md` (terms), `docs/adr/0001-one-mass-not-nine-slabs.md`,
`docs/adr/0002-realistic-look-not-ink.md`, `docs/board/index.html`.

- **Name:** Nine Dragon City (九龍城).
- **Shape:** one Mass in a 500 m cube; ground is local; strata of
  character; 20+ small Districts; Wells and canyons the only gaps; sky
  only in the Heights; a dry Undercity; one lit Spire seen from
  the Throat and from the roads up. The Dragon's Throat is narrow, off-centre, full height.
- **First-cut strata:** 0–40 Undercity; 40–110 metro, pumps,
  foundries, black markets; 110–180 old streets and temples; 180–250
  walled-city maze; 250–320 roads in and the monorail (heroes start);
  320–400 roof villages; 400–500 Heights and Spire. Four roads enter
  at 250 m, mid-side.
- **No traps, ever:** every stratum joins the ones above and below
  both ways; every landing has a way back up; no climb over one or
  two grapple lengths; updrafts let the glide rise; anything visible
  is reachable. It becomes an automated test (section 4).
- **Levels:** 1–3 at the roads; 4–12 down to the Undercity; 13–18 up
  to the Heights; 20 endgame. Foe families per height plus roamers
  (triads in visor rigs, cyborg jiangshi).
- **Dungeons:** the old fort, the restaurant over a canyon, the Spire.
- **Weapons:** three melee (third person), three ranged (first
  person); grapple fights, drop strikes, cut-loose objects.
- **Look:** AAA realistic at the Cyberpunk 2077 bar; sunlit
  from 240 m up, dark only in the undercity (2026-12-18); rain, Chinese signs,
  cinnabar and gold.
- **Content:** all old quests, story, boss and places are open.
- **Strategy:** a new tree on `main`; `WebGPURenderer`, node and TSL
  materials, WebGL2 fallback, after the spike. First AAA slice: the
  arrival square, inside a whole-cube greybox built in parallel.
- **Answered 2026-12-18:**
  - Story: one line runs down, then up. From the roads to the old fort
    in the Undercity, then up to the Heights. The final boss is fought
    at the Spire's tip.
  - Undercity: 0–110 m, two strata (the dry floor and fort at 0–40,
    metro, pumps, foundries and black markets at 40–110).
  - Levels follow height, edges marked; the climb back up from the
    Undercity is a fresh route, not a replay of 4–12 ground.
  - Level 19 comes from Heights side quests, before the Spire.
  - Getting around: a line of express lifts whose stations open only
    once reached on foot, plus the monorail. Neither is fast travel:
    both are rides that take real time, never a teleport.
  - Hero: the Courier, same silhouette, rebuilt realistically.
  - "Grab this" is a cold white-jade glow, never cinnabar, gold or a
    sign colour; tested on the square in M1.
  - The twelve mockups on the board are approved as look targets
    (form, density, material, composition; never light values).
  - Phone leads, as planned: the phone sets every budget and is where
    the review plays; desktop is the bigger window on the same build.
  - Frame rate: 60 fps on desktop, a locked 30 fps on the phone tier,
    both in the worst view.
  - Assets are code-only procedural (geometry, materials and shaders
    generated in three.js/TSL), with a little Blender-by-script where
    code alone is clumsy. No CC0 or bought assets unless one is truly
    a no-brainer. Jake's reasoning: across the other eight rooms,
    code-only procedural maxed out best, and agents (Fable above all)
    are strong at raw GPU code.
  - Grapple: a Sekiro-style hook, about 15 m, point to point onto
    marked anchors; the anchors come from the kit.
  - People: one parametric human body generated in code (shape,
    clothes and faces varied by seed), rigged and animated by code
    (IK, procedural gait, keyed attacks). Blender-by-script only bakes
    what code does badly.
  - Signs: a subset of a free CJK font (Noto Serif/Sans CJK, SIL Open
    Font Licence) is the allowed exception; signs are drawn from it in
    code with real words.
  - Sound: Web Audio synthesis from code for anything continuous
    (rain, hum, wind, UI, steps), plus music and the effects that are
    hard to synthesise (metal, shots, machines, crowds), generated
    with Jake's local models.
  - Phone readings: Jake reads the real iPhone every slice or night.
    The lead stages a link and a short checklist each time.
  - Routes: the Dragon's Throat is the way down. The way up zigzags
    through several smaller wells and alleys, with no second big cut.
  - The Throat starts closed by nets. The main quest cuts them at
    level 7, after the opera at Pear Garden (about 215 m). The landing
    is hostile (level 10 to 12 foes), so it is a chase: run, grapple
    and climb out. The no-traps rule still holds there.
  - No stealth: no sight cones, crouch or takedowns. Foes give chase,
    and lose you when you out-climb or outrun them.
  - Diving does not open the bottom lift station; stations open only
    when reached on foot.
  - Climbing from the roads into level 16+ ground is allowed, with
    warnings (nameplates, a red map edge, chalk marks at the stairs)
    and no invisible walls.
  - First slice: the arrival square, then the first five Districts on
    the way down, to full quality. All 24 exist in the greybox.
  - Second slice: the fall. The opera at Pear Garden, the dive, the
    chase at Throat's Foot and the tunnel out to Temple Street.
  - Story: "What the Fort Holds", pitch 3 in
    `project/archive/v2/STORY-PITCHES.md`. The city is too heavy; Chief Engineer
    Ma will crush its bottom to save the rest. The fort is holding the
    city up, and the Abbey of Wires is its last repair crew. The final
    boss is Ma, round a gold pendulum at the Spire's tip.
  - The hook picks the best anchor along the hero's heading and marks
    it white-jade; one tap fires. Turning the camera changes the pick.
    The same on phone and desktop.
  - Building started with M0 and the greybox. The phone reading
    passed the same day, so the look work runs too.
- **Staffing:** Opus 5.5 lead. **All graphics are Fable's**, by up to
  two Fable subagents: materials, light, shaders, characters, effects,
  signs and the HUD's design. Opus does everything else, by up to
  three subagents: engine, backend, generator, AI, quests, saves,
  tests and glue. One Codex CLI worker for targets, blind play and
  critic rounds (bible §11.10). (Jake, 2026-12-18: "all graphics
  fable, and then opus for backend, engine, glue, game logic".)

## 3. Movement metrics to lock in week 1

Every kit piece, gap and test reads one metrics file,
`v2/src/metrics.ts`. Where it and this table differ, the file wins.
"V1" is what `src/actors/player.ts` and `src/core/rides.ts` use now.
"Start" is the research's starting point; play on a test course in
M1 sets the final number.

| Metric              | V1         | Start            | Source        |
|---------------------|------------|------------------|---------------|
| Grapple fire range  | 42 m       | 15 m             | sekiro        |
| Grapple find range  | none       | 25 m (grey ring) | sekiro        |
| Grapple min range   | none       | 3 m              | sekiro        |
| Biggest single climb| 54 m slab  | 2 grapple lengths| brief, sekiro |
| Zip speed           | 14 m/s     | keep, test       | (inference)   |
| Run / sprint        | 6.3 / 9.6  | keep, test       | V1            |
| Jump apex, 1 / 2    | about 2.1 m| 2.1 / 4.0 m      | measured      |
| Ledge, 1 / 2 jumps  | unset      | 2.65 / 4.5 m     | measured      |
| Gap, run / sprint   | unset      | 5.9 / 8.7 m      | measured      |
| Gap, sprint, 2 jumps| unset      | 15.1 m           | measured      |
| Updraft radius      | unset      | 5 m or more      | measured, bot |
| Glide speed / sink  | 11.5 / 2.6 | keep, test       | V1            |
| Updraft lift        | per vent   | above sink rate  | dying-light-2 |
| Freefall cap        | 58 m/s     | 30–32 m/s        | spider-man    |
| Top speed, any move | 58 m/s     | 32 m/s           | spider-man    |
| Streaming cell      | per slab   | 64 m cube        | spider-man    |
| Well, canyon width  | 17–40 m    | 18–40 m          | lead          |
| Links per cluster   | unset      | 3 or more        | mirrors-edge  |
| Storey height       | unset      | about 3.5 m      | README synth  |
| Places to see sky   | per slab   | about 8, fewer   | Jake          |
|                     |            | and smaller down |               |

Notes:

- **Grapple.** 15 m is a start. V1's 42 m line let players skip the
  city (inference). Marker grey at find range, green at fire range,
  auto-picked (sekiro); anchors come from the kit, scored, then one
  raycast (spider-man).
- **Speed and streaming are one decision.** Spider-Man capped swing
  speed at about 30 m/s so 128 m tiles could load in 0.8–1.33 s. A
  500 m Throat dive at 32 m/s takes about 16 s, at 58 m/s about 9 s.
  The cap must be what the cells can load on the phone; the dive's
  feel comes from camera, wind and passing detail (inference).
- **Wells start at 18 m, not 15.** A sprinting double jump clears
  15.1 m on the test course, so a 15 m Well could be jumped.
- **Measured gaps are limits** with perfect timing. The generator
  builds jumps the player must make with a margin under them.
- **Passages need 1.8 m of headroom** or more.
- **Two grammars** (dying-light-2): gaps you jump where rooftop runs
  belong; gaps too wide to jump, with launch points above, where the
  glide and grapple belong. Keep them apart in the kit.
- **Camera.** Lock alley width with the camera boom (bible §9.5b);
  R1's camera sat in walls in narrow lanes (G4 5, M9 6).

## 4. The world build method

### Generator plus hand pass

- A seeded generator builds the Mass from the metrics: stepped blocks
  with local grounds, carved Wells and canyons, streets that climb
  between strata (dying-light-2, hitman-3-chongqing).
- The same run emits collision, walkable surfaces, the link graph,
  District volumes and the cell index (spider-man lesson 1).
- A hand pass on top places Districts, set pieces, shortcuts and
  reveal balconies as override data. A generator rerun never erases
  hand work (inference).
- Each District has one vertical machine (a pump, a lift, a stair
  spiral) and a shortcut home to the arrival square, the mid-height
  hub (dark-souls).

### Kit built to metrics

- One ruler kit per stratum; every piece snaps to the metrics. Signs,
  masts and balconies carry their grapple anchors. The clutter is the
  traversal (gravity-rush-2, stray).
- One reserved accent marks "grab this" and is used nowhere else
  (stray, ghostrunner, mirrors-edge-catalyst). Its colour is open
  (section 8).
- One trim-sheet atlas (the-ascent); interior-mapped windows
  (spider-man); no smooth 100 m walls (mirrors-edge-catalyst).

### Streaming in 3D cells

- 64 m cubes, eight a side, loaded ahead along the velocity; the
  whole Mass stays resident as a low-detail shell (spider-man,
  cloudpunk). Borders at chokepoints where possible (ghostrunner);
  haze at stratum seams hides them (gravity-rush-2).
- Resident counts and load times come from the spike and a phone
  reading, not from this plan.

### The reachability test ("no traps")

Runs headless under vitest on the generator's output with Rapier
colliders; no renderer. It fails the build and prints coordinates and
a side-view plot of each failure.

- **Samples:**
  1. Every walkable surface, as patches from the generator, plus a
     2 m point grid on each patch.
  2. Every landing: fall, dive and glide simulated with the real
     controller from every edge and Well rim in eight directions,
     plus every grapple and updraft exit point.
  3. Every surface that looks walkable from route cameras (a flat top
     over 4 m² seen from sampled street points). "Anything visible is
     reachable."
- **Edges:** walk (step and slope limits), jump (gap metric), grapple
  (anchor within fire range, line clear), stairs, ladders, lifts,
  updraft (glide rises), drop (one way down). Monorail and lifts
  are excluded.
- **Pass when all hold:**
  1. Every patch reaches every other patch (one strongly connected
     graph).
  2. Each pair of neighbouring strata has at least three up routes
     and three down routes at different places (mirrors-edge).
  3. Every landing reaches a way up (stairs, lift, ladder, anchor,
     updraft) within a set path length (start: 60 m, inference) or in
     line of sight.
  4. No climb on any up route needs more than two grapple lengths.
  5. Every sampled walkable-looking surface is a node of the graph.
  6. Every waypoint route the quest system can draw lies on graph
     edges (R1's top fault).
- A real-input bot then walks random pairs and quest legs, to prove
  the controller matches the graph.

### Landmarks and sightlines

- The Spire's tip is visible from the Throat, the roads, Carp Canyon
  and the Wells above them. Test: sample those floors and ray-cast to
  the tip; pass at 90% or more (start value, inference). Small roofed
  Wells are exempt; each has its own landmark instead.
- Every rest ledge, lift exit and monorail stop frames the next
  landmark upward (ghostrunner lesson 3).
- One or two silhouettes per stratum seen across Wells: the fort's
  roof, the monorail tower, a lit shaft (mirrors-edge lesson 7,
  cyberpunk-2077 lesson 4). The Throat is a route, never the only
  landmark.
- Four to six reveal balconies (the-ascent); density where the eye
  goes (gravity-rush-2).

### Light by depth

- **Changed by Jake, 2026-12-18:** daytime, open and sunlit from 240 m
  up, more so with height; lived-in shade with falling daylight at 150
  to 240 m; only the undercity is dark. The table is in
  docs/v2/CITY-DESIGN.md, "Light by height". No cloud lid over 240 m.
- Darker and mistier going down; lit windows thicken going up
  (cloudpunk). Neon and fire are the Undercity's only light.
- One atmosphere function keyed by height for fog, sky and far blocks
  (law 8). A sky-visibility bake is the "underground" switch (§2.6);
  fixed lamps bake into pool maps (§2.8); exposure by meter below the
  lid (§10.4); only marked emitters bloom (law 9, §10.5).
- Light values come from real references (bible §11.2 step 3), never
  from the mockups (law 3, §11.9). Mockups steer form, density,
  material and composition only.

## 5. Milestones in build order

Each closes with a board to Jake (a claude.ai artifact), a `NEXT.md`
refresh and the phone readings owed. Lanes: **L** lead (Opus 5.5),
**F** Fable look lane, **O** Opus subagent, **C** Codex worker.

| M  | What                                   | Lanes         |
|----|----------------------------------------|---------------|
| 0  | Inputs: four reports, metrics draft    | L, O x2       |
| 1  | Greybox, no-traps test, arrival square | L, O x2, F, C |
| 2  | Strata and Districts across the Mass   | L, O, F x2, C |
| 3  | Combat and foe families                | L, O x2, F, C |
| 4  | Traversal set pieces                   | L, O, F, C    |
| 5  | Three dungeons                         | L, O, F x2, C |
| 6  | Story, main quest, side content        | L, O x2, C    |
| 7  | HUD and UI, three layouts              | L, O, F, C    |
| 8  | Audio                                  | L, O          |
| 9  | Polish and phone                       | all           |
| 10 | Blind review and fix                   | C, fresh O    |

**M0. Inputs.** The four reports are in; their verdicts are in "Where
it stands". The tree is `v2/`, with its own Vite config on port
47329. Left: boot it, write the metrics file, the headless physics
base and the per-criterion table. Declare the
realistic look atop a new `docs/LOOK.md` (bible §11.2 steps 2 and 3).
Done when: the V2 tree boots a lit frame on desktop and at
`?tier=phone` and reports its tier; `pnpm test` runs V2 tests. The
phone reading on the spike page is in (60 fps on WebGPU).

**M1. Greybox, no-traps test, arrival square (week 1).** Lane A (O x2):
lock the metrics on a test course; generate the whole cube in grey;
make the reachability test pass; prototype cell streaming with a
dive at the cap. Lane B (F, then the lead merges): the arrival square
to AAA inside the greybox, with the hero and townsfolk. C paints
registered targets from greybox frames (§11.9). Done when: the
reachability test passes on the whole cube; timed greybox races
(roads to Undercity floor, Undercity to Spire tip) are logged as in
mirrors-edge-catalyst; the square passes the critic (§11.5: two rounds
running, no severity 3, at most two severity 2) on both tiers; worst
view inside §1.2's ceilings. Owed: Jake's phone fps on the square,
portrait and landscape, and his read of the greybox races.

**M2. Strata and Districts.** Place the District list (section 8) and
give each stratum its kit, light and life. The first five
Districts on the way down reach the M1 bar first; the rest follow.
Streaming covers the whole Mass. Done when: reachability passes; a blind critic sorts seven
unlabelled frames into height order; a Throat dive from the Heights
to the Undercity shows no frame over 50 ms; every District has its
shortcut home. Owed: worst-view phone fps.

**M3. Combat and foes.** Six weapons, the camera rule (melee third
person, ranged first person, smooth switch), grapple yank, drop
strikes, cut-loose loads, foes that snipe and drop from above, foe
families per band, the roamers, elites and rares. Done when:
per-second samples show at most two attackers of every kind; 15
minutes bring no untold hit; the camera is inside a solid in under
0.5% of sampled frames; foes never leave the nav graph in a ten-minute
soak; the critic plays first-person aim by touch in portrait. Owed:
Jake's thumb-aim reading.

**M4. Traversal set pieces.** The Throat dive and umbrella catch, the
monorail ride and roof fight, lifts, cable cars, updraft chains.
Five or more set pieces. Done when: each set piece is a
ten-second portrait clip in `docs/media/`; every set piece's landing
passes the reachability test; no set piece needs a lift or the
monorail to leave. Owed: Jake watches the clips.

**M5. Dungeons.** The fort, the restaurant, the Spire. Done when: a
real-input bot clears each from a fresh entry; a death resets the
boss's health and phase together and respawns on solid ground (R1's
Crown fault, as a test); the critic passes each interior. Owed: one
dungeon by Jake on the phone.

**M6. Story and quests.** Main quest from Jake's answer (section 8),
side quests at every height, happenings, the bounty wall, named
people with routines. Done when: a fresh-save bot finishes the main
quest by real input with no teleports, grants or quest writes; every
waypoint leg passes the reachability check; logged pace has a new
sight or sound every 20–40 s (sky-reach checks). Owed: Jake's first
15 minutes.

**M7. HUD and UI.** Portrait and landscape touch HUDs, the desktop HUD,
a map that shows strata and drops, minimap, title, loading, shop,
dialogue, a quiet HUD (§10.14). Done when: 30 quiet seconds show no HP
bar; nothing under safe areas at 402x874 and 874x402; a route two
strata away is planned from the map alone (`project/archive/v1/BORROW-R1.md`);
messages never stack. Owed: Jake's landscape read against Genshin.

**M8. Audio.** A bed per stratum, rain by depth, weapons, music.
Starts beside M3. Done when: a coverage test finds a sound for every
event. Owed: Jake listens (V1's audio was never heard).

**M9. Polish and phone.** Orbit sweeps, snag bot on every route,
backgrounding, memory, cold boot. Done when: no severity 2 or 3 open;
a locked 30 fps in the worst view on the phone, 60 on desktop. Owed:
Jake signs (§11.1).

**M10. Review.** A fresh blind review on the 56 criteria. Fix the
lowest; review again. Stop when every category is 8, or when three
rounds fail to move a category; then the category and the reason go
to `NEXT.md` and Jake decides.

## 6. Checks that travel with every slice

- **Budget:** draws and triangles per pass, worst view, both tiers,
  every look commit, inside §1.2's ceilings. A lane never raises the
  phone ceiling above the last iPhone reading. V2's ceilings come from
  the spike.
- **Phone tier shots (law 10):** `?tier=phone` read before the world
  builds, the frame reports it; 402x874, 874x402 and 1440x900.
- **No traps:** the reachability test runs on every commit that
  touches the generator, the kit or the hand pass.
- **Blind critic (§11.5):** a fresh agent each round, never the
  builder or the painter; Codex is cheap. Targets per §11.9.
- **Play samples:** camera-in-solid and hero visibility every 0.25 s;
  attackers per second; waypoint bot to eight targets with zero falls;
  snag bot. These carry R1's failure classes: waypoints, camera in
  solids, snags, attack crowding, messages.
- **Proof before done:** a shot in `docs/media/`, a test, or a bot run
  (pine-hollow rule). A claim with none of the three is not done.
- **Hand-over (§11.1):** `NEXT.md` lists phone readings owed, open
  fault ids and "Bible: what was wrong or missing".

## 7. Risks

- **Realism on a phone in a browser.** Wet neon, rain and dense
  streets may not hold 30 fps in Safari. First mitigation: the spike
  answers before shading work, and the square gets a phone reading at
  the end of M1, not M9. Then bake lamps (§2.8) and cut draws (law 6).
- **Streaming a 500 m dense cube.** A dive or glide outruns the cells
  and hitches. First mitigation: prototype streaming in the greybox
  in week 1 with a dive at the speed cap, and log hitches before any
  art loads into the cells.
- **Scope of 20+ Districts.** More than any room has built. First
  mitigation: the generator does the mass, the hand pass the places;
  the square and five Districts reach the bar before widening.
- **Level bands side by side.** The level 1–3 start (250–320) sits
  directly under level 13–15 ground (320–400) in the first cut.
  Mossgate dropped a level-3 player into level 18 and lost polish for
  it (sky-reach). First mitigation: con colours and a warning at every
  band edge from M3; see section 8.
- **Characters made in code.** Animation scored 6.0, NPCs 5 (bible
  §7.11 calls bodies unproven). First mitigation: the hero and
  townsfolk are in the M1 square, so the risk shows in week 1.
- **Many agents, one checkout.** Lanes use own worktrees and ports;
  the lead merges by pathspec.

## 8. Open decisions for Jake

Answers so far are in section 2, "Answered 2026-12-18". Still open:

1. **Districts and foe families.** `docs/v2/DISTRICTS.md` drafts 24
   Districts, seven foe families and two roamers. Its last section
   holds the questions left for Jake.
2. **Voices.** Two local models are installed: VoxCPM2 (Apache-2.0)
   invents a voice, Fish Audio Drama 3 acts with it. Drama 3's licence
   allows commercial use under USD 500,000 a year of revenue and asks
   for the line "Built with Fish Audio" in the credits. Jake listened
   on 2026-12-18 and picked Drama 3 over VoxCPM2 for every spoken
   line; VoxCPM2 only invents the voice it copies. Jake hears no
   difference between takes, so ship two or three takes per line as
   variations and do not ask again. Casting is the lead's too (Jake:
   "figure it out yourself"). A Chinese speaker Jake
   knows listened the same day: the Mandarin is good, the Cantonese is
   not accurate.
   **Languages** (Jake, 2026-12-18, replacing his earlier "mix and
   match": "all in game cutscenes should be in english, main quest &
   side quests english too, all the chinese is just flavor text and
   combat for fun lol").
   - *English:* every cutscene, main quest and side quest line. It is
     voiced, with English subtitles.
   - *Chinese, for flavour:* hawkers, crowd talk, station
     announcements, fight shouts, signs. A character with a quest
     speaks English to you and may still shout in Chinese in a fight.
   - **All spoken Chinese is Mandarin. No Cantonese** (Jake, 2026-12-18,
     on that listener's advice). Signs stay in Traditional characters.
   - Flavour lines get a small translated subtitle only when the
     speaker is near or it matters. Nothing the player must know is
     only in Chinese.
3. **Mockups still to paint** (the Heights by day, the Undercity and
   fort, the restaurant, the monorail tower, the Spire): paint each
   before its stratum's slice, from greybox frames.

## 9. Bible: what was wrong or missing

- §11.3 has a Fable lead build or merge every look change; V2 has an
  Opus lead with Fable look lanes. Fable builds; the lead merges.
- The bible and [the V1 remaster proposal](../v1/REMASTER.md) assume the ink look; ADR 0002
  retires the ink advice. Read each entry against realism first.
- §11.8 puts the plan in `docs/REMASTER-PLAN.md`; V2's plan is this
  file.
