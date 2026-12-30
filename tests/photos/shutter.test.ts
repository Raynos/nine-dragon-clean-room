import { expect, it } from 'vitest';
import { USUAL, readKeys } from '../../src/core/keys';
import { padAction, press } from '../../src/core/sheet';
import { RECIPES } from '../../src/audio/sfx';
import { RECORDED } from '../../src/audio/recorded';
import type { S } from '../../src/audio/synth';
import { takes } from '../../src/sound/book';

it('adds the shutter to old controls without giving away a favourite key', () => {
  const { photo, ...before } = USUAL;
  expect(photo).toBe('KeyB');
  const keys = readKeys({ ...before, jump: 'KeyB' });
  expect(keys.jump).toBe('KeyB');
  expect(keys.photo).not.toBe('KeyB');
  expect(press('photo', 'desktop', keys).caps).toEqual([keys.photo.slice(3)]);
  expect(press('photo', 'touch', keys).caps).toEqual(['Menu · Camera']);
  for (const bow of [true, false]) expect(padAction(7,bow,true)).toBe('photo');
  expect(padAction(7,true,false)).toBe('fire');
});

it('finds a free key when an old layout has used every spare', () => {
  const actions = Object.keys(USUAL).filter(name => name !== 'photo');
  const letters = [...'GHLNTUXYZBOCADEFS'].map(k => 'Key' + k);
  const layout = [...letters, ...[...'234567890'].map(k => 'Digit' + k)];
  const old = Object.fromEntries(actions.map((name,i) => [name,layout[i]]));
  const { photo, ...rest } = readKeys(old);
  expect(rest).toEqual(old);
  expect(photo).toBeTruthy();
  expect(layout).not.toContain(photo);
});

it('has a local shutter and winding lever even on a cold cache', () => {
  const [bank] = RECORDED.shutter!;
  expect(takes('effects',bank)).toHaveLength(2);
  const steps: number[] = [];
  const voice = { noise: ({ t = 0 }) => steps.push(t), ring() {} };
  RECIPES.shutter.fn(voice as unknown as S);
  expect(steps[0]).toBe(0);
  expect(Math.max(...steps)).toBeGreaterThan(.135);
  expect(Math.max(...steps)).toBeLessThan(.45);
});
