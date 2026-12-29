// Keep the guide's stairs and the player's stairs the same. No jump,
// flight, grapple or teleport between marked corners on either journey.
import { existsSync } from 'node:fs';
import { beforeAll, describe, expect, test } from 'vitest';
import { film, loadCity, type Scene } from '../../tools/v3/edges-city';
import { at, show, Walk, type Point } from '../../tools/v3/edges-walk';
import { all } from '../zone/follows';

const market: Point[] = [[13, 100.03, 87.5]];
for (let i = 0; i < 6; i++) {
  const y = 100 + (i + 1) * 10 / 3, x = i % 2 ? 13 : 19;
  market.push([x, y, i % 2 ? 90 : 87.5], [x, y, i % 2 ? 87.5 : 90]);
}
const meters: Point[] = [[-227, 450.1, -168], [-223.8, 450, -168], [-223.8, 450, -164.85], [-221.9, 450, -164.85], [-221.9, 447.58, -169.5]];

test('the route fits between the doors in both directions', () => {
  for (const [from, to] of [[market[0]!, market.at(-1)!], [meters[0]!, meters.at(-1)!]] as const) {
    for (const [a, b] of [[from, to], [to, from]] as const) {
      const p = all.nearest(at(a), .65)!, q = all.nearest(at(b), .65)!;
      expect(p).toBeTruthy();
      expect(q).toBeTruthy();
      expect(all.path(p, q, 12000, true)?.length).toBeGreaterThan(0);
    }
  }
});

function both(scene: Scene, turns: Point[], near: number) {
  for (const path of [turns, [...turns].reverse()]) {
    const walk = new Walk(scene, at(path[0]!));
    try {
      walk.stand();
      for (const goal of path.slice(1)) expect(walk.go(goal, near, 4), show(walk.pos) + ' to ' + goal).toBe(true);
      expect(walk.safe).toBe(true);
      expect(walk.hooks).toHaveLength(0);
    } finally { walk.end(); }
  }
}

describe.skipIf(!process.env.CITY && !existsSync(film))('street openings in the built city', () => {
  let city: Awaited<ReturnType<typeof loadCity>>;
  beforeAll(async () => { city = await loadCity(); }, 90000);

  test('walk the six flights between the lamp cellars and the night bell', async () => {
    const scene = await city(at([15, 110, 89]), 18);
    try { both(scene, market, .26); } finally { scene.place.phys.world.free(); }
  }, 60000);

  test('turn onto the public stair or run straight at its facing rail', async () => {
    const scene = await city(at([-222, 450, -169]), 25);
    try {
      both(scene, meters, .16);
      for (const z of [-169, -168.55, -168, -167.55, -167]) {
        const walk = new Walk(scene, at([-226, 450.1, z]));
        try {
          walk.stand();
          let low = Infinity;
          for (let i = 0; i < 120; i++) { walk.step(1, 0); low = Math.min(low, walk.pos.y); }
          expect(low).toBeGreaterThan(449.95);
          expect(walk.pos.x).toBeGreaterThan(-224);
          expect(walk.pos.x).toBeLessThan(-223.08);
        } finally { walk.end(); }
      }
    } finally { scene.place.phys.world.free(); }
  }, 60000);
});
