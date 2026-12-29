import { describe, expect, it } from 'vitest';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
// @ts-expect-error Offline tools use plain JavaScript.
import { bit, field, classify, writeBins, readCell } from '../../tools/survey/v3/volume.mjs';
// @ts-expect-error Offline tools use plain JavaScript.
import { raster, vertices, inside, planesOf, yaw } from '../../tools/survey/v3/geometry.mjs';
// @ts-expect-error Offline tools use plain JavaScript.
import { triangleIndex, readFace, proposals } from '../../tools/survey/v3/sights.mjs';

describe('metre bins', () => {
  it('keeps six sides closed where two diagonal gaps only touch at the corner', () => {
    const w = field(6, 3), m = w.at(0, 3, 0);
    for (const k of [1, 6, 36]) for (const d of [-k, k]) w.bins[m + d] = bit.solid;
    w.bins[m] = bit.person | bit.portal | bit.skin;
    classify(w);
    expect(w.bins[m]).toBe(bit.pocket | bit.person | bit.portal | bit.skin);
    expect(w.bins[m + 7]).toBe(bit.air);
    w.bins[m + 6] = 0;
    classify(w);
    expect(w.bins[m]).toBe(bit.air | bit.person | bit.portal | bit.skin);
    for (let i = 0; i < w.bins.length; i++) expect(w.at(...w.middle(i))).toBe(i);
  });
  it('separates two air channels inside one cell and reconstructs every overlapping use', () => {
    const w = field(8, 4);
    for (let i = 0; i < w.bins.length; i++) if (w.middle(i)[0] === -2.5) w.bins[i] = bit.solid;
    const q = w.at(-4, 2, -3);
    w.bins[q] |= bit.water | bit.walk | bit.shore | bit.light;
    classify(w);
    const dir = mkdtempSync(join(tmpdir(), 'sample-volume-')), file = join(dir, 'sample.rle');
    const rows = Array.from({ length: 8 }, (_, i) => ({ id: String(i), districts: ['crew'], trades: ['art'] }));
    try {
      const report = writeBins(file, w, rows);
      expect(report).toMatchObject({ classified: 512, unclassified: [], totals: { water: 1, walk: 1, shore: 1, light: 1, solid: 64, air: 448 } });
      expect(report.rows[0].channels.map((c: any) => c.size)).toEqual([16, 32]);
      for (let i = 0; i < rows.length; i++) {
        const flags = readCell(file, report.rows[i], 4), [x, y, z] = w.low(i);
        for (let j = 0; j < flags.length; j++) {
          const k = (y + Math.floor(j / 16)) * 64 + (z + Math.floor(j / 4) % 4) * 8 + x + j % 4;
          expect(w.cell(k)).toBe(i);
          expect(flags[j]).toBe(w.bins[k]);
        }
      }
      expect(() => readCell(file, { ...report.rows[0], hash: 'stale' }, 4)).toThrow(/hash/);
      expect(() => writeBins(join(dir, 'bad'), w, [rows[0]])).toThrow(/Incomplete/);
      w.bins[q] = 0;
      expect(() => writeBins(join(dir, 'absent'), w, rows)).toThrow(/Missing/);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});

describe('thin faces and collision', () => {
  it('keeps the nearer actual face, both sides, traversed neighbours and missed triangles', () => {
    const w = field(12, 4), ids = new Set<number>();
    const index = triangleIndex(w), draw = raster(w, index), wall = index.group({ owner: 'wall' });
    for (const x of [3, 0]) draw.triangle([x, 1, -3], [x, 7, -3], [x, 1, 3], bit.skin, wall);
    expect(index.ray([-5, 2, -1], [2, 0, 0], 12, ids)).toEqual({ face: 1, group: wall, side: 2, metres: 5 });
    expect([...ids]).toEqual([3, 4]);
    expect(index.ray([1, 2, -1], [-1, 0, 0])).toMatchObject({ face: 1, side: 1, metres: 1 });
    expect(index.ray([1, 2, -1], [1, 0, 0], 1)).toBeNull();
    expect(index.ray([5, 10, 1], [-1, 0, 0])).toBeNull();
    expect(index.face(1).seen).toBe(3);
    const dir = mkdtempSync(join(tmpdir(), 'mesh-sample-')), file = join(dir, 'faces');
    try {
      const result = index.save(file);
      expect(result).toMatchObject({ count: 2, bytes: 82, unprobed: 1 });
      expect(readFace(file, result, 1)).toEqual(index.face(1));
      const missed = readFace(file, result, 0);
      expect(missed.seen).toBe(0);
      const { at, eyes } = proposals(missed);
      expect(at).toEqual([3, 3, -1]);
      expect(eyes).toEqual([[4.25, 3, -1], [1.75, 3, -1]]);
      expect(() => readFace(file, result, 2)).toThrow();
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
  it('finds the back of cloth on a boundary and rejects the empty corner of its bounds', () => {
    const w = field(8, 4), draw = raster(w);
    draw.triangle([0, 1, -3], [0, 1, 3], [0, 7, -3]);
    for (const x of [-.5, .5]) {
      expect(w.bins[w.at(x, 1.7, 2)]).toBe(bit.skin);
      expect(w.bins[w.at(x, 6.5, 1.1)]).toBe(0);
    }
    expect(w.bins[w.at(1, 1, 0)]).toBe(0);
    draw.triangle([-.91, 4.1, .2], [-.91, 4.101, .2], [-.91, 4.1, .21]);
    expect(w.bins[w.at(-.5, 4.5, .4)]).toBe(bit.skin);
    draw.triangle([0, 0, 1], [0, 0, 1], [0, 0, 1]);
    expect(draw.stats.degenerate).toBe(1);
    expect(() => draw.triangle([NaN, 1, 2], [0, 0, 1], [0, 1, 2])).toThrow();
  });
  it('keeps the angled wall, the hole cut in it and the tiled face in that hole distinct', () => {
    const w = field(8, 4), draw = raster(w);
    const wall = { x: 0, y: 4, z: 0, hx: 4, hy: 2, hz: .47, rot: yaw(Math.PI / 4) };
    draw.box(wall);
    expect(w.bins[w.at(1, 4, -2)] & bit.solid).toBeTruthy();
    expect(w.bins[w.at(1, 4, 1)] & bit.solid).toBeFalsy();
    draw.box({ ...wall, hx: 1 }, bit.room, bit.portal, 0, bit.solid);
    expect(w.bins[w.at(0, 4, -1)] & bit.room).toBeTruthy();
    expect(w.bins[w.at(0, 4, -1)] & bit.solid).toBeFalsy();
    expect(w.bins[w.at(1, 4, -2)] & bit.solid).toBeTruthy();
    draw.box({ ...wall, hx: .01 }, 0, bit.skin);
    expect(w.bins[w.at(0, 4, -1)] & bit.skin).toBeTruthy();
  });
  it('checks skew hull planes and tilt instead of using a yaw-only box', () => {
    const box = { x: 0, y: 0, z: 0, hx: 1, hy: 2, hz: .1 };
    const tilt = { x: Math.SQRT1_2, y: 0, z: 0, w: Math.SQRT1_2 };
    const planes = planesOf(vertices({ ...box, rot: tilt }));
    expect(inside(planes, 0, .5, 0)).toBe(false);
    expect(inside(planes, 0, 0, .5)).toBe(true);
    const hull = vertices(box).flatMap(([x, y, z]: number[]) => [x * (y > 0 ? .25 : 1), y, z]);
    const ramp = planesOf(vertices({ ...box, hull }));
    expect(inside(ramp, .7, -1, 0)).toBe(true);
    expect(inside(ramp, .7, 1, 0)).toBe(false);
  });
});
