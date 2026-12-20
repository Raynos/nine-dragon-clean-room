// Where the story happens: every place a quest, a den, a person or a stall needs, by the part it plays, and the place
// of today's city plan that plays it. This is the only file that knows both. When a District gets a new shape, give
// its roles new places here and nothing else changes: not the quests, the dens, the bots nor a saved game.
// The note beside a role is what its place has to be.
//   a place of the plan is its middle; 'street@0.2' is a fifth of the way along one; 'monorail/..' is a station's door
export const PLACES = {
  'dragon-gate-square:way-in': 'dragon-gate-square/east-road@0.45', // where the Courier walks in from the Covered Road
  'dragon-gate-square:gate': 'dragon-gate-square/square', // the big gate at the end of the road in
  'dragon-gate-square:heart': 'dragon-gate-square/square', // the open square before the temple
  'dragon-gate-square:first-scene': 'dragon-gate-square/rim-balcony@0', // the foot of the rim stairs: Old Yeung’s warning (look/city.ts STAIRS)
  'dragon-gate-square:yeung': 'dragon-gate-square/rim-balcony@0.06', // beside the stairs
  'dragon-gate-square:rail': 'dragon-gate-square/rim-balcony@0.1', // the rail over the rim: the line is hung here, and the last scene plays
  'dragon-gate-square:ling': 'dragon-gate-square/rim-balcony@0.12', // a few steps on from him
  'dragon-gate-square:far-rail': 'dragon-gate-square/rim-balcony@0.9', // the other end of the rim
  'dragon-gate-square:tea-stall': 'dragon-gate-square/rim-terrace', // Auntie Seven; also where friends meet
  'dragon-gate-square:tea-yard': 'dragon-gate-square/rim-terrace', // level open ground in front of her stall: the very first fight
  'dragon-gate-square:clock-yard': 'dragon-gate-square/court-1', // the broken clock, Ma’s door and her note
  'dragon-gate-square:upper-street': 'dragon-gate-square/rim-row@0.95', // a street of houses well above the square
  'dragon-gate-square:station': 'monorail/dragon-gate-square',
  'dragon-gate-square:cat-low': 'dragon-gate-square/arcade-court', // a low court off the square: the dropped kitten
  'dragon-gate-square:cat-high': 'dragon-gate-square/rim-balcony@0.5', // as high as a cat would go: the rest of them

  'through-tower-station:station': 'monorail/through-tower-station', // the door of the train hall; Conductor Pang
  'through-tower-station:platform': 'through-tower-station/platform', // inside the hall
  'through-tower-station:toll-yard': 'through-tower-station/tower-yard', // an open yard near the station: the first real fight, and the crowbar
  'through-tower-station:back-way': 'through-tower-station/customs-alley', // a tight side way
  'through-tower-station:freight': 'through-tower-station/freight-lane@0.45', // where goods come in, with something to stand on above
  'through-tower-station:under-tracks': 'through-tower-station/viaduct-lane', // below the line

  'west-market:station': 'monorail/west-market',
  'west-market:heart': 'west-market/night-market', // the night market, and Yee’s lantern stall
  'west-market:rent-street': 'west-market/lantern-lane@0.3', // on the way up from the heart: the rent collector
  'west-market:quiet-height': 'west-market/court-1', // a high quiet place with the whole market below: the lantern is hung here
  'west-market:smith': 'west-market/arcade-west@0.8', // the stall that hones a blade
  'west-market:old-works': 'west-market/engine-shed', // a big open hall or yard
  'west-market:scrapyard': 'west-market/car-breakers', // with something to stand on above
  'west-market:workshops': 'west-market/tinkers-row', // a street of them, with roofs to stand on
  'west-market:dumplings': 'west-market/hawkers-lane@0.5', // Ping’s stall
  'west-market:old-well': 'west-market/back-2@0.1', // well above the stall: Mr. Guo’s door

  'eighteen-steps:station': 'monorail/eighteen-steps',
  'eighteen-steps:stair-high': 'eighteen-steps/steps-up@0.22', // on the great stair, above its middle: Old Yeung counts here
  'eighteen-steps:stair-high-2': 'eighteen-steps/steps-up@0.25', // a few steps from him: Siu Ling
  'eighteen-steps:barber': 'eighteen-steps/steps-up@0.4', // out of sight beside the first landing down: the Visors come from here
  'eighteen-steps:stair-top': 'eighteen-steps/steps-up@0.72', // the head of the stair
  'eighteen-steps:heart': 'eighteen-steps/mid-landing', // the long landing in the middle of the great stair, a race down from the two of them
  'eighteen-steps:back-stair': 'eighteen-steps/back-steps@0.6', // the other way up
  'eighteen-steps:dye-works': 'eighteen-steps/dye-vats@0.4', // with roofs over it
  'eighteen-steps:road-out': 'eighteen-steps/south-road', // a road that leaves the District
  'eighteen-steps:cobbler': 'eighteen-steps/cobblers@0.5', // Fei’s bench
  'eighteen-steps:brother-up': 'eighteen-steps/steps-up@0.45', // Bo, as far up the great stair as Jun is down it
  'eighteen-steps:brother-down': 'eighteen-steps/steps-down@0.3', // Jun
  'eighteen-steps:bench': 'eighteen-steps/cobblers@0.75', // a bench for two

  'taiping-ward:heart': 'taiping-ward/noodle-court', // Mr. Ho’s noodle court, to be glided down to
  'taiping-ward:plank': 'taiping-ward/noodle-court', // out over the court, at the Water Gate: glided off
  'taiping-ward:chalk-first': 'taiping-ward/noodle-street@0.62', // the first chalk mark, a short walk from the heart
  'taiping-ward:chalk-last': 'taiping-ward/pipe-mouth@0.3', // where the chalk ends, on the way down to Dragon Vein
  'taiping-ward:cut-through': 'taiping-ward/through-alley@0.5', // a tight way through
  'taiping-ward:laundry': 'taiping-ward/laundry-lane@0.6', // washing lines, and something to stand on above
  'taiping-ward:drips': 'taiping-ward/dripping-row@0.45', // where the water comes down
  'taiping-ward:kitchen': 'taiping-ward/shared-kitchen@0.5', // the shared kitchen
  'taiping-ward:dentist': 'taiping-ward/back-5@0.1', // Dr. Fong’s chair, out in the air
  'taiping-ward:hall-lift': 'taiping-ward/noodle-street@0.9', // the foot of a lift, with a speaker over it

  'dragon-vein:way-in': 'dragon-vein/vein-foot', // the foot of the way down; Lineman Chow
  'dragon-vein:wheel-first': 'dragon-vein/trunk-street@0.16', // on the main street: the first red wheel
  'dragon-vein:main-street': 'dragon-vein/trunk-street@0.33', // the middle of it
  'dragon-vein:wheel-second': 'dragon-vein/trunk-street@0.7', // further down the main street: the second red wheel
  'dragon-vein:pipe-foot': 'dragon-vein/gas-main@0.1', // where the climb along the gas main begins
  'dragon-vein:steam': 'dragon-vein/gas-main@0.1', // the vent on the floor of the Well: its steam carries an umbrella up to the Market
  'dragon-vein:pipe-way': 'dragon-vein/gas-main@0.3', // a little way along it
  'dragon-vein:pipe-top': 'dragon-vein/gas-main@0.5', // up on the gas main: the Neon Hawk
  'dragon-vein:heart': 'dragon-vein/gauge-yard', // the gauge yard beside the fresh crack: Chief Engineer Ma
  'dragon-vein:ledge': 'dragon-vein/family-ledge@0.5', // a ledge people live on
  'dragon-vein:condensers': 'dragon-vein/condenser-row@0.5', // hot wet machines
  'dragon-vein:bath': 'dragon-vein/court-3', // a ledge of homes with a tub on it
  'dragon-vein:bath-wheel': 'dragon-vein/trunk-street@0.9', // the wheel on the split pipe, round the corner
} as const;

export type Where = keyof typeof PLACES | `${import('../ground/atlas').StreetId}:${string}`;
