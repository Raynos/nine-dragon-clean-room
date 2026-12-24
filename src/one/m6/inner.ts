// The two closed places of mission 6 in the city: the house as it falls round him, and the theatre's aisle after it. Both stand in the open air 66 m from Red Door, where nothing of
// the city is (where.ts), solid and drawn only while he is in one (zone/stories/inside.ts), and the city is not drawn meanwhile. What they are made of is ground.ts's.
//   Their light is the evening's own, by the hour, and no lamp is added to the scene for them: the room's list has four, and they go to what burns now and is nearest.
import * as THREE from 'three/webgpu';
import type { Game } from '../../../pages/one/types';
import type { Vec } from '../../core/hook';
import type { BoxCol } from '../../core/physics';
import { SharedMeshes } from '../../draw/shared';
import { whole } from '../../look/far/cells';
import { hourAt, toSun } from '../../look/light/hours';
import type { Lamp as Lit, Shape } from '../../look/parts/shape';
import type { Air } from '../../zone/city/indoors';
import { as } from '../../zone/stories/as';
import { Inside, type Lamp } from '../../zone/stories/inside';
import type { Tools } from '../../zone/stories/story';
import { AtDoor, Doorway } from '../m3/where';
import { houseLamps, lampsOf } from './fall';
import { fallen, theatre } from './ground';
import { shutter, STEEL } from './shutter';
import { AISLE_AT, FALL_AT, sits } from './where';

const MANY = 4;
/** that hour's sky and sun, as a place that had the page to itself had them; `sky`: so much of it gets in */
export function airOf(clock: number, sky: number, bearing?: number): Air { const own = hourAt(clock), h = bearing === undefined ? own : { ...own, bearing }, by = (c: readonly number[], k: number): [number, number, number] => [c[0]! * k, c[1]! * k, c[2]! * k]; return { sky: by(h.sky, sky), ground: by(h.ground, sky), sun: { colour: by(h.sun, 1), way: toSun(h) } }; }
/** at most four of them: those that burn now in the play, then the nearest to him. The room is his only while its first one is near the lens, so that goes first, and if none is it goes with the lens itself */
export function nearest(eye: Vec, him: Vec, own: readonly Lamp[], all: readonly Lamp[]): Lamp[] {
  const far = (l: Lamp, p: Vec): number => Math.hypot(l.at[0] - p.x, l.at[1] - p.y, l.at[2] - p.z), rest = [...all].filter((l) => !own.some((o) => far(l, { x: o.at[0], y: o.at[1], z: o.at[2] }) < 1.6)).sort((a, b) => far(a, him) - far(b, him)), on = [...own, ...rest].slice(0, MANY).sort((a, b) => far(a, eye) - far(b, eye)), here: Lamp = { at: [eye.x, eye.y, eye.z], colour: [1, 0.9, 0.75], power: 0 };
  return on[0] && far(on[0], eye) < 11 ? on : [here, ...on].slice(0, MANY);
}
const turned = (all: readonly Lit[], at: Vec): Lamp[] => all.map((l): Lamp => ({ at: [l.at[0] + at.x, l.at[1] + at.y, l.at[2] + at.z], colour: l.colour, power: l.power }));
/** a shape that is drawn already, as a thing of the story's */
export const drawn = (t: Tools, made: Shape, at?: Vec): THREE.Group => t.props.add((s) => { Object.assign(s, made); }, at);
type Moves = { shape: Shape; at(t: number, m: THREE.Matrix4): void };
/** What goes by itself (floors, doors, a shutter), asked where it is once a picture. All in one set, as a district draws its own: a mesh each, the house alone brought the page over the 2500 things it may draw */
function movers(by: THREE.Material, all: readonly Moves[]): { group: THREE.Group; draw(secs: number): void; stop(): void } {
  const parts = all.map((v) => whole(v.shape.build())), sum = (of: (g: THREE.BufferGeometry) => number): number => parts.reduce((n, g) => n + of(g), 0), m = new THREE.Matrix4();
  const set = new SharedMeshes(by, { name: 'what moves in there', shadow: true, pieces: parts.length, opens: () => ({ vertices: sum((g) => g.attributes.position!.count), indices: sum((g) => g.index!.count) }) }); parts.forEach((g, i) => { set.add(`${i}`, g, m); g.dispose(); });
  return { group: set.group, draw(secs) { all.forEach((v, i) => { v.at(secs, m); set.move(`${i}`, m); }); }, stop() { set.dispose(); } };
}
/** the street's own surfaces, as that thing of the story's has them */
const skinOf = (g: THREE.Group): THREE.Material => (g.children[0] as THREE.Mesh).material as THREE.Material;

export interface Inner { readonly game: Game; readonly room: Inside; draw(dt: number): void; stop(): void }

/** The house. It is told in the city's own metres, for its floors are bodies that fall: only its zero is another */
export async function theHouse(t: Tools, g: Game): Promise<Inner> {
  const p = await fallen(), door = new Doorway(FALL_AT), { shapes, movers: goes = [] } = p.look!, still = [drawn(t, shapes.ground!, FALL_AT), drawn(t, shapes.city!, FALL_AT)], own = new THREE.Group(), round = new THREE.Group(), moved = movers(skinOf(still[0]!), goes);
  round.position.set(FALL_AT.x, FALL_AT.y, FALL_AT.z); round.add(...p.round); own.add(...(p.things ?? []) as THREE.Object3D[], round, moved.group); own.visible = false; g.scene.add(own);
  const game: Game = as(g, { id: 'fall', marks: {} }); sits(game, game, door); houseLamps(game, false);
  const hung = turned(p.lamps ?? [], FALL_AT), air = airOf(18.1, 0.5, 119), solids = (): BoxCol[] => p.ground.solids.map((b) => ({ ...b, x: b.x + FALL_AT.x, y: b.y + FALL_AT.y, z: b.z + FALL_AT.z })); let secs = 0;
  const room = new Inside(t, {
    sunless: true, shows: [own, ...still], solids, air: () => air, holds: (q) => { const h = door.from(q); return Math.abs(h.x) < 40 && h.y > -6 && h.y < 62 && h.z > -16 && h.z < 41; }, lamp: () => ({ at: g.hero.pos, power: 0, reach: 1 }),
    burns: () => nearest(g.camera.position, g.hero.pos, lampsOf(game).filter((l) => l.intensity > 0.01).map((l): Lamp => ({ at: [l.position.x, l.position.y, l.position.z], colour: [l.color.r, l.color.g, l.color.b], power: l.intensity })), hung),
  });
  return { game, room, draw(dt) { if (!room.on) return; secs += dt; moved.draw(secs); }, stop() { room.stop(); own.removeFromParent(); moved.stop(); } };
}

/** The aisle, up to the steel and the terrace's stone outside it, in its own metres */
export async function theAisle(t: Tools, g: Game): Promise<Inner & { at: AtDoor }> {
  const p = await theatre({} as never), door = AISLE_AT, marks = p.marks, at = new AtDoor(g, door, marks, { id: 'theatre' }), { shapes, movers: goes = [] } = p.look!, still = drawn(t, shapes.theatre!, door.at), moved = movers(skinOf(still), goes); at.group.add(...(p.things ?? []) as THREE.Object3D[], moved.group); at.group.visible = false;
  /* (his feet too, which the page keeps between two ticks: whoever is in his arms goes by them) */ const game: Game = as(at.game, { get feet() { const { feet } = g as Game & { feet?: Vec }; return feet && door.from(feet); } } as object); sits(game, g, door);
  const hung = turned(p.lamps ?? [], door.at), air = airOf(18.2, 0.32), by = door.to(-1.6, STEEL.y + 1.5, STEEL.z - 4.4), held: Omit<Lamp, 'power'> = { at: [by.x, by.y, by.z], colour: [1, 0.62, 0.3] }; let secs = 0;
  const room = new Inside(t, {
    sunless: true, shows: [at.group, still], air: () => air, solids: () => p.ground.solids.map((b) => ({ ...b, ...door.to(b.x, b.y, b.z) })), holds: (q) => { const h = door.from(q); return Math.abs(h.x) < 6 && h.y > -4 && h.y < 16 && h.z > -45 && h.z < 7; }, lamp: () => ({ at: g.hero.pos, power: 0, reach: 1 }),
    burns: () => nearest(g.camera.position, g.hero.pos, shutter.glow ? [{ ...held, power: shutter.glow }] : [], hung),
  });
  return { game, room, at, draw(dt) { at.follow(); if (!room.on) return; secs += dt; moved.draw(secs); }, stop() { room.stop(); at.stop(); moved.stop(); } };
}
