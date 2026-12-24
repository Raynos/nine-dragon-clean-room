// What the wheel makers' street looks like: out of its plan and rooms.ts, the tools and castings out of the catalogue, and the wheel that is being tried under the tower.
import type * as THREE from 'three/webgpu';
import { openFoundry, type FoundryName } from '../../look/catalogue/foundry';
import { openPump, type PumpName } from '../../look/catalogue/pump';
import { openWorkshop, type WorkshopName } from '../../look/catalogue/workshop';
import { Green } from '../../look/green/green';
import { Shape, type V3 } from '../../look/parts/shape';
import type { Asked, Looks } from '../../zone/city/district';
import { lookOf } from '../quarter-look';
import { GOLD, RED } from '../quarter';
import { card } from './card';
import { THINGS } from './rooms';
import { QUARTER } from './plan';
import { edge } from './shapes';
import { WHEEL } from './where';
import { zone } from './zone';

/** eight sails between a hub and a rim */
function wheel(): Shape {
  const s = new Shape(), { r } = WHEEL, on = (a: number, d: number, z: number): V3 => [Math.cos(a) * d, Math.sin(a) * d, z]; s.tube([[0, 0, -.32], [0, 0, .32]], .42, RED, 18, true); s.tube(Array.from({ length: 41 }, (_, k) => on(k / 40 * Math.PI * 2, r, 0)), .07, GOLD, 7);
  for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4, q = [on(a, .5, -.16), on(a + .1, r - .1, -.16), on(a + .5, r - .1, .2), on(a + .42, .7, .12)] as const, p = { scan: 'plaster-pink', tint: (k % 2 ? [1.25, .44, .2] : [1.2, 1.04, .8]) as V3, grime: .3 }; s.quad(q[0], q[1], q[2], q[3], p); s.quad(q[3], q[2], q[1], q[0], p); s.tube([on(a, .3, -.16), on(a, r, 0)], .045, RED, 6); }
  return s;
}
const street = lookOf(card.id, QUARTER, edge, zone);
export async function load(o: Pick<Asked, 'phone'>): Promise<Looks> {
  const [made, workshop, foundry, pump] = await Promise.all([street(o), openWorkshop(), openFoundry(), openPump()]), sets = { workshop: new Green(), foundry: new Green(), pump: new Green() };
  for (const [set, name, x, y, z, turn] of THINGS) sets[set].at([x, y + .012, z], turn, () => { if (set === 'workshop') workshop.put(sets.workshop, name as WorkshopName); else if (set === 'foundry') foundry.put(sets.foundry, name as FoundryName); else pump.put(sets.pump, name as PumpName); });
  return { ...made, look: { ...made.look!, movers: [{ shape: wheel(), at: (s: number, m: THREE.Matrix4) => { m.makeRotationZ(-s * .7).setPosition(WHEEL.x, WHEEL.y, WHEEL.z); } }] }, things: [...made.things ?? [], workshop.mesh(sets.workshop), foundry.mesh(sets.foundry), pump.mesh(sets.pump)] };
}
