// What of the art sets stands in the first garden, loaded and put where puts.ts says.
import type * as THREE from 'three/webgpu';
import { openFinds } from '../../look/catalogue/finds';
import { openFronts } from '../../look/catalogue/fronts';
import { openHangingVillage } from '../../look/catalogue/hanging-village';
import { openSquare } from '../../look/catalogue/square';
import { Green } from '../../look/green/green';
import { FINDS_PUTS, FRONT, SQUARE_PUTS, WORK_PUTS } from './puts';
import { Y } from './where';

export async function things(): Promise<THREE.Object3D[]> {
  const [square, finds, work, fronts] = await Promise.all([openSquare(), openFinds(), openHangingVillage(), openFronts()]), a = new Green(), b = new Green(), c = new Green(), d = new Green();
  for (const [n, x, z, t] of SQUARE_PUTS) a.at([x, Y, z], t, () => { square.put(a, n); }); for (const [n, x, z, t] of FINDS_PUTS) b.at([x, Y, z], t, () => { finds.put(b, n); }); for (const [n, x, z, t] of WORK_PUTS) c.at([x, Y, z], t, () => { work.put(c, n); }); d.at([FRONT[1], Y, FRONT[2]], FRONT[3], () => { fronts.put(d, FRONT[0]); });
  return [square.mesh(a), finds.mesh(b), work.mesh(c), fronts.mesh(d)];
}
