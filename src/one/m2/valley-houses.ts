// What one sees from the top of the wall, in the tower kit's own fronts (valley-bake.ts): three draws, for the streets where the power is gone have no lamp,
// and the New Tower has one in nearly every window. The haze and the sky are the page's own.
import * as THREE from 'three/webgpu';
import { uniform } from 'three/tsl';
import { hourAt } from '../../look/light/hours';
import { towersOf } from '../../look/towers/mesh';
import { opened } from '../../look/towers/shipped';
import bin from './valley/towers.bin?url';
import list from './valley/towers.json';

/** Empty where nobody looks: then the plain valley stands there (valley.ts) */
export async function valleyHouses(clock: number): Promise<THREE.Object3D[]> {
  if (typeof document === 'undefined') return [];
  try {
    const all = await opened(bin, list), h = hourAt(clock), k = 2 / Math.PI, v = (c: readonly number[], by = k) => uniform(new THREE.Vector3(c[0] * by, c[1] * by, c[2] * by));
    return (Object.keys(LAMPS) as (keyof typeof LAMPS)[]).map((id) => { const [lit, power] = LAMPS[id], m = towersOf(all[id], { place: (at, own) => own.add(at.xyz), far: (c) => c, air: { lit: uniform(lit), power: uniform(power), sky: v(h.sky), ground: v(h.sky, 0.3 * k), sun: v([0, 0, 0]), way: v([0, 1, 0], 1), rim: uniform(1e4) } }); m.name = `from the wall: ${id}`; return m; });
  } catch (e) { console.warn('the valley keeps its plain houses:', e); return []; }
}
/** how many homes have a light, and how far signs and shops are up */
const LAMPS = { town: [0.55, 0.8], dark: [0, 0], tower: [1.6, 1] } as const;
