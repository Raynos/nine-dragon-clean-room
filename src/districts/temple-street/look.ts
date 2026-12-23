// Temple Street as the city calls it when he comes near (src/zone/city/district.ts): the whole hollow; the ledge north of it and the flat roof south are the plain city's still.
// What is drawn and what is solid is in shapes.ts.
import * as THREE from 'three/webgpu';
import type { Asked, Looks } from '../../zone/city/district';
import { shapesOf } from '../../zone/city/shapes';
import { Ash } from './ash';
import { card } from './card';
import { props } from './props';
import { holds } from './rail';
import { Smoke } from './smoke';
import { AT } from './where';
import { zone } from './zone';

export async function load({ phone }: Asked): Promise<Looks> {
  const [{ prints: _, ...drawn }, set] = await Promise.all([shapesOf(card.id, { phone }), props()]), moves = [new Ash(), new Smoke()], all = new THREE.Group(); all.add(...moves.map((m) => m.mesh), ...set);
  return { ...drawn, at: AT, zone, things: [all], begin: holds, draw: (dt, eye) => { for (const m of moves) m.draw(dt, eye); }, end: () => { for (const m of moves) m.dispose(); } };
}
