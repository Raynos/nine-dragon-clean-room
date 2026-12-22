// Real balconies on the walls one goes close by: the art catalogue's windows with cages, flower boxes and washing (../catalogue/balconies.ts)
// at the places that clothe() finds for them (its `spots`), in the towers' own light. Beyond FAR the plain boxes of clothe() do.
//
//   const hung = hang(spots, { air, page, kinds, place, far });  scene.add(hung.group);  hung.update(eye);      // `eye` in the spots' own metres
//
// Cost: two draws for each kind that is in reach (near by its full form, then the flat one), 1,600 to 2,700 triangles a near piece and 100 to 320 a flat one.
/* eslint-disable @typescript-eslint/no-explicit-any */
import * as THREE from 'three/webgpu';
import { Fn, normalGeometry, normalLocal, varying } from 'three/tsl';
import { attribute, float, mix, positionGeometry, positionWorld, step, texture, uv, vec3 } from '../tsl';
import type { Balconies, BalconyName } from '../catalogue/balconies';
import type { Spot } from './clothe';
import { falling, type Air } from './paint';

type N = any;
/** from here the full form, up to here the flat one (m) */
const CLOSE = 12, FAR = 34;
export interface Hung { group: THREE.Group; /** which of them are near enough just now; cheap to call each picture, it only works after each metre */ update(eye: { x: number; y: number; z: number }, /** after how many metres of z it all comes again */ round?: number): void }
export function hang(spots: readonly Spot[], { air, page, kinds, place, far }: Balconies & { air: Air; place: (at: N, own: N) => N; far: (colour: N) => N }): Hung {
  const group = new THREE.Group(), material = (): THREE.Material => {
    const m = new THREE.MeshBasicNodeMaterial({ fog: false, side: THREE.DoubleSide }), A: N = attribute('iAt', 'vec4'), T: N = attribute('iTurn', 'vec4'), P: N = varying(attribute('paint', 'vec4')), round = (v: N): N => vec3(v.x.mul(T.x).sub(v.z.mul(T.y)), v.y, v.x.mul(T.y).add(v.z.mul(T.x)));
    m.positionNode = (Fn as N)(() => { (normalLocal as N).assign(round(normalGeometry)); return place(A, round(positionGeometry)); })(); const out: N = (varying(round(normalGeometry)) as N).normalize(), on: N = varying(A.w), dye: N = varying(attribute('iHue', 'vec3')), stuff: N = (texture(page, uv()) as N).rgb.mul(P.xyz);
    // (a window with somebody at home shines through its curtain: that's what isn't concrete, cloth or tin)
    m.colorNode = far(stuff.mul(mix(vec3(1), dye, P.w)).mul(0.7).mul(falling(air, out, (positionWorld as N).y)).add(stuff.mul(vec3(1, 0.62, 0.32)).mul(step(0.5, on)).mul(float(1).sub(P.w)).mul(air.power).mul(0.9))); return m;
  };
  const sets = (Object.keys(kinds) as BalconyName[]).flatMap((name) => { const own = spots.filter((s) => s.what === name); if (!own.length) return []; const m = material(); return (['near', 'flat'] as const).map((form) => {
    const from = kinds[name][form], g = new THREE.InstancedBufferGeometry(), n = own.length, at = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4), turn = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4), hue = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3);
    g.index = from.index; for (const k of ['position', 'normal', 'uv', 'paint']) g.setAttribute(k, from.attributes[k]); g.setAttribute('iAt', at); g.setAttribute('iTurn', turn); g.setAttribute('iHue', hue); g.instanceCount = 0;
    const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.visible = false; mesh.name = `${name} ${form}`; group.add(mesh); return { own, form, g, at, turn, hue, mesh };
  }); });
  group.name = 'balconies'; let x = Infinity, y = 0, z = 0;
  return { group, update(eye, again) {
    if (Math.hypot(eye.x - x, eye.y - y, eye.z - z) < 1) return; x = eye.x; y = eye.y; z = eye.z;
    for (const s of sets) {
      let n = 0; for (const p of s.own) { let dz = p.z - z; if (again) dz -= Math.round(dz / again) * again; const d = Math.hypot(p.x - x, p.y - y, dz); if (s.form === 'near' ? d >= CLOSE : d < CLOSE || d > FAR) continue; s.at.setXYZW(n, p.x, p.y, p.z, p.lit ? 1 : 0); s.turn.setXYZW(n, Math.cos(p.yaw), Math.sin(p.yaw), 0, 0); s.hue.setXYZ(n, ...p.hue as [number, number, number]); n++; }
      s.g.instanceCount = n; s.mesh.visible = n > 0; for (const a of [s.at, s.turn, s.hue]) a.needsUpdate = true;
    }
  } };
}
