// Behind the hoist. Each street front supplies the dimensions, opening and
// roof. Its work side, stove and occupied counter differ from its neighbours.
import type { V3 } from '../../look/parts/shape';
import { dice } from '../../look/stand/street';
import { longOf, turnOf, type Front } from '../../look/street/plan';
import { bar, bunches, pastry, range, roasts, stocked, strips, towers } from '../../zone/rooms/open/goods';
import { insideOf } from '../../zone/rooms/open/inside';
import { Floor, FRONT, HIGH, WALL, finished, type Made, type RoomLine } from '../../zone/rooms/open/room';
import { assembleRooms, type RoomRecord, type RoomSite } from '../../zone/rooms/open/sites';
import { YARD_HOUSES } from './plan';

type Meal = 'cakes' | 'roast' | 'teahouse';
function kitchen(site: RoomSite, kind: Meal, seed: number): Made {
  const { hole, id, deep, high, wide } = site;
  const line: RoomLine = { id, kind, seed, hole, wide, deep, high, outside: { sign: 3.32, cloth: 3.06 } };
  const f = new Floor(wide, deep, high, hole.wide, 0, dice(seed), seed);
  const rice = kind === 'roast', tea = kind === 'teahouse', side = rice ? 1 : -1;
  const x = side * 2.27, bench = -side * 2.27;
  // A clear metre and a half down the middle, including a way to the stool
  // nearest the aisle. Nobody stands between the caller and the keeper.
  f.way(-.78, f.B + .55, .78, f.F);
  f.stand(tea ? 'keeps' : 'cooks', x, -1.77, -side * 24);
  f.use('order', 'eat', side * .93, -1.13, side * 90, tea ? 'Order tea' : rice ? 'Order porridge' : 'Order buns');
  if (rice) {
    f.at('back', range(2.6), x - f.L);
    f.on(roasts(1.35), x + .51, -2.58, 1.98);
    f.put(bar(2.22, 0), x, -1.03);
    f.on('bowls and chopsticks', x - .58, -1, 1.02);
    f.on('wok and ladle', x + .34, -1, 1.02);
    f.at('back', towers(1.18, 1.46), -f.L + .09);
    f.on(bunches(1.7, 'ladles'), x, -1.6, 2.12);
    f.steam(x + .34, 1.17, -1, .33, 1.18);
  } else if (tea) {
    f.at('back', stocked(2.45, 'jars'), x - f.L);
    f.put(bar(2.04, 1), x, -1);
    f.on('teapot and cups', x + .43, -1, 1.02);
    f.on('brass tea urn', x - .49, -1, 1.02);
    f.steam(x + .43, 1.18, -1, .16, .6, .28);
    f.at('back', 'hanging scroll', -f.L, 1.14);
  } else {
    f.at('back', stocked(2.4, 'cakes'), x - f.L);
    f.put(pastry(2.18), x, -.95);
    f.on('steamers', x + .62, -1.01, 1.05);
    f.steam(x + .62, 1.4, -1, .24);
    f.at('back', strips(1.4, ['day-teahouse', 'soup']), -f.L, 1.42);
  }
  // Eat looking out over the loads. The aisle seat is the player's.
  f.put(bar(2.65, tea ? 1 : 0), bench, -1.11, 180);
  for (let i = 0; i < 4; i++) {
    const sx = bench + side * (i - 1.5) * .63;
    if (f.put(tea ? 'wooden stool' : 'round steel stool', sx, -1.82)) f.stand('sits', sx, -1.82, 0, .45);
    if (i % 2 === 0) f.on(tea ? 'teapot and cups' : 'bowls and chopsticks', sx, -1.1, 1.02, 180);
  }
  f.at('back', tea ? 'hanging scroll' : 'round clock', bench - f.L, 1.24);
  f.lamp(tea ? 'lantern' : 'shade', x, 2.36, -1.02, tea ? [1, .52, .34] : [1, .74, .48], 39);
  f.lamp(rice ? 'tube' : 'bulb', bench, 2.3, -1.34, rice ? [.74, .91, 1] : [1, .74, .51], 26);
  return finished(line, {
    taste: tea ? 'old' : 'trade', finish: seed, cloth: tea ? [.06, .23, .16] : rice ? [.48, .12, .05] : [.04, .14, .31],
    front: tea ? 'leaves' : 'open', pieces: f.pieces, stands: f.stands, uses: f.uses, lamps: f.lamps, steams: f.steams,
  });
}

const house = (front: Front, kind: Meal, seed: number): RoomRecord => {
  const door = front.doors[0]!, turn = turnOf(front), a = turn * Math.PI / 180;
  const foot: V3 = [front.left[0] + door.at * Math.cos(a), door.y, front.left[1] - door.at * Math.sin(a)];
  return {
    id: door.to!, owner: 'west-market', area: 'west-market', purpose: 'trade', foot, turn,
    hole: { wide: door.wide, high: door.high }, wide: longOf(front) - 2 * WALL, deep: front.deep - FRONT - WALL, high: HIGH,
    make: site => kitchen(site, kind, seed),
    play: made => ({
      ...insideOf(made, foot, turn),
      name: kind === 'cakes' ? 'Buns by the hoist' : kind === 'roast' ? 'The porters’ rice stove' : 'The herbal tea bench',
    }),
  };
};
export const KITCHENS = assembleRooms('west-market', [
  house(YARD_HOUSES[0], 'cakes', 37), house(YARD_HOUSES[1], 'roast', 54), house(YARD_HOUSES[2], 'teahouse', 89),
]);
export const POTS = KITCHENS.flatMap(({ made, foot, turn }) => {
  const a = turn * Math.PI / 180, c = Math.cos(a), s = Math.sin(a);
  return made.steams.map(({ at: [x, y, z], ...steam }) => ({ ...steam, at: [foot[0] + c * x + s * z, foot[1] + y, foot[2] - s * x + c * z] as V3 }));
});
