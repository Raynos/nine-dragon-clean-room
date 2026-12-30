import { existsSync, readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { expect, it } from 'vitest';
import now from '../../pages/city/now.json';
import places from '../../pages/city/places.json';
import { FLOOR, KIOSKS } from '../../src/districts/dragon-gate/plan';
import { middle, stops } from '../../src/districts/dragon-gate/square';
import { Block } from '../../src/look/kit/block';
import { findLip, fits } from '../../src/move/feel-walls';
import { builtCity, type Packed } from '../../src/page/city-file';
import { EVERY } from '../../src/zone/city/district';
import { undress } from '../../src/zone/city/undress';
import { floor, yard } from '../move/hands';

it('supports the soles on both slopes of each kiosk including the short return by the stairs', async () => {
  const b = new Block({ ground: FLOOR });
  middle(b);
  const mesh = new Mesh(b.awnings.build(), new MeshBasicMaterial({ side: DoubleSide }));
  const { phys } = await yard(stops());
  try {
    const down = new Raycaster(new Vector3(), new Vector3(0, -1, 0), 0, 1.2);
    const errors: number[] = [];
    for (const [x, z, yaw] of KIOSKS) for (const side of [-1, 1]) {
      const theta = yaw * Math.PI / 180, s = Math.sin(theta), c = Math.cos(theta);
      for (const across of [-1.22, -.61, 0, .61, 1.22]) for (const d of [.12, .52, .94, 1.37]) {
        const X = x + side * d * s + c * across, Z = z + side * d * c - s * across;
        down.ray.origin.set(X, FLOOR + 3.24, Z);
        const cloth = down.intersectObject(mesh, false)[0];
        const top = phys.cast(X, FLOOR + 3.24, Z, 0, -1, 0, 1.2);
        expect(top?.floor, JSON.stringify([x, z, X, Z])).toBe('wood');
        errors.push(Math.abs(top!.t - cloth!.distance));
      }
    }
    errors.sort((a, b) => a - b);
    expect(errors[Math.floor(errors.length / 2)]).toBeLessThan(.02);
    expect(errors[Math.floor(.95 * errors.length)]).toBeLessThan(.052);
    expect(Math.max(...errors)).toBeLessThan(.09);
  } finally {
    mesh.geometry.dispose(); mesh.material.dispose();
    phys.world.free();
  }
});

const path = `.vite/films/${now.file.split('/').pop()!}`;
it.skipIf(!existsSync(path))('the old floating slab is gone, the counter and the walkway still work, and the canopy takes a grip', async () => {
  const file = JSON.parse(gunzipSync(readFileSync(path)).toString()) as Packed;
  undress(file, EVERY);
  const close = builtCity(file, places as never).geo.solids.filter(s => Math.abs(s.x + 15) < 3 && Math.abs(s.z - 120) < 3 && s.y > FLOOR);
  const { phys } = await yard([floor(FLOOR, 10, -15, 120), ...close, ...stops()]);
  try {
    const x = -13.7, z = 119.93;
    const top = phys.cast(x, 253.1, z, 0, -1, 0, 1.1);
    expect(top!.floor).toBe('wood');
    expect(253.1 - top!.t).toBeLessThan(252.7);
    expect(fits(phys, -14.25, FLOOR + .05, z)).toBe(false);
    expect(fits(phys, x, FLOOR + .05, z)).toBe(true);
    const lip = findLip(phys, { x: -12.93, y: 250.96, z }, -1, 0, .45, 2.2, .55);
    expect(lip?.stand?.y).toBeGreaterThan(lip!.y + .08);
    expect(lip!.x).toBeCloseTo(-13.3, 1);
  } finally { phys.world.free(); }
});
