// Tsang's ring stands in a room whose walls are 1.2 m behind the ropes. There the fight's lens (src/combat/framing.ts, `duel`) went up over them and never came
// down again: it looked at two hats from 4 m up, 45 degrees down, as soon as the player's hand touched the picture now and then.
import { expect, it } from 'vitest';
import { SpringCamera } from '../../src/actors/camera';
import { Climber } from '../../src/move/climber';
import { Hand } from '../../src/combat/bot';
import { Fight } from '../../src/combat/fight';
import { Framing } from '../../src/combat/framing';
import { Physics } from '../../src/core/physics';
import { Place } from '../../src/core/place';
import { GridNav } from '../../src/foes/nav';
import { Ropes } from '../../src/foes/bosses/tsang';
import { angDiff } from '../../src/core/rng';
import { block } from '../../src/kit/grey';
const X = -.49, Z = -1.18, UP = .3;
it.each([['wide', 16 / 9], ['upright', 390 / 844]] as const)('the lens stays low behind his shoulder all round the ring, with the hand on it now and then (%s)', { timeout: 60_000 }, async (_, aspect) => {
  const phys = await Physics.create(), at = { x: X, y: UP + 0.03, z: Z }, place = new Place(phys, { solids: [block(-9, 4, -1, 0, -4.9, 2.5, 'floor'), block(-9.5, -9, 0, 4.7, -5.4, 3), block(4, 4.5, 0, 4.7, -5.4, 3), block(-9.5, 4.5, 0, 4.7, -5.4, -4.9), block(-9.5, 4.5, 0, 4.7, 2.5, 3), block(-9.5, 4.5, 4.7, 5.2, -5.4, 3), block(X - 2.82, X + 2.82, 0, UP, Z - 2.82, Z + 2.82)], anchors: [], updrafts: [], labels: [], spawn: at } as never);
  new Ropes(phys, { x: X, y: UP, z: Z });
  const hero = new Climber(place, at, 0), fight = new Fight({ level: 3, seed: 3, hero, place, nav: new GridNav(phys, { min: { x: -9, y: -1, z: -5 }, max: { x: 4, y: 4, z: 3 } }) } as never), foe = fight.spawn('cleaver_boy', 3, { x: X, y: UP, z: Z - 1.4 }), cam = new SpringCamera(phys), framing = new Framing(cam, fight), hand = new Hand(); foe.wake(); foe.begin = () => {}; foe.hold(Infinity); framing.duel = true;
  let deg = 0, bad = 0;
  // round the ring he is driven, backwards, a second and a half in each place, the other always before him at 1.4 m on the side of the middle
  for (let k = 0; k < 12; k++) {
    const a = (k * Math.PI) / 6, r = 2.1 / Math.max(Math.abs(Math.sin(a)), Math.abs(Math.cos(a))), hx = X + Math.sin(a) * Math.min(r, 2.6), hz = Z + Math.cos(a) * Math.min(r, 2.6), fx = hx - Math.sin(a) * 1.5, fz = hz - Math.cos(a) * 1.5; const from = { ...hero.pos }, ff = { ...foe.pos }; let sum = 0, low = 0, n = 0;
    for (let i = 0; i < 150; i++) { const e = Math.min(1, i / 60), x = from.x + (hx - from.x) * e, z = from.z + (hz - from.z) * e; hand.now += 1 / 60; hero.teleport({ x, y: UP + 0.03, z }); Object.assign(foe.pos, { x: ff.x + (fx - ff.x) * e, z: ff.z + (fz - ff.z) * e }); fight.tick(hand, { yaw: cam.yaw, pitch: cam.pitch }); fight.fighter.hp = fight.fighter.maxHp; if (i % 60 < 20) { const to = Math.atan2(hero.pos.x - foe.pos.x, hero.pos.z - foe.pos.z); cam.turn(Math.max(-0.06, Math.min(0.06, angDiff(cam.yaw, to))) * 0.3, 0.0005); } framing.update(1 / 60, hero.pos, aspect); cam.update(1 / 60, framing.hangs(hero.pos, 1 / 60), aspect); if (i > 60) { sum += cam.look.pitch; low += cam.eye.y - UP; n++; } }
    const p = (-sum / n) * 57.3; deg += p / 12; if (p > 25) bad++; expect(low / n, `place ${k}`).toBeLessThan(2.8);
  }
  expect(deg).toBeLessThan(15); expect(bad).toBe(0);
});
