import { expect, it } from 'vitest';
import { BodySounds, type Moves } from '../../src/audio/body-sounds';
import type { PlayOpts, SfxId } from '../../src/audio/types';
import { RECORDED } from '../../src/audio/recorded';
import { RECIPES } from '../../src/audio/sfx';
import { takes } from '../../src/sound/book';

function rig(hz: number, wet = false) {
  const h: { -readonly [K in keyof Moves]: Moves[K] } = {
    st: 'glide', pos: { x: -4, y: 255, z: 12 }, vel: { x: 0, y: 0, z: 0 }, grounded: false,
  };
  const events: { id: SfxId; o?: PlayOpts }[] = [];
  let level = 0, tone = 0, bias = 0;
  const body = new BodySounds(h, {
    play(id, o) { events.push({ id, o }); },
    loop(id, gain, pitch, pan) { if (id === 'glide') { level = gain; tone = pitch ?? 1; bias = pan ?? 0; } },
  }, (x, y, z) => wet && x === -4 && y > 257 && z === 12);
  const hold = (x: number, y: number, t: number, cut = false, yaw = 0) => {
    h.vel.x = x; h.vel.y = y;
    for (let i = 0; i < Math.round(hz * t); ++i) body.update(1 / hz, cut ? null : undefined, undefined, undefined, yaw);
    return { level, tone, bias };
  };
  return { body, h, hold, count: (id: SfxId) => events.filter(e => e.id === id) };
}

it('hears the silk at landing and the crook at the left hip only when it reaches the sash', () => {
  for (const cancel of [false, true]) {
    const r = rig(30);
    r.hold(1,-2.6,.8);
    r.h.grounded = true;
    r.h.st = 'move';
    for (let j = 1; j <= 38; j++) {
      const at = { x: -4+j*.01, y: 257-j*.03, z: 12 };
      const fold = cancel && j >= 15 ? undefined : { at, left: .984-j/30 };
      r.body.update(1/30, undefined, undefined, undefined, 0, undefined, fold);
    }
    expect(r.count('umbrella_close')).toHaveLength(0);
    expect(r.count('umbrella-fold').map(e => e.o?.pos?.x)).toEqual([-3.99]);
    const hooks = r.count('umbrella-belt');
    expect(hooks).toHaveLength(cancel ? 0 : 1);
    if (!cancel) expect(hooks[0]!.o?.pos?.x).toBeCloseTo(-3.74, 1);
  }
});

it('keeps the quick in-flight release and loads distinct landing takes with fallback voices', () => {
  const r = rig(30);
  r.hold(1,-2.6,.8);
  r.h.st = 'dive';
  r.hold(1,-12,.7);
  expect(r.count('umbrella_close')).toHaveLength(1);
  for (const id of ['umbrella-fold','umbrella-belt'] as const) {
    expect(r.count(id)).toHaveLength(0);
    expect(new Set(takes('effects', RECORDED[id]?.[0] ?? '')).size).toBe(3);
    expect(RECIPES[id].ref).toBeGreaterThan(3);
  }
});

it('the windward panel follows the motion across the listener and settles without a speed change', () => {
  const r = rig(60);
  const right = r.hold(9.6, -2.6, 1.7);
  const front = r.hold(9.6, -2.6, .3, false, Math.PI / 2);
  const left = r.hold(9.6, -2.6, .3, false, Math.PI);
  expect(right.bias).toBeGreaterThan(.5);
  expect(front.bias).toBeCloseTo(0, 2);
  expect(left.bias).toBeCloseTo(-right.bias, 2);
  expect(left.tone).toBeCloseTo(right.tone, 2);
  expect(left.level).toBeCloseTo(right.level, 2);
  expect(r.hold(-13, -16, .2).bias).toBeGreaterThanOrEqual(-1);
  expect(r.hold(-13, -16, .2, true).bias).toBe(0);
});

it('lets the shaft clear the brim before the main fabric snap, then plays each actual strike just once', () => {
  const r = rig(60, true), hit = r.body.catchRain();
  r.hold(3, 4, 1.5);
  const opens = r.count('umbrella_open');
  expect(opens).toHaveLength(1);
  // Loudest parts of the two recorded takes are at +100 and +120ms.
  expect(opens[0].o?.delay).toBeCloseTo(.13, 2);
  expect(r.count('umbrella-rain')).toHaveLength(0);
  const position = { x: -4.25, y: 257.38, z: 11.91 };
  hit(position, .33);
  position.x = -3.34;
  hit(position, .88);
  r.hold(4, -2, 1.5);
  const taps = r.count('umbrella-rain');
  expect(taps).toHaveLength(2);
  expect(taps[0].o?.pos?.x).toBe(-4.25);
  expect(taps[1].o?.pos?.x).toBe(-3.34);
  expect(taps[1].o!.pitch!).toBeLessThan(taps[0].o!.pitch!);
  r.h.st = 'move';
  r.hold(3, 0, .2);
  hit(position, .5);
  expect(r.count('umbrella-rain')).toHaveLength(2);
});

it('the rush falls away at the crest, returns with airspeed and stops on landing', () => {
  for (const hz of [24, 60, 120]) {
    const r = rig(hz);
    const slow = r.hold(0, 0, 1), falling = r.hold(0, -2.6, 1), crossing = r.hold(10, -2.6, 1);
    expect(falling.level).toBeGreaterThan(slow.level * 1.6);
    expect(crossing.level).toBeGreaterThan(falling.level + .14);
    expect(crossing.tone).toBeGreaterThan(falling.tone + .17);
    expect(crossing.level).toBeLessThan(.59);
    r.h.st = 'move'; r.h.grounded = true;
    expect(r.hold(0, 0, .06).level).toBe(0);
  }
});

it('the stretched cloth reports a change of tack once, overhead, never for a cut or a steady course', () => {
  for (const hz of [24, 60, 120]) {
    const r = rig(hz);
    r.hold(6, 3.5, 2);
    expect(r.count('umbrella-strain')).toHaveLength(0);
    r.hold(-4, 3.5, 3);
    const cue = r.count('umbrella-strain');
    expect(cue).toHaveLength(1);
    expect(cue[0].o?.pos?.y).toBeGreaterThan(257);
    r.hold(7, 0, .1, true);
    r.hold(7, 0, 2);
    expect(r.count('umbrella-strain')).toHaveLength(1);
    expect(r.count('umbrella-rain')).toHaveLength(0);
  }
});

it('samples rain at canopy height and stops under cover', () => {
  const r = rig(60, true);
  r.hold(3, 3, 3);
  const n = r.count('umbrella-rain').length;
  expect(n).toBeGreaterThan(3);
  expect(n).toBeLessThan(19);
  r.h.pos.x += 1; r.hold(3, 3, 3);
  expect(r.count('umbrella-rain')).toHaveLength(n);
});

it('has several billows with an offline fallback, and short separate rain impacts', () => {
  expect(takes('effects', RECORDED['umbrella-strain']?.[0] ?? '')).toHaveLength(3);
  expect(RECIPES['umbrella-strain'].ref).toBeGreaterThan(3);
  expect(RECIPES['umbrella-rain'].ref).toBeGreaterThan(3);
});
