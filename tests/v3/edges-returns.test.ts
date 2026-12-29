// The directed walking survey stops at two small sets of floors. Keep the
// coordinates here because its compact node numbers change on a rebake.
import { existsSync } from 'node:fs';
import { beforeAll, describe, expect, test } from 'vitest';
import { PERCH, WALK } from '../../src/districts/kite-roofs/ridge';
import { film, loadCity, type Scene } from '../../tools/v3/edges-city';
import { at, apart, show, Walk, type Point } from '../../tools/v3/edges-walk';

const west = [[-168.5, 250.54, 30.5], [-168.5, 250.54, 31]] as const;
const ridge = [
  [176, 418.28, -216], [176.5, 418.63, -216], [177, 418.99, -216], [177.5, 418.99, -216],
  [176.5, 418.68, -215.5], [177, 419.03, -215.5], [177.5, 418.99, -215.5],
  [177.5, 418.99, -215], [177.5, 418.99, -214.5],
] as const;

function jump(scene: Scene, start: Point, dx: number, dz: number, after: (w: Walk) => void) {
  const p = at(start), w = new Walk(scene, { ...p, y: p.y + .08 });
  try {
    w.stand();
    expect(w.h.grounded && apart(w.pos, p) < .45 && Math.abs(w.pos.y - p.y) < .5, show(w.pos)).toBe(true);
    w.look.yaw = Math.atan2(dx, dz) + Math.PI;
    for (let i = 0; i < 31; i++) {
      if (i === 2) w.pad.press('jump');
      if (i === 9) w.pad.release('jump');
      w.step(dx, dz);
    }
    w.stand(80);
    expect(w.h.jumps).toBe(1);
    expect(w.safe && w.h.grounded && w.h.vital.hp === 100, show(w.pos)).toBe(true);
    after(w);
    expect(w.safe && w.h.grounded && w.elapsed < 10, show(w.pos)).toBe(true);
  } finally { w.end(); }
}

describe.skipIf(!process.env.CITY && !existsSync(film))('two islands in the walking survey', () => {
  let city: Awaited<ReturnType<typeof loadCity>>;
  beforeAll(async () => { city = await loadCity(); }, 120000);

  test('276180 and 276306 · a jump west to the pavement or south along the shelf', async () => {
    const scene = await city(at(west[0]));
    try {
      for (const p of west) {
        jump(scene, p, -1, 0, w => {
          expect(w.pos.x).toBeLessThan(-171);
          expect(w.pos.y).toBeCloseTo(250.05, 1);
        });
        jump(scene, p, 0, 1, w => {
          expect(w.pos.z).toBeGreaterThan(33);
          expect(w.pos.y).toBeCloseTo(250.57, 1);
        });
      }
    } finally { scene.place.phys.world.free(); }
  }, 60000);

  test('1706939–1707246 · jump east to the tiles, climb to the ridge and hook to the kite post', async () => {
    const scene = await city(at(ridge[0]));
    try {
      for (const p of ridge) jump(scene, p, 1, 0, w => {
        expect(w.pos.x).toBeGreaterThan(178);
        expect(w.pos.y).toBeGreaterThan(419.9);
        expect(w.go([PERCH.x, WALK, PERCH.z + 4], .35, 4), show(w.pos)).toBe(true);
        expect(w.line('kite-roofs/last-post'), show(w.pos)).toBe(true);
        w.stand(75);
        expect(apart(w.pos, PERCH), show(w.pos)).toBeLessThan(.6);
        expect(Math.abs(w.pos.y - PERCH.y)).toBeLessThan(.15);
      });
    } finally { scene.place.phys.world.free(); }
  }, 60000);
});
