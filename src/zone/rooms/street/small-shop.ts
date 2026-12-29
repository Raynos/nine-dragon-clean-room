// A centred sill leaves room for a 1.2 m aisle beside the workbench.
// The customer at the counter stands in a recess of their own. None of
// the baskets and machinery are placed in front of the door.
import { dice } from '../../../look/stand/street';
import type { Look } from '../../../look/things/thing';
import { bins, bunches, chopping, coils, cutting, glass, gowns, ice, pastry, remedies, roasts, rolls, sets, stocked, tanks, workbench } from '../open/goods';
import { finished, Floor, type Made } from '../open/room';
import type { StreetSite } from './plan';
import type { Life } from './rooms';

type Bench = () => [counter: Look, back: Look, hooks: Look, word: string];
const benches: Partial<Record<Life['trade'], Bench>> = {
  cakes: () => [pastry(1.89), stocked(2.92, 'cakes', 1.88), bunches(.98, 'ladles'), 'Eat a cake'],
  roast: () => [chopping(1.89), stocked(2.92, 'jars', 2.06), roasts(1.04), 'Eat a plate'],
  tailor: () => [cutting(1.89), rolls(2.92, 2.13), gowns(1.08, .61), 'Choose a lining'],
  repair: () => [workbench(1.89), sets(2.92, 2.14), coils(.96), 'Ask about a repair'],
  fish: () => [ice(1.89), tanks(2.92), coils(.86), 'Ask about the catch'],
  hardware: () => [bins(1.89), stocked(2.92, 'tins', 2.13), coils(1.12), 'Find a fitting'],
  herbs: () => [remedies(1.89), stocked(2.92, 'jars', 2.13), coils(.84), 'Describe the smell'],
};
export function smallShop(q: StreetSite, life: Life, seed: number): (() => Made) | null {
  const { wide, deep, high, id, hole } = q, { trade: kind, warm, cloth } = life;
  const supply = benches[kind];
  const serving = kind === 'cakes' || kind === 'roast';
  // A cliff counter opens straight off the ledge. As with the narrow
  // cut shops, set the hot board deep enough to enter with a tray.
  const ledge = q.owner === 'hanging-village' && q.construction === 'rim';
  if (serving && q.construction !== 'cut' && q.construction !== 'court' && !ledge) return null;
  if (q.purpose !== 'trade' || wide !== 3.2 || deep !== 3.1) return null;
  if (kind === 'barber') return () => {
    // The long footrest of the first chair used to snag a straight run
    // from the street. Keep a single station back by the basin and leave
    // the barber enough space to work between it and the front wall.
    const f = new Floor(wide, deep, high, hole.wide, 0, dice(seed * 97), seed), side = seed % 2 ? -1 : 1;
    f.way(-.45, -2.6, .45, -.3);
    const x = side * 1.02;
    if (!f.put('barber’s chair', x, -1.89, 180)) throw new Error('Chair crosses the aisle ' + id);
    f.at('back', glass(1.02), wide / 2 + x, 1.12);
    f.at(side < 0 ? 'right' : 'left', 'tear-off calendar', deep / 2, 1.5);
    f.at('back', 'round clock', 1.9, 1.91);
    f.at('back', 'basin on the wall', wide / 2 - x);
    f.stand('keeps', x, -.733, -side * 157);
    f.stand('sits', x, -1.89, 180, .55);
    f.stand('leans', -side * 1.232, -1.4, side * 90);
    f.use('cut', 'listen', 0, -1.35, side * 90, 'Speak to the barber');
    f.lamp('tube', side * .48, high - .27, -1.69, warm, 28, { reach: 4.9 });
    return finished({ id, wide, deep, high, hole, seed, kind }, {
      ...f, cloth, taste: 'neat', finish: seed % 23,
    });
  };
  if (!supply) return null;
  return () => {
    const [stand, wall, goods, word] = supply(), k = seed % 2 ? 1 : -1;
    const f = new Floor(wide, deep, high, hole.wide, 0, dice(seed * 97), seed);
    f.way(-.57, -1.24, .57, -.3);
    f.way(-k * .57, -2.8, -k * 1.41, -.34);
    if (!f.put(stand, k * .59, -1.746) || !f.at('back', wall, wide * .5))
      throw new Error('Missing counter or stock in ' + id);
    f.at(k > 0 ? 'right' : 'left', goods, deep * .49, 1.68);
    f.at(k > 0 ? 'left' : 'right', 'tear-off calendar', deep * .47, 1.49);
    f.stand('keeps', k * .61, -2.53, -k * 9);
    f.stand('buys', k * 1.128, -.84, k * 202);
    f.stand('leans', -k * 1.292, -1.74, k * 88);
    if (serving) f.use('eat', 'eat', 0, -.888, 0, word);
    else f.use('work', 'listen', 0, -.888, 0, word);
    f.lamp(seed % 2 ? 'tube' : 'shade', k * .36, high - .29, -1.4, warm, 33, { reach: 4.4 });
    f.lamp('none', 0, 1.64, -.44, warm, 6, { reach: 2.8 });
    return finished({ id, wide, deep, high, hole, seed, kind }, {
      ...f, cloth, taste: seed % 3 ? 'trade' : 'old', finish: seed % 23,
    });
  };
}
