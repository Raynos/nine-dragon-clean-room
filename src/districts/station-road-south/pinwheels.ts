// The paper pinwheels on the railing over the sea, fifty metres of them: who sells them has stuck the whole stock along the drop. The wind goes through them from one end to the other; and whoever runs
// along them takes them with him. By formula, in two draws; at rest they cost nothing but these.
import * as THREE from 'three/webgpu';
import type { Vec } from '../../core/hook';
import { hash2 } from '../../core/rng';
import { EDGE, on } from './plan';

/** metres along the street, first and last; how far apart; and how high over the paving their middles are */ export const WHEELS = { from: 7, to: 57, every: .8, high: 1.62 } as const;
export const COUNT = Math.floor((WHEELS.to - WHEELS.from) / WHEELS.every) + 1; const R = .15, COLOURS = [0xd8431f, 0xe9b23a, 0x3b8f97, 0xf1e7d0, 0xc23a6b, 0x5b8f3a] as const;
/** rad/s that the wind alone gives the one at `along`: a gust every 17 s, which runs down the railing at 12 m/s */
export function gust(along: number, t: number): number { const k = (((t - along / 12) % 17) + 17) % 17; return k < 5 ? 15 * Math.sin(Math.PI * k / 5) ** 2 : .5; }
/** rad/s that somebody gives it who passes so near (m) at that pace (m/s) */
export const swept = (far: number, pace: number): number => (far > 2.6 ? 0 : 5.5 * pace * (1 - far / 2.6) ** .5);

/** four folded sails, their front to +z, white: the tint is the wheel's own, with every other sail a little darker */
function sails(): THREE.BufferGeometry {
  const p: number[] = [], c: number[] = [], tri = (a: readonly number[], b: readonly number[], d: readonly number[], shade: number): void => { p.push(...a, ...b, ...d); for (let i = 0; i < 3; i++) c.push(shade, shade, shade); };
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2, at = (r: number, w: number, z: number): number[] => [Math.cos(a + w) * r * R, Math.sin(a + w) * r * R, z], M = [0, 0, .012]; tri(M, at(1, 0, 0), at(.72, .75, .035), i % 2 ? .72 : 1); tri(M, at(.72, .75, .035), at(.42, 1.25, .05), i % 2 ? .5 : .8); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.computeVertexNormals(); return g;
}
export interface Pinwheels { group: THREE.Group; draw(dt: number, him: Vec): void; end(): void }
export function pinwheels(): Pinwheels {
  const group = new THREE.Group(), shape = sails(), paper = new THREE.MeshStandardNodeMaterial({ vertexColors: true, roughness: .85, side: THREE.DoubleSide }), stick = new THREE.CylinderGeometry(.006, .006, .62, 5), cane = new THREE.MeshStandardNodeMaterial({ color: 0xb08a4e, roughness: .9 });
  const wheels = new THREE.InstancedMesh(shape, paper, COUNT), sticks = new THREE.InstancedMesh(stick, cane, COUNT), m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(0, 0, 0, 'YXZ'), p = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1), colour = new THREE.Color();
  group.name = 'the pinwheels on the railing'; wheels.castShadow = sticks.castShadow = true;
  const all = Array.from({ length: COUNT }, (_, i) => {
    const along = WHEELS.from + i * WHEELS.every, { at, turn } = on(along, EDGE), high = WHEELS.high + (hash2(i, 3) - .5) * .22, face = turn * Math.PI / 180 + Math.PI + (hash2(i, 5) - .5) * .5; wheels.setColorAt(i, colour.setHex(COLOURS[Math.floor(hash2(i, 7) * COLOURS.length)]!));
    q.setFromEuler(e.set(0, face, (hash2(i, 9) - .5) * .16)); sticks.setMatrixAt(i, m.compose(p.set(at[0], at[1] + high - .31, at[2]), q, one)); return { along, x: at[0] + Math.sin(face) * .03, y: at[1] + high, z: at[2] + Math.cos(face) * .03, face, turned: hash2(i, 11) * 6, runs: 0 };
  });
  group.add(wheels, sticks); let t = 0, was: Vec | null = null;
  const lay = (): void => { all.forEach((w, i) => { q.setFromEuler(e.set(0, w.face, w.turned)); wheels.setMatrixAt(i, m.compose(p.set(w.x, w.y, w.z), q, one)); }); wheels.instanceMatrix.needsUpdate = true; }; lay(); wheels.computeBoundingSphere(); sticks.computeBoundingSphere();
  return {
    group,
    draw(dt, him) {
      t += dt; const pace = was && dt > 0 ? Math.min(12, Math.hypot(him.x - was.x, him.z - was.z) / dt) : 0; was = { x: him.x, y: him.y, z: him.z };
      for (const w of all) { const to = Math.max(gust(w.along, t) * (.8 + .4 * hash2(w.along, 1)), swept(Math.hypot(him.x - w.x, him.z - w.z), pace)); w.runs += (to - w.runs) * Math.min(1, dt * (to > w.runs ? 6 : .7)); w.turned -= w.runs * dt; } lay();
    },
    end() { shape.dispose(); paper.dispose(); stick.dispose(); cane.dispose(); wheels.dispose(); sticks.dispose(); },
  };
}
