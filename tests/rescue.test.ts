// The rescue as the game runs it: the real hero, ticked as main.ts ticks them, put in every bad place.
import { beforeAll, describe, expect, it } from 'vitest';
import type { Vec } from '../src/core/hook';
import { Physics, type BoxCol } from '../src/core/physics';
import { Place } from '../src/core/place';
import { Rescue } from '../src/core/rescue';
import { isOpenGround, KILL_Y } from '../src/core/safe-ground';
import { buildCourse, type Course } from '../src/course/course';
import { buildYard } from '../src/course/yard';
import { M } from '../src/metrics';
import { Bot, box, rig } from './bot';
import { hookUp, jumpAt, rideUpdraft } from './runs';

const SPAWN = { x: 10, y: 50, z: 10 };
/** a bot whose every tick runs the rescue where the game does */
class Saved extends Bot {
  readonly rescue = new Rescue(this.hero, () => SPAWN);
  cures: string[] = [];
  override tick() {
    this.hero.tick(this.pad, this.look);
    const k = this.rescue?.tick();
    if (k) this.cures.push(k);
    this.place.phys.step();
    this.pad.now += M.tick;
  }
}
const on = async (boxes: BoxCol[] = [], at: Vec = { x: 0, y: 50, z: 0 }) => new Saved(await rig(boxes), at);
const open = (b: Bot) => isOpenGround(b.place.phys, b.hero.pos.x, b.hero.pos.y, b.hero.pos.z);
const near = (a: Vec, b: Vec) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);

describe('in the game loop', () => {
  it('buried in a solid: out onto open ground near by, within a second', async () => {
    const b = await on([box(0, 52, -5, 2, 2, 2)]);
    b.hero.teleport({ x: 0, y: 50.5, z: -5 });
    expect(b.run(1, () => b.cures.length > 0)).toBe(true);
    expect(b.cures[0]).toBe('buried');
    b.run(0.3);
    expect(open(b)).toBe(true);
    expect(near(b.hero.pos, { x: 0, y: 50, z: -5 })).toBeLessThan(4);
  });
  it('fallen out of the world: back to the last ground walked, not to the start', async () => {
    const b = await on([], { x: 0, y: 50, z: 25 });
    b.stick(0, 1); // off the edge at z 30
    expect(b.run(8, () => b.cures.length > 0)).toBe(true);
    expect(b.cures[0]).toBe('fallen');
    expect(b.rescue.last!.via).toBe('safe');
    expect(b.hero.pos.z).toBeGreaterThan(25); expect(b.hero.pos.z).toBeLessThan(30);
    expect(open(b)).toBe(true);
  });
  it('with no safe ground known: the respawn', async () => {
    const b = await on();
    b.hero.teleport({ x: 100, y: KILL_Y + 2, z: 0 }); b.rescue.placed();
    expect(b.run(2, () => b.cures.length > 0)).toBe(true);
    expect(near(b.hero.pos, SPAWN)).toBeLessThan(0.1);
  });
  it('a bad number, in the place or the speed: the respawn on the same tick, and Rapier lives', async () => {
    for (const spoil of [(b: Bot) => { b.hero.pos.x = NaN; }, (b: Bot) => { b.hero.vel.x = NaN; }]) {
      const b = await on();
      b.run(0.5); spoil(b); b.tick();
      expect(b.cures).toEqual(['nan']);
      b.stick(1, 0); b.run(1);
      expect(near(b.hero.pos, SPAWN)).toBeGreaterThan(3); expect(near(b.hero.pos, SPAWN)).toBeLessThan(8);
    }
  });
  it('a cage of posts: freed once the player has tried two ways, and they walk off', async () => {
    const posts = Array.from({ length: 8 }, (_, i) => box(Math.sin(i * Math.PI / 4) * 0.6, 52, Math.cos(i * Math.PI / 4) * 0.6, 0.08, 2, 0.08));
    const b = await on(posts);
    b.stick(1, 0); b.run(1); b.stick(-1, 0);
    expect(b.run(4, () => b.cures.length > 0)).toBe(true);
    expect(b.cures[0]).toBe('trapped');
    expect(Math.hypot(b.hero.pos.x, b.hero.pos.z)).toBeGreaterThan(0.6 + M.bodyRadius);
  });
  it('ten seconds into a wall, then into a corner: never called stuck', async () => {
    const b = await on([box(0, 52, -5, 5, 2, 1), box(5, 52, 0, 1, 2, 5)]);
    b.stick(0, -1); b.run(5); b.stick(1, -1); b.run(5);
    expect(b.cures).toEqual([]);
  });
});

describe('it never takes a move for a fault', () => {
  let place: Place, course: Course;
  beforeAll(async () => { course = buildCourse(); place = new Place(await Physics.create(), course); });
  it('every run on the course, with the rescue on', () => {
    const S = course.stations, cures: string[] = [];
    // (the runs make their own bots: watch them all from the outside)
    const tick = Bot.prototype.tick, with_ = new WeakMap<Bot, Rescue>();
    Bot.prototype.tick = function (this: Bot) {
      if (!with_.has(this)) with_.set(this, new Rescue(this.hero, () => course.spawn));
      tick.call(this);
      const k = with_.get(this)!.tick();
      if (k) cures.push(`${k} at ${this.hero.pos.x.toFixed(0)}`);
    };
    try {
      expect(jumpAt(place, S.gapDouble.inside, { sprint: true, double: true })).toBe(true);
      expect(jumpAt(place, S.gapDouble.outside, { sprint: true, double: true })).toBe(false); // hundreds of falls between decks
      expect(hookUp(place, S.climb.inside, 2)).toBe(true);
      expect(rideUpdraft(place, S.updraft.inside).ok).toBe(true);
    } finally { Bot.prototype.tick = tick; }
    expect(cures).toEqual([]);
  });
  it('both scenes start on open ground', async () => {
    const yard = buildYard(), y = new Place(await Physics.create(), yard);
    for (const [p, at] of [[place, course.spawn], [y, yard.spawn]] as const) expect(isOpenGround(p.phys, at.x, at.y, at.z)).toBe(true);
  });
});
