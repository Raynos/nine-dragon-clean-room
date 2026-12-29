import { existsSync } from 'node:fs';
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { M } from '../../src/metrics';
import { whose } from '../../src/zone/city/district';
import { groundOf } from '../../src/zone/city/territory';
import { film, loadCity, type Scene } from '../../tools/v3/edges-city';
import { Walk, at, show, type Point } from '../../tools/v3/edges-walk';

const stage: Point = [-1.5, 64.25, -141];
const high: Point = [14.5, 99.18, -155];
const path: Point[] = [
  [-5.1, 64.25, -141], [-2.67, 64.25, -140.92], stage,
  [-1.22, 64.25, -141.11], [-.49, 64.25, -142], [.5, 64.25, -143],
  [2.6, 64.25, -143],
];
const bank: Point[] = [
  [-46.2, 67.85, -159.1], [-37.2, 67.8, -159.1], [-30.5, 64.37, -159.5],
  [-31, 64.03, -157], [-32.5, 64.03, -155], [-18, 64.01, -148],
  [-7, 64.2, -142.5], ...path.slice(0, 3),
];

test('the spiral and the narrow lane belong to Riverside, outside the named streets', () => {
  for (const p of [stage, high]) {
    expect(groundOf(at(p))).toBe('riverside');
    expect(whose(at(p), null)).toBeNull();
  }
});

describe.runIf(existsSync(film))('the two shades under the spiral', () => {
  let scene: Scene;
  beforeAll(async () => { scene = await (await loadCity())(at(stage), 54); }, 90000);
  afterAll(() => { scene?.place.phys.world.free(); });
  for (const roams of [false, true]) for (const reverse of [false, true])
    test('walk the pinch, reverse=' + reverse + ', free=' + roams, () => {
      const stops = reverse ? [...path].reverse() : path;
      const w = new Walk(scene, at(stops[0]!), roams);
      try {
        w.stand();
        for (const stop of stops.slice(1)) {
          expect(w.go(stop, .14, 3), show(w.pos) + ' towards ' + stop).toBe(true);
          expect(w.pos.y).toBeCloseTo(64.2, 1);
        }
        w.stand();
        expect(w.safe && w.h.grounded && w.h.vital.hp === 100).toBe(true);
      } finally { w.end(); }
    });

  for (const reverse of [false, true]) test('across the river and down the east bank, reverse=' + reverse, () => {
    const stops = reverse ? [...bank].reverse() : bank;
    const w = new Walk(scene, at(stops[0]!), false);
    try {
      w.stand();
      for (const goal of stops.slice(1)) expect(w.go(goal, .26, 5), show(w.pos)).toBe(true);
      w.stand();
      expect(w.safe && w.h.grounded && w.h.vital.hp === 100).toBe(true);
    } finally { w.end(); }
  });

  // Start at the ramp sample. A held jump catches the canopy. A running
  // start with a late umbrella clears its edge. Both walks have an exit.
  for (const late of [false, true]) test('glide from 99.13 m, late=' + late, () => {
    const w = new Walk(scene, at(high), false);
    const { h, pad } = w;
    try {
      h.umbrella = true;
      w.stand();
      const aim = late ? [-2.98, -142.9] as const : [.6, -142.8] as const;
      let gliding = false;
      for (let i = 0; i < 960; i++) {
        if (!gliding && (!late || i * M.tick >= 1.3)) pad.press('jump');
        if (!i && late) pad.press('sprint');
        const dx = aim[0] - w.pos.x, dz = aim[1] - w.pos.z, d = Math.max(1, Math.hypot(dx, dz));
        w.step(dx / d, dz / d);
        if (h.st === 'glide') { gliding = true; pad.release('jump'); }
        if (gliding && h.grounded) break;
      }
      pad.release('sprint');
      expect(gliding && h.grounded, show(w.pos)).toBe(true);
      expect(Math.abs(w.pos.y - (late ? 64.2 : 66.97)), show(w.pos)).toBeLessThan(.15);
      console.log('landing', late, show(w.pos));
      if (!late) expect(w.go([2.66, 64.2, -141.3]), show(w.pos)).toBe(true);
      for (const stop of path.slice(0, 6).reverse()) {
        expect(w.go(stop, .17, 4), show(w.pos) + ' towards ' + stop).toBe(true);
      }
      w.stand();
      expect(w.safe && w.h.grounded && h.vital.hp === 100).toBe(true);
    } finally { w.end(); }
  });
});
