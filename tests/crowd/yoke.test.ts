import { Matrix4, Vector3 } from 'three/webgpu';
import { expect, it } from 'vitest';
import { bend, carry, gait, stance } from '../../src/crowd/poses';
import { Things } from '../../src/crowd/things';
import { Animator } from '../../src/hero/anim/animator';
import { resolveParams } from '../../src/hero/params';
import { buildRig, sockets } from '../../src/hero/skeleton';
import type { HeroState } from '../../src/hero/state';
import { Doll } from '../../src/town/jobs';

it('keeps the palm on the bent bamboo and the fingertips down beside it through a stride', () => {
  const things = new Things(1), mesh = things.meshes.find(m => m.name === 'pole')!;
  for (const [height, speed] of [[1.54, .9], [1.68, 0], [1.81, 1.4]]) {
    const params = resolveParams({ height, age: 47, sex: height < 1.6 ? 1 : 0 } as Parameters<typeof resolveParams>[0], 5);
    const rig = buildRig(params, .02, false), d = new Doll(rig), { id } = rig, dt = 1 / 30;
    const anim = new Animator(rig, sockets(rig), 5, 1);
    const st: HeroState = { pos: { x: 0, y: 0, z: 0 }, facing: 0, vel: { x: 0, y: 0, z: speed }, grounded: true, mode: 'move' };
    const tilt: number[] = [];
    for (let t = 0; t < 3; t += dt) {
      st.pos.z += speed * dt; anim.update(dt, st, null); d.set(anim.S.localQ, anim.S.hipsPos); d.solve();
      if (speed) gait(d, .4);
      else stance(d, .4, t, 'pole');
      carry(d, .4, t, 'pole'); d.solve(); bend(d, 'pole', t); d.solve();
      things.begin(); things.held('pole', d, 0, 0, 0, 0, height, [1, 1, 1]); things.end();
      const rows = ['iX', 'iY', 'iZ'].map(k => new Vector3().fromBufferAttribute(mesh.geometry.getAttribute(k), 0));
      const [x, y, z] = rows, at = (k: string) => mesh.geometry.getAttribute(k).getW(0);
      const local = new Matrix4().set(x.x, x.y, x.z, at('iX'), y.x, y.y, y.z, at('iY'), z.x, z.y, z.z, at('iZ'), 0, 0, 0, 1).invert();
      const palm = d.wp[id.handR].clone().lerp(d.wp[id.miR1], .35).applyMatrix4(local);
      const middle = d.wp[id.miR2].clone().applyMatrix4(local);
      const cuff = d.wp[id.handR].clone().lerp(d.wp[id.foreR], .20).applyMatrix4(local);
      const sag = .036 * (palm.z / .78) ** 2;
      expect(palm.z).toBeGreaterThan(.423);
      expect(palm.z).toBeLessThan(.635);
      expect(Math.abs(palm.x)).toBeLessThan(.022);
      expect(palm.y + sag).toBeGreaterThan(.029);
      expect(palm.y + sag).toBeLessThan(.044);
      expect(Math.hypot(cuff.x, cuff.y + .036 * (cuff.z / .78) ** 2)).toBeGreaterThan(.054);
      expect(middle.x).toBeGreaterThan(.033);
      expect(middle.y + sag).toBeLessThan(.006);
      tilt.push(y.z);
    }
    if (speed) expect(Math.max(...tilt) - Math.min(...tilt)).toBeGreaterThan(.017);
  }
});
