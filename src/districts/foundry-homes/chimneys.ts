// The Foundry's three chimneys and their smoke. One sees them from all over the city, so they are not in the street's own look, which goes when he is 130 m away: the look that is always there has them
// (src/zone/city/gates.ts).
import type * as THREE from 'three/webgpu';
import { bakeNoise } from '../../look/noise';
import { Shape, type Lamp } from '../../look/parts/shape';
import { steamMesh } from '../../look/parts/steam';
import { STANDS } from './card';
import { CHIMNEYS, FURNACE } from './where';
import { GLOW, IRON, SOOT } from './works';

/** round, of sooty brick with iron bands, thinner towards its top */
function chimney(s: Shape, [x, z, r, top]: (typeof CHIMNEYS)[number]): void {
  const foot = FURNACE.y0, n = 7, wide = (k: number): number => r * (1 - .34 * k); for (let i = 0; i < n; i++) { const a = foot + (top - foot) * i / n, b = foot + (top - foot) * (i + 1) / n; s.tube([[x, a, z], [x, b, z]], wide((i + .5) / n), SOOT, 14); s.tube([[x, b - .22, z], [x, b + .06, z]], wide((i + .5) / n) + .1, IRON, 14, true); }
  s.tube([[x, top - .1, z], [x, top + .8, z]], wide(1) + .22, SOOT, 14); s.tube([[x, top + .3, z], [x, top + .5, z]], wide(1), GLOW, 14, true);
  // (rungs up its side)
  for (let y = foot + 1; y < top - 1; y += 1.5) s.box([x + r * .7, y, z - .2], [x + r + .12, y + .04, z + .2], IRON);
}
export interface Tall { shapes: Record<string, Shape>; things: THREE.Object3D[]; draw(dt: number): void }
/** null as long as the street is shut: nobody shall see what he can't walk to */
export function tall(open: boolean = STANDS): Tall | null {
  if (!open) return null; const s = new Shape(); for (const c of CHIMNEYS) chimney(s, c); if (typeof document === 'undefined') return { shapes: { chimneys: s }, things: [], draw: () => undefined };
  // (red from the fire under it, and grey where it leaves it)
  const red: Lamp[] = CHIMNEYS.map(([x, z, r, top]) => ({ at: [x, top - 1, z], colour: [1, .34, .12], power: 520 * r, reach: 44, kind: 'sign' }));
  const smoke = steamMesh(CHIMNEYS.flatMap(([x, z, r, top], i) => [{ at: [x, top + .6, z] as const, high: 34 + 7 * i, wide: r * 4.2, thick: 1 }, { at: [x + .4, top + 2, z + .3] as const, high: 46 + 6 * i, wide: r * 5.6, thick: .8 }]), red, bakeNoise()); smoke.mesh.name = 'the Foundry\'s smoke';
  return { shapes: { chimneys: s }, things: [smoke.mesh], draw(dt) { (smoke.time as { value: number }).value += dt * .45; } };
}
