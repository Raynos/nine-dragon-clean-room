# Nine Dragon City: the plan of the whole cube

How the city fits together: how many Districts, where each stands, how
you go from one to the next, what you see on the way, and in what order.
The numbers are in [`city-plan.json`](../../../docs/v2/city-plan.json).
[`city-plan.check.mjs`](../../../docs/v2/city-plan.check.mjs) proves them.

## The city in one picture (looking north, west is left, in metres)

```
500                                      | the Spire
440  [Cloud Terrace]==== the Balance ====[Spire Foot]
400  [ on its own  ]--- Moon Gate ---[Tea Terraces ]     HEIGHTS
350  [   tower     ]                 [Kite Village ]     sun on everything
     ....................................................
262  [West Market]--arcade--[ SQUARE ]--Covered Road--> east gate
     [Station] north of the Square   [Eighteen Steps] south    OPEN CITY
     ....................................................
240   \ Sun Bay  [Taiping][Dragon Vein][Pear Garden][Hanging Wall]
150 ~~~~\~~~~~~~~~~~~~~~~ dark below this line ~~~~~~~~~~ SHADE CITY
118  [Temple Street]                       [Coffin Row]
 60  [Furnace Ward][Ghost Station]     [Pump Cathedral]  UNDERCITY
  0  [               Fort Ward               ]
```

You start in the middle, at 262 m, in the sun. You go down for levels 1 to
12 and come up for 13 to 20. Down is west and dark. Up is east and bright.

**Out of date since 19 December 2026:** the list of Districts below is
replaced by [`MASTER-PLAN.md`](MASTER-PLAN.md), section 3 (31 Districts, nothing merged).

## 1. Eighteen Districts: nine hubs, nine set pieces

24 was too many to hold in your head. Six were merged into their neighbour
because they shared one idea. A **hub** has people, shops and quests and
you come back to it. A **set piece** is one strong thing you pass through.
They alternate along the route, so a busy place is always followed by a
striking one.

| #  | District              | Kind | Lv    | Height  | Sun | Sky |
|----|-----------------------|------|-------|---------|-----|-----|
| 1  | Dragon Gate Square    | hub  | 1-2   | 250-300 | 100 | 53  |
| 2  | Through-Tower Station | set  | 1-2   | 250-325 | 91  | 30  |
| 3  | West Market           | hub  | 2-3   | 248-305 | 100 | 81  |
| 4  | Eighteen Steps        | set  | 2-4   | 205-290 | 95  | 52  |
| 5  | Taiping Ward          | hub  | 4-5   | 168-240 | 59  | 14  |
| 6  | Dragon Vein           | set  | 5-6   | 182-245 | 9   | 1   |
| 7  | Pear Garden           | set  | 6-7   | 190-245 | 0   | 1   |
| 8  | Temple Street         | hub  | 7-9   | 110-180 | 0   | 0   |
| 9  | Ghost Station         | hub  | 9-10  | 60-108  | 0   | 0   |
| 10 | Furnace Ward          | set  | 10-11 | 45-108  | 0   | 0   |
| 11 | Fort Ward             | hub  | 11-12 | 0-45    | 0   | 0   |
| 12 | Pump Cathedral        | set  | 13    | 50-110  | 0   | 0   |
| 13 | Coffin Row            | hub  | 13-14 | 115-180 | 0   | 1   |
| 14 | Hanging Wall          | set  | 14-15 | 190-326 | 29  | 14  |
| 15 | Kite Village          | hub  | 16-17 | 330-390 | 70  | 88  |
| 16 | Tea Terraces          | set  | 17-18 | 328-405 | 100 | 95  |
| 17 | Cloud Terrace         | hub  | 18-19 | 400-455 | 100 | 99  |
| 18 | Spire Foot            | set  | 19-20 | 430-500 | 87  | 85  |

Sun: the share of the ground in sunlight. Sky: the share of the view over
the horizon that is sky, from the heart. Both before a builder's own walls.

Merged: Sparrow Town into Temple Street; Throat's Foot and Pile Forest into
Fort Ward; Black Lotus into Coffin Row; Water Tower Village into Kite
Village; the Balance into Cloud Terrace (its sky bridge is now a link).
The slice six and the three fixed beats (7, 12, 20) stand as approved.

## 2. What keeps it readable

- **Light tells you how high you are.** Below 150 m it is dark: lamps,
  neon, fire. From 150 to 240 m it is shade with sun in the courts. From
  240 m the ground is in the sun. Above 300 m everything is.
- **A shadow is a compass.** There is one sun and it never moves: in the
  south-west, 60 degrees up. Every shadow points north-east, at the Spire.
- **The Spire is home.** White, with glass, on four legs over the Throat
  at the north edge of the Square. It is never a dark block overhead.
- **The city leans toward the sun.** The south-west corner is cut away in
  four terraces (Sun Bay). Homes climb in steps to the north and east. So
  high ground is always behind you when the sun is in your face.
- **Four roads make a cross at the Square**, one from each gate. The
  monorail is one line: from its buffers behind the Station, through
  the tower, 6 m over Train Street, then west and south on a viaduct:
  268 m in the Square, up to 274 m at West Market, and down over Sun Bay
  to 265 m at the top of Eighteen Steps. No home stands within 8 m of
  it. Follow the line.
- **The route is one spiral.** Down on the west side, up on the east.
- **No big hole with rings.** The Throat is 26 m wide, off centre, and
  only four Districts touch it, each on one side.
- **Small cues everywhere:** heights painted in metres at every stair
  head (262 is home); a cinnabar gate mark at each junction points the
  short way home; pumps beat at the bottom, trains rumble at 265 to 275 m, wind
  and the Spire's chime at the top; water runs down, toward a Well.
- **One landmark per District**, in the first frame when you arrive.

## The rule for the open city: read, not solved

- One level, 262 m, for the Square, the Station and West Market.
- Every road is straight or has one bend, is 8 m wide or more, and has
  the next landmark standing at its end.
- Nothing walkable leads nowhere.
- Height is for the eye and for the hook. Every hook climb ends at a
  view and a way back down to the same road.

## 3. What was cut away to let the sun in

Above 262 m only named towers and stepped rows of homes are solid. The
rest is air. Below that, these volumes are removed (x / height / z):

| Cut                 | x          | Height   | z        |
|---------------------|------------|----------|----------|
| Sun Bay, terrace 1  | -250..-55  | 240..262 | 112..250 |
| Sun Bay, terrace 2  | -250..-55  | 215..240 | 140..250 |
| Sun Bay, terrace 3  | -250..-150 | 190..215 | 175..250 |
| Sun Bay, terrace 4  | -250..-205 | 165..190 | 210..250 |
| Taiping's open roof | -120..-55  | 240..262 | 56..112  |
| Light Shaft top     | -120..-86  | 240..262 | 42..56   |
| Vein canyon         | -128..-70  | 240..262 | 0..36    |
| Vein Well, widened  | -190..-160 | 184..262 | -20..10  |

Targets, held by the check: open city 40% sun and 30% sky; Heights 60% and
50%; Undercity under 2% of both. A lower sun leaves Taiping's court dark;
that is why it stands at 60 degrees. The upper city moved so that it
shades nothing: Kite Village is north-east of the Square, the Tea Terraces
east of the Station, and Cloud Terrace has a tower of its own in the west.

## 4. Every link, and the one thing you remember it by

Time is at a run. "Face" is the way you look as you step out.

- **Covered Road** (east gate > Square, 23 s, face west): striped shade
  under awnings, then the Square opens, blazing.
- **Lantern Arcade** (Square > West Market, 24 s, west): it bridges the
  Light Shaft and runs the rim of Taiping's open roof. Look down.
- **Train Street** (Square > Station, 11 s, due north): the line runs
  overhead down its middle and into the hole in the tower, dead ahead.
- **South Road** (Square > head of the Steps, 29 s, south): the dyers'
  street, cloth dripping colour the whole way.
- **Water Gate** (Steps > Taiping, a door): in behind a curtain of drips.
- **Pipe Bridge** (Taiping > Vein, a door): 6 m wide beside red pipes.
- **Vein Well** (Vein > West Market, 13 s up, a dive down): ride the steam
  up into the market you know.
- **Well Stair** (West Market > Vein, 25 s): from the middle of the ramp
  down under the market, then round the Well, the sky over it.
- **Rim Stair** (Square > Pear Garden, 13 s): down the Throat's wall.
- **Fire Stairs** (Station > Pear Garden, 10 s): opera posters.
- **The fall** (Pear Garden > Fort Ward, 7 s, down only): 213 m.
- **Exit C** (Fort Ward > Temple Street, 47 s): three dead escalators.
- **Gold Roofs door** and **Shaft Ladder** (the foot of Taiping's Light
  Shaft): not promised. As built, the Shaft is to look down only; both
  are settled when Temple Street is built.
- **Trunk Ladders** (Temple Street > Vein, 5 s): rungs on a warm pipe.
- **Exit B** (Temple Street > Ghost Station, 20 s): charms, colder.
- **The 9:40** (Ghost Station > Furnace Ward, 15 s): a driverless train.
- **Slag Run** (Furnace Ward > Fort Ward, 8 s down, 50 s up): a slide.
- **The Pistons** (Fort Ward > Pump Cathedral, 13 s): ride a piston head.
- **Coffin Hoists** (Pump Cathedral > Coffin Row, 6 s): a white well.
- **Hearse Ramp** and **Lotus Cut** (Coffin Row > Hanging Wall): a wide
  black ramp, or a crooked neon slot you hook up.
- **Delivery Stair** (Hanging Wall > Covered Road, 19 s): you step out on
  the road you walked in on. The same first view, 14 levels later.
- **Tank Cable Car** (Hanging Wall > Kite Village, 29 s): boarded mid-air.
- **Kite Scaffold** (Square > Kite Village, 47 s): bamboo up a sunny wall.
- **Throat's breath** (Kite Village > Spire Foot, 20 s): warm air lifts you.
- **Tank Walk** (Kite Village > Tea Terraces): over the water tanks.
- **Tower's Roof Stair** (Station > Tea Terraces): a plank bridge.
- **Moon Gate** (Tea Terraces > Cloud Terrace, 32 s): a 204 m sky bridge.
- **Valet Lift** (West Market > Cloud Terrace, 19 s): brass, oranges.
- **The Balance** (Cloud Terrace > Spire Foot, 27 s, east): 170 m of
  glass with the Spire dead ahead.

No drop traps you: every way down has a way back up, and the walk from
any District to any other needs no lift. Two rides save time: the monorail
(Station, Square, West Market, Eighteen Steps) and the Throat Lift (Fort
Ward, Pear Garden, Square, Kite Village, Spire Foot). A station opens
once you have reached it on foot.

Straight links are not corridors, because each has an event part way:
the Arcade's look down into Taiping, Train Street's passing train, the
Covered Road's burst into light, the Balance drawing back under you.

## 5. What you see from each hub's heart

| Hub             | You see                          | Which tells you       |
|-----------------|----------------------------------|-----------------------|
| Square          | Spire, straight up the north     | north                 |
| Square          | market sign, 211 m west          | the way down          |
| Square          | red kites on Kite Tower, NE      | the locked way up     |
| West Market     | Spire, north-east, 39 deg up     | home                  |
| West Market     | Cloud Tower's glass lift, north  | the rich, overhead    |
| Taiping Ward    | lanterns of the Steps, south     | the way you came      |
| Taiping Ward    | the Dial, north, down Chalk St.  | the Vein              |
| Temple Street   | laundry and sky, up the Shaft    | Taiping, and day      |
| Ghost Station   | furnace glow, west               | deeper                |
| Fort Ward       | the Spire's light, 466 m up      | how far you fell      |
| Coffin Row      | the Carp House's lit belly       | the way up            |
| Kite Village    | Spire close, west; home below    | almost there          |
| Cloud Terrace   | Spire, east, along the Balance   | the last walk         |

All 49 sight lines in the data are tested against the solid city.

## 6. The route by level

| Lv    | Where                 | By                    | Note             |
|-------|-----------------------|-----------------------|------------------|
| 1     | Dragon Gate Square    | Covered Road          | home             |
| 1-2   | Through-Tower Station | Train Street          |                  |
| 2-3   | West Market           | Lantern Arcade        | via the Square   |
| 3     | Siu's Roof            | Kite Scaffold         | pocket, side     |
| 3-4   | Eighteen Steps        | South Road            | via the Square   |
| 4-5   | Taiping Ward          | Water Gate            |                  |
| 5-6   | Dragon Vein           | Pipe Bridge           |                  |
| 6     | West Market, Square   | Vein Well, Arcade     | first loop home  |
| 6-7   | Pear Garden           | Rim Stair             |                  |
| 7     | Fort Ward's Bowl      | the fall              | a chase          |
| 7-9   | Temple Street         | Exit C                |                  |
| 7     | Lu's Teahouse         | up through Taiping    | pocket, side     |
| 9-10  | Ghost Station         | Exit B                |                  |
| 10-11 | Furnace Ward          | the 9:40              |                  |
| 10    | Valet Garden          | Vein Well, Valet Lift | pocket, side     |
| 11-12 | Fort Ward             | Slag Run              | the Old Fort     |
| 13    | Pump Cathedral        | the Pistons           | the way up       |
| 13-14 | Coffin Row            | Coffin Hoists         |                  |
| 14-15 | Hanging Wall          | Hearse Ramp           | daylight again   |
| 15    | Dragon Gate Square    | Delivery Stair        | second loop home |
| 16-17 | Kite Village          | Kite Scaffold         | upper city opens |
| 17-18 | Tea Terraces          | Tank Walk             |                  |
| 18-19 | Cloud Terrace         | Moon Gate             |                  |
| 19-20 | Spire Foot            | the Balance           | the Spire        |

The upper city is locked until level 16, but each of its three pockets is
one roof you reach early from a gate District you know. You never walk
through ground more than two levels above you, but for the fall: level 7
among level 10 foes, a chase with no forced fight.

## 7. Build order

1. **Sockets are frozen.** Every doorway has a place, a width and a
   facing in the data before either side is built.
2. **Massing.** `v2/src/places/massing.ts` draws every District, tower,
   cut and link as plain blocks from the data, in 3 draws. A hand-built
   District switches its own blocks off by id.
3. Taiping Ward (open its court and Light Shaft to the sky), then
   Eighteen Steps and Dragon Vein.
4. Dragon Gate Square, West Market, Through-Tower Station: the slice.
5. Pear Garden, the fall, Fort Ward's Bowl, Exit C, Temple Street.
6. Ghost Station, Furnace Ward, the rest of Fort Ward.
7. Pump Cathedral, Coffin Row, Hanging Wall.
8. Kite Village, Tea Terraces, Cloud Terrace, Spire Foot.

## What the check proves

Boxes do not overlap. Every link meets its two boxes. Every sight line is
clear. No hub exit is more than one turn from the heart. Every District
has a way up and a way down. No line runs through a house. The level
order and the light targets hold.
