// What burns on the last street when the lamps are out (mission 9): stubs that people have set on the ground by the gate, one that the laundry boy left on the quay,
// and one on a bag beyond the steel, a long way down, with people round it. Their light is there from the first picture on, dark, and only turned up and down.
import * as THREE from 'three/webgpu';
import type { Vec } from '../../core/hook';
import { STREET } from './place';

const V = (x: number, y: number, z: number): Vec => ({ x, y, z }), { foot, steel, rail } = STREET;
export const CANDLES = ['the candles at the gate', 'the candle on the balcony and on the quay', 'the candle beyond the steel'] as const, STUBS = 'candle stubs';
/** those by the gate; the second light: on the balcony, or on the quay below while he is at the gate; and the bag beyond the steel */
export const AT = { gate: V(-1.75, 0, 1.9), rail: V(-2.2, rail.y + 0.9, rail.z + 0.6), quay: V(2.2, foot.y, steel + 3.2), beyond: V(0.35, foot.y, steel - 3.9) } as const;
/** how bright */
const BRIGHT = { gate: 16, rail: 7, quay: 22, beyond: 15 } as const;

/** the outline of a bundle in a cloth, tied at the top: how wide at what height, both in parts of its height */
const BUNDLE = [[0, 0], [0.42, 0.01], [0.56, 0.12], [0.58, 0.3], [0.5, 0.52], [0.3, 0.7], [0.12, 0.78], [0.09, 0.83], [0.17, 0.92], [0.2, 1], [0.1, 0.97], [0, 0.93]] as const;
/** such a bundle, `h` high (m) */
export function bundle(h: number, colour: number): THREE.Mesh {
  const g = new THREE.LatheGeometry(new THREE.SplineCurve(BUNDLE.map(([r, y]) => new THREE.Vector2(r * h, y * h))).getPoints(40), 36), p = g.getAttribute('position');
  // (folds that run up to the knot, and not quite round)
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i), a = Math.atan2(z, x), up = p.getY(i) / h, f = 1 + (0.035 + 0.09 * Math.max(0, up - 0.45)) * Math.sin(a * 9 + 1.3 * Math.sin(a * 2)) + 0.05 * Math.sin(a * 2 + 0.7);
    p.setXYZ(i, x * f, p.getY(i), z * f * 0.86);
  }
  g.computeVertexNormals(); const o = new THREE.Mesh(g, new THREE.MeshStandardNodeMaterial({ color: colour, roughness: 0.95, side: THREE.DoubleSide })); o.castShadow = o.receiveShadow = true; o.frustumCulled = false; return o;
}

/** the lights, the stubs and the bag. The stubs lie under the ground until the lamps are out */
export function candles(): THREE.Object3D[] {
  const { gate, quay, beyond } = AT, lights = [V(-1.2, 1.3, 2), AT.rail, V(beyond.x, beyond.y + 1.1, beyond.z)].map((at, i) => { const l = new THREE.PointLight(0xffa24a, 0, 9, 1.7); l.name = CANDLES[i]!; l.castShadow = false; l.position.set(at.x, at.y, at.z); return l; });
  const g = new THREE.Group(), wax = new THREE.MeshStandardNodeMaterial({ color: 0xd8c8a0, roughness: 0.6 }), fire = new THREE.MeshBasicNodeMaterial({ color: new THREE.Color(6, 3.4, 1.1) }); g.name = STUBS; g.position.y = -60;
  const stub = (x: number, y: number, z: number, h: number): void => {
    const c = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.027, h, 14).translate(x, y + h / 2, z), wax), pool = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.06, 0.012, 16).translate(x, y + 0.006, z), wax), f = new THREE.Mesh(new THREE.SphereGeometry(0.012, 10, 8).scale(1, 2.5, 1).translate(x, y + h + 0.034, z), fire);
    c.castShadow = true; for (const o of [c, pool, f]) { o.frustumCulled = false; g.add(o); }
  };
  for (const [x, z, h] of [[0, 0, 0.2], [0.13, 0.09, 0.12], [-0.14, 0.05, 0.16], [0.05, -0.15, 0.08], [-0.3, 0.2, 0.11]] as const) stub(gate.x + x, 0, gate.z + z, h);
  stub(quay.x, quay.y, quay.z, 0.17); const bag = bundle(0.5, 0x5a3a28); bag.position.set(beyond.x, beyond.y, beyond.z); g.add(bag); stub(beyond.x, beyond.y + 0.47, beyond.z, 0.13); return [...lights, g];
}
/** Who burns now: none, those at the gate and below, or the one on the balcony. `gap`: how high the steel stands (m): what comes from beyond it goes with it */
export function burns(scene: THREE.Scene, where: 'none' | 'gate' | 'rail', gap = 0): void {
  const [near, one, far] = CANDLES.map((n) => scene.getObjectByName(n) as THREE.PointLight | undefined), stubs = scene.getObjectByName(STUBS), down = where === 'gate', at = down ? AT.quay : AT.rail; if (stubs) stubs.position.y = down ? 0 : -60;
  if (near) near.intensity = down ? BRIGHT.gate : 0; if (one) { one.intensity = where === 'none' ? 0 : down ? BRIGHT.quay : BRIGHT.rail; one.position.set(at.x, at.y + (down ? 0.75 : 0), at.z); }
  if (far) far.intensity = down ? BRIGHT.beyond * Math.min(1, gap / 1.1) : 0;
}
