import { expect, it } from 'vitest';
import { Eyes } from '../../src/actors/eyes';
import { HisSounds, type Heard } from '../../src/audio/his-sounds';
import { RULES } from '../../src/combat/data';
import { M } from '../../src/metrics';
import { HeroBody } from '../../src/yard/bodies';
import { ring } from '../combat/ring';

it.each([20,60])('the shoulders and jaw take the breath the player hears after braking at %i Hz', async hz => {
  const r = await ring();
  try {
    const draw = new HeroBody(r.fight,hz===20?'heroPhone':'hero'), b = draw.body;
    const eyes = new Eyes(), steady = new Eyes(), h = r.hero;
    let releases = 0;
    const sounds = new HisSounds<Heard>(h,{
      play(id){ if (id==='duel_breath') releases++; },
      setListener(){}, update(){}, loop(){}
    });
    draw.st.armed = false;
    draw.st.breathing = eyes.breathing = steady.breathing = sounds.breath;
    r.hand.move.y = 1;
    const dt = 1/hz, step = Math.round(dt/M.tick);
    let peak = 0, base = 0, opened = 0, closed = 1;
    for (let i=0;i<7*hz;i++) {
      if (i===4*hz) r.hand.move.y = 0;
      for (let j=0;j<step;j++) r.tick();
      const look = {yaw:h.facing,pitch:0};
      eyes.step(dt,h.pos,look,h.grounded,1.6,1);
      steady.step(dt,h.pos,look,h.grounded,1.6,0);
      draw.draw(dt,h.pos);
      b.group.updateMatrixWorld(true);
      if (i>4.55*hz) {
        const breath = sounds.breath, eye = eyes.eye.y - h.pos.y - RULES.eyeHeight;
        expect(steady.eye.y).toBeCloseTo(h.pos.y+RULES.eyeHeight,6);
        expect(Math.abs(eye)).toBeLessThan(.0026);
        const armY = (side: 'armL'|'armR') => b.bones[b.rig.id[side]].matrixWorld.elements[13];
        const level = (armY('armL')+armY('armR'))*.5;
        if (breath.rise>.93) { peak = level; expect(eye).toBeGreaterThan(.0014); }
        if (breath.rise<-.93) { base = level; expect(eye).toBeLessThan(-.0014); }
        if (Math.abs(breath.flow)>.9) opened = Math.max(opened,b.anim.face.jaw);
        if (Math.abs(breath.flow)<.12) closed = Math.min(closed,b.anim.face.jaw);
      }
      sounds.update(dt,eyes,b.anim.feet);
    }
    expect(releases).toBeGreaterThan(1);
    expect(base).toBeGreaterThan(50);
    expect(peak-base).toBeGreaterThan(.005);
    expect(opened-closed).toBeGreaterThan(.009);
  } finally { r.fight.phys.world.free(); }
});
