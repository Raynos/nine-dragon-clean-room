import { expect, it } from 'vitest';
import { MeshBasicMaterial, Texture, Triangle, Vector3 } from 'three/webgpu';
import { Body, Bones } from '../../src/crowd/body';
import { make } from '../../src/crowd/cut';
import { fingers } from '../../src/crowd/knuckles';
import { inPalm } from '../../src/crowd/offer';
import { cityRoster } from '../../src/crowd/wardrobe';
import { MAT } from '../../src/hero/geo';

it('rests the mandarin against the skinned palm between the thumb and fingers through the offer', async () => {
  for (const o of cityRoster().filter(o => ['shop 1', 'granny 2'].includes(o.key))) {
    const cast = await make({ ...o, figure: undefined }), b = cast.body, bones = new Bones(64, 1);
    const actor = new Body(o, cast, bones, 0, new Texture(), new MeshBasicMaterial());
    actor.pose = 'offers';
    const { rig: r, doll } = actor, hand = r.id.handR, joint = fingers(r), m = bones.data;
    const fingersAt = Array.from({ length: 5 }, (_, f) => [0, 1, 2].map(i => joint('R', f, i)));
    const palm = 5;
    const vertices: { v: number; f: number; p: Vector3 }[] = [];
    for (const v of new Set(b.idx)) {
      if (Math.floor(b.mat[v]) !== MAT.skin) continue;
      const f = b.uv1[2 * v] < 0 ? fingersAt.findIndex(ids => ids.includes(b.bones[4 * v]))
        : b.bones.subarray(4 * v, 4 * v + 4).includes(hand) ? palm : -1;
      if (f >= 0) vertices.push({ v, f, p: new Vector3() });
    }
    // Measure the actual reduced triangles. A corner alone can sit
    // well outside the rind while the middle of a pad bears weight.
    const by = new Map(vertices.map(v => [v.v, v] as const)), faces = [];
    for (let i = 0; i < b.idx.length; i += 3) {
      const a = by.get(b.idx[i]), c = by.get(b.idx[i + 1]), d = by.get(b.idx[i + 2]);
      if (a && a.f === c?.f && a.f === d?.f) faces.push({ f: a.f, triangle: new Triangle(a.p, c.p, d.p) });
    }
    const origin = new Vector3(), contact = new Vector3();
    for (let frame = 0; frame < 44; frame++) {
      actor.update(.16, null);
      const centre = inPalm(doll, new Vector3()), q = doll.wq[hand].clone().invert();
      const gap = [Infinity, Infinity, Infinity, Infinity, Infinity, Infinity];
      for (const { v, p } of vertices) {
        const x = b.pos[3 * v], y = b.pos[3 * v + 1], z = b.pos[3 * v + 2];
        p.set(0, 0, 0);
        for (let i = 4 * v; i < 4 * v + 4; i++) {
          const k = b.weights[i], a = b.bones[i] * 12;
          p.x += k * (m[a] * x + m[a + 1] * y + m[a + 2] * z + m[a + 3]);
          p.y += k * (m[a + 4] * x + m[a + 5] * y + m[a + 6] * z + m[a + 7]);
          p.z += k * (m[a + 8] * x + m[a + 9] * y + m[a + 10] * z + m[a + 11]);
        }
        // Millimetres against the peel's 41 x 36 mm envelope. Allow
        // some give in the fingertip but never sink to the nail bed.
        p.sub(centre).applyQuaternion(q).multiplyScalar(189 / r.m.hand);
        p.z *= 41 / 36;
      }
      for (const { f, triangle } of faces)
        gap[f] = Math.min(gap[f], triangle.closestPointToPoint(origin, contact).length() - 41);
      expect(Math.min(...gap), `${o.key} frame ${frame}: ${gap.map(n => n.toFixed(2)).join(' ')}`).toBeGreaterThan(-2.5);
      expect(Math.max(gap[0], gap[2], gap[3], gap[palm])).toBeLessThan(1);
      expect(gap[1]).toBeLessThan(2);
      expect(gap[4]).toBeGreaterThan(1);
    }
  }
});
