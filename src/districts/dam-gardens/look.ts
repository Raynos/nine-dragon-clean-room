// What the dam gardens look like: out of their plan (../quarter.ts, ../quarter-look.ts), and beside it the hens, their coops, the tables with what lies on them, and the gardeners' tools.
import { openGames, type GamesName } from '../../look/catalogue/games';
import { openGarden, type GardenName } from '../../look/catalogue/garden';
import { openHangingVillage, type HangingVillageName } from '../../look/catalogue/hanging-village';
import { Green } from '../../look/green/green';
import type { Asked, Looks } from '../../zone/city/district';
import { lookOf } from '../quarter-look';
import { card } from './card';
import { Hens } from './hens';
import { COOPS, QUARTER, stool, TABLES } from './plan';
import { edge } from './shapes';
import { Y } from './where';
import { zone } from './zone';

const F = Y + .012, street = lookOf(card.id, QUARTER, edge, zone);
const TOOLS: readonly (readonly [GardenName, number, number, number])[] = [['watering-can', 100.6, -192.2, 40], ['pole-buckets', 96.6, -179.7, 90], ['clippings-basket', 105.9, -232.6, 20], ['watering-can', 111.9, -232.6, 200], ['tea-table', 110.9, -245.4, 80], ['drum-stool', 110.9, -244.5, 0], ['bird-stand', 100.2, -241.4, 200], ['peony-pot', 97.2, -247.3, 0], ['clippings-basket', 100.7, -207, 70]];
const YARD: readonly (readonly [HangingVillageName, number, number, number])[] = [...COOPS.map(([x, z, t]) => ['hen-coop', x, z, t] as const), ['hand-pump', 96.3, -182.1 + .6, -90], ['buckets', 96.9, -180.4, 20], ['firewood', 97, -217.4, 90], ['wheelbarrow', 105.9, -229.9 + .9, 90]];
export const load = async (asked: Pick<Asked, 'phone'> = { phone: false }): Promise<Looks> => {
  const [q, games, garden, yard] = await Promise.all([street(asked), openGames(), openGarden(), openHangingVillage()]), a = new Green(), b = new Green(), c = new Green(), hens = new Hens();
  TABLES.forEach(([x, z], t) => {
    const put = (name: GamesName, dx: number, y: number, dz: number, turn = 0): void => a.at([x + dx, F + y, z + dz], turn, () => games.put(a, name, { near: 2, dirt: .3 })); put('dice-table', 0, 0, 0, t * 9); if (t) { put('mahjong', 0, .765, 0, 12); put('coins-few', .4, .765, .1); } else { put('cards', .06, .765, .02, 20); put('cards', -.2, .765, .2, 80); put('coins-pile', .3, .765, -.24); put('coins-few', -.3, .765, -.2, 40); }
    for (let k = 0; k < 4; k++) { const [sx, sz, turn] = stool(t, k); a.at([sx, F, sz], turn, () => games.put(a, 'low-stool', { near: 2, dirt: .4 })); }
  });
  for (const [name, x, z, turn] of TOOLS) b.at([x, F, z], turn, () => garden.put(b, name, { dirt: .3 })); for (const [name, x, z, turn] of YARD) c.at([x, F, z], turn, () => yard.put(c, name));
  return { ...q, things: [...q.things ?? [], games.mesh(a), garden.mesh(b), yard.mesh(c), hens.mesh], draw: (dt, eye) => { q.draw?.(dt, eye); hens.draw(dt, eye); } };
};
