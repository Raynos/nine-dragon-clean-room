import { existsSync } from 'node:fs';
import { beforeAll, describe, expect, test } from 'vitest';
import { FLIGHTS, landingOf, stepOf } from '../../src/districts/kite-roofs/stair';
import { round } from '../../src/districts/the-well/where';
import { lower } from '../../src/districts/the-well/lower';
import { Set4 } from '../../src/districts/the-well/own';
import { film, loadCity, type Scene } from '../../tools/v3/edges-city';
import { replay } from '../../tools/v3/edges';
import { Walk, apart, at, show, type Point } from '../../tools/v3/edges-walk';

test('the lower walks use only physical rails and the very corners of the drawn sheets and bars', () => {
  const rig = new Set4();
  lower(rig);
  const mesh = rig.shape.build(), pos = mesh.getAttribute('position');
  const key = (x: number, y: number, z: number) => [x, y, z].map(Math.fround).join(',');
  const corners = new Set(Array.from({ length: pos.count }, (_, i) => key(pos.getX(i), pos.getY(i), pos.getZ(i))));
  expect(rig.solids.some(b => b.edge)).toBe(false);
  let sheets = 0;
  for (const b of rig.solids) {
    const { hull, x, y, z } = b;
    expect(hull).toHaveLength(24);
    // The handrail's three round bars enclose the same waist-high space.
    if (Math.abs(b.hy - .55) < .001) continue;
    if (b.hy < .15 && Math.hypot(b.hx, b.hz) > 1.5) sheets++;
    for (let i = 0; i < 24; i += 3) {
      const vertex = key(x + hull![i]!, y + hull![i + 1]!, z + hull![i + 2]!);
      expect(corners.has(vertex), vertex).toBe(true);
    }
  }
  expect(sheets).toBeGreaterThan(0);
  mesh.dispose();
});

function both(scene: Scene, points: Point[], sprint = false) {
  for (const path of [points, [...points].reverse()]) {
    const w = new Walk(scene, at(path[0]!));
    try {
      w.stand();
      expect(w.h.grounded, show(w.pos)).toBe(true);
      if (sprint) w.pad.press('sprint');
      for (const pt of path.slice(1)) {
        const ok = w.go(pt, .29, 7);
        expect(ok, show(w.pos) + ' going to ' + pt.join(',')).toBe(true);
      }
      w.pad.release('sprint');
      w.stand(20);
      expect(w.safe && w.h.grounded && w.h.vital.hp === 100, show(w.pos)).toBe(true);
      expect(apart(w.pos, at(path.at(-1)!))).toBeLessThan(.75);
    } finally { w.end(); }
  }
}

describe.skipIf(!process.env.CITY && !existsSync(film))('B11 · the walks on either side', () => {
  let city: Awaited<ReturnType<typeof loadCity>>;
  beforeAll(async () => { city = await loadCity(); }, 120000);
  test('the iron stair and both its plates', async () => {
    const s = await city(at([146, 449, -178]));
    try {
      for (const x of [148.22, 148.45, 148.66]) both(s, [
        [144.1, 440.76, -176], [144.1, 440.7, -172.3], [145.75, 440.7, -171.82], [x, 440.7, -171.95],
        [x, 448.95, -184.98], [x, 449.19, -186.27], [150.3, 449.19, -186.27], [150.3, 457.68, -171.75], [152.6, 457.68, -171.75],
      ]);
    } finally { s.place.phys.world.free(); }
  }, 60000);
  test('Gold Street still has both flights from the gallery', async () => {
    const s = await city(at([-136, 318, -119]), 35);
    try {
      for (const [x, y] of [[-135.79, 321.91], [-137.04, 315.63]] as const) both(s, [
        [-137.3, 318.8, -103.65], [-136.93, 318.8, -111.3], [-136.52, 318.8, -117], [-136, 318.8, -124],
        [-136, 318.8, -133.5], [x, 318.75, -134.94], [x, y, -140.93],
      ]);
      both(s, [[-135.3, 315.68, -146], [-135.41, 315.62, -140.92], [-135.41, 312.5, -134.66]]);
    } finally { s.place.phys.world.free(); }
  }, 60000);
  test('the head of the cliff stair and the real entrance to the washers’ lift', async () => {
    const s = await city(at([163, 395, -102]));
    try {
      both(s, [[159, 395.05, -101.8], [161.5, 395, -104.8], [167.15, 392.29, -105.75], [167.7, 392.29, -103.1], [161.5, 389.58, -101.91]]);
      both(s, [[164.8, 395.1, -96.8], [171, 395.1, -96.3], [177, 395.1, -96.8], [177.35, 395.1, -101.55], [177.35, 395.1, -107.45]]);
      for (const x of [163.65, 164.25, 165.15]) {
        const w = new Walk(s, { x, y: 395.17, z: -98.75 });
        try {
          w.stand();
          expect(w.h.grounded, show(w.pos)).toBe(true);
          w.pad.press('jump');
          for (let i = 0; i < 28; i++) {
            if (i === 5) w.pad.release('jump');
            w.step(0, 1);
          }
          w.stand(40);
          expect(w.go([166, 395.1, -95.6], .4, 3), show(w.pos)).toBe(true);
          expect(w.safe && w.h.grounded).toBe(true);
        } finally { w.end(); }
      }
    } finally { s.place.phys.world.free(); }
  }, 60000);
  test('the kitchen approach to the service ledge', async () => {
    const s = await city(at([-151, 250, -5]));
    try { both(s, [[-151.2, 250.15, -4.58], [-151.2, 250.15, -1], [-159.7, 250.15, -1]]); }
    finally { s.place.phys.world.free(); }
  }, 60000);
  test('42 · both shoulders up and down all six flights, through the open end on the bridge', async () => {
    const s = await city(at([171, 408, -130]));
    try {
      for (const off of [-.22, 0, .22]) {
        const path: Point[] = [[170.68 + off, 395.12, -127.15]];
        for (let f = 0; f < FLIGHTS; f++) {
          const x = stepOf(f, 0)[0] + off, [, y, z] = landingOf(f);
          if (f) {
            const [, low, under] = landingOf(f - 1);
            path.push([x, low, under]);
          }
          path.push([x, y, z]);
        }
        path.push([171.4, 412, -125.45]);
        both(s, path);
        both(s, path, true);
      }
    } finally { s.place.phys.world.free(); }
  }, 60000);
  test('42 · the outside shoulder cannot ride over the bar at a blind turn', async () => {
    const s = await city(at([171, 408, -130]));
    try {
      for (let f = 1; f < FLIGHTS; f++) for (const step of [5, 8, 10, 12, 14]) {
        const [x, y, z] = stepOf(f, step), low = landingOf(f - 1)[1];
        for (const off of [-.22, 0, .23]) for (const how of ['run', 'sprint', 'dodge'] as const) {
          const w = new Walk(s, at([x + off, y + .05, z]));
          try {
            w.stand();
            expect(w.h.grounded, show(w.pos)).toBe(true);
            if (how === 'sprint') w.pad.press('sprint');
            for (let i = 0; i < 135 && w.safe; i++) {
              if (how === 'dodge' && i === 3) w.pad.press('dodge');
              if (how === 'dodge' && i === 7) w.pad.release('dodge');
              w.step(0, f % 2 ? -1 : 1);
              expect(w.pos.y, [f, step, off, how, show(w.pos)].join(' ')).toBeGreaterThan(low - .1);
            }
            w.pad.release('sprint');
            // A dodge down the side bar can catch the crosspiece by hand.
            // Drop to the landing, then actually cross to the next flight.
            if (w.h.st === 'hang') {
              w.pad.press('dodge');
              w.step();
              w.pad.release('dodge');
            }
            w.stand(30);
            expect(w.safe && w.h.grounded && w.pos.y >= low - .1, [f, step, off, how, show(w.pos)].join(' ')).toBe(true);
            const next = stepOf(f - 1, 14);
            expect(w.go(next, .37, 2), [f, step, off, how, show(w.pos)].join(' ')).toBe(true);
          } finally { w.end(); }
        }
      }
    } finally { s.place.phys.world.free(); }
  }, 60000);
  test('the lethal +x leap at the Well, in a mission and in the free city', async () => {
    const from = { x: -34, y: 196, z: 7 };
    const s = await city(from, 36);
    try {
      for (const roams of [false, true]) for (const action of ['run', 'shove', 'sprint', 'dodge', 'coast', 'jump', 'double', 'two', 'high'] as const) {
        const r = replay(s, { from, dx: 1, dz: 0 }, action, roams)!;
        expect(r.safe && r.grounded && r.fall < .2, [action, show(r.end)].join(' ')).toBe(true);
        if (action === 'high' || action === 'two') expect(r.jumps).toBe(2);
        expect(r.end.x).toBeLessThan(-31.3);
      }
    } finally { s.place.phys.world.free(); }
  }, 60000);
  test('the three exposed arcs of the lower walks, straight on and at both angles', async () => {
    const s = await city(at([2, 211, 4]), 56);
    try {
      let tried = 0;
      for (const [y, start, stop] of [[196, -98, -36], [196, 3, 86], [178, -9, 54]] as const) {
        for (let a = start; a <= stop; a += 3) for (const turn of [0, -20, 20]) {
          const [x, z] = round(a, 35.8), [u, v] = round(a + turn, 1);
          const from = { x: 2 + x, y, z: 4 + z };
          const actions = turn ? ['dodge', 'sprint', 'two'] as const : ['run', 'sprint', 'dodge', 'shove', 'double', 'jump', 'two', 'high'] as const;
          for (const action of actions) {
            const r = replay(s, { from, dx: -u, dz: -v }, action);
            if (!r) continue;
            tried++;
            const id = [y, a, turn, action, show(r.end)].join(' ');
            expect(r.safe && r.grounded && r.fall < 2, id).toBe(true);
          }
        }
      }
      expect(tried).toBeGreaterThanOrEqual(71 * 14);
    } finally { s.place.phys.world.free(); }
  }, 120000);
  test('the three landings are safe to approach and both hanging stairs stay open', async () => {
    const s = await city(at([2, 211, 4]), 56);
    const here = (a: number, r: number, y: number): Point => {
      const [x, z] = round(a, r);
      return [x + 2, y, z + 4];
    };
    try {
      for (const [a, b, lo, hi] of [[-33.75, -90, 196, 211], [56.25, 0, 178, 196]] as const) {
        const flight = Array.from({ length: 21 }, (_, i) => here(a + (b - a) * i / 20, 31.5, lo + (hi - lo) * i / 20));
        both(s, [here(a, 35, lo), ...flight, here(b, 35, hi)]);
      }
      // The two short throws *from the stairs* hit their own handrail
      // before the vault. Land on the plate and walk back out of it.
      for (const [a, id] of [[-33.75, 'city/-13.41_197.35_32.84'], [0, 'city/-2.39_197.35_33.8']] as const) {
        const w = new Walk(s, at(here(a, 31.5, 196.05)));
        try {
          w.stand();
          expect(w.h.grounded).toBe(true);
          w.line(id);
          expect(w.hooks).toEqual([id]);
          w.stand(90);
          expect(w.safe && w.h.grounded && Math.abs(w.pos.y - 196) < .12, show(w.pos)).toBe(true);
          expect(w.go(here(a, 35, 196), .37, 3), show(w.pos)).toBe(true);
        } finally { w.end(); }
      }
      for (const [start, stop, y] of [[-40, -30, 196], [-5, 11, 196], [49, 61, 178]] as const) {
        for (let a: number = start; a <= stop; a++) for (const turn of [-35, -20, 0, 20, 35]) {
          const from = at(here(a, 35.8, y)), [u, v] = round(a + turn, 1);
          for (const act of ['sprint', 'two'] as const) {
            const r = replay(s, { from, dx: -u, dz: -v }, act)!;
            const message = [y, a, turn, act, show(r.end), r.state].join(' ');
            expect(r.safe && r.grounded && r.fall < 2, message).toBe(true);
          }
        }
      }
      // A very oblique dash with two presses can follow the inside of
      // the stair and catch an iron by hand. Let go over the actual step
      // and go up to the street again, all with the same capsule.
      for (const a of [-2, -1]) {
        const from = at(here(a, 35.8, 196)), [u, v] = round(a - 35, 1);
        const r = replay(s, { from, dx: -u, dz: -v }, 'double', true, w => {
          if (w.h.st === 'hang') {
            w.pad.release('dodge');
            w.pad.press('dodge');
            w.step();
            w.pad.release('dodge');
          }
          w.stand(75);
          expect(w.safe && w.h.grounded, show(w.pos)).toBe(true);
          const angle = Math.atan2(w.pos.x - 2, w.pos.z - 4) * 180 / Math.PI;
          for (let i = Math.floor(angle / 3); i >= 0; i--) {
            const next = here(i * 3, 31.5, 196 - i * 3 * 18 / 56.25);
            expect(w.go(next, .39, 3), show(w.pos) + ' to ' + next.join(',')).toBe(true);
          }
          expect(w.go(here(0, 35, 196), .37, 3), show(w.pos)).toBe(true);
          expect(w.elapsed).toBeLessThan(60);
        });
        expect(r?.safe && r.grounded).toBe(true);
      }
    } finally { s.place.phys.world.free(); }
  }, 120000);
});
