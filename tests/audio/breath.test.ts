import { expect, it } from 'vitest';
import { HisSounds } from '../../src/audio/his-sounds';
import type { PlayOpts, SfxId } from '../../src/audio/types';
import { Breathing } from '../../src/move/breathing';

const origin = () => ({ x:0, y:0, z:0 });

it.each([20,30,60,90])('turns at the top and bottom of the same breath heard at %i Hz', hz => {
  const h = { pos:origin(), vel:origin(), st:'move' as const, grounded:true };
  const feet = { L:{ ...origin(),planted:true }, R:{ ...origin(),planted:true } };
  const ear = { eye:origin(), look:{yaw:0} };
  const mouth = { x:-1.2, y:1.31, z:.125 };
  let reads = 0, count = 0;
  let voice: SfxId | undefined;
  const s = new HisSounds(h, {
    play(id: SfxId,opts?: PlayOpts) {
      if (id!=='inhale' && id!=='duel_breath') return;
      expect(opts?.pos).toEqual(mouth);
      voice = id;
      count++;
    },
    loop(){}, setListener(){}, update(){}
  },undefined,()=>{ reads++; return {...mouth}; });
  const cycle = s.breath;
  let prior = 0, descending = false;
  for (let i=0;i<16*hz;i++) {
    voice = undefined;
    h.vel.x = i<10*hz ? 6.3 : 0;
    h.pos.x += h.vel.x/hz;
    mouth.x = h.pos.x+.11;
    mouth.y = 1.49+.04*Math.sin(i*.32);
    s.update(1/hz,ear,feet);
    if (voice) {
      expect(voice).toBe(descending ? 'duel_breath' : 'inhale');
      if (count>1) expect(cycle.rise*(descending?1:-1)).toBeGreaterThan(.95);
      descending = !descending;
    }
    if (i>4*hz && i<11*hz && Math.abs(cycle.flow)>.12)
      expect((cycle.rise-prior)*Math.sign(cycle.flow)).toBeGreaterThan(0);
    expect(Math.abs(cycle.rise-prior)).toBeLessThan(14/hz);
    prior = cycle.rise;
  }
  expect(reads).toBe(count);
  expect(count).toBeGreaterThan(10);
  s.update(1/hz,ear,null);
  expect([cycle.rise,cycle.flow,cycle.effort]).toEqual([0,0,0]);
});

it('carries elapsed breathing time through alternating long and short frames', () => {
  const run = (frames: number[]) => {
    const breath = new Breathing();
    const cues: number[] = [];
    let now = 0;
    for (let i=0;now<30;i++) {
      const dt = frames[i%frames.length];
      now += dt;
      if (breath.step(dt,1,false)) cues.push(now);
    }
    return cues.slice(0,32);
  };
  const fine = run([1/120]), uneven = run([1/60,1/20,1/30]);
  expect(uneven).toHaveLength(32);
  for (const [i,t] of uneven.entries()) expect(Math.abs(t-fine[i])).toBeLessThan(.071);
});
