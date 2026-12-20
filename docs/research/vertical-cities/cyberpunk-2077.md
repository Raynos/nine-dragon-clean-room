# Cyberpunk 2077, Night City: how the vertical city was built

Research for the Nine Dragon Stack redesign. Each factual claim has a
numbered source (see Sources at the end). "(inference)" marks our own
reading, not something a source says. Where a primary source could not be
reached (paywall, 403, or no transcript), the report says so.

## 0. Short version

Night City is a flat-footprint city (smaller in area than The Witcher 3's
world, but denser) that gets its height from towers, megabuildings,
elevated roads and terraced districts [S1][S2]. CDPR named verticality as
a key difference from The Witcher, said the city had "a lot of ways of
going up and down", and called its design "a sort of big 3D puzzle" [S3].
The weak point critics found was that most of that height is a backdrop.
Tall buildings mostly can't be entered, and when they can, an elevator
takes you to one or two floors [S4][S5][S6]. The lesson for a 500 m cube
is to build height you can actually use, not height you can only look at.

## 1. World structure: how vertical space is organised

**Ground is not one level.** Level designer Miles Tost called Japantown
his favourite district because, "just purely from street level", it has
the game's biggest height differences: a tightly packed maze of staggered
rooftops, walkways and streets you can hop between [S7][S8]. This is the
closest thing in Night City to the Chongqing "8D" idea, where street level
depends on the route you took to get there.

**Megabuildings are "cities within a city".** CDPR's own E3 2018
breakdown described megabuildings as a prominent part of the skyline that
work like cities within the city [S9]. In the shipped game, Megabuilding
H10 (V's home in Little China, Watson) has food vendors and the main
entrance on the ground floor, shops, market stalls, a gym and a shooting
range on the lower floors, and residential floors above, with a
fast-travel point named "Megabuilding H10: Atrium" [S10]. Separate
elevators serve separate floors: the ground floor lift goes to floor 07,
and the parking levels have their own lift to floor 08 [S10]. (Source is
a fan wiki that disagrees with itself on V's floor number, so treat the
floor numbers as approximate.) A modder spent about 100 hours adding
floors and a landing pad to H10, and another mod opens "most of the
locked/blocked off areas", including the lower market [S11][S12]. Both
show how much of the shell shipped closed.

**Dogtown (Phantom Liberty, 2023) pushed density and height harder.** The
team's stated goal was "dense, vertical, organic", with exploration "up,
down, and across" [S13]. One part of Dogtown is built on an unfinished
construction site, where residents live in self-built flats linked by
hanging walkways [S13]. Lead environment artist Kacper Niepokólczycki said
it made no sense to measure Dogtown in square metres, because it is
vertical and packed with content [S13].

**Interiors must match their exteriors.** In a CDPR podcast, Tost said the
seamless world meant large interiors such as Konpeki Plaza and the Grand
Imperial Mall had to fit inside their exterior shells. Designers hid size
mismatches by keeping nearby buildings that would give away the scale out
of view [S14].

**Knowing where you are vertically.** CDPR had an urban planner help lay
out the city so that views stayed open and players could orient
themselves [S15]. A critic noted that from Watson's grimy rooftops you can
see the glowing city centre, and that street level is shut off from
sunlight, so sky is rare and feels like a reward [S16]. The landmarks
players used to orient were Corpo Plaza, the central park, the dam, the
Kabuki roundabout and the Pacifica amusement park [S16]. Tost also noted
that path direction carries meaning: going down reads as progress, and an
unexpected climb can make players feel they are going backwards [S14].
After a Phantom Liberty bunker test without a minimap, he concluded that
diegetic cues alone were not enough and that guidance is essential [S14].

## 2. How they built it

**Districts and history as layers.** Night City has six districts, each
differing in architecture, culture, residents and problems, but designed
to read as "one consistent and believable city" [S17]. The city uses four
architectural styles, ordered in time as layers of its history: Entropism
(bleached, 1980s-like, cheap), Kitsch (bright, plastic, 1960s-like),
Neomilitarism (corporate, utilitarian) and Neokitsch (rare, wealthy,
pseudo-natural) [S18][S15]. Art directors spent over a week at an offsite
writing the backstory and ordering the styles chronologically [S18]. The
outside studio Treehouse Ninjas used the same four styles, each with its
own shape ratios, materials and "detail density balances" [S19].

**Process: art-led world, design-led quest spaces.** The open world (Night
City, the Badlands) was led by art: level artists first sketched large
shapes to set each district's emotional tone. Quest locations started
from a level designer's blockout, and art then dressed it [S18][S20].
Artists, level designers and quest designers talked every day, and
Kabuki's rooftop passages began as one artist's simple passage that
designers later grew into quests and gigs [S20]. Treehouse Ninjas built
about 130 locations, mostly Street Stories. Their pipeline was story, art
and level design briefs, then a grey-box blockout covering interiors and
exteriors, early draft lighting, playtest, then dressing and final
lighting. One artist owned each set of stories from blockout to final
lighting [S19].

**Hand-made, not procedural.** CDPR's art directors say Night City was
placed almost entirely by hand, from buildings and ads down to sheets of
paper. Procedural tools were tried but didn't reach the desired quality,
and served only as starting points. A spline-based road tool generated
roads, bridges and overpasses that artists then adjusted by hand [S18].

**Modular kits.** CDPR artist Krzysztof Olborski describes the megabuilding
set as probably the game's first modular exterior and interior
architecture kit, with pieces sized so they fit together in many ways,
reused in various places across the city (summary from search excerpt;
the page itself returned 403) [S21]. Treehouse Ninjas kitbashed from a
central asset library to keep locations optimised [S22].

**Scale metrics.** The move to first person needed new level design
metrics built from scratch. Witcher metrics didn't work. Everyday props
(paper, bottles, benches) were used to make building scale readable [S18].
First-person spaces also had to be larger for smooth movement [S20].
Texel density was double The Witcher 3's, later relaxed and patched with
decals [S18].

**Streaming and tech.** Charles Tremblay's GDC 2023 talk "Building Night
City: The Technology of Cyberpunk 2077" covers a prefab-based world
hierarchy, streaming per game system, and memory and CPU budgets [S23]. We
found only the abstract, not slides. Modders who reverse-engineered the
files report a grid of streaming sectors with LOD tiers, where interior
cells are half the size of exterior ones (about 32/64/128 for interiors
and 64/128/256 for exteriors in world units). A building interior
typically spans about four LOD-0 sectors, and one exterior LOD-2 sector
can cover several city blocks [S24]. This is unofficial.

**Team and time.** We found no official headcount for the environment
team. The outside studio Treehouse Ninjas joined around autumn 2018
[S25]. After launch, CDPR moved from discipline teams to multidisciplinary
"hubs", which the art directors credit for Phantom Liberty going smoothly
[S18].

## 3. Art direction of density

- **"Controlled chaos", then rules for rest.** The base game aimed for
  dense "controlled chaos", and the art directors admit some areas ended
  up noisy and hard to read. For Phantom Liberty they wrote guidelines
  for grouping colours, shapes and details, and for keeping negative
  space so the eye can rest [S18]. Treehouse artists describe the same
  thing as a rhythm of busy and empty areas, layered detail, and avoiding
  obvious repetition [S22].
- **Composition by priority.** Treehouse sorted sightlines into primary
  (the story path), secondary (side exploration) and tertiary (everything
  else) [S19].
- **Colour per district.** Each district has its own colour coding and
  theme [S18][S22]. Gang graffiti, by several artists, gives each gang its
  own visual style [S15].
- **Lighting.** The lighting was a physically grounded "sandbox" so it
  would hold up under a dynamic day/night cycle and weather. In non-ray
  traced mode there was a budget of roughly 10 active shadow-casting
  lights [S18]. Every location had to work at any hour and in any weather
  [S19], and neighbouring teams coordinated lighting in dense districts to
  avoid conflicts [S22]. Path tracing later lit every neon sign, LED
  billboard and headlight in the world [S26] (vendor source). Without ray
  tracing, Digital Foundry noted neon could collapse into flat points of
  colour (secondhand report) [S27]. Rain and night were the standard
  stress scene for benchmarks [S27].
- **Crowds by context.** Crowds appear "wherever it makes sense". They
  are thinner at night, in dangerous districts like Pacifica and in bad
  weather, and they react to events [S28]. Level designer Max Pears called
  density the thing that makes the city work [S29].

## 4. Traversal and the world: usable vs backdrop

CDPR promised in 2018 that many tall buildings would be explorable, with
multiple floors of activities, and that the world could be "huge upwards,
or downwards" [S30][S31]. Tost said you could climb skyscrapers from the
outside, called Mirror's Edge a "not too bad" comparison because you would
mostly move over rooftops, and admitted that every climb needs a quick way
back down [S32]. Wall running was cut for "design reasons" [S33]. What
shipped is double jump, dash and mantling, and testers did use those to
reach roofs and break in through skylights [S14]. Some reviewers praised
rooftop routes into missions [S34].

The gap: reviewers say the upper city is mostly a backdrop. Most
buildings can't be entered. Many doors, including ones under "open" signs,
are locked. Critics summed it up as a world that rises forever with no way
to its upper levels [S4]. An indie developer's review said the megabuildings
are only "mega" from outside, with an elevator to the one or two floors
you're allowed on (from a search excerpt; the page returned 403) [S5].
PC Gamer's Andy Kelly found the city "curiously small" after 60 hours,
because "the scale and the level of detail just don't match up" [S6].

## 5. What worked and what failed

**Worked:** the feeling of a real city's bulk, "a canyon of concrete",
amplified by first person [S4]. Districts that are distinct yet feel like
one place [S16][S17]. Rooftop sightlines to a glowing centre, and
memorable landmarks [S16]. Lighting and density [S6].

**Failed:** locked doors and closed towers [S4][S5]. Shallow street life:
NPCs that go nowhere and vendors that repeat themselves [S16]. Some
districts too visually noisy to read, which CDPR itself admits [S18].
Level design that offered an obvious "generic path", so players ignored
the routes built for their specialisation. Tost's own verdict was to
"treat paths as special" [S35]. Bottlenecks that cancelled player choice
[S35].

## 6. Lessons for Nine Dragon Stack (500 m cube)

1. **Delete the global floors. Build local grounds.** Night City's
   best-loved district is the one where street level itself changes
   height [S7]. Dogtown links self-built flats with hanging walkways "up,
   down, and across" [S13]. Replace the 54 m slabs with terraces offset
   by 3 to 12 m, joined by stairs, ramps and bridges, so "ground" is
   wherever you entered (inference).
2. **Several H10-style atria instead of one Throat.** A megabuilding works
   as a neighbourhood around an atrium: market low, services, homes
   above, with a fast-travel node in the atrium [S9][S10]. Place 4 to 6
   smaller atria at staggered heights and off-centre, each a hub with its
   own lift and freefall shaft, so no single hole reads as the structure
   (inference).
3. **Never show what you can't use. Close shells honestly.** The biggest
   complaint was lit doors and towers you can't enter [S4][S5][S6]. Every
   lit doorway and open sign must lead somewhere. Otherwise use shutters,
   grilles or rubble. Build fewer floors, but make them reachable
   (inference).
4. **Two fixed vertical landmarks plus planned sightlines.** CDPR used an
   urban planner for orientation views [S15], and players oriented by
   the glowing centre seen from the slums [S16]. Make the antenna crown
   (glowing, above) and the black water (reflective, below) visible
   through planned slots from every hub. Sort views into
   primary/secondary/tertiary [S19]. Ration sky to light wells, so it
   reads as a reward [S16].
5. **Height bands with their own style and colour.** Night City layers
   four styles as eras of history, plus a colour per district
   [S18][S15]. Map that onto altitude: oldest, dirtiest style at the
   water, Kitsch in the middle, Neomilitarist corporate near the crown.
   The band's palette then tells the player their height (inference).
6. **Main route goes down, with real guidance.** Descending reads as
   progress [S14]. Start the story near the crown and descend toward the
   water, or make the climb clearly rewarded. Back diegetic cues with a
   minimap or altitude readout, which CDPR found necessary [S14].
7. **Every route must be special, and every climb needs a way down.**
   Avoid an obvious generic stair that makes grapple and glide routes
   pointless [S35]. Pair each climb with a fast descent: shaft freefall,
   umbrella glide or a lift [S32] (inference on the pairing).
8. **Controlled chaos with resting space, sized for phones.** Group signs
   and colours, and keep blank negative space [S18][S22]. On a phone
   screen, use fewer, bigger, grouped signs and a busy/quiet rhythm along
   each walkway (inference).
9. **Modular kit plus a hand pass, streamed in cells.** One megabuilding
   kit sized to fit many ways [S21], spline tools for walkways and the
   monorail like CDPR's road tool [S18], then hand-placed storytelling
   props [S18][S22]. Stream by 3D cells with smaller interior cells than
   exterior ones [S24], for example 32 m interior and 64 m exterior,
   roughly 8x8x8 exterior cells for the cube (inference).
10. **Crowds and lights on context budgets.** Spawn crowds where it makes
    sense, thinner by night and by danger [S28]. CDPR ran about 10
    shadow-casting lights at a time without ray tracing [S18]. On a phone,
    use 1 to 2 shadow casters and emissive signage for the rest
    (inference).

**Avoid:** promising height through the skyline that the player can never
reach [S4][S30]. One obvious main path [S35]. Uniform noise with no rest
[S18]. Interiors that don't fit their shells [S14].

## Not found

No official environment-team headcount or district timeline. No official
H10 floor plan or CDPR statement on its internal layout. No transcript of
the Night City Wire districts episode. No Digital Foundry piece on
streaming or LOD. The GDC 2023 tech talk and Tost's GDC level design talk
were available only as abstracts and press summaries. The Edge and PSM
interviews (PressReader), Domus and Aftermath articles were blocked or
paywalled. Claims cited to S5, S7, S8, S9, S12, S21 and S25 rest on
search-engine excerpts of those pages, not on a full read.

## Sources

- S1 https://gamerant.com/cyberpunk-2077-map-size-witcher-3/
- S2 https://gamerant.com/cyberpunk-2077-vs-witcher-3-map-sizes-scope-big/
- S3 https://wccftech.com/cyberpunk-2077-has-lots-of-ways-to-go-up-and-down-as-cdpr-really-took-advantage-of-verticality/
- S4 https://www.thegamer.com/cyberpunk-2077s-night-city-skycrapers-pros-cons/
- S5 https://theindiestone.com/binky/cyberpunk-2077-more-detailed-thoughts/
- S6 https://www.pcgamer.com/au/the-more-time-i-spend-in-cyberpunk-2077s-world-the-less-i-believe-in-it
- S7 https://pressreader.com/australia/play-uk-1/20201020/285293209846562
- S8 https://www.psu.com/news/cyberpunk-2077-night-city-feels-like-one-connected-city-each-district-has-its-own-flavour/
- S9 https://en.cdprojektred.com/news/cyberpunk-2077-e3-2018-trailer-frame-by-frame-ep03/
- S10 https://cyberpunk.fandom.com/wiki/Megabuilding_H10
- S11 https://www.gfinityesports.com/article/cyberpunk-2077-mod-megabuilding-h10-expanded
- S12 https://www.nexusmods.com/cyberpunk2077/mods/12681
- S13 https://www.gamepressure.com/editorials/interview-with-cd-projekt-red-devs-about-cp2077-phantom-liberty/zd64c
- S14 https://www.cdprojektred.com/en/blog/188/answered-podcast-episode-30-paths-and-possibilities-the-art-of-level-design-transcript-included
- S15 https://rpgsite.net/interview/8896-cyberpunk-2077-interview-exploring-the-environment-with-senior-concept-artist-marthe-jonkers
- S16 https://www.gamepressure.com/editorials/night-city-appreciation-cyberpunk-2077-has-the-best-city-in-games/ze39b
- S17 https://gamingbolt.com/cyberpunk-2077-will-have-unique-and-varied-districts-that-will-blend-into-one-consistent-city
- S18 https://80.lv/articles/interview-how-cyberpunk-2077-s-night-city-was-built-almost-entirely-by-hand/
- S19 https://80.lv/articles/making-locations-for-cyberpunk-2077
- S20 https://www.feed4gamers.com/game-news/273974/cyberpunk-2077-interview-kacper-niepokolczycki-on-how-cdpr-built-night-city-and-how-the-game-s-release-caused-huge-changes-in-the-company.htm
- S21 https://krzysztofolborski.artstation.com/projects/WmWPDQ
- S22 https://80.lv/articles/creating-lighting-and-environments-for-cyberpunk-2077/
- S23 https://www.gdcvault.com/play/1028734/Building-Night-City-The-Technology
- S24 https://wiki.redmodding.org/cyberpunk-2077-modding/for-mod-creators-theory/files-and-what-they-do/file-formats/the-whole-world-.streamingsector
- S25 https://80.lv/articles/making-locations-for-cyberpunk-2077?amp=1
- S26 https://www.nvidia.com/en-us/geforce/news/cyberpunk-2077-ray-tracing-overdrive-update-launches-april-11/
- S27 https://www.thegamer.com/ray-tracing-cyberpunk-pc-difference/
- S28 https://eip.gg/cyberpunk-2077/news/where-are-all-the-people-cyberpunk-2077s-crowd-ai/
- S29 https://www.pcgamesn.com/cyberpunk-2077/interview-max-pears
- S30 https://www.playstationlifestyle.net/2018/11/23/cyberpunk-2077-buildings-activities/
- S31 https://www.pcgamer.com/cyberpunk-2077-devs-promise-explorable-tall-buildings-with-a-lot-of-activities
- S32 https://segmentnext.com/cyberpunk-2077-dizzying-heights
- S33 https://www.dsogaming.com/news/cyberpunk-2077s-wall-running-parkour-mechanics-have-been-removed-from-final-game-due-to-design-issues/
- S34 https://bleacherreport.com/articles/2922581-cyberpunk-2077-review-gameplay-impressions-videos-and-speedrunning-tips
- S35 https://www.techradar.com/au/news/cyberpunk-2077s-design-had-one-key-flaw-says-developer
