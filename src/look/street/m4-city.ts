// The city behind mission 4's street and its roof, by day. It stands on src/look/towers.
//
//   things.push(...cityBehind());
import * as THREE from 'three/webgpu';
import { uniform } from 'three/tsl';
import { glideAt } from '../../one/m4/ward';
import { hourAt, toSun } from '../light/hours';
import { dice } from '../stand/street';
import { FRONTS, HOMES, type P3, type Piece } from '../towers/clothe';

/** Towers on all sides of the street and of the roof: nobody knows where this city ends. One draw, made by formula, and nothing one can walk on. Empty without a browser. */
export function cityBehind(clock = 14.5, bearing?: number): THREE.Object3D[] {
  if (typeof document === 'undefined') return []; const g = new THREE.Group(); g.name = 'CityBehind';
  void Promise.all([import('../towers/mesh'), import('../towers/clothe')]).then(([{ towers }, { clothe }]) => {
    const line = [-20, 0, 34, 68, 102, 130].map((z): readonly [number, number, number] => [0, z < 1 ? 31.7 : glideAt(z) + 1, z]), all = skyline(), h = { ...hourAt(clock), ...(bearing === undefined ? {} : { bearing }) }, v = (c: readonly number[], k: number) => uniform(new THREE.Vector3(c[0]! * k, c[1]! * k, c[2]! * k)), /* (mesh.ts halves every wall's colour) */ k = 2 / Math.PI;
    // (the sun's light goes back and forth between pale walls: a good part of it comes from below)
    g.add(towers([...all, ...clothe(all, line, { near: 60, reach: 130, clear: 12, seed: 'm4' })], { line, place: (at, own) => own.add(at.xyz), far: (c) => c, air: { lit: uniform(.12), power: uniform(.25), sky: v(h.sky, k), ground: v(h.sun, .11 * k), sun: v(h.sun, k), way: v(toSun(h), 1), rim: uniform(14) } }));
  }); return [g];
}
/** The blocks of that city. Low houses stand close behind the street's own, towers behind those, and a hillside of them where the street ends */
export function skyline(): Piece[] {
  const r = dice(909), out: Piece[] = [], hue = (): P3 => FRONTS[Math.floor(r() * FRONTS.length)]!, tower = (x: number, z: number, wide: number, deep: number, high: number, foot = -40): void => {
    // two or three boxes on each other, none quite above the one below
    const n = high > 34 ? 3 : 2, yaw = (r() - .5) * .16; let y = foot, w = wide / 2, d = deep / 2; const c = hue();
    for (let i = 0; i < n; i++) { const top = foot + (high - foot) * (i === n - 1 ? 1 : (i + 1) / n + (r() - .5) * .12); out.push({ x: x + (r() - .5) * 1.6 * i, y: (y + top) / 2, z: z + (r() - .5) * 1.6 * i, hx: w, hy: (top - y) / 2, hz: d, kind: HOMES, yaw, hue: i && r() < .4 ? hue() : c }); y = top; w *= .8 + r() * .16; d *= .8 + r() * .16; }
  };
  for (const side of [-1, 1]) {
    for (let z = -28, i = 0; z < 160; i++) { const long = 10 + r() * 5; tower(side * (22 + r() * 3), z + long / 2, 14, long - .4, 12 + r() * 12 + (z < 30 ? 6 : 0), -6); z += long; }
    for (const [x, low, high, step] of [[46, 24, 62, 17], [78, 34, 92, 24], [122, 44, 130, 34], [186, 60, 170, 46]] as const) for (let z = -170 + r() * step; z < 330; z += step * (.85 + r() * .4)) if (r() < .86) tower(side * (x + (r() - .5) * step * .5), z, step * (.6 + r() * .22), step * (.6 + r() * .22), low + r() * r() * (high - low));
  }
  // behind the theatre there is a drop first, and across it the next wall of the city
  for (const [z, low, high, step] of [[-58, 14, 74, 15], [-88, 30, 104, 20], [-134, 50, 150, 30]] as const) for (let x = -38 + r() * 6; x < 40; x += step * (.8 + r() * .35)) tower(x, z + (r() - .5) * 9, step * .78, step * .7, low + r() * (high - low));
  // and past the hall the city climbs
  for (const [z, low, high, step] of [[168, 14, 34, 15], [196, 26, 62, 19], [236, 44, 100, 26], [300, 70, 170, 38]] as const) for (let x = -44 + r() * 8; x < 46; x += step * (.8 + r() * .3)) tower(x, z + (r() - .5) * 8, step * .8, step * .7, low + r() * (high - low));
  return out;
}
