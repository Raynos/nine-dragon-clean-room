import { Quaternion } from 'three/webgpu';
import { expect, it, vi } from 'vitest';
import { SFX_IDS } from '../../src/audio/types';
import { RollingPail } from '../../src/film/rolling';
import { C02, c02 } from '../../src/film/scenes/c02';
import { CABLE_CAR } from '../../src/move/cars';
import { CATCH } from '../../src/one/rescue-sound';
import { OneSound } from '../../src/one/sound';
import { Score } from '../../src/scene/score';

it('hears each hand and foot in the rescue, with no unbound scene cues', () => {
  const events = C02.sounds!.map(s => s.sound);
  for (const name of events) expect(Object.hasOwn(CATCH, name) || SFX_IDS.some(s => s === name), name).toBe(true);
  expect([...new Set(events.filter(k => k.startsWith('c2-'))), 'c2-lug', 'c2-bail'].sort()).toEqual(Object.keys(CATCH).sort());
  expect(events.filter(s => s === 'step_metal')).toHaveLength(2);
});

it.each([24, 30, 60])('knocks four times under the actual pail, staying quiet through the cut at %s Hz', fps => {
  const zero = { x: 0, y: 0, z: 0 }, base = { ...zero, yaw: 0 };
  const live = { aspect: 1.6, base, hero: { pos: zero, facing: 0, vel: zero } };
  const score = new Score(c02(CABLE_CAR.hx), { take: () => 1, length: () => 1 });
  const pail = new RollingPail(.96);
  const deck = { ...base, rot: new Quaternion() };
  for (let run = 0; run < 2; ++run) {
    const raps: number[] = [], impacts: string[] = [];
    for (let i = 0; i <= 5 * fps; ++i) {
      const { pos } = score.actor('bucket', i / fps, live);
      if (pail.roll(deck, pos)) { raps.push(pos.x); impacts.push(pail.impact); }
      expect(pail.roll(deck, pos)).toBe(false);
    }
    expect(impacts).toEqual(['c2-lug', 'c2-bail', 'c2-lug', 'c2-bail']);
    expect(raps).toHaveLength(4);
    for (const [i, x] of raps.entries()) {
      const target = .7 + (i + .5) * Math.PI * .1215 * .96;
      expect(x).toBeGreaterThanOrEqual(target);
      expect(x).toBeLessThan(target + 1.5 / fps);
    }
  }
});

it('pans the knock across the deck and lets the blades ring out after the heel damps the rim', () => {
  const param = { setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {} };
  const sides: { pan: { value: number }; disconnect: () => void }[] = [], starts = new Set<number>();
  const ctx = {
    currentTime: 0, sampleRate: 48000,
    createStereoPanner() {
      const side = { pan: { value: 0 }, connect() {}, disconnect: vi.fn() };
      sides.push(side);
      return side;
    },
    createGain: () => ({ gain: param, connect() {} }),
    createBuffer: () => ({ getChannelData: () => new Float32Array(2) }),
    createBufferSource: () => ({ connect() {}, start() {} }),
    createBiquadFilter: () => ({ frequency: {}, Q: {}, connect() {} }),
    createOscillator: () => ({ frequency: param, start: (t: number) => starts.add(t), stop() {}, connect() {} }),
  };
  const engine = { play: vi.fn(), into: vi.fn(() => ({ ctx, to: {} })) };
  const sound = new OneSound(engine as never);
  Object.assign(sound, { eye: { eye: { x: 1.5, y: 1.4, z: 0 }, look: { yaw: 0 } } });
  vi.useFakeTimers();
  try {
    for (const x of [.7, 1.9]) sound.sound('c2-lug', { x, y: 0, z: -.9 });
    expect(sides[0].pan.value).toBeLessThan(-.35);
    expect(sides[1].pan.value).toBeGreaterThan(.2);
    starts.clear();
    sound.sound('c2-stop', { x: 2.1, y: 0, z: -.9 });
    expect(engine.into).toHaveBeenCalledWith('sfx');
    expect(starts.has(0)).toBe(true);
    expect(starts.has(.034)).toBe(true);
    expect(starts.has(.13)).toBe(true);
    vi.advanceTimersByTime(1000);
    for (const s of sides) expect(s.disconnect).toHaveBeenCalledOnce();
  } finally { vi.useRealTimers(); }
});
