// One steady camera: play, fights, falls, climbs and talks. The rule: the lens's speed changes by no more than 1.5 m/s in a sixtieth
// of a second (at speed: by what stops it within 2 m; with a wall about to come between: 3.5 times that), and the speed it turns
// by 0.4 rad/s. That holds in every picture of whole fights, climbs, falls and talks, on both shapes of screen, at 60 and at 30
// pictures a second. Outside it are what the player's thumb turns, a cut, and a wall that has come between: how many of those
// there may be is a rule of its own.
import { describe, expect, it } from 'vitest';
import { SpringCamera } from '../../src/actors/camera';
import { pushAt, STEADY, SteadyLens } from '../../src/actors/steady';
import { SCENES } from '../../src/film/scenes';
import { FilmRig } from '../film/rig';
import { climb, fall, fight, FIGHT_IDS, TALL, talk, TIGHT, WIDE } from './runs';
import { Watch } from './watch';

const SCREENS = [['wide', WIDE, 60], ['wide', WIDE, 30], ['tall', TALL, 60], ['tall', TALL, 30]] as const;
/** what is wrong with a run. `walls`: how often in a minute a wall may come between; `cuts`: how often in all it may do so in one step of over 25 cm, which is a cut to whoever watches */
function wrong(w: Watch, fps: number, walls: number, cuts: number): string[] {
  const out: string[] = [], dt = 1 / fps, moved = w.jolts.filter((j) => !j.wall && j.move > pushAt(j.speed, dt, j.hurry) * 1.03 + 0.02), turned = w.jolts.filter((j) => j.turn > STEADY.spin * dt * 1.03 + 0.01);
  const worst = (l: typeof moved, k: 'move' | 'turn') => { const j = l.reduce((a, b) => (b[k] > a[k] ? b : a)); return `${j[k].toFixed(2)} at ${j.t.toFixed(2)} s, "${j.what}"`; };
  if (moved.length) out.push(`${moved.length} jolts, the worst ${worst(moved, 'move')}`);
  if (turned.length) out.push(`${turned.length} jerks of the look, the worst ${worst(turned, 'turn')}`);
  if (w.walls > Math.max(1, (walls * w.frames) / fps / 60)) out.push(`a wall comes between ${w.walls} times in ${(w.frames / fps).toFixed(0)} s`);
  if (w.cuts > cuts) out.push(`${w.cuts} times a wall pulls it in so far that it is a cut`);
  if (w.rattles > w.frames * 0.06) out.push(`it rattles ${w.rattles} times`);
  if (w.inside) out.push(`the lens is in a wall in ${w.inside} pictures`);
  if (process.env.SAY) { console.log(`SAY ${w.frames} pictures, most ${Math.max(...w.jolts.filter((j) => !j.wall && !j.hurry).map((j) => j.move)).toFixed(1)}, in a hurry ${Math.max(0, ...w.jolts.filter((j) => j.hurry && !j.wall).map((j) => j.move)).toFixed(1)}, turn ${Math.max(...w.jolts.map((j) => j.turn)).toFixed(2)}, walls ${w.walls} up to ${Math.max(0, ...w.jolts.filter((j) => j.wall).map((j) => j.step)).toFixed(2)} m, cuts ${w.cuts}, rattles ${w.rattles} ${out.join('; ')}`); }
  return out;
}

describe.each(SCREENS)('the lens never starts, turns back or stops in one picture: %s', (_, aspect, fps) => {
  // (a lane 1.5 m wide has a wall at every turn of the head. The cuts are what is left today, 1 to 4 in a fight, with room for fights that go another way; what is wanted is none)
  it.each(FIGHT_IDS)(`a whole fight, ${fps} a second: %s`, async (id) => { for (const seed of [1, 2]) expect(wrong(await fight(id, aspect, fps, seed), fps, id === 'lane' || id === 'wall' ? 90 : 5, id === 'lane' || id === 'wall' ? 6 : 1)).toEqual([]); }, 60_000);
  it(`the whole climb, ${fps} a second`, async () => expect(wrong(await climb(aspect, fps), fps, 12, 7)).toEqual([]), 60_000);
  it.each([[1, 'bare', 0], [1, 'bare', Math.PI], [1, 'net', 0], [2, 'bare', 1], [2, 'water', 0]] as const)(`a whole fall, ${fps} a second: %i, %s, steering %f`, async (drop, lane, way) => expect(wrong(await fall(drop, lane, aspect, fps, way), fps, 30, 1)).toEqual([]), 60_000);
  it(`the first three seconds of the fight after a scene, ${fps} a second`, async () => {
    const r = await FilmRig.make('hook', aspect); r.waits = SCENES.hook; r.hand.tap('grapple');
    for (let n = 0; n < 1200 && (r.waits || r.scenes.main); n++) r.step();
    expect(r.fight.fighting).toBe(true);
    const w = new Watch(r.cam), every = 60 / fps;
    // (the game goes on at 60, whatever is drawn)
    for (let n = 0; n < 180; n++) {
      r.hand.now += 1 / 60; r.tick(r.hand);
      if (n % every === every - 1) { r.view(every / 60, r.hero.pos, aspect); w.see(every / 60, r.cam.hub, 'after the scene', r.phys); }
    }
    expect(wrong(w, fps, 0, 0)).toEqual([]);
  }, 60_000);
  it.each(Object.keys(TIGHT))(`a talk, ${fps} a second: %s`, async (place) => expect(wrong(await talk(place, aspect, fps), fps, 20, 0)).toEqual([]));
});

describe('the rule sees what is broken', () => {
  /** the camera as it was: there at once, wherever it is wanted */
  async function without(run: () => Promise<Watch>): Promise<Watch> {
    const lens = SteadyLens.prototype as unknown as { step: unknown; put(...a: unknown[]): void }, cam = SpringCamera.prototype as unknown as { foresee: unknown }, was = [lens.step, cam.foresee];
    lens.step = function (this: typeof lens & { pulled: boolean; hurried: boolean }, _dt: number, to: unknown, yaw: number, pitch: number, feet: unknown) { this.pulled = this.hurried = false; this.put(to, yaw, pitch, feet, feet); };
    cam.foresee = (_f: unknown, _a: unknown, _p: unknown, len: number) => len;
    try { return await run(); } finally { [lens.step, cam.foresee] = was; }
  }
  it.each([['a fight', () => fight('open', WIDE, 60)], ['a climb', () => climb(TALL, 60)], ['a fall', () => fall(1, 'bare', WIDE, 60)], ['a talk', () => talk('over a counter', TALL, 60)]] as const)('%s without the last step', async (_, run) => {
    expect(wrong(await without(run), 60, 12, 0).join()).toMatch(/jolts/);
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
