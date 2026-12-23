// Chow's hall in Coffin Row: the drawn one, the solid one and the one cut out of the rock are the same, and her part finds it from her mark alone.
import * as THREE from 'three/webgpu';
import { describe, expect, it } from 'vitest';
import type { Mark } from '../../pages/one/types';
import { Physics } from '../../src/core/physics';
import { card } from '../../src/districts/coffin-row/card';
import { CHOWS, ROOMS, doorwaySolids, hall, hallSolids } from '../../src/districts/coffin-row/hall';
import { DOORWAY } from '../../src/districts/coffin-row/racks';
import { DESK, DOOR } from '../../src/districts/coffin-row/where';
import { AISLES } from '../../src/foes/bosses/chow';
import { GridNav } from '../../src/foes/nav';
import { Shape } from '../../src/look/parts/shape';
import { hallAt } from '../../src/zone/open/chow';

const Y = CHOWS.middle.y, desk = CHOWS.desk, mark: Mark = { at: { x: desk.x, y: Y + 0.05, z: desk.z }, facing: Math.PI / 2 }, IN = { x: -84.5, z: -102.12 };
const inRooms = (x: number, y: number, z: number): boolean => ROOMS.some(({ c, half }) => Math.abs(x - c[0]) <= half[0] + 1e-6 && Math.abs(y - c[1]) <= half[1] + 1e-6 && Math.abs(z - c[2]) <= half[2] + 1e-6);

describe("Chow's hall", () => {
  it('is found from her mark', () => {
    const h = hallAt(mark); for (const [x, z] of [[0, 0], [1.6, -5.6], [-6, 4]] as const) { const a = h.world(x, z), b = CHOWS.world(x, z); expect(a.x).toBeCloseTo(b.x, 5); expect(a.z).toBeCloseTo(b.z, 5); } expect(h.middle.y).toBeCloseTo(Y, 5);
  });
  it('has the card\'s measures: her desk, the way in, and the doorway on the road before the passage', () => {
    expect(DESK.x).toBeCloseTo(desk.x, 2); expect(DESK.z).toBeCloseTo(desk.z, 2); expect(DOORWAY.x).toBe(DOOR.x); expect(DOORWAY.z).toBe(DOOR.z); const { chow, 'chow-in': way } = card.spots; expect(chow!.facing).toBeCloseTo(mark.facing, 5); expect(way!.at.x).toBeLessThan(DOOR.x); expect(Math.abs(way!.at.z - IN.z)).toBeLessThan(0.1);
  });
  it('lies in what is cut out of the rock: all he can stand on, and a man high over it', () => {
    for (let x = -6.5; x <= 6.5; x += 0.5) for (let z = -6.4; z <= 6.4; z += 0.4) { const p = CHOWS.world(x, z); for (const y of [0.01, 1.8, 5.9]) expect(inRooms(p.x, Y + y, p.z), `hall ${x} ${z} ${y}`).toBe(true); }
    for (let x = -1.5; x <= 4.7; x += 0.4) for (let z = 6.5; z <= 12.4; z += 0.4) { const p = CHOWS.world(x, z); expect(inRooms(p.x, Y + 1.8, p.z), `washroom ${x} ${z}`).toBe(true); } for (let x = -92.6; x <= -88; x += 0.2) expect(inRooms(x, Y + 1.8, IN.z)).toBe(true);
  });
  it('is walked from the road to the washroom, and not while its door is shut', async () => {
    const at = { min: { x: -113, y: Y - 0.5, z: -111 }, max: { x: -83, y: Y + 2.2, z: -97 } }, way = async (shut: boolean): Promise<boolean> => { const p = await Physics.create(); p.addStatic([...hallSolids(!shut), ...doorwaySolids(), { x: -84.6, y: Y - 0.1, z: -102.12, hx: 4, hy: 0.1, hz: 3 }]); p.refreshQueries(); const nav = new GridNav(p, at), a = nav.nearest({ ...IN, y: Y }, 0.8), b = nav.nearest({ ...CHOWS.tiles, y: Y }, 1), is = !!a && !!b && !!nav.path(a, b); p.world.free(); return is; };
    expect(await way(false)).toBe(true); expect(await way(true)).toBe(false);
  });
  it('is drawn from inside: whoever stands in it sees no wall from behind, and no way out but the passage', () => {
    const s = new Shape(); hall(s); if (process.env.SAY) console.log('HALL triangles', s.triangles, 'lamps', s.lamps.length); expect(s.triangles).toBeLessThan(60_000);
    const mesh = new THREE.Mesh(s.build(), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })), ray = new THREE.Raycaster(), from = [...AISLES.map((x) => [x, 0]), [-3, -5.7], [3, 5.8], [1.6, 9.5]] as [number, number][], bad: string[] = [];
    for (const [x, z] of from) for (let k = 0; k < 20; k++) for (const up of [-0.35, 0.3]) {
      const a = (k / 20) * Math.PI * 2, p = CHOWS.world(x, z); ray.set(new THREE.Vector3(p.x, Y + 1.6, p.z), new THREE.Vector3(Math.sin(a), up, Math.cos(a)).normalize()); const all = ray.intersectObject(mesh), hit = all[0], own = CHOWS.own({ x: p.x + Math.sin(a) * 9, z: p.z + Math.cos(a) * 9 });
      if (!hit) { if (!(own.z < -6 && Math.abs(own.x - 1.6) < 3)) bad.push(`nothing from ${x}, ${z} at ${k} ${up}`); } /* (cloth has two sides in one place) */ else if (!all.some((q) => q.distance < hit.distance + 0.03 && q.face!.normal.dot(ray.ray.direction) < 0.02)) bad.push(`from behind, from ${x}, ${z} at ${k} ${up}: ${hit.point.toArray().map((v) => v.toFixed(1))}`);
    }
    expect(bad.slice(0, 12)).toEqual([]);
  });
});
