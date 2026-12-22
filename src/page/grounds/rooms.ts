// Houses to walk into: one street with three blocks of eight storeys on each side, every storey with a stair and three rooms. Not
// the city, and nobody lives here. The rooms are written as the real ones will be (src/plan/rooms), so what is tried here is what
// the city's will do: a storey of a house comes in near him, and is a plain block again behind him.
import type { Solid } from '../../core/place';
import type { RoomStorey } from '../../core/rooms';
import type { Graph } from '../../fall/graph';
import { compile } from '../../plan/compile';
import type { Building, Plan } from '../../plan/plan';
import { lay, names, type Laid } from '../../plan/rooms/lay';
import type { Sheet } from '../../plan/rooms/sheet';
import { roomSolids } from '../../plan/rooms/solids';
import { solids } from '../../plan/solids';
import type { Built, Ground } from '../ground';

const HIGH = 3.6, STOREYS = 8, all = (letter: string, nx: number, nz: number): string => Array.from({ length: nz }, () => letter.repeat(nx)).join('\n');
const said = { who: 'Nobody: a test', one: 'Nothing', gives: 'rest: none', enter: 'Nothing', outside: 'Nothing' };
/** one house's: a stair through all its storeys, and three rooms on each */
export function sheetsOf(house: string): Sheet[] {
  const up = Array.from({ length: STOREYS - 1 }, (_, s) => s), stair = `${house} stair`, out: Sheet[] = [];
  out.push({
    ...said, id: stair, in: house, storey: 0, bays: [2, 2, 3, 4], job: 'route', things: 'plant 4.6 9.6',
    plan: [all('A', 5, 10), ...up.map(() => ['BBBBB', 'BBBBB', ...Array.from({ length: 6 }, () => '....B'), 'BBBBB', 'BBBBB'].join('\n'))],
    doors: [{ at: 'A z10 2-4', to: 'street:lane' }, ...[0, ...up.map((s) => s + 1)].flatMap((floor) => { const l = floor ? 'B' : 'A'; return [{ at: `${l} x0 8.3-9.7`, to: `${house} front ${floor}`, floor }, { at: `${l} x5 8.3-9.7`, to: `${house} side ${floor}`, floor }]; })],
    flights: up.flatMap((s) => [{ from: [.95, 8] as [number, number], to: [.95, 3.6] as [number, number], wide: 1.5, up: [s, s + .5] as [number, number] }, { from: [2.95, 3.6] as [number, number], to: [2.95, 7.9] as [number, number], wide: 1.5, up: [s + .5, s + 1] as [number, number] }]),
    landings: up.map((s) => ({ box: [.2, 2.1, 3.7, 3.6] as [number, number, number, number], up: s + .5 })),
  });
  for (let s = 0; s < STOREYS; s++) out.push(
    { ...said, id: `${house} front ${s}`, in: house, storey: s, bays: [0, 2, 2, 4], job: 'shop', plan: [all('S', 10, 10)], doors: [{ at: 'S x10 8.3-9.7', to: stair }, { at: 'S z0 1-2.4', to: `${house} back ${s}` }], things: 'counter 7.5 4.6; stool 6.7 5.5; stool 8.3 5.5; table 1.2 6; table 1.2 8.5; sacks 9.4 .6; shelf .4 3 e' },
    { ...said, id: `${house} side ${s}`, in: house, storey: s, bays: [3, 2, 4, 4], job: 'home', plan: [all('H', 5, 10)], doors: [{ at: 'H x0 8.3-9.7', to: stair }], things: 'bed 3.9 1.2; table 1.2 4; stool 1.2 5; stove .8 .6' },
    { ...said, id: `${house} back ${s}`, in: house, storey: s, bays: [0, 0, 4, 2], job: 'home', plan: [Array.from({ length: 10 }, () => 'K'.repeat(8) + 'M'.repeat(12)).join('\n')], doors: [{ at: 'K z10 1-2.4', to: `${house} front ${s}` }, { at: 'KM x8 4-5.4' }], things: 'bed 18.9 1.2; bed 16 1.2; table 12 5; stool 12 6; desk 5 .5; shelf .4 5 e; stove 6.5 .6' },
  );
  return out;
}

/** each house's drawn storeys as one piece each, and the plain blocks that stand in for them */
export function roomStoreys(g: Graph, laid: readonly Laid[]): { rooms: RoomStorey[]; standIn: Map<number, string> } {
  const by = new Map<string, RoomStorey & { boxes: Solid[] }>(), standIn = new Map<number, string>();
  for (const l of laid) {
    for (const f of l.pieces) for (const r of f) for (const p of r) standIn.set(p, `${g.pieces[p].owner}/${g.pieces[p].s}`);
    for (const b of roomSolids(l)) {
      const id = standIn.get(b.piece)!, r = Math.hypot(b.hx, b.hz); let s = by.get(id); if (!s) by.set(id, (s = { id, of: l.sheet.in, boxes: [], min: { x: Infinity, y: Infinity, z: Infinity }, max: { x: -Infinity, y: -Infinity, z: -Infinity } }));
      s.boxes.push({ ...b, tone: b.part === 'thing' ? 'pass' : b.part === 'floor' || b.part === 'step' ? 'floor' : 'wall' });
      s.min = { x: Math.min(s.min.x, b.x - r), y: Math.min(s.min.y, b.y - b.hy), z: Math.min(s.min.z, b.z - r) }; s.max = { x: Math.max(s.max.x, b.x + r), y: Math.max(s.max.y, b.y + b.hy), z: Math.max(s.max.z, b.z + r) };
    }
  }
  return { rooms: [...by.values()], standIn };
}

const HOUSES: Building[] = [-26, 0, 26].flatMap((x, n) => [-1, 1].map((side): Building => ({ id: `house ${n + 1}${side < 0 ? 'n' : 's'}`, foot: [x - 10, side * 14 - 10, x + 10, side * 14 + 10], on: 'ground', storeys: STOREYS, storey: HIGH, mat: 'concrete', ...(side > 0 ? { turn: 180 } : {}) })));
export const housePlan = (): Plan => ({ ground: () => 200, buildings: HOUSES, spans: [], lifts: [], streets: [{ id: 'lane', line: [[-60, 0, 200], [60, 0, 200]], wide: 6, on: 'ground' }] });
export function layHouses(): { graph: Graph; laid: Laid[] } {
  const plan = housePlan(), { graph, faults } = compile(plan); if (faults.length) throw new Error(faults.map((f) => `${f.what}: ${f.why}`).join('; '));
  const find = names(graph), laid = plan.buildings.flatMap((b) => sheetsOf(b.id)).map((s) => { const l = lay(s, plan, graph, find); if (typeof l === 'string') throw new Error(`${s.id} ${l}`); return l; });
  return { graph, laid };
}
const make = (): Built => {
  const { graph, laid } = layHouses(), { rooms, standIn } = roomStoreys(graph, laid), out: Solid[] = [{ x: 0, y: 199.5, z: 0, hx: 70, hy: .5, hz: 50, tone: 'floor' }];
  for (const b of solids(graph)) { const room = standIn.get(b.piece); out.push({ ...b, tone: 'wall', of: graph.pieces[b.piece].owner, ...(room ? { room } : {}) }); }
  const lane = { x: 0, y: 200.05, z: 0 };
  return { geo: { solids: out, anchors: [], updrafts: [], labels: [], spawn: lane }, rooms, stations: [
    { id: 'lane', name: 'In the lane', at: lane, facing: -Math.PI / 2 }, { id: 'room', name: 'In a room on the fifth storey', at: { x: -4, y: 200 + 4 * HIGH + .05, z: -8 }, facing: 0 },
    { id: 'end', name: 'Far down the lane', at: { x: -68, y: 200.05, z: 0 }, facing: Math.PI / 2 }, { id: 'roof', name: 'On a roof', at: { x: 0, y: 200 + STOREYS * HIGH + .1, z: -8 }, facing: 0 },
  ], land: { height: () => 199.5, x0: -80, z0: -64, x1: 80, z1: 64 } };
};
export const grounds: Ground[] = [{ id: 'houses', name: 'Houses to walk into', make }];
