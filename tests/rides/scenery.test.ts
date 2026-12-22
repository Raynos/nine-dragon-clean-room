// The train's scenery is built without a graphics chip: every number in it is one, its walls look inwards, and nothing of the valley
// stands across the line (the last check).
import * as THREE from 'three/webgpu';
import { describe, expect, it } from 'vitest';
import { about, downhill, powered } from '../../src/rides/line';
import { across, Scenery } from '../../src/rides/scenery';
import { valleyBlocks } from '../../src/rides/train-valley';

const meshes = (view: Scenery): THREE.Mesh[] => { const out: THREE.Mesh[] = []; view.group.traverse((o) => { if ((o as THREE.Mesh).isMesh) out.push(o as THREE.Mesh); }); return out; };
/** how many triangles of the rock look towards the middle of the line, of all */
export function inwards(view: Scenery, mesh: THREE.Mesh, s: number): number {
  const p = mesh.geometry.attributes.position, idx = mesh.geometry.index!, a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), mid = new THREE.Vector3(0, 3, 0).applyMatrix4(view.at(s)); let n = 0, all = 0;
  for (let i = 0; i < idx.count; i += 3) { a.fromBufferAttribute(p, idx.getX(i)); if (a.distanceTo(mid) > 9) continue; b.fromBufferAttribute(p, idx.getX(i + 1)); c.fromBufferAttribute(p, idx.getX(i + 2)); all++; if (b.sub(a).cross(c.sub(a)).dot(mid.clone().sub(a)) > 0) n++; }
  return n / all;
}
describe('what a train goes by', () => {
  for (const [name, course] of [['with its power on', powered(3)], ['with no power', downhill()]] as const) it(`is sound, ${name}`, () => {
    const view = new Scenery(course), list = meshes(view); expect(list.length).toBeLessThan(260);
    for (const m of list) { const a = m.geometry.attributes.position.array; for (let i = 0; i < a.length; i++) if (!Number.isFinite(a[i])) throw new Error(`${m.name}: no number at ${i}`); }
    for (const m of list) { const at = /^rock, metres (\d+) to (\d+)/.exec(m.name); if (!at) continue; const s = (Number(at[1]) + Number(at[2])) / 2; if (about(course, s).stretch.sort === 'rock') expect(inwards(view, m, s), m.name).toBeGreaterThan(0.55); }
  });
  it('has nothing of the valley across the line, and would see it', () => {
    const c = powered(3), house = { x: 0, y: 214, z: 4, hx: 2, hy: 6, hz: 2 }; expect(across(c, house)).not.toBeNull();
    expect(valleyBlocks().filter((o) => across(c, o) !== null).map((o) => [o.x, o.y, o.z].map(Math.round).join(' '))).toEqual([]);
  });
});
