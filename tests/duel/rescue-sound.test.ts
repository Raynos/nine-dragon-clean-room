import { Quaternion } from 'three/webgpu';
import { expect, it, vi } from 'vitest';
import { SFX_IDS } from '../../src/audio/types';
import { RollingPail } from '../../src/film/rolling';
import { C02, c02 } from '../../src/film/scenes/c02';
import { BITES, C03, PICKS, SLICE, T3 } from '../../src/film/scenes/c03';
import { CABLE_CAR } from '../../src/move/cars';
import { CATCH } from '../../src/one/rescue-sound';
import { NAMES, OneSound } from '../../src/one/sound';
import { Score } from '../../src/scene/score';

it('hears each hand and foot in the rescue, with no unbound scene cues', () => {
  const events = C02.sounds!.map(s => s.sound);
  for (const name of events) expect(Object.hasOwn(CATCH, name) || SFX_IDS.some(s => s === name), name).toBe(true);
  const bound = C03.sounds!.map(s => s.sound).filter(k => Object.hasOwn(CATCH, k));
  expect([...new Set([...events.filter(k => k.startsWith('c2-')), ...bound]), 'c2-lug', 'c2-bail'].sort()).toEqual(Object.keys(CATCH).sort());
  expect(events.filter(s => s === 'step_metal')).toHaveLength(2);
});

it('hears the wrist, binding, kick, line and pickup where they happen and preserves both silences', () => {
  const timeline = C03.sounds!;
  for (const { sound } of timeline) {
    expect(Object.hasOwn(CATCH, sound) || SFX_IDS.some(s => s === sound) || NAMES.includes(sound) ||
      sound.startsWith('m1/defeat.'), sound).toBe(true);
  }
  const touch = (name: string) => timeline.find(e => e.sound === name);
  expect(touch('c3-cane')).toMatchObject({ t: SLICE, at: 'hero:eyes' });
  expect(touch('c3-boot')).toMatchObject({ t: T3.boot, at: 'hero:chest' });
  expect(touch('c3-cable')).toMatchObject({ t: BITES, at: 'hero:handL' });
  expect(touch('c3-break')).toMatchObject({ t: BITES + .3 });
  expect(touch('c3-return')).toMatchObject({ t: T3.ho });
  expect(touch('c3-lift')).toMatchObject({ t: PICKS, at: 'ho:handL' });
  const noise = timeline.filter(s => s.sound !== 'silence');
  expect(noise.every(s => +s.t >= .5 && +s.t < T3.black)).toBe(true);
  expect(timeline.filter(s => s.sound === 'silence').map(s => s.t)).toEqual([0, T3.black]);
});

it('stops the reel on the bite, takes the sign from its first strike and hears the hatch go quiet', () => {
  const sound = new OneSound({ play: vi.fn(), into: () => null });
  const play = vi.fn(), along = vi.fn(), cut = vi.fn();
  Object.assign(sound, { once: { play }, along, cut, apply: vi.fn() });
  sound.sound('reel');
  expect(along.mock.calls[0][0]).toBe('one-reel');
  expect(along.mock.calls[0][1].gain).toBeLessThan(.4);
  sound.sound('c3-cable');
  expect(cut).toHaveBeenCalledOnce();
  sound.sound('c3-break');
  expect(along.mock.calls[1][0]).toBe('one-sign-fall');
  expect(along.mock.calls[1][1].offset).toBeCloseTo(2, 1);
  sound.sound('c3-return');
  expect(cut).toHaveBeenCalledTimes(2);
  expect(sound.want.wind).toBeGreaterThan(0);
  sound.sound('sign-fall');
  expect(play).toHaveBeenCalledWith('one-sign-fall', expect.objectContaining({ gain: .6 }));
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
