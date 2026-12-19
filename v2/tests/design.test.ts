// The sizes the generator builds required jumps to (metrics.ts design*): how late or early a player may press
// and still land, measured with the real hero. The limits in course.test.ts need one perfect tick.
import { describe, expect, it } from 'vitest';
import type { Place } from '../src/core/place';
import { M } from '../src/metrics';
import { Bot, box, rig } from './bot';
import { jumpRun } from './runs';

const TOP = 64;
/** two decks `w` apart at one height */
const gap = (w: number) => rig([box(0, TOP - 4, 15, 3, 4, 15), box(0, TOP - 4, -w - 10, 3, 4, 10)]);
const over = (w: number) => ({ start: { x: 0, y: TOP, z: 24 }, edge: 0, goal: { y: TOP - 0.1, z: -w } });
const ledge = (h: number) => rig([box(0, 50 + h / 2, -10, 3, h / 2, 10)]);
const onto = (h: number) => ({ start: { x: 0, y: 50, z: 12 }, edge: 0, goal: { y: 50 + h - 0.05, z: 0.5 } });

/** seconds of press times that land it, from `from` s before the edge (negative: past it) */
function forgiving(place: Place, l: ReturnType<typeof over>, sprint: boolean, second: number | null, from: number, to: number): number {
  let n = 0;
  for (let t = from; t <= to; t += M.tick) if (jumpRun(place, l, sprint, t * (sprint ? M.sprintSpeed : M.runSpeed), second)) n++;
  return n * M.tick;
}

describe('a required jump forgives a late or early press', () => {
  it('gap, running', async () => expect(forgiving(await gap(M.designGapRun), over(M.designGapRun), false, null, -0.2, 0.3)).toBeGreaterThan(0.25));
  it('gap, sprinting', async () => expect(forgiving(await gap(M.designGapSprint), over(M.designGapSprint), true, null, -0.2, 0.3)).toBeGreaterThan(0.3));
  it('gap, sprint and two jumps, whenever the second comes', async () => {
    const p = await gap(M.designGapDouble);
    for (const s of [0.4, 0.55, 0.7]) expect(forgiving(p, over(M.designGapDouble), true, s, -0.2, 0.5), `second at ${s}`).toBeGreaterThan(0.28);
  });
  it('ledge, one jump', async () => expect(forgiving(await ledge(M.designLedgeJump), onto(M.designLedgeJump), false, null, 0, 0.9)).toBeGreaterThan(0.45));
  it('ledge, two jumps, whenever the second comes', async () => {
    const p = await ledge(M.designLedgeDoubleJump);
    for (const s of [0.2, 0.4, 0.6]) expect(forgiving(p, onto(M.designLedgeDoubleJump), false, s, 0, 1.2), `second at ${s}`).toBeGreaterThan(0.6);
  });
});

describe('what the generator counts on', () => {
  it('no jump crosses the narrowest Well, air dodge and all', async () => {
    const p = await gap(M.wellMin), l = over(M.wellMin);
    for (const at of [-0.12, -0.1, -0.05]) for (const s of [0.55, 0.65, 0.75]) for (const d of [null, 0.8, 1, 1.2]) {
      const b = new Bot(p, l.start);
      b.stick(0, -1); b.pad.tap('dodge'); b.run(M.dodgeTime + 0.1);
      b.run(4, () => b.hero.pos.z <= at * M.sprintSpeed);
      b.pad.press('jump'); b.run(0.27); b.pad.release('jump'); b.run(s - 0.27); b.pad.tap('jump');
      if (d !== null) { b.run(d - s); b.pad.tap('dodge'); }
      expect(b.run(2, () => b.hero.grounded && b.hero.pos.y > TOP - 0.1), `${at} ${s} ${d}`).toBe(false);
      b.remove();
    }
  });
  it('the hero walks under the least headroom, and not under 2 cm less', async () => {
    for (const [h, ok] of [[M.headroomMin, true], [M.headroomMin - 0.02, false]] as const) {
      const b = new Bot(await rig([box(0, 50 + h + 1, -5, 4, 1, 5)]), { x: 0, y: 50, z: 3 });
      b.stick(0, -1);
      expect(b.run(4, () => b.hero.pos.z < -10.5), `${h} m`).toBe(ok);
    }
  });
});
