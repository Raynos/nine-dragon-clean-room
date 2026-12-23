// The Well as the city calls it when he comes near (src/zone/city/district.ts): the street, what is round and across it, art, and what moves.
import * as THREE from 'three/webgpu';
import { openKitchenStreet, type KitchenStreetName } from '../../look/catalogue/kitchen-street';
import { layLuggage, type LaidPiece } from '../../look/catalogue/luggage';
import { openNightMarket, type NightMarketName } from '../../look/catalogue/night-market';
import { openWestMarket, type WestMarketName } from '../../look/catalogue/west-market';
import { Green } from '../../look/green/green';
import type { V3 } from '../../look/parts/shape';
import type { Solid } from '../../core/place';
import type { Veil } from '../../core/physics';
import { Set4 } from './own';
import type { Asked, Looks } from '../../zone/city/district';
import { deck } from './deck';
import { hall, stairwell } from './hall';
import { middle } from './middle';
import { booms, moving, type Load } from './ropes';
import { street } from './street';
import { AT, RAD, RING, on, round } from './where';
import { zone } from './zone';

/** by angle, metres from the middle, how it is turned (0 looks out, 180 in), height, metres aside */
type Put<K> = readonly [K, deg: number, r: number, turn: number, y?: number, by?: number];
const WEST: readonly Put<WestMarketName>[] = [
  ['porters-board', 1.6, 46, 180, 0, -1.4], ['platform-scale', 0.6, 40.4, 100], ['hoist', -36, 34.3, 0], ['sling-stand', -23.4, 34.4, 20], ['rope-coils', -12.4, 38.1, 180], ['rope-coils', -12.3, 38, 150, 0.2], ['rope-coils', -19.2, 38, 200], ['rope-coils', -42.6, 37.6, 160], ['hanging-balance', -14.2, 38.5, 180, 1.05],
  ['jute-sack', -1.6, 34.1, 30], ['jute-sack', -0.9, 34.2, 110], ['jute-sack', -1.3, 34.3, 70, 0.4], ['jute-sack', -5.4, 33.9, 10], ['loading-basket', -17.4, 34.1, 15], ['loading-basket', -20.2, 34, -20], ['crate-sling', -40.6, 34.4, 30], ['hamper', -8.9, 38, 180], ['hamper', -11, 38.1, 160], ['back-basket', -27.7, 38.2, 190],
  ['market-bench', -56.3, 38.1, 180], ['greens-basket', -29.4, 38, 180], ['greens-basket', -30.4, 34.3, 10, 5.44], ['rice-jar', -32.4, 36.9, 170, 5.44], ['rice-jar', -33.3, 36.8, 100, 5.44], ['citrus-crate', -34.6, 38.1, 180], ['citrus-crate', -34.6, 38.1, 186, 0.17],
  // the yard: what the toll men have taken, along its sides
  ['crate-sling', -69.6, 43.4, 90], ['jute-sack', -70, 41, 60], ['jute-sack', -70.4, 41.6, 10], ['loading-basket', -69.9, 39.6, 80], ['hoist', -80.8, 43.4, 180], ['rope-coils', -76, 45.3, 180], ['fish-basket', -74.6, 45.1, 160], ['hamper', -73.6, 45.2, 190], ['market-banner', -70.6, 44.9, 180, 2.6], ['market-banner', -80.4, 44.4, 180, 3.4], ['tea-counter', -92.2, 42.6, -90], ['crate-sling', -76.4, 42, 200], ['jute-sack', -82.6, 45.4, 0], ['jute-sack', -83.2, 45.3, 70], ['jute-sack', -82.9, 45.4, 40, 0.4], ['rice-tub', -72.2, 45.6, 0], ['rice-jar', -71.4, 45.7, 0], ['market-bench', -72.6, 43.2, 180],
];
/** the deck's loads, in metres from the middle of the tower: x, z, how they are turned */
const LOADS: readonly (readonly [WestMarketName, x: number, z: number, turn: number, y?: number])[] = [
  ['crate-sling', 2, 56, 80], ['jute-sack', 1.8, 58, 20], ['jute-sack', 1.9, 58.6, 100], ['jute-sack', 1.85, 58.3, 60, 0.4], ['loading-basket', 2.1, 60.6, 85], ['hamper', 1.7, 62.2, 90], ['sling-stand', 7.8, 57.4, -90], ['platform-scale', 7.9, 60.2, -90], ['rope-coils', 7.8, 62, 60], ['rope-coils', 7.7, 62.5, 100, 0.2],
  ['market-bench', 1.7, 66.4, 90], ['back-basket', 1.7, 68, 100], ['rice-jar', 7.9, 65.6, 0], ['rice-jar', 8, 66.3, 40], ['rice-jar', 7.4, 66, 80], ['crate-sling', 7.6, 70.4, -80], ['jute-sack', 7.9, 72.2, 10], ['citrus-crate', 1.8, 71.6, 90], ['citrus-crate', 1.8, 71.6, 84, 0.17], ['citrus-crate', 1.9, 72.3, 95], ['porters-board', 2.2, 76.2, 40], ['hoist', 7.8, 75.4, -60],
];
const KITCHEN: readonly Put<KitchenStreetName>[] = [['steamers', -7.5, 38.5, 180, 0.98], ['round-table', -14.4, 34.3, 0], ['low-stool', -15.9, 34.3, 0], ['low-stool', -14.3, 35.2, 0], ['low-stool', -12.9, 34.4, 0], ['round-table', -84, 44.4, 0], ['low-stool', -82.9, 44, 0], ['low-stool', -74.6, 41.2, 0], ['low-stool', -71.6, 41, 0]];
const NIGHT: readonly Put<NightMarketName>[] = [['bird-cages', -27.8, 36.6, 180, 5.44], ['noodle-stove', -33.9, 34.7, 180, 5.44], ['stock-pot', -33.9, 34.7, 180, 6], ['lantern-posts', -92, 38.9, 180]];
const BAGS: readonly LaidPiece[] = [{ name: 'bundle', at: on(-3.4, 34.4), turn: 40, paint: 'red' }, { name: 'parcels', at: on(-18.6, 38), turn: 170 }, { name: 'kitbag', at: on(-98.9, 38), turn: 80, paint: 'brown' }, { name: 'sack', at: on(-39.4, 34), turn: 20 }];

function lay<K extends string>(g: Green, props: { put(g: Green, name: K, o?: { dirt?: number }): number }, all: readonly Put<K>[]): void { for (const [name, deg, r, turn, y = 0, by = 0] of all) g.at([...on(deg, r, y, by)] as [number, number, number], deg + turn, () => props.put(g, name, { dirt: 0.65 })); }
/** What he bumps into: half its width, its height, half its depth. All else is small, or lies against a wall */
const HARD: Partial<Record<string, V3>> = { 'crate-sling': [0.5, 1, 0.45], hoist: [0.62, 1.3, 0.24], 'loading-basket': [0.5, 0.75, 0.38], 'platform-scale': [0.3, 0.95, 0.22], 'sling-stand': [0.72, 1.2, 0.28], 'tea-counter': [1.03, 1.05, 0.37], 'round-table': [0.38, 0.72, 0.38], 'rice-jar': [0.2, 0.6, 0.2] };
/** the big things' solids; and the hook over a hanging crate, which only the lens has to keep out of */
function hard(s: Set4): Veil[] {
  const hooks: Veil[] = [], one = (name: string, [x, y, z]: V3, turn: number): void => {
    const h = HARD[name]; if (!h || y > 1) return; const box = { x, y: y + h[1] / 2, z, hx: h[0], hy: h[1] / 2, hz: h[2], rot: { x: 0, y: Math.sin((turn * RAD) / 2), z: 0, w: Math.cos((turn * RAD) / 2) } };
    s.solids.push({ ...box, tone: 'wall' } as Solid); if (name === 'crate-sling') hooks.push({ ...box, y: 1.45, hy: 0.45, hx: 0.35, hz: 0.35 });
  };
  for (const [name, deg, r, turn, y = 0, by = 0] of [...WEST, ...KITCHEN]) one(name, [...on(deg, r, y, by)] as V3, deg + turn); for (const [name, x, z, turn, y = 0] of LOADS) one(name, [x, y, z], turn); return hooks;
}
/** The lens stays in the street: out of the gaps between the houses, where a wall would stand between it and him */
/** (but the one gap where he walks himself, beside the great leg, stays open) */
const POCKETS = Array.from({ length: 22 }, (_, i) => { const deg = -8 - i * 2.7, [x, z] = round(deg, RING.front + 4.1); return { x, y: 2.5, z, hx: 1, hy: 2.5, hz: 4, rot: { x: 0, y: Math.sin((deg * RAD) / 2), z: 0, w: Math.cos((deg * RAD) / 2) }, deg }; }).filter(({ deg }) => deg > -45 || deg < -51).map(({ deg: _, ...box }) => box);
export async function load(_: Asked): Promise<Looks> {
  const s = new Set4(); s.shape.at([0, 0, 0], 0, () => { middle(s); street(s); deck(s); hall(s); stairwell(s); booms(s.shape); }); const hooks = hard(s);
  const things: THREE.Object3D[] = []; let draw: ((dt: number) => void) | undefined, end: (() => void) | undefined;
  if (typeof document !== 'undefined') try {
    const [west, kitchen, night, bags, school] = await Promise.all([openWestMarket(), openKitchenStreet(), openNightMarket(), layLuggage(BAGS), layLuggage([{ name: 'satchel', at: [0, -0.5, 0], paint: 'brown' }])]), [a, b, c] = [new Green(), new Green(), new Green()];
    lay(a, west, WEST); for (const [name, x, z, turn, y = 0] of LOADS) a.at([x, y, z], turn, () => west.put(a, name, { dirt: 0.65 })); lay(b, kitchen, KITCHEN); lay(c, night, NIGHT);
    /** what hangs on a hook: its own top just under it */
    const hung = <K extends string>(props: { put(g: Green, name: K, o?: { dirt?: number }): number; mesh(g: Green): THREE.Object3D }, all: readonly (readonly [K, V3, number])[]): THREE.Object3D => { const g = new Green(); for (const [name, at, turn] of all) g.at([...at] as [number, number, number], turn, () => props.put(g, name, { dirt: 0.6 })); const m = props.mesh(g); m.frustumCulled = true; return m; };
    const loads: Record<Load, THREE.Object3D> = {
      dinner: hung(west, [['hamper', [0, -0.62, 0], 10]]), chicken: hung(night, [['bird-cages', [0, -1.72, 0], 0]]), school: school.mesh,
      sacks: hung(west, [['crate-sling', [0, -1.82, 0], 0]]), goods: hung(west, [['loading-basket', [0, -0.95, 0], 0], ['greens-basket', [0, -0.42, 0], 30]]), crate: hung(west, [['crate-sling', [0, -1.82, 0], 45]]),
    };
    const m = moving(loads); draw = m.draw; end = m.end; things.push(m.group); for (const q of [west.mesh(a), kitchen.mesh(b), night.mesh(c), bags.mesh]) { q.castShadow = false; things.push(q); }
  } catch (e) { console.warn('the ropes of The Well hang empty:', e); }
  return { at: AT, look: { shapes: { 'the-well': s.shape }, wet: s.wet, green: s.leaves, cloth: s.wash, lens: [...POCKETS, ...hooks] }, things, lamps: s.shape.lamps, solids: s.light as Looks['solids'], ground: { solids: s.solids }, zone, draw, end };
}
