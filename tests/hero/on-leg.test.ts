import { expect, it } from 'vitest';
import { Animator } from '../../src/hero/anim/animator';
import { resolveParams } from '../../src/hero/params';
import { buildRig, sockets } from '../../src/hero/skeleton';
import { idleState } from '../../src/hero/state';

const rig = buildRig(resolveParams({}, 5), 0.02, false), stands = (seed: number): { anim: Animator; hips(secs: number): number[] } => {
  const anim = new Animator(rig, sockets(rig), seed, 1), st = idleState(); return { anim, hips: (secs) => Array.from({ length: secs * 30 }, () => { anim.update(1 / 30, st, null); return anim.S.hipsPos.x; }) };
}, sides = (x: number[]): number => new Set(x.filter((n) => Math.abs(n) > 0.005).map(Math.sign)).size;

it('changes the leg he rests on by himself, as ever', () => { expect(sides(stands(3).hips(60))).toBe(2); });
it('rests on the one leg he is told to, whoever he is, and changes it only seconds after he is let go', () => {
  const at: number[] = [];
  for (const seed of [1, 3, 8]) { const { anim, hips } = stands(seed); anim.onLeg = 1; hips(2); const held = hips(40); expect(sides(held)).toBe(1); expect(Math.max(...held) - Math.min(...held)).toBeLessThan(0.004); at.push(held.at(-1)!); anim.onLeg = null; expect(sides(hips(4))).toBe(1); expect(sides(hips(60))).toBe(2); }
  expect(Math.max(...at) - Math.min(...at)).toBeLessThan(0.004);
});
