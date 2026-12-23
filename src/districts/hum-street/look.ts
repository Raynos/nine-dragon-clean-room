// Hum Street as the city calls it when he comes near (src/zone/city/district.ts): its first street, dressed.
import * as THREE from 'three/webgpu';
import { openHumStreet, type HumStreetName } from '../../look/catalogue/hum-street';
import { openRoofs, type RoofName } from '../../look/catalogue/roofs';
import { openWorkshop, type WorkshopName } from '../../look/catalogue/workshop';
import { Green } from '../../look/green/green';
import { Block } from '../../look/kit/block';
import { Shape, type V3 } from '../../look/parts/shape';
import type { Asked, Looks } from '../../zone/city/district';
import { SIGNS, STOPS, street } from './dressing';
import { running } from './moving';
import { printed } from './prints';
import { SET } from './ends';
import { BAYS, EDGE, FLOOR, FROM, FRONT, HALVES, IN, LINK, TURN, boxAt } from './where';
import { zone } from './zone';

const ORIGIN: V3 = [FRONT, FLOOR, FROM], RAD = Math.PI / 180;
/** from the street's own frame to the city */
export const INTO_CITY = new THREE.Matrix4().compose(new THREE.Vector3(...ORIGIN), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), TURN * RAD), new THREE.Vector3(1, 1, 1));
/** the electricians' own gear out of the art catalogue: which, where, how it is turned */
const GEAR: readonly (readonly [RoofName, V3, number])[] = [['repair-cart', [13.9, 0, 3.05], 172], ['cable-drum', [24.1, 0, 2.85], 90], ['cable-drum', [29.4, 0, 2.6], 60], ['relay-cabinet', [39.9, 0, 3.12], 180], ['spanners', [33.4, .85, 3.2], 160], ['signal', [2.9, 0, 3.3], 180]];
/** and what they work with, in the workshops themselves. `paint`: another of its colours */
const TOOLS: readonly (readonly [WorkshopName, V3, number, string?])[] = [
  ['workbench', [4.1, 0, -2.86], 0], ['receiver', [3.25, .96, -2.9], 12], ['task-lamp', [4.95, .96, -2.95], -15], ['magnifier', [3.9, .96, -2.72], -20], ['parts-tray', [4.25, .96, -2.7], 10], ['wire-spool', [4.55, .96, -2.66], 40], ['repair-stool', [3.7, 0, -2.05], 15], ['pegboard', [6.21, 1.35, -2.3], -90], ['vise', [5.05, .95, -.18], 10], ['parts-tray', [3.65, .95, -.14], -12],
  ['bench-fan', [8.3, .95, -.3], -12], ['wrench-rack', [9.05, .95, -.2], 8], ['pegboard', [6.39, 1.5, -2.4], 90], ['magnifier', [14.4, .91, -.4], 0], ['wire-spool', [24.35, .91, -.2], 10],
  ['workbench', [20.75, 0, -2.86], 0], ['task-lamp', [21.7, .96, -2.95], -10, 'red'], ['fuse-drawers', [20.2, .96, -2.8], 4], ['fuse-drawers', [20.42, .96, -2.8], -3], ['receiver', [19.75, .96, -2.9], 10], ['repair-stool', [20.9, 0, -2.1], -30], ['parts-cabinet', [23.01, 1.4, -1.5], -90], ['apron', [18.89, 1.05, -1.3], 90, 'brown'],
  ['vise', [33, .62, -.3], 0], ['chisel-rack', [31.6, .62, -.8], 0], ['pegboard', [34.91, 1.5, -.95], -90], ['wall-ladder', [34.91, 0, -2], -90], ['repair-stool', [31.5, 0, -1.6], 40], ['wrench-rack', [36.95, .85, -.2], -10],
  ['receiver', [40.35, .84, -1.05], 20], ['repair-stool', [41.1, 0, -1.75], 180], ['apron', [39.09, 1.05, -1.2], 90], ['parts-cabinet', [43.21, 1.4, -1.5], -90], ['magnifier', [41.35, .84, -.85], 10], ['boots', [44.98, 0, .3], 8], ['boots', [43.68, 0, .32], -14, 'black'],
];
/** What the cable men put up. (of the fan and the extractor there is one each: they have thousands of triangles) */
const POWER: readonly (readonly [HumStreetName, V3, number])[] = [
  ...BAYS.flatMap((q, i): [HumStreetName, V3, number][] => i % 2 ? [] : [['wall-socket', [q.from, .95, .122], 0]]),
  ['switch-cabinet', [14.98, 0, 3.32], 180], ['switch-cabinet', [38.4, 0, 3.32], 180], ['utility-cabinet', [31.7, 0, 3.34], 180], ['speaker', [5.75, 0, -1.6], -60], ['speaker', [5.77, .54, -1.6], -48], ['speaker', [38.62, 0, -1.2], -60], ['speaker', [38.6, .54, -1.2], -72],
  ['transformer', [21.6, 0, 3.25], 180], ['transformer', [42.6, 0, 3.25], 180], ['cable-coil', [33.9, 0, -1.3], 30], ['junction-boxes', [10.32, .95, -1.2], -90], ['desk-fan', [18.35, .95, -.3], -20], ['extractor', [18.72, 2.3, -1.8], -90],
];
/** what they take of the way */
const TAKES: typeof STOPS = [[14.55, 15.41, 2.12, 3.08, 3.56], [37.98, 38.82, 2.12, 3.08, 3.56], [31.26, 32.14, 1.05, 3.1, 3.58], [13.3, 14.5, .68, 2.75, 3.5], [23.8, 24.4, .56, 2.4, 3.3], [29, 29.8, .56, 2.2, 3], [39.2, 40.6, 1.33, 2.65, 3.6], [2.65, 3.15, 2.4, 3.05, 3.55]];

export async function load(_: Asked): Promise<Looks> {
  const b = new Block({ ground: 0 }), wet = new Shape(); wet.at(ORIGIN, TURN, () => b.at(ORIGIN, TURN, () => street(b, wet)));
  const things: THREE.Object3D[] = [], ends: (() => void)[] = []; let draw: ((dt: number) => void) | undefined;
  if (typeof document !== 'undefined') {
    const [roofs, shop, power, signs] = await Promise.all([openRoofs(), openWorkshop(), openHumStreet(), printed(SIGNS.flatMap(({ name, at, turn, both }) => (both ? [0, 180] : [0]).map((more) => ({ name, at: INTO_CITY.clone().multiply(new THREE.Matrix4().compose(new THREE.Vector3(...at), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), (turn + more) * RAD), new THREE.Vector3(1, 1, 1))).multiply(new THREE.Matrix4().makeTranslation(0, 0, both ? .012 : 0)) }))))]), g = new Green(), t = new Green(), w = new Green();
    for (const [name, at, turn] of GEAR) g.at(ORIGIN, TURN, () => g.at(at, turn, () => roofs.put(g, name, { dirt: .6 }))); 
    for (const [name, at, turn, paint] of TOOLS) t.at(ORIGIN, TURN, () => t.at(at, turn, () => shop.put(t, name, { dirt: .55, paint }))); 
    for (const [name, at, turn] of POWER) w.at(ORIGIN, TURN, () => w.at(at, turn, () => power.put(w, name, { dirt: .55 }))); for (const [name, at, turn, lean = 0] of SET) w.at(ORIGIN, TURN, () => w.at(at, turn, () => power.put(w, name, { dirt: .45 }), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), lean * RAD))); for (const m of [roofs.mesh(g), shop.mesh(t), power.mesh(w)]) { /* (small things: the walls and the rib throw the street's shadow) */ m.castShadow = false; things.push(m); } things.push(signs.mesh); ends.push(signs.end);
    const fans = running(INTO_CITY); things.push(fans.mesh); ends.push(fans.end); draw = fans.draw;
  }
  const solids = [
    // for the light: decks, the rib above, the back of the workshops, the walls between them and the homes on top
    ...HALVES.flatMap((h) => [boxAt(h.from, h.to, -.6, 0, -4.2, EDGE), boxAt(h.from, h.to, h.over, h.over + .6, -4.2, 3.3), boxAt(h.from, h.to, 0, h.over, -4.2, -3.3), boxAt(h.from, h.to, 3.25, h.over, -3.3, -.1)]), ...BAYS.map((q) => boxAt(q.from - .05, q.from + .05, 0, 3.25, -3.3, -.05)),
  ];
  const feet = [...STOPS, ...TAKES].map(([x0, x1, high, z0, z1]) => ({ tone: 'wall' as const, ...boxAt(x0, x1, 0, high, z0, z1) }));
  /** The lens stays out of the bay behind the gap, between two workshops: from in there their walls stand between it and him */
  const lens = [boxAt(LINK.from, LINK.to, 0, 7, -4.2, .05)];
  return { look: { shapes: { 'hum-street': b.walls }, green: b.leaves, cloth: b.washing, awnings: b.awnings, goods: b.goods, wet, lens }, things, lamps: b.walls.lamps, solids, ground: { solids: [...feet, /* the two gratings carry him: there is nothing of the city under them */ ...[LINK, IN].map((g) => ({ tone: 'wall' as const, ...boxAt(g.from - .1, g.to + .1, -.3, 0, g.near, g.far) }))] }, zone, draw, end: () => { for (const f of ends) f(); } };
}
