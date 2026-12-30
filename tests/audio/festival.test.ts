import { expect, it } from 'vitest';
import { SFX_IDS } from '../../src/audio/types';
import { RECIPES } from '../../src/audio/sfx';
import type { S } from '../../src/audio/synth';
import type { Vec } from '../../src/core/hook';
import { Festival } from '../../src/districts/dragon-gate/wish-sounds';
import { FireSky } from '../../src/districts/dragon-gate/festival-sky';
import { Wishes } from '../../src/districts/dragon-gate/wish-flight';
import { RECORDED } from '../../src/audio/recorded';
import { takes } from '../../src/sound/book';

const ground = { x: -9.1, y: 251.8, z: 117.5 };
const past = { x: -5, y: 254, z: 115 };

it('recognises both kites by ear, even on the first flight with a cold cache', () => {
  const used = new Set<string>();
  for (const id of ['kite-red', 'kite-jade'] as const) {
    expect(SFX_IDS).toContain(id);
    const [take] = RECORDED[id]!;
    const clips = takes('effects', take);
    expect(clips.length).toBeGreaterThan(0);
    expect(used.has(take)).toBe(false);
    used.add(take);
    const taps: number[] = [];
    const voice = { ring: ({ f }: { f: number }) => taps.push(f), noise() {} };
    RECIPES[id].fn(voice as unknown as S);
    expect(taps.length).toBe(id === 'kite-red' ? 1 : 2);
    expect(RECIPES[id].ref).toBeGreaterThanOrEqual(4);
  }
});

it('keeps the distant salute distinct from combat, and places the tail below the burst', () => {
  const heard: [string, Vec][] = [];
  const audio = new Festival((id, at) => heard.push([id, at]));
  const high = { x: -17, y: 275, z: 73 };
  audio.sky('charge', ground);
  audio.sky('break', high);
  audio.sky('embers', high);
  expect(heard.map(v => v[0])).toEqual(['sky-climb', 'sky-burst', 'sky-spark']);
  expect(heard[0]![1]).toEqual(ground);
  expect(heard[1]![1]).toEqual(high);
  expect(heard[2]![1].y).toBeLessThan(274);
  expect(takes('effects', RECORDED['sky-burst']?.[0] ?? '')).toHaveLength(3);
  expect(takes('effects', RECORDED['sky-spark']?.[0] ?? '')).toHaveLength(2);
  for (const cue of ['sky-climb', 'sky-burst', 'sky-spark'] as const) {
    expect(SFX_IDS).toContain(cue);
    expect(RECIPES[cue].ref).toBeGreaterThan(20);
  }
});

it('hears both birds from their own roofs before the full silver report', () => {
  const heard: [string, number, number][] = [];
  let t = 0;
  const sound = new Festival((id, at) => {
    if (id !== 'sky-climb') heard.push([id, at.x, t]);
  });
  const sky = new FireSky(false), eye = { x: -10, y: 273, z: 114 };
  sky.both();
  for (; t < 7; t += 1/120) sky.advance(1/120, eye, sound.sky);
  expect(heard.map(([id,x]) => [id,x])).toEqual([['sky-red',-38],['sky-jade',-50],['sky-burst',-48]]);
  expect(heard[0]![2]).toBeGreaterThan(3.32);
  expect(heard[1]![2]).toBeGreaterThan(3.98);
  expect(heard[2]![2]).toBeGreaterThan(5.25);
  for (const cue of ['sky-red', 'sky-jade'] as const) {
    expect(takes('effects', RECORDED[cue]![0])).toHaveLength(1);
    expect(RECIPES[cue].fixed).toBe(true);
    expect(RECIPES[cue].ref).toBeGreaterThan(20);
  }
});

it('has three separate paper takes for the two levels and a fallback in the effect bank', () => {
  const id = 'lantern-paper';
  expect(new Set(takes('effects', RECORDED[id]?.[0] ?? '')).size).toBe(3);
  expect(RECIPES[id].ref).toBeGreaterThan(4);
});

it('puts the wet snaps in the well on their own voice with a cold-cache fallback', () => {
  const id = 'wet-snap';
  expect(SFX_IDS).toContain(id);
  expect(new Set(takes('effects', RECORDED[id]?.[0] ?? '')).size).toBe(3);
  expect(RECIPES[id].ref).toBeGreaterThan(4);
  expect(RECIPES[id].fn).toBeTypeOf('function');
});

it('the catch sounds once and the fastenings release along the actual balconies, independent of frame cadence', () => {
  for (const fps of [24, 60, 90]) {
    const events: { id: string; at: Vec }[] = [];
    const w = new Wishes(), a = new Festival((id, at) => events.push({ id, at: { ...at } }));
    a.trigger(ground);
    w.release();
    for (let i = 0; i < 10 * fps; i++) {
      w.move(1 / fps);
      a.draw(1 / fps, ground, past, w);
    }
    const catchAt = events.filter(q => q.id === 'lantern-catch');
    expect(catchAt).toEqual([{ id: 'lantern-catch', at: ground }]);
    const ribs = events.filter(q => q.id === 'lantern-bamboo');
    expect(ribs).toHaveLength(3);
    expect(ribs[0]!.at.x).toBeLessThan(-6);
    expect(ribs[1]!.at.z).toBeGreaterThan(121);
    expect(ribs[2]!.at.x).toBeGreaterThan(8);
    expect(events.filter(q => q.id === 'lantern-paper')).toHaveLength(6);
    for (const { id } of events) {
      expect(SFX_IDS).toContain(id);
      expect(RECIPES[id as keyof typeof RECIPES].ui).not.toBe(true);
    }
  }
});

it('only makes air as the lead fan passes close and waits for another fly-by', () => {
  const events: string[] = [], a = new Festival(id => events.push(id)), w = new Wishes();
  const far = { x: -18, y: 227, z: 115 };
  a.draw(0, ground, past, w);
  a.draw(.02, ground, far, w);
  expect(events).toHaveLength(0);
  for (let i = 0; i < 180; i++) a.draw(1 / 60, ground, past, w);
  expect(events).toEqual(['lantern-fan']);
  a.draw(.03, ground, far, w);
  a.draw(.02, ground, past, w);
  expect(events).toEqual(['lantern-fan', 'lantern-fan']);
});
