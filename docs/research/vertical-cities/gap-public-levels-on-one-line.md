# How many public levels really lie over one spot

The city promises many levels above and below you. This page counts how many the
real world has, measures the gaps between them, and says what carries them, how
people get from one to the next, and how they find their way.

The main source is new here: Hong Kong's government map of every public path,
which has a surveyed height at every point [HK3D]. I read the whole layer and
counted it.

**How to read the marks**

- **[S]** sourced: I read the page, paper, drawing or data record.
- **[W]** weak: a travel page, a ranking list, or only a search extract. Check
  it before relying on it.
- **[D]** derived: counted or worked out here from sourced data.
- **[J]** judgement.

Hong Kong heights are metres above the city's survey zero, which is close to sea
level. "On one line" means straight above or below the same spot.

## The short answer

1. **Five to ten public streets on one line: not found in any place I
   counted.** In all of Hong Kong, 98.7% of the path area has one level, 1.2% has
   two and 0.08% has three or more. Five or more covers about 860 m2 in the whole
   territory [D].
2. **Where five to ten do stack, it is one of two things.** Either the floors of
   one building or station, or a zigzag ramp climbing to a footbridge [D].
3. **The best measured stack is Admiralty Station: eight levels in about 46 m.**
   Six are printed on an engineer's section, and the street and a garden deck
   lie on top [S][ADM][D].
4. **"Many levels" is really "many levels near you".** In Central, 0.24% of path
   area has three levels on one line. But a quarter of spots have five or more
   levels within 50 m, and the most is twelve [D].
5. **The normal gap is about 6 m.** Half of all gaps lie between 4.2 and 7.6 m,
   and nine in ten are under 10.1 m [D].
6. **The level over your head is a 40 to 100 m walk away.** The middle value is
   71 m in Central. People walk about 12 m for each metre they climb [D].
7. **Stacking kills daylight.** In central Hong Kong, where paths stack, 89% of
   the lowest ones are under cover, against 13% of lone paths [D].
8. **Shibuya has the best trick: a level deck across a valley.** It lands on real
   ground at both ends. Four upright cores tie it to everything below [S][MLIT].
9. **Show people the stairs, not the other floor.** In a test with 149 people,
   glass stair cores cut the walk by 65 m. Holes in the floor cut it by 15 m,
   which could be chance [S][GM24].
10. **People get lost where levels do not line up.** Shinjuku's owners each built
    their own bit. One main route climbs a flight and then goes partly back down
    [S][SJK].

## 1. How the count was made

**The data** [S][HK3D][HKQ]. The Lands Department layer has 465,892 pieces of
path: pavements, footbridges, subways, mall routes, ramps, stairs, lifts and
escalators. Each says if it is outdoors, indoors or roofed.

**The method** [D].

- Leave out country paths, stairs, lifts, escalators and anything steeper than
  about 1 in 8. What is left is a floor you can stand on.
- Paint each path 5 m wide on a grid of 2 m squares.
- In each square, sort the heights. A new level starts after a clear 2.5 m gap.

**What it misses.**

- Malls are only part mapped: the main public routes, not every shop floor.
- Station platforms behind the ticket gates are not in it.
- Real widths are not given, so 5 m is my choice.
- Flats, offices and private corridors are not public, so they are not counted.

**Does the answer hold?** [D] I changed the settings to test it. A gap of 3.5 m
gives 604 m2 with five or more levels. Paths 8 m wide give 2,212 m2. The share
stays under 0.004% either way. The same count on OpenStreetMap, made by other
people, gives Central 4.4% two and 0.17% three. The government map gives 3.0%
and 0.24%.

## 2. How many levels lie on one line

Share of path area [D]. Hong Kong is counted by height. The rest are counted
from floor numbers on OpenStreetMap [OSM], and those maps are not complete.

| Place               | 1    | 2    | 3    | 4    | 5     |
|---------------------|-----:|-----:|-----:|-----:|------:|
| All Hong Kong       | 98.7 | 1.17 | 0.07 | 0.01 | 0.001 |
| Central, Hong Kong  | 96.8 | 2.98 | 0.24 | 0    | 0     |
| Tsim Sha Tsui       | 97.8 | 2.13 | 0.04 | 0.00 | 0     |
| Shinjuku Station    | 81.9 | 14.8 | 2.8  | 0.50 | 0.01  |
| Shibuya Station     | 86.7 | 10.2 | 2.8  | 0.20 | 0.03  |
| Tokyo Station       | 87.2 | 10.9 | 1.75 | 0.11 | 0     |
| Umeda, Osaka        | 93.4 | 6.3  | 0.31 | 0.01 | 0     |
| Tenjin, Fukuoka     | 97.0 | 3.0  | 0.01 | 0    | 0     |
| Chongqing old town  | 97.7 | 2.3  | 0.04 | 0    | 0     |

- The Japanese rows are tight boxes round stations, 14 to 32 ha, with platforms
  counted as floors. The Hong Kong rows are whole districts. So do not read this
  as "Shinjuku beats Central". Read it as station against district.
- The Chongqing row is weak. Few of its paths are mapped and none has a floor
  number, so I used bridge and tunnel layers.
- For scale, Night City's roads are 93% one deck and 0.25% three
  ([night-city-deep](night-city-deep.md)). **Real places and that game agree.**

**The gaps between one level and the next**, 148,368 of them in Hong Kong [D]:

| Smallest 10% | Lower quarter | Middle | Upper quarter | Top 10% |
|-------------:|--------------:|-------:|--------------:|--------:|
| 3.4 m        | 4.2 m         | 5.8 m  | 7.6 m         | 10.1 m  |

Three real things sit behind those numbers [D, J]:

- **3.0 to 3.8 m:** the turns of a ramp, or an old estate's floors.
- **3.5 to 5 m:** one mall floor to the next.
- **6 to 8 m:** a street and the footbridge or subway over or under it.

## 3. What the deepest stacks are

Every place in Hong Kong with six or more on one line, grouped [D]:

| Levels | What it is                      | From, to (m)  | Gap     |
|-------:|---------------------------------|---------------|---------|
| 10     | Ramp, Hiu Kwong Street          | 57.1 to 87.8  | 3.0     |
| 9      | Ramp, Sau Mau Ping Road         | 103.9 to 135.3| 3.8     |
| 8      | Ramp to a footbridge near it    | 145.8 to 167.7| 3.1     |
| 7      | Ramp, Tsing Yu Street           | 10.2 to 33.0  | 3.8     |
| 6      | Ramp to a footbridge            | 76.8 to 90.8  | 2.8     |
| 6      | Cityplaza, a mall               | 6.2 to 25.5   | 3.3-5.0 |
| 6      | Tsui Lam Square, a hillside mall| 52.0 to 74.9  | 2.5-9.2 |

- **The ramp towers are the only outdoor ones.** They join a low road to a high
  one. The Hiu Kwong one has a lift beside it from 66 to 90. The Tsing Yu one
  has stairs in the same frame and a lift from 10 to 33 [D].
- **Of the area with three or more levels, only a quarter is all outdoors.** In
  Central it is 5 to 10% [D].
- **Hillside terraces give many open levels, but side by side.** One 50 m square
  of a hill cemetery has six open terraces, from 43.6 to 73.7, about 6 m apart
  [D]. Each stands on the ground. No terrace is over another.

## 4. Levels near you, not over you

This is the most useful table here. It asks: standing on a path, how many
different levels are there inside a circle of this radius? [D]

| Levels      | Radius 12.5 m   | Radius 25 m   | Radius 50 m   |
|-------------|----------------:|--------------:|--------------:|
| 1           | 79%             | 49%           | 26%           |
| 2           | 18%             | 32%           | 22%           |
| 3 or 4      | 2.1%            | 18%           | 28%           |
| 5 to 7      | under 0.1%      | 0.8%          | 21%           |
| 8 or more   | 0               | 0             | 3.5%          |
| **Most**    | **5**           | **7**         | **12**        |

- These are all in Central.
- **The twelve** are on the slope above it, from 45.8 to 84.7: lanes, stair
  landings and building doors, 39 m of height within 50 m.
- **On flat ground the most is eight**, at Tsim Sha Tsui: 5.2, 14.0, 17.9, 19.7,
  21.2, 31.3, 33.7 and 37.3.
- Sloping streets add levels to the hillside counts, so treat them as a little
  high.
- Station floor numbers say the same. Within one 150 m block Shinjuku has up to
  ten and Shibuya nine. Tokyo has seven, Umeda five [D][OSM].

**So the honest way to have ten levels is a slope or a gorge wall, with buildings
that have doors at many heights.** Stacked decks are not how real places do it.

## 5. Getting to the level over your head

For each pair of stacked floors I measured the shortest walk from one to the
other, climb included [D].

| Area             | Stacked | Middle walk  | Worst tenth | Gap   |
|------------------|--------:|-------------:|------------:|------:|
| Central          | 2.7%    | 71 m         | 197 m       | 6.1 m |
| Tsim Sha Tsui    | 1.3%    | 69 m         | 243 m       | 5.4 m |
| Mong Kok         | 0.7%    | 53 m         | 143 m       | 4.7 m |
| Causeway Bay     | 0.6%    | 41 m         | 93 m        | 6.0 m |
| Taikoo           | 4.0%    | 46 m         | 147 m       | 5.3 m |
| Kowloon Tong     | 3.3%    | 102 m        | 212 m       | 6.8 m |
| Tsuen Wan        | 2.9%    | 81 m         | 226 m       | 6.0 m |
| Sha Tin          | 1.5%    | 202 m        | 390 m       | 5.2 m |
| Kwun Tong        | 1.0%    | 44 m         | 173 m       | 5.2 m |

- **Sha Tin shows what to avoid.** It has 0.07 escalators and 0.05 lifts a
  hectare, against 0.53 and 0.28 in Central. The walk is three times as long.
- **Taikoo shows what works.** It has the most links, 0.80 escalators and 0.65
  lifts a hectare, and one of the shortest walks.
- **Links in Central that rise 2.5 m or more:** 251 stairs, 145 escalators and 82
  lifts on 294 ha. That is about 3 : 2 : 1.
- **One hop is short.** The middle escalator in Hong Kong rises 4.9 m and nine in
  ten rise under 7.9 m. The longest single one mapped is 23.1 m. The middle lift
  link rises 6.2 m, nine in ten under 12.5 m, and the longest is 51 m.

## 6. Admiralty, Hong Kong: eight levels, measured

Four railway lines meet here. An engineers' paper prints the section [S][ADM].
The street and the garden come from the government map [D][HK3D]. Both use the
same survey zero, so the numbers join up.

| Level                   | Height        | Gap up  | What is on it     |
|-------------------------|--------------:|--------:|-------------------|
| Garden deck             | +12.4 to +15.1| sky     | Park, paths       |
| Street                  | +5.5 to +6.0  | about 8 | Road, doors       |
| Concourse               | -2.1          | about 8 | Gates, exits      |
| Upper platform          | -7.2          | 5.1     | Trains            |
| Lower platform          | -14.1         | 6.9     | Trains            |
| Mezzanine               | -24.0         | 9.9     | Escalators only   |
| East Rail platform and  | -27.1         | 3.1     | Trains, and the   |
| shared hall             |               |         | big change hall   |
| South Island platform   | -32.7         | 5.6     | Trains            |

**From the bottom platform to the garden is about 46 m** [D].

**How sure is it?**

- The section draws all six underground floors one over another in one box [S].
- The same paper disagrees with itself on the mezzanine. One drawing says -24.0
  and another says -22.0 [S].
- A second source says the bottom platforms are 34 m below ground [W][ADW]. These
  figures give about 38 m below the street. I trust the printed section.
- A government note of 2011 also counts six levels in the station [S][GIA].

**What carries it** [S][ADM][ARUP][VSL].

- A box about 7,300 m2 in plan and at least 40 m deep, cut from the surface. Its
  outer walls hold the ground back, and its floors prop the walls apart [J].
- South of the box there is no box. The two lowest floors share one rock cavern
  24 m wide, with a platform tunnel 9.8 m wide on each side.
- Rock starts at about -10. The lower half is cut in rock.
- The old station stayed open above. Crews dug the rock out from under it, put in
  steel beams on columns, and set four to eight jacks on top of each column to
  hold the old floor level.
- The garden is a raised deck on the station. What its legs are: not found.

**How people move** [S][ADM]. Thirty-four new escalators in five groups:

| From, to                                   | How many | Rise      |
|--------------------------------------------|---------:|-----------|
| Bottom platform to shared hall             | 8        | 5.6 m     |
| Shared hall straight to the old platforms  | 10       | 13 or 20 m|
| Shared hall to mezzanine                   | 8        | 3 to 5 m  |
| Mezzanine to concourse, over the ten       | 4        | 20 to 22 m|
| Mezzanine to old platforms, from beneath   | 4        | 8 to 17 m |

The rises are [D]. Two lessons:

- **The mezzanine exists only to split the crowd.** It has no trains and no
  shops. A level can be there just to carry a second route.
- **The long escalators skip floors.** The main flow does not stop at each one.

**Light** [S][ADM]. The planners found just one place where daylight could get
in: the new garden entrance. Its glass roof lights the escalators right down to
the shared hall, about 30 m below. Everything else is lamp-lit.

**Finding your way** [S][ARUP]. The number of signs rose so sharply that the
engineers built a live 3D model to place them.

**Seventy metres south, at Pacific Place** [D][HK3D], one 50 m square has six
more levels. The passage to Exit F is at -4.0, the lower mall at 1.0, the street
at 5.9 and mall level 2 at 10.7. A footbridge is at 13.2 and the roof garden at
21.1. Put the two together and there are **twelve levels between -32.7 and +21.1,
54 m, inside about 100 m**. That is the densest real place I found.

## 7. Six more real sections

Heights are from the government map [D][HK3D]. It does not say what carries a
floor. Where the last column guesses, it is [J].

| Place             | Levels (m)                    | Stands on          |
|-------------------|-------------------------------|--------------------|
| Cityplaza         | 6.2, 11.2, 14.5, 18.1, 21.8,  | One frame building |
|                   | 25.5                          | on flat ground     |
| Tsui Lam Square   | 52.0, 61.2, 65.4, 69.4, 72.4, | Frame, its back to |
|                   | 74.9                          | the hill           |
| Festival Walk     | 13.5, 19.5, 24.0, 30.8, 37.5  | Frame in a slope   |
| Langham Place     | 1.3, 4.5, 8.1, 11.4, 14.5,    | Frame, 2 basements |
|                   | and more above                |                    |
| Cruise Terminal   | 5.1, 15.2, 25.2, 35.2         | Very tall floors   |
| PMQ, old police   | 27.1, 33.0, 38.7, 44.5, 47.7, | Terraces and two   |
| homes             | 51.0                          | slab blocks        |

- **Tsui Lam Square is the piece to copy.** The bottom floor meets one road at
  52 m. The top floor opens into a housing estate at 74.9 m. A mall is used as a
  public stair up a 23 m bank. Escalators do each floor, and one lift does 52 to
  72 in one go.
- **Festival Walk's floor names are a warning.** Going up they run MTR, LG2,
  LG1, G, UG. Nobody can guess from "UG" that it is 24 m above the trains.
- **Langham Place** has 15 storeys [S][LAN]. One pair of escalators runs from
  floor 4 to 8 and another from 8 to 12 [W][LANW]. A nine-storey glass hall
  brings the light in [W][LANW].
- **PMQ is a stepped compound**, not a stack: a lane at 27, a street at 33, then
  floors at 5.8, 3.2 and 3.3 m. Its six levels fall inside one 50 m square.
- **How much daylight:** nearly all these floors are mapped as indoors. The
  open ones are the streets, the top floors and PMQ's courts and galleries.

## 8. Shibuya: a level deck across a valley

**The shape** [S][MLIT]. The station sits in a valley between two hills. The
official plan of 2010 draws a stack of layers with a long flat deck on top. The
deck runs from the hillside on one side to the hillside on the other, so **you
walk from ground to ground and pass over everything**. I did not check how much
of it is open yet.

| Level             | Height over valley street | What it is            |
|-------------------|---------------------------|-----------------------|
| Top deck, "4F"    | not found                 | Walk, hill to hill    |
| Ginza Line, "3F"  | +12.1, old platform [W]   | Trains, change hall   |
| JR and Inokashira | not found                 | Trains, "2F"          |
| Street, "1F"      | 0, about 16 m over sea    | Buses, hall, crossing |
| Passages          | not found                 | Walk, "B1", "B2"      |
| Den-en-toshi Line | about -15                 | Trains, "B3"          |
| Fukutoshin Line   | nearly -30                | Trains, "B5"          |

Sources: street and deep lines [S][TOYO], Ginza Line [W][EKI], floor names
[W][SHW]. [other-vertical-places](other-vertical-places.md) also has the old
Ginza platform at +12 m.

- **About 42 m from the deepest platform to the Ginza Line** [D].
- **Why a subway is on the third floor:** the nearby ground runs from 27.9 m
  above sea level down to 17.5 [S][JIN]. The street at 16 plus 12 is 28. The line
  runs level out of the hill, and the valley drops away beneath it [D].
- **On one line: five at most**, on 36 m2. In one 75 m block: up to nine floor
  numbers, from -5 to +3 [D][OSM].

**What ties it: four "urban cores"** [S][MLIT]. Each is an upright shaft of
escalators and lifts, inside or against a tower. The rules for one:

- It joins the underground, the street and the decks in one place.
- It touches a public square, and you can see it from the street.
- It brings daylight down to the basement.
- The built one at Hikarie has about 250 m2 of escalator core. Its opening is
  about 32 m wide and the link to the concourse about 13 m.

**What carries the Ginza Line now** [S][TRAF][TOK]. Three thick piers over the
main road replaced seven thinner ones. An M-shaped steel arch roofs it with no
columns on the platform, which grew from about 6 m wide to 12.

**Doors at three heights.** The Inokashira Line's station has gates on floors 1,
2 and 4 [W][SHW]. The fourth-floor gate opens to the hillside.

## 9. Shinjuku: levels that miss each other

The city and Tokyo wrote down what is wrong [S][SJK]:

- Each building owner extended the passages plot by plot, so **floor heights do
  not match**. Steps and columns block the view.
- One main change route **climbs a flight and then goes partly back down**.
- Each owner had its own signs. A common sign rule came only in 2016.

The stairs are also too narrow for the crowds [S][SJK]:

| Stair                     | Width  | People in 16 h | Grade      |
|---------------------------|-------:|---------------:|------------|
| JR to Keio passage        | 5.8 m  | about 180,000  | F, worst   |
| Metro building, to Keio   | 8.2 m  | about 170,000  | D          |
| Lumine 1, the hump route  | 10.8 m | about 150,000  | D          |
| Lumine Est, to the metro  | 5.2 m  | about 60,000   | C          |

**The section.** Heights in metres are mostly not found. The deepest platform is
36.6 m down [W, two lists][EKI][ERO]. South of the station a steel-framed deck of
1.47 ha stands over the live tracks: walkers on floor 2, taxis on 3 and
long-distance buses on 4 [S][SJK].

**On one line: five at most.** Four lie together on 248 m2, from "B3" to the
street. In one 150 m block there are up to ten floor numbers, -7 to +3 [D][OSM].

**The cure being built** is a level deck and a level passage, both running right
across the tracks. The last stage is due about 2046 [W][SJ2].

## 10. Umeda, Tenjin and ACROS

- **Umeda** is wide, not deep: mostly a shopping street under a road. The most is
  five floor numbers in a 150 m block, -2 to +2 [D][OSM]. Depths: not found.
- **Tenjin** has three layers: an underground street, the ground, and bridges
  that join buildings above the street. Kyushu University measured it as one
  three-layer network [W][TEN]. I could not open the results.
- **ACROS, beside Tenjin, is the most useful thing there.** One side of the
  building is a public garden of steps from floor 2 to floor 14, 5,400 m2
  [S][ACR]. Each terrace is the roof of the floor below, set back. So all of them
  have sky and soil, and **none hangs over another**.
- Its garden is open only in the day and shuts in bad weather. You cannot get in
  from inside the building [S][ACR]. For a game, that is a real reason for a
  locked door.

## 11. Chongqing: what I could and could not measure

- **Shapingba Station has the most stacked levels I found in Chongqing.** One
  report gives eight levels underground [S][SPB1]. An encyclopaedia page says one
  at ground and seven below [W][SPB2]. Buses and trains are on B1, taxis on B2,
  the change hall on B4 and the metro hall on B7 [W, search extract].
- **Its walks are short:** 70 m from the train gate to the metro hall, 50 m to
  taxis, 80 m to buses [S][SPB1]. That fits the Hong Kong walks in section 5.
- **Its heights in metres: not found.** Nor are heights for the other central
  interchanges.
- **Hongyadong** is the best local piece: 11 storeys and about 40 m between two
  real roads ([chongqing-buildings](chongqing-buildings.md)). It is the same idea
  as Tsui Lam Square, twice as tall.
- **The ten-level line in [chongqing-ground](chongqing-ground.md)** has gaps of 7
  to 14 m. Real gaps have a middle value of 5.8 m, and only one in ten is over
  10.1 m. So its gaps are on the large side. Its count is fine for a 50 m walk,
  but no real place I found puts ten streets on one line.

## 12. Other deep stacks

| Place             | Levels and height              | What to learn      |
|-------------------|--------------------------------|--------------------|
| Kyoto Station     | 171 steps [S][KYO], 35 m rise, | A stair as a       |
|                   | walk 45 m up [W][KYW]          | hillside           |
| Berlin Hbf        | Tracks 10 m over and 15 m      | Holes in every     |
|                   | under the street [W][BER]      | floor, one above   |
|                   |                                | another, for light |
| Westminster,      | Hole 39 m deep, 17 escalators  | Escalators hang on |
| London            | [W][WES]                       | the props that     |
|                   |                                | brace the walls    |

- **Kyoto's stair runs from floor 4 to the roof in the open** [W]. Sources
  disagree on the sky walk's length: 147 m or about 185 m [W].
- **Westminster shows honest structure.** The concrete props that stop the walls
  closing in are the same ones the escalators rest on.

## 13. Finding your way between levels: what tests show

| Study                | Who and where        | What it found            |
|----------------------|----------------------|--------------------------|
| Gath-Morad 2024      | 149 people, a        | Glass stair cores: 65 m  |
| [S][GM24]            | virtual building of  | less walking. Six small  |
|                      | many floors          | holes in a floor: 15 m   |
|                      |                      | less, not significant    |
| Gath-Morad 2021      | 69 people, two       | Goal in sight: reached   |
| [S][GM21]            | floors round a hall  | the escalator 4.9 s      |
|                      |                      | sooner, from 34.8 s      |
| Montello and Pick    | Two stacked levels   | Pointing between levels  |
| 1993 [W][MP93]       |                      | is slower and less right |
| Hoelscher 2006       | One building of many | Best plan: get to the    |
| [W][HO06]            | levels               | right floor first        |
| Kuliga 2019          | 59 people, Seattle   | Layout, the person and   |
| [S, summary][KU19]   | Central Library      | what they expect all     |
|                      |                      | matter                   |
| Zhang 2022           | 17,307 walkers       | A map must include the   |
| [S][ZC]              | counted in Central   | floors inside buildings  |

**What the tests say to do**

- **Show the stair or lift itself.** People took the nearest one they could see
  [S][GM24]. A view of the other floor alone helped much less.
- **A glimpse of the goal is enough.** One big opening or several small ones made
  no significant difference [S][GM21].
- **Use what people expect.** Asked for a roof terrace, people searched up at
  once: 62% more searching between floors than for a hall on their own floor. A
  reading room gave 26% [S][GM24]. Put the garden on top and the noodles at the
  bottom.
- **Do not trust one floor plan to teach another.** People often wrongly assume
  each floor is laid out like the last [W].

**Central is hard to read, and still busy** [S][ZC].

- It has 7.8 km of covered walkway. More people walk there than on the street.
- Its score for how well a small part tells you about the whole is 0.09. London's
  Barbican, famous for losing people, scores 0.21 and the South Bank 0.41.
- The best computer match to the crowd needed the full 3D map with the indoor
  floors, and then explained about 72% of it.

**Not found:** a controlled test in Chongqing or Hong Kong, or a test of floor
numbers or colour coding on their own.

## 14. Light: what a deck does to the street

These are sums from shapes, not measurements [D]. The street is 15 m wide between
walls 30 m high. With nothing over it, it sees 26% of the light of open ground.
The table gives how much of that is left.

| Deck                    | Right under it | 1.5 m from the wall |
|-------------------------|---------------:|--------------------:|
| 4 m wide, 6 m up        | 0%             | 100%                |
| 4 m wide, 12 m up       | 26%            | 85%                 |
| 4 m wide, 18 m up       | 53%            | 60%                 |
| 6 m wide, 12 m up       | 0%             | 68%                 |
| 6 m wide, 18 m up       | 30%            | 48%                 |
| Wall to wall, any height| 0%             | 0%                  |

- **Keep a deck to about a quarter of the street's width.** You get a hard band
  of shade and a bright strip beside it. That contrast is the "8D" look.
- **A deck from wall to wall makes a tunnel.** Do it on purpose, for a market.
- **A light well needs width.** The foot of a well sees this much of the sky:

| Well           | Depth | Sky at the foot |
|----------------|------:|----------------:|
| 10 x 10 m      | 12 m  | 18%             |
| 10 x 10 m      | 46 m  | 1%              |
| 20 x 20 m      | 30 m  | 12%             |
| 30 x 30 m      | 30 m  | 24%             |
| 30 x 30 m      | 46 m  | 12%             |

## 15. Straight up, straight down, across

From the sections above, not from standing there [D, J].

| Where you are         | Up                | Down          | Across        |
|-----------------------|-------------------|---------------|---------------|
| Street in Central     | One deck, 6 m up, | Stair mouth   | Doors at two  |
|                       | then sky          | to a subway   | heights       |
| Admiralty, shared     | 30 m of crossing  | One train     | Columns, two  |
| hall                  | escalators, then  | floor, 5.6 m  | trains 55 m   |
|                       | a glass roof      | below         | apart         |
| Middle of a mall      | 2 to 4 floor      | The same      | Shop fronts   |
|                       | edges, lamps      |               | round a hole  |
| Ramp tower            | The next ramp,    | The last one, | The road you  |
|                       | 3 m up            | 3 m down      | are climbing  |
|                       |                   |               | towards       |
| Shibuya's top deck    | Sky and towers    | Roofs, tracks | The far hill, |
|                       |                   | and buses     | at your level |

**You almost never see more than three or four levels at once.** A deck hides
what is over it. Seeing ten needs a slope, a gorge or a wide well.

## 16. What makes it look real, and not generated

- **Uneven gaps.** Admiralty's are 5.6, 3.1, 9.9, 6.9, 5.1, 8 and 8. Equal gaps
  belong only to ramps and to the floors of one building.
- **A reason for each level.** Trains, tickets, a bank to climb, a road to cross.
- **Doors on real ground at more than one height**, in the same building.
- **Joins that do not quite fit.** Three steps, a short ramp, a change of floor
  tile and a change of sign where two owners meet.
- **Patchy coverage.** Most ground has one level. Deep spots are rare and famous.
- **Its own sky.** Each deep place has one spot where daylight falls in.

## 17. A level plan to build from

All [J], built on the counts above. The fixed streets in the plan's walls are 50
to 80 m apart in height, about ten times the real gap. Something must fill that.

**How deep to go.** Share of the walkable ground in a district:

| Levels on one line | Real, Central | Real, Shinjuku | Nine Dragon |
|--------------------|--------------:|---------------:|------------:|
| 1                  | 97%           | 82%            | 70%         |
| 2                  | 3%            | 15%            | 20%         |
| 3 or 4             | 0.2%          | 3%             | 9%          |
| 5 or more          | 0             | 0.01%          | 1%          |

That is already about three times as much deep stacking as Shinjuku. Then ask for
the number people feel: **at least five levels within 50 m of every main street,
and ten or more at each district's centre.**

**One band of wall, from a main street to the next, 70 m up:**

| Height | Level                     | Stands on                     |
|-------:|---------------------------|-------------------------------|
| +70    | Next main street          | Its own shelf of rock         |
| +62    | Lane behind               | Ground, retaining wall        |
| +55    | Top of a stepped building | That building's roof          |
| +48    | Lane, back doors          | Ground                        |
| +40    | Terrace with trees        | Roof of the floor below       |
| +33    | Lane                      | Ground                        |
| +26    | Terrace, tea house        | Roof of the floor below       |
| +19    | Lane, upper market door   | Ground                        |
| +13    | Roof garden               | Roof of a 3-storey block      |
| +6     | Walkway, 4 m wide         | Columns in the shop fronts    |
| 0      | Main street, 12 to 15 m   | Rock shelf                    |
| -6     | Market hall               | Basement floor, column grid   |
| -14    | Station hall              | Box walls and columns         |

That is thirteen levels in 84 m, with gaps of 6 to 8 m. Over any one spot there
are only one to four. The rest step back up the slope. **Nothing on it needs to
float**: six rows are ground, four are roofs, and three are floors on columns or
walls.

**Links for one band**

- A stair, ramp, escalator or lift every 60 to 80 m along each level. That keeps
  the walk to the next level near the real 40 to 70 m.
- For every ten links: five stairs, three escalators or ramps, two lifts.
- One lift or long escalator that skips three or four levels, at the core.
- At least two ways off every level, so that one collapse never strands it.

**Signs**

- Number the level by its height over the start street, the same in all 24
  districts. Never use G, LG or UG.
- At each fork show two choices, up and down.
- One lit core in each district, seen from every one of its levels.
- One colour and one floor tile for each owner. Change both at the join.

## Take this

1. **The deep station box.** 7,300 m2, about 85 x 85 m if square [D], 40 m deep,
   eight levels with the street and garden. Gaps of 5.6, 3, 10, 7, 5, 8 and 8 m.
   Use one or two in the whole city.
2. **The mall that is a hill stair.** Six floors, 23 m, a road at the foot and an
   estate at the top. About 40 x 60 m [J]. Use it in every wall district.
3. **The ramp tower.** Ten turns 3 m apart, 31 m tall, a lift beside it and
   stairs within it. About 8 x 25 m [J]. The one honest open-air stack.
4. **The valley deck.** Level, 6 to 12 m wide [J], ground at both ends, and four
   towers with cores along it. Piers only where the road below leaves room.
5. **The upright core.** 250 m2 of escalators and lifts behind glass, a 32 m wide
   opening, a square at its foot and a skylight on top.
6. **The stepped garden.** Floors 2 to 14, each terrace on the roof below.
7. **The crowd-splitting level.** A 3 to 5 m high passage with no shops, only
   there to carry a second route.
8. **The skipping escalator.** 13 to 20 m of rise in one go, past two floors. At
   the usual 30 degrees that is 26 to 40 m long [D].
9. **The 4 m walkway, 6 m up,** along one side of a 15 m street.
10. **The bad join.** A short climb and a short drop between two owners' floors.
    Use it once, where being lost is part of the story.

## Don't take this

- **Ten streets on one line.** Not found in any place counted here.
- **Equal gaps.** They read as a car park.
- **Decks from wall to wall**, except for one covered market.
- **A hole in the floor as the only help.** It did not shorten the walk much.
- **Levels with no near link.** Sha Tin's walk of 200 m to a floor 5 m overhead
  feels like a mistake.
- **Floor names made by each owner.**
- **A deck with one end in the air.** Real ones end on ground or in a building.
- **The Japanese percentages as targets.** They come from volunteers' floor tags.

## If one main support were blown out

All [J], except where marked. Test each in the
[collapse tester](collapse-test.md).

- **The deep box, one column in the lowest hall.** The floors above that column
  drop a bay. If the floor slabs hold as a net, the hole stops at one bay. The
  worse case is losing a floor, because the floors also prop the walls apart.
  Take out one floor and the walls push in across a gap of about 17 m, not 7 to
  10. The bending in a wall grows with the square of that gap: about three to
  six times [D]. Then the street above cracks and sinks.
- **The old station on its new columns.** During the works each stood on jacks
  that could be adjusted [S][VSL]. Lose one and the old platforms sag at once,
  while the new hall below is still whole. A good two-stage failure.
- **The hillside mall, a front column.** The front corner of all six floors comes
  down on the lower road. The back stays, tied to the hill. The estate loses its
  way down but not its homes.
- **The ramp tower, one main leg.** It is thin and has no spare. The turns fold
  on to each other. A slab that falls 3 m lands at 7.7 m/s [D]. The footbridge at
  the top loses its end support and drops too, unless it has its own pier.
- **The valley deck, one pier.** Two spans become one. The same load on twice the
  span gives about four times the bending [D]. Expect it to fall between the next
  two piers and take the walkway below with it. Both landed ends stay. Seven thin
  piers would lose less than three thick ones.
- **The upright core.** The floors around it lean on it for stiffness. People
  lose every link at once, and that hurts more than the fall. This is why each
  district needs a second way.
- **The stepped garden.** The kindest one. Each terrace sits on the floor below,
  so losing a front column takes the edge of two or three terraces, not all.
- **Lanes on the hill.** Nothing to blow out but a retaining wall. The lane goes
  and its soil lands on the lane below.

## Not found, or would not load

**Not found**

- Heights in metres for Shibuya's decks, the new Ginza platform and the JR floor.
- Heights for Shinjuku's upper floors and for anything in Umeda or Tenjin.
- Heights for Shapingba or any other central Chongqing interchange.
- Measured daylight, in lux, on any stacked public level.
- What holds up Admiralty's garden deck, and column spacing in any of the malls.
- A test of wayfinding in a stacked outdoor street.

**Would not load, or not used**

- The Tenjin paper's file came back empty.
- The engineers' paper on Westminster, the Tokyo travel page and the government
  page on ACROS were refused.
- The full texts of the Seattle and Hoelscher studies timed out or had expired
  links. I read only the summaries.
- A Maine university page on floors that line up was down.
- Tokyo's indoor station maps need an account, so I left them out.

## Checked

| Figure                        | Second check                | Result       |
|-------------------------------|-----------------------------|--------------|
| Central is 97% one level      | OpenStreetMap, 95.5%        | Agrees       |
| Count depends on my settings  | Five settings tried         | Holds        |
| Admiralty has six floors      | Government note, 2011       | Agrees       |
| below ground                  |                             |              |
| Admiralty bottom, -32.7       | Encyclopaedia, 34 m down    | 4 m apart    |
| Admiralty mezzanine, -24.0    | Same paper, -22.0           | Disagrees    |
| Street at Admiralty, +5.7     | Ground line in the section  | Agrees       |
| Ginza Line, +12.1             | Sibling study, +12          | Agrees       |
| Shinjuku deepest, 36.6 m      | Two ranking lists           | Agree, weak  |
| Langham Place, 15 storeys     | Museum and encyclopaedia    | Agree        |
| Shapingba, eight levels       | Report and encyclopaedia    | Eight in all,|
|                               |                             | split unclear|
| Kyoto sky walk length         | Two travel pages            | Disagree     |
| Walk to the next level        | One data set, my own sums   | Not checked  |
| Glass cores, 65 m less        | One study only              | Not checked  |

## Sources

- Hong Kong: path data [HK3D][], its live service [HKQ][], Admiralty engineers
  [ADM][], [ARUP][], [VSL][], [GIA][], [ADW][]; Langham Place [LAN][], [LANW][]
- Japan: [MLIT][], [TOYO][], [EKI][], [ERO][], [SHW][], [JIN][], [TRAF][],
  [TOK][], [SJK][], [SJ2][], [TEN][], [ACR][], [KYO][], [KYW][]
- Chongqing: [SPB1][], [SPB2][]
- Europe: [BER][], [WES][]
- Wayfinding: [GM24][], [GM21][], [MP93][], [HO06][], [KU19][], [ZC][]
- Volunteers' map: [OSM][]

[HK3D]: https://data.gov.hk/en-data/dataset/hk-landsd-openmap-3d-pedestrian-network
[HKQ]: https://portal.csdi.gov.hk/server/rest/services/common/landsd_rcd_1637222018065_52265/MapServer/0
[ADM]: https://hkie.org.hk/hkietransactions/doc.php?id=940
[ARUP]: https://www.arup.com/projects/admiralty-station/
[VSL]: https://vsl.com/project/mtr-south-island-line-admiralty-station
[GIA]: https://www.info.gov.hk/gia/general/201101/18/P201101180317_print.htm
[ADW]: https://en.wikipedia.org/wiki/Admiralty_station_(MTR)
[LAN]: https://old.skyscraper.org/EXHIBITIONS/VERTICAL_CITIES/walkthrough_vertical_shopping.php
[LANW]: https://en.wikipedia.org/wiki/Langham_Place_(Hong_Kong)
[OSM]: https://www.openstreetmap.org/copyright
[MLIT]: https://www.mlit.go.jp/toshi/content/001351567.pdf
[TOYO]: https://toyokeizai.net/articles/-/185149?page=2
[EKI]: https://ekikabe.net/chikatetsu-ranking
[ERO]: https://eroom.earthrevo.jp/archives/3168
[SHW]: https://ja.wikipedia.org/wiki/%E6%B8%8B%E8%B0%B7%E9%A7%85
[JIN]: https://www.toshiseibi.metro.tokyo.lg.jp/documents/d/toshiseibi/jinnan1
[TRAF]: https://trafficnews.jp/post/92628/2
[TOK]: https://www.mlit.go.jp/tec/i-construction/pdf/2019award/22_tokyu.pdf
[SJK]: https://www.city.shinjuku.lg.jp/content/000221886.pdf
[SJ2]: https://www.city.shinjuku.lg.jp/content/000301396.pdf
[TEN]: https://cir.nii.ac.jp/crid/1390578780305785216?lang=en
[ACR]: https://acros.or.jp/english/floor/stepgarden.html
[KYO]: https://www.westjr.co.jp/company/info/issue/bsignal/04_vol_95/station.html
[KYW]: https://www.walkerplus.com/article/1455250/
[SPB1]: https://m.thepaper.cn/baijiahao_16266031
[SPB2]: https://en.wikipedia.org/wiki/Shapingba_railway_station
[BER]: https://www.railway-technology.com/projects/berlin-hauptbahnhof/
[WES]: https://en.wikipedia.org/wiki/Westminster_tube_station
[GM24]: https://www.nature.com/articles/s41598-024-53420-6
[GM21]: https://www.nature.com/articles/s41598-021-98439-1
[MP93]: https://doi.org/10.1177/0013916593253002
[HO06]: https://doi.org/10.1016/j.jenvp.2006.09.002
[KU19]: https://doi.org/10.1177/0013916519836149
[ZC]: https://arxiv.org/abs/2012.14419
