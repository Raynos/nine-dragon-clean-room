// The Long Line as the city calls it when he comes near: what stands along it out of the catalogues, and the baskets on the wire. The rest is in shapes.ts.
import * as THREE from 'three/webgpu';
import { openWell } from '../../look/catalogue/well';
import { openWestMarket } from '../../look/catalogue/west-market';
import { Green } from '../../look/green/green';
import type { V3 } from '../../look/parts/shape';
import type { Asked, Looks } from '../../zone/city/district';
import { shapesOf } from '../../zone/city/shapes';
import { AT, RAD } from '../the-well/where';
import { card } from './card';
import { STOOD } from './stands';
import { BEND, DECK, LEGS, LONG, along, wireAt } from './where';
import { each } from '../../core/breath';
import { zone } from './zone';

/** The baskets: out on the one side, home on the other, round the wheel at each end. `loads`: each about its hook */
export function longLine(loads: readonly THREE.Object3D[]): { group: THREE.Group; draw(dt: number): void } {
  const group = new THREE.Group(), R = DECK.aside, run = LONG - 2, turn = Math.PI * R, all = 2 * (run + turn), N = 26, cars = Array.from({ length: N }, (_, i) => { const o = loads[i % loads.length]!, g = new THREE.Group(); g.add(o.parent ? o.clone() : o); group.add(g); return g; }); let t = 0;
  const place = (g: THREE.Group, at: number, i: number): void => {
    const u = at % all, a = (u - run) / R, b = (u - 2 * run - turn) / R, on = u < run ? { m: LONG - 1 - u, by: R, out: 0 } : u < run + turn ? { m: 1, by: Math.cos(a) * R, out: -Math.sin(a) * R } : u < 2 * run + turn ? { m: 1 + u - run - turn, by: -R, out: 0 } : { m: LONG - 1, by: -Math.cos(b) * R, out: Math.sin(b) * R };
    const l = LEGS[on.m <= BEND ? 0 : 1]!, [x, , z] = along(on.m, on.by); g.position.set(x + l.dx * on.out, wireAt(on.m) + 0.1, z + l.dz * on.out); g.rotation.set(Math.sin(t * 1.3 + i * 2.1) * 0.04, l.turn * RAD, Math.cos(t * 0.9 + i) * 0.03);
  };
  const draw = (dt: number): void => { t += dt; for (const [i, g] of cars.entries()) place(g, t * 0.9 + (i * all) / N, i); }; draw(0); return { group, draw };
}
export async function load({ phone }: Pick<Asked, 'phone'>): Promise<Looks> {
  const { prints: _, ...s } = await shapesOf(card.id, { phone }), things: THREE.Object3D[] = []; let draw: ((dt: number) => void) | undefined;
  if (typeof document !== 'undefined') {
    const [west, own] = await Promise.all([openWestMarket(), openWell()]), g = new Green(); await each(STOOD, ([name, m, by, turn, y = 0]) => { g.at(along(m, by, y), LEGS[m <= BEND ? 0 : 1]!.turn + turn, () => west.put(g, name, { dirt: 0.65 })); });
    const hung = <K extends string>(props: { put(g: Green, name: K, o?: { dirt?: number }): number; mesh(g: Green): THREE.Object3D }, name: K, at: V3): THREE.Object3D => { const q = new Green(); q.at(at, 0, () => props.put(q, name, { dirt: 0.5 })); const m = props.mesh(q); m.frustumCulled = true; m.scale.setScalar(1.2); return m; };
    const line = longLine([hung(own, 'well-basket', [0, 0, 0]), hung(west, 'hamper', [0, -0.62, 0]), hung(own, 'well-tin', [0, 0, 0]), hung(west, 'greens-basket', [0, -0.5, 0])]), stood = west.mesh(g); stood.castShadow = false; things.push(stood, line.group); draw = line.draw;
  }
  return { ...s, at: AT, things, zone, draw };
}
