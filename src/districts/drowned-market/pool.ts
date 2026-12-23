// The water on the hall's floor in the open city: black, and never quite still, so that every lamp, tank and sign lies in it as a long broken bar.
// Mission 4 has a mirror for that and the city has none (src/look/water.ts). What stands between is not asked: only the low lamps of the hall count.
import * as THREE from 'three/webgpu';
import type { Lamp } from '../../look/parts/shape';
import { stillWater } from '../../look/water';

/** a round sheet of it, `r` metres wide each way, `y` above the hall's floor. `lamps`: the district's own; `zero`: where its middle is in the world */
export function pool(r: number, y: number, lamps: readonly Lamp[], zero: { x: number; y: number; z: number }, phone: boolean): THREE.Mesh {
  const g = new THREE.CircleGeometry(r, 32); g.rotateX(-Math.PI / 2); g.translate(0, y, 0);
  const mesh = stillWater(g, lamps.filter((l) => l.kind !== 'room' && l.at[1] < 9 && Math.hypot(l.at[0], l.at[2]) < 31), { phone, zero }); mesh.name = 'market water'; return mesh;
}
