import { Fight } from '../../src/combat/fight';
import { Physics } from '../../src/core/physics';
import { Place } from '../../src/core/place';
import { GridNav } from '../../src/foes/nav';
import { Carrier } from '../../src/kit/carry';
import type { StreetSite } from '../../src/zone/rooms/street/plan';
import { streetRooms } from '../../src/zone/rooms/street/rooms';
import type { WorkPoint } from '../../src/zone/rooms/street/work';
import { Ring } from '../combat/ring';

// A survey without a district card cannot stream into the open city.
const sites = import.meta.glob<{ work?: WorkPoint[]; rooms?: StreetSite[] }>('../../src/districts/*/site.ts');
const cards = import.meta.glob('../../src/districts/*/card.ts');
export const rows = await Promise.all(Object.entries(sites).map(async ([path, read]) => {
  const { work = [], rooms = [] } = cards[path.replace('/site.ts', '/card.ts')] ? await read() : {};
  return { district: path.split('/').at(-2)!, work, rooms };
}));
export const floors = rows.flatMap(({ district, work, rooms }) =>
  work.filter(q => q.purpose === 'fight').map(q => ({ district, q, site: rooms.find(s => s.id === q.id)! })));

export async function mat({ site, q }: typeof floors[number], level = 1, loaded = () => true) {
  const { solids } = streetRooms(site.area, [site], () => ({
    trade: 'grocer', trim: [1, 1, 1], cloth: [.5, .5, .5], warm: [1, .8, .6],
  }))[0];
  const { x, y, z } = q.at;
  const place = new Place(await Physics.create(), { solids, anchors: [], labels: [], updrafts: [], spawn: q.at });
  const nav = new GridNav(place.phys, { min: { x: x - 4, y: y - 1, z: z - 4 }, max: { x: x + 4, y: y + 3, z: z + 4 } });
  const hero = new Carrier(place, q.at);
  const ring = new Ring(new Fight({ level, seed: 34, place, hero, nav, ready: loaded }));
  ring.run(.12);
  return ring;
}
