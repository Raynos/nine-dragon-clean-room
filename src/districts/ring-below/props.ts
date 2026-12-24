// What stands about on the three turns out of the art sets: the wards' own (bins, sheets, benches, wig heads) and the Hanging Village's (baskets, bales, chairs).
import * as THREE from 'three/webgpu';
import { HANGING_VILLAGE, openHangingVillage } from '../../look/catalogue/hanging-village';
import { WHITE_WARDS, openWhiteWards } from '../../look/catalogue/white-wards';
import { Green } from '../../look/green/green';
import { PUT, type Name } from './put';
import { on, tradeOf, turnOf, type Trade } from './where';

/** a mesh for each set and turn */
export async function things(): Promise<THREE.Object3D[]> {
  if (typeof document === 'undefined') return []; const out: THREE.Object3D[] = [], [wards, village] = await Promise.all([openWhiteWards(), openHangingVillage()]);
  for (const trade of ['wash', 'herb', 'hair'] as const satisfies readonly Trade[]) for (const [facts, set] of [[WHITE_WARDS, wards], [HANGING_VILLAGE, village]] as const) {
    const mine = PUT.filter(([bay, n]) => tradeOf(bay) === trade && n in facts && (facts === (WHITE_WARDS as unknown) || !(n in WHITE_WARDS))); if (!mine.length) continue;
    const g = new Green(); for (const [bay, n, x, y, z, turn] of mine) g.at(on(bay, 0, 0, 0), turnOf(bay), () => { g.at([x, y + .015, z], turn, () => { (set as { put(g: Green, n: Name): void }).put(g, n); }); }); const m = (set as { mesh(g: Green): THREE.Mesh }).mesh(g); m.castShadow = false; m.receiveShadow = true; out.push(m);
  }
  return out;
}
