# What makes a dense vertical city look real

Measured from pictures of Chongqing, Kowloon Walled City, Hong Kong and Night
City, then compared with one of our painted mockups and with the first hill
film. It ends with numbers a generator can use.

**State:** research, 21 December 2026, then [checked](#checked) by a second
reader. No game code was changed.

**How to read the marks.** [S] sourced: the linked source says it.
[D] derived: I measured or calculated it, by the method in section 1.
[E] counted by eye on a photograph. [J] judgement: my own opinion.
"Via search" means I saw the fact only in a search extract. Treat it as a lead.

Neighbouring studies cover the shape of the hill
([Hong Kong](./hong-kong-vertical.md)), life inside the Walled City
([Kowloon life](./kowloon-life.md)), Night City's streets
([Night City](./night-city-deep.md)) and what stands up
([structure](./what-stands-what-falls.md)). This one is about the picture.

## The ten most useful findings

1. **Real walls repeat upward. Ours repeat less.** Compare a piece of wall with
   the storey below it: housing blocks in Hong Kong, Kowloon and Chongqing
   mostly score 0.55 to 0.85, where 1 is identical. The film's near blocks score
   0.44 to 0.68. Its houses seen from above score 0.16 to 0.37, little better
   than chance [D]. Keep one window type and one column line for the whole
   house, and vary only what people did to it.
2. **Real walls leave the eye somewhere to rest.** In real streets mostly 7 to
   20% of the wall is plain. In the mockup it is 0%. In the film it is about 25%
   [D]. One is too busy everywhere, the other too bare.
3. **By day, windows are dark.** In four photographs with about 650 windows, 0
   to 2% looked lit, meaning warm and bright. In the film it is 22 to 33%, and
   on the mockup's far wall most of them [D, E]. All four photographs have a
   white sky, and three are by one person. This is the cheapest thing to fix.
4. **Walls are nearly grey. Colour belongs to things.** Strong colour covers 0
   to 7% of the wall in six of the eight real walks, and 11 to 15% in the other
   two, both busy shopping streets [D]. By eye it comes from signs, awnings,
   washing and goods [E]. Neighbours differ more in lightness than in hue.
5. **Rooflines come in level runs with sudden jumps.** In Mong Kok 67% of
   touching neighbours are within 3 m of each other in height, and 15% differ by
   more than 10 m [D]. Small random steps on every house look generated.
6. **Next-door floors do not line up, and the gap changes with height.** On a
   Walled City front the middle offset is a quarter of a storey, about 0.7 m.
   Pure chance gives the same figure, so treat each house's floors as its own.
   Storeys next door differ by about 2%, mostly 1 to 3%. Two houses can meet at
   the street and be 0.3 to 0.4 of a storey apart 14 floors up [D].
7. **Sky is a small slice of the view, but it is there.** The middle frame of a
   walk has 2 to 4% sky in Hong Kong, 0 to 2% in old Chongqing and 4 to 16% in
   Night City. One frame in ten reaches 5 to 14% in the real cities, and 15 to
   26% in Night City [D]. Our dark streets are right. They need more openings.
8. **Real streets get darker toward the ground.** In Hong Kong the upper walls
   are 1.4 to 2.7 times as bright as the lower ones, and in Chongqing 1.1 to
   1.9, depending on where you draw the line. In the painted mockup the lower
   walls are brighter [D]. Put dark under the awnings first, then lamps.
9. **Haze should be thin, and it should lift the darks.** On an average
   Chongqing day a wall 500 m away keeps 73 to 79% of its contrast [D from S].
   The film's haze is set to a visibility of about 1.5 km, close to fog, and its
   hill top keeps 44%. The mockup's far wall keeps 94 to 97%, so it looks like a
   near wall made small.
10. **People come in clumps.** Hong Kong shopping streets show 0.3 to 0.5 people
    per metre of street close to the camera and are almost never empty. At a
    weekend peak the busiest one carries about ten times that. Chongqing's back
    lanes average 0.08, and a third to a half of the frames show nobody [D]. A
    city needs both, a corner apart.

## 1. How I measured, and how far to trust it

**Walks.** I took 36 to 60 evenly spaced frames from each of thirteen long
walking videos: four in Hong Kong, four in Chongqing, five in Night City
([list](#sources)). Even spacing matters: I did not choose the good-looking
ones. Indoor frames were left out of the street figures, which leaves 26 to 59
frames a walk. Two of the Chongqing walks share a maker, as do four of the Night
City ones. One Hong Kong walk is from September 2021, in the pandemic. By their
titles, two Night City walks include night, and the Dogtown one uses mods.

**The first hill film.** Fifteen frames, one every four seconds, of a 59-second
rough test made of boxes. Fourteen were usable, so its figures are loose. It is
not in the repo. It never claimed to be finished art, so read its scores as a
to-do list.

**The mockup.** One painted picture,
[canyon-half-sun](../../mockups/day/canyon-half-sun.jpg). Where I say "the
mockups" I also mean the painted day pictures of the districts beside it.

**Tools.** Image models marked sky, wall, people and signs in each frame. I
checked samples by eye.

| Figure              | Trust                                         |
|---------------------|-----------------------------------------------|
| Sky share           | Good. Pale cloudy sky was found correctly     |
| Air conditioners    | Good on flat fronts, too low on small ones    |
| People              | Good in lanes, too low in crowds              |
| Signs               | Finds roughly 7 in 10. Size and place are ok  |
| Plain wall, colour  | Compare sets only. Video softens fine detail  |
| Contrast with haze  | Rough. One wall against another, one photo    |
| Building outlines   | Government survey. Its accuracy is not stated |

"Plain" means a patch with almost no change in lightness. Sharp still photos
gave 7 to 10% plain wall, so blurry video is not the whole reason real streets
score higher than the mockups.

**A study worth knowing.** [Beneš and others, 2017][BEN] showed 52 people
photographs and generated buildings, blurred and sharp.

- People told them apart even at the heaviest blur, except in one of the four
  sets, the favela [S]. They were right 82% of the time with no blur [S], but
  only about 60% at the heaviest, where a coin gives 50% [D from S]. So the big
  shapes matter, and the detail matters more.
- Asked what gave it away, they named small flaws and detail (58%), texture
  (37%), reflections in windows (35%), odd or even colour (33%), things in and
  around windows (31%), the building's structure (27%), light (23%), shadow
  (23%) and regularity (21%) [S].
- Impossible structure gives a building away. Pictures with a balcony nobody
  could reach, or a window inside a pillar, were judged correctly 87 to 100% of
  the time [S].
- The favela is the hopeful part: messy, self-built housing was the hardest to
  tell from a photograph once blurred [J, from S]. This rests on 12 pictures,
  shown cut out on white. Only its gap to the medieval set was significant [S].

## 2. The four side by side

Middle value of each set. All [D].

| Measure               | Hong Kong | Chongqing | Night City | Film | Mockup |
|-----------------------|-----------|-----------|------------|------|--------|
| Sky, % of frame       | 2 to 4    | 0 to 2    | 4 to 16    | 0    | 0.5    |
| Sky, 1 frame in 10    | 5 to 9    | 8 to 14   | 15 to 26   | 16   | -      |
| Frames under 2% sky   | 23 to 50% | 50 to 74% | 13 to 42%  | 64%  | -      |
| Wall, % of frame      | 47 to 53  | 44 to 70  | 45 to 61   | 75   | 67     |
| Plants, % of frame    | 2 to 3    | 4 to 18   | 0 to 4     | 0    | 0      |
| Ground, % of frame    | 19 to 24  | 12 to 27  | 19 to 30   | 17   | 21     |
| People in frame       | 6 to 9    | 2 to 9    | 1 to 6     | 6    | 19     |
| Plain wall, upper %   | 14 to 20  | 8 to 23   | 12 to 22   | 27   | 0      |
| Plain wall, lower %   | 6 to 16   | 7 to 18   | 11 to 13   | 24   | 0      |
| Strong colour, % wall | 2 to 13   | 0 to 15   | 2 to 8     | 6    | 14     |

What the table says [J]:

- **The film is close to old Chongqing in wall, sky and ground.** That is a
  large part of why it reads as a place. It is a little too closed: 75% wall,
  where real walks give 44 to 70%. It lacks plants, dirt, true blacks and things
  standing along the walls.
- **The mockup is a poster.** It has twice the people, no rest and no haze. Copy
  its shops, pipes and wet floor. Do not copy its evenness.
- **Chongqing is greener than anything we have made.** Trees, creepers and pots
  fill 4 to 18% of the view. In Hong Kong's streets it is 2 to 3%.
- **Night City is emptier and more open than people remember.** It feels dense
  because of big shapes overhead.

## 3. Sky, street width and wall height

### Real proportions

From the [Lands Department's building outlines][BLD], in five 500 m squares.
"H/W" is wall height over street width. Any gap of 6 to 40 m between buildings
counts as a street, so back courts are in it too. All [D].

| Square        | Street width, m   | H/W            | H/W over 3 |
|---------------|-------------------|----------------|------------|
| Mong Kok      | 10 / 18 / 31      | 0.8 / 1.5 / 3.1| 11%        |
| Sham Shui Po  | 8 / 18 / 31       | 0.8 / 1.4 / 3.3| 13%        |
| Sai Ying Pun  | 8 / 15 / 30       | 0.8 / 1.7 / 4.4| 22%        |
| SoHo          | 8 / 12 / 30       | 0.8 / 2.3 / 5.4| 31%        |
| Wan Chai      | 7 / 14 / 31       | 0.8 / 2.1 / 5.1| 34%        |

Each cell gives low / middle / high. One tenth of the wall length is below the
low figure and one tenth is above the high one.

**A second source agrees.** [Zhu and others, 2022][ZHU] list 56 points on named
streets in Mong Kok and Yau Ma Tei. They took heights and widths from the
government's 3D models and checked four streets on site [S]. Low / middle /
high, worked out from their tables [D]:

| Zhu's streets       | Width, m     | H/W             | Sky view factor    |
|---------------------|--------------|-----------------|--------------------|
| All 56 points       | 12 / 16 / 31 | 1.1 / 1.8 / 3.4 | 0.19 / 0.27 / 0.40 |
| 28 in Mong Kok      | 12 / 18 / 31 | 1.3 / 2.2 / 3.4 | 0.19 / 0.26 / 0.38 |

One point in five has an H/W over 3, and in Mong Kok two in seven. So on real
streets Mong Kok is deeper than my square shows. Streets to copy [S][ZHU]:

| Street                  | Width  | H/W at two points |
|-------------------------|--------|-------------------|
| Nelson Street           | 12.1 m | 2.2 and 6.0       |
| Fife Street             | 11.1 m | 2.2 and 3.8       |
| Portland Street         | 15.5 m | 2.1 and 3.2       |
| Sai Yeung Choi St South | 18.0 m | 1.8 and 3.4       |
| Nathan Road             | 30.6 m | 1.9 and 1.9       |

**The slot is the secret.** Between the houses there are gaps 1 to 6 m wide. In
Mong Kok the middle one is 3.1 m wide and 8.6 times as tall. A third or more of
all facing wall looks into such a slot (33 to 39%) [D]. So the recipe is not
"every street is a canyon". It is ordinary streets at 1.5 to 2.5, with very deep
slots opening off them.

Night City's widths and heights are in [that study](./night-city-deep.md): H/W
0.9 in Kabuki, 3.4 in Japantown, 4.6 at Corpo Plaza. Its streets are 36 to 66 m
wide, two to four times Mong Kok's.

### Sky from the ground

Two different numbers get mixed up.

- **Share of the picture** is what a player's screen shows: a few percent.
- **Sky view factor** is how much of the whole dome is open. A survey of street
  pictures every 30 m gives a mean of 0.49 for the dense parts of Hong Kong,
  0.53 in Kowloon and 0.41 on the Island [S][GONG]. That includes the coast and
  low-rise areas. The dense housing, 58% of the area studied, is mostly 0.2 to
  0.6 [S]. In Mong Kok's streets the middle is 0.26 [D][ZHU].

For a long straight street, seen from the middle of its floor [D]. Against Zhu's
56 points the typical error is 6%, but single points run from two thirds of the
figure to nearly double, because real streets have gaps and corners:

| H/W | Sky view factor | Feels like [J]                      |
|-----|-----------------|-------------------------------------|
| 1   | 0.45            | An ordinary street                  |
| 1.5 | 0.32            | Kowloon's ordinary streets          |
| 2.3 | 0.21            | Mong Kok's and SoHo's middle        |
| 3   | 0.16            | One street in five is deeper        |
| 5   | 0.10            | The tightest tenth, Island side     |
| 8.6 | 0.06            | A slot. A line of light             |

**A canyon in our cube.** A street 20 m wide with walls 200 m high is H/W 10. In
all five squares nine tenths of the street wall is under 5.4, and the deepest of
Zhu's 56 points is 6.0. Use steps: set the walls back every 30 to 50 m, or let
the street climb. Then each reach of street sees H/W 2 to 4, and the great depth
is seen across the city, not suffered at every door [J].

### Up, down and across

From the photographs and walks [E, J].

- **Straight up:** cage and awning undersides, washing from below, a crooked
  slit of sky with cables across it. The slit is crooked because roofs jump.
- **Straight down:** other people's roofs. In the Chongqing photographs, blocks
  of seven to nine storeys carry [vegetable beds, sheds and tanks][CQR] [E].
  From a cage: other cages, washing, awnings with rubbish on them, then the
  street.
- **Across:** the wall opposite, close enough to see curtains. At the end of the
  street stands a paler tower, then a paler one. In [this view from the cable
  car][CQC] trees and small old houses sit below, a slab block stands in the
  middle and towers rise behind, each layer lighter than the last [E].

## 4. Light in deep streets

**It falls off, but how fast depends on where you cut.** Brightness of the upper
wall over the lower wall, middle of each set [D]:

| Set                   | Top 40% : next 40% | Top 30% : 60 to 90% |
|-----------------------|--------------------|---------------------|
| Hong Kong, four walks | 1.4 to 1.7         | 2.1 to 2.7          |
| Chongqing, four walks | 1.1 to 1.5         | 1.3 to 1.9          |
| Night City, two walks | 1.1 to 1.2         | 1.1 to 1.4          |
| Film                  | 1.1                | 1.2                 |
| Mockup                | 0.9                | 0.9                 |

The bands are shares of the frame's height, from the top. The order of the sets
holds either way. A video camera sets its own exposure, so only compare ratios.

Sky is at least 3 to 9 times as bright as the upper wall in the real walks. The
true figure is higher, because the camera burns the sky to white [D].

**How deep is daylight useful?** Hong Kong accepts 8% of the open-sky light on
the face of a living-room window and 4% for a kitchen [S][APP130]. [Edward
Ng][NG] reports that lower-floor windows measured on site can normally expect
8%, and that 80% of residents accept that as their minimum [S].

**The rule counts bounced light.** The Buildings Department says most of the
light on lower windows in dense, tall areas is reflected [S][APP130]. So a sum
with direct sky alone makes streets too dark. For a long street under an even
cloudy sky, with ground and walls that reflect 20%, the value Ng used [D]:

| Depth below opposite roof | Sky alone | With bounced light |
|---------------------------|-----------|--------------------|
| Half the street width     | 26%       | 30%                |
| 1 width                   | 15%       | 18%                |
| 1.5 widths                | 9%        | 12%                |
| 2 widths                  | 6%        | 8%: the line       |
| 3 widths                  | 3%        | 4%                 |
| 4 widths                  | 1.7%      | 2.4%               |

Pale walls that reflect 45% push the line down to 2.6 widths [D]. So in a 20 m
street the lit zone is about the top 40 m. Below it, lamps by day are
believable. Above it they are not [J].

**Uneven roofs let light in, if the steps are big.** In Ng's computer model,
mixing tall and short blocks gave the lowest floors up to about 70% more
daylight than blocks of one height. The best cases also had empty plots. He
suggests making the tall ones about twice the short ones, and expects 10 to 12%
on the lowest windows instead of 8% [S][NG]. The 3 to 10 m steps of finding 5
are too small to do this. It needs the jumps between a house and a tower [J].

**A light court that works.** For a facade 50 m high the Hong Kong rule wants
600 m2 of open ground in front of the window, when the glass is a tenth of the
room's floor area. Only ground within 50 degrees either side of straight ahead
counts [S][APP130]. A square court then needs sides of [D]:

| Facade height | Area, rule | Window at the middle | Window by a corner |
|---------------|------------|----------------------|--------------------|
| 30 m          | 250 m2     | 18 m                 | 20 m               |
| 50 m          | 600 m2     | 28 m                 | 31 m               |
| 80 m          | 1,600 m2   | 45 m                 | 51 m               |

Under this rule a court closed by its own building does not count at all: the
space must be open on the side opposite the window [S][APP130]. So use this as a
guide to brightness, not as a Hong Kong building type. Smaller wells are real
and common, and their rooms are dark. Show that.

**The sky is usually soft.** Chongqing had 1,150 hours of sun in 2011, of which
2 fell in January, 12 in December and 245 in August [S][SUN]. That was one year.
The 1991 to 2020 average is about 983 hours, 21% of what is possible ([Wikipedia
table][SHA], citing the weather service). Hong Kong averages 1,829 hours, 41% of
what is possible [S][HKO]. Bright cloud should be the normal Chongqing day, and
hard sun the special one [J].

## 5. Haze and distance

Each metre of air takes the same share of contrast: kept = exp(-b x distance).
Visibility V is where 2% is left, so b = 3.912 / V [S][KOS].

| Day                   | V, km | 100 m | 250 m | 500 m |
|-----------------------|-------|-------|-------|-------|
| Average Chongqing day | 6.2   | 94%   | 85%   | 73%   |
| Thick                 | 3     | 88%   | 72%   | 52%   |
| The film's setting    | 1.5   | 77%   | 52%   | 27%   |
| Fog                   | 1     | 68%   | 38%   | 14%   |

Weather services now use 5% instead of 2% ([Met Office][MET]), which makes
b = 3.0 / V and the first row 95, 89 and 79%. I do not know which one the
Chongqing records follow, so treat 73 to 79% as the answer.

Chongqing's mean visibility in 1973 to 2010 was 6.2 km, give or take 4.3, and
winter was worst [S][VIS]. It followed the dampness of the air most closely [S].
With a spread that wide, many days are far thicker than the mean [J]. I found no
average for the years since 2010.

Hong Kong logged 1,570 hours of poor visibility in 2004 and 286 in 2024. Poor
means under 8 km in dry weather [S][HKV]. So photographs from the 2000s look
hazier than the city does now.

In one overcast Chongqing photograph walls keep 0.94, 0.91, 0.83 and at last
0.67 of the nearest wall's contrast [D]. I do not know their distances, so this
shows steps, not a haze figure. A chain of five clear steps is what tells you
the size of the place [J].

**For the engine.** three.js `FogExp2` squares the distance: it leaves the near
city perfectly clear and then drops quickly. Real haze does not. Use a custom
`exp(-b x d)`, with the haze colour taken from the sky just above the roofs [D,
from the r187 shader].

**Depth in a 500 m cube cannot come from haze alone** on a normal day. Take it
from overlap, from smaller windows, from roofs seen from above and from the
lighter tone of each layer [J].

## 6. Walls: windows, balconies and repeats

### The repeat score

I slid each piece of wall down one storey and compared it with what was there.

| Wall                               | With storey below |
|------------------------------------|-------------------|
| Hong Kong slab and tower blocks    | 0.67 to 0.84      |
| Chongqing river slab, near tower   | 0.66, 0.80        |
| Six Walled City houses             | 0.44 to 0.87      |
| Sham Shui Po tenement, much altered| 0.36              |
| Film, near blocks                  | 0.44 to 0.68      |
| Film, houses from above and hill   | 0.16 to 0.37      |

Sideways, the score drops: 0.12 to 0.43 in Hong Kong. So bays differ from each
other, and each bay then repeats up the house [D]. One Chongqing tower does
repeat sideways, at 0.64.

**Is the score real?** Moved by half a storey instead, the same real walls score
-0.33 to 0.36, so it is not an accident of blur. Softening every picture to one
sharpness moved no score by more than 0.04. But the film's two near houses seen
from above, 0.16 and 0.22, are no better than their own half-storey scores [D].
The sample is small: six Hong Kong walls from three pictures, and 4 to 9 pieces
of wall for each film block.

The altered tenement shows the lower limit. Even there the slabs, piers and
openings stand in perfect lines. Only the infill changed [E].

### Four fronts to build from

**A. Walled City house** ([one front, early 1990s][KWC]). The link is a photo of
a printed panel in the park's display. It does not say which side of the City
this is. Twelve joined houses. Widths 3.0 to 5.7 m, middle 4.3 m, if a storey is
2.7 m; add a tenth if it is 3 m [D]. One room wide, up to about 14 storeys. Of
61 homes in the right-hand five houses [E]:

| On the front             | Share of homes |
|--------------------------|----------------|
| Open barred balcony      | 59%            |
| Washing in view          | 54%            |
| Plants                   | 23%            |
| Blue-green paint or sheet| 20%            |
| Air conditioner          | 15%            |
| Red or orange panel      | 8%             |

The 15% is only nine machines, and some may hide behind bars [E].

One white house has flush windows from top to bottom. It makes the caged ones
look caged. Large red characters are painted by hand on some parapets.

**B. Sham Shui Po tenement** ([front][SSP]). Five storeys above a shop floor.
About 30 m long if a storey is 3.2 m, which is my guess [J].

- **What holds it up:** the front overhangs the pavement, carried on sloping
  concrete brackets you can see. The shop wall and piers sit back behind them
  [E].
- Continuous sill bands about 1 m high tie the whole front together.
- Two bays were never glazed on several floors, so they read as black holes with
  a ribbed concrete ceiling. I cannot tell whether they are stairs or open
  balconies [E].
- 53 air conditioners on 490 m2 (56 on a recount): **one per 9 m2** [D]. The
  strip above the shops has one per 5 m2, and bigger ones [D].
- Eleven more on the roof huts. Five separate huts of rusty sheet cover most of
  the roof [E].
- One window is boarded with broken ply. Hardly two frames match, but they all
  fill the same opening [E].

**C. Long slab block** ([front][SLAB]). About twelve storeys, very regular.

- Windows come in pairs. Between the pairs is a **blank white bay about as wide
  as a window**. The blank bays are why it reads [J].
- Coloured sill bands. Four small drain slots under each window. Rust runs down
  from some of them, never all.
- About a quarter of the windows have washing outside, hung in clumps [E].
- One flat has a bamboo scaffold outside it [E].

**D. Chongqing river slab** ([left middle][CQC]). About 20 storeys. Glazed
balconies, white bands and blue glass, with dark recesses between the wings from
top to bottom. Greyer and plainer than anything in Hong Kong [E].

### Windows by day

- They are darker than their wall: 51 against 62, 54 against 83, 24 against 50
  and 43 against 71 on a 100-point lightness scale [D].
- They look lit in 0 of 80, 0 of 105, 0 of 222 and 2% of 241 [D]. The test only
  catches warm, bright windows, so a cool white tube would be missed.
- Windows and their frames fill about 30 to 47% of three housing fronts, and
  about 70% of the tenement [D, rough].
- What you see in them is curtain, bars, a grey reflection of sky, or black.

## 7. Neighbours

### Height and width

Touching buildings, from the same outlines [D]. The first two columns are the
difference in roof height. The last is low / middle / high, as above. It counts
any straight wall over 3 m long that faces a gap of 6 m or more, so some sides
and backs are in it.

| Square       | Within 3 m | Over 10 m | Wall front, m    |
|--------------|------------|-----------|------------------|
| Mong Kok     | 67%        | 15%       | 4.0 / 6.1 / 24   |
| Sham Shui Po | 63%        | 17%       | 3.8 / 4.9 / 18   |
| Sai Ying Pun | 71%        | 12%       | 3.9 / 7.6 / 21   |
| SoHo         | 54%        | 26%       | 4.0 / 7.7 / 20   |
| Wan Chai     | 45%        | 38%       | 3.8 / 8.9 / 25   |

In Mong Kok and Sham Shui Po 57 to 60% of houses stand in a level run of two or
more, and about a quarter in a run of four or more. The longest run is twelve.
On the Island side fewer do: 25 to 41% stand in a run of two or more [D]. Level
here means within 1.5 m.

**Three widths make a street:** 4 to 5 m for one old house, 8 to 10 m for a pair
rebuilt together, 18 to 25 m for a block. Mix the three. Do not stretch one [J].

### Colour

Difference between touching walls, on the standard CIEDE2000 scale where about
2 is just visible. "Colour strength" is Lab chroma: 0 is grey. All [D].

| Walls               | Difference | Lightness | Colour strength |
|---------------------|------------|-----------|-----------------|
| 12 Walled City      | 10         | 11        | 2, at most 5    |
| 4 Hong Kong slabs   | 14         | 20        | 4, at most 14   |
| 6 Chongqing walls   | 6          | 5         | 3               |
| Film, street        | 9          | 5         | 4, at most 9    |
| Film, from above    | 13         | 8         | 5, at most 13   |

The Walled City row was measured on a photo of a printed panel, so its colours
have been through two cameras and a press. Trust the order, not the numbers.

These figures do not prove the film's colours wrong. Its street is about as grey
as Chongqing, and its strongest roof colour is no stronger than a pink Hong Kong
block. By eye, its green, red and orange roof boxes are still the first thing
that looks like a toy. Move that difference into lightness and dirt [J].

## 8. Signs

Signs that show in a frame, walking, from 10 to 31 frames of each walk [D]. The
finder misses about 3 in 10, so real counts are higher.

| Set                    | Signs | % of frame | In lowest third |
|------------------------|-------|------------|-----------------|
| Hong Kong, 3 walks     | 2 to 4| 2 to 3     | 0 to 8%         |
| Chongqing, 3 walks     | 2 to 3| 3 to 5     | 13 to 27%       |
| Night City, 2 walks    | 4 to 5| 4 to 5     | 4 to 5%         |
| Film                   | 5     | 8          | 29%             |
| Mockup canyon-half-sun | 3     | 9          | 0%              |

- The finder saw three signs in the mockup. By eye I count six large ones.
- **The film has about 1.5 to 3 times Hong Kong's sign area,** and too much is
  low. Chongqing's busy centre matches it for area, at 8% on average.
- **Hong Kong and Chongqing sign differently.** Hong Kong hangs signs out over
  the road, above head height, so they stack down the street. Chongqing fixes
  flat boards over the shop doors in one continuous band [E].
- **Night City uses few, huge adverts high up** and small ones at doors [E].
- **The Walled City's edge had painted boards, not neon.** White boards, red or
  black characters, on [thin rusty steel frames][KWS] you could count [E].
- Most signs crowd into the first two or three storeys. Above that the wall is
  homes, with a rare tall vertical sign [E].
- A sign needs real writing, at a size that suits it. The film's glyph blocks
  read as mazes from 10 m away [J].

Sizes, clearances and fixings for hanging signs are in section 8 of
[Hong Kong](./hong-kong-vertical.md#8-tenements-and-their-signs). A Buildings
Department survey of 2011 and 2012 found about 120,000 signboards, most of them
unauthorised ([student paper report][VAR]).

## 9. Things bolted to walls

| Thing            | Real size or limit               | From          |
|------------------|----------------------------------|---------------|
| AC on a frame    | up to 0.6 m out, up to 100 kg    | [S][HMW]      |
| Drying rack      | up to 0.75 m out                 | [S][HMW]      |
| Small canopy     | up to 0.5 m out                  | [S][HMW]      |
| Cage balcony     | 0.6 to 1.2 m out, a choice [J]   | Kowloon life  |
| Hanging sign     | up to 4.2 m out                  | Hong Kong     |
| ... clear height | 3.5 m on a footpath, 5.8 m road  | Hong Kong     |

The first three are limits for home-made fittings, built before 2011, that Hong
Kong will let people keep after an inspection. None may hang over a street if
its top is 3 m or less above the ground, and the canopy may not be concrete
[S][HMW]. Many real ones break these limits [J].

**Air conditioners follow age and money.** About one per 80 m2 on the Walled
City front [D from E], one per 9 m2 on the Sham Shui Po tenement [D]. That is
eight or nine times as many, from one picture of each, some twenty years apart.
It is a cheap way to tell two districts apart.

**Washing** is on about half the homes in the Walled City, a quarter of windows
on the slab block, and 10 clumps on the tenement front. It hangs from racks and
poles, two to eight pieces at a time, more of it on some columns than others.

**Pipes.** Not counted by machine. By eye:

- Waste pipes run straight down the full height, often in the recess between
  houses. Small branches join at each floor.
- They are grey, cream or rust, never one bright colour. The film's red pipes at
  even spacing look like a pattern.
- A bright pipe means something. In [Chongqing's lanes][CQ2] gas pipes and gas
  boxes are yellow, and stand out because all else is grey [E].

**Cables.** Not counted either. In old Chongqing they run in thick black bundles
along the wall at first-floor height and cross the lane at the corners [E]. In
Hong Kong's main streets few cross the road, but thin ones hang down the
tenement fronts [E].

**Grime has a cause and a direction** [E]:

- Dark streaks run down from sills, slab ends and air conditioners.
- Rust shows under metal brackets and where a slab edge has lost its cover.
- Walls are darkest just under each ledge and cleanest where rain can reach.
- Moss and green grow at the foot of retaining walls, never at mid-wall.
- The bottom 1 to 2 m has paper scraps, paint patches and scuffs.

## 10. People and clutter

People within 25 m of the walker, per metre of street, both sides together [D]:

| Place                    | Mean     | Busy tenth | Empty frames |
|--------------------------|----------|------------|--------------|
| Hong Kong, 4 walks       | 0.22-0.29| 0.42-0.52  | 0 to 2%      |
| Chongqing, busy centre   | 0.28     | 0.54       | 22%          |
| Chongqing, old lanes (3) | 0.08-0.09| 0.20-0.24  | 33 to 50%    |
| Night City, 5 walks      | 0.03-0.13| up to 0.26 | 15 to 57%    |
| Film                     | 0.16     | 0.44       | 43%          |
| Mockup                   | 0.56     | -          | -            |

**These counts are too low in crowds.** People hide each other. In Hong Kong I
find 0.32 to 0.47 a metre within 10 m of the camera, but 0.15 to 0.21 from 10 to
25 m. In Chongqing's busy centre it is 0.50 and 0.13. In the empty lanes the two
agree. So use 0.3 to 0.5 for a busy street, and trust 0.08 for a lane [D].

**The ceiling.** Sai Yeung Choi Street South in Mong Kok carried about 14,800
people an hour at its peak in May and June 2018, when it was closed to cars at
set times. After cars came back, weekend peaks were still 13,200 to 13,400
[S][YTM]. At 1 m a second, 14,800 is about 4 people per metre, or one for every
4 to 5 m2 of an 18 m street [D, speed assumed]. That is an ordinary weekend
peak, not a festival. The walks above were filmed at quieter times.

**Night City gets by on very few people.** One to three in view is common.
Parked cars, stalls and sound do the rest [J].

**Clutter by height** [E, from the photographs and walks]:

| Height        | What is there                                      |
|---------------|----------------------------------------------------|
| 0 to 1 m      | Crates, stools, bins, scooters, pots, drain covers |
| 1 to 2.5 m    | Goods, doors, shutters, notices, meters, gas boxes |
| 2.5 to 5 m    | Shop boards, awnings, big AC units, cable bundles  |
| 5 to 12 m     | Hanging signs, cages, washing, first plants        |
| 12 m to roof  | Windows, small AC, washing, streaks. Quiet         |
| Roof          | Huts, tanks, aerials, beds of greens, washing      |

**The clutter is a skin, not a carpet.** It hugs the wall in a strip 0.5 to 1.5
m deep and leaves the middle clear [E]. The mockup does this well. The film's
street floor is bare from wall to wall.

CD Projekt's environment art director says much the same. Some areas of Night
City had become too noisy to read. So the team wrote guidelines for grouping
colour, shape and detail and for leaving empty space where the eye can rest.
They used paper, bottles and benches to show scale [S][CDPR].

## 11. Our pictures, one at a time

**Film: keep.** Houses standing on ground. Streets with walls and doors on both
sides. The pale tower at the end of the street. Far rows of homes. The amount of
sky.

**Film: change, best value first.**

1. Turn the cream windows off by day.
2. One window column pattern per house. No shuffle.
3. Grey the roofs. Move bright colour to awnings, cloth and signs [J].
4. Put a 0.5 to 1.5 m strip of things along the foot of each wall.
5. Darken under awnings, bridges and balconies. The film has no real blacks.
6. Halve the sign area outside markets and lift it above 2.5 m.
7. Let roofs carry huts, tanks and plants, and break the big clean tops.
8. Thin the haze to about a quarter: from 0.0024-0.0030 to 0.0006 a metre.

**Mockup: keep.** Shops you can see into. Wet floor. Clear middle. Big pipes
with brackets. A stair that starts and ends somewhere.

**Mockup: do not follow.** Every far window lit at noon. Detail at one strength
from floor to sky. Five or more bridges in one view, some with no visible
support. A far wall as crisp as a near one.

## Take this

Concrete pieces. Real sizes where marked, final choices [J].

1. **Ordinary street.** 12 m wide wall to wall, walls 28 m, H/W 2.3. That is
   SoHo's middle, and Nelson or Fife Street in Mong Kok. Clear floor 8 to 9 m,
   with a 1.5 m strip of clutter each side.
2. **Slot.** 3 m wide, 26 m deep, opening off the street every 20 to 30 m. Pipes
   and dark windows inside. A lit door at the far end.
3. **Narrow house.** 4.3 m wide, 11 to 14 storeys of 2.7 m. At 14 storeys that
   is 9 : 1, past the [structure study's](./what-stands-what-falls.md) limit for
   a frame alone. So build it as a pair on one shared frame, 8.6 m wide. Floors
   line up inside the pair, and storey heights differ by 1 to 3% from pair to
   pair.
4. **Tenement.** 30 m long, a 4 m shop floor and five storeys of 3.2 m. The
   front overhangs 1.2 m on visible brackets; the 1.2 m is a choice [J]. Two
   dark open bays, five roof huts, about 53 air conditioners.
5. **Slab block.** 12 storeys, window pairs with blank bays between, washing on
   a quarter of windows. This is the quiet wall. Every busy street needs one.
6. **Row rule.** Runs of 1 to 4 level roofs (12 at most), then a jump of 6 to 20
   m.
7. **Light court.** 28 x 28 m for walls 50 m high, or 18 x 18 m for 30 m. The
   lowest rooms just reach Hong Kong's minimum. They are not bright.
8. **Far view.** Five layers, each 5 to 15% lighter than the one before, at
   about 50, 120, 220, 350 and 500 m. On an average day haze gives only 4 to 9%
   a step [D]. Paint the rest into the walls.
9. **Quiet lane.** 3 to 5 m wide, grey brick and render, one yellow gas box,
   moss at the foot, a cable bundle, nobody there. One corner from the market.
10. **Roof garden.** A 7 to 9 storey block, seen from the street above, with
    planting beds, a hut, a tank and washing.

## Don't take this

- Random windows, random colours or random heights on each cell.
- Lit windows by day above the line, two street widths below the roofs.
- The same amount of detail from pavement to roof.
- Neon on every wall. The [Kowloon study](./kowloon-life.md) found no neon in
  any account or photograph of the Walled City.
- Saturated roofs and pipes.
- `FogExp2` thick enough to hide the far city.
- Crowds everywhere. An empty lane makes the market busy.
- Add-ons with no bracket, or a cage on a wall with no door or window behind it.
- A painted mockup as the measure of real. It is a mood.

## If one main support were blown out

What the *picture* must do. The limits and the mechanics are in the [structure
study](./what-stands-what-falls.md#if-one-main-support-were-blown-out). All [J].

| Remove                    | What should happen                          |
|---------------------------|---------------------------------------------|
| Front column of a narrow  | The front bay drops, top to bottom. In a    |
| house                     | pair on one frame, expect both houses to    |
|                           | go. Cages, AC and washing go with them      |
| Pier under a tenement's   | The bracket above drops its bay. The sill   |
| front                     | band sags, then tears at the next pier      |
| Shared wall in a pair     | Both houses fall: they were one building    |
| A wall between strangers  | One falls. The other keeps a scar: strips   |
|                           | of paint, tiles and stair marks             |
| One fixing of a sign      | It swings on the other, hits the wall       |
| Both fixings              | It drops flat into the road                 |
| Post of a rooftop hut     | The hut folds. The roof below holds         |
| Wall carrying cables      | They pull tight, snap at one end and hang   |

**Rules for the builder.** Every add-on has one parent: the piece of wall or
slab it is bolted to. If the parent goes, it goes. Nothing hangs from a balcony
or another sign. Floors that do not line up are useful here: slabs that never
touched cannot drag each other down, so the break is clean and looks right.

## Numbers for a generator

Defaults first, then the range to draw from. D and E are measured or counted, as
above. J means I chose the figure.

### Shape

| Thing                       | Default | Range      | Mark |
|-----------------------------|---------|------------|------|
| Street, wall to wall        | 14 m    | 8 to 30 m  | D    |
| Street H/W                  | 1.8     | 0.8 to 5   | D, S |
| Streets with H/W over 3     | 1 in 5  | 11 to 34%  | D, S |
| Slot width                  | 3 m     | 2 to 5 m   | D    |
| Slot H/W                    | 8       | 5 to 18    | D    |
| Facing wall that is slot    | 35%     | 33 to 39%  | D    |
| House front, old            | 4.5 m   | 3 to 6 m   | D    |
| House front, block          | 20 m    | 15 to 25 m | D, J |
| Neighbour roof within 3 m   | 60%     | 45 to 71%  | D    |
| Neighbour roof over 10 m off| 20%     | 12 to 38%  | D    |
| Storey, old housing         | 2.8 m   | 2.6 to 3.2 | D, J |
| Storey difference, next door| 2%      | 0 to 3%    | D, J |
| Floor offset, in storeys    | random  | 0 to 0.5   | D    |

### Walls

| Thing                       | Default | Range      | Mark |
|-----------------------------|---------|------------|------|
| Repeat score, storey below  | 0.7     | 0.45 to .85| D    |
| Repeat score, next bay      | 0.3     | 0.1 to 0.6 | D    |
| Window share of front       | 38%     | 30 to 70%  | D    |
| Window L below wall L       | 25      | 11 to 29   | D    |
| Lit by day, upper           | 1%      | 0 to 2%    | D    |
| Lit by day, below the line  | 10%     | 5 to 20%   | J    |
| Plain wall, high up         | 15%     | 7 to 20%   | D    |
| Plain wall, by the street   | 10%     | 6 to 16%   | D    |
| Wall chroma, one house      | 4       | 0 to 14    | D    |
| Lightness step, next door   | 12      | 5 to 20    | D    |
| Strong colour, homes        | 3%      | 0 to 7%    | D    |
| Strong colour, market       | 10%     | 3 to 15%   | D, J |

### Dressing

| Thing                       | Default  | Range         | Mark |
|-----------------------------|----------|---------------|------|
| AC, old poor district       | 1/80 m2  | 1/50 to 1/100 | D, J |
| AC, tenement                | 1/9 m2   | 1/8 to 1/15   | D, J |
| AC, strip above shops       | 1/5 m2   | 1/5 to 1/8    | D, J |
| Homes with washing          | 30%      | 12 to 54%     | E    |
| Homes with cages, KWC type  | 60%      | 50 to 70%     | E    |
| Homes with plants           | 20%      | 10 to 30%     | E, J |
| Roof covered by huts, old   | 60%      | 30 to 80%     | J    |
| Signs, share of view        | 3%       | 2 to 5%       | D    |
| Flat shop board, height     | 3 m      | 2.5 to 5 m    | E    |
| Hanging sign over a path    | 5 m      | 3.5 to 12 m   | S, E |
| Hanging sign over a road    | 6 m      | 5.8 to 12 m   | S, E |
| Clutter strip at wall foot  | 1 m      | 0.5 to 1.5 m  | E    |
| Greenery in view, Chongqing | 10%      | 4 to 18%      | D    |

### Air, light and people

| Thing                       | Default  | Range         | Mark |
|-----------------------------|----------|---------------|------|
| Haze b, per metre           | 0.0006   | 0.0005-0.002  | D, J |
| Haze b, fog event           | 0.004    | -             | D    |
| Upper : lower wall, 40% cut | 1.5      | 1.1 to 1.7    | D    |
| Daylight line, below roof   | 2 W      | 1.7 to 2.6 W  | D    |
| Sky in frame, middle        | 3%       | 0 to 5%       | D    |
| Sky in frame, 1 in 10       | 12%      | 5 to 25%      | D    |
| People per m, market        | 0.4      | 0.2 to 0.55   | D    |
| People per m, lane          | 0.08     | 0 to 0.24     | D    |
| Lane views with nobody      | 40%      | 33 to 50%     | D    |
| Weekend peak, busiest street| 4        | -             | D    |

### Tests to run on a render

Take 60 evenly spaced frames along a walk, at eye height. Then check:

1. Middle sky share 0 to 5%, and at least one frame in ten above 8%.
2. Plain wall between 6 and 20%. Zero fails. So does over 25%.
3. Daytime windows that look lit: under 3% above the daylight line.
4. Repeat score on ten house fronts: middle value above 0.55.
5. Strong colour on walls: under 7% outside markets.
6. The top 40% of the frame has walls brighter than the next 40%. Aim for 1.4
   times in a Kowloon street. Old Chongqing can be as low as 1.1.
7. Blur the frame until windows vanish, and put it beside a blurred photograph.
   In the [2017 study][BEN] people still did a little better than chance at
   picking out the generated ones. Ours should not be easier to pick than that.

Pass marks are [J], set from the ranges above. The film fails 2, 3 and 4, and
only just passes 6. The mockup fails 2, 3, 5 and 6. One caution: a real altered
tenement scores 0.36 on test 4, so judge the middle of ten fronts, never one.

## Not found, or would not load

- **People per square metre** on a Hong Kong or Chongqing street: no survey
  found. I have a flow per hour and my own counts. A [university paper on Mong
  Kok walkers](https://core.ac.uk/download/38063878.pdf) may hold one, but the
  site blocked the download.
- **Daylight measured at the floor of a deep Hong Kong street** against open
  sky: not found. The light table is calculated.
- **Pipes, cables and grime** were not counted by machine. Those lines are by
  eye.
- **How people judge Chongqing or Kowloon pictures as real:** no study found.
  The 2017 study used Paris, Venice, a medieval town and a favela.
- **Night City's own density rules** in numbers: not found. The art directors
  give principles only.
- The full [visibility paper][VIS] refused to load (403). Only its abstract was
  read, the second time through a search extract.
- **Chongqing's visibility since 2010:** not found.
- **Which side of the Walled City** the measured front shows: not stated.
- I could not get enough sharp, level photographs of Chongqing back lanes. That
  part rests on video.
- Hong Kong's street and roof figures come from five squares. Chongqing has no
  open building survey that I could find for the same test, so its H/W is not
  measured here.

## Checked

A second reader re-opened every link, re-ran the measurements from the stored
frames, outlines and detections, and looked for a second source. All links open
except the full visibility paper. Three are new: [Zhu][ZHU], the [Met
Office][MET], and [Wikipedia][SHA] for average sunshine.

**Held.** The building outline figures, the shares of sky, wall, plants and
colour, the sign and people counts, and the window counts all came out the same.
So did the figures quoted from the 2017 study, the Transport Department, the
Hong Kong weather papers and the fittings pamphlet. Zhu's street table backs the
widths and H/W with separate work, though from the same government's models.

**Corrected.**

| Was                               | Now                               |
|-----------------------------------|-----------------------------------|
| Daylight line at 1.5 widths       | 2 widths; the rule counts bounce  |
| Light court of 24 x 25 m          | 28 x 28 m; the old one fails      |
| "50 m facade" could mean width    | It is height                      |
| Uneven roofs of 3 to 10 m do it   | Ng's gain needs double height     |
| 14,800 an hour is a festival      | An ordinary weekend peak          |
| 0.22 to 0.29 people a metre       | 0.3 to 0.5; people hide others    |
| Upper wall 2.3 to 2.4 as bright   | 1.4 to 2.7, set by the bands used |
| Film haze like 2 km visibility    | About 1.5 km, from its settings   |
| Over half the area at 0.2 to 0.6  | Dense housing, 58% of the area    |
| "Streets" in the outline table    | Any gap of 6 to 40 m              |
| Film walls all below real ones    | Near blocks overlap real ones     |
| Film differs by hue               | Not shown by the numbers          |
| Test 7: people "passed" on blur   | They caught fakes, 60% against 50 |
| Night City 0.7, 3.1 and 4.8       | 0.9, 3.4 and 4.6, as corrected    |
| Walled City "south front"         | Side not stated; a printed panel  |
| Cage 1.0 to 1.2 m, as if known    | 0.6 to 1.2 m, a choice            |

**Still weak.** The Walled City figures come from one printed picture. The
repeat scores rest on eight modern walls. The film has 14 usable frames and the
mockup is one picture. Grime, cables, pipes and clutter heights are by eye
alone. The light table assumes an endless street with level roofs. All storey
heights used as rulers are assumed, so widths read from photographs could be a
tenth out. The image models themselves were not run again, except for windows.

## Sources

**Measured from**

- Hong Kong walks: [Yau Ma Tei to Prince Edward][HK1], [Sham Shui Po to Mong
  Kok][HK2], [Sham Shui Po][HK3], [Mong Kok][HK4].
- Chongqing walks: [old concrete quarters][CQ1], [old lanes, Liulang
  Street][CQ2], [Pipashan and Zhongshan 4th Road][CQ3], [lanes and busy
  centre][CQ4].
- Night City walks: [Kabuki][NC1], [Japantown][NC2], [Heywood][NC3], [Santo
  Domingo to Westbrook][NC4], [Dogtown, with mods][NC5].
- Photographs: [a Walled City front, on a museum panel][KWC] and a [Hong Kong
  tenement row][HKR] (Can Pac Swire), [Walled City signs][KWS] (Forgemind
  ArchiMedia), [Walled City street, 1991][KW91] (antwerpenR), [tenement][SSP],
  [slab block][SLAB], [corner block][CORN] and [three slabs][THREE] (Brodie
  Karel), [Chongqing cable car][CQC] (angshah), [Yuzhong towers and roofs][CQR]
  (toehk).
- [Lands Department building outlines][BLD].

**Read**

- Beneš, Kelly, Děchtěrenko, Křivánek and Müller, [On Realism of Architectural
  Procedural Models][BEN], 2017.
- Gong and others, [sky, tree and building view factors][GONG], 2018.
- Zhu, Chen, Lu and Mai, [street shape and heat in Hong Kong][ZHU], 2022, tables
  4 and 5.
- Ng, [daylight and building height][NG], 2005.
- Buildings Department, [APP-130 on daylight][APP130] and [household fittings
  scheme][HMW].
- Transport Department, [paper 99/2018 to the Yau Tsim Mong council][YTM] (in
  Chinese).
- Chen and Xie, [visibility in Chengdu and Chongqing][VIS], abstract only.
- Hong Kong Observatory, [climate normals 1991 to 2020][HKO], and a government
  [chart of poor-visibility hours][HKV].
- National Bureau of Statistics, [sunshine by city, 2011][SUN]. Wikipedia,
  [Shapingba climate table, 1991 to 2020][SHA].
- Budapest Technical University, [visibility in surveying][KOS], 1976, and the
  [Met Office on visibility][MET].
- 80 Level, [interview with Night City's art directors][CDPR].

[BEN]: https://cgg.mff.cuni.cz/~benes/ORAPM
[GONG]: https://www.cuhk.edu.hk/research/SED/publication/Gong_mapping%20sky.pdf
[ZHU]: https://www.mdpi.com/2075-5309/12/11/1836
[MET]: https://weather.metoffice.gov.uk/guides/observations/how-we-measure-visibility
[SHA]: https://en.wikipedia.org/wiki/Shapingba,_Chongqing
[NG]: https://publications.ibpsa.org/proceedings/bs/2005/papers/bs2005_0847_852.pdf
[APP130]: https://www.bd.gov.hk/doc/en/resources/codes-and-references/practice-notes-and-circular-letters/pnap/APP/APP130.pdf
[HMW]: https://www.bd.gov.hk/doc/en/resources/pamphlets-and-videos/MWCS_HMWVSe.pdf
[YTM]: https://www.districtcouncils.gov.hk/ytm/doc/2016_2019/sc/dc_meetings_doc/14748/YTM_DC_99_2018_TC.pdf
[VIS]: https://doi.org/10.1080/10962247.2013.791348
[HKO]: https://www.hko.gov.hk/en/cis/normal/1991_2020/normals.htm
[HKV]: https://gia.info.gov.hk/general/202503/21/P2025032100243_489607_1_1742537392473.pdf
[SUN]: https://www.stats.gov.cn/sj/ndsj/2012/html/L1210e.htm
[KOS]: https://pp.bme.hu/ci/article/download/4169/3274
[CDPR]: https://80.lv/articles/interview-how-cyberpunk-2077-s-night-city-was-built-almost-entirely-by-hand
[VAR]: https://varsity.com.cuhk.edu.hk/?p=12997
[BLD]: https://data.gov.hk/en-data/dataset/hk-landsd-openmap-landsd-building
[HK1]: https://www.youtube.com/watch?v=Af_O1etINJ4
[HK2]: https://www.youtube.com/watch?v=CAPZwmsdt3M
[HK3]: https://www.youtube.com/watch?v=2He6HX0sCrY
[HK4]: https://www.youtube.com/watch?v=_UfipQGrl6Y
[CQ1]: https://www.youtube.com/watch?v=xPmt5hWmwyk
[CQ2]: https://www.youtube.com/watch?v=6_zNuD3Wv1g
[CQ3]: https://www.youtube.com/watch?v=GAOQ1EHvR_c
[CQ4]: https://www.youtube.com/watch?v=CHC-bNuyKbE
[NC1]: https://www.youtube.com/watch?v=qaYJkYD7C4Y
[NC2]: https://www.youtube.com/watch?v=07m5XMvEBWk
[NC3]: https://www.youtube.com/watch?v=CvsAYLG63KY
[NC4]: https://www.youtube.com/watch?v=4AJBFm3neuc
[NC5]: https://www.youtube.com/watch?v=0AgWGB-vdDc
[KWC]: https://www.flickr.com/photos/18378305@N00/8536030540
[KWS]: https://www.flickr.com/photos/44343967@N00/7243371522
[KW91]: https://www.flickr.com/photos/83555001@N00/2350913856
[HKR]: https://www.flickr.com/photos/18378305@N00/6845114268
[SSP]: https://www.flickr.com/photos/30377500@N08/11382455013
[SLAB]: https://www.flickr.com/photos/30377500@N08/11382417393
[CORN]: https://www.flickr.com/photos/30377500@N08/11382452173
[THREE]: https://www.flickr.com/photos/30377500@N08/11382342834
[CQC]: https://www.flickr.com/photos/12209941@N00/2782878547
[CQR]: https://www.flickr.com/photos/23090954@N03/10379127944
