// What was left in the one night: tables laid, slippers side by side, a bicycle nobody could take. One bag each, so nearly everything is still here.
import type * as THREE from 'three/webgpu';
import { openBacks, type BackName } from '../../look/catalogue/backs';
import { openBlack, type BlackName } from '../../look/catalogue/black';
import { openHome, type HomeName } from '../../look/catalogue/home';
import { openLane } from '../../look/catalogue/lane';
import { layLuggage, type LaidPiece } from '../../look/catalogue/luggage';
import { openLeft, type LeftName } from '../../look/catalogue/left';
import { openNewTower, type NewTowerName } from '../../look/catalogue/new-tower';
import { openKitchenStreet, type KitchenStreetName } from '../../look/catalogue/kitchen-street';
import { openHomes, type HomesName } from '../../look/catalogue/red-door';
import { Green } from '../../look/green/green';
import { PANELS } from './gorge';
import { CLIMB, ROWS } from './climb';
import { POWER, type Lights } from './lamps';
import { NEST } from './nest';
import { ABOVE, CRATE, FRONTS, QUAY, SHELF, UPPER, before, city, opened, turnOf, type V3 } from './where';

/** an arch, x along and z out in its frame, the turn from it, and how high over the floor */
type Put<K> = readonly [name: K, n: number, x: number, z: number, turn: number, up?: number];
/** the tables that were laid: arch, x, z */
export const TABLES = [[10, 3.2, 2.7], [6, 3.4, 2.1], [9, 4.7, -2.3], [11, 4.6, -2.2]] as const;
/** a table's top */
export const HIGH = 0.82; const U = UPPER.up;
const /** by the number of a panel (gorge.ts) */ BACKS: readonly BackName[] = ['back-windows', 'back-brick', 'back-concrete', 'back-sheets'];
const HOMES: readonly Put<HomesName>[] = [
  ...TABLES.flatMap(([n, x, z], i): Put<HomesName>[] => [['square-table', n, x, z, i * 3 - 4], ['wood-stool', n, x - 0.95, z + 0.1, 80], ['wood-stool', n, x + 0.98, z - 0.05, 96], ...(i % 2 ? [] : [['wood-stool', n, x + 0.05, z - 0.86, 12] as const])]),
  // (the trader's table)
  ['square-table', 10, 4.6, -2, 0], /* (the counter on the deck: a stove and a pot of rice on a table from somebody's kitchen) */ ['square-table', 9, 5.2, 2.6, 2], ['stove', 9, 4.85, 2.72, 180, HIGH], ['wood-stool', 9, 4.05, 1.95, 30], ['wood-stool', 9, 6.35, 2.05, 70], ['house-chest', 7, 3.2, -2.9, 6], ['camp-bed', 8, 4.8, -2.9, 2], ['quilt', 8, 4.4, -2.9, 8, 0.43], ['cabinet', 10, 4.6, -3.5, 0], ['stove', 10, 4.4, -3.5, 0, 1.07], ['radio', 12, 3.4, -3.2, 20], ['newspapers', 9, 2.7, -3.2, 30], ['bird-cages', 11, 2.9, -3.3, 30], ['rice-cooker', 6, 5.4, -3.3, 10], ['wood-stool', 5, 3.2, -2.8, 40],
  // (whoever lives two streets higher: nest.ts)
  ['camp-bed', 10, 4.35, -3.25, 0, NEST], ['quilt', 10, 4, -3.25, 6, NEST + 0.43], ['wood-stool', 10, 5, -2.2, 30, NEST], ['newspapers', 10, 3.4, -2.3, 70, NEST],
  // (and above, what they carried out of the rooms and then didn't want)
  ['wardrobe', 9, 5.1, -3.5, 4, U], ['sofa', 9, 3.4, -2.9, 168, U], ['cabinet', 11, 5.6, -3.4, -8, U], ['cabinet', 12, 6.45, -1.1, -90, U], ['bunk-bed', 7, 5.2, -3.1, 3, U], ['wood-stool', 12, 4.1, -2.2, 20, U], /* (and on the quay: a table where they rest halfway) */ ['square-table', 2, 4.3, -3.2, 3, QUAY], ['wood-stool', 2, 3.3, -3.05, 80, QUAY], ['wood-stool', 2, 5.35, -3.2, 100, QUAY], ['square-table', 6, 5.3, -3, 12, U], ['fan', 11, 4.4, -3.3, 30, U], ['newspapers', 10, 3.4, -2.8, 50, U],
];
const HOME: readonly Put<HomeName>[] = [['bird-cage', 10, 5.05, -1.1, 15, NEST], ['kettle', 10, 5, -2.2, 50, NEST + 0.45], ['teacups', 9, 5.25, 2.35, 15, HIGH], ['kettle', 2, 4.05, -3.35, 60, QUAY + HIGH], ['teacups', 2, 4.2, -2.95, 10, QUAY + HIGH], ['cane-chair', 0, 4.6, -3.1, 20, QUAY], ...TABLES.flatMap(([n, x, z], i): Put<HomeName>[] => [['kettle', n, x + 0.28, z + 0.22, 40 + i * 30, HIGH], ['teacups', n, x - 0.3, z + 0.28, i * 50, HIGH]]), ['alarm-clock', 8, 3.4, -3.1, 20, 0], ['bird-cage', 7, 5.2, -3.2, 0], ['cane-chair', 7, 4.4, 1.7, 170], ['cane-chair', 10, 0.2, 3.4, 200],
  // (on the landings, going up: somebody's chair with a view and his tea; the birds that were too many to carry; an alarm clock; and at the top a drum)
  ['cane-chair', 8, -0.72, 3.05, 0, ROWS[0]], ['teacups', 8, -0.8, 3.6, 40, ROWS[0]], ['kettle', 8, -0.8, 3.85, 100, ROWS[0]], ['bird-cage', 8, -0.76, 3.1, 10, ROWS[1]], ['bird-cage', 8, -0.78, 3.6, 60, ROWS[1]], ['alarm-clock', 8, -0.8, 3.2, 0, ROWS[2]], ['festival-drum', 8, -0.7, 3.1, 0, ROWS[3]]];
/** slippers before every third door, side by side */
const SLIPPERS = FRONTS.flatMap((f) => f.doors.filter((d) => d.n % 3 === 1 && !opened(d.n)).map((d) => ({ at: before(f, d.x + d.side * 0.28, 0.42), turn: f.turn + 180 })));
const TOWER: readonly Put<NewTowerName>[] = [['umbrella-stand', 9, 2.55, -1.35, 0], ['umbrella-stand', 12, 2.55, -1.35, 0], ['stacked-doors', 12, 5.4, -3.4, 0, U], ['stacked-doors', 7, 3, -3.4, 0, U], ['stacked-doors', 11, 3.1, -3.4, 0, U]];
/** what was packed and then stood in the way: one bag each, they said */
const BAGS: readonly (readonly [LaidPiece['name'], number, number, number, number])[] = [['bundle', 9, 1.6, -0.35, 20], ['suitcase', 9, 5.9, -3.3, 80], ['bundle', 8, 2.7, -1.4, 140], ['cane-case', 8, 6.3, -3.2, 100], ['sack', 11, 1.5, -0.35, 0], ['parcels', 6, 1.5, -0.4, 60], ['valise', 7, 2.9, -1.3, 20], ['kitbag', 12, 5.6, -3.2, 40]];

/** What fell in that night, and what thieves have pulled out since. The bowls and the laundry lie where the trader's lamp and every passing one finds them */
const BLACK: readonly Put<BlackName>[] = [['lamp-oil', 11, 6.2, -3.1, 20], ['left-cart', 7, 6.1, -2.7, 95], ['pipe-heap', 6, 3.85, -2.8, 6], ['cold-altar', 11, 4, -3.65, 0], ['slack-mattress', 13, 1.62, -2.9, -90], ['pipe-heap', 12, 3.4, -3.3, -4, U], ['pipe-heap', 8, 4.7, -3.2, 5, U], ['left-cart', 3, 3.6, -3.1, 95, QUAY], ['lamp-oil', 3, 5.5, -2.9, 30, QUAY], ['pipe-heap', 1, 4.7, -3.4, 4, QUAY], ['cold-altar', 0, 6.2, -3.75, 0, QUAY], ['laundry-spill', 9, 1.5, -0.3, 60, U], ['left-cart', 10, 6.4, -3, 95, U]];
/** and by the door on the left of the trader's yard: somebody left in a hurry */
const LEFT: readonly Put<LeftName>[] = [['left-basket', 10, 2.8, -1.75, 35], ['left-bowls', 10, 3.3, -0.75, 20], ['left-slippers', 10, 3, -3.45, 30]];
/** the cook's soup and his steamers */
const COOKS: readonly Put<KitchenStreetName>[] = [['stock-pot', 9, 5.35, 2.78, 170, HIGH], ['steamers', 9, 5.62, SHELF.z, 180, SHELF.high]];
/** on walls, by the wall's number in FRONTS: along it, out of it, up */
const HUNG: readonly (readonly [BlackName, front: number, x: number, out: number, up: number])[] = [['torn-wall', 6, 0, 0.02, 2.35], ['dead-meters', 14, 0, 0.02, 2.5], ['paper-windmill', 24, -0.6, 0.1, 1.2]];
/** the lanterns that stand somewhere, from number 1 on: arch, x, z, height. `THEIRS`: those the thieves work by, which their lamp breaker puts out if he is there */
export const DOWN: readonly (readonly [n: number, x: number, z: number, up: number])[] = [[6, 3.3, 2, HIGH], [6, 5.2, -2.9, 0], [10, 5.05, -1.85, HIGH], [10, 3.1, 2.6, HIGH], [9, 4.6, -2.45, HIGH], [11, 4.5, -2.1, HIGH], [8, 3.1, -3, 0], [12, 3.2, -1.2, 0], [9, 5.72, 2.55, HIGH], [9, 4.72, SHELF.z, SHELF.high], /* (in the street above: where the stair comes out, in the empty middle, and the one the breakers work by) */ ...(ABOVE ? [[8, 1.7, -0.62, U], [10, 2.7, -3.1, U], [12, 3.2, -2.5, U], /* (and one behind them, high up on a cabinet: against it one sees what a hand holds, and when it lifts) */ [12, 6.45, -1.1, U + 1.07]] as const : []), /* (and one on every landing of the way up, and on the last turn under the lid) */ ...(CLIMB ? [...ROWS.map((up) => [8, -0.53, 4.2, up] as const), [8, 3.71, 11.03, 41.7] as const] : []),
  /* (in the nest: from the deck one sees that somebody is up there) */ [10, 5.05, -0.45, NEST],
  /* (down to the quay and along it, one in sight of the next: whoever carries things to the station's hall keeps them burning) */ [4, 1.72, -0.72, 0], [4, 1.35, 2.2, QUAY], [3, 0, -0.82, QUAY], [2, 4.55, -3.05, QUAY + HIGH], [2, 0, -0.82, QUAY], [1, 0, -0.82, QUAY], [0, 0, -0.82, QUAY], [...CRATE, 0.4]], THEIRS = [1, 2] as const, /** a miner's gas lamp on a box beside the trader: the one cold light of the street */ COLD = DOWN.length;
/** What each throws, of a lantern's full light, and how far (m): a small ring of fire on a table, and the dark round it stays. Theirs have to show three men */
const RING = [0.45, 5.5] as const, WORK = [0.8, 9] as const, GAS = [0.11, 2.8] as const, BLUE: V3 = [0.12, 0.72, 1];

export async function left(lights: Lights): Promise<THREE.Object3D[]> {
  const [homes, home, tower, lane, bags] = await Promise.all([openHomes(), openHome(), openNewTower(), openLane(), layLuggage(BAGS.map(([name, n, x, z, turn]) => ({ name, at: city(n, x, z, 0.012), turn: turnOf(n) + turn })))]), sets = [new Green(), new Green(), new Green(), new Green()] as const, [a, b, c, d] = sets;
  const put = <K extends string>(g: Green, props: { put(g: Green, name: K): number }, all: readonly Put<K>[]): void => { for (const [name, n, x, z, turn, up = 0] of all) if ((ABOVE || up < U) && (CLIMB || up < ROWS[0])) g.at(city(n, x, z, up + 0.012), turnOf(n) + turn, () => { props.put(g, name); }); };
  put(a, homes, HOMES); put(b, home, HOME); put(c, tower, TOWER); for (const q of SLIPPERS) c.at([q.at[0], q.at[1] + 0.012, q.at[2]] as V3, q.turn, () => { tower.put(c, 'slippers'); }); put(d, lane, [['bicycle', 8, 5.6, -1.6, 80], /* (at the pillar's other end: beside the stop they stood before the lens) */ ['letter-boxes', 9, -1.45, -0.78, 0, 1.25], ['letter-boxes', 6, 1.45, -0.78, 0, 1.25], ['letter-boxes', 11, 1.45, -0.78, 0, 1.25]]);
  // (who sits has put a lamp down: on the tables, by the bed, at a door. The first four of them are the trader's and theirs who strip the pipes)
  const at = (i: number, n: number, x: number, z: number, up = 0): void => { const [px, py, pz] = city(n, x, z, up + 0.012); lights.lanterns[i]!.stands(px, py, pz); };
  DOWN.forEach(([n, x, z, up], i) => {
    const k = i + 1, l = lights.lanterns[k]!, [much, reach] = k === COLD ? GAS : (THEIRS as readonly number[]).includes(k) || (n === 12 && up >= U) || up === NEST || up < 0 || n === 4 ? WORK : RING; at(k, n, x, z, up); l.cold = k === COLD;
    lights.lamps[k] = { ...lights.lamps[k]!, at: [l.at.x, l.at.y, l.at.z], power: POWER * much, reach, ...(l.cold ? { colour: BLUE } : {}) };
  });
  const backs = await openBacks(), e = new Green(); for (const { at: foot, turn, what } of PANELS) e.at(foot, turn, () => { backs.put(e, BACKS[what]); });
  const black = await openBlack(), k = new Green(); put(k, black, BLACK); for (const [name, n, x, out, y] of HUNG) { const f = FRONTS[n]!; k.at(before(f, x, out, y), f.turn, () => { black.put(k, name, { dirt: 0.7 }); }); }
  const hurry = await openLeft(), h = new Green(); put(h, hurry, LEFT); { const f = FRONTS[20]!; h.at(before(f, 1.4, 0.02, 1.15), f.turn, () => { hurry.put(h, 'left-papers'); }); }
  const kitchen = await openKitchenStreet(), m = new Green(); put(m, kitchen, COOKS);
  return [kitchen.mesh(m), hurry.mesh(h), homes.mesh(a), home.mesh(b), tower.mesh(c), lane.mesh(d), backs.mesh(e), black.mesh(k), bags.mesh];
}
