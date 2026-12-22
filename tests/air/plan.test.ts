// Reading a planned city: a tiny one, made here as the planning tools leave theirs, with what floats named and given to its owner.
import { expect, it } from 'vitest';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { listed, planned } from '../../tools/air/plan/read.ts';
import { check } from '../../tools/air/stand.ts';

const python = resolve(import.meta.dirname, '../../docs/research/v2-for-real/big/tools/collapse/venv/bin/python');
const piece = (id: string, own: string, c: number[], size: number[], more = {}): object => ({ id, own, kind: 'slab', c, size, yaw: 0, on: ['rock'], ...more });
// flat land at 0, 80 m each way, with a shaft 8 m square in it at x 40 and a room at its foot. (npy: numpy writes it from this list)
const save = `
import numpy as np, sys, json
d = sys.argv[1]; r = []
for x in range(-80, 80, 2):
    for z in range(-80, 80, 2):
        for a, b, c in (((x, z), (x, z+2), (x+2, z)), ((x+2, z), (x, z+2), (x+2, z+2))):
            t = [0.]*22; t[0] = 5; t[1:4] = [a[0], 0, a[1]]; t[4:7] = [b[0]-a[0], 0, b[1]-a[1]]; t[7] = c[0]-a[0]; t[8] = 0; t[16] = c[1]-a[1]; t[9] = 5; r.append(t)
np.save(d + '/prims.npy', np.array(r, np.float32)); np.save(d + '/holes.npy', np.array([[40, -5, 0, 4, 6, 4, 1, 0]], np.float32)); np.save(d + '/voids.npy', np.array([[30, 50, -20, -10, -10, 10, 1, 1, 1]], np.float32))
json.dump([], open(d + '/walk.json', 'w'))`;

it.skipIf(!existsSync(python))('reads a planned city, passes what stands or is let into the rock of a cave, and names what floats and whose it is', () => {
  const tmp = mkdtempSync(join(tmpdir(), 'air-test-')), city = join(tmp, 'all'), look = (pieces: object[]) => {
    writeFileSync(join(city, 'pieces.json'), JSON.stringify(pieces)); const p = planned(city, join(tmp, 'out')), r = check(p.shapes, { open: p.open, caves: p.caves, joint: 0.05 }); return { r, found: listed(r, p) };
  };
  try {
    mkdirSync(city); execFileSync(python, ['-c', save, city]);
    const good = [piece('house', 'one', [0, 4, 0], [8, 9, 8]), piece('bracket', 'two', [31, -15, 0], [6, 1, 1]), piece('arch', 'one', [-30, 3.9, 0], [12, 8, 3], { kind: 'arch', arch: [4, 3, 4] }),
      // a strut: its middle and size alone would be a level bar in the air, and how it leans is in `raw`
      piece('strut', 'two', [-18, 1.75, 30], [4, 0.6, 0.6], { kind: 'raker', raw: [{ kind: 'beam', from: [-20, -0.5, 30], to: [-16, 4, 30], size: [0.8, 0.9] }] }),
      // a flight of stairs from the ground to a roof, the same way
      piece('flight', 'one', [-13, 4, 0], [20, 0.6, 2.6], { kind: 'raker', raw: [{ kind: 'truss', from: [-24, 0.2, -12], to: [-3.5, 8.6, 0], size: [2.6, 1.8] }] }),
      // stairs up to the house, and their rail standing on them: a line along the top of each
      ...[['stair', 0, 0.3, 2], ['rail', 1.1, 1.1, 0.1]].map(([id, up, deep, wide]) => piece(id as string, 'one', [10, 4, 0], [14, deep as number, wide as number], { kind: 'flight', truss: true, ends3: [[18, 0.1 + (up as number), 0], [3.9, 8 + (up as number), 0]] }))];
    const a = look(good); expect(a.found).toEqual([]); expect(a.r.ok).toBe(true);
    // the same with a block over the house, and a bracket that ends short of the cave's wall
    const b = look([...good, piece('block', 'two', [0, 20, 0], [4, 4, 4]), piece('short', 'one', [35, -15, 5], [6, 1, 1]), piece('loose rail', 'two', [10, 6, 0], [14, 1.1, 0.1], { kind: 'flight', truss: true, ends3: [[18, 1.7, 0.6], [4.6, 9.2, 0.6]] })]);
    expect(b.found.map((f) => [f.names[0], f.own, f.why]).sort()).toEqual([['block', 'two', 'floats'], ['loose rail', 'two', 'floats'], ['short', 'one', 'floats']]);
  } finally { rmSync(tmp, { recursive: true, force: true }); }
}, 60_000);
