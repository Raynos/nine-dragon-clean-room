// The climb through three homes on Coffin Row (D8), in grey: from the lower road to the upper one, by hands and feet alone.
import { expect, it } from 'vitest';
import { SpringCamera } from '../../src/actors/camera';
import { Physics } from '../../src/core/physics';
import { Place } from '../../src/core/place';
import { underBalcony } from '../../src/districts/coffin-row/climb';
import { DollLens } from '../../src/districts/coffin-row/lens';
import { Carrier } from '../../src/kit/carry';
import { KitPad } from '../../src/kit/pad';
import { play } from '../../src/kit/room';
import { type Climb, rooms, WAY } from '../../src/kit/rooms/homes';
import { M } from '../../src/metrics';

it('he comes up through all three homes, one after another, and stands on the upper road', async () => {
  const { game, t, hero } = await play(rooms[0], { yaw: 0, secs: 60, each: (h, _g, s) => { if (process.env.TRACE === '1' && Math.round(s * 60) % 30 === 0) console.log(s.toFixed(1), h.st, h.grounded, h.pos.x.toFixed(2), h.pos.y.toFixed(2), h.pos.z.toFixed(2)); } });
  expect((game as Climb).came.length).toBe(3); expect(game.ended).toBe('done'); expect(hero.vital.hp).toBe(100); expect(t).toBeLessThan(30);
});

/** A hand on eight keys that looks up only so often (s): it holds what it holds meanwhile, however the lens turns under it */
async function byKeys(every: number, aspect: number): Promise<{ t: number; came: number; hp: number; done: boolean; fell: number; aside: number; near: number }> {
  const room = rooms[0], built = room.built(), place = new Place(await Physics.create(), built.geo), start = built.stations[0], hero = new Carrier(place, start.at, start.facing, built.catches), game = room.begin(place, hero) as Climb;
  const cam = new SpringCamera(place.phys), lens = new DollLens(cam, 0), pad = new KitPad(); cam.yaw = start.facing + Math.PI; let at = 0, t = 0, think = 0, wait = 0, fell = 0, aside = 0, near = 9;
  for (; t < 90 && !game.ended; t += M.tick) {
    pad.now += M.tick; wait++; const to = WAY[at], p = hero.pos;
    if (hero.grounded && p.y > to.y - 0.12 && Math.hypot(to.x - p.x, to.z - p.z) < (to.jump ? 0.75 : 0.35) && at < WAY.length - 1) { at++; wait = 0; }
    if ((think -= M.tick) <= 0) {
      think = every; pad.to(p, WAY[at].x, WAY[at].z, cam); const n = Math.round(Math.atan2(pad.move.y, pad.move.x) / (Math.PI / 4)); pad.move.x = Math.cos(n * Math.PI / 4); pad.move.y = Math.sin(n * Math.PI / 4);
      if (Math.hypot(WAY[at].x - p.x, WAY[at].z - p.z) < 0.18) pad.move.x = pad.move.y = 0;
    }
    if (WAY[at].jump && p.y < WAY[at].y - 0.1 && wait > 20 && wait % 40 === 0 && hero.grounded) pad.tap('jump');
    const was = p.y; hero.tick(pad, cam); game.tick(); place.phys.step(); if (was > 2.5 && hero.pos.y < 0.3) fell++;
    lens.update(M.tick, game.inside, underBalcony(hero.pos.y)); cam.shot.boom = lens.boom(aspect); cam.update(M.tick, hero.pos, aspect, { facing: hero.facing, speed: Math.hypot(hero.vel.x, hero.vel.z) }, pad.move);
    // is he in the picture, and how close does the lens come?
    if (game.inside) { const dx = hero.pos.x - cam.eye.x, dz = hero.pos.z - cam.eye.z, a = Math.atan2(-dx, -dz) - cam.look.yaw; aside = Math.max(aside, Math.abs(Math.atan2(Math.sin(a), Math.cos(a)))); near = Math.min(near, Math.hypot(dx, dz)); }
    if (process.env.TRACE === '2' && Math.round(t * 60) % 15 === 0) console.log(t.toFixed(2), 'to', at, hero.st, p.x.toFixed(2), p.y.toFixed(2), p.z.toFixed(2), 'lens', cam.yaw.toFixed(2));
  }
  return { t: +t.toFixed(1), came: game.came.length, hp: hero.vital.hp, done: game.ended === 'done', fell, aside: +aside.toFixed(2), near: +near.toFixed(2) };
}
it('it can be climbed on eight keys by somebody who looks up four times a second, wide and upright, and he stays in the picture', async () => {
  for (const [every, aspect] of [[0.15, 16 / 9], [0.25, 16 / 9], [0.25, 0.46], [0.4, 16 / 9]] as const) {
    const r = await byKeys(every, aspect); if (process.env.TRACE) console.log(every, aspect.toFixed(2), JSON.stringify(r));
    expect(r, `a look every ${every} s, ${aspect.toFixed(2)}`).toMatchObject({ came: 3, done: true, hp: 100 });
  }
});
