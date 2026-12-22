// Falling and dying where the ground comes and goes with him, as on the city's page (src/page/engine.ts), not all there at once (P7).
import { describe, expect, it } from 'vitest';
import { SpringCamera } from '../../src/actors/camera';
import { Physics } from '../../src/core/physics';
import { Place } from '../../src/core/place';
import { KILL_Y } from '../../src/core/safe-ground';
import { Rescue } from '../../src/core/rescue';
import { Rng } from '../../src/core/rng';
import { CellStream } from '../../src/core/stream';
import { M } from '../../src/metrics';
import { Back } from '../../src/move/back';
import { Climber } from '../../src/move/climber';
import { FallCam } from '../../src/move/fall-cam';
import { N } from '../../src/move/numbers';
import { Cells } from '../../src/page/cells';
import { buildCase } from '../../src/page/grounds/five';
import { Hands } from './hands';

/** the page's own tick and frame, in its order, without the drawing; a cell takes `late` ticks to come */
async function city(id: Parameters<typeof buildCase>[0], late: number) {
  const built = buildCase(id), phys = await Physics.create(), place = new Place(phys), cells = new Cells(built), waits: { at: number; go: () => void }[] = [];
  let n = 0, held = 0;
  const stream = new CellStream(place, { has: (c) => cells.has(c), load: (c) => new Promise((done) => waits.push({ at: n + late, go: () => done(cells.solid(c)) })) });
  const hands = new Hands(place, built.stations[0].at, built.catches as never, built.stations[0].facing), hero: Climber = hands.hero, cam = new SpringCamera(phys), fall = new FallCam(hero, cam), back = new Back(hero, () => built.stations[0]), rescue = new Rescue(hero, () => built.stations[0].at);
  hero.umbrella = false;
  const tick = async (): Promise<void> => {
    n++; for (let i = waits.length; i--;) if (waits[i].at <= n) waits.splice(i, 1)[0].go();
    for (let i = 0; i < 4; i++) await null;
    stream.tick(hero.pos, hero.vel, hero);
    if (stream.holds(hero.pos, hero.vel)) held++; else { hands.look.yaw = cam.look.yaw; hands.look.pitch = cam.look.pitch; hero.tick(hands.pad, hands.look); back.tick(M.tick / hero.pace); rescue.tick(hero.dead); }
    phys.step(); fall.update(M.tick / hero.pace, 16 / 9); cam.update(M.tick / hero.pace, hero.pos, 16 / 9, undefined, fall.steers(hands.pad.move)); fall.over();
  };
  return { built, hands, hero, cam, back, rescue, stream, tick, held: () => held };
}

describe('over ground that comes in as he nears it', () => {
  it('he dies on the ground and never in the air, and stands again within 10 m of where he left it', async () => {
    const c = await city('main tower', 6), { hero, back, hands } = c, rng = new Rng(5), far: string[] = [], slipped: string[] = [], inAir: string[] = [], drops: number[] = [];
    for (let k = 0; k < 70; k++) {
      const s = c.built.stations[k % 3]; hero.teleport(s.at, rng.range(0, 6.3)); hero.vital.hp = hero.vital.max; back.placed(); c.rescue.placed(); hands.pad.push(0, 0); for (let i = 0; i < 60; i++) await c.tick();
      let a = rng.range(0, 6.3), left = { ...hero.pos }, low = 0;
      for (let i = 0; i < 60 * 20 && !hero.dead; i++) {
        if (i % 40 === 0) { a += rng.range(-0.9, 0.9); if (rng.range(0, 1) < 0.5) hands.pad.tap('jump'); if (rng.range(0, 1) < 0.15) hands.pad.tap('dodge'); }
        hands.stick(Math.sin(a), Math.cos(a)); low = hero.drop; await c.tick(); if (hero.grounded && (hero.st === 'move' || hero.st === 'dodge')) left = { ...hero.pos };
      }
      if (!hero.dead) continue;
      drops.push(Math.round(low)); const p = hero.pos; // (under his whole width: on a rim his middle has nothing below it)
      // (this piece of the city stands alone: past the end of its land he falls out of the world, and dies under it)
      const { land } = c.built, off = !!land && (p.x < land.x0 || p.x > land.x1 || p.z < land.z0 || p.z > land.z1); if (p.y < KILL_Y) { if (!off) inAir.push(`through the ground at ${p.x.toFixed(1)} ${p.z.toFixed(1)}`); }
      else if (hero.place.phys.sweepBall(M.bodyRadius, p.x, p.y + M.bodyRadius + 0.1, p.z, 0, -1, 0, 1) > 0.9) inAir.push(`${low.toFixed(0)} m down, at ${p.x.toFixed(1)} ${p.y.toFixed(1)} ${p.z.toFixed(1)}`);
      hands.pad.push(0, 0); for (let i = 0; i < 400 && hero.dead; i++) await c.tick();
      const m = Math.hypot(p.x - left.x, p.y - left.y, p.z - left.z), y = p.y; if (hero.dead || m >= N.backWithin) far.push(`${m.toFixed(0)} m, left at ${left.x.toFixed(1)} ${left.y.toFixed(1)} ${left.z.toFixed(1)}`);
      for (let i = 0; i < 60; i++) await c.tick(); if (Math.abs(hero.pos.y - y) > 0.5) slipped.push(`${y.toFixed(1)} to ${hero.pos.y.toFixed(1)}`);
    }
    if (process.env.SAY) console.log('city deaths', drops.length, 'drops', drops.sort((x, y) => x - y).join(' '), 'too far', JSON.stringify(far), 'slipped', JSON.stringify(slipped), 'in the air', JSON.stringify(inAir), 'ticks held', c.held());
    expect(drops.length).toBeGreaterThan(25); expect(drops.at(-1)).toBeGreaterThan(120); expect(far).toEqual([]); expect(slipped).toEqual([]); expect(inAir).toEqual([]);
  }, 600000);
});
