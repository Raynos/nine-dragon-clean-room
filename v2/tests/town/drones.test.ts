// The small freight: every lane is clear of the city all the way round, and nobody on it flies into anybody.
import { Quaternion, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { SUNNY } from '../../src/ground/sunny';
import { Drones, lineOfLane } from '../../src/town/drones';
import { LIVES } from '../../src/town/places';

const FAR = { x: 0, y: -1000, z: 0 }, DT = 1 / 60, lanes = LIVES.flatMap((l) => l.lanes ?? []);
const gap = (a: { x: number; y: number; z: number }, b: { x: number; y: number; z: number }): number => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);

it('every place has some', () => { expect(LIVES.filter((l) => !l.lanes?.length).map((l) => l.place)).toEqual([]); });

describe.each(lanes.map((l) => [l.id, l] as const))('%s', (_id, l) => {
  const { pts, length, stops } = lineOfLane(l);
  it('has 1.3 m of clear air all the way round, awnings, washing and kites too', () => {
    const turn = new Quaternion(), p = new Vector3(), R = 1.3, hit = new Set<string>(), xs = l.points.map((q) => q[0]), zs = l.points.map((q) => q[2]), [x0, x1, z0, z1] = [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)];
    const parts = SUNNY.flatMap((d) => d.build().parts.filter((s) => { const r = Math.hypot(s.hx, s.hy, s.hz) + 4; return !s.ghost && s.x + r > x0 && s.x - r < x1 && s.z + r > z0 && s.z - r < z1; }));
    const kites = LIVES.flatMap((k) => k.kites ?? []);
    for (let i = 0; i < pts.length; i += 4) {
      const [x, y, z] = pts.subarray(i, i + 3);
      for (const s of parts) {
        p.set(x - s.x, y - s.y, z - s.z); if (s.rot) p.applyQuaternion(turn.set(s.rot.x, s.rot.y, s.rot.z, s.rot.w).invert());
        if (Math.abs(p.x) < s.hx + R && Math.abs(p.y) < s.hy + R && Math.abs(p.z) < s.hz + R) hit.add(`${s.shade} ${s.hx.toFixed(1)} x ${s.hy.toFixed(1)} x ${s.hz.toFixed(1)} at ${[x, y, z].map((v) => v.toFixed(0)).join(', ')}`);
      }
      for (const k of kites) if (Math.hypot(x - k.up[0], y - k.up[1], z - k.up[2]) < 5.5) hit.add(`${k.id} at ${[x, y, z].map((v) => v.toFixed(0)).join(', ')}`);
    }
    expect([...hit]).toEqual([]);
  }, 120_000);
  it('they keep apart, wait at the balconies, and never jump', () => {
    const d = new Drones([l]); d.tick(DT, FAR);
    const was = d.all.map((a) => ({ ...a.pos })), waits = new Set<number>();
    let near = Infinity, fast = 0;
    expect(length / l.many).toBeGreaterThan(14);
    for (let t = 0; t < 150; t += DT) {
      d.tick(DT, FAR);
      d.all.forEach((a, i) => { fast = Math.max(fast, gap(a.pos, was[i]) / DT); if (a.v === 0) waits.add(a.next); Object.assign(was[i], a.pos); for (const b of d.all) if (b !== a) near = Math.min(near, gap(a.pos, b.pos)); });
    }
    expect(near).toBeGreaterThan(2); expect(fast).toBeLessThan(9); expect(waits.size).toBe(stops.length);
  });
});

it('one goes up out of the way of whoever comes through, and is heard once', () => {
  const l = lanes[0], d = new Drones([l]), a = d.all[0];
  for (let t = 0; t < 2; t += DT) d.tick(DT, { x: a.pos.x, y: a.pos.y - a.up - 1, z: a.pos.z });
  expect(a.up).toBeGreaterThan(1.8); expect(d.hums.length).toBe(1);
  for (let t = 0; t < 6; t += DT) d.tick(DT, FAR);
  expect(a.up).toBeLessThan(0.1);
});
