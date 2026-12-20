# The Ascent: how the vertical city was built

Research for the Nine Dragon Stack redesign. Every factual claim has a
numbered source (see Sources at the end). "(inference)" marks our own
reading, not something a source says. Where a primary source could not be
reached, the report says so.

**Source caveats.** The best primary source is Tor Frick's GDC 2022 talk,
"Building the World of 'The Ascent'" [S1]. It was read in full from the
YouTube auto-captions, and the timestamps below refer to it. The Unreal
Engine developer interview [S6] and the TechRaptor world interview [S26]
blocked fetching (HTTP 403), so their points come only from search-engine
summaries and are flagged. ArtStation blocked fetching too. No artist's
level-art breakdown could be read, only search summaries of credit posts.
No source gives the number of tiers or their heights in metres, and none
documents a colour palette per district.

## 0. Short version

The Ascent's arcology is one giant building used as a whole city. Its
layers run from pipe networks and machine halls at the bottom up to a
cloud layer where the rich live [S5][S8]. In play it is a stack of
separate places joined by lifts. The train only runs within a tier, and
there is no fast travel between floors [S17][S20][S21]. The city reads as
dense and continuous mostly because of what the camera sees *beyond* the
walkable floor. Each play space sits at the edge of a deep "concrete
valley" full of moving traffic, crowds on balconies, blimps, volumetric
light and billboards [S1 34:00–39:00][S14][S15]. Critics loved the look
and attacked the navigation. The map gives no sense of elevation, and
players kept looking for things on the wrong floor
[S17][S18][S19]. So the continuity is visual, not navigational
(inference). That is the part Nine Dragon should copy, and the part it
must do better.

## 1. World structure

**A city inside one building, stratified by wealth.** Frick says the world
is a megacity of corporate arcologies, each "a city in its own right". The
player's arcology runs from machine halls and pipe networks below up to a
cloud layer where the wealthy live [S5]. The developers chose an
arcology, "a giant building that's an entire city", because it let them
set the size of the world without invisible walls [S8]. Players start in
the "maintenance tier, far down in the arcology" and climb as they level
up, which is where the title comes from [S8]. Game Rant says moving
between tiers feels like "visiting a whole new place" [S9].

**The named strata.** These are bottom to top. Only the wiki's in-game
descriptions give positions, and no source gives heights.
- **Deepstink:** the "subsurface levels", where "vast pipe networks"
  disappear into the dark abyss below the arcology. Ferals there feed
  on what falls from above [S22].
- **The Warrens:** according to a search summary of the wiki, the lowest
  officially inhabited levels, with dense habitation blocks grown onto
  the structure and fumes rising from the Deepstink just below [S24].
- **Cluster 13:** a hub that grew up around the admin offices of a
  "Stack Cluster" of habitation stacks, with shops, a club and a
  restaurant [S25].
- **Highstreet and the middle districts:** the first big skyline view
  (see below) [S15].
- **The Pinnacle:** the top levels reach "above the perpetual cloud
  layer". It is the only place where residents get real sunlight [S23].

**Up and down links.** One reviewer counts "several layers, with
staircases and lifts" [S18]. A guide says you "won't be able to move
between tiers without the help of elevators". In the Warrens, one lift
goes up to Highstreet and another down to the Deepstink [S20]. The train
(metro) is free but runs only between stations on the same tier
[S20][S21]. Taxis cost 1,000 credits, unlock mid-story and need you to be
out of combat [S20]. Windows Central said that in story beats that send
you from the top to the bottom, "you can't fast travel between floors"
and must walk to the lifts, which it called "incredibly laborious"
[S17]. Frick says the whole game is "completely seamless", with no
loading screens apart from train and taxi fast travel [S10].

**Depth below, height above.** Frick told Wireframe that from such a high
camera "the only choice was to use depth" to show a dense, living city.
Because the camera is zoomed out, the team "need[s] to use bigger
brush-strokes", and it cannot rely on far-off landmarks to guide the
player. Sometimes the camera pulls back for scale or moves in for street
detail [S5]. GamesRadar describes the camera sometimes reeling in "from
the sky" toward distant smoke and gears [S16]. Windows Central says the
"vertical world design gives you a persistent view of the wider world"
despite the fixed camera [S17]. According to a search summary, TechRaptor
quotes Frick as saying they "use verticality in a very deliberate way
that really shows a huge world" [S26].

**The reveal moment.** PC Gamer singles out the first visit to Highstreet.
After hours in the grim lower levels, "suddenly you find yourself gazing
across a misty valley of skyscrapers and neon billboards". The game
"repeats this trick several more times" [S15].

**Sky.** There is almost none. Frick: "we have artificial light at all
times, there's almost no sunlight", and no skylight was used so that
areas could feel different [S1 40:40]. Sunlight is a story privilege of
the very top [S23].

## 2. How they built it

**Team and time.** The team was 11 people [S1 01:40][S7], or 12 in one
interview [S11], and the studio was about four years old at GDC 2022
[S1 02:00]. Art started with one artist (Frick) and peaked at four,
counting tech art and VFX, with **no concept artists at all**
[S1 02:30–03:00]. Outside studio Tuatara helped with VFX: weather, rain,
steam and smoke [S28]. A search summary of one principal artist's credit
post lists asset creation, level building, set dressing, lighting and
post-processing for one location [S27], so artists seem to have owned
whole areas end to end (inference). The creative director told GamingBolt
the goal was a world that feels "handcrafted and lived in, as opposed to
just being large" [S13]. Arcade Berg notes they often
have "a lot of stuff on screen at the same time" [S12].

**One texture for the whole world.** Frick names three challenges: a fast
pipeline, a dirty "lived-in" style, and assembling a large world with
"very, very high asset density" [S1 03:00–04:00]. The answer was
"simplicity and limitations" [S1 05:00]:
- Poly density and detail were capped to suit the zoomed-out camera
  [S1 10:50–11:30].
- Every hard-surface object in the game uses one shared trim sheet
  with baked kitbash bits packed in, and one shader. Assets are
  mid-poly with weighted normals, and there are no high-to-low bakes
  [S1 08:30–13:00].
- Colour comes from UV offsets used as masks, UDIM-style, with no
  extra textures. The shader has a hard limit of **three colours and
  three metals**, and assets are designed around primary, secondary and
  tertiary colours [S1 13:40–20:00][S2].
- Dirt is layered. Trim-sheet masks come first, then vertex colours
  baked from AO and convexity, then the baked lightmap AO, which puts
  grime under crates and behind pipes with no hand painting
  [S1 15:00–17:30].
- Chains of Unreal material instances let one area's dirt or colour
  balance be retuned "with just a few sliders". The same models turn
  into a clean data core or a filthy sewer [S1 21:00–22:30].
- The texture pool on console was 400 MB, and less than 100 MB of it
  was actual textures [S1 20:20].
- Result: more than 8,000 assets, about three per artist per day. The
  biggest set pieces took about three days [S1 25:30].
- An accident: kitbashed details scaled to half size "looks better", so
  detail went past the planned cap [S1 24:40–25:30].

**Procedural dressing tools (Houdini).** The tools were aimed at boring
jobs, not at grand systems [S1 26:30]:
- A pipe-set generator built 34 modules from one profile. A spline tool
  inside Unreal then laid them out [S3][S1 27:30–29:00]. Frick says that
  once pipes were painless to place, artists placed far more of them.
- **NG_Room_Maker** adds and subtracts "blockout boxes" and fills them
  with modules, stacked layer by layer "like a cake". It then adds
  debris, cables and decals. Much of the sewer dressing is these boxes
  [S4][S1 29:00].
- Four or five small cable tools: draped on the ground, wall to wall,
  and so on [S1 30:30].
- A text-to-mesh-decal tool and a sign tool that output neon letters,
  plastic and handmade signs, and blinking animated signs, all typed
  straight into the editor [S1 31:30–33:00].
- Destruction is baked animation, picked by hit direction. This works
  because the game is "essentially taking place in a two-dimensional
  plane" [S1 29:30].

The Unreal interview adds, according to a search summary, that "an
extensive set of environment Blueprints" let the team build and populate
areas without starting from scratch each time [S6].

**Lighting and performance.** The base is baked: large hand-placed static
lights give a soft pass, and small dynamic spotlights add the
high-fidelity accents [S1 40:40, 50:30]. Reflection probes are "the real
heroes". They were hand-placed where they look good, for example over a
puddle, at 64×64, "maxed out" in number, with intensity "not physically
correct" [S1 41:30–43:00, 51:30]. Draw calls and streaming were the main
problems [S1 40:00]. The fixes:
- A 2K lightmap atlas packs more meshes onto one lightmap, which allows
  more auto-instancing and cut draw calls by 10% [S1 43:00].
- The "Blade Runner" volumetric fog is baked. Density volumes thin it
  out in vistas up to 100 m into the background, and an extra mip cut
  its memory from 150 MB to 40 MB [S1 44:00–45:00].
- A distance fade on every light, so lights fade at the screen edge, was
  "the single biggest optimization" [S1 45:00–46:00].
- Shadows were switched off per light, per platform, by hand [S1 46:00].

## 3. Art direction of density

**Vistas must move.** Frick's key point: high-fidelity vistas "still felt
pretty dead". The team added NPCs on balconies, gave them bigger waving
animations, and then added walkers on splines. That made the city feel
"completely dead where you are", with everyone in the background. So
they put AI crowds into the playable space as **set dressing**, staged by
the artists: "here are the hobos", "the guys in the cafe"
[S1 34:30–36:30]. Frick told Wccftech that the city needed many moving
parts so it would not be a "fancy static backdrop" [S11].

**Screens that light the world.** Many ads were packed into one movie
texture and scrolled in UV space. Each one's average colour was exported
as a CSV that animates a real light. So billboards and passing blimps
cast changing coloured light, and the same curves flicker in windows to
suggest TVs [S1 36:30–39:00].

**Layered variety.** There are three kinds of traffic and five kinds of
"random spinny moving bits". Frick says "the variety ... is the key"
[S1 39:00].

**What players see.** Reviewers describe "cavernous concrete valleys"
with streams of flying cars and huge billboards. They mention "mountains
of trash, grimy apartments visible through dirty windows" and bots fixing
street lights [S14][S15]. Interiors such as Coder's Cove are crammed with
monitors, cables and graffiti [S14]. PC Gamer explicitly compares the city
to Kowloon Walled City crossed with Akira's Neo-Tokyo [S14][S15].

**Colour.** The only rule we found is the three-colour, three-metal limit
per asset [S1 19:00]. Frick credits it with removing "visual noise" from
a busy game [S1 46:30]. Each area's lighting mood comes from local light,
not a skylight [S1 40:40]. PC Gamer says the "aesthetic and vibe" change
as you climb [S15]. No per-district palette document was found.

## 4. Traversal vs backdrop

In play, the walkable world is a ground plane per area with cover blocks
[S30]. Frick calls it "essentially ... a two-dimensional plane"
[S1 29:30]. The vertical city is mostly something you look at: vistas
reach about 100 m back [S1 44:00]. PC Gamer: the Arcology is "really just
a beautifully designed backdrop for a fast-paced shooter" [S15].
GamesRadar: "a beautiful, hollow thing", like "an expertly-crafted film
set" whose crowds "pop in and out" and barely react [S16]. Each floor
splits into several areas linked by lifts [S20]. A free-camera mod showed
that the ground-level detail holds up close, down to rain ripples [S29].

## 5. What worked and what failed

**Worked.** Critics agree on the setting and density. It is "obscene with
detail" [S14], "one of the best-looking games of the generation" with
"jaw-dropping 3D vistas" [S17], and more believable than Night City
[S15]. Each tier feels like a new place [S9][S15]. There are no loading
screens [S10].

**Failed.**
- *Map and elevation.* Map tools are "generally awful": quest markers
  "lead to nowhere, without indicating elevation" [S17]. One reviewer
  often thought they were at a location that "was actually on the floor
  below/above me" [S18]. A Steam thread says the map's markers float on
  vertical lines with no height cue, and that the map does not show
  stairs, lifts, gates or which ground is walkable. Players asked for
  colour-coded floors [S19].
- *Hub clutter.* Hubs are "truly disorienting – noisy with visual and
  audio cues" [S16].
- *Backtracking.* Slow movement and poor markers lead to "needless
  backtracking" [S16]. Respawning enemies on long walks are "gruelling",
  and the metro and taxi help only partly [S14]. Walking to lifts
  between floors is "laborious" [S17].
- *Life is shallow.* NPCs barely react to the player [S16].
- *Frick's own verdict.* The team spent too much on quantity over
  quality. The asset pipeline was disciplined, but the world-life work
  was "very reactive": "not enough, adding more stuff" [S1 48:30–50:00].

## 6. Lessons for Nine Dragon (500 m cube)

**Why The Ascent's tiers don't read as slabs, and why ours did
(inference).** The Ascent never shows a tier as a floor. The camera looks
down into a narrow canyon whose walls, vistas and lights fill the frame,
and each tier has its own lighting and props [S1][S5][S15]. Our nine
54 m slabs show their flat undersides and edges, and they repeat. One big
round hole shows one view, while The Ascent uses many framed glimpses.
What The Ascent does *not* solve is moving between floors as one
continuous route. There it fails [S17][S19]. Nine Dragon's grapple,
glide and freefall are the chance to fix that.

1. **Make canyons, not floors.** Replace the full-width slabs with many
   narrow, irregular voids (light wells, alleys, shafts) cut through one
   solid mass. Walkable ground is ledges, bridges and terraces on the
   canyon walls. Every play spot should have built mass rising on two
   or more sides and something visible below. Basis: "the only choice
   was to use depth" [S5], and the "concrete valleys" [S14].
   (inference)
2. **Stage reveal balconies.** Build 4–6 designed spots where a tight
   route opens onto a long view across or down the cube, like the
   Highstreet "misty valley". Put one at each change of stratum [S15].
3. **Animate the far layers.** On a budget, imitate Frick's order of
   fixes [S1 34:30–39:00]:
   - InstancedMesh crowds on balconies, with an exaggerated idle sway.
   - Spline walkers in the far layer.
   - Three kinds of instanced traffic or drones on curves.
   - Ad screens from one atlas texture scrolled by UV.
   - A precomputed average colour per ad driving one cheap light or
     emissive tint.

   Then stage crowds *in the playable space* as set dressing.
4. **One atlas, one material, three colours.** One trim-sheet atlas for
   all hard-surface kit. Choose colour and metal per vertex or by UV
   offset, with at most three colours and three metals. Bake AO and
   convexity dirt into vertex colours. This gives few materials, so
   instancing and merging work on phones [S1 11:00–22:00].
5. **Write generators for the boring things.** Build spline pipe and
   cable placers from module sets, text-to-sign meshes with neon
   blink, and a box-union "room maker" that stacks modules "like a
   cake" to grow habitation onto the structure [S1 26:30–33:00][S3][S4].
   The density comes from the tools, not from hand placement.
6. **Light the cube from inside.** Below the crown, assume no sky. Use
   a baked or vertex-lit soft base, plus a few dynamic local lights with
   a distance and screen-edge fade (The Ascent's biggest win). Give wet
   floors a small cube or env map per area instead of real reflections
   [S1 40:40–46:00]. Sun only at the antenna crown, above a smog layer,
   as the Pinnacle's reward [S23].
7. **Each stratum gets its own lighting and props.** Black-water
   industry, then humid habitation, then market streets, then corporate
   levels, then the crown. Grade lighting, fog and dressing so a
   screenshot tells you the height [S1 21:00][S15][S22][S24].
8. **Make height readable on the map and on screen.** Show the player's
   height and each marker's relative height (above or below), colour by
   floor, and mark lifts, stairs, shafts and grapple points. This is the
   exact complaint in [S17][S18][S19].
9. **Never make vertical travel a chore.** Let the monorail and lifts
   cross strata, and let freefall shafts and grapple routes be the
   quick way down or up. Avoid "walk back to the lift" errands and
   respawning filler on return trips [S14][S17][S20].
10. **Keep the near layer reachable.** The Ascent gets away with a
    painted backdrop because its play is flat [S1 29:30][S15]. A
    third-person grapple game cannot. Whatever is within grapple range
    must be real, walkable geometry, and only the far layer (more than
    about 100 m) should be cheap impostors [S1 44:00]. (inference)

**Avoid.**
- Hubs so noisy that players can't find a vendor [S16].
- Detail spread as an even fog everywhere instead of placed for reveals
  and routes (Frick's "quantity over quality") [S1 48:30].
- Crowds that pop in and ignore the player [S16].
- Repeated slabs with the same lighting: the tier change has to *look*
  different [S9][S15]. (inference)

## Sources

- [S1] Tor Frick, "Building the World of 'The Ascent'", GDC 2022 talk
  (read from YouTube auto-captions):
  https://www.youtube.com/watch?v=FodXp5BkENk
  (Vault: https://gdcvault.com/play/1027800/Building-the-World-of-The)
- [S2] 80.lv, Neon Giant talked about building the world of The Ascent:
  https://80.lv/articles/neon-giant-talked-about-building-the-world-of-the-ascent/
- [S3] 80.lv, A Houdini tool used for pipes in The Ascent:
  https://80.lv/articles/a-houdini-tool-used-for-pipes-in-the-ascent
- [S4] 80.lv, A Houdini tool that helped build the world of The Ascent:
  https://80.lv/articles/a-houdini-tool-that-helped-build-the-world-of-the-ascent
- [S5] Film Stories / Wireframe, Exploring the urban cyberpunk world of
  The Ascent (Frick interview):
  https://filmstories.co.uk/features/exploring-the-urban-cyberpunk-world-of-the-ascent/
- [S6] Unreal Engine, 11-person studio Neon Giant... (403; search
  summaries only):
  https://www.unrealengine.com/en-US/developer-interviews/11-person-studio-neon-giant-delivering-next-gen-passion-project-the-ascent
- [S7] Windows Central, The Ascent interview (Arcade Berg):
  https://www.windowscentral.com/the-ascent-interview
- [S8] Game Rant, The Ascent interview:
  https://gamerant.com/the-ascent-interview/
- [S9] Game Rant, The Ascent cyberpunk game interview:
  https://gamerant.com/the-ascent-cyberpunk-game-interview/
- [S10] GamesRadar, "completely seamless from beginning to end":
  https://www.gamesradar.com/the-ascent-drops-you-into-a-living-breathing-cyberpunk-world-that-is-completely-seamless-from-beginning-to-end/
- [S11] Wccftech, The Ascent Q&A:
  https://wccftech.com/the-ascent-qa-neon-giant-shares-info-on-game-length-crossplay-and-the-games-living-world/
- [S12] Xbox Wire, Inside Xbox Series X Optimized: The Ascent:
  https://news.xbox.com/en-us/2020/06/18/xbox-series-x-the-ascent/
- [S13] GamingBolt, The Ascent interview:
  https://gamingbolt.com/the-ascent-interview-world-progression-story-and-more
- [S14] PC Gamer, The Ascent review:
  https://www.pcgamer.com/the-ascent-review/
- [S15] PC Gamer, The Ascent's cyberpunk metropolis is way cooler than
  Night City:
  https://www.pcgamer.com/the-ascents-cyberpunk-metropolis-is-way-cooler-than-night-city/
- [S16] GamesRadar, The Ascent review:
  https://www.gamesradar.com/the-ascent-review/
- [S17] Windows Central, The Ascent review:
  https://www.windowscentral.com/ascent-review
- [S18] Shacknews, The Ascent review:
  https://www.shacknews.com/article/126111/the-ascent-review-reaching-new-heights
- [S19] Steam discussion on the map:
  https://steamcommunity.com/app/979690/discussions/0/3050611379016753844
- [S20] GameClubz, fast travel guide:
  https://www.gameclubz.com/the-ascent-fast-travel-how-to-use-unlock/
- [S21] GamesFuze, fast travel guide:
  https://gamesfuze.com/guides/the-ascent-how-to-fast-travel-between-areas/
- [S22] Fextralife wiki, DeepStink:
  https://theascent.wiki.fextralife.com/DeepStink
- [S23] Fextralife wiki, The Pinnacle:
  https://theascent.wiki.fextralife.com/The+Pinnacle
- [S24] Fextralife wiki, The Warrens (search summary only):
  https://theascent.wiki.fextralife.com/The+Warrens
- [S25] Fextralife wiki, Cluster 13:
  https://theascent.wiki.fextralife.com/Cluster+13
- [S26] TechRaptor, Neon Giant world interview (403; search summary):
  https://techraptor.net/gaming/features/ascent-neon-giant-world-interview
- [S27] Rajmund Wegner, The Ascent: Cosmodrome (ArtStation; search
  summary only: level building, set dressing and lighting by one
  principal artist): https://www.artstation.com/artwork/Qr90rL
- [S28] Tuatara Games, The Ascent VFX:
  https://tuataragames.com/work/the-ascent
- [S29] PC Gamer, The Ascent's city looks even better in first person:
  https://www.pcgamer.com/the-ascents-cyberpunk-city-looks-even-better-in-first-person/
- [S30] 80.lv, The secrets of game design in The Ascent:
  https://80.lv/articles/the-secrets-of-game-design-in-the-ascent
