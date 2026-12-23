import { expect, it } from 'vitest';
import { ring } from '../combat/ring';

const GANG = { id: 'gang', name: 'gang', level: 2, box: { min: { x: -5, y: 49, z: -25 }, max: { x: 5, y: 55, z: -15 } }, foes: [{ kind: 'cleaver_boy', at: { x: 0, y: 50, z: -20 } }], wounds: true, respawn: 30 } as const;

it('a gang keeps off the ground of a story as long as that runs, and is back when it is over', async () => {
  const r = await ring({ level: 2, dens: [GANG as never] }), { fight } = r, { dens } = fight, there = () => fight.foes.filter((f) => f.alive && f.den === 'gang'), runs = (n: number): void => { for (let i = 0; i < n; i++) r.tick(); };
  let sees = false; fight.seesAt = () => sees; dens.rests.add('gang'); runs(20); expect(there()).toHaveLength(0);
  // (it is over while he stands on their ground: nobody is there all at once, but only when he has gone a little way)
  r.hero.teleport({ x: 0, y: 50, z: -17 }); runs(5); dens.rests.delete('gang'); runs(120); expect(there()).toHaveLength(0); r.hero.teleport({ x: 0, y: 50, z: -8 }); runs(20); expect(there()).toHaveLength(0);
  r.hero.teleport({ x: 0, y: 50, z: 0 }); runs(20); expect(there()).toHaveLength(1);
  // (he stands before them as it begins: they leave him alone, and go when he looks elsewhere)
  sees = true; dens.rests.add('gang'); r.hero.teleport({ x: 0, y: 50, z: -17 }); runs(60); expect(there()).toHaveLength(1); expect(there()[0].awake).toBe(false);
  sees = false; runs(3); expect(there()).toHaveLength(0);
});
