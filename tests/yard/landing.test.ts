import { Vector3 } from 'three/webgpu';
import { expect, it } from 'vitest';
import { onTreads } from '../../src/hero/treads';
import { M } from '../../src/metrics';
import { HeroBody } from '../../src/yard/bodies';
import { ring } from '../combat/ring';

// The controller ticks at 60 Hz. Only the animation changes rate.
// A missed frame around contact once made the landing spring push up.
it('absorbs the same jump through the hips when the landing frame is late', async () => {
  const depths: number[] = [];
  for (const hz of [60,30,20,12]) {
    const r = await ring();
    try {
      const draw = new HeroBody(r.fight,hz===20?'heroPhone':'hero'), b = draw.body;
      onTreads(b,r.fight.phys,()=>true);
      const step = Math.round(1 / (hz*M.tick));
      const point = new Vector3();
      const height = () => {
        for (let i=0;i<step;i++) r.tick();
        draw.draw(step*M.tick,r.hero.pos);
        b.group.updateMatrixWorld(true);
        return point.setFromMatrixPosition(b.bones[b.rig.id.hips].matrixWorld).y;
      };
      for (let i=1;i<Math.round(.4*hz);i++) height();
      const rest = height();
      r.hand.tap('jump');
      let low = rest, high = rest, up = false;
      for (let i=0;i<hz;i++) {
        const y = height();
        if (!r.hero.grounded) { up = true; high = Math.max(high,y); }
        else if (up) low = Math.min(low,y);
      }
      expect(high-rest).toBeGreaterThan(.6);
      expect(rest-low, hz+' Hz').toBeGreaterThan(.07);
      expect(rest-low, hz+' Hz').toBeLessThan(.165);
      depths.push(rest-low);
    } finally { r.fight.phys.world.free(); }
  }
  expect(Math.max(...depths)-Math.min(...depths)).toBeLessThan(.03);
});
