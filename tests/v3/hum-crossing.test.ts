import { existsSync } from 'node:fs';
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { work as homes } from '../../src/districts/coil-houses/site';
import { card } from '../../src/districts/coil-steps/card';
import { shapes, treadTop } from '../../src/districts/coil-steps/shapes';
import { decks, flights, GO, HALF, LOW, MID, HIGH, scissor, SOUTH, STEPS, TURN, X } from '../../src/districts/coil-steps/where';
import { film, loadCity, type Scene } from '../../tools/v3/edges-city';
import { Walk, at, show, type Point } from '../../tools/v3/edges-walk';

// Start on the two existing decks, beyond the feet of the new stair.
// The older route on these two columns ran all the way down to 65 m.
const south: Point = [62.55, 141.06, -108.8], north: Point = [62.55, 148.06, -131.15];

test('identical supports and rail edges on mobile and desktop, with no claim on other decks', () => {
  const built = [false, true].map(phone => shapes({ phone }));
  const solids = built[0].ground.solids;
  expect(built[1].ground.solids).toEqual(solids);
  expect(solids.filter(b => b.tone === 'floor')).toHaveLength(2 * STEPS + decks.length);
  for (const { from, floor } of flights) for (let i = 0; i < STEPS; i++) {
    const y = floor + (i + 1) * .175, z = from - GO * (i + .5);
    expect(solids.some(b => b.x === X && Math.abs(b.z - z) < .001 && Math.abs(b.y + b.hy - y) < .001)).toBe(true);
    expect(solids.filter(b => b.edge && Math.abs(b.z - z) < .001)).toHaveLength(2);
  }
  expect(card.joins?.map(j => j.to)).toEqual(['noodle-yard']);
  expect(card.walk?.filter(b => b.min.z < SOUTH).every(b => b.min.y > 140.75 && b.max.y < 151)).toBe(true);
  expect(card.walk?.every(b => b.max.y - b.min.y <= 3.42 && b.max.z - b.min.z <= 8.33)).toBe(true);
  for (const part of built) {
    const mesh = part.look.shapes!['coil-steps']!.build();
    const pos = mesh.getAttribute('position');
    for (const b of solids.filter(b => b.tone === 'floor')) {
      for (const dx of [-b.hx, b.hx]) for (const dz of [-b.hz, b.hz]) {
        const x = Math.fround(b.x + dx), y = Math.fround(b.y + b.hy), z = Math.fround(b.z + dz);
        let found = false;
        for (let j = 0; j < pos.count; j++) if (x === pos.getX(j) && y === pos.getY(j) && z === pos.getZ(j)) { found = true; break; }
        expect(found, [x, y, z].join(', ')).toBe(true);
      }
    }
    mesh.dispose();
  }
});

describe.runIf(existsSync(film))('Hum Street in the full city column', () => {
  let scene: Scene;
  beforeAll(async () => { scene = await (await loadCity())({ x: 62.55, y: 146, z: -120 }, 22); }, 90000);
  afterAll(() => { scene?.place.phys.world.free(); });

  test('the painted strips sit on the old treads and each lamp hangs under a return', () => {
    const { phys } = scene.place, angle = TURN * Math.PI / 180;
    phys.step();
    let tested = 0;
    for (const { low, high, n, floor, step, top, east } of scissor) {
      for (let i = 0; i < n; i++) for (const side of [-.91, .91]) {
        const t = i / (n - 1);
        const x = low.x + (high.x - low.x) * t + side * Math.sin(angle);
        const z = low.z + (high.z - low.z) * t + side * Math.cos(angle);
        const y = treadTop(floor, step, i);
        const hit = phys.below(x, y + .08, z, .18);
        expect(Math.abs((hit?.t ?? 0) - .08), [x, y, z].join(', ')).toBeLessThan(.001);
        if (floor > scissor[0]!.floor) {
          const support = floor + step * (i + 1) - .70;
          const rail = Math.sign(side) * .8;
          const a = low.x + (high.x - low.x) * t + rail * Math.sin(angle);
          const b = low.z + (high.z - low.z) * t + rail * Math.cos(angle);
          expect(phys.below(a, support, b, 2.2), [a, support, b].join(', ')).toBeNull();
        }
        tested++;
      }
      if (!east) continue;
      const x = high.x + 1.208 * Math.cos(angle) - 1.395 * Math.sin(angle);
      const z = high.z - 1.208 * Math.sin(angle) - 1.395 * Math.cos(angle);
      const up = phys.cast(x, top - .733, z, 0, 1, 0, .6);
      expect(Math.abs((up?.t ?? 0) - .283), [x, top, z].join(', ')).toBeLessThan(.001);
      expect(phys.below(x, top - .733, z, 2.2)).toBeNull();
    }
    expect(tested).toBe(840);
  });

  const lower: Point[] = scissor.flatMap(({ before, after }) =>
    [before, after].map(({ x, y, z }): Point => [x, y + .05, z]));
  const { door, at: mat } = homes.find(h => h.id === 'coil-houses-small-hours')!;
  lower.push([62.9, 141.05, -101.38], south, north, [door.x, door.y, door.z], [mat.x, mat.y, mat.z]);
  for (const [direction, path] of [['up', lower], ['down', [...lower].reverse()]] as const)
    test('walk ' + direction + ' the switchbacks, stair and Small Hours threshold in one go', () => {
      const w = new Walk(scene, at(path[0]));
      try {
        w.stand();
        for (const p of path.slice(1)) {
          const reached = w.go(p, .28, 4);
          expect(reached, show(w.pos) + ' towards ' + p.join(', ')).toBe(true);
        }
        w.stand(20);
        expect(w.safe && w.h.grounded && w.h.vital.hp === 100, show(w.pos)).toBe(true);
      } finally { w.end(); }
    }, 30000);

  for (const direction of ['up', 'down']) for (const x of [61.02, X, 63.78])
    for (const mode of ['walk', 'sprint', 'jump']) test(mode + ' ' + direction + ' between original slabs at x=' + x, () => {
    const [from, to] = direction === 'up' ? [south, north] : [north, south];
    const w = new Walk(scene, { ...at(from), x });
    try {
      w.stand();
      expect(w.h.grounded, show(w.pos)).toBe(true);
      if (mode === 'sprint') w.pad.press('sprint');
      if (mode === 'jump') {
        for (let i = 0; i < 20; i++) {
          if (i === 10) w.pad.press('jump');
          if (i === 18) w.pad.release('jump');
          w.step(0, direction === 'up' ? -1 : 1);
        }
        expect(w.pos.y).toBeGreaterThan(from[1] + .4);
      }
      let lowest = w.pos.y;
      const reached = w.go([x, to[1], to[2]], .3, 8, () => { lowest = Math.min(lowest, w.pos.y); });
      expect(reached, show(w.pos) + ' minimum ' + lowest).toBe(true);
      w.pad.release('sprint');
      w.stand(20);
      expect(lowest).toBeGreaterThan(140.9);
      expect(w.safe && w.h.grounded && w.h.vital.hp === 100, show(w.pos)).toBe(true);
    } finally { w.end(); }
  });

  // In story play the stock one-way edge catches a running leap. In the free
  // city the player can choose to clear it. The waist rail holds both runners.
  for (const [y, z] of [[LOW + 1.8, -114.8], [MID, -119.51], [HIGH - 1.4, -124.85]])
    for (const dx of [-1, 1]) for (const mode of ['story jump', 'free run', 'free jump'])
    test(mode + ' at the rail at ' + z + ' towards ' + dx, () => {
      const w = new Walk(scene, { x: X, y: y + .23, z }, mode !== 'story jump');
      try {
        w.stand(30);
        expect(w.h.grounded, show(w.pos)).toBe(true);
        w.pad.press('sprint');
        for (let i = 0; i < 41; i++) {
          if (i === 5 && mode !== 'free run') w.pad.press('jump');
          if (i === 17) w.pad.release('jump');
          w.step(dx, 0);
          if (mode === 'free jump' && Math.abs(w.pos.x - X) > HALF + .72) {
            expect(w.safe && !w.h.grounded).toBe(true);
            return;
          }
          expect(Math.abs(w.pos.x - X), show(w.pos)).toBeLessThan(HALF + .72);
        }
        // The workbench stands over the east side of the middle landing.
        if (mode === 'free jump') expect([y, dx]).toEqual([MID, 1]);
        w.pad.release('sprint');
        expect(w.go([X, y, z], .35, 5), show(w.pos)).toBe(true);
        expect(w.safe && w.h.vital.hp === 100, show(w.pos)).toBe(true);
      } finally { w.end(); }
    });
});
