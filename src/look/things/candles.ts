// Candles that people keep on their counters for when the power fails: a stump on a tin saucer, and that on an upturned bowl, so that it stands over the wares. The flame is there all the time, without size and without light, and
// grows when somebody lights it: so nothing new comes into the picture with the cut, and no shader is made for it. One mesh for all of a district.
import * as THREE from 'three/webgpu';
import { attribute, positionLocal, sin, time, uniform, vec3 } from 'three/tsl';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Lamp } from '../parts/shape';

/* eslint-disable @typescript-eslint/no-explicit-any */
type N = any;
type Spot = readonly [number, number, number];
/** m: the stump, its saucer, the flame */
const WAX = { high: 0.1, wide: 0.03 }, TIN = 0.062, BOWL = 0.12, FIRE = { high: 0.11, wide: 0.024 };
/** its light: a small one, that shows a counter and the faces behind it */
export const candleLamps = (at: readonly Spot[]): Lamp[] => at.map(([x, y, z]) => ({ at: [x, y + BOWL + WAX.high + 0.24, z], colour: [1, 0.55, 0.2], power: 19, reach: 8.5, kind: 'lamp' }));

export interface Candles { mesh: THREE.Mesh; /** 0 out, 1 burning */ burn(much: number): void; dispose(): void }
export function candles(at: readonly Spot[]): Candles {
  const parts = at.flatMap(([x, foot, z], i) => {
    const y = foot + BOWL;
    const of = (g: THREE.BufferGeometry, up: number, colour: Spot, fire: number): THREE.BufferGeometry => {
      const n = g.attributes.position!.count, fill = (v: readonly number[]): THREE.BufferAttribute => new THREE.BufferAttribute(Float32Array.from({ length: n * v.length }, (_, k) => v[k % v.length]!), v.length);
      g.translate(x, y + up, z); g.deleteAttribute('uv'); g.setAttribute('aWax', fill(colour)); g.setAttribute('aFire', fill([x, y + WAX.high, z, fire * (1 + i * 1.7)])); return g;
    };
    // (no two are burnt down equally far)
    const low = 0.035 * ((i * 0.618) % 1), stump = new THREE.CylinderGeometry(WAX.wide * 0.92, WAX.wide, WAX.high + low, 8), flame = new THREE.LatheGeometry([[0, 0], [FIRE.wide, FIRE.high * 0.28], [FIRE.wide * 0.62, FIRE.high * 0.62], [0, FIRE.high]].map(([r, h]) => new THREE.Vector2(r, h)), 7);
    return [of(new THREE.CylinderGeometry(0.042, 0.082, BOWL, 14), -BOWL / 2, i % 3 ? [0.55, 0.57, 0.52] : [0.16, 0.26, 0.38], 0), of(new THREE.CylinderGeometry(TIN, TIN * 0.8, 0.014, 12), 0.007, [0.3, 0.3, 0.31], 0), of(stump, (WAX.high - low) / 2, [0.82, 0.74, 0.58], 0), of(flame, WAX.high + 0.008, [0, 0, 0], 1)];
  });
  const lit = uniform(0), fire: N = attribute('aFire', 'vec4'), is: N = fire.w.min(1), beat: N = fire.w, m = new THREE.MeshStandardNodeMaterial({ roughness: 0.6, metalness: 0 });
  const waver: N = sin((time as N).mul(7.3).add(beat.mul(2.1))).mul(0.12).add(sin((time as N).mul(17.9).add(beat.mul(5.3))).mul(0.07)).add(0.93), lean: N = sin((time as N).mul(2.7).add(beat.mul(3.7))).mul(0.16), up: N = (positionLocal as N).sub(fire.xyz), size: N = (lit as N).mul(waver);
  m.name = 'candles'; m.colorNode = attribute('aWax', 'vec3');
  m.positionNode = (positionLocal as N).add(up.mul(size.sub(1)).add(vec3(up.y.mul(lean).mul(size), 0, 0)).mul(is));
  m.emissiveNode = vec3(1, 0.5, 0.15).mul(is).mul(lit).mul(26);
  const mesh = new THREE.Mesh(mergeGeometries(parts), m); for (const p of parts) p.dispose(); mesh.name = 'candles'; mesh.castShadow = false; mesh.receiveShadow = true;
  return { mesh, burn(much) { lit.value = much; }, dispose() { mesh.geometry.dispose(); m.dispose(); } };
}
