// The two strands of the lantern car, in one mesh of their own. Whoever looks down from over the roof has the lens close to them, and the thick one lay across the whole picture as a beam: there they
// are left out round the lens, thinning out in grains.
import * as THREE from 'three/webgpu';
import { cameraPosition, float, fract, positionWorld, screenCoordinate, smoothstep, uniform, vec2 } from 'three/tsl';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { on } from '../mill-roofs/plan';
import { CABIN, LINE, ROW, TEA } from './where';

/** m from the lens: nothing of them up to here, and all of them from there on */
const GONE = 9, WHOLE = 26;
export function rope(): { mesh: THREE.Mesh; /** the lens is over the roof */ clears(yes: boolean): void; end(): void } {
  const { cable, sill } = CABIN, ends = [on(ROW, 0, sill + .1, cable + .12), on(TEA, 0, -sill - .1, cable + .12)] as const, [ox, , oz] = on({ ...ROW, x: 0, z: 0 }, .34, 0);
  const run = [ends[0], ...LINE.map(({ x, y, z }) => [x, y + cable + .02, z] as const), ends[1]], strand = (r: number, x = 0, y = 0, z = 0): THREE.BufferGeometry => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(run.map((p) => new THREE.Vector3(p[0] + x, p[1] + y, p[2] + z)), false, 'centripetal'), 220, r, 6);
  const geometry = mergeGeometries([strand(.042), strand(.02, ox, .38, oz)]), material = new THREE.MeshStandardNodeMaterial({ color: 0x2a2a2c, roughness: .5, metalness: .7 }), clear = uniform(0);
  const spot = screenCoordinate.xy.floor(), grain = fract(float(52.9829189).mul(fract(spot.dot(vec2(.06711056, .00583715))))); material.maskNode = smoothstep(GONE, WHOLE, positionWorld.distance(cameraPosition)).add(float(1).sub(clear)).greaterThan(grain.mul(.98).add(.01));
  const mesh = new THREE.Mesh(geometry, material); mesh.name = 'the lantern car\'s ropes'; mesh.frustumCulled = false;
  return { mesh, clears(yes) { clear.value = yes ? 1 : 0; }, end() { geometry.dispose(); material.dispose(); } };
}
