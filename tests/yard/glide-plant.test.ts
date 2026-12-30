import { Vector3 } from 'three/webgpu';
import { expect, it } from 'vitest';
import { onTreads } from '../../src/hero/treads';
import { M } from '../../src/metrics';
import { HeroBody } from '../../src/yard/bodies';
import { ring } from '../combat/ring';

// The final approach to the market. A probe in the running game found
// a wet print 20 cm from the toe, while the boot was still in the air.
it.each([[20,0,2.6],[30,.74,2.6],[60,.74,2.6],[30,3,2.6],[30,.74,1.1],[30,.74,4.2]])(
  'takes canopy load on a planted boot at %i Hz and %d m/s forward, %d m/s down',
  async (hz, speed, descent) => {
    const r = await ring();
    try {
      const draw = new HeroBody(r.fight,hz===20?'heroPhone':'hero'), b = draw.body, h = r.hero;
      onTreads(b,r.fight.phys,()=>true);
      const joint = (name: string) => new Vector3().setFromMatrixPosition(b.bones[b.rig.id[name]].matrixWorld);
      const floor = 50, dt = 1/hz, yaw = 3.274;
      const ball = b.rig.restPos[b.rig.id.toeR].y;
      let gap = Infinity, error = Infinity, first = 0, high = 0, low = Infinity, lowestAt = 0;
      h.facing = yaw;
      for (let i=-hz;i<=hz;i++) {
        const t = i*dt, forward = speed*Math.exp(-16*Math.max(0,t));
        h.st = i<0 ? 'glide' : 'move'; h.grounded = i>=0;
        h.vel.y = i<0 ? -descent : -2;
        h.vel.x = forward*Math.sin(yaw); h.vel.z = forward*Math.cos(yaw);
        h.pos.x += dt*h.vel.x; h.pos.z += dt*h.vel.z;
        h.pos.y = floor+M.bodySkin+Math.max(0,-(t+.25*dt)*descent);
        draw.draw(dt,h.pos);
        b.group.updateMatrixWorld(true);
        if (i<0) continue;
        const hips = joint('hips').y;
        high = hips;
        if (hips<low) { low = hips; lowestAt = t; }
        if (!i) {
          const toe = joint('toeR'), foot = b.anim.feet.R;
          expect(foot.planted).toBe(true);
          gap = toe.y - ball - floor;
          error = Math.hypot(toe.x-foot.x,toe.z-foot.z);
          first = hips;
        }
      }
      const info = JSON.stringify({gap,error,drop:first-low,depth:high-low,lowestAt});
      expect(Math.abs(gap),info).toBeLessThan(.006);
      expect(error,info).toBeLessThan(.012);
      expect(first-low,info).toBeGreaterThan(.03*descent);
      expect(high-low,info).toBeGreaterThan(.017*descent);
      expect(high-low,info).toBeLessThan(Math.min(.18,.055*descent));
      expect(lowestAt,info).toBeGreaterThan(.055);
      expect(lowestAt,info).toBeLessThan(.24);
    } finally { r.fight.phys.world.free(); }
  }
);
