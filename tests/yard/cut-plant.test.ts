import { Vector3 } from 'three/webgpu';
import { expect, it } from 'vitest';
import { BodySounds } from '../../src/audio/body-sounds';
import { M } from '../../src/metrics';
import { HeroBody } from '../../src/yard/bodies';
import { box } from '../bot';
import { ring } from '../combat/ring';

// The forward attack into the tea house at z=97.70 sounded on
// the wooden wall a quarter of a metre behind the stone threshold.
// Compare the contacts used by the mixer with the drawn toe joints.
it.each([[1,.35,false],[2,.35,false],[3,.36,true],[2,.74,true]] as const)(
  'keeps the sole and its sound on the paving through a strike (%i ticks, room %d, heavy %s)',
  async (stride,d,heavy) => {
    const r = await ring({ boxes:[{ ...box(0,52,-d-.1,6,2,.1), floor:'wood' }] });
    try {
      const draw = new HeroBody(r.fight,stride===1?'hero':'heroPhone');
      const sound = new BodySounds(r.hero,{ play(){}, loop(){} });
      const pt = new Vector3(), { body } = draw;
      const heard:string[] = [], feet = body.anim.feet;
      let error = 0, contact = Infinity, physical = Infinity, steps = 0;
      r.hand.move.y = 1;
      for (let i=-36; i<78; i++) {
        if (i===0 || (!heavy && (i===19 || i===39))) r.hand.tap(heavy?'heavy':'attack');
        r.tick();
        if (i%stride) continue;
        draw.draw(M.tick*stride,r.hero.pos);
        body.group.updateMatrixWorld(true);
        sound.update(M.tick*stride,feet,e=>{
          if (i>=0) heard.push(e.surface);
        });
        if (i<0) continue;
        for (const side of ['L','R'] as const) {
          pt.setFromMatrixPosition(body.bones[body.rig.id[side==='L' ? 'toeL' : 'toeR']].matrixWorld);
          physical = Math.min(physical,d+pt.z);
          const f = feet[side];
          if (f.planted) {
            contact = Math.min(contact,d+f.z);
            error = Math.max(error,Math.hypot(f.x-pt.x,f.z-pt.z));
            steps++;
          }
        }
      }
      const info = JSON.stringify({ contact, physical, error, steps, heard });
      expect(steps,info).toBeGreaterThan(12);
      expect(contact,info).toBeGreaterThan(.068);
      expect(physical,info).toBeGreaterThan(.05);
      expect(error,info).toBeLessThan(.07);
      expect(heard.length,info).toBeGreaterThan(0);
      expect(new Set(heard),info).toEqual(new Set(['stone']));
    } finally { r.fight.phys.world.free(); }
  }
);
