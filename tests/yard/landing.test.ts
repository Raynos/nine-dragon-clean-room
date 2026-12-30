import { Vector3 } from 'three/webgpu';
import { expect, it } from 'vitest';
import { BodySounds } from '../../src/audio/body-sounds';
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

it.each([[20,0],[20,1],[30,0],[30,1],[60,1],[60,2]])(
  'places the leading toe on the wet hit at %i Hz and pace %i',
  async (hz, pace) => {
    const r = await ring();
    try {
      const draw = new HeroBody(r.fight,hz===20?'heroPhone':'hero'), b = draw.body;
      onTreads(b,r.fight.phys,()=>true);
      const sound = new BodySounds(r.hero,{play(){},loop(){}},()=>true);
      const step = Math.round(1 / (hz*M.tick)), toe = new Vector3();
      let contacts = 0, before = 0, low = Infinity, arrival = 0;
      r.hand.move.y = Math.min(1,pace);
      if (pace===2) r.hand.press('sprint');
      for (let i=0;i<1.25*hz;i++) {
        if (i===Math.round(hz*.4)) r.hand.press('jump');
        if (i===Math.round(hz*.4)+Math.ceil(hz*.075)) r.hand.release('jump');
        for (let j=0;j<step;j++) r.tick();
        draw.draw(step*M.tick,r.hero.pos);
        b.group.updateMatrixWorld(true);
        const hip = b.bones[b.rig.id.hips].matrixWorld.elements[13];
        sound.update(step*M.tick,b.anim.feet,hit=>{
          if (!hit.landing) return;
          contacts++;
          expect(hit.wet).toBe(true);
          expect(b.anim.feet[hit.side].planted).toBe(true);
          const joint = b.rig.id[hit.side==='L'?'toeL':'toeR'];
          toe.setFromMatrixPosition(b.bones[joint].matrixWorld);
          expect(Math.hypot(toe.x-hit.pos.x,toe.z-hit.pos.z)).toBeLessThan(.012);
          expect(Math.abs(toe.y-b.rig.restPos[joint].y-hit.pos.y)).toBeLessThan(.009);
          expect(before-hip).toBeGreaterThan(.035);
          arrival = hip;
        });
        if (contacts) low = Math.min(low,hip);
        before = hip;
      }
      expect(contacts).toBe(1);
      expect(arrival-low).toBeGreaterThan(.048);
    } finally { r.fight.phys.world.free(); }
  }
);
