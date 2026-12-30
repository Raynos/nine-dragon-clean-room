import { MeshBasicMaterial, Texture, Vector3 } from 'three/webgpu';
import { expect, it } from 'vitest';
import { Body, Bones } from '../../src/crowd/body';
import { make } from '../../src/crowd/cut';
import { cityRoster } from '../../src/crowd/wardrobe';
import { indoors } from '../../src/districts/the-well/indoors';

it('rests waiting hands on the knees and leaves the heels on the floor', async () => {
  const chair = indoors.find(c => c.id === 'rope-burn')!.lives![1]!;
  expect(chair.does).toBe('sit');
  expect(chair.pose).toBe('waits');
  for (const o of cityRoster().filter(o => o.key.startsWith('porter') || o.key === 'granny 2')) {
    const cast = await make({ ...o, figure: undefined });
    const body = new Body(o, cast, new Bones(64, 1), 0, new Texture(), new MeshBasicMaterial());
    body.pose = chair.pose!; body.job = 'sit'; body.st.seat = chair.seat;
    const { rig: r, doll: d } = body, { id } = r;
    let lo = Infinity, hi = -Infinity;
    for (let i = 0; i < 100; i++) {
      body.update(.1, null);
      if (i < 6) continue;
      for (const side of ['L', 'R'] as const) {
        const hand = id['hand' + side], knee = d.wp[id['shin' + side]];
        const pad = new Vector3(0, .068, -.015).multiplyScalar(r.m.hand / .189).applyQuaternion(d.wq[hand]).add(d.wp[hand]);
        expect(Math.hypot(pad.x - knee.x, pad.z - knee.z)).toBeLessThan(.086);
        expect(pad.y - knee.y).toBeGreaterThan(.046);
        expect(pad.y - knee.y).toBeLessThan(.125);
        const foot = id['foot' + side];
        expect(Math.abs(d.wp[foot].y - r.restPos[foot].y)).toBeLessThan(.05);
      }
      lo = Math.min(lo, d.wp[id.handR].z); hi = Math.max(hi, d.wp[id.handR].z);
    }
    expect(hi - lo).toBeGreaterThan(.018);
  }
});
