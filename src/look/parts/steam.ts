// Steam from pots and drains (part of W in the look budget): soft cards that rise, widen and thin out, torn by the shared
// noise. Every puff of a place is in one draw. It takes its colour from the lamps beside it when it is made, so a pink sign
// makes pink steam at no cost while playing.
import * as THREE from 'three/webgpu';
import { Fn, attribute, cameraPosition, float, fract, length, mix, modelWorldMatrixInverse, normalize, positionGeometry, positionWorld, sin, smoothstep, texture, uniform, uv, vec2, vec3, vec4 } from '../tsl';
import type { Lamp, V3 } from './shape';

/* eslint-disable @typescript-eslint/no-explicit-any */
type N = any;

export interface Steam { at: V3; /** metres it rises */ high: number; /** how wide its foot is */ wide: number; /** 0 to 1 */ thick: number }

/** The light that reaches a place in the air from the lamps round it. Lamps in rooms hang under shades, so above them it is
 * nearly dark, and only the signs colour what rises there. Nothing else stands in the way. */
export function litBy(lamps: readonly Lamp[], [x, y, z]: V3): [number, number, number] {
  const sum: [number, number, number] = [0, 0, 0];
  for (const l of lamps) { const d = Math.hypot(l.at[0] - x, l.at[1] - y, l.at[2] - z); if (d > l.reach) continue; const k = l.power / Math.max(d * d, .6) * (1 - (d / l.reach) ** 4) ** 2 * (l.kind === 'room' && y > l.at[1] ? .06 : 1); for (let c = 0; c < 3; c++) sum[c] += l.colour[c] * k; }
  return sum;
}

const PUFFS = 7;
export function steamMesh(places: readonly Steam[], lamps: readonly Lamp[], noise: THREE.Texture, /** TSL: the sky's own light at a place, if the page knows it */ sky?: (p: N) => N, /** TSL: how much of the lamps' power there is at a place: steam goes dark with the signs beside it */ power?: (p: N) => N): { mesh: THREE.Mesh; time: N } {
  const n = places.length * PUFFS, at = new Float32Array(n * 4), how = new Float32Array(n * 4), low = new Float32Array(n * 3), top = new Float32Array(n * 3);
  // The positions in the vertex buffer describe one card at the origin.
  // Bound the whole rise instead. At full size a corner reaches 1.2 widths
  // sideways and 1.5 high, with another .35 sideways for the drifting centre.
  const room = new THREE.Box3(), point = new THREE.Vector3();
  places.forEach((s, i) => { const a = litBy(lamps, s.at), b = litBy(lamps, [s.at[0], s.at[1] + s.high * .8, s.at[2]]);
    const [x, y, z] = s.at, edge = Math.abs(s.wide) * 1.55 + .01;
    room.expandByPoint(point.set(x - edge, y + Math.min(0, s.high) - edge, z - edge));
    room.expandByPoint(point.set(x + edge + .25, y + Math.max(0, s.high) + edge, z + edge));
    for (let k = 0; k < PUFFS; k++) { const q = i * PUFFS + k; at.set([...s.at, k / PUFFS], q * 4); how.set([s.high, s.wide, s.thick, (i * 7.31 + k * 3.17) % 1], q * 4); low.set(a, q * 3); top.set(b, q * 3); } });
  const g = new THREE.InstancedBufferGeometry(); g.instanceCount = n;
  g.setAttribute('position', new THREE.Float32BufferAttribute([-.5, -.5, 0, .5, -.5, 0, .5, .5, 0, -.5, .5, 0], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2)); g.setIndex([0, 1, 2, 0, 2, 3]);
  g.setAttribute('aAt', new THREE.InstancedBufferAttribute(at, 4)); g.setAttribute('aHow', new THREE.InstancedBufferAttribute(how, 4)); g.setAttribute('aLow', new THREE.InstancedBufferAttribute(low, 3)); g.setAttribute('aTop', new THREE.InstancedBufferAttribute(top, 3));
  const time = uniform(0), A: N = attribute('aAt', 'vec4'), H: N = attribute('aHow', 'vec4'), age: N = fract(A.w.add(time.mul(.16).mul(H.w.mul(.4).add(.8))));
  const mat = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide }); mat.name = 'Steam';
  const lean: N = vec3(sin(age.mul(5).add(H.w.mul(40))), 0, sin(age.mul(4).add(H.w.mul(71)))).mul(age).mul(H.y).mul(.35), P: N = A.xyz.add(vec3(age.mul(.25), age.mul(H.x), 0)).add(lean);
  // (told in its own metres: a room that hangs somewhere in the city is moved as a whole, and its cards faced a place that isn't the lens)
  const eye: N = modelWorldMatrixInverse.mul(vec4(cameraPosition, 1)).xyz, to: N = normalize(eye.sub(P)), right: N = normalize(vec3(to.z, 0, to.x.negate())), size: N = H.y.mul(mix(float(.8), float(2.4), age));
  mat.positionNode = P.add(right.mul(positionGeometry.x).mul(size)).add(vec3(0, 1, 0).mul(positionGeometry.y).mul(size).mul(1.25));
  const from: N = uv().sub(.5), torn: N = texture(noise, uv().mul(.34).add(vec2(H.w.mul(7), age.mul(-.35).add(H.w)))).g, fine: N = texture(noise, uv().mul(.9).add(vec2(H.w, age.mul(-.6)))).r;
  const round: N = smoothstep(.5, .08, length(from)), body: N = smoothstep(.36, .74, torn.mul(.65).add(fine.mul(.35)).add(round.mul(.16)));
  // (what is close to the eye fades, or a card fills the picture)
  mat.opacityNode = round.mul(body).mul(smoothstep(0, .14, age)).mul(smoothstep(1, .35, age)).mul(H.z).mul(smoothstep(.4, 1.6, positionWorld.distance(cameraPosition)));
  mat.colorNode = mix(attribute('aLow', 'vec3'), attribute('aTop', 'vec3').mul(2.2), smoothstep(.05, .45, age)).mul(power ? Fn(() => power(P).mul(.055))().toVertexStage() : .055).add(sky ? Fn(() => sky(P))().toVertexStage() : vec3(.006, .008, .011));
  g.boundingBox = room;
  g.boundingSphere = room.getBoundingSphere(new THREE.Sphere());
  const mesh = new THREE.Mesh(g, mat); mesh.renderOrder = 4; mesh.name = 'Steam';
  return { mesh, time };
}
