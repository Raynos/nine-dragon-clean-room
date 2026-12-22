// The street of the fight "Hats off" (M8), in grey, for the doors with a cut hat (row K17): two shields hold it, a marksman stands on a
// roof, two with batons come at him. The barber's door leads out behind the shields, the other one up to the marksman. No renderer.
import type { Vec } from '../../src/core/hook';
import type { HatDoor } from '../../src/hats/doors';

export interface Block { x: number; y: number; z: number; hx: number; hy: number; hz: number; what: 'floor' | 'wall' | 'roof' | 'rail' | 'door' }
export const LONG = 24, WIDE = 10, ROOF = 6.4, HIGH = 7.4, ROOM = { wide: 3.4, deep: 3, high: 2.6 } as const, DOOR = { wide: 1.1, high: 2.15 } as const, T = 0.2;
/** on the north side (z 0) a door looks to +z, on the south side (z WIDE) to -z */
const N_OUT = 0, S_OUT = Math.PI, before = 0.75;
export const DOORS: readonly HatDoor[] = [
  { id: 'barber', at: { x: -6, y: 0, z: before }, out: N_OUT, room: { x: -6, y: 0, z: -1.7 }, to: [{ id: 'barber back', at: { x: 11, y: 0, z: before }, out: N_OUT }] },
  { id: 'stair', at: { x: -9, y: 0, z: WIDE - before }, out: S_OUT, room: { x: -9, y: 0, z: WIDE + 1.7 }, to: [{ id: 'roof', at: { x: -0.2, y: ROOF, z: WIDE + 3 }, out: Math.PI / 2 }] },
];
export const START: Vec = { x: -17, y: 0, z: 5 }, FACING = Math.PI / 2;
export const FOES: readonly { kind: string; at: Vec; facing: number }[] = [
  { kind: 'shield', at: { x: 3.5, y: 0, z: 3.4 }, facing: -Math.PI / 2 }, { kind: 'shield', at: { x: 3.5, y: 0, z: 6.6 }, facing: -Math.PI / 2 },
  { kind: 'marksman', at: { x: 9, y: ROOF, z: WIDE + 1.4 }, facing: -Math.PI * 0.6 }, { kind: 'baton', at: { x: -8, y: 0, z: 4 }, facing: -Math.PI / 2 }, { kind: 'baton', at: { x: -7, y: 0, z: 6.4 }, facing: -Math.PI / 2 },
];
export const BOX = { min: { x: -LONG + 0.4, y: -1, z: 0.2 }, max: { x: LONG - 0.4, y: ROOF + 2, z: WIDE + 6 } } as const;

const box = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, what: Block['what']): Block => ({ x: (x0 + x1) / 2, y: (y0 + y1) / 2, z: (z0 + z1) / 2, hx: (x1 - x0) / 2, hy: (y1 - y0) / 2, hz: (z1 - z0) / 2, what });
/** a row of houses with one room in it behind a door: `z` its face, `s` which way it goes back from there */
function row(d: HatDoor, z: number, s: 1 | -1, top: number): Block[] {
  const { x } = d.room, w = ROOM.wide / 2, g = DOOR.wide / 2, far = 6, at = (a: number, b: number): [number, number] => (s > 0 ? [z + a, z + b] : [z - b, z - a]);
  return [
    box(-LONG, x - w, 0, top, ...at(0, far), 'wall'), box(x + w, LONG, 0, top, ...at(0, far), 'wall'), box(x - w, x + w, ROOM.high, top, ...at(0, far), 'wall'), box(x - w, x + w, 0, ROOM.high, ...at(ROOM.deep, far), 'wall'),
    box(x - w, x - g, 0, ROOM.high, ...at(0, T), 'wall'), box(x + g, x + w, 0, ROOM.high, ...at(0, T), 'wall'), box(x - g, x + g, DOOR.high, ROOM.high, ...at(0, T), 'wall'), box(x - g, x + g, 0, DOOR.high, ...at(0.04, T - 0.04), 'door'),
  ];
}
export const BLOCKS: readonly Block[] = [
  box(-LONG, LONG, -0.5, 0, -6, WIDE + 6, 'floor'), box(-LONG - 0.4, -LONG, 0, HIGH, 0, WIDE, 'wall'), box(LONG, LONG + 0.4, 0, HIGH, 0, WIDE, 'wall'),
  ...row(DOORS[0], 0, -1, HIGH), ...row(DOORS[1], WIDE, 1, ROOF),
  // the marksman's roof: a hut whose door he comes out of, a low edge to the street, and the houses behind
  box(-4, -1.2, ROOF, ROOF + 2.6, WIDE + 1.4, WIDE + 4.6, 'wall'), box(-LONG, LONG, ROOF, ROOF + 0.35, WIDE, WIDE + 0.2, 'rail'), box(-LONG, LONG, ROOF, ROOF + 5, WIDE + 6, WIDE + 6.4, 'wall'),
];
/** each door that shows: where its leaf stands, and which way it looks */
export const LEAVES: readonly { id: string; at: Vec; out: number; hat: boolean }[] = [
  { id: 'barber', at: { x: -6, y: 0, z: 0 }, out: N_OUT, hat: true }, { id: 'stair', at: { x: -9, y: 0, z: WIDE }, out: S_OUT, hat: true },
  { id: 'barber back', at: { x: 11, y: 0, z: 0 }, out: N_OUT, hat: false }, { id: 'roof', at: { x: -1.2, y: ROOF, z: WIDE + 3 }, out: Math.PI / 2, hat: false },
];
