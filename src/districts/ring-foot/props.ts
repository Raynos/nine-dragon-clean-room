// The things of put.ts as they are drawn: out of the set Hum Street has already, and the workshop's. One mesh for each set and trade.
import type * as THREE from 'three/webgpu';
import { HUM_STREET, openHumStreet } from '../../look/catalogue/hum-street';
import { openWorkshop } from '../../look/catalogue/workshop';
import { Green } from '../../look/green/green';
import { PUT, type Name } from './put';
import { TRADES, on, tradeOf, turnOf } from './where';

export async function things(): Promise<THREE.Object3D[]> {
  if (typeof document === 'undefined') return []; const out: THREE.Object3D[] = [], [hum, shop] = await Promise.all([openHumStreet(), openWorkshop()]);
  for (const trade of TRADES) for (const [set, own] of [[hum, true], [shop, false]] as const) {
    const mine = PUT.filter(([bay, n]) => tradeOf(bay) === trade && n in HUM_STREET === own); if (!mine.length) continue;
    const g = new Green(); for (const [bay, n, x, y, z, turn] of mine) g.at(on(bay, 0, 0, 0), turnOf(bay), () => { g.at([x, y + .015, z], turn, () => { (set as { put(g: Green, n: Name): void }).put(g, n); }); }); const m = (set as { mesh(g: Green): THREE.Mesh }).mesh(g); m.castShadow = false; m.receiveShadow = true; out.push(m);
  }
  return out;
}
