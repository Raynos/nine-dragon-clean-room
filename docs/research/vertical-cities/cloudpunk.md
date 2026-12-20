# Cloudpunk: how the vertical city was built

Research for the Nine Dragon Stack redesign. Cloudpunk (ION LANDS, Berlin;
PC April 2020, Unity) is a story game about a night-shift courier who flies a
hover car called a HOVA through Nivalis, a rainy vertical cyberpunk city
[S8]. Every factual claim is linked. My own reasoning is marked
"(inference)". Where I could not find something, I say so.

A note on sources. The best primary source is a TechRaptor interview in which
founder Marko Dieckmann describes the city's layers and structure [S1]. Other
developer sources are an 80.lv interview from 2018 [S2], a GOG interview [S3],
a Game Developer / Game World Observer interview [S4][S5], and a PlayStation
Blog post by the lead writer [S6]. **I found no GDC or Unity talk, devlog
series or postmortem on how the city was built.** Nothing I found describes
its streaming system, LOD setup, render pipeline or fog settings. Those parts
come from reviews, which describe what players see, not how it was made.

The brief calls the tiers "Marrow, Cloud and the Rim/Pinnacle tiers". **I
could not confirm "Rim" or "Pinnacle" as Cloudpunk names.** The names that
are documented are listed below.

## 1. World structure

**Five stacked layers on a structural base.** Dieckmann: "You explore the city
layer by layer", for story reasons. The city is "very vertical, but the
buildings are not floating". Platforms that seem to float actually "are
sitting on top of other buildings". The lower city is made of big concrete
structures with fewer windows that serve as "the foundations for the higher
buildings near the sky". He says there are five layers, plus "numerous smaller
underground areas" [S1]. The Steam store page frames it as running "from the
Marrow below to the spires that pierce the grey clouds high above" [S7]. The
lead writer says the city reaches up into the clouds and down "through the
ocean waves below" [S6].

**Named tiers (community map).** A player-made world-map guide groups the
areas into five bands [S9]:

| Band           | Areas                                          |
|----------------|------------------------------------------------|
| Top levels     | Avalon Heights; Mochi District / Albena Majorus |
| Upper central  | Metro Hub, Midtown, Little China               |
| Lower central  | Gallows Row, Caledon, Ochuba                   |
| Lower levels   | Waterside, Oldtown, The Marrow                 |
| Sub levels     | Hollows, The Ventz                             |

That matches Dieckmann's "five layers" [S1] (inference). The fan wiki (seen
only as a search excerpt, because the page was paywalled) gives a similar
count: 7 major areas, 2 underground zones, and The Spire above the clouds
[S10]. Wikipedia says the richest people live above the clouds in the Spire
[S8].

**Height is class.** The GOG interview mentions the "Ascension Escalator" that
carries the wealthy above the clouds. People in the lower parts of the city
never see the sky [S3]. The bottom is the climate-ruined ocean that the spires
rise out of. Skyscrapers sometimes collapse into it during the story [S12].

**Moving between heights.** Within an area, you fly freely, but only inside a
band of altitude. The story explains the limit as CorpSec flight rules; one
reviewer thinks it is "clearly for loading and performance" [S14]. Another
calls the ceiling "remarkably low", with invisible walls above and below, so
you cannot weave between spires or look down on the city [S15]. To move
between districts you fly into a "traffic tube" while the next area loads
[S14]; on Switch this is a visible load [S20]. On foot, the hubs are often
split into two or three levels joined by "ascenders" (lifts) [S14].

**Depth, sky and fog.** Reviewers describe fog under the skyscrapers as the
city's lower edge [S15], fog in the underground areas [S20], and dark,
"billowing" clouds overhead [S17][S18]. Dieckmann says the clouds are "very
stylized but still shaded in a very interesting way" [S1]. Taken together,
the city is a band of lit towers with a cloud lid above and a fog or ocean
floor below. Real sky shows only in the top tier (inference from [S1][S3][S15]).

## 2. How they built it

**Team and time.** The 2018 interview names five people: Dieckmann plus a
writer, a voxel artist, a composer and a 2D artist [S2]. By release, the
credits list ten voxel artists and three level designers [S8]. Development
took about three years, mostly self-funded, and prototyping was the longest
phase [S4][S5]. The GOG piece says about 2.5 years after the first public
preview in 2017 [S3]. Dieckmann describes "2 years of testing and gameplay
prototyping" spent on two questions: how big the world should be, and how
it should be lit [S1].

**Voxel pipeline.** The team started with low-poly prototypes and moved to
voxels. Assets are modelled in MagicaVoxel, a free editor, and brought into
Unity with an Asset Store importer that Dieckmann changed so it would carry
over MagicaVoxel's material settings [S2]. They chose voxels because they
"allowed us to create game assets very quickly" [S4]. Dieckmann also says
blocky shapes suit cities, since real buildings are mostly blocky [S2].
A later job advert asked a level designer to build "levels and locations
for the game using the studio's existing assets" [S11]. That suggests a
shared kit placed by hand, though no source spells out a modular system
(inference).

**Detail grew with the camera.** Early art was blocky and meant to be seen
from far away. Adding first-person exploration made them put in much more
detail [S3]. The on-foot camera was fixed at launch because the early world
was blockier. A first-person mode came in a patch on 30 May 2020, and
Dieckmann said the next game would plan for it from day one [S4]. A later
"Cockpit Update" added a first-person view while flying (search excerpt only,
[S21]).

**Night as the lighting answer.** "We always wanted to have the game set
during the night," so "windows could be glowing with color." The look mixes
realistic particles with stylised forms, because "a world like this needs
smoke, particle effects etc." [S1].

**Performance and splitting.** The GOG interview names managing the city's
size as the biggest technical obstacle. The team had to cut the city into
parts, and busy hubs with pedestrians, dense ground clutter and passing
traffic were the hardest to keep smooth [S3]. Dieckmann calls the game "very
hungry for CPU and GPU, especially on the Switch" [S4]. A fan VR mod exposes
a `TrafficDensity` setting as the main CPU control [S22]. PC minimum specs are
a GTX 760 / R9 285 with 2 GB of VRAM, and 8 GB of RAM [S7].

## 3. Art direction of density

**Windows as the density signal.** GameSpot: towers "almost recede into
negative space", with facades made of "hundreds of tiny boxes of light" in
pink, yellow and blue. The whole city feels like a huge Lego diorama [S12].
PC Gamer calls the density "remarkable". It lists neon signs, roaming
spotlights, glowing windows, blimps and suspended rail lines [S13]. MP1st says
tiny lit windows with small figures inside made it care about the
residents [S17].

**Rain and neon over darkness.** The writer describes Nivalis as
"neon-streaked and noisy" and "almost always raining", drawing on Shinjuku,
Hong Kong and Seoul [S6]. GameWatcher credits the constant rain and the
neon-against-dark contrast for making the architecture interesting [S15].
The cost is a dark palette that one reviewer found sleep-inducing [S17]
(inference: this is a warning for an ink-wash look that is mostly
blue-grey).

**Structural gradient.** Windowless concrete at the bottom and window-covered
towers at the top [S1]. The weight of the structure tells you where you are
vertically before any sign does (inference).

## 4. Traversal and world together

- **Flying is the default view of the whole city.** On foot, you are limited
  to landing pads and walkable platforms "of varying size and complexity"
  [S17]. You park only at designated spots [S18][S19].
- **Reachable versus backdrop.** You can fly almost anywhere within the
  altitude band [S12][S16]. You walk only where there is a parking zone in
  each district [S12]. Everything else is a fly-past backdrop (inference from
  [S12][S17]).
- **Authored on-foot cameras.** On foot, the camera is locked to set views
  that frame each shot. It zooms in for narrow alleys and drops low to tilt
  up at events in the distance. GameSpot found this better than flying [S12].
- **Fast lanes.** Narrow highways with speed boosts are optional; you can
  shortcut between spires [S12][S16].

## 5. What worked and what failed

**Worked.**
- The look and atmosphere: "stunningly gorgeous" [S12], with remarkable
  density [S13].
- Flying: "a joy" per Destructoid [S8], and the handling was praised
  [S19].
- The framed on-foot shots [S12].
- Each area had its own look, according to one reviewer [S18].
- One reviewer found the hub split and loading a fair trade for density with
  "pop-up-less depth" [S14].

**Failed.**
- **Flat flight band.** The low ceiling makes 3D flight feel like flying on
  one plane [S14][S15].
- **On foot.** Walking was called dull, mechanical and slow. Crossing large
  areas to reach one person was tedious [S15][S19]. Switching between fixed
  cameras was disorienting [S14].
- **Sameness.** Districts "ended up all looking and feeling the same" [S20].
  Clubs, hotels and homes looked too alike, and roads were hard to tell apart
  [S19]. Players got no map and little reason to learn the city [S15].
- **Empty.** "Huge but shallow" [S20]. The courier loop was called slow and
  repetitive [S17].
- **Distance.** On Switch, the draw distance was short and buildings loaded in
  at the last moment [S19][S20]. Even on PC, distant buildings "grow into
  existence" [S17]. Metacritic scores: 73 on PC, 53 on Switch [S8].

## 6. Lessons for Nine Dragon (500 m cube)

1. **Build it as a load-bearing gradient, not slabs.** Nivalis has no
   floating decks: every platform sits on the building below, and the bottom
   is windowless foundation [S1]. Make the lower 150 m solid massing (piers,
   cisterns, sealed blocks) with few openings. Let windows and balconies
   become denser with height. Every walkable deck should visibly rest on
   something underneath (inference).
2. **Use a lit-window grid as the main density signal.** Towers read as dark
   mass made of "hundreds of tiny boxes of light" [S12][S1]. In ink: flat
   ink-black silhouettes with instanced emissive window cells, and neon as
   the only saturated light (inference). Shading is cheap; the light dots do
   the work.
3. **Make fog the floor and clouds the lid.** Fog bounds the bottom [S15],
   clouds bound the top [S17], and the lower city never sees the sky [S3].
   Use height-graded fog over the black water and a cloud band near the
   crown. Show open sky only from the top tier, and use it as the reward
   (inference).
4. **Split into vertically offset hubs joined by connectors.** Nivalis is
   seven or so hubs, each split into 2–3 levels by lifts and joined by
   traffic tubes [S14]. Build 5–7 dense hub volumes at staggered heights and
   positions inside the cube. Join them with shafts, lifts, the monorail and
   grapple lines, and use the connectors as streaming boundaries
   (inference). This is the Chongqing idea: each hub's "ground" is wherever
   you came in.
5. **Do not cap the height.** Cloudpunk's invisible altitude walls were its
   most-criticised spatial flaw [S14][S15]. Freefall down shafts and umbrella
   glide must be able to cross vertical bands, so put streaming budgets on
   the hubs, not on height (inference).
6. **Give each band its own identity, plus landmarks.** Despite good
   intentions, critics found the districts the same [S19][S20]. Give each
   band its own neon hue, signage script, function (market, cistern,
   factory, crown) and one landmark you can see from far away. Make the
   vertical transport spine itself a landmark, like the Ascension Escalator
   [S3] (inference).
7. **Keep walk zones small and full.** Long walks to one NPC were called
   dull [S15][S19]. Keep on-foot spaces tight, packed with detail, and close
   to a lift or grapple point (inference).
8. **Mark clearly what is reachable.** Landing pads made the walkable areas
   legible [S12][S17]. Light the grapple points and walkable ledges in a
   consistent colour, so that everything unlit reads as backdrop (inference).
9. **Use authored camera hints, not locked cameras.** The framed shots were
   loved [S12] and the camera switches were hated [S14]. On a phone: a free
   third-person camera that leans into preset "postcard" framings at vista
   spots and pulls in when you enter an alley (inference).
10. **Hide distance with fog, never with pop-in.** Pop-in and short draw
    distance hurt Cloudpunk on weaker hardware [S17][S19][S20]. Traffic and
    crowds were the main CPU costs [S3][S22]. Fade distant mass into
    silhouettes or impostors inside the fog, and make traffic and crowd
    density a phone-quality setting (inference).

**Avoid:** a flat flight band; districts that differ only in name; long empty
walks; loading tunnels that all look the same; a palette so dark it tires the
player.

## Sources

- [S1] TechRaptor, "ION LANDS on Cloudpunk's Visuals and Worldbuilding" (2020): https://techraptor.net/gaming/features/ion-lands-cloudpunk-visuals-worldbuilding
- [S2] 80.lv, "Cloudpunk: New Voxel Indie Game" (2018): https://80.lv/articles/cloudpunk-new-voxel-indie-game
- [S3] GOG, "Interview: Cloudpunk's creators": https://www.gog.com/news/interview_bcloudpunks_creators_b
- [S4] Game Developer, "Cloudpunk creator Marko Dieckmann on cyberpunk, voxel art...": https://www.gamedeveloper.com/game-platforms/cloudpunk-creator-marko-dieckmann-on-cyberpunk-voxel-art-and-constant-fight-that-is-indie-development
- [S5] Game World Observer, same interview: https://gameworldobserver.com/2020/08/11/cloudpunk-marko-dieckmann
- [S6] PlayStation Blog, Thomas Welsh (2020): https://blog.playstation.com/archive/2020/02/13/explore-a-sci-fi-metropolis-as-a-delivery-driver-working-the-nightshift-in-cloudpunk
- [S7] Steam store page: https://store.steampowered.com/app/746850/Cloudpunk/
- [S8] Wikipedia, "Cloudpunk": https://en.wikipedia.org/wiki/Cloudpunk
- [S9] Steam guide, "Cloudpunk World Map and Area Maps": https://steamcommunity.com/sharedfiles/filedetails/?id=2075311858
- [S10] Cloudpunk fan wiki, Locations (search excerpt only): https://cloudpunk.fandom.com/wiki/Locations
- [S11] 80.lv, ION LANDS level designer / technical artist job: https://80.lv/articles/cloudpunk-developer-ion-lands-is-seeking-a-level-designer-technical-artist
- [S12] GameSpot review: https://www.gamespot.com/reviews/cloudpunk-review-time-to-fly/1900-6417461/
- [S13] PC Gamer review: https://www.pcgamer.com/cloudpunk-review/
- [S14] Finger Guns PC review: https://fingerguns.net/reviews/2020/04/29/cloudpunk-pc-review-the-silver-lining/
- [S15] GameWatcher review: https://www.gamewatcher.com/cloudpunk/review
- [S16] Slant Magazine review: https://www.slantmagazine.com/games/review-cloudpunk-tediously-coasts-on-its-devotion-to-cyberpunk/
- [S17] MP1st review: https://mp1st.com/reviews/cloudpunk-review-cyberpunk-genre-gets-lyfted
- [S18] Tampere Univ. PlayLab review: https://blogs.tuni.fi/playlab/game-reviews/explore-a-rainy-future-metropolis-in-the-cyberpunk-adventure-cloudpunk/
- [S19] Nintendo World Report, Switch review: https://www.nintendoworldreport.com/review/55223/cloudpunk-switch-review
- [S20] COGconnected, Switch review: https://cogconnected.com/review/cloudpunk-switch-review/
- [S21] PC Gamer, cockpit view update (search excerpt only): https://www.pcgamer.com/cloudpunk-finally-gets-a-cockpit-view-and-it-looks-fantastic/
- [S22] CloudpunkVRevival fan VR mod README: https://github.com/NathanKneT/CloudpunkVRevival
