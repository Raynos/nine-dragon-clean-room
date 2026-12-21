# Zone review, round 1: Nine Dragon

> Written by: Claude (Opus 5.5 merger lane)

A review of this game as an MMO zone, made 2026-12-01 at commit
`344f9b5`. Two reviewers played it separately and scored 56 criteria
out of 10 in six groups (G graphics, W zone and content, M a good and
fun MMO, A animation and detail, U UI and HUD, P polish); a third
merged the two. A `?` means nobody had the evidence to score it. Read
"Top ten gaps" and "Fix-first" for what to do next; `BORROW-R1.md`
beside this file is the build brief that follows from it.

**Evidence paths.** `O/` and `C/` are the Opus reviewer's shots and
logs and the Codex reviewer's captures and logs; they are kept outside
this repo. `CS/` and `Z/` are this repo at the commit above, and `M/`
is its [media library](media/README.md).

## Launch

The reviewers played a copy of this repo at `344f9b5` (`git archive`
into a scratch folder, an install there, then `npx vite` on a free
port), at 402x874 portrait with touch and on desktop.

## What was played

- **First 15 minutes by hand, phone portrait, fresh save:** Opus ran
  main quests 1 to 4 (Lam, Granny Mei, grapple practice, Rat Alley, the
  wire taps, Rat King Lo, the Heart Pavilion seal and Jiulong, the
  shop, the Rain Well stair, the Neon Visor Raid, Auntie Seven, and a
  fall down the Throat to the Sump). Codex timed the same opening by
  the game clock to 4:04 (Lam, Mei, the hook, the bounty wall, Keeper
  Tam, the pawnshop, a Gilded Sweeper rare, Rat Alley, the taps, Rat
  King Lo) before its session was killed.
- **Every band by hand, across both lanes:** 1 to 3 (Rat Gang, Gilded
  Sweeper), 4 to 6 (Neon Visors, Red Pole Den), 7 to 9 (paper-bride
  and wired jiangshi, the Blackout), 10 to 12 (Porcelain Barracks,
  Foundry enforcers), 13 to 15 (Drowned Fort, Stilt Village), 16 to 18
  (the Crown and the Storm Temple).
- **Elites and boss:** Rat King Lo by hand in both lanes. The Dragon of
  Nine Coils by hand: Opus twice (to 80 % HP), Codex twice through all
  three phases (to 1,463 of 24,544 HP, 6 %). The autopilot with
  godmode finished it for both lanes, and both saw the ending card.
- **Traversal by hand:** grapple, helix stairs, the freefall from The
  Leap, the umbrella glide, the vein lift. The monorail, cable car and
  Dragon Line ran under the bot.
- **Screens:** title (portrait and desktop), loading, map, bag (stats
  and inventory in one), quest log, settings, shop buy and sell,
  bounty board, dialogue, death card, ending card, endgame board. There
  is no chat screen and no separate character screen.

## Scores

### G: Graphics

| Id  | Merged | Opus | Codex | Criterion                          |
|-----|-------:|-----:|------:|------------------------------------|
| G1  |      7 |    7 |     8 | Look and feel, own style, first wow |
| G2  |      6 |    6 |     7 | Detail of the zone                 |
| G3  |      6 |    6 |     7 | Light and image                    |
| G4  |      5 |    5 |     6 | Composition                        |
| G5  |      8 |    8 |     8 | Biomes look distinct               |
| G6  |      7 |    7 |     8 | Effects                            |

**G1 (7).** Strength: One art direction held everywhere: ink outlines on
every edge, blue-hour washes, cinnabar rails, and neon and paper
lanterns as the only saturated light against low-contrast ink-blue
stone, with Chinese signs in every street. The Courier's red scarf over
the rainy square sells the portrait title frame, and looking up the
Throat from a red bridge, or falling through the stacked rings, is a
real "what game is that" moment.

Weakness: The ink line sits on low-poly boxes, so close up the city
reads as tidy blocks, and flat wall panels and trim lose the ruled-line
texture. The first frame on the square is pleasant rather than a wow;
the wow is in the wells, and common backstreets repeat one facade
rhythm.

Evidence: `O/p-002-title.png`, `O/p-004-start.png`,
`O/p-054-bridge.png`, `OS/dive.jpg`, `C/01-arrival.png`,
`C/24-neon-backstreets.png`, `M/golden/down-the-throat.jpg`,
`M/golden/lantern-market.jpg`.

**G2 (6).** Strength: Streets are dressed with lanterns on wires,
signboards, stalls with awnings, overhead cables, balustrades, shrines,
stools and stacked coffin homes over reflected lane markings, and each
place has its own props. The furnace's stairs, heat vents and giant
cylinders give the Rust Foundry its own material vocabulary.

Weakness: Many walls are flat boxes with a window texture, closed
shopfronts resolve to a few panels behind an awning, and some set pieces
are bare slabs (a plain white wall at the Porcelain Barracks, Rat
Alley's blank walls). Small items are simple cartons and repeated
storefront pieces, with little material language beyond a flat tint and
the outline.

Evidence: `O/p-068-lantern.png`, `O/p-081-noodles.png`,
`O/b-031-porcelain-fight.png`, `O/p-031-ratalley-top.png`,
`C/19-ho.png`, `C/50-rust-foundry.png`, `M/golden/great-furnace.jpg`.

**G3 (6).** Strength: Neon bleeds into mist, wet paving mirrors signs
and lanterns, distance fog layers the stacked levels, and each level's
sky screen sets its own light. The Blackout kills the neon in the Ghost
Alleys and changes what you can read in a fight.

Weakness: There are no cast shadows at all (no shadow pass anywhere in
the source), so the Courier and enemies float on the paving. Interiors,
recesses and the Sump go uniformly murky rather than moody, and a white
bloom flare blows out lanterns and the top of the frame in some alleys.

Evidence: `O/p-005-square.png`, `O/p-026-fight-rats.png`,
`O/c-001-sump.png`, `C/48-blackout-fight.png`, `M/golden/fort-gate.jpg`,
`src/render/pipeline.ts`.

**G4 (5).** Strength: The wells, the red bridges and the south approach
are framed views across and down the Stack, and title cards land over
good vistas; even the quiet square shows the underside of the next
street.

Weakness: The chase camera sits inside walls in narrow lanes (it hid
both the Courier and Rat King Lo in the elite fight), behind poles in
dialogue, under the pavilion roof, and behind a station lamp that hides
a third of the monorail frame. Enemies in the near fade ghost white over
the lower frame, and secondary streets offer a close facade with none of
the landmarks' scale.

Evidence: `O/p-036-ratking-fight1.png`, `O/p-059-seal.png`,
`O/p-076-market.png`, `O/p-082-ui.png`, `OS/mq12.jpg`,
`C/31-rat-king.png`, `M/golden/down-the-throat.jpg`.

**G5 (8).** Strength: The nine levels read at a glance by palette and
shape: violet-magenta Lantern Market, green paper-shrine Ghost Alleys,
orange Rust Foundry, blue Rail City decks, pale Cloud Pavilions,
near-black Sump and storm-violet Crown. Landmarks such as the hanging
pagoda and the foundry stacks carry recognition beyond palette, and the
freefall shows each change in a second.

Weakness: Within a level, districts share one kit and palette: small
shops, striped awnings and slab edges recur on most levels. Some
street-height transitions lean on the level banner until the next
landmark is in view.

Evidence: `OS/dive.jpg`, `OS/combat-bands.jpg`, `O/b-016-glide.png`,
`C/44-ghost-alleys.png`, `C/49-landscape-rail.png`,
`C/50-rust-foundry.png`, `M/golden/jade-garden.jpg`.

**G6 (7).** Strength: Jian strokes leave glowing arcs, the crossbow
charge and thunder talismans have bright trails, and there are hit
sparks, death bursts, damage numbers, a gold level-up burst, rain that
thickens to a sideways downpour, lightning on the Crown, a red oil-paper
umbrella and the dragon's lit segments, all in one palette and all
telling game state.

Weakness: Some effects flare white and fill the frame (welders' torches,
bright lanterns), and streaks and sparks crowd an enemy's silhouette at
close range. Hits on big targets like the dragon read as a flash rather
than a cut, and ground splash is weak next to the rain.

Evidence: `O/p-037-ratking-fight2.png`, `O/c-011-fort-fight.png`,
`O/b-016-glide.png`, `OS/dragon1.jpg`, `C/35-crossbow-ads.png`,
`C/48-blackout-fight.png`, `M/combat/dragon-landscape.jpg`.

### W: Good zone, good content, good world

| Id  | Merged | Opus | Codex | Criterion                          |
|-----|-------:|-----:|------:|------------------------------------|
| W1  |      7 |    7 |     7 | First five minutes                 |
| W2  |      8 |    8 |     8 | Zone depth                         |
| W3  |      8 |    8 |     8 | Zone quests                        |
| W4  |      8 |    8 |     8 | Zone enemies                       |
| W5  |      7 |    7 |     8 | Special bosses                     |
| W6  |      7 |    7 |     7 | Combat activities                  |
| W7  |      8 |    8 |     8 | Non-combat activities              |
| W8  |      5 |    5 |     6 | Exploring pays                     |
| W9  |      6 |    7 |     ? | Density and flow (timed)           |
| W10 |      4 |    4 |     5 | Built well, clean traversal        |
| W11 |      7 |    7 |     7 | Happenings                         |
| W12 |      8 |    8 |     8 | Pillars and signature moment       |

**W1 (7).** Strength: A safe square with no enemies near spawn: Sergeant
Lam checks your papers, Granny Mei hands you the wrist hook and a reason
("the city has a dragon in it… they are going dark"), and grapple
practice comes before the first fight. Both lanes timed it: Lam by 0:07,
the hook by 0:33 to 1:00, the lesson done by 0:49 to 1:15, with the
waypoint and tracker always on.

Weakness: The first waypoint points at the square's centre, not at Lam
30 m behind it, and the hook hint never marks a first usable anchor. The
Rat Alley pin points across buildings into dead approaches, and the wall
tap took a minute of fumbling with no anchor in view (the zone's own
NEXT.md §3 lists it).

Evidence: `O/p-004-start.png`, `O/p-007-dialogue.png`,
`O/p-015-grapple-reticle.png`, `O/p-030-tap2-try.png`,
`C/03-lam-dialogue.png`, `C/08-banyan-grapple.png`,
`C/26-rat-alley-route.png`, `Olog`.

**W2 (8).** Strength: Nine stacked districts, 46 named places in the
media index, five wells, three mini dungeons (the Drowned Fort, the
Golden Carp, the server pagoda) and a final arena on the Crown. The
route runs from a civic delivery through night-market gangs, ghosts, a
rail line, industrial pumps and the drowned fort to the hanging pagoda;
both lanes fought in six bands, each with its own floor plans, weather
and enemies.

Weakness: Some places are a sign and a stall in a box street, and the
Sump's dungeon approach is dark and thin. Travel between named stops is
uneven, with anonymous streets and blocked direct routes between the set
pieces.

Evidence: `M/zone/README.md`, `O/c-138..c-145-bot-dungeon.png`,
`OS/dungeons.jpg`, `C/14-stack-map.png`, `C/53-sump-stilt-village.png`,
`C/56-carp-desktop.png`.

**W3 (8).** Strength: 22 main quests through all nine levels: a
jade-seal delivery becomes a copper-theft investigation with a named
culprit ("Rats do not think that big. Somebody paid them."), then a tour
of a failing city. Steps vary (talk, grapple, kill, rip taps, relight
the seal, survive the blackout), with 27 side quests (Incense Money and
Thirty Years of Broth give the same districts personal stakes) and 17
bounties.

Weakness: Steps often resolve as "walk to the pin, kill the pack", and
the autopilot runs the whole chain in about 4 minutes. "Cut the Taps"
hides a tap inside a facade, and early side and main steps ask for
different rat types from the same pocket.

Evidence: `src/game/data/quests.ts`, `O/p-051-quests.png`,
`O/e-004-quests-desktop.png`, `C/12-keeper-tam.png`,
`C/15-quest-log.png`, `C/29-buried-wall-tap.png`, `Olog`.

**W4 (8).** Strength: 52 enemy types over 13 archetypes, each band with
its own gang (rats, sweepers, Neon Visors with gunners, paper-bride and
wired jiangshi, porcelain guards, furnace enforcers, ghost garrison,
storm monks), named elites, and rares met in play (Gilded and Blue-Arc
Sweepers, the Fibre-Saint). Gunners, hopping brides and bulky enforcers
change how you enter a pack.

Weakness: Elites barely soft-gate: Rat King Lo stood in a pack and went
down like the rest. Many types are recolours of one archetype rig, and a
rare changes its colour, health and name more than how you fight it.

Evidence: `src/game/data/enemies.ts`, `OS/combat-bands.jpg`,
`O/p-056-sweepers.png`, `O/d-002-crown-fight.png`,
`C/22-rare-approach.png`, `C/45-band-7-9-jiangshi.png`,
`C/51-band-10-12-foundry.png`.

**W5 (7).** Strength: Rat King Lo only comes out after the taps are cut,
three dungeon bosses have name cards and taglines ("WHO WALKS MY WALL",
"YOU WERE NOT ON THE LIST"), and the Dragon of Nine Coils is reached by
a deliberate lift ride, never by accident. It has a full arena language:
rise, sweep, a marked slam, breath, a rest window with a pearl to
strike, adds and three phases; both lanes fought it by hand (to 80 % and
to 6 % of its HP).

Weakness: Madam Xu stands on an empty terrace, the dungeon bosses were
seen only under the bot, and the Rat King fight vanishes when the camera
enters a facade. A death on the Crown heals the dragon to full while it
keeps phase two (see P5), and its sweep took 902 HP in about 6 s from a
fighter that did not dodge.

Evidence: `OS/dragon1.jpg`, `OS/combat-boss.jpg`,
`O/c-142-bot-dungeon.png`, `C/31-rat-king.png`,
`C/64-dragon-slam-warning.png`, `C/66-strike-the-pearl.png`,
`C/78-boss-return.png`, `src/core/dragon.ts`.

**W6 (7).** Strength: Timed happenings (Neon Visor Raid, Blackout,
Typhoon Signal No. 10, Market Rush, Ghost Procession), a bounty wall of
17 notices, three dungeons hall by hall, an opera ambush and a fight on
the monorail roof. The Blackout makes finding targets a combat task, and
the Crown rewards learning when to dodge and hook back in.

Weakness: Most activities come down to the same melee scrum in a
different place; no waves, arena rules or hunt with a twist were seen.
Bounties share kill counters with the main route's packs, and the Pit
rounds and later dungeons were seen only under the bot or in code.

Evidence: `O/p-077-raid.png`, `O/b-008-blackout-fight.png`,
`O/e-003-bounty-board.png`, `C/11-bounty-wall.png`,
`C/48-blackout-fight.png`, `C/66-strike-the-pearl.png`,
`src/game/data/happenings.ts`.

**W7 (8).** Strength: The brief's toys work by hand for both lanes:
grapple any sign, a freefall of 45 to 108 m through level after level
from The Leap, the red umbrella glide (about 2.7 m/s sink), helix stairs
and the vein lift, plus a monorail, a cable car and Dragon Line fast
travel. The dive is the best thing in the zone.

Weakness: No puzzles or races, and a stair flight takes 14 to 22 s per
level. The Leap's rail needs a second jump, anchors are hard to spot
from street height, and the rides were only run under the bot.

Evidence: `OS/dive.jpg`, `O/b-016-glide.png`, `O/p-045-climb.png`,
`C/08-banyan-grapple.png`, `C/107-throat-leap.png`,
`C/112-umbrella-pullout.png`, `M/clips/freefall.mp4`,
`M/clips/monorail.mp4`.

**W8 (5).** Strength: The code places 20 scrolls, 36 caches, 16 chests,
nine dragon seals and tile sets, and the map counts seals. The glowing
Seer's bowl gave a White Dragon tile, one of a set of five, and
unannounced rares sit between objectives.

Weakness: Nothing in the world points at a find: Opus found none in
about 40 minutes, and Codex found the tile only with an outside location
hint. Side markers sometimes sit behind buildings, and the zone's
NEXT.md §5 says nobody has checked that the caches are reachable or
worth the detour.

Evidence: `src/game/data/interactables.ts`, `C/113-seers-tile.png`,
`C/22-rare-approach.png`, `NEXT.md §5`, `Olog`.

**W9 (6).** Strength: The opening is dense. Codex's game-clock sample
met 11 notices and 9 interactions in 4:04; Opus's full hand-timed window
had a notice about every 48 s over the first 8 minutes, an interaction
about every 100 s, and set pieces at 3:35 (Rat King Lo), 9:00 (the Neon
Visor Raid) and 11:00 (the freefall). Calligraphy title cards announce
each new place, and play ebbs between talk, traversal and fights.

Weakness: Over the full 15 minutes notices fall to about one per 75 s,
below the 20 to 40 s bar, with quiet stretches in the backstreets to Rat
Alley (gaps of 50 s and 66 s, and 1:55 to 3:35) and nothing new from
11:00 to 15:00. Two of the set pieces were falls caused by the
straight-line waypoint, not planned beats.

Evidence: `W9 table below`, `Olog`, `CR/review-notes.md (W9 timings)`.

**W10 (4).** Strength: Main avenues are wide, the helix stairs read, and
route marks name the well between levels ("↑ Taiping Ward · Coin Well");
the Throat is a memorable link between levels.

Weakness: The waypoint is a straight line: it walked Opus off the Coin
Well, off the Throat's rim from the Lantern Market to the Sump, and into
the Sump's black water, and pointed Codex at solid fronts at the
pawnshop and on the way to Rat Alley. Lanes snag on walls and barrels,
the Rat Alley wall tap is buried in a solid facade, and the Fort Breach
door shares an interact spot with a Dragon Line dock that flew Opus 270
m away.

Evidence: `O/p-042-to-heart.png`, `O/p-084-to-seer.png`,
`O/c-004-fort2.png`, `O/c-005-breach.png`, `O/p-076-market.png`,
`C/20-ho-from-south.png`, `C/26-rat-alley-route.png`,
`C/29-buried-wall-tap.png`, `Olog`.

**W11 (7).** Strength: Happenings start on their own with a banner, a
countdown (2:37 for the Raid, 3:41 for the Typhoon Signal), a counter
and a map pin. Shek's Blackout turns the street dark at once, and
winning it shows a "Blackout is over" card.

Weakness: No fail branch was seen to play out; expiry is a brief
"passes" toast with little consequence. Pins reach only as far as the
minimap, so nothing is seen from afar, and the Blackout's event counter
and quest counter look like the same job mid-fight.

Evidence: `O/p-077-raid.png`, `O/b-009-blackout-fight2.png`,
`O/d-001-crown.png`, `C/47-blackout-live.png`,
`C/48-blackout-fight.png`, `src/core/weather.ts`,
`src/game/data/happenings.ts`.

**W12 (8).** Strength: Height is the zone's idea, and it runs through
the quests, the movement and the boss: the stacked walled city, the
wells, the dive and the umbrella, the Lantern Child and Granny Mei, and
the dragon coiling round the Crown. A balcony hook, then a dive across
floors, then a dragon overhead is a signature run only this zone has.

Weakness: The density is felt in the wells more than on the street,
where a level can read as a wide plaza ringed by boxes from one shared
street kit. Weak paths into the big moments let less of the city deliver
on its idea.

Evidence: `OS/dive.jpg`, `O/b-016-glide.png`, `O/d-051-ending-card.png`,
`C/08-banyan-grapple.png`, `C/112-umbrella-pullout.png`,
`C/84-phase-three.png`, `M/trailer/README.md`.

### M: Good and fun MMO

| Id  | Merged | Opus | Codex | Criterion                          |
|-----|-------:|-----:|------:|------------------------------------|
| M1  |      5 |    5 |     6 | Feels alive like an MMO            |
| M2  |      7 |    7 |     7 | Levels, bands, con colours, givers |
| M3  |      7 |    8 |     7 | A hub                              |
| M4  |      6 |    6 |     6 | Quests, chat, shops as systems     |
| M5  |      6 |    5 |     7 | Loot and economy                   |
| M6  |      6 |    6 |     7 | Core loop, 15-min payoff           |
| M7  |      5 |    4 |     6 | Combat is fun and fair             |
| M8  |      7 |    7 |     8 | Movement and mounts                |
| M9  |      6 |    6 |     7 | Camera controls (the camera rule (third person, first person while the bow is drawn))              |
| M10 |      7 |    7 |     7 | Audio (coverage only)              |
| M11 |      6 |    5 |     6 | World systems and return           |
| M12 |      7 |    6 |     8 | Verdict: play another zone?        |

**M1 (5).** Strength: Crowds walk and repath through the streets, NPCs
sit on stools and turn to you, givers call you on the radio, and
happenings start without you. Taiping Ward is a believable civic centre
with a ward watch, a shrine, a teahouse and a bounty clerk.

Weakness: There are no other adventurers, no ghosts or notes, no chat
and no world chatter. Named NPCs hold fixed poses by their interaction
points, with no routine between places.

Evidence: `O/p-005-square.png`, `C/01-arrival.png`,
`M/features/crowd.jpg`, `src/core/crowd.ts`, `Olog`.

**M2 (7).** Strength: Levels 1 to 20 come from kills, with a max-HP rise
you feel; each district shows its band on the map ("Lv 1–3", "Lv 7–9"),
nameplates carry level and name, givers show "!" and "?", and level-ups
land with a gold 升 card.

Weakness: Nameplates have no con colours and givers never go grey (the
HUD styles only elite and rare). Levels come fast (6 before the fourth
main quest), turn-ins pay XP too, and kills and XP were credited while
Opus was only falling or climbing; a likely cause is that enemies left
below the player's level floor die as falls, and every enemy death pays
XP.

Evidence: `O/p-047-map.png`, `O/b-008-blackout-fight.png`,
`O/p-045-climb.png`, `C/14-stack-map.png`, `C/27-rat-alley-fight.png`,
`src/ui/hud.ts`, `src/core/world.ts`, `src/actors/enemy.ts`, `Olog`.

**M3 (7).** Strength: Nine Dragon Square is a real hub: Sergeant Lam at
the arch, Granny Mei's teahouse and shop, Clerk Wong at the bounty wall,
Keeper Tam's shrine, Mr. Ho the pawnbroker, Dr. Fong the bonesetter and
Little Pearl at the banyan, all marked. Both lanes took work from the
wall and from Tam, and used Mei's shop.

Weakness: Vendors are dialogue options, not stalls you browse, and the
square is a wide, bare plaza. Mr. Ho's nameplate sits behind solid
frontage on both approaches Codex tried, and finding vendors relies on
knowing the alleys.

Evidence: `O/e-002-desktop-explore.png`, `O/e-003-bounty-board.png`,
`O/p-060-mei2.png`, `C/11-bounty-wall.png`, `C/12-keeper-tam.png`,
`C/19-ho.png`, `C/20-ho-from-south.png`.

**M4 (6).** Strength: Accept, track, turn in and talk all worked in
play, with choices in dialogue, and main and side quests pin in one
journal. The shop bought (Aged Pu'er 55, Egg Tart 8) and sold (Brass
Button +3, Scrap Iron +4) in a tap, and bounties are taken from the
board.

Weakness: There is no chat system at all. The shop sits behind dialogue
branches that a quest can replace, some turn-ins fire before the player
reaches the choice, and dialogue pops up mid-walk and blocks movement
until dismissed.

Evidence: `O/p-061-shop-bought.png`, `O/p-063-shop-sold.png`,
`O/p-008-dialogue-choice.png`, `C/41-shop-buy.png`,
`C/42-shop-sell.png`, `C/15-quest-log.png`.

**M5 (6).** Strength: Kills drop cash, food, tonics and materials (Scrap
Iron, Neon Tube, Scorched Paper Tag), Rat King Lo dropped cash,
materials and a charm, rarities are coloured in the feed, and the smith
upgrades six weapons for cash and materials.

Weakness: The sink is far too small: every smith upgrade together costs
about 35k 文 (200 to 3,500 per tier) and shop items cost 8 to 600, while
runs reached 75k to 137k 文 and Codex's level-19 bag held 81,202. Elite
payouts dwarf street rewards and remove the cost of healing early on.

Evidence: `O/d-051-ending-card.png`, `O/p-062-shop-sell.png`,
`O/e-006-bag-desktop.png`, `C/32-rat-king-defeated.png`,
`C/76-crown-respawn-bag.png`, `src/game/balance.ts`,
`src/game/data/shops.ts`.

**M6 (6).** Strength: Every quest ends on a reward line and a title
card; a Rat Alley fight banked XP, raised max HP and unlocked the next
step; weapons unlock by level and upgrade, and earned charms changed a
boss retry. Opus's hand 15-minute session ended on a raid cleared and
two level-ups.

Weakness: Getting stronger is not felt much: the next band scales to
match, loot is mostly vendor fodder, and the cash glut removes choices.
Navigation friction eats the road between payoffs, and the session's
best moment was an accidental fall.

Evidence: `O/p-080-raid-done.png`, `O/p-065-bag-weapons.png`,
`C/27-rat-alley-fight.png`, `C/32-rat-king-defeated.png`,
`C/77-equipped-charms.png`, `Olog`.

**M7 (5).** Strength: Combos, a heavy, a skill, a dodge and six weapons
that play differently (jian lunge, crossbow charge, guandao sweep, rope
dart), damage numbers, ground-telegraphed lightning, a red slam marker,
and a dragon that rests to give an opening. Ordinary melee is held to
two swinging at once by an attack-token budget.

Weakness: Ranged, cast, elite and boss attacks bypass that budget, so
fights still pile up: three rats in a lane, eight Crown enemies aggroed
at once (902 HP to 0 in about 3 s), and gunners at the Red Pole Den and
casters at the Storm Temple starting together. HP fell 66 to 12 on the
Rain Well stair with no attacker on screen and no off-screen warning,
and the Rat King's wind-up was unreadable with the camera in a
storefront.

Evidence: `O/p-026-fight-rats.png`, `O/d-002-crown-fight.png`,
`OS/dragon2.jpg`, `C/36-band-4-6-fight.png`,
`C/58-band-16-18-crown-fight.png`, `C/64-dragon-slam-warning.png`,
`src/actors/enemy.ts`, `Olog`.

**M8 (7).** Strength: Sprint, double jump, dodge, grapple zip, glide,
freefall and a pile of rides (monorail, cable car, vein lift, Dragon
Line) make the vertical city fun to cross. Starts are clean, the jump
and grapple respond, and the glide sinks at a slow, steerable 2.7 m/s.

Weakness: There is no mount, a stair flight takes 14 to 22 s, and
walking a level end to end is long. Dense streets and soft camera
steering make a heading hard to hold, and a lunge among low awnings can
carry the Courier metres off line.

Evidence: `O/b-016-glide.png`, `O/p-016-grapple-zip.png`,
`O/p-045-climb.png`, `C/04-square-to-teahouse.png`,
`C/49-landscape-rail.png`, `C/112-umbrella-pullout.png`.

**M9 (6).** Strength: The camera rule (third person, first person while the bow is drawn) is met: drawing the crossbow (2) swaps to
first person with the bow in view, an ammo count and an aim button,
holstering (F) returns to third person, and melee stays third person. In
the Dragon fight the third-person focus helps reacquire its head.

Weakness: On desktop, right-click aim is a hold, not the toggle Jake
asked for: Codex measured aim at 1.00 while held and 0.00 on release,
and the gun code reads inp.isHeld('aim').

Evidence: `O/b-004-crossbow-drawn.png`, `C/34-band-4-6-crossbow.png`,
`C/105-desktop-rmb-held.png`, `C/106-desktop-rmb-up.png`,
`M/hud/crossbow-aim-l.jpg`, `src/combat/gun.ts:160`.

**M10 (7).** Strength: Coverage only. Nine music moods (title, peace,
explore, tension, combat, boss, final boss, victory, silence), 91 SFX
ids (wet-stone steps, grapple, umbrella, blackout, thunder, gong,
cable-car bells, a train chime), ambience per level with separate rain
and storm loops, and an NPC voice module.

Weakness: Music is by mood, not by place, so most districts share the
explore mood. Nobody has listened (the zone's NEXT.md §1); mix,
transitions and loudness are unmeasured, so the sound itself stays `?`
until Jake hears it.

Evidence: `src/core/audio/types.ts`, `src/core/audio/sfx.ts`,
`src/core/audio/ambience.ts`, `src/core/game.ts`, `NEXT.md §1`.

**M11 (6).** Strength: Weather rotates (dry, drizzle, downpour, the
typhoon on the Crown) and changes visibility and movement, down to
losing the umbrella on the Crown. Happenings recur, and after the ending
"Walk the Stack" opens a board with Iron Kite, Hollow Emperor and Coil
Wardens, with collections and seals still to find.

Weakness: There is no day and night by design (always blue hour), and
event resets are local to a district with no meta clock. Nothing shows
the contracts and collections holding a player past their first reward.

Evidence: `O/d-051-ending-card.png`, `C/104-endgame-board-open.png`,
`C/57-storm-temple.png`, `C/113-seers-tile.png`, `src/core/weather.ts`,
`M/README.md`.

**M12 (7).** Strength: The dive, the umbrella, the stacked districts and
the Dragon's rest windows made both reviewers want the next zone, and
the boss pulled Codex back for a second try with earned charms.

Weakness: The waypoint walks, the camera in walls, the unbudgeted ranged
pile-ups and the Crown retry cost momentum, and neither lane beat the
dragon by hand (best: 6 % of its HP left). A "yes, if it fixes
navigation and fights".

Evidence: `C/112-umbrella-pullout.png`, `C/77-equipped-charms.png`,
`C/96-boss-last-health.png`, `OS/dragon2.jpg`, `Olog`.

### A: Well animated, well detailed

| Id  | Merged | Opus | Codex | Criterion                          |
|-----|-------:|-----:|------:|------------------------------------|
| A1  |      6 |    6 |     6 | Main character model               |
| A2  |      7 |    6 |     7 | Main character motion              |
| A3  |      7 |    6 |     7 | Combat animations                  |
| A4  |      6 |    6 |     7 | Enemy models                       |
| A5  |      6 |    5 |     7 | Enemy animations                   |
| A6  |      5 |    5 |     6 | NPC models                         |
| A7  |      5 |    4 |     6 | NPC animations                     |
| A8  |      6 |    5 |     7 | Mounts and creatures               |

**A1 (6).** Strength: The Courier reads at phone size: a straw hat, a
long red scarf that streams behind, a dark coat with red trim, a glowing
wrist hook and a neon jian. Weapons show in the hand, and the crossbow
has its own first-person model and sight.

Weakness: A low-poly figure of boxes with blocky fingers and limbs, a
dark block for a face and little surface work. Gear does not change the
outfit; only weapons and the umbrella show.

Evidence: `O/e-002-desktop-explore.png`, `O/b-006-to-altar.png`,
`C/01-arrival.png`, `C/35-crossbow-ads.png`, `C/78-boss-return.png`.

**A2 (7).** Strength: Clear starts and stops on the square, a scarf that
follows turns and acceleration, and legible states for the run, dodge,
landing, zip, fall pose and arms-out umbrella glide.

Weakness: The run looks stiff in stills, and feet on stairs went
unjudged. The short hop and tight-space lunge move the camera faster
than you can read the ground, and at close angles the coat hides how
near the Courier is to a rail.

Evidence: `C/04-square-to-teahouse.png`,
`C/111-drop-below-terraces.png`, `O/b-016-glide.png`,
`O/p-016-grapple-zip.png`, `M/clips/square-walk.mp4`.

**A3 (7).** Strength: Swings leave long glowing arcs, lunges have reach,
heavy hits freeze a frame and shake the camera, enemies are knocked flat
and kills burst; the guandao's wide sweep plays differently from the
quick jian chain.

Weakness: At phone size the Courier's body barely moves inside the big
arc, and hits on the dragon are a flash. Chained lunges carry the player
far down an alley, and downed foes at the frame edge vanish into nearby
geometry.

Evidence: `O/c-011-fort-fight.png`, `C/36-band-4-6-fight.png`,
`C/51-band-10-12-foundry.png`, `M/combat/jian-combo.jpg`,
`M/hud/combat-l.jpg`, `src/core/game.ts`.

**A4 (6).** Strength: Archetypes are distinct by silhouette: low rolling
sweepers, club-raising rats, white porcelain guards with lances, tall
pale paper brides, visored triads, tall foundry units, monks, hornets
and a long segmented dragon.

Weakness: Inside an archetype the types are recolours (a rare's gold
tint and louder plate do most of the work), early human variants share
one body, and the models are as blocky as the hero.

Evidence: `OS/combat-bands.jpg`, `O/c-010-fort-in.png`,
`O/d-001-crown.png`, `C/22-rare-approach.png`,
`C/45-band-7-9-jiangshi.png`, `M/combat/dragon-landscape.jpg`.

**A5 (6).** Strength: Enemies idle, chase and swing; sweepers rush
differently from shiv carriers, the rat lifts its club, jiangshi hop,
and the dragon rises, coils, sweeps, slams, breathes and rests in ways
tied to its openings.

Weakness: Opus could not read a wind-up before the hits that hurt most,
and at the Storm Temple Codex could not tie simultaneous attack starts
to their casters. Many ordinary enemies share one pursuer gait, and
enemies behind a wall stood idle or stuck in chase while in reach.

Evidence: `O/p-035-ratking.png`, `OS/dragon1.jpg`,
`C/29-buried-wall-tap.png`, `C/66-strike-the-pearl.png`,
`src/core/dragon.ts`, `Olog`.

**A6 (5).** Strength: Every named NPC has a two-language plate and a
role ("Keeper of the Jade Rabbit", "Bounty Clerk") and a distinct
colour, hat or prop; Granny Mei has her bun and jacket, and Lam looks
the ward watch.

Weakness: Bodies share one blocky rig, and the dialogue close-up puts
the simple faces and shared limbs in full view. Walkers and stall staff
are known mostly by outfit colour or title.

Evidence: `O/e-002-desktop-explore.png`, `O/p-007-dialogue.png`,
`C/40-jade-rabbit-shop-dialogue.png`, `C/03-lam-dialogue.png`,
`M/features/crowd.jpg`.

**A7 (5).** Strength: NPCs idle, sit on stools and turn to face you; Mei
and Tam have seated and shrine poses, crowd walkers really cross the
streets and turn as they repath, and the camera cuts in for talks.

Weakness: There are no talk gestures: the close-up holds one pose
through many lines. Named givers have no routine, and none react to a
fight beside them (Priest Shek stood through the Blackout brawl at his
altar).

Evidence: `O/b-008-blackout-fight.png`, `O/p-012-mei.png`,
`C/40-jade-rabbit-shop-dialogue.png`, `C/12-keeper-tam.png`,
`src/core/crowd.ts`.

**A8 (6).** Strength: The dragon is a long, coiling, segmented serpent
with legs and a lit spine; its head leads, the coils follow, and its
profile changes before a slam or sweep. The rides (monorail, cable car,
lift) move readably.

Weakness: There are no mounts, and the only creatures besides the boss
are small hornets that read only by their bright marks. Up close the
dragon's segments and the carriage furnishings are stacked boxes.

Evidence: `OS/dragon1.jpg`, `C/84-phase-three.png`,
`C/60-crown-landing.png`, `C/49-landscape-rail.png`,
`M/clips/dragon.mp4`, `M/clips/cable-car.mp4`.

### U: UI and HUD well designed

| Id  | Merged | Opus | Codex | Criterion                          |
|-----|-------:|-----:|------:|------------------------------------|
| U1  |      7 |    6 |     8 | Title screen                       |
| U2  |      5 |    5 |     5 | Loading screen                     |
| U3  |      4 |    5 |     4 | HUD minimal                        |
| U4  |      ? |    ? |     ? | HUD on the phone (anchor: ?)       |
| U5  |      6 |    6 |     7 | HUD on desktop                     |
| U6  |      7 |    7 |     7 | Minimap                            |
| U7  |      5 |    5 |     5 | Zone map (single zone, cap 8)      |
| U8  |      7 |    7 |     7 | Character and inventory            |
| U9  |      7 |    7 |     7 | Quest HUD and log                  |
| U10 |      4 |    4 |     5 | Chat and shop UI                   |
| U11 |      5 |    6 |     5 | Hints once, no dev chrome          |

**U1 (7).** Strength: A vertical 九龍疊城 in brush type with a red 信 seal
and "Nine streets · one storm · one courier" over the live rainy square;
a fresh save shows one clear start control, and Continue shows level and
place. The portrait title is a strong first frame.

Weakness: The backdrop is wherever the save stands: Opus's desktop
Continue sat in front of a dark wall with a glowing purple slab
mid-frame. The loading and live cards are nearly the same, so the
handoff is easy to miss on a fast load.

Evidence: `O/p-002-title.png`, `O/e-001-title-desktop.png`,
`C/title-fresh.png`, `C/boot.png`, `M/hud/title-p.jpg`.

**U2 (5).** Strength: On style: the same calligraphy, a thin gold
progress line and "墨未乾 the ink is still wet", with no engine status
shown; level streams hide behind calligraphy title cards.

Weakness: A title on black, not a detailed screen worth looking at
(OB8): no art, map or lore to read during a long load.

Evidence: `O/p-001-loading.png`, `C/boot.png`, `O/p-042-to-heart.png`.

**U3 (4).** Strength: HP is a slim bar, toasts are one line, the action
buttons are icon-first, and the grapple reticle shows only when an
anchor qualifies.

Weakness: HP, XP and level are always on, in or out of a fight, and the
quest tracker holds a permanent quarter of the portrait screen. Banners,
a loot feed of up to six lines, markers, an event tracker and two fire
buttons can all be up at once; the level-up banner overlapped a loot
line, and "The black water bites" stacked three times.

Evidence: `O/p-037-ratking-fight2.png`, `O/b-008-blackout-fight.png`,
`O/p-084-to-seer.png`, `C/01-arrival.png`, `C/34-band-4-6-crossbow.png`,
`C/48-blackout-fight.png`.

**U4 (?).** Strength: Measured in emulation by both lanes. Portrait
402×874: a left stick bottom-left and seven right buttons in melee
(attack about 84×84 px at x298/y746; skill, dodge, grapple, jump, potion
and swap at 46 to 62 px), icons with one Chinese glyph each. Landscape
874×402 moves the minimap left with the tracker under it and the bars to
the foot, and keeps the cluster bottom-right (primary 84 px, about 21 %
of the height); attack, jump and dodge kept their centres across a draw.

Weakness: Per the pilot anchor this is `?` for every lane: real iPhone
touch and safe areas are unmeasured. Drawing the crossbow adds aim,
reload and an off-hand fire button bottom-left, nine buttons in all,
over the seven-button budget, and the loot feed slides under the stick.

Evidence: `O/b-006-to-altar.png`, `O/e-011-landscape-walk.png`,
`C/34-band-4-6-crossbow.png`, `C/114-landscape-ranged.png`,
`C/49-landscape-rail.png`, `M/hud/combat-p.jpg`, `M/hud/combat-l.jpg`.

**U5 (6).** Strength: Desktop has its own layout: a minimap top-right, a
centred hotbar with key labels (LMB, RMB, Q, SHIFT, SPACE, F, H, E), HP
and level over it, large boss strips and big tabbed menus, and the
middle stays open for the dragon, ground circles and markers.

Weakness: Sparse for a GW2 or Black Desert class HUD: no chat, no buff
row, no target frame outside boss bars and no cooldown detail. Rarely
used slots stay on the bar, and there is no density setting.

Evidence: `O/e-002-desktop-explore.png`, `OS/hud-d.jpg`,
`C/56-carp-desktop.png`, `C/64-dragon-slam-warning.png`.

**U6 (7).** Strength: A round minimap that turns with the camera: a
north tick, the player arrow, building footprints and streets, quest
diamonds on the rim, "!" givers, hostile dots, and the level name under
it.

Weakness: It shows no well edges or water as danger, which is what
dropped or killed Opus, and no height in a city that is all height. Rim
markers cluster when the target is out of range, and the fixed 62 m
radius cannot show the turn to a target several blocks away or on
another level.

Evidence: `O/p-005-square.png`, `O/e-002-desktop-explore.png`,
`C/26-rat-alley-route.png`, `C/49-landscape-rail.png`,
`src/ui/minimap.ts`.

**U7 (5).** Strength: A clean vertical stack of the nine levels, each
with its band, a one-line description and the tracked target, plus
Dragon Line docks with travel from attuned stops once unlocked ("此處
HERE"). Scored against the single-zone cap of 8.

Weakness: An itinerary, not a map: no top-down plan of any level, no
pins on places, no fog, no legend and no path from a landmark to a stair
entrance. The small minimap is the only plan for turns.

Evidence: `O/p-047-map.png`, `O/e-005-map-desktop.png`,
`C/14-stack-map.png`.

**U8 (7).** Strength: One Bag holds a stats row (level, HP, damage,
defence, crit, XP bar, time on the road), items with filters by kind,
three charm slots that both lanes equipped, and six weapons with equip
state and unlock milestones; items show effect and count, and the smith
screen upgrades weapons.

Weakness: There is no paperdoll or gear view; items are text tiles
without icons in long lists that are hard to compare on portrait, and
stats are numbers with no preview on the model.

Evidence: `O/p-050-bag.png`, `O/p-065-bag-weapons.png`,
`O/e-006-bag-desktop.png`, `C/16-courier-bag.png`,
`C/77-equipped-charms.png`, `M/hud/smith-d.jpg`.

**U9 (7).** Strength: The tracker names the quest, the step and each
objective with a live counter and a hint line; the world waypoint shows
a label and distance, route marks name the well between levels, and the
log splits main, side and bounties with reward and Tracking buttons.

Weakness: The waypoint is a bearing that ignores drops, water and walls,
so it misleads on elevated or buried objectives (W10). The tracker is
too big on portrait, and the log lists many far-off jobs in a narrow
scroll.

Evidence: `O/b-006-to-altar.png`, `O/p-043-to-heart.png`,
`O/e-004-quests-desktop.png`, `C/15-quest-log.png`,
`C/29-buried-wall-tap.png`.

**U10 (4).** Strength: The shop is quick: Buy and Sell tabs, price and
count on each row, one tap to buy with a quick confirm, in the same
editorial type as the other panels; the bounty board is a lovely
pinned-paper sheet.

Weakness: There is no chat at all, not even an icon and a badge, so half
of this criterion is missing. Shops open only through vendor dialogue,
and the portrait list shows few rows without scrolling.

Evidence: `O/p-061-shop-bought.png`, `O/p-063-shop-sold.png`,
`O/e-003-bounty-board.png`, `C/41-shop-buy.png`, `C/42-shop-sell.png`.

**U11 (5).** Strength: No dev chrome reaches a player in any layout
(debug handles live in the console and URL flags); there is a local
interact prompt, and the grapple reticle lights when an anchor
qualifies.

Weakness: There is no first-time hint for the grapple or the glide: the
hook lesson repeats a generic line without marking a first anchor, the
wall tap never gets a spatial hint, and tracker hints stay up for the
whole step. The settings page carries a paragraph of touch instructions,
and "Call the Dragon Line" can show while the system is still asleep.

Evidence: `O/p-052-settings.png`, `O/p-015-grapple-reticle.png`,
`C/08-banyan-grapple.png`, `C/29-buried-wall-tap.png`,
`C/38-checkpoint-return.png`.

### P: Polished and detailed, no slop

| Id  | Merged | Opus | Codex | Criterion                          |
|-----|-------:|-----:|------:|------------------------------------|
| P1  |      6 |    6 |     6 | No placeholder                     |
| P2  |      5 |    5 |     6 | No slop                            |
| P3  |      5 |    5 |     5 | Every seen m², 360° orbit          |
| P4  |      4 |    4 |     4 | Physics works                      |
| P5  |      6 |    7 |     5 | Stability                          |
| P6  |      ? |    ? |     ? | Frame rate at phone size           |
| P7  |      7 |    7 |     7 | Sanity check of done               |

**P1 (6).** Strength: No grid floors, stencils or grey stand-ins
anywhere either lane went; named routes use placed signs, lanterns,
awnings and ground finishes, and the Throat and the rail are built from
recognisable structures.

Weakness: Some structures are bare slabs (the Porcelain Barracks wall,
the glowing purple block behind the desktop title), backstreet props and
light panels are plain boxes, and building backs are window-textured
boxes. An objective can be a generic beacon, or vanish inside one of
those boxes.

Evidence: `O/b-031-porcelain-fight.png`, `O/e-001-title-desktop.png`,
`O/p-031-ratalley-top.png`, `C/24-neon-backstreets.png`,
`C/29-buried-wall-tap.png`.

**P2 (5).** Strength: One style from the title to the ending card: ink
edges, muted masonry, lantern warmth and gold UI trim, with quest
writing, shop goods and place names all made for the same city.

Weakness: Many things do not sit right: the camera in walls and behind
poles, enemies ghosting white over the lower frame, a lamp eating the
monorail frame, banners over the loot feed, and Mr. Ho's shop shown as
open while its frontage hides him. Repeated awnings and bare backs make
off-axis views look less made than the landmarks.

Evidence: `O/p-036-ratking-fight1.png`, `OS/mq12.jpg`,
`O/b-008-blackout-fight.png`, `O/p-076-market.png`, `C/19-ho.png`,
`C/20-ho-from-south.png`.

**P3 (5).** Strength: The wells and landmark silhouettes hold up from
street and raised views, including the central bore of the Stack, and a
top-down look over Rat Alley showed real roofs and lanes.

Weakness: Neither lane ran a formal 360° orbit. Box towers and flat
walls seen close are unfinished from the side, looking up after a hook
or turning in Rat Alley gives a flat underside or a near wall, and the
Sump is mostly dark.

Evidence: `O/p-031-ratalley-top.png`, `OS/dive.jpg`, `O/c-001-sump.png`,
`C/08-banyan-grapple.png`, `C/31-rat-king.png`.

**P4 (4).** Strength: Grapple zips land, the glide and freefall behave,
a long drop lands on a bridge without a bounce, and street and wall
boundaries mostly hold.

Weakness: The Courier snags on low props, the camera clips walls and
enemies, enemies stand stuck behind walls, the black water throws you
back with damage, and kills are credited while only falling. The Rat
Alley wall tap sits inside a solid box collider, and Mr. Ho's interact
point is behind solid frontage.

Evidence: `O/p-030-tap2-try.png`, `O/p-076-market.png`,
`O/c-005-breach.png`, `O/p-045-climb.png`, `C/29-buried-wall-tap.png`,
`C/20-ho-from-south.png`, `C/31-rat-king.png`.

**P5 (6).** Strength: No page errors in either lane (Codex's
browser-errors.txt is empty), no soft locks, and the autopilot cleared
all 22 main quests with 0 anomalies and 0 fallbacks; ordinary deaths
respawned cleanly and quest progress survived them.

Weakness: Dying on the Crown heals the dragon to full while it keeps
phase two: the 15 % death heal re-applies each frame because re-engaging
does not check that the player is dead (seen at 10,550 to 24,544 HP),
and the revived Courier then fell 19 m below the stored checkpoint. The
Fort Breach door loses its interact to a Dragon Line dock, and water and
wells drop you levels below the quest. The browser and server deaths in
both lanes came from outside the zone.

Evidence: `C/75-third-cycle-warning.png`, `C/76-crown-respawn-bag.png`,
`C/78-boss-return.png`, `src/core/dragon.ts:334-342`,
`O/c-004-fort2.png`, `O/c-005-breach.png`, `CR/review-notes.md (Combat
checks)`, `Olog`.

**P6 (?).** Strength: Headless Chrome on a shared machine at DPR 1: 53
to 60 fps at phone sizes and 59 to 60 at 1440×900, 173 to 204 draw
calls, 1.02 to 1.95 M triangles, 322 geometries and 37 textures, read
from the zone's own debug counters.

Weakness: Not the phone's frame rate, so `?`. The JS heap ran 347 MiB to
1,237 MiB (peak after a warp to The Leap), and the zone's NEXT.md §1
puts steady memory near 560 MB with Safari untested, a risk on iPhone.

Evidence: `Olog (session 2)`, `CR/play-checkpoints.txt`, `NEXT.md §1`.

**P7 (7).** Strength: All three parts seen. A fresh level-1 save reached
the boss and the completion card, boosted by the zone's own autopilot
with godmode and warps (both lanes say so), with band fights, an elite
and the dragon played by hand. Death and restart work (Rat Alley, the
Sump water, the Red Pole Den, the Crown and the dragon, each a clean
respawn; cash fell 838 to 797), and the zone-complete moment is real: a
成 "Nine Dragons Return to One" card, Jiulong's line, an ending card with
level, time, kills and seals, then "Walk the Stack" returns control and
opens endgame bounties.

Weakness: Neither lane beat the dragon by hand (best: 6 % of its HP
left), the Crown retry is inconsistent (P5), and nobody has walked the
main quest in one sitting by hand (the zone's NEXT.md §2).

Evidence: `O/d-050-ending.png`, `O/d-051-ending-card.png`,
`C/102-zone-complete-portrait.png`, `C/104-endgame-board-open.png`,
`C/37-real-death.png`, `C/38-checkpoint-return.png`,
`CR/bot-dragon-finish.json`.

## Category and overall scores

| Category                          | Score | ? count |
|-----------------------------------|------:|--------:|
| G Graphics                        |  6.50 |       0 |
| W Good zone, good content, good world |  6.92 |       0 |
| M Good and fun MMO                |  6.25 |       0 |
| A Well animated, well detailed    |  6.00 |       0 |
| U UI and HUD well designed        |  5.70 |       1 |
| P Polished and detailed, no slop  |  5.50 |       1 |
| **Overall**                       |  6.14 |       2 |

Opus scored the zone 6.07 overall and Codex 6.59; the merge lands at
6.14.

## Disagreements

One row only: no criterion differed by 3 or more. U4 and P6 are `?`
in both drafts (the pilot anchor and the phone rule), so they are
agreed, not split.

| Id | Opus | Codex | Merged | What settled it                         |
|----|-----:|------:|-------:|-----------------------------------------|
| W9 |    7 |     ? |      6 | Opus's 15-min log, checked against      |
|    |      |       |        | Codex's game-clock sample to 4:04       |

**W9.** Codex left W9 `?` because its first browser died at 4:04 and
the rest of its play was warped or bot-driven. Opus did time a full
15-minute window by hand on a fresh save, so the row is measured and
not `?`. Opus's clock is an estimate of active play rather than the
game's own clock (the game read 1,577 s at the pause, tool pauses
included), but Codex's exact game-clock sample matches it where they
overlap: a dense first minute, then a quiet walk to Rat Alley (Codex
had gaps of 50 s and 66 s; Opus had 1:55 to 3:35). Opus's 7 rested on
"a notice about every 35 s", counted over the first eight minutes
only. Recounted under the pilot anchor, Opus's list holds 12 notices
in 15 minutes, set pieces included. That drops the Lantern Market card
at 8:10 (the second for the same level) and the Heart of the Dragon
quest card. Nothing new came from 11:00 to 15:00. That is about one
notice per 75 s overall and one per 48 s over the first 8 minutes,
against a bar of 20 to 40 s. Interactions (about one per 100 s) and
set pieces (3:35, 9:00, 11:00) meet the bar, but the 11:00 set piece
and the 4:50 Ghost Alleys arrival were falls caused by the waypoint.
So W9 is decent, not solid: 6.

### Merge calls under 3 points apart

The brief keeps the better-supported score where the drafts are
within 2. These rows needed a check of the evidence or code first:

- **P5 (Opus 7, Codex 5, merged 6).** Codex's Crown-retry bug is
  real. In `src/core/dragon.ts` the dragon heals 15 % whenever the
  player is dead while it is engaged, and it re-engages on the next
  frame without checking `pl.dead`. So it climbs back to full HP while
  the phase never resets (`C/78-boss-return.png` shows a full bar).
  Opus's Crown deaths came from being thrown off the ring or against
  an untouched dragon, which is why its respawns looked clean. There
  are still no page errors and no soft locks, so 6.
- **M7 (Opus 4, Codex 6, merged 5).** Both are right. Ordinary melee
  is held to two swinging at once (`tokens = 2`,
  `src/actors/enemy.ts:424`), as Codex said. Ranged, cast, elite and
  boss attacks bypass the budget, which is how Opus took eight
  attackers on the Crown.
- **M5 (Opus 5, Codex 7, merged 6).** A sink exists: smith upgrades
  cost 200 to 3,500 per tier, about 35k 文 for all six weapons
  (`src/game/balance.ts`). But runs end with 75k to 137k, and Codex's
  own level-19 bag held 81,202 (`C/76-crown-respawn-bag.png`).
- **M2 (both 7, kept).** Opus's "no con colours, no grey givers" is
  confirmed in code: enemy bars carry only `elite` and `rare` classes
  (`src/ui/hud.ts`), and giver marks are `!`, `?` or blank
  (`src/core/world.ts:576`). Both lanes still scored 7, so it stays 7.
- **U1 (Opus 6, Codex 8, merged 7).** The fresh portrait title is
  strong (`C/title-fresh.png`, `O/p-002-title.png`). Opus's weak
  desktop frame was a Continue screen drawn over the saved spot, a
  wall on the Crown (`O/e-001-title-desktop.png`).
- **M9 (Opus 6, Codex 7, merged 6).** The facts agree: The camera rule (third person, first person while the bow is drawn) is met, and
  desktop aim is a hold (`src/combat/gun.ts:160`). Jake asked for the
  toggle outright, so missing it keeps this row at 6.
- **M3 and P2.** Codex's report that Mr. Ho's nameplate shows through
  solid frontage holds (`C/19-ho.png`). Opus listed Ho among the hub
  NPCs, but its log never records reaching him.

## W9 timings

Opus's hand-timed window from a fresh save, phone portrait, on an
active-play clock with tool pauses left out. Notices follow the pilot
anchor: loot, chat, streak and repeated toasts are out.

| Clock | Kind        | What                                         |
|------:|-------------|----------------------------------------------|
|  0:00 | notice      | 太平坊 Taiping Ward card, the square          |
|  0:07 | notice+int. | Sergeant Lam, "?" mark; talk with a choice   |
|  0:35 | notice      | Jade Rabbit Teahouse discovered              |
|  1:00 | interaction | Granny Mei; the wrist grapple unlocked       |
|  1:02 | notice      | Wishing Banyan discovered                    |
|  1:15 | interaction | three grapples                               |
|  1:55 | notice      | Rat Alley discovered                         |
|  2:20 | interaction | Rat Gang fight, 7 kills, level 2             |
|  3:20 | interaction | rip out the wire taps (one fumbled)          |
|  3:35 | set piece   | Rat King Lo, elite, banner                   |
|  4:20 | (not cnt.)  | Heart of the Dragon quest card               |
|  4:50 | notice      | fell down the Coin Well: Ghost Alleys card   |
|  5:30 | notice      | Lantern Market card on the climb back        |
|  6:40 | notice      | the Throat seen from the red bridge          |
|  6:50 | interaction | sweepers at the Heart Pavilion               |
|  7:10 | notice+int. | relight the seal; Jiulong speaks             |
|  7:50 | interaction | shop: buy two, sell one                      |
|  8:10 | (not cnt.)  | Lantern Market again, by the Rain Well stair |
|  9:00 | set piece   | Neon Visor Raid happening, 2:37 timer        |
| 10:00 | interaction | raid fights, levels 5 and 6                  |
| 10:40 | notice      | Auntie Seven's Noodles discovered            |
| 11:00 | set piece   | freefall down the Throat to the Sump         |
| 15:00 | (none)      | respawned at the Taiping spawn; walking      |

Codex's game-clock sample (update loop parked during tool pauses),
for the same opening:

| Game time | Notice                         | Interaction             |
|----------:|--------------------------------|-------------------------|
|      0:03 | Taiping Ward, the square       | (none)                  |
|      0:07 | Sergeant Lam                   | papers, the Mei lead    |
|      0:30 | Jade Rabbit and Granny Mei     | seal; wrist hook        |
|      0:41 | banyan anchor                  | three grapples by 0:49  |
|      1:02 | Bounty Wall                    | took Rat Tails          |
|      1:07 | Tin Hau Shrine, Keeper Tam     | took Incense Money      |
|      1:57 | Taiping Pawnshop               | (none; a blocked walk)  |
|      2:24 | Gilded Sweeper rare            | fought and killed it    |
|      3:30 | Rat Alley                      | pack; level 2 at 3:33   |
|      3:44 | three wire taps                | all cut by 3:51         |
|      3:52 | Rat King Lo                    | elite killed by 4:04    |

| Measure       | Opus, 15 min         | Codex, to 4:04       | Bar      |
|---------------|----------------------|----------------------|----------|
| Notices       | 12, ~1 per 75 s      | 11, ~1 per 22 s      | 20–40 s  |
| Interactions  | 9, ~1 per 100 s      | 9, ~1 per 27 s       | 1–2 min  |
| Set pieces    | 3: 3:35, 9:00, 11:00 | 1: Rat King, 3:52    | 5–15 min |
| Longest quiet | 11:00 to 15:00       | 2:24 to 3:30         |          |

Set pieces count as notices too (Rat King Lo is a new NPC, the raid a
new event). Opus's 15-minute window holds 10 notices in its first 8
minutes, about one per 48 s.

## Top five strengths

1. The Throat dive: hook up, step off The Leap, fall through stacked,
   distinct districts and open the red umbrella. A true signature moment
   that shows the city's height better than any map, and it works by
   hand (W7, W12).
2. One art direction held everywhere: ink outlines, blue hour, neon and
   paper lanterns as the only saturated light, calligraphy title cards,
   and menus in the same hand; the nine levels read at a glance by
   palette and landmark (G1, G5).
3. Breadth of content: 22 main quests through nine levels, 27 side
   quests, 17 bounties, timed happenings, 52 enemy types with rares and
   elites, three dungeons and a three-phase dragon (W2, W3, W4).
4. The Dragon of Nine Coils at its best: reached on purpose, with a
   marked slam, breath, sweep, adds and a rest window that pays for
   timing the hook and the rope dart (W5, M7).
5. A real hub and working systems on robust plumbing: givers with marks,
   a bounty wall, a shop that buys and sells, a quest log with tracking,
   level bands, weapons that play differently, and an autopilot that
   clears the main line with 0 anomalies (M3, M4, P5).

## Top ten gaps (ranked by how much fixing raises W and M)

1. Navigation: the straight-line waypoint walks you off well edges, into
   the Sump's black water and at solid shopfronts. Route it along
   walkable ground, draw well and water edges on the minimap, and give
   each level a top-down plan on the map (W10, W1, W9, M6, U6, U7, U9).
2. Fair fights: ranged, cast and elite attacks bypass the two-attacker
   melee budget, so the Crown pulls eight at once and gunners and
   casters fire together. Budget them too, add off-screen hit warnings
   and readable wind-ups (M7, W5, A5).
3. The Crown retry: a death heals the dragon to full while it keeps
   phase two, and the respawn drops 19 m below its checkpoint. Reset HP
   and phase together and anchor the respawn on solid ground (W5, P5,
   M12).
4. Mandatory interactables inside solid geometry: the Rat Alley wall tap
   sits in a box collider with no anchor in view, Mr. Ho stands behind
   closed frontage, and the Fort Breach door loses its interact to a
   Dragon Line dock (W1, W3, W10, M3, P4).
5. The camera in tight spaces: it sits in walls, behind poles and under
   roofs, hides the Rat King fight, and lets enemies ghost white over
   the frame (G4, P2, M7, A3).
6. An economy sink: all upgrades cost about 35k 文, while runs end on 75k
   to 137k against 8 to 600 文 goods. Add costly upgrades, cosmetics or a
   long sink, and smooth the elite payout spikes (M5, M6).
7. MMO presence: add the light chat icon and badge, async presence
   (ghosts, notes), and routines for named NPCs (M1, M4, U10, A7).
8. Secrets that announce themselves: hint at the 36 caches, 20 scrolls
   and 16 chests in the world and check that each is reachable (W8, W9).
9. Levels that mean something: stop paying XP for enemies that die as
   falls while you climb or drop, slow the early pace (level 6 before
   the fourth main quest), and add con colours and grey givers (M2, M6).
10. The quiet middle and happenings with stakes: give the backstreet
    walks a reason to stop, give the Blackout and the raids a fail
    branch with consequence and one counter, and make events visible
    from afar (W9, W11, W6).

## Fix first

No P criterion scored 0 to 2. Broken mechanics found in play or
confirmed in code:

- The waypoint leads off the Coin Well, off the Throat's rim and into
  the Sump's black water, and at solid fronts on the way to Rat Alley
  and the pawnshop (O/p-042-to-heart.png, O/p-084-to-seer.png,
  O/c-005-breach.png, C/26-rat-alley-route.png).
- Dying on the Crown heals the dragon back to full HP while it keeps
  phase two, because it re-engages a dead player every frame
  (src/core/dragon.ts:334-342); the revived Courier then fell 19 m below
  the checkpoint (C/78-boss-return.png, C/76-crown-respawn-bag.png).
- The Rat Alley wall tap, a required quest step, sits inside a solid box
  collider with no grapple anchor in view (C/29-buried-wall-tap.png,
  O/p-030-tap2-try.png, NEXT.md §3).
- At the Fort Breach the interact key takes the Dragon Line dock instead
  of the quest door and flies you 270 m away (O/c-004-fort2.png).
- Mr. Ho the pawnbroker is behind solid frontage on both approaches
  (C/19-ho.png, C/20-ho-from-south.png).
- Kills and XP are credited while the player is only falling or
  climbing, likely from enemies left below the level floor dying as
  falls (Olog, O/p-045-climb.png, src/actors/enemy.ts:532).
- Desktop right-click aim is a hold, not the toggle Jake asked for
  (src/combat/gun.ts:160, C/105-desktop-rmb-held.png).

## Verdict

Nine Dragon Stack is close to a fun MMO zone at the bar in what it holds
and how it looks: a walled city stacked nine streets high, each street
its own colour, a dive through it that no other zone has, and a dragon
on the Crown that rewards learning its windows. The breadth is real,
with 22 main quests, bounties, timed happenings, three dungeons and the
boss, and the zone's own bot can finish all of it. What stops it is how
it plays between the set pieces. The waypoint walks you off ledges, into
water and at solid walls; required interactables hide in solid geometry;
the camera sits in walls; ranged packs pile on past any budget; and a
death on the Crown leaves the boss at full HP in phase two. Money has no
real sink, and the MMO layer (chat, other people, con colours) is thin.
Both reviewers would play another zone; fix navigation, fights and the
Crown retry first and W and M would each gain about a point, because the
art and the content are already there.

```json
{
 "zone": "Nine Dragon",
 "side": "cleanroom",
 "sha": "344f9b5a3eadb1b6d6299730e476e523cfd19308",
 "author": "merged",
 "scores": {
  "G1": 7,
  "G2": 6,
  "G3": 6,
  "G4": 5,
  "G5": 8,
  "G6": 7,
  "W1": 7,
  "W2": 8,
  "W3": 8,
  "W4": 8,
  "W5": 7,
  "W6": 7,
  "W7": 8,
  "W8": 5,
  "W9": 6,
  "W10": 4,
  "W11": 7,
  "W12": 8,
  "M1": 5,
  "M2": 7,
  "M3": 7,
  "M4": 6,
  "M5": 6,
  "M6": 6,
  "M7": 5,
  "M8": 7,
  "M9": 6,
  "M10": 7,
  "M11": 6,
  "M12": 7,
  "A1": 6,
  "A2": 7,
  "A3": 7,
  "A4": 6,
  "A5": 6,
  "A6": 5,
  "A7": 5,
  "A8": 6,
  "U1": 7,
  "U2": 5,
  "U3": 4,
  "U4": null,
  "U5": 6,
  "U6": 7,
  "U7": 5,
  "U8": 7,
  "U9": 7,
  "U10": 4,
  "U11": 5,
  "P1": 6,
  "P2": 5,
  "P3": 5,
  "P4": 4,
  "P5": 6,
  "P6": null,
  "P7": 7
 },
 "opus": {
  "G1": 7,
  "G2": 6,
  "G3": 6,
  "G4": 5,
  "G5": 8,
  "G6": 7,
  "W1": 7,
  "W2": 8,
  "W3": 8,
  "W4": 8,
  "W5": 7,
  "W6": 7,
  "W7": 8,
  "W8": 5,
  "W9": 7,
  "W10": 4,
  "W11": 7,
  "W12": 8,
  "M1": 5,
  "M2": 7,
  "M3": 8,
  "M4": 6,
  "M5": 5,
  "M6": 6,
  "M7": 4,
  "M8": 7,
  "M9": 6,
  "M10": 7,
  "M11": 5,
  "M12": 6,
  "A1": 6,
  "A2": 6,
  "A3": 6,
  "A4": 6,
  "A5": 5,
  "A6": 5,
  "A7": 4,
  "A8": 5,
  "U1": 6,
  "U2": 5,
  "U3": 5,
  "U4": null,
  "U5": 6,
  "U6": 7,
  "U7": 5,
  "U8": 7,
  "U9": 7,
  "U10": 4,
  "U11": 6,
  "P1": 6,
  "P2": 5,
  "P3": 5,
  "P4": 4,
  "P5": 7,
  "P6": null,
  "P7": 7
 },
 "codex": {
  "G1": 8,
  "G2": 7,
  "G3": 7,
  "G4": 6,
  "G5": 8,
  "G6": 8,
  "W1": 7,
  "W2": 8,
  "W3": 8,
  "W4": 8,
  "W5": 8,
  "W6": 7,
  "W7": 8,
  "W8": 6,
  "W9": null,
  "W10": 5,
  "W11": 7,
  "W12": 8,
  "M1": 6,
  "M2": 7,
  "M3": 7,
  "M4": 6,
  "M5": 7,
  "M6": 7,
  "M7": 6,
  "M8": 8,
  "M9": 7,
  "M10": 7,
  "M11": 6,
  "M12": 8,
  "A1": 6,
  "A2": 7,
  "A3": 7,
  "A4": 7,
  "A5": 7,
  "A6": 6,
  "A7": 6,
  "A8": 7,
  "U1": 8,
  "U2": 5,
  "U3": 4,
  "U4": null,
  "U5": 7,
  "U6": 7,
  "U7": 5,
  "U8": 7,
  "U9": 7,
  "U10": 5,
  "U11": 5,
  "P1": 6,
  "P2": 6,
  "P3": 5,
  "P4": 4,
  "P5": 5,
  "P6": null,
  "P7": 7
 },
 "notes": {
  "G1": {
   "s": "One art direction held everywhere: ink outlines on every edge, blue-hour washes, cinnabar rails, and neon and paper lanterns as the only saturated light against low-contrast ink-blue stone, with Chinese signs in every street. The Courier's red scarf over the rainy square sells the portrait title frame, and looking up the Throat from a red bridge, or falling through the stacked rings, is a real \"what game is that\" moment.",
   "w": "The ink line sits on low-poly boxes, so close up the city reads as tidy blocks, and flat wall panels and trim lose the ruled-line texture. The first frame on the square is pleasant rather than a wow; the wow is in the wells, and common backstreets repeat one facade rhythm.",
   "e": "O/p-002-title.png, O/p-004-start.png, O/p-054-bridge.png, OS/dive.jpg, C/01-arrival.png, C/24-neon-backstreets.png, M/golden/down-the-throat.jpg, M/golden/lantern-market.jpg"
  },
  "G2": {
   "s": "Streets are dressed with lanterns on wires, signboards, stalls with awnings, overhead cables, balustrades, shrines, stools and stacked coffin homes over reflected lane markings, and each place has its own props. The furnace's stairs, heat vents and giant cylinders give the Rust Foundry its own material vocabulary.",
   "w": "Many walls are flat boxes with a window texture, closed shopfronts resolve to a few panels behind an awning, and some set pieces are bare slabs (a plain white wall at the Porcelain Barracks, Rat Alley's blank walls). Small items are simple cartons and repeated storefront pieces, with little material language beyond a flat tint and the outline.",
   "e": "O/p-068-lantern.png, O/p-081-noodles.png, O/b-031-porcelain-fight.png, O/p-031-ratalley-top.png, C/19-ho.png, C/50-rust-foundry.png, M/golden/great-furnace.jpg"
  },
  "G3": {
   "s": "Neon bleeds into mist, wet paving mirrors signs and lanterns, distance fog layers the stacked levels, and each level's sky screen sets its own light. The Blackout kills the neon in the Ghost Alleys and changes what you can read in a fight.",
   "w": "There are no cast shadows at all (no shadow pass anywhere in the source), so the Courier and enemies float on the paving. Interiors, recesses and the Sump go uniformly murky rather than moody, and a white bloom flare blows out lanterns and the top of the frame in some alleys.",
   "e": "O/p-005-square.png, O/p-026-fight-rats.png, O/c-001-sump.png, C/48-blackout-fight.png, M/golden/fort-gate.jpg, src/render/pipeline.ts"
  },
  "G4": {
   "s": "The wells, the red bridges and the south approach are framed views across and down the Stack, and title cards land over good vistas; even the quiet square shows the underside of the next street.",
   "w": "The chase camera sits inside walls in narrow lanes (it hid both the Courier and Rat King Lo in the elite fight), behind poles in dialogue, under the pavilion roof, and behind a station lamp that hides a third of the monorail frame. Enemies in the near fade ghost white over the lower frame, and secondary streets offer a close facade with none of the landmarks' scale.",
   "e": "O/p-036-ratking-fight1.png, O/p-059-seal.png, O/p-076-market.png, O/p-082-ui.png, OS/mq12.jpg, C/31-rat-king.png, M/golden/down-the-throat.jpg"
  },
  "G5": {
   "s": "The nine levels read at a glance by palette and shape: violet-magenta Lantern Market, green paper-shrine Ghost Alleys, orange Rust Foundry, blue Rail City decks, pale Cloud Pavilions, near-black Sump and storm-violet Crown. Landmarks such as the hanging pagoda and the foundry stacks carry recognition beyond palette, and the freefall shows each change in a second.",
   "w": "Within a level, districts share one kit and palette: small shops, striped awnings and slab edges recur on most levels. Some street-height transitions lean on the level banner until the next landmark is in view.",
   "e": "OS/dive.jpg, OS/combat-bands.jpg, O/b-016-glide.png, C/44-ghost-alleys.png, C/49-landscape-rail.png, C/50-rust-foundry.png, M/golden/jade-garden.jpg"
  },
  "G6": {
   "s": "Jian strokes leave glowing arcs, the crossbow charge and thunder talismans have bright trails, and there are hit sparks, death bursts, damage numbers, a gold level-up burst, rain that thickens to a sideways downpour, lightning on the Crown, a red oil-paper umbrella and the dragon's lit segments, all in one palette and all telling game state.",
   "w": "Some effects flare white and fill the frame (welders' torches, bright lanterns), and streaks and sparks crowd an enemy's silhouette at close range. Hits on big targets like the dragon read as a flash rather than a cut, and ground splash is weak next to the rain.",
   "e": "O/p-037-ratking-fight2.png, O/c-011-fort-fight.png, O/b-016-glide.png, OS/dragon1.jpg, C/35-crossbow-ads.png, C/48-blackout-fight.png, M/combat/dragon-landscape.jpg"
  },
  "W1": {
   "s": "A safe square with no enemies near spawn: Sergeant Lam checks your papers, Granny Mei hands you the wrist hook and a reason (\"the city has a dragon in it… they are going dark\"), and grapple practice comes before the first fight. Both lanes timed it: Lam by 0:07, the hook by 0:33 to 1:00, the lesson done by 0:49 to 1:15, with the waypoint and tracker always on.",
   "w": "The first waypoint points at the square's centre, not at Lam 30 m behind it, and the hook hint never marks a first usable anchor. The Rat Alley pin points across buildings into dead approaches, and the wall tap took a minute of fumbling with no anchor in view (the zone's own NEXT.md §3 lists it).",
   "e": "O/p-004-start.png, O/p-007-dialogue.png, O/p-015-grapple-reticle.png, O/p-030-tap2-try.png, C/03-lam-dialogue.png, C/08-banyan-grapple.png, C/26-rat-alley-route.png, Olog"
  },
  "W2": {
   "s": "Nine stacked districts, 46 named places in the media index, five wells, three mini dungeons (the Drowned Fort, the Golden Carp, the server pagoda) and a final arena on the Crown. The route runs from a civic delivery through night-market gangs, ghosts, a rail line, industrial pumps and the drowned fort to the hanging pagoda; both lanes fought in six bands, each with its own floor plans, weather and enemies.",
   "w": "Some places are a sign and a stall in a box street, and the Sump's dungeon approach is dark and thin. Travel between named stops is uneven, with anonymous streets and blocked direct routes between the set pieces.",
   "e": "M/zone/README.md, O/c-138..c-145-bot-dungeon.png, OS/dungeons.jpg, C/14-stack-map.png, C/53-sump-stilt-village.png, C/56-carp-desktop.png"
  },
  "W3": {
   "s": "22 main quests through all nine levels: a jade-seal delivery becomes a copper-theft investigation with a named culprit (\"Rats do not think that big. Somebody paid them.\"), then a tour of a failing city. Steps vary (talk, grapple, kill, rip taps, relight the seal, survive the blackout), with 27 side quests (Incense Money and Thirty Years of Broth give the same districts personal stakes) and 17 bounties.",
   "w": "Steps often resolve as \"walk to the pin, kill the pack\", and the autopilot runs the whole chain in about 4 minutes. \"Cut the Taps\" hides a tap inside a facade, and early side and main steps ask for different rat types from the same pocket.",
   "e": "src/game/data/quests.ts, O/p-051-quests.png, O/e-004-quests-desktop.png, C/12-keeper-tam.png, C/15-quest-log.png, C/29-buried-wall-tap.png, Olog"
  },
  "W4": {
   "s": "52 enemy types over 13 archetypes, each band with its own gang (rats, sweepers, Neon Visors with gunners, paper-bride and wired jiangshi, porcelain guards, furnace enforcers, ghost garrison, storm monks), named elites, and rares met in play (Gilded and Blue-Arc Sweepers, the Fibre-Saint). Gunners, hopping brides and bulky enforcers change how you enter a pack.",
   "w": "Elites barely soft-gate: Rat King Lo stood in a pack and went down like the rest. Many types are recolours of one archetype rig, and a rare changes its colour, health and name more than how you fight it.",
   "e": "src/game/data/enemies.ts, OS/combat-bands.jpg, O/p-056-sweepers.png, O/d-002-crown-fight.png, C/22-rare-approach.png, C/45-band-7-9-jiangshi.png, C/51-band-10-12-foundry.png"
  },
  "W5": {
   "s": "Rat King Lo only comes out after the taps are cut, three dungeon bosses have name cards and taglines (\"WHO WALKS MY WALL\", \"YOU WERE NOT ON THE LIST\"), and the Dragon of Nine Coils is reached by a deliberate lift ride, never by accident. It has a full arena language: rise, sweep, a marked slam, breath, a rest window with a pearl to strike, adds and three phases; both lanes fought it by hand (to 80 % and to 6 % of its HP).",
   "w": "Madam Xu stands on an empty terrace, the dungeon bosses were seen only under the bot, and the Rat King fight vanishes when the camera enters a facade. A death on the Crown heals the dragon to full while it keeps phase two (see P5), and its sweep took 902 HP in about 6 s from a fighter that did not dodge.",
   "e": "OS/dragon1.jpg, OS/combat-boss.jpg, O/c-142-bot-dungeon.png, C/31-rat-king.png, C/64-dragon-slam-warning.png, C/66-strike-the-pearl.png, C/78-boss-return.png, src/core/dragon.ts"
  },
  "W6": {
   "s": "Timed happenings (Neon Visor Raid, Blackout, Typhoon Signal No. 10, Market Rush, Ghost Procession), a bounty wall of 17 notices, three dungeons hall by hall, an opera ambush and a fight on the monorail roof. The Blackout makes finding targets a combat task, and the Crown rewards learning when to dodge and hook back in.",
   "w": "Most activities come down to the same melee scrum in a different place; no waves, arena rules or hunt with a twist were seen. Bounties share kill counters with the main route's packs, and the Pit rounds and later dungeons were seen only under the bot or in code.",
   "e": "O/p-077-raid.png, O/b-008-blackout-fight.png, O/e-003-bounty-board.png, C/11-bounty-wall.png, C/48-blackout-fight.png, C/66-strike-the-pearl.png, src/game/data/happenings.ts"
  },
  "W7": {
   "s": "The brief's toys work by hand for both lanes: grapple any sign, a freefall of 45 to 108 m through level after level from The Leap, the red umbrella glide (about 2.7 m/s sink), helix stairs and the vein lift, plus a monorail, a cable car and Dragon Line fast travel. The dive is the best thing in the zone.",
   "w": "No puzzles or races, and a stair flight takes 14 to 22 s per level. The Leap's rail needs a second jump, anchors are hard to spot from street height, and the rides were only run under the bot.",
   "e": "OS/dive.jpg, O/b-016-glide.png, O/p-045-climb.png, C/08-banyan-grapple.png, C/107-throat-leap.png, C/112-umbrella-pullout.png, M/clips/freefall.mp4, M/clips/monorail.mp4"
  },
  "W8": {
   "s": "The code places 20 scrolls, 36 caches, 16 chests, nine dragon seals and tile sets, and the map counts seals. The glowing Seer's bowl gave a White Dragon tile, one of a set of five, and unannounced rares sit between objectives.",
   "w": "Nothing in the world points at a find: Opus found none in about 40 minutes, and Codex found the tile only with an outside location hint. Side markers sometimes sit behind buildings, and the zone's NEXT.md §5 says nobody has checked that the caches are reachable or worth the detour.",
   "e": "src/game/data/interactables.ts, C/113-seers-tile.png, C/22-rare-approach.png, NEXT.md §5, Olog"
  },
  "W9": {
   "s": "The opening is dense. Codex's game-clock sample met 11 notices and 9 interactions in 4:04; Opus's full hand-timed window had a notice about every 48 s over the first 8 minutes, an interaction about every 100 s, and set pieces at 3:35 (Rat King Lo), 9:00 (the Neon Visor Raid) and 11:00 (the freefall). Calligraphy title cards announce each new place, and play ebbs between talk, traversal and fights.",
   "w": "Over the full 15 minutes notices fall to about one per 75 s, below the 20 to 40 s bar, with quiet stretches in the backstreets to Rat Alley (gaps of 50 s and 66 s, and 1:55 to 3:35) and nothing new from 11:00 to 15:00. Two of the set pieces were falls caused by the straight-line waypoint, not planned beats.",
   "e": "W9 table below, Olog, CR/review-notes.md (W9 timings)"
  },
  "W10": {
   "s": "Main avenues are wide, the helix stairs read, and route marks name the well between levels (\"↑ Taiping Ward · Coin Well\"); the Throat is a memorable link between levels.",
   "w": "The waypoint is a straight line: it walked Opus off the Coin Well, off the Throat's rim from the Lantern Market to the Sump, and into the Sump's black water, and pointed Codex at solid fronts at the pawnshop and on the way to Rat Alley. Lanes snag on walls and barrels, the Rat Alley wall tap is buried in a solid facade, and the Fort Breach door shares an interact spot with a Dragon Line dock that flew Opus 270 m away.",
   "e": "O/p-042-to-heart.png, O/p-084-to-seer.png, O/c-004-fort2.png, O/c-005-breach.png, O/p-076-market.png, C/20-ho-from-south.png, C/26-rat-alley-route.png, C/29-buried-wall-tap.png, Olog"
  },
  "W11": {
   "s": "Happenings start on their own with a banner, a countdown (2:37 for the Raid, 3:41 for the Typhoon Signal), a counter and a map pin. Shek's Blackout turns the street dark at once, and winning it shows a \"Blackout is over\" card.",
   "w": "No fail branch was seen to play out; expiry is a brief \"passes\" toast with little consequence. Pins reach only as far as the minimap, so nothing is seen from afar, and the Blackout's event counter and quest counter look like the same job mid-fight.",
   "e": "O/p-077-raid.png, O/b-009-blackout-fight2.png, O/d-001-crown.png, C/47-blackout-live.png, C/48-blackout-fight.png, src/core/weather.ts, src/game/data/happenings.ts"
  },
  "W12": {
   "s": "Height is the zone's idea, and it runs through the quests, the movement and the boss: the stacked walled city, the wells, the dive and the umbrella, the Lantern Child and Granny Mei, and the dragon coiling round the Crown. A balcony hook, then a dive across floors, then a dragon overhead is a signature run only this zone has.",
   "w": "The density is felt in the wells more than on the street, where a level can read as a wide plaza ringed by boxes from one shared street kit. Weak paths into the big moments let less of the city deliver on its idea.",
   "e": "OS/dive.jpg, O/b-016-glide.png, O/d-051-ending-card.png, C/08-banyan-grapple.png, C/112-umbrella-pullout.png, C/84-phase-three.png, M/trailer/README.md"
  },
  "M1": {
   "s": "Crowds walk and repath through the streets, NPCs sit on stools and turn to you, givers call you on the radio, and happenings start without you. Taiping Ward is a believable civic centre with a ward watch, a shrine, a teahouse and a bounty clerk.",
   "w": "There are no other adventurers, no ghosts or notes, no chat and no world chatter. Named NPCs hold fixed poses by their interaction points, with no routine between places.",
   "e": "O/p-005-square.png, C/01-arrival.png, M/features/crowd.jpg, src/core/crowd.ts, Olog"
  },
  "M2": {
   "s": "Levels 1 to 20 come from kills, with a max-HP rise you feel; each district shows its band on the map (\"Lv 1–3\", \"Lv 7–9\"), nameplates carry level and name, givers show \"!\" and \"?\", and level-ups land with a gold 升 card.",
   "w": "Nameplates have no con colours and givers never go grey (the HUD styles only elite and rare). Levels come fast (6 before the fourth main quest), turn-ins pay XP too, and kills and XP were credited while Opus was only falling or climbing; a likely cause is that enemies left below the player's level floor die as falls, and every enemy death pays XP.",
   "e": "O/p-047-map.png, O/b-008-blackout-fight.png, O/p-045-climb.png, C/14-stack-map.png, C/27-rat-alley-fight.png, src/ui/hud.ts, src/core/world.ts, src/actors/enemy.ts, Olog"
  },
  "M3": {
   "s": "Nine Dragon Square is a real hub: Sergeant Lam at the arch, Granny Mei's teahouse and shop, Clerk Wong at the bounty wall, Keeper Tam's shrine, Mr. Ho the pawnbroker, Dr. Fong the bonesetter and Little Pearl at the banyan, all marked. Both lanes took work from the wall and from Tam, and used Mei's shop.",
   "w": "Vendors are dialogue options, not stalls you browse, and the square is a wide, bare plaza. Mr. Ho's nameplate sits behind solid frontage on both approaches Codex tried, and finding vendors relies on knowing the alleys.",
   "e": "O/e-002-desktop-explore.png, O/e-003-bounty-board.png, O/p-060-mei2.png, C/11-bounty-wall.png, C/12-keeper-tam.png, C/19-ho.png, C/20-ho-from-south.png"
  },
  "M4": {
   "s": "Accept, track, turn in and talk all worked in play, with choices in dialogue, and main and side quests pin in one journal. The shop bought (Aged Pu'er 55, Egg Tart 8) and sold (Brass Button +3, Scrap Iron +4) in a tap, and bounties are taken from the board.",
   "w": "There is no chat system at all. The shop sits behind dialogue branches that a quest can replace, some turn-ins fire before the player reaches the choice, and dialogue pops up mid-walk and blocks movement until dismissed.",
   "e": "O/p-061-shop-bought.png, O/p-063-shop-sold.png, O/p-008-dialogue-choice.png, C/41-shop-buy.png, C/42-shop-sell.png, C/15-quest-log.png"
  },
  "M5": {
   "s": "Kills drop cash, food, tonics and materials (Scrap Iron, Neon Tube, Scorched Paper Tag), Rat King Lo dropped cash, materials and a charm, rarities are coloured in the feed, and the smith upgrades six weapons for cash and materials.",
   "w": "The sink is far too small: every smith upgrade together costs about 35k 文 (200 to 3,500 per tier) and shop items cost 8 to 600, while runs reached 75k to 137k 文 and Codex's level-19 bag held 81,202. Elite payouts dwarf street rewards and remove the cost of healing early on.",
   "e": "O/d-051-ending-card.png, O/p-062-shop-sell.png, O/e-006-bag-desktop.png, C/32-rat-king-defeated.png, C/76-crown-respawn-bag.png, src/game/balance.ts, src/game/data/shops.ts"
  },
  "M6": {
   "s": "Every quest ends on a reward line and a title card; a Rat Alley fight banked XP, raised max HP and unlocked the next step; weapons unlock by level and upgrade, and earned charms changed a boss retry. Opus's hand 15-minute session ended on a raid cleared and two level-ups.",
   "w": "Getting stronger is not felt much: the next band scales to match, loot is mostly vendor fodder, and the cash glut removes choices. Navigation friction eats the road between payoffs, and the session's best moment was an accidental fall.",
   "e": "O/p-080-raid-done.png, O/p-065-bag-weapons.png, C/27-rat-alley-fight.png, C/32-rat-king-defeated.png, C/77-equipped-charms.png, Olog"
  },
  "M7": {
   "s": "Combos, a heavy, a skill, a dodge and six weapons that play differently (jian lunge, crossbow charge, guandao sweep, rope dart), damage numbers, ground-telegraphed lightning, a red slam marker, and a dragon that rests to give an opening. Ordinary melee is held to two swinging at once by an attack-token budget.",
   "w": "Ranged, cast, elite and boss attacks bypass that budget, so fights still pile up: three rats in a lane, eight Crown enemies aggroed at once (902 HP to 0 in about 3 s), and gunners at the Red Pole Den and casters at the Storm Temple starting together. HP fell 66 to 12 on the Rain Well stair with no attacker on screen and no off-screen warning, and the Rat King's wind-up was unreadable with the camera in a storefront.",
   "e": "O/p-026-fight-rats.png, O/d-002-crown-fight.png, OS/dragon2.jpg, C/36-band-4-6-fight.png, C/58-band-16-18-crown-fight.png, C/64-dragon-slam-warning.png, src/actors/enemy.ts, Olog"
  },
  "M8": {
   "s": "Sprint, double jump, dodge, grapple zip, glide, freefall and a pile of rides (monorail, cable car, vein lift, Dragon Line) make the vertical city fun to cross. Starts are clean, the jump and grapple respond, and the glide sinks at a slow, steerable 2.7 m/s.",
   "w": "There is no mount, a stair flight takes 14 to 22 s, and walking a level end to end is long. Dense streets and soft camera steering make a heading hard to hold, and a lunge among low awnings can carry the Courier metres off line.",
   "e": "O/b-016-glide.png, O/p-016-grapple-zip.png, O/p-045-climb.png, C/04-square-to-teahouse.png, C/49-landscape-rail.png, C/112-umbrella-pullout.png"
  },
  "M9": {
   "s": "The camera rule (third person, first person while the bow is drawn) is met: drawing the crossbow (2) swaps to first person with the bow in view, an ammo count and an aim button, holstering (F) returns to third person, and melee stays third person. In the Dragon fight the third-person focus helps reacquire its head.",
   "w": "On desktop, right-click aim is a hold, not the toggle Jake asked for: Codex measured aim at 1.00 while held and 0.00 on release, and the gun code reads inp.isHeld('aim').",
   "e": "O/b-004-crossbow-drawn.png, C/34-band-4-6-crossbow.png, C/105-desktop-rmb-held.png, C/106-desktop-rmb-up.png, M/hud/crossbow-aim-l.jpg, src/combat/gun.ts:160"
  },
  "M10": {
   "s": "Coverage only. Nine music moods (title, peace, explore, tension, combat, boss, final boss, victory, silence), 91 SFX ids (wet-stone steps, grapple, umbrella, blackout, thunder, gong, cable-car bells, a train chime), ambience per level with separate rain and storm loops, and an NPC voice module.",
   "w": "Music is by mood, not by place, so most districts share the explore mood. Nobody has listened (the zone's NEXT.md §1); mix, transitions and loudness are unmeasured, so the sound itself stays `?` until Jake hears it.",
   "e": "src/core/audio/types.ts, src/core/audio/sfx.ts, src/core/audio/ambience.ts, src/core/game.ts, NEXT.md §1"
  },
  "M11": {
   "s": "Weather rotates (dry, drizzle, downpour, the typhoon on the Crown) and changes visibility and movement, down to losing the umbrella on the Crown. Happenings recur, and after the ending \"Walk the Stack\" opens a board with Iron Kite, Hollow Emperor and Coil Wardens, with collections and seals still to find.",
   "w": "There is no day and night by design (always blue hour), and event resets are local to a district with no meta clock. Nothing shows the contracts and collections holding a player past their first reward.",
   "e": "O/d-051-ending-card.png, C/104-endgame-board-open.png, C/57-storm-temple.png, C/113-seers-tile.png, src/core/weather.ts, M/README.md"
  },
  "M12": {
   "s": "The dive, the umbrella, the stacked districts and the Dragon's rest windows made both reviewers want the next zone, and the boss pulled Codex back for a second try with earned charms.",
   "w": "The waypoint walks, the camera in walls, the unbudgeted ranged pile-ups and the Crown retry cost momentum, and neither lane beat the dragon by hand (best: 6 % of its HP left). A \"yes, if it fixes navigation and fights\".",
   "e": "C/112-umbrella-pullout.png, C/77-equipped-charms.png, C/96-boss-last-health.png, OS/dragon2.jpg, Olog"
  },
  "A1": {
   "s": "The Courier reads at phone size: a straw hat, a long red scarf that streams behind, a dark coat with red trim, a glowing wrist hook and a neon jian. Weapons show in the hand, and the crossbow has its own first-person model and sight.",
   "w": "A low-poly figure of boxes with blocky fingers and limbs, a dark block for a face and little surface work. Gear does not change the outfit; only weapons and the umbrella show.",
   "e": "O/e-002-desktop-explore.png, O/b-006-to-altar.png, C/01-arrival.png, C/35-crossbow-ads.png, C/78-boss-return.png"
  },
  "A2": {
   "s": "Clear starts and stops on the square, a scarf that follows turns and acceleration, and legible states for the run, dodge, landing, zip, fall pose and arms-out umbrella glide.",
   "w": "The run looks stiff in stills, and feet on stairs went unjudged. The short hop and tight-space lunge move the camera faster than you can read the ground, and at close angles the coat hides how near the Courier is to a rail.",
   "e": "C/04-square-to-teahouse.png, C/111-drop-below-terraces.png, O/b-016-glide.png, O/p-016-grapple-zip.png, M/clips/square-walk.mp4"
  },
  "A3": {
   "s": "Swings leave long glowing arcs, lunges have reach, heavy hits freeze a frame and shake the camera, enemies are knocked flat and kills burst; the guandao's wide sweep plays differently from the quick jian chain.",
   "w": "At phone size the Courier's body barely moves inside the big arc, and hits on the dragon are a flash. Chained lunges carry the player far down an alley, and downed foes at the frame edge vanish into nearby geometry.",
   "e": "O/c-011-fort-fight.png, C/36-band-4-6-fight.png, C/51-band-10-12-foundry.png, M/combat/jian-combo.jpg, M/hud/combat-l.jpg, src/core/game.ts"
  },
  "A4": {
   "s": "Archetypes are distinct by silhouette: low rolling sweepers, club-raising rats, white porcelain guards with lances, tall pale paper brides, visored triads, tall foundry units, monks, hornets and a long segmented dragon.",
   "w": "Inside an archetype the types are recolours (a rare's gold tint and louder plate do most of the work), early human variants share one body, and the models are as blocky as the hero.",
   "e": "OS/combat-bands.jpg, O/c-010-fort-in.png, O/d-001-crown.png, C/22-rare-approach.png, C/45-band-7-9-jiangshi.png, M/combat/dragon-landscape.jpg"
  },
  "A5": {
   "s": "Enemies idle, chase and swing; sweepers rush differently from shiv carriers, the rat lifts its club, jiangshi hop, and the dragon rises, coils, sweeps, slams, breathes and rests in ways tied to its openings.",
   "w": "Opus could not read a wind-up before the hits that hurt most, and at the Storm Temple Codex could not tie simultaneous attack starts to their casters. Many ordinary enemies share one pursuer gait, and enemies behind a wall stood idle or stuck in chase while in reach.",
   "e": "O/p-035-ratking.png, OS/dragon1.jpg, C/29-buried-wall-tap.png, C/66-strike-the-pearl.png, src/core/dragon.ts, Olog"
  },
  "A6": {
   "s": "Every named NPC has a two-language plate and a role (\"Keeper of the Jade Rabbit\", \"Bounty Clerk\") and a distinct colour, hat or prop; Granny Mei has her bun and jacket, and Lam looks the ward watch.",
   "w": "Bodies share one blocky rig, and the dialogue close-up puts the simple faces and shared limbs in full view. Walkers and stall staff are known mostly by outfit colour or title.",
   "e": "O/e-002-desktop-explore.png, O/p-007-dialogue.png, C/40-jade-rabbit-shop-dialogue.png, C/03-lam-dialogue.png, M/features/crowd.jpg"
  },
  "A7": {
   "s": "NPCs idle, sit on stools and turn to face you; Mei and Tam have seated and shrine poses, crowd walkers really cross the streets and turn as they repath, and the camera cuts in for talks.",
   "w": "There are no talk gestures: the close-up holds one pose through many lines. Named givers have no routine, and none react to a fight beside them (Priest Shek stood through the Blackout brawl at his altar).",
   "e": "O/b-008-blackout-fight.png, O/p-012-mei.png, C/40-jade-rabbit-shop-dialogue.png, C/12-keeper-tam.png, src/core/crowd.ts"
  },
  "A8": {
   "s": "The dragon is a long, coiling, segmented serpent with legs and a lit spine; its head leads, the coils follow, and its profile changes before a slam or sweep. The rides (monorail, cable car, lift) move readably.",
   "w": "There are no mounts, and the only creatures besides the boss are small hornets that read only by their bright marks. Up close the dragon's segments and the carriage furnishings are stacked boxes.",
   "e": "OS/dragon1.jpg, C/84-phase-three.png, C/60-crown-landing.png, C/49-landscape-rail.png, M/clips/dragon.mp4, M/clips/cable-car.mp4"
  },
  "U1": {
   "s": "A vertical 九龍疊城 in brush type with a red 信 seal and \"Nine streets · one storm · one courier\" over the live rainy square; a fresh save shows one clear start control, and Continue shows level and place. The portrait title is a strong first frame.",
   "w": "The backdrop is wherever the save stands: Opus's desktop Continue sat in front of a dark wall with a glowing purple slab mid-frame. The loading and live cards are nearly the same, so the handoff is easy to miss on a fast load.",
   "e": "O/p-002-title.png, O/e-001-title-desktop.png, C/title-fresh.png, C/boot.png, M/hud/title-p.jpg"
  },
  "U2": {
   "s": "On style: the same calligraphy, a thin gold progress line and \"墨未乾 the ink is still wet\", with no engine status shown; level streams hide behind calligraphy title cards.",
   "w": "A title on black, not a detailed screen worth looking at (OB8): no art, map or lore to read during a long load.",
   "e": "O/p-001-loading.png, C/boot.png, O/p-042-to-heart.png"
  },
  "U3": {
   "s": "HP is a slim bar, toasts are one line, the action buttons are icon-first, and the grapple reticle shows only when an anchor qualifies.",
   "w": "HP, XP and level are always on, in or out of a fight, and the quest tracker holds a permanent quarter of the portrait screen. Banners, a loot feed of up to six lines, markers, an event tracker and two fire buttons can all be up at once; the level-up banner overlapped a loot line, and \"The black water bites\" stacked three times.",
   "e": "O/p-037-ratking-fight2.png, O/b-008-blackout-fight.png, O/p-084-to-seer.png, C/01-arrival.png, C/34-band-4-6-crossbow.png, C/48-blackout-fight.png"
  },
  "U4": {
   "s": "Measured in emulation by both lanes. Portrait 402×874: a left stick bottom-left and seven right buttons in melee (attack about 84×84 px at x298/y746; skill, dodge, grapple, jump, potion and swap at 46 to 62 px), icons with one Chinese glyph each. Landscape 874×402 moves the minimap left with the tracker under it and the bars to the foot, and keeps the cluster bottom-right (primary 84 px, about 21 % of the height); attack, jump and dodge kept their centres across a draw.",
   "w": "Per the pilot anchor this is `?` for every lane: real iPhone touch and safe areas are unmeasured. Drawing the crossbow adds aim, reload and an off-hand fire button bottom-left, nine buttons in all, over the seven-button budget, and the loot feed slides under the stick.",
   "e": "O/b-006-to-altar.png, O/e-011-landscape-walk.png, C/34-band-4-6-crossbow.png, C/114-landscape-ranged.png, C/49-landscape-rail.png, M/hud/combat-p.jpg, M/hud/combat-l.jpg"
  },
  "U5": {
   "s": "Desktop has its own layout: a minimap top-right, a centred hotbar with key labels (LMB, RMB, Q, SHIFT, SPACE, F, H, E), HP and level over it, large boss strips and big tabbed menus, and the middle stays open for the dragon, ground circles and markers.",
   "w": "Sparse for a GW2 or Black Desert class HUD: no chat, no buff row, no target frame outside boss bars and no cooldown detail. Rarely used slots stay on the bar, and there is no density setting.",
   "e": "O/e-002-desktop-explore.png, OS/hud-d.jpg, C/56-carp-desktop.png, C/64-dragon-slam-warning.png"
  },
  "U6": {
   "s": "A round minimap that turns with the camera: a north tick, the player arrow, building footprints and streets, quest diamonds on the rim, \"!\" givers, hostile dots, and the level name under it.",
   "w": "It shows no well edges or water as danger, which is what dropped or killed Opus, and no height in a city that is all height. Rim markers cluster when the target is out of range, and the fixed 62 m radius cannot show the turn to a target several blocks away or on another level.",
   "e": "O/p-005-square.png, O/e-002-desktop-explore.png, C/26-rat-alley-route.png, C/49-landscape-rail.png, src/ui/minimap.ts"
  },
  "U7": {
   "s": "A clean vertical stack of the nine levels, each with its band, a one-line description and the tracked target, plus Dragon Line docks with travel from attuned stops once unlocked (\"此處 HERE\"). Scored against the single-zone cap of 8.",
   "w": "An itinerary, not a map: no top-down plan of any level, no pins on places, no fog, no legend and no path from a landmark to a stair entrance. The small minimap is the only plan for turns.",
   "e": "O/p-047-map.png, O/e-005-map-desktop.png, C/14-stack-map.png"
  },
  "U8": {
   "s": "One Bag holds a stats row (level, HP, damage, defence, crit, XP bar, time on the road), items with filters by kind, three charm slots that both lanes equipped, and six weapons with equip state and unlock milestones; items show effect and count, and the smith screen upgrades weapons.",
   "w": "There is no paperdoll or gear view; items are text tiles without icons in long lists that are hard to compare on portrait, and stats are numbers with no preview on the model.",
   "e": "O/p-050-bag.png, O/p-065-bag-weapons.png, O/e-006-bag-desktop.png, C/16-courier-bag.png, C/77-equipped-charms.png, M/hud/smith-d.jpg"
  },
  "U9": {
   "s": "The tracker names the quest, the step and each objective with a live counter and a hint line; the world waypoint shows a label and distance, route marks name the well between levels, and the log splits main, side and bounties with reward and Tracking buttons.",
   "w": "The waypoint is a bearing that ignores drops, water and walls, so it misleads on elevated or buried objectives (W10). The tracker is too big on portrait, and the log lists many far-off jobs in a narrow scroll.",
   "e": "O/b-006-to-altar.png, O/p-043-to-heart.png, O/e-004-quests-desktop.png, C/15-quest-log.png, C/29-buried-wall-tap.png"
  },
  "U10": {
   "s": "The shop is quick: Buy and Sell tabs, price and count on each row, one tap to buy with a quick confirm, in the same editorial type as the other panels; the bounty board is a lovely pinned-paper sheet.",
   "w": "There is no chat at all, not even an icon and a badge, so half of this criterion is missing. Shops open only through vendor dialogue, and the portrait list shows few rows without scrolling.",
   "e": "O/p-061-shop-bought.png, O/p-063-shop-sold.png, O/e-003-bounty-board.png, C/41-shop-buy.png, C/42-shop-sell.png"
  },
  "U11": {
   "s": "No dev chrome reaches a player in any layout (debug handles live in the console and URL flags); there is a local interact prompt, and the grapple reticle lights when an anchor qualifies.",
   "w": "There is no first-time hint for the grapple or the glide: the hook lesson repeats a generic line without marking a first anchor, the wall tap never gets a spatial hint, and tracker hints stay up for the whole step. The settings page carries a paragraph of touch instructions, and \"Call the Dragon Line\" can show while the system is still asleep.",
   "e": "O/p-052-settings.png, O/p-015-grapple-reticle.png, C/08-banyan-grapple.png, C/29-buried-wall-tap.png, C/38-checkpoint-return.png"
  },
  "P1": {
   "s": "No grid floors, stencils or grey stand-ins anywhere either lane went; named routes use placed signs, lanterns, awnings and ground finishes, and the Throat and the rail are built from recognisable structures.",
   "w": "Some structures are bare slabs (the Porcelain Barracks wall, the glowing purple block behind the desktop title), backstreet props and light panels are plain boxes, and building backs are window-textured boxes. An objective can be a generic beacon, or vanish inside one of those boxes.",
   "e": "O/b-031-porcelain-fight.png, O/e-001-title-desktop.png, O/p-031-ratalley-top.png, C/24-neon-backstreets.png, C/29-buried-wall-tap.png"
  },
  "P2": {
   "s": "One style from the title to the ending card: ink edges, muted masonry, lantern warmth and gold UI trim, with quest writing, shop goods and place names all made for the same city.",
   "w": "Many things do not sit right: the camera in walls and behind poles, enemies ghosting white over the lower frame, a lamp eating the monorail frame, banners over the loot feed, and Mr. Ho's shop shown as open while its frontage hides him. Repeated awnings and bare backs make off-axis views look less made than the landmarks.",
   "e": "O/p-036-ratking-fight1.png, OS/mq12.jpg, O/b-008-blackout-fight.png, O/p-076-market.png, C/19-ho.png, C/20-ho-from-south.png"
  },
  "P3": {
   "s": "The wells and landmark silhouettes hold up from street and raised views, including the central bore of the Stack, and a top-down look over Rat Alley showed real roofs and lanes.",
   "w": "Neither lane ran a formal 360° orbit. Box towers and flat walls seen close are unfinished from the side, looking up after a hook or turning in Rat Alley gives a flat underside or a near wall, and the Sump is mostly dark.",
   "e": "O/p-031-ratalley-top.png, OS/dive.jpg, O/c-001-sump.png, C/08-banyan-grapple.png, C/31-rat-king.png"
  },
  "P4": {
   "s": "Grapple zips land, the glide and freefall behave, a long drop lands on a bridge without a bounce, and street and wall boundaries mostly hold.",
   "w": "The Courier snags on low props, the camera clips walls and enemies, enemies stand stuck behind walls, the black water throws you back with damage, and kills are credited while only falling. The Rat Alley wall tap sits inside a solid box collider, and Mr. Ho's interact point is behind solid frontage.",
   "e": "O/p-030-tap2-try.png, O/p-076-market.png, O/c-005-breach.png, O/p-045-climb.png, C/29-buried-wall-tap.png, C/20-ho-from-south.png, C/31-rat-king.png"
  },
  "P5": {
   "s": "No page errors in either lane (Codex's browser-errors.txt is empty), no soft locks, and the autopilot cleared all 22 main quests with 0 anomalies and 0 fallbacks; ordinary deaths respawned cleanly and quest progress survived them.",
   "w": "Dying on the Crown heals the dragon to full while it keeps phase two: the 15 % death heal re-applies each frame because re-engaging does not check that the player is dead (seen at 10,550 to 24,544 HP), and the revived Courier then fell 19 m below the stored checkpoint. The Fort Breach door loses its interact to a Dragon Line dock, and water and wells drop you levels below the quest. The browser and server deaths in both lanes came from outside the zone.",
   "e": "C/75-third-cycle-warning.png, C/76-crown-respawn-bag.png, C/78-boss-return.png, src/core/dragon.ts:334-342, O/c-004-fort2.png, O/c-005-breach.png, CR/review-notes.md (Combat checks), Olog"
  },
  "P6": {
   "s": "Headless Chrome on a shared machine at DPR 1: 53 to 60 fps at phone sizes and 59 to 60 at 1440×900, 173 to 204 draw calls, 1.02 to 1.95 M triangles, 322 geometries and 37 textures, read from the zone's own debug counters.",
   "w": "Not the phone's frame rate, so `?`. The JS heap ran 347 MiB to 1,237 MiB (peak after a warp to The Leap), and the zone's NEXT.md §1 puts steady memory near 560 MB with Safari untested, a risk on iPhone.",
   "e": "Olog (session 2), CR/play-checkpoints.txt, NEXT.md §1"
  },
  "P7": {
   "s": "All three parts seen. A fresh level-1 save reached the boss and the completion card, boosted by the zone's own autopilot with godmode and warps (both lanes say so), with band fights, an elite and the dragon played by hand. Death and restart work (Rat Alley, the Sump water, the Red Pole Den, the Crown and the dragon, each a clean respawn; cash fell 838 to 797), and the zone-complete moment is real: a 成 \"Nine Dragons Return to One\" card, Jiulong's line, an ending card with level, time, kills and seals, then \"Walk the Stack\" returns control and opens endgame bounties.",
   "w": "Neither lane beat the dragon by hand (best: 6 % of its HP left), the Crown retry is inconsistent (P5), and nobody has walked the main quest in one sitting by hand (the zone's NEXT.md §2).",
   "e": "O/d-050-ending.png, O/d-051-ending-card.png, C/102-zone-complete-portrait.png, C/104-endgame-board-open.png, C/37-real-death.png, C/38-checkpoint-return.png, CR/bot-dragon-finish.json"
  }
 },
 "verdict": "Nine Dragon Stack is close to a fun MMO zone at the bar in what it holds and how it looks: a walled city stacked nine streets high, each street its own colour, a dive through it that no other zone has, and a dragon on the Crown that rewards learning its windows. The breadth is real, with 22 main quests, bounties, timed happenings, three dungeons and the boss, and the zone's own bot can finish all of it. What stops it is how it plays between the set pieces. The waypoint walks you off ledges, into water and at solid walls; required interactables hide in solid geometry; the camera sits in walls; ranged packs pile on past any budget; and a death on the Crown leaves the boss at full HP in phase two. Money has no real sink, and the MMO layer (chat, other people, con colours) is thin. Both reviewers would play another zone; fix navigation, fights and the Crown retry first and W and M would each gain about a point, because the art and the content are already there.",
 "top_strengths": [
  "The Throat dive: hook up, step off The Leap, fall through stacked, distinct districts and open the red umbrella. A true signature moment that shows the city's height better than any map, and it works by hand (W7, W12).",
  "One art direction held everywhere: ink outlines, blue hour, neon and paper lanterns as the only saturated light, calligraphy title cards, and menus in the same hand; the nine levels read at a glance by palette and landmark (G1, G5).",
  "Breadth of content: 22 main quests through nine levels, 27 side quests, 17 bounties, timed happenings, 52 enemy types with rares and elites, three dungeons and a three-phase dragon (W2, W3, W4).",
  "The Dragon of Nine Coils at its best: reached on purpose, with a marked slam, breath, sweep, adds and a rest window that pays for timing the hook and the rope dart (W5, M7).",
  "A real hub and working systems on robust plumbing: givers with marks, a bounty wall, a shop that buys and sells, a quest log with tracking, level bands, weapons that play differently, and an autopilot that clears the main line with 0 anomalies (M3, M4, P5)."
 ],
 "top_gaps": [
  "Navigation: the straight-line waypoint walks you off well edges, into the Sump's black water and at solid shopfronts. Route it along walkable ground, draw well and water edges on the minimap, and give each level a top-down plan on the map (W10, W1, W9, M6, U6, U7, U9).",
  "Fair fights: ranged, cast and elite attacks bypass the two-attacker melee budget, so the Crown pulls eight at once and gunners and casters fire together. Budget them too, add off-screen hit warnings and readable wind-ups (M7, W5, A5).",
  "The Crown retry: a death heals the dragon to full while it keeps phase two, and the respawn drops 19 m below its checkpoint. Reset HP and phase together and anchor the respawn on solid ground (W5, P5, M12).",
  "Mandatory interactables inside solid geometry: the Rat Alley wall tap sits in a box collider with no anchor in view, Mr. Ho stands behind closed frontage, and the Fort Breach door loses its interact to a Dragon Line dock (W1, W3, W10, M3, P4).",
  "The camera in tight spaces: it sits in walls, behind poles and under roofs, hides the Rat King fight, and lets enemies ghost white over the frame (G4, P2, M7, A3).",
  "An economy sink: all upgrades cost about 35k 文, while runs end on 75k to 137k against 8 to 600 文 goods. Add costly upgrades, cosmetics or a long sink, and smooth the elite payout spikes (M5, M6).",
  "MMO presence: add the light chat icon and badge, async presence (ghosts, notes), and routines for named NPCs (M1, M4, U10, A7).",
  "Secrets that announce themselves: hint at the 36 caches, 20 scrolls and 16 chests in the world and check that each is reachable (W8, W9).",
  "Levels that mean something: stop paying XP for enemies that die as falls while you climb or drop, slow the early pace (level 6 before the fourth main quest), and add con colours and grey givers (M2, M6).",
  "The quiet middle and happenings with stakes: give the backstreet walks a reason to stop, give the Blackout and the raids a fail branch with consequence and one counter, and make events visible from afar (W9, W11, W6)."
 ],
 "fix_first": [
  "The waypoint leads off the Coin Well, off the Throat's rim and into the Sump's black water, and at solid fronts on the way to Rat Alley and the pawnshop (O/p-042-to-heart.png, O/p-084-to-seer.png, O/c-005-breach.png, C/26-rat-alley-route.png).",
  "Dying on the Crown heals the dragon back to full HP while it keeps phase two, because it re-engages a dead player every frame (src/core/dragon.ts:334-342); the revived Courier then fell 19 m below the checkpoint (C/78-boss-return.png, C/76-crown-respawn-bag.png).",
  "The Rat Alley wall tap, a required quest step, sits inside a solid box collider with no grapple anchor in view (C/29-buried-wall-tap.png, O/p-030-tap2-try.png, NEXT.md §3).",
  "At the Fort Breach the interact key takes the Dragon Line dock instead of the quest door and flies you 270 m away (O/c-004-fort2.png).",
  "Mr. Ho the pawnbroker is behind solid frontage on both approaches (C/19-ho.png, C/20-ho-from-south.png).",
  "Kills and XP are credited while the player is only falling or climbing, likely from enemies left below the level floor dying as falls (Olog, O/p-045-climb.png, src/actors/enemy.ts:532).",
  "Desktop right-click aim is a hold, not the toggle Jake asked for (src/combat/gun.ts:160, C/105-desktop-rmb-held.png)."
 ]
}
```
