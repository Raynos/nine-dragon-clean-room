// A baked city behind a place of the missions (shipped.ts): one draw for each list, for each has lamps of its own. The sky is the page's own, and so is the haze, which lies over them (hazed.ts).
//
//   const city = await behind(url, list, { town: [0.55, 0.8], dark: [0, 0] }, 18.95);      // how many homes have a light, how far signs and shops are up; the clock
import * as THREE from 'three/webgpu';
import { uniform } from 'three/tsl';
import { hourAt } from '../light/hours';
import { hazed } from './hazed';
import { house } from './facades';
import { towersOf } from './mesh';
import { opened } from './shipped';

/** Empty where nobody looks, and where the file doesn't come: then the place stands without it */
export async function behind<K extends string>(url: string, list: Parameters<typeof opened<K>>[1], lamps: Readonly<Record<K, readonly [lit: number, power: number]>>, clock: number, sky = 1, /** the scene's haze lies over it; not where a page has one of its own */ haze = true): Promise<THREE.Object3D[]> {
  if (typeof document === 'undefined') return [];
  try {
    const all = await opened(url, list), h = hourAt(clock), k = 2 / Math.PI * sky, v = (c: readonly number[], by = k) => uniform(new THREE.Vector3(c[0] * by, c[1] * by, c[2] * by));
    return (Object.keys(lamps) as K[]).filter((id) => all[id]?.length /* (a list may be empty: no home there sleeps) */).map((id) => { const [lit, power] = lamps[id], m = towersOf(all[id], { place: (at, own) => own.add(at.xyz), far: (c) => c, air: { lit: uniform(lit), power: uniform(power), sky: v(h.sky), ground: v(h.sky, 0.3 * k), sun: v([0, 0, 0]), way: v([0, 1, 0], 1), rim: uniform(1e4) } }); m.name = `the city behind: ${id}`; return haze ? house(hazed(m)) : m; });
  } catch (e) { console.warn('no city behind this place:', e); return []; }
}
