// What falls through the open hatch of the first car, so that he sees the way out before he reads of it: the evening's cold light in a cabin of warm
// lamps, a pale patch on the boards under it, and the last of the rain, dripping off the rim. It shines by itself and lights nothing: no lamp is made for it.
// One box, one square and one bundle of drops: three draws, about 90 triangles, all built with the car. Lens in the box: it fades away.
import * as THREE from 'three/webgpu';
import { Fn, attribute, cameraPosition, clamp, float, fract, max, min, mix, modelWorldMatrixInverse, sin, smoothstep, uniform, uv, vec3, vec4 } from '../look/tsl';
import { positionLocal } from 'three/tsl';
import { Rng } from '../core/rng';
import { CABLE_CAR, HATCH } from '../move/cars';

/* eslint-disable @typescript-eslint/no-explicit-any */
type N = any;
/** the shaft: half as wide as this under the ceiling and on the floor, and how high (m); how many drops */
const TOP = HATCH.half - 0.02, FOOT = 0.92, HIGH = CABLE_CAR.roof - 0.3, DROPS = 22, STEPS = 7;
export interface HatchLight { readonly group: THREE.Group; /** `on`: 0 to 1, how much of it there is */ draw(dt: number, on: number, rain?: number): void }

export function hatchLight(): HatchLight {
  const group = new THREE.Group(), on = uniform(0.2), rain = uniform(0), time = uniform(0), colour = uniform(new THREE.Color(0.42, 0.6, 1)); group.name = 'hatch light'; group.position.set(HATCH.x, 0, HATCH.z);
  const air = (o: Partial<THREE.MeshBasicNodeMaterial>): THREE.MeshBasicNodeMaterial => Object.assign(new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending }), o);
  // the light in the haze of the cabin: along the ray through the box, as much as there is of it
  const box = new THREE.BoxGeometry(2 * FOOT, HIGH, 2 * FOOT); box.translate(0, HIGH / 2, 0);
  const shaft = Fn(() => {
    const p: N = positionLocal, eye: N = modelWorldMatrixInverse.mul(vec4(cameraPosition, 1)).xyz, way: N = p.sub(eye).normalize().toVar(), safe: N = way.add(vec3(1e-4)), a: N = vec3(-FOOT, 0, -FOOT).sub(p).div(safe), b: N = vec3(FOOT, HIGH, FOOT).sub(p).div(safe), far: N = max(a, b), out: N = max(min(far.x, min(far.y, far.z)), 0).toVar(), sum: N = float(0).toVar();
    for (let i = 0; i < STEPS; i++) {
      const q: N = p.add(way.mul(out.mul((i + 0.5) / STEPS))), half: N = mix(float(FOOT), float(TOP), clamp(q.y.div(HIGH), 0, 1)), r: N = max(q.x.abs(), q.z.abs()).div(half), slow: N = sin(q.x.mul(5).add(time.mul(0.35)).add(q.y.mul(2.1))).mul(sin(q.z.mul(4.3).sub(time.mul(0.27)).add(q.y.mul(1.3)))).mul(0.22).add(0.86);
      sum.addAssign(smoothstep(1, 0.5, r).mul(slow).mul(mix(float(0.3), float(1), clamp(q.y.div(HIGH), 0, 1))));
    }
    const near: N = smoothstep(0.05, 1.1, max(eye.x.abs(), eye.z.abs()).sub(FOOT)); return colour.mul(sum.mul(out).div(STEPS).mul(0.115).mul(near).mul(on));
  });
  const lit = new THREE.Mesh(box, air({ colorNode: shaft() } as never)); lit.renderOrder = 6;
  // the patch on the boards
  const patch = new THREE.PlaneGeometry(2.5, 2.5); patch.rotateX(-Math.PI / 2); const at: N = (uv() as N).sub(0.5).abs().mul(2.5), edge: N = smoothstep(0.98, 0.55, max(at.x, at.y));
  const floor = new THREE.Mesh(patch, air({ colorNode: colour.mul(edge.mul(0.23).mul(on)) } as never)); floor.position.y = 0.022; floor.renderOrder = 5;
  // drops off the rim: each falls, and waits its own time for the next
  const r = new Rng('hatch'), pos: number[] = [], own: number[] = [], idx: number[] = [];
  for (let i = 0; i < DROPS; i++) { const along = r.range(-TOP, TOP), side = i % 4, x = side < 2 ? along : side === 2 ? TOP - 0.03 : 0.03 - TOP, z = side < 2 ? (side ? TOP - 0.03 : 0.03 - TOP) : along, k = r.next(), slow = r.range(0.75, 1.5), n = pos.length / 3; for (const [w, h] of [[-0.003, 0], [0.003, 0], [0.003, 0.12], [-0.003, 0.12]] as const) { pos.push(x + w, h, z + w); own.push(k, slow); } idx.push(n, n + 1, n + 2, n, n + 2, n + 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('drop', new THREE.Float32BufferAttribute(own, 2)); g.setIndex(idx);
  const drop: N = attribute('drop', 'vec2'), gone: N = fract(time.div(drop.y).add(drop.x)).mul(drop.y), falls: N = gone.mul(gone).mul(4.9), y: N = float(HIGH).sub(falls), there: N = smoothstep(0, 0.06, y);
  const drops = new THREE.Mesh(g, air({ side: THREE.DoubleSide, colorNode: vec3(0.55, 0.7, 1).mul(on).mul(rain).mul(1.5).mul(there) } as never)); (drops.material as any).positionNode = (positionLocal as N).add(vec3(0, max(y, 0), 0)); drops.renderOrder = 7; drops.frustumCulled = false;
  group.add(floor, lit, drops);
  return { group, draw(dt, much, wet = 1) { rain.value += (Math.min(1, wet) - rain.value) * (1 - Math.exp(-dt * (wet > rain.value ? 2.4 : .35))); time.value = (time.value + dt) % 600; on.value += (much - on.value) * Math.min(1, dt * 3); group.visible = on.value > 0.01; } };
}
