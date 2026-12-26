// The fight's camera keeps its manners: it turns nothing while a hand is on it, and no faster than it should after.
import { expect, it } from 'vitest';
import { SpringCamera } from '../../src/actors/camera';
import { FRAME } from '../../src/combat/data';
import { Framing, Glide, spin } from '../../src/combat/framing';
import { angDiff, clamp, damp } from '../../src/core/rng';
import { GridNav } from '../../src/foes/nav';
import { Climber } from '../../src/move/climber';
import { FallCam } from '../../src/move/fall-cam';
import { Physics } from '../../src/core/physics';
import { Place } from '../../src/core/place';
import { groundAt, stair } from '../../src/look/terrace/stair';
import { block } from '../../src/kit/grey';
import { yard } from '../move/hands';
import { Hand } from '../../src/combat/bot';
import { Fight } from '../../src/combat/fight';
import { ring } from './ring';

const ASPECT = 402 / 874, DT = 1 / 30;
const setup = async (aspect = ASPECT) => {
  const r = await ring({ level: 1 }), [f] = r.face(['cleaver_boy'], 3);
  // he stands there and does nothing: it is the camera that is looked at (left to himself he goes somewhere else, foes/idle.ts)
  f.begin = () => {}; f.hold(1e6);
  const cam = new SpringCamera(r.fight.phys), framing = new Framing(cam, r.fight);
  const step = () => { r.tick(); r.tick(); framing.update(DT, r.hero.pos, aspect); cam.update(DT, r.hero.pos, aspect); };
  return { r, f, cam, step };
};

it('while the player turns it, it goes where they turn it and nowhere else', async () => {
  const { cam, step } = await setup();
  cam.yaw = 1.5;
  let yaw = cam.yaw;
  for (let i = 0; i < 90; i++) { cam.turn(0.004, 0); yaw -= 0.004; step(); expect(cam.yaw).toBeCloseTo(yaw, 9); }
  for (let i = 0; i < Math.floor(FRAME.handsOff / DT) - 1; i++) { step(); expect(cam.yaw).toBeCloseTo(yaw, 9); }
});
// (an upright phone sees half as far to the side, so there it may turn faster: each is held to its own limit)
it.each([['upright', 402 / 874, FRAME.turnFar * FRAME.tallFar], ['wide', 874 / 402, FRAME.turnFar]] as const)('left alone it comes round to the foe, never faster than its limit, and then stands still (%s)', async (_, aspect, limit) => {
  const { r, f, cam, step } = await setup(aspect);
  cam.yaw = 2.6;
  for (let i = 0; i < 120; i++) { const was = cam.yaw; step(); expect(Math.abs(cam.yaw - was)).toBeLessThanOrEqual(limit * DT + 1e-9); }
  const off = Math.abs(angDiff(cam.yaw, Math.atan2(r.hero.pos.x - f.pos.x, r.hero.pos.z - f.pos.z)));
  expect(off, 'he is in the picture').toBeLessThan(r.fight.halfView);
  f.tick = () => {}; // both stand: so does the camera
  for (let i = 0; i < 30; i++) step();
  const still = cam.yaw;
  for (let i = 0; i < 90; i++) step();
  expect(Math.abs(cam.yaw - still)).toBeLessThan(0.03);
});
it('the player\'s own yaw and pitch come back untouched when the fight is over', async () => {
  const { r, f, cam, step } = await setup();
  cam.pitch = -0.1;
  for (let i = 0; i < 60; i++) step();
  expect(cam.look.pitch).toBeLessThan(-0.2);
  r.fight.remove(f);
  for (let i = 0; i < 120; i++) step();
  expect(cam.pitch).toBe(-0.1);
  expect(cam.look.pitch).toBeCloseTo(-0.1, 2);
  expect(cam.shot.boom).toBeCloseTo(1, 2);
});

/** the most a turn's speed changes from one picture to the next (rad/s), going to `there` and, on the way, called back to 0; and where it ends */
function jerk(turn: (v: number, d: number, max: number, dt: number) => number, there: number): { most: number; end: number } {
  const dt = 1 / 60;
  let x = 0, v = 0, most = 0;
  for (let i = 0; i < 300; i++) { const to = i > 24 && i < 80 ? 0 : there, next = turn(v, to - x, 3.4, dt); most = Math.max(most, Math.abs(next - v)); v = next; x += v * dt; }
  return { most, end: x };
}
it('a turn gets going, turns back and comes to rest over a few pictures', () => {
  for (const there of [0.3, 1.2, 2.8]) { const { most, end } = jerk(spin, there); expect(most).toBeLessThanOrEqual(FRAME.turnPush / 60 + 1e-9); expect(end).toBeCloseTo(there, 2); }
  // (as it was: at full speed, and the other way, from one picture to the next)
  const old = (_: number, d: number, max: number, dt: number) => clamp((d * (1 - Math.exp(-FRAME.ease * dt))) / dt, -max, max);
  expect(jerk(old, 2.8).most).toBeGreaterThan(3);
});
it('so do its tilt and its climb over his head, and what they were is caught', () => {
  const most = (go: () => number) => { let a = 0, b = 0, m = 0; for (let i = 0; i < 90; i++) { const c = go(); m = Math.max(m, Math.abs(c - 2 * b + a)); a = b; b = c; } return { m, end: b }; };
  const g = new Glide(), now = most(() => g.to(2.3, FRAME.up, 1 / 60, FRAME.climbPush));
  expect(now.m).toBeLessThan(0.035); expect(now.end).toBeCloseTo(2.3, 2);
  let x = 0;
  expect(most(() => (x = damp(x, 2.3, FRAME.up, 1 / 60))).m).toBeGreaterThan(0.3);
});
// (it climbed over his hat, came to hang right above and beside him, and looked out over him: gone for 1.2 s, and that a second after the hand was off it)
it.each([['wide', 16 / 9, 1.6, 0], ['wide', 16 / 9, 0, 1.6], ['upright', 390 / 844, -0.9, 0.9]] as const)('with a house wall at his back he stays in the picture, turned by hand and left alone (%s, %f, %f %f)', async (_, aspect, fx, fz) => {
  const built = await (stair as unknown as () => Promise<{ ground: { solids: never[] } }>)(), at = { x: -3.6, y: -5.6, z: 22.4 }, place = await yard(built.ground.solids), hero = new Climber(place, at, 0);
  const fight = new Fight({ level: 3, seed: 3, hero, place, nav: new GridNav(place.phys, { min: { x: -4, y: -9, z: 0 }, max: { x: 4, y: 3, z: 40 } }) }), f = fight.spawn('cleaver_boy', 3, { x: at.x + fx, y: at.y + 0.6, z: at.z + fz }, { committed: true }); f.wake(); f.begin = () => {}; f.hold(1e6);
  const cam = new SpringCamera(place.phys), framing = new Framing(cam, fight), hand = new Hand(), look = { yaw: 0, pitch: 0 }, dt = 1 / 60; let n = 0, out = 0, row = 0, most = 0;
  for (let k = 0; k < 8; k++) for (let i = 0; i < 180; i++) {
    if (i < 40) cam.turn(k % 3 === 2 ? -0.025 : 0.025, 0);
    hand.now += dt; look.yaw = cam.yaw; fight.tick(hand, look); framing.update(dt, hero.pos, aspect); cam.update(dt, hero.pos, aspect); n++;
    const e = cam.eye, { yaw, pitch } = cam.look, sy = Math.sin(yaw), cy = Math.cos(yaw), sp = Math.sin(pitch), cp = Math.cos(pitch), tv = Math.tan((cam.fov * Math.PI) / 360), x = hero.pos.x - e.x, z = hero.pos.z - e.z;
    const seen = [0.6, 1.1, 1.6].some((up) => { const y = hero.pos.y + up - e.y, a = -sy * cp * x + sp * y - cy * cp * z; return a > 0.1 && Math.abs(cy * x - sy * z) < a * tv * aspect && Math.abs(sy * sp * x + cp * y + cy * sp * z) < a * tv; });
    if (seen) row = 0; else { out++; most = Math.max(most, ++row); }
  }
  expect(out / n).toBeLessThan(0.01); expect(most * dt).toBeLessThan(0.2);
}, 60_000);
// (his place in the checker's picture: close to the west wall of the stair, the foe 4 m off. The camera's own way out of a corner went the other way round, and for as long as he stood there
//  neither won: the picture was of the paving)
it.each([[45, 5], [135, 4]] as const)('comes round to them out of a corner, though the camera itself would go the other way (foe at %i degrees)', async (deg, yaw) => {
  const parts = await stair({ gone: 0, speed: 0, to: 0 }), phys = await Physics.create(), place = new Place(phys, { solids: parts.ground.solids, veils: parts.lens ?? [], anchors: [], updrafts: [], labels: [], spawn: { x: 0, y: 0.05, z: 2 } }), x = -4.05, z = 11.34, w = (deg * Math.PI) / 180;
  const fx = x + Math.sin(w) * 4, fz = z + Math.cos(w) * 4, hero = new Climber(place, { x, y: groundAt(z) + 0.05, z }, w), fight = new Fight({ level: 3, seed: 3, hero, place, nav: new GridNav(phys, { min: { x: -4, y: -6, z: 6 }, max: { x: 4, y: 2, z: 17 } }) }), foe = fight.spawn('cleaver_boy', 3, { x: fx, y: groundAt(fz) + 0.05, z: fz }, { committed: true });
  foe.wake(); foe.begin = () => {}; foe.hold(1e6); const cam = new SpringCamera(phys), framing = new Framing(cam, fight), hand = new Hand(), look = { yaw: 0, pitch: 0 }; cam.yaw = yaw; cam.pitch = -0.12; cam.cut();
  for (let i = 0; i < 150; i++) { hand.now += 1 / 60; look.yaw = cam.yaw; fight.tick(hand, look); framing.update(1 / 60, hero.pos, 1.6); cam.update(1 / 60, hero.pos, 1.6); }
  expect(cam.heroShown).toBe(true); expect(Math.abs(angDiff(cam.look.yaw, Math.atan2(cam.eye.x - foe.pos.x, cam.eye.z - foe.pos.z))), 'the foe is in the picture').toBeLessThan(fight.halfView);
}, 30_000);

it.each([['wide', 16 / 9], ['upright', 0.462]] as const)('with a corner at his back it does not hang straight over his hat (%s)', { timeout: 60_000 }, async (_, aspect) => {
  const phys = await Physics.create(), at = { x: -8.3, y: 0.05, z: -8.3 }, place = new Place(phys, { solids: [block(-9, 9, -1, 0, -9, 9, 'floor'), block(-9.3, -9, 0, 5, -9, 9), block(-9, 9, 0, 5, -9.3, -9)], anchors: [], updrafts: [], labels: [], spawn: at });
  const hero = new Climber(place, at, Math.PI / 4), fight = new Fight({ level: 8, seed: 3, hero, place, nav: new GridNav(phys, { min: { x: -9, y: -1, z: -9 }, max: { x: 9, y: 4, z: 9 } }) }), foe = fight.spawn('cleaver_boy', 3, { x: -7.1, y: 0.05, z: -7.1 }), cam = new SpringCamera(phys), framing = new Framing(cam, fight), hand = new Hand(); /* (awake: with nobody to fight nothing turns the picture but the player, tests/zone/rooms-lens.test.ts) */ foe.wake(); foe.begin = () => {}; foe.hold(1e6); cam.yaw = -2.36;
  for (let i = 0; i < 300; i++) { hand.now += 1 / 60; hero.teleport({ ...at }); Object.assign(foe.pos, { x: -7.1, z: -7.1 }); fight.tick(hand, { yaw: cam.yaw, pitch: cam.pitch }); fight.fighter.hp = fight.fighter.maxHp; framing.update(1 / 60, hero.pos, aspect); cam.update(1 / 60, hero.pos, aspect); }
  // (0.8 m beside him and 75 degrees down, before)
  const out = Math.hypot(cam.eye.x - at.x, cam.eye.z - at.z); expect(out).toBeGreaterThan(1.5); expect(Math.atan2(cam.eye.y - 1.1, out) * 57.3).toBeLessThan(68);
});
// (whoever sleeps is nobody to fight: there the rule for small rooms holds, and only the player turns the picture)
it.each([['wide', 16 / 9], ['upright', 0.462]] as const)('beside somebody asleep, with a corner at his back, nothing turns the picture, and he is in it (%s)', { timeout: 60_000 }, async (_, aspect) => {
  const phys = await Physics.create(), at = { x: -8.3, y: 0.05, z: -8.3 }, place = new Place(phys, { solids: [block(-9, 9, -1, 0, -9, 9, 'floor'), block(-9.3, -9, 0, 5, -9, 9), block(-9, 9, 0, 5, -9.3, -9)], anchors: [], updrafts: [], labels: [], spawn: at });
  const hero = new Climber(place, at, Math.PI / 4), fight = new Fight({ level: 8, seed: 3, hero, place, nav: new GridNav(phys, { min: { x: -9, y: -1, z: -9 }, max: { x: 9, y: 4, z: 9 } }) }), foe = fight.spawn('cleaver_boy', 3, { x: -7.1, y: 0.05, z: -7.1 }), cam = new SpringCamera(phys), framing = new Framing(cam, fight), fall = new FallCam(hero, cam), hand = new Hand(); foe.wake = () => {}; cam.yaw = -2.36; let gone = 0, longest = 0;
  for (let i = 0; i < 300; i++) { hand.now += 1 / 60; hero.teleport({ ...at }); fight.tick(hand, { yaw: cam.yaw, pitch: cam.pitch }); /* (as the game asks them: pages/one/game.ts) */ if (fight.fighting) framing.update(1 / 60, hero.pos, aspect); else fall.update(1 / 60, aspect); cam.update(1 / 60, hero.pos, aspect); expect(Math.abs(angDiff(cam.look.yaw, -2.36))).toBeLessThan(0.01); gone = cam.sees(hero.pos, aspect) ? 0 : gone + 1; longest = Math.max(longest, gone); }
  expect(foe.awake).toBe(false); expect(cam.yaw).toBeCloseTo(-2.36, 9); expect(longest / 60, 's he was out of the picture').toBeLessThan(0.5); expect(cam.sees(hero.pos, aspect)).toBe(true);
});
