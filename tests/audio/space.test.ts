import { describe, expect, it } from 'vitest';
import { AcrossAir, RoomTone, type SoundRay } from '../../src/audio/space';
import { FakeCtx, count, errors } from './fake';

const at = { x: 0, y: 1.6, z: 0 }, right = { x: 1, y: 0, z: 0 };
const wall = (d: number): SoundRay => (_x, _y, _z, x, _h, _z2, range) =>
  x > .9 && d < range ? { t: d, nx: -1, ny: 0, nz: 0 } : null;

describe('first returns in the city', () => {
  it('uses round-trip distance, reverses the stereo field with the camera and has no return over the gorge', () => {
    const field = new AcrossAir(false);
    field.measure(wall(3.43), at, right);
    const dominant = field.taps.reduce((a, b) => a.gain > b.gain ? a : b);
    expect(dominant.pan).toBeGreaterThan(.5);
    expect(dominant.delay).toBeCloseTo(.02, 3);
    const level = dominant.gain;
    field.measure(wall(3.43), at, { x: -1, y: 0, z: 0 });
    expect(dominant.pan).toBeLessThan(-.5);
    expect(dominant.gain).toBeCloseTo(level, 6);
    field.measure(() => null, at, right);
    expect(field.taps.every((t) => t.gain === 0)).toBe(true);
  });

  it('attenuates a hidden source more than a partly exposed one, without muffling the floor beneath a boot', () => {
    const s = new AcrossAir(false);
    const p = { x: 5, y: .02, z: 0 };
    const clear = s.blocked(wall(4.94), at, p);
    const post = s.blocked((...a) => a[1] > at.y ? null : wall(2)(...a), at, p);
    const shut = s.blocked(wall(2), at, p);
    expect(clear).toBe(0);
    expect(post).toBeGreaterThan(clear);
    expect(shut).toBeGreaterThan(post);
    expect(shut).toBeLessThanOrEqual(1);
    expect(s.blocked(wall(.1), at, { ...at, x: .3 })).toBe(0);
  });

  it('keeps a fixed audio graph through many doorways and spends fewer taps on a phone', () => {
    const ctx = new FakeCtx() as unknown as AudioContext;
    const phone = new AcrossAir(true);
    expect(phone.taps.length).toBeLessThan(new AcrossAir(false).taps.length);
    const tone = new RoomTone(ctx, ctx.createGain(), ctx.createGain(), ctx.createGain(), phone);
    const initial = count.created;
    for (let i = 1; i <= 3000; i++) {
      phone.measure(wall(.5 + (i % 20)), at, right);
      tone.set(i / 10);
    }
    expect(count.created).toBe(initial);
    expect(errors).toEqual([]);
    expect(phone.taps.reduce((a, b) => a + b.gain, 0)).toBeLessThan(.4);
    tone.silence(301);
  });
});
