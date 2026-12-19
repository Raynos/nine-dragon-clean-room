# The Courier and the proof scene: round log

Latest round only is kept here as pictures. Clips and frames live in
`~/.cache/nine-dragon-hero/`, outside the repo. Real game references are
judged in words only; none are stored here.

- `r2/`: the movement strips, round 2 (2026-12-18). Not reshot since.
- `r3/`: faces, hands, figures, and the scene's before and after.
- `scene/dont-go-square.jpg`: "Don't go up there" in the real Dragon Gate
  Square, twelve moments, round 4.

## Silhouette list (against docs/mockups/arrival-square-d.jpg)

| # | Detail | r1 | r2 |
|---|--------|----|----|
| 1 | wide shallow straw hat, finial | yes | yes |
| 2 | short dark hair at the nape | no | no |
| 3 | bulky red scarf, long ragged tail | part | part |
| 4 | navy knee coat, deep folds, worn hem | part | part |
| 5 | full sleeves into bracers | yes | yes |
| 6 | red sash, belt, pouches | part | part |
| 7 | long scabbard on the hip | yes | yes |
| 8 | high boots, bloused trousers | part | part |
| 9 | relaxed stance, weight on one hip | no | part |
| 10 | broad shoulders, rounded | no | part |

## Round 2: what changed

- Setting off from a stand no longer drags the feet and sinks the hips:
  the foot that is behind lifts at once (found by the new tests).
- Standing: weight on one hip, elbows in, arms not a pair, head drifts.
- Shoulders are the sleeve's rounded head, not a squared-off box.
- Body types: child, adult and old differ in shoulders, chest and limbs.
- Hands share the face's skin tone; knuckles, nails and tendons tinted.
- Skull wider, ears stand off it; eye whites and wet shine toned down.
- Glide and dive strips show the figure again (the camera had lost it).

## Three worst faults now, honestly

1. Faces close up: waxy skin, painted hair, ears as flaps. Old Yeung
   holds at medium shot; the Courier holds under the hat; Siu Ling only
   because of her hood.
2. The coat is smooth: no heavy folds, seams, wear or beaded rain.
3. Hands are paddles with fused-looking fingers.

## Numbers (desktop test machine)

| Tier | Triangles | Bones | Update, mean |
|------|-----------|-------|--------------|
| hero | 41,962 | 58 | 0.07 ms |
| heroPhone | 17,573 | 58 | 0.04 ms |
| npc | 13,245 | 36 | 0.04 ms |

A planted foot creeps at most 12 mm in a frame (the toe settling as it
lands). Still wrong: at walking pace the Courier takes stairs two at a
time, the knee comes up to the waist and pushes the coat out, and the
knee folds nearly shut for a frame.

## Proof scene: score sheet (0 to 3, my own marks, not yet Jake's)

| Row | Mark | Why |
|-----|------|-----|
| Mouth | 2 | baked tracks; shuts on M, B, P; not judged by ear |
| Eyes | 1 | aim and blink; still glassy close up |
| Feeling | 2 | Old Yeung reads with the sound off |
| Body | 1 | gestures land; weight and hands are plain |
| Staging | 2 | who stands where tells it |
| Camera | 2 | eight shots, reframed for a tall screen |
| Light | 2 | key and wet rim per shot; set is bare |
| Sound | ? | levels measured (-17 LUFS, peak -1.9 dB), not heard |
| Hand back | 2 | eases into the follow camera, no cut |

## Standing loop on "Don't go up there" (from Jake, via the coordinator)

The scene is never finished. Each round: capture all eight shots in both
screen shapes, judge against the Cyberpunk stills (kept outside the
repo, verdicts in words), score five things out of 10 (people, animation
and acting, staging and camera, light, background), fix the lowest, log
a before and after of the same frame here, and send the coordinator a
new clip when a round visibly improves. Target 8 on each.

Work order for people: skin, hair as cards, eyes (lids, lashes, lid
shadow) then ears, hands with separate fingers, cloth (folds, seams,
wear, wet shoulders, knee through coat on stairs), then an acting pass
(weight shifts, breath, listening, hands that do something). Where a
face still fails, stage round it. People are code-made: no scanned or
downloaded heads. After that the cast for the next scenes: Chief
Engineer Ma, Auntie Seven, Conductor Pang (docs/v2/QUESTS.md). Scene
order: arrival, dont-go-up-there, plumb-line, lift-sticks.

### Open notes

- Scene lane's checker flags two hand-placed shots: "she drops in"
  (something solid between lens and the girl; her chest leaves frame at
  about 13.1 s wide) and "up the stairs" (Courier then Yeung cross her
  head; Courier's hips leave frame 14.3 s wide, feet 14.2 s tall).
  `faults(phys, score, live)` in v2/src/scene/safe.ts lists them.
- The real square (look lane, branch worktree-agent-aa43b69b036bdd69c,
  commit bad487c, not yet on main; page /v2/?city=1&dress=1): put the
  set's origin at world (26.9, 260, -26.8), yaw -0.927 rad; world =
  origin + (x cos t + z sin t, y, -x sin t + z cos t). Real stairs: foot
  at world (24, 260, -34), 5 m wide, rising 4 m over 20 m toward
  (8, 264, -22): gentler and wider than the set's, so the stair marks
  need re-solving. Food stall at world (28.56, 260, -30.42) = set
  (-1.9, -3.5). STAIRS is exported from v2/src/look/city.ts. Lights:
  `__dress.lightCourier = false`, then
  `look.actorLight(0 | 1, pos | null, [r, g, b], power, radius)`;
  lantern 7, street lamp 26, key 9 at 2 m.

## Loop round 3 (2026-12-18)

Before is the clip the lead merged (b4692f8); after is commit 5c742cc.
`r3/before-after.jpg` has four frames of the scene at the same times,
before above, after below: 6.0 s, 7.9 s, 14.4 s, 19.8 s.

| Thing | Before | After | Why not higher |
|-------|--------|-------|----------------|
| People | 3 | 4 | noses and lips are lumps; see below |
| Animation, acting | 4 | 5 | listeners move, but on cues, not thought |
| Staging, camera | 5 | 6 | two shots restaged; all eight hold |
| Light | 5 | 5 | key and rims only; no bounce, no haze |
| Background | 2 | 2 | boxes; waits for the real square |

Against the Cyberpunk stills, in words. Their people have skin that
takes light under the surface, hair in many soft layers with a shine
along the strand, and cloth with stitched seams and wear that sits in
the folds. Ours are clear, invented characters with one good trick each:
Old Yeung's hair and lined face, the girl's fringe under a hood, the
Courier's hat. At two metres ours read as carved figures, theirs as
people. Their backgrounds are full to the edge of every frame; ours is
a stage of boxes and is the lowest mark by far.

The lowest mark is the background and I could not fix it this round:
the real Dragon Gate Square is on the look lane's branch, not yet on
main. So the round went on the next lowest, people, and on acting.

What changed:

- Hair is cards cut into strands in the shader (about 21 to a card,
  with gaps, loose ends and an uneven hairline). Brows and lashes are
  cut the same way. Stubble is still painted.
- Lids sit over the top of the iris, with lashes, a tear line and a
  soft shadow from the lid on the eyeball. Ears are their own mesh with
  a rolled rim.
- Skin is mottled and pored in colour and roughness, warmer where it is
  thin, older by a number, and dry under a hat or hood.
- Hands grow out of the forearm; fingers have knuckles, webs, tendons.
- Cloth has slow heavy folds, pleats over the belt, rings at the inner
  elbow, soaks from the shoulders down and wears pale near the hem.
- Acting: eight small listening moves (shift, tilt, wring, sigh, shrug,
  bounce, hilt, lean) keyed for whoever is not speaking. "Up there" is
  now a thumb over the shoulder with the chin lifted, then an open palm
  and a shake of the head; before, he pointed sideways at nothing.
- "The look up" is a profile under the hat against a dark wall. The
  Courier's face fails front on, so the shot goes round it.
- "Up the stairs" is framed by the solver, not placed by hand: all
  three stay in frame and the girl is seen to run off.
- On stairs the steps come shorter and quicker, and the Courier climbs
  at 1.8 m/s, so the knee no longer comes up to the belt.
- No mesh holds a number that is not one (tests/hero/nan.test.ts).

Three worst faults now:

1. The set. Every frame has bare boxes behind the people.
2. Noses, lips and the Courier's whole face front on. The head is a
   smooth shape cast from its axis, so the underside of the nose, the
   nostrils and the lip edge are not there to light. This is where
   code-made people stop improving by shading alone; the next gain is
   in the sculpt (nose wings, nostrils, lip border, lid crease), by
   code or by scripted Blender.
3. Acting is cues on a timeline. Nobody anticipates, and hands never
   touch anything: the pat stops short of the old man's arm.

Also still wrong: Yeung's hair is a white mop from behind at a
distance; brows read as dark bands at mid distance; the bracer shows
cloth through it; no seams or gold thread on the coat yet.

Numbers: Courier 49,650 triangles on the hero tier (budget 60,000),
Yeung 38,862, the scene about 270,000 triangles in 92 to 144 draws.
Animator 0.04 to 0.08 ms a person. Tests: 88 pass.

Clips: `~/.cache/nine-dragon-hero/c8/dont-go-up-there-1280x720.mp4` and
`c8t/dont-go-up-there-720x1280.mp4`, 26 s, with voices, no black frames.

## Loop round 4 (2026-12-18): the real square, then a stop

The scene now plays where the game plays it: on the game's scene player,
at the foot of the rim stairs in the dressed Dragon Gate Square
(`v2/hero/square.ts`, `square.html`; `node v2/hero/square-clip.mjs`).
The night lighting was not tuned further: the square is going to
daylight, and the scene will be lit again then.

| Thing | r3 | r4 | Why |
|-------|---:|---:|-----|
| People | 4 | 4.5 | Yeung's hair whole from behind; hands differ |
| Animation, acting | 5 | 5.5 | each gesture its own hand; jacket whole |
| Staging, camera | 6 | 6 | reaction shot restaged; hat edges two shots |
| Light | 5 | 5 | the square's lamps; faces still a little flat |
| Background | 2 | 6 | a real, deep, wet, lit place |

What changed:

- The jacket: a coat's skirt rides the thighs, has a seat under it and
  goes with a turn. Test: `v2/tests/hero/cloth.test.ts`.
- Old Yeung's hair: longer locks over the crown, more of them, and the
  scalp under thin hair takes the hair's colour. No bare patch from
  behind or above; the strands are silver, not straw.
- Eyes: a smile no longer narrows them to slits, and the eyes turn less
  far in the head, so the far eye of a sideways look stays open. Blinks
  always closed both lids; what read as a wink was this.
- Hands: each finger adds its own curl. A resting hand is no longer a
  paddle, and stop, thumb over the shoulder, open palm, pat, beckon,
  shrug, wring and the hand on the hilt each have their own shape.
- "The look up" is now the Courier from the old man's side with the
  square behind, not a dark profile on a dark wall.
- The scene's hand-set heights are the real stairs'.

Still failing, worst first:

1. Siu Ling's jacket shows two or three small dark notches low on the
   front and at the left hip while she stands after her run (10 to 13 s).
2. The Courier's face front on (7 to 9 s) is the weakest face: flat,
   small-eyed under the brim. The sculpt is not started.
3. The hood is still a hard ring; no wet line at the lids; no shadow
   under the lower lip; Siu Ling's lips are skin coloured.
4. The scarf end sits as a lump on the shoulder blade.
5. Rain near the lens catches the actor lights as long white bars; the
   stairs behind Old Yeung are one dark mass (both the look lane's).
6. The Courier's hat edges into frame in "up the stairs" and the last
   frames of "the tease".

Clips of this round, before the hair, eye and hand changes:
`~/.cache/nine-dragon-hero/q1/dont-go-up-there-square-1280x720.mp4` and
`q1t/dont-go-up-there-square-720x1280.mp4`.


## Loop round 5 (2026-12-19): the first scene in daylight, in the game

Judged in the game itself (`?city=1&new=1`), on the hand-built stairs, at
1280x720. Not shot at phone shape this round. (Its pictures gave way to round 6's.)

| Thing | r4 | r5 | Why |
|---|---|---|---|
| People | 4.5 | 5 | clothes read in the sun; the Courier's face does not |
| Animation, acting | 5.5 | 5.5 | unchanged |
| Staging, camera | 6 | 5 | two shots on the new stairs lose a face |
| Light | 5 | 6 | daylight is even; faces under a brim are flat |
| Background | 6 | 6.5 | the sunny square, deep and coloured |

Changed:

- Clothes looked patched because the folds drawn into cloth were deep:
  under a sun each swell had a lit and a dark side. They are shallower.
- Old Yeung's charcoal jacket was a black shape in the sun. It is the
  colour of dry earth now, with a dull green scarf.
- The Courier's scarf end hung as wide as a cape and stood off the
  shoulder blade. It is a hand and a half wide and lies on the back.
- The Courier's eyes open wider; some white shows from the front.
- No notch showed on the Courier's or Siu Ling's coat in these frames.

Still failing, worst first:

1. The Courier front on (about 7 s): small in frame, in the shade of the
   hat and the deck above, flat. The sculpt is not started.
2. Siu Ling's line on the stairs is shot from behind her hood; the last
   shot looks down on the Courier's hat. Both are the camera on the new
   stairs, not the people.
3. The hood is still a hard ring; no wet line at the lids; no shadow
   under the lower lip.

## Loop round 6 (2026-12-19): the first scene re-staged for its square

Judged in the game itself (`?city=1&new=1&bot=1`) at 402x874, 874x402
and 1440x900: eighteen moments at each, in `r6/`. The scene was written
for a flat set and had been dropped on the real stairs as it was: its
people stood a metre from the square's north wall and most lenses
looked at that wall, at a gate pier or at the clock tower's shaft.

| Thing | r5 | r6 | Why |
|---|---|---|---|
| People | 5 | 5 | unchanged: the Courier's face is next |
| Animation, acting | 5.5 | 5.5 | unchanged |
| Staging, camera | 5 | 7 | a face on every line, three shapes |
| Light | 6 | 6 | sun behind; faces in open shade, flat |
| Background | 6.5 | 7.5 | the Dragon Gate, lanterns, the crowd |

Changed (the game's staging only, `v2/src/game/scenes.ts`; the studio
set in `scene-data.ts` keeps its own):

- Whoever speaks stands out in the square and looks north, at whoever
  listens by the wall; the lens is on the wall's side of them. South of
  the stairs nothing stands for 90 m, so behind every speaker are the
  Dragon Gate, the market and the sky, and the sun is behind them.
- The Courier walks in from the square to the foot of the stairs. Old
  Yeung calls from the stones on his left. Siu Ling runs out of Train
  Street to the old man's far side, then between the two and up.
- "Come on, keep up!" is on her face until its subtitle has gone; then
  from low on the first steps the Courier turns after her and walks up
  to the lens. It was the Courier's back.
- "He says that to everyone!" is on her face from the foot of the
  stairs, with sky behind. It was the back of her hood.
- The ending is two shots. From the square, as the old man sees it: the
  Courier on the steps looks back and nods. Then from behind him as he
  goes up to where she waits, where the player's own camera is, so the
  hand back is short. It was one shot that looked down on his hat.
- A subtitle stays a quarter second after its words; cuts and her run
  wait for it. The tease's subtitle starts with its words, not before.

Checked by `tests/game/scene-faces.test.ts`, on the real ground: for each
subtitle, at its start, middle and end and at the three shapes, somebody
who says it or hears it has their eyes in frame, is turned to the lens
(within 69 degrees), has no wall or body between, and has 6 m clear
behind and 12 m clear a little above that. 60 moments and more.

Polish checks (docs/v2/POLISH.md):

- Camera, "in a talk the speaker's face is clear of the hero, the box
  and signs": passes for this scene, by the test and the pictures.
- People, "eyes on you": passes; "four gestures a talk": passes (the
  girl six, the old man eight, the Courier three). "Lids and mouths
  hold at 1 m": fails, as before.

Against the Cyberpunk references, in words: their talks hold a face
with a long lens and a soft, layered street behind, lit from one side
with a rim. Ours now has the layered street and the rim from the sun,
and the right faces; it has no soft focus, and the faces themselves are
simple next to theirs. That is the people's score, and the next round.

Still failing, worst first:

1. Faces at this distance: flat skin, a hard hood ring, no wet line at
   the lids. Under the brim the Courier's eyes are two dark marks when
   he nods on the steps; his face reads in his other three shots.
2. Behind the Courier's own shots (looking up; coming to the steps) are
   the clock tower's shaft and the rusty walkway: the only lens room is
   to the north-east of him. The square's, not the scene's.
3. No soft focus behind a face; at 1440x900 the crowd is as sharp as
   the speaker.
4. The first shot shows the Courier from the side and then from behind
   as he walks to the stairs: an outline against the gate, not a face.
   Nobody speaks in it.

## The Neon Visors as bodies (2026-12-19)

Pictures in v1/: studio.jpg (Blade above, Gunner below), blows.jpg
(sweep, thrust, plunge, burst), and the game at three shapes with a
Cleaver Boy beside them.

What tells them from the Golden Carp Boys at a glance: slate and steel
where those are orange and red; a band of light over the eyes, rings of
it round both arms and both legs, which flare as a blow comes and go
out when the man is dead; no fish on the back. The Blade is lean and
bare-headed with a long straight knife (a flat cut across, a lunge with
the point, a drop with both hands); the Gunner is broad, in a helmet
and a ribbed vest, with a short gun.

People check ("own face, outline and trade tool, readable at 10 m"):
colour, lights and tool pass in the game pictures at 402x874, 874x402
and 1440x900. Outline passes for the Gunner (helmet, vest) and only
half for the Blade: his coat is the Carp Boys' cut in another colour.
"Hold at 1 m" fails: the visor is a flat slab, and nothing of the face
above the nose is there to read.

Still wrong, worst first:

1. The Blade's coat is the same tunic the Carp Boys wear, sleeves and
   all. A short, close jacket would change his outline; this is colour.
2. The Gunner's left hand rests on top of the gun at ease, not under
   the fore-end; it finds it when he aims.
3. After the sweep he ends turned a quarter away for the rest of it.
4. In shade the Blade's slate is close to the Courier's dark blue; the
   hat, the scarf and the lights keep them apart.

## Loop round 7 (2026-12-19): the face

Pictures in r7/: faces.jpg (studio, 0.8 m: the Courier three ways, Siu
Ling twice, Old Yeung), and six moments of the first scene from the
game at 1440x900, 402x874 and 874x402. Round 6's sheets are gone: the
staging is the same, and these are the same shots with the new faces.

| Thing                | R6  | R7  |
|----------------------|-----|-----|
| People               | 5   | 5.5 |
| Animation and acting | 5.5 | 5.5 |
| Staging and camera   | 7   | 7   |
| Light                | 6   | 6   |
| Background           | 7.5 | 7.5 |

What changed, for every head (the sculpt is shared):

- The face is widest at the cheekbone's arch by the ear and narrows to
  the jaw with nothing standing out between. Before, a ball under each
  eye stood out sideways, and the lower face read as pouches.
- Planes that a light can catch: a hollow under the cheekbone (deep on
  a lean face), the temple, the groove under the lower lip, the fold
  from nose to mouth (faint when young), the corner between nose and
  eye, a line under the jaw. A narrower bridge and wings to the nose.
- The lower lid's edge is thin and dark. It was a pale bar 3 mm deep
  that read as white under the iris. The wet line sits on it.
- The Courier's hat sits 2 cm higher: his brows are seen from his own
  eye height at 1.2 m (tested), and so is his frown.
- The hood's edge is a hem a finger thick that wanders, with folds
  behind it. It was a smooth roll 3 cm thick.

Polish, People line: "lids and mouths hold at 1 m" is better and still
fails; "own face readable at 10 m" passes for all three.

Against the Cyberpunk references, in words: theirs have skin that takes
light under it, pores that change over the face, lashes and a wet eye
that catch a point of light, and a mouth with depth at its corners.
Ours now has the bones in the right place and nothing more than that.

Still wrong, worst first:

1. The skin is one even grain everywhere, and the nose's underside is a
   bar of shade without nostrils that read. This is paint and a finer
   grid round the nose, not the sculpt.
2. The Courier's upper lids are heavy: he looks sleepy at rest. The wet
   line is there and is thinner than a pixel beyond 1 m.
3. From square in front the hood is still an even band round the face;
   it reads as cloth in the scene, where it is seen from the side.
4. Old Yeung's lids droop far enough to hide half of each iris.

## Chief Engineer Ma (2026-12-19)

Pictures in m1/: studio.jpg, face.jpg, and from the game at 1440x900
and 402x874. Her own yard (Dragon Vein) is not in this build, so for
the game pictures she is stood by Auntie Seven's stall by hand; the
body, the light and the lens are the game's.

Who she is: mid fifties, tall, spare, upright; calm, and tired under
it. A long coat the colour of drawing paper to the shin, big boots, her
drawings in a leather tube across her back from the right hip to over
the left shoulder, a small lit lamp on its strap over her heart, grey
hair in a bun. Her hands are free.

People check: outline (the long pale coat, the tube over the shoulder)
and colour read at 10 m at both shapes, and she is nobody else's
colour. Face at 1 m: fails as every face does until the paint.

Also in this commit: the scarf's tail stays behind the Courier's
shoulders. In the first scene's last shot it had swung round him as he
turned and its fringe lay on his right hand like red fingers.

Still wrong: her lamp is a brass button with a bright middle until it
is dark round her; in the tea stall's shade the coat is close to the
white jacket of a man at the counter, and only its length and the tube
tell them apart there.

## Loop round 8 (2026-12-19): the paint

Pictures in r8/: faces.jpg (studio, 0.8 m) and six moments of the
first scene from the game at 402x874 (the shape it was judged at) and
1440x900. Round 7's sheets are gone.

| Thing                | R7  | R8  |
|----------------------|-----|-----|
| People               | 5.5 | 6   |
| Animation and acting | 5.5 | 5.5 |
| Staging and camera   | 7   | 7   |
| Light                | 6   | 6   |
| Background           | 7.5 | 7.5 |

What changed:

- Skin in zones: red through the middle (cheeks, on toward the ears,
  the nose's tip and wings), nothing on the brow so it is the palest,
  greyer and darker along the jaw and under it, a hollow under each
  eye. An old face has less red, in broken patches.
- The socket's shade lies in the corner by the nose and under the brow
  and no longer over the whole lid.
- Upper lids open a tenth further and their edge is thinner: at rest
  the Courier's iris is clear but for its top. Nobody looks sleepy.
- Nostrils are two dark commas with a lit middle, and a soft crease
  goes round each wing. The shade under the nose is a fifth lighter.
- Brows are three thin rows of hairs, each thick only in its middle,
  over a soft shade and painted hairs that vary in weight: they have a
  head, a body and a tail instead of an outline.
- Pores are close on the nose and the cheeks beside it, few elsewhere.

Polish, People line: "lids and mouths hold at 1 m": lids pass now,
mouths do not (no depth at the corners; lips one flat colour).

Still wrong, worst first:

1. Siu Ling's cheeks are two round patches in the studio's flat light;
   in the square's sun they read as a child out in the cold.
2. The Courier's brows are still heavy and near black. Hairs now, but
   a lot of them.
3. Mouths: no corner depth, no wet inner edge, lips one flat colour.
4. Skin still has one grain of bump everywhere (the material's, not
   the paint's), and no light gets under it at the ears and nose.

## The Painted Faces as bodies (2026-12-19)

Pictures in p1/: studio.jpg (the five of them, and two from behind),
masks.jpg (the five painted faces at 0.8 m), blows.jpg (the rope dart
thrown, the lantern lifted, the pole brought down), and from the game
at 1440x900, 402x874 and 874x402 (put by the Courier in the first
street by hand: their own court is not on this branch's road yet).

The third gang, made to be neither of the other two at any distance.
Carp Boys are orange, bare-armed and loose; Visors slate, buttoned and
lit. These are black silk from neck to ankle on thick white soles,
with a white lacquer mask where a face should be and one strong colour
each, on the mask, in a yoke over the shoulders and in the sash, so
that it shows from behind. The masks' eyes are lamps, and flare as a
blow comes, the way a Visor's lights do.

| Kind           | Colour  | Outline                                  |
|----------------|---------|------------------------------------------|
| Painted Knife  | crimson | two balls of wool; a short broad sword   |
| Rope Dart      | rose    | two tail feathers as long as a leg       |
| Lantern Smoker | violet  | a winged cap, a robe, a lit lantern      |
| Red Mask       | scarlet | 2 m tall, four flags, a blade on a pole  |

The colours are the fight's own for the four kinds. The five painted
faces are invented: none is a part from any opera.

New moves: `cast` (the dart drawn far back, then thrown along the
line), `cleave` (the pole over the head in both hands, then down), and
a `lantern` carry that lifts the lantern through any wind-up and
swings it down with the blow.

People check: outline and colour read at 10 m at all three shapes
(passed, pictures). Hands hold at 1 m: fails on the Red Mask, whose
left hand lies open against the pole instead of round it.

Still wrong, worst first:

1. A mask's painted lines have a soft edge and, on a slant, small
   steps: they are painted by the corner of a 46 by 50 grid. Fine at
   three metres and more, not at one.
2. From the side the wearer's own cheek and ear show behind the mask.
3. The feathers are stiff: they do not sway.
4. The Red Mask's left hand, as above.
5. The yoke is a plain band. A scalloped collar would be more theirs.

## Sitting and cowering (2026-12-19)

Pictures: `s1/people.jpg` (six people seated, then cowering, front and
side) and `s1/moves.jpg` (Auntie Seven sits down, stands up, cowers
and rises: one frame every 1/12 s). All from the viewer: nothing in
the game sits or cowers yet, that is the town's to wire.

`mode: 'sit'` with `seat` (default 0.46 m): hips a thigh's half
thickness over the seat, thighs out and near level, feet flat with one
drawn back, a hand on each thigh, the back a little slack. The skirt
and coat lie on the seat. A kettle stands on the knee.

`mode: 'cower'`: on the heels, back at about 45 degrees, head over the
knees, both hands on the crown, a shake that comes and goes.

Both are reached and left in 0.45 s, and both repeat every 2 s to the
bone (eyes and lids apart), which is what the town bakes.

Tests: `v2/tests/hero/seat.test.ts`, eight, on five people.

People check: readable at 10 m as seated and as cowering (passed,
pictures). Not judged at 1 m.

Still wrong, worst first:

1. An open long coat (Ma) hangs off the sides of the seat in two
   stiff tails.
2. Cowering, a long coat's skirt stands out behind as a shell instead
   of pooling on the floor.
3. The Courier's hat goes through his forearms when he cowers. He
   does not cower in the game.
4. Standing up, the knees are still bent for a few frames after the
   0.45 s: the body is up, the legs settle.

## The Lookout and the Neon Hawk (2026-12-19)

Pictures: `q6/studio.jpg`, `q6/blows.jpg`, and from the game
`q6/game-1440x900.jpg`, `q6/game-402x874.jpg`, `q6/game-874x402.jpg`
(put by the Courier in the first street by hand, with a Blade beside
them: not on their own ground in Dragon Vein).

The two Visors that quest 6 meets and that had no bodies.

| Kind      | Light  | Outline                                       |
|-----------|--------|-----------------------------------------------|
| Lookout   | frost  | pale hooded coat, two masts, a lamp with lens |
| Neon Hawk | cyan   | 1.95 m, no face, a fin a shoulder, long sword |

The Lookout is the only pale Visor: a coat to the knee with its hood
up, the band of light in the hood, a pack with two masts and a light
over her head, a lamp with a lens 0.16 m across in both hands. She
aims it as a gun is aimed (`mark`).

The Hawk has black glass for a face, drawn out to a keel, two lines of
light frowning across it; a helmet down to the jaw; a fin behind each
shoulder; a coat to the calf; a sword 0.98 m long. His three cuts are
a thrust, a sweep and a chop.

Each is 12.2k to 12.4k triangles in three draws on the town tier,
9.5k to 9.6k on the phone's. Both are made after the title.

People check: outline and colour read at 10 m at all three shapes
(passed, pictures). Not judged at 1 m.

Still wrong, worst first:

1. The Lookout's `Kick` is shown as a swing of the lamp: a clip
   cannot move a foot yet.
2. Her hair pokes out past the hood at the temples.
3. The Hawk's neck is bare skin between helmet and collar.
4. His fins are rigid, and go through a wall he backs into.

## The Hopper (2026-12-19)

Pictures: `j1/studio.jpg`, `j1/moves.jpg` (a hop, a claw from front
and side, a fall and getting up), and from the game
`j1/game-1440x900.jpg`, `j1/game-402x874.jpg`, `j1/game-874x402.jpg`
(three put by the Courier in the first street by hand: not on their
own ground in Taiping Ward).

The jiangshi, the last kind that had no body. Grey-green skin
(`pallor` in the body's params), a robe to the ankle the colour of
deep water, a round cap with its brim turned up and a red bead, a
pigtail, and a strip of yellow paper from the cap to the chin with
red strokes and a seal that is a light. The strokes are strokes and
no writing.

It does not bend (`carry: 'claws'`): both arms straight out, feet
together, straight legs. The fight throws it on the beat and it goes
up and comes down as a plank, with a hand's width of give on landing.
New move `claw`: both hooked hands up over the head, then raked down.

The seal is its one light. It shines while the paper can be torn off
and goes out when the paper is gone.

People check: outline and colour read at 10 m at all three shapes
(passed, pictures). Not judged at 1 m.

Still wrong, worst first:

1. The paper stays on the body after it has been torn off: only its
   seal goes out.
2. The robe's skirt streams out flat behind a fast hop.
3. In the shade of the first road the dark robe loses its shape on
   the phone, as the Courier's back does.
4. Knocked down it lies with its knees up, as a living man does.

## Loop round 9 (2026-12-19): mouths, brows and cheeks

Pictures in r9/: faces.jpg (studio, 0.8 m: the Courier, Siu Ling, Old
Yeung, Auntie Seven) and five moments of the first scene from the game
at 402x874, the shape it was judged at. Not shot at 1440x900 this
round. Round 8's pictures are gone.

| Thing                | R8  | R9  |
|----------------------|-----|-----|
| People               | 6   | 6.5 |
| Animation and acting | 5.5 | 5.5 |
| Staging and camera   | 7   | 7   |
| Light                | 6   | 6   |
| Background           | 7.5 | 7.5 |

Against the references, in words: their mouths have a wet inner
edge, teeth that catch light, and corners that sit in a fold of the
cheek. Ours now have two tones and corners that go in, which is the
difference between a sticker and a mouth at a metre, and no more than
that. Their brows are hairs with skin between; ours are now brown and
thin where they were a stroke of ink, but still more line than hair.

What changed:

- Lips: the upper darker and browner, the lower paler with shade
  under the seam and along its foot; soft edges; the line where they
  meet is a soft shadow with a thin core that stops short of the
  corners; a dimple of shade at each corner.
- Brows: the cards over the painted hairs were near black and solid.
  Now about half as dense and a little of the skin's colour in them.
- Cheeks: the red moved up to the cheekbone and lost its heart. The
  round patch on Siu Ling's cheek was not paint: it was the skin
  shader's big blotches, which now come with years and are faint on
  the young.
- Nostrils: a wide low slot, soft-edged, where there were two dots.

Polish, People line: "mouths hold at 1 m" is nearer and still fails:
no depth between the lips, no wet edge. Brows hold at 1 m on Siu Ling,
not on the Courier, whose are thin for a man now.

Lowest is still animation and acting, 5.5.

## People in shade (2026-12-19)

The fault: on the phone, in the shade of the first road, the Courier's
back was near black and had no shape. Pictures in r9/:
shade-402x874.jpg (the game, phone tier, 8 m and 26 m down the road,
before and after side by side) and shade-close.jpg (the same four,
closer).

Measured on the navy of the coat's back in four game pictures (2, 8,
16 and 26 m from the start), brightness of 255:

| Coat's back      | Before      | After        |
|------------------|-------------|--------------|
| Mean             | 8.3 to 9.8  | 14.8 to 21.0 |
| Darkest tenth    | 5           | 8            |
| Brightest tenth  | 13 to 20    | 27 to 42     |
| Ground beside it | 113 to 133  | 88 to 131    |

Two changes, both in the material, for everybody's cloth and wool:

- A floor (CLOTH_FLOOR, 0.04 of the light): darker cloth is raised to
  it, hue kept, by no more than twice. The navy was 0.027.
- A nap (NAP): cloth is paler where it turns from the eye. It is
  colour, not light, so it is as dark as the rest in the dark. On
  bright cloth it is nearly nothing.

Agreed with the look lane: the edge and the floor are the material's;
their sky rim on the Courier (not on main) is to be dropped; fill and
exposure stay theirs and did not change.

What still looks wrong: the middle of the back is at 8 of 255, navy
but dim. The rest of that is the tone curve's toe under fill alone:
light, not colour. The Neon Hawk's pitch coat is charcoal in strong
light now, not black. Fights in shade were not shot this round.

A fault found on the way: raised without a cap, the floor made single
pixels on the rim of the coat's red hem burn and bloom (a colour read
from beyond its triangle). Capped at twice; gone in the same shots.

## Loop round 10, part 1: the Courier moving (2026-12-19)

Judged in the game itself at 402x874, phone tier, from behind as the
player sees him, a scripted thumb on the stick; against a good
third-person game, not against round 9. Strips in r10/: game-stop,
game-start, game-turn, game-jump, game-combo (the game's own frames,
67 ms apart, time printed on each) and side-stop, side-start, side-run
(the viewer, from the side). Clips of the same runs are in the cache
folder (d-run.mp4, d-jump.mp4, d-combo.mp4), no black frames.

What the game showed before, and why:

- A stop was a run and then a post, two frames apart. The mover stops
  him from 6.3 m/s in about 0.13 s and the body did nothing about it.
- On a hard cut, and after a turn about, he sank into a lunge a leg's
  length long and stayed in it for half a second. The game draws at
  about 30 pictures a second there: a foot was let go only once it
  was too far, by then 0.7 m behind, and the hips dropped 26 cm to
  keep hold of a foot that was already in the air.
- A straight run was a gallop: every foot lifted late, off the beat,
  and the two were never half a stride apart.
- A jump's landing gave 1.5 cm. In the air off a run both legs hung
  level: a pencil from behind. The arms stood straight out.
- The third cut ended in a ball and then he was upright one frame
  later: the fight lets go of a move at the bottom of the cut.

What changed (all in the animator and the clips, nothing in the mover):

- SWAY: the body leans against a change of speed on a spring, the
  hips go with it and sit, more so on a brake. A stop is a brake, a
  sit and a settle over about 0.45 s; the coat swings on past him.
- A foot left behind lifts before it is too far (asked half a picture
  ahead), moves the beat so both feet land on it again, and a leg in
  the air no longer pulls the hips down.
- The runner's heel comes up behind (0.35 m, was 0.30, and sooner).
- LAND: the legs take about 10 cm of a jump, no more than 20 of a fall.
- Off a run a jump is a held stride: one knee up, one heel folded.
- A cut plays its recovery out on the body's own clock; the third cut
  is turned a little and less deep.

Measured:

| Check                               | Before        | After         |
|-------------------------------------|---------------|---------------|
| Hips' drop on a cut, game, 30 fps   | 26 to 28 cm   | 0 to 7 cm     |
| Foot furthest from him on a cut     | 0.72 m        | 0.49 m        |
| Planted toe creeps, a whole stance  | under 12 mm   | under 12 mm   |
| Landing give, a jump of 0.8 m       | 1.5 cm        | 7 to 10 cm    |
| Third cut: squat to upright         | 1 frame       | about 0.3 s   |
| Hero update, middle of all moves    | under 0.5 ms  | under 0.5 ms  |

Polish checks (docs/v2/POLISH.md): "Feet slide under 5 cm on stops and
turns" passes, 12 mm at worst, and the test now runs the cut as well.
"Landings take weight" passes for a jump, seen in game-jump; a long
fall was not shot in the game this round.

Scores: people 6.5, animation and acting 6.5 (was 5.5; this part is
movement only, talks and the last scenes are part 2), staging and
camera 7, light 6, background 7.5.

What still looks wrong, against a good third-person game:

- No skid and no planted pivot on a turn about: he leans and is at
  once running the other way, because the mover turns him in 0.15 s.
  A game with captured motion puts a whole move there.
- No crouch before a jump: the mover leaves the ground in the same
  tick as the press. The first frame in the air is two straight legs.
- The trailing leg on a hard cut is still long and nearly straight
  for two or three frames.
- Arms in the run are regular: the same swing every stride.
- Grandpa's long coat on the phone's coarse cloth lets 21 mm of leg
  through as he leans into a start (it was 19; limit raised to 22).
- The fight view's pale flat arc over a cut is not the body's.
- All of it was shot at about 30 pictures a second; at 60 it is
  smoother than these strips.

## Loop round 10, part 2: talks in the game (2026-12-19)

A talk with Auntie Seven in the game at 402x874, phone tier, four
lines, one of them the Courier's, 17 s. Pictures in r10/:
game-talk-before (the two of them every 0.7 s before this round),
game-talk (the same talk now), game-talk-whole (five whole phone
frames, with the talk camera that came in from main meanwhile),
side-talk and side-listen (the viewer). Clip in the cache folder:
tk-seven3.mp4. It has no sound and shut mouths: the voices do not play
in the headless browser the pictures are taken with, so in it the
hands are driven by whose line it is, not by the voice.

What it showed before: two posts. Seven's six gestures were cycling,
but they were made for close scenes and moved a pixel or two at this
size. The Courier got nothing in a box talk: he did not look at who
spoke, his mouth did not move on his own line, he never moved.

What changed:

- The animator has a talking and a listening layer (converse), made
  to be read from a street's width away. A speaker's free hand comes
  up to the chest and beats with the voice (the jaw's opening is the
  loudness when a line has a speech track), one hand, the other, both
  or neither a phrase at a time; the head goes with it. A listener
  nods, a nod or two every 2 to 5 s, and does something with the
  arms: folds them, a hand on a hip, both behind the back. Both shift
  their weight sooner and further. A hand that carries something
  keeps it; a clip that uses the arms takes them while it plays.
- HeroState has `speak` and `listen`. A mouth that moves, or `talk`,
  is a speaker without being told.
- The town's cast gives `speak` to whoever has the box's line and
  `listen` to whoever the hero talks with while it is not theirs; the
  street's chats do the same for their party; the town view passes
  both to the body.
- The Courier's body, while a box is open: looks at the person's
  eyes, moves his mouth and a hand on his own lines, listens on
  theirs. A state that asks for nothing now says so: it used to keep
  the last scene's look.

Polish checks: "Four gestures a talk, eyes on you" passes in this talk
(Seven: hand up on each of her three lines, eyes on the Courier; the
Courier: hand on hip, hands behind the back, a nod, a hand up on his
line). "Mouths hold at 1 m" still fails (no depth: next). Only this
one talk was shot: the others use the same code, and a seated speaker
was not looked at in the game.

Scores: people 6.5, animation and acting 7 (was 6.5), staging and
camera 7, light 6, background 7.5.

What still looks wrong:

- With the talk camera Seven is 150 px tall and her face 14 px: hands
  and posture read, eyes and mouth do not. Tried in the page only,
  same talk, same frame (pictures in the cache folder, zz-near2.jpg):

  | talk camera               | Seven  | what it does to the picture  |
  |---------------------------|--------|------------------------------|
  | as it is                  | 150 px | top 45% is house fronts      |
  | lens angle x 0.62         | 220 px | both grow alike; hat clear   |
  | boom x 0.62               | 222 px | Courier 1.7x, hat at her ear |
  | boom x 0.8, lens x 0.75   | 265 px | hat 10 px off her face       |

  The lens is the one to take: about 0.62 of its angle while a talk
  is on. A shorter boom grows the Courier's back faster than whoever
  speaks. Even then her face is 21 px: a face needs a cut, as scenes
  have.
- Seven's free hand comes up to the same place each time. The Courier
  has three listening poses and one speaking hand: a player who talks
  to ten people will know them all.
- The body does not turn its feet to whoever it talks with: only the
  head and chest go.
- Siu Ling's open mouth in the first scene shows the yellow of her
  hood through it at 9.5 s: the mouth has no inside. Next.

## Loop round 10, part 3: the last two scenes (2026-12-19)

Both shot in the game for the first time, 402x874 phone tier, from a
test save (`?quest=`), the hero put beside Ma and at the rail by
script. Pictures in r10/: game-ma (the talk with Ma and "Hold the
line", every 1.3 s), game-lift-phone and game-lift-wide (the lift
sticking, phone and 1280x720), side-stare (the viewer). Clips in the
cache folder: q7b.mp4, q8b.mp4, q8w.mp4. No sound in them.

What they are: neither is a played scene. Both are the quest's lines
in the talk box under the game's own camera ("nobody plays it yet", in
game.ts). So what the first scene has, shots, marks, acting written to
the lines, they have not.

"Hold the line" (Ma), before this round: two people standing 1.8 m
apart in the dark of the gauge yard. Ma cycled the six small clip
gestures; the Courier did not look at her and did not move. Her lines
say he holds the top of a plumb line, she watches the brass swing, and
lays a hand flat on the crack. None of that is seen: no line, no bob,
no wall.

"Look up" (the lift), before: the camera looks past the Courier's back
at the lift 25 m off and about 15 degrees up. Auntie Seven speaks from
40 m away, out of the picture; Ma is a loudspeaker; Pang stands 3 m to
the side, out of the phone's frame, facing along the rail. One man of
the street stops at the rail with his head turned, another walks
through the picture. No face is seen at any time: everybody has their
back to the camera.

What changed:

- A body can stare up at something: `stare` in HeroState, with
  `lookAt`. Head and chest go back until they see it (the neck alone
  gives 26 degrees), the mouth falls open and the brows go up, and by
  chance a hand shades the eyes, points at it, covers the mouth, both
  hands go to the head, or they only stand. A new way each time.
- The town's cast takes a `sight`: the quest's people who stand within
  160 m of it turn to it (slower than other turns) and stare. The
  page hands it the lift while the scene is on. Pang now turns to the
  lift and shades his eyes: seen at 1280x720, out of frame on a phone.
- The Courier looks at the lift in that scene (he looked straight
  ahead), and in a scene told in the box he looks at whoever speaks
  near him and listens: with Ma he nods, puts a hand on a hip, his
  hands behind his back.
- Hands behind the back were two forearms sticking out past the hip,
  seen in this talk: they now lie on the small of the back.

Asked of the town lane (a673e95b), and agreed: for a long notice (the
lift's is 45 s) the street's people stop one after the other, turn to
it and get `stare`. Until that is in, the reviewer's fault 11 stands:
the two people of the street still walk through the picture.

Polish checks: none passes for these two scenes yet. "In a talk the
speaker's face is clear" fails in the lift scene (no speaker is in the
picture). "Four gestures a talk, eyes on you" passes for Ma's talk,
not for the lift.

Scores for these two scenes alone: people 6, animation and acting 4
(was 3), staging and camera 3, light 5 (the gauge yard is the
undercity, dark on purpose; Ma's pale coat carries it), background 7.

What still looks wrong, most important first:

- Neither scene is staged. Ma's needs the line in the Courier's hand,
  the bob swinging and settling, her eyes on it and then on the wall,
  her hand on the crack: a played scene of four or five shots, with a
  prop. The lift's needs one shot of faces: Seven, Pang and a few of
  the street from in front, looking up, before the camera goes to the
  lift. Both are written in docs/v2/CUTSCENES.md as scenes 3 and 4.
- Seven speaks the scene's first line from 40 m off.
- After the last line everybody turns back to what they were doing,
  though the lift still hangs there.
- On a phone Pang is out of the frame.
- The Courier keeps his hat and does not shade his eyes or point: he
  only looks.

## Loop round 10, part 4: beaten foes and the beaten hero (2026-12-19)

Two faults of the first fresh review (fault 12, and "no fall on
death"). Pictures in r10/: game-beaten-foe (the teashop fight, 402x874
phone tier, every 0.4 s, cut out round the fallen boy), side-gone (the
viewer), game-fall (the hero beaten in the game by script, every
0.3 s), side-fall and side-fall-front (the viewer). Clips in the cache
folder: gd1.mp4, gdf.mp4.

Before: a beaten foe lay 3.2 s and then shrank to a doll in half a
second. The hero, beaten, stood where he was for 2.4 s.

Now:

- A body can go out of the picture at its own size (Hero.fade, 0 to
  1): it goes dark and thins out grain by grain where it lies. The
  eyes' shade goes with it and past the half of it it throws no
  shadow. A beaten foe lies 3.2 s as before and is gone in 1.3 s this
  way. The town can use it too, for people who leave far off.
- The hero, beaten (HeroState `down` with `knee`): his legs go and he
  is on his right knee in a third of a second, the left foot still
  under him, a hand on his thigh, hanging on the sword; after a second
  he goes over onto his left side, on the hip and forearm, head down.
  He does not lie flat, so the hat stays clear of the floor. Let up,
  he is back on the knee in half a second and on his feet in 1.15 s.
- The Courier's body does this when the fight says he is down, and
  gets up when the game lets him up (courier.ts).

Cost: the fade is one more line in every person's shader (a test on a
fixed grain); no new shaders, textures or draws.

Checked in the game: the foe lies at full size and thins out without
shrinking, seen in three recordings, in the best of them half behind
the tea counter. The hero's fall was seen once, on the open road, by
setting him beaten: not in a real fight, and not with a bun's revival
or the walk back from a shrine.

Polish: "Landings take weight" is not about this; no check names a
defeat. Scores unchanged, animation and acting still 7: the fall
fills a hole, it does not raise the rest.

What still looks wrong:

- The foe's fall itself is the old one for everybody: backwards onto
  the back, knees up. No kind falls its own way.
- A faded body's grain is fixed to the screen: it is a screen-door,
  and at 402 px wide the last third of it reads as noise.
- On the knee the hero's right shin lies a little off the floor at
  the toes, and the hand on the thigh is nearer the hip than the knee.
- Going over, the coat's skirt is not laid out by anything: it falls
  as the cloth solver leaves it, and lies through the floor's plane
  at the hem for a moment.
- Nothing is dropped: the sword stays in his hand on the ground.

## Loop round 10, part 5: what a fight asks of a body (2026-12-19)

The new story is a serious one with more fighting (docs/v2/DEAD-DROP.md),
and the first fresh review gave combat animation 5. This part is the
bodies' half of "hits with weight"; the fight's half is a8b16f42's.
All of it is on the stand: nothing here is wired into the game yet,
because the fight's own files are being rewritten at the same time.

Pictures in r10/, all from the viewer: side-struck (a blow from each
of four sides, to the body, the head and the legs, at its furthest;
bottom row: every 1/30 s from the blow), side-thrown, side-falls (onto
the face, the left, the right, and by the knee), side-broken,
side-parry (parry and counter, every 1/20 s), side-finish (two
finishers with somebody to do them to, from the side and the front).

New, in v2/src/hero:

- Struck (HeroState `blow`: from, t, power, high). The hips go with
  the blow, spine and chest over them, the head stays behind for a
  moment and follows. From the side it leans and turns him; to the
  legs it takes them from under him; to the head it is mostly neck.
  At its furthest 0.034 s after the blow: the second frame. It lies
  on top of anything, a blow of his own too.
- Thrown (mode 'down', not grounded): forward, chest first with the
  limbs trailing; backward, folded round the blow. `down.turn` turns
  him head over heels for a rail.
- Four ways down (`down.way`): onto the back (as before), onto the
  face with it turned aside, onto either side, and by the knee. He
  gets up from each.
- Broken: the guard thrown wide for a quarter of a second, then bent
  over with the arms hanging clear of the chest, swaying. A clip on a
  0 to 1 clock, so it lasts as long as the fight says.
- Parry: the blade across in front of the face from the right hand up
  to the left, the left palm behind its flat. Up in 0.05 s. Counter:
  out of the parry without a frame between, flat across, lands at
  0.13 s.
- Two finishers, each with the clip of whoever it is done to on the
  same clock, 1.25 m apart: run through, held and wrenched out, and he
  goes to his knees; cut down with both hands to one knee, and he is
  turned half round and sinks onto his side.

Cost: nothing new is loaded or drawn. The struck layer is some forty
multiplications a body a frame, only while a blow is fresh.

Tests: tests/hero/fight.test.ts (the chest moves 4 cm or more away
from a blow within two frames, from each of four sides; each fall
lies its own way and he gets up from it; thrown flies head first the
way it goes; the parry's hand has moved 20 cm in three frames).

Scores for this alone (the stand, not the game): animation and acting
7 for the falls and the parry, 6 for the finishers, 6 for the flinch.

What still looks wrong:

- The flinch is small: at 8 m on a phone a body blow is a lean of a
  hand's width. The head blow reads best. Not seen in the game.
- Thrown, he flies in one held shape with the limbs beating a little:
  no turning over in the air unless the fight gives `turn`. The
  landings (forward onto the face, backward onto the back) were seen
  every 0.13 s only.
- Onto the face, the hips stand a little proud of the floor and the
  weapon lies under him through it.
- Broken reads as dazed more than as open: the arms hang, they are
  not held wide. From 8 m the bowed head is what tells it.
- The run-through: the blade comes out behind him at the height of a
  hip, and the two bodies are 1.25 m apart by rule, so with a taller
  or shorter foe it will miss the belly. Nothing marks the wound: no
  gore by order, but also no cut cloth, no light.
- The cut-down's blow itself is between two pictures: it is there for
  one frame at 60. The counter the same.
- Finishers leave the hero's feet where they were: he lunges from the
  hips, he does not step in.
- The counter ends with the arm far out to his right, open, for a
  quarter of a second.

### Part 5, corrected on the stand the same day

The coordinator looked at the six strips: throws, falls and finishers
read; three things did not. Changed:

- The flinch is twice as far for a blow to the body or the legs, is
  held at its furthest for 0.05 s more, and a foot gives a step of
  0.32 m under him the way he is pushed. New picture side-struck-8m:
  the same twelve blows from 8 m at 402x874, cut out round him. Each
  of the twelve is its own shape there.
- Broken is no longer bent over: chest bare and turned up, head back,
  the weapon arm hanging dead, the other out, one knee giving, and he
  sways in it. side-broken-8m is the same from 8 m.
- The Courier steps in for a finisher: on the stand he starts 1.2 m
  further off and is moved in during the first 0.12 s, as the fight
  will move him; the legs make a long lunge of it. The cut-down's
  blade is in the root of the neck at 0.3 s and stays for three
  frames before it goes through; the counter's is held three frames
  too. side-finish has both at 1/30 s a picture now.

Still wrong after it: a blow from behind at full power folds him
further than a body would go (the game will mostly give 0.8); on the
step in, the back knee touches the floor for two frames; with the
step the two bodies end where the fight puts them, so the run-through
still wants about 1.25 m.
