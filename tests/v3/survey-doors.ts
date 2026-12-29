import type { StreetBlock } from '../../src/zone/rooms/street/block';
import type { BuiltRoom } from '../../src/zone/rooms/open/sites';
import type { Shapes } from '../../src/zone/city/shapes';
import type { Ground } from '../../src/zone/grounds';
import { CARDS } from '../../src/zone/city/district';

export const walkA = ['fire-roofs', 'ash-rooms', 'dish-run', 'lamp-cellars', 'coil-houses', 'tongue-court', 'spout-court', 'pressure-hall', 'wheel-sheds', 'switch-houses'];
export const fitters = ['ready-curtains', 'door-stock'];
export const village = ['coin-steps', 'gilders-yard', 'knot-houses', 'brass-bed', 'woven-steps', 'wicker-turn',
  'brace-ends', 'fine-wire', 'wind-comb', 'tea-knots', 'chime-hill', 'rope-lofts'];
export const railway = ['lost-luggage', 'whistle-court', 'turnout-houses', 'night-porters', 'signal-stair', 'loop-steps'];
export const lower = ['tile-post', 'ferry-lockers', 'river-clay', 'sampan-steps', 'ladle-steps',
  'mould-court', 'return-flue', 'crane-pans', 'peg-houses'];
const sites = import.meta.glob<{ street: StreetBlock }>('../../src/districts/*/site.ts');
const draws = import.meta.glob<{ houses: () => BuiltRoom[]; shapes: Shapes }>('../../src/districts/*/shapes.ts');
const zones = import.meta.glob<{ zone: Ground }>('../../src/districts/*/zone.ts');

export async function streets(names: readonly string[] = walkA) {
  return Promise.all(names.map(async name => {
    const base = '../../src/districts/' + name;
    const [{ street }, { houses, shapes }, { zone }] = await Promise.all([
      sites[base + '/site.ts'](), draws[base + '/shapes.ts'](), zones[base + '/zone.ts'](),
    ]);
    if (!CARDS.some(c => c.id === name && c.open && c.interiors)) throw new Error('Closed street room ' + name);
    return { ...street, houses: houses(), shapes, zone };
  }));
}
