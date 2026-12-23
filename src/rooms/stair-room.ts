// The one room on the stair, where his things stand once the theatre has fallen: a bed, a tap, a table for one, his shelf, and a window on the stair.
import * as THREE from 'three/webgpu';
import { OneGame } from '../../pages/one/game';
import type { Screen } from '../../pages/one/stage';
import type { Free, Host, Mark, PlaceParts } from '../../pages/one/types';
import card from '../../districts/night-market/place.json';
import type { Solid } from '../core/place';
import { openHome, type HomeName } from '../look/catalogue/home';
import { Green } from '../look/green/green';
import { Shape, type V3 } from '../look/parts/shape';
import { dice } from '../look/stand/street';
import { p, plain } from '../look/things/make';
import { dressRoom } from '../look/things/room';
import type { Sheet } from '../plan/rooms/sheet';
import { OUT } from '../one/m3/his-room';
import type { Ground } from '../zone/grounds';
import { IRON, shelf } from './shelf';
import { BOARDS } from './spots';

const W = 5, D = 5, H = 2.8, DOOR = [0.9, 2] as const, WINDOW = [1.1, 2.9] as const, SHELF = { x: W - 0.32, z0: 0.95, z1: 4.75, deep: 0.56 } as const;
const at = (x: number, z: number, facing: number): Mark => ({ at: { x, y: 0.05, z }, facing });
const SPOTS: Readonly<Record<string, Mark>> = { /** (where the lens may stay behind him: with less than 2.2 m of arm it goes round, src/move/fall-cam.ts, ROOM) */ in: at(2.6, 3.5, Math.PI * 0.6), shelf: at(3.75, 3, Math.PI / 2), window: at(2, 0.75, Math.PI) };
const SHEET: Sheet = {
  id: 'one room on the stair', in: 'block', storey: 0, bays: [0, 0, 1, 1], job: 'route', plan: [Array.from({ length: D }, () => 'S'.repeat(W)).join('\n')], doors: [{ at: `S z${D} ${DOOR[0]}-${DOOR[1]}`, to: 'street:stair' }],
  who: 'Somebody who came here with nothing', things: 'bed .65 1.4 e; sink .3 3.05 e; stool 2.05 2.55; table 2.7 2.1; wardrobe 3.3 4.7', one: 'Somebody carried his things up here', gives: 'rest: his bed', enter: 'Nobody is in', outside: 'A cut hat on the door',
};
const THINGS: readonly { name: HomeName; at: V3; turn: number }[] = [{ name: 'house-door', at: [(DOOR[0] + DOOR[1]) / 2, 0, D + 0.05], turn: 180 }, { name: 'rug', at: [1.75, 0.003, 1.6], turn: 0 }, { name: 'kettle', at: [2.75, 0.75, 2.05], turn: 30 }];
const box = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number): Solid => ({ tone: 'wall', x: (x0 + x1) / 2, y: (y0 + y1) / 2, z: (z0 + z1) / 2, hx: (x1 - x0) / 2, hy: (y1 - y0) / 2, hz: (z1 - z0) / 2 });

/** the walls: what of them stops him, the light and the lens */
export function walls(s = new Shape()): { solids: Solid[]; light: Solid[]; lens: Solid[] } {
  const d = dressRoom(s, SHEET, { high: H, taste: 'poor', finish: { lamp: 'bulb', light: [1, 0.7, 0.42] }, stacked: false, windows: [`S z0 ${WINDOW[0]}-${WINDOW[1]}`], view: 'open', seed: 5 }), T = 0.3;
  const all = d.solids.map(([a, b]) => box(a[0], b[0], a[1], b[1], a[2], b[2])), door = box(DOOR[0], DOOR[1], 0, H, D, D + T), over = [box(-T, W + T, H, H + T, -T, D + T), box(-T, W + T, -T, 0, -T, D + T)];
  const stands = [...d.placed.map(({ thing: q }) => box(q.x - q.hx, q.x + q.hx, 0, q.high, q.z - q.hz, q.z + q.hz)), box(SHELF.x - SHELF.deep / 2, W, 0, H, SHELF.z0, SHELF.z1)];
  return { solids: [...all, door, box(WINDOW[0], WINDOW[1], 0, H, -T, 0), ...over, ...stands], light: [...all, ...over, door], lens: d.over.map(([a, b]) => box(a[0], b[0], a[1], b[1], a[2], b[2])) };
}
/** across the stair: old house fronts with lit windows, the steps between, and a lantern on a bracket */
function across(s: Shape): void {
  const r = dice(907);
  for (let i = 0; i < 7; i++) {
    const x = -9 + i * 4, z = -6.5 - (i % 2) * 0.4; s.box([x - 2, -7, z - 2], [x + 1.96, 9 + r() * 4, z], p(i % 2 ? 'plaster-mossy' : 'concrete-stained', [0.75, 0.72, 0.7], { wet: 0.5, grime: 1 }), { skip: 'zyY' });
    for (let y = -5; y < 8; y += 2.9) for (const q of [-1.45, 0.4]) { s.pane({ at: [x + q, y + 0.7, z + 0.03], wide: 1.1, tall: 1.35, lit: r() < 0.65 ? 0.5 + r() * 0.4 : 0, room: Math.floor(r() * 8) }); if (r() < 0.5) s.box([x + q - 0.15, y + 0.35, z], [x + q + 1.25, y + 0.5, z + 0.6], IRON, { skip: 'z' }); }
  }
  for (let k = 0; k < 24; k++) s.box([-10 + k * 1.05, -8, -6.4], [-8.95 + k * 1.05, -1.2 - k * 0.17, -1.4], p('paving-slabs', [0.8, 0.78, 0.76], { wet: 0.8 }), { skip: 'zyY' });
  s.tube([[3.6, 2.6, -6.4], [3.6, 2.7, -5.7], [3.6, 2.45, -5.6]], 0.02, IRON, 5); s.box([3.45, 2.05, -5.75], [3.75, 2.45, -5.45], plain([1, 0.45, 0.16], { glow: 0.6 }), { bevel: 0.08 });
  s.lamp({ at: [3.6, 2.2, -5.2], colour: [1, 0.6, 0.3], power: 90, reach: 9, kind: 'lamp' }); s.lamp({ at: [-1.5, 3, -4.6], colour: [0.6, 0.85, 1], power: 70, reach: 9, kind: 'lamp' });
}
async function dressed(): Promise<PlaceParts> {
  const s = new Shape(), far = new Shape(), { solids, light, lens } = walls(s); shelf(s, SHELF, H); across(far);
  const home = await openHome(), g = new Green(); for (const { name, at: where, turn } of THINGS) g.at(where, turn, () => home.put(g, name, { near: 1 })); const things: THREE.Object3D[] = [home.mesh(g)];
  return { look: { shapes: { room: s, far } }, things, ground: { solids }, solids: light, lamps: [...s.lamps, ...far.lamps], lens, marks: SPOTS, box: { min: { x: 0.2, y: -0.5, z: 0.2 }, max: { x: W - 0.2, y: 2, z: D - 0.2 } } };
}
export const GROUND: Ground = {
  id: 'room-on-the-stair', name: 'The room on the stair', levels: [1, 3], camps: [], jobs: [], rares: [], spots: SPOTS,
  ways: [{ ...OUT, from: { x: 1.45, y: 0.05, z: 4.55 } }],
  home: {
    look: SPOTS.shelf!.at, word: 'Look through your finds', shelf: { at: [SHELF.x, 0, SHELF.z0 + 0.04], turn: -90, long: SHELF.z1 - SHELF.z0 - 0.08, boards: BOARDS.map((b, i) => (i === 3 ? { ...b, room: H - b.y - 0.12 } : b)) },
    wall: { at: [0.06, 1.75, 3.9], turn: 90, across: 8, up: 2 }, hooks: { at: [SHELF.x - SHELF.deep / 2 - 0.015, 2.07, SHELF.z0 + 0.15], turn: -90, many: 20 },
  },
};
const open = async (host: Host): Promise<OneGame> => OneGame.open('stair-room', host.screen as unknown as Screen, await dressed(), host.drift, host.input, host.told, 'in');
export const free: Free = { place: 'stair-room', mark: SPOTS.in!, open, spot: (name) => SPOTS[name] ?? null, sounds: card.sounds, ground: GROUND, async opens(game) { game.armed = false; } };
