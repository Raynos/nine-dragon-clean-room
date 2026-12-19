// The scene player with the real hero, camera and rides on the test course: every rule at the top of scene/player.ts.
import { beforeEach, describe, expect, it } from 'vitest';
import { SpringCamera } from '../../src/actors/camera';
import { Mover } from '../../src/actors/mover';
import type { TakeKey, Shelf } from '../../src/audio/voices/shelf';
import { lengthOf, wordsOf } from '../../src/audio/voices/files';
import { G_WORLD, Physics } from '../../src/core/physics';
import { Place } from '../../src/core/place';
import { bodyBlocked } from '../../src/core/safe-ground';
import { Rides } from '../../src/core/rides';
import { buildCourse } from '../../src/course/course';
import { M } from '../../src/metrics';
import type { SceneData } from '../../src/scene/data';
import { DEMO, WALK } from '../../src/scene/demo';
import { ScenePlayer, SKIP_HOLD, type Now } from '../../src/scene/player';
import { faults } from '../../src/scene/safe';
import { Score, type Live } from '../../src/scene/score';
import { Pad } from '../bot';

const geo = buildCourse(), WIDE = 874 / 402, TALL = 402 / 874;
class Rig {
  readonly told: string[] = [];
  readonly nums: Record<string, number> = { sun: 1 };
  readonly music: string[] = ['explore'];
  readonly pad = new Pad();
  readonly place: Place; readonly hero: Mover; readonly cam: SpringCamera; readonly rides: Rides; readonly scenes: ScenePlayer;
  constructor(readonly phys: Physics, readonly aspect = WIDE, shelf: Shelf | null = null, at = geo.spawn) {
    this.place = new Place(phys, geo);
    this.rides = new Rides(phys, geo.rides);
    this.hero = new Mover(this.place, at);
    this.cam = new SpringCamera(phys);
    this.scenes = new ScenePlayer({ hero: this.hero, cam: this.cam, phys, rides: this.rides, shelf, stage: {
      do: (e, v) => { this.told.push(v === undefined ? e : `${e} ${v}`); }, get: (n) => this.nums[n], set: (n, v) => { this.nums[n] = v; },
      mood: () => this.music.at(-1) as 'explore', music: (m) => { this.music.push(m); },
    } });
    this.run(0.2);
  }
  lens = { eye: { x: 0, y: 0, z: 0 }, look: { yaw: 0, pitch: 0 }, roll: 0, fov: 0, heroShown: true };
  tick(now: Now = {}) {
    this.scenes.tick(now);
    if (!this.scenes.paused) { this.hero.tick(this.scenes.controls(this.pad), this.cam); this.cam.yaw += this.rides.tick(this.hero); this.phys.step(); this.pad.now += M.tick; }
    this.cam.update(M.tick, this.hero.pos, this.aspect, { facing: this.hero.facing, speed: Math.hypot(this.hero.vel.x, this.hero.vel.z) });
    this.lens = this.scenes.lens(M.tick, this.aspect);
  }
  run(s: number, now: Now = {}, each?: () => void) { for (let i = 0; i < Math.round(s / M.tick); i++) { this.tick(now); each?.(); } }
  finish(each?: () => void) { for (let i = 0; this.scenes.main && i < 60 * 60; i++) { this.tick(); each?.(); } }
  /** what the game is left with */
  get state() { const { x, z } = this.hero.pos; return { told: this.told, sun: this.nums.sun, saved: this.scenes.save(), x: Math.round(x * 4) / 4, z: Math.round(z * 4) / 4, way: Math.round(Math.cos(this.hero.facing) * 4) / 4 }; }
  blocked() { return !!this.phys.cast(this.lens.eye.x, this.lens.eye.y + 0.1, this.lens.eye.z, 0, -1, 0, 0.1, G_WORLD) || bodyBlocked(this.phys, this.hero.pos.x, this.hero.pos.y, this.hero.pos.z); }
}
let phys: Physics;
beforeEach(async () => { phys = await Physics.create(); });

const plain = (d: SceneData) => new Score(d, { take: () => 1, length: lengthOf, words: wordsOf });
const still = (aspect: number, d: SceneData): Live => ({ aspect, base: { ...d.origin!, yaw: d.origin!.yaw ?? 0 }, hero: { pos: geo.spawn, facing: Math.PI, vel: { x: 0, y: 0, z: 0 } } });

describe('the demo', () => {
  it.each([WIDE, TALL])('has nothing wrong with it at %f', (aspect) => {
    new Rig(phys);
    expect(faults(phys, plain(DEMO), still(aspect, DEMO))).toEqual([]);
    expect(faults(phys, plain(WALK), still(aspect, WALK))).toEqual([]);
  });

  it.each([WIDE, TALL])('plays to its end at %f, hands the camera back without a cut, and never puts anyone in a wall', (aspect) => {
    const r = new Rig(phys, aspect);
    expect(r.scenes.play(DEMO)).toBe(null);
    let was = { ...r.lens, eye: { ...r.lens.eye } }, cuts: number[] = [];
    const look = () => {
      const d = Math.hypot(r.lens.eye.x - was.eye.x, r.lens.eye.y - was.eye.y, r.lens.eye.z - was.eye.z);
      if (d > 0.35) cuts.push(+r.scenes.time.toFixed(2));
      was = { ...r.lens, eye: { ...r.lens.eye } };
      expect(r.blocked()).toBe(false);
    };
    r.finish(look);
    r.run(1.5, {}, look);
    // three cuts between its four shots: none on the way in, none on the way out
    expect(cuts, JSON.stringify(cuts)).toHaveLength(3);
    expect(r.told).toEqual(['warned', 'guide ling']);
    expect(r.scenes.last).toEqual({ id: 'demo', why: 'end' });
    expect(r.scenes.dip).toBe(0);
  });
});

describe('a scene is a function of its time', () => {
  it('is the same however it got there', () => {
    const a = plain(DEMO), live = still(WIDE, DEMO), all = (t: number) => JSON.stringify([a.lens(t, live), a.actor('hero', t, live), a.actor('yeung', t, live), a.actor('ling', t, live)]);
    const on = Array.from({ length: 40 }, (_, i) => all((i * a.length) / 40));
    for (let i = 39; i >= 0; i--) expect(all((i * a.length) / 40)).toBe(on[i]);
  });
  it('nobody jumps: no step over 10 m/s, no turn faster than a person', () => {
    const a = plain(DEMO), live = still(WIDE, DEMO);
    for (const who of ['hero', 'yeung', 'ling']) for (let t = M.tick; t < a.length; t += M.tick) {
      const p = a.actor(who, t - M.tick, live), q = a.actor(who, t, live), turn = Math.abs(Math.atan2(Math.sin(q.facing - p.facing), Math.cos(q.facing - p.facing)));
      expect(Math.hypot(q.pos.x - p.pos.x, q.pos.z - p.pos.z) / M.tick, `${who} at ${t}`).toBeLessThan(10);
      expect(turn, `${who} turns at ${t}`).toBeLessThan(0.25);
    }
  });
  it('a jump to any moment finds the hero, the light and the events as watching does', () => {
    const r = new Rig(phys);
    r.scenes.play(DEMO);
    const seen: { t: number; x: number; z: number; sun: number; told: number }[] = [];
    r.finish(() => { if (r.scenes.main) seen.push({ t: r.scenes.time, x: r.hero.pos.x, z: r.hero.pos.z, sun: r.nums.sun, told: r.told.length }); });
    r.scenes.load(null); r.told.length = 0; r.nums.sun = 1;
    r.scenes.play(DEMO);
    for (const s of seen.filter((x, i) => x.t > 3 && i % 60 === 0)) {
      r.scenes.seek(s.t);
      expect(r.hero.pos.x).toBeCloseTo(s.x, 0); expect(r.hero.pos.z).toBeCloseTo(s.z, 0);
      expect(r.nums.sun).toBeCloseTo(s.sun, 5);
      expect(r.told.length).toBe(s.told);
    }
  });
  it('refuses data that cannot be played, and says why', () => {
    const bad = (d: Partial<SceneData>) => () => plain({ ...DEMO, ...d });
    expect(bad({ lines: [{ id: 'a', at: 'b$', who: 'ling', line: 'ling.tease' }, { id: 'b', at: 'a$', who: 'ling', line: 'ling.tease' }] })).toThrow(/never comes/);
    expect(bad({ looks: { ling: [{ t: 0, at: 'nobody:eyes' }] } })).toThrow(/nothing is called nobody:eyes/);
    expect(bad({ moves: { ling: [{ t: 0, to: 'moon' }] } })).toThrow(/no mark called moon/);
    expect(bad({ shots: [] })).toThrow(/needs a shot/);
    expect(bad({ length: 3 })).toThrow(/ends at 3.00 s, before/);
  });
});

describe('skip', () => {
  it('leaves the game as watching does, from any moment', () => {
    const a = new Rig(phys);
    a.scenes.play(DEMO); a.finish(); a.run(2);
    const want = a.state;
    for (const at of [0, 1, 3.3, 6.2, 8, 10.5]) {
      const b = a;
      b.scenes.load(null); b.told.length = 0; b.nums.sun = 1; b.hero.teleport(geo.spawn, Math.PI); b.run(0.1);
      b.scenes.play(DEMO);
      b.run(at);
      for (let i = 0; b.scenes.main && i < 600; i++) { b.scenes.hold(true, M.tick); b.tick(); }
      expect(b.scenes.last, `at ${at}`).toEqual({ id: 'demo', why: 'skip' });
      b.run(2);
      expect(b.state, `at ${at}`).toEqual(want);
    }
  });
  it('needs a hold, not a tap', () => {
    const r = new Rig(phys);
    r.scenes.play(DEMO);
    expect(r.scenes.hold(true, SKIP_HOLD * 0.9)).toBeCloseTo(0.9);
    expect(r.scenes.hold(false, 0.1)).toBe(0);
    r.scenes.hold(true, SKIP_HOLD * 0.9);
    expect(r.scenes.framed).toBe(true);
    r.scenes.hold(true, 0.2);
    expect(r.scenes.main).toBe(null);
  });
});

describe('what the world may do meanwhile', () => {
  it('paused, nothing moves: not the clock, the hero, the lens or the sound', () => {
    const r = new Rig(phys);
    r.scenes.play(DEMO); r.run(4.5);
    const before = JSON.stringify([r.scenes.time, r.hero.pos, r.lens, r.scenes.speaking().map((s) => s.t)]);
    r.scenes.paused = true;
    expect(r.scenes.running).toBe(false);
    r.run(3);
    expect(JSON.stringify([r.scenes.time, r.hero.pos, r.lens, r.scenes.speaking().map((s) => s.t)])).toBe(before);
    r.scenes.paused = false;
    r.finish();
    expect(r.told).toEqual(['warned', 'guide ling']);
  });

  it.each([['a foe', { danger: true }, 'danger'], ['a death', { dead: true }, 'dead']] as const)('%s ends it at once, gives everything back, and it can be seen again', (_, now, why) => {
    const r = new Rig(phys);
    r.scenes.play(DEMO); r.run(8.5);
    expect(r.told).toEqual(['warned']);
    expect(r.nums.sun).toBeLessThan(0.5);
    r.tick(now);
    expect(r.scenes.last).toEqual({ id: 'demo', why });
    expect(r.scenes.framed).toBe(false);
    r.pad.push(0, 1);
    const p = { ...r.hero.pos };
    r.run(1.2);
    expect(Math.hypot(r.hero.pos.x - p.x, r.hero.pos.z - p.z)).toBeGreaterThan(2);
    expect(r.nums.sun).toBeCloseTo(1, 3);
    expect(r.lens.eye.x).toBeCloseTo(r.cam.eye.x, 3);
    r.pad.push(0, 0); r.run(0.5);
    // its first event has happened, and does not happen twice
    expect(r.scenes.play(DEMO)).toBe(null);
    r.finish();
    expect(r.told).toEqual(['warned', 'guide ling']);
    expect(r.scenes.play(DEMO)).toBe('seen');
  });

  it('does not start on a hero in the air, in a fight, or dead', () => {
    const r = new Rig(phys);
    r.tick({ danger: true }); expect(r.scenes.play(DEMO)).toBe('not now');
    r.tick({ dead: true }); expect(r.scenes.play(DEMO)).toBe('not now');
    r.tick(); r.pad.tap('jump'); r.run(0.15);
    expect(r.scenes.play(DEMO)).toBe('not now');
    r.run(1.5);
    expect(r.scenes.play(DEMO)).toBe(null);
  });

  it('a brave scene goes on in danger, with the hero safe', () => {
    const r = new Rig(phys);
    expect(r.scenes.play({ ...DEMO, brave: true })).toBe(null);
    r.run(3, { danger: true });
    expect(r.scenes.framed && r.scenes.shield).toBe(true);
  });

  it('walked away from, a scene around you is left behind; it never holds the hero', () => {
    const r = new Rig(phys);
    r.scenes.play(WALK);
    r.pad.push(0, 1); r.cam.yaw = Math.PI / 2;
    r.run(6);
    expect(r.scenes.last).toEqual({ id: 'demo-walk', why: 'left' });
    expect(r.told).toEqual([]);
    expect(r.scenes.save().seen).toEqual([]);
  });

  it('a ride that leaves with the hero ends a scene on the ground, and carries on one in its car', () => {
    const r = new Rig(phys), ride = r.rides.rides.find((x) => x.spec.kind === 'lift')!, car = ride.cars[0].pose;
    const aboard: SceneData = { id: 'ride', kind: 'around', origin: { x: 0, y: 0, z: 0 }, aboard: { ride: ride.spec.id, car: 0 }, cast: { ling: { at: [0.6, 0.02, 0] } }, lines: [{ id: 'a', at: 0.5, who: 'ling', line: 'ling.new-here' }], leash: 6, length: 30 };
    const off: SceneData = { id: 'ground', kind: 'around', origin: { x: car.x, y: car.y, z: car.z - 4 }, cast: { ling: { at: [0, 0, 0] } }, lines: aboard.lines, leash: 9, length: 30 };
    expect(r.scenes.play(aboard)).toBe('not now');
    for (const s of ride.spec.stops) ride.reached.add(s.id);
    r.hero.teleport({ x: car.x, y: car.y + 0.05, z: car.z }); r.run(0.3);
    expect(r.rides.carrying?.spec.id).toBe(ride.spec.id);
    expect(r.scenes.play(DEMO)).toBe('not now');
    r.scenes.play(off);
    const y = r.hero.pos.y;
    for (let i = 0; r.scenes.main && i < 60 * 40; i++) r.tick();
    expect(r.scenes.last).toEqual({ id: 'ground', why: 'ride' });
    expect(r.hero.pos.y).toBeGreaterThan(y + 2);
    expect(r.scenes.play(aboard)).toBe(null);
    r.run(1);
    const ling = r.scenes.actors().get('ling')!;
    expect(ling.pos.y).toBeCloseTo(r.hero.pos.y, 0);
    expect(Math.hypot(ling.pos.x - r.hero.pos.x, ling.pos.z - r.hero.pos.z)).toBeLessThan(1.5);
  });

  it('puts a hero who cannot reach their mark on it, or on clear ground by it', () => {
    const r = new Rig(phys), wall = geo.solids.find((b) => b.tone === 'fail' && b.hy > 0.3)!;
    const d: SceneData = { ...DEMO, origin: { x: wall.x, y: 20, z: wall.z }, cast: { ...DEMO.cast, hero: { at: [0, 0, 0] } }, moves: {} };
    r.scenes.play(d);
    r.finish(() => expect(bodyBlocked(phys, r.hero.pos.x, r.hero.pos.y, r.hero.pos.z)).toBe(false));
  });
});

describe('loading and saving', () => {
  const shelf = (ready: () => boolean) => ({ want: () => {}, get: () => null, ready }) as unknown as Shelf;
  it('waits a little for a line that is not there yet, then goes on without it', () => {
    let here = false;
    const r = new Rig(phys, WIDE, shelf(() => here));
    r.scenes.play(DEMO); r.run(2);
    expect(r.scenes.time).toBeCloseTo(1.2, 1);
    expect(r.scenes.running).toBe(false);
    here = true; r.run(1);
    expect(r.scenes.time).toBeCloseTo(2.2, 1);
    here = false;
    r.run(60);
    expect(r.scenes.last).toEqual({ id: 'demo', why: 'end' });
  });
  it('asks for the clips of what is on and what may come, and no others', () => {
    let asked: TakeKey[] = [];
    const r = new Rig(phys, WIDE, { want: (k: Iterable<TakeKey>) => { asked = [...k]; }, get: () => null, ready: () => true } as unknown as Shelf);
    r.scenes.prime([DEMO]); expect(asked.sort()).toEqual(['ling.new-here.1', 'yeung.up-there.1']);
    r.scenes.prime([]); expect(asked).toEqual([]);
  });
  it('two takes go round', () => {
    const r = new Rig(phys), said: string[] = [];
    const bark: SceneData = { id: 'bark', kind: 'bark', origin: DEMO.origin, cast: { ling: { at: [0, 0, 0] } }, lines: [{ id: 'a', at: 0, who: 'ling', line: 'ling.tease' }] };
    for (let i = 0; i < 4; i++) { expect(r.scenes.play(bark)).toBe(null); expect(r.scenes.play(bark)).toBe('busy'); r.run(0.1); said.push(r.scenes.barks[0].score.lines[0].key.slice(-1)); r.run(5); }
    expect(new Set(said).size).toBe(2); expect(said[0]).toBe(said[2]); expect(said[1]).toBe(said[3]);
  });
  it('saved in the middle, it plays again after loading and changes nothing twice', () => {
    const r = new Rig(phys);
    r.scenes.play(DEMO); r.run(8.5);
    const save = JSON.parse(JSON.stringify(r.scenes.save()));
    expect(save.on).toBe('demo');
    r.scenes.load(save);
    expect(r.scenes.main).toBe(null);
    expect(r.scenes.play(DEMO)).toBe(null);
    r.finish();
    expect(r.told).toEqual(['warned', 'guide ling']);
    for (const junk of [null, undefined, {}, { seen: 3, did: [1, 'a'], plays: { nope: 2, 'ling.tease': 'x' } }]) { r.scenes.load(junk as never); expect(r.scenes.save().plays).toEqual({}); }
  });
});
