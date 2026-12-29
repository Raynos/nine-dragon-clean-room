// The street over the white door and the crown as the city calls them when he comes near (src/zone/city/district.ts). What stands still is in shapes.ts; here is what steams, and what breathes with the wards.
import * as THREE from 'three/webgpu';
import { STREET } from '../../kit/breath';
import { glowAt } from '../../zone/neighbourhood/white-wards/breath';
import { bakeNoise } from '../../look/noise';
import type { Shape } from '../../look/parts/shape';
import { steamMesh } from '../../look/parts/steam';
import type { Asked, Looks } from '../../zone/city/district';
import { cut, shapesOf } from '../../zone/city/shapes';
import { card } from './card';
import { props } from './props';
import { AT, STEAMS, on } from './where';
import { zone } from './zone';

/** as in ../white-wards/look.ts: their glass and their tubes go on here */
const LIGHTS = { 'ring-air': { colour: [.5, 1, .82], power: .85, deep: .7 }, 'ring-cold': { colour: [.8, .94, 1], power: 2.3, deep: .3 } } as const;
export async function load({ phone }: Pick<Asked, 'phone'>): Promise<Looks> {
  const [{ prints: _, look, ...drawn }, put] = await Promise.all([shapesOf(card.id, { phone }), props()]), shapes: Record<string, Shape> = { ...look.shapes }, things: THREE.Object3D[] = [...put], lit: { m: THREE.MeshBasicNodeMaterial; of: (typeof LIGHTS)[keyof typeof LIGHTS] }[] = [];
  for (const [name, of] of Object.entries(LIGHTS)) { const s = shapes[name], m = new THREE.MeshBasicNodeMaterial(); delete shapes[name]; m.name = name; lit.push({ m, of }); if (s?.triangles) for (const g of cut(s, 200)) { const q = new THREE.Mesh(g, m); q.name = name; q.castShadow = false; things.push(q); } }
  // (the beat itself is the wards': without them the light stands still)
  const shine = (): void => { for (const { m, of: { colour: [r, g, b], power, deep } } of lit) m.color.setRGB(r, g, b).multiplyScalar(power * (1 - deep * (1 - glowAt(STREET.swell)))); }; shine();
  const steam = typeof document === 'undefined' ? null : steamMesh(STEAMS.filter((_q, i) => !phone || i % 2 === 0).map(([bay, x, y, z, wide]) => ({ at: on(bay, x, y, z), high: wide > .3 ? 2.6 : 1.1, wide, thick: wide > .3 ? .55 : .5 })), drawn.lamps ?? [], bakeNoise()); if (steam) things.push(steam.mesh);
  return { ...drawn, at: AT, look: { ...look, shapes }, things, zone, draw(dt) { shine(); if (steam) steam.time.value += dt; } };
}
