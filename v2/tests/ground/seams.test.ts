// A floor with holes cut in it is several boxes side by side, and the cells cut them again every 32 m. A ray straight
// down the line where two of them meet must still find the floor, wherever the cut falls: the way-finder's columns stand
// on half metres, and once a whole strip of the Market was lost at x -160 to a hair between two boxes (2026-12-19).
import { expect, it } from 'vitest';
import { Physics } from '../../src/core/physics';
import { Place } from '../../src/core/place';
import { feel } from '../../src/ground/feel';
import { FlatNav } from '../../src/ground/flat-nav';
import { Build } from '../../src/places/build';

it('finds the floor under every line where two pieces of it meet, wherever it was cut', async () => {
  const lost: string[] = []; let seed = 7; const r = (): number => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
  for (let n = 0; n < 60; n++) {
    // cut off the quarter metre, to the millimetre and finer; the plate runs over the cell edges at -192 and -160
    const x0 = -199 + r() * 30, z0 = 3 + r() * 20, x1 = x0 + 0.7 + r() * 5, z1 = z0 + 0.7 + r() * 6, y = 187 + Math.floor(r() * 80) + r();
    const b = new Build(); b.plate('floor', [-210.3, -146.7], y, [-9.1, 41.9], 0.6, [[[x0, x1], [z0, z1]]]);
    const phys = await Physics.create(); new Place(phys, b.geo({ x: 0, y: 0, z: 0 }));
    for (const x of [x0, x1, -192, -160]) for (let z = -9; z < 41.5; z += 0.5) {
      if (x >= x0 && x <= x1 && z >= z0 && z <= z1) continue;
      const h = phys.below(x, y + 1, z, 3); if (!h || Math.abs(h.t - 1) > 0.01) lost.push(`${x} ${z}`);
    }
    for (const z of [z0, z1, 0, 32]) for (let x = -210; x < -147; x += 0.5) {
      if (x >= x0 && x <= x1 && z >= z0 && z <= z1) continue;
      const h = phys.below(x, y + 1, z, 3); if (!h || Math.abs(h.t - 1) > 0.01) lost.push(`${x} ${z}`);
    }
  }
  expect(lost.length, lost.slice(0, 8).join('; ')).toBe(0);
});

it('and the way-finder loses no column of a floor cut off the quarter metre, nor at a cell’s edge', async () => {
  const lost: string[] = [], y = 262;
  // (sides a hair off the half metre, as sums of decimals leave them, and the very cut that lost the strip at -160)
  for (const [x0, x1, z0, z1] of [[-190, -185.2, 29.5, 39.7], [-185.1 - 0.4, -180.3 + 0.3, 12.1 + 0.4, 18.7 + 0.3], [-176.0000001, -171.4999999, 4, 9.1]] as const) {
    const b = new Build(); b.plate('floor', [-205.2, -150.4], y, [-5.2, 45.3], 0.6, [[[-190, -160], [-20, 10]], [[x0, x1], [z0, z1]]]);
    const phys = await Physics.create(); new Place(phys, b.geo({ x: 0, y: 0, z: 0 }));
    const nav = new FlatNav(feel(phys, { min: { x: -210, y: 250, z: -10 }, max: { x: -145, y: 270, z: 50 } }, [{ x: -200, y, z: 20 }], []));
    const hole = (x: number, z: number): boolean => ([[-190, -160, -20, 10], [x0, x1, z0, z1]] as const).some(([a, c, d, e]) => x > a - 0.3 && x < c + 0.3 && z > d - 0.3 && z < e + 0.3);
    for (let x = -204.5; x < -150.7; x += 0.5) for (let z = -4.5; z < 45; z += 0.5) if (!hole(x, z) && !nav.nearest({ x, y, z }, 0.2)) lost.push(`${x} ${z}`);
  }
  expect(lost.length, lost.slice(0, 8).join('; ')).toBe(0);
});
