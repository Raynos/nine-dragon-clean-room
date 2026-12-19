// Pigeons and kites: up when somebody runs at them, down again when there is room, and each where the place has room for it.
import { Quaternion, Vector3 } from 'three';
import { beforeAll, describe, expect, it } from 'vitest';
import type { Vec } from '../../src/core/hook';
import { bakeGround } from '../../src/ground/bake';
import { HandCity } from '../../src/ground/city';
import { FlatNav } from '../../src/ground/flat-nav';
import { SUNNY } from '../../src/ground/sunny';
import { Birds } from '../../src/town/birds';
import { LIVES } from '../../src/town/places';
import { settle } from '../../src/town/settle';

const DT = 1 / 60, still: Vec = { x: 0, y: 0, z: 0 }, flock = { id: 'test/birds', at: [0, 10, 0] as const, wide: 2, many: 12 };
const go = (b: Birds, secs: number, hero: (t: number) => Vec, vel: Vec = still, danger: Vec[] = [], each = (): void => {}): void => { for (let t = 0; t < secs; t += DT) { b.tick(DT, hero(t), vel, danger); each(); } };
const far: Vec = { x: 40, y: 10, z: 0 };

describe('pigeons', () => {
  it('peck about where they belong while nobody comes', () => {
    const b = new Birds([flock]);
    go(b, 30, () => far, still, [], () => { for (const x of b.all) { expect(x.up).toBe(false); expect(Math.hypot(x.pos.x, x.pos.z)).toBeLessThan(2.7); expect(x.pos.y).toBe(10); } });
  });
  it('all go up when somebody runs at them, and not when somebody walks past', () => {
    const b = new Birds([flock]), walked = new Birds([flock]);
    go(walked, 4, (t) => ({ x: 5, y: 10, z: -4 + t * 2 }), { x: 0, y: 0, z: 2 }); expect(walked.flying).toBe(0);
    go(b, 1.6, (t) => ({ x: 10 - t * 6, y: 10, z: 0 }), { x: -6, y: 0, z: 0 });
    expect(b.flying).toBe(12); expect(b.rose.splice(0)).toEqual([{ x: 0, y: 10, z: 0 }]);
    // (over his head by the time he is there)
    expect(Math.min(...b.all.map((x) => x.pos.y))).toBeGreaterThan(11);
  });
  it('come down again where they were, once he has gone, and stay up while he stands there', () => {
    const b = new Birds([flock]), homes = b.all.map((x) => ({ ...x.pos }));
    go(b, 1.6, (t) => ({ x: 10 - t * 6, y: 10, z: 0 }), { x: -6, y: 0, z: 0 });
    go(b, 25, () => ({ x: 1, y: 10, z: 0 })); expect(b.flying).toBe(12);
    go(b, 14, () => far); expect(b.flying).toBe(0);
    b.all.forEach((x, i) => expect(Math.hypot(x.pos.x - homes[i].x, x.pos.y - homes[i].y, x.pos.z - homes[i].z)).toBeLessThan(1.3));
    // and once more
    go(b, 1.6, (t) => ({ x: 10 - t * 6, y: 10, z: 0 }), { x: -6, y: 0, z: 0 }); expect(b.flying).toBe(12);
  });
  it('leave a fight, and keep away until it is over', () => {
    const b = new Birds([flock]);
    go(b, 2, () => far, still, [{ x: 9, y: 10, z: 0 }]); expect(b.flying).toBe(12);
    go(b, 30, () => far, still, [{ x: 9, y: 10, z: 0 }]); expect(b.flying).toBe(12);
    go(b, 14, () => far); expect(b.flying).toBe(0);
  });
});

describe.each(LIVES.map((l) => [l.place, l] as const))('%s', (_place, life) => {
  let nav: FlatNav, city: HandCity;
  beforeAll(async () => { city = new HandCity(SUNNY); nav = new FlatNav(await bakeGround(city)); }, 180_000);
  it('its pigeons are on level floor, with nobody standing among them', () => {
    for (const f of life.birds ?? []) {
      for (const b of new Birds([f]).all) { const g = nav.nearest(b.pos, 0.6); expect(g && Math.abs(g.y - b.pos.y), `${f.id} at ${b.pos.x.toFixed(1)}, ${b.pos.z.toFixed(1)}`).toBeLessThan(0.12); }
      for (const s of life.spots) expect(Math.hypot(s.at[0] - f.at[0], (s.at[1] - f.at[1]) * 3, s.at[2] - f.at[2]), `${f.id} and ${s.id}`).toBeGreaterThan(f.wide + 0.5);
    }
  });
  it('whoever flies a kite or leans on a rail stands on something, and neither the cord nor the kite is in a wall', () => {
    const turn = new Quaternion(), p = new Vector3();
    const inside = (x: number, y: number, z: number, room = 0): boolean => city.geo.solids.some((s) => { p.set(x - s.x, y - s.y, z - s.z); if (s.rot) p.applyQuaternion(turn.set(s.rot.x, s.rot.y, s.rot.z, s.rot.w).invert()); return Math.abs(p.x) < s.hx + room && Math.abs(p.y) < s.hy + room && Math.abs(p.z) < s.hz + room; });
    for (const r of settle(life, nav).residents.filter((a) => a.id.endsWith('-flyer') || a.role === 'watcher')) {
      const { x, y, z } = r.stops[0].spot;
      expect(inside(x, y - (r.role === 'watcher' ? 0.2 : 0.1), z), `${r.id} has nothing under the feet`).toBe(true); expect(inside(x, y + 0.3, z, 0.1) || inside(x, y + 1.3, z, 0.15), `${r.id} stands in something`).toBe(false);
    }
    for (const { id, hand: a, up: b } of life.kites ?? []) {
      for (let t = 0.05; t < 1; t += 0.01) { const at = [0, 1, 2].map((i) => a[i] + (b[i] - a[i]) * t); expect(inside(at[0], at[1] - Math.sin(t * Math.PI) * 1.4, at[2]), `${id}'s cord at ${at.map((v) => v.toFixed(0))}`).toBe(false); }
      expect(inside(b[0], b[1], b[2], 4.5), `${id} hits something`).toBe(false);
    }
  });
});
