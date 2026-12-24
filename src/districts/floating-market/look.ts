// What the floating market looks like: what the worker made (make.ts), the wares and the boats that swim (things.ts), steam over the pots, and the green water in which all its low lamps lie.
import * as THREE from 'three/webgpu';
import { bakeNoise } from '../../look/noise';
import { steamMesh } from '../../look/parts/steam';
import { vec3 } from '../../look/tsl';
import type { Asked, Looks } from '../../zone/city/district';
import { lookOf } from '../quarter-look';
import { card } from './card';
import { ferry } from './ferry';
import { hull, lampsOfFlats } from './flats';
import { hung } from './make';
import { QUARTER } from './plan';
import { edge } from './shapes';
import { things } from './things';
import { lampsOfWindows } from './walls';
import { water, type Lying } from './water';
import { DECK, FLATS, POTS } from './where';
import { zone } from './zone';

const stands = lookOf(card.id, QUARTER, edge, zone), pale = (c: number): number => .5 + c * .5;
/** the boats one buys from: they rise and lean a little, by less than one sees at the wares, which stand still */
const hulls = () => { const turn = new THREE.Matrix4(), lean = new THREE.Matrix4(); return FLATS.map((f, k) => ({ shape: hull(f, k), at: (seconds: number, to: THREE.Matrix4) => to.makeTranslation(f[1], DECK + .008 * Math.sin(seconds * .8 + k * 1.9), f[2]).multiply(turn.makeRotationY(f[5] * Math.PI / 180)).multiply(lean.makeRotationZ(.006 * Math.sin(seconds * .6 + k * 2.3))) })); };
export async function load(o: Asked = { phone: false }): Promise<Looks> {
  const raft = ferry(), [made, swims] = await Promise.all([stands(o), things()]), lamps = made.lamps ?? [], all = hung(), /* (every second one on a cord: 0.8 m apart their trails ran into one another) */ own = [...all, ...lampsOfFlats()], lies = [...all.filter((_, i) => i % 2 === 0), ...lampsOfFlats()], low: Lying[] = [...lamps.filter((l) => l.at[1] < 69 && l.kind !== 'room' && !own.some(({ at }) => Math.hypot(at[0] - l.at[0], at[1] - l.at[1], at[2] - l.at[2]) < .6)), ...lies.map((l) => ({ ...l, power: 12 })), ...lampsOfWindows().filter((l) => l.at[1] < 66), { at: raft.lantern.at, colour: raft.lantern.colour, power: 14, swims: true }];
  const steam = steamMesh(POTS.map(([x, y, z, much]) => ({ at: [x, y, z], high: 1 + .5 * much, wide: .2 + .06 * much, thick: .6 * much })), lamps.map((l) => ({ ...l, power: l.power * .35, colour: [pale(l.colour[0]), pale(l.colour[1]), pale(l.colour[2])] as [number, number, number] })), bakeNoise(), () => vec3(.08, .1, .12)); (steam.mesh as THREE.Object3D).name = 'steam'; let t = 0;
  return { ...made, ...(made.look && { look: { ...made.look, movers: [...made.look.movers ?? [], ...hulls(), ...raft.movers] } }), things: [...made.things ?? [], ...swims.things, water(low, o.phone), steam.mesh], lamps: [...lamps, raft.lantern], carries(hands) { made.carries?.(hands); hands.carry(lamps.length, ...raft.lantern.at); }, begin: async (game) => raft.begin(game), draw(dt, eye) { t += dt; steam.time.value += Math.min(dt, .1); swims.draw(t); made.draw?.(dt, eye); } };
}
