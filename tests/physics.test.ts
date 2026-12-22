// One body per 64 m cell, boxes turned any way, meshes without edge snags, a stamp per cell.
import { describe, expect, it } from 'vitest';
import { Physics, turn, type BoxCol, type TriCol } from '../src/core/physics';
import { Place } from '../src/core/place';
import { boxesByCell, cellOf, CELLS } from '../src/core/space';
import { M } from '../src/metrics';
import { Bot, box, rig } from './bot';

describe('cells', () => {
  it('eight a side cover the cube, and the outside belongs to the nearest', () => {
    expect(CELLS).toBe(8);
    expect(cellOf(-250, 0, -250)).toBe('0,0,0');
    expect(cellOf(249, 499, 249)).toBe('7,7,7');
    expect(cellOf(0, 64, -0.1)).toBe('4,1,3');
    expect(cellOf(0, -5, 999)).toBe('4,0,7');
  });

  it('cuts an upright box at the borders, losing nothing, and keeps a turned one whole', () => {
    const big = box(10, 60, 0, 100, 10, 40);
    const cells = boxesByCell([big]);
    const parts = [...cells.values()].flat();
    const vol = (b: BoxCol) => 8 * b.hx * b.hy * b.hz;
    expect(parts.reduce((s, b) => s + vol(b), 0)).toBeCloseTo(vol(big), 3);
    for (const [id, list] of cells) for (const b of list) {
      expect(Math.max(b.hx, b.hy, b.hz) * 2).toBeLessThanOrEqual(M.cellSize + 1e-6);
      expect(cellOf(b.x - b.hx + 0.01, b.y - b.hy + 0.01, b.z - b.hz + 0.01)).toBe(id);
      expect(cellOf(b.x + b.hx - 0.01, b.y + b.hy - 0.01, b.z + b.hz - 0.01)).toBe(id);
    }
    expect([...boxesByCell([{ ...big, rot: turn('x', 0.3) }]).values()].flat()).toHaveLength(1);
  });

  it('leaves a shape of its own whole at a border, so that a doorway stays as high as it was cut', async () => {
    // the piece over a door, from 2.4 m up, across the border between two cells: cut in two, each half hung the whole shape about its own middle
    const door = box(3, M.cellSize + 0.1, 5, 0.25, 2.3, 1), [x, y, z] = [door.hx, door.hy, door.hz];
    const over: BoxCol = { ...door, hull: [-x, -y, -z, x, -y, -z, -x, y, -z, x, y, -z, -x, -y, z, x, -y, z, -x, y, z, x, y, z] };
    const p = await Physics.create();
    for (const [id, boxes] of boxesByCell([over])) p.addCell(id, { boxes });
    p.refreshQueries();
    const hit = (up: number) => p.cast(1, door.y - y + up, 5, 1, 0, 0, 4) !== null;
    expect([hit(-1), hit(-0.1), hit(0.1), hit(2 * y - 0.1), hit(2 * y + 0.1), hit(2 * y + 1)]).toEqual([false, false, true, true, false, false]);
  });

  it('come and go one by one: ground only where the cell is loaded', async () => {
    const p = await Physics.create();
    const cells = boxesByCell([box(0, 49.5, 0, 60, 0.5, 10)]);
    for (const [id, boxes] of cells) p.addCell(id, { boxes });
    p.refreshQueries();
    const ground = (x: number) => p.cast(x, 55, 1, 0, -1, 0, 20) !== null;
    expect([ground(-5), ground(5)]).toEqual([true, true]);
    const east = cellOf(5, 49, 1);
    p.removeCell(east);
    p.refreshQueries();
    expect([ground(-5), ground(5)]).toEqual([true, false]);
    expect(p.hasCell(east)).toBe(false);
    expect(p.stamp(east)).not.toBeNull(); // a save can still be checked against it
  });

  it('a stamp per cell: the same in any order, different when a solid in it moves, blind to the hero', async () => {
    const a = box(5, 50, 5, 1, 1, 1), b: BoxCol = { ...box(9, 50, 9, 1, 2, 1), rot: turn('z', 0.4) }, id = cellOf(5, 50, 5);
    const stampOf = async (boxes: BoxCol[]) => { const p = await Physics.create(); p.addCell(id, { boxes }); p.capsule(5, 60, 5, 0.5, 0.3, 2, 1); return p.computeStamp(id); };
    const s = await stampOf([a, b]);
    expect(s).toMatch(/^[0-9a-f]{16}$/);
    expect(await stampOf([b, a])).toBe(s);
    expect(await stampOf([a, { ...b, x: 9.05 }])).not.toBe(s);
    expect(await stampOf([a, { ...b, rot: turn('z', 0.41) }])).not.toBe(s);
  });
});

describe('the ground under a runner', () => {
  /** sprint 40 m along -z: how far the feet left the plane, and the slowest tick once at speed */
  const sprint = (place: Place, y: number, x: number) => {
    const b = new Bot(place, { x, y: y + M.bodySkin, z: 24 });
    b.stick(0, -1);
    b.pad.tap('dodge');
    b.run(1.3);
    let off = 0, slow = Infinity, z = b.hero.pos.z;
    b.run(5, () => { off = Math.max(off, Math.abs(b.hero.pos.y - y - M.bodySkin)); slow = Math.min(slow, (z - b.hero.pos.z) / M.tick); z = b.hero.pos.z; return z < -24 || !b.hero.grounded; });
    expect(b.hero.pos.z).toBeLessThan(-24);
    return { off, slow };
  };

  it('a cell border in the floor is not felt', async () => {
    const p = await rig(); // its floor is cut at x 0 and z 0: run along the one cut, across the other
    for (const x of [0, 0.1, 5]) {
      const r = sprint(p, 50, x);
      expect(r.off).toBeLessThan(0.02);
      expect(r.slow).toBeGreaterThan(M.sprintSpeed * 0.97);
    }
  });

  it('a flat floor of many triangles is not felt (the edge fix)', async () => {
    const verts: number[] = [], idx: number[] = [], n = 40, s = 1.5, y = 60;
    for (let i = 0; i <= n; i++) for (let j = 0; j <= n; j++) verts.push((i - n / 2) * s, y, (j - n / 2) * s);
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const a = i * (n + 1) + j, b = a + n + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
    const p = await rig();
    const tris: TriCol = { verts, idx };
    p.phys.addCell(cellOf(0, 200, 0), { boxes: [], tris });
    p.phys.refreshQueries();
    for (const x of [0, 0.37, 0.75]) {
      const r = sprint(p, y, x);
      expect(r.off).toBeLessThan(0.02);
      expect(r.slow).toBeGreaterThan(M.sprintSpeed * 0.97);
    }
  });

  it('pressed into a corner the feet stay on the floor (Rapier alone sinks them 0.26 m)', async () => {
    const p = await rig([box(1.5, 53, 0, 0.5, 3, 10), box(-5, 53, 1.5, 6, 3, 0.5)]);
    for (let k = 0; k < 60; k++) {
      const b = new Bot(p, { x: -0.5 + k * 0.011, y: 50 + M.bodySkin, z: -0.4 + k * 0.007 });
      b.stick(0.7, 0.7);
      let low = Infinity;
      b.run(2.5, () => { low = Math.min(low, b.hero.pos.y); return false; });
      b.remove();
      expect(low).toBeGreaterThan(49.97);
    }
  });

  it('no stepping up a slope too steep to climb, or onto a tread too narrow to stand on', async () => {
    const a = (56 * Math.PI) / 180;
    const p = await rig([
      { ...box(0, 50 + 2 * Math.sin(a), -2 * Math.cos(a), 3, 0.2, 4), rot: turn('x', a) },
      box(12, 50.2, 0, 3, 0.2, 0.05), box(12, 53, -1.05, 3, 3, 1), // a 0.4 m skirting 0.1 m deep along a wall
    ]);
    for (const x of [0, 12]) {
      const b = new Bot(p, { x, y: 50, z: 3 });
      b.stick(0, -1);
      let top = 0;
      b.run(3, () => { top = Math.max(top, b.hero.pos.y); return false; });
      expect(top, `x ${x}`).toBeLessThan(50.3);
      b.remove();
    }
  });

  it('a step of the step height is climbed every time, at a run and at a walk', async () => {
    const h = M.stepHeight, p = await rig([box(0, 50 + h / 2, -8, 12, h / 2, 8)]);
    for (const push of [1, 0.3]) for (let k = 0; k < 40; k++) {
      const b = new Bot(p, { x: -5 + k * 0.23, y: 50, z: 1 + k * 0.013 });
      b.stick(0, -push);
      const t0 = b.pad.now;
      expect(b.run(3, () => b.hero.pos.z < -1), `push ${push}, try ${k}, after ${(b.pad.now - t0).toFixed(1)} s`).toBe(true);
      b.remove();
    }
  });

  it('down a ramp and down stairs at a sprint the feet stay on the ground', async () => {
    const a = (30 * Math.PI) / 180, steps: BoxCol[] = [];
    for (let i = 0; i < 16; i++) steps.push(box(-8, 50 + (4 - i * 0.25) / 2, 4 - i * 0.4 - 0.2, 2, (4 - i * 0.25) / 2, 0.2));
    const p = await rig([
      box(0, 52, 9, 12, 2, 5), ...steps, // a deck 4 m up, stairs of 0.25 m down from it, and a 30 degree ramp beside
      { ...box(0, 54 - 4 * Math.sin(a) - 0.2 * Math.cos(a), 4 - 4 * Math.cos(a) + 0.2 * Math.sin(a), 2, 0.2, 4), rot: turn('x', -a) },
    ]);
    for (const x of [0, -8]) {
      const b = new Bot(p, { x, y: 54 + M.bodySkin, z: 13 });
      b.stick(0, -1);
      b.pad.tap('dodge');
      let air = 0;
      b.run(4, () => { if (!b.hero.grounded) air++; return b.hero.pos.z < -6; });
      expect(b.hero.pos.y).toBeLessThan(50.1);
      expect(air).toBeLessThanOrEqual(3);
      b.remove();
    }
  });

  it('a box can be turned about any axis: a 20 degree bank is walked up', async () => {
    const p = await rig([{ ...box(0, 50, -6, 4, 0.5, 8), rot: turn('x', (20 * Math.PI) / 180) }]);
    const b = new Bot(p, { x: 0, y: 50, z: 6 });
    b.stick(0, -1);
    b.run(5, () => b.hero.pos.z < -10);
    expect(b.hero.pos.y).toBeGreaterThan(51.5);
  });
});

it.each([0.1, M.bodyHalfHeight])('a body on the ground stays on it, however low it makes itself (half height %f): along a wall, under a shutter and out again', async (half) => {
  const p = await Physics.create(), low = half < 0.2; p.addCell(cellOf(5, 5, 5), { boxes: [box(20, 4.5, 20, 15, 0.5, 15), box(20, 6, 18.9, 15, 1, 0.5), ...(low ? [box(12, 6.9, 20, 0.2, 0.9, 3)] : [])] });
  const c = p.capsule(8, 5 + half + M.bodyRadius + M.bodySkin, 19.8, half, M.bodyRadius, 2, 1), out = { x: 0, y: 0, z: 0 }; p.step(); let most = 0, on = 0;
  const feet = (): number => c.body.translation().y - half - M.bodyRadius;
  for (let i = 0; i < 120; i++) { if (p.move(c, 0.08, 0, -0.002, out)) on++; const t = c.body.translation(); c.body.setNextKinematicTranslation({ x: t.x + out.x, y: t.y + out.y, z: t.z + out.z }); p.step(); most = Math.max(most, Math.abs(feet() - 5)); }
  expect(most).toBeLessThan(0.05); expect(on).toBeGreaterThan(115); expect(c.body.translation().x).toBeGreaterThan(16);
});
