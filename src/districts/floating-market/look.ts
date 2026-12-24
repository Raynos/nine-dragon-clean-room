// What the floating market looks like: what the worker made (make.ts), the wares and the boats that swim (things.ts), steam over the pots, and the green water in which all its low lamps lie.
import * as THREE from 'three/webgpu';
import { bakeNoise } from '../../look/noise';
import type { Lamp } from '../../look/parts/shape';
import { steamMesh } from '../../look/parts/steam';
import { vec3 } from '../../look/tsl';
import type { Asked, Looks } from '../../zone/city/district';
import { lookOf } from '../quarter-look';
import { card } from './card';
import { hull } from './flats';
import { QUARTER } from './plan';
import { edge } from './shapes';
import { things } from './things';
import { lampsOfWindows } from './walls';
import { water } from './water';
import { DECK, FLATS, POTS } from './where';
import { zone } from './zone';

const stands = lookOf(card.id, QUARTER, edge, zone), pale = (c: number): number => .5 + c * .5;
/** the boats one buys from: they rise and lean a little, by less than one sees at the wares, which stand still */
const hulls = () => { const turn = new THREE.Matrix4(), lean = new THREE.Matrix4(); return FLATS.map((f, k) => ({ shape: hull(f, k), at: (seconds: number, to: THREE.Matrix4) => to.makeTranslation(f[1], DECK + .008 * Math.sin(seconds * .8 + k * 1.9), f[2]).multiply(turn.makeRotationY(f[5] * Math.PI / 180)).multiply(lean.makeRotationZ(.006 * Math.sin(seconds * .6 + k * 2.3))) })); };
export async function load(o: Asked = { phone: false }): Promise<Looks> {
  const [made, swims] = await Promise.all([stands(o), things()]), lamps = made.lamps ?? [], low = lamps.filter((l) => l.at[1] < 69), windows = lampsOfWindows().map((l): Lamp => ({ ...l, colour: [...l.colour] as [number, number, number], reach: 8, kind: 'lamp' }));
  const steam = steamMesh(POTS.map(([x, y, z, much]) => ({ at: [x, y, z], high: 1.2 + .8 * much, wide: .24 + .1 * much, thick: 1.2 * much })), lamps.map((l) => ({ ...l, power: l.power * .35, colour: [pale(l.colour[0]), pale(l.colour[1]), pale(l.colour[2])] as [number, number, number] })), bakeNoise(), () => vec3(.08, .1, .12)); (steam.mesh as THREE.Object3D).name = 'steam'; let t = 0;
  return { ...made, ...(made.look && { look: { ...made.look, movers: [...made.look.movers ?? [], ...hulls()] } }), things: [...made.things ?? [], ...swims.things, water([...low, ...windows], o.phone), steam.mesh], draw(dt, eye) { t += dt; steam.time.value += Math.min(dt, .1); swims.draw(t); made.draw?.(dt, eye); } };
}
