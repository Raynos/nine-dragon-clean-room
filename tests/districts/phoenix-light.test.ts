// The phoenix's light in the sign menders' yard: dark in one feather until he brings the tube, then a flight clear of the towers and of whoever walks below, and home into its glass.
import { Vector3 } from 'three';
import { expect, it } from 'vitest';
import { AGAIN, FILLS, FLIES, HOME, OFF, PhoenixLight, pose } from '../../src/districts/sign-yard/phoenix-light';
import { phoenix } from '../../src/districts/sign-yard/phoenix';
import { PHOENIX, Y } from '../../src/districts/sign-yard/where';

const near = { x: 180, y: Y, z: 204 }, run = (l: PhoenixLight, secs: number, him = near): void => { for (let t = 0; t < secs; t += 1 / 30) l.tick(1 / 30, him); };
it('has one dark feather', () => { expect(phoenix().filter((t) => t.dark).length).toBe(1); });
it('hangs still in its glass until he has given the tube, and goes once for it', () => {
  const l = new PhoenixLight(); run(l, AGAIN + 20); expect(l.since).toBeNull(); l.tells(1, false); run(l, 5); expect(l.since).toBeNull(); l.tells(2, true); run(l, OFF + 3); expect(l.since).toBeGreaterThan(OFF); run(l, HOME); expect(l.since).toBeNull(); l.end();
});
it('goes again only while he is about', () => { const l = new PhoenixLight(); l.tells(2, false); run(l, AGAIN + 9, { x: 60, y: Y, z: 60 }); expect(l.since).toBeNull(); run(l, 1); expect(l.since).toBeGreaterThan(FILLS - .1); l.end(); });
it('begins and ends in its glass, upright', () => {
  for (const t of [0, OFF, HOME - .05, HOME]) { const { at, flies, beat } = pose(t); expect(Math.hypot(at.x - PHOENIX.x, at.z - PHOENIX.z)).toBeLessThan(.4); expect(flies).toBeLessThan(.01); if (t !== OFF) expect(beat).toBeLessThan(.02); }
});
it('never jumps, keeps over the lane, and clear of the walls either side of it', () => {
  let was = pose(OFF); for (let t = OFF; t < OFF + FLIES; t += 1 / 30) {
    const now = pose(t); expect(now.at.distanceTo(was.at)).toBeLessThan(.5); expect(now.turn.angleTo(was.turn), `${t.toFixed(1)} s in`).toBeLessThan(.12); was = now;
    // (wing to wing it is nine metres; the lane is free from 178 to 188.5, the yard from 167.5, and over the bay all is free)
    if (now.flies > .98) { expect(now.at.y).toBeGreaterThan(Y + 6.8); const wing = 4.4 * Math.abs(new Vector3(1, 0, 0).applyQuaternion(now.turn).x); if (now.at.z > 214 && now.at.z < 247) { expect(now.at.x - wing, `at ${now.at.z.toFixed(1)}, ${t.toFixed(1)} s in`).toBeGreaterThan(177.6); expect(now.at.x + wing).toBeLessThan(188.6); } else if (now.at.z <= 214) expect(now.at.x - wing).toBeGreaterThan(167.5); }
  }
});
