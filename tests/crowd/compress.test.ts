import { MeshBasicMaterial, Texture, Triangle, Vector3 } from 'three/webgpu';
import { expect, it } from 'vitest';
import { Body, Bones } from '../../src/crowd/body';
import { compress, offEye, PAD } from '../../src/crowd/compress';
import { make } from '../../src/crowd/cut';
import { Feeling } from '../../src/crowd/feeling';
import { Things } from '../../src/crowd/things';
import { cityRoster } from '../../src/crowd/wardrobe';
import { people } from '../../src/districts/dragon-gate/people';
import { planOf } from '../../src/zone/people';

it('keeps both the bench and the fish from the doctor’s line', () => {
  const { plan, own } = planOf(people, 'dragon-gate', { rain: true });
  const at = 'dragon-gate/black-eyes-1';
  const sitter = plan.residents.find(r => r.id === at)!;
  expect(sitter.role).toBe('sitter');
  expect(sitter.stops[0]!.spot).toMatchObject({ kind: 'sit', seat: .45 });
  expect(own.get(at)!.at[0]).toEqual({ pose: 'compress', holds: ['compress'] });
  const bits = compress(), point = new Vector3();
  expect(bits.reduce((total, g) => total + g.index!.count / 3, 0)).toBeLessThan(365);
  for (const g of bits) {
    const n = g.attributes.normal;
    for (let i = 0; i < n.count; i++) expect(point.fromBufferAttribute(n, i).length()).toBeCloseTo(1, 5);
    g.computeBoundingBox();
  }
  for (let i = 1; i < bits.length; i++) expect(bits[i]!.boundingBox!.intersectsBox(bits[i - 1]!.boundingBox!)).toBe(true);
  expect(bits[2]!.boundingBox!.min.x).toBeLessThan(-.135);
});

it('folds clear of the thumb and fills the gap beneath the fingers', () => {
  // Palm space, measured on the skinned porter at the first press.
  // Units in millimetres. Permit two millimetres of give in the fabric.
  const [cloth] = compress(), p = cloth.attributes.position, idx = cloth.index!.array;
  const faces: Triangle[] = [];
  const vertex = (v: number) => new Vector3().fromBufferAttribute(p, v).multiplyScalar(1e3);
  for (let i = 0; i < idx.length; i += 3) faces.push(new Triangle(vertex(idx[i]), vertex(idx[i + 1]), vertex(idx[i + 2])));
  const point = new Vector3(), on = new Vector3();
  for (const [x, y, z] of [
    [-28, -29, -.9], [-12.7, -34.7, 4.2], [-27.7, 6, 20.4], [-8.4, 20.9, 22.3], [11.5, 24.2, 22], [.5, 2.3, 16.1],
  ]) {
    point.set(x, y, z);
    const gap = Math.min(...faces.map(f => f.closestPointToPoint(point, on).distanceTo(point)));
    expect(gap).toBeLessThan(2.1);
  }
});

it('winces on contact and relaxes the eyelids before the next person uses this face', () => {
  const f = new Feeling();
  const press = (t: number) => f.at(t, .1, 'compress', 'sit', false, false, .4, false);
  const resting = { ...press(.4) }, raised = { ...press(3.75) };
  expect(resting.shut).toBeGreaterThan(.26);
  expect(resting.squint! - raised.squint!).toBeGreaterThan(.39);
  expect(raised.shut).toBe(0);
  expect(offEye(6.5, .4)).toBe(0);
  press(6.5);
  expect(f.at(7, .1, null, null, false, false, .4, true).shut).toBe(0);
});

it('keeps the towel between the palm and the eye, then lifts it off without losing the grip', async () => {
  const tray = new Things(2);
  const mesh = tray.meshes.find(m => m.name === 'compress')!;
  const xyz = ['iX', 'iY', 'iZ'].map(k => mesh.geometry.getAttribute(k));
  const carriers = cityRoster().filter(o => o.key.startsWith('porter'));
  expect(carriers.length).toBeGreaterThan(0);
  for (const o of carriers) {
    const cast = await make({ ...o, figure: undefined });
    const body = new Body(o, cast, new Bones(64, 1), 0, new Texture(), new MeshBasicMaterial());
    body.pose = 'compress'; body.job = 'sit'; body.st.seat = .45;
    const { rig: r, doll: d } = body, { id } = r;
    let min = Infinity, max = -Infinity;
    const last = new Vector3();
    for (let k = 0; k < 114; k++) {
      body.update(.08, null);
      if (k < 8) continue;
      tray.begin(); tray.held('compress', d, 0, 0, 0, 0, r.m.H, [1, 1, 1]); tray.end();
      const at = new Vector3(...xyz.map(a => a.getW(0)));
      const palm = PAD.clone().multiplyScalar(r.m.hand / .189).applyQuaternion(d.wq[id.handR]).add(d.wp[id.handR]);
      expect(at.distanceTo(palm)).toBeLessThan(.0001);
      const rel = at.sub(d.wp[id.eyeR]).applyQuaternion(d.wq[id.head].clone().invert()).multiplyScalar(1 / r.m.hk);
      if (k > 8) expect(last.distanceTo(rel)).toBeLessThan(.038);
      last.copy(rel);
      min = Math.min(min, rel.z); max = Math.max(max, rel.z);
      if (rel.z < .026) expect(Math.hypot(rel.x, rel.y)).toBeLessThan(.022);
    }
    expect(min).toBeCloseTo(.023, 3);
    expect(max).toBeGreaterThan(.16);
  }
});
