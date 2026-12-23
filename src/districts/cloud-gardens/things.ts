// What of the art sets stands in the first garden, loaded and put where puts.ts says.
import type * as THREE from 'three/webgpu';
import { openFinds } from '../../look/catalogue/finds';
import { openFronts } from '../../look/catalogue/fronts';
import { openGarden } from '../../look/catalogue/garden';
import { openHangingVillage } from '../../look/catalogue/hanging-village';
import { openPond } from '../../look/catalogue/pond';
import { openSquare } from '../../look/catalogue/square';
import { Green } from '../../look/green/green';
import { BENCH, LILIES, MIDDLE, POOL } from './last';
import { FINDS_PUTS, FRONT, GARDEN_PUTS, SQUARE_PUTS, WORK_PUTS } from './puts';
import { Y } from './where';

export async function things(): Promise<THREE.Object3D[]> {
  const [square, finds, work, fronts, garden, pond] = await Promise.all([openSquare(), openFinds(), openHangingVillage(), openFronts(), openGarden(), openPond()]), e = new Green(), f = new Green(), a = new Green(), b = new Green(), c = new Green(), d = new Green();
  for (const [n, x, z, t] of SQUARE_PUTS) a.at([x, Y, z], t, () => { square.put(a, n); }); for (const [n, x, z, t] of FINDS_PUTS) b.at([x, Y, z], t, () => { finds.put(b, n); }); for (const [n, x, z, t] of WORK_PUTS) c.at([x, Y, z], t, () => { work.put(c, n); }); d.at([FRONT[1], Y, FRONT[2]], FRONT[3], () => { fronts.put(d, FRONT[0]); });
  for (const [n, x, z, t, , up] of GARDEN_PUTS) e.at([x, Y + up, z], t, () => { garden.put(e, n, { dirt: .08 }); });
  const lawn = [MIDDLE.x, MIDDLE.y, MIDDLE.z] as const; f.at([...lawn], MIDDLE.turn, () => { for (const [n, x, z, t] of LILIES) f.at([x, POOL.y, z], t, () => { pond.put(f, n, { dirt: 0 }); }); }); a.at([...lawn], MIDDLE.turn, () => { a.at([BENCH.x, 0, BENCH.z], 180, () => { square.put(a, 'carp-bench'); }); });
  return [pond.mesh(f), garden.mesh(e), square.mesh(a), finds.mesh(b), work.mesh(c), fronts.mesh(d)];
}
