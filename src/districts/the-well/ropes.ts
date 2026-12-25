// The Well lives up and down: what always moves on its ropes. Goods, a chicken in its basket, a school bag, somebody's dinner go up before the houses
// and out over the edge, wait, and come down again; the wheel in the winch house turns, and the hand on the dial follows Mrs Yiu's lift.
import * as THREE from 'three/webgpu';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { hash2 } from '../../core/rng';
import type { Shape, V3 } from '../../look/parts/shape';
import { P, type Paint } from '../../look/hall/paints';
import { BASKET as HEN_AT } from './hen-way';
import { DIAL, HOUSES, WINCH } from './street';
import { RAD, RING, on, round } from './where';

export type Load = 'goods' | 'chicken' | 'school' | 'dinner' | 'sacks' | 'crate' | 'basket' | 'tin' | 'satchel';
/** One rope: where it hangs, its lowest and highest point for what hangs on it, how fast (m/s), and what that is. Two lines side by side; the load hangs on the front one */
export interface Rope { id: string; at: V3; low: number; high: number; pace: number; load: Load; /** s it waits at either end */ waits: number; /** s it is ahead of the others */ from: number; /** hangs on the short beam over the rail, whose height this is */ beam?: number }
const before = (i: number, by: number, out: number): V3 => { const h = HOUSES[i]!; return on(h.deg, RING.front - out, 0, by); };
/** the jib of a house over 9 m stands 1.1 m in from its right side and 1.5 m out (house.ts) */
const jibOf = (i: number): V3 => before(i, HOUSES[i]!.wide / 2 - 1.1, 1.5);
/** a short beam along the rail, held by one boom from the gap between two houses */
const BEAM = { y: 7.3, from: -6.9, to: -16.4, r: 32.2, held: -11 } as const;
export const ROPES: readonly Rope[] = [
  // before the houses: dinner from the noodle shop up to the third floor, the chicken home, the school bag down again
  { id: 'dinner', at: jibOf(0), low: 1.15, high: 8.2, pace: 0.75, load: 'dinner', waits: 5, from: 0 }, { id: 'chicken', at: jibOf(2), low: 5.95, high: 11.1, pace: 0.55, load: 'chicken', waits: 7, from: 4 }, { id: 'school', at: jibOf(4), low: 1.05, high: 8, pace: 0.8, load: 'school', waits: 9, from: 11 },
  // over the edge, from the two rings below up past the street: 1.8 m out from the rail, where neither stair nor strut is
  { id: 'sacks', at: on(-3.5, 31.2), low: -13.6, high: 7.6, pace: 0.9, load: 'sacks', waits: 6, from: 9 }, { id: 'goods', at: on(-18.5, 30.9), low: -13.6, high: 8.6, pace: 0.7, load: 'goods', waits: 8, from: 30 }, { id: 'crate', at: on(-31, 28.6), low: -13, high: 6.1, pace: 0.8, load: 'crate', waits: 8, from: 2 },
  // just out over the rail by the noodle shop, where everybody sees them pass: three small ones side by side, never at the same height
  { id: 'satchel', at: on(-7.7, BEAM.r), low: 4.6, high: 5.6, pace: 0.35, load: 'satchel', waits: 3, from: 1, beam: BEAM.y }, { id: 'tin', at: on(-10.6, BEAM.r), low: 4.1, high: 5.1, pace: 0.2, load: 'tin', waits: 6, from: 8, beam: BEAM.y }, { id: 'basket', at: on(-13, BEAM.r), low: 3.2, high: 4.5, pace: 0.25, load: 'basket', waits: 4, from: 3, beam: BEAM.y },
];
/** what the pulley of a rope over the edge hangs on: a boom from the roofs, over the street */
export function booms(s: Shape): void {
  for (const r of ROPES) {
    const top = r.beam ? r.beam - 0.15 : r.high + (r.low < 0 ? 1.9 : 1.6), [x, , z] = r.at; for (const q of [-0.09, 0.09]) s.tube([[x + q, top, z], [x + q, Math.max(r.low - (r.beam ? 0.5 : 1.2), r.low < 0 ? -15 : 0.1), z]], 0.011, P.wood, 4);
    if (r.beam) s.tube([[x - 0.1, top + 0.02, z], [x + 0.1, top + 0.02, z]], 0.11, P.iron, 12, true);
    if (r.low >= 0) continue; const a = Math.atan2(x, z) / RAD, d = Math.hypot(x, z), [bx, bz] = round(a, RING.front + 0.4), [ex, ez] = round(a, d - 0.35);
    s.tube([[bx, top + 0.6, bz], [ex, top + 0.16, ez]], 0.075, P.wood, 7); s.tube([[bx, top + 3, bz], [x, top + 0.24, z]], 0.014, P.black, 4); s.tube([[bx, 0, bz], [bx, top + 3.1, bz]], 0.08, P.wood, 7); s.tube([[x - 0.12, top, z], [x + 0.12, top, z]], 0.17, P.iron, 14, true);
  }
  /* the hen's (hen-way.ts), beside them */ for (const q of [-.09, .09]) { const [x, , z] = on(HEN_AT.deg, HEN_AT.r); s.tube([[x + q, BEAM.y - .15, z], [x + q, HEN_AT.low - .2, z]], .011, P.wood, 4); }
  const { y, from, to, r, held } = BEAM, p = (deg: number, R: number, h: number): V3 => { const [x, z] = round(deg, R); return [x, h, z]; }, foot = RING.front + 0.1;
  s.tube([p(from, r, y), p(held, r - 0.05, y), p(to, r, y)], 0.07, P.wood, 7); s.tube([p(held, foot, y + 0.5), p(held, r - 0.3, y + 0.12)], 0.075, P.wood, 7); s.tube([p(held, foot, 0), p(held, foot, y + 2.9)], 0.08, P.wood, 7);
  // (a bare lamp under it, and one low on the rail that shines up, or nobody sees what goes up and down)
  const bulb: Paint = { scan: 'plain', tint: [1, 0.72, 0.42], glow: 0.8 }, [a, h, c] = p(-9.1, r + 0.35, y - 0.25), [u, v, w] = p(-12, r + 0.55, 2.3), [q, , t] = p(-12, RING.edge + 0.1, 0);
  s.tube([[a, h, c], [a, y, c]], 0.01, P.black, 4); s.box([a - 0.05, h - 0.1, c - 0.05], [a + 0.05, h, c + 0.05], bulb, { bevel: 0.02 }); s.lamp({ at: [a, h - 0.2, c], colour: [1, 0.72, 0.42], power: 16, reach: 6, kind: 'lamp' });
  s.tube([[q, 1, t], [q, v - 0.2, t], [u, v - 0.12, w]], 0.016, P.black, 5); s.tube([[u, v - 0.13, w], [u, v - 0.02, w]], 0.05, P.black, 8, true); s.box([u - 0.05, v - 0.02, w - 0.05], [u + 0.05, v + 0.08, w + 0.05], bulb, { bevel: 0.02 }); s.lamp({ at: [u, v + 0.25, w], colour: [1, 0.72, 0.42], power: 14, reach: 6, kind: 'lamp' });
  for (const end of [from + -0.4, held, to + 0.4]) s.tube([p(held, foot, y + 2.8), p(end, r, y + 0.06)], 0.013, P.black, 4);
}
/** how high the load is after `t` seconds: up, a wait, down, a wait */
export function heightOf(r: Rope, t: number): number {
  const way = (r.high - r.low) / r.pace, all = 2 * (way + r.waits), q = (t + r.from) % all, ease = (k: number): number => { const e = Math.min(0.5, 0.6 / way); return k < e ? (k * k) / (2 * e * (1 - e)) : k > 1 - e ? 1 - ((1 - k) * (1 - k)) / (2 * e * (1 - e)) : (k - e / 2) / (1 - e); };
  return q < way ? r.low + (r.high - r.low) * ease(q / way) : q < way + r.waits ? r.high : q < 2 * way + r.waits ? r.high - (r.high - r.low) * ease((q - way - r.waits) / way) : r.low;
}
/** Where the dial in the winch house says her lift is, of the eight landings: at 7, this street, for there it stands (lift.ts). The hand never lies quite still */
export function landingAt(t: number): number { return 7 - 0.05 * (1 + Math.sin(t * 1.7) * Math.sin(t * 0.43)); }

/** `loads`: each of them made once about its hook (art out of the catalogues, look.ts); `wheel` in the winch house's own paint */
export function moving(loads: Readonly<Record<Load, THREE.Object3D>>): { group: THREE.Group; draw(dt: number): void; end(): void; at(id: string): number } {
  const group = new THREE.Group(), all = ROPES.map((r) => { const g = new THREE.Group(), one = loads[r.load]; g.add(one.parent ? one.clone() : one); g.position.set(r.at[0], r.low, r.at[2]); g.rotation.y = Math.atan2(-r.at[0], -r.at[2]); group.add(g); return { r, g, swing: hash2(r.from, 3) * 6 }; }), gone: { dispose(): void }[] = [];
  const iron = new THREE.MeshStandardNodeMaterial({ color: 0x3a3d3c, roughness: 0.55, metalness: 0.7 }), red = new THREE.MeshStandardNodeMaterial({ color: 0x7a1d12, roughness: 0.5 }), hemp = new THREE.MeshStandardNodeMaterial({ color: 0x8a6c42, roughness: 0.95 }); gone.push(iron, red, hemp);
  const wheel = new THREE.Group(), add = (g: THREE.BufferGeometry, m: THREE.Material, into: THREE.Object3D = wheel): void => { const q = new THREE.Mesh(g, m); q.castShadow = q.receiveShadow = true; into.add(q); gone.push(g); };
  /* (a draw for each paint, and not for each spoke) */ const one = (...parts: THREE.BufferGeometry[]): THREE.BufferGeometry => { const all = mergeGeometries(parts)!; for (const p of parts) p.dispose(); return all; };
  add(one(new THREE.TorusGeometry(1.32, 0.075, 8, 44), ...Array.from({ length: 8 }, (_, k) => new THREE.BoxGeometry(0.07, 2.56, 0.05).rotateZ((k * Math.PI) / 8))), red); add(new THREE.CylinderGeometry(0.2, 0.2, 1.5, 16).rotateX(Math.PI / 2).translate(0, 0, -0.35), iron);
  add(one(new THREE.TorusGeometry(1.32, 0.05, 6, 44).translate(0, 0, -0.16), new THREE.CylinderGeometry(0.42, 0.42, 0.75, 20).rotateX(Math.PI / 2).translate(0, 0, -0.7)), hemp);
  const [x, z] = round(WINCH.deg, RING.front), house = new THREE.Group(); house.position.set(x, 0, z); house.rotation.y = (WINCH.deg + 180) * RAD; wheel.position.set(-1, 1.72, -1.42); house.add(wheel);
  const hand = new THREE.Group(); add(new THREE.BoxGeometry(0.03, DIAL.size * 0.86, 0.012).translate(0, DIAL.size * 0.34, 0), red, hand); hand.position.set(1.75, 3.05, 0.18); house.add(hand); group.add(house); let t = 0;
  const draw = (dt: number): void => { t += dt; let runs = 0; for (const { r, g, swing } of all) { const y = heightOf(r, t), was = g.position.y; if (Math.abs(y - was) > 1e-5) runs = Math.sign(y - was); g.position.y = y; g.rotation.x = Math.sin(t * 1.1 + swing) * 0.035; g.rotation.z = Math.cos(t * 0.8 + swing) * 0.03; } wheel.rotation.z -= runs * dt * 0.9; hand.rotation.z = Math.PI / 2 - (landingAt(t) / 7) * Math.PI; }; draw(0);
  return { group, draw, at: (id) => heightOf(ROPES.find((r) => r.id === id)!, t), end() { for (const g of gone) g.dispose(); } };
}
