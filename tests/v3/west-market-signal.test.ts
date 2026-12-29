import { expect, test } from 'vitest';
import { heightAt } from '../../src/districts/west-market/moving';
import { brake, hoistSignal, legTime, signalsHoist } from '../../src/zone/public/circuit';

test('both nets wait for a lean at the end of the actual six second hold, never during movement', () => {
  const cue = hoistSignal(17, 6);
  try {
    for (const t of [0,23,46,69]) {
      cue.update(t + 4.359);
      expect(signalsHoist()).toBe(false);
      cue.update(t + 4.361);
      expect(signalsHoist()).toBe(true);
      cue.update(t + 5.999);
      expect(signalsHoist()).toBe(true);
      expect(heightAt(t + 5.999)).toBe(heightAt(t));
      cue.update(t + 6);
      expect(signalsHoist()).toBe(false);
      cue.update(t + 6.25);
      expect(heightAt(t + 6.25)).not.toBe(heightAt(t));
      expect(signalsHoist()).toBe(false);
    }
  } finally { cue.end(); }
  expect(signalsHoist()).toBe(false);
});

test('a cut holds the same phase and an old street cannot cancel the new hand', () => {
  const a = hoistSignal(17,6);
  const b = hoistSignal(17,6);
  try {
    b.update(5); a.end();
    expect(signalsHoist()).toBe(true);
    brake(true);
    b.update(legTime(5,91));
    expect(signalsHoist()).toBe(false);
    brake(false);
    expect(signalsHoist()).toBe(true);
    b.end(); b.update(5);
    expect(signalsHoist()).toBe(false);
  } finally { a.end(); b.end(); brake(false); }
});
