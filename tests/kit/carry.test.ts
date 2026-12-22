// Carrying people (K7): what the weight does to him, what full arms leave him, and that it can go wrong.
import { describe, expect, it } from 'vitest';
import type { Vec } from '../../src/core/hook';
import { Carrier, YUN, type CarryEvent, type Person } from '../../src/kit/carry';
import { KitPad } from '../../src/kit/pad';
import { play } from '../../src/kit/room';
import { rooms } from '../../src/kit/rooms/carry-yard';
import { M } from '../../src/metrics';
import type { CatchGeo } from '../../src/move/catches';
import { box, floor, yard } from '../move/hands';

const granny: Person = { id: 'granny', kilos: 48, how: 'back' }, boy: Person = { id: 'boy', kilos: 27, how: 'arm' }, girl: Person = { id: 'girl', kilos: 18, how: 'arm' }, lady: Person = { id: 'lady', kilos: 61, how: 'front' };

async function man(people: Person[], boxes = [floor(0, 200)], at: Vec = { x: 0, y: 0, z: 0 }, catches: CatchGeo = {}) {
  const place = await yard(boxes), hero = new Carrier(place, at, Math.PI, catches), pad = new KitPad(), look = { yaw: 0, pitch: 0 }, seen: CarryEvent[] = [];
  hero.onCarry = (e) => seen.push(e);
  for (const p of people) hero.take(p, true);
  const run = (secs: number, stop?: () => boolean): number => { for (let i = 0; i < secs * 60; i++) { pad.now += M.tick; hero.tick(pad, look); place.phys.step(); if (stop?.()) return i / 60; } return secs; };
  run(0.2);
  return { hero, pad, look, seen, run };
}
/** how high a jump goes, how long he takes to 4 m/s, and how fast he runs */
async function legs(people: Person[]) {
  const a = await man(people); a.pad.press('jump'); let top = 0; a.run(1.2, () => { top = Math.max(top, a.hero.pos.y); return false; });
  const b = await man(people); b.pad.world(0, -1, b.look); const start = b.run(2, () => Math.hypot(b.hero.vel.x, b.hero.vel.z) > 3.8); b.run(1); const speed = Math.hypot(b.hero.vel.x, b.hero.vel.z);
  b.pad.world(0, 0, b.look); const z = b.hero.pos.z; b.run(1.5);
  return { top, start, speed, stop: Math.abs(b.hero.pos.z - z) };
}

describe('the weight', () => {
  it('is in his step, his jump, his start and his stop, and more of it is more', async () => {
    const none = await legs([]), child = await legs([girl]), old = await legs([granny]), across = await legs([lady]);
    console.log('jump m, to 3.8 m/s s, run m/s, stops in m:', JSON.stringify({ none, child, old, across }));
    for (const [a, b] of [[none, child], [child, old], [old, across]]) { expect(b.top).toBeLessThan(a.top); expect(b.speed).toBeLessThan(a.speed); expect(b.start).toBeGreaterThanOrEqual(a.start); expect(b.stop).toBeGreaterThan(a.stop * 0.98); }
    expect(across.top).toBeGreaterThan(1.1); // he can always get up a step of a metre
  });
  it('runs him out of breath: he walks, and gets it back', async () => {
    const { hero, pad, look, seen, run } = await man([granny]);
    pad.press('dodge'); pad.world(0, -1, look);
    const t = run(40, () => hero.winded);
    expect(t).toBeGreaterThan(8); expect(t).toBeLessThan(30);
    run(1); expect(Math.hypot(hero.vel.x, hero.vel.z)).toBeLessThan(M.walkSpeed);
    pad.world(0, 0, look); run(4); expect(seen.map((e) => e.type)).toContain('breathBack'); expect(hero.winded).toBe(false);
  });
  it('puts him on a knee when he comes down from high, and leaves whoever he carries alone', async () => {
    const { hero, pad, look, seen, run } = await man([granny], [floor(0, 60), box(0, 2, 0, 2, 2, 2)], { x: 0, y: 4, z: 0 });
    pad.world(0, -1, look); run(2, () => seen.some((e) => e.type === 'knee'));
    expect(seen.some((e) => e.type === 'knee')).toBe(true); expect(hero.people).toEqual([granny]);
    run(0.1); expect(Math.hypot(hero.vel.x, hero.vel.z)).toBeLessThan(2);
  });
});

it('full arms leave him run, jump and slide; one arm his sword; a back his hands', async () => {
  const b = await man([boy, girl]); expect(b.hero.how).toBe('arms'); expect(b.hero.swordFree).toBe(false);
  b.pad.tap('grapple'); b.run(0.05); expect(b.seen).toContainEqual({ type: 'cannot', what: 'grapple' });
  expect((await man([boy])).hero.swordFree).toBe(true); expect((await man([granny])).hero.swordFree).toBe(false);
  // nobody goes on top of somebody else
  expect(b.hero.room(granny)).toBe(false); expect((await man([granny])).hero.room(boy)).toBe(false);
});

it('Yun climbs with a grown man on her back, faster than he does alone, and leaps what she can', async () => {
  const wall = [floor(0, 40), box(0, 30, -3, 8, 30, 2)], holds: CatchGeo['holds'] = [{ id: 'a', x: 0, z: -1, nx: 0, nz: 1, half: 2, y0: 0, y1: 8 }, { id: 'b', x: 0, z: -1, nx: 0, nz: 1, half: 2, y0: 10.5, y1: 20 }, { id: 'c', x: 0, z: -1, nx: 0, nz: 1, half: 2, y0: 26, y1: 40 }];
  const height = async (yun: boolean, secs: number) => { const m = await man([], wall, { x: 0, y: 0, z: 0 }, { holds }); if (yun) { m.hero.trade = YUN; m.hero.take({ id: 'tao', kilos: 73, how: 'back' }, true); } m.pad.world(0, -1, m.look); m.run(secs); return { y: m.hero.pos.y, breath: m.hero.stamina, leapt: m.seen.filter((e) => e.type === 'leapt').length }; };
  const tao = await height(false, 1.4), yun = await height(true, 1.4), long = await height(true, 12);
  expect(yun.y).toBeGreaterThan(tao.y * 1.6); expect(yun.breath).toBe(100);
  expect(long.leapt).toBe(1); // the 2.5 m gap is hers, the 6 m one is not
  expect(long.y).toBeGreaterThan(17); expect(long.y).toBeLessThan(20);
});

describe('the yard', () => {
  it('a bot takes all five home', async () => {
    const r = await play(rooms[0], { secs: 90 }); expect(r.game.ended).toBe('done'); console.log(`all five home in ${r.t.toFixed(1)} s`);
  });
});
