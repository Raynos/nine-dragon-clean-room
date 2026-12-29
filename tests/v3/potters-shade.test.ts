import { existsSync } from 'node:fs';
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { SpringCamera } from '../../src/actors/camera';
import { card as boat } from '../../src/districts/boat-yards/card';
import { zone as wharf } from '../../src/districts/boat-yards/zone';
import { ferries, returns } from '../../src/districts/tile-post/potters-shade-stamps';
import { foot, waiting } from '../../src/districts/tile-post/potters-shade-watch';
import { Shape } from '../../src/look/parts/shape';
import { M } from '../../src/metrics';
import { whose } from '../../src/zone/city/district';
import { groundOf } from '../../src/zone/city/territory';
import { scopeAt } from '../../src/zone/laid';
import { film, loadCity, type Scene } from '../../tools/v3/edges-city';
import { Walk, at, show, type Point } from '../../tools/v3/edges-walk';
import { nearTheEye } from './potters-shade-optics';
// @ts-expect-error The browser walk runs in plain JavaScript.
import { landedOn } from '../../tools/v3/potters-shade-landing.mjs';

const stage: Point = [-1.5, 64.25, -141];
const high: Point = [14.5, 99.18, -155];
const path: Point[] = [
  [-5.1, 64.25, -141], [-2.67, 64.25, -140.92], stage,
  [-1.22, 64.25, -141.11], [-.49, 64.25, -142], [.5, 64.25, -143],
  [2.6, 64.25, -143],
];
const bank: Point[] = [
  [-46.2, 67.85, -159.1], [-46.2, 67.8, -160.16], [-37.2, 67.8, -160.16], [-30.5, 64.37, -159.5],
  [-31, 64.03, -157], [-32.5, 64.03, -155], [-18, 64.01, -148],
  [-7, 64.2, -142.5], ...path.slice(0, 3),
];
const under: Point[] = [
  [1, 64.05, -153], [-2.5, 64.03, -152.23], [-4.35, 64.2, -151.99],
  [-5.36, 64.2, -151.77], [-5.42, 64.2, -150.72], [-5.86, 64.2, -144.52],
  [-6.02, 64.2, -142.42], ...path.slice(0, 3),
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
  test('the street, both caps and the raised foot of aerial 856 require real contact', () => {
    const { phys } = scene.place;
    for (const [x, y, z, support] of [
      [-1.5, 64.23, -141, 64.2], [-.81, 67.01, -140.97, 66.97],
      [-4.705, 67, -142.117, 66.97], [-2.77720765, 67.199705, -143.218763, 67.17],
      [-2.98, 67.2, -142.9, 67.17],
    ] as const) {
      const walk = new Walk(scene, { x, y, z }, false);
      try {
        walk.stand();
        expect(walk.safe).toBe(true);
        expect(landedOn(phys, walk.h), [x, y, z].join()).toBe(support);
        const pos = { ...walk.pos, y: walk.pos.y + .1 };
        expect(landedOn(phys, { ...walk.h, pos, grounded: true })).toBeUndefined();
        expect(landedOn(phys, { ...walk.h, grounded: false })).toBeUndefined();
      } finally { walk.end(); }
    }
    const miss = { pos: { x: -4.705, y: 67.2, z: -142.117 }, grounded: true, cap: { radius: M.bodyRadius } };
    expect(landedOn(phys, miss)).toBeUndefined();
  });
  test('both feet beside the first flight, visible from the end of the tile line', () => {
    const { phys } = scene.place;
    for (let i = 0; i <= 20; i++) {
      const z = foot.z + (waiting.z - foot.z) * i / 20, { x, y } = foot;
      for (const side of [-.19, .19]) {
        expect(phys.below(x + side, y + .1, z, .25)?.t).toBeCloseTo(.1, 3);
      }
      for (const rise of [.3, .76, 1.16]) expect(phys.holds(.28, { x, y: y + rise, z })).toBe(false);
      const dx = -5.83 - x, dy = 65.86 - y - 1.1, dz = -144 - z;
      const d = Math.hypot(dx, dy, dz);
      expect(phys.cast(x, y + 1.1, z, dx / d, dy / d, dz / d, d)).toBeFalsy();
    }
  });
  for (const phone of [true, false]) test('the worn tiles follow the slab and return underneath the two actual landings, phone=' + phone, () => {
    const s = new Shape(), { phys } = scene.place;
    ferries(s, phone);
    const g = s.build(), pos = g.getAttribute('position');
    let floors = 0, soffits = 0, tops = 0;
    const misses: string[] = [];
    try {
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
        const point = [x, y, z].map(q => q.toFixed(3)).join();
        if (y < 66) {
          if (Math.abs(x) > 12.375 || Math.abs(z + 140) > 12.375) {
            if (y < 64 || y > 64.22 || Math.max(Math.abs(x), Math.abs(z + 140)) > 12.396)
              misses.push('drain ' + point);
            continue;
          }
          if (y < 64.2) continue;
          const ground = phys.below(x, 64.24, z, .32);
          if (!ground || Math.abs(ground.t - .04) > .001 || y > 64.22) misses.push('pavement ' + point);
          floors++;
          continue;
        }
        const [X, Y, Z, turn] = returns[x < 3 ? 0 : 1]!;
        const t = turn * Math.PI / 180, depth = (x - X) * Math.sin(t) + (z - Z) * Math.cos(t);
        if (depth > 1.299) {
          if (depth > 1.365) misses.push('lip ' + point);
        } else if (y < Y - .2) {
          const beam = phys.cast(x, Y - .25, z, 0, 1, 0, .2);
          const down = phys.below(x, Y - .25, z, 20);
          if (!beam || Math.abs(beam.t - .05) > .001 || !down || down.t < 2.2)
            misses.push('soffit ' + point + ' ' + [beam?.t, down?.t].join());
          soffits++;
        } else if (y > Y + .2) {
          const top = phys.below(x, Y + .25, z, .2);
          if (!top || Math.abs(top.t - .05) > .001 || y > Y + .22) misses.push('step ' + point);
          tops++;
        }
      }
      console.log({ floors, soffits, tops, missed: misses.length });
      expect(misses.slice(0, 8)).toEqual([]);
      expect(floors).toBeGreaterThan(300);
      expect(soffits).toBeGreaterThan(100);
      expect(tops).toBeGreaterThan(10);
    } finally { g.dispose(); }
  });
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

  for (const [way, route] of [['east bank', bank], ['under the spiral', under]] as const) {
    for (const reverse of [false, true]) test(way + ', reverse=' + reverse, () => {
      // A real touch walk hit the viewpoint telescope 30 cm off the
      // starting mark. It is installed by Laid after loading the film.
      const { phys } = scene.place;
      const telescope = wharf.finds!.views.find(v => v.id === 'bridge')!;
      const post = scopeAt(phys, { at: boat.spots.bridge!.at, out: (telescope.from + telescope.to) / 2 })!;
      expect(post.x).toBeCloseTo(-45.35, 2);
      const body = phys.addStatic([{ x: post.x, y: post.y + .75, z: post.z, hx: .2, hy: .75, hz: .2 }]);
      phys.refreshQueries();
      const stops = reverse ? [...route].reverse() : route;
      const w = new Walk(scene, at(stops[0]!), false);
      try {
        w.stand();
        for (const goal of stops.slice(1)) expect(w.go(goal, .26, 5), show(w.pos)).toBe(true);
        w.stand();
        expect(w.safe && w.h.grounded && w.h.vital.hp === 100).toBe(true);
      } finally { w.end(); phys.removeBody(body); }
    });
  }

  for (const [screen, aspect] of [
    ['desktop', 1440 / 900], ['portrait', 402 / 874], ['landscape', 874 / 402],
  ] as const) test('a full turn each way between the two shoulders and out again on ' + screen, () => {
    const eye = new SpringCamera(scene.place.phys);
    const w = new Walk(scene, at(stage), false);
    try {
      w.stand();
      eye.pitch = -.1;
      const old = nearTheEye(true), fitted = nearTheEye(false);
      let then = 0;
      const now: string[] = [];
      let seen = 0, shown = 0, least = Infinity, pressed = 0;
      const frames = 180;
      for (const direction of [-1, 1]) {
        for (let i = 0; i < frames; i++) {
          eye.turn(direction * Math.PI * 2 / frames, 0);
          eye.update(1 / 30, w.pos, aspect);
          least = Math.min(least, eye.arm);
          if (eye.sees(w.pos, aspect)) seen++;
          if (eye.heroShown) shown++;
          if (old(eye.eye)) then++;
          const at = fitted(eye.eye);
          if (at) now.push(at);
          if (scene.place.phys.holds(M.lensRadius - .005, eye.eye)) pressed++;
        }
      }
      expect(w.go([-1.22, 64.2, -141.11], .16)).toBe(true);
      for (const stop of path.slice(4)) {
        expect(w.go(stop, .18, 3, () => eye.update(M.tick, w.pos, aspect))).toBe(true);
      }
      w.stand();
      // Look back across the flat side of the building after clearing the corner.
      eye.turn(eye.yaw - 1.95, 0);
      for (let i = 0; i < 60; i++) eye.update(1 / 30, w.pos, aspect);
      console.log({ screen, frames: 2 * frames, least, seen, shown, pressed, then, now: now.length, back: eye.arm });
      expect(now).toEqual([]);
      expect(then).toBeGreaterThan(now.length);
      expect(least).toBeLessThan(1.6);
      expect(eye.sees(w.pos, aspect)).toBe(true);
      expect(eye.arm).toBeGreaterThan(least + 1);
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
