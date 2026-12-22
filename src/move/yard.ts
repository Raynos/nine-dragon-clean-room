// The climbing yard: plain grey ground to climb, fall and be saved on. It stands in for no part of the city.
//
//   the tower   100 m. One way up, round all four sides, that asks for every move in turn
//   the drops   three blocks of 60, 120 and 250 m, each with the same six lanes under its edge:
//               bare ground, awnings, a net, deep water, hook points, ledges
//   the steps   columns from 5 to 40 m, to try what a fall does
//
// Data only. The page (pages/climb) draws it, the tests (tests/move) climb and fall in it.
import type { Anchor, Vec } from '../core/hook';
import type { BoxCol } from '../core/physics';
import type { Label, PlaceGeo, Solid, Tone } from '../core/place';
import type { CatchGeo, HoldFace, Soft, Water } from './catches';

export interface Station { id: string; name: string; at: Vec; /** which way he looks: (sin, cos) */ facing: number }
export const LANES = ['bare', 'awnings', 'net', 'water', 'hooks', 'ledges'] as const;
export type LaneId = (typeof LANES)[number];
export interface Drop { height: number; /** the edge is at this z, and the way down is +z of it */ edge: number; x: Record<LaneId, number> }
export interface Yard { geo: PlaceGeo; catches: Required<Omit<CatchGeo, 'belts'>> & CatchGeo; stations: Station[]; drops: Drop[]; steps: { height: number; at: Vec }[]; /** the way up the tower, landing by landing */ route: Vec[] }

const N_ = Math.PI, S_ = 0, W_ = -Math.PI / 2;

export function buildClimbYard(): Yard {
  const solids: Solid[] = [], anchors: Anchor[] = [], labels: Label[] = [], holds: HoldFace[] = [], softs: Soft[] = [], waters: Water[] = [], stations: Station[] = [], drops: Drop[] = [], steps: Yard['steps'] = [];
  /** from corner to corner */
  const block = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, tone: Tone = 'wall'): BoxCol => {
    const b = { x: (x0 + x1) / 2, y: (y0 + y1) / 2, z: (z0 + z1) / 2, hx: (x1 - x0) / 2, hy: (y1 - y0) / 2, hz: (z1 - z0) / 2, tone };
    solids.push(b);
    return b;
  };
  const say = (text: string, x: number, y: number, z: number, turn = 0) => labels.push({ text, x, y, z, turn });

  block(-120, 160, -1, 0, -190, 90, 'floor');

  // ---------------------------------------------------------------- the tower, 24 m square
  const T = 12;
  block(-T, T, 0, 100, -T, T);
  // south: two jumps and his hands; then a run up the next one's side
  block(-T, -5, 0, 5.8, T, T + 3, 'floor');
  block(-5, -1, 0, 13.3, T, T + 2.6, 'floor');
  // along the wall, 10.5 m with nothing under him
  block(9.5, 17, 12.6, 13, 1, T + 3, 'floor');
  // east: 20 m of holds
  block(T, 13.5, 13, 33.5, 1, 6.5, 'floor');
  holds.push({ id: 'east', x: 13.5, z: 3.75, nx: 1, nz: 0, half: 2.2, y0: 13, y1: 33.5 });
  // the hook, round to the north side
  block(T, T + 3, 44.6, 45, -T - 3, -3, 'floor');
  anchors.push({ id: 'east-hook', x: 13.6, y: 46.6, z: -3.4, land: { x: 13.6, y: 45, z: -5 } });
  // north: a cornice only as deep as his hands, 14 m of it, and a landing at its end
  block(-3.4, T, 47.65, 47.9, -T - 0.26, -T, 'floor');
  block(-8, -2, 45.2, 45.6, -T - 3, -T, 'floor');
  block(-T, -8, 40, 53, -T - 3, -T, 'floor');
  // west: 22 m of holds, and along the wall again
  block(-17, -T, 52.6, 53, -T - 3, -4, 'floor');
  block(-13.5, -T, 53, 75, -10, -4.5, 'floor');
  holds.push({ id: 'west', x: -13.5, z: -7.25, nx: -1, nz: 0, half: 2.2, y0: 53, y1: 75 });
  block(-15.5, -T, 74, 74.4, 5.5, T + 3, 'floor');
  // south again: up, the hook, up
  block(-T, -8, 74, 81.8, T, T + 3, 'floor');
  block(-4, 3, 92, 92.4, T, T + 5, 'floor');
  anchors.push({ id: 'south-hook', x: -3.4, y: 94, z: T + 2.4, land: { x: -1.6, y: 92.4, z: T + 2.4 } });
  const route: Vec[] = [
    { x: -8.5, y: 5.8, z: T + 1.5 }, { x: -3, y: 13.3, z: T + 1.3 }, { x: 14, y: 13, z: T + 1.5 }, { x: 12.8, y: 33.5, z: 3.75 }, { x: 13.6, y: 45, z: -8 },
    { x: -5, y: 45.6, z: -T - 1.5 }, { x: -10, y: 53, z: -T - 1.5 }, { x: -12.8, y: 75, z: -7.25 }, { x: -13.8, y: 74.4, z: 9 }, { x: -10, y: 81.8, z: T + 1.5 }, { x: -1, y: 92.4, z: T + 3 }, { x: 0, y: 100, z: 8 },
  ];
  say('Two jumps, then hold on', -8.5, 4.4, T + 3.06); say('Run up the side', -8.5, 9.6, T + 0.06); say('Run along the wall', 4, 16.6, T + 0.06);
  say('Marked holds', T + 0.06, 15.6, 9.6, Math.PI / 2); say('Q: the hook', T + 0.06, 36, 3.75, Math.PI / 2); say('Hand over hand, or run', 6, 49.6, -T - 0.06, Math.PI);
  say('100 m', 0, 97.6, T + 0.06);

  // ---------------------------------------------------------------- the drops
  const lane: Record<LaneId, number> = { bare: 55, awnings: 66, net: 77, water: 88, hooks: 99, ledges: 110 };
  for (const [height, edge] of [[60, -10], [120, -70], [250, -130]] as const) {
    block(49, 116, 0, height, edge - 14, edge);
    block(49, 116, height, height + 0.02, edge - 14, edge, 'floor');
    drops.push({ height, edge, x: lane });
    // awnings: three, one under the other, as deep as a stall's
    for (const [i, y] of [36, 25, 13].entries()) softs.push({ id: `awning-${height}-${i}`, kind: i === 0 ? 'sign' : 'awning', x: lane.awnings, y, z: edge + 3.5, hx: 4.5, hy: 0.08, hz: 3.5 });
    // the net, on four posts
    softs.push({ id: `net-${height}`, kind: 'net', x: lane.net, y: 4, z: edge + 9, hx: 5, hy: 0.06, hz: 9 });
    for (const x of [lane.net - 5, lane.net + 5]) for (const z of [edge + 0.3, edge + 18]) block(x - 0.12, x + 0.12, 0, 4.2, z - 0.12, z + 0.12, 'pass');
    // a tank, 3 m deep
    const w = { x0: lane.water - 5, x1: lane.water + 5, z0: edge, z1: edge + 18 };
    block(w.x0 - 0.4, w.x0, 0, 3.3, w.z0, w.z1 + 0.4); block(w.x1, w.x1 + 0.4, 0, 3.3, w.z0, w.z1 + 0.4); block(w.x0, w.x1, 0, 3.3, w.z1, w.z1 + 0.4);
    waters.push({ id: `tank-${height}`, ...w, top: 3, floor: 0, outs: [{ x: lane.water, y: 3.3, z: w.z1 + 0.5 }] });
    // hook points over ledges, and ledges alone
    for (let y = 10; y <= height - 14; y += 12) {
      block(lane.hooks - 3, lane.hooks + 3, y - 0.4, y, edge, edge + 2, 'floor');
      anchors.push({ id: `drop-${height}-${y}`, x: lane.hooks, y: y + 1.8, z: edge + 1, land: { x: lane.hooks, y, z: edge + 1 } });
      block(lane.ledges - 4, lane.ledges + 4, y - 0.3, y, edge, edge + 0.9, 'floor');
    }
    for (const id of LANES) say(`${height} m: ${id}`, lane[id], height + 1.6, edge - 13.9);
    stations.push({ id: `drop${height}`, name: `${height} m drop`, at: { x: lane.bare, y: height + 0.05, z: edge - 9 }, facing: S_ });
  }

  // ---------------------------------------------------------------- the steps
  for (const [i, height] of [5, 7, 12, 18, 24, 26, 40].entries()) {
    const x = -90 + i * 11;
    block(x - 3.5, x + 3.5, 0, height, 28, 35);
    steps.push({ height, at: { x, y: height, z: 31.5 } });
    say(`${height} m`, x, Math.min(height - 1, 4), 27.94, Math.PI);
  }
  stations.unshift({ id: 'foot', name: 'Foot of the tower', at: { x: -8.5, y: 0.05, z: 34 }, facing: N_ }, { id: 'half', name: 'Half way up', at: { x: 13.6, y: 45.05, z: -6 }, facing: N_ }, { id: 'roof', name: 'Roof, 100 m', at: { x: 0, y: 100.05, z: 4 }, facing: S_ });
  for (const s of steps) if (s.height === 24 || s.height === 26) stations.push({ id: `step${s.height}`, name: `${s.height} m step`, at: { x: s.at.x, y: s.at.y + 0.05, z: s.at.z }, facing: N_ });
  void W_;

  return { geo: { solids, anchors, updrafts: [], labels, spawn: stations[0].at }, catches: { holds, softs, waters }, stations, drops, steps, route };
}
