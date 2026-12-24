// The barbers' striped poles: glass tubes with a light in them, turning. All of them are one instanced mesh.
import * as THREE from 'three/webgpu';
import { POLES, on, turnOf } from './where';

const HIGH = 1.15, R = .115, ROUND = 18, UP = 14, STRIPES: readonly (readonly [number, number, number])[] = [[1.5, .08, .1], [1.25, 1.2, 1.15], [.08, .3, 1.35], [1.25, 1.2, 1.15]];
/** a tube whose colour winds up it, and a chrome cap at both ends */
function tube(): THREE.BufferGeometry {
  const at: number[] = [], colour: number[] = [], index: number[] = [], quad = (p: (readonly [number, number, number])[], c: readonly [number, number, number]): void => { const n = at.length / 3; for (const q of p) { at.push(...q); colour.push(...c); } index.push(n, n + 1, n + 2, n, n + 2, n + 3); }, ring = (i: number, y: number, r: number): readonly [number, number, number] => [Math.cos(i / ROUND * Math.PI * 2) * r, y, -Math.sin(i / ROUND * Math.PI * 2) * r];
  // (each strip leans by one part of the round for each step up, so that the stripes have straight edges)
  for (let j = 0; j < UP; j++) for (let i = 0; i < ROUND; i++) quad([ring(i + j, j / UP * HIGH, R), ring(i + j + 1, j / UP * HIGH, R), ring(i + j + 2, (j + 1) / UP * HIGH, R), ring(i + j + 1, (j + 1) / UP * HIGH, R)], STRIPES[Math.floor(i / ROUND * 8) % 4]!);
  for (const [y0, y1, r0, r1] of [[-.1, 0, .13, .14], [HIGH, HIGH + .1, .14, .13], [HIGH + .1, HIGH + .22, .13, .02], [-.16, -.1, .04, .13]] as const) for (let i = 0; i < ROUND; i++) quad([ring(i, y0, r0), ring(i + 1, y0, r0), ring(i + 1, y1, r1), ring(i, y1, r1)], [.22, .23, .25]);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(colour, 3)); g.setIndex(index); g.computeVertexNormals(); return g;
}
export function poles(): { mesh: THREE.InstancedMesh; draw(dt: number): void } {
  const material = new THREE.MeshBasicNodeMaterial({ vertexColors: true }), mesh = new THREE.InstancedMesh(tube(), material, POLES.length), m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), one = new THREE.Vector3(1, 1, 1); material.name = mesh.name = 'ring-poles'; mesh.castShadow = false; mesh.frustumCulled = false; let turn = 0;
  const draw = (dt: number): void => { turn = (turn + dt * 1.5) % (Math.PI * 2); POLES.forEach(([bay, x], i) => { mesh.setMatrixAt(i, m.compose(new THREE.Vector3(...on(bay, x, 1.55, .26)), q.setFromAxisAngle(up, turn + i + turnOf(bay)), one)); }); mesh.instanceMatrix.needsUpdate = true; }; draw(0); return { mesh, draw };
}
