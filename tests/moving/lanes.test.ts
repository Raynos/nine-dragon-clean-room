import { expect, it } from 'vitest';
import { Lane, shuttle, type Leg, type V } from '../../src/moving/lanes';
import { gone, LINE, middleAt, Passing, takes, TRIP } from '../../src/moving/train-line';
import { line } from '../../src/rides/city-train';

const leg = (): Leg => ({ s: 0, way: 0, laden: false, turned: 0 });
it('takes its load there, comes back without it, and never jumps', () => {
  let was = shuttle(0, 20, 8, leg()).s; for (let t = 0; t < 120; t += .05) { const { s, way, laden } = shuttle(t, 20, 8, leg()); expect(Math.abs(s - was)).toBeLessThan(.01); was = s; if (way === 1) expect(laden).toBe(true); if (way === -1) expect(laden).toBe(false); }
});
it('goes along its line at an even pace, and round for good', () => { const l = new Lane([0, 0, 0, 100, 0, 0, 100, 0, 100, 0, 0, 100], true), a: V = [0, 0, 0], b: V = [0, 0, 0]; expect(l.long).toBeCloseTo(40); for (let s = 0; s < 90; s += .5) { l.at(s, a); l.at(s + .5, b); expect(Math.hypot(a[0] - b[0], a[2] - b[2])).toBeLessThan(.51); } });
it('the train leaves the platform, is wholly in the rock, and comes back to where it stood', () => {
  const long = 300; expect(gone(0, long)).toBe(0); expect(gone(takes(long), long)).toBeCloseTo(long); let was = middleAt(0); expect(was).toBe(LINE.stops[0]!.x);
  for (let t = 0; t <= TRIP; t += .1) { const x = middleAt(t); expect(Math.abs(x - was)).toBeLessThan(LINE.pace * .1 + 1e-6); was = x; } expect(was).toBeCloseTo(LINE.stops[0]!.x, 0); expect(LINE.rock.x + ((LINE.cars - 1) / 2) * LINE.pitch).toBeLessThan(LINE.track.from);
});
it('there is never a second train, nor one that is gone at once', () => {
  const p = new Passing(); for (let i = 0; i < 6000; i++) p.tick(.1, 50, true); expect([p.since, p.seen, line.out]).toEqual([null, false, false]);
  for (let i = 0; i < 300 && p.since === null; i++) p.tick(.1, 300, false); expect(p.since).not.toBeNull(); expect(line.out).toBe(true);
  // he comes back while it is out: it is seen until it is home, and only then the other one is drawn
  let secs = 0; while (p.since !== null) { p.tick(.1, 60, true); secs += .1; expect(p.seen).toBe(p.since !== null); } expect(secs).toBeLessThan(TRIP / 3); expect(line.out).toBe(false);
  // over Kitchen Line another one passes: this one waits in the rock
  for (let i = 0; i < 3000; i++) p.tick(.1, 300, false, true); expect(line.out).toBe(false); expect(p.x + ((LINE.cars - 1) / 2) * LINE.pitch).toBeLessThan(LINE.track.from); line.taken = true; p.tick(.1, 300, false); expect(p.seen).toBe(false); line.taken = false;
  // a mission may take the line next: it goes into the rock and stays; the mission finds the line empty, and afterwards the train comes home again
  line.wanted = true; for (let i = 0; i < 6000; i++) p.tick(.1, 300, false); expect([line.out, p.since === null]).toEqual([false, false]); const x = p.x; line.taken = true; p.tick(.1, 300, false); expect(x + ((LINE.cars - 1) / 2) * LINE.pitch).toBeLessThan(LINE.track.from); line.taken = line.wanted = false;
});
