// A centred sill leaves room for a 1.2 m aisle beside the workbench.
// The customer at the counter stands in a recess of their own. None of
// the baskets and machinery are placed in front of the door.
import { dice } from '../../../look/stand/street';
import type { Look } from '../../../look/things/thing';
import { bins, coils, cutting, gowns, ice, remedies, rolls, sets, stocked, tanks, workbench } from '../open/goods';
import { finished, Floor, type Made } from '../open/room';
import type { StreetSite } from './plan';
import type { Life } from './rooms';

type Bench = () => [counter: Look, back: Look, hooks: Look, word: string];
const benches: Partial<Record<Life['trade'], Bench>> = {
  tailor: () => [cutting(1.89), rolls(2.92, 2.13), gowns(1.08, .61), 'Choose a lining'],
  repair: () => [workbench(1.89), sets(2.92, 2.14), coils(.96), 'Ask about a repair'],
  fish: () => [ice(1.89), tanks(2.92), coils(.86), 'Ask about the catch'],
  hardware: () => [bins(1.89), stocked(2.92, 'tins', 2.13), coils(1.12), 'Find a fitting'],
  herbs: () => [remedies(1.89), stocked(2.92, 'jars', 2.13), coils(.84), 'Describe the smell'],
};
export function smallShop(q: StreetSite, life: Life, seed: number): (() => Made) | null {
  const { wide, deep, high, id, hole } = q, { trade: kind, warm, cloth } = life;
  const supply = benches[kind];
  if (!supply || q.purpose !== 'trade' || wide !== 3.2 || deep !== 3.1) return null;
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
    f.use('work', 'listen', 0, -.888, 0, word);
    f.lamp(seed % 2 ? 'tube' : 'shade', k * .36, high - .29, -1.4, warm, 33, { reach: 4.4 });
    f.lamp('none', 0, 1.64, -.44, warm, 6, { reach: 2.8 });
    return finished({ id, wide, deep, high, hole, seed, kind }, {
      ...f, cloth, taste: seed % 3 ? 'trade' : 'old', finish: seed % 23,
    });
  };
}
