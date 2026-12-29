// The hoist at work: two nets on one rope, one up while the other comes down, with a rest at each end for loading.
import * as THREE from 'three/webgpu';
import { LUGGAGE, layLuggage } from '../../look/catalogue/luggage';
import { hoistSignal, legTime } from '../../zone/public/circuit';
import { TOWER } from './made';
import { HOIST, east, spot } from './where';

/** s for one way, and at each end */
const RISE = 17, REST = 6;
const LOW = .35, HIGH = TOWER.top - 3.2;
/** how far up the first net is at `t` (m); the other is as far from the top */
export function heightAt(t: number): number { const all = 2 * (RISE + REST), q = ((t % all) + all) % all, up = (k: number): number => k * k * (3 - 2 * k), k = q < REST ? 0 : q < REST + RISE ? up((q - REST) / RISE) : q < 2 * REST + RISE ? 1 : 1 - up((q - 2 * REST - RISE) / RISE); return LOW + (HIGH - LOW) * k; }

export interface Hoist { group: THREE.Group; draw(dt: number): void; end(): void }
export async function hoist(): Promise<Hoist> {
  const group = new THREE.Group(), at = spot(HOIST.s, HOIST.q), rope = new THREE.MeshStandardNodeMaterial({ color: 0x5a4830, roughness: 1 }), line = new THREE.CylinderGeometry(.014, .014, 1, 5).translate(0, .5, 0); group.position.set(...at); group.rotation.y = east(HOIST.s) * Math.PI / 180; group.name = 'hoist';
  const names = Object.keys(LUGGAGE) as (keyof typeof LUGGAGE)[], has = (n: string): keyof typeof LUGGAGE => names.find((k) => k === n) ?? names[0]!;
  const nets = await Promise.all([-1, 1].map(async (k) => {
    const net = new THREE.Group(), { mesh } = await layLuggage([{ name: has('sack'), at: [-.16, 0, .1], turn: 10 }, { name: has('sack'), at: [.16, 0, .12], turn: 170 }, { name: has('bundle'), at: [0, 0, -.2], turn: 30 }, { name: has('parcels'), at: [.05, .4, -.05], turn: 70 }]); net.add(mesh);
    for (const [x, z] of [[-.42, -.36], [.42, -.36], [.42, .36], [-.42, .36]] as const) { const q = new THREE.Mesh(line, rope); q.scale.y = Math.hypot(x, 1.5, z); q.position.set(x, -.03, z); q.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(-x, 1.5, -z).normalize()); net.add(q); }
    const up = new THREE.Mesh(line, rope); up.position.y = 1.47; net.add(up); net.position.set(k * .75, 0, TOWER.half + TOWER.arm); net.traverse((o) => { o.castShadow = true; }); group.add(net); return { net, up, k };
  }));
  const signal = hoistSignal(RISE, REST);
  let t = 9; const draw = (dt: number): void => { t = legTime(t, dt); signal.update(t); const h = heightAt(t); for (const { net, up, k } of nets) { const y = k < 0 ? h : LOW + HIGH - h; net.position.y = y; net.rotation.y = Math.sin(t * .4 + k) * .5; net.position.x = k * .75 + Math.sin(t * .9 + k * 2) * .04; up.scale.y = TOWER.top - .45 - y - 1.47; } }; draw(0);
  return { group, draw, end() { signal.end(); rope.dispose(); line.dispose(); } };
}
