import { expect, it } from 'vitest';
import { during, FEELS } from '../../src/faces/feel';
import { Face } from '../../src/hero/anim/face';
import { MORPHS } from '../../src/hero/head';
import { rng } from '../../src/hero/rng';

it('sets the look that belongs to the line on the screen, and lets the face rest in every other', () => {
  let line: string | null = null; const feels = during(() => line, { 'a.1': 'worried' });
  expect(feels()).toBeNull(); line = 'a.1'; expect(feels()).toBe(FEELS.worried); line = 'a.2'; expect(feels()).toBeNull();
  const smiling = during(() => line, { 'a.1': 'worried' }, 'open smile'); expect(smiling()).toBe(FEELS['open smile']);
});

it('keeps speaking under an open smile, and keeps the mouth of a worried face shut when nobody speaks', () => {
  const at = (pose: typeof FEELS[keyof typeof FEELS], talk: number): Face => { const f = new Face(rng(3)); for (let i = 0; i < 120; i++) f.update(1 / 60, pose, talk, 0, 0); return f; };
  expect(at(FEELS['open smile'], .8).jaw).toBeGreaterThan(at(FEELS['open smile'], 0).jaw + .05);
  const f = at(FEELS.worried, 0); expect(f.jaw).toBeLessThan(.02); expect(f.weights[MORPHS.indexOf('browInnerUp')]).toBeGreaterThan(.8);
});
