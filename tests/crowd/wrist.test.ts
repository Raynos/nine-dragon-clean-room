import { MeshBasicMaterial, Texture, Vector3 } from 'three/webgpu';
import { expect, it } from 'vitest';
import { Body, Bones } from '../../src/crowd/body';
import { make } from '../../src/crowd/cut';
import { cityRoster } from '../../src/crowd/wardrobe';
import { makeBody } from '../../src/hero/body';
import { MAT, Skin } from '../../src/hero/geo';
import { resolveParams } from '../../src/hero/params';
import { buildRig } from '../../src/hero/skeleton';

it('delivers the last ring of the forearm entirely to the turned radius and hand', () => {
  const p = resolveParams({}, 5), skin = new Skin();
  for (const full of [true, false]) {
    const rig = buildRig(p, .02, full), body = makeBody(rig, p, .5);
    for (const side of ['L', 'R'] as const) for (let i = 0; i <= 20; i++) {
      body.limbSkin('arm', side, 1.8 + .01 * i, skin.clear());
      expect(skin.w.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 3);
      if (i >= 5) expect(skin.b).not.toContain(rig.id['fore' + side]);
    }
  }
});

it('keeps the wrist full as the seller turns a palm up, raises the fruit and draws back', async () => {
  const seller = cityRoster().find(o => o.key === 'shop 1')!;
  const cast = await make({ ...seller, figure: undefined }), b = cast.body, bones = new Bones(64, 1);
  const actor = new Body(seller, cast, bones, 0, new Texture(), new MeshBasicMaterial());
  actor.pose = 'offers';
  const { rig: r, doll } = actor, hand = r.id.handR;
  const centre = r.restPos[hand], inv = r.restQ[hand].clone().invert();
  const ring = [];
  for (const v of new Set(b.idx)) {
    if (Math.floor(b.mat[v]) !== MAT.skin) continue;
    const p = new Vector3().fromArray(b.pos, v * 3), rest = p.clone().sub(centre).applyQuaternion(inv);
    if (Math.abs(rest.y) < .0001 && rest.length() < .04) ring.push({ v, p, radius: rest.length() });
  }
  expect(ring.length).toBeGreaterThan(3);
  let least = 1;
  const a = new Vector3(), m = bones.data;
  for (let frame = 0; frame < 60; frame++) {
    actor.update(.16, null);
    for (const { v, p, radius } of ring) {
      a.set(0, 0, 0);
      for (let i = v * 4; i < v * 4 + 4; i++) {
        const k = b.weights[i], row = b.bones[i] * 12;
        for (let j = 0; j < 3; j++) {
          const t = row + 4 * j;
          const value = m[t] * p.x + m[t + 1] * p.y + m[t + 2] * p.z + m[t + 3];
          a.setComponent(j, a.getComponent(j) + k * value);
        }
      }
      least = Math.min(least, a.distanceTo(doll.wp[hand]) / radius);
    }
  }
  expect(least).toBeGreaterThan(.85);
});
