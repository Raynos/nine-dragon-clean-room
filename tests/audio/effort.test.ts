import { describe, expect, it } from 'vitest';
import { BodySounds, type Moves } from '../../src/audio/body-sounds';
import type { PlayOpts, SfxId } from '../../src/audio/types';

const still = () => ({ x: 0, y: 0, z: 0 });
function rehearsal(hz: number, load = 0) {
  const h: { -readonly [K in keyof Moves]: Moves[K] } = { pos: still(), vel: still(), st: 'move', grounded: true, heavy: load };
  const feet = { L: { ...still(), planted: true }, R: { ...still(), planted: true } };
  let t = 0, gait = 0;
  const calls: { at: number; id: SfxId; o: PlayOpts }[] = [];
  const sounds = new BodySounds(h, { play(id, o = {}) { calls.push({ at: t, id, o }); }, loop() {} });
  function go(seconds: number, speed: number, scripted = false, x = 0) {
    h.vel.z = speed; h.vel.x = x;
    for (let i = 0; i < Math.round(seconds * hz); i++) {
      t += 1 / hz; h.pos.z += speed / hz; h.pos.x += x / hz;
      gait += Math.hypot(speed, x) / (3.6 * hz);
      feet.L.planted = gait % 1 < .4; feet.R.planted = gait % 1 > .5 && gait % 1 < .9;
      sounds.update(1 / hz, scripted ? null : feet);
    }
  }
  const when = (id: SfxId) => calls.filter(c => c.id === id);
  return { h, calls, go, when };
}

describe('cloth, exertion and recovery', () => {
  it.each([30, 60, 90])('breathes faster after sustained exertion and catches his breath after stopping at %i Hz', hz => {
    const s = rehearsal(hz);
    s.go(5, 1.5);
    expect(s.when('inhale')).toHaveLength(0);
    s.go(10, 6.3);
    const breaths = s.when('inhale');
    expect(breaths.length).toBeGreaterThanOrEqual(4);
    expect(breaths.length).toBeLessThanOrEqual(7);
    expect(breaths[0].at).toBeGreaterThan(6.5);
    expect(breaths[1].at - breaths[0].at).toBeGreaterThan(breaths.at(-1)!.at - breaths.at(-2)!.at);
    expect(breaths[0].o.volume).toBeLessThan(breaths.at(-1)!.o.volume!);
    expect(s.when('duel_breath')[0].at).toBeGreaterThan(breaths[0].at + .35);
    expect(s.when('duel_breath')[0].o.pos!.y).toBeGreaterThan(1.35);
    s.go(20, 0);
    const recovery = s.when('duel_breath').filter(c => c.at > 15);
    expect(recovery.length).toBeGreaterThanOrEqual(1);
    expect(recovery.at(-1)!.at).toBeLessThan(27);
    expect(recovery.at(-1)!.o.volume).toBeLessThan(s.when('duel_breath').find(c => c.at > 12)!.o.volume!);
  });

  it('follows the effort of a load, a climb and a sudden change of heading', () => {
    const loaded = rehearsal(60, .7), free = rehearsal(60);
    for (const s of [loaded, free]) { s.go(.3, 0); s.go(6, 4.6); }
    expect(loaded.when('inhale')[0].at).toBeLessThan(free.when('inhale')[0].at);
    const s = rehearsal(60);
    s.go(.3, 0); s.go(1, 6.3); s.go(.45, 0, false, -6.3); s.go(2, 0);
    expect(s.when('coat').some(c => c.at > 1.3 && c.at < 1.43)).toBe(true);
    expect(s.when('coat').every(c => c.at < 2.25 && c.o.pos!.y > .75)).toBe(true);
    s.h.st = 'climb'; s.h.grounded = false; s.h.vel.y = 2; s.go(6, 0);
    expect(s.when('inhale').length).toBeGreaterThanOrEqual(2);
  });

  it('does not carry exertion across a film, a death or a teleport and ignores a fast fall', () => {
    for (const cut of ['script', 'dead', 'teleport'] as const) {
      const s = rehearsal(60);
      s.go(9, 6.3); s.calls.length = 0;
      if (cut === 'dead') s.h.st = 'dead';
      if (cut === 'teleport') s.h.pos.z += 30;
      s.go(1, 0, cut === 'script'); s.h.st = 'move';
      s.go(4, 0);
      s.h.grounded = false; s.h.vel.y = -30; s.go(7, 9);
      expect(s.calls).toHaveLength(0);
    }
  });
});
