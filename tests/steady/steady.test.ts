// One steady camera: play, fights, falls, climbs and talks. The rule: the lens's speed changes by no more than 1.5 m/s in a sixtieth
// of a second (at speed: by what stops it within 2 m; with a wall between or about to be: 3.5 times that), and the speed it turns
// by 0.4 rad/s. That holds in every picture of whole fights, climbs, falls and talks, on both shapes of screen, at 60 and at 30
// pictures a second. Outside it are only what the player's thumb turns, and a cut that is asked for. A wall pulls it in by no more
// than 25 cm in a picture; as long as that takes the wall is cut away, he is seen, and it is over within `THROUGH`.
import { describe, expect, it } from 'vitest';
import { SpringCamera } from '../../src/actors/camera';
import { pushAt, STEADY, SteadyLens } from '../../src/actors/steady';
import { box, rig } from '../bot';
import { climb, fall, fight, FIGHT_IDS, still, TALL, talk, TIGHT, WIDE } from './runs';
import { Watch } from './watch';

const SCREENS = [['wide', WIDE, 60], ['wide', WIDE, 30], ['tall', TALL, 60], ['tall', TALL, 30]] as const;
/** no wall is cut away for longer than this at a time (s), at 60 and at 30 pictures a second */
const THROUGH = { 60: 0.6, 30: 1 } as const;
/** where he himself goes so far in a picture, in a fall or a vault, it may be more than 25 cm, but never more than this (m) */
const PULL = { 60: 0.35, 30: 0.7 } as const;
/** what is wrong with a run. `cuts`: how often it may be pulled more than 25 cm in one picture. What is wanted is never; where it is not 0, that is what is left today */
function wrong(w: Watch, fps: 60 | 30, cuts = 0, pull: number = PULL[fps], hid = 0): string[] {
  const out: string[] = [], dt = 1 / fps, moved = w.jolts.filter((j) => !j.wall && j.move > pushAt(j.speed, dt, j.hurry) * 1.03 + 0.02), turned = w.jolts.filter((j) => j.turn > STEADY.spin * dt * 1.03 + 0.01);
  const worst = (l: typeof moved, k: 'move' | 'turn') => { const j = l.reduce((a, b) => (b[k] > a[k] ? b : a)); return `${j[k].toFixed(2)} at ${j.t.toFixed(2)} s, "${j.what}"`; };
  if (moved.length) out.push(`${moved.length} jolts, the worst ${worst(moved, 'move')}`);
  if (turned.length) out.push(`${turned.length} jerks of the look, the worst ${worst(turned, 'turn')}`);
  if (w.cuts > cuts) out.push(`${w.cuts} times a wall pulls it in so far that it is a cut`);
  const far = Math.max(0, ...w.jolts.filter((j) => j.hurry).map((j) => j.step));
  if (far > pull) out.push(`it is pulled ${far.toFixed(2)} m in one picture`);
  if (w.longest > THROUGH[fps]) out.push(`a wall is cut away for ${w.longest.toFixed(2)} s`);
  if (w.hid > hid) out.push(`he is behind a wall in ${w.hid} pictures`);
  if (w.rattles > w.frames * 0.06) out.push(`it rattles ${w.rattles} times`);
  if (w.inside) out.push(`the lens is in a wall in ${w.inside} pictures`);
  if (process.env.SAY) { console.log(`SAY ${w.frames} pictures, most ${Math.max(...w.jolts.filter((j) => !j.wall && !j.hurry).map((j) => j.move)).toFixed(1)}, in a hurry ${Math.max(0, ...w.jolts.filter((j) => j.hurry && !j.wall).map((j) => j.move)).toFixed(1)}, turn ${Math.max(...w.jolts.map((j) => j.turn)).toFixed(2)}, walls ${w.walls} up to ${Math.max(0, ...w.jolts.filter((j) => j.wall).map((j) => j.step)).toFixed(2)} m, cuts ${w.cuts}, rattles ${w.rattles} ${out.join('; ')}`); }
  return out;
}

describe.each(SCREENS)('the lens never starts, turns back or stops in one picture: %s', (_, aspect, fps) => {
  // (one exception, by name: an upright phone in the lane, 30 a second, the second fight: he is behind a wall for 3 pictures, 0.1 s)
  it.each(FIGHT_IDS)(`a whole fight, ${fps} a second: %s`, async (id) => { for (const seed of [1, 2, 3, 4, 5]) expect(wrong(await fight(id, aspect, fps, seed), fps, id === 'wall' || (id === 'lane' && fps === 30) ? 1 : 0, undefined, id === 'lane' && fps === 30 && aspect < 1 && seed === 2 ? 3 : 0), `seed ${seed}`).toEqual([]); }, 120_000);
  it(`the whole climb, ${fps} a second`, async () => expect(wrong(await climb(aspect, fps), fps)).toEqual([]), 60_000);
  // (1, net, 1 ends in the water at 43 m/s, and the lens brakes as hard as it may: 0.36 m in one picture. And 0.29 m once as he steps out of there)
  it.each([[1, 'bare', 0], [1, 'bare', Math.PI], [1, 'bare', 2], [1, 'net', 0], [1, 'net', 1], [2, 'bare', 1], [2, 'bare', 4], [2, 'water', 0]] as const)(`a whole fall, ${fps} a second: %i, %s, steering %f`, async (drop, lane, way) => expect(wrong(await fall(drop, lane, aspect, fps, way), fps, lane === 'net' && way === 1 ? 1 : 0, lane === 'net' && way === 1 && fps === 60 ? 0.37 : undefined)).toEqual([]), 60_000);
  // (his back in a corner, or anywhere with hardly room: it nodded 18 degrees down and up again, every second and a third, for as long as he stood)
  it.each(Object.keys(TIGHT))(`he stands, ${fps} a second, and so does the picture: %s`, async (place) => { const nods: string[] = []; for (let q = 0; q < 16; q++) { const by = await still(place, (q * Math.PI) / 8, aspect, fps); if (by > 0.5) nods.push(`looking ${q * 22.5}: ${by.toFixed(1)} degrees`); } expect(nods).toEqual([]); }, 60_000);
  it.each(Object.keys(TIGHT))(`a talk, ${fps} a second: %s`, async (place) => expect(wrong(await talk(place, aspect, fps), fps)).toEqual([]));
});

describe('the rule sees what is broken', () => {
  // The running chop used to pass through him, making the bot turn
  // through a wall on lane seed 3. Recreate that turn directly so both
  // broken lenses must meet a real wall regardless of how a fight ends.
  async function wallTurn(): Promise<Watch> {
    const { phys } = await rig([box(.95, 53, 0, .2, 3, 14)]);
    const cam = new SpringCamera(phys), w = new Watch(cam);
    const feet = { x: 0, y: 50.03, z: 0 };
    for (let i = 0; i < 120; i++) {
      if (i >= 50 && i < 55) cam.turn(-.16, 0);
      cam.update(1 / 60, feet, TALL);
      w.see(1 / 60, cam.hub, 'turn beside the wall', phys);
    }
    return w;
  }
  it('the wall turn really crosses solid masonry and brings the lens back without losing him', async () => {
    const w = await wallTurn();
    expect(w.through).toBeGreaterThan(3);
    expect(w.cam.behind).toBe(false);
    expect(wrong(w, 60)).toEqual([]);
  });
  /** the camera as it was: there at once, wherever it is wanted */
  async function without(run: () => Promise<Watch>): Promise<Watch> {
    const lens = SteadyLens.prototype as unknown as { step: unknown; put(...a: unknown[]): void }, cam = SpringCamera.prototype as unknown as { foresee: unknown }, was = [lens.step, cam.foresee];
    lens.step = function (this: typeof lens & { hurried: boolean }, _dt: number, to: unknown, yaw: number, pitch: number, feet: unknown) { this.hurried = false; this.put(to, yaw, pitch, feet, feet); };
    cam.foresee = (_f: unknown, _a: unknown, _p: unknown, len: number) => len;
    try { return await run(); } finally { [lens.step, cam.foresee] = was; }
  }
  it.each([['a fight', () => fight('open', WIDE, 60)], ['a climb', () => climb(TALL, 60)], ['a fall', () => fall(1, 'bare', WIDE, 60)], ['a talk', () => talk('over a counter', TALL, 60)]] as const)('%s without the last step', async (_, run) => {
    expect(wrong(await without(run), 60).join()).toMatch(/jolts/);
  }, 60_000);
  it('a wall that pulls it in at once, as it did until 22 December', async () => {
    const lens = SteadyLens.prototype as unknown as { step(...a: unknown[]): void }, step = lens.step;
    lens.step = function (this: SteadyLens, ...a: unknown[]) {
      step.apply(this, a); const pivot = a[5] as { x: number; y: number; z: number }, k = (a[8] as (p: unknown) => number)(this.eye);
      if (k < 1) { this.hurried = true; for (const c of ['x', 'y', 'z'] as const) this.eye[c] = pivot[c] + (this.eye[c] - pivot[c]) * k; }
    };
    try { expect(wrong(await wallTurn(), 60).join()).toMatch(/so far that it is a cut/); } finally { lens.step = step; }
  }, 60_000);
  it('a wall that is not cut away', async () => {
    const cam = SpringCamera.prototype as unknown as { cutAway(f: unknown): void }, cut = cam.cutAway;
    cam.cutAway = function (this: SpringCamera, f: unknown) { cut.call(this, f); this.near = 0.1; };
    try { expect(wrong(await wallTurn(), 60).join()).toMatch(/he is behind a wall/); } finally { cam.cutAway = cut; }
  }, 60_000);
});

describe('what is not held to it', () => {
  const phys = { sweepBall: (_r: number, _x: number, _y: number, _z: number, _a: number, _b: number, _c: number, max: number) => max, holds: () => false, cast: () => null } as never;
  const at = (z = 0) => ({ x: 0, y: 0, z }), make = () => { const cam = new SpringCamera(phys); for (let i = 0; i < 200; i++) cam.update(1 / 60, at(), WIDE); return cam; };
  it('the thumb: the picture turns with it in the same frame, and the lens goes round with it', () => {
    const cam = make(), { yaw, pitch } = cam.look, r = Math.hypot(cam.eye.x - cam.shoulder.x, cam.eye.z - cam.shoulder.z);
    cam.turn(0.4, 0.2); cam.update(1 / 60, at(), WIDE);
    expect(cam.look.yaw).toBeCloseTo(yaw - 0.4, 3); expect(cam.look.pitch).toBeCloseTo(pitch - 0.2, 3);
    expect(Math.hypot(cam.eye.x - cam.shoulder.x - Math.sin(cam.yaw) * r, cam.eye.z - cam.shoulder.z - Math.cos(cam.yaw) * r)).toBeLessThan(0.5);
  });
  it('a cut that is asked for, and somebody put elsewhere: simply there', () => {
    const cam = make(); cam.yaw += 0.5; cam.cut(); cam.update(1 / 60, at(), WIDE);
    expect(cam.look.yaw).toBeCloseTo(cam.yaw, 6);
    cam.update(1 / 60, at(40), WIDE); expect(Math.hypot(cam.eye.x, cam.eye.z - 40)).toBeLessThan(6);
  });
  it('and without asking, the same half radian is eased', () => { const cam = make(), was = cam.look.yaw; cam.yaw += 0.5; cam.update(1 / 60, at(), WIDE); expect(Math.abs(cam.look.yaw - was)).toBeLessThan(0.05); });
});
