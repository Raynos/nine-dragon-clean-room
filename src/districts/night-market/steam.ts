// Steam over the pots of the market: the noodle cart, the dumplings, the steamer shelf, the roast shop and the shop beside it. The game's own steam
// (look/parts/steam.ts), which takes its colour from the lamps beside it. It turns its puffs to the lens in the world's metres, so it is laid out in those.
// Behind it are lit shops: in their own yellow, and as thin as steam in a dark street, nobody saw it. So it is thicker here, and whiter than its lamps.
import type * as THREE from 'three/webgpu';
import { bakeNoise } from '../../look/noise';
import { steamMesh, type Steam as Puffs } from '../../look/parts/steam';
import type { Lamp, V3 } from '../../look/parts/shape';
import { STEAMS } from '../../night/loud';
import { X, Z } from '../../night/parts';
import { vec3 } from '../../look/tsl';

/** where it rises, in the hall's own metres, and how much of it, 0 to 1 */
export const POTS: readonly { at: V3; much: number }[] = [
  { at: [9.35, 1.15, 6.3], much: 1 }, { at: [11.93, 1.2, 6.3], much: .9 }, { at: [10.63, 1.35, -4.35], much: .75 }, { at: [-4.15, 1.35, 4.6], much: .8 }, { at: [-4.15, 1.35, -4.5], much: .65 },
  // the kitchen on the square in the north (src/night/life.ts, KITCHEN), and its tower of steamers
  { at: [-33, 1.15, -24.4], much: .45 }, { at: [-31.5, 1.15, -24.4], much: .55 }, { at: [-30, 1.15, -24.4], much: .45 }, { at: [-28.6, 1.75, -24.4], much: .35 },
  // the five kitchens, and a pan here and there (src/night/loud.ts)
  ...STEAMS.map(([x, y, z, much]) => ({ at: [X(x), y, Z(z)] as V3, much })),
];

const white = (c: number): number => .55 + c * .45;

export class Steam {
  readonly mesh: THREE.Mesh; private readonly time: { value: number }; private readonly noise = bakeNoise();
  constructor(lamps: readonly Lamp[], { x, y, z }: { x: number; y: number; z: number }) {
    const there = ([a, b, c]: V3): V3 => [a + x, b + y, c + z], puffs: Puffs[] = POTS.map(({ at, much }) => ({ at: there(at), high: 1.4 + .7 * much, wide: .26 + .1 * much, thick: 1.4 * much }));
    const { mesh, time } = steamMesh(puffs, lamps.map((l) => ({ ...l, at: there(l.at), power: l.power * .3, colour: [white(l.colour[0]), white(l.colour[1]), white(l.colour[2])] })), this.noise, () => vec3(.1, .125, .165));
    this.mesh = mesh; this.time = time; mesh.name = 'steam'; mesh.position.set(-x, -y, -z);
  }
  draw(dt: number): void { this.time.value += Math.min(dt, .1); }
  dispose(): void { this.mesh.geometry.dispose(); (this.mesh.material as THREE.Material).dispose(); this.noise.dispose(); }
}
