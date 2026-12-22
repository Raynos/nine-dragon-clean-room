// Standing at the top of marked holds he can climb down on to them: no leap, no wait in the air (Climber.climbDown).
import { expect, it } from 'vitest';
import type { HoldFace } from '../../src/move/catches';
import { N } from '../../src/move/numbers';
import { box, floor, Hands, yard } from './hands';

const face: HoldFace = { id: 'h', x: 0, z: 2, nx: 0, nz: 1, half: 0.4, y0: 0, y1: 20 };
const make = async (more: ReturnType<typeof box>[] = []) => yard([floor(0), box(0, 10, -4, 5, 10, 6), ...more]);

it('from up to 1.5 m behind the edge he is on the holds within the time, unhurt, and climbs on down to the ground', async () => {
  const p = await make();
  for (const back of [0.35, 0.9, 1.4]) for (const x of [0, 0.7]) {
    const h = new Hands(p, { x, y: 20.02, z: 2 - back }, { holds: [face] }, 0); h.run(0.2);
    expect(h.hero.climbDown(face), `${back} m`).toBe(true);
    let last = { ...h.hero.pos }, step = 0, t = 0;
    while (h.hero.st !== 'climb' && t < 60) { h.tick(); t++; step = Math.max(step, Math.hypot(h.hero.pos.x - last.x, h.hero.pos.y - last.y, h.hero.pos.z - last.z)); last = { ...h.hero.pos }; }
    expect(h.hero.st).toBe('climb'); expect(t / 60).toBeLessThan(N.downTime + back / N.downWalk + 0.1); expect(step, 'no jump in his path').toBeLessThan(0.2);
    expect(p.phys.holds(0.02, { x: h.hero.pos.x, y: h.hero.pos.y + 1, z: h.hero.pos.z })).toBeFalsy();
    h.stick(0, 1); h.look.yaw = 0; h.pad.move.x = 0; h.pad.move.y = -1;
    for (let i = 0; i < 60 * 14 && !h.hero.grounded; i++) { h.pad.move.y = -1; h.tick(); }
    expect(h.hero.pos.y).toBeLessThan(0.2); expect(h.hero.vital.hp).toBe(h.hero.vital.max); h.remove();
  }
});
it('and says no, and stays where he is: too far off, in the air, or with no room below the edge', async () => {
  const p = await make(), far = new Hands(p, { x: 0, y: 20.02, z: -0.5 }, { holds: [face] }, 0); far.run(0.2);
  expect(far.hero.climbDown(face)).toBe(false); expect(far.hero.st).toBe('move'); far.remove();
  const air = new Hands(p, { x: 0, y: 23, z: 1.5 }, { holds: [face] }, 0); air.run(0.1); expect(air.hero.climbDown(face)).toBe(false); air.remove();
  const q = await make([box(0, 19, 2.6, 2, 2, 1)]), shut = new Hands(q, { x: 0, y: 20.02, z: 1.5 }, { holds: [face] }, 0); shut.run(0.2);
  expect(shut.hero.climbDown(face)).toBe(false); shut.remove();
});

it('a lip too low to hang from, with no room on it, he leaves alone; with room he goes over it. His feet never go through the floor', async () => {
  for (const [high, wall] of [[0.7, true], [1.2, true], [1.6, true], [1.2, false], [1.6, false]] as const) {
    const place = await yard([floor(0), box(0, high / 2, 1.5, 3, high / 2, wall ? 0.2 : 2), ...(wall ? [box(0, 2, 2.2, 3, 2, 0.5)] : [])]), h = new Hands(place, { x: 0, y: 0.03, z: wall ? 0.3 : -1.5 });
    let low = 9, top = 0; h.stick(0, 1); h.pad.tap('jump'); h.run(2, () => { low = Math.min(low, h.hero.pos.y); if (h.hero.grounded) top = Math.max(top, h.hero.pos.y); return false; });
    expect(low, `${high} m high${wall ? ', a wall behind' : ''}`).toBeGreaterThan(-0.05); if (!wall) expect(top).toBeGreaterThan(high - 0.05); h.remove();
  }
});
