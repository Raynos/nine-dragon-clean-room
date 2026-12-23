// What of the art set stands in the servants' lane: the laundry's carts, behind which one gets by the three at dice.
import type * as THREE from 'three/webgpu';
import { openBallroom } from '../../look/catalogue/ballroom';
import { Green } from '../../look/green/green';
import { DICE, ROCK } from './plan';

export async function things(): Promise<THREE.Object3D[]> {
  const set = await openBallroom(), g = new Green(), z = (DICE.z0 + DICE.z1) / 2;
  DICE.carts.forEach((x, i) => { g.at([x + DICE.long / 2, ROCK + .016, z], i % 2 ? 180 : 0, () => { set.put(g, 'linen-trolley'); }); });
  return [set.mesh(g)];
}
