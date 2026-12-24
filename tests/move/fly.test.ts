// He flies wherever he looks, over unseen edges and all over the cube, and nothing that happens up there kills him.
import { expect, it } from 'vitest';
import { M } from '../../src/metrics';
import type { Water } from '../../src/move/catches';
import { N } from '../../src/move/numbers';
import { box, floor, Hands, yard } from './hands';

const up = async (more: Parameters<typeof yard>[0] = []) => { const h = new Hands(await yard([floor(0, 200), ...more]), { x: 0, y: 0.05, z: 0 }); h.run(0.2); h.hero.fly(); return h; };
it('goes up from the ground, stays where he lets go of the stick, and goes where he looks', async () => {
  const h = await up(), { hero, look } = h; h.run(1.5); expect(hero.flies).toBe(true); expect(hero.pos.y).toBeGreaterThan(1.5);
  const y = hero.pos.y; h.run(3); expect(Math.abs(hero.pos.y - y)).toBeLessThan(0.3); expect(hero.speed).toBeLessThan(0.1);
  look.pitch = 0.8; h.pad.push(0, 1); h.run(4); expect(hero.pos.y).toBeGreaterThan(y + 30); expect(hero.pos.z).toBeLessThan(-30); expect(hero.stamina).toBe(M.staminaMax);
  look.pitch = 0; const high = hero.pos.y; h.run(1); const z = hero.pos.z, level = hero.pos.y; h.run(2); expect(hero.pos.y).toBeCloseTo(level, 0); expect(z - hero.pos.z).toBeGreaterThan(N.flySpeed * 1.8); expect(high).toBeGreaterThan(30); h.remove();
});
it('over a railing whose unseen edge holds him on foot', async () => {
  const edge = { ...box(6, 3, 0, 20, 3, 0.1), z: -6, edge: -1 as const }, h = await up([edge as never]), { hero } = h; h.run(0.6); h.pad.push(0, 1); h.run(3); expect(hero.pos.z).toBeLessThan(-12); h.remove();
});
it('coming down from high up sets him on his feet unhurt; so does flying hard at the floor, and a blow in the air', async () => {
  for (const how of ['lets go', 'dives', 'struck'] as const) {
    const h = await up(), { hero, look } = h; look.pitch = 1.3; h.pad.push(0, 1); h.run(5); expect(hero.pos.y).toBeGreaterThan(50); h.pad.push(0, 0); h.run(1);
    if (how === 'lets go') hero.fly(); if (how === 'dives') { look.pitch = -1.4; h.pad.push(0, 1); } if (how === 'struck') { hero.fold(); h.run(1); expect(hero.flies).toBe(true); hero.fly(); }
    expect(h.run(60, () => hero.grounded), how).toBe(true); h.run(0.5); expect(hero.dead, how).toBe(false); expect(hero.flies, how).toBe(false); expect(hero.st, how).toBe('move'); h.remove();
  }
});
it('not through a wall, and not out of the cube', async () => {
  const h = await up([box(0, 20, -20, 30, 20, 0.5)]), { hero } = h; h.pad.push(0, 1); h.run(4); expect(hero.pos.z).toBeGreaterThan(-19.6); h.pad.push(1, 0); h.run(25); expect(hero.pos.x).toBeLessThan(N.flySide + 3); h.look.pitch = 1.5; h.pad.push(0, 1); h.run(40); expect(hero.pos.y).toBeLessThan(N.flyTop + 3); h.remove();
});
it('on foot too the cube has sides: he slides along them, and is not set back', async () => {
  const h = new Hands(await yard([floor(0, 300)]), { x: 245, y: 0.05, z: 0 }), { hero } = h; h.stick(1, 0.5); let most = 0; h.run(6, () => { hero.within(N.worldSide); most = Math.max(most, hero.pos.x); return false; });
  expect(most).toBeLessThanOrEqual(N.worldSide); expect(hero.pos.x).toBeGreaterThan(N.worldSide - 0.5); expect(hero.pos.z).toBeGreaterThan(5); h.remove();
});
it('in the free city no unseen edge holds him, and off a high roof the umbrella opens by itself', async () => {
  const roof = box(0, 60, 0, 8, 1, 8), edge = { ...box(0, 64, -7.5, 8, 3, 0.1), edge: -1 as const }, place = await yard([floor(0, 200), roof, edge as never]), go = (roams: boolean): Hands => { const h = new Hands(place, { x: 0, y: 61.05, z: 0 }), { hero } = h; h.run(0.2); hero.roams = roams; h.stick(0, -1); h.run(4, () => hero.pos.y < 55); h.stick(0, 0); return h; };
  const held = go(false); expect(held.hero.pos.y).toBeGreaterThan(60); held.remove();
  const h = go(true), { hero } = h; expect(hero.pos.y).toBeLessThan(55); expect(h.run(30, () => hero.grounded)).toBe(true); h.run(1.5); expect(hero.dead).toBe(false); expect(hero.vital.hp).toBe(hero.vital.max); expect(hero.st).toBe('move'); h.remove();
});
// (east of Red Door nothing lies under him for 200 m and more: his umbrella opened, and carried him down out of the city to 660 m under it, 24 December 2026)
it('whoever falls out of the city\'s bottom flies there, under his umbrella as well, and can go up again', async () => {
  const h = new Hands(await yard([box(0, 60, 0, 8, 1, 8)]), { x: 0, y: 61.05, z: 0 }), { hero } = h; h.run(0.2); hero.roams = true; h.stick(0, -1); h.run(4, () => hero.pos.y < 55); h.stick(0, 0); let opened = false, low = 0;
  h.run(60, () => { opened ||= hero.st === 'glide' && !hero.flies; low = Math.min(low, hero.pos.y); return hero.flies; }); expect(opened).toBe(true); expect(hero.flies).toBe(true); h.run(5, () => { low = Math.min(low, hero.pos.y); return false; }); expect(low).toBeGreaterThan(N.flyFloor - 12); expect(hero.dead).toBe(false); expect(hero.pos.y).toBeGreaterThan(N.flyFloor - 1); h.remove();
});
// (deep water had him back in the next tick: whoever swam in the lake behind the dam could not leave it by air, 24 December 2026)
it('up out of deep water, also from under it, and only as long as he flies; level over it he does not flicker between the two', async () => {
  const lake = { x0: -150, x1: 150, z0: -150, z1: 150, top: 0, floor: -20 } as Water, place = await yard([box(0, -20, 0, 160, .5, 160)]);
  for (const deep of [1.35, 2.9]) {
    const h = new Hands(place, { x: 0, y: -deep, z: 0 }, { waters: [lake] }), { hero } = h; h.run(deep > 2 ? .05 : 1); expect(hero.st).toBe('swim');
    hero.fly(); h.run(1.5); expect(hero.flies, `${deep}`).toBe(true); expect(hero.st).toBe('glide'); expect(hero.pos.y).toBeGreaterThan(-.2);
    let swims = 0, was: string = hero.st; h.pad.push(0, 1); h.run(1.5, () => { if (hero.st !== was) { swims++; was = hero.st; } return false; }); expect(swims, 'level over it').toBe(0);
    h.look.pitch = -.9; expect(h.run(4, () => hero.st === 'swim'), 'down into it he swims').toBe(true); h.pad.push(0, 0); h.run(1); expect(hero.flies).toBe(false); expect(hero.st).toBe('swim'); h.remove();
  }
});
it('whoever lets go of flying while the water still has him swims on', async () => {
  const h = new Hands(await yard([box(0, -20, 0, 40, .5, 40)]), { x: 0, y: -1.35, z: 0 }, { waters: [{ x0: -30, x1: 30, z0: -30, z1: 30, top: 0, floor: -20 } as Water] }), { hero } = h; h.run(1);
  hero.fly(); h.run(.05); hero.fly(false); h.run(3); expect(hero.st).toBe('swim'); expect(hero.flies).toBe(false); expect(hero.dead).toBe(false); h.remove();
});
