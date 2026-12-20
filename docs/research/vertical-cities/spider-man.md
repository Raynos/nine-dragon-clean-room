# Marvel's Spider-Man: how the vertical city was built

Research for the Nine Dragon Stack redesign. Marvel's Spider-Man (Insomniac,
PS4, 2018) and Marvel's Spider-Man 2 (PS5, 2023) are the best-documented case
of a city built to be crossed at every height, by swinging, wall-running and
(in the sequel) gliding. Every factual claim is linked to a source in the list
at the end. My own reasoning is marked "(inference)". Where I could not find
something, I say so.

The core sources are Insomniac's own GDC 2019 slide decks (Santiago [S1],
Ruskin [S3], Sheahan with speaker notes [S4]) and a SIGGRAPH paper [S2]. For
Spider-Man 2 I found only session blurbs [S23][S25] and press.

## 1. World structure

**Size and breakdown.** The first game's Manhattan is 6 km x 3 km, with 9
districts, 544 roads, 1,202 alleys, over 8,300 buildings, over 3,250 building
("edifice") prefabs, over 350 storefronts, and about 3,000 crimes and 3,000
vignettes [S1]. Insomniac said it was five times the size of its previous
open world, Sunset Overdrive [S10]. The island is compressed: you can swing
from one end to the other in about 15 minutes [S19]. One of Ruskin's slides
sets "Real Manhattan: 7" against the game's 1,202 alleys, next to a photo of
Cortlandt Alley [S3]. My reading is that the game has far more alleys than the
real city, cut in to break up blocks (inference).

**Districts with different heights for different movement.** Game director
Ryan Smith described the Financial District's tall towers as allowing high,
wide swings. Hell's Kitchen's lower, denser grid pushes players to follow the
streets or move sideways. Central Park has no buildings, so designers gave it
swing points on trees and lamp posts. The team tested smaller and larger
versions of the park to find a size that still swung well [S7].

**Streets shaped for the swing.** Streets are slightly narrower than real
ones, because attaching to higher points gives players more control [S6].
Streets follow the real avenues' curves rather than a strict grid, and extra
junctions were added to major avenues to break up long, open runs [S6]. Ruskin
also shows a lesson from Sunset Overdrive's city layout: avoid rectangular
grids with long straight roads, and avoid long sightlines [S3]. Spider-Man
still streamed on a square grid of 128 m tiles [S3].

**Landmarks and the view from the top.** Avengers Tower is a prominent
skyline marker, with Times Square and the UN headquarters on real geography
[S19]. I found no Insomniac source on landmarks for wayfinding at speed; that
role is my inference. Ruskin lists "not much occluded from top of a
skyscraper" among the reasons New York is hard to render [S3], so the view from
the roofs is the expensive one (see section 2).

**Spider-Man 2.** The sequel adds Brooklyn and Queens, which "nearly doubles
the size of the city" [S14]. Queens is named as an area with few tall
buildings, where you build height by swinging and then glide [S14]. The team
spent months studying water towers, cranes, bridges and tunnels, and added
more trees than the real city has [S17].

## 2. How they built it

**Team and time.** Insomniac had 256 full-time staff across two studios, and
Spider-Man was developed from 2015 to 2018 [S3]. Traversal work began in fall
2014 [S4].

**A procedural first pass, then hand polish.** Curves for streets and alleys
generated the streets, curbs, sidewalks, alleys, plazas and building plots.
Designers blocked buildings in with primitives. These were then "modularized"
with instanced building-kit parts as a starting point for artists [S2].
Houdini generated streets, blocks, buildings, markup, props, traffic graphs,
crimes, vignettes, navigation and lighting data. It wrote JSON prefabs that
the builder inlined into streaming zones [S3]. Santiago's pipeline ran in
three phases [S1]:

1. Approve the ground, then iterate on building layout.
2. Generate the bulk of the content, keep the game always playable, and do
   not hand-edit generated assets.
3. Polish by hand, with the systems regenerating around the tweaks.

Regenerating all ground tiles took about 7 hours. Each citywide overlay (such
as traffic, props or crimes) took about 40 minutes [S3].

**What went wrong.** Small changes cascaded through many dependencies: UV
continuity around a block, prop positions, crimes and vignettes [S1]. Late
features, wall-crawling among them, forced the systems to adapt [S1].
Santiago's lessons: lock high-dependency elements early, split generated
content into levels to cut dependencies, don't over-restrict the systems, tag
generated content, and validate it procedurally, changing it automatically
only when certain [S1]. The SIGGRAPH paper adds that hand-tuned encounters
are kept if they still fit, and a scan moves, flags or removes assets left
inside walls or floating. Rooftop crimes need a clear 16 m x 16 m space found
on roofs, and NPC paths are built roof to roof and roof to ground [S2].

For Spider-Man 2, Santiago said the game used "over a dozen procedural
systems" to build and populate the open world [S23]. I found no detail beyond
that blurb.

**Streaming at traversal speed (PS4).** The world is split into 128 m x 128 m
tiles (about 800 per [S5], 700 per [S3]), loading about one new tile per second
at top speed [S5]. Ruskin's budget: top hero speed 32 m/s (Sunset Overdrive: 14
m/s), about 3x3 tiles resident, so every 128 m travelled loads 3 to 5 tiles,
each ready in 0.8 to 1.33 s [S3]. The traversal team capped average swing speed
at about 30 m/s to avoid streaming stalls [S4]. Swing top speed comes from fall
speed, which also helps streaming, because building fall speed costs horizontal
speed [S4].

Each tile is several stacked zone files (ground, gameplay, and overlays per
story act and time of day). Storefronts, "things behind glass" and crimes load
only when the disc is otherwise idle [S3].

**LOD and the always-visible city.** A "low-res zone" of the whole city is
always loaded (109 MB of models, 85 MB of textures). Generated low-poly
"impostors" share one 4K atlas per zone. About 600,000 far objects (AC units,
water towers, fire escapes, trees), which shape the skyline's silhouette,
"hibernate" as 40-byte records until their zone loads [S3][S9].

**Spider-Man 2 on PS5.** Insomniac credits the SSD with faster travel [S14].
Mike Fitzgerald describes close, mid and far rendering layers that must
blend without seams [S13]. Insomniac also describes 10 to 15 interlocking
detail systems, baked impostors in the distance, and the SSD as the new limit,
so the work goes into loading less data [S12] (read from an unofficial
repost).

## 3. Art direction of density at height

**Windows and interiors.** For the 2018 game, the inventor of "interior
mapping" thinks the rooms behind its windows use his technique or something
very like it. Insomniac never confirmed this [S11]. The technique casts a ray
into a virtual box room behind the glass. Walls sit at regular spacing, so the
cost is a few plane tests per pixel. It breaks up close and at building
corners [S11]. For Spider-Man 2, Insomniac describes tracing rays into rooms
through each window, picked by a window ID, with pre-baked lighting, because
shadow maps per window were too expensive [S12]. Some windows now show office
cubicles and living rooms [S17].

**Rooftop clutter as identity, and as a problem.** AC units, water towers and
fire escapes are the clutter that defines the city's silhouette [S3]. Sheahan
calls fire escapes the traversal team's "arch nemesis", but "it just didn't
feel like New York without them" [S4]. Hanging signs and small ledges that
were "too small to wall run on but too big to just run over" also needed
special moves [S4].

**Lighting.** Light grids were placed procedurally [S24]: about 330 outdoor
grids per tile, baked for 4 times of day [S3]. Reflection probes are captured
live from the impostors, one cube face (about 1 ms) per spare frame, rather
than stored on disc [S3]. The HDR output is tuned so the brightest areas of
night and rain scenes stand out [S5]. Spider-Man 2 bakes lighting per time
of day and puts nearby buildings, the ones seen from the street, first [S12].

## 4. Traversal and world together

**Anchors come from markup, not raycasts.** Sheahan's slides [S4] are the key
source here.

- *Raycasts failed.* Insomniac first combed the world with raycasts. At
  lines over 50 m these left 20 m gaps, so they missed flagpoles and radio
  towers and even big parts of buildings. They were bad at finding corners
  and could not hit trees without collision.
- *Box volumes per building.* They switched to box volumes wrapped around
  each building, placed by Houdini. Props such as signs and towers carry
  their own markup in their prefab. A fast sphere-database lookup gathers the
  nearby faces, and one final raycast runs only on the winning point.
- *Picking a point.* The stick gives intent ("where to go, not where to
  attach"). An ideal slope and line length turn that intent into an ideal
  point. Candidate points on each face are scored on how the face lines up
  with the stick, angle to input, distance from the ideal length and distance
  from the ideal slope. The weighted sum wins.
- *Corners and turns.* Corners get a bonus when turning, and points snap to
  edges.
- *Speed and bad lines.* Lines get longer at high speed. "No line" is better
  than a bad line, because falling keeps more flow.

**Hidden assists that let geometry be dense.** Playtests showed that "players
suck at managing physics" [S4]. The fixes were mostly invisible [S4]:

- The swing's pivot is moved away from the wall, so you can swing down the
  middle of a street.
- The pivot can secretly rise above a roof edge, so you can attach near the
  top of a building.
- A cone of collision checks nudges you around obstacles and damps steering
  near gaps.
- The line shortens itself to clear a roof ahead, and swings are kept above
  ground "littered with cars and props".
- Short corner wall-runs are turned back to your original heading.
- A move takes you over a roof edge without stopping.
- Vaults and a ladder-run move deal with fire escapes.

The Ringer adds a push away from walls and no penalty for falling [S6].

**Control over pure momentum.** Releases tuned to fixed jump heights felt
"heavy" for nearly two years; free release with fixed gravity fixed it. Faster
in-air turning and strong drag when pulling back let players "stick the
landing" [S4].

**Camera at speed.** The camera is "dragged" by a predicted player position
rather than locked to velocity [S4]. Its pitch follows the swing arc (flatter
on the downswing, exaggerated on the rise) and the hero moves down and then up
the screen during a swing [S4]. Turns add a little roll, limited for motion
sickness [S4]. Field of view and follow distance rise with speed and stay the
same across every move. Per-move "cinematic" cameras muddled the sense of
speed and were dropped [S4]. A FOV bump on each web shot produces a dolly-zoom
effect that the street canyons amplify [S8].

**Gliding in Spider-Man 2.** The Web Wings were designed to work with
swinging, trading speed for height and back, and are meant for low areas like
Queens [S14]. Benavidez says the wind tunnels were broken into pieces rather
than one tunnel across the city. You ride one, get thrown out, catch an
updraft, then swing [S15]. The first deploy input (hold the shoulder buttons
and press Triangle) was "clunky" in playtests. A single tap made players use
the wings far more [S16].

## 5. What critics and players said

Swinging was praised as "a masterclass in movement", while the repeated crime
types gave "little motivation to explore" [S20]. Engadget wanted more interiors
to enter [S19]. Ruskin says that background pedestrians alone did not make
players want to spend time on the street. Insomniac added interactions late,
turning one pedestrian into a full AI every 30 seconds, and says it "should have
started on this sooner" [S3]. For Spider-Man 2, Game Informer found Brooklyn
bland and Queens the most characterful, best seen on foot [S18]. Complex called
the wind currents good for crossing the map, but found swinging "usually
preferable" to gliding [S21]. Insomniac's own usability tests found the first
swing build left players feeling they lacked control, even though it worked "as
intended" [S4].

## 6. Lessons for Nine Dragon

1. **Generate grapple markup from the same generator as the geometry.**
   Wrap each mass in box volumes and bundle anchor points into the sign, mast
   and balcony prefabs. Pick the target by scoring candidates on stick
   intent, ideal slope, ideal length and a corner bonus, then confirm with
   one raycast. Do not scan with raycasts. Evidence: [S4]. On a phone,
   scoring a few dozen cached volumes is cheaper than many raycasts
   (inference).
2. **Make the gaps narrower than the line.** Insomniac narrowed streets to
   keep anchors high and steep [S6], and its lines often exceed 50 m [S4].
   For the cube, cut many canyons, light-wells and shafts of about 15 to 40 m,
   with anchors overhead, rather than one huge round void (inference). The
   Dragon's Throat looks like the Central Park problem (inference): open
   space with nothing overhead, which Insomniac resized in tests and gave
   tree and lamp-post anchors [S7].
3. **Give each height band its own movement.** Manhattan's districts give
   wide high swings in the Financial District, street-following in Hell's
   Kitchen, and tree anchors in the park [S7]. Low areas are handed to
   gliding [S14]. Bands in the stack should differ in the same way, with
   dense grapple canyons, open atria for gliding and vertical freefall
   shafts, instead of nine identical slabs (inference).
4. **Build glide routes in pieces that hand back to the grapple.** Wind
   tunnels were broken up so that a tunnel feeds an updraft, which feeds a
   swing [S15]. Umbrella updraft shafts should end near anchor-rich walls
   (inference).
5. **Ship the invisible assists.** Offset the pivot from walls, raise the
   pivot above edges, shorten the line to clear obstacles, keep the player
   off the floor, fix short corner wall-runs, and add a vault and
   mantle-over-edge move [S4]. A dense megablock full of balconies and pipes
   will need all of them (inference). Treat "no line" as better than a bad
   line [S4].
6. **Set streaming cells and speed caps together.** Insomniac derived its
   tile size and load policy from hero speed and capped speed to match [S3]
   [S4]. In three.js, use 3D cells (say 64 m cubes) loaded ahead along the
   velocity. Keep the whole cube as an always-loaded low-detail shell and
   draw far props as lightweight instanced records, as with the "low-res
   zone" and the hibernated objects [S3] (inference for our sizes). Cap
   freefall and glide speed to what the cells can load.
7. **Fake interiors with a shader.** Use interior mapping (one box-room
   ray per pixel, a room atlas chosen by window ID) for a megablock with
   millions of windows [S11][S12]. Bake lighting into the room atlas rather
   than shadowing rooms [S12]. Avoid corner rooms and close-up views [S11].
8. **One camera model for every move.** Field of view and follow distance
   should rise with speed, pitch should follow the arc, roll should be small,
   and the camera should be dragged rather than locked to velocity [S4].
   This matters most on a small phone screen, where speed cues are all
   there is (inference).
9. **Procedural first pass, hand-authored landmarks, tags and validation.**
   Lock the high-dependency layers (the core, the main shafts) early. Tag
   generated content and keep a validation scan that flags anchors inside
   walls or floating [S1][S2].
10. **Give the floor of every band a reason to stop.** Background crowds were
    not enough to keep players on the street, and repeated activities wore
    thin [S3][S20]. Each band needs places and interactions worth landing
    for, not just a surface to cross (inference).

**Avoid:** one big round void (lesson 2). Uniform heights with nothing above
the player: Queens needed wings because it had few tall buildings [S14].
Long straight sightlines that defeat streaming [S3]. A different camera for
each move [S4]. Content that exists only to be crossed [S18][S20].

**Not found:** the content of Jason Hickey's environment-art talk, Santiago's
and Sheahan's GDC 2024 slides, any Insomniac statement on using landmarks for
wayfinding, Spider-Man 2 streaming figures, and official confirmation of the
2018 interior technique.

## Sources

- [S1] Santiago, "Procedurally Crafting Manhattan for Marvel's Spider-Man",
  GDC 2019 slides:
  https://media.gdcvault.com/gdc2019/presentations/santiago_david_procedurally_crafting_manhattan.pdf
  (Vault: https://gdcvault.com/play/1025765)
- [S2] Santiago, "Procedural System Assisted Authoring of Open-World Content
  for Marvel's Spider-Man", SIGGRAPH 2019:
  https://history.siggraph.org/wp-content/uploads/2022/09/2019-Talks-Santiago_Procedural-System-Assisted-Authoring.pdf
- [S3] Ruskin, "Marvel's Spider-Man: A Technical Postmortem", GDC 2019
  slides, linked from
  http://web.archive.org/web/20200823225217/http://crashworks.org/gdc19/
  (Vault: https://www.gdcvault.com/play/1026496/-Marvel-s-Spider-Man)
- [S4] Sheahan, "Concrete Jungle Gym: Building Traversal in Marvel's
  Spider-Man", GDC 2019 slides with notes:
  https://media.gdcvault.com/gdc2019/presentations/Sheahan_Doug_ConcreteJungleGym.pdf
  (video: https://www.youtube.com/watch?v=OEaGEaCUq3g)
- [S5] PlayStation Blog, "Insomniac Interview: The Tech Behind Marvel's
  Spider-Man":
  https://blog.playstation.com/2018/09/06/insomniac-interview-the-tech-behind-marvels-spider-man
- [S6] The Ringer, "How Marvel's Spider-Man Has Captivated the Masses":
  https://theringer.com/2018/9/24/17895602/marvels-spider-man-swing-success
- [S7] Game Developer, "Making Insomniac's Spider-Man do what a spider can":
  https://www.gamedeveloper.com/design/making-insomniac-s-i-spider-man-i-do-what-a-spider-can
- [S8] Siraudin, "The almost unintentional dolly of Insomniac's Spidercam":
  https://jbsiraudin.github.io/blog/spiderman-dolly/
- [S9] Halperin, Santiago, Bezrati, "Spider-Man IG-Impostors", SIGGRAPH Asia
  2018:
  https://sa2018.siggraph.org/en/attendees/technical-briefs/session/184/details.htm
- [S10] 80 Level, "Spider-Man: a deep dive into the look creation of
  Manhattan":
  https://80.lv/articles/spider-man-a-deep-dive-into-the-look-creation-of-manhattan
- [S11] van Dongen, "Interior Mapping: real rooms without geometry":
  https://joostdevblog.blogspot.com/2018/09/interior-mapping-real-rooms-without.html
- [S12] Digital Foundry tech interview, Spider-Man 2 (unofficial repost):
  https://gamernet.pages.dev/posts/inside-marvels-spider-man-2-the-digital-foundry-tech-interview
- [S13] "Insomniac Tells Us How Spider-Man 2's New York Got Bigger And
  Better":
  https://www.yahoo.com/lifestyle/insomniac-tells-us-spider-man-095420586.html
- [S14] PlayStation, "What's new in Marvel's Spider-Man 2":
  https://www.playstation.com/en-vn/games/marvels-spider-man-2/whats-new-in-marvels-spider-man-2/
- [S15] Kotaku Australia, Benavidez on wind tunnels (read via a search
  excerpt; the page returned 404 when fetched):
  https://www.kotaku.com.au/?p=1335453
- [S16] Game Developer, "How Spider-Man 2's traversal physics sling a faster
  superhero fantasy":
  https://www.gamedeveloper.com/programming/how-spider-man-2-s-traversal-physics-sling-a-faster-superhero-fantasy
- [S17] Artdaily, "Spider-Man 2's New York is a web of skyscrapers and
  brownstones":
  https://artdaily.com/news/162146/Spider-Man-2-s-New-York-is-a-web-of-skyscrapers-and-brownstones
- [S18] Game Informer, "How Insomniac updated New York City in Spider-Man 2":
  https://www.gameinformer.com/2023/10/20/how-insomniac-updated-new-york-city-in-spider-man-2
- [S19] Engadget, "New York shines in Sony's new Spider-Man game":
  https://www.engadget.com/2018-09-07-spider-man-ps4-game-new-york-city.html
- [S20] The Next Web review:
  https://thenextweb.com/news/marvels-spider-man-is-a-web-slinging-good-time-with-one-annoying-flaw
- [S21] Complex, Spider-Man 2 review:
  https://www.complex.com/pop-culture/a/kevin-wong/marvel-spider-man-2-review
- [S23] GDC Vault, Santiago, "Procedural Tool Development for Marvel's
  Spider-Man 2" (2024):
  https://gdcvault.com/play/1034803/Technical-Artist-Summit-Procedural-Tool
- [S24] Game Developer, Halperin procedural lighting tools video:
  https://gamedeveloper.com/programming/video-dive-into-i-marvel-s-spider-man-i-procedural-lighting-tools
- [S25] GDC 2024 schedule, Sheahan, "Higher, Faster, Farther":
  https://schedule.gdconf.com/session/higher-faster-farther-evolving-traversal-in-marvels-spider-man-2/900249
