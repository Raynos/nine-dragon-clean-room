// The marked gaps in city 878defec, including the ones where a car really
// does come through. Pin the number of valid approaches on *each* side.
// Only an actual floor counts. No pass for a launch above empty air.
import { existsSync } from 'node:fs';
import { beforeAll, describe, expect, test } from 'vitest';
import type { Game } from '../../pages/one/types';
import { Rides } from '../../src/core/rides';
import { M } from '../../src/metrics';
import { GATES as brass } from '../../src/districts/temple-yard/made';
import { GATES as basket } from '../../src/districts/village-wheel/made';
import { GATES as dyers } from '../../src/districts/gorge-lift/made';
import { barred } from '../../src/districts/sky-cable/made';
import { lift as gorge } from '../../src/districts/gorge-lift/ride';
import { lift as yard } from '../../src/districts/temple-yard/ride';
import { lift as wheel } from '../../src/districts/village-wheel/ride';
import { lift as tea } from '../../src/districts/sky-cable/ride';
import { END } from '../../src/districts/sky-cable/where';
import { HEAD } from '../../src/districts/temple-yard/where';
import { approach, opening, replay, type Opening } from '../../tools/v3/edges';
import { film, loadCity, type Scene } from '../../tools/v3/edges-city';
import { Walk, at, show } from '../../tools/v3/edges-walk';

const doors = {
  tea: {
    lift: tea, gate: barred(1), from: [208.65, 404.05, 4.93], to: [END.x, END.y, END.z],
    // The gate is back on the platform. The old 1.1 m start was outside it.
    runs: [[opening('33', 404, [205, 5.32], [205.59, 2.9], 2.7), 9, 0], [opening('34', 404, [205.59, 2.9], [204.75, 6.37], 2.7), 0, 9]],
  },
  gorge: {
    lift: gorge, gate: [dyers[1]!], from: [-29.1, 211.04, 108.7], to: [-33.5, 211.04, 108.7],
    runs: [[opening('35', 211, [-31.84, 107.48], [-31.84, 109.92]), 0, 9]],
  },
  yard: {
    lift: yard, gate: [brass[1]!], from: [-174.8, 110.05, 91.25], to: [HEAD.x, HEAD.y, HEAD.z],
    runs: [[opening('13', 110, [-173.71, 92.55], [-175.85, 93.1]), 9, 0], [opening('14', 110, [-176.01, 91.08], [-173.75, 92.53]), 6, 9]],
  },
  wheel: {
    lift: wheel, gate: [basket[0]!], from: [-178.15, 333.54, -91], to: [-174.3, 333.47, -91],
    runs: [[opening('29', 333.47, [-176.09, -92.5], [-178.79, -89.88]), 6, 6], [opening('30', 333.47, [-176.09, -92.5], [-176.38, -89.65]), 9, 0]],
  },
} as const;

const ledges = [
  // 3 and 4 are the same tin roof, behind the south wall of the stair.
  // Approach from the real landing first. The return from the tin is below.
  [opening('3–4 Foundry Stair', 79.35, [-195.42, 193.02], [-191.34, 193.37]), 0, 6],
  [opening('36 cliff stair', 395.1, [162.29, -99.91], [162.82, -97.24]), 0, 6],
  [opening('36 washers', 395.1, [162.91, -100.82], [162.99, -98.37]), 3, 3],
  [opening('37 iron stair', 440.7, [146.45, -175.16], [147.61, -174.11], 2), 9, 0],
  [opening('37 lofts', 440.7, [146.45, -175.16], [146.38, -172.58]), 9, 0],
  [opening('37 plate', 440.7, [146.85, -173.9], [146.85, -170.7]), 6, 6],
  [opening('38 gallery', 318.8, [-137.41, -117.44], [-134.76, -119.98]), 3, 6],
  [opening('38 east', 318.75, [-135.4, -123.2], [-135.4, -113]), 9, 0],
  [opening('38 south', 318.75, [-134.3, -110], [-138, -110]), 3, 3],
  [opening('38 upper string', 318.75, [-134.7, -135.5], [-134.7, -130]), 9, 0],
  // The run-up is on the last few steps (321.20), below the plate (321.91).
  [opening('38 upper landing', 321.20, [-134.9, -140.3], [-137.37, -140.3]), 0, 6],
  [opening('38 lower landing', 315.62, [-134.14, -147.3], [-134.14, -141.78]), 9, 0],
  [opening('38 lower end', 315.62, [-134.14, -147.48], [-136.18, -147.48]), 0, 9],
  // The search started below the kitchen deck. Use the surface one walks on.
  [opening('43 kitchen deck', 250.12, [-150.3, -5.9], [-152.2, -5.9]), 0, 9],
] as const;

function sweep(scene: Scene, g: Opening, right: number, left: number) {
  for (const side of [1, -1]) {
    for (const act of ['run', 'sprint', 'dodge', 'shove'] as const) {
      let tries = 0;
      for (const along of [0, -.25, .25]) for (const turn of [0, -.5, .5]) {
        const r = replay(scene, approach(g, side, along, turn), act);
        if (!r) continue;
        tries++;
        const label = [g.name, side, act, turn, show(r.from), show(r.end), r.state].join(' ');
        expect(r.safe && r.grounded && r.fall < 2, label).toBe(true);
      }
      expect(tries, [g.name, act, side].join(' ')).toBeGreaterThanOrEqual(side === 1 ? right : left);
    }
  }
}

describe.skipIf(!process.env.CITY && !existsSync(film))('B11 · landing edges', () => {
  let city: Awaited<ReturnType<typeof loadCity>>;
  beforeAll(async () => { city = await loadCity(); }, 120000);

  for (const [gap, right, left] of ledges) test(gap.name, async () => {
    const scene = await city(gap.mid);
    try { sweep(scene, gap, right, left); }
    finally { scene.place.phys.world.free(); }
  }, 60000);

  test('3–4 · back round the wall from both ends of the tin', async () => {
    const scene = await city(at([-196, 79, 193]));
    try {
      for (const x of [-198.2, -197.15, -196.5, -195.86]) for (const z of [193.67, 194.23]) {
        const w = new Walk(scene, { x, y: 79, z });
        try {
          w.stand();
          expect(w.h.grounded && Math.abs(w.pos.y - 78.98) < .1, show(w.pos)).toBe(true);
          expect(w.go([-195.86, 78.98, 193.67], .15, 2), show(w.pos)).toBe(true);
          w.stand();
          for (let i = 0; i < 33; i++) {
            if (i === 0 || i === 17) w.pad.press('jump');
            if (i === 8 || i === 24) w.pad.release('jump');
            w.step(Math.cos(.5), -Math.sin(.5));
          }
          expect(w.go([-193.5, 79.35, 191.4], .35, 2), show(w.pos)).toBe(true);
          w.stand(20);
          expect(w.safe && w.h.grounded && w.elapsed < 5 && w.pos.z < 192, show(w.pos)).toBe(true);
        } finally { w.end(); }
      }
    } finally { scene.place.phys.world.free(); }
  }, 60000);

  for (const [id, { lift, gate, from, to, runs }] of Object.entries(doors)) test(id + ' holds shut and admits him to the car', async () => {
    const scene = await city(at(from)), { phys } = scene.place;
    try {
      const shut = phys.addStatic([...gate]);
      phys.step();
      phys.refreshQueries();
      for (const [gap, right, left] of runs) sweep(scene, gap, right, left);
      phys.removeBody(shut);
      // The district owns the gates from here. The normal ride tick opens
      // them when its car is in position. Cross the very same opening.
      const w = new Walk(scene, at(from)), rides = new Rides(phys, []);
      const extra = lift().begin({ hero: w.h, fight: { phys }, rides, cam: { eye: { x: 0, y: 0, z: 0 } }, sound: () => {} } as unknown as Game);
      w.ride = () => { rides.tick(w.h); extra.tick?.(M.tick); };
      try {
        w.stand(72);
        expect(w.go(to, .37, 3), show(w.pos)).toBe(true);
        w.stand(8);
        expect(w.safe && w.h.grounded).toBe(true);
        expect(rides.rides[0]!.aboard).toBe(0);
      } finally { extra.stop?.(); w.end(); }
    } finally { phys.world.free(); }
  }, 60000);
});
