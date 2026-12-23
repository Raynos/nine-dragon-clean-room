// The Well lives up and down: what always moves on its ropes. Goods, a chicken in its basket, a school bag, somebody's dinner go up before the houses
// and out over the edge, wait, and come down again; the wheel in the winch house turns, and the hand on the dial follows Mrs Yiu's lift.
import * as THREE from 'three/webgpu';
import { hash2 } from '../../core/rng';
import type { Shape, V3 } from '../../look/parts/shape';
import { P } from '../../one/m4/paints';
import { DIAL, HOUSES, WINCH } from './street';
import { RAD, RING, on, round } from './where';

export type Load = 'goods' | 'chicken' | 'school' | 'dinner' | 'sacks' | 'crate';
/** One rope: where it hangs, its lowest and highest point for what hangs on it, how fast (m/s), and what that is. Two lines side by side; the load hangs on the front one */
export interface Rope { id: string; at: V3; low: number; high: number; pace: number; load: Load; /** s it waits at either end */ waits: number; /** s it is ahead of the others */ from: number }
const before = (i: number, by: number, out: number): V3 => { const h = HOUSES[i]!; return on(h.deg, RING.front - out, 0, by); };
/** the jib of a house over 9 m stands 1.1 m in from its right side and 1.5 m out (house.ts) */
const jibOf = (i: number): V3 => before(i, HOUSES[i]!.wide / 2 - 1.1, 1.5);
export const ROPES: readonly Rope[] = [
  // before the houses: dinner from the noodle shop up to the third floor, the chicken home, the school bag down again
  { id: 'dinner', at: jibOf(0), low: 1.15, high: 8.2, pace: 0.75, load: 'dinner', waits: 5, from: 0 }, { id: 'chicken', at: jibOf(2), low: 5.95, high: 11.1, pace: 0.55, load: 'chicken', waits: 7, from: 4 }, { id: 'school', at: jibOf(4), low: 1.05, high: 8, pace: 0.8, load: 'school', waits: 9, from: 11 },
  // over the edge, from the two rings below up past the street: 1.8 m out from the rail, where neither stair nor strut is
  { id: 'sacks', at: on(-3.5, 31.2), low: -13.6, high: 7.6, pace: 0.9, load: 'sacks', waits: 6, from: 9 }, { id: 'goods', at: on(-18.5, 30.9), low: -13.6, high: 8.6, pace: 0.7, load: 'goods', waits: 8, from: 30 }, { id: 'crate', at: on(-31, 28.6), low: -13, high: 6.1, pace: 0.8, load: 'crate', waits: 8, from: 2 },
];
/** what the pulley of a rope over the edge hangs on: a boom from the roofs, over the street */
export function booms(s: Shape): void {
  for (const r of ROPES) {
    const top = r.high + (r.low < 0 ? 1.9 : 1.6), [x, , z] = r.at; for (const q of [-0.09, 0.09]) s.tube([[x + q, top, z], [x + q, Math.max(r.low - 1.2, r.low < 0 ? -15 : 0.1), z]], 0.011, P.wood, 4);
    if (r.low >= 0) continue; const a = Math.atan2(x, z) / RAD, d = Math.hypot(x, z), [bx, bz] = round(a, RING.front + 0.4), [ex, ez] = round(a, d - 0.35);
    s.tube([[bx, top + 0.6, bz], [ex, top + 0.16, ez]], 0.075, P.wood, 7); s.tube([[bx, top + 3, bz], [x, top + 0.24, z]], 0.014, P.black, 4); s.tube([[bx, 0, bz], [bx, top + 3.1, bz]], 0.08, P.wood, 7); s.tube([[x - 0.12, top, z], [x + 0.12, top, z]], 0.17, P.iron, 14, true);
  }
}
/** how high the load is after `t` seconds: up, a wait, down, a wait */
export function heightOf(r: Rope, t: number): number {
  const way = (r.high - r.low) / r.pace, all = 2 * (way + r.waits), q = (t + r.from) % all, ease = (k: number): number => { const e = Math.min(0.5, 0.6 / way); return k < e ? (k * k) / (2 * e * (1 - e)) : k > 1 - e ? 1 - ((1 - k) * (1 - k)) / (2 * e * (1 - e)) : (k - e / 2) / (1 - e); };
  return q < way ? r.low + (r.high - r.low) * ease(q / way) : q < way + r.waits ? r.high : q < 2 * way + r.waits ? r.high - (r.high - r.low) * ease((q - way - r.waits) / way) : r.low;
}
/** The eight landings by the lift's own clock: 0 the lowest, 7 this street. It waits at some, and passes others */
export function landingAt(t: number): number { const n = Math.floor(t / 14), part = Math.min(1, (t / 14 - n) * 1.6), at = (k: number): number => Math.round(hash2(k, 77) * 7), a = at(n), b = at(n + 1); return a + (b - a) * part * part * (3 - 2 * part); }

/** `loads`: each of them made once about its hook (art out of the catalogues, look.ts); `wheel` in the winch house's own paint */
export function moving(loads: Readonly<Record<Load, THREE.Object3D>>): { group: THREE.Group; draw(dt: number): void; end(): void; at(id: string): number } {
  const group = new THREE.Group(), all = ROPES.map((r) => { const g = new THREE.Group(); g.add(loads[r.load]); g.position.set(r.at[0], r.low, r.at[2]); g.rotation.y = Math.atan2(-r.at[0], -r.at[2]); group.add(g); return { r, g, swing: hash2(r.from, 3) * 6 }; }), gone: { dispose(): void }[] = [];
  const iron = new THREE.MeshStandardNodeMaterial({ color: 0x3a3d3c, roughness: 0.55, metalness: 0.7 }), red = new THREE.MeshStandardNodeMaterial({ color: 0x7a1d12, roughness: 0.5 }), hemp = new THREE.MeshStandardNodeMaterial({ color: 0x8a6c42, roughness: 0.95 }); gone.push(iron, red, hemp);
  const wheel = new THREE.Group(), add = (g: THREE.BufferGeometry, m: THREE.Material, into: THREE.Object3D = wheel): void => { const q = new THREE.Mesh(g, m); q.castShadow = q.receiveShadow = true; into.add(q); gone.push(g); };
  add(new THREE.TorusGeometry(1.32, 0.075, 8, 44), red); add(new THREE.TorusGeometry(1.32, 0.05, 6, 44).translate(0, 0, -0.16), hemp); add(new THREE.CylinderGeometry(0.2, 0.2, 1.5, 16).rotateX(Math.PI / 2).translate(0, 0, -0.35), iron); add(new THREE.CylinderGeometry(0.42, 0.42, 0.75, 20).rotateX(Math.PI / 2).translate(0, 0, -0.7), hemp);
  for (let k = 0; k < 8; k++) add(new THREE.BoxGeometry(0.07, 2.56, 0.05).rotateZ((k * Math.PI) / 8), red);
  const [x, z] = round(WINCH.deg, RING.front), house = new THREE.Group(); house.position.set(x, 0, z); house.rotation.y = (WINCH.deg + 180) * RAD; wheel.position.set(-1, 1.72, -1.42); house.add(wheel);
  const hand = new THREE.Group(); add(new THREE.BoxGeometry(0.03, DIAL.size * 0.86, 0.012).translate(0, DIAL.size * 0.34, 0), red, hand); hand.position.set(1.75, 3.05, 0.18); house.add(hand); group.add(house); let t = 0;
  const draw = (dt: number): void => { t += dt; let runs = 0; for (const { r, g, swing } of all) { const y = heightOf(r, t), was = g.position.y; if (Math.abs(y - was) > 1e-5) runs = Math.sign(y - was); g.position.y = y; g.rotation.x = Math.sin(t * 1.1 + swing) * 0.035; g.rotation.z = Math.cos(t * 0.8 + swing) * 0.03; } wheel.rotation.z -= runs * dt * 0.9; hand.rotation.z = Math.PI / 2 - (landingAt(t) / 7) * Math.PI; }; draw(0);
  return { group, draw, at: (id) => heightOf(ROPES.find((r) => r.id === id)!, t), end() { for (const g of gone) g.dispose(); } };
}
