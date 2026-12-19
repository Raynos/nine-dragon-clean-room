// The shot solver: whatever it is asked to frame is in frame, on every screen, as near as it can be.
import { describe, expect, it } from 'vitest';
import { Rng } from '../../src/core/rng';
import { between, edges, frameShot, inFrame, SUBS_TOP, type Framing, type Pose, type Subject } from '../../src/scene/shot';

const shot = (s: Partial<Framing>): Framing => ({ az: 0, el: 0, fov: 30, fill: 0.6, push: 1, lead: [0, 0], ...s });
const SCREENS = [402 / 874, 874 / 402, 16 / 9, 4 / 3, 0.75];

describe('fitting a shot', () => {
  it('holds every subject in frame, whoever they are and wherever the lens stands', () => {
    const r = new Rng('shots');
    for (let n = 0; n < 600; n++) {
      const aspect = SCREENS[n % SCREENS.length], list: Subject[] = Array.from({ length: 1 + (n % 4) }, () => ({ at: { x: r.next() * 4 - 2, y: r.next() * 2, z: r.next() * 4 - 2 }, r: 0.05 + r.next() * 0.2, face: r.next() < 0.5 }));
      const p = frameShot(list, shot({ az: r.next() * 6.28, el: r.next() * 0.8 - 0.4, fov: 18 + r.next() * 40, fill: 0.4 + r.next() * 0.35, lead: [r.next() * 0.6 - 0.3, r.next() * 0.3 - 0.15] }), aspect).pose;
      for (const s of list) expect(inFrame(p, s, aspect), `shot ${n}`).toBe(true);
    }
  });

  it('comes as near as that allows', () => {
    const s: Subject = { at: { x: 0, y: 1.5, z: 0 }, r: 0.2, face: true };
    for (const aspect of SCREENS) {
      const e = edges(frameShot([s], shot({ fill: 0.5 }), aspect).pose, s, aspect);
      // it fills the half it was given, the narrower way
      expect(Math.max((e.right - e.left) / 2, (e.high - e.low) / 2)).toBeCloseTo(0.5, 1);
    }
  });

  it('keeps faces over the subtitles', () => {
    for (const aspect of SCREENS) for (const lead of [0, -0.3, 0.2]) {
      const face: Subject = { at: { x: 0, y: 1.6, z: 0 }, r: 0.1, face: true };
      const p = frameShot([face], shot({ az: 0.4, el: 0.05, fov: 25, fill: 0.35, lead: [0, lead] }), aspect).pose;
      expect(edges(p, face, aspect).low).toBeGreaterThanOrEqual((aspect < 1 ? SUBS_TOP.tall : SUBS_TOP.wide) - 1e-6);
    }
  });
});

it('a blend between two lenses has no jump in it', () => {
  const a: Pose = { eye: { x: 0, y: 2, z: 5 }, yaw: 0.2, pitch: -0.1, roll: 0, fov: 52 }, b: Pose = { eye: { x: 3, y: 1.6, z: 1 }, yaw: 6.0, pitch: 0.05, roll: 0, fov: 24 };
  let was = between(a, b, 0);
  for (let k = 0.01; k <= 1.0001; k += 0.01) {
    const p = between(a, b, Math.min(1, k)), turn = Math.abs(Math.atan2(Math.sin(p.yaw - was.yaw), Math.cos(p.yaw - was.yaw)));
    expect(turn).toBeLessThan(0.05);
    expect(Math.hypot(p.eye.x - was.eye.x, p.eye.z - was.eye.z)).toBeLessThan(0.1);
    was = p;
  }
});
