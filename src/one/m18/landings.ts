// Mission 18: two landings of the New Tower as places of their own: floor thirty-one, where the loud men wait, and floor forty with the sixth door, the home
// behind it and the next ones. Nine doors to a quarter; the other floors stand round the hollow, all alike. (Floor numbers: lit up to 61, dark above.)
import type * as THREE from 'three/webgpu';
import type { BuildPlace, Game, PlaceParts } from '../../../pages/one/types';
import type { Vec } from '../../core/hook';
import { Lit } from '../roof/lit';
import { leaf, leafName, opens, Round } from './tower';
import { at, DOOR, doorAt, mark, plain, RING } from './where';

const V = (x: number, y: number, z: number): Vec => ({ x, y, z });
/** the doors that open on floor forty: the sixth, and those she goes to after it */
export const HOMES = [6, 7, 8, 9] as const;
/** what of a landing can change: the light in it, and its leaves */
export interface Landing { lit: Lit; leaves: ReadonlyMap<number, THREE.Object3D>; /** in the city: whether that leaf stops him now */ stops?(n: number, yes: boolean): void }
const made = new Map<string, Landing>();
export const landing = (game: Pick<Game, 'id'>): Landing => { const l = made.get(game.id); if (!l) throw new Error(`${game.id} is no landing`); return l; };
/** A leaf stands open so far, 0 to 1; from a hand's breadth on nobody is stopped by it. (What stops him is one solid with the leaf's name) */
export function swings(game: Game, n: number, k: number): void { const l = landing(game).leaves.get(n); if (l) opens(l, k); const { stops } = landing(game); if (stops) stops(n, k <= 0.3); else if (k > 0.3) game.fight.phys.removeBuilding(leafName(n)); }

const build = (id: string, homes: readonly number[], up: number, down: number): BuildPlace => async (): Promise<PlaceParts> => plain((): PlaceParts => {
  const s = new Round(), lit = new Lit(), leaves = new Map<number, THREE.Object3D>(), phone = typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse)').matches, { storey } = RING;
  s.walk(RING.from, RING.to); for (let n = 1; n <= DOOR.many; n++) { const open = homes.includes(n); s.door(n, 0, { open, wedge: n === 3 || n === 10 }); if (open) { const l = leaf(n); leaves.set(n, l); s.home(n); } } s.wall(RING.from, doorAt(1) - DOOR.step / 2); s.wall(doorAt(DOOR.many) + DOOR.step / 2, RING.to); s.grilles();
  // (this floor goes on past the grilles, and the others stand over and under it)
  const floors = Array.from({ length: up + down + 1 }, (_, i) => ({ y: (i - down) * storey, lit: true })), near = (deg: number): boolean => deg > RING.from - 1 && deg < RING.to + 1; s.far(phone ? floors.filter(({ y }) => Math.abs(y) < storey * 4.5) : floors, (deg, y) => (y === 0 && near(deg)) || (y > 0 && y < storey * 1.5 && near(deg)));
  made.set(id, { lit, leaves });
  return {
    look: { shapes: { all: s.shape } }, ground: { solids: s.solids }, solids: s.light, lamps: s.shape.lamps, things: typeof document === 'undefined' ? [...leaves.values()] : [lit.mesh(s.hot, [1.9, 1.15, 0.5], 'the lines under the doors'), lit.mesh(s.glass, [0.62, 0.4, 0.2], 'frosted glass'), ...leaves.values()],
    lights: { clock: 20.6, faces: 0.6 }, gone: -6,
    // (these lamps hang over the doors, and under the brim of his hat it stayed black in every fight: here faces have the light of a talk all the time)
    draw(_dt, _between, game) { game.light.film = true; },
    marks: { start: mark(217.5, RING.mid, 'on'), stairs: mark(312, RING.mid, 'on'), fight: mark(238, RING.mid, 'on'), door: mark(doorAt(6) - 6, RING.mid, 'on'), sixth: mark(doorAt(6), RING.rail + 0.9, 'doors') }, box: { min: V(-27, -1, -31), max: V(23, 3, -11) },
  };
});
export const thirtyOne: BuildPlace = build('thirty-one', [], 7, 5);
export const forty: BuildPlace = build('forty', HOMES, 6, 6);
export const along = (deg: number, r: number = RING.mid): Vec => at(deg, r, 0.02);
