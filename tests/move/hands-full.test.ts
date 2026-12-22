// Somebody with full arms (src/kit/) says no to what needs his hands. He still runs and jumps, and a long fall still leaves
// his legs nothing to push on.
import { expect, it } from 'vitest';
import type { Handful } from '../../src/actors/mover';
import { Climber } from '../../src/move/climber';
import { box, floor, Hands, yard } from './hands';

class Laden extends Climber {
  full = false;
  protected override may(what: Handful): boolean { void what; return !this.full; }
  protected override get climbPace() { return { up: 4, side: 2, cost: 0 }; }
}
/** the hands of tests/move/hands.ts on another climber */
async function laden(full: boolean, boxes = [floor(0)], more = {}, catches = {}) {
  const h = new Hands(await yard(boxes, more), { x: 0, y: 0, z: 0 }), hero = new Laden(h.place, { x: 0, y: 0, z: 0 }, Math.PI, catches);
  h.place.phys.removeCapsule(h.hero.cap); Object.assign(h, { hero }); hero.full = full; hero.onMove = (e) => h.seen.push(e); h.run(0.1);
  return { h, hero };
}

it('with full arms: no lip, wall, holds, dash, dive, hook or umbrella; empty, all of them', async () => {
  const hook = { id: 'a', x: 0, y: 6, z: 8, land: { x: 0, y: 5, z: 8 } };
  for (const full of [false, true]) {
    // a wall: up it, and the lip
    let { h, hero } = await laden(full, [floor(0), box(0, 2.5, -8, 20, 2.5, 4)]);
    h.stick(0, -1); h.pad.press('sprint'); h.run(2, () => hero.pos.z < -0.6); h.pad.press('jump'); h.run(1.5);
    expect(h.saw('wallrun') || h.saw('catch'), `wall, full ${full}`).toBe(!full);
    // holds, at another pace and for nothing
    ({ h, hero } = await laden(full, [floor(0), box(0, 20, -3, 5, 20, 2)], {}, { holds: [{ id: 'h', x: 0, z: -1, nx: 0, nz: 1, half: 2, y0: 0, y1: 40 }] }));
    h.stick(0, -1); h.run(2);
    expect(hero.st === 'climb', `holds, full ${full}`).toBe(!full);
    if (!full) { const y = hero.pos.y; h.run(1); expect(hero.pos.y - y).toBeCloseTo(4, 1); expect(hero.stamina).toBe(100); }
    // in the air
    ({ h, hero } = await laden(full, [floor(0), box(0, -20, 0, 1, 1, 1)], { anchors: [hook] }));
    h.look.yaw = Math.PI; h.look.pitch = 0.4; h.run(0.1); expect(!!hero.hook, `hook, full ${full}`).toBe(!full);
    h.stick(0, 1); h.pad.tap('jump'); h.run(0.2); h.pad.tap('dodge'); h.run(0.05); expect(h.saw('airdash'), `dash, full ${full}`).toBe(!full);
    h.run(1); h.pad.press('jump'); h.run(0.75); expect(hero.st === 'glide', `umbrella, full ${full}`).toBe(!full);
    // holding the button does not hold him still
    if (full) { h.pad.release('jump'); h.run(1); const z = hero.pos.z; h.pad.press('jump'); h.run(0.6); expect(hero.pos.z - z).toBeGreaterThan(2.5); }
  }
});
it('with full arms a jump far down a fall is still no jump', async () => {
  const { h, hero } = await laden(true, [floor(0), box(0, 10, 0, 1.5, 10, 1.5)]);
  hero.teleport({ x: 0, y: 20.03, z: 0 }); h.stick(0, 1); h.pad.press('sprint'); h.run(3, () => hero.drop > 8);
  const vy = hero.vel.y; h.pad.tap('jump'); h.run(0.1); expect(hero.vel.y).toBeLessThanOrEqual(vy);
});
it('a blow can take him off the wall he runs on, at the speed it says, and he does not take hold again at once', async () => {
  const h = new Hands(await yard([floor(0), box(0, 10, -8, 20, 10, 4)]), { x: -8, y: 0, z: -3.4 });
  h.hero.umbrella = false; expect(h.hero.leaveWall(0, 0, 5)).toBe(false);
  h.stick(1, -0.4); h.pad.press('sprint'); h.run(1); h.pad.press('jump'); expect(h.run(1, () => h.hero.st === 'wallrun')).toBe(true); h.run(0.2);
  expect(h.hero.leaveWall(0, 1, 6)).toBe(true); expect(h.hero.st).toBe('move'); expect(h.hero.vel).toMatchObject({ x: 0, y: 1, z: 6 });
  const { z } = h.hero.pos; h.stick(0, -1); h.run(0.2); expect(h.hero.st).toBe('move'); expect(h.hero.wall).toBe(null); expect(h.hero.pos.z).toBeGreaterThan(z + 0.2);
});
