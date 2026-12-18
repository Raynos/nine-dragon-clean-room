# Stray: how the vertical city was built

Research for the Nine Dragon Stack redesign. Stray (BlueTwelve Studio /
Annapurna Interactive, 2022, Unreal Engine 4) is the best-known shipped game
built directly on Kowloon Walled City. Every factual claim is linked. My own
reasoning is marked "(inference)". Where I could not find something, I say so.

A note on sources: the studio's main primary interview, Unreal Engine's
"28 people and two cats" [S1], is behind a bot wall and could not be read in
full; its quotes here come via search excerpts and outlets quoting it. The
richest source on the spatial design turned out to be an academic paper by
Khalili and Ma [S2]. They rebuilt the game's spaces with a free camera and
interviewed the co-founder Viv in 2023. No GDC talk, postmortem or art book on
Stray's level design turned up in searches; the only GDC-hosted items are
student narrative reviews [S3].

## 1. World structure

**A sealed vertical pocket, not an open world.** The cat starts outside,
misses a jump and falls into an abyss that leads to the Walled City, where
"there is no sky but only a hermetically sealed ceiling" [S2]. The "stars" seen
from the streets are rings of lights on the underside of that roof [S4]. The
city is always at night, yet never short of light from neon and fluorescents
[S5]. The ending opens the roof, and the cat climbs out to the surface [S6].
So real sky shows up only twice: at the start (above, out of reach) and at the
end (the reward). Everything in between is lit artificially (inference from
[S2], [S4], [S6]).

**Chapters with a few dense hubs.** The game is a run of mostly linear
chapters broken up by a small number of dense, open hub areas [S7]. The
named hubs are the Slums, Antvillage and Midtown, which reviewers call
"fairly large sandboxes" [S7]. Kotaku described Midtown as a larger, more
developed place that feels like a working city, and Antvillage as a retreat
whose architecture tells as much story as its people [S8]. Linear chapters
such as Dead City, Rooftops and the sewers sit between them. Dead City comes
just after the "Inside the Wall" opener [S9]. The Rooftops chapter is its own
level, reached after the first visit to the Slums [S10].

**Layering inside a hub.** In the Slums, vending machines, air conditioners
and rusted pipes link the streets to "a separate rooftop world above" [S11].
Antvillage, shown in previews as "End Village" (that it is the same place is
my inference; Wikipedia cites the same Engadget preview for Antvillage's
vertical design [S12]), is a community on a sea of trash in an abandoned
reservoir. It has a makeshift tower rising from the debris and dangling
buckets used as lifts [S13]. The producer, Swann Martin-Raget, said it shows
how the cat shapes level design "in terms of verticality" [S13]. Wikipedia
says Antvillage let the team experiment with vertical design and give several
path options [S12].

**Quests that bounce vertically.** Khalili and Ma mapped the fetch quests in
the Slums and Midtown. They found that quests run on a "constantly
ascending-descending vertical pattern", with "ping-pong" moves between floors
of different buildings in a very compact patch of city [S2]. Viv told them the
team deliberately sent the cat to one apartment in one tower, then a first
floor in another district, then a third floor elsewhere, with encounters in
between [S2]. In one two-to-three-minute Dead City route, the cat's path
switches from one wall to the opposite wall 11 times [S2]. The authors say
platforming works at three scales: urban, building and interior [S2].

**Knowing where you are: no map, signs in sightlines, repetition.** Stray has
no map or other navigation tool. The camera stays one to three metres from the
cat [S2]. Viv said "urban signs" and "lighting" were how the designers made the
spatial puzzles solvable [S2]. In one quest, a blue emoji neon sign is placed so
that it is in the camera's sightline as the player leaves each apartment
[S2]. In a chase, red-lit alleys are dead ends and blue-lit alleys continue
[S2]. Previews noted crates and ledges marked with yellow splotches and
graffiti arrows that blend into the scenery [S13]. PC Gamer says neon signs
point toward objectives [S14]. Viv also described deliberate repetition: the
cat is sent through the same Slums and Dead City alleys again and again so
the player learns them "subliminally" and can find the way "almost blindly"
[S2].

**Not found:** published map sizes, metre heights for the hubs, or how many
height bands a hub has. Fan maps exist for the Slums, but their author admits
some errors [S10].

## 2. How they built it

**Team and time.** The project started in 2015 as "HK Project", made by two
former Ubisoft Montpellier artists, Koola and Viv [S12]. Annapurna signed it in
2016. Funding was confirmed in 2017, and the team had grown to five by the end
of that year [S12]. At peak the team was about 27 to 28 people, and 18 when the
Unreal interview was done [S1 via S15]. Martin-Raget said they chose to stay a
small team and cut scope to match [S16].

**From one alley outward.** Pre-production began when Viv shared a reference
image of a "claustrophobic laneway" in Kowloon. The two then modelled an alley
in UE4 using freely available cyberpunk assets: rusty air conditioners, metal
rooftops and pipes [S2]. Their early blog posts are graphics tests of an alley
and a hallway [S17]. The cat started as a visual device. Viv says a small
character "who does not belong there" was used to stress the scale of the
space, before it was chosen as the player character [S2]. Viv credited
Blueprints with fast prototyping when the team was "initially just two
artists" [S1 via S15]. Some rooftop staging references the Kowloon photographs
of Greg Girard and Ian Lambot [S2].

**Level design then level art.** A level designer built each layout and level
artists reworked it visually. For example, Dead City's layout was built by
Mathieu Audrain, and its opening was shaped around the cat's falling
cinematic [S18]. The Midtown club layout went through many rounds with the
designer Alexandre Brodu [S19]. Viv said they "had to adapt a lot in terms of
level design" to balance ambition against what was technically possible [S1
via S20]. Martin-Raget described a lot of back-and-forth between designers and
a huge number of playtests with new players [S16].

**Materials over unique meshes.** The artists used tileable materials from
Substance Designer, vertex-blended materials and decals to add grime and
variety to walls and floors. A senior level artist re-textured the whole sewer
level in under a day using vertex-painted dirty variants [S19]. Dorokhov noted
that texturing can replace high-poly modelling for many details. Some props
use a white albedo so the engine can recolour them [S19]. The 80.lv art dump
credits people per area: Midtown, Dead City, Slums, Antvillage, the jail and
the inside of the wall, with neon signs and pipes as separate prop work [S21].

**Performance.** Digital Foundry found PS5 and PC nearly identical in visuals.
PC suffered UE4 shader-compilation stutter, with spikes on entering new areas
or doing new actions [S22]. The later Switch port reportedly cut texture
detail and removed effects such as fog and reflections [S23]. **Not found:**
anything on their streaming setup, LOD rules, modular kit sizes or draw-call
budgets.

## 3. Art direction of density

The founders were drawn to Kowloon's "high density of details and
intricacies" [S19]. They saw it as a cat's playground of passages, hidden paths
and vantage points [S19]. Martin-Raget said the population density made the
building "almost organic" [S24]. The dressing vocabulary is the Kowloon kit:
narrow pipes, bare rafters, antennas, rusty AC units sticking out of walls,
sheet-metal roofs and makeshift bridges between tightly packed buildings [S2].
The interiors are dense with objects and clues [S2]. The look is hazy, dark,
neon-lit alleys with a deliberately run-down, imperfect finish. The colour
contrast of the lighting shifts as the game goes on [S19]. Mist and floating
particles are heavy enough to hide the architecture from a distance [S2].
Midtown's club uses terrazzo and perforated metal over an animated LED "pixel
rain" screen as a key visual [S19].

The signage drew criticism. Kotaku's critique, quoting the artist Jessie Lam,
argued that Stray borrows Asian visual texture for exoticism without engaging
with the real city's history. It also questioned who the overlapping signs
and English tags are written for inside the fiction [S25] [S26].

## 4. Traversal and world, shaped together

**Every prop is a route.** Martin-Raget said that in Stray "all the
decorations that are usually just there are largely platforms" [S27]. Adding a
pipe or AC unit creates a new path and viewpoint that needs feedback and has
to stay consistent with the scene. So the sandbox areas had to be kept
compact, carefully designed and heavily tested [S16] [S28].

**Guaranteed jumps.** Early playtesters kept missing jumps, which did not feel
cat-like. So the team dropped classic platforming: a button prompt shows
where the cat can land, and "all the jumps are going to work and you cannot
fall" [S12] [S29]. The challenge moved from judging distance to reading the
space and finding a route [S16].

**Camera drove scale.** An over-the-shoulder camera at cat height kept hitting
clutter and made spaces hard to read. So the team built a hybrid follow camera
that ranges from close-ups to wide shots and from high angles to a worm's-eye
view [S2]. UE4's two-legged character setup caused collision trouble: the head
went through walls and the cat fell off narrow surfaces [S2] [S30].

**Teach, then combine.** Each mechanic is introduced in an isolated, easy
spot: decoying Zurks, an I-beam seesaw, pushing barrels to climb, rotating
platforms. The "Tower" chapter then chains them all at speed [S2].

## 5. What worked and what failed

**Worked.** The Slums is widely called the high point, "Stray's best segment,
by far", for its dense alleys and rooftop layer [S11]. Reviewers praised the
art design, lighting and the cat's movement [S12]. GameSpot said hub
verticality teaches the limits of the cat's jumps and hides cat-only routes
[S31]. Most critics came round to the prompted jumps; Wireframe called them
the right choice [S31]. Critics praised the city's lived-in robot hubs [S14]
[S8].

**Failed.**
- The vertical density does not last. EGM says the game "quickly proceeds to
  close back up", and the second open area is "almost totally flat by
  comparison" [S11]. Another review says the open areas come too rarely in the
  second half [S7].
- Traversability was not always consistent. PC Gamer says the game sometimes
  refuses jumps onto barrels and boxes because they are not on the essential
  path [S14].
- Some critics found the jumps too easy, the puzzles light and the platforming
  choice limited [S12] [S14].
- The signage and setting were criticised as orientalist [S25].
- The PC version stuttered on first entry into areas [S22].

## 6. Lessons for Nine Dragon Stack

1. **Replace the nine slabs with a few dense hub pockets at different heights,
   joined by tighter connecting routes.** Stray's best-loved space is a compact,
   dense hub, and its reception dropped as later areas flattened out [S7] [S11].
   In a 500 m cube that could mean 3 to 5 hubs of maybe 60 to 120 m across,
   stacked off-axis, with shafts, ducts, lift runs and the monorail between
   them, so no single floor plane spans the cube (inference).

2. **Every dressing prop is a traversal affordance, under one visible rule.**
   Stray's AC units, pipes and vending machines are its platforms [S27] [S2].
   For us, AC units, sign frames, pipe brackets and laundry poles should be the
   grapple and landing points. Mark them with one consistent material or
   colour cue, as Stray used yellow splotches [S13]. Never leave a solid-looking
   prop that refuses the player for no reason, the flaw PC Gamer flagged [S14]
   (inference applied to our grapple).

3. **Build each hub as street plus roof-world, not as floors.** The Slums links
   the street to "a separate rooftop world above" through stacked clutter
   [S11]. Interleave these two-layer bands at different heights in the cube, so
   one band's roofs are the next band's street. That is the Chongqing "ground
   depends on where you came in" effect (inference).

4. **Make quests travel vertically and return.** Stray's errands ping-pong
   between floors of different towers [S2], and repetition makes routes known
   "almost blindly" [S2]. Send players through one or two signature vertical
   routes many times instead of carving a single big central hole (inference).

5. **Use signs and light in the sightline as altitude cues.** Stray places a
   lit sign in the camera's view at each exit, and colour-codes alleys for
   go or dead end [S2]. Give each height band its own sign colour or motif, and
   aim one landmark sign at every lift door, shaft lip and monorail stop
   (inference). With a close phone camera, as in Stray's 1 to 3 m [S2], large
   landmarks must sit on axes that this camera actually sees.

6. **Ration the sky and make the crown the reward.** Stray hides the sky,
   fakes stars with ceiling lights and saves the opened roof for the ending
   [S4] [S6]. Black water at the floor and the antenna crown at the top can do
   the same job: mostly enclosed, with brief narrow light wells upward that
   point at the crown (inference).

7. **Forgiving traversal suits phones, but keep the challenge in route-finding.**
   Stray's guaranteed jumps solved missed jumps [S12] [S29], but critics found
   them too easy [S14]. Use snap targets for grapple and glide landings in hubs.
   Keep freefall for marked shafts with a guaranteed safe catch, and let the
   difficulty come from choosing a route [S16] (inference).

8. **Teach each mover alone, then chain them.** Stray introduces each
   mechanic in isolation and combines them all in the Tower chapter [S2]. Give
   the grapple, glide, freefall and lift their own small teaching spots before a
   climb that uses all of them (inference).

9. **Build cheaply and prevent hitches.** Stray's small team used one alley
   test, then design-led layouts, tileable textures, vertex blending and
   decals [S2] [S19]. Its PC version stuttered when shaders first compiled in
   new areas [S22]. In three.js: use shared tiling materials with decals and
   vertex colour for variety, and pre-compile each hub's materials before the
   player reaches it (inference).

**Avoid:** letting density fade after the first hub [S11]; a giant empty void
as the main landmark (Stray's landmarks are small lit signs inside dense
space [S2]; the point about our void is inference); meaningless mixed-script
signage [S25]; and solid-looking clutter that cannot be climbed [S14].

## Sources

- [S1] Unreal Engine, "28 people and two cats: Inside the making of Stray" (bot wall, read via excerpts): https://www.unrealengine.com/en-US/developer-interviews/28-people-and-two-cats-inside-the-making-of-stray
- [S2] Khalili and Ma, "The Architecture of the Video Game Stray (2022)", Edinburgh Architecture Research 38: https://journals.ed.ac.uk/ear/article/download/8958/12261/33110
- [S3] GDC 2024 narrative review paper on Stray: https://media.gdcvault.com/gdc2024/GNR/Papers/Amari+O+-+Stray+Game+Narrative+Review+(for+GDC+2024).pdf
- [S4] TV Tropes, Stray: https://tvtropes.org/pmwiki/pmwiki.php/VideoGame/Stray
- [S5] Everand (magazine review of Stray): https://www.everand.com/article/603807751/Stray
- [S6] Sportskeeda on Kowloon and Stray: https://sportskeeda.com/esports/kowloon-walled-city-exploring-city-darkness-inspired-stray-s-cyberpunk-world
- [S7] Review roundup via search (Twinfinite, PlayStationTrophies et al.): https://twinfinite.net/2022/07/stray-review/ and https://www.playstationtrophies.org/game/stray/review/
- [S8] Kotaku, Slums/Midtown/Antvillage piece (read via excerpts): https://kotaku.com/stray-cat-slums-midtown-city-world-ps5-pc-architecture-1849330805
- [S9] Push Square, Dead City guide: https://pushsquare.com/guides/stray-dead-city
- [S10] Gamer Guides rooftops walkthrough and fan Slums map: https://www.gamerguides.com/stray/guide/walkthroughs/areas/rooftops-walkthrough and https://www.yekbot.com/stray-the-slums-map/
- [S11] EGM review: https://egmnow.com/stray-review/
- [S12] Wikipedia, Stray: https://en.wikipedia.org/wiki/Stray_(video_game)
- [S13] Engadget preview: https://www.engadget.com/stray-preview-cat-game-ps5-ps4-pc-160025422.html
- [S14] PC Gamer review: https://www.pcgamer.com/stray-review/
- [S15] Search excerpts of S1 (team size, Blueprints quote), Unreal Engine LinkedIn post: https://www.linkedin.com/posts/unreal-engine-for-design-visualization_28-people-and-two-cats-inside-the-making-activity-6968270287205257216-XRxL
- [S16] Screen Rant interview with Swann Martin-Raget: https://screenrant.com/swann-martin-raget-interview-stray/
- [S17] HK Project dev blog: http://hk-devblog.com/
- [S18] Kime Honma ArtStation, Dead City (read via search excerpt): https://cookime.artstation.com/projects/Rn0D8W
- [S19] Game Developer / Substance, "Stray: Giving character to a futuristic city": https://gamedeveloper.com/art/stray-giving-character-to-a-futuristic-city
- [S20] Search excerpt quoting S1 on level-design compromise (via Wikipedia and press summaries): https://en.wikipedia.org/wiki/Stray_(video_game)
- [S21] 80.lv art dump: https://80.lv/articles/art-dump-a-behind-the-scenes-look-at-stray/
- [S22] PlayStation LifeStyle on Digital Foundry's analysis: https://www.playstationlifestyle.net/?p=869533
- [S23] Switch port impressions (Gaming Trend, Nintendo Life): https://gamingtrend.com/impressions/stray-on-switch-2-is-paw-some/ and https://www.nintendolife.com/reviews/switch-eshop/stray
- [S24] Inverse interview with Martin-Raget: https://www.inverse.com/gaming/stray-cat-game-robots-interview
- [S25] Kotaku, orientalism critique (read via excerpts): https://kotaku.com/stray-game-annapurna-interactive-cat-cyberpunk-1849328820
- [S26] TechRadar on Kowloon and Stray; search excerpts tie Jessie Lam's critique to this cluster of coverage (exact page not verified): https://www.techradar.com/features/the-latest-playstation-exclusive-is-a-tribute-to-the-wildest-city-on-earth
- [S27] Gaming Bible preview: https://www.gamingbible.com/features/stray-preview-embrace-your-inner-cat-by-being-as-annoying-as-possible-20220603
- [S28] DualShockers, making-of facts: https://www.dualshockers.com/things-you-never-knew-about-stray/
- [S29] TechRadar feature: https://techradar.com/features/stray-exclusive-how-the-devs-made-the-most-relatable-cat-game-of-all-time
- [S30] TechTimes on HK Project: https://www.techtimes.com/articles/157103/20160509/welcome-to-hk-an-adventure-dystopian-game-starring-a-cat.htm
- [S31] GameSpot and Wireframe reviews (via search excerpts): https://gamespot.com/videos/stray-video-review/2300-6458919/ and https://wireframe.raspberrypi.com/articles/stray-review-this-cat-knows-where-its-at
