// A great screen hangs before what the house has on its wall, and never behind it.
import * as THREE from 'three/webgpu';
import { expect, it } from 'vitest';
import type { Rows } from '../../src/moving/rows';
import { burns, Screens } from '../../src/moving/screens';
import { clears, mixes } from '../../src/moving/screen-places';

/** on a wall whose face is at z = 10 and that looks along +z, .55 m before it */
const row = [0, 1000, 105.5, 0, 50, 90, 1], wall = [0, 100, 0, 30, 60, 20, 0], awning = [1, 98, 10.5, 2, .2, 1, 0];
it('stays where it is before a bare wall', () => { expect(clears(row, [wall])).toEqual([0, 1000, 106, 0, 50, 90, 1, 6]); });
it('goes out past an awning', () => { const r = clears(row, [wall, awning])!; expect(r[2]! / 10).toBeGreaterThan(11.2); expect(r[7]! / 10).toBeCloseTo(r[2]! / 10 - 10, 0); });
it('is left out where a bay stands too far out', () => { expect(clears(row, [wall, [0, 100, 11, 4, 3, 2, 0]])).toBeNull(); });
it('does not mind what is beside it', () => { expect(clears(row, [wall, [6, 98, 10.5, 2, .2, 1, 0]])).toEqual(clears(row, [wall])); });
it('shows another film than its neighbours', () => { const l = [0, 100, 200, 300].map((x) => [x, 0, 0, 0, 50, 90, 2]); mixes(l); expect(new Set(l.map((r) => r[6])).size).toBe(4); });
it('gives each screen its own power, on short arms and on long ones', () => {
  const rows = [6, 14, 6, 14, 6].map((arm, i) => [i * 100, 0, -200, 0, 50, 90, i % 4, arm]), all = new Screens({ screens: rows } as unknown as Rows, () => {}), own = all.mesh.geometry.getAttribute('own'), eye = new THREE.PerspectiveCamera(90, 1, .1, 500); eye.updateMatrixWorld();
  for (let t = 1000; t < 1200; t += 3) { all.draw(t, 1, eye); for (let k = 0; k < own.count; k++) expect(own.getW(k)).toBeCloseTo(burns(t, own.getZ(k)), 5); } all.dispose();
});
